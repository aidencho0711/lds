// ============================================================
// 02_world_road.js — v42.6 도로 다듬기: 꺾인 모퉁이 → 원호 · 도로 바닥(높이맵)을 도로 폭만큼 평평하게 · 리본을 지형에 딱 붙임
//  generateWorld 가 식생 · 리콜 타워까지 모두 놓은 뒤 부른다 → 생성 난수 순서 · 건물 · 전리품 · 나무 · 도로 목록(W.roads)은 그대로
//  · 새 곡선(W.roadCurves)은 그리기 · 도로 바닥 · 표면 · 미니맵 · 길가 주차(08_vehicle.js W.roadSegs)에만 쓴다
//  · 곡선은 옛 도로에서 RD.cap(6m) 안 · 양옆 장애물(충돌 상자 · 덤불 · 점유 칸 · 물가)과 땅 높이 차(RD.cut)까지 남은 틈 안에서만 움직인다
//  · 물체(충돌 상자 · 덤불 · 점유 칸) 밑의 높이맵 점은 건드리지 않는다 → 이미 놓인 물체가 뜨거나 묻히지 않음
// ============================================================
const RD = { cap: 6, eps: 3, cut: 3, rMax: 220, ds: 2, core: 0.7, fade: 2.2, off: 0.04, offLine: 0.065 };

// 도로 가장자리 밖으로 평평하게 둘 폭: 지형 칸 절반 (가장자리에 걸친 지형 삼각형이 평평하게 · 4m 칸 맵은 2m) — 적어도 RD.core
const rdCore = () => Math.max(RD.core, HF_RES * 0.5);

// 점 p 에서 꺾은선 P(구간 [j0, j1])의 가장 가까운 점 → [거리, 구간, t, 왼쪽(+1)/오른쪽(-1)]
function rdNear(P, x, z, j0, j1) {
  let bd = 1e18, bj = 0, bt = 0, bs = 1;
  for (let j = Math.max(0, j0); j <= Math.min(P.length - 2, j1); j++) {
    const ax = P[j][0], az = P[j][1], dx = P[j + 1][0] - ax, dz = P[j + 1][1] - az, l2 = dx * dx + dz * dz || 1e-9;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1), qx = ax + dx * t - x, qz = az + dz * t - z, d = qx * qx + qz * qz;
    if (d < bd) { bd = d; bj = j; bt = t; bs = dx * (z - az) - dz * (x - ax) > 0 ? 1 : -1; }
  }
  return [Math.sqrt(bd), bj, bt, bs];
}

// 도로망 전체 다듬기 (생성 맨 끝 · 난수 없음)
function roadRework(C) {
  const { w, RV, surfFn, footprintFree } = C, hA = heightAt, oldRD = w.roadDist;   // oldRD: 옛 도로까지 거리 (표면 고칠 때 · 아래에서 W.roadDist 를 새 곡선으로 바꿈)
  const t0 = performance.now(), curves = [];
  // --- 장애물: 충돌 상자(걸을 수 있는 바닥 제외) + 덤불 같은 장식 점 (8m 칸 색인)
  const decoG = new Map(), DG = 8, dk = (x, z) => Math.floor((x + HALF) / DG) * 4096 + Math.floor((z + HALF) / DG);
  for (const L of w.deco || []) for (const o of L) { const k = dk(o.x, o.z); let a = decoG.get(k); if (!a) decoG.set(k, a = []); a.push(o); }
  // 점 (x,z) 의 왼쪽(n 방향)·오른쪽에 남은 틈 [왼, 오] — 도로 가장자리에서 장애물까지
  const budget = (x, z, nx, nz, hw, cap, H) => {
    let bl = cap + hw + 2, br = bl; const R = hw + cap + 1.5;
    const side = (qx, qz, d) => { if ((qx - x) * nx + (qz - z) * nz >= 0) { if (d < bl) bl = d; } else if (d < br) br = d; };
    const i0 = clamp(Math.floor((x - R + HALF) / CG), 0, CGN - 1), i1 = clamp(Math.floor((x + R + HALF) / CG), 0, CGN - 1), j0 = clamp(Math.floor((z - R + HALF) / CG), 0, CGN - 1), j1 = clamp(Math.floor((z + R + HALF) / CG), 0, CGN - 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (const b of w.grid[j * CGN + i]) {
      if (b.nav) continue;
      const qx = clamp(x, b.x0, b.x1), qz = clamp(z, b.z0, b.z1), d = Math.hypot(qx - x, qz - z);
      if (d < R) side(qx === x && qz === z ? (b.x0 + b.x1) / 2 : qx, qx === x && qz === z ? (b.z0 + b.z1) / 2 : qz, d - 0.45);
    }
    for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) { const l = decoG.get(dk(x + a * DG, z + c * DG)); if (l) for (const o of l) { const d = Math.hypot(o.x - x, o.z - z); if (d < R) side(o.x, o.z, d - 0.35); } }
    // 물가 · 점유 칸(마당 · 건물 터 · 울타리) · 땅을 RD.cut 넘게 깎거나 돋워야 하는 곳
    const Rp = hw + cap + 0.7, ax = Math.abs(nx) * Rp + 0.2, az = Math.abs(nz) * Rp + 0.2, fpAll = footprintFree(x - ax, z - az, x + ax, z + az, 0);   // 옆 띠 전체가 점유 칸 밖이면 점마다 보지 않음
    for (const sd of [1, -1]) for (let t = hw, e = Math.min(Rp, (sd > 0 ? bl : br) + 0.7); t < e; t += 0.6) {   // 이미 더 가까운 장애물이 있으면 그 너머는 안 봄 (결과 같음)
      const px = x + nx * t * sd, pz = z + nz * t * sd, g = hA(px, pz), ob = g < 1.25 || (!fpAll && !footprintFree(px - 0.2, pz - 0.2, px + 0.2, pz + 0.2, 0)) ? t - 0.3 : Math.abs(g - H) > RD.cut ? t - RD.core : 0;
      if (ob) { if (sd > 0) bl = Math.min(bl, ob); else br = Math.min(br, ob); break; }
    }
    return [clamp(bl - hw, 0.12, cap), clamp(br - hw, 0.12, cap)];
  };
  // 강을 건너는 조각(다리): 곧게 남겨야 하는 구간 [s0, s1] (진입로 16m + 여유)
  const bridgeSpan = (ax, az, bx, bz) => {
    const L = Math.hypot(bx - ax, bz - az); let f = -1, l = -1;
    for (let s = 0; s <= L; s += 1) { const t = s / (L || 1); if (w.riverDist(ax + (bx - ax) * t, az + (bz - az) * t) < RV.w + 7) { if (f < 0) f = s; l = s; } }
    return f < 0 ? null : [Math.max(0, f - 21), Math.min(L, l + 21)];
  };
  // 앞서 다듬은 도로 위에 붙은 끝점(T자 이음) → 그 도로의 새 곡선 위 점
  const attach = (x, z) => {
    for (const c of curves) {
      if (!c.line) continue;
      const P = c.line.pts; if (rdNear(P, x, z, 0, P.length)[0] > 0.35) continue;
      let bd = 1e9, bi = 0; for (let i = 0; i < c.n - 1; i++) { const ax = c.x[i], az = c.z[i], dx = c.x[i + 1] - ax, dz = c.z[i + 1] - az, l2 = dx * dx + dz * dz || 1e-9, t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < bd) { bd = d; bi = i + t; } }
      const i = Math.floor(bi), f = bi - i, j = Math.min(c.n - 1, i + 1);
      return { c, x: lerp(c.x[i], c.x[j], f), z: lerp(c.z[i], c.z[j], f), h: lerp(c.h[i], c.h[j], f) };
    }
    return null;
  };

  // ---------- 꺾은선 한 줄 → 직선 + 원호 ----------
  function smoothLine(L) {
    const hw = L.width / 2, cap = RD.cap, P = L.pts, n = P.length;
    const segs = w.roads.filter((r) => r.line === L), acc = [0];
    for (let i = 0; i < n - 1; i++) acc.push(acc[i] + Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]));
    const tot = acc[n - 1];
    // 옛 높이 profile: 조각마다 r.prof (2m 칸)
    const profAt = (j, t) => { const r = segs[Math.min(j, segs.length - 1)]; if (!r) return hA(P[j][0], P[j][1]); const f = t * r.n, i = Math.floor(f); return lerp(r.prof[Math.min(r.n, i)], r.prof[Math.min(r.n, i + 1)], f - i); };
    // 옛 꺾은선을 2m 마다 → 좌우 틈
    const BS = 2, nb = Math.max(2, Math.ceil(tot / BS) + 1), bL = new Float32Array(nb), bR = new Float32Array(nb), OX = new Float32Array(nb), OZ = new Float32Array(nb), ODX = new Float32Array(nb), ODZ = new Float32Array(nb);
    { let j = 0; for (let k = 0; k < nb; k++) { const s = Math.min(tot, k * BS); while (j < n - 2 && acc[j + 1] < s) j++; const l = acc[j + 1] - acc[j] || 1, t = (s - acc[j]) / l, dx = (P[j + 1][0] - P[j][0]) / l, dz = (P[j + 1][1] - P[j][1]) / l, x = P[j][0] + dx * (s - acc[j]), z = P[j][1] + dz * (s - acc[j]); const b = budget(x, z, -dz, dx, hw, cap, profAt(j, t)); bL[k] = b[0]; bR[k] = b[1]; OX[k] = x; OZ[k] = z; ODX[k] = dx; ODZ[k] = dz; } }
    const bAt = (s, side) => { const k = clamp(s / BS, 0, nb - 1), i = Math.floor(k), A = side > 0 ? bL : bR; return Math.min(A[i], A[Math.min(nb - 1, i + 1)]); };
    // 다리 조각: 양 끝 꼭짓점은 고정 + 직선으로 남길 구간
    const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1; const brg = new Map();
    for (let j = 0; j < n - 1; j++) { const sp = bridgeSpan(P[j][0], P[j][1], P[j + 1][0], P[j + 1][1]); if (sp) { keep[j] = keep[j + 1] = 1; brg.set(j, sp); } }
    // 1) 단순화 (Douglas-Peucker): 옛 꼭짓점은 min(eps, 벗어난 쪽 틈) · 사이 2m 표본은 벗어난 쪽 틈 안이어야 함
    const chordEx = (a, b) => {   // 현 a→b 의 가장 큰 넘침 → [넘침, 나눌 꼭짓점(가장 먼 것)]
      const ax = P[a][0], az = P[a][1], dx = P[b][0] - ax, dz = P[b][1] - az, l2 = dx * dx + dz * dz || 1e-9;
      const dev = (x, z) => { const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1), qx = ax + dx * t, qz = az + dz * t; return [Math.hypot(qx - x, qz - z), qx, qz]; };
      let ex = 0, wi = -1, gd = 0, gi = -1;
      for (let i = a + 1; i < b; i++) {
        const [d, qx, qz] = dev(P[i][0], P[i][1]); if (d > gd) { gd = d; gi = i; }
        const ox = P[i + 1][0] - P[i - 1][0], oz = P[i + 1][1] - P[i - 1][1], e = d - Math.min(RD.eps, bAt(acc[i], ox * (qz - P[i][1]) - oz * (qx - P[i][0]) > 0 ? 1 : -1));
        if (e > ex) { ex = e; wi = i; }
      }
      for (let k = Math.ceil(acc[a] / BS); k <= Math.min(nb - 1, Math.floor(acc[b] / BS)); k++) {
        const [d, qx, qz] = dev(OX[k], OZ[k]); if (d < 0.05) continue;
        const A = ODX[k] * (qz - OZ[k]) - ODZ[k] * (qx - OX[k]) > 0 ? bL : bR, e = d + 0.05 - Math.min(A[k], A[Math.max(0, k - 1)], A[Math.min(nb - 1, k + 1)]); if (e > ex) { ex = e; wi = gi; }   // 이웃 표본까지 (원호 검사 bAt 과 같은 기준) + 5cm
      }
      return [ex, wi];
    };
    const kp = keep.slice(), st = []; let a0 = 0;
    for (let i = 1; i < n; i++) if (keep[i]) { st.push([a0, i]); a0 = i; }
    while (st.length) {
      const [a, b] = st.pop(); if (b - a < 2) continue;
      const [ex, wi] = chordEx(a, b); if (ex > 0 && wi > 0) { kp[wi] = 1; st.push([a, wi], [wi, b]); }
    }
    let Qi = []; for (let i = 0; i < n; i++) if (kp[i]) Qi.push(i);
    let Q = Qi.map((i) => [P[i][0], P[i][1]]), QK = Qi.map((i) => keep[i]);
    // 모퉁이 도구 (Q 가 바뀌어도 그때그때 계산): 조각 방향 · 꺾임각 · 양 끝 접선 몫(다리 직선 · 이웃 모퉁이와 나눔)
    const seg = (j) => { const dx = Q[j + 1][0] - Q[j][0], dz = Q[j + 1][1] - Q[j][1], l = Math.hypot(dx, dz) || 1e-9; return [dx / l, dz / l, l]; };
    const ang = (i) => { if (i <= 0 || i >= Q.length - 1) return [0, 1]; const a = seg(i - 1), b = seg(i), cr = a[0] * b[1] - a[1] * b[0]; return [Math.atan2(Math.abs(cr), a[0] * b[0] + a[1] * b[1]), cr >= 0 ? 1 : -1]; };
    const tl = (i) => { const t = ang(i)[0]; return t > 0.005 ? Math.tan(t / 2) : 0; };
    const lim = (j, end) => {   // 조각 j(Q_j→Q_j+1)에서 end 0 = 시작 쪽, 1 = 끝 쪽 꼭짓점 몫
      const L0 = seg(j)[2], bi = QK[j] && QK[j + 1] && Qi[j + 1] - Qi[j] === 1 ? brg.get(Qi[j]) : null;
      if (bi) return end ? Math.max(0, L0 - bi[1]) : bi[0];
      const ta = tl(j), tb = tl(j + 1); if (!ta && !tb) return 0;
      return L0 * (end ? tb : ta) / (ta + tb);
    };
    // 모퉁이 i 의 길(이 모퉁이 몫의 들어오는 직선 → 원호 → 나가는 직선)이 옛 도로에서 벗어난 거리 ≤ 그쪽 틈 (1.2m 마다 · 가까운 옛 조각은 앞으로 따라가며 찾음)
    const arcOk = (i, R, arcOnly) => {
      const [th, s] = ang(i), u1 = seg(i - 1), u2 = seg(i), t = R * Math.tan(th / 2), V = Q[i], j0 = Qi[i - 1] - 1, j1 = Qi[i + 1];
      let jp = -1;
      // 첫 점은 들어오는 조각의 옛 구간에서만 찾고 그 뒤로는 앞쪽으로 따라감 (머리핀에서 반대편 길을 잡지 않게)
      const bad = (x, z) => { const [d, j, tt, sd] = jp < 0 ? rdNear(P, x, z, Qi[i - 1], Qi[i] - 1) : rdNear(P, x, z, Math.max(j0, jp - 1), Math.min(j1, jp + 6)); jp = j; const bb = bAt(acc[j] + tt * (acc[j + 1] - acc[j]), sd); if (d > bb + 1e-3) { WHY = [part, +x.toFixed(1), +z.toFixed(1), +d.toFixed(2), +bb.toFixed(2), j, sd]; return true; } return false; }; let part = 0;
      part = 1; if (!arcOnly) for (let q = lim(i - 1, 1); q > t; q -= 1.2) if (bad(V[0] - u1[0] * q, V[1] - u1[1] * q)) return false;
      part = 2; if (R > 0) {
        const Ax = V[0] - u1[0] * t, Az = V[1] - u1[1] * t, cx = Ax - u1[1] * R * s, cz = Az + u1[0] * R * s, a0 = Math.atan2(Az - cz, Ax - cx), N = Math.max(3, Math.ceil(R * th / 1.2));
        for (let k = 0; k <= N; k++) { const a = a0 + s * th * k / N; if (bad(cx + Math.cos(a) * R, cz + Math.sin(a) * R)) return false; }
      }
      part = 3; if (!arcOnly) for (let q = t, e = lim(i, 0); q <= e; q += 1.2) if (bad(V[0] + u2[0] * q, V[1] + u2[1] * q)) return false;
      return true;
    };
    // 모퉁이 i 의 가장 큰 원호 반지름: 큰 값부터 0.82 배씩 줄이다 맞으면 그 사이를 이분 탐색 · 0 도 안 맞으면 -1 (합친 모퉁이) · 이웃 다섯 점이 같으면 다시 안 함
    let WHY = null; const FC = new Map(), fkey = (i) => { let s = ''; for (let q = i - 2; q <= i + 2; q++) s += q >= 0 && q < Q.length ? Q[q][0].toFixed(3) + ',' + Q[q][1].toFixed(3) + ';' : '_;'; return s; };
    const fit = (i) => {
      const th = ang(i)[0]; if (th < 0.005) return 0;
      const k = fkey(i), c = FC.get(k); if (c !== undefined) return c;
      const tg = Math.tan(th / 2), Tl = Math.min(lim(i - 1, 1), lim(i, 0)); let lo = 0; const hi = Math.min(RD.rMax, Tl / tg);
      let r = hi, ok = false;
      if (hi >= 0.05) for (let it = 0; it < 18 && r >= 0.05; it++, r *= 0.82) if (arcOk(i, r)) { ok = true; break; }
      if (ok && r < hi) { let a = r, b = Math.min(hi, r / 0.82); for (let it = 0; it < 6; it++) { const mid = (a + b) / 2; if (arcOk(i, mid)) a = mid; else b = mid; } r = a; }
      lo = ok ? r : arcOk(i, 0) ? 0 : -1;
      FC.set(k, lo); return lo;
    };
    const nmin = (a, b) => { let r = 1e9; for (let i = Math.max(1, a); i <= Math.min(Q.length - 2, b); i++) if (ang(i)[0] >= 0.005) r = Math.min(r, fit(i)); return r; };
    // 2) 같은 쪽으로 잇달아 꺾는 두 모퉁이 → 바깥 두 직선이 만나는 점 하나 (그 둘레 가장 작은 원호가 커질 때만) — 잘게 꺾인 굽이 · 계단을 큰 원호 하나로
    for (let pass = 0; pass < 8; pass++) {
      let did = 0;
      for (let i = 1; i + 2 < Q.length; i++) {
        if (QK[i] || QK[i + 1]) continue;
        const A = ang(i), B = ang(i + 1); if (A[0] < 0.005 || B[0] < 0.005 || A[1] !== B[1] || A[0] + B[0] > 2.9) continue;
        const before = nmin(i - 1, i + 2); if (before > 60) continue;
        const u = seg(i - 1), v = seg(i + 1), ex = Q[i + 1][0] - Q[i][0], ez = Q[i + 1][1] - Q[i][1], den = u[0] * v[1] - u[1] * v[0]; if (Math.abs(den) < 1e-6) continue;
        const a = (ex * v[1] - ez * v[0]) / den, b = (u[0] * ez - u[1] * ex) / den; if (a < 0 || b < 0) continue;
        const sQ = Q, sK = QK, sI = Qi;
        Q = Q.slice(); QK = QK.slice(); Qi = Qi.slice();
        Q.splice(i, 2, [sQ[i][0] + u[0] * a, sQ[i][1] + u[1] * a]); QK.splice(i, 2, 0); Qi.splice(i, 2, sI[i]);
        if (nmin(i - 1, i + 1) > before * 1.1 + 0.3) did++; else { Q = sQ; QK = sK; Qi = sI; }
      }
      if (!did) break;
    }
    // 3) 모퉁이마다 확정 — 원호 반지름 · 접선 길이
    const m = Q.length, U = [], th = new Float64Array(m), sg = new Float64Array(m), T = new Float64Array(m), Rr = new Float64Array(m), CO = [];   // CO: 모퉁이 [x, z, 각도, 반지름, 접선 한도 반지름, 안쪽 틈, 바깥 틈] (확인용)
    for (let j = 0; j < m - 1; j++) U.push(seg(j));
    for (let i = 1; i < m - 1; i++) {
      const [t, s] = ang(i); th[i] = t; sg[i] = s; if (t < 0.005) continue;
      // 직선 몫까지는 못 맞춘 모퉁이(단순화 · 합치기의 작은 넘침)는 원호만 틈 안인 가장 큰 반지름 — 날카로운 꺾임으로 남기지 않음
      let R = fit(i), tg = Math.tan(t / 2);
      if (R <= 0) { let lo = 0, hi = Math.min(RD.rMax, Math.min(lim(i - 1, 1), lim(i, 0)) / tg); if (hi >= 0.05) { if (arcOk(i, hi, 1)) lo = hi; else for (let it = 0; it < 14; it++) { const mid = (lo + hi) / 2; if (arcOk(i, mid, 1)) lo = mid; else hi = mid; } } R = lo; }
      Rr[i] = R; T[i] = R * tg;
      CO.push([+Q[i][0].toFixed(1), +Q[i][1].toFixed(1), +(t * 57.3).toFixed(1), +R.toFixed(1), +Math.min(RD.rMax, Math.min(lim(i - 1, 1), lim(i, 0)) / tg).toFixed(1), +bAt(acc[Qi[i]], s).toFixed(2), +bAt(acc[Qi[i]], -s).toFixed(2)].concat(fit(i) <= 0 ? ['fb', arcOk(i, 0) ? 'ok0' : WHY] : []));
    }
    // 4) 2m 간격 점 (직선 · 원호) — 점마다 [x, z, 반지름, 안쪽(+1 왼/-1 오)]
    const X = [], Z = [], RA = [], SD = [];
    const push = (x, z, r, s) => { const k = X.length; if (k && Math.hypot(x - X[k - 1], z - Z[k - 1]) < 0.05) { if (r < RA[k - 1]) { RA[k - 1] = r; SD[k - 1] = s; } return; } X.push(x); Z.push(z); RA.push(r); SD.push(s); };
    push(Q[0][0], Q[0][1], 1e9, 0);
    for (let j = 0; j < m - 1; j++) {
      const u = U[j], ax = Q[j][0] + u[0] * T[j], az = Q[j][1] + u[1] * T[j], bx = Q[j + 1][0] - u[0] * T[j + 1], bz = Q[j + 1][1] - u[1] * T[j + 1], L0 = Math.hypot(bx - ax, bz - az), N = Math.max(1, Math.ceil(L0 / RD.ds));
      for (let k = 1; k <= N; k++) push(ax + (bx - ax) * k / N, az + (bz - az) * k / N, 1e9, 0);
      const i = j + 1; if (i < m - 1 && T[i] > 0.01) {
        const R = Rr[i], s = sg[i], cx = bx - u[1] * R * s, cz = bz + u[0] * R * s, a0 = Math.atan2(bz - cz, bx - cx), N2 = Math.max(2, Math.ceil(Math.max(R * th[i] / RD.ds, th[i] / 0.09)));
        for (let k = 1; k <= N2; k++) { const a = a0 + s * th[i] * k / N2; push(cx + Math.cos(a) * R, cz + Math.sin(a) * R, R, s); }
      }
    }
    // 5) 점마다 옛 도로 위치(높이 · 다리 구간) — 앞으로만 찾아간다 · 다리 직선 구간은 진입로 돋움(지형)까지 그대로 (FX: 높이 고정)
    const K = X.length, H = new Float32Array(K), BR = new Uint8Array(K), FX = new Uint8Array(K); let jp = 0;
    for (let k = 0; k < K; k++) {
      const [, j, t] = rdNear(P, X[k], Z[k], jp - 2, jp + 30); jp = j; H[k] = profAt(j, t);
      const sp = brg.get(j); if (sp) { const s = t * (acc[j + 1] - acc[j]); if (s >= sp[0] && s <= sp[1]) { FX[k] = 1; const ox = P[j][0] + (P[j + 1][0] - P[j][0]) * t, oz = P[j][1] + (P[j + 1][1] - P[j][1]) * t; if (w.riverDist(ox, oz) >= RV.w + 7) H[k] = Math.max(H[k], hA(ox, oz)); } if (s > sp[0] + 3 && s < sp[1] - 3) BR[k] = 1; }
    }
    return { X, Z, RA, SD, H, BR, FX, hw, kind: L.kind, line: L, CO, nIn: n, nQ: m };
  }

  // ---------- 곡선 만들기: v2 꺾은선 + 곧은 도로(도시 격자 · 훈련장) ----------
  for (const L of w.roadLines) {
    const s = smoothLine(L), c = { co: s.CO, nIn: s.nIn, nQ: s.nQ, fx: s.FX, line: L, hw: s.hw, kind: s.kind, x: s.X, z: s.Z, ra: s.RA, sd: s.SD, br: s.BR, n: s.X.length };
    c.h = s.H;
    // 높이 다듬기: ±6m 이동 평균 두 번 (모퉁이를 질러가며 생기는 작은 계단 제거) — 다리 구간은 그대로
    for (let pass = 0; pass < 2; pass++) { const o = Float32Array.from(c.h); for (let k = 1; k < c.n - 1; k++) { if (c.br[k] || c.fx[k]) continue; let sm = 0, cnt = 0; for (let q = -3; q <= 3; q++) { const i = clamp(k + q, 0, c.n - 1); sm += o[i]; cnt++; } c.h[k] = sm / cnt; } }
    // T자 이음: 끝점을 먼저 다듬은 도로의 새 곡선 위로 · 높이는 그 도로에 맞춤 (아래 Lb · 2Lb)
    c.att = [null, null]; c.road = w.roads.find((r) => r.line === L) || null;
    const S0 = [0]; for (let k = 1; k < c.n; k++) S0.push(S0[k - 1] + Math.hypot(c.x[k] - c.x[k - 1], c.z[k] - c.z[k - 1]));
    for (const e of [0, 1]) {
      const k = e ? c.n - 1 : 0, a = attach(c.x[k], c.z[k]); if (!a) continue;
      c.att[e] = a; const dx = a.x - c.x[k], dz = a.z - c.z[k], dh = a.h - c.h[k], Lb = clamp(Math.hypot(dx, dz) * 5, 12, 40);
      // 위치는 Lb(12~40m · 옮긴 거리의 5배), 높이는 2Lb 에 걸쳐 이음점으로 (끝 조각이 꺾이지 않게)
      for (let i = 0; i < c.n; i++) { const s = e ? S0[c.n - 1] - S0[i] : S0[i]; if (s > 2 * Lb) continue; const fp = 1 - sstep(0, Lb, s), fh = 1 - sstep(0, 2 * Lb, s); c.x[i] += dx * fp; c.z[i] += dz * fp; c.h[i] += dh * fh; }
    }
    curves.push(c);
  }
  for (const r of w.roads) {
    if (r.line) continue;
    const N = Math.max(1, Math.ceil(r.len / RD.ds)), c = { line: null, road: r, hw: r.width / 2, kind: r.kind, x: [], z: [], ra: [], sd: [], n: N + 1, h: new Float32Array(N + 1), br: new Uint8Array(N + 1), att: [null, null] };
    for (let k = 0; k <= N; k++) { const t = k / N, f = t * r.n, i = Math.floor(f); c.x.push(r.ax + (r.bx - r.ax) * t); c.z.push(r.az + (r.bz - r.az) * t); c.ra.push(1e9); c.sd.push(0); c.h[k] = lerp(r.prof[Math.min(r.n, i)], r.prof[Math.min(r.n, i + 1)], f - i); }
    curves.push(c);
  }
  for (const c of curves) {   // 다리 위 · 근처는 곡선 높이를 옛 지형(진입로 돋움 포함) 그대로
    c.rv = new Float32Array(c.n); for (let k = 0; k < c.n; k++) { const r = c.rv[k] = w.riverDist(c.x[k], c.z[k]); if (r < RV.w + 7) c.br[k] = 1; }   // rv: 점마다 강까지 (아래 도로 바닥 · 표면이 강에서 먼 점은 다시 재지 않게)
  }
  // W.roadDist → 새 곡선까지 거리 (생성 쪽 쓰임은 모두 끝남 — 런타임 칼덴 풀 포기 등) · 32m 칸 색인 · 32m 넘으면 '멀다'
  {
    const RC = 32, RN = Math.ceil(SIZE / RC), G = new Array(RN * RN).fill(EMPTY_LIST), A = []; let id = 0;
    for (const c of curves) for (let k = 0; k < c.n - 1; k++, id++) {
      A.push(c.x[k], c.z[k], c.x[k + 1], c.z[k + 1]);
      const ci = Math.floor((c.x[k] + HALF) / RC), cj = Math.floor((c.z[k] + HALF) / RC);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const i = ci + di, j = cj + dj; if (i >= 0 && j >= 0 && i < RN && j < RN) gridPush(G, j * RN + i, id); }
    }
    const SA = Float32Array.from(A);
    w.roadDist = (x, z) => {
      let b = 1e18;
      for (const s of G[clamp(Math.floor((z + HALF) / RC), 0, RN - 1) * RN + clamp(Math.floor((x + HALF) / RC), 0, RN - 1)]) {
        const o = s * 4, ax = SA[o], az = SA[o + 1], dx = SA[o + 2] - ax, dz = SA[o + 3] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1e-9), 0, 1), qx = ax + dx * t - x, qz = az + dz * t - z, d = qx * qx + qz * qz;
        if (d < b) b = d;
      }
      return b > 1e17 ? 1e9 : Math.sqrt(b);
    };
  }
  const tC = performance.now();

  const hf = w.hf, cand = new Map();   // 높이맵 점 → 칸 번호 s (아래 배열: 점 · 거리 · 높이 · 폭 절반 · 곡선 · 다리 근처)
  let CC = 1 << 14, cN = 0, cQ = new Int32Array(CC), cD = new Float64Array(CC), cH = new Float64Array(CC), cW = new Float64Array(CC), cC = new Int32Array(CC), cB = new Uint8Array(CC), cR = new Float32Array(CC);
  const grow = () => { CC *= 2; const g = (A) => { const B = new A.constructor(CC); B.set(A); return B; }; cQ = g(cQ); cD = g(cD); cH = g(cH); cW = g(cW); cC = g(cC); cB = g(cB); cR = g(cR); };
  let maxReach = 0;
  curves.forEach((c, ci) => {
    const reach = c.hw + rdCore() + RD.fade; maxReach = Math.max(maxReach, reach);
    for (let k = 0; k < c.n - 1; k++) {
      const ax = c.x[k], az = c.z[k], bx = c.x[k + 1], bz = c.z[k + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-9, brk = c.br[k] || c.br[k + 1], rvk = Math.min(c.rv[k], c.rv[k + 1]), r2 = reach * reach;
      const i0 = clamp(Math.floor((Math.min(ax, bx) - reach + HALF) / HF_RES), 0, HF_N - 1), i1 = clamp(Math.ceil((Math.max(ax, bx) + reach + HALF) / HF_RES), 0, HF_N - 1);
      const j0 = clamp(Math.floor((Math.min(az, bz) - reach + HALF) / HF_RES), 0, HF_N - 1), j1 = clamp(Math.ceil((Math.max(az, bz) + reach + HALF) / HF_RES), 0, HF_N - 1);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = -HALF + i * HF_RES, z = -HALF + j * HF_RES, t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1), ex = ax + dx * t - x, ez = az + dz * t - z;
        if (ex * ex + ez * ez > r2 * 1.0001) continue;
        const d = Math.hypot(ex, ez); if (d > reach) continue;
        const q = j * HF_N + i; let s = cand.get(q);
        if (s === undefined) { if (cN === CC) grow(); s = cN++; cand.set(q, s); cQ[s] = q; cD[s] = 1e9; }
        if (d < cD[s]) { cD[s] = d; cH[s] = lerp(c.h[k], c.h[k + 1], t); cW[s] = c.hw; cC[s] = ci; cB[s] = brk; cR[s] = rvk; }
      }
    }
  });
  const qX = (q) => -HALF + (q % HF_N) * HF_RES, qZ = (q) => -HALF + Math.floor(q / HF_N) * HF_RES, rvFar = 2 * (maxReach + 2);   // 곡선 점이 강에서 rvFar 넘게 더 멀면 그 둘레 점도 강 근처가 아님 (다시 재지 않음)
  // 건드리지 않을 점: 충돌 상자 · 장식 물체 · 점유 칸 밑 (물체가 놓인 지형 삼각형의 꼭짓점) — 도로 근처 8m 칸에 닿는 물체만 살핌
  const pr = new Uint8Array(cN); let nProt = 0;
  const NC = 8, NCN = Math.ceil(SIZE / NC) + 1, near = new Uint8Array(NCN * NCN), nc = (v) => clamp(Math.floor((v + HALF) / NC), 0, NCN - 1);
  for (let s = 0; s < cN; s++) near[nc(qZ(cQ[s])) * NCN + nc(qX(cQ[s]))] = 1;
  const protRect = (x0, z0, x1, z1) => {
    let hit = false; for (let j = nc(z0 - HF_RES), j1 = nc(z1 + HF_RES); j <= j1 && !hit; j++) for (let i = nc(x0 - HF_RES), i1 = nc(x1 + HF_RES); i <= i1; i++) if (near[j * NCN + i]) { hit = true; break; }
    if (!hit) return;
    const i0 = clamp(Math.floor((x0 + HALF) / HF_RES), 0, HF_N - 1), i1 = clamp(Math.ceil((x1 + HALF) / HF_RES), 0, HF_N - 1), j0 = clamp(Math.floor((z0 + HALF) / HF_RES), 0, HF_N - 1), j1 = clamp(Math.ceil((z1 + HALF) / HF_RES), 0, HF_N - 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const s = cand.get(j * HF_N + i); if (s !== undefined && !pr[s]) { pr[s] = 1; nProt++; } }
  };
  if (cN) {
    for (const b of w.boxes) protRect(b.x0, b.z0, b.x1, b.z1);
    for (const L of w.deco || []) for (const o of L) protRect(o.x - 0.5, o.z - 0.5, o.x + 0.5, o.z + 0.5);
    for (const f of w.footprints) protRect(f[0] - 0.3, f[1] - 0.3, f[2] + 0.3, f[3] + 0.3);
  }
  const protAt = (q) => { const s = cand.get(q); return s !== undefined && pr[s] === 1; };
  const nearProt = (q) => { const i = q % HF_N, j = Math.floor(q / HF_N); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (protAt((j + b) * HF_N + i + a)) return true; return false; };
  // ---------- 도로 바닥: 곡선에서 hw+core 까지 곡선 높이 · 그 밖 2.2m 는 부드럽게 원래 지형으로 ----------
  let nBed = 0, maxDh = 0; const DH = new Float32Array(cN), core = rdCore();
  for (let s = 0; s < cN; s++) {
    if (cB[s] || pr[s]) continue;
    const q = cQ[s], d = cD[s], hw = cW[s], x = qX(q), z = qZ(q);
    if (cR[s] < RV.w + 7 + rvFar && w.riverDist(x, z) < RV.w + 7) continue;
    const wt = d <= hw + core ? 1 : sstep(hw + core + RD.fade, hw + core, d); if (wt <= 0) continue;
    let nh = lerp(hf[q], cH[s], wt);
    if (d > hw && nearProt(q)) nh = clamp(nh, hf[q] - 0.8, hf[q] + 0.8);   // 물체 밑(그대로 둔) 점 바로 옆 갓길: 0.8m 까지만 (물체가 기둥 위 · 구덩이에 남지 않게)
    const dh = nh - hf[q]; if (Math.abs(dh) > maxDh) maxDh = Math.abs(dh); DH[s] = dh; hf[q] = nh; nBed++;
  }
  // 물체 옆 절벽 (확인용): 1m 넘게 바뀐 점 바로 옆이 물체 밑(그대로 둔) 점
  let nCliff = 0; const cliffAt = []; for (let s = 0; s < cN; s++) { if (Math.abs(DH[s]) < 1 || !nearProt(cQ[s])) continue; nCliff++; if (cliffAt.length < 40) cliffAt.push([qX(cQ[s]), qZ(cQ[s]), +DH[s].toFixed(2)]); }
  // ---------- 표면: 새 곡선 4.6m(흙길 3.7m) 안은 도로 · 옛 도로 띠에서 빠진 점은 원래 표면으로 다시 계산 ----------
  let nSurf = 0;
  if (surfFn) for (let s = 0; s < cN; s++) {
    const q = cQ[s], d = cD[s], c = curves[cC[s]], x = qX(q), z = qZ(q), dirt = c.kind === 'dirt', thr = dirt ? 3.7 : 4.6, sf = w.surf[q], road = dirt ? 11 : 4;
    const carve = cR[s] < RV.w + 8 + rvFar ? sstep(RV.w + 8, RV.w * 0.55, w.riverDist(x, z)) : 0;
    if (d < thr && carve < 0.5) { if (sf !== road) { w.surf[q] = road; nSurf++; } }   // 원래 생성과 같은 규칙 (가까운 도로 안은 도로)
    else if ((sf === 4 || sf === 11) && oldRD(x, z) < thr) { const ns = surfFn(x, z, hf[q], d, carve, c.road); if (ns !== sf) { w.surf[q] = ns; nSurf++; } }
  }
  // 길가 주차용 조각 (6m 현) — 08_vehicle.js 가 W.roads 대신 쓴다
  const segs = [];
  for (const c of curves) for (let k = 0; k < c.n - 1; k += 3) {
    const e = Math.min(c.n - 1, k + 3), ax = c.x[k], az = c.z[k], bx = c.x[e], bz = c.z[e], len = Math.hypot(bx - ax, bz - az);
    if (len > 0.5 && !c.br[k] && !c.br[e]) segs.push({ ax, az, bx, bz, len, dx: (bx - ax) / len, dz: (bz - az) / len, width: c.hw * 2, kind: c.kind });
  }
  w.roadCurves = curves; w.roadSegs = segs;
  w.roadStat = { half: HALF, res: HF_RES, curves: curves.length, bed: nBed, prot: nProt, cliff: nCliff, cliffAt, surf: nSurf, maxDh: +maxDh.toFixed(2), msCurve: Math.round(tC - t0), ms: Math.round(performance.now() - t0) };
  return curves;
}

// ---------- 도로 리본: 곡선 점마다 폭 방향 7점 · 높이는 지형 그대로(+4cm) · 지형이 삼각형을 뚫고 나오면 그만큼 올림 · 법선은 지형 기울기 · 지도 칸마다 메시 ----------
function roadRibbons(w, curves, RV, mats) {
  const t0 = performance.now();
  const cell = Math.max(400, SIZE / 10), CN = Math.ceil(SIZE / cell), bins = new Map(), hA = heightAt, e = HF_RES * 0.5;
  const bin = (mat, x, z) => { const k = mat.id * 100000 + clamp(Math.floor((z + HALF) / cell), 0, CN - 1) * CN + clamp(Math.floor((x + HALF) / cell), 0, CN - 1); let b = bins.get(k); if (!b) bins.set(k, b = { mat, p: [], nr: [], i: [] }); return b; };
  const nrm = (x, z) => { const gx = hA(x + e, z) - hA(x - e, z), gz = hA(x, z + e) - hA(x, z - e), l = Math.hypot(gx, 2 * e, gz); return [-gx / l, 2 * e / l, -gz / l]; };
  const OF = [-1, -2 / 3, -1 / 3, 0, 1 / 3, 2 / 3, 1], NO = OF.length, MID = 3;
  // 삼각형 안 시험점 (무게중심 좌표): 가운데 · 세 변 가운데
  const TP = [[1 / 3, 1 / 3, 1 / 3], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5]];
  for (const c of curves) {
    const n = c.n, hw = c.hw, mat = c.kind === 'dirt' ? mats.dirt : mats.road, TX = new Float32Array(n), TZ = new Float32Array(n), LL = new Float32Array(n).fill(hw), LR = new Float32Array(n).fill(hw), ok = new Uint8Array(n);
    for (let k = 0; k < n; k++) {
      const a = Math.max(0, k - 1), b = Math.min(n - 1, k + 1); let tx = c.x[b] - c.x[a], tz = c.z[b] - c.z[a]; const l = Math.hypot(tx, tz) || 1; TX[k] = tx / l; TZ[k] = tz / l;
      if (c.ra[k] < hw + 0.6) (c.sd[k] > 0 ? LL : LR)[k] = Math.max(0.25 * hw, c.ra[k] - 0.6);   // 원호 안쪽: 반지름이 폭 절반보다 작으면 안쪽 가장자리를 줄임 (접히지 않게)
      ok[k] = w.riverDist(c.x[k], c.z[k]) > RV.w + 6 && hA(c.x[k], c.z[k]) > WATER_Y + 0.2 ? 1 : 0;
    }
    for (const A of [LL, LR]) { const o = Float32Array.from(A); for (let k = 0; k < n; k++) for (let q = -4; q <= 4; q++) A[k] = Math.min(A[k], o[clamp(k + q, 0, n - 1)] + Math.abs(q) * 0.5); }   // 앞뒤로 부드럽게
    // 점 자리 · 높이 (줄 k, 폭 방향 q)
    const PX = new Float32Array(n * NO), PZ = new Float32Array(n * NO), PY = new Float32Array(n * NO), UP = new Float32Array(n * NO);
    for (let k = 0; k < n; k++) { const nx = -TZ[k], nz = TX[k]; for (let q = 0; q < NO; q++) { const o = OF[q], d = o * (o > 0 ? LL[k] : LR[k]), x = c.x[k] + nx * d, z = c.z[k] + nz * d, v = k * NO + q; PX[v] = x; PZ[v] = z; PY[v] = hA(x, z) + RD.off; } }
    // 줄 솎기: 앞뒤 남긴 줄 사이를 곧게 이어도 가운데 줄들이 2cm(높이) · 3cm(자리) 안이고 방향이 2° 안 · 12m 안이면 뺀다
    const KR = [0], S = new Float32Array(n); for (let k = 1; k < n; k++) S[k] = S[k - 1] + Math.hypot(c.x[k] - c.x[k - 1], c.z[k] - c.z[k - 1]);
    const fits = (a, b) => {
      if (ok[b] !== ok[a] || S[b] - S[a] > 12 || Math.abs(Math.atan2(TX[a] * TZ[b] - TZ[a] * TX[b], TX[a] * TX[b] + TZ[a] * TZ[b])) > 0.035) return false;
      for (let k = a + 1; k < b; k++) { if (ok[k] !== ok[a]) return false; const f = (S[k] - S[a]) / (S[b] - S[a] || 1); for (let q = 0; q < NO; q++) { const va = a * NO + q, vb = b * NO + q, v = k * NO + q; if (Math.abs(PY[v] - lerp(PY[va], PY[vb], f)) > 0.02 || Math.hypot(PX[v] - lerp(PX[va], PX[vb], f), PZ[v] - lerp(PZ[va], PZ[vb], f)) > 0.03) return false;
          if (q < NO - 1) { const x = (PX[v] + PX[v + 1]) / 2, z = (PZ[v] + PZ[v + 1]) / 2; if (Math.abs(hA(x, z) + RD.off - lerp((PY[va] + PY[va + 1]) / 2, (PY[vb] + PY[vb + 1]) / 2, f)) > 0.02) return false; } } }   // 줄 사이 · 열 사이 땅도
      return true;
    };
    for (let k = 1; k < n; k++) if (k === n - 1 || !fits(KR[KR.length - 1], k + 1)) KR.push(k);
    // 지형이 리본 삼각형 위로 나오는 곳(급한 굽이 · 붙은 다른 도로 · 물체 밑 그대로 둔 땅) → 그 삼각형 꼭짓점을 올림
    const tri = (a, b, d) => { for (const [u, v, s] of TP) { const x = PX[a] * u + PX[b] * v + PX[d] * s, z = PZ[a] * u + PZ[b] * v + PZ[d] * s, g = hA(x, z) + RD.off - (PY[a] * u + PY[b] * v + PY[d] * s); if (g > 0.005) { if (g > UP[a]) UP[a] = g; if (g > UP[b]) UP[b] = g; if (g > UP[d]) UP[d] = g; } } };
    for (let r = 0; r < KR.length - 1; r++) { const k0 = KR[r], k1 = KR[r + 1]; if (ok[k0] && ok[k1]) for (let q = 0; q < NO - 1; q++) { const a = k0 * NO + q, b = a + 1, d = k1 * NO + q, f = d + 1; tri(a, b, d); tri(b, f, d); } }
    for (let v = 0; v < PY.length; v++) PY[v] += UP[v];
    let lastB = null, lastR = null;   // 줄 k 는 칸이 바뀔 때만 다시 만든다
    const row = (b, k) => { const r = []; for (let q = 0; q < NO; q++) { const v = k * NO + q, nv = nrm(PX[v], PZ[v]); b.p.push(PX[v], PY[v], PZ[v]); b.nr.push(nv[0], nv[1], nv[2]); r.push(b.p.length / 3 - 1); } return r; };
    for (let r = 0; r < KR.length - 1; r++) {
      const k0 = KR[r], k1 = KR[r + 1], b = bin(mat, (c.x[k0] + c.x[k1]) / 2, (c.z[k0] + c.z[k1]) / 2), r0 = b === lastB ? lastR : row(b, k0), r1 = row(b, k1);
      if (ok[k0] && ok[k1]) for (let q = 0; q < NO - 1; q++) b.i.push(r0[q], r0[q + 1], r1[q], r0[q + 1], r1[q + 1], r1[q]);
      lastB = b; lastR = r1;
    }
    // 가운데 점선 (본도로만): 6.6m 마다 2.2m · 높이는 리본 가운데 줄 위 (+2.5cm) · 이음(T자) 끝 hw+1m 은 비움
    if (c.kind !== 'main') continue;
    const MY = new Float32Array(n); for (let r = 0; r < KR.length - 1; r++) { const k0 = KR[r], k1 = KR[r + 1]; for (let k = k0; k <= k1; k++) MY[k] = lerp(PY[k0 * NO + MID], PY[k1 * NO + MID], (S[k] - S[k0]) / (S[k1] - S[k0] || 1)); }
    const tot = S[n - 1], at = (s) => { let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; } const f = (s - S[lo]) / ((S[hi] - S[lo]) || 1); return [lerp(c.x[lo], c.x[hi], f), lerp(c.z[lo], c.z[hi], f), lerp(TX[lo], TX[hi], f), lerp(TZ[lo], TZ[hi], f), lerp(MY[lo], MY[hi], f)]; };
    const s0 = c.att[0] ? hw + 1 : 0, s1 = tot - (c.att[1] ? hw + 1 : 0);
    for (let s = s0 + 0.5; s + 2.2 < s1; s += 6.6) {
      const P0 = at(s); if (w.riverDist(P0[0], P0[1]) < RV.w + 6) continue;
      const b = bin(mats.line, P0[0], P0[1]), ids = [];
      for (const ds of [0, 1.1, 2.2]) { const [x, z, tx, tz, y] = at(s + ds), l = Math.hypot(tx, tz) || 1, nx = -tz / l * 0.12, nz = tx / l * 0.12, nv = nrm(x, z), yy = y + RD.offLine - RD.off; for (const sd of [-1, 1]) { b.p.push(x + nx * sd, yy, z + nz * sd); b.nr.push(nv[0], nv[1], nv[2]); ids.push(b.p.length / 3 - 1); } }
      for (let q = 0; q < 2; q++) { const a = ids[q * 2]; b.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
  }
  const meshes = [];
  for (const b of bins.values()) {
    if (!b.i.length) continue;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nr, 3));
    g.setIndex(b.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(b.i, 1) : new THREE.Uint16BufferAttribute(b.i, 1)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, b.mat); m.receiveShadow = true; w.objects.add(m); meshes.push(m);
  }
  w.roadMeshes = meshes; if (w.roadStat) { w.roadStat.msRib = Math.round(performance.now() - t0); w.roadStat.tris = meshes.reduce((a, m) => a + m.geometry.index.count / 3, 0); w.roadStat.meshes = meshes.length; }
  return meshes;
}
