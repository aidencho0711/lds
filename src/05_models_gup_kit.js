// ============================================================
// 05_models_gup_kit.js — UPGRADE 저격 스킨(v42.7 Win94 ABYSS TIDE · AWM ROSE NOIR) 공용 조형 도구
//  · 앞선 세 스킨(M416 · AUG · VK9)은 기본 총 위에 외장을 덧댔지만, 이 두 자루는 총 전체를 새로 빚는다
//    → 기본 몸체 · 움직이는 부품(레버 · 노리쇠 · 탄창) 메시는 숨기고, 같은 축에 새 부품을 붙임 (05_models_gupgfx.js attach)
//      손 자리(meta gripShape · foreShape) · 조준선 · 총구 · 부품 축은 기본 총 그대로 → 장전 · 노리쇠 · 조준 · 판정은 바뀌지 않음
//  · UPGX[종류] = 스킨 한 벌 { id, sk 단계 설명, pat 무늬, entry 재질, build 모델, att 부속품, emblem, crate 시체 상자, fx 연출 … }
//    스킨 하나 = 파일 하나 (05_models_gup_rose.js · 05_models_gup_tide.js) — 05_models_gupg.js 가 SK 에 합치고, gupgfx · gupgx · 10_upglab 이 종류 이름으로 부름
//  · 좌표: +z 총구 · +y 위 · +x 왼쪽(1인칭에서 보이는 쪽) · m 단위 · lo = 멀리서 보는 간략 모델
// ============================================================
const UPGX = {};
const UPGM_FONT = (w, px) => `${w} ${px}px "Saira Condensed","Arial Narrow",Arial,sans-serif`;
const UKit = (() => {
  const V3 = THREE.Vector3;
  const geoOf = (pos) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos instanceof Float32Array ? pos : new Float32Array(pos), 3)); return g; };
  // 각진 모서리만 꺾는 법선: 이웃 면과의 각이 ang 보다 작으면 이어서 매끈하게, 크면 날카롭게
  function crease(g0, ang = 0.6) {
    const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position.array, nf = P.length / 9, F = new Float32Array(nf * 3), N = new Float32Array(P.length), V = new Float64Array(nf * 3), M = new Map(), ca = Math.cos(ang), S = 2e4;   // 자리 열쇠 = 0.05mm 칸 셋을 숫자 하나로 (글자열보다 훨씬 빠름)
    for (let f = 0; f < nf; f++) {
      const o = f * 9, ax = P[o + 3] - P[o], ay = P[o + 4] - P[o + 1], az = P[o + 5] - P[o + 2], bx = P[o + 6] - P[o], by = P[o + 7] - P[o + 1], bz = P[o + 8] - P[o + 2];
      F[f * 3] = ay * bz - az * by; F[f * 3 + 1] = az * bx - ax * bz; F[f * 3 + 2] = ax * by - ay * bx;   // 넓이를 곱한 면 법선
      for (let k = 0; k < 3; k++) { const q = o + k * 3, key = V[f * 3 + k] = (Math.round(P[q] * S) + 65536) + (Math.round(P[q + 1] * S) + 65536) * 131072 + (Math.round(P[q + 2] * S) + 65536) * 17179869184, L = M.get(key); if (L) L.push(f); else M.set(key, [f]); }
    }
    for (let f = 0; f < nf; f++) {
      const fx = F[f * 3], fy = F[f * 3 + 1], fz = F[f * 3 + 2], fl = Math.hypot(fx, fy, fz) || 1e-12;
      for (let k = 0; k < 3; k++) {
        const q = f * 9 + k * 3, L = M.get(V[f * 3 + k]); let x = 0, y = 0, z = 0;
        for (const e of L) { const ex = F[e * 3], ey = F[e * 3 + 1], ez = F[e * 3 + 2], el = Math.hypot(ex, ey, ez); if (el < 1e-14) continue; if ((ex * fx + ey * fy + ez * fz) / (el * fl) >= ca) { x += ex; y += ey; z += ez; } }
        const l = Math.hypot(x, y, z) || 1; N[q] = x / l; N[q + 1] = y / l; N[q + 2] = z / l;
      }
    }
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g;
  }
  const flat = (g0) => { const g = g0.index ? g0.toNonIndexed() : g0; g.computeVertexNormals(); return g; };
  // 고리를 이어 붙인 겉면: R = [[[x,y,z],…],…] (z 가 커지는 순서 · 고리는 총구 쪽에서 봐서 시계 반대) · 양 끝은 가운데 점으로 막음
  function rings(R, ang = 0.6, caps = 3) {
    const o = [], n = R[0].length, tri = (a, b, c) => { o.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); };
    for (let r = 0; r < R.length - 1; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = R[r], b = R[r + 1]; tri(a[i], a[j], b[i]); tri(a[j], b[j], b[i]); }
    const cen = (Q) => { const c = [0, 0, 0]; for (const p of Q) for (let k = 0; k < 3; k++) c[k] += p[k] / n; return c; };
    if (caps & 1) { const c = cen(R[0]); for (let i = 0; i < n; i++) tri(c, R[0][(i + 1) % n], R[0][i]); }
    if (caps & 2) { const Q = R[R.length - 1], c = cen(Q); for (let i = 0; i < n; i++) tri(c, Q[i], Q[(i + 1) % n]); }
    return crease(geoOf(o), ang);
  }
  // 열쇠 사이를 캐트멀-롬으로 (구간마다 n 마디) · 첫 값이 z
  function spline(K, n) {
    const S = K[0][0] > K[K.length - 1][0] ? K.slice().reverse() : K, out = [];
    for (let i = 0; i < S.length - 1; i++) {
      const p0 = S[Math.max(0, i - 1)], p1 = S[i], p2 = S[i + 1], p3 = S[Math.min(S.length - 1, i + 2)];
      for (let q = 0; q < n; q++) { const u = q / n, u2 = u * u, u3 = u2 * u; out.push(p1.map((v, k) => (k === 0 ? v + (p2[0] - v) * u : 0.5 * (2 * v + (p2[k] - p0[k]) * u + (2 * p0[k] - 5 * v + 4 * p2[k] - p3[k]) * u2 + (3 * v - p0[k] - 3 * p2[k] + p3[k]) * u3)))); }
    }
    out.push(S[S.length - 1].slice()); return out;
  }
  // 벼린 몸통: 열쇠 [z, 윗선, 아랫선, 반폭, 윗날 반폭, 윗 어깨, 아랫 어깨, 아랫날 반폭] → 여덟 모 단면을 길이로 이음 (옆면은 평평 — 각인 자리)
  const sec8 = ([z, T, B, w, a, ct, cb, b]) => [[w, B + cb, z], [w, T - ct, z], [a, T, z], [-a, T, z], [-w, T - ct, z], [-w, B + cb, z], [-b, B, z], [b, B, z]];
  const loft = (K, n = 4, ang = 0.5) => rings(spline(K, n).map(sec8), ang);
  // 그 몸통의 z 에서의 값 [윗선, 아랫선, 반폭 …] (장식을 겉면에 얹을 때)
  function at(K, z) { const S = K[0][0] > K[K.length - 1][0] ? K.slice().reverse() : K; let i = 0; while (i < S.length - 2 && z > S[i + 1][0]) i++; const a = S[i], b = S[i + 1], u = clamp((z - a[0]) / (b[0] - a[0]), 0, 1); return a.map((v, k) => (k ? v + (b[k] - v) * u : z)); }
  // 둥근 몸통: 열쇠 [z, 윗선, 아랫선, 반폭, 모남 2(타원)~5(네모)] · m 마디
  function oval(K, n = 4, m = 20, ang = 0.7) { return rings(spline(K, n).map(([z, T, B, w, p]) => { const o = [], cy = (T + B) / 2, h = (T - B) / 2; for (let i = 0; i < m; i++) { const a = (i / m - 0.25) * TAU, c = Math.cos(a), s = Math.sin(a), e = 2 / p; o.push([Math.sign(c) * Math.pow(Math.abs(c), e) * w, cy + Math.sign(s) * Math.pow(Math.abs(s), e) * h, z]); } return o; }), ang); }
  // 칼날 판: (z, y) 윤곽(꼭짓점 셋째 값 = 둥근 반지름) · 두께 t · 가장자리에서 d 만큼 안쪽까지 얇아지는 날 · o.e 가장자리 두께 · o.holes
  function plate(pts, t, d = 0.003, o = {}) {
    const s = GK.rshape(pts); for (const h of o.holes || []) s.holes.push(GK.rshape(h, new THREE.Path()));
    const e = o.e !== undefined ? o.e : 0.0008, g = new THREE.ExtrudeGeometry(s, { depth: e, bevelEnabled: true, bevelThickness: Math.max(0.0001, (t - e) / 2), bevelSize: d, bevelOffset: -d, bevelSegments: o.bs || 1, curveSegments: o.cs || 5 });
    g.translate(0, 0, -e / 2); g.rotateY(-Math.PI / 2); return o.bs > 1 ? crease(g, 0.5) : flat(g);
  }
  // 부드러운 길: 점 몇 개 → n 개로 고르게
  const path = (pts, n) => new THREE.CatmullRomCurve3(pts.map((p) => new V3(p[0], p[1], p[2])), false, 'centripetal').getPoints(n).map((p) => [p.x, p.y, p.z]);
  const path2 = (pts, n) => path(pts.map(([z, y]) => [0, y, z]), n).map((p) => [p[2], p[1]]);
  // 길을 따라 굵기가 바뀌는 관 (덩굴 · 물줄기): r = 숫자 또는 u → 반지름 · sq: 납작함 [가로, 세로] — 법선은 바로 구함(매끈) · 굵은 끝은 막음
  function tube(P, r, m = 6, o = {}) {
    const n = P.length, t = new V3(), a = new V3(), b = new V3(), q = new THREE.Quaternion(), T0 = new V3(), rf = typeof r === 'function' ? r : () => r, sx = o.sq ? o.sq[0] : 1, sy = o.sq ? o.sq[1] : 1, R = new Float32Array(n * m * 6), rr = new Float32Array(n), cs = [], sn = [];
    for (let k = 0; k < m; k++) { cs.push(Math.cos(k / m * TAU)); sn.push(Math.sin(k / m * TAU)); }
    const ends = [];
    for (let i = 0; i < n; i++) {
      const A = P[i ? i - 1 : 0], B = P[i < n - 1 ? i + 1 : n - 1]; t.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize();
      if (!i) { a.set(0, 1, 0); if (Math.abs(t.y) > 0.9) a.set(1, 0, 0); a.addScaledVector(t, -a.dot(t)).normalize(); } else { q.setFromUnitVectors(T0, t); a.applyQuaternion(q).addScaledVector(t, -a.dot(t)).normalize(); }
      T0.copy(t); b.crossVectors(t, a); const w = rr[i] = Math.max(0.00008, rf(i / (n - 1))); if (!i || i === n - 1) ends.push([t.x, t.y, t.z]);
      for (let k = 0; k < m; k++) { const c = cs[k], s = sn[k], e = (i * m + k) * 6; let nx = a.x * c / sx + b.x * s / sy, ny = a.y * c / sx + b.y * s / sy, nz = a.z * c / sx + b.z * s / sy; const l = Math.hypot(nx, ny, nz) || 1; R[e] = P[i][0] + (a.x * c * sx + b.x * s * sy) * w; R[e + 1] = P[i][1] + (a.y * c * sx + b.y * s * sy) * w; R[e + 2] = P[i][2] + (a.z * c * sx + b.z * s * sy) * w; R[e + 3] = nx / l; R[e + 4] = ny / l; R[e + 5] = nz / l; }
    }
    const c0 = rr[0] > 0.0004, c1 = rr[n - 1] > 0.0004, nt = (n - 1) * m * 2 + (c0 ? m - 2 : 0) + (c1 ? m - 2 : 0), p = new Float32Array(nt * 9), N = new Float32Array(nt * 9); let w = 0;
    const put = (v, nn) => { const e = v * 6; for (let k = 0; k < 3; k++) { p[w + k] = R[e + k]; N[w + k] = nn ? nn[k] : R[e + 3 + k]; } w += 3; };
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < m; k++) { const j = (k + 1) % m, A = i * m + k, B = i * m + j, C = A + m, D = B + m; put(A); put(B); put(C); put(B); put(D); put(C); }
    if (c0) { const nn = ends[0].map((v) => -v); for (let k = 1; k < m - 1; k++) { put(0, nn); put(k + 1, nn); put(k, nn); } } if (c1) { const z = (n - 1) * m, nn = ends[1]; for (let k = 1; k < m - 1; k++) { put(z, nn); put(z + k, nn); put(z + k + 1, nn); } }
    const g = geoOf(p); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.userData.keepN = true; return g;
  }
  // 옆면에 붓으로 그은 선(빛 각인): (z, y) 길 · 굵기 w(u) · 옆면 x(z, y) 또는 숫자 · s = +1 왼쪽 면 / −1 오른쪽 면
  //  sd = 폭 방향 자리 2~3 (빛 셰이더가 가운데를 뜨겁게 · 가장자리를 어둡게)
  function ink(P, w, x, s = 1) {
    const n = P.length, wf = typeof w === 'function' ? w : () => w, xf = typeof x === 'function' ? x : () => x, V = new Float32Array(n * 6), p = new Float32Array((n - 1) * 18), N = new Float32Array((n - 1) * 18), sd = new Float32Array((n - 1) * 6);
    for (let i = 0; i < n; i++) {
      const A = P[i ? i - 1 : 0], B = P[i < n - 1 ? i + 1 : n - 1], dz = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dz, dy) || 1, h = Math.max(0.00006, wf(i / (n - 1)) / 2), nz = -dy / l * h, ny = dz / l * h, az = P[i][0] + nz, ay = P[i][1] + ny, bz = P[i][0] - nz, by = P[i][1] - ny, e = i * 6;
      V[e] = s * xf(az, ay); V[e + 1] = ay; V[e + 2] = az; V[e + 3] = s * xf(bz, by); V[e + 4] = by; V[e + 5] = bz;
    }
    const ord = s > 0 ? [0, 2, 1, 2, 3, 1] : [0, 1, 2, 2, 1, 3]; let o = 0;   // 0 = 앞 a · 1 = 앞 b · 2 = 다음 a · 3 = 다음 b
    for (let i = 0; i < n - 1; i++) for (const c of ord) { const e = i * 6 + c * 3; p[o * 3] = V[e]; p[o * 3 + 1] = V[e + 1]; p[o * 3 + 2] = V[e + 2]; N[o * 3] = s; sd[o] = 2 + (c & 1); o++; }
    const g = geoOf(p); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('sd', new THREE.BufferAttribute(sd, 1)); g.userData.keepN = true; return g;
  }
  // 붓끝처럼 양 끝이 가는 굵기
  const nib = (w, a = 0.25, b = 0.6) => (u) => w * Math.min(1, u / a) * Math.pow(Math.max(0, Math.min(1, (1 - u) / b)), 0.8) + 0.00012;
  // 옆면에 붙은 채운 모양 (잎 · 꽃잎 · 물방울): (z, y) 다각형
  function patch(pts, x, s = 1) { const g = new THREE.ShapeGeometry(GK.rshape(pts), 5); g.rotateY(-Math.PI / 2); if (s > 0) { const p = g.toNonIndexed().attributes.position.array; for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const v = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = v; } const q = flat(geoOf(p)); q.translate(x, 0, 0); return q; } g.translate(-x, 0, 0); return flat(g); }
  // 총열을 감는 나선 길: z0→z1 · 반지름 r(u) · 감는 수 t · 시작 각 a0
  const helix = (z0, z1, r, t, a0, yc, n) => { const o = [], rf = typeof r === 'function' ? r : () => r; for (let i = 0; i <= n; i++) { const u = i / n, a = a0 + u * t * TAU, R = rf(u); o.push([Math.cos(a) * R, yc + Math.sin(a) * R, z0 + (z1 - z0) * u]); } return o; };
  // 선반 깎기(각진 총열은 m 을 6 · 8 로 · f = 각지게)
  function lathe(prof, m, y = 0, f = false) { const g = new THREE.LatheGeometry(prof.map((p) => new THREE.Vector2(Math.max(p[1], 1e-5), p[0])), m); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI / m); g.translate(0, y, 0); return f ? flat(g) : crease(g, 0.6); }
  return { geoOf, crease, flat, rings, spline, loft, at, oval, plate, path, path2, tube, ink, nib, patch, helix, lathe };
})();
