// ============================================================
// 08_dropfx.js — v31.3 강하 효과
//  · 모두: 자유낙하 중 두 손끝 비행운(카메라 가까운 16명) · 내 화면 바람 줄(떨어지는 속도만큼 위로 스침) · 낙하산 펼침(공기 고리 + 펑) · 착지 흙먼지
//  · 입장 연출 칭호(10_partyfx.js ENT — 새 티어 4종 · 어려운 칭호 · 개발자): 수송기에서 뛰어내릴 때 터지고, 떨어지는 동안 칭호 색 꼬리 + 칭호마다 다른 장식
//    (날개 · 천구 고리 · 시계 · 일식 · 칼날 · 왕관 · 코드(개발자 — v33.3 철사 껍질 · 터미널 창 · 코드 글자 · 컴파일/배포 연출) · 혜성 · 불꽃 · 연기 · 불똥 · 노란 글리치 · v33.1 보석 금고 — 여섯 등급 보석이 도는 금 고리와 금빛·보석 가루, 착지 때 금화 같은 금빛 비) · 낙하산 펼칠 때 꽃 · 착지할 때 빛기둥과 충격파
//  · 칭호는 사람만(내 캐릭터는 PartyFx.mine · 파티원·같은 경기 사람은 myLook().ent 목록을 PartyFx.valid 로 확인 — 11_game.js c.entL)
//  · 캐릭터 모드 변화(plane → fall → chute → ground)를 프레임마다 보고 터뜨림 → 봇 · 다른 기기 사람도 같은 규칙, 따로 보내는 것 없음
// ============================================================
const DropFx = (() => {
  let scene = null, wind = null, wk = 0;
  const ST = new Map(), UP = new THREE.Vector3(0, 1, 0), NS = { jump: 0, chute: 0, land: 0 };   // NS: 시험용 횟수
  const GEM6 = [0x5ec46e, 0x4d8fff, 0xa46bff, 0xff5fb4, 0xff3d3d, 0xffd36b];   // 등급 색 (고급 수집가)
  const STY = { dev: 'code', champ_tier: 'crown', zenith: 'orbit', madman: 'glitch', champ_hc: 'fire', eclipse: 'eclipse', champ_lv: 'smoke', shredder: 'sparks', celestial: 'wings', nova: 'comet', hc_overlord: 'fire', tier_eternal: 'clock', br_all: 'glitch', wargod: 'blades', gcollector: 'vault', champ_kill: 'blades', champ_games: 'comet', champ_time: 'clock' };   // v37.7 기록 랭킹 1위 칭호
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _s = new THREE.Vector3(), _t = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color(), _e1 = new THREE.Vector3(), _e2 = new THREE.Vector3();
  // ---------- 그림 ----------
  const TX = {};
  const ctex = (k, W, H, fn) => { if (TX[k]) return TX[k]; const c = document.createElement('canvas'); c.width = W; c.height = H; fn(c.getContext('2d'), W, H); return (TX[k] = new THREE.CanvasTexture(c)); };
  const ribTex = () => ctex('rib', 8, 64, (g, W, H) => { const r = g.createLinearGradient(0, 0, 0, H); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.5, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H); });
  const strTex = () => ctex('str', 64, 16, (g, W, H) => { for (let x = 0; x < W; x++) { const a = Math.sin(Math.PI * x / (W - 1)); const r = g.createLinearGradient(0, 0, 0, H); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.5, `rgba(255,255,255,${a})`); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(x, 0, 1, H); } });
  const discTex = () => ctex('disc', 64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.8, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const coronaTex = () => ctex('corona', 128, 128, (g) => { const r = g.createRadialGradient(64, 64, 20, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.32, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, l = 40 + Math.random() * 22; g.beginPath(); g.moveTo(64 + Math.cos(a) * 30, 64 + Math.sin(a) * 30); g.lineTo(64 + Math.cos(a) * l, 64 + Math.sin(a) * l); g.stroke(); } });
  // 날개: 뿌리(왼쪽) → 끝(오른쪽) · 위가 앞전 · 깃털 세 줄(덮깃 · 둘째 · 첫째 날개깃)이 아래로 늘어짐
  const featherTex = () => ctex('feather', 256, 128, (g) => {
    const bone = (t) => [6 + t * 244, 58 - 46 * Math.pow(t, 0.8)];
    const fea = (t, len, wd, ang, sh) => { const [x, y] = bone(t); g.save(); g.translate(x, y); g.rotate(ang); const r = g.createLinearGradient(0, 0, 0, len); r.addColorStop(0, `rgba(255,255,255,${sh})`); r.addColorStop(1, 'rgba(255,255,255,0.75)'); g.fillStyle = r; g.beginPath(); g.moveTo(-wd * 0.5, 0); g.quadraticCurveTo(-wd * 0.62, len * 0.6, 0, len); g.quadraticCurveTo(wd * 0.62, len * 0.6, wd * 0.5, 0); g.closePath(); g.fill(); g.strokeStyle = 'rgba(150,130,90,0.55)'; g.lineWidth = 1.2; g.stroke(); g.beginPath(); g.moveTo(0, 2); g.lineTo(0, len * 0.9); g.stroke(); g.restore(); };
    for (let i = 0; i < 12; i++) { const t = 0.42 + i * 0.05; fea(t, 34 + i * 4.2, 15, -0.32 - i * 0.07, 0.95); }
    for (let i = 0; i < 11; i++) { const t = 0.03 + i * 0.045; fea(t, 50 + (i < 6 ? 0 : (i - 6) * 3), 17, 0.12 - i * 0.03, 0.9); }
    for (let i = 0; i < 14; i++) { const t = 0.02 + i * 0.065; fea(t, 20 + 8 * Math.sin(i / 13 * Math.PI), 13, -0.1 - i * 0.04, 1); }
    g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 20; i++) { const [x, y] = bone(i / 20); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  });
  const clockTex = () => ctex('clock', 256, 256, (g) => {
    g.translate(128, 128); g.strokeStyle = '#fff'; g.fillStyle = '#fff';
    g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 118, 0, TAU); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 100, 0, TAU); g.stroke();
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, big = i % 5 === 0; g.lineWidth = big ? 6 : 2; g.beginPath(); g.moveTo(Math.cos(a) * (big ? 80 : 92), Math.sin(a) * (big ? 80 : 92)); g.lineTo(Math.cos(a) * 99, Math.sin(a) * 99); g.stroke(); }
    g.lineWidth = 7; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -64); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(0, 12); g.lineTo(52, -40); g.stroke(); g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fill();
  });
  // v33.3 개발자(코드): 코드 기호 글자 · 바닥 홀로그램 격자 · 머리 위 터미널 창(캐릭터마다 따로 그림)
  const GLY = ['0', '1', '{', '}', '<', '/>', ';', '=>', '()', '[]', '#', '&&', '!=', '++', 'fn', '01'];
  const glyTex = (ch) => ctex('g:' + ch, 64, 64, (g) => { g.font = `bold ${ch.length > 1 ? 30 : 42}px Consolas, Menlo, monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#fff'; g.shadowBlur = 10; g.fillStyle = '#fff'; g.fillText(ch, 32, 34); g.shadowBlur = 0; g.fillText(ch, 32, 34); });
  const gridTex = () => ctex('grid', 128, 128, (g, W) => {
    const r = g.createRadialGradient(64, 64, 8, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.75, 'rgba(255,255,255,0.7)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.strokeStyle = r; g.lineWidth = 1.5; for (let i = 0; i <= 8; i++) { const x = 4 + i * 15; g.beginPath(); g.moveTo(x, 4); g.lineTo(x, 124); g.stroke(); g.beginPath(); g.moveTo(4, x); g.lineTo(124, x); g.stroke(); }
    g.lineWidth = 4; g.strokeRect(4, 4, W - 8, W - 8);
  });
  const okTex = () => ctex('ok', 256, 64, (g) => { g.fillStyle = 'rgba(6,14,18,0.85)'; g.fillRect(2, 8, 252, 48); g.strokeStyle = '#7dffb0'; g.lineWidth = 3; g.strokeRect(2, 8, 252, 48); g.font = 'bold 28px Consolas, Menlo, monospace'; g.textBaseline = 'middle'; g.fillStyle = '#7dffb0'; g.fillText('✓ deployed', 18, 33); g.fillStyle = '#4de8ff'; g.fillText('200', 196, 33); });
  const CMDS = ['deploy --drop', 'git push origin sky', 'npm run land', 'sudo rm -rf zone/', 'ping enemies -c 99'];
  const css = (hx) => '#' + new THREE.Color(hx).getHexString();
  function termDraw(A, E, u) {
    const ci = Math.floor(u / 3.4) % CMDS.length, cu = u % 3.4, cmd = CMDS[ci], n = Math.min(cmd.length, Math.floor(cmd.length * Math.min(1, Math.max(0, cu - 0.25) / 1.3))), blink = Math.floor(u * 3) % 2, key = ci * 1000 + n * 2 + blink;
    if (key === A.termK) return; A.termK = key;
    const g = A.tc.getContext('2d'), W = 512, H = 176; g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(6,12,18,0.86)'; g.beginPath(); g.moveTo(14, 4); g.lineTo(W - 14, 4); g.quadraticCurveTo(W - 4, 4, W - 4, 14); g.lineTo(W - 4, H - 14); g.quadraticCurveTo(W - 4, H - 4, W - 14, H - 4); g.lineTo(14, H - 4); g.quadraticCurveTo(4, H - 4, 4, H - 14); g.lineTo(4, 14); g.quadraticCurveTo(4, 4, 14, 4); g.fill();
    g.strokeStyle = css(E.c[0]); g.lineWidth = 3; g.stroke(); g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(6, 6, W - 12, 30);
    [['#ff5f57', 24], ['#febc2e', 46], ['#28c840', 68]].forEach(([c, x]) => { g.fillStyle = c; g.beginPath(); g.arc(x, 21, 7, 0, TAU); g.fill(); });
    g.font = '20px Consolas, Menlo, monospace'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(220,235,245,0.6)'; g.fillText('dev@lastdrop: ~/sky', 92, 22);
    g.font = 'bold 46px Consolas, Menlo, monospace'; let x = 22; const nm = PartyFx.nameOf(E);
    for (const [s, c] of [['<', E.c[1]], [nm, E.c[0]], [' />', E.c[1]]]) { g.fillStyle = css(c); g.shadowColor = css(c); g.shadowBlur = 12; g.fillText(s, x, 80); x += g.measureText(s).width; } g.shadowBlur = 0;
    g.font = 'bold 30px Consolas, Menlo, monospace'; g.fillStyle = '#7dffb0'; const ln = '> ' + cmd.slice(0, n); g.fillText(ln, 22, 136);
    if (blink || n < cmd.length) { g.fillStyle = 'rgba(125,255,176,0.9)'; g.fillRect(24 + g.measureText(ln).width, 122, 15, 28); }
    A.termTex.needsUpdate = true;
  }
  // 잠깐 떴다 사라지는 것들 (도약·착지 연출): { o, t0, dur, upd(u) }
  const FXL = [];
  function fxAdd(o, dur, upd) { scene.add(o); FXL.push({ o, t0: G.time, dur, upd }); upd(0); return o; }
  function glyBurst(p, E, n, sp, up = 0) {
    for (let i = 0; i < n; i++) {
      const s = spr(glyTex(GLY[(Math.random() * GLY.length) | 0]), pk(E)), a = Math.random() * TAU, e = (Math.random() - 0.3) * 1.2, v = sp * (0.5 + Math.random() * 0.5), sz = 0.45 + Math.random() * 0.35;
      const vel = new THREE.Vector3(Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v + up * (0.6 + Math.random() * 0.6), Math.sin(a) * Math.cos(e) * v); s.position.copy(p); s.renderOrder = 8;
      let lt = G.time; fxAdd(s, 0.9 + Math.random() * 0.5, (u) => { const dt = Math.min(0.1, G.time - lt); lt = G.time; vel.multiplyScalar(Math.exp(-dt * 2.2)); if (up) vel.y -= dt * 7; s.position.addScaledVector(vel, dt); s.scale.setScalar(sz * (u < 0.1 ? u * 10 : 1)); s.material.opacity = 1 - u * u; });
    }
  }
  const crownTex = () => ctex('crown', 128, 96,(g) => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(10, 86); g.lineTo(6, 30); g.lineTo(36, 56); g.lineTo(64, 8); g.lineTo(92, 56); g.lineTo(122, 30); g.lineTo(118, 86); g.closePath(); g.fill(); g.globalCompositeOperation = 'destination-out'; for (const x of [36, 64, 92]) { g.beginPath(); g.arc(x, 72, 6, 0, TAU); g.fill(); } });
  const addM = (map, col, normal) => new THREE.MeshBasicMaterial({ map, color: col, transparent: true, depthWrite: false, blending: normal ? THREE.NormalBlending : THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const spr = (map, col, normal) => new THREE.Sprite(new THREE.SpriteMaterial({ map, color: col, transparent: true, depthWrite: false, blending: normal ? THREE.NormalBlending : THREE.AdditiveBlending, fog: false }));
  const glowMap = () => (typeof SkinFx !== 'undefined' ? SkinFx.kit.sprMat(0xffffff).map : discTex());
  // ---------- 꼬리(띠) — 카메라를 보는 띠, 머리(0)에서 꼬리로 가늘어지고 흐려짐 · 카메라 바로 앞은 흐리게 ----------
  // 띠 재질: 미리 곱한 알파 (입자 05_models_gskin.js 와 같은 방식) — 색 = 색×진하기, 알파 = 진하기×so · so 0 = 더하기(빛), 1 = 덮어 그리기
  //  밝은 하늘에서 더하기만 쓰면 무슨 색이든 하얗게 타 빛기둥처럼 보여, 칭호 색이 남도록 반쯤 덮어 그림
  const ribPTex = () => { if (TX.ribP) return TX.ribP; const t = ribTex().clone(); t.premultiplyAlpha = true; t.needsUpdate = true; return (TX.ribP = t); };
  function ribbon(n, c0, c1, w0, life, seg, so = 0.5) {
    const geo = new THREE.BufferGeometry(), N = n * 2, idx = [], uv = new Float32Array(N * 2);
    for (let i = 0; i < n; i++) { uv.set([i / (n - 1), 0, i / (n - 1), 1], i * 4); if (i < n - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: ribPTex(), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    m.frustumCulled = false; m.renderOrder = 6; scene.add(m);
    return { m, pts: [], n, c0: new THREE.Color(c0), c1: new THREE.Color(c1), w0, life, seg: seg || 0.35, so };
  }
  function ribPush(R, p, dt) {
    for (const q of R.pts) q.a += dt;
    if (R.pts.length < 2 || R.pts[1].p.distanceToSquared(p) > R.seg * R.seg) R.pts.unshift({ p: p.clone(), a: 0 }); else { R.pts[0].p.copy(p); R.pts[0].a = 0; }
    while (R.pts.length > R.n || (R.pts.length && R.pts[R.pts.length - 1].a > R.life)) R.pts.pop();
  }
  function ribDraw(R, cam, k = 1) {
    const at = R.m.geometry.attributes, P = at.position.array, C = at.color.array, n = R.pts.length;
    for (let i = 0; i < R.n; i++) {
      const j = Math.min(i, Math.max(0, n - 1)), o = i * 6, oc = i * 8;
      if (n < 2 || i >= n) { const q = n ? R.pts[n - 1].p : cam; for (let v = 0; v < 2; v++) { P[o + v * 3] = q.x; P[o + v * 3 + 1] = q.y; P[o + v * 3 + 2] = q.z; C[oc + v * 4] = C[oc + v * 4 + 1] = C[oc + v * 4 + 2] = C[oc + v * 4 + 3] = 0; } continue; }
      const q = R.pts[j], a = R.pts[Math.max(0, j - 1)].p, b = R.pts[Math.min(n - 1, j + 1)].p;
      _d.subVectors(a, b); _t.subVectors(cam, q.p); const dc = _t.length(); _s.crossVectors(_d, _t); const sl = _s.length(); if (sl < 1e-6) _s.set(1, 0, 0); else _s.multiplyScalar(1 / sl);
      // 카메라 쪽으로 곧게 뻗은 꼬리는 겹쳐 보여 빛기둥처럼 하얗게 타므로 정면으로 볼수록 흐리게
      const dl = _d.length(), al = dl > 1e-6 && dc > 1e-6 ? Math.abs(_d.dot(_t)) / (dl * dc) : 0, al2 = al * al;
      const u = Math.min(1, q.a / R.life), f = j / (R.n - 1), w = R.w0 * Math.pow(1 - f, 0.55) * 0.5, fade = Math.pow(1 - u, 1.3) * Math.min(1, Math.max(0, (dc - 3) / 9)) * (1 - 0.93 * al2 * al2) * k;
      _c.copy(R.c0).lerp(R.c1, Math.min(1, u * 1.4 + f * 0.4)).multiplyScalar(fade);
      const al4 = Math.min(1, fade) * R.so;
      for (let v = 0; v < 2; v++) { const sg = v ? -w : w; P[o + v * 3] = q.p.x + _s.x * sg; P[o + v * 3 + 1] = q.p.y + _s.y * sg; P[o + v * 3 + 2] = q.p.z + _s.z * sg; C[oc + v * 4] = _c.r; C[oc + v * 4 + 1] = _c.g; C[oc + v * 4 + 2] = _c.b; C[oc + v * 4 + 3] = al4; }
    }
    at.position.needsUpdate = at.color.needsUpdate = true;
  }
  const kill = (o) => { if (!o) return; if (o.parent) o.parent.remove(o); o.traverse((m) => { if (m.geometry && !m.userData.shared) m.geometry.dispose(); if (m.material) m.material.dispose(); }); };
  // ---------- 내 화면 바람 줄: 카메라 둘레 원기둥 속에서 떨어지는 반대 방향으로 스쳐 지나감 ----------
  const NW = 56;
  function makeWind() {
    const geo = new THREE.BufferGeometry(), idx = [], uv = new Float32Array(NW * 8);
    for (let i = 0; i < NW; i++) { uv.set([0, 0, 0, 1, 1, 0, 1, 1], i * 8); const a = i * 4; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NW * 12), 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: strTex(), color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    m.frustumCulled = false; m.renderOrder = 9; m.visible = false; scene.add(m);
    const S = []; for (let i = 0; i < NW; i++) S.push({ r: 1.6 + Math.random() * 7, a: Math.random() * TAU, u: (Math.random() - 0.5) * 26, len: 1.8 + Math.random() * 3.5, w: 0.014 + Math.random() * 0.024 });
    return { m, S };
  }
  function windStep(dt, v, cam) {
    const fall = v && v.alive && v.mode === 'fall' && !v.veh, sp = fall ? v.vel.length() : 0, want = fall ? Math.min(1, Math.max(0, (sp - 20) / 22)) : 0;
    wk += (want - wk) * Math.min(1, dt * 3); if (!wind) return; wind.m.visible = wk > 0.01; if (!wind.m.visible) return;
    wind.m.material.opacity = wk * 0.26;
    _a.copy(v.vel).multiplyScalar(-1); if (_a.lengthSq() < 1) _a.set(0, 1, 0); _a.normalize();
    _e1.crossVectors(_a, Math.abs(_a.y) > 0.9 ? _t.set(1, 0, 0) : UP).normalize(); _e2.crossVectors(_a, _e1).normalize();
    const P = wind.m.geometry.attributes.position.array, rel = Math.max(20, sp) * 1.1;
    for (let i = 0; i < NW; i++) {
      const s = wind.S[i]; s.u += rel * dt; if (s.u > 13) { s.u -= 26; s.a = Math.random() * TAU; s.r = 1.6 + Math.random() * 7; }
      _b.copy(cam).addScaledVector(_a, s.u).addScaledVector(_e1, Math.cos(s.a) * s.r).addScaledVector(_e2, Math.sin(s.a) * s.r);
      _p.copy(_b).addScaledVector(_a, s.len); _t.subVectors(cam, _b); _s.crossVectors(_a, _t).normalize().multiplyScalar(s.w);
      const o = i * 12; P[o] = _b.x + _s.x; P[o + 1] = _b.y + _s.y; P[o + 2] = _b.z + _s.z; P[o + 3] = _b.x - _s.x; P[o + 4] = _b.y - _s.y; P[o + 5] = _b.z - _s.z;
      P[o + 6] = _p.x + _s.x; P[o + 7] = _p.y + _s.y; P[o + 8] = _p.z + _s.z; P[o + 9] = _p.x - _s.x; P[o + 10] = _p.y - _s.y; P[o + 11] = _p.z - _s.z;
    }
    wind.m.geometry.attributes.position.needsUpdate = true;
  }
  // ---------- 칭호 ----------
  function entOf(c) {
    if (c._dfE !== undefined) return c._dfE;
    let E = null;
    try { if (typeof PartyFx !== 'undefined') { if (c.isPlayer) { const id = PartyFx.mine(); E = id ? PartyFx.ENT.find((e) => e.id === id) || null : null; } else if (c.human && c.entL) E = PartyFx.valid(c.entL, c.name, c.uid); } } catch (e) { E = null; }
    return (c._dfE = E);
  }
  const pk = (E) => E.pal[(Math.random() * E.pal.length) | 0];
  const P = () => GunSkin.fx.pool(scene), EM = (...a) => GunSkin.fx.emit(...a);
  const K = () => (typeof SkinFx !== 'undefined' && SkinFx.kit ? SkinFx.kit : null);
  // 몸 가운데 (가까우면 뼈 · 멀면 뿌리 + 0.9)
  function core(c, out, cam) { if (c.rig && c.root.visible && cam.distanceToSquared(c.root.position) < 6400) return c.rig.chest.getWorldPosition(out); return out.copy(c.root.position).add(_t.set(0, 0.9, 0)); }
  // 칭호 장식: { o: 장면에 둔 것, b: 뼈에 단 것, upd(dt, t, pos, axis, cam) }
  function attach(c, E) {
    const s = STY[E.id] || 'comet', c0 = E.c[0], c1 = E.c[1], c2 = E.c[2], A = { s, list: [] }, add = (o) => { scene.add(o); A.list.push(o); return o; };
    A.aura = add(spr(glowMap(), c0)); A.aura.scale.setScalar(s === 'comet' ? 4.8 : 2.8);
    if (s === 'wings' && c.rig) {
      const g = new THREE.Group(); g.position.set(0, 0.12, -0.14); c.rig.chest.add(g); A.bone = g;
      A.w = [1, -1].map((k) => { const p = new THREE.Group(); for (const [col, sc, nb] of [[c0, 1, true], [c2, 1.04, false]]) { const mt = addM(featherTex(), col, nb); if (!nb) mt.opacity = 0.45; const m = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.5).translate(1.45, 0.38, 0), mt); m.scale.setScalar(sc); m.renderOrder = nb ? 7 : 8; p.add(m); } p.scale.x = k; g.add(p); return p; });
    } else if (s === 'orbit') {
      A.g = add(new THREE.Group()); A.rings = [1.5, 1.8, 2.1].map((r, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 6, 64), addM(null, i === 1 ? c1 : c0)); m.rotation.set(Math.random() * 3, Math.random() * 3, 0); A.g.add(m); return m; });
    } else if (s === 'clock') {
      A.g = add(new THREE.Group()); A.face = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.8), addM(clockTex(), c1, true)); A.fg = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), addM(glowMap(), c0)); A.g.add(A.fg); A.inner = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), addM(clockTex(), c2)); A.g.add(A.face); A.g.add(A.inner);
    } else if (s === 'eclipse') {
      A.cor = add(spr(coronaTex(), c0)); A.cor.scale.setScalar(3.8); A.dk = add(spr(discTex(), 0x000000, true)); A.dk.scale.setScalar(1.45); A.dk.renderOrder = 8; A.dk.material.opacity = 0.92;
    } else if (s === 'blades') {
      A.g = add(new THREE.Group()); A.bl = [];
      for (let i = 0; i < 4; i++) { const b = new THREE.Group(), mt = addM(null, c0); b.add(new THREE.Mesh(new THREE.BoxGeometry(0.17, 1.9, 0.03).translate(0, -0.15, 0), mt)); b.add(new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.35, 4).rotateX(Math.PI).translate(0, -1.27, 0), mt)); const gd = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.09, 0.06), addM(null, c2)); gd.position.y = 0.82; b.add(gd); const gl = spr(glowMap(), c0); gl.scale.set(0.9, 2.4, 1); b.add(gl); A.g.add(b); A.bl.push(b); }
    } else if (s === 'vault') {   // v33.1 고급 수집가: 떨어지는 축을 도는 금 고리 두 겹 + 여섯 등급 보석(빛 + 흰 심)
      A.g = add(new THREE.Group()); A.rg = [1.35, 1.6].map((r, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, i ? 0.018 : 0.035, 6, 64), addM(null, i ? c2 : c0)); A.g.add(m); return m; });
      A.gems = GEM6.map((col) => { const sp = spr(glowMap(), col), co = spr(discTex(), 0xffffff); sp.scale.setScalar(1.25); co.scale.setScalar(0.3); A.g.add(sp); A.g.add(co); return [sp, co]; });
    } else if (s === 'crown') { A.crg = add(spr(glowMap(), c0)); A.crg.scale.setScalar(2.2); A.cr = add(spr(crownTex(), c0, true)); A.cr.scale.set(1.0, 0.75, 1); }
    else if (s === 'comet') { A.head = add(spr(glowMap(), c2)); A.head.scale.setScalar(2.2); }
    else if (s === 'code') {
      // v33.3 개발자: 홀로그램 철사 껍질 2겹 · 둘레를 도는 코드 기호 4개 · 머리 위 터미널 창(명령을 타자 치고 <개발자 />) · 흘러나오는 코드 글자
      A.g = add(new THREE.Group());
      A.shell = [[1.2, 0, c0], [1.55, 1, c1]].map(([r, d, col]) => { const m = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(r, d)), new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); m.renderOrder = 7; A.g.add(m); return m; });
      A.orb = ['</>', '{ }', '=>', '01'].map((ch, i) => { const sp = spr(glyTex(ch), i % 2 ? c1 : c0); sp.scale.setScalar(0.7); A.g.add(sp); return sp; });
      A.tc = document.createElement('canvas'); A.tc.width = 512; A.tc.height = 176; A.termTex = new THREE.CanvasTexture(A.tc); A.termK = -1; A.t0 = G.time;
      A.term = add(spr(A.termTex, 0xffffff, true)); A.term.scale.set(2.9, 1.0, 1); A.term.renderOrder = 9;
      A.gly = [];
    }
    A.rib =ribbon(22, c0, c1, s === 'comet' ? 1.1 : 0.55, s === 'comet' ? 0.75 : 0.5, 0.5, s === 'smoke' ? 1 : 0.7);
    return A;
  }
  function detach(A) { if (!A) return; for (const o of A.list) kill(o); if (A.bone) kill(A.bone); if (A.rib) kill(A.rib.m); if (A.termTex) A.termTex.dispose(); if (A.gly) for (const q of A.gly) kill(q.s); }
  function styleStep(c, A, E, dt, t, pos, cam) {
    const s = A.s, ax = _d.copy(c.vel).multiplyScalar(-1); if (ax.lengthSq() < 1) ax.set(0, 1, 0); ax.normalize();
    const pul = 0.85 + 0.15 * Math.sin(t * 7); A.aura.position.copy(pos); A.aura.material.opacity = (A.own ? 0.3 : 0.75) * pul;
    // 날개: 등 뒤로 V 자로 들어 올리고 천천히 퍼덕임 (양쪽 대칭 — 왼쪽은 거울이라 각도에 k 를 곱함)
    if (A.w) for (const w of A.w) { const k = w.scale.x; w.rotation.set(0.12, 0.62 * k, (0.3 + Math.sin(t * 3.2) * 0.24) * k); }
    if (A.rings) { A.g.position.copy(pos); A.rings.forEach((m, i) => { m.rotation.x += dt * (0.9 + i * 0.5); m.rotation.y += dt * (0.6 - i * 0.35); }); }
    if (A.face) { _t.subVectors(pos, cam).normalize(); A.g.position.copy(pos).addScaledVector(_t, 0.9); A.g.lookAt(cam); A.face.rotation.z = t * 0.35; A.inner.rotation.z = -t * 1.4; const k = 0.8 + 0.2 * Math.sin(t * 4); A.face.material.opacity = 0.9 * k; }
    // 일식: 머리 위 뒤쪽 (카메라에서 보아 몸 뒤) — 몸을 가리지 않게 조금 올려 후광처럼
    if (A.cor) { _t.subVectors(pos, cam).normalize(); A.cor.position.copy(pos).addScaledVector(_t, 2.1).y += 1.0; A.dk.position.copy(pos).addScaledVector(_t, 2.05).y += 1.0; A.cor.material.rotation = t * 0.3; A.cor.scale.setScalar(3.6 + Math.sin(t * 5) * 0.22); }
    if (A.bl) { A.g.position.copy(pos); A.g.quaternion.setFromUnitVectors(UP, ax); A.bl.forEach((b, i) => { const a = t * 2.4 + i / 4 * TAU; b.position.set(Math.cos(a) * 1.3, 0.3, Math.sin(a) * 1.3); b.rotation.y = -a; }); }
    if (A.cr) { (c.rig && cam.distanceToSquared(pos) < 6400 ? c.rig.head.getWorldPosition(A.cr.position) : A.cr.position.copy(pos)).add(_t.set(0, 0.62 + Math.sin(t * 3) * 0.06, 0)); A.crg.position.copy(A.cr.position); A.crg.material.opacity = 0.55 * pul; }
    if (A.gems) { A.g.position.copy(pos); A.g.quaternion.setFromUnitVectors(UP, ax); A.rg.forEach((m, i) => { m.rotation.set(Math.PI / 2 + (i ? -0.42 : 0.42) + Math.sin(t * 1.3 + i) * 0.16, (i ? 0.3 : -0.3), t * (i ? -0.8 : 0.5)); m.material.opacity = (i ? 0.45 : 0.7) * pul; });
      A.gems.forEach(([sp, co], i) => { const an = t * 2.1 + i / 6 * TAU; sp.position.set(Math.cos(an) * 1.45, Math.sin(an * 2 + t) * 0.35, Math.sin(an) * 1.45); co.position.copy(sp.position); sp.material.opacity = 0.75 + 0.25 * Math.sin(t * 6 + i); }); }
    if (A.head) { A.head.position.copy(pos); A.head.scale.setScalar(2.0 + Math.sin(t * 9) * 0.3); }
    if (A.shell) {
      A.g.position.copy(pos); const op = (A.own ? 0.1 : 0.42) * pul;
      A.shell[0].rotation.y += dt * 0.9; A.shell[0].rotation.z += dt * 0.35; A.shell[1].rotation.x -= dt * 0.55; A.shell[1].rotation.y -= dt * 0.25;
      A.shell[0].material.opacity = op; A.shell[1].material.opacity = op * 0.75;
      A.orb.forEach((o, i) => { const a = t * 1.7 + i / 4 * TAU; o.position.set(Math.cos(a) * 2.05, Math.sin(t * 2.3 + i * 1.7) * 0.45, Math.sin(a) * 2.05); o.material.opacity = A.own ? 0.5 : 0.95; });
      // 터미널 창: 머리 위 · 내 캐릭터는 카메라 오른쪽 위로 비켜 두고 5초 뒤 사라짐 (내려다보는 땅을 가리지 않게)
      const u = t - A.t0;
      if (A.own) { _t.subVectors(pos, cam); _s.crossVectors(_t, UP); if (_s.lengthSq() < 1e-6) _s.set(1, 0, 0); _s.normalize(); A.term.position.copy(pos).addScaledVector(_s, 2.3).y += 1.4; A.term.material.opacity = Math.max(0, Math.min(1, (5 - u) / 0.8)) * 0.85; A.term.scale.set(2.2, 0.76, 1); }
      else { A.term.position.copy(pos).y += 2.15; A.term.material.opacity = 0.95; A.term.scale.set(2.9, 1.0, 1); }
      A.term.visible = A.term.material.opacity > 0.01; if (A.term.visible) termDraw(A, E, u);
      // 흘러나온 코드 글자: 몸 속도를 물려받고 공기에 밀려 뒤처지며 흐려짐
      for (const q of A.gly) { if (q.a >= q.l) { q.s.visible = false; continue; } q.a += dt; const k = Math.min(1, q.a / q.l); q.v.multiplyScalar(Math.exp(-dt * 1.7)); q.s.position.addScaledVector(q.v, dt); q.s.scale.setScalar(q.z * Math.min(1, k * 8)); q.s.material.opacity = (A.own ? 0.6 : 1) * (1 - k); }
      // 몸 ↔ 기호를 잇는 데이터 번개 (다른 사람 화면)
      if (!A.own && K() && t > (A.boltT || 0)) { A.boltT = t + 0.7 + Math.random() * 0.5; const o = A.orb[(Math.random() * 4) | 0]; K().bolt(pos.clone(), pos.clone().add(o.position), { c: E.c[0], c2: E.c[1] }, 0.22); }
    }
    // 입자 (카메라 바로 앞에는 뿌리지 않음)
    if (cam.distanceToSquared(pos) < 9) return;
    // 입자는 몸 속도의 대부분을 물려받고 공기에 밀려 천천히 뒤처짐 → 몸 바로 뒤로 짙게 흘러나감 (속도 0 으로 두면 초속 50m 낙하에 띄엄띄엄 흩어짐)
    const far = cam.distanceToSquared(pos) > 120 * 120, rate = far ? 20 : s === 'vault' ? 60 : s === 'smoke' || s === 'fire' || s === 'sparks' ? 75 : 50, iv = A.own ? 0.62 : 0.78;
    A.acc = (A.acc || 0) + dt * rate; const Q = P(), j = (k) => (Math.random() - 0.5) * k, bv = c.vel;
    const EV = (vx, vy, vz, col, sz, life, o) => EM(Q, _p, bv.x * iv + vx, bv.y * iv + vy, bv.z * iv + vz, col, sz, life, o);
    while (A.acc >= 1) {
      A.acc -= 1; _p.copy(pos).add(_t.set(j(1.0), j(1.0), j(1.0)));
      switch (s) {
        case 'fire': EV(j(2.5), j(2.5) + 2, j(2.5), Math.random() < 0.7 ? pk(E) : 0xffe2a0, 0.6 + Math.random() * 0.3, 0.6, { grow: 1.8, drag: 2.2, so: 0.35 }); break;
        case 'smoke': EV(j(2), j(2), j(2), pk(E), 0.9, 1.3, { grow: 2.6, drag: 2, a: 0.45, so: 1 }); break;
        case 'sparks': EV(j(16), j(16), j(16), Math.random() < 0.75 ? pk(E) : 0xc9ced4, Math.random() < 0.3 ? 0.24 : 0.13, 0.5, { drag: 2.6, sq: Math.random() < 0.3, so: 0.3 }); break;
        case 'glitch': _p.add(_t.set(j(1.6), j(1.6), j(1.6))); EV(0, 0, 0, pk(E), 0.3 + Math.random() * 0.35, 0.35, { sq: true, so: 0.7, drag: 3 }); break;
        case 'crown': EV(j(5), j(5), j(5), pk(E), 0.22, 1.1, { sq: true, drag: 2, g: -2, so: 0.7 }); break;
        case 'vault': EV(j(3), j(3), j(3), Math.random() < 0.55 ? 0xffd98a : GEM6[(Math.random() * 6) | 0], Math.random() < 0.25 ? 0.2 : 0.12, 0.9, { sq: Math.random() < 0.6, drag: 2, so: 0.5 }); break;
        case 'code': EV(j(5), j(5), j(5), pk(E), 0.15, 0.45, { drag: 2.6, so: 0.4 }); break;
        default: EV(j(3), j(3), j(3), pk(E), s === 'comet' ? 0.4 : 0.28, 0.8, { grow: 0.8, drag: 2, so: 0.25 });
      }
    }
    // v33.3 개발자: 코드 글자 줄기 (초당 20개 · 26개를 돌려 씀 · 멀면 없음)
    if (s === 'code' && !far) {
      A.gAcc = (A.gAcc || 0) + dt * 20;
      while (A.gAcc >= 1) {
        A.gAcc -= 1; let q = A.gly.find((x) => x.a >= x.l);
        if (!q && A.gly.length < 26) { q = { s: spr(glyTex('0'), 0xffffff), v: new THREE.Vector3(), a: 1, l: 1, z: 0.4 }; q.s.renderOrder = 8; scene.add(q.s); A.gly.push(q); }
        if (!q) break;
        q.s.material.map = glyTex(GLY[(Math.random() * GLY.length) | 0]); q.s.material.color.setHex(pk(E)); q.s.position.copy(pos).add(_t.set(j(1.5), j(1.5), j(1.5)));
        q.v.set(bv.x * iv + j(3), bv.y * iv + j(3), bv.z * iv + j(3)); q.a = 0; q.l = 0.7 + Math.random() * 0.5; q.z = 0.38 + Math.random() * 0.34; q.s.visible = true; q.s.scale.setScalar(0.001);
      }
    }
  }
  // ---------- 순간 효과 ----------
  const gp0 = (p) => ({ x: p.x, y: p.y, z: p.z, n: UP });
  function burst(p, E, n, sp, life, size) { const Q = P(); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, e = (Math.random() - 0.5) * 1.4, v = sp * (0.6 + Math.random() * 0.4); EM(Q, p, Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v, Math.sin(a) * Math.cos(e) * v, pk(E), size, life, { drag: 2.2, grow: 0.6 }); } }
  function onJump(c, E) {
    const p = c.root.position.clone().add(_t.set(0, 0.8, 0)), k = K();
    if (k) { k.glow(p, E.c[2], 11, 0.7); k.ring(gp0(p), E.c[0], 10, 1.0); k.ring(gp0(p), E.c[1], 6, 0.8, null, 0.12); }
    burst(p, E, 60, 22, 0.9, 0.35);
    if (STY[E.id] === 'code') {
      // v33.3 개발자: '컴파일' — 철사 상자 두 개가 비틀며 커지고 코드 글자가 사방으로 터짐
      for (const [col, rot, d] of [[E.c[0], 0, 0.75], [E.c[1], 0.8, 0.95]]) {
        const b = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
        b.position.copy(p); b.rotation.set(rot, rot * 0.6, 0); fxAdd(b, d, (u) => { const e = 1 - Math.pow(1 - u, 3); b.scale.setScalar(0.8 + e * 11); b.rotation.y = rot + e * 1.6; b.material.opacity = 1 - u; });
      }
      glyBurst(p, E, c.isPlayer ? 18 : 30, 16);
    }
    if (typeof Audio !== 'undefined' && Audio.dropFx) Audio.dropFx('ejump', p, c.isPlayer);
    if (c.isPlayer && typeof HUD !== 'undefined') HUD.toast(`「${PartyFx.nameOf(E)}」 강하`, 'info');
  }
  function onChute(c, E, cam) {
    const p = c.root.position.clone().add(_t.set(0, 3.4, 0)), k = K(), near = cam.distanceToSquared(p) < 200 * 200;
    if (k && near) k.ring(gp0(p), 0xffffff, E ? 5 : 3.2, 0.55);
    if (near) { const Q = P(); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; EM(Q, p, Math.cos(a) * 6, -1, Math.sin(a) * 6, 0xf4f6f8, 0.5, 0.55, { drag: 3, grow: 1.6, a: 0.45, so: 0.8 }); } }
    if (E) { if (k) k.glow(p, E.c[0], 8, 0.6); burst(p, E, 40, 12, 1.0, 0.3); }
    if (typeof Audio !== 'undefined' && Audio.dropFx) Audio.dropFx(E ? 'echute' : 'chute', p, c.isPlayer);
  }
  function onLand(c, E, cam) {
    const p = c.root.position, near = cam.distanceToSquared(p) < 150 * 150; if (!near) return;
    const k = K(), gp = k ? k.ground(p.x, p.y, p.z) : gp0(p), wet = p.y < WATER_Y + 0.2, Q = P();
    const dc = wet ? 0xe4f2fa : 0xc9b694;   // 흙먼지 (물이면 물보라) — so 1: 덮어 그려 밝은 땅에서도 보이게
    _p.set(p.x, p.y + 0.2, p.z); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + Math.random() * 0.3, v = 3.2 + Math.random() * 2.6; EM(Q, _p, Math.cos(a) * v, 0.5 + Math.random() * 1.2, Math.sin(a) * v, dc, 0.55, 0.85, { drag: 2.8, grow: 1.8, a: 0.42, so: 1 }); }
    if (!E) return;
    // 빛기둥은 멀리서 볼 때만 (바로 위 카메라는 기둥 속에 들어가 화면이 물듦)
    if (k) { k.ring(gp, E.c[0], 8.5, 1.0); k.ring(gp, E.c[1], 5, 0.8, null, 0.12); if (!wet && cam.distanceToSquared(p) > 14 * 14) k.pillar(gp, E.c[0], 1.1, 18, 1.5); k.glow(_p.set(p.x, p.y + 1, p.z), E.c[2], 7, 0.6); }
    if (STY[E.id] === 'vault') { _p.set(p.x, p.y + 0.3, p.z); for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, v = 2.5 + Math.random() * 3; EM(Q, _p, Math.cos(a) * v, 3 + Math.random() * 5, Math.sin(a) * v, i % 3 ? 0xffd98a : GEM6[i % 6], 0.16, 1.2, { sq: true, g: -9, drag: 0.8, so: 0.7 }); } if (k) k.ring(gp, GEM6[(Math.random() * 6) | 0], 3.2, 0.7, null, 0.2); }   // v33.1 금화 같은 금빛 비 + 등급 색 고리
    _p.set(p.x, p.y + 0.5, p.z); for (let i = 0; i < 40; i++) { const a = Math.random() * TAU, v = 4 + Math.random() * 6; EM(Q, _p, Math.cos(a) * v, 4 + Math.random() * 8, Math.sin(a) * v, pk(E), 0.3, 1.1, { drag: 1.4, g: -6 }); }
    if (STY[E.id] === 'code') {
      // v33.3 개발자 착지: 바닥에 홀로그램 격자 두 장이 퍼지고 · 코드 글자 분수 · '✓ deployed 200' 창이 떠오름
      const y = wet ? WATER_Y + 0.06 : p.y + 0.06;
      for (const [col, rot, d, sz] of [[E.c[0], 0, 1.2, 11], [E.c[1], Math.PI / 4, 1.0, 7]]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), addM(gridTex(), col)); m.position.set(p.x, y, p.z); m.rotation.y = rot; m.renderOrder = 7;
        fxAdd(m, d, (u) => { const e = 1 - Math.pow(1 - u, 2.5); m.scale.setScalar(1 + e * sz); m.material.opacity = 0.95 * (1 - u); });
      }
      glyBurst(_p.set(p.x, p.y + 0.6, p.z), E, c.isPlayer ? 16 : 26, 5, 9);
      const ok = spr(okTex(), 0xffffff, true); ok.renderOrder = 9; const x0 = p.x, y0 = p.y + 2.4, z0 = p.z;
      fxAdd(ok, 1.8, (u) => { ok.position.set(x0, y0 + u * 1.4, z0); ok.scale.set(2.2, 0.55, 1).multiplyScalar(u < 0.12 ? u / 0.12 : 1); ok.material.opacity = u > 0.7 ? (1 - u) / 0.3 : 1; });
    }
    if (typeof Audio !== 'undefined' && Audio.dropFx) Audio.dropFx('eland', p, c.isPlayer);
  }
  // ---------- 매 프레임 ----------
  function update(dt) {
    if (!scene || !G.camera || scene !== G.scene) return;
    const cam = G.camera.position, t = G.time, vc = G.viewChar ? G.viewChar() : G.player, nhMax = SETTINGS.quality === 'low' ? 6 : 16; let nh = 0;
    for (let i = FXL.length - 1; i >= 0; i--) { const f = FXL[i], u = Math.min(1, (t - f.t0) / f.dur); f.upd(u); if (u >= 1) { kill(f.o); FXL.splice(i, 1); } }
    for (const c of CHARS) {
      const m = c.alive ? c.mode : 'dead'; let S = ST.get(c);
      if (!S) { if (m !== 'plane' && m !== 'fall' && m !== 'chute') continue; S = { m, E: null, A: null, hands: null }; ST.set(c, S); }
      if (m !== S.m) {
        const E = entOf(c);
        if (S.m === 'plane' && (m === 'fall' || m === 'chute')) { NS.jump++; if (E && !S.A) { S.A = attach(c, E); onJump(c, E); } }
        if (m === 'chute' && S.m === 'fall') { NS.chute++; onChute(c, E, cam); }
        if (m === 'ground' && (S.m === 'fall' || S.m === 'chute')) { NS.land++; onLand(c, E, cam); }
        S.m = m;
      }
      const air = (m === 'fall' || m === 'chute') && c.root.visible;
      if (!air) { if (S.A) { detach(S.A); S.A = null; } if (S.hands) { for (const R of S.hands) kill(R.m); S.hands = null; } if (m !== 'plane') ST.delete(c); continue; }
      const pos = core(c, _b, cam), d2 = cam.distanceToSquared(pos);
      // 손끝 비행운: 자유낙하 중 · 160m 안 · 16명까지 (낮음 품질은 6명)
      if (m === 'fall' && d2 < 160 * 160 && nh < nhMax && c.rig) {
        nh++; if (!S.hands) S.hands = [ribbon(16, 0xffffff, 0xcfe0ff, 0.15, 0.42, 0.4, 0.35), ribbon(16, 0xffffff, 0xcfe0ff, 0.15, 0.42, 0.4, 0.35)];
        const E = S.A ? entOf(c) : null;
        if (E) for (const R of S.hands) { R.c0.setHex(E.c[2]); R.c1.setHex(E.c[0]); }
        ribPush(S.hands[0], c.rig.armL.hand.getWorldPosition(_a), dt); ribPush(S.hands[1], c.rig.armR.hand.getWorldPosition(_a), dt);
        const hk = 0.5 * Math.min(1, (160 - Math.sqrt(d2)) / 50); for (const R of S.hands) ribDraw(R, cam, hk);
      } else if (S.hands) { for (const R of S.hands) kill(R.m); S.hands = null; }
      if (S.A) {
        const E = entOf(c), k = m === 'chute' ? 0.55 : 1; S.A.own = c === vc;
        ribPush(S.A.rib, pos, dt); ribDraw(S.A.rib, cam, k * (S.A.own ? 0.4 : 0.85));
        styleStep(c, S.A, E, dt * k, t, pos, cam);
      }
    }
    for (const [c] of ST) if (!CHARS.includes(c)) { const S = ST.get(c); if (S.A) detach(S.A); if (S.hands) for (const R of S.hands) kill(R.m); ST.delete(c); }
    windStep(dt, vc, cam);
  }
  function init(sc) { reset(); scene = sc; wind = makeWind(); }
  function reset() { for (const f of FXL) kill(f.o); FXL.length = 0; for (const [, S] of ST) { if (S.A) detach(S.A); if (S.hands) for (const R of S.hands) kill(R.m); } ST.clear(); if (wind) kill(wind.m); wind = null; scene = null; wk = 0; }
  // 시험용: 캐릭터에 칭호 연출을 강제로 (id 없으면 원래대로)
  function force(c, id) { c._dfE = id && typeof PartyFx !== 'undefined' ? PartyFx.ENT.find((e) => e.id === id) || null : undefined; }
  return { init, reset, update, force, STY, get live() { return ST.size; }, get stats() { return { ...NS }; } };
})();
