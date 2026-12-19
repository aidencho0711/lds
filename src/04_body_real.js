// ============================================================
// 04_body_real.js — 초대규모 1부: 사실적인 몸 한 덩어리 (가까운 캐릭터 · 로비 · 창고 · 1인칭)
//  모양: MakeHuman(CC0) 몸(목 아래 몸통 · 어깨 · 팔 · 손)을 tools/human_bake_body.js 로 게임 뼈대(A 자세)에 맞춰 구운 c/body.*.bin
//   몸통과 팔을 따로 만들어 붙이지 않고 원본 메시 그대로 이어진 한 덩어리 — 얼굴(c/head.*.bin)과 같이 로비가 뜬 뒤 늦게 받음
//   목 끝은 사실 얼굴(04_body_head.js)의 목 끝 고리에 정점 하나하나 꿰맴(위치 · 법선 · 뼈 무게) → 목에서 이음매가 없음
//   키 · 뼈 길이 · 조끼 자리는 게임 뼈대 그대로(단면을 예전 몸 단면에 맞춰 구움) · 생김은 지역 × 성별 섞기(얼굴과 같은 비율) · 여성 손은 조금 작게
//  옷(상의): 관을 따로 세우지 않고 이 몸의 겉면을 옷 두께만큼 띄운 껍질
//   · 목선 · 소매 끝 · 허리(바지 속) · 민소매 진동 둘레는 삼각형을 그 선에서 나눠 깨끗하게 자르고, 끝은 피부까지 접혀 들어간 두께(단)
//   · 목 립 · 소매 끝동 · 아랫단은 같은 껍질의 띠(선에서 나눔) · 몸판과 소매는 진짜 옷처럼 진동 둘레 솔기에서 무늬가 나뉨
//   · 넣어 입은 옷은 허리에서 바지 속으로 조여 들어가고, 내어 입은 옷은 허리띠 · 골반을 덮게 부풂
//   · 색 · 무늬 · 단면은 예전 옷 생성기(04_body.js TOPS)가 B.spec 에 적어 둔 값 그대로 — 깃 · 주머니 · 후드 · 끈 같은 덧붙임은 예전 부품 그대로 둠
//   · 옷이 덮는 피부는 그리지 않음(가장자리 2cm 안쪽부터)
//  손가락: 손마다 15마디 뼈 (예전 손가락 뼈 각도를 그려지기 직전에 옮겨 받음 — 04_motion.js FING · setFingers 그대로)
//  피부·손톱·손바닥·마디 주름은 셰이더(얼굴과 같은 감싸는 빛) · 장갑은 같은 메시에 장갑 칠
//  예전 팔·손(04_body_limb.js · limb.bin)을 대신함
// ============================================================
const RealBody = (() => {
  const NB = 33;   // 몸 뼈 수 (04_body.js DEF 순서) — 손가락 마디 15 × 2 는 그 뒤 (왼손 33~47 · 오른손 48~62)
  // ---------- 데이터 받기 ----------
  let D = null, loading = null, failed = false;
  const listeners = [];
  function load() {
    const A = Face.assets;
    if (D || loading || failed || !A || !A.body || typeof fetch !== 'function') return loading;
    loading = fetch(A.body).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).then((buf) => {
      D = parse(buf); loading = null; for (const f of listeners.splice(0)) try { f(); } catch (e) { console.error(e); }
    }).catch((e) => { failed = true; loading = null; console.warn('몸 데이터를 받지 못함 — 예전 몸으로', e && e.message); });
    return loading;
  }
  const onReady = (f) => { if (D) f(); else listeners.push(f); };
  function parse(buf) {
    const dv = new DataView(buf); if (String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) !== 'LDB1') throw new Error('몸 데이터 형식이 다름');
    const n = dv.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), base = 8 + n;
    const A = (T, e) => new T(buf, base + e[0], e[1]);
    const T = {}; for (const t of H.targets) T[t.n] = { idx: new Uint16Array(buf, base + t.i, t.c), d: new Int16Array(buf, base + t.d, t.c * 3), s: t.s };
    const nP = H.nP, pos = A(Float32Array, H.buf.pos), idx = A(Uint16Array, H.buf.idx), bw = A(Uint8Array, H.buf.bw), att = A(Uint8Array, H.buf.att);
    const sq = A(Uint16Array, H.buf.s), lam = A(Uint8Array, H.buf.lam), seg = A(Uint8Array, H.buf.seg), hw = A(Uint8Array, H.buf.hw);
    // 거울: 가운데 줄(x = 0) 정점은 양쪽이 같이 쓰고, 나머지는 뒤에 오른쪽 사본
    const mir = new Int32Array(nP); let N = nP;
    for (let i = 0; i < nP; i++) mir[i] = Math.abs(pos[i * 3]) < 1e-6 ? i : N++;
    const src = new Int32Array(N), side = new Int8Array(N);   // 원본(왼쪽) 번호 · 쪽 (1 왼 · -1 오른 · 0 가운데)
    for (let i = 0; i < nP; i++) { src[i] = i; side[i] = mir[i] === i ? 0 : 1; if (mir[i] !== i) { src[mir[i]] = i; side[mir[i]] = -1; } }
    const I = new Uint16Array(idx.length * 2); I.set(idx);
    for (let i = 0; i < idx.length; i += 3) { I[idx.length + i] = mir[idx[i]]; I[idx.length + i + 1] = mir[idx[i + 2]]; I[idx.length + i + 2] = mir[idx[i + 1]]; }
    // 뼈 번호: 구운 목록(hips · spine · chest · neck · head · clav · sh · el · hand · 손가락 15 · hip) → 몸 뼈(Body.BI) / 손가락(33 + 쪽 × 15 + j)
    const BI = Body.BI, LB = H.bones;
    const boneOf = (b, sd) => { const nm = LB[b]; if (b < 5) return BI[nm]; if (b >= 9 && b <= 23) return NB + (sd < 0 ? 15 : 0) + (b - 9); return BI[nm + (sd < 0 ? 'R' : 'L')]; };
    const SI = new Uint16Array(N * 4), SW = new Float32Array(N * 4), AT = new Uint8Array(N * 4), LS = new Float32Array(N * 2), LAM = new Float32Array(N), HW = new Float32Array(N), S = new Float32Array(N);
    for (let j = 0; j < N; j++) {
      const i = src[j], sd = side[j] < 0 ? -1 : 1;
      for (let k = 0; k < 4; k++) { const w = bw[i * 8 + 4 + k] / 255; SI[j * 4 + k] = w > 0 ? boneOf(bw[i * 8 + k], sd) : 0; SW[j * 4 + k] = w; }
      for (let k = 0; k < 4; k++) AT[j * 4 + k] = att[i * 4 + k];
      S[j] = sq[i] / 10000 - 0.2; LS[j * 2] = S[j]; LS[j * 2 + 1] = seg[i] / 60; LAM[j] = lam[i] / 255; HW[j] = hw[i] / 255;
    }
    // 목 끝 고리: [전체 정점 번호, 머리 데이터 위치 번호]
    const ring = []; for (const [i, a, b] of H.ring) { ring.push([i, a]); if (mir[i] !== i) ring.push([mir[i], b]); }
    // 꿰맬 때 따라 움직일 목 언저리 (어깨 위 · 팔 아님)
    const zone = []; for (let j = 0; j < N; j++) { const i = src[j]; if (pos[i * 3 + 1] > 1.36 && LAM[j] < 0.6) zone.push(j); }
    return { H, nP, N, pos, I, mir, src, side, SI, SW, AT, LS, LAM, HW, S, T, ring, zone, fb: H.fb.map(([nm, p, v, q, rc]) => ({ n: nm, p, v, q, rc })) };
  }

  // ---------- 모양 (지역 × 성별 · 얼굴과 같은 비율) ----------
  const HAND_F = 0.9;   // 여성 손 크기 (같은 키 기준 — MakeHuman 남녀 평균 비교 약 0.87~0.9)
  const mirQ = (q) => new THREE.Quaternion(q.x, -q.y, -q.z, q.w);
  // 손가락 뼈 쉬는 자세 (손 크기 hs) → 바인드 역행렬 (양손)
  function fingerBind(hs) {
    const BP = Body.bindPose(), out = { L: [], R: [] };
    for (const [s, k] of [[1, 'L'], [-1, 'R']]) {
      const W = {}, m = new THREE.Matrix4(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
      for (const b of D.fb) {
        p.set(b.v[0] * hs * s, b.v[1] * hs, b.v[2] * hs); const q = new THREE.Quaternion(b.q[0], b.q[1], b.q[2], b.q[3]);
        m.compose(p, s > 0 ? q : mirQ(q), one);
        const pw = b.p === 'hand' ? BP.M['hand' + k] : W[b.p]; W[b.n] = pw.clone().multiply(m);
        out[k].push({ n: b.n, pos: p.clone(), q: s > 0 ? q : mirQ(q), inv: W[b.n].clone().invert() });
      }
    }
    return out;
  }
  // 왼쪽 반 + 변형 + 여성 손 → 전체 위치
  function shapePos(f) {
    const nP = D.nP, P = new Float32Array(D.pos);
    const add = (name, w) => { const t = D.T[name]; if (!t || !w) return; const { idx, d, s } = t, k = w * s; for (let i = 0; i < idx.length; i++) { const o = idx[i] * 3, j = i * 3; P[o] += d[j] * k; P[o + 1] += d[j + 1] * k; P[o + 2] += d[j + 2] * k; } };
    ['african', 'asian', 'caucasian'].forEach((r, i) => { add(r + '-male', f.mix[i] * f.g); add(r + '-female', f.mix[i] * (1 - f.g)); });
    const hs = 1 + (HAND_F - 1) * (1 - f.g);
    if (hs !== 1) {
      const Mh = Body.bindPose().M.handL, Mi = Mh.clone().invert(), v = new THREE.Vector3();
      for (let j = 0; j < nP; j++) { const w = D.HW[j]; if (w <= 0) continue; v.fromArray(P, j * 3).applyMatrix4(Mi).multiplyScalar(1 + (hs - 1) * w).applyMatrix4(Mh); v.toArray(P, j * 3); }
    }
    const Q = new Float32Array(D.N * 3);
    for (let j = 0; j < D.N; j++) { const i = D.src[j]; Q[j * 3] = D.side[j] < 0 ? -P[i * 3] : P[i * 3]; Q[j * 3 + 1] = P[i * 3 + 1]; Q[j * 3 + 2] = P[i * 3 + 2]; }
    return { Q, hs };
  }
  function normals(Q, I) {
    const N = new Float32Array(Q.length);
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
      const ux = Q[b] - Q[a], uy = Q[b + 1] - Q[a + 1], uz = Q[b + 2] - Q[a + 2], wx = Q[c] - Q[a], wy = Q[c + 1] - Q[a + 1], wz = Q[c + 2] - Q[a + 2];
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      N[a] += nx; N[a + 1] += ny; N[a + 2] += nz; N[b] += nx; N[b + 1] += ny; N[b + 2] += nz; N[c] += nx; N[c + 1] += ny; N[c + 2] += nz;
    }
    for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
    return N;
  }
  // 목 꿰매기: 고리 정점은 얼굴 목 끝 정점 자리 그대로, 언저리는 고리 옮김을 거리에 따라 나눠 받음 (7.5cm 까지)
  //  뼈 무게도 고리는 얼굴 것 그대로, 언저리는 목·가슴 나눔을 얼굴 목 띠와 같은 규칙(1.45~1.53)으로 섞음 → 고개를 돌려도 같이 움직임
  let FMAP = null;
  function stitch(Q, SI, SW, fg) {
    const FD = Face.data; if (!fg || !FD) return null;
    if (!FMAP) { FMAP = new Map(); FD.ring.forEach((p, j) => FMAP.set(p, FD.ringV[j])); }
    const fp = fg.attributes.position.array, fn = fg.attributes.normal.array, fsi = fg.attributes.skinIndex.array, fsw = fg.attributes.skinWeight.array;
    const R = [], isR = new Map();
    for (const [j, p] of D.ring) {
      const fv = FMAP.get(p); if (fv === undefined) continue;
      R.push({ j, x: Q[j * 3], y: Q[j * 3 + 1], z: Q[j * 3 + 2], ox: fp[fv * 3] - Q[j * 3], oy: fp[fv * 3 + 1] - Q[j * 3 + 1], oz: fp[fv * 3 + 2] - Q[j * 3 + 2], fv }); isR.set(j, R.length - 1);
    }
    if (!R.length) return null;
    const BI = Body.BI, chain = [BI.hips, BI.spine, BI.chest, BI.neck], s2 = 0.02 * 0.02;
    for (const j of D.zone) {
      const o = j * 3, x = Q[o], y = Q[o + 1], z = Q[o + 2];
      if (isR.has(j)) {
        const r = R[isR.get(j)], fv = r.fv; Q[o] = fp[fv * 3]; Q[o + 1] = fp[fv * 3 + 1]; Q[o + 2] = fp[fv * 3 + 2];
        for (let k = 0; k < 4; k++) { SI[j * 4 + k] = fsi[fv * 4 + k]; SW[j * 4 + k] = fsw[fv * 4 + k]; }
        continue;
      }
      let dm = 1e9, sw = 0, ax = 0, ay = 0, az = 0;
      for (const r of R) { const d2 = (x - r.x) ** 2 + (y - r.y) ** 2 + (z - r.z) ** 2; if (d2 < dm) dm = d2; const w = Math.exp(-d2 / s2) + 1e-9; sw += w; ax += r.ox * w; ay += r.oy * w; az += r.oz * w; }
      const fall = 1 - sstep(0, 0.075, Math.sqrt(dm)); if (fall <= 0) continue;
      Q[o] += ax / sw * fall; Q[o + 1] += ay / sw * fall; Q[o + 2] += az / sw * fall;
      // 목·가슴 나눔
      let tot = 0; for (let k = 0; k < 4; k++) if (chain.includes(SI[j * 4 + k])) tot += SW[j * 4 + k];
      if (tot <= 0) continue;
      const wn = sstep(1.45, 1.53, Q[o + 1]) * tot, wc = tot - wn, W = {};
      for (let k = 0; k < 4; k++) { const b = SI[j * 4 + k], w = SW[j * 4 + k]; if (w > 0 && !chain.includes(b)) W[b] = (W[b] || 0) + w; }
      const old = {}; for (let k = 0; k < 4; k++) { const b = SI[j * 4 + k]; if (chain.includes(b)) old[b] = (old[b] || 0) + SW[j * 4 + k]; }
      for (const b of chain) { const nv = b === BI.neck ? wn : b === BI.chest ? wc : 0; const v = (old[b] || 0) * (1 - fall) + nv * fall; if (v > 1e-4) W[b] = (W[b] || 0) + v; }
      const top = Object.entries(W).sort((a, b) => b[1] - a[1]).slice(0, 4), t = top.reduce((s, e) => s + e[1], 0) || 1;
      for (let k = 0; k < 4; k++) { SI[j * 4 + k] = top[k] ? +top[k][0] : 0; SW[j * 4 + k] = top[k] ? top[k][1] / t : 0; }
    }
    return { R, fn };
  }
  // 피부 지오메트리 (얼굴 모양 · 얼굴 목 끝마다 한 번)
  const shapeKey = (f) => f.mix.join(',') + '|' + f.g;
  const GEO = new Map(), GEO_MAX = 12;
  function skinGeo(f, fg) {
    const key = shapeKey(f) + '|' + (fg ? fg.uuid : '-'); let g = GEO.get(key);
    if (g) { GEO.delete(key); GEO.set(key, g); return g; }
    const { Q, hs } = shapePos(f), SI = D.SI.slice(), SW = D.SW.slice(), st = stitch(Q, SI, SW, fg), N = normals(Q, D.I);
    if (st) for (const r of st.R) { const o = r.j * 3, q = r.fv * 3; N[o] = st.fn[q]; N[o + 1] = st.fn[q + 1]; N[o + 2] = st.fn[q + 2]; }
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(Q, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4));
    g.setAttribute('aat', new THREE.BufferAttribute(D.AT, 4, true)); g.setAttribute('als', new THREE.BufferAttribute(D.LS, 2));
    g.setIndex(new THREE.BufferAttribute(D.I, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2);   // 자세에 따라 팔이 바인드 자리 밖으로 나가므로 몸과 같은 넉넉한 경계구
    g.userData = { hs, bind: fingerBind(hs), Q, N, SI, SW, gar: new Map(), fg };
    GEO.set(key, g);
    while (GEO.size > GEO_MAX) { const k = GEO.keys().next().value, o = GEO.get(k); GEO.delete(k); for (const c of o.userData.gar.values()) { c.geo.dispose(); if (c.collar) c.collar.dispose(); for (const s of c.skin.values()) s.dispose(); } o.dispose(); }
    return g;
  }

  // 옷이 걸쳐진 모양: 껍질 바탕은 피부를 그대로 따르지 않고 다듬은 면 — 몸에 붙은 칠처럼 보이지 않게
  //  · 작은 굴곡 지우기(젖꼭지 · 근육 결 · 배꼽 · 쇄골): 사본을 세게 다듬고(S) 그 옮김(S − P)에서 다시 다듬은 큰 줄기(줄어듦)를 빼서 작은 것만 지움 → 몸 큰 모양 · 굵기는 그대로
  //  · 오목한 곳(가슴 아래 · 가슴 사이 · 등골 · 겨드랑이)은 바깥으로만 메워 천이 걸쳐지게 (내어 입은 옷은 더 많이)
  //  · 가장자리 3.5cm(피부가 보이는 2cm + 삼각형 하나)는 피부 그대로 두고 6.5cm 안쪽까지 서서히 — 피부가 옷을 뚫고 나오지 않게
  let ADJ = null;
  function adjacency() {
    if (ADJ) return ADJ;
    const N = D.N, S = Array.from({ length: N }, () => new Set()), I = D.I;
    for (let i = 0; i < I.length; i += 3) for (let k = 0; k < 3; k++) { const a = I[i + k], b = I[i + (k + 1) % 3]; S[a].add(b); S[b].add(a); }
    const off = new Uint32Array(N + 1); let n = 0; for (let j = 0; j < N; j++) { off[j] = n; n += S[j].size; } off[N] = n;
    const nb = new Uint32Array(n); for (let j = 0; j < N; j++) { let k = off[j]; for (const x of S[j]) nb[k++] = x; }
    return (ADJ = { off, nb });
  }
  // 옷 자르는 데 쓰는 팔 섞임 값 λ 를 몸 위에서 고르게 편 것 — 원본 λ 는 어깨 위(승모근)에서 들쭉날쭉해 민소매 진동 둘레 · 소매 솔기가 섬처럼 구멍 나서 (모양과 무관 · 한 번만)
  function lamSmooth() {
    if (D.LAMS) return D.LAMS;
    const { off, nb } = adjacency(), N = D.N; let a = Float32Array.from(D.LAM), b = new Float32Array(N);
    for (let it = 0; it < 40; it++) { for (let j = 0; j < N; j++) { let x = 0; const p = off[j], q = off[j + 1]; for (let k = p; k < q; k++) x += a[nb[k]]; b[j] = 0.5 * a[j] + 0.5 * (q > p ? x / (q - p) : a[j]); } const t = a; a = b; b = t; }
    return (D.LAMS = a);
  }
  function drape(P, NN, FF, loose, N) {
    const { off, nb } = adjacency(), w = new Float32Array(N), act = [];
    for (let j = 0; j < N; j++) { const f = Math.max(FF[j * NF + FW], FF[j * NF + FN], FF[j * NF + FS]); w[j] = sstep(-0.035, -0.065, f); if (w[j] > 0) act.push(j); }
    if (!act.length) return;
    const L = new Float64Array(N * 3);
    // 가슴 끝(젖꼭지) 둘레 2.2cm 는 테두리를 고정한 채 막처럼 메움 — 옷 위로 도드라지지 않게 (좌우 각각 · 몸통 앞 · 팔 아님)
    for (const sd of [1, -1]) {
      let top = -1, zb = -1e9;
      for (const j of act) { const o = j * 3, x = P[o] * sd, y = P[o + 1]; if (D.LAM[j] > 0.2 || y < 1.2 || y > 1.43 || x < 0.035 || x > 0.14) continue; if (P[o + 2] > zb) { zb = P[o + 2]; top = j; } }
      if (top < 0) continue;
      const cx = P[top * 3], cy = P[top * 3 + 1], cz = P[top * 3 + 2], patch = [];
      for (const j of act) { const o = j * 3; if ((P[o] - cx) ** 2 + (P[o + 1] - cy) ** 2 + (P[o + 2] - cz) ** 2 < 0.028 * 0.028) patch.push(j); }
      for (let it = 0; it < 80; it++) for (const j of patch) { let x = 0, y = 0, z = 0; const a = off[j], b = off[j + 1]; for (let q = a; q < b; q++) { const o = nb[q] * 3; x += P[o]; y += P[o + 1]; z += P[o + 2]; } const m = b - a || 1, o = j * 3; P[o] = x / m; P[o + 1] = y / m; P[o + 2] = z / m; }
    }
    // X 를 다듬음 (k 번 · 세기 0.5 × w)
    const smooth = (X, k) => {
      for (let it = 0; it < k; it++) {
        for (const j of act) { let x = 0, y = 0, z = 0; const a = off[j], b = off[j + 1]; for (let q = a; q < b; q++) { const o = nb[q] * 3; x += X[o]; y += X[o + 1]; z += X[o + 2]; } const m = b - a || 1, o = j * 3; L[o] = x / m - X[o]; L[o + 1] = y / m - X[o + 1]; L[o + 2] = z / m - X[o + 2]; }
        for (const j of act) { const o = j * 3, t = 0.5 * w[j]; X[o] += L[o] * t; X[o + 1] += L[o + 1] * t; X[o + 2] += L[o + 2] * t; }
      }
    };
    const S = Float64Array.from(P); smooth(S, 24);
    const Dv = new Float64Array(N * 3); for (const j of act) for (let c = 0; c < 3; c++) Dv[j * 3 + c] = S[j * 3 + c] - P[j * 3 + c];
    smooth(Dv, 24);   // 옮김의 큰 줄기 (= 다듬어 줄어든 몫)
    for (const j of act) for (let c = 0; c < 3; c++) { const o = j * 3 + c; P[o] = S[o] - Dv[o]; }
    // 오목한 곳 메우기 (바깥으로만)
    for (let it = 0, n = loose ? 60 : 24, g = loose ? 0.9 : 0.5; it < n; it++) {
      for (const j of act) { let x = 0, y = 0, z = 0; const a = off[j], b = off[j + 1]; for (let q = a; q < b; q++) { const o = nb[q] * 3; x += P[o]; y += P[o + 1]; z += P[o + 2]; } const m = b - a || 1, o = j * 3; L[o] = x / m - P[o]; L[o + 1] = y / m - P[o + 1]; L[o + 2] = z / m - P[o + 2]; }
      for (const j of act) { const o = j * 3, d = L[o] * NN[o] + L[o + 1] * NN[o + 1] + L[o + 2] * NN[o + 2]; if (d <= 0) continue; const t = d * g * w[j]; P[o] += NN[o] * t; P[o + 1] += NN[o + 1] * t; P[o + 2] += NN[o + 2] * t; }
    }
    // 다듬은 면의 법선 (옷 두께를 띄울 방향)
    const nn = normals(P, D.I); for (const j of act) { const o = j * 3; NN[o] = nn[o]; NN[o + 1] = nn[o + 1]; NN[o + 2] = nn[o + 2]; }
  }
  // ---------- 옷 껍질 ----------
  //  마당(field): 정점마다 값 ≤ 0 이면 옷 안 — 허리(W) · 목선(N) · 소매 끝 / 진동 둘레(S) · 띠: 목 립(Rb) · 끝동(Cf) · 아랫단(Hm) · 진동 솔기(Sm)
  const FW = 0, FN = 1, FS = 2, FRB = 3, FCF = 4, FHM = 5, FSM = 6, NF = 7;
  const CUT0 = [FW, FN, FS];
  // 목선 높이: 앞이 낮고 뒤가 높은 둥근 목 (z 는 몸 앞뒤) · 민소매는 더 깊게
  const neckY = (z, tank) => { const t = clamp((z + 0.012) / 0.06, -1, 1); return tank ? 1.468 - 0.03 * t : 1.503 - 0.016 * t; };
  const rowAt = (T, y) => { let i = 0; while (i < T.length - 2 && y > T[i + 1][0]) i++; const a = T[i], b = T[i + 1], t = clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return a.map((x, k) => x + (b[k] - x) * t); };
  // ---------- 옷 껍질 위 자리 (고급 상의 장식 · 04_body.js decoGeo) ----------
  //  So: 예전 단면 겉면 (못 맞히면 그 값) · 수평 광선은 높이 1cm 칸 · 위에서 내리는 광선은 가로 1cm 칸으로 미리 나눈 삼각형만 봄
  //  광선은 몸통 · 팔 속(단면 가운데)에서 밖으로 쏴 처음 맞은 곳 — 법선 · 뼈 무게는 세 꼭짓점 값을 섞음 (옷과 똑같이 움직임)
  //  소매 광선은 어깨 뼈 로컬(그 쪽 삼각형을 바인드 자세 어깨 뼈 기준으로 옮겨 둠)
  function shellSurf(OP, ON, OI, OW, IDX, partOf, So) {
    const M = Body.bindPose().M, nt = IDX.length / 3, v = new THREE.Vector3();
    function group(sel, m) {
      const P9 = [], ID = [], by = new Map(), bx = new Map();
      for (let t = 0; t < nt; t++) {
        if (!sel(t)) continue;
        for (let k = 0; k < 3; k++) { const i = IDX[t * 3 + k]; v.set(OP[i * 3], OP[i * 3 + 1], OP[i * 3 + 2]); if (m) v.applyMatrix4(m); P9.push(v.x, v.y, v.z); }
        ID.push(t);
      }
      const add = (map, a, b, j) => { for (let q = Math.floor(a * 100); q <= Math.floor(b * 100); q++) { let L = map.get(q); if (!L) map.set(q, L = []); L.push(j); } };
      for (let j = 0; j < ID.length; j++) { const a = j * 9; add(by, Math.min(P9[a + 1], P9[a + 4], P9[a + 7]), Math.max(P9[a + 1], P9[a + 4], P9[a + 7]), j); add(bx, Math.min(P9[a], P9[a + 3], P9[a + 6]), Math.max(P9[a], P9[a + 3], P9[a + 6]), j); }
      return { P9, ID, by, bx, nm: m ? new THREE.Matrix3().setFromMatrix4(m) : null };
    }
    //  inw: 밖에서 안으로 쏜 광선(어깨 위에서 아래로) — 바깥 법선은 광선과 반대쪽
    function cast(G, ox, oy, oz, dx, dy, dz, list, inw) {
      if (!list) return null;
      const P = G.P9; let bt = Infinity, bj = -1, bu = 0, bw = 0;
      for (const j of list) {
        const a = j * 9, e1x = P[a + 3] - P[a], e1y = P[a + 4] - P[a + 1], e1z = P[a + 5] - P[a + 2], e2x = P[a + 6] - P[a], e2y = P[a + 7] - P[a + 1], e2z = P[a + 8] - P[a + 2];
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz;
        if (Math.abs(det) < 1e-12) continue;
        const iv = 1 / det, tx = ox - P[a], ty = oy - P[a + 1], tz = oz - P[a + 2], u = (tx * px + ty * py + tz * pz) * iv; if (u < -1e-5 || u > 1 + 1e-5) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, w = (dx * qx + dy * qy + dz * qz) * iv; if (w < -1e-5 || u + w > 1 + 1e-5) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) * iv; if (t <= 1e-5 || t >= bt) continue;
        bt = t; bj = j; bu = u; bw = w;
      }
      if (bj < 0) return null;
      const tr = G.ID[bj], b = [1 - bu - bw, bu, bw], n = new THREE.Vector3(), W = {};
      for (let k = 0; k < 3; k++) {
        const i = IDX[tr * 3 + k]; n.x += ON[i * 3] * b[k]; n.y += ON[i * 3 + 1] * b[k]; n.z += ON[i * 3 + 2] * b[k];
        for (let c = 0; c < 4; c++) { const wv = OW[i * 4 + c] * b[k]; if (wv > 1e-6) W[OI[i * 4 + c]] = (W[OI[i * 4 + c]] || 0) + wv; }
      }
      if (G.nm) n.applyMatrix3(G.nm); n.normalize();
      if ((n.x * dx + n.y * dy + n.z * dz < 0) !== !!inw) n.negate();
      return [ox + dx * bt, oy + dy * bt, oz + dz * bt, n.x, n.y, n.z, Object.entries(W).sort((p, q) => q[1] - p[1]).slice(0, 4).map((e) => [+e[0], e[1]])];
    }
    const out = (h, d) => h && (d ? [h[0] + h[3] * d, h[1] + h[4] * d, h[2] + h[5] * d, h[3], h[4], h[5], h[6]] : h);
    const isT = (t) => { const p = partOf(IDX[t * 3]); return p === 0 || p === 2 || p === 4; };
    const cx = (t) => (OP[IDX[t * 3] * 3] + OP[IDX[t * 3 + 1] * 3] + OP[IDX[t * 3 + 2] * 3]) / 3;
    let GT = null, GA = null; const GS = {};
    const gT = () => GT || (GT = group(isT, null)), gA = () => GA || (GA = group((t) => partOf(IDX[t * 3]) !== 2, null));
    const gS = (s) => GS[s] || (GS[s] = group((t) => cx(t) * s > 0.04, M['sh' + (s > 0 ? 'L' : 'R')].clone().invert()));
    const hy = (G, y) => G.by.get(Math.floor(y * 100));
    return {
      real: true, prof: So.prof, L: So.L, c: So.c, ac: So.ac,
      t(th, y, d = 0) { const c = So.c(y); return out(cast(gT(), c[0], y, c[1], Math.cos(th), 0, Math.sin(th), hy(gT(), y)), d) || So.t(th, y, d); },
      x(x, y, d = 0, sd = 1) { const c = So.c(y); return out(cast(gT(), x, y, c[1], 0, 0, sd, hy(gT(), y)), d) || So.x(x, y, d, sd); },
      top(x, z, d = 0) { const h = out(cast(gA(), x, 2.0, z, 0, -1, 0, gA().bx.get(Math.floor(x * 100)), true), d); if (h) return h; const o = So.top(x, z, d); o[1] = Math.min(o[1], 1.5 + d); return o; },
      arm(s, q, a, d = 0) { const c = So.ac(q), G = gS(s); return out(cast(G, s * c[0], -q, c[1], s * Math.cos(a), 0, Math.sin(a), hy(G, -q)), d) || So.arm(s, q, a, d); },
    };
  }
  // ---------- 목 겉면 (사실 몸 깃 자리 · Body.collarGeo 의 N) ----------
  //  목 축(x 0 · z −2.5cm)에서 수평으로 쏜 광선이 처음 맞는 피부 — 몸 피부 + 꿰맨 얼굴 목(목 끝 고리 위) · 0.5cm 높이 칸
  //  무게는 머리 뼈 몫을 목 뼈로 (깃은 목 · 가슴만 따름 — 고개를 숙여 턱이 내려오면 셰이더가 깃을 밀어냄)
  const NZC = -0.025;
  function neckSurf(sg, te, tT) {
    const fg = sg.userData.fg, BIh = Body.BI, P9 = [], N9 = [], W3 = [], by = new Map();
    const addSet = (P, NR, SI, SW, I, i1) => {
      for (let i = 0; i < i1; i += 3) {
        let ok = true;
        for (let k = 0; k < 3 && ok; k++) { const v = I[i + k] * 3, x = P[v], y = P[v + 1], z = P[v + 2]; if (y < 1.37 || y > 1.62 || Math.abs(x) > 0.2 || z < -0.16 || z > 0.16) ok = false; }
        if (!ok) continue;
        const t = P9.length / 9;
        for (let k = 0; k < 3; k++) {
          const v = I[i + k]; P9.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); N9.push(NR[v * 3], NR[v * 3 + 1], NR[v * 3 + 2]);
          const W = []; for (let c = 0; c < 4; c++) { let b = SI[v * 4 + c]; const w = SW[v * 4 + c]; if (w <= 0 || b >= NB) continue; if (b === BIh.head) b = BIh.neck; W.push([b, w]); } W3.push(W);
        }
        const a = t * 9, y0 = Math.min(P9[a + 1], P9[a + 4], P9[a + 7]), y1 = Math.max(P9[a + 1], P9[a + 4], P9[a + 7]);
        for (let q = Math.floor(y0 * 200); q <= Math.floor(y1 * 200); q++) { let L = by.get(q); if (!L) by.set(q, L = []); L.push(t); }
      }
    };
    addSet(sg.userData.Q, sg.userData.N, sg.userData.SI, sg.userData.SW, D.I, D.I.length);
    if (fg) { const h = Face.noSkirt(fg), A = fg.attributes; addSet(A.position.array, A.normal.array, A.skinIndex.array, A.skinWeight.array, h.index.array, h.groups[0].count); }
    const cast = (ph, y) => {
      const L = by.get(Math.floor(y * 200)); if (!L) return null;
      const dx = Math.sin(ph), dz = Math.cos(ph), P = P9; let bt = Infinity, bj = -1, bu = 0, bw = 0;
      for (const j of L) {
        const a = j * 9, e1x = P[a + 3] - P[a], e1y = P[a + 4] - P[a + 1], e1z = P[a + 5] - P[a + 2], e2x = P[a + 6] - P[a], e2y = P[a + 7] - P[a + 1], e2z = P[a + 8] - P[a + 2];
        const px = -dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) continue;
        const iv = 1 / det, tx = -P[a], ty = y - P[a + 1], tz = NZC - P[a + 2], u = (tx * px + ty * py + tz * pz) * iv; if (u < -1e-5 || u > 1 + 1e-5) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, w = (dx * qx + dz * qz) * iv; if (w < -1e-5 || u + w > 1 + 1e-5) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) * iv; if (t <= 1e-4 || t >= bt) continue;
        bt = t; bj = j; bu = u; bw = w;
      }
      if (bj < 0) return null;
      const b = [1 - bu - bw, bu, bw], n = [0, 0, 0], W = {};
      for (let k = 0; k < 3; k++) { const o = (bj * 3 + k) * 3; n[0] += N9[o] * b[k]; n[1] += N9[o + 1] * b[k]; n[2] += N9[o + 2] * b[k]; for (const [bn, wv] of W3[bj * 3 + k]) W[bn] = (W[bn] || 0) + wv * b[k]; }
      let l = Math.hypot(n[0], n[1], n[2]) || 1; if (n[0] * dx + n[2] * dz < 0) l = -l;
      return [dx * bt, y, NZC + dz * bt, n[0] / l, n[1] / l, n[2] / l, Object.entries(W).filter((e) => e[1] > 1e-4).sort((p, q) => q[1] - p[1]).slice(0, 4).map((e) => [+e[0], e[1]])];
    };
    // 못 맞히면(목 끝 위에 얼굴이 없을 때 등) 조금 아래 · 위에서 찾아 그 반지름을 씀
    const at = (ph, y) => {
      for (let k = 0; k < 12; k++) for (const sg2 of k ? [-1, 1] : [1]) { const h = cast(ph, y + sg2 * k * 0.004); if (h) { h[1] = y; return h; } }
      return [Math.sin(ph) * 0.055, y, NZC + Math.cos(ph) * 0.055, Math.sin(ph), 0, Math.cos(ph), [[BIh.neck, 0.6], [BIh.chest, 0.4]]];
    };
    return { at, base: (ph) => neckY(at(ph, 1.5)[2], false), te, tT, zc: NZC };
  }
  // 턱 · 뒤통수 (깃을 밀어내는 공 4개 · 머리 뼈에 붙음 · 바인드 자리 [x, y, z, 반지름]): 뒤통수 큰 공 · 턱 끝 · 턱 양옆 — 얼굴 지오메트리의 턱 밑(머리 무게 0.9 이상 가장 낮은 점)에서
  //  공 밑을 피부 2mm 아래에 둠 (깃 안쪽 면이 공 표면까지 밀려 나도 바깥 면은 피부 밖)
  const JAW = new WeakMap(), JAW0 = [[0, 1.63, -0.02, 0.089], [0, 1.587, 0.051, 0.026], [0.033, 1.592, 0.013, 0.02], [-0.033, 1.592, 0.013, 0.02]];
  function jawCols(fg) {
    if (!fg) return JAW0; let c = JAW.get(fg); if (c) return c;
    const P = fg.attributes.position.array, SI = fg.attributes.skinIndex.array, SW = fg.attributes.skinWeight.array, h = Body.BI.head;
    const low = (xs, zmin) => {
      let b = null;
      for (let j = 0; j < P.length / 3; j++) {
        const x = P[j * 3], y = P[j * 3 + 1], z = P[j * 3 + 2]; if (Math.abs(x - xs) > 0.005 || z < zmin || y > 1.6 || (b && y >= b[1])) continue;
        let w = 0; for (let k = 0; k < 4; k++) if (SI[j * 4 + k] === h) w += SW[j * 4 + k]; if (w >= 0.9) b = [x, y, z];
      }
      return b;
    };
    c = JAW0.map((d) => d.slice());
    const ch = low(0, 0.02); if (ch) c[1] = [0, ch[1] - 0.002 + 0.026, ch[2] + 0.006, 0.026];
    for (const [k, xs] of [[2, 0.033], [3, -0.033]]) { const q = low(xs, -0.01); if (q) c[k] = [xs, q[1] - 0.002 + 0.02, q[2] + 0.004, 0.02]; }
    JAW.set(fg, c); return c;
  }
  function garment(sg, spec, armsOnly) {
    const tor = spec.torso, slv = spec.sleeve, tank = !slv, loose = tor.kind === 'loose';
    const Q = sg.userData.Q, NR = sg.userData.N, SI0 = sg.userData.SI, SW0 = sg.userData.SW, N0 = D.N;
    const LAMS = lamSmooth();
    // 민소매 진동 둘레: 몸 가운데 줄에서 떨어진 거리로 자름 (어깨 관절 x 기준 — 위 끈 자리 관절 안쪽 6cm → 겨드랑이 1.2cm, 그 사이 부드럽게) · 팔(λ 0.6 넘음)은 늘 밖
    //  λ 로 자르면 어깨 위에서 값이 들쭉날쭉해 끈에 구멍(피부가 비치는 틈)이 생김
    const shx = Math.abs(Body.bindPose().M.shL.elements[12]);
    const armhole = (x, y, j) => Math.max(D.LAM[j] - 0.85, Math.abs(x) - (shx - 0.06 + 0.048 * sstep(1.45, 1.27, y)));
    // 민소매 목선: 목 둘레 파임(앞 13.5cm · 옆 8cm · 뒤 9cm 반지름) 안에서만 높이로 자름 → 끈은 어깨를 넘어 등으로 이어짐 (높이만으로 자르면 어깨 경사가 잘려 끈 끝이 뾰족해짐)
    const tankNeck = (x, y, z) => { const dz = z + 0.012, rho = Math.hypot(x, dz) || 1e-6, c = dz / rho; return Math.min(y - neckY(z, true), 0.08 + 0.055 * Math.max(0, c) ** 2 + 0.01 * Math.max(0, -c) ** 2 - rho); };
    const yBot = loose ? 0.905 : 0.995;
    // 정점 목록 (나누면 늘어남): p · n · 무게(4) · s · λ · 가림 · 쪽 · 마당 값 · 원래 정점(법선 모음용)
    const P = [], NN = [], WI = [], WW = [], SS = [], LL = [], OC = [], SD = [], FF = [], ORG = [];
    for (let j = 0; j < N0; j++) {
      P.push(Q[j * 3], Q[j * 3 + 1], Q[j * 3 + 2]); NN.push(NR[j * 3], NR[j * 3 + 1], NR[j * 3 + 2]);
      for (let k = 0; k < 4; k++) { let b = SI0[j * 4 + k]; if (b >= NB) b = Body.BI[(D.side[j] < 0 ? 'handR' : 'handL')]; WI.push(b); WW.push(SW0[j * 4 + k]); }
      const y = Q[j * 3 + 1], z = Q[j * 3 + 2], s = D.S[j], l = LAMS[j];
      SS.push(s); LL.push(l); OC.push(D.AT[j * 4 + 3] / 255); SD.push(D.side[j]); ORG.push(j);
      const fn = tank ? tankNeck(Q[j * 3], y, z) : y - neckY(z, tank), fs = slv ? s - slv.end : armhole(Q[j * 3], y, j), fw = yBot - y;
      FF.push(fw, fn, fs, fn + 0.018, slv ? fs + 0.045 : -1, fw + 0.035, l - 0.5);
    }
    // 피부에서 옷이 덮는 곳(가장자리 2cm 안쪽) — 원래 정점 기준
    const deep = new Uint8Array(N0); for (let j = 0; j < N0; j++) deep[j] = Math.max(FF[j * NF + FW], FF[j * NF + FN], FF[j * NF + FS]) < -0.02 ? 1 : 0;
    drape(P, NN, FF, loose, N0);
    const nv = () => P.length / 3;
    // 모서리에서 나눈 새 정점: 선형 보간 (무게는 합쳐 큰 4개) · 나눈 마당은 정확히 그 값
    function lerpV(a, b, t, k, L) {
      const i = nv();
      for (let c = 0; c < 3; c++) P.push(P[a * 3 + c] + (P[b * 3 + c] - P[a * 3 + c]) * t);
      let nx = NN[a * 3] + (NN[b * 3] - NN[a * 3]) * t, ny = NN[a * 3 + 1] + (NN[b * 3 + 1] - NN[a * 3 + 1]) * t, nz = NN[a * 3 + 2] + (NN[b * 3 + 2] - NN[a * 3 + 2]) * t; const nl = Math.hypot(nx, ny, nz) || 1; NN.push(nx / nl, ny / nl, nz / nl);
      const W = {}; for (let c = 0; c < 4; c++) { W[WI[a * 4 + c]] = (W[WI[a * 4 + c]] || 0) + WW[a * 4 + c] * (1 - t); W[WI[b * 4 + c]] = (W[WI[b * 4 + c]] || 0) + WW[b * 4 + c] * t; }
      const top = Object.entries(W).filter((e) => e[1] > 1e-5).sort((x, y) => y[1] - x[1]).slice(0, 4), tw = top.reduce((s, e) => s + e[1], 0) || 1;
      for (let c = 0; c < 4; c++) { WI.push(top[c] ? +top[c][0] : 0); WW.push(top[c] ? top[c][1] / tw : 0); }
      SS.push(SS[a] + (SS[b] - SS[a]) * t); LL.push(LL[a] + (LL[b] - LL[a]) * t); OC.push(OC[a] + (OC[b] - OC[a]) * t); SD.push(SD[a] || SD[b]);
      for (let c = 0; c < NF; c++) FF.push(c === k ? L : FF[a * NF + c] + (FF[b * NF + c] - FF[a * NF + c]) * t);
      ORG.push(-1 - i);   // 새 정점: 자기만의 법선 모음 번호
      return i;
    }
    // 삼각형을 마당 k 의 값 L 선에서 나눔 (선을 넘는 삼각형만)
    function split(tris, k, L) {
      const out = [], cache = new Map(), E = 1e-7;
      const mid = (a, b) => { const key = a < b ? a * 1e6 + b : b * 1e6 + a; let m = cache.get(key); if (m === undefined) { const va = FF[a * NF + k] - L, vb = FF[b * NF + k] - L; m = lerpV(a, b, va / (va - vb), k, L); cache.set(key, m); } return m; };
      const sg2 = (v) => { const d = FF[v * NF + k] - L; return d > E ? 1 : d < -E ? -1 : 0; };
      for (let i = 0; i < tris.length; i += 3) {
        const a = tris[i], b = tris[i + 1], c = tris[i + 2], sa = sg2(a), sb = sg2(b), sc = sg2(c);
        if ((sa >= 0 && sb >= 0 && sc >= 0) || (sa <= 0 && sb <= 0 && sc <= 0)) { out.push(a, b, c); continue; }
        // 한 꼭짓점이 0 이고 나머지 둘이 반대: 그 꼭짓점에서 둘로
        if (sa === 0) { const m = mid(b, c); out.push(a, b, m, a, m, c); continue; }
        if (sb === 0) { const m = mid(c, a); out.push(b, c, m, b, m, a); continue; }
        if (sc === 0) { const m = mid(a, b); out.push(c, a, m, c, m, b); continue; }
        // 혼자 다른 꼭짓점을 앞으로 (감김 유지)
        let l0 = a, x = b, y = c; if (sb !== sa && sb !== sc) { l0 = b; x = c; y = a; } else if (sc !== sa && sc !== sb) { l0 = c; x = a; y = b; }
        const m1 = mid(l0, x), m2 = mid(l0, y); out.push(l0, m1, m2, m1, x, y, m1, y, m2);
      }
      return out;
    }
    let T = Array.from(D.I);
    // 바깥 자르는 선 → 띠 선 → 솔기
    for (const k of CUT0) T = split(T, k, 0);
    const inside = (a, b, c) => { for (const k of CUT0) if (FF[a * NF + k] + FF[b * NF + k] + FF[c * NF + k] > 0) return false; return true; };
    { const o = []; for (let i = 0; i < T.length; i += 3) if (inside(T[i], T[i + 1], T[i + 2])) o.push(T[i], T[i + 1], T[i + 2]); T = o; }
    if (spec.rib) T = split(T, FRB, 0);
    if (slv && slv.cuff) T = split(T, FCF, 0);
    if (loose) T = split(T, FHM, 0);
    if (slv) T = split(T, FSM, 0);
    // 조각: 0 몸판 · 1 소매 · 2 목 립 · 3 끝동 · 4 아랫단
    const avg = (a, b, c, k) => (FF[a * NF + k] + FF[b * NF + k] + FF[c * NF + k]) / 3;
    const tris = [];
    for (let i = 0; i < T.length; i += 3) {
      const a = T[i], b = T[i + 1], c = T[i + 2];
      if (armsOnly && (LL[a] + LL[b] + LL[c]) / 3 < 0.35) continue;
      const part = spec.rib && avg(a, b, c, FRB) > 0 ? 2 : slv && slv.cuff && avg(a, b, c, FCF) > 0 ? 3 : loose && avg(a, b, c, FHM) > 0 ? 4 : slv && avg(a, b, c, FSM) > 0 ? 1 : 0;
      tris.push(a, b, c, part);
    }
    // 두께 · 허리 맞춤 · 색 · 무늬 좌표 — (정점, 조각) 마다 한 정점
    const tT = loose ? 0.018 + (tor.d || 0) : 0.007, tS = slv ? slv.loose : tT;
    const prof = tor.prof, M = Body.bindPose().M, shI = { 1: M.shL.clone().invert(), '-1': M.shR.clone().invert() };
    const BIh = Body.BI;
    const OP = [], ON = [], OC2 = [], OU = [], OI = [], OW = [], OSRC = [], OIDX = [], OEDGE = [], OT = [], key = new Map();
    const ORC = [], OAO = [], OS = [], OSD = [];   // 무늬 경계 나누기용: 가림 전 색 · 가림 배수 · 팔 좌표 s · 쪽
    const v3 = new THREE.Vector3();
    const cellOf = (part) => part === 2 ? 'knit' : part === 3 ? (slv.cuffCell || 'knit') : part === 4 ? (tor.hemCell || 'knit') : part === 1 ? slv.cell : tor.cell;
    const colOf = (part, x, y, z, s, xl, zl, sd) => {
      if (part === 2) return spec.rib.c; if (part === 3) return slv.cuff; if (part === 4) return tor.hem;
      if (part === 1) return slv.colF ? slv.colF(s, xl, zl, sd) : slv.c;
      return tor.colF ? tor.colF(y, x, z) : tor.c;
    };
    const RAWU = [];   // 무늬 좌표(셀 안 0~1) — 이음새 처리 뒤 셀 좌표로
    function outV(v, part) {
      const k = v * 8 + part; let o = key.get(k); if (o !== undefined) return o;
      o = OP.length / 3; key.set(k, o);
      const x0 = P[v * 3], y0 = P[v * 3 + 1], z0 = P[v * 3 + 2], nx = NN[v * 3], ny = NN[v * 3 + 1], nz = NN[v * 3 + 2], l = LL[v];
      const edge = Math.abs(FF[v * NF + FW]) < 1e-6 || Math.abs(FF[v * NF + FN]) < 1e-6 || Math.abs(FF[v * NF + FS]) < 1e-6;
      // 띠(목 립 · 끝동 · 아랫단)의 더한 두께는 조각이 아니라 마당 값으로 6mm 에 걸쳐 — 띠 경계 양쪽 사본이 같은 자리라 틈(피부가 비치는 선)이 없음
      const fv = (k) => FF[v * NF + k];
      let t = tT + (tS - tT) * sstep(0.3, 0.7, l) + (spec.rib ? 0.0025 * sstep(-0.018, -0.012, fv(FN)) : 0) + (slv && slv.cuff ? 0.003 * sstep(-0.045, -0.039, fv(FS)) : 0) + (loose ? -0.003 * sstep(-0.035, -0.029, fv(FW)) : 0);
      if (edge) t *= 0.6;
      let x = x0 + nx * t, y = y0 + ny * t, z = z0 + nz * t;
      // 허리: 넣어 입은 옷은 예전 옷 단면 안으로 조이고(바지 속) · 내어 입은 옷은 그 단면까지 부풂(허리띠 · 골반 덮기)
      const om = loose ? sstep(1.22, 1.14, y0) : sstep(1.10, 1.05, y0);
      if (om > 0 && l < 0.5) {
        const r = rowAt(prof, y0), cz = r[5], dz = z - cz, rho = Math.hypot(x / r[1], dz / (dz > 0 ? r[2] : r[3])) || 1;
        if ((loose && rho < 1) || (!loose && rho > 1)) { const f = 1 + (1 / rho - 1) * om * (1 - l * 2); x *= f; z = cz + dz * f; }
      }
      OP.push(x, y, z); ON.push(nx, ny, nz);
      for (let c = 0; c < 4; c++) { OI.push(WI[v * 4 + c]); OW.push(WW[v * 4 + c]); }
      const sd = SD[v] || (x >= 0 ? 1 : -1), s = SS[v];
      v3.set(x, y, z).applyMatrix4(shI[sd > 0 ? 1 : '-1']);
      let c = colOf(part, x, y, z, s, v3.x, v3.z, sd);
      const ao = 1 - 0.3 * OC[v]; ORC.push(c[0], c[1], c[2]); OAO.push(ao); OS.push(s); OSD.push(sd); c = [c[0] * ao, c[1] * ao, c[2] * ao]; OC2.push(c[0], c[1], c[2]);
      let u, vv;
      if (part === 1 || part === 3) { u = 0.5 + Math.atan2(v3.z, sd > 0 ? v3.x : -v3.x) / TAU; vv = clamp((s + 0.08) / (slv.end + 0.08), 0, 1); }
      else { u = 0.5 + Math.atan2(x, z) / TAU; vv = part === 2 ? clamp((y - 1.44) / 0.1, 0, 1) : clamp((y - prof[0][0]) / (1.52 - prof[0][0]), 0, 1); }
      RAWU.push(u, vv, part); OSRC.push(ORG[v]); OEDGE.push(edge ? 1 : 0); OT.push(t);
      return o;
    }
    for (let i = 0; i < tris.length; i += 4) { const p = tris[i + 3]; OIDX.push(outV(tris[i], p), outV(tris[i + 1], p), outV(tris[i + 2], p)); }
    // 무늬 이음새(u 가 0↔1 로 넘는 삼각형): 작은 쪽 정점을 u+1(최대 1) 사본으로
    const dup = new Map();
    const copyV = (o, u) => {
      const k = o + ':' + u; let n = dup.get(k); if (n !== undefined) return n; n = OP.length / 3; dup.set(k, n);
      OP.push(OP[o * 3], OP[o * 3 + 1], OP[o * 3 + 2]); ON.push(ON[o * 3], ON[o * 3 + 1], ON[o * 3 + 2]); OC2.push(OC2[o * 3], OC2[o * 3 + 1], OC2[o * 3 + 2]);
      for (let c = 0; c < 4; c++) { OI.push(OI[o * 4 + c]); OW.push(OW[o * 4 + c]); }
      RAWU.push(u, RAWU[o * 3 + 1], RAWU[o * 3 + 2]); OSRC.push(OSRC[o]); OEDGE.push(OEDGE[o]); OT.push(OT[o]);
      ORC.push(ORC[o * 3], ORC[o * 3 + 1], ORC[o * 3 + 2]); OAO.push(OAO[o]); OS.push(OS[o]); OSD.push(OSD[o]); return n;
    };
    for (let i = 0; i < OIDX.length; i += 3) {
      const us = [0, 1, 2].map((k) => RAWU[OIDX[i + k] * 3]); if (Math.max(...us) - Math.min(...us) <= 0.5) continue;
      for (let k = 0; k < 3; k++) if (us[k] < 0.5) OIDX[i + k] = copyV(OIDX[i + k], Math.min(1, us[k] + 1));
    }
    // 무늬 경계 다듬기: 두 끝 색이 크게 다른 모서리를 반으로 나눠(2번까지) 주머니 테두리 · 지퍼 · 줄무늬가 들쭉날쭉한 얼룩이 되지 않게
    //  (몸 메시는 고르지 않은 삼각형이라 정점 색만으로는 1cm 짜리 선이 군데군데 점으로 찍힘) · 모서리 단위로 나눠 틈이 없음 · 조각 · 이음새 사본은 같은 원래 번호로 묶음
    for (let pass = 0; pass < 2; pass++) {
      const cd = (a, b) => Math.abs(ORC[a * 3] - ORC[b * 3]) + Math.abs(ORC[a * 3 + 1] - ORC[b * 3 + 1]) + Math.abs(ORC[a * 3 + 2] - ORC[b * 3 + 2]);
      const ek = (a, b) => { const p = OSRC[a], q = OSRC[b]; return p < q ? p + ',' + q : q + ',' + p; };
      const cut = new Set();
      for (let i = 0; i < OIDX.length; i += 3) for (let k = 0; k < 3; k++) { const a = OIDX[i + k], b = OIDX[i + (k + 1) % 3]; if (cd(a, b) > 0.08) cut.add(ek(a, b)); }
      if (!cut.size) break;
      const mids = new Map(), msrc = new Map();
      const midV = (a, b) => {
        const kk = a < b ? a + ':' + b : b + ':' + a; let m = mids.get(kk); if (m !== undefined) return m;
        m = OP.length / 3; mids.set(kk, m);
        const e = ek(a, b); let src = msrc.get(e); if (src === undefined) { src = -3e9 - pass * 1e7 - msrc.size; msrc.set(e, src); }
        const x = (OP[a * 3] + OP[b * 3]) / 2, y = (OP[a * 3 + 1] + OP[b * 3 + 1]) / 2, z = (OP[a * 3 + 2] + OP[b * 3 + 2]) / 2;
        let nx = ON[a * 3] + ON[b * 3], ny = ON[a * 3 + 1] + ON[b * 3 + 1], nz = ON[a * 3 + 2] + ON[b * 3 + 2]; const nl = Math.hypot(nx, ny, nz) || 1;
        OP.push(x, y, z); ON.push(nx / nl, ny / nl, nz / nl);
        const W = {}; for (let c = 0; c < 4; c++) { W[OI[a * 4 + c]] = (W[OI[a * 4 + c]] || 0) + OW[a * 4 + c] / 2; W[OI[b * 4 + c]] = (W[OI[b * 4 + c]] || 0) + OW[b * 4 + c] / 2; }
        const top = Object.entries(W).filter((q) => q[1] > 1e-5).sort((p, q) => q[1] - p[1]).slice(0, 4), tw = top.reduce((t, q) => t + q[1], 0) || 1;
        for (let c = 0; c < 4; c++) { OI.push(top[c] ? +top[c][0] : 0); OW.push(top[c] ? top[c][1] / tw : 0); }
        const part = RAWU[a * 3 + 2], sd = OSD[a], sv = (OS[a] + OS[b]) / 2, ao = (OAO[a] + OAO[b]) / 2;
        v3.set(x, y, z).applyMatrix4(shI[sd > 0 ? 1 : '-1']);
        const c = colOf(part, x, y, z, sv, v3.x, v3.z, sd);
        ORC.push(c[0], c[1], c[2]); OC2.push(c[0] * ao, c[1] * ao, c[2] * ao); OAO.push(ao); OS.push(sv); OSD.push(sd);
        RAWU.push((RAWU[a * 3] + RAWU[b * 3]) / 2, (RAWU[a * 3 + 1] + RAWU[b * 3 + 1]) / 2, part); OSRC.push(src); OEDGE.push(OEDGE[a] && OEDGE[b] ? 1 : 0); OT.push((OT[a] + OT[b]) / 2);
        return m;
      };
      const T2 = [];
      for (let i = 0; i < OIDX.length; i += 3) {
        let a = OIDX[i], b = OIDX[i + 1], c = OIDX[i + 2], fa = cut.has(ek(a, b)), fb = cut.has(ek(b, c)), fc = cut.has(ek(c, a));
        const n = fa + fb + fc;
        if (!n) { T2.push(a, b, c); continue; }
        if (n === 3) { const p = midV(a, b), q = midV(b, c), r = midV(c, a); T2.push(a, p, r, p, b, q, r, q, c, p, q, r); continue; }
        // 돌려서 나눈 모서리를 (a,b) 쪽으로
        while (!fa || (n === 2 && !fb)) { const t = a; a = b; b = c; c = t; const f0 = fa; fa = fb; fb = fc; fc = f0; }
        if (n === 1) { const p = midV(a, b); T2.push(a, p, c, p, b, c); }
        else { const p = midV(a, b), q = midV(b, c); T2.push(p, b, q, a, p, q, a, q, c); }
      }
      OIDX.length = 0; for (const x of T2) OIDX.push(x);
    }
    // 법선: 같은 원래 정점끼리 모아서 (조각 · 이음새 사본이 같은 법선 → 빛 이음매 없음)
    {
      const acc = new Map();
      for (let i = 0; i < OIDX.length; i += 3) {
        const a = OIDX[i] * 3, b = OIDX[i + 1] * 3, c = OIDX[i + 2] * 3;
        const ux = OP[b] - OP[a], uy = OP[b + 1] - OP[a + 1], uz = OP[b + 2] - OP[a + 2], wx = OP[c] - OP[a], wy = OP[c + 1] - OP[a + 1], wz = OP[c + 2] - OP[a + 2];
        const n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
        for (const q of [OIDX[i], OIDX[i + 1], OIDX[i + 2]]) { const s = OSRC[q]; let A = acc.get(s); if (!A) acc.set(s, A = [0, 0, 0]); A[0] += n[0]; A[1] += n[1]; A[2] += n[2]; }
      }
      for (let o = 0; o < OSRC.length; o++) { const A = acc.get(OSRC[o]); if (!A) continue; const l = Math.hypot(A[0], A[1], A[2]) || 1; ON[o * 3] = A[0] / l; ON[o * 3 + 1] = A[1] / l; ON[o * 3 + 2] = A[2] / l; }
    }
    // 고급 상의 장식 (스킨 deco): 이 껍질 위에 — 단(접힌 두께)을 붙이기 전 삼각형으로 자리를 찾음
    const SH = spec.deco || (spec.collar && !armsOnly) ? shellSurf(OP, ON, OI, OW, OIDX.slice(), (i) => RAWU[i * 3 + 2], Body.decoSurf(spec)) : null;
    const DG = spec.deco ? Body.decoGeo(spec.deco, SH, armsOnly) : null;
    // 깃 (세운 깃 · 털 깃 · 셔츠 깃): 진짜 목을 따라 · 따로 그림(턱에 밀리는 셰이더) — make 가 붙임
    const CG = spec.collar && !armsOnly ? Body.collarGeo(spec.collar, neckSurf(sg, tT * 0.6, tT), SH) : null;
    // 단(접힌 두께): 바깥 가장자리 모서리마다 피부 쪽으로 내려가는 띠 — 안쪽 천 색(어둡게)
    {
      const cnt = new Map(), ek = (a, b) => (a < b ? a + ',' + b : b + ',' + a);
      for (let i = 0; i < OIDX.length; i += 3) for (let k = 0; k < 3; k++) { const a = OSRC[OIDX[i + k]], b = OSRC[OIDX[i + (k + 1) % 3]], e = ek(a, b); cnt.set(e, (cnt.get(e) || 0) + 1); }
      const n0 = OIDX.length, inner = new Map();
      const innerV = (o) => {
        let n = inner.get(o); if (n !== undefined) return n; n = OP.length / 3; inner.set(o, n);
        const nx = ON[o * 3], ny = ON[o * 3 + 1], nz = ON[o * 3 + 2], d = Math.min(0.008, Math.max(0.0015, OT[o] - 0.0008));   // 피부 0.8mm 위까지
        OP.push(OP[o * 3] - nx * d, OP[o * 3 + 1] - ny * d, OP[o * 3 + 2] - nz * d); ON.push(nx, ny, nz); OC2.push(OC2[o * 3] * 0.62, OC2[o * 3 + 1] * 0.62, OC2[o * 3 + 2] * 0.62);
        for (let c = 0; c < 4; c++) { OI.push(OI[o * 4 + c]); OW.push(OW[o * 4 + c]); }
        RAWU.push(RAWU[o * 3], RAWU[o * 3 + 1], RAWU[o * 3 + 2]); OSRC.push(-1e9 - o); OEDGE.push(1); OT.push(0); return n;
      };
      for (let i = 0; i < n0; i += 3) for (let k = 0; k < 3; k++) {
        const a = OIDX[i + k], b = OIDX[i + (k + 1) % 3];
        if (!OEDGE[a] || !OEDGE[b] || cnt.get(ek(OSRC[a], OSRC[b])) !== 1) continue;
        const a2 = innerV(a), b2 = innerV(b); OIDX.push(a, a2, b, b, a2, b2);
      }
    }
    // 셀 좌표
    const UV = new Float32Array(OSRC.length * 2);
    for (let o = 0; o < OSRC.length; o++) { const uv = Body.cellUV(cellOf(RAWU[o * 3 + 2]), RAWU[o * 3], RAWU[o * 3 + 1]); UV[o * 2] = uv[0]; UV[o * 2 + 1] = uv[1]; }
    let UVa = UV;
    if (DG) {   // 장식 붙이기 (같은 옷 재질 · 같은 뼈)
      const a = DG.attributes, b0 = OP.length / 3;
      for (const x of a.position.array) OP.push(x); for (const x of a.normal.array) ON.push(x); for (const x of a.color.array) OC2.push(x);
      for (const x of a.skinIndex.array) OI.push(x); for (const x of a.skinWeight.array) OW.push(x); for (const x of DG.index.array) OIDX.push(x + b0);
      UVa = new Float32Array(UV.length + a.uv.array.length); UVa.set(UV); UVa.set(a.uv.array, UV.length); DG.dispose();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(OP, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(ON, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(OC2, 3)); g.setAttribute('uv', new THREE.BufferAttribute(UVa, 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(OI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(OW, 4));
    g.setIndex(OP.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(OIDX, 1) : new THREE.Uint16BufferAttribute(OIDX, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2);
    // 피부: 옷이 깊이 덮는 삼각형 · 바지 속 · (1인칭) 팔이 아닌 곳은 뺌
    return { geo: g, collar: CG, skinIdx: skinIdx((a) => deep[a], armsOnly, 1.06), skin: new Map() };
  }
  // 그릴 피부 삼각형: hid(정점) 가 셋 다 참이면 뺌 · 허리 아래 몸통(바지 속 — 바지는 예전 몸 그대로)도 뺌 · 1인칭은 팔 쪽만
  //  lowY: 상의를 입으면 1.06 (상의 · 바지가 늘 덮는 곳 — 사실 몸 골반이 예전 바지 허리보다 넓어 비어져 나오지 않게) · 상의가 없으면 바지 허리 0.985
  function skinIdx(hid, armsOnly, lowY = 0.985) {
    const I = D.I, Q = D.pos, sk = [], low = (j) => D.LAM[j] < 0.3 && Q[D.src[j] * 3 + 1] < lowY;
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i], b = I[i + 1], c = I[i + 2];
      if (hid && hid(a) && hid(b) && hid(c)) continue;
      if (low(a) && low(b) && low(c)) continue;
      if (armsOnly && (D.LAM[a] + D.LAM[b] + D.LAM[c]) / 3 < 0.3) continue;
      sk.push(a, b, c);
    }
    return new Uint16Array(sk);
  }
  // 옷 (피부 모양 × 상의) — 상의 값은 예전 몸 지오메트리(04_body.js geometry · armsGeometry)의 userData.spec
  function garmentOf(sg, hiGeo, armsOnly) {
    const spec = hiGeo && hiGeo.userData.spec; if (!spec || !spec.torso) return null;
    const k = hiGeo.uuid + (armsOnly ? '#a' : ''); let c = sg.userData.gar.get(k);
    if (!c) { c = garment(sg, spec, armsOnly); sg.userData.gar.set(k, c); }
    return c;
  }
  function skinCut(sg, gar) {
    let h = gar.skin.get(sg.uuid); if (h) return h;
    h = new THREE.BufferGeometry(); for (const a in sg.attributes) h.setAttribute(a, sg.attributes[a]);
    h.setIndex(new THREE.BufferAttribute(gar.skinIdx, 1)); h.boundingSphere = sg.boundingSphere; h.userData = sg.userData;
    gar.skin.set(sg.uuid, h); return h;
  }

  // ---------- 피부 재질 ----------
  //  피부: 얼굴과 같은 바탕 · 손바닥(어두운 피부일수록 밝음) · 손가락 마디 붉은 기와 주름 · 손톱(분홍 바탕 · 반들) · 손가락 사이 · 겨드랑이 그늘(구운 가림)
  //  장갑: uGlove.x 켜짐 · y 반장갑(손바닥·첫마디만) · z 전술(손등 보호대 색) — 손목(s 0.50)부터
  const SKIN_FRAG = `
  vec3 q = vBP; vec3 sk = uSkin; float lum = dot(sk, vec3(0.3, 0.55, 0.15));
  float nail = vAT.x, palm = vAT.y, crease = vAT.z, occ = vAT.w;
  float mott = ldN3(q * 160.0) * 0.6 + ldN3(q * 420.0) * 0.4;
  vec3 col = sk * (0.955 + 0.09 * mott);
  vec3 palmC = mix(sk * vec3(1.05, 0.94, 0.91), vec3(0.8, 0.62, 0.55) * (0.85 + 0.25 * lum), smoothstep(0.6, 0.22, lum) * 0.72);
  col = mix(col, palmC, palm * 0.85);
  float lineN = ldN3(vec3(q.x * 2600.0, q.y * 420.0, q.z * 2600.0));
  col *= mix(vec3(1.0), vec3(1.05, 0.9, 0.88), crease * (1.0 - palm) * 0.4 * (0.4 + 0.6 * lum));
  col *= 1.0 - crease * (0.1 + 0.18 * palm) * smoothstep(0.3, 0.75, lineN);
  vec3 nailC = mix(sk, vec3(0.95, 0.79, 0.75), 0.62) * (1.0 + 0.04 * mott);
  col = mix(col, nailC, nail * 0.92);
  col *= mix(1.0, 0.62, occ);
  ldRough = 0.56 - 0.38 * nail + 0.07 * palm;
  float fw = length(fwidth(q)) * 1200.0;
  ldBump = (ldN3(q * 1300.0) - 0.5) * 0.28 * (1.0 - smoothstep(0.4, 1.2, fw)) + (mott - 0.5) * 0.3 - crease * (0.3 + 0.7 * lineN) * 0.9 + nail * 0.3;
  ldBump *= 0.0004;
  float gm = uGlove.x * step(0.5, vLS.x) * (uGlove.y > 0.5 ? step(vLS.y, 1.2) : 1.0);
  if (gm > 0.5) {
    float kn = ldN3(q * 700.0) * 0.6 + ldN3(q * 2200.0) * 0.4;
    vec3 gc = uGloveC * (0.95 + 0.07 * kn);
    float cuff = smoothstep(0.55, 0.54, vLS.x);
    gc = mix(gc, uCuffC, cuff);
    float pad = uGlove.z * step(vLS.y, 0.6) * smoothstep(0.35, 0.15, palm) * smoothstep(0.6, 0.61, vLS.x) * smoothstep(0.665, 0.655, vLS.x);
    gc = mix(gc, uPadC, pad);
    col = gc * mix(1.0, 0.72, occ) * (1.0 - 0.12 * palm * (1.0 - cuff)); ldRough = 0.78 - 0.1 * pad;
    ldBump = ((kn - 0.5) * 0.12 - crease * 0.5 + pad * 0.6 + cuff * 0.3) * 0.0004;
  }
  diffuseColor.rgb = col;
`;
  // 손가락 피부: 이중 쿼터니언 스키닝 (손 뼈 2 + 손가락 마디 30 · 나머지 몸은 그대로 선형)
  //  선형 스키닝은 크게 굽은 마디의 안쪽 살이 관절 속으로 무너져 굽힌 손가락이 구겨지고(주먹 · 총 쥐기에서 중지가 찢어진 조각처럼 보임)
  //  끝 마디 뒤가 가늘게 패어 손끝이 물방울처럼 매달려 보였음 → 손 · 손가락 뼈에만 무게가 있는 정점은 회전을 섞어(굵기 유지) 옮긴다
  //  손목(아래팔과 섞인 곳)은 무게 합 0.95 → 1 사이에서 선형과 이어 붙임 — 소매 · 장갑 끝동은 선형 그대로라 옷과 어긋나지 않음
  const DQB = new Array(32).fill(0);   // 칸 → 뼈 번호: 0 왼손 · 1 오른손 · 2~16 왼손가락 · 17~31 오른손가락 (뼈 33 부터 → 칸 = 뼈 − 31)
  const DQON = { value: 1 };   // 시험용 끄기 (RealBody.dq(0))
  const DQ_VERT = `uniform vec4 uDQ[64];
uniform vec2 uHB;
uniform float uDQon;
void ldDQ( float b, float w, inout vec4 r, inout vec4 d, inout float fw ) {
  int s = b > 32.5 ? int( b + 0.5 ) - 31 : ( abs( b - uHB.x ) < 0.5 ? 0 : ( abs( b - uHB.y ) < 0.5 ? 1 : -1 ) );
  if ( s < 0 || w <= 0.0 ) return;
  vec4 qr = uDQ[ s * 2 ], qd = uDQ[ s * 2 + 1 ];
  float sg = ( fw > 0.0 && dot( r, qr ) < 0.0 ) ? -1.0 : 1.0;
  r += qr * ( w * sg ); d += qd * ( w * sg ); fw += w;
}
vec3 ldRot( vec4 q, vec3 v ) { return v + 2.0 * cross( q.xyz, cross( q.xyz, v ) + q.w * v ); }
`;
  const DQ_NORMAL = `vec3 ldN0 = objectNormal;
#include <skinnormal_vertex>
vec4 ldR = vec4( 0.0 ), ldD = vec4( 0.0 ); float ldW = 0.0;
ldDQ( skinIndex.x, skinWeight.x, ldR, ldD, ldW ); ldDQ( skinIndex.y, skinWeight.y, ldR, ldD, ldW ); ldDQ( skinIndex.z, skinWeight.z, ldR, ldD, ldW ); ldDQ( skinIndex.w, skinWeight.w, ldR, ldD, ldW );
float ldF = smoothstep( 0.95, 1.0, ldW ) * uDQon;
if ( ldF > 0.0 ) { float ldL = length( ldR ); ldR /= ldL; ldD /= ldL; objectNormal = normalize( mix( objectNormal, ldRot( ldR, ldN0 ), ldF ) ); }
`;
  const DQ_POS = `vec3 ldP0 = transformed;
#include <skinning_vertex>
if ( ldF > 0.0 ) transformed = mix( transformed, ldRot( ldR, ldP0 ) + 2.0 * ( ldR.w * ldD.xyz - ldD.w * ldR.xyz + cross( ldR.xyz, ldD.xyz ) ), ldF );
`;
  const _mi = new THREE.Matrix4(), _mm = new THREE.Matrix4(), _tp = new THREE.Vector3(), _tq = new THREE.Quaternion(), _ts = new THREE.Vector3();
  // 그릴 때마다: 칸별 뼈 변환(메시 로컬 · 셰이더의 선형 스키닝과 같은 공간)을 회전 + 이동 이중 쿼터니언으로
  function dqUpdate(m, skel, a) {
    if (DQB[1] === 0) { DQB[0] = Body.BI.handL; DQB[1] = Body.BI.handR; for (let j = 0; j < 30; j++) DQB[2 + j] = NB + j; }
    _mi.copy(m.matrixWorld).invert();
    for (let i = 0; i < DQB.length; i++) {
      const b = DQB[i]; _mm.multiplyMatrices(_mi, skel.bones[b].matrixWorld).multiply(skel.boneInverses[b]).decompose(_tp, _tq, _ts);
      const o = i * 8, x = _tq.x, y = _tq.y, z = _tq.z, w = _tq.w, tx = _tp.x, ty = _tp.y, tz = _tp.z;
      a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = w;
      a[o + 4] = 0.5 * (w * tx + ty * z - tz * y); a[o + 5] = 0.5 * (w * ty + tz * x - tx * z); a[o + 6] = 0.5 * (w * tz + tx * y - ty * x); a[o + 7] = -0.5 * (tx * x + ty * y + tz * z);
    }
  }
  function material() {
    const env = typeof Models !== 'undefined' ? Models.env : null;
    const m = new THREE.MeshStandardMaterial({ roughness: 0.56, metalness: 0, envMap: env || null, envMapIntensity: 0.22 });
    m.skinning = true;
    const U = { uSkin: { value: new THREE.Color() }, uGlove: { value: new THREE.Vector3() }, uGloveC: { value: new THREE.Color() }, uCuffC: { value: new THREE.Color() }, uPadC: { value: new THREE.Color() },
      uDQ: { value: new Float32Array(DQB.length * 8) }, uHB: { value: new THREE.Vector2(Body.BI.handL, Body.BI.handR) }, uDQon: DQON };
    m.userData.U = U;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U); sh.uniforms.uFogMax = Body.fogMax;
      sh.vertexShader = 'attribute vec4 aat;\nattribute vec2 als;\nuniform vec3 uGlove;\nvarying vec3 vBP;\nvarying vec4 vAT;\nvarying vec2 vLS;\n' + DQ_VERT + sh.vertexShader
        .replace('#include <skinnormal_vertex>', DQ_NORMAL).replace('#include <skinning_vertex>', DQ_POS).replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vBP = position; vAT = aat; vLS = als;\n float gw = uGlove.x * smoothstep(0.49, 0.5, als.x) * (uGlove.y > 0.5 ? step(als.y, 1.2) : 1.0);\n float gpad = uGlove.z * smoothstep(0.6, 0.61, als.x) * smoothstep(0.665, 0.655, als.x) * step(als.y, 0.6) * smoothstep(0.35, 0.15, aat.y);\n transformed += normal * gw * (0.0014 + 0.0016 * smoothstep(0.55, 0.54, als.x) + 0.0022 * gpad);');
      sh.fragmentShader = 'uniform vec3 uSkin, uGlove, uGloveC, uCuffC, uPadC; uniform float uFogMax;\nvarying vec3 vBP;\nvarying vec4 vAT;\nvarying vec2 vLS;\n' + Face.kit.NOISE + sh.fragmentShader
        .replace('#include <lights_physical_pars_fragment>', Face.kit.lights())
        .replace('#include <color_fragment>', 'float ldRough = 0.56; float ldBump = 0.0;\n{' + SKIN_FRAG + '}')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(ldRough, 0.15, 0.95);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = ldPerturb( -vViewPosition, normal, vec2( dFdx( ldBump ), dFdy( ldBump ) ), faceDirection );')
        .replace('#include <fog_fragment>', THREE.ShaderChunk.fog_fragment.replace('fogColor, fogFactor', 'fogColor, min( fogFactor, uFogMax )'));
    };
    m.customProgramCacheKey = () => 'ldreal2';
    return m;
  }
  // 깃 재질: 옷 재질 그대로 + 스키닝 뒤 밀어내기 — 안쪽 기준점(바깥 면이면 두께만큼 안)이 공 안이면 apdir(스키닝한 바깥 · 조금 아래) 쪽으로 공 밖까지 옮기고
  //  그 옮김을 apush.x(바닥 0 ~ 위 테두리 1)만큼 — 바닥은 옷에 붙은 채 위가 접혀 벌어짐 · 안 · 바깥 면이 같이 움직여 두께 유지
  const COL_PUSH = `
if ( apush.x > 0.0 ) {
  vec3 ldU = normalize( ( skinMatrix * vec4( apdir, 0.0 ) ).xyz );
  vec3 ldC0 = transformed - normalize( objectNormal ) * apush.y, ldC = ldC0;
  for ( int i = 0; i < 4; i ++ ) {
    vec3 d = ldC - uCol[ i ].xyz; float r = uCol[ i ].w, dd = dot( d, d );
    if ( dd < r * r ) { float b = dot( d, ldU ); ldC += ldU * ( - b + sqrt( max( b * b - dd + r * r, 0.0 ) ) ); }
  }
  transformed += ( ldC - ldC0 ) * apush.x;
}
`;
  function collarMat() {
    const base = Body.material(), m = base.clone(); m.skinning = true;
    const U = { uCol: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -9, 0, 0)) } };
    m.userData.U = U;
    m.onBeforeCompile = (sh, r) => { if (base.onBeforeCompile) base.onBeforeCompile(sh, r); sh.uniforms.uCol = U.uCol; sh.vertexShader = 'attribute vec2 apush;\nattribute vec3 apdir;\nuniform vec4 uCol[4];\n' + sh.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n' + COL_PUSH); };
    m.customProgramCacheKey = () => 'charcollar1';
    return m;
  }
  function setMat(m, f, look) {
    const U = m.userData.U, gl = look.gloves && Body.SKINS[look.gloves];
    U.uSkin.value.setHex(f.skin);
    if (gl) {
      U.uGlove.value.set(1, gl.kind === 'fingerless' ? 1 : 0, gl.kind === 'tac' ? 1 : 0);
      U.uGloveC.value.setHex(gl.color); U.uCuffC.value.setHex(gl.cuff !== undefined ? gl.cuff : gl.color).multiplyScalar(gl.cuff !== undefined ? 1 : 0.78); U.uPadC.value.setHex(gl.pad !== undefined ? gl.pad : 0x2a2a2a);
    } else U.uGlove.value.set(0, 0, 0);
  }

  // ---------- 손가락 뼈 (캐릭터마다 한 번 · 손 뼈 아래) ----------
  function fingerBones(B) {
    const out = { L: [], R: [] };
    for (const k of ['L', 'R']) { const by = {}; for (const b of D.fb) { const o = new THREE.Bone(); o.name = b.n + k; by[b.n] = o; (b.p === 'hand' ? B['hand' + k] : by[b.p]).add(o); out[k].push(o); } }
    return out;
  }
  // 예전 손가락 뼈 각도 → 새 마디 (s: 왼손 1 · 오른손 -1)
  const _z = new THREE.Vector3(0, 0, 1), _q = new THREE.Quaternion(), _qr = new THREE.Quaternion(), _e = new THREE.Euler();
  const ang = (b, s) => -s * b.rotation.z;
  // 사람 손가락 관절 한계 (rad): 굽힘 hi · 젖힘 lo — 손허리손가락 관절(MCP) · 몸쪽 마디(PIP) · 끝 마디(DIP) · 엄지는 MCP · IP
  //  예전 손가락은 두 마디라 주먹(fin1 1.85 · fin2 1.8)을 세 마디로 옮기면 끝 마디가 더 굽어 새끼는 합이 300° 를 넘음 → 손바닥을 뚫고 꺾여 보였음
  //  값은 그대로 받되 한계의 75% 부터 부드럽게 멈춤 (기울기가 이어져 움직임이 튀지 않음 · 총 쥐기처럼 중간 값은 거의 그대로)
  const sat = (x, m) => { const k = 0.75 * m; return x <= k ? x : m - (m - k) * Math.exp(-(x - k) / (m - k)); };
  const jl = (x, hi, lo) => x >= 0 ? sat(x, hi) : -sat(-x, lo);
  const _A = new Float32Array(15);
  // 엄지 접기(주먹 · setFist · 카람빗 setK): 예전 엄지 첫 뼈를 손 x 축으로 0.8 돌리던 것을 새 엄지에 맞춘 회전으로 바꿈
  //  예전 회전 그대로면 새 엄지가 검지·중지 속을 지나 약지까지 감 (손가락과 1cm 겹침) → 엄지 끝은 중지 가운데 마디 앞 · 엄지 IP 관절은 검지 가운데 마디 앞에 얹히게
  //  첫 뼈 회전(오른손 · 손 로컬 축-각 · 왼손은 x 거울)과 엄지 MCP · IP 더 굽힘(TF2 · TF3 — 진짜 주먹처럼 끝마디가 많이 굽음)을 함께 찾음 (겹침 11.7 → 0.01)
  const TF2 = 0.082, TF3 = 0.662, TFV = [0.178, 0.149, 0.148], TFA = Math.hypot(...TFV), _x = new THREE.Vector3(1, 0, 0), _qf = new THREE.Quaternion();
  const WRAP = 0.75;
  const TFX = { R: new THREE.Vector3(TFV[0], TFV[1], TFV[2]).normalize(), L: new THREE.Vector3(TFV[0], -TFV[1], -TFV[2]).normalize() };
  // 손가락(검지~새끼) 굽힘 축: 손바닥 면에 수직인 그 손가락의 면 — 예전 손 z 축 하나로 굽히면 벌어진 손가락(새끼 20° · 약지 16°)이
  //  벌어진 채로 말려 주먹 끝이 손 밖으로 비어져 나왔음. 손바닥 법선(손마디 줄 × 손가락 평균 방향)과 첫 마디 방향으로 축을 정함 (왼손 로컬 → 오른손은 거울)
  //  → 진짜 손처럼 굽힐수록 손끝이 엄지 뿌리 쪽으로 모인다
  let FAX = null;
  function faxes() {
    if (FAX) return FAX;
    const F = {}; for (const b of D.fb) F[b.n] = new THREE.Vector3(b.v[0], b.v[1], b.v[2]);
    const kn = F.p1.clone().sub(F.i1).normalize(), da = new THREE.Vector3(); for (const c of 'imrp') da.add(F[c + '2'].clone().normalize()); da.normalize();
    const pn = new THREE.Vector3().crossVectors(kn, da).normalize(); if (pn.x > 0) pn.negate();   // 손바닥 쪽 (왼손 로컬 -x)
    FAX = { L: [], R: [] };
    for (const c of 'imrp') { const a = new THREE.Vector3().crossVectors(F[c + '2'].clone().normalize(), pn).normalize(); FAX.L.push(a); FAX.R.push(new THREE.Vector3(a.x, -a.y, -a.z)); }
    return FAX;
  }
  // 엄지 둘째 · 끝 마디 굽힘 축: 엄지 뼈 로컬 z 로 굽히면 손끝이 손등 쪽으로 돌아가 주먹에서 엄지가 손 앞으로 갈고리처럼 튀어나왔음
  //  → 손 기준 굽힐 쪽(새끼 쪽 + 손끝 쪽 — 엄지 바닥이 검지를 향함 · 오른손은 x 만 거울)으로 손끝이 가도록 그 마디 로컬에서 축을 정함 (엄지는 마디 로컬 -y 로 뻗음)
  //  주먹에서 엄지 끝 마디가 검지 · 중지 가운데 마디 위에 눕도록 (첫 마디 접기 TFV 와 함께 풀어 냄 — 손끝 오차 0.4cm)
  const TFL = [-0.06, -0.431, -0.9];
  function taxes(bind, s) {
    if (bind.tax) return bind.tax;
    const f = new THREE.Vector3(TFL[0] * s, TFL[1], TFL[2]).normalize(), Q = bind[0].q.clone(), out = [null];
    for (let j = 1; j < 3; j++) { Q.multiply(bind[j].q); const fl = f.clone().applyQuaternion(Q.clone().invert()); out.push(new THREE.Vector3(0, -1, 0).cross(fl).normalize()); }
    return (bind.tax = out);
  }
  function drive(B, FBn, bind, k, s) {
    const R = Body.REST['thumb1' + k], fb = D.fb, FX = faxes()[k], TX = taxes(bind, s);
    const i1 = ang(B['idx1' + k], s), i2 = ang(B['idx2' + k], s), m1 = ang(B['fin1' + k], s), m2 = ang(B['fin2' + k], s), t2 = ang(B['thumb2' + k], s);
    const A = _A;
    // 엄지 자세는 예전 첫 뼈의 x 회전으로 읽는다: 주먹 접기(setFist · setK — +0.8 × 정도) / 쥐기(setFingers — −0.25 × P4 와 y · z 회전)
    //  예전 쥐기 회전을 새 엄지에 그대로 주면 총 손잡이 · 운전대 · 탄창을 쥘 때 엄지가 손 위로 곧게 들려 보였음 → 주먹 접기를 WRAP 배만 써서 쥔 것을 감쌈
    const th = B['thumb1' + k], dx = th.rotation.x - R[0], wrap = dx < -1e-4 ? Math.min(-dx / 0.25, 1.2) : 0;
    const ff = dx > 1e-4 ? Math.min(dx / 0.8, 1.5) : WRAP * wrap;   // ff: 엄지 접기 정도 (주먹 1)
    A[1] = jl(t2 + TF2 * ff, 0.95, 0.3); A[2] = jl(0.8 * t2 + TF3 * ff, 1.3, 0.25);
    A[3] = jl(i1, 1.45, 0.45); A[4] = jl(i2, 1.75, 0.1); A[5] = jl(0.7 * i2, 1.15, 0.2);
    A[6] = jl(m1, 1.5, 0.4); A[7] = jl(m2, 1.8, 0.1); A[8] = jl(0.7 * m2, 1.15, 0.2);
    A[9] = jl(m1 * 1.04, 1.55, 0.4); A[10] = jl(m2 * 1.03, 1.8, 0.1); A[11] = jl(0.72 * m2 * 1.03, 1.2, 0.2);
    A[12] = jl(m1 * 1.08, 1.6, 0.45); A[13] = jl(m2 * 1.05, 1.75, 0.1); A[14] = jl(0.74 * m2 * 1.05, 1.2, 0.2);
    // 엄지 첫 마디: 예전 thumb1 이 쉬는 자세에서 돈 만큼(손 기준) 그대로
    _qr.setFromEuler(_e.set(R[0], R[1], R[2])).invert(); if (wrap > 0) _q.identity(); else _q.copy(th.quaternion).multiply(_qr);
    //  XYZ 오일러라 x 에 더한 몫은 맨 앞 qx(dx) 로 떨어짐 → 빼고 새 접기를 앞에 (감싸기 · 쉬는 자세 몫은 그대로)
    if (ff > 0) { if (!wrap) _q.premultiply(_qf.setFromAxisAngle(_x, -dx)); _q.premultiply(_qf.setFromAxisAngle(TFX[k], TFA * ff)); }
    for (let j = 0; j < 15; j++) {
      const o = FBn[j], bd = bind[j];
      if (j === 0) o.quaternion.copy(_q).multiply(bd.q);
      else if (j < 3) o.quaternion.copy(bd.q).multiply(_qr.setFromAxisAngle(TX[j], A[j] - fb[j].rc));
      else o.quaternion.copy(bd.q).multiply(_qr.setFromAxisAngle(FX[(j - 3) / 3 | 0], A[j] - fb[j].rc));
      o.updateMatrix(); o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix);
    }
  }

  // ---------- 캐릭터에 붙이기 ----------
  //  inst: Body.instance / armsInstance 결과 ({ B, list }) · o.hi: 그 캐릭터의 예전 몸 지오메트리(상의 값) · o.face: 사실 얼굴 지오메트리(목 꿰매기 · 없으면 꿰매지 않음)
  //  o.arms: 1인칭 팔 (팔 쪽만) → { mesh(피부 · 옷은 그 자식), dispose(), setShadow(on), faceGeo }
  function make(inst, look, o = {}) {
    if (!D) return null;
    const f = Face.resolve(look), sg = skinGeo(f, o.face || null), bind = sg.userData.bind, B = inst.B;
    const FBn = inst.fingers || (inst.fingers = fingerBones(B));
    for (const k of ['L', 'R']) FBn[k].forEach((b, j) => { b.position.copy(bind[k][j].pos); b.quaternion.copy(bind[k][j].q); });
    const BP = Body.bindPose(), bones = inst.list.slice(), inv = BP.inv.slice();
    for (const k of ['L', 'R']) FBn[k].forEach((b, j) => { bones.push(b); inv.push(bind[k][j].inv); });
    const skel = new THREE.Skeleton(bones, inv), mat = material(); setMat(mat, f, look);
    const gar = garmentOf(sg, o.hi, !!o.arms);
    let skinG = gar ? skinCut(sg, gar) : null;
    if (!gar) { const k = o.arms ? 'armsCut' : 'bareCut'; const c = sg.userData[k] || (sg.userData[k] = { skinIdx: skinIdx(null, !!o.arms), skin: new Map() }); skinG = skinCut(sg, c); }
    const m = new THREE.SkinnedMesh(skinG, mat); m.bind(skel, new THREE.Matrix4()); m.castShadow = true; m.receiveShadow = false; m.name = 'realbody';
    let gm = null;
    if (gar) { gm = new THREE.SkinnedMesh(gar.geo, Body.material()); gm.bind(skel, new THREE.Matrix4()); gm.castShadow = true; gm.receiveShadow = false; gm.name = 'realcloth'; m.add(gm); }
    let cm = null, cmat = null;
    if (gar && gar.collar) {
      cmat = collarMat(); const COLS = jawCols(o.face || null), U = cmat.userData.U, hI = Body.BI.head, _ci = new THREE.Matrix4(), _cm = new THREE.Matrix4();
      cm = new THREE.SkinnedMesh(gar.collar, cmat); cm.bind(skel, new THREE.Matrix4()); cm.castShadow = true; cm.receiveShadow = false; cm.name = 'realcollar'; m.add(cm);
      // 그릴 때마다: 턱 · 뒤통수 공을 지금 머리 자리로 (메시 로컬 — 셰이더의 스키닝과 같은 공간)
      cm.onBeforeRender = () => {
        _ci.copy(cm.matrixWorld).invert(); _cm.multiplyMatrices(_ci, skel.bones[hI].matrixWorld).multiply(skel.boneInverses[hI]);
        for (let i = 0; i < 4; i++) { const c = COLS[i], v = U.uCol.value[i]; v.set(c[0], c[1], c[2], 1).applyMatrix4(_cm); v.w = c[3]; }
      };
    }
    let fr = -1;
    m.onBeforeRender = (r) => {
      const n = r.info.render.frame; if (n === fr) return; fr = n;
      drive(B, FBn.L, bind.L, 'L', 1); drive(B, FBn.R, bind.R, 'R', -1); skel.update(); dqUpdate(m, skel, mat.userData.U.uDQ.value);
    };
    // 다른 모듈(카람빗 고리 등)이 새 손가락 뼈 자리를 쓸 때 — fingers(손 뼈)
    for (const [k, s] of [['L', 1], ['R', -1]]) B['hand' + k].userData.real = { f: FBn[k], m, run: () => drive(B, FBn[k], bind[k], k, s) };
    return {
      mesh: m, cloth: gm, faceGeo: o.face || null,
      setShadow(on) { m.castShadow = on; if (gm) gm.castShadow = on; if (cm) cm.castShadow = on; },
      setCulled(on) { m.frustumCulled = on; if (gm) gm.frustumCulled = on; if (cm) cm.frustumCulled = on; },
      dispose() { if (m.parent) m.parent.remove(m); mat.dispose(); if (cmat) cmat.dispose(); skel.dispose(); for (const k of ['L', 'R']) { const u = B['hand' + k].userData; if (u.real && u.real.m === m) delete u.real; } },
    };
  }
  // 손 뼈 → 지금 손가락 자세(예전 손가락 뼈 각도)로 바로 맞춘 새 손가락 뼈 15개 (엄지 t1~3 · 검지 i1~3 · 중지 · 약지 · 새끼)
  //  사실 몸이 그려질 때만 · 아니면 null (예전 손가락 뼈를 쓰면 됨) · 손 뼈의 matrixWorld 는 부르는 쪽이 갱신해 둘 것
  function fingers(hand) { const u = hand && hand.userData.real; if (!u || !u.m.visible || !u.m.parent) return null; u.run(); return u.f; }
  // 예전 몸 정밀 메시에서 사실 얼굴(머리·목) · 사실 몸(팔 피부·손 · 상의 몸통 · 소매 · 목 립)이 맡은 부분을 뺀 판 — 속성은 공유, 색인만
  //  04_body.js geometry 가 적어 둔 범위: [0, headI) 머리·목 · [headI, handI) 팔 피부·손 · cuts 상의 관
  const CUTS = new WeakMap();
  function cutBody(g, face, real) {
    if (!real) return face ? Face.headless(g) : g;
    const key = face ? 3 : 2; let c = CUTS.get(g); if (!c) CUTS.set(g, c = {}); if (c[key]) return c[key];
    const I = g.index.array, R = [[g.userData.headI || 0, g.userData.handI || 0]].concat(g.userData.cuts || []);
    if (face) R.push([0, g.userData.headI || 0]);
    const drop = new Uint8Array(I.length / 3); for (const [a, b] of R) for (let i = a / 3; i < b / 3; i++) drop[i] = 1;
    let n = 0; for (let i = 0; i < drop.length; i++) if (!drop[i]) n++;
    const idx = new (I.constructor)(n * 3); let o = 0;
    for (let i = 0; i < drop.length; i++) if (!drop[i]) { idx[o++] = I[i * 3]; idx[o++] = I[i * 3 + 1]; idx[o++] = I[i * 3 + 2]; }
    const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]);
    h.setIndex(new THREE.BufferAttribute(idx, 1)); h.boundingSphere = g.boundingSphere; h.boundingBox = g.boundingBox; h.userData = g.userData;
    return (c[key] = h);
  }
  let on = true;   // 끄면 예전 팔·손·옷 (성능 비교 · 문제가 생겼을 때)
  return { get on() { return on; }, set on(v) { on = !!v; }, load, onReady, get ready() { return !!D; }, get data() { return D; }, skinGeo, garmentOf, make, cutBody, fingers, dq: (v) => { DQON.value = v; }, HAND_F };
})();
