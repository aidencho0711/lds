// ============================================================
// 05_models_vskin_coupe.js — 쿠페 스킨 새 모델 (차량 스킨 개편 · 2026-12-20): 스트라이커 GT(sport) · 펄스 X9(hyper)
//  · 새 자전거 · 오토바이 · 말과 기본 차의 사실감에 맞춰 다시 지음 — 05_models_vskin.js 의 옛 buildSport · buildHyper 를 같은 스킨 id 로 바꿔 끼움(register)
//  · 차체 = 길이 방향 단면 로프트. 단면은 열마다 뜻이 정해져 있음(바닥 · 로커 · 옆 · 캐릭터 라인 · 어깨 · 윗면) → 색(줄무늬 · 스커트)과 접힌 선이 격자선에 딱 맞는다
//    바퀴 아치: 아치 안 단면은 아치 높이에서 잘라 우물(안벽 · 천장) · 실내 자리(욕조): 윗면을 문 윗턱 → 도어 트림 → 바닥으로 바꿔 유리 너머로 실내가 보임
//    옆 흡입구(GT): 문 뒤에서 점점 깊어지다 뒷바퀴 앞에서 벽으로 끊김 (앞을 향한 구멍)
//  · 그린하우스도 행 로프트: 행마다 창틀 높이 z 와 지붕선 z 를 따로 줘서(기운 C 라인 · B 필러) 유리 · 필러 · 지붕 경계가 격자선과 같다
//  · 등화 · 흡입구 · 배출구는 차체 표면에 투영해 붙임 (VehModels.kit.vs 의 aur* 도구 — 차체 안팎 판정 inside 만 새로)
//  · 좌석 · 핸들 · 물리 · 충돌은 기본 세단 그대로, 바퀴 축 · wr 은 옛 스킨 그대로 (겉모습만)
//  · 거리 단계(LOD): 같은 로프트를 성기게 + 실내 · 작은 부품 생략 · 바퀴는 원기둥 (멀리서 삼각형 3천 아래)
//  · 실제 자동차 회사의 이름 · 로고 · 모양은 쓰지 않는다
// ============================================================
const CoupeKit = (() => {
  const K = VehModels.kit, { VB, mtx, tube, ball } = K, VS = K.vs, { mono, curve, aurShape, aurAirfoil, aurBand, aurProj, aurN, aurPatch, aurRim, aurFin, aurStrip, mixHex } = VS;
  const _c = new THREE.Color();
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const len = (a) => Math.hypot(a[0], a[1], a[2]), nrm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const put = (vb, p, n, hex) => { vb.p.push(p[0], p[1], p[2]); vb.n.push(n[0], n[1], n[2]); _c.setHex(hex); vb.c.push(_c.r, _c.g, _c.b); };
  // 삼각형 · 사각형 (want = 바깥 방향 — 감는 방향을 맞춤)
  function tri3(vb, a, b, c, col, want) { let n = cross(sub(b, a), sub(c, a)); const l = len(n); if (l < 1e-12) return; n = mul(n, 1 / l); if (want && dot(n, want) < 0) { [b, c] = [c, b]; n = mul(n, -1); } put(vb, a, n, col); put(vb, b, n, col); put(vb, c, n, col); }
  const quad3 = (vb, a, b, c, d, col, want) => { tri3(vb, a, b, c, col, want); tri3(vb, a, c, d, col, want); };
  // 8 꼭짓점 육면체 (바깥 4 · 안 4, 같은 순서) — 바퀴살 · 날개 같은 비틀린 판
  function hexa(vb, o, i, col) { const c = [0, 1, 2, 3].reduce((s, k) => add(s, add(o[k], i[k])), [0, 0, 0]).map((v) => v / 8); const f = (a, b, cc, d) => { const m = mul(add(add(a, b), add(cc, d)), 0.25); quad3(vb, a, b, cc, d, col, sub(m, c)); }; f(o[0], o[1], o[2], o[3]); f(i[0], i[3], i[2], i[1]); for (let k = 0; k < 4; k++) f(o[k], i[k], i[(k + 1) % 4], o[(k + 1) % 4]); }

  // ---------- 격자 면 ----------
  //  P[i][j] = +x 쪽 점 [x, y, z] (i: 길이 방향 행, j: 단면 열 — 행이 z 증가, 열이 바닥 가운데 → 옆 → 윗면 가운데 순이면 바깥을 향함)
  //  fc(i, j) → 면 색(기본 VB) · [VB, 색] · null(건너뜀) · cs · rs: 이 열 · 행에서 법선을 나눔(접힌 선이 또렷 — 매끈한 곳에서 나눠도 티가 안 남) · two: −x 쪽도
  function surf(vb, P, fc, cs = [], rs = [], two = true) {
    const nu = P.length, nv = P[0].length, cut = (L, n) => [...new Set([0, ...L.filter((k) => k > 0 && k < n - 1), n - 1])].sort((a, b) => a - b);
    const CB = cut(cs, nv), RB = cut(rs, nu);
    for (let a = 0; a < RB.length - 1; a++) for (let b = 0; b < CB.length - 1; b++) {
      const i0 = RB[a], i1 = RB[a + 1], j0 = CB[b], j1 = CB[b + 1], N = [], Fs = [];
      for (let i = i0; i <= i1; i++) { const r = []; for (let j = j0; j <= j1; j++) r.push([0, 0, 0]); N.push(r); }
      for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) {
        const A = P[i][j], Bq = P[i][j + 1], C = P[i + 1][j + 1], D = P[i + 1][j], n = cross(sub(C, A), sub(D, Bq));
        if (len(n) < 1e-11) continue;
        for (const [ii, jj] of [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]]) { const m = N[ii - i0][jj - j0]; m[0] += n[0]; m[1] += n[1]; m[2] += n[2]; }
        const k = fc(i, j); if (k !== null && k !== undefined) Fs.push([i, j, k, n]);
      }
      for (const [i, j, k, f] of Fs) {
        const tv = Array.isArray(k) ? k[0] : vb, col = Array.isArray(k) ? k[1] : k;
        const q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].map(([ii, jj]) => { const m = N[ii - i0][jj - j0], l = len(m); return [P[ii][jj], l > 1e-11 ? mul(m, 1 / l) : nrm(f)]; });
        for (const sd of two ? [1, -1] : [1]) {
          const M = (t) => [[q[t][0][0] * sd, q[t][0][1], q[t][0][2]], [q[t][1][0] * sd, q[t][1][1], q[t][1][2]]];
          for (const t of sd > 0 ? [[0, 1, 2], [0, 2, 3]] : [[0, 2, 1], [0, 3, 2]]) { const v = t.map(M); if (len(cross(sub(v[1][0], v[0][0]), sub(v[2][0], v[0][0]))) < 1e-11) continue; for (const [p, n] of v) put(tv, p, n, col); }
        }
      }
    }
  }
  // 표면 위 가는 띠 (패널 틈 · 몰딩): pts = [{p, n}]
  function ribbon(vb, pts, w, col) { for (let i = 0; i < pts.length - 1; i++) { const A = pts[i], Bq = pts[i + 1], t = nrm(sub(Bq.p, A.p)), sa = mul(nrm(cross(t, A.n)), w / 2), sb = mul(nrm(cross(t, Bq.n)), w / 2); quad3(vb, sub(A.p, sa), add(A.p, sa), add(Bq.p, sb), sub(Bq.p, sb), col, A.n); } }
  // 축 x 회전체 (바퀴 · 배기구): prof [[반지름, x], …] → 지오메트리
  const latheX = (prof, seg) => { const g = new THREE.LatheGeometry(prof.map(([r, x]) => new THREE.Vector2(r, x)), seg); g.rotateZ(-Math.PI / 2); return g; };
  // 축 z 원통 (배기구 · 렌즈 통)
  const cylZ = (r0, r1, h, seg, open) => { const g = new THREE.CylinderGeometry(r1, r0, h, seg, 1, !!open); g.rotateX(Math.PI / 2); return g; };

  // ============================================================
  // 차체: 단면 열 (+x 반 단면, 21점)
  //  0~4 바닥 · 로커 (아치 안 = 우물: 4 = 아치 테) · 4~12 옆 (7 = 캐릭터 라인 · 12 = 어깨) · 12~20 윗면 (보닛 · 엔진 덮개 — 17~18 = 줄무늬 자리 / 욕조: 13 문 윗턱 · 14 유리 밑 · 15~17 도어 트림 · 18~20 바닥)
  //  S: z0 · z1 · 길이 방향 키 hw(최대 반폭) y0(바닥) yr(로커 높이) ri(로커 들임) yk(캐릭터 라인) yS(어깨) si(어깨 들임) yT(윗면 가운데) cr(펜더 마루) pl · pu(옆 곡률)
  //     wheels [{z, y, R, inx, lip, flare}] · tub {z0, z1, fl, wb} · scoop {z0(앞 시작), z1(뒤 구멍), y0, y1, d, e}
  //     notch {z, yN, xN, xB} (선택 · FULMINE R 뒤): z 보다 뒤 단면은 가운데 바닥을 yN 까지 깎음 → 꼬리 끝 아래가 안으로 들어간 판(벽 = z) · 바깥은 엉덩이로 남아 아래까지 감쌈
  //       엉덩이 안벽: 위 xN → 아래 xB (기울면 홈이 사다리꼴)
  //       (열 0 홈 천장 · 1 엉덩이 안벽 · 2 엉덩이 밑 · 3~4 로커) — 없으면 예전과 똑같음 (스트라이커 GT · 펄스 X9)
  // ============================================================
  const BD = { ri: 0.06, cr: 0, pl: 1.7, pu: 1.6 };
  function Body(S) {
    const F = {}; for (const k of ['hw', 'y0', 'yr', 'ri', 'yk', 'yS', 'si', 'yT', 'cr', 'pl', 'pu']) F[k] = mono(S[k] === undefined ? BD[k] : S[k]);
    const T = S.tub, SC = S.scoop; if (T) T.wbF = mono(T.wb);
    const NT = S.notch && { z: S.notch.z, yN: mono(S.notch.yN), xN: mono(S.notch.xN), xB: mono(S.notch.xB !== undefined ? S.notch.xB : S.notch.xN) };
    // 펜더 테: 아치 둘레가 살짝 부풀어 나옴 (테두리에서 가장 크고 바깥으로 줄어듦)
    const flare = (z, y) => { let k = 0; for (const W of S.wheels) { const d = Math.hypot(z - W.z, y - W.y); if (d > W.R - 0.003 && d < W.R + W.lip) k += W.flare * (1 - clamp((d - W.R) / W.lip, 0, 1)) ** 2 * sstep(W.y - 0.16, W.y - 0.02, y); } return k; };
    // 옆 흡입구 깊이 (z 방향): 앞 z0 에서 0 → 뒤 z1(구멍) 에서 d — 단면의 5 · 6 열(로커와 캐릭터 라인 사이)만 들어감 → 위 테 = 캐릭터 라인(접힌 선)
    const scoopD = (z, open) => { if (!SC || z > SC.z0 || z < SC.z1 || (z === SC.z1 && !open)) return 0; return SC.d * Math.pow((SC.z0 - z) / (SC.z0 - SC.z1), 0.75); };
    const sx = (z, y) => {
      const hw = F.hw(z), yk = F.yk(z), yr = F.yr(z), yS = F.yS(z), xr = hw - F.ri(z), xs = hw - F.si(z);
      const x = y < yk ? hw - (hw - xr) * Math.pow(clamp((yk - y) / (yk - yr), 0, 1), F.pl(z)) : hw - (hw - xs) * Math.pow(clamp((y - yk) / (yS - yk), 0, 1), F.pu(z));
      return x + flare(z, y);
    };
    const archAt = (z, yr) => { for (const W of S.wheels) { const d = z - W.z; if (Math.abs(d) < W.R) { const ya = W.y + Math.sqrt(W.R * W.R - d * d); if (ya > yr + 0.002) return { ya, inx: W.inx }; } } return null; };
    // 윗면 높이: 어깨 → 가운데 (펜더 마루 cr · 보닛 골짜기 = yT 가 어깨보다 낮음)
    const topH = (z, x, xs, yS, yT) => { const t = clamp(1 - Math.abs(x) / xs, 0, 1), e = t * t * (3 - 2 * t); return yS + (yT - yS) * e + F.cr(z) * Math.sin(Math.PI * Math.min(1, t / 0.4)) + (S.dome ? S.dome(z, Math.abs(x)) : 0); };
    function sec(z, o = {}) {
      const y0 = F.y0(z), yr = F.yr(z), yS = F.yS(z), yT = F.yT(z), xs = sx(z, yS), P = [], A = o.clean || o.noArch ? null : archAt(z, yr), sd = o.clean ? 0 : scoopD(z, o.open);
      if (A) P.push([0, y0], [A.inx, y0], [A.inx, A.ya], [A.inx, A.ya], [sx(z, A.ya) + 0.004, A.ya]);
      else if (NT && (o.nt !== undefined ? o.nt : z < NT.z)) { const xb = sx(z, yr), yn = NT.yN(z); P.push([0, yn], [Math.min(NT.xN(z), xb - 0.03), yn], [Math.min(NT.xB(z), xb - 0.03) + 0.004, y0], [xb, yr], [xb, yr]); }
      else { const xb = sx(z, yr); P.push([0, y0], [xb - 0.07, y0], [xb - 0.012, y0 + (yr - y0) * 0.45], [xb, yr], [xb, yr]); }
      const yL = A ? A.ya : yr, yS2 = yS - 0.022, yk2 = clamp(F.yk(z), yL + 0.03, yS2 - 0.04);
      [[lerp(yL, yk2, 0.3), 0.6], [lerp(yL, yk2, 0.82), 1], [yk2, 0], [lerp(yk2, yS2, 0.3), 0], [lerp(yk2, yS2, 0.6), 0], [lerp(yk2, yS2, 0.85), 0], [yS2, 0]].forEach(([y, k]) => P.push([sx(z, y) - sd * k, y]));
      P.push([xs, yS]);
      if (o.tub && T) { const fl = T.fl, wb = Math.min(T.wbF(z), xs - 0.035); P.push([xs - 0.018, yS + 0.003], [wb, yS + 0.004], [wb - 0.035, yS - 0.012], [wb - 0.055, yS - 0.12], [wb - 0.07, fl + 0.22], [wb - 0.085, fl], [0.25, fl], [0, fl]); }
      else { const sc = clamp(xs / 0.8, 0.35, 1), X = [xs - 0.02, xs - 0.06, 0, 0, 0.3 * sc, 0.17 * sc, 0.06 * sc, 0]; X[2] = lerp(X[1], X[4], 1 / 3); X[3] = lerp(X[1], X[4], 2 / 3); for (const x of X) P.push([x, topH(z, x, xs, yS, yT)]); }
      return P;
    }
    // 행 목록: 끝 · 아치 테 근처는 촘촘히 + 꼭 있어야 할 z (욕조 앞뒤 벽 · 흡입구 벽은 같은 z 두 줄)
    function rowList(step) {
      const sp = [S.z0, S.z1, ...(T ? [T.z0, T.z1] : []), ...(SC ? [SC.z1, SC.z0] : []), ...(NT ? [NT.z] : []), ...(S.zx || [])], L = [...sp];
      for (let z = S.z0; z < S.z1;) {
        const near = Math.min(z - S.z0, S.z1 - z), ar = Math.min(...S.wheels.map((W) => Math.abs(Math.abs(z - W.z) - W.R * 0.9)));
        z += step * (near < 0.1 ? 0.3 : near < 0.25 ? 0.55 : 1) * (ar < 0.12 ? 0.5 : Math.abs(z - S.wheels[0].z) < 0.5 || Math.abs(z - S.wheels[1].z) < 0.5 ? 0.75 : 1); if (z < S.z1 - 0.004) L.push(z);
      }
      L.sort((a, b) => a - b); const U = [];
      for (const z of L) { if (U.length && z - U[U.length - 1] < 0.006) { if (sp.includes(z)) U[U.length - 1] = z; continue; } U.push(z); }
      const R = [];
      for (const z of U) {
        const inT = !!T && z > T.z0 && z < T.z1;
        if (T && (z === T.z0 || z === T.z1)) { R.push({ z, tub: z === T.z1, cut: 1 }, { z, tub: z === T.z0, cut: 1 }); continue; }
        if (SC && z === SC.z1) { R.push({ z, tub: inT, open: false, cut: 1 }, { z, tub: inT, open: true, cut: 1 }); continue; }
        if (NT && z === NT.z) { R.push({ z, tub: inT, nt: true, cut: 1 }, { z, tub: inT, nt: false, cut: 1 }); continue; }   // 뒤 홈 벽 (같은 z 두 줄)
        R.push({ z, tub: inT });
      }
      return R;
    }
    // 로프트: fc(행 위 r0, 행 아래 r1, 열 j(전체 열 번호), 면 가운데 점) → surf 의 면 색 · cols: 쓸 열 (간략 모델은 일부)
    function loft(vb, step, fc, cols, capC) {
      const R = rowList(step), J = cols || [...Array(21).keys()], P = R.map((r) => { const s = sec(r.z, r); return J.map((j) => [s[j][0], s[j][1], r.z]); });
      const rs = []; R.forEach((r, i) => { if (r.cut) rs.push(i); });
      const cs = [4, 7, 15, ...(NT ? [1, 2] : [])].map((j) => J.indexOf(j)).filter((j) => j > 0);
      surf(vb, P, (i, j) => { const a = P[i][j], b = P[i + 1][j + 1]; return fc(R[i], R[i + 1], J[j], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], J[j + 1]); }, cs, rs);
      // 앞뒤 끝 마개 (부채꼴)
      for (const [row, dz] of [[P[0], -1], [P[P.length - 1], 1]]) {
        const ring = [...row, ...row.slice(1, -1).reverse().map(([x, y, z]) => [-x, y, z])], c = ring.reduce((s, p) => add(s, p), [0, 0, 0]).map((v) => v / ring.length);
        // 뒤 홈 단면은 오목(U) → 부채꼴 대신 귀 자르기 삼각분할
        if (NT && dz < 0) { const U = ring.filter((p, k) => { const q = ring[(k + 1) % ring.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; }); for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(U.map(([x, y]) => new THREE.Vector2(x, y)), [])) tri3(vb, U[a], U[b], U[d], capC(dz), [0, 0, dz]); continue; }
        for (let k = 0; k < ring.length; k++) tri3(vb, c, ring[k], ring[(k + 1) % ring.length], capC(dz), [0, 0, dz]);
      }
      return { R, P };
    }
    // ---------- 표면 질의 (아치 · 욕조 없는 깨끗한 단면) ----------
    const QM = new Map();
    const secQ = (z) => { const k = Math.round(z * 2000); let s = QM.get(k); if (!s) { s = sec(k / 2000, { clean: true }); QM.set(k, s); } return s; };
    const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    const B = { S, F, sec, loft, rowList, sx, topH, z0: S.z0, z1: S.z1 };
    B.inside = (x, y, z) => { if (z <= S.z0 || z >= S.z1) return false; const s = secQ(z); return inPoly([...s, [0, s[0][1]]], Math.abs(x), y); };
    B.sideX = (z, y) => sx(z, y);
    B.scoopD = (z) => scoopD(z, true);
    // 실제 메시 옆면 x (흡입구로 파인 곳 포함 · 아치 무시): 단면 옆 열의 꺾은선을 높이 y 에서 보간
    B.meshX = (z, y) => { const s = sec(z, { open: true, noArch: true }); for (let j = 4; j < 12; j++) { const a = s[j], b = s[j + 1]; if (y >= a[1] && y <= b[1]) return lerp(a[0], b[0], (y - a[1]) / ((b[1] - a[1]) || 1)); } return sx(z, y); };
    B.meshP = (sd, z, y, off = 0) => { const e = 0.006, x = B.meshX(z, y), gy = (B.meshX(z, y + e) - B.meshX(z, y - e)) / (2 * e), gz = (B.meshX(z + e, y) - B.meshX(z - e, y)) / (2 * e), n = nrm([1, -gy, -gz]); return { p: [sd * (x + n[0] * off), y + n[1] * off, z + n[2] * off], n: [sd * n[0], n[1], n[2]] }; };
    B.topY = (z, x) => { const yS = F.yS(z), xs = sx(z, yS); return Math.abs(x) <= xs ? topH(z, x, xs, yS, F.yT(z)) : yS; };
    B.beltY = (z, x) => (T && z > T.z0 && z < T.z1 ? F.yS(z) + 0.004 : B.topY(z, x));
    // 표면 점 + 바깥 법선 (sd: +1 왼쪽 · −1 오른쪽)
    B.sideP = (sd, z, y, off = 0) => { const e = 0.006, x = sx(z, y), gy = (sx(z, y + e) - sx(z, y - e)) / (2 * e), gz = (sx(z + e, y) - sx(z - e, y)) / (2 * e), n = nrm([1, -gy, -gz]); return { p: [sd * (x + n[0] * off), y + n[1] * off, z + n[2] * off], n: [sd * n[0], n[1], n[2]] }; };
    B.topP = (z, x, off = 0) => { const e = 0.006, y = B.topY(z, x), gx = (B.topY(z, x + e) - B.topY(z, x - e)) / (2 * e), gz = (B.topY(z + e, x) - B.topY(z - e, x)) / (2 * e), n = nrm([-gx, 1, -gz]); return { p: [x + n[0] * off, y + n[1] * off, z + n[2] * off], n }; };
    // 앞 · 뒤 끝 표면 z (높이 y, 옆 x) — 범퍼 장식 자리
    B.endZ = (end, x, y) => { let a = end > 0 ? S.z1 : S.z0, b = a; const st = -end * 0.01; for (let k = 0; k < 80; k++) { b = a + st; if (B.inside(x, y, b)) break; a = b; } for (let k = 0; k < 12; k++) { const m = (a + b) / 2; if (B.inside(x, y, m)) b = m; else a = m; } return (a + b) / 2; };
    return B;
  }

  // ============================================================
  // 그린하우스: C = { z0(뒤 끝), z1(앞유리 밑), wb(밑변 반폭 키), R(지붕 가운데 높이 키), xe(지붕선 반폭 키), ce(지붕 둥긂), bulge(옆 유리 볼록),
  //   keys: [{zb(창틀 높이의 z), ze(지붕선의 z), n(앞 칸에서 이 행까지 나눌 수)}…] (뒤 → 앞) · zone(칸 번호, 열) → [VB, 색] }
  //  열: 0 창틀 · 1 유리 밑 · 2~4 옆 유리 · 5 창 위 틀 · 6 지붕선 · 7 지붕 레일 안쪽 · 8 · 9~10 줄무늬 · 11 가운데
  // ============================================================
  function Cabin(B, C) {
    const wb = mono(C.wb), R = mono(C.R), xe = mono(C.xe);
    const base = (z) => B.beltY(z, wb(z)) - 0.002;
    const geo = (z) => { const b = base(z), r = Math.max(b, R(z)), E = b + (r - b) * (1 - C.ce), x0 = wb(z), x1 = Math.min(xe(z), x0); return { b, r, E, x0, x1 }; };
    const side = (z, s) => { const g = geo(z); return [lerp(g.x0, g.x1, s) + C.bulge * Math.sin(Math.PI * s) * Math.min(1, (g.r - g.b) / 0.3), lerp(g.b, g.E, s)]; };
    const roof = (z, r) => { const g = geo(z); return [g.x1 * (1 - r), g.E + (g.r - g.E) * Math.sin(r * Math.PI / 2)]; };
    function rows(k = 1) {
      const out = [];
      C.keys.forEach((q, i) => { if (!i) { out.push({ zb: q.zb, ze: q.ze, seg: 0 }); return; } const p = C.keys[i - 1], n = Math.max(1, Math.round(q.n * k)); for (let m = 1; m <= n; m++) out.push({ zb: lerp(p.zb, q.zb, m / n), ze: lerp(p.ze, q.ze, m / n), seg: i - 1 }); });
      return out;
    }
    // 행 하나의 점 (+x): 옆 7점 + 지붕 5점
    function rowPts(rw, lo) {
      const g = geo(rw.ze), h = Math.max(0.01, Math.hypot(g.x1 - g.x0, g.E - g.b)), tr = Math.min(0.3, 0.024 / h), fr = Math.min(0.25, 0.026 / h), x1 = Math.max(0.05, g.x1);
      const re = Math.min(0.4, 0.06 / x1), r9 = Math.max(re + 0.05, 1 - 0.17 / x1), r10 = Math.max(r9 + 0.02, 1 - 0.06 / x1);
      const S = lo ? [0, tr, 0.5, 1 - fr, 1] : [0, tr, 0.35, 0.62, 0.84, 1 - fr, 1], Rr = lo ? [re, r9, 1] : [re, lerp(re, r9, 0.5), r9, r10, 1];
      const P = S.map((s) => { const z = lerp(rw.zb, rw.ze, s), [x, y] = side(z, s); return [x, y, z]; });
      for (const r of Rr) { const [x, y] = roof(rw.ze, r); P.push([x, y, rw.ze]); }
      return P;
    }
    // 열 이름 (간략 모델 열 → 정밀 열 번호)
    const JH = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], JL = [0, 1, 3, 5, 6, 7, 9, 11];
    //  vb: 기본 VB (zone 이 색만 돌려준 면) · k: 행 수 배율 · lo: 간략 열 · zone(칸, 열, 점, 행) → 색 또는 [VB, 색]
    function build(vb, k, lo, zone) {
      const RW = rows(k), P = RW.map((r) => rowPts(r, lo)), J = lo ? JL : JH;
      surf(vb, P, (i, j) => zone(RW[i + 1].seg, J[j], P[i][j], RW[i + 1]), [J.indexOf(1), J.indexOf(5), J.indexOf(6)].filter((j) => j > 0), []);
      return { RW, P };
    }
    return { C, wb, R, xe, base, geo, side, roof, rows, rowPts, build };
  }

  // ============================================================
  // 바퀴: 타이어(둥근 어깨 · 볼록한 옆면 · 비드) + 휠 (오목한 바퀴살 · 깊은 림 · 브레이크 디스크 · 허브 · 휠 너트) — 휠은 왼쪽 · 오른쪽 겸용이라 양면
  // ============================================================
  function tyre(r, w, ri, seg = 24) {
    const h = w / 2, P = [[ri + 0.01, -h], [r * 0.9, -h * 1.03], [r * 0.98, -h * 0.88], [r, -h * 0.6], [r, h * 0.6], [r * 0.98, h * 0.88], [r * 0.9, h * 1.03], [ri + 0.01, h]];
    const vb = new VB(); vb.add(latheX(P, seg), null, 0x1a1a1b);
    return vb.build();
  }
  // 간략 바퀴: 타이어 원기둥 + 휠 색 원판 (휠 메시는 숨김)
  function tyreLo(r, w, ri, rimC) { const vb = new VB(), g = new THREE.CylinderGeometry(r, r, w, 12); g.rotateZ(Math.PI / 2); vb.add(g, null, 0x1a1a1b); for (const sd of [1, -1]) { const d = new THREE.CircleGeometry(ri, 10); d.rotateY(sd * Math.PI / 2); vb.add(d, mtx(sd * (w / 2 + 0.003), 0, 0), rimC); } return vb.build(); }
  //  o = { n 바퀴살 수, twin 쌍살 벌림(rad), c 휠 색, lip 테 색, disc 디스크 색, hub 허브 색, cap 가운데 캡 색, dish 오목 깊이, lock 센터락(너트 하나), blade 날 비틀림 }
  function rimGeo(r, w, ri, o) {
    const vb = new VB(), rh = r * 0.19, dish = o.dish || 0.045;
    for (const sd of [1, -1]) {
      const x0 = sd * w * 0.44;
      // 림 테(앞 테 + 모따기) · 안쪽 통(어두운 배럴)
      vb.add(latheX([[ri * 0.96, -0.02], [ri * 1.005, -0.012], [ri * 0.93, 0]], 18), mtx(x0, 0, 0, 0, sd > 0 ? 0 : Math.PI, 0), o.lip);
      vb.add(latheX([[ri * 0.95, w * 0.31], [ri * 0.95, -w * 0.31]], 14), mtx(sd * w * 0.13, 0, 0), 0x2a2b2e);   // 안쪽 통: 축 방향을 거꾸로 → 안쪽을 향한 면
      // 브레이크 디스크 (밝은 마찰면 · 가운데 어두운 모자)
      const disc = new THREE.RingGeometry(r * 0.3, r * 0.66, 18, 1); disc.rotateY(sd * Math.PI / 2); vb.add(disc, mtx(sd * 0.028, 0, 0), o.disc || 0x8f9397);
      const back = new THREE.CircleGeometry(r * 0.3, 10); back.rotateY(sd * Math.PI / 2); vb.add(back, mtx(sd * 0.034, 0, 0), 0x2a2b2e);
      // 바퀴살: 허브(안으로 들어감) → 테 (오목) · 쌍살이면 둘
      const xa = x0 - sd * dish, xb = x0 - sd * 0.006, t = 0.022;
      for (let i = 0; i < o.n; i++) for (const off of o.twin ? [-o.twin, o.twin] : [0]) {
        const a = i / o.n * TAU + off, u = [0, Math.cos(a), Math.sin(a)], p = [0, -Math.sin(a), Math.cos(a)], tw = o.blade || 0;
        const wa = (o.wa || 0.034) / 2, wb2 = (o.wb || 0.024) / 2, A = mul(u, rh * 0.92), Bq = mul(u, ri * 0.95);
        const pa = mul(p, wa), pb = add(mul(p, wb2), mul(u, 0)), sk = mul(p, tw * 0.02);
        const O = [add(add(A, pa), [xa, 0, 0]), add(add(Bq, add(pb, sk)), [xb, 0, 0]), add(sub(Bq, sub(pb, sk)), [xb, 0, 0]), add(sub(A, pa), [xa, 0, 0])];
        const I = O.map((q, k) => add(q, [-sd * t, 0, 0]).map((v, m) => (m === 0 ? v : v - (k === 1 || k === 2 ? sk[m] * 2 : 0))));
        hexa(vb, O, I, o.c);
      }
      // 허브 · 가운데 캡 · 너트
      const hub = new THREE.CylinderGeometry(rh, rh * 1.06, 0.026, 12, 1, true); hub.rotateZ(Math.PI / 2); vb.add(hub, mtx(xa - sd * 0.008, 0, 0), o.hub || o.c);
      const face = new THREE.CircleGeometry(rh, 12); face.rotateY(sd * Math.PI / 2); vb.add(face, mtx(xa + sd * 0.005, 0, 0), o.hub || o.c);
      const cap = new THREE.CylinderGeometry(rh * 0.42, rh * 0.48, 0.016, 8); cap.rotateZ(Math.PI / 2); vb.add(cap, mtx(xa + sd * 0.008, 0, 0), o.cap || 0x1a1b1d);
      if (o.lock) { const nut = new THREE.CylinderGeometry(rh * 0.6, rh * 0.66, 0.018, 6); nut.rotateZ(Math.PI / 2); vb.add(nut, mtx(xa + sd * 0.004, 0, 0), o.lock); }
      else for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + 0.3, g = new THREE.CircleGeometry(0.009, 6); g.rotateY(sd * Math.PI / 2); vb.add(g, mtx(xa + sd * 0.0065, Math.cos(a) * rh * 0.68, Math.sin(a) * rh * 0.68), 0xb9bdc2); }
    }
    return vb.build();
  }
  // 브레이크 캘리퍼 (차체에 고정 · 디스크 위쪽 — 조향해도 바퀴살과 부딪치지 않는 자리): 둥근 호 모양 몸통 + 로고 자리 띠
  function calipers(vb, wheels, w, r, col) {
    for (const [x, y, z] of wheels) {
      const s = Math.sign(x), ax = Math.abs(x), pts = [];
      for (let k = 0; k <= 8; k++) { const a = Math.PI / 2 + (k / 8 - 0.5) * 0.95; pts.push([Math.cos(a), Math.sin(a)]); }
      const sh = [...pts.map(([c, d]) => [c * r * 0.69, d * r * 0.69]), ...pts.slice().reverse().map(([c, d]) => [c * r * 0.5, d * r * 0.5])];
      const g = aurShape(sh, 0.055, 'zy', 0); vb.add(g, mtx(s > 0 ? ax - 0.002 : -ax - 0.053, y, z), col);
    }
  }

  // ============================================================
  // 실내: 버킷 시트 · 대시보드(계기판 후드 · 가운데 화면 · 송풍구) · 센터 콘솔 · 핸들 (기본 세단 자리 그대로: 핸들 [0.4, 0.98, 0.42] 기울기 −0.45 반지름 0.17)
  // ============================================================
  //  버킷 시트 하나 (가운데 x, 엉덩이 z): 등판 + 방석 = 옆모습 윤곽을 돌출(둥근 모서리) · 양옆 날개(볼스터) · 가운데 무늬 판
  function bucket(vb, x, z, c, ins, fl, o = {}) {
    const h = o.h || 1.18, wd = o.w || 0.46;
    const prof = [[z + 0.36, fl + 0.16], [z + 0.36, fl + 0.21], [z + 0.06, fl + 0.17], [z - 0.12, fl + 0.18], [z - 0.2, fl + 0.24], [z - 0.3, h - 0.08], [z - 0.32, h], [z - 0.4, h], [z - 0.4, h - 0.12], [z - 0.3, fl + 0.12], [z - 0.16, fl + 0.02], [z + 0.3, fl + 0.02]];
    vb.add(aurShape(prof, wd - 0.12, 'zy', 0.018), mtx(x - (wd - 0.12) / 2, 0, 0), c);
    for (const s of [1, -1]) {   // 볼스터: 등 · 허벅지 옆으로 솟은 날개
      const bp = [[z + 0.3, fl + 0.2], [z + 0.34, fl + 0.27], [z + 0.02, fl + 0.27], [z - 0.17, fl + 0.36], [z - 0.24, h - 0.24], [z - 0.3, h - 0.12], [z - 0.37, h - 0.14], [z - 0.33, fl + 0.18], [z - 0.12, fl + 0.06], [z + 0.24, fl + 0.06]];
      vb.add(aurShape(bp, 0.05, 'zy', 0.016), mtx(x + s * (wd / 2 - 0.045) - 0.025, 0, 0), c);
    }
    // 가운데 무늬 판 (보조 색) · 머리 받침 구멍 자리(어두운 띠)
    vb.add(aurShape([[z - 0.215, fl + 0.3], [z - 0.28, h - 0.2], [z - 0.295, h - 0.2], [z - 0.23, fl + 0.3]], wd - 0.24, 'zy', 0.004), mtx(x - (wd - 0.24) / 2, 0, 0), ins);
    vb.add(aurShape([[z + 0.3, fl + 0.214], [z + 0.06, fl + 0.178], [z + 0.06, fl + 0.186], [z + 0.3, fl + 0.222]], wd - 0.24, 'zy', 0.004), mtx(x - (wd - 0.24) / 2, 0, 0), ins);
  }
  // 대시보드 · 콘솔 · 핸들 · 뒷좌석 · 시트: c = { dash, trim, seat, ins, accent, fl(바닥), dw(대시 반폭), zr(뒷좌석 z), screen(화면 VB · 색) }
  function cockpit(m, c) {
    const fl = c.fl, dw = c.dw;
    // 대시: 옆모습 윤곽 (앞유리 밑 → 뒤 끝 둥근 턱 → 아래로) 을 폭만큼
    m.add(aurShape([[1.0, 0.8], [0.62, 0.9], [0.52, 0.905], [0.46, 0.88], [0.44, 0.8], [0.5, 0.66], [0.62, 0.6], [1.0, 0.6]], dw * 2, 'zy', 0.02), mtx(-dw, 0, 0), c.dash);
    // 계기판 후드 (운전석 앞) + 가운데 화면 · 송풍구
    m.add(aurShape([[0.66, 0.9], [0.55, 0.985], [0.5, 0.985], [0.49, 0.93], [0.55, 0.9]], 0.32, 'zy', 0.012), mtx(0.24, 0, 0), c.dash);
    m.box(0.27, 0.89, 0.505, 0.53, 0.965, 0.515, 0x050608, 0.25, 0, 0);
    if (c.screen) c.screen[0].box(0.29, 0.9, 0.503, 0.51, 0.955, 0.507, c.screen[1], 0.25, 0, 0);
    m.box(-0.13, 0.74, 0.47, 0.13, 0.86, 0.49, 0x08090b, -0.35, 0, 0);                                   // 가운데 화면 (꺼진 유리)
    for (const x of [-0.56, -0.2, 0.2, 0.56]) m.box(x - 0.045, 0.79, 0.455, x + 0.045, 0.83, 0.47, 0x151619);   // 송풍구
    // 센터 콘솔 (대시 → 좌석 사이) + 변속 레버 · 손잡이 · 버튼
    m.add(aurShape([[0.6, 0.62], [0.44, 0.7], [0.1, 0.6], [-0.5, 0.52], [-0.55, fl + 0.02], [0.6, fl + 0.02]], 0.2, 'zy', 0.015), mtx(-0.1, 0, 0), c.trim);
    m.box(-0.06, 0.6, 0.12, 0.06, 0.615, 0.3, 0x0a0b0d, 0.2, 0, 0);
    tube(m, [0, 0.62, 0.05], [0, 0.7, 0.03], 0.012, 0x2a2b2e, 6); ball(m, 0, 0.72, 0.03, 0.025, 0.03, 0.03, c.accent, 8);
    // 핸들: 고리(손이 잡는 자리 그대로) · 세 갈래 살 · 허브 · 기둥
    const W = mtx(0.4, 0.98, 0.42, -0.45, 0, 0), L = (x, y, z, rx = 0, ry = 0, rz = 0) => W.clone().multiply(mtx(x, y, z, rx, ry, rz));
    m.add(new THREE.TorusGeometry(0.17, 0.021, 7, 26), W, 0x141516);
    m.add(new THREE.CylinderGeometry(0.055, 0.06, 0.05, 14).rotateX(Math.PI / 2), L(0, 0, 0.012), 0x1b1c1e);
    m.add(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 12).rotateX(Math.PI / 2), L(0, 0, -0.016), c.accent);
    for (const [a, l] of [[0, 0.115], [Math.PI, 0.115], [-Math.PI / 2, 0.115]]) m.add(new THREE.BoxGeometry(l, 0.03, 0.014), L(Math.cos(a) * 0.105, Math.sin(a) * 0.105, 0.006, 0, 0, a), 0x232427);
    m.add(new THREE.BoxGeometry(0.012, 0.022, 0.008), L(0, 0.168, -0.004), c.accent);   // 12시 표시
    tube(m, [0.4, 0.955, 0.47], [0.4, 0.86, 0.6], 0.03, 0x1b1c1e, 8);
    for (const s of [1, -1]) tube(m, [0.4 + s * 0.06, 0.985, 0.47], [0.4 + s * 0.11, 0.99, 0.47], 0.006, 0x8a8e93, 4);   // 패들 시프트
    // 앞좌석 둘 (버킷) · 뒷좌석 (작은 2인 — v42.1 zr: null 이면 없음 · 2인승 세단 05_models_veh_coupe.js)
    for (const s of [1, -1]) bucket(m, s * 0.4, -0.3, c.seat, c.ins, fl, { h: c.seatH || 1.2 });
    if (c.zr !== null) for (const s of [1, -1]) {
      const z = c.zr;
      m.add(aurShape([[z + 0.26, fl + 0.17], [z + 0.26, fl + 0.21], [z - 0.12, fl + 0.18], [z - 0.24, fl + 0.3], [z - 0.32, c.rearH], [z - 0.4, c.rearH], [z - 0.36, fl + 0.12], [z - 0.16, fl + 0.02], [z + 0.24, fl + 0.02]], 0.42, 'zy', 0.016), mtx(s * 0.4 - 0.21, 0, 0), c.seat);
    }
  }

  // ---------- 사이드미러: 받침(문 위) + 물방울 몸통 + 거울면(크롬) ----------
  //  문 윗턱에서 짧은 납작 팔 → 낮고 길쭉한 몸통(앞은 둥근 물방울) · 뒤를 보는 거울면
  function mirrorGT(paint, matte, chrome, B, s, z, col, arm = 0x111214) {
    const p = B.sideP(s, z, B.F.yS(z) - 0.02, 0.0).p;
    matte.add(new THREE.BoxGeometry(0.08, 0.012, 0.05), mtx(p[0] + s * 0.025, p[1] + 0.03, z - 0.01, 0, 0, s * 0.5), arm);
    const c = [p[0] + s * 0.085, p[1] + 0.06, z - 0.03];
    ball(paint, c[0], c[1], c[2], 0.062, 0.036, 0.045, col, 10);
    paint.add(new THREE.ConeGeometry(0.036, 0.05, 10).rotateX(Math.PI / 2), mtx(c[0], c[1], c[2] + 0.05, 0, 0, 0, 1.7, 1, 1), col);
    const g = new THREE.CircleGeometry(1, 12); g.rotateY(Math.PI); chrome.add(g, mtx(c[0], c[1], c[2] - 0.043, 0, 0, 0, 0.054, 0.03, 1), 0xd8dde2);
  }

  // ============================================================
  // 스트라이커 GT (스포츠카 · 미드십 2+2 쿠페)
  //  낮은 쐐기 노즈 · 바퀴 위로 솟은 앞 펜더와 그 사이 낮은 보닛 · 앞바퀴 위까지 나온 길게 누운 앞유리(캡 포워드) · 뒷좌석 머리 위까지 이어진 지붕
  //  터널백: 지붕 양옆이 꼬리까지 흘러내리는 버트레스(날개 기둥) + 그 사이 곧게 선 뒤유리와 낮은 엔진 덮개(루버) — 옆에서는 패스트백 실루엣, 뒷좌석 머리도 지붕 안
  //  뒤로 갈수록 솟는 캐릭터 라인이 문 뒤 깊은 옆 흡입구의 윗날이 됨 · 넓은 뒤 헌치 · 화살촉 헤드램프(어두운 하우징 · 프로젝터 둘 · LED 눈썹 · 투명 덮개)
  //  가는 LED 후미등 두 줄 + 가운데 빛 띠 · 검은 디퓨저 지느러미와 가운데 4구 배기 · 5 쌍살 단조 휠 · 큰 디스크와 캘리퍼 · 보닛 · 지붕 · 엔진 덮개를 잇는 레이싱 줄(보조 색)
  //  패널 틈(문 · 앞 트렁크 · 범퍼) · 문 손잡이 · 주유구 · 사이드미러 · 실내(버킷 시트 · 대시 · 콘솔 · 핸들)
  // ============================================================
  // deco(R, 짓던 것들): 크리스마스 스킨처럼 같은 모델에 장식만 더하는 스킨 (05_models_vskin_xmas.js) — 없으면 그대로
  function buildGT(sk, deco) {
    const P = sk.paint, AC = sk.accent !== undefined ? sk.accent : 0xffffff, BK = 0x0d0e10, DK = 0x070708, TR = 0x16171a, CB = 0x141517, EB = 0x101113;
    const gloss = new VB(), matte = new VB(), sglass = new VB(), lamp = new VB(), tail = new VB(), chrome = new VB();
    const lo = { gloss: new VB(), matte: new VB(), sglass: new VB(), lamp: new VB(), tail: new VB() };
    const WR = 0.37, WW = 0.3, WX = 0.84, ZF = 1.42, ZR = -1.36, wheels = [[WX, WR, ZF, 1], [-WX, WR, ZF, 1], [WX, WR, ZR, 0], [-WX, WR, ZR, 0]];
    const arch = (z) => ({ z, y: WR, R: WR + 0.052, inx: WX - WW / 2 - 0.04, lip: 0.13, flare: 0.014 });
    const CAL = sk.caliper || (P === 0xc4161c ? 0xf2c21b : AC === 0x111111 ? 0xc4161c : AC), STR = AC;
    const WB = [[-2.25, 0.62], [-1.9, 0.7], [-1.5, 0.77], [-1.0, 0.795], [-0.3, 0.8], [0.5, 0.795], [0.9, 0.77], [1.16, 0.72]];
    const B = Body({ z0: -2.3, z1: 2.4,
      hw: [[-2.3, 0.86], [-2.26, 0.93], [-2.16, 0.98], [-1.95, 1.01], [-1.45, 1.025], [-1.05, 1.0], [-0.75, 0.955], [-0.2, 0.932], [0.5, 0.934], [0.95, 0.956], [1.42, 0.985], [1.85, 0.975], [2.1, 0.94], [2.25, 0.86], [2.34, 0.74], [2.4, 0.56]],
      y0: [[-2.3, 0.37], [-2.2, 0.31], [-2.05, 0.255], [-1.8, 0.23], [1.9, 0.215], [2.25, 0.23], [2.36, 0.27], [2.4, 0.31]],
      yr: [[-2.3, 0.43], [-2.2, 0.37], [-2.0, 0.32], [-1.7, 0.305], [1.75, 0.3], [2.2, 0.31], [2.36, 0.33], [2.4, 0.35]],
      ri: [[-2.3, 0.03], [-2.1, 0.05], [-1.6, 0.07], [1.6, 0.07], [2.2, 0.05], [2.4, 0.03]],
      yk: [[-2.3, 0.66], [-1.6, 0.67], [-1.1, 0.7], [-0.75, 0.71], [-0.2, 0.62], [0.6, 0.56], [1.42, 0.555], [2.0, 0.52], [2.3, 0.44], [2.4, 0.41]],
      yS: [[-2.3, 0.97], [-2.2, 0.98], [-1.9, 1.0], [-1.55, 1.035], [-1.25, 1.025], [-0.95, 0.98], [-0.65, 0.925], [-0.3, 0.895], [0.4, 0.875], [1.0, 0.862], [1.42, 0.87], [1.8, 0.83], [2.05, 0.76], [2.22, 0.67], [2.33, 0.57], [2.4, 0.47]],
      si: [[-2.3, 0.07], [-2.0, 0.12], [-1.45, 0.16], [-0.9, 0.13], [-0.4, 0.095], [0.5, 0.09], [1.0, 0.1], [1.42, 0.12], [2.0, 0.13], [2.4, 0.1]],
      yT: [[-2.3, 0.985], [-2.24, 0.975], [-2.05, 0.95], [-1.6, 0.945], [-1.0, 0.86], [1.0, 0.83], [1.2, 0.8], [1.5, 0.765], [1.85, 0.72], [2.1, 0.65], [2.3, 0.54], [2.4, 0.46]],
      cr: [[-2.3, 0], [-1.8, 0.01], [-1.3, 0.014], [-0.9, 0], [1.1, 0], [1.45, 0.014], [2.0, 0.01], [2.4, 0]],
      wheels: [arch(ZF), arch(ZR)], tub: { z0: -1.66, z1: 1.12, fl: 0.27, wb: WB },
      scoop: { z0: -0.1, z1: -0.86, d: 0.13 } });
    const SC = B.S.scoop, F = B.F, inSk = (z) => z < 0.97 && z > -0.93;
    // 차체 색: 바닥 · 우물 = 검정 · 문 아래 스커트 = 카본 · 흡입구 안 = 깊을수록 어둡게 · 줄무늬 · 욕조(문 윗턱 = 도장, 도어 트림 · 바닥 = 실내색)
    const bodyCol = (r0, r1, j, m) => {
      if (j < 4) return DK;
      if (r0.z === r1.z) return r0.tub !== r1.tub ? TR : DK;                                         // 욕조 앞뒤 벽 · 흡입구 구멍
      if (j === 4 && inSk(m[2])) return CB;
      if (j <= 5 && (m[2] > 2.16 || m[2] < -2.16)) return BK;                                          // 앞 아랫입술 · 뒤 아래 = 검정 (스플리터 · 디퓨저와 이어짐)
      if ((j === 5 || j === 6) && m[2] < SC.z0 && m[2] > SC.z1) return mixHex(P, DK, clamp(B.scoopD(m[2]) / SC.d, 0, 1) ** 1.5 * (j === 6 ? 0.9 : 0.75));
      if (r0.tub && r1.tub && j >= 14) return j >= 18 ? 0x141416 : TR;
      if (j >= 13 && m[2] > -2.13 && m[2] < -1.66 && Math.abs(m[0]) < 0.58) return EB;                   // 유리 아래 엔진실
      if (j === 18 && !(r0.tub || r1.tub)) return STR;
      return P;
    };
    const pick = (V) => (r0, r1, j, m) => { const c = bodyCol(r0, r1, j, m); return c === P || c === STR || ((j === 5 || j === 6) && m[2] < SC.z0 && m[2] > SC.z1) ? c : [V, c]; };   // 흡입구 안(도장 섞은 색)도 도장 묶음 → 잔해 때 검게
    B.loft(gloss, 0.09, pick(matte), null, () => P);
    B.loft(lo.gloss, 0.2, pick(lo.matte), [0, 1, 4, 6, 7, 9, 11, 12, 13, 14, 15, 17, 18, 19, 20], () => P);
    // ---------- 그린하우스 ----------
    //  칸: 0 꼬리 덮개(도장 · 줄무늬 — 덕테일) · 1 패스트백 유리(아래로 엔진) · 2 C 필러(도장) · 3 쿼터+문 유리 · 4 B 필러 · 5 문 유리 · 6 앞유리 + 옆 유리 · 7 앞유리 + 미러 삼각(검정)
    //  지붕 높이: 3단 헬멧 쓴 머리 꼭대기(앞 · 뒷좌석 모두 y 1.405) 위로 1~2 cm 남기고, 뒤로는 꼬리까지 한 번에 흘러내리는 긴 패스트백 (옆에서 끊김 없는 호)
    const Cb = Cabin(B, { z0: -2.27, z1: 1.16, ce: 0.045, bulge: 0.016, wb: WB,
      R: [[-2.27, 1.005], [-2.12, 1.07], [-1.9, 1.165], [-1.7, 1.26], [-1.52, 1.35], [-1.4, 1.405], [-1.25, 1.428], [-1.0, 1.432], [-0.6, 1.433], [-0.3, 1.428], [-0.05, 1.414], [0.12, 1.394], [0.4, 1.285], [0.7, 1.12], [0.95, 0.98], [1.16, 0.85]],
      xe: [[-2.27, 0.56], [-1.62, 0.6], [-1.0, 0.625], [-0.4, 0.635], [0.12, 0.63], [0.6, 0.655], [1.16, 0.71]],
      keys: [{ zb: -2.27, ze: -2.27 }, { zb: -2.12, ze: -2.12, n: 2 }, { zb: -1.72, ze: -1.56, n: 6 }, { zb: -1.58, ze: -1.32, n: 2 }, { zb: -0.68, ze: -0.6, n: 8 }, { zb: -0.62, ze: -0.54, n: 1 }, { zb: 0.12, ze: 0.12, n: 7 }, { zb: 0.78, ze: 0.78, n: 6 }, { zb: 1.16, ze: 1.16, n: 4 }] });
    const GL = 0x7d909f, SAIL = 0x0c0d0f;   // 뒤 옆(세일 · 버트레스) = 검은 유광 — 옆에서 유리와 이어진 하나의 어두운 띠
    const cabZone = (V) => (seg, j) => {
      if (j < 6) { if (seg <= 2) return j === 0 ? P : SAIL; if (j === 0 || j === 5) return [V.matte, BK]; if (seg === 3 || seg === 5 || seg === 6) return [V.sglass, GL]; return [V.matte, BK]; }
      if (j === 6) return P;
      if (seg === 1 || seg >= 6) return [V.sglass, GL];
      return j === 9 ? STR : P;
    };
    const cab = Cb.build(gloss, 1, false, cabZone({ matte, sglass })), cabL = Cb.build(lo.gloss, 0.4, true, cabZone({ matte: lo.matte, sglass: lo.sglass }));
    // 패스트백 유리 아래 옆벽 (지붕 레일 안쪽 → 엔진실 바닥, 엔진실 색) · 꼬리 덮개 뒤 마개 (덮개 → 차체 윗면)
    for (const [c, g, m2, j7] of [[cab, gloss, matte, 7], [cabL, lo.gloss, lo.matte, 5]]) {
      const rows = c.RW.map((r, i) => [r, c.P[i]]).filter(([r], i) => r.seg === 1 || (c.RW[i + 1] && c.RW[i + 1].seg === 1));
      surf(m2, rows.map(([r, p]) => { const q = p[j7], yb = B.topY(r.ze, q[0] - 0.012); return [q, [q[0] - 0.012, Math.min(q[1], yb - 0.01), r.ze]]; }), () => EB, [], [], true);
      const t = c.P[0]; surf(g, t.map((q) => [q, [q[0], Math.min(q[1], B.topY(q[2], q[0]) - 0.004), q[2]]]), () => P, [], [], true);
    }
    // 유리 아래 엔진: 두 줄 캠 덮개(캘리퍼 색) · 가운데 카본 흡기 · 가로 버팀대
    { const CC = mixHex(CAL, 0x000000, 0.2);
      for (const s of [1, -1]) { gloss.box(s * 0.1, 0.93, -1.7, s * 0.3, 0.995, -1.95, CC, 0, 0, s * -0.32); matte.box(s * 0.08, 0.92, -1.7, s * 0.34, 0.95, -1.95, 0x2a2b2e, 0, 0, s * -0.32); }
      matte.box(-0.075, 0.94, -1.68, 0.075, 1.02, -1.96, 0x1a1b1e); matte.box(-0.05, 1.02, -1.72, 0.05, 1.035, -1.92, 0x26272a);
      tube(matte, [-0.5, 0.99, -1.95], [0.5, 0.99, -1.95], 0.014, 0x8a9096, 6);
      lo.matte.box(-0.34, 0.93, -1.68, 0.34, 1.0, -1.96, 0x1a1b1e); }
    // ---------- 표면 도구 · 투영면 ----------
    const TP = (X, Y) => [X, B.topY(Y, X), Y]; TP.ax = [0, 1, 0]; TP.ey = [0, 0, 1];
    const FR = aurProj(B, [0, 0, -1], [0, 1, 0], [0, 0, 2.4], 0.3, 0.9);
    const HL = aurProj(B, nrm([0, -0.55, -0.83]), [0, 0.83, -0.55], [0, 0.62, 2.28], 0.5, 1.3);
    const both = (fn) => { fn(1); fn(-1); };
    const sideLine = (s, z0, z1, y0, y1, n) => Array.from({ length: n + 1 }, (_, k) => B.meshP(s, lerp(z0, z1, k / n), lerp(y0, y1, k / n), 0.0015));
    // ---------- 패널 틈: 문 앞뒤 · 문 아래 · 앞 트렁크 뚜껑 · 앞뒤 범퍼 ----------
    both((s) => {
      ribbon(matte, sideLine(s, 0.97, 0.97, F.yr(0.97) + 0.02, F.yS(0.97) - 0.012, 8), 0.004, DK);
      ribbon(matte, sideLine(s, -0.62, -0.62, F.yr(-0.62) + 0.02, F.yS(-0.62) - 0.012, 10), 0.004, DK);
      ribbon(matte, Array.from({ length: 13 }, (_, k) => { const z = lerp(0.97, -0.62, k / 12); return B.meshP(s, z, F.yr(z) + 0.022, 0.0015); }), 0.004, DK);
      ribbon(matte, sideLine(s, 2.2, 2.06, F.yS(2.2) - 0.03, F.yr(2.06) + 0.012, 9), 0.004, DK);       // 앞 범퍼 이음
      ribbon(matte, sideLine(s, -2.08, -1.98, F.yS(-2.08) - 0.05, F.yr(-1.98) + 0.012, 7), 0.004, DK);  // 뒤 범퍼 이음
      ribbon(matte, Array.from({ length: 12 }, (_, k) => { const z = lerp(1.22, 2.2, k / 11), x = s * lerp(0.56, 0.4, (k / 11) ** 1.5); return B.topP(z, x, 0.0015); }), 0.004, DK);   // 앞 트렁크 뚜껑 옆
    });
    ribbon(matte, Array.from({ length: 11 }, (_, k) => { const x = lerp(-0.4, 0.4, k / 10); return B.topP(2.2 + 0.02 * (1 - (x / 0.4) ** 2), x, 0.0015); }), 0.004, DK);
    // ---------- 헤드램프: 펜더 앞 모서리를 따라 뒤로 뻗는 화살촉 — 어두운 하우징 · 프로젝터 둘 · LED 눈썹 · 투명 덮개 · 차체색 테 ----------
    const pl = (Q) => { const L = [0]; for (let i = 1; i < Q.length; i++) L.push(L[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); return (u) => { const t = u * L[L.length - 1]; let i = 1; while (i < L.length - 1 && L[i] < t) i++; const k = (t - L[i - 1]) / ((L[i] - L[i - 1]) || 1); return [lerp(Q[i - 1][0], Q[i][0], k), lerp(Q[i - 1][1], Q[i][1], k)]; }; };
    const HI = [[0.4, -0.075], [0.5, -0.035], [0.6, 0.05], [0.68, 0.15], [0.735, 0.245]], HO = [[0.63, -0.06], [0.72, -0.012], [0.79, 0.07], [0.83, 0.165], [0.845, 0.255]];
    const HIe = pl(HI), HOe = pl(HO), HU = (u, v) => { const a = HIe(u), b = HOe(u); return [lerp(a[0], b[0], v), lerp(a[1], b[1], v)]; };
    const lensU = (f, X, Y, r) => {
      const p = f(X, Y); if (!p) return; const n = aurN(f, X, Y), a = nrm([n[0] * 0.5, n[1] * 0.6, n[2] + 0.8]), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...a)), P0 = new THREE.Vector3(...p);
      const M = (dz) => new THREE.Matrix4().compose(P0.clone().add(new THREE.Vector3(0, 0, dz).applyQuaternion(q)), q, new THREE.Vector3(1, 1, 1));
      matte.add(cylZ(r * 1.15, r * 1.15, 0.022, 14, true), M(0.002), 0x0b0c0e);
      chrome.add(new THREE.RingGeometry(r * 0.8, r * 1.15, 16, 1), M(0.0135), 0xc4cad1);
      lamp.add(new THREE.CircleGeometry(r * 0.8, 16), M(0.011), 0);
    };
    both((s) => {
      const Hs = (u, v) => { const [X, Y] = HU(u, v); return [s * X, Y]; }, M = (Q) => Q.map(([X, Y]) => [s * X, Y]);
      aurPatch(gloss, HL, Hs, 16, 5, 0.002, 0x0b0d10);
      aurPatch(matte, HL, (u, v) => Hs(u * 0.9 + 0.05, 0.12 + v * 0.5), 8, 2, 0.004, 0x1d2024);                                     // 안쪽 반사판 띠
      lensU(HL, ...Hs(0.18, 0.4), 0.033); lensU(HL, ...Hs(0.42, 0.45), 0.029);
      aurStrip(lamp, HL, [Hs(0.02, 0.88), Hs(0.3, 0.86), Hs(0.62, 0.84), Hs(0.97, 0.8)], 0.012, 0.012, 0);                       // LED 눈썹
      aurStrip(lamp, HL, [Hs(0.04, 0.2), Hs(0.02, 0.6), Hs(0.02, 0.88)], 0.01, 0.012, 0);
      aurPatch(sglass, HL, Hs, 16, 4, 0.016, 0xe6eef4);                                                                              // 투명 덮개
      aurRim(gloss, HL, M([...HO, ...HI.slice().reverse()]), [[-0.002, 0.016], [0.004, 0.014], [0.01, 0.006], [0.014, -0.004]], P, undefined, 0.035);   // 차체색 테 (덮개 → 차체)
      aurPatch(lo.lamp, HL, Hs, 3, 1, 0.012, 0);
    });
    // ---------- 앞: 넓은 아래 흡입구(검은 그물 · 가로 날 · 세로 날) · 헤드램프 아래 옆 흡입구 · 카본 스플리터 · 앞 트렁크 배출구 ----------
    { const Y0 = 0.235, Y1 = 0.41, XW = 0.5, dep = 0.018, Q = [[-XW, Y1], [XW, Y1], [XW + 0.05, Y0 + 0.03], [XW, Y0], [-XW, Y0], [-XW - 0.05, Y0 + 0.03]];
      aurPatch(matte, FR, (u, v) => { const x = (u * 2 - 1) * (XW + 0.04 * Math.sin(Math.PI * v)); return [x, lerp(Y0, Y1, v)]; }, 12, 3, 0.002, 0x0a0a0b);
      aurRim(matte, FR, Q, [[-0.002, -0.004], [-0.002, dep], [0.006, dep + 0.004], [0.014, 0]], BK, undefined, 0.06);
      for (const y of [0.3, 0.36]) aurFin(matte, FR, [-XW + 0.01, y], [XW - 0.01, y], dep - 0.004, 0.006, 0x1a1b1e, 10);
      for (const x of [-0.36, -0.18, 0, 0.18, 0.36]) aurFin(matte, FR, [x, Y0 + 0.005], [x, Y1 - 0.005], dep - 0.008, 0.005, 0x1a1b1e, 4);
      both((s) => { const A = [[0.6, 0.43], [0.78, 0.47], [0.8, 0.3], [0.6, 0.275]].map(([x, y]) => [s * x, y]);
        aurPatch(matte, FR, (u, v) => [s * lerp(0.6, 0.79, u), lerp(lerp(0.275, 0.29, u), lerp(0.43, 0.465, u), v)], 6, 4, 0.002, 0x0a0a0b);
        aurRim(matte, FR, A, [[-0.002, -0.004], [-0.002, 0.016], [0.008, 0.018], [0.014, 0]], BK, undefined, 0.05);
        for (const u of [0.33, 0.66]) aurFin(matte, FR, [s * lerp(0.6, 0.79, u), lerp(0.275, 0.29, u) + 0.004], [s * lerp(0.6, 0.79, u), lerp(0.43, 0.465, u) - 0.004], 0.012, 0.005, 0x1a1b1e, 4); });
      const R = []; for (let i = 0; i <= 6; i++) { const z = 1.95 + (B.z1 - 1.95) * i / 6; R.push([B.sideX(z, 0.24) * 0.985 + 0.012, z]); }
      const xe = R[R.length - 1][0], Fr = []; for (let i = 1; i < 8; i++) { const x = xe - 2 * xe * i / 8; Fr.push([x, B.z1 + 0.035 - 0.025 * (x / xe) ** 2]); }
      matte.add(aurShape([...R, ...Fr, ...R.slice().reverse().map(([x, z]) => [-x, z])], 0.018, 'xz', 0), mtx(0, 0.2, 0), CB);
      lo.matte.add(new THREE.BoxGeometry(1.0, 0.15, 0.02), mtx(0, 0.33, B.endZ(1, 0, 0.33) + 0.005), 0x0a0a0b);
      // 앞 트렁크 뒤 배출구 두 개 (앞유리 앞)
      both((s) => { const V = [[s * 0.2, 1.62], [s * 0.4, 1.58], [s * 0.42, 1.38], [s * 0.22, 1.4]], [va, vb2, vd, vc] = V;
        aurPatch(matte, TP, (u, v) => [lerp(lerp(va[0], vb2[0], u), lerp(vc[0], vd[0], u), v), lerp(lerp(va[1], vb2[1], u), lerp(vc[1], vd[1], u), v)], 6, 5, 0.0015, 0x0b0b0c);
        aurRim(gloss, TP, V, [[-0.003, -0.004], [-0.003, 0.006], [0.004, 0.009], [0.012, 0.004], [0.018, -0.004]], P, undefined, 0.05);
        for (const v of [0.2, 0.4, 0.6, 0.8]) aurFin(matte, TP, [lerp(va[0], vc[0], v) + s * 0.004, lerp(va[1], vc[1], v)], [lerp(vb2[0], vd[0], v) - s * 0.004, lerp(vb2[1], vd[1], v)], 0.008, 0.006, 0x1b1c1f, 5); }); }
    // ---------- 옆: 흡입구 구멍 안 날 · 문 손잡이 · 사이드미러 · 주유구 · 사이드 스커트 몰딩 ----------
    both((s) => {
      const zo = SC.z1 + 0.003, yL = F.yr(zo), yK = F.yk(zo);
      for (const k of [0.3, 0.55, 0.8]) { const y = lerp(yL, yK, k), x0 = B.meshX(SC.z1 + 0.01, y), x1 = B.sideX(SC.z1 - 0.01, y); matte.box(s * (x0 - 0.01), y - 0.005, zo - 0.03, s * (x1 - 0.004), y + 0.005, zo + 0.012, 0x1c1d20, 0.25, 0, 0); }
      const hp = B.meshP(s, -0.5, F.yk(-0.5) + 0.05, 0.002), ry = s * Math.atan2(-hp.n[2], Math.abs(hp.n[0]));
      matte.add(new THREE.BoxGeometry(0.006, 0.03, 0.15), mtx(hp.p[0], hp.p[1], hp.p[2], 0, ry, 0), 0x0b0c0d);
      gloss.add(new THREE.BoxGeometry(0.01, 0.016, 0.13), mtx(hp.p[0] + s * 0.004, hp.p[1], hp.p[2], 0, ry, 0), P);
      mirrorGT(gloss, matte, chrome, B, s, 0.8, P);
      curve(matte, [0.92, 0.5, 0.0, -0.5, -0.88].map((z) => B.sideP(s, z, F.yr(z) - 0.012, 0.012).p), 0.011, CB);
    });
    { const zf = -1.62, yf = F.yS(zf) - 0.06, xf = B.sideX(zf, yf); matte.add(new THREE.RingGeometry(0.045, 0.051, 16, 1).rotateY(-Math.PI / 2), mtx(-xf - 0.003, yf, zf), DK); }
    // ---------- 뒤: 엔진 덮개 루버(줄무늬 양옆) · LED 후미등 두 줄 + 가운데 빛 띠 · 번호판 · 가운데 4구 배기 · 검은 디퓨저와 지느러미 ----------
    // 뒤 헌치 위 엔진 열 배출구 (루버 다섯 줄)
    both((s) => { const xa = s * 0.73, xb = s * 0.85, za = -1.78, zb = -2.14, V = [[xa, za], [xb, za], [xb, zb], [xa, zb]];
      aurPatch(matte, TP, (u, v) => [lerp(xa, xb, u), lerp(za, zb, v)], 2, 5, 0.0015, 0x0b0b0c);
      aurRim(gloss, TP, V, [[-0.003, -0.004], [-0.003, 0.006], [0.004, 0.009], [0.014, 0.003], [0.02, -0.004]], P, undefined, 0.05);
      for (let k = 0; k < 5; k++) { const z = lerp(za - 0.04, zb + 0.04, k / 4); aurFin(gloss, TP, [xa + s * 0.004, z], [xb - s * 0.004, z], 0.008, 0.014, P, 3); } });
    const zt = B.z0;
    both((s) => {
      for (const [y, h] of [[0.885, 0.012], [0.845, 0.01]]) { tail.box(s * 0.4, y - h / 2, zt - 0.016, s * 0.77, y + h / 2, zt - 0.008, 0); lo.tail.box(s * 0.4, y - h / 2, zt - 0.016, s * 0.77, y + h / 2, zt - 0.008, 0); }
      gloss.box(s * 0.38, 0.825, zt - 0.012, s * 0.785, 0.905, zt - 0.002, 0x0d0e11);
      chrome.box(s * 0.46, 0.79, zt - 0.008, s * 0.56, 0.81, zt - 0.002, 0xdfe3e7);                                  // 후진등
    });
    tail.box(-0.36, 0.864, zt - 0.012, 0.36, 0.87, zt - 0.006, 0);
    gloss.box(-0.36, 0.855, zt - 0.009, 0.36, 0.88, zt - 0.003, 0x0d0e11);
    matte.box(-0.27, 0.57, zt - 0.006, 0.27, 0.685, zt, 0x101113); gloss.box(-0.255, 0.58, zt - 0.009, 0.255, 0.675, zt - 0.005, 0xe2dfd2);
    { const bez = []; for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, cx = Math.cos(a), cy = Math.sin(a); bez.push([Math.sign(cx) * Math.pow(Math.abs(cx), 0.3) * 0.34, 0.455 + Math.sign(cy) * Math.pow(Math.abs(cy), 0.3) * 0.065]); }
      matte.add(aurShape(bez, 0.03, 'xy', 0), mtx(0, 0, zt - 0.035), 0x0b0b0c);
      for (const x of [-0.235, -0.085, 0.085, 0.235]) {
        chrome.add(cylZ(0.046, 0.046, 0.05, 12, true), mtx(x, 0.455, zt - 0.02), 0xc8ccd1);
        chrome.add(new THREE.RingGeometry(0.037, 0.046, 12, 1).rotateY(Math.PI), mtx(x, 0.455, zt - 0.045), 0xc8ccd1);
        matte.add(new THREE.CircleGeometry(0.038, 10).rotateY(Math.PI), mtx(x, 0.455, zt - 0.03), 0x050505);
      } }
    matte.box(-0.8, F.y0(zt) - 0.005, zt - 0.012, 0.8, 0.52, zt - 0.004, 0x0d0e10);
    for (const x of [-0.6, -0.42, 0.42, 0.6]) { const top = []; for (let i = 0; i <= 4; i++) { const z = lerp(-1.75, zt - 0.01, i / 4); top.push([z, F.y0(z) - 0.002]); } matte.add(aurShape([...top, [zt - 0.01, 0.235], [-1.75, 0.225]], 0.012, 'zy', 0), mtx(x - 0.006, 0, 0), CB); }
    lo.matte.box(-0.8, 0.37, zt - 0.012, 0.8, 0.52, zt - 0.004, 0x0d0e10);
    // ---------- 실내 ----------
    cockpit(matte, { dash: 0x18191c, trim: 0x1d1e22, seat: 0x121316, ins: mixHex(P, 0x111111, 0.4), accent: AC === 0x111111 ? P : AC, fl: 0.27, dw: 0.68, zr: -1.22, rearH: 1.04, seatH: 1.18 });
    // ---------- 바퀴 ----------
    const ri = WR * 0.73, RIMC = { 0x1d5a33: 0xc4c8cc }[P] || 0x1c1d20;
    const wheel = tyre(WR, WW, ri), rim = rimGeo(WR, WW, ri, { n: 5, twin: 0.085, c: RIMC, lip: mixHex(RIMC, 0xffffff, 0.25), hub: RIMC, cap: 0x101112, dish: 0.05, wa: 0.036, wb: 0.026 });
    wheel.userData.lo = tyreLo(WR, WW, ri, RIMC); rim.userData.lo = 0;
    calipers(gloss, wheels, WW, WR, CAL);
    gloss.lo = lo.gloss; matte.lo = lo.matte; sglass.lo = lo.sglass; lamp.lo = lo.lamp; tail.lo = lo.tail; chrome.lo = false;
    const R = { gloss, matte, sglass, lamp, tail, chrome, wheel, rim, rimMat: 'metal', wheels, wr: WR };
    if (deco) deco(R, { B, Cb, F, TP, FR, lo, P, AC, CAL, WR, WW, ri });
    return R;
  }
  // ============================================================
  // 펄스 X9 (하이퍼카 · 유리 캐노피)
  //  아주 낮은 노즈와 바퀴 위로 솟은 앞 펜더 포드 · 그 사이 깊은 보닛 골짜기와 S 덕트 · 펜더 위 루버 · 앞바퀴 바로 뒤까지 나온 전투기 같은 유리 캐노피(카본 고리 둘 · 가운데 카본 등뼈)
  //  카본 스플리터 · 문 아래에서 뒤로 솟아 옆 흡입구를 가로지르는 카본 사이드 블레이드 · 캐노피 뒤 도장 페어링과 카본 등지느러미 · 스완넥 지지대에 매달린 2단 큰 날개
  //  LED 칼날 헤드램프 · 꼬리 전체를 가로지르는 LED 띠 · 검은 그물 꼬리 · 깊은 카본 디퓨저 · 가운데 육각 쌍 배기
  //  은은한 빛 띠(glow 색): 블레이드 윗날 · 스플리터 앞날 · 디퓨저 윗날 (+ 실내 계기판 화면)
  //  10 날 에어로 휠 · 센터락(빛 색) · 빛 색 캘리퍼
  // ============================================================
  function buildHyper(sk, deco) {
    const P = sk.paint, GW = sk.glow !== undefined ? sk.glow : 0x46c8ff, CBN = sk.carbon !== undefined ? sk.carbon : 0x16181a, BK = 0x0d0e10, DK = 0x070708, TR = 0x16171a;
    const gloss = new VB(), matte = new VB(), sglass = new VB(), lamp = new VB(), tail = new VB(), glow = new VB();
    const lo = { gloss: new VB(), matte: new VB(), sglass: new VB(), lamp: new VB(), tail: new VB(), glow: new VB() };
    const WR = 0.38, WW = 0.32, WX = 0.85, ZF = 1.45, ZR = -1.38, wheels = [[WX, WR, ZF, 1], [-WX, WR, ZF, 1], [WX, WR, ZR, 0], [-WX, WR, ZR, 0]];
    const arch = (z) => ({ z, y: WR, R: WR + 0.05, inx: WX - WW / 2 - 0.04, lip: 0.14, flare: 0.02 });
    const WB = [[-2.05, 0.5], [-1.8, 0.66], [-1.5, 0.73], [-1.0, 0.755], [-0.3, 0.76], [0.5, 0.75], [0.9, 0.73], [1.22, 0.66]];
    const B = Body({ z0: -2.32, z1: 2.44,
      hw: [[-2.32, 0.88], [-2.28, 0.96], [-2.15, 1.01], [-1.85, 1.04], [-1.4, 1.05], [-1.0, 1.0], [-0.7, 0.94], [-0.2, 0.9], [0.5, 0.9], [0.9, 0.95], [1.2, 1.0], [1.45, 1.02], [1.8, 1.0], [2.1, 0.95], [2.3, 0.85], [2.4, 0.7], [2.44, 0.52]],
      y0: [[-2.32, 0.4], [-2.2, 0.32], [-2.0, 0.24], [-1.8, 0.21], [1.9, 0.2], [2.25, 0.21], [2.38, 0.24], [2.44, 0.27]],
      yr: [[-2.32, 0.46], [-2.2, 0.38], [-2.0, 0.31], [-1.7, 0.29], [1.75, 0.28], [2.2, 0.29], [2.38, 0.3], [2.44, 0.31]],
      ri: [[-2.32, 0.03], [-2.1, 0.05], [-1.6, 0.07], [1.6, 0.07], [2.2, 0.05], [2.44, 0.03]],
      yk: [[-2.32, 0.7], [-1.6, 0.74], [-1.0, 0.72], [-0.6, 0.68], [0.0, 0.56], [0.6, 0.5], [1.45, 0.52], [2.0, 0.48], [2.3, 0.4], [2.44, 0.36]],
      yS: [[-2.32, 0.96], [-2.2, 0.98], [-1.9, 1.0], [-1.45, 1.0], [-1.05, 0.96], [-0.7, 0.9], [-0.3, 0.86], [0.4, 0.84], [1.0, 0.84], [1.45, 0.86], [1.8, 0.8], [2.1, 0.7], [2.3, 0.56], [2.44, 0.42]],
      si: [[-2.32, 0.07], [-2.0, 0.12], [-1.45, 0.17], [-0.9, 0.14], [-0.4, 0.1], [0.5, 0.1], [1.0, 0.12], [1.45, 0.14], [2.0, 0.15], [2.44, 0.1]],
      yT: [[-2.32, 0.97], [-2.2, 0.975], [-1.6, 0.95], [-1.0, 0.86], [1.0, 0.8], [1.25, 0.74], [1.5, 0.7], [1.85, 0.66], [2.1, 0.6], [2.3, 0.5], [2.44, 0.43]],
      cr: [[-2.32, 0], [-1.8, 0.012], [-1.3, 0.018], [-0.9, 0], [1.05, 0], [1.45, 0.03], [2.0, 0.02], [2.44, 0]],
      wheels: [arch(ZF), arch(ZR)], tub: { z0: -1.62, z1: 1.18, fl: 0.27, wb: WB },
      scoop: { z0: 0.05, z1: -0.9, d: 0.16 } });
    const SC = B.S.scoop, F = B.F;
    const bodyCol = (r0, r1, j, m) => {
      if (j < 4) return DK;
      if (r0.z === r1.z) return r0.tub !== r1.tub ? TR : DK;
      if (j === 4 && m[2] < 1.0 && m[2] > -0.95) return CBN;                                                       // 카본 스커트
      if ((j === 5 || j === 6) && m[2] < SC.z0 && m[2] > SC.z1) return mixHex(CBN, DK, clamp(B.scoopD(m[2]) / SC.d, 0, 1) * 0.8);   // 흡입구 안
      if (r0.tub && r1.tub && j >= 14) return j >= 18 ? 0x121315 : TR;
      return P;
    };
    const pick = (V) => (r0, r1, j, m) => { const c = bodyCol(r0, r1, j, m); return c === P ? c : c === CBN ? CBN : [V, c]; };
    B.loft(gloss, 0.09, pick(matte), null, () => P);
    B.loft(lo.gloss, 0.2, pick(lo.matte), [0, 1, 4, 6, 7, 9, 11, 12, 13, 14, 15, 17, 18, 19, 20], () => P);
    // ---------- 캐노피 ----------
    //  칸: 0 뒤 페어링(도장 · 가운데 카본) · 1 뒤 카본 고리 · 2 뒷좌석 유리 · 3 가운데 카본 고리 · 4 앞좌석 유리 · 5 · 6 앞유리 (A 필러 = 가는 카본 선)
    const Cb = Cabin(B, { z0: -2.05, z1: 1.22, ce: 0.06, bulge: 0.026, wb: WB,
      R: [[-2.05, 0.99], [-1.9, 1.1], [-1.72, 1.225], [-1.55, 1.34], [-1.4, 1.413], [-1.25, 1.437], [-1.0, 1.441], [-0.6, 1.442], [-0.3, 1.437], [0.0, 1.419], [0.15, 1.394], [0.45, 1.28], [0.75, 1.1], [1.0, 0.96], [1.22, 0.84]],
      xe: [[-2.05, 0.4], [-1.6, 0.55], [-1.0, 0.585], [-0.4, 0.59], [0.15, 0.58], [0.6, 0.6], [1.22, 0.62]],
      keys: [{ zb: -2.05, ze: -2.05 }, { zb: -1.62, ze: -1.5, n: 5 }, { zb: -1.56, ze: -1.42, n: 1 }, { zb: -0.66, ze: -0.58, n: 8 }, { zb: -0.62, ze: -0.54, n: 1 }, { zb: 0.15, ze: 0.15, n: 7 }, { zb: 0.75, ze: 0.75, n: 6 }, { zb: 1.22, ze: 1.22, n: 5 }] });
    const GLH = 0x414f5c;
    const cabZone = (V) => (seg, j) => {
      if (j === 0) return [V.matte, CBN];
      if (seg === 0) return j === 10 ? CBN : P;
      if (seg === 1 || seg === 3) return CBN;
      if (seg >= 5 && j === 5) return CBN;
      if (j === 10 && seg <= 4) return CBN;
      return [V.sglass, GLH];
    };
    const cab = Cb.build(gloss, 1, false, cabZone({ matte, sglass })), cabL = Cb.build(lo.gloss, 0.4, true, cabZone({ matte: lo.matte, sglass: lo.sglass }));
    for (const [c, g] of [[cab, gloss], [cabL, lo.gloss]]) { const t = c.P[0]; surf(g, t.map((q) => [q, [q[0], Math.min(q[1], B.topY(q[2], q[0]) - 0.004), q[2]]]), () => P, [], [], true); }
    // ---------- 도구 ----------
    const TP = (X, Y) => [X, B.topY(Y, X), Y]; TP.ax = [0, 1, 0]; TP.ey = [0, 0, 1];
    const FR = aurProj(B, [0, 0, -1], [0, 1, 0], [0, 0, 2.44], 0.3, 0.9);
    const both = (fn) => { fn(1); fn(-1); };
    const quadUV = (Q) => (u, v) => [lerp(lerp(Q[0][0], Q[1][0], u), lerp(Q[3][0], Q[2][0], u), v), lerp(lerp(Q[0][1], Q[1][1], u), lerp(Q[3][1], Q[2][1], u), v)];
    const vent = (f, Q, s, n, finC, rimV, rimC, dep = 0.01, dark = 0x0a0a0b) => {   // 사각 배출구: 어두운 바닥 + 테 + 가로 날 n 개
      const uv = quadUV(Q); aurPatch(matte, f, uv, 3, Math.max(2, n), 0.0015, dark);
      aurRim(rimV, f, Q, [[-0.003, -0.004], [-0.003, 0.006], [0.004, 0.009], [0.014, 0.003], [0.02, -0.004]], rimC, undefined, 0.05);
      for (let k = 1; k <= n; k++) { const v = k / (n + 1), a = uv(0.02, v), b = uv(0.98, v); aurFin(gloss, f, a, b, dep, 0.012, finC, 4); }
    };
    // ---------- 패널 틈 ----------
    both((s) => {
      const L = (z0, z1, y0, y1, n) => Array.from({ length: n + 1 }, (_, k) => B.meshP(s, lerp(z0, z1, k / n), lerp(y0, y1, k / n), 0.0015));
      ribbon(matte, L(1.0, 1.0, F.yr(1.0) + 0.02, F.yS(1.0) - 0.012, 8), 0.004, DK);
      ribbon(matte, L(-0.66, -0.66, F.yk(-0.66) + 0.01, F.yS(-0.66) - 0.012, 6), 0.004, DK);
      ribbon(matte, L(2.2, 2.08, F.yS(2.2) - 0.02, F.yr(2.08) + 0.012, 8), 0.004, DK);
      ribbon(matte, Array.from({ length: 12 }, (_, k) => { const z = lerp(1.25, 2.22, k / 11), x = s * lerp(0.6, 0.42, (k / 11) ** 1.4); return B.topP(z, x, 0.0015); }), 0.004, DK);
    });
    ribbon(matte, Array.from({ length: 11 }, (_, k) => { const x = lerp(-0.42, 0.42, k / 10); return B.topP(2.22 + 0.02 * (1 - (x / 0.42) ** 2), x, 0.0015); }), 0.004, DK);
    // ---------- 헤드램프: 펜더 포드 앞의 가는 LED 칼날 둘 + 프로젝터 점 셋 · 어두운 하우징 · 투명 덮개 · 차체색 테 ----------
    both((s) => {
      const H = [[0.5, 0.475], [0.88, 0.585], [0.885, 0.632], [0.52, 0.522]].map(([x, y]) => [s * x, y]), uv = quadUV(H);
      aurPatch(gloss, FR, uv, 10, 3, 0.002, 0x0b0d10);
      aurStrip(lamp, FR, [uv(0.04, 0.72), uv(0.97, 0.74)], 0.01, 0.007, 0);
      aurStrip(lamp, FR, [uv(0.3, 0.38), uv(0.95, 0.4)], 0.006, 0.007, 0);
      for (const u of [0.1, 0.17, 0.24]) aurPatch(lamp, FR, (a, b) => uv(u + a * 0.045, 0.22 + b * 0.32), 1, 1, 0.006, 0);
      aurPatch(sglass, FR, uv, 8, 2, 0.012, 0xdde6ee);
      aurRim(gloss, FR, H, [[-0.002, 0.012], [0.004, 0.011], [0.01, 0.005], [0.014, -0.004]], P, undefined, 0.035);
      lo.lamp.add(new THREE.BoxGeometry(0.36, 0.02, 0.04), mtx(s * 0.69, 0.56, 2.2, 0, 0, s * 0.27), 0);
    });
    // ---------- 앞: 큰 아래 흡입구 · 브레이크 덕트 · 카본 스플리터(앞날 빛 띠) · 보닛 S 덕트 · 펜더 루버 ----------
    { const Q = [[-0.45, 0.42], [0.45, 0.42], [0.52, 0.25], [-0.52, 0.25]].map(([x, y]) => [x, y]);
      aurPatch(matte, FR, quadUV([Q[3], Q[2], Q[1], Q[0]]), 10, 3, 0.002, 0x0a0a0b);
      aurRim(gloss, FR, Q, [[-0.002, -0.004], [-0.002, 0.016], [0.008, 0.018], [0.014, 0]], CBN, undefined, 0.06);
      for (const x of [-0.3, -0.15, 0, 0.15, 0.3]) aurFin(gloss, FR, [x, 0.255], [x * 1.05, 0.415], 0.012, 0.008, CBN, 4);
      both((s) => { const A = [[0.6, 0.29], [0.78, 0.3], [0.77, 0.45], [0.59, 0.43]].map(([x, y]) => [s * x, y]);
        aurPatch(matte, FR, quadUV(A), 4, 3, 0.002, 0x0a0a0b);
        aurRim(gloss, FR, A, [[-0.002, -0.004], [-0.002, 0.014], [0.008, 0.016], [0.014, 0]], CBN, undefined, 0.05);
        aurFin(gloss, FR, [s * 0.685, 0.3], [s * 0.68, 0.44], 0.01, 0.008, CBN, 4); });
      const R = []; for (let i = 0; i <= 6; i++) { const z = 1.92 + (B.z1 - 1.92) * i / 6; R.push([B.sideX(z, 0.22) * 0.99 + 0.02, z]); }
      const xe = R[R.length - 1][0], Fr = []; for (let i = 1; i < 8; i++) { const x = xe - 2 * xe * i / 8; Fr.push([x, B.z1 + 0.07 - 0.035 * (x / xe) ** 2]); }
      const out = [...R, ...Fr, ...R.slice().reverse().map(([x, z]) => [-x, z])];
      gloss.add(aurShape(out, 0.02, 'xz', 0), mtx(0, 0.18, 0), CBN);
      const edge = [R[R.length - 2], R[R.length - 1], ...Fr, [-xe, R[R.length - 1][1]], [-R[R.length - 2][0], R[R.length - 2][1]]];
      both((s) => ribbon(glow, edge.map(([x, z], i) => { const a = edge[Math.max(0, i - 1)], b = edge[Math.min(edge.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return { p: [x + dz / l * 0.002 * s, 0.19 + s * 0.0, z - dx / l * 0.002], n: [dz / l, 0, -dx / l] }; }).filter((q, i) => (s > 0 ? i <= edge.length / 2 : i >= edge.length / 2 - 1)), 0.008, GW));
      lo.matte.add(new THREE.BoxGeometry(1.04, 0.17, 0.02), mtx(0, 0.335, B.endZ(1, 0, 0.335) + 0.006), 0x0a0a0b);
      lo.gloss.box(-0.9, 0.18, 1.92, 0.9, 0.2, B.z1 + 0.06, CBN);
      lo.glow.box(-0.6, 0.186, B.z1 + 0.06, 0.6, 0.194, B.z1 + 0.064, GW);
      vent(TP, [[-0.24, 1.88], [0.24, 1.88], [0.27, 1.56], [-0.27, 1.56]], 1, 3, CBN, gloss, P, 0.01);
      both((s) => vent(TP, [[s * 0.74, 1.62], [s * 0.88, 1.62], [s * 0.88, 1.26], [s * 0.74, 1.26]], s, 5, CBN, gloss, P, 0.008)); }
    // ---------- 옆: 카본 사이드 블레이드(윗날 빛 띠) · 흡입구 날 · 사이드미러 ----------
    { const path = [[-0.88, 0.665], [-0.7, 0.6], [-0.45, 0.52], [-0.15, 0.45], [0.2, 0.4], [0.6, 0.37], [0.97, 0.36]], h = 0.05, off = 0.028;
      const rows = path.map(([z, y]) => { const t = clamp((0.97 - z) / 0.25, 0, 1), o = off * t; return [[B.meshX(z, y) - 0.01, y, z], [B.sideX(z, y) + o, y - 0.004, z], [B.sideX(z, y + h) + o, y + h, z], [B.meshX(z, y + h) - 0.01, y + h, z]]; });
      surf(gloss, rows, () => CBN, [1, 2, 3], [], true);
      for (const s of [1, -1]) { const q = rows[0].map(([x, y, z]) => [s * x, y, z]); quad3(gloss, q[0], q[1], q[2], q[3], CBN, [0, 0, -1]); }
      both((s) => ribbon(glow, rows.map((r) => ({ p: [s * (r[2][0] + 0.0012), r[2][1] - 0.007, r[2][2]], n: [s, 0, 0] })), 0.007, GW));
      both((s) => lo.glow.box(s * 0.92, 0.44, -0.6, s * 0.935, 0.448, 0.7, GW));
      both((s) => { for (const k of [0.4, 0.75]) { const y = lerp(F.yr(SC.z1), F.yk(SC.z1), k), x0 = B.meshX(SC.z1 + 0.01, y), x1 = B.sideX(SC.z1 - 0.01, y); matte.box(s * (x0 - 0.01), y - 0.006, SC.z1 - 0.03, s * (x1 - 0.004), y + 0.006, SC.z1 + 0.012, CBN, 0.3, 0, 0); } });
      both((s) => mirrorGT(gloss, matte, gloss, B, s, 0.86, P, CBN)); }
    // ---------- 뒤: 헌치 루버 · 꼬리 LED 띠 · 검은 그물 꼬리 · 육각 쌍 배기 · 카본 디퓨저(윗날 빛 띠) ----------
    both((s) => vent(TP, [[s * 0.74, -1.74], [s * 0.88, -1.74], [s * 0.88, -2.12], [s * 0.74, -2.12]], s, 5, CBN, gloss, P, 0.008));
    const zt = B.z0;
    tail.box(-0.82, 0.9, zt - 0.014, 0.82, 0.913, zt - 0.006, 0); lo.tail.box(-0.82, 0.9, zt - 0.014, 0.82, 0.913, zt - 0.006, 0);
    both((s) => { tail.box(s * 0.62, 0.84, zt - 0.014, s * 0.82, 0.852, zt - 0.006, 0); });
    gloss.box(-0.84, 0.83, zt - 0.01, 0.84, 0.93, zt - 0.002, BK);
    matte.box(-0.8, 0.56, zt - 0.008, 0.8, 0.83, zt, 0x0a0a0b);
    for (const y of [0.61, 0.67, 0.73, 0.79]) gloss.box(-0.78, y - 0.006, zt - 0.03, 0.78, y + 0.006, zt - 0.006, CBN);
    for (const x of [-0.09, 0.09]) { gloss.add(cylZ(0.055, 0.055, 0.07, 6, true), mtx(x, 0.69, zt - 0.02, 0, 0, Math.PI / 6), 0xb4b8be); gloss.add(new THREE.RingGeometry(0.044, 0.055, 6, 1).rotateY(Math.PI), mtx(x, 0.69, zt - 0.055, 0, 0, Math.PI / 6), 0xb4b8be); matte.add(new THREE.CircleGeometry(0.046, 6).rotateY(Math.PI), mtx(x, 0.69, zt - 0.04, 0, 0, Math.PI / 6), 0x050505); }
    gloss.box(-0.86, F.y0(zt) - 0.005, zt - 0.012, 0.86, 0.555, zt - 0.004, CBN);
    glow.box(-0.62, 0.549, zt - 0.016, 0.62, 0.556, zt - 0.012, GW); lo.glow.box(-0.62, 0.549, zt - 0.016, 0.62, 0.556, zt - 0.012, GW);
    for (const x of [-0.66, -0.44, -0.2, 0.2, 0.44, 0.66]) { const top = []; for (let i = 0; i <= 4; i++) { const z = lerp(-1.72, zt - 0.01, i / 4); top.push([z, F.y0(z) - 0.002]); } gloss.add(aurShape([...top, [zt - 0.01, 0.22], [-1.72, 0.21]], 0.012, 'zy', 0), mtx(x - 0.006, 0, 0), CBN); }
    lo.matte.box(-0.84, 0.4, zt - 0.012, 0.84, 0.83, zt - 0.004, 0x0a0a0b);
    // ---------- 등지느러미 · 스완넥 2단 날개 ----------
    { const top = [], bot = []; for (let i = 0; i <= 8; i++) { const z = lerp(-1.48, -2.22, i / 8); top.push([z, Cb.R(Math.max(z, -2.05)) + 0.13 * clamp((-1.48 - z) / 0.55, 0, 1)]); }
      for (let i = 8; i >= 0; i--) { const z = lerp(-1.48, -2.24, i / 8); bot.push([z, z > -2.04 ? Cb.R(z) - 0.03 : 0.95]); }
      gloss.add(aurShape([...top, ...bot], 0.01, 'zy', 0), mtx(-0.005, 0, 0), CBN); }
    const AF = aurAirfoil(0.38, 0.11, 0.06, 0.4, 10), AF2 = aurAirfoil(0.15, 0.1, 0.05, 0.4, 6);
    gloss.add(aurShape(AF, 1.76, 'zy', 0), mtx(-0.88, 1.29, -2.04, 0.1, 0, 0), CBN);
    gloss.add(aurShape(AF2, 1.76, 'zy', 0), mtx(-0.88, 1.335, -2.25, 0.42, 0, 0), CBN);
    both((s) => { gloss.add(aurShape([[-1.84, 1.21], [-1.86, 1.4], [-2.3, 1.44], [-2.32, 1.18]], 0.012, 'zy', 0), mtx(s * 0.886 - 0.006, 0, 0), CBN);
      gloss.add(aurShape(aurBand([[-1.7, 0.93], [-1.78, 1.08], [-1.86, 1.22], [-1.92, 1.31], [-1.98, 1.355], [-2.05, 1.36], [-2.1, 1.335]], 0.045), 0.016, 'zy', 0), mtx(s * 0.36 - 0.008, 0, 0), CBN);
      lo.gloss.box(s * 0.352, 0.95, -1.72, s * 0.368, 1.34, -2.05, CBN); lo.gloss.box(s * 0.88, 1.18, -1.85, s * 0.892, 1.42, -2.31, CBN); });
    lo.gloss.box(-0.88, 1.27, -2.22, 0.88, 1.32, -1.86, CBN);
    // ---------- 실내 ----------
    cockpit(matte, { dash: 0x141517, trim: CBN, seat: 0x0f1012, ins: mixHex(GW, 0x111111, 0.85), accent: GW, fl: 0.27, dw: 0.66, zr: -1.22, rearH: 1.02, seatH: 1.18, screen: [glow, mixHex(GW, 0x000000, 0.55)] });
    // ---------- 바퀴: 10 날 에어로 휠 · 빛 색 센터락 · 캘리퍼 ----------
    const ri = WR * 0.74, RIMC = { 0xe8f2f8: 0xc4c8cc }[P] || 0x1c1d20;
    const wheel = tyre(WR, WW, ri), rim = rimGeo(WR, WW, ri, { n: 10, blade: 1, c: RIMC, lip: mixHex(RIMC, 0xffffff, 0.2), hub: RIMC, lock: mixHex(GW, 0x000000, 0.15), dish: 0.06, wa: 0.03, wb: 0.022, disc: 0x6f7378 });
    wheel.userData.lo = tyreLo(WR, WW, ri, RIMC); rim.userData.lo = 0;
    calipers(gloss, wheels, WW, WR, mixHex(GW, 0x000000, 0.2));
    gloss.lo = lo.gloss; matte.lo = lo.matte; sglass.lo = lo.sglass; lamp.lo = lo.lamp; tail.lo = lo.tail; glow.lo = lo.glow;
    const R = { gloss, matte, sglass, lamp, tail, glow, wheel, rim, rimMat: 'metal', wheels, wr: WR };
    if (deco) deco(R, { B, Cb, F, TP, FR, lo, P, GW, CBN, WR, WW, ri });
    return R;
  }
  for (const [id, sk] of Object.entries(VSKINS)) { if (sk.cls === 'sport') VehModels.register(id, () => buildGT(sk)); else if (sk.cls === 'hyper') VehModels.register(id, () => buildHyper(sk)); }
  return { Body, Cabin, surf, ribbon, tyre, tyreLo, rimGeo, calipers, cockpit, bucket, mirrorGT, buildGT, buildHyper, tri3, quad3, hexa, latheX, cylZ };
})();
