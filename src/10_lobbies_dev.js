// ============================================================
// 10_lobbies_dev.js — 로비 화면 「개발자 실험실」 (v30 · 개발자·부개발자 전용 — 파티원은 방장이 쓰면 함께 봄)
//  · 게임의 "무대 뒤": 어두운 빈 공간 · 빛나는 격자 바닥(셰이더 — 1m·5m 칸 · 빨강 X축/파랑 Z축 · 원점에서 퍼지는 고리)
//  · 커다란 이동 기즈모(X·Y·Z 화살표 · 평면 손잡이 · 회전 고리) · 원점 표시 고리
//  · 오른쪽 뒤(주인공 자리): 돌림판 위 와이어프레임 UAZ(진짜 차량 모델 — 재질만 이 로비 것으로 바꿔 끼움) + 경계 상자 · 치수표 · 스캔 빛
//  · 시험용 소품: UV 체커 상자(돌면 AABB 가 따라 커짐) · 체커 공 · 노멀 색 매듭 · 와이어 이십면체 · 캐릭터 충돌 캡슐
//  · 떠 있는 홀로그램 창: 지어낸 코드가 타이핑되며 올라감 · 실제 FPS/드로우콜/삼각형/카메라 좌표 · 콘솔 로그
//  · 떨어지는 데이터 줄기(점 셰이더 — CPU 갱신 없음) · 다시 만들어지는 와이어 지형 · 떠오르는 복셀 · 「DEV BUILD · 개발자 전용」 간판 · 출입 제한 띠
// ============================================================
LOBBIES.dev.desc = '개발자 전용 · 격자 실험실 · 와이어프레임 차량 · 디버그 화면';
const DevLobby = (() => {
  const PU = 0xc084fc, CY = 0x3ae8ff, add = THREE.AdditiveBlending;
  const FONT = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif', MONO = 'Consolas,"D2Coding","Courier New",monospace';
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const holo = (t, o = 1) => new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: o, blending: add, depthWrite: false, side: THREE.DoubleSide });

  // ---------- 격자 바닥 셰이더 ----------
  const GRID_VS = 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
  const GRID_FS = [
    'uniform float t; uniform vec3 fogC, cA, cB; varying vec3 vW;',
    'float grid(vec2 p, float s, float w){ vec2 q = p / s, g = abs(fract(q - 0.5) - 0.5) / fwidth(q); return 1.0 - min(min(g.x, g.y) / w, 1.0); }',
    'void main(){ vec2 p = vW.xz; float r = length(p);',
    ' float l1 = grid(p, 1.0, 1.0), l5 = grid(p, 5.0, 1.6), l25 = grid(p, 0.25, 0.8) * (1.0 - smoothstep(4.0, 9.0, r));',
    ' float ax = 1.0 - min(abs(p.y) / (fwidth(p.y) * 2.2), 1.0), az = 1.0 - min(abs(p.x) / (fwidth(p.x) * 2.2), 1.0);',
    ' float ring = smoothstep(1.4, 0.0, abs(r - mod(t * 7.0, 70.0)));',
    ' vec3 c = vec3(0.018, 0.012, 0.04) + cB * l25 * 0.12 + cB * l1 * 0.32 + mix(cB, cA, 0.5 + 0.5 * sin(r * 0.18 - t * 1.3)) * l5 * 0.85;',
    ' c += cA * ring * (0.18 + l1 * 1.4 + l5 * 0.6) + cB * 0.06 * exp(-r * 0.12);',
    ' c = mix(c, vec3(1.0, 0.22, 0.28), ax * 0.85); c = mix(c, vec3(0.25, 0.5, 1.0), az * 0.85);',
    ' c = mix(c, fogC, smoothstep(12.0, 72.0, r)); gl_FragColor = vec4(c, 1.0); }',
  ].join('\n');

  // ---------- 떨어지는 데이터 줄기 (점 셰이더: 글자 칸 고정 · 머리가 내려가며 꼬리가 빛남 · 글자는 저절로 바뀜) ----------
  const RAIN_VS = [
    'attribute float g; attribute float ph; attribute float sp; uniform float t, scale, H; varying float vB; varying float vG; varying float vF;',
    'void main(){ float head = H - mod(t * sp + ph, H + 6.0), d = position.y - head; vB = d >= 0.0 ? max(0.0, 1.0 - d / 5.5) : (d > -0.5 ? 1.0 : 0.0);',
    ' vG = mod(g + floor(t * (1.5 + sp) + ph * 3.0), 16.0); vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = 1.0 - smoothstep(22.0, 70.0, -mv.z);',
    ' gl_PointSize = 0.55 * scale / -mv.z; gl_Position = projectionMatrix * mv; }',
  ].join('\n');
  const RAIN_FS = [
    'uniform sampler2D map; uniform vec3 cA, cB; varying float vB; varying float vG; varying float vF;',
    'void main(){ if (vB < 0.02) discard; vec2 cell = vec2(mod(vG, 4.0), floor(vG / 4.0)); vec2 uv = vec2((cell.x + gl_PointCoord.x) / 4.0, 1.0 - (cell.y + gl_PointCoord.y) / 4.0);',
    ' float a = texture2D(map, uv).a; vec3 c = mix(cB, cA, vB) * vB + vec3(0.6) * step(0.97, vB); gl_FragColor = vec4(c * a * vF * 1.4, 1.0); }',
  ].join('\n');
  function glyphTex() { const c = cv(256, 256), g = c.getContext('2d'), G = '01ㄱ7AFㄷ{};=<>#ㅁ$'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 48px ' + MONO; for (let i = 0; i < 16; i++) g.fillText(G[i], (i % 4) * 64 + 32, Math.floor(i / 4) * 64 + 34); return new THREE.CanvasTexture(c); }

  // UV 시험 격자: 8×8 칸 · 칸마다 색상 바뀜 + 체커 + 좌표 글자 (A1 …)
  function checkerTex() {
    const c = cv(256, 256), g = c.getContext('2d');
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const h = (x * 45 + y * 20) % 360, dk = (x + y) % 2; g.fillStyle = `hsl(${h},70%,${dk ? 32 : 55}%)`; g.fillRect(x * 32, y * 32, 32, 32); g.fillStyle = dk ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.75)'; g.font = '700 11px ' + MONO; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ABCDEFGH'[x] + (8 - y), x * 32 + 16, y * 32 + 16); }
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(1, 1, 254, 254); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }
  // 글자 스프라이트 (축 이름·치수표)
  function label(text, col, w = 256, h = 64, size = 34) { const c = cv(w, h), g = c.getContext('2d'); g.font = '700 ' + size + 'px ' + MONO; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = col; g.shadowBlur = 10; g.fillStyle = col; g.fillText(text, w / 2, h / 2); g.shadowBlur = 0; g.fillStyle = '#fff'; g.globalAlpha = 0.5; g.fillText(text, w / 2, h / 2); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); s.userData.asp = w / h; return s; }
  // 홀로그램 창 테두리·머리줄 (캔버스 공통)
  function panelFrame(g, w, h, title, col) { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(20,10,40,0.55)'; g.fillRect(0, 0, w, h); g.strokeStyle = col; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4); g.fillStyle = col; g.globalAlpha = 0.35; g.fillRect(2, 2, w - 4, 26); g.globalAlpha = 1; g.font = '700 15px ' + MONO; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(title, 12, 15); for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(w - 18 - i * 16, 15, 4.5, 0, TAU); g.fillStyle = ['#ff5f7a', '#ffd25f', '#5fffa0'][i]; g.fill(); } g.fillStyle = 'rgba(255,255,255,0.04)'; for (let y = 30; y < h; y += 3) g.fillRect(2, y, w - 4, 1); }

  // 지어낸 코드 (구문 색: 키워드 보라 · 문자열 초록 · 숫자 주황 · 주석 회색)
  const CODE = [
    '// 10_lobbies.js — 로비 화면 무대 뒤', 'const LAB = { seed: 0x5f3a, grid: 1.0 };', '', 'function dropCrate(seed, x, z) {', '  const R = mulberry32(seed ^ 0x2c1b);', "  const tier = R() < 0.08 ? 'epsilon' : 'ultra';", '  spawnLoot(x, groundAt(x, z), z, tier);', '  return { tier, t: now() };', '}', '',
    'zone.shrink(phase, { dps: 1 + phase * 0.5 });', 'for (const b of bots) b.think(dt);   // 봇 생각', 'if (player.hp <= 0) knock(player);', "veh.wire = true;   // 실험실: 와이어", 'const box = new Box3().setFromObject(uaz);', "debug.log('aabb', box.getSize(v));", '',
    'function shade(p) {', '  const n = noise2(p.x * 0.07, p.z * 0.07);', '  return lerp(0.2, 1.0, n * n);', '}', 'renderer.render(scene, camera);', "build('v30-dev').then(ship);   // 아직!", '',
  ];
  const TOK = /(\/\/.*$|'[^']*'|\b(?:const|let|function|return|for|of|if|new|then)\b|\b0x[0-9a-f]+\b|\b\d+(?:\.\d+)?\b)/g;
  function codeLine(g, s, x, y) { let px = x; const parts = s.split(TOK); for (const p of parts) { if (!p) continue; g.fillStyle = p.startsWith('//') ? '#7a7a9a' : p[0] === "'" ? '#7dffa8' : /^(const|let|function|return|for|of|if|new|then)$/.test(p) ? '#d39bff' : /^(0x|\d)/.test(p) ? '#ffb26b' : '#e8e4ff'; g.fillText(p, px, y); px += g.measureText(p).width; } return px; }
  const LOG = ['[net] 파티 동기화 ok · 14ms', '[world] seed 0x3fa1c2 · 8km 생성 1.8s', '[bot] brain ×24 준비', '[gfx] 셰이더 캐시 44개', '[dev] 핫 리로드: 10_lobbies.js', '[warn] 상자 겹침 -0.02m → 보정', '[audio] 합성 음원 128개', '[zone] 3단계 · 반지름 420m', '[eco] 상자 확률표 검증 ok', '[net] 핑 23ms · 손실 0%', '[gfx] 드로우콜 줄이기: 합침 ×12', '[test] 77/77 통과'];

  function build(sc, ctx) {
    const root = new THREE.Group(), low = SETTINGS.quality === 'low', R = mulberry32(5150);
    const add3 = (o, x, y, z, par = root) => { o.position.set(x, y, z); par.add(o); return o; };
    const basic = (col, o) => new THREE.MeshBasicMaterial(Object.assign({ color: col }, o || {}));
    const fogC = new THREE.Color(0x0a0616), cA = new THREE.Color(CY), cB = new THREE.Color(PU);
    const upd = [];   // 매 프레임 갱신 목록

    // ── 격자 바닥 (받침 아래까지 덮음)
    const gridU = { t: { value: 0 }, fogC: { value: fogC }, cA: { value: cA }, cB: { value: new THREE.Color(0x8a4ae8) } };
    const grid = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.ShaderMaterial({ uniforms: gridU, vertexShader: GRID_VS, fragmentShader: GRID_FS, extensions: { derivatives: true } })); grid.rotation.x = -Math.PI / 2; root.add(grid);
    // 원점 고리: 눈금 + 글자 (천천히 돎)
    { const c = cv(512, 512), g = c.getContext('2d'); g.translate(256, 256); g.strokeStyle = '#3ae8ff'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 222, 0, TAU); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 246, 0, TAU); g.stroke();
      for (let i = 0; i < 120; i++) { const a = i / 120 * TAU, l = i % 10 ? 8 : 20; g.beginPath(); g.moveTo(Math.cos(a) * 224, Math.sin(a) * 224); g.lineTo(Math.cos(a) * (224 + l), Math.sin(a) * (224 + l)); g.stroke(); }
      g.fillStyle = '#c084fc'; g.font = '700 15px ' + MONO; g.textAlign = 'center'; for (const [a, s] of [[0, 'ORIGIN (0, 0, 0)'], [Math.PI / 2, 'SPAWN_LOBBY'], [Math.PI, 'Y-UP · 1u = 1m'], [-Math.PI / 2, 'NODE #0001']]) { g.save(); g.rotate(a); g.fillText(s, 0, -232); g.restore(); }
      const m = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 5.9), holo(new THREE.CanvasTexture(c), 0.9)); m.rotation.x = -Math.PI / 2; add3(m, 0, 0.015, 0); upd.push((dt, t) => { m.rotation.z = t * 0.06; m.material.opacity = 0.7 + 0.2 * Math.sin(t * 1.7); }); }

    // ── 이동 기즈모 (왼쪽 뒤): 축 화살표 · 평면 손잡이 · 회전 고리 · 축 이름
    const gz = add3(new THREE.Group(), -3.4, 0.05, -8.6); gz.rotation.y = 0.25; gz.scale.setScalar(0.8);
    { const shaft = new THREE.CylinderGeometry(0.07, 0.07, 3.2, 10), head = new THREE.ConeGeometry(0.24, 0.6, 14), A = [[0xff3a4a, 'X', [0, 0, -Math.PI / 2], [1, 0, 0]], [0x4aff6a, 'Y', [0, 0, 0], [0, 1, 0]], [0x3a7aff, 'Z', [Math.PI / 2, 0, 0], [0, 0, 1]]];
      for (const [col, n, rot, d] of A) { const m = basic(col); const s = new THREE.Mesh(shaft, m); s.rotation.set(...rot); add3(s, d[0] * 1.6, d[1] * 1.6, d[2] * 1.6, gz); const h = new THREE.Mesh(head, m); h.rotation.set(...rot); add3(h, d[0] * 3.5, d[1] * 3.5, d[2] * 3.5, gz); const L = label(n, '#' + col.toString(16).padStart(6, '0'), 64, 64, 46); L.scale.setScalar(0.7); add3(L, d[0] * 4.15, d[1] * 4.15 + (n === 'Z' ? 0.45 : 0), d[2] * 4.15, gz); }
      add3(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), basic(0xffffff)), 0, 0, 0, gz);
      const pg = new THREE.PlaneGeometry(0.75, 0.75); for (const [col, rx, ry, p] of [[0xffe04a, 0, 0, [0.6, 0.6, 0]], [0xff4ad8, -Math.PI / 2, 0, [0.6, 0, 0.6]], [0x3ae8ff, 0, Math.PI / 2, [0, 0.6, 0.6]]]) { const m = new THREE.Mesh(pg, basic(col, { transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })); m.rotation.set(rx, ry, 0); add3(m, ...p, gz); }
      const rg = new THREE.TorusGeometry(2.35, 0.025, 6, 72); const rings = [[0xff3a4a, [0, Math.PI / 2, 0]], [0x4aff6a, [Math.PI / 2, 0, 0]], [0x3a7aff, [0, 0, 0]]].map(([col, r]) => { const m = new THREE.Mesh(rg, basic(col, { transparent: true, opacity: 0.3, depthWrite: false })); m.rotation.set(...r); return add3(m, 0, 0, 0, gz); });
      upd.push((dt, t) => { for (let i = 0; i < 3; i++) rings[i].material.opacity = 0.18 + 0.22 * Math.max(0, Math.sin(t * 1.2 - i * 2.1)); });
    }

    // ── 돌림판 위 와이어프레임 UAZ + 경계 상자 · 치수표 · 스캔 빛 (오른쪽 뒤)
    const tt = add3(new THREE.Group(), 6.2, 0, -8.8);
    { const plate = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.4, 0.14, 48), new THREE.MeshStandardMaterial({ color: 0x15121f, metalness: 0.6, roughness: 0.35 })); plate.receiveShadow = true; add3(plate, 0, 0.07, 0, tt);
      const rimM = basic(PU, { transparent: true, opacity: 0.9, blending: add, depthWrite: false }), rim = new THREE.Mesh(new THREE.RingGeometry(3.28, 3.38, 64), rimM); rim.rotation.x = -Math.PI / 2; add3(rim, 0, 0.145, 0, tt); upd.push((dt, t) => { rimM.opacity = 0.6 + 0.35 * Math.sin(t * 2.3); }); }
    const spin = add3(new THREE.Group(), 0, 0.14, 0, tt);
    let dims = '', tris = 0;
    try {
      const u = VehModels.instance('uaz'), wire = basic(CY, { wireframe: true, transparent: true, opacity: 0.55, blending: add, depthWrite: false }), ghost = basic(0x1a0a36, { transparent: true, opacity: 0.55, depthWrite: false });
      // 재질은 바꿔 끼우기만 (공유 재질을 고치지 않음) · 안쪽은 어두운 반투명 → 선이 뒤엉켜 보이지 않게
      const ms = []; u.root.traverse((o) => { if (o.isMesh) ms.push(o); }); for (const o of ms) { const gi = o.geometry.index; tris += (gi ? gi.count : o.geometry.attributes.position.count) / 3; o.material = ghost; o.castShadow = false; o.renderOrder = 1; const w = new THREE.Mesh(o.geometry, wire); w.renderOrder = 2; o.add(w); }
      u.root.rotation.y = 0; spin.add(u.root);
      const bb = new THREE.Box3().setFromObject(u.root), sz = bb.getSize(new THREE.Vector3()), ce = bb.getCenter(new THREE.Vector3());
      const box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(sz.x + 0.1, sz.y + 0.1, sz.z + 0.1)), new THREE.LineBasicMaterial({ color: 0xffe04a, transparent: true, opacity: 0.85 })); add3(box, ce.x, ce.y, ce.z, spin);
      // 모서리 점
      const cg = new THREE.BoxGeometry(0.09, 0.09, 0.09), cm = basic(0xffe04a); for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz2 of [-1, 1]) add3(new THREE.Mesh(cg, cm), ce.x + sx * (sz.x + 0.1) / 2, ce.y + sy * (sz.y + 0.1) / 2, ce.z + sz2 * (sz.z + 0.1) / 2, spin);
      dims = `${sz.z.toFixed(2)} × ${sz.x.toFixed(2)} × ${sz.y.toFixed(2)} m`;
      // 스캔 빛: 차 길이를 따라 앞뒤로 지나가는 얇은 판 (테두리 밝게 · 안은 옅은 격자)
      const sc2 = cv(128, 64), sg = sc2.getContext('2d'); sg.fillStyle = 'rgba(255,255,255,0.12)'; sg.fillRect(0, 0, 128, 64); sg.fillStyle = 'rgba(255,255,255,0.25)'; for (let x = 0; x < 128; x += 16) sg.fillRect(x, 0, 1, 64); for (let y = 0; y < 64; y += 16) sg.fillRect(0, y, 128, 1); sg.strokeStyle = '#fff'; sg.lineWidth = 4; sg.strokeRect(2, 2, 124, 60);
      const scan = new THREE.Mesh(new THREE.PlaneGeometry(sz.x + 0.6, sz.y + 0.5), holo(new THREE.CanvasTexture(sc2), 0.5)); scan.rotation.y = 0; scan.material.color.setHex(PU); add3(scan, ce.x, ce.y, ce.z, spin);
      upd.push((dt, t) => { const k = Math.sin(t * 0.8); scan.position.z = ce.z + k * (sz.z / 2 + 0.2); scan.material.opacity = 0.35 + 0.15 * Math.abs(Math.cos(t * 0.8)); wire.opacity = 0.42 + 0.13 * Math.sin(t * 3.1); });
    } catch (e) { console.warn('실험실 차량 생략', e); }
    upd.push((dt) => { spin.rotation.y += dt * 0.22; });
    const tag = label('VEH_UAZ · LOD0 · ' + Math.round(tris).toLocaleString() + ' tris', '#ffe04a', 512, 64, 28); tag.scale.set(4.2, 0.52, 1); add3(tag, 6.2, 3.0, -8.8);
    const tag2 = label(dims || 'uaz.mesh', '#c084fc', 512, 64, 26); tag2.scale.set(3.4, 0.42, 1); add3(tag2, 6.2, 2.6, -8.8);

    // ── 시험용 소품: UV 체커 상자(AABB 따라감) · 체커 공 · 노멀 색 매듭 · 와이어 이십면체 · 충돌 캡슐
    const ck = checkerTex(), ckM = new THREE.MeshLambertMaterial({ map: ck, emissive: 0xffffff, emissiveMap: ck, emissiveIntensity: 0.28 });
    const unitBox = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), aabbM = new THREE.LineBasicMaterial({ color: 0x5fffa0, transparent: true, opacity: 0.8 });
    // AABB: 돌아간 물체의 축 정렬 경계 = 회전 행렬 성분 절댓값 × 반 크기 (매 프레임 새로 만들지 않고 비율만)
    const aabb = (obj, hx, hy, hz) => { const L = new THREE.LineSegments(unitBox, aabbM); root.add(L); return () => { L.position.copy(obj.position); const e = obj.matrixWorld.elements; L.scale.set(2 * (Math.abs(e[0]) * hx + Math.abs(e[4]) * hy + Math.abs(e[8]) * hz), 2 * (Math.abs(e[1]) * hx + Math.abs(e[5]) * hy + Math.abs(e[9]) * hz), 2 * (Math.abs(e[2]) * hx + Math.abs(e[6]) * hy + Math.abs(e[10]) * hz)); }; };
    const cube = add3(ctx.mesh(new THREE.BoxGeometry(0.72, 0.72, 0.72), ckM, 0, 0, 0), 2.2, 2.15, -4.8), cubeA = aabb(cube, 0.36, 0.36, 0.36);
    const ped = add3(ctx.mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.6, 20), new THREE.MeshStandardMaterial({ color: 0x1c1830, metalness: 0.5, roughness: 0.4 }), 0, 0, 0), 2.3, 0.3, -6.4);
    const ball = add3(ctx.mesh(new THREE.SphereGeometry(0.55, 24, 16), ckM, 0, 0, 0), 2.3, 1.18, -6.4);
    const knot = add3(new THREE.Mesh(new THREE.TorusKnotGeometry(0.5, 0.16, 96, 12), new THREE.MeshNormalMaterial()), -4.6, 2.3, -6.8);
    const ico = add3(new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 1), basic(0xff4ad8, { wireframe: true })), 11, 2.4, -13), icoIn = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), new THREE.MeshNormalMaterial({ flatShading: true })); ico.add(icoIn); const icoA = aabb(ico, 0.8, 0.8, 0.8);
    { const cap = add3(new THREE.Group(), -4.5, 0, -4.4), cm = basic(0x5fffa0, { wireframe: true, transparent: true, opacity: 0.55 }); add3(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1.1, 14, 3, true), cm), 0, 0.9, 0, cap); const hs = new THREE.SphereGeometry(0.35, 14, 6, 0, TAU, 0, Math.PI / 2); add3(new THREE.Mesh(hs, cm), 0, 1.45, 0, cap); const lo = add3(new THREE.Mesh(hs, cm), 0, 0.35, 0, cap); lo.rotation.x = Math.PI; const L = label('PLAYER_COLLIDER · r0.35 h1.8', '#5fffa0', 512, 64, 24); L.scale.set(2.6, 0.32, 1); add3(L, 0, 2.15, 0, cap); }
    upd.push((dt, t) => { cube.rotation.x += dt * 0.5; cube.rotation.y += dt * 0.7; cube.position.y = 2.15 + Math.sin(t * 1.1) * 0.12; cube.updateMatrixWorld(); cubeA(); ball.rotation.y += dt * 0.4; knot.rotation.x += dt * 0.35; knot.rotation.y += dt * 0.5; knot.position.y = 2.3 + Math.sin(t * 0.9 + 1) * 0.15; ico.rotation.y += dt * 0.3; ico.rotation.z += dt * 0.2; ico.updateMatrixWorld(); icoA(); });

    // ── 홀로그램 창 3개 (캔버스를 가끔 다시 그림 — 코드 8Hz · 디버그 4Hz · 로그 2Hz)
    const panel = (w, h, pw, x, y, z, ry, col) => { const c = cv(w, h), t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, pw * h / w), holo(t, 0.95)); m.material.color.setHex(col); add3(m, x, y, z); m.rotation.y = ry; return { c, g: c.getContext('2d'), t, m, w, h }; };
    // 홀로그램 투사기: 바닥 원판 + 위로 퍼지는 빛
    const beamTex = (() => { const c = cv(32, 128), g = c.getContext('2d'), gr = g.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 128); return new THREE.CanvasTexture(c); })();
    const projector = (x, z, h, col) => { add3(ctx.mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.12, 16), new THREE.MeshStandardMaterial({ color: 0x1c1830, metalness: 0.6, roughness: 0.3 }), 0, 0, 0), x, 0.06, z); const d = new THREE.Mesh(new THREE.CircleGeometry(0.2, 16), basic(col)); d.rotation.x = -Math.PI / 2; add3(d, x, 0.125, z); const g = new THREE.CylinderGeometry(0.9, 0.18, h, 16, 1, true); g.translate(0, h / 2, 0); const b = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: beamTex, color: col, transparent: true, opacity: 0.16, blending: add, depthWrite: false, side: THREE.DoubleSide })); add3(b, x, 0.12, z); return b; };
    const PC = panel(512, 320, 3.2, 7.6, 4.4, -11, -0.3, 0xffffff), PS = panel(512, 320, 2.3, -2.2, 4.15, -8.5, 0.12, 0xffffff), PL = panel(512, 288, 2.4, -6.0, 2.4, -5.6, 0.55, 0xffffff);
    const PANELS = [PC, PS, PL], beams = [projector(7.6, -11, 3.3, CY), projector(-2.2, -8.5, 3.4, PU), projector(-6.0, -5.6, 1.6, CY)];
    let codeN = 12, codeC = 0, codeT = 0, statT = 0, logT = 0; const logs = [LOG[0], LOG[1], LOG[2]], ft = new Float32Array(60); let ftI = 0, fps = 60;
    function drawCode() {
      const { g, w, h } = PC; panelFrame(g, w, h, '▸ lab/lobby_dev.js — 편집 중', '#3ae8ff'); g.font = '17px ' + MONO; g.textBaseline = 'middle'; const rows = 13, first = Math.max(0, codeN - rows + 1);
      for (let i = first; i <= codeN; i++) { const y = 46 + (i - first) * 21, s = CODE[i % CODE.length], part = i === codeN ? s.slice(0, codeC) : s; g.fillStyle = '#5a5a7a'; g.textAlign = 'right'; g.fillText(String(i + 1), 34, y); g.textAlign = 'left'; const ex = codeLine(g, part, 46, y); if (i === codeN && (codeT * 2.5) % 1 < 0.6) { g.fillStyle = '#3ae8ff'; g.fillRect(ex + 1, y - 8, 8, 16); } }
      PC.t.needsUpdate = true;
    }
    function drawStats() {
      const { g, w, h } = PS; panelFrame(g, w, h, '◆ DEBUG · 로비 렌더', '#c084fc'); g.font = '700 17px ' + MONO; g.textAlign = 'left'; g.textBaseline = 'middle';
      let calls = 0, tri = 0, cp = null; try { const I = G.renderer.info.render; calls = I.calls; tri = I.triangles; cp = Lobby.cam.position; } catch (e) { /* 아직 없음 */ }
      const rowsL = [['FPS', fps.toFixed(0), fps > 50 ? '#5fffa0' : fps > 30 ? '#ffd25f' : '#ff5f7a'], ['frame', (1000 / Math.max(1, fps)).toFixed(1) + ' ms', '#e8e4ff'], ['draw calls', String(calls), '#3ae8ff'], ['triangles', tri.toLocaleString(), '#3ae8ff'], ['cam', cp ? `${cp.x.toFixed(2)}, ${cp.y.toFixed(2)}, ${cp.z.toFixed(2)}` : '-', '#ffb26b'], ['build', 'v30-dev · ' + (SETTINGS.quality || '-'), '#c084fc']];
      rowsL.forEach(([k, v, c], i) => { const y = 50 + i * 26; g.fillStyle = '#8a86aa'; g.fillText(k, 16, y); g.fillStyle = c; g.fillText(v, 150, y); });
      // 프레임 시간 막대 (최근 60개)
      const gx = 16, gy = h - 14, gw = w - 32; g.strokeStyle = 'rgba(192,132,252,0.4)'; g.beginPath(); g.moveTo(gx, gy - 33); g.lineTo(gx + gw, gy - 33); g.stroke(); for (let i = 0; i < 60; i++) { const v = ft[(ftI + i) % 60], bh = Math.min(48, v * 2); g.fillStyle = v > 33 ? '#ff5f7a' : v > 20 ? '#ffd25f' : '#3ae8ff'; g.fillRect(gx + i * gw / 60, gy - bh, gw / 60 - 2, bh); }
      PS.t.needsUpdate = true;
    }
    function drawLog() { const { g, w, h } = PL; panelFrame(g, w, h, '» console', '#3ae8ff'); g.font = '15px ' + FONT; g.textAlign = 'left'; g.textBaseline = 'middle'; logs.forEach((s, i) => { g.fillStyle = s.startsWith('[warn]') ? '#ffd25f' : s.startsWith('[test]') ? '#5fffa0' : i === logs.length - 1 ? '#ffffff' : '#b8b4d8'; g.fillText(s, 14, 46 + i * 22); }); PL.t.needsUpdate = true; }
    drawCode(); drawStats(); drawLog();
    upd.push((dt, t) => {
      ft[ftI] = dt * 1000; ftI = (ftI + 1) % 60; fps = lerp(fps, 1 / Math.max(1e-3, dt), 0.05);
      codeT += dt; if (codeT > 1 / 8) { codeT = 0; codeC += 3; if (codeC > CODE[codeN % CODE.length].length + 3) { codeN++; codeC = 0; } drawCode(); }
      statT += dt; if (statT > 0.25) { statT = 0; drawStats(); }
      logT += dt; if (logT > 0.9) { logT = 0; logs.push(LOG[(R() * LOG.length) | 0]); if (logs.length > 10) logs.shift(); drawLog(); }
      for (let i = 0; i < 3; i++) { const p = PANELS[i]; p.m.material.opacity = 0.86 + 0.08 * Math.sin(t * 9 + i * 2.3) + (Math.random() < 0.01 ? -0.4 : 0); beams[i].material.opacity = 0.12 + 0.05 * Math.sin(t * 3 + i * 2); }
    });

    // ── 「DEV BUILD · 개발자 전용」 간판 (뒤 위) + 빛 번짐
    { const c = cv(1024, 256), g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 128px ' + FONT;
      g.lineWidth = 6; g.strokeStyle = '#3ae8ff'; g.shadowColor = '#3ae8ff'; g.shadowBlur = 20; g.strokeText('DEV BUILD', 516, 104); g.shadowColor = '#c084fc'; g.fillStyle = '#c084fc'; g.fillText('DEV BUILD', 512, 100); g.shadowBlur = 0; g.globalAlpha = 0.5; g.fillStyle = '#fff'; g.fillText('DEV BUILD', 512, 100); g.globalAlpha = 1;
      g.font = '700 34px ' + FONT; g.fillStyle = '#e8d8ff'; g.fillText('개발자 전용  ·  STAFF ONLY  ·  v30', 512, 206); g.fillStyle = '#c084fc'; g.fillRect(140, 172, 744, 3);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.5), holo(new THREE.CanvasTexture(c), 1)); add3(sign, 3.2, 6.9, -19); const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctx.glowTex(), color: PU, transparent: true, opacity: 0.35, blending: add, depthWrite: false })); glow.scale.set(18, 6, 1); add3(glow, 3.2, 6.9, -19.3);
      let gt = 0; upd.push((dt, t) => { gt -= dt; if (gt < -rnd(2.5, 5)) gt = rnd(0.1, 0.25); const gl = gt > 0; sign.position.x = 3.2 + (gl ? (Math.random() - 0.5) * 0.25 : 0); sign.material.opacity = gl ? 0.5 + Math.random() * 0.5 : 0.92 + 0.08 * Math.sin(t * 2); glow.material.opacity = 0.3 + 0.08 * Math.sin(t * 2); });
    }
    // ── 출입 제한 띠 (보라·검정 빗금 + 글자) — 뒤쪽 받침대 사이
    { const c = cv(512, 32), g = c.getContext('2d'); for (let x = -32; x < 512; x += 32) { g.fillStyle = '#c084fc'; g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 16, 0); g.lineTo(x + 32, 0); g.lineTo(x + 16, 32); g.fill(); } g.fillStyle = '#0c0818'; g.fillRect(120, 4, 272, 24); g.fillStyle = '#e8d8ff'; g.font = '700 17px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('개발자 전용 · 출입 제한', 256, 17);
      const t0 = new THREE.CanvasTexture(c); t0.wrapS = THREE.RepeatWrapping; t0.repeat.x = 5; const tape = new THREE.Mesh(new THREE.PlaneGeometry(26, 0.32), new THREE.MeshBasicMaterial({ map: t0, side: THREE.DoubleSide })); add3(tape, 0, 1.05, -14.2);
      const pole = new THREE.CylinderGeometry(0.05, 0.05, 1.2, 8), pm = new THREE.MeshStandardMaterial({ color: 0x2a2440, metalness: 0.6, roughness: 0.3 }); for (const x of [-13, -6.5, 0, 6.5, 13]) { add3(ctx.mesh(pole, pm, 0, 0, 0), x, 0.6, -14.2); add3(ctx.mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.06, 12), pm, 0, 0, 0), x, 0.03, -14.2); }
      upd.push((dt, t) => { t0.offset.x = (t * 0.05) % 1; }); }

    // ── 다시 만들어지는 와이어 지형 (먼 뒤) — 높이가 천천히 바뀜
    const TW = 44, TH = 16, terrG = new THREE.PlaneGeometry(60, 22, TW, TH); terrG.rotateX(-Math.PI / 2); const tp = terrG.attributes.position, tx0 = Float32Array.from(tp.array);
    const terr = new THREE.Mesh(terrG, basic(0x8a4ae8, { wireframe: true, transparent: true, opacity: 0.45 })); add3(terr, -4, 0, -34); terr.rotation.y = 0.12;
    upd.push((dt, t) => { for (let i = 0; i < tp.count; i++) { const x = tx0[i * 3], z = tx0[i * 3 + 2], e = Math.max(0, 1 - Math.abs(z) / 11); tp.array[i * 3 + 1] = e * (2.2 * Math.sin(x * 0.18 + t * 0.25) * Math.cos(z * 0.3 - t * 0.18) + 1.3 * Math.sin(x * 0.41 - t * 0.4 + z * 0.2) + 1.8); } tp.needsUpdate = true; });

    // ── 떨어지는 데이터 줄기: 기둥마다 글자 18칸 (점 하나 = 글자 하나)
    const COLS = low ? 24 : 48, ROWS = 18, N = COLS * ROWS, pp = new Float32Array(N * 3), pg = new Float32Array(N), pph = new Float32Array(N), psp = new Float32Array(N);
    for (let c = 0; c < COLS; c++) { const a = (-0.5 + R()) * Math.PI * 1.15, r = 15 + R() * 20, x = Math.sin(a) * r, z = -Math.cos(a) * r - 2, base = R() * 3, ph = R() * 30, s = 1.6 + R() * 2.2; for (let k = 0; k < ROWS; k++) { const i = c * ROWS + k; pp[i * 3] = x; pp[i * 3 + 1] = base + k * 0.46; pp[i * 3 + 2] = z; pg[i] = (R() * 16) | 0; pph[i] = ph; psp[i] = s; } }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); dg.setAttribute('g', new THREE.BufferAttribute(pg, 1)); dg.setAttribute('ph', new THREE.BufferAttribute(pph, 1)); dg.setAttribute('sp', new THREE.BufferAttribute(psp, 1));
    const dU = { t: { value: 0 }, scale: { value: 900 }, H: { value: ROWS * 0.46 + 3 }, map: { value: glyphTex() }, cA: { value: cA }, cB: { value: new THREE.Color(0x7a3ae8) } };
    const data = new THREE.Points(dg, new THREE.ShaderMaterial({ uniforms: dU, vertexShader: RAIN_VS, fragmentShader: RAIN_FS, transparent: true, blending: add, depthWrite: false })); data.frustumCulled = false; root.add(data);

    // ── 떠오르는 복셀 (InstancedMesh 하나)
    const NV = low ? 20 : 40, vox = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), basic(PU, { transparent: true, opacity: 0.45, blending: add, depthWrite: false }), NV), vd = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
    for (let i = 0; i < NV; i++) { const a = (R() - 0.5) * Math.PI * 1.3, r = 5 + R() * 12; vd.push([Math.sin(a) * r, R() * 7, -Math.cos(a) * r - 1, 0.25 + R() * 0.5, R() * TAU]); } root.add(vox);
    upd.push((dt, t) => { for (let i = 0; i < NV; i++) { const d = vd[i]; d[1] += d[3] * dt; if (d[1] > 7) d[1] = 0; const s = Math.sin(Math.PI * d[1] / 7); e3.set(t * d[3] + d[4], t * 0.7 + d[4], 0); q.setFromEuler(e3); m4.compose(v3.set(d[0], d[1], d[2]), q, s3.setScalar(0.3 + s)); vox.setMatrixAt(i, m4); } vox.instanceMatrix.needsUpdate = true; });

    // ── 빛: 보라(차 쪽) · 청록(기즈모 쪽) — 캐릭터 윤곽
    const pl1 = new THREE.PointLight(0xa070ff, 1.4, 20, 2); add3(pl1, 5.2, 3.2, -6.2); const pl2 = new THREE.PointLight(CY, 1.0, 18, 2); add3(pl2, -3.0, 2.6, -7.0);
    upd.push((dt, t) => { pl1.intensity = 1.2 + 0.25 * Math.sin(t * 1.3); pl2.intensity = 0.9 + 0.2 * Math.sin(t * 1.7 + 1); });

    const env = { top: 0x040208, hor: 0x160a2a, fog: 0x0a0616, sun: 0xc8b8ff, sunI: 0.5, hemiS: 0x8a7ad8, hemiG: 0x0c0a18, hemiI: 0.62, dir: [0.35, 0.8, 0.5], near: 18, far: 85 };
    return {
      root, env, hideBase: true, hideGround: true, pad: 0x1a1430,
      update(dt, t) {
        dt = Math.min(dt, 0.1); gridU.t.value = t; dU.t.value = t;
        try { dU.scale.value = window.innerHeight * G.renderer.getPixelRatio() / (2 * Math.tan(21 * Math.PI / 180)); } catch (e) { /* 기본값 */ }
        for (const f of upd) f(dt, t);
      },
    };
  }
  return { build };
})();
LOBBY_FX.dev = (sc, ctx) => DevLobby.build(sc, ctx);
// 카드 그림: 보라 빈 공간 · 원근 격자 · 기즈모 화살표 · 와이어 차량 · 코드 창 · DEV BUILD
LOBBY_PIC.dev = (c, w, h) => {
  const A = LobbyArt, R = mulberry32(42); A.sky(c, w, h, ['#040208', '#120826', '#1a0c34']);
  // 원근 격자
  const hy = h * 0.6; c.strokeStyle = 'rgba(160,100,255,0.45)'; c.lineWidth = 1; for (let i = -12; i <= 12; i++) { c.beginPath(); c.moveTo(w / 2 + i * w * 0.012, hy); c.lineTo(w / 2 + i * w * 0.16, h); c.stroke(); } for (let k = 0; k < 9; k++) { const y = hy + (h - hy) * Math.pow(k / 8, 1.8); c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  c.strokeStyle = '#ff3a4a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, h * 0.8); c.lineTo(w, h * 0.8); c.stroke(); c.strokeStyle = '#3a7aff'; c.beginPath(); c.moveTo(w / 2, hy); c.lineTo(w / 2, h); c.stroke();
  // 데이터 줄기
  c.font = `700 ${Math.round(h * 0.05)}px monospace`; c.textAlign = 'center'; for (let i = 0; i < 16; i++) { const x = R() * w, y0 = R() * h * 0.3; for (let k = 0; k < 7; k++) { c.fillStyle = `rgba(${k === 6 ? '220,250,255' : '150,90,255'},${(0.15 + k * 0.1).toFixed(2)})`; c.fillText('01ㄱAF{}#'[(R() * 8) | 0], x, y0 + k * h * 0.045); } }
  A.glow(c, w * 0.55, h * 0.15, h * 0.3, 'rgba(192,132,252,0.45)'); c.fillStyle = '#c084fc'; c.font = `900 ${Math.round(h * 0.13)}px sans-serif`; c.fillText('DEV BUILD', w * 0.55, h * 0.15); c.fillStyle = '#e8d8ff'; c.font = `700 ${Math.round(h * 0.06)}px sans-serif`; c.fillText('개발자 전용', w * 0.55, h * 0.27);
  // 기즈모 (왼쪽)
  const gx = w * 0.27, gy = h * 0.66; for (const [dx, dy, col] of [[w * 0.1, 0, '#ff3a4a'], [0, -h * 0.24, '#4aff6a'], [-w * 0.05, h * 0.07, '#3a7aff']]) { c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 2.5; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + dx, gy + dy); c.stroke(); c.beginPath(); c.arc(gx + dx, gy + dy, 3, 0, TAU); c.fill(); }
  // 와이어 차량 + 경계 상자 (오른쪽)
  const vx = w * 0.72, vy = h * 0.62; c.strokeStyle = 'rgba(58,232,255,0.85)'; c.lineWidth = 1; c.beginPath(); c.moveTo(vx - 30, vy + 8); c.lineTo(vx - 30, vy - 6); c.lineTo(vx - 14, vy - 8); c.lineTo(vx - 8, vy - 20); c.lineTo(vx + 16, vy - 20); c.lineTo(vx + 22, vy - 8); c.lineTo(vx + 30, vy - 6); c.lineTo(vx + 30, vy + 8); c.closePath(); c.stroke(); for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(vx + i * 12, vy - 20); c.lineTo(vx + i * 12, vy + 8); c.stroke(); }
  for (const x of [-18, 18]) { c.beginPath(); c.arc(vx + x, vy + 9, 6, 0, TAU); c.stroke(); } c.strokeStyle = '#ffe04a'; c.setLineDash([3, 2]); c.strokeRect(vx - 34, vy - 24, 68, 40); c.setLineDash([]);
  c.strokeStyle = 'rgba(192,132,252,0.8)'; c.beginPath(); c.ellipse(vx, vy + 16, 40, 7, 0, 0, TAU); c.stroke();
  // 코드 창
  c.fillStyle = 'rgba(30,14,60,0.7)'; c.fillRect(w * 0.8, h * 0.3, w * 0.17, h * 0.2); c.strokeStyle = '#3ae8ff'; c.strokeRect(w * 0.8, h * 0.3, w * 0.17, h * 0.2); for (let i = 0; i < 5; i++) { c.fillStyle = ['#d39bff', '#e8e4ff', '#7dffa8', '#ffb26b', '#e8e4ff'][i]; c.fillRect(w * 0.81, h * (0.33 + i * 0.03), w * (0.04 + R() * 0.1), 1.5); }
  // 체커 상자
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { c.fillStyle = (x + y) % 2 ? '#e8e4ff' : `hsl(${(x * 60 + y * 30) % 360},70%,50%)`; c.fillRect(w * 0.6 + x * 4, h * 0.42 + y * 4, 4, 4); }
  A.figure(c, w, h); c.strokeStyle = 'rgba(58,232,255,0.8)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(w * 0.5, h * 0.86, w * 0.13, h * 0.045, 0, 0, TAU); c.stroke();
};
