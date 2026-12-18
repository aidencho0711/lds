// ============================================================
// tools/human_bake.js — MakeHuman(CC0) 원본에서 게임용 머리 데이터 굽기 → assets/human/head.bin
//  사용: node tools/human_bake.js <MakeHuman makehuman/data 폴더>
//  원본: github.com/makehumancommunity/makehuman (master) makehuman/data — base.obj(hm08) · rigs/default_weights.mhw ·
//        rigs/default.mhskel · targets/macrodetails/*-young · targets/{head,nose,eyes,mouth,ears,chin,cheek,forehead,eyebrows,neck}
//        라이선스: CC0 1.0 (LICENSE.ASSETS.md · 파일마다 "CC0" 표시). 원본은 저장소에 넣지 않고 이 도구가 만든 이진 파일만 싣는다
//  만드는 것: 머리·목 피부(무게 합이 머리 쪽인 면) + 눈알 도우미(중심·반지름만 씀) + 속눈썹 띠
//   · 정점 = (위치, UV) 쌍 — 위치는 p 번호로 묶어(UV 이음새에서 갈라진 정점이 같은 위치를 씀) 모양 변형(target)은 p 기준
//   · UV 는 머리 조각들만 다시 모아 0~1 정사각형에 채움(질감 한 장 = 머리 하나)
//   · 정점마다 가림(AO) · 눈꺼풀 위/아래 · 턱 무게(0~255)
// ============================================================
const fs = require('fs'), path = require('path');
const D = process.argv[2];
if (!D || !fs.existsSync(path.join(D, '3dobjs/base.obj'))) { console.error('사용: node tools/human_bake.js <makehuman/data>'); process.exit(1); }
const OUT = path.join(__dirname, '..', 'assets', 'human');
fs.mkdirSync(OUT, { recursive: true });

// ---------- 원본 읽기 ----------
const V = [], VT = [], F = []; let grp = '';
for (const l of fs.readFileSync(path.join(D, '3dobjs/base.obj'), 'utf8').split('\n')) {
  const p = l.trim().split(/\s+/);
  if (p[0] === 'v') V.push([+p[1], +p[2], +p[3]]); else if (p[0] === 'vt') VT.push([+p[1], +p[2]]);
  else if (p[0] === 'g') grp = p[1]; else if (p[0] === 'f') F.push({ g: grp, v: p.slice(1).map((s) => s.split('/').map((x) => +x - 1)) });
}
const WT = JSON.parse(fs.readFileSync(path.join(D, 'rigs/default_weights.mhw'), 'utf8')).weights;
const SK = JSON.parse(fs.readFileSync(path.join(D, 'rigs/default.mhskel'), 'utf8'));
const joint = (n) => { const ix = SK.joints[n], c = [0, 0, 0]; for (const i of ix) for (let k = 0; k < 3; k++) c[k] += V[i][k] / ix.length; return c; };
const readTarget = (f) => {
  const m = new Map();
  for (const l of fs.readFileSync(f, 'utf8').split('\n')) { if (!l || l[0] === '#') continue; const p = l.trim().split(/\s+/); if (p.length < 4) continue; m.set(+p[0], [+p[1], +p[2], +p[3]]); }
  return m;
};

// ---------- 고를 면: 머리·얼굴·목 뼈 무게 합 ≥ 0.5 인 몸 면 + 눈알·속눈썹 도우미 ----------
const HB = /^(head|jaw|neck0[123]|eye\.|levator|oculi|orbicularis|oris|risorius|special|temporalis|tongue)/;
const wsum = (re) => { const a = new Float32Array(V.length); for (const b in WT) if (re.test(b)) for (const [i, w] of WT[b]) a[i] += w; return a; };
const wNeck = wsum(/^neck0[123]$/), wHeadOnly = wsum(/^(head|jaw|eye\.|levator|oculi|orbicularis|oris|risorius|special|temporalis|tongue)/);
const wHead = wsum(HB), wLidU = wsum(/^orbicularis03\./), wLidD = wsum(/^orbicularis04\./), wJaw = wsum(/^(jaw|oris0[67]|tongue)/);
const skinF = F.filter((f) => f.g === 'body' && f.v.every((x) => wHead[x[0]] >= 0.5));
const lashF = F.filter((f) => /^helper-[lr]-eyelashes-[12]$/.test(f.g));
const eyeF = { L: F.filter((f) => f.g === 'helper-l-eye'), R: F.filter((f) => f.g === 'helper-r-eye') };

// ---------- 정점: p(위치) · v(위치+UV) ----------
const P = [], pOf = new Map();                       // MH 정점 번호 → p
const pid = (mi) => { let p = pOf.get(mi); if (p === undefined) { p = P.length; P.push(mi); pOf.set(mi, p); } return p; };
const VX = [], vOf = new Map();                      // (MH 정점, MH UV) → v
const vid = (mi, ti) => { const k = mi + ',' + ti; let v = vOf.get(k); if (v === undefined) { v = VX.length; VX.push({ p: pid(mi), t: ti }); vOf.set(k, v); } return v; };
const tri = (faces) => { const I = []; for (const f of faces) { const q = f.v.map((x) => vid(x[0], x[1])); for (let k = 1; k + 1 < q.length; k++) I.push(q[0], q[k], q[k + 1]); } return I; };
const Iskin = tri(skinF), skinV = VX.length;
const Ilash = tri(lashF);
// 속눈썹 UV: 띠(4개)마다 u = 눈꼬리 방향 0~1, v = 뿌리 0 → 끝 1 (원본은 MakeHuman 질감 자리라 우리 질감에 맞게)
const lashUV = new Map();
for (const g of ['helper-l-eyelashes-1', 'helper-l-eyelashes-2', 'helper-r-eyelashes-1', 'helper-r-eyelashes-2']) {
  const ff = lashF.filter((f) => f.g === g), ts = new Map(); for (const f of ff) for (const x of f.v) ts.set(x[1], x[0]);
  let u0 = 9, u1 = -9, v0 = 9, v1 = -9; for (const t of ts.keys()) { u0 = Math.min(u0, VT[t][0]); u1 = Math.max(u1, VT[t][0]); v0 = Math.min(v0, VT[t][1]); v1 = Math.max(v1, VT[t][1]); }
  const eye = F.filter((f) => f.g === (g[7] === 'l' ? 'helper-l-eye' : 'helper-r-eye')), ec = [0, 0, 0]; let en = 0; for (const f of eye) for (const x of f.v) { for (let k = 0; k < 3; k++) ec[k] += V[x[0]][k]; en++; } for (let k = 0; k < 3; k++) ec[k] /= en;
  // 뿌리 쪽: 눈 중심에 가까운 쪽이 v 작은 쪽인지
  let dLo = 0, nLo = 0, dHi = 0, nHi = 0; for (const [t, mi] of ts) { const vv = (VT[t][1] - v0) / (v1 - v0), d = Math.hypot(V[mi][0] - ec[0], V[mi][1] - ec[1], V[mi][2] - ec[2]); if (vv < 0.5) { dLo += d; nLo++; } else { dHi += d; nHi++; } }
  const flip = dLo / nLo > dHi / nHi;
  for (const t of ts.keys()) { const uu = (VT[t][0] - u0) / (u1 - u0), vv = (VT[t][1] - v0) / (v1 - v0); lashUV.set(t, [uu, flip ? 1 - vv : vv]); }
}
// 눈알 도우미: 면은 그리지 않고 p 만 (중심·반지름 계산용)
const eyeP = {}; for (const s of ['L', 'R']) { const set = new Set(); for (const f of eyeF[s]) for (const x of f.v) set.add(pid(x[0])); eyeP[s] = [...set]; }

// ---------- 좌표: MH(데시미터, +x 왼쪽, +y 위, +z 앞) → 머리 뼈 로컬(미터) ----------
//  크기: 키 1.75m 사람의 비율(0.105 m/단위). 위치: MH 머리 관절 = 머리 뼈 원점, 앞뒤는 두개골(눈 위쪽) 가운데가 원래 머리 중심(z 0)에 오게
const S = 0.105, HJ = joint('head____head');
let zmin = 1e9, zmax = -1e9; const eyeY = joint('eye.L____head')[1];
for (const f of skinF) for (const x of f.v) { const q = V[x[0]]; if (q[1] > eyeY + 0.25 && Math.abs(q[0]) < 0.5) { zmin = Math.min(zmin, q[2]); zmax = Math.max(zmax, q[2]); } }
const ORG = [0, HJ[1], (zmin + zmax) / 2];
const tf = (q) => [(q[0] - ORG[0]) * S, (q[1] - ORG[1]) * S, (q[2] - ORG[2]) * S];

// ---------- UV: 머리 조각(섬)만 다시 모으기 ----------
const tOfV = VX.slice(0, skinV).map((x) => x.t);
const par = new Map(); const find = (a) => { while (par.get(a) !== a) { par.set(a, par.get(par.get(a))); a = par.get(a); } return a; };
for (const t of tOfV) par.set(t, t);
for (const f of skinF) { const r = find(f.v[0][1]); for (const x of f.v) { const r2 = find(x[1]); if (r2 !== r) par.set(r2, r); } }
const isl = new Map(); for (const t of new Set(tOfV)) { const r = find(t); const b = isl.get(r) || { u0: 9, u1: -9, v0: 9, v1: -9, ts: [] }; const uv = VT[t]; b.u0 = Math.min(b.u0, uv[0]); b.u1 = Math.max(b.u1, uv[0]); b.v0 = Math.min(b.v0, uv[1]); b.v1 = Math.max(b.v1, uv[1]); b.ts.push(t); isl.set(r, b); }
const islands = [...isl.values()].sort((a, b) => (b.v1 - b.v0) - (a.v1 - a.v0));
// 선반 채우기: 크기 비례 그대로, 정사각형에 들어갈 때까지 배율을 줄여 가며
const GAP = 0.006; let place = null;
for (let k = 1.6; k > 0.2; k *= 0.97) {
  let x = GAP, y = GAP, rowH = 0, ok = true; const pl = [];
  for (const b of islands) {
    const w = (b.u1 - b.u0) * k, h = (b.v1 - b.v0) * k;
    if (x + w + GAP > 1) { x = GAP; y += rowH + GAP; rowH = 0; }
    if (y + h + GAP > 1) { ok = false; break; }
    pl.push([b, x, y, k]); x += w + GAP; rowH = Math.max(rowH, h);
  }
  if (ok) { place = pl; break; }
}
const newUV = new Map();
for (const [b, x, y, k] of place) for (const t of b.ts) newUV.set(t, [x + (VT[t][0] - b.u0) * k, y + (VT[t][1] - b.v0) * k]);
console.log('UV 섬', islands.length, '배율', place[0][3].toFixed(3));

// ---------- 가림(AO): 이웃 점들이 법선 쪽 반구를 얼마나 막는가 (점 기반) ----------
const PP = P.map((mi) => tf(V[mi]));
const PN = P.map(() => [0, 0, 0]);
for (let i = 0; i < Iskin.length; i += 3) {
  const a = PP[VX[Iskin[i]].p], b = PP[VX[Iskin[i + 1]].p], c = PP[VX[Iskin[i + 2]].p];
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  for (const j of [0, 1, 2]) { const p = VX[Iskin[i + j]].p; for (let k = 0; k < 3; k++) PN[p][k] += n[k]; }
}
const skinP = new Set(); for (let i = 0; i < skinV; i++) skinP.add(VX[i].p);
const occl = new Float32Array(P.length);
const RA = 0.03;
const occ = [...skinP].concat(eyeP.L, eyeP.R);
for (const p of skinP) {
  const n = PN[p], nl = Math.hypot(n[0], n[1], n[2]) || 1, a = PP[p]; let s = 0;
  for (const q of occ) {
    if (q === p) continue; const b = PP[q], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], d2 = dx * dx + dy * dy + dz * dz;
    if (d2 > RA * RA || d2 < 1e-10) continue; const d = Math.sqrt(d2), c = (dx * n[0] + dy * n[1] + dz * n[2]) / (nl * d);
    if (c > 0.1) s += (c - 0.1) * (1 - d / RA) / (1 + d2 * 4e4);
  }
  occl[p] = s;
}
let occMax = 0; for (const p of skinP) occMax = Math.max(occMax, occl[p]);
const sortedO = [...skinP].map((p) => occl[p]).sort((a, b) => a - b), o95 = sortedO[Math.floor(sortedO.length * 0.97)] || 1;

// ---------- 모양 변형(target) ----------
const TD = path.join(D, 'targets');
const tlist = [];
const addT = (name, files) => {
  const m = new Map();
  for (const f of files) { const t = readTarget(path.join(TD, f)); for (const [mi, d] of t) { const p = pOf.get(mi); if (p === undefined) continue; const o = m.get(p) || [0, 0, 0]; o[0] += d[0] * S; o[1] += d[1] * S; o[2] += d[2] * S; m.set(p, o); } }
  tlist.push({ name, m });
};
for (const r of ['african', 'asian', 'caucasian']) for (const g of ['female', 'male']) addT(r + '-' + g, ['macrodetails/' + r + '-' + g + '-young.target']);
// 좌우 한 쌍은 한 슬라이더로 (l-, r- 파일을 더함)
const LR = (dir, base) => ['l-' + base, 'r-' + base].map((b) => dir + '/' + b + '.target').filter((f) => fs.existsSync(path.join(TD, f)));
const one = (dir, base) => [dir + '/' + base + '.target'];
const PAIRS = [
  // 머리 전체 늘이기(head-scale-*)는 게임 코드가 크기 조절로 대신함 (변형 데이터가 커서 빼냄)
  ['head', 'head-fat', one], ['head', 'head-round', one, ['']], ['head', 'head-square', one, ['']],
  ['forehead', 'forehead-scale-vert', one], ['forehead', 'forehead-nubian', one], ['forehead', 'forehead-temple', one],
  ['eyes', 'eye-scale', LR], ['eyes', 'eye-height2', LR], ['eyes', 'eye-push1', LR, ['in', 'out']], ['eyes', 'eye-bag', LR],
  ['eyes', 'eye-trans', LR, ['in', 'out']], ['eyes', 'eye-trans', LR, ['down', 'up'], 'eye-vtrans'], ['eyes', 'eye-corner2', LR, ['down', 'up']], ['eyes', 'eye-corner1', LR, ['down', 'up']],
  ['eyes', 'eye-eyefold', LR, ['down', 'up']], ['eyes', 'eye-epicanthus', LR, ['in', 'out']], ['eyes', 'eye-eyefold-angle', LR, ['down', 'up']],
  ['eyebrows', 'eyebrows-trans', one, ['down', 'up']], ['eyebrows', 'eyebrows-angle', one, ['down', 'up']], ['eyebrows', 'eyebrows-trans', one, ['backward', 'forward'], 'eyebrows-depth'],
  ['nose', 'nose-scale-horiz', one], ['nose', 'nose-scale-vert', one], ['nose', 'nose-scale-depth', one], ['nose', 'nose-point', one, ['down', 'up']],
  ['nose', 'nose-flaring', one], ['nose', 'nose-hump', one], ['nose', 'nose-point-width', one], ['nose', 'nose-volume', one], ['nose', 'nose-nostrils-width', one],
  ['nose', 'nose-greek', one], ['nose', 'nose-width1', one], ['nose', 'nose-base', one, ['down', 'up']],
  ['mouth', 'mouth-scale-horiz', one], ['mouth', 'mouth-upperlip-volume', one], ['mouth', 'mouth-lowerlip-volume', one], ['mouth', 'mouth-angles', one, ['down', 'up']],
  ['mouth', 'mouth-upperlip-height', one], ['mouth', 'mouth-trans', one, ['backward', 'forward']], ['mouth', 'mouth-cupidsbow', one], ['mouth', 'mouth-philtrum-volume', one],
  ['chin', 'chin-width', one], ['chin', 'chin-prominent', one], ['chin', 'chin-height', one], ['chin', 'chin-bones', one], ['chin', 'chin-prognathism', one],
  ['cheek', 'cheek-bones', LR], ['cheek', 'cheek-volume', LR], ['cheek', 'cheek-inner', LR],
  ['ears', 'ear-scale', LR], ['ears', 'ear-wing', LR], ['ears', 'ear-lobe', LR], ['ears', 'ear-flap', LR],
  ['neck', 'neck-scale-horiz', one], ['neck', 'neck-scale-depth', one],
];
for (const [dir, base, fn, ends, alias] of PAIRS) {
  // ends: 양 끝 이름 둘(기본 decr/incr) · [''] = 한쪽뿐인 파일(head-round 처럼 끝 이름이 없음)
  for (const e of ends || ['decr', 'incr']) { const files = fn(dir, e ? base + '-' + e : base); if (!files.length || !files.every((f) => fs.existsSync(path.join(TD, f)))) { console.warn('없음', dir, base + '-' + e); continue; } addT((alias || base) + (e ? '-' + e : ''), files); }
}

// ---------- 쓰기 ----------
const chunks = []; let off = 0;
const put = (ta) => { const b = Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength); const pad = (4 - (b.length % 4)) % 4; const o = off; chunks.push(b, Buffer.alloc(pad)); off += b.length + pad; return [o, ta.length]; };
const pos = new Float32Array(P.length * 3); PP.forEach((q, i) => pos.set(q, i * 3));
const vpos = new Uint16Array(VX.length); VX.forEach((x, i) => { vpos[i] = x.p; });
const uv = new Uint16Array(VX.length * 2); VX.forEach((x, i) => { const t = i >= skinV ? lashUV.get(x.t) : newUV.get(x.t); uv[i * 2] = Math.round(Math.min(1, Math.max(0, t[0])) * 65535); uv[i * 2 + 1] = Math.round(Math.min(1, Math.max(0, t[1])) * 65535); });
const pw = new Uint8Array(P.length * 4); P.forEach((mi, i) => { pw[i * 4] = Math.round(Math.min(1, wLidU[mi]) * 255); pw[i * 4 + 1] = Math.round(Math.min(1, wLidD[mi]) * 255); pw[i * 4 + 2] = Math.round(Math.min(1, wJaw[mi]) * 255); pw[i * 4 + 3] = Math.round(Math.min(1, occl[i] / o95) * 255); });
const H = { v: 1, src: 'MakeHuman hm08 base mesh, default rig weights, targets (CC0 1.0) — github.com/makehumancommunity/makehuman', scale: S, origin: ORG,
  nP: P.length, nV: VX.length, skinV, nSkin: Iskin.length, nLash: Ilash.length, eyeL: eyeP.L, eyeR: eyeP.R, targets: [], buf: {} };
// 머리 뼈 비율: 0 = 목뼈만, 1 = 머리·얼굴 뼈만 (게임의 neck/head 뼈 무게로)
const ph = new Uint8Array(P.length); P.forEach((mi, i) => { const a = wHeadOnly[mi], b = wNeck[mi]; ph[i] = Math.round((a + b > 1e-4 ? a / (a + b) : 1) * 255); });
// 기준점(머리 로컬 m): 정수리 · 턱 끝 · 코끝 · 입 가운데 · 입꼬리 · 턱 관절 · 목 끝 고리
const LM = {};
{ let top = -1e9, chin = 1e9, nose = -1e9; for (const p of skinP) { const q = PP[p]; if (q[1] > top) top = q[1]; if (Math.abs(q[0]) < 0.004 && q[2] > nose) { nose = q[2]; LM.nose = q.slice(); } }
  LM.top = top;
  const J = (n) => tf(joint(n)).map((x) => +x.toFixed(5));
  LM.jaw = J('jaw____head'); LM.oris = { o1: J('oris01____head'), o2: J('oris02____head'), o5: J('oris05____head'), o6: J('oris06____head'), o3L: J('oris03.L____head'), o4L: J('oris04.L____head'), o7L: J('oris07.L____head'), o6L: J('oris06.L____head') };
  LM.lidU = J('orbicularis03.L____tail'); LM.lidD = J('orbicularis04.L____tail'); LM.eye = J('eye.L____head'); LM.eyeT = J('eye.L____tail');
  LM.brow = J('oculi01.L____head'); LM.browT = J('oculi01.L____tail'); LM.lev = J('levator06.L____head'); LM.temp = J('temporalis01.L____head');
  // 턱 끝: 가운데 줄(|x|<4mm)에서 코보다 아래·앞쪽 절반 중 가장 낮은 곳
  for (const p of skinP) { const q = PP[p]; if (Math.abs(q[0]) < 0.004 && q[2] > 0.03 && q[1] < LM.nose[1] - 0.03 && q[1] < chin) { chin = q[1]; LM.chin = q.slice(); } }
  // 목 끝 고리 (경계 정점): 중심 · 반지름
  const E = new Map(); for (let i = 0; i < Iskin.length; i += 3) for (let k = 0; k < 3; k++) { const a = VX[Iskin[i + k]].p, b = VX[Iskin[i + (k + 1) % 3]].p, key = a < b ? a + ',' + b : b + ',' + a; E.set(key, (E.get(key) || 0) + 1); }
  const ring = new Set(); for (const [k, n] of E) if (n === 1) for (const x of k.split(',')) ring.add(+x);
  const rc = [0, 0, 0]; for (const p of ring) for (let k = 0; k < 3; k++) rc[k] += PP[p][k] / ring.size; let rx = 0, rz = 0; for (const p of ring) { rx = Math.max(rx, Math.abs(PP[p][0] - rc[0])); rz = Math.max(rz, Math.abs(PP[p][2] - rc[2])); }
  LM.ring = { c: rc.map((x) => +x.toFixed(5)), rx: +rx.toFixed(5), rz: +rz.toFixed(5), n: ring.size };
}
H.lm = LM;
H.buf.pos = put(pos);
H.buf.ph = put(ph); H.buf.vpos = put(vpos); H.buf.uv = put(uv); H.buf.pw = put(pw);
H.buf.idx = put(new Uint16Array(Iskin.concat(Ilash)));
let tbytes = 0;
for (const t of tlist) {
  const ent = [...t.m].filter(([p, d]) => Math.abs(d[0]) + Math.abs(d[1]) + Math.abs(d[2]) > 3e-5).sort((a, b) => a[0] - b[0]);
  let mx = 0; for (const [, d] of ent) mx = Math.max(mx, Math.abs(d[0]), Math.abs(d[1]), Math.abs(d[2]));
  const i8 = mx / 127 < 2.5e-4, sc = (mx || 1) / (i8 ? 127 : 32767);
  const ix = new Uint16Array(ent.length), dv = i8 ? new Int8Array(ent.length * 3) : new Int16Array(ent.length * 3);
  ent.forEach(([p, d], i) => { ix[i] = p; for (let k = 0; k < 3; k++) dv[i * 3 + k] = Math.round(d[k] / sc); });
  H.targets.push({ n: t.name, c: ent.length, s: sc, q: i8 ? 1 : 2, i: put(ix)[0], d: put(dv)[0] });
  tbytes += ent.length * (2 + (i8 ? 3 : 6));
}
const hj = Buffer.from(JSON.stringify(H), 'utf8'), hpad = (4 - ((8 + hj.length) % 4)) % 4;
const head = Buffer.alloc(8); head.write('LDH1', 0, 'ascii'); head.writeUInt32LE(hj.length + hpad, 4);
const bin = Buffer.concat([head, hj, Buffer.alloc(hpad, 32), ...chunks]);
fs.writeFileSync(path.join(OUT, 'head.bin'), bin);
const gz = require('zlib').gzipSync(bin, { level: 9 }).length;
console.log('head.bin', (bin.length / 1024).toFixed(0) + 'KB', '(gzip ' + (gz / 1024).toFixed(0) + 'KB)', '정점', VX.length, '위치', P.length, '삼각형', (Iskin.length / 3) | 0, '속눈썹', (Ilash.length / 3) | 0, '변형', tlist.length, '변형 바이트', (tbytes / 1024).toFixed(0) + 'KB');
const bb = [[1e9, 1e9, 1e9], [-1e9, -1e9, -1e9]]; for (const p of skinP) for (let k = 0; k < 3; k++) { bb[0][k] = Math.min(bb[0][k], PP[p][k]); bb[1][k] = Math.max(bb[1][k], PP[p][k]); }
console.log('머리 범위(m)', bb.map((a) => a.map((x) => x.toFixed(3))), '눈 L 중심', eyeP.L.reduce((s, p) => s.map((x, k) => x + PP[p][k] / eyeP.L.length), [0, 0, 0]).map((x) => x.toFixed(3)));
