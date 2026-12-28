// ============================================================
// 10_hud_reticle.js — 조준경 속 조준선 (v44.6 새로 그림 · 10_hud.js 가 부름)
//  · 배율 조준경(#scopeRet) = 유리에 새긴 검은 선 + 불 켜진 붉은 부분 / 홀로그램(#reticle) = 레이저 알갱이로 맺힌 원 · 점 / 레드닷은 예전 그대로
//  · 모두 기기 화소로 그림: 가는 선 · 눈금은 화소에 딱 맞춰 칠하고(번짐 없음) 캔버스 짝 · 홀도 화면에 맞춤 → 휴대폰(3.5배 화소)에서도 또렷
//  · 층: ① 새긴 선(INK) ② 그 가장자리에 맺힌 옅은 빛(어두운 곳에서도 선이 보임) ③ 붉은 불빛 — 가운데 가까운 검은 선에는 붉은 기가 스밈
//  · 단위: R 렌즈 반지름 · k 선 굵기 · F 1 라디안의 화소 수 (모두 기기 화소). 1밀 = F/1000 = 100m 에서 10cm — 옆 눈금 · 거리 재기 곡선은 진짜 크기
//  · marks(최소 간격, 시작) = 지금 든 총의 실제 탄낙(06_ballistics.js)에서 계산한 거리 눈금 [아래로 화소, 백 m]
// ============================================================
const Reticle = (() => {
  const INK = 'rgba(6,6,8,0.97)', RED = '#ff1f0e', MAN = 1.8;   // MAN = 사람 키(m) — 거리 재기 눈금
  const SIDES = [[1, 0], [-1, 0]], TBAR = [[1, 0], [-1, 0], [0, 1]], ARMS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const dpr = (max) => Math.min(max, Math.max(1, window.devicePixelRatio || 1));
  // 캔버스 크기(기기 화소): 화면과 짝 · 홀을 맞춰 가운데 정렬해도 반 화소 어긋나지 않게
  function fit(cv, S, d) {
    const q = (full) => { const n = Math.ceil(S * d); return (Math.round(full * d) - n) % 2 ? n + 1 : n; }, w = q(innerWidth), h = q(innerHeight);
    cv.width = w; cv.height = h; cv.style.width = w / d + 'px'; cv.style.height = h / d + 'px'; cv._hw = w / d / 2; cv._hh = h / d / 2; return [w, h];
  }
  const layer = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  // ---------- 새긴 선 도구 (원점 = 조준점) ----------
  function pen(c, X0, Y0, d) {
    const px = (w) => Math.max(1, Math.round(w)), sx = (v) => Math.round(X0 + v) - X0, sy = (v) => Math.round(Y0 + v) - Y0;
    const H = (x0, x1, y, w) => { w = px(w); const a = sx(Math.min(x0, x1)), b = sx(Math.max(x0, x1)); c.fillRect(a, sy(y - w / 2), Math.max(1, b - a), w); };
    const V = (x, y0, y1, w) => { w = px(w); const a = sy(Math.min(y0, y1)), b = sy(Math.max(y0, y1)); c.fillRect(sx(x - w / 2), a, w, Math.max(1, b - a)); };
    const at = (dx, dy, t, s) => [dx * t - dy * s, dy * t + dx * s];
    return { H, V,
      seg: (dx, dy, a, b, w) => (dx ? H(dx * a, dx * b, 0, w) : V(0, dy * a, dy * b, w)),                       // 팔을 따라 가는 선
      tick: (dx, dy, t, l, w, o = -l) => (dx ? V(dx * t, o, l, w) : H(o, l, dy * t, w)),                        // 팔에 직각인 눈금 (o ~ l)
      // 굵은 기둥: 가운데 쪽 끝은 가는 선 굵기에서 시작해 뾰족하게 굵어짐
      post(dx, dy, a, b, w0, w1, tip) { c.beginPath(); [[a, -w0 / 2], [a + tip, -w1 / 2], [b, -w1 / 2], [b, w1 / 2], [a + tip, w1 / 2], [a, w0 / 2]].forEach(([t, s], i) => c[i ? 'lineTo' : 'moveTo'](...at(dx, dy, t, s))); c.fill(); },
      // 속이 빈 기둥 (정밀 조준경)
      hollow(dx, dy, a, b, w, t, tip) { c.lineWidth = px(t); c.lineJoin = 'miter'; c.beginPath(); [[b, -w / 2], [a + tip, -w / 2], [a, 0], [a + tip, w / 2], [b, w / 2]].forEach(([p, s], i) => c[i ? 'lineTo' : 'moveTo'](...at(dx, dy, p, s))); c.stroke(); },
      dot(x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); },
      text(s, x, y, al, size) { c.font = '600 ' + Math.round(Math.max(8.5 * d, size)) + 'px "Saira Condensed", "Arial Narrow", Arial, sans-serif'; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(s, x, y + 0.5); } };
  }
  // 불빛 모양 목록 { p: Path2D, w: 선 굵기(없으면 채움) }
  const arc = (r, a0, a1) => { const p = new Path2D(); p.arc(0, 0, r, a0, a1); return p; }, line = (...q) => { const p = new Path2D(); q.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); return p; }, disc = (r) => ({ p: arc(r, 0, TAU), r });
  function light(c, L, k) {
    const put = (col, f = 1) => { c.fillStyle = c.strokeStyle = col; for (const o of L) if (o.w) { c.lineWidth = o.w * f; c.stroke(o.p); } else c.fill(o.p); };
    c.save(); c.lineJoin = 'miter'; c.lineCap = 'butt';
    c.strokeStyle = 'rgba(16,2,0,0.5)'; for (const o of L) { c.lineWidth = (o.w || 0) + 1.5 * k; c.stroke(o.p); }   // 새긴 홈의 어두운 테 — 밝은 하늘 · 눈밭에서도 붉은빛이 또렷
    c.shadowColor = 'rgba(255,34,10,0.6)'; c.shadowBlur = 8 * k; put(RED); c.shadowColor = 'rgba(255,58,26,0.85)'; c.shadowBlur = 2.2 * k; put(RED); c.shadowBlur = 0;
    c.strokeStyle = 'rgba(255,118,78,0.5)'; for (const o of L) if (o.w) { c.lineWidth = o.w * 0.3; c.stroke(o.p); }   // 밝은 심
    for (const o of L) if (o.r) { const g = c.createRadialGradient(0, 0, 0, 0, 0, o.r); g.addColorStop(0, 'rgba(255,190,160,0.95)'); g.addColorStop(0.7, 'rgba(255,90,56,0.4)'); g.addColorStop(1, 'rgba(255,40,20,0)'); c.fillStyle = g; c.fill(o.p); }
    c.restore();
  }

  // ---------- 조준경마다 ----------
  const DRAW = {
    // 2배 (가까운 거리): 네 조각 붉은 원 + 안쪽 짧은 침 + 점 · 옆 10밀 눈금 · 뾰족한 기둥 셋(위는 비움)
    x2({ P, R, k, E, F, lit }) {
      for (const [dx, dy] of TBAR) { P.seg(dx, dy, R * 0.2, R * 0.6, k); P.post(dx, dy, R * 0.52, E, 1.2 * k, 5.6 * k, R * 0.16); }
      for (const [dx, dy] of SIDES) for (let i = 1; F * 0.01 * i < R * 0.5; i++) if (F * 0.01 * i > R * 0.215) P.tick(dx, dy, F * 0.01 * i, R * (i % 5 ? 0.012 : 0.026), k);
      const r = R * 0.155, g = 0.2; for (let i = 0; i < 4; i++) lit.push({ p: arc(r, i * Math.PI / 2 + g, (i + 1) * Math.PI / 2 - g), w: 2.4 * k });
      for (const [dx, dy] of TBAR) lit.push({ p: line([dx * r * 0.66, dy * r * 0.66], [dx * r * 1.06, dy * r * 1.06]), w: 1.6 * k });
      lit.push(disc(2.1 * k));
    },
    // 3배 (프리즘): 붉은 말굽 + 점 · 말굽 아래로 거리 눈금 사다리 · 옆 5밀 눈금 · 기둥 셋
    x3({ P, R, k, E, F, lit, marks }) {
      const r = R * 0.112;
      for (const [dx, dy] of TBAR) { P.seg(dx, dy, dy ? R * 0.022 : r * 1.42, R * 0.66, k); P.post(dx, dy, R * 0.58, E, 1.2 * k, 6 * k, R * 0.16); }
      for (const [dx, dy] of SIDES) for (let i = 1, t; (t = F * 0.005 * i) < R * 0.565; i++) if (t > r * 1.6) P.tick(dx, dy, t, R * (i % 2 ? 0.011 : i % 4 ? 0.02 : 0.03), k);
      marks(4.4 * k, 3 * k).forEach(([y, n], i) => { const w = Math.max(3 * k, R * (0.036 - i * 0.004)), s = i % 2 ? -1 : 1; P.H(-w, w, y, 1.1 * k); P.text(n, s * (w + 2.4 * k), y, s > 0 ? 'left' : 'right', 10 * k); });
      const o = 1.0; lit.push({ p: arc(r, Math.PI / 2 + o, Math.PI * 2.5 - o), w: 3 * k }); for (const [dx, dy] of SIDES) lit.push({ p: line([dx * r, dy * r], [dx * r * 1.34, dy * r * 1.34]), w: 1.7 * k }); lit.push(disc(1.9 * k));
    },
    // 4배 (야전): 속이 빈 붉은 쐐기(끝 = 조준점) · 거리 눈금 사다리 · 왼쪽 아래 거리 재기 곡선(발을 바닥 선에, 머리가 닿는 숫자 = 백 m) · 옆 5밀 눈금
    x4({ c, P, R, k, E, F, lit, marks }) {
      const h = R * 0.056, w = R * 0.05, t = 2.7 * k;
      for (const [dx, dy] of TBAR) { P.seg(dx, dy, dy ? h * 1.15 : R * 0.085, R * 0.66, k); P.post(dx, dy, R * 0.6, E, 1.2 * k, 6.4 * k, R * 0.15); }
      for (const [dx, dy] of SIDES) for (let i = 1, q; (q = F * 0.005 * i) < R * 0.585; i++) if (q > R * 0.1) { const l = R * (i % 2 ? 0.012 : 0.026); P.tick(dx, dy, q, i % 2 ? l : l, k, i % 2 ? 0 : -l); }
      marks(4.6 * k, h + 1.6 * k).forEach(([y, n], i) => { const q = Math.max(3.4 * k, R * (0.05 - i * 0.007)), s = i % 2 ? 1 : -1; P.H(-q, q, y, 1.1 * k); P.text(n, s * (q + 2.4 * k), y, s > 0 ? 'left' : 'right', 10 * k); });
      // 거리 재기: 바닥 선에서 위 곡선까지 = 그 거리에 선 사람 키
      const x0 = -R * 0.6, x1 = -R * 0.2, y0 = R * 0.42, X = (m) => x0 + (x1 - x0) * Math.log(m / 100) / Math.log(4), Y = (m) => y0 - MAN / m * F;
      P.H(x0, x1 + R * 0.02, y0, k); c.lineWidth = 1.1 * k; c.strokeStyle = INK; c.beginPath(); for (let m = 100; m <= 400; m += 10) c[m > 100 ? 'lineTo' : 'moveTo'](X(m), Y(m)); c.stroke();
      for (const m of [100, 200, 300, 400]) { P.V(X(m), Y(m) - 2.4 * k, Y(m) + 1.2 * k, k); P.text(String(m / 100), X(m), Y(m) - 7.5 * k, 'center', 10 * k); }
      for (const m of [150, 250, 350]) P.V(X(m), Y(m) - 1.4 * k, Y(m), k);
      lit.push({ p: line([-w, h], [0, 0], [w, h], [w - t * 0.95, h], [0, t * 1.42], [-w + t * 0.95, h], [-w, h], [0, 0]) });
    },
    // 6배 (밀 도트): 뾰족한 기둥 넷 · 끊긴 가는 십자 · 5밀 점 + 사이 눈금 · 10밀 숫자 · 아래 거리 눈금 · 떠 있는 붉은 점
    x6({ P, R, k, E, F, lit, marks }) {
      for (const [dx, dy] of ARMS) {
        P.seg(dx, dy, R * 0.032, R * 0.56, k); P.post(dx, dy, R * 0.5, E, 1.2 * k, (dy < 0 ? 4.4 : 7) * k, R * 0.12); if (dy > 0) continue;
        for (let i = 1, t; (t = F * 0.0025 * i) < R * 0.49; i++) { const [x, y] = [dx * t, dy * t]; if (i % 2) { if (dx && t > R * 0.05) P.tick(dx, dy, t, R * 0.011, 0.8 * k); } else P.dot(x, y, (i % 4 ? 1.75 : 2.3) * k); if (i % 4 === 0 && dx) P.text(String(i / 4 * 10), x, y - R * 0.05, 'center', 9.5 * k); }
      }
      marks(6.4 * k, R * 0.04).forEach(([y, n], i) => { const w = R * Math.max(0.022, 0.044 - i * 0.004), s = i % 2 ? -1 : 1; P.H(-w, w, y, 1.1 * k); P.text(n, s * (w + 3 * k), y, s > 0 ? 'left' : 'right', 10.5 * k); });
      lit.push(disc(2.1 * k));
    },
    // 8배 (정밀 나무): 속이 빈 기둥 셋 · 2밀 눈금 + 10밀 숫자 · 거리 눈금마다 넓어지는 바람 점 · 가운데 십자가 붉게 켜짐
    x8({ P, R, k, E, F, lit, marks }) {
      const u = F * 0.002, g = R * 0.022, on = u * 5.4, dn = Math.max(g * 1.6, u * 1.6);
      for (const [dx, dy] of ARMS) {
        const e = dy < 0 ? 0.52 : 0.7; P.seg(dx, dy, dy > 0 ? dn : on, R * e, 0.9 * k); if (dy < 0) P.post(dx, dy, R * 0.52, E, k, 3 * k, R * 0.1); else P.hollow(dx, dy, R * 0.7, E, 6.4 * k, 1.2 * k, R * 0.045);
        if (dy > 0) continue;
        for (let i = 1; u * i < R * (dy ? 0.42 : 0.68); i++) { const t = u * i, big = !(i % 5); if (t > g * 1.4) dx && big ? P.V(dx * t, -R * 0.032, R * 0.004, 1.1 * k) : P.tick(dx, dy, t, R * (big ? 0.03 : 0.012), (big ? 1.1 : 0.8) * k); if (big) dx ? P.text(String(i * 2), dx * t, -R * 0.056, 'center', 9.5 * k) : P.text(String(i * 2), R * 0.05, dy * t, 'left', 9.5 * k); }
      }
      marks(7.4 * k, R * 0.032).forEach(([y, n], i) => {
        const w = R * 0.018, m = i + 2; P.H(-w, w, y, k);
        for (const s of [-1, 1]) { for (let j = 1; j <= m; j++) { const x = s * u * 2 * j; if (j === m) { P.H(x - 2.2 * k, x + 2.2 * k, y, k); P.V(x, y - 2.2 * k, y + 2.2 * k, k); } else P.dot(x, y, 1.05 * k); } P.text(n, s * (u * 2 * m + 5 * k), y, s > 0 ? 'left' : 'right', 10 * k); }
      });
      for (const [dx, dy] of ARMS) { const e = dy > 0 ? dn : on; lit.push({ p: line([dx * g, dy * g], [dx * e, dy * e]), w: 1.3 * k }); } lit.push(disc(1.5 * k));
    },
    // Win94 (고전): 길고 뾰족한 쇠 기둥 넷 + 가는 철사 십자 · 아래 짧은 거리 철사 셋 (불빛 없음)
    w94({ P, R, k, E, marks }) {
      for (const [dx, dy] of ARMS) { P.seg(dx, dy, 0, R * 0.5, k); P.post(dx, dy, R * 0.26, E, 1.1 * k, 7.6 * k, R * 0.3); }
      marks(4.6 * k, 3 * k).slice(0, 3).forEach(([y], i) => P.H(-R * (0.05 - i * 0.012), R * (0.05 - i * 0.012), y, k));
    },
  };
  function scope(cv, key, R0, id, zoom) {
    const d = dpr(4), [W, Hh] = fit(cv, R0 * 2.5, d), R = R0 * d, k = Math.max(0.75, R0 / 300) * d, F = innerHeight * d / 2 / Math.tan(magFov(78, zoom) * DEG / 2);
    const mx = ITEMS[id] && ITEMS[id].range ? ITEMS[id].range * 2.4 : 600;
    const marks = (gap, from = 0) => { const o = []; let last = from - gap; for (const n of [2, 3, 4, 5, 6, 7, 8, 10]) { const y = Bal.hold(id, n * 100) / (n * 100) * F; if (n * 100 > mx || y > R * 0.82) break; if (y < from || y - last < gap) continue; o.push([y, String(n)]); last = y; } return o; };
    // 가는 선이 화소에 딱 앉는 가운데 (반 화소 안)
    const f = Math.max(1, Math.round(k)), X0 = Math.round(W / 2 - f / 2) + f / 2, Y0 = Math.round(Hh / 2 - f / 2) + f / 2;
    const A = layer(W, Hh), a = A.getContext('2d'), lit = []; a.translate(X0, Y0); a.fillStyle = a.strokeStyle = INK;
    (DRAW[key] || DRAW.x4)({ c: a, P: pen(a, X0, Y0, d), R, k, E: R * 1.2, F, lit, marks });
    if (lit.length) { a.globalCompositeOperation = 'source-atop'; const g = a.createRadialGradient(0, 0, 0, 0, 0, R * 0.2); g.addColorStop(0, 'rgba(190,18,4,0.85)'); g.addColorStop(0.5, 'rgba(130,12,4,0.45)'); g.addColorStop(1, 'rgba(90,8,4,0)'); a.fillStyle = g; a.fillRect(-R, -R, R * 2, R * 2); }
    const B = layer(W, Hh), b = B.getContext('2d'); b.drawImage(A, 0, 0); b.globalCompositeOperation = 'source-in'; b.fillStyle = '#dfe6ea'; b.fillRect(0, 0, W, Hh);
    const c = cv.getContext('2d'), e = Math.max(1, Math.round(0.5 * d)); c.clearRect(0, 0, W, Hh); c.globalAlpha = 0.26; c.drawImage(B, e, e); c.globalAlpha = 1; c.drawImage(A, 0, 0);
    if (lit.length) { c.translate(X0, Y0); light(c, lit, k); c.setTransform(1, 0, 0, 1, 0, 0); }
  }
  // 렌즈 원으로 자르기: 조준경이 흔들리면 자르는 원만 움직임 (조준선은 늘 탄착점)
  function clip(cv) {
    const z = Scope.S, st = 'circle(' + (z.ry * innerHeight / 2 * 0.985).toFixed(1) + 'px at ' + (cv._hw + z.cx * innerWidth / 2).toFixed(1) + 'px ' + (cv._hh - z.cy * innerHeight / 2).toFixed(1) + 'px)';
    if (cv._clip !== st) cv.style.clipPath = cv._clip = st;
  }

  // ---------- 레드닷 (v38 그대로): 또렷한 점 하나(번짐 + 뜨거운 가운데) ----------
  function red(cv) {
    const d = dpr(2), H = innerHeight, S = Math.round(Math.max(110, H * 0.2)); cv.width = cv.height = Math.round(S * d); cv.style.width = cv.style.height = S + 'px';
    const c = cv.getContext('2d'), x = S / 2, y = S / 2, k = Math.max(0.8, H / 720), r = 2.5 * k; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, S, S);
    const bl = c.createRadialGradient(x, y, 0, x, y, r * 4.5); bl.addColorStop(0, 'rgba(255,70,40,0.5)'); bl.addColorStop(0.35, 'rgba(255,40,25,0.16)'); bl.addColorStop(1, 'rgba(255,30,20,0)');
    c.fillStyle = bl; c.beginPath(); c.arc(x, y, r * 4.5, 0, TAU); c.fill();
    c.shadowColor = 'rgba(255,40,25,0.95)'; c.shadowBlur = 4 * k; c.fillStyle = '#ff2b1c'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.shadowBlur = 0; c.fillStyle = 'rgba(255,214,190,0.95)'; c.beginPath(); c.arc(x, y, r * 0.42, 0, TAU); c.fill();
  }
  // ---------- 홀로그램: 가는 원 + 바깥 네 눈금 + 작은 점 — 레이저 무늬(밝고 어두운 알갱이)로 맺히고, 눈이 움직이면 알갱이가 반짝임 ----------
  const HO = { f: [], i: 0, t: 0, q: 0 };
  function holoFrame(W, Hh, R, k, d, seed) {
    const cv = layer(W, Hh), c = cv.getContext('2d'), rnd = mulberry32(seed), gs = () => (rnd() + rnd() + rnd() - 1.5) / 1.5, w = 1.6 * k, r = 1.75 * k, g = Math.max(1, d * 0.5); c.translate(W / 2, Hh / 2); c.lineCap = 'round';
    const ring = new Path2D(); ring.arc(0, 0, R, 0, TAU); for (const [dx, dy] of ARMS) { ring.moveTo(dx * R, dy * R); ring.lineTo(dx * R * 1.25, dy * R * 1.25); }
    c.strokeStyle = 'rgba(20,2,0,0.3)'; c.lineWidth = w + 1.4 * k; c.stroke(ring); c.fillStyle = 'rgba(20,2,0,0.3)'; c.beginPath(); c.arc(0, 0, r + 0.7 * k, 0, TAU); c.fill();
    c.shadowColor = 'rgba(255,36,14,0.75)'; c.shadowBlur = 7 * k; c.strokeStyle = c.fillStyle = 'rgba(255,30,12,0.95)'; c.lineWidth = w; c.stroke(ring); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.shadowBlur = 0;
    // 알갱이: 밝은 것(간섭으로 밝아진 곳) · 지워진 것(어두워진 곳)
    const grain = (x, y) => { const t = rnd(); if (t < 0.3) { c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,' + (0.25 + rnd() * 0.45).toFixed(2) + ')'; } else { c.globalCompositeOperation = 'source-over'; c.fillStyle = (t < 0.88 ? 'rgba(255,72,40,' : 'rgba(255,188,156,') + (0.35 + rnd() * 0.6).toFixed(2) + ')'; } const s = g * (0.8 + rnd() * 0.7); c.fillRect(x - s / 2, y - s / 2, s, s); };
    for (let i = Math.round(R * TAU / g * 1.5); i > 0; i--) { const a = rnd() * TAU, q = R + gs() * w * 0.62; grain(Math.cos(a) * q, Math.sin(a) * q); }
    for (const [dx, dy] of ARMS) for (let i = Math.round(R * 0.25 / g * 1.5); i > 0; i--) { const t = R * (1 + rnd() * 0.27), s = gs() * w * 0.6; grain(dx * t - dy * s, dy * t + dx * s); }
    c.globalCompositeOperation = 'source-over'; for (let i = 0; i < 90; i++) { const a = rnd() * TAU, q = R * (0.72 + Math.abs(gs()) * 0.95); c.fillStyle = 'rgba(255,64,36,' + (0.06 + rnd() * 0.16).toFixed(2) + ')'; c.fillRect(Math.cos(a) * q, Math.sin(a) * q, g, g); }   // 둘레에 흩어진 빛
    const cg = c.createRadialGradient(0, 0, 0, 0, 0, r); cg.addColorStop(0, 'rgba(255,206,180,0.95)'); cg.addColorStop(1, 'rgba(255,60,34,0)'); c.fillStyle = cg; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    return cv;
  }
  function holo(cv) {
    const d = dpr(4), H = innerHeight, R = Math.max(12.5, H * 0.029), k = Math.max(0.8, H / 720) * d, [W, Hh] = fit(cv, R * 3.8, d); HO.f = []; for (let i = 0; i < 5; i++) HO.f.push(holoFrame(W, Hh, R * d, k, d, 4117 + i * 97)); HO.t = 0; shimmer(cv);
  }
  // 알갱이 반짝임: 시선이 움직이면 빠르게, 가만히 있으면 천천히 (작은 캔버스에 미리 그린 다섯 장을 바꿔 붙임)
  function shimmer(cv) {
    const now = performance.now(), Q = G.camera.quaternion, q = Q.x * 3 + Q.y * 5 + Q.z * 7 + Q.w, mv = Math.abs(q - HO.q) > 2e-4; if (HO.t && now - HO.t < (mv ? 60 : 210)) return;
    HO.t = now; HO.q = q; HO.i = (HO.i + 1) % HO.f.length; const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(HO.f[HO.i], 0, 0);
  }
  const dot = (cv, key) => (key === 'holo' ? holo(cv) : red(cv));
  return { scope, clip, dot, shimmer };
})();
