// ============================================================
// v32 문·울타리 (칼덴 섬 — MAPS.doors / MAPS.fences)
//  문: 집·건물 출입구마다 여닫이 두 짝 · F(모바일 상호작용 버튼)로 여닫고, 봇은 다가가면 저절로 연다 · 총·폭발로 어느 정도 맞으면 부서진다
//  울타리: 마을·외딴 집 마당 둘레 (대문 자리는 비움) · 차로 빠르게(시속 23km 넘게) 들이받거나 폭발하면 부서지고, 천천히 밀면 막힌다 · 사람은 넘어갈 수 있다(04_character.js vaultPlan)
//  닫힌 문·서 있는 울타리 = 충돌 상자 (02_world.js regDoor · 02_world_kd.js kdFences) · 열림·부서짐 = 상자 높이를 땅속 깊이 내림 (격자에서 빼지 않아도 모든 판정이 지나간다)
//  같이 하기 (10_net.js 'dz'): 여닫기·울타리 부서짐은 한 기기가 정해 모두에게 · 문 피해는 방장이 모아 부서짐을 알린다 · 지금 상태는 welcome·rjs·rsy 에 실어 보낸다
// ============================================================
const Doors = (() => {
  const HP = 260, SWING = Math.PI / 2 * 0.94, OPEN_T = 0.32, FENCE_V = 6.5, LW = 0.88, LH = 2.3, NCK = 4, DEB_N = 72, GONE = -1e5;
  let scene = null, doors = [], fences = [], dgrid = null, chunks = [], deb = null, anim = new Set(), botT = 0, visT = 0, mat = null;
  const held = new Set();   // v33.3 내가 F 로 직접 닫은 문 — 2.2m 넘게 떨어질 때까지 자동으로 열지 않음
  const dummy = new THREE.Object3D(), _c = new THREE.Color(), _near = { d: null, dist: 0 };
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

  // ---------- 모양 (상자 여러 개 → 정점 색 한 덩어리 · 색은 인스턴스 색에 곱해짐) ----------
  function boxes(list) {
    const P = [], N = [], C = [];
    for (const [x0, y0, z0, x1, y1, z1, k] of list) {
      const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).toNonIndexed(); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      const p = g.attributes.position.array, n = g.attributes.normal.array;
      for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); C.push(k[0], k[1], k[2]); }
      g.dispose();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.computeBoundingSphere(); return g;
  }
  // 문짝 한 장: 경첩이 x=0, +x 로 LW, 아래가 y=0 · 양면 패널 홈 · 손잡이(놋쇠빛) · 경첩판
  function leafGeo() {
    const T = 0.022, L = [[0, 0, -T, LW, LH, T, [1, 1, 1]]], pd = [0.8, 0.78, 0.76], st = [1.06, 1.05, 1.03];
    for (const s of [-1, 1]) {
      const z0 = s * T, z1 = s * (T + 0.012), zz = [Math.min(z0, z1), Math.max(z0, z1)];
      for (const [y0, y1] of [[0.16, 0.98], [1.12, 2.12]]) {
        L.push([0.13, y0, zz[0], LW - 0.13, y1, zz[1], pd]);                                   // 패널 (조금 어둡게)
        L.push([0.1, y0 - 0.03, zz[0], LW - 0.1, y0, zz[1] + s * 0.004, st]); L.push([0.1, y1, zz[0], LW - 0.1, y1 + 0.03, zz[1] + s * 0.004, st]);   // 몰딩
      }
    }
    L.push([LW - 0.13, 1.0, -0.075, LW - 0.07, 1.07, 0.075, [1.55, 1.3, 0.62]]);                 // 손잡이 (양쪽)
    L.push([LW - 0.12, 0.98, -0.03, LW - 0.08, 1.12, 0.03, [1.3, 1.1, 0.55]]);
    for (const y of [0.24, 1.92]) L.push([-0.012, y, -0.026, 0.035, y + 0.14, 0.026, [0.34, 0.34, 0.36]]);   // 경첩
    return boxes(L);
  }
  // 울타리 한 칸 (길이 2.4m): 기둥 두 개(굵기를 달리해 이음매가 겹쳐도 깜빡이지 않게) · 가로대 두 줄 · 살 8개 (높이를 번갈아) — 칸이 2천 개 가까워 삼각형을 아낌
  const FL = 2.4;
  function fenceGeo() {
    const L = [[-0.06, -0.25, -0.06, 0.06, 1.18, 0.06, [0.82, 0.8, 0.78]], [FL - 0.05, -0.25, -0.05, FL + 0.05, 1.14, 0.05, [0.84, 0.82, 0.8]]];
    for (const y of [0.28, 0.82]) L.push([0.05, y, 0.045, FL - 0.04, y + 0.08, 0.1, [0.9, 0.88, 0.86]]);
    for (let i = 0; i < 8; i++) { const x = 0.17 + i * (FL - 0.3) / 7.6, h = i % 2 ? 0.98 : 1.06; L.push([x, 0.06, 0.1, x + 0.09, h, 0.125, [1, 1, 1]]); }
    return boxes(L);
  }

  // ---------- 시작 ----------
  function init(sc, w) {
    dispose(); scene = sc;
    doors = (w && w.doors) || []; fences = (w && w.fences) || [];
    if (!doors.length && !fences.length) return;
    mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    dgrid = new Map();
    for (const d of doors) {
      if (d.by0 === undefined) { d.by0 = d.box.y0; d.by1 = d.box.y1; }
      d.box.y0 = d.by0; d.box.y1 = d.by1;
      d.mx = d.ax === 'x' ? (d.a0 + d.a1) / 2 : d.c; d.mz = d.ax === 'x' ? d.c : (d.a0 + d.a1) / 2;
      d.lw = (d.a1 - d.a0) / 2 - 0.012; d.hp = HP; d.open = false; d.k = 0; d.s = 1; d.broken = false; d.wob = 0; d.wobT = 0; d.lt = null;
      const k = cellIndex(d.mx, d.mz); let l = dgrid.get(k); if (!l) dgrid.set(k, l = []); l.push(d);
    }
    for (const f of fences) { if (f.by0 === undefined) { f.by0 = f.box.y0; f.by1 = f.box.y1; } f.box.y0 = f.by0; f.box.y1 = f.by1; f.broken = false; }
    // 구역 묶음 (4×4) — 구역 경계 구로 시야 밖은 그리지 않고, 멀면 숨김
    const CS = SIZE / NCK, ck = (x, z) => clamp(Math.floor((x + HALF) / CS), 0, NCK - 1) + clamp(Math.floor((z + HALF) / CS), 0, NCK - 1) * NCK;
    const by = new Map(), get = (k) => { let o = by.get(k); if (!o) by.set(k, o = { k, d: [], f: [] }); return o; };
    for (const d of doors) get(ck(d.mx, d.mz)).d.push(d);
    for (const f of fences) get(ck(f.x, f.z)).f.push(f);
    const lg = doors.length ? leafGeo() : null, fg = fences.length ? fenceGeo() : null, low = SETTINGS.quality === 'low';
    const share = (g, cx, cz, y0, y1) => { const g2 = new THREE.BufferGeometry(); for (const nm in g.attributes) g2.setAttribute(nm, g.attributes[nm]); g2.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, (y0 + y1) / 2, cz), Math.hypot(CS / 2, CS / 2, (y1 - y0) / 2 + 4) + 3); return g2; };
    for (const o of by.values()) {
      const cx = -HALF + (o.k % NCK + 0.5) * CS, cz = -HALF + (Math.floor(o.k / NCK) + 0.5) * CS, ch = { cx, cz, CS, dm: null, fm: null };
      if (o.d.length) {
        let y0 = 1e9, y1 = -1e9; for (const d of o.d) { y0 = Math.min(y0, d.y0); y1 = Math.max(y1, d.y1); }
        const im = new THREE.InstancedMesh(share(lg, cx, cz, y0, y1), mat, o.d.length * 2);
        o.d.forEach((d, j) => { d.ch = ch; d.j = j; const h = 0.9 + kdHash(d.mx, d.y0, d.mz) * 0.2; _c.setHex(d.col); _c.r *= h; _c.g *= h; _c.b *= h; im.setColorAt(j * 2, _c); im.setColorAt(j * 2 + 1, _c); });
        im.castShadow = false; im.receiveShadow = true; ch.dm = im; scene.add(im);
        for (const d of o.d) leaves(d);
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      }
      if (o.f.length) {
        let y0 = 1e9, y1 = -1e9; for (const f of o.f) { y0 = Math.min(y0, f.ya, f.yb); y1 = Math.max(y1, f.ya, f.yb) + 1.2; }
        const im = new THREE.InstancedMesh(share(fg, cx, cz, y0, y1), mat, o.f.length);
        o.f.forEach((f, j) => { f.ch = ch; f.j = j; fenceMat(f, im); const h = 0.88 + kdHash(f.x, f.z, 3) * 0.2; _c.setHex(f.col); _c.r *= h; _c.g *= h; _c.b *= h; im.setColorAt(j, _c); });
        im.castShadow = !low; im.receiveShadow = true; ch.fm = im; scene.add(im);
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      }
      chunks.push(ch);
    }
    // 부서진 조각 (나뭇조각 · 판자) 풀
    const dg = boxes([[-0.5, -0.5, -0.5, 0.5, 0.5, 0.5, [1, 1, 1]]]);
    const im = new THREE.InstancedMesh(dg, mat, DEB_N); im.frustumCulled = false; im.castShadow = !low;
    for (let i = 0; i < DEB_N; i++) { im.setMatrixAt(i, ZERO); im.setColorAt(i, _c.setRGB(1, 1, 1)); }
    scene.add(im); deb = { im, p: Array.from({ length: DEB_N }, () => ({ life: 0 })), next: 0, live: false };
    visT = 0;
  }
  function dispose() {
    held.clear();
    for (const ch of chunks) for (const m of [ch.dm, ch.fm]) if (m) { if (m.parent) m.parent.remove(m); m.geometry.dispose(); m.dispose(); }
    if (deb) { if (deb.im.parent) deb.im.parent.remove(deb.im); deb.im.geometry.dispose(); deb.im.dispose(); }
    if (mat) mat.dispose();
    chunks = []; deb = null; anim.clear(); doors = []; fences = []; dgrid = null; scene = null; mat = null;
  }

  // ---------- 행렬 ----------
  // 문짝 두 장: 0 = a0 경첩(+축으로 뻗음) · 1 = a1 경첩(-축) · 열면 s 쪽(+수직축이면 1)으로 돈다
  function leaves(d) {
    const im = d.ch.dm;
    for (let j = 0; j < 2; j++) {
      if (d.broken) { im.setMatrixAt(d.j * 2 + j, ZERO); continue; }
      const base = d.ax === 'x' ? (j ? Math.PI : 0) : (j ? Math.PI / 2 : -Math.PI / 2), sg = d.ax === 'x' ? (j ? 1 : -1) : (j ? -1 : 1);
      const th = d.k * SWING + (d.wob > 0 ? Math.sin(d.wobT * 38 + j) * d.wob : 0), a = j ? d.a1 - 0.012 : d.a0 + 0.012;
      if (d.ax === 'x') dummy.position.set(a, d.y0 + 0.02, d.c); else dummy.position.set(d.c, d.y0 + 0.02, a);
      dummy.rotation.set(0, base + sg * d.s * th, 0); dummy.scale.set(d.lw / LW, (d.y1 - d.y0 - 0.06) / LH, 1); dummy.updateMatrix();
      im.setMatrixAt(d.j * 2 + j, dummy.matrix);
    }
  }
  // 울타리 칸: 땅 기울기를 따라 아래를 비스듬히 (기둥은 곧게)
  const _m = new THREE.Matrix4();
  function fenceMat(f, im) {
    if (f.broken) { im.setMatrixAt(f.j, ZERO); return; }
    const dx = f.xb - f.xa, dz = f.zb - f.za, L = Math.hypot(dx, dz) || 1;
    _m.set(dx / FL, 0, -dz / L, f.xa, (f.yb - f.ya) / FL, 1, 0, f.ya - 0.04, dz / FL, 0, dx / L, f.za, 0, 0, 0, 1);
    im.setMatrixAt(f.j, _m);
  }

  // ---------- 상태 ----------
  const sink = (o) => { o.box.y0 = GONE; o.box.y1 = GONE; };
  const rise = (o) => { o.box.y0 = o.by0; o.box.y1 = o.by1; };
  function setOpen(d, open, s, fx, snap) {
    if (d.broken || (d.open === open && !snap)) return;
    d.open = open; if (open) { d.s = s; sink(d); } else rise(d);
    if (snap) { d.k = open ? 1 : 0; if (d.ch) { leaves(d); d.ch.dm.instanceMatrix.needsUpdate = true; } }
    else anim.add(d);
    if (fx) { Audio.wood({ x: d.mx, y: d.y0 + 1, z: d.mz }, open ? 'open' : 'close'); d.lt = G.time; }   // lt: 방금 여닫음 (unpack 이 낡은 상태 묶음으로 되돌리지 않게)
  }
  // 문 앞(상자를 몸 반경만큼 넓힌 곳)에 누가 있으면 닫지 않는다
  function blocked(d) {
    const x0 = (d.ax === 'x' ? d.a0 : d.c - 0.07) - CHAR_R, x1 = (d.ax === 'x' ? d.a1 : d.c + 0.07) + CHAR_R, z0 = (d.ax === 'x' ? d.c - 0.07 : d.a0) - CHAR_R, z1 = (d.ax === 'x' ? d.c + 0.07 : d.a1) + CHAR_R;
    for (const c of CHARS) if (c.alive && c.mode === 'ground' && c.pos.x > x0 && c.pos.x < x1 && c.pos.z > z0 && c.pos.z < z1 && c.pos.y < d.y1 && c.pos.y + 1.7 > d.y0) return true;
    return false;
  }
  // 이 기기가 정한 여닫기 (내 캐릭터 · 이 기기가 움직이는 봇) → 모두에게
  function act(d, open, c) {
    if (!d || d.broken || d.open === open) return false;
    const s = c ? (((d.ax === 'x' ? c.pos.z : c.pos.x) - d.c) > 0 ? -1 : 1) : d.s;
    if (!open && blocked(d)) return false;
    setOpen(d, open, s, true);
    if (c && c.isPlayer) { if (open) held.delete(d); else held.add(d); }
    if (G.net) Net.dz({ t: 'o', i: d.i, o: open ? 1 : 0, s });
    if (c) G.noises.push({ x: d.mx, y: d.y0 + 1, z: d.mz, t: G.time, r: 16, by: c, kind: 'door' });   // 봇이 문 소리를 듣는다
    return true;
  }
  function brk(d, dx, dz, fx) {
    if (d.broken) return;
    d.broken = true; d.open = true; sink(d); anim.delete(d);
    if (d.ch) { leaves(d); d.ch.dm.instanceMatrix.needsUpdate = true; }
    if (!fx) return;
    const L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
    for (let i = 0; i < 9; i++) {
      const t = Math.random(), a = d.a0 + (d.a1 - d.a0) * t, y = d.y0 + 0.3 + Math.random() * 1.8, x = d.ax === 'x' ? a : d.c, z = d.ax === 'x' ? d.c : a, sp = 2 + Math.random() * 3;
      debris(x, y, z, d.col, ux * sp + (Math.random() - 0.5) * 2.4, 1 + Math.random() * 3, uz * sp + (Math.random() - 0.5) * 2.4, 0.1 + Math.random() * 0.22, 0.45 + Math.random() * 0.8, 0.045);
    }
    FX.puff(d.mx, d.y0 + 1.1, d.mz, 0x9a8466, 1.1, 0.8, 2.6, 0.3);
    Audio.wood({ x: d.mx, y: d.y0 + 1, z: d.mz }, 'break');
  }
  function brkFence(f, vx, vz, fx) {
    if (f.broken) return;
    f.broken = true; sink(f);
    if (f.ch) { fenceMat(f, f.ch.fm); f.ch.fm.instanceMatrix.needsUpdate = true; }
    Nav.invalidate && Nav.invalidate(f.box.x0, f.box.z0, f.box.x1, f.box.z1);
    if (!fx) return;
    const dx = f.xb - f.xa, dz = f.zb - f.za;
    for (let i = 0; i < 8; i++) {
      const t = Math.random(), x = f.xa + dx * t, z = f.za + dz * t, y = lerp(f.ya, f.yb, t) + 0.4 + Math.random() * 0.5, k = 0.45 + Math.random() * 0.45, rail = i < 2;
      debris(x, y, z, f.col, vx * k + (Math.random() - 0.5) * 3, 2 + Math.random() * 3.5, vz * k + (Math.random() - 0.5) * 3, rail ? 0.07 : 0.085, rail ? 1.1 + Math.random() * 1.1 : 0.7 + Math.random() * 0.35, rail ? 0.06 : 0.03);
    }
    FX.puff(f.x, f.ya + 0.5, f.z, 0x9a8466, 0.8, 0.6, 2.2, 0.4);
    Audio.wood({ x: f.x, y: f.ya + 0.6, z: f.z }, 'fence');
  }
  // 문 피해: 혼자·방장은 바로, 파티원은 방장에게 (방장이 모아 부서짐을 알린다)
  function damage(d, dmg, dx, dz) {
    if (d.broken || !(dmg > 0)) return;
    d.wob = Math.min(0.06, d.wob + 0.025); d.wobT = 0; anim.add(d);
    if (G.net && !Net.isHost()) { Net.dz({ t: 'h', i: d.i, d: Math.round(dmg) }); return; }
    d.hp -= dmg;
    if (d.hp <= 0) { brk(d, dx, dz, true); if (G.net) Net.dz({ t: 'b', i: d.i, x: Math.round(dx * 10) / 10, z: Math.round(dz * 10) / 10 }); }
  }

  // ---------- 외부에서 부르는 것 ----------
  // 총알이 닫힌 문에 맞음 (06_combat.js fireWeapon — 쏜 캐릭터를 움직이는 기기에서만)
  function hit(b, dmg, x, y, z, dx, dz) {
    const d = b && b.door; if (!d || d.broken) return false;
    Audio.wood({ x, y, z }, 'hit'); FX.puff(x, y, z, 0x8a6a48, 0.24, 0.35, 1.6, 0.25);
    damage(d, dmg, dx, dz); return true;
  }
  // 다른 기기의 총알이 문에 맞은 모습 (피해 없이 소리·먼지만)
  function hitFx(x, y, z) { Audio.wood({ x, y, z }, 'hit'); FX.puff(x, y, z, 0x8a6a48, 0.24, 0.35, 1.6, 0.25); }
  // 폭발 (06_combat.js explode — 던진 기기에서만): 반경 안 문은 크게 다치고, 가까운 울타리는 부서진다
  function blast(x, y, z, R, dmg) {
    if (!doors.length && !fences.length) return;
    forNear(x, z, R + 2, (d) => {
      const dist = Math.hypot(d.mx - x, d.y0 + 1.1 - y, d.mz - z); if (d.broken || dist > R) return;
      damage(d, dmg * 2.4 * (1 - dist / R) + 40, d.mx - x, d.mz - z);
    });
    const r2 = R * 0.62;
    for (const f of fences) {
      if (f.broken || Math.abs(f.x - x) > r2 + 2 || Math.abs(f.z - z) > r2 + 2) continue;
      const dist = Math.hypot(f.x - x, f.ya + 0.5 - y, f.z - z); if (dist > r2) continue;
      const vx = (f.x - x) / (dist || 1) * 7, vz = (f.z - z) / (dist || 1) * 7;
      brkFence(f, vx, vz, true); if (G.net) Net.dz({ t: 'f', i: f.i, x: Math.round(vx), z: Math.round(vz) });
    }
  }
  // 차량이 울타리에 닿음 (08_vehicle.js collideWorld — 차를 움직이는 기기에서만): 빠르면 부수고 true (막지 않음)
  function smash(b, v) {
    const f = b && b.fence; if (!f || f.broken || v.T.animal) return false;
    if (Math.hypot(v.vx, v.vz) < FENCE_V) return false;
    brkFence(f, v.vx, v.vz, true);
    if (G.net) Net.dz({ t: 'f', i: f.i, x: Math.round(v.vx), z: Math.round(v.vz) });
    if (G.player && G.player.veh === v) G.shake = Math.max(G.shake, 0.22);
    return true;
  }
  // 받은 사건 (10_net.js handle) · fromHost: 방장이 보낸 것 · 방장이면 'h'(파티원이 맞힌 피해)를 모은다
  const num = (v) => (Number.isFinite(v) ? clamp(v, -40, 40) : 0);
  function net(e, fromHost) {
    if (!doors.length && !fences.length) return;
    const t = e.t, i = Number.isInteger(e.i) ? e.i : -1;
    if (t === 'o') { const d = doors[i]; if (d) setOpen(d, !!e.o, e.s === -1 ? -1 : 1, true); }
    else if (t === 'f') { const f = fences[i]; if (f) brkFence(f, num(e.x), num(e.z), true); }
    else if (t === 'h') { const d = doors[i]; if (!d || d.broken || !Net.isHost() || !Number.isFinite(e.d)) return; d.hp -= clamp(e.d, 0, 400); d.wob = Math.min(0.06, d.wob + 0.025); d.wobT = 0; anim.add(d); if (d.hp <= 0) { brk(d, 0, 0, true); Net.dz({ t: 'b', i }); } }
    else if (t === 'b') { const d = doors[i]; if (d && fromHost) brk(d, num(e.x), num(e.z), true); }
  }
  // 지금 상태 (방장 → 들어오는·돌아온 사람 · 이어하기 저장)
  function pack() {
    if (!doors.length && !fences.length) return null;
    const o = [], b = [], h = [], f = [];
    for (const d of doors) { if (d.broken) b.push(d.i); else { if (d.open) o.push(d.s > 0 ? d.i : -1 - d.i); if (d.hp < HP) h.push(d.i, Math.round(d.hp)); } }
    for (const q of fences) if (q.broken) f.push(q.i);
    return { o, b, h, f };
  }
  function unpack(p) {
    if (!p || typeof p !== 'object' || (!doors.length && !fences.length)) return;
    const arr = (a) => (Array.isArray(a) ? a.filter(Number.isInteger) : []);
    const op = new Map(); for (const v of arr(p.o)) { const i = v < 0 ? -1 - v : v; if (doors[i]) op.set(i, v < 0 ? -1 : 1); }
    for (const i of arr(p.b)) if (doors[i]) brk(doors[i], 0, 0, false);
    // 2.5초 안에 여닫은 문은 그대로: 방장이 그 사건을 받기 전에 만든 묶음(rsy)이 내 여닫기를 되돌려 서로 어긋나지 않게 (뒤의 여닫기는 'o' 사건으로 따로 온다)
    for (const d of doors) if (!d.broken) { d.hp = HP; if (d.lt != null && G.time - d.lt < 2.5 && G.time >= d.lt) continue; const s = op.get(d.i); if (s) setOpen(d, true, s, false, true); else if (d.open) setOpen(d, false, d.s, false, true); }
    const h = arr(p.h); for (let k = 0; k + 1 < h.length; k += 2) { const d = doors[h[k]]; if (d && !d.broken) d.hp = clamp(h[k + 1], 1, HP); }
    for (const i of arr(p.f)) if (fences[i]) brkFence(fences[i], 0, 0, false);
  }
  // 문 칸(8m) 주변 문들
  function forNear(x, z, r, fn) {
    if (!dgrid) return;
    const i0 = clamp(Math.floor((x - r + HALF) / CG), 0, CGN - 1), i1 = clamp(Math.floor((x + r + HALF) / CG), 0, CGN - 1), j0 = clamp(Math.floor((z - r + HALF) / CG), 0, CGN - 1), j1 = clamp(Math.floor((z + r + HALF) / CG), 0, CGN - 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const l = dgrid.get(j * CGN + i); if (l) for (const d of l) fn(d); }
  }
  // 내 캐릭터 앞 문 (상호작용 안내·F) — 같은 층, 문 가운데에서 reach 안
  function near(c, reach = 1.7) {
    if (!dgrid || !c || !c.alive || c.knocked || c.veh || c.mode !== 'ground') return null;
    let best = null, bd = reach;
    forNear(c.pos.x, c.pos.z, reach, (d) => { if (d.broken || Math.abs(c.pos.y - d.y0) > 1.3) return; const dist = Math.hypot(c.pos.x - d.mx, c.pos.z - d.mz); if (dist < bd) { bd = dist; best = d; } });
    if (!best) return null; _near.d = best; _near.dist = bd; return _near;
  }

  // ---------- 매 프레임 ----------
  function update(dt, cam) {
    if (!dgrid && !fences.length) return;
    // 열고 닫는 문짝 · 맞아서 흔들리는 문짝
    for (const d of anim) {
      const tg = d.open ? 1 : 0; d.k += clamp(tg - d.k, -dt / OPEN_T, dt / OPEN_T);
      if (d.wob > 0) { d.wobT += dt; d.wob = Math.max(0, d.wob - dt * 0.2); }
      if (d.ch) { leaves(d); d.ch.dm.instanceMatrix.needsUpdate = true; }
      if (d.k === tg && d.wob <= 0) anim.delete(d);
    }
    // 봇(이 기기가 움직이는): 닫힌 문 가까이 오면 연다
    botT -= dt;
    if (botT <= 0 && dgrid) {
      botT = 0.12;
      for (const c of CHARS) {
        if (c.isPlayer || !c.alive || c.knocked || c.veh || c.mode !== 'ground' || (G.net && !Net.mine(c))) continue;
        forNear(c.pos.x, c.pos.z, 1.5, (d) => { if (!d.open && !d.broken && Math.abs(c.pos.y - d.y0) < 1.3 && Math.hypot(c.pos.x - d.mx, c.pos.z - d.mz) < 1.45) act(d, true, c); });
      }
      // v33.3 문 자동 열기 (설정 autoDoor, 기본 켬): 내 캐릭터가 닫힌 문 1.5m 안에 오면 연다 · F 로 직접 닫은 문은 떨어졌다 다시 올 때까지 그대로
      const p = G.player;
      if (p) {
        for (const d of held) if (d.open || d.broken || !p.alive || Math.hypot(p.pos.x - d.mx, p.pos.z - d.mz) > 2.2) held.delete(d);
        if (SETTINGS.autoDoor !== false && p.alive && !p.knocked && !p.veh && p.mode === 'ground')
          forNear(p.pos.x, p.pos.z, 1.6, (d) => { if (!d.open && !d.broken && !held.has(d) && Math.abs(p.pos.y - d.y0) < 1.3 && Math.hypot(p.pos.x - d.mx, p.pos.z - d.mz) < 1.5) act(d, true, p); });
      }
    }
    // 먼 구역은 숨김
    visT -= dt;
    if (visT <= 0 && cam) {
      visT = 0.3; const low = SETTINGS.quality === 'low', dR = low ? 95 : 150, fR = low ? 140 : 210;
      for (const ch of chunks) {
        const dx = Math.max(0, Math.abs(cam.x - ch.cx) - ch.CS / 2), dz = Math.max(0, Math.abs(cam.z - ch.cz) - ch.CS / 2), dist = Math.hypot(dx, dz);
        if (ch.dm) ch.dm.visible = dist < dR; if (ch.fm) ch.fm.visible = dist < fR;
      }
    }
    if (deb && deb.live) updDeb(dt);
  }
  // 조각: 튕겨 날아가 바닥에 눕고, 7초 뒤 작아지며 사라짐
  function debris(x, y, z, col, vx, vy, vz, sx, sy, sz) {
    if (!deb) return;
    const i = deb.next; deb.next = (deb.next + 1) % DEB_N;
    deb.p[i] = { x, y, z, vx, vy, vz, rx: Math.random() * 6, ry: Math.random() * 6, rz: Math.random() * 6, wx: (Math.random() - 0.5) * 14, wy: (Math.random() - 0.5) * 10, wz: (Math.random() - 0.5) * 14, sx, sy, sz, life: 7, rest: false };
    const h = 0.75 + Math.random() * 0.3; _c.setHex(col); _c.r *= h; _c.g *= h; _c.b *= h; deb.im.setColorAt(i, _c); deb.im.instanceColor.needsUpdate = true;
    deb.live = true;
  }
  function updDeb(dt) {
    let live = 0;
    for (let i = 0; i < DEB_N; i++) {
      const p = deb.p[i]; if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) { deb.im.setMatrixAt(i, ZERO); continue; }
      live++;
      if (!p.rest) {
        p.vy -= GRAVITY * 0.8 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.wx * dt; p.ry += p.wy * dt; p.rz += p.wz * dt;
        const g = groundAt(p.x, p.z, p.y + 0.3) + 0.03;
        if (p.y < g) { p.y = g; if (p.vy < -1.8) { p.vy *= -0.3; p.vx *= 0.5; p.vz *= 0.5; p.wx *= 0.5; p.wy *= 0.5; p.wz *= 0.5; } else { p.rest = true; p.y = g - 0.03 + p.sz / 2; } }
      }
      const s = Math.min(1, p.life);
      dummy.position.set(p.x, p.y, p.z);
      if (p.rest) dummy.rotation.set(Math.PI / 2, 0, p.ry); else dummy.rotation.set(p.rx, p.ry, p.rz);
      dummy.scale.set(p.sx * s, p.sy * s, p.sz * s); dummy.updateMatrix(); deb.im.setMatrixAt(i, dummy.matrix);
    }
    deb.im.instanceMatrix.needsUpdate = true; deb.live = live > 0;
  }

  return { init, dispose, update, near, act, hit, hitFx, blast, smash, net, pack, unpack, get count() { return doors.length; }, get fenceCount() { return fences.length; }, get doors() { return doors; }, get fences() { return fences; } };
})();
