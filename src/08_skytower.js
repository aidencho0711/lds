// ============================================================
// 08_skytower.js — v36.6 칼덴 타워 (칼덴 섬 도시 한가운데 가장 높은 건물 · 모양은 02_world.js buildSky)
//  · 1층 로비 → 뒤쪽 엘리베이터 문 앞에서 F (2.5초 · 움직이면 취소) → 최고층 관제실 (내려갈 때도 같은 자리)
//    관제실 왼쪽 계단 → 옥상 구멍 (옥상에 내린 사람도 들어온다)
//  · 보급 단말기 (금색 · 한 경기에 한 번): 보급 총 3정(탄 포함) + 골드 탄피 600~7000 + 플레어건 40% + 3레벨 헬멧 · 조끼 · 가방 각 70%
//    → 단말기 옆에 '타워 보급 상자'
//    v37.92 바로 열리지 않는다 — 첫 자기장이 다 줄어들기 전엔 잠김 · F 4초로 '보안 해제(해킹)' 시작 → 우리 팀이 관제실을 75초 지켜야 열림
//    (다른 팀이 관제실에 있으면 멈춤 · 30초 비우면 실패 · 주인이 비운 사이 다른 팀이 이어받으면 진행 70%부터)
//    시작하면 경보 (모두의 지도 · 근처 봇이 빼앗으러 옴) · 천장 보안 포탑 2대가 관제실 안 사람을 쏨 · 절반부터 부서진 포탑도 다시 켜지고 1대 더
//    포탑은 총 · 폭발로 부술 수 있다 (06_combat.js raycastAll 'sky' · explode/로켓/박격포 → SkyTower.blast)
//  · 소환 단말기 (하늘색 · 팀마다 한 번 · 6초 · 듀오 · 스쿼드): 탈락한 팀원을 리콜 카드 없이 관제실에서 되살리고(권총 · 9mm 30발 · 붕대 2),
//    다른 곳(자기장 안이든 밖이든)에 있는 팀원도 모두 관제실로 불러온다 (차에 탔으면 내려서 · 낙하 중이면 빼고)
//  · 같이 하기 {k:'sky'}: 단말기를 다 쓴 기기 → 방장에게 's:req' → 방장이 확인하고 's:go' 를 모두에게 (보급 물건은 방장이 만들어 알림)
//    되살리기 · 불러오기는 그 캐릭터의 주인 기기가 (사람은 자기 기기, 봇은 방장)
//  · 봇: 07_bot.js 가 towerThink · SKY 상태로 부른다 (아래 bot 부분) — 팀원을 살리러 / 가까우면 보급 먹으러, 다 쓰면 엘리베이터로 내려옴
// ============================================================
const SKY = { useT: 6, liftT: 2.5, reach: 1.25, guns: ['awm', 'amr', 'groza', 'mg3', 'slr'], nGun: 3, gold: [600, 7000], flare: 0.4, gear: 0.7, kit: { gun: 'p19', ammo: 30, items: { bandage: 2 } } };

const SKY_HK = { startT: 4, need: 75, away: 30, tHp: 200, tDmg: 6, burst: 3, gap: 1.7, hit: 0.55, range: 15, keep: 0.7, alarmR: 160 };

const SkyTower = (() => {
  let scene = null, lootUsed = false, called = new Set(), vis = null, seq = 0;
  let hack = null, turs = [], hsT = 0, alT = 0, bar = null, scrKey = '';   // v37.92 보안 해제 — hack: { team, p(초), st: 'run'|'contest'|'pause', away, stage, by }
  const HK = SKY_HK, TC = { isPlayer: false }, _c = new THREE.Vector3(), _e = new THREE.Vector3(), _d = new THREE.Vector3();
  const S = () => (W && W.sky) || null;
  const on = () => !!(S() && scene) && !G.dm && !G.training;
  const charById = (id) => CHARS.find((c) => c.id === id) || null;
  const inRect = (x, z, pad = 0) => { const r = S().rect; return x > r[0] - pad && x < r[2] + pad && z > r[1] - pad && z < r[3] + pad; };
  // 캐릭터가 타워 어디에 있나: 'lobby' · 'top'(관제실 · 계단) · 'roof' · null
  function where(c) {
    const s = S(); if (!s || !c || !inRect(c.pos.x, c.pos.z, 0.3)) return null;
    const y = c.pos.y; if (y < s.LH - 0.4) return 'lobby'; if (y >= s.H - 0.3) return 'roof'; if (y > s.topY - 1.2) return 'top'; return null;
  }
  const team = (c) => (G.teams && G.teams[c.team]) || null;
  const callable = (c) => G.teamSize > 1 && !!team(c) && !called.has(c.team);
  // 소환할 팀원: 탈락한 팀원(되살림) · 관제실 밖에 있는 살아 있는 팀원(불러옴 — 낙하 중 · 수송기 안이면 빼고)
  function callList(c) {
    const T = team(c), dead = [], far = []; if (!T) return { dead, far };
    for (const m of T.members) {
      if (m === c) continue;
      if (!m.alive) { if (m.root) dead.push(m); }
      else if ((m.mode === 'ground' || m.veh) && where(m) !== 'top') far.push(m);
    }
    return { dead, far };
  }
  const nameOf = (m) => (m.isPlayer ? '나' : m.name);

  // ---------- 경기 시작 · 끝 ----------
  function scrTex(kind, used, sub) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; const g = cv.getContext('2d');
    const gold = kind === 'loot', col = used ? '#59616a' : gold ? '#ffd36a' : '#8fe8ff', bg = used ? '#15191d' : gold ? '#241a08' : '#0b1f2c';
    g.fillStyle = bg; g.fillRect(0, 0, 256, 160); g.strokeStyle = col; g.lineWidth = 4; g.strokeRect(6, 6, 244, 148);
    // 그림: 보급 = 상자 · 소환 = 사람 셋과 화살표
    g.lineWidth = 4; g.strokeStyle = col; g.fillStyle = col;
    if (gold) { g.strokeRect(26, 56, 52, 44); g.beginPath(); g.moveTo(26, 72); g.lineTo(78, 72); g.moveTo(52, 56); g.lineTo(52, 100); g.stroke(); }
    else { for (const [x, y] of [[40, 66], [58, 58], [76, 66]]) { g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fill(); g.fillRect(x - 7, y + 10, 14, 20); } g.beginPath(); g.moveTo(58, 118); g.lineTo(58, 104); g.moveTo(50, 110); g.lineTo(58, 102); g.lineTo(66, 110); g.stroke(); }
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = "700 38px 'Saira Condensed', sans-serif"; g.fillStyle = used ? '#7d868f' : '#f4f8fb';
    g.fillText(gold ? 'SUPPLY' : 'CALL', 100, 56);
    g.font = "600 21px 'IBM Plex Sans KR', sans-serif"; g.fillStyle = col;
    g.fillText(used ? '사용됨' : gold ? '보급 단말기' : '소환 단말기', 100, 96);
    g.font = "500 15px 'IBM Plex Sans KR', sans-serif"; g.fillStyle = used ? '#59616a' : '#b9c7d1';
    if (sub) { g.font = "700 17px 'IBM Plex Sans KR', sans-serif"; g.fillStyle = sub.c; g.fillText(sub.t, 100, 126); if (sub.p !== undefined) { g.fillStyle = '#3a2a10'; g.fillRect(22, 138, 212, 10); g.fillStyle = sub.c; g.fillRect(22, 138, 212 * sub.p, 10); } }
    else g.fillText(used ? '— —' : gold ? '경기에 한 번' : '팀마다 한 번', 100, 126);
    const t = new THREE.CanvasTexture(cv); return t;
  }
  function init(sc) {
    dispose(); scene = sc; lootUsed = false; called = new Set(); seq = 0;
    const s = S(); if (!s || G.dm || G.training) return;
    const ry = Math.atan2(s.in.x, s.in.z), pg = new THREE.PlaneGeometry(1.05, 0.66), mk = (kind, c) => {
      const m = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ map: scrTex(kind, false) })); m.position.set(c.x + s.in.x * 0.06, s.topY + 1.56, c.z + s.in.z * 0.06); m.rotation.y = ry; sc.add(m); return m;
    };
    const bea = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3a24 })); bea.position.set(s.mast.x, s.H + 6.7, s.mast.z); sc.add(bea);
    const lg = new THREE.SphereGeometry(0.07, 8, 6), lit = (c, y) => { const m = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: 0x6fe3a0 })); m.position.set(c.x, y, c.z); sc.add(m); return m; };
    vis = { sup: mk('loot', s.supC), call: mk('call', s.callC), bea, lifts: [lit(s.liftL, s.lobbyY + 1.25), lit(s.liftT, s.topY + 1.25)], crate: null };
    hack = null; hsT = 0; alT = 0; scrKey = ''; raid.clear();
    const P = (lx, lz) => ({ x: s.x - s.in.x * lx - s.fw.x * lz, z: s.z - s.in.z * lx - s.fw.z * lz }), hw = s.hw, hd = s.hd;
    turs = [P(hw - 0.95, -hd + 0.95), P(-hw + 0.95, -hd + 0.95), P(hw - 0.95, hd - 0.95)].map((q, i) => mkTur(i, q, s.topY + 3.55));
  }
  // 천장 보안 포탑 (머리 가운데 = x,y,z · 총열은 머리 +z)
  function mkTur(i, q, y) {
    const g = new THREE.Group(), M = (c) => new THREE.MeshLambertMaterial({ color: c }); g.position.set(q.x, y, q.z);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.62), M(0x2b3036)); base.position.y = 0.5; g.add(base);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.4, 8), M(0x3b4148)); stem.position.y = 0.27; g.add(stem);
    const head = new THREE.Group(); head.rotation.order = 'YXZ'; head.rotation.x = 1.1; g.add(head);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.44), M(0x4d545c)); head.add(body);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.3), M(0x2b3036)); cap.position.y = 0.16; head.add(cap);
    for (const sx of [-0.07, 0.07]) { const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.5, 8).rotateX(Math.PI / 2), M(0x1a1d21)); bar.position.set(sx, -0.03, 0.42); head.add(bar); }
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshBasicMaterial({ color: 0x3a1a1a })); eye.position.set(0, 0.06, 0.225); head.add(eye);
    scene.add(g);
    return { i, x: q.x, y, z: q.z, hp: HK.tHp, cd: 2, q: 0, qt: 0, tg: null, selT: 0, g, head, eye, smk: 0, yaw: 0 };
  }
  function dispose() {
    for (const t of turs) if (t.g.parent) t.g.parent.remove(t.g); turs = []; hack = null;
    if (bar) { bar.remove(); bar = null; }
    if (vis) { for (const m of [vis.sup, vis.call, vis.bea, vis.crate, ...vis.lifts]) if (m && m.parent) m.parent.remove(m); for (const m of [vis.sup, vis.call]) if (m) { m.material.map.dispose(); m.material.dispose(); } }
    vis = null; scene = null;
  }
  function update(dt) {
    if (!vis) return;
    vis.bea.visible = hack ? (G.time * 3) % 1 < 0.5 : (G.time * 0.8) % 1 < 0.3;   // 해킹 중: 빠르게 깜박
    const busy = CHARS.some((c) => c.recall && c.recall.sky && c.recall.what === 'lift' && c.alive);
    for (const m of vis.lifts) m.material.color.setHex(busy && (G.time * 4) % 1 < 0.5 ? 0xffc34a : 0x6fe3a0);
    const host = !G.net || Net.isHost();
    if (hack && host) tickHack(dt);
    for (const t of turs) turUpdate(t, dt, host);
    supScreen(); hud();
    if (hack && G.player) { alT -= dt; if (alT <= 0) { alT = 2.4; const s = S(), p = G.player, d = Math.hypot(p.pos.x - s.x, p.pos.z - s.z, (p.pos.y - s.topY) * 0.5); Audio.skyAlarm(clamp(1 - d / HK.alarmR, 0, 1)); } }
  }

  // ---------- 단말기 · 엘리베이터 자리 ----------
  //  {what, x, z, y, face} — what: 'up' · 'down' · 'loot' · 'call'
  function spots() {
    const s = S(); return [{ what: 'up', x: s.cabL.x, z: s.cabL.z, y: s.lobbyY, f: s.liftL }, { what: 'down', x: s.cabT.x, z: s.cabT.z, y: s.topY, f: s.liftT },
      { what: 'loot', x: s.sup.x, z: s.sup.z, y: s.topY, f: s.supC }, { what: 'call', x: s.call.x, z: s.call.z, y: s.topY, f: s.callC }];
  }
  function spotAt(c) {
    if (!on()) return null;
    for (const sp of spots()) if (Math.hypot(sp.x - c.pos.x, sp.z - c.pos.z) < SKY.reach && Math.abs(sp.y - c.pos.y) < 1.3) return sp;
    return null;
  }
  // 플레이어 안내: {sky, act, text, btn}
  function promptFor(p) {
    const sp = spotAt(p); if (!sp) return null;
    const key = IS_TOUCH ? '사용 버튼' : 'F';
    if (sp.what === 'up') return { sky: sp, act: true, btn: '엘리베이터', text: `${key} · 엘리베이터 — 최고층 관제실로 (${SKY.liftT}초)` };
    if (sp.what === 'down') return { sky: sp, act: true, btn: '엘리베이터', text: `${key} · 엘리베이터 — 1층 로비로 (${SKY.liftT}초)` };
    if (sp.what === 'loot') {
      if (lootUsed) return { sky: sp, text: '보급 단말기 · 이번 경기에서 이미 열렸습니다' };
      const L = lockLeft(); if (L > 0) return { sky: sp, text: `보급 단말기 · 보안 잠김 — 첫 자기장이 다 줄어들면 열립니다 (${mmss(L)})` };
      if (hack) {
        if (hack.team === p.team) return { sky: sp, text: `보안 해제 ${pct()}% — 관제실을 지키고 천장 포탑을 부수세요` };
        if (hack.st !== 'pause') return { sky: sp, text: `다른 팀이 해킹 중 (${pct()}%) — 관제실에서 몰아내면 이어받을 수 있습니다` };
        return { sky: sp, act: true, btn: '해킹', text: `${key} · 해킹 이어받기 — ${Math.round(pct() * HK.keep)}%부터 (${HK.startT}초)` };
      }
      return { sky: sp, act: true, btn: '해킹', text: `${key} · 보안 해제 시작 — 관제실을 ${HK.need}초 지키면 보급 상자 (경보 · 포탑 · ${HK.startT}초)` };
    }
    if (G.teamSize < 2) return { sky: sp, text: '소환 단말기 · 듀오 · 스쿼드에서만 쓸 수 있습니다' };
    if (!callable(p)) return { sky: sp, text: '소환 단말기 · 우리 팀은 이미 썼습니다' };
    const L = callList(p);
    if (!L.dead.length && !L.far.length) return { sky: sp, text: '소환 단말기 · 불러올 팀원이 없습니다' };
    const parts = []; if (L.dead.length) parts.push(`${L.dead.map(nameOf).join(', ')} 되살리기`); if (L.far.length) parts.push(`${L.far.map(nameOf).join(', ')} 불러오기`);
    return { sky: sp, act: true, btn: '소환', text: `${key} · 소환 단말기 — ${parts.join(' · ')} (${SKY.useT}초)` };
  }
  // 쓸 수 있나 (봇 판단 · 시작 확인)
  function usable(c, sp) {
    if (sp.what === 'up' || sp.what === 'down') return true;
    if (sp.what === 'loot') return hackable(c);
    if (!callable(c)) return false; const L = callList(c); return L.dead.length + L.far.length > 0;
  }

  // ---------- 사용 (서서 기다림 — c.recall 자리를 같이 쓴다: 움직임 · 기울이기 · 줍기 막힘, HUD 진행 막대) ----------
  function start(c, sp) {
    if (!sp || c.recall || c.revive || !c.alive || c.knocked || c.veh || c.mode !== 'ground' || !usable(c, sp)) return false;
    const lift = sp.what === 'up' || sp.what === 'down', total = lift ? SKY.liftT : sp.what === 'loot' ? HK.startT : SKY.useT;
    c.recall = { sky: true, what: sp.what, sp, t: 0, total, label: lift ? '엘리베이터 이동 중 · 움직이면 취소' : sp.what === 'loot' ? '보안 해제 준비 중 · 움직이면 취소' : '소환 신호 보내는 중 · 움직이면 취소' };
    c.heal = null; c.rl = null; c.aiming = false; c.sprint = false; c.burstQ = 0; c.throwMode = null; c.vel.x = c.vel.z = 0;
    if (c.isPlayer) { if (!lift) HUD.toast(sp.what === 'loot' ? `보안 해제 준비 — ${HK.startT}초 동안 움직이지 마세요` : '소환 신호를 보냅니다 — 6초 동안 움직이지 마세요', 'info'); Audio.recall('start'); }
    return true;
  }
  function cancel(c, quiet) {
    const r = c.recall; if (!r || !r.sky) return;
    c.recall = null;
    if (!quiet && c.isPlayer) HUD.toast(r.what === 'up' || r.what === 'down' ? '엘리베이터를 타지 않았습니다' : '단말기 작동이 중단되었습니다', 'warn');
  }
  // 주인 기기에서 매 프레임 (09_player.js updateCharTimers)
  function updateUse(c, dt) {
    const r = c.recall, sp = r.sp;
    if (!c.alive || c.knocked || c.veh || c.mode !== 'ground' || !on() || Math.hypot(sp.x - c.pos.x, sp.z - c.pos.z) > SKY.reach + 0.6 || !usable(c, sp)) { cancel(c); return; }
    c.vel.x = c.vel.z = 0;
    r.t += dt; if (r.t < r.total) return;
    c.recall = null;
    if (sp.what === 'up' || sp.what === 'down') { ride(c, sp.what); return; }
    if (c.isPlayer) Audio.recall('done');
    request(c, sp.what);
  }
  // 엘리베이터: 반대편 문 앞으로 (조금씩 비켜 서서 겹치지 않게)
  function ride(c, what) {
    const s = S(), up = what === 'up', to = up ? s.cabT : s.cabL, y = up ? s.topY : s.lobbyY;
    let x = to.x, z = to.z;
    for (let k = 0; k < 6; k++) { const o = CHARS.some((m) => m !== c && m.alive && Math.hypot(m.pos.x - x, m.pos.z - z) < 0.7 && Math.abs(m.pos.y - y) < 1.5); if (!o) break; x = to.x + s.in.x * (k % 2 ? -0.8 : 0.8) * Math.ceil((k + 1) / 2) + s.fw.x * 0.9; z = to.z + s.in.z * (k % 2 ? -0.8 : 0.8) * Math.ceil((k + 1) / 2) + s.fw.z * 0.9; }
    warp(c, x, y, z, Math.atan2(s.fw.x, s.fw.z));
    if (c.isPlayer) { HUD.toast(up ? '최고층 관제실 — 보급 단말기 · 소환 단말기 · 옥상 계단' : '1층 로비', 'info'); Audio.recall('done'); }
  }
  function warp(c, x, y, z, yaw) {
    c.pos.set(x, y + 0.02, z); c.vel.set(0, 0, 0); c.onGround = true; c.fallStartY = c.pos.y; if (c.lastGroundY !== undefined) c.lastGroundY = c.pos.y;
    if (yaw !== undefined) { c.yaw = yaw; if (c.isPlayer) c.pitch = 0; }
    if (c.root) c.root.position.copy(c.pos);
    if (c.brain) { const b = c.brain; b.path = null; b.wantPath = null; b.goal = null; b.thinkT = Math.min(b.thinkT, 0.2); }
  }

  // ---------- 작동 완료 → 방장이 확인 (혼자면 바로) ----------
  function request(by, what) {
    if (G.net && !Net.isHost()) { Net.ev({ k: 'sky', s: 'req', by: by.id, w: what }, Net.state.cfg.host); if (by.isPlayer) HUD.toast('단말기 신호 확인 중…', 'info'); return; }
    approve(by, what, null);
  }
  function approve(by, what, from) {
    const ok = by && on() && (what === 'loot' ? hackable(by) : callable(by));
    if (!ok) { if (from && G.net) Net.ev({ k: 'sky', s: 'no', by: by ? by.id : -1, w: what }, from); else if (by && by.isPlayer) HUD.toast(what === 'loot' ? '보급 단말기를 지금은 쓸 수 없습니다' : '소환 단말기는 이미 썼습니다', 'warn'); return; }
    let e;
    if (what === 'loot') e = { k: 'sky', s: 'go', w: 'hack', by: by.id, t: by.team, p: hack && hack.team !== by.team ? Math.round(hack.p * HK.keep * 10) / 10 : 0 };
    else { const L = callList(by); e = { k: 'sky', s: 'go', w: 'call', by: by.id, t: by.team, v: L.dead.map((m) => m.id), u: L.far.map((m) => m.id) }; }
    go(e); if (G.net) Net.ev(e);
  }
  // 보급 상자 내용 (방장 · 혼자): 상자 key 로 묶인 바닥 아이템 — 같이 하기는 Net.itemAdded 가 다른 기기에 알림
  function spawnLoot(key) {
    const s = S(), x = s.crate.x, z = s.crate.z, y = s.topY + 0.3;
    const put = (id, n, inst) => spawnItem(scene, id, n, x, y, z, inst, undefined, key);
    const pool = SKY.guns.slice().sort(() => Math.random() - 0.5).slice(0, SKY.nGun);
    for (const g of pool) { put(g, 1, newWeapon(g, ITEMS[g].mag)); const am = ITEMS[g].ammo; for (let i = 0; i < (g === 'mg3' ? 3 : 2); i++) put(am, ITEMS[am].stack); }
    const u = Math.random(); put('gold', Math.round(SKY.gold[0] + (SKY.gold[1] - SKY.gold[0]) * u * u));   // 600~7000 (큰 값일수록 드묾)
    if (Math.random() < SKY.flare) put('flare', 1, newWeapon('flare', 1));
    if (Math.random() < SKY.gear) put('helm3', 1, { id: 'helm3', dur: ITEMS.helm3.dur });
    if (Math.random() < SKY.gear) put('vest3', 1, { id: 'vest3', dur: ITEMS.vest3.dur });
    if (Math.random() < SKY.gear) put('bag3', 1);
    const sr = Math.random(); put(sr < 0.5 ? 'x4' : sr < 0.85 ? 'x6' : 'x8', 1); put('medkit', 1);   // v37.93 8배율 15%
  }
  // 모든 기기
  function go(e) {
    const s = S(); if (!s || !scene) return;
    const by = charById(e.by), p = G.player;
    if (e.w === 'hack') { startHack(e); return; }
    if (e.w === 'loot') {
      lootUsed = true; endHack();
      if (vis) {
        vis.sup.material.map.dispose(); vis.sup.material.map = scrTex('loot', true); vis.sup.material.needsUpdate = true;
        if (!vis.crate) { const m = Models.crate(); m.position.set(s.crate.x, s.topY, s.crate.z); m.rotation.y = Math.atan2(s.in.x, s.in.z); scene.add(m); vis.crate = m; }
      }
      const b = Crates.map.get(e.key); if (b) b.name = '타워 보급 상자';
      const tm = e.t !== undefined ? e.t : by ? by.team : -1;
      if (p) { HUD.toast(tm === p.team ? '보안 해제 완료 — 칼덴 타워 보급 상자가 열렸습니다! (관제실)' : '칼덴 타워 보급 상자가 다른 팀에게 열렸습니다', tm === p.team ? 'ok' : 'warn'); if (tm === p.team) Audio.recall('done'); }
      return;
    }
    called.add(e.t);
    if (vis && p && p.team === e.t) { vis.call.material.map.dispose(); vis.call.material.map = scrTex('call', true); vis.call.material.needsUpdate = true; }
    const ids = (e.v || []).concat(e.u || []); let i = 0;
    for (const id of ids) {
      const m = charById(id), k = i++; if (!m || m.team !== e.t) continue;
      for (const c of CHARS) if (c.cards && c.cards.length) c.cards = c.cards.filter((x) => x !== id);   // 되살린 팀원의 리콜 카드는 쓸모없음
      if (!Net.mine(m)) continue;
      const sp = s.spots[k % s.spots.length];
      if ((e.v || []).includes(id)) { if (!m.alive) revive(m, sp, by); }
      else if (m.alive) bring(m, sp);
    }
    if (p && p.team === e.t) { const nv = (e.v || []).length, nu = (e.u || []).length; HUD.toast(`${by && !by.isPlayer ? by.name + ': ' : ''}칼덴 타워 소환 — ${nv ? `팀원 ${nv}명 되살림` : ''}${nv && nu ? ' · ' : ''}${nu ? `팀원 ${nu}명 불러옴` : ''}`, 'ok'); Audio.recall('done'); }
  }
  // 탈락한 팀원을 관제실에서 되살림 (리콜과 같은 기본 장비)
  function revive(m, sp, by) {
    m.alive = true; m.hp = 100; m.boost = 0; m.knocked = false; m.knockN = 0; m.knockedBy = null; m.revivedBy = null; m.revive = null; m.recall = null; m.cards = [];
    m.deathTime = 0; m.place = 0; m.life = (m.life || 0) + 1; m.lastAttacker = null; m.lastDamageT = -99; m.outsideZoneT = 0; m.recallN = (m.recallN || 0) + 1;
    m.heal = null; m.rl = null; m.cycle = null; m.throwMode = null; m.punch = null; m.vault = null; m.rollT = 0; m.aiming = false; m.sprint = false; m.fireHold = false; m.burstQ = 0;
    m.mode = 'ground'; m.rplane = null; m.stance = 'stand'; m.root.visible = true;
    Object.assign(m.anim, { dead: 0, land: 0, fall: 0, chute: 0, prone: 0, crouch: 0, flinch: 0 });
    const K = SKY.kit, inv = m.inv; inv.weapons = [null, null, newWeapon(K.gun, ITEMS[K.gun].mag)]; inv.cur = 2;
    inv.items = Object.assign({ [ITEMS[K.gun].ammo]: K.ammo }, K.items); inv.gear = { helmet: null, vest: null, bag: null };
    m.setVisibleGear();
    warp(m, sp.x, S().topY, sp.z, Math.atan2(S().fw.x, S().fw.z));
    if (m.isPlayer) {
      G.spec = null; HUD.setLoot([]); HUD.refreshInventory();
      HUD.toast(`${by && !by.isPlayer ? by.name + '이(가) ' : ''}칼덴 타워에서 되살렸습니다! (권총 · 붕대 지급 — 엘리베이터로 내려가세요)`, 'ok');
      return;
    }
    const b = m.brain || new Brain(m, m.diffKey || 'normal');
    b.state = 'EXPLORE'; b.stateT = 0; b.thinkT = 0.3; b.aware.clear(); b.target = null; b.lootTarget = null; b.reviveTgt = null; b.cover = null; b.investigate = null; b.vehTarget = null; b.rcTower = null; b.building = null;
    b.recoverUntil = G.time + 20; b.sky = null;
  }
  // 살아 있는 팀원을 관제실로 (차에서 내림 · 하던 일 멈춤)
  function bring(m, sp) {
    if (m.mode !== 'ground' && !m.veh) return;
    if (m.veh) Veh.exit(m, true, true);
    if (m.revive) cancelRevive(m, true);
    if (m.recall) { if (m.recall.sky) cancel(m, true); else Recall.cancel(m, true); }
    m.heal = null; m.throwMode = null; m.vault = null;
    warp(m, sp.x, S().topY, sp.z, Math.atan2(S().fw.x, S().fw.z));
    if (m.isPlayer) HUD.toast('칼덴 타워 관제실로 불려 왔습니다 — 엘리베이터로 내려갈 수 있습니다', 'ok');
    if (m.brain) { m.brain.sky = null; m.brain.setState('EXPLORE'); }
  }
  // ---------- v37.92 보안 해제 (해킹) · 보안 포탑 ----------
  // 첫 자기장이 다 줄어들기 전(Zone.phase 0)엔 잠김 — 남은 초
  function lockLeft() { if (!Zone.phases || Zone.phase >= 1) return 0; return Math.max(0, Zone.state === 'wait' ? Zone.timer + Zone.shrinkT(0) : Zone.timer); }
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const pct = () => (hack ? Math.min(99, Math.floor(hack.p / HK.need * 100)) : 0);
  // 이 캐릭터가 해킹을 시작(또는 이어받기)할 수 있나
  const hackable = (c) => on() && !lootUsed && lockLeft() <= 0 && (!hack || (hack.team !== c.team && hack.st === 'pause'));
  function startHack(e) {
    const p = G.player, take = !!(hack && hack.team !== e.t);
    hack = { team: e.t, p: e.p || 0, st: 'run', away: 0, stage: (e.p || 0) >= HK.need / 2 ? 2 : 1, by: e.by };
    for (const t of turs) { t.hp = HK.tHp; t.cd = rnd(2, 3); t.q = 0; t.tg = null; }
    raid.clear(); alT = 0; hsT = 0;
    if (p) {
      if (p.team === e.t) HUD.toast(take ? `해킹을 이어받았습니다 (${pct()}%) — 관제실을 지키세요` : `보안 해제 시작! 관제실을 ${HK.need}초 동안 지키세요 — 천장 보안 포탑을 부수세요`, 'info');
      else HUD.toast(take ? '⚠ 다른 팀이 칼덴 타워 해킹을 이어받았습니다' : '⚠ 칼덴 타워에서 보급 단말기 해킹이 시작되었습니다 (지도에 표시)', 'warn');
    }
  }
  function endHack() { hack = null; for (const t of turs) { t.hp = HK.tHp; t.q = 0; t.tg = null; } }
  function failFx(tm) { const p = G.player; endHack(); if (p) HUD.toast(p.team === tm ? '보안 해제 실패 — 관제실을 너무 오래 비웠습니다' : '칼덴 타워 해킹이 멈췄습니다', p.team === tm ? 'warn' : 'info'); }
  function fail() { const tm = hack.team; failFx(tm); if (G.net) Net.ev({ k: 'sky', s: 'hf', t: tm }); }
  function sendState() { if (hack) Net.ev({ k: 'sky', s: 'hs', t: hack.team, p: Math.round(hack.p * 10) / 10, st: hack.st, a: Math.round(hack.away), g: hack.stage, by: hack.by, h: turs.map((t) => Math.round(t.hp)) }); }
  function netState(e) {
    if (!hack) hack = { team: e.t, p: 0, st: 'run', away: 0, stage: 1, by: e.by };
    const st0 = hack.stage; Object.assign(hack, { team: e.t, p: e.p, st: e.st, away: e.a, stage: e.g });
    if (e.g >= 2 && st0 < 2) stageFx();
    (e.h || []).forEach((hp, i) => { const t = turs[i]; if (!t) return; const was = t.hp; t.hp = hp; if (was > 0 && hp <= 0) boomTur(t); });
  }
  function stageFx() { const p = G.player; if (p && (p.team === hack.team || where(p) === 'top')) HUD.toast('보안 2단계 — 부서진 포탑이 다시 켜지고 포탑이 하나 더 깨어났습니다', 'warn'); }
  // 방장 · 혼자: 진행
  function tickHack(dt) {
    let mine = 0, foe = 0, alive = 0;
    for (const c of CHARS) { if (!c.alive) continue; if (c.team === hack.team) alive++; if (c.knocked || c.mode !== 'ground' || where(c) !== 'top') continue; if (c.team === hack.team) mine++; else foe++; }
    if (!alive) { fail(); return; }
    if (mine && !foe) { hack.st = 'run'; hack.p += dt; hack.away = 0; }
    else if (mine) { hack.st = 'contest'; hack.away = 0; }
    else { hack.st = 'pause'; hack.away += dt; if (hack.away > HK.away) { fail(); return; } }
    if (hack.stage < 2 && hack.p >= HK.need / 2) { hack.stage = 2; for (const t of turs) { t.hp = HK.tHp; t.cd = rnd(1, 2); } stageFx(); hsT = 0; }
    if (hack.p >= HK.need) {
      const tm = hack.team, key = 'k' + (seq++) + '_t' + tm, e = { k: 'sky', s: 'go', w: 'loot', by: hack.by, t: tm, key };
      spawnLoot(key); go(e); if (G.net) Net.ev(e); return;
    }
    hsT -= dt; if (G.net && hsT <= 0) { hsT = 0.5; sendState(); }
  }
  const turOn = (t) => !!hack && t.hp > 0 && (t.i < 2 || hack.stage >= 2);
  // 관제실 안 · 보이는 가장 가까운 사람
  function turPick(t) {
    let best = null, bd = HK.range;
    for (const c of CHARS) {
      if (!c.alive || c.knocked || c.mode !== 'ground' || where(c) !== 'top') continue;
      c.chest(_c); const d = Math.hypot(_c.x - t.x, _c.y - t.y, _c.z - t.z) * (c === t.tg ? 0.8 : 1);
      if (d < bd && losClear(t.x, t.y - 0.2, t.z, _c.x, _c.y, _c.z)) { bd = d; best = c; }
    }
    return best;
  }
  function turUpdate(t, dt, host) {
    const on = turOn(t);
    t.eye.material.color.setHex(t.hp <= 0 ? 0x151515 : on ? ((G.time * 3) % 1 < 0.5 ? 0xff2a1a : 0xff7a5a) : 0x3a1a1a);
    if (t.hp <= 0) { t.head.rotation.x = lerp(t.head.rotation.x, 0.75, Math.min(1, dt * 3)); t.smk -= dt; if (t.smk <= 0) { t.smk = 0.4; FX.puff(t.x + rnd(-0.1, 0.1), t.y + 0.1, t.z + rnd(-0.1, 0.1), 0x2a2a2a, 0.45, 1.4, 1.6, 0.5); } return; }
    if (!on) { t.head.rotation.x = lerp(t.head.rotation.x, 1.1, Math.min(1, dt * 2)); t.q = 0; return; }   // 꺼짐: 고개 숙임
    if (host) { t.selT -= dt; if (t.selT <= 0) { t.selT = 0.3; t.tg = turPick(t); } }
    const tg = t.tg && t.tg.alive && !t.tg.knocked ? t.tg : null;
    let aligned = false;
    if (tg) {
      tg.chest(_c); const yaw = Math.atan2(_c.x - t.x, _c.z - t.z), pit = Math.atan2(t.y - _c.y, Math.hypot(_c.x - t.x, _c.z - t.z));
      const dy = angleDiff(t.yaw, yaw); t.yaw += dy * Math.min(1, dt * 5); t.head.rotation.y = t.yaw; t.head.rotation.x = lerp(t.head.rotation.x, pit, Math.min(1, dt * 6));
      aligned = Math.abs(dy) < 0.15;
    } else { t.yaw += dt * 0.6; t.head.rotation.y = t.yaw; t.head.rotation.x = lerp(t.head.rotation.x, 0.35, Math.min(1, dt * 2)); }   // 찾는 중: 천천히 돈다
    if (t.q > 0) { t.qt -= dt; if (t.qt <= 0) { t.q--; t.qt = 0.13; turShot(t, tg, host); } return; }
    if (!host) return;
    t.cd -= dt;
    if (t.cd <= 0 && tg && aligned) { t.q = HK.burst; t.qt = 0; t.cd = HK.gap * rnd(0.85, 1.15); if (G.net) Net.ev({ k: 'sky', s: 'tb', i: t.i, v: tg.id }); }
  }
  function turShot(t, tg, real) {
    if (!tg) { t.q = 0; return; }
    tg.chest(_c); const hit = Math.random() < HK.hit * (tg.anim && tg.anim.speed > 3 ? 0.75 : 1);
    const ex = _c.x + (hit ? 0 : rnd(-0.9, 0.9)), ey = _c.y + (hit ? 0 : rnd(-0.5, 0.7)), ez = _c.z + (hit ? 0 : rnd(-0.9, 0.9));
    const o = { x: t.x + Math.sin(t.yaw) * 0.6, y: t.y - 0.05 - Math.sin(t.head.rotation.x) * 0.5, z: t.z + Math.cos(t.yaw) * 0.6 };
    Bal.streak(TC, o, ex, ey, ez, 0xff6a4a); Audio.gunshot(o, 'vector', false, true);
    if (!hit) { FX.impact(ex, ey, ez, 'spark'); return; }
    if (real) applyDamage(tg, HK.tDmg, 'body', null, 'turret', ex, ey, ez);
  }
  // 총알 · 폭발이 포탑에 (쏜 기기에서) — 같이 하기는 방장에게
  function hit(i, dmg, by) {
    const t = turs[i]; if (!t || !turOn(t)) return;
    if (by && by.isPlayer) { HUD.hitmarker(false, false); Audio.hitmarker(); }
    if (G.net && !Net.isHost()) { Net.ev({ k: 'sky', s: 'th', i, d: Math.round(dmg), by: by ? by.id : -1 }, Net.state.cfg.host); return; }
    dmgTur(t, dmg, by);
  }
  function dmgTur(t, dmg, by) {
    if (!turOn(t)) return;
    t.hp -= dmg; if (t.hp > 0) return;
    t.hp = 0; boomTur(t); if (G.net) sendState();
  }
  function boomTur(t) {
    FX.explosion(t.x, t.y - 0.2, t.z, 0.28); Audio.explosion({ x: t.x, y: t.y, z: t.z }, 0.55);
    const p = G.player; if (p && where(p) === 'top') HUD.toast('보안 포탑 파괴!', 'ok');
  }
  function ray(ox, oy, oz, dx, dy, dz, maxD) {
    if (!hack) return null; let best = null;
    for (const t of turs) {
      if (!turOn(t)) continue;
      const lx = t.x - ox, ly = t.y - oy, lz = t.z - oz, tc = lx * dx + ly * dy + lz * dz; if (tc < 0 || tc > maxD + 0.4) continue;
      const d2 = lx * lx + ly * ly + lz * lz - tc * tc, r2 = 0.38 * 0.38; if (d2 > r2) continue;
      const th = tc - Math.sqrt(r2 - d2); if (th <= maxD && (!best || th < best.t)) best = { t: th, i: t.i };
    }
    return best;
  }
  function blast(x, y, z, R, dmg, by) { if (!hack) return; for (const t of turs) { if (!turOn(t)) continue; const d = Math.hypot(t.x - x, t.y - y, t.z - z); if (d < R) hit(t.i, dmg * (1 - d / R), by); } }
  // 보급 단말기 화면 (잠김 · 해킹 % · 열림)
  function supScreen() {
    const L = lootUsed ? 0 : lockLeft(), k = lootUsed ? 'used' : hack ? 'h' + pct() + hack.st : L > 0 ? 'lock' : 'ready';
    if (k === scrKey || !vis) return; scrKey = k;
    const sub = lootUsed ? null : hack ? { t: hack.st === 'run' ? `해킹 중 ${pct()}%` : hack.st === 'contest' ? `교전 중 ${pct()}%` : `멈춤 ${pct()}%`, c: '#ff7a5a', p: hack.p / HK.need } : L > 0 ? { t: '보안 잠김', c: '#ff9a6a' } : { t: '보안 해제 가능', c: '#ffd36a' };
    vis.sup.material.map.dispose(); vis.sup.material.map = scrTex('loot', lootUsed, sub); vis.sup.material.needsUpdate = true;
  }
  // 화면 위 진행 막대 (우리 팀이 해킹 중이거나 관제실 안에 있을 때)
  function hud() {
    const p = G.player, show = !!(hack && p && (p.team === hack.team || (p.alive && where(p) === 'top')));
    if (!bar) { if (!show) return; bar = document.createElement('div'); bar.className = 'sky-hack'; bar.innerHTML = '<b></b><i><s></s></i><em></em>'; (document.getElementById('hud') || document.body).appendChild(bar); }
    bar.hidden = !show; if (!show) return;
    const mine = p.team === hack.team, st = hack.st;
    bar.className = 'sky-hack ' + (mine ? st : 'foe');
    bar.children[0].textContent = mine ? `칼덴 타워 보안 해제 ${pct()}%${hack.stage >= 2 ? ' · 2단계' : ''}` : `다른 팀이 해킹 중 ${pct()}%`;
    bar.children[1].firstChild.style.width = (hack.p / HK.need * 100).toFixed(1) + '%';
    bar.children[2].textContent = !mine ? (st === 'pause' ? '단말기에서 해킹을 이어받을 수 있습니다' : '관제실에서 몰아내면 멈춥니다') : st === 'run' ? '관제실을 지키세요 — 천장 포탑을 부수세요' : st === 'contest' ? '적이 관제실에 있습니다 — 진행 멈춤' : `관제실이 비었습니다 — ${Math.max(0, Math.ceil(HK.away - hack.away))}초 뒤 실패`;
  }

  function onNet(e, from) {
    const c = charById(e.by);
    if (e.s === 'req') { if (Net.isHost()) approve(c, e.w, from); }
    else if (e.s === 'go') go(e);
    else if (e.s === 'hs') { if (!Net.isHost()) netState(e); }
    else if (e.s === 'hf') { if (!Net.isHost()) failFx(e.t); }
    else if (e.s === 'th') { if (Net.isHost() && turs[e.i]) dmgTur(turs[e.i], e.d, charById(e.by)); }
    else if (e.s === 'tb') { const t = turs[e.i]; if (t && !Net.isHost()) { t.tg = charById(e.v); t.q = HK.burst; t.qt = 0; } }
    else if (e.s === 'no') { if (c && c.isPlayer) HUD.toast(e.w === 'loot' ? '보급 단말기는 이미 다른 사람이 썼습니다' : '소환 단말기는 이미 썼습니다', 'warn'); }
  }

  // ---------- 지도 ----------
  function drawMap(ctx, toPx, opts) {
    const s = S(); if (!on()) return;
    const [x, y] = toPx(s.x, s.z), r = opts.labels ? 7 : 5.5;
    if (hack) {   // 해킹 중: 모두의 지도에 붉은 경보 원
      const k = (G.time * 1.2) % 1; ctx.strokeStyle = `rgba(255,70,50,${(1 - k) * 0.9})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, r * (2 + k * 4.5), 0, TAU); ctx.stroke();
      ctx.fillStyle = 'rgba(255,60,40,0.22)'; ctx.beginPath(); ctx.arc(x, y, r * 1.7, 0, TAU); ctx.fill();
      if (opts.labels) { ctx.font = '700 11px "IBM Plex Sans KR", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.75)'; const tx = `⚠ 해킹 ${pct()}%`; ctx.strokeText(tx, x, y + r * 1.4 + 13); ctx.fillStyle = '#ff8a70'; ctx.fillText(tx, x, y + r * 1.4 + 13); ctx.textBaseline = 'alphabetic'; }
    }
    ctx.fillStyle = lootUsed ? '#7d868f' : '#e9b949'; ctx.strokeStyle = '#141414'; ctx.lineWidth = 1.5;
    ctx.fillRect(x - r * 0.55, y - r * 1.3, r * 1.1, r * 2.3); ctx.strokeRect(x - r * 0.55, y - r * 1.3, r * 1.1, r * 2.3);
    ctx.fillStyle = '#141414'; for (let i = 0; i < 3; i++) ctx.fillRect(x - r * 0.3, y - r * 0.95 + i * r * 0.65, r * 0.6, r * 0.22);
    if (opts.labels) { ctx.font = '600 11px "IBM Plex Sans KR", sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe3a0'; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 3; ctx.textBaseline = 'top'; ctx.strokeText('칼덴 타워', x, y + r * 1.4); ctx.fillText('칼덴 타워', x, y + r * 1.4); ctx.textBaseline = 'alphabetic'; }   // 아래쪽 (도시 이름과 겹치지 않게)
  }

  // ---------- 봇 (07_bot.js) ----------
  //  towerThink: 이번 판단을 타워 일로 쓸지 · botStep: SKY 상태 이동 (wish 방향 · 속도) — b.sky = { goal: 'call'|'loot'|'down', t0 }
  const want = new Map(), raid = new Map();   // 봇마다 보급을 노릴 성향 (한 경기 동안 같음) · 이번 해킹을 빼앗으러 갈지
  //  b.sky.goal (v37.92): 'hack' 해킹 시작하러 · 'hold' 우리 팀 해킹 지키기 · 'raid' 다른 팀 해킹 빼앗기 · 'grab' 상자 줍기 · 'call' · 'down'
  const HG = (g) => g === 'hack' || g === 'hold' || g === 'raid';
  function towerThink(b, threatD) {
    const c = b.c; if (!on() || c.veh || c.mode !== 'ground') return false;
    const wh = where(c);
    if (wh === 'top' || wh === 'roof') {   // 관제실 · 옥상에 있으면: 할 일을 하고 엘리베이터로 내려온다 (적이 보이면 싸우는 건 위 판단이 먼저)
      if (!b.sky) b.sky = { goal: hack && wh === 'top' && !lootUsed ? (hack.team === c.team ? 'hold' : 'raid') : 'down', t0: G.time };
      if (!b.sky.tt) b.sky.tt = G.time;   // 관제실에 올라온 시각 (막힘 방지 기준)
      const g = b.sky.goal;
      if (HG(g) && lootUsed) b.sky.goal = 'grab';
      else if (g === 'hack' && hack && hack.team === c.team) b.sky.goal = 'hold';
      else if (g === 'hack' && !hackable(c)) b.sky.goal = hack ? 'raid' : lockLeft() > 0 ? 'down' : 'hack';
      else if (g === 'raid' && hackable(c)) b.sky.goal = 'hack';   // 주인이 비운 해킹: 이어받기
      else if ((g === 'hold' && (!hack || hack.team !== c.team)) || (g === 'raid' && !hack)) b.sky.goal = 'down';
      if (b.sky.goal === 'call' && !usable(c, { what: 'call' })) b.sky.goal = 'down';
      if (b.sky.goal === 'down' && grabItem(b)) b.sky.goal = 'grab';
      if (G.time - b.sky.tt > (hack ? 170 : 70)) { const s = S(); warp(c, s.cabL.x, s.lobbyY, s.cabL.z); b.sky = null; return false; }   // 막힘 방지 (70초)
      b.setState('SKY'); return true;
    }
    if (b.sky && b.sky.goal === 'down') b.sky = null;   // 관제실을 벗어났으면 내려가기 일은 끝
    // 하던 일이 아직 유효하면 계속 (교전으로 끊겼어도 다시) — 소환: 우리 팀이 아직 안 썼고 탈락한 팀원이 있음 · 보급: 아직 아무도 안 씀
    if (b.sky && b.sky.goal !== 'down') {
      const g = b.sky.goal, ok = g === 'call' ? callable(c) && callList(c).dead.length > 0 : g === 'hack' ? hackable(c) || !!(hack && hack.team === c.team) : g === 'hold' ? !!(hack && hack.team === c.team) : g === 'raid' ? !!(hack && hack.team !== c.team) : !lootUsed;
      if (ok) { if (b.state !== 'SKY') b.setState('SKY'); return true; }
      b.sky = null;
    }
    const s = S(), d = Math.hypot(s.x - c.pos.x, s.z - c.pos.z);
    // 우리 팀이 해킹 중: 가까운 팀원 봇은 관제실을 지키러 (교전 중이 아니면)
    if (hack && hack.team === c.team && d < 320 && c.hp > 35 && threatD > 25 && b.usableWeapons().length) { b.sky = { goal: 'hold', t0: G.time }; b.setState('SKY'); return true; }
    const calm = threatD > 40 && G.time - c.lastDamageT > 4; if (!calm) return false;
    const safe = !Zone.cur || Zone.inside(s.x, s.z, Zone.cur, -10);
    if (!safe) return false;
    // 팀원 살리기: 탈락한 팀원이 있고 우리 팀이 아직 소환하지 않았으면 (팀에서 한 봇만 — 사람이 있는 팀은 사람에게 맡김)
    if (G.teamSize > 1 && callable(c) && d < HALF * 1.5) {
      const T = team(c), L = callList(c), lead = T.members.find((m) => m.alive && !m.knocked && !m.isPlayer && !(m.net && !Net.mine(m)) && m.brain);
      if (L.dead.length && lead === c && !T.members.some((m) => m.alive && (m.isPlayer || m.human))) { b.sky = { goal: 'call', t0: G.time }; b.setState('SKY'); return true; }
    }
    // 다른 팀이 해킹 중: 가까운 봇은 절반쯤 빼앗으러 (경보를 듣고)
    if (hack && hack.team !== c.team && d < 300 && c.hp > 60 && b.usableWeapons().length) {
      if (!raid.has(c.id)) raid.set(c.id, Math.random() < 0.55 - d / 1200);
      if (raid.get(c.id)) { b.sky = { goal: 'raid', t0: G.time }; b.setState('SKY'); return true; }
    }
    // 보급: 잠김이 풀렸고 아직 아무도 안 열었으면 — 체력 · 총이 넉넉한 봇 몇만 해킹하러 (대략 넷 중 하나)
    if (hackable(c) && !hack && d < 320) {
      if (!want.has(c.id)) want.set(c.id, Math.random() < 0.32);
      if (want.get(c.id) && c.hp > 75 && b.usableWeapons().length) { b.sky = { goal: 'hack', t0: G.time }; b.setState('SKY'); return true; }
    }
    return false;
  }
  // 관제실 보급 상자에서 아직 원하는 물건
  function grabItem(b) {
    const s = S(); let best = null, bs = 0;
    for (const it of GROUND) { if (!it.alive || !it.bx || it.bx[0] !== 'k' || Math.hypot(it.x - s.crate.x, it.z - s.crate.z) > 1.5) continue; const v = b.desire(it); if (v > bs) { bs = v; best = it; } }
    return best;
  }
  // SKY 상태 한 프레임: [wish, speed] 또는 null
  function botStep(b, dt) {
    const c = b.c, s = S(); c.combatFacing = false; if (!s || !b.sky) { b.setState('EXPLORE'); return null; }
    if (c.recall && c.recall.sky) { b.faceToward(c.recall.sp.f.x, c.recall.sp.y + 1.3, c.recall.sp.f.z, dt, 4); return null; }
    const wh = where(c), g = b.sky.goal, direct = (x, z) => { const dx = x - c.pos.x, dz = z - c.pos.z, L = Math.hypot(dx, dz) || 1; return [dx / L, dz / L, L]; };
    const tryUse = (what) => { const sp = spots().find((q) => q.what === what); if (Math.hypot(sp.x - c.pos.x, sp.z - c.pos.z) < 0.7 && Math.abs(sp.y - c.pos.y) < 1.2) { if (!start(c, sp)) { b.sky.goal = 'down'; } return true; } return false; };
    if (wh === 'top' || wh === 'roof') {
      if (wh === 'roof' && !b.sky.rf) { const q = direct(s.roof.x, s.roof.z); if (q[2] < 0.6) b.sky.rf = 1; else return [q[0], q[1], 3.0]; }   // 옥상: 구멍 너머(계단 꼭대기 앞)로 돌아간 뒤
      if (wh === 'roof' || c.pos.y > s.topY + 1.2) { const q = direct(s.ramp.x, s.ramp.z); return [q[0], q[1], 2.6]; }   // 계단으로 내려옴
      if (g === 'grab') {
        const it = grabItem(b); if (!it) { b.sky.goal = 'down'; return null; }
        const q = direct(it.x, it.z); if (q[2] < 1.1) { pickupItem(c, it, G.scene, {}); if (!c.weapon && b.usableWeapons().length) b.chooseWeapon(); return null; }
        return [q[0], q[1], 2.4];
      }
      if (g === 'hold' || g === 'raid') {   // 관제실 지키기 · 빼앗기: 포탑이 보이면 쏘고, 아니면 관제실 안 자리를 옮겨 다닌다 (사람이 보이면 위 판단이 교전으로)
        if (c.pos.y > s.topY + 1.2) { const q = direct(s.mid.x, s.mid.z); return [q[0], q[1], 2.6]; }
        if (shootTur(b, dt)) return null;
        if (!b.sky.sp || G.time > b.sky.spT) { b.sky.sp = s.spots[Math.floor(Math.random() * s.spots.length)]; b.sky.spT = G.time + rnd(4, 8); }
        const q = direct(b.sky.sp.x, b.sky.sp.z); return q[2] < 0.6 ? null : [q[0], q[1], 2.4];
      }
      if (g === 'hack' && shootTur(b, dt)) return null;
      const what = g === 'hack' ? 'loot' : g === 'call' ? 'call' : 'down', sp = spots().find((q) => q.what === what);
      if (tryUse(what)) return null;
      const q = direct(sp.x, sp.z); return [q[0], q[1], q[2] > 2 ? 3.2 : 1.8];
    }
    if (g === 'down') { b.sky = null; b.setState('EXPLORE'); return null; }
    // 땅 · 로비: 엘리베이터 문 앞으로 (로비 안은 바로 · 밖은 경로)
    if (wh === 'lobby') { if (tryUse('up')) return null; const q = direct(s.cabL.x, s.cabL.z); return [q[0], q[1], q[2] > 2 ? 3.4 : 1.6]; }
    b.moveGoal(s.cabL.x, s.cabL.z, 'sky'); let w = b.steer();
    const q = direct(s.door.x, s.door.z);
    if (q[2] < 6 && (!w || (!w[0] && !w[1])) && !b.wantPath) w = [q[0], q[1]];
    // 12초 동안 2m도 못 다가가면 포기
    const rem = b.pathRemain(s.cabL.x, s.cabL.z);
    if (!b.sky.best || rem < b.sky.best - 2) { b.sky.best = rem; b.sky.bt = G.time; } else if (G.time - b.sky.bt > 12) { b.sky = null; b.setState('EXPLORE'); return null; }
    c.sprint = q[2] > 12; return w ? [w[0], w[1], q[2] > 12 ? 6.2 : 4.2] : null;
  }

  // 봇이 보이는 보안 포탑을 쏜다 (멈춰 서서) — 쏘면 true
  function shootTur(b, dt) {
    const c = b.c; if (!hack || c.heal || c.recall) return false;
    c.eye(_e); let best = null, bd = 18;
    for (const t of turs) { if (!turOn(t)) continue; const d = Math.hypot(t.x - _e.x, t.y - _e.y, t.z - _e.z); if (d < bd && losClear(_e.x, _e.y, _e.z, t.x, t.y - 0.25, t.z)) { bd = d; best = t; } }
    if (!best) return false;
    const wd = c.weapon && ITEMS[c.weapon.id];
    if (!wd || !(wd.dmg > 0) || wd.rocket || wd.cls === 'RL' || wd.cls === 'MELEE') { if (b.usableWeapons().length) b.chooseWeapon(); return !!wd; }
    const yaw = Math.atan2(best.x - _e.x, best.z - _e.z), pitch = Math.atan2(best.y - _e.y, Math.hypot(best.x - _e.x, best.z - _e.z)), turn = Math.min(1, dt * 7);
    c.yaw += angleDiff(c.yaw, yaw) * turn; c.pitch = lerp(c.pitch, pitch, turn); c.aiming = true; c.combatFacing = true;   // 둘러보기(scan)가 고개를 돌리지 않게
    if (Math.abs(angleDiff(c.yaw, yaw)) > 0.12 || c.fireCd > 0 || c.reloadT > 0 || c.equipT > 0 || c.rl) return true;
    if (c.weapon.mag <= 0) { startReload(c); return true; }
    const e = 0.025; _d.set(Math.sin(c.yaw + rnd(-e, e)) * Math.cos(c.pitch), Math.sin(c.pitch + rnd(-e, e)), Math.cos(c.yaw + rnd(-e, e)) * Math.cos(c.pitch));
    if (fireWeapon(c, _e, _d)) c.lastShotT = G.time;
    return true;
  }

  // ---------- 이어하기 (10_resume.js) ----------
  const snap = () => ({ l: lootUsed ? 1 : 0, c: [...called], q: seq, h: hack ? { t: hack.team, p: Math.round(hack.p), g: hack.stage, by: hack.by } : null });
  function restore(o) {
    if (!o) return; lootUsed = !!o.l; called = new Set(o.c || []); seq = o.q || 0;
    if (o.h && !lootUsed) { hack = { team: o.h.t, p: o.h.p, st: 'pause', away: 0, stage: o.h.g, by: o.h.by }; for (const t of turs) t.hp = HK.tHp; }   // 이어하기: 멈춘 채로 (팀이 관제실에 있으면 바로 이어짐)
    const s = S(), p = G.player; if (!vis || !s) return;
    if (lootUsed) { vis.sup.material.map.dispose(); vis.sup.material.map = scrTex('loot', true); const m = Models.crate(); m.position.set(s.crate.x, s.topY, s.crate.z); m.rotation.y = Math.atan2(s.in.x, s.in.z); scene.add(m); vis.crate = m; for (const b of Crates.map.values()) if (b.key[0] === 'k') b.name = '타워 보급 상자'; }
    if (p && called.has(p.team)) { vis.call.material.map.dispose(); vis.call.material.map = scrTex('call', true); }
  }

  return { init, dispose, update, where, promptFor, start, cancel, updateUse, onNet, drawMap, towerThink, botStep, snap, restore, on, ray, hit, blast, lockLeft,
    get lootUsed() { return lootUsed; }, get hack() { return hack; }, get turs() { return turs; } };
})();
