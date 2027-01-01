// ============================================================
// 08_newyear.js — v46 새해 업데이트: 새해 카운트다운 · 종각 · 불꽃놀이
//  · NY.on(): 12월 31일 ~ 1월 31일 (기기 날짜) — 끝나면 저절로 예전 스타트 섬
//  · 스타트 섬: 광장 가운데 안내판 대신 종각(단청 기둥 · 기와지붕 · 놋쇠 종 · 통나무 당목) · 둘레에 청사초롱 줄 · 붉은 양 등 둘
//    25초를 거꾸로 세다가 0 에서 종이 울리고 하늘에 2027 불꽃 → 7초 동안 불꽃놀이(CELE) → 수송기
//  · 수송기를 탄 뒤 · 자기장이 줄기 시작할 때: 먼 하늘의 불꽃놀이 (같은 시드로 모든 기기가 같은 자리 — 꾸밈일 뿐 피해 · 소음 판정 없음)
//  · 조명을 더 달지 않음(조명 수가 바뀌면 모든 재질 셰이더를 다시 만들어 멈칫함) — 등불은 스스로 빛나는 재질 + 빛 번짐 점 + 바닥 빛 그림
//  · 모형(종각 · 청사초롱 · 붉은 양 · 연)은 새해 로비(10_lobbies_ny.js)도 함께 씀 · 그림 · 모형 모두 코드로
// ============================================================
const NY = (() => {
  const YEAR = (() => { const d = new Date(); return d.getFullYear() + (d.getMonth() === 11 ? 1 : 0); })(), CELE = 7;   // 12월 31일이면 다음 해
  const on = () => { const d = new Date(), m = d.getMonth() + 1; return m === 1 || (m === 12 && d.getDate() === 31); };
  const once = (f) => { let t; return () => t || (t = f()); };
  const ctex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } return t; };
  const lam = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {})), bas = (c, o) => new THREE.MeshBasicMaterial(Object.assign({ color: c }, o || {}));
  const glowTex = once(() => ctex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }));
  // ---------- 무늬 ----------
  // 단청: 연꽃 머리초 + 오색 띠 + 비단무늬 (가로로 이어짐)
  const dancheong = once(() => ctex(512, 96, (g, W, H) => {
    g.fillStyle = '#1f6a52'; g.fillRect(0, 0, W, H); const C = ['#c8342c', '#e8892a', '#f4d35a', '#2f6fb0', '#1d3f78', '#f2ece0'];
    for (const s of [0, 1]) { g.save(); if (s) { g.translate(W, 0); g.scale(-1, 1); } [0, 1, 2, 3, 4].forEach((i) => { g.fillStyle = C[(i + 2) % 6]; g.beginPath(); const x = 150 - i * 11; g.moveTo(0, 0); g.lineTo(x, 0); g.quadraticCurveTo(x + 26, H / 2, x, H); g.lineTo(0, H); g.fill(); });
      g.fillStyle = '#a02a26'; g.beginPath(); g.moveTo(0, 0); g.lineTo(96, 0); g.quadraticCurveTo(122, H / 2, 96, H); g.lineTo(0, H); g.fill();
      for (let k = 0; k < 3; k++) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = 34 - k * 10; g.fillStyle = [C[5], C[1], C[2]][k]; g.beginPath(); g.ellipse(48 + Math.cos(a) * r, H / 2 + Math.sin(a) * r, 11 - k * 2.4, 7 - k * 1.4, a, 0, TAU); g.fill(); } g.fillStyle = '#1f6a52'; g.beginPath(); g.arc(48, H / 2, 8, 0, TAU); g.fill(); g.restore(); }
    g.save(); g.beginPath(); g.rect(178, 14, W - 356, H - 28); g.clip(); g.fillStyle = '#1d3f78'; g.fillRect(178, 0, W - 356, H); g.lineWidth = 3; for (let y = 14; y < H; y += 17) for (let x = 180 + ((y / 17 | 0) & 1) * 13; x < W - 170; x += 26) { g.strokeStyle = C[2]; g.beginPath(); for (let k = 0; k < 7; k++) g.lineTo(x + Math.cos(k / 6 * TAU) * 11, y + Math.sin(k / 6 * TAU) * 11); g.stroke(); g.fillStyle = C[0]; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); } g.restore();
    g.strokeStyle = '#f2ece0'; g.lineWidth = 2; g.strokeRect(177, 13, W - 354, H - 26); g.fillStyle = '#f2ece0'; g.fillRect(0, 0, W, 4); g.fillRect(0, H - 4, W, 4);
  }, true));
  // 기와: 수키와 세로 골 + 줄마다 그늘
  const tiles = once(() => ctex(256, 256, (g, W, H) => {
    g.fillStyle = '#2f353c'; g.fillRect(0, 0, W, H); for (let x = 0; x < W; x += 32) { const r = g.createLinearGradient(x, 0, x + 18, 0); r.addColorStop(0, '#20252b'); r.addColorStop(0.4, '#6a737e'); r.addColorStop(1, '#23282e'); g.fillStyle = r; g.fillRect(x, 0, 18, H); g.fillStyle = '#1a1e23'; g.fillRect(x + 18, 0, 14, H); }
    for (let y = 0; y < H; y += 32) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, y, W, 3); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(0, y + 3, W, 3); }
  }, true));
  // 범종 겉: 위 · 아래 띠(당초) · 유곽(아홉 꼭지) · 당좌(연꽃) · 비천 구름
  const bellTex = once(() => ctex(1024, 512, (g, W, H) => {
    const r = g.createLinearGradient(0, 0, 0, H); r.addColorStop(0, '#9a7a3e'); r.addColorStop(0.5, '#7c6230'); r.addColorStop(1, '#a88646'); g.fillStyle = r; g.fillRect(0, 0, W, H); const R = mulberry32(9); for (let i = 0; i < 900; i++) { g.fillStyle = R() < 0.5 ? 'rgba(60,110,90,0.1)' : 'rgba(255,220,140,0.06)'; g.beginPath(); g.arc(R() * W, R() * H, 2 + R() * 9, 0, TAU); g.fill(); }
    const hi = '#dcbc74', lo = '#4a3a1a', line = (f, w) => { g.lineWidth = w; g.strokeStyle = lo; g.save(); g.translate(1.5, 2); g.beginPath(); f(); g.stroke(); g.restore(); g.strokeStyle = hi; g.beginPath(); f(); g.stroke(); };
    for (const y of [70, 404]) { g.fillStyle = 'rgba(40,30,12,0.3)'; g.fillRect(0, y, W, 52); line(() => { g.moveTo(0, y); g.lineTo(W, y); g.moveTo(0, y + 52); g.lineTo(W, y + 52); }, 4); for (let x = 0; x < W; x += 64) line(() => { g.moveTo(x, y + 40); g.bezierCurveTo(x + 14, y + 4, x + 44, y + 4, x + 46, y + 26); g.bezierCurveTo(x + 46, y + 42, x + 26, y + 40, x + 28, y + 26); g.moveTo(x + 46, y + 26); g.quadraticCurveTo(x + 56, y + 46, x + 64, y + 40); }, 3); }
    for (let i = 0; i < 4; i++) { const x = i * 256 + 24; line(() => g.rect(x, 130, 92, 92), 4); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { g.fillStyle = lo; g.beginPath(); g.arc(x + 17 + a * 29 + 1.5, 147 + b * 29 + 2, 9, 0, TAU); g.fill(); g.fillStyle = hi; g.beginPath(); g.arc(x + 17 + a * 29, 147 + b * 29, 8, 0, TAU); g.fill(); g.fillStyle = '#fff0c0'; g.beginPath(); g.arc(x + 15 + a * 29, 144 + b * 29, 3, 0, TAU); g.fill(); }
      const cx = i * 256 + 190, cy = 280; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; line(() => g.ellipse(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30, 15, 8, a, 0, TAU), 2.4); } g.fillStyle = hi; g.beginPath(); g.arc(cx, cy, 15, 0, TAU); g.fill();
      line(() => { for (let k = 0; k < 3; k++) { const q = i * 256 + 40 + k * 26, y = 330 - k * 16; g.moveTo(q, y); g.bezierCurveTo(q + 10, y - 22, q + 34, y - 18, q + 30, y); g.bezierCurveTo(q + 28, y + 10, q + 14, y + 6, q + 18, y - 2); } }, 2.6); }
  }, true));
  const M = {}; const mat = (k, f) => M[k] || (M[k] = f());
  const wood = () => mat('wood', () => lam(0x9c2f26, { emissive: 0x2c0a06 })), dc = () => mat('dc', () => lam(0xffffff, { map: dancheong(), emissive: 0x4a4038, emissiveMap: dancheong() })), stone = () => mat('stone', () => lam(0x9a968c)), gold = () => mat('gold', () => new THREE.MeshStandardMaterial({ color: 0xe0b450, metalness: 0.9, roughness: 0.3, envMap: Models.env, emissive: 0x3a2808 }));
  const mesh = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  // 네모 기와지붕: 처마가 오목하게 흐르고 네 귀가 들림 (S = 처마 반폭, Ht = 높이)
  function roof(g, S, Ht, y, lift = 0.55) {
    const NX = 16, NY_ = 10, pos = [], uv = [], ix = [], P = (f, u, t) => { const s = lerp(S, 0.14, t), a = (u * 2 - 1) * s, yy = Ht * Math.pow(t, 1.3) + lift * Math.pow(Math.abs(u * 2 - 1), 4) * (1 - t) * (1 - t); return f === 0 ? [a, yy, s] : f === 1 ? [s, yy, -a] : f === 2 ? [-a, yy, -s] : [-s, yy, a]; };
    for (let f = 0; f < 4; f++) { const b = pos.length / 3; for (let j = 0; j <= NY_; j++) for (let i = 0; i <= NX; i++) { const q = P(f, i / NX, j / NY_), s = lerp(S, 0.14, j / NY_); pos.push(...q); uv.push((i / NX - 0.5) * s * 0.55, j / NY_ * S * 0.3); } for (let j = 0; j < NY_; j++) for (let i = 0; i < NX; i++) { const a = b + j * (NX + 1) + i; ix.push(a, a + 1, a + NX + 1, a + 1, a + NX + 2, a + NX + 1); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); geo.computeVertexNormals();
    mesh(g, geo, mat('tile', () => lam(0xffffff, { map: tiles(), side: THREE.DoubleSide })), 0, y, 0);
    for (let f = 0; f < 4; f++) { const pts = []; for (let j = 0; j <= 8; j++) { const q = P(f, 1, j / 8); pts.push(new THREE.Vector3(q[0], q[1] + 0.06, q[2])); } mesh(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.1, 6), mat('ridge', () => lam(0x3a4048)), 0, y, 0); }   // 추녀마루
    for (let f = 0; f < 4; f++) { const n = Math.round(S * 7), im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 8).rotateX(Math.PI / 2), mat('eave', () => lam(0x6a8a5a, { emissive: 0x1a2410 })), n), m4 = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const q = P(f, (i + 0.5) / n, 0); m4.makeRotationY(f * Math.PI / 2); m4.setPosition(q[0], q[1] - 0.05, q[2]); im.setMatrixAt(i, m4); } im.position.y = y; g.add(im); }   // 처마 끝 막새
    const e = (w, x, z, ry) => { const o = mesh(g, new THREE.BoxGeometry(w, 0.3, 0.16), dc(), x, y - 0.22, z, 0, ry, 0); return o; }; for (let f = 0; f < 4; f++) e(S * 1.5, Math.sin(f * Math.PI / 2) * S * 0.74, Math.cos(f * Math.PI / 2) * S * 0.74, f * Math.PI / 2);
    mesh(g, new THREE.SphereGeometry(0.2, 12, 8), gold(), 0, y + Ht + 0.12, 0); mesh(g, new THREE.ConeGeometry(0.1, 0.5, 10), gold(), 0, y + Ht + 0.48, 0);
  }
  // 종각: 돌 기단 · 기둥 넷 · 들보 · 지붕 · 종 · 당목 → { g, bell, log, strike(), update(dt) } (종을 치는 쪽 = +x)
  function pavilion(label = '새해맞이 종각') {
    const g = new THREE.Group(), B = 2.55;
    mesh(g, new THREE.BoxGeometry(7.2, 0.18, 7.2), stone(), 0, 0.09, 0); mesh(g, new THREE.BoxGeometry(6.4, 0.18, 6.4), mat('stone2', () => lam(0xb4afa2)), 0, 0.27, 0);
    for (const x of [-B, B]) for (const z of [-B, B]) { mesh(g, new THREE.CylinderGeometry(0.34, 0.4, 0.22, 12), stone(), x, 0.45, z); mesh(g, new THREE.CylinderGeometry(0.2, 0.22, 3.7, 14), wood(), x, 2.35, z); mesh(g, new THREE.CylinderGeometry(0.215, 0.215, 0.55, 14), dc(), x, 4.0, z); }
    for (let f = 0; f < 4; f++) { const a = f * Math.PI / 2, s = Math.sin(a), c = Math.cos(a); mesh(g, new THREE.BoxGeometry(B * 2 + 0.7, 0.42, 0.26), dc(), s * B, 4.28, c * B, 0, a, 0); mesh(g, new THREE.BoxGeometry(B * 2 + 0.3, 0.14, 0.14), wood(), s * B, 3.7, c * B, 0, a, 0); }
    mesh(g, new THREE.BoxGeometry(0.34, 0.34, B * 2 + 0.3), wood(), 0, 4.2, 0);
    roof(g, 4.15, 2.3, 4.72);
    const name = ctex(512, 128, (q, W, H) => { q.fillStyle = '#14100c'; q.fillRect(0, 0, W, H); q.strokeStyle = '#d8a83a'; q.lineWidth = 8; q.strokeRect(8, 8, W - 16, H - 16); q.lineWidth = 2; q.strokeRect(18, 18, W - 36, H - 36); q.fillStyle = '#f4d67a'; q.font = '900 58px "IBM Plex Sans KR","Malgun Gothic",serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(label, W / 2, H / 2 + 2); });
    for (let f = 0; f < 4; f++) { const a = f * Math.PI / 2, o = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.58), bas(0xffffff, { map: name })); o.position.set(Math.sin(a) * (B + 0.42), 4.34, Math.cos(a) * (B + 0.42)); o.rotation.set(0.14, a, 0, 'YXZ'); g.add(o); }
    // 종
    const bell = new THREE.Group(), P = [[0.93, 0], [1.06, 0], [1.08, 0.07], [1.06, 0.2], [1.0, 0.24], [1.01, 0.7], [0.98, 1.2], [0.92, 1.6], [0.83, 1.92], [0.69, 2.14], [0.44, 2.28], [0, 2.32]].map((p) => new THREE.Vector2(p[0], p[1]));
    const bm = mat('bell', () => new THREE.MeshStandardMaterial({ color: 0xffffff, map: bellTex(), metalness: 0.72, roughness: 0.42, envMap: Models.env, envMapIntensity: 0.9, side: THREE.DoubleSide, emissive: 0x2a1c08 })), bo = mesh(bell, new THREE.LatheGeometry(P, 48), bm, 0, -2.5, 0); { const uv = bo.geometry.attributes.uv, po = bo.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setY(i, po.getY(i) / 2.32); }
    mesh(bell, new THREE.TorusGeometry(0.2, 0.07, 8, 18), gold(), 0, -0.1, 0); mesh(bell, new THREE.CylinderGeometry(0.1, 0.14, 0.3, 10), gold(), 0.3, -0.08, 0); bell.position.set(0, 3.98, 0); g.add(bell);
    // 당목 (통나무 · 밧줄 둘)
    const log = new THREE.Group(); mesh(log, new THREE.CylinderGeometry(0.15, 0.17, 2.3, 14).rotateZ(Math.PI / 2), mat('log', () => lam(0xa87a48)), 0, -2.35, 0); mesh(log, new THREE.CylinderGeometry(0.175, 0.175, 0.14, 14).rotateZ(Math.PI / 2), mat('band', () => lam(0xc8202e)), -1.0, -2.35, 0); for (const x of [-0.7, 0.7]) mesh(log, new THREE.CylinderGeometry(0.018, 0.018, 2.3, 5), mat('rope', () => lam(0xd8c8a0)), x, -1.2, 0);
    log.position.set(2.5, 3.9, 0); g.add(log);
    let t = -1, sw = 0, swv = 0; const cb = [];
    return { g, bell, log,
      strike(f) { t = 0; if (f) cb.push(f); },   // 0.5초 뒤 종에 닿음
      update(dt) {
        if (t >= 0) { const q = t; t += dt; log.position.x = 2.5 + (t < 0.35 ? 0.55 * Math.sin(t / 0.35 * Math.PI / 2) : t < 0.5 ? 0.55 - 0.72 * ((t - 0.35) / 0.15) : -0.17 * Math.exp(-(t - 0.5) * 2.2) * Math.cos((t - 0.5) * 5)); if (q < 0.5 && t >= 0.5) { swv = -0.5; while (cb.length) cb.shift()(); } if (t > 4) t = -1; }
        swv += -sw * 9 * dt; swv *= Math.exp(-0.5 * dt); sw += swv * dt; bell.rotation.z = sw * 0.16; } };
  }
  // ---------- 청사초롱 (한 무리 = 인스턴스 셋 + 빛 번짐 점 하나): list [[x, y, z], …] ----------
  const lampG = once(() => ({ body: new THREE.CylinderGeometry(0.17, 0.17, 0.26, 14, 1, true), cap: new THREE.CylinderGeometry(0.19, 0.19, 0.035, 14), tail: new THREE.CylinderGeometry(0.02, 0.035, 0.24, 6) }));
  function lamps(list, size = 1) {
    const g = new THREE.Group(), n = list.length, L = lampG(), red = new THREE.InstancedMesh(L.body, mat('lr', () => bas(0xff5a3c)), n), blue = new THREE.InstancedMesh(L.body, mat('lb', () => bas(0x4a86ff)), n), cap = new THREE.InstancedMesh(L.cap, mat('lc', () => lam(0x2a1a12, { emissive: 0x3a2008 })), n * 3), tl = new THREE.InstancedMesh(L.tail, mat('lt', () => bas(0xd8302c)), n), m = new THREE.Matrix4(), s = new THREE.Vector3(size, size, size), q = new THREE.Quaternion(), p = new THREE.Vector3(), gp = [];
    list.forEach((a, i) => { const at = (im, k, dy) => im.setMatrixAt(k, m.compose(p.set(a[0], a[1] + dy * size, a[2]), q, s)); at(red, i, 0.13); at(blue, i, -0.13); at(cap, i * 3, 0.27); at(cap, i * 3 + 1, 0); at(cap, i * 3 + 2, -0.27); at(tl, i, -0.42); gp.push(a[0], a[1], a[2]); });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); const pt = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xff9a5a, size: 2.1 * size, map: glowTex(), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); pt.frustumCulled = false; for (const im of [red, blue, cap, tl]) im.frustumCulled = false;
    g.add(red, blue, cap, tl, pt); g.userData.glow = pt; return g;
  }
  // 늘어진 줄: a → b 로 n 개의 자리 (sag 처짐) · 줄은 선 하나
  function strand(a, b, n, sag, out, line) { const N = 14; for (let i = 0; i <= N; i++) { const u = i / N, y = lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * sag; const p = [lerp(a[0], b[0], u), y, lerp(a[2], b[2], u)]; if (i) line.push(...line._l, ...p); line._l = p; } for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; out.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(u * Math.PI) * sag - 0.34, lerp(a[2], b[2], u)]); } }
  const lineObj = (line, c = 0x3a2a20) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(line, 3)); return new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: c })); };
  // ---------- 붉은 양 (털 뭉치는 인스턴스 하나 · lit = 속에서 빛나는 한지 등) ----------
  function sheep({ lit = false, wool = 0x9a201e, face = 0xf0dcc0, s = 1 } = {}) {
    const g = new THREE.Group(), R = mulberry32(27), W = [], n = 190, em = lit ? 0x380a06 : 0x0c0202;
    for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; const q = 0.94 + R() * 0.1; W.push([Math.cos(a) * r * 0.52 * q, 0.94 + y * 0.45 * q, Math.sin(a) * r * 0.77 * q, 0.095 + R() * 0.045]); } W.push([0, 0.94, 0, 0.47], [0, 0.96, 0.3, 0.44], [0, 0.96, -0.3, 0.44]);
    for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 0.045 * Math.sqrt(i) ; W.push([Math.cos(a) * r, 1.56 - r * r * 1.6, 0.76 + Math.sin(a) * r, 0.062 + R() * 0.02]); } W.push([0, 1.0, -0.8, 0.16]);
    const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), lam(0xffffff, { emissive: em }), W.length), m = new THREE.Matrix4(), c0 = new THREE.Color(wool), c1 = new THREE.Color(); W.forEach((w, i) => { m.makeScale(w[3], w[3], w[3]); m.setPosition(w[0], w[1], w[2]); im.setMatrixAt(i, m); im.setColorAt(i, c1.copy(c0).multiplyScalar(0.72 + R() * 0.4 + (w[1] - 0.94) * 0.35)); }); im.castShadow = true; g.add(im);
    const fm = lam(face, { emissive: lit ? 0x8a5a30 : 0x1a120a }), dk = lam(0x2a1a14), hg = gold();
    const hd = new THREE.Group(); { const h = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 14), fm); h.scale.set(0.86, 1.0, 1.25); h.rotation.x = 0.35; h.castShadow = true; hd.add(h); for (const x of [-1, 1]) { mesh(hd, new THREE.SphereGeometry(0.028, 10, 8), dk, x * 0.125, 0.06, 0.155); mesh(hd, new THREE.SphereGeometry(0.01, 6, 5), bas(0xffffff), x * 0.13, 0.072, 0.178); const e = mesh(hd, new THREE.SphereGeometry(0.09, 10, 8), fm, x * 0.23, 0.05, -0.03, 0, 0, x * -0.5); e.scale.set(1.3, 0.45, 0.7); mesh(hd, new THREE.SphereGeometry(0.045, 8, 6), bas(0xff8a7a, { transparent: true, opacity: 0.55 }), x * 0.14, -0.03, 0.15);
      const P = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = -0.5 + t * 6.3, r = 0.2 * (1 - t * 0.72); P.push(new THREE.Vector3(x * (0.17 + t * 0.15), 0.08 + Math.cos(a) * r, -0.1 - Math.sin(a) * r)); } const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 40, 0.058, 8); { const po = tg.attributes.position, v = new THREE.Vector3(); for (let i = 0; i <= 40; i++) { const c = new THREE.CatmullRomCurve3(P).getPointAt(i / 40), k = (1 - i / 40 * 0.72) * (1 + 0.1 * Math.sin(i * 2.1)); for (let j = 0; j <= 8; j++) { const q = i * 9 + j; v.fromBufferAttribute(po, q).sub(c).multiplyScalar(k).add(c); po.setXYZ(q, v.x, v.y, v.z); } } tg.computeVertexNormals(); } const ho = new THREE.Mesh(tg, hg); ho.castShadow = true; hd.add(ho); }
      const nz = mesh(hd, new THREE.SphereGeometry(0.035, 8, 6), dk, 0, -0.05, 0.25); nz.scale.set(1.2, 0.7, 0.8); }
    hd.position.set(0, 1.34, 0.86); g.add(hd); g.userData.head = hd;
    for (const x of [-0.24, 0.24]) for (const z of [-0.4, 0.4]) { mesh(g, new THREE.CylinderGeometry(0.07, 0.06, 0.5, 8), fm, x, 0.32, z); mesh(g, new THREE.CylinderGeometry(0.07, 0.075, 0.1, 8), dk, x, 0.05, z); }
    mesh(g, new THREE.TorusGeometry(0.27, 0.035, 8, 22), lam(0x2f6fb0, { emissive: 0x0a1a30 }), 0, 1.2, 0.68, 0.9, 0, 0); mesh(g, new THREE.SphereGeometry(0.075, 12, 10), hg, 0, 1.0, 0.92);   // 목걸이 · 방울
    g.scale.setScalar(s); return g;
  }
  // ---------- 연: 방패연 그림 ----------
  const kiteTex = (k) => mat('kite' + k, () => ctex(192, 256, (g, W, H) => {
    const C = [['#f6f1e4', '#c8202e', '#1d4f9a'], ['#f6f1e4', '#1d4f9a', '#e8a82a'], ['#f8e9d0', '#c8202e', '#1a1a1a'], ['#f6f1e4', '#1f7a4a', '#c8202e']][k % 4]; g.fillStyle = C[0]; g.fillRect(0, 0, W, H); g.fillStyle = C[1]; g.fillRect(0, 0, W, 46); g.fillStyle = C[2]; g.beginPath(); g.moveTo(0, H); g.lineTo(0, H * 0.72); g.lineTo(W / 2, H); g.lineTo(W, H * 0.72); g.lineTo(W, H); g.fill();
    g.strokeStyle = 'rgba(90,60,30,0.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, H); g.moveTo(W, 0); g.lineTo(0, H); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke(); g.fillStyle = '#b8ccd8'; g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(W / 2, H / 2, 32, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over'; g.strokeStyle = C[1]; g.lineWidth = 7; g.beginPath(); g.arc(W / 2, H / 2, 37, 0, TAU); g.stroke(); if (k === 2) { g.fillStyle = C[1]; for (const s of [-1, 1]) { g.beginPath(); g.arc(W / 2 + s * 56, H / 2 - 22, 14, 0, TAU); g.fill(); } }
  }));
  function kite(k = 0, s = 1) { const g = new THREE.Group(), o = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2, 6, 1), new THREE.MeshLambertMaterial({ map: kiteTex(k), side: THREE.DoubleSide, alphaTest: 0.5, emissive: 0x3a342c })), p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -p.getX(i) * p.getX(i) * 0.24); o.geometry.computeVertexNormals(); g.add(o); for (const x of [-0.5, 0.5]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 1.6, 1, 8), new THREE.MeshLambertMaterial({ color: k & 1 ? 0x1d4f9a : 0xc8202e, side: THREE.DoubleSide, emissive: 0x1a0a08 })); t.position.set(x, -1.75, -0.06); g.add(t); } g.scale.setScalar(s); return g; }

  // ---------- 스타트 섬 ----------
  let S = null;   // { P 종각, left0, n 지난 초, tolls, gl }
  function island(I, K) {
    const g = new THREE.Group(); g.position.set(I.x, K.Y0, I.z); I.grp.add(g); const P = pavilion(); g.add(P.g);
    K.box(I.x - 3.6, K.Y0, I.z - 3.6, I.x + 3.6, K.Y0 + 0.18, I.z + 3.6); K.box(I.x - 3.2, K.Y0, I.z - 3.2, I.x + 3.2, K.Y0 + 0.36, I.z + 3.2);
    for (const x of [-2.55, 2.55]) for (const z of [-2.55, 2.55]) K.box(I.x + x - 0.22, K.Y0, I.z + z - 0.22, I.x + x + 0.22, K.Y0 + 4.3, I.z + z + 0.22);
    K.box(I.x - 0.95, K.Y0 + 1.4, I.z - 0.95, I.x + 0.95, K.Y0 + 3.9, I.z + 0.95);
    // 청사초롱 기둥 여덟 · 줄 · 바닥 빛
    const L = [], line = [], N = 8, r = 15.5, top = 4.1, pm = wood(), sp = []; for (let i = 0; i < N; i++) { const a = (i + 0.5) / N * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r; sp.push([x, top, z]); mesh(g, new THREE.CylinderGeometry(0.08, 0.1, top + 0.3, 8), pm, x, top / 2 + 0.1, z); K.box(I.x + x - 0.12, K.Y0, I.z + z - 0.12, I.x + x + 0.12, K.Y0 + top, I.z + z + 0.12); }
    for (let i = 0; i < N; i++) strand(sp[i], sp[(i + 1) % N], 4, 0.8, L, line); for (let i = 0; i < N; i += 2) strand([sp[i][0], top, sp[i][2]], [Math.sign(sp[i][0]) * 3.6, 4.5, Math.sign(sp[i][2]) * 3.6], 4, 0.9, L, line);
    const lp = lamps(L); g.add(lp); g.add(lineObj(line));
    const fl = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff8a48, map: glowTex(), transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending }), L.length + 1), m = new THREE.Matrix4(); L.forEach((a, i) => { m.makeScale(6.5, 1, 6.5); m.setPosition(a[0], 0.05 + (i % 7) * 0.004, a[2]); fl.setMatrixAt(i, m); }); m.makeScale(13, 1, 13); m.setPosition(0, 0.42, 0); fl.setMatrixAt(L.length, m); fl.frustumCulled = false; fl.renderOrder = 2; g.add(fl);
    for (const [a, ry] of [[0.62, 0], [0.62 + Math.PI, Math.PI]]) { const s = sheep({ lit: true, s: 1.5 }), x = Math.cos(a) * 13.3, z = Math.sin(a) * 13.3; s.position.set(x, 0, z); s.rotation.y = Math.atan2(-x, -z); g.add(s); const gw = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xff6a40, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })); gw.position.set(x, 1.6, z); gw.scale.setScalar(6); g.add(gw); K.box(I.x + x - 0.8, K.Y0, I.z + z - 0.8, I.x + x + 0.8, K.Y0 + 2, I.z + z + 0.8); }
    S = { P, sec: 99, tolls: 0, lp, go: false, at: new THREE.Vector3(I.x, K.Y0 + 2.6, I.z) }; Firework.attach(G.scene); return CELE;
  }
  const el = (id) => document.getElementById(id);
  function big(t, sub) { let e = el('nyCount'); if (!e) { if (!el('hud')) return; e = document.createElement('div'); e.id = 'nyCount'; e.innerHTML = '<i></i><b></b><small></small>'; el('hud').appendChild(e); } document.body.classList.toggle('nyc', t !== null || !!(S && S.go)); if (t === null) { e.hidden = true; return; } e.hidden = false; e.classList.toggle('go', !!sub); e.querySelector('b').textContent = t; e.querySelector('small').textContent = sub || ''; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; }
  // left: 카운트다운이 0 이 될 때까지 (음수 = 축하 중)
  function islandTick(dt, left) {
    if (!S) return; S.P.update(dt); S.lp.userData.glow.material.opacity = 0.46 + 0.06 * Math.sin(G.time * 2.3) + 0.03 * Math.sin(G.time * 7.1);
    const sec = Math.ceil(left);
    if (sec !== S.sec) { S.sec = sec; if (sec <= 10 && sec >= 1) { big(String(sec)); Audio.countTick && Audio.countTick(sec <= 3); if (sec <= 5) ring1(0.55, 1); } }
    if (left <= 0.5 && S.tolls === 0) { S.tolls = 1; S.P.strike(midnight); } if (left <= -2.3 && S.tolls === 1) { S.tolls = 2; S.P.strike(() => Audio.firework('toll', S && S.at)); } if (left <= -4.8 && S.tolls === 2) { S.tolls = 3; S.P.strike(() => Audio.firework('toll', S && S.at)); }
    if (left <= -2.1) big(null);   // 큰 글자가 사라진 자리에 2027 불꽃
  }
  const ahead = (d, h, side = 0) => { const c = G.camera, v = new THREE.Vector3(); c.getWorldDirection(v); const a = Math.atan2(v.x, v.z) + side; return new THREE.Vector3(c.position.x + Math.sin(a) * d, S ? S.at.y + h : c.position.y + h, c.position.z + Math.cos(a) * d); };
  function ring1(k, n) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, x = S.at.x + Math.cos(a) * 130, z = S.at.z + Math.sin(a) * 130; Firework.launch('peony', new THREE.Vector3(x, S.at.y - 3, z), new THREE.Vector3(x, S.at.y + 46, z), k); } }
  function midnight() {
    if (!S) return; Audio.firework('toll', S.at); big(String(YEAR), '새해 복 많이 받으세요' + (YEAR === 2027 ? ' · 붉은 양의 해' : '')); S.go = true;
    const t = ahead(150, 86), lift = (p) => new THREE.Vector3(p.x, S.at.y - 3, p.z); Firework.launch('t:' + YEAR, lift(t), t, 1.3, 1); const q = ahead(165, 88, 0.62); if (YEAR === 2027) Firework.launch('ram', lift(q), q, 1.0, 0, 1.6);
    const R = Math.random, n = IS_TOUCH ? 15 : 26; for (let i = 0; i < n; i++) { const a = i / n * TAU * 3 + R(), d = 120 + R() * 90, x = S.at.x + Math.cos(a) * d, z = S.at.z + Math.sin(a) * d; Firework.launch(Firework.KN[(R() * 7) | 0], new THREE.Vector3(x, S.at.y - 3, z), new THREE.Vector3(x, S.at.y + 55 + R() * 45, z), 0.8 + R() * 0.5, (R() * 99) | 0, i * 0.2); }
  }
  function islandEnd() { S = null; big(null); }
  const night = () => Dawn.on || (on() && SETTINGS.time !== 'day');
  // 수송기를 타는 동안: 섬 곳곳에서 (같은 시드)
  function plane() { if (!night() || !G.scene) return; const R = mulberry32((G.mseed ^ 0x2027) >>> 0), ps = W.pois || []; for (let i = 0; i < (IS_TOUCH ? 5 : 8); i++) { const p = ps.length ? ps[(R() * ps.length) | 0] : { x: 0, z: 0 }; Firework.show(new THREE.Vector3(p.x, heightAt(p.x, p.z), p.z), { r: 40, h: 120, n: 3, dur: 3, k: 1.9, R, wait: 1 + i * 3.1 }); } }
  // 자기장이 줄기 시작할 때: 다음 원 바깥 세 곳의 하늘
  function zone(ph) { if (!night() || !G.scene || !Zone.next) return; const R = mulberry32((G.mseed ^ (ph + 1) * 0x9e37) >>> 0), c = Zone.next, d = clamp(c.r + 170, 210, 430), a0 = R() * TAU; for (let i = 0; i < 3; i++) { const a = a0 + i * TAU / 3 + R() * 0.6, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d; Firework.show(new THREE.Vector3(x, Math.max(0, heightAt(x, z)), z), { r: 30, h: 105, n: IS_TOUCH ? 3 : 5, dur: 6, k: 1.5, R, wait: i * 1.6 }); } }
  // 이긴 자리를 둘러싸고 (10_victory.js)
  function win(p) { if (!night() || !G.scene) return; for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + Math.random() * 0.7, d = rnd(150, 210), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; Firework.show(new THREE.Vector3(x, Math.max(0, heightAt(x, z)), z), { r: 26, h: 62, n: IS_TOUCH ? 2 : 3, dur: 4, k: 1.6, R: Math.random, wait: 0.6 + i * 1.9 }); } }
  // 로비 위쪽 소식 카드 그림 (한 번만 그림): 바다 위 첫 해 · 청사초롱 · 연도
  let bn = null;
  function banner() {
    if (bn) return bn; const c = document.createElement('canvas'), W = 720, H = 240; c.width = W; c.height = H; const g = c.getContext('2d'), R = mulberry32(2027); let q = g.createLinearGradient(0, 0, 0, 168);
    for (const [o, k] of [[0, '#1d2450'], [0.4, '#5a3c72'], [0.72, '#d8604c'], [1, '#ffc46a']]) q.addColorStop(o, k); g.fillStyle = q; g.fillRect(0, 0, W, 168);
    q = g.createLinearGradient(0, 168, 0, H); q.addColorStop(0, '#e88a4e'); q.addColorStop(0.35, '#7a3f5a'); q.addColorStop(1, '#1a1c3c'); g.fillStyle = q; g.fillRect(0, 168, W, 72);
    q = g.createRadialGradient(500, 160, 8, 500, 160, 210); q.addColorStop(0, 'rgba(255,246,206,1)'); q.addColorStop(0.17, 'rgba(255,214,120,0.9)'); q.addColorStop(0.5, 'rgba(255,140,70,0.3)'); q.addColorStop(1, 'rgba(255,120,70,0)'); g.fillStyle = q; g.fillRect(240, 0, 480, 200);
    g.save(); g.beginPath(); g.rect(0, 0, W, 168); g.clip(); g.fillStyle = '#fff4cc'; g.beginPath(); g.arc(500, 156, 40, 0, TAU); g.fill(); g.restore();
    for (let i = 0; i < 46; i++) { const y = 170 + i * 1.5, w = (10 + R() * 62) * (1 - i / 70); g.fillStyle = `rgba(255,226,150,${(0.55 * (1 - i / 50)).toFixed(3)})`; g.fillRect(500 - w / 2 + (R() - 0.5) * 30, y, w, 1.4); }
    g.fillStyle = '#2a1c40'; g.beginPath(); g.moveTo(0, 168); for (let x = 0; x <= 300; x += 10) g.lineTo(x, 168 - 46 * Math.exp(-Math.pow((x - 90) / 84, 2)) - 18 * Math.exp(-Math.pow((x - 220) / 40, 2))); g.lineTo(300, 168); g.fill();
    for (const [x, y, s] of [[40, 50, 1.15], [112, 66, 1], [186, 56, 1.1]]) { g.strokeStyle = 'rgba(20,12,24,0.8)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, y - 18 * s); g.stroke(); q = g.createRadialGradient(x, y, 2, x, y, 58 * s); q.addColorStop(0, 'rgba(255,190,110,0.5)'); q.addColorStop(1, 'rgba(255,150,80,0)'); g.fillStyle = q; g.fillRect(x - 60 * s, y - 60 * s, 120 * s, 120 * s); g.fillStyle = '#e0403a'; g.fillRect(x - 13 * s, y - 18 * s, 26 * s, 20 * s); g.fillStyle = '#3568b8'; g.fillRect(x - 13 * s, y + 2 * s, 26 * s, 16 * s); g.fillStyle = 'rgba(255,236,190,0.5)'; g.fillRect(x - 6 * s, y - 18 * s, 12 * s, 36 * s); g.strokeStyle = '#8a2a20'; g.beginPath(); g.moveTo(x, y + 18 * s); g.lineTo(x, y + 34 * s); g.stroke(); }
    return (bn = c.toDataURL('image/jpeg', 0.86));
  }
  return { on, banner, YEAR, CELE, island, islandTick, islandEnd, plane, zone, win, pavilion, lamps, strand, lineObj, sheep, kite, roof, glowTex, dancheong, get busy() { return !!(S && S.go); } };
})();
