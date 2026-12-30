// ============================================================
// 02_world_kd.js — v32 칼덴 섬 개편 (1×1km · 아이언리지와 합침)
//  MAPS.kalden.v2 === 'kalden' 일 때 generateWorld 가 v2 경로(02_world_v2.js)를 타면서 아래 함수로 바꿔 부른다
//  · 지형(자체 설계): 북서 칼덴 산맥(주봉 이글피크 114m · 꼭대기 눈) · 남쪽 지맥 · 남서 애쉬힐 구릉 · 동쪽 그레이혼 고원(평평한 탁상지)
//    · 산자락 거울 호수에서 시작해 섬 가운데를 굽이쳐 남쪽 바다로 나가는 강(아래로 갈수록 넓어짐) · 북쪽 해안 절벽 · 남·동쪽 모래사장과 모래 언덕
//    · 동쪽 솔트베이 만 · 남서 스톰케이프 곶 · 바다의 작은 바위섬·돌기둥
//  · 높이는 높이맵 칸(2.5m)마다 한 번만 계산해 두고(prep) 칸 사이는 보간 → 도로·지역·식생 계산이 몇 배 빠르다
//  · 도로는 v2 A*(경사·강 비용, 기존 도로 재사용 → T자 합류) — 예전 직선 최소신장트리 도로처럼 서로 엇갈려 꼬이지 않는다
// ============================================================
const KD_NAMES = {
  city: ['벨라포트 시'], military: ['그레이혼 기지'], docks: ['솔트베이 부두'], radar: ['이글피크 레이더'], quarry: ['슬레이트 채석장'],
  castle: ['애쉬힐 성터'], lighthouse: ['스톰케이프 등대'], farm: ['앰버밸리 농장'], depot: ['리버게이트 창고'],
  village: ['미러레이크 마을', '윌로브룩', '하이스톤', '코브엔드'],
};
// 꺾은선 → Chaikin 곡선 (점: [x, z, 값…])
function kdChaikin(P, n) {
  for (let k = 0; k < n; k++) {
    const o = [P[0]];
    for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; o.push(a.map((v, j) => v * 0.75 + b[j] * 0.25), a.map((v, j) => v * 0.25 + b[j] * 0.75)); }
    o.push(P[P.length - 1]); P = o;
  }
  return P;
}
// 꺾은선 거리 질의 도구: 가장 가까운 점까지 거리 d · 전체 길이 비율 t · 꼭짓점 값(세 번째 원소)의 보간 v
function kdPoly(P, pad) {
  const S = []; let acc = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-6, L = Math.sqrt(l2);
    S.push([ax, az, dx, dz, l2, L, acc, P[i][2] || 0, P[i + 1][2] || 0]); acc += L;
    x0 = Math.min(x0, ax, bx); x1 = Math.max(x1, ax, bx); z0 = Math.min(z0, az, bz); z1 = Math.max(z1, az, bz);
  }
  const q = { d: 1e9, t: 0, v: 0 };
  return {
    S, tot: acc, x0: x0 - pad, x1: x1 + pad, z0: z0 - pad, z1: z1 + pad,
    near(x, z) {
      if (x < this.x0 || x > this.x1 || z < this.z0 || z > this.z1) { q.d = 1e9; return q; }
      let best = 1e18, bt = 0, bv = 0;
      for (const s of S) {
        let t = ((x - s[0]) * s[2] + (z - s[1]) * s[3]) / s[4]; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = x - s[0] - s[2] * t, ez = z - s[1] - s[3] * t, d2 = ex * ex + ez * ez;
        if (d2 < best) { best = d2; bt = (s[6] + s[5] * t) / acc; bv = s[7] + (s[8] - s[7]) * t; }
      }
      q.d = Math.sqrt(best); q.t = bt; q.v = bv; return q;
    },
  };
}

// ---------- 거시 지형 ----------
function kdLayout(K) {
  const { rng } = K, H = HALF;
  const nC = makeNoise(rng), nR = makeNoise(rng), nH = makeNoise(rng), nF = makeNoise(rng), nD = makeNoise(rng);
  Object.assign(K, { nC, nR, nH, nF, nD, KD: true });
  // 해안선: 둥근 사각형 + 잡음(5겹 → 잔 만·곶) + 동쪽 솔트베이 만(안으로 파임) + 남서 스톰케이프 곶(밖으로 튀어나옴)
  const gauss = (x, z, cx, cz, r) => { const dx = x - cx, dz = z - cz; return Math.exp(-(dx * dx + dz * dz) / (r * r)); };
  const shapeD = (x, z) => {
    const wx = x + fbm(nC, x * 0.0021 + 7, z * 0.0021, 3) * 95, wz = z + fbm(nC, x * 0.0021, z * 0.0021 - 5, 3) * 95;   // 해안선 비틀기
    return Math.max(Math.abs(wx), Math.abs(wz)) * 0.35 + Math.hypot(wx, wz) * 0.65 + fbm(nC, x * 2.6 / SIZE + 3.1, z * 2.6 / SIZE - 1.7, 5) * H * 0.3 + fbm(nC, x * 0.03, z * 0.03, 2) * 7
      + 210 * gauss(x, z, H * 0.82, -H * 0.74, 120)    // 북동 솔트베이 만
      + 130 * gauss(x, z, H * 0.92, H * 0.3, 85)       // 동쪽 작은 만
      + 110 * gauss(x, z, -H * 0.15, -H * 0.92, 95)    // 북쪽 후미
      - 95 * gauss(x, z, -H * 0.8, H * 0.8, 120)       // 남서 스톰케이프 곶
      - 60 * gauss(x, z, H * 0.55, H * 0.95, 90);      // 남동 모래 곶
  };
  const edgeF = (x, z) => sstep(H * 0.74, H * 0.93, shapeD(x, z));
  // 모래사장: 남·동쪽 해안 (북쪽 산 해안은 절벽·바위)
  const beachM = (x, z) => sstep(-0.25, 0.3, (z / H) * 0.85 + (x / H) * 0.35 + fbm(nD, x * 0.004, z * 0.004, 2) * 0.5);
  // 산맥: [x, z, 꼭대기 높이] 꺾은선 · hw: 산기슭까지 반폭
  const RID = [
    { pts: [[-470, -350, 26], [-360, -300, 82], [-252, -296, 114], [-160, -262, 86], [-80, -300, 64], [10, -338, 34]], hw: 170 },   // 칼덴 산맥 (주봉 이글피크)
    { pts: [[-252, -296, 96], [-262, -205, 70], [-250, -120, 38]], hw: 120 },                                                     // 남쪽 지맥 (농장 골짜기 서쪽 벽)
    { pts: [[-410, 150, 14], [-325, 192, 40], [-255, 232, 38], [-205, 300, 14]], hw: 108 },                                       // 남서 애쉬힐 구릉
  ].map((r) => Object.assign(r, { P: kdPoly(r.pts, r.hw * 1.5) }));
  // 강: 거울 호수 → 남쪽 바다 (위에서 아래로 폭 6.5 → 13m)
  const LAKE = { x: 40, z: -252, r: 70 };
  const RP = kdChaikin([[40, -252], [72, -178], [62, -98], [76, -22], [118, 46], [92, 128], [126, 212], [104, 296], [138, 382], [150, 470], [160, 560]], 3);
  const RIV = kdPoly(RP, 60), river = { w: 10, poly: RP };
  // 고원(그레이혼 기지): 타원 탁상지 · 남쪽은 완만한 비탈(도로가 오르는 쪽)
  const PLT = { x: 232, z: -190, rx: 118, rz: 92, top: 24 };
  // 바다의 바위섬·돌기둥 [x, z, 반경, 높이]
  const ISL = [[-150, -488, 24, 8], [470, 215, 26, 6], [-492, 180, 20, 7], [320, 488, 18, 5], [-70, -476, 9, 17], [-318, -468, 8, 19], [-470, -60, 7, 14], [488, -230, 10, 12]];
  // 칸(2.5m) 단위 미리 계산 결과 (prep 뒤에 채워짐)
  let RH = null, RD = null, MW = null;
  const N = HF_N, R = HF_RES;
  const grid = (A, x, z) => {
    let gx = (x + H) / R, gz = (z + H) / R; gx = gx < 0 ? 0 : gx > N - 1.001 ? N - 1.001 : gx; gz = gz < 0 ? 0 : gz > N - 1.001 ? N - 1.001 : gz;
    const i = gx | 0, j = gz | 0, fx = gx - i, fz = gz - j, k = j * N + i;
    return (A[k] * (1 - fx) + A[k + 1] * fx) * (1 - fz) + (A[k + N] * (1 - fx) + A[k + N + 1] * fx) * fz;
  };
  // 정확한 계산 (prep 전·칸 밖)
  const rivExact = (x, z) => { const q = RIV.near(x, z); if (q.d > 1e8) return 1e4; return q.d * 10 / lerp(6.5, 13, q.t); };   // 정규화 거리: 본류 폭 10m 기준
  let lastW = 0;
  const ridgeExact = (x, z) => {
    let hB = 0; lastW = 0;
    const wx = x + fbm(nD, x * 0.006, z * 0.006, 2) * 38, wz = z + fbm(nD, x * 0.006 + 9, z * 0.006 - 4, 2) * 38;   // 산기슭을 비틀어 직선 능선을 감춘다
    for (const r of RID) {
      const q = r.P.near(wx, wz); if (q.d >= r.hw) continue;
      const v = 1 - q.d / r.hw, prof = v * v * (3 - 2 * v);
      const rid = 1 - Math.abs(fbm(nR, x * 0.0105, z * 0.0105, 4)) * 1.6;                 // 갈래 능선·골짜기 (산비탈의 주름)
      const rid2 = 1 - Math.abs(fbm(nR, x * 0.034 + 4.3, z * 0.034 - 1.7, 3)) * 2;        // 잔 능선·도랑
      const peak = 0.8 + 0.2 * Math.sin(q.t * 23 + r.hw) * Math.sin(q.t * 7.3);            // 봉우리·안부
      const hh = q.v * peak * Math.pow(prof, 1.15) * (0.64 + 0.36 * clamp(rid, -0.4, 1)) + prof * (clamp(rid, -1, 1) * 9 + clamp(rid2, -1, 1) * 3.2) * Math.min(1, q.v / 40);
      if (hh > hB) hB = hh; if (prof > lastW) lastW = prof;
    }
    return hB;
  };
  function rawExact(x, z) {
    // 넓은 기복 + 구릉(군데군데) + 작은 기복
    const hm = sstep(-0.1, 0.35, fbm(nH, x * 0.0022 + 5, z * 0.0022, 2));
    let h = 4.5 + fbm(K.n1, x * 0.0032, z * 0.0032, 5) * 7 + Math.max(0, fbm(nH, x * 0.0065, z * 0.0065, 4)) * 17 * hm + fbm(K.n2, x * 0.025, z * 0.025, 3) * 1.2;
    h = Math.max(h, 1.8);
    // 강 골짜기: 강 쪽으로 낮아진다 (산 속에서는 좁은 협곡)
    const rd = rivExact(x, z), mh = ridgeExact(x, z), mw = lastW;
    const vk = sstep(10 + 16, 10 + lerp(150, 60, mw), rd);
    h = lerp(Math.min(h, 3.4), h, vk);
    if (mh > 0) h += mh * lerp(0.25, 1, vk);
    // 고원: 평평한 윗면 + 가파른 둘레(남쪽은 완만)
    { const dx = (x - PLT.x) / PLT.rx, dz = (z - PLT.z) / PLT.rz, e = Math.hypot(dx, dz) + fbm(nD, x * 0.02, z * 0.02, 2) * 0.07, soft = dz > 0 ? clamp(dz * 1.6, 0, 1) : 0;
      const ph = PLT.top * sstep(lerp(1.2, 1.85, soft), 0.96, e); if (ph > h) h = lerp(h, ph, sstep(0, 3, ph - h + 1)); }
    // 거울 호수: 들쭉날쭉한 호숫가
    { const dx = x - LAKE.x, dz = z - LAKE.z, ld = Math.hypot(dx * 0.82 + dz * 0.3, dz * 1.12 - dx * 0.2) / (1 + 0.38 * fbm(nD, x * 0.014 + 3, z * 0.014, 3)); if (ld < LAKE.r + 45) h = lerp(h, -4.5, sstep(LAKE.r + 38, LAKE.r * 0.6, ld)); }
    // 바다: 남·동쪽은 낮은 모래사장(+모래 언덕) 뒤로 완만히, 북쪽은 산이 그대로 바다에 떨어져 절벽
    const e = edgeF(x, z);
    if (e > 0) {
      const bm = beachM(x, z), dune = Math.max(0, fbm(nD, x * 0.028, z * 0.05, 3)) * 3.2 * sstep(0.02, 0.12, e) * sstep(0.42, 0.2, e);
      h = lerp(h, 1.7 + dune, bm * sstep(0, 0.34, e));
      h = lerp(h, -9, lerp(sstep(0.16, 0.42, e), Math.pow(sstep(0.22 * bm, 1, e), 1.25), bm));   // 모래사장 없는 해안(북쪽)은 짧은 거리에 떨어지는 절벽
    }
    // 바위섬·돌기둥
    for (const [ix, iz, ir, ih] of ISL) { const d = Math.hypot(x - ix, z - iz) * (1 + 0.25 * fbm(nR, x * 0.05, z * 0.05, 2)); if (d < ir) { const v = 1 - d / ir, hh = -6 + (ih + 6) * (ir < 12 ? Math.pow(v, 0.35) : v * v * (3 - 2 * v)); if (hh > h) h = hh; } }
    return Math.max(h, -9);
  }
  // 칸마다 한 번 계산 (generateWorld 가 await K.prep 으로 부름 · 로딩 화면이 멈추지 않게 몇 줄마다 쉰다)
  K.prep = async (yieldUI) => {
    const A = new Float32Array(N * N), B = new Float32Array(N * N), C = new Float32Array(N * N);
    for (let j = 0; j < N; j++) {
      const z = -H + j * R;
      for (let i = 0; i < N; i++) { const x = -H + i * R, k = j * N + i; B[k] = rivExact(x, z); ridgeExact(x, z); C[k] = lastW; A[k] = rawExact(x, z); }
      if (j % 50 === 49) await yieldUI(0.06 + 0.08 * j / N, '지형 설계', { rows: 0 });
    }
    RH = A; RD = B; MW = C;
  };
  const inGrid = (x, z) => x >= -H && x <= H && z >= -H && z <= H;
  const riverDist = (x, z) => (RD && inGrid(x, z) ? grid(RD, x, z) : rivExact(x, z));
  const mountW = (x, z) => { if (MW && inGrid(x, z)) return grid(MW, x, z); ridgeExact(x, z); return lastW; };
  const rawH = (x, z) => (RH && inGrid(x, z) ? grid(RH, x, z) : rawExact(x, z));
  const rangeH = (x, z) => ridgeExact(x, z);
  const lakes = [LAKE];
  K.kdPlateau = PLT; K.kdIslets = ISL; K.beachM = beachM;
  Object.assign(K, { edgeF, river, riverDist, mountW, rangeH, rawH, lakes, ranges: [] });
  return { riverDist, edgeF, mountW, river, lakes, ranges: [] };
}

// ---------- 지역 배치: 설계한 자리 근처에서 조건에 맞는 곳 ----------
function kdPlacePois(K) {
  const { w, R, rng } = K;
  //  [종류, 반경, 등급, x, z, 추가]
  const S = [
    ['military', 72, 'top', 232, -196, { kdPlat: true, dropW: 3.2 }],
    ['city', 90, 'high', 244, 92, { dropW: 3.4, sky: true }],   // v36.6 sky: 가운데 고층 건물 중 가장 높은 것 = 들어갈 수 있는 칼덴 타워 (02_world.js buildSky)
    ['radar', 50, 'top', -252, -292, { dropW: 2.2 }],
    ['quarry', 64, 'mid', -150, -160, { dropW: 1.6 }],
    ['docks', 58, 'mid', 385, -45, { coast: true, dropW: 2.2 }],
    ['castle', 54, 'high', -288, 214, { dropW: 2.2 }],
    ['lighthouse', 32, 'mid', -372, 338, { coast: true, dropW: 1.4 }],
    ['farm', 54, 'low', -138, 34, { dropW: 1.6 }],
    ['depot', 34, 'mid', 202, 282, { dropW: 1.4 }],
    ['village', 44, 'low', -12, -112, {}], ['village', 42, 'low', -328, -30, {}], ['village', 42, 'low', -8, 178, {}], ['village', 40, 'low', -60, 318, {}],
  ];
  const ok = (type, x, z, r, o) => {
    if (K.lakes.some((lk) => Math.hypot(x - lk.x, z - lk.z) < lk.r + r + 22)) return null;
    if (K.riverDist(x, z) < r + 20) return null;
    if (w.pois.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + r + 30)) return null;
    if (o.coast) {   // 해안 지역: 가장 가까운 해안 방향을 찾아 중심을 해안에서 r*0.75 안쪽으로
      const h0 = K.rawH(x, z); if (h0 < 1.5 || h0 > 24) return null;
      let best = null;
      const ND = type === 'docks' ? 4 : 24;   // 부두는 축 방향만 (부두 상판이 축정렬로 놓이므로 비스듬하면 땅 위로 뻗는다)
      for (let k = 0; k < ND; k++) { const a = k * TAU / ND, dx = Math.cos(a), dz = Math.sin(a); for (let d = 8; d <= 260; d += 6) if (K.rawH(x + dx * d, z + dz * d) < 0.4) { if (!best || d < best[2]) best = [dx, dz, d]; break; } }
      if (!best) return null;
      const want = r * 0.75, m = best[2] - want, nx = x + best[0] * m, nz = z + best[1] * m;
      if (K.rawH(nx, nz) < 2.2 || K.rawH(nx + best[0] * (want + 50), nz + best[1] * (want + 50)) > -1.2) return null;
      if (K.riverDist(nx, nz) < r + 40) return null;
      return { x: nx, z: nz, seaDir: [best[0], best[1]], shoreD: want };
    }
    for (const [sx, sz] of [[1, 1], [-1, -1], [1, -1], [-1, 1], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]]) if (K.edgeF(x + sx * r * 0.72, z + sz * r * 0.72) > 0.01) return null;
    const mw = K.mountW(x, z);
    if (type === 'radar') return mw > 0.6 ? {} : null;
    if (type === 'castle') return mw > 0.12 ? {} : null;
    if (type !== 'military' && type !== 'quarry' && mw > 0.3) return null;
    // 기울기: 지역 안이 너무 가파르면 평탄화가 절벽을 만든다
    const hs = [K.rawH(x + r * 0.6, z), K.rawH(x - r * 0.6, z), K.rawH(x, z + r * 0.6), K.rawH(x, z - r * 0.6)];
    if (type !== 'radar' && type !== 'castle' && type !== 'quarry' && Math.max(...hs) - Math.min(...hs) > (type === 'military' ? 9 : 14)) return null;
    return {};
  };
  for (const [type, r, tier, ax, az, o0] of S) {
    const o = Object.assign({}, o0); let got = null;
    // 설계 자리부터 둘레로 넓혀 가며 (월드 난수로 조금 흔듦)
    for (let ring = 0; ring <= 6 && !got; ring++) {
      const n = ring ? 10 : 1;
      for (let k = 0; k < n && !got; k++) {
        const a = k * TAU / n + R(0, 0.5), d = ring * 14, x = ax + Math.cos(a) * d + R(-3, 3), z = az + Math.sin(a) * d + R(-3, 3);
        const ex = ok(type, x, z, r, o); if (ex) got = [ex.x !== undefined ? ex.x : x, ex.z !== undefined ? ex.z : z, ex];
      }
    }
    if (!got) { console.warn('칼덴 지역 자리 없음', type); continue; }
    const [x, z, ex] = got; delete ex.x; delete ex.z;
    const hh = K.rawH(x, z);
    const h = o.kdPlat ? K.kdPlateau.top : type === 'castle' || type === 'radar' ? clamp(hh, 3, 400) : clamp(hh, 3, type === 'quarry' ? 70 : o.coast ? 7 : 26);
    const pool = KD_NAMES[type] || [type], used = new Set(w.pois.map((p) => p.name)), names = pool.filter((nm) => !used.has(nm));
    const name = names.length ? names[0] : pool[0] + ' ' + (w.pois.length + 1);
    const p = Object.assign({ type, x, z, r, h, tier, name }, o, ex);
    if (type === 'city') { p.ent = [-1, 0]; p.rx = p.x - p.r * 1.0; p.rz = p.z; }   // 도시: 큰길은 서쪽 격자 가장자리에서 끝난다 (블록을 대각선으로 가로지르지 않게)
    else if (V2_GATED.has(type)) {   // 입구가 있는 특수 지역: 도로는 가장자리 입구(섬 안쪽)에서 끝난다
      let gx = p.seaDir ? -p.seaDir[0] : -p.x, gz = p.seaDir ? -p.seaDir[1] : -p.z; const l = Math.hypot(gx, gz) || 1; gx /= l; gz /= l;
      p.ent = [gx, gz]; p.rx = p.x + gx * r * 1.02; p.rz = p.z + gz * r * 1.02;
    }
    if (type === 'quarry') p.qs = clamp((h - 2) / 4.2, 1.2, 3.3);
    w.pois.push(p);
  }
  void rng;
}

// ---------- 표면 ----------
//  0 풀 · 1 흙 · 2 바위 · 3 모래 · 4 도로 · 5 포장 · 6/7 밭 · 8 숲바닥
function kdParcel(x, z) { const i = Math.floor((x + HALF) / 26), j = Math.floor((z + HALF) / 17), c = (((i * 73856093) ^ (j * 19349663)) >>> 0) % 7; return c < 3 ? 6 : c < 6 ? 7 : 1; }
function kdSurf(K, x, z, h, mw, rdist, carve, road) {
  if (rdist < 4.6 && carve < 0.5) return 4;
  if (h < 1.1 || carve > 0.4) return 3;
  const e = K.edgeF(x, z);
  if (e > 0 && h < 2.6 + K.beachM(x, z) * 1.6) return 3;   // 모래사장·모래 언덕
  for (const p of K.poisNear(x, z)) {
    const d = Math.hypot(x - p.x, z - p.z);
    switch (p.type) {
      case 'quarry': { const pr = p.r * 0.75; if (d < pr + 4) { const u = (1 - d / pr) * 4; return u < 0.2 ? 1 : (Math.floor(u) & 1) ? 1 : 2; } if (d < p.r) return 1; break; }
      case 'farm': if (d < p.r + 58 + fbm(K.nF, x * 0.012, z * 0.012, 2) * 60 && d > 20) return kdParcel(x, z); break;
      case 'village': if (d < p.r * 0.85) return fbm(K.n4, x * 0.08, z * 0.08, 2) > 0.1 ? 1 : 0; break;
      case 'castle': if (d < p.r - 4) return fbm(K.n4, x * 0.1, z * 0.1, 2) > 0 ? 1 : 0; break;
      case 'lighthouse': if (d < p.r) return 1; break;
      case 'radar': if (d < p.r - 6) return 5; break;
      default: if (d < p.r - 4) return 5;
    }
  }
  if (mw > 0.9 + fbm(K.n4, x * 0.02, z * 0.02, 2) * 0.1 && h > 40) return 2;   // 높은 능선 꼭대기만 바위
  if (h > 82) return fbm(K.n4, x * 0.03, z * 0.03, 2) > 0 ? 2 : 1;   // 나무가 자라지 않는 높이: 바위·자갈
  // 숲 / 풀밭 / 덤불 흙
  const f = fbm(K.n4, x * 0.0045, z * 0.0045, 4) + mw * 0.5 + (K.riverDist(x, z) < 60 ? 0.12 : 0);
  if (f > 0.02) return 8;
  return fbm(K.nF, x * 0.02, z * 0.02, 2) > 0.38 ? 1 : 0;
}

// ============================================================
// 그래픽 (칼덴 전용 · 모두 코드로 생성)
//  · 타일 잡음 텍스처 1장(256², 4채널 주기 다름) — 지형·물 무늬
//  · 지형: 비탈은 층리 진 바위 · 높은 곳은 눈(경계는 잡음) · 풀빛 얼룩 · 잔무늬 · 물가는 젖은 색
//  · 물: 높이맵으로 구운 깊이 → 얕은 곳 청록 · 깊은 곳 남색 · 물가 거품 · 움직이는 잔물결(반사광)
//  · 나무 5종(가문비·소나무·참나무·자작나무·고사목): 줄기·가지·잎 뭉치를 정점 색 한 덩어리로. 가까이/멀리 두 단계
//  · 바위(둥근 바위·납작 바위) · 덤불(꽃 덤불) · 쓰러진 통나무 · 카메라 주변 풀·들꽃(품질별, 충돌 없음)
//  · 식생 자리·충돌은 그래픽 품질과 무관 (월드 난수 순서 그대로) — 품질은 풀 반경·나무 상세 거리만 바꾼다
// ============================================================
let KD_NOISE = null;
function kdNoiseTex() {
  if (KD_NOISE) return KD_NOISE;
  const N = 256, d = new Uint8Array(N * N * 4), f = new Float32Array(N * N);
  const lat = (p, seed) => { const a = new Float32Array(p * p); let s = seed | 0 || 1; for (let i = 0; i < a.length; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; a[i] = (s >>> 0) / 4294967296; } return a; };
  const val = (L, p, u, v) => {
    const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, su = fu * fu * (3 - 2 * fu), sv = fv * fv * (3 - 2 * fv);
    const a = (x, y) => L[(((y % p) + p) % p) * p + (((x % p) + p) % p)];
    return lerp(lerp(a(i, j), a(i + 1, j), su), lerp(a(i, j + 1), a(i + 1, j + 1), su), sv);
  };
  const P0 = [4, 8, 16, 32];
  for (let c = 0; c < 4; c++) {
    const Ls = [0, 1, 2].map((o) => lat(P0[c] << o, 977 * (c + 1) + o * 131));
    let mn = 1e9, mx = -1e9;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let s = 0, amp = 0.6, tot = 0;
      for (let o = 0; o < 3; o++) { const p = P0[c] << o; s += val(Ls[o], p, x / N * p, y / N * p) * amp; tot += amp; amp *= 0.5; }
      const v = s / tot; f[y * N + x] = v; if (v < mn) mn = v; if (v > mx) mx = v;
    }
    for (let k = 0; k < N * N; k++) d[k * 4 + c] = Math.round((f[k] - mn) / (mx - mn) * 255);
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return (KD_NOISE = t);
}
// ---------- 지형 재질 ----------
const KD_TERRAIN_GLSL = `
{
  vec2 kp = vKW.xz;
  vec4 kA = texture2D(kdNoise, kp * 0.0045);
  vec4 kB = texture2D(kdNoise, kp * 0.023);
  vec4 kC = texture2D(kdNoise, kp * 0.11);
  vec4 kD = texture2D(kdNoise, kp * 0.47);
  float kNat = vKA, kSl = 1.0 - clamp(normalize(vKN).y, 0.0, 1.0);
  vec3 kc = diffuseColor.rgb;
  kc = mix(kc, kc * vec3(1.12, 1.05, 0.78), smoothstep(0.55, 0.85, kA.r) * 0.5 * kNat);
  kc = mix(kc, kc * vec3(0.76, 0.9, 0.82), smoothstep(0.55, 0.88, kA.g) * 0.5 * kNat);
  kc *= 0.84 + 0.32 * kB.b;
  kc *= 0.9 + 0.2 * kC.a;
  kc *= 0.93 + 0.14 * kD.b;
  float kRk = smoothstep(0.33, 0.5, kSl + (kB.r - 0.5) * 0.3) * kNat;
  float kSt = sin(vKW.y * 1.35 + kB.g * 7.0 + kA.b * 11.0 + kC.r * 2.5) * 0.5 + 0.5, kSt2 = sin(vKW.y * 4.6 + kC.g * 6.0 + kD.r * 3.0) * 0.5 + 0.5;
  vec3 kRock = vec3(0.43, 0.41, 0.38) * (0.8 + 0.2 * kSt + 0.08 * kSt2) * (0.74 + 0.4 * kC.g) * (0.9 + 0.2 * kD.a);
  kRock = mix(kRock, kRock * vec3(1.1, 0.98, 0.86), smoothstep(0.5, 0.8, kB.g) * 0.6);
  kRock = mix(kRock, vec3(0.31, 0.36, 0.23), smoothstep(0.62, 0.84, kB.a) * 0.45 * (1.0 - smoothstep(55.0, 85.0, vKW.y)));
  /*PH_ROCK*/
  kc = mix(kc, kRock, kRk);
  float kSn = smoothstep(80.0, 92.0, vKW.y + (kB.r - 0.5) * 16.0 + (kA.b - 0.5) * 12.0) * (1.0 - smoothstep(0.45, 0.74, kSl - (kC.r - 0.5) * 0.16));
  vec3 kSw = vec3(0.9, 0.93, 0.97) * (0.93 + 0.07 * kC.b);
  /*PH_SNOW*/
  kc = mix(kc, kSw, kSn * mix(0.6, 1.0, kNat));
  kc *= 1.0 - (1.0 - smoothstep(0.15, 1.5, vKW.y)) * 0.3 * kNat;
  diffuseColor.rgb = kc;
}
`;
function kdTerrainMat() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.kdNoise = { value: kdNoiseTex() };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float kdN;\nvarying vec3 vKW;\nvarying vec3 vKN;\nvarying float vKA;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKW = (modelMatrix * vec4(transformed, 1.0)).xyz; vKN = normalize(mat3(modelMatrix) * objectNormal); vKA = kdN;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D kdNoise;\nvarying vec3 vKW;\nvarying vec3 vKN;\nvarying float vKA;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + KD_TERRAIN_GLSL);
  };
  m.customProgramCacheKey = () => 'kdTerrain1';
  return m;
}
// 자연 지면(풀·흙·바위·모래·숲바닥)=1 · 도로·포장·밭=0 — 셰이더가 바위·얼룩을 자연 지면에만 입힌다
const kdNatural = (s) => (s === 0 || s === 1 || s === 2 || s === 3 || s === 8 ? 1 : 0);
// ---------- 물 재질 ----------
function kdWaterMat(w) {
  const N = HF_N, d = new Uint8Array(N * N * 4);
  for (let k = 0; k < N * N; k++) { const v = clamp((WATER_Y - w.hf[k]) / 10, 0, 1); d[k * 4] = Math.round(Math.sqrt(v) * 255); d[k * 4 + 3] = 255; }
  const dt = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); dt.magFilter = THREE.LinearFilter; dt.minFilter = THREE.LinearFilter; dt.generateMipmaps = false; dt.needsUpdate = true; (w.ownTex = w.ownTex || []).push(dt);
  const m = new THREE.MeshPhongMaterial({ color: 0xffffff, transparent: true, opacity: 1, shininess: 110, specular: 0xa8c4d0 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { kdNoise: { value: kdNoiseTex() }, kdDepth: { value: dt }, kdT: w.kdU.t, kdH: { value: HALF }, kdR: { value: HF_RES }, kdN: { value: N } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D kdNoise;\nuniform sampler2D kdDepth;\nuniform float kdT;\nuniform float kdH;\nuniform float kdR;\nuniform float kdN;\nvarying vec3 vKW;')
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  vec2 kuv = ((vKW.xz + kdH) / kdR + 0.5) / kdN;
  float kd = texture2D(kdDepth, kuv).r;
  if (kuv.x < 0.0 || kuv.x > 1.0 || kuv.y < 0.0 || kuv.y > 1.0) kd = 1.0;
  vec4 w1 = texture2D(kdNoise, vKW.xz * 0.02 + vec2(kdT * 0.011, kdT * 0.007));
  vec4 w2 = texture2D(kdNoise, vKW.xz * 0.05 - vec2(kdT * 0.009, -kdT * 0.013));
  float kdd = kd * kd;
  vec3 kc = mix(vec3(0.17, 0.56, 0.55), vec3(0.04, 0.19, 0.31), smoothstep(0.0, 0.55, kdd + (w1.r - 0.5) * 0.08));
  float kF = (1.0 - smoothstep(0.0, 0.035 + w2.r * 0.035, kdd)) * (0.55 + 0.45 * sin(kdT * 1.6 - kd * 40.0 + w1.g * 6.0));
  kF = clamp(kF, 0.0, 1.0) * step(0.004, kd);
  kc = mix(kc, vec3(0.92, 0.96, 0.97), kF * 0.85);
  diffuseColor.rgb = kc;
  diffuseColor.a = clamp(mix(0.5, 0.93, smoothstep(0.0, 0.35, kdd)) + kF * 0.35, 0.0, 1.0);
}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  vec4 kn1 = texture2D(kdNoise, vKW.xz * 0.045 + vec2(kdT * 0.02, kdT * 0.013));
  vec4 kn2 = texture2D(kdNoise, vKW.xz * 0.11 - vec2(kdT * 0.017, -kdT * 0.025));
  vec2 kg = (kn1.ba - 0.5) * 0.5 + (kn2.gr - 0.5) * 0.35;
  normal = normalize((viewMatrix * vec4(normalize(vec3(kg.x, 1.0, kg.y)), 0.0)).xyz);
}`);
  };
  m.customProgramCacheKey = () => 'kdWater1';
  return m;
}
// ---------- 식생 재질: 바람에 흔들림 (인스턴스 위치로 위상) ----------
function kdVegMat(w, base, amp, opt = {}) {
  const m = new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true }, opt));
  m.onBeforeCompile = (sh) => {
    sh.uniforms.kdT = w.kdU.t;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float kdT;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
{ float ks = max(0.0, transformed.y - ${base.toFixed(2)}); float kph = instanceMatrix[3].x * 0.11 + instanceMatrix[3].z * 0.13; float ka = ks * ks * ${amp.toFixed(5)};
  transformed.x += (sin(kdT * 1.3 + kph) + 0.45 * sin(kdT * 3.3 + kph * 2.3 + transformed.y * 0.7)) * ka;
  transformed.z += (cos(kdT * 1.1 + kph * 1.3) + 0.45 * sin(kdT * 2.9 + kph * 1.7 + transformed.x * 0.7)) * ka * 0.7; }
#endif`);
  };
  m.customProgramCacheKey = () => 'kdVeg' + base + '_' + amp + (opt.side === THREE.DoubleSide ? 'D' : '');
  return m;
}
// ---------- 모델 도구 ----------
// 부품 [{ g: 지오메트리(최종 위치), col(v, c, n): 정점 색, c0: 잎 뭉치 중심(바깥 법선 섞기), soft }] → 정점 색 한 덩어리
function kdBuild(parts) {
  const P = [], C = [], NN = [], v = new THREE.Vector3(), n = new THREE.Vector3(), o = new THREE.Vector3(), c = new THREE.Color();
  for (const pt of parts) {
    const g = pt.g.index ? pt.g.toNonIndexed() : pt.g; g.computeVertexNormals();
    const a = g.attributes.position.array, na = g.attributes.normal.array;
    for (let i = 0; i < a.length; i += 3) {
      v.set(a[i], a[i + 1], a[i + 2]); n.set(na[i], na[i + 1], na[i + 2]);
      if (pt.c0) { o.copy(v).sub(pt.c0); if (o.lengthSq() > 1e-6) n.lerp(o.normalize(), pt.soft === undefined ? 0.65 : pt.soft).normalize(); }
      pt.col(v, c, n);
      P.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); NN.push(n.x, n.y, n.z);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.computeBoundingSphere(); return g;
}
const kdHash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };   // 위치로 정하는 0~1 (이음매 정점이 같은 값)
const kdCol = (r, g, b, j = 0.1) => (v, c) => { const h = 1 - j + kdHash(v.x, v.y, v.z) * j * 2; c.setRGB(r * h, g * h, b * h); };
const kdBark = (r0, g0, b0, r1, g1, b1, H) => (v, c) => { const t = clamp(v.y / H, 0, 1), h = 0.9 + kdHash(v.x, v.y, v.z) * 0.2; c.setRGB(lerp(r0, r1, t) * h, lerp(g0, g1, t) * h, lerp(b0, b1, t) * h); };
// 잎 뭉치 색: 아래·안쪽은 어둡고 위·바깥은 밝게
const kdLeaf = (r, g, b, cy, top) => (v, c, n) => { const h = 0.82 + kdHash(v.x, v.y, v.z) * 0.3, up = clamp((v.y - cy) / top, -1, 1) * 0.16 + n.y * 0.08; c.setRGB(r * (h + up), g * (h + up), b * (h + up * 0.6)); };
const kdCyl = (r0, r1, h, seg, x, y, z, rx = 0, ry = 0, rz = 0) => { const g = new THREE.CylinderGeometry(r0, r1, h, seg, 1); g.translate(0, h / 2, 0); g.rotateZ(rz); g.rotateX(rx); g.rotateY(ry); g.translate(x, y, z); return g; };
const kdBlob = (det, sx, sy, sz, x, y, z, ry = 0) => { const g = new THREE.IcosahedronGeometry(1, det); g.scale(sx, sy, sz); g.rotateY(ry); g.translate(x, y, z); return g; };
// 원뿔 층 (가문비): 아래 가장자리를 처지게 · 각도에 따라 들쭉날쭉 (이음매 정점은 같은 값이라 틈이 안 생김)
const kdTier = (rad, hh, seg, y0, k) => {
  const g = new THREE.ConeGeometry(rad, hh, seg, 1); g.translate(0, y0 + hh / 2, 0);
  const a = g.attributes.position.array;
  for (let i = 0; i < a.length; i += 3) if (a[i + 1] < y0 + 0.05) { const an = Math.atan2(a[i + 2], a[i]), s = 1 + 0.13 * Math.sin(an * 3 + k * 1.7) + 0.08 * Math.sin(an * 7 + k); a[i] *= s; a[i + 2] *= s; a[i + 1] -= 0.38 + 0.12 * Math.sin(an * 5 + k); }
  return g;
};
// 종: 0 가문비 · 1 소나무 · 2 참나무 · 3 자작나무 · 4 고사목 (반경·높이는 충돌 상자)
const KD_TREE_R = [0.3, 0.26, 0.42, 0.18, 0.22], KD_TREE_H = [11, 12, 8.5, 9.5, 7];
function kdTreeGeo(sp, far) {
  const V3 = THREE.Vector3, P = [];
  if (sp === 0) {   // 가문비: 처진 원뿔 7층
    P.push({ g: kdCyl(0.1, 0.3, 10.5, far ? 4 : 6, 0, 0, 0), col: kdBark(0.27, 0.2, 0.15, 0.36, 0.26, 0.18, 10) });
    const n = far ? 3 : 7;
    for (let k = 0; k < n; k++) {
      const f = k / n, rad = 2.75 * (1 - f * 0.84) + 0.25, hh = (far ? 4.0 : 2.5) - f * (far ? 1.4 : 0.6), y0 = far ? 1.3 + k * 2.9 : 1.3 + k * 1.24;
      P.push({ g: kdTier(rad, hh, far ? 6 : 9, y0, k), col: kdLeaf(0.13, 0.26, 0.15, y0 + hh * 0.5, hh * 0.6), c0: new V3(0, y0 + hh * 0.35, 0), soft: 0.45 });
    }
  } else if (sp === 1) {   // 소나무: 곧은 줄기(위는 주황빛) · 위쪽 가지 끝 납작한 잎 뭉치
    P.push({ g: kdCyl(0.13, 0.3, 11.2, far ? 4 : 6, 0, 0, 0), col: kdBark(0.3, 0.22, 0.16, 0.62, 0.38, 0.22, 11) });
    const nb = far ? 3 : 6;
    for (let k = 0; k < nb; k++) {
      const a = k * 2.4 + 0.3, y = 7.4 + (k % 3) * 0.9, L = 2.1 - (k % 3) * 0.35, ex = Math.cos(a) * L, ez = Math.sin(a) * L;
      if (!far) P.push({ g: kdCyl(0.04, 0.09, L * 1.05, 4, 0, y, 0, 0, -a, -1.05), col: kdBark(0.5, 0.32, 0.2, 0.5, 0.32, 0.2, 1) });
      P.push({ g: kdBlob(0, 1.75 - (k % 3) * 0.2, 0.85, 1.6, ex, y + L * 0.55 + 0.35, ez, a), col: kdLeaf(0.17, 0.3, 0.16, 9.5, 2), c0: new V3(0, 9.6, 0), soft: 0.6 });
    }
    P.push({ g: kdBlob(0, 1.5, 1.0, 1.4, 0, 11.4, 0), col: kdLeaf(0.18, 0.32, 0.17, 9.5, 2), c0: new V3(0, 9.6, 0), soft: 0.6 });
  } else if (sp === 2) {   // 참나무: 굵은 줄기 · 가지 셋 · 둥근 잎 뭉치 9개
    P.push({ g: kdCyl(0.27, 0.46, 4.4, far ? 5 : 7, 0, 0, 0), col: kdBark(0.26, 0.2, 0.15, 0.33, 0.26, 0.19, 4.4) });
    if (!far) for (let k = 0; k < 3; k++) P.push({ g: kdCyl(0.09, 0.2, 3.3, 5, 0, 3.6, 0, 0, k * 2.1 + 0.4, -0.62), col: kdBark(0.3, 0.23, 0.17, 0.3, 0.23, 0.17, 1) });
    const cl = far ? [[0, 7.0, 0, 3.4, 2.4], [1.4, 6.0, 0.6, 2.2, 1.6]] : [[0, 7.9, 0, 2.1, 1.7], [2.3, 6.6, 0.4, 2.0, 1.5], [-1.9, 6.8, 1.1, 2.1, 1.6], [0.4, 6.4, -2.3, 2.0, 1.6], [-0.9, 6.0, 2.2, 1.8, 1.4], [1.5, 7.6, 1.6, 1.8, 1.4], [-1.6, 7.7, -1.2, 1.8, 1.4], [1.7, 5.8, -1.4, 1.6, 1.3], [-2.4, 5.7, -0.4, 1.5, 1.2]];
    for (const [x, y, z, r, ry] of cl) P.push({ g: kdBlob(far ? 0 : 1, r, ry, r * 0.95, x, y, z, x + z), col: kdLeaf(0.21, 0.33, 0.13, 6.8, 1.8), c0: new V3(0, 6.6, 0), soft: 0.72 });
  } else if (sp === 3) {   // 자작나무: 가는 흰 줄기(검은 무늬) · 길쭉한 연두 잎 뭉치
    P.push({ g: kdCyl(0.09, 0.16, 9.2, far ? 4 : 6, 0, 0, 0), col: (v, c) => { const k = kdHash(Math.round(v.y * 3), 1, 2) > 0.72 ? 0.32 : 0.86 + kdHash(v.x, v.y, v.z) * 0.08; c.setRGB(k, k * 0.98, k * 0.93); } });
    if (!far) for (let k = 0; k < 3; k++) P.push({ g: kdCyl(0.03, 0.06, 2.0, 4, 0, 4.6 + k * 1.2, 0, 0, k * 2.3, -0.7), col: kdCol(0.7, 0.68, 0.64) });
    const cl = far ? [[0, 7.0, 0, 1.7, 2.6]] : [[0, 8.4, 0, 1.2, 1.7], [0.9, 6.9, 0.3, 1.1, 1.6], [-0.8, 7.2, 0.5, 1.1, 1.6], [0.2, 6.6, -0.9, 1.0, 1.5], [-0.5, 5.6, -0.4, 0.9, 1.3], [0.6, 5.5, 0.8, 0.9, 1.2]];
    for (const [x, y, z, r, ry] of cl) P.push({ g: kdBlob(0, r, ry, r, x, y, z, x), col: kdLeaf(0.34, 0.47, 0.18, 7, 1.8), c0: new V3(0, 7, 0), soft: 0.65 });
  } else {   // 고사목: 껍질 벗겨진 회색 줄기 · 앙상한 가지
    P.push({ g: kdCyl(0.07, 0.26, 7.2, far ? 4 : 5, 0, 0, 0), col: kdBark(0.38, 0.33, 0.28, 0.55, 0.52, 0.48, 7) });
    const nb = far ? 2 : 5;
    for (let k = 0; k < nb; k++) P.push({ g: kdCyl(0.03, 0.08, 1.6 + (k % 2) * 0.8, 4, 0, 3.0 + k * 0.8, 0, 0, k * 2.2, -0.75 + (k % 2) * 0.25), col: kdCol(0.52, 0.49, 0.45) });
  }
  return kdBuild(P);
}
// 바위: 사인 합으로 울퉁불퉁 · 바닥은 납작 · 각진 면(면 법선) · 윗면 이끼, 아래는 어둡게
function kdRockGeo(slab) {
  const g = new THREE.IcosahedronGeometry(1, 1), a = g.attributes.position.array;
  for (let i = 0; i < a.length; i += 3) {
    const x = a[i], y = a[i + 1], z = a[i + 2], f = 1 + 0.2 * Math.sin(x * 2.3 + 1.1) * Math.sin(y * 2.9 + 0.4) * Math.sin(z * 2.1 + 2.2) + 0.12 * Math.sin(x * 5.1 + z * 3.7) + (slab ? 0.1 * Math.abs(Math.sin(y * 6)) : 0);
    a[i] = x * f; a[i + 1] = y * f * (slab ? 0.55 : 0.85); a[i + 2] = z * f;
    if (a[i + 1] < -0.25) a[i + 1] = -0.25 + (a[i + 1] + 0.25) * 0.3;
  }
  return kdBuild([{ g, col: (v, c, n) => { const h = 0.82 + kdHash(Math.round(v.x * 4), Math.round(v.y * 4), Math.round(v.z * 4)) * 0.3, b = (v.y < -0.1 ? 0.75 : 1) * h; const moss = n.y > 0.55 && kdHash(Math.round(v.x * 2), 3, Math.round(v.z * 2)) > 0.45; if (moss) c.setRGB(0.36 * b, 0.42 * b, 0.25 * b); else c.setRGB(0.5 * b, 0.48 * b, 0.45 * b); } }]);
}
// 덤불: 둥근 뭉치 4개 (+ 꽃 점)
function kdBushGeo(flower) {
  const V3 = THREE.Vector3, P = [], cl = [[0, 0.55, 0, 0.8], [0.6, 0.45, 0.2, 0.62], [-0.5, 0.42, 0.35, 0.6], [0.1, 0.4, -0.6, 0.58]];
  for (const [x, y, z, r] of cl) P.push({ g: kdBlob(0, r, r * 0.8, r, x, y, z, x * 3), col: kdLeaf(0.22, 0.35, 0.14, 0.5, 0.6), c0: new V3(0, 0.3, 0), soft: 0.7 });
  if (flower) for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 0.55 + (k % 3) * 0.18, y = 0.62 + (k % 2) * 0.25; P.push({ g: kdBlob(0, 0.13, 0.1, 0.13, Math.cos(a) * r, y, Math.sin(a) * r), col: flower }); }
  return kdBuild(P);
}
// 쓰러진 통나무 (x 방향 길이 1 기준, 스케일로 길이)
function kdLogGeo() {
  const g = new THREE.CylinderGeometry(0.3, 0.34, 1, 7, 1); g.rotateZ(Math.PI / 2);
  const b = new THREE.CylinderGeometry(0.05, 0.08, 0.5, 4, 1); b.translate(0, 0.25, 0); b.rotateZ(-0.6); b.translate(0.15, 0.2, 0.1);
  return kdBuild([{ g, col: (v, c) => { const end = Math.abs(v.x) > 0.49 ? 1.5 : 1, h = 0.85 + kdHash(v.x * 9, v.y, v.z) * 0.25; c.setRGB(0.3 * h * end, 0.23 * h * end, 0.16 * h * (end > 1 ? 1.2 : 1)); } }, { g: b, col: kdCol(0.3, 0.24, 0.17) }]);
}
// 풀 한 포기: 잎 5장(삼각형) · 들꽃은 잎 + 꽃잎 별
function kdTuftGeo(flower) {
  const P = [], C = [], push = (x, y, z, r, g, b) => { P.push(x, y, z); C.push(r, g, b); };
  for (let k = 0; k < 5; k++) {
    const a = k * 1.256 + 0.3, h = 0.42 + (k % 3) * 0.12, lx = Math.cos(a), lz = Math.sin(a), bx = Math.cos(a + 1.57) * 0.035, bz = Math.sin(a + 1.57) * 0.035, tx = lx * 0.17, tz = lz * 0.17;
    push(-bx, 0, -bz, 0.27, 0.4, 0.16); push(bx, 0, bz, 0.27, 0.4, 0.16); push(tx, h, tz, 0.52, 0.66, 0.28);
    push(bx, 0, bz, 0.27, 0.4, 0.16); push(-bx, 0, -bz, 0.27, 0.4, 0.16); push(tx, h, tz, 0.52, 0.66, 0.28);   // 뒷면도 같은 위쪽 법선 (양면 재질의 뒷면은 아래 법선이라 검게 보임)
  }
  if (flower) {
    const y = 0.5;
    for (let k = 0; k < 4; k++) { const a = k * TAU / 4, ax = Math.cos(a) * 0.09, az = Math.sin(a) * 0.09, bx = Math.cos(a + 0.8) * 0.09, bz = Math.sin(a + 0.8) * 0.09; push(0, y, 0, 1, 1, 0.6); push(ax, y + 0.02, az, 1, 1, 1); push(bx, y + 0.02, bz, 1, 1, 1); push(0, y, 0, 1, 1, 0.6); push(bx, y + 0.02, bz, 1, 1, 1); push(ax, y + 0.02, az, 1, 1, 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  const nn = new Float32Array(P.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nn, 3));   // 위쪽 법선: 앞뒤 고르게 밝음
  g.computeBoundingSphere(); return g;
}

// ---------- 식생 배치 (월드 난수) + 메시 ----------
async function kdVegetation(K) {
  const { w, R, RI, rng } = K, RW = K.RV.w;
  w.kdU = w.kdU || { t: { value: 0 } };
  // 지역 근처는 비운다 (v2 와 같은 64m 칸 색인)
  const PC = 64, PN = Math.ceil(SIZE / PC), pg = new Array(PN * PN).fill(EMPTY_LIST);
  for (const p of w.pois) {
    const cr = p.type === 'village' ? p.r - 4 : p.r + 6; if (cr <= 0) continue;
    const q = { x: p.x, z: p.z, cr }, i0 = clamp(Math.floor((p.x - cr + HALF) / PC), 0, PN - 1), i1 = clamp(Math.floor((p.x + cr + HALF) / PC), 0, PN - 1), j0 = clamp(Math.floor((p.z - cr + HALF) / PC), 0, PN - 1), j1 = clamp(Math.floor((p.z + cr + HALF) / PC), 0, PN - 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) gridPush(pg, j * PN + i, q);
  }
  const nearPoi = (x, z) => { for (const q of pg[clamp(Math.floor((z + HALF) / PC), 0, PN - 1) * PN + clamp(Math.floor((x + HALF) / PC), 0, PN - 1)]) if (Math.hypot(q.x - x, q.z - z) < q.cr) return true; return false; };
  const slopeAt = (x, z) => Math.max(Math.abs(heightAt(x + 1.5, z) - heightAt(x - 1.5, z)), Math.abs(heightAt(x, z + 1.5) - heightAt(x, z - 1.5))) / 3;
  const NO_TREE = new Set([2, 3, 4, 5, 6, 7, 9, 10, 11]);
  const trees = [], rocks = [], bushes = [], logs = [], tick = async (f) => K.yieldUI(0.68 + 0.1 * f, '숲과 바위 생성', { trees });
  const A = HALF * 0.94;
  // 나무: 숲바닥은 빽빽 · 풀밭은 군데군데 숲 조각 · 종은 높이·산·강가에 따라
  const target = 5200;
  for (let t = 0; t < target * 9 && trees.length < target; t++) {
    if (t % 8000 === 0) await tick(trees.length / target * 0.6);
    const x = R(-A, A), z = R(-A, A), s = surfaceAt(x, z), grove = fbm(K.nF, x * 0.011, z * 0.011, 2);
    const dens = s === 8 ? 0.92 : s === 0 ? (grove > 0.2 ? 0.55 : 0.035) : s === 1 ? 0.06 : 0;
    if (rng() > dens) continue;
    const h = heightAt(x, z); if (h > 95 || h < 1.7 || NO_TREE.has(s)) continue;
    const rd = K.riverDist(x, z);
    if (rd < RW + 7 || w.roadDist(x, z) < 6 || nearPoi(x, z) || slopeAt(x, z) > 1.1 || !K.footprintFree(x - 0.6, z - 0.6, x + 0.6, z + 0.6, 1.0)) continue;
    const mw = K.mountW(x, z), u = rng(), patch = fbm(K.nD, x * 0.008, z * 0.008, 2);
    let sp;
    if (h > 74) sp = u < 0.55 ? 0 : u < 0.82 ? 4 : 1;
    else if (mw > 0.3 || h > 34) sp = u < 0.52 ? 0 : u < 0.86 ? 1 : 3;
    else if (rd < 70) sp = u < 0.42 ? 3 : u < 0.82 ? 2 : 0;
    else sp = patch > 0.1 ? (u < 0.6 ? 1 : u < 0.86 ? 0 : 2) : (u < 0.5 ? 2 : u < 0.76 ? 3 : u < 0.9 ? 1 : 0);
    const sc = R(0.78, 1.3) * (h > 74 ? 0.82 : 1);
    trees.push({ x, z, y: h, sp, sc, rot: R(0, TAU), pine: sp < 2, au: rng() });
    const tr = KD_TREE_R[sp] * sc; K.addCollider(x - tr, h - 0.5, z - tr, x + tr, h + KD_TREE_H[sp] * sc, z + tr, { kind: 'tree' });
  }
  await tick(0.65);
  // 바위: 산·비탈·바위 지면·북쪽 해안에 많이 (큰 바위 12%)
  const rockT = 1150;
  for (let t = 0; t < rockT * 14 && rocks.length < rockT; t++) {
    const x = R(-HALF * 0.96, HALF * 0.96), z = R(-HALF * 0.96, HALF * 0.96), h = heightAt(x, z), s = surfaceAt(x, z);
    if (h < 0.5 || s === 4 || s === 5 || s === 6 || s === 7 || K.riverDist(x, z) < RW + 3 || w.roadDist(x, z) < 6 || nearPoi(x, z)) continue;
    const mw = K.mountW(x, z), sl = slopeAt(x, z);
    if (rng() > 0.04 + mw * 0.5 + (s === 2 ? 0.45 : 0) + Math.min(0.5, sl * 0.45) + (s === 3 && K.edgeF(x, z) > 0.25 ? 0.2 : 0)) continue;
    if (!K.footprintFree(x - 1.5, z - 1.5, x + 1.5, z + 1.5, 0.5)) continue;
    const bg = rng() < 0.12, slab = rng() < 0.35, sx = bg ? R(2.6, 4.4) : R(0.9, 2.4), sy = bg ? R(1.8, 3.2) : R(0.6, 1.7), sz = bg ? R(2.6, 4.4) : R(0.9, 2.4);
    rocks.push({ x, z, y: h - 0.15 - Math.min(sl * 0.6, sy * 0.45), sx, sy, sz, rot: R(0, TAU), tx: R(-0.25, 0.25), tz: R(-0.25, 0.25), slab });
    K.claim(x - sx * 0.7, z - sz * 0.7, x + sx * 0.7, z + sz * 0.7);
    K.addCollider(x - sx * 0.68, h - 0.6, z - sz * 0.68, x + sx * 0.68, h + sy * (slab ? 0.5 : 0.78), z + sz * 0.68, { kind: 'rock' }).rk = rocks[rocks.length - 1];
  }
  // 쓰러진 통나무: 숲바닥 평평한 곳 (축 방향으로 눕힘 → 충돌 상자와 일치). 0.55m 이하라 넘어 다닐 수 있다
  for (let t = 0; t < 3000 && logs.length < 70; t++) {
    const x = R(-A, A), z = R(-A, A), s = surfaceAt(x, z); if (s !== 8) continue;
    const ax = rng() < 0.5, L = R(3.5, 6.5), hx = ax ? L / 2 : 0.4, hz = ax ? 0.4 : L / 2;
    const h0 = heightAt(x - hx, z - hz), h1 = heightAt(x + hx, z + hz), h = heightAt(x, z);
    if (Math.abs(h0 - h1) > 0.5 || Math.abs(h - (h0 + h1) / 2) > 0.3 || h < 2 || w.roadDist(x, z) < 6 || nearPoi(x, z) || !K.footprintFree(x - hx - 0.5, z - hz - 0.5, x + hx + 0.5, z + hz + 0.5, 0.3)) continue;
    const y = Math.min(h0, h1, h) + 0.24;
    logs.push({ x, z, y, L, ax });
    K.claim(x - hx, z - hz, x + hx, z + hz);
    K.addCollider(x - hx, y - 0.4, z - hz, x + hx, y + 0.3, z + hz, { kind: 'rock' });
  }
  // 덤불 (충돌 없음)
  const bushT = 2600;
  for (let t = 0; t < bushT * 6 && bushes.length < bushT; t++) {
    const x = R(-HALF * 0.94, HALF * 0.94), z = R(-HALF * 0.94, HALF * 0.94), h = heightAt(x, z), s = surfaceAt(x, z);
    if (h < 1.4 || h > 92 || s === 4 || s === 5 || s === 2 || s === 6 || s === 7 || (s === 3 && rng() < 0.85) || w.roadDist(x, z) < 5) continue;
    if (!K.footprintFree(x - 0.8, z - 0.8, x + 0.8, z + 0.8, 0.3)) continue;
    bushes.push({ x, z, y: h, sc: R(0.6, 1.35), rot: R(0, TAU), fl: s === 0 && rng() < 0.3 ? RI(1, 3) : 0 });
  }
  await tick(0.85);
  w.trees = trees; w.rocks = rocks; w.deco = [bushes, logs];   // v42.6 도로 다듬기(02_world_road.js)가 피해 가고 밑 지형을 건드리지 않을 장식
  kdMeshes(K, trees, rocks, bushes, logs);
}

// ---------- 메시: 나무는 가까이/멀리 두 단계 · 덤불·바위·통나무도 카메라를 따라 시야 안 것만 다시 고름 (kdUpdate) ----------
function kdMeshes(K, trees, rocks, bushes, logs) {
  const w = K.w, U = w.kdU, Q = QUALITY[SETTINGS.quality] || QUALITY.medium, low = SETTINGS.quality === 'low';
  const treeMat = kdVegMat(w, 1.0, 0.0016), bushMat = kdVegMat(w, 0.2, 0.05), solidMat = new THREE.MeshLambertMaterial({ vertexColors: true }); w.phoVeg = [treeMat, bushMat, solidMat];   // v45.2 사진 무늬 (02_world.js buildTerrain)
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  // v32 덤불·바위·통나무: 종류마다 인스턴스 메시 하나 · kdUpdate 가 카메라를 따라 거리·방향으로 고른다
  //  예전엔 333m 구역 묶음이라 보이지 않는 먼 덤불·바위 수천 개(약 25만 삼각형)를 늘 그렸다 · dK: 품질 시야 × 비율(0 = 안개 끝까지) · ex: 이 거리 안은 방향과 상관없이(그림자)
  const DYN = [];
  const dyn = (geo, mat, list, fn, shadow, dK, ex) => {
    const c = list.length; if (!c) return;
    const im = new THREE.InstancedMesh(geo, mat, c); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(c * 3), 3);
    const M = new Float32Array(c * 16), CO = new Float32Array(c * 3), X = new Float32Array(c), Z = new Float32Array(c);
    list.forEach((it, i) => { fn(it, dummy, col); dummy.updateMatrix(); M.set(dummy.matrix.elements, i * 16); CO[i * 3] = col.r; CO[i * 3 + 1] = col.g; CO[i * 3 + 2] = col.b; X[i] = it.x; Z[i] = it.z; });
    im.count = 0; im.frustumCulled = false; im.castShadow = shadow; im.receiveShadow = true; w.objects.add(im);
    DYN.push({ im, M, CO, X, Z, n: c, dK, ex });
  };
  const rockG = [kdRockGeo(false), kdRockGeo(true)];
  for (const sl of [false, true]) dyn(rockG[sl ? 1 : 0], solidMat, rocks.filter((r) => r.slab === sl), (r, d, c) => { d.position.set(r.x, r.y + r.sy * 0.22, r.z); d.scale.set(r.sx, r.sy, r.sz); d.rotation.set(r.tx, r.rot, r.tz); Lie.keep(r, d, rockG[sl ? 1 : 0]); const g = 0.86 + kdHash(r.x, r.z, 1) * 0.28; c.setRGB(g, g * 0.99, g * 0.96); }, true, 0, 30);
  const FLC = [null, kdCol(0.95, 0.92, 0.85, 0.05), kdCol(0.95, 0.55, 0.7, 0.05), kdCol(0.98, 0.85, 0.3, 0.05)];
  for (let f = 0; f < 4; f++) dyn(kdBushGeo(FLC[f]), bushMat, bushes.filter((b) => b.fl === f), (b, d, c) => { d.position.set(b.x, b.y - 0.1, b.z); d.scale.set(b.sc, b.sc, b.sc); d.rotation.set(0, b.rot, 0); const g = 0.85 + kdHash(b.x, b.z, 2) * 0.3; c.setRGB(g * (0.95 + kdHash(b.z, b.x, 3) * 0.15), g, g * 0.9); }, !low, 0.42, 25);
  dyn(kdLogGeo(), solidMat, logs, (l, d, c) => { d.position.set(l.x, l.y, l.z); d.scale.set(l.L, 1, 1); d.rotation.set(0, l.ax ? 0 : Math.PI / 2, 0); c.setRGB(1, 1, 1); }, true, 0.5, 25);
  // 나무 LOD: 종마다 가까이/멀리 인스턴스 메시 (용량 = 그 종 전체)
  const n = trees.length, MAT = new Float32Array(n * 16), COL = new Float32Array(n * 3), TX = new Float32Array(n), TZ = new Float32Array(n), SP = new Uint8Array(n);
  trees.forEach((t, i) => {
    dummy.position.set(t.x, t.y - 0.25, t.z); dummy.scale.set(t.sc, t.sc * (0.92 + kdHash(t.x, t.z, 5) * 0.2), t.sc); dummy.rotation.set((kdHash(t.x, 1, t.z) - 0.5) * 0.06, t.rot, (kdHash(t.z, 2, t.x) - 0.5) * 0.06); dummy.updateMatrix();
    MAT.set(dummy.matrix.elements, i * 16);
    // 색조: 밝기·색 조금씩, 활엽수 일부는 단풍(노랑·주황)
    const b = 0.86 + kdHash(t.x, t.z, 7) * 0.28, au = (t.sp === 2 || t.sp === 3) && t.au < 0.14 ? (t.au < 0.07 ? [1.55, 1.08, 0.55] : [1.35, 1.2, 0.6]) : [1, 1, 1];
    COL[i * 3] = b * au[0] * (0.96 + kdHash(t.z, t.x, 8) * 0.08); COL[i * 3 + 1] = b * au[1]; COL[i * 3 + 2] = b * au[2] * (0.94 + kdHash(t.x, 9, t.z) * 0.1);
    TX[i] = t.x; TZ[i] = t.z; SP[i] = t.sp;
  });
  const cnt = [0, 0, 0, 0, 0]; for (let i = 0; i < n; i++) cnt[SP[i]]++;
  const NEAR = [], FAR = [];
  for (let s = 0; s < 5; s++) {
    const mkIM = (geo, shadow) => { const c = Math.max(1, cnt[s]), im = new THREE.InstancedMesh(geo, treeMat, c); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(c * 3), 3); im.count = 0; im.frustumCulled = false; im.castShadow = shadow; im.receiveShadow = shadow; w.objects.add(im); return im; };
    NEAR.push(mkIM(kdTreeGeo(s, false), true)); FAR.push(mkIM(kdTreeGeo(s, true), false));
  }
  // 카메라 주변 풀·들꽃 (품질: 낮음 없음 · 중간 34m · 높음 50m · 최고 64m) — 화면 전용 · 자리는 칸 좌표로 정하는 별도 난수
  const GR = low ? 0 : SETTINGS.quality === 'medium' ? 34 : SETTINGS.quality === 'extra' ? 64 : 50, GC = 10;
  const tuftG = [kdTuftGeo(false), kdTuftGeo(true)], grassMat = kdVegMat(w, 0, 0.25);
  const GCAP = GR ? Math.ceil(Math.PI * GR * GR * 0.42) + 200 : 1, FCAP = Math.ceil(GCAP * 0.15);
  const GIM = tuftG.map((g, f) => { const c = f ? FCAP : GCAP, im = new THREE.InstancedMesh(g, grassMat, c); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(c * 3), 3); im.count = 0; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = !low && SETTINGS.quality !== 'medium'; w.objects.add(im); return im; });
  // 건물 바닥 위에는 풀이 나지 않게: 건물 사각형 16m 칸 색인
  const BC = 16, BN = Math.ceil(SIZE / BC), bgr = new Array(BN * BN).fill(EMPTY_LIST);
  for (const b of w.buildings) { const r = b.rect; for (let j = clamp(Math.floor((r[1] + HALF) / BC), 0, BN - 1); j <= clamp(Math.floor((r[3] + HALF) / BC), 0, BN - 1); j++) for (let i = clamp(Math.floor((r[0] + HALF) / BC), 0, BN - 1); i <= clamp(Math.floor((r[2] + HALF) / BC), 0, BN - 1); i++) gridPush(bgr, j * BN + i, r); }
  const inBld = (x, z) => { for (const r of bgr[clamp(Math.floor((z + HALF) / BC), 0, BN - 1) * BN + clamp(Math.floor((x + HALF) / BC), 0, BN - 1)]) if (x > r[0] - 0.4 && x < r[2] + 0.4 && z > r[1] - 0.4 && z < r[3] + 0.4) return true; return false; };
  const gcache = new Map(), seed = (MAPS[w.mapId] || {}).seed | 0;
  const cellTufts = (ci, cj) => {
    const key = ci * 4096 + cj; let c = gcache.get(key); if (c) return c;
    const r = mulberry32((ci * 73856093) ^ (cj * 19349663) ^ seed), out = [];
    for (let k = 0; k < 44; k++) {
      const x = -HALF + (ci + r()) * GC, z = -HALF + (cj + r()) * GC, u = r(), s = surfaceAt(x, z), h = heightAt(x, z);
      const p = s === 0 ? 0.9 : s === 8 ? 0.38 : s === 6 || s === 7 ? 0.55 : s === 1 ? 0.14 : s === 3 && h > 1.9 ? 0.07 : 0;
      if (u > p || h < 0.5 || h > 93 || w.roadDist(x, z) < 4.2 || inBld(x, z)) continue;
      const fl = s === 0 && r() < 0.09 ? 1 : 0, sc = (s === 6 || s === 7 ? 1.35 : 1) * (0.7 + r() * 0.7), a = r() * TAU;
      const tone = s === 8 ? [0.8, 0.85, 0.75] : s === 6 ? [1.2, 1.05, 0.6] : s === 3 ? [1.1, 1.05, 0.75] : [0.95 + r() * 0.2, 1, 0.85 + r() * 0.2];
      const fc = fl ? [[1, 1, 1], [1, 0.55, 0.75], [1, 0.85, 0.25], [0.75, 0.6, 1]][Math.floor(r() * 4)] : tone;
      out.push(x, h - 0.04, z, Math.cos(a) * sc, Math.sin(a) * sc, sc, fl, fc[0], fc[1], fc[2]);
    }
    c = new Float32Array(out); gcache.set(key, c);
    if (gcache.size > 1600) gcache.delete(gcache.keys().next().value);
    return c;
  };
  const L = { x: 1e9, z: 1e9, t: 1, fx: 0, fz: 0, on: null }, nearR = (Q.near || 90) + 25, _f = new THREE.Vector3();
  // 바뀐 앞부분만 GPU 로 올림 (예전: 매번 그 종 전체 용량을 올렸다)
  const upd = (im, k) => { const a = im.instanceMatrix, b = im.instanceColor; a.updateRange.offset = b.updateRange.offset = 0; a.updateRange.count = k * 16; b.updateRange.count = k * 3; a.needsUpdate = b.needsUpdate = true; };
  w.kdUpdate = (dt, time, cam) => {
    U.t.value = time;
    L.t += dt;
    // v32 멀리 나무: 안개 끝(시야) 밖과 카메라 뒤쪽(수평 시야각 + 34° 여유)은 그리지 않음 — 예전엔 섬 전체 나무 5200 그루를 늘 그렸다
    //  12° 넘게 돌면 바로 다시 고름 · 거의 수직으로 내려다볼 때(수송기)는 방향 거르기를 끔 · 그림자를 드리우는 가까운 나무는 그대로
    const C = G.camera; C.getWorldDirection(_f); const fl = Math.hypot(_f.x, _f.z), on = fl > 0.4, fx = on ? _f.x / fl : 0, fz = on ? _f.z / fl : 0;
    const turned = on !== L.on || (on && fx * L.fx + fz * L.fz < 0.978), dx0 = cam.x - L.x, dz0 = cam.z - L.z, moved = dx0 * dx0 + dz0 * dz0 >= 25 && L.t >= 0.15;
    const pv = PERF.on ? PERF.vf : 1;   // v34.1 자동 성능 조절(10_perf.js)이 먼 경치를 줄이면 자세한 나무 반경 · 덤불 거리도 같은 비율로 (바뀌면 바로 다시 고름)
    if (!moved && !turned && pv === L.pv) return;
    L.on = on; L.fx = fx; L.fz = fz; L.pv = pv; if (moved) { L.t = 0; L.x = cam.x; L.z = cam.z; }
    const nrv = nearR * pv, nr2 = nrv * nrv, fog = G.scene && G.scene.fog, fr = (fog ? fog.far : (QUALITY[SETTINGS.quality] || Q).far) + 12, fr2 = fr * fr;
    const hh = Math.atan(Math.tan(C.fov * Math.PI / 360) * C.aspect) + 0.6, cl = on && hh < Math.PI ? Math.cos(hh) : -2;
    for (let s = 0; s < 5; s++) { NEAR[s].count = 0; FAR[s].count = 0; }
    for (let i = 0; i < n; i++) {
      const dx = TX[i] - cam.x, dz = TZ[i] - cam.z, d2 = dx * dx + dz * dz; let im;
      if (d2 < nr2) { if (d2 > 3025 && dx * fx + dz * fz < cl * Math.sqrt(d2)) continue; im = NEAR[SP[i]]; }   // 55m 안은 뒤쪽도 (그림자)
      else { if (d2 > fr2 || dx * fx + dz * fz < cl * Math.sqrt(d2)) continue; im = FAR[SP[i]]; }
      const k = im.count++;
      const M = im.instanceMatrix.array, C = im.instanceColor.array, o = k * 16, p = i * 16;
      for (let q = 0; q < 16; q++) M[o + q] = MAT[p + q];
      C[k * 3] = COL[i * 3]; C[k * 3 + 1] = COL[i * 3 + 1]; C[k * 3 + 2] = COL[i * 3 + 2];
    }
    for (let s = 0; s < 5; s++) { upd(NEAR[s], NEAR[s].count); upd(FAR[s], FAR[s].count); }
    const qf = (QUALITY[SETTINGS.quality] || Q).far * pv;
    for (const D of DYN) {
      const md = D.dK > 0 ? Math.min(fr, qf * D.dK) : fr, md2 = md * md, ex2 = D.ex * D.ex, im = D.im, A = im.instanceMatrix.array, B = im.instanceColor.array, M = D.M, CO = D.CO; let k = 0;
      for (let i = 0; i < D.n; i++) {
        const dx = D.X[i] - cam.x, dz = D.Z[i] - cam.z, d2 = dx * dx + dz * dz;
        if (d2 > md2 || (d2 > ex2 && dx * fx + dz * fz < cl * Math.sqrt(d2))) continue;
        const o = k * 16, p = i * 16; for (let q = 0; q < 16; q++) A[o + q] = M[p + q];
        B[k * 3] = CO[i * 3]; B[k * 3 + 1] = CO[i * 3 + 1]; B[k * 3 + 2] = CO[i * 3 + 2]; k++;
      }
      im.count = k; upd(im, k);
    }
    if (!GR || !moved) return;   // 풀은 카메라 둘레 전체라 돌기만 했으면 그대로
    const g0 = GIM[0], g1 = GIM[1], M0 = g0.instanceMatrix.array, M1 = g1.instanceMatrix.array, C0 = g0.instanceColor.array, C1 = g1.instanceColor.array;
    let k0 = 0, k1 = 0; const R2 = GR * GR;
    const ci0 = Math.max(0, Math.floor((cam.x - GR + HALF) / GC)), ci1 = Math.floor((cam.x + GR + HALF) / GC), cj0 = Math.max(0, Math.floor((cam.z - GR + HALF) / GC)), cj1 = Math.floor((cam.z + GR + HALF) / GC);
    for (let cj = cj0; cj <= cj1 && cj * GC < SIZE; cj++) for (let ci = ci0; ci <= ci1 && ci * GC < SIZE; ci++) {
      const T = cellTufts(ci, cj);
      for (let q = 0; q < T.length; q += 10) {
        const dx = T[q] - cam.x, dz = T[q + 2] - cam.z, d2 = dx * dx + dz * dz; if (d2 > R2) continue;
        const fade = sstep(GR, GR * 0.72, Math.sqrt(d2)); if (fade <= 0.02) continue;
        const fl = T[q + 6] > 0; if (fl ? k1 >= FCAP : k0 >= GCAP) continue;
        const M = fl ? M1 : M0, C = fl ? C1 : C0, k = fl ? k1++ : k0++, o = k * 16, cx = T[q + 3] * fade, sz = T[q + 4] * fade, sy = T[q + 5] * fade;
        M[o] = cx; M[o + 1] = 0; M[o + 2] = -sz; M[o + 3] = 0; M[o + 4] = 0; M[o + 5] = sy; M[o + 6] = 0; M[o + 7] = 0; M[o + 8] = sz; M[o + 9] = 0; M[o + 10] = cx; M[o + 11] = 0; M[o + 12] = T[q]; M[o + 13] = T[q + 1]; M[o + 14] = T[q + 2]; M[o + 15] = 1;
        C[k * 3] = T[q + 7]; C[k * 3 + 1] = T[q + 8]; C[k * 3 + 2] = T[q + 9];
      }
    }
    g0.count = k0; g1.count = k1; upd(g0, k0); upd(g1, k1);
  };
}

// ---------- v32 마당 울타리 ----------
// 마을·외딴 집(·농장 헛간) 둘레를 집 벽에서 3~5m 띄워 2.4m 칸으로 · 현관 쪽 변 가운데는 대문 자리(2.8m)로 비움
//  물·도로·강·다른 건물에 걸리거나 땅이 1.1m 넘게 기울어진 칸은 뺀다 · 칸마다 충돌 상자(soft: 총알은 지나감) + 점유(나무·바위가 피함)
//  월드 난수를 쓰지 않음 (위치 해시) → 모든 기기에서 같다 · 부서짐·차로 들이받기는 08_doors.js
function kdFences(K, H) {
  const w = K.w, out = w.fences, cities = w.pois.filter((p) => p.type === 'city'), RW = (w.river && w.river.w || 10) + 4;
  const COLS = [0xe8e4da, 0xd9d2c0, 0x8a6c4c, 0x6f5a44, 0xa88b66];
  // 마당 모양: 둘레 사각형 · 현관 쪽 변(front: 0 북 · 1 동 · 2 남 · 3 서) · 대문 가운데(gate) — 일부 집은 울타리 없음
  const Y = [];
  for (const b of w.buildings) {
    if ((b.kind !== 'house' && b.kind !== 'barn') || cities.some((p) => Math.hypot(b.x - p.x, b.z - p.z) < p.r + 12) || kdHash(b.x * 0.37, b.z * 0.41, 11) < 0.2) continue;
    const m = 3.2 + kdHash(b.z, b.x, 12) * 1.6, r = b.rect, ddx = b.door[0] - b.x, ddz = b.door[1] - b.z, fx = Math.abs(ddx) > Math.abs(ddz);
    Y.push({ b, X0: r[0] - m, Z0: r[1] - m, X1: r[2] + m, Z1: r[3] + m, front: fx ? (ddx > 0 ? 1 : 3) : (ddz > 0 ? 2 : 0), gate: fx ? b.door[1] : b.door[0] });
  }
  // 대문 자리·현관 앞을 먼저 모두 점유 → 이웃 마당 울타리가 남의 대문을 가로질러 마당을 막지 않게
  for (const y of Y) {
    const g = y.b.door, fl = [y.Z0, y.X1, y.Z1, y.X0][y.front], alongX = y.front % 2 === 0;
    H.claim(g[0] - 1.4, g[1] - 1.4, g[0] + 1.4, g[1] + 1.4);
    if (alongX) H.claim(y.gate - 1.35, fl - 0.7, y.gate + 1.35, fl + 0.7); else H.claim(fl - 0.7, y.gate - 1.35, fl + 0.7, y.gate + 1.35);
  }
  for (const { b, X0, Z0, X1, Z1, front, gate } of Y) {
    const col = b.kind === 'barn' ? COLS[3] : COLS[Math.floor(kdHash(b.x, b.z, 13) * COLS.length)];
    [[X0, Z0, X1, Z0], [X1, Z0, X1, Z1], [X0, Z1, X1, Z1], [X0, Z0, X0, Z1]].forEach(([xa, za, xb, zb], si) => {
      const alongX = za === zb, A = alongX ? xa : za, B = alongX ? xb : zb, runs = si === front ? [[A, gate - 1.4], [gate + 1.4, B]] : [[A, B]];
      for (const [r0, r1] of runs) {
        const len = r1 - r0; if (len < 1.2) continue;
        const n = Math.max(1, Math.round(len / 2.4));
        for (let k = 0; k < n; k++) {
          const s0 = r0 + len * k / n, s1 = r0 + len * (k + 1) / n;
          const p0 = alongX ? [s0, za] : [xa, s0], p1 = alongX ? [s1, za] : [xa, s1], mx = (p0[0] + p1[0]) / 2, mz = (p0[1] + p1[1]) / 2;
          const ya = H.heightAt(p0[0], p0[1]), yb = H.heightAt(p1[0], p1[1]);
          if (ya < 0.8 || yb < 0.8 || Math.abs(ya - yb) > 1.1 || w.roadDist(mx, mz) < 5.6 || K.riverDist(mx, mz) < RW) continue;
          const bx0 = Math.min(p0[0], p1[0]) - 0.09, bx1 = Math.max(p0[0], p1[0]) + 0.09, bz0 = Math.min(p0[1], p1[1]) - 0.09, bz1 = Math.max(p0[1], p1[1]) + 0.09;
          // 이웃 칸(같은 줄)과는 끝이 맞닿으므로 양 끝 0.6m 를 빼고 검사 (점유 띠가 끝에서 0.09m 더 나가 있음)
          if (!H.footprintFree(alongX ? bx0 + 0.6 : bx0, alongX ? bz0 : bz0 + 0.6, alongX ? bx1 - 0.6 : bx1, alongX ? bz1 : bz1 - 0.6, 0.4)) continue;
          H.claim(bx0, bz0, bx1, bz1);
          const box = H.addCollider(bx0, Math.min(ya, yb) - 0.3, bz0, bx1, Math.max(ya, yb) + 1.15, bz1, { kind: 'fence', soft: true });
          const f = { i: out.length, x: mx, z: mz, xa: p0[0], za: p0[1], ya, xb: p1[0], zb: p1[1], yb, col, box };
          box.fence = f; out.push(f);
        }
      }
    });
  }
}
