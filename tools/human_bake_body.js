// ============================================================
// tools/human_bake_body.js — MakeHuman(CC0) 원본에서 몸 한 덩어리(목 아래 몸통 · 어깨 · 팔 · 손) 굽기 → assets/human/body.bin
//  사용: node tools/human_bake_body.js <MakeHuman makehuman/data 폴더> [three.js 경로]
//  원본: github.com/makehumancommunity/makehuman (master) makehuman/data — base.obj(hm08) · rigs/default_weights.mhw ·
//        rigs/default.mhskel · targets/macrodetails/{african,asian,caucasian}-{female,male}-young.target (CC0 1.0)
//  예전 팔·손 굽기(human_bake_limb.js → limb.bin)를 대신한다 — 몸통과 팔을 따로 만들어 붙이지 않고 원본 메시 그대로 이어진 한 덩어리
//  만드는 것 (왼쪽 반 + 가운데 줄 — 오른쪽은 게임이 x 를 뒤집어 씀 · 가운데 줄 정점은 양쪽이 같이 씀):
//   · 피부: 머리(04_body_head.js 가 맡는 면)와 엉덩관절 7cm 아래를 뺀 몸 — 위 경계(목 끝 고리)는 머리 데이터의 목 끝 고리와 같은 원본 정점
//   · 옮기기 (게임 몸의 바인드 자세 = A 자세, 미터):
//      몸통 = 높이(엉덩관절 · 어깨관절 · 목 뿌리를 게임 뼈대 높이에 맞춘 꺾은선) × 단면(높이마다 가로 · 앞 · 뒤를 예전 몸 단면 TORSO · PELVIS 에 맞춘 배율
//             — 조끼 · 가방 · 주머니가 예전 자리에 그대로 맞게, 생김은 원본 그대로)
//      팔 = 팔꿈치 펴기 · 게임 뼈 길이 · 팔 단면(ARM) · 손 닮음 변환 (예전 팔·손 굽기와 같음)
//      어깨 언저리는 팔 무게만큼 두 옮기기를 섞음 (끊김 없이)
//   · 게임 뼈 무게: 몸통은 예전 옷과 같은 규칙(04_body.js torsoW) · 팔은 MakeHuman 무게 · 사이는 섞음
//   · 정점마다: 소매 위치 s(어깨관절에서 m · 몸통 쪽은 음수) · 팔 섞임 λ · 손가락 마디 · 손 무게 · 손톱 · 손바닥 · 주름 · 가림(AO)
//   · 손가락 뼈 15개(엄지·검지·중지·약지·소지 × 3마디)
//   · 목 끝 고리 정점 → 머리 데이터(head.bin, human_bake.js)의 위치 번호 (왼쪽 · 거울 쪽) — 게임이 얼굴의 목 끝에 꿰맴
//   · 지역 × 성별 큰 변형 6개 (옮긴 좌표의 차이)
// ============================================================
const fs = require('fs'), path = require('path');
const D = process.argv[2];
let THREE; try { THREE = require(process.argv[3] || 'three'); } catch (e) { THREE = require(path.join(__dirname, '..', '..', '..', '..', 'node_modules', 'three')); }
if (!D || !fs.existsSync(path.join(D, '3dobjs/base.obj'))) { console.error('사용: node tools/human_bake_body.js <makehuman/data> [three]'); process.exit(1); }
const OUT = path.join(__dirname, '..', 'assets', 'human');
fs.mkdirSync(OUT, { recursive: true });
const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- 원본 ----------
const V = [], F = []; let grp = '';
for (const l of fs.readFileSync(path.join(D, '3dobjs/base.obj'), 'utf8').split('\n')) {
  const p = l.trim().split(/\s+/);
  if (p[0] === 'v') V.push([+p[1], +p[2], +p[3]]); else if (p[0] === 'g') grp = p[1]; else if (p[0] === 'f') F.push({ g: grp, v: p.slice(1).map((s) => +s.split('/')[0] - 1) });
}
const WT = JSON.parse(fs.readFileSync(path.join(D, 'rigs/default_weights.mhw'), 'utf8')).weights;
const SK = JSON.parse(fs.readFileSync(path.join(D, 'rigs/default.mhskel'), 'utf8'));
const jointP = (P, n) => { const ix = SK.joints[n], c = [0, 0, 0]; for (const i of ix) for (let k = 0; k < 3; k++) c[k] += P[i][k] / ix.length; return c; };
const bh = (P, b) => jointP(P, SK.bones[b].head), bt = (P, b) => jointP(P, SK.bones[b].tail);
const readTarget = (f) => { const m = new Map(); for (const l of fs.readFileSync(f, 'utf8').split('\n')) { if (!l || l[0] === '#') continue; const p = l.trim().split(/\s+/); if (p.length < 4) continue; m.set(+p[0], [+p[1], +p[2], +p[3]]); } return m; };
const RACE = ['african', 'asian', 'caucasian'], TG = {};
for (const r of RACE) for (const g of ['female', 'male']) TG[r + '-' + g] = readTarget(path.join(D, 'targets/macrodetails', r + '-' + g + '-young.target'));
const VW = V.map(() => []); for (const b in WT) for (const [i, w] of WT[b]) VW[i].push([b, w]);
const S = 0.105;   // 원본 단위 → m (키 1.78m)
const BODYV = new Set(); for (const f of F) if (f.g === 'body') for (const x of f.v) BODYV.add(x);
const bodyVset = (mi) => BODYV.has(mi);
const wOf = (mi, re) => VW[mi].reduce((s, [b, w]) => s + (re.test(b) ? w : 0), 0);

// ---------- 머리 데이터와 같은 머리 면 · 위치 번호 (human_bake.js 와 똑같이 — Float32 누적 · 면 순서) ----------
const HB = /^(head|jaw|neck0[123]|eye\.|levator|oculi|orbicularis|oris|risorius|special|temporalis|tongue)/;
const wHead = new Float32Array(V.length); for (const b in WT) if (HB.test(b)) for (const [i, w] of WT[b]) wHead[i] += w;
const isHeadF = (f) => f.g === 'body' && f.v.every((x) => wHead[x] >= 0.5);
const headP = new Map(); for (const f of F) if (isHeadF(f)) for (const mi of f.v) if (!headP.has(mi)) headP.set(mi, headP.size);
const headRing = new Set(); {
  const E = new Map(); for (const f of F) if (isHeadF(f)) for (let k = 0; k < f.v.length; k++) { const a = f.v[k], b = f.v[(k + 1) % f.v.length], key = a < b ? a + ',' + b : b + ',' + a; E.set(key, (E.get(key) || 0) + 1); }
  for (const [k, n] of E) if (n === 1) for (const x of k.split(',')) headRing.add(+x);
}
// 거울 정점 (x → -x)
const posKey = (v) => Math.round(v[0] * 1e4) + ',' + Math.round(v[1] * 1e4) + ',' + Math.round(v[2] * 1e4);
const byPos = new Map(); V.forEach((v, i) => byPos.set(posKey(v), i));
const mirrorOf = (mi) => { const v = V[mi], j = byPos.get(posKey([-v[0], v[1], v[2]])); return j === undefined ? -1 : j; };

// ---------- 게임 뼈대 바인드 자세 (04_body.js DEF · APOSE · REST 와 같게) ----------
const GDEF = [['hips', null, 0, 0.97, 0], ['spine', 'hips', 0, 0.10, -0.005], ['chest', 'spine', 0, 0.18, 0], ['neck', 'chest', 0, 0.27, -0.015], ['head', 'neck', 0, 0.083, 0.004],
  ['clavL', 'chest', 0.028, 0.205, 0.035], ['shL', 'clavL', 0.163, -0.034, -0.035], ['elL', 'shL', 0, -0.295, 0], ['handL', 'elL', 0, -0.255, 0],
  ['thumb1L', 'handL', -0.011, -0.024, 0.024], ['thumb2L', 'thumb1L', 0, -0.037, 0], ['idx1L', 'handL', 0, -0.094, 0.026], ['fin1L', 'handL', 0, -0.094, -0.01],
  ['hipL', 'hips', 0.088, -0.05, 0.005], ['kneeL', 'hipL', 0, -0.415, 0], ['footL', 'kneeL', 0, -0.42, -0.01]];
const GROT = { shL: [0, 0, 0.75], thumb1L: [-0.75, 0, -0.32] };
const GB = {}; for (const [n, p, x, y, z] of GDEF) { const o = new THREE.Object3D(); o.position.set(x, y, z); const r = GROT[n]; if (r) o.rotation.set(r[0], r[1], r[2]); GB[n] = o; if (p) GB[p].add(o); }
GB.hips.updateMatrixWorld(true);
const gpos = (n) => new THREE.Vector3().setFromMatrixPosition(GB[n].matrixWorld);
const gaxis = (n, ax) => ax.clone().transformDirection(GB[n].matrixWorld);
const G_sh = gpos('shL'), G_el = gpos('elL'), G_hand = gpos('handL');
const gA = G_el.clone().sub(G_sh).normalize(), gU = G_el.distanceTo(G_sh), gF = G_hand.distanceTo(G_el);
const gHA = gaxis('handL', new THREE.Vector3(0, -1, 0)), gHB = gaxis('handL', new THREE.Vector3(0, 0, 1)), gHC = gHA.clone().cross(gHB);
const handInv = GB.handL.matrixWorld.clone().invert();

// ---------- 고를 면: 몸 무리 · 머리 면 아님 · 엉덩관절 7cm 위 · 왼쪽 반(가운데 줄 포함) ----------
const HIP0 = bh(V, 'upperleg01.L')[1], YCUT = HIP0 - 0.07 / S;
const bodyF = F.filter((f) => f.g === 'body' && !isHeadF(f) && f.v.every((x) => V[x][1] >= YCUT && V[x][0] >= -1e-6));
const P = [], pOf = new Map(); const pid = (mi) => { let p = pOf.get(mi); if (p === undefined) { p = P.length; P.push(mi); pOf.set(mi, p); } return p; };
const IDX = []; for (const f of bodyF) { const q = f.v.map(pid); for (let k = 1; k + 1 < q.length; k++) IDX.push(q[0], q[k], q[k + 1]); }
const nP = P.length;
console.log('몸 정점(왼쪽+가운데)', nP, '삼각형', IDX.length / 3, '가운데 줄', P.filter((mi) => Math.abs(V[mi][0]) < 1e-6).length);

// ---------- 팔 무게 (λ: 0 몸통 · 1 팔) ----------
const isArmB = (b) => /^(upperarm0[12]|lowerarm0[12]|wrist|metacarpal[1-4]|finger[1-5]-[123])\.L$/.test(b);
const isForeB = (b) => /^(lowerarm0[12]|wrist|metacarpal[1-4]|finger[1-5]-[123])\.L$/.test(b);
const isHandB = (b) => /^(wrist|metacarpal[1-4]|finger[1-5]-[123])\.L$/.test(b);
const armW = V.map((_, i) => VW[i].reduce((s, [b, w]) => s + (isArmB(b) ? w : b === 'shoulder01.L' ? 0.7 * w : 0), 0));
const LAM = (mi) => sstep(0.18, 0.72, armW[mi]);

// ---------- 모양 (남녀 · 지역 섞기) ----------
const shapeOf = (mix, g) => {   // g: 1 = 남, 0 = 여 — 반환: 원본 단위 정점 배열 (몸 전체)
  const out = V.map((v) => v.slice());
  RACE.forEach((r, i) => { for (const [sex, w] of [['male', mix[i] * g], ['female', mix[i] * (1 - g)]]) { if (!w) continue; for (const [mi, d] of TG[r + '-' + sex]) for (let k = 0; k < 3; k++) out[mi][k] += d[k] * w; } });
  return out;
};
const AVG = [0.3, 0.3, 0.4];
const PM = shapeOf(AVG, 1);

// ---------- 몸통 옮기기 ----------
// 예전 몸 단면 (04_body.js TORSO_M · PELVIS_M): [y, 가로, 앞, 뒤, 0, 앞뒤 치우침]
const TORSO = [[0.95, 0.170, 0.100, 0.126, 0, 0], [1.00, 0.165, 0.100, 0.116, 0, 0], [1.05, 0.156, 0.100, 0.100, 0, 0],
  [1.12, 0.150, 0.106, 0.093, 0, 0], [1.20, 0.157, 0.114, 0.095, 0, 0], [1.27, 0.167, 0.124, 0.099, 0, 0],
  [1.34, 0.175, 0.128, 0.103, 0, 0], [1.40, 0.181, 0.118, 0.104, 0, -0.004], [1.445, 0.184, 0.098, 0.096, 0, -0.008],
  [1.48, 0.148, 0.076, 0.080, 0, -0.012], [1.51, 0.094, 0.063, 0.066, 0, -0.014], [1.535, 0.068, 0.058, 0.060, 0, -0.012]];
const PELVIS = [[0.875, 0.10, 0.05, 0.07, 0, -0.01], [0.90, 0.145, 0.075, 0.1, 0, -0.004], [0.935, 0.164, 0.093, 0.114, 0, 0], [0.98, 0.163, 0.098, 0.112, 0, 0], [1.045, 0.156, 0.099, 0.101, 0, 0]];
const rowAt = (T, y) => { let i = 0; while (i < T.length - 2 && y > T[i + 1][0]) i++; const a = T[i], b = T[i + 1], t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))); return a.map((x, k) => x + (b[k] - x) * t); };
const profAt = (y) => { const t = sstep(0.935, 0.96, y), a = rowAt(PELVIS, y), b = rowAt(TORSO, y); return a.map((x, k) => x + (b[k] - x) * t); };   // [y, 가로, 앞, 뒤, ox, oz]
// 높이: 원본 엉덩관절 · 어깨관절 · 목 뿌리(neck01) ↔ 게임 0.92 · 1.421 · 1.50 (꺾은선, 바깥은 끝 기울기로)
const GY = [0.92, 1.421, 1.50];
function landmarks(src) { return { hip: bh(src, 'upperleg01.L')[1], sh: bh(src, 'upperarm01.L')[1], nk: bh(src, 'neck01')[1] }; }
function heightMap(L) {
  const X = [L.hip, L.sh, L.nk];
  return (y) => { let i = y < X[1] ? 0 : 1; return GY[i] + (y - X[i]) * (GY[i + 1] - GY[i]) / (X[i + 1] - X[i]); };
}
// 등뼈 가운데 z (원본 단위) — 높이마다
function spineZ(src) {
  const pts = ['spine05', 'spine04', 'spine03', 'spine02', 'spine01', 'neck01', 'neck02'].map((b) => bh(src, b)).sort((a, b) => a[1] - b[1]);
  return (y) => { let i = 0; while (i < pts.length - 2 && y > pts[i + 1][1]) i++; const a = pts[i], b = pts[i + 1], t = Math.max(0, Math.min(1, (y - a[1]) / (b[1] - a[1]))); return a[2] + (b[2] - a[2]) * t; };
}
const LM_PM = landmarks(PM);
const torsoLen = (L) => L.nk - L.hip;
// 단면 맞춤 KT[i] = [가로 배율, 앞뒤 배율 (m/원본 단위), 원본 앞뒤 가운데 z (원본 단위)] — 게임 높이 0.80 + i·0.01
//  원본 등뼈는 등 쪽에 있고 게임 몸 단면의 가운데는 앞뒤 한가운데이므로, 앞뒤는 원본 단면의 앞 끝·뒤 끝 한가운데를 게임 단면 한가운데에 맞추고 두께 비로만 늘임 (생김 그대로)
//  가로는 허리·배까지만 재고(1.30 위 예전 단면 폭은 어깨 근육까지 넣은 값이라) 그 위는 1.30 값을 이어 씀 · 배율은 0.9~1.15
let KT = null;
const ktAt = (y) => { if (!KT) return [S, S, 0]; const f = Math.max(0, Math.min(KT.length - 1, (y - 0.80) / 0.01)), i0 = Math.floor(f), i1 = Math.min(KT.length - 1, i0 + 1), t = f - i0; return KT[i0].map((x, k) => x + (KT[i1][k] - x) * t); };
function torsoMapper(src) {
  const L = landmarks(src), gy = heightMap(L), kS = torsoLen(LM_PM) / torsoLen(L);
  return (v) => { const y = gy(v[1]), k = ktAt(y), pr = profAt(y), gm = pr[5] + (pr[2] - pr[3]) / 2; return new THREE.Vector3(v[0] * k[0] * kS, y, gm + (v[2] - k[2]) * k[1] * kS); };
}
{
  const gy = heightMap(LM_PM), N = Math.round((1.56 - 0.80) / 0.01) + 1, ext = [];
  const legW = (mi) => wOf(mi, /^(upperleg|lowerleg|foot|toe)/);
  for (let i = 0; i < N; i++) ext.push([0, -1e9, 1e9, 0]);
  for (let mi = 0; mi < V.length; mi++) {
    if (wHead[mi] >= 0.5 || armW[mi] > 0.15 || V[mi][0] < -1e-6) continue;   // 왼쪽 반만 (팔 뼈 이름이 .L 이라 오른팔은 몸통으로 잘못 셈)
    const v = PM[mi], y = gy(v[1]); if (y < 0.79 || y > 1.57) continue;
    if (y > 1.0 && legW(mi) > 0.5) continue;
    if (!bodyVset(mi)) continue;
    for (let i = Math.max(0, Math.floor((y - 0.012 - 0.80) / 0.01)); i <= Math.min(N - 1, Math.ceil((y + 0.012 - 0.80) / 0.01)); i++) {
      if (Math.abs(0.80 + i * 0.01 - y) > 0.012) continue; const e = ext[i];
      e[0] = Math.max(e[0], Math.abs(v[0])); e[1] = Math.max(e[1], v[2]); e[2] = Math.min(e[2], v[2]); e[3]++;
    }
  }
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));
  let raw = ext.map((e, i) => { const y = 0.80 + i * 0.01, pr = profAt(y); if (e[3] < 3) return null; return [cl(pr[1] / Math.max(1e-4, e[0]), 0.9 * S, 1.15 * S), cl((pr[2] + pr[3]) / Math.max(1e-4, e[1] - e[2]), 0.85 * S, 1.2 * S), (e[1] + e[2]) / 2]; });
  let last = null; for (let i = 0; i < raw.length; i++) { if (raw[i]) last = raw[i]; else if (last) raw[i] = last; }
  last = null; for (let i = raw.length - 1; i >= 0; i--) { if (raw[i]) last = raw[i]; else raw[i] = last || [S, S, 0]; }
  // 가로: 1.30 위는 1.30 값 (1.30~1.38 사이 섞기)
  const i30 = Math.round((1.30 - 0.80) / 0.01), x30 = raw[i30][0];
  raw = raw.map((r, i) => { const y = 0.80 + i * 0.01, t = sstep(1.30, 1.38, y); return [r[0] + (x30 - r[0]) * t, r[1], r[2]]; });
  KT = raw.map((_, i) => { const o = [0, 0, 0]; let ws = 0; for (let j = -4; j <= 4; j++) { const q = raw[Math.max(0, Math.min(raw.length - 1, i + j))], w = Math.exp(-(j * j) / 5); ws += w; for (let k = 0; k < 3; k++) o[k] += q[k] * w; } return o.map((x) => x / ws); });
  console.log('몸통 단면 (y: 원본 가로·앞·뒤 m / 예전 · 배율 가로 앞뒤)');
  for (let i = 5; i < KT.length; i += 6) { const e = ext[i], pr = profAt(0.80 + i * 0.01); console.log('  ', (0.80 + i * 0.01).toFixed(2), 'n', e[3], (e[0] * S).toFixed(3) + '/' + pr[1].toFixed(3), ((e[1] - e[2]) * S).toFixed(3) + '/' + (pr[2] + pr[3]).toFixed(3), '배율', (KT[i][0] / S).toFixed(2), (KT[i][1] / S).toFixed(2)); }
}
// ---------- 팔 옮기기 (human_bake_limb.js 와 같음) ----------
const ref = (r, ax) => r.clone().addScaledVector(ax, -r.dot(ax)).normalize();
const g1 = ref(new THREE.Vector3(0, 0, 1), gA), g2 = gA.clone().cross(g1);
let KF = null;
const kAt = (s) => {
  if (!KF) return [0, S, 0, S];
  const i = Math.max(0, Math.min(KF.length - 1, (s + 0.08) / 0.01)), i0 = Math.floor(i), i1 = Math.min(KF.length - 1, i0 + 1), t = i - i0;
  return KF[i0].map((x, k) => x + (KF[i1][k] - x) * t);
};
function groupsOf(mi) {
  let wu = 0, wf = 0, wh = 0, wfore = 0;
  for (const [b, w] of VW[mi]) { if (isHandB(b)) wh += w; else if (/^lowerarm0[12]\.L$/.test(b)) wf += w; else wu += w; if (isForeB(b)) wfore += w; }
  const t = wu + wf + wh || 1; return { wu: wu / t, wf: wf / t, wh: wh / t, wfore: wfore / t };
}
function makeMap(src) {
  const Sh = V3(bh(src, 'upperarm01.L')), E = V3(bh(src, 'lowerarm01.L')), W = V3(bh(src, 'wrist.L'));
  const dU = E.clone().sub(Sh).normalize(), dF = W.clone().sub(E).normalize();
  const Rf = new THREE.Quaternion().setFromUnitVectors(dF, dU);
  const straight = (v) => v.clone().sub(E).applyQuaternion(Rf).add(E);
  const mU = Sh.distanceTo(E), mF = E.distanceTo(W), W2 = Sh.clone().addScaledVector(dU, mU + mF);
  const MCP = (n) => straight(V3(bh(src, 'finger' + n + '-1.L')));
  const hA = MCP(3).sub(W2).normalize(), hB0 = MCP(2).sub(MCP(5)), hB = hB0.clone().addScaledVector(hA, -hB0.dot(hA)).normalize(), hC = hA.clone().cross(hB);
  const sH = 0.094 / MCP(3).distanceTo(W2);
  const mu1 = ref(dF, dU), mf1 = ref(hB, dU), mu2 = dU.clone().cross(mu1), mf2 = dU.clone().cross(mf1);
  const axS = (a) => (a <= mU ? a * gU / mU : gU + (a - mU) * gF / mF);
  function mapArm(v, m1, m2) {
    const d = v.clone().sub(Sh), a = d.dot(dU), r1 = d.dot(m1), r2 = d.dot(m2), s = axS(a), k = kAt(s);
    return { p: G_sh.clone().addScaledVector(gA, s).addScaledVector(g1, k[0] + r1 * k[1]).addScaledVector(g2, k[2] + r2 * k[3]), s };
  }
  function mapHand(v) {
    const d = v.clone().sub(W2);
    return { p: G_hand.clone().addScaledVector(gHA, d.dot(hA) * sH).addScaledVector(gHB, d.dot(hB) * sH).addScaledVector(gHC, d.dot(hC) * sH), s: gU + gF + d.dot(hA) * sH };
  }
  const unbend = (v, wfore) => v.clone().multiplyScalar(1 - wfore).add(straight(v).multiplyScalar(wfore));
  function mapVertex(mi) {
    const g = groupsOf(mi), v0 = unbend(V3(src[mi]), g.wfore), p = new THREE.Vector3(); let s = 0;
    const add = (m, w) => { if (w <= 0) return; p.addScaledVector(m.p, w); s += m.s * w; };
    add(mapArm(v0, mu1, mu2), g.wu); add(mapArm(v0, mf1, mf2), g.wf); add(mapHand(v0), g.wh);
    return { p, s };
  }
  return { mapVertex, mapHand, straight, sH };
}
const B0 = V, M0 = makeMap(B0);
const ARM = [[-0.06, 0.048, 0.050, 0.050, 0.004, 0], [0.0, 0.053, 0.057, 0.055, 0.005, 0], [0.06, 0.050, 0.054, 0.053, 0.003, 0], [0.13, 0.044, 0.050, 0.045, 0, 0.002],
  [0.21, 0.040, 0.044, 0.041, 0, 0], [0.28, 0.036, 0.037, 0.039, 0, -0.002], [0.33, 0.039, 0.041, 0.040, 0, 0], [0.40, 0.035, 0.037, 0.035, 0, 0],
  [0.47, 0.029, 0.033, 0.031, 0, 0], [0.53, 0.021, 0.030, 0.028, 0, 0], [0.565, 0.020, 0.029, 0.027, 0, 0]];
const armProf = (s) => rowAt(ARM, s);
{
  // 팔 단면 맞춤: 팔 무게 큰 정점(λ>0.9)만 — 어깨 언저리는 몸통과 섞이므로
  const mp = makeMap(PM), bins = [];
  for (const mi of P) {
    if (LAM(mi) < 0.9) continue; const g = groupsOf(mi); if (g.wh > 0.3) continue;
    const { p } = mp.mapVertex(mi), d = p.clone().sub(G_sh), a = d.dot(gA), r1 = d.dot(g1), r2 = d.dot(g2);
    const i = Math.round((a + 0.08) / 0.01); if (i < 0) continue; const b = bins[i] || (bins[i] = [0, 0, 0, 0]);
    b[0] = Math.max(b[0], r1); b[1] = Math.max(b[1], -r1); b[2] = Math.max(b[2], r2); b[3] = Math.max(b[3], -r2);
  }
  const raw = [], gx = gaxis('shL', new THREE.Vector3(1, 0, 0)), sg2 = Math.sign(g2.dot(gx)) || -1;
  for (let i = 0; i < bins.length; i++) {
    const s = i * 0.01 - 0.08, R = armProf(s), b = bins[i];
    if (!b || s < -0.06 || s > 0.565) { raw.push(null); continue; }
    const cg1 = R[5] + (R[2] - R[3]) / 2, hg1 = (R[2] + R[3]) / 2, cg2 = sg2 * R[4], hg2 = R[1];
    const cm1 = (b[0] - b[1]) / 2, hm1 = (b[0] + b[1]) / 2, cm2 = (b[2] - b[3]) / 2, hm2 = (b[2] + b[3]) / 2;
    const q1 = Math.max(0.75, Math.min(1.3, hg1 / Math.max(1e-4, hm1))), q2 = Math.max(0.75, Math.min(1.3, hg2 / Math.max(1e-4, hm2)));
    raw.push([cg1 - cm1 * q1, S * q1, cg2 - cm2 * q2, S * q2]);
  }
  let last = null; for (let i = 0; i < raw.length; i++) { if (raw[i]) last = raw[i]; else if (last) raw[i] = last; }
  last = null; for (let i = raw.length - 1; i >= 0; i--) { if (raw[i]) last = raw[i]; else raw[i] = last || [0, S, 0, S]; }
  KF = raw.map((_, i) => { const o = [0, 0, 0, 0]; let ws = 0; for (let j = -6; j <= 6; j++) { const q = raw[Math.max(0, Math.min(raw.length - 1, i + j))], w = Math.exp(-(j * j) / 9); ws += w; for (let k = 0; k < 4; k++) o[k] += q[k] * w; } return o.map((x) => x / ws); });
  KF = KF.map((k, i) => { const s = i * 0.01 - 0.08, t = Math.max(0, Math.min(1, (s - 0.5) / 0.05)), e = t * t * (3 - 2 * t); return [k[0] * (1 - e), k[1] + (M0.sH - k[1]) * e, k[2] * (1 - e), k[3] + (M0.sH - k[3]) * e]; });
  console.log('팔 단면 맞춤 (s: g1 옮김mm 배율 · g2 옮김mm 배율)');
  for (let i = 2; i < KF.length; i += 8) console.log('  s', (i * 0.01 - 0.08).toFixed(2), (KF[i][0] * 1000).toFixed(1), (KF[i][1] / S).toFixed(2), (KF[i][2] * 1000).toFixed(1), (KF[i][3] / S).toFixed(2));
}

// ---------- 정점 옮기기 (모양 하나) ----------
function mapShape(src) {
  const T = torsoMapper(src), A = makeMap(src), out = new Float32Array(nP * 3), sv = new Float32Array(nP);
  P.forEach((mi, i) => {
    const l = LAM(mi), t = T(src[mi]); let p = t, s = -0.12;
    if (l > 0) { const a = A.mapVertex(mi); p = t.clone().lerp(a.p, l); s = -0.12 + (a.s + 0.12) * l; }
    if (Math.abs(V[mi][0]) < 1e-6) p.x = 0;   // 가운데 줄은 정확히 0 (거울 쪽과 같이 씀)
    out[i * 3] = p.x; out[i * 3 + 1] = p.y; out[i * 3 + 2] = p.z; sv[i] = s;
  });
  return { pos: out, s: sv };
}
const base = mapShape(B0), pos = base.pos, sArr = base.s;
const posV = (i) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);

// ---------- 게임 뼈 무게 ----------
//  한쪽 목록: 0 hips · 1 spine · 2 chest · 3 neck · 4 head · 5 clav · 6 sh · 7 el · 8 hand · 9~23 손가락 (t·i·m·r·p × 1~3) · 24 hip (5 이상은 쪽마다)
const LB = ['hips', 'spine', 'chest', 'neck', 'head', 'clav', 'sh', 'el', 'hand'], FN = ['t', 'i', 'm', 'r', 'p'];
for (const f of FN) for (let j = 1; j <= 3; j++) LB.push(f + j);
LB.push('hip');
const LBI = {}; LB.forEach((n, i) => { LBI[n] = i; });
// 예전 옷과 같은 몸통 규칙 (04_body.js chainW · torsoW)
function chainW(s, ch) {
  const out = [];
  for (let i = 0; i < ch.length; i++) {
    const lo = ch[i][0], hi = i < ch.length - 1 ? ch[i + 1][0] : 1e9, hl = ch[i][2] || 0.03, hh = i < ch.length - 1 ? (ch[i + 1][2] || 0.03) : 0;
    const w = (i === 0 ? 1 : sstep(lo - hl, lo + hl, s)) * (i === ch.length - 1 ? 1 : 1 - sstep(hi - hh, hi + hh, s));
    if (w > 1e-3) out.push([ch[i][1], w]);
  }
  return out;
}
function torsoW(y, x) {
  const W = chainW(y, [[0, 'hips'], [1.05, 'spine', 0.06], [1.24, 'chest', 0.06], [1.515, 'neck', 0.025]]);
  const ax = Math.abs(x);
  const f = sstep(0.11, 0.185, ax) * sstep(1.33, 1.44, y);
  if (f > 0) { for (const w of W) w[1] *= 1 - 0.75 * f; W.push(['clav', 0.5 * f], ['sh', 0.25 * f]); }
  const g = sstep(0.975, 0.86, y) * sstep(0.02, 0.1, ax);
  if (g > 0) { for (const w of W) w[1] *= 1 - 0.45 * g; W.push(['hip', 0.45 * g]); }
  return W;
}
const mapB = (b) => {
  let m;
  if ((m = /^finger([1-5])-([123])\.L$/.exec(b))) return [[FN[+m[1] - 1] + m[2], 1]];
  if (/^(wrist|metacarpal[1-4])\.L$/.test(b)) return [['hand', 1]];
  if (/^lowerarm0[12]\.L$/.test(b)) return [['el', 1]];
  if (/^upperarm0[12]\.L$/.test(b)) return [['sh', 1]];
  if (/^shoulder01\.L$/.test(b)) return [['clav', 0.5], ['sh', 0.5]];
  if (/^clavicle\.L$/.test(b)) return [['clav', 1]];
  return null;
};
const bw = new Uint8Array(nP * 8), lamA = new Uint8Array(nP);
P.forEach((mi, i) => {
  const l = LAM(mi), acc = {};
  if (l < 1) for (const [b, w] of torsoW(pos[i * 3 + 1], pos[i * 3])) acc[b] = (acc[b] || 0) + w * (1 - l);
  if (l > 0) {
    const am = {}; let t = 0;
    for (const [b, w] of VW[mi]) { const m = mapB(b); if (!m) continue; for (const [gb, k] of m) { am[gb] = (am[gb] || 0) + w * k; t += w * k; } }
    if (t > 0) for (const b in am) acc[b] = (acc[b] || 0) + am[b] / t * l; else acc.chest = (acc.chest || 0) + l;
  }
  const top = Object.entries(acc).sort((a, b) => b[1] - a[1]).slice(0, 4), tt = top.reduce((s, x) => s + x[1], 0) || 1;
  let left = 255; top.forEach(([b, w], k) => { const q = k === top.length - 1 ? left : Math.round(w / tt * 255); bw[i * 8 + k] = LBI[b]; bw[i * 8 + 4 + k] = q; left -= q; });
  lamA[i] = Math.round(l * 255);
});

// ---------- 손가락 뼈 (손 뼈 로컬) ----------
const fingerJ = []; const handLocal = (v) => M0.mapHand(v).p.applyMatrix4(handInv);
for (let n = 1; n <= 5; n++) {
  const J = [1, 2, 3].map((j) => handLocal(M0.straight(V3(bh(B0, 'finger' + n + '-' + j + '.L'))))), tip = handLocal(M0.straight(V3(bt(B0, 'finger' + n + '-3.L'))));
  fingerJ.push(J.concat([tip]));
}
const palmC = new THREE.Vector3(); for (let n = 2; n <= 5; n++) palmC.add(fingerJ[n - 1][0]); palmC.multiplyScalar(0.25); palmC.y *= 0.55;
const curlAbs = (d) => Math.atan2(-d.x, -d.y);
const FB = []; let thumbQ = null;
{
  const J = fingerJ[0], d1 = J[1].clone().sub(J[0]).normalize(), d2 = J[2].clone().sub(J[1]).normalize(), d3 = J[3].clone().sub(J[2]).normalize();
  const toPalm = palmC.clone().sub(J[1]); const mv = toPalm.addScaledVector(d2, -toPalm.dot(d2)).normalize();
  let fz = d2.clone().cross(mv).normalize();
  const frame = (d) => { const y = d.clone().negate(), z = fz.clone().addScaledVector(y, -fz.dot(y)).normalize(), x = y.clone().cross(z); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
  const q1 = frame(d1), test = new THREE.Vector3(0, -1, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), -0.3).applyQuaternion(q1);
  if (test.dot(mv) < new THREE.Vector3(0, -1, 0).applyQuaternion(q1).dot(mv)) { fz.negate(); }
  const Q = [frame(d1), frame(d2), frame(d3)]; thumbQ = Q;
  FB.push(['t1', 'hand', J[0], Q[0], 0], ['t2', 't1', J[1].clone().sub(J[0]).applyQuaternion(Q[0].clone().invert()), Q[0].clone().invert().multiply(Q[1]), d1.angleTo(d2)], ['t3', 't2', J[2].clone().sub(J[1]).applyQuaternion(Q[1].clone().invert()), Q[1].clone().invert().multiply(Q[2]), d2.angleTo(d3)]);
}
for (let n = 2; n <= 5; n++) {
  const J = fingerJ[n - 1], f = FN[n - 1], c = [1, 2, 3].map((k) => curlAbs(J[k].clone().sub(J[k - 1])));
  FB.push([f + '1', 'hand', J[0], new THREE.Quaternion(), c[0]], [f + '2', f + '1', J[1].clone().sub(J[0]), new THREE.Quaternion(), c[1] - c[0]], [f + '3', f + '2', J[2].clone().sub(J[1]), new THREE.Quaternion(), c[2] - c[1]]);
}

// ---------- 정점 표시: 손톱 · 손바닥 쪽 · 주름 · 가림 · 손가락 마디 · 손 무게 ----------
const att = new Uint8Array(nP * 4), segA = new Uint8Array(nP), hwA = new Uint8Array(nP);
const loc = P.map((_, i) => posV(i).applyMatrix4(handInv));
const segs = []; fingerJ.forEach((J, n) => { for (let k = 0; k < 3; k++) segs.push({ n, k, a: J[k], b: J[k + 1] }); });
const PN = P.map(() => new THREE.Vector3());
for (let i = 0; i < IDX.length; i += 3) { const a = posV(IDX[i]), b = posV(IDX[i + 1]), c = posV(IDX[i + 2]), n = b.sub(a).cross(c.sub(a)); for (const j of [IDX[i], IDX[i + 1], IDX[i + 2]]) PN[j].add(n); }
P.forEach((mi, i) => { if (Math.abs(V[mi][0]) < 1e-6) PN[i].x = 0; });   // 가운데 줄: 거울 쪽과 합친 법선
PN.forEach((n) => n.normalize());
const handNinv = new THREE.Matrix3().setFromMatrix4(handInv);
P.forEach((mi, i) => {
  const g = groupsOf(mi), q = loc[i], nl = PN[i].clone().applyMatrix3(handNinv).normalize(), l = LAM(mi);
  let nail = 0, palm = 0, crease = 0;
  // 손가락 마디 (반장갑 칠): 가장 무거운 뼈
  let bb = null, bwt = 0; for (const [b, w] of VW[mi]) if (w > bwt) { bwt = w; bb = b; }
  const fm = bb && /^finger[1-5]-([123])\.L$/.exec(bb); segA[i] = l < 0.5 ? 0 : fm ? +fm[1] * 60 : bb && /^(wrist|metacarpal[1-4])\.L$/.test(bb) ? 30 : 0;
  hwA[i] = Math.round(Math.min(1, VW[mi].reduce((s, [b, w]) => s + (isHandB(b) ? w : 0), 0)) * 255);
  if (l > 0.5 && g.wh > 0.3) {
    let best = null, bd = 1e9;
    for (const sg of segs) { const ab = sg.b.clone().sub(sg.a), t = Math.max(0, Math.min(1, q.clone().sub(sg.a).dot(ab) / ab.lengthSq())), d = q.distanceTo(sg.a.clone().addScaledVector(ab, t)); if (d < bd) { bd = d; best = { sg, t, ab }; } }
    palm = sstep(-0.15, 0.55, -nl.x);
    if (best && bd < 0.014) {
      const { sg, t } = best;
      if (sg.k === 2) {
        const dir = best.ab.clone().normalize();
        let dorsal = new THREE.Vector3(1, 0, 0); if (sg.n === 0) dorsal.applyQuaternion(thumbQ[2]);
        dorsal.addScaledVector(dir, -dorsal.dot(dir)).normalize();
        const side = dir.clone().cross(dorsal), rv = q.clone().sub(sg.a.clone().addScaledVector(best.ab, t)), rr = rv.length() || 1;
        const up = rv.dot(dorsal) / rr, lat = Math.abs(rv.dot(side)) / rr;
        nail = sstep(0.38, 0.55, t) * sstep(0.35, 0.7, up) * sstep(0.85, 0.6, lat) * (1 - sstep(1.0, 1.08, t));
      }
      const L = best.ab.length(), da = Math.min(t * L, sg.k < 2 ? (1 - t) * L : 1);
      if (sg.k > 0 || sg.n === 0) crease = Math.exp(-(da * da) / (0.0022 * 0.0022));
    }
  }
  att[i * 4] = Math.round(nail * 255); att[i * 4 + 1] = Math.round(palm * 255); att[i * 4 + 2] = Math.round(crease * 255);
});
// 가림(AO): 이웃 점이 법선 쪽 반구를 얼마나 막는가 — 손가락 사이 · 겨드랑이 · 목 아래 (거울 쪽 점도 같이 셈)
{
  const RA = 0.03, occ = new Float32Array(nP), pts = P.map((_, i) => posV(i)), all = pts.concat(pts.filter((p) => p.x > 1e-6).map((p) => new THREE.Vector3(-p.x, p.y, p.z)));
  const cell = new Map(), key = (x, y, z) => Math.floor(x / RA) + ',' + Math.floor(y / RA) + ',' + Math.floor(z / RA);
  all.forEach((p, i) => { const k = key(p.x, p.y, p.z); (cell.get(k) || cell.set(k, []).get(k)).push(i); });
  for (let i = 0; i < nP; i++) {
    const a = pts[i], n = PN[i]; let s = 0; const cx = Math.floor(a.x / RA), cy = Math.floor(a.y / RA), cz = Math.floor(a.z / RA);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (const j of cell.get((cx + dx) + ',' + (cy + dy) + ',' + (cz + dz)) || []) {
      if (j === i) continue; const b = all[j], d = b.clone().sub(a), d2 = d.lengthSq(); if (d2 > RA * RA || d2 < 1e-10) continue;
      const dl = Math.sqrt(d2), c = d.dot(n) / dl; if (c > 0.1) s += (c - 0.1) * (1 - dl / RA) / (1 + d2 * 6e4);
    }
    occ[i] = s;
  }
  const so = [...occ].sort((a, b) => a - b), o97 = so[Math.floor(nP * 0.97)] || 1;
  for (let i = 0; i < nP; i++) att[i * 4 + 3] = Math.round(Math.min(1, occ[i] / o97) * 255);
}

// ---------- 목 끝 고리: 몸 정점 → 머리 데이터 위치 번호 (왼쪽 · 거울) ----------
const RING = [];
P.forEach((mi, i) => { if (!headRing.has(mi)) return; const m = mirrorOf(mi), a = headP.get(mi), b = m >= 0 ? headP.get(m) : undefined; if (a === undefined || b === undefined) { console.warn('고리 정점 짝 없음', mi); return; } RING.push([i, a, b]); });
console.log('목 끝 고리', RING.length, '(머리 쪽 고리 전체', headRing.size + ')');

// ---------- 큰 변형 6개 ----------
const tlist = [];
for (const r of RACE) for (const g of ['female', 'male']) {
  const t = TG[r + '-' + g], src = V.map((v, mi) => { const d = t.get(mi); return d ? [v[0] + d[0], v[1] + d[1], v[2] + d[2]] : v; }), m = mapShape(src).pos, ent = [];
  for (let i = 0; i < nP; i++) { const dx = m[i * 3] - pos[i * 3], dy = m[i * 3 + 1] - pos[i * 3 + 1], dz = m[i * 3 + 2] - pos[i * 3 + 2]; if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) > 2e-5) ent.push([i, dx, dy, dz]); }
  tlist.push({ n: r + '-' + g, ent });
}

// ---------- 쓰기 ----------
const chunks = []; let off = 0;
const put = (ta) => { const b = Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength); const pad = (4 - (b.length % 4)) % 4; const o = off; chunks.push(b, Buffer.alloc(pad)); off += b.length + pad; return [o, ta.length]; };
const H = { v: 1, src: 'MakeHuman hm08 base mesh, default rig weights, macrodetails targets (CC0 1.0) — github.com/makehumancommunity/makehuman', nP, nI: IDX.length, bones: LB,
  fb: FB.map(([n, p, v, q, rc]) => [n, p, v.toArray().map((x) => +x.toFixed(5)), q.toArray().map((x) => +x.toFixed(5)), +rc.toFixed(4)]), ring: RING, targets: [], buf: {} };
H.buf.pos = put(pos); H.buf.idx = put(new Uint16Array(IDX)); H.buf.bw = put(bw); H.buf.att = put(att);
H.buf.s = put(new Uint16Array(Array.from(sArr, (s) => Math.max(0, Math.min(65535, Math.round((s + 0.2) * 10000))))));   // (s + 0.2m) × 1e4
H.buf.lam = put(lamA); H.buf.seg = put(segA); H.buf.hw = put(hwA);
let tb = 0;
for (const t of tlist) {
  let mx = 0; for (const e of t.ent) mx = Math.max(mx, Math.abs(e[1]), Math.abs(e[2]), Math.abs(e[3]));
  const sc = (mx || 1) / 32767, ix = new Uint16Array(t.ent.length), dv = new Int16Array(t.ent.length * 3);
  t.ent.forEach(([i, x, y, z], k) => { ix[k] = i; dv[k * 3] = Math.round(x / sc); dv[k * 3 + 1] = Math.round(y / sc); dv[k * 3 + 2] = Math.round(z / sc); });
  H.targets.push({ n: t.n, c: t.ent.length, s: sc, i: put(ix)[0], d: put(dv)[0] }); tb += t.ent.length * 8;
}
const hj = Buffer.from(JSON.stringify(H), 'utf8'), hpad = (4 - ((8 + hj.length) % 4)) % 4;
const head = Buffer.alloc(8); head.write('LDB1', 0, 'ascii'); head.writeUInt32LE(hj.length + hpad, 4);
const bin = Buffer.concat([head, hj, Buffer.alloc(hpad, 32), ...chunks]);
fs.writeFileSync(path.join(OUT, 'body.bin'), bin);
console.log('body.bin', (bin.length / 1024).toFixed(0) + 'KB', '(gzip ' + (require('zlib').gzipSync(bin, { level: 9 }).length / 1024).toFixed(0) + 'KB)', '정점', nP, '삼각형', IDX.length / 3, '변형 바이트', (tb / 1024).toFixed(0) + 'KB');
const bb = [[9, 9, 9], [-9, -9, -9]]; for (let i = 0; i < nP; i++) for (let k = 0; k < 3; k++) { bb[0][k] = Math.min(bb[0][k], pos[i * 3 + k]); bb[1][k] = Math.max(bb[1][k], pos[i * 3 + k]); }
console.log('범위(m)', bb.map((a) => a.map((x) => x.toFixed(3)).join(',')).join(' ~ '));
// 확인: 높이마다 몸통 단면(게임 좌표, 팔 섞임 < 0.1) vs 예전 단면
for (const y of [0.95, 1.05, 1.2, 1.34, 1.40, 1.445, 1.48, 1.51]) {
  let rx = 0, fr = -9, bk = 9; for (let i = 0; i < nP; i++) { if (lamA[i] > 25 || Math.abs(pos[i * 3 + 1] - y) > 0.012) continue; rx = Math.max(rx, pos[i * 3]); fr = Math.max(fr, pos[i * 3 + 2]); bk = Math.min(bk, pos[i * 3 + 2]); }
  const pr = profAt(y); console.log('  단면', y.toFixed(3), '가로', rx.toFixed(3), '/', pr[1].toFixed(3), '앞', fr.toFixed(3), '/', (pr[5] + pr[2]).toFixed(3), '뒤', bk.toFixed(3), '/', (pr[5] - pr[3]).toFixed(3));
}
