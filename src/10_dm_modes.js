// ============================================================
// 10_dm_modes.js — v35 새 모드 두 가지 (10_dm.js 데스매치 틀 위에 규칙만 얹음: 팀 · 점수 · 부활 · 결과 화면은 그대로)
//  · 난투전(brawl): 총 없음. 부활할 때마다 무작위 근접 무기(식칼·마체테·프라이팬·쇠지렛대) + 투척 무기 2개
//    투척 무기는 9초마다 하나씩 채워짐(최대 3개 · 세열·충격·화염병이 많고 섬광·연막은 가끔) · 방어구 없음 · 30킬 먼저 · 최대 8분
//    봇: 적이 보이면 곧장 달려들어 휘두르고, 5~24m 면 거리에 맞는 투척 무기를 던진다 (기본 판단은 맨손이면 싸움을 피함 → 여기서 대신 판단)
//  · 차량 난투(derby): 크래시 볼(02_world_arena.js bowl)에서 모두 차를 타고 시작 — 차가 곧 목숨
//    내릴 수 없음(G.dm.vehLock · 08_vehicle.js exit) · 탄 사람은 다치지 않고 차가 대신 맞음(06_combat.js applyDamage) — 차가 터지면 탈락
//    들이받힌 차를 부순 사람 = 마지막으로 들이받은 다른 팀 운전자 (08_vehicle.js vehVeh → lastHitBy) · 담·장애물에 박힌 피해는 35%만(G.dm.wallK)
//    부활하면 새 차(세단·픽업·UAZ 중 무작위) · 2.5초 보호(v.prot) · 차 지붕에 팀 색 표시등 · 터진 차는 7초 뒤 치움
//    수리 렌치 4곳: 차로 지나가면 내구도 +40% (불붙은 차도 살아남) · 20초 뒤 다시 생김 · 15킬 먼저 · 최대 8분 · 혼자(봇과)만
//    봇: 길찾기 없이 직접 운전 — 가까우면서 앞에 있는 적 차를 골라 앞날 자리(속도 × 앞섬)를 겨눠 돌진, 크게 돌 땐 핸드브레이크,
//    담이 적보다 가까우면 피해 감, 멈춰 끼면 후진, 뒤집히면 세움, 내구도가 낮으면 렌치부터
//  DMX.get(type) → 모드 객체 { setup(S), spawn(c, sp, first), update(dt), dispose(), tip, startMsg, respawnMsg }
// ============================================================
const DMX = (() => {
  const own = (c) => !c.net || c.net.mine;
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
      if (!tgt || !tr) return false;
      if (tr.visible) {
        if (b.state !== 'COMBAT' && G.time - tr.first < tr.react * 0.6) { b.setState('DETECT'); return true; }
        if (b.grenadeCd <= 0 && !c.nadeQ && Math.random() < (THROW_P[b.d.key] || 0.12)) { const nt = botNade(c, tr.dist); if (nt) { b.throwAt(tr, nt); b.grenadeCd = rnd(4, 7); } }
        if (b.state !== 'COMBAT') b.setState('COMBAT');
        return true;
      }
      if (G.time - tr.last < 3.5) { if (b.state !== 'COMBAT') b.setState('COMBAT'); return true; }   // 방금 놓친 적: 마지막 본 자리로 쫓아감 (COMBAT 이 처리)
      return false;
    },
  };
  const brawl = {
    tip: '난투전: 총이 없습니다! 근접 무기와 투척 무기로 싸웁니다. 투척 무기는 9초마다 채워지고, 먼저 30킬 하는 팀이 이깁니다.',
    startMsg: '총 없음 — 근접 무기로 달려들고, 투척 무기(G)로 몰아붙이세요',
    respawnMsg: '부활 — 새 근접 무기 · 2초 동안 보호됩니다',
    setup(S) { S.brawl = true; S.bot = brawlBot; },
    spawn(c) {
      const inv = c.inv;
      inv.weapons = [null, null, null]; inv.items = {}; inv.gear = { helmet: null, vest: null, bag: null };
      let m = pick(MELEES); if (m === c.brawlM) m = pick(MELEES); c.brawlM = m;   // 직전과 같은 것은 덜 나오게
      inv.melee = m; inv.cur = -1; c.swing = null; if (c.ka) c.ka.held = false;
      c.rl = null; c.cycle = null; c.equipT = 0.35; c.fireCd = 0; c.bloom = 0; c.burstQ = 0; c.nadeQ = null;
      for (let i = 0; i < BR.start; i++) addNade(c, true);
      c.nadeT = G.time + BR.every;
      c.setVisibleGear();
      if (c.isPlayer) setTimeout(() => { if (G.dm && c.alive && c.inv.melee === m) Audio.melee('draw', m, null, true); }, 150);
      return `${ITEMS[m].name} + 투척 무기 ${BR.start}개`;
    },
    update() {
      for (const c of CHARS) {
        if (!own(c) || !c.alive) continue;
        if (sum(c.inv) >= BR.cap) { c.nadeT = G.time + BR.every; continue; }   // 가득 차 있으면 하나 쓴 뒤부터 다시 잼
        if (G.time >= (c.nadeT || 0)) { addNade(c); c.nadeT = G.time + BR.every; }
      }
    },
    dispose() {},
  };

  // ================= 차량 난투 =================
  const CARS = [['sedan', 4], ['pickup', 3], ['uaz', 3]];
  const TEAM_COL = [0x3d8bff, 0xff4a3d];
  const PICKS = [[-31, 0], [31, 0], [0, -21], [0, 21]];   // 수리 렌치 자리 (가운데 기둥·점프대·출발 구역을 피함)
  const PK = { r: 3.4, heal: 0.4, back: 20 };
  // 운전 실력: lead 앞날 겨누기 · gain 조향 세기 · wob 흔들림 · flip 뒤집힌 뒤 세우기까지(초) · thr 최대 가속
  const DRV = { easy: { lead: 0.1, gain: 1.7, wob: 0.35, flip: 2.2, thr: 0.82 }, normal: { lead: 0.6, gain: 2.2, wob: 0.15, flip: 1.5, thr: 0.95 },
    hard: { lead: 0.95, gain: 2.6, wob: 0.05, flip: 1.0, thr: 1 }, extreme: { lead: 1.1, gain: 3.0, wob: 0, flip: 0.7, thr: 1 } };
  let D = null;   // { picks: [{x, z, y, g, readyT}], mat }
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
    const T = v.T, b = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.2, 0.36), new THREE.MeshBasicMaterial({ color: TEAM_COL[team] }));
    b.position.set(0, T.H + 0.1, T.zc - 0.1); v.P.root.add(b); v.beacon = b;   // 지붕 위 팀 색 표시등
  }
  function dropBeacon(v) { if (v.beacon) { if (v.beacon.parent) v.beacon.parent.remove(v.beacon); v.beacon.geometry.dispose(); v.beacon.material.dispose(); v.beacon = null; } }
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
    return true;
  }
  const derbyBot = { think: derbyThink, update: derbyDrive };
  // 들이받기 피해 (08_vehicle.js vehVeh 가 부름): 다가오던 속도 vr(m/s)에서 2m/s 를 뺀 만큼의 1.5제곱 × 8 — 시속 30km 맞부딪힘 ≈ 세단 11%,
  //  60km ≈ 30% · 가벼운 쪽이 더(k) · 맞은 자리: 옆구리 ×1.5 · 뒤 ×1 · 앞(범퍼로 들이받음) ×0.55 · 같은 팀끼리는 없음 · 같은 두 차는 0.3초에 한 번
  const RAM = { k: 8, v0: 2, side: 1.5, rear: 1, front: 0.55 };
  function ramDmg(a, b, vr, ka, kb, nx, nz, fa, fb) {
    const da = a.driver || a.lastDriver, db = b.driver || b.lastDriver; if (!da || !db || da.team === db.team || vr <= RAM.v0) return;
    if ((a.ramW === b && G.time - a.ramT < 0.3) || (b.ramW === a && G.time - b.ramT < 0.3)) return;
    a.ramW = b; a.ramT = G.time; b.ramW = a; b.ramT = G.time;
    const base = RAM.k * Math.pow(vr - RAM.v0, 1.5);
    // n 은 b → a 쪽. a 에게 맞은 자리는 -n 방향, b 에게는 +n 방향
    const face = (f, dx, dz) => { const c = f[0] * dx + f[1] * dz; return c > 0.7 ? RAM.front : c < -0.7 ? RAM.rear : RAM.side; };
    const fA = face(fa, -nx, -nz), fB = face(fb, nx, nz);
    Veh.damage(a, base * ka * 2 * fA * a.T.crash / 1.5, db, 'crash');
    Veh.damage(b, base * kb * 2 * fB * b.T.crash / 1.5, da, 'crash');
    const pl = G.player && G.player.veh;
    if (pl === a || pl === b) { const hit = pl === a ? fB : fA, mine = pl === a ? fA : fB; if (vr > 7 && hit >= RAM.side && mine <= RAM.front && G.time - (RAM.tT || -9) > 1.5) { RAM.tT = G.time; HUD.toast('옆구리 들이받기!', 'ok'); } }
  }
  const derby = {
    tip: '차량 난투: 모두 차를 타고 싸웁니다. 적 차를 들이받아 부수세요 — 차가 터지면 탈락합니다. 초록 렌치로 수리하고, 먼저 15킬 하는 팀이 이깁니다.',
    startMsg: '적 차를 들이받으세요! 옆구리를 노리면 크게 부서집니다 · 초록 렌치 = 수리',
    respawnMsg: '새 차로 출발 — 2.5초 동안 보호됩니다',
    setup(S) {
      S.derby = true; S.vehLock = true; S.wallK = 0.35; S.bot = derbyBot; S.ramDmg = ramDmg;
      D = { picks: [] };
      for (const [x, z] of PICKS) { const y = heightAt(x, z), g = wrenchMesh(y); g.position.set(x, y, z); G.scene.add(g); D.picks.push({ x, z, y, g, readyT: 0 }); }
    },
    spawnPen(sp) { let n = 0; for (const o of Veh.list) if (!o.dead && Math.hypot(o.pos.x - sp.x, o.pos.z - sp.z) < 5.5) n++; return n * 60; },
    spawn(c, sp) {
      const inv = c.inv; inv.weapons = [null, null, null]; inv.items = {}; inv.melee = null; inv.cur = 0; inv.gear = { helmet: null, vest: null, bag: null };
      c.swing = null; c.rl = null; c.cycle = null; c.nadeQ = null;
      const type = wpick(CARS), q = freeSpot(sp);
      const v = Veh.make(type, q[0], q[1], sp.yaw);
      v.prot = G.time + 2.5; v.derbyTeam = c.team;
      if (!Veh.enter(c, v, 0)) { c.setVisibleGear(); return ''; }
      beacon(v, c.team);
      if (c.brain) { c.brain.dTgt = null; c.brain.dPick = null; c.brain.revT = 0; c.brain.slowT = 0; c.brain.flipT = 0; }
      c.setVisibleGear();
      return `${v.T.name} (내구도 ${v.T.hp})`;
    },
    update(dt) {
      if (!D) return;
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
          v.burnT = 0; v.hp = Math.min(v.T.hp, Math.max(v.hp, 0) + v.T.hp * PK.heal); v.smokeT = 0;
          p.readyT = G.time + PK.back;
          if (v.driver.isPlayer) { HUD.toast(was ? '불을 끄고 수리했습니다! 내구도 +40%' : '수리 — 내구도 +40%', 'ok'); Audio.ui(); }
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
        if (!v.seats.some(Boolean) && !v.dead && v.derbyTeam !== undefined && !(v.burnT > 0)) { v.emptyT = v.emptyT || G.time + 3; if (G.time > v.emptyT) Veh.damage(v, 1e6, v.lastHitBy, 'crash'); }   // 주인 없는 차 (나가기 등)
        else v.emptyT = 0;
        if ((Math.abs(v.pos.x) > 49 || Math.abs(v.pos.z) > 49) && !(v.burnT > 0)) Veh.damage(v, 1e6, v.lastHitBy, 'crash');
      }
    },
    dispose() {
      if (D) for (const p of D.picks) { if (p.g.parent) p.g.parent.remove(p.g); p.g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
      for (const v of Veh.list) dropBeacon(v);
      D = null;
    },
    get picks() { return D ? D.picks : []; },
  };

  const MODES = { brawl, derby };
  return { get: (type) => MODES[type] || null, brawl, derby, botNade, MELEES, NADES };
})();
