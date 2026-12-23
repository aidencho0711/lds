// ============================================================
// tools/car_bake.js — 내려받은 차 모델(glTF · CC BY)을 게임용 작은 이진 파일로 굽기 → assets/cars/<id>.bin
//  사용: node tools/car_bake.js <차 id> <scene.gltf> [모듈 폴더]
//   필요 모듈(저장소 · 배포에는 넣지 않음): @gltf-transform/core@4 · meshoptimizer@0.22
//    → 아무 폴더에서 npm i @gltf-transform/core@4 meshoptimizer@0.22 하고 그 node_modules 를 [모듈 폴더]로
//  하는 일 (차마다 CARS[id] 설정):
//   · 원본 노드 변환을 펴서 게임 좌표로 — 축거를 세단 물리(2.66 m)에 맞춘 배율 · +z 앞 · +x 왼쪽(운전석) · 바닥 y 0 · 앞뒤 축 가운데가 원점
//   · 재질 → 게임 묶음(body 도색 차체 · gloss 카본 · 유광 검정 · matte 실내 · 그릴 · chrome · sglass 유리)과 정점 색 (텍스처는 평균 색)
//   · 원본이 양면 재질이라 삼각형마다 감기 방향을 원본 법선 쪽으로 맞춤 (게임 재질은 앞면만 그림)
//   · 지우는 것: 상표 로고 · 다른 모델에서 온 이름의 부품 (CARS[id].drop)
//   · 바퀴: 왼쪽 앞 · 뒤 바퀴 하나씩을 바퀴 가운데 기준으로 (오른쪽은 게임이 x 를 뒤집어 씀 — wheelFlip) · 타이어(wheel) · 휠(rim) 따로
//     원본에 없는 브레이크 디스크(휠 안 · 같이 돎)와 캘리퍼(차체 · 안 돎)는 여기서 코드로 만들어 넣음
//   · 등화(빛 연출 fx): 원본 삼각형 중 조건에 맞는 것을 골라 hl0(헤드램프) · tail(후미등)으로 (제동등은 게임이 tail 모양으로 만듦) · k 가 null 이면 버림(램프 렌즈 유리)
//   · 묶음마다 정점 용접 → meshoptimizer 단순화 → 꺾임 각 35° 로 법선 다시 계산 · 거리 단계(lo) 모양도 같이
//  형식 'LDV1': 'LDV1' · u32 머리글 길이 · JSON 머리글 · 4바이트 맞춤 덩어리
//   머리글 { id, src, q (위치 배율 m), g: { 이름: { v 정점 수, i 인덱스 수, p, n, c, x: [덩어리 위치, 바이트], x32 } }, wheels, wr, … }
//   위치 int16×3 · 법선 int8×3 · 색 uint8×3 · 인덱스 uint16 (정점이 65536 이상이면 uint32) — 덩어리마다 4바이트 맞춤
//   이름: body · gloss · matte · chrome · sglass (+ '.lo' 거리 단계) · wheelF · rimF · wheelR · rimR (+ '.lo') · fx.hl0 · fx.tail (제동등은 게임이 tail 모양을 같이 씀)
// ============================================================
const fs = require('fs'), path = require('path');
const [, , ID, SRC, MODS] = process.argv;
const need = (m) => require(MODS ? path.join(MODS, m) : m);
const { NodeIO } = need('@gltf-transform/core');
const { MeshoptSimplifier: MS } = need('meshoptimizer');

// ---------- 차마다 설정 ----------
//  mats: 원본 재질 이름(앞머리 빼고) → [묶음, 정점 색] · 묶음 null = 버림
//  keep: 묶음마다 [정밀 삼각형 수, 거리 단계 삼각형 수 (0 = 멀리서 숨김)]
//  wheelL: 게임 왼쪽(+x) 바퀴 노드 { F 앞, R 뒤 } · wheelX: 나머지 바퀴 노드(버림 — 게임이 거울로 그림)
const CARS = {
  '765lt': {
    title: '3d model Supercar McLaren 765LT VR Ready', author: 'zizian', license: 'CC-BY-4.0',
    src: 'https://sketchfab.com/3d-models/3d-model-supercar-mclaren-765lt-vr-ready-70106c466d664a909b9920f292a64bbe',
    strip: /^M_00___McLaren_765LT___/, wb: 2.66, mirror: false,
    drop: { node: /Calip|Callip/, mat: /^(Logo|FrontColor|Plastico_Vermelho)$/ },
    wheelL: { F: 'Group9', R: 'Group4' }, wheelX: ['Group1', 'Group7'],
    mats: {
      Pintura: ['body', 0xffffff],
      Fibra_de_Caborno: ['gloss', 0x1f2022], Plastico_Preto: ['gloss', 0x0b0b0c], Black_Piano: ['gloss', 0x101011],
      Cromado: ['chrome', 0xc9cdd1], Vidros: ['sglass', 0x52606a],
      Interno: ['matte', 0x2b2a2a], Banco: ['matte', 0x3d3d3f], Banco1: ['matte', 0x3d3d3f], Banco2: ['matte', 0x3d3d3f],
      Interno1: ['matte', 0x373737], Interno2: ['matte', 0x1f1f1f], Interno3: ['matte', 0x2e2525], Interno4: ['matte', 0x282828], Interno5: ['matte', 0x282828],
      Interno6: ['matte', 0x292929], Interno7: ['matte', 0x2a2a2a], Interno8: ['matte', 0x7d7d7d], Interno9: ['matte', 0x242424],
      Grade_01: ['matte', 0x0e0e0e], Grade_02: ['matte', 0x5c5c5c], Grade_03: ['matte', 0x1b1b1b], Grade_04: ['matte', 0x101010],
      Metal_Preto: ['matte', 0x262626], Plastico_Cinza: ['matte', 0x1a1a1b],
      Metal: ['fx.hl0', 0xfff6e8],   // 헤드램프 속 (빛나는 부분)
      Pneu: ['tyre', 0x232222],
    },
    keep: { body: [9000, 1150], gloss: [11000, 1100], matte: [5200, 0], chrome: [900, 0], sglass: [1400, 160], tyre: [640, 100], rim: [1150, 0], 'fx.tail': [1100, 160] },
    // 후미등: 뒤 끝의 검은 칼날(그릴 띠 위 바깥쪽 · 뒤를 봄) — 게임 좌표 m
    fx: [
      { k: 'fx.tail', mat: 'Plastico_Preto', col: 0xff1e28, t: (c, n, B) => c[2] < B.z0 + 0.32 && c[1] > 0.74 && c[1] < 0.98 && Math.abs(c[0]) > 0.3 && n[2] < -0.25 },
      // 후미등 렌즈 속 피아노 블랙 칼날 (뒤 유리 렌즈 Vidros 뒤 · 뒤 끝에서 45 cm 안 · 가운데 배기 위는 빼고)
      // 후미등 렌즈(뒤 유리)는 버림 — 반투명 유리가 빛을 가려 제동등이 흐려짐
      { k: null, mat: 'Vidros', t: (c, n, B) => c[2] < B.z0 + 0.45 && c[1] > 0.72 && c[1] < 0.86 && Math.abs(c[0]) > 0.25 },
      { k: 'fx.tail', mat: 'Black_Piano', col: 0xff1e28, t: (c, n, B) => c[2] < B.z0 + 0.45 && c[1] > 0.72 && c[1] < 0.86 && Math.abs(c[0]) > 0.25 && n[2] < -0.2 },
    ],
    disc: { r0: 0.1, r1: 0.2, t: 0.028, col: 0x55585c }, caliper: { col: 0x17181a, acc: 0xd8d9db },
  },
};
const CAR = CARS[ID];
if (!CAR || !SRC || !fs.existsSync(SRC)) { console.error('사용: node tools/car_bake.js <' + Object.keys(CARS).join('|') + '> <scene.gltf> [모듈 폴더]'); process.exit(1); }
const OUT = path.join(__dirname, '..', 'assets', 'cars'); fs.mkdirSync(OUT, { recursive: true });

// ---------- 작은 수학 ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]), nrm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const rgb = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
const mulP = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
const mulN = (m, p) => nrm([m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[2] * p[0] + m[6] * p[1] + m[10] * p[2]]);   // 배율이 고른 변환 (원본은 균등 배율)

(async () => {
  await MS.ready;
  const doc = await new NodeIO().read(SRC);
  const parentOf = new Map(); for (const n of doc.getRoot().listNodes()) for (const c of n.listChildren()) parentOf.set(c, n);
  const anc = (n) => { const a = []; while (n) { a.push(n.getName()); n = parentOf.get(n); } return a; };

  // ---------- 1. 원본 삼각형 (원본 좌표) ----------
  //  T: { p: [a, b, c] (원본 좌표), n: 면 법선(원본 법선 쪽으로 감기 맞춤), m: 재질 이름, w: 바퀴 노드 이름 | null }
  const T = []; let flipped = 0, dropped = 0;
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue;
    const A = anc(node), W = node.getWorldMatrix();
    if (A.some((x) => CAR.drop.node.test(x))) { for (const pr of mesh.listPrimitives()) dropped += (pr.getIndices() ? pr.getIndices().getCount() : pr.getAttribute('POSITION').getCount()) / 3; continue; }
    const wg = [CAR.wheelL.F, CAR.wheelL.R, ...CAR.wheelX].find((g) => A.includes(g)) || null;
    for (const pr of mesh.listPrimitives()) {
      const mn = (pr.getMaterial() ? pr.getMaterial().getName() : '').replace(CAR.strip, ''), pos = pr.getAttribute('POSITION'), nor = pr.getAttribute('NORMAL'), idx = pr.getIndices();
      const cnt = idx ? idx.getCount() : pos.getCount();
      if (CAR.drop.mat.test(mn)) { dropped += cnt / 3; continue; }
      if (!(mn in CAR.mats)) throw new Error('설정에 없는 재질: ' + mn);
      const P = [], N = [], e = [0, 0, 0];
      for (let i = 0; i < pos.getCount(); i++) { pos.getElement(i, e); P.push(mulP(W, e)); if (nor) { nor.getElement(i, e); N.push(mulN(W, e)); } }
      for (let i = 0; i < cnt; i += 3) {
        const ia = idx ? idx.getScalar(i) : i, ib = idx ? idx.getScalar(i + 1) : i + 1, ic = idx ? idx.getScalar(i + 2) : i + 2;
        let a = P[ia], b = P[ib], c = P[ic]; const fn = cross(sub(b, a), sub(c, a)); if (len(fn) < 1e-12) continue;
        if (nor) { const vn = [N[ia][0] + N[ib][0] + N[ic][0], N[ia][1] + N[ib][1] + N[ic][1], N[ia][2] + N[ib][2] + N[ic][2]]; if (dot(fn, vn) < 0) { const t = b; b = c; c = t; flipped++; } }
        T.push({ p: [a, b, c], m: mn, w: wg });
      }
    }
  }
  if (CAR.mirror) for (const t of T) { for (const q of t.p) q[0] = -q[0]; const x = t.p[1]; t.p[1] = t.p[2]; t.p[2] = x; }
  console.log(`원본 삼각형 ${T.length} · 감기 뒤집음 ${flipped} · 버림 ${dropped}`);

  // ---------- 2. 게임 좌표 ----------
  //  바퀴 가운데: 타이어 삼각형의 상자 가운데 · 반지름 = 높이 / 2 · 폭 = x 폭
  const wheelBox = (g) => { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const t of T) if (t.w === g && CAR.mats[t.m][0] === 'tyre') for (const q of t.p) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], q[k]); b[k + 3] = Math.max(b[k + 3], q[k]); } return b; };
  const WB = {}; for (const g of [CAR.wheelL.F, CAR.wheelL.R, ...CAR.wheelX]) WB[g] = wheelBox(g);
  const ctr = (b) => [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2];
  const cF = ctr(WB[CAR.wheelL.F]), cR = ctr(WB[CAR.wheelL.R]), front = cF[2] > cR[2] ? 1 : -1;
  if (front < 0) throw new Error('앞이 −z 인 모델 — 설정에 회전을 더해야 함');
  const S = CAR.wb / Math.abs(cF[2] - cR[2]);
  let bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const t of T) for (const q of t.p) for (let k = 0; k < 3; k++) { bb[k] = Math.min(bb[k], q[k]); bb[k + 3] = Math.max(bb[k + 3], q[k]); }
  const yG = Math.min(WB[CAR.wheelL.F][1], WB[CAR.wheelL.R][1]), x0 = (bb[0] + bb[3]) / 2, z0 = (cF[2] + cR[2]) / 2;
  const G = (q) => [(q[0] - x0) * S, (q[1] - yG) * S, (q[2] - z0) * S];
  for (const t of T) t.p = t.p.map(G);
  const gb = [(bb[0] - x0) * S, (bb[1] - yG) * S, (bb[2] - z0) * S, (bb[3] - x0) * S, (bb[4] - yG) * S, (bb[5] - z0) * S];
  const B = { x0: gb[0], x1: gb[3], y1: gb[4], z0: gb[2], z1: gb[5] };
  const wInfo = (g) => { const b = WB[g], c = G(ctr(b)); return { c, r: (b[4] - b[1]) / 2 * S, w: (b[3] - b[0]) * S, x: c[0] }; };
  const WF = wInfo(CAR.wheelL.F), WR = wInfo(CAR.wheelL.R);
  console.log(`배율 ${S.toFixed(5)} m/단위 · 길이 ${(gb[5] - gb[2]).toFixed(3)} · 폭 ${(gb[3] - gb[0]).toFixed(3)} · 높이 ${gb[4].toFixed(3)} · 앞 끝 z ${gb[5].toFixed(3)} · 뒤 끝 z ${gb[2].toFixed(3)}`);
  console.log(`앞바퀴 ${WF.c.map((v) => v.toFixed(3))} r ${WF.r.toFixed(3)} 폭 ${WF.w.toFixed(3)} · 뒷바퀴 ${WR.c.map((v) => v.toFixed(3))} r ${WR.r.toFixed(3)} 폭 ${WR.w.toFixed(3)}`);
  if (WF.x < 0 || WR.x < 0) throw new Error('wheelL 노드가 게임 왼쪽(+x)에 있지 않음');

  // ---------- 3. 묶음 나누기 ----------
  const groups = {}; const put = (k, p, col) => (groups[k] || (groups[k] = [])).push({ p, c: col });
  const face = (p) => nrm(cross(sub(p[1], p[0]), sub(p[2], p[0]))), cen = (p) => [(p[0][0] + p[1][0] + p[2][0]) / 3, (p[0][1] + p[1][1] + p[2][1]) / 3, (p[0][2] + p[1][2] + p[2][2]) / 3];
  for (const t of T) {
    const [k, col] = CAR.mats[t.m];
    if (t.w) {   // 바퀴: 왼쪽 앞 · 뒤 하나씩만 (바퀴 가운데 기준)
      if (CAR.wheelX.includes(t.w)) continue;
      const W = t.w === CAR.wheelL.F ? WF : WR, tag = t.w === CAR.wheelL.F ? 'F' : 'R';
      put((k === 'tyre' ? 'wheel' : 'rim') + tag, t.p.map((q) => sub(q, W.c)), col); continue;
    }
    const f = CAR.fx.find((F) => F.mat === t.m && F.t(cen(t.p), face(t.p), B));
    if (f) { if (f.k) put(f.k, t.p, f.col); continue; }   // k 가 없으면 버림
    put(k, t.p, col);
  }

  // ---------- 4. 코드로 만드는 부품: 브레이크 디스크(휠 안) · 캘리퍼(차체) ----------
  //  디스크: 바퀴 가운데 기준 · 안쪽(−x)으로 휠 폭의 0.22 · 구멍 대신 어두운 줄 · 가운데 허브
  const ring = (k, xc, r0, r1, th, segs, col, fn) => {   // x 축 둘레 고리 (두께 th): 바깥 · 안 면과 바깥 · 안 테
    for (let i = 0; i < segs; i++) {
      const a0 = i / segs * Math.PI * 2, a1 = (i + 1) / segs * Math.PI * 2, C = fn ? fn(i) : col;
      const P = (r, a, x) => [x, Math.sin(a) * r, Math.cos(a) * r];
      for (const s of [1, -1]) { const x = xc + s * th / 2, A = P(r0, a0, x), Bq = P(r1, a0, x), Cq = P(r1, a1, x), D = P(r0, a1, x); if (s > 0) { put(k, [A, Bq, Cq], C); put(k, [A, Cq, D], C); } else { put(k, [A, Cq, Bq], C); put(k, [A, D, Cq], C); } }
      const o0 = P(r1, a0, xc - th / 2), o1 = P(r1, a0, xc + th / 2), o2 = P(r1, a1, xc + th / 2), o3 = P(r1, a1, xc - th / 2); put(k, [o0, o2, o1], C); put(k, [o0, o3, o2], C);
    }
  };
  const box = (k, c, h, col, rx = 0) => {   // 상자 (가운데 c · 반 크기 h · x 축 회전 rx)
    const cs = Math.cos(rx), sn = Math.sin(rx), R = (q) => [q[0], q[1] * cs - q[2] * sn, q[1] * sn + q[2] * cs];
    const v = []; for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { const r = R([sx * h[0], sy * h[1], sz * h[2]]); v.push([c[0] + r[0], c[1] + r[1], c[2] + r[2]]); }
    const F = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]];
    for (const f of F) { put(k, [v[f[0]], v[f[1]], v[f[2]]], col); put(k, [v[f[0]], v[f[2]], v[f[3]]], col); }
  };
  const D = CAR.disc, Cc = CAR.caliper;
  for (const [tag, W] of [['F', WF], ['R', WR]]) {
    const xd = -W.w * 0.22, sc = W.r / 0.36;
    ring('rim' + tag, xd, D.r0 * sc, D.r1 * sc, D.t, 28, D.col, (i) => (i % 4 === 0 ? 0x3a3c40 : D.col));
    ring('rim' + tag, xd, 0.035 * sc, D.r0 * sc, D.t + 0.03, 12, 0x2a2c2e);
    // 캘리퍼: 디스크 뒤쪽 위(뒤로 기운 자리)를 감싸는 덩어리 — 차체(gloss)에 · 왼쪽 오른쪽 둘 다
    for (const s of [1, -1]) {
      const c = [s * (W.x + xd), W.c[1], W.c[2]], a = 2.25, rr = (D.r1 - 0.025) * sc, cy = c[1] + Math.cos(a) * rr * -1, cz = c[2] - Math.sin(a) * rr * 0.6;
      const at = [c[0] + s * 0.004, c[1] + Math.cos(Math.PI - 0.9) * -rr, c[2] - Math.sin(Math.PI - 0.9) * rr];
      box('gloss', [at[0], at[1], at[2]], [D.t / 2 + 0.03, 0.05 * sc, 0.085 * sc], Cc.col, 0.9);
      box('gloss', [at[0] + s * (D.t / 2 + 0.031), at[1], at[2]], [0.0015, 0.014 * sc, 0.05 * sc], Cc.acc, 0.9);
      void cy; void cz;
    }
  }

  // ---------- 5. 줄이기 · 법선 · 정점 만들기 ----------
  const COS = Math.cos(35 / 180 * Math.PI);
  // 이어진 조각(위치를 공유하는 삼각형 묶음)마다 상자 대각선이 minD 보다 작은 조각은 버림 (멀리서 안 보이는 볼트 · 작은 장식)
  function pieces(list, minD) {
    const id = new Map(), par = [], fnd = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
    const vi = (q) => { const k = Math.round(q[0] * 1e4) + ',' + Math.round(q[1] * 1e4) + ',' + Math.round(q[2] * 1e4); let v = id.get(k); if (v === undefined) { v = par.length; id.set(k, v); par.push(v); } return v; };
    const tv = list.map((t) => t.p.map(vi)); for (const [a, b, c] of tv) { par[fnd(b)] = fnd(a); par[fnd(c)] = fnd(a); }
    const bx = new Map(); list.forEach((t, i) => { const r = fnd(tv[i][0]); let b = bx.get(r); if (!b) bx.set(r, (b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9])); for (const q of t.p) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], q[k]); b[k + 3] = Math.max(b[k + 3], q[k]); } });
    return list.filter((t, i) => { const b = bx.get(fnd(tv[i][0])); return Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) >= minD; });
  }
  // loose: 거리 단계용 — 색이 달라도 같은 자리 정점을 하나로 (색 경계에서 줄이기가 막히지 않게 · 색은 처음 것)
  function mesh(list, target, err = 0.02, minD = 0, loose = false) {
    if (minD) list = pieces(list, minD);
    // 용접: 위치(0.1 mm) + 색
    const key = new Map(), pos = [], col = [], idx = [];
    for (const t of list) for (const q of t.p) {
      const k = Math.round(q[0] * 1e4) + ',' + Math.round(q[1] * 1e4) + ',' + Math.round(q[2] * 1e4) + (loose ? '' : ',' + t.c);
      let v = key.get(k); if (v === undefined) { v = pos.length / 3; key.set(k, v); pos.push(q[0], q[1], q[2]); col.push(t.c); } idx.push(v);
    }
    let I = new Uint32Array(idx);
    if (target && I.length / 3 > target) {
      const P32 = new Float32Array(pos);
      let [r] = MS.simplify(I, P32, 3, target * 3, err, []);
      if (r.length / 3 > target * 1.15) [r] = MS.simplify(I, P32, 3, target * 3, err * 4, []);
      I = r;
    }
    // 면 법선 · 이웃 면 → 꺾임 각 안의 면만 평균
    const nT = I.length / 3, FN = new Float32Array(nT * 3), FA = new Float32Array(nT), adj = new Map();
    for (let f = 0; f < nT; f++) {
      const a = I[f * 3], b = I[f * 3 + 1], c = I[f * 3 + 2], pa = [pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]], pb = [pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]], pc = [pos[c * 3], pos[c * 3 + 1], pos[c * 3 + 2]];
      const n = cross(sub(pb, pa), sub(pc, pa)), l = len(n); FA[f] = l; if (l > 0) for (let k = 0; k < 3; k++) FN[f * 3 + k] = n[k] / l;
      for (const v of [a, b, c]) { let L = adj.get(v); if (!L) adj.set(v, (L = [])); L.push(f); }
    }
    const out = { p: [], n: [], c: [], i: [] }, vk = new Map();
    for (let f = 0; f < nT; f++) {
      if (!FA[f]) continue;
      for (let j = 0; j < 3; j++) {
        const v = I[f * 3 + j]; const s = [0, 0, 0];
        for (const g of adj.get(v)) if (FN[g * 3] * FN[f * 3] + FN[g * 3 + 1] * FN[f * 3 + 1] + FN[g * 3 + 2] * FN[f * 3 + 2] > COS) for (let k = 0; k < 3; k++) s[k] += FN[g * 3 + k] * FA[g];
        const n = nrm(s), q = [Math.round(n[0] * 127), Math.round(n[1] * 127), Math.round(n[2] * 127)];
        const k = v + '|' + q.join(','); let o = vk.get(k);
        if (o === undefined) { o = out.p.length / 3; vk.set(k, o); out.p.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); out.n.push(...q); out.c.push(col[v]); }
        out.i.push(o);
      }
    }
    return out;
  }
  // 거울(오른쪽 바퀴 · 캘리퍼처럼 한쪽만 지은 것)은 게임이 함 — 여기서는 그대로
  const parts = {};
  const K = CAR.keep, stat = [];
  for (const [g, list] of Object.entries(groups)) {
    const base = g.replace(/[FR]$/, ''), kk = g.startsWith('wheel') ? 'tyre' : g.startsWith('rim') ? 'rim' : base, keep = K[kk] || [0, 0];
    const hi = mesh(list, keep[0], 0.02, keep[0] ? 0.012 : 0); parts[g] = hi; stat.push(`${g} ${list.length}→${hi.i.length / 3}`);
    if (keep[1]) { const lo = mesh(list, keep[1], 0.08, 0.3, true); parts[g + '.lo'] = lo; stat.push(`${g}.lo →${lo.i.length / 3}`); }
  }
  console.log(stat.join(' · '));

  // ---------- 6. 쓰기 ----------
  let q = 0; for (const p of Object.values(parts)) for (const v of p.p) q = Math.max(q, Math.abs(v)); q = q / 32767;
  const chunks = []; let off = 0; const H = { id: ID, title: CAR.title, author: CAR.author, license: CAR.license, src: CAR.src, q, g: {},
    wheels: [[WF.x, WF.c[1], WF.c[2], 1], [-WF.x, WF.c[1], WF.c[2], 1], [WR.x, WR.c[1], WR.c[2], 0], [-WR.x, WR.c[1], WR.c[2], 0]], wrF: WF.r, wrR: WR.r,
    box: { x: [gb[0], gb[3]], y: [0, gb[4]], z: [gb[2], gb[5]] } };
  const add = (buf) => { const pad = (4 - (buf.length % 4)) % 4, o = off; chunks.push(buf, Buffer.alloc(pad)); off += buf.length + pad; return [o, buf.length]; };
  let tri = 0, triLo = 0;
  for (const [name, p] of Object.entries(parts)) {
    const nv = p.p.length / 3, P = new Int16Array(nv * 3), N = new Int8Array(nv * 3), C = new Uint8Array(nv * 3);
    for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = Math.round(p.p[i * 3 + k] / q); N[i * 3 + k] = p.n[i * 3 + k]; } const c = rgb(p.c[i]); for (let k = 0; k < 3; k++) C[i * 3 + k] = Math.round(c[k] * 255); }
    const big = nv > 65535, X = big ? new Uint32Array(p.i) : new Uint16Array(p.i);
    H.g[name] = { v: nv, i: p.i.length, p: add(Buffer.from(P.buffer)), n: add(Buffer.from(N.buffer)), c: add(Buffer.from(C.buffer)), x: add(Buffer.from(X.buffer)), x32: big ? 1 : 0 };
    if (name.endsWith('.lo')) triLo += p.i.length / 3; else tri += p.i.length / 3;
  }
  const J = Buffer.from(JSON.stringify(H)), jp = (4 - ((8 + J.length) % 4)) % 4, head = Buffer.alloc(8);
  head.write('LDV1', 0, 'ascii'); head.writeUInt32LE(J.length + jp, 4);
  const file = Buffer.concat([head, J, Buffer.alloc(jp, 32), ...chunks]);
  fs.writeFileSync(path.join(OUT, ID + '.bin'), file);
  console.log(`assets/cars/${ID}.bin ${(file.length / 1024).toFixed(0)} KB · 정밀 삼각형 ${tri} (바퀴 하나씩) · 거리 단계 ${triLo}`);
})().catch((e) => { console.error(e); process.exit(1); });
