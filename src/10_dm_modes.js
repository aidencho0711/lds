// ============================================================
// 10_dm_modes.js — v35 새 모드 두 가지 (10_dm.js 데스매치 틀 위에 규칙만 얹음: 팀 · 점수 · 부활 · 결과 화면은 그대로)
//  · 난투전(brawl): 총 없음. 부활할 때마다 무작위 근접 무기(식칼·마체테·프라이팬·쇠지렛대) + 투척 무기 2개
//    투척 무기는 9초마다 하나씩 채워짐(최대 3개 · 세열·충격·화염병이 많고 섬광·연막은 가끔) · 방어구 없음 · 35킬 먼저(v37 — 예전 30) · 최대 8분
//    봇: 적이 보이면 곧장 달려들어 휘두르고, 5~24m 면 거리에 맞는 투척 무기를 던진다 (기본 판단은 맨손이면 싸움을 피함 → 여기서 대신 판단)
//  · 차량 난투(derby): 크래시 볼(02_world_arena.js bowl)에서 모두 차를 타고 시작 — 차가 곧 목숨
//    내릴 수 없음(G.dm.vehLock · 08_vehicle.js exit) · 탄 사람은 다치지 않고 차가 대신 맞음(06_combat.js applyDamage) — 차가 터지면 탈락
//    들이받힌 차를 부순 사람 = 마지막으로 들이받은 다른 팀 운전자 (08_vehicle.js vehVeh → lastHitBy) · 담·장애물에 박힌 피해는 35%만(G.dm.wallK)
//    부활하면 새 차(세단·픽업·UAZ 중 무작위) · 2.5초 보호(v.prot) · 차 지붕에 팀 색 표시등 · 터진 차는 7초 뒤 치움
//    수리 렌치 4곳: 차로 지나가면 내구도 +40% (불붙은 차도 살아남) · 20초 뒤 다시 생김 · 15킬 먼저 · 최대 8분
//    봇: 길찾기 없이 직접 운전 — 가까우면서 앞에 있는 적 차를 골라 앞날 자리(속도 × 앞섬)를 겨눠 돌진, 크게 돌 땐 핸드브레이크,
//    담이 적보다 가까우면 피해 감, 멈춰 끼면 후진, 뒤집히면 세움, 내구도가 낮으면 렌치부터
//    v36 같이 하기 · 온라인 매칭: 차 번호 = 캐릭터 번호(Net.vehSlot) · 차 종류 = (시드, 캐릭터, 목숨)으로 정해져 모든 기기가 같은 차를 따로 만든다
//    (다른 기기 캐릭터의 상태에 새 목숨이 보이면 netCar 가 만듦 — 다시 들어와도 그대로) · 차를 움직이는 기기가 그 차의 피해를 판정(들이받기 · 담)
//    수리 렌치를 쓰면 'dmx' 사건으로 모두에게 알림 · 빈 차 · 담 밖 차 정리는 그 차를 움직이는 기기만
//  DMX.get(type) → 모드 객체 { setup(S), spawn(c, sp, first), update(dt), dispose(), tip, startMsg, respawnMsg }
// ============================================================
const DMX = (() => {
  const own = (c) => !c.net || c.net.mine;
  const chOf = (id) => CHARS.find((c) => c.id === id) || null;
  const sum = (inv) => THROWS.reduce((n, id) => n + (inv.items[id] || 0), 0);
  const wpick = (tab) => { let t = 0; for (const [, w] of tab) t += w; let r = Math.random() * t; for (const [k, w] of tab) { r -= w; if (r <= 0) return k; } return tab[0][0]; };

  // ================= 난투전 =================
  const MELEES = ['knife', 'machete', 'pan', 'crowbar'];
  const NADES = [['frag', 3], ['impact', 3], ['molotov', 2.5], ['flash', 1.2], ['smoke', 0.8]];
  const BR = { cap: 3, every: 9, start: 2 };
  function addNade(c, quiet) {
    const id = wpick(NADES); c.inv.items[id] = (c.inv.items[id] || 0) + 1;
    if (c.isPlayer && !quiet) { HUD.toast(`투척 무기 +1 — ${ITEMS[id].name}`, 'ok'); if (HUD.refreshInventory) HUD.refreshInventory(); }
    return id;
  }
  // 봇이 던질 것: 거리에 맞는 것 중 무작위 (연막은 던지지 않음)
  function botNade(c, d) {
    const inv = c.inv, ok = [];
    if (inv.count('frag') && d > 9 && d < 24) ok.push('frag', 'frag');
    if (inv.count('impact') && d > 6 && d < 20) ok.push('impact', 'impact');
    if (inv.count('molotov') && d > 6 && d < 18) ok.push('molotov');
    if (inv.count('flash') && d > 5 && d < 15) ok.push('flash');
    return ok.length ? pick(ok) : null;
  }
  const THROW_P = { easy: 0.07, normal: 0.16, hard: 0.24, extreme: 0.32 };   // 판단(약 0.25초)마다 던질 확률
  const brawlBot = {
    // true = 이번 판단은 여기서 끝 (기본 판단 건너뜀)
    think(b) {
      const c = b.c; if (c.veh) return false;
      b.perceive();
      const tgt = b.pickTarget(), tr = tgt ? b.aware.get(tgt) : null; b.target = tgt;
      // v37 강화 아이템: 가까이 싸울 적이 없으면 주우러 감 (다쳤으면 회복부터) — LOOT 상태로 걸어가고, 닿으면 brawl.update 가 줍는다
      const pu = puFor(c, tr && tr.visible ? tr.dist : 99);
      if (pu) { if (b.lootTarget !== pu.o) { b.lootTarget = pu.o; b.setState('LOOT'); } return true; }
      if (b.state === 'LOOT' && b.lootTarget && b.lootTarget.pu) { b.lootTarget = null; b.setState('EXPLORE'); }
      if (!tgt || !tr) return false;
      if (tr.visible) {
        if (b.state !== 'COMBAT' && G.time - tr.first < tr.react * 0.6) { b.setState('DETECT'); return true; }
        if (b.grenadeCd <= 0 && !c.nadeQ && Math.random() < (THROW_P[b.d.key] || 0.12)) { const nt = botNade(c, tr.dist); if (nt) { b.throwAt(tr, nt); b.grenadeCd = rnd(4, 7); } }
        // v37 돌진: 3.5~9m 앞의 적에게 뛰어들어 바로 벰 (난이도가 높을수록 자주)
        if (tr.dist > 3.5 && tr.dist < 9 && G.time >= (c.dashReady || 0) && Math.random() < (DASH_P[b.d.key] || 0.2)) dash(c, tr.x - c.pos.x, tr.z - c.pos.z);
        if (b.state !== 'COMBAT') b.setState('COMBAT');
        return true;
      }
      if (G.time - tr.last < 3.5) { if (b.state !== 'COMBAT') b.setState('COMBAT'); return true; }   // 방금 놓친 적: 마지막 본 자리로 쫓아감 (COMBAT 이 처리)
      return false;
    },
  };
  // ---- v37 난투전 새 기능 ----
  //  · 돌진(PC R · 휴대폰 돌진 버튼): 0.26초 동안 12m/s 로 뛰어듦 · 1초 안에 휘두르면 ×1.35 (돌진 베기 ×1.2) · 7초마다
  //    움직임은 그 캐릭터를 움직이는 기기의 stepPhysics(04_character.js c.dashT) — 위치는 상태로 전해짐 · 먼지 효과만 'dmx' {ds}
  //  · 광폭화: 근접 피해 ×1.3 · 이동 ×1.15 · 몸 둘레 붉은 기운 — 강화 아이템 또는 한 목숨 3킬마다(5초) · 'dmx' {bz:[id, 초]} 로 모두에게 (기운 보이기)
  //  · 강화 아이템 3곳(경기장 가운데 줄): 광폭화 → 투척 보급(+2, 최대 5) → 회복(체력 가득) 차례로 바뀜 · 주우면 20초 뒤 다음 것
  //    줍는 건 캐릭터를 움직이는 기기가 정하고 'dmx' {pu:[자리, 캐릭터, 몇 번째]} — 모든 기기가 같은 차례를 셈
  const DASH = { v: 12, dur: 0.26, cd: 7, win: 1.0, k: 1.2 };
  const DASH_P = { easy: 0.03, normal: 0.08, hard: 0.14, extreme: 0.2 };
  const BZ = { k: 1.3, spd: 1.15, pick: 7, streak: 5, every: 3 };
  const PU = { r: 2.3, back: 20, kinds: ['bz', 'nd', 'hp'], col: { bz: 0xff4436, nd: 0x8cff5a, hp: 0x52d8ff }, name: { bz: '광폭화', nd: '투척 보급', hp: '회복' } };
  let BW = null;   // 이 경기 상태: 강화 아이템 자리 · 붉은 기운 · 돌진 버튼
  function dash(c, dx, dz) {
    const L = Math.hypot(dx, dz); if (L < 0.01 || !c.alive || c.veh || c.knocked || c.mode !== 'ground') return false;
    if (G.time < (c.dashReady || 0)) return false;
    c.dashReady = G.time + DASH.cd; c.dashT = G.time + DASH.dur; c.dashT0 = G.time; c.dashX = dx / L; c.dashZ = dz / L;
    if (c.stance !== 'stand') c.stance = 'stand';
    c.yaw = Math.atan2(c.dashX, c.dashZ);
    dashFx(c); if (G.net) Net.ev({ k: 'dmx', ds: c.id });
    if (c.isPlayer) { Audio.melee('swing', c.inv.melee || 'knife', c.pos, true); G.shake = Math.max(G.shake || 0, 0.12); }
    return true;
  }
  function dashFx(c) { for (let i = 0; i < 3; i++) FX.puff(c.pos.x - (c.dashX || 0) * i * 0.6, c.pos.y + 0.25, c.pos.z - (c.dashZ || 0) * i * 0.6, 0xc9bfae, 0.7, 0.35, 1.2, 0.5); }
  // 근접 피해 배수 (06_combat.js meleeHit — 휘두른 기기에서): 광폭화 · 돌진 베기
  function meleeK(c) { let k = 1; if (c.bzT > G.time) k *= BZ.k; if (c.dashT0 && G.time - c.dashT0 < DASH.win) { k *= DASH.k; c.dashT0 = 0; if (c.isPlayer) HUD.toast('돌진 베기!', 'ok'); } return k; }
  function berserk(c, dur, send) {
    if (!c || !c.alive) return;
    c.bzT = Math.max(c.bzT || 0, G.time + dur);
    FX.puff(c.pos.x, c.pos.y + 1, c.pos.z, PU.col.bz, 1.6, 0.5, 2, 0.8);
    if (send && G.net) Net.ev({ k: 'dmx', bz: [c.id, dur] });
    if (c.isPlayer) { HUD.toast(`광폭화! ${dur}초 동안 근접 피해 ×${BZ.k} · 더 빠르게`, 'ok'); Audio.ui(); G.shake = Math.max(G.shake || 0, 0.2); }
  }
  // 붉은 기운: 발밑 고리 + 몸 둘레 불티 (모든 기기)
  function auraMesh() {
    const g = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.78, 28), new THREE.MeshBasicMaterial({ color: PU.col.bz, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    g.rotation.x = -Math.PI / 2; g.renderOrder = 3; return g;
  }
  // 강화 아이템 모양: 바닥 빛 고리 + 종류별 떠 있는 표시 (광폭화 붉은 마름모 · 투척 보급 초록 수류탄 · 회복 하늘색 십자)
  function puMesh() {
    const g = new THREE.Group(), add = (geo, col, y, op) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: op < 1, opacity: op })); m.position.y = y; return m; };
    const ring = add(new THREE.RingGeometry(0.9, 1.25, 32), 0xffffff, 0.05, 0.5); ring.rotation.x = -Math.PI / 2; ring.material.depthWrite = false; ring.material.side = THREE.DoubleSide; g.add(ring);
    const I = {};
    I.bz = new THREE.Group(); I.bz.add(add(new THREE.OctahedronGeometry(0.42, 0), PU.col.bz, 0, 1)); I.bz.add(add(new THREE.OctahedronGeometry(0.58, 0), 0xffb0a0, 0, 0.25));
    I.nd = new THREE.Group(); I.nd.add(add(new THREE.SphereGeometry(0.3, 12, 9), 0x3f5a2c, 0, 1)); I.nd.add(add(new THREE.CylinderGeometry(0.09, 0.11, 0.18, 8), 0x9aa0a6, 0.33, 1)); I.nd.add(add(new THREE.TorusGeometry(0.34, 0.035, 6, 20), PU.col.nd, 0, 1));
    I.hp = new THREE.Group(); I.hp.add(add(new THREE.BoxGeometry(0.62, 0.2, 0.2), 0xffffff, 0, 1)); I.hp.add(add(new THREE.BoxGeometry(0.2, 0.62, 0.2), 0xffffff, 0, 1)); I.hp.add(add(new THREE.BoxGeometry(0.7, 0.7, 0.12), PU.col.hp, 0, 0.35));
    for (const k in I) { I[k].position.y = 1.1; g.add(I[k]); }
    g.userData = { ring, I }; return g;
  }
  // 자리: 경기장 가운데(0,0) · 옆 18m 근처 — 벽 · 상자에서 1.3m 넘게 떨어진 곳을 가까이부터 찾음 (월드가 같으니 모든 기기에서 같은 자리)
  function freeAt(x, z) {
    const W0 = W.arena ? W.arena.G0 : heightAt(x, z), lst = queryBoxes(x - 1.3, z - 1.3, x + 1.3, z + 1.3, []);
    for (const b of lst) if (b.y1 > W0 + 0.25 && b.y0 < W0 + 2.2 && x + 1.3 > b.x0 && x - 1.3 < b.x1 && z + 1.3 > b.z0 && z - 1.3 < b.z1) return false;   // queryBoxes 는 격자 칸 단위라 실제로 겹치는지 다시 봄
    return Math.abs(heightAt(x, z) - W0) < 0.6;
  }
  // 가운데 띠(|z| ≤ 14 · |x| ≤ 30)를 1.5m 간격으로 훑어 빈 곳 목록 (z ≥ 0 반쪽만 — 나머지 반쪽은 맞은편 짝)
  function puFree() { const out = []; for (let z = 0; z <= 14; z += 1.5) for (let x = -30; x <= 30; x += 1.5) if (freeAt(x, z)) out.push([x, z]); return out; }
  function puInit() {
    BW.pu = [];
    // 경기장은 반쪽을 180° 돌려 붙인 모양 → 고른 자리와 그 맞은편((x,z)→(-x,-z))을 짝으로 두어 두 팀에 똑같이
    //  가운데 짝: 가운데(0,0)에 가장 가까운 빈 곳 · 옆 짝: 가운데 짝에서 8m 넘게 떨어진 곳 중 x 가 ±18 · z 가 0 에 가까운 곳
    const F = puFree(), L = []; let c = null, sd = null, bc = 1e9, bs = 1e9;
    for (const q of F) { const d = Math.hypot(q[0], q[1]); if (d < bc) { bc = d; c = q; } }
    if (c) for (const q of F) { if (Math.hypot(q[0] - c[0], q[1] - c[1]) < 8 || Math.hypot(q[0] + c[0], q[1] + c[1]) < 8) continue; const k = Math.abs(Math.abs(q[0]) - 18) + q[1] * 0.8; if (k < bs) { bs = k; sd = q; } }
    if (c) { L.push(c); if (Math.hypot(c[0], c[1]) > 0.5) L.push([-c[0], -c[1]]); }
    if (sd) { L.push(sd); L.push([-sd[0], -sd[1]]); }
    for (const q of L) {
      if (BW.pu.some((o) => Math.hypot(o.x - q[0], o.z - q[1]) < 5)) continue;
      const y = heightAt(q[0], q[1]), g = puMesh(); g.position.set(q[0], y, q[1]); G.scene.add(g);
      const p = { i: BW.pu.length, x: q[0], y, z: q[1], g, n: 0, readyT: 0 };
      p.o = { pu: true, x: p.x, y: p.y, z: p.z, get alive() { return G.time >= p.readyT; } };   // 봇 LOOT 목표 (07_bot.js — 닿기 전에 줍게 PU.r > 1.9)
      BW.pu.push(p);
    }
  }
  const puKind = (p) => PU.kinds[(p.i + p.n) % 3];
  // 봇이 주우러 갈 것: 회복은 체력 60 아래일 때만 · 가까운 적(10m 안)이 보이면 싸움이 먼저
  function puFor(c, enemyD) {
    if (!BW || !BW.pu || enemyD < 10) return null;
    let best = null, bd = 1e9;
    for (const p of BW.pu) {
      if (G.time < p.readyT) continue;
      const k = puKind(p); if (k === 'hp' && c.hp > 60) continue; if (k === 'nd' && sum(c.inv) >= 3) continue;
      const d = Math.hypot(p.x - c.pos.x, p.z - c.pos.z), lim = k === 'hp' ? 30 : 20; if (d < lim && d < bd) { bd = d; best = p; }
    }
    return best;
  }
  function takePu(p, c, n, send) {
    if (n !== undefined && n < p.n) return;   // 이미 센 것 (늦게 온 알림)
    const k = puKind(p); p.n = (n !== undefined ? n : p.n) + 1; p.readyT = G.time + PU.back;
    FX.puff(p.x, p.y + 1, p.z, PU.col[k], 1.4, 0.45, 2.2, 0.7);
    if (send && G.net) Net.ev({ k: 'dmx', pu: [p.i, c.id, p.n - 1] });
    if (k === 'bz') { c.bzT = Math.max(c.bzT || 0, G.time + BZ.pick); if (c.isPlayer) berserk(c, BZ.pick, false); }
    if (!own(c)) return;
    if (k === 'nd') { for (let i = 0; i < 2 && sum(c.inv) < 5; i++) addNade(c, true); if (c.isPlayer) { HUD.toast('투척 보급 — 투척 무기 +2', 'ok'); Audio.ui(); if (HUD.refreshInventory) HUD.refreshInventory(); } }
    if (k === 'hp') { c.hp = 100; if (c.isPlayer) { HUD.toast('회복 — 체력 가득', 'ok'); Audio.ui(); } }
  }
  // 돌진 버튼 (PC 는 R 안내 · 휴대폰은 눌러서) — 차량 난투의 능력 버튼 모양
  function dashHud(on) {
    if (!on) { if (BW && BW.btn) { BW.btn.remove(); BW.btn = null; } return; }
    const b = document.createElement('button'); b.type = 'button'; b.className = 'dx-ab bw' + (IS_TOUCH ? ' touch' : ''); b.innerHTML = '<i></i><b>돌진</b><span></span>';
    b.style.setProperty('--c', '#ffb14a');
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); playerDash(); });
    (document.getElementById('hud') || document.body).appendChild(b); BW.btn = b;
  }
  function playerDash() {
    const p = G.player; if (!p || !p.alive || G.state !== 'play') return;
    // 움직이는 쪽으로 (가만히 있으면 보는 쪽)
    let mx = Input.move.x, mz = Input.move.z;
    if (Input.keys.KeyW || Input.keys.ArrowUp) mz += 1; if (Input.keys.KeyS || Input.keys.ArrowDown) mz -= 1; if (Input.keys.KeyD || Input.keys.ArrowRight) mx += 1; if (Input.keys.KeyA || Input.keys.ArrowLeft) mx -= 1;
    const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), rx = -Math.cos(p.yaw), rz = Math.sin(p.yaw);
    let wx = fx * mz + rx * mx, wz = fz * mz + rz * mx; if (Math.hypot(wx, wz) < 0.1) { wx = fx; wz = fz; }
    dash(p, wx, wz);
  }
  const brawl = {
    tip: '난투전: 총이 없습니다! 근접 무기와 투척 무기로 싸웁니다. 돌진(R)으로 뛰어들고, 가운데 강화 아이템(광폭화 · 투척 보급 · 회복)을 차지하세요. 먼저 35킬 하는 팀이 이깁니다.',
    startMsg: `총 없음 — 근접 무기로 달려들고, 투척 무기(G) · 돌진(${IS_TOUCH ? '돌진 버튼' : 'R'})으로 몰아붙이세요`,
    respawnMsg: '부활 — 새 근접 무기 · 2초 동안 보호됩니다',
    setup(S) {
      S.brawl = true; S.bot = brawlBot; S.meleeK = meleeK;
      BW = { pu: [], aura: new Map(), r: false }; puInit(); dashHud(true);
    },
    spawn(c) {
      const inv = c.inv;
      inv.weapons = [null, null, null]; inv.items = {}; inv.gear = { helmet: null, vest: null, bag: null };
      let m = pick(MELEES); if (m === c.brawlM) m = pick(MELEES); c.brawlM = m;   // 직전과 같은 것은 덜 나오게
      inv.melee = m; inv.cur = -1; c.swing = null; if (c.ka) c.ka.held = false;
      c.rl = null; c.cycle = null; c.equipT = 0.35; c.fireCd = 0; c.bloom = 0; c.burstQ = 0; c.nadeQ = null;
      for (let i = 0; i < BR.start; i++) addNade(c, true);
      c.nadeT = G.time + BR.every;
      c.bzT = 0; c.dashT = 0; c.dashT0 = 0; c.dashReady = G.time + 1; c.bK0 = c.kills || 0; c.bStk = 0;   // v37 돌진 · 광폭화 · 연속 처치
      c.setVisibleGear();
      if (c.isPlayer) setTimeout(() => { if (G.dm && c.alive && c.inv.melee === m) Audio.melee('draw', m, null, true); }, 150);
      return `${ITEMS[m].name} + 투척 무기 ${BR.start}개`;
    },
    update(dt) {
      for (const c of CHARS) {
        if (!own(c) || !c.alive) continue;
        // v37 한 목숨 3킬마다 광폭화 6초
        const s = (c.kills || 0) - (c.bK0 || 0); if (s >= (c.bStk || 0) + BZ.every) { c.bStk = s; berserk(c, BZ.streak, true); if (c.isPlayer) HUD.toast(`${s}연속 처치 — 광폭화!`, 'ok'); }
        if (BW) for (const p of BW.pu) if (G.time >= p.readyT && Math.hypot(c.pos.x - p.x, c.pos.z - p.z) < PU.r && Math.abs(c.pos.y - p.y) < 1.8) takePu(p, c, undefined, true);
        if (sum(c.inv) >= BR.cap) { c.nadeT = G.time + BR.every; continue; }   // 가득 차 있으면 하나 쓴 뒤부터 다시 잼
        if (G.time >= (c.nadeT || 0)) { addNade(c); c.nadeT = G.time + BR.every; }
      }
      if (!BW) return;
      // 돌진 키 (R — 총이 없어 재장전 대신) · 버튼
      const r = !!Input.keys.KeyR; if (r && !BW.r) playerDash(); BW.r = r;
      const p = G.player;
      if (BW.btn) {
        const on = !!(p && p.alive && !p.veh); BW.btn.hidden = !on;
        if (on) { const left = Math.max(0, (p.dashReady || 0) - G.time); BW.btn.style.setProperty('--p', ((1 - left / DASH.cd) * 100).toFixed(1) + '%'); BW.btn.classList.toggle('ready', left <= 0); BW.btn.classList.toggle('on', p.bzT > G.time); BW.btn.querySelector('span').textContent = left > 0 ? left.toFixed(1) + '초' : IS_TOUCH ? '누르기' : 'R'; }
      }
      // 강화 아이템: 빙글빙글 · 지금 종류만 보임
      for (const q of BW.pu) {
        const on = G.time >= q.readyT, k = puKind(q), U = q.g.userData; q.g.visible = on; if (!on) continue;
        for (const n in U.I) U.I[n].visible = n === k;
        const I = U.I[k]; I.rotation.y += dt * 2; I.position.y = 1.1 + Math.sin(G.time * 2.4 + q.x) * 0.15;
        U.ring.material.color.setHex(PU.col[k]); U.ring.material.opacity = 0.35 + 0.2 * Math.sin(G.time * 4);
      }
      // 붉은 기운 (모든 캐릭터 — 다른 기기 캐릭터는 'dmx' {bz} 로 받은 시간)
      for (const c of CHARS) {
        let m = BW.aura.get(c); const on = c.alive && c.bzT > G.time && c.mode === 'ground';
        if (!on) { if (m) m.visible = false; continue; }
        if (!m) { m = auraMesh(); G.scene.add(m); BW.aura.set(c, m); }
        m.visible = true; m.position.set(c.pos.x, groundAt(c.pos.x, c.pos.z, c.pos.y + 0.5) + 0.06, c.pos.z);
        const s = 1 + 0.12 * Math.sin(G.time * 10 + c.id); m.scale.set(s, s, s); m.material.opacity = 0.45 + 0.2 * Math.sin(G.time * 7 + c.id);
        c.bzFx = (c.bzFx || 0) - dt; if (c.bzFx <= 0) { c.bzFx = 0.09; FX.puff(c.pos.x + rnd(-0.3, 0.3), c.pos.y + rnd(0.6, 1.5), c.pos.z + rnd(-0.3, 0.3), Math.random() < 0.5 ? 0xff4a2a : 0xffa13a, 0.22, 0.4, 1.4, 0.15); }
      }
    },
    dispose() {
      if (!BW) return;
      for (const p of BW.pu) { if (p.g.parent) p.g.parent.remove(p.g); p.g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
      for (const m of BW.aura.values()) { if (m.parent) m.parent.remove(m); m.geometry.dispose(); m.material.dispose(); }
      dashHud(false); BW = null;
    },
    onNet(e) {
      if (!BW) return;
      if (Number.isInteger(e.ds)) { const c = chOf(e.ds); if (c && !own(c)) { c.dashX = 0; c.dashZ = 0; dashFx(c); } }   // 다른 기기 캐릭터의 돌진 (먼지)
      if (Array.isArray(e.bz) && e.bz.length === 2 && Number.isFinite(e.bz[1])) { const c = chOf(e.bz[0]); if (c && !own(c)) berserk(c, clamp(e.bz[1], 0, 12), false); }
      if (Array.isArray(e.pu) && e.pu.length === 3 && e.pu.every(Number.isInteger)) { const p = BW.pu[e.pu[0]], c = chOf(e.pu[1]); if (p && c && !own(c)) takePu(p, c, e.pu[2], false); }
    },
    get pu() { return BW ? BW.pu : []; }, dash, meleeK,
  };

  // ================= 차량 난투 =================
  const TEAM_COL = [0x3d8bff, 0xff4a3d];
  const PICKS = [[-31, 0], [31, 0], [0, -21], [0, 21]];   // 수리 렌치 자리 (가운데 기둥·점프대·출발 구역을 피함)
  const PK = { r: 3.4, heal: 0.4, back: 20 };
  // 운전 실력: lead 앞날 겨누기 · gain 조향 세기 · wob 흔들림 · flip 뒤집힌 뒤 세우기까지(초) · thr 최대 가속
  //  ab: 능력을 쓸 만할 때 실제로 쓰는 정도 (v36)
  const DRV = { easy: { lead: 0.1, gain: 1.7, wob: 0.35, flip: 2.2, thr: 0.82, ab: 0.12 }, normal: { lead: 0.6, gain: 2.2, wob: 0.15, flip: 1.5, thr: 0.95, ab: 0.3 },
    hard: { lead: 0.95, gain: 2.6, wob: 0.05, flip: 1.0, thr: 1, ab: 0.6 }, extreme: { lead: 1.1, gain: 3.0, wob: 0, flip: 0.7, thr: 1, ab: 1 } };
  let D = null;   // { picks: [{x, z, y, g, readyT}], mat }
  const local = (v) => !(G.net && Net.vehRemote(v));   // 이 기기가 움직이는 차 (혼자 하기면 전부)
  // 차 종류: 사람은 로비에서 고른 차(c.dcar — 외형 묶음 look.dc) · 봇은 시드 · 캐릭터 · 목숨으로 (같이 하기에서 모든 기기가 같은 차를 만들도록)
  function carType(c, life) {
    if (c.dcar && DCAR[c.dcar]) return c.dcar;
    const r = mulberry32(((G.dm ? G.dm.seed : 0) ^ Math.imul(c.id + 1, 0x9e3779b1) ^ Math.imul(life + 7, 0x85ebca77)) >>> 0); r();
    let t = 0; for (const [, w] of BOT_CARS) t += w; let x = r() * t; for (const [k, w] of BOT_CARS) { x -= w; if (x <= 0) return k; } return BOT_CARS[0][0];
  }
  function makeCar(c, life, x, z, yaw) {
    const v = Veh.make(carType(c, life), x, z, yaw);
    v.prot = G.time + 2.5; v.derbyTeam = c.team; v.lifeTag = life;
    if (G.net) Net.vehSlot(c.id, v);
    return v;
  }
  function wrenchMesh(y) {
    const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0x5dff8a }), m2 = new THREE.MeshBasicMaterial({ color: 0x5dff8a, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide });
    const key = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.1, 0.12), m); key.add(handle);
    for (const s of [-1, 1]) { const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38, 0.12), m); jaw.position.set(s * 0.2, 0.68, 0); key.add(jaw); }
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.12), m); base.position.y = 0.52; key.add(base);
    key.rotation.z = 0.5; key.position.y = 1.4; g.add(key);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.0, 32).rotateX(-Math.PI / 2), m2); ring.position.y = 0.06; g.add(ring);
    g.userData.key = key; g.userData.ring = ring; g.position.y = y;
    return g;
  }
  function beacon(v, team) {
    if (v.beacon) return;
    const T = v.T, mat = new THREE.MeshBasicMaterial({ color: TEAM_COL[team] });
    if (v.type === 'moto') {   // v36 오토바이: 지붕이 없어 뒤에 꽂은 작은 팀 색 깃발 (사람 어깨 뒤에 떠 있던 판 대신)
      const b = new THREE.Group(), pole = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.0, 0.035), new THREE.MeshBasicMaterial({ color: 0x2a2a2a })), fl = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.42), mat);
      pole.position.y = 0.5; fl.position.set(0, 0.86, -0.21); b.add(pole); b.add(fl); b.position.set(0, 0.75, T.zc - T.hl + 0.12); v.P.root.add(b); v.beacon = b; return;
    }
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.2, 0.36), mat);
    b.position.set(0, T.H + 0.1, T.zc - 0.1); v.P.root.add(b); v.beacon = b;   // 지붕 위 팀 색 표시등
  }
  function dropBeacon(v) { if (v.beacon) { if (v.beacon.parent) v.beacon.parent.remove(v.beacon); v.beacon.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); v.beacon = null; } }
  // 출발 자리: 그 자리 근처(좌우 4.5m 씩)에서 다른 차와 6m 넘게 떨어진 곳
  function freeSpot(sp) {
    for (const dx of [0, 4.5, -4.5, 9, -9, 13.5, -13.5]) {
      const x = clamp(sp.x + dx, -40, 40), z = sp.z;
      if (!Veh.list.some((o) => !o.dead && Math.hypot(o.pos.x - x, o.pos.z - z) < 6)) return [x, z];
    }
    return [sp.x, sp.z];
  }
  // 봇: 목표 고르기 (판단 주기마다) — 차 · 수리 렌치
  function derbyThink(b) {
    const c = b.c, v = c.veh; if (!v || v.dead) return true;
    b.dPick = null;
    const hp = v.hp / v.T.hp;
    if ((hp < 0.42 || v.burnT > 0) && D) {
      let bp = null, bd = v.burnT > 0 ? 45 : 70;
      for (const p of D.picks) { if (G.time < p.readyT) continue; const d = Math.hypot(p.x - v.pos.x, p.z - v.pos.z); if (d < bd) { bd = d; bp = p; } }
      if (bp) { b.dPick = bp; b.dTgt = null; b.target = null; return true; }
    }
    let best = null, bs = 1e9;
    for (const o of Veh.list) {
      const dr = o.driver; if (o === v || o.dead || !dr || !dr.alive || dr.team === c.team) continue;
      const dx = o.pos.x - v.pos.x, dz = o.pos.z - v.pos.z, d = Math.hypot(dx, dz), ang = Math.abs(angleDiff(v.yaw, Math.atan2(dx, dz)));
      let s = d + ang * 11 - (1 - o.hp / o.T.hp) * 18 + (o.prot > G.time ? 35 : 0) + (o.burnT > 0 ? 50 : 0) + (b.d.key === 'easy' ? rnd(0, 25) : 0);
      if (o === b.dTgt) s -= 12;   // 고른 상대를 쉽게 바꾸지 않게
      if (s < bs) { bs = s; best = o; }
    }
    b.dTgt = best; b.target = best ? best.driver : null;
    return true;
  }
  function derbyDrive(b, dt) {
    const c = b.c, v = c.veh; if (!v || c.seat !== 0) return true;   // 차 없이 서 있으면(있으면 안 됨) 가만히
    const C = v.ctrl, T = v.T, sp = Math.hypot(v.vx, v.vz), P = DRV[b.d.key] || DRV.normal;
    if (v.dead) { C.throttle = 0; C.steer = 0; return true; }
    if (v.flip || v.rightT > 0) {
      C.throttle = 0; C.steer = 0; C.hand = false; b.slowT = 0;
      if (v.flip && (b.flipT = (b.flipT || 0) + dt) > P.flip) { b.flipT = 0; Veh.right(v, c); }
      return true;
    }
    b.flipT = 0;
    if (b.revT > 0) {
      b.revT -= dt; C.throttle = -1; C.steer = b.revSteer; C.hand = false;
      // 뒤에 담·장애물이 바로 있으면 그만 물러남
      const bx = -Math.sin(v.yaw), bz = -Math.cos(v.yaw), rb = rayBoxes(v.pos.x + bx * (T.hl - T.zc), v.pos.y + 0.8, v.pos.z + bz * (T.hl - T.zc), bx, 0, bz, 2.5, true).t;
      if (rb < 1.5) b.revT = 0;
      return true;
    }
    // 겨눌 곳
    let tx = 0, tz = 0, td = 0, ram = false;
    const o = b.dTgt;
    if (b.dPick) { tx = b.dPick.x; tz = b.dPick.z; }
    else if (o && !o.dead && o.driver) {
      const d = Math.hypot(o.pos.x - v.pos.x, o.pos.z - v.pos.z), lead = clamp(d / Math.max(sp, 9), 0, 1.4) * P.lead;
      tx = clamp(o.pos.x + o.vx * lead, -45, 45); tz = clamp(o.pos.z + o.vz * lead, -45, 45); ram = true;
    } else { const a = G.time * 0.25 + c.id; tx = Math.cos(a) * 22; tz = Math.sin(a) * 22; }   // 상대가 없으면 가운데를 돎
    td = Math.hypot(tx - v.pos.x, tz - v.pos.z);
    const err = angleDiff(v.yaw, Math.atan2(tx - v.pos.x, tz - v.pos.z));   // + 이면 왼쪽
    b.wobT = (b.wobT || 0) + dt; const wob = P.wob ? Math.sin(b.wobT * 1.7 + c.id) * P.wob : 0;
    let steer = clamp(-err * P.gain + wob, -1, 1), thr = P.thr, hand = false;
    const ae = Math.abs(err);
    // 붙어서 밀기만 하면(맞닿음 · 느림) 0.35초 뒤 물러났다가 다시 달려와 들이받음 — 들이받는 힘은 속도에서 나온다
    const dReal = ram ? Math.hypot(o.pos.x - v.pos.x, o.pos.z - v.pos.z) : td;
    if (ram && dReal < T.hl + o.T.hl + 2.4 && sp < 7) { b.pushT = (b.pushT || 0) + dt; if (b.pushT > 0.35) { b.pushT = 0; b.revT = rnd(1.1, 1.7); b.revSteer = clamp(Math.sign(err) * 0.6, -1, 1); return true; } } else b.pushT = 0;
    // 가까운데 옆·뒤에 있으면(느릴 때) 후진하며 돌아 앞으로 맞춤 — 렌치 둘레를 맴돌지 않게
    if (ae > 1.7 && sp < 6 && dReal < 16) { b.revT = rnd(0.7, 1.0); b.revSteer = Math.sign(err) || 1; return true; }
    if (ae > 1.25) { if (sp > 11) { thr = 0.25; hand = sp > 13 && ae < 2.6; } else thr = 0.75; }   // 크게 돌 땐 속도를 줄이고 미끄러뜨려 돈다
    else if (ae > 0.6 && sp > 18) thr = 0.5;
    if (b.dPick && td < 10) thr = Math.min(thr, 0.7);
    // 앞쪽 담·장애물: 겨눈 곳보다 가까우면 피함 (적 차를 담에 밀어붙이는 건 그대로)
    const L = 5 + sp * 0.7, oy = v.pos.y + 0.8, fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
    const ox = v.pos.x + fx * (T.zc + T.hl * 0.9), oz = v.pos.z + fz * (T.zc + T.hl * 0.9);
    const probe = (a) => { const yy = v.yaw + a; return Math.min(L, rayBoxes(ox, oy, oz, Math.sin(yy), 0, Math.cos(yy), L, true).t); };
    const dc = probe(0);
    if (dc < L && dc < td - 3) {
      const dl = probe(0.55), dr = probe(-0.55); steer = dl >= dr ? -1 : 1;
      if (dc < 3 + sp * 0.3) thr = sp > 5 ? -0.6 : 0.5;
    }
    // 끼임: 가속하는데 안 움직이면 1초 후진
    if (thr > 0.3 && sp < 1.2) { b.slowT = (b.slowT || 0) + dt; if (b.slowT > 1.1) { b.slowT = 0; b.revT = rnd(0.8, 1.2); b.revSteer = steer >= 0 ? -1 : 1; } } else if (sp > 3) b.slowT = 0;
    // 넘어지지 않게: 빠를수록 핸들을 덜 꺾고, 많이 기울면 기우는 쪽으로는 덜 (07_bot.js drive 와 같음) — 들이받으러 갈 땐 조금 더 과감하게
    if (sp > 14) { const lim = clamp(1.65 - sp * 0.04, 0.5, 1) * (T.key === 'uaz' || T.key === 'pickup' ? 0.85 : 1) * (ram && td < 15 ? 1.15 : 1); steer = clamp(steer, -lim, lim); }
    const tilt = Math.abs(v.roll); if (tilt > 0.3) { if (steer * v.roll < 0) steer *= tilt > 0.5 ? 0.15 : 0.5; thr = Math.min(thr, 0.4); hand = false; }
    C.throttle = thr; C.steer = steer; C.hand = hand;
    // v36 능력: 니트로(곧게 겨눴고 10~30m) · 강철 범퍼(14m 안) · 기름통(뒤에 적 · 달리는 중) · 점프(빠르게 다가오는 적 차 7m 안)
    if (G.time >= (c.abReady || 0) && Math.random() < (P.ab || 0.3) * dt * 4) {
      const t = v.type;
      if (t === 'sedan' && ram && ae < 0.22 && dReal > 10 && dReal < 30) useAb(c);
      else if (t === 'uaz' && ram && ae < 0.35 && dReal < 14) useAb(c);
      else if (t === 'pickup' && sp > 6) { for (const x of Veh.list) { const dr = x.driver; if (x === v || x.dead || !dr || dr.team === c.team) continue; const dx = x.pos.x - v.pos.x, dz = x.pos.z - v.pos.z, dd = Math.hypot(dx, dz); if (dd < 20 && Math.abs(angleDiff(v.yaw, Math.atan2(dx, dz))) > 2.1) { useAb(c); break; } } }
      else if (t === 'moto') { for (const x of Veh.list) { const dr = x.driver; if (x === v || x.dead || !dr || dr.team === c.team) continue; const dx = v.pos.x - x.pos.x, dz = v.pos.z - x.pos.z, dd = Math.hypot(dx, dz), cl = (x.vx * dx + x.vz * dz) / (dd || 1); if (dd < 7 && cl > 6) { useAb(c); break; } } }
    }
    // v36.2 두 번째 능력: 긴급 수리(내구도 45% 아래) · 지면 강타(적 차 6m 안) · 고철 산탄(뒤 14m 부채꼴에 적) · 번개 질주(곧게 겨눴고 6~22m)
    if (G.time >= (c.ab2Ready || 0) && Math.random() < (P.ab || 0.3) * dt * 4) {
      const t = v.type, foe = (f) => { for (const x of Veh.list) { const dr = x.driver; if (x === v || x.dead || !dr || dr.team === c.team) continue; const dx = x.pos.x - v.pos.x, dz = x.pos.z - v.pos.z, dd = Math.hypot(dx, dz); if (f(dx, dz, dd)) return true; } return false; };
      if (t === 'sedan' && v.hp < v.T.hp * 0.45) useAb2(c);
      else if (t === 'uaz' && foe((dx, dz, dd) => dd < 6)) useAb2(c);
      else if (t === 'pickup' && foe((dx, dz, dd) => dd < 14 && Math.abs(angleDiff(v.yaw, Math.atan2(dx, dz))) > 2.4)) useAb2(c);
      else if (t === 'moto' && ram && ae < 0.25 && dReal > 6 && dReal < 22) useAb2(c);
    }
    return true;
  }
  // ---- v36 차 고르기 · 차종별 특징과 능력 (로비에서 고름 SETTINGS.dcar → 외형 묶음 look.dc 로 파티원 · 매칭 상대에게도) ----
  //  능력: PC Q(또는 E) · 휴대폰 화면 오른쪽 능력 버튼 · 쓰면 'dmx' {ab} 로 모두에게 (보이는 효과 · 강철 범퍼 피해 계산)
  //  니트로 · 점프는 차를 움직이는 기기에서 속도만 바꿈(상태로 전해짐) · 기름통은 놓은 기기가 알리고, 밟은 차의 기기가 터뜨려 알림 → 기기마다 자기 차만 피해
  const DCAR = {
    sedan: { role: '균형형', ab: '니트로', abD: '2.5초 동안 크게 가속 · 최고 속도 +45%', cd: 10, dur: 2.5, ab2: '긴급 수리', ab2D: '내구도 +30% 바로 회복 · 불 끔', cd2: 24, dur2: 0.6, trait: '정비가 쉬움 — 수리 렌치로 60% 회복 (다른 차 40%)', col: 0x4fc3ff },
    uaz: { role: '돌격형', ab: '강철 범퍼', abD: '3초 동안 들이받는 피해 2배 · 받는 피해 절반', cd: 14, dur: 3, ab2: '지면 강타', ab2D: '땅을 내리찍어 9m 안 적 차를 띄우고 밀쳐 냄 (가까울수록 큰 피해)', cd2: 16, dur2: 0.5, trait: '무겁고 튼튼함 — 옆구리를 받혀도 ×1.2 (다른 차 ×1.5)', col: 0xffb13d },
    pickup: { role: '함정형', ab: '기름통 투하', abD: '짐칸에서 기름통을 떨굼 — 적 차가 닿으면 폭발 (3개까지 · 30초)', cd: 7, dur: 0, ab2: '고철 산탄', ab2D: '짐칸에서 뒤로 고철을 쏨 — 뒤 16m 부채꼴의 적 차에 피해 · 크게 느려짐', cd2: 12, dur2: 0.4, trait: '짐칸이 받쳐 줌 — 뒤를 받혀도 ×0.6 (다른 차 ×1)', col: 0xff5a3d },
    moto: { role: '기동형', ab: '점프 덮치기', abD: '높이 뛰어 들이받기를 피하고(공중에선 받는 피해 ¼), 내려앉는 자리 6m 에 충격파', cd: 6, dur: 0.9, ab2: '번개 질주', ab2D: '1.5초 동안 시속 200km 가까이 순간 가속 · 무적 · 들이받는 힘 3배 — 적 차를 뚫고 지나감', cd2: 10, dur2: 1.5, trait: '가장 빠르고 작음 — 받는 피해 ×0.32 · 들이받는 힘 ×0.85', col: 0x7dff7a },
  };
  const DCAR_KEYS = ['sedan', 'uaz', 'pickup', 'moto'];
  const BOT_CARS = [['sedan', 4], ['pickup', 3], ['uaz', 3], ['moto', 1.5]];
  const myCar = () => (DCAR[SETTINGS.dcar] ? SETTINGS.dcar : 'sedan');
  const abOn = (v) => !!v && G.time < (v.abT || 0);
  // 받는 피해 배수 (08_vehicle.js damage — 그 차를 움직이는 기기에서): 오토바이 작은 차체 · 강철 범퍼
  //  v36.2 오토바이 ×0.32 (예전 ×0.55 — 세단과 맞부딪히면 한두 번에 터졌다) · 점프 덮치기로 떠 있는 동안 ×0.25 · 번개 질주 중 0 (무적)
  const ab2On = (v) => !!v && G.time < (v.ab2T || 0);
  function vehDmgK(v) { if (v.derbyTeam === undefined) return 1; let k = v.type === 'moto' ? 0.32 : 1; if (v.type === 'uaz' && abOn(v)) k *= 0.5; if (v.type === 'moto' && v.slamArm) k *= 0.25; if (v.type === 'moto' && ab2On(v)) k = 0; return k; }
  // 들이받는 힘 배수 (상대 차 o 가 줌)
  const atkK = (o) => (o.type === 'uaz' && abOn(o) ? 2 : 1) * (o.type === 'moto' ? (ab2On(o) ? 3 : 0.85) : 1);
  // 능력 효과 (모든 기기 — 보이는 것): 니트로 불꽃 · 범퍼 강철판 · 점프 먼지
  function abFx(v, t) {
    if (!v || v.dead) return;
    const T = v.T, fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
    if (t === 'uaz') {
      if (!v.plow) { const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: 0x8a9098 }), e = new THREE.MeshBasicMaterial({ color: 0xffb13d });
        const p = new THREE.Mesh(new THREE.BoxGeometry(T.hw * 2 + 0.3, 0.7, 0.16), m); p.position.y = 0.75; g.add(p);
        for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(T.hw * 2 + 0.34, 0.07, 0.2), e); st.position.set(0, 0.75 + s * 0.3, 0.01); g.add(st); }
        g.position.z = T.zc + T.hl + 0.12; v.P.root.add(g); v.plow = g; }
      v.plow.visible = true;
    }
    if (t === 'moto') FX.puff(v.pos.x, v.pos.y + 0.2, v.pos.z, 0xb8ad98, 1.2, 0.6, 2, 0.4);
    if (t === 'sedan') Audio.impact && Audio.impact({ x: v.pos.x - fx * 2, y: v.pos.y + 0.6, z: v.pos.z - fz * 2 }, false);
  }
  function useAb(c, net) {
    const v = c.veh; if (!v || v.dead || c.seat !== 0 || v.derbyTeam === undefined) return false;
    const t = v.type, A = DCAR[t]; if (!A) return false;
    if (!net) { if (G.time < (c.abReady || 0) || v.burnT > 0 && t !== 'sedan') return false; c.abReady = G.time + A.cd; }
    if (t === 'moto' && !net) { if (!v.onGround) { c.abReady = G.time + 0.3; return false; } v.vy = 8.6; const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw); v.vx += fx * 4; v.vz += fz * 4; v.onGround = false; v.awake = true; v.slamArm = true; v.slamT0 = G.time; }
    if (t === 'pickup' && !net) dropMine(c, v);
    v.abT = G.time + A.dur; abFx(v, t);
    if (!net && G.net) Net.ev({ k: 'dmx', ab: c.id });
    if (c.isPlayer && !net) { HUD.toast(`${A.ab}!`, 'ok'); }
    return true;
  }
  // ---- v36.2 두 번째 능력 (PC R · 휴대폰 위쪽 능력 버튼) ----
  //  긴급 수리(세단) · 지면 강타(UAZ) · 고철 산탄(픽업) · 번개 질주(오토바이)
  //  범위 피해는 기름통처럼: 쓴 기기가 'dmx' {ab2} 로 알리고, 기기마다 자기가 움직이는 차만 다침 (쓴 사람 팀은 안 다침)
  function areaHit(x, z, R, dmg, by, team, lift, push, keep) {
    let n = 0;
    for (const v of Veh.list) {
      if (v.dead || !local(v) || v.derbyTeam === undefined || v.derbyTeam === team) continue;
      const dx = v.pos.x - x, dz = v.pos.z - z, d = Math.hypot(dx, dz); if (d > R || (keep && !keep(v, dx, dz, d))) continue;
      const k = 1 - d / R; Veh.damage(v, dmg * (0.35 + 0.65 * k), by, 'blast'); n++;
      v.vy = Math.max(v.vy, lift * (0.4 + 0.6 * k)); v.vx += dx / (d || 1) * push * k; v.vz += dz / (d || 1) * push * k; v.awake = true;
      if (v.driver && v.driver.isPlayer) G.shake = Math.max(G.shake, 0.6 * k + 0.25);
    }
    return n;
  }
  const SLAM = { R: 6, dmg: 300, lift: 5.5, push: 9 };   // 오토바이 점프 덮치기 착지
  const SHOCK = { R: 9, dmg: 260, lift: 6.5, push: 11 };   // UAZ 지면 강타
  const SCRAP = { R: 16, dmg: 280, cos: Math.cos(0.62) };   // 픽업 고철 산탄 (뒤 ±35°)
  function slamFx(x, y, z, R, col) {
    FX.blast(x, y + 0.3, z, null, 0.55, true); Audio.explosion({ x, y: y + 0.3, z }, 0.55);
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; FX.puff(x + Math.sin(a) * R * 0.55, y + 0.2, z + Math.cos(a) * R * 0.55, col, 1.1, 0.5, 2.2, 0.3); }
    if (G.player && G.player.alive) { const d = Math.hypot(G.player.pos.x - x, G.player.pos.z - z); if (d < 30) G.shake = Math.max(G.shake, (1 - d / 30) * 0.5); }
  }
  // 오토바이 착지 충격파 (내려앉은 기기가 알림 'dmx' {sl} → 모든 기기)
  function slam(c, x, y, z, send) {
    slamFx(x, y, z, SLAM.R, 0x7dff7a);
    const n = areaHit(x, z, SLAM.R, SLAM.dmg, c, c.team, SLAM.lift, SLAM.push);
    if (c.isPlayer && n) HUD.toast('덮치기 명중!', 'ok');
    if (send && G.net) Net.ev({ k: 'dmx', sl: [c.id, Math.round(x * 100) / 100, Math.round(y * 100) / 100, Math.round(z * 100) / 100] });
  }
  function useAb2(c, net) {
    const v = c.veh; if (!v || v.dead || c.seat !== 0 || v.derbyTeam === undefined || v.flip) return false;
    const t = v.type, A = DCAR[t]; if (!A || !A.ab2) return false;
    if (!net) { if (G.time < (c.ab2Ready || 0)) return false; c.ab2Ready = G.time + A.cd2; }
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), T = v.T;
    v.ab2T = G.time + A.dur2;
    if (t === 'sedan') {
      if (!net) { v.burnT = 0; v.hp = Math.min(T.hp, Math.max(0, v.hp) + T.hp * 0.3); }
      FX.puff(v.pos.x, v.pos.y + 1.2, v.pos.z, 0x5dff8a, 1.6, 0.6, 2, 0.8); FX.puff(v.pos.x, v.pos.y + 0.8, v.pos.z, 0xffffff, 1.1, 0.4, 1.6, 0.5);
      Audio.ui && c.isPlayer && Audio.ui();
    } else if (t === 'uaz') {
      v.vy = Math.max(v.vy, 2.2);
      slamFx(v.pos.x, v.pos.y, v.pos.z, SHOCK.R, 0xffb13d);
      const n = areaHit(v.pos.x, v.pos.z, SHOCK.R, SHOCK.dmg, c, c.team, SHOCK.lift, SHOCK.push);
      if (c.isPlayer && n) HUD.toast('지면 강타 명중!', 'ok');
    } else if (t === 'pickup') {
      const bx = v.pos.x - fx * (T.hl - T.zc), bz = v.pos.z - fz * (T.hl - T.zc);
      for (let i = 0; i < 12; i++) { const a = v.yaw + Math.PI + rnd(-0.6, 0.6), d = rnd(2, 12); FX.puff(bx + Math.sin(a) * d, v.pos.y + rnd(0.4, 1.4), bz + Math.cos(a) * d, i % 3 ? 0x8a8378 : 0xffb050, rnd(0.35, 0.6), 0.35, 1.2, 0.1); }
      Audio.impact && Audio.impact({ x: bx, y: v.pos.y + 0.8, z: bz }, false); Audio.explosion({ x: bx, y: v.pos.y + 0.8, z: bz }, 0.35);
      const n = areaHit(bx, bz, SCRAP.R, SCRAP.dmg, c, c.team, 1.5, 3, (o, dx, dz, d) => { const ok = -(dx * fx + dz * fz) / (d || 1) > SCRAP.cos; if (ok) { o.vx *= 0.45; o.vz *= 0.45; } return ok; });
      if (c.isPlayer && n) HUD.toast('고철 산탄 명중!', 'ok');
    } else if (t === 'moto') {
      if (!net) { const f = v.vx * fx + v.vz * fz, want = T.vmax * 1.4; if (f < want) { v.vx += fx * (want - f); v.vz += fz * (want - f); } v.awake = true; }
      v.burnT = 0;
    }
    if (!net && G.net) Net.ev({ k: 'dmx', ab2: c.id });
    if (c.isPlayer && !net) HUD.toast(`${A.ab2}!`, 'ok');
    return true;
  }
  // ---- 기름통 지뢰 (픽업) ----
  const MINE = { r: 1.9, R: 5.2, dmg: 430, life: 30, max: 3 };
  let mineN = 0;
  function mineMesh() {
    const g = new THREE.Group(), body = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.9, 12).translate(0, 0.45, 0), new THREE.MeshLambertMaterial({ color: 0xb8352c }));
    g.add(body);
    for (const y of [0.28, 0.62]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.375, 0.375, 0.07, 12), new THREE.MeshLambertMaterial({ color: 0xe2b23a })); r.position.y = y; g.add(r); }
    const L = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3020 })); L.position.y = 0.97; g.add(L); g.userData.L = L;
    return g;
  }
  function addMine(id, x, z, by) {
    if (!D || D.mines.has(id)) return;
    const c = chOf(by), y = groundAt(x, z, heightAt(x, z) + 1), g = mineMesh(); g.position.set(x, y, z); g.rotation.y = rnd(0, 6); G.scene.add(g);
    D.mines.set(id, { id, x, y, z, by, team: c ? c.team : -1, t0: G.time, g });
    const mine = [...D.mines.values()].filter((m) => m.by === by); if (mine.length > MINE.max) delMine(mine[0], false);   // 한 사람 3개까지 (오래된 것부터 · 모든 기기가 같은 순서)
  }
  function delMine(m, fx) {
    if (!D || !D.mines.has(m.id)) return;
    D.mines.delete(m.id); if (m.g.parent) m.g.parent.remove(m.g); m.g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    if (fx) FX.puff(m.x, m.y + 0.5, m.z, 0x3a3530, 0.7, 0.5, 1.5, 0.3);
  }
  function dropMine(c, v) {
    const T = v.T, fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), d = T.hl - T.zc + 1.0;
    const x = clamp(v.pos.x - fx * d, -46, 46), z = clamp(v.pos.z - fz * d, -46, 46), id = c.id * 1000 + (++mineN % 1000);
    addMine(id, x, z, c.id);
    if (G.net) Net.ev({ k: 'dmx', mn: [id, Math.round(x * 100) / 100, Math.round(z * 100) / 100, c.id] });
  }
  // 터짐: 모든 기기가 보이고, 저마다 자기가 움직이는 차만 다침 (놓은 사람 팀 차는 안 다침)
  function boomMine(m, send) {
    if (!D || !D.mines.has(m.id)) return;
    delMine(m, false);
    FX.blast(m.x, m.y + 0.5, m.z, null, 0.85, true); Audio.explosion({ x: m.x, y: m.y + 0.5, z: m.z }, 0.9);
    const by = chOf(m.by);
    for (const v of Veh.list) {
      if (v.dead || !local(v) || v.derbyTeam === undefined || v.derbyTeam === m.team) continue;
      const d = Math.hypot(v.pos.x - m.x, v.pos.z - m.z); if (d > MINE.R) continue;
      const k = 1 - d / MINE.R; Veh.damage(v, MINE.dmg * (0.35 + 0.65 * k), by, 'blast');
      v.vy = Math.max(v.vy, 3.5 * k); v.vx += (v.pos.x - m.x) / (d || 1) * 4 * k; v.vz += (v.pos.z - m.z) / (d || 1) * 4 * k; v.awake = true;
      if (v.driver && v.driver.isPlayer) G.shake = Math.max(G.shake, 0.8 * k + 0.2);
    }
    if (G.player && G.player.alive) { const d = Math.hypot(G.player.pos.x - m.x, G.player.pos.z - m.z); if (d < 30) G.shake = Math.max(G.shake, (1 - d / 30) * 0.6); }
    if (send && G.net) Net.ev({ k: 'dmx', mb: m.id });
  }
  // ---- 부스트 패드 4곳: 지나가면 1.2초 동안 앞으로 밀어 줌 (그 차를 움직이는 기기) ----
  const PADS = [[14, -6], [-14, 6], [38, 24], [-38, -24]];
  const PAD = { r: 2.3, push: 11, cap: 1.5, cd: 1.6 };
  function padMesh() {
    const g = new THREE.Group(), base = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.05, 4.4), new THREE.MeshLambertMaterial({ color: 0x1c2a33 }));
    base.position.y = 0.025; g.add(base);
    const m = new THREE.MeshBasicMaterial({ color: 0x45e0ff, transparent: true, opacity: 0.9 });
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.03, 0.34), m); b.position.set(s * 0.55, 0.06, -1.2 + k * 1.15); b.rotation.y = s * 0.75; g.add(b); }
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.0, 2.2, 4, 1).rotateX(-Math.PI / 2).rotateY(Math.PI / 4), m); ring.position.y = 0.07; g.add(ring);
    g.userData.m = m; return g;
  }
  // 능력 버튼 (PC 는 Q 안내 · 휴대폰은 눌러서 씀) — 대기 시간만큼 원이 차오름
  let abEl = null, ab2El = null;
  function abBtn(cls, fn) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'dx-ab' + cls + (IS_TOUCH ? ' touch' : ''); b.hidden = true;
    b.innerHTML = '<i></i><b></b><span></span>';
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (G.player && G.state === 'play') fn(G.player); });
    (document.getElementById('hud') || document.body).appendChild(b); return b;
  }
  function abHud(on) {
    if (!on) { if (abEl) { abEl.remove(); abEl = null; } if (ab2El) { ab2El.remove(); ab2El = null; } return; }
    if (abEl) return;
    abEl = abBtn('', useAb); ab2El = abBtn(' b2', useAb2);   // v36.2 두 번째 능력 (위쪽 · 조금 작게)
  }
  function abHudUpd() {
    if (!abEl) return;
    const p = G.player, v = p && p.alive && p.veh, A = v && !v.dead && DCAR[v.type];
    if (!A) { abEl.hidden = true; ab2El.hidden = true; return; }
    const one = (el, ready, cd, name, on, key) => {
      el.hidden = false;
      const left = Math.max(0, (ready || 0) - G.time), k = left > 0 ? 1 - left / cd : 1;
      if (el._t !== v.type) { el._t = v.type; el.querySelector('b').textContent = name; el.style.setProperty('--c', '#' + A.col.toString(16).padStart(6, '0')); }
      el.style.setProperty('--p', (k * 100).toFixed(1) + '%');
      el.classList.toggle('ready', left <= 0); el.classList.toggle('on', on);
      el.querySelector('span').textContent = left > 0 ? left.toFixed(left < 3 ? 1 : 0) + '초' : IS_TOUCH ? '누르기' : key;
    };
    one(abEl, p.abReady, A.cd, A.ab, abOn(v) || !!v.slamArm, 'Q');
    one(ab2El, p.ab2Ready, A.cd2, A.ab2, ab2On(v), 'R');
  }
  // 매 프레임: 능력 키 · 니트로 · 범퍼 모양 · 부스트 패드 · 기름통 · 연속 처치 보상 · 능력 버튼
  function extrasUpdate(dt) {
    const p = G.player, q = !!(Input.keys.KeyQ || Input.keys.KeyE);
    if (q && !D.q && p && p.alive && p.veh && G.state === 'play') useAb(p);   // 누른 순간 한 번
    D.q = q;
    if (p && p.veh && p.veh.derbyTeam !== undefined && Input.consume('reload') && p.alive && !p.veh.flip && G.state === 'play') useAb2(p);   // v36.2 R = 두 번째 능력 (뒤집혔을 땐 R 이 다시 세우기 — 09_player.js)
    const pk = 0.55 + 0.35 * Math.sin(G.time * 5); for (const pd of D.pads) pd.g.userData.m.opacity = pk;
    for (const v of Veh.list) {
      if (v.dead || v.derbyTeam === undefined) { if (v.plow) v.plow.visible = false; continue; }
      const on = abOn(v), T = v.T, fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
      if (v.plow) v.plow.visible = on && v.type === 'uaz';
      // v36.2 점프 덮치기: 이 기기가 움직이는 오토바이가 다시 땅에 닿으면 그 자리에 충격파 (3초 넘게 안 내려오면 취소)
      if (v.slamArm) { if (v.dead || G.time - v.slamT0 > 3) v.slamArm = false; else if (local(v) && v.onGround && G.time - v.slamT0 > 0.25) { v.slamArm = false; const dr = v.driver; if (dr) slam(dr, v.pos.x, v.pos.y, v.pos.z, true); } }
      if (v.type === 'moto' && ab2On(v)) {   // 번개 질주: 초록 · 노랑 잔상 + 속도 유지
        if (local(v)) { const f = v.vx * fx + v.vz * fz; if (f < T.vmax * 1.35) { v.vx += fx * 22 * dt; v.vz += fz * 22 * dt; } }
        v.dsT = (v.dsT || 0) - dt; if (v.dsT <= 0) { v.dsT = 0.035; FX.puff(v.pos.x - fx * 0.9, v.pos.y + 0.6, v.pos.z - fz * 0.9, 0x7dff7a, 0.5, 0.22, 1.1, 0); FX.puff(v.pos.x - fx * 1.4, v.pos.y + 0.5, v.pos.z - fz * 1.4, 0xfff27a, 0.35, 0.18, 1, 0); }
      }
      if (on && v.type === 'sedan') {   // 니트로: 앞으로 계속 밀어 줌 (최고 속도의 1.45배까지) · 뒤로 파란·주황 불꽃
        if (local(v)) { const f = v.vx * fx + v.vz * fz; if (f < T.vmax * 1.45) { v.vx += fx * 15 * dt; v.vz += fz * 15 * dt; v.awake = true; } }
        v.nfT = (v.nfT || 0) - dt;
        if (v.nfT <= 0) { v.nfT = 0.05; const bx = v.pos.x - fx * (T.hl - T.zc + 0.25), bz = v.pos.z - fz * (T.hl - T.zc + 0.25); FX.puff(bx, v.pos.y + 0.45, bz, 0x6fd8ff, 0.55, 0.2, 1.4, 0); FX.puff(bx, v.pos.y + 0.45, bz, 0xffa040, 0.38, 0.14, 1.2, 0); }
      }
      if (!local(v) || G.time < (v.padT || 0)) continue;
      for (const pd of D.pads) {   // 부스트 패드: 앞으로 11m/s (최고 속도의 1.5배까지)
        if (Math.abs(v.pos.x - pd.x) > PAD.r || Math.abs(v.pos.z - pd.z) > PAD.r || v.pos.y - pd.g.position.y > 1.3) continue;
        const f = v.vx * fx + v.vz * fz, add = Math.min(PAD.push, T.vmax * PAD.cap - f);
        if (add > 0) { v.vx += fx * add; v.vz += fz * add; v.awake = true; }
        v.padT = G.time + PAD.cd;
        FX.puff(pd.x, pd.g.position.y + 0.3, pd.z, 0x45e0ff, 1.4, 0.4, 2.2, 0.6);
        if (v.driver && v.driver.isPlayer) { HUD.toast('부스트!', 'ok'); G.shake = Math.max(G.shake, 0.18); }
        break;
      }
    }
    // 기름통: 깜박이는 불 · 30초 뒤 사라짐 · 이 기기 차(놓은 팀이 아닌)가 닿으면 터뜨림
    for (const m of [...D.mines.values()]) {
      if (G.time - m.t0 > MINE.life) { delMine(m, true); continue; }
      m.g.userData.L.visible = Math.sin(G.time * 9 + m.id) > 0;
      if (G.time - m.t0 < 0.6) continue;   // 막 떨군 것은 잠깐 (뒤에 붙어 오던 차가 바로 밟아도 터지긴 함 — 0.6초)
      for (const v of Veh.list) {
        if (v.dead || !local(v) || v.derbyTeam === undefined || v.derbyTeam === m.team) continue;
        if (Math.hypot(v.pos.x - m.x, v.pos.z - m.z) < MINE.r + T_HW(v) && v.pos.y - m.y < 1.8) { boomMine(m, true); break; }
      }
    }
    // 연속 처치(한 목숨에 2킬마다): 수리 +30% · 불 끔 · 능력 바로 충전
    for (const c of CHARS) {
      if (!own(c) || !c.alive || !c.veh || c.veh.dead || c.dK0 === undefined) continue;
      const s = (c.kills || 0) - c.dK0;
      if (s >= (c.dStk || 0) + 2) {
        c.dStk = s; const v = c.veh; v.burnT = 0; v.hp = Math.min(v.T.hp, Math.max(0, v.hp) + v.T.hp * 0.3); c.abReady = 0; c.ab2Ready = 0;
        FX.puff(v.pos.x, v.pos.y + 1.2, v.pos.z, 0x5dff8a, 1.6, 0.6, 2, 0.8);
        if (c.isPlayer) { HUD.toast(`${s}연속 처치! 수리 +30% · 능력 바로 충전`, 'ok'); Audio.ui(); }
      }
    }
    abHudUpd();
  }
  const T_HW = (v) => v.T.hw * 0.6;
  const derbyBot = { think: derbyThink, update: derbyDrive };
  // ---- v36 부서지는 작은 장애물 (크래시 볼 W.arena.props — 02_world_arena.js bowl: 방호벽 토막 · 타이어 더미 · 드럼통) ----
  //  모양: 종류별 InstancedMesh 하나씩(부서진 것은 크기 0 — 그리기 횟수가 늘지 않게) · 판정: 그 차를 움직이는 기기(Veh.onBoxHit) → 'dmx' {b} 로 모두에게
  //  빠르게 들이받으면(v: 차 쪽으로 다가가는 속도 m/s) 부서져 지나가고 차는 조금 느려짐(slow) · 느리면 그대로 막힘 · back 초 뒤 근처에 차가 없으면 다시 생김
  const PROP = { bar: { v: 5.5, slow: 0.82, back: 40, col: 0x9a968c }, tire: { v: 3, slow: 0.93, back: 30, col: 0x1e1f21 }, drum: { v: 2.5, slow: 0.96, back: 30, col: 0x2f5a8a } };
  const GONE = -1e5, DEB_N = 64, ZERO = new THREE.Matrix4().makeScale(0, 0, 0), _o = new THREE.Object3D(), _cl = new THREE.Color();
  let P = null;   // { list, ms: [{ m, kind, at(p) }], deb: { im, p, next, live } }
  function propsInit() {
    const L = W.arena && W.arena.props; if (!L || !L.length || !G.scene) return;
    const cnt = (k) => Math.max(1, L.filter((p) => p.kind === k).length);
    const ms = [];
    const mk = (kind, geo, color, at, tint) => {
      const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color }), cnt(kind)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      let k = 0; for (const p of L) if (p.kind === kind) { (p.mi || (p.mi = {}))[ms.length] = k; if (tint) { _cl.setHex(tint(p)); m.setColorAt(k, _cl); } k++; }
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      G.scene.add(m); ms.push({ m, kind, at });
    };
    const box1 = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    // 방호벽 토막: 콘크리트 + 위 노랑 띠 (크기는 토막마다 달라 늘려 씀)
    mk('bar', box1, 0x9a968c, (p) => { _o.position.set(p.cx, p.gy - 0.05, p.cz); _o.scale.set(p.sx, p.h + 0.05, p.sz); });
    mk('bar', box1, 0xe2b23a, (p) => { _o.position.set(p.cx, p.gy + p.h, p.cz); _o.scale.set(p.sx - 0.06, 0.07, p.sz - 0.2); });
    // 타이어 더미: 타이어 3개 + 맨 위 팀 색 띠
    const tg = new THREE.CylinderGeometry(0.55, 0.55, 0.3, 12, 1);
    for (let k = 0; k < 3; k++) mk('tire', tg, 0x1e1f21, (p) => { _o.position.set(p.cx + (k === 1 ? 0.05 : 0), p.gy + 0.17 + k * 0.32, p.cz + (k === 2 ? -0.04 : 0)); _o.scale.set(1, 1, 1); });
    mk('tire', new THREE.CylinderGeometry(0.4, 0.4, 0.04, 12, 1), 0xffffff, (p) => { _o.position.set(p.cx, p.gy + 0.99, p.cz); _o.scale.set(1, 1, 1); }, (p) => [0x2f4c72, 0x7a3532][p.team] || 0x333333);
    // 드럼통: 몸통(색은 통마다) + 테 두 줄
    mk('drum', new THREE.CylinderGeometry(0.33, 0.33, 0.95, 12, 1).translate(0, 0.475, 0), 0xffffff, (p) => { _o.position.set(p.cx, p.gy, p.cz); _o.scale.set(1, 1, 1); }, (p) => p.col);
    for (const y of [0.3, 0.66]) mk('drum', new THREE.CylinderGeometry(0.345, 0.345, 0.05, 12, 1), 0x3a3a3a, (p) => { _o.position.set(p.cx, p.gy + y, p.cz); _o.scale.set(1, 1, 1); });
    const im = new THREE.InstancedMesh(box1, new THREE.MeshLambertMaterial({ color: 0xffffff }), DEB_N); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < DEB_N; i++) { im.setMatrixAt(i, ZERO); im.setColorAt(i, _cl.setHex(0x888888)); }
    im.frustumCulled = false; G.scene.add(im);
    P = { list: L, ms, deb: { im, p: [], next: 0, live: false } };
    for (const p of L) { p.broken = false; p.b.y0 = p.y0; p.b.y1 = p.y1; show(p, true); }   // 같은 세계를 다시 쓸 때도 처음 모양으로
  }
  function show(p, on) {
    for (let j = 0; j < P.ms.length; j++) {
      const M = P.ms[j], k = p.mi && p.mi[j]; if (k === undefined) continue;
      if (on) { _o.rotation.set(0, 0, 0); M.at(p); _o.updateMatrix(); M.m.setMatrixAt(k, _o.matrix); } else M.m.setMatrixAt(k, ZERO);
      M.m.instanceMatrix.needsUpdate = true;
    }
  }
  function chip(x, y, z, col, vx, vy, vz, sx, sy, sz) {
    const D2 = P.deb, i = D2.next; D2.next = (i + 1) % DEB_N;
    D2.p[i] = { x, y, z, vx, vy, vz, rx: rnd(0, 6), ry: rnd(0, 6), rz: rnd(0, 6), wx: rnd(-9, 9), wy: rnd(-7, 7), wz: rnd(-9, 9), sx, sy, sz, life: 5, rest: false };
    _cl.setHex(col).multiplyScalar(rnd(0.75, 1.05)); D2.im.setColorAt(i, _cl); D2.im.instanceColor.needsUpdate = true; D2.live = true;
  }
  // 부수기 (vx, vz: 들이받은 차의 속도 — 조각이 그쪽으로 날아감) · send: 내가 정함 → 모두에게
  function breakProp(p, vx, vz, send) {
    if (!P || p.broken) return;
    p.broken = true; p.backT = G.time + PROP[p.kind].back; p.b.y0 = p.b.y1 = GONE; show(p, false);
    const sp = Math.hypot(vx, vz), ux = sp > 0.1 ? vx / sp : 0, uz = sp > 0.1 ? vz / sp : 0, f = clamp(sp, 3, 16) * 0.55, y = p.gy + p.h * 0.5;
    const out = (k) => [ux * f * rnd(0.5, 1.1) + rnd(-k, k), rnd(2, 4.5) + f * 0.15, uz * f * rnd(0.5, 1.1) + rnd(-k, k)];
    if (p.kind === 'bar') {
      const n = Math.max(3, Math.round(p.sx * p.sz * 2.2));
      for (let i = 0; i < n; i++) { const v = out(2.2); chip(p.cx + rnd(-p.sx, p.sx) * 0.4, y, p.cz + rnd(-p.sz, p.sz) * 0.4, i ? 0x9a968c : 0xe2b23a, v[0], v[1], v[2], rnd(0.25, 0.55), rnd(0.2, 0.45), rnd(0.25, 0.5)); }
      FX.puff(p.cx, y, p.cz, 0xb8b2a6, 1.6, 0.9, 2.2, 0.6);
    } else if (p.kind === 'tire') {
      for (let i = 0; i < 3; i++) { const v = out(2.6); chip(p.cx, p.gy + 0.2 + i * 0.32, p.cz, 0x1e1f21, v[0], v[1] + i * 0.6, v[2], 1.05, 0.3, 1.05); }
      FX.puff(p.cx, y, p.cz, 0x4a4640, 0.9, 0.6, 1.8, 0.4);
    } else {
      const v = out(1.2); chip(p.cx, y, p.cz, p.col, v[0], v[1] + 1.5, v[2], 0.62, 0.9, 0.62);
      for (let i = 0; i < 2; i++) { const w = out(2); chip(p.cx, y, p.cz, 0x3a3a3a, w[0], w[1], w[2], 0.5, 0.06, 0.5); }
      FX.puff(p.cx, y, p.cz, 0x6a655c, 0.7, 0.5, 1.6, 0.3);
    }
    Audio.impact({ x: p.cx, y, z: p.cz }, false);
    if (send && G.net) Net.ev({ k: 'dmx', b: p.i, x: Math.round(clamp(vx, -40, 40)), z: Math.round(clamp(vz, -40, 40)) });
  }
  // 차가 장애물 상자에 닿음 (08_vehicle.js · 08_vehicle_phys.js — 그 차를 움직이는 기기에서만): 빠르면 부수고 true (막지 않음)
  function propHit(v, b, vn) {
    if (!P || b.prop === undefined || !G.dm || !G.dm.derby || v.T.animal) return false;
    const p = P.list[b.prop]; if (!p || p.b !== b || p.broken) return false;
    const R = PROP[p.kind], sp = Math.hypot(v.vx, v.vz); if (vn < R.v && !(sp > R.v * 1.8 && vn > R.v * 0.45)) return false;
    breakProp(p, v.vx, v.vz, true); v.vx *= R.slow; v.vz *= R.slow;
    if (G.player && G.player.veh === v) G.shake = Math.max(G.shake, p.kind === 'bar' ? 0.32 : 0.16);
    return true;
  }
  // v36 가운데 기둥: 박으면 멈추지 않고 약하게 뒤로 튕겨 나감 — 기둥 가운데에서 바깥쪽으로, 다가온 속도의 30% + 1.5m/s (상자 3개라 0.25초에 한 번)
  //  피해는 다른 담과 같게(그대로 막힐 때처럼 (속도-4)² × crash × 0.35) · 그 차를 움직이는 기기에서만 (Veh.onBoxHit)
  const PIL = { e: 0.3, add: 1.5, min: 1.5 };
  function pillarHit(v, b) {
    const q = b.pillar; if (!q || !G.dm || !G.dm.derby || v.T.animal || G.time < (v.pilT || 0)) return false;
    let rx = v.pos.x - q.x, rz = v.pos.z - q.z; const d = Math.hypot(rx, rz) || 1; rx /= d; rz /= d;
    const vin = -(v.vx * rx + v.vz * rz); if (vin < PIL.min) return false;
    v.pilT = G.time + 0.25;
    const k = vin * (1 + PIL.e) + PIL.add; v.vx += rx * k; v.vz += rz * k; v.awake = true;
    if (v.w) v.w.y *= 0.5;   // 튕길 때 팽이처럼 돌지 않게
    const dmg = Math.max(0, vin - 4) ** 2 * v.T.crash * 0.35; if (dmg > 0) Veh.damage(v, dmg, null, 'crash');
    FX.puff(q.x + rx * q.r, v.pos.y + 0.8, q.z + rz * q.r, 0xc8c2b4, 0.9, 0.4, 1.8, 0.3); Audio.impact({ x: q.x + rx * q.r, y: v.pos.y + 0.8, z: q.z + rz * q.r }, false);
    if (v.driver && v.driver.isPlayer) G.shake = Math.max(G.shake, Math.min(0.5, 0.1 + vin * 0.025));
    return false;   // 차는 그대로 밖으로 밀려남 (이미 바깥으로 움직이므로 더 막지 않음)
  }
  function propsUpdate(dt) {
    if (!P) return;
    // 다시 생김: 근처(3.5m)에 차가 없을 때
    for (const p of P.list) {
      if (!p.broken || G.time < p.backT) continue;
      if (Veh.list.some((v) => Math.abs(v.pos.x - p.cx) < p.sx / 2 + 3.5 && Math.abs(v.pos.z - p.cz) < p.sz / 2 + 3.5)) { p.backT = G.time + 1; continue; }
      p.broken = false; p.b.y0 = p.y0; p.b.y1 = p.y1; show(p, true); FX.puff(p.cx, p.gy + 0.4, p.cz, 0xcfc8b8, 0.8, 0.5, 1.5, 0.2);
    }
    // 조각: 튀어 날아가 바닥에 눕고 5초 뒤 작아지며 사라짐
    const D2 = P.deb; if (!D2.live) return;
    let live = 0;
    for (let i = 0; i < D2.p.length; i++) {
      const q = D2.p[i]; if (!q || q.life <= 0) continue;
      q.life -= dt; if (q.life <= 0) { D2.im.setMatrixAt(i, ZERO); continue; }
      live++;
      if (!q.rest) {
        q.vy -= GRAVITY * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.rx += q.wx * dt; q.ry += q.wy * dt; q.rz += q.wz * dt;
        const g = groundAt(q.x, q.z, q.y + 0.3) + q.sy / 2;
        if (q.y < g) { q.y = g; if (q.vy < -2) { q.vy *= -0.3; q.vx *= 0.55; q.vz *= 0.55; q.wx *= 0.5; q.wy *= 0.5; q.wz *= 0.5; } else { q.rest = true; q.vx = q.vz = 0; } }
      }
      const s = Math.min(1, q.life * 1.5);
      _o.position.set(q.x, q.y - q.sy / 2, q.z);
      if (q.rest) _o.rotation.set(0, q.ry, 0); else _o.rotation.set(q.rx, q.ry, q.rz);
      _o.scale.set(q.sx * s, q.sy * s, q.sz * s); _o.updateMatrix(); D2.im.setMatrixAt(i, _o.matrix);
    }
    D2.im.instanceMatrix.needsUpdate = true; D2.live = live > 0;
  }
  function propsDispose() {
    if (!P) return;
    for (const p of P.list) { p.broken = false; p.b.y0 = p.y0; p.b.y1 = p.y1; }
    for (const M of [...P.ms.map((x) => x.m), P.deb.im]) { if (M.parent) M.parent.remove(M); M.material.dispose(); }
    P = null;
  }
  // 들이받기 피해 (08_vehicle.js vehVeh 가 부름): 다가오던 속도 vr(m/s)에서 2m/s 를 뺀 만큼의 1.5제곱 × 8 — 시속 30km 맞부딪힘 ≈ 세단 11%,
  //  60km ≈ 30% · 가벼운 쪽이 더(k) · 맞은 자리: 옆구리 ×1.5 · 뒤 ×1 · 앞(범퍼로 들이받음) ×0.55 · 같은 팀끼리는 없음 · 같은 두 차는 0.3초에 한 번
  const RAM = { k: 8, v0: 2, side: 1.5, rear: 1, front: 0.55 };
  function ramDmg(a, b, vr, ka, kb, nx, nz, fa, fb) {
    const da = a.driver || a.lastDriver, db = b.driver || b.lastDriver; if (!da || !db || da.team === db.team || vr <= RAM.v0) return;
    if ((a.ramW === b && G.time - a.ramT < 0.3) || (b.ramW === a && G.time - b.ramT < 0.3)) return;
    a.ramW = b; a.ramT = G.time; b.ramW = a; b.ramT = G.time;
    const base = RAM.k * Math.pow(vr - RAM.v0, 1.5);
    // n 은 b → a 쪽. a 에게 맞은 자리는 -n 방향, b 에게는 +n 방향
    //  v36 차종 특징: UAZ 옆구리 ×1.2 · 픽업 뒤 ×0.6 (짐칸) · 상대가 강철 범퍼면 ×2 · 오토바이가 받으면 ×0.6 — 받는 피해 배수(오토바이 · 범퍼)는 Veh.damage 가 (vehDmgK)
    const face = (f, dx, dz, t) => { const c = f[0] * dx + f[1] * dz; return c > 0.7 ? RAM.front : c < -0.7 ? (t === 'pickup' ? 0.6 : RAM.rear) : (t === 'uaz' ? 1.2 : RAM.side); };
    const fA = face(fa, -nx, -nz, a.type) * atkK(b), fB = face(fb, nx, nz, b.type) * atkK(a);
    // 같이 하기: 이 기기가 움직이는 차만 (다른 기기 차는 그 기기가 같은 맞부딪힘을 보고 스스로 다침)
    if (local(a)) Veh.damage(a, base * ka * 2 * fA * a.T.crash / 1.5, db, 'crash');
    if (local(b)) Veh.damage(b, base * kb * 2 * fB * b.T.crash / 1.5, da, 'crash');
    const pl = G.player && G.player.veh;
    if (pl === a || pl === b) { const hit = pl === a ? fB : fA, mine = pl === a ? fA : fB; if (vr > 7 && hit >= RAM.side && mine <= RAM.front && G.time - (RAM.tT || -9) > 1.5) { RAM.tT = G.time; HUD.toast('옆구리 들이받기!', 'ok'); } }
  }
  const derby = {
    tip: '차량 난투: 모두 차를 타고 싸웁니다. 적 차를 들이받아 부수세요 — 차가 터지면 탈락합니다. 초록 렌치로 수리하고, 먼저 15킬 하는 팀이 이깁니다.',
    startMsg: '적 차를 들이받으세요! 옆구리를 노리면 크게 부서집니다 · 초록 렌치 = 수리',
    respawnMsg: '새 차로 출발 — 2.5초 동안 보호됩니다',
    setup(S) {
      S.derby = true; S.vehLock = true; S.wallK = 0.35; S.bot = derbyBot; S.ramDmg = ramDmg; S.vehDmgK = vehDmgK;
      D = { picks: [], mines: new Map(), pads: [], q: false };
      for (const [x, z] of PADS) { const y = heightAt(x, z), g = padMesh(); g.position.set(x, y, z); G.scene.add(g); D.pads.push({ x, z, g }); }
      // 사람이 장착한 차량 스킨 모델은 미리 (운전석에 앉는 순간 처음 만들면 한 박자 멈춤 — 11_game.js 와 같음)
      for (const c of CHARS) if (c.vlook) for (const t in c.vlook) { const id = c.vlook[t]; if (id && VehModels.has(id)) try { VehModels.instance(t, id, c.evo && c.evo[id] ? c.evo[id] | 0 : 0); } catch (e) { console.warn(e); } }
      abHud(true);
      for (const [x, z] of PICKS) { const y = heightAt(x, z), g = wrenchMesh(y); g.position.set(x, y, z); G.scene.add(g); D.picks.push({ x, z, y, g, readyT: 0 }); }
      propsInit(); Veh.onBoxHit(propHit); Veh.onBoxHit(pillarHit);   // v36 부서지는 작은 장애물 · 가운데 기둥 튕김
    },
    spawnPen(sp) { let n = 0; for (const o of Veh.list) if (!o.dead && Math.hypot(o.pos.x - sp.x, o.pos.z - sp.z) < 5.5) n++; return n * 60; },
    spawn(c, sp) {
      const inv = c.inv; inv.weapons = [null, null, null]; inv.items = {}; inv.melee = null; inv.cur = 0; inv.gear = { helmet: null, vest: null, bag: null };
      c.swing = null; c.rl = null; c.cycle = null; c.nadeQ = null;
      const q = freeSpot(sp), v = makeCar(c, c.life || 0, q[0], q[1], sp.yaw);
      c.abReady = G.time + 1.5; c.dK0 = c.kills || 0; c.dStk = 0;
      if (!Veh.enter(c, v, 0)) { c.setVisibleGear(); return ''; }
      beacon(v, c.team);
      if (c.brain) { c.brain.dTgt = null; c.brain.dPick = null; c.brain.revT = 0; c.brain.slowT = 0; c.brain.flipT = 0; }
      c.setVisibleGear();
      const A = DCAR[v.type];
      return A ? `${v.T.name} · 능력 「${A.ab}」(${IS_TOUCH ? '능력 버튼' : 'Q'})` : `${v.T.name} (내구도 ${v.T.hp})`;
    },
    update(dt) {
      if (!D) return;
      propsUpdate(dt); extrasUpdate(dt);
      // 수리 렌치: 빙글빙글 · 차가 지나가면 수리
      for (const p of D.picks) {
        const on = G.time >= p.readyT; p.g.visible = on; if (!on) continue;
        const k = p.g.userData.key; k.rotation.y += dt * 2.2; k.position.y = 1.4 + Math.sin(G.time * 2.6 + p.x) * 0.18;
        p.g.userData.ring.material.opacity = 0.25 + 0.15 * Math.sin(G.time * 4);
        for (const v of Veh.list) {
          if (v.dead || !v.driver || !v.driver.alive || !own(v.driver)) continue;
          if (Math.hypot(v.pos.x - p.x, v.pos.z - p.z) > PK.r || Math.abs(v.pos.y - p.y) > 3) continue;
          if (v.hp >= v.T.hp * 0.98 && !(v.burnT > 0)) continue;   // 멀쩡한 차는 그냥 지나감 (렌치를 남겨 둠)
          const was = v.burnT > 0;
          const hk = v.type === 'sedan' ? 0.6 : PK.heal;   // v36 세단 특징: 정비가 쉬움
          v.burnT = 0; v.hp = Math.min(v.T.hp, Math.max(v.hp, 0) + v.T.hp * hk); v.smokeT = 0;
          p.readyT = G.time + PK.back; if (G.net) Net.ev({ k: 'dmx', w: D.picks.indexOf(p) });
          if (v.driver.isPlayer) { HUD.toast(was ? `불을 끄고 수리했습니다! 내구도 +${Math.round(hk * 100)}%` : `수리 — 내구도 +${Math.round(hk * 100)}%`, 'ok'); Audio.ui(); }
          break;
        }
      }
      // 차: 팀 색 표시등 · 터진 차는 7초 뒤 치움 · 담을 넘어 나간 차는 부숨
      for (const v of Veh.list.slice()) {
        if (v.dead) {
          dropBeacon(v);
          if (!v.seats.some(Boolean)) { v.goneT = v.goneT || G.time + 7; if (G.time > v.goneT) { FX.puff(v.pos.x, v.pos.y + 0.8, v.pos.z, 0x2a2724, 2.2, 1.4, 2.6, 2.4); Veh.remove(v); } }
          continue;
        }
        if (!local(v)) { v.emptyT = 0; continue; }   // 다른 기기가 움직이는 차는 그 기기가 정리
        if (!v.seats.some(Boolean) && !v.dead && v.derbyTeam !== undefined && !(v.burnT > 0)) { v.emptyT = v.emptyT || G.time + 3; if (G.time > v.emptyT) Veh.damage(v, 1e6, v.lastHitBy, 'crash'); }   // 주인 없는 차 (나가기 등)
        else v.emptyT = 0;
        if ((Math.abs(v.pos.x) > 49 || Math.abs(v.pos.z) > 49) && !(v.burnT > 0)) Veh.damage(v, 1e6, v.lastHitBy, 'crash');
      }
      // 이 기기 캐릭터가 살아 있는데 차가 없음(다시 들어온 직후 · 타기 실패): 1초 뒤 그 자리에 차를 줌
      for (const c of CHARS) {
        if (!own(c) || !c.alive || c.veh) { c.noCarT = 0; continue; }
        c.noCarT = (c.noCarT || 0) + dt; if (c.noCarT < 1) continue;
        c.noCarT = 0; const v = makeCar(c, c.life || 0, c.pos.x, c.pos.z, c.yaw || 0);
        if (Veh.enter(c, v, 0)) { beacon(v, c.team); c.setVisibleGear(); } else Veh.remove(v);
      }
    },
    dispose() {
      if (D) for (const p of D.picks) { if (p.g.parent) p.g.parent.remove(p.g); p.g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
      for (const v of Veh.list) { dropBeacon(v); if (v.plow) { if (v.plow.parent) v.plow.parent.remove(v.plow); v.plow = null; } }
      propsDispose();
      if (D) { for (const m of [...D.mines.values()]) delMine(m, false); for (const p of D.pads) { if (p.g.parent) p.g.parent.remove(p.g); p.g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); } }
      abHud(false);
      D = null;
    },
    get picks() { return D ? D.picks : []; },
    get mines() { return D ? [...D.mines.values()] : []; },
    DCAR, DCAR_KEYS, myCar, useAb, useAb2,
    // v36 같이 하기: 다른 기기 캐릭터의 상태 (charNet) — 차 번호 vn 의 차가 이 목숨(life)의 차가 아니면 새로 만든다 (그 뒤 10_net.js 가 태움)
    netCar(c, vn, life, a) {
      if (!D || vn !== c.id || !Number.isInteger(life) || life < 1 || !Number.isFinite(a[1]) || !Number.isFinite(a[3])) return;
      const o = Net.vehAt(vn); if (o && o.lifeTag === life && !(o.dead && !(o.smokeT > 27))) return;   // 같은 목숨인데 이 기기에서만 부서진 차(주인 기기에선 멀쩡 — 받은 상태가 차에 탄 채 살아 있음)도 새로
      if (o) for (const r of o.seats) if (r && !own(r)) Veh.exit(r, true, true);
      const v = makeCar(c, life, clamp(a[1], -46, 46), clamp(a[3], -46, 46), Number.isFinite(a[4]) ? a[4] : 0);
      beacon(v, c.team);
    },
    onNet(e) {
      if (D && Number.isInteger(e.w) && D.picks[e.w]) D.picks[e.w].readyT = G.time + PK.back;
      if (Number.isInteger(e.ab)) { const c = chOf(e.ab); if (c && !own(c) && c.veh) useAb(c, true); }   // 다른 기기 사람 · 봇이 능력을 씀 (효과 · 범퍼 피해)
      if (Number.isInteger(e.ab2)) { const c = chOf(e.ab2); if (c && !own(c) && c.veh) useAb2(c, true); }   // v36.2 두 번째 능력 (범위 피해는 이 기기 차만)
      if (Array.isArray(e.sl) && e.sl.length === 4 && e.sl.every(Number.isFinite) && Math.abs(e.sl[1]) < 60 && Math.abs(e.sl[3]) < 60) { const c = chOf(e.sl[0]); if (c && !own(c)) slam(c, e.sl[1], e.sl[2], e.sl[3], false); }   // 오토바이 덮치기 착지
      if (Array.isArray(e.mn) && e.mn.length === 4 && e.mn.every(Number.isFinite) && Math.abs(e.mn[1]) < 48 && Math.abs(e.mn[2]) < 48) addMine(e.mn[0], e.mn[1], e.mn[2], e.mn[3]);   // 기름통을 놓음
      if (Number.isFinite(e.mb) && D && D.mines.has(e.mb)) boomMine(D.mines.get(e.mb), false);   // 기름통이 터짐 (밟은 차의 기기가 알림)
      if (P && Number.isInteger(e.b) && P.list[e.b]) breakProp(P.list[e.b], Number.isFinite(e.x) ? e.x : 0, Number.isFinite(e.z) ? e.z : 0, false);   // 다른 기기 차가 장애물을 부숨
    },
  };

  const MODES = { brawl, derby };
  return { get: (type) => MODES[type] || null, brawl, derby, botNade, MELEES, NADES };
})();
