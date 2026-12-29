// ============================================================
// 10_roomui.js — 초대 방 화면 (v45.5 · 방 자체는 10_room.js)
//  수송기 한 대 = 방: 코드는 탑승권 · 명단은 30석 좌석표(1A ~ 5F · 가운데 통로) · 코드 넣기는 출입문 번호판
//  보기 네 가지: gate(만들기 · 코드 넣기) · room(좌석표) · pick(방장이 모드 고르기) · car(차량 난투 — 저마다 탈 차)
//  경기에 들어가면 저절로 닫히고, 로비로 돌아오면 방에 있는 동안 다시 열린다 (11_game.js toLobby)
// ============================================================
const RoomUI = (() => {
  const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const btn = (cls, txt, fn) => { const b = h('button', cls, txt); b.type = 'button'; b.addEventListener('click', () => { Audio.init(); Audio.ui(); fn(b); }); return b; };
  const SVG = (p, vb = '0 0 24 24') => `<svg viewBox="${vb}" aria-hidden="true">${p}</svg>`;
  const IC = {
    plane: SVG('<path d="M21.5 12c0-.9-.8-1.5-1.8-1.5h-4.9L9.9 3H7.6l2.3 7.5H5.8L4.2 8.4H2.4L3.5 12l-1.1 3.6h1.8l1.6-2.1h4.1L7.6 21h2.3l4.9-7.5h4.9c1 0 1.8-.6 1.8-1.5z"/>'),
    lock: SVG('<rect x="5" y="10.5" width="14" height="9.5" rx="1.6"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
    crown: SVG('<path d="M3.5 8.2l4.3 3.3L12 5.2l4.2 6.3 4.3-3.3-1.7 9.6H5.2z"/>'), copy: SVG('<rect x="8.5" y="8.5" width="11" height="11" rx="1.6"/><path d="M15.5 5.5v-1h-11v11h1"/>'),
    share: SVG('<circle cx="6" cy="12" r="2.6"/><circle cx="17.5" cy="5.8" r="2.6"/><circle cx="17.5" cy="18.2" r="2.6"/><path d="M8.3 10.8l6.9-3.8M8.3 13.2l6.9 3.8"/>'), back: SVG('<path d="M8.5 6h11v12h-11L3 12z"/><path d="M11.5 9.5l5 5M16.5 9.5l-5 5"/>'),
    m: SVG('<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M10.6 18.2h2.8"/>'), p: SVG('<rect x="3" y="4.5" width="18" height="11.5" rx="1.4"/><path d="M8.5 20h7M12 16v4"/>'),
  };
  const ST = { lobby: ['대기', 'ok'], game: ['경기 중', 'game'], end: ['결과 보는 중', 'end'], trn: ['훈련장', 'end'], busy: ['불러오는 중', 'end'] };
  let on = false, view = 'gate', code = '', msg = null, msgT = 0, sel = null, sig = '', wasCode = null, box = null, seen = new Set();   // seen: 이미 앉은 사람 (자리에 앉는 움직임은 처음 한 번만)
  const say = (t, k) => { msg = t ? { t, k: k || '' } : null; clearTimeout(msgT); if (t) msgT = setTimeout(() => { msg = null; render(); }, 6000); sig = ''; render(); };
  const mapSize = (k) => mapKm(k), n6 = (c) => String(c).slice(0, 3) + ' ' + String(c).slice(3);

  // ---------- 열기 · 닫기 ----------
  function open() { if (G.state !== 'lobby') return; const P = $('roomPanel'); on = true; if (!Room.state) { view = 'gate'; code = ''; } else if (view === 'gate') view = 'room'; sel = null; sig = ''; P.hidden = false; render(); }
  function close() { on = false; sel = null; const P = $('roomPanel'); if (P) P.hidden = true; if (view !== 'gate') view = 'room'; lobby(); }

  // ---------- 그리기 (바뀐 것이 있을 때만 다시 만든다) ----------
  function render() {
    lobby(); if (!on) return; const R = Room.state, P = $('roomPanel'); if (G.state !== 'lobby') { close(); return; }
    if (!R && view !== 'gate') { view = 'gate'; code = ''; } if (R && view === 'gate') { view = 'room'; msg = null; } if (R && (view === 'pick' && !Room.isOwner() || view === 'car' && R.set.game !== 'derby')) view = 'room';
    const s = JSON.stringify([view, code, msg, sel, Room.busy && [Room.busy.what, now() - Room.busy.t > 9], Room.down, !!Room.cand, Cloud.uid, STATS.xp, SETTINGS.dcar, R && [R.code, R.owner, R.hub, R.set, R.members.map((m) => [m.uid, m.name, m.lv, m.st, m.dv, !!m.aw, m.rl])], Room.inGame()]); if (s === sig) return; sig = s;
    if (!box) { box = h('div', 'rm-box'); P.appendChild(box); P.addEventListener('pointerdown', (e) => { if (e.target === P && Room.state) close(); }); }
    const sc = box.querySelector('.rm-scroll'), top = sc ? sc.scrollTop : 0; box.className = 'rm-box v-' + view; box.replaceChildren(head(R), view === 'gate' ? gate() : room(R)); const s2 = box.querySelector('.rm-scroll'); if (s2) s2.scrollTop = top;
  }
  function head(R) {
    const H = h('header', 'rm-top'), t = h('div', 'rm-ttl'); t.innerHTML = IC.plane; t.appendChild(h('b', '', '초대 방')); t.appendChild(h('span', '', '재미로 하는 방 — 랭크 · 경험치 · 기록 · 보상 없음')); H.appendChild(t);
    if (R) { H.appendChild(btn('rm-x txt', '로비 보기', close)); const o = Room.isOwner(); H.appendChild(btn('rm-x txt red', '나가기', () => { if (sel !== '!out') { sel = '!out'; render(); } })); if (o) H.appendChild(btn('rm-x txt red', '방 닫기', () => { sel = '!shut'; render(); })); }
    else { const x = btn('rm-x', '✕', () => { if (Room.busy) Room.leave(); close(); }); x.setAttribute('aria-label', '닫기'); H.appendChild(x); }
    return H;
  }
  const line = () => { const m = h('p', 'rm-msg' + (msg ? ' ' + msg.k : ''), msg ? msg.t : ''); m.setAttribute('role', 'status'); return m; };

  // ---------- 만들기 · 코드 넣기 ----------
  function gate() {
    const W = h('div', 'rm-gate rm-scroll'), lv = levelFromXp(STATS.xp).lv, ok = lv >= Room.MIN_LV, b = Room.busy;
    const J = h('section', 'rm-door'); J.appendChild(h('h3', '', '코드로 들어가기')); J.appendChild(h('p', 'rm-sub', '방장에게 받은 숫자 6자리를 넣으세요. 레벨 제한은 없습니다.'));
    const S = h('div', 'rm-slots' + (b && b.what !== 'open' ? ' wait' : msg && msg.k === 'bad' ? ' bad' : '')); for (let i = 0; i < 6; i++) S.appendChild(h('i', (i < code.length ? 'on' : i === code.length && !b ? 'cur' : '') + (i === 3 ? ' gap' : ''), code[i] || '')); J.appendChild(S);
    const M = line(); if (!msg) M.textContent = b ? (b.what === 'open' ? '방을 만드는 중…' : b.what === 'back' ? '하던 방으로 돌아가는 중…' : now() - b.t > 9 ? '연결이 조금 오래 걸리고 있습니다…' : '방에 연결하는 중…') : ''; J.appendChild(M);
    const K = h('div', 'rm-pad'); for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'B']) { const x = btn(k === 'C' || k === 'B' ? 'fn' : '', k === 'C' ? '지우기' : k === 'B' ? '' : k, () => key(k)); if (k === 'B') { x.innerHTML = IC.back; x.setAttribute('aria-label', '한 자리 지우기'); } if (b) x.disabled = true; K.appendChild(x); } J.appendChild(K);
    if (b && b.what !== 'open') J.appendChild(btn('btn sm ghost rm-cancel', '취소', () => Room.leave()));
    const C = h('section', 'rm-make' + (ok ? '' : ' lock')); C.appendChild(h('div', 'rm-fly')); C.appendChild(h('h3', '', '방 만들기')); C.appendChild(h('p', 'rm-sub', '6자리 코드가 나옵니다. 코드를 받은 사람만 들어올 수 있고, 최대 30명까지 전원 사람끼리 합니다.'));
    const U = h('ul', 'rm-pts'); for (const t of ['모드는 방장이 고릅니다', '데스매치 · 난투전 · 차량 난투는 두 팀으로 똑같이 나눕니다', '사람이 많으면 경기장도 넓어집니다']) U.appendChild(h('li', '', t)); C.appendChild(U);
    const g = btn('btn amber rm-go', ok ? '방 만들기' : `레벨 ${Room.MIN_LV}부터 만들 수 있습니다`, async () => { if (!ok) { say(`초대 방은 레벨 ${Room.MIN_LV}부터 만들 수 있습니다 (지금 레벨 ${lv})`, 'bad'); return; } const r = await Room.create(); if (r.err) say(r.err, 'bad'); else { view = 'room'; sig = ''; render(); } }); if (b) g.disabled = true; if (!ok) { const l = h('span', 'rm-lk'); l.innerHTML = IC.lock; g.prepend(l); } C.appendChild(g);
    if (!ok) C.appendChild(h('p', 'rm-sub', `지금 레벨 ${lv} — 들어가기는 바로 할 수 있습니다`));
    W.appendChild(J); W.appendChild(C); return W;
  }
  const now = () => performance.now() / 1000;
  function key(k) {
    if (Room.busy || Room.state) return; if (k === 'C') code = ''; else if (k === 'B') code = code.slice(0, -1); else if (code.length < 6) code += k; if (msg) { msg = null; clearTimeout(msgT); }
    render(); if (code.length === 6 && k !== 'B' && k !== 'C') go();
  }
  async function go() { const c = code, r = await Room.join(c); if (r && r.err) { if (!Room.state) { code = ''; say(r.err, 'bad'); } } else if (r && r.ok) { code = ''; msg = null; sig = ''; render(); } }

  // ---------- 방 ----------
  function room(R) {
    const W = h('div', 'rm-room rm-scroll'); W.appendChild(side(R)); const m = h('div', 'rm-main'); m.appendChild(view === 'pick' ? pick(R) : view === 'car' ? car(R) : cabin(R)); W.appendChild(m); return W;
  }
  // 모드 한 줄 설명: 팀 · 넓이
  function sizes(set, n) {
    if (!isDmGame(set.game)) return [TEAM_MODES[set.squad].size > 1 ? `${TEAM_MODES[set.squad].name} · ${Math.ceil(n / TEAM_MODES[set.squad].size)}팀` : `${n}명 저마다`, mapSize(set.map)];
    const [a, b] = Room.split(n), k = set.arena === 'random' ? modeArenas(set.game)[0] : set.arena, sz = arenaSide(k, n); return [`${a} 대 ${b}`, `${set.arena === 'random' ? '약 ' : ''}${sz}×${sz}m`, arenaExtOf(k, n) > 0];
  }
  const mapName = (set) => (isDmGame(set.game) ? (set.arena === 'random' ? '무작위 경기장' : MAPS[set.arena].name) : MAPS[set.map].name.replace(/\s*\(.*\)$/, ''));
  const art = (set) => LOBBY_ART[isDmGame(set.game) ? (set.arena === 'random' ? modeArenas(set.game)[0] : set.arena) : set.map] || LOBBY_ART.arena || LOBBY_ART.kalden;
  function side(R) {
    const D = h('div', 'rm-side'), T = h('div', 'rm-ticket'), n = Room.ready().length, own = Room.isOwner();
    const c = h('div', 'rm-code' + (wasCode !== R.code ? ' new' : '')); wasCode = R.code; String(R.code).split('').forEach((d, i) => { const x = h('i', i === 3 ? 'gap' : '', d); x.style.setProperty('--i', i); c.appendChild(x); }); c.setAttribute('aria-label', '방 코드 ' + R.code);
    T.appendChild(h('span', 'rm-eye', '방 코드')); T.appendChild(c); const B = h('div', 'rm-tb');
    const cp = btn('', '', async () => { say(await copy(R.code) ? `코드 ${n6(R.code)} 을 복사했습니다` : '복사하지 못했습니다 — 코드를 직접 불러 주세요', 'ok'); }); cp.innerHTML = IC.copy + '<b>코드 복사</b>'; B.appendChild(cp);
    if (navigator.share) { const sh = btn('', '', () => { navigator.share({ text: `라스트 드롭 로얄 초대 방 코드 ${R.code}\n플레이 화면의 「초대 방」에서 코드를 넣으면 들어옵니다.\n${location.origin}/` }).catch(() => {}); }); sh.innerHTML = IC.share + '<b>보내기</b>'; B.appendChild(sh); } T.appendChild(B); D.appendChild(T);
    const M = h('div', 'rm-mode'), sz = sizes(R.set, Math.max(n, 2)), im = h('div', 'rm-art'); im.style.backgroundImage = `url(${art(R.set)})`; M.appendChild(im); const tx = h('div', 'rm-mtx'); tx.appendChild(h('span', 'rm-eye', own ? '모드 (내가 고름)' : '방장이 고른 모드')); tx.appendChild(h('b', '', GAME_TYPES[R.set.game].name)); tx.appendChild(h('span', '', `${mapName(R.set)} · ${sz[1]}`)); if (sz[2]) tx.appendChild(h('span', '', '사람 수에 맞춰 넓혔습니다')); if (!isDmGame(R.set.game)) tx.appendChild(h('span', '', `${MODES[R.set.mode].name} · ${TIMES_NAME(R.set.time)}`)); M.appendChild(tx);
    if (own) M.appendChild(btn('rm-chg', view === 'pick' ? '좌석표 보기' : '바꾸기', () => { view = view === 'pick' ? 'room' : 'pick'; render(); })); D.appendChild(M);
    if (R.set.game === 'derby') { const X = DMX.derby, t = X.myCar(), b = btn('rm-car' + (view === 'car' ? ' on' : ''), '', () => { view = view === 'car' ? 'room' : 'car'; render(); }); b.innerHTML = '<span>내가 탈 차</span>'; b.appendChild(h('b', '', VEH_TYPES[t].name)); b.appendChild(h('i', '', view === 'car' ? '닫기' : '고르기')); D.appendChild(b); }
    const F = h('div', 'rm-start'), bz = R.members.filter((m) => m.st === 'busy' && !m.aw).length, y = Room.inGame() ? '경기 중인 사람이 있습니다 — 모두 끝나면 시작할 수 있습니다' : Room.down ? '연결을 다시 잇는 중입니다…' : bz ? `${bz}명이 화면을 불러오는 중입니다` : Room.why(R.set, n);
    if (own) { const s = btn('btn amber rm-go', '', () => Room.start()); s.appendChild(h('span', '', '경기 시작')); s.appendChild(h('small', '', y || `${n}명 · ${sz[0]}`)); if (y) s.disabled = true; F.appendChild(s); }
    else { const w = h('div', 'rm-wait'); w.appendChild(h('i', 'rm-dots')); w.appendChild(h('b', '', y && !/두 명|명일 때|명부터/.test(y) ? y : '방장이 시작하면 바로 경기에 들어갑니다')); F.appendChild(w); } D.appendChild(F); return D;
  }
  const TIMES_NAME = (k) => (TIMES[k] && TIMES[k].name) || { day: '낮', dusk: '저녁', night: '밤' }[k] || k;
  async function copy(t) { try { await navigator.clipboard.writeText(t); return true; } catch (e) { /* 옛 방식 */ } try { const a = h('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; } catch (e) { return false; } }

  // 좌석표: 5칸 × 6줄(A~F) · C 와 D 사이가 통로
  function cabin(R) {
    const W = h('div', 'rm-cabin'), n = R.members.length, own = Room.isOwner(), H = h('div', 'rm-ch'), hub = Room.mem(R.hub);
    H.appendChild(h('b', '', '탑승 명단')); const c = h('span', 'rm-cnt'); c.appendChild(h('em', '', n)); c.appendChild(h('span', '', ' / ' + Room.MAX)); H.appendChild(c);
    H.appendChild(h('span', 'rm-net' + (Room.down ? ' bad' : ''), Room.down ? '연결을 다시 잇는 중…' : Room.cand ? '연결을 더 좋은 기기로 옮기는 중…' : hub ? `연결 기기: ${hub.uid === Cloud.uid ? '내 기기' : hub.name}` : '')); W.appendChild(H);
    const S = h('div', 'rm-hull'), G5 = h('div', 'rm-seats');
    for (let r = 0; r < 6; r++) {
      if (r === 3) { const A = h('div', 'rm-aisle'); const [a, b] = Room.split(Room.ready().length); A.appendChild(h('span', '', isDmGame(R.set.game) ? `시작하면 무작위로 두 팀 — ${a} 대 ${b}` : `${sizes(R.set, Room.ready().length)[0]}`)); G5.appendChild(A); }
      for (let q = 0; q < 5; q++) {
        const i = r * 5 + q, m = R.members[i], id = (q + 1) + 'ABCDEF'[r], s = h(m && own && m.uid !== Cloud.uid ? 'button' : 'div', 'rm-seat' + (m ? ' in' : '') + (m && m.uid === Cloud.uid ? ' me' : '') + (m && m.aw ? ' aw' : '') + (m && sel === m.uid ? ' sel' : '') + (m && !seen.has(m.uid) ? ' new' : '')); s.appendChild(h('span', 'no', id));
        if (m) {
          const st = m.aw ? ['연결 끊김', 'aw'] : ST[m.st] || ST.lobby; const nm = h('b', '', m.name); if (m.uid === R.owner) { const k = h('i', 'cr'); k.innerHTML = IC.crown; k.title = '방장'; s.appendChild(k); } s.appendChild(nm);
          const u = h('span', 'inf'), dv = h('i', 'dv'); dv.innerHTML = IC[m.dv === 'm' ? 'm' : 'p']; u.appendChild(dv); u.appendChild(h('span', '', 'Lv ' + m.lv)); u.appendChild(h('span', 'st ' + st[1], m.rl && st[1] === 'ok' ? '중계 연결' : st[0])); s.appendChild(u);
          if (s.tagName === 'BUTTON') { s.type = 'button'; s.title = '누르면 내보내기'; s.addEventListener('click', () => { Audio.ui(); sel = sel === m.uid ? null : m.uid; render(); }); }
        }
        G5.appendChild(s);
      }
    }
    seen = new Set(R.members.map((m) => m.uid)); S.appendChild(G5); W.appendChild(S); W.appendChild(foot(R)); return W;
  }
  // 아래 한 줄: 안내 · 되묻기 (내보내기 · 나가기 · 방 닫기)
  function foot(R) {
    const m = sel && sel[0] !== '!' ? Room.mem(sel) : null, F = h('div', 'rm-foot');
    const askRow = (t, y, fn) => { F.classList.add('ask'); F.appendChild(h('span', '', t)); F.appendChild(btn('btn sm danger', y, () => { sel = null; fn(); render(); })); F.appendChild(btn('btn sm ghost', '아니요', () => { sel = null; render(); })); return F; };
    if (m) return askRow(`${m.name}님을 방에서 내보낼까요? 이 방에는 다시 들어올 수 없습니다.`, '내보내기', () => Room.kick(m.uid));
    if (sel === '!out') return askRow(Room.isOwner() && R.members.length > 1 ? '방에서 나갈까요? 먼저 들어온 사람이 방장을 이어받고 방은 그대로 있습니다.' : R.members.length > 1 ? '방에서 나갈까요? 코드로 다시 들어올 수 있습니다.' : '방에서 나갈까요? 혼자 있는 방이라 닫힙니다.', '나가기', () => Room.leave());
    if (sel === '!shut') return askRow('방을 닫을까요? 모두 나가고 이 코드는 더 이상 쓸 수 없습니다.', '방 닫기', () => Room.shut());
    F.appendChild(line()); if (!msg) F.lastChild.textContent = Room.isOwner() ? (R.members.length > 1 ? '좌석을 누르면 그 사람을 내보낼 수 있습니다.' : '코드를 친구들에게 알려 주세요. 들어오면 좌석에 이름이 나타납니다.') : '기다리는 동안 로비를 둘러보거나 훈련장에 가도 됩니다. 시작하면 바로 불러옵니다.'; return F;
  }

  // ---------- 모드 고르기 (방장) ----------
  function pick(R) {
    const W = h('div', 'rm-pick'), s = R.set, n = Math.max(2, Room.ready().length), dm = isDmGame(s.game), sec = (t) => { W.appendChild(h('h4', '', t)); const g = h('div', 'rm-opts'); W.appendChild(g); return g; };
    const opt = (g, onn, t, sub, fn, pic) => { const b = btn('rm-opt' + (onn ? ' on' : '') + (pic ? ' pic' : ''), '', fn); if (pic) { const i = h('i', 'im'); i.style.backgroundImage = `url(${pic})`; b.appendChild(i); } b.appendChild(h('b', '', t)); if (sub) b.appendChild(h('span', '', sub)); g.appendChild(b); return b; };
    const G1 = sec('모드'); for (const k in GAME_TYPES) { if (isSoloGame(k)) continue; const T = GAME_TYPES[k], y = isDuel(k) ? Room.why({ game: k }, n) : '', [a, b] = Room.split(n); opt(G1, k === s.game, T.name, isDuel(k) ? `${dmTeamSize(k) * 2}명일 때만` : T.dm ? `두 팀 ${a} 대 ${b}` : '맨 마지막까지 살아남기', () => Room.set({ game: k })).classList.toggle('no', !!y); }
    if (dm) { const G2 = sec('경기장 — 넓이는 사람 수에 맞춰 저절로'); opt(G2, s.arena === 'random', '무작위', `${modeArenas(s.game).length}곳 중 하나`, () => Room.set({ arena: 'random' })); for (const k of modeArenas(s.game)) opt(G2, s.arena === k, MAPS[k].name, `${arenaSide(k, n)}×${arenaSide(k, n)}m`, () => Room.set({ arena: k }), LOBBY_ART[k] || LOBBY_ART.arena); }
    else {
      const G2 = sec('맵'); for (const k in MAPS) if (!MAPS[k].training && !MAPS[k].arena) opt(G2, s.map === k, MAPS[k].name.replace(/\s*\(.*\)$/, ''), mapSize(k) + (MAPS[k].big && MAPS[k].half >= 2000 ? ' · 휴대폰은 렉 주의' : ''), () => Room.set({ map: k }), LOBBY_ART[k]);
      const G3 = sec('팀'); for (const k in TEAM_MODES) opt(G3, s.squad === k, TEAM_MODES[k].name, TEAM_MODES[k].size > 1 ? `${TEAM_MODES[k].size}명씩 무작위` : '저마다', () => Room.set({ squad: k }));
      const G4 = sec('속도 · 시간'); for (const k in MODES) opt(G4, s.mode === k, MODES[k].name, '', () => Room.set({ mode: k })); for (const k in TIMES) opt(G4, s.time === k, TIMES_NAME(k), '', () => Room.set({ time: k }));
    }
    const e = h('div', 'rm-pf'); e.appendChild(h('span', '', '고르면 모두의 화면에 바로 보입니다.')); e.appendChild(btn('btn sm amber', '좌석표로', () => { view = 'room'; render(); })); W.appendChild(e); return W;
  }
  // ---------- 차량 난투: 내가 탈 차 ----------
  function car() {
    const W = h('div', 'rm-pick'), X = DMX.derby, mine = X.myCar(), vl = Eco.vlook(); W.appendChild(h('h4', '', '내가 탈 차 — 차마다 능력 두 가지가 다릅니다')); const g = h('div', 'rm-opts'); W.appendChild(g);
    for (const t of X.DCAR_KEYS) { const A = X.DCAR[t], b = btn('rm-opt car' + (t === mine ? ' on' : ''), '', () => { SETTINGS.dcar = t; saveSettings(); view = 'room'; render(); }), sk = vl[t] && VSKINS[vl[t]] ? vl[t] : null; try { const src = sk ? Shop.vehThumb(sk) : Shop.vehBaseThumb(t); if (src) { const i = h('img'); i.src = src; i.alt = ''; b.appendChild(i); } } catch (e) { /* 그림 없이 */ } b.appendChild(h('b', '', VEH_TYPES[t].name)); b.appendChild(h('span', '', `${A.ab} · ${A.ab2}`)); g.appendChild(b); }
    return W;
  }

  // ---------- 로비의 「초대 방」 버튼 ----------
  function lobby() {
    const b = $('roomBtn'), R = Room.state; if (!b) return; b.classList.toggle('on', !!R); const t = R ? n6(R.code) : '초대 방', s = R ? `${R.members.length}명 · ${Room.isOwner() ? '내가 방장' : '방에 있는 중'}` : '코드로 최대 30명';
    if (b.dataset.k !== t + s) { b.dataset.k = t + s; b.querySelector('b').textContent = t; b.querySelector('small').textContent = s; } const ps = $('playSub'); if (R && ps) ps.textContent = '초대 방 화면 열기';
  }
  function setup() {
    $('roomBtn').addEventListener('click', () => { Audio.init(); Audio.ui(); if (!Cloud.user) { HUD.lobbyNote('초대 방은 로그인하면 쓸 수 있습니다'); Cloud.open(); return; } open(); });
    // 자판의 숫자 · 붙여넣기로도 코드를 넣을 수 있다
    document.addEventListener('keydown', (e) => {
      if (!on || $('roomPanel').hidden || !$('acctPanel').hidden) return; if (e.code === 'Escape') { e.stopPropagation(); if (sel) { sel = null; render(); } else if (view === 'pick' || view === 'car') { view = 'room'; render(); } else { if (Room.busy) Room.leave(); close(); } return; }
      if (view !== 'gate' || e.ctrlKey || e.metaKey || e.altKey) return; if (/^[0-9]$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); if (e.target && e.target.blur) e.target.blur(); key(e.key); } else if (e.key === 'Backspace') { e.stopPropagation(); key('B'); }
    }, true);
    document.addEventListener('paste', (e) => { if (!on || view !== 'gate' || Room.busy) return; const t = ((e.clipboardData && e.clipboardData.getData('text')) || '').replace(/\D/g, ''); if (t.length === 6) { e.preventDefault(); code = t; msg = null; render(); go(); } });
    setInterval(() => { if (on && Room.busy) render(); }, 1000); lobby();
  }
  return { open, close, render, lobby, setup, say: (t, k) => { if (!on || $('roomPanel').hidden) return false; say(t, k); return true; }, get on() { return on; }, get view() { return view; } };
})();
