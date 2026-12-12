// ============================================================
// 05_models_iskin_tfx.js — v30.8 투척 무기 스킨: 던질 때 · 터진 뒤 효과를 스킨마다 다르게 (순수 외형)
//  · 표(TH)는 스킨 모양 id(ISHAPE 열쇠) → 테마. 15종 모두 터진 뒤 모습(폭발 불덩이·연기 기둥·파편 색 · 연막 색·무늬 · 불꽃 색 · 섬광 · 자기장)이 다르다
//    고급(초희귀 이상 — rar 3·4·5)은 던질 때 효과(손을 떠나는 자리)와 날아가는 꼬리 · 터질 때 큰 장식 · 전용 소리까지
//    희귀(rar 1)는 색 · 무늬 · 작은 장식만
//  · 경기 영향 없음: 피해 · 범위 · 지속 시간 · 신관 · 연막의 가림(입자 수 · 크기 · 불투명도 · 그림의 알파) · 불 · 자기장의 반경 · 섬광의 눈멀기는 06_combat.js 가 기본 그대로 계산
//    연막 · 연기 기둥 · 흙먼지 · 불 연기 색은 기본 색과 밝기(휘도)를 맞춘다 — 더 어둡거나 밝아서 더 가리거나 덜 가리지 않게 (fair)
//    연막 무늬는 그림의 색 채널에만 (알파는 기본 연기 그림을 그대로 복사)
//  · 다른 사람 · 봇: 던진 사람의 c.look 스킨(같이 하기에서 이미 동기화 · 봇은 07_bot_skin.js)으로 같은 모습 — 투척물 p.skin
//  · 성능: 품질 낮음이면 입자 절반 · 멀면 장식 생략(160m) · 오래 가는 효과(연막 · 불 · 자기장)의 틱은 미리 만든 옵션 객체만 씀(프레임마다 새 객체 없음)
//  · 난수는 Math.random (효과만) — 월드 rng 와 무관
// ============================================================
const ThrowFx = (() => {
  const TEX = {}, _c = new THREE.Color(), _d = new THREE.Color(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0);
  const K = () => SkinFx.kit, E = (P, pos, vx, vy, vz, col, size, life, o) => GunSkin.fx.emit(P, pos, vx, vy, vz, col, size, life, o);   // 나머지 인자 배열 없이 (틱마다 할당 X)
  const low = () => typeof SETTINGS !== 'undefined' && SETTINGS.quality === 'low';
  const QN = (n) => Math.max(1, Math.round(n * (low() ? 0.5 : 1)));
  const camD = (x, z) => (G.camera ? Math.hypot(x - G.camera.position.x, z - G.camera.position.z) : 0);
  const ctex = (key, W, H, fn) => { if (TEX[key]) return TEX[key]; const c = document.createElement('canvas'); c.width = W; c.height = H || W; fn(c.getContext('2d'), W, H || W); return (TEX[key] = new THREE.CanvasTexture(c)); };

  // ---------- 밝기 맞춤 (fair) ----------
  const lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  // hue 색을 ref 색과 같은 휘도로 (넘치면 흰색 쪽으로 섞어 맞춤)
  function fair(hue, ref) {
    _c.setHex(hue); _d.setHex(ref); const L = lum(_d), l0 = lum(_c) || 1e-4;
    _c.multiplyScalar(L / l0); const m = Math.max(_c.r, _c.g, _c.b);
    if (m > 1) { _c.r = Math.min(1, _c.r); _c.g = Math.min(1, _c.g); _c.b = Math.min(1, _c.b); const l1 = lum(_c); if (l1 < L) { const t = (L - l1) / (1 - l1); _c.lerp(_d.setRGB(1, 1, 1), t); } }
    return _c.getHex();
  }
  // 기본 색 ref 에 테마 색을 k 만큼 섞은 뒤 ref 휘도로
  const tint = (ref, hue, k) => { _c.setHex(ref).lerp(_d.setHex(hue), k); return fair(_c.getHex(), ref); };

  // ---------- 그림 ----------
  // 연막 무늬: 기본 연기 그림(06_combat.js FX smokeTex)을 그대로 복사한 뒤 'source-atop' 으로 색만 칠함 → 알파(가림)는 한 점도 다르지 않다
  function smokeMap(T, base) {
    const key = 'smk:' + T.pat; if (TEX[key]) return TEX[key];
    const img = base && base.image; if (!img) return base;
    const S = img.width, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
    g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-atop';
    const R = mulberry32(T.pat.length * 977 + 13);
    if (T.pat === 'moss') {   // 이끼 얼룩: 옅은 녹색 · 회색 덩이
      for (let i = 0; i < 26; i++) { const x = R() * S, y = R() * S, r = S * (0.06 + R() * 0.12), v = 0.84 + R() * 0.16; g.fillStyle = `rgba(${(255 * v * 0.92) | 0},${(255 * v) | 0},${(255 * v * 0.86) | 0},0.55)`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    } else if (T.pat === 'spray') {   // 물감이 흩뿌려진 연기: 가는 스프레이 점 · 흘러내린 줄
      for (let i = 0; i < 260; i++) { const x = R() * S, y = R() * S, v = 0.84 + R() * 0.16; g.fillStyle = `rgba(${(255 * v) | 0},${(255 * v) | 0},${(255 * v) | 0},0.7)`; g.fillRect(x, y, 1 + R() * 2, 1 + R() * 2); }
      g.strokeStyle = 'rgba(232,232,232,0.5)'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { const x = S * (0.2 + R() * 0.6), y = S * (0.3 + R() * 0.3); g.beginPath(); g.moveTo(x, y); g.lineTo(x + R() * 3 - 1.5, y + S * (0.1 + R() * 0.25)); g.stroke(); }
    } else if (T.pat === 'dusk') {   // 노을 결: 위로 갈수록 어두운 가로 띠
      for (let y = 0; y < S; y += 4) { const v = 0.86 + 0.14 * Math.sin(y * 0.21 + R() * 0.6); g.fillStyle = `rgba(${(255 * v) | 0},${(255 * v * 0.97) | 0},${(255 * v) | 0},0.5)`; g.fillRect(0, y, S, 4); }
    }
    g.globalCompositeOperation = 'source-over';
    return (TEX[key] = new THREE.CanvasTexture(c));
  }
  // 불꽃 그림: 06_combat.js Hazard flameTex 와 같은 윤곽 · 테마 색 세 단계
  const flameTex = (F) => ctex('flame:' + F.key, 64, 128, (g) => {
    const gr = g.createRadialGradient(32, 92, 2, 32, 80, 60); gr.addColorStop(0, F.c0); gr.addColorStop(0.25, F.c1); gr.addColorStop(0.6, F.c2); gr.addColorStop(1, F.c3);
    g.fillStyle = gr; g.beginPath(); g.moveTo(32, 0); g.quadraticCurveTo(62, 70, 52, 108); g.quadraticCurveTo(32, 128, 12, 108); g.quadraticCurveTo(2, 70, 32, 0); g.fill();
  });
  const halo = (g, S, r0, cols) => { const r = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, r0); cols.forEach(([s, c]) => r.addColorStop(s, c)); g.fillStyle = r; g.fillRect(0, 0, S, S); };
  // 번개 그을음(뇌운 코어): 가운데에서 갈라지는 청백 금
  const lichTex = () => ctex('lich', 256, 256, (g) => {
    halo(g, 256, 90, [[0, 'rgba(220,240,255,0.9)'], [0.3, 'rgba(90,160,255,0.35)'], [1, 'rgba(40,90,255,0)']]);
    const R = mulberry32(71); g.lineCap = 'round';
    for (let i = 0; i < 9; i++) { let x = 128, y = 128, a = i / 9 * TAU + R() * 0.4; const pts = [[x, y]]; for (let j = 0; j < 12; j++) { a += (R() - 0.5) * 1.2; x += Math.cos(a) * 9; y += Math.sin(a) * 9; pts.push([x, y]); }
      for (const [w, c] of [[6, 'rgba(80,150,255,0.6)'], [1.8, 'rgba(235,248,255,1)']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); g.stroke(); } }
  });
  // 경고 고리(경고 줄무늬): 노랑 · 검정 사선이 도는 원
  const hazTex = () => ctex('haz', 256, 256, (g) => {
    g.translate(128, 128);
    for (let i = 0; i < 24; i++) { const a0 = i / 24 * TAU, a1 = a0 + TAU / 24; g.fillStyle = i % 2 ? 'rgba(20,20,20,0.85)' : 'rgba(255,215,40,1)'; g.beginPath(); g.arc(0, 0, 124, a0, a1); g.arc(0, 0, 100, a1 + 0.08, a0 + 0.08, true); g.closePath(); g.fill(); }
    g.strokeStyle = 'rgba(255,215,40,0.9)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 84, 0, TAU); g.stroke();
    g.fillStyle = 'rgba(255,215,40,0.95)'; for (let i = 0; i < 3; i++) { g.rotate(TAU / 3); g.beginPath(); g.moveTo(0, -70); g.lineTo(14, -44); g.lineTo(-14, -44); g.closePath(); g.fill(); }
  });
  // 그래피티 얼룩(스프레이 캔): 분홍 · 하늘 물감 덩이와 흘러내린 자국 · 별 낙서
  const splatTex = () => ctex('splat', 256, 256, (g) => {
    const R = mulberry32(5);
    for (let i = 0; i < 34; i++) { const a = R() * TAU, d = Math.pow(R(), 0.7) * 104, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, r = 4 + R() * (22 - d * 0.14); g.fillStyle = i % 2 ? 'rgba(255,90,170,0.95)' : 'rgba(60,200,255,0.95)'; g.beginPath(); g.arc(x, y, Math.max(2, r), 0, TAU); g.fill(); }
    g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i / 10 * TAU, r = i % 2 ? 18 : 40; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.stroke();
  });
  // 포도주 얼룩(와인 병): 짙은 붉은 웅덩이 · 금빛 가장자리
  const wineTex = () => ctex('wine', 256, 256, (g) => {
    const R = mulberry32(9);
    for (let i = 0; i < 22; i++) { const a = R() * TAU, d = Math.pow(R(), 0.8) * 92, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, r = 10 + R() * 30; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(120,10,40,0.85)'); gr.addColorStop(0.8, 'rgba(90,5,30,0.6)'); gr.addColorStop(1, 'rgba(90,5,30,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  });
  // 사진 틀(카메라 플래시): 둥근 모서리 흰 틀 + 모서리 눈금
  const frameTex = () => ctex('frame', 256, 256, (g) => {
    g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 10; g.strokeRect(22, 22, 212, 212);
    g.lineWidth = 3; for (const [x, y, dx, dy] of [[8, 8, 1, 1], [248, 8, -1, 1], [8, 248, 1, -1], [248, 248, -1, -1]]) { g.beginPath(); g.moveTo(x, y + dy * 34); g.lineTo(x, y); g.lineTo(x + dx * 34, y); g.stroke(); }
    g.lineWidth = 2; g.beginPath(); g.arc(128, 128, 26, 0, TAU); g.moveTo(98, 128); g.lineTo(158, 128); g.moveTo(128, 98); g.lineTo(128, 158); g.stroke();
  });
  // 즉석 사진(카메라 플래시): 흰 테두리 · 하얗게 날아간 사진
  const photoTex = () => ctex('photo', 128, 160, (g) => {
    g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 128, 160); const gr = g.createRadialGradient(64, 60, 4, 64, 60, 70); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, '#d8dde8'); gr.addColorStop(1, '#7a8aa8'); g.fillStyle = gr; g.fillRect(10, 10, 108, 104);
    g.fillStyle = 'rgba(60,70,90,0.55)'; g.beginPath(); g.ellipse(64, 104, 26, 9, 0, 0, TAU); g.fill();
  });
  // 먹구름(폭풍 씨앗): 위가 밝은 둥근 덩이 여럿 (덮어 그리기)
  const cloudTex = () => ctex('cloud', 256, 128, (g) => {
    const R = mulberry32(17);
    for (let i = 0; i < 26; i++) { const x = 40 + R() * 176, y = 50 + R() * 40, r = 18 + R() * 26, v = (150 + (90 - y) * 1.2) | 0, gr = g.createRadialGradient(x, y - r * 0.3, 2, x, y, r); gr.addColorStop(0, `rgba(${v},${v + 8},${v + 20},0.85)`); gr.addColorStop(1, `rgba(${v},${v + 8},${v + 20},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  });
  // 공명 고리(공명기): 겹친 가는 원 · 눈금
  const resTex = () => ctex('reson', 256, 256, (g) => {
    g.translate(128, 128); g.strokeStyle = 'rgba(255,255,255,0.95)';
    for (const [r, w] of [[120, 4], [106, 1.5], [92, 1]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
    g.lineWidth = 2; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, r0 = i % 4 ? 112 : 98; g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * 120, Math.sin(a) * 120); g.stroke(); }
  });

  // ---------- 테마 표 ----------
  //  tier: 스킨 등급 (1 희귀 · 3 초희귀 · 4 슈퍼레어 · 5 울트라레어) · snd: 소리 종류(01_audio.js throwFx)
  //  boom: 폭발 색 (06_boom.js) — fire 불덩이 단계 · smoke 연기 기둥 색조 · spark 불티 · dirt 파편 · dust 흙먼지 · flash 섬광 · scr 화면 번쩍 · ring 바닥 고리 · core 속빛 · ember 잔불씨 · flame 잔불
  //  smk: 연막 — tint 입자 색(높이 순 · 기본 밝기로 맞춤) · pat 무늬 · mote 연기 속 작은 장식
  //  fire: 불 — 불꽃 그림 색 · smoke 불 연기 색조 · scorch 바닥 · ember 위로 오르는 불티
  //  field: 자기장 — dome · ring · arc 색 · burst 처음 번쩍
  //  flash: 섬광탄 번쩍 색 (눈멀기 판정·화면 하얘짐은 그대로)
  const TH = {
    // ----- 세열 -----
    f_desert: { tier: 1, boom: { fire: [[0, 0xfff6dc], [0.12, 0xffd27a], [0.3, 0xe8963a], [0.55, 0xa8622a], [0.8, 0x5a3a20], [1, 0x3a2a1c]], smoke: 0xb89870, dust: 0xd8bf90, dirt: [0xc8a878, 0xa88a5a, 0xe0c898, 0x8a6a44], spark: [0xffe0a0, 0xffc060, 0xfff2c8] }, sig: 'sand' },
    f_brass: { tier: 3, snd: 'brass', boom: { fire: [[0, 0xfffbe0], [0.12, 0xffe07a], [0.3, 0xf0a830], [0.55, 0xa86a14], [0.8, 0x4a3414], [1, 0x2a2016]], smoke: 0x8a6a2a, spark: [0xffe08a, 0xffc84a, 0xfff6d0], dirt: [0xd9a441, 0x9a7428, 0x3a3026, 0xffd27a], ring: 0xffd27a, ember: [0xffd27a, 0xffb43a] }, sig: 'brass', toss: 'brass' },
    f_seed: { tier: 4, snd: 'storm', boom: { fire: [[0, 0xf4fbff], [0.12, 0xbfe6ff], [0.3, 0x8fb4e8], [0.55, 0x4a5a8a], [0.8, 0x2a3044], [1, 0x1c2030]], smoke: 0x5a6a8a, spark: [0xdff4ff, 0x9fe8ff, 0xffffff], ring: 0xbfe6ff, core: [0xeaf8ff, 0x6fb4ff], ember: [0x9fe8ff, 0xdff4ff], flame: 0x6fb4ff, flash: 0xe0f2ff, scr: 'rgba(215,235,255,0.95)' }, sig: 'storm', toss: 'zap' },
    f_core: { tier: 5, snd: 'thunder', boom: { fire: [[0, 0xffffff], [0.1, 0xcfeaff], [0.28, 0x6fb4ff], [0.5, 0x3a4ab8], [0.78, 0x22244a], [1, 0x16182a]], smoke: 0x3a4a7a, spark: [0xffffff, 0x9fe8ff, 0x6fc0ff], dirt: [0x2a2e3a, 0x4a5068, 0x1a1c22, 0x6a7088], ring: 0x9fd8ff, core: [0xffffff, 0x4a9aff], ember: [0x6fc0ff, 0xe8f6ff], flame: 0x4a9aff, flash: 0xdfefff, scr: 'rgba(205,228,255,0.95)' }, sig: 'core', toss: 'core' },
    f_dusk: { tier: 3, boom: { fire: [[0, 0xfff2d0], [0.12, 0xffc35a], [0.3, 0xff8a3d], [0.55, 0xe0457b], [0.8, 0x6b3fa0], [1, 0x2c2150]], smoke: 0x6b3fa0, spark: [0xffd27a, 0xff8a3d, 0xe0457b], ring: 0xffb45a, ember: [0xff8a3d, 0xe0457b], flame: 0xff7a5a, flash: 0xffe0c0, scr: 'rgba(255,215,190,0.95)' } },
    // ----- 충격 -----
    i_hazard: { tier: 3, snd: 'hazard', boom: { fire: [[0, 0xfffbd8], [0.12, 0xffe23a], [0.3, 0xffb41a], [0.55, 0xb86a0e], [0.8, 0x3a2a14], [1, 0x1c1a16]], smoke: 0x5a5030, spark: [0xffe23a, 0xffffff, 0xff9a1a], ring: 0xffd23a, ember: [0xffd23a, 0xff8a1a] }, sig: 'hazard', toss: 'hazard' },
    i_hammer: { tier: 4, snd: 'anvil', boom: { fire: [[0, 0xffffff], [0.1, 0xffe2a0], [0.3, 0xff8a2a], [0.55, 0xc0400e], [0.8, 0x4a1a0c], [1, 0x241410]], smoke: 0x4a3028, spark: [0xffe0a0, 0xffb060, 0xffffff], dirt: [0x2a2a2e, 0x4a4a50, 0x6a6a70, 0x1a1a1e], ring: 0xffc080, ember: [0xff8a2a, 0xffe0a0] }, sig: 'anvil', toss: 'anvil' },
    // ----- 연막 -----
    s_moss: { tier: 1, smk: { tint: [0xa8c890, 0xb8d0a0, 0xc8d8b8], pat: 'moss', mote: 'spore' }, sig: 'leaf' },
    s_spray: { tier: 4, snd: 'spray', smk: { tint: [0xff8ac0, 0x7ad8ff, 0xffb0d8, 0x9ae6ff], mix: 1, pat: 'spray', mote: 'paint' }, sig: 'graffiti', toss: 'spray' },
    s_dusk: { tier: 3, smk: { tint: [0xffb07a, 0xf08ab0, 0xc89ad8, 0xa8a0e0], pat: 'dusk', mote: 'star' } },
    // ----- 화염병 -----
    m_wine: { tier: 3, snd: 'glass', fire: { key: 'wine', c0: 'rgba(255,230,240,1)', c1: 'rgba(255,80,130,0.9)', c2: 'rgba(190,20,70,0.5)', c3: 'rgba(120,0,40,0)', smoke: 0x6a2a4a, ember: [0xffd27a, 0xff6a9a], scorch: 'wine' }, sig: 'glass', toss: 'wine' },
    m_crucible: { tier: 5, snd: 'molten', fire: { key: 'cruc', c0: 'rgba(255,255,245,1)', c1: 'rgba(255,236,150,0.95)', c2: 'rgba(255,170,40,0.5)', c3: 'rgba(255,110,0,0)', smoke: 0x6a5034, ember: [0xffe0a0, 0xffffff, 0xffb040], scorch: 'molten' }, sig: 'molten', toss: 'molten' },
    // ----- 섬광 -----
    l_chrome: { tier: 1, flash: 0xeaf4ff, sig: 'glint' },
    l_bulb: { tier: 4, snd: 'shutter', flash: 0xfff2d8, sig: 'photo', toss: 'bulb' },
    // ----- 자기장 -----
    z_reson: { tier: 3, snd: 'reson', field: { dome: 0x8a5cff, ring: 0xd0b8ff, arc: 0xe8d8ff, burst: 0xb08cff, rip: 0xb89cff, orb: 0x7ae0ff }, sig: 'reson', toss: 'reson' },
  };
  for (const k in TH) TH[k].id = k;
  // 이 투척물(p.skin)의 테마
  const ofSkin = (skin) => { const S = skin && Body.SKINS[skin]; return S ? TH[S.shape] || null : null; };
  const of = (p) => (p && p.skin ? ofSkin(p.skin) : null);

  // ---------- 폭발 색 (06_boom.js blast 의 o.th) — 연기 · 흙먼지 색은 기본 밝기로 ----------
  function palette(t, D) {
    if (t._pl) return t._pl;
    const B = t.boom || {}, ST = (a) => a.map(([u, h]) => [u, new THREE.Color(h)]);
    const pl = Object.assign({}, D);
    if (B.fire) pl.fire = ST(B.fire);
    if (B.smoke) pl.smoke = ST(D.smokeHex.map(([u, h]) => [u, tint(h, B.smoke, u < 0.1 ? 0.35 : 0.6)]));
    if (B.dust) pl.dust = tint(D.dust, B.dust, 0.85);
    for (const k of ['spark', 'dirt', 'ring', 'core', 'ember', 'flame', 'flash', 'scr']) if (B[k] !== undefined) pl[k] = B[k];
    return (t._pl = pl);
  }

  // ---------- 연막 (06_combat.js FX.smoke · updateSmoke) ----------
  //  입자 색: 기본 연기(0xd8dad6)와 같은 밝기 — 높이(oy)에 따라 tint 순서로
  function smokeTint(t, i, oy) { const L = t.smk.tint, j = t.smk.mix ? i % L.length : Math.min(L.length - 1, Math.floor(oy / 0.8 * L.length)); return fair(L[j], 0xd8dad6); }
  const O_SPORE = { g: 0.12, drag: 0.8, so: 0.55 }, O_PAINT = { g: -5, drag: 0.4, sq: 1, so: 0.85 }, O_STAR = { grow: -0.3, so: 0.2 }, O_EMB = { g: 0.6, drag: 0.9, so: 0.35 }, O_SPK = { g: -6, drag: 1.4, so: 0.3 }, O_MOTE = { g: 0.2, drag: 1.2, so: 0.3 };
  // 연기 속 작은 장식 (연막이 퍼진 뒤 · 연기 반경 안쪽에서 · 가림에 거의 영향 없는 작은 점)
  function smokeTick(s, dt) {
    const t = s.th; if (!t || !t.smk || s.r < 1 || s.t > s.life - 2.5) return;
    if (camD(s.x, s.z) > 90) return;
    s.mAcc = (s.mAcc || 0) + dt * (low() ? 3 : 6);
    if (s.mAcc < 1) return; s.mAcc -= 1;
    const P = K().pool(), a = Math.random() * TAU, rr = Math.sqrt(Math.random()) * s.r * 0.9;
    _v.set(s.x + Math.cos(a) * rr, s.y + 0.4 + Math.random() * s.r * 0.7, s.z + Math.sin(a) * rr);
    const m = t.smk.mote;
    if (m === 'spore') E(P, _v, rnd(-0.2, 0.2), rnd(0.1, 0.4), rnd(-0.2, 0.2), Math.random() < 0.5 ? 0xc8f0a0 : 0x9ad870, 0.05, rnd(1.6, 2.6), O_SPORE);
    else if (m === 'paint') E(P, _v, rnd(-0.3, 0.3), rnd(0, 0.5), rnd(-0.3, 0.3), Math.random() < 0.5 ? 0xff4aa8 : 0x3ac8ff, 0.06, rnd(0.8, 1.3), O_PAINT);
    else if (m === 'star') E(P, _v, 0, rnd(0.05, 0.25), 0, Math.random() < 0.6 ? 0xfff2d0 : 0xffd27a, rnd(0.05, 0.09), rnd(0.8, 1.5), O_STAR);
  }

  // ---------- 불 (06_combat.js Hazard.fire) ----------
  function fireLook(h, t, g) {
    const F = t.fire; h.flameMap = flameTex(F);
    for (const s of h.fl) s.material.map = h.flameMap;
    if (F.scorch === 'wine') { h.scorch.material.color.setHex(0x2a0614); }
    if (F.scorch === 'molten') {   // 쇳물 웅덩이: 빛나는 금 (더하기) — 불이 꺼질 때 같이 식음
      const m = new THREE.Mesh(K().geo().plane, K().addMat(K().tex.lava(), 0xfff0c0)); m.position.y = 0.05; m.renderOrder = 3; m.material.opacity = 0; g.add(m); h.pool = m;
    }
    if (F.scorch === 'wine') {
      const m = new THREE.Mesh(K().geo().plane, new THREE.MeshBasicMaterial({ map: wineTex(), transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); m.position.y = 0.04; m.rotation.y = Math.random() * TAU; m.renderOrder = 2; g.add(m); h.pool = m;
    }
  }
  // 불 연기 색 (기본 두 색과 같은 밝기)
  const fireSmoke = (t, dark) => (t._fs || (t._fs = [fair(t.fire.smoke, 0x3a3532), fair(tint(0x5a4a3a, t.fire.smoke, 0.7), 0x5a4a3a)]))[dark ? 0 : 1];
  function fireTick(h, dt, fade) {
    const t = h.th, F = t.fire;
    if (h.pool) { h.pool.scale.setScalar(h.r * (F.scorch === 'wine' ? 2.5 : 1.9)); h.pool.material.opacity = (F.scorch === 'wine' ? 0.8 : 0.85) * Math.min(1, h.t * 3) * fade; if (F.scorch === 'molten') { const c = h.pool.material.color, k = clamp(h.t / h.life, 0, 1); c.setRGB(1, 0.94 - k * 0.35, 0.75 - k * 0.6); } }
    h.eAcc = (h.eAcc || 0) + dt * (low() ? 5 : 10); if (h.eAcc < 1) return; h.eAcc -= 1;
    const P = K().pool(), a = Math.random() * TAU, rr = Math.sqrt(Math.random()) * h.r;
    _v.set(h.x + Math.cos(a) * rr, h.y + 0.3, h.z + Math.sin(a) * rr);
    const c = F.ember[(Math.random() * F.ember.length) | 0];
    if (F.scorch === 'molten' && Math.random() < 0.18) { for (let i = 0; i < QN(8); i++) E(P, _v, rnd(-1.2, 1.2), rnd(3, 6), rnd(-1.2, 1.2), F.ember[i % 3], rnd(0.04, 0.07), rnd(0.6, 1.1), O_SPK); }   // 쇳물이 튀어 오름
    else E(P, _v, rnd(-0.3, 0.3), rnd(0.8, 2), rnd(-0.3, 0.3), c, rnd(0.04, 0.07), rnd(0.9, 1.6), O_EMB);
  }

  // ---------- 자기장 (06_combat.js Hazard.field) ----------
  function fieldLook(h, t, g) {
    const F = t.field; h.dome.material.color.setHex(F.dome); h.ring.material.color.setHex(F.ring); for (const l of h.arcs) l.material.color.setHex(F.arc);
    // 공명 물결 3겹 · 공중에 기운 궤도 고리 2개 — 미리 만들어 매 프레임 크기·투명도만
    h.rip = []; for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(K().geo().plane, K().addMat(resTex(), F.rip)); m.position.y = 0.07 + i * 0.01; m.renderOrder = 4; m.material.opacity = 0; g.add(m); h.rip.push(m); }
    h.orb = []; for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(K().geo().plane, K().addMat(K().tex.ring(), F.orb)); m.renderOrder = 5; m.material.opacity = 0; g.add(m); h.orb.push(m); }
  }
  function fieldTick(h, dt, fade) {
    const F = h.th.field;
    for (let i = 0; i < h.rip.length; i++) { const m = h.rip[i], u = (h.t * 0.7 + i / 3) % 1; m.scale.setScalar(Math.max(0.01, h.r * 2 * u)); m.rotation.y = h.t * (i % 2 ? -0.6 : 0.6); m.material.opacity = 0.7 * (1 - u) * fade; }
    for (let i = 0; i < h.orb.length; i++) { const m = h.orb[i]; m.position.y = h.r * (0.35 + 0.2 * i) + Math.sin(h.t * 1.3 + i) * 0.15; m.rotation.set(0.5 * (i ? -1 : 1) + Math.sin(h.t * 0.8) * 0.15, h.t * (i ? -1.4 : 1.1), 0); m.scale.setScalar(h.r * (1.1 - i * 0.35)); m.material.opacity = 0.55 * fade; }
    h.eAcc = (h.eAcc || 0) + dt * (low() ? 4 : 8); if (h.eAcc < 1 || camD(h.x, h.z) > 90) return; h.eAcc -= 1;
    const a = Math.random() * TAU; _v.set(h.x + Math.cos(a) * h.r * 0.95, h.y + 0.2, h.z + Math.sin(a) * h.r * 0.95);
    E(K().pool(), _v, 0, rnd(1, 2.2), 0, Math.random() < 0.5 ? F.rip : F.orb, rnd(0.05, 0.08), rnd(0.8, 1.2), O_MOTE);
  }
  function hazardEnd(h) { for (const o of [h.pool].concat(h.rip || [], h.orb || [])) if (o) o.material.dispose(); }

  // ---------- 던질 때 (ItemFx.toss 뒤) ----------
  const O_THR = { g: -9.8, drag: 0.3, sq: 1, so: 0.9 }, O_DRIP = { g: -9.8, drag: 0.2, so: 0.4 }, O_FAN = { g: -4, drag: 2, so: 0.3 };
  function toss(p) {
    const t = of(p); if (!t || !t.toss || !G.camera || camD(p.x, p.z) > 60) return;
    const sp = Math.hypot(p.vx, p.vy, p.vz) || 1, own = p.owner && p.owner.isPlayer, f = own ? 0.55 : 0.12;
    _v.set(p.x + p.vx / sp * f, p.y + p.vy / sp * f, p.z + p.vz / sp * f); const P = K().pool(), dx = p.vx / sp, dy = p.vy / sp, dz = p.vz / sp;
    switch (t.toss) {
      case 'brass': for (let i = 0; i < QN(5); i++) E(P, _v, rnd(-1.5, 1.5), rnd(2, 4), rnd(-1.5, 1.5), i % 2 ? 0xd9a441 : 0xffd27a, 0.035, 0.9, O_THR); break;   // 탄피가 튕겨 나감
      case 'zap': case 'core': {
        const n = t.toss === 'core' ? 3 : 1; for (let i = 0; i < n; i++) { _w.set(_v.x - dx * 0.4 + rnd(-0.2, 0.2), _v.y - dy * 0.4 + rnd(-0.2, 0.2), _v.z - dz * 0.4 + rnd(-0.2, 0.2)); K().arc(_w, _v, i ? 0x9fd8ff : 0xe8f6ff, own ? 0.02 : 0.04, 0.22); }
        if (t.toss === 'core') { K().glow(_v, 0x8fd0ff, own ? 0.8 : 1.6, 0.25); if (own || p.lab) K().light(_v, 0x8fd0ff, 4, 0.25); }   // 빛은 벽 너머 표면도 밝혀 내가 던질 때만 break;
      }
      case 'hazard': K().glow(_v, 0xffc800, own ? 0.6 : 1.2, 0.18); K().delayed(0.16, () => K().glow(_v.clone(), 0xff8a1a, own ? 0.5 : 1, 0.16)); break;   // 경고등 두 번 깜빡
      case 'anvil': for (let i = 0; i < QN(14); i++) E(P, _v, dx * rnd(3, 7) + rnd(-2, 2), dy * rnd(3, 7) + rnd(-0.5, 2), dz * rnd(3, 7) + rnd(-2, 2), i % 3 ? 0xffb060 : 0xffffff, rnd(0.02, 0.04), rnd(0.25, 0.5), O_FAN); break;   // 모루를 친 듯 불똥 부채
      case 'spray': for (let i = 0; i < QN(8); i++) FX.puff(_v.x + dx * i * 0.12 + rnd(-0.06, 0.06), _v.y + dy * i * 0.12, _v.z + dz * i * 0.12 + rnd(-0.06, 0.06), i % 2 ? 0xff6fb0 : 0x46c8ff, 0.05 + i * 0.02, 0.35 + i * 0.04, 2.2, 0.1); break;   // 칙 — 스프레이 한 번
      case 'wine': for (let i = 0; i < QN(6); i++) E(P, _v, rnd(-1, 1), rnd(0.5, 2), rnd(-1, 1), i % 2 ? 0xb0103a : 0xffd27a, 0.03, 0.6, O_DRIP); break;
      case 'molten': for (let i = 0; i < QN(8); i++) E(P, _v, dx * 2 + rnd(-1, 1), rnd(0, 1.5), dz * 2 + rnd(-1, 1), i % 2 ? 0xffe0a0 : 0xff8a2a, rnd(0.03, 0.05), rnd(0.5, 0.8), O_DRIP); K().glow(_v, 0xffc060, own ? 0.5 : 1, 0.2); break;   // 쇳물 방울 · 부싯돌 불빛
      case 'bulb': K().glow(_v, 0xff3a3a, own ? 0.35 : 0.7, 0.3); K().glow(_v, 0xfff6d8, own ? 0.7 : 1.4, 0.12); break;   // 충전등 · 작은 번쩍
      case 'reson': for (let i = 0; i < QN(12); i++) { const a = i / 12 * TAU; E(P, _v, Math.cos(a) * 1.4, Math.sin(a) * 1.4, -Math.cos(a) * 0.5, i % 2 ? 0x8a5cff : 0xd0b8ff, 0.03, 0.4, O_MOTE); } break;
    }
    if (t.snd && Audio.throwFx) Audio.throwFx(t.snd, 'toss', own ? null : { x: p.x, y: p.y, z: p.z });
  }

  // ---------- 터질 때 장식 (ItemFx.burst 뒤 · 기본 폭발·연막·불·섬광·자기장 위에) ----------
  const O_CASE = { g: -11, drag: 0.3, sq: 1, so: 1 }, O_SAND = { g: -9, drag: 0.6, sq: 1, so: 0.95 }, O_RAIN = { g: -6, drag: 0, sq: 1, so: 0.4 }, O_SHARD = { g: -10, drag: 0.4, sq: 1, so: 0.7 }, O_GLINT = { g: -7, drag: 0.6, sq: 1, so: 0.15 }, O_LEAF = { g: -1.2, drag: 1.4, sq: 1, so: 0.9 };
  function ringOn(gp, c, r, dur, tex, delay) { K().ring(gp, c, r, dur, tex, delay || 0); }
  // 바닥에 덮어 그리는 자국 (그래피티) — 더하기가 아니라 덮어 그리기
  function stain(gp, tex, size, dur) {
    const m = new THREE.Mesh(K().geo().plane, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
    K().lay(m, gp, 0.04); m.rotateY(Math.random() * TAU); m.scale.setScalar(size); m.renderOrder = 2;
    K().add(m, dur, (e, u) => { m.material.opacity = Math.min(1, u * 30) * (u < 0.85 ? 0.92 : 0.92 * (1 - (u - 0.85) / 0.15)); });
  }
  function burst(p) {
    const t = of(p); if (!t || !t.sig || typeof SkinFx === 'undefined' || !SkinFx.kit) return;
    const d = camD(p.x, p.z); if (d > 160) return;
    const kit = K(), gp = kit.ground(p.x, p.y, p.z), c = new THREE.Vector3(p.x, gp.y + 0.6, p.z), P = kit.pool(), near = d < 70;
    switch (t.sig) {
      case 'sand': {   // 모래 폭풍 고리 · 모래알
        ringOn(gp, 0xe8d0a0, 7, 0.8);
        for (let i = 0; i < QN(near ? 24 : 10); i++) E(P, c, rnd(-6, 6), rnd(2, 7), rnd(-6, 6), [0xd8bf90, 0xc8a878, 0xe8d8b0][i % 3], rnd(0.04, 0.07), rnd(0.9, 1.5), O_SAND);
        break;
      }
      case 'brass': {   // 탄피 비 · 금빛 고리 · 반짝
        ringOn(gp, 0xffd27a, 6.5, 0.6); kit.card(c.clone().setY(c.y + 0.6), kit.tex.star4(), 0xffe6a0, 0.4, (m, u) => { m.scale.setScalar(4 * (0.3 + u)); m.material.opacity = (1 - u) * (1 - u); m.rotateZ(0.04); });
        for (let i = 0; i < QN(near ? 30 : 12); i++) E(P, c, rnd(-4, 4), rnd(6, 11), rnd(-4, 4), [0xd9a441, 0xffd27a, 0x9a7428][i % 3], rnd(0.045, 0.06), rnd(1.4, 2), O_CASE);
        break;
      }
      case 'storm': {   // 머리 위 먹구름 → 작은 번개 셋 · 비 · 바닥 소용돌이
        const top = new THREE.Vector3(p.x, gp.y + 5.5, p.z), cl = new THREE.Mesh(kit.vplane(), new THREE.MeshBasicMaterial({ map: cloudTex(), color: 0x7a86a0, transparent: true, opacity: 0, depthWrite: false })); cl.position.copy(top); cl.renderOrder = 6;
        kit.add(cl, 2.4, (e, u) => { if (G.camera) cl.quaternion.copy(G.camera.quaternion); cl.scale.set(9 * (0.5 + 0.5 * Math.min(1, u * 4)), 4.5 * (0.5 + 0.5 * Math.min(1, u * 4)), 1); cl.material.opacity = 0.85 * Math.min(1, u * 5) * (u > 0.7 ? (1 - u) / 0.3 : 1);
          if (e.dt && u < 0.75) { e.acc = (e.acc || 0) + e.dt * (low() ? 25 : 50); while (e.acc > 1) { e.acc--; _w.set(p.x + rnd(-3, 3), top.y - 0.8, p.z + rnd(-3, 3)); E(kit.pool(), _w, 0, -14, 0, 0xbfd8ff, 0.025, 0.35, O_RAIN); } } });
        for (let i = 0; i < 3; i++) kit.delayed(0.2 + i * 0.35, () => { _w.set(p.x + rnd(-2.5, 2.5), gp.y, p.z + rnd(-2.5, 2.5)); kit.bolt(new THREE.Vector3(p.x + rnd(-1.5, 1.5), top.y - 0.5, p.z + rnd(-1.5, 1.5)), _w.clone(), { c: 0x9fd8ff }, 0.3); kit.glow(_w.clone().setY(_w.y + 0.4), 0xbfe6ff, 2.5, 0.25); });
        kit.spinDecal(gp, kit.tex.swirl(), 5, 1.8, 0x9fd8ff, 1.6, 0.3);
        break;
      }
      case 'core': {   // 하늘에서 내려꽂는 낙뢰 · 전기 돔 · 번개 그을음 · 바닥을 달리는 전기
        kit.bolt(new THREE.Vector3(p.x + rnd(-4, 4), gp.y + 38, p.z + rnd(-4, 4)), c.clone().setY(gp.y + 0.1), { c: 0x6fc0ff }, 0.55);
        kit.dome(c, 0x6fc0ff, 4.8, 0.9); kit.decal(gp, lichTex(), 6.5, 3.2, 0xdff0ff, 0x1a3a6a); kit.light(c, 0x8fd0ff, 12, 0.7);
        ringOn(gp, 0xbfe6ff, 8, 0.6); ringOn(gp, 0x4a9aff, 5, 0.9, null, 0.12);
        for (let i = 0; i < (low() ? 3 : 6); i++) kit.delayed(i * 0.16, () => { const a = Math.random() * TAU, r = rnd(1.5, 4.5); _v.set(p.x + Math.cos(a) * r, gp.y + 0.15, p.z + Math.sin(a) * r); _w.set(p.x + Math.cos(a + rnd(0.5, 1.4)) * rnd(0.5, 3), gp.y + 0.15, p.z + Math.sin(a + rnd(0.5, 1.4)) * rnd(0.5, 3)); kit.arc(_v, _w, Math.random() < 0.5 ? 0xe8f6ff : 0x6fc0ff, 0.08, 0.25); });
        break;
      }
      case 'hazard': {   // 도는 경고 고리 · 노란 경광 두 번
        kit.spinDecal(gp, hazTex(), 6, 1.6, 0xffffff, 1.4, 0.35); ringOn(gp, 0xffd23a, 5.5, 0.5);
        kit.glow(c, 0xffc800, 5, 0.22); kit.delayed(0.28, () => kit.glow(c, 0xff8a1a, 4, 0.22));
        break;
      }
      case 'anvil': {   // 모루 불똥 부채 · 달아오른 금 · 충격 고리 둘
        kit.decal(gp, kit.tex.lava(), 3.6, 2.6, 0xffd090, 0x3a0800); ringOn(gp, 0xffb060, 6, 0.45); ringOn(gp, 0xffe0a0, 3.5, 0.5, null, 0.08); kit.glow(c, 0xff9a3a, 4, 0.5);
        for (let i = 0; i < QN(near ? 56 : 20); i++) { const a = Math.random() * TAU, s = rnd(8, 16); E(P, c, Math.cos(a) * s, rnd(0.5, 3.5), Math.sin(a) * s, [0xffe0a0, 0xffb060, 0xffffff][i % 3], rnd(0.03, 0.05), rnd(0.4, 0.8), O_FAN); }
        break;
      }
      case 'leaf': {   // 이끼 잎이 흩날림
        ringOn(gp, 0x9fd88a, 4.5, 1);
        for (let i = 0; i < QN(14); i++) E(P, c, rnd(-2.5, 2.5), rnd(1.5, 3.5), rnd(-2.5, 2.5), [0x6a9a4a, 0x8ab85a, 0xa8c878][i % 3], rnd(0.05, 0.08), rnd(1.6, 2.4), O_LEAF);
        break;
      }
      case 'graffiti': {   // 바닥 물감 얼룩(연막 시간 동안) · 물감 방울
        stain(gp, splatTex(), 6.5, 17); ringOn(gp, 0xff6fb0, 5, 0.7); ringOn(gp, 0x46c8ff, 6.5, 0.8, null, 0.1);
        for (let i = 0; i < QN(near ? 30 : 12); i++) E(P, c, rnd(-4, 4), rnd(2, 6), rnd(-4, 4), i % 2 ? 0xff4aa8 : 0x3ac8ff, rnd(0.05, 0.08), rnd(0.8, 1.3), O_PAINT);
        break;
      }
      case 'glass': {   // 깨진 녹색 병 조각 · 포도주 방울 · 금빛 반짝
        for (let i = 0; i < QN(near ? 24 : 10); i++) E(P, c, rnd(-4, 4), rnd(1.5, 5), rnd(-4, 4), i % 4 ? 0x2f6b3a : 0xbfe8c8, rnd(0.03, 0.05), rnd(0.6, 1), O_SHARD);
        for (let i = 0; i < QN(14); i++) E(P, c, rnd(-3, 3), rnd(1, 3.5), rnd(-3, 3), i % 3 ? 0xa0103a : 0xffd27a, rnd(0.04, 0.06), rnd(0.5, 0.9), O_DRIP);
        ringOn(gp, 0xff4a7a, 4.5, 0.6);
        break;
      }
      case 'molten': {   // 쇳물이 터져 포물선 · 금빛 고리 · 뜨거운 빛
        for (let i = 0; i < QN(near ? 30 : 12); i++) { const a = Math.random() * TAU, s = rnd(2, 6); E(P, c, Math.cos(a) * s, rnd(3, 7), Math.sin(a) * s, [0xffffff, 0xffe0a0, 0xffa040][i % 3], rnd(0.05, 0.08), rnd(0.8, 1.3), O_DRIP); }
        ringOn(gp, 0xffd27a, 5.5, 0.6); kit.glow(c, 0xffc060, 5, 0.6); kit.light(c, 0xffb050, 8, 0.8);
        break;
      }
      case 'glint': {   // 거울 같은 네 갈래 반짝 · 은빛 조각
        kit.card(c.clone().setY(c.y + 0.4), kit.tex.star4(), 0xeaf4ff, 0.5, (m, u) => { m.scale.setScalar(7 * (0.2 + u)); m.material.opacity = (1 - u) * (1 - u); m.rotateZ(0.05); });
        for (let i = 0; i < QN(16); i++) E(P, c, rnd(-3, 3), rnd(1, 4), rnd(-3, 3), i % 2 ? 0xffffff : 0xb8c8d8, rnd(0.03, 0.05), rnd(0.5, 0.9), O_GLINT);
        break;
      }
      case 'photo': {   // 사진기 셔터: 커지는 사진 틀 · 마그네슘 연기 · 즉석 사진 한 장이 팔랑이며 떨어짐
        kit.card(c.clone().setY(c.y + 0.5), frameTex(), 0xffffff, 0.45, (m, u) => { m.scale.setScalar(2 + u * 6); m.material.opacity = 1 - u; });
        for (let i = 0; i < 4; i++) FX.puff(p.x + rnd(-0.4, 0.4), gp.y + 0.6 + i * 0.25, p.z + rnd(-0.4, 0.4), 0xf4f0e8, rnd(0.5, 0.8), rnd(1.2, 1.8), 2.2, 0.5);
        for (let i = 0; i < QN(12); i++) E(P, c, rnd(-2.5, 2.5), rnd(1, 3.5), rnd(-2.5, 2.5), 0xffffff, rnd(0.025, 0.04), rnd(0.4, 0.8), O_GLINT);
        if (near) { const ph = new THREE.Mesh(kit.vplane(), new THREE.MeshBasicMaterial({ map: photoTex(), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); const y0 = gp.y + 2.4, a0 = Math.random() * TAU; ph.renderOrder = 6;
          kit.add(ph, 2.6, (e, u) => { ph.position.set(p.x + Math.sin(e.t * 2.6 + a0) * 0.5, Math.max(gp.y + 0.05, y0 - e.t * 0.9), p.z + Math.cos(e.t * 2.1 + a0) * 0.4); ph.rotation.set(Math.sin(e.t * 3) * 0.6 - (ph.position.y <= gp.y + 0.06 ? 1.5 : 0), a0 + e.t * 1.2, Math.sin(e.t * 2.2) * 0.4); ph.scale.set(0.28, 0.35, 1); ph.material.opacity = Math.min(1, u * 8) * (u > 0.8 ? (1 - u) / 0.2 : 1); }); }
        break;
      }
      case 'reson': {   // 공명 고리가 퍼지고 둘레로 빛 기둥
        kit.spinDecal(gp, resTex(), 5.5, 1.2, 0xb08cff, -1.2, 0.4); ringOn(gp, 0xd0b8ff, 7, 0.7); kit.glow(c, 0x8a5cff, 3.5, 0.4);
        break;
      }
    }
    if (t.snd && Audio.throwFx) Audio.throwFx(t.snd, 'burst', { x: p.x, y: p.y, z: p.z });
  }
  // 경기 시작(로딩 화면 — ItemSkin.warm): 이번 경기에 나오는 스킨의 그림을 미리 그려 둠 (처음 터질 때 끊기지 않게)
  const SIGTEX = { core: [lichTex], hazard: [hazTex], graffiti: [splatTex], photo: [frameTex, photoTex], storm: [cloudTex], reson: [resTex] };
  function warm(skin) { const t = ofSkin(skin); if (!t) return; try { if (t.fire) flameTex(t.fire); if (t.fire && t.fire.scorch === 'wine') wineTex(); for (const f of SIGTEX[t.sig] || []) f(); if (t.field) resTex(); } catch (e) { console.warn(e); } }
  // 창고 미리보기 · 디버그
  const list = () => Object.keys(TH);
  return { TH, of, ofSkin, palette, fair, smokeMap, smokeTint, smokeTick, fireLook, fireSmoke, fireTick, fieldLook, fieldTick, hazardEnd, toss, burst, warm, list };
})();
