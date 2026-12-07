// ============================================================
// 10_notice.js — 공지사항 (v25.1 · 서버 supabase/notice.sql)
//  · 두 가지: 일반 공지(kind 'general') · 업데이트 공지('update' · 버전 표시 선택)
//  · 로비 메인 화면 오른쪽 위 「공지사항」 판 (#ntBoard): 고정 공지 → 최근 공지 차례로 3개(작은 화면은 1개) · 안 읽은 공지 NEW · 누르면 크게
//    「전체」 → 공지사항 창(#ntPanel): 전체 · 일반 · 업데이트 거르기 · 더 보기
//  · 새 공지(popup 켠 것)는 로비에 들어와 다른 창이 없을 때 한 번 크게 뜬다(#ntPop) — 여러 개면 「다음 공지」 · 본 것은 기기에 기록(ntPop · ntRead)
//  · 개발자(admins role 'dev')만 글 · 사진(4장)으로 올리기 · 고치기 · 지우기 — 서버가 다시 확인
//    사진은 이 기기에서 줄여(긴 쪽 1600px · JPEG) 올림 · 붙여넣기(Ctrl+V) · 끌어 놓기도 · 미리 보기는 실제 팝업 모양 그대로
//  · 로비에 있을 때 2분마다(경기를 마치고 로비로 오면 바로) 바뀐 것이 있나 가볍게 묻고(notice_peek) 바뀌었으면 목록을 다시 받음
// ============================================================
const Notice = (() => {
  const el = (id) => document.getElementById(id);
  const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const KIND = { general: '공지', update: '업데이트' }, KIND_EN = { general: 'NOTICE', update: 'UPDATE' };
  const ERR = { denied: '개발자만 공지를 올릴 수 있습니다', kind: '공지 종류를 골라 주세요', title: '제목은 1~80자로 써 주세요', body: '내용은 4000자까지입니다', ver: '버전 표시는 16자까지입니다',
    empty: '글이나 사진을 하나 이상 넣어 주세요', imgs: '사진이 너무 크거나 많습니다 (4장까지)', thumb: '사진을 줄이지 못했습니다', notfound: '이미 지워진 공지입니다' };
  const MAXIMG = 4, IMG_SIDE = 1600, IMG_LIM = 380000, TH_SIDE = 360, TH_LIM = 50000, NEW_DAYS = 14, PEEK_MS = 120e3;
  const S = { list: [], pins: [], stamp: '', loaded: false, srv: true, err: '', busy: false, view: 'list', tab: 'all', plist: [], ppins: [], pmore: false, pbusy: false, perr: '',
    cur: null, cache: new Map(), edit: null, q: [], qi: 0, lastPeek: 0, inLobby: false, lobbyT: 0, role: null, arm: false, delArm: 0 };

  // ---------- 서버 ----------
  async function rpc(fn, args) {
    if (!Cloud.enabled) throw new Error('온라인 기능이 꺼져 있습니다');
    const sb = Cloud.client() || await Cloud.sdk();
    const tmo = new Promise((_, rej) => setTimeout(() => rej(new Error('서버가 답하지 않습니다 — 잠시 뒤 다시')), fn === 'notice_save' ? 60000 : 15000));
    const { data, error } = await Promise.race([sb.rpc(fn, args || {}), tmo]);
    if (error) { const e = new Error(Cloud.msgOf ? Cloud.msgOf(error) : error.message); e.code = error.code; e.raw = error.message; throw e; }
    return data;
  }
  const missing = (e) => !!e && (e.code === 'PGRST202' || e.code === '42883' || /could not find the function|does not exist/i.test(String(e.raw || e.message)));
  const isDev = () => !!(Cloud.user && Cloud.role === 'dev');
  const dstr = (iso) => { const d = new Date(iso); return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`; };
  const ago = (iso) => {
    const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
    if (s < 60) return '방금'; if (s < 3600) return `${Math.floor(s / 60)}분 전`; if (s < 86400) return `${Math.floor(s / 3600)}시간 전`; if (s < 86400 * 7) return `${Math.floor(s / 86400)}일 전`; return dstr(iso);
  };
  const ui = () => { try { Audio.init(); Audio.ui(); } catch (e) { /* 소리 없이도 */ } };

  // ---------- 읽음 기록 (기기마다 · 공지는 모두에게 같아서 계정과 상관없이) ----------
  const readSet = () => new Set(store.get('ntRead', []));
  function markRead(id) { const a = store.get('ntRead', []); if (a.includes(id)) return; a.push(id); store.set('ntRead', a.slice(-300)); renderBoard(); }
  const fresh = (n) => Date.now() - Date.parse(n.created_at) < NEW_DAYS * 86400e3;
  const unread = (n, rs) => fresh(n) && !(rs || readSet()).has(n.id);

  // ---------- 그림 (SVG) ----------
  //  확성기 + 퍼지는 신호 + 낙하 표식 — 일반 공지 / 업데이트 공지는 별·화살 모양으로 구분
  const SIG = '<svg class="nt-sig" viewBox="0 0 44 32" aria-hidden="true"><path class="s-body" d="M5 13.5h6l11-7v19l-11-7H5z"/><path class="s-grip" d="M8 18.5l2 7.5h4l-1.6-7.5"/><path class="s-w1" d="M26 12.5c1.6 1.6 1.6 5.4 0 7"/><path class="s-w2" d="M30 9c3.4 3.4 3.4 10.6 0 14"/><path class="s-w3" d="M34 5.5c5.2 5.2 5.2 15.8 0 21"/><circle class="s-dot" cx="39.5" cy="4.5" r="2.2"/></svg>';
  const ICO = {
    general: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9.5h3.5l7-4.5v14l-7-4.5H3.5z"/><path d="M17 9.2c1.3 1.3 1.3 4.3 0 5.6M19.6 6.8c2.6 2.6 2.6 7.8 0 10.4"/></svg>',
    update: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5v11M7.5 9.5L12 14.5l4.5-5"/><path d="M4.5 15.5v4h15v-4"/><path d="M18.5 3.5l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z"/></svg>',
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3.5h6l-1 5 3.5 3.5h-11L10 8.5z"/><path d="M12 12v8.5"/></svg>',
    img: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M4 17.5l5-4.5 3.5 3 3-2.5 4.5 4"/></svg>',
  };
  const svgEl = (s) => { const t = document.createElement('template'); t.innerHTML = s; return t.content.firstChild; };

  // ---------- 목록 받기 ----------
  async function refresh() {
    if (!Cloud.enabled) return;
    if (S.busy) { S.again = true; return; }   // 받는 중이면 끝난 뒤 한 번 더
    S.busy = true;
    try {
      const d = await rpc('notice_list', { p_kind: 'all', p_before: null, p_limit: 12 });
      S.list = d.notices || []; S.pins = d.pins || []; S.stamp = d.stamp || ''; S.srv = true; S.err = ''; S.loaded = true;
      queuePops();
    } catch (e) { if (missing(e)) S.srv = false; S.err = String(e && e.message || e); }
    S.busy = false; S.lastPeek = Date.now();
    if (S.again) { S.again = false; return refresh(); }
    renderBoard();
    if (!el('ntPanel').hidden && S.view === 'list') loadPanel(false);
  }
  async function peek() {
    if (!Cloud.enabled || document.hidden) return;
    S.lastPeek = Date.now();
    if (!S.loaded) return refresh();
    try { const st = await rpc('notice_peek'); if (st !== S.stamp) refresh(); } catch (e) { if (missing(e)) { S.srv = false; renderBoard(); } }
  }
  // 고정 공지 먼저, 그다음 새 것 (같은 공지는 한 번만)
  const merged = (pins, ns) => { const ids = new Set(pins.map((n) => n.id)); return pins.concat(ns.filter((n) => !ids.has(n.id))); };

  // ---------- 로비 메인 화면 공지판 ----------
  function renderBoard() {
    const B = el('ntBoard'); if (!B) return;
    const dev = isDev(), all = merged(S.pins, S.list), rs = readSet();
    S.role = Cloud.user ? Cloud.role : null;
    B.hidden = !Cloud.enabled || (!all.length && !dev);
    if (B.hidden) return;
    B.innerHTML = '';
    const nNew = all.filter((n) => unread(n, rs)).length;
    const hd = h('div', 'ntb-head'); hd.appendChild(svgEl(SIG));
    const tt = h('div', 'ntb-tt'); tt.appendChild(h('b', '', '공지사항')); tt.appendChild(h('small', '', 'NOTICE BOARD')); hd.appendChild(tt);
    if (nNew) hd.appendChild(h('span', 'ntb-cnt', String(nNew)));
    if (dev) { const w = h('button', 'ntb-btn ntb-write', '+ 쓰기'); w.type = 'button'; w.title = '공지 쓰기 (개발자)'; w.addEventListener('click', (e) => { e.stopPropagation(); ui(); openPanel('edit'); }); hd.appendChild(w); }
    const a = h('button', 'ntb-btn', '전체 ›'); a.type = 'button'; a.addEventListener('click', (e) => { e.stopPropagation(); ui(); openPanel('list'); }); hd.appendChild(a);
    B.appendChild(hd);
    const L = h('div', 'ntb-list');
    if (!S.srv) L.appendChild(h('p', 'ntb-empty', dev ? '서버 설정 필요 — Supabase SQL Editor 에서 supabase/notice.sql 실행' : '공지를 불러오지 못했습니다'));
    else if (!all.length) L.appendChild(h('p', 'ntb-empty', S.loaded ? '아직 공지가 없습니다 — 「+ 쓰기」로 첫 공지를 올려 보세요' : '불러오는 중…'));
    for (const n of all.slice(0, 3)) {
      const r = h('button', `ntb-row k-${n.kind}` + (unread(n, rs) ? ' new' : '') + (n.pinned ? ' pin' : '')); r.type = 'button';
      const ic = h('span', 'ntb-ic'); if (n.thumb) ic.style.backgroundImage = `url("${n.thumb}")`; else ic.appendChild(svgEl(ICO[n.kind] || ICO.general)); r.appendChild(ic);
      const tx = h('span', 'ntb-tx');
      const top = h('span', 'ntb-top'); top.appendChild(h('i', 'ntb-kind', KIND[n.kind] || '공지'));
      if (n.kind === 'update' && n.ver) top.appendChild(h('i', 'ntb-ver', n.ver));
      if (n.pinned) top.appendChild(svgEl(ICO.pin));
      top.appendChild(h('em', '', ago(n.created_at))); tx.appendChild(top);
      tx.appendChild(h('b', '', n.title)); r.appendChild(tx);
      if (unread(n, rs)) r.appendChild(h('span', 'ntb-new', 'NEW'));
      r.addEventListener('click', () => { ui(); openPanel('view', n); });
      L.appendChild(r);
    }
    B.appendChild(L);
  }

  // ---------- 공지 본문 (창 · 팝업 · 미리 보기가 같이 씀) ----------
  //  imgs: 사진 배열(받기 전이면 null — 작은 그림을 흐리게 깔고 받는 중 표시)
  function article(n, imgs) {
    const a = h('article', `nt-art k-${n.kind}`);
    const hero = h('header', 'nt-hero'); hero.appendChild(svgEl(SIG));
    const lab = h('div', 'nt-lab'); lab.appendChild(h('span', 'nt-kind', KIND_EN[n.kind] || 'NOTICE')); lab.appendChild(h('span', 'nt-kko', n.kind === 'update' ? '업데이트 공지' : '일반 공지'));
    if (n.pinned) { const p = h('span', 'nt-pin'); p.appendChild(svgEl(ICO.pin)); p.appendChild(document.createTextNode('고정')); lab.appendChild(p); }
    hero.appendChild(lab);
    if (n.kind === 'update' && n.ver) hero.appendChild(h('span', 'nt-ver', n.ver));
    a.appendChild(hero);
    a.appendChild(h('h3', 'nt-title', n.title));
    a.appendChild(h('div', 'nt-meta', `${n.created_at ? dstr(n.created_at) : '지금'} · ${n.author_name || '개발자'}${n.updated_at ? ' · 고침 ' + ago(n.updated_at) : ''}`));
    const cnt = imgs ? imgs.length : (n.nimg || 0);
    if (cnt) {
      const gal = h('div', 'nt-gal' + (cnt > 1 ? ' multi' : '')), track = h('div', 'nt-track'), dots = h('div', 'nt-dots');
      if (imgs) imgs.forEach((src, i) => {
        const f = h('figure', 'nt-fig'), im = h('img'); im.src = src; im.alt = `${n.title} 사진 ${i + 1}`; im.loading = 'lazy'; im.draggable = false;
        im.addEventListener('click', () => zoom(imgs, i)); f.appendChild(im); track.appendChild(f);
      });
      else { const f = h('figure', 'nt-fig wait'); if (n.thumb) f.style.backgroundImage = `url("${n.thumb}")`; f.appendChild(h('span', '', '사진 불러오는 중…')); track.appendChild(f); }
      gal.appendChild(track);
      if (cnt > 1 && imgs) {
        for (let i = 0; i < cnt; i++) { const d = h('i', i ? '' : 'on'); d.addEventListener('click', () => track.scrollTo({ left: track.clientWidth * i, behavior: 'smooth' })); dots.appendChild(d); }
        const go = (k) => { const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth)) + k; track.scrollTo({ left: track.clientWidth * Math.max(0, Math.min(cnt - 1, i)), behavior: 'smooth' }); };
        const pv = h('button', 'nt-nav prev', '‹'), nx = h('button', 'nt-nav next', '›'); pv.type = nx.type = 'button'; pv.setAttribute('aria-label', '앞 사진'); nx.setAttribute('aria-label', '다음 사진');
        pv.addEventListener('click', () => go(-1)); nx.addEventListener('click', () => go(1)); gal.appendChild(pv); gal.appendChild(nx);
        track.addEventListener('scroll', () => { const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i)); }, { passive: true });
        gal.appendChild(dots);
      }
      a.appendChild(gal);
    }
    if (n.body) a.appendChild(h('div', 'nt-txt', n.body));
    return a;
  }
  // 사진 받기 (한 번 받으면 기억)
  async function imgsOf(n) {
    if (!n.nimg) return [];
    if (S.cache.has(n.id)) return S.cache.get(n.id);
    const d = await rpc('notice_get', { p_id: n.id });
    const im = (d && d.imgs) || []; S.cache.set(n.id, im); return im;
  }
  // 받아서 그 자리에 다시 그림 (그사이 다른 공지로 바뀌었으면 그만)
  function fill(box, n, still) {
    if (!n.nimg || S.cache.has(n.id)) { box.replaceChildren(article(n, n.nimg ? S.cache.get(n.id) : [])); return; }
    box.replaceChildren(article(n, null));
    imgsOf(n).then((im) => { if (still()) box.replaceChildren(article(n, im)); }).catch(() => { if (still()) { const f = box.querySelector('.nt-fig.wait span'); if (f) f.textContent = '사진을 불러오지 못했습니다'; } });
  }

  // ---------- 사진 크게 보기 ----------
  function zoom(imgs, i) {
    const Z = el('ntZoom'), im = el('ntZoomImg'); let k = i;
    const show = () => { im.src = imgs[k]; el('ntZoomN').textContent = imgs.length > 1 ? `${k + 1} / ${imgs.length}` : ''; el('ntZoomPrev').hidden = el('ntZoomNext').hidden = imgs.length < 2; };
    S.zoom = { step: (d) => { k = (k + d + imgs.length) % imgs.length; show(); } };
    show(); Z.hidden = false;
  }

  // ---------- 공지사항 창 ----------
  function openPanel(view, n) {
    el('ntPanel').hidden = false; S.arm = false; S.delArm = 0;
    if (view === 'edit') return edit(n || null);
    if (view === 'view' && n) return showOne(n);
    S.view = 'list'; renderPanel(); loadPanel(false);
  }
  function closePanel() { el('ntPanel').hidden = true; S.view = 'list'; S.cur = null; }
  async function loadPanel(more) {
    if (S.pbusy) return; S.pbusy = true; S.perr = '';
    if (!more) renderPanel();
    try {
      const before = more && S.plist.length ? S.plist[S.plist.length - 1].id : null;
      const d = await rpc('notice_list', { p_kind: S.tab, p_before: before, p_limit: 12 });
      S.plist = more ? S.plist.concat(d.notices || []) : (d.notices || []); if (!more) S.ppins = d.pins || []; S.pmore = !!d.more; S.srv = true;
    } catch (e) { if (missing(e)) S.srv = false; S.perr = String(e && e.message || e); }
    S.pbusy = false;
    if (S.view === 'list' && !el('ntPanel').hidden) renderPanel();
  }
  function renderPanel() {
    const box = el('ntBody'); box.innerHTML = ''; const dev = isDev();
    const bar = h('div', 'nt-tabs');
    for (const [k, nm] of [['all', '전체'], ['general', '일반 공지'], ['update', '업데이트 공지']]) {
      const b = h('button', 'nt-tab' + (S.tab === k ? ' on' : '') + (k !== 'all' ? ' k-' + k : ''), nm); b.type = 'button';
      b.addEventListener('click', () => { if (S.tab === k) return; ui(); S.tab = k; S.plist = []; S.ppins = []; loadPanel(false); });
      bar.appendChild(b);
    }
    if (dev) { const w = h('button', 'btn sm amber nt-write', '+ 공지 쓰기'); w.type = 'button'; w.addEventListener('click', () => { ui(); edit(null); }); bar.appendChild(w); }
    box.appendChild(bar);
    const L = h('div', 'nt-list'), all = merged(S.ppins, S.plist), rs = readSet();
    if (!S.srv) L.appendChild(h('p', 'nt-empty bad', dev ? '서버 설정 필요 — Supabase SQL Editor 에서 supabase/notice.sql 을 실행해 주세요' : '공지를 불러오지 못했습니다 — 잠시 뒤 다시'));
    else if (S.perr) L.appendChild(h('p', 'nt-empty bad', S.perr));
    if (!all.length && S.srv && !S.perr) L.appendChild(h('p', 'nt-empty', S.pbusy ? '불러오는 중…' : '아직 공지가 없습니다'));
    for (const n of all) {
      const c = h('button', `nt-card k-${n.kind}` + (unread(n, rs) ? ' new' : '')); c.type = 'button';
      const tx = h('span', 'nt-ctx'), top = h('span', 'nt-ctop');
      top.appendChild(h('i', 'nt-cbadge', KIND[n.kind] || '공지')); if (n.kind === 'update' && n.ver) top.appendChild(h('i', 'nt-cver', n.ver));
      if (n.pinned) { const p = h('i', 'nt-cpin'); p.appendChild(svgEl(ICO.pin)); p.appendChild(document.createTextNode('고정')); top.appendChild(p); }
      if (unread(n, rs)) top.appendChild(h('i', 'nt-cnew', 'NEW'));
      top.appendChild(h('em', '', dstr(n.created_at))); tx.appendChild(top);
      tx.appendChild(h('b', 'nt-ctitle', n.title));
      if (n.body) tx.appendChild(h('span', 'nt-cbody', n.body));
      c.appendChild(tx);
      if (n.thumb) { const t = h('span', 'nt-cth'); t.style.backgroundImage = `url("${n.thumb}")`; if (n.nimg > 1) t.appendChild(h('i', '', `+${n.nimg - 1}`)); c.appendChild(t); }
      c.addEventListener('click', () => { ui(); showOne(n); });
      L.appendChild(c);
    }
    if (S.pmore) { const m = h('button', 'btn ghost sm nt-more', S.pbusy ? '불러오는 중…' : '더 보기'); m.type = 'button'; m.disabled = S.pbusy; m.addEventListener('click', () => loadPanel(true)); L.appendChild(m); }
    box.appendChild(L);
  }
  // 공지 하나 크게
  function showOne(n) {
    S.view = 'view'; S.cur = n; S.delArm = 0; markRead(n.id);
    const box = el('ntBody'); box.innerHTML = '';
    const bar = h('div', 'nt-vbar'), back = h('button', 'btn sm ghost', '‹ 목록'); back.type = 'button';
    back.addEventListener('click', () => { ui(); S.view = 'list'; S.cur = null; renderPanel(); loadPanel(false); }); bar.appendChild(back);
    const msg = h('span', 'nt-amsg');
    if (isDev()) {
      const ed = h('button', 'btn sm', '고치기'); ed.type = 'button'; ed.addEventListener('click', () => { ui(); edit(n); });
      const del = h('button', 'btn sm danger', '지우기'); del.type = 'button'; del.title = '모든 플레이어 화면에서 이 공지를 지웁니다';
      del.addEventListener('click', async () => {
        if (S.delArm !== n.id) { S.delArm = n.id; del.textContent = '정말 지울까요?'; del.classList.add('armed'); setTimeout(() => { if (S.delArm === n.id) { S.delArm = 0; del.textContent = '지우기'; del.classList.remove('armed'); } }, 3500); return; }
        S.delArm = 0; msg.textContent = '지우는 중…';
        try {
          const r = await rpc('notice_hide', { p_id: n.id });
          if (r !== 'ok' && r !== 'notfound') { msg.textContent = r === 'denied' ? ERR.denied : '지우지 못했습니다'; return; }
          S.cache.delete(n.id); S.view = 'list'; S.cur = null; await refresh(); renderPanel(); loadPanel(false);
        } catch (e) { msg.textContent = String(e && e.message || e); }
      });
      bar.appendChild(ed); bar.appendChild(del);
    }
    bar.appendChild(msg); box.appendChild(bar);
    const wrap = h('div', 'nt-one'); box.appendChild(wrap);
    fill(wrap, n, () => S.view === 'view' && S.cur === n && !el('ntPanel').hidden);
  }

  // ---------- 새 공지 팝업 ----------
  //  아직 띄운 적 없는(id > ntPop) · popup 켠 · 안 읽은 · 2주 안의 공지 — 오래된 것부터 3개까지 (처음 들어온 기기는 가장 최근 것만)
  function queuePops() {
    const all = merged(S.pins, S.list), last = store.get('ntPop', null), rs = readSet();
    let c = all.filter((n) => n.popup && fresh(n) && !rs.has(n.id) && (last === null || n.id > last)).sort((a, b) => a.id - b.id);
    if (last === null) c = c.slice(-1);
    c = c.slice(-3);
    const have = new Set(S.q.map((n) => n.id)); for (const n of c) if (!have.has(n.id)) S.q.push(n);
  }
  // 로비에 있고, 부팅 화면이 끝났고, 다른 창(오버레이)이 없고, 화면을 보고 있을 때만
  function lobbyIdle() {
    if (typeof G === 'undefined' || G.state !== 'lobby' || document.hidden) return false;
    const lb = el('lobby'); if (!lb || lb.hidden) return false;
    const bs = el('bootSplash'); if (bs && bs.isConnected && !bs.classList.contains('bs-out')) return false;
    if ([...document.querySelectorAll('.overlay')].some((o) => !o.hidden)) return false;
    return performance.now() - S.lobbyT > 2500;
  }
  function popNext() {
    if (!S.q.length || !el('ntPop').hidden || !lobbyIdle()) return;
    S.qi = 0; S.popList = S.q.splice(0); store.set('ntPop', Math.max(store.get('ntPop', 0) || 0, ...S.popList.map((n) => n.id)));
    showPop(S.popList, 0, false);
  }
  // list: 띄울 공지들 · preview: 개발자 미리 보기(imgs 를 n._imgs 로 · 읽음 기록 안 함)
  function showPop(list, i, preview) {
    const n = list[i], P = el('ntPop'), box = el('ntPopBody'); S.pop = { list, i, preview };
    P.hidden = false; el('ntPopCard').className = `nt-pop k-${n.kind}`;
    if (preview) box.replaceChildren(article(n, n._imgs || []));
    else { markRead(n.id); fill(box, n, () => !P.hidden && S.pop && S.pop.list === list && S.pop.i === i); }
    box.scrollTop = 0;
    el('ntPopNext').textContent = i < list.length - 1 ? `다음 공지 (${i + 2}/${list.length})` : '확인';
    el('ntPopAll').hidden = !!preview; el('ntPopTag').textContent = preview ? '미리 보기 — 아직 올리지 않았습니다' : list.length > 1 ? `새 공지 ${list.length}개` : '새 공지';
    try { Audio.ui(); } catch (e) { /* */ }
  }
  function popClose() { el('ntPop').hidden = true; const p = S.pop; S.pop = null; if (p && p.preview && S.view === 'edit') el('ntPanel').hidden = false; }

  // ---------- 공지 쓰기 · 고치기 (개발자) ----------
  async function shrink(src, side, lim, q0) {
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('사진을 읽지 못했습니다')); i.src = src; });
    const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height; if (!W || !H) throw new Error('사진을 읽지 못했습니다');
    let s = Math.min(1, side / Math.max(W, H)), out = '';
    for (let k = 0; k < 6; k++) {
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W * s)); c.height = Math.max(1, Math.round(H * s));
      const g = c.getContext('2d'); g.fillStyle = '#101416'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      for (const q of [q0, q0 - 0.1, q0 - 0.2]) { out = c.toDataURL('image/jpeg', q); if (out.length <= lim) return out; }
      s *= 0.75;
    }
    throw new Error('사진이 너무 큽니다');
  }
  async function addFiles(files) {
    const E = S.edit; if (!E) return;
    const fs = [...files].filter((f) => f && /^image\//.test(f.type));
    if (!fs.length) { E.say('사진 파일만 넣을 수 있습니다', 'bad'); return; }
    for (const f of fs) {
      if (E.imgs.length >= MAXIMG) { E.say(`사진은 ${MAXIMG}장까지입니다`, 'bad'); break; }
      const url = URL.createObjectURL(f); E.say('사진 줄이는 중…');
      try { E.imgs.push(await shrink(url, IMG_SIDE, IMG_LIM, 0.86)); E.say(''); } catch (e) { E.say(String(e && e.message || e), 'bad'); } finally { URL.revokeObjectURL(url); }
      E.paintImgs();
    }
  }
  function edit(n) {
    if (!isDev()) { S.view = 'list'; renderPanel(); return; }
    S.view = 'edit'; S.arm = false;
    const dr = n ? null : store.get('ntDraft', null);
    const E = S.edit = { id: n ? n.id : null, kind: n ? n.kind : (dr && dr.k) || 'general', imgs: [], busy: false };
    const box = el('ntBody'); box.innerHTML = '';
    const bar = h('div', 'nt-vbar'), back = h('button', 'btn sm ghost', n ? '‹ 공지로' : '‹ 목록'); back.type = 'button';
    back.addEventListener('click', () => { ui(); S.edit = null; if (n) showOne(n); else { S.view = 'list'; renderPanel(); loadPanel(false); } });
    bar.appendChild(back); bar.appendChild(h('b', 'nt-etitle', n ? `공지 고치기 · #${n.id}` : '새 공지 쓰기')); box.appendChild(bar);
    const F = h('div', 'nt-form');
    // 종류
    const seg = h('div', 'nt-seg');
    const kb = {}; for (const k of ['general', 'update']) {
      const b = h('button', `nt-segb k-${k}`); b.type = 'button'; b.appendChild(svgEl(ICO[k]));
      const t = h('span'); t.appendChild(h('b', '', k === 'general' ? '일반 공지' : '업데이트 공지')); t.appendChild(h('small', '', k === 'general' ? '점검 · 이벤트 · 안내' : '새 버전 · 바뀐 점 소개')); b.appendChild(t);
      b.addEventListener('click', () => { E.kind = k; paintKind(); save(); }); seg.appendChild(b); kb[k] = b;
    }
    F.appendChild(seg);
    const row = h('div', 'nt-frow');
    const ver = h('input', 'bd-ti nt-ver-in'); ver.type = 'text'; ver.maxLength = 16; ver.placeholder = '버전 (선택) — 예) v25.1'; ver.autocomplete = 'off';
    const ti = h('input', 'bd-ti'); ti.type = 'text'; ti.maxLength = 80; ti.placeholder = '제목 — 예) 12월 10일 서버 점검 안내'; ti.autocomplete = 'off';
    row.appendChild(ver); row.appendChild(ti); F.appendChild(row);
    const ta = h('textarea', 'bd-ta nt-ta'); ta.maxLength = 4000; ta.rows = 6; ta.placeholder = '내용 — 줄을 바꾸면 그대로 보입니다 (사진만 올려도 됩니다)';
    F.appendChild(ta);
    // 사진
    const pics = h('div', 'nt-pics'), file = h('input'); file.type = 'file'; file.accept = 'image/*'; file.multiple = true; file.hidden = true;
    file.addEventListener('change', () => { if (file.files && file.files.length) addFiles(file.files); file.value = ''; });
    F.appendChild(pics); F.appendChild(file);
    E.paintImgs = () => {
      pics.innerHTML = '';
      E.imgs.forEach((src, i) => {
        const t = h('div', 'nt-pic'); t.style.backgroundImage = `url("${src}")`; if (i === 0) t.appendChild(h('i', 'nt-pic-main', '대표'));
        const x = h('button', 'nt-pic-x', '✕'); x.type = 'button'; x.title = '사진 빼기'; x.addEventListener('click', () => { E.imgs.splice(i, 1); E.paintImgs(); }); t.appendChild(x);
        if (i > 0) { const l = h('button', 'nt-pic-l', '‹'); l.type = 'button'; l.title = '앞으로'; l.addEventListener('click', () => { [E.imgs[i - 1], E.imgs[i]] = [E.imgs[i], E.imgs[i - 1]]; E.paintImgs(); }); t.appendChild(l); }
        pics.appendChild(t);
      });
      if (E.imgs.length < MAXIMG) {
        const add = h('button', 'nt-pic add'); add.type = 'button'; add.appendChild(svgEl(ICO.img)); add.appendChild(h('span', '', `사진 넣기 ${E.imgs.length}/${MAXIMG}`)); add.appendChild(h('small', '', '눌러서 고르기 · 붙여넣기 · 끌어 놓기'));
        add.addEventListener('click', () => file.click()); pics.appendChild(add);
      }
    };
    // 설정
    const opts = h('div', 'nt-opts');
    const chk = (label, on) => { const l = h('label', 'nt-chk'), c = h('input'); c.type = 'checkbox'; c.checked = on; l.appendChild(c); l.appendChild(h('span', '', label)); opts.appendChild(l); return c; };
    const pin = chk('맨 위에 고정', n ? !!n.pinned : !!(dr && dr.p)), pop = chk('로비에 들어올 때 크게 띄우기 (새 공지만 · 한 번)', n ? n.popup !== false : !(dr && dr.np));
    F.appendChild(opts);
    const foot = h('div', 'nt-foot'), msg = h('p', 'bd-msg nt-emsg');
    const pv = h('button', 'btn ghost', '미리 보기'), go = h('button', 'btn amber nt-go', n ? '고친 내용 올리기' : '모두에게 올리기'); pv.type = go.type = 'button';
    foot.appendChild(msg); foot.appendChild(pv); foot.appendChild(go); F.appendChild(foot);
    box.appendChild(F);
    E.say = (t, cls) => { msg.textContent = t; msg.className = 'bd-msg nt-emsg' + (cls ? ' ' + cls : ''); };
    function paintKind() { for (const k in kb) kb[k].classList.toggle('on', E.kind === k); ver.hidden = E.kind !== 'update'; row.classList.toggle('one', E.kind !== 'update'); }
    // 쓰던 글은 기기에 (새 공지만 · 사진은 빼고)
    function save() { if (E.id) return; try { store.set('ntDraft', { k: E.kind, v: ver.value, t: ti.value, b: ta.value, p: pin.checked, np: !pop.checked }); } catch (e) { /* */ } }
    for (const x of [ver, ti, ta]) { x.addEventListener('input', () => { save(); if (S.arm) { S.arm = false; go.textContent = n ? '고친 내용 올리기' : '모두에게 올리기'; go.classList.remove('armed'); } }); x.addEventListener('keydown', (e) => e.stopPropagation()); }
    pin.addEventListener('change', save); pop.addEventListener('change', save);
    // 붙여넣기 · 끌어 놓기
    F.addEventListener('paste', (e) => { const fs = [...((e.clipboardData && e.clipboardData.files) || [])].filter((f) => /^image\//.test(f.type)); if (fs.length) { e.preventDefault(); addFiles(fs); } });
    F.addEventListener('dragover', (e) => { e.preventDefault(); F.classList.add('drop'); });
    F.addEventListener('dragleave', (e) => { if (e.target === F) F.classList.remove('drop'); });
    F.addEventListener('drop', (e) => { e.preventDefault(); F.classList.remove('drop'); if (e.dataTransfer && e.dataTransfer.files.length) addFiles(e.dataTransfer.files); });
    const draft = () => ({ id: E.id || 0, kind: E.kind, title: ti.value.trim(), body: ta.value.trim(), ver: E.kind === 'update' ? ver.value.trim() : '', pinned: pin.checked, popup: pop.checked,
      created_at: n ? n.created_at : new Date().toISOString(), updated_at: null, author_name: Cloud.name || '개발자', nimg: E.imgs.length, _imgs: E.imgs.slice() });
    const check = (d) => !d.title ? ERR.title : !d.body && !d.nimg ? ERR.empty : '';
    pv.addEventListener('click', () => { const d = draft(); const bad = check(d); if (bad) { E.say(bad, 'bad'); return; } ui(); el('ntPanel').hidden = true; showPop([d], 0, true); });
    go.addEventListener('click', async () => {
      if (E.busy) return; const d = draft(), bad = check(d); if (bad) { E.say(bad, 'bad'); return; }
      if (!S.arm) { S.arm = true; go.textContent = n ? '한 번 더 누르면 고칩니다' : '한 번 더 누르면 모두에게 보입니다'; go.classList.add('armed'); E.say(n ? '고친 내용은 모든 플레이어 화면에 바로 바뀝니다' : '로그인하지 않은 플레이어까지 모두가 보게 됩니다', ''); return; }
      S.arm = false; E.busy = true; go.disabled = pv.disabled = true; E.say('올리는 중…');
      try {
        const th = d._imgs.length ? await shrink(d._imgs[0], TH_SIDE, TH_LIM, 0.72) : null;
        const r = await rpc('notice_save', { p_id: E.id, p_kind: d.kind, p_title: d.title, p_body: d.body, p_ver: d.ver, p_pinned: d.pinned, p_popup: d.popup, p_imgs: d._imgs, p_thumb: th });
        if (!r || !r.ok) { E.say(ERR[r && r.err] || '올리지 못했습니다', 'bad'); }
        else {
          S.cache.set(r.id, d._imgs.slice()); if (!E.id) { store.set('ntDraft', null); store.set('ntPop', Math.max(store.get('ntPop', 0) || 0, r.id)); }
          markRead(r.id); S.edit = null; try { Audio.ui(); } catch (e) { /* */ }
          await refresh();
          const got = merged(S.pins, S.list).find((x) => x.id === r.id);
          if (got) showOne(got); else { S.view = 'list'; renderPanel(); loadPanel(false); }
          if (HUD.lobbyNote) HUD.lobbyNote(E.id ? '공지를 고쳤습니다' : '공지를 올렸습니다 — 모든 플레이어의 로비에 보입니다', 6000);
          return;
        }
      } catch (e) { E.say(String(e && e.message || e), 'bad'); }
      E.busy = false; go.disabled = pv.disabled = false; go.textContent = n ? '고친 내용 올리기' : '모두에게 올리기'; go.classList.remove('armed');
    });
    // 채우기
    if (n) { ver.value = n.ver || ''; ti.value = n.title; ta.value = n.body || ''; E.say('사진 불러오는 중…'); imgsOf(n).then((im) => { if (S.edit !== E) return; E.imgs = im.slice(); E.paintImgs(); E.say(''); }).catch((e) => E.say('사진을 불러오지 못했습니다 — ' + (e && e.message || e), 'bad')); }
    else if (dr) { ver.value = dr.v || ''; ti.value = dr.t || ''; ta.value = dr.b || ''; }
    paintKind(); E.paintImgs();
    setTimeout(() => ti.focus(), 30);
  }

  // ---------- 시작 · 로비 확인 ----------
  function tick() {
    const lobby = typeof G !== 'undefined' && G.state === 'lobby';
    if (lobby && !S.inLobby) { S.lobbyT = performance.now(); if (Date.now() - S.lastPeek > 30e3) peek(); }
    S.inLobby = lobby;
    if (lobby && Date.now() - S.lastPeek > PEEK_MS) peek();
    const role = Cloud.user ? Cloud.role : null; if (role !== S.role) { renderBoard(); if (!el('ntPanel').hidden && S.view === 'list') renderPanel(); }
    popNext();
  }
  function setup() {
    el('ntClose').addEventListener('click', closePanel);
    el('ntPanel').addEventListener('click', (e) => { if (e.target === el('ntPanel') && S.view !== 'edit') closePanel(); });
    el('ntPopNext').addEventListener('click', () => { ui(); const p = S.pop; if (p && p.i < p.list.length - 1) showPop(p.list, p.i + 1, p.preview); else popClose(); });
    el('ntPopX').addEventListener('click', popClose);
    el('ntPopAll').addEventListener('click', () => { ui(); popClose(); openPanel('list'); });
    el('ntZoom').addEventListener('click', (e) => { if (e.target.closest('.nt-zbtn')) return; el('ntZoom').hidden = true; });
    el('ntZoomPrev').addEventListener('click', () => S.zoom && S.zoom.step(-1)); el('ntZoomNext').addEventListener('click', () => S.zoom && S.zoom.step(1));
    // Esc: 가장 위 창부터 닫기 (공지 창들이 열려 있을 때만 · 쓰는 중에는 닫지 않음)
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (!el('ntZoom').hidden) el('ntZoom').hidden = true; else if (!el('ntPop').hidden) popClose(); else if (!el('ntPanel').hidden && S.view !== 'edit') closePanel(); else return;
      e.stopPropagation(); e.preventDefault();
    }, true);
    renderBoard();
    setTimeout(refresh, 3000);
    setInterval(tick, 1500);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && S.inLobby && Date.now() - S.lastPeek > 30e3) peek(); });
  }
  return { setup, refresh, peek, open: openPanel, close: closePanel, state: S };
})();
