// ---------- 울트라레어 총기 스킨: 맞힘 · 처치 효과 ----------
//  맞힘(hit): 맞은 자리가 터지고(스킨마다 다른 입자) 맞은 몸에 잠깐 효과가 남는다
//    마그마 = 몸에서 불씨가 피어오름 · 홍룡 = 작은 불꽃이 핥음 · 플라즈마 = 몸 위로 전기가 튐 · 글리치 = 몸에 깨진 블록이 깜빡임
//  처치(kill): 쓰러진 자리에 큰 효과 + 효과음, 내가 처치하면 화면 위에 스킨 색 휘장
//    마그마 = 용암 분출(빛 기둥 · 용암 덩이 · 갈라진 바닥) · 홍룡 = 불꽃 용이 나선으로 솟아오름(불의 고리)
//    플라즈마 = 하늘에서 낙뢰(전기 돔 · 번개 자국) · 글리치 = 몸이 픽셀로 흩어짐(겹친 선 상자 · 데이터 기둥)
//  입자는 GunSkin의 점 구름(장면마다 그리기 1번)을 같이 쓰고, 고리·기둥·바닥 자국·번개·돔 같은 큰 모양만 메시로 잠깐 만든다
const SkinFx = (() => {
  let scene = null, warm = null, GEO = null, ARCS = [], ai = 0;
  const LIVE = [], BODY = new Map(), TEX = {};
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _t = new THREE.Vector3(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);
  const E = (...a) => GunSkin.fx.emit(...a), pool = () => GunSkin.fx.pool(scene);
  const pick = (fx) => (fx.rainbow ? GunSkin.PRISM[(Math.random() * 6) | 0] : Math.random() < 0.55 ? fx.c : fx.c2);   // 테스터: 무지개

  // ---------- 텍스처 (처음 쓸 때 1번 그림) ----------
  const ctex = (key, W, H, fn) => { if (TEX[key]) return TEX[key]; const c = document.createElement('canvas'); c.width = W; c.height = H; fn(c.getContext('2d'), W, H); return (TEX[key] = new THREE.CanvasTexture(c)); };
  const glowTex = () => ctex('glow', 128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.22, 'rgba(255,255,255,0.6)'); r.addColorStop(0.55, 'rgba(255,255,255,0.14)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const ringTex = () => ctex('ring', 256, 256, (g) => { const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.6, 'rgba(255,255,255,0)'); r.addColorStop(0.83, 'rgba(255,255,255,0.85)'); r.addColorStop(0.9, 'rgba(255,255,255,0.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
  const sqRingTex = () => ctex('sqring', 256, 256, (g) => { g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 12; g.strokeRect(16, 16, 224, 224); g.lineWidth = 3; g.strokeRect(42, 42, 172, 172); g.fillStyle = '#fff'; for (const [x, y] of [[16, 16], [240, 16], [16, 240], [240, 240]]) g.fillRect(x - 11, y - 11, 22, 22); });
  // 빛 기둥: 아래가 밝고 위로 사라짐 + 세로 줄무늬
  const colTex = () => ctex('col', 64, 128, (g) => { const r = g.createLinearGradient(0, 128, 0, 0); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 128); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(0,0,0,${0.25 + Math.random() * 0.4})`; g.fillRect(Math.random() * 64, 0, 2 + Math.random() * 6, 128); } });
  // 데이터 기둥(글리치): 가로 띠가 위로 흐름
  const stripeTex = () => ctex('stripe', 8, 128, (g) => { for (let y = 0; y < 128; y += 4) { const a = Math.random(); if (a < 0.4) continue; g.fillStyle = `rgba(255,255,255,${0.3 + a * 0.6})`; g.fillRect(0, y, 8, 1 + ((Math.random() * 3) | 0)); } });
  // 번개 띠: 가운데가 밝고 가장자리로 흐려짐 (v = 폭 방향)
  const boltTex = () => ctex('bolt', 4, 64, (g) => { const r = g.createLinearGradient(0, 0, 0, 64); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.3, 'rgba(255,255,255,0.35)'); r.addColorStop(0.5, 'rgba(255,255,255,1)'); r.addColorStop(0.7, 'rgba(255,255,255,0.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 4, 64); });
  // 가운데에서 갈라져 나가는 금(가지 포함)
  function cracks(cx, cy, n, len, step, turn, split) {
    const out = [];
    const walk = (x, y, a, L, d) => { const pts = [[x, y]]; for (let i = 0; i < L; i++) { a += (Math.random() - 0.5) * turn; x += Math.cos(a) * step; y += Math.sin(a) * step; pts.push([x, y]); if (d < 2 && Math.random() < split) walk(x, y, a + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.7), Math.max(3, ((L - i) * 0.6) | 0), d + 1); } out.push({ pts, d }); };
    for (let i = 0; i < n; i++) walk(cx, cy, (i / n) * TAU + Math.random() * 0.5, len, 0);
    return out;
  }
  function strokeAll(g, lines, w, col, blur) {
    g.save(); g.strokeStyle = col; g.lineCap = g.lineJoin = 'round'; if (blur) { g.shadowColor = col; g.shadowBlur = blur; }
    for (const { pts, d } of lines) { g.lineWidth = w / (1 + d * 0.8); g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); g.stroke(); }
    g.restore();
  }
  const halo = (g, r0, cols) => { const r = g.createRadialGradient(128, 128, 0, 128, 128, r0); cols.forEach(([s, c]) => r.addColorStop(s, c)); g.fillStyle = r; g.fillRect(0, 0, 256, 256); };
  const lavaTex = () => ctex('lava', 256, 256, (g) => {
    halo(g, 124, [[0, 'rgba(255,200,90,0.9)'], [0.18, 'rgba(255,110,30,0.45)'], [0.5, 'rgba(170,30,0,0.18)'], [1, 'rgba(80,0,0,0)']]);
    const L = cracks(128, 128, 9, 13, 8, 0.7, 0.14);
    strokeAll(g, L, 10, 'rgba(255,80,10,0.6)', 10); strokeAll(g, L, 4.5, 'rgba(255,170,60,0.95)'); strokeAll(g, L, 1.8, 'rgba(255,248,210,1)');
  });
  const boltMarkTex = () => ctex('lich', 256, 256, (g) => {
    halo(g, 70, [[0, 'rgba(255,230,245,0.9)'], [0.3, 'rgba(255,60,120,0.4)'], [1, 'rgba(255,0,80,0)']]);
    const L = cracks(128, 128, 8, 13, 8, 1.1, 0.32);
    strokeAll(g, L, 6, 'rgba(255,50,110,0.65)', 8); strokeAll(g, L, 1.6, 'rgba(255,235,245,1)');
  });
  const fireTex = () => ctex('fire', 256, 256, (g) => {
    const C = 128;
    halo(g, 126, [[0, 'rgba(255,60,20,0)'], [0.5, 'rgba(255,70,20,0.3)'], [0.66, 'rgba(255,170,60,0.55)'], [0.8, 'rgba(255,90,20,0.22)'], [1, 'rgba(255,40,0,0)']]);
    for (let i = 0; i < 26; i++) {   // 바깥으로 뻗는 불꽃 혀
      const a = (i / 26) * TAU + Math.random() * 0.1, r0 = 80, r1 = 104 + Math.random() * 20, w = 0.09 + Math.random() * 0.05, m = (r0 + r1) / 2;
      const gr = g.createRadialGradient(C, C, r0, C, C, r1); gr.addColorStop(0, 'rgba(255,225,130,0.95)'); gr.addColorStop(0.5, 'rgba(255,110,30,0.7)'); gr.addColorStop(1, 'rgba(255,40,10,0)'); g.fillStyle = gr;
      g.beginPath(); g.moveTo(C + Math.cos(a - w) * r0, C + Math.sin(a - w) * r0);
      g.quadraticCurveTo(C + Math.cos(a - w * 0.3) * m, C + Math.sin(a - w * 0.3) * m, C + Math.cos(a + w * 0.4) * r1, C + Math.sin(a + w * 0.4) * r1);
      g.quadraticCurveTo(C + Math.cos(a + w * 0.7) * m, C + Math.sin(a + w * 0.7) * m, C + Math.cos(a + w) * r0, C + Math.sin(a + w) * r0); g.closePath(); g.fill();
    }
    g.strokeStyle = 'rgba(255,210,120,0.9)'; g.lineWidth = 3; g.beginPath(); g.arc(C, C, 77, 0, TAU); g.stroke();
    g.lineWidth = 1.5; g.beginPath(); g.arc(C, C, 63, 0, TAU); g.stroke();
    g.fillStyle = 'rgba(255,200,100,0.9)'; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.beginPath(); g.arc(C + Math.cos(a) * 70, C + Math.sin(a) * 70, 2.6, 0, TAU); g.fill(); }
  });
  // 얼음 금(흰색 — 바닥 자국 색으로 물듦) · 공허 소용돌이
  const iceTex = () => ctex('ice', 256, 256, (g) => {
    halo(g, 110, [[0, 'rgba(255,255,255,0.8)'], [0.35, 'rgba(200,240,255,0.3)'], [1, 'rgba(160,220,255,0)']]);
    const L = cracks(128, 128, 7, 11, 9, 0.35, 0.22);
    strokeAll(g, L, 5, 'rgba(210,245,255,0.55)', 6); strokeAll(g, L, 1.6, 'rgba(255,255,255,1)');
  });
  const swirlTex = () => ctex('swirl', 256, 256, (g) => {
    halo(g, 120, [[0, 'rgba(0,0,0,0)'], [0.25, 'rgba(255,255,255,0.15)'], [0.7, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]);
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineCap = 'round';
    for (let k = 0; k < 5; k++) { g.lineWidth = 3 - k * 0.4; g.beginPath(); for (let i = 0; i <= 80; i++) { const t = i / 80, a = k * TAU / 5 + t * 4.2, r = 18 + t * 100; const x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  });
  const pixTex = () => ctex('pix', 256, 256, (g) => {
    const S = 16;
    for (let y = 0; y < 256; y += S) for (let x = 0; x < 256; x += S) {
      const d = Math.hypot(x + S / 2 - 128, y + S / 2 - 128) / 128; if (Math.random() > (1 - d) * 1.15) continue;
      const k = Math.random(); g.fillStyle = g.strokeStyle = k < 0.45 ? 'rgba(255,40,60,0.85)' : k < 0.85 ? 'rgba(60,240,255,0.8)' : 'rgba(255,255,255,0.9)';
      if (Math.random() < 0.3) { g.lineWidth = 2; g.strokeRect(x + 2, y + 2, S - 4, S - 4); } else g.fillRect(x + 1, y + 1, S - 2, S - 2);
    }
  });

  // ---------- 메시 재료 (같은 셰이더 프로그램을 쓰도록 설정을 통일) ----------
  function geo() {
    if (GEO) return GEO;
    const plane = new THREE.PlaneGeometry(1, 1); plane.rotateX(-Math.PI / 2);          // 바닥에 눕힌 1×1 (법선 +Y)
    const col = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true); col.translate(0, 0.5, 0); // 밑면이 0인 열린 원기둥
    return (GEO = { plane, col, sph: new THREE.SphereGeometry(1, 24, 16), box: new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)) });
  }
  const addMat = (map, color) => new THREE.MeshBasicMaterial({ map, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const sprMat = (color) => new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const lineMat = (color) => new THREE.LineBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  // 전기 돔: 가장자리가 밝은 구 (프레넬) + 빠르게 흐르는 띠
  const DV = 'varying vec3 vN; varying vec3 vV; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }';
  const DF = 'uniform vec3 uC; uniform float uA; uniform float uT; varying vec3 vN; varying vec3 vV; void main() { float f = pow(1.0 - abs(dot(vN, vV)), 2.2); float b = 0.7 + 0.3 * sin(uT * 38.0 + vN.y * 26.0 + vN.x * 9.0); gl_FragColor = vec4(uC * (f * 1.7 + 0.05) * b * uA, 1.0); }';
  const domeMat = (color) => new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color(color) }, uA: { value: 1 }, uT: { value: 0 } }, vertexShader: DV, fragmentShader: DF, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  function free(o) { o.traverse((m) => { if (m.material) m.material.dispose(); if (m.geometry && m.userData.own) m.geometry.dispose(); }); }

  // ---------- 장면 준비 (경기·훈련장·데스매치 시작 때) ----------
  function init(sc) {
    for (const e of LIVE) if (e.o) { if (e.o.parent) e.o.parent.remove(e.o); free(e.o); }
    LIVE.length = 0; BODY.clear();
    for (const r of ARCS) { if (r.m.parent) r.m.parent.remove(r.m); r.m.material.dispose(); r.geo.dispose(); }
    ARCS = []; scene = sc; LIGHT = null; needWarm = true;
    if (warmGrp) { if (warmGrp.parent) warmGrp.parent.remove(warmGrp); warmGrp = null; }
  }
  // 셰이더 미리 컴파일: 셰이더 프로그램은 장면의 안개·조명 개수까지 묶여 있으므로, 경기 장면이 다 만들어진 뒤 첫 프레임에
  //  보이지 않는 작은 효과 물체(투명도 0)를 한 프레임 그려서 그 조건 그대로 컴파일해 둔다. 재료를 남겨 두어야 프로그램이 유지된다
  let needWarm = false, warmGrp = null, warmN = 0;
  function warmUp() {
    needWarm = false; if (!scene || !G.camera || !G.renderer) return;
    const g = geo();
    const dm = domeMat(0x000000); dm.uniforms.uA.value = 0;
    const objs = [new THREE.Mesh(g.plane, addMat(glowTex(), 0x000000)), new THREE.Sprite(sprMat(0x000000)), new THREE.LineSegments(g.box, lineMat(0x000000)), new THREE.Mesh(g.sph, dm)];
    warmGrp = new THREE.Group();
    for (const o of objs) { o.frustumCulled = false; if (!o.material.isShaderMaterial) o.material.opacity = 0; o.scale.setScalar(0.001); warmGrp.add(o); }
    warmGrp.position.copy(G.camera.position); scene.add(warmGrp); warmN = 2;
    const P = pool(); P.warm = 2;                         // 입자 구름도 한 프레임 보이게 (점 크기 0)
    if (typeof VM !== 'undefined' && VM.scene && VM.cam) { GunSkin.fx.pool(VM.scene); try { G.renderer.compile(VM.scene, VM.cam); } catch (e) { /* 처음 그릴 때 컴파일됨 */ } }
    if (typeof UPGM !== 'undefined') UPGM.warm(G.player);
    const old = warm; warm = objs; if (old) for (const o of old) o.material.dispose();   // 새 재료가 같은 프로그램을 잡은 뒤에 헌 재료를 놓는다
  }
  // 시간 진행 효과: o(메시, 없어도 됨)를 장면에 두고 dur초 동안 upd(e, u 0→1, dt)
  function add(o, dur, upd) {
    if (!scene) return null;
    if (o) scene.add(o);
    const e = { o, t: 0, dur, upd, dt: 0 }; LIVE.push(e); upd(e, 0, 0); return e;   // 만든 프레임부터 제 모양으로
  }
  // 바닥 높이와 기울기 (경사면에서도 바닥 자국·고리가 땅을 따라 눕도록)
  function ground(x, yHint, z) {
    const h = yHint + 0.6, y = groundAt(x, z, h);
    const hx = groundAt(x + 0.8, z, h) - groundAt(x - 0.8, z, h), hz = groundAt(x, z + 0.8, h) - groundAt(x, z - 0.8, h);
    const n = new THREE.Vector3(-hx / 1.6, 1, -hz / 1.6).normalize();
    if (n.y < 0.82) n.copy(UP);   // 건물 모서리 등 급한 차이는 무시
    return { x, y, z, n };
  }
  const lay = (m, gp, lift) => { m.position.set(gp.x, gp.y, gp.z).addScaledVector(gp.n, lift); m.quaternion.setFromUnitVectors(UP, gp.n); };

  // ---------- 큰 모양 부품 ----------
  function glow(p, color, size, dur) {
    const s = new THREE.Sprite(sprMat(color)); s.position.copy(p); s.renderOrder = 7;
    add(s, dur, (e, u) => { s.scale.setScalar(size * (0.3 + 0.7 * Math.sqrt(u))); s.material.opacity = (1 - u) * (1 - u); });
  }
  function ring(gp, color, r1, dur, tex, delay = 0) {
    const m = new THREE.Mesh(geo().plane, addMat(tex || ringTex(), color)); lay(m, gp, 0.06); m.renderOrder = 4; m.visible = false;
    add(m, dur + delay, (e, u) => { const v = Math.max(0, e.t - delay) / dur; m.visible = e.t >= delay; const k = 1 - Math.pow(1 - Math.min(1, v), 2.4); m.scale.setScalar(Math.max(0.01, r1 * 2 * (0.1 + 0.9 * k))); m.material.opacity = 1 - Math.min(1, v); }); return m;
  }
  // 바닥 자국: 빛나다가 식으며(c0 → c1) 사라짐
  function decal(gp, tex, size, dur, c0, c1) {
    const m = new THREE.Mesh(geo().plane, addMat(tex, c0)); lay(m, gp, 0.04); m.rotateY(Math.random() * TAU); m.scale.setScalar(size); m.renderOrder = 3;
    const A = new THREE.Color(c0), B = new THREE.Color(c1);
    add(m, dur, (e, u) => { m.material.opacity = Math.min(1, u * 14) * (u < 0.55 ? 1 : 1 - (u - 0.55) / 0.45); m.material.color.copy(A).lerp(B, Math.min(1, u * 1.5)); });
  }
  // 빛 기둥: 아래에서 솟아오른 뒤 흐려짐. scroll이면 텍스처가 위로 흐름(데이터 기둥)
  function pillar(gp, color, r, h, dur, tex, scroll) {
    const m = new THREE.Mesh(geo().col, addMat(tex || colTex(), color)); m.position.set(gp.x, gp.y, gp.z); m.renderOrder = 5;
    if (scroll) { m.material.map = tex.clone(); m.material.map.needsUpdate = true; m.material.map.wrapS = m.material.map.wrapT = THREE.RepeatWrapping; m.material.map.repeat.set(3, 2); m.userData.ownMap = true; }
    add(m, dur, (e, u) => {
      const up = Math.min(1, u / 0.22), k = 1 - Math.pow(1 - up, 3), w = r * (0.55 + 0.45 * k) * (1 + u * 0.3);
      m.scale.set(w, Math.max(0.01, h * k), w); m.rotation.y += e.dt * 1.5;
      m.material.opacity = u < 0.3 ? 1 : 1 - (u - 0.3) / 0.7;
      if (scroll) m.material.map.offset.y -= e.dt * scroll;
      if (u >= 1 && m.userData.ownMap) m.material.map.dispose();
    });
  }
  function dome(p, color, R, dur) {
    const m = new THREE.Mesh(geo().sph, domeMat(color)); m.position.copy(p); m.renderOrder = 6;
    add(m, dur, (e, u) => { const k = 1 - Math.pow(1 - u, 3); m.scale.setScalar(R * (0.12 + 0.88 * k)); m.material.uniforms.uA.value = (1 - u) * (1 - u * 0.4); m.material.uniforms.uT.value = e.t; });
  }
  // 번개 띠: 점 목록을 카메라를 향하는 띠로 (폭 w)
  function ribbonGeo(n) {
    const g = new THREE.BufferGeometry(), uv = new Float32Array((n + 1) * 4), idx = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3).setUsage(THREE.DynamicDrawUsage));
    for (let i = 0; i <= n; i++) { uv.set([i / n, 0, i / n, 1], i * 4); if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  }
  function face(g, pts, w) {
    const cam = G.camera; if (!cam) return;
    const pos = g.attributes.position.array, n = pts.length;
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[Math.min(i + 1, n - 1)], o = pts[Math.max(i - 1, 0)];
      _t.subVectors(q, o); _v.subVectors(cam.position, p); _s.crossVectors(_t, _v); const l = _s.length() || 1; _s.multiplyScalar((w * 0.5) / l);
      pos[i * 6] = p.x + _s.x; pos[i * 6 + 1] = p.y + _s.y; pos[i * 6 + 2] = p.z + _s.z; pos[i * 6 + 3] = p.x - _s.x; pos[i * 6 + 4] = p.y - _s.y; pos[i * 6 + 5] = p.z - _s.z;
    }
    g.attributes.position.needsUpdate = true;
  }
  // a → b 사이를 지그재그로 (큰 꺾임 + 잔떨림, 양 끝은 고정)
  const _off = [];
  function jag(pts, a, b, amp) {
    const n = pts.length - 1, L = a.distanceTo(b);
    _t.subVectors(b, a).normalize(); _s.set(_t.z, 0, -_t.x); if (_s.lengthSq() < 1e-4) _s.set(1, 0, 0); _s.normalize(); _n.crossVectors(_t, _s);
    let ox = 0, oz = 0;
    for (let i = 0; i <= n; i++) {
      const u = i / n, env = Math.sin(Math.PI * u);
      ox = ox * 0.55 + (Math.random() - 0.5); oz = oz * 0.55 + (Math.random() - 0.5);
      pts[i].lerpVectors(a, b, u);
      if (i && i < n) pts[i].addScaledVector(_s, ox * amp * L * env).addScaledVector(_n, oz * amp * L * env);
    }
  }
  // 하늘에서 내려꽂는 번개(가지 포함). flick: 모양이 바뀌는 시각들
  function bolt(a, b, fx, dur) {
    const paths = [{ a: a.clone(), b: b.clone(), n: 26, w: 0.24, gw: 1.15, amp: 0.07 }];
    for (let i = 0; i < 3; i++) { const u = 0.25 + Math.random() * 0.45, s = new THREE.Vector3().lerpVectors(a, b, u); const e = s.clone().add(new THREE.Vector3(rnd(-3, 3), -rnd(1.5, 4), rnd(-3, 3))); paths.push({ a: s, b: e, n: 10, w: 0.09, gw: 0, amp: 0.16 }); }
    const grp = new THREE.Group();
    for (const P of paths) {
      P.pts = Array.from({ length: P.n + 1 }, () => new THREE.Vector3());
      P.core = new THREE.Mesh(ribbonGeo(P.n), addMat(boltTex(), 0xfff2f8)); P.core.userData.own = true; P.core.frustumCulled = false; P.core.renderOrder = 8; grp.add(P.core);
      if (P.gw) { P.glow = new THREE.Mesh(ribbonGeo(P.n), addMat(boltTex(), fx.c)); P.glow.userData.own = true; P.glow.frustumCulled = false; P.glow.renderOrder = 7; grp.add(P.glow); }
    }
    let next = 0;
    add(grp, dur, (e, u) => {
      if (e.t >= next) { next = e.t + 0.06 + Math.random() * 0.04; for (const P of paths) jag(P.pts, P.a, P.b, P.amp); }
      const on = u < 0.18 || (u > 0.24 && u < 0.5) || (u > 0.56 && Math.random() < 0.8), op = on ? 1 - u * 0.8 : 0;
      for (const P of paths) { face(P.core.geometry, P.pts, P.w); P.core.material.opacity = op; if (P.glow) { face(P.glow.geometry, P.pts, P.gw); P.glow.material.opacity = op * 0.75; } }
    });
  }
  // 작은 전기 호 (맞은 자리·쓰러진 몸 위): 띠 10개를 돌려 씀
  function arcPool() {
    if (ARCS.length || !scene) return ARCS;
    for (let i = 0; i < 10; i++) {
      const g = ribbonGeo(7), m = new THREE.Mesh(g, addMat(boltTex(), 0xffffff)); m.frustumCulled = false; m.visible = false; m.renderOrder = 8; scene.add(m);
      ARCS.push({ m, geo: g, pts: Array.from({ length: 8 }, () => new THREE.Vector3()), a: new THREE.Vector3(), b: new THREE.Vector3(), life: 0, max: 1, w: 0.05, re: 0 });
    }
    return ARCS;
  }
  function arc(a, b, color, w, life) {
    const A = arcPool(); if (!A.length) return;
    const r = A[ai++ % A.length]; r.a.copy(a); r.b.copy(b); r.life = r.max = life; r.w = w; r.re = 0; r.m.material.color.setHex(color); r.m.visible = true;
  }
  function updateArcs(dt) {
    for (const r of ARCS) {
      if (r.life <= 0) continue;
      r.life -= dt; if (r.life <= 0) { r.m.visible = false; continue; }
      r.re -= dt; if (r.re <= 0) { r.re = 0.035; jag(r.pts, r.a, r.b, 0.2); }
      face(r.geo, r.pts, r.w); r.m.material.opacity = Math.min(1, (r.life / r.max) * 1.6);
    }
  }

  // ---------- 몸에서 점 고르기 (뼈 사이 선분 위, 몸통 쪽이 더 자주) ----------
  // [뼈 A, 뼈 B, 고를 비중, 살 두께(m)] — 뼈는 몸 속에 있으므로 두께만큼 겉으로(카메라 쪽 반구) 밀어내야 보인다
  const SEGS = [['head', 'neck', 1, 0.12], ['neck', 'chest', 1.4, 0.13], ['chest', 'spine', 1.6, 0.17], ['spine', 'hips', 1.4, 0.16], ['armL.sh', 'armL.el', 0.8, 0.07], ['armL.el', 'armL.hand', 0.7, 0.06], ['armR.sh', 'armR.el', 0.8, 0.07], ['armR.el', 'armR.hand', 0.7, 0.06],
    ['legL.hip', 'legL.knee', 1, 0.09], ['legL.knee', 'legL.foot', 0.9, 0.07], ['legR.hip', 'legR.knee', 1, 0.09], ['legR.knee', 'legR.foot', 0.9, 0.07]];
  function bones(c) {
    const r = c.rig; if (!r) return null; if (r._fxb) return r._fxb;
    const get = (k) => k.split('.').reduce((o, s) => o && o[s], r), L = []; let W = 0;
    for (const [a, b, w, th] of SEGS) { const A = get(a), B = get(b); if (A && B) { W += w; L.push([A, B, W, th]); } }
    return (r._fxb = { L, W });
  }
  function bodyPoint(c, out) {
    const B = bones(c); if (!B || !B.L.length) return out.set(c.pos.x + rnd(-0.2, 0.2), c.pos.y + rnd(0.3, 1.6), c.pos.z + rnd(-0.2, 0.2));
    const x = Math.random() * B.W; let s = B.L[B.L.length - 1]; for (const e of B.L) if (x <= e[2]) { s = e; break; }
    _b.setFromMatrixPosition(s[0].matrixWorld); _c.setFromMatrixPosition(s[1].matrixWorld);
    out.lerpVectors(_b, _c, Math.random());
    // 겉면: 카메라 쪽으로 기운 무작위 방향 × 살 두께
    _v.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize();
    if (G.camera) { _n.subVectors(G.camera.position, out).normalize(); _v.multiplyScalar(0.75).add(_n).normalize(); }
    return out.addScaledVector(_v, s[3] * rnd(0.95, 1.25));
  }
  // 멀리 있어도 보이도록 화면 크기를 어느 정도 유지 (배율 조준경이면 그만큼 덜 키움)
  function farK(p, lo, hi) {
    const cam = G.camera; if (!cam) return 1;
    return clamp((p.distanceTo(cam.position) * (cam.fov / 72)) / lo, 1, hi);
  }

  // ---------- 맞힘 ----------
  const HIT = {
    // AFTERGLOW(v29): 흰 금빛 점 섬광 + 맞은 자리 둘레로 금빛 고리 알갱이 + 장미·보랏빛 잔광이 천천히 떠오름
    dusk(P, p, d, fx, k, s) {
      E(P, p, 0, 0, 0, 0xfff0c8, 0.38 * k, 0.08, { grow: 0.9, so: 0.35 }); E(P, p, 0, 0.05, 0, fx.c, 0.2 * k, 0.4, { grow: 0.6, so: 0.75 });
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; E(P, p, Math.cos(a) * 1.6 * s - d.x * 0.5, rnd(-0.2, 0.4) * s, Math.sin(a) * 1.6 * s - d.z * 0.5, i % 2 ? 0xffd27a : 0xffb070, rnd(0.03, 0.05) * k, rnd(0.2, 0.32), { drag: 6, so: 0.7 }); }
      for (let i = 0; i < 5; i++) E(P, p, rnd(-0.3, 0.3), rnd(0.5, 1.2) * s, rnd(-0.3, 0.3), Math.random() < 0.5 ? 0xe0457b : 0x9a6bff, rnd(0.04, 0.07) * k, rnd(0.6, 1), { drag: 1.5, grow: -0.3, so: 0.8 });
    },
    ember(P, p, d, fx, k, s) {
      E(P, p, 0, 0, 0, fx.c2, 0.45 * k, 0.1, { grow: 0.8, so: 0.35 }); E(P, p, 0, 0.05, 0, fx.c, 0.16 * k, 0.5, { so: 0.8 });
      for (let i = 0; i < 9; i++) E(P, p, -d.x * 1.4 + rnd(-1.1, 1.1) * s, rnd(1.2, 3.6) * s, -d.z * 1.4 + rnd(-1.1, 1.1) * s, Math.random() < 0.6 ? fx.c : fx.c2, rnd(0.035, 0.07) * k, rnd(0.35, 0.7), { g: -7, drag: 1, so: 0.8 });
    },
    flame(P, p, d, fx, k, s) {
      E(P, p, 0, 0, 0, fx.c2, 0.42 * k, 0.09, { grow: 1, so: 0.35 }); E(P, p, 0, 0.3, 0, fx.c, 0.2 * k, 0.45, { grow: 1.2, so: 0.7 });
      for (let i = 0; i < 5; i++) E(P, p, -d.x * 0.6 + rnd(-0.4, 0.4), rnd(0.8, 2) * s, -d.z * 0.6 + rnd(-0.4, 0.4), i < 2 ? 0xffd27a : fx.c, rnd(0.1, 0.18) * k, rnd(0.28, 0.48), { grow: 1.6, drag: 2, so: 0.5 });
      for (let i = 0; i < 4; i++) E(P, p, rnd(-2, 2) * s, rnd(0.5, 2.5) * s, rnd(-2, 2) * s, fx.c2, rnd(0.02, 0.035) * k, rnd(0.3, 0.5), { g: -4, drag: 2, so: 0.6 });
    },
    spark(P, p, d, fx, k, s, t) {
      E(P, p, 0, 0, 0, 0xffffff, 0.26 * k, 0.05, { grow: 1 }); E(P, p, 0, 0, 0, fx.c, 0.5 * k, 0.09, { grow: 0.6, so: 0.35 });
      for (let i = 0; i < 10; i++) { _v.set(rnd(-1, 1), rnd(-0.6, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(3, 7) * s); E(P, p, _v.x, _v.y, _v.z, pick(fx), rnd(0.025, 0.045) * k, rnd(0.1, 0.22), { drag: 9, so: 0.5 }); }
      if (!t || G.time - (t._fxArcT || -9) > 0.07) { if (t) t._fxArcT = G.time; for (let i = 0; i < 2; i++) { _a.copy(p).add(_v.set(rnd(-1, 1), rnd(-0.5, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(0.3, 0.55) * Math.sqrt(k))); arc(p, _a, i ? fx.c : 0xffe8f2, 0.05 * Math.sqrt(k), rnd(0.1, 0.18)); } }
    },
    glitch(P, p, d, fx, k, s) {
      E(P, p, 0, 0, 0, fx.c, 0.36 * k, 0.07, { sq: 1, grow: 0.5, so: 0.6 });
      for (let i = 0; i < 9; i++) { _v.set(rnd(-1, 1), rnd(-0.4, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(1, 2.6) * s); E(P, p, _v.x, _v.y, _v.z, pick(fx), rnd(0.03, 0.06) * k, rnd(0.15, 0.3), { sq: 1, drag: 5, so: 0.85 }); }
      for (let i = 0; i < 3; i++) { _a.copy(p).add(_v.set(rnd(-0.16, 0.16), rnd(-0.16, 0.16), rnd(-0.16, 0.16))); E(P, _a, 0, 0, 0, pick(fx), rnd(0.08, 0.14) * k, rnd(0.06, 0.12), { sq: 1, so: 0.85 }); }
    },
    // 서리: 얼음 조각이 튀고 하얀 김이 퍼짐
    frost(P, p, d, fx, k, s) {
      E(P, p, 0, 0, 0, 0xffffff, 0.3 * k, 0.07, { grow: 0.8, so: 0.3 }); E(P, p, 0, 0.1, 0, fx.c, 0.32 * k, 0.5, { grow: 1.3, drag: 2, so: 0.55 });
      for (let i = 0; i < 9; i++) { _v.set(rnd(-1, 1), rnd(-0.2, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(1.5, 3.5) * s); E(P, p, _v.x, _v.y, _v.z, pick(fx), rnd(0.03, 0.055) * k, rnd(0.3, 0.55), { sq: 1, g: -6, drag: 1.5, so: 0.85 }); }
    },
    // 공허: 보랏빛이 맞은 자리로 빨려 들었다가 작게 터짐
    void(P, p, d, fx, k, s) {
      E(P, p, 0, 0, 0, fx.c, 0.5 * k, 0.12, { grow: -0.7, so: 0.6 }); E(P, p, 0, 0, 0, fx.c2, 0.14 * k, 0.06, { grow: 1.4, so: 0.4 });
      for (let i = 0; i < 10; i++) { _v.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); const R = rnd(0.2, 0.4) * s; _a.copy(p).addScaledVector(_v, R); E(P, _a, -_v.x * R * 6, -_v.y * R * 6, -_v.z * R * 6, pick(fx), rnd(0.03, 0.05) * k, 0.16, { so: 0.8 }); }
    },
    // 테스터(프리즘): 하얀 섬광 + 무지개 여섯 조각이 육각으로 튀고 + 작은 반짝임
    prism(P, p, d, fx, k, s) {
      E(P, p, 0, 0, 0, 0xffffff, 0.34 * k, 0.07, { grow: 0.9, so: 0.35 }); E(P, p, 0, 0, 0, fx.c, 0.28 * k, 0.16, { grow: 1.2, so: 0.4 });
      const a0 = Math.random() * TAU;
      for (let i = 0; i < 6; i++) { const a = a0 + i * TAU / 6; E(P, p, Math.cos(a) * 2.4 * s - d.x, rnd(0.6, 1.6) * s, Math.sin(a) * 2.4 * s - d.z, GunSkin.PRISM[i], rnd(0.05, 0.075) * k, rnd(0.25, 0.4), { sq: 1, drag: 4, so: 0.85 }); }
      for (let i = 0; i < 6; i++) { _v.set(rnd(-1, 1), rnd(-0.3, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(1.5, 3.5) * s); E(P, p, _v.x, _v.y, _v.z, 0xffffff, rnd(0.02, 0.035) * k, rnd(0.2, 0.35), { drag: 5, so: 0.5 }); }
    },
    // ZERO PROTOCOL: 하얀 섬광 + 시안 네모 조각이 곧게 튐
    zero(P, p, d, fx, k, s) {
      E(P, p, 0, 0, 0, 0xffffff, 0.3 * k, 0.06, { grow: 0.8, so: 0.35 }); E(P, p, 0, 0, 0, fx.c, 0.22 * k, 0.12, { sq: 1, grow: 0.5, so: 0.5 });
      for (let i = 0; i < 8; i++) { _v.set(rnd(-1, 1), rnd(-0.3, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(1.5, 3.2) * s); E(P, p, _v.x, _v.y, _v.z, pick(fx), rnd(0.03, 0.05) * k, rnd(0.18, 0.32), { sq: 1, drag: 6, so: 0.85 }); }
    },
    // CHAOS CORE: 붉은 번쩍임 + 위로 튀는 불티 + 잠깐 남는 잔광
    chaos(P, p, d, fx, k, s) {
      E(P, p, 0, 0, 0, fx.c2, 0.32 * k, 0.07, { grow: 0.8, so: 0.35 }); E(P, p, 0, 0.05, 0, fx.c, 0.18 * k, 0.45, { so: 0.7 });
      for (let i = 0; i < 9; i++) E(P, p, -d.x * 1.2 + rnd(-1.2, 1.2) * s, rnd(1, 3.2) * s, -d.z * 1.2 + rnd(-1.2, 1.2) * s, pick(fx), rnd(0.03, 0.06) * k, rnd(0.3, 0.6), { g: -6, drag: 1.2, so: 0.8 });
    },
    // LAST FRONTIER: 금빛 작은 섬광 + 천천히 흩어지는 별 반짝임
    frontier(P, p, d, fx, k, s) {
      E(P, p, 0, 0, 0, 0xfff0c0, 0.28 * k, 0.07, { grow: 0.8, so: 0.3 });
      for (let i = 0; i < 7; i++) { _v.set(rnd(-1, 1), rnd(-0.2, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(0.6, 1.6) * s); E(P, p, _v.x, _v.y, _v.z, pick(fx), rnd(0.03, 0.05) * k, rnd(0.45, 0.8), { drag: 2.5, grow: -0.4, so: 0.6 }); }
    },
    // 핵폭탄(v21): 하얀 섬광 + 초록 번짐 + 초록·노랑 방사능 가루가 떠오름
    nuke(P, p, d, fx, k, s) {
      E(P, p, 0, 0, 0, 0xf2ffd8, 0.34 * k, 0.07, { grow: 0.9, so: 0.35 }); E(P, p, 0, 0.15, 0, fx.c, 0.24 * k, 0.45, { grow: 1.4, drag: 2, so: 0.55 });
      for (let i = 0; i < 10; i++) { _v.set(rnd(-1, 1), rnd(-0.2, 1.2), rnd(-1, 1)).normalize().multiplyScalar(rnd(1.2, 3.4) * s); E(P, p, _v.x - d.x, _v.y, _v.z - d.z, Math.random() < 0.3 ? fx.c2 : fx.c, rnd(0.03, 0.06) * k, rnd(0.4, 0.8), { sq: Math.random() < 0.5, drag: 2, g: 0.8, so: 0.75 }); }
    },
  };
  // 슈퍼레어(약한 효과): 작은 섬광 + 조각 몇 개, 몸에 남는 효과는 짧게
  function liteHit(P, p, d, fx, k, s) {
    const sq = fx.kind === 'glitch';
    E(P, p, 0, 0, 0, fx.c2, 0.2 * k, 0.06, { sq, grow: 0.5, so: 0.35 });
    for (let i = 0; i < 4; i++) { _v.set(rnd(-1, 1), rnd(-0.2, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(1, 2.4) * s); E(P, p, _v.x, _v.y, _v.z, pick(fx), rnd(0.02, 0.035) * k, rnd(0.15, 0.3), { sq, drag: 5, g: fx.kind === 'ember' ? -4 : 0, so: 0.7 }); }
  }
  // 몸에 남는 효과: 초당 개수 · 한 번에 하나씩
  const RATE = { dusk: 34, ember: 50, flame: 44, spark: 36, glitch: 44, frost: 40, void: 40, prism: 46, zero: 40, chaos: 48, frontier: 36, nuke: 52 };
  const BODYFX = {
    dusk(P, p, fx, k) { const c = Math.random(); E(P, p, rnd(-0.06, 0.06), rnd(0.15, 0.5), rnd(-0.06, 0.06), c < 0.45 ? 0xffb070 : c < 0.75 ? 0xe0457b : 0x9a6bff, rnd(0.06, 0.11) * k, rnd(0.7, 1.1), { grow: -0.4, drag: 1, so: 0.8 }); },   // AFTERGLOW: 몸에서 따뜻한 잔광이 천천히 떠오르며 보랏빛으로 식음
    nuke(P, p, fx, k) { E(P, p, rnd(-0.1, 0.1), rnd(0.25, 0.85), rnd(-0.1, 0.1), Math.random() < 0.75 ? fx.c : fx.c2, rnd(0.08, 0.14) * k, rnd(0.5, 0.9), { sq: Math.random() < 0.4, grow: -0.3, drag: 1.2, g: 0.5, so: 0.75 }); },   // 핵폭탄: 몸에서 초록 방사능 가루가 피어오름
    ember(P, p, fx, k) { E(P, p, rnd(-0.12, 0.12), rnd(0.15, 0.9), rnd(-0.12, 0.12), Math.random() < 0.6 ? fx.c : fx.c2, rnd(0.1, 0.17) * k, rnd(0.4, 0.8), { g: 0.6, drag: 1.5, so: 0.85 }); },
    flame(P, p, fx, k) { E(P, p, rnd(-0.08, 0.08), rnd(0.4, 1.1), rnd(-0.08, 0.08), Math.random() < 0.3 ? 0xffd27a : fx.c, rnd(0.18, 0.28) * k, rnd(0.2, 0.36), { grow: 1.2, drag: 1.5, so: 0.8 }); },
    spark(P, p, fx, k) { E(P, p, rnd(-1.5, 1.5), rnd(-1, 1.5), rnd(-1.5, 1.5), pick(fx), rnd(0.05, 0.08) * k, rnd(0.08, 0.18), { drag: 6, so: 0.55 }); },
    glitch(P, p, fx, k) { E(P, p, 0, 0, 0, pick(fx), rnd(0.09, 0.19) * k, rnd(0.05, 0.15), { sq: 1, so: 0.85 }); },
    frost(P, p, fx, k) { E(P, p, rnd(-0.1, 0.1), rnd(-0.4, -0.1), rnd(-0.1, 0.1), Math.random() < 0.5 ? fx.c2 : fx.c, rnd(0.08, 0.15) * k, rnd(0.5, 0.9), { grow: 0.8, drag: 1.2, so: 0.6 }); },
    void(P, p, fx, k) { E(P, p, rnd(-0.1, 0.1), rnd(0.3, 0.9), rnd(-0.1, 0.1), Math.random() < 0.7 ? fx.c : fx.c2, rnd(0.1, 0.17) * k, rnd(0.35, 0.6), { grow: -0.4, drag: 1.2, so: 0.85 }); },
    prism(P, p, fx, k) { E(P, p, rnd(-0.15, 0.15), rnd(0.3, 0.8), rnd(-0.15, 0.15), pick(fx), rnd(0.06, 0.11) * k, rnd(0.35, 0.6), { sq: Math.random() < 0.6, drag: 1.4, so: 0.85 }); },
    zero(P, p, fx, k) { E(P, p, 0, rnd(0.05, 0.3), 0, pick(fx), rnd(0.06, 0.12) * k, rnd(0.08, 0.2), { sq: 1, so: 0.85 }); },
    chaos(P, p, fx, k) { E(P, p, rnd(-0.12, 0.12), rnd(0.2, 1), rnd(-0.12, 0.12), pick(fx), rnd(0.08, 0.14) * k, rnd(0.3, 0.6), { g: 0.4, drag: 1.5, so: 0.85 }); },
    frontier(P, p, fx, k) { E(P, p, rnd(-0.05, 0.05), rnd(0.05, 0.25), rnd(-0.05, 0.05), pick(fx), rnd(0.05, 0.09) * k, rnd(0.5, 0.9), { grow: -0.5, so: 0.6 }); },
  };
  function body(t, fx, dur, corpse) {
    const s = BODY.get(t);
    if (s && !corpse && !s.corpse) { s.t = 0; s.dur = Math.max(s.dur, dur); s.fx = fx; return; }
    BODY.set(t, { fx, t: 0, dur, corpse, acc: 0, bt: 0 });
  }
  // t: 맞은 캐릭터(모르면 null → 맞은 자리에서 가까운 캐릭터) · (x,y,z) 맞은 자리 · (dx,dy,dz) 탄 방향 · fx: 스킨 효과 · by: 쏜 캐릭터
  function hit(t, x, y, z, dx, dy, dz, fx, by) {
    if (!scene || !fx || !G.camera) return;
    _a.set(x, y, z); if (_a.distanceTo(G.camera.position) > 220) return;
    if (!t) { let best = 1.3; for (const c of CHARS) { if (c === by || !c.alive) continue; const dd = Math.hypot(c.pos.x - x, c.pos.y + 1 - y, c.pos.z - z); if (dd < best) { best = dd; t = c; } } }
    const k = farK(_a, 6, 4), s = Math.sqrt(k), P = pool(), p = _a.clone();
    // 같은 표적을 아주 빠르게 연달아 맞히면(고속 연사) 터짐을 줄이고 빛만
    if (t && G.time - (t._fxHitT || -9) < 0.03) E(P, p, 0, 0, 0, fx.c2, (fx.lite ? 0.12 : 0.25) * k, 0.06, { sq: fx.kind === 'glitch', grow: 0.6, so: 0.4 });
    else if (fx.lite) liteHit(P, p, _t.set(dx, dy, dz), fx, k * 0.7, s);
    else (HIT[fx.hit || fx.kind] || HIT.ember)(P, p, _t.set(dx, dy, dz), fx, k, s, t);
    if (t) { t._fxHitT = G.time; body(t, fx, fx.lite ? 0.3 : 1.0, false); }
    if (typeof Audio !== 'undefined' && Audio.skinFx) Audio.skinFx('hit', fx.kind, by && by.isPlayer ? null : p, !!(by && by.isPlayer), !!fx.lite, fx.lv);
  }

  // ---------- 처치 ----------
  const KILL = {
    // 마그마: 바닥이 갈라지며 용암 분출 — 빛 기둥(바깥 + 뜨거운 속) · 솟았다 떨어지는 용암 덩이 · 떠오르는 불씨
    ember(t, fx, gp, cp, k) {
      const P = pool();
      glow(cp, fx.c2, 5.5, 0.45); light(cp, fx.c, 7, 0.7);
      ring(gp, fx.c, 4.6, 0.75); ring(gp, fx.c2, 2.8, 0.55, null, 0.12);
      decal(gp, lavaTex(), 4.2, 2.8, 0xfff2c8, 0xa01806);
      pillar(gp, fx.c, 0.75, 6.5, 0.9); pillar(gp, 0xffe2a0, 0.28, 7.5, 0.55);
      for (let i = 0; i < 64; i++) { const a = Math.random() * TAU, r = Math.random() * 0.4, o = rnd(0.6, 3); _a.set(gp.x + Math.cos(a) * r, gp.y + 0.25, gp.z + Math.sin(a) * r); E(P, _a, Math.cos(a) * o, rnd(5, 10.5), Math.sin(a) * o, Math.random() < 0.5 ? fx.c : Math.random() < 0.6 ? fx.c2 : 0xffe6b0, rnd(0.16, 0.3) * k, rnd(1, 1.7), { g: -9.8, drag: 0.3, so: 0.85 }); }
      for (let i = 0; i < 40; i++) { const a = Math.random() * TAU, r = rnd(0.2, 1.6); _a.set(gp.x + Math.cos(a) * r, gp.y + rnd(0.1, 1.4), gp.z + Math.sin(a) * r); E(P, _a, rnd(-0.3, 0.3), rnd(0.6, 1.9), rnd(-0.3, 0.3), Math.random() < 0.6 ? fx.c : fx.c2, rnd(0.05, 0.09) * k, rnd(1.4, 2.4), { g: 0.4, drag: 0.8, so: 0.7 }); }
      body(t, fx, 2.4, true);
    },
    // 홍룡: 불꽃 용이 몸을 감고 나선으로 솟아올라 꼭대기에서 터짐 · 바닥에 불의 고리
    flame(t, fx, gp, cp, k) {
      const P = pool();
      glow(cp, fx.c, 4.6, 0.4); light(cp, fx.c, 6, 1.0); ring(gp, fx.c, 4, 0.8); decal(gp, fireTex(), 3.8, 2.4, 0xffffff, 0x8a1406);
      pillar(gp, fx.c, 0.5, 4.2, 1.0);
      for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, r = rnd(0.8, 1.1); _a.set(gp.x + Math.cos(a) * r, gp.y + 0.1, gp.z + Math.sin(a) * r); E(P, _a, Math.cos(a) * 0.3, rnd(1.4, 2.8), Math.sin(a) * 0.3, Math.random() < 0.4 ? 0xffd27a : fx.c, rnd(0.24, 0.36) * k, rnd(0.5, 0.8), { grow: 1.2, drag: 1.2, so: 0.5 }); }
      const a0 = Math.random() * TAU, H = 6, D = 1.0; let last = 0, burst = false;
      const head = new THREE.Sprite(sprMat(fx.c2)); head.renderOrder = 7; head.scale.setScalar(1.3);
      add(head, D, (e, u) => { const ang = a0 + u * TAU * 2.3, rad = 1.5 * (1 - u * 0.7); head.position.set(gp.x + Math.cos(ang) * rad, gp.y + 0.3 + u * H, gp.z + Math.sin(ang) * rad); head.material.opacity = u < 0.85 ? 1 : (1 - u) / 0.15; });
      add(null, D + 0.05, (e) => {
        const u1 = Math.min(1, e.t / D), steps = Math.max(1, Math.round((u1 - last) * 240));
        for (let i = 1; i <= steps; i++) {
          const u = last + ((u1 - last) * i) / steps, ang = a0 + u * TAU * 2.3, rad = 1.5 * (1 - u * 0.7);
          _a.set(gp.x + Math.cos(ang) * rad, gp.y + 0.3 + u * H, gp.z + Math.sin(ang) * rad);
          E(P, _a, Math.cos(ang) * 0.3, 0.4, Math.sin(ang) * 0.3, i === steps ? 0xffe6a0 : Math.random() < 0.3 ? fx.c2 : fx.c, rnd(0.34, 0.5) * k * (1.1 - u * 0.35), rnd(0.45, 0.7), { grow: 0.9, drag: 2, so: i === steps ? 0.3 : 0.85 });
          if (Math.random() < 0.35) E(P, _a, rnd(-1, 1), rnd(-0.5, 1), rnd(-1, 1), fx.c2, rnd(0.04, 0.06) * k, rnd(0.4, 0.7), { g: -3, drag: 1.5, so: 0.6 });
          _b.set(gp.x - Math.cos(ang) * rad * 0.8, gp.y + 0.3 + u * H * 0.92, gp.z - Math.sin(ang) * rad * 0.8);   // 맞은편 금빛 꼬리
          if (i % 2 === 0) E(P, _b, 0, 0.3, 0, fx.c2, rnd(0.1, 0.15) * k, rnd(0.3, 0.5), { grow: 0.8, drag: 2, so: 0.55 });
        }
        last = u1;
        if (u1 >= 1 && !burst) {
          burst = true; _a.set(gp.x, gp.y + 0.3 + H, gp.z); glow(_a, fx.c2, 4, 0.45);
          for (let i = 0; i < 48; i++) { _v.set(rnd(-1, 1), rnd(-0.3, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(2.5, 6.5)); E(P, _a, _v.x, _v.y, _v.z, Math.random() < 0.5 ? fx.c : fx.c2, rnd(0.12, 0.22) * k, rnd(0.6, 1), { g: -3, drag: 1.6, grow: 0.6, so: 0.6 }); }
        }
      });
      body(t, fx, 2.2, true);
    },
    // 플라즈마: 하늘에서 낙뢰 → 전기 돔이 퍼지고 사방으로 스파크 · 바닥에 번개 자국 · 몸 위로 전기
    spark(t, fx, gp, cp, k) {
      const P = pool();
      _a.set(cp.x + rnd(-2.5, 2.5), cp.y + 18, cp.z + rnd(-2.5, 2.5)); bolt(_a, cp, fx, 0.45);
      glow(cp, 0xffe6f2, 7, 0.3); glow(cp, fx.c, 3.8, 0.65); light(cp, 0xff7aa8, 9, 0.5); dome(cp, fx.c, 3.2, 0.6);
      ring(gp, fx.c, 5, 0.65); decal(gp, boltMarkTex(), 4.2, 2.4, 0xffffff, 0x900a3c);
      for (let i = 0; i < 70; i++) { _v.set(rnd(-1, 1), rnd(-0.4, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(5, 11)); E(P, cp, _v.x, _v.y, _v.z, Math.random() < 0.2 ? 0xffffff : pick(fx), rnd(0.06, 0.1) * k, rnd(0.25, 0.6), { drag: 5, so: 0.45 }); }
      body(t, fx, 2.0, true);
    },
    // 글리치: 몸이 픽셀로 깨져 흩어짐(세 번에 나눠) · 빨강·하늘색 선 상자가 어긋나며 떨림 · 데이터 기둥 · 네모 충격파
    glitch(t, fx, gp, cp, k) {
      const P = pool();
      glow(cp, fx.c, 4, 0.3); light(cp, 0xff5070, 4, 0.45);
      ring(gp, fx.c2, 4.2, 0.65, sqRingTex()); ring(gp, fx.c, 3, 0.55, sqRingTex(), 0.15);
      decal(gp, pixTex(), 3.6, 2.0, 0xffffff, 0x60000e);
      pillar(gp, fx.c2, 0.8, 6.5, 0.9, stripeTex(), 2.4);
      const yaw = t.bodyYaw || 0;
      for (const [col, off] of [[fx.c, 0.05], [fx.c2, -0.05]]) {
        const box = new THREE.LineSegments(geo().box, lineMat(col)); box.renderOrder = 8; let nt = 0;
        add(box, 0.75, (e, u) => {
          if (e.t >= nt) { nt = e.t + 0.045; box.visible = Math.random() < 0.82; box.position.set(gp.x + off + rnd(-0.06, 0.06), gp.y + 0.95 * (1 - u * 0.55) + rnd(-0.04, 0.04), gp.z + rnd(-0.06, 0.06)); }
          box.scale.set(0.85 + rnd(-0.04, 0.04), 1.85 * (1 - u * 0.55), 0.85); box.rotation.y = yaw; box.material.opacity = 1 - u * 0.7;
        });
      }
      let wave = 0;
      add(null, 0.5, (e) => {
        const due = e.t < 0.2 ? 1 : e.t < 0.42 ? 2 : 3;
        while (wave < due) {
          wave++;
          for (let i = 0; i < 36; i++) { bodyPoint(t, _a); E(P, _a, rnd(-0.5, 0.5), rnd(0.5, 1.8), rnd(-0.5, 0.5), Math.random() < 0.12 ? 0xffffff : pick(fx), rnd(0.09, 0.17) * k, rnd(0.8, 1.5), { sq: 1, drag: 0.8, so: 0.9 }); }
        }
      });
      body(t, fx, 1.8, true);
    },
    // 서리: 바닥이 얼어붙고(얼음 금) 얼음 결정이 솟았다 부서져 떨어짐 · 얼음 껍질(돔) · 하얀 냉기 고리
    frost(t, fx, gp, cp, k) {
      const P = pool();
      glow(cp, 0xffffff, 4.2, 0.35); light(cp, fx.c, 6, 0.7); dome(cp, fx.c, 1.6, 0.9);
      ring(gp, fx.c2, 4.4, 0.8); ring(gp, fx.c, 2.6, 0.6, null, 0.1);
      decal(gp, iceTex(), 4.2, 3.0, 0xffffff, 0x2a6a9a);
      pillar(gp, fx.c, 0.6, 3.6, 0.8);
      for (let i = 0; i < 46; i++) { const a = Math.random() * TAU, r = Math.random() * 0.5, o = rnd(0.5, 2.6); _a.set(gp.x + Math.cos(a) * r, gp.y + 0.3, gp.z + Math.sin(a) * r); E(P, _a, Math.cos(a) * o, rnd(3.5, 8), Math.sin(a) * o, Math.random() < 0.5 ? fx.c : fx.c2, rnd(0.1, 0.2) * k, rnd(0.9, 1.5), { sq: 1, g: -9.8, drag: 0.4, so: 0.85 }); }
      for (let i = 0; i < 30; i++) { const a = Math.random() * TAU, r = rnd(0.3, 1.8); _a.set(gp.x + Math.cos(a) * r, gp.y + rnd(0.05, 0.5), gp.z + Math.sin(a) * r); E(P, _a, Math.cos(a) * 0.5, rnd(0.1, 0.5), Math.sin(a) * 0.5, 0xeafcff, rnd(0.3, 0.5) * k, rnd(1, 1.8), { grow: 1, drag: 1, so: 0.35 }); }
      body(t, fx, 2.0, true);
    },
    // 공허: 주변이 한 점으로 빨려 들어가며 검보라 구가 줄어들다(안쪽으로 모이는 입자) 터지고 · 바닥에 소용돌이 자국 · 보라 고리
    void(t, fx, gp, cp, k) {
      const P = pool();
      const sp = new THREE.Mesh(geo().sph, domeMat(fx.c)); sp.position.copy(cp); sp.renderOrder = 6;
      add(sp, 0.55, (e, u) => { sp.scale.setScalar(2.4 * (1 - u) + 0.05); sp.material.uniforms.uA.value = 0.4 + u * 0.6; sp.material.uniforms.uT.value = e.t; });
      for (let i = 0; i < 60; i++) { _v.set(rnd(-1, 1), rnd(-0.6, 1), rnd(-1, 1)).normalize(); const R = rnd(1.6, 3); _a.copy(cp).addScaledVector(_v, R); E(P, _a, -_v.x * R * 1.9, -_v.y * R * 1.9, -_v.z * R * 1.9, Math.random() < 0.7 ? fx.c : fx.c2, rnd(0.08, 0.14) * k, 0.5, { so: 0.85 }); }
      decal(gp, swirlTex(), 4.4, 2.6, 0xe6c8ff, 0x3a0a5a);
      let burst = false;
      add(null, 0.6, (e) => {
        if (e.t < 0.5 || burst) return; burst = true;
        glow(cp, fx.c2, 5, 0.4); light(cp, fx.c, 7, 0.6); ring(gp, fx.c, 4.8, 0.7); pillar(gp, fx.c, 0.5, 5, 0.7);
        for (let i = 0; i < 50; i++) { _v.set(rnd(-1, 1), rnd(-0.3, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(4, 9)); E(P, cp, _v.x, _v.y, _v.z, Math.random() < 0.25 ? 0xffffff : pick(fx), rnd(0.06, 0.11) * k, rnd(0.3, 0.6), { drag: 4, so: 0.5 }); }
      });
      body(t, fx, 2.0, true);
    },
    // 테스터(프리즘 감옥): 쓰러진 몸을 무지개 육각 기둥 틀이 감싸고 돌다가 한 점으로 접히며 터짐 → 무지개 조각이 솟아오름
    //  · 바닥에 무지개 육각 격자 자국 · 색이 다른 고리 세 겹이 차례로 퍼짐 · 하얀 빛 기둥
    prism(t, fx, gp, cp, k) {
      const P = pool(), C = fx.pal || GunSkin.PRISM, cn = (i) => C[i % C.length];   // ZERO PROTOCOL 은 시안 색 묶음으로 같은 감옥
      glow(cp, 0xffffff, 4.4, 0.35); light(cp, 0xbff8ff, 8, 0.9);
      ring(gp, cn(2), 4.6, 0.75); ring(gp, cn(0), 3.4, 0.7, null, 0.12); ring(gp, cn(4), 2.3, 0.6, null, 0.24);
      decal(gp, fx.pal ? hexWTex() : hexTex(), 4.4, 2.8, fx.pal ? fx.c : 0xffffff, 0x0a2a3a);
      // 육각 기둥 틀: 색 세 묶음(각 묶음 = 세로 모서리 2개 + 위아래 테두리 2변씩) → 같은 선 재질 프로그램을 씀
      const grp = new THREE.Group(), R = 0.75, H = 2.1, cols = [cn(0), cn(2), cn(4)];
      for (let gi = 0; gi < 3; gi++) {
        const v = [];
        for (const i of [gi * 2, gi * 2 + 1]) {
          const a = i * TAU / 6, b = (i + 1) * TAU / 6, x0 = Math.cos(a) * R, z0 = Math.sin(a) * R, x1 = Math.cos(b) * R, z1 = Math.sin(b) * R;
          v.push(x0, 0, z0, x0, H, z0, x0, 0, z0, x1, 0, z1, x0, H, z0, x1, H, z1);
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
        const ls = new THREE.LineSegments(g, lineMat(cols[gi])); ls.userData.own = true; ls.renderOrder = 8; grp.add(ls);
      }
      grp.position.set(gp.x, gp.y, gp.z);
      let burst = false;
      add(grp, 1.15, (e, u) => {
        const open = Math.min(1, u / 0.25), ok = 1 - Math.pow(1 - open, 3), shut = u < 0.58 ? 0 : Math.min(1, (u - 0.58) / 0.16), sk = 1 - shut * shut;
        grp.rotation.y += e.dt * (2 + shut * 14);
        grp.scale.set(Math.max(0.02, (0.35 + 0.65 * ok) * sk), Math.max(0.02, ok * (1 - shut * 0.5)), Math.max(0.02, (0.35 + 0.65 * ok) * sk));
        grp.position.y = gp.y + shut * 0.9;
        for (const ls of grp.children) ls.material.opacity = u < 0.74 ? 1 : 0;
        if (!burst && u >= 0.74) {
          burst = true; _a.set(gp.x, gp.y + 1.05, gp.z); glow(_a, 0xffffff, 5.2, 0.45); light(_a, C[(Math.random() * C.length) | 0], 7, 0.5); pillar(gp, 0xe8fbff, 0.45, 6.5, 0.75, stripeTex(), 2);
          for (let i = 0; i < 72; i++) { _v.set(rnd(-1, 1), rnd(-0.2, 1.2), rnd(-1, 1)).normalize().multiplyScalar(rnd(3, 8)); E(P, _a, _v.x, _v.y, _v.z, i % 7 === 0 ? 0xffffff : C[i % C.length], rnd(0.08, 0.15) * k, rnd(0.5, 1.0), { sq: i % 2 === 0, g: -3, drag: 1.8, so: 0.8 }); }
        }
      });
      // 틀이 도는 동안 몸에서 무지개 조각이 틀 쪽으로 빨려 나감
      add(null, 0.7, (e) => { if (Math.random() < 0.7) { bodyPoint(t, _a); _v.set(_a.x - gp.x, 0, _a.z - gp.z).normalize(); E(P, _a, _v.x * 1.2, rnd(0.2, 0.8), _v.z * 1.2, C[(Math.random() * C.length) | 0], rnd(0.06, 0.1) * k, 0.4, { sq: 1, drag: 1, so: 0.85 }); } });
      body(t, fx, 2.2, true);
    },
  };
  // ZERO PROTOCOL 처치 = 시안 색 데이터 감옥(프리즘 감옥과 같은 동작)
  KILL.zero = (t, fx, gp, cp, k) => KILL.prism(t, fx, gp, cp, k);
  // CHAOS CORE 처치 = 불안정한 코어 폭발: 붉은 구가 불규칙하게 부풀었다 줄다가 터짐 → 갈라진 바닥 · 주황 기둥 · 사방으로 불티
  KILL.chaos = function (t, fx, gp, cp, k) {
    const P = pool(), sp = new THREE.Mesh(geo().sph, domeMat(fx.c)); sp.position.copy(cp); sp.renderOrder = 6;
    light(cp, fx.c, 5, 0.6); let burst = false;
    add(sp, 0.75, (e, u) => {
      const w = u < 0.55 ? 0.45 + 0.55 * Math.abs(Math.sin(e.t * 19 + Math.sin(e.t * 7) * 2)) : 0;
      sp.visible = u < 0.55; sp.scale.setScalar(0.3 + 0.9 * w); sp.material.uniforms.uA.value = 0.55 + 0.45 * w; sp.material.uniforms.uT.value = e.t;
      if (!burst && u >= 0.55) {
        burst = true; glow(cp, fx.c2, 5.6, 0.4); light(cp, fx.c, 8, 0.7); ring(gp, fx.c, 4.8, 0.7); ring(gp, fx.c2, 2.8, 0.5, null, 0.1);
        decal(gp, lavaTex(), 4.4, 2.6, 0xfff2c8, 0x8a1006); pillar(gp, fx.c, 0.6, 5.5, 0.8);
        for (let i = 0; i < 64; i++) { _v.set(rnd(-1, 1), rnd(-0.2, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(3, 9)); E(P, cp, _v.x, _v.y, _v.z, pick(fx), rnd(0.07, 0.14) * k, rnd(0.4, 0.9), { g: -6, drag: 1.4, so: 0.8 }); }
      }
    });
    add(null, 0.42, () => { if (Math.random() < 0.8) { bodyPoint(t, _a); E(P, _a, rnd(-0.5, 0.5), rnd(0.2, 1), rnd(-0.5, 0.5), pick(fx), rnd(0.06, 0.1) * k, 0.3, { so: 0.85 }); } });
    body(t, fx, 2.0, true);
  };
  // LAST FRONTIER 처치 = 별자리 승천: 몸 둘레 일곱 별이 금빛 선으로 이어진 채 반짝이며 하늘로 떠오름 · 바닥에 별자리 자국
  KILL.frontier = function (t, fx, gp, cp, k) {
    const P = pool();
    glow(cp, 0xfff0c0, 4, 0.4); light(cp, fx.c, 6, 0.8); ring(gp, fx.c, 4.2, 0.8); ring(gp, 0xffffff, 2.6, 0.6, null, 0.15); decal(gp, starTex(), 4.4, 3.0, 0xffffff, 0x2a3270);
    const n = 7, pts = [], a0 = Math.random() * TAU;
    for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU * 0.92 + rnd(-0.2, 0.2), r = rnd(0.45, 1.05); pts.push(new THREE.Vector3(Math.cos(a) * r, rnd(0.5, 1.9), Math.sin(a) * r)); }
    const v = []; const seg = (a, b) => v.push(pts[a].x, pts[a].y, pts[a].z, pts[b].x, pts[b].y, pts[b].z);
    for (let i = 0; i < n - 1; i++) seg(i, i + 1); seg(2, 5);
    const grp = new THREE.Group(), gl = new THREE.BufferGeometry(); gl.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    const ls = new THREE.LineSegments(gl, lineMat(fx.c)); ls.userData.own = true; ls.renderOrder = 8; grp.add(ls);
    const stars = pts.map((p) => { const s = new THREE.Sprite(sprMat(0xffffff)); s.position.copy(p); s.renderOrder = 8; grp.add(s); return s; });
    grp.position.set(gp.x, gp.y, gp.z);
    add(grp, 1.9, (e, u) => {
      grp.position.y = gp.y + u * u * 3.4; grp.rotation.y += e.dt * 0.5;
      const op = u < 0.12 ? u / 0.12 : u > 0.7 ? (1 - u) / 0.3 : 1; ls.material.opacity = op;
      stars.forEach((s, i) => { s.material.opacity = op * (0.7 + 0.3 * Math.sin(e.t * 9 + i)); s.scale.setScalar(0.22 + 0.14 * Math.sin(e.t * 6 + i * 2)); });
      if (Math.random() < 0.7) { stars[(Math.random() * n) | 0].getWorldPosition(_a); E(P, _a, rnd(-0.2, 0.2), rnd(-0.4, 0.1), rnd(-0.2, 0.2), pick(fx), rnd(0.04, 0.07) * k, 0.6, { grow: -0.4, so: 0.6 }); }
    });
    for (let i = 0; i < 30; i++) { bodyPoint(t, _a); E(P, _a, rnd(-0.3, 0.3), rnd(0.6, 2), rnd(-0.3, 0.3), pick(fx), rnd(0.05, 0.09) * k, rnd(0.8, 1.4), { drag: 0.8, grow: -0.3, so: 0.6 }); }
    body(t, fx, 2.0, true);
  };
  // ---------- 엡실론 처치 (v20 개편 — 총마다 외형 키트의 모양을 그대로 살림) ----------
  //  AWM = 하늘에서 내려꽂히는 별 창 + 초승달 문양 · M416 = 레일건 관통과 가속 고리 · AKM = 불의 칼날과 불꽃 왕관 · Groza = 사신의 낫이 베고 간 자리에 차원 틈
  //  AUG = 빛의 날개와 헤일로 · AMR = 터빈 반응로 폭주 · Kar98k = 내려꽂히는 의장도와 왕관 · DBS = 테슬라 두 갈래 번개와 Ω 문양
  const v3 = (gp) => new THREE.Vector3(gp.x, gp.y, gp.z);
  // 잠시 뒤에 실행
  function delayed(sec, fn) { add(null, sec, (e, u) => { if (u >= 1 && !e.done) { e.done = true; fn(); } }); }
  // 곧은 빛줄기: a → b 를 카메라를 향하는 띠로 (점점 가늘어지며 사라짐)
  function beam(a, b, color, w, dur, delay = 0) {
    const g = ribbonGeo(1), m = new THREE.Mesh(g, addMat(boltTex(), color)); m.userData.own = true; m.frustumCulled = false; m.renderOrder = 8; m.visible = false;
    const pts = [a.clone(), b.clone()];
    add(m, dur + delay, (e) => { const v = (e.t - delay) / dur; m.visible = v >= 0; if (v < 0) return; face(g, pts, w * (1 - v * 0.6)); m.material.opacity = v < 0.1 ? v / 0.1 : Math.max(0, 1 - (v - 0.1) / 0.9); });
  }
  // 카메라를 보는 판: upd(m, u, e) 에서 크기·투명도·돌림(rotateZ)·위치를 정한다
  function card(p, tex, color, dur, upd) {
    const m = new THREE.Mesh(vplane(), addMat(tex, color)); m.renderOrder = 8; m.position.copy(p);
    add(m, dur, (e, u) => { if (G.camera) m.quaternion.copy(G.camera.quaternion); upd(m, u, e); });
    return m;
  }
  // 바닥에 누워 도는 문양 (rot = 초당 회전, grow = 끝날 때까지 커지는 비율)
  function spinDecal(gp, tex, size, dur, color, rot, grow = 0) {
    const m = new THREE.Mesh(geo().plane, addMat(tex, color)); lay(m, gp, 0.05); m.renderOrder = 3; const q0 = m.quaternion.clone();
    add(m, dur, (e, u) => { m.quaternion.copy(q0); m.rotateY(e.t * rot); m.scale.setScalar(size * (1 + grow * u)); m.material.opacity = Math.min(1, u * 10) * (u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4); }); return m;
  }
  // 공중에 누운 고리: 높이 y0 → y1, 반지름 r0 → r1
  function halo3(p, color, y0, y1, r0, r1, dur, delay = 0) {
    const m = new THREE.Mesh(geo().plane, addMat(ringTex(), color)); m.renderOrder = 7; m.visible = false;
    add(m, dur + delay, (e) => { const v = (e.t - delay) / dur; m.visible = v >= 0; if (v < 0) return; m.position.set(p.x, p.y + lerp(y0, y1, v), p.z); m.scale.setScalar(lerp(r0, r1, v) * 2); m.material.opacity = v < 0.15 ? v / 0.15 : Math.max(0, 1 - (v - 0.15) / 0.85); });
  }
  // ----- 그림 -----
  // 네 갈래 별 섬광 (AWM 별 창날)
  const star4Tex = () => ctex('star4', 256, 256, (g) => {
    halo(g, 120, [[0, 'rgba(255,255,255,0.95)'], [0.12, 'rgba(255,255,255,0.5)'], [0.4, 'rgba(255,255,255,0.12)'], [1, 'rgba(255,255,255,0)']]);
    g.translate(128, 128); g.fillStyle = 'rgba(255,255,255,0.95)';
    for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -126); g.lineTo(7, 0); g.lineTo(-7, 0); g.closePath(); g.fill(); }
    g.rotate(Math.PI / 4); g.fillStyle = 'rgba(255,255,255,0.6)';
    for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -64); g.lineTo(4, 0); g.lineTo(-4, 0); g.closePath(); g.fill(); }
  });
  // 초승달 문양 (AWM 초승달): 겹고리 안의 초승달과 별 셋
  const moonTex = () => ctex('moon', 256, 256, (g) => {
    g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.arc(128, 128, 70, 0, TAU); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(152, 112, 62, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over';
    for (const [x, y, r] of [[176, 96, 10], [198, 150, 7], [150, 180, 6]]) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU - Math.PI / 2, rr = i % 2 ? r * 0.38 : r; i ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3; g.beginPath(); g.arc(128, 128, 118, 0, TAU); g.stroke(); g.lineWidth = 1.2; g.beginPath(); g.arc(128, 128, 106, 0, TAU); g.stroke();
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r1 = i % 6 ? 112 : 118; g.beginPath(); g.moveTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106); g.lineTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1); g.stroke(); }
  });
  // 낫이 지나간 궤적 (Groza 사신의 낫): 가운데가 두껍고 양 끝이 가는 초승달 호
  const slashTex = () => ctex('slash', 256, 256, (g) => {
    const gr = g.createRadialGradient(128, 128, 56, 128, 128, 124); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.3)'); gr.addColorStop(0.94, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(128, 128, 124, -2.6, 0.3); g.arc(100, 152, 108, 0.52, -2.84, true); g.closePath(); g.fill();
  });
  // 빛의 날개 한쪽 (AUG 날개): 밑동(왼쪽 아래)에서 부채꼴로 펼친 깃 일곱
  const wingTex = () => ctex('wing', 256, 256, (g) => {
    g.translate(22, 222);
    for (let i = 0; i < 7; i++) { const L = 232 - i * 22; g.save(); g.rotate(-0.12 - i * 0.2); const gr = g.createLinearGradient(0, 0, L, 0); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.5, -20, L, 0); g.quadraticCurveTo(L * 0.5, 14, 0, 0); g.fill(); g.restore(); }
  });
  // 터빈 (AMR 반응로): 휘어진 날개 열둘과 겹고리
  const turbineTex = () => ctex('turbine', 256, 256, (g) => {
    halo(g, 122, [[0, 'rgba(255,255,255,0.9)'], [0.16, 'rgba(255,255,255,0.35)'], [0.6, 'rgba(255,255,255,0.08)'], [1, 'rgba(255,255,255,0)']]);
    g.translate(128, 128); g.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 12; i++) { g.save(); g.rotate(i / 12 * TAU); g.beginPath(); g.moveTo(26, -4); g.quadraticCurveTo(70, -26, 108, -8); g.lineTo(110, 6); g.quadraticCurveTo(70, -8, 28, 8); g.closePath(); g.fill(); g.restore(); }
    g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 116, 0, TAU); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 24, 0, TAU); g.stroke();
  });
  // 왕관 (AKM 불꽃 왕관 · Kar98k 왕실 왕관)
  const crownTex = () => ctex('crown', 256, 256, (g) => {
    g.fillStyle = 'rgba(255,255,255,0.95)'; g.shadowColor = '#fff'; g.shadowBlur = 14;
    g.beginPath(); g.moveTo(40, 196); g.lineTo(28, 86); g.lineTo(82, 140); g.lineTo(128, 52); g.lineTo(174, 140); g.lineTo(228, 86); g.lineTo(216, 196); g.closePath(); g.fill();
    g.fillRect(40, 204, 176, 16);
    for (const [x, y, r] of [[28, 80, 9], [128, 44, 11], [228, 80, 9]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    g.shadowBlur = 0; g.globalCompositeOperation = 'destination-out'; for (const x of [84, 128, 172]) { g.beginPath(); g.arc(x, 174, 9, 0, TAU); g.fill(); } g.globalCompositeOperation = 'source-over';
  });
  // 의장도 (Kar98k): 아래를 향한 곧은 날 · 십자 가드 · 손잡이
  const sabreTex = () => ctex('sabre', 64, 256, (g) => {
    g.fillStyle = 'rgba(255,255,255,0.95)'; g.shadowColor = '#fff'; g.shadowBlur = 8;
    g.beginPath(); g.moveTo(32, 252); g.lineTo(42, 70); g.lineTo(32, 62); g.lineTo(22, 70); g.closePath(); g.fill();
    g.fillRect(6, 56, 52, 9); g.fillRect(27, 18, 10, 40); g.beginPath(); g.arc(32, 14, 8, 0, TAU); g.fill();
  });
  // Ω 문양 (DBS)
  const omegaTex = () => ctex('omega', 256, 256, (g) => {
    halo(g, 120, [[0, 'rgba(255,255,255,0.5)'], [0.5, 'rgba(255,255,255,0.12)'], [1, 'rgba(255,255,255,0)']]);
    g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 4; g.beginPath(); g.arc(128, 128, 116, 0, TAU); g.stroke();
    g.lineWidth = 20; g.shadowColor = '#fff'; g.shadowBlur = 12; g.beginPath(); g.arc(128, 116, 56, Math.PI * 0.72, Math.PI * 0.28); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.95)'; g.fillRect(54, 172, 54, 18); g.fillRect(148, 172, 54, 18);
  });

  // CELESTIAL JUDGMENT(AWM): 하늘에서 별 창이 내려꽂힘 → 네 갈래 별 섬광 → 바닥의 초승달 문양이 돌고, 별 열두 개가 둘레를 돌다 하늘로 오름
  KILL.celestial = function (t, fx, gp, cp, k) {
    const P = pool(), g0 = v3(gp), top = new THREE.Vector3(cp.x + rnd(-2, 2), cp.y + 28, cp.z + rnd(-2, 2));
    beam(top, g0, fx.c, 1.8, 0.75); beam(top, g0, 0xffffff, 0.45, 0.55);
    card(cp, star4Tex(), 0xfff4d8, 0.8, (m, u) => { m.scale.setScalar(8 * (0.2 + 0.8 * Math.sqrt(u))); m.rotateZ(u * 0.5); m.material.opacity = (1 - u) * (1 - u); });
    card(cp, star4Tex(), fx.c2, 1.2, (m, u) => { m.scale.setScalar(4 * (0.4 + 0.6 * u)); m.rotateZ(Math.PI / 4 - u * 0.9); m.material.opacity = 1 - u; });
    glow(cp, 0xfff4d8, 6.5, 0.5); glow(cp, 0xb58cff, 4, 0.8); light(cp, 0xf2dcff, 9, 1.0);
    ring(gp, fx.c, 5.2, 0.9); ring(gp, fx.c2, 3.2, 0.7, null, 0.15); ring(gp, 0xffffff, 6.6, 1.0, null, 0.32);
    spinDecal(gp, moonTex(), 4.6, 3.4, 0xfff0d0, 0.45, 0.12); decal(gp, starTex(), 5.6, 3.2, 0xfff0d0, 0x3a1466);
    const grp = new THREE.Group(), st = []; for (let i = 0; i < 12; i++) { const s = new THREE.Sprite(sprMat(i % 3 ? fx.c : 0xffffff)); s.renderOrder = 8; grp.add(s); st.push(s); }
    grp.position.copy(cp);
    add(grp, 1.8, (e, u) => {
      const R = 0.3 + Math.min(1, u * 1.6) * 2.6 * (1 - Math.max(0, u - 0.6) * 1.6), lift = u > 0.55 ? Math.pow((u - 0.55) / 0.45, 2) * 6 : 0, op = u < 0.12 ? u / 0.12 : u > 0.8 ? (1 - u) / 0.2 : 1;
      st.forEach((s, i) => { const a = i / 12 * TAU + u * 2.2; s.position.set(Math.cos(a) * R, Math.sin(u * Math.PI) * 0.4 + Math.sin(a * 3) * 0.1 + lift, Math.sin(a) * R); s.scale.setScalar(0.34 * (1 - u * 0.4)); s.material.opacity = op; });
    });
    for (let i = 0; i < 80; i++) { _v.set(rnd(-1, 1), rnd(-0.1, 1.2), rnd(-1, 1)).normalize().multiplyScalar(rnd(1, 4.5)); E(P, cp, _v.x, _v.y, _v.z, pick(fx), rnd(0.05, 0.1) * k, rnd(0.8, 1.6), { drag: 1.6, grow: -0.4, so: 0.6 }); }
    body(t, fx, 2.2, true);
  };
  // DIVINE OVERDRIVE(M416): 레일건 관통 — 쏜 쪽에서 몸을 꿰뚫고 뒤로 뻗는 두 줄 레일과 굵은 푸른 빛, 그 축을 따라 차례로 켜지는 가속 고리 → 푸른 돔 · 육각 조각이 뒤로 흩어짐
  KILL.divine = function (t, fx, gp, cp, k, by) {
    const P = pool(), dir = new THREE.Vector3(0, 0, 1);
    if (by && by.pos) { dir.set(cp.x - by.pos.x, 0, cp.z - by.pos.z); if (dir.lengthSq() < 0.01) dir.set(0, 0, 1); dir.normalize(); }
    const a = cp.clone().addScaledVector(dir, -3.5), b = cp.clone().addScaledVector(dir, 10);
    beam(a, b, fx.c, 1.0, 0.45);
    for (const s of [0.14, -0.14]) { const o = new THREE.Vector3(0, s, 0); beam(a.clone().add(o), b.clone().add(o), 0xffffff, 0.14, 0.6); }
    for (let i = 0; i < 5; i++) {
      const p = cp.clone().addScaledVector(dir, i * 1.8), m = new THREE.Mesh(vplane(), addMat(ringTex(), i % 2 ? 0xffffff : fx.c)), d0 = i * 0.06;
      m.position.copy(p); m.lookAt(p.clone().add(dir)); m.renderOrder = 7; m.visible = false;
      add(m, 0.5 + d0, (e) => { const v = (e.t - d0) / 0.5; m.visible = v >= 0; if (v < 0) return; m.scale.setScalar((1.2 + i * 0.3) * (0.3 + 0.7 * Math.sqrt(v)) * 2); m.material.opacity = Math.max(0, 1 - v); });
    }
    glow(cp, 0xdfeeff, 4.5, 0.35); light(cp, fx.c, 8, 0.8); dome(cp, fx.c, 3.4, 0.55);
    for (let i = 0; i < 3; i++) ring(gp, i === 1 ? 0xffffff : fx.c, 4.2 + i * 1.4, 0.7, null, i * 0.16);
    decal(gp, hexWTex(), 4.6, 2.8, fx.c, 0x0a1a40); pillar(gp, fx.c2, 0.4, 5.5, 0.7, stripeTex(), 2.2);
    for (let i = 0; i < 46; i++) { const sp = rnd(5, 14); E(P, cp, dir.x * sp + rnd(-1.6, 1.6), rnd(-0.5, 1.6), dir.z * sp + rnd(-1.6, 1.6), pick(fx), rnd(0.06, 0.11) * k, rnd(0.3, 0.6), { sq: 1, drag: 3, so: 0.6 }); }
    for (let i = 0; i < 26; i++) { const an = Math.random() * TAU; E(P, cp, Math.cos(an) * rnd(3, 6), rnd(-0.3, 1.2), Math.sin(an) * rnd(3, 6), pick(fx), rnd(0.05, 0.09) * k, rnd(0.3, 0.6), { sq: 1, drag: 4, so: 0.6 }); }
    body(t, fx, 1.8, true);
  };
  // INFERNAL SOVEREIGN(AKM): 군주의 처형 — 땅에서 불의 칼날이 솟고(굵은 붉은 기둥 + 흰 심) 둘레에 높낮이가 다른 불꽃 가시 일곱이 왕관처럼 차례로 솟음 · 머리 위에 떠오르는 불꽃 왕관 · 용암 금 · 불티
  KILL.infernal = function (t, fx, gp, cp, k) {
    const P = pool();
    pillar(gp, fx.c, 0.7, 6.5, 0.8); pillar(gp, 0xffe0b0, 0.22, 7.5, 0.55);
    for (let i = 0; i < 7; i++) { const an = i / 7 * TAU + 0.2, g2 = { x: gp.x + Math.cos(an) * 1.25, y: gp.y, z: gp.z + Math.sin(an) * 1.25, n: gp.n }; delayed(0.08 + i * 0.035, () => pillar(g2, i % 2 ? fx.c2 : fx.c, 0.2, i % 2 ? 2.2 : 3.4, 0.6)); }
    card(cp, crownTex(), fx.c2, 1.3, (m, u) => { m.position.y = cp.y + 0.9 + u * 0.9; m.scale.setScalar(1.5 + u * 0.5); m.material.opacity = u < 0.15 ? u / 0.15 : u > 0.6 ? (1 - u) / 0.4 : 1; });
    glow(cp, fx.c2, 4.6, 0.4); light(cp, fx.c, 8, 0.8); ring(gp, fx.c, 4.8, 0.7); ring(gp, fx.c2, 6.4, 0.9, null, 0.18);
    decal(gp, lavaTex(), 5.2, 3.0, 0xfff2c8, 0x7a1a06); decal(gp, fireTex(), 4, 2.4, 0xffd2a0, 0x6a0806);
    for (let i = 0; i < 26; i++) { const an = (i / 26) * TAU, r = rnd(0.4, 0.9); _a.set(gp.x + Math.cos(an) * r, gp.y + 0.1, gp.z + Math.sin(an) * r); E(P, _a, Math.cos(an) * 0.2, rnd(1.8, 3.6), Math.sin(an) * 0.2, Math.random() < 0.35 ? fx.c2 : fx.c, rnd(0.28, 0.42) * k, rnd(0.35, 0.6), { grow: 1.3, drag: 1.4, so: 0.5 }); }
    for (let i = 0; i < 46; i++) { _v.set(rnd(-1, 1), rnd(0.2, 1.4), rnd(-1, 1)).normalize().multiplyScalar(rnd(2, 6)); E(P, cp, _v.x, _v.y, _v.z, pick(fx), rnd(0.05, 0.09) * k, rnd(0.6, 1.1), { g: -5, drag: 1.2, so: 0.8 }); }
    body(t, fx, 2.2, true);
  };
  // VOID REAPER(Groza): 사신의 낫 — 흰 날과 보라 잔상이 몸을 크게 베고 지나간 뒤, 그 자리에 세로로 찢어진 틈이 열려 주변을 빨아들이고 닫힘
  KILL.voidr = function (t, fx, gp, cp, k) {
    const P = pool(), fade = (u) => (u < 0.15 ? u / 0.15 : Math.max(0, 1 - (u - 0.15) / 0.85));
    card(cp, slashTex(), 0xffffff, 0.34, (m, u) => { m.rotateZ(1.5 - (1 - Math.pow(1 - u, 3)) * 3.2); m.scale.setScalar(4.2); m.material.opacity = fade(u); });
    card(cp, slashTex(), fx.c, 0.55, (m, u) => { m.rotateZ(1.75 - (1 - Math.pow(1 - Math.min(1, u * 1.3), 3)) * 3.2); m.scale.setScalar(4.9); m.material.opacity = fade(u) * 0.8; });
    glow(cp, fx.c2, 3.2, 0.3); light(cp, fx.c, 7, 0.9); ring(gp, fx.c, 4.4, 0.6);
    for (let i = 0; i < 24; i++) { _v.set(rnd(-1, 1), rnd(-0.3, 0.6), rnd(-1, 1)).normalize().multiplyScalar(rnd(3, 8)); E(P, cp, _v.x, _v.y, _v.z, Math.random() < 0.3 ? 0xffffff : pick(fx), rnd(0.05, 0.09) * k, rnd(0.2, 0.4), { drag: 5, so: 0.6 }); }
    delayed(0.2, () => {
      const tear = new THREE.Mesh(vplane(), addMat(riftTex(), fx.c)); tear.renderOrder = 8; tear.position.copy(cp);
      add(tear, 1.0, (e, u) => { const o = u < 0.25 ? u / 0.25 : u > 0.7 ? (1 - u) / 0.3 : 1; if (G.camera) tear.quaternion.copy(G.camera.quaternion); tear.scale.set(0.7 + 0.7 * o, 3.2 * Math.min(1, u * 4), 1); tear.material.opacity = o; });
      const sp = new THREE.Mesh(geo().sph, domeMat(fx.c)); sp.position.copy(cp); sp.renderOrder = 6;
      add(sp, 0.7, (e, u) => { sp.scale.setScalar(2.2 * (1 - u) + 0.05); sp.material.uniforms.uA.value = 0.5 + u * 0.5; sp.material.uniforms.uT.value = e.t; });
      for (let i = 0; i < 70; i++) { _v.set(rnd(-1, 1), rnd(-0.6, 1), rnd(-1, 1)).normalize(); const R = rnd(1.4, 3.2); _a.copy(cp).addScaledVector(_v, R); E(P, _a, -_v.x * R * 1.8, -_v.y * R * 1.8, -_v.z * R * 1.8, pick(fx), rnd(0.06, 0.11) * k, 0.55, { sq: Math.random() < 0.4, so: 0.85 }); }
      spinDecal(gp, swirlTex(), 4.2, 2.4, 0xe6c8ff, -2.2, -0.25);
    });
    body(t, fx, 2.0, true);
  };
  // PHANTOM SERAPH(AUG): 승천 — 쓰러진 자리에 빛의 날개 한 쌍이 펼쳐져 잠시 퍼덕이고, 머리 위로 헤일로가 떠오르며 부드러운 빛 기둥 · 깃털 같은 흰 조각이 천천히 내려앉음
  KILL.seraph = function (t, fx, gp, cp, k) {
    const P = pool(), R = new THREE.Vector3();
    for (const s of [1, -1]) card(cp, wingTex(), s > 0 ? 0xffffff : fx.c2, 1.6, (m, u) => {
      const open = u < 0.25 ? 1 - Math.pow(1 - u / 0.25, 3) : 1, S = 3.4 * (0.35 + 0.65 * open);
      R.set(1, 0, 0).applyQuaternion(m.quaternion);
      m.position.copy(cp).addScaledVector(R, s * 0.414 * S); m.position.y += 0.367 * S + 0.1 + u * 0.5;
      m.rotateZ(s * ((1 - open) * 0.7 - 0.12 * Math.sin(u * 16) * (1 - u)));
      m.scale.set(s * S, S, 1); m.material.opacity = (u < 0.1 ? u / 0.1 : u > 0.6 ? (1 - u) / 0.4 : 1) * 0.9;
    });
    halo3(cp, fx.c, 0.75, 2.1, 0.22, 0.6, 1.5, 0.1); halo3(cp, 0xffffff, 0.75, 1.7, 0.12, 0.4, 1.2, 0.25);
    pillar(gp, 0xffffff, 0.55, 7, 1.1); glow(cp, 0xffffff, 4.4, 0.4); light(cp, fx.c, 6, 0.8); ring(gp, fx.c, 4, 0.8); ring(gp, 0xffffff, 5.4, 1.0, null, 0.2);
    decal(gp, iceTex(), 4.2, 2.6, 0xffffff, 0x2a6a70);
    for (let i = 0; i < 50; i++) { _v.set(rnd(-1, 1), rnd(-0.1, 1.2), rnd(-1, 1)).normalize().multiplyScalar(rnd(1.5, 5)); E(P, cp, _v.x, _v.y, _v.z, Math.random() < 0.3 ? 0xffffff : pick(fx), rnd(0.06, 0.12) * k, rnd(0.6, 1.2), { sq: 1, g: -4, drag: 1.2, grow: -0.5, so: 0.85 }); }
    add(null, 1.3, (e) => { if (Math.random() < 0.55) { _a.set(cp.x + rnd(-1.6, 1.6), cp.y + rnd(1.2, 2.8), cp.z + rnd(-1.6, 1.6)); E(P, _a, rnd(-0.3, 0.3), rnd(-0.2, 0.1), rnd(-0.3, 0.3), 0xffffff, rnd(0.07, 0.11) * k, rnd(1.0, 1.6), { sq: 1, g: -0.7, drag: 2.5, grow: -0.3, so: 0.6 }); } });
    body(t, fx, 1.8, true);
  };
  // APOCALYPSE ENGINE(AMR): 반응로 폭주 — 바닥에서 터빈 문양 두 겹이 서로 반대로 빠르게 돌고, 주황 돔과 충격 고리가 세 번 퍼짐 · 굵은 빛 기둥 · 불덩이가 솟아오름 · 사방 불꽃
  KILL.apocalypse = function (t, fx, gp, cp, k) {
    const P = pool();
    spinDecal(gp, turbineTex(), 6.4, 2.6, fx.c, 5, 0.25); spinDecal(gp, turbineTex(), 3.4, 2.0, 0xffe2a0, -9);
    glow(cp, 0xffe2a0, 7.5, 0.45); light(cp, fx.c, 10, 1.0); dome(cp, fx.c, 5.4, 0.8); dome(cp, fx.c2, 2.4, 0.5);
    ring(gp, fx.c, 6.5, 0.9); ring(gp, fx.c2, 8.5, 1.0, null, 0.16); ring(gp, 0xffffff, 10.5, 1.1, null, 0.32);
    decal(gp, lavaTex(), 5.4, 3.0, 0xfff2c8, 0x7a2a06); pillar(gp, fx.c, 0.95, 8, 0.9); pillar(gp, 0xffe2a0, 0.36, 9.5, 0.6);
    const fb = new THREE.Sprite(sprMat(fx.c)); fb.renderOrder = 7;
    add(fb, 1.3, (e, u) => { fb.position.set(cp.x, cp.y + 0.4 + u * 4.2, cp.z); fb.scale.setScalar(2.4 + u * 4.2); fb.material.opacity = u < 0.1 ? u / 0.1 : (1 - u) * 0.85; });
    delayed(0.22, () => { dome(cp, 0xffe2a0, 3.6, 0.5); glow(cp, fx.c2, 5, 0.35); });
    for (let i = 0; i < 90; i++) { _v.set(rnd(-1, 1), rnd(-0.1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(4, 12)); E(P, cp, _v.x, _v.y, _v.z, pick(fx), rnd(0.07, 0.14) * k, rnd(0.4, 0.9), { g: -4, drag: 1.8, so: 0.75 }); }
    body(t, fx, 2.4, true);
  };
  // ETERNAL DYNASTY(Kar98k): 왕의 선고 — 금빛 의장도가 하늘에서 내려와 꽂히는 순간 금 고리와 별 섬광이 퍼지고, 머리 위로 왕관이 떠오르며 금빛 아라베스크가 돎 · 금가루
  KILL.dynasty = function (t, fx, gp, cp, k) {
    const P = pool();
    card(cp, sabreTex(), 0xfff0c8, 0.95, (m, u) => { const d = u < 0.28 ? 1 - Math.pow(u / 0.28, 2) : 0; m.position.set(cp.x, gp.y + 1.9 + d * 9, cp.z); m.scale.set(0.95, 3.8, 1); m.material.opacity = u < 0.08 ? u / 0.08 : u > 0.55 ? (1 - u) / 0.45 : 1; });
    light(cp, fx.c, 7, 0.9);
    delayed(0.26, () => {
      glow(cp, 0xfff0c8, 4.6, 0.4); ring(gp, fx.c, 4.6, 0.8); ring(gp, 0xffffff, 6, 0.9, null, 0.14); decal(gp, starTex(), 4, 2.6, 0xffe2a0, 0x2a1a06);
      card(cp, star4Tex(), fx.c, 0.8, (m, u) => { m.scale.setScalar(5.5 * (0.3 + 0.7 * Math.sqrt(u))); m.rotateZ(Math.PI / 4); m.material.opacity = (1 - u) * (1 - u); });
      card(cp, crownTex(), 0xfff0c8, 1.4, (m, u) => { m.position.y = cp.y + 0.8 + u * 1.0; m.scale.setScalar(1.3 + u * 0.4); m.material.opacity = u < 0.15 ? u / 0.15 : u > 0.6 ? (1 - u) / 0.4 : 1; });
      card(cp, filigreeTex(), fx.c, 1.5, (m, u) => { m.position.y = cp.y + 0.3 + u * 0.5; m.rotateZ(u * 1.4); m.scale.setScalar(2.0 + u * 1.0); m.material.opacity = (u < 0.2 ? u / 0.2 : u > 0.6 ? (1 - u) / 0.4 : 1) * 0.8; });
      for (let i = 0; i < 36; i++) { const an = Math.random() * TAU; E(P, cp, Math.cos(an) * rnd(1.5, 4.5), rnd(0.5, 3), Math.sin(an) * rnd(1.5, 4.5), pick(fx), rnd(0.05, 0.09) * k, rnd(0.7, 1.3), { g: -3, drag: 1.2, so: 0.7 }); }
    });
    for (let i = 0; i < 40; i++) { bodyPoint(t, _a); E(P, _a, rnd(-0.4, 0.4), rnd(0.4, 1.6), rnd(-0.4, 0.4), pick(fx), rnd(0.04, 0.08) * k, rnd(0.8, 1.4), { drag: 1, grow: -0.4, so: 0.6 }); }
    body(t, fx, 2.0, true);
  };
  // OMEGA BREAKER(DBS): 테슬라 두 갈래 — 양옆 하늘에서 번개 두 줄이 동시에 내리꽂히고, 바닥과 머리 위의 Ω 문양에서 전기 호가 계속 튐 · 빠른 마젠타 충격 고리 · 스파크
  KILL.omega = function (t, fx, gp, cp, k) {
    const P = pool(), side = new THREE.Vector3(rnd(-1, 1), 0, rnd(-1, 1)).normalize();
    for (const s of [1, -1]) bolt(new THREE.Vector3(cp.x + side.x * s * 2.4, cp.y + 17, cp.z + side.z * s * 2.4), cp, fx, 0.5);
    spinDecal(gp, omegaTex(), 4.6, 2.2, fx.c, 0.6, 0.1);
    card(cp, omegaTex(), 0xffffff, 0.9, (m, u) => { m.position.y = cp.y + 0.9 + u * 0.5; m.scale.setScalar(1.5 + u * 0.5); m.material.opacity = (u > 0.7 ? (1 - u) / 0.3 : 1) * (Math.random() < 0.25 ? 0.35 : 1); });
    glow(cp, 0xffd8f6, 4.6, 0.25); light(cp, fx.c, 8, 0.5); dome(cp, fx.c, 3, 0.35); ring(gp, fx.c, 5.4, 0.45); ring(gp, 0xffffff, 3.4, 0.35, null, 0.06); ring(gp, fx.c, 7.2, 0.55, sqRingTex(), 0.14);
    add(null, 0.55, () => { if (Math.random() < 0.6) { _a.copy(cp).add(_v.set(rnd(-1, 1), rnd(-0.5, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(0.7, 1.6))); _b.copy(cp).add(_v.set(rnd(-0.3, 0.3), rnd(-0.3, 0.6), rnd(-0.3, 0.3))); arc(_b, _a, Math.random() < 0.5 ? fx.c : 0xffffff, 0.08, rnd(0.12, 0.26)); } });
    for (let i = 0; i < 70; i++) { _v.set(rnd(-1, 1), rnd(-0.4, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(5, 11)); E(P, cp, _v.x, _v.y, _v.z, Math.random() < 0.25 ? 0xffffff : pick(fx), rnd(0.05, 0.09) * k, rnd(0.2, 0.45), { drag: 6, so: 0.5 }); }
    decal(gp, boltMarkTex(), 3.8, 2.2, 0xffffff, 0x6a0a5a);
    body(t, fx, 1.6, true);
  };
  // ---------- EXCLUSIVE 처치 (v20 크리스마스) ----------
  // 다섯 갈래 별 · 눈꽃 결정 · 리본 맨 선물 상자
  const star5Tex = () => ctex('star5', 256, 256, (g) => {
    halo(g, 124, [[0, 'rgba(255,255,255,0.7)'], [0.3, 'rgba(255,255,255,0.18)'], [1, 'rgba(255,255,255,0)']]);
    g.translate(128, 128); g.fillStyle = 'rgba(255,255,255,0.97)'; g.shadowColor = '#fff'; g.shadowBlur = 16; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 36 : 92; i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill();
  });
  const flakeTex = () => ctex('flake', 256, 256, (g) => {
    halo(g, 120, [[0, 'rgba(255,255,255,0.5)'], [0.4, 'rgba(255,255,255,0.1)'], [1, 'rgba(255,255,255,0)']]);
    g.translate(128, 128); g.strokeStyle = 'rgba(255,255,255,0.97)'; g.lineCap = 'round'; g.shadowColor = '#fff'; g.shadowBlur = 8;
    for (let i = 0; i < 6; i++) { g.save(); g.rotate(i / 6 * TAU); g.lineWidth = 9; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -112); g.stroke(); g.lineWidth = 6;
      for (const [y, L] of [[-44, 30], [-74, 24], [-98, 14]]) { g.beginPath(); g.moveTo(0, y); g.lineTo(-L, y - L * 0.8); g.moveTo(0, y); g.lineTo(L, y - L * 0.8); g.stroke(); } g.restore(); }
    g.lineWidth = 5; g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * TAU; g.lineTo(Math.cos(a) * 22, Math.sin(a) * 22); } g.stroke();
  });
  const giftTex = () => ctex('gift', 256, 256, (g) => {
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(40, 96, 176, 140); g.fillRect(28, 72, 200, 34);
    g.globalCompositeOperation = 'destination-out'; g.fillRect(116, 72, 24, 164); g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(116, 72, 24, 164);
    g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 14; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(128 + s * 36, 52, 34, 20, s * 0.5, 0, TAU); g.stroke(); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 62, 13, 0, TAU); g.fill();
  });
  // NORTH STAR(M416): 하늘에서 큰 금빛 별이 빛줄기를 끌며 내려와 꽂힘 → 별 섬광 · 금·청록 고리 · 바닥 별자리 · 사방에서 별똥별이 쏟아지고 오로라 가루가 떠오름
  KILL.xstar = function (t, fx, gp, cp, k) {
    const P = pool(), g0 = v3(gp), top = new THREE.Vector3(cp.x, cp.y + 18, cp.z);
    beam(top, g0, fx.c, 1.2, 0.6); beam(top, g0, 0xffffff, 0.3, 0.45);
    card(cp, star5Tex(), 0xffe6a0, 1.7, (m, u) => { const d = u < 0.22 ? 1 - Math.pow(u / 0.22, 2) : 0; m.position.set(cp.x, cp.y + 0.9 + d * 14, cp.z); m.rotateZ(u * 2.4); m.scale.setScalar(u < 0.22 ? 1.6 : 1.6 + (u - 0.22) * 1.2); m.material.opacity = u < 0.06 ? u / 0.06 : u > 0.65 ? (1 - u) / 0.35 : 1; });
    delayed(0.36, () => {
      card(cp, star4Tex(), 0xfff4d8, 0.7, (m, u) => { m.scale.setScalar(7 * (0.2 + 0.8 * Math.sqrt(u))); m.material.opacity = (1 - u) * (1 - u); });
      glow(cp, 0xfff2c4, 5.5, 0.45); light(cp, fx.c, 9, 1.0); ring(gp, fx.c, 5, 0.9); ring(gp, fx.c2, 3.4, 0.7, null, 0.12); ring(gp, 0xffffff, 6.6, 1.0, null, 0.28);
      decal(gp, starTex(), 5.4, 3.0, 0xfff0d0, 0x0a1430);
      for (let i = 0; i < 60; i++) { _v.set(rnd(-1, 1), rnd(0, 1.2), rnd(-1, 1)).normalize().multiplyScalar(rnd(1.5, 5)); E(P, cp, _v.x, _v.y, _v.z, pick(fx), rnd(0.05, 0.1) * k, rnd(0.8, 1.5), { drag: 1.4, grow: -0.4, so: 0.6 }); }
    });
    for (let i = 0; i < 6; i++) { const an = rnd(0, TAU), a = new THREE.Vector3(cp.x + Math.cos(an) * rnd(8, 14), cp.y + rnd(10, 16), cp.z + Math.sin(an) * rnd(8, 14)), b = new THREE.Vector3(cp.x + Math.cos(an) * rnd(0.6, 2), cp.y + rnd(-0.6, 0.8), cp.z + Math.sin(an) * rnd(0.6, 2)); beam(a, b, i % 2 ? 0xffffff : fx.c, 0.22, 0.4, 0.45 + i * 0.12); }
    add(null, 1.8, (e) => { if (Math.random() < 0.5) { _a.set(cp.x + rnd(-1.4, 1.4), gp.y + 0.1, cp.z + rnd(-1.4, 1.4)); E(P, _a, rnd(-0.2, 0.2), rnd(0.8, 1.6), rnd(-0.2, 0.2), Math.random() < 0.5 ? fx.c2 : 0x6fffb0, rnd(0.05, 0.09) * k, rnd(1.0, 1.6), { drag: 0.6, grow: -0.3, so: 0.6 }); } });
    body(t, fx, 2.2, true);
  };
  // WINTER WONDER(AWM): 바닥에 거대한 눈꽃 문양이 돌며 퍼지고 · 둘레에 얼음 가시가 차례로 솟음 · 가슴에서 눈꽃이 커지며 반짝 · 1초 넘게 몸 둘레를 휘도는 눈보라
  KILL.xsnow = function (t, fx, gp, cp, k) {
    const P = pool();
    spinDecal(gp, flakeTex(), 5.4, 3.0, 0xcff4ff, 0.7, 0.18); decal(gp, iceTex(), 4.6, 2.8, 0xffffff, 0x1a3a52);
    card(cp, flakeTex(), 0xffffff, 1.2, (m, u) => { m.rotateZ(u * 1.6); m.scale.setScalar(0.6 + 2.6 * Math.sqrt(u)); m.material.opacity = u < 0.1 ? u / 0.1 : (1 - u) * 0.95; });
    glow(cp, 0xeafcff, 4.8, 0.4); light(cp, fx.c, 8, 1.0); dome(cp, fx.c, 3.2, 0.6); ring(gp, fx.c, 5, 0.8); ring(gp, 0xffffff, 6.4, 1.0, null, 0.2);
    for (let i = 0; i < 9; i++) { const an = i / 9 * TAU, r = 1.2 + (i % 2) * 0.5, g2 = { x: gp.x + Math.cos(an) * r, y: gp.y, z: gp.z + Math.sin(an) * r, n: gp.n }; delayed(0.05 + i * 0.04, () => pillar(g2, i % 3 ? 0xcff4ff : 0xffffff, 0.16, i % 2 ? 1.6 : 2.6, 0.9)); }
    add(null, 1.5, (e, u) => { for (let j = 0; j < 3; j++) { const an = e.t * 5 + j * 2.1 + rnd(-0.3, 0.3), R = 1.0 + u * 1.6; _a.set(cp.x + Math.cos(an) * R, cp.y + rnd(-0.9, 1.0), cp.z + Math.sin(an) * R); E(P, _a, -Math.sin(an) * 3.2, rnd(-0.3, 0.3), Math.cos(an) * 3.2, Math.random() < 0.7 ? 0xffffff : pick(fx), rnd(0.04, 0.08) * k, rnd(0.4, 0.8), { sq: Math.random() < 0.4, drag: 0.8, so: 0.7 }); } });
    for (let i = 0; i < 50; i++) { _v.set(rnd(-1, 1), rnd(-0.2, 1.1), rnd(-1, 1)).normalize().multiplyScalar(rnd(2, 6)); E(P, cp, _v.x, _v.y, _v.z, Math.random() < 0.4 ? 0xffffff : pick(fx), rnd(0.05, 0.1) * k, rnd(0.6, 1.2), { sq: 1, g: -3, drag: 1.4, so: 0.75 }); }
    body(t, fx, 2.0, true);
  };
  // CANDY STRIKER(AKM): 거대한 선물 상자가 튀어 올라 흔들리다 터짐 → 빨강·흰 사탕 빛기둥 · 금 고리 · 리본 고리 둘 · 빨강·금·초록 색종이가 쏟아져 천천히 내려앉음
  KILL.xgift = function (t, fx, gp, cp, k) {
    const P = pool();
    card(cp, giftTex(), fx.c, 0.42, (m, u) => { const s = u < 0.5 ? 2.2 * (1 - Math.pow(1 - u / 0.5, 3)) : 2.2 + (u - 0.5) * 2; m.position.y = cp.y + 0.3 + u * 0.3; m.rotateZ(Math.sin(u * 30) * 0.15 * (1 - u)); m.scale.setScalar(s); m.material.opacity = u > 0.8 ? (1 - u) / 0.2 : 1; });
    delayed(0.36, () => {
      glow(cp, 0xffffff, 5.4, 0.35); light(cp, 0xffb070, 9, 0.9); dome(cp, fx.c2, 3, 0.45);
      pillar(gp, fx.c, 0.55, 6.5, 0.9, stripeTex(), 3); pillar(gp, 0xffffff, 0.2, 7.5, 0.6);
      ring(gp, fx.c2, 5.2, 0.8); ring(gp, fx.c, 3.6, 0.7, null, 0.1); ring(gp, 0x3aff7a, 6.8, 1.0, null, 0.24);
      for (const s of [1, -1]) halo3(cp, s > 0 ? fx.c : fx.c2, 0.4, 1.8, 0.3, 0.9, 1.1, s > 0 ? 0 : 0.15);
      decal(gp, starTex(), 4.6, 2.8, 0xffe2a0, 0x5a0a10);
      for (let i = 0; i < 110; i++) { _v.set(rnd(-1, 1), rnd(0.3, 1.6), rnd(-1, 1)).normalize().multiplyScalar(rnd(2.5, 7)); E(P, cp, _v.x, _v.y, _v.z, pick(fx), rnd(0.06, 0.12) * k, rnd(1.2, 2.2), { sq: 1, g: -2.2, drag: 1.6, so: 0.8 }); }
    });
    add(null, 2.2, (e, u) => { if (u > 0.2 && Math.random() < 0.6) { _a.set(cp.x + rnd(-2, 2), cp.y + rnd(1.5, 3), cp.z + rnd(-2, 2)); E(P, _a, rnd(-0.3, 0.3), rnd(-0.4, -0.1), rnd(-0.3, 0.3), pick(fx), rnd(0.06, 0.1) * k, rnd(1.0, 1.6), { sq: 1, drag: 1.5, so: 0.7 }); } });
    body(t, fx, 2.0, true);
  };
  // ---------- v21 판처파우스트 처치 (폭발 모양은 06_boom.js — 여기는 쓰러진 몸에 남는 효과) ----------
  // 빛나는 방사능 표지 · 강착 원반(안으로 감겨 드는 띠) · 'HO HO HO!' 글자
  const trefoilTex = () => ctex('trefoil', 256, 256, (g) => {
    halo(g, 124, [[0, 'rgba(255,255,255,0.35)'], [0.6, 'rgba(255,255,255,0.1)'], [1, 'rgba(255,255,255,0)']]);
    g.translate(128, 128); g.fillStyle = 'rgba(255,255,255,0.95)'; g.shadowColor = '#fff'; g.shadowBlur = 12;
    g.beginPath(); g.arc(0, 0, 16, 0, TAU); g.fill();
    for (let i = 0; i < 3; i++) { const ac = Math.PI / 2 + i * TAU / 3; g.beginPath(); g.arc(0, 0, 100, ac - Math.PI / 6, ac + Math.PI / 6); g.arc(0, 0, 28, ac + Math.PI / 6, ac - Math.PI / 6, true); g.closePath(); g.fill(); }
    g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(0, 0, 116, 0, TAU); g.stroke();
  });
  const diskTex = () => ctex('adisk', 256, 256, (g) => {
    halo(g, 128, [[0, 'rgba(0,0,0,0)'], [0.28, 'rgba(0,0,0,0)'], [0.34, 'rgba(255,255,255,1)'], [0.5, 'rgba(255,255,255,0.55)'], [0.85, 'rgba(255,255,255,0.12)'], [1, 'rgba(255,255,255,0)']]);
    g.translate(128, 128); g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineCap = 'round';
    for (let q = 0; q < 6; q++) { g.lineWidth = 3 - q * 0.3; g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40, a = q * TAU / 6 + t * 3.2, r = 118 - t * 78; i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); }
  });
  const hohoTex = () => ctex('hoho', 512, 160, (g, W, H) => {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 96px "Saira Condensed","Arial Narrow",Arial,sans-serif';
    g.lineWidth = 14; g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,255,255,0.95)'; g.strokeText('HO HO HO!', W / 2, H / 2); g.fillStyle = '#ff2a3a'; g.fillText('HO HO HO!', W / 2, H / 2);
    g.fillStyle = '#ffd65a'; for (const [x, y] of [[30, 30], [480, 40], [40, 130], [470, 120]]) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6 : 15; i ? g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill(); }
  });
  // 핵폭탄: 방사능 소멸 — 하얀·초록 섬광 · 바닥에 빛나는 방사능 표지가 돌고 · 초록 빛 기둥 · 몸이 초록 재로 흩어져 떠오름(일부는 검게 식은 재)
  KILL.nuke = function (t, fx, gp, cp, k) {
    const P = pool();
    glow(cp, 0xeaffd0, 4.4, 0.4); glow(cp, fx.c, 3, 0.8); light(cp, fx.c, 8, 1.0);
    ring(gp, fx.c, 4.4, 0.7); ring(gp, 0xfff27a, 3, 0.55, null, 0.1);
    spinDecal(gp, trefoilTex(), 3.6, 3.2, fx.c, 0.6, 0.12);
    pillar(gp, fx.c, 0.42, 4.5, 0.9, stripeTex(), 1.6);
    for (let i = 0; i < 70; i++) { bodyPoint(t, _a); E(P, _a, rnd(-0.3, 0.3), rnd(0.4, 1.8), rnd(-0.3, 0.3), Math.random() < 0.65 ? fx.c : Math.random() < 0.5 ? fx.c2 : 0x2a3020, rnd(0.05, 0.1) * k, rnd(1.0, 2.0), { sq: Math.random() < 0.6, drag: 1, g: 0.3, so: 0.85 }); }
    body(t, fx, 2.6, true);
  };
  // EVENT HORIZON: 몸 둘레에 기울어진 강착 원반이 빠르게 돌며 조여 들고 · 가운데 검은 구가 빛을 삼켰다가 · 무너지는 순간 위아래로 제트와 섬광 · 바닥에 소용돌이
  KILL.horizon = function (t, fx, gp, cp, k) {
    const P = pool();
    const core = new THREE.Sprite(sprMat(0x000000)); core.material.blending = THREE.NormalBlending; core.position.copy(cp); core.renderOrder = 9;   // 검은 원 (빛 번짐 그림을 덮어 그리기로 — 같은 셰이더)
    add(core, 0.75, (e, u) => { const s = u < 0.3 ? u / 0.3 : u < 0.78 ? 1 : 1 - (u - 0.78) / 0.22; core.scale.setScalar(1.5 * s + 0.01); core.material.opacity = Math.min(1, s * 1.6); });
    const grp = new THREE.Group(), disk = new THREE.Mesh(geo().plane, addMat(diskTex(), fx.c)); disk.renderOrder = 8; grp.add(disk); grp.position.copy(cp); grp.rotation.set(0.5, 0, 0.3);
    add(grp, 0.85, (e, u) => { disk.rotation.y = -e.t * 7; const s = u < 0.2 ? u / 0.2 : 1 - Math.max(0, u - 0.55) / 0.45; disk.scale.setScalar(Math.max(0.01, 2.8 * s * (1 - u * 0.35))); disk.material.opacity = Math.min(1, s * 1.4); });
    add(null, 0.6, () => { for (let j = 0; j < 3; j++) { const a = Math.random() * TAU, R = rnd(1.6, 2.6); _a.set(cp.x + Math.cos(a) * R, cp.y + rnd(-0.4, 0.4), cp.z + Math.sin(a) * R); E(P, _a, (-Math.cos(a) * 2.2 - Math.sin(a) * 1.2) * R, rnd(-0.3, 0.3), (-Math.sin(a) * 2.2 + Math.cos(a) * 1.2) * R, pick(fx), rnd(0.04, 0.07) * k, 0.4, { so: 0.6 }); } });
    delayed(0.62, () => {
      glow(cp, 0xf0e6ff, 5, 0.35); light(cp, fx.c2, 9, 0.8); ring(gp, fx.c2, 5.2, 0.7); ring(gp, fx.c, 3.4, 0.55, null, 0.08);
      beam(cp, new THREE.Vector3(cp.x, cp.y + 12, cp.z), 0xffffff, 0.5, 0.6); beam(cp, new THREE.Vector3(cp.x, cp.y + 10, cp.z), fx.c2, 1.4, 0.7); beam(cp, new THREE.Vector3(cp.x, gp.y - 0.2, cp.z), 0xffffff, 0.5, 0.4);
      spinDecal(gp, swirlTex(), 4.4, 2.6, 0xd8c0ff, -2.4, -0.2);
      for (let i = 0; i < 50; i++) { _v.set(rnd(-1, 1), rnd(-0.3, 0.3), rnd(-1, 1)).normalize().multiplyScalar(rnd(3, 7)); E(P, cp, _v.x, _v.y, _v.z, pick(fx), rnd(0.05, 0.09) * k, rnd(0.3, 0.6), { drag: 3, so: 0.6 }); }
    });
    body(t, fx, 1.8, true);
  };
  // SANTA'S DELIVERY: 선물 배달 완료 — 금빛 별 섬광 · 바닥에 화환이 돌고 · 'HO HO HO!' 글자가 떠오름 · 빨강·초록·금 색종이와 눈송이
  KILL.xsanta = function (t, fx, gp, cp, k) {
    const P = pool();
    card(cp, star5Tex(), 0xffe6a0, 0.7, (m, u) => { m.scale.setScalar(3.6 * (0.3 + 0.7 * Math.sqrt(u))); m.rotateZ(u * 1.2); m.material.opacity = (1 - u) * (1 - u); });
    card(cp, hohoTex(), 0xffffff, 1.7, (m, u) => { const p = Math.min(1, u * 6); m.position.y = cp.y + 1.1 + u * 1.3; m.scale.set(2.6 * (0.5 + 0.5 * p), 0.81 * (0.5 + 0.5 * p), 1); m.rotateZ(Math.sin(u * 18) * 0.06 * (1 - u)); m.material.opacity = u < 0.08 ? u / 0.08 : u > 0.65 ? (1 - u) / 0.35 : 1; });
    glow(cp, 0xfff0d0, 4.2, 0.4); light(cp, 0xffb070, 8, 0.9); ring(gp, fx.c, 4.4, 0.7); ring(gp, 0x3aff7a, 5.8, 0.9, null, 0.15); ring(gp, fx.c2, 7, 1.0, null, 0.3);
    if (typeof GunDeco !== 'undefined' && GunDeco.wreathTex) spinDecal(gp, GunDeco.wreathTex(), 4.2, 3.0, 0xffffff, 0.5, 0.1);
    for (let i = 0; i < 90; i++) { _v.set(rnd(-1, 1), rnd(0.4, 1.6), rnd(-1, 1)).normalize().multiplyScalar(rnd(2.5, 6.5)); E(P, cp, _v.x, _v.y, _v.z, pick(fx), rnd(0.06, 0.11) * k, rnd(1.2, 2.2), { sq: 1, g: -2.2, drag: 1.6, so: 0.85 }); }
    add(null, 1.6, () => { if (Math.random() < 0.6) { _a.set(cp.x + rnd(-1.8, 1.8), cp.y + rnd(1.4, 2.8), cp.z + rnd(-1.8, 1.8)); E(P, _a, rnd(-0.2, 0.2), rnd(-0.5, -0.2), rnd(-0.2, 0.2), 0xffffff, rnd(0.05, 0.08) * k, rnd(1.0, 1.6), { drag: 1.2, so: 0.7 }); } });
    body(t, fx, 2.0, true);
  };
  // 카메라를 보게 세우는 판 (앞면 +z, 같은 지오메트리를 돌려 씀)
  let VP = null; const vplane = () => VP || (VP = new THREE.PlaneGeometry(1, 1));
  // 엡실론 처치 자국·판: 찢어진 틈 · 금빛 아라베스크
  const riftTex = () => ctex('rift', 128, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(64, 0); for (let y = 0; y <= 256; y += 16) g.lineTo(64 + (Math.random() - 0.5) * 18 + Math.sin(y / 256 * Math.PI) * 26, y); for (let y = 256; y >= 0; y -= 16) g.lineTo(64 + (Math.random() - 0.5) * 18 - Math.sin(y / 256 * Math.PI) * 26, y); g.closePath(); g.fill();
  });
  const filigreeTex = () => ctex('filig', 256, 256, (g) => {
    g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineCap = 'round';
    for (let i = 0; i < 8; i++) { const a0 = i / 8 * TAU, pts = []; for (let k2 = 0; k2 <= 40; k2++) { const t = k2 / 40, a = a0 + t * 2.4, r = 20 + t * 90; pts.push([128 + Math.cos(a) * r, 128 + Math.sin(a) * r]); } g.lineWidth = 3; g.beginPath(); pts.forEach(([x, y], k2) => (k2 ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); const [ex, ey] = pts[40]; g.beginPath(); g.arc(ex, ey, 5, 0, TAU); g.stroke(); }
    g.lineWidth = 2; g.beginPath(); g.arc(128, 128, 18, 0, TAU); g.stroke(); g.beginPath(); g.arc(128, 128, 112, 0, TAU); g.stroke();
  });
  // ZERO 바닥 자국: 흰 육각 격자(색은 바닥 자국 색으로) · FRONTIER: 별자리(점과 선) + 금빛 원
  const hexWTex = () => ctex('hexw', 256, 256, (g) => {
    halo(g, 90, [[0, 'rgba(255,255,255,0.85)'], [0.35, 'rgba(255,255,255,0.3)'], [1, 'rgba(255,255,255,0)']]);
    const R = 15, w = Math.sqrt(3) * R;
    for (let j = -1; j < 12; j++) for (let i = -1; i < 11; i++) {
      const x = i * w + (j % 2 ? w / 2 : 0), y = j * R * 1.5, d = Math.hypot(x - 128, y - 128) / 128; if (d > 0.95) continue;
      g.strokeStyle = `rgba(255,255,255,${(1 - d) * 0.95})`; g.lineWidth = 2.2;
      g.beginPath(); for (let k2 = 0; k2 < 6; k2++) { const a = -Math.PI / 2 + k2 * TAU / 6, px = x + Math.cos(a) * R * 0.92, py = y + Math.sin(a) * R * 0.92; k2 ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); g.stroke();
    }
  });
  const starTex = () => ctex('stars', 256, 256, (g) => {
    halo(g, 100, [[0, 'rgba(255,240,200,0.7)'], [0.4, 'rgba(255,220,150,0.2)'], [1, 'rgba(255,220,150,0)']]);
    g.strokeStyle = 'rgba(255,230,170,0.8)'; g.lineWidth = 2; g.beginPath(); g.arc(128, 128, 104, 0, TAU); g.stroke(); g.lineWidth = 1; g.beginPath(); g.arc(128, 128, 92, 0, TAU); g.stroke();
    const P2 = []; for (let i = 0; i < 9; i++) { const a = i * 0.8 + Math.random() * 0.4, r = 20 + Math.random() * 70; P2.push([128 + Math.cos(a) * r, 128 + Math.sin(a) * r]); }
    g.strokeStyle = 'rgba(255,240,210,0.75)'; g.lineWidth = 1.6; g.beginPath(); P2.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    for (const [x, y] of P2) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 3.2, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x + 9, y); g.moveTo(x, y - 9); g.lineTo(x, y + 9); g.stroke(); }
  });
  // 테스터 바닥 자국: 무지개 육각 격자 + 가운데 하얀 빛
  const hexTex = () => ctex('hex', 256, 256, (g) => {
    halo(g, 90, [[0, 'rgba(255,255,255,0.85)'], [0.35, 'rgba(200,250,255,0.3)'], [1, 'rgba(160,220,255,0)']]);
    const R = 15, w = Math.sqrt(3) * R;
    for (let j = -1; j < 12; j++) for (let i = -1; i < 11; i++) {
      const x = i * w + (j % 2 ? w / 2 : 0), y = j * R * 1.5, d = Math.hypot(x - 128, y - 128) / 128; if (d > 0.95) continue;
      g.strokeStyle = `hsla(${(Math.atan2(y - 128, x - 128) / TAU * 360 + 360) % 360},95%,68%,${(1 - d) * 0.95})`; g.lineWidth = 2.2;
      g.beginPath(); for (let k2 = 0; k2 < 6; k2++) { const a = -Math.PI / 2 + k2 * TAU / 6, px = x + Math.cos(a) * R * 0.92, py = y + Math.sin(a) * R * 0.92; k2 ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); g.stroke();
    }
  });
  // ---------- v26 울트라레어 처치 ----------
  // 뇌운 사수(폭풍선): 쓰러진 자리 위로 작은 먹구름이 뭉치고 → 가는 낙뢰 한 줄기가 내리꽂힘(청백 섬광 · 전기 돔 · 바닥 번개 자국 · 사방 스파크) → 구름이 흩어지며 빗방울 몇 개
  //  플라즈마(하늘 높이에서 크게)와 달리 머리 위 4~5 m 의 작은 구름에서 짧게
  KILL.storm = function (t, fx, gp, cp, k) {
    const P = pool(), top = cp.y + 4.4, cx = cp.x, cz = cp.z;
    for (let i = 0; i < 30; i++) { _a.set(cx + rnd(-1.3, 1.3), top + rnd(-0.25, 0.4), cz + rnd(-1.3, 1.3)); E(P, _a, rnd(-0.15, 0.15), rnd(-0.03, 0.08), rnd(-0.15, 0.15), Math.random() < 0.65 ? 0x343b46 : 0x58626f, rnd(0.55, 0.95) * k, rnd(1.1, 1.6), { grow: 0.5, so: 0.92 }); }
    glow(_a.set(cx, top, cz), 0x7fb8ff, 3.2, 0.5);
    delayed(0.14, () => {
      _a.set(cx + rnd(-0.5, 0.5), top - 0.1, cz + rnd(-0.5, 0.5)); bolt(_a, cp, fx, 0.34);
      glow(cp, 0xeaf6ff, 4.6, 0.25); glow(cp, fx.c, 2.8, 0.55); light(cp, 0xa8dcff, 8, 0.5); dome(cp, fx.c, 2.2, 0.45);
      ring(gp, fx.c, 3.4, 0.55); ring(gp, 0xffffff, 2.2, 0.4, null, 0.06); decal(gp, boltMarkTex(), 3.2, 2.2, 0xffffff, 0x0a3a78);
      for (let i = 0; i < 48; i++) { _v.set(rnd(-1, 1), rnd(-0.3, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(4, 9)); E(P, cp, _v.x, _v.y, _v.z, Math.random() < 0.3 ? 0xffffff : pick(fx), rnd(0.05, 0.09) * k, rnd(0.2, 0.5), { drag: 5, so: 0.45 }); }
      _b.set(cx, top + 0.2, cz); glow(_b, 0xcfe8ff, 3.6, 0.2);
    });
    add(null, 1.3, (e, u) => { if (u > 0.2 && Math.random() < 0.5) { _a.set(cx + rnd(-1.1, 1.1), top - 0.2, cz + rnd(-1.1, 1.1)); E(P, _a, 0, -6, 0, 0xbfd8ff, rnd(0.025, 0.04) * k, 0.55, { so: 0.5 }); } });
    body(t, fx, 2.0, true);
  };
  // 용광 심장(불씨 공방): 몸에서 쇳물이 왕관 모양으로 터지듯 튀어 오르고(무겁게 떨어짐) · 바닥에 빛나는 쇳물 웅덩이가 식으며 굳음 · 하얀 김과 불티
  //  마그마(빛 기둥 · 용암 분출)와 달리 기둥 없이 무거운 방울이 사방으로 튐
  KILL.molten = function (t, fx, gp, cp, k) {
    const P = pool();
    glow(cp, 0xffe2a0, 3.8, 0.3); glow(cp, fx.c, 2.6, 0.6); light(cp, fx.c, 7, 0.7);
    ring(gp, fx.c, 3.0, 0.6); decal(gp, lavaTex(), 3.4, 3.4, 0xfff0c0, 0x3a0c04);
    for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU + rnd(-0.1, 0.1), o = rnd(1.6, 3.2); _a.set(cp.x, cp.y - 0.2, cp.z); E(P, _a, Math.cos(a) * o, rnd(3.5, 6.5), Math.sin(a) * o, Math.random() < 0.4 ? 0xffe6a0 : Math.random() < 0.6 ? fx.c2 : fx.c, rnd(0.16, 0.26) * k, rnd(0.8, 1.2), { g: -14, drag: 0.4, so: 0.9 }); }
    for (let i = 0; i < 40; i++) { _v.set(rnd(-1, 1), rnd(0, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(1, 4)); E(P, cp, _v.x, _v.y + 1, _v.z, pick(fx), rnd(0.05, 0.09) * k, rnd(0.4, 0.9), { g: -9, drag: 0.8, so: 0.8 }); }
    delayed(0.35, () => { for (let i = 0; i < 14; i++) { _a.set(gp.x + rnd(-0.9, 0.9), gp.y + 0.1, gp.z + rnd(-0.9, 0.9)); E(P, _a, rnd(-0.15, 0.15), rnd(0.5, 1.1), rnd(-0.15, 0.15), 0xe8e4de, rnd(0.3, 0.55) * k, rnd(1, 1.6), { grow: 1.4, drag: 1, so: 0.35 }); } });
    add(null, 1.6, () => { if (Math.random() < 0.45) { _a.set(gp.x + rnd(-0.8, 0.8), gp.y + 0.12, gp.z + rnd(-0.8, 0.8)); E(P, _a, rnd(-0.2, 0.2), rnd(0.6, 1.4), rnd(-0.2, 0.2), Math.random() < 0.5 ? fx.c : fx.c2, rnd(0.04, 0.07) * k, rnd(0.6, 1), { g: 0.3, so: 0.7 }); } });
    body(t, fx, 2.2, true);
  };
  // AFTERGLOW(패스 시즌 2 · Beryl): 쓰러진 자리에 해가 진다 — 가슴 높이에서 커다란 해가 천천히 땅으로 가라앉으며(땅에 가려 반쯤 잠김) 금 → 장미 → 보랏빛으로 식고
  //  바닥에 노을 문양(가운데 금빛 해 · 부채꼴 햇살 · 장미 · 보랏빛 가장자리)이 천천히 돌며 번짐 · 주황 → 장미 → 보라 고리가 차례로 퍼짐 · 땅에서 하늘로 햇살 여섯 줄기
  //  · 잔광 알갱이가 떠오르다 마지막에 머리 위로 별이 몇 개 반짝 (불기둥·폭발 없이 조용하고 따뜻하게)
  const duskTex = () => ctex('dusk', 256, 256, (g) => {
    halo(g, 128, [[0, 'rgba(255,240,200,0.95)'], [0.16, 'rgba(255,200,110,0.8)'], [0.34, 'rgba(255,138,61,0.5)'], [0.56, 'rgba(224,69,123,0.32)'], [0.8, 'rgba(107,63,160,0.18)'], [1, 'rgba(60,30,110,0)']]);
    g.save(); g.translate(128, 128); for (let i = 0; i < 24; i++) { g.rotate(TAU / 24); const L2 = i % 2 ? 84 : 118, r = g.createLinearGradient(0, 0, 0, -L2); r.addColorStop(0, 'rgba(255,220,150,0.7)'); r.addColorStop(0.5, 'rgba(255,140,90,0.3)'); r.addColorStop(1, 'rgba(160,90,220,0)'); g.fillStyle = r; g.beginPath(); g.moveTo(-(i % 2 ? 3 : 5), -30); g.lineTo(0, -L2); g.lineTo(i % 2 ? 3 : 5, -30); g.closePath(); g.fill(); } g.restore();
    g.strokeStyle = 'rgba(255,214,140,0.7)'; g.lineWidth = 2.4; g.beginPath(); g.arc(128, 128, 30, 0, TAU); g.stroke(); g.lineWidth = 1.2; g.strokeStyle = 'rgba(224,69,123,0.6)'; g.beginPath(); g.arc(128, 128, 62, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(154,107,255,0.45)'; g.beginPath(); g.arc(128, 128, 96, 0, TAU); g.stroke();
  });
  const sunTex = () => ctex('dusksun', 128, 128, (g) => {
    let r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,200,130,0.55)'); r.addColorStop(0.5, 'rgba(255,120,80,0.18)'); r.addColorStop(1, 'rgba(255,80,80,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    r = g.createRadialGradient(58, 56, 2, 64, 64, 30); r.addColorStop(0, '#fffbe8'); r.addColorStop(0.6, '#ffdc98'); r.addColorStop(0.93, '#ffa860'); r.addColorStop(1, 'rgba(255,140,80,0)'); g.fillStyle = r; g.beginPath(); g.arc(64, 64, 30, 0, TAU); g.fill();
  });
  KILL.dusk = function (t, fx, gp, cp, k) {
    const P = pool(), C0 = new THREE.Color(0xffffff), C1 = new THREE.Color(0xff7a50), C2 = new THREE.Color(0x9a6bff), y0 = cp.y + 0.35, y1 = gp.y - 0.25;
    glow(cp, 0xffd0a0, 3.0, 0.3); light(cp, 0xff6a40, 5, 1.0);
    card(_a.set(cp.x, y0, cp.z), sunTex(), 0xffffff, 2.4, (m, u) => {
      const d = 1 - Math.pow(1 - Math.min(1, u / 0.8), 2); m.position.y = lerp(y0, y1, d); m.scale.setScalar(lerp(1.9, 1.3, d) * Math.min(1, 0.4 + u * 8));
      m.material.color.copy(C0).lerp(C1, Math.min(1, d * 1.4)); if (d > 0.7) m.material.color.lerp(C2, (d - 0.7) / 0.3 * 0.6); m.material.opacity = Math.min(1, u * 10) * (u < 0.75 ? 1 : 1 - (u - 0.75) / 0.25);
    });
    spinDecal(gp, duskTex(), 5.0, 3.4, 0xd88a78, 0.22, 0.18);
    ring(gp, 0xff7a3d, 4.4, 0.8); ring(gp, 0xe0457b, 3.4, 0.95, null, 0.18); ring(gp, 0x9a6bff, 2.6, 1.1, null, 0.36);
    const a0 = Math.random() * TAU; for (let i = 0; i < 6; i++) { const a = a0 + i * TAU / 6, b = new THREE.Vector3(gp.x + Math.cos(a) * 1.6, gp.y + rnd(3.2, 4.4), gp.z + Math.sin(a) * 1.6); beam(_b.set(gp.x, gp.y + 0.1, gp.z), b, i % 2 ? 0xffb070 : 0xffd27a, 0.16, 0.9, 0.08 + i * 0.03); }
    for (let i = 0; i < 36; i++) { const a = Math.random() * TAU, o = rnd(1.5, 4); E(P, cp, Math.cos(a) * o, rnd(0.5, 2.5), Math.sin(a) * o, Math.random() < 0.5 ? 0xffd27a : 0xffb070, rnd(0.05, 0.08) * k, rnd(0.3, 0.55), { drag: 4, so: 0.6 }); }
    add(null, 2.2, (e, u) => { if (Math.random() < 0.6 * (1 - u * 0.6)) { _a.set(gp.x + rnd(-1.2, 1.2), gp.y + rnd(0.1, 0.8), gp.z + rnd(-1.2, 1.2)); const c = Math.random(); E(P, _a, rnd(-0.1, 0.1), rnd(0.4, 0.9), rnd(-0.1, 0.1), c < 0.4 ? 0xffb070 : c < 0.75 ? 0xe0457b : 0x9a6bff, rnd(0.06, 0.1) * k, rnd(0.9, 1.4), { grow: -0.4, drag: 0.8, so: 0.8 }); } });
    delayed(1.0, () => { for (let i = 0; i < 9; i++) { _a.set(gp.x + rnd(-1.6, 1.6), gp.y + rnd(2.2, 3.6), gp.z + rnd(-1.6, 1.6)); E(P, _a, 0, 0, 0, Math.random() < 0.7 ? 0xffffff : 0xcab8ff, rnd(0.05, 0.09) * k, rnd(0.6, 1.1), { grow: -0.5, so: 0.5 }); } });
    body(t, fx, 2.2, true);
  };
  // 슈퍼레어(약한 효과): 작은 빛 + 바닥 고리 하나 + 위로 흩어지는 조각 몇 개 — 휘장·빛 기둥·바닥 자국·조명 없음
  function liteKill(t, fx, gp, cp, k) {
    const P = pool();
    glow(cp, fx.c, 1.8, 0.3);
    ring(gp, fx.c, 1.9, 0.5, fx.kind === 'glitch' ? sqRingTex() : null);
    for (let i = 0; i < 16; i++) { const a = Math.random() * TAU; E(P, cp, Math.cos(a) * rnd(0.4, 1.4), rnd(1, 3), Math.sin(a) * rnd(0.4, 1.4), pick(fx), rnd(0.05, 0.09) * k, rnd(0.4, 0.7), { sq: fx.kind === 'glitch', g: -4, drag: 1.5, so: 0.75 }); }
    body(t, fx, 0.6, true);
  }
  // 주변을 잠깐 그 색으로 비춤 (총구 화염용 점광원을 빌려 씀 → 조명 개수가 그대로라 셰이더를 다시 만들지 않는다)
  let LIGHT = null;
  function light(p, color, i0, dur) { if (!G.muzzleLight || !G.camera || p.distanceTo(G.camera.position) > 70) return; LIGHT = { p: p.clone(), color, i0, t: 0, dur }; }
  function updateLight(dt) {
    const L = G.muzzleLight; LIGHT.t += dt; const u = LIGHT.t / LIGHT.dur;
    if (!L || u >= 1) { if (L) { L.color.setHex(0xffb060); L.distance = 9; } LIGHT = null; return; }
    L.position.copy(LIGHT.p); L.color.setHex(LIGHT.color); L.distance = 16; L.intensity = LIGHT.i0 * (1 - u) * (1 - u);
  }
  // t: 쓰러진 캐릭터 · by: 처치한 캐릭터 · cause: 무기 id (그 총에 장착한 스킨이 울트라레어일 때만)
  function kill(t, by, cause) {
    if (!scene || !t || !by || by === t || !by.skinOf) return;
    const sk = by.skinOf(cause), d = sk && GSKINS[sk], fx = d && (d.fx || d.lite); if (!fx) return;
    if (by.isPlayer && !fx.lite && typeof HUD !== 'undefined' && HUD.skinKill) HUD.skinKill(fx, GunSkin.name(sk), d.eps || d.xm ? d : null);   // 휘장은 울트라레어만
    if (!G.camera) return;
    const cp = new THREE.Vector3(); t.chest(cp);
    if (cp.distanceTo(G.camera.position) > (fx.lite ? 160 : 320)) return;
    const gp = ground(t.pos.x, t.pos.y, t.pos.z), k = farK(cp, 25, 2.5);
    if (t.inWater) gp.y = t.pos.y + 0.3;
    if (fx.lite) liteKill(t, fx, gp, cp, k);
    else (KILL[fx.kind] || KILL.ember)(t, fx, gp, cp, k, by);
    if (typeof Audio !== 'undefined' && Audio.skinFx) Audio.skinFx('kill', fx.kind, by.isPlayer ? null : cp, !!by.isPlayer, !!fx.lite, fx.lv);
  }

  // ---------- 매 프레임 (GunSkin.update 안에서, 입자 갱신 전에) ----------
  function update(dt) {
    if (!scene) return;
    if (needWarm) warmUp();
    else if (warmGrp && --warmN <= 0) { if (warmGrp.parent) warmGrp.parent.remove(warmGrp); warmGrp = null; }
    for (let i = LIVE.length - 1; i >= 0; i--) {
      const e = LIVE[i]; e.t += dt; e.dt = dt;
      let u = Math.min(1, e.t / e.dur);
      try { e.upd(e, u, dt); } catch (err) { console.warn(err); u = 1; }   // v36.51 오류 난 효과는 바로 치움 (다음 효과·다음 프레임을 막지 않게)
      if (u >= 1) { if (e.o) { if (e.o.parent) e.o.parent.remove(e.o); free(e.o); } LIVE.splice(i, 1); }
    }
    if (BODY.size) {
      const P = pool(), cam = G.camera;
      for (const [c, s] of BODY) {
        s.t += dt;
        if (s.t >= s.dur || !c.root || !c.root.parent || (s.corpse && c.alive)) { BODY.delete(c); continue; }
        if (!cam || !c.root.visible || c.pos.distanceTo(cam.position) > 140) continue;
        const f = 1 - s.t / s.dur, k = farK(c.pos, 6, 3.5), kind = s.fx.hit || s.fx.kind;   // 엡실론: 맞힘과 같은 모양
        s.acc += dt * (RATE[kind] || 20) * (s.corpse ? 1.4 : 1) * (0.35 + 0.65 * f) * (s.fx.lite ? 0.35 : 1);
        for (; s.acc >= 1; s.acc--) { bodyPoint(c, _a); (BODYFX[kind] || BODYFX.ember)(P, _a, s.fx, k); }
        if (kind === 'spark') { s.bt -= dt; if (s.bt <= 0) { s.bt = rnd(0.05, 0.1) / (s.corpse ? 1.4 : 1); bodyPoint(c, _a); bodyPoint(c, _b); if (_a.distanceTo(_b) > 0.12) arc(_a, _b, Math.random() < 0.5 ? 0xffe8f2 : s.fx.c, 0.06 * Math.sqrt(k), rnd(0.1, 0.2)); } }
      }
    }
    if (ARCS.length) updateArcs(dt);
    if (LIGHT) updateLight(dt);
  }
  // v21: 폭발 효과(06_boom.js)가 같은 도구·그림을 쓴다
  const kit = { add, glow, ring, decal, pillar, dome, beam, card, spinDecal, halo3, light, ground, lay, delayed, geo, addMat, sprMat, vplane, pool, E, bolt, arc,   // v30.8 bolt · arc: 투척 스킨 효과(05_models_iskin_tfx.js)
    tex: { glow: glowTex, ring: ringTex, star4: star4Tex, star5: star5Tex, flake: flakeTex, lava: lavaTex, swirl: swirlTex, stripe: stripeTex, trefoil: trefoilTex, disk: diskTex, fire: fireTex, ice: iceTex } };
  return { init, hit, kill, update, kit, KILL, HIT, BODYFX, RATE, _live: LIVE, _body: BODY };
})();
