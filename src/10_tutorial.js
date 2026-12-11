// ============================================================
// 10_tutorial.js — 튜토리얼 (v30.2)
//  · 훈련장 맵(무기고·15m 표적)을 그대로 쓰고, 그 위에 단계 안내 카드를 얹는다 (G.tut)
//  · 단계: 둘러보기 → 걷기 → 점프 → 앉기 → 총 줍기 → 정조준 → 표적 쓰러뜨리기 → 재장전 → 회복 → 지도
//    각 단계는 한두 줄만 (처음 하는 사람용 — 긴 설명·어려운 말 없이) · PC 는 키, 휴대폰은 버튼 이름과 버튼 반짝임
//  · 다 끝내면 골드 탄피 TUT.gold + 칭호 「신병 수료」 — Eco.grant(id 'tut1') 라서 계정마다 한 번만
//  · 로비: 이 업데이트 뒤 처음 들어온 기기에 한 번 「튜토리얼을 하시겠습니까?」 예 / 아니오 (store 'tutAsk')
//    이미 끝낸 계정이면 묻지 않음 · 언제든 설정 › 기타 › 「튜토리얼 배우기」
// ============================================================
const TUT = { gold: 5000, title: '신병 수료', id: 'tut1' };
const Tutorial = (() => {
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const done = () => !!(STATS.eco && STATS.eco.tut);
  const kb = (k) => `<kbd>${k}</kbd>`;
  // 단계: t 제목 · pc / mo 한 줄 안내 · hl 휴대폰에서 반짝일 버튼 · mk 화면 표시(표적·총 위치) · enter 시작할 때 · ok 다 했는지
  const STEPS = [
    { id: 'look', t: '주변 둘러보기', pc: () => Input.locked || Input.lockFailed ? '마우스를 움직여 주변을 둘러보세요' : '화면을 한 번 클릭한 뒤, 마우스를 움직여 보세요', mo: '화면 오른쪽을 손가락으로 끌어 보세요',
      ok: (p, s) => s.turn > 2.4 },
    { id: 'move', t: '걷기', pc: () => `${kb('W')}${kb('A')}${kb('S')}${kb('D')} 로 걸어 보세요`, mo: '왼쪽 아래 스틱을 밀어 걸어 보세요', hl: ['stick'],
      ok: (p, s) => s.walk > 6 },
    { id: 'jump', t: '점프', pc: () => `${kb('Space')} 를 눌러 점프하세요`, mo: '점프 버튼을 누르세요', hl: ['jump'],
      ok: (p, s) => s.air },
    { id: 'crouch', t: '앉기', pc: () => `${kb('C')} 를 눌러 앉아 보세요`, mo: '앉기 버튼을 누르세요', hl: ['crouch'],
      ok: (p) => p.stance === 'crouch' },
    { id: 'pick', t: '총 줍기', pc: () => `탁자 위 총에 다가가 ${kb('F')} 를 누르세요`, mo: '탁자 위 총에 다가가 줍기 버튼을 누르세요', hl: ['interact'], mk: 'gun',
      ok: (p) => p.inv.weapons.some(Boolean) },
    { id: 'aim', t: '정조준', pc: () => '마우스 오른쪽 버튼을 누르고 있으세요', mo: '조준 버튼을 누르고 있으세요', hl: ['aim'],
      enter: (p) => { if (!p.weapon) { const i = p.inv.weapons.findIndex(Boolean); if (i >= 0) switchWeapon(p, i); } },
      ok: () => Cam.ads > 0.8 },
    { id: 'shoot', t: '표적 쓰러뜨리기', pc: () => '화살표가 가리키는 표적을 겨누고 마우스 왼쪽 버튼으로 쏘세요', mo: '화살표가 가리키는 표적을 겨누고 사격 버튼을 누르세요', hl: ['fire'], mk: 'dummy',
      ok: (p, s) => s.kills > 0 },
    { id: 'reload', t: '재장전', pc: () => `${kb('R')} 를 눌러 총알을 채우세요`, mo: '장전 버튼을 누르세요', hl: ['reload'],
      enter: (p) => { const w = p.weapon; if (w && w.mag >= p.inv.magSize(w)) w.mag = Math.max(0, Math.floor(w.mag / 2)); },
      ok: (p, s) => s.rl && !p.rl },
    { id: 'heal', t: '회복', pc: () => `체력이 줄었어요. ${kb('H')} 로 붕대를 쓰세요`, mo: '체력이 줄었어요. 회복 버튼을 눌러 붕대를 쓰세요', hl: ['heal'],
      enter: (p) => { p.hp = Math.min(p.hp, 55); if (p.inv.count('bandage') < 3) p.inv.add('bandage', 3); HUD.refreshInventory(); },
      ok: (p, s) => s.healed && !p.heal },
    { id: 'map', t: '지도 보기', pc: () => `${kb('M')} 을 눌러 지도를 열어 보세요`, mo: '오른쪽 위 작은 지도를 누르세요', hl: ['mini'],
      ok: () => !$('mapPanel').hidden },
  ];
  let S = null, raf = 0, card = null, mark = null;

  // ---------- 시작 · 끝 ----------
  async function start() {
    if (G.state !== 'lobby') return;
    hideAsk(); store.set('tutAsk', 1);
    G.tut = true;
    await Training.start();
    if (G.state !== 'play' || !G.training) { G.tut = false; return; }
    $('quitBtn').textContent = '튜토리얼 그만하기 (로비로)';
    S = { i: -1, turn: 0, walk: 0, air: false, kills: 0, rl: false, healed: false, okT: 0, lastYaw: null, lastPos: null };
    build(); next();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function stop() {
    cancelAnimationFrame(raf); raf = 0; S = null; G.tut = false;
    if (card) { card.remove(); card = null; } if (mark) { mark.remove(); mark = null; }
    hl([]); const d = $('tutDone'); if (d) d.hidden = true;
    if (G.training && G.state === 'play') $('quitBtn').textContent = '훈련장 나가기 (로비로)';   // 계속 연습하기 → 훈련장
  }
  function next() {
    S.i++; S.okT = 0;
    const st = STEPS[S.i]; if (!st) { finish(); return; }
    const p = G.player;
    if (p) { S.lastYaw = p.yaw; S.lastPos = { x: p.pos.x, z: p.pos.z }; }
    S.turn = 0; S.walk = 0; S.air = false; S.kills = 0; S.rl = false; S.healed = false;
    if (st.enter && p) try { st.enter(p); } catch (e) { console.warn(e); }
    paint(); hl(IS_TOUCH ? st.hl || [] : []);
  }

  // ---------- 매 프레임: 다 했는지 보고 표시 ----------
  function loop() {
    raf = 0;
    if (!S || !G.tut || !G.training || G.state !== 'play') { if (G.state !== 'play' || !G.training) stop(); return; }
    raf = requestAnimationFrame(loop);
    const p = G.player, st = STEPS[S.i]; if (!p || !st) return;
    // 움직임 누적 (돌린 각도 · 걸은 거리 · 공중 · 장전 · 회복 시작)
    if (S.lastYaw !== null) { let d = p.yaw - S.lastYaw; d = Math.atan2(Math.sin(d), Math.cos(d)); S.turn += Math.abs(d); }
    S.lastYaw = p.yaw;
    if (S.lastPos) { const d = Math.hypot(p.pos.x - S.lastPos.x, p.pos.z - S.lastPos.z); if (d < 2) S.walk += d; }
    S.lastPos = { x: p.pos.x, z: p.pos.z };
    if (!p.onGround && p.vel.y > 0.5) S.air = true;
    if (p.rl) S.rl = true;
    if (p.heal) S.healed = true;
    if (st.id === 'heal') p.lastDamageT = G.time;   // 훈련장 자동 회복이 붕대보다 먼저 채우지 않게
    if (st.id === 'look' && !IS_TOUCH) { const t = card.querySelector('.tut-hint'), v = st.pc(); if (t.innerHTML !== v) t.innerHTML = v; }
    marker(st);
    if (S.okT) {   // ✓ 보여 주고 잠시 뒤 다음
      if (performance.now() - S.okT > 950) { if (st.id === 'map') setTimeout(() => { if (G.tut) HUD.closeMap(); }, 700); next(); }
      return;
    }
    let ok = false; try { ok = st.ok(p, S); } catch (e) { ok = false; }
    if (ok) { S.okT = performance.now(); card.classList.add('ok'); hl([]); Audio.ui(); }
  }
  // 표적에 쓰러뜨림 (Training.hit 에서)
  function kill(attacker) { if (S && attacker && attacker.isPlayer) S.kills++; }

  // ---------- 화면 ----------
  function build() {
    if (card) card.remove();
    card = h('div', 'tut-card', '<div class="tut-top"><span class="tut-n"></span><div class="tut-dots"></div><button type="button" class="tut-x" aria-label="튜토리얼 그만하기">그만하기</button></div><div class="tut-t"><i class="tut-ck">✓</i><b></b></div><div class="tut-hint"></div>');
    card.querySelector('.tut-dots').innerHTML = STEPS.map(() => '<i></i>').join('');
    card.querySelector('.tut-x').addEventListener('click', (e) => { e.stopPropagation(); Audio.ui(); toLobby(); });
    $('hud').appendChild(card);
    if (!mark) { mark = h('div', 'tut-mark', '<i></i><span></span>'); mark.hidden = true; $('hud').appendChild(mark); }
  }
  function paint() {
    const st = STEPS[S.i]; if (!card || !st) return;
    card.classList.remove('ok'); card.classList.remove('in'); void card.offsetWidth; card.classList.add('in');
    card.querySelector('.tut-n').textContent = `${S.i + 1} / ${STEPS.length}`;
    card.querySelectorAll('.tut-dots i').forEach((d, k) => { d.className = k < S.i ? 'on' : k === S.i ? 'cur' : ''; });
    card.querySelector('.tut-t b').textContent = st.t;
    card.querySelector('.tut-hint').innerHTML = IS_TOUCH ? st.mo : st.pc();
  }
  // 휴대폰 버튼 반짝임 (tb_버튼 · 작은 지도 mini)
  function hl(ids) {
    document.querySelectorAll('.tut-hl').forEach((e) => e.classList.remove('tut-hl'));
    for (const id of ids) { const e = $(id === 'mini' || id === 'stick' ? id : 'tb_' + id); if (e) e.classList.add('tut-hl'); }
  }
  // 화면 위 표시: 줍기 단계 = 가장 가까운 총 · 사격 단계 = 가장 가까운 서 있는 표적
  const _v = new THREE.Vector3();
  function marker(st) {
    if (!mark) return;
    const p = G.player, T = Training.state; let tx = null, label = '';
    if (!S.okT && T && st.mk === 'gun') {
      let best = 1e9;
      for (const s of T.spots) { if (!s.it || !s.it.alive || ITEMS[s.id].type !== 'weapon' || ITEMS[s.id].cls !== 'AR') continue; const d = Math.hypot(s.x - p.pos.x, s.z - p.pos.z); if (d < best) { best = d; tx = [s.x, s.y + 0.35, s.z]; } }
      label = '총';
    } else if (!S.okT && T && st.mk === 'dummy') {
      let best = 1e9;
      for (const c of T.dummies) { if (c.dummy.downT > 0 || c.dummy.move || c.pos.z < 100) continue; const d = Math.hypot(c.pos.x - p.pos.x, c.pos.z - p.pos.z); if (d < best) { best = d; tx = [c.pos.x, c.pos.y + 2.3, c.pos.z]; } }
      label = '표적';
    }
    if (!tx || Cam.ads > 0.5) { mark.hidden = true; return; }
    _v.set(tx[0], tx[1], tx[2]).project(G.camera);
    const behind = _v.z > 1, x = (_v.x * 0.5 + 0.5) * innerWidth, y = (-_v.y * 0.5 + 0.5) * innerHeight;
    mark.hidden = false;
    const off = behind || x < 30 || x > innerWidth - 30 || y < 30 || y > innerHeight - 30;
    mark.classList.toggle('off', off);
    if (off) {   // 화면 밖: 가장자리 화살표 (뒤쪽이면 좌우로)
      let ax = behind ? (x > innerWidth / 2 ? 40 : innerWidth - 40) : clamp(x, 40, innerWidth - 40), ay = behind ? innerHeight * 0.5 : clamp(y, 90, innerHeight - 60);
      if (behind && Math.abs(_v.x) < 0.2) ax = innerWidth - 40;
      const ang = Math.atan2(ay - innerHeight / 2, ax - innerWidth / 2) * 180 / Math.PI;
      mark.style.transform = `translate(${ax.toFixed(0)}px, ${ay.toFixed(0)}px) translate(-50%, -50%)`;
      mark.firstChild.style.transform = `rotate(${(ang - 90).toFixed(0)}deg)`;
    } else {
      mark.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px) translate(-50%, -100%)`;
      mark.firstChild.style.transform = '';
    }
    const sp = mark.lastChild; if (sp.textContent !== label) sp.textContent = label;
  }

  // ---------- 끝: 보상 ----------
  function finish() {
    hl([]); if (mark) mark.hidden = true; if (card) card.hidden = true;
    const first = !done();
    if (first) Eco.grant({ id: TUT.id, gold: TUT.gold, tut: 1 });
    try { Prof.renderChip(); } catch (e) { /* 계정 칩은 로비에서 */ }
    releaseLock(); Input.reset();
    const P = $('tutDone');
    P.innerHTML = `<div class="tut-box"><div class="tut-emb">${EMBLEM}</div><h2>튜토리얼 완료!</h2>
      <p class="tut-sub">이제 경기에 나갈 준비가 됐어요</p>
      <ul class="tut-tips"><li>끝까지 살아남으면 우승</li><li>흰 원 밖은 체력이 줄어요 — 원 안으로</li><li>총·방어구를 주워 강해지세요</li></ul>
      ${first ? `<div class="tut-rw"><span class="tut-rw-l">보상</span><span class="tut-gold"><i></i>골드 탄피 ${TUT.gold.toLocaleString()}</span><span class="ttl ttl-tut">${TUT.title}</span></div><p class="tut-note">칭호는 계정 정보 › 칭호에서 달 수 있어요</p>`
        : '<p class="tut-note">보상은 이미 받았어요</p>'}
      <div class="tut-btns"><button type="button" class="btn" data-k="stay">계속 연습하기</button><button type="button" class="btn amber" data-k="lobby">로비로</button></div>
      <button type="button" class="tt-more" data-k="more">다른 튜토리얼 보기 ›</button></div>`;
    P.hidden = false;
    if (first) Audio.win && Audio.win();
  }

  // ---------- 로비: 처음 한 번 묻기 ----------
  const EMBLEM = '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="tutg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7a3"/><stop offset="1" stop-color="#d08a1c"/></linearGradient></defs>'
    + '<path d="M32 3l24 9v17c0 15-10 26-24 32C18 55 8 44 8 29V12z" fill="#1b2326" stroke="url(#tutg)" stroke-width="2.4"/>'
    + '<path d="M32 9l18 7v13c0 11-7 20-18 25-11-5-18-14-18-25V16z" fill="none" stroke="rgba(255,215,130,.25)" stroke-width="1"/>'
    + '<circle cx="32" cy="30" r="12" fill="none" stroke="url(#tutg)" stroke-width="2"/><circle cx="32" cy="30" r="6" fill="none" stroke="#f0c060" stroke-width="1.6"/><circle cx="32" cy="30" r="1.8" fill="#ffe7a3"/>'
    + '<path d="M32 13v7M32 40v7M15 30h7M42 30h7" stroke="#ffe7a3" stroke-width="2" stroke-linecap="round"/>'
    + '<path d="M22 50l10 5 10-5" fill="none" stroke="#f0c060" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  let lobbyT = 0;
  // v30.72 로비 위를 덮는 전체 화면(HUD.modalOpen 목록 밖): UPGRADE LAB · EPSILON LAB · 상자 열기 연출 · 티어 승급 컷신 — 떠 있는 동안은 묻지 않고 닫힌 뒤 잠시 있다가
  //  (예전엔 업데이트 뒤 처음 들어와 곧바로 UPGRADE LAB 을 열면 2.5초 뒤 묻는 창이 LAB 위에 떴음)
  const overLobby = () => document.body.classList.contains('upg-on') || document.body.classList.contains('evo-on') || (typeof Cutscene !== 'undefined' && Cutscene.active) || (typeof RankFx !== 'undefined' && RankFx.active);
  function askCheck() {
    if (store.get('tutAsk', 0) || !$('tutAsk').hidden) return;
    if (G.state !== 'lobby' || $('lobby').hidden || window.LDBoot || $('bootSplash') || HUD.modalOpen() || overLobby() || (typeof Cloud !== 'undefined' && Cloud.status === 'restoring')) { lobbyT = 0; return; }
    if (done()) { store.set('tutAsk', 1); return; }
    if (!lobbyT) { lobbyT = Date.now(); return; }
    if (Date.now() - lobbyT < 2500) return;   // 로비가 뜨고 잠시 뒤
    const P = $('tutAsk');
    P.innerHTML = `<div class="tut-box"><div class="tut-emb">${EMBLEM}</div><h2>튜토리얼을 하시겠습니까?</h2>
      <p class="tut-sub">걷기부터 사격까지 직접 해 보며 배워요 · 3분이면 끝나요</p>
      <div class="tut-rw"><span class="tut-rw-l">끝내면</span><span class="tut-gold"><i></i>골드 탄피 ${TUT.gold.toLocaleString()}</span><span class="ttl ttl-tut">${TUT.title}</span></div>
      <div class="tut-btns"><button type="button" class="btn" data-k="no">아니오</button><button type="button" class="btn amber" data-k="yes">예</button></div></div>`;
    P.hidden = false;
  }
  function hideAsk() { const P = $('tutAsk'); if (P) P.hidden = true; }
  // 묻는 창 · 끝 창은 처음부터 숨겨 둔다 (HUD.modalOpen 이 둘을 본다 — 열려 있는 동안 경기 조작을 막음)
  function setup() {
    const A = h('div', 'tut-ask'); A.id = 'tutAsk'; A.hidden = true; document.body.appendChild(A);
    A.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      Audio.init(); Audio.ui(); store.set('tutAsk', 1); hideAsk();
      if (b.dataset.k === 'yes') start(); else HUD.toast('설정 › 기타 › 「튜토리얼 배우기」에서 언제든 할 수 있어요 (로비 · 상점 · 친구 안내도)', 'info');
    });
    const D = h('div', 'tut-ask tut-done'); D.id = 'tutDone'; D.hidden = true; document.body.appendChild(D);
    D.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; Audio.ui(); if (b.dataset.k === 'lobby') toLobby(); else if (b.dataset.k === 'more') { toLobby(); const t0 = Date.now(), iv = setInterval(() => { if (G.state === 'lobby' && !$('lobby').hidden) { clearInterval(iv); TutTour.open(); } else if (Date.now() - t0 > 8000) clearInterval(iv); }, 200); } else { stop(); HUD.toast('훈련장 — 자유롭게 연습해 보세요. 메뉴에서 나갈 수 있어요', 'info'); } });
    TutTour.setup();
    setInterval(() => { try { askCheck(); } catch (e) { console.warn(e); } }, 700);
  }
  return { start, stop, kill, setup, done, get on() { return !!S; } };
})();
