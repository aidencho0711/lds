// ============================================================
// 10_board.js — 건의 게시판 (v24.5 · 로비 오른쪽 위 메뉴 → 건의 게시판 · 서버 supabase/board.sql)
//  · 누구나 읽고(로그인 없이도) · 로그인한 계정은 "이런 기능을 넣어 주세요" 글을 올림 (제목 60자 · 내용 1000자 · 24시간에 3개 · 1분에 한 번)
//  · 개발자·부개발자: 글마다 수락 · 거절(답변 한 줄 선택) · 되돌리기 · 삭제 — 서버가 관리자인지 다시 확인 (admins)
//  · 글쓴이는 자기 글을 지울 수 있음 · 로그인한 계정은 남의 글에 공감(추천 · 한 번 · 다시 누르면 취소) · 공감순으로 보기
//  · 빨간 점: 개발자·부개발자는 아직 안 본 '검토 중' 글 · 일반 계정은 내 글이 수락·거절됐을 때 (기기에 본 것 기록 — 계정마다)
// ============================================================
const Board = (() => {
  const el = (id) => document.getElementById(id);
  const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const ST = { open: '검토 중', accepted: '수락', rejected: '거절' };
  const ROLE = { dev: '개발자', sub: '부개발자' };
  const TABS = [['all', '전체'], ['top', '공감순'], ['open', '검토 중'], ['accepted', '수락'], ['rejected', '거절'], ['mine', '내 글']];
  const ERR = { auth: '로그인한 뒤에 올릴 수 있습니다', title: '제목은 2~60자로 써 주세요', body: '내용은 1000자까지입니다', daily: '오늘 올릴 수 있는 글을 다 썼습니다 (24시간에 3개)', wait: '잠깐 뒤에 다시 올려 주세요 (1분에 한 번)' };
  const S = { filter: 'all', posts: [], more: false, me: null, counts: null, busy: false, err: '', built: false, judge: null, arm: null, again: false, peekT: 0 };

  // 서버 함수 부르기 (15초 넘으면 실패)
  async function rpc(fn, args) {
    if (!Cloud.enabled) throw new Error('온라인 기능이 꺼져 있습니다');
    const sb = Cloud.client() || await Cloud.sdk();
    const call = sb.rpc(fn, args);
    const tmo = new Promise((_, rej) => setTimeout(() => rej(new Error('서버가 답하지 않습니다 — 잠시 뒤 다시')), 15000));
    const { data, error } = await Promise.race([call, tmo]);
    if (error) throw new Error(Cloud.msgOf ? Cloud.msgOf(error) : error.message);
    return data;
  }
  const uidKey = () => Cloud.uid || 'guest';
  const ago = (iso) => {
    const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
    if (s < 60) return '방금'; if (s < 3600) return `${Math.floor(s / 60)}분 전`; if (s < 86400) return `${Math.floor(s / 3600)}시간 전`;
    if (s < 86400 * 30) return `${Math.floor(s / 86400)}일 전`; const d = new Date(iso); return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
  };
  const isAdmin = () => !!(S.me && S.me.role);

  // ---------- 목록 ----------
  async function load(more) {
    if (S.busy) { S.again = !more; return; }
    S.busy = true; S.err = '';
    if (!more) renderList();
    try {
      const before = more && S.posts.length ? S.posts[S.posts.length - 1].id : null;
      const d = await rpc('board_list', { p_filter: S.filter, p_before: before, p_limit: 30 });
      S.posts = more ? S.posts.concat(d.posts || []) : (d.posts || []); S.more = !!d.more; S.me = d.me || null; S.counts = d.counts || null;
      markSeen();
    } catch (e) { S.err = String(e && e.message || e); }
    S.busy = false;
    if (S.again) { S.again = false; return load(false); }
    renderCompose(); renderTabs(); renderList();
  }

  // ---------- 빨간 점 ----------
  function seen() { return store.get('bdSeen:' + uidKey(), { id: 0, t: 0 }); }
  function markSeen() {
    if (el('bdPanel').hidden || !S.posts.length) return;
    const s = seen(), maxId = Math.max(s.id, ...S.posts.map((p) => p.id)), maxT = Math.max(s.t, ...S.posts.filter((p) => p.mine && p.decided_at).map((p) => Date.parse(p.decided_at)));
    store.set('bdSeen:' + uidKey(), { id: maxId, t: maxT }); dot(false);
  }
  function dot(on) { const d = el('bdDot'); if (d) d.hidden = !on; const m = el('bdMoreDot'); if (m) m.hidden = !on; }
  // 로비에서 3분마다 가볍게 확인 (창이 닫혀 있을 때만)
  async function peek() {
    if (!Cloud.enabled || !Cloud.user || !Cloud.client() || !el('bdPanel').hidden || document.hidden) return;
    try {
      const adm = !!Cloud.admin, d = await rpc('board_list', { p_filter: adm ? 'open' : 'mine', p_before: null, p_limit: 10 }), s = seen();
      const ps = d.posts || [];
      dot(adm ? ps.some((p) => p.id > s.id && !p.mine) : ps.some((p) => p.decided_at && Date.parse(p.decided_at) > s.t));
    } catch (e) { /* 다음에 */ }
  }

  // ---------- 글쓰기 칸 (한 번 만들어 두고 다시 그리지 않음 — 쓰던 글·자판 유지) ----------
  function build() {
    if (S.built) return; S.built = true;
    const box = el('bdCompose');
    const guest = h('div', 'bd-guest'); guest.appendChild(h('span', '', '로그인하면 넣었으면 하는 기능을 올릴 수 있습니다'));
    const lb = h('button', 'btn', '로그인'); lb.type = 'button'; lb.addEventListener('click', () => { close(); Cloud.open(); }); guest.appendChild(lb);
    const form = h('div', 'bd-form');
    const ti = h('input', 'bd-ti'); ti.type = 'text'; ti.maxLength = 60; ti.placeholder = '제목 — 예) 오토바이 스킨을 더 넣어 주세요'; ti.autocomplete = 'off';
    const ta = h('textarea', 'bd-ta'); ta.maxLength = 1000; ta.rows = 3; ta.placeholder = '자세한 내용 (선택) — 어떤 기능인지, 왜 있으면 좋은지';
    const row = h('div', 'bd-row'), cnt = h('span', 'bd-cnt'), quota = h('span', 'bd-quota'), send = h('button', 'btn bd-send', '올리기'); send.type = 'button';
    row.appendChild(quota); row.appendChild(cnt); row.appendChild(send);
    const msg = h('p', 'bd-msg');
    const upd = () => { cnt.textContent = `${ta.value.length} / 1000`; try { store.set('bdDraft:' + uidKey(), { t: ti.value, b: ta.value }); } catch (e) { /* */ } };
    ti.addEventListener('input', upd); ta.addEventListener('input', upd);
    ti.addEventListener('keydown', (e) => e.stopPropagation()); ta.addEventListener('keydown', (e) => e.stopPropagation());   // 게임 단축키로 새지 않게
    send.addEventListener('click', submit);
    form.appendChild(ti); form.appendChild(ta); form.appendChild(row); form.appendChild(msg);
    box.appendChild(guest); box.appendChild(form);
    S.box = { guest, form, ti, ta, cnt, quota, send, msg, upd };
  }
  function renderCompose() {
    build();
    const B = S.box, login = !!Cloud.user;
    B.guest.hidden = login || !Cloud.enabled; B.form.hidden = !login;
    if (!Cloud.enabled) { B.guest.hidden = false; B.guest.firstChild.textContent = '온라인 기능이 꺼져 있어 게시판을 쓸 수 없습니다'; B.guest.lastChild.hidden = true; }
    if (S.me && S.me.login) { const left = Math.max(0, S.me.daily - S.me.used); B.quota.textContent = `오늘 ${S.me.used} / ${S.me.daily}개`; B.quota.classList.toggle('bad', left === 0); B.send.disabled = S.sending || left === 0; }
    else B.send.disabled = !!S.sending;
    B.cnt.textContent = `${B.ta.value.length} / 1000`;
  }
  async function submit() {
    const B = S.box, t = B.ti.value.trim(), b = B.ta.value.trim();
    if (t.length < 2) { B.msg.textContent = ERR.title; B.msg.className = 'bd-msg bad'; B.ti.focus(); return; }
    S.sending = true; renderCompose(); B.msg.textContent = '올리는 중…'; B.msg.className = 'bd-msg';
    try {
      const r = await rpc('board_post', { p_title: t, p_body: b });
      if (r && r.ok) {
        B.ti.value = ''; B.ta.value = ''; B.upd(); B.msg.textContent = '올렸습니다 — 개발자가 읽고 수락·거절을 알려 드립니다'; B.msg.className = 'bd-msg ok';
        try { Audio.ui(); } catch (e) { /* */ }
        S.filter = S.filter === 'mine' ? 'mine' : 'all';
        S.sending = false; await load(false); return;
      }
      B.msg.textContent = ERR[r && r.err] || '올리지 못했습니다'; B.msg.className = 'bd-msg bad';
    } catch (e) { B.msg.textContent = String(e && e.message || e); B.msg.className = 'bd-msg bad'; }
    S.sending = false; renderCompose();
  }

  // ---------- 거르기 칸 ----------
  function renderTabs() {
    const box = el('bdTabs'); box.innerHTML = '';
    for (const [k, nm] of TABS) {
      if (k === 'mine' && !Cloud.user) continue;
      const n = S.counts && S.counts[k] != null ? ` ${S.counts[k]}` : '';
      const b = h('button', 'bd-tab' + (S.filter === k ? ' on' : ''), nm + n); b.type = 'button';
      b.addEventListener('click', () => { if (S.filter === k) return; S.filter = k; S.posts = []; S.judge = null; renderTabs(); load(false); try { Audio.ui(); } catch (e) { /* */ } });
      box.appendChild(b);
    }
    const r = h('button', 'bd-tab bd-re', '새로 고침'); r.type = 'button'; r.addEventListener('click', () => load(false)); box.appendChild(r);
  }

  // ---------- 글 목록 ----------
  function renderList() {
    const box = el('bdList'); box.innerHTML = '';
    if (S.err) { box.appendChild(h('p', 'bd-empty bad', S.err)); }
    if (!S.posts.length) { if (!S.err) box.appendChild(h('p', 'bd-empty', S.busy ? '불러오는 중…' : S.filter === 'mine' ? '아직 올린 글이 없습니다' : S.filter === 'top' ? '아직 공감을 받은 글이 없습니다' : '아직 글이 없습니다 — 처음으로 올려 보세요')); return; }
    for (const p of S.posts) box.appendChild(card(p));
    if (S.more) { const m = h('button', 'btn ghost bd-more', S.busy ? '불러오는 중…' : '더 보기'); m.type = 'button'; m.disabled = S.busy; m.addEventListener('click', () => load(true)); box.appendChild(m); }
  }
  // v24.5 공감(추천) 버튼 — 누르면 바로 바뀌고(서버 답으로 맞춤) · 다시 누르면 취소 · 손님·자기 글은 안내만
  const THUMB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10.5v9H4.5v-9z"/><path d="M7 10.5l3.6-6.3c1.4-.4 2.6.6 2.3 2.1l-.7 3.2h5.6c1.3 0 2.2 1.2 1.9 2.4l-1.6 6.3c-.2.8-1 1.3-1.8 1.3H7"/></svg>';
  function likeBtn(p) {
    const b = h('button', 'bd-like' + (p.liked ? ' on' : '') + (p.mine ? ' self' : '')); b.type = 'button';
    b.innerHTML = THUMB; b.appendChild(h('span', '', String(p.likes || 0)));
    b.title = p.mine ? '내 글에는 공감할 수 없습니다' : p.liked ? '공감 취소' : '공감';
    b.addEventListener('click', (e) => { e.stopPropagation(); like(p, b); });
    return b;
  }
  async function like(p, b) {
    const say = (t) => { const m = b.closest('.bd-card'); const s = m && m.querySelector('.bd-amsg, .bd-lmsg'); if (s) s.textContent = t; else if (m) { const x = h('div', 'bd-lmsg', t); m.appendChild(x); setTimeout(() => x.remove(), 3000); } };
    if (!Cloud.user) { say('로그인하면 공감할 수 있습니다'); return; }
    if (p.mine) { say('내 글에는 공감할 수 없습니다'); return; }
    if (p._busy) return; p._busy = true;
    const was = { liked: p.liked, likes: p.likes || 0 };
    p.liked = !was.liked; p.likes = Math.max(0, was.likes + (p.liked ? 1 : -1)); paint();
    try { Audio.ui(); } catch (e) { /* */ }
    try {
      const r = await rpc('board_like', { p_id: p.id });
      if (r && r.ok) { p.liked = !!r.liked; p.likes = r.likes | 0; }
      else { Object.assign(p, was); say(r && r.err === 'notfound' ? '이미 지워진 글입니다' : r && r.err === 'self' ? '내 글에는 공감할 수 없습니다' : '공감하지 못했습니다'); }
    } catch (e) { Object.assign(p, was); say(String(e && e.message || e)); }
    p._busy = false; paint();
    function paint() { b.classList.toggle('on', !!p.liked); b.lastChild.textContent = String(p.likes || 0); b.title = p.liked ? '공감 취소' : '공감'; }
  }
  function card(p) {
    const c = h('article', `bd-card st-${p.status}`);
    const top = h('div', 'bd-ch'); top.appendChild(h('span', 'bd-st', ST[p.status] || p.status)); top.appendChild(h('b', 'bd-title', p.title)); top.appendChild(likeBtn(p)); c.appendChild(top);
    const meta = h('div', 'bd-meta'); meta.appendChild(h('span', 'bd-au', p.author_name));
    if (p.author_role) meta.appendChild(h('span', 'bd-role', (p.author_role === 'sub' && p.author_title) || ROLE[p.author_role] || '운영'));   // v38.1 부개발자 직함 (board.sql author_title)
    if (p.mine) meta.appendChild(h('span', 'bd-role me', '내 글'));
    meta.appendChild(h('span', '', `· ${ago(p.created_at)} · #${p.id}`)); c.appendChild(meta);
    if (p.body) { const b = h('div', 'bd-body', p.body); b.addEventListener('click', () => c.classList.toggle('open')); c.appendChild(b); }
    if (p.status !== 'open') {
      const n = h('div', 'bd-note'); n.appendChild(h('small', '', `${p.status === 'accepted' ? '수락' : '거절'} · ${p.decided_by || '개발자'}${p.decided_at ? ' · ' + ago(p.decided_at) : ''}`));
      if (p.note) n.appendChild(h('div', 'bd-ntxt', p.note));
      c.appendChild(n);
    }
    const adm = isAdmin(), acts = h('div', 'bd-acts'), msg = h('span', 'bd-amsg');
    const act = (label, cls, fn) => { const b = h('button', 'btn ' + cls, label); b.type = 'button'; b.addEventListener('click', fn); acts.appendChild(b); return b; };
    if (adm) {
      if (p.status !== 'accepted') act('수락', 'bd-ok', () => { S.judge = { id: p.id, st: 'accepted' }; renderList(); });
      if (p.status !== 'rejected') act('거절', 'bd-no', () => { S.judge = { id: p.id, st: 'rejected' }; renderList(); });
      if (p.status !== 'open') act('되돌리기', 'ghost', () => decide(p, 'open', '', msg));
    }
    if (adm || p.mine) {
      const armed = S.arm === p.id, d = act(armed ? '정말 지울까요?' : '삭제', 'ghost bd-del' + (armed ? ' armed' : ''), () => {
        if (S.arm !== p.id) { S.arm = p.id; renderList(); setTimeout(() => { if (S.arm === p.id) { S.arm = null; renderList(); } }, 3500); return; }
        S.arm = null; remove(p, msg);
      });
      d.title = '글을 지웁니다 (되돌릴 수 없음)';
    }
    if (acts.childNodes.length) { acts.appendChild(msg); c.appendChild(acts); }
    // 수락·거절 답변 칸 (선택)
    if (adm && S.judge && S.judge.id === p.id) {
      const j = h('div', 'bd-judge'), inp = h('input', 'bd-ti'); inp.type = 'text'; inp.maxLength = 300; inp.placeholder = S.judge.st === 'accepted' ? '답변 (선택) — 예) 다음 업데이트에 넣겠습니다' : '답변 (선택) — 예) 게임 균형 때문에 어렵습니다';
      inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') go.click(); });
      const go = h('button', 'btn ' + (S.judge.st === 'accepted' ? 'bd-ok' : 'bd-no'), S.judge.st === 'accepted' ? '수락하기' : '거절하기'); go.type = 'button';
      const no = h('button', 'btn ghost', '취소'); no.type = 'button'; no.addEventListener('click', () => { S.judge = null; renderList(); });
      go.addEventListener('click', () => { const st = S.judge.st; S.judge = null; decide(p, st, inp.value, msg); });
      j.appendChild(inp); j.appendChild(go); j.appendChild(no); c.appendChild(j);
      setTimeout(() => inp.focus(), 30);
    }
    return c;
  }
  async function decide(p, st, note, msg) {
    msg.textContent = '처리 중…';
    try {
      const r = await rpc('board_decide', { p_id: p.id, p_status: st, p_note: note || '' });
      if (r !== 'ok') { msg.textContent = { denied: '개발자·부개발자만 할 수 있습니다', notfound: '이미 지워진 글입니다', note: '답변은 300자까지입니다' }[r] || '처리하지 못했습니다'; return; }
      try { Audio.ui(); } catch (e) { /* */ }
      load(false);
    } catch (e) { msg.textContent = String(e && e.message || e); }
  }
  async function remove(p, msg) {
    msg.textContent = '지우는 중…';
    try {
      const r = await rpc('board_delete', { p_id: p.id });
      if (r !== 'ok' && r !== 'notfound') { msg.textContent = r === 'denied' ? '지울 수 없는 글입니다' : '지우지 못했습니다'; return; }
      S.posts = S.posts.filter((q) => q.id !== p.id); renderList(); load(false);
    } catch (e) { msg.textContent = String(e && e.message || e); }
  }

  // ---------- 열기 · 닫기 ----------
  function open() {
    build();
    // 쓰던 글은 계정마다 따로 — 다른 계정으로 바뀌었으면 그 계정의 초안으로 (없으면 비움)
    if (S.boxUid !== uidKey()) { S.boxUid = uidKey(); const dr = store.get('bdDraft:' + uidKey(), null) || {}; S.box.ti.value = dr.t || ''; S.box.ta.value = dr.b || ''; }
    S.box.msg.textContent = ''; S.box.msg.className = 'bd-msg'; S.judge = null; S.arm = null;
    if (S.filter === 'mine' && !Cloud.user) S.filter = 'all';
    el('bdPanel').hidden = false; renderCompose(); renderTabs(); load(false);
  }
  function close() { el('bdPanel').hidden = true; }
  function init() {
    el('bdBtn').addEventListener('click', () => { try { Audio.init(); Audio.ui(); } catch (e) { /* 소리 없이도 */ } open(); });
    el('bdClose').addEventListener('click', close);
    el('bdPanel').addEventListener('click', (e) => { if (e.target === el('bdPanel')) close(); });
    setTimeout(peek, 8000);
    setInterval(() => { if (typeof G === 'undefined' || G.state === 'lobby') peek(); }, 180000);
  }
  return { init, open, close, load, peek, state: S };
})();
