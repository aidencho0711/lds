// ============================================================
// 10_winter.js — 겨울·크리스마스 로비 (v20 크리스마스 업데이트 · v42.3 크리스마스 업데이트 v2 로 새 단장)
//  · WINTER.on(): 11월 15일 ~ 2월 15일 (기기 날짜) — 끝나면 저절로 원래 로비
//  · v42.3 「크리스마스 기지」: 성탄 저녁 하늘(깊은 파랑 → 복숭앗빛 지평선) · 반짝이는 눈밭(눈 결 그늘 · 반짝이 알갱이)
//    · 캐릭터 뒤 가운데 큰 트리 — 들쭉날쭉한 가지 7단 · 가지 끝 눈 · 금빛 반짝이 줄 · 색색 전구 140개(차례로 흐르며 반짝 · 빛 번짐) · 장식 공 46개 · 빛나는 별(빛살이 돎) · 붉은 트리 치마 · 아래 선물 더미
//    · 머리 위로 늘어진 전구 줄(따뜻한 흰 전구 · 빛 번짐) · 화환을 단 가로등(등불이 일렁임) · 창에 불이 켜진 통나무집(굴뚝 연기) · 새 눈사람(줄무늬 목도리 · 빗자루)
//    · 받침대는 붉은 벨벳과 금 테 · 내리는 눈 두 겹(가까운 큰 눈송이 · 먼 작은 눈) · 그림·모델 모두 코드로 (외부 에셋 없음)
//  · 성능(모바일): 전구 · 장식 공 · 선물 리본은 InstancedMesh(묶음마다 그리기 1번) · 빛 번짐은 점 묶음 · 점광원은 2개만 · 무작위는 고정 씨앗(늘 같은 모습)
//  · 캐릭터(가운데)와 그 뒤 차량(10_lobbies_garage.js), 왼쪽 창 · 오른쪽 위 공지판을 가리지 않게 — 장식은 뒤쪽 · 위쪽 · 옆쪽에
//  · 배경 음악: 이 파일은 소리를 내지 않음 — 크리스마스 로비 음악을 넣을 자리는 01_audio_lobby.js LobbyMus (v42.11 「첫눈 마을」 · Audio.music(true) 가 로비에서 켬)
// ============================================================
const WINTER = {
  on() { const d = new Date(), m = d.getMonth() + 1, day = d.getDate(); return m === 12 || m === 1 || (m === 11 && day >= 15) || (m === 2 && day <= 15); },
  fog: 0xdde6ee,
};
const WinterLobby = (() => {
  const SNOW = 0xf2f6f9;
  let snowMat = null; const snow = () => snowMat || (snowMat = new THREE.MeshLambertMaterial({ color: SNOW }));
  const cvTex = (n, draw) => { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); return new THREE.CanvasTexture(c); };
  const once = (f) => { let t = null; return () => t || (t = f()); };
  const glowTex = once(() => cvTex(64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }));
  const flakeTex = once(() => cvTex(32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); }));
  // 빛살 별 (반짝이 · 트리 별 빛살): 네 갈래 가는 빛 + 가운데 번짐
  const sparkTex = once(() => cvTex(128, (g, n) => {
    const c = n / 2, gr = g.createRadialGradient(c, c, 0, c, c, c * 0.5); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, n, n);
    g.globalCompositeOperation = 'lighter';
    for (const [a, L, w] of [[0, 1, 3.2], [Math.PI / 2, 1, 3.2], [Math.PI / 4, 0.62, 1.8], [-Math.PI / 4, 0.62, 1.8]]) { g.save(); g.translate(c, c); g.rotate(a); const lg = g.createLinearGradient(-c * L, 0, c * L, 0); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, 'rgba(255,255,255,0.95)'); lg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = lg; g.beginPath(); g.ellipse(0, 0, c * L, w, 0, 0, TAU); g.fill(); g.restore(); }
  }));
  // 눈밭 무늬: 바람에 쓸린 눈 결(옅은 푸른 그늘) + 반짝이는 얼음 알갱이 — 바둑판처럼 이어 붙임
  const snowTex = once(() => { const t = cvTex(256, (g, n) => {
    g.fillStyle = '#f4f7fa'; g.fillRect(0, 0, n, n); const R = mulberry32(77);
    for (let i = 0; i < 46; i++) { const x = R() * n, y = R() * n, r = 18 + R() * 46; for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); gr.addColorStop(0, `rgba(176,196,222,${0.1 + R() * 0.12})`); gr.addColorStop(1, 'rgba(176,196,222,0)'); g.fillStyle = gr; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); } }
    g.strokeStyle = 'rgba(190,206,226,0.35)'; g.lineWidth = 1.2; for (let i = 0; i < 14; i++) { const y = R() * n; g.beginPath(); for (let x = 0; x <= n; x += 8) g.lineTo(x, y + Math.sin(x * 0.05 + i) * 5); g.stroke(); }
    for (let i = 0; i < 520; i++) { const b = R(); g.fillStyle = b > 0.85 ? 'rgba(255,255,255,1)' : b > 0.5 ? 'rgba(214,232,255,0.9)' : 'rgba(255,250,236,0.8)'; g.fillRect(R() * n, R() * n, 1 + (b > 0.95 ? 1 : 0), 1 + (b > 0.95 ? 1 : 0)); }
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(22, 22); t.anisotropy = 4; return t; });
  // 니트 줄무늬 목도리 · 붉은 벨벳(받침대 · 트리 치마) 무늬
  const stripeTex = once(() => { const t = cvTex(64, (g, n) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f2efe6' : '#b3141f'; g.fillRect(0, i * n / 8, n, n / 8); } g.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 0; y < n; y += 4) for (let x = (y / 4) % 2 * 2; x < n; x += 4) g.fillRect(x, y, 2, 2); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
  const velvetTex = once(() => { const t = cvTex(128, (g, n) => { const gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n * 0.72); gr.addColorStop(0, '#8a1420'); gr.addColorStop(1, '#4e0a12'); g.fillStyle = gr; g.fillRect(0, 0, n, n); const R = mulberry32(9); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() > 0.5 ? '255,120,130' : '40,0,6'},${0.05 + R() * 0.08})`; g.fillRect(R() * n, R() * n, 1, 2); } g.strokeStyle = 'rgba(232,196,90,0.3)'; g.lineWidth = 1; g.beginPath(); g.arc(n / 2, n / 2, n * 0.47, 0, TAU); g.stroke(); }); return t; });
  const BULB = [0xff3040, 0xffc23a, 0x34ff7a, 0x3aa0ff, 0xfff0d0, 0xff5ad6];
  const lam = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {}));
  const std = (c, m, r, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, metalness: m, roughness: r }, o || {}));
  function mesh(geo, mat, x, y, z, ry = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; return m; }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
  // 같은 모양 여러 개 → InstancedMesh 하나 (list: [x, y, z, sx, sy, sz, rx, ry, rz, 색?])
  function inst(geo, mat, list, shadow) {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((a, i) => { _q.setFromEuler(_e.set(a[6] || 0, a[7] || 0, a[8] || 0)); _m.compose(_p.set(a[0], a[1], a[2]), _q, _s.set(a[3], a[4], a[5])); im.setMatrixAt(i, _m); if (a[9] !== undefined) im.setColorAt(i, _c.set(a[9])); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.castShadow = !!shadow; im.receiveShadow = true; return im;
  }
  // 빛 번짐 점 묶음 (전구마다 하나 · 색은 매 프레임 바꿀 수 있게)
  function glowPts(pos, cols, size) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cols), 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: glowTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true })); p.frustumCulled = false; return p;
  }

  // ---------- 큰 트리 ----------
  //  가지 단 7개: 원뿔 겉면을 각도마다 들쭉날쭉(가지 끝이 삐죽) · 단마다 짙은 초록/밝은 초록 · 가지 끝 눈 테
  //  금빛 반짝이 줄(나선 관) · 전구 140(InstancedMesh, 색이 위로 흐르며 반짝) + 빛 번짐 · 장식 공 46 · 별(빛살) · 트리 치마 · 선물 더미
  function bigTree(R) {
    const g = new THREE.Group(), rr = (a, b) => a + (b - a) * R();
    g.add(mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.9, 10), lam(0x4a2e1a), 0, 0.45, 0));
    const greens = [lam(0x153d27), lam(0x1d5233)], rimM = lam(0xeef4f8);
    const T = [[1.95, 1.25, 0.45], [1.72, 1.2, 1.0], [1.5, 1.12, 1.55], [1.26, 1.05, 2.08], [1.02, 0.96, 2.58], [0.78, 0.86, 3.04], [0.5, 0.78, 3.45]], top = 3.45 + 0.78;
    const radAt = (y) => { for (const [r, h, y0] of T) if (y >= y0 && y <= y0 + h) return r * (1 - (y - y0) / h); return 0.2; };
    T.forEach(([r, h, y], k) => {
      const geo = new THREE.ConeGeometry(r, h, 30, 3, true), P = geo.attributes.position, ph = R() * TAU;
      for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), yy = P.getY(i), d = Math.hypot(x, z); if (d < 1e-4) continue; const a = Math.atan2(z, x), u = (h / 2 - yy) / h, f = 1 + u * (0.16 * Math.max(0, Math.sin(a * 9 + ph)) - 0.05 + (R() - 0.5) * 0.08); P.setX(i, x * f); P.setZ(i, z * f); P.setY(i, yy - u * u * 0.12 * Math.max(0, Math.sin(a * 9 + ph))); }
      geo.computeVertexNormals();
      const m = mesh(geo, greens[k % 2], 0, y + h / 2, 0, k * 0.7); g.add(m);
      // 가지 끝 눈 테: 같은 들쭉날쭉 원뿔의 아래 가장자리만 얇게 (조금 크게)
      const sg = new THREE.ConeGeometry(r * 1.02, h * 0.16, 30, 1, true), SP = sg.attributes.position;
      for (let i = 0; i < SP.count; i++) { const x = SP.getX(i), z = SP.getZ(i), a = Math.atan2(z, x), f = 1 + 0.16 * Math.max(0, Math.sin(a * 9 + ph)) * (SP.getY(i) < 0 ? 1 : 0.6); SP.setX(i, x * f); SP.setZ(i, z * f); }
      sg.computeVertexNormals(); const s = mesh(sg, rimM, 0, y + h * 0.08, 0, k * 0.7); s.castShadow = false; g.add(s);
    });
    // 금빛 반짝이 줄: 아래에서 위로 4.5바퀴 감는 관
    const pts = []; for (let i = 0; i <= 160; i++) { const u = i / 160, y = 0.75 + u * 3.25, a = u * TAU * 4.5, rad = radAt(y) * 0.93 + 0.05; pts.push(new THREE.Vector3(Math.cos(a) * rad, y - 0.08 * Math.max(0, Math.sin(a * 2)), Math.sin(a) * rad)); }
    const tin = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 220, 0.04, 5), std(0xf2c64a, 0.55, 0.32, { emissive: 0x5a3a08, emissiveIntensity: 0.6 })); g.add(tin);
    // 전구: 다른 나선(5.5바퀴)을 따라 + 조금씩 흩뜨림
    const bl = [], gp = [], gc = [];
    for (let i = 0; i < 140; i++) { const u = i / 140, y = 0.7 + u * 3.35, a = u * TAU * 5.5 + 1.3 + (R() - 0.5) * 0.25, rad = radAt(y) * 0.96 + 0.05, x = Math.cos(a) * rad, z = Math.sin(a) * rad; bl.push([x, y, z, 1, 1, 1, 0, 0, 0, BULB[i % BULB.length]]); gp.push(x, y, z); gc.push(1, 1, 1); }
    const bulbs = inst(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), bl, false), glow = glowPts(gp, gc, 0.42);
    g.add(bulbs, glow);
    // 장식 공: 빨강 · 금 · 은청 · 에메랄드 · 흰 진주 (반짝이는 금속 — 빛이 닿는 쪽이 밝게)
    const OC = [0xc8142a, 0xe0b040, 0x9ab8e0, 0x1f8a52, 0xf4efe4, 0xb01890], ol = [], caps = [];
    for (let i = 0; i < 46; i++) { const y = 0.8 + (i / 46) * 3.0 + rr(-0.06, 0.06), a = i * 2.39996 + rr(-0.2, 0.2), rad = radAt(y) * 0.92 + 0.02, s = rr(0.8, 1.25) * (1.1 - y / 6); const x = Math.cos(a) * rad, z = Math.sin(a) * rad; ol.push([x, y, z, s, s, s, 0, 0, 0, OC[i % OC.length]]); caps.push([x, y + 0.115 * s, z, s, s, s]); }
    g.add(inst(new THREE.SphereGeometry(0.12, 14, 10), std(0xffffff, 0.45, 0.24), ol, true), inst(new THREE.CylinderGeometry(0.028, 0.028, 0.04, 6), std(0xd8b048, 0.9, 0.3), caps, false));
    // 별: 두께 있는 다섯 갈래 금 별 + 빛 번짐 + 도는 빛살
    const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.14 : 0.36; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } sh.closePath();
    const starG = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 2 }); starG.translate(0, 0, -0.04);
    const star = new THREE.Mesh(starG, std(0xffd65a, 0.8, 0.25, { emissive: 0xffb820, emissiveIntensity: 0.9 })); star.position.y = top + 0.32; g.add(star);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffd98a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(2.2); halo.position.y = top + 0.32; g.add(halo);
    const rays = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex(), color: 0xfff0c0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); rays.scale.setScalar(2.6); rays.position.y = top + 0.32; g.add(rays);
    // 트리 치마: 붉은 벨벳 + 흰 털 테
    const sk = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.75, 0.06, 32), lam(0xffffff, { map: velvetTex() })); sk.position.y = 0.03; sk.receiveShadow = true; g.add(sk);
    const fur = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.07, 6, 40), lam(0xf6f4ee)); fur.rotation.x = Math.PI / 2; fur.position.y = 0.06; g.add(fur);
    return { g, star, halo, rays, bulbs, glow, n: 140 };
  }
  // ---------- 선물 상자 더미 ----------
  //  상자(빨강 · 초록 · 금 · 파랑 · 흰 · 줄무늬)마다 리본 십자 + 매듭 고리 둘 · 모자 상자(원통)도 섞음 — 같은 색 재질은 하나로
  const giftMats = {}; const gm = (c) => giftMats[c] || (giftMats[c] = c === 'stripe' ? lam(0xffffff, { map: stripeTex() }) : std(c, 0.08, 0.55));
  function gifts(list) {
    const g = new THREE.Group(), box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 18), bow = new THREE.TorusGeometry(0.5, 0.17, 6, 12);
    for (const [x, z, w, h, d, c, rc, ry, round] of list) {
      const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry;
      b.add(mesh(round ? cyl : box, gm(c), 0, h / 2, 0)); b.children[0].scale.set(w, h, d);
      const rm = gm(rc), s = Math.min(w, d);
      const r1 = mesh(box, rm, 0, h / 2, 0); r1.scale.set(w * 1.02, h * 1.01, s * 0.16); b.add(r1);
      const r2 = mesh(box, rm, 0, h / 2, 0); r2.scale.set(s * 0.16, h * 1.01, d * 1.02); b.add(r2);
      for (const sx of [-1, 1]) { const k = mesh(bow, rm, sx * s * 0.13, h + s * 0.1, 0); k.scale.setScalar(s * 0.24); k.rotation.set(0, Math.PI / 2, sx * 0.55); b.add(k); }
      g.add(b);
    }
    return g;
  }
  // ---------- 눈사람: 눈덩이 셋 · 숯 눈·입·단추 · 당근 코 · 줄무늬 니트 목도리 · 붉은 띠 실크 모자(호랑가시) · 나뭇가지 팔 · 빗자루 ----------
  function snowman() {
    const g = new THREE.Group(), w = snow(), coal = lam(0x1a1a1c), brown = lam(0x5a3a22), scarf = lam(0xffffff, { map: stripeTex() });
    g.add(mesh(new THREE.SphereGeometry(0.55, 18, 14), w, 0, 0.48, 0)); g.add(mesh(new THREE.SphereGeometry(0.4, 18, 14), w, 0, 1.2, 0)); g.add(mesh(new THREE.SphereGeometry(0.28, 18, 14), w, 0, 1.72, 0));
    for (const x of [-0.09, 0.09]) g.add(mesh(new THREE.SphereGeometry(0.034, 6, 4), coal, x, 1.79, 0.24));
    for (let i = 0; i < 5; i++) { const a = -0.6 + i * 0.3; g.add(mesh(new THREE.SphereGeometry(0.02, 5, 4), coal, Math.sin(a) * 0.15, 1.63 - Math.cos(a) * 0.05 + 0.04, 0.245)); }
    for (const y of [1.06, 1.22, 1.38]) g.add(mesh(new THREE.SphereGeometry(0.04, 6, 4), coal, 0, y, 0.385 - (y - 1.22) * 0.12));
    const nose = mesh(new THREE.ConeGeometry(0.045, 0.26, 8), lam(0xf07a1a), 0, 1.72, 0.36); nose.rotation.x = Math.PI / 2; g.add(nose);
    const sc = mesh(new THREE.TorusGeometry(0.27, 0.075, 8, 20), scarf, 0, 1.5, 0); sc.rotation.x = Math.PI / 2; g.add(sc);
    const tail = mesh(new THREE.BoxGeometry(0.13, 0.42, 0.05), scarf, 0.17, 1.3, 0.25); tail.rotation.z = 0.22; g.add(tail);
    g.add(mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.03, 18), coal, 0, 1.96, 0)); g.add(mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.28, 18), coal, 0, 2.1, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.162, 0.165, 0.06, 18), lam(0xb3141f), 0, 2.0, 0));
    for (const [x, c] of [[0.09, 0x1d6a36], [0.14, 0x1d6a36], [0.115, 0xd0141e]]) g.add(mesh(new THREE.SphereGeometry(c === 0xd0141e ? 0.025 : 0.035, 6, 4), lam(c), x, 2.03, 0.12));
    for (const s of [1, -1]) { const arm = mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.8, 5), brown, s * 0.6, 1.32, 0); arm.rotation.z = s * -1.0; g.add(arm); const f = mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.2, 4), brown, s * 0.92, 1.58, 0.04); f.rotation.z = s * -0.3; g.add(f); }
    // 빗자루: 자루 + 짚 다발
    const br = new THREE.Group(); br.position.set(-0.62, 0, 0.18); br.rotation.z = 0.12;
    br.add(mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.7, 6), brown, 0, 0.95, 0)); br.add(mesh(new THREE.ConeGeometry(0.16, 0.42, 10), lam(0xc9a25a), 0, 0.12, 0)); g.add(br);
    return g;
  }
  // ---------- 가로등: 짙은 초록 쇠기둥 · 등불(일렁이는 빛 · 번짐) · 기둥의 화환과 붉은 리본 ----------
  function lantern() {
    const g = new THREE.Group(), iron = std(0x1c2a22, 0.6, 0.5), lampM = new THREE.MeshBasicMaterial({ color: 0xffd8a0 });
    g.add(mesh(new THREE.CylinderGeometry(0.07, 0.11, 3.0, 8), iron, 0, 1.5, 0)); g.add(mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.18, 8), iron, 0, 0.09, 0));
    g.add(mesh(new THREE.BoxGeometry(0.3, 0.42, 0.3), lampM, 0, 3.2, 0)); g.add(mesh(new THREE.ConeGeometry(0.28, 0.24, 4), iron, 0, 3.53, 0, Math.PI / 4)); g.add(mesh(new THREE.BoxGeometry(0.34, 0.05, 0.34), iron, 0, 2.98, 0));
    g.add(mesh(new THREE.ConeGeometry(0.2, 0.12, 4), snow(), 0, 3.66, 0, Math.PI / 4));
    const wr = mesh(new THREE.TorusGeometry(0.22, 0.07, 6, 16), lam(0x1d5a33), 0, 2.2, 0.12); g.add(wr);
    const bw = mesh(new THREE.TorusGeometry(0.06, 0.025, 5, 8), lam(0xc8141e), 0, 2.0, 0.17); g.add(bw);
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; g.add(mesh(new THREE.SphereGeometry(0.026, 5, 4), lam(0xd0141e), Math.cos(a) * 0.22, 2.2 + Math.sin(a) * 0.22, 0.19)); }
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffc070, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(1.7); halo.position.y = 3.2; g.add(halo);
    return { g, halo, lampM };
  }
  // ---------- 통나무집: 통나무 벽 · 눈 덮인 지붕 · 불 켜진 창(창살) · 문의 화환 · 굴뚝 연기 ----------
  function cabin() {
    const g = new THREE.Group(), log = lam(0x6a4428), log2 = lam(0x58381f), win = new THREE.MeshBasicMaterial({ color: 0xffc070 }), dark = lam(0x2a1a10);
    for (let i = 0; i < 9; i++) { const y = 0.16 + i * 0.3; const a = mesh(new THREE.CylinderGeometry(0.16, 0.16, 5.4, 8), i % 2 ? log : log2, 0, y, 1.85); a.rotation.z = Math.PI / 2; g.add(a); const b = mesh(new THREE.CylinderGeometry(0.16, 0.16, 5.4, 8), i % 2 ? log : log2, 0, y, -1.85); b.rotation.z = Math.PI / 2; g.add(b); for (const sx of [-2.55, 2.55]) { const c = mesh(new THREE.CylinderGeometry(0.16, 0.16, 4.0, 8), i % 2 ? log2 : log, sx, y + 0.15, 0); c.rotation.x = Math.PI / 2; g.add(c); } }
    g.add(mesh(new THREE.BoxGeometry(5.0, 2.7, 3.6), log2, 0, 1.35, 0));
    // 지붕: 두 판 + 위에 두툼한 눈
    for (const s of [1, -1]) { const r = mesh(new THREE.BoxGeometry(6.0, 0.16, 2.5), dark, 0, 3.35, s * 1.0); r.rotation.x = s * 0.72; g.add(r); const sn = mesh(new THREE.BoxGeometry(6.1, 0.2, 2.5), snow(), 0, 3.48, s * 1.03); sn.rotation.x = s * 0.72; g.add(sn); }
    // 창 둘(창살 십자) · 문 · 화환
    for (const x of [-1.5, 1.5]) { g.add(mesh(new THREE.BoxGeometry(0.9, 0.8, 0.06), win, x, 1.55, 1.83)); g.add(mesh(new THREE.BoxGeometry(0.06, 0.82, 0.08), dark, x, 1.55, 1.87)); g.add(mesh(new THREE.BoxGeometry(0.92, 0.06, 0.08), dark, x, 1.55, 1.87)); g.add(mesh(new THREE.BoxGeometry(1.0, 0.1, 0.18), snow(), x, 1.1, 1.92)); }
    g.add(mesh(new THREE.BoxGeometry(0.95, 1.9, 0.08), lam(0x7a1a1e), 0, 0.95, 1.86));
    const wr = mesh(new THREE.TorusGeometry(0.24, 0.08, 6, 16), lam(0x1d5a33), 0, 1.45, 1.95); g.add(wr); g.add(mesh(new THREE.TorusGeometry(0.06, 0.025, 5, 8), lam(0xd0141e), 0, 1.22, 1.98));
    // 굴뚝 + 연기
    g.add(mesh(new THREE.BoxGeometry(0.55, 1.6, 0.55), lam(0x7a4a3a), 1.6, 3.9, -0.6)); g.add(mesh(new THREE.BoxGeometry(0.62, 0.14, 0.62), snow(), 1.6, 4.72, -0.6));
    const smoke = [], sm = new THREE.SpriteMaterial({ map: glowTex(), color: 0xc8cfd8, transparent: true, opacity: 0.35, depthWrite: false });
    for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(sm.clone()); s.userData.ph = i / 7; g.add(s); smoke.push(s); }
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffa850, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.set(5.5, 2.2, 1); halo.position.set(0, 1.5, 2.2); g.add(halo);
    return { g, smoke, win, halo };
  }
  // ---------- 머리 위 전구 줄: 기둥 사이로 늘어진 따뜻한 흰 전구(InstancedMesh) + 빛 번짐 ----------
  function festoon(spans, cols) {
    const g = new THREE.Group(), wire = [], bl = [], gp = [], gc = [];
    for (const [x0, y0, z0, x1, y1, z1, sag] of spans) {
      const seg = [];
      for (let k = 0; k <= 24; k++) { const u = k / 24, x = lerp(x0, x1, u), z = lerp(z0, z1, u), y = lerp(y0, y1, u) - sag * Math.sin(Math.PI * u); seg.push(new THREE.Vector3(x, y, z)); if (k % 2 === 1) { const cc = cols ? _c.set(cols[bl.length % cols.length]) : _c.setRGB(1, 0.85, 0.55); bl.push([x, y - 0.08, z, 1, 1.3, 1, 0, 0, 0, cols ? cols[bl.length % cols.length] : 0xffe2a8]); gp.push(x, y - 0.08, z); gc.push(cc.r, cc.g, cc.b); } }
      wire.push(...seg.slice(0, -1).flatMap((v, i) => [v, seg[i + 1]]));
    }
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wire), new THREE.LineBasicMaterial({ color: 0x1a1a18 })));
    const bulbs = inst(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), bl, false), glow = glowPts(gp, gc, 0.55); g.add(bulbs, glow);
    return { g, glow, n: bl.length };
  }
  // ---------- 내리는 눈: 먼 작은 눈(많이) + 가까운 큰 눈송이(조금, 천천히 흔들리며) ----------
  function snowfall(n, size, box, sp0, sp1, op) {
    const pos = new Float32Array(n * 3), sp = new Float32Array(n), ph = new Float32Array(n), [x0, x1, y1, z0, z1] = box;
    for (let i = 0; i < n; i++) { pos[i * 3] = rnd(x0, x1); pos[i * 3 + 1] = rnd(0, y1); pos[i * 3 + 2] = rnd(z0, z1); sp[i] = rnd(sp0, sp1); ph[i] = rnd(0, TAU); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: flakeTex(), color: 0xffffff, transparent: true, opacity: op, depthWrite: false, sizeAttenuation: true }));
    pts.frustumCulled = false;
    return { pts, update(dt, t) { for (let i = 0; i < n; i++) { const j = i * 3; pos[j + 1] -= sp[i] * dt; pos[j] += Math.sin(t * 0.8 + ph[i]) * 0.3 * dt; pos[j + 2] += Math.cos(t * 0.6 + ph[i]) * 0.12 * dt; if (pos[j + 1] < 0) { pos[j + 1] = y1; pos[j] = rnd(x0, x1); pos[j + 2] = rnd(z0, z1); } } geo.attributes.position.needsUpdate = true; } };
  }
  // ---------- 눈밭 반짝이: 땅 위 얼음 알갱이가 하나씩 반짝 (색 밝기만 바꿈) ----------
  function glints(R, n) {
    const pos = [], col = [], ph = []; for (let i = 0; i < n; i++) { const a = R() * TAU, r = 2.6 + Math.sqrt(R()) * 16; pos.push(Math.cos(a) * r * 1.2, 0.04, -Math.abs(Math.sin(a)) * r + 3.5 * R()); col.push(0, 0, 0); ph.push(R() * TAU, 0.6 + R() * 1.6); }
    const p = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 0.16, map: sparkTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    p.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); p.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3)); p.frustumCulled = false;
    return { p, update(t) { const C = p.geometry.attributes.color; for (let i = 0; i < n; i++) { const k = Math.max(0, Math.sin(t * ph[i * 2 + 1] + ph[i * 2])) ** 12; C.setXYZ(i, k, k * 0.97, k * 0.9); } C.needsUpdate = true; } };
  }

  // sc: 로비 장면 · o: { ground, pad, trees: [[x, z], ...], posts: [[x, y, z], ...] }
  function build(sc, o) {
    if (o.ground) o.ground.material.color.setHex(0xe1e9ef);
    const R = mulberry32(1225), w = snow(), root = new THREE.Group(); sc.add(root);
    // 눈밭 (반짝이는 무늬) — 기본 땅 위에 살짝
    const sg = new THREE.Mesh(new THREE.CircleGeometry(95, 48), lam(0xffffff, { map: snowTex() })); sg.rotation.x = -Math.PI / 2; sg.position.y = 0.012; sg.receiveShadow = true; root.add(sg);
    // 기본 소품 위 눈: 나무 꼭대기 · 상자·컨테이너·모래주머니 위 · 눈 둔덕
    const cap = new THREE.ConeGeometry(0.7, 2.05, 7);
    for (const [x, z] of o.trees || []) root.add(mesh(cap, w, x, 3.98, z));
    for (const [x, y, z, sx, sz, ry] of [[-2.7, 0.83, -1.5, 1.24, 0.84, 0.3], [-2.5, 1.43, -1.6, 0.94, 0.64, 0.1], [12, 2.65, -15, 2.5, 6.2, 0.5], [-13, 2.65, -16, 2.5, 6.2, -0.4], [6.35, 0.76, -3.6, 2.9, 0.55, 0.1]]) root.add(mesh(new THREE.BoxGeometry(sx, 0.07, sz), w, x, y, z, ry));
    // 받침대: 붉은 벨벳 윗면 · 금 테 · 가장자리 눈
    const top = new THREE.Mesh(new THREE.CircleGeometry(2.18, 40), lam(0xffffff, { map: velvetTex() })); top.rotation.x = -Math.PI / 2; top.position.y = 0.205; top.receiveShadow = true; root.add(top);
    const gold = mesh(new THREE.TorusGeometry(2.2, 0.045, 6, 56), std(0xe0b040, 0.85, 0.3), 0, 0.2, 0); gold.rotation.x = Math.PI / 2; root.add(gold);
    const rim = mesh(new THREE.TorusGeometry(2.42, 0.1, 6, 48), w, 0, 0.12, 0); rim.rotation.x = Math.PI / 2; rim.scale.z = 0.6; root.add(rim);
    const mound = new THREE.SphereGeometry(1, 14, 8, 0, TAU, 0, Math.PI / 2);
    for (const [x, z, s] of [[-4.6, -1.0, 0.9], [4.4, -0.8, 0.8], [-7.5, -7.0, 1.6], [8.5, -9.0, 1.8], [-5.5, -12.5, 2.2], [6.2, -13.5, 2.0]]) { const m = mesh(mound, w, x, 0, z); m.scale.set(s, s * 0.32, s * 0.9); root.add(m); }
    // 큰 트리 (캐릭터 뒤 가운데) + 아래 선물 더미
    const T = bigTree(R); T.g.position.set(0.7, 0, -12.5); T.g.scale.setScalar(0.88); root.add(T.g);
    const GC = [0xc8142a, 0x1f6a3a, 0xe0b040, 0x2a5ac8, 0xf4f0e8, 'stripe', 0x7a1a8a], RC = [0xe8c45a, 0xf4f0e8, 0xc8142a, 0x1f6a3a];
    const gl = []; for (let i = 0; i < 16; i++) { const a = i * 2.39996 + 0.4, r = 1.25 + R() * 1.1, s = 0.3 + R() * 0.32; gl.push([0.7 + Math.cos(a) * r * 0.9, -12.5 + Math.sin(a) * r * 0.9 + 0.4, s * (0.9 + R() * 0.5), s * (0.6 + R() * 0.7), s * (0.9 + R() * 0.4), GC[i % GC.length], RC[i % RC.length], R() * 3, i % 5 === 3]); }
    // 받침대 옆 선물 (캐릭터 자리를 피해 왼쪽 뒤 · 오른쪽 앞)
    gl.push([-2.75, -0.35, 0.42, 0.36, 0.42, 0xc8142a, 0xe8c45a, 0.4, false], [-3.2, 0.05, 0.3, 0.5, 0.3, 'stripe', 0x1f6a3a, 0.2, true], [-2.6, 0.3, 0.26, 0.2, 0.32, 0x1f6a3a, 0xf4f0e8, 1.1, false],
      [3.05, 0.55, 0.44, 0.34, 0.4, 0xe0b040, 0xc8142a, -0.3, false], [3.45, 0.2, 0.3, 0.46, 0.3, 0x2a5ac8, 0xf4f0e8, 0.5, false], [3.3, 0.95, 0.26, 0.22, 0.3, 'stripe', 0xc8142a, 0.9, true]);
    root.add(gifts(gl));
    // 눈사람 (왼쪽 뒤) · 가로등 둘 · 통나무집 (오른쪽 뒤)
    const sm = snowman(); sm.position.set(-3.1, 0, -7.4); sm.rotation.y = 0.45; root.add(sm);
    const L = [lantern(), lantern()]; L[0].g.position.set(-4.3, 0, -3.6); L[0].g.rotation.y = 0.5; L[1].g.position.set(4.8, 0, -4.4); L[1].g.rotation.y = -0.6; for (const l of L) root.add(l.g);
    const C = cabin(); C.g.position.set(9.5, 0, -16); C.g.rotation.y = -0.55; root.add(C.g);
    // 머리 위 전구 줄: 기둥 넷(눈 덮인 나무 기둥) 사이로 · 트리 꼭대기 쪽으로 모이는 줄 둘
    const poleM = lam(0x4a3422), PX = [[-9, -7.5], [-3.6, -8.6], [4.6, -8.8], [9.6, -7.2]];
    for (const [x, z] of PX) { root.add(mesh(new THREE.CylinderGeometry(0.09, 0.12, 4.6, 7), poleM, x, 2.3, z)); root.add(mesh(new THREE.SphereGeometry(0.14, 8, 6), w, x, 4.62, z)); }
    const ty = 4.6 * 0.88 + 0.2, F = festoon([[-9, 4.5, -7.5, -3.6, 4.5, -8.6, 0.7], [-3.6, 4.5, -8.6, 4.6, 4.5, -8.8, 0.9], [4.6, 4.5, -8.8, 9.6, 4.5, -7.2, 0.7], [-3.6, 4.5, -8.6, 0.7, ty, -12.5, 0.35], [4.6, 4.5, -8.8, 0.7, ty, -12.5, 0.35]]);
    root.add(F.g);
    // 울타리 기둥 사이 색 전구 줄 (예전 것 · 묶음 하나로)
    if (o.posts && o.posts.length > 1) { const sp = []; for (let i = 0; i < o.posts.length - 1; i++) { const [x0, y0, z0] = o.posts[i], [x1, , z1] = o.posts[i + 1]; sp.push([x0, y0, z0, x1, y0, z1, 0.38]); } root.add(festoon(sp, BULB).g); }
    // 따뜻한 빛: 트리 앞 · 통나무집 창 (점광원은 둘만)
    const warm = new THREE.PointLight(0xffb060, 1.1, 11, 2); warm.position.set(0.7, 2.3, -10.4); root.add(warm);
    const warm2 = new THREE.PointLight(0xffa050, 0.8, 8, 2); warm2.position.set(8.2, 1.6, -13.8); root.add(warm2);
    // 눈 (먼 작은 눈 + 가까운 큰 눈송이) · 눈밭 반짝이
    const fall = snowfall(1300, 0.11, [-16, 16, 10, -24, 7], 0.45, 1.1, 0.9), near = snowfall(170, 0.13, [-6, 6, 5, -3.5, 2.6], 0.3, 0.65, 0.9), gli = glints(R, 220);
    root.add(fall.pts, near.pts, gli.p);
    // 트리 전구: 색마다 흐르는 반짝임 (instanceColor + 빛 번짐 색)
    const bC = T.bulbs.instanceColor, base = [], gC = T.glow.geometry.attributes.color; for (let i = 0; i < T.n; i++) base.push(new THREE.Color(BULB[i % BULB.length]));
    const fC = F.glow.geometry.attributes.color;
    return {
      root, keep: [T.star],   // keep: 매 프레임 움직이는 메시 — 나머지는 한 덩어리로 묶음 (10_lobbies_bake.js)
      env: { sky: 'dusk', skyAz: 0.7, skyTint: [1, 0.94, 1.06], top: 0x1c2f63, hor: 0xf2c2ac, fog: 0xc6cce0, near: 24, far: 120, sun: 0xffd6b0, sunI: 1.0, hemiS: 0xcad8f2, hemiG: 0x6a5c5c, hemiI: 0.7, dir: [0.5, 0.66, 0.56], tint: [0xd6dcf0, 0.25] },
      update(dt, t) {
        for (let i = 0; i < T.n; i++) { const u = i / T.n, k = 0.35 + 0.65 * Math.max(0, Math.sin(t * 2.4 - u * 18 + (i % 6))) ** 2, c = _c.copy(base[i]).multiplyScalar(0.3 + 0.9 * k); bC.setXYZ(i, c.r, c.g, c.b); gC.setXYZ(i, c.r * 0.8, c.g * 0.8, c.b * 0.8); }
        bC.needsUpdate = true; gC.needsUpdate = true;
        for (let i = 0; i < F.n; i++) { const k = 0.75 + 0.25 * Math.sin(t * 1.3 + i * 0.7); fC.setXYZ(i, k, k * 0.82, k * 0.5); } fC.needsUpdate = true;
        fall.update(dt, t); near.update(dt, t); gli.update(t);
        const k = 0.8 + 0.2 * Math.sin(t * 2.4); T.halo.scale.setScalar(2.0 + 0.5 * k); T.halo.material.opacity = 0.6 + 0.4 * k; T.star.rotation.y = Math.sin(t * 0.6) * 0.4; T.rays.material.rotation = t * 0.25; T.rays.scale.setScalar(2.4 + 0.4 * Math.sin(t * 1.7));
        for (const l of L) { const f = 0.85 + 0.1 * Math.sin(t * 9.1 + l.g.position.x) * Math.sin(t * 5.3); l.halo.material.opacity = f; l.lampM.color.setRGB(1, 0.82 * f + 0.1, 0.55 * f); }
        warm.intensity = 1.0 + 0.15 * Math.sin(t * 3.1) * Math.sin(t * 1.7);
        for (const s of C.smoke) { const u = (t * 0.12 + s.userData.ph) % 1; s.position.set(1.6 + u * 0.9 + Math.sin(t + s.userData.ph * 9) * 0.15, 4.9 + u * 3.2, -0.6 - u * 0.4); s.scale.setScalar(0.5 + u * 1.6); s.material.opacity = 0.42 * (1 - u) * Math.min(1, u * 6); }
        C.halo.material.opacity = 0.45 + 0.08 * Math.sin(t * 4.3) * Math.sin(t * 2.1);
      },
    };
  }
  return { build };
})();
