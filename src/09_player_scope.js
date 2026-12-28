// ============================================================
// 09_player_scope.js — v44.4 배율 조준경 화면: 조준경 둘레는 맨눈 시야 그대로 · 렌즈 안만 확대
//  예전(v44.13 까지)은 화면 전체를 확대하고 렌즈 밖을 검은 판으로 덮었다. 지금은 총 · 조준경 뒷모습(05_models_eye.js)이 그대로 보이고 렌즈 구멍으로만 확대 화면이 보인다
//  한 프레임 = ① 렌즈를 감싼 네모에만 확대 카메라로 장면 → ② 본 화면(렌즈 자리는 깊이로 막아 덮어쓰지 않음) → ③ 뷰모델(총 · 조준경 — 구멍은 깊이로 비움)
//   · 확대 카메라 = 예전 화면 전체 확대와 같은 시야각(magFov — 진짜 N배)에서 렌즈 네모만 잘라 그림 → 화면 가운데 = 탄이 가는 곳, 조준경이 흔들려도 그림은 어긋나지 않음
//   · 그리는 화소 수는 화면 하나와 같다 (②가 렌즈 자리를 칠하지 않음) · 그림자 지도와 행렬은 ①에서 한 번만 · 배율 거리까지 켠 먼 건물(W.far2)은 ②에서 숨김
//  · S: 이번 프레임의 렌즈 — k 열림(0~1) · fov 확대 시야각 · cov 방금 fix 한 자리가 조준경에 가려졌는가 · cx·cy 렌즈 가운데(NDC) · ry 렌즈 반지름(화면 높이 절반 기준) · r0 흔들리지 않을 때의 반지름
//  · 조준선(#scopeRet)은 HUD 캔버스 — 늘 화면 가운데(탄착점)에 있고 렌즈 원으로 잘림 (10_hud.js)
// ============================================================
const Scope = (() => {
  const S = { f: -9, key: '', k: 0, fov: 30, cx: 0, cy: 0, ry: 0, r0: 0 }, VF0 = 56;
  const cam = new THREE.PerspectiveCamera(30, 1.78, 0.1, 1000), _p = new THREE.Vector3(), _vp = new THREE.Vector4(), _sc = new THREE.Vector4();
  let E = null, mask = null, kx = 0, ky = 0;
  const live = () => S.f === G.frame && S.k > 0.004;
  // 총에 접안부를 붙임 (조준경 묶음 'scope' 의 자식 — 총을 바꾸면 새 총으로 옮김)
  function attach(key) {
    const host = VM.gun.getObjectByName('scope'), I = VM.gun.userData.skin, e = host && ScopeEye.get(key, I && I.d.upg && I.d.upg.base);
    // v44.51 조준경까지 새로 빚은 스킨(ABYSS TIDE)은 뒤쪽 유리도 자기 것 — 확대 렌즈보다 눈에 가까워 화면을 통째로 가렸다 → 1인칭 총에서는 뺌
    if (e && !VM.gun.userData.eyeOk) { VM.gun.userData.eyeOk = true; const L = []; VM.gun.traverse((o) => { if (o.userData.eyeGlass) L.push(o); }); for (const o of L) o.parent.remove(o); }
    if (E && E !== e && E.group.parent) E.group.parent.remove(E.group);
    if (e && e.group.parent !== host) host.add(e.group);
    return (E = e || null);
  }
  // updateCamera 끝에서 매 프레임: 뷰모델 시야각(렌즈가 정한 크기로 보이게) · 렌즈 자리 · 확대 시야각
  function update(dt, p, adsE, si) {
    const key = si && (si.mag ? si.key : null), was = S.f === G.frame - 1; let vf = VF0; S.f = G.frame; S.k = 0;
    if (!key || !VM.active || !VM.gun || !p.weapon || !attach(key)) { if (!key && E && E.group.parent) { E.group.parent.remove(E.group); E = null; } VM.cam.fov = VF0; return; }
    const m = VM.gun.userData.meta, D = Models.scopeInfo(key), dist = m.relief + E.z + D.len / 2;
    S.key = key; S.r0 = Math.min(0.72, E.R * (IS_TOUCH ? 1.1 : 1));
    E.group.visible = p.equipT <= 0 || adsE > 0.05; E.side.visible = adsE > 0.3;
    if (adsE > 0) {   // 허리(56°) → 조준: 배율이 고르게 커지도록 1/tan 을 비율로 섞음
      const q0 = 1 / Math.tan(VF0 * DEG / 2), q1 = dist * S.r0 / E.r; vf = 2 * Math.atan(1 / (q0 * Math.pow(q1 / q0, adsE * adsE))) / DEG;
    }
    VM.cam.fov = vf;
    E.group.updateWorldMatrix(true, true); _p.setFromMatrixPosition(E.lens.matrixWorld);
    const t = Math.tan(vf * DEG / 2), z = -_p.z, asp = G.camera.aspect;
    if (z > 0.02) { S.cx = _p.x / (z * t * asp); S.cy = _p.y / (z * t); S.ry = E.r / (z * t); S.k = smoothstep01(clamp((adsE - 0.52) / 0.4, 0, 1)); }
    S.fov = magFov(G.camera.fov, si.zoom);
    // 눈 자리 그림자: 렌즈가 가운데에서 벗어난 만큼 + 숨 흔들림 · 반동 → 한쪽 가장자리가 어두워짐 (조금 늦게 따라옴)
    const L = Math.max(0.05, S.ry), ox = clamp(S.cx * asp / L * 0.9 + Cam.swayX * 26, -0.5, 0.5), oy = clamp(S.cy / L * 0.9 + Cam.swayY * 26 - Cam.recoilP * 7, -0.5, 0.5), q = was ? clamp(dt * 14, 0, 1) : 1;
    kx = lerp(kx, ox, q); ky = lerp(ky, oy, q);
    E.U.uK.value = S.k; E.U.uOff.value.set(kx, ky); E.hole.visible = S.k > 0.004;
    if (G.sun) { const c = G.sun.color; E.U.uSun.value.set(c.r, c.g, c.b); }
  }
  // 지금 화면에서 가장 크게 보는 시야각 — 먼 것의 정밀도 · 최소 크기를 정할 때 (배율 조준경을 보는 중이면 렌즈 안 시야각)
  const viewFov = () => (S.f >= G.frame - 1 && S.k > 0.004 ? S.fov : G.camera.fov);
  // 화면 표식(이름표 · 피해 숫자 · 핑): 본 화면 NDC → 렌즈 안에 보이면 렌즈 속 자리로, 조준경에 가려지면 렌즈 둘레로 (_p 를 그대로 고침)
  function fix(v) {
    S.cov = false; if (!live() || v.z > 1) return v;
    const n = Math.tan(G.camera.fov * DEG / 2) / Math.tan(S.fov * DEG / 2), a = G.camera.aspect, R = S.ry;
    const zx = v.x * n, zy = v.y * n; if (Math.hypot((zx - S.cx) * a, zy - S.cy) < R * 0.95) { v.x = zx; v.y = zy; return v; }
    const dx = (v.x - S.cx) * a, dy = v.y - S.cy, d = Math.hypot(dx, dy); if (d < R * 1.02) { S.cov = true; const q = d > 1e-4 ? R * 1.02 / d : 0; v.x = S.cx + (q ? dx * q : 0) / a; v.y = S.cy + (q ? dy * q : R * 1.02); }
    return v;
  }

  // ---------- 그리기 ----------
  // 렌즈 자리 가리개: 화면 좌표의 원을 가장 가까운 깊이로 먼저 써서 본 화면이 렌즈 안을 덮지 않게
  function maskMesh() {
    if (!mask) {
      mask = new THREE.Mesh(new THREE.CircleGeometry(1, 72), new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Vector4() } }, vertexShader: 'uniform vec4 uC; void main() { gl_Position = vec4(uC.xy + position.xy * uC.zw, -0.99999, 1.0); }', fragmentShader: 'void main() { gl_FragColor = vec4(0.0); }', depthFunc: THREE.AlwaysDepth, colorWrite: false, fog: false }));
      mask.frustumCulled = false; mask.renderOrder = -1e6; mask.visible = false; mask.matrixAutoUpdate = false;
    }
    if (mask.parent !== G.scene) G.scene.add(mask);
    return mask;
  }
  const hide = (L, v) => { if (L) for (let i = 0; i < L.length; i++) L[i].visible = v; };
  // 본 화면 (배율 거리까지만 켠 먼 것은 맨눈 화면에서 뺌)
  function base(r) { const A = W && W.far2, B = W && W.far2c; hide(A, false); hide(B, false); try { r.render(G.scene, G.camera); } finally { hide(A, true); hide(B, true); } }
  // play: 경기 중(뷰모델을 그림) — 결과 화면이면 본 화면만
  function draw(play) {
    const r = G.renderer;
    if (!play || !live() || !VM.active || !lens(r)) base(r);
    if (play) renderViewModel();
  }
  function lens(r) {
    const cv = r.domElement, BW = cv.width, BH = cv.height, pr = r.getPixelRatio(), R = S.ry * 1.03 * BH / 2 + 1, px = (S.cx + 1) / 2 * BW, py = (S.cy + 1) / 2 * BH;
    const x0 = Math.max(0, Math.floor(px - R)), x1 = Math.min(BW, Math.ceil(px + R)), y0 = Math.max(0, Math.floor(py - R)), y1 = Math.min(BH, Math.ceil(py + R)), w = x1 - x0, h = y1 - y0;
    if (w < 4 || h < 4) return false;
    const mc = G.camera, SM = r.shadowMap, sa = SM.autoUpdate, au = G.scene.autoUpdate;
    cam.position.copy(mc.position); cam.quaternion.copy(mc.quaternion); cam.near = mc.near; cam.far = mc.far; cam.fov = S.fov; cam.aspect = mc.aspect; cam.setViewOffset(BW, BH, x0, BH - y1, w, h);
    r.getViewport(_vp); r.getScissor(_sc);
    try {
      r.setScissorTest(false); r.clear(); r.autoClear = false;
      // ① 렌즈 네모 (화소 → CSS 단위: 다시 곱해 내림할 때 한 화소 밀리지 않게 0.01 을 더함)
      const q = (v) => (v + 0.01) / pr; r.setViewport(q(x0), q(y0), q(w), q(h)); r.setScissor(q(x0), q(y0), q(w), q(h)); r.setScissorTest(true);
      if (!G.training && !G.dm) ZoneFx.view(S.fov);
      r.render(G.scene, cam);
      // ② 본 화면
      r.setScissorTest(false); r.setViewport(_vp); r.clearDepth();
      if (!G.training && !G.dm) ZoneFx.view(mc.fov);
      const m = maskMesh(); m.material.uniforms.uC.value.set(S.cx, S.cy, S.ry * 1.025 / mc.aspect, S.ry * 1.025); m.visible = true;
      SM.autoUpdate = false; G.scene.autoUpdate = false; base(r);
    } finally { r.setScissorTest(false); r.setViewport(_vp); r.setScissor(_sc); r.autoClear = true; SM.autoUpdate = sa; G.scene.autoUpdate = au; if (mask) mask.visible = false; }
    return true;
  }
  // 경기를 떠날 때: 버린 장면을 붙잡지 않게
  function dispose() { if (mask && mask.parent) mask.parent.remove(mask); S.k = 0; S.f = -9; VM.cam.fov = VF0; }
  return { S, update, draw, fix, viewFov, dispose, get live() { return live(); }, get eye() { return E; }, cam };
})();
