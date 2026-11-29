// ============================================================
// 10_dev_ask.js — 클로드에게 요청 (개발자·부개발자만 · v24.4)
//  · 로비 오른쪽 위 ✦ 버튼(askBtn) · 개발자 도구 맨 위 '클로드에게 요청' → 창(#askPanel)
//  · 보내기: 대상(LDR · 백룸 · 다른 게임 — 서버 claude_targets) · 내용(6000자) · 스크린샷 3장(3D 화면 찍기 · 사진 고르기 — JPEG 로 줄임) · 이어서 보낼 앞 요청
//    → 서버 claude_req_send(supabase/claude.sql)가 관리자인지 확인하고 클라우드의 클로드(Claude Code 루틴)를 바로 깨운다
//    깨우는 토큰은 서버(Vault)에만 있다 — 이 파일·번들에는 비밀값이 없다
//  · 목록: 상태 · 진행 한 줄 · 클로드의 답(새 것이 위) · 커밋 · 미리보기·운영 링크 · 세션 링크 (개발자는 모든 요청 · 부개발자는 자기 것)
//    개발자: 수락하고 진행(부개발자의 큰·이상한 요청) · 승인하고 배포(브랜치 @ 커밋 · 바뀐 코드 보기와 함께) · 거절 / 보낸 사람: 취소 · 다시 시도 / 모두: 이어서 요청
//  · 창이 열려 있으면 5초마다, 닫혀 있어도 진행 중인 요청이 있으면 40초 · 결정을 기다리는 요청이 있거나 개발자면 2분마다 다시 받아 새 소식을 알린다
//    (버튼 빨간 점 · 알림은 같은 소식에 한 번) · 서버 호출은 20초(보내기 60초)가 지나면 실패로 본다
//  · 초안 · 본 소식은 계정마다 이 기기에 (다른 계정에 남지 않음)
//  · 처리 규칙(어디까지 바로 배포하는지 · 부개발자 범위)은 docs/claude-inbox.md · 서버가 지키는 것은 supabase/claude.sql 머리말
// ============================================================
const Ask = (() => {
  const MAX_SHOT = 320000, MAX_SHOTS = 3, MAX_BODY = 6000, SEP = '\n\n──────\n';
  const S = { tgt: store.get('askTgt', 'ldr') || 'ldr', shots: [], ref: null, info: null, list: null, err: '', busy: false, picking: false, msg: '', bad: false, sig: '',
    exp: {}, det: {}, res: {}, sure: '', sureAt: 0, sureT: null, pollT: null, seen: {}, told: {}, ta: null, uid: null, box: null };
  const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const is = () => Dev.is();
  const dev = () => is() && !Dev.sub();
  const isOpen = () => { const p = $('askPanel'); return !!p && !p.hidden; };
  const missing = (e) => !!e && (e.code === 'PGRST202' || /could not find|does not exist/i.test(String(e.message || '')));
  const errText = (e) => missing(e) ? '서버 설정 필요: Supabase SQL Editor 에서 supabase/claude.sql 을 실행해 주세요' : /not admin/i.test(String((e && e.message) || '')) ? '개발자·부개발자 계정만 쓸 수 있습니다' : e && e.timeout ? e.message : Cloud.msgOf(e);
  const SEND_ERR = { denied: '개발자·부개발자 계정만 보낼 수 있습니다', target: '없는 대상입니다 — 창을 닫았다 다시 열어 주세요', body: `내용은 2~${MAX_BODY}자로 적어 주세요`,
    shots: '스크린샷은 3장까지입니다 (너무 큰 사진은 다시 골라 주세요)', ref: '이어서 보낼 앞 요청을 찾을 수 없습니다',
    busy: '아직 끝나지 않은 요청이 많습니다 — 하나가 끝난 뒤 보내 주세요 (개발자 5 · 부개발자 3)', daily: '24시간에 보낼 수 있는 수를 다 썼습니다 (개발자 40 · 부개발자 6)' };
  const ACT_RES = { denied: '권한이 없습니다 (수락·승인·배포 다시 시도는 개발자만)', notfound: '없는 요청입니다', state: '지금 상태에서는 할 수 없습니다 — 목록을 새로 받았습니다',
    wait: '아직 기다리는 중입니다 (깨운 지 10분 · 작업 소식이 끊긴 지 3시간이 지나면 다시 시도할 수 있음)', limit: '이 요청은 다시 시도를 2번 썼습니다 — 개발자가 다시 시도하거나 새로 보내 주세요',
    busy: '아직 끝나지 않은 요청이 많아 다시 시도할 수 없습니다 (부개발자 3개)' };
  // 상태 → [이름, 색 묶음]
  const ST = { queued: ['대기', 'q'], working: ['작업 중', 'w'], accept: ['개발자 수락 대기', 'a'], review: ['배포 승인 대기', 'a'], approved: ['배포 대기', 'w'],
    done: ['완료', 'd'], failed: ['실패', 'f'], refused: ['거절', 'x'], canceled: ['취소', 'x'] };
  const OPEN = ['queued', 'working', 'approved'], WAIT = ['accept', 'review'], NOTE = ['done', 'failed', 'refused', 'review', 'accept'];
  const TGT0 = [{ key: 'ldr', name: 'Last Drop Royale', ship: 'auto' }, { key: 'br', name: '백룸 (THE BACKROOMS)', ship: 'review' }, { key: 'new', name: '새 게임 · 기타', ship: 'none' }];
  const targets = () => (S.info && S.info.targets && S.info.targets.length ? S.info.targets : TGT0);
  const tgtOf = (k) => targets().find((x) => x.key === k) || null;
  const tgtName = (k) => { const t = tgtOf(k); return t ? t.name : k; };
  const shipHint = (t) => t.ship === 'none' ? '답·계획만' : t.ship === 'auto' && dev() ? '끝나면 바로 운영' : '개발자 승인 후 운영';
  const tms = (t) => (t ? new Date(t).getTime() : 0);
  const ago = (t) => { if (!t) return ''; const s = (Date.now() - tms(t)) / 1000; return s < 60 ? '방금' : s < 3600 ? `${Math.floor(s / 60)}분 전` : s < 86400 ? `${Math.floor(s / 3600)}시간 전` : new Date(t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }); };
  const dur = (ms) => { const m = Math.floor(ms / 60000); return m < 1 ? '1분 안' : m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간 ${m % 60}분`; };
  const label = (r) => r.status === 'working' && r.job === 'ship' ? '배포 중' : (ST[r.status] || [r.status])[0];
  const say = (t, bad) => { S.msg = t || ''; S.bad = !!bad; const m = $('askMsg'); if (m) { m.textContent = S.msg; m.className = 'ask-msg' + (S.bad ? ' bad' : ''); } };
  const stale = (r) => r.status === 'working' && Date.now() - tms(r.updated_at) > 3 * 3600e3;
  // 다시 시도할 수 있는가 (서버 claude_req_retry 와 같은 조건 — 서버가 다시 확인)
  function canRetry(r) {
    if (r.probe || (r.job === 'ship' && !dev()) || (!dev() && (r.retries || 0) >= 2)) return false;
    if (r.status === 'failed') return true;
    if (r.status === 'queued' || r.status === 'approved') return r.fire_ok === false || !!r.fire_err || !r.fired_at || Date.now() - tms(r.fired_at) > 600e3;
    return stale(r);
  }
  // 사람이 손을 써야 움직이는 행 (자동으로 바뀌지 않음) — 40초 다시 받기에서 뺀다 (Vault 대기 'setup' · 1분 뒤 자동 다시는 그대로)
  const stuck = (r) => r.status === 'working' ? stale(r)
    : r.fire_err !== 'setup' && !(r.fire_ok === false && r.fire_retry && r.fire_n < 3) && !!r.fired_at && Date.now() - tms(r.fired_at) > 600e3;

  // ---------- 서버 ----------
  //  모든 호출에 시간 제한 — 멈춘 요청 하나가 목록·보내기를 계속 붙잡지 않게
  function rpc(fn, args, ms = 20000) {
    const c = Cloud.client(); if (!c) return Promise.reject(new Error('로그인이 필요합니다'));
    const ac = typeof AbortController === 'function' ? new AbortController() : null;
    let q = c.rpc(fn, args); if (ac && q && typeof q.abortSignal === 'function') q = q.abortSignal(ac.signal);
    let t; const to = new Promise((_, rej) => { t = setTimeout(() => { if (ac) ac.abort(); rej(Object.assign(new Error('서버 응답이 없습니다 (시간 초과) — 잠시 뒤 다시'), { timeout: true })); }, ms); });
    return Promise.race([Promise.resolve(q), to]).finally(() => clearTimeout(t));
  }
  async function loadInfo() {
    if (!Cloud.user || !is()) return;
    const uid = Cloud.uid;
    try { const { data, error } = await rpc('claude_req_info'); if (error) throw error; if (uid !== Cloud.uid || !is()) return; S.info = data || null; }
    catch (e) { if (!missing(e)) console.warn(e); }
    if (isOpen()) renderCompose();
  }
  // 목록 받기 — 받는 중에 또 부르면(버튼을 누른 직후 등) 지금 것이 끝난 뒤 한 번 더 받아 그 결과까지 기다린다
  let lp = null, again = false;
  function load() {
    if (lp) { again = true; return lp; }
    lp = (async () => { do { again = false; await loadOnce(); } while (again); })().finally(() => { lp = null; });
    return lp;
  }
  async function loadOnce() {
    if (!Cloud.user || !is()) return;
    const uid = Cloud.uid;
    try {
      const { data, error } = await rpc('claude_req_list', { p_limit: 30 });
      if (error) throw error;
      if (uid !== Cloud.uid || !is()) return;   // 받는 사이 로그아웃·다른 계정
      S.list = Array.isArray(data) ? data : []; S.err = '';
      news();
    } catch (e) { if (uid === Cloud.uid) S.err = errText(e); }
    if (isOpen()) renderList();
    badge();
  }
  // 버튼 동작 (취소 · 수락 · 승인 · 다시 시도) → 결과는 그 카드에 (위 글줄은 화면 밖일 수 있음)
  async function act(fn, id, okMsg) {
    S.sure = ''; clearTimeout(S.sureT);
    let t, bad;
    try { const { data, error } = await rpc(fn, { p_id: id }); if (error) throw error; bad = data !== 'ok'; t = bad ? ACT_RES[data] || `실패: ${data}` : okMsg; }
    catch (e) { t = errText(e); bad = true; }
    S.res[id] = { t, bad }; say(t, bad);
    setTimeout(() => { if (S.res[id] && S.res[id].t === t) { delete S.res[id]; S.sig = ''; renderList(); } }, 9000);
    Audio.ui(); S.sig = ''; await load(); loadInfo(); poll();
  }
  // 요청 하나 전부 (펼쳤을 때 — 잘린 내용·답 · 스크린샷)
  async function detail(id) {
    if (S.det[id] && !S.det[id].err) return;
    S.det[id] = { busy: true };
    try {
      const { data, error } = await rpc('claude_req_get', { p_id: id }); if (error) throw error;
      S.det[id] = data ? { body: String(data.body || ''), reply: data.reply == null ? null : String(data.reply), at: data.updated_at,
        shots: (Array.isArray(data.shots) ? data.shots : []).filter((u) => typeof u === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(u)) } : { err: '볼 수 없는 요청입니다' };
    } catch (e) { S.det[id] = { err: errText(e) }; }
    if (isOpen()) { S.sig = ''; renderList(); }
  }

  // ---------- 새 소식 (빨간 점 · 알림) ----------
  //  S.seen: 요청 번호 → 이 계정이 창에서 마지막으로 본 상태 (빨간 점 · 'new' 표시) · 처음 보는 요청은 조용히 지금 상태로
  //  S.told: 요청 번호 → 이미 알린 '상태@바뀐 시각' (같은 소식을 40초마다 되풀이하지 않게 · 실패 → 다시 시도 → 실패는 다시 알림)
  const keyOf = (k) => k + ':' + (S.uid || '-');
  function news() {
    const open = isOpen(), out = [];
    for (const r of S.list || []) {
      const was = S.seen[r.id], tag = r.status + '@' + r.updated_at;
      // 처음 보는 요청은 조용히 기억 — 다만 개발자에게 부개발자의 수락·승인 대기는 처음 봐도 알린다 (그동안 받지 않았던 것)
      if (was === undefined && !open && dev() && r.author !== Cloud.uid && WAIT.includes(r.status) && S.told[r.id] !== tag) { S.told[r.id] = tag; out.push(r); }
      if (was === undefined || open) { S.seen[r.id] = r.status; continue; }
      if (was !== r.status && NOTE.includes(r.status) && (r.author === Cloud.uid || dev()) && S.told[r.id] !== tag) { S.told[r.id] = tag; out.push(r); }
    }
    const keep = Object.keys(S.seen).map(Number).sort((a, b) => b - a).slice(0, 80), o = {}, t2 = {};
    for (const k of keep) { o[k] = S.seen[k]; if (S.told[k]) t2[k] = S.told[k]; }
    S.seen = o; S.told = t2; store.set(keyOf('askSeen'), S.seen); store.set(keyOf('askTold'), S.told);
    if (!open && out.length) {
      const r = out[0], t = `클로드 · 요청 #${r.id} ${label(r)}` + (out.length > 1 ? ` 외 ${out.length - 1}개` : '') + ' — ✦ 버튼에서 보기';
      if (G.state === 'lobby') HUD.lobbyNote(t, 6000); else HUD.toast(t, 'info');
    }
  }
  const unseen = () => (S.list || []).filter((r) => S.seen[r.id] !== undefined && S.seen[r.id] !== r.status && NOTE.includes(r.status)).length;
  function badge() {
    const need = dev() && (S.list || []).some((r) => WAIT.includes(r.status)), on = is() && !isOpen() && (unseen() > 0 || need);
    for (const id of ['askDot', 'devAskDot']) { const d = $(id); if (d) d.hidden = !on; }
  }
  function seeAll() { for (const r of S.list || []) S.seen[r.id] = r.status; store.set(keyOf('askSeen'), S.seen); badge(); }

  // ---------- 다시 받기 ----------
  //  창이 열려 있으면 5초 · 닫혀 있으면 진행 중(손이 필요 없는 것)이 있을 때 40초 · 결정을 기다리는 요청이 있거나 · 받기에 실패했거나 · 개발자면 2분 · 탭이 숨어 있으면 건너뜀
  function poll() {
    clearTimeout(S.pollT); S.pollT = null;
    if (!is()) return;
    const L = S.list, live = (L || []).some((r) => OPEN.includes(r.status) && !stuck(r)), wait = !L || L.some((r) => WAIT.includes(r.status));
    const ms = isOpen() ? 5000 : live ? 40000 : dev() || wait ? 120000 : 0;
    if (ms) S.pollT = setTimeout(async () => { if (!document.hidden) await load(); poll(); }, ms);
  }

  // ---------- 스크린샷 ----------
  //  긴 변 1600px 에서 시작해 JPEG 로 줄이며 32만 자(약 230KB) 안에 들 때까지 (서버는 장마다 40만 자 · 모두 100만 자)
  function shrink(src, w0, h0) {
    if (!w0 || !h0) return null;
    let side = 1600, q = 0.78;
    for (let i = 0; i < 8; i++) {
      const k = Math.min(1, side / Math.max(w0, h0)), w = Math.max(1, Math.round(w0 * k)), hh = Math.max(1, Math.round(h0 * k));
      const c = document.createElement('canvas'); c.width = w; c.height = hh;
      const g = c.getContext('2d'); g.fillStyle = '#0d1113'; g.fillRect(0, 0, w, hh); g.drawImage(src, 0, 0, w, hh);
      const url = c.toDataURL('image/jpeg', q);
      if (url.length <= MAX_SHOT && /^data:image\/jpeg;base64,/.test(url)) return url;
      side = Math.round(side * 0.8); q = Math.max(0.5, q - 0.06);
    }
    return null;
  }
  // 지금 3D 화면 (글자·버튼 같은 화면 위 UI 는 빠짐 — 전체 화면은 기기 캡처를 '사진 고르기'로)
  //  같은 차례 안에서 그리고 바로 읽어야 한다 (그린 화면은 다음 차례에 지워짐)
  function capture3d() {
    if (S.picking || S.busy) return;
    if (S.shots.length >= MAX_SHOTS) { say('스크린샷은 3장까지입니다', true); return; }
    try {
      drawNow();
      const cv = G.renderer.domElement, url = shrink(cv, cv.width, cv.height);
      if (!url) throw new Error('너무 큽니다');
      S.shots.push({ url, kb: Math.round(url.length * 0.75 / 1024), k: '3D 화면' }); say('3D 화면을 붙였습니다 (화면 위 글자·버튼은 빠짐)');
    } catch (e) { say('화면을 찍지 못했습니다: ' + ((e && e.message) || e), true); }
    renderCompose();
  }
  function fileShot(f) {
    return new Promise((res) => {
      const u = URL.createObjectURL(f), im = new Image();
      const end = (v) => { URL.revokeObjectURL(u); res(v); };
      im.onload = () => { try { end(shrink(im, im.naturalWidth, im.naturalHeight)); } catch (e) { end(null); } };
      im.onerror = () => end(null);
      im.src = u;
    });
  }
  // 고른 사진들: 하나씩 줄여 붙임 — 줄이는 동안 다른 붙이기·보내기는 막고, 3장이 차면 나머지는 버림 · 그사이 계정이 바뀌면 버림
  async function pick(files) {
    const L = [...(files || [])].filter((f) => /^image\//.test(f.type || ''));
    if (!L.length || S.picking) return;
    if (S.shots.length >= MAX_SHOTS) { say('스크린샷은 3장까지입니다', true); return; }
    const uid0 = S.uid; let bad = 0, over = 0;
    S.picking = true; say('사진을 줄이는 중…'); renderCompose();
    try {
      for (const f of L) {
        const url = await fileShot(f);
        if (S.uid !== uid0) return;
        if (!url) { bad++; continue; }
        if (S.shots.length >= MAX_SHOTS) { over++; continue; }
        S.shots.push({ url, kb: Math.round(url.length * 0.75 / 1024), k: f.name || '사진' });
      }
      say(bad ? `${bad}장은 읽지 못했습니다` : over ? '3장까지만 붙였습니다' : '사진을 붙였습니다', !!bad);
    } finally { S.picking = false; if (S.uid === uid0) renderCompose(); }
  }

  // ---------- 보내기 ----------
  async function send() {
    if (S.busy || S.picking || !S.ta) return;
    const body = String(S.ta.value || '').normalize('NFC').trim();
    if (body.length < 2) { say('내용을 적어 주세요 (2자 이상)', true); return; }
    if (body.length > MAX_BODY) { say(`내용은 ${MAX_BODY}자까지입니다`, true); return; }
    if (S.shots.length > MAX_SHOTS) { say('스크린샷은 3장까지입니다', true); return; }
    if (!Cloud.user) { say('로그인이 필요합니다', true); return; }
    const uid0 = S.uid;
    S.busy = true; say(S.shots.length ? `스크린샷 ${S.shots.length}장과 함께 보내는 중…` : '보내는 중…'); renderCompose();
    try {
      const { data, error } = await rpc('claude_req_send', { p_target: S.tgt, p_body: body, p_shots: S.shots.map((s) => s.url), p_ref: S.ref }, 60000);
      if (error) throw error;
      if (S.uid !== uid0) return;
      if (data && data.id) {
        S.ta.value = ''; store.set(keyOf('askDraft'), ''); S.shots = []; S.ref = null; S.seen[data.id] = 'queued';
        say(`요청 #${data.id} 을 보냈습니다 — 클로드를 깨웠습니다. 진행은 아래 목록에서 볼 수 있습니다`);
        Audio.ui();
      } else say(SEND_ERR[data && data.err] || `보내지 못했습니다: ${(data && data.err) || '알 수 없음'}`, true);
    } catch (e) { say(e && e.timeout ? '보냈는지 확인하지 못했습니다 — 아래 목록에서 확인한 뒤 없으면 다시 보내 주세요' : errText(e), true); }
    finally { S.busy = false; }
    renderCompose(); await load(); loadInfo(); poll();
  }

  // ---------- 그리기 ----------
  //  글: 서버 글은 모두 textContent 로 · 링크는 https 주소만 <a> 로 (목록의 커밋·링크는 서버가 모양을 확인한 것)
  function linkify(text, cls) {
    const box = h('div', cls || 'ask-txt'), re = /(https:\/\/[^\s<>"'`]+)/g; let i = 0, m;
    const s = String(text || '');
    while ((m = re.exec(s))) {
      if (m.index > i) box.appendChild(document.createTextNode(s.slice(i, m.index)));
      const u = m[1].replace(/[),.;:!?]+$/, ''), a = h('a', '', u); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; box.appendChild(a);
      i = m.index + u.length; re.lastIndex = i;
    }
    if (i < s.length) box.appendChild(document.createTextNode(s.slice(i)));
    return box;
  }
  const extA = (cls, text, url) => { const a = h('a', cls, text); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; };
  // 입력칸을 한 번 만들어 둔다 — 창을 다시 그려도 떼어 내지 않음 (쓰던 글 · 커서 · 휴대폰 자판 · 한글 조합 유지)
  function makeTa() {
    const ta = S.ta = h('textarea', 'ask-ta'); ta.id = 'askText'; ta.rows = 3; ta.maxLength = MAX_BODY; ta.spellcheck = false;
    ta.placeholder = '고칠 것이나 더할 것을 적어 주세요 — 어디서(화면·모드·맵), 무엇이, 어떻게 되길 바라는지. 스크린샷을 붙이면 더 정확합니다';
    let dT = null;
    ta.addEventListener('input', () => { const n = $('askCount'); if (n) n.textContent = `${ta.value.length} / ${MAX_BODY}`; clearTimeout(dT); const u = S.uid; dT = setTimeout(() => { if (u === S.uid) store.set(keyOf('askDraft'), ta.value); }, 400); });
    // 게임 단축키가 입력을 가로채지 않게 (09_player.js 는 INPUT·SELECT 만 건너뜀) · Ctrl+Enter 보내기 · Esc 닫기
    ta.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } else if (e.key === 'Escape') { e.preventDefault(); close(); } });
    ta.addEventListener('keyup', (e) => e.stopPropagation());
    ta.value = store.get(keyOf('askDraft'), '') || '';
  }
  function renderCompose() {
    const host = $('askCompose'); if (!host) return;
    if (!S.ta) makeTa();
    if (!S.box || S.box.host !== host) {
      host.innerHTML = '';
      S.box = { host, top: h('div', 'ask-ctop'), bot: h('div', 'ask-cbot') };
      host.append(S.box.top, S.ta, S.box.bot);
    }
    const top = S.box.top, bot = S.box.bot, role = dev() ? 'dev' : 'sub', I = S.info, lock = S.busy || S.picking;
    top.innerHTML = ''; bot.innerHTML = '';
    if (!targets().some((t) => t.key === S.tgt)) S.tgt = targets()[0].key;
    // 대상
    const tg = h('div', 'ask-tgts');
    for (const t of targets()) {
      const b = h('button', 'ask-tgt' + (t.key === S.tgt ? ' on' : '')); b.type = 'button'; b.disabled = lock;
      b.appendChild(h('b', '', t.name)); b.appendChild(h('small', '', shipHint(t)));
      b.onclick = () => { S.tgt = t.key; store.set('askTgt', t.key); Audio.ui(); renderCompose(); };
      tg.appendChild(b);
    }
    top.appendChild(tg);
    // 이어서
    if (S.ref) {
      const rf = h('div', 'ask-refbar'); rf.appendChild(h('span', '', `↪ #${S.ref} 에 이어서 보냅니다 (앞 요청의 답·커밋을 클로드가 같이 봄)`));
      const x = h('button', 'btn sm ghost', '✕'); x.type = 'button'; x.onclick = () => { S.ref = null; renderCompose(); }; rf.appendChild(x); top.appendChild(rf);
    }
    S.ta.disabled = S.busy;
    // 스크린샷 · 보내기
    const row = h('div', 'ask-row');
    const cap = h('button', 'btn sm', '📷 3D 화면 찍기'); cap.type = 'button'; cap.disabled = lock || S.shots.length >= MAX_SHOTS; cap.title = '지금 게임 3D 화면 (화면 위 글자·버튼은 빠짐)'; cap.onclick = () => { Audio.ui(); capture3d(); };
    const fi = h('input', ''); fi.type = 'file'; fi.accept = 'image/*'; fi.multiple = true; fi.hidden = true; fi.onchange = () => { pick(fi.files); fi.value = ''; };
    const pk = h('button', 'btn sm', S.picking ? '줄이는 중…' : '🖼 사진·캡처 고르기'); pk.type = 'button'; pk.disabled = lock || S.shots.length >= MAX_SHOTS; pk.onclick = () => { Audio.ui(); fi.click(); };
    row.append(cap, pk, fi);
    const cnt = h('span', 'ask-count', `${S.ta.value.length} / ${MAX_BODY}`); cnt.id = 'askCount'; row.appendChild(cnt);
    const go = h('button', 'btn amber ask-send', S.busy ? '보내는 중…' : '보내기'); go.type = 'button'; go.disabled = lock; go.title = 'Ctrl+Enter'; go.onclick = () => send();
    row.appendChild(go); bot.appendChild(row);
    if (S.shots.length) {
      const sh = h('div', 'ask-shots');
      S.shots.forEach((s, i) => {
        const f = h('div', 'ask-shot'), im = h('img', ''); im.src = s.url; im.alt = ''; im.onclick = () => zoom(s.url); f.appendChild(im);
        f.appendChild(h('small', '', `${s.kb}KB`));
        const x = h('button', 'ask-shotx', '✕'); x.type = 'button'; x.title = '빼기'; x.disabled = lock; x.onclick = () => { S.shots.splice(i, 1); renderCompose(); }; f.appendChild(x);
        sh.appendChild(f);
      });
      bot.appendChild(sh);
    }
    // 규칙 안내
    bot.appendChild(h('div', 'ask-rule', role === 'dev'
      ? '개발자 요청 — LDR 은 끝나면 바로 운영 배포 · 백룸·다른 게임은 브랜치와 미리보기까지 만든 뒤 여기서 「승인하고 배포」를 누르면 그 커밋을 운영에 올립니다'
      : '부개발자 요청 — 운영 배포는 모두 개발자 승인 후 · 큰 업데이트나 이상한 요청은 개발자가 먼저 수락해야 시작 · 관리자 권한·계정·밴·재화 지급·서버 SQL·비밀값은 바꾸지 않습니다'));
    if (I) bot.appendChild(h('div', 'ask-info', `24시간 ${I.used || 0} / ${I.daily}개` + (I.ready ? '' : ' · 서버의 클로드 연결 설정 전 — 보낸 요청은 설정이 끝나면 클로드를 깨웁니다')));
    const m = h('p', 'ask-msg' + (S.bad ? ' bad' : ''), S.msg); m.id = 'askMsg'; bot.appendChild(m);
  }
  // 클로드의 답: 여러 번 맡으면 '──────' 로 이어 붙어 있다 → 새 것을 위에, 앞 기록은 흐리게 (접혀 있으면 새 것만)
  function replyBox(text, ex, cut) {
    const rp = h('div', 'ask-reply'), parts = String(text || '').split(SEP).filter((p) => p.trim()).reverse();
    rp.appendChild(h('small', '', '클로드' + (parts.length > 1 ? ` · 기록 ${parts.length}개 (새 것이 위)` : '')));
    parts.forEach((p, i) => { if (i === 0 || ex) rp.appendChild(linkify(p, 'ask-txt' + (i ? ' old' : ''))); });
    if (!ex && (parts.length > 1 || cut)) rp.appendChild(h('div', 'ask-meta', '펼치면 앞 기록까지'));
    return rp;
  }
  function card(r) {
    const st = ST[r.status] || [r.status, 'q'], mine = r.author === Cloud.uid, ex = !!S.exp[r.id], D = S.det[r.id];
    const fresh = D && !D.err && !D.busy && D.at === r.updated_at;   // 펼쳐 받아 둔 전부가 지금 행과 같은 판
    if (ex && D && !D.busy && !D.err && D.at !== r.updated_at) setTimeout(() => { if (S.det[r.id] === D) { delete S.det[r.id]; detail(r.id); } }, 0);   // 펼친 채 바뀌면 다시 받음
    const body = fresh ? D.body : r.body, reply = fresh ? D.reply : r.reply, cut = !fresh && ((r.body_len || 0) > (r.body || '').length || (r.reply_len || 0) > (r.reply || '').length);
    const c = h('div', 'ask-card st-' + st[1] + (ex ? ' open' : '') + (S.seen[r.id] !== undefined && S.seen[r.id] !== r.status ? ' new' : ''));
    const tog = () => { S.exp[r.id] = !S.exp[r.id]; if (S.exp[r.id] && (r.shots_n || cut || (D && D.at !== r.updated_at))) { if (D && D.at !== r.updated_at) delete S.det[r.id]; detail(r.id); } S.sig = ''; renderList(); };
    // 머리: 번호 · 대상 · 상태 · 보낸 사람 · 시각
    const hd = h('div', 'ask-ch'); hd.onclick = tog; hd.title = ex ? '접기' : '펼치기';
    hd.appendChild(h('b', 'ask-no', '#' + r.id));
    hd.appendChild(h('span', 'ask-tg', tgtName(r.target)));
    hd.appendChild(h('span', 'ask-st', label(r)));
    hd.appendChild(h('span', 'ask-who', (r.probe ? '연결 시험' : (r.author_name || '?') + (r.author_role === 'sub' ? ' (부개발자)' : '') + (mine ? ' · 나' : '')) + ' · ' + ago(r.created_at)));
    hd.appendChild(h('span', 'ask-arw', ex ? '▴' : '▾'));
    c.appendChild(hd);
    if (r.ref) c.appendChild(h('div', 'ask-ref', `↪ #${r.ref} 에 이어서`));
    const bd = h('div', 'ask-body', body + (cut && !ex && (r.body_len || 0) > (r.body || '').length ? ' …' : '')); bd.onclick = () => { if (!S.exp[r.id]) tog(); }; c.appendChild(bd);
    // 스크린샷: 펼치면 받아 온다
    if (r.shots_n) {
      if (ex && D && D.shots) { const sh = h('div', 'ask-shots'); for (const u of D.shots) { const f = h('div', 'ask-shot'), im = h('img', ''); im.src = u; im.alt = ''; im.onclick = () => zoom(u); f.appendChild(im); sh.appendChild(f); } c.appendChild(sh); }
      else c.appendChild(h('div', 'ask-meta', ex ? (D && D.err ? D.err : '스크린샷 불러오는 중…') : `스크린샷 ${r.shots_n}장 — 펼쳐서 보기`));
    }
    // 진행
    const pr = progress(r); if (pr) c.appendChild(pr);
    // 승인·수락 기록
    const who = []; if (r.accepted_by) who.push(`수락 ${r.accepted_by} · ${ago(r.accepted_at)}`); if (r.approved_by) who.push(`배포 승인 ${r.approved_by} · ${ago(r.approved_at)}`); if (r.closed_by && (r.status === 'canceled' || r.status === 'refused')) who.push(`${r.status === 'canceled' ? '취소' : '거절'} ${r.closed_by}`);
    if (who.length) c.appendChild(h('div', 'ask-meta', who.join(' · ')));
    // 클로드의 답
    if (reply) c.appendChild(replyBox(reply, ex, cut));
    // 배포할 브랜치 @ 커밋 (승인 대기 · 배포) — 승인하면 바로 이 커밋을 올린다 · 바뀐 코드 전체는 GitHub 비교로
    const T = tgtOf(r.target), B = String(r.branch || ''), HD = String(r.head || '');
    if (B && (r.status === 'review' || r.status === 'approved' || (r.status === 'working' && r.job === 'ship'))) {
      const bl = h('div', 'ask-ship'); bl.appendChild(h('span', '', `배포할 것: ${B}` + (/^[0-9a-f]{40}$/.test(HD) ? ` @ ${HD.slice(0, 7)}` : '')));
      if (T && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(T.repo || '') && /^[A-Za-z0-9._/-]{1,100}$/.test(T.branch || '') && /^[0-9a-f]{40}$/.test(HD))
        bl.appendChild(extA('btn sm', '바뀐 코드 전체 보기 ↗', `https://github.com/${T.repo}/compare/${T.branch}...${HD}`));
      c.appendChild(bl);
      if (r.status === 'review') c.appendChild(h('div', 'ask-warn', '미리보기는 승인 전 코드이고 운영 서버에 연결됩니다 — 개발자 계정으로 로그인하지 말고, 바뀐 코드를 먼저 확인하세요'));
    }
    // 커밋 · 링크 · 세션
    const cm = Array.isArray(r.commits) ? r.commits.filter((x) => x && /^https:\/\/github\.com\//.test(x.url || '')) : [];
    if (cm.length) { const cl = h('div', 'ask-commits'); for (const x of cm.slice(-8).reverse()) { const a = extA('', '', x.url); a.appendChild(h('code', '', String(x.sha || '').slice(0, 7))); a.appendChild(document.createTextNode(' ' + String(x.title || '').slice(0, 120))); if (x.repo) a.appendChild(h('small', '', ' ' + x.repo)); cl.appendChild(a); } c.appendChild(cl); }
    const lk = (Array.isArray(r.links) ? r.links : []).filter((x) => x && /^https:\/\//.test(x.url || ''));
    if (lk.length || r.session_url) {
      const ll = h('div', 'ask-links');
      for (const x of lk.slice(0, 10)) ll.appendChild(extA('btn sm', String(x.label || '링크').slice(0, 40) + ' ↗', x.url));
      if (r.session_url && /^https:\/\/claude\.ai\//.test(r.session_url)) { const a = extA('btn sm ghost', '클로드 세션 ↗', r.session_url); a.title = '가장 최근 클로드 세션 (루틴 주인 계정으로 claude.ai 에 로그인해야 열림)'; ll.appendChild(a); }
      c.appendChild(ll);
    }
    // 버튼 — 두 번 눌러야 하는 것은 첫 번째 뒤 0.45초가 지나야 받음 (두 번 톡·더블클릭으로 확인을 건너뛰지 않게)
    const acts = h('div', 'ask-acts');
    const mk = (text, cls, fn, key) => {
      const k = key ? key + r.id : '', b = h('button', 'btn sm ' + cls, k && S.sure === k ? `정말 ${text}?` : text); b.type = 'button';
      b.onclick = (e) => {
        e.stopPropagation();
        if (k && S.sure !== k) { S.sure = k; S.sureAt = performance.now(); clearTimeout(S.sureT); S.sureT = setTimeout(() => { S.sure = ''; S.sig = ''; renderList(); }, 3000); S.sig = ''; renderList(); return; }
        if (k && performance.now() - S.sureAt < 450) return;
        fn();
      };
      acts.appendChild(b);
    };
    if (dev() && r.status === 'accept') mk('수락하고 진행', 'amber', () => act('claude_req_accept', r.id, `#${r.id} 을 수락했습니다 — 클로드가 작업을 시작합니다`), 'ac');
    if (dev() && r.status === 'review' && /^[0-9a-f]{40}$/.test(HD)) mk('승인하고 배포', 'amber', () => act('claude_req_approve', r.id, `#${r.id} 배포를 승인했습니다 — 클로드가 ${HD.slice(0, 7)} 을 운영에 올립니다`), 'ap');
    if ((mine || dev()) && (['queued', 'accept', 'review', 'approved'].includes(r.status) || stale(r))) {
      const rej = dev() && !mine && WAIT.includes(r.status);
      mk(rej ? '거절' : '취소', 'danger', () => act('claude_req_cancel', r.id, `#${r.id} 을 ${rej ? '거절' : '취소'}했습니다`), 'cx');
    }
    if ((mine || dev()) && canRetry(r)) mk('다시 시도', '', () => act('claude_req_retry', r.id, `#${r.id} — 클로드를 다시 깨웠습니다`), r.job === 'ship' ? 'rt' : '');
    if (!r.probe) mk('이어서 요청', 'ghost', () => follow(r));
    const R = S.res[r.id]; if (R) acts.appendChild(h('span', 'ask-msg' + (R.bad ? ' bad' : ''), R.t));
    if (acts.childNodes.length) c.appendChild(acts);
    return c;
  }
  // 진행 줄: 대기 · 깨우기 결과 · 작업 중 한 줄
  function progress(r) {
    let t = '', cls = 'ask-prog';
    if (r.status === 'queued' || r.status === 'approved') {
      const what = r.status === 'approved' ? '배포를 맡길 ' : '';
      if (r.fire_err === 'setup') { t = '서버의 클로드 연결 설정(루틴 토큰)이 아직 없습니다 — 설정이 끝나면 자동으로 깨웁니다'; cls += ' warn'; }
      else if (r.fire_ok === false) { t = `${what}클로드를 깨우지 못했습니다 (${r.fire_err || '오류'}) — ${r.fire_retry && r.fire_n < 3 ? '1분 뒤 자동으로 다시' : '「다시 시도」를 눌러 주세요'}`; cls += ' warn'; }
      else if (r.fired_at && Date.now() - tms(r.fired_at) > 600e3) { t = `${what}클로드를 깨운 지 10분이 지났는데 아직 맡지 않았습니다 — 「다시 시도」할 수 있습니다`; cls += ' warn'; }
      else { t = r.fire_ok ? `${what}클로드를 깨웠습니다 — 곧 맡습니다` : `${what}클로드를 깨우는 중…`; cls += ' run'; }
    } else if (r.status === 'working') {
      t = (r.progress || (r.job === 'ship' ? '배포 중' : '작업 중')) + ` · 맡은 지 ${dur(Date.now() - tms(r.started_at || r.updated_at))}`
        + (r.job === 'work' && r.lane ? (r.lane === 'prod' ? ' · 끝나면 운영에' : ' · 끝나면 승인 대기로') : '');
      if (stale(r)) { t += r.probe ? ' — 3시간 넘게 소식이 없습니다 (「취소」로 닫기)' : ' — 3시간 넘게 소식이 없습니다 (세션을 열어 확인한 뒤 「다시 시도」 또는 「취소」)'; cls += ' warn'; } else cls += ' run';
    } else return null;
    const d = h('div', cls); d.appendChild(h('i', '')); d.appendChild(h('span', '', t)); return d;
  }
  function renderList() {
    const host = $('askList'); if (!host) return;
    // 바뀐 것이 없으면 다시 그리지 않는다 · 목록의 글을 고르는 중이면 다음 받기(5초)로 미룸 — 시각 글('n분 전')은 1분마다
    const sig = JSON.stringify([S.err, S.sure, S.res, Math.floor(Date.now() / 60000), (S.list || []).map((r) => [r.id, r.status, r.updated_at, r.fire_ok, r.fire_err, r.session_url])]);
    if (sig === S.sig) return;
    const sel = window.getSelection ? getSelection() : null;
    if (S.sig && sel && !sel.isCollapsed && sel.anchorNode && host.contains(sel.anchorNode)) return;
    S.sig = sig;
    const top = host.scrollTop; host.innerHTML = '';
    const hd = h('div', 'ask-lh'); hd.appendChild(h('b', '', dev() ? '요청 목록 (모든 관리자)' : '내 요청'));
    const rf = h('button', 'btn sm ghost', '새로 고침'); rf.type = 'button'; rf.onclick = () => { Audio.ui(); S.sig = ''; load(); loadInfo(); }; hd.appendChild(rf);
    host.appendChild(hd);
    if (S.err) host.appendChild(h('div', 'dev-note bad', S.err));
    if (!S.list) { if (!S.err) host.appendChild(h('div', 'dev-note', '불러오는 중…')); return; }
    if (!S.list.length) { host.appendChild(h('div', 'dev-note', '아직 보낸 요청이 없습니다')); return; }
    for (const r of S.list) host.appendChild(card(r));
    host.scrollTop = top;
  }
  function follow(r) {
    S.ref = r.id; if (targets().some((t) => t.key === r.target)) S.tgt = r.target;
    renderCompose(); const box = $('askCompose'); if (box && box.scrollIntoView) box.scrollIntoView({ block: 'start', behavior: 'smooth' });
    if (S.ta) S.ta.focus();
  }
  function zoom(url) {
    const lb = $('askZoom'); if (!lb) return; const im = lb.querySelector('img'); if (im) im.src = url; lb.hidden = false;
  }

  // ---------- 창 ----------
  function open() {
    if (!is()) return;
    $('askPanel').hidden = false; S.sig = ''; say(S.msg, S.bad);
    renderCompose(); renderList(); seeAll();
    load().then(() => { seeAll(); poll(); }); loadInfo();
  }
  function close() { const p = $('askPanel'); if (!p || p.hidden) return; p.hidden = true; const z = $('askZoom'); if (z) z.hidden = true; seeAll(); poll(); }
  // 로그인·로그아웃·계정이 바뀔 때 (10_dev.js refresh) — 다른 계정의 목록·초안·본 소식을 남기지 않는다 (초안·본 소식은 계정마다 따로 저장)
  function refresh(on) {
    const b = $('askBtn'); if (b) b.hidden = !on;
    const uid = on ? Cloud.uid : null;
    if (uid !== S.uid) {
      S.uid = uid; S.list = null; S.info = null; S.det = {}; S.exp = {}; S.res = {}; S.shots = []; S.ref = null; S.msg = ''; S.err = ''; S.sig = '';
      S.seen = (uid && store.get(keyOf('askSeen'), {})) || {}; S.told = (uid && store.get(keyOf('askTold'), {})) || {};
      if (S.ta) { S.ta.value = (uid && store.get(keyOf('askDraft'), '')) || ''; const n = $('askCount'); if (n) n.textContent = `${S.ta.value.length} / ${MAX_BODY}`; }
      if (on) { load().then(poll); loadInfo(); }
    }
    if (!on) { close(); clearTimeout(S.pollT); S.pollT = null; }
    badge();
  }
  // 개발자 도구 맨 위 칸 (10_dev.js render)
  function devSec(box) {
    const s = h('div', 'dev-sec ask-dev'); s.appendChild(h('div', 'dev-h', '클로드에게 요청'));
    const L = S.list || [], live = L.filter((r) => OPEN.includes(r.status)).length, wait = L.filter((r) => WAIT.includes(r.status)).length;
    s.appendChild(h('div', 'dev-note', '고칠 것·더할 것을 보내면 클라우드의 클로드가 바로 맡아 만들고, 답·커밋·미리보기를 여기에 적습니다 (LDR · 백룸 · 다른 게임 · 스크린샷 3장)'
      + (live ? ` · 진행 중 ${live}개` : '') + (wait ? ` · ${dev() ? '내 결정을 기다리는' : '개발자 결정을 기다리는'} 요청 ${wait}개` : '')));
    const r = h('div', 'dev-row'), b = h('button', 'btn amber ask-open', '✦ 클로드에게 요청'); b.type = 'button';
    b.appendChild(Object.assign(h('i', 'tab-dot'), { id: 'devAskDot', hidden: true }));
    b.onclick = () => { Audio.ui(); open(); };
    r.appendChild(b); s.appendChild(r); box.appendChild(s); badge();
  }
  function setup() {
    $('askBtn').addEventListener('click', () => { Audio.init(); Audio.ui(); open(); });
    $('askClose').addEventListener('click', () => { Audio.ui(); close(); });
    $('askZoom').addEventListener('click', () => { $('askZoom').hidden = true; });
    // Esc: 확대 사진 → 창 (게임의 Esc 처리보다 먼저)
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !isOpen()) return;
      e.stopPropagation(); e.preventDefault();
      if (!$('askZoom').hidden) $('askZoom').hidden = true; else close();
    });
    // 탭으로 돌아오면 바로 한 번 (숨어 있는 동안은 받지 않았으므로)
    document.addEventListener('visibilitychange', () => { if (!document.hidden && is() && Cloud.user) load().then(poll); });
  }
  return { open, close, refresh, devSec, setup, load, isOpen, get state() { return S; }, _shrink: shrink, _canRetry: canRetry };
})();
