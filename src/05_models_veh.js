// ============================================================
// 05_models_veh.js — 차량 3D 모델 (말·오토바이·UAZ·세단·픽업트럭)
//  · 같은 종류는 모양·색이 완전히 같다 → 종류별로 지오메트리를 한 번만 만들고 모든 차량이 공유
//  · 차체는 옆모습 윤곽을 폭만큼 돌출(바퀴 아치 포함)한 뒤 유리·범퍼·등화·실내를 붙인다
//  · 재질 4종(도장/무광/유리/등화)에 정점 색 → 차량 1대당 드로우콜 6~9개
//  · 로컬 좌표: +z 앞, +x 왼쪽(운전석), y 위, 원점은 차량 중심 아래 지면
//  · 움직이는 부품: 바퀴(회전), 앞바퀴 조향 축, 오토바이 핸들 뭉치, 말 다리·목·꼬리
// ============================================================
const VehModels = (() => {
  const GEO = {};
  let MAT = null;
  const V3 = THREE.Vector3;

  function mats() {
    if (MAT) return MAT;
    const env = Models.env, S = (o) => new THREE.MeshStandardMaterial(Object.assign({ envMap: env }, o));
    MAT = {
      paint: S({ vertexColors: true, roughness: 0.36, metalness: 0.42, envMapIntensity: 0.8 }),
      matte: S({ vertexColors: true, roughness: 0.82, metalness: 0.08, envMapIntensity: 0.25 }),
      coat: S({ vertexColors: true, roughness: 0.7, metalness: 0.0, envMapIntensity: 0.3 }),
      glass: S({ color: 0x1d2b33, roughness: 0.05, metalness: 0.55, transparent: true, opacity: 0.62, depthWrite: false, envMapIntensity: 1.5 }),
      lamp: new THREE.MeshBasicMaterial({ color: 0xfff1cc }),
      tail: new THREE.MeshBasicMaterial({ color: 0xa8141a }),
      wreck: S({ color: 0x24211e, roughness: 0.95, metalness: 0.25, envMapIntensity: 0.1 }),
      // 스킨용: 거울 같은 크롬, 진한 광택 도장(펄)
      chrome: S({ vertexColors: true, roughness: 0.14, metalness: 1.0, envMapIntensity: 1.25 }),
      gloss: S({ vertexColors: true, roughness: 0.2, metalness: 0.55, envMapIntensity: 1.0 }),
      // 스킨 차량 유리: 기본 유리보다 옅게(안이 보이게 — 너무 어두우면 안에 탄 사람이 안 보여 유리해짐), 정점 색으로 살짝 물들임
      sglass: S({ vertexColors: true, roughness: 0.04, metalness: 0.25, transparent: true, opacity: 0.36, depthWrite: false, envMapIntensity: 1.7 }),
      // 메탈릭 도장(AURELION GT 리퀴드 실버): 광택 플라스틱처럼 번들거리지 않게 금속성은 높고 거칠기는 중간
      metal: S({ vertexColors: true, roughness: 0.4, metalness: 0.72, envMapIntensity: 0.85 }),
    };
    return MAT;
  }
  // 스킨의 빛나는 띠(전조등 줄·바닥 조명): 색마다 재질 하나
  const ACCENT = {};
  const accentMat = (hex) => ACCENT[hex] || (ACCENT[hex] = new THREE.MeshBasicMaterial({ color: hex }));

  // ---------- 정점 묶음 (위치·법선·색) ----------
  class VB {
    constructor() { this.p = []; this.n = []; this.c = []; }
    add(g, m, color) {
      g = g.index ? g.toNonIndexed() : g.clone();
      if (m) g.applyMatrix4(m);
      if (!g.attributes.normal) g.computeVertexNormals();
      const P = g.attributes.position.array, N = g.attributes.normal.array, col = new THREE.Color(color);
      for (let i = 0; i < P.length; i += 3) { this.p.push(P[i], P[i + 1], P[i + 2]); this.n.push(N[i], N[i + 1], N[i + 2]); this.c.push(col.r, col.g, col.b); }
      g.dispose(); return this;
    }
    box(x0, y0, z0, x1, y1, z1, color, rx = 0, ry = 0, rz = 0) {
      return this.add(new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)), mtx((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, rx, ry, rz), color);
    }
    // 좌우 대칭 상자 (x0~x1 은 양수 쪽)
    pair(x0, y0, z0, x1, y1, z1, color) { this.box(x0, y0, z0, x1, y1, z1, color); return this.box(-x1, y0, z0, -x0, y1, z1, color); }
    build() {
      if (!this.p.length) return null;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
      g.computeBoundingSphere();
      return g;
    }
  }
  const mtx = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
    new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'XYZ')), new V3(sx, sy, sz));
  // 반원 아치 점 (뒤→앞, 위로 볼록)
  function arch(zc, yc, r, n = 9) { const o = []; for (let i = 0; i <= n; i++) { const a = Math.PI - i / n * Math.PI; o.push([zc + Math.cos(a) * r, yc + Math.sin(a) * r]); } return o; }
  // 옆모습 윤곽 [[z, y], ...] 을 폭 w로 돌출 (x 중심 cx)
  function side(pts, w, cx = 0) {
    const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 6 });
    g.applyMatrix4(new THREE.Matrix4().makeRotationY(-Math.PI / 2));
    g.applyMatrix4(new THREE.Matrix4().makeTranslation(cx + w / 2, 0, 0));
    return g;
  }
  // 두 점을 잇는 원기둥 (r0: a쪽, r1: b쪽)
  function tube(vb, a, b, r0, color, seg = 8, r1 = r0) {
    const A = new V3(...a), B = new V3(...b), d = new V3().subVectors(B, A), L = d.length();
    const g = new THREE.CylinderGeometry(r1, r0, L, seg);
    const q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize());
    vb.add(g, new THREE.Matrix4().compose(new V3().addVectors(A, B).multiplyScalar(0.5), q, new V3(1, 1, 1)), color);
  }
  function ball(vb, x, y, z, sx, sy, sz, color, seg = 12) { vb.add(new THREE.SphereGeometry(1, seg, Math.max(6, seg * 0.6 | 0)), mtx(x, y, z, 0, 0, 0, sx, sy, sz), color); }
  // 바퀴: 타이어 + 휠 + 바퀴살(회전이 보이도록). 축은 x
  function wheelGeo(r, w, rim = 0xa8adb2, spokes = 5, tireC = 0x1b1b1c) {
    const vb = new VB();
    const tire = new THREE.CylinderGeometry(r, r, w, 20); tire.rotateZ(Math.PI / 2); vb.add(tire, null, tireC);
    const tread = new THREE.CylinderGeometry(r * 0.97, r * 0.97, w * 1.04, 20, 1, true); tread.rotateZ(Math.PI / 2); vb.add(tread, null, 0x0f0f10);
    const rimG = new THREE.CylinderGeometry(r * 0.62, r * 0.62, w + 0.012, 14); rimG.rotateZ(Math.PI / 2); vb.add(rimG, null, rim);
    for (let i = 0; i < spokes; i++) { const a = i / spokes * Math.PI * 2; vb.box(-w / 2 - 0.012, -r * 0.05, -r * 0.5, w / 2 + 0.012, r * 0.05, r * 0.5, 0x55595d, a, 0, 0); }
    const hub = new THREE.CylinderGeometry(r * 0.16, r * 0.16, w + 0.03, 10); hub.rotateZ(Math.PI / 2); vb.add(hub, null, 0x2a2c2e);
    return vb.build();
  }
  const SEAT_C = 0x2b2d30, TRIM = 0x161718, CHROME = 0xb9bec2;

  // ---------- 세단 · 픽업트럭: v40.1 새 모델로 옮김 (05_models_veh_sedan.js SedanKit · 05_models_veh_pickup.js PickupKit — addType) ----------
  // ---------- UAZ: v40.1 새 모델로 옮김 (05_models_veh_uaz.js UazKit — addType) ----------
  // ---------- 오토바이: 초대규모 2부에 05_models_veh_moto.js 로 옮김 (MotoKit.dual · addType('moto')) ----------
  // ---------- 말 ----------
  // 초대규모 2부: 실제 말 해부 · 뼈대 하나에 묶인 스킨드 메시 (05_models_veh_horse.js HorseKit — 뒤 파일이라 부를 때 찾음)
  // o(스킨): { coat, belly, dark(갈기·꼬리), muzzle, hoof, leath(안장), cloth(안장 깔개), metal(등자 등 쇠붙이), trim(깔개 테두리 · 장식), socks, blaze, dapple, extra … }
  function buildHorse(o = {}) { return HorseKit.build(o); }

  // 스킨: 05_models_vskin.js가 register(스킨 id, 만드는 함수)로 더한다. 차종(type)의 물리·좌석은 그대로
  const BUILD = { horse: buildHorse };   // moto · sedan · pickup · uaz: 각 05_models_veh_*.js 가 addType 으로
  const SKIN_BUILD = {};
  function register(id, fn) { SKIN_BUILD[id] = fn; delete GEO[id]; }   // v44.11 늦게 다시 등록하면(실제 차 데이터가 옴) 먼저 지어 둔 모양을 버림 — 안 버리면 예전 모양이 계속 남음
  function addType(type, fn) { BUILD[type] = fn; }   // v31: 새 차종 (BRDM — 05_models_veh_brdm.js)
  // v27 EPSILON EVOLUTION: 레벨 파츠 — evo(스킨 id, (parts, G, lv) => …) 가 레벨에 맞는 파츠만 붙이고 바꾼다 (05_models_vskin_evo.js · 지오메트리는 레벨 묶음마다 한 번만)
  const EVO_BUILD = {};
  function evo(id, fn) { EVO_BUILD[id] = fn; }
  // body: 도색을 고를 수 있는 차체 (정점 색은 흰색 = 고른 색 그대로 · 재질은 05_models_vpaint.js VehPaint — 기본 색 · 고급 도색 · 무늬)
  const KEYS = ['paint', 'matte', 'glass', 'sglass', 'lamp', 'tail', 'coat', 'chrome', 'gloss', 'glow', 'metal', 'body'];
  // 초대규모 2부 거리 단계(LOD): VB 에 vb.lo = 간략 VB 를 달면 멀리서는 그 모양으로 (vb.lo = false 면 멀리서 숨김).
  //  지오메트리를 바로 만드는 곳(바퀴 등)은 g.userData.lo = 간략 지오메트리(0 = 숨김). 메시·재질·움직이는 부품(다리·바퀴 회전)은 그대로 — 지오메트리만 바꿈 (setLod)
  const bld = (vb) => { const g = vb.build(); if (g && vb.lo !== undefined) g.userData.lo = vb.lo ? vb.lo.build() || 0 : 0; return g; };
  // v41.1 도색: 차체 색을 정점 색으로 구운 옛 스킨도 colors 가 있으면 도색 가능 — 정점 색이 차체 색(VSKINS.paint)인 삼각형을 body 묶음(흰색)으로 옮김
  //  광택(gloss) · 도장(paint) · 금속(metal) · 코트(coat) 묶음에서만 (크롬 · 무광 실내 · 유리는 그대로) · 간략 모양(lo)도 같이 — 간략 모양이 없던 묶음 몫은 body.lo 에 그대로 복사
  //  움직이는 부품(mov · steer)은 옮기지 않음 (무늬 좌표가 차체 기준이어야 해서)
  //  차체 색을 어둡게 섞은 홈(흡입구 안 등 — mixHex(차체 색, 거의 검정, t))도 body 로: 정점 색 = 회색(1 − t) — 고른 색이 같은 만큼 어두워짐 (밝은 차체 색일 때만 — 검은 차체는 검은 장식과 헷갈림)
  function splitPaint(B, hex) {
    const c = new THREE.Color(hex), W = new VB(), WL = new VB(), pc = [c.r, c.g, c.b], pi = pc.indexOf(Math.max(...pc)), D = 0.027, shade = pc[pi] > 0.3; let lod = false;
    const grey = (C, o) => {   // 정점 하나: 차체 색 → 1 · 어둡게 섞은 차체 색 → 1 − t · 아니면 −1
      if (Math.abs(C[o] - c.r) < 0.003 && Math.abs(C[o + 1] - c.g) < 0.003 && Math.abs(C[o + 2] - c.b) < 0.003) return 1;
      if (!shade) return -1;
      const t = (pc[pi] - C[o + pi]) / (pc[pi] - D); if (t < -0.01 || t > 0.98) return -1;
      for (let k = 0; k < 3; k++) if (Math.abs(pc[k] * (1 - t) + D * t - C[o + k]) > 0.012) return -1;
      return Math.min(1, 1 - 0.97 * t);
    };
    const move = (vb, to) => {
      const P = vb.p, N = vb.n, C = vb.c, kp = [], kn = [], kc = [], g = [0, 0, 0]; let n = 0;
      for (let t = 0; t < C.length; t += 9) {
        let ok = true; for (let v = 0; v < 3 && ok; v++) { g[v] = grey(C, t + v * 3); ok = g[v] >= 0; }
        if (ok) { for (let k = 0; k < 9; k++) { to.p.push(P[t + k]); to.n.push(N[t + k]); to.c.push(g[(k / 3) | 0]); } n++; } else for (let k = 0; k < 9; k++) { kp.push(P[t + k]); kn.push(N[t + k]); kc.push(C[t + k]); }
      }
      if (n) { vb.p = kp; vb.n = kn; vb.c = kc; } return n;
    };
    for (const k of ['gloss', 'paint', 'metal', 'coat']) {
      const vb = B[k]; if (!vb || !vb.p) continue;
      const s = W.p.length, n = move(vb, W);
      if (vb.lo && vb.lo.p && move(vb.lo, WL)) lod = true;
      if (n && vb.lo !== undefined) lod = true;
      if (n && vb.lo === undefined) for (let i = s; i < W.p.length; i++) { WL.p.push(W.p[i]); WL.n.push(W.n[i]); WL.c.push(W.c[i]); }
    }
    if (!W.p.length) return;
    if (lod) W.lo = WL;
    B.body = W;
  }
  function geos(type, skin) {
    const key = skin && SKIN_BUILD[skin] ? skin : type;
    if (GEO[key]) return GEO[key];
    const B = key === type ? BUILD[type]() : SKIN_BUILD[skin](), o = { raw: B };
    { const V = key !== type ? VSKINS[skin] : null; if (V && V.colors && V.paint !== undefined && !B.body) splitPaint(B, V.paint); }
    for (const k of KEYS) if (B[k]) o[k] = bld(B[k]);
    if (B.steer) { o.steer = { pivot: B.steer.pivot, rake: B.steer.rake || 0 }; for (const k of KEYS) if (B.steer[k]) o.steer[k] = bld(B.steer[k]); }
    if (B.fx) { o.fx = {}; for (const k in B.fx) { const g = bld(B.fx[k]); if (g) o.fx[k] = g; } }   // 엡실론: 차량마다 따로 빛나는 부분
    // 엡실론: 움직이는 부품(액티브 윙 · 보닛 장식 등) — pivot 기준 좌표로 지은 VB 묶음
    if (B.mov) { o.mov = {}; for (const id in B.mov) { const M0 = B.mov[id], m = { pivot: M0.pivot }; for (const k of KEYS) if (M0[k]) m[k] = bld(M0[k]); if (M0.fx) { m.fx = {}; for (const f in M0.fx) { const g = bld(M0.fx[f]); if (g) m.fx[f] = g; } } o.mov[id] = m; } }
    if (B.skel) o.skel = B.skel;   // 말: 스킨드 메시 지오메트리 · 뼈 (이미 지어 옴 — 간략 모양은 userData.lo)
    return (GEO[key] = o);
  }
  const mesh = (g, m, shadow) => { if (!g) return null; const x = new THREE.Mesh(g, m); x.castShadow = !!shadow; x.receiveShadow = false; return x; };
  let GLOWM = null;
  const glowMat = () => GLOWM || (GLOWM = new THREE.MeshBasicMaterial({ vertexColors: true }));
  const matOf = (k) => { const M = mats(); return k === 'glow' ? glowMat() : M[k]; };
  const SHADOW_K = { paint: 1, matte: 1, coat: 1, chrome: 1, gloss: 1, metal: 1, body: 1 };

  // 차량 1대 인스턴스 (지오메트리 공유). skin: 스킨 id(없으면 기본 모양) · lv: v27 업그레이드 레벨 (0 = 원래 모습)
  function instance(type, skin, lv = 0) {
    const M = mats(), G = geos(type, skin), B = G.raw, root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const parts = { root, body, wheels: [], steerPivots: [], meshes: [], skin: skin && SKIN_BUILD[skin] ? skin : null };
    const add = (parent, g, m, shadow) => { const x = mesh(g, m, shadow); if (x) { parent.add(x); parts.meshes.push(x); if (m && m.userData.vpaint) x.userData.vpaint = true; } return x; };
    const bodyM = VehPaint.def(parts.skin), mOf = (k) => (k === 'body' ? bodyM : matOf(k));   // 도색 차체: 스킨의 기본 색 (고른 도색은 VehPaint.set)
    for (const k of KEYS) add(body, G[k], mOf(k), !!SHADOW_K[k]);
    // 엡실론 차량: 빛나는 부분은 재질을 한 대마다 따로 (08_vehicle_eps.js 가 시동·주행·정차에 따라 밝기를 바꿈). 처음은 진열용으로 켜 둔 상태
    if (G.fx) { parts.fx = {}; for (const k in G.fx) { const m = new THREE.Mesh(G.fx[k], new THREE.MeshBasicMaterial({ vertexColors: true })); m.userData.fx = true; if (k === 'brake') m.visible = false; if (k === 'tail') m.material.color.setScalar(0.55); body.add(m); parts.fx[k] = m; parts.meshes.push(m); } parts.efx = B.efx || null; }
    if (G.mov) {
      parts.mov = {}; parts.fx = parts.fx || {};
      for (const id in G.mov) {
        const M0 = G.mov[id], grp = new THREE.Group(); grp.position.fromArray(M0.pivot); grp.userData.p0 = M0.pivot.slice(); body.add(grp);
        for (const k of KEYS) add(grp, M0[k], mOf(k), !!SHADOW_K[k]);
        if (M0.fx) for (const f in M0.fx) { const m = new THREE.Mesh(M0.fx[f], new THREE.MeshBasicMaterial({ vertexColors: true })); m.userData.fx = true; if (f.startsWith('brake')) m.visible = false; grp.add(m); parts.fx[f] = m; parts.meshes.push(m); }
        parts.mov[id] = grp;
      }
    }
    const wheelM = B.wheelMat ? M[B.wheelMat] : M.matte, rimM = B.rimMat ? M[B.rimMat] : M.chrome;   // 초대규모 2부 자전거: 카본 림(gloss) · 앞뒤 바퀴 모양이 다르면 wheelF/rimF (디스크 휠 + 3스포크)
    if (B.wheels) for (const [x, y, z, front] of B.wheels) {
      if (front && G.steer) continue; // 오토바이 앞바퀴는 핸들 뭉치에
      let parent = body;
      if (front) { const pv = new THREE.Group(); pv.position.set(x, y, z); body.add(pv); parts.steerPivots.push(pv); parent = pv; }
      // v41.6 실제 차(05_models_vskin_real.js): 앞뒤 바퀴 크기가 달라 앞은 wheelF · rimF · 왼쪽 바퀴만 지어 오른쪽(x < 0)은 x 를 뒤집어 씀(wheelFlip — 휠 바깥면이 늘 바깥으로)
      const w = mesh(front && B.wheelF ? B.wheelF : B.wheel, wheelM, true); parts.meshes.push(w);
      if (B.wheelFlip && x < 0) w.scale.x = -1;
      const rg = front && B.rimF ? B.rimF : B.rim;
      if (rg) { const r = mesh(rg, rimM, true); parts.meshes.push(r); w.add(r); }
      if (parent === body) w.position.set(x, y, z); parent.add(w); parts.wheels.push(w);
    }
    if (G.steer) {
      // 초대규모 2부: rake = 조향 축 기울기 — 그룹을 눕혀 두면 rotation.y(조향)가 기운 축으로 돈다 (속 모양은 축 좌표로 지음)
      const pv = new THREE.Group(); pv.position.fromArray(G.steer.pivot); pv.rotation.x = -G.steer.rake; body.add(pv); parts.steerPivots.push(pv);
      for (const k of KEYS) add(pv, G.steer[k], mOf(k), !!SHADOW_K[k]);
      const fw = B.wheels.find((w) => w[3]), w = mesh(B.wheelF || B.wheel, wheelM, true); parts.meshes.push(w);   // wheelF·rimF: 앞바퀴만 다른 모양 (디스크 쪽 등)
      if (B.rimF || B.rim) { const r = mesh(B.rimF || B.rim, rimM, true); parts.meshes.push(r); w.add(r); }
      w.position.set(fw[0] - G.steer.pivot[0], fw[1] - G.steer.pivot[1], fw[2] - G.steer.pivot[2]).applyAxisAngle(new V3(1, 0, 0), G.steer.rake); pv.add(w); parts.wheels.unshift(w);
    }
    if (G.skel) HorseKit.attach(parts, G.skel);   // 말: 뼈 · 스킨드 메시 (P.neck · P.tail · P.legs[i].hip/mid/knee/fet)
    parts.wr = B.wr || 0.33;
    parts.evoLv = 0;
    if (lv > 0 && parts.skin && EVO_BUILD[parts.skin]) { try { EVO_BUILD[parts.skin](parts, G, lv | 0); parts.evoLv = lv | 0; } catch (e) { console.warn(e); } }
    VehPaint.init(parts);   // 도색 차체 메시 목록 (업그레이드 L5 플래티넘 = parts.plat 이면 기본 색 대신)
    // 거리 단계: 간략 모양(userData.lo)을 가진 메시만 모아 둠 (없으면 setLod 가 아무것도 안 함)
    parts.rig = B.rig || null;   // 탄 사람 자세용 점 (손잡이·발판·페달 — 04_motion.js poseRider)
    parts.lodLv = 0; for (const m of parts.meshes) if (m.geometry && m.geometry.userData.lo !== undefined) { m.userData.hiG = m.geometry; (parts.lod || (parts.lod = [])).push(m); }
    return parts;
  }
  // 거리 단계 바꾸기 (0 = 정밀 · 1 = 간략) — 08_vehicle.js 거리 컬링이 0.3초마다 · 로비·상점 진열은 늘 0
  function setLod(parts, lv) {
    if (!parts.lod || parts.lodLv === lv) return; parts.lodLv = lv;
    for (const m of parts.lod) { if (m.userData.off) continue; const hi = m.userData.hiG, lo = hi.userData.lo; if (lv && lo === 0) m.visible = false; else { m.visible = true; m.geometry = lv && lo ? lo : hi; } }
  }
  // v23 탄 사람이 멀리 그려지는 차량: 사람처럼 안개 상한(Body.charFog) — 차는 안개에 묻히고 탄 사람만 떠서 달리지 않게 (11_game.js vehShow)
  //  재질마다 '상한 짝'을 하나 만들어 두고 바꿔 끼운다(원래 재질은 userData.m0). 엡실론 빛 효과(fx — 차마다 재질이 따로, 색을 바꾸는 곳이 있음)는 그대로
  const CAPM = new WeakMap();   // 재질 → 안개 상한 짝 (도색 재질은 차마다 따로라 약한 참조 — 차가 사라지면 같이 정리)
  const capOf = (m) => { let t = CAPM.get(m); if (!t) { t = Body.charFog(m.clone()); CAPM.set(m, t); } return t; };
  function fogCap(parts, on) {
    if (!!parts.fogCap === on) return; parts.fogCap = on;
    for (const m of parts.meshes) {
      if (m.userData.fx) continue;
      if (on) { if (!m.userData.m0) { m.userData.m0 = m.material; m.material = capOf(m.material); } }
      else if (m.userData.m0) { m.material = m.userData.m0; m.userData.m0 = null; }
    }
  }
  const capMats = () => [...Object.values(mats()), glowMat()].map(capOf);   // 경기 시작 때 셰이더를 미리 만들 상한 짝 전부 (11_game.js warmFar)
  // 불탄 잔해: 도장·무광 재질을 검게, 유리·등화 숨김
  function wreck(parts) {
    const M = mats(); fogCap(parts, false);   // 원래 재질로 비교 (탄 사람을 아직 그리면 11_game.js 가 다음 프레임에 잔해 재질의 짝으로)
    for (const m of parts.meshes) {
      if (m.material === M.glass || m.material === M.sglass || m.material === M.lamp || m.material === M.tail || m.material === GLOWM || m.userData.fx) { m.visible = false; m.userData.off = true; }
      else if (m.isSkinnedMesh) m.material = HorseKit.wreckMat();   // 말(스킨드): 뼈를 따르는 잔해 재질
      else if (m.material === M.paint || m.material === M.coat || m.material === M.chrome || m.material === M.gloss || m.material === M.metal || m.userData.evoPaint || m.userData.vpaint) m.material = M.wreck;
    }
  }
  function setShadows(parts, on) { if (parts.shadowOn === on) return; parts.shadowOn = on; for (const m of parts.meshes) { const mt = m.userData.m0 || m.material; if (mt !== mats().glass && mt !== mats().sglass && mt !== GLOWM && !m.userData.fx) m.castShadow = on; } }
  return { instance, wreck, setShadows, setLod, fogCap, capMats, capOf, mats, register, addType, evo, hasEvo: (id) => !!EVO_BUILD[id], has: (id) => !!SKIN_BUILD[id],
    kit: { VB, mtx, arch, side, tube, ball, wheelGeo, SEAT_C, TRIM, CHROME, buildHorse } };
})();
