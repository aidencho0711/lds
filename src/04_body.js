// ============================================================
// 04_body.js — 사람 캐릭터의 몸: 뼈대 · 절차적 스킨드 메시 · 옷 슬롯(스킨) · 질감 아틀라스
//  · 뼈대 33개: 골반·허리·가슴·목·머리 / 쇄골·위팔·아래팔·손·엄지2·검지2·나머지 손가락2 (좌우) / 허벅지·정강이·발·발가락 (좌우)
//  · 몸은 관절에서 끊기지 않고 휘는 하나의 메시(SkinnedMesh). 같은 외형은 지오메트리를 모든 캐릭터가 공유
//  · 옷은 슬롯(모자·상의·하의·신발·장갑·낙하산)별 부품 생성기 — SKINS 표에 항목을 더하면 창고에 나온다
//  · 질감: 1024² 아틀라스 한 장(얼굴·니트·능직·가죽·피부·머리카락·고무·위장 무늬) × 정점 색 → 캐릭터당 그리기 1번
//  · 먼 거리용 간략 메시(LOD) 자동 전환
//  좌표: +z 앞, +y 위, +x 캐릭터 왼쪽. 원점은 두 발 사이 바닥
// ============================================================
const Body = (() => {
  // ---------- 뼈대 (부모 기준 위치, 선 자세) ----------
  const DEF = [
    ['hips', null, 0, 0.97, 0], ['spine', 'hips', 0, 0.10, -0.005], ['chest', 'spine', 0, 0.18, 0],
    ['neck', 'chest', 0, 0.27, -0.015], ['head', 'neck', 0, 0.083, 0.004],
  ];
  const SIDES = [[1, 'L'], [-1, 'R']];
  for (const [s, k] of SIDES) DEF.push(
    ['clav' + k, 'chest', s * 0.028, 0.205, 0.035], ['sh' + k, 'clav' + k, s * 0.163, -0.034, -0.035],
    ['el' + k, 'sh' + k, 0, -0.295, 0], ['hand' + k, 'el' + k, 0, -0.255, 0],
    ['thumb1' + k, 'hand' + k, -s * 0.011, -0.024, 0.024], ['thumb2' + k, 'thumb1' + k, 0, -0.037, 0],
    ['idx1' + k, 'hand' + k, 0, -0.094, 0.026], ['idx2' + k, 'idx1' + k, 0, -0.043, 0],
    ['fin1' + k, 'hand' + k, 0, -0.094, -0.01], ['fin2' + k, 'fin1' + k, 0, -0.045, 0]);
  for (const [s, k] of SIDES) DEF.push(
    ['hip' + k, 'hips', s * 0.088, -0.05, 0.005], ['knee' + k, 'hip' + k, 0, -0.415, 0],
    ['foot' + k, 'knee' + k, 0, -0.42, -0.01], ['toe' + k, 'foot' + k, 0, -0.06, 0.128]);
  const BI = {}; DEF.forEach((d, i) => { BI[d[0]] = i; });
  // 화면 밖 판정(경계 구): 뼈대 메시는 자세를 모르고 선 자세 자리로만 판정하므로, 엎드리거나 기울어 누운 몸까지 담는 넉넉한 구를 몸 · 얼굴 · 머리카락 · 옷이 같이 쓴다
  const BALL = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.45);
  // 기본 각도: 엄지는 손바닥 앞쪽 아래로. 바인드(메시를 만드는 자세)는 팔을 45° 벌린 A 자세
  const REST = { thumb1L: [-0.75, 0, -0.32], thumb1R: [-0.75, 0, 0.32] };
  const APOSE = { shL: [0, 0, 0.75], shR: [0, 0, -0.75] };
  const LEN = { upper: 0.295, fore: 0.255, thigh: 0.415, shin: 0.42 };
  function makeBones(apose) {
    const B = {}, list = [];
    for (const [n, p, x, y, z] of DEF) {
      const b = new THREE.Bone(); b.name = n; b.position.set(x, y, z);
      const r = (apose && APOSE[n]) || REST[n]; if (r) b.rotation.set(r[0], r[1], r[2]);
      B[n] = b; list.push(b); if (p) B[p].add(b);
    }
    return { B, list };
  }
  let BIND = null;
  function bindPose() {
    if (BIND) return BIND;
    const { B, list } = makeBones(true); B.hips.updateMatrixWorld(true);
    BIND = { inv: list.map((b) => b.matrixWorld.clone().invert()), M: {} };
    for (const b of list) BIND.M[b.name] = b.matrixWorld.clone();
    return BIND;
  }

  // ---------- 질감 아틀라스 ----------
  //  2048×1024: 왼쪽 절반은 몸·기본 옷, 오른쪽 절반은 스킨 무늬(위장·체크·데님·금·빛나는 선)
  //  빛나는 셀(glow*)은 같은 배치의 발광 지도(emissiveMap)에도 그려져 어두운 곳에서도 선이 빛난다
  //  v46 첫 해 모음: 아래로 768 늘림(1024 → 1792) — 새 칸은 04_body_ny.js 가 그림 (512×256 은 EXCLUSIVE 세 벌의 몸판 · 자락)
  const ATW = 2048, ATH = 1792, PAD = 6;
  const CELL = { face: [0, 0, 512, 512], knit: [512, 0, 256, 256], twill: [768, 0, 256, 256], leather: [512, 256, 256, 256], skin: [768, 256, 256, 256],
    hair: [0, 512, 256, 256], sole: [256, 512, 256, 256], canvas: [512, 512, 256, 256], glove: [768, 512, 256, 256],
    camoW: [0, 768, 256, 256], camoD: [256, 768, 256, 256], camoU: [512, 768, 256, 256], gloss: [768, 768, 128, 128], matte: [896, 768, 128, 128], lamp: [768, 896, 128, 128], metal: [896, 896, 128, 128],
    camoS: [1024, 0, 256, 256], camoDig: [1280, 0, 256, 256], camoTiger: [1536, 0, 256, 256], plaid: [1792, 0, 256, 256],
    denim: [1024, 256, 256, 256], stripe: [1280, 256, 256, 256], gold: [1536, 256, 256, 256], sneak: [1792, 256, 256, 256],
    glowC: [1024, 512, 256, 256], glowO: [1280, 512, 256, 256], glowP: [1536, 512, 256, 256], fleece: [1792, 512, 256, 256],
    // v20 크리스마스: 눈꽃 니트 · 캔디케인 줄 · 트리 전구(빛남) · 서리 결정(빛남)
    xknit: [1024, 768, 256, 256], xcandy: [1280, 768, 256, 256], xlights: [1536, 768, 256, 256], xfrost: [1792, 768, 256, 256],
    nydT: [0, 1024, 512, 256], nydS: [0, 1280, 512, 256], nyrT: [512, 1024, 512, 256], nyrS: [512, 1280, 512, 256], nyeT: [1024, 1024, 512, 256], nyeS: [1024, 1280, 512, 256],
    nydA: [1536, 1024, 256, 256], nyrA: [1792, 1024, 256, 256], nyeA: [1536, 1280, 256, 256], nysilk: [1792, 1280, 256, 256],
    nysaek: [0, 1536, 256, 256], nycurl: [256, 1536, 256, 256], nydan: [512, 1536, 256, 256], nynaj: [768, 1536, 256, 256], nynubi: [1024, 1536, 256, 256], nybrz: [1280, 1536, 256, 256], nykite: [1536, 1536, 256, 256],
    nySun: [1792, 1536, 128, 128], nyRam: [1920, 1536, 128, 128], nyBell: [1792, 1664, 128, 128], nygold: [1920, 1664, 128, 128] };
  // 셀별 거칠기 (16×8 격자, 한 칸 = 128px)
  const ROUGH = { face: 0.62, knit: 0.93, twill: 0.9, leather: 0.55, skin: 0.6, hair: 0.58, sole: 0.92, canvas: 0.9, glove: 0.75, camoW: 0.9, camoD: 0.9, camoU: 0.9, gloss: 0.12, matte: 0.85,
    camoS: 0.9, camoDig: 0.9, camoTiger: 0.9, plaid: 0.92, denim: 0.92, stripe: 0.93, gold: 0.3, sneak: 0.85, glowC: 0.45, glowO: 0.38, glowP: 0.45, fleece: 0.96,
    xknit: 0.94, xcandy: 0.55, xlights: 0.5, xfrost: 0.35, lamp: 0.3, metal: 0.24,
    nydT: 0.5, nydS: 0.48, nyrT: 0.36, nyrS: 0.34, nyeT: 0.5, nyeS: 0.5, nydA: 0.5, nyrA: 0.5, nyeA: 0.5, nysilk: 0.46, nysaek: 0.6, nycurl: 0.96, nydan: 0.55, nynaj: 0.16, nynubi: 0.84, nybrz: 0.34, nykite: 0.86, nySun: 0.3, nyRam: 0.3, nyBell: 0.32, nygold: 0.3 };
  const EXT = { paint: [] };   // 뒤 파일이 더하는 칸 그리기 (04_body_ny.js): (g, eg, CELL) — eg 는 발광 지도(반 크기 · 이미 0.5 배율)
  // 초대규모 1부 옷 장식: 빛나는 색 견본(lamp — 세로 줄마다 한 색 · 발광 지도에도 같은 색) · 부품의 uvc 로 한 줄을 고른다
  const LAMP = { cyan: '#46f2ff', orange: '#ff8a1e', gold: '#ffd65a', ice: '#a6ecff', red: '#ff4048', green: '#46ff78', magenta: '#ff5ad8', white: '#fff6e8' };
  const LAMPK = Object.keys(LAMP), lampUV = (k) => [(LAMPK.indexOf(k) + 0.5) / LAMPK.length, 0.5];
  const _uv = [0, 0];
  function cellUV(name, u, v) {
    const c = CELL[name] || CELL.matte;
    const x = c[0] + PAD + clamp(u, 0, 1) * (c[2] - PAD * 2), y = c[1] + PAD + (1 - clamp(v, 0, 1)) * (c[3] - PAD * 2);
    _uv[0] = x / ATW; _uv[1] = 1 - y / ATH; return _uv;
  }
  // 머리 원통 투영: 정면을 넓게 (u = 0.5 + 0.5 sin(α/2), v = 0.5 + 0.5 y)
  const faceU = (al) => 0.5 + 0.5 * Math.sin(al / 2), faceV = (uy) => 0.5 + 0.5 * uy;
  let ATLAS = null, MAT = null, EMI = null, RIGIDMAT = null;
  function paintAtlas() {
    const cv = document.createElement('canvas'); cv.width = ATW; cv.height = ATH;
    const g = cv.getContext('2d'), rng = mulberry32(90210);
    const R = (a, b) => a + rng() * (b - a);
    const cellDo = (name, fn) => { const c = CELL[name]; g.save(); g.beginPath(); g.rect(c[0], c[1], c[2], c[3]); g.clip(); g.translate(c[0], c[1]); fn(c[2], c[3]); g.restore(); };
    const speck = (w, h, n, a0, a1, light) => { for (let i = 0; i < n; i++) { const v = Math.floor(R(a0, a1)); g.fillStyle = light ? `rgba(255,255,255,${R(0.05, 0.25)})` : `rgba(0,0,0,${R(0.03, 0.12)})`; g.fillRect(R(0, w), R(0, h), v, v); } };
    // 얼굴·머리 (피부 톤은 정점 색으로 곱해진다 → 여기는 밝은 회색 기준)
    cellDo('face', (W, H) => {
      const X = (ux, uy) => PAD + faceU(Math.atan2(ux, Math.sqrt(Math.max(0, 1 - ux * ux - uy * uy)))) * (W - PAD * 2);
      const Y = (uy) => PAD + (1 - faceV(uy)) * (H - PAD * 2);
      g.fillStyle = '#efefef'; g.fillRect(0, 0, W, H);
      // 잔잔한 피부 얼룩
      for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${rng() < 0.5 ? '180,120,110' : '120,100,90'},${R(0.015, 0.04)})`; g.beginPath(); g.arc(R(0, W), R(0, H), R(4, 18), 0, TAU); g.fill(); }
      // 두피(머리카락이 덮음)
      const sc = g.createLinearGradient(0, 0, 0, Y(0.45)); sc.addColorStop(0, 'rgba(70,60,55,0.35)'); sc.addColorStop(1, 'rgba(70,60,55,0)'); g.fillStyle = sc; g.fillRect(0, 0, W, Y(0.45));
      const rg = (x, y, r, col) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
      for (const s of [1, -1]) {
        rg(X(s * 0.5, -0.05), Y(-0.05), 30, 'rgba(205,110,100,0.1)');      // 볼 홍조
        rg(X(s * 0.33, 0.22), Y(0.22), 24, 'rgba(90,60,55,0.2)');           // 눈두덩
        rg(X(s * 0.42, -0.5), Y(-0.5), 30, 'rgba(90,70,60,0.08)');          // 턱선
      }
      rg(X(0, -0.66), Y(-0.66), 26, 'rgba(90,70,60,0.08)');
      // 눈(먼 거리용 그림 — 가까이서는 눈알 메시가 덮는다)
      for (const s of [1, -1]) {
        const ex = X(s * 0.33, 0.22), ey = Y(0.22);
        g.fillStyle = '#e9e4df'; g.beginPath(); g.ellipse(ex, ey, 9, 4.6, 0, 0, TAU); g.fill();
        g.fillStyle = '#3b2b22'; g.beginPath(); g.arc(ex, ey + 0.3, 3.6, 0, TAU); g.fill();
        // 윗눈꺼풀·속눈썹 / 아랫눈꺼풀
        g.strokeStyle = 'rgba(40,26,20,0.95)'; g.lineWidth = 2.2; g.beginPath(); g.ellipse(ex, ey + 1.5, 10, 6.2, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
        g.strokeStyle = 'rgba(95,65,55,0.45)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(ex, ey - 0.5, 9, 4.8, 0, Math.PI * 0.12, Math.PI * 0.88); g.stroke();
        g.strokeStyle = 'rgba(120,85,75,0.35)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(ex, ey - 3, 11, 9, 0, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); // 쌍꺼풀 주름
        // 눈썹: 짧은 털 획을 겹쳐 그림
        const b0 = s * 0.17, b1 = s * 0.52;
        for (let i = 0; i < 70; i++) {
          const t = rng(), ux = lerp(b0, b1, t), uy = 0.345 + Math.sin(t * Math.PI) * 0.035 - t * 0.02 + R(-0.012, 0.012);
          const x = X(ux, uy), y = Y(uy), th = lerp(4.8, 2.0, t);
          g.strokeStyle = `rgba(38,26,20,${R(0.45, 0.85)})`; g.lineWidth = R(0.8, 1.6);
          g.beginPath(); g.moveTo(x, y + R(-th / 2, th / 2)); g.lineTo(x + s * R(3, 6), y + R(-th / 2, th / 2) - 1.2); g.stroke();
        }
      }
      // 코: 콧볼 그림자·콧구멍
      const nx = X(0, -0.17), ny = Y(-0.17);
      rg(nx, ny + 4, 12, 'rgba(110,70,60,0.18)');
      for (const s of [1, -1]) { g.fillStyle = 'rgba(80,45,40,0.75)'; g.beginPath(); g.ellipse(nx + s * 5.2, ny + 4.5, 2.6, 1.5, s * 0.3, 0, TAU); g.fill(); }
      // 인중
      g.strokeStyle = 'rgba(120,80,70,0.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(0, -0.23), Y(-0.23)); g.lineTo(X(0, -0.3), Y(-0.3)); g.stroke();
      // 입술
      const mx = X(0, -0.355), my = Y(-0.355);
      g.fillStyle = 'rgba(190,105,100,0.85)'; g.beginPath(); g.moveTo(mx - 17, my); g.quadraticCurveTo(mx - 8, my - 6, mx, my - 3.5); g.quadraticCurveTo(mx + 8, my - 6, mx + 17, my); g.quadraticCurveTo(mx, my + 1, mx - 17, my); g.fill();
      g.fillStyle = 'rgba(200,115,108,0.85)'; g.beginPath(); g.moveTo(mx - 16, my + 0.5); g.quadraticCurveTo(mx, my + 11, mx + 16, my + 0.5); g.quadraticCurveTo(mx, my + 2, mx - 16, my + 0.5); g.fill();
      g.fillStyle = 'rgba(255,240,235,0.25)'; g.beginPath(); g.ellipse(mx, my + 5, 7, 2, 0, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(90,40,38,0.85)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(mx - 17, my); g.quadraticCurveTo(mx, my + 2.2, mx + 17, my); g.stroke();
      // 팔자 주름·턱 끝
      for (const s of [1, -1]) { g.strokeStyle = 'rgba(110,75,65,0.07)'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(s * 0.17, -0.12), Y(-0.12)); g.quadraticCurveTo(X(s * 0.27, -0.3), Y(-0.3), X(s * 0.24, -0.42), Y(-0.42)); g.stroke(); }
      g.strokeStyle = 'rgba(110,75,65,0.14)'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(-0.1, -0.52), Y(-0.52)); g.quadraticCurveTo(X(0, -0.49), Y(-0.49), X(0.1, -0.52), Y(-0.52)); g.stroke();
    });
    // v42 니트 코 한 땀(메리야스 V 코): 칸 (x, y) · 크기 w×h — 두 다리가 아래 가운데로 모이고 다리 사이 골로 바탕(어두운 실)이 비침 · hi: 실 윗면 빛
    const stitch = (x, y, w, h, leg, hi) => {
      for (const s of [-1, 1]) {
        const cx = x + w * (0.5 + s * 0.235), cy = y + h * 0.5;
        g.fillStyle = leg; g.beginPath(); g.ellipse(cx, cy, w * 0.3, h * 0.64, s * 0.5, 0, TAU); g.fill();
        if (hi) { g.fillStyle = hi; g.beginPath(); g.ellipse(cx - s * w * 0.04, cy - h * 0.12, w * 0.12, h * 0.34, s * 0.5, 0, TAU); g.fill(); }
      }
    };
    // 코 격자 (64코 × 48단 — 몸통 둘레 1m · 키 0.6m 에서 코 하나 약 1.6 × 1.25cm) · colAt(i, j) → [다리 색, 빛 색] (j: 위 0 → 아래)
    const KNX = 64, KNY = 48;
    const knitGrid = (W, H, base, colAt) => {
      g.fillStyle = base; g.fillRect(0, 0, W, H);
      const sw = W / KNX, sh = H / KNY;
      for (let j = -1; j <= KNY; j++) for (let i = 0; i < KNX; i++) { const c = colAt(i, (j + KNY) % KNY); stitch(i * sw, j * sh, sw, sh, c[0], c[1]); }
    };
    cellDo('knit', (W, H) => {
      // v42: 실 코가 보이는 메리야스 뜨개 (예전: 세로 줄 + 점) — 평균 밝기는 예전과 비슷하게(정점 색이 그대로 곱해짐)
      const r = mulberry32(5150), RR = (a, b) => a + r() * (b - a), tone = [];
      for (let i = 0; i < 24; i++) { const v = Math.round(RR(224, 244)); tone.push([`rgb(${v},${v},${v})`, 'rgba(255,255,255,0.32)']); }
      knitGrid(W, H, '#b2b2b2', (i, j) => tone[(i * 7 + j * 13 + (i * j) % 5) % tone.length]);
      // 보풀 · 큰 주름 음영(부드럽게)
      for (let i = 0; i < 420; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.08)'; g.fillRect(RR(0, W), RR(0, H), 1, 1); }
      for (let i = 0; i < 10; i++) { const y = RR(0, H), gr = g.createLinearGradient(0, y - 12, 0, y + 12); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.05)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, y - 12, W, 24); }
      // 예전 그림이 쓰던 만큼 공용 난수를 넘김 → 뒤에 그리는 셀(능직 · 가죽 · 위장 …)의 무늬가 한 점도 바뀌지 않음
      for (let i = 0; i < 4814; i++) rng();
    });
    cellDo('twill', (W, H) => {
      g.fillStyle = '#e2e2e2'; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(0,0,0,0.07)'; g.lineWidth = 1;
      for (let k = -H; k < W; k += 4) { g.beginPath(); g.moveTo(k, H); g.lineTo(k + H, 0); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,0.12)'; for (let k = 0; k < W; k += 16) g.fillRect(k, 0, 1, H); for (let k = 0; k < H; k += 16) g.fillRect(0, k, W, 1);
      speck(W, H, 700, 1, 2.5);
      for (let i = 0; i < 18; i++) { const y = R(0, H), gr = g.createLinearGradient(0, y - 12, 0, y + 12); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.06)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, y - 12, W, 24); }
    });
    cellDo('leather', (W, H) => {
      g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(0,0,0,${R(0.02, 0.07)})`; g.beginPath(); g.arc(R(0, W), R(0, H), R(4, 20), 0, TAU); g.fill(); }
      for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = R(0.6, 1.4); const x = R(0, W), y = R(0, H); g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-14, 14), y + R(-3, 3)); g.stroke(); }
      speck(W, H, 500, 1, 2);
      // 끈(정면 u≈0.25, 위쪽 70%)
      const cx = PAD + 0.25 * (W - PAD * 2), y0 = PAD + 0.0 * (H - PAD * 2), y1 = PAD + 0.7 * (H - PAD * 2);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(cx - 9, y0, 18, y1 - y0);
      for (let y = y0 + 6; y < y1; y += 13) {
        g.strokeStyle = 'rgba(30,26,22,0.95)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 10, y); g.lineTo(cx + 10, y + 7); g.moveTo(cx + 10, y); g.lineTo(cx - 10, y + 7); g.stroke();
        g.fillStyle = '#8a8a86'; for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * 12, y + 3, 2.2, 0, TAU); g.fill(); }
      }
      // 박음질 선
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.setLineDash([3, 3]); g.lineWidth = 1; g.beginPath(); g.moveTo(0, PAD + 0.86 * (H - PAD * 2)); g.lineTo(W, PAD + 0.86 * (H - PAD * 2)); g.stroke(); g.setLineDash([]);
    });
    cellDo('skin', (W, H) => {
      g.fillStyle = '#efefef'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 140; i++) { g.fillStyle = `rgba(${rng() < 0.5 ? '180,120,110' : '120,100,90'},${R(0.015, 0.045)})`; g.beginPath(); g.arc(R(0, W), R(0, H), R(5, 22), 0, TAU); g.fill(); }
      speck(W, H, 500, 1, 1.6);
    });
    cellDo('hair', (W, H) => {
      g.fillStyle = '#9c9c9c'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 2600; i++) {
        const x = R(0, W), y = R(0, H), l = R(8, 28), v = Math.floor(R(110, 255));
        g.strokeStyle = `rgba(${v},${v},${v},${R(0.25, 0.6)})`; g.lineWidth = R(0.6, 1.4);
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + R(-3, 3), y - l / 2, x + R(-5, 5), y - l); g.stroke();
      }
    });
    cellDo('sole', (W, H) => { g.fillStyle = '#5d5d5d'; g.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 6) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y, W, 2); } speck(W, H, 400, 1, 2.5, true); });
    cellDo('canvas', (W, H) => {
      g.fillStyle = '#dedede'; g.fillRect(0, 0, W, H);
      for (let x = 0; x < W; x += 3) { g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(x, 0, 1, H); }
      for (let y = 0; y < H; y += 3) { g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(0, y, W, 1); }
      speck(W, H, 600, 1, 2.5);
    });
    cellDo('glove', (W, H) => { g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, W, H); speck(W, H, 800, 1, 2); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1.2; for (let k = 0; k < 6; k++) { const y = R(0, H); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W / 3, y + R(-10, 10), W * 2 / 3, y + R(-10, 10), W, y); g.stroke(); } });
    // 위장 무늬(스킨용): 반복 가능한 덩어리 무늬
    const camo = (name, cols) => cellDo(name, (W, H) => {
      g.fillStyle = cols[0]; g.fillRect(0, 0, W, H);
      for (let l = 1; l < cols.length; l++) for (let i = 0; i < 24; i++) {
        const x = R(0, W), y = R(0, H), r = R(10, 30); g.fillStyle = cols[l];
        for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) { g.beginPath(); for (let a = 0; a <= 10; a++) { const t = a / 10 * TAU, rr = r * (0.6 + rng() * 0.6); g.lineTo(x + ox + Math.cos(t) * rr * 1.4, y + oy + Math.sin(t) * rr); } g.closePath(); g.fill(); }
      }
      speck(W, H, 500, 1, 2);
    });
    camo('camoW', ['#5b6342', '#434a2f', '#77744d', '#2e2e24']); camo('camoD', ['#b39b72', '#987f58', '#cdb98f', '#7a6446']); camo('camoU', ['#8a8d90', '#6b6e72', '#b4b6b8', '#3e4144']);
    cellDo('gloss', (W, H) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); });
    cellDo('matte', (W, H) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); });
    // 금속(버클 · 단추 · 지퍼 손잡이 · 갑옷 판): 밝은 바탕 + 가는 가로 결
    cellDo('metal', (W, H) => { g.fillStyle = '#ececec'; g.fillRect(0, 0, W, H); for (let y = 0; y < H; y++) { g.fillStyle = `rgba(0,0,0,${R(0, 0.1)})`; g.fillRect(0, y, W, 1); } });
    // ----- 스킨 무늬 (오른쪽 절반) -----
    camo('camoS', ['#dfe3e6', '#b9bfc4', '#f7f8f9', '#8b9298']);   // 설원
    // 디지털 위장: 8px 칸을 이어 붙인 덩어리
    cellDo('camoDig', (W, H) => {
      const P = ['#6b6e4b', '#4a4d33', '#8b8661', '#2e3023'], s = 8;
      g.fillStyle = P[0]; g.fillRect(0, 0, W, H);
      for (let l = 1; l < P.length; l++) for (let i = 0; i < 60; i++) {
        let x = Math.floor(R(0, W / s)), y = Math.floor(R(0, H / s)); const n = 4 + Math.floor(R(0, 10)); g.fillStyle = P[l];
        for (let k = 0; k < n; k++) { for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) g.fillRect(x * s + ox, y * s + oy, s, s); x += Math.floor(R(-1, 2)); y += Math.floor(R(-1, 2)); }
      }
      speck(W, H, 400, 1, 2);
    });
    // 타이거 스트라이프: 가로로 긴 붓자국
    cellDo('camoTiger', (W, H) => {
      g.fillStyle = '#7d7a52'; g.fillRect(0, 0, W, H);
      for (const [c, n] of [['#55532f', 16], ['#2b2b21', 22]]) for (let i = 0; i < n; i++) {
        const y = R(0, H), x = R(0, W), L = R(60, 150), th = R(5, 13); g.fillStyle = c;
        for (const ox of [-W, 0, W]) { g.beginPath(); g.moveTo(x + ox, y); for (let k = 0; k <= 12; k++) { const t = k / 12; g.lineTo(x + ox + L * t, y + Math.sin(t * 6 + i) * 4 - th * Math.sin(t * Math.PI) * 0.5); } for (let k = 12; k >= 0; k--) { const t = k / 12; g.lineTo(x + ox + L * t, y + Math.sin(t * 6 + i) * 4 + th * Math.sin(t * Math.PI) * 0.5); } g.closePath(); g.fill(); }
      }
      speck(W, H, 400, 1, 2);
    });
    // 버펄로 체크(빨강·검정) + 가는 실 줄
    cellDo('plaid', (W, H) => {
      g.fillStyle = '#a3262c'; g.fillRect(0, 0, W, H);
      const s = 32; g.fillStyle = 'rgba(12,10,10,0.55)';
      for (let x = 0; x < W; x += s * 2) g.fillRect(x, 0, s, H);
      for (let y = 0; y < H; y += s * 2) g.fillRect(0, y, W, s);
      g.fillStyle = 'rgba(255,255,255,0.06)'; for (let k = 0; k < W; k += 4) g.fillRect(k, 0, 1, H);
      g.fillStyle = 'rgba(0,0,0,0.12)'; for (let k = 2; k < H; k += 4) g.fillRect(0, k, W, 1);
    });
    // 데님(회색 기준, 정점 색으로 물들임): 사선 능직 + 바랜 얼룩
    cellDo('denim', (W, H) => {
      g.fillStyle = '#d8dce2'; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(0,0,0,0.13)'; g.lineWidth = 1; for (let k = -H; k < W; k += 3) { g.beginPath(); g.moveTo(k, H); g.lineTo(k + H, 0); g.stroke(); }
      for (let i = 0; i < 26; i++) { const gr = g.createRadialGradient(R(0, W), R(0, H), 0, R(0, W), R(0, H), R(20, 60)); gr.addColorStop(0, 'rgba(255,255,255,0.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
      speck(W, H, 900, 1, 2, true);
    });
    // 가로 줄무늬(흰색·남색)
    cellDo('stripe', (W, H) => {
      g.fillStyle = '#ecebe6'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#1f2b4a'; for (let y = 0; y < H; y += 32) g.fillRect(0, y, W, 13);
      for (let x = 0; x < W; x += 2) { g.fillStyle = x % 4 ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'; g.fillRect(x, 0, 1, H); }
    });
    // 금색 광택 천: 결 방향 줄 + 솔기
    cellDo('gold', (W, H) => {
      const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#d9a93e'); gr.addColorStop(0.3, '#8f6418'); gr.addColorStop(0.55, '#e8c25a'); gr.addColorStop(0.8, '#9c6e1c'); gr.addColorStop(1, '#dcae44'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${rng() < 0.5 ? '255,236,170' : '90,55,10'},${R(0.04, 0.12)})`; g.fillRect(0, R(0, H), W, R(0.5, 1.5)); }
      g.strokeStyle = 'rgba(80,50,10,0.35)'; g.lineWidth = 2; for (let y = 32; y < H; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    });
    // 운동화 천: 밝은 캔버스 + 앞쪽 끈(전투화와 같은 자리)
    cellDo('sneak', (W, H) => {
      g.fillStyle = '#e6e6e4'; g.fillRect(0, 0, W, H);
      for (let x = 0; x < W; x += 3) { g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(x, 0, 1, H); }
      speck(W, H, 500, 1, 2);
      const cx = PAD + 0.25 * (W - PAD * 2), y0 = PAD, y1 = PAD + 0.66 * (H - PAD * 2);
      g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(cx - 10, y0, 20, y1 - y0);
      for (let y = y0 + 6; y < y1; y += 14) { g.strokeStyle = 'rgba(250,250,250,0.95)'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(cx - 11, y); g.lineTo(cx + 11, y + 7); g.moveTo(cx + 11, y); g.lineTo(cx - 11, y + 7); g.stroke(); }
      g.strokeStyle = 'rgba(0,0,0,0.22)'; g.setLineDash([3, 3]); g.lineWidth = 1; g.beginPath(); g.moveTo(0, PAD + 0.8 * (H - PAD * 2)); g.lineTo(W, PAD + 0.8 * (H - PAD * 2)); g.stroke(); g.setLineDash([]);
    });
    // 플리스(털 깃): 짧고 굵은 털
    cellDo('fleece', (W, H) => {
      // v42 털: 뭉친 털 다발(짧게 휜 털 획 · 끝은 밝고 뿌리는 그늘) — 산타 털 깃 · 털 단 · 방울이 폭신하게 (예전: 둥근 점)
      const r = mulberry32(7331), RR = (a, b) => a + r() * (b - a);
      g.fillStyle = '#d2d0cb'; g.fillRect(0, 0, W, H); g.lineCap = 'round';
      for (let i = 0; i < 90; i++) { const x = RR(0, W), y = RR(0, H), gr = g.createRadialGradient(x, y, 0, x, y, RR(8, 16)); gr.addColorStop(0, 'rgba(0,0,0,0.09)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - 16, y - 16, 32, 32); }
      for (let i = 0; i < 980; i++) {
        // 다발 하나: 한 점에서 같은 쪽으로 휜 털 6~9 가닥
        const cx = RR(0, W), cy = RR(0, H), a0 = RR(-Math.PI, Math.PI), n = 6 + Math.floor(r() * 4), L = RR(3, 6);
        for (let k = 0; k < n; k++) {
          const a = a0 + RR(-0.5, 0.5), x = cx + RR(-2.5, 2.5), y = cy + RR(-2.5, 2.5), l = L * RR(0.6, 1.1), bend = RR(-0.6, 0.6), v = Math.floor(RR(150, 255));
          g.strokeStyle = `rgba(${v},${v},${v},${RR(0.22, 0.5)})`; g.lineWidth = RR(0.8, 1.5);
          g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + bend) * l * 0.6, y + Math.sin(a + bend) * l * 0.6, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
        }
      }
      for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(255,255,255,${RR(0.3, 0.7)})`; g.fillRect(RR(0, W), RR(0, H), 1.2, 1.2); }
      // 예전 그림만큼 공용 난수를 넘김 → 뒤 셀(빛나는 회로 · 육각 …) 무늬 그대로
      for (let i = 0; i < 15000; i++) rng();
    });
    // 빛나는 셀: 어두운 바탕 + 선. 같은 선을 발광 지도에도 그린다 (셀마다 고정 시드)
    const ec = document.createElement('canvas'); ec.width = ATW / 2; ec.height = ATH / 2;
    const eg = ec.getContext('2d'); eg.fillStyle = '#000'; eg.fillRect(0, 0, ec.width, ec.height);
    const glowDo = (name, base, lineCol, glowCol, paths) => {
      cellDo(name, (W, H) => { g.fillStyle = base; g.fillRect(0, 0, W, H); speck(W, H, 300, 1, 2, true); paths(g, W, H, lineCol, 2.6, mulberry32(name.length * 131)); });
      const c = CELL[name]; eg.save(); eg.beginPath(); eg.rect(c[0] / 2, c[1] / 2, c[2] / 2, c[3] / 2); eg.clip(); eg.translate(c[0] / 2, c[1] / 2); eg.scale(0.5, 0.5);
      paths(eg, c[2], c[3], glowCol, 3.4, mulberry32(name.length * 131)); eg.restore();
    };
    // 회로선(직각으로 꺾이는 선 + 끝 점)
    const circuit = (x, W, H, col, lw, rr) => {
      x.strokeStyle = col; x.fillStyle = col; x.lineWidth = lw; x.lineCap = 'round';
      for (let i = 0; i < 18; i++) {
        let px = Math.round(rr() * 16) * 16, py = Math.round(rr() * 16) * 16; x.beginPath(); x.moveTo(px, py);
        for (let k = 0; k < 4; k++) { if (rr() < 0.5) px += (rr() < 0.5 ? -1 : 1) * 16 * (1 + Math.floor(rr() * 3)); else py += (rr() < 0.5 ? -1 : 1) * 16 * (1 + Math.floor(rr() * 3)); x.lineTo(px, py); }
        x.stroke(); x.beginPath(); x.arc(px, py, lw * 1.4, 0, TAU); x.fill();
      }
      for (let y = 24; y < H; y += 64) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
    };
    // 육각 격자 판
    const hexes = (x, W, H, col, lw) => {
      x.strokeStyle = col; x.lineWidth = lw; const r = 16, dx = r * Math.sqrt(3);
      for (let row = -1; row * r * 1.5 < H + r; row++) for (let i = -1; i * dx < W + dx; i++) {
        const cx = i * dx + (row % 2 ? dx / 2 : 0), cy = row * r * 1.5; x.beginPath();
        for (let k = 0; k <= 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.stroke();
      }
    };
    // 물결선
    const waves = (x, W, H, col, lw) => { x.strokeStyle = col; x.lineWidth = lw; for (let y = 16; y < H; y += 32) { x.beginPath(); for (let k = 0; k <= W; k += 4) x.lineTo(k, y + Math.sin(k / W * TAU * 2) * 7); x.stroke(); } };
    glowDo('glowC', '#16191d', '#3a434b', '#46f2ff', circuit);
    glowDo('glowO', '#2a2e33', '#4a5158', '#ff8a1e', hexes);
    glowDo('glowP', '#1b151a', '#43343f', '#ff4fd0', waves);
    // ---------- v20 크리스마스 셀 ----------
    // 눈꽃 니트(v42 페어아일 배색 뜨개): 코 하나하나가 제 색을 가진 진짜 뜨개 무늬 — 빨강 바탕 · 흰 줄과 잔무늬 · 가슴의 큰 눈꽃 띠 · 초록 지그재그 띠
    //  · 흰 바탕 트리 띠(금 별 꼭대기) · 아래 작은 눈꽃 띠 (16코마다 되풀이 → 앞 가운데(32코)와 등 가운데(0코)에 큰 눈꽃)
    cellDo('xknit', (W, H) => {
      const r = mulberry32(2512), K = { R: ['#b3202c', '#c02834', '#a91d29'], W: ['#f4f1e8', '#e9e4d8'], G: ['#2a7a3a', '#22692f'], D: ['#5a3a22'], Y: ['#f0c850'] };
      const STAR = ['....W....', '.W..W..W.', '..W.W.W..', '...WWW...', 'WWWW.WWWW', '...WWW...', '..W.W.W..', '.W..W..W.', '....W....'];
      const FLAKE = ['...W...', '.W.W.W.', '..WWW..', 'WWW.WWW', '..WWW..', '.W.W.W.', '...W...'];
      const TREE = ['...Y...', '...G...', '..GGG..', '.GGGGG.', '..GGG..', '.GGGGG.', 'GGGGGGG', '...D...'];
      const DIA = ['..R..', '.R.R.', 'R.R.R', '.R.R.', '..R..'], DOT = ['.W.', 'WWW', '.W.'], ZIG = ['W......W', '.W....W.', '..W..W..', '...WW...'];
      // 무늬 M 을 (ci, cj) 가운데로 P 코마다 되풀이 — 그 자리 글자(없으면 null)
      const mot = (M, i, j, ci, cj, P) => { let d = ((i - ci) % P + P) % P; if (d >= P / 2) d -= P; const y = j - cj + (M.length >> 1), x = d + (M[0].length >> 1); return y >= 0 && y < M.length && x >= 0 && x < M[0].length && M[y][x] !== '.' ? M[y][x] : null; };
      const pat = (i, j) => {
        if (j === 2 || j === 4 || j === 16 || j === 21 || j === 41 || j === 43) return 'W';
        if (j === 3) return i % 4 === 0 ? 'W' : 'R';
        if (j === 42) return i % 4 === 2 ? 'W' : 'R';
        if (j >= 6 && j <= 14) return mot(STAR, i, j, 0, 10, 16) || mot(DOT, i, j, 8, 10, 16) || 'R';
        if (j >= 17 && j <= 20) return ZIG[j - 17][i % 8] === 'W' ? 'W' : 'G';
        if (j >= 23 && j <= 30) return mot(TREE, i, j, 0, 27, 16) || mot(DIA, i, j, 8, 27, 16) || 'W';
        if (j === 31) return 'G';
        if (j >= 33 && j <= 39) return mot(FLAKE, i, j, 8, 36, 16) || mot(DOT, i, j, 0, 36, 16) || 'R';
        return 'R';
      };
      knitGrid(W, H, '#5c0d15', (i, j) => { const k = pat(i, j), L = K[k]; return [L[(i * 3 + j * 5 + ((i * j) >> 2)) % L.length], k === 'W' || k === 'Y' ? 'rgba(255,255,255,0.4)' : 'rgba(255,220,210,0.22)']; });
      // 털실 보풀 · 큰 주름 음영
      for (let i = 0; i < 360; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,240,235,0.2)' : 'rgba(40,0,0,0.12)'; g.fillRect(r() * W, r() * H, 1, 1); }
      for (let i = 0; i < 8; i++) { const y = r() * H, gr = g.createLinearGradient(0, y - 12, 0, y + 12); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.06)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, y - 12, W, 24); }
    });
    // 캔디케인: 흰 바탕에 빨강 사선 줄 + 광택
    //  v42: 사탕처럼 — 흰 줄 가장자리 옅은 분홍 번짐 · 빨간 줄은 가장자리 짙고 가운데 윤기 줄 · 흰 줄 안에 가는 초록 줄과 가는 빨간 줄 · 설탕 반짝임
    cellDo('xcandy', (W, H) => {
      g.fillStyle = '#f6f1ea'; g.fillRect(0, 0, W, H);
      const sl = (x, w) => { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w - H, H); g.lineTo(x - H, H); g.closePath(); g.fill(); };
      const each = (col, off, w) => { g.fillStyle = col; for (let k = -8; k < 16; k++) sl(k * 32 + off, w); };
      each('rgba(236,176,176,0.45)', 15, 3); each('rgba(236,176,176,0.45)', 29, 3); each('rgba(255,255,255,0.7)', 21, 6);
      each('#c8141e', 0, 15); each('#8f0b13', 0, 2.2); each('#8f0b13', 12.8, 2.2); each('#e0303a', 4, 5);
      each('rgba(255,255,255,0.55)', 5.5, 1.8);
      each('#1f7a3a', 19.5, 2.6); each('#d01822', 25, 1.8);
      // 설탕 반짝임 · 아주 옅은 결
      const r = mulberry32(2412);
      for (let i = 0; i < 320; i++) { g.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.55})`; g.fillRect(r() * W, r() * H, 1, 1); }
      for (let i = 0; i < 200; i++) { g.fillStyle = 'rgba(120,40,40,0.06)'; g.fillRect(r() * W, r() * H, 2, 1); }
    });
    // 트리 전구: 짙은 초록 바탕에 물결 전선 + 색색 전구 (발광 지도에는 전구가 제 색으로 빛남)
    //  v42: 바탕에 솔잎 결(트리 가지) · 두 가닥 꼰 전선 · 전구마다 소켓 + 유리알(속 심지 · 빛 반사) · 둘레 천을 물들이는 불빛 · 큰 전구 사이 작은 요정 전구
    const bulbsDo = (x, W, H, glow) => {
      const cols = ['#ff3a3a', '#ffc93a', '#3aff7a', '#3aa8ff', '#fff2d8', '#ff5ad8'];
      const halo = (bx, by, c, R, a) => { const gr = x.createRadialGradient(bx, by, 0, bx, by, R); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = a; x.fillStyle = gr; x.fillRect(bx - R, by - R, R * 2, R * 2); x.globalAlpha = 1; };
      for (let row = 0; row < 4; row++) {
        const y0 = 28 + row * 64, wy = (k) => y0 + Math.sin(k / W * TAU * 2 + row) * 10;
        if (!glow) for (const [ph, cw] of [[0, '#020402'], [Math.PI, '#21402a']]) { x.strokeStyle = cw; x.lineWidth = 1.5; x.beginPath(); for (let k = 0; k <= W; k += 2) x.lineTo(k, wy(k) + Math.sin(k * 0.8 + ph) * 1.1); x.stroke(); }
        // 요정 전구 (큰 전구 사이 · 따뜻한 흰빛)
        for (let i = 0; i < 8; i++) { const bx = i * 32 + (row % 2) * 8, by = wy(bx) + 1.5; if (glow) halo(bx, by, '#fff0c8', 6, 0.9); x.fillStyle = glow ? '#fff6dc' : '#fff2cc'; x.beginPath(); x.arc(bx, by, 1.6, 0, TAU); x.fill(); }
        for (let i = 0; i < 8; i++) {
          const bx = i * 32 + 16 + (row % 2) * 8, by = wy(bx) + 7, c = cols[(i + row * 3) % cols.length];
          if (glow) { halo(bx, by, c, 15, 1); x.fillStyle = c; x.beginPath(); x.ellipse(bx, by, 4.2, 6.2, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,0.75)'; x.beginPath(); x.ellipse(bx, by + 0.5, 1.8, 3.2, 0, 0, TAU); x.fill(); continue; }
          halo(bx, by, c, 15, 0.42);
          // 소켓 (전선에 물린 짙은 초록 통 + 윗면 빛)
          x.fillStyle = '#0a170d'; x.fillRect(bx - 2.6, by - 9.5, 5.2, 4.5); x.fillStyle = 'rgba(120,170,130,0.45)'; x.fillRect(bx - 2.6, by - 9.5, 1.2, 4.5);
          // 유리알 · 속 심지 · 빛 반사 · 테두리
          x.fillStyle = c; x.beginPath(); x.ellipse(bx, by, 4.2, 6.2, 0, 0, TAU); x.fill();
          x.fillStyle = 'rgba(255,255,235,0.55)'; x.beginPath(); x.ellipse(bx + 0.4, by + 0.8, 1.7, 3.4, 0, 0, TAU); x.fill();
          x.fillStyle = 'rgba(255,255,255,0.95)'; x.beginPath(); x.arc(bx - 1.6, by - 2, 1.1, 0, TAU); x.fill();
          x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 0.8; x.beginPath(); x.ellipse(bx, by, 4.2, 6.2, 0, 0, TAU); x.stroke();
        }
      }
    };
    cellDo('xlights', (W, H) => {
      g.fillStyle = '#12261a'; g.fillRect(0, 0, W, H);
      // 솔잎 결: 짧은 바늘 획을 가지처럼 겹침 (밝은 · 어두운 초록)
      const r = mulberry32(1225); g.lineCap = 'round';
      for (let i = 0; i < 70; i++) {
        const cx = r() * W, cy = r() * H, a = r() * TAU, L = 10 + r() * 14;
        for (let k = 0; k < 12; k++) { const t = k / 11, px = cx + Math.cos(a) * L * t, py = cy + Math.sin(a) * L * t; for (const s of [-1, 1]) { const b = a + s * 0.85; g.strokeStyle = r() < 0.5 ? 'rgba(46,86,56,0.75)' : 'rgba(6,16,9,0.7)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(b) * 4.5, py + Math.sin(b) * 4.5); g.stroke(); } }
      }
      for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.04 + r() * 0.12})`; g.fillRect(r() * W, r() * H, 1.5, 1.5); }
      bulbsDo(g, W, H, false);
    });
    { const c = CELL.xlights; eg.save(); eg.beginPath(); eg.rect(c[0] / 2, c[1] / 2, c[2] / 2, c[3] / 2); eg.clip(); eg.translate(c[0] / 2, c[1] / 2); eg.scale(0.5, 0.5); bulbsDo(eg, c[2], c[3], true); eg.restore(); }
    // 서리 결정(v42): 깊은 얼음빛 바탕(위는 맑고 아래로 짙어짐 · 서리 낀 얼룩) · 목선과 단에서 자라는 서리 고사리 · 큰 눈꽃 결정(가지 셋 · 끝 판 · 가운데 육각 판)
    //  · 별빛 반짝임 — 결정 · 서리 · 별빛은 발광 지도에도 (앞 가운데 가슴과 등 가운데에 큰 결정)
    const frostDo = (x, W, H, glow) => {
      const rr = mulberry32(1903), line = glow ? '#9fe8ff' : '#c4ecfa', lw = glow ? 2.4 : 1.7;
      x.lineCap = 'round'; x.lineJoin = 'round';
      const fern = (px, py, a, L, d) => {
        if (d > 3 || L < 2.5) return;
        const ex = px + Math.cos(a) * L, ey = py + Math.sin(a) * L;
        x.globalAlpha = glow ? 0.4 - d * 0.06 : 0.62 - d * 0.08; x.strokeStyle = line; x.lineWidth = Math.max(0.6, lw * (0.8 - d * 0.15));
        x.beginPath(); x.moveTo(px, py); x.lineTo(ex, ey); x.stroke();
        for (let k = 1; k <= 3; k++) { const t = k / 4, bx = px + (ex - px) * t, by = py + (ey - py) * t; for (const s of [-1, 1]) if (rr() < 0.8) fern(bx, by, a + s * (0.95 + rr() * 0.3), L * (0.45 - t * 0.12), d + 1); }
        fern(ex, ey, a + (rr() - 0.5) * 0.5, L * 0.62, d + 1);
      };
      for (let k = 0; k < 8; k++) { fern(14 + k * 32 + rr() * 8, H + 2, -Math.PI / 2 + (rr() - 0.5) * 0.7, 26 + rr() * 16, 0); fern(30 + k * 32 + rr() * 8, -2, Math.PI / 2 + (rr() - 0.5) * 0.7, 18 + rr() * 12, 0); }
      x.globalAlpha = 1;
      const flake = (cx, cy, R) => {
        x.strokeStyle = line; x.fillStyle = line; x.lineWidth = lw * (R > 18 ? 1.05 : 0.8);
        for (let k = 0; k < 6; k++) {
          const a = k / 6 * TAU - Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
          x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + c * R, cy + s * R); x.stroke();
          for (const [t, l] of [[0.36, 0.34], [0.6, 0.26], [0.8, 0.15]]) for (const sd of [-1, 1]) { const bx = cx + c * R * t, by = cy + s * R * t, b = a + sd * 1.0; x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + Math.cos(b) * R * l, by + Math.sin(b) * R * l); x.stroke(); }
          const tx = cx + c * R, ty = cy + s * R, q = Math.max(1.6, R * 0.1);
          x.beginPath(); x.moveTo(tx + c * q * 1.4, ty + s * q * 1.4); x.lineTo(tx - s * q, ty + c * q); x.lineTo(tx - c * q, ty - s * q); x.lineTo(tx + s * q, ty - c * q); x.closePath(); x.fill();
        }
        x.beginPath(); for (let k = 0; k <= 6; k++) { const a = k / 6 * TAU; x.lineTo(cx + Math.cos(a) * R * 0.2, cy + Math.sin(a) * R * 0.2); } x.stroke();
        if (glow || R > 18) { x.fillStyle = glow ? '#ffffff' : 'rgba(255,255,255,0.9)'; x.beginPath(); x.arc(cx, cy, Math.max(1.5, R * 0.08), 0, TAU); x.fill(); }
      };
      for (const [cx, cy, R] of [[128, 66, 30], [0, 70, 24], [256, 70, 24], [64, 132, 17], [192, 132, 17], [36, 26, 11], [220, 26, 11], [96, 196, 14], [168, 204, 15], [128, 150, 9], [226, 176, 10], [26, 182, 10], [64, 64, 8], [192, 62, 8]]) flake(cx, cy, R);
      // 별빛 반짝임 (네 갈래 빛)
      for (let i = 0; i < 46; i++) {
        const gx = rr() * W, gy = rr() * H, L = 2 + rr() * (i < 10 ? 6 : 3);
        x.strokeStyle = '#ffffff'; x.globalAlpha = glow ? 0.95 : 0.85; x.lineWidth = glow ? 1.6 : 1;
        x.beginPath(); x.moveTo(gx - L, gy); x.lineTo(gx + L, gy); x.moveTo(gx, gy - L); x.lineTo(gx, gy + L); x.stroke();
        x.fillStyle = '#ffffff'; x.beginPath(); x.arc(gx, gy, glow ? 1.4 : 0.9, 0, TAU); x.fill();
      }
      x.globalAlpha = 1;
    };
    cellDo('xfrost', (W, H) => {
      const r = mulberry32(1906), gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, '#2a5c86'); gr.addColorStop(0.55, '#1a4066'); gr.addColorStop(1, '#0f2844'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      // 서리 낀 얼룩 · 고운 얼음 결
      for (let i = 0; i < 40; i++) { const x = r() * W, y = r() * H, R = 10 + r() * 26, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, 'rgba(170,220,245,0.11)'); q.addColorStop(1, 'rgba(170,220,245,0)'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); }
      for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(210,240,255,${0.05 + r() * 0.2})`; g.fillRect(r() * W, r() * H, 1, 1); }
      frostDo(g, W, H, false);
    });
    { const c = CELL.xfrost; eg.save(); eg.beginPath(); eg.rect(c[0] / 2, c[1] / 2, c[2] / 2, c[3] / 2); eg.clip(); eg.translate(c[0] / 2, c[1] / 2); eg.scale(0.5, 0.5); frostDo(eg, c[2], c[3], true); eg.restore(); }
    cellDo('lamp', (W, H) => LAMPK.forEach((k, i) => { g.fillStyle = LAMP[k]; g.fillRect(i * W / LAMPK.length, 0, W / LAMPK.length, H); }));
    { const c = CELL.lamp; LAMPK.forEach((k, i) => { eg.fillStyle = LAMP[k]; eg.fillRect((c[0] + i * c[2] / LAMPK.length) / 2, c[1] / 2, c[2] / LAMPK.length / 2, c[3] / 2); }); }
    const t = new THREE.CanvasTexture(cv); t.anisotropy = 4;
    eg.save(); eg.scale(0.5, 0.5); for (const f of EXT.paint) f(g, eg, CELL); eg.restore();
    EMI = new THREE.CanvasTexture(ec);
    return t;
  }
  function roughMap() {
    const NX = ATW / 128, NY = ATH / 128, data = new Uint8Array(NX * NY * 4).fill(255);
    for (const k in CELL) {
      const c = CELL[k], v = Math.round((ROUGH[k] || 0.85) * 255);
      for (let y = c[1] / 128; y < (c[1] + c[3]) / 128; y++) for (let x = c[0] / 128; x < (c[0] + c[2]) / 128; x++) {
        const row = NY - 1 - y, i = (row * NX + x) * 4; data[i] = data[i + 1] = data[i + 2] = v;
      }
    }
    const t = new THREE.DataTexture(data, NX, NY, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
    return t;
  }
  // v23 캐릭터 안개 상한: 이 재질(몸·옷·모자 — 먼 캐릭터의 총 상자·점도)은 안개에 FOGMAX.value 넘게 묻히지 않는다
  //  — 봇이 보고 쏘는 거리의 적이 짙은 안개('낮음' 품질·정글 맵)나 조준경 너머에서도 보이게. 안개가 그보다 옅은 곳은 지형과 똑같다
  //  값은 경기 중 11_game.js charView 가 정함 (로비·상점 = 1, 상한 없음)
  const FOGMAX = { value: 1 }, FOG_FRAG = THREE.ShaderChunk.fog_fragment.replace('fogColor, fogFactor', 'fogColor, min( fogFactor, uFogMax )');
  function charFog(m) {
    m.onBeforeCompile = (sh) => { sh.uniforms.uFogMax = FOGMAX; sh.fragmentShader = 'uniform float uFogMax;\n' + sh.fragmentShader.replace('#include <fog_fragment>', FOG_FRAG); };
    m.customProgramCacheKey = () => 'charfogmax';
    return m;
  }
  // v46 아틀라스 재질(몸 · 옷 · 모자 · 헬멧 · 가방의 무늬)만의 덧칠 — 첫 해 모음 칸(아래 세 줄)에서만 돎: 제야(불꽃이 차례로 피고 짐) · 첫 해(빛 띠가 아래에서 위로 떠오름) · 붉은 양(잉걸불 숨) · 나전(보는 각도에 따라 무지갯빛)
  const ATLT = { get value() { return (performance.now() % 1e6) / 1000; } };
  const ATL_FRAG = `#include <emissivemap_fragment>
{ vec2 nq = vec2( vUv.x * 8.0, ( 1.0 - vUv.y ) * 7.0 );
  if ( nq.y > 4.0 ) {
    if ( nq.y < 6.0 ) {
      if ( nq.x < 2.0 || ( nq.x > 6.0 && nq.x < 7.0 && nq.y < 5.0 ) ) { float h = nq.y < 5.0 ? ( nq.x > 6.0 ? 0.35 + ( nq.y - 4.0 ) * 0.6 : 1.0 - ( nq.y - 4.0 ) * 0.58 ) : 0.42 - ( nq.y - 5.0 ) * 0.42, w = fract( uAtlT * 0.13 ) * 1.7 - 0.35 - h; totalEmissiveRadiance *= 0.62 + 0.7 * exp( - w * w * 9.0 ); }
      else if ( ( nq.x > 4.0 && nq.x < 6.0 ) || ( nq.x > 6.0 && nq.x < 7.0 ) ) {
        vec2 c = nq * 2.0, id = floor( c ), f = ( fract( c ) - 0.5 ) * vec2( 2.1, 3.1 ); float r = length( f );
        if ( r < 1.02 ) { float h = fract( sin( dot( id, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ), t = fract( uAtlT * 0.17 + h ), R = 1.0 - pow( 1.0 - clamp( t * 4.5, 0.0, 1.0 ), 3.0 );
          float fd = 1.0 - smoothstep( 0.26, 0.72, t ), tail = smoothstep( t * 2.2 - 0.75, t * 2.2 - 0.1, r );
          totalEmissiveRadiance *= smoothstep( R + 0.03, R - 0.12, r ) * fd * ( 0.25 + 0.95 * tail ); }
        else totalEmissiveRadiance *= 0.75 + 0.25 * sin( uAtlT * 1.7 + nq.x * 23.0 + nq.y * 31.0 );
      } else totalEmissiveRadiance *= 0.7 + 0.3 * sin( uAtlT * 1.9 + nq.x * 9.0 + sin( nq.y * 11.0 ) * 2.0 );
    } else if ( nq.x > 3.0 && nq.x < 4.0 ) {
      float lum = dot( diffuseColor.rgb, vec3( 0.33 ) ), k = smoothstep( 0.2, 0.46, lum ), nv = clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 );
      vec3 ir = 0.5 + 0.5 * cos( 6.2832 * ( nv * 1.5 + lum * 0.8 + nq.x * 2.3 + nq.y * 1.7 + vec3( 0.0, 0.33, 0.67 ) ) ); ir = mix( vec3( 0.84, 0.9, 0.86 ), ir, 0.46 );
      diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * ( 0.3 + 0.95 * ir ), k ); totalEmissiveRadiance += ir * k * ( 0.006 + 0.05 * pow( 1.0 - nv, 2.0 ) ) * lum;
    }
  }
}`;
  function atlasFx(m) {
    m.onBeforeCompile = (sh) => { sh.uniforms.uFogMax = FOGMAX; sh.uniforms.uAtlT = ATLT; sh.fragmentShader = 'uniform float uFogMax, uAtlT;\n' + sh.fragmentShader.replace('#include <fog_fragment>', FOG_FRAG).replace('#include <emissivemap_fragment>', ATL_FRAG); };
    m.customProgramCacheKey = () => 'charatlas1';
    return m;
  }
  function material() {
    if (MAT) return MAT;
    ATLAS = paintAtlas();
    const env = Models.env;
    MAT = atlasFx(new THREE.MeshStandardMaterial({ map: ATLAS, roughnessMap: roughMap(), roughness: 1, metalness: 0, vertexColors: true, envMap: env || null, envMapIntensity: 0.3,
      emissive: 0xffffff, emissiveMap: EMI }));
    MAT.skinning = true;
    return MAT;
  }
  // v23 멀리서 본 몸의 평균 색 — 간략 메시(lod 1)의 정점 색 × 아틀라스 무늬, 넓이 가중. 아주 먼 캐릭터의 점 색 (11_game.js FarDots: 여기에 경기의 빛을 곱함)
  //  외형(lookKey)마다 한 번 · 아틀라스는 1/8 로 줄인 사본(256×224)만 한 번 읽음 · 캔버스를 못 읽으면(개인정보 보호 설정 등) 무늬 밝기 0.75
  let FARPX = null; const FARC = new Map();
  function farColor(look) {
    const key = lookKey(look), FH = ATH / 8; let c = FARC.get(key); if (c) return c;
    if (FARPX === null) {
      FARPX = false;
      try {
        const cv = document.createElement('canvas'); cv.width = 256; cv.height = FH; const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(material().map.image, 0, 0, 256, FH);
        const d = g.getImageData(0, 0, 256, FH).data, f = CELL.face; let s = 0, n = 0;
        for (let y = f[1] / 8 + 8; y < (f[1] + f[3]) / 8 - 8; y++) for (let x = f[0] / 8 + 8; x < (f[0] + f[2]) / 8 - 8; x++) { s += d[(y * 256 + x) * 4]; n++; }
        if (s / n > 160) FARPX = d;   // 얼굴 칸은 밝은 회색(#efefef) — 아니면 읽은 값이 가짜(빈 캔버스·무작위 잡음)
      } catch (e) { /* 무늬 밝기 0.75 */ }
    }
    const geo = geometry(look, 1), P = geo.attributes.position.array, C = geo.attributes.color.array, U = geo.attributes.uv.array, I = geo.index.array;
    let r = 0, gg = 0, b = 0, A = 0;
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, e = I[i + 1] * 3, f = I[i + 2] * 3;
      const ux = P[e] - P[a], uy = P[e + 1] - P[a + 1], uz = P[e + 2] - P[a + 2], vx = P[f] - P[a], vy = P[f + 1] - P[a + 1], vz = P[f + 2] - P[a + 2];
      const ar = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx); if (!ar) continue;
      let tr = 0.75, tg = 0.75, tb = 0.75;
      if (FARPX) {
        const a2 = I[i] * 2, e2 = I[i + 1] * 2, f2 = I[i + 2] * 2, tu = (U[a2] + U[e2] + U[f2]) / 3, tv = (U[a2 + 1] + U[e2 + 1] + U[f2 + 1]) / 3;
        const k = (clamp((1 - tv) * FH | 0, 0, FH - 1) * 256 + clamp(tu * 256 | 0, 0, 255)) * 4; tr = FARPX[k] / 255; tg = FARPX[k + 1] / 255; tb = FARPX[k + 2] / 255;
      }
      r += ar * (C[a] + C[e] + C[f]) / 3 * tr; gg += ar * (C[a + 1] + C[e + 1] + C[f + 1]) / 3 * tg; b += ar * (C[a + 2] + C[e + 2] + C[f + 2]) / 3 * tb; A += ar;
    }
    c = A ? [r / A, gg / A, b / A] : [0.36, 0.36, 0.33]; FARC.set(key, c);
    return c;
  }
  // 모자처럼 머리 뼈에 붙는 단단한 부품: 같은 아틀라스, 스키닝 없음 (clone 은 onBeforeCompile 을 옮기지 않으므로 안개 상한을 다시)
  function rigidMaterial() {
    if (RIGIDMAT) return RIGIDMAT;
    RIGIDMAT = atlasFx(material().clone()); RIGIDMAT.skinning = false;
    return RIGIDMAT;
  }

  // ---------- 지오메트리 빌더 ----------
  class GB {
    constructor(lod) { this.lod = lod; this.P = []; this.C = []; this.U = []; this.SI = []; this.SW = []; this.I = []; this.seam = []; this.cuts = []; this.spec = {}; }
    get n() { return this.P.length / 3; }
    vert(x, y, z, col, u, v, W) {
      this.P.push(x, y, z); this.C.push(col[0], col[1], col[2]); this.U.push(u, v);
      W.sort((a, b) => b[1] - a[1]); let t = 0; const n = Math.min(4, W.length); for (let i = 0; i < n; i++) t += W[i][1];
      for (let i = 0; i < 4; i++) { const w = i < n ? W[i] : null; this.SI.push(w ? w[0] : 0); this.SW.push(w && t > 0 ? w[1] / t : 0); }
      return this.n - 1;
    }
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2));
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.SI, 4));
      g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.SW, 4));
      g.setIndex(this.I); g.computeVertexNormals();
      const N = g.attributes.normal;
      for (const [a, b] of this.seam) { const x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
      // 자세에 따라 몸이 뼈대 밖으로 나가므로(엎드림·구르기) 넉넉한 경계구
      g.boundingSphere = BALL;
      g.boundingBox = new THREE.Box3(new THREE.Vector3(-2.2, -1.3, -2.2), new THREE.Vector3(2.2, 3.1, 2.2));
      return g;
    }
  }
  const _v = new THREE.Vector3(), _w = new THREE.Vector3();
  const CAPF = [1, 0.94, 0.8, 0.6, 0.35];   // 둥근 끝: 축 방향 위치(반지름 비) — 반지름 = √(1-f²)
  const spow = (x, p) => (x < 0 ? -1 : 1) * Math.pow(Math.abs(x), p);
  const hexc = (h, k = 1) => [((h >> 16) & 255) / 255 * k, ((h >> 8) & 255) / 255 * k, (h & 255) / 255 * k];
  // 렌더러가 감마 보정 없는 선형 출력이므로(다른 모델과 같게) 색 값을 그대로 쓴다
  const col = (h, k = 1) => hexc(h, k);
  // 단면 보간 (Catmull-Rom). prof: [[s, rx, zf, zb, ox, oz], ...]
  function profAt(prof, s, out) {
    let i = 0; while (i < prof.length - 2 && s > prof[i + 1][0]) i++;
    const a = prof[i], b = prof[i + 1], t = clamp((s - a[0]) / ((b[0] - a[0]) || 1), 0, 1);
    const p0 = prof[Math.max(0, i - 1)], p3 = prof[Math.min(prof.length - 1, i + 2)], t2 = t * t, t3 = t2 * t;
    for (let k = 1; k < 6; k++) {
      const y0 = p0[k] || 0, y1 = a[k] || 0, y2 = b[k] || 0, y3 = p3[k] || 0;
      out[k - 1] = 0.5 * (2 * y1 + (-y0 + y2) * t + (2 * y0 - 5 * y1 + 4 * y2 - y3) * t2 + (-y0 + 3 * y1 - 3 * y2 + y3) * t3);
    }
    out[0] = Math.max(0, out[0]); out[1] = Math.max(0, out[1]); out[2] = Math.max(0, out[2]);
    return out;
  }
  const addR = (prof, d, dz = 0) => prof.map((r) => [r[0], r[1] + d, r[2] + d + dz, r[3] + d, r[4] || 0, r[5] || 0]);
  // 관(tube): 로컬 축(dir=+1: +y, -1: -y)을 따라 초타원 단면 링을 쌓는다
  //  o: { mat, dir, seg, step, ex, col(s,x,z)|[r,g,b], cell, v0, v1, W(s,x,z), hem0, hem1(접힌 두께), cap0, cap1(둥근 끝 길이), ao(s,x,z)→배수 }
  function tube(B, prof, o) {
    const seg = o.seg, ex = o.ex || 2, s0 = prof[0][0], s1 = prof[prof.length - 1][0], L = (s1 - s0) || 1, dir = o.dir || -1;
    const rings = [], n = Math.max(1, Math.ceil((s1 - s0) / o.step));
    const R0 = profAt(prof, s0, [0, 0, 0, 0, 0]), R1 = profAt(prof, s1, [0, 0, 0, 0, 0]);
    if (o.cap0) for (const f of CAPF) rings.push([s0 - o.cap0 * f, R0, Math.sqrt(Math.max(0, 1 - f * f)) || 0.02]);
    if (o.hem0) rings.push([s0 + o.hem0, R0, 0.9], [s0 - 0.002, R0, 0.97]);
    for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; rings.push([s, profAt(prof, s, [0, 0, 0, 0, 0]), 1]); }
    if (o.hem1) rings.push([s1 + 0.002, R1, 0.97], [s1 - o.hem1, R1, 0.9]);
    if (o.cap1) for (let i = CAPF.length - 1; i >= 0; i--) { const f = CAPF[i]; rings.push([s1 + o.cap1 * f, R1, Math.sqrt(Math.max(0, 1 - f * f)) || 0.02]); }
    const base = B.n, colF = typeof o.col === 'function' ? o.col : null, ph = o.u0 || 0;
    for (const [s, R, k] of rings) {
      for (let j = 0; j <= seg; j++) {
        const th = j / seg * TAU + ph, c = Math.cos(th), sn = Math.sin(th);
        const x = R[3] + R[0] * k * spow(c, 2 / ex), z = R[4] + (sn >= 0 ? R[1] : R[2]) * k * spow(sn, 2 / ex);
        _v.set(x, dir * s, z); if (o.mat) _v.applyMatrix4(o.mat);
        let cc = colF ? colF(s, x, z) : o.col;
        if (o.ao) { const a = o.ao(s, x, z); if (a !== 1) cc = [cc[0] * a, cc[1] * a, cc[2] * a]; }
        const uv = o.uvc ? cellUV(o.cell, o.uvc[0], o.uvc[1]) : cellUV(o.cell, j / seg, lerp(o.v0 || 0, o.v1 === undefined ? 1 : o.v1, clamp((s - s0) / L, 0, 1)));
        B.vert(_v.x, _v.y, _v.z, cc, uv[0], uv[1], o.W(s, x, z));
      }
    }
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < seg; j++) {
      const a = base + i * (seg + 1) + j, b = a + seg + 1, c = b + 1, d = a + 1;
      if (dir > 0) B.I.push(a, b, d, b, c, d); else B.I.push(a, d, b, d, c, b);
    }
    for (let i = 0; i < rings.length; i++) B.seam.push([base + i * (seg + 1), base + i * (seg + 1) + seg]);
  }
  // 타원체 (위경도 격자). fn(ux,uy,uz) → 정점 색, 위치는 로컬(cx,cy,cz 중심, 회전 rot) → mat
  const _m4 = new THREE.Matrix4(), _e = new THREE.Euler();
  function ellipsoid(B, o) {
    const ws = o.ws, hs = o.hs, base = B.n, b0 = o.lat0 === undefined ? -Math.PI / 2 : o.lat0;
    _m4.makeRotationFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0));
    for (let i = 0; i <= hs; i++) {
      const b = b0 + (Math.PI / 2 - b0) * i / hs, cb = Math.cos(b), sb = Math.sin(b);
      for (let j = 0; j <= ws; j++) {
        const a = j / ws * TAU, ux = Math.sin(a) * cb, uz = Math.cos(a) * cb;
        _v.set(ux * o.r[0], sb * o.r[1], uz * o.r[2]).applyMatrix4(_m4).add(_w.set(o.c[0], o.c[1], o.c[2]));
        if (o.mat) _v.applyMatrix4(o.mat);
        const uv = o.uvc ? cellUV(o.cell, o.uvc[0], o.uvc[1]) : cellUV(o.cell, j / ws, i / hs);
        B.vert(_v.x, _v.y, _v.z, typeof o.col === 'function' ? o.col(ux, sb, uz) : o.col, uv[0], uv[1], o.W.slice ? o.W.slice() : o.W(ux, sb, uz));
      }
    }
    for (let i = 0; i < hs; i++) for (let j = 0; j < ws; j++) { const a = base + i * (ws + 1) + j, b = a + ws + 1; B.I.push(a, d0(a), b, d0(a), b + 1, b); }
    for (let i = 0; i <= hs; i++) B.seam.push([base + i * (ws + 1), base + i * (ws + 1) + ws]);
  }
  const d0 = (a) => a + 1;
  // 둥근 상자(작은 관 + 양끝 막음): 주머니·패치·버클
  function rbox(B, o) {
    const h = o.h / 2;
    tube(B, [[o.c[1] - h, o.w / 2, o.d / 2, o.d / 2, o.c[0], o.c[2]], [o.c[1] + h, o.w / 2, o.d / 2, o.d / 2, o.c[0], o.c[2]]],
      { mat: o.mat, dir: 1, seg: o.seg || 8, step: o.h, ex: o.ex || 5, col: o.col, cell: o.cell, W: o.W, cap0: Math.min(o.w, o.d) * 0.35, cap1: Math.min(o.w, o.d) * 0.35, v0: o.v0, v1: o.v1, uvc: o.uvc });
  }
  // 관절 사슬 가중치: ch = [[시작 s, 뼈, 섞는 반폭], ...]
  function chainW(s, ch) {
    const out = [];
    for (let i = 0; i < ch.length; i++) {
      const lo = ch[i][0], hi = i < ch.length - 1 ? ch[i + 1][0] : 1e9, hl = ch[i][2] || 0.03, hh = i < ch.length - 1 ? (ch[i + 1][2] || 0.03) : 0;
      const w = (i === 0 ? 1 : sstep(lo - hl, lo + hl, s)) * (i === ch.length - 1 ? 1 : 1 - sstep(hi - hh, hi + hh, s));
      if (w > 1e-3) out.push([BI[ch[i][1]], w]);
    }
    return out;
  }
  const one = (name) => () => [[BI[name], 1]];
  const gauss = (x, s) => Math.exp(-(x * x) / (s * s));

  // ---------- 기본 몸 치수 (프로필) ----------
  // 몸통: [y, 가로 반폭, 앞, 뒤, 0, 앞뒤 치우침]
  const TORSO_M = [
    [0.95, 0.170, 0.100, 0.126, 0, 0], [1.00, 0.165, 0.100, 0.116, 0, 0], [1.05, 0.156, 0.100, 0.100, 0, 0],
    [1.12, 0.150, 0.106, 0.093, 0, 0], [1.20, 0.157, 0.114, 0.095, 0, 0], [1.27, 0.167, 0.124, 0.099, 0, 0],
    [1.34, 0.175, 0.128, 0.103, 0, 0], [1.40, 0.181, 0.118, 0.104, 0, -0.004], [1.445, 0.184, 0.098, 0.096, 0, -0.008],
    [1.48, 0.148, 0.076, 0.080, 0, -0.012], [1.51, 0.094, 0.063, 0.066, 0, -0.014], [1.535, 0.068, 0.058, 0.060, 0, -0.012],
  ];
  const PELVIS_M = [[0.875, 0.10, 0.05, 0.07, 0, -0.01], [0.90, 0.145, 0.075, 0.1, 0, -0.004], [0.935, 0.164, 0.093, 0.114, 0, 0], [0.98, 0.163, 0.098, 0.112, 0, 0], [1.045, 0.156, 0.099, 0.101, 0, 0]];
  // 팔(위팔 뼈 로컬, 축 -y): [s, 가로, 앞, 뒤, 바깥쪽 치우침, 앞뒤]
  const ARM_M = [[-0.06, 0.048, 0.050, 0.050, 0.004, 0], [0.0, 0.053, 0.057, 0.055, 0.005, 0], [0.06, 0.050, 0.054, 0.053, 0.003, 0], [0.13, 0.044, 0.050, 0.045, 0, 0.002],
    [0.21, 0.040, 0.044, 0.041, 0, 0], [0.28, 0.036, 0.037, 0.039, 0, -0.002], [0.33, 0.039, 0.041, 0.040, 0, 0], [0.40, 0.035, 0.037, 0.035, 0, 0],
    [0.47, 0.029, 0.033, 0.031, 0, 0], [0.53, 0.021, 0.030, 0.028, 0, 0], [0.565, 0.020, 0.029, 0.027, 0, 0]];
  // 다리(허벅지 뼈 로컬, 축 -y)
  const LEG_M = [[-0.08, 0.08, 0.084, 0.088, 0, 0], [0.0, 0.085, 0.087, 0.092, 0.002, 0], [0.10, 0.083, 0.081, 0.083, 0.003, 0], [0.22, 0.077, 0.075, 0.073, 0.002, 0],
    [0.33, 0.066, 0.065, 0.061, 0, 0], [0.40, 0.059, 0.063, 0.055, 0, 0.003], [0.45, 0.057, 0.057, 0.059, 0, 0], [0.53, 0.059, 0.053, 0.071, 0, -0.004],
    [0.64, 0.051, 0.047, 0.057, 0, -0.002], [0.74, 0.043, 0.043, 0.045, 0, 0], [0.80, 0.041, 0.042, 0.043, 0, 0]];
  const NECK_M = [[1.42, 0.068, 0.064, 0.062, 0, -0.014], [1.50, 0.061, 0.058, 0.057, 0, -0.014], [1.55, 0.057, 0.055, 0.053, 0, -0.012], [1.63, 0.053, 0.05, 0.05, 0, -0.01]];
  // 초대규모 1부: 여성 몸 — 뼈·키·맞는 판정(히트박스)은 남성과 같고 단면만 다르다 (MakeHuman 남녀 평균을 같은 몸통 길이로 비교한 값을 해부 비율로 다듬음)
  //  몸통·골반: [높이, 가로, 앞, 뒤] 배율 · 팔·다리: [뼈 위치 s, 배율] · 사이는 직선 — 어깨 좁고 허리 잘록, 골반·엉덩이 넓고, 가슴은 앞으로 조금
  //  가슴 앞 배율은 조끼(05_models_gear.js)가 덮는 범위 안에서만
  const FEM = {
    torso: [[0.95, 1.06, 0.98, 1.1], [1.0, 1.04, 0.97, 1.08], [1.05, 0.95, 0.95, 1.0], [1.12, 0.87, 0.92, 0.95], [1.2, 0.87, 0.95, 0.95], [1.27, 0.89, 1.05, 0.95],
      [1.34, 0.9, 1.02, 0.95], [1.4, 0.9, 0.98, 0.95], [1.445, 0.9, 0.96, 0.95], [1.48, 0.9, 0.94, 0.94], [1.6, 0.88, 0.92, 0.92]],
    arm: [[-0.06, 0.92], [0.13, 0.88], [0.3, 0.86], [0.47, 0.86], [0.6, 0.9]],
    leg: [[-0.08, 1.05], [0.1, 1.04], [0.22, 1.0], [0.4, 0.93], [0.6, 0.9], [0.85, 0.92]],
    neck: 0.88,
  };
  const femAt = (T, y) => { let i = 0; while (i < T.length - 2 && y > T[i + 1][0]) i++; const a = T[i], b = T[i + 1], t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return a.map((x, k) => x + (b[k] - x) * t); };
  // 몸통 높이 y 의 단면 줄(옷의 따로 적힌 단면에도 씀): [y, 가로, 앞, 뒤, ox, oz]
  const femRow = (r) => { const k = femAt(FEM.torso, r[0]); return [r[0], r[1] * k[1], r[2] * k[2], r[3] * k[3], r[4] || 0, r[5] || 0]; };
  const femLimb = (T) => (r) => { const k = femAt(T, r[0])[1]; return [r[0], r[1] * k, r[2] * k, r[3] * k, (r[4] || 0) * k, r[5] || 0]; };
  const SEXP = {
    m: { TORSO: TORSO_M, PELVIS: PELVIS_M, ARM: ARM_M, LEG: LEG_M, NECK: NECK_M },
    f: { TORSO: TORSO_M.map(femRow), PELVIS: PELVIS_M.map(femRow), ARM: ARM_M.map(femLimb(FEM.arm)), LEG: LEG_M.map(femLimb(FEM.leg)),
      NECK: NECK_M.map((r) => [r[0], r[1] * FEM.neck, r[2] * FEM.neck, r[3] * FEM.neck, r[4], r[5]]) },
  };
  // 지금 만드는 몸의 단면 (geometry · armsGeometry 가 성별에 맞게 바꿨다가 되돌림) · FR(줄) = 옷에 따로 적힌 몸통 단면을 같은 비율로
  let TORSO = TORSO_M, PELVIS = PELVIS_M, ARM = ARM_M, LEG = LEG_M, NECK = NECK_M, FEMALE = false;
  const FR = (rows) => (FEMALE ? rows.map(femRow) : rows);
  // 몸통에 붙는 점(주머니·끈·버클 자리): 여성 몸이면 그 높이 단면 비율만큼
  const TP = (x, y, z) => { if (!FEMALE) return [x, y, z]; const k = femAt(FEM.torso, y); return [x * k[1], y, z * (z >= 0 ? k[2] : k[3])]; };
  const FA = (rows) => (FEMALE ? rows.map(femLimb(FEM.arm)) : rows);
  function useSex(sex) { const P = SEXP[sex === 'f' ? 'f' : 'm']; FEMALE = sex === 'f'; TORSO = P.TORSO; PELVIS = P.PELVIS; ARM = P.ARM; LEG = P.LEG; NECK = P.NECK; }

  // ---------- 머리 ----------
  // 단위구 방향(ux,uy,uz) → 머리 뼈 로컬 좌표. 두개골 타원체 + 턱 좁힘 + 이마·눈두덩·광대·턱 끝
  const HC = [0, 0.072, 0.0];
  function headPoint(ux, uy, uz, out, puff = 0) {
    let X = ux * 0.0715, Y = uy * (uy > 0 ? 0.121 : 0.117), Z = uz * (uz > 0 ? 0.097 : 0.093);
    if (uy < 0) {
      const t = -uy, fr = Math.max(0, uz);
      X *= (1 + 0.1 * sstep(0.12, 0.5, t) * (1 - sstep(0.62, 0.98, t))) * (1 - 0.2 * Math.pow(t, 2) * (0.5 + 0.5 * fr));
      if (uz < 0) Z *= 1 - 0.5 * Math.pow(t, 1.2); else Z *= 1 - 0.1 * t;
    }
    if (uz > 0.25) { const k = (uz - 0.25) / 0.75; Z -= 0.011 * k * k * (1 - 0.6 * Math.max(0, uy)); }
    if (uz > 0) {
      Z += 0.0065 * gauss(uy - 0.33, 0.07) * gauss(ux, 0.42) * uz;                        // 눈썹뼈
      Z -= 0.0095 * (gauss(ux - 0.33, 0.15) + gauss(ux + 0.33, 0.15)) * gauss(uy - 0.21, 0.1) * uz; // 눈구멍
      Z += 0.004 * (gauss(ux - 0.52, 0.17) + gauss(ux + 0.52, 0.17)) * gauss(uy - 0.06, 0.12);     // 광대
      Z += 0.004 * gauss(ux, 0.22) * gauss(uy + 0.64, 0.12) * uz;                         // 턱 끝
      Z -= 0.0025 * gauss(ux, 0.24) * gauss(uy + 0.355, 0.045) * uz;                      // 입술 선
      Z += 0.0028 * gauss(ux, 0.2) * gauss(uy + 0.3, 0.06) * uz;                          // 윗입술
    }
    const k = 1 + puff;
    return out.set(HC[0] + X * k, HC[1] + Y * k, HC[2] + Z * k);
  }
  // 머리카락 경계(단위구 y): 방위각 a(0 = 정면, +는 왼쪽)
  const HAIRLINE = (a) => { const t = Math.abs(a); return t < 0.95 ? 0.5 + 0.03 * sstep(0.25, 0.6, t) - 0.17 * sstep(0.62, 0.95, t) : t < 1.62 ? lerp(0.36, -0.02, sstep(0.98, 1.42, t)) + 0.06 * sstep(1.45, 1.62, t) : lerp(0.04, -0.42, sstep(1.62, 2.7, t)); };
  const HAIR_STYLES = { buzz: { th: 0.0035 }, short: { th: 0.010 }, crew: { th: 0.016, top: 0.006 }, none: null };
  function buildHead(B, look, lod) {
    const M = bindPose().M.head, skin = col(look.tone), lo = lod > 0;
    const LON = lo ? 14 : 34, LAT = lo ? 10 : 26, base = B.n;
    const stub = look.beard === 'stubble' ? 1 : 0;
    const mq = !!look.mannequin;
    // 피부 (얼굴 그림 셀, 원통 투영)
    for (let i = 0; i <= LAT; i++) {
      const b = -Math.PI / 2 + Math.PI * i / LAT, cb = Math.cos(b), sb = Math.sin(b);
      for (let j = 0; j <= LON; j++) {
        const a = -Math.PI + j / LON * TAU, ux = Math.sin(a) * cb, uz = Math.cos(a) * cb;
        headPoint(ux, sb, uz, _v); _v.applyMatrix4(M);
        let c = skin;
        if (stub) { const k = sstep(-0.05, -0.3, sb) * sstep(-0.35, 0.1, uz) * (1 - 0.7 * gauss(ux, 0.2) * gauss(sb + 0.36, 0.08)); if (k > 0) { const m = 1 - 0.3 * k; c = [c[0] * m * 0.95, c[1] * m * 0.97, c[2] * m]; } }
        const uv = mq ? cellUV('skin', j / LON, i / LAT) : cellUV('face', faceU(a), faceV(sb));
        // 목 쪽 아랫면은 목과 섞는다
        const wn = sb < -0.6 && uz < 0.4 ? sstep(-0.6, -0.95, sb) * 0.5 : 0;
        B.vert(_v.x, _v.y, _v.z, c, uv[0], uv[1], wn > 0 ? [[BI.head, 1 - wn], [BI.neck, wn]] : [[BI.head, 1]]);
      }
    }
    for (let i = 0; i < LAT; i++) for (let j = 0; j < LON; j++) { const a = base + i * (LON + 1) + j, b2 = a + LON + 1; B.I.push(a, a + 1, b2, a + 1, b2 + 1, b2); }
    for (let i = 0; i <= LAT; i++) B.seam.push([base + i * (LON + 1), base + i * (LON + 1) + LON]);
    const W = [[BI.head, 1]];
    if (!lo && !mq) {
      // 눈알: 흰자 + 홍채 + 동공 (반짝이는 셀)
      const iris = col(look.eye || 0x4a3524), white = col(0xe4ddd4), pupil = col(0x0b0908);
      for (const s of [1, -1]) {
        const ux = s * 0.33, uy = 0.215, uz = Math.sqrt(1 - ux * ux - uy * uy);
        headPoint(ux, uy, uz, _w); const dx = _w.x - HC[0], dy = _w.y - HC[1], dz = _w.z - HC[2], dl = Math.hypot(dx, dy, dz);
        const c = [_w.x - dx / dl * 0.0062, _w.y - dy / dl * 0.0062, _w.z - dz / dl * 0.0062];
        ellipsoid(B, { mat: M, c, r: [0.0136, 0.0086, 0.0112], ry: s * 0.18, ws: 12, hs: 8, cell: 'gloss', W, col: (x, y, z) => (z > 0.955 ? pupil : z > 0.8 ? iris : white) });
        ellipsoid(B, { mat: M, c: [c[0], c[1] + 0.0006, c[2] + 0.0004], r: [0.0146, 0.0098, 0.0122], ry: s * 0.18, rx: -0.12, lat0: 0.32, ws: 12, hs: 4, cell: 'skin', W, col: col(look.tone, 0.86) });
      }
      // 코: 콧대 + 코끝 + 콧볼
      const nc = col(look.tone, 0.98).map((x, i) => x * (i === 0 ? 1.02 : 0.98));
      headPoint(0, 0.2, 0.98, _w);
      const Mn = M.clone().multiply(_m4.makeTranslation(_w.x, _w.y, _w.z - 0.006)).multiply(new THREE.Matrix4().makeRotationX(-0.4));
      tube(B, [[0, 0.0052, 0.002, 0.006], [0.014, 0.0062, 0.0068, 0.008], [0.028, 0.0088, 0.0112, 0.01], [0.041, 0.0108, 0.0132, 0.011]], { mat: Mn, dir: -1, seg: 10, step: 0.007, ex: 1.9, col: nc, cell: 'skin', cap1: 0.008, W: () => [[BI.head, 1]] });
      _v.set(0, -0.046, 0.004).applyMatrix4(new THREE.Matrix4().makeRotationX(-0.4)); const tx = _w.x, ty = _w.y + _v.y, tz = _w.z - 0.006 + _v.z;
      ellipsoid(B, { mat: M, c: [0, ty - 0.002, tz - 0.004], r: [0.0135, 0.0062, 0.0085], ws: 10, hs: 6, cell: 'skin', W, col: nc });
      // 귀
      for (const s of [1, -1]) {
        ellipsoid(B, { mat: M, c: [s * 0.0725, 0.082, -0.01], r: [0.0085, 0.029, 0.018], ry: s * -0.35, rz: s * 0.12, ws: 10, hs: 8, cell: 'skin', W, col: col(look.tone, 0.95) });
        ellipsoid(B, { mat: M, c: [s * 0.0765, 0.084, -0.012], r: [0.004, 0.02, 0.011], ry: s * -0.35, rz: s * 0.12, ws: 6, hs: 5, cell: 'skin', W, col: col(look.tone, 0.72) });
      }
    }
    // 머리카락
    const HS = HAIR_STYLES[look.hair];
    if (HS && !look.noHair) {
      const hc = col(look.hairColor || 0x2a2019), AN = lo ? 14 : 32, RN = lo ? 5 : 10, hb = B.n;
      for (let i = 0; i <= RN; i++) for (let j = 0; j <= AN; j++) {
        const a = -Math.PI + j / AN * TAU, line = HAIRLINE(a), t = i / RN;   // t: 0 = 정수리, 1 = 경계
        const uy = lerp(1, line, Math.pow(t, 0.9)), cb = Math.sqrt(Math.max(0, 1 - uy * uy)), ux = Math.sin(a) * cb, uz = Math.cos(a) * cb;
        const side = 1 - 0.45 * sstep(0.35, 0.8, Math.abs(Math.sin(a))) * sstep(0.3, 0.9, t);
        const th = Math.max(0.0016, HS.th * side * (1 - sstep(0.75, 1, t) * 0.85) + (HS.top || 0) * (1 - t) * (1 - t));
        headPoint(ux, uy, uz, _v); const dx = _v.x - HC[0], dy = _v.y - HC[1], dz = _v.z - HC[2], dl = Math.hypot(dx, dy, dz);
        _v.set(_v.x + dx / dl * th, _v.y + dy / dl * th, _v.z + dz / dl * th).applyMatrix4(M);
        const uv = cellUV('hair', j / AN, 1 - t), k = 0.8 + 0.2 * (1 - t);
        B.vert(_v.x, _v.y, _v.z, [hc[0] * k, hc[1] * k, hc[2] * k], uv[0], uv[1], [[BI.head, 1]]);
      }
      for (let i = 0; i < RN; i++) for (let j = 0; j < AN; j++) { const a = hb + i * (AN + 1) + j, b2 = a + AN + 1; B.I.push(a, b2, a + 1, a + 1, b2, b2 + 1); }
      for (let i = 0; i <= RN; i++) B.seam.push([hb + i * (AN + 1), hb + i * (AN + 1) + AN]);
    }
    // 수염(턱수염): 얼굴 아래쪽을 덮는 얇은 껍질
    if (look.beard === 'beard' && !lo) {
      const hc = col(look.hairColor || 0x2a2019, 0.9), AN = 22, RN = 7, hb = B.n;
      for (let i = 0; i <= RN; i++) for (let j = 0; j <= AN; j++) {
        const a = lerp(-1.75, 1.75, j / AN), t = i / RN, uy = lerp(-0.12 - 0.12 * gauss(a, 0.5), -0.98, t), cb = Math.sqrt(Math.max(0, 1 - uy * uy));
        const ux = Math.sin(a) * cb, uz = Math.cos(a) * cb, mouth = gauss(ux, 0.22) * gauss(uy + 0.36, 0.07);
        const th = 0.006 * (1 - mouth) * sstep(0, 0.2, t) * (1 - sstep(0.85, 1, t)) + 0.0012;
        headPoint(ux, uy, uz, _v); const dx = _v.x - HC[0], dy = _v.y - HC[1], dz = _v.z - HC[2], dl = Math.hypot(dx, dy, dz);
        _v.set(_v.x + dx / dl * th, _v.y + dy / dl * th, _v.z + dz / dl * th).applyMatrix4(M);
        const uv = cellUV('hair', j / AN, t);
        B.vert(_v.x, _v.y, _v.z, mouth > 0.5 ? col(look.tone) : hc, uv[0], uv[1], [[BI.head, 1]]);
      }
      for (let i = 0; i < RN; i++) for (let j = 0; j < AN; j++) { const a = hb + i * (AN + 1) + j, b2 = a + AN + 1; B.I.push(a, b2, a + 1, a + 1, b2, b2 + 1); }
    }
  }
  // 목 (피부)
  function buildNeck(B, look, lod) {
    tube(B, NECK, { dir: 1, seg: lod ? 8 : 16, step: lod ? 0.08 : 0.03, cell: 'skin', col: col(look.tone, 0.97),
      ao: (s, x, z) => 1 - 0.22 * sstep(1.55, 1.62, s) * sstep(-0.02, 0.04, z),
      W: (s) => chainW(s, [[0, 'chest'], [1.49, 'neck', 0.04], [1.6, 'head', 0.03]]) });
  }
  // 손(피부 또는 장갑): 손바닥 + 손가락 4 + 엄지
  // 장갑: kind 'tac'(전술 — 손등 보호대), 'full'(민무늬), 'fingerless'(손가락 끝이 나온 반장갑)
  function buildHands(B, look, lod) {
    const M = bindPose().M, gl = look.gloves && SKINS[look.gloves], skin = col(look.tone);
    const c = gl ? col(gl.color) : skin, cell = gl ? (gl.cell || 'glove') : 'skin', lo = lod > 0, half = gl && gl.kind === 'fingerless';
    // 반장갑의 손가락: 첫 마디 일부만 장갑, 나머지는 피부(피부 질감)
    const fc = half ? (q) => (q < 0.016 ? c : skin) : c, fcell = half ? 'skin' : cell;
    for (const [s, k] of SIDES) {
      const H = M['hand' + k], palmW = (q) => lo ? chainW(q, [[0, 'el' + k], [0, 'hand' + k, 0.015], [0.1, 'fin1' + k, 0.02]]) : chainW(q, [[0, 'el' + k], [0, 'hand' + k, 0.015]]);
      tube(B, [[-0.02, 0.018, 0.025, 0.025, 0, 0], [0.01, 0.0185, 0.033, 0.031, -s * 0.001, 0.002], [0.04, 0.017, 0.039, 0.037, -s * 0.002, 0.003], [0.07, 0.0152, 0.041, 0.039, -s * 0.001, 0.002], [lo ? 0.15 : 0.094, lo ? 0.011 : 0.0135, 0.04, 0.038, 0, 0]],
        { mat: H, dir: -1, seg: lo ? 8 : 12, step: lo ? 0.06 : 0.016, ex: 2.6, col: c, cell, cap1: lo ? 0.02 : 0.008, W: palmW });
      if (lo) { tube(B, [[-0.01, 0.01, 0.011, 0.011], [0.06, 0.008, 0.009, 0.009]], { mat: M['thumb1' + k], dir: -1, seg: 6, step: 0.07, col: half ? skin : c, cell: fcell, cap1: 0.008, W: one('thumb1' + k) }); continue; }
      const fing = (bone, bone2, dz, len, r, s0) => tube(B, [[s0, r * 1.05, r * 1.08, r * 1.08, 0, dz], [0.022, r, r * 1.02, r * 1.02, 0, dz], [0.044, r * 0.93, r * 0.95, r * 0.95, 0, dz], [len * 0.8, r * 0.85, r * 0.86, r * 0.86, -s * 0.0006, dz], [len, r * 0.75, r * 0.78, r * 0.78, -s * 0.001, dz]],
        { mat: M[bone], dir: -1, seg: 6, step: 0.016, col: fc, cell: fcell, cap1: r * 0.9, ao: (q) => 1 - 0.12 * sstep(0.01, -0.01, q), W: (q) => chainW(q, [[0, bone], [0.044, bone2, 0.008]]) });
      fing('idx1' + k, 'idx2' + k, 0, 0.082, 0.0091, -0.008);
      fing('fin1' + k, 'fin2' + k, 0.016, 0.088, 0.0094, -0.008);
      fing('fin1' + k, 'fin2' + k, -0.004, 0.083, 0.0089, -0.006);
      fing('fin1' + k, 'fin2' + k, -0.0225, 0.067, 0.0079, 0.0);
      tube(B, [[-0.016, 0.0125, 0.0135, 0.0135], [0.02, 0.0118, 0.0122, 0.0122], [0.04, 0.0105, 0.0108, 0.0108], [0.066, 0.0088, 0.0092, 0.0092]],
        { mat: M['thumb1' + k], dir: -1, seg: 8, step: 0.012, col: fc, cell: fcell, cap1: 0.008, W: (q) => chainW(q, [[0, 'thumb1' + k], [0.037, 'thumb2' + k, 0.008]]) });
      if (gl) {
        // 손목 조임 단 + (전술) 손등 보호대
        tube(B, [[-0.048, 0.024, 0.031, 0.031, 0, 0], [-0.008, 0.0225, 0.032, 0.031, 0, 0.001]], { mat: H, dir: -1, seg: 12, step: 0.04, ex: 2.4, col: col(gl.cuff !== undefined ? gl.cuff : gl.color, gl.cuff !== undefined ? 1 : 0.78), cell: 'glove', hem0: 0.003, W: palmW });
        if (gl.kind === 'tac') rbox(B, { mat: H, c: [s * 0.021, -0.082, 0.0], w: 0.01, h: 0.03, d: 0.064, ex: 3, col: col(gl.pad !== undefined ? gl.pad : 0x2a2a2a), cell: 'glove', W: one('hand' + k), seg: 8 });
      }
    }
  }
  // 팔 피부: from부터 손목까지 (반팔이면 소매 아래부터)
  function buildArmsSkin(B, look, lod, from) {
    const M = bindPose().M;
    for (const [s, k] of SIDES) {
      const prof = ARM.filter((r) => r[0] >= (from <= 0 ? 0 : from - 0.07)).map((r) => [r[0], r[1], r[2], r[3], s * (r[4] || 0), r[5] || 0]);
      tube(B, prof, { mat: M['sh' + k], dir: -1, seg: lod ? 8 : 13, step: lod ? 0.09 : 0.028, cell: 'skin', col: col(look.tone, 0.98), cap0: from <= 0 ? 0.055 : 0,
        W: (q) => chainW(q, [[0, 'sh' + k], [LEN.upper, 'el' + k, 0.035], [LEN.upper + LEN.fore, 'hand' + k, 0.02]]) });
    }
  }
  // ---------- 옷 생성기 ----------
  // 몸통 가중치: 골반→허리→가슴→목 + 어깨 위쪽은 쇄골·위팔, 엉덩이 아래쪽은 허벅지
  function torsoW(y, x) {
    const W = chainW(y, [[0, 'hips'], [1.05, 'spine', 0.06], [1.24, 'chest', 0.06], [1.515, 'neck', 0.025]]);
    const ax = Math.abs(x), k = x > 0 ? 'L' : 'R';
    const f = sstep(0.11, 0.185, ax) * sstep(1.33, 1.44, y);
    if (f > 0) { for (const w of W) w[1] *= 1 - 0.75 * f; W.push([BI['clav' + k], 0.5 * f], [BI['sh' + k], 0.25 * f]); }
    const g = sstep(0.975, 0.86, y) * sstep(0.02, 0.1, ax);
    if (g > 0) { for (const w of W) w[1] *= 1 - 0.45 * g; W.push([BI['hip' + k], 0.45 * g]); }
    return W;
  }
  const torsoAO = (y, x, z) => {
    const ax = Math.abs(x);
    return 1 - 0.2 * sstep(0.12, 0.175, ax) * gauss(y - 1.37, 0.05) * (1 - Math.abs(z) / 0.12) - 0.12 * gauss(y - 1.52, 0.02);
  };
  // 상의 공통 부품 ----------------------------------------------------------
  //  초대규모 1부: 몸통 · 소매 · 목 립 관은 B.spec 에 값(색 · 무늬 · 단면 · 소매 길이)을 적고 색인 범위를 B.cuts 에 — 가까운 사실 몸(04_body_real.js)이
  //   이 값으로 몸 겉면을 띄운 옷 껍질을 만들고 이 관들은 숨긴다 (깃 · 주머니 · 후드 · 끈 같은 덧붙임은 그대로)
  const cover = (B, f) => { const i0 = B.I.length; f(); B.cuts.push([i0, B.I.length]); };
  // 바지 속으로 넣어 입은 몸통(티셔츠·셔츠): 허리띠 위에서 살짝 부풀어 오름. colF(y, x, z) → 정점 색
  function tuckedTorso(B, it, lod, c, cell, colF) {
    const lo = lod > 0;
    const T = FR([[1.0, 0.148, 0.09, 0.094, 0, 0], [1.04, 0.15, 0.094, 0.096, 0, 0], [1.068, 0.166, 0.111, 0.11, 0, 0]]).concat(addR(TORSO, 0.007).filter((r) => r[0] >= 1.12 && r[0] <= 1.52));
    B.spec.torso = { kind: 'tucked', c, cell, colF: colF || null, prof: T, d: 0 };
    cover(B, () => tube(B, T, { dir: 1, seg: lo ? 12 : 22, step: lo ? 0.07 : 0.02, ex: 2.15, col: colF || c, cell, ao: torsoAO, W: (y, x) => torsoW(y, x) }));
  }
  // 밖으로 내어 입은 몸통(후드·재킷): 허리띠를 덮고 골반까지. d: 품(여유)
  function looseTorso(B, it, lod, c, cell, colF, d = 0) {
    const lo = lod > 0;
    const T = FR([[0.905, 0.183 + d, 0.124 + d, 0.134 + d, 0, 0], [0.95, 0.189 + d, 0.13 + d, 0.137 + d, 0, 0], [1.0, 0.192 + d, 0.134 + d, 0.137 + d, 0, 0],
      [1.06, 0.186 + d, 0.132 + d, 0.13 + d, 0, 0], [1.13, 0.178 + d, 0.13 + d, 0.121 + d, 0, 0]]).concat(addR(TORSO, 0.018 + d).filter((r) => r[0] >= 1.2 && r[0] <= 1.52));
    const hc = it.hem !== undefined ? col(it.hem) : col(it.color, 0.82), hcell = it.hemCell || 'knit';
    B.spec.torso = { kind: 'loose', c, cell, colF: colF || null, prof: T, d, hem: hc, hemCell: hcell };
    cover(B, () => {
      tube(B, T, { dir: 1, seg: lo ? 12 : 24, step: lo ? 0.08 : 0.022, ex: 2.12, col: colF || c, cell, ao: torsoAO, W: (y, x) => torsoW(y, x), u0: it.robe ? -Math.PI / 2 : 0 });
      // 아래단(립·밴드): 조금 조이고 어둡게
      if (!lo) tube(B, FR([[0.9, 0.181 + d, 0.122 + d, 0.132 + d, 0, 0], [0.935, 0.186 + d, 0.127 + d, 0.135 + d, 0, 0]]),
        { dir: 1, seg: 24, step: 0.04, ex: 2.12, col: hc, cell: hcell, hem0: 0.006, W: (y, x) => torsoW(y, x) });
    });
  }
  // 둥근 목 립(티셔츠·후드 공통)
  function neckRib(B, c, r = 0) {
    B.spec.rib = { c, r };
    cover(B, () => tube(B, FR([[1.5, 0.084 + r, 0.072 + r, 0.076 + r, 0, -0.014], [1.525, 0.072 + r, 0.064 + r, 0.068 + r, 0, -0.013], [1.545, 0.064 + r * 0.6, 0.06 + r * 0.6, 0.062 + r * 0.6, 0, -0.012]]),
      { dir: 1, seg: 18, step: 0.012, col: c, cell: 'knit', hem1: 0.008, W: (y, x) => torsoW(y, x) }));
  }
  const sleeveW = (k) => (q) => chainW(q, [[0, 'sh' + k], [LEN.upper, 'el' + k, 0.035], [LEN.upper + LEN.fore, 'hand' + k, 0.02]]);
  // 반팔 소매: 어깨는 관절 중심의 반구(돌려도 모양이 그대로) → 아래로 소매
  function shortSleeves(B, it, lod, c, cell, colF) {
    const M = bindPose().M, lo = lod > 0;
    B.spec.sleeve = { kind: 'short', end: it.sleeve || 0.17, loose: 0.006, c, cell, colF: colF || null };
    const i0 = B.I.length;
    for (const [s, k] of SIDES) {
      const prof = FA([[0.0, 0.058, 0.062, 0.06, 0, 0], [0.05, 0.058, 0.062, 0.06, s * 0.002, 0], [0.11, 0.056, 0.06, 0.058, s * 0.002, 0.001], [it.sleeve || 0.17, 0.055, 0.059, 0.056, s * 0.002, 0.002]]);
      tube(B, prof, { mat: M['sh' + k], dir: -1, seg: lo ? 9 : 16, step: lo ? 0.12 : 0.025, col: colF ? (q, x, z) => colF(q, x, z, s) : c, cell, hem1: lo ? 0 : 0.01, cap0: 0.046,
        ao: (q) => 1 - 0.1 * sstep(0.12, 0.17, q), W: one('sh' + k) });
    }
    B.cuts.push([i0, B.I.length]);
  }
  // 긴소매: 어깨 반구 → 손목. loose: 팔보다 굵은 정도, 끝동(cuff) 색·질감
  function longSleeves(B, it, lod, c, cell, o = {}) {
    const M = bindPose().M, lo = lod > 0, L = o.loose || 0.012;
    B.spec.sleeve = { kind: 'long', end: 0.53, loose: L, c, cell, colF: o.colF || null, cuff: o.cuff || null, cuffCell: o.cuffCell || 'knit' };
    const i0 = B.I.length;
    for (const [s, k] of SIDES) {
      const prof = FA([[0.0, 0.058 + L * 0.4, 0.062 + L * 0.4, 0.06 + L * 0.4, 0, 0], [0.06, 0.056 + L * 0.6, 0.06 + L * 0.6, 0.058 + L * 0.6, s * 0.002, 0]])
        .concat(ARM.filter((r) => r[0] >= 0.13 && r[0] <= 0.47).map((r) => [r[0], r[1] + L, r[2] + L, r[3] + L, s * (r[4] || 0), r[5] || 0]));
      prof.push(...FA([[0.505, 0.026 + L, 0.033 + L, 0.031 + L, 0, 0], [0.53, 0.024 + L, 0.031 + L, 0.029 + L, 0, 0]]));
      tube(B, prof, { mat: M['sh' + k], dir: -1, seg: lo ? 9 : 16, step: lo ? 0.1 : 0.026, col: o.colF ? (q, x, z) => o.colF(q, x, z, s) : c, cell, cap0: 0.046, hem1: lo || o.cuff ? 0 : 0.01,
        ao: (q) => 1 - 0.1 * gauss(q - LEN.upper, 0.03), W: sleeveW(k) });
      // 끝동(소매 단): 조금 굵고 다른 색
      if (!lo && o.cuff) tube(B, FA([[0.49, 0.03 + L, 0.037 + L, 0.035 + L, 0, 0], [0.54, 0.028 + L, 0.035 + L, 0.033 + L, 0, 0]]),
        { mat: M['sh' + k], dir: -1, seg: 14, step: 0.05, col: o.cuff, cell: o.cuffCell || 'knit', hem0: 0.004, hem1: 0.006, W: sleeveW(k) });
    }
    B.cuts.push([i0, B.I.length]);
  }
  // 앞판 지퍼·단추 줄, 주머니 같은 '그린' 디테일: 몸통 정점 색 함수
  const frontLine = (c, lineC, w = 0.006) => (y, x, z) => (z > 0 && Math.abs(x) < w && y > 0.92 ? lineC : c);
  // ---------- 초대규모 1부: 고급 상의 장식 (입체 부품) ----------
  //  예전 고급 옷은 무늬(색 · 질감)만 달랐음 → 스킨의 deco 목록대로 몸통 · 소매에 진짜 부품을 붙인다 (가까이 · lod 0 만)
  //  부품은 겉면 S 위에 놓는다 — 사실 몸(04_body_real.js)이면 그 옷 껍질에 광선을 쏴 찾은 자리 · 법선 · 무게(옷과 똑같이 움직임),
  //  예전 몸이면 예전 옷 단면(B.spec.torso.prof · 소매 ARM + 품). 예전 몸에 붙인 장식은 B.cuts 에 넣어 사실 몸이 켜지면 숨김 (사실 몸 옷에 따로 붙음)
  //  겉면 점 p = [x, y, z, nx, ny, nz, W(뼈 무게)] · 소매 점은 어깨 뼈 로컬 (그릴 때 M.sh 를 곱함)
  //  빛나는 부품은 lamp 셀의 색 줄(uvc) · 쇠붙이는 metal 셀(정점 색으로 금 · 은 · 검은 쇠)
  const _dm = new THREE.Matrix4(), _dr = new THREE.Matrix4(), _dX = new THREE.Vector3(), _dY = new THREE.Vector3(), _dZ = new THREE.Vector3();
  const WHITE = [1, 1, 1], R5 = [0, 0, 0, 0, 0], armK = (s) => (s > 0 ? 'L' : 'R');
  // 예전 몸 겉면 (예전 옷 단면) — 사실 몸 겉면이 못 찾은 자리도 이 값
  function decoSurf(spec) {
    const prof = spec.torso.prof, L = spec.sleeve ? spec.sleeve.loose : 0.012, ex = 2.12;
    const t = (th, y, d = 0) => {
      profAt(prof, y, R5); const c = Math.cos(th), sn = Math.sin(th), a = R5[0] + d, b = (sn >= 0 ? R5[1] : R5[2]) + d, cx = R5[3], cz = R5[4];
      const x = cx + a * spow(c, 2 / ex), z = cz + b * spow(sn, 2 / ex), nx = (x - cx) / (a * a), nz = (z - cz) / (b * b), l = Math.hypot(nx, nz) || 1;
      return [x, y, z, nx / l, 0, nz / l, torsoW(y, x)];
    };
    return {
      real: false, prof, L, t,
      c: (y) => { profAt(prof, y, R5); return [R5[3], R5[4]]; },
      ac: (q) => { profAt(ARM, q, R5); return [R5[3] || 0, R5[4] || 0]; },
      x: (x, y, d = 0, sd = 1) => { profAt(prof, y, R5); const u = clamp((x - R5[3]) / (R5[0] + d), -0.995, 0.995); return t(sd * Math.acos(spow(u, ex / 2)), y, d); },
      top: (x, z, d = 0) => { let y = 1.36; for (let q = 1.36; q <= 1.6; q += 0.004) { profAt(prof, q, R5); if (R5[0] >= Math.abs(x)) y = q; } return [x, y + d, z, 0, 1, 0, torsoW(y, x)]; },
      arm: (s, q, a, d = 0) => { profAt(ARM, q, R5); const c = Math.cos(a), sn = Math.sin(a), b = (sn >= 0 ? R5[1] : R5[2]) + L + d; return [s * (R5[3] || 0) + s * c * (R5[0] + L + d), -q, (R5[4] || 0) + sn * b, s * c, 0, sn, sleeveW(armK(s))(q)]; },
    };
  }
  const lift = (p, d) => [p[0] + p[3] * d, p[1] + p[4] * d, p[2] + p[5] * d, p[3], p[4], p[5], p[6]];
  // 겉면 점에 세운 부품 좌표계: 로컬 z = 바깥(법선) · y = 위(소매는 어깨 쪽) · roll: 로컬 z 둘레 · base: 뼈 바인드 행렬(소매)
  function facing(p, roll = 0, base = null) {
    _dZ.set(p[3], p[4], p[5]).normalize(); _dY.set(0, 1, 0); if (Math.abs(_dZ.y) > 0.9) _dY.set(0, 0, 1);
    _dX.crossVectors(_dY, _dZ).normalize(); _dY.crossVectors(_dZ, _dX);
    _dm.makeBasis(_dX, _dY, _dZ).setPosition(p[0], p[1], p[2]); if (roll) _dm.multiply(_dr.makeRotationZ(roll));
    return base ? new THREE.Matrix4().multiplyMatrices(base, _dm) : _dm.clone();
  }
  // 가는 관 (점 목록을 따라 — 선 장식 · 전선 · 끈 · 뿔): pts [[x, y, z, W, 굵기 배율?]] · r 반지름 · 양끝 막음
  function rod(B, pts, r, o) {
    const seg = o.seg || 6, base = B.n, t = new THREE.Vector3(), nA = new THREE.Vector3(), nB = new THREE.Vector3(), p = new THREE.Vector3(), n = pts.length;
    const rings = [[0, 0]]; for (let i = 0; i < n; i++) rings.push([i, 1]); rings.push([n - 1, 0]);
    let k = 0;
    for (const [i, f] of rings) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      if (k === 0) { nA.set(0, 1, 0); if (Math.abs(t.y) > 0.8) nA.set(0, 0, 1); }
      nA.addScaledVector(t, -nA.dot(t)).normalize(); nB.crossVectors(nA, t);
      const rr = r * f * (pts[i][4] === undefined ? 1 : pts[i][4]);
      for (let j = 0; j <= seg; j++) {
        const th = j / seg * TAU, c = Math.cos(th), sn = Math.sin(th);
        p.set(pts[i][0] + (nA.x * c + nB.x * sn) * rr, pts[i][1] + (nA.y * c + nB.y * sn) * rr, pts[i][2] + (nA.z * c + nB.z * sn) * rr);
        if (o.mat) p.applyMatrix4(o.mat);
        const uv = o.uvc ? cellUV(o.cell, o.uvc[0], o.uvc[1]) : cellUV(o.cell, j / seg, i / Math.max(1, n - 1));
        B.vert(p.x, p.y, p.z, typeof o.col === 'function' ? o.col(i) : o.col, uv[0], uv[1], pts[i][3].slice());
      }
      k++;
    }
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < seg; j++) { const a = base + i * (seg + 1) + j, b = a + seg + 1; B.I.push(a, b, a + 1, b, b + 1, a + 1); }
    for (let i = 0; i < rings.length; i++) B.seam.push([base + i * (seg + 1), base + i * (seg + 1) + seg]);
  }
  // 겉면 점들을 관 점으로 (d 만큼 띄움)
  const onLine = (ps, d, f) => ps.map((p, i) => { const q = lift(p, d); return [q[0], q[1], q[2], q[6], f ? f(i / Math.max(1, ps.length - 1)) : 1]; });
  // 겉면을 따라 덮는 두께 있는 판 (주머니 · 띠 · 패딩 · 털 · 판갑): G[v][u] 겉면 점 격자 · o.t(u, v) 두께 · o.col(u, v, 옆면) · o.wrap 한 바퀴(끝 열 = 첫 열 자리)
  //  윗면은 겉면에서 두께만큼 띄운 격자 · 가장자리는 겉면까지 내린 옆면(따로 정점 · 양면) · 감김은 겉면 법선과 맞춤
  function sheet(B, G, o) {
    const nv = G.length, nu = G[0].length, base = B.n, mat = o.mat, lf = o.lift === undefined ? 0.0008 : o.lift, p = new THREE.Vector3();
    const put = (q, h, u, v, side) => { p.set(q[0] + q[3] * h, q[1] + q[4] * h, q[2] + q[5] * h); if (mat) p.applyMatrix4(mat); const w = o.uvf ? o.uvf(u, v) : null, uv = o.uvc ? cellUV(o.cell, o.uvc[0], o.uvc[1]) : w ? cellUV(o.cell, w[0], w[1]) : cellUV(o.cell, u, v); return B.vert(p.x, p.y, p.z, o.col(u, v, side), uv[0], uv[1], q[6].slice()); };
    const H = (i, j) => lf + o.t(j / (nu - 1), i / (nv - 1));
    for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) put(G[i][j], H(i, j), j / (nu - 1), i / (nv - 1), false);
    // 감김: 가운데 칸의 면 법선이 겉면 법선과 같은 쪽이면 (a, a+1, a+nu)
    const ci = Math.max(0, (nv >> 1) - 1), cj = Math.max(0, (nu >> 1) - 1), A = G[ci][cj], Bq = G[ci][cj + 1], C = G[ci + 1][cj];
    const e1 = [Bq[0] - A[0], Bq[1] - A[1], Bq[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const fl = (e1[1] * e2[2] - e1[2] * e2[1]) * A[3] + (e1[2] * e2[0] - e1[0] * e2[2]) * A[4] + (e1[0] * e2[1] - e1[1] * e2[0]) * A[5] < 0;
    for (let i = 0; i < nv - 1; i++) for (let j = 0; j < nu - 1; j++) {
      const a = base + i * nu + j, b = a + 1, c = a + nu, d = c + 1;
      if (fl) B.I.push(a, c, b, b, c, d); else B.I.push(a, b, c, b, d, c);
    }
    if (o.wrap) for (let i = 0; i < nv; i++) B.seam.push([base + i * nu, base + i * nu + nu - 1]);
    // 옆면 (가장자리 → 겉면)
    const ring = [];
    if (o.wrap) { ring.push(Array.from({ length: nu }, (_, j) => [0, j]), Array.from({ length: nu }, (_, j) => [nv - 1, j])); }
    else {
      const L = []; for (let j = 0; j < nu; j++) L.push([0, j]); for (let i = 1; i < nv; i++) L.push([i, nu - 1]); for (let j = nu - 2; j >= 0; j--) L.push([nv - 1, j]); for (let i = nv - 2; i >= 0; i--) L.push([i, 0]);
      ring.push(L);
    }
    for (const L of ring) {
      const b0 = B.n;
      for (const [i, j] of L) { put(G[i][j], H(i, j), j / (nu - 1), i / (nv - 1), true); put(G[i][j], lf * 0.4, j / (nu - 1), i / (nv - 1), true); }
      for (let k = 0; k < L.length - 1; k++) { const a = b0 + k * 2, b = a + 1, c = a + 2, d = a + 3; B.I.push(a, b, c, c, b, d, a, c, b, c, d, b); }
    }
  }
  const soft = (u, v, e = 0.18, lo = 0.35) => lo + (1 - lo) * Math.sqrt(clamp(Math.min(u, 1 - u, v, 1 - v) / e, 0, 1));
  const grid = (nv, nu, f) => { const G = []; for (let i = 0; i < nv; i++) { const r = []; for (let j = 0; j < nu; j++) r.push(f(j / (nu - 1), i / (nv - 1))); G.push(r); } return G; };
  // 몸통 한 바퀴 띠: y0~y1 · t(v) 두께 · 등 가운데에서 시작
  function torsoBand(B, S, y0, y1, t, col, cell, nv = 5, nu = 33) {
    sheet(B, grid(nv, nu, (u, v) => S.t(-Math.PI / 2 + u * TAU, lerp(y0, y1, v))), { wrap: true, t: (u, v) => t(v), col: (u, v, sd) => (sd ? col.map((c) => c * 0.7) : col), cell });
  }
  // 소매 한 바퀴 띠: q0~q1
  function armBand(B, S, s, q0, q1, t, col, cell, nv = 4, nu = 17) {
    sheet(B, grid(nv, nu, (u, v) => S.arm(s, lerp(q0, q1, v), -Math.PI / 2 + u * TAU)), { mat: bindPose().M['sh' + armK(s)], wrap: true, t: (u, v) => t(v), col: (u, v, sd) => (sd ? col.map((c) => c * 0.7) : col), cell });
  }
  const lampC = (k) => ({ col: WHITE, cell: 'lamp', uvc: lampUV(k) });
  const GOLD = 0xffd97a;
  const DECO = {
    // 팔꿈치 보호대: 둥근 고무 판 + 팔을 두르는 위아래 띠
    elbow(B, it, o) {
      const S = o.S, dk = col(it.trim !== undefined ? it.trim : 0x1e2022, 0.85), M = bindPose().M;
      for (const [s, k] of SIDES) {
        const q = LEN.upper + 0.012;
        sheet(B, grid(7, 9, (u, v) => S.arm(s, lerp(q + 0.05, q - 0.045, v), -Math.PI / 2 + (u - 0.5) * 1.5)), { mat: M['sh' + k], t: (u, v) => 0.008 * soft(u, v, 0.3, 0.25), col: (u, v, sd) => (sd ? dk.map((c) => c * 0.7) : dk), cell: 'leather' });
        for (const dq of [-0.055, 0.058]) armBand(B, S, s, q + dq - 0.007, q + dq + 0.007, () => 0.003, col(0x1a1a1a), 'canvas', 3);
      }
    },
    // 이름 띠(오른가슴) · 부대 표지(왼가슴 벨크로 판)
    nametape(B, it, o) {
      if (o.arms) return;
      const S = o.S, dk = col(it.trim !== undefined ? it.trim : 0x1e2022);
      let p = S.x(-0.082, 1.398), W = () => p[6].slice(), m = facing(p);
      rbox(B, { mat: m, c: [0, 0, 0.0025], w: 0.095, h: 0.024, d: 0.005, ex: 4, col: dk, cell: 'canvas', W, seg: 8 });
      for (let i = 0; i < 5; i++) rbox(B, { mat: m, c: [-0.03 + i * 0.015, 0, 0.005], w: 0.009, h: 0.008, d: 0.002, ex: 3, col: col(0xc8c4b4), cell: 'canvas', W, seg: 6 });
      p = S.x(0.082, 1.405); const W2 = () => p[6].slice(), m2 = facing(p);
      rbox(B, { mat: m2, c: [0, 0, 0.0025], w: 0.072, h: 0.044, d: 0.005, ex: 4, col: col(it.cell ? 0x4a4c3a : it.color, 1.25), cell: 'canvas', W: W2, seg: 8 });
      for (let i = 0; i < 3; i++) rbox(B, { mat: m2, c: [0, -0.012 + i * 0.012, 0.005], w: 0.056, h: 0.005, d: 0.002, ex: 3, col: dk, cell: 'canvas', W: W2, seg: 6 });
    },
    // 왼팔 위 펜 주머니: 주머니 + 펜 두 자루(검정 · 남색 몸통 · 쇠 클립)
    penloops(B, it, o) {
      const p = o.S.arm(1, 0.15, 0.75), mat = facing(p, 0, bindPose().M.shL), W = () => p[6].slice(), dk = col(it.trim !== undefined ? it.trim : 0x1e2022);
      rbox(B, { mat, c: [0, 0, 0.004], w: 0.048, h: 0.068, d: 0.012, ex: 4, col: dk, cell: 'canvas', W, seg: 8 });
      for (const [x, cc] of [[-0.011, 0x15161a], [0.011, 0x2b3f6a]]) {
        rbox(B, { mat, c: [x, 0.04, 0.008], w: 0.008, h: 0.03, d: 0.008, ex: 2, col: col(cc), cell: 'gloss', W, seg: 8 });
        rbox(B, { mat, c: [x, 0.034, 0.0135], w: 0.003, h: 0.026, d: 0.002, ex: 3, col: col(0xc8ccd2), cell: 'metal', W, seg: 6 });
      }
    },
    // 가슴 지퍼 주머니: 비스듬한 지퍼 입술(가슴 곡면을 따르는 띠) + 위 끝 지퍼 손잡이
    chestPocket(B, it, o) {
      if (o.arms) return;
      const dk = col(it.collar !== undefined ? it.collar : it.color, 0.55), dx = Math.sin(0.42), dy = Math.cos(0.42), at = (u, v) => o.S.x(0.09 + dx * (v - 0.5) * 0.12 + dy * (u - 0.5) * 0.013, 1.33 + dy * (v - 0.5) * 0.12 - dx * (u - 0.5) * 0.013);
      sheet(B, grid(9, 3, at), { t: () => 0.0035, col: (u, v, sd) => (sd ? dk.map((c) => c * 0.7) : dk), cell: 'canvas' });
      const p = at(0.5, 0.96), mat = facing(p, -0.42), W = () => p[6].slice();
      rbox(B, { mat, c: [0, 0, 0.005], w: 0.01, h: 0.014, d: 0.005, ex: 3, col: col(0x9aa0a8), cell: 'metal', W, seg: 6 });
      rbox(B, { mat, c: [0.002, -0.016, 0.0075], w: 0.008, h: 0.024, d: 0.002, ex: 3, col: col(0x9aa0a8), cell: 'metal', W, seg: 6 });
    },
    // 아랫단 조임끈: 옆구리 앞 단에서 나온 끈 + 멈치
    hemCord(B, it, o) {
      if (o.arms) return;
      for (const s of [1, -1]) {
        const p = lift(o.S.x(s * 0.14, 0.93), 0.004), w = p[6], c = col(it.cord !== undefined ? it.cord : 0x2a2b2e);
        rod(B, [[p[0], p[1] + 0.006, p[2], w], [p[0] + p[3] * 0.003, p[1] - 0.02, p[2] + p[5] * 0.003, w], [p[0] + p[3] * 0.004 + s * 0.004, p[1] - 0.045, p[2] + p[5] * 0.004, w]], 0.0022, { col: c, cell: 'matte', seg: 5 });
        ellipsoid(B, { c: [p[0] + p[3] * 0.005 + s * 0.0045, p[1] - 0.052, p[2] + p[5] * 0.005], r: [0.0055, 0.009, 0.0055], ws: 8, hs: 6, col: col(0x1a1a1c), cell: 'gloss', W: w });
      }
    },
    // 지퍼 손잡이 (목 아래 앞)
    zipPull(B, it, o) {
      if (o.arms) return;
      const p = o.S.x(0, 1.448), mat = facing(p), W = () => p[6].slice(), zc = it.zip !== undefined ? it.zip : 0x2b2c2e;
      const L = it.glow ? lampC(it.glow) : { col: col(zc, 1.1), cell: 'metal' };
      rbox(B, { mat, c: [0, 0, 0.003], w: 0.012, h: 0.016, d: 0.006, ex: 3, col: col(zc), cell: 'metal', W, seg: 6 });
      rbox(B, Object.assign({ mat, c: [0, -0.02, 0.006], w: 0.009, h: 0.028, d: 0.0025, ex: 3, W, seg: 6 }, L));
    },
    // 견장: 어깨 윗면을 따라 누운 판 + 바깥 끝 금줄 + 안쪽 금단추
    epaulette(B, it, o) {
      if (o.arms) return;
      const S = o.S, bc = col(it.collar !== undefined ? it.collar : 0x161616), gold = col(GOLD), zc = S.c(1.47)[1] - 0.004, shx = Math.abs(bindPose().M.shL.elements[12]);
      for (const s of [1, -1]) {
        const x0 = s * 0.105, x1 = s * (shx + 0.012);
        sheet(B, grid(6, 9, (u, v) => S.top(lerp(x0, x1, u), zc + (v - 0.5) * 0.06)), { t: (u, v) => 0.006 * soft(u, v, 0.2, 0.5), col: (u, v, sd) => (sd ? bc.map((c) => c * 0.7) : bc), cell: 'leather' });
        rod(B, onLine(Array.from({ length: 7 }, (_, i) => S.top(x1 - s * 0.008, zc + (i / 6 - 0.5) * 0.056)), 0.0095), 0.003, { col: gold, cell: 'metal', seg: 6 });
        const b = lift(S.top(x0 + s * 0.016, zc), 0.0085);
        ellipsoid(B, { c: [b[0], b[1], b[2]], r: [0.0075, 0.004, 0.0075], ws: 10, hs: 6, col: gold, cell: 'metal', W: b[6] });
      }
    },
    // 가슴 휘장 (금 테 + 검은 바탕 + 금 별)
    badge(B, it, o) {
      if (o.arms) return;
      const p = o.S.x(0.088, 1.37), mat = facing(p), W = p[6], gold = col(GOLD);
      ellipsoid(B, { mat, c: [0, 0, 0.002], r: [0.026, 0.031, 0.005], ws: 16, hs: 8, col: gold, cell: 'metal', W });
      ellipsoid(B, { mat, c: [0, 0, 0.0045], r: [0.019, 0.024, 0.004], ws: 14, hs: 6, col: col(0x141414), cell: 'gloss', W });
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; ellipsoid(B, { mat, c: [Math.sin(a) * 0.006, Math.cos(a) * 0.006, 0.0075], r: [0.0028, 0.0085, 0.0022], rz: -a, ws: 6, hs: 4, col: gold, cell: 'metal', W }); }
    },
    // 캥거루 주머니: 배를 따르는 판 (위는 좁아짐 · 테두리 박음질 어둡게) — 끈 달린 후드는 사실 몸에서 끈도 겉면을 따라 새로 그림
    kangaroo(B, it, o) {
      if (o.arms) return;
      const c = col(it.color, 0.93), e = col(it.color2 !== undefined ? it.color2 : it.color, it.color2 !== undefined ? 1 : 0.62), cell = it.cell || 'knit';
      sheet(B, grid(8, 13, (u, v) => { const h = v < 0.28 ? 0.106 : lerp(0.106, 0.072, (v - 0.28) / 0.72); return o.S.x(lerp(-h, h, u), lerp(0.95, 1.12, v)); }),
        { t: (u, v) => 0.005 * soft(u, v, 0.1, 0.5), col: (u, v, sd) => (sd || u < 0.04 || u > 0.96 || v > 0.94 ? e : c), cell });
    },
    // 후드 끈 (사실 몸 — 예전 끈은 옷 껍질 속에 묻힘) + 끝 쇠 마개 / 털방울
    cords(B, it, o, end) {
      if (o.arms) return;
      for (const s of [1, -1]) {
        let tip;
        if (o.S.real) {
          const ps = []; for (let y = 1.47; y >= 1.35; y -= 0.015) ps.push(o.S.x(s * 0.036 + s * (1.47 - y) * 0.06, y));
          rod(B, onLine(ps, 0.004), 0.0032, { col: col(it.cord !== undefined ? it.cord : 0xe8e6e0), cell: 'matte', seg: 6 });
          tip = lift(ps[ps.length - 1], 0.004); tip[1] -= 0.008;
        } else { const p = TP(s * 0.036, 1.356, 0.138); tip = [p[0], p[1], p[2], 0, 0, 1, torsoW(1.36, s * 0.036)]; }
        end(tip, s);
      }
    },
    aglets(B, it, o) { DECO.cords(B, it, o, (p) => ellipsoid(B, { c: [p[0], p[1], p[2]], r: [0.0042, 0.012, 0.0042], ws: 8, hs: 6, col: col(0xc8ccd2), cell: 'metal', W: p[6] })); },
    pompom(B, it, o) { DECO.cords(B, it, o, (p) => ellipsoid(B, { c: [p[0] + p[3] * 0.008, p[1] - 0.006, p[2] + p[5] * 0.008], r: [0.014, 0.014, 0.014], ws: 10, hs: 8, col: col(it.cord !== undefined ? it.cord : 0xc8202e), cell: 'fleece', W: p[6] })); },
    // 주머니 위 직물 상표
    label(B, it, o) {
      if (o.arms) return;
      const p = o.S.x(0.064, 1.075), mat = facing(p, 0.12), W = () => p[6].slice();
      rbox(B, { mat, c: [0, 0, 0.0062], w: 0.034, h: 0.02, d: 0.003, ex: 4, col: col(0x141414), cell: 'canvas', W, seg: 6 });
      rbox(B, { mat, c: [0, 0, 0.008], w: 0.024, h: 0.005, d: 0.0015, ex: 3, col: col(0xf2f0ea), cell: 'canvas', W, seg: 6 });
    },
    // 소매 줄 (위팔 두 줄)
    sleeveBands(B, it, o) { const c = col(it.color2 !== undefined ? it.color2 : 0x222222); for (const [s] of SIDES) for (const q of [0.1, 0.132]) armBand(B, o.S, s, q - 0.008, q + 0.008, () => 0.0025, c, 'knit', 3); },
    // 루돌프 후드: 등에 접힌 후드 위로 펠트 뿔 두 개(가지 둘) + 처진 귀
    antlers(B, it, o) {
      if (o.arms) return;
      const fc = col(0xc9a46a), ec = col(it.color, 1.1);
      for (const s of [1, -1]) {
        const w = torsoW(1.5, s * 0.08), P = (x, y, z, f) => { const p = TP(s * x, y, z); return [p[0], p[1], p[2], w, f]; };
        rod(B, [P(0.07, 1.528, -0.112, 1.15), P(0.1, 1.55, -0.118, 1.05), P(0.128, 1.58, -0.122, 0.95), P(0.15, 1.612, -0.122, 0.85), P(0.162, 1.645, -0.118, 0.6)], 0.008, { col: fc, cell: 'fleece', seg: 8 });
        rod(B, [P(0.118, 1.568, -0.12, 0.85), P(0.108, 1.598, -0.118, 0.7), P(0.104, 1.622, -0.114, 0.45)], 0.007, { col: fc, cell: 'fleece', seg: 7 });
        rod(B, [P(0.146, 1.605, -0.122, 0.8), P(0.172, 1.618, -0.12, 0.6), P(0.19, 1.62, -0.116, 0.4)], 0.007, { col: fc, cell: 'fleece', seg: 7 });
        ellipsoid(B, { c: TP(s * 0.112, 1.522, -0.104), r: [0.03, 0.013, 0.011], rz: s * 0.55, ry: s * 0.3, ws: 10, hs: 6, col: ec, cell: it.cell || 'knit', W: w });
      }
    },
    // 빛나는 선: 앞 지퍼 양옆 · 어깨에서 가슴 가운데로 내려오는 V · 소매 바깥 옆
    zipGlow(B, it, o) { if (o.arms) return; for (const s of [1, -1]) { const ps = []; for (let y = 0.93; y <= 1.446; y += 0.03) ps.push(o.S.x(s * 0.017, y)); rod(B, onLine(ps, 0.0025), 0.0026, Object.assign({ seg: 5 }, lampC(it.glow || 'cyan'))); } },
    yokeGlow(B, it, o) { if (o.arms) return; for (const s of [1, -1]) { const ps = []; for (let t = 0; t <= 1.0001; t += 0.1) ps.push(o.S.x(s * lerp(0.165, 0.024, t), lerp(1.452, 1.3, t))); rod(B, onLine(ps, 0.0025), 0.0026, Object.assign({ seg: 5 }, lampC(it.glow || 'cyan'))); } },
    sleeveGlow(B, it, o) { const M = bindPose().M; for (const [s, k] of SIDES) { const ps = []; for (let q = 0.03; q <= 0.5; q += 0.025) ps.push(o.S.arm(s, q, 0.15)); rod(B, onLine(ps, 0.0025), 0.0026, Object.assign({ mat: M['sh' + k], seg: 5 }, lampC(it.glow || 'cyan'))); } },
    // 빛나는 고리: 세운 깃 위 테두리 (깃은 예전 부품 그대로)
    collarGlow(B, it, o) {
      if (o.arms || o.S.real) return;   // 사실 몸: 새 깃(collarGeo)의 위 테두리가 빛남
      const R = FR([[1.583, 0.078, 0.068, 0.074, 0, -0.016]])[0], pts = [];
      for (let i = 0; i <= 24; i++) { const th = i / 24 * TAU, c = Math.cos(th), sn = Math.sin(th); pts.push([R[4] + (R[1] + 0.002) * c, R[0] + 0.002, R[5] + ((sn >= 0 ? R[2] : R[3]) + 0.002) * sn, torsoW(1.58, R[1] * c)]); }
      rod(B, pts, 0.0028, Object.assign({ seg: 5 }, lampC(it.glow || 'cyan')));
    },
    // 가슴 빛 장치: 검은 테 + 빛나는 원판
    core(B, it, o) {
      if (o.arms) return;
      const p = o.S.x(0.085, 1.36), mat = facing(p), W = p[6];
      ellipsoid(B, { mat, c: [0, 0, 0.002], r: [0.023, 0.023, 0.007], ws: 16, hs: 6, col: col(0x1a1d22), cell: 'metal', W });
      ellipsoid(B, Object.assign({ mat, c: [0, 0, 0.006], r: [0.014, 0.014, 0.005], ws: 14, hs: 5, W }, lampC(it.glow || 'cyan')));
    },
    // 강화 판: 어깨 덮개 두 겹 · 가슴 판 둘 · 아래팔 판 — 판 가장자리 · 이음새가 빛남
    plates(B, it, o) {
      const S = o.S, M = bindPose().M, mc = col(0x3a3f46), mc2 = col(0x2c3036), gl = lampC(it.glow || 'orange'), dk = (c) => (u, v, sd) => (sd ? c.map((x) => x * 0.6) : c);
      for (const [s, k] of SIDES) {
        const mat = M['sh' + k];
        if (!o.arms) {
          sheet(B, grid(6, 13, (u, v) => S.arm(s, lerp(0.075, -0.015, v), (u - 0.5) * 3.4)), { mat, t: (u, v) => 0.005 + 0.005 * soft(u, v, 0.25, 0), col: dk(mc), cell: 'metal' });
          sheet(B, grid(5, 13, (u, v) => S.arm(s, lerp(0.125, 0.065, v), (u - 0.5) * 3.0)), { mat, t: (u, v) => 0.004 + 0.004 * soft(u, v, 0.25, 0), col: dk(mc2), cell: 'metal' });
          rod(B, onLine(Array.from({ length: 13 }, (_, i) => S.arm(s, 0.127, (i / 12 - 0.5) * 3.0)), 0.0075), 0.0024, Object.assign({ mat, seg: 5 }, gl));
        }
        sheet(B, grid(6, 7, (u, v) => S.arm(s, lerp(0.49, 0.36, v), -0.35 + (u - 0.5) * 1.5)), { mat, t: (u, v) => 0.006 + 0.004 * soft(u, v, 0.25, 0), col: dk(mc), cell: 'metal' });
        rod(B, onLine(Array.from({ length: 6 }, (_, i) => S.arm(s, lerp(0.475, 0.375, i / 5), -0.35)), 0.0105), 0.0022, Object.assign({ mat, seg: 5 }, gl));
      }
      if (o.arms) return;
      for (const s of [1, -1]) sheet(B, grid(7, 8, (u, v) => S.x(s * lerp(0.024, 0.135, u), lerp(1.285, 1.415, v))), { t: (u, v) => 0.003 + 0.004 * soft(u, v, 0.22, 0), col: dk(mc), cell: 'metal' });
      rod(B, onLine(Array.from({ length: 7 }, (_, i) => S.x(0, lerp(1.27, 1.43, i / 6))), 0.004), 0.003, Object.assign({ seg: 5 }, gl));
      rod(B, onLine(Array.from({ length: 13 }, (_, i) => S.x(lerp(-0.13, 0.13, i / 12), 1.268)), 0.005), 0.0026, Object.assign({ seg: 5 }, gl));
    },
    // 패딩: 몸통 · 소매에 가로로 부푼 칸 (칸 사이는 꿰맨 골)
    quilt(B, it, o) {
      const c = col(it.color, 0.97), cell = it.cell || 'canvas', puff = (v) => 0.0075 * Math.sin(Math.PI * v) ** 0.7 + 0.0008;
      if (!o.arms) for (let y = 0.94; y < 1.4; y += 0.085) torsoBand(B, o.S, y, y + 0.085, puff, c, cell, 6, 33);
      for (const [s] of SIDES) for (let q = 0.04; q < 0.47; q += 0.075) armBand(B, o.S, s, q, q + 0.075, puff, c, cell, 5, 17);
    },
    // 트리 전구: 몸통 · 소매를 감은 초록 전선 + 색색 전구 (빛남)
    bulbs(B, it, o) {
      const S = o.S, M = bindPose().M, wire = col(0x1c3a22), KS = ['red', 'green', 'gold', 'cyan', 'magenta'];
      let nb = 0;
      const bulb = (p, mat) => {
        const m2 = facing(lift(p, 0.002), 0, mat), k = KS[nb++ % KS.length];
        ellipsoid(B, { mat: m2, c: [0, 0, 0.003], r: [0.004, 0.004, 0.004], ws: 6, hs: 4, col: col(0x10140f), cell: 'matte', W: p[6] });
        ellipsoid(B, Object.assign({ mat: m2, c: [0, 0, 0.0085], r: [0.0055, 0.0055, 0.0085], ws: 8, hs: 5, W: p[6] }, lampC(k)));
      };
      if (!o.arms) {
        const ps = [], N = 72;
        for (let i = 0; i <= N; i++) { const t = i / N, p = S.t(Math.PI / 2 + t * TAU * 1.5, lerp(1.43, 0.94, t)); ps.push(p); if (i % 4 === 2) bulb(p, null); }
        rod(B, onLine(ps, 0.003), 0.0018, { col: wire, cell: 'matte', seg: 4 });
      }
      for (const [s, k] of SIDES) {
        const ps = [], N = 30;
        for (let i = 0; i <= N; i++) { const t = i / N, p = S.arm(s, lerp(0.05, 0.5, t), s * (0.3 + t * TAU * 2.2)); ps.push(p); if (i % 4 === 2) bulb(p, M['sh' + k]); }
        rod(B, onLine(ps, 0.003), 0.0018, { mat: M['sh' + k], col: wire, cell: 'matte', seg: 4 });
      }
    },
    // 앞섶 털 띠 (목에서 단까지 · 허리띠 자리는 비움) · 털 단
    furPlacket(B, it, o) {
      if (o.arms) return;
      const fc = col(it.collar !== undefined ? it.collar : 0xf6f4ee);
      for (const [a, b, n] of [[0.915, 0.99, 4], [1.058, 1.455, 16]]) sheet(B, grid(n, 7, (u, v) => o.S.x(lerp(-0.03, 0.03, u), lerp(a, b, v))), { t: (u) => 0.003 + 0.011 * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)), col: (u, v, sd) => (sd ? fc.map((c) => c * 0.8) : fc), cell: 'fleece' });
    },
    furHem(B, it, o) { if (!o.arms) torsoBand(B, o.S, 0.912, 0.975, (v) => 0.003 + 0.011 * Math.sin(Math.PI * v), col(it.collar !== undefined ? it.collar : 0xf6f4ee), 'fleece', 5, 33); },
    // 허리띠 (가죽) + 금 버클
    belt(B, it, o) {
      if (o.arms) return;
      torsoBand(B, o.S, 1.0, 1.048, (v) => 0.004 + 0.002 * soft(0.5, v, 0.2, 0), col(0x141210), 'leather', 4, 33);
      const p = o.S.x(0, 1.024), mat = facing(p), W = () => p[6].slice(), gold = col(GOLD);
      rbox(B, { mat, c: [0, 0, 0.008], w: 0.066, h: 0.054, d: 0.007, ex: 5, col: gold, cell: 'metal', W, seg: 10 });
      rbox(B, { mat, c: [0, 0, 0.0105], w: 0.04, h: 0.03, d: 0.004, ex: 5, col: col(0x141210), cell: 'leather', W, seg: 8 });
      rbox(B, { mat, c: [0.004, 0, 0.0135], w: 0.026, h: 0.005, d: 0.003, ex: 3, col: gold, cell: 'metal', W, seg: 6 });
    },
    // 서리 결정: 어깨 위로 솟은 얼음 결정 무리 (빛남) — v42: 끝이 뾰족한 육각 기둥(진짜 결정 모양) · 한 쪽 7개 · 셋 중 하나는 맑은 얼음(빛나지 않는 은빛)
    ice(B, it, o) {
      if (o.arms) return;
      const gl = lampC('ice'), clear = { col: col(0xd8f4ff), cell: 'metal' }, rnd = mulberry32(7), zc = o.S.c(1.47)[1];
      for (const s of [1, -1]) for (let i = 0; i < 7; i++) {
        const p = o.S.top(s * (0.105 + i * 0.012 + rnd() * 0.006), zc - 0.022 + rnd() * 0.04), L = (i % 3 === 1 ? 0.022 : 0.032) + rnd() * 0.024, r = 0.0045 + rnd() * 0.003;
        const dx = s * (0.12 + i * 0.1 + rnd() * 0.12), dz = (rnd() - 0.5) * 0.6, dl = Math.hypot(dx, 1, dz), W = p[6];
        const at = (f) => [p[0] + dx / dl * L * f, p[1] - 0.006 + L * f / dl, p[2] + dz / dl * L * f, W];
        rod(B, [at(0).concat(1), at(0.7).concat(0.95), at(1).concat(0.06)], r, Object.assign({ seg: 6 }, i % 3 === 1 ? clear : gl));
      }
    },
    // 깃 아래 결정 브로치 — v42: 은 원판 위 빛나는 눈꽃(여섯 가지 · 곁가지 · 끝 구슬 · 가운데 결정)
    brooch(B, it, o) {
      if (o.arms) return;
      const p = o.S.x(0, 1.452), mat = facing(p), W = p[6], gl = lampC('ice'), R = 0.027;
      ellipsoid(B, { mat, c: [0, 0, 0.003], r: [0.021, 0.021, 0.0045], ws: 16, hs: 5, col: col(0xd6dde6), cell: 'metal', W });
      for (let k = 0; k < 6; k++) {
        const a = k / 6 * TAU, c = Math.sin(a), s = Math.cos(a);
        rod(B, [[0, 0, 0.007, W], [c * R, s * R, 0.007, W]], 0.0018, Object.assign({ mat, seg: 4 }, gl));
        for (const sd of [-1, 1]) { const bx = c * R * 0.55, by = s * R * 0.55, b = a + sd * 0.9; rod(B, [[bx, by, 0.007, W], [bx + Math.sin(b) * R * 0.32, by + Math.cos(b) * R * 0.32, 0.007, W]], 0.0013, Object.assign({ mat, seg: 4 }, gl)); }
        ellipsoid(B, Object.assign({ mat, c: [c * R, s * R, 0.007], r: [0.0028, 0.0028, 0.0028], ws: 5, hs: 3, W }, gl));
      }
      ellipsoid(B, Object.assign({ mat, c: [0, 0, 0.0075], r: [0.0085, 0.0085, 0.006], ws: 6, hs: 3, W }, gl));
    },
    // v42 서리 레이스(FROST QUEEN): 어깨에서 가슴 가운데로 물결치며 내려오는 빛나는 선 둘 · 단 위 한 바퀴 · 소매 끝동 위 한 바퀴
    frostLace(B, it, o) {
      const gl = lampC('ice'), M = bindPose().M, S = o.S;
      if (!o.arms) {
        for (const s of [1, -1]) { const ps = []; for (let t = 0; t <= 1.0001; t += 0.06) ps.push(S.x(s * lerp(0.16, 0.03, t), lerp(1.45, 1.27, t) + 0.01 * Math.sin(t * Math.PI * 4))); rod(B, onLine(ps, 0.0025), 0.0022, Object.assign({ seg: 4 }, gl)); }
        const ps = []; for (let k = 0; k <= 48; k++) ps.push(S.t(-Math.PI / 2 + k / 48 * TAU, 0.982)); rod(B, onLine(ps, 0.0025), 0.0022, Object.assign({ seg: 4 }, gl));
      }
      for (const [s, k] of SIDES) { const ps = []; for (let j = 0; j <= 20; j++) ps.push(S.arm(s, 0.475, -Math.PI / 2 + j / 20 * TAU)); rod(B, onLine(ps, 0.003), 0.0022, Object.assign({ mat: M['sh' + k], seg: 4 }, gl)); }
    },
    // v42 금실 테두리(SANTA CLAUS): 앞섶 털 띠 양옆 · 털 단 위 한 바퀴 · 소매 털 끝동 위 한 바퀴를 따라가는 금빛 줄
    goldPipe(B, it, o) {
      const S = o.S, gold = col(GOLD), M = bindPose().M;
      if (!o.arms) {
        for (const s of [1, -1]) for (const [a, b] of [[0.915, 0.99], [1.058, 1.455]]) { const ps = []; for (let k = 0; k <= 12; k++) ps.push(S.x(s * 0.034, lerp(a, b, k / 12))); rod(B, onLine(ps, 0.0042), 0.0032, { col: gold, cell: 'metal', seg: 5 }); }
        const ps = []; for (let k = 0; k <= 48; k++) ps.push(S.t(-Math.PI / 2 + k / 48 * TAU, 0.979)); rod(B, onLine(ps, 0.0038), 0.0032, { col: gold, cell: 'metal', seg: 5 });
      }
      for (const [s, k] of SIDES) { const ps = []; for (let j = 0; j <= 20; j++) ps.push(S.arm(s, 0.478, -Math.PI / 2 + j / 20 * TAU)); rod(B, onLine(ps, 0.0042), 0.003, { mat: M['sh' + k], col: gold, cell: 'metal', seg: 5 }); }
    },
    // v42 호랑가시 브로치(SANTA CLAUS · 왼가슴): 잎 셋(가운데 금실 잎맥) + 붉은 열매 셋
    holly(B, it, o) {
      if (o.arms) return;
      const p = o.S.x(0.092, 1.385), mat = facing(p), W = p[6], leaf = col(0x1f6b34), gold = col(GOLD);
      for (const [a, x, y] of [[1.0, -0.011, 0.002], [-1.0, 0.011, 0.002], [0.05, 0.0, 0.012]]) {
        ellipsoid(B, { mat, c: [x, y, 0.0035], r: [0.0085, 0.0175, 0.0026], rz: a, ws: 10, hs: 5, col: leaf, cell: 'leather', W });
        ellipsoid(B, { mat, c: [x, y, 0.0062], r: [0.0012, 0.0145, 0.0012], rz: a, ws: 4, hs: 3, col: gold, cell: 'metal', W });
      }
      for (const [x, y] of [[-0.0045, -0.006], [0.0045, -0.006], [0, -0.0125]]) ellipsoid(B, { mat, c: [x, y, 0.0068], r: [0.0055, 0.0055, 0.0055], ws: 8, hs: 6, col: col(0xd0141e), cell: 'gloss', W });
    },
  };
  // 예전 몸에 장식 붙이기 (가까이 · lod 0): 사실 몸이 켜지면 숨김(B.cuts) · 사실 몸 옷은 B.spec.deco 를 보고 자기 껍질 위에 따로 붙임 (decoGeo)
  function decorate(B, it, lod, arms) {
    if (!it.deco || !B.spec.torso || (arms && !B.spec.sleeve)) return;
    if (lod > 0) { for (const k of it.deco) if (DECO[k] && DECO[k].lo) DECO[k](B, it, { arms, lo: true, S: decoSurf(B.spec) }); return; }   // v46 실루엣을 바꾸는 장식(자락 · 숄)은 멀리서도
    B.spec.deco = it;
    const o = { arms, S: decoSurf(B.spec) };
    cover(B, () => { for (const k of it.deco) if (DECO[k]) DECO[k](B, it, o); });
  }
  // 사실 몸 옷 껍질 위 장식 지오메트리 (S: 04_body_real.js shellSurf)
  function decoGeo(it, S, arms) {
    const B = new GB(0), o = { arms, S };
    for (const k of it.deco) if (DECO[k]) DECO[k](B, it, o);
    return B.n ? B.geometry() : null;
  }
  // ---------- 깃 (사실 몸) ----------
  //  예전 깃(목 둘레 관)은 앞 · 뒤 모두 1.585 까지 서서 사실 얼굴의 턱 밑(가운데 1.563 · 목과 턱이 만나는 곳 1.553)을 뚫고, 고개를 숙이거나 돌리면 턱이 깃 속으로 들어갔음
  //  → 사실 몸에서는 진짜 목 겉면을 따라 새로 만든다: 앞이 낮고(목선 + 3.3cm) 뒤가 높은(+4.6cm) 세운 깃 · 위로 갈수록 목에서 벌어짐 · 앞 지퍼 자리 트임과 둥근 모서리
  //  털 깃은 낮고 두툼하게 말림 · 셔츠 깃은 낮은 깃 띠 + 밖으로 접혀 내려온 깃(앞은 뾰족한 깃 끝이 가슴에 놓임)
  //  N: 목 겉면 — N.at(φ, y) [x, y, z, nx, ny, nz, W] 피부 점 (φ: 앞 0 · +x 쪽 +π/2 · 뒤 π) · N.base(φ) 옷 목선 높이 · N.te 옷 목선 두께 · N.tT 옷 두께 · N.zc 목 축 z
  //  S: 옷 겉면(04_body_real.js shellSurf) · 돌려줌: 지오메트리 (+ apush: 턱 · 뒤통수에 밀리는 정도 0 바닥 ~ 1 위 테두리, 밀 때 안쪽 기준까지 거리)
  const COLLAR = {
    stand: { hF: 0.033, hB: 0.046, g0: 0.002, gF: 0.013, gB: 0.005, t: 0.0042, open: 0.14, rc: 0.012, rim: 1 },
    fur: { hF: 0.025, hB: 0.037, g0: 0.003, gF: 0.017, gB: 0.011, t: 0.012, open: 0.17, rc: 0.018, rim: 1.35 },
    shirt: { hF: 0.019, hB: 0.027, g0: 0.001, gF: 0.0035, gB: 0.002, t: 0.0026, open: 0.05, rc: 0.005, rim: 1 },
  };
  function collarGeo(cs, N, S) {
    const K = COLLAR[cs.kind] || COLLAR.stand, B = new GB(0), PU = [], PD = [], zc = N.zc;
    const dark = cs.c.map((c) => c * 0.68), glowUV = cs.glow ? lampUV(cs.glow) : null;
    const put = (p, c, u, v, W, pw, pt, glow) => { const uv = glow ? cellUV('lamp', glowUV[0], glowUV[1]) : cellUV(cs.cell, u, v); const i = B.vert(p[0], p[1], p[2], glow ? WHITE : c, uv[0], uv[1], W.map((w) => w.slice())); PU[i * 2] = pw; PU[i * 2 + 1] = pt;
      const rx = p[0], rz = p[2] - zc, rl = Math.hypot(rx, rz) || 1, dl = Math.hypot(1, 0.4); PD[i * 3] = rx / rl / dl; PD[i * 3 + 1] = -0.4 / dl; PD[i * 3 + 2] = rz / rl / dl; return i; };
    const tri = (a, b, c, flip) => { if (flip) B.I.push(a, c, b); else B.I.push(a, b, c); };
    const nrm = (a, b, c) => { const P = B.P, ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; };
    const dotv = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    // ── 깃 띠: 열 j (φ) × 단면 (바깥 발 · 바깥 줄 · 둥근 위 · 안 줄 · 안 발)
    const NU = 49, NV = 5, NR = 4, fo = K.open, span = TAU - 2 * fo;
    const phiOf = (u) => fo + span * (u - 0.6 * Math.sin(TAU * u) / TAU);   // 트임 끝 쪽 열을 촘촘히 (둥근 모서리)
    const cols = [];
    for (let j = 0; j < NU; j++) {
      const u = j / (NU - 1), ph = phiOf(u), cb = (1 - Math.cos(ph)) / 2, dx = Math.sin(ph), dz = Math.cos(ph);
      const yb = N.base(ph), e = Math.min(ph - fo, TAU - fo - ph) * 0.055, drop = e < K.rc ? K.rc - Math.sqrt(Math.max(0, K.rc * K.rc - (K.rc - e) ** 2)) : 0;
      const y1 = yb + K.hF + (K.hB - K.hF) * cb - drop, gT = K.gF + (K.gB - K.gF) * cb;
      const rows = [];
      for (let i = 0; i <= NV; i++) { const v = i / NV, y = lerp(yb, y1, v), h = N.at(ph, y); rows.push({ v, y, r: Math.hypot(h[0], h[2] - zc), W: h[6], g: N.te + K.g0 + (gT - K.g0) * Math.pow(v, 1.6) }); }
      const hf = N.at(ph, yb - 0.009); rows.foot = { y: yb - 0.009, r: Math.hypot(hf[0], hf[2] - zc), W: hf[6] };
      cols.push({ u, ph, dx, dz, rows });
    }
    // 목 반지름을 φ 방향으로 다듬음 (목 근육 · 울대 굴곡이 깃에 비치지 않게)
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i <= NV; i++) { const r = cols.map((c) => c.rows[i].r); for (let j = 1; j < NU - 1; j++) cols[j].rows[i].r = (r[j - 1] + 2 * r[j] + r[j + 1]) / 4; }
    for (let i = 1; i <= NV; i++) for (const c of cols) c.rows[i].r = Math.max(c.rows[i].r, c.rows[i - 1].r - 0.004);   // 위로 갈수록 급히 좁아지지 않게
    const P = (c, r, d) => [c.dx * (r + d), 0, zc + c.dz * (r + d)];
    const prof = [];   // 열마다 단면 정점 번호
    for (const c of cols) {
      const L = [], ft = c.rows.foot, top = c.rows[NV], gl = (k) => !!glowUV && k;
      const at = (row, d, y) => { const p = P(c, row.r, d); p[1] = y; return p; };
      L.push(put(at(ft, c.rows[0].g + K.t, ft.y), cs.c, c.u, 0, ft.W, 0, K.t));
      for (let i = 0; i <= NV; i++) { const R = c.rows[i]; L.push(put(at(R, R.g + K.t, R.y), cs.c, c.u, R.v * 0.45, R.W, Math.pow(R.v, 1.3), K.t, gl(i === NV))); }
      for (let k = 1; k < NR; k++) { const a = k / NR * Math.PI, d = top.g + K.t / 2 + Math.cos(a) * K.t / 2, y = top.y + Math.sin(a) * K.t / 2 * K.rim; L.push(put(at(top, d, y), cs.c, c.u, 0.5, top.W, 1, K.t / 2, gl(1))); }
      for (let i = NV; i >= 0; i--) { const R = c.rows[i]; L.push(put(at(R, R.g, R.y), dark, c.u, 1 - R.v * 0.45, R.W, Math.pow(R.v, 1.3), 0, gl(i === NV))); }
      L.push(put(at(ft, c.rows[0].g, ft.y), dark, c.u, 1, ft.W, 0, 0));
      prof.push(L);
    }
    const LN = prof[0].length;
    // 감김: 바깥 가운데 줄의 면 법선이 밖(반지름 방향)을 보게
    const mj = NU >> 1, flip = dotv(nrm(prof[mj][3], prof[mj + 1][3], prof[mj][4]), [cols[mj].dx, 0, cols[mj].dz]) < 0;
    for (let j = 0; j < NU - 1; j++) for (let k = 0; k < LN - 1; k++) { const a = prof[j][k], b = prof[j + 1][k], c = prof[j][k + 1], d = prof[j + 1][k + 1]; tri(a, b, c, flip); tri(b, d, c, flip); }
    // 트임 끝 마구리 (따로 정점 · 각진 법선)
    for (const [j, jn] of [[0, 1], [NU - 1, NU - 2]]) {
      const L = prof[j].map((i) => put([B.P[i * 3], B.P[i * 3 + 1], B.P[i * 3 + 2]], cs.c.map((x) => x * 0.85), cols[j].u, 0.5, [[B.SI[i * 4], B.SW[i * 4]], [B.SI[i * 4 + 1], B.SW[i * 4 + 1]], [B.SI[i * 4 + 2], B.SW[i * 4 + 2]], [B.SI[i * 4 + 3], B.SW[i * 4 + 3]]].filter((w) => w[1] > 0), PU[i * 2], PU[i * 2 + 1], false));
      const out = [B.P[prof[j][3] * 3] - B.P[prof[jn][3] * 3], 0, B.P[prof[j][3] * 3 + 2] - B.P[prof[jn][3] * 3 + 2]];
      const fl = dotv(nrm(L[0], L[1], L[LN - 2]), out) < 0;
      for (let k = 0; k < (LN >> 1); k++) { const a = L[k], b = L[k + 1], c = L[LN - 2 - k], d = L[LN - 1 - k]; if (b !== c) tri(a, b, c, fl); tri(a, c, d, fl); }
    }
    // ── 셔츠: 깃 띠 위에서 밖으로 접혀 내려온 깃 (뒤는 깃 띠를 덮고 목선 아래 6mm · 앞은 뾰족한 깃 끝이 가슴에)
    if (cs.kind === 'shirt') {
      const NL = 41, NW = 6, fl0 = fo + 0.02, tip = 0.5, tl = 0.0022, dB = 0.005, dT = 0.038;
      const G = [];
      for (let j = 0; j < NL; j++) {
        const u = j / (NL - 1), ph = fl0 + u * (TAU - 2 * fl0), e = Math.min(u, 1 - u);
        const phE = ph + (tip - fl0) * (1 - sstep(0, 0.32, u)) - (tip - fl0) * sstep(0.68, 1, u);
        const cb = (1 - Math.cos(ph)) / 2, yb = N.base(ph), yF = yb + K.hF + (K.hB - K.hF) * cb + 0.0015;
        const hF = N.at(ph, yF), rF = Math.hypot(hF[0], hF[2] - zc) + N.te + K.g0 + (K.gF + (K.gB - K.gF) * cb) + K.t + 0.001, dx = Math.sin(ph), dz = Math.cos(ph);
        const F = [dx * rF, yF, zc + dz * rF];
        const yE = N.base(phE) - (dB + (dT - dB) * Math.pow(1 - sstep(0, 0.3, e), 1.5));
        let E = S ? S.t(Math.PI / 2 - phE, yE, 0.0025) : null;
        if (!E || Math.abs(E[1] - yE) > 0.01 || E[0] * Math.sin(phE) + (E[2] - zc) * Math.cos(phE) < 0) { const h = N.at(phE, yE); E = [h[0] + h[3] * (N.tT + 0.0025), yE, h[2] + h[5] * (N.tT + 0.0025), h[3], h[4], h[5], h[6]]; }
        const C = [(F[0] + E[0]) / 2 + dx * 0.007, (F[1] + E[1]) / 2 + 0.002, (F[2] + E[2]) / 2 + dz * 0.007];
        const row = [];
        for (let i = 0; i < NW; i++) {
          const w = i / (NW - 1), a = (1 - w) * (1 - w), b = 2 * w * (1 - w), c = w * w;
          const p = [a * F[0] + b * C[0] + c * E[0], a * F[1] + b * C[1] + c * E[1], a * F[2] + b * C[2] + c * E[2]];
          // 깃 띠보다 안으로 들어가지 않게
          if (p[1] > yb - 0.004 && p[1] < yF) { const r = p[0] * dx + (p[2] - zc) * dz, rm = rF - 0.0005; if (r < rm) { p[0] += dx * (rm - r); p[2] += dz * (rm - r); } }
          const Wm = {}; for (const [bn, wv] of hF[6]) Wm[bn] = (Wm[bn] || 0) + wv * (1 - w); for (const [bn, wv] of E[6]) Wm[bn] = (Wm[bn] || 0) + wv * w;
          row.push({ p, W: Object.entries(Wm).map((q) => [+q[0], q[1]]), w, u });
        }
        G.push(row);
      }
      // 판 법선 (격자 차분 · 바깥쪽)
      for (let j = 0; j < NL; j++) for (let i = 0; i < NW; i++) {
        const q = G[j][i], A = G[Math.min(NL - 1, j + 1)][i].p, Bq = G[Math.max(0, j - 1)][i].p, C = G[j][Math.min(NW - 1, i + 1)].p, D = G[j][Math.max(0, i - 1)].p;
        const du = [A[0] - Bq[0], A[1] - Bq[1], A[2] - Bq[2]], dw = [C[0] - D[0], C[1] - D[1], C[2] - D[2]];
        let n2 = [du[1] * dw[2] - du[2] * dw[1], du[2] * dw[0] - du[0] * dw[2], du[0] * dw[1] - du[1] * dw[0]]; const l = Math.hypot(...n2) || 1; n2 = n2.map((x) => x / l);
        if (n2[0] * q.p[0] + n2[2] * (q.p[2] - zc) + n2[1] * 0.3 < 0) n2 = n2.map((x) => -x);
        q.n = n2;
      }
      const top = G.map((r) => r.map((q) => put(q.p, cs.c, q.u, q.w, q.W, Math.pow(1 - q.w, 1.5), tl, false)));
      const bot = G.map((r) => r.map((q) => put([q.p[0] - q.n[0] * tl, q.p[1] - q.n[1] * tl, q.p[2] - q.n[2] * tl], dark, q.u, q.w, q.W, Math.pow(1 - q.w, 1.5), 0, false)));
      const tf = dotv(nrm(top[NL >> 1][2], top[(NL >> 1) + 1][2], top[NL >> 1][3]), G[NL >> 1][2].n) < 0;
      for (let j = 0; j < NL - 1; j++) for (let i = 0; i < NW - 1; i++) {
        let a = top[j][i], b = top[j + 1][i], c = top[j][i + 1], d = top[j + 1][i + 1]; tri(a, b, c, tf); tri(b, d, c, tf);
        a = bot[j][i]; b = bot[j + 1][i]; c = bot[j][i + 1]; d = bot[j + 1][i + 1]; tri(a, b, c, !tf); tri(b, d, c, !tf);
      }
      // 가장자리 (아래 끝 · 앞 두 끝 — 위 접힌 곳은 깃 띠에 붙음): 양면 띠
      const edge = []; for (let i = 0; i < NW; i++) edge.push([0, i]); for (let j = 1; j < NL; j++) edge.push([j, NW - 1]); for (let i = NW - 2; i >= 0; i--) edge.push([NL - 1, i]);
      const ec = cs.c.map((x) => x * 0.86);
      for (let k = 0; k < edge.length - 1; k++) {
        const [j0, i0] = edge[k], [j1, i1] = edge[k + 1], q0 = G[j0][i0], q1 = G[j1][i1];
        const a = put(q0.p, ec, q0.u, q0.w, q0.W, Math.pow(1 - q0.w, 1.5), tl, false), b = put([q0.p[0] - q0.n[0] * tl, q0.p[1] - q0.n[1] * tl, q0.p[2] - q0.n[2] * tl], ec, q0.u, q0.w, q0.W, Math.pow(1 - q0.w, 1.5), 0, false);
        const c = put(q1.p, ec, q1.u, q1.w, q1.W, Math.pow(1 - q1.w, 1.5), tl, false), d = put([q1.p[0] - q1.n[0] * tl, q1.p[1] - q1.n[1] * tl, q1.p[2] - q1.n[2] * tl], ec, q1.u, q1.w, q1.W, Math.pow(1 - q1.w, 1.5), 0, false);
        B.I.push(a, b, c, c, b, d, a, c, b, c, d, b);
      }
    }
    if (!B.n) return null;
    const g = B.geometry(); g.setAttribute('apush', new THREE.Float32BufferAttribute(PU, 2)); g.setAttribute('apdir', new THREE.Float32BufferAttribute(PD, 3)); return g;
  }
  const TOPS = {
    // 반팔 티셔츠: 몸통 + 반팔 소매(단 접힘) + 둥근 목 립 + 아래단. cell: 무늬, rib: 목 립 색
    tee(B, look, it, lod, armsOnly) {
      const c = col(it.color), cell = it.cell || 'knit', lo = lod > 0;
      if (!armsOnly) {
        tuckedTorso(B, it, lod, c, cell);
        if (!lo) neckRib(B, it.rib !== undefined ? col(it.rib) : col(it.color, 0.85));
      }
      shortSleeves(B, it, lod, c, cell);
    },
    // 민소매: 몸통만 (팔은 어깨부터 피부)
    tank(B, look, it, lod, armsOnly) {
      if (armsOnly) return;
      const c = col(it.color), cell = it.cell || 'knit';
      tuckedTorso(B, it, lod, c, cell);
      if (lod === 0) neckRib(B, it.rib !== undefined ? col(it.rib) : col(it.color, 0.85), 0.006);
    },
    // 긴팔 셔츠·전술복: 넣어 입은 몸통 + 깃 + 단추 줄 + (전술복) 가슴 주머니·어깨 패드
    longsleeve(B, look, it, lod, armsOnly) {
      const c = col(it.color), cell = it.cell || 'twill', lo = lod > 0, dk = col(it.trim !== undefined ? it.trim : it.color, it.trim !== undefined ? 1 : 0.72);
      if (!armsOnly) {
        tuckedTorso(B, it, lod, c, cell, lo ? null : frontLine(c, dk, 0.005));
        if (!lo) {
          // 셔츠 깃: 목 둘레에서 바깥으로 접힌 고리
          B.spec.collar = { kind: 'shirt', c: it.collar !== undefined ? col(it.collar) : c, cell };
          cover(B, () => tube(B, FR([[1.488, 0.093, 0.083, 0.09, 0, -0.016], [1.515, 0.086, 0.074, 0.083, 0, -0.016], [1.55, 0.072, 0.064, 0.07, 0, -0.014]]), { dir: 1, seg: 20, step: 0.02, col: it.collar !== undefined ? col(it.collar) : c, cell, hem1: 0.006, W: (y, x) => torsoW(y, x) }));
          if (it.pockets) for (const s of [1, -1]) {
            rbox(B, { c: TP(s * 0.082, 1.31, 0.126), w: 0.085, h: 0.095, d: 0.016, ex: 3, col: col(it.color, 0.93), cell, W: (y, x) => torsoW(1.31, s * 0.08), seg: 8 });
            rbox(B, { c: TP(s * 0.082, 1.355, 0.13), w: 0.09, h: 0.024, d: 0.016, ex: 3, col: dk, cell, W: (y, x) => torsoW(1.355, s * 0.08), seg: 8 });
          }
        }
      }
      longSleeves(B, it, lod, it.sleeveCell ? col(it.colorS === undefined ? 0xffffff : it.colorS) : c, it.sleeveCell || cell, { loose: 0.011, cuff: lo ? null : dk, cuffCell: it.sleeveCell ? 'twill' : cell });
      if (!lo && it.pockets && !armsOnly) { const M = bindPose().M; for (const [s, k] of SIDES) rbox(B, { mat: M['sh' + k], c: [s * 0.068, -0.12, 0.0], w: 0.012, h: 0.08, d: 0.07, ex: 3, col: dk, cell, W: one('sh' + k), seg: 8 }); }
    },
    // 후드티: 밖으로 내어 입은 넉넉한 몸통 + 캥거루 주머니(색 영역) + 등에 접힌 후드 + 끈 + 립 소매 끝동
    hoodie(B, look, it, lod, armsOnly) {
      const c = col(it.color), cell = it.cell || 'knit', lo = lod > 0, c2 = it.color2 !== undefined ? col(it.color2) : col(it.color, 0.82);
      if (!armsOnly) {
        // 앞 주머니: 배 앞쪽 사각 영역을 다른 색으로, 위·옆 가장자리는 박음질처럼 어둡게
        const pocket = (y, x, z) => {
          if (z <= 0.04 || y < 0.94 || y > 1.13 || Math.abs(x) > 0.105) return c;
          const edge = y > 1.11 || Math.abs(x) > 0.095 || (Math.abs(x) > 0.07 && y > 1.08 - (Math.abs(x) - 0.07) * 1.2);
          return edge ? col(it.color2 !== undefined ? it.color2 : it.color, 0.62) : c2;
        };
        looseTorso(B, it, lod, c, cell, lo || it.plainBelly ? null : pocket, 0.004);
        if (!lo) {
          neckRib(B, c2, 0.012);
          // 후드: 목 뒤로 접혀 등에 얹힌 천 덩어리 두 겹
          ellipsoid(B, { c: TP(0, 1.47, -0.112), r: [0.128, 0.07, 0.05], rx: 0.45, ws: 16, hs: 10, cell, W: (ux, uy, uz) => torsoW(1.47 + uy * 0.06, ux * 0.12), col: c });
          ellipsoid(B, { c: TP(0, 1.515, -0.088), r: [0.112, 0.05, 0.045], rx: 0.2, ws: 14, hs: 8, cell, W: (ux, uy, uz) => torsoW(1.52 + uy * 0.04, ux * 0.1), col: col(it.color, 0.9) });
          // 끈 두 가닥
          for (const s of [1, -1]) ellipsoid(B, { c: TP(s * 0.036, 1.43, 0.112), r: [0.0045, 0.068, 0.0045], rx: -0.36, ws: 6, hs: 6, cell: 'matte', W: (ux, uy) => torsoW(1.43 + uy * 0.06, s * 0.036), col: col(it.cord !== undefined ? it.cord : 0xe8e6e0) });
        }
      }
      longSleeves(B, it, lod, c, cell, { loose: 0.017, cuff: lo ? null : c2 });
    },
    // 재킷·점퍼: 넉넉한 몸통 + 세운 깃(털 깃 가능) + 앞 지퍼 + 옆 주머니 덮개 + 어깨 투톤 + 소매 줄
    jacket(B, look, it, lod, armsOnly) {
      const c = col(it.color), cell = it.cell || 'canvas', lo = lod > 0, c2 = it.color2 !== undefined ? col(it.color2) : c, zip = col(it.zip !== undefined ? it.zip : 0x2b2c2e);
      const stripe = it.stripe !== undefined ? col(it.stripe) : null;
      // v46 robe: 지퍼 · 주머니 덮개 없는 도포 · 갑옷 몸판 (앞여밈은 장식으로) · sleeveCell / cuffCell: 소매 · 끝동 무늬를 따로
      if (!armsOnly) {
        const body = (y, x, z) => {
          if (!it.robe && z > 0 && Math.abs(x) < 0.007 && y > 0.91 && y < 1.5) return zip;
          if (it.color2 !== undefined && y > 1.37 - Math.abs(x) * 0.25) return c2;   // 어깨 요크
          return c;
        };
        looseTorso(B, it, lod, c, cell, lo ? null : body, 0.008);
        if (!lo) {
          B.spec.collar = { kind: it.collarKind || (it.collarCell === 'fleece' ? 'fur' : 'stand'), c: it.collar !== undefined ? col(it.collar) : c2, cell: it.collarCell || cell, glow: it.deco && it.deco.includes('collarGlow') ? (it.glow || 'cyan') : null };
          cover(B, () => tube(B, FR([[1.488, 0.095, 0.084, 0.09, 0, -0.016], [1.53, 0.083, 0.072, 0.08, 0, -0.016], [1.585, 0.078, 0.068, 0.074, 0, -0.016]]),
            { dir: 1, seg: 20, step: 0.025, col: it.collar !== undefined ? col(it.collar) : c2, cell: it.collarCell || cell, hem1: 0.008, W: (y, x) => torsoW(y, x) }));
          if (!it.robe) for (const s of [1, -1]) rbox(B, { c: TP(s * 0.125, 1.055, 0.122), w: 0.085, h: 0.022, d: 0.03, ex: 3, col: col(it.color, 0.78), cell, W: (y, x) => torsoW(1.055, s * 0.12), seg: 8 });
        }
      }
      const sl = stripe ? (q, x, z, s) => (x * s > 0 && Math.abs(z) < Math.abs(x) * 0.28 && q > 0.06 ? stripe : (it.color2 !== undefined && q < 0.08 ? c2 : c)) : (it.color2 !== undefined ? (q) => (q < 0.08 ? c2 : c) : null);
      longSleeves(B, it, lod, it.sleeveCell ? col(it.colorS === undefined ? 0xffffff : it.colorS) : c, it.sleeveCell || cell, { loose: 0.019, cuff: lo ? null : col(it.cuff !== undefined ? it.cuff : it.color, it.cuff !== undefined ? 1 : 0.75), cuffCell: it.cuffCell || 'knit', colF: lo ? null : sl });
    },
  };
  const legW = (k) => (q) => chainW(q, [[0, 'hips'], [-0.01, 'hip' + k, 0.07], [LEN.thigh, 'knee' + k, 0.045], [LEN.thigh + LEN.shin, 'foot' + k, 0.03]]);
  // 바지 공통: 골반 + 두 다리. o: { add(여유), end(다리 끝 s), cell, colL(q,x,z,s), hem }
  function pants(B, it, lod, c, o) {
    const M = bindPose().M, lo = lod > 0, cell = o.cell;
    tube(B, addR(PELVIS, 0.01), { dir: 1, seg: lo ? 12 : 22, step: lo ? 0.06 : 0.02, ex: 2.1, col: c, cell, cap0: 0.02, hem1: lo ? 0 : 0.008, W: (y, x) => torsoW(y, x) });
    for (const [s, k] of SIDES) {
      let prof = addR(LEG, o.add).map((r) => [r[0], r[1], r[2], r[3], s * r[4], r[5]]);
      if (o.end) { prof = prof.filter((r) => r[0] < o.end); const R = profAt(addR(LEG, o.add + (o.flare || 0)), o.end, [0, 0, 0, 0, 0]); prof.push([o.end, R[0], R[1], R[2], s * R[3], R[4]]); }
      tube(B, prof, { mat: M['hip' + k], dir: -1, seg: lo ? 9 : 16, step: lo ? 0.09 : 0.03, ex: 2.05, col: o.colL && !lo ? (q, x, z) => o.colL(q, x, z, s) : c, cell, v0: 0, v1: 1, hem1: lo || !o.hem ? 0 : o.hem,
        ao: (q, x) => 1 - 0.2 * sstep(0.08, -0.02, q) * sstep(0, -s * 0.06, x), W: legW(k) });
    }
  }
  // 허리띠 + 버클 + 고리
  function belt(B, it, c, cell) {
    const bc = col(it.belt || 0x2a2622);
    tube(B, FR([[1.0, 0.178, 0.115, 0.126, 0, 0], [1.036, 0.174, 0.116, 0.12, 0, 0]]), { dir: 1, seg: 24, step: 0.04, ex: 2.1, col: bc, cell: 'canvas', W: (y, x) => torsoW(y, x), hem0: 0.004, hem1: 0.004 });
    rbox(B, { c: TP(0, 1.018, 0.12), w: 0.056, h: 0.04, d: 0.01, col: col(it.buckle || 0x8f8f88), cell: 'gloss', W: one('hips'), seg: 8 });
    for (const a of [-2.1, -1.15, 1.15, 2.1]) rbox(B, { c: TP(Math.sin(a) * 0.18, 1.018, Math.cos(a) * (Math.abs(a) > 1.6 ? 0.126 : 0.117)), w: 0.016, h: 0.044, d: 0.008, col: c, cell, W: one('hips'), seg: 6 });
  }
  // 반바지 아래 맨다리(신발 속까지)
  function buildLegsSkin(B, look, lod, from) {
    const M = bindPose().M;
    for (const [s, k] of SIDES) {
      const prof = LEG.filter((r) => r[0] >= from - 0.07).map((r) => [r[0], r[1] - 0.003, r[2] - 0.003, r[3] - 0.003, s * r[4], r[5]]);
      tube(B, prof, { mat: M['hip' + k], dir: -1, seg: lod ? 8 : 14, step: lod ? 0.12 : 0.035, cell: 'skin', col: col(look.tone, 0.97), W: legW(k) });
    }
  }
  const BOTTOMS = {
    // 카고 바지: 골반 + 다리 + 허리띠·버클 + 옆 주머니 + 무릎 덧댐. cell: 무늬
    cargo(B, look, it, lod) {
      const M = bindPose().M, c = col(it.color), lo = lod > 0, dk = col(it.color, 0.78), cell = it.cell || 'twill';
      pants(B, it, lod, c, { add: 0.011, cell });
      if (lo) return;
      for (const [s, k] of SIDES) {
        // 옆 주머니(덮개 포함) — 허벅지 바깥쪽
        const pW = one('hip' + k), H = M['hip' + k];
        rbox(B, { mat: H, c: [s * 0.088, -0.245, 0.006], w: 0.02, h: 0.125, d: 0.105, ex: 3, col: col(it.color, 0.96), cell, W: pW });
        rbox(B, { mat: H, c: [s * 0.092, -0.19, 0.006], w: 0.018, h: 0.03, d: 0.11, ex: 3, col: dk, cell, W: pW });
        if (it.knee) rbox(B, { mat: H, c: [0, -0.405, 0.064], w: 0.1, h: 0.12, d: 0.014, ex: 3, col: it.kneeCol !== undefined ? col(it.kneeCol) : col(it.color, 0.9), cell: it.kneeCell || cell, seg: 10, W: (q) => chainW(-q, [[0, 'hip' + k], [LEN.thigh, 'knee' + k, 0.045]]) });
      }
      belt(B, it, c, cell);
    },
    // 청바지: 날씬한 다리 + 뒷주머니 + 밑단 접힘. cell 기본 데님
    jeans(B, look, it, lod) {
      const c = col(it.color), lo = lod > 0, cell = it.cell || 'denim';
      pants(B, it, lod, c, { add: 0.007, cell, hem: 0.012 });
      if (lo) return;
      for (const s of [1, -1]) rbox(B, { c: TP(s * 0.072, 0.955, -0.112), w: 0.085, h: 0.1, d: 0.012, ex: 3, col: col(it.color, 0.9), cell, W: (y, x) => torsoW(0.955, s * 0.07), seg: 8 });
      if (it.belt !== null) belt(B, it, c, cell);
    },
    // 트레이닝 바지: 옆줄 + 고무 밴드 허리(끈) + 발목 조임
    track(B, look, it, lod) {
      const c = col(it.color), lo = lod > 0, cell = it.cell || 'knit', st = col(it.stripe !== undefined ? it.stripe : 0xf0f0ec);
      pants(B, it, lod, c, { add: 0.014, cell, hem: 0.01, colL: (q, x, z, s) => (x * s > 0 && Math.abs(z) < Math.abs(x) * 0.24 && q > -0.02 ? st : c) });
      if (lo) return;
      tube(B, FR([[1.0, 0.176, 0.114, 0.124, 0, 0], [1.045, 0.172, 0.114, 0.118, 0, 0]]), { dir: 1, seg: 24, step: 0.045, ex: 2.1, col: col(it.color, 0.8), cell: 'knit', W: (y, x) => torsoW(y, x), hem0: 0.004, hem1: 0.004 });
      for (const s of [1, -1]) ellipsoid(B, { c: TP(s * 0.016, 0.985, 0.122), r: [0.004, 0.04, 0.004], rz: s * 0.15, ws: 6, hs: 6, cell: 'matte', W: one('hips'), col: col(0xe8e6e0) });
    },
    // 반바지: 무릎 위까지 + 아래는 맨다리(geometry에서 buildLegsSkin)
    shorts(B, look, it, lod) {
      const M = bindPose().M, c = col(it.color), lo = lod > 0, cell = it.cell || 'twill';
      pants(B, it, lod, c, { add: 0.016, flare: 0.006, end: 0.3, cell, hem: 0.012 });
      if (lo) return;
      for (const [s, k] of SIDES) rbox(B, { mat: M['hip' + k], c: [s * 0.094, -0.19, 0.006], w: 0.02, h: 0.09, d: 0.095, ex: 3, col: col(it.color, 0.94), cell, W: one('hip' + k) });
      belt(B, it, c, cell);
    },
  };
  const SHOES = {
    boots(B, look, it, lod) {
      const M = bindPose().M, c = col(it.color), lo = lod > 0, so = col(it.sole || 0x26231f), sc = it.cell || 'leather';
      for (const [s, k] of SIDES) {
        // 목(정강이 뼈 로컬)
        const SH = [[0.19, 0.056, 0.055, 0.065, 0, -0.004], [0.23, 0.054, 0.053, 0.062, 0, -0.004], [0.30, 0.05, 0.05, 0.055, 0, -0.002], [0.38, 0.047, 0.05, 0.052, 0, 0.002], [0.44, 0.046, 0.056, 0.056, 0, 0.008]];
        tube(B, it.tall ? SH.map((r) => { const a = 0.013 * sstep(0.43, 0.3, r[0]); return [r[0], r[1] + a, r[2] + a, r[3] + a, 0, r[5]]; }) : SH,   // tall: 바지 · 행전 위로 덮는 넉넉한 목 (목화 · 장화)
          { mat: M['knee' + k], dir: -1, seg: lo ? 9 : 16, step: lo ? 0.13 : 0.03, col: c, cell: sc, hem0: lo ? 0 : 0.012, v0: 0.95, v1: 0.42, u0: 0,
            W: (q) => chainW(q, [[0, 'knee' + k], [0.405, 'foot' + k, 0.035]]) });
        // 발등~앞코 (발 뼈 로컬, 뒤꿈치→앞코를 따라)
        const Mf = M['foot' + k].clone().multiply(_m4.makeRotationX(-Math.PI / 2));
        const FOOT = [[-0.085, 0.031, 0.035, 0.02, 0, -0.03], [-0.06, 0.038, 0.062, 0.03, 0, -0.03], [-0.02, 0.043, 0.066, 0.032, 0, -0.03], [0.02, 0.046, 0.054, 0.032, 0, -0.03],
          [0.07, 0.05, 0.036, 0.032, 0, -0.03], [0.12, 0.051, 0.026, 0.03, 0, -0.032], [0.17, 0.047, 0.019, 0.028, 0, -0.036], [0.205, 0.035, 0.015, 0.022, 0, -0.04]];
        tube(B, FOOT, { mat: Mf, dir: -1, seg: lo ? 9 : 14, step: lo ? 0.1 : 0.027, ex: 2.4, col: c, cell: sc, cap0: 0.012, cap1: 0.016, v0: 0.42, v1: 0.0, u0: 0,
          W: (q) => chainW(q, [[0, 'foot' + k], [0.11, 'toe' + k, 0.025]]) });
        // 밑창
        tube(B, FOOT.map((r) => [r[0], r[1] + 0.005, 0.0125, 0.0125, 0, -0.072]), { mat: Mf, dir: -1, seg: lo ? 8 : 14, step: lo ? 0.1 : 0.025, ex: 5, col: so, cell: 'sole', cap0: 0.01, cap1: 0.012,
          W: (q) => chainW(q, [[0, 'foot' + k], [0.11, 'toe' + k, 0.025]]) });
        // v42 엘프 부츠(bell): 앞코 끝이 위로 말려 올라간 가죽 꼬리 + 끝에 매단 금 방울
        if (it.bell !== undefined && !lo) {
          const TW = [[BI['toe' + k], 1]];
          rod(B, [[0, -0.196, -0.036, TW, 1], [0, -0.222, -0.034, TW, 0.85], [0, -0.238, -0.018, TW, 0.66], [0, -0.234, -0.002, TW, 0.5], [0, -0.222, 0.004, TW, 0.38]], 0.014, { mat: Mf, col: c, cell: 'leather', seg: 9 });
          ellipsoid(B, { mat: Mf, c: [0, -0.214, 0.006], r: [0.0105, 0.0105, 0.0105], ws: 10, hs: 7, col: col(it.bell), cell: 'metal', W: TW });
          ellipsoid(B, { mat: Mf, c: [0, -0.214, 0.0], r: [0.007, 0.007, 0.003], ws: 8, hs: 4, col: col(0x2a1a08), cell: 'matte', W: TW });
        }
      }
    },
    // 운동화(낮은 목) / 하이탑(high): 천 갑피 + 끈 + 앞코·뒤축 다른 색 + 두꺼운 흰 중창 + 얇은 고무 밑창
    sneakers(B, look, it, lod) {
      const M = bindPose().M, c = col(it.color), lo = lod > 0, mid = col(it.sole !== undefined ? it.sole : 0xf1f1ec), out = col(it.out !== undefined ? it.out : 0x3a3a38);
      const c2 = it.color2 !== undefined ? col(it.color2) : col(it.color, 0.86), c0 = it.high ? 0.25 : 0.355, cell = it.cell || 'sneak';
      for (const [s, k] of SIDES) {
        const shaft = [[c0, 0.057, 0.056, 0.066, 0, -0.004], [c0 + 0.025, 0.054, 0.054, 0.063, 0, -0.004]].concat([[0.3, 0.05, 0.05, 0.056, 0, -0.002], [0.38, 0.048, 0.051, 0.054, 0, 0.002], [0.44, 0.047, 0.057, 0.057, 0, 0.008]].filter((r) => r[0] > c0 + 0.03));
        tube(B, shaft, { mat: M['knee' + k], dir: -1, seg: lo ? 9 : 16, step: lo ? 0.13 : 0.03, col: c, cell, hem0: lo ? 0 : 0.014, v0: it.high ? 0.95 : 0.6, v1: 0.42, u0: 0,
          W: (q) => chainW(q, [[0, 'knee' + k], [0.405, 'foot' + k, 0.035]]) });
        const Mf = M['foot' + k].clone().multiply(_m4.makeRotationX(-Math.PI / 2));
        const FOOT = [[-0.085, 0.032, 0.036, 0.022, 0, -0.03], [-0.06, 0.039, 0.062, 0.03, 0, -0.03], [-0.02, 0.044, 0.064, 0.032, 0, -0.03], [0.02, 0.047, 0.052, 0.032, 0, -0.03],
          [0.07, 0.051, 0.036, 0.032, 0, -0.03], [0.12, 0.053, 0.028, 0.03, 0, -0.032], [0.17, 0.049, 0.022, 0.028, 0, -0.036], [0.208, 0.037, 0.017, 0.022, 0, -0.04]];
        tube(B, FOOT, { mat: Mf, dir: -1, seg: lo ? 9 : 14, step: lo ? 0.1 : 0.027, ex: 2.5, col: lo ? c : (q) => (q > 0.15 || q < -0.07 ? c2 : c), cell, cap0: 0.012, cap1: 0.016, v0: 0.42, v1: 0.0, u0: 0,
          W: (q) => chainW(q, [[0, 'foot' + k], [0.11, 'toe' + k, 0.025]]) });
        tube(B, FOOT.map((r) => [r[0], r[1] + 0.008, 0.0145, 0.0145, 0, -0.0655]), { mat: Mf, dir: -1, seg: lo ? 8 : 14, step: lo ? 0.1 : 0.025, ex: 5, col: mid, cell: it.soleCell || 'matte', cap0: 0.012, cap1: 0.014,
          W: (q) => chainW(q, [[0, 'foot' + k], [0.11, 'toe' + k, 0.025]]) });
        if (!lo) tube(B, FOOT.map((r) => [r[0], r[1] + 0.006, 0.0032, 0.0032, 0, -0.0818]), { mat: Mf, dir: -1, seg: 14, step: 0.03, ex: 5, col: out, cell: 'sole', cap0: 0.01, cap1: 0.012,
          W: (q) => chainW(q, [[0, 'foot' + k], [0.11, 'toe' + k, 0.025]]) });
      }
    },
  };
  // ---------- 모자 (머리 뼈에 붙는 단단한 메시 — 헬멧을 쓰면 숨김) ----------
  //  머리 덮개: 단위구 방위각 a(0 = 정면), 경계 line(a) 위를 off(t, a)만큼 띄워 덮는다 (t: 0 정수리 → 1 경계)
  function headShell(B, o) {
    const AN = o.AN || 32, RN = o.RN || 10, hb = B.n, t0 = o.t0 || 0;
    for (let i = 0; i <= RN; i++) for (let j = 0; j <= AN; j++) {
      const a = -Math.PI + j / AN * TAU, t = lerp(t0, 1, i / RN), line = o.line(a);
      const uy = lerp(1, line, Math.pow(t, 0.85)), cb = Math.sqrt(Math.max(0, 1 - uy * uy)), ux = Math.sin(a) * cb, uz = Math.cos(a) * cb;
      headPoint(ux, uy, uz, _v); const dx = _v.x - HC[0], dy = _v.y - HC[1], dz = _v.z - HC[2], dl = Math.hypot(dx, dy, dz), th = o.off(t, a);
      _v.set(_v.x + dx / dl * th, _v.y + dy / dl * th, _v.z + dz / dl * th);
      if (o.shape) o.shape(_v, t, a);
      const uv = cellUV(o.cell, j / AN, 1 - t);
      B.vert(_v.x, _v.y, _v.z, typeof o.col === 'function' ? o.col(t, a) : o.col, uv[0], uv[1], [[BI.head, 1]]);
    }
    for (let i = 0; i < RN; i++) for (let j = 0; j < AN; j++) { const a = hb + i * (AN + 1) + j, b2 = a + AN + 1; B.I.push(a, b2, a + 1, a + 1, b2, b2 + 1); }
    for (let i = 0; i <= RN; i++) B.seam.push([hb + i * (AN + 1), hb + i * (AN + 1) + AN]);
    return hb;
  }
  // v42 머리 덮개 위 한 점 (headShell 과 같은 계산 · shape 없음): line · t · 방위각 a · 띄움 off → out (+ 바깥 법선 _hn)
  const _hn = new THREE.Vector3();
  function shellAt(line, t, a, off, out) {
    const uy = lerp(1, line(a), Math.pow(t, 0.85)), cb = Math.sqrt(Math.max(0, 1 - uy * uy));
    headPoint(Math.sin(a) * cb, uy, Math.cos(a) * cb, out); _hn.set(out.x - HC[0], out.y - HC[1], out.z - HC[2]).normalize();
    return out.addScaledVector(_hn, off);
  }
  // v42 폭신한 털 뭉치: 방금 만든 정점(i0 ~ B.n)을 가운데 c 에서 털 다발처럼 울퉁불퉁 밀어냄 (방향의 사인 잡음 — 같은 자리 정점은 같은 값이라 이음매가 벌어지지 않음)
  function fluffy(B, i0, c, amp) {
    const P = B.P;
    for (let i = i0; i < B.n; i++) {
      const dx = P[i * 3] - c[0], dy = P[i * 3 + 1] - c[1], dz = P[i * 3 + 2] - c[2], l = Math.hypot(dx, dy, dz) || 1, x = dx / l, y = dy / l, z = dz / l;
      const n = Math.sin(x * 7.3 + y * 2.1 + 0.7) * Math.sin(y * 6.1 - z * 1.7 + 1.9) + 0.6 * Math.sin(z * 8.7 + x * 3.3 + 2.6) * Math.sin(x * 5.2 - y * 4.4), f = 1 + amp * (0.35 + 0.5 * n);
      P[i * 3] = c[0] + dx * f; P[i * 3 + 1] = c[1] + dy * f; P[i * 3 + 2] = c[2] + dz * f;
    }
  }
  // 경계 위의 점 (챙의 안쪽 가장자리)
  function shellEdge(o, a, out) {
    const line = o.line(a), uy = line, cb = Math.sqrt(Math.max(0, 1 - uy * uy));
    headPoint(Math.sin(a) * cb, uy, Math.cos(a) * cb, out); const dx = out.x - HC[0], dy = out.y - HC[1], dz = out.z - HC[2], dl = Math.hypot(dx, dy, dz), th = o.off(1, a);
    out.set(out.x + dx / dl * th, out.y + dy / dl * th, out.z + dz / dl * th); if (o.shape) o.shape(out, 1, a);
    return out;
  }
  // 챙: a0~a1 각도 범위, 폭 w(a), 처짐 droop(f). 위·아래 면 + 바깥 테두리
  function brim(B, o, a0, a1, n, w, droop, c, cell, th = 0.0035) {
    const base = B.n, P = new THREE.Vector3(), rows = [];
    for (let j = 0; j <= n; j++) {
      const a = lerp(a0, a1, j / n); shellEdge(o, a, P);
      const hx = Math.sin(a), hz = Math.cos(a), W = w(a), ring = [];
      for (const [f, dy] of [[0, th], [1, th], [1, -th], [0, -th]]) {
        const x = P.x + hx * W * f, z = P.z + hz * W * f, y = P.y - droop(f, a) * W + dy;
        const uv = cellUV(cell, j / n, f * 0.3 + (dy < 0 ? 0.5 : 0));
        ring.push(B.vert(x, y, z, dy < 0 ? [c[0] * 0.75, c[1] * 0.75, c[2] * 0.75] : c, uv[0], uv[1], [[BI.head, 1]]));
      }
      rows.push(ring);
    }
    for (let j = 0; j < n; j++) for (let k = 0; k < 3; k++) {
      const a = rows[j][k], b = rows[j][k + 1], c2 = rows[j + 1][k + 1], d = rows[j + 1][k];
      B.I.push(a, b, d, b, c2, d);
    }
    return base;
  }
  const HAT_LINES = {
    beanie: (a) => { const t = Math.abs(a); return t < 0.6 ? 0.42 : t < 1.6 ? lerp(0.42, 0.18, sstep(0.6, 1.5, t)) : lerp(0.18, -0.06, sstep(1.6, 2.6, t)); },
    cap: (a) => { const t = Math.abs(a); return t < 0.7 ? 0.5 : t < 1.7 ? lerp(0.5, 0.3, sstep(0.7, 1.6, t)) : lerp(0.3, 0.14, sstep(1.7, 2.7, t)); },
    boonie: (a) => { const t = Math.abs(a); return t < 0.8 ? 0.4 : lerp(0.4, 0.16, sstep(0.8, 2.6, t)); },
    band: (a) => { const t = Math.abs(a); return t < 0.8 ? 0.47 : t < 1.8 ? lerp(0.47, 0.24, sstep(0.8, 1.7, t)) : lerp(0.24, -0.16, sstep(1.8, 2.8, t)); },
    beret: (a) => { const t = Math.abs(a); return t < 0.9 ? 0.5 : lerp(0.5, 0.3, sstep(0.9, 2.6, t)); },
  };
  const HATS = {
    // 비니: 머리 모양을 따라 씌운 니트 + 접어 올린 단
    beanie(B, it) {
      // 옆·윗부분을 둥글게 부풀리고(머리 모양보다 넉넉하게) 정수리는 낮게 눌러 뾰족하지 않게
      const c = col(it.color), cell = it.cell || 'knit', o = { line: HAT_LINES.beanie, cell, col: (t) => (t > 0.76 ? col(it.color, 0.88) : c),
        off: (t) => 0.02 + 0.016 * Math.sin(Math.PI * Math.min(1, t * 1.25)) + (t > 0.76 ? 0.008 : 0), shape: (v, t) => { v.y -= 0.012 * Math.max(0, 1 - t / 0.35); } };
      headShell(B, o);
      // v42 방울: 털 다발이 울퉁불퉁 솟은 폭신한 방울 (예전: 매끈한 공)
      if (it.pom) { const pc = [0, 0.228, -0.004], i0 = B.n; ellipsoid(B, { c: pc, r: [0.029, 0.026, 0.029], ws: 14, hs: 10, cell: 'fleece', W: [[BI.head, 1]], col: col(it.pom) }); fluffy(B, i0, pc, 0.32); }
    },
    // 야구모자: 둥근 정수리(6쪽 박음질 = 캔버스 질감) + 앞챙 + 꼭지 단추
    cap(B, it) {
      const c = col(it.color), cell = it.cell || 'canvas', o = { line: HAT_LINES.cap, cell, col: c, off: (t) => 0.023 + 0.004 * (1 - t) };
      headShell(B, o);
      brim(B, o, -1.05, 1.05, 14, (a) => 0.082 * Math.pow(Math.cos(a * 1.25), 0.6), (f) => 0.12 * f * f, it.brim !== undefined ? col(it.brim) : c, cell);
      ellipsoid(B, { c: [0, 0.219, -0.002], r: [0.011, 0.006, 0.011], ws: 8, hs: 5, cell, W: [[BI.head, 1]], col: it.brim !== undefined ? col(it.brim) : c });
    },
    // 정글모자(부니햇): 낮은 통 + 사방으로 처진 넓은 챙
    boonie(B, it) {
      const c = col(it.color), cell = it.cell || 'canvas', o = { line: HAT_LINES.boonie, cell, col: c, off: (t) => 0.028 + 0.012 * (1 - t), shape: (v, t) => { if (t < 0.3) v.y -= 0.01 * (1 - t / 0.3); } };
      headShell(B, o);
      brim(B, o, -Math.PI, Math.PI, 36, () => 0.068, (f, a) => (0.3 + 0.08 * Math.cos(a * 3)) * f, c, cell, 0.003);
      headShell(B, { line: (a) => HAT_LINES.boonie(a) + 0.05, cell: 'canvas', col: col(it.band !== undefined ? it.band : it.color, it.band !== undefined ? 1 : 0.72), off: () => 0.031, t0: 0.9, RN: 2 });
    },
    // 베레모: 한쪽으로 처진 납작한 천 + 가죽 테 + 앞 배지
    beret(B, it) {
      const c = col(it.color);
      headShell(B, { line: HAT_LINES.beret, cell: 'leather', col: col(0x1d1916), off: () => 0.024, t0: 0.82, RN: 2 });
      ellipsoid(B, { c: [-0.022, 0.172, -0.012], r: [0.108, 0.042, 0.116], rz: 0.24, rx: -0.08, ws: 22, hs: 12, cell: 'fleece', W: [[BI.head, 1]], col: c });
      // 배지: 왼쪽 눈 위 가죽 테에 붙임
      const a = 0.42, uy = 0.56, cb = Math.sqrt(1 - uy * uy); headPoint(Math.sin(a) * cb, uy, Math.cos(a) * cb, _w);
      const nx = _w.x - HC[0], ny = _w.y - HC[1], nz = _w.z - HC[2], nl = Math.hypot(nx, ny, nz);
      ellipsoid(B, { c: [_w.x + nx / nl * 0.029, _w.y + ny / nl * 0.029, _w.z + nz / nl * 0.029], r: [0.009, 0.011, 0.003], ry: a, ws: 10, hs: 6, cell: 'gold', W: [[BI.head, 1]], col: col(it.badge !== undefined ? it.badge : 0xffffff) });
    },
    // 산타 모자(v20 크리스마스): 붉은 니트 몸통 + 두툼한 흰 털 테 + 뒤로 처진 꼬리 + 방울
    //  v42: 털 테는 둥글게 말린 두툼한 단에 털 다발 울퉁불퉁 · 꼬리는 공 여섯 개 대신 굵기가 줄며 꺾여 처지는 매끈한 니트 관 · 폭신한 방울
    //   EXCLUSIVE(rar 8 · SANTA CLAUS): 털 테 위를 두른 금실 줄 · 앞 금 별 장식(가운데 붉은 보석) · 방울 아래 금 종
    santa(B, it) {
      const c = col(it.color), fur = col(it.fur !== undefined ? it.fur : 0xf4f2ee), cell = it.cell || 'knit', HW = [[BI.head, 1]], gold = col(GOLD);
      headShell(B, { line: HAT_LINES.beanie, cell, col: c, off: (t) => 0.024 + 0.016 * Math.sin(Math.PI * Math.min(1, t * 1.25)), shape: (v, t) => { v.y -= 0.01 * Math.max(0, 1 - t / 0.35); } });
      const furL = (a) => HAT_LINES.beanie(a) - 0.015, roll = (t) => Math.sin(Math.PI * clamp((t - 0.74) / 0.26, 0, 1));
      headShell(B, { line: furL, cell: 'fleece', col: (t) => fur.map((v) => v * (0.86 + 0.14 * roll(t))), off: (t, a) => 0.029 + 0.02 * roll(t) + 0.004 * roll(t) * Math.sin(a * 13 + t * 9) * Math.sin(a * 7 - 1.3), t0: 0.74, RN: 6, AN: 40 });
      const bz = (t) => { const u = 1 - t, A = [0, 0.2, -0.008], Bq = [0.004, 0.292, -0.04], C = [0.064, 0.296, -0.15], D = [0.084, 0.19, -0.186]; return [0, 1, 2].map((k) => u * u * u * A[k] + 3 * u * u * t * Bq[k] + 3 * u * t * t * C[k] + t * t * t * D[k]); };
      const TL = []; for (let i = 0; i <= 14; i++) { const t = i / 14, p = bz(t); TL.push([p[0], p[1], p[2], HW, lerp(1, 0.2, Math.pow(t, 0.9))]); }
      rod(B, TL, 0.066, { col: c, cell, seg: 12 });
      const pc = [0.087, 0.163, -0.193], i0 = B.n;
      ellipsoid(B, { c: pc, r: [0.03, 0.03, 0.03], ws: 14, hs: 10, cell: 'fleece', W: HW, col: it.pom !== undefined ? col(it.pom) : fur }); fluffy(B, i0, pc, 0.32);
      if (it.rar >= 8) {
        const ring = []; for (let i = 0; i <= 48; i++) { shellAt(HAT_LINES.beanie, 0.69, -Math.PI + i / 48 * TAU, 0.0305, _w); ring.push([_w.x, _w.y, _w.z, HW]); }
        rod(B, ring, 0.0034, { col: gold, cell: 'metal', seg: 5 });
        shellAt(furL, 0.87, 0, 0.051, _w); const m = facing([_w.x, _w.y, _w.z, _hn.x, _hn.y, _hn.z]);
        for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; ellipsoid(B, { mat: m, c: [Math.sin(a) * 0.0095, Math.cos(a) * 0.0095, 0.002], r: [0.0045, 0.0125, 0.003], rz: -a, ws: 6, hs: 4, col: gold, cell: 'metal', W: HW }); }
        ellipsoid(B, { mat: m, c: [0, 0, 0.0045], r: [0.0062, 0.0062, 0.0042], ws: 8, hs: 5, col: col(0xc8141e), cell: 'gloss', W: HW });
        const bc = [pc[0] + 0.004, pc[1] - 0.047, pc[2] - 0.004];
        rod(B, [[pc[0] + 0.002, pc[1] - 0.02, pc[2], HW], [bc[0], bc[1] + 0.012, bc[2], HW]], 0.0018, { col: gold, cell: 'metal', seg: 4 });
        ellipsoid(B, { c: bc, r: [0.0135, 0.0125, 0.0135], ws: 10, hs: 7, col: gold, cell: 'metal', W: HW });
        ellipsoid(B, { c: [bc[0], bc[1] - 0.008, bc[2]], r: [0.009, 0.0035, 0.009], ws: 8, hs: 4, col: col(0x2a1a08), cell: 'matte', W: HW });
      }
    },
    // 루돌프 머리띠(v20 크리스마스): 머리 위를 넘는 가는 띠 + 양쪽 갈래 뿔
    //  v42: 띠 · 뿔을 공 사슬 대신 매끈한 관으로(정점 약 1/5) · 뿔은 조금 더 도톰한 펠트 · 뿔 옆에 펠트 귀(안쪽 분홍) · 오른쪽에 호랑가시 잎과 빨간 열매 · 작은 금 방울
    antlers(B, it) {
      const bc = col(it.band !== undefined ? it.band : 0x1d1d20), ac = col(it.color), HW = [[BI.head, 1]];
      const band = []; for (let i = 0; i <= 20; i++) { const th = lerp(-1.25, 1.25, i / 20); band.push([Math.sin(th) * 0.088, 0.072 + Math.cos(th) * 0.144, 0.01, HW]); }
      rod(B, band, 0.0115, { col: bc, cell: 'leather', seg: 7 });
      for (const s of [1, -1]) {
        const bx = s * 0.05, by = 0.2, bz = 0.01, P = (x, y, z, f) => [bx + s * x, by + y, bz + z, HW, f];
        const beam = [[0, -0.004, 0, 1], [0.012, 0.03, -0.004, 0.92], [0.026, 0.058, -0.012, 0.82], [0.04, 0.084, -0.022, 0.72], [0.05, 0.108, -0.034, 0.62], [0.056, 0.128, -0.046, 0.5], [0.058, 0.14, -0.053, 0.3]];
        rod(B, beam.map(([x, y, z, f]) => P(x, y, z, f)), 0.0165, { col: ac, cell: 'leather', seg: 9 });
        for (const [k, dx, dy, dz] of [[1, 0.012, 0.06, 0.07], [3, 0.018, 0.066, 0.06]]) { const [x, y, z, f] = beam[k]; rod(B, [P(x, y, z, f * 0.8), P(x + dx * 0.45, y + dy * 0.5, z + dz * 0.42, f * 0.6), P(x + dx, y + dy, z + dz, 0.3)], 0.0165, { col: ac, cell: 'leather', seg: 8 }); }
        // 펠트 귀: 띠 옆에서 바깥 위로 (안쪽 분홍)
        ellipsoid(B, { c: [s * 0.083, 0.165, 0.0], r: [0.011, 0.028, 0.006], rz: -s * 0.95, ry: s * 0.3, ws: 10, hs: 6, col: col(it.color, 1.12), cell: 'fleece', W: HW });
        ellipsoid(B, { c: [s * 0.084, 0.166, 0.0045], r: [0.0062, 0.018, 0.0028], rz: -s * 0.95, ry: s * 0.3, ws: 8, hs: 5, col: col(0xe0b096), cell: 'fleece', W: HW });
      }
      // 호랑가시 장식 (오른쪽 띠 위): 잎 셋 + 빨간 열매 셋 + 작은 금 방울
      const hx = -0.034, hy = 0.207, hz = 0.02, leaf = col(0x1f6b34);
      for (const [a, dx] of [[0.95, 0.012], [-0.95, -0.012], [0.1, 0.0]]) ellipsoid(B, { c: [hx + dx, hy + 0.004 + (a ? 0 : 0.008), hz], r: [0.0062, 0.0165, 0.0022], rz: a, rx: -0.35, ws: 8, hs: 5, col: leaf, cell: 'leather', W: HW });
      for (const [dx, dy] of [[-0.004, 0.0], [0.004, 0.001], [0, -0.006]]) ellipsoid(B, { c: [hx + dx, hy + dy, hz + 0.006], r: [0.0052, 0.0052, 0.0052], ws: 8, hs: 6, col: col(0xc8141e), cell: 'gloss', W: HW });
      ellipsoid(B, { c: [hx + 0.006, hy - 0.016, hz + 0.004], r: [0.0075, 0.007, 0.0075], ws: 8, hs: 6, col: col(GOLD), cell: 'metal', W: HW });
    },
    // 두건: 머리를 감싸 뒤에서 묶음 + 매듭 꼬리 두 가닥
    bandana(B, it) {
      const c = col(it.color), cell = it.cell || 'canvas';
      headShell(B, { line: HAT_LINES.band, cell, col: c, off: (t) => 0.015 + 0.006 * (1 - t) });
      ellipsoid(B, { c: [0, 0.04, -0.104], r: [0.022, 0.02, 0.018], ws: 8, hs: 6, cell, W: [[BI.head, 1]], col: col(it.color, 0.85) });
      for (const s of [1, -1]) ellipsoid(B, { c: [s * 0.018, -0.005, -0.112], r: [0.016, 0.05, 0.006], rz: s * 0.35, rx: 0.25, ws: 8, hs: 6, cell, W: [[BI.head, 1]], col: col(it.color, 0.9) });
    },
  };
  const HATGEO = new Map();
  function hatMesh(id) {
    const it = id && SKINS[id]; if (!it || !HATS[it.kind]) return null;
    let g = HATGEO.get(id);
    if (!g) { const B = new GB(0); HATS[it.kind](B, it); g = B.geometry(); g.boundingSphere = null; g.computeBoundingSphere(); HATGEO.set(id, g); }   // v46 null: geometry() 가 모두 함께 쓰는 BALL 을 넣어 두므로, 비우지 않으면 모자 크기로 덮어써 좁은 시야에서 몸이 사라졌음
    const m = new THREE.Mesh(g, rigidMaterial()); m.castShadow = true;
    return m;
  }
  // ---------- 스킨 표(창고) ----------
  //  slot: 장착 슬롯, kind: 생성기, color 등은 생성기 인수. 새 스킨은 여기에 항목을 더하면 된다
  //  v23 헬멧·가방(gear): 경기에서 주운 헬멧·가방(모든 레벨)의 겉모습만 바꾸는 스킨 — 없으면(null) 기본 모습 (05_models_gear.js)
  const SLOTS = [
    { id: 'hat', name: '모자', optional: true }, { id: 'top', name: '상의' }, { id: 'bottom', name: '하의' },
    { id: 'shoes', name: '신발' }, { id: 'gloves', name: '장갑', optional: true }, { id: 'chute', name: '낙하산' },
    { id: 'helmet', name: '헬멧', optional: true, gear: true }, { id: 'pack', name: '가방', optional: true, gear: true },
    // v23 근접 무기 스킨(모양이 바뀜, 05_models_mskin.js) — 창고에서는 '근접 무기' 탭 하나에 무기별 작은 탭으로 묶음
    { id: 'm_knife', name: '식칼', optional: true, melee: 'knife' }, { id: 'm_machete', name: '마체테', optional: true, melee: 'machete' },
    { id: 'm_pan', name: '프라이팬', optional: true, melee: 'pan' }, { id: 'm_crowbar', name: '쇠지렛대', optional: true, melee: 'crowbar' },
    // v26 투척 무기·회복 아이템 스킨(모양이 바뀜, 05_models_iskin.js) — 창고에서는 '투척 무기'·'회복 아이템' 탭에 아이템별 작은 탭
    ...[['frag', '세열 수류탄'], ['smoke', '연막탄'], ['molotov', '화염병'], ['flash', '섬광탄'], ['impact', '충격 수류탄'], ['zonegren', '자기장 수류탄']].map(([k, n]) => ({ id: 't_' + k, name: n, optional: true, item: k, grp: 'throw' })),
    ...[['bandage', '붕대'], ['firstaid', '구급상자'], ['medkit', '의료 키트'], ['drink', '에너지 드링크'], ['pills', '진통제']].map(([k, n]) => ({ id: 'h_' + k, name: n, optional: true, item: k, grp: 'heal' })),
  ];
  const SKINS = {
    top_basic: { slot: 'top', name: '기본 티셔츠', desc: '면 반팔 티셔츠', kind: 'tee', color: 0x6b7067 },
    bottom_basic: { slot: 'bottom', name: '기본 카고 바지', desc: '주머니가 달린 작업 바지', kind: 'cargo', color: 0x4f523f, belt: 0x2b2722 },
    shoes_basic: { slot: 'shoes', name: '기본 전투화', desc: '끈으로 묶는 가죽 부츠', kind: 'boots', color: 0x4b3a2a, sole: 0x24211d },
    chute_basic: { slot: 'chute', name: '기본 낙하산', desc: '올리브·모래색 사각 낙하산', kind: 'ramair', colors: [0x55603f, 0xa48d68] },
  };
  const DEFAULT_LOOK = { hat: null, top: 'top_basic', bottom: 'bottom_basic', shoes: 'shoes_basic', gloves: null, chute: 'chute_basic', helmet: null, pack: null, m_knife: null, m_machete: null, m_pan: null, m_crowbar: null };
  for (const s of SLOTS) if (s.item) DEFAULT_LOOK[s.id] = null;   // v26 투척·회복 스킨 칸
  // 사람마다 다른 몸(스킨 아님): 피부·머리 모양·머리 색·수염·눈 색
  const TONES = [0xf1c9a5, 0xe0ac86, 0xc98f6b, 0xa8714f, 0x7d5034, 0x5a3825];
  const HAIR_COLORS = [0x15110e, 0x2a2019, 0x3d2b1d, 0x5a3e26, 0x8a6a45, 0x6d6862];
  const EYES = [0x3a2a1e, 0x4a3524, 0x2f4a5e, 0x45563a];
  const PLAYER_BODY = { tone: 0xe0ac86, hair: 'short', hairColor: 0x2a2019, beard: 'none', eye: 0x4a3524 };
  // 봇 얼굴: 고정된 14가지 중에서 고른다 (조합마다 지오메트리를 새로 만들면 봇 99명일 때 메모리가 수십 MB)
  const BOT_BODIES = (() => {
    const R = mulberry32(777), out = [];
    for (let i = 0; i < 14; i++) out.push({ tone: TONES[i % TONES.length], hair: ['buzz', 'short', 'crew', 'short', 'crew', 'buzz', 'short'][i % 7], hairColor: HAIR_COLORS[Math.floor(R() * HAIR_COLORS.length)],
      beard: ['none', 'stubble', 'none', 'beard', 'stubble', 'none', 'none'][(i * 3) % 7], eye: EYES[Math.floor(R() * EYES.length)] });
    return out;
  })();
  // 초대규모 1부: 봇은 사실 얼굴의 출발 얼굴(04_body_head.js Face.botBodies)에서 — 난수는 예전처럼 한 번만 씀
  function randomBody(r) { const R = r || Math.random, L = typeof Face !== 'undefined' ? Face.botBodies() : BOT_BODIES; return L[Math.floor(R() * L.length) % L.length]; }
  // 장착 정보 정리: 없는 스킨·잘못된 슬롯은 기본값으로
  function normEquip(eq) {
    const out = Object.assign({}, DEFAULT_LOOK);
    if (eq && typeof eq === 'object') for (const sl of SLOTS) { const v = eq[sl.id]; if (v === null && sl.optional) out[sl.id] = null; else if (v && SKINS[v] && SKINS[v].slot === sl.id) out[sl.id] = v; }
    return out;
  }
  // 몸 값 검사: 파티·서버에서 온 값도 거침 (모르는 머리 모양·숫자가 아닌 색은 기본값) — 얼굴 값(sex·reg·sk·fx …)은 Face.norm 이 따로 검사
  const BODY_OK = { tone: (v) => typeof v === 'number' && v >= 0 && v <= 0xffffff, hairColor: (v) => typeof v === 'number' && v >= 0 && v <= 0xffffff, eye: (v) => typeof v === 'number' && v >= 0 && v <= 0xffffff,
    hair: (v) => Object.prototype.hasOwnProperty.call(HAIR_STYLES, v), beard: (v) => v === 'none' || v === 'stubble' || v === 'beard' };
  function makeLook(equip, body) {
    const b = Object.assign({}, body && typeof body === 'object' ? body : {});
    for (const k in BODY_OK) if (k in b && !BODY_OK[k](b[k])) delete b[k];
    return Object.assign({}, PLAYER_BODY, b, normEquip(equip));
  }
  // 모자는 따로 붙는 메시라 지오메트리 열쇠에 넣지 않는다 (모자만 바꿔도 몸 메시 공유)
  const lookKey = (L) => [L.top, L.bottom, L.shoes, L.gloves, L.tone, L.hair, L.hairColor, L.beard, L.eye, L.mannequin ? 'm' : '', L.sex === 'f' ? 'f' : ''].join('|');
  const GEO = new Map();
  const LONG_TOPS = { longsleeve: 1, hoodie: 1, jacket: 1 };
  const isLong = (top) => !!(top.sleeveLong || LONG_TOPS[top.kind]);
  const armFrom = (top) => (top.kind === 'tank' ? 0 : top.sleeve || 0.17);
  function geometry(look, lod) {
    const key = lookKey(look) + '#' + lod;
    let g = GEO.get(key); if (g) return g;
    const B = new GB(lod); useSex(look.sex);
    let top = SKINS[look.top] || SKINS.top_basic, bot = SKINS[look.bottom] || SKINS.bottom_basic, sh = SKINS[look.shoes] || SKINS.shoes_basic;
    if (look.mannequin) { top = Object.assign({}, SKINS.top_basic, { color: 0xbda27c }); bot = Object.assign({}, SKINS.bottom_basic, { color: 0xa88f6a, belt: 0x6e5c45 }); sh = Object.assign({}, SKINS.shoes_basic, { color: 0x6a5842, sole: 0x3a3128 }); }
    buildHead(B, look, lod); buildNeck(B, look, lod); const headI = B.I.length;   // headI: 머리·머리카락·수염·목 색인 끝 (가까운 사실 얼굴이 이 앞을 숨기고 목까지 그림 — 04_body_head.js)
    if (!isLong(top)) buildArmsSkin(B, look, lod, armFrom(top));
    buildHands(B, look, lod); const handI = B.I.length;   // [headI, handI): 팔 피부·손 (가까운 사실 몸이 숨김 — 04_body_real.js)
    (TOPS[top.kind] || TOPS.tee)(B, look, top, lod); decorate(B, top, lod, false);
    (BOTTOMS[bot.kind] || BOTTOMS.cargo)(B, look, bot, lod);
    if (bot.kind === 'shorts') buildLegsSkin(B, look, lod, 0.27);
    (SHOES[sh.kind] || SHOES.boots)(B, look, sh, lod);
    if (!lod) { if (bot.deco) for (const k of bot.deco) if (BDECO[k]) BDECO[k](B, bot); if (sh.deco) for (const k of sh.deco) if (BDECO[k]) BDECO[k](B, sh); }   // v46 바지 · 신발 입체 장식 (04_body_ny.js)
    useSex('m'); g = B.geometry(); g.userData.verts = B.n; g.userData.headI = headI; g.userData.handI = handI; g.userData.cuts = B.cuts; g.userData.spec = B.spec; g.userData.armFrom = isLong(top) ? 0.5 : armFrom(top); GEO.set(key, g);
    return g;
  }
  // 1인칭 팔: 소매·팔 피부·손만 (같은 뼈대 번호)
  function armsGeometry(look) {
    const key = lookKey(look) + '#arms';
    let g = GEO.get(key); if (g) return g;
    const B = new GB(0), top = SKINS[look.top] || SKINS.top_basic; useSex(look.sex);
    if (!isLong(top)) buildArmsSkin(B, look, 0, armFrom(top));
    buildHands(B, look, 0); const handI = B.I.length;
    (TOPS[top.kind] || TOPS.tee)(B, look, top, 0, true); decorate(B, top, 0, true);
    useSex('m'); g = B.geometry(); g.userData.headI = 0; g.userData.handI = handI; g.userData.cuts = B.cuts; g.userData.spec = B.spec; g.userData.armFrom = isLong(top) ? 0.5 : armFrom(top); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.2, 0), 3); GEO.set(key, g);
    return g;
  }
  const BDECO = {};
  // 뒤 파일(04_body_ny.js)이 장식 · 모자 · 바지 종류를 더할 때 쓰는 도구
  const kit = { EXT, CELL, DECO, BDECO, HATS, BOTTOMS, HAT_LINES, GOLD, LEN, GB, tube, ellipsoid, rbox, rod, sheet, grid, soft, torsoBand, armBand, facing, lift, onLine, lampC, lampUV, col, TP, FR, torsoW, chainW, legW, one, pants, belt, headShell, shellAt, hn: _hn, brim, shellEdge, fluffy, cellUV, bindPose, headPoint, HC, BI, SIDES, armK, sleeveW, PAD };
  const IDENT = new THREE.Matrix4();
  // 캐릭터 한 명분: 뼈대 + 메시(가까이/멀리) — 지오메트리·재질은 공유
  function instance(look) {
    const { B, list } = makeBones(false);
    const skel = new THREE.Skeleton(list, bindPose().inv), mat = material();
    const hi = new THREE.SkinnedMesh(geometry(look, 0), mat), lo = new THREE.SkinnedMesh(geometry(look, 1), mat);
    for (const m of [hi, lo]) { m.bind(skel, IDENT); m.castShadow = true; m.receiveShadow = false; }
    lo.visible = false;
    return { B, list, skel, hi, lo };
  }
  function armsInstance(look) {
    const { B, list } = makeBones(false);
    const skel = new THREE.Skeleton(list, bindPose().inv), m = new THREE.SkinnedMesh(armsGeometry(look), material());
    m.bind(skel, IDENT); m.castShadow = false; m.frustumCulled = false;
    return { B, list, skel, mesh: m };
  }
  return { kit, DEF, BALL, BI, REST, LEN, SIDES, SLOTS, SKINS, DEFAULT_LOOK, PLAYER_BODY, TONES, makeLook, normEquip, randomBody, lookKey, geometry, armsGeometry, instance, armsInstance, material, rigidMaterial, hatMesh, bindPose, headPoint, decoGeo, decoSurf, collarGeo, HC, HAIRLINE, cellUV,
    get atlas() { return ATLAS; }, get emissive() { return EMI; }, get cache() { return GEO; }, fogMax: FOGMAX, charFog, farColor, NECK: NECK_M, neckOf: (sex) => SEXP[sex === 'f' ? 'f' : 'm'].NECK };
})();
