// ============================================================
// tools/human_bake_limb.js — MakeHuman(CC0) 원본에서 팔·손 데이터 굽기 → assets/human/limb.bin
//  + 여성 체형 비율 (남성 몸 단면 대비) 을 04_body.js 에 넣을 표로 출력
//  사용: node tools/human_bake_limb.js <MakeHuman makehuman/data 폴더> [three.js 경로]
//  원본: github.com/makehumancommunity/makehuman (master) makehuman/data — base.obj(hm08) · rigs/default_weights.mhw ·
//        rigs/default.mhskel · targets/macrodetails/{african,asian,caucasian}-{female,male}-young.target (CC0 1.0)
//  만드는 것 (왼팔만 — 오른팔은 게임이 x 를 뒤집어 씀):
//   · 팔·손 피부(팔·손 뼈 무게 합 ≥ 0.5 인 면) — 위치는 게임 몸의 바인드 자세(A 자세, 미터) 좌표로 옮겨 둠
//     옮기기: ① MakeHuman 팔꿈치(약 46° 굽음)를 같은 무게로 펴고(선형 혼합 스키닝) ② 팔은 어깨→팔꿈치→손목 축을 게임 뼈 길이에 맞춰 늘이고
//     단면은 게임 팔 단면(ARM)에 맞춤(소매 속에 들어가게) ③ 손은 손목·손허리뼈 기준 닮음 변환(크기만 바뀜) — 손가락 관절 위치를 그대로 새 손가락 뼈로
//   · 정점마다: 게임 뼈 무게(4개) · 팔 위치 s(어깨에서 m — 소매 아래만 그릴 때) · 손톱 · 손바닥 쪽 · 손가락 주름 · 가림(AO)
//   · 손가락 뼈 15개(엄지·검지·중지·약지·소지 × 3마디): 손 뼈 기준 위치 · 쉬는 방향(쿼터니언) · 쉬는 굽힘(게임 손가락 각도에서 뺌)
//   · 지역 × 성별 큰 변형 6개(옮긴 좌표계의 차이 — 정점마다 선형 부분을 같이 곱함)
// ============================================================
const fs = require('fs'), path = require('path');
const D = process.argv[2];
let THREE; try { THREE = require(process.argv[3] || 'three'); } catch (e) { THREE = require(path.join(__dirname, '..', '..', '..', '..', 'node_modules', 'three')); }
if (!D || !fs.existsSync(path.join(D, '3dobjs/base.obj'))) { console.error('사용: node tools/human_bake_limb.js <makehuman/data> [three]'); process.exit(1); }
const OUT = path.join(__dirname, '..', 'assets', 'human');
fs.mkdirSync(OUT, { recursive: true });
const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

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
// 정점마다 뼈 무게
const VW = V.map(() => []); for (const b in WT) for (const [i, w] of WT[b]) VW[i].push([b, w]);
const S = 0.105;   // 원본 단위 → m (키 1.78m)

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

// ---------- 팔 고르기 ----------
const isArmB = (b) => /^(upperarm0[12]|lowerarm0[12]|wrist|metacarpal[1-4]|finger[1-5]-[123])\.L$/.test(b);
const isForeB = (b) => /^(lowerarm0[12]|wrist|metacarpal[1-4]|finger[1-5]-[123])\.L$/.test(b);
const isHandB = (b) => /^(wrist|metacarpal[1-4]|finger[1-5]-[123])\.L$/.test(b);
// 어깨(삼각근) 덮개(shoulder01)도 팔로 셈 — 민소매에서 팔 윗가장자리가 몸통 옷 속으로 들어가게
const armW = V.map((_, i) => VW[i].reduce((s, [b, w]) => s + (isArmB(b) || b === 'shoulder01.L' ? w : 0), 0));
const armF = F.filter((f) => f.g === 'body' && f.v.every((x) => armW[x] >= 0.3));   // 0.3: 팔 윗가장자리가 어깨 위 · 겨드랑이에서 몸통 속으로 들어가게
const P = [], pOf = new Map(); const pid = (mi) => { let p = pOf.get(mi); if (p === undefined) { p = P.length; P.push(mi); pOf.set(mi, p); } return p; };
const IDX = []; for (const f of armF) { const q = f.v.map(pid); for (let k = 1; k + 1 < q.length; k++) IDX.push(q[0], q[k], q[k + 1]); }
console.log('팔 정점', P.length, '삼각형', IDX.length / 3);

// ---------- 게임 뼈로 무게 옮기기 ----------
//  한쪽 목록: 0 chest · 1 clav · 2 sh · 3 el · 4 hand · 5~19 손가락 (t·i·m·r·p × 1~3)
const LB = ['chest', 'clav', 'sh', 'el', 'hand'], FN = ['t', 'i', 'm', 'r', 'p'];
for (const f of FN) for (let j = 1; j <= 3; j++) LB.push(f + j);
const LBI = {}; LB.forEach((n, i) => { LBI[n] = i; });
const mapB = (b) => {
  let m;
  if ((m = /^finger([1-5])-([123])\.L$/.exec(b))) return [[FN[+m[1] - 1] + m[2], 1]];
  if (/^(wrist|metacarpal[1-4])\.L$/.test(b)) return [['hand', 1]];
  if (/^lowerarm0[12]\.L$/.test(b)) return [['el', 1]];
  if (/^upperarm0[12]\.L$/.test(b)) return [['sh', 1]];
  if (/^shoulder01\.L$/.test(b)) return [['clav', 0.5], ['sh', 0.5]];
  if (/^clavicle\.L$/.test(b)) return [['clav', 1]];
  return [['chest', 1]];
};

// ---------- 모양 (남녀 · 지역 섞기) ----------
const shapeOf = (mix, g) => {   // g: 1 = 남, 0 = 여 — 반환: 원본 단위 정점 배열 (몸 전체)
  const out = V.map((v) => v.slice());
  RACE.forEach((r, i) => { for (const [sex, w] of [['male', mix[i] * g], ['female', mix[i] * (1 - g)]]) { if (!w) continue; for (const [mi, d] of TG[r + '-' + sex]) for (let k = 0; k < 3; k++) out[mi][k] += d[k] * w; } });
  return out;
};
const AVG = [0.3, 0.3, 0.4];
const PM = shapeOf(AVG, 1), PF = shapeOf(AVG, 0);

// ---------- 팔 옮기기 (모양마다: 그 모양의 관절로 펴고 게임 뼈 길이·단면에 맞춤 → 팔 길이·손 위치는 늘 게임 뼈대 그대로, 굵기·생김만 모양마다 다름) ----------
const B0 = V;   // 기본 메시(중성)
const ref = (r, ax) => r.clone().addScaledVector(ax, -r.dot(ax)).normalize();
const g1 = ref(new THREE.Vector3(0, 0, 1), gA), g2 = gA.clone().cross(g1);
// 단면 맞춤 k(s): [g1 옮김(m), g1 배율(m/단위), g2 옮김, g2 배율] — 원본 단면의 가운데를 게임 단면 가운데로 옮기고 크기를 맞춤 (남성 평균에서 재서 채움 · 처음엔 원본 비율)
let KF = null;
const kAt = (s) => {
  if (!KF) return [0, S, 0, S];
  const i = Math.max(0, Math.min(KF.length - 1, (s + 0.08) / 0.01)), i0 = Math.floor(i), i1 = Math.min(KF.length - 1, i0 + 1), t = i - i0;
  return KF[i0].map((x, k) => x + (KF[i1][k] - x) * t);
};
// 정점 무게 묶음: 위팔쪽(어깨·위팔·기타) · 아래팔 · 손 (+ 팔꿈치 아래 사슬 무게)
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
  // 손 틀(편 뒤): 손목 → 가운뎃손가락 뿌리, 검지 뿌리 - 새끼 뿌리 · 크기는 게임 손(가운뎃손가락 뿌리 0.094m)에 맞춤 (성별 손 크기는 게임이 따로 곱함)
  const MCP = (n) => straight(V3(bh(src, 'finger' + n + '-1.L')));
  const hA = MCP(3).sub(W2).normalize(), hB0 = MCP(2).sub(MCP(5)), hB = hB0.clone().addScaledVector(hA, -hB0.dot(hA)).normalize(), hC = hA.clone().cross(hB);
  const sH = 0.094 / MCP(3).distanceTo(W2);
  // 팔 회전 기준: 위팔 = 원본 팔꿈치가 굽는 쪽(앞) ↔ 게임 +z · 아래팔 = 편 손의 검지 쪽 ↔ 게임 손 +z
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
  // 편 자세의 원본 점: 선형 혼합 (아래팔 사슬 무게만큼 팔꿈치 회전)
  const unbend = (v, wfore) => v.clone().multiplyScalar(1 - wfore).add(straight(v).multiplyScalar(wfore));
  function mapVertex(mi) {
    const g = groupsOf(mi), v0 = unbend(V3(src[mi]), g.wfore), p = new THREE.Vector3(); let s = 0;
    const add = (m, w) => { if (w <= 0) return; p.addScaledVector(m.p, w); s += m.s * w; };
    add(mapArm(v0, mu1, mu2), g.wu); add(mapArm(v0, mf1, mf2), g.wf); add(mapHand(v0), g.wh);
    return { p, s };
  }
  return { mapVertex, mapHand, straight, sH, bend: dU.angleTo(dF), twist: mu1.angleTo(mf1) };
}
const M0 = makeMap(B0);
console.log('팔꿈치 굽힘(원본)', (M0.bend * 180 / Math.PI).toFixed(1) + '°', '위팔·아래팔 기준 비틀림', (M0.twist * 180 / Math.PI).toFixed(1) + '°', '손 크기 배율', (M0.sH / S).toFixed(3));

// ---------- 단면 맞춤: 게임 팔 단면(ARM, 04_body.js)과 원본 팔(S 배율로 옮긴 것)의 앞·뒤·바깥·안 크기 비교 ----------
const ARM = [[-0.06, 0.048, 0.050, 0.050, 0.004, 0], [0.0, 0.053, 0.057, 0.055, 0.005, 0], [0.06, 0.050, 0.054, 0.053, 0.003, 0], [0.13, 0.044, 0.050, 0.045, 0, 0.002],
  [0.21, 0.040, 0.044, 0.041, 0, 0], [0.28, 0.036, 0.037, 0.039, 0, -0.002], [0.33, 0.039, 0.041, 0.040, 0, 0], [0.40, 0.035, 0.037, 0.035, 0, 0],
  [0.47, 0.029, 0.033, 0.031, 0, 0], [0.53, 0.021, 0.030, 0.028, 0, 0], [0.565, 0.020, 0.029, 0.027, 0, 0]];
const armProf = (s) => { let i = 0; while (i < ARM.length - 2 && s > ARM[i + 1][0]) i++; const a = ARM[i], b = ARM[i + 1], t = Math.max(0, Math.min(1, (s - a[0]) / (b[0] - a[0]))); return a.map((x, k) => x + (b[k] - x) * t); };
function measure(src) {   // src = makeMap(모양) · s 1cm 칸마다 [g1+, g1-, g2+, g2-] 최댓값 (게임 좌표, m) — 위팔·아래팔만 (손 무게 < 0.3)
  const bins = [];
  for (const mi of P) {
    const g = groupsOf(mi); if (g.wh > 0.3) continue;
    const { p, s } = src.mapVertex(mi), d = p.clone().sub(G_sh), a = d.dot(gA), r1 = d.dot(g1), r2 = d.dot(g2);
    const i = Math.round((a + 0.08) / 0.01); if (i < 0) continue; const b = bins[i] || (bins[i] = [0, 0, 0, 0]);
    b[0] = Math.max(b[0], r1); b[1] = Math.max(b[1], -r1); b[2] = Math.max(b[2], r2); b[3] = Math.max(b[3], -r2);
  }
  return bins;
}
{
  const bins = measure(makeMap(PM)), n = bins.length, raw = [];
  // 게임 단면(팔 뼈 로컬): x = ox ± rx, z = oz + 앞(+)/뒤(-) · g1 = 로컬 +z, g2 = 로컬 -x (왼팔 바인드: 로컬 x 가 바깥 위)
  //  → g1: 가운데 oz + (앞-뒤)/2, 반폭 (앞+뒤)/2 · g2: 가운데 -ox, 반폭 rx
  const gx = gaxis('shL', new THREE.Vector3(1, 0, 0)), sg2 = Math.sign(g2.dot(gx)) || -1;   // g2 가 로컬 +x 면 +1
  for (let i = 0; i < n; i++) {
    const s = i * 0.01 - 0.08, R = armProf(s), b = bins[i];
    if (!b || s < -0.06 || s > 0.565) { raw.push(null); continue; }
    const cg1 = R[5] + (R[2] - R[3]) / 2, hg1 = (R[2] + R[3]) / 2, cg2 = sg2 * R[4], hg2 = R[1];
    const cm1 = (b[0] - b[1]) / 2, hm1 = (b[0] + b[1]) / 2, cm2 = (b[2] - b[3]) / 2, hm2 = (b[2] + b[3]) / 2;
    const q1 = Math.max(0.75, Math.min(1.3, hg1 / Math.max(1e-4, hm1))), q2 = Math.max(0.75, Math.min(1.3, hg2 / Math.max(1e-4, hm2)));
    raw.push([cg1 - cm1 * q1, S * q1, cg2 - cm2 * q2, S * q2]);
  }
  // 빈 칸은 이웃 값 · 부드럽게(가우스 3cm)
  let last = [0, S, 0, S]; for (let i = 0; i < raw.length; i++) { if (raw[i]) last = raw[i]; else raw[i] = last; }
  KF = raw.map((_, i) => { const o = [0, 0, 0, 0]; let ws = 0; for (let j = -6; j <= 6; j++) { const q = raw[Math.max(0, Math.min(raw.length - 1, i + j))], w = Math.exp(-(j * j) / 9); ws += w; for (let k = 0; k < 4; k++) o[k] += q[k] * w; } return o.map((x) => x / ws); });
  // 손목 쪽(0.50 → 0.55)은 손 닮음 변환으로 이어지게 (옮김 0 · 배율 sH)
  KF = KF.map((k, i) => { const s = i * 0.01 - 0.08, t = Math.max(0, Math.min(1, (s - 0.5) / 0.05)), e = t * t * (3 - 2 * t); return [k[0] * (1 - e), k[1] + (M0.sH - k[1]) * e, k[2] * (1 - e), k[3] + (M0.sH - k[3]) * e]; });
  console.log('단면 맞춤 (s: g1 옮김mm 배율 · g2 옮김mm 배율)');
  for (let i = 2; i < KF.length; i += 6) console.log('  s', (i * 0.01 - 0.08).toFixed(2), (KF[i][0] * 1000).toFixed(1), (KF[i][1] / S).toFixed(2), (KF[i][2] * 1000).toFixed(1), (KF[i][3] / S).toFixed(2));
}

// ---------- 정점 굽기 ----------
const nP = P.length, pos = new Float32Array(nP * 3), sArr = new Float32Array(nP), bw = new Uint8Array(nP * 8);
P.forEach((mi, i) => {
  const m = M0.mapVertex(mi); pos.set([m.p.x, m.p.y, m.p.z], i * 3); sArr[i] = m.s;
  // 게임 뼈 무게
  const acc = {}; for (const [b, w] of VW[mi]) for (const [gb, k] of mapB(b)) acc[gb] = (acc[gb] || 0) + w * k;
  const top = Object.entries(acc).sort((a, b) => b[1] - a[1]).slice(0, 4), t = top.reduce((s, x) => s + x[1], 0) || 1;
  let left = 255; top.forEach(([b, w], k) => { const q = k === top.length - 1 ? left : Math.round(w / t * 255); bw[i * 8 + k] = LBI[b]; bw[i * 8 + 4 + k] = q; left -= q; });
});
// 손가락 뼈: 원본 관절 → 편 뒤 → 손 닮음 → 게임 손 뼈 로컬
const fingerJ = []; const handLocal = (v) => M0.mapHand(v).p.applyMatrix4(handInv);
for (let n = 1; n <= 5; n++) {
  const J = [1, 2, 3].map((j) => handLocal(M0.straight(V3(bh(B0, 'finger' + n + '-' + j + '.L'))))), tip = handLocal(M0.straight(V3(bt(B0, 'finger' + n + '-3.L'))));
  fingerJ.push(J.concat([tip]));
}
// 손바닥 쪽: 왼손은 손 로컬 -x (게임 엄지가 -x 쪽) — 확인용 출력
const palmC = new THREE.Vector3(); for (let n = 2; n <= 5; n++) palmC.add(fingerJ[n - 1][0]); palmC.multiplyScalar(0.25); palmC.y *= 0.55;
console.log('손가락 뿌리(손 로컬 m)', fingerJ.map((J) => J[0].toArray().map((x) => x.toFixed(3)).join(',')).join(' | '));
console.log('손가락 끝', fingerJ.map((J) => J[3].toArray().map((x) => x.toFixed(3)).join(',')).join(' | '));
// 쉬는 방향: 검지~소지는 손 틀 그대로(단위 회전) · 굽힘은 z 축 — 쉬는 굽힘 = 각 마디가 -y 에서 손바닥(-x) 쪽으로 기운 각(부모 대비)
const curlAbs = (d) => Math.atan2(-d.x, -d.y);
const FB = [];   // [이름, 부모, 위치(부모 로컬), 쿼터니언(부모 로컬), 쉬는 굽힘]
let thumbQ = null;   // 엄지 마디 틀(손 로컬, 절대) — 손톱 방향용
// 엄지: 마디 방향을 -y 로, 굽힘 축 z = 엄지가 손바닥 가운데로 말리는 면의 법선
{
  const J = fingerJ[0], d1 = J[1].clone().sub(J[0]).normalize(), d2 = J[2].clone().sub(J[1]).normalize(), d3 = J[3].clone().sub(J[2]).normalize();
  const toPalm = palmC.clone().sub(J[1]); const mv = toPalm.addScaledVector(d2, -toPalm.dot(d2)).normalize();
  let fz = d2.clone().cross(mv).normalize();   // 이 축으로 +각 회전하면 끝이 손바닥 쪽으로 — 게임 규칙(rotation.z = -s·각)에 맞추려 아래서 부호 맞춤
  const frame = (d) => { const y = d.clone().negate(), z = fz.clone().addScaledVector(y, -fz.dot(y)).normalize(), x = y.clone().cross(z); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
  // 왼손 규칙: rotation.z = -각 → z 축 둘레 -각 회전이 손바닥 쪽이어야 함. 확인: (0,-1,0) 을 z 둘레 -0.3 돌린 점이 손바닥 가운데에 더 가까워야
  const q1 = frame(d1), test = new THREE.Vector3(0, -1, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), -0.3).applyQuaternion(q1);
  if (test.dot(mv) < new THREE.Vector3(0, -1, 0).applyQuaternion(q1).dot(mv)) { fz.negate(); }
  const Q = [frame(d1), frame(d2), frame(d3)]; thumbQ = Q;
  const rest2 = d1.angleTo(d2), rest3 = d2.angleTo(d3);
  FB.push(['t1', 'hand', J[0], Q[0], 0], ['t2', 't1', J[1].clone().sub(J[0]).applyQuaternion(Q[0].clone().invert()), Q[0].clone().invert().multiply(Q[1]), rest2], ['t3', 't2', J[2].clone().sub(J[1]).applyQuaternion(Q[1].clone().invert()), Q[1].clone().invert().multiply(Q[2]), rest3]);
  // 예전 엄지(thumb1 쉬는 방향)와 비교
  const oldDir = new THREE.Vector3(0, -1, 0).applyEuler(new THREE.Euler(-0.75, 0, -0.32));
  console.log('엄지 방향 차이(예전 thumb1 대비)', (oldDir.angleTo(d1) * 180 / Math.PI).toFixed(1) + '°', '쉬는 굽힘', rest2.toFixed(2), rest3.toFixed(2));
}
for (let n = 2; n <= 5; n++) {
  const J = fingerJ[n - 1], f = FN[n - 1], c = [1, 2, 3].map((k) => curlAbs(J[k].clone().sub(J[k - 1])));
  FB.push([f + '1', 'hand', J[0], new THREE.Quaternion(), c[0]], [f + '2', f + '1', J[1].clone().sub(J[0]), new THREE.Quaternion(), c[1] - c[0]], [f + '3', f + '2', J[2].clone().sub(J[1]), new THREE.Quaternion(), c[2] - c[1]]);
}
console.log('쉬는 굽힘', FB.map((b) => b[0] + ' ' + b[4].toFixed(2)).join(' · '));

// ---------- 정점 표시: 손톱 · 손바닥 쪽 · 주름 · 가림 ----------
const att = new Uint8Array(nP * 4);
const posV = (i) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
const loc = P.map((_, i) => posV(i).applyMatrix4(handInv));   // 손 로컬
// 손가락 마디 축 (손 로컬): 마디마다 [시작, 끝]
const segs = []; fingerJ.forEach((J, n) => { for (let k = 0; k < 3; k++) segs.push({ n, k, a: J[k], b: J[k + 1] }); });
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// 위치 법선 (팔 삼각형)
const PN = P.map(() => new THREE.Vector3());
for (let i = 0; i < IDX.length; i += 3) { const a = posV(IDX[i]), b = posV(IDX[i + 1]), c = posV(IDX[i + 2]), n = b.sub(a).cross(c.sub(a)); for (const j of [IDX[i], IDX[i + 1], IDX[i + 2]]) PN[j].add(n); }
PN.forEach((n) => n.normalize());
const handNinv = new THREE.Matrix3().setFromMatrix4(handInv);
P.forEach((mi, i) => {
  const g = groupsOf(mi), q = loc[i], nl = PN[i].clone().applyMatrix3(handNinv).normalize();
  let nail = 0, palm = 0, crease = 0;
  if (g.wh > 0.3) {
    // 가장 가까운 손가락 마디
    let best = null, bd = 1e9;
    for (const sg of segs) { const ab = sg.b.clone().sub(sg.a), t = Math.max(0, Math.min(1, q.clone().sub(sg.a).dot(ab) / ab.lengthSq())), d = q.distanceTo(sg.a.clone().addScaledVector(ab, t)); if (d < bd) { bd = d; best = { sg, t, ab }; } }
    // 손바닥 쪽: 손 로컬 -x (엄지 마디는 엄지 말림 방향)
    palm = sstep(-0.15, 0.55, -nl.x);
    if (best && bd < 0.014) {
      const { sg, t } = best;
      if (sg.k === 2) {
        // 손톱: 끝마디 등쪽 · 끝 55% · 가운데 폭
        const dir = best.ab.clone().normalize();
        let dorsal = new THREE.Vector3(1, 0, 0); if (sg.n === 0) dorsal.applyQuaternion(thumbQ[2]);   // 손바닥 쪽 = 마디 틀 -x, 손톱 = +x
        dorsal.addScaledVector(dir, -dorsal.dot(dir)).normalize();
        const side = dir.clone().cross(dorsal), rv = q.clone().sub(sg.a.clone().addScaledVector(best.ab, t)), rr = rv.length() || 1;
        const up = rv.dot(dorsal) / rr, lat = Math.abs(rv.dot(side)) / rr;
        nail = sstep(0.38, 0.55, t) * sstep(0.35, 0.7, up) * sstep(0.85, 0.6, lat) * (1 - sstep(1.0, 1.08, t));
      }
      // 주름: 마디 사이 관절(시작점 t≈0, 끝마디 제외한 끝 t≈1) 가까이
      const L = best.ab.length(), da = Math.min(t * L, sg.k < 2 ? (1 - t) * L : 1);
      if (sg.k > 0 || sg.n === 0) crease = Math.exp(-(da * da) / (0.0022 * 0.0022));
    }
  }
  att[i * 4] = Math.round(nail * 255); att[i * 4 + 1] = Math.round(palm * 255); att[i * 4 + 2] = Math.round(crease * 255);
});
// 가림(AO): 이웃 점이 법선 쪽 반구를 얼마나 막는가 — 손가락 사이 · 겨드랑이 쪽
{
  const RA = 0.025, occ = new Float32Array(nP), pts = P.map((_, i) => posV(i));
  const cell = new Map(), key = (x, y, z) => Math.floor(x / RA) + ',' + Math.floor(y / RA) + ',' + Math.floor(z / RA);
  pts.forEach((p, i) => { const k = key(p.x, p.y, p.z); (cell.get(k) || cell.set(k, []).get(k)).push(i); });
  for (let i = 0; i < nP; i++) {
    const a = pts[i], n = PN[i]; let s = 0; const cx = Math.floor(a.x / RA), cy = Math.floor(a.y / RA), cz = Math.floor(a.z / RA);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (const j of cell.get((cx + dx) + ',' + (cy + dy) + ',' + (cz + dz)) || []) {
      if (j === i) continue; const b = pts[j], d = b.clone().sub(a), d2 = d.lengthSq(); if (d2 > RA * RA || d2 < 1e-10) continue;
      const dl = Math.sqrt(d2), c = d.dot(n) / dl; if (c > 0.1) s += (c - 0.1) * (1 - dl / RA) / (1 + d2 * 6e4);
    }
    occ[i] = s;
  }
  const so = [...occ].sort((a, b) => a - b), o97 = so[Math.floor(nP * 0.97)] || 1;
  for (let i = 0; i < nP; i++) att[i * 4 + 3] = Math.round(Math.min(1, occ[i] / o97) * 255);
}

// ---------- 큰 변형 6개 (옮긴 좌표 · 정점마다 선형 부분 L 을 곱한 차이) ----------
const tlist = [];
for (const r of RACE) for (const g of ['female', 'male']) {
  const t = TG[r + '-' + g], src = V.map((v, mi) => { const d = t.get(mi); return d ? [v[0] + d[0], v[1] + d[1], v[2] + d[2]] : v; }), MT = makeMap(src), ent = [];
  for (let i = 0; i < nP; i++) { const p = MT.mapVertex(P[i]).p, v = p.sub(posV(i)); if (Math.abs(v.x) + Math.abs(v.y) + Math.abs(v.z) > 2e-5) ent.push([i, v]); }
  tlist.push({ n: r + '-' + g, ent });
}

// ---------- 쓰기 ----------
const chunks = []; let off = 0;
const put = (ta) => { const b = Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength); const pad = (4 - (b.length % 4)) % 4; const o = off; chunks.push(b, Buffer.alloc(pad)); off += b.length + pad; return [o, ta.length]; };
const H = { v: 1, src: 'MakeHuman hm08 base mesh, default rig weights, macrodetails targets (CC0 1.0) — github.com/makehumancommunity/makehuman', nP, nI: IDX.length, bones: LB, fb: FB.map(([n, p, v, q, rc]) => [n, p, v.toArray().map((x) => +x.toFixed(5)), q.toArray().map((x) => +x.toFixed(5)), +rc.toFixed(4)]), targets: [], buf: {} };
H.buf.pos = put(pos); H.buf.idx = put(new Uint16Array(IDX)); H.buf.bw = put(bw); H.buf.att = put(att);
H.buf.s = put(new Uint16Array(Array.from(sArr, (s) => Math.max(0, Math.min(65535, Math.round((s + 0.1) * 10000))))));   // (s + 0.1m) × 1e4
let tb = 0;
for (const t of tlist) {
  let mx = 0; for (const [, v] of t.ent) mx = Math.max(mx, Math.abs(v.x), Math.abs(v.y), Math.abs(v.z));
  const sc = (mx || 1) / 32767, ix = new Uint16Array(t.ent.length), dv = new Int16Array(t.ent.length * 3);
  t.ent.forEach(([i, v], k) => { ix[k] = i; dv[k * 3] = Math.round(v.x / sc); dv[k * 3 + 1] = Math.round(v.y / sc); dv[k * 3 + 2] = Math.round(v.z / sc); });
  H.targets.push({ n: t.n, c: t.ent.length, s: sc, i: put(ix)[0], d: put(dv)[0] }); tb += t.ent.length * 8;
}
const hj = Buffer.from(JSON.stringify(H), 'utf8'), hpad = (4 - ((8 + hj.length) % 4)) % 4;
const head = Buffer.alloc(8); head.write('LDL1', 0, 'ascii'); head.writeUInt32LE(hj.length + hpad, 4);
const bin = Buffer.concat([head, hj, Buffer.alloc(hpad, 32), ...chunks]);
fs.writeFileSync(path.join(OUT, 'limb.bin'), bin);
console.log('limb.bin', (bin.length / 1024).toFixed(0) + 'KB', '(gzip ' + (require('zlib').gzipSync(bin, { level: 9 }).length / 1024).toFixed(0) + 'KB)', '정점', nP, '삼각형', IDX.length / 3, '변형 바이트', (tb / 1024).toFixed(0) + 'KB');

// ---------- 여성 체형 비율: 남·여 원본(지역 평균)의 몸 단면을 같은 해부 높이에서 비교 ----------
//  높이 맞춤: 원본 엉덩관절 · 어깨관절 · 목 뿌리 ↔ 게임 0.92 · 1.421 · 1.52 (사이는 직선) · 여성 쪽은 몸통 길이를 남성에 맞춰 크기 보정
function bodyRatios() {
  const J = (Pp, b) => V3(bh(Pp, b));
  const lm = (Pp) => ({ hip: J(Pp, 'upperleg01.L'), sh: J(Pp, 'upperarm01.L'), nk: J(Pp, 'neck01'), knee: J(Pp, 'lowerleg01.L'), ank: J(Pp, 'foot.L'), el: J(Pp, 'lowerarm01.L'), wr: J(Pp, 'wrist.L') });
  const Lm = lm(PM), Lf = lm(PF);
  const torsoLen = (L) => L.nk.y - L.hip.y;
  const kf = torsoLen(Lm) / torsoLen(Lf);   // 여성 크기 보정
  const isTorso = (mi) => { let l = 0; for (const [b, w] of VW[mi]) if (/^(upperleg|lowerleg|foot|toe)/.test(b)) l += w; let ar = 0; for (const [b, w] of VW[mi]) if (/^(upperarm|lowerarm|wrist|metacarpal|finger)/.test(b)) ar += w; return ar < 0.15 && l < 0.5; };
  const gy2my = (L, y) => { const pts = [[0.92, L.hip.y], [1.421, L.sh.y], [1.52, L.nk.y]]; let i = 0; while (i < pts.length - 2 && y > pts[i + 1][0]) i++; const a = pts[i], b = pts[i + 1]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); };
  const spineZ = (Pp, my) => { const bs = ['pelvis.L', 'spine05', 'spine04', 'spine03', 'spine02', 'spine01', 'neck01']; const pts = bs.map((b) => SK.bones[b] ? J(Pp, b) : null).filter(Boolean).sort((a, b) => a.y - b.y); let i = 0; while (i < pts.length - 2 && my > pts[i + 1].y) i++; const a = pts[i], b = pts[i + 1], t = Math.max(0, Math.min(1, (my - a.y) / (b.y - a.y))); return a.z + (b.z - a.z) * t; };
  const slice = (Pp, L, gy, isT) => {
    const my = gy2my(L, gy), band = 0.12, cz = spineZ(Pp, my); let rx = 0, fr = 0, bk = 0, n = 0;
    for (let mi = 0; mi < V.length; mi++) { if (!isT(mi)) continue; const p = Pp[mi]; if (Math.abs(p[1] - my) > band) continue; rx = Math.max(rx, Math.abs(p[0])); fr = Math.max(fr, p[2] - cz); bk = Math.max(bk, cz - p[2]); n++; }
    return [rx, fr, bk, n];
  };
  const bodyV = new Set(); for (const f of F) if (f.g === 'body') for (const x of f.v) bodyV.add(x);
  const isT = (mi) => bodyV.has(mi) && isTorso(mi);
  const out = { torso: [], pelvis: [] };
  for (const y of [0.95, 1.00, 1.05, 1.12, 1.20, 1.27, 1.34, 1.40, 1.445, 1.48, 1.51, 1.535]) { const m = slice(PM, Lm, y, isT), f = slice(PF, Lf, y, isT); out.torso.push([y, ...[0, 1, 2].map((k) => +(f[k] * kf / Math.max(1e-6, m[k])).toFixed(3))]); }
  // 골반: 다리 무게도 포함 (엉덩이)
  const isP = (mi) => { if (!bodyV.has(mi)) return false; let ar = 0; for (const [b, w] of VW[mi]) if (/^(upperarm|lowerarm|wrist|metacarpal|finger)/.test(b)) ar += w; return ar < 0.15; };
  for (const y of [0.875, 0.90, 0.935, 0.98, 1.045]) { const m = slice(PM, Lm, y, isP), f = slice(PF, Lf, y, isP); out.pelvis.push([y, ...[0, 1, 2].map((k) => +(f[k] * kf / Math.max(1e-6, m[k])).toFixed(3))]); }
  // 팔 · 다리 · 목: 뼈 축 둘레 반지름 비 (축 위 상대 위치 t 마다)
  const limbR = (Pp, a, b, re, t) => { const A = a, Bv = b, ax = Bv.clone().sub(A), L2 = ax.lengthSq(); let r = [], c = A.clone().addScaledVector(ax, t); for (let mi = 0; mi < V.length; mi++) { if (!bodyV.has(mi)) continue; let w = 0; for (const [bn, ww] of VW[mi]) if (re.test(bn)) w += ww; if (w < 0.6) continue; const p = V3(Pp[mi]), tt = p.clone().sub(A).dot(ax) / L2; if (Math.abs(tt - t) > 0.06) continue; r.push(p.clone().sub(A).addScaledVector(ax, -tt).length()); } r.sort((x, y) => x - y); return r.length ? r[Math.floor(r.length * 0.9)] : 0; };
  const lr = (re, am, bm, af, bf, ts) => ts.map((t) => +(limbR(PF, af, bf, re, t) * kf / Math.max(1e-6, limbR(PM, am, bm, re, t))).toFixed(3));
  out.upperArm = lr(/^upperarm0[12]\.L$/, Lm.sh, Lm.el, Lf.sh, Lf.el, [0.1, 0.3, 0.5, 0.7, 0.9]);
  out.foreArm = lr(/^lowerarm0[12]\.L$/, Lm.el, Lm.wr, Lf.el, Lf.wr, [0.1, 0.3, 0.5, 0.7, 0.9]);
  out.thigh = lr(/^upperleg0[12]\.L$/, Lm.hip, Lm.knee, Lf.hip, Lf.knee, [0.1, 0.3, 0.5, 0.7, 0.9]);
  out.shin = lr(/^lowerleg0[12]\.L$/, Lm.knee, Lm.ank, Lf.knee, Lf.ank, [0.1, 0.3, 0.5, 0.7, 0.9]);
  out.neck = lr(/^neck0[123]$/, J(PM, 'neck01'), J(PM, 'head'), J(PF, 'neck01'), J(PF, 'head'), [0.2, 0.5, 0.8]);
  out.kf = +kf.toFixed(3);
  out.handScale = +((J(PF, 'wrist.L').distanceTo(J(PF, 'finger3-1.L')) * kf) / J(PM, 'wrist.L').distanceTo(J(PM, 'finger3-1.L'))).toFixed(3);
  return out;
}
console.log('여성 비율', JSON.stringify(bodyRatios()));
