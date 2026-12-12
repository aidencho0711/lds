// ============================================================
// 08_flaredrop.js — v31 플레어건 보급: 하늘로 쏜 신호탄이 터진 자리로 수송기가 와서 BRDM 장갑차를 낙하산 셋으로 떨어뜨린다
//  · 신호탄 터짐(06_combat_lob.js flareBurst) → call(x, z) — 같이 하기 파티원이면 방장에게 'fdq' 요청, 방장·혼자면 start
//  · start: 가까운 평지(BRDM 이 놓일 수 있는 곳)를 고르고 땅에 붉은 연막 → 수송기가 650m 밖에서 날아와 그 위에서 투하
//  · 낙하: BRDM 모양(+ 큰 낙하산 셋 · 줄)이 초속 11m 로 내려옴 → 착지하면 진짜 차량(Veh.make) — 같이 하기는 방장이 만들고 번호를 알림('vadd')
//    파티원 기기는 같은 낙하를 보여 주다가 땅에 닿으면 방장의 'vadd' 를 기다려 바꿔 낌 (netLanded)
//  · 지도·미니맵: 보급 표시(Airdrop.markers 에 덧붙임) · 데스매치에는 없음 · 훈련장에서도 됨
// ============================================================
const FlareDrop = (() => {
  let scene = null, planes = [], drops = [], asked = new Map(), seq = 0;   // asked: 보낸 사람(uid) → { t 마지막 요청 시각, n 횟수 } (꾸민 요청으로 끝없이 부르지 못하게) · seq: 보급 번호 (방장이 정해 'fdrop'·'vadd' 에 실음)
  const ASK_GAP = 20, ASK_MAX = 4;   // 파티원 한 사람이 20초에 한 번 · 경기마다 4번까지 (플레어건은 경기에 1~3개뿐)
  const ALT = 210, FALL = 11, SPEED = 80, L = 650, r2 = (v) => Math.round(v * 100) / 100;
  function init(sc) { dispose(); scene = sc; }
  // 낙하 모양만 치움 (붉은 연막은 착지 뒤 30초까지 남김) · 새로 만든 줄만 버림 — 차체·낙하산 모양은 다른 것과 함께 쓰는 것
  function clear(d) { if (!d.obj) return; if (scene) scene.remove(d.obj); const ln = d.obj.userData.lines; if (ln) { ln.geometry.dispose(); ln.material.dispose(); } d.obj = null; }
  function noSmoke(d) { if (!d.smoke) return; if (scene) scene.remove(d.smoke.g); for (const s of d.smoke.parts) s.material.dispose(); d.smoke = null; }
  function noPlane(p) { if (scene) scene.remove(p.mesh); p.mesh.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }   // buildPlane 의 재질은 lam() 공용
  function dispose() {
    for (const p of planes) noPlane(p); for (const d of drops) { clear(d); noSmoke(d); }
    planes = []; drops = []; scene = null; asked = new Map(); seq = 0;
  }
  // 쏜 사람 기기: 신호탄이 하늘에서 터짐 → 보급 요청
  function call(x, z, by) {
    if (!scene || G.dm) return;
    if (by && by.isPlayer) HUD.toast('신호탄 확인 — 보급 수송기가 이 자리로 BRDM 을 싣고 옵니다', 'ok');
    const sx = by ? by.pos.x : x, sz = by ? by.pos.z : z;   // 신호탄이 물·숲 위에서 터지면 쏜 사람 근처에 내림
    if (G.net && !Net.isHost()) { Net.ev({ k: 'fdq', x: r2(x), z: r2(z), sx: r2(sx), sz: r2(sz) }); return; }
    start(x, z, undefined, false, { sx, sz, mine: !!(by && by.isPlayer) });
  }
  // BRDM 이 놓일 자리: 신호탄 바로 아래부터 바깥으로 찾음 (마른 평지 · 건물·나무·다른 차와 떨어짐)
  function pickSpot(x, z, yaw) {
    for (let r = 0; r <= 90; r += 5) for (let k = 0, n = r ? Math.ceil(r / 2.5) : 1; k < n; k++) {
      const a = (k / n) * TAU + r * 0.37, px = clamp(x + Math.cos(a) * r, -HALF + 30, HALF - 30), pz = clamp(z + Math.sin(a) * r, -HALF + 30, HALF - 30);
      if (drops.some((d) => !d.done && Math.hypot(d.x - px, d.z - pz) < 14)) continue;   // 아직 내려오는 다른 BRDM 자리와 겹치지 않게
      if (Veh.spotOk('brdm', px, pz, yaw)) return { x: px, z: pz };
    }
    return null;
  }
  // 방장·혼자: 자리를 정해 알림 / 파티원(remote): 방장이 정한 자리
  // 방장·혼자가 수송기를 보냄 (q: { sx, sz 쏜 사람 자리 · mine 내가 쏨 · from 요청한 파티원 uid }) / 파티원(remote): 방장이 정한 자리
  //  방장: 파티원 요청은 사람마다 ASK_GAP 초에 한 번 · 경기마다 ASK_MAX 번까지 (그보다 많은 요청은 꾸민 것 — 한 사람이 다른 사람 몫을 막지 못하게 사람마다 셈)
  function request(e, from) {
    const ok = (v) => Number.isFinite(v) && Math.abs(v) <= HALF, a = asked.get(from) || { t: -1e9, n: 0 };
    if (!scene || G.dm || !ok(e.x) || !ok(e.z) || G.time - a.t < ASK_GAP || a.n >= ASK_MAX) return;
    a.t = G.time; a.n++; asked.set(from, a); start(e.x, e.z, undefined, false, { sx: ok(e.sx) ? e.sx : e.x, sz: ok(e.sz) ? e.sz : e.z, from });
  }
  function start(x, z, a, remote, q, id) {
    if (!scene || G.dm) return;
    const ang = Number.isFinite(a) ? a : Math.random() * TAU, yaw = ang;
    let spot = { x, z };
    if (!remote) {
      spot = pickSpot(x, z, yaw) || (q && Number.isFinite(q.sx) ? pickSpot(q.sx, q.sz, yaw) : null);
      if (!spot) { if (q && q.from && G.net) Net.ev({ k: 'fdno' }, q.from); else if (!q || q.mine) failed(); return; }
      id = ++seq;
    }
    if (G.net && !remote) Net.ev({ k: 'fdrop', i: id, x: r2(spot.x), z: r2(spot.z), a: Math.round(ang * 1000) / 1000 });
    const dx = Math.cos(ang), dz = Math.sin(ang), mesh = buildPlane(); mesh.scale.setScalar(0.8); mesh.rotation.y = Math.atan2(dx, dz); scene.add(mesh);
    planes.push({ x0: spot.x - dx * L, z0: spot.z - dz * L, dx, dz, t: 0, mesh, spot, id, yaw, remote: !!remote, dropped: false });
    const d = { id, x: spot.x, z: spot.z, yaw, gy: heightAt(spot.x, spot.z), y: ALT - 6, t: 0, obj: null, landed: false, falling: false, remote: !!remote, landT: 0, smoke: null, done: false };
    addSmoke(d); drops.push(d);
    HUD.toast('BRDM 보급 수송기가 접근 중입니다 — 붉은 연막 자리', 'info');
  }
  // 낙하 모양: BRDM + 큰 낙하산 셋 + 줄 · 초속 11m 로 약 18초
  //  줄: 차체 들어 올림 고리 넷(05_models_veh_brdm.js) → 포탑 위 모음 고리 → 낙하산마다 한 줄(낙하산 줄이 모이는 점)
  //  낙하산은 바깥으로 0.5rad 기울여 서로 겹치지 않게 · 나온 뒤 1.8초 동안 펼쳐짐 · 땅에 닿으면 옆으로 쓰러지며 접히고 줄어 사라짐 (차는 진짜 차량으로 바꿔 낌)
  const LIFT = [[0.8, 2.01, 1.3], [-0.8, 2.01, 1.3], [0.8, 1.81, -2.2], [-0.8, 1.81, -2.2]], CS = 2.1, TILT = 0.5, RL = 3.2, MY = 6.2, MZ = -0.4, CK = 0.85;   // CK: 낙하산 모형의 줄 모이는 높이 (05_models.js canopy)
  function dropModel(d) {
    const g = new THREE.Group(), P = VehModels.instance('brdm'); g.add(P.root);
    const piv = [];
    for (let i = 0; i < 3; i++) { const p = new THREE.Group(), c = Models.canopy(); c.position.y = -CK; c.rotation.y = i * 0.7; p.add(c); g.add(p); piv.push({ p, a: i / 3 * TAU + Math.PI / 2 }); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array((LIFT.length + 3) * 6), 3));
    const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2a2620 })); lines.frustumCulled = false; g.add(lines);
    g.userData = { veh: P.root, piv, lines };
    rig(g, 0, 0, 0, 1); return g;
  }
  // 낙하산·줄 자리 (차 로컬): open 0~1 펼침 · fold 0~1 접힘 · t 흔들림 · vis 0~1 크기(사라질 때)
  //  접힘: 앞 반(f1)은 바깥으로 쓰러지며 내려옴 → 뒤 반(f2)은 바람이 빠져 땅 위에 납작하게 펼쳐짐 (차 둘레 GR 거리 · 줄은 가까운 가장자리로)
  const _u = new THREE.Vector3(), _Y = new THREE.Vector3(0, 1, 0), RIM = 2.98, CORD = 6.0, XZE = 0.75, SYE = 0.06, GR = 3.2 + RIM * CS * XZE;   // RIM·CORD: 낙하산 모형 테 반지름·테까지 줄 높이
  function rig(g, open, fold, t, vis) {
    const U = g.userData, A = U.lines.geometry.attributes.position.array, my = MY - fold * (MY - 2.6), f1 = smoothstep01(clamp(fold / 0.55, 0, 1)), f2 = smoothstep01(clamp((fold - 0.45) / 0.55, 0, 1)), fs = smoothstep01(fold);
    let n = 0; const put = (x, y, z) => { A[n++] = x; A[n++] = y; A[n++] = z; };
    for (const e of LIFT) { put(e[0], e[1], e[2]); put(0, my, MZ); }
    for (const q of U.piv) {
      const ca = Math.cos(q.a), sa = Math.sin(q.a), tl = (TILT + 0.8 * f1 + Math.sin(t * 0.9 + q.a * 2) * 0.025 * (1 - fold)) * (1 - f2);
      _u.set(ca * Math.sin(tl), Math.cos(tl), sa * Math.sin(tl));
      const o = 0.15 + 0.85 * open, br = 1 + Math.sin(t * 2.1 + q.a) * 0.015 * open * (1 - fold), xzK = o * br * (1 - (1 - XZE) * f2), syK = (0.5 + 0.5 * open) * (1 - 0.6 * f1) * (1 - 0.85 * f2);
      const ax = _u.x * RL, ay = my + _u.y * RL, az = _u.z * RL, gy = 0.25 - CORD * CS * syK * f2;   // 공중 자리 · 땅 자리(납작해질수록 줄 묶음 점이 땅속으로 — 천이 땅에 닿게)
      const kx = ax + (ca * GR - ax) * fs, ky = ay + (gy - ay) * f1, kz = MZ + az + (sa * GR - az) * fs;
      q.p.position.set(kx, ky, kz); q.p.quaternion.setFromUnitVectors(_Y, _u);
      q.p.scale.set(CS * xzK * vis, CS * syK * vis, CS * xzK * vis); q.p.visible = vis > 0.01;
      const ir = GR - RIM * CS * xzK; put(0, my, MZ); put(kx + (ca * ir - kx) * f2, ky + (0.3 - ky) * f2, kz + (MZ + sa * ir - kz) * f2);
    }
    U.lines.geometry.attributes.position.needsUpdate = true; U.lines.visible = vis > 0.01;
  }
  function release(p) {
    const d = drops.find((q) => q.id === p.id && !q.falling && !q.landed); if (!d) return;
    d.falling = true; d.obj = dropModel(d); d.obj.rotation.y = d.yaw; d.obj.position.set(d.x, d.y, d.z); scene.add(d.obj);
    HUD.toast('BRDM 이 투하되었습니다! 지도에 표시됩니다', 'warn');
  }
  function land(d) {
    d.landed = true; d.falling = false; d.landT = G.time; d.y = d.gy;
    if (!G.net || Net.isHost()) {
      if (d.obj) d.obj.userData.veh.visible = false; d.done = true;   // 낙하 모양의 차는 숨기고(진짜 차량으로) 낙하산은 접히며 남음 — 연막은 그대로(착지 30초 뒤까지)
      const v = Veh.make('brdm', d.x, d.z, d.yaw); v.awake = true;
      if (G.net) Net.vadd(v, d.id);
    }
    Audio.impact({ x: d.x, y: d.gy, z: d.z }, false); if (Audio.crash) Audio.crash({ x: d.x, y: d.gy, z: d.z }, 0.9, false);
    for (let i = 0; i < 10; i++) FX.puff(d.x + rnd(-3, 3), d.gy + 0.4, d.z + rnd(-3, 3), 0x9a8e7c, rnd(1.4, 2.4), rnd(1.2, 2), 2.4, 0.4);
  }
  // 파티원 기기: 방장이 만든 차가 도착 → 그 번호의 낙하 모양을 치움 (방장보다 조금 늦게 내려오던 중이면 그 자리에서 — 지연만큼, 보통 1m 안팎)
  //  아직 높이 떠 있으면 통째로 치우고, 거의 내려왔으면 차만 숨기고 낙하산이 접히게 둠
  function netLanded(id) {
    const d = drops.find((q) => q.id === id && !q.done); if (!d) return;
    if (d.obj && d.y > d.gy + 3) clear(d);
    else if (d.obj) { d.obj.userData.veh.visible = false; d.obj.position.set(d.x, d.gy, d.z); d.obj.rotation.y = d.yaw; }
    if (!d.landed) d.landT = G.time; d.done = true; d.landed = true; d.falling = false;
  }
  // 붉은 연막 기둥 (신호 자리) — 착지 30초 뒤까지
  let smokeTex = null;
  function tex() {
    if (smokeTex) return smokeTex;
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return (smokeTex = new THREE.CanvasTexture(c));
  }
  function addSmoke(d) {
    const sg = new THREE.Group(), parts = [];
    for (let i = 0; i < 22; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(), color: i % 3 ? 0xd8262a : 0xf04a3a, transparent: true, opacity: 0, depthWrite: false })); s.userData = { ph: Math.random(), sx: rnd(-0.6, 0.6), sz: rnd(-0.6, 0.6) }; sg.add(s); parts.push(s); }
    sg.position.set(d.x + 4.5, groundAt(d.x + 4.5, d.z, 999) + 0.2, d.z); scene.add(sg); d.smoke = { g: sg, parts, t: 0 };
  }
  function update(dt) {
    if (!scene) return;
    for (let i = planes.length - 1; i >= 0; i--) {
      const p = planes[i]; p.t += dt; const s = p.t * SPEED, x = p.x0 + p.dx * s, z = p.z0 + p.dz * s;
      p.mesh.position.set(x, ALT, z); for (const pr of p.mesh.userData.props) pr.rotation.z += dt * 30;
      if (!p.dropped && s >= L) { p.dropped = true; release(p); }
      if (s > L * 2) { noPlane(p); planes.splice(i, 1); }
    }
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      if (d.falling && d.obj) {
        d.t += dt; d.y -= FALL * dt;
        d.obj.position.set(d.x + Math.sin(d.t * 0.6) * 0.3, d.y, d.z + Math.cos(d.t * 0.5) * 0.3); d.obj.rotation.y = d.yaw + Math.sin(d.t * 0.25) * 0.06;
        rig(d.obj, smoothstep01(clamp(d.t / 1.8, 0, 1)), 0, d.t, 1);
        if (d.y <= d.gy) { d.obj.position.set(d.x, d.gy, d.z); d.obj.rotation.y = d.yaw; land(d); }
      } else if (d.landed && d.obj) {   // 착지 뒤: 낙하산이 쓰러지며 접히고(2.4초) 줄어 사라짐 · 파티원 기기는 방장 차를 기다리는 동안 차 모양을 두고, 8초가 지나도 안 오면 치움
        const e = G.time - d.landT; rig(d.obj, 1, smoothstep01(clamp(e / 2.4, 0, 1)), d.t + e, 1 - clamp((e - 4) / 1, 0, 1));
        if ((d.done && e > 5) || e > 8) { clear(d); d.done = true; }
      }
      const sm = d.smoke; if (sm) {
        sm.t += dt; const life = d.landed ? Math.min(sm.t + 1, (G.time - d.landT) < 30 ? 1e9 : 0) : 1e9, fade = d.landed && G.time - d.landT > 24 ? Math.max(0, 1 - (G.time - d.landT - 24) / 6) : 1;
        for (const q of sm.parts) { const u = q.userData, ph = (u.ph + sm.t * 0.12) % 1; q.position.set(u.sx * (0.3 + ph * 3) + ph * 2.5, ph * 18, u.sz * (0.3 + ph * 3)); q.scale.setScalar(1.3 + ph * 5.5); q.material.opacity = Math.min(1, sm.t / 1.5) * fade * (1 - ph) * 0.85; }
        if (!life || fade <= 0) noSmoke(d);
      }
      if (d.done && !d.smoke && !d.obj) drops.splice(i, 1);
    }
  }
  function failed() { HUD.toast('보급을 내릴 평지가 없어 수송기가 돌아갔습니다 — 땅 위에서 다시 쏘세요', 'warn'); }
  function markers() { return drops.filter((d) => !d.done || d.smoke).map((d) => ({ x: d.x, z: d.z, falling: !d.landed })); }
  return { init, dispose, update, call, request, start, failed, netLanded, markers, get drops() { return drops; }, get planes() { return planes; } };
})();
// 지도·미니맵 보급 표시에 BRDM 보급을 덧붙임
{ const am = Airdrop.markers; Airdrop.markers = () => am().concat(FlareDrop.markers()); }
