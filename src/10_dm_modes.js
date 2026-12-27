// ============================================================
// 10_dm_modes.js — v35 새 모드 두 가지 (10_dm.js 데스매치 틀 위에 규칙만 얹음: 팀 · 점수 · 부활 · 결과 화면은 그대로)
//  · 난투전(brawl): 총 없음. 부활할 때마다 무작위 근접 무기(식칼·마체테·프라이팬·쇠지렛대) + 투척 무기 2개
//    투척 무기는 9초마다 하나씩 채워짐(최대 3개 · 세열·충격·화염병이 많고 섬광·연막은 가끔) · 방어구 없음 · 35킬 먼저(v37 — 예전 30) · 최대 8분
//    봇: 적이 보이면 곧장 달려들어 휘두르고, 5~24m 면 거리에 맞는 투척 무기를 던진다 (기본 판단은 맨손이면 싸움을 피함 → 여기서 대신 판단)
//  · 차량 난투(derby): v44 8 대 8 · 경기장 3곳(02_world_derby.js bowl · quarry · icelake — 경기장마다 효과)에서 모두 차(또는 말 · 자전거)를 타고 시작 — 차가 곧 목숨
//    내릴 수 없음(G.dm.vehLock · 08_vehicle.js exit) · 탄 사람은 다치지 않고 차가 대신 맞음(06_combat.js applyDamage) — 차가 터지면 탈락
//    들이받힌 차를 부순 사람 = 마지막으로 들이받은 다른 팀 운전자 (08_vehicle.js vehVeh → lastHitBy) · 담·장애물에 박힌 피해는 35%만(G.dm.wallK)
//    부활하면 새 차(세단·픽업·UAZ 중 무작위) · 2.5초 보호(v.prot) · 차 지붕에 팀 색 표시등 · 터진 차는 7초 뒤 치움
//    수리 렌치 10곳: 차로 지나가면 내구도 +40% (불붙은 차도 살아남) · 20초 뒤 다시 생김 · 30킬 먼저 · 최대 10분 (v44 — 예전 4곳 · 15킬 · 8분)
//    v44 발사대(점프대) 6곳: 밟으면 앞으로 높이 쏘아 올림 — 내려앉을 때까지 낙하 피해 없음 · 얼음 구멍: 빠지면 물에서 튀어 나와 꽁꽁 얼어붙음(아군이 들이받으면 풀림) · 모습은 10_dm_derbyfx.js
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
    const key = new THREE.Mesh(DFX.merge([new THREE.BoxGeometry(0.22, 1.1, 0.12), new THREE.BoxGeometry(0.16, 0.38, 0.12).translate(-0.2, 0.68, 0), new THREE.BoxGeometry(0.16, 0.38, 0.12).translate(0.2, 0.68, 0), new THREE.BoxGeometry(0.56, 0.16, 0.12).translate(0, 0.52, 0)]), m);
    key.rotation.z = 0.5; key.position.y = 1.4; g.add(key);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.0, 32).rotateX(-Math.PI / 2), m2); ring.position.y = 0.06; g.add(ring);
    g.userData.key = key; g.userData.ring = ring; g.position.y = y;
    return g;
  }
  function beacon(v, team) {
    if (v.beacon) return;
    const T = v.T, mat = new THREE.MeshBasicMaterial({ color: TEAM_COL[team] });
    if (v.type === 'moto' || v.type === 'horse' || v.type === 'bike') {   // v36 오토바이 · v37 말: 지붕이 없어 뒤에 꽂은 작은 팀 색 깃발 (사람 어깨 뒤에 떠 있던 판 대신)
      const b = new THREE.Group(), pole = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.0, 0.035), new THREE.MeshBasicMaterial({ color: 0x2a2a2a })), fl = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.42), mat);
      pole.position.y = 0.5; fl.position.set(0, 0.86, -0.21); b.add(pole); b.add(fl); b.position.set(0, v.type === 'horse' ? 1.55 : 0.75, T.zc - T.hl + (v.type === 'horse' ? 0.3 : 0.12)); v.P.root.add(b); v.beacon = b; return;
    }
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.2, 0.36), mat);
    b.position.set(0, T.H + 0.1, T.zc - 0.1); v.P.root.add(b); v.beacon = b;   // 지붕 위 팀 색 표시등
  }
  function dropBeacon(v) { if (v.beacon) { if (v.beacon.parent) v.beacon.parent.remove(v.beacon); v.beacon.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); v.beacon = null; } }
  // 출발 자리: 그 자리 근처(좌우 4.5m 씩)에서 다른 차와 6m 넘게 떨어진 곳
  function freeSpot(sp) {
    for (const dx of [0, 4.5, -4.5, 9, -9, 13.5, -13.5]) {
      const x = clamp(sp.x + dx, -AH() + 8, AH() - 8), z = sp.z;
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
    // v37 관중 선물: 가까이(28m) 떨어진 것 — 수리는 다쳤을 때만
    if (D && D.gifts.size) { let bq = null, bd = 28; for (const q of D.gifts.values()) { if (!q.land || (q.kind === 'fix' && hp > 0.75)) continue; const d = Math.hypot(q.x - v.pos.x, q.z - v.pos.z); if (d < bd) { bd = d; bq = q; } } if (bq) { b.dPick = bq; b.dTgt = null; b.target = null; return true; } }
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
      tx = clamp(o.pos.x + o.vx * lead, -AH() + 3, AH() - 3); tz = clamp(o.pos.z + o.vz * lead, -AH() + 3, AH() - 3); ram = true;
    } else { const a = G.time * 0.25 + c.id, rr = AH() * 0.45; tx = Math.cos(a) * rr; tz = Math.sin(a) * rr; }   // 상대가 없으면 가운데를 돎
    // v44 자전거는 들이받으면 손해: 두 능력이 다 식는 동안엔 상대 둘레 15m 를 돌며 때를 기다림 (v44.2 하나라도 쓸 수 있으면 바로 겨눔)
    if (ram && v.type === 'bike' && !abOn(v) && G.time < (c.abReady || 0) - 0.4 && G.time < (c.ab2Ready || 0) - 0.4 && Math.hypot(tx - v.pos.x, tz - v.pos.z) < 24) { const a = Math.atan2(v.pos.x - o.pos.x, v.pos.z - o.pos.z) + (c.id % 2 ? 0.7 : -0.7); tx = clamp(o.pos.x + Math.sin(a) * 15, -AH() + 5, AH() - 5); tz = clamp(o.pos.z + Math.cos(a) * 15, -AH() + 5, AH() - 5); ram = false; }
    // v37 위험 지대(용암 · 얼음 구멍 — v44 여러 곳): 가는 길이 지나가면 옆으로 돌아감 (적을 밀어 넣는 건 그대로 — 지대 바로 밖의 적은 겨눔) · 가장 먼저 만나는 곳부터
    if (D && D.hz.length) {
      const ax = tx - v.pos.x, az = tz - v.pos.z, L2 = ax * ax + az * az || 1; let bs = 2, bx = 0, bz = 0;
      for (const { Z } of D.hz) {
        const dz = Math.hypot(v.pos.x - Z.x, v.pos.z - Z.z); if (dz < Z.r + 2.5) { bs = -1; bx = v.pos.x + (v.pos.x - Z.x) / (dz || 1) * 12; bz = v.pos.z + (v.pos.z - Z.z) / (dz || 1) * 12; break; }
        const s = clamp(((Z.x - v.pos.x) * ax + (Z.z - v.pos.z) * az) / L2, 0, 1); if (s >= bs || s <= 0 || s >= 1) continue;
        const cx = v.pos.x + ax * s - Z.x, cz = v.pos.z + az * s - Z.z, cd = Math.hypot(cx, cz), tin = Math.hypot(tx - Z.x, tz - Z.z) < Z.r + 1; if (cd >= Z.r + 3 || (ram && !tin && s > 0.85)) continue;
        const nx = cd > 0.1 ? cx / cd : -az / Math.sqrt(L2), nz = cd > 0.1 ? cz / cd : ax / Math.sqrt(L2); bs = s; bx = Z.x + nx * (Z.r + 7); bz = Z.z + nz * (Z.r + 7);
      }
      if (bs < 2) { tx = bx; tz = bz; ram = false; }
    }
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
    const abK = (P.ab || 0.3) * dt * (v.type === 'bike' ? 8 : 4);   // v44.2 자전거는 능력으로만 싸우니 봇도 더 빨리 씀
    if (G.time >= (c.abReady || 0) && Math.random() < abK) {
      const t = v.type;
      if (t === 'sedan' && ram && ae < 0.22 && dReal > 10 && dReal < 30) useAb(c);
      else if (t === 'uaz' && ram && ae < 0.35 && dReal < 14) useAb(c);
      else if (t === 'pickup' && sp > 6) { for (const x of Veh.list) { const dr = x.driver; if (x === v || x.dead || !dr || dr.team === c.team) continue; const dx = x.pos.x - v.pos.x, dz = x.pos.z - v.pos.z, dd = Math.hypot(dx, dz); if (dd < 20 && Math.abs(angleDiff(v.yaw, Math.atan2(dx, dz))) > 2.1) { useAb(c); break; } } }
      else if (t === 'moto') { for (const x of Veh.list) { const dr = x.driver; if (x === v || x.dead || !dr || dr.team === c.team) continue; const dx = v.pos.x - x.pos.x, dz = v.pos.z - x.pos.z, dd = Math.hypot(dx, dz), cl = (x.vx * dx + x.vz * dz) / (dd || 1); if (dd < 7 && cl > 6) { useAb(c); break; } } }
      else if (t === 'horse' && ram && ae < 0.5 && dReal < 28) useAb(c);   // v37 중세기사: 들이받으러 갈 때
      else if (t === 'bike' && ((ram && ae < 0.35 && dReal < 20) || (v.hp < v.T.hp * 0.5 && dReal < 10))) useAb(c);   // v44 유령 페달: 꿰뚫고 지나가기 · 도망
      else if (t === 'buggy' && sp > 8) { for (const x of Veh.list) { const dr = x.driver; if (x === v || x.dead || !dr || dr.team === c.team) continue; const dd = Math.hypot(x.pos.x - v.pos.x, x.pos.z - v.pos.z); if (dd < 16) { useAb(c); break; } } }   // 모래 폭풍: 적 사이를 지나갈 때
      else if (t === 'coupe') { for (const x of Veh.list) { const dr = x.driver; if (x === v || x.dead || !dr || dr.team === c.team || ghost(x)) continue; if (Math.hypot(x.pos.x - v.pos.x, x.pos.z - v.pos.z) < 5.6) { useAb(c); break; } } }   // 도넛 스핀: 붙었을 때
    }
    // v36.2 두 번째 능력: 긴급 수리(내구도 45% 아래) · 지면 강타(적 차 6m 안) · 고철 산탄(뒤 14m 부채꼴에 적) · 번개 질주(곧게 겨눴고 6~22m)
    if (G.time >= (c.ab2Ready || 0) && Math.random() < abK) {
      const t = v.type, foe = (f) => { for (const x of Veh.list) { const dr = x.driver; if (x === v || x.dead || !dr || dr.team === c.team) continue; const dx = x.pos.x - v.pos.x, dz = x.pos.z - v.pos.z, dd = Math.hypot(dx, dz); if (f(dx, dz, dd)) return true; } return false; };
      if (t === 'sedan' && (v.hp < v.T.hp * 0.45 || G.time < (v.stunT || 0) || G.time < (v.dzT || 0) || G.time < (v.fireT || 0))) useAb2(c);   // v37.4 감전 · 기절 · 불도 끔
      else if (t === 'uaz' && foe((dx, dz, dd) => dd < 6)) useAb2(c);
      else if (t === 'pickup' && foe((dx, dz, dd) => dd < 14 && Math.abs(angleDiff(v.yaw, Math.atan2(dx, dz))) > 2.4)) useAb2(c);
      else if (t === 'moto' && ram && ae < 0.25 && dReal > 6 && dReal < 22) useAb2(c);
      else if (t === 'bike' && foe((dx, dz, dd) => dd < 17 && Math.abs(angleDiff(v.yaw, Math.atan2(dx, dz))) < 0.5)) useAb2(c);   // v44
      else if (t === 'buggy' && !(v.fly) && hookTarget(c, v)) useAb2(c);
      else if (t === 'coupe' && ram && ae < 0.22 && dReal > 8 && dReal < 36) useAb2(c);
      else if (t === 'horse') { const tg = arrowTarget(c, v); if (tg && tg.veh && Math.hypot(tg.veh.pos.x - v.pos.x, tg.veh.pos.z - v.pos.z) > 8) useAb2(c); }   // v37.1 천둥 창: 앞쪽에 적이 있으면
    }
    return true;
  }
  // ---- v36 차 고르기 · 차종별 특징과 능력 (로비에서 고름 SETTINGS.dcar → 외형 묶음 look.dc 로 파티원 · 매칭 상대에게도) ----
  //  능력: PC Q(또는 E) · 휴대폰 화면 오른쪽 능력 버튼 · 쓰면 'dmx' {ab} 로 모두에게 (보이는 효과 · 강철 범퍼 피해 계산)
  //  니트로 · 점프는 차를 움직이는 기기에서 속도만 바꿈(상태로 전해짐) · 기름통은 놓은 기기가 알리고, 밟은 차의 기기가 터뜨려 알림 → 기기마다 자기 차만 피해
  const DCAR = {
    sedan: { role: '균형형', ab: '니트로', abD: '3초 동안 푸른 충격파와 함께 크게 가속 · 최고 속도 +55% · 니트로 중 들이받는 힘 ×1.6', cd: 9, dur: 3, ab2: '긴급 수리', ab2D: '내구도 +40% 바로 회복 · 불 · 감전 · 기절을 끔 · 3초 동안 수리 보호막(받는 피해 절반)', cd2: 20, dur2: 0.6, trait: '정비가 쉽고 단단함 — 받는 피해 ×0.74 · 들이받는 힘 ×1.15 · 수리 렌치로 60% 회복 (다른 차 40%)', col: 0x4fc3ff, dk: 0.74, atk: 1.15 },
    uaz: { role: '돌격형', ab: '강철 범퍼', abD: '4초 동안 들이받는 피해 ×2 · 받는 피해 ×0.45 · 범퍼로 세게 받은 적 차는 0.8초 기절', cd: 13, dur: 4, ab2: '지면 강타', ab2D: '땅을 내리찍어 11m 안 적 차를 띄우고 밀쳐 냄 (가까울수록 큰 피해 · 최대 360) · 맞은 차 0.9초 기절', cd2: 14, dur2: 0.5, trait: '무겁고 튼튼함 — 옆구리를 받혀도 ×1.2 (다른 차 ×1.5)', col: 0xffb13d, dk: 1 },
    pickup: { role: '함정형', ab: '기름통 투하', abD: '짐칸에서 기름통을 떨굼 — 적 차가 닿으면 폭발(최대 520)하고 불바다 · 맞은 차는 3초 동안 불탐 (4개까지 · 30초)', cd: 6, dur: 0, ab2: '고철 산탄', ab2D: '짐칸에서 뒤로 불붙은 고철을 쏨 — 뒤 18m 부채꼴의 적 차에 피해(최대 360) · 크게 느려짐 · 2초 동안 불탐', cd2: 10, dur2: 0.4, trait: '짐칸이 받쳐 줌 — 받는 피해 ×0.85 · 들이받는 힘 ×1.15 · 뒤를 받혀도 ×0.6 (다른 차 ×1)', col: 0xff5a3d, dk: 0.85, atk: 1.15 },
    horse: { role: '기사형', ab: '중세기사', abD: '6초 동안 말과 내가 철갑을 두르고 창을 듦 — 속도 +45% · 들이받는 힘 ×2.3 · 받는 피해 -40%', cd: 16, dur: 6, ab2: '천둥 창', ab2D: '창을 들어 번개를 모아 앞쪽 60m 안의 적에게 던짐 — 벼락 900 피해 · 1.8초 감전 · 충격파 · 둘레 적 2대에게 연쇄 번개 (중세기사 중이면 「천둥 강림」: ×1.25 · 연쇄 4대)', cd2: 18, dur2: 0.5, trait: '느리고 내구도는 오토바이보다 조금 낮지만 들이받는 힘이 셈(×1.6) · Space 점프 · 쓰러질 때 「최후의 돌격」 3.5초 무적 — 그 사이 처치하면 다시 일어섬', col: 0xe0b45a, dk: 0.23 },
    moto: { dk: 0.3, role: '기동형', ab: '점프 덮치기', abD: '높이 뛰어 들이받기를 피하고(공중에선 받는 피해 ¼), 내려앉는 자리 6m 에 충격파', cd: 6, dur: 0.9, ab2: '번개 질주', ab2D: '1.5초 동안 초록 번개를 두르고 시속 200km 가까이 순간 가속 · 무적 · 들이받는 힘 3배 — 지나간 자리에 「번개 자국」(닿은 적 차 피해 90 · 감전) · 끝날 때 「천둥 폭음」 6m 충격파', cd2: 10, dur2: 1.5, trait: '가장 빠르고 작음 — 받는 피해 ×0.3 · 들이받는 힘 ×0.85', col: 0x7dff7a },
  };
  // v44 새 차 셋 (배틀로얄에 새로 나온 자전거 · 버기 · 2인승 세단 — BRDM 은 너무 단단해 뺌)
  Object.assign(DCAR, {
    bike: { role: '교란형', ab: '유령 페달', abD: '2.5초 동안 반투명 유령 — 적 차를 그대로 통과 · 속도 ×1.8 · 들이받기와 천둥 창이 통하지 않음 · 스친 적 차는 「타이어 펑크」(피해 340 · 3.5초 동안 속도 절반)', cd: 7, dur: 2.5, ab2: '따르릉 충격음', ab2D: '커다란 종소리를 앞으로 쏨 — 앞 20m 부채꼴의 적 차에 피해(최대 380 · 펑크 난 차에는 ×1.5) · 크게 밀쳐 냄 · 2초 동안 핸들이 거꾸로', cd2: 10, dur2: 0.5, trait: '가장 작고 느리고 가벼움 · 3초 동안 안 맞으면 내구도가 저절로 회복 · 부서져도 폭발하지 않음', col: 0xa98bff, dk: 0.12 },
    buggy: { role: '사냥꾼형', ab: '모래 폭풍', abD: '4초 동안 속도 +25% · 달린 자리에 모래 구름 — 안에 든 적은 앞이 안 보이고 속도 절반 · 초마다 피해 60', cd: 10, dur: 4, ab2: '작살 윈치', ab2D: '앞 35m 안의 적 차에 작살을 쏘아 내 앞으로 끌어당김 — 피해 300 · 0.6초 기절', cd2: 12, dur2: 0.5, trait: '가속이 가장 빠름 · 얼음에서 덜 미끄러짐 · 용암 피해 절반', col: 0xe8c07a, dk: 0.42 },
    coupe: { role: '속공형', ab: '도넛 스핀', abD: '제자리에서 0.9초 동안 두 바퀴 — 6.5m 안 적 차에 피해(최대 280) · 도는 동안 받는 피해 -70% · 끝나면 앞으로 튀어 나감', cd: 7, dur: 0.9, ab2: '잔상 질주', ab2D: '빛으로 된 내 차 둘이 양옆에서 45m 를 달려 나감 — 적 차에 닿으면 폭발(피해 380 · 차마다 한 번) · 나는 2초 동안 속도 +30%', cd2: 14, dur2: 2, trait: '빠를수록 들이받는 힘이 셈 (최고 속도에서 ×1.4) · 얼음에서 더 미끄러짐', col: 0xff4fb0, dk: 0.46 },
  });
  // v44.2 균형 (봇 경기로 잰 처치 ÷ 탈락: 말 1.8 · UAZ 1.6 … 자전거 0.2~0.4): 자전거 유령 페달 · 충격음 강하게 + 펑크 연계 · 말 천둥 창 1200 → 900 · 들이받기 낮춤 · UAZ 조금 낮춤 · 오토바이 · 버기 · 2인승 세단 조금 단단하게
  const DCAR_KEYS = ['sedan', 'uaz', 'pickup', 'moto', 'horse', 'bike', 'buggy', 'coupe'];
  const BOT_CARS = [['sedan', 3], ['pickup', 2.4], ['uaz', 2.4], ['moto', 1.5], ['horse', 1.4], ['bike', 1.1], ['buggy', 2.4], ['coupe', 2.4]];   // v37 말 · v44 새 차 셋
  const myCar = () => (DCAR[SETTINGS.dcar] ? SETTINGS.dcar : 'sedan');
  const abOn = (v) => !!v && G.time < (v.abT || 0);
  // 받는 피해 배수 (08_vehicle.js damage — 그 차를 움직이는 기기에서): 오토바이 작은 차체 · 강철 범퍼
  //  v36.2 오토바이 ×0.32 · v44.2 ×0.3 (예전 ×0.55 — 세단과 맞부딪히면 한두 번에 터졌다) · 점프 덮치기로 떠 있는 동안 ×0.25 · 번개 질주 중 0 (무적)
  const ab2On = (v) => !!v && G.time < (v.ab2T || 0);
  function vehDmgK(v, at, cause) { if (v.derbyTeam === undefined) return 1; if (v.driver && v.driver.isPlayer && Dev.cheat('god')) return 0;   /* v37.5 개발자 무적: 내 차도 */ if (v.type === 'horse') return G.time < (v.lsT || 0) ? 0 : DCAR.horse.dk * (cause === 'crash' ? HORSE_RAMK : 1) * (abOn(v) ? KN.take : 1); let k = (DCAR[v.type] && DCAR[v.type].dk) || 1; if (v.type === 'uaz' && abOn(v)) k *= BUMP.take; if (v.type === 'bike' && cause === 'crash') k *= 0.6; if (v.dn) k *= DON.take; if (v.frzT > G.time && cause === 'crash') k *= FRZ.take;   /* v44 자전거 · 도넛 스핀 · 꽁꽁 언 차 */ if (G.time < (v.shT || 0)) k *= 0.5; if (v.type === 'moto' && v.slamArm) k *= 0.25; if (v.type === 'moto' && ab2On(v)) k = 0; return k; }   // v37.4 세단 · UAZ · 픽업 단단해짐(dk) · 세단 수리 보호막
  // 들이받는 힘 배수 (상대 차 o 가 줌)
  const atkK = (o) => ((DCAR[o.type] && DCAR[o.type].atk) || 1) * (o.type === 'coupe' ? 1 + 0.4 * clamp(Math.abs(o.f || 0) / o.T.vmax, 0, 1) : 1) * (o.type === 'sedan' && abOn(o) ? NITRO.atk : 1) * (o.type === 'uaz' && abOn(o) ? BUMP.atk : 1) * (o.type === 'moto' ? (ab2On(o) ? 3 : 0.85) : 1) * (o.type === 'horse' ? (G.time < (o.lsT || 0) ? LS.atk : abOn(o) ? KN.atk : HORSE_ATK) : 1);   // v37 말: 가볍지만 창끝 · v37.1 더 세게 (v44.2 평소 ×1.6 · 중세기사 ×2.3 · 최후의 돌격 ×2.8)
  // v37.4 세단 · UAZ · 픽업 강화 (말 · 오토바이가 너무 셌음): 니트로 ×1.55 속도 · 들이받기 ×1.6 · 강철 범퍼 ×2.2 (v44.2 ×2) · 받는 피해 ×0.45 · 범퍼로 받으면 기절
  const NITRO = { spd: 1.55, push: 17, atk: 1.6 }, BUMP = { atk: 2, take: 0.45, dz: 0.8, v: 6 }, SHIELD = { dur: 3 }, FIRE = { mine: 3, scrap: 2 };
  // 기절 (UAZ — 주황 지직): 감전처럼 거의 못 움직임 · 모양은 모든 기기, 느려짐은 그 차를 움직이는 기기 (horseUpdate)
  const daze = (v, d) => { v.dzT = Math.max(v.dzT || 0, G.time + d); };
  // 둘레 적 차 모두에 (모든 기기 — 모양 · 불 피해는 horseUpdate 가 그 차 기기에서만): f(o, dx, dz, d) 가 true 인 차
  function eachFoe(x, z, R, team, f) { for (const o of Veh.list) { if (o.dead || o.derbyTeam === undefined || o.derbyTeam === team) continue; const dx = o.pos.x - x, dz = o.pos.z - z, d = Math.hypot(dx, dz); if (d <= R) f(o, dx, dz, d); } }
  const burn = (o, dur, by) => { o.fireT = Math.max(o.fireT || 0, G.time + dur); o.fireBy = by; };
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
    if (t === 'sedan') { Audio.impact && Audio.impact({ x: v.pos.x - fx * 2, y: v.pos.y + 0.6, z: v.pos.z - fz * 2 }, false); Audio.explosion({ x: v.pos.x, y: v.pos.y, z: v.pos.z }, 0.25);   // v37.4 출발할 때 푸른 충격파
      const gy = groundAt(v.pos.x, v.pos.z, v.pos.y); shockRing(v.pos.x, gy, v.pos.z, 6, 0x3aa8ff); sonicRing(v.pos.x + fx * (T.hl + 1), v.pos.y + 0.8, v.pos.z + fz * (T.hl + 1), v.yaw, 3, 0x6fd8ff);
      for (let k = 0; k < 8; k++) FX.puff(v.pos.x - fx * (T.hl + rnd(0, 1.5)) + rnd(-0.6, 0.6), v.pos.y + 0.5, v.pos.z - fz * (T.hl + rnd(0, 1.5)) + rnd(-0.6, 0.6), k % 2 ? 0x6fd8ff : 0xffa040, 0.7, 0.3, 1.8, 0.3); }
    if (t === 'uaz') { FX.puff(v.pos.x + fx * (T.hl + 0.4), v.pos.y + 0.8, v.pos.z + fz * (T.hl + 0.4), 0xffb13d, 1.2, 0.35, 1.8, 0.2); Audio.impact && Audio.impact({ x: v.pos.x, y: v.pos.y + 1, z: v.pos.z }, false); }
    if (t === 'horse') { knightOn(v); FX.puff(v.pos.x, v.pos.y + 1.5, v.pos.z, 0xe0e6ee, 1.4, 0.5, 2, 0.6); Audio.vehDoor && Audio.vehDoor(true); }   // v37 중세기사: 철갑 (끝나면 horseUpdate 가 벗김)
    const c = v.driver; if (!c) return;
    if (t === 'bike') ghostStart(c, v);   // v44
    if (t === 'buggy') { v.sdN = 0; sonicRing(v.pos.x + fx * 2.4, v.pos.y + 0.9, v.pos.z + fz * 2.4, v.yaw, 2.6, 0xffd890); Audio.derby && Audio.derby('sand', v.pos); }
    if (t === 'coupe') donutStart(c, v);
  }
  function useAb(c, net) {
    const v = c.veh; if (!v || v.dead || c.seat !== 0 || v.derbyTeam === undefined) return false;
    const t = v.type, A = DCAR[t]; if (!A) return false;
    if (!net) { if (G.time < (c.abReady || 0) || v.burnT > 0 && t !== 'sedan' || v.dip || v.frzT > G.time || (t === 'coupe' && !v.onGround)) return false; c.abReady = G.time + A.cd; }   // v44 물에 빠지거나 언 동안은 못 씀 · 도넛은 땅에서만
    if (t === 'moto' && !net) { if (!v.onGround) { c.abReady = G.time + 0.3; return false; } v.vy = 8.6; const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw); v.vx += fx * 4; v.vz += fz * 4; v.onGround = false; v.awake = true; v.slamArm = true; v.slamT0 = G.time; }
    if (t === 'pickup' && !net) dropMine(c, v);
    if (t === 'horse' && !net) { const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw); v.vx += fx * KN.kick; v.vz += fz * KN.kick; v.awake = true; }   // 돌격 시작: 앞으로 박차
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
  const SHOCK = { R: 11, dmg: 360, lift: 7, push: 12, dz: 0.9 };   // UAZ 지면 강타 (v37.4 9m · 260 → 11m · 360 · 기절)
  const SCRAP = { R: 18, dmg: 360, cos: Math.cos(0.62) };   // 픽업 고철 산탄 (뒤 ±35° · v37.4 16m · 280 → 18m · 360 · 불)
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
    if (!net && (v.dip || (v.frzT > G.time && t !== 'sedan'))) return false;
    if (!net && t === 'buggy') {   // v44 작살 윈치: 과녁은 쏜 기기가 골라 알림 ('hk') · 과녁이 없으면 쓰지 않은 것으로
      if (G.time < (c.ab2Ready || 0)) return false; const tg = hookTarget(c, v);
      if (!tg) { if (c.isPlayer) HUD.toast('앞쪽 35m 안에 걸 적이 없습니다', 'info'); c.ab2Ready = G.time + 0.5; return false; }
      c.ab2Ready = G.time + A.cd2; hookFire(c, tg.id); if (G.net) Net.ev({ k: 'dmx', hk: [c.id, tg.id] }); if (c.isPlayer) HUD.toast(`${A.ab2}!`, 'ok'); return true;
    }
    if (!net) { if (G.time < (c.ab2Ready || 0)) return false; c.ab2Ready = G.time + A.cd2; }
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), T = v.T;
    v.ab2T = G.time + A.dur2;
    if (t === 'sedan') {
      if (!net) { v.burnT = 0; v.hp = Math.min(T.hp, Math.max(0, v.hp) + T.hp * 0.4); }
      v.shT = G.time + SHIELD.dur; v.fireT = 0; v.stunT = 0; v.dzT = 0; v.punT = 0; v.rvT = 0; if (v.frzT > 0) thaw(v, false);   // v37.4 수리 보호막 3초 (받는 피해 절반) · 불 · 감전 · 기절을 끔
      FX.puff(v.pos.x, v.pos.y + 1.2, v.pos.z, 0x5dff8a, 1.6, 0.6, 2, 0.8); FX.puff(v.pos.x, v.pos.y + 0.8, v.pos.z, 0xffffff, 1.1, 0.4, 1.6, 0.5);
      Audio.ui && c.isPlayer && Audio.ui();
    } else if (t === 'uaz') {
      v.vy = Math.max(v.vy, 2.2);
      slamFx(v.pos.x, v.pos.y, v.pos.z, SHOCK.R, 0xffb13d);
      const n = areaHit(v.pos.x, v.pos.z, SHOCK.R, SHOCK.dmg, c, c.team, SHOCK.lift, SHOCK.push);
      const gy = groundAt(v.pos.x, v.pos.z, v.pos.y); shockRing(v.pos.x, gy, v.pos.z, SHOCK.R * 1.15, 0xff9a2a); shockRing(v.pos.x, gy, v.pos.z, SHOCK.R * 0.6, 0xffe08a);   // v37.4 땅에 퍼지는 고리 · 튀는 돌 · 기절
      for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, d = rnd(2, SHOCK.R * 0.8); FX.puff(v.pos.x + Math.sin(a) * d, gy + 0.3, v.pos.z + Math.cos(a) * d, 0x6b5a48, rnd(0.4, 0.7), 0.6, 1.4, 2.5); }
      eachFoe(v.pos.x, v.pos.z, SHOCK.R, c.team, (o) => daze(o, SHOCK.dz));
      if (c.isPlayer && n) HUD.toast('지면 강타 명중! 기절', 'ok');
    } else if (t === 'pickup') {
      const bx = v.pos.x - fx * (T.hl - T.zc), bz = v.pos.z - fz * (T.hl - T.zc);
      for (let i = 0; i < 12; i++) { const a = v.yaw + Math.PI + rnd(-0.6, 0.6), d = rnd(2, 12); FX.puff(bx + Math.sin(a) * d, v.pos.y + rnd(0.4, 1.4), bz + Math.cos(a) * d, i % 3 ? 0x8a8378 : 0xffb050, rnd(0.35, 0.6), 0.35, 1.2, 0.1); }
      Audio.impact && Audio.impact({ x: bx, y: v.pos.y + 0.8, z: bz }, false); Audio.explosion({ x: bx, y: v.pos.y + 0.8, z: bz }, 0.35);
      const n = areaHit(bx, bz, SCRAP.R, SCRAP.dmg, c, c.team, 1.5, 3, (o, dx, dz, d) => { const ok = -(dx * fx + dz * fz) / (d || 1) > SCRAP.cos; if (ok) { o.vx *= 0.45; o.vz *= 0.45; } return ok; });
      // v37.4 불붙은 고철: 맞은 차마다 불꽃 줄 · 2초 불 (모든 기기가 같은 차에 — 불 피해는 그 차 기기)
      eachFoe(bx, bz, SCRAP.R, c.team, (o, dx, dz, d) => { if (-(dx * fx + dz * fz) / (d || 1) <= SCRAP.cos) return; burn(o, FIRE.scrap, c.id); for (let k = 1; k <= 6; k++) { const t = k / 6; FX.puff(lerp(bx, o.pos.x, t) + rnd(-0.3, 0.3), v.pos.y + 0.9 + rnd(-0.2, 0.4), lerp(bz, o.pos.z, t) + rnd(-0.3, 0.3), k % 2 ? 0xffb050 : 0xff5a2a, 0.35, 0.25, 1.3, 0.2); } });
      if (c.isPlayer && n) HUD.toast('고철 산탄 명중!', 'ok');
    } else if (t === 'horse') {   // v37.1 천둥 창: 과녁은 던진 기기가 고름 → 모두 같은 과녁으로 날림
      if (!net) { const tg = arrowTarget(c, v); c.arT = tg ? tg.id : -1; const mg = abOn(v); fireLance(c, c.arT, mg); if (G.net) Net.ev({ k: 'dmx', th: [c.id, c.arT, mg ? 1 : 0] }); if (c.isPlayer && !tg) HUD.toast('앞쪽에 적이 없어 창이 땅에 꽂힙니다', 'info'); }
    } else if (t === 'moto') {
      if (!net) { const f = v.vx * fx + v.vz * fz, want = T.vmax * 1.4; if (f < want) { v.vx += fx * (want - f); v.vz += fz * (want - f); } v.awake = true; }
      v.burnT = 0; mzStart(c, v);   // v37.3 음속 폭음 · 번개 자국 (모든 기기)
    }
    if (t === 'bike') bellFire(c, v); if (t === 'coupe') afterStart(c, v);   // v44
    if (!net && G.net && t !== 'horse') Net.ev({ k: 'dmx', ab2: c.id });   // 말 천둥 창은 위에서 과녁과 함께 ('th')
    if (c.isPlayer && !net) HUD.toast(`${A.ab2}!`, 'ok');
    return true;
  }
  // ---- 기름통 지뢰 (픽업) ----
  const MINE = { r: 1.9, R: 5.6, dmg: 520, life: 30, max: 4 };   // v37.4 430 → 520 · 3 → 4개 · 터지면 불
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
    const x = clamp(v.pos.x - fx * d, -AH() + 2, AH() - 2), z = clamp(v.pos.z - fz * d, -AH() + 2, AH() - 2), id = c.id * 1000 + (++mineN % 1000);
    addMine(id, x, z, c.id);
    if (G.net) Net.ev({ k: 'dmx', mn: [id, Math.round(x * 100) / 100, Math.round(z * 100) / 100, c.id] });
  }
  // 터짐: 모든 기기가 보이고, 저마다 자기가 움직이는 차만 다침 (놓은 사람 팀 차는 안 다침)
  function boomMine(m, send) {
    if (!D || !D.mines.has(m.id)) return;
    delMine(m, false);
    FX.blast(m.x, m.y + 0.5, m.z, null, 0.85, true); Audio.explosion({ x: m.x, y: m.y + 0.5, z: m.z }, 0.9);
    const gy = groundAt(m.x, m.z, m.y); shockRing(m.x, gy, m.z, MINE.R * 1.2, 0xff6a20);   // v37.4 불바다: 퍼지는 불 고리 · 바닥 불꽃 · 맞은 차 3초 불 (모든 기기)
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, d = rnd(1, MINE.R * 0.8); FX.puff(m.x + Math.sin(a) * d, gy + 0.3, m.z + Math.cos(a) * d, k % 2 ? 0xff7a20 : 0xffc040, rnd(0.6, 1), 0.7, 1.8, 0.8); }
    eachFoe(m.x, m.z, MINE.R, m.team, (o) => burn(o, FIRE.mine, m.by));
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
  //  v44 패드 12개를 한 덩어리로 — 그리기 두 번 (바닥판 · 화살표)
  function padsMesh(L) {
    const A = [], B = [], g = new THREE.Group();
    for (const p of L) {
      A.push(new THREE.BoxGeometry(4.4, 0.05, 4.4).translate(p.x, p.y + 0.025, p.z));
      for (let k = 0; k < 3; k++) for (const s of [-1, 1]) B.push(new THREE.BoxGeometry(1.5, 0.03, 0.34).rotateY(s * 0.75).translate(p.x + s * 0.55, p.y + 0.06, p.z - 1.2 + k * 1.15));
      B.push(new THREE.RingGeometry(2.0, 2.2, 4, 1).rotateX(-Math.PI / 2).rotateY(Math.PI / 4).translate(p.x, p.y + 0.07, p.z));
    }
    const m = new THREE.MeshBasicMaterial({ color: 0x45e0ff, transparent: true, opacity: 0.9 }); g.add(new THREE.Mesh(DFX.merge(A), new THREE.MeshLambertMaterial({ color: 0x1c2a33 })), new THREE.Mesh(DFX.merge(B), m));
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
    const pk = 0.55 + 0.35 * Math.sin(G.time * 5); if (D.padG) D.padG.userData.m.opacity = pk;
    for (const v of Veh.list) {
      if (v.dead || v.derbyTeam === undefined) { if (v.plow) v.plow.visible = false; continue; }
      const on = abOn(v), T = v.T, fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
      if (v.plow) v.plow.visible = on && v.type === 'uaz';
      shieldFx(v);
      // v36.2 점프 덮치기: 이 기기가 움직이는 오토바이가 다시 땅에 닿으면 그 자리에 충격파 (3초 넘게 안 내려오면 취소)
      if (v.slamArm) { if (v.dead || G.time - v.slamT0 > 3) v.slamArm = false; else if (local(v) && v.onGround && G.time - v.slamT0 > 0.25) { v.slamArm = false; const dr = v.driver; if (dr) slam(dr, v.pos.x, v.pos.y, v.pos.z, true); } }
      if (v.type === 'moto' && ab2On(v)) {   // 번개 질주: 속도 유지 + 튀는 불꽃 (몸을 감는 번개 · 바퀴 고리 · 번개 자국은 mzUpdate)
        if (local(v)) { const f = v.vx * fx + v.vz * fz; if (f < T.vmax * 1.35) { v.vx += fx * 22 * dt; v.vz += fz * 22 * dt; } }
        v.dsT = (v.dsT || 0) - dt; if (v.dsT <= 0) { v.dsT = 0.045; FX.puff(v.pos.x - fx * 1.1 + rnd(-0.3, 0.3), v.pos.y + rnd(0.3, 1.1), v.pos.z - fz * 1.1 + rnd(-0.3, 0.3), rnd(0, 1) > 0.5 ? 0xd8ff7a : 0xffffff, 0.3, 0.16, 1.2, 0.6); }
      }
      if (on && v.type === 'sedan') {   // 니트로: 앞으로 계속 밀어 줌 (최고 속도의 1.45배까지) · 뒤로 파란·주황 불꽃
        if (local(v)) { const f = v.vx * fx + v.vz * fz; if (f < T.vmax * NITRO.spd) { v.vx += fx * NITRO.push * dt; v.vz += fz * NITRO.push * dt; v.awake = true; } }
        v.nfT = (v.nfT || 0) - dt;
        if (v.nfT <= 0) { v.nfT = 0.05; const bx = v.pos.x - fx * (T.hl - T.zc + 0.25), bz = v.pos.z - fz * (T.hl - T.zc + 0.25); FX.puff(bx, v.pos.y + 0.45, bz, 0x6fd8ff, 0.55, 0.2, 1.4, 0); FX.puff(bx, v.pos.y + 0.45, bz, 0xffa040, 0.38, 0.14, 1.2, 0); }
      }
      if (!local(v) || G.time < (v.padT || 0)) continue;
      for (const pd of D.pads) {   // 부스트 패드: 앞으로 11m/s (최고 속도의 1.5배까지)
        if (Math.abs(v.pos.x - pd.x) > PAD.r || Math.abs(v.pos.z - pd.z) > PAD.r || v.pos.y - pd.y > 1.3) continue;
        const f = v.vx * fx + v.vz * fz, add = Math.min(PAD.push, T.vmax * PAD.cap - f);
        if (add > 0) { v.vx += fx * add; v.vz += fz * add; v.awake = true; }
        v.padT = G.time + PAD.cd;
        FX.puff(pd.x, pd.y + 0.3, pd.z, 0x45e0ff, 1.4, 0.4, 2.2, 0.6);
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
    horseUpdate(dt); arrowsUpdate(dt); newCarsUpdate(dt); launchUpdate(dt); iceUpdate(dt); DFX.update(dt);
    abHudUpd();
  }
  // ================= v37 말 (중세기사 · 천둥 창 · 최후의 돌격) =================
  //  중세기사(Q): 6초 동안 말과 탄 사람이 철갑을 두르고 창을 듦 — 속도 ×1.45 · 들이받는 힘 ×1.7 · 받는 피해 절반 (모양은 모든 기기 — 'dmx' {ab})
  //  천둥 창(R · v37.1 — 예전 불화살): 앞쪽 적 차에 번개 창 — 쫓아가 꽂히면 벼락 · 큰 피해 + 감전 · 둘레 번개 (창은 모든 기기가 같이 날리고, 피해는 맞은 차를 움직이는 기기만) 'dmx' {th}
  //  최후의 돌격: 내구도가 다 되면 바로 쓰러지지 않고 3.5초 동안 무적 · 철갑 · 더 빠름 — 그 사이 적을 처치하면 말이 다시 일어섬(35%) 'dmx' {ls} {lr}
  const KN = { spd: 1.45, atk: 2.3, take: 0.6, kick: 4 };   // v37.1 공격 1.7 → 2.6 · v44.2 → 2.3 · v37.3 받는 피해 ×0.4 → ×0.6 (너무 단단했음)
  //  말 내구도는 오토바이(450 ÷ 0.3 = 1500)보다 조금 낮게: 폭발 · 창 등은 ×0.23 (260 ÷ 0.23 ≈ 1130) · 들이받기는 ×0.23 × 1.38 ≈ ×0.32 (말은 crash 0.55 · 가벼워 더 크게 받음)
  const HORSE_RAMK = 1.38;
  const LS = { dur: 3.5, spd: 1.6, atk: 2.8, back: 0.35 };   // v44.2 최후의 돌격 들이받기 3.2 → 2.8
  const HORSE_ATK = 1.6;   // v37.1 평소 들이받는 힘 (1.2 → 1.8) · v44.2 1.8 → 1.6
  const ARW = { dot: 26 };   // 불 붙은 차가 초마다 입는 피해 (용암)
  const THL = { dmg: 900, mega: 1.25, R: 7, splash: 200, chain: 2, chainM: 4, chainR: 16, chainDmg: 280, stun: 1.8, range: 60, cone: 1.05, v: 50, wind: 0.3, lift: 3.6, push: 14 };   // v44.2 직격 1200 → 900 · 연쇄 380 → 280 · 감전 2.2 → 1.8초 · 충격파 260 → 200 · v37.1 천둥 창 (불화살은 3발 + 불 ≈ 400 — 오토바이 내구도의 ¼ 남짓이었음) + 감전 · 둘레 7m 충격파 · 연쇄 번개 2대(16m 안)
  //  오토바이는 받는 피해 ×0.3 이라 직격 한 번에 내구도 60% · 세단은 불이 붙음(긴급 수리로 살 수 있음) · 중세기사 중이면 ×1.25 · 연쇄 4대
  const knOn = (v) => !!v && v.type === 'horse' && (abOn(v) || G.time < (v.lsT || 0));
  // 갑옷 모양은 10_dm_knight.js (말 몸 · 목 · 꼬리 · 기사창은 말 그룹에, 사람 판금은 그 사람 뼈대에 묶인 스킨드 메시)
  function knightOn(v) {
    if (!v || v.dead || v.type !== 'horse') return;
    const TC = TEAM_COL[v.derbyTeam || 0], P = v.P;
    if (!v.knG && P.body) {
      const K = Knight.horse(TC);
      P.body.add(K.body); v.knG = K.body; P.body.add(K.lance); v.knL = K.lance;
      if (P.neck) { P.neck.add(K.neck); v.knN = K.neck; }
      if (P.tail) { P.tail.add(K.tail); v.knT = K.tail; }
    }
    for (const k of KN_G) if (v[k]) v[k].visible = true;
    const c = v.driver; if (c && c.rig && (!v.knR || v.knR.c !== c)) { knightRiderOff(v); v.knR = Knight.rider(c.rig, TC); v.knR.c = c; }
    lanceAt(v);
  }
  const KN_G = ['knG', 'knN', 'knT', 'knL'], _lw = new THREE.Vector3();
  // 기사창: 오른손(고삐 쥔 손) 자리에 끼고 앞으로 — 조금 위로 들고 말 목 위를 지나 왼쪽 앞으로 (말 그룹 좌표)
  function lanceAt(v) {
    const L = v.knL, c = v.driver; if (!L || !L.visible) return;
    if (c && c.rig && v.P.body) { c.rig.armR.hand.getWorldPosition(_lw); v.P.body.worldToLocal(_lw); L.position.set(_lw.x - 0.03, _lw.y - 0.03, _lw.z); }
    else L.position.set(-0.22, 1.95, 0.2);
    L.rotation.set(-0.1, 0.075, 0);
  }
  function knightRiderOff(v) {
    const K = v.knR; if (!K) return; v.knR = null; Knight.riderOff(K);
  }
  function knightOff(v, gone) {
    for (const k of KN_G) if (v[k]) v[k].visible = false;
    knightRiderOff(v);
    if (gone) for (const k of KN_G) if (v[k]) { const g = v[k]; if (g.parent) g.parent.remove(g); v[k] = null; }   // 지오메트리 · 재질은 모두 같이 쓰므로 지우지 않음
  }
  // 최후의 돌격 (Veh.damage 가 말 내구도가 다 됐을 때 부름 — 그 말을 움직이는 기기): true 면 아직 쓰러지지 않음
  function animalDown(v) {
    if (!D || v.derbyTeam === undefined || v.lsUsed || v.dead) return false;
    const c = v.driver; if (!c || !c.alive) return false;
    v.lsUsed = true; v.hp = 1; lastStand(v, c, true);
    return true;
  }
  function lastStand(v, c, send) {
    v.lsT = G.time + LS.dur; c.lsK0 = c.kills || 0; knightOn(v);
    FX.blast(v.pos.x, v.pos.y + 1, v.pos.z, null, 0.3, false); FX.puff(v.pos.x, v.pos.y + 1.4, v.pos.z, 0xff4a2a, 1.8, 0.6, 2.4, 0.6);
    Audio.vehDoor && Audio.vehDoor(true);
    if (c.isPlayer) { HUD.toast('최후의 돌격! 3.5초 동안 무적 — 적을 처치하면 말이 다시 일어섭니다', 'warn'); G.shake = Math.max(G.shake, 0.45); }
    if (send && G.net) Net.ev({ k: 'dmx', ls: c.id });
  }
  // 천둥 창 과녁: 던진 기기가 고른 과녁(적 운전자 id · 없으면 -1 = 앞으로)을 알리고 모든 기기가 같이 날림
  function arrowTarget(c, v) {
    let best = null, bs = 1e9; const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
    for (const o of Veh.list) {
      const dr = o.driver; if (o === v || o.dead || !dr || !dr.alive || dr.team === c.team) continue;
      const dx = o.pos.x - v.pos.x, dz = o.pos.z - v.pos.z, d = Math.hypot(dx, dz); if (d > THL.range) continue;
      const a = Math.acos(clamp((dx * fx + dz * fz) / (d || 1), -1, 1)); if (a > THL.cone) continue;
      const s = d + a * 18; if (s < bs) { bs = s; best = dr; }
    }
    return best;
  }
  // v37.1 천둥 창 (R): 기사가 창을 머리 위로 들어 번개를 모았다가(0.3초) 던짐 → 번개를 감은 창이 과녁을 쫓아 날아가 꽂힘
  //  꽂히면 하늘에서 벼락 · 땅에 퍼지는 충격파 고리 · 둘레 적에게 번개가 옮겨 붙음(연쇄) · 맞은 차는 감전(거의 못 움직임) · 창은 잠깐 땅에 꽂혀 지직거림
  //  중세기사(Q) 중에 던지면 「천둥 강림」: 피해 ×1.25 · 연쇄 4대 · 벼락 셋
  //  같이 하기: 과녁은 던진 기기가 고름 'th' · 직격 피해는 맞은 차를 움직이는 기기 · 연쇄 대상은 던진 기기가 정해 알림 'tc' → 기기마다 자기 차만 다침
  //  재질 · 모양은 모든 창이 같이 씀 (지울 때 버리지 않음 — 창마다 새로 만드는 건 지직거리는 선뿐)
  const ADDM = (col, op) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending });
  let thlR = null;
  function thlRes() {
    if (thlR) return thlR;
    const M = { core: new THREE.MeshBasicMaterial({ color: 0xf2fbff }), gold: new THREE.MeshBasicMaterial({ color: 0xffd36a }), glow: ADDM(0x6fc4ff, 0.5), halo: ADDM(0x3a8cff, 0.3), arc: new THREE.LineBasicMaterial({ color: 0xd6f2ff, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }),
      // v37.3 번개 질주(오토바이): 초록 번개 · 빛 띠(점마다 색 — 더하기 섞기라 어두울수록 투명) · 바퀴 빛 고리
      arcG: new THREE.LineBasicMaterial({ color: 0x6dff38, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending }), coreG: new THREE.MeshBasicMaterial({ color: 0xe6ffcc }), glowG: ADDM(0x2cff3a, 0.55), ring: ADDM(0x5dff3a, 0.9),
      halo: ADDM(0x34ff4a, 0.2), tail: ADDM(0x4dff3a, 0.26),
      arcO: new THREE.LineBasicMaterial({ color: 0xffa830, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending }), shield: ADDM(0x4dffa0, 0.16), shieldE: Object.assign(ADDM(0x2cff8a, 0.2), { wireframe: true }),   // v37.4 기절(주황) · 세단 수리 보호막   // 혜성처럼: 몸을 감싼 빛 · 뒤로 가늘어지는 빛 꼬리
      rib: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }) };
    const rx = (g) => g.rotateX(Math.PI / 2);
    const P = [   // [모양, 재질, z] — 창은 +z 가 앞
      [rx(new THREE.CylinderGeometry(0.04, 0.06, 2.6, 6)), 'core', 0], [rx(new THREE.ConeGeometry(0.11, 0.62, 4)), 'core', 1.6], [rx(new THREE.CylinderGeometry(0.075, 0.075, 0.1, 8)), 'gold', 1.25],
      [rx(new THREE.ConeGeometry(0.16, 0.28, 10)).rotateX(Math.PI), 'gold', -0.42], [rx(new THREE.CylinderGeometry(0.17, 0.24, 3.0, 8)), 'glow', 0.05], [new THREE.SphereGeometry(0.42, 10, 8), 'halo', 1.5],
      [rx(new THREE.ConeGeometry(0.2, 3, 8)).rotateX(Math.PI), 'halo', -2.7],
    ];
    return (thlR = { M, P, wheel: new THREE.TorusGeometry(0.38, 0.07, 6, 26).rotateY(Math.PI / 2), halo: new THREE.SphereGeometry(1, 14, 10), tail: new THREE.ConeGeometry(0.8, 4.2, 14, 1, true).rotateX(-Math.PI / 2) });
  }
  const ARC_N = 3, ARC_S = 7;   // 창을 감는 번개 줄기 3개 × 7마디
  function lanceMesh() {
    const R = thlRes(), g = new THREE.Group();
    for (const [geo, m, z] of R.P) { const o = new THREE.Mesh(geo, R.M[m]); o.position.z = z; g.add(o); g.userData.trail = o; }   // 마지막 것 = 꼬리 빛 (날 때만)
    const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ARC_N * ARC_S * 6), 3));
    const arc = new THREE.LineSegments(ag, R.M.arc); arc.frustumCulled = false; g.add(arc); g.userData.arc = arc;
    return g;
  }
  // 지직: 창을 감는 번개를 매 프레임 새로 (k: 세기 0..1)
  function crackle(g, k) {
    const arc = g.userData.arc, p = arc.geometry.attributes.position.array; let n = 0;
    for (let s = 0; s < ARC_N; s++) {
      let px = 0, py = 0, pz = -1.2; const a0 = rnd(0, 6.28);
      for (let j = 1; j <= ARC_S; j++) {
        const z = -1.2 + j / ARC_S * 3, an = a0 + j * 1.7, r = (0.12 + rnd(0, 0.22)) * k, x = Math.cos(an) * r, y = Math.sin(an) * r;
        p[n++] = px; p[n++] = py; p[n++] = pz; p[n++] = x; p[n++] = y; p[n++] = z; px = x; py = y; pz = z;
      }
    }
    arc.geometry.attributes.position.needsUpdate = true; arc.visible = k > 0.05;
  }
  function lanceFree(g) { if (g.parent) g.parent.remove(g); if (g.userData.arc) g.userData.arc.geometry.dispose(); }
  function fireLance(c, tid, mega) {
    const v = c.veh; if (!v || !D) return;
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), g = lanceMesh(); g.visible = false; g.userData.trail.visible = false; G.scene.add(g);
    D.arrows.push({ g, by: c.id, team: c.team, tid, mega: !!mega, t: -THL.wind, sx: 0, sy: 0, sz: 0, fb: [v.pos.x + fx * 34, v.pos.z + fz * 34], dur: 0.8, set: false });
    if (v.knL) v.knLHide = G.time + THL.wind + 1.4;   // 들고 있던 창을 던짐 (중세기사 중)
    FX.puff(v.pos.x, v.pos.y + 3, v.pos.z, 0xbfe8ff, 1.1, 0.35, 1.8, 0.3);
    Audio.impact && Audio.impact({ x: v.pos.x, y: v.pos.y + 2, z: v.pos.z }, true);
  }
  // 번개 줄기 (a → b 지그재그 · 굵기 w) — 0.35초 동안 두 번 번쩍. 빛(PointLight)은 늘리면 모든 재질을 다시 만들어 멈칫하므로 쓰지 않음
  const boltGeo = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true), _bq = new THREE.Quaternion(), _bu = new THREE.Vector3(0, 1, 0);
  function zap(ax, ay, az, bx, by, bz, seg, jit, w, delay, life, gr) {   // gr: 초록 번개 (번개 질주)
    const R = thlRes(), g = new THREE.Group(); let p = new THREE.Vector3(ax, ay, az); const q = new THREE.Vector3(), d = new THREE.Vector3();
    for (let i = 1; i <= seg; i++) {
      const t = i / seg, j = i < seg ? jit * Math.sin(t * Math.PI) : 0;
      q.set(lerp(ax, bx, t) + rnd(-j, j), lerp(ay, by, t) + rnd(-j, j) * 0.5, lerp(az, bz, t) + rnd(-j, j));
      d.subVectors(q, p); const L = d.length(); d.normalize(); _bq.setFromUnitVectors(_bu, d);
      for (const [m, r] of [[gr ? R.M.coreG : R.M.core, w], [gr ? R.M.glowG : R.M.glow, w * 4.2]]) { const o = new THREE.Mesh(boltGeo, m); o.position.copy(p).addScaledVector(d, L * 0.5); o.quaternion.copy(_bq); o.scale.set(r, L, r); g.add(o); }
      p = q.clone();
    }
    g.visible = false; G.scene.add(g); D.bolts.push({ g, t: -(delay || 0), life: life || 0.35 });
  }
  // 하늘에서 벼락 (곁가지 둘)
  function skyBolt(x, y, z, delay, w) {
    const sx = x + rnd(-3, 3), sz = z + rnd(-3, 3); zap(sx, y + 30, sz, x, y, z, 10, 1.6, w || 0.1, delay, 0.4);
    for (let k = 0; k < 2; k++) { const t = rnd(0.3, 0.6), mx = lerp(sx, x, t), my = y + 30 * (1 - t), mz = lerp(sz, z, t); zap(mx, my, mz, mx + rnd(-5, 5), my - rnd(4, 8), mz + rnd(-5, 5), 4, 0.8, 0.045, delay, 0.3); }
  }
  // 충격파 고리 (재질은 고리마다 — 흐려지게)
  const ringGeo = new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2);
  function shockRing(x, y, z, R, col) { const m = ADDM(col, 0.75), o = new THREE.Mesh(ringGeo, m); o.position.set(x, y + 0.15, z); G.scene.add(o); D.bolts.push({ g: o, t: 0, life: 0.5, ring: R, m }); }
  function boltsUpdate(dt) {
    for (let i = D.bolts.length - 1; i >= 0; i--) {
      const b = D.bolts[i]; b.t += dt; if (b.t < 0) continue;
      if (b.fn) { b.g.visible = true; b.fn(Math.min(1, b.t / b.life)); }   // v44 저마다 움직임 (종 · 소리 물결)
      else if (b.ring) { const k = b.t / b.life; b.g.scale.setScalar(1 + b.ring * Math.sqrt(k)); b.m.opacity = 0.75 * (1 - k); }
      else b.g.visible = b.t < 0.09 || (b.t > 0.14 && b.t < b.life);
      if (b.t > b.life) { D.bolts.splice(i, 1); if (b.g.parent) b.g.parent.remove(b.g); if (b.m) b.m.dispose(); }
    }
  }
  function lanceHit(a, x, y, z, tv, sc) {
    const mul = a.mega ? THL.mega : 1; if (tv && ghost(tv)) { if (sc && sc.isPlayer) HUD.toast('유령 페달 — 창이 그대로 지나갔습니다', 'warn'); tv = null; }   // v44 유령 자전거는 맞지 않음
    skyBolt(x, y, z, 0, a.mega ? 0.16 : 0.11);
    if (a.mega) for (let k = 0; k < 2; k++) { const an = rnd(0, 6.28); skyBolt(x + Math.sin(an) * 3.5, groundAt(x + Math.sin(an) * 3.5, z + Math.cos(an) * 3.5, y), z + Math.cos(an) * 3.5, 0.12 + k * 0.12, 0.08); }
    shockRing(x, groundAt(x, z, y), z, THL.R * (a.mega ? 1.5 : 1.1), 0x7cc8ff); shockRing(x, groundAt(x, z, y), z, THL.R * 0.6, 0xffffff);
    FX.flashBurst(x, y + 1, z, 0xa6dcff, a.mega ? 2 : 1.5); FX.blast(x, y + 0.4, z, null, 0.4, false);
    for (let k = 0; k < 12; k++) { const an = k / 12 * Math.PI * 2; FX.puff(x + Math.sin(an) * THL.R * 0.45, y + 0.3, z + Math.cos(an) * THL.R * 0.45, k % 2 ? 0x8fd8ff : 0xffffff, 0.8, 0.4, 2, 0.6); }
    Audio.explosion({ x, y, z }, a.mega ? 1 : 0.85); Audio.impact && Audio.impact({ x, y: y + 1, z }, true);
    if (G.player && G.player.alive) { const d = Math.hypot(G.player.pos.x - x, G.player.pos.z - z); if (d < 45) G.shake = Math.max(G.shake, (1 - d / 45) * (a.mega ? 0.8 : 0.6)); }
    if (tv) {
      tv.stunT = G.time + THL.stun;
      if (local(tv) && tv.derbyTeam !== a.team) {
        Veh.damage(tv, THL.dmg * mul, sc, 'blast');
        const dx = tv.pos.x - a.sx, dz = tv.pos.z - a.sz, dd = Math.hypot(dx, dz) || 1; tv.vx = tv.vx * 0.3 + dx / dd * THL.push; tv.vz = tv.vz * 0.3 + dz / dd * THL.push; tv.vy = Math.max(tv.vy, THL.lift); tv.awake = true;
        if (tv.driver && tv.driver.isPlayer) { HUD.toast('천둥 창에 맞아 감전! 잠시 움직일 수 없습니다', 'warn'); G.shake = Math.max(G.shake, 0.9); }
      }
      if (sc && sc.isPlayer) HUD.toast(a.mega ? '천둥 강림 명중!' : '천둥 창 명중!', 'ok');
    }
    areaHit(x, z, THL.R, THL.splash * mul, sc, a.team, 2.5, 7, (o) => { if (o === tv || ghost(o)) return false; o.stunT = G.time + THL.stun * 0.5; return true; });   // 둘레 충격파 (기기마다 자기 차만)
    // 연쇄 번개: 던진 기기가 대상을 정해 알림 (모든 기기가 같은 차로)
    if (sc && own(sc)) {
      const ids = [], hit = new Set(tv ? [tv] : []); let px = x, pz = z;
      for (let k = 0; k < (a.mega ? THL.chainM : THL.chain); k++) {
        let best = null, bd = THL.chainR;
        for (const o of Veh.list) { const dr = o.driver; if (o.dead || hit.has(o) || !dr || !dr.alive || o.derbyTeam === undefined || o.derbyTeam === a.team || ghost(o)) continue; const d = Math.hypot(o.pos.x - px, o.pos.z - pz); if (d < bd) { bd = d; best = o; } }
        if (!best) break; hit.add(best); ids.push(best.driver.id); px = best.pos.x; pz = best.pos.z;
      }
      if (ids.length) { chainZap(a.by, a.team, x, y, z, a.mega, ids); if (G.net) Net.ev({ k: 'dmx', tc: [a.by, Math.round(x * 100), Math.round(y * 100), Math.round(z * 100), a.mega ? 1 : 0, ...ids] }); if (sc.isPlayer) HUD.toast(`연쇄 번개 ×${ids.length}!`, 'ok'); }
    }
  }
  // 연쇄 번개: 0.1초마다 한 대씩 옮겨 붙음 — 피해는 그 차를 움직이는 기기만
  function chainZap(by, team, x, y, z, mega, ids) { const st = { p: [x, y + 1, z] }; ids.forEach((id, k) => D.chains.push({ by, team, id, mega, t: -0.12 * (k + 1), st })); }
  function chainsUpdate(dt) {
    for (let i = D.chains.length - 1; i >= 0; i--) {
      const q = D.chains[i]; q.t += dt; if (q.t < 0) continue; D.chains.splice(i, 1);
      const c = chOf(q.id), v = c && c.veh; if (!v || v.dead) continue;
      const [ax, ay, az] = q.st.p;   // 앞 차(처음엔 꽂힌 자리)에서 이 차로
      zap(ax, ay, az, v.pos.x, v.pos.y + 1.1, v.pos.z, 7, 1.1, 0.06, 0, 0.32); q.st.p = [v.pos.x, v.pos.y + 1.1, v.pos.z];
      FX.puff(v.pos.x, v.pos.y + 1.2, v.pos.z, 0xbfe8ff, 1.2, 0.3, 2, 0.4); Audio.impact && Audio.impact({ x: v.pos.x, y: v.pos.y + 1, z: v.pos.z }, true);
      v.stunT = Math.max(v.stunT || 0, G.time + THL.stun * 0.6);
      if (local(v) && v.derbyTeam !== q.team) { Veh.damage(v, THL.chainDmg * (q.mega ? THL.mega : 1), chOf(q.by), 'blast'); if (v.driver && v.driver.isPlayer) HUD.toast('연쇄 번개에 감전!', 'warn'); }
    }
  }
  // 감전된 차: 차체를 감는 번개 (차마다 선 하나 — 감전이 끝나면 숨김) · v37.3 번개 질주 중인 오토바이를 감는 초록 번개도 같은 모양 (key · 재질만 다름)
  function stunArc(v, on, mk) { cage(v, 'stArc', mk || 'arc', on); }
  function cage(v, key, mk, on) {
    if (!on) { if (v[key]) v[key].visible = false; return; }
    if (!v[key]) { const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(new Float32Array(4 * 6 * 6), 3)); v[key] = new THREE.LineSegments(ag, thlRes().M[mk]); v[key].frustumCulled = false; G.scene.add(v[key]); D.stArcs.push(v[key]); }
    const A = v[key], p = A.geometry.attributes.position.array, T = v.T; if (A.material !== thlRes().M[mk]) A.material = thlRes().M[mk]; const R = Math.max(T.hw, T.hl) + 0.25; let n = 0;
    A.visible = true; A.position.set(v.pos.x, v.pos.y, v.pos.z);
    for (let s = 0; s < 4; s++) { let an = rnd(0, 6.28), px = Math.sin(an) * R, py = rnd(0.2, T.H), pz = Math.cos(an) * R; for (let j = 0; j < 6; j++) { an += rnd(0.4, 0.9); const x = Math.sin(an) * R * rnd(0.7, 1.1), y = clamp(py + rnd(-0.5, 0.5), 0.1, T.H + 0.3), z = Math.cos(an) * R * rnd(0.7, 1.1); p[n++] = px; p[n++] = py; p[n++] = pz; p[n++] = x; p[n++] = y; p[n++] = z; px = x; py = y; pz = z; } }
    A.geometry.attributes.position.needsUpdate = true;
  }
  // ================= v37.3 번개 질주 (오토바이 R) 다시 꾸밈 =================
  //  출발: 음속 폭음 — 앞쪽에 세로 충격파 고리 둘 · 땅 고리 · 번쩍 · 뒤로 땅을 때리는 초록 번개
  //  달리는 동안: 몸을 감는 초록 번개 · 바퀴마다 빛 고리 · 0.09초마다 땅을 때리는 번개 · 지나간 자리에 「번개 자국」(땅 빛 띠 + 빛 벽 — 1.6초 동안 흐려짐)
  //   번개 자국에 닿은 적 차: 피해 90 · 0.6초 감전 · 크게 느려짐 (달릴 때마다 차마다 한 번 · 모양은 모든 기기가 저마다 본 오토바이 자리로, 피해는 그 차를 움직이는 기기만)
  //  끝날 때: 「천둥 폭음」 6m 충격파 150 (기기마다 자기 차만) — 시작은 'dmx' {ab2} 그대로, 끝은 시간으로 (모든 기기가 같은 ab2T)
  const MZ = { life: 1.6, step: 1.4, N: 64, w: 1.15, H: 1.15, dmg: 90, stun: 0.6, slow: 0.55, R: 6, burst: 150 };
  function sonicRing(x, y, z, yaw, R, col) { const m = ADDM(col, 0.8), o = new THREE.Mesh(ringGeo, m); o.position.set(x, y, z); o.rotation.set(Math.PI / 2, yaw, 0, 'YXZ'); G.scene.add(o); D.bolts.push({ g: o, t: 0, life: 0.42, ring: R, m }); }   // 앞을 보는 세로 고리
  function mzPush(tr, x, y, z) { if (tr.n >= MZ.N) { tr.p.copyWithin(0, 4); tr.n--; } const j = tr.n * 4; tr.p[j] = x; tr.p[j + 1] = y; tr.p[j + 2] = z; tr.p[j + 3] = G.time; tr.n++; }
  function mzFree(tr) { if (tr.m.parent) tr.m.parent.remove(tr.m); tr.m.geometry.dispose(); }
  function mzStart(c, v) {
    if (!D) return;
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), x = v.pos.x, y = v.pos.y, z = v.pos.z, gy = groundAt(x, z, y);
    shockRing(x, gy, z, 8, 0x2cff4a); shockRing(x, gy, z, 4, 0xb4ff3a);
    sonicRing(x + fx * 1.6, y + 0.75, z + fz * 1.6, v.yaw, 3.4, 0x4aff3a); sonicRing(x + fx * 3.6, y + 0.75, z + fz * 3.6, v.yaw, 2.2, 0xd2ff6a);
    FX.flashBurst(x, y + 0.8, z, 0x8aff6a, 0.85);
    for (let k = 0; k < 5; k++) { const an = v.yaw + Math.PI + rnd(-1.4, 1.4), d = rnd(2, 4), gx = x + Math.sin(an) * d, gz = z + Math.cos(an) * d; zap(x, y + 0.8, z, gx, groundAt(gx, gz, y), gz, 4, 0.5, 0.04, k * 0.04, 0.3, true); }
    Audio.zoneZap({ x, y: y + 1, z }, 2); Audio.explosion({ x, y, z }, 0.3);
    if (G.player && G.player.alive) { const d = Math.hypot(G.player.pos.x - x, G.player.pos.z - z); if (d < 30) G.shake = Math.max(G.shake, (1 - d / 30) * 0.45); }
    if (v.mzTr) v.mzTr.rec = false;
    v.mzTr = ribNew(v, c.id, c.team); v.mzOn = true;
  }
  // 빛 띠 새로 (번개 자국 · v44 도넛 스핀 꼬리등): 점마다 꼭짓점 4개 (땅 띠 왼 · 오른 · 빛 벽 아래 · 위)
  function ribNew(v, by, team) {
    const x = v.pos.x, y = v.pos.y, z = v.pos.z;
    const N = MZ.N, g = new THREE.BufferGeometry(), idx = [];
    for (let i = 0; i < N - 1; i++) { const a = i * 4; idx.push(a, a + 1, a + 4, a + 1, a + 5, a + 4, a + 2, a + 3, a + 6, a + 3, a + 7, a + 6); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 12), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 12), 3)); g.setIndex(idx); g.setDrawRange(0, 0);
    const m = new THREE.Mesh(g, thlRes().M.rib); m.frustumCulled = false; G.scene.add(m);
    const tr = { v, by, team, p: new Float32Array(N * 4), n: 0, rec: true, m, hit: new Set() };
    mzPush(tr, x, y, z); mzPush(tr, x, y, z); D.mzT.push(tr); return tr;
  }
  // 머리 점을 옮기고 step 만큼 가면 점을 하나 더
  function ribHead(tr, x, y, z, step) { if (tr.first === undefined) { tr.first = 0; for (let i = 0; i < tr.n; i++) { tr.p[i * 4] = x; tr.p[i * 4 + 1] = y; tr.p[i * 4 + 2] = z; } } const j = (tr.n - 1) * 4, i0 = j - 4; tr.p[j] = x; tr.p[j + 1] = y; tr.p[j + 2] = z; tr.p[j + 3] = G.time; if (Math.hypot(x - tr.p[i0], z - tr.p[i0 + 2]) >= step) mzPush(tr, x, y, z); }
  // 빛 띠 그리기: 오래된 점일수록 좁고 낮고 어두움 · 지직거림 — 돌려주는 값 = 아직 보이는 점 수 (0 이면 지움 · 달리는 중엔 머리 점이 늘 보임)
  function mzDraw(tr) {
    const P = tr.p, g = tr.m.geometry, pos = g.attributes.position.array, col = g.attributes.color.array, W0 = tr.w || MZ.w, H0 = tr.H || MZ.H, LF = tr.life || MZ.life, C = tr.c; let live = 0;
    for (let i = 0; i < tr.n; i++) {
      const q = i * 4, x = P[q], y = P[q + 1], z = P[q + 2], a = clamp(1 - (G.time - P[q + 3]) / LF, 0, 1); if (a > 0) live++;
      const i0 = Math.max(0, i - 1) * 4, i1 = Math.min(tr.n - 1, i + 1) * 4; let dx = P[i1] - P[i0], dz = P[i1 + 2] - P[i0 + 2]; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      const hw = W0 * (0.35 + 0.65 * a) * 0.5, f = a * a * (0.7 + 0.3 * Math.sin(G.time * 40 + i * 1.9)), gy = y + 0.12, j = i * 12;
      pos[j] = x + dz * hw; pos[j + 1] = gy; pos[j + 2] = z - dx * hw; pos[j + 3] = x - dz * hw; pos[j + 4] = gy; pos[j + 5] = z + dx * hw;
      pos[j + 6] = x; pos[j + 7] = y + 0.1; pos[j + 8] = z; pos[j + 9] = x + rnd(-0.08, 0.08); pos[j + 10] = y + H0 * (0.4 + 0.6 * a) + rnd(-0.12, 0.12) * a; pos[j + 11] = z + rnd(-0.08, 0.08);
      if (C) { for (let h = 0; h < 3; h++) { col[j + h] = col[j + 3 + h] = C[h] * f; col[j + 6 + h] = C[h] * f; col[j + 9 + h] = C[h] * f * 0.12; } continue; }
      col[j] = col[j + 3] = 0.16 * f; col[j + 1] = col[j + 4] = 1.0 * f; col[j + 2] = col[j + 5] = 0.2 * f;
      col[j + 6] = 0.3 * f; col[j + 7] = 1.0 * f; col[j + 8] = 0.18 * f; col[j + 9] = 0.06 * f; col[j + 10] = 0.32 * f; col[j + 11] = 0.03 * f;
    }
    g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; g.setDrawRange(0, Math.max(0, tr.n - 1) * 12);
    return live;
  }
  // 번개 자국에 닿은 적 차 (모든 기기가 봄 — 번개 · 감전 모양은 모두, 피해 · 느려짐은 그 차를 움직이는 기기만)
  function mzHits(tr) {
    const P = tr.p;
    for (const o of Veh.list) {
      if (o === tr.v || o.dead || o.derbyTeam === undefined || o.derbyTeam === tr.team || tr.hit.has(o)) continue;
      const r = MZ.w + T_HW(o);
      for (let i = 0; i + 1 < tr.n; i++) {
        const q = i * 4; if (G.time - P[q + 3] > MZ.life * 0.8) continue;
        const ax = P[q], az = P[q + 2], dx = P[q + 4] - ax, dz = P[q + 6] - az, L2 = dx * dx + dz * dz || 1e-6, t = clamp(((o.pos.x - ax) * dx + (o.pos.z - az) * dz) / L2, 0, 1), hx = ax + dx * t, hz = az + dz * t;
        if ((hx - o.pos.x) ** 2 + (hz - o.pos.z) ** 2 > r * r || Math.abs(o.pos.y - P[q + 1]) > 2.2) continue;
        tr.hit.add(o);
        zap(hx, P[q + 1] + 0.2, hz, o.pos.x, o.pos.y + o.T.H * 0.7, o.pos.z, 5, 0.6, 0.05, 0, 0.3, true);
        o.stunT = Math.max(o.stunT || 0, G.time + MZ.stun); Audio.zoneZap({ x: o.pos.x, y: o.pos.y + 1, z: o.pos.z }, 1);
        const sc = chOf(tr.by);
        if (local(o)) { Veh.damage(o, MZ.dmg, sc, 'blast'); o.vx *= MZ.slow; o.vz *= MZ.slow; if (o.driver && o.driver.isPlayer) HUD.toast('번개 자국에 감전!', 'warn'); }
        if (sc && sc.isPlayer) HUD.toast('번개 자국 감전!', 'ok');
        break;
      }
    }
  }
  // v37.4 세단 수리 보호막: 차를 감싼 초록 빛 껍질 + 그물 (3초 · 숨쉬듯 커졌다 작아짐 · 끝나기 0.5초 전부터 깜박임)
  function shieldFx(v) {
    const left = (v.shT || 0) - G.time, on = left > 0 && !v.dead;
    if (on && !v.shG && v.P && v.P.root) { const R = thlRes(), T = v.T, g = new THREE.Group(); for (const [m, k] of [[R.M.shield, 1], [R.M.shieldE, 1.04]]) { const o = new THREE.Mesh(R.halo, m); o.scale.set((T.hw + 0.75) * k, (T.H * 0.62 + 0.35) * k, (T.hl + 0.85) * k); g.add(o); } g.position.y = T.H * 0.5; v.P.root.add(g); v.shG = g; }
    if (v.shG) { v.shG.visible = on && (left > 0.5 || Math.sin(G.time * 30) > 0); if (on) { const k = 1 + 0.04 * Math.sin(G.time * 6); v.shG.scale.set(k, k, k); v.shG.children[1].rotation.y += 0.02; } }
  }
  function mzComet(v, on) {
    if (on && !v.mzG && v.P && v.P.root) { const R = thlRes(), g = new THREE.Group(), h = new THREE.Mesh(R.halo, R.M.halo), t = new THREE.Mesh(R.tail, R.M.tail); h.scale.set(0.9, 0.85, 1.5); h.position.y = 0.75; t.position.set(0, 0.7, -2.6); g.add(h); g.add(t); v.P.root.add(g); v.mzG = g; }
    if (v.mzG) { v.mzG.visible = on; if (on) { const k = 1 + 0.12 * Math.sin(G.time * 27); v.mzG.children[1].scale.set(k, k, 0.9 + 0.25 * Math.sin(G.time * 19)); } }
  }
  function mzWheels(v, on) {
    mzComet(v, on);
    const W = v.P && v.P.wheels; if (!W || !W.length) return;
    if (on && !v.mzW) { const R = thlRes(); v.mzW = W.map((w) => { const o = new THREE.Mesh(R.wheel, R.M.ring); o.position.copy(w.position); w.parent.add(o); return o; }); }
    if (v.mzW) for (const o of v.mzW) { o.visible = on; if (on) o.scale.setScalar(1 + 0.1 * Math.sin(G.time * 32 + o.id)); }
  }
  function mzEnd(v) {
    v.mzOn = false; cage(v, 'mzArc', 'arcG', false); mzWheels(v, false);
    if (v.mzTr) { v.mzTr.rec = false; v.mzTr = null; }
    if (v.dead || !D || v.derbyTeam === undefined) return;
    // 천둥 폭음
    const dr = v.driver || v.lastDriver, x = v.pos.x, y = v.pos.y, z = v.pos.z, gy = groundAt(x, z, y);
    shockRing(x, gy, z, MZ.R * 1.35, 0x2cff4a); shockRing(x, gy, z, MZ.R * 0.7, 0xd2ff4a);
    FX.flashBurst(x, y + 1, z, 0x8aff6a, 1); FX.blast(x, y + 0.4, z, null, 0.3, false);
    for (let k = 0; k < 6; k++) { const an = k / 6 * Math.PI * 2 + rnd(-0.3, 0.3), d = rnd(3, MZ.R), gx = x + Math.sin(an) * d, gz = z + Math.cos(an) * d; zap(x, y + 1, z, gx, groundAt(gx, gz, y), gz, 5, 0.7, 0.05, k * 0.03, 0.32, true); }
    Audio.explosion({ x, y, z }, 0.55); Audio.zoneZap({ x, y: y + 1, z }, 2);
    if (G.player && G.player.alive) { const d = Math.hypot(G.player.pos.x - x, G.player.pos.z - z); if (d < 30) G.shake = Math.max(G.shake, (1 - d / 30) * 0.5); }
    if (dr) { const n = areaHit(x, z, MZ.R, MZ.burst, dr, v.derbyTeam, 3.5, 8); if (dr.isPlayer && n) HUD.toast('천둥 폭음 명중!', 'ok'); }
  }
  function mzUpdate(dt) {
    for (const v of Veh.list) {
      if (!v.mzOn) continue;
      if (v.dead || !ab2On(v)) { mzEnd(v); continue; }
      cage(v, 'mzArc', 'arcG', true); mzWheels(v, true);
      const tr = v.mzTr;
      if (tr) ribHead(tr, v.pos.x, v.pos.y, v.pos.z, MZ.step);
      v.mzZ = (v.mzZ || 0) - dt;
      if (v.mzZ <= 0) { v.mzZ = 0.09; const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), s = rnd(0, 1) > 0.5 ? 1 : -1, b = rnd(0.5, 2.5), w = s * rnd(0.6, 1.6), gx = v.pos.x - fx * b + fz * w, gz = v.pos.z - fz * b - fx * w; zap(v.pos.x, v.pos.y + 0.9, v.pos.z, gx, groundAt(gx, gz, v.pos.y), gz, 3, 0.35, 0.03, 0, 0.18, true); }
    }
    for (let i = D.mzT.length - 1; i >= 0; i--) {
      const tr = D.mzT[i]; if (!mzDraw(tr)) { D.mzT.splice(i, 1); mzFree(tr); continue; }
      if (!tr.fx) mzHits(tr);
    }
  }
  function arrowsUpdate(dt) {
    boltsUpdate(dt); chainsUpdate(dt); mzUpdate(dt);
    for (let i = D.arrows.length - 1; i >= 0; i--) {
      const a = D.arrows[i]; a.t += dt;
      if (a.stuck) {   // 땅에 꽂혀 지직거리다 사라짐
        const k = 1 - a.t / 1.4; crackle(a.g, Math.max(0, k)); a.g.scale.setScalar(Math.min(1, 0.3 + k * 1.2));
        if (a.t > 1.4) { D.arrows.splice(i, 1); lanceFree(a.g); }
        continue;
      }
      const sc = chOf(a.by), tc = a.tid >= 0 ? chOf(a.tid) : null, tv = tc && tc.veh && !tc.veh.dead ? tc.veh : null, sv = sc && sc.veh;
      if (a.t < 0) {   // 모으기: 머리 위로 창을 들어 번개를 모음
        if (!sv || sv.dead) { a.t = 0; }
        else {
          const k = 1 + a.t / THL.wind, tx = tv ? tv.pos.x : a.fb[0], tz = tv ? tv.pos.z : a.fb[1];
          a.g.visible = true; a.g.position.set(sv.pos.x - Math.sin(sv.yaw) * 0.4, sv.pos.y + 3.1 + k * 0.4, sv.pos.z - Math.cos(sv.yaw) * 0.4);
          a.g.lookAt(tx, a.g.position.y + 1.2 * (1 - k), tz); a.g.scale.setScalar(0.35 + 0.65 * k); crackle(a.g, 0.6 + k);
          a.fxT = (a.fxT || 0) - dt; if (a.fxT <= 0) { a.fxT = 0.04; FX.puff(a.g.position.x + rnd(-0.6, 0.6), a.g.position.y + rnd(-0.4, 0.6), a.g.position.z + rnd(-0.6, 0.6), 0xcfeeff, 0.3, 0.14, 1.2, 0.5); }
          continue;
        }
      }
      if (!a.set) {
        if (!sv && !a.g.visible) { a.t = 9; a.sx = a.fb[0]; a.sy = 3; a.sz = a.fb[1]; }
        else { const o = a.g.visible ? a.g.position : null; a.sx = o ? o.x : sv.pos.x; a.sy = o ? o.y : sv.pos.y + 3.3; a.sz = o ? o.z : sv.pos.z; }
        const tx = tv ? tv.pos.x : a.fb[0], tz = tv ? tv.pos.z : a.fb[1]; a.dur = clamp(Math.hypot(tx - a.sx, tz - a.sz) / THL.v, 0.22, 1.2); a.set = true; a.g.visible = true; a.g.userData.trail.visible = true; a.g.scale.setScalar(1); a.t = 0;
        if (sv) FX.puff(a.sx, a.sy, a.sz, 0xffffff, 1.4, 0.2, 2.4, 0);
      }
      const k = Math.min(1, a.t / a.dur), tx = tv ? tv.pos.x : a.fb[0], ty = tv ? tv.pos.y + 1.1 : groundAt(a.fb[0], a.fb[1], a.sy) + 0.2, tz = tv ? tv.pos.z : a.fb[1];
      const x = lerp(a.sx, tx, k), y = lerp(a.sy, ty, k) + Math.sin(k * Math.PI) * (0.6 + a.dur * 1.4), z = lerp(a.sz, tz, k);
      const px = a.g.position.x, py = a.g.position.y, pz = a.g.position.z; a.g.position.set(x, y, z); if (k > 0.02) a.g.lookAt(x + (x - px), y + (y - py), z + (z - pz));
      crackle(a.g, 1);
      a.fxT = (a.fxT || 0) - dt; if (a.fxT <= 0) { a.fxT = 0.025; FX.puff(x + rnd(-0.2, 0.2), y + rnd(-0.2, 0.2), z + rnd(-0.2, 0.2), rnd(0, 1) > 0.4 ? 0x8fd8ff : 0xffffff, 0.34, 0.16, 1, 0); }
      if (k < 1) continue;
      lanceHit(a, tx, ty, tz, tv, sc);
      // 꽂힘: 날아온 쪽으로 비스듬히 땅에 (차에 맞았으면 차 옆 땅에)
      const gy = groundAt(tx, tz, ty), dx = tx - a.sx, dz = tz - a.sz, dd = Math.hypot(dx, dz) || 1;
      a.g.position.set(tx - dx / dd * 0.6, gy + 0.9, tz - dz / dd * 0.6); a.g.lookAt(tx + dx / dd * 0.7, gy - 0.6, tz + dz / dd * 0.7);
      a.stuck = true; a.t = 0; a.g.userData.trail.visible = false;
    }
  }
  // 말 · 불: 매 프레임 (extrasUpdate 가 부름)
  function horseUpdate(dt) {
    for (const v of Veh.list) {
      if (v.derbyTeam === undefined) continue;
      if (v.fireT && G.time < v.fireT && !v.dead) {   // 불 (용암): 붉은 불꽃 · 그 차를 움직이는 기기만 피해
        v.ffT = (v.ffT || 0) - dt; if (v.ffT <= 0) { v.ffT = 0.09; FX.puff(v.pos.x + rnd(-0.6, 0.6), v.pos.y + v.T.H * 0.8, v.pos.z + rnd(-0.6, 0.6), rnd(0, 1) > 0.5 ? 0xff6a20 : 0xffb040, 0.45, 0.4, 1.6, 0.1); }
        if (local(v)) Veh.damage(v, ARW.dot * dt, chOf(v.fireBy), 'blast');
      }
      const zt = v.stunT && G.time < v.stunT;
      if ((zt || (v.dzT && G.time < v.dzT)) && !v.dead) {   // v37.1 천둥 창 감전 · v37.4 기절(UAZ — 주황)
        v.stT = (v.stT || 0) - dt; if (v.stT <= 0) { v.stT = 0.06; FX.puff(v.pos.x + rnd(-0.8, 0.8), v.pos.y + rnd(0.3, v.T.H), v.pos.z + rnd(-0.8, 0.8), zt ? (rnd(0, 1) > 0.5 ? 0x8fd8ff : 0xffffff) : (rnd(0, 1) > 0.5 ? 0xffb13d : 0xfff0a0), 0.3, 0.12, 1.4, 0.4); }
        if (local(v)) { const k = Math.exp(-4 * dt); v.vx *= k; v.vz *= k; }
        stunArc(v, true, zt ? 'arc' : 'arcO');
      } else if (v.stArc && v.stArc.visible) stunArc(v, false);
      if (v.type !== 'horse') continue;
      const on = knOn(v);
      if (on && !v.dead && (!v.knG || !v.knG.visible || (v.driver && (!v.knR || v.knR.c !== v.driver)))) knightOn(v);
      else if ((!on || v.dead) && (v.knG && v.knG.visible || v.knR)) knightOff(v);
      if (v.knL) v.knL.visible = on && !v.dead && G.time >= (v.knLHide || 0);   // v37.1 천둥 창을 던지면 잠깐 빈손
      if (on && !v.dead) lanceAt(v);
      if (v.dead) continue;
      if (local(v)) v.spdK = G.time < (v.lsT || 0) ? LS.spd : abOn(v) ? KN.spd : 1;
      if (G.time < (v.lsT || 0)) {   // 최후의 돌격: 불꽃 · 처치하면 다시 일어섬 · 끝나면 쓰러짐
        v.lfT = (v.lfT || 0) - dt; if (v.lfT <= 0) { v.lfT = 0.05; FX.puff(v.pos.x + rnd(-0.4, 0.4), v.pos.y + 1.2, v.pos.z + rnd(-0.4, 0.4), 0xff3a20, 0.55, 0.35, 1.6, 0); }
        const c = v.driver;
        if (local(v) && c && (c.kills || 0) > (c.lsK0 || 0)) {
          v.lsT = 0; v.hp = v.T.hp * LS.back; v.lsUsed = false;
          FX.puff(v.pos.x, v.pos.y + 1.4, v.pos.z, 0xffe27a, 1.8, 0.6, 2.4, 0.8);
          if (c.isPlayer) { HUD.toast('명예 회복! 말이 다시 일어섰습니다 (내구도 35%)', 'ok'); Audio.ui(); }
          if (G.net) Net.ev({ k: 'dmx', lr: c.id });
        }
      } else if (v.lsT && local(v)) { v.lsT = 0; Veh.damage(v, 1e6, v.lastHitBy, 'crash'); }
      else if (v.lsT && !local(v) && G.time > v.lsT + 1.5) v.lsT = 0;
    }
  }

  // ================= v37 경기장 효과 =================
  //  크래시 볼: 관중 선물 — 30초마다 관중석에서 선물 상자를 던짐 (수리 · 능력 충전 · 보호막) — 놓이는 자리는 경기 시드와 시간으로 정해져 모든 기기가 같음, 주우면 'dmx' {gf}
  //  용암 채석장: 가운데 용암(들어가면 큰 피해 · 불) · 24초마다 분화 — 불덩이 4개가 2.4초 뒤 떨어질 자리에 붉은 원 (모든 기기가 같은 시간 · 자리, 피해는 저마다 자기 차)
  //  빙판 호수: 얼음 바닥(미끄러움) · 가운데 얼음 구멍(빠지면 가라앉아 탈락) · 45초마다 10초 눈보라 (시야를 가리고 더 미끄러움)
  const GIFT = { t0: 20, every: 18, fly: 1.7, life: 26, r: 2.6, kinds: ['fix', 'ab', 'shield'], col: { fix: 0x5dff8a, ab: 0xffd24a, shield: 0x52d8ff }, name: { fix: '수리 +50%', ab: '능력 바로 충전', shield: '보호막 4초' } };
  const ERU = { t0: 20, every: 22, n: 9, fly: 2.4, R: 5.5, dmg: 380, lift: 5 };   // v44 넓어진 만큼 불덩이 4 → 9
  const LAVA = { dps: 0.6, slow: 1.4 };
  const SNOWY = { t0: 30, every: 45, dur: 10, mu: 0.42, muB: 0.8, horse: 0.55 };
  const AH = () => (W.arena && W.arena.half) || 48;
  const slotRng = (k, salt) => mulberry32(((G.dm ? G.dm.seed : 0) ^ Math.imul(k + 11, 0x27d4eb2d) ^ salt) >>> 0);
  function ringMesh(r0, r1, col, op) { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false })); m.renderOrder = 2; return m; }
  function disposeObj(o) { if (!o) return; if (o.parent) o.parent.remove(o); o.traverse((q) => { if (q.geometry) q.geometry.dispose(); if (q.material && !q.userData.keep) q.material.dispose(); }); }
  // 위험 지대: 가운데 큰 곳 하나(D.haz) + v44 작은 곳 몇 (A.hazards) — 땅은 02_world_arena.js 가 움푹 파 두고, 여기서는 움직이는 용암 · 물 면을 얹음 (DFX.pool)
  function hazardInit() {
    const G0 = W.arena ? W.arena.G0 : 0;
    for (const Z of (W.arena && W.arena.hazards) || []) {
      const lava = Z.kind === 'lava', g = new THREE.Group(), p = DFX.pool(Z.kind, Z.r + 1.5), H = { Z, g, y: G0 + 0.02 }; g.position.set(Z.x, G0, Z.z); p.position.y = lava ? -0.16 : -0.24; g.add(p);
      if (lava) { H.glow = ringMesh(Z.r - 0.4, Z.r + 1.8, 0xff7a20, 0.3); H.glow.position.y = 0.05; g.add(H.glow); if (!D.haz) { H.L = new THREE.PointLight(0xff6a20, 1.6, 30, 2); H.L.position.y = 2.4; g.add(H.L); } }
      D.hz.push(H); if (!D.haz) D.haz = H; G.scene.add(g);
    }
  }
  // 이 기기가 움직이는 차가 위험 지대에 들어감 → 용암: 큰 피해 · 느려짐 (밀어 넣은 사람의 킬 — lastHitBy) / 얼음 구멍: v44 풍덩 → 물기둥 → 꽁꽁 (dip · geyser)
  function hazardUpdate(dt) {
    if (!D.hz.length) return; const k = 0.5 + 0.5 * Math.sin(G.time * 2.3);
    D.hz.forEach((H, i) => {
      const Z = H.Z, lava = Z.kind === 'lava';
      if (lava) {
        H.glow.material.opacity = 0.2 + k * 0.18; if (H.L) H.L.intensity = 1.3 + k * 0.6;
        if (Math.random() < dt * (Z.r > 6 ? 9 : 4)) { const a = rnd(0, TAU), d = Math.sqrt(Math.random()) * Z.r * 0.85, x = Z.x + Math.sin(a) * d, z = Z.z + Math.cos(a) * d; DFX.glow(x, H.y, z, rnd(-0.6, 0.6), rnd(1.5, 4), rnd(-0.6, 0.6), 0.28, 0.06, rnd(0.8, 1.6), 0xff9a30, 1, 1); if (Math.random() < 0.35) DFX.smoke(x, H.y + 0.3, z, rnd(-0.3, 0.3), rnd(0.8, 1.6), rnd(-0.3, 0.3), 0.8, 3.2, 2.2, 0x3a302c, 0.4); if (Math.random() < 0.3) for (let j = 0; j < 5; j++) DFX.glow(x, H.y, z, rnd(-1.6, 1.6), rnd(2, 4.5), rnd(-1.6, 1.6), 0.3, 0.12, 0.7, 0xff6a1a, 1, 9); }
      } else if (Math.random() < dt * 1.6) { const a = rnd(0, TAU), d = rnd(0.2, 0.8) * Z.r; DFX.smoke(Z.x + Math.sin(a) * d, H.y + 0.1, Z.z + Math.cos(a) * d, rnd(-0.3, 0.3), 0.35, rnd(-0.3, 0.3), 1, 3.4, 2.6, 0xe6f2f8, 0.22); }
      for (const v of Veh.list) {
        if (v.dead || v.derbyTeam === undefined || v.dip) continue;
        const d = Math.hypot(v.pos.x - Z.x, v.pos.z - Z.z); if (d > Z.r - 0.7 || v.pos.y > H.y + (lava ? 1.2 : 0.5)) continue;
        if (lava) {
          v.vx *= Math.exp(-LAVA.slow * dt); v.vz *= Math.exp(-LAVA.slow * dt); v.fireT = Math.max(v.fireT || 0, G.time + 0.6);
          if (local(v)) { Veh.damage(v, v.T.hp * LAVA.dps * (v.type === 'buggy' ? 0.5 : 1) * dt / Math.max(0.3, vehDmgK(v)), v.lastHitBy, 'blast'); if (v.driver && v.driver.isPlayer && G.time - (v.lavaTo || -9) > 2) { v.lavaTo = G.time; HUD.toast('용암! 빨리 빠져나가세요', 'warn'); } }
        } else if (local(v) && G.time > (v.dipT || 0)) { dip(v, i, v.vx, v.vz); if (G.net) Net.ev({ k: 'dmx', dp: [v.driver ? v.driver.id : -1, i] }); }
      }
    });
  }
  // 용암 분화
  function eruptUpdate(dt) {
    const H = D.haz; if (!H || H.Z.kind !== 'lava') return;
    const k = Math.floor((G.time - ERU.t0) / ERU.every); if (k < 0) return;
    if (!D.eru || D.eru.k !== k) {
      if (D.eru) for (const b of D.eru.balls) { disposeObj(b.ring); disposeObj(b.ball); }
      const r = slotRng(k, 0x51ed), R = AH() - 8, balls = [];
      for (let i = 0; i < ERU.n; i++) { const a = r() * TAU, d = 12 + r() * (R - 12); const x = H.Z.x + Math.sin(a) * d, z = H.Z.z + Math.cos(a) * d, y = heightAt(x, z) + 0.05; const ring = ringMesh(ERU.R - 0.4, ERU.R, 0xff3a1a, 0.8); ring.position.set(x, y, z); G.scene.add(ring); const ball = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffa040 })); ball.visible = false; G.scene.add(ball); balls.push({ x, y, z, ring, ball, done: false, d: i * 0.18 }); }
      D.eru = { k, balls };
      if (G.player && G.player.alive && G.time - (k * ERU.every + ERU.t0) < 1) HUD.toast('용암 분화! 붉은 원을 피하세요', 'warn');
    }
    const t = G.time - (ERU.t0 + k * ERU.every);
    for (const b of D.eru.balls) {
      if (b.done) continue;
      const q = (t - b.d) / ERU.fly; b.ring.material.opacity = 0.35 + 0.45 * Math.abs(Math.sin(G.time * (6 + q * 10)));
      if (q < 0.15) { b.ball.visible = false; continue; }
      if (q < 1) { const s = (q - 0.15) / 0.85, X = lerp(H.Z.x, b.x, s), Z = lerp(H.Z.z, b.z, s), Y = lerp(H.y, b.y, s) + Math.sin(s * Math.PI) * 20; b.ball.visible = true; b.ball.position.set(X, Y, Z); if (Math.random() < 0.6) DFX.glow(X, Y, Z, 0, 0, 0, 1.8, 0.4, 0.45, 0xff6a20, 0.9); if (Math.random() < 0.25) DFX.smoke(X, Y, Z, 0, 0.4, 0, 0.8, 2.4, 0.9, 0x3a302c, 0.55); continue; }
      b.done = true; b.ball.visible = false; b.ring.visible = false;
      slamFx(b.x, b.y, b.z, ERU.R, 0xff6a20);
      for (const v of Veh.list) {
        if (v.dead || !local(v) || v.derbyTeam === undefined) continue;
        const dx = v.pos.x - b.x, dz = v.pos.z - b.z, d = Math.hypot(dx, dz); if (d > ERU.R) continue;
        const kk = 1 - d / ERU.R; Veh.damage(v, ERU.dmg * (0.4 + 0.6 * kk), v.lastHitBy, 'blast'); v.vy = Math.max(v.vy, ERU.lift * kk); v.vx += dx / (d || 1) * 5 * kk; v.vz += dz / (d || 1) * 5 * kk; v.awake = true; v.fireT = Math.max(v.fireT || 0, G.time + 1.5);
      }
    }
  }
  // 관중 선물
  function giftMesh(kind) {
    const g = new THREE.Group(), col = GIFT.col[kind], box = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 1.1).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: 0xf2efe6 }));
    g.add(box); const rib = new THREE.MeshBasicMaterial({ color: col });
    for (const [sx, sz] of [[1.14, 0.22], [0.22, 1.14]]) { const r = new THREE.Mesh(new THREE.BoxGeometry(sx, 1.04, sz).translate(0, 0.5, 0), rib); g.add(r); }
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.07, 6, 12), rib); bow.position.y = 1.1; g.add(bow); const bow2 = bow.clone(); bow2.rotation.y = Math.PI / 2; g.add(bow2);
    const ring = ringMesh(GIFT.r - 0.4, GIFT.r, col, 0.4); ring.position.y = 0.04; g.add(ring); g.userData.ring = ring;
    return g;
  }
  function giftUpdate(dt) {
    const S2 = W.arena && W.arena.gift; if (!S2 || !S2.length || !G.dm || G.dm.arena !== 'bowl') return;   // 크래시 볼만
    const k = Math.floor((G.time - GIFT.t0) / GIFT.every);
    if (k >= 0 && !D.gifts.has(k) && !D.giftDone.has(k)) {
      const r = slotRng(k, 0x9f1), st = S2[k % S2.length], R = AH() - 10, kind = GIFT.kinds[Math.floor(r() * 3) % 3];
      const x = (r() * 2 - 1) * R, z = (r() * 2 - 1) * R * 0.75, y = heightAt(x, z), g = giftMesh(kind); G.scene.add(g);
      D.gifts.set(k, { k, kind, x, y, z, sx: st.x + (r() - 0.5) * st.w, sz: st.z, t0: GIFT.t0 + k * GIFT.every, g });
      if (G.player && G.player.alive && G.time - (GIFT.t0 + k * GIFT.every) < 1) HUD.toast(`관중이 선물을 던졌습니다 — ${GIFT.name[kind]}`, 'info');
    }
    for (const q of [...D.gifts.values()]) {
      const t = G.time - q.t0;
      if (t > GIFT.fly + GIFT.life) { giftDel(q.k); continue; }
      if (t < GIFT.fly) { const s = t / GIFT.fly; q.g.position.set(lerp(q.sx, q.x, s), lerp(q.y + 6, q.y, s) + Math.sin(s * Math.PI) * 16, lerp(q.sz, q.z, s)); q.g.rotation.set(s * 7, s * 4, 0); q.g.userData.ring.visible = false; continue; }
      q.g.position.set(q.x, q.y + Math.abs(Math.sin(G.time * 2.4)) * 0.25, q.z); q.g.rotation.set(0, G.time * 1.2, 0); q.g.userData.ring.visible = true;
      if (!q.land) { q.land = true; FX.puff(q.x, q.y + 0.3, q.z, 0xd8d0c0, 1.2, 0.5, 2, 0.4); }
      for (const v of Veh.list) {
        if (v.dead || !v.driver || !v.driver.alive || !own(v.driver)) continue;
        if (Math.hypot(v.pos.x - q.x, v.pos.z - q.z) > GIFT.r + v.T.hw || Math.abs(v.pos.y - q.y) > 3) continue;
        takeGift(q, v.driver, true); break;
      }
    }
  }
  function takeGift(q, c, send) {
    if (!q) return;
    const v = c && c.veh;
    if (v && !v.dead && own(c)) {
      if (q.kind === 'fix') { v.burnT = 0; v.hp = Math.min(v.T.hp, Math.max(0, v.hp) + v.T.hp * 0.5); v.smokeT = 0; }
      else if (q.kind === 'ab') { c.abReady = 0; c.ab2Ready = 0; }
      else v.prot = G.time + 4;
      if (c.isPlayer) { HUD.toast(`선물 — ${GIFT.name[q.kind]}!`, 'ok'); Audio.ui(); }
    }
    if (v) FX.puff(q.x, q.y + 1, q.z, GIFT.col[q.kind], 1.6, 0.6, 2.2, 0.8);
    giftDel(q.k);
    if (send && G.net) Net.ev({ k: 'dmx', gf: q.k });
  }
  function giftDel(k) { const q = D.gifts.get(k); D.giftDone.add(k); if (!q) return; D.gifts.delete(k); disposeObj(q.g); }
  // 눈보라: 화면 가장자리를 하얗게 덮는 막 + 눈송이 · 얼음이 더 미끄러움
  const blizOn = () => !!(D && D.haz && D.haz.Z.kind === 'hole' && G.time > SNOWY.t0 && ((G.time - SNOWY.t0) % SNOWY.every) < SNOWY.dur);
  function blizUpdate(dt) {
    if (!D.haz || D.haz.Z.kind !== 'hole') return;
    const on = blizOn();
    if (on && !D.blizEl) { const e = document.createElement('div'); e.className = 'dx-bliz'; (document.getElementById('hud') || document.body).appendChild(e); D.blizEl = e; if (G.player && G.player.alive) HUD.toast('눈보라! 앞이 잘 안 보이고 얼음이 더 미끄럽습니다', 'warn'); }
    if (D.blizEl) D.blizEl.classList.toggle('on', on);
    if (on) { const p = G.camera; if (p) for (let i = 0; i < 3; i++) FX.puff(p.position.x + rnd(-14, 14), p.position.y + rnd(-2, 6), p.position.z + rnd(-14, 14), 0xffffff, rnd(0.12, 0.22), 0.05, 1.6, 0); }
  }
  // 얼음 위 마찰 배율 (08_vehicle_phys.js · 08_vehicle.js 말 — 그 차를 움직이는 기기)
  function muK(v) {
    if (!D) return 1; let k = v.dn ? 0.12 : v.frzT > G.time ? 0.4 : 1;   // v44 도넛 스핀 중 · 얼음덩이에 갇힌 차는 미끄러짐
    if (!D.haz || D.haz.Z.kind !== 'hole') return k;
    const R = AH(); if (Math.abs(v.pos.x) > R || Math.abs(v.pos.z) > R) return k;
    if (v.type === 'buggy') k *= 1.5; else if (v.type === 'coupe') k *= 0.8;   // v44 버기는 덜 · 2인승 세단은 더 미끄러짐
    return k * (v.T.animal ? SNOWY.horse : SNOWY.mu) * (blizOn() ? SNOWY.muB : 1);
  }
  function mapFxDispose() {
    if (!D) return;
    for (const H of D.hz) disposeObj(H.g);
    // v44 발사대 · 작살 · 잔상 · 유령 · 얼음 (모양은 DFX 가 같이 쓰는 재질이라 떼어 내기만)
    for (const p of D.jps) { if (p.g.parent) p.g.parent.remove(p.g); p.g.userData.gm.dispose(); }
    for (const h of D.hooks) if (h.g.parent) h.g.parent.remove(h.g);
    for (const q of D.clones) if (q.g.parent) q.g.parent.remove(q.g);
    if (D.sandEl) D.sandEl.remove();
    if (W && W.arena && W.arena.tex) for (const t of W.arena.tex) t.dispose();   // 경기장 그림 (다시 쓰면 저절로 다시 올라감)
    for (const v of Veh.list) { if (v.ghL) { DFX.ghostOff(v.ghL); v.ghL = null; } if (v.icG) { if (v.icG.parent) v.icG.parent.remove(v.icG); v.icG = null; } v.dn = null; v.dip = null; v.frzT = v.rvT = v.punT = v.sdT = 0; v.fly = 0; }
    DFX.dispose();
    if (D.eru) for (const b of D.eru.balls) { disposeObj(b.ring); disposeObj(b.ball); }
    for (const q of D.gifts.values()) disposeObj(q.g);
    for (const a of D.arrows) lanceFree(a.g);
    for (const b of D.bolts) { if (b.g.parent) b.g.parent.remove(b.g); if (b.m) b.m.dispose(); }
    for (const o of D.stArcs) { if (o.parent) o.parent.remove(o); o.geometry.dispose(); }
    for (const tr of D.mzT) mzFree(tr);
    for (const v of Veh.list) { v.stArc = null; v.mzArc = null; v.mzTr = null; v.mzOn = false; if (v.mzW) { for (const o of v.mzW) if (o.parent) o.parent.remove(o); v.mzW = null; } if (v.mzG) { if (v.mzG.parent) v.mzG.parent.remove(v.mzG); v.mzG = null; } if (v.shG) { if (v.shG.parent) v.shG.parent.remove(v.shG); v.shG = null; } }
    if (D.blizEl) D.blizEl.remove();
  }
  // ================= v44 새 차 셋 — 자전거(교란형) · 버기(사냥꾼형) · 2인승 세단(속공형) =================
  //  모두 다른 능력과 같은 방식: 모양 · 상태(펑크 v.punT · 모래 v.sdT · 거꾸로 핸들 v.rvT)는 모든 기기가 저마다, 피해 · 속도는 그 차를 움직이는 기기만
  const GH = { spd: 1.8, push: 26, dmg: 340, pun: 3.5, m: 0.7, tail: 0.35 };   // 유령 페달 (v44.2 피해 180 → 340 · 펑크 2.5 → 3.5초 ·tail: 끝난 뒤 잠깐 더 통과 — 적 차 속에서 끝나 튕기지 않게)
  const BELL = { R: 20, cos: Math.cos(0.62), dmg: 380, lift: 2.6, push: 20, rev: 2, pun: 0.5 };   // 따르릉 충격음 (v44.2 피해 240 → 380 · 펑크 난 차에는 절반 더)
  const SAND = { spd: 1.25, push: 10, step: 0.2, R: 4.6, life: 3.4, dps: 60 };   // 모래 폭풍
  const HOOK = { range: 35, cone: 0.55, dmg: 300, dz: 0.6, v: 62, pull: 22, stop: 5.6, max: 1.2 };   // 작살 윈치
  const DON = { dur: 0.9, turns: 2, R: 6.5, dmg: 280, take: 0.3, push: 10, lift: 1.8, out: 9, min: 13 };   // 도넛 스핀
  const AFT = { spd: 1.3, push: 13, run: 45, v: 40, side: 2.5, fan: 0.07, R: 4.2, dmg: 380, look: 28, turn: 1.5 };   // 잔상 질주 — 앞쪽 28m 안의 적 차로 살짝 휘어 감(정면의 적을 양옆으로 비껴가지 않게)
  const REG = { wait: 3, k: 0.035 };   // 자전거: 3초 동안 안 맞으면 초마다 3.5% 회복
  const HALF_SPD = 0.5;   // 펑크 · 모래 속: 최고 속도의 절반까지만
  const ghost = (v) => !!v && v.type === 'bike' && G.time < (v.abT || 0) + GH.tail && !v.dead;
  // 점이 차체(+m) 안인가
  const inCar = (o, x, z, m) => { const T = o.T, dx = x - o.pos.x, dz = z - o.pos.z, s = Math.sin(o.yaw), c = Math.cos(o.yaw); return Math.abs(dx * c - dz * s) < T.hw + m && Math.abs(dx * s + dz * c - T.zc) < T.hl + m; };
  const foeOf = (o, team) => !o.dead && o.derbyTeam !== undefined && o.derbyTeam !== team;
  const say = (v, t, k) => { if (v.driver && v.driver.isPlayer) HUD.toast(t, k || 'warn'); };
  // 앞으로 밀어 최고 속도의 k 배까지 (니트로와 같은 방식)
  function shove(v, k, a, dt) { if (!local(v)) return; const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), f = v.vx * fx + v.vz * fz; if (f < v.T.vmax * k && !(v.frzT > G.time)) { v.vx += fx * a * dt; v.vz += fz * a * dt; v.awake = true; } }
  // 앞쪽 부채꼴에서 가장 겨누기 좋은 적 (작살)
  function hookTarget(c, v) {
    let best = null, bs = 1e9; const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw);
    for (const o of Veh.list) {
      const dr = o.driver; if (!foeOf(o, c.team) || !dr || !dr.alive || ghost(o)) continue;
      const dx = o.pos.x - v.pos.x, dz = o.pos.z - v.pos.z, d = Math.hypot(dx, dz); if (d > HOOK.range || d < 3) continue;
      const a = Math.acos(clamp((dx * fx + dz * fz) / (d || 1), -1, 1)); if (a > HOOK.cone) continue;
      if (rayBoxes(v.pos.x, v.pos.y + 1.1, v.pos.z, dx / d, 0, dz / d, d, true).t < d - 2) continue;   // 사이에 벽
      const s = d + a * 26; if (s < bs) { bs = s; best = dr; }
    }
    return best;
  }
  // ---- 자전거 ----
  function ghostStart(c, v) {
    v.ghHit = new Set(); if (v.ghL) DFX.ghostOff(v.ghL); v.ghL = DFX.ghostOn(v);
    const y = v.pos.y; shockRing(v.pos.x, groundAt(v.pos.x, v.pos.z, y), v.pos.z, 4, 0x8a6aff);
    for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; DFX.glow(v.pos.x + Math.sin(a) * 0.5, y + 0.9, v.pos.z + Math.cos(a) * 0.5, Math.sin(a) * 3, 1.2, Math.cos(a) * 3, 0.5, 0.05, 0.6, k % 2 ? 0x9a7bff : 0xe2d4ff, 0.9, 0, 3); }
    Audio.derby && Audio.derby('ghost', v.pos);
  }
  function bikeTick(v, dt) {
    const on = abOn(v), g = ghost(v);
    if (v.ghL && !g) { DFX.ghostOff(v.ghL); v.ghL = null; }
    if (on) shove(v, GH.spd, GH.push, dt);
    if (g) {
      v.gfT = (v.gfT || 0) - dt;
      if (v.gfT <= 0) { v.gfT = 0.03; const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw); DFX.glow(v.pos.x - fx * 0.7 + rnd(-0.25, 0.25), v.pos.y + rnd(0.2, 1.7), v.pos.z - fz * 0.7 + rnd(-0.25, 0.25), v.vx * 0.25, rnd(0.1, 0.8), v.vz * 0.25, rnd(0.35, 0.6), 0.08, rnd(0.35, 0.6), rnd(0, 1) > 0.4 ? 0x7a58ff : 0xd8c8ff, 0.75); }
      const dr = v.driver;
      for (const o of Veh.list) {
        if (!foeOf(o, v.derbyTeam) || !v.ghHit || v.ghHit.has(o) || Math.abs(o.pos.y - v.pos.y) > 2 || !inCar(o, v.pos.x, v.pos.z, GH.m)) continue;
        v.ghHit.add(o); puncture(o, v.pos.x, v.pos.z);
        if (local(o)) { Veh.damage(o, GH.dmg, dr, 'blast'); say(o, '타이어 펑크! 잠시 속도가 절반으로 떨어집니다'); }
        if (dr && dr.isPlayer) HUD.toast('타이어 펑크!', 'ok');
      }
    }
    if (local(v) && v.hp < v.T.hp && v.hp > 0 && G.time - Math.max(v.dmgT || 0, (v.prot || 0) - 2.5) > REG.wait) {
      v.hp = Math.min(v.T.hp, v.hp + v.T.hp * REG.k * dt);
      v.rgT = (v.rgT || 0) - dt; if (v.rgT <= 0) { v.rgT = 0.45; DFX.glow(v.pos.x + rnd(-0.4, 0.4), v.pos.y + 0.5, v.pos.z + rnd(-0.4, 0.4), 0, 1.3, 0, 0.28, 0.1, 0.8, 0x5dff8a, 0.8); }
    }
  }
  function puncture(o, x, z) {
    o.punT = G.time + GH.pun; const y = groundAt(o.pos.x, o.pos.z, o.pos.y) + 0.3;
    for (let k = 0; k < 10; k++) { const a = rnd(0, TAU); DFX.smoke(x, y, z, Math.sin(a) * 2.4, rnd(0.3, 1.6), Math.cos(a) * 2.4, 0.3, 1.2, rnd(0.4, 0.8), k % 3 ? 0xe8e8ea : 0x2a2a2c, 0.8, 0, 2); }
    for (let k = 0; k < 6; k++) DFX.glow(x, y, z, rnd(-4, 4), rnd(1, 4), rnd(-4, 4), 0.16, 0.05, 0.4, 0xffd27a, 1, 9);
    Audio.derby && Audio.derby('punct', { x, y, z });
  }
  let bellG = null, arcG = null;
  // 따르릉: 자전거 위에 커다란 황금 종이 나타나 흔들리고, 부채꼴 소리 물결이 앞으로 퍼짐
  function bellFire(c, v) {
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), x = v.pos.x, z = v.pos.z, y = groundAt(x, z, v.pos.y);
    if (!bellG) { const p = [[0.02, 1.0], [0.12, 0.98], [0.2, 0.86], [0.26, 0.6], [0.36, 0.3], [0.52, 0.08], [0.6, 0], [0.54, 0.02], [0.34, 0.26]].map((q) => new THREE.Vector2(q[0], q[1])); bellG = new THREE.LatheGeometry(p, 20); arcG = new THREE.RingGeometry(0.86, 1, 22, 1, Math.PI / 2 - 0.62, 1.24).rotateX(-Math.PI / 2).rotateY(Math.PI); }
    const bm = new THREE.MeshPhongMaterial({ color: 0xffc23a, emissive: 0x5a3400, specular: 0xffffff, shininess: 90, transparent: true, side: THREE.DoubleSide }), b = new THREE.Mesh(bellG, bm); G.scene.add(b);
    D.bolts.push({ g: b, m: bm, t: 0, life: 0.75, fn: (k) => { const s = 1.7 * Math.min(1, k * 6); b.scale.setScalar(Math.max(0.01, s)); b.position.set(v.pos.x + fx * 0.6, v.pos.y + 1.9, v.pos.z + fz * 0.6); b.rotation.set(0, v.yaw, Math.sin(k * 40) * 0.5 * (1 - k), 'YXZ'); bm.opacity = k < 0.6 ? 1 : (1 - k) / 0.4; } });
    for (let i = 0; i < 4; i++) {
      const m = ADDM(i % 2 ? 0xfff0b0 : 0xffb52a, 0), a = new THREE.Mesh(arcG, m); a.position.set(x, y + 0.25 + i * 0.35, z); a.rotation.y = v.yaw; m.side = THREE.DoubleSide; G.scene.add(a);
      D.bolts.push({ g: a, m, t: -i * 0.085, life: 0.5, fn: (k) => { a.scale.setScalar(1 + BELL.R * k); a.position.y = y + 0.25 + i * 0.35 + k * 0.8; m.opacity = 0.85 * (1 - k * k); } });
      sonicRing(x + fx * (2 + i * 2.4), y + 1, z + fz * (2 + i * 2.4), v.yaw, 1.6 + i * 1.1, i % 2 ? 0xffe08a : 0xffb52a);
    }
    for (let k = 0; k < 18; k++) { const a = v.yaw + rnd(-0.6, 0.6), s = rnd(14, 30); DFX.glow(x + fx, y + rnd(0.4, 1.8), z + fz, Math.sin(a) * s, rnd(0, 1.5), Math.cos(a) * s, 0.4, 0.1, rnd(0.35, 0.6), 0xffd060, 0.9, 0, 1.5); }
    Audio.derby && Audio.derby('bell', v.pos);
    const cone = (o, dx, dz, d) => (dx * fx + dz * fz) / (d || 1) > BELL.cos || d < 2.2;
    const n = areaHit(x, z, BELL.R, BELL.dmg, c, c.team, BELL.lift, BELL.push, cone);
    let cb = false;
    eachFoe(x, z, BELL.R, c.team, (o, dx, dz, d) => {
      if (!cone(o, dx, dz, d)) return; o.rvT = Math.max(o.rvT || 0, G.time + BELL.rev); if (local(o)) say(o, '따르릉! 2초 동안 핸들이 거꾸로 움직입니다');
      if (o.punT > G.time) {   // v44.2 연계: 펑크 난 바퀴가 울려 터짐
        cb = true; const gy = groundAt(o.pos.x, o.pos.z, o.pos.y); shockRing(o.pos.x, gy, o.pos.z, 4, 0xffc23a); for (let k = 0; k < 12; k++) { const a = rnd(0, TAU), s = rnd(3, 8); DFX.glow(o.pos.x, gy + 0.4, o.pos.z, Math.sin(a) * s, rnd(1, 5), Math.cos(a) * s, 0.4, 0.06, rnd(0.3, 0.55), k % 2 ? 0xffd060 : 0xa98bff, 1, 8); }
        if (local(o)) Veh.damage(o, BELL.dmg * BELL.pun * (0.35 + 0.65 * (1 - d / BELL.R)), c, 'blast');
      }
    });
    if (c.isPlayer && (n || cb)) HUD.toast(cb ? '펑크 연계! 피해 ×1.5' : '따르릉 명중! 핸들 거꾸로', 'ok');
  }
  // ---- 버기 ----
  function buggyTick(v, dt) {
    if (!abOn(v)) return; shove(v, SAND.spd, SAND.push, dt);
    v.sdN = (v.sdN || 0) - dt * Math.max(1, Math.hypot(v.vx, v.vz) / 18); if (v.sdN > 0) return; v.sdN = SAND.step;   // 빨리 달려도 구름 사이가 벌어지지 않게
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), x = v.pos.x - fx * (v.T.hl + 1.2), z = v.pos.z - fz * (v.T.hl + 1.2), y = groundAt(x, z, v.pos.y);
    D.sand.push({ x, y, z, t: 0, by: v.driver ? v.driver.id : -1, team: v.derbyTeam });
    for (let k = 0; k < (DFX.low ? 3 : 4); k++) DFX.smoke(x + rnd(-1.6, 1.6), y + rnd(0.5, 1.7), z + rnd(-1.6, 1.6), rnd(-0.8, 0.8), rnd(0.2, 0.9), rnd(-0.8, 0.8), 3.4, rnd(7, 9), SAND.life * rnd(0.85, 1.1), [0xd0ab72, 0xb98f58, 0xe0c08c][k % 3], 0.85);
    for (let k = 0; k < 3; k++) DFX.smoke(x, y + 0.2, z, rnd(-3, 3), rnd(2, 5), rnd(-3, 3), 0.16, 0.1, 0.7, 0x8a6a42, 1, 12);
    if (Math.random() < 0.4) Audio.derby && Audio.derby('sand', v.pos);
  }
  function sandUpdate(dt) {
    for (let i = D.sand.length - 1; i >= 0; i--) if ((D.sand[i].t += dt) > SAND.life) D.sand.splice(i, 1);
    const pv = G.player && G.player.alive && G.player.veh; let blind = false;
    if (D.sand.length) for (const o of Veh.list) {
      if (o.dead || o.derbyTeam === undefined || !local(o)) continue;
      for (const s of D.sand) {
        if (s.team === o.derbyTeam || Math.abs(o.pos.y - s.y) > 3.5 || (o.pos.x - s.x) ** 2 + (o.pos.z - s.z) ** 2 > SAND.R * SAND.R) continue;
        if (!(o.sdT > G.time)) say(o, '모래 폭풍! 앞이 안 보이고 느려집니다');
        o.sdT = G.time + 0.25; Veh.damage(o, SAND.dps * dt, chOf(s.by), 'blast'); break;
      }
    }
    if (pv && pv.sdT > G.time) blind = true;
    if (blind && !D.sandEl) { const e = document.createElement('div'); e.className = 'dx-sand'; (document.getElementById('hud') || document.body).appendChild(e); D.sandEl = e; }
    if (D.sandEl) D.sandEl.classList.toggle('on', blind);
  }
  function hookFire(c, tid) {
    const v = c.veh; if (!v || !D) return; const g = DFX.hook(); G.scene.add(g); v.ab2T = G.time + 0.5;
    D.hooks.push({ g, by: c.id, tid, team: c.team, st: 0, t: 0, k: 0, x: v.pos.x, y: v.pos.y + 1.1, z: v.pos.z });
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw); for (let k = 0; k < 8; k++) DFX.smoke(v.pos.x + fx * v.T.hl, v.pos.y + 0.9, v.pos.z + fz * v.T.hl, fx * rnd(3, 9) + rnd(-1, 1), rnd(0, 1.4), fz * rnd(3, 9) + rnd(-1, 1), 0.3, 1.1, 0.45, 0xd8dce0, 0.7, 0, 3);
    Audio.derby && Audio.derby('hook', v.pos);
  }
  function hooksUpdate(dt) {
    for (let i = D.hooks.length - 1; i >= 0; i--) {
      const h = D.hooks[i], sc = chOf(h.by), sv = sc && sc.veh && !sc.veh.dead ? sc.veh : null, tc = chOf(h.tid), tv = tc && tc.veh && !tc.veh.dead ? tc.veh : null; h.t += dt;
      const end = () => { D.hooks.splice(i, 1); if (h.g.parent) h.g.parent.remove(h.g); };
      if (!sv) { end(); continue; }
      const fx = Math.sin(sv.yaw), fz = Math.cos(sv.yaw), ax = sv.pos.x + fx * sv.T.hl * 0.8, ay = sv.pos.y + 0.85, az = sv.pos.z + fz * sv.T.hl * 0.8;
      if (h.st === 0) {   // 날아감: 과녁을 쫓아
        const tx = tv ? tv.pos.x : h.x + fx * 20, ty = tv ? tv.pos.y + 0.8 : h.y, tz = tv ? tv.pos.z : h.z + fz * 20, d = Math.hypot(tx - h.x, ty - h.y, tz - h.z), s = HOOK.v * dt;
        if (!tv || h.t > 1.2 || ghost(tv)) { h.st = 2; h.t = 0; }
        else if (d <= s + 0.6) {
          h.st = 1; h.t = 0; h.x = tx; h.y = ty; h.z = tz; daze(tv, HOOK.dz);
          for (let k = 0; k < 16; k++) DFX.glow(tx, ty, tz, rnd(-6, 6), rnd(1, 6), rnd(-6, 6), 0.22, 0.05, rnd(0.3, 0.6), k % 2 ? 0xffc860 : 0xfff2d0, 1, 12);
          Audio.impact && Audio.impact({ x: tx, y: ty, z: tz }, true);
          if (local(tv)) { Veh.damage(tv, HOOK.dmg, sc, 'blast'); tv.vy = Math.max(tv.vy, 1.4); tv.awake = true; say(tv, '작살에 걸렸습니다! 끌려갑니다'); if (tv.driver && tv.driver.isPlayer) G.shake = Math.max(G.shake, 0.5); }
          if (sc.isPlayer) HUD.toast('작살 명중 — 끌어당깁니다!', 'ok');
        } else { h.x += (tx - h.x) / d * s; h.y += (ty - h.y) / d * s; h.z += (tz - h.z) / d * s; }
      } else if (h.st === 1) {   // 끌어당김: 끌리는 차의 기기가 그 차를 움직임
        if (!tv || h.t > HOOK.max) { h.st = 2; h.t = 0; }
        else {
          const dx = ax - tv.pos.x, dz = az - tv.pos.z, d = Math.hypot(dx, dz) || 1; h.x = tv.pos.x; h.y = tv.pos.y + 0.8; h.z = tv.pos.z;
          if (d < HOOK.stop) { h.st = 2; h.t = 0; }
          else if (local(tv) && !(tv.type === 'moto' && ab2On(tv))) { const s = Math.min(HOOK.pull, 7 + (d - HOOK.stop) * 3), k = 1 - Math.exp(-9 * dt); tv.vx = lerp(tv.vx, dx / d * s, k); tv.vz = lerp(tv.vz, dz / d * s, k); tv.awake = true; }
          h.fT = (h.fT || 0) - dt; if (h.fT <= 0) { h.fT = 0.05; const gy = groundAt(tv.pos.x, tv.pos.z, tv.pos.y); DFX.smoke(tv.pos.x + rnd(-0.8, 0.8), gy + 0.2, tv.pos.z + rnd(-0.8, 0.8), 0, 0.6, 0, 0.6, 1.8, 0.6, 0xa89a80, 0.6); DFX.glow(tv.pos.x + rnd(-0.8, 0.8), gy + 0.1, tv.pos.z + rnd(-0.8, 0.8), rnd(-2, 2), rnd(1, 3), rnd(-2, 2), 0.14, 0.04, 0.3, 0xffc060, 1, 10); }
        }
      }
      if (h.st === 2) { const k = Math.min(1, h.t / 0.25); h.x = lerp(h.x, ax, k); h.y = lerp(h.y, ay, k); h.z = lerp(h.z, az, k); if (k >= 1) { end(); continue; } }
      DFX.hookSet(h.g, ax, ay, az, h.x, h.y, h.z);
    }
  }
  // ---- 2인승 세단 ----
  const PINK = [1.0, 0.16, 0.62];
  function ribbon(v, by, team, col, w, H, life) {   // 빛 띠 하나 (번개 자국과 같은 모양 — 피해 없음)
    const tr = ribNew(v, by, team); tr.fx = true; tr.c = col; tr.w = w; tr.H = H; tr.life = life; return tr;
  }
  function donutStart(c, v) {
    const T = v.T, sp = Math.hypot(v.vx, v.vz); v.dn = { t0: G.time, y: v.yaw, acc: 0, sp, vx: v.vx, vz: v.vz, hit: new Set(), s: v.ctrl.steer > 0.2 ? -1 : 1, rb: [-1, 1].map((s) => ({ s, tr: ribbon(v, c.id, c.team, PINK, 0.5, 0.55, 0.7) })) };
    const gy = groundAt(v.pos.x, v.pos.z, v.pos.y); shockRing(v.pos.x, gy, v.pos.z, DON.R * 1.1, 0xff3aa8); Audio.derby && Audio.derby('donut', v.pos); if (c.isPlayer) G.shake = Math.max(G.shake, 0.25);
  }
  function donutEnd(v) {
    const q = v.dn; v.dn = null; for (const r of q.rb) r.tr.rec = false; if (v.dead) return;
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), gy = groundAt(v.pos.x, v.pos.z, v.pos.y);
    if (local(v)) { const s = Math.min(Math.max(q.sp, DON.min) + DON.out, v.T.vmax * 1.25); v.vx = fx * s; v.vz = fz * s; if (v.w) v.w.set(0, 0, 0); v.awake = true; }
    shockRing(v.pos.x, gy, v.pos.z, 5, 0x7af0ff); sonicRing(v.pos.x - fx * 1.5, v.pos.y + 0.7, v.pos.z - fz * 1.5, v.yaw, 2.6, 0xff5ac0);
    for (let k = 0; k < 10; k++) DFX.smoke(v.pos.x - fx * 2 + rnd(-0.8, 0.8), gy + 0.3, v.pos.z - fz * 2 + rnd(-0.8, 0.8), -fx * rnd(2, 6), rnd(0.3, 1.2), -fz * rnd(2, 6), 0.8, 2.6, rnd(0.6, 1), 0xd6d6da, 0.7, 0, 2);
  }
  function coupeTick(v, dt) {
    const q = v.dn;
    if (q) {
      const t = G.time - q.t0; q.acc += angleDiff(q.y, v.yaw) * 1; q.y = v.yaw;
      if (t >= DON.dur || v.dead || v.flip) donutEnd(v);
      else {
        if (local(v)) { const want = q.s * Math.min(1, (t + dt) / DON.dur) * DON.turns * TAU; if (v.w) { v.w.x *= 0.8; v.w.z *= 0.8; v.w.y = clamp((want - q.acc) / Math.max(dt, 0.008), -14, 14); } const k = 1 - t / DON.dur * 0.45; v.vx = q.vx * k; v.vz = q.vz * k; v.awake = true; }
        const T = v.T, fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), gy = groundAt(v.pos.x, v.pos.z, v.pos.y);
        for (const r of q.rb) ribHead(r.tr, v.pos.x - fx * T.hl * 0.95 + fz * r.s * T.hw * 0.8, v.pos.y + 0.35, v.pos.z - fz * T.hl * 0.95 - fx * r.s * T.hw * 0.8, 0.5);
        q.f = (q.f || 0) - dt; if (q.f <= 0) { q.f = 0.022; for (const s of [-1, 1]) { const a = v.yaw + (s < 0 ? Math.PI : 0), x = v.pos.x + Math.sin(a) * 2, z = v.pos.z + Math.cos(a) * 2; DFX.smoke(x, gy + 0.3, z, Math.sin(a) * 4, rnd(0.2, 0.9), Math.cos(a) * 4, 0.7, 2.6, rnd(0.6, 1.1), 0xdcdce2, 0.6, 0, 1.6); } }
        for (const o of Veh.list) {
          if (!foeOf(o, v.derbyTeam) || q.hit.has(o) || ghost(o)) continue; const dx = o.pos.x - v.pos.x, dz = o.pos.z - v.pos.z, d = Math.hypot(dx, dz); if (d > DON.R || Math.abs(o.pos.y - v.pos.y) > 2.5) continue;
          q.hit.add(o); for (let k = 0; k < 10; k++) DFX.glow(v.pos.x + dx * 0.6, o.pos.y + 0.7, v.pos.z + dz * 0.6, rnd(-5, 5), rnd(1, 5), rnd(-5, 5), 0.25, 0.05, 0.45, k % 2 ? 0xff5ac0 : 0xffe0a0, 1, 10);
          if (local(o)) { const k = 1 - d / DON.R; Veh.damage(o, DON.dmg * (0.55 + 0.45 * k), v.driver, 'blast'); o.vx += dx / (d || 1) * DON.push; o.vz += dz / (d || 1) * DON.push; o.vy = Math.max(o.vy, DON.lift); o.awake = true; if (o.driver && o.driver.isPlayer) G.shake = Math.max(G.shake, 0.5); }
          Audio.impact && Audio.impact({ x: o.pos.x, y: o.pos.y + 0.8, z: o.pos.z }, true); if (v.driver && v.driver.isPlayer) HUD.toast('도넛 스핀 명중!', 'ok');
        }
      }
    }
    if (ab2On(v)) { shove(v, AFT.spd, AFT.push, dt); v.afT = (v.afT || 0) - dt; if (v.afT <= 0) { v.afT = 0.035; const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), s = rnd(0, 1) > 0.5 ? 1 : -1; DFX.glow(v.pos.x - fx * v.T.hl + fz * s * 0.7, v.pos.y + 0.55, v.pos.z - fz * v.T.hl - fx * s * 0.7, 0, 0.1, 0, 0.8, 0.15, 0.45, s > 0 ? 0xff3aa8 : 0x5ae8ff, 0.9); } }
  }
  // 잔상 질주: 빛으로 된 내 차 둘이 양옆에서 앞으로 달려 나감 — 적 차에 닿으면 터짐 (한 번 쓸 때 차마다 한 번)
  function afterStart(c, v) {
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), hit = new Set(), gy = groundAt(v.pos.x, v.pos.z, v.pos.y);
    for (const s of [-1, 1]) { const g = DFX.clone(v), yaw = v.yaw + s * AFT.fan; G.scene.add(g); g.position.copy(v.pos); g.rotation.set(0, yaw, 0); D.clones.push({ g, x: v.pos.x + fz * s * AFT.side, z: v.pos.z - fx * s * AFT.side, y: v.pos.y, yaw, d: 0, by: c.id, team: c.team, hit, t: 0, sx: v.pos.x, sz: v.pos.z }); }
    if (local(v)) { v.vx += fx * 5; v.vz += fz * 5; v.awake = true; }
    shockRing(v.pos.x, gy, v.pos.z, 6, 0xff3aa8); shockRing(v.pos.x, gy, v.pos.z, 3.5, 0x7af0ff); sonicRing(v.pos.x + fx * 2.5, v.pos.y + 0.8, v.pos.z + fz * 2.5, v.yaw, 2.8, 0x7af0ff); Audio.derby && Audio.derby('after', v.pos);
  }
  function clonesUpdate(dt) {
    for (let i = D.clones.length - 1; i >= 0; i--) {
      const q = D.clones[i], s = AFT.v * dt; q.t += dt; let ba = null, bd = AFT.look;
      for (const o of Veh.list) { if (!foeOf(o, q.team) || q.hit.has(o) || ghost(o)) continue; const dx = o.pos.x - q.x, dz = o.pos.z - q.z, d = Math.hypot(dx, dz); if (d < bd) { const a = angleDiff(q.yaw, Math.atan2(dx, dz)); if (Math.abs(a) < 0.6) { bd = d; ba = a; } } }
      if (ba !== null) { q.yaw += clamp(ba, -AFT.turn * dt, AFT.turn * dt); q.g.rotation.y = q.yaw; }
      const fx = Math.sin(q.yaw), fz = Math.cos(q.yaw);
      const wall = rayBoxes(q.x, q.y + 0.9, q.z, fx, 0, fz, s + 2.4, true).t < s + 2.2; q.x += fx * s; q.z += fz * s; q.d += s; q.y = lerp(q.y, groundAt(q.x, q.z, q.y + 0.6), clamp(dt * 14, 0, 1));
      const m = Math.min(1, q.t / 0.12); q.g.position.set(lerp(q.sx + fx * q.d, q.x, m), q.y, lerp(q.sz + fz * q.d, q.z, m));
      q.f = (q.f || 0) - dt; if (q.f <= 0) { q.f = 0.03; DFX.glow(q.x - fx * 2, q.y + 0.6, q.z - fz * 2, 0, 0.1, 0, 1.1, 0.2, 0.4, rnd(0, 1) > 0.5 ? 0xff3aa8 : 0x5ae8ff, 0.8); }
      let tv = null; for (const o of Veh.list) if (foeOf(o, q.team) && !q.hit.has(o) && !ghost(o) && Math.abs(o.pos.y - q.y) < 2.4 && (inCar(o, q.x, q.z, 1.1) || inCar(o, q.x + fx * 1.8, q.z + fz * 1.8, 0.6))) { tv = o; break; }
      if (!tv && !wall && q.d < AFT.run) continue;
      D.clones.splice(i, 1); if (q.g.parent) q.g.parent.remove(q.g);
      for (let k = 0; k < (tv ? 22 : 12); k++) { const a = rnd(0, TAU), v = rnd(2, tv ? 11 : 6); DFX.glow(q.x + fx, q.y + 0.8, q.z + fz, Math.sin(a) * v, rnd(0, 5), Math.cos(a) * v, 0.7, 0.08, rnd(0.35, 0.7), k % 2 ? 0xff3aa8 : 0x7af0ff, 1, 5, 1); }
      if (!tv) continue;
      const gy = groundAt(q.x, q.z, q.y), by = chOf(q.by); shockRing(q.x, gy, q.z, AFT.R * 1.4, 0xff3aa8); shockRing(q.x, gy, q.z, AFT.R * 0.7, 0xc8f6ff); FX.flashBurst(q.x, q.y + 1, q.z, 0xff7ac8, 0.8); Audio.explosion({ x: q.x, y: q.y, z: q.z }, 0.6);
      for (const o of Veh.list) {
        if (!foeOf(o, q.team) || q.hit.has(o) || ghost(o)) continue; const dx = o.pos.x - q.x, dz = o.pos.z - q.z, d = Math.hypot(dx, dz); if (o !== tv && d > AFT.R) continue;
        q.hit.add(o); if (!local(o)) continue; const k = o === tv ? 1 : 0.35 + 0.65 * (1 - d / AFT.R);
        Veh.damage(o, AFT.dmg * k, by, 'blast'); o.vx += fx * 8 * k; o.vz += fz * 8 * k; o.vy = Math.max(o.vy, 2.6 * k); o.awake = true; if (o.driver && o.driver.isPlayer) G.shake = Math.max(G.shake, 0.55);
      }
      if (by && by.isPlayer) HUD.toast('잔상 명중!', 'ok');
    }
  }
  // 새 상태 이상 (모든 차): 펑크 · 모래 속 = 느려짐 / 거꾸로 핸들 = 머리 위를 도는 음표 빛
  function statusTick(v, dt) {
    const pun = v.punT > G.time, sd = v.sdT > G.time, rv = v.rvT > G.time;
    if ((pun || sd) && local(v)) { const lim = v.T.vmax * HALF_SPD, sp = Math.hypot(v.vx, v.vz); if (sp > lim) { const k = Math.max(lim / sp, Math.exp(-5 * dt)); v.vx *= k; v.vz *= k; } }
    if (!pun && !rv) return;
    v.stF = (v.stF || 0) - dt; if (v.stF > 0) return; v.stF = 0.07;
    if (pun) { const s = rnd(0, 1) > 0.5 ? 1 : -1, x = v.pos.x + Math.cos(v.yaw) * s * v.T.hw - Math.sin(v.yaw) * v.T.hl * 0.6, z = v.pos.z - Math.sin(v.yaw) * s * v.T.hw - Math.cos(v.yaw) * v.T.hl * 0.6; DFX.smoke(x, v.pos.y + 0.2, z, rnd(-0.6, 0.6), 0.6, rnd(-0.6, 0.6), 0.3, 1.0, 0.5, 0x3a3a3c, 0.7); if (Math.hypot(v.vx, v.vz) > 3) DFX.glow(x, v.pos.y + 0.1, z, rnd(-2, 2), rnd(1, 3), rnd(-2, 2), 0.14, 0.04, 0.3, 0xffc060, 1, 10); }
    if (rv) { const a = G.time * 7; for (const o of [0, Math.PI]) DFX.glow(v.pos.x + Math.sin(a + o) * 1.1, v.pos.y + v.T.H + 0.5, v.pos.z + Math.cos(a + o) * 1.1, 0, 0.3, 0, 0.42, 0.1, 0.45, 0xffc83a, 1); }
  }
  function newCarsUpdate(dt) {
    for (const v of Veh.list) {
      if (v.derbyTeam === undefined) continue;
      if (v.dead) { if (v.ghL) { DFX.ghostOff(v.ghL); v.ghL = null; } if (v.dn) donutEnd(v); continue; }
      statusTick(v, dt);
      if (v.type === 'bike') bikeTick(v, dt); else if (v.type === 'buggy') buggyTick(v, dt); else if (v.type === 'coupe') coupeTick(v, dt);
    }
    sandUpdate(dt); hooksUpdate(dt); clonesUpdate(dt);
  }

  // ================= v44 발사대 (예전 경사로 점프대 대신) =================
  //  밟으면 판이 치솟아 차를 가던 쪽으로 멀리 · 높이 쏘아 올림. 내려앉을 때까지(v.fly) 떨어지거나 담에 부딪쳐도 다치지 않음 (08_vehicle.js)
  //  경기장 밖으로는 못 나감: 날아가 닿을 곳이 담 안이 되게 앞 속도를 줄임 · 쏘는 건 그 차를 움직이는 기기, 판이 튀는 모양은 모든 기기가 저마다
  const JP = { r: 2.7, vy: 17.5, add: 7, min: 18, max: 34, cd: 1.3 };
  function launch(v, p) {
    const sp = Math.hypot(v.vx, v.vz), fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), dx = sp > 3 ? v.vx / sp : fx, dz = sp > 3 ? v.vz / sp : fz, lim = AH() - 10, air = 2 * JP.vy / GRAVITY;
    let far = 1e9; if (Math.abs(dx) > 0.01) far = Math.min(far, ((dx > 0 ? lim : -lim) - v.pos.x) / dx); if (Math.abs(dz) > 0.01) far = Math.min(far, ((dz > 0 ? lim : -lim) - v.pos.z) / dz);
    const s = Math.min(clamp(sp * 1.1 + JP.add, JP.min, JP.max), Math.max(3, far / air));
    v.vx = dx * s; v.vz = dz * s; v.vy = JP.vy; v.pos.y += 0.3; v.onGround = false; v.awake = true; v.sleepT = 0; v.fly = G.time; v.flyG = 0;
    if (v.q) { v.q.setFromEuler(new THREE.Euler(-0.1, v.yaw, 0, 'YXZ')); if (v.w) v.w.set(0, 0, 0); v.fallen = false; }
    if (v.driver && v.driver.isPlayer) { HUD.toast('발사!', 'ok'); G.shake = Math.max(G.shake, 0.4); }
  }
  function launchFx(p) {
    p.g.userData.t = 0; Audio.derby && Audio.derby('launch', { x: p.x, y: p.y, z: p.z }); shockRing(p.x, p.y, p.z, 7, p.g.userData.col); shockRing(p.x, p.y, p.z, 4, 0xffffff);
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; DFX.smoke(p.x + Math.sin(a) * 2.2, p.y + 0.3, p.z + Math.cos(a) * 2.2, Math.sin(a) * 7, rnd(0.4, 1.6), Math.cos(a) * 7, 0.7, 2.8, rnd(0.5, 0.9), 0xd8dadc, 0.7, 0, 3); }
    for (let k = 0; k < 12; k++) DFX.glow(p.x + rnd(-1.6, 1.6), p.y + 0.4, p.z + rnd(-1.6, 1.6), rnd(-1, 1), rnd(6, 16), rnd(-1, 1), 0.5, 0.08, rnd(0.3, 0.6), p.g.userData.col, 0.95, 14);
  }
  function launchUpdate(dt) {
    for (const p of D.jps) DFX.launcherTick(p.g, dt);
    for (const v of Veh.list) {
      if (v.dead || v.derbyTeam === undefined) { v.fly = 0; continue; }
      const mine = local(v);
      if (v.fly) {
        if (mine) {
          const R = AH() - 5; if (Math.abs(v.pos.x) > R && v.vx * v.pos.x > 0) v.vx = 0; if (Math.abs(v.pos.z) > R && v.vz * v.pos.z > 0) v.vz = 0;
          if (v.w && !v.onGround) { const k = Math.exp(-2.5 * dt); v.w.x *= k; v.w.y *= k; v.w.z *= k; }
          if (v.onGround && !v.dip && G.time - v.fly > 0.3) { if (!v.flyG) landFx(v); v.flyG = (v.flyG || 0) + dt; if (v.flyG > 0.4) v.fly = 0; }
          if (G.time - v.fly > 6) v.fly = 0;
        }
        v.flF = (v.flF || 0) - dt; if (v.fly && v.flF <= 0 && !v.onGround) { v.flF = 0.045; const s = rnd(0, 1) > 0.5 ? 1 : -1; DFX.smoke(v.pos.x + Math.cos(v.yaw) * s * v.T.hw * 0.8, v.pos.y + 0.2, v.pos.z - Math.sin(v.yaw) * s * v.T.hw * 0.8, 0, 0, 0, 0.35, 1.1, 0.6, 0xffffff, 0.4); }
      }
      if (G.time < (v.jpT || 0)) continue;
      for (const p of D.jps) {
        if ((v.pos.x - p.x) ** 2 + (v.pos.z - p.z) ** 2 > (JP.r + 0.4) ** 2 || Math.abs(v.pos.y - p.y) > 1.1) continue;
        v.jpT = G.time + JP.cd; launchFx(p); if (mine) launch(v, p); break;
      }
    }
  }
  function landFx(v) {
    const gy = groundAt(v.pos.x, v.pos.z, v.pos.y); shockRing(v.pos.x, gy, v.pos.z, 4, 0xfff0d0);
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; DFX.smoke(v.pos.x + Math.sin(a) * v.T.hw, gy + 0.2, v.pos.z + Math.cos(a) * v.T.hl * 0.8, Math.sin(a) * 4, rnd(0.2, 0.8), Math.cos(a) * 4, 0.5, 2.2, rnd(0.5, 0.8), D.dust, 0.65, 0, 2.5); }
    if (v.driver && v.driver.isPlayer) G.shake = Math.max(G.shake, 0.3); Audio.impact && Audio.impact({ x: v.pos.x, y: gy + 0.4, z: v.pos.z }, false);
  }

  // ================= v44 얼음 구멍 (빙판 호수) — 빠지면 터지던 것을 「꽁꽁」으로 =================
  //  풍덩 빠져 0.75초 가라앉았다가 물기둥과 함께 얼음 위로 튕겨 나옴 → 2.4초 동안 얼음덩이에 갇혀 조종이 안 되고 미끄러지기만 함
  //  언 차를 적이 들이받으면 피해 ×1.35 · 얼음이 깨지며 풀림 / 같은 편이 툭 쳐 주면 피해 없이 바로 풀림
  //  용암(계속 타는 피해)과 달리 피해는 한 번(내구도 12%)뿐이고 잠깐 무방비가 되는 것이 벌
  const FRZ = { sink: 0.75, dur: 2.4, up: 12, out: 11, dmg: 0.12, take: 1.35, brk: 4.5, cd: 2.5 };
  function dip(v, i, vx, vz) {   // 모든 기기: 풍덩 (i: 구멍 번호)
    const H = D.hz[i]; if (!H || v.dip) return;
    v.dip = { i, t: 0, vx, vz }; v.fireT = 0; v.fly = G.time; v.flyG = 0; v.frzT = G.time + 5;   // (물속에선 조종 안 됨 · 구덩이 바닥에 부딪혀도 안 다침)
    const x = v.pos.x, z = v.pos.z, y = H.y;
    for (let k = 0; k < 26; k++) { const a = k / 26 * TAU, s = rnd(2, 5); DFX.smoke(x + Math.sin(a), y + 0.2, z + Math.cos(a), Math.sin(a) * s, rnd(4, 9), Math.cos(a) * s, rnd(0.4, 0.8), rnd(0.9, 1.6), rnd(0.6, 1.1), k % 3 ? 0xe6f3fa : 0x9cc8de, 0.85, 14); }
    shockRing(x, y, z, H.Z.r * 0.9, 0xbfe8ff); Audio.derby && Audio.derby('splash', { x, y, z });
    if (local(v)) say(v, '풍덩! 얼음물에 빠졌습니다');
  }
  function geyser(v) {   // 모든 기기: 물기둥 · 얼음 껍질 — 튕겨 나오는 속도는 그 차를 움직이는 기기
    const q = v.dip, H = D.hz[q.i], Z = H.Z; v.dip = null; v.frzT = G.time + FRZ.dur + 0.9; v.dipT = G.time + FRZ.cd;
    if (local(v)) {
      let dx = v.pos.x - Z.x, dz = v.pos.z - Z.z, d = Math.hypot(dx, dz); const s = Math.hypot(q.vx, q.vz);
      if (d < Z.r * 0.35 && s > 1) { dx = q.vx; dz = q.vz; d = s; } if (d < 0.05) { dx = Math.sin(v.yaw); dz = Math.cos(v.yaw); d = 1; }
      v.pos.y = H.y + 0.5; v.vx = dx / d * FRZ.out; v.vz = dz / d * FRZ.out; v.vy = FRZ.up; v.onGround = false; v.fly = G.time; v.flyG = 0; v.awake = true;
      if (v.q) { v.q.setFromEuler(new THREE.Euler(0, v.yaw, 0, 'YXZ')); v.w.set(0, rnd(1.5, 2.6) * (rnd(0, 1) > 0.5 ? 1 : -1), 0); v.fallen = false; }
      Veh.damage(v, v.T.hp * FRZ.dmg / Math.max(0.1, vehDmgK(v)), v.lastHitBy, 'blast');
      say(v, '꽁꽁 얼었습니다! 얼음이 깨질 때까지 미끄러집니다 (같은 편이 부딪쳐 주면 바로 풀림)');
    }
    const x = v.pos.x, z = v.pos.z;
    for (let k = 0; k < 34; k++) { const a = rnd(0, TAU), r = rnd(0, 1.2); DFX.smoke(x + Math.sin(a) * r, H.y + rnd(0, 1.5), z + Math.cos(a) * r, Math.sin(a) * rnd(0.5, 2.5), rnd(7, 16), Math.cos(a) * rnd(0.5, 2.5), rnd(0.7, 1.3), rnd(1.6, 3), rnd(0.7, 1.3), k % 4 ? 0xeef8fd : 0xa8d4ea, 0.8, 13); }
    shockRing(x, H.y, z, Z.r * 1.2, 0xe0f6ff); Audio.derby && Audio.derby('geyser', { x, y: H.y, z });
    if (!v.icG) { v.icG = DFX.ice(v); v.P.root.add(v.icG); } v.icG.visible = true;
  }
  function thaw(v, hit) {   // 얼음이 깨짐
    if (!(v.frzT > 0)) return; v.frzT = 0; if (v.icG) { if (v.icG.parent) v.icG.parent.remove(v.icG); v.icG = null; }
    const T = v.T, y = v.pos.y;
    if (P) for (let k = 0; k < (hit ? 12 : 8); k++) { const a = rnd(0, TAU), s = rnd(0.2, 0.5); chip(v.pos.x + Math.sin(a) * T.hw, y + rnd(0.3, T.H), v.pos.z + Math.cos(a) * T.hl * 0.7, k % 2 ? 0xb8e0f4 : 0xe8f6ff, Math.sin(a) * rnd(2, 6) + v.vx * 0.4, rnd(2, 5), Math.cos(a) * rnd(2, 6) + v.vz * 0.4, s, s * rnd(0.4, 1), s * rnd(0.6, 1.2)); }
    for (let k = 0; k < 12; k++) DFX.smoke(v.pos.x + rnd(-1, 1), y + rnd(0.3, 1.4), v.pos.z + rnd(-1.4, 1.4), rnd(-2, 2), rnd(0.4, 2), rnd(-2, 2), 0.4, 1.6, rnd(0.4, 0.8), 0xe8f6ff, 0.7, 0, 2);
    Audio.derby && Audio.derby('ice', v.pos);
  }
  function iceUpdate(dt) {
    for (const v of Veh.list) {
      if (v.derbyTeam === undefined) continue;
      if (v.dead) { v.dip = null; if (v.icG) { v.frzT = 1; thaw(v, true); } continue; }
      if (v.dip) { v.dip.t += dt; if (local(v)) { const k = Math.exp(-3.2 * dt); v.vx *= k; v.vz *= k; v.vy = Math.max(v.vy, -2.6); if (v.w) v.w.multiplyScalar(k); } v.dbT = (v.dbT || 0) - dt; if (v.dbT <= 0) { v.dbT = 0.05; DFX.smoke(v.pos.x + rnd(-1, 1), D.hz[v.dip.i].y + 0.1, v.pos.z + rnd(-1, 1), 0, rnd(0.5, 1.6), 0, 0.3, 0.9, 0.5, 0xe6f6ff, 0.8); } if (v.dip.t > FRZ.sink) geyser(v); }
      else if (v.frzT > 0) { if (G.time > v.frzT) thaw(v, false); else { v.dbT = (v.dbT || 0) - dt; if (v.dbT <= 0) { v.dbT = 0.12; DFX.smoke(v.pos.x + rnd(-0.8, 0.8), v.pos.y + rnd(0.2, v.T.H), v.pos.z + rnd(-1.2, 1.2), 0, -0.3, 0, 0.5, 1.6, 0.8, 0xdff2fc, 0.35); } } }
    }
  }

  const T_HW = (v) => v.T.hw * 0.6;
  const derbyBot = { think: derbyThink, update: derbyDrive };
  // ---- v36 부서지는 작은 장애물 (크래시 볼 W.arena.props — 02_world_arena.js bowl: 방호벽 토막 · 타이어 더미 · 드럼통) ----
  //  모양: 종류별 InstancedMesh 하나씩(부서진 것은 크기 0 — 그리기 횟수가 늘지 않게) · 판정: 그 차를 움직이는 기기(Veh.onBoxHit) → 'dmx' {b} 로 모두에게
  //  빠르게 들이받으면(v: 차 쪽으로 다가가는 속도 m/s) 부서져 지나가고 차는 조금 느려짐(slow) · 느리면 그대로 막힘 · back 초 뒤 근처에 차가 없으면 다시 생김
  const PROP = { bar: { v: 5.5, slow: 0.82, back: 40, col: 0x9a968c }, tire: { v: 3, slow: 0.93, back: 30, col: 0x1e1f21 }, drum: { v: 2.5, slow: 0.96, back: 30, col: 0x2f5a8a },
    // v37 용암 채석장 광차 · 바위 무더기 / 빙판 호수 눈사람 · 얼음 덩어리
    cart: { v: 5, slow: 0.84, back: 40, col: 0x8a4a2a }, rock: { v: 4.5, slow: 0.86, back: 35, col: 0x5a4f46 }, snow: { v: 1.5, slow: 0.97, back: 25, col: 0xeef3f8 }, ice: { v: 4, slow: 0.88, back: 35, col: 0xb8daea } };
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
    // v37 광차: 녹슨 통 + 검은 안쪽 + 바퀴 넷 · 바위 무더기: 큰 돌 + 작은 돌 · 눈사람: 몸 · 머리 · 당근 코 · 얼음 덩어리: 푸른 판
    if (L.some((p) => p.kind === 'cart')) {
      mk('cart', new THREE.CylinderGeometry(0.78, 0.6, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0), 0x8a4a2a, (p) => { _o.position.set(p.cx, p.gy + 0.25, p.cz); _o.scale.set(p.sx / 1.1, 0.95, p.sz / 1.1); });
      mk('cart', box1, 0x2a2420, (p) => { _o.position.set(p.cx, p.gy + 1.05, p.cz); _o.scale.set(p.sx * 0.78, 0.18, p.sz * 0.78); });
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mk('cart', new THREE.CylinderGeometry(0.2, 0.2, 0.12, 10).rotateZ(Math.PI / 2), 0x2b2b2b, (p) => { _o.position.set(p.cx + a * p.sx * 0.42, p.gy + 0.2, p.cz + b * p.sz * 0.3); _o.scale.set(1, 1, 1); });
    }
    if (L.some((p) => p.kind === 'rock')) {
      mk('rock', new THREE.DodecahedronGeometry(0.75, 0).scale(1, 0.75, 1), 0x5a4f46, (p) => { _o.position.set(p.cx, p.gy + 0.5, p.cz); _o.scale.set(1, 1, 1); });
      mk('rock', new THREE.DodecahedronGeometry(0.4, 0), 0x3b3430, (p) => { _o.position.set(p.cx + 0.45, p.gy + 1.05, p.cz - 0.2); _o.scale.set(1, 1, 1); });
    }
    if (L.some((p) => p.kind === 'snow')) {
      mk('snow', new THREE.SphereGeometry(0.55, 12, 8), 0xeef3f8, (p) => { _o.position.set(p.cx, p.gy + 0.5, p.cz); _o.scale.set(1, 1, 1); });
      mk('snow', new THREE.SphereGeometry(0.36, 12, 8), 0xf6f9fc, (p) => { _o.position.set(p.cx, p.gy + 1.22, p.cz); _o.scale.set(1, 1, 1); });
      mk('snow', new THREE.ConeGeometry(0.06, 0.3, 6).rotateX(Math.PI / 2), 0xff8a2a, (p) => { _o.position.set(p.cx, p.gy + 1.25, p.cz + 0.38); _o.scale.set(1, 1, 1); });
      mk('snow', new THREE.CylinderGeometry(0.22, 0.24, 0.28, 10), 0x2a2a2a, (p) => { _o.position.set(p.cx, p.gy + 1.66, p.cz); _o.scale.set(1, 1, 1); });
    }
    if (L.some((p) => p.kind === 'ice')) mk('ice', box1, 0xb8daea, (p) => { _o.position.set(p.cx, p.gy - 0.05, p.cz); _o.scale.set(p.sx, p.h + 0.05, p.sz); });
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
    } else if (p.kind !== 'drum') {   // v37 광차 · 바위 · 눈사람 · 얼음: 그 색 조각 여럿
      const n = p.kind === 'snow' ? 7 : 5, cs = { cart: [0x8a4a2a, 0x2b2b2b], rock: [0x5a4f46, 0x3b3430], snow: [0xeef3f8, 0xffffff], ice: [0xb8daea, 0xe8f4fb] }[p.kind] || [p.col, p.col];
      for (let i = 0; i < n; i++) { const v = out(2.2), s = rnd(0.25, p.kind === 'snow' ? 0.5 : 0.6); chip(p.cx + rnd(-0.4, 0.4), y, p.cz + rnd(-0.4, 0.4), cs[i % 2], v[0], v[1], v[2], s, s * rnd(0.6, 1), s); }
      FX.puff(p.cx, y, p.cz, p.kind === 'snow' || p.kind === 'ice' ? 0xf2f6fa : 0x6a655c, 1.2, 0.6, 2, 0.5);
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
    ramDmg0(a, b, vr, ka, kb, nx, nz, fa, fb);
    // v44 꽁꽁 언 차: 세게 부딪치면 (같은 편이라도) 얼음이 깨져 풀림 — 그 차를 움직이는 기기가 정해 알림
    if (vr > FRZ.brk) for (const v of [a, b]) if (v.icG && v.frzT > G.time && !v.dip && local(v) && G.time > (v.dipT || 0) - FRZ.cd + 0.5) { thaw(v, true); if (G.net) Net.ev({ k: 'dmx', tw: v.driver ? v.driver.id : -1 }); }
  }
  function ramDmg0(a, b, vr, ka, kb, nx, nz, fa, fb) {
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
    if (vr > BUMP.v) for (const [u, o] of [[a, b], [b, a]]) if (u.type === 'uaz' && abOn(u)) { daze(o, BUMP.dz); FX.puff((a.pos.x + b.pos.x) / 2, (a.pos.y + b.pos.y) / 2 + 1, (a.pos.z + b.pos.z) / 2, 0xffc860, 1.3, 0.3, 2, 0.5); if (u.driver && u.driver.isPlayer) HUD.toast('강철 범퍼 — 기절!', 'ok'); }   // v37.4 강철 범퍼로 세게 받으면 기절
    const pl = G.player && G.player.veh;
    if (pl === a || pl === b) { const hit = pl === a ? fB : fA, mine = pl === a ? fA : fB; if (vr > 7 && hit >= RAM.side && mine <= RAM.front && G.time - (RAM.tT || -9) > 1.5) { RAM.tT = G.time; HUD.toast('옆구리 들이받기!', 'ok'); } }
  }
  const derby = {
    tip: '차량 난투: 모두 차(또는 말)를 타고 싸웁니다. 적 차를 들이받아 부수세요 — 차가 터지면 탈락합니다. 초록 렌치로 수리하고, 먼저 30킬 하는 팀이 이깁니다. 둥근 발사대를 밟으면 앞으로 높이 날아갑니다 (떨어져도 다치지 않음). 경기장마다 효과가 다릅니다 (관중 선물 · 용암 · 빙판).',
    // v37 경기장마다 다른 시작 안내
    get startMsg() { const a = G.dm && G.dm.arena; return a === 'quarry' ? '용암 채석장: 적을 용암 웅덩이에 밀어 넣으세요! 붉은 원 = 곧 불덩이가 떨어짐' : a === 'icelake' ? '빙판 호수: 얼음이 미끄럽습니다 — 적을 얼음 구멍에 밀어 넣으면 물기둥과 함께 꽁꽁 얼어붙습니다 (언 차는 더 크게 부서짐)' : '적 차를 들이받으세요! 옆구리를 노리면 크게 부서집니다 · 관중이 던지는 선물 상자를 주우세요'; },
    respawnMsg: '새 차로 출발 — 2.5초 동안 보호됩니다',
    ready() { DFX.prewarm(); },   // 로딩 마무리 직전: 셰이더 미리 만들기
    setup(S) {
      S.derby = true; S.vehLock = true; S.wallK = 0.35; S.bot = derbyBot; S.ramDmg = ramDmg; S.vehDmgK = vehDmgK;
      D = { picks: [], mines: new Map(), pads: [], q: false, arrows: [], bolts: [], chains: [], stArcs: [], mzT: [], gifts: new Map(), giftDone: new Set(), haz: null, hz: [], jps: [], sand: [], hooks: [], clones: [], sandEl: null, dust: { quarry: 0x8a7a6c, icelake: 0xf2f7fb }[S.arena] || 0xc8bba4, eru: null, blizEl: null };
      S.dust = D.dust; S.pass = (a, b) => ghost(a) || ghost(b); DFX.init(G.scene); Skid.tint(W.arena.hazard && W.arena.hazard.kind === 'hole' ? 0x6d93a8 : 0x0a0a0a);   // v44 유령 페달은 차를 그대로 통과 (08_vehicle.js vehVeh) · 입자 묶음
      try { Knight.prewarm(TEAM_COL); } catch (e) { console.warn(e); }   // v37.1 기사 갑옷을 미리 만들어 둠 (처음 쓸 때 멈칫하지 않게)
      S.animalDown = animalDown; S.muK = muK;   // v37 말 최후의 돌격 · 빙판
      hazardInit();
      for (const [x, z] of (W.arena && W.arena.jpads) || []) { const y = W.arena.G0, g = DFX.launcher({ quarry: 0xff8a2a, icelake: 0x5ad0ff }[S.arena] || 0xffc42a); g.position.set(x, y, z); G.scene.add(g); D.jps.push({ x, z, y, g }); }   // v44 발사대
      for (const [x, z] of (W.arena && W.arena.dpads) || PADS) D.pads.push({ x, z, y: heightAt(x, z) });
      D.padG = padsMesh(D.pads); G.scene.add(D.padG);
      // 사람이 장착한 차량 스킨 모델은 미리 (운전석에 앉는 순간 처음 만들면 한 박자 멈춤 — 11_game.js 와 같음)
      for (const c of CHARS) if (c.vlook) for (const t in c.vlook) { const id = c.vlook[t]; if (id && VehModels.has(id)) try { VehModels.instance(t, id, c.evo && c.evo[id] ? c.evo[id] | 0 : 0); } catch (e) { console.warn(e); } }
      abHud(true);
      for (const [x, z] of (W.arena && W.arena.dpicks) || PICKS) { const y = heightAt(x, z), g = wrenchMesh(y); g.position.set(x, y, z); G.scene.add(g); D.picks.push({ x, z, y, g, readyT: 0 }); }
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
      if (W.arena.tick) W.arena.tick(G.time); if (W.arena.score && G.dm) W.arena.score(G.dm.score, dmRules('derby').killTarget);   // v44 관중 들썩임 · 전광판 점수
      propsUpdate(dt); extrasUpdate(dt); hazardUpdate(dt); eruptUpdate(dt); giftUpdate(dt); blizUpdate(dt);   // v37 경기장 효과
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
        if ((Math.abs(v.pos.x) > AH() + 1 || Math.abs(v.pos.z) > AH() + 1) && !(v.burnT > 0)) Veh.damage(v, 1e6, v.lastHitBy, 'crash');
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
      for (const v of Veh.list) { dropBeacon(v); knightOff(v, true); v.spdK = 1; if (v.plow) { if (v.plow.parent) v.plow.parent.remove(v.plow); v.plow = null; } }
      mapFxDispose();
      propsDispose();
      if (D) { for (const m of [...D.mines.values()]) delMine(m, false); if (D.padG) { if (D.padG.parent) D.padG.parent.remove(D.padG); D.padG.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); } }
      abHud(false);
      D = null;
    },
    get picks() { return D ? D.picks : []; },
    get mines() { return D ? [...D.mines.values()] : []; },
    get fx() { return D; },   // v37 시험용 (천둥 창 · 선물 · 위험 지대)
    DCAR, DCAR_KEYS, myCar, useAb, useAb2,
    // v36 같이 하기: 다른 기기 캐릭터의 상태 (charNet) — 차 번호 vn 의 차가 이 목숨(life)의 차가 아니면 새로 만든다 (그 뒤 10_net.js 가 태움)
    netCar(c, vn, life, a) {
      if (!D || vn !== c.id || !Number.isInteger(life) || life < 1 || !Number.isFinite(a[1]) || !Number.isFinite(a[3])) return;
      const o = Net.vehAt(vn); if (o && o.lifeTag === life && !(o.dead && !(o.smokeT > 27) && !(o.T.animal && o.deadT < 3))) return;   // 같은 목숨인데 이 기기에서만 부서진 차(주인 기기에선 멀쩡 — 받은 상태가 차에 탄 채 살아 있음)도 새로
      if (o) for (const r of o.seats) if (r && !own(r)) Veh.exit(r, true, true);
      const v = makeCar(c, life, clamp(a[1], -AH() + 2, AH() - 2), clamp(a[3], -AH() + 2, AH() - 2), Number.isFinite(a[4]) ? a[4] : 0);
      beacon(v, c.team);
    },
    onNet(e) {
      if (D && Number.isInteger(e.w) && D.picks[e.w]) D.picks[e.w].readyT = G.time + PK.back;
      if (Number.isInteger(e.ab)) { const c = chOf(e.ab); if (c && !own(c) && c.veh) useAb(c, true); }   // 다른 기기 사람 · 봇이 능력을 씀 (효과 · 범퍼 피해)
      if (Number.isInteger(e.ab2)) { const c = chOf(e.ab2); if (c && !own(c) && c.veh) useAb2(c, true); }   // v36.2 두 번째 능력 (범위 피해는 이 기기 차만)
      if (Array.isArray(e.sl) && e.sl.length === 4 && e.sl.every(Number.isFinite) && Math.abs(e.sl[1]) < AH() + 12 && Math.abs(e.sl[3]) < AH() + 12) { const c = chOf(e.sl[0]); if (c && !own(c)) slam(c, e.sl[1], e.sl[2], e.sl[3], false); }   // 오토바이 덮치기 착지
      if (Array.isArray(e.mn) && e.mn.length === 4 && e.mn.every(Number.isFinite) && Math.abs(e.mn[1]) < AH() && Math.abs(e.mn[2]) < AH()) addMine(e.mn[0], e.mn[1], e.mn[2], e.mn[3]);   // 기름통을 놓음
      if (Number.isFinite(e.mb) && D && D.mines.has(e.mb)) boomMine(D.mines.get(e.mb), false);   // 기름통이 터짐 (밟은 차의 기기가 알림)
      if (D && Array.isArray(e.th) && (e.th.length === 2 || e.th.length === 3) && e.th.every(Number.isInteger)) { const c = chOf(e.th[0]); if (c && !own(c) && c.veh) { c.veh.ab2T = G.time + 0.5; fireLance(c, e.th[1], e.th[2] === 1); } }
      if (D && Array.isArray(e.tc) && e.tc.length >= 6 && e.tc.length <= 9 && e.tc.every(Number.isInteger)) { const c = chOf(e.tc[0]); if (c && !own(c)) chainZap(c.id, c.team, e.tc[1] / 100, e.tc[2] / 100, e.tc[3] / 100, e.tc[4] === 1, e.tc.slice(5)); }   // v37.1 연쇄 번개   // v37.1 말 천둥 창
      if (D && Number.isInteger(e.ls)) { const c = chOf(e.ls); if (c && !own(c) && c.veh && c.veh.type === 'horse') lastStand(c.veh, c, false); }   // 최후의 돌격 (보이기만)
      if (D && Number.isInteger(e.lr)) { const c = chOf(e.lr); if (c && !own(c) && c.veh) { c.veh.lsT = 0; FX.puff(c.veh.pos.x, c.veh.pos.y + 1.4, c.veh.pos.z, 0xffe27a, 1.8, 0.6, 2.4, 0.8); } }
      if (D && Number.isInteger(e.gf) && e.gf >= 0 && e.gf < 999) { const q = D.gifts.get(e.gf); if (q) takeGift(q, null, false); else D.giftDone.add(e.gf); }   // 관중 선물을 다른 기기가 주움
      if (D && Array.isArray(e.dp) && e.dp.length === 2 && e.dp.every(Number.isInteger) && D.hz[e.dp[1]] && D.hz[e.dp[1]].Z.kind === 'hole') { const c = chOf(e.dp[0]); if (c && !own(c) && c.veh && !c.veh.dead) dip(c.veh, e.dp[1], c.veh.vx || 0, c.veh.vz || 0); }   // v44 얼음 구멍에 빠짐
      if (D && Number.isInteger(e.tw)) { const c = chOf(e.tw); if (c && !own(c) && c.veh) thaw(c.veh, true); }   // 얼음이 깨짐
      if (D && Array.isArray(e.hk) && e.hk.length === 2 && e.hk.every(Number.isInteger)) { const c = chOf(e.hk[0]), t = chOf(e.hk[1]); if (c && !own(c) && c.veh && t && t.team !== c.team) hookFire(c, t.id); }   // v44 작살 윈치
      if (P && Number.isInteger(e.b) && P.list[e.b]) breakProp(P.list[e.b], Number.isFinite(e.x) ? e.x : 0, Number.isFinite(e.z) ? e.z : 0, false);   // 다른 기기 차가 장애물을 부숨
    },
  };

  const MODES = { brawl, derby };
  return { get: (type) => MODES[type] || null, brawl, derby, botNade, MELEES, NADES };
})();
