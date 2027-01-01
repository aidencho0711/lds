// ============================================================
// 05_models_gskin_ny.js — 새해 모음 「첫 해」(상자 ny27) 총기 스킨 11종 (모두 자체 디자인 · 한국 전통 무늬)
//  · 희귀 = 색동 · 한지 · 까치 · 초희귀 = 방패연 · 복주머니 · 슈퍼레어 = 단청 · 나전칠기(보는 각도에 따라 자개 빛 — 빛 모드 54)
//  · 울트라레어 = 불꽃놀이 밤하늘(불꽃이 차례로 피고 지는 빛 — 모드 55 · 신기전 로켓 부속품)
//  · EXCLUSIVE(d.xm · d.ny · 번호 N1~N3): FIRST LIGHT(M16A4 · 모드 56) · RED RAM(S12K · 모드 57) · MIDNIGHT BELL(M24 · 모드 58)
//    대기 빛 · 살펴보기 · 사격 · 재장전 연출은 GunSkin.EXT[fx.kind] 로 등록 (05_models_gskin.js 가 부름) · 처치 효과는 05_models_gskinfx_ny.js
//  · 무늬는 옆면에서 u = 총 길이, v = 높이 (한쪽 면은 좌우가 뒤집혀 보이므로 글자를 쓰지 않음)
// ============================================================
const NyGun = (() => {
  const cv = (W, H = W) => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const black = (S = 8) => { const c = cv(S), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, S, S); return c; };
  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const R2 = () => Math.random();
  // 이어 붙는 아홉 벌 (가까이 걸치지 않는 벌은 건너뜀)
  const wrap = (S, x, y, r, fn) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) if (x + dx + r > 0 && x + dx - r < S && y + dy + r > 0 && y + dy - r < S) fn(x + dx, y + dy); };
  function vnoise(rng, N) {
    const v = []; for (let i = 0; i < N * N; i++) v.push(rng());
    return (x, y) => { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, X0 = ((x0 % N) + N) % N, Y0 = ((y0 % N) + N) % N, X1 = (X0 + 1) % N, Y1 = (Y0 + 1) % N, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return lerp(lerp(v[Y0 * N + X0], v[Y0 * N + X1], sx), lerp(v[Y1 * N + X0], v[Y1 * N + X1], sx), sy); };
  }
  // 그림판 셋: c 색 · h 높이(회색 — 돋을새김) · g 빛. at(x, y, r, fn): fn(ctx, 어느 판) 을 이어 붙게
  function sheet(S, base, glow) {
    const a = cv(S), hc = cv(S), gc = glow ? black(S) : null, c = a.getContext('2d'), h = hc.getContext('2d'), g = gc && gc.getContext('2d');
    c.fillStyle = base; c.fillRect(0, 0, S, S); h.fillStyle = '#808080'; h.fillRect(0, 0, S, S);
    for (const x of [c, h, g]) if (x) { x.lineCap = 'round'; x.lineJoin = 'round'; }
    const Z = {
      S, a, c, h, g,
      on(ctx, x, y, r, fn, rot = 0, k = 1) { wrap(S, x, y, r * 1.5, (X, Y) => { ctx.save(); ctx.translate(X, Y); if (rot) ctx.rotate(rot); if (k !== 1) ctx.scale(k, k); fn(ctx); ctx.restore(); }); },
      both(x, y, r, fn, rot, k) { Z.on(c, x, y, r, (q) => fn(q, 0), rot, k); Z.on(h, x, y, r, (q) => fn(q, 1), rot, k); if (g) Z.on(g, x, y, r, (q) => fn(q, 2), rot, k); },
      // 높이 → 빛·그늘 (왼쪽 위에서 비춤) + 픽셀마다 결(fn(x, y) → 곱)
      done(k = 1.2, fn) {
        const A = c.getImageData(0, 0, S, S), H = h.getImageData(0, 0, S, S).data, d = A.data, at = (x, y) => H[(((y + S) % S) * S + ((x + S) % S)) * 4];
        for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
          const i = (y * S + x) * 4, s = ((at(x - 1, y) - at(x + 1, y)) * 0.6 + (at(x, y - 1) - at(x, y + 1))) / 255 * k, m = (1 - clamp(s, -0.55, 0.75)) * (fn ? fn(x, y) : 1);
          const hi = s < 0 ? -s * 60 : 0; d[i] = d[i] * m + hi; d[i + 1] = d[i + 1] * m + hi; d[i + 2] = d[i + 2] * m + hi * 0.8;
        }
        c.putImageData(A, 0, 0); return { alb: a, glow: gc || black() };
      },
    };
    return Z;
  }
  const circ = (q, x, y, r, col) => { q.fillStyle = col; q.beginPath(); q.arc(x, y, r, 0, TAU); q.fill(); };
  const poly = (q, P, col) => { q.fillStyle = col; q.beginPath(); P.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); q.fill(); };
  const line = (q, P, col, w, close) => { q.strokeStyle = col; q.lineWidth = w; q.beginPath(); P.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); if (close) q.closePath(); q.stroke(); };
  const arcs = (q, x, y, r, a0, a1, col, w) => { q.strokeStyle = col; q.lineWidth = w; q.beginPath(); q.arc(x, y, r, a0, a1); q.stroke(); };
  // 꽃 (잎 n장 · 가운데)
  const bloom = (q, r, n, col, mid, edge) => { for (let i = 0; i < n; i++) { q.save(); q.rotate(i / n * TAU); q.fillStyle = col; q.beginPath(); q.moveTo(0, 0); q.bezierCurveTo(-r * 0.52, -r * 0.38, -r * 0.42, -r * 1.02, 0, -r * 0.94); q.bezierCurveTo(r * 0.42, -r * 1.02, r * 0.52, -r * 0.38, 0, 0); q.fill(); if (edge) { q.strokeStyle = edge; q.lineWidth = Math.max(0.8, r * 0.07); q.stroke(); } q.restore(); } if (mid) circ(q, 0, 0, r * 0.26, mid); };
  // 구름 (여의두 셋 + 꼬리)
  const cloud = (q, r, col, edge, w) => { q.beginPath(); q.moveTo(-r * 1.5, r * 0.42); q.quadraticCurveTo(-r * 1.1, r * 0.1, -r * 0.82, r * 0.16); q.arc(-r * 0.5, -r * 0.08, r * 0.4, Math.PI * 0.85, Math.PI * 1.75); q.arc(r * 0.06, -r * 0.34, r * 0.46, Math.PI * 1.1, Math.PI * 1.95); q.arc(r * 0.68, -r * 0.02, r * 0.4, Math.PI * 1.35, Math.PI * 0.45); q.quadraticCurveTo(0, r * 0.3, -r * 1.5, r * 0.42); q.closePath(); if (col) { q.fillStyle = col; q.fill(); } if (edge) { q.strokeStyle = edge; q.lineWidth = w; q.stroke(); } };
  // 소용돌이 (양털 · 뿔 · 넝쿨)
  const spiral = (q, r, turns, col, w, dir = 1, a0 = 0) => { q.strokeStyle = col; q.lineWidth = w; q.beginPath(); const n = Math.ceil(turns * 18); for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + dir * t * turns * TAU, R = r * (1 - 0.88 * t); i ? q.lineTo(Math.cos(a) * R, Math.sin(a) * R) : q.moveTo(Math.cos(a) * R, Math.sin(a) * R); } q.stroke(); };

  // ---------- 무늬 ----------
  const PAT2 = {
    // 색동: 총 길이를 따라 이어 붙인 비단 띠 — 띠마다 명주 결, 이음매의 상침 땀, 하나 걸러 금박 꽃 · 매듭
    nysaek_g(S, pal, rng) {
      const Z = sheet(S, pal[0]), { c, h } = Z, N = 16, w = S / N, seq = [0, 1, 2, 3, 4, 5, 6, 3, 0, 4, 1, 3, 2, 5, 6, 3];
      for (let i = 0; i < N; i++) {
        const x = i * w, col = pal[seq[i]], gr = c.createLinearGradient(x, 0, x + w, 0), [r, g, b] = rgb(col), d = (k) => `rgb(${Math.min(255, r * k) | 0},${Math.min(255, g * k) | 0},${Math.min(255, b * k) | 0})`;
        gr.addColorStop(0, d(0.74)); gr.addColorStop(0.16, d(1)); gr.addColorStop(0.55, d(1.12)); gr.addColorStop(0.9, d(0.96)); gr.addColorStop(1, d(0.7)); c.fillStyle = gr; c.fillRect(x, 0, w + 0.5, S);
        const hg = h.createLinearGradient(x, 0, x + w, 0); hg.addColorStop(0, '#303030'); hg.addColorStop(0.18, '#8a8a8a'); hg.addColorStop(0.5, '#a0a0a0'); hg.addColorStop(0.85, '#8a8a8a'); hg.addColorStop(1, '#303030'); h.fillStyle = hg; h.fillRect(x, 0, w + 0.5, S);
        c.fillStyle = seq[i] === 3 ? 'rgba(180,60,50,0.55)' : 'rgba(255,246,226,0.62)'; for (let y = 0; y < S; y += S / 48) c.fillRect(x + w * 0.1, y, Math.max(1, S / 300), S / 90);   // 상침
        const gold = seq[i] === 3 || seq[i] === 1 ? '#b8352e' : '#f1d58a', off = (i % 4 < 2) ? 0 : 0.5;
        for (let j = 0; j < 8; j++) { const cx = x + w * 0.56, cy = (j + off) * S / 8; Z.both(cx, cy, w, (q, k) => { const k0 = k ? '#d8d8d8' : gold; if (i % 2) { bloom(q, w * 0.3, 5, k0, k ? '#808080' : col); } else { line(q, [[0, -w * 0.28], [w * 0.2, 0], [0, w * 0.28], [-w * 0.2, 0]], k0, w * 0.055, true); circ(q, 0, 0, w * 0.06, k0); } }); }
      }
      return Z.done(1.5, (x, y) => 0.93 + 0.07 * (y & 1) + 0.05 * Math.sin(x * 2.1 + y * 0.2));
    },
    // 한지: 닥 섬유가 비치는 미색 종이에 먹으로 번진 산과 홍매 가지 · 붉은 낙관
    nyhanji(S, pal, rng) {
      const Z = sheet(S, pal[0]), { c, h } = Z, n = vnoise(rng, 6), n2 = vnoise(rng, 24);
      // 먼 산 (먹 번짐: 봉우리 윤곽은 짙고 아래로 풀림)
      for (let b = 0; b < 4; b++) {
        const y0 = S * (0.13 + b * 0.25), ph = rng() * 9, P = []; for (let x = -4; x <= S + 4; x += 4) { const t = x / S * TAU; P.push([x, y0 + S * 0.05 * (Math.sin(t * 2 + ph) + 0.6 * Math.sin(t * 5 + ph * 2) + 0.3 * Math.sin(t * 11 + ph))]); }
        for (const [o, al] of [[0, 0.62], [S * 0.035, 0.36]]) { const gr = c.createLinearGradient(0, y0 - S * 0.07 + o, 0, y0 + S * 0.14 + o); gr.addColorStop(0, `rgba(40,46,58,${al + 0.16})`); gr.addColorStop(0.45, `rgba(40,46,58,${al * 0.5})`); gr.addColorStop(1, 'rgba(40,46,58,0)'); c.fillStyle = gr; c.beginPath(); c.moveTo(-4, y0 + S * 0.16 + o); for (const [x, y] of P) c.lineTo(x, y + o * 1.2); c.lineTo(S + 4, y0 + S * 0.16 + o); c.fill(); }
      }
      // 홍매 가지: 마디 지며 꺾이는 붓질 + 꽃
      const branch = (x, y, a, len, w) => {
        for (let i = 0; i < len; i++) {
          const L = S * 0.05, nx = x + Math.cos(a) * L, ny = y + Math.sin(a) * L, x0 = x, y0 = y, ww = w;
          Z.both(x0, y0, L * 2, (q, k) => line(q, [[0, 0], [nx - x0, ny - y0]], k ? '#9c9c9c' : pal[1], ww)); circ(c, ((nx % S) + S) % S, ((ny % S) + S) % S, ww * 0.62, pal[1]);
          x = nx; y = ny; a += (rng() - 0.5) * 0.9; w *= 0.88;
          if (i > 0 && rng() < 0.55 && w > S / 260) branch(x, y, a + (rng() < 0.5 ? 1 : -1) * (0.6 + rng() * 0.5), Math.ceil((len - i) * 0.6), w * 0.62);
          if (rng() < 0.75) { const fx = x + (rng() - 0.5) * S * 0.04, fy = y + (rng() - 0.5) * S * 0.04, r = S * (0.017 + rng() * 0.012), rt = rng() * TAU, bud = rng() < 0.3; Z.both(fx, fy, r * 1.4, (q, k) => { if (bud) { circ(q, 0, 0, r * 0.45, k ? '#c0c0c0' : pal[2]); return; } bloom(q, r, 5, k ? '#c4c4c4' : pal[2], k ? '#909090' : pal[3], k ? '' : 'rgba(120,16,26,0.7)'); if (!k) for (let j = 0; j < 6; j++) { q.save(); q.rotate(j / 6 * TAU + 0.3); line(q, [[0, -r * 0.2], [0, -r * 0.5]], '#ffe9a0', 1); q.restore(); } }, rt); }
        }
      };
      for (let i = 0; i < 10; i++) branch(S * ((i * 0.382) % 1), S * (i + 0.5) / 10, (i & 1 ? Math.PI : 0) - 0.4 + rng() * 0.8, 7, S / 58);
      // 낙관
      for (let i = 0; i < 4; i++) { const x = S * (i + 0.6) / 4, y = S * ((i * 0.37 + 0.2) % 1), r = S * 0.02; Z.on(c, x, y, r * 2, (q) => { q.fillStyle = pal[2]; q.fillRect(-r, -r, r * 2, r * 2); q.strokeStyle = pal[0]; q.lineWidth = r * 0.22; q.strokeRect(-r * 0.68, -r * 0.68, r * 1.36, r * 1.36); line(q, [[0, -r * 0.6], [0, r * 0.6]], pal[0], r * 0.2); line(q, [[-r * 0.5, 0], [r * 0.5, 0]], pal[0], r * 0.2); }); }
      // 닥 섬유
      for (let i = 0; i < 260; i++) { const x = rng() * S, y = rng() * S, L = S * (0.02 + rng() * 0.05), a = rng() * TAU, b = a + (rng() - 0.5) * 1.6, col = rng() < 0.5 ? 'rgba(255,252,240,0.5)' : 'rgba(120,96,60,0.28)'; Z.on(c, x, y, L * 2, (q) => { q.strokeStyle = col; q.lineWidth = Math.max(0.7, S / 620); q.beginPath(); q.moveTo(0, 0); q.quadraticCurveTo(Math.cos(a) * L * 0.5, Math.sin(a) * L * 0.5, Math.cos(b) * L, Math.sin(b) * L); q.stroke(); }); }
      return Z.done(0.7, (x, y) => 0.9 + 0.1 * n(x / S * 6, y / S * 6) + 0.06 * n2(x / S * 24, y / S * 24));
    },
    // 까치: 겹쳐 난 깃 — 먹빛 깃에 청록 · 남보라 윤, 배의 흰 깃 물결 · 까치밥(주홍 감) 달린 가지
    nykkachi(S, pal, rng) {
      const Z = sheet(S, pal[0]), { c, h } = Z, rows = 14, cols = 12, rh = S / rows, cw = S / cols;
      for (let i = cols - 1; i >= 0; i--) for (let j = 0; j < rows; j++) {
        const x = (i + (j & 1 ? 0.5 : 0)) * cw, y = (j + 0.5) * rh, t = x / S * TAU, v = (y / S + 1) % 1, wv = Math.sin(t + 0.6) * 0.16 + Math.sin(t * 2) * 0.06, d = Math.abs(((v * 3 + 3) % 1) - 0.5 - wv), wh = d < 0.17, edge = !wh && d < 0.27;
        const q = ((i + cols) * 7 + (j + rows) * 13) % 5 / 5, c0 = wh ? pal[1] : edge ? pal[2] : q < 0.4 ? pal[3] : pal[4];
        const L = cw * 1.5, W = rh * 1.12;
        wrap(S, x, y, L * 1.4, (X, Y) => {
          for (const [ctx, k] of [[c, 0], [h, 1]]) {
            ctx.save(); ctx.translate(X, Y); ctx.rotate(-Math.PI / 2 + 0.16 * Math.sin(t)); const gr = ctx.createLinearGradient(0, -L * 0.5, 0, L * 0.6);
            if (k) { gr.addColorStop(0, '#585858'); gr.addColorStop(0.75, '#b0b0b0'); gr.addColorStop(1, '#808080'); } else { gr.addColorStop(0, wh ? '#9fb0c2' : '#05070b'); gr.addColorStop(0.55, c0); gr.addColorStop(0.9, wh ? '#ffffff' : c0); gr.addColorStop(1, wh ? '#cfdae6' : '#0a0e14'); }
            ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(-W * 0.42, -L * 0.5); ctx.bezierCurveTo(-W * 0.66, L * 0.1, -W * 0.52, L * 0.52, 0, L * 0.62); ctx.bezierCurveTo(W * 0.52, L * 0.52, W * 0.66, L * 0.1, W * 0.42, -L * 0.5); ctx.closePath(); ctx.fill(); if (!k) { ctx.strokeStyle = wh ? 'rgba(40,60,90,0.6)' : 'rgba(0,0,0,0.75)'; ctx.lineWidth = Math.max(1, S / 380); ctx.stroke(); }
            if (!k) { ctx.strokeStyle = wh ? 'rgba(90,110,140,0.5)' : 'rgba(150,220,240,0.3)'; ctx.lineWidth = Math.max(0.8, S / 560); ctx.beginPath(); ctx.moveTo(0, -L * 0.3); ctx.lineTo(0, L * 0.56); ctx.stroke(); for (let s = -1; s <= 1; s += 2) for (let m = 0; m < 4; m++) { ctx.beginPath(); ctx.moveTo(0, L * (0.02 + m * 0.12)); ctx.lineTo(s * W * 0.42, L * (0.14 + m * 0.11)); ctx.stroke(); } }
            ctx.restore();
          }
        });
      }
      for (let b = 0; b < 4; b++) {
        let x = S * (b + 0.2) / 4, y = S * ((b * 0.5 + 0.02) % 1), a = 0.25; for (let i = 0; i < 4; i++) { const L = S * 0.055, nx = x + Math.cos(a) * L, ny = y + Math.sin(a) * L * 0.8, x0 = x, y0 = y, w = S / 90 * (1 - i * 0.18); Z.both(x0, y0, L * 2, (q, k) => line(q, [[0, 0], [nx - x0, ny - y0]], k ? '#c0c0c0' : '#5a3a22', w)); x = nx; y = ny; a += (rng() - 0.5) * 1.3;
          if (i % 2) { const r = S * 0.021; Z.both(x, y + r * 0.9, r * 1.4, (q, k) => { const gr = q.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r); if (k) { gr.addColorStop(0, '#f0f0f0'); gr.addColorStop(1, '#808080'); } else { gr.addColorStop(0, '#ffc27a'); gr.addColorStop(0.5, pal[5]); gr.addColorStop(1, '#a83a0c'); } q.fillStyle = gr; q.beginPath(); q.arc(0, 0, r, 0, TAU); q.fill(); if (!k) for (let s = 0; s < 4; s++) { q.save(); q.rotate(s / 4 * TAU + 0.4); poly(q, [[0, -r * 0.2], [r * 0.26, -r * 0.7], [-r * 0.1, -r * 0.62]], '#3f5a2a'); q.restore(); } }); } }
      }
      return Z.done(1.1);
    },
    // 방패연: 쪽물 들인 모시 하늘에 꼬리를 날리는 방패연들 — 대나무 살 다섯, 가운데 방구멍, 이마의 반달 · 얼레 실이 총을 따라 이어짐
    nykite_g(S, pal, rng) {
      const Z = sheet(S, pal[0]), { c, h } = Z, n = vnoise(rng, 5);
      for (let i = 0; i < 7; i++) { const x = rng() * S, y = S * (i + 0.5) / 7, r = S * (0.05 + rng() * 0.03); Z.on(c, x, y, r * 2, (q) => cloud(q, r, 'rgba(226,236,246,0.2)', 'rgba(240,246,255,0.42)', S / 420)); }
      for (let i = 0; i < 4; i++) { const y0 = S * (i + 0.3) / 4; for (const ctx of [c, h]) { ctx.strokeStyle = ctx === h ? '#a8a8a8' : 'rgba(255,250,236,0.75)'; ctx.lineWidth = S / 400; ctx.beginPath(); for (let x = -4; x <= S + 4; x += 6) { const y = y0 + Math.sin(x / S * TAU) * S * 0.025; x < 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); } }
      const W = S * 0.062, H = S * 0.078, D = [
        (q) => { q.fillStyle = pal[2]; q.fillRect(-W, -H, W * 2, H * 0.5); circ(q, 0, H * 0.45, W * 0.34, pal[3]); },
        (q) => { q.fillStyle = pal[3]; q.beginPath(); q.arc(0, -H, W * 0.8, 0, Math.PI); q.fill(); q.fillStyle = pal[2]; q.fillRect(-W, H * 0.55, W * 2, H * 0.45); },
        (q) => { poly(q, [[-W, -H], [0, -H], [-W, 0]], pal[2]); poly(q, [[W, -H], [0, -H], [W, 0]], pal[3]); poly(q, [[-W, H], [0, H], [-W, H * 0.25]], pal[3]); poly(q, [[W, H], [0, H], [W, H * 0.25]], pal[2]); },
        (q) => { for (let i = 0; i < 5; i++) { q.fillStyle = [pal[2], pal[4], pal[5], pal[1], pal[3]][i]; q.fillRect(-W + i * W * 0.4, -H, W * 0.4 + 0.5, H * 0.42); } }];
      let id = 0;
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const x = S * (i + (j & 1 ? 0.62 : 0.12)) / 4, y = S * (j + 0.52) / 4 + (rng() - 0.5) * S * 0.03, a = (rng() - 0.5) * 0.7, k0 = id++ % 4, tl = [pal[2], pal[4], pal[3]];
        // 꼬리
        for (let t = -1; t <= 1; t += 2) { const P = []; for (let m = 0; m <= 8; m++) P.push([t * W * 0.7 - m * W * 0.3 + Math.sin(m * 1.1 + t) * W * 0.1, H + m * H * 0.1 + Math.sin(m * 1.3 + id) * H * 0.16]); Z.both(x, y, H * 2.4, (q, k) => line(q, P, k ? '#a0a0a0' : tl[(id + (t > 0 ? 1 : 0)) % 3], W * 0.13), a); }
        Z.both(x, y, H * 1.5, (q, k) => {
          q.fillStyle = k ? '#c8c8c8' : pal[1]; q.fillRect(-W, -H, W * 2, H * 2); if (!k) { q.save(); q.beginPath(); q.rect(-W, -H, W * 2, H * 2); q.clip(); D[k0](q); q.restore(); }
          for (const P of [[[-W, -H], [W, H]], [[W, -H], [-W, H]], [[0, -H], [0, H]], [[-W, 0], [W, 0]], [[-W, -H * 0.96], [W, -H * 0.96]]]) line(q, P, k ? '#f0f0f0' : 'rgba(150,112,58,0.85)', S / 330);   // 대나무 살
          circ(q, 0, 0, W * 0.44, k ? '#606060' : pal[0]); arcs(q, 0, 0, W * 0.44, 0, TAU, k ? '#e0e0e0' : pal[1], S / 200); if (!k) line(q, [[-W, -H], [W, -H], [W, H], [-W, H]], 'rgba(90,60,30,0.55)', S / 400, true);
        }, a);
      }
      return Z.done(1.3, (x, y) => (0.9 + 0.1 * n(x / S * 5, y / S * 5)) * (0.95 + 0.05 * ((x ^ y) & 1)));
    },
    // 복주머니: 다홍 비단에 금박 연꽃 메달과 여의 구름, 사이마다 작은 주머니(주름 · 조임끈 · 술)와 도드라진 누빔
    nybok_g(S, pal, rng) {
      const Z = sheet(S, pal[0]), { c, h } = Z, n = vnoise(rng, 6), u = S / 4;
      for (let y = 0; y < S; y += S / 32) { c.fillStyle = 'rgba(90,4,14,0.16)'; c.fillRect(0, y, S, S / 64); }
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const x = (i + (j & 1 ? 0.5 : 0)) * u, y = (j + 0.5) * u;
        if ((i + (j >> 1)) % 2 === 0) Z.both(x, y, u * 0.5, (q, k) => {   // 금박 메달
          const g1 = k ? '#dcdcdc' : pal[1], R = u * 0.36; arcs(q, 0, 0, R, 0, TAU, g1, u * 0.03); arcs(q, 0, 0, R * 0.86, 0, TAU, g1, u * 0.012); for (let m = 0; m < 16; m++) { const a = m / 16 * TAU; circ(q, Math.cos(a) * R * 0.93, Math.sin(a) * R * 0.93, u * 0.011, g1); }
          bloom(q, R * 0.78, 8, k ? '#c8c8c8' : pal[1], null, k ? '#606060' : pal[2]); bloom(q, R * 0.5, 8, k ? '#e8e8e8' : pal[3], k ? '#a0a0a0' : pal[4], k ? '' : pal[2]);
        });
        else Z.both(x, y, u * 0.5, (q, k) => {   // 주머니
          const r = u * 0.24, gr = q.createRadialGradient(-r * 0.4, 0, r * 0.2, 0, r * 0.3, r * 1.3); if (k) { gr.addColorStop(0, '#f0f0f0'); gr.addColorStop(1, '#707070'); } else { gr.addColorStop(0, '#4f86d8'); gr.addColorStop(0.6, pal[4]); gr.addColorStop(1, '#122456'); }
          q.fillStyle = gr; q.beginPath(); q.moveTo(-r * 0.5, -r * 0.42); q.bezierCurveTo(-r * 1.5, r * 0.3, -r * 1.0, r * 1.15, 0, r * 1.12); q.bezierCurveTo(r * 1.0, r * 1.15, r * 1.5, r * 0.3, r * 0.5, -r * 0.42); q.closePath(); q.fill();
          for (let m = 0; m < 7; m++) poly(q, [[-r * 0.66 + m * r * 0.19, -r * 1.0 + (m & 1) * r * 0.1], [-r * 0.47 + m * r * 0.19, -r * 1.0 + ((m + 1) & 1) * r * 0.1], [-r * 0.28 + m * r * 0.095, -r * 0.42], [-r * 0.38 + m * r * 0.11, -r * 0.42]], k ? (m & 1 ? '#c0c0c0' : '#909090') : [pal[3], pal[5], '#f6efe0'][m % 3]);   // 색동 주름
          line(q, [[-r * 0.5, -r * 0.42], [r * 0.5, -r * 0.42]], k ? '#f0f0f0' : pal[1], r * 0.16); for (const s of [-1, 1]) { arcs(q, s * r * 0.34, -r * 0.3, r * 0.2, 0, TAU, k ? '#e0e0e0' : pal[1], r * 0.08); line(q, [[s * r * 0.3, -r * 0.14], [s * r * 0.44, r * 0.36]], k ? '#e0e0e0' : pal[3], r * 0.1); }
          q.save(); q.translate(0, r * 0.46); bloom(q, r * 0.44, 5, k ? '#d0d0d0' : pal[1], k ? '#808080' : pal[0]); q.restore();
        });
        Z.both(x + u * 0.5, y, u * 0.3, (q, k) => cloud(q, u * 0.105, k ? '#c0c0c0' : 'rgba(0,0,0,0)', k ? '#d8d8d8' : pal[1], u * 0.014));
      }
      return Z.done(1.3, (x, y) => 0.9 + 0.12 * n(x / S * 6, y / S * 6) + 0.035 * Math.sin((x + y) * 1.3));
    },
    // 단청: 뇌록 바탕의 머리초 — 겹연꽃 둘레로 번지는 오색 휘, 먹 · 분 두 줄 긋기, 사이를 메운 금문(귀갑)
    nydan_g(S, pal, rng) {
      const Z = sheet(S, pal[0]), { c, h } = Z, n = vnoise(rng, 9), u = S / 4, W5 = [pal[1], pal[2], pal[3], pal[4], pal[5]];
      for (let j = 0; j < 4; j++) {
        const y = j * u;
        // 금문 띠
        const by = y, bh = u * 0.17; c.fillStyle = pal[6]; c.fillRect(0, by - bh / 2, S, bh); if (j === 0) { c.fillRect(0, S - bh / 2, S, bh); }
        for (let i = 0; i < 24; i++) { const x = (i + 0.5) * S / 24; Z.both(x, by, S / 24, (q, k) => { const P = []; for (let m = 0; m < 6; m++) { const a = m / 6 * TAU; P.push([Math.cos(a) * u * 0.07, Math.sin(a) * u * 0.066]); } poly(q, P, k ? '#b8b8b8' : i % 2 ? pal[2] : pal[1]); line(q, P, k ? '#e0e0e0' : pal[7], u * 0.012, true); circ(q, 0, 0, u * 0.018, k ? '#f0f0f0' : pal[3]); }); }
        for (const e of [-1, 1]) for (const [o, col, w] of [[bh * 0.5, pal[6], u * 0.022], [bh * 0.66, pal[7], u * 0.014], [bh * 0.78, pal[1], u * 0.016]]) { const yy = ((by + e * o) % S + S) % S; for (const ctx of [c, h]) { ctx.fillStyle = ctx === h ? (col === pal[7] ? '#c8c8c8' : '#707070') : col; ctx.fillRect(0, yy - w / 2, S, w); } }
      }
      for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) {
        const x = (i + (j & 1 ? 0.5 : 0)) * S / 3, y = (j + 0.5) * u, R = u * 0.37;
        // 휘: 연꽃 양옆으로 겹겹이 번지는 물결 띠
        for (const s of [-1, 1]) for (let m = 4; m >= 0; m--) Z.both(x + s * (R * 0.62 + m * u * 0.066), y, u * 0.6, (q, k) => { const r = u * 0.12, col = k ? ['#707070', '#a8a8a8'][m & 1] : W5[m % 5]; for (const [dy, kk] of [[-r * 1.5, 0.95], [0, 1.15], [r * 1.5, 0.95]]) { q.fillStyle = k ? col : pal[7]; q.beginPath(); q.ellipse(0, dy, r * kk + u * 0.007, r * kk * 0.84 + u * 0.007, 0, 0, TAU); q.fill(); q.fillStyle = col; q.beginPath(); q.ellipse(0, dy, r * kk, r * kk * 0.84, 0, 0, TAU); q.fill(); } });
        Z.both(x, y, R * 1.2, (q, k) => {
          const C = (a, b) => (k ? b : a); circ(q, 0, 0, R * 0.96, C(pal[7], '#e0e0e0')); circ(q, 0, 0, R * 0.9, C(pal[6], '#606060')); bloom(q, R * 0.94, 10, C(pal[1], '#a0a0a0'), null, C(pal[7], '#e8e8e8')); bloom(q, R * 0.7, 10, C('#f0a08a', '#c0c0c0'), null, C(pal[7], '#e8e8e8'));
          circ(q, 0, 0, R * 0.44, C(pal[6], '#606060')); bloom(q, R * 0.44, 8, C(pal[2], '#b0b0b0'), null, C(pal[7], '#f0f0f0')); circ(q, 0, 0, R * 0.2, C(pal[3], '#f0f0f0')); arcs(q, 0, 0, R * 0.2, 0, TAU, C(pal[6], '#505050'), R * 0.03); circ(q, 0, 0, R * 0.08, C(pal[1], '#a0a0a0'));
        });
      }
      return Z.done(1.1, (x, y) => 0.9 + 0.14 * n(x / S * 9, y / S * 9));
    },
    // 나전칠기: 옻칠한 검은 바탕에 자개를 오려 박음 — 학 · 소나무 구름 · 매화 · 당초 넝쿨, 위아래 귀갑 테. 빛 지도 R = 자개, G = 조각마다 다른 결 방향
    nynaj_g(S, pal, rng) {
      const Z = sheet(S, pal[0], true), { c, h, g } = Z, n = vnoise(rng, 7), sh = [pal[1], pal[2], pal[3], pal[4]];
      const pc = (x, y, r, fn, rot, k) => { const col = sh[(rng() * 4) | 0], G = 40 + ((rng() * 200) | 0); Z.both(x, y, r, (q, w) => fn(q, w === 0 ? col : w === 1 ? '#c4c4c4' : `rgb(255,${G},0)`, w), rot, k); };
      const petal = (q, L, W, col) => { q.fillStyle = col; q.beginPath(); q.moveTo(0, 0); q.quadraticCurveTo(W, -L * 0.5, 0, -L); q.quadraticCurveTo(-W, -L * 0.5, 0, 0); q.fill(); };
      // 귀갑 테 (두 줄)
      for (let j = 0; j < 2; j++) { const y = j * S / 2, hx = S / 24; for (let i = 0; i < 24; i++) { pc((i + 0.5) * hx, y, hx, (q, col, w) => { const P = []; for (let m = 0; m < 6; m++) { const a = m / 6 * TAU; P.push([Math.cos(a) * hx * 0.48, Math.sin(a) * hx * 0.5]); } line(q, P, col, hx * 0.1, true); circ(q, 0, 0, hx * 0.15, col); }); } for (const e of [-0.72, 0.72]) { const yy = (y + e * hx + S) % S; for (const [ctx, col] of [[c, pal[2]], [h, '#c0c0c0'], [g, 'rgb(255,120,0)']]) { ctx.fillStyle = col; for (let x = 0; x < S; x += S / 64) ctx.fillRect(x, yy - S / 500, S / 80, S / 250); } } }
      // 당초 넝쿨 + 매화
      for (let j = 0; j < 4; j += 2) {
        const y0 = S * (j * 0.25 + 0.125), ph = j * 1.7;
        for (let x = 0; x < S; x += S / 90) { const y = y0 + Math.sin(x / S * TAU * 3 + ph) * S * 0.042; pc(x, y, S / 60, (q, col) => circ(q, 0, 0, S / 300, col)); }
        for (let i = 0; i < 12; i++) { const x = (i + 0.5) * S / 12, y = y0 + Math.sin(x / S * TAU * 3 + ph) * S * 0.042, a = Math.cos(x / S * TAU * 3 + ph) * 0.8; if (i % 3 === 1) { for (let m = 0; m < 5; m++) pc(x, y, S * 0.04, (q, col) => { q.rotate(m / 5 * TAU); petal(q, S * 0.026, S * 0.019, col); }, 0.3); pc(x, y, S * 0.01, (q, col) => circ(q, 0, 0, S * 0.0055, col)); } else for (const s of [-1, 1]) pc(x, y, S * 0.04, (q, col) => petal(q, S * 0.03, S * 0.012, col), a + s * 1.0); }
      }
      // 학 열 마리 · 사이마다 구름: 펼친 날개(깃 조각) · 긴 목 · 다리
      for (let b = 0; b < 10; b++) {
        const x = S * (((b % 5) + (b < 5 ? 0.3 : 0.8)) / 5), y = S * (b < 5 ? 0.37 : 0.87) + (rng() - 0.5) * S * 0.02, K = S * 0.07, dir = b % 2 ? 1 : -1, rot = (b % 2 ? 1 : -1) * (0.5 + rng() * 0.5);
        for (const s of [-1, 1]) pc(x + S * 0.1, y + s * S * 0.045, S * 0.05, (q, col) => cloud(q, S * 0.02, null, col, S * 0.0045));
        Z.on(c, x, y, K * 1.6, (q) => { q.scale(dir, 1); q.fillStyle = pal[0]; q.beginPath(); q.ellipse(0, -K * 0.1, K * 1.25, K * 0.85, 0, 0, TAU); q.fill(); }, rot); Z.on(g, x, y, K * 1.6, (q) => { q.scale(dir, 1); q.fillStyle = '#000'; q.beginPath(); q.ellipse(0, -K * 0.1, K * 1.25, K * 0.85, 0, 0, TAU); q.fill(); }, rot); Z.on(h, x, y, K * 1.6, (q) => { q.scale(dir, 1); q.fillStyle = '#808080'; q.beginPath(); q.ellipse(0, -K * 0.1, K * 1.25, K * 0.85, 0, 0, TAU); q.fill(); }, rot);
        const put = (fn) => pc(x, y, K * 1.6, (q, col) => { q.scale(dir, 1); fn(q, col); }, rot);
        for (const s of [-1, 1]) for (let m = 0; m < 7; m++) put((q, col) => { q.translate(s * K * 0.05, -K * 0.1); q.rotate(s * (0.35 + m * 0.2)); petal(q, K * (0.98 - m * 0.07), K * 0.13, col); });
        put((q, col) => { q.fillStyle = col; q.beginPath(); q.ellipse(0, K * 0.05, K * 0.16, K * 0.34, 0, 0, TAU); q.fill(); }); put((q, col) => { q.strokeStyle = col; q.lineWidth = K * 0.085; q.beginPath(); q.moveTo(0, -K * 0.18); q.quadraticCurveTo(K * 0.22, -K * 0.5, K * 0.02, -K * 0.72); q.stroke(); }); put((q, col) => line(q, [[K * 0.02, -K * 0.72], [K * 0.02, -K * 0.96]], col, K * 0.045));
        Z.on(c, x, y, K * 1.6, (q) => { q.scale(dir, 1); circ(q, K * 0.03, -K * 0.72, K * 0.06, '#d83a3a'); }, rot); for (const s of [-1, 1]) put((q, col) => line(q, [[s * K * 0.05, K * 0.34], [s * K * 0.1, K * 0.76]], col, K * 0.03));
      }
      // 금가루
      for (let i = 0; i < 320; i++) { const x = rng() * S, y = rng() * S; c.fillStyle = `rgba(214,170,92,${0.16 + rng() * 0.34})`; c.fillRect(x, y, S / 420, S / 420); }
      return Z.done(0.8, (x, y) => 0.92 + 0.12 * n(x / S * 7, y / S * 7));
    },
    // 불꽃놀이 밤하늘: 깊은 남보라 하늘 · 강물에 번지는 등불빛 · 아래 기와지붕 그림자. 빛 지도 R = 가운데에서의 거리, G = 불꽃마다 다른 차례, B = 불꽃 살
    nyfire(S, pal, rng) {
      const Z = sheet(S, pal[0], true), { c, h, g } = Z, n = vnoise(rng, 4), n2 = vnoise(rng, 11), D = c.getImageData(0, 0, S, S), c0 = rgb(pal[0]), c1 = rgb(pal[1]), c2 = rgb(pal[2]);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S, v = y / S, f = n(u * 4, v * 4) * 0.65 + n2(u * 11, v * 11) * 0.35, k = ss(0.35, 0.8, f), i = (y * S + x) * 4; for (let m = 0; m < 3; m++) D.data[i + m] = lerp(lerp(c0[m], c1[m], k), c2[m], ss(0.62, 0.9, f) * 0.6); }
      c.putImageData(D, 0, 0);
      for (let i = 0; i < 300; i++) { c.fillStyle = `rgba(255,244,220,${0.15 + rng() * 0.5})`; c.fillRect(rng() * S, rng() * S, S / 460, S / 460); }
      const B = []; for (let t = 0; t < 900 && B.length < 15; t++) { const r = S * (B.length < 5 ? 0.115 : B.length < 10 ? 0.08 : 0.055), x = rng() * S, y = rng() * S; if (B.every((b) => { let dx = Math.abs(b.x - x), dy = Math.abs(b.y - y); dx = Math.min(dx, S - dx); dy = Math.min(dy, S - dy); return Math.hypot(dx, dy) > (b.r + r) * 1.04; })) B.push({ x, y, r }); }
      B.forEach((b, bi) => {
        const ph = Math.round((bi * 0.618 % 1) * 250) + 2, kind = bi % 3, N = kind === 1 ? 14 : 22, r = b.r, col = pal[3 + bi % 5], rays = Array.from({ length: N }, (_, i) => [i / N * TAU + rng() * 0.1, 0.86 + rng() * 0.14]);
        // 거리 · 차례 바탕 (살이 없는 곳도 같은 값이라 경계에서 튀지 않음)
        const cell = cv(Math.ceil(r * 2.1)), q0 = cell.getContext('2d'), M = cell.width, I = q0.createImageData(M, M); for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const d = Math.hypot(x - M / 2, y - M / 2) / r, i = (y * M + x) * 4; I.data[i] = Math.min(255, d * 240); I.data[i + 1] = ph; I.data[i + 2] = 0; I.data[i + 3] = d < 1.04 ? 255 : 0; } q0.putImageData(I, 0, 0);
        const ray = (q, colr, w) => { for (const [a, k] of rays) { for (let m = 0; m < 9; m++) { const t = 0.16 + m / 8 * 0.84, R = r * 0.94 * k * t, dy = kind === 2 ? r * 0.16 * t * t : 0; q.fillStyle = colr(m); q.beginPath(); q.arc(Math.cos(a) * R, Math.sin(a) * R + dy, w * (m === 8 ? 1.7 : 0.55 + t * 0.6), 0, TAU); q.fill(); } if (kind === 1) { q.fillStyle = colr(8); const R = r * 0.55; q.beginPath(); q.arc(Math.cos(a + 0.22) * R, Math.sin(a + 0.22) * R, w * 1.3, 0, TAU); q.fill(); } } };
        wrap(S, b.x, b.y, r * 1.2, (X, Y) => { g.drawImage(cell, X - M / 2, Y - M / 2); });
        // 살: 파란 채널만 더함 → 'lighter'
        Z.on(g, b.x, b.y, r, (q) => { q.globalCompositeOperation = 'lighter'; ray(q, () => 'rgb(0,0,255)', S / 300); });
        Z.on(c, b.x, b.y, r, (q) => { q.globalAlpha = 0.34; ray(q, () => col, S / 360); q.globalAlpha = 1; });
      });
      // 기와지붕 그림자 (두 줄)
      for (const y0 of [S * 0.5, S]) for (let i = 0; i < 4; i++) { const x = S * (i + 0.3) / 4, w = S * (0.07 + (i % 2) * 0.03), y = y0 - S * 0.004; Z.on(c, x, y, w * 1.6, (q) => { q.fillStyle = '#04050c'; q.beginPath(); q.moveTo(-w * 1.25, 0); q.quadraticCurveTo(-w * 0.8, -w * 0.06, -w * 0.62, -w * 0.34); q.lineTo(w * 0.62, -w * 0.34); q.quadraticCurveTo(w * 0.8, -w * 0.06, w * 1.25, 0); q.closePath(); q.fill(); line(q, [[-w * 0.68, -w * 0.36], [w * 0.68, -w * 0.36]], '#1c2038', w * 0.05); for (let m = -3; m <= 3; m++) circ(q, m * w * 0.3, -w * 0.035, w * 0.035, '#ffb45a'); }); }
      return Z.done(0.4);
    },
    // FIRST LIGHT: 일월오봉을 새긴 비단 강철 — 다섯 봉우리, 그 위로 뜬 해와 햇살, 구름, 아래로 비늘 물결. 빛 지도 R = 해 · 햇살, G = 산 능선 · 구름, B = 물결
    nydawn_g(S, pal, rng) {
      const Z = sheet(S, pal[0], true), { c, h, g } = Z, n = vnoise(rng, 6), u = S / 4;
      for (let j = 0; j < 4; j++) { const gr = c.createLinearGradient(0, j * u, 0, (j + 1) * u); gr.addColorStop(0, pal[0]); gr.addColorStop(0.5, pal[1]); gr.addColorStop(0.72, pal[7]); gr.addColorStop(0.73, pal[0]); gr.addColorStop(1, pal[0]); c.fillStyle = gr; c.fillRect(0, j * u, S, u); }
      for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
        const x = (i + (j & 1 ? 0.75 : 0.25)) * S / 2, y = (j + 0.72) * u;
        // 해와 햇살 (봉우리 뒤)
        Z.both(x, y - u * 0.34, u * 0.9, (q, k) => {
          for (let m = 0; m < 28; m++) { const a = Math.PI + (m + 0.5) / 28 * Math.PI * 1.0 + 0.0, R0 = u * 0.27, R1 = u * (m % 2 ? 0.56 : 0.44); line(q, [[Math.cos(a) * R0, Math.sin(a) * R0], [Math.cos(a) * R1, Math.sin(a) * R1]], k === 0 ? pal[3] : k === 1 ? '#c8c8c8' : `rgb(${m % 2 ? 210 : 150},0,0)`, u * (m % 2 ? 0.016 : 0.01)); }
          if (k === 0) { const gr = q.createRadialGradient(0, -u * 0.02, u * 0.02, 0, 0, u * 0.22); gr.addColorStop(0, '#fff3cf'); gr.addColorStop(0.45, pal[4]); gr.addColorStop(1, pal[5]); q.fillStyle = gr; } else q.fillStyle = k === 1 ? '#e8e8e8' : 'rgb(255,0,0)';
          q.beginPath(); q.arc(0, 0, u * 0.22, 0, TAU); q.fill(); arcs(q, 0, 0, u * 0.245, 0, TAU, k === 0 ? pal[3] : k === 1 ? '#f0f0f0' : 'rgb(200,0,0)', u * 0.012);
        });
        // 다섯 봉우리
        const PK = [[-0.62, 0.34, 0.26], [0.62, 0.34, 0.26], [-0.32, 0.5, 0.3], [0.32, 0.5, 0.3], [0, 0.4, 0.34]];
        for (const [px, ph, pw] of PK) Z.both(x + px * u * 1.2, y, u * 0.8, (q, k) => {
          const H = u * ph, W = u * pw; q.beginPath(); q.moveTo(-W, 0); q.bezierCurveTo(-W * 0.66, -H * 0.25, -W * 0.42, -H * 0.92, 0, -H); q.bezierCurveTo(W * 0.42, -H * 0.92, W * 0.66, -H * 0.25, W, 0); q.closePath();
          if (k === 2) { q.fillStyle = '#000'; q.fill(); q.strokeStyle = 'rgb(0,210,0)'; q.lineWidth = u * 0.016; q.stroke(); return; }
          const gr = q.createLinearGradient(0, -H, 0, 0); if (k) { gr.addColorStop(0, '#b8b8b8'); gr.addColorStop(1, '#707070'); } else { gr.addColorStop(0, pal[6]); gr.addColorStop(0.5, pal[1]); gr.addColorStop(1, pal[0]); } q.fillStyle = gr; q.fill(); q.strokeStyle = k ? '#e8e8e8' : pal[3]; q.lineWidth = u * 0.014; q.stroke();
          if (!k) for (let m = 1; m < 4; m++) { q.strokeStyle = 'rgba(226,182,98,0.35)'; q.lineWidth = u * 0.007; q.beginPath(); q.moveTo(-W * 0.2 * m, -H * (0.9 - m * 0.2)); q.quadraticCurveTo(-W * 0.3 * m, -H * 0.3, -W * 0.34 * m, -H * 0.05); q.moveTo(W * 0.2 * m, -H * (0.9 - m * 0.2)); q.quadraticCurveTo(W * 0.3 * m, -H * 0.3, W * 0.34 * m, -H * 0.05); q.stroke(); }
        });
        for (const s of [-1, 1]) Z.both(x + s * u * 0.62, y - u * 0.6, u * 0.3, (q, k) => { q.scale(s, 1); cloud(q, u * 0.11, k === 1 ? '#c0c0c0' : k === 2 ? '#000' : pal[1], k === 0 ? pal[3] : k === 1 ? '#e0e0e0' : 'rgb(0,170,0)', u * 0.014); });
      }
      // 물결 비늘 (단마다 세 줄)
      for (let j = 0; j < 4; j++) for (let r = 0; r < 3; r++) { const N = 16, w = S / N, y = (j + 0.8 + r * 0.085) * u; for (let i = 0; i < N; i++) Z.both((i + (r & 1 ? 0.5 : 0)) * w, y, w, (q, k) => { q.fillStyle = k === 0 ? [pal[0], pal[1]][r & 1] : k === 1 ? '#808080' : '#000'; q.beginPath(); q.arc(0, 0, w * 0.52, Math.PI, 0); q.fill(); for (const [R, al] of [[0.5, 1], [0.34, 0.8], [0.18, 0.6]]) arcs(q, 0, 0, w * R, Math.PI, TAU, k === 0 ? (R === 0.5 ? pal[3] : pal[6]) : k === 1 ? '#d0d0d0' : `rgb(0,0,${200 * al | 0})`, w * 0.055); }); }
      return Z.done(1.2, (x, y) => 0.9 + 0.12 * n(x / S * 6, y / S * 6));
    },
    // RED RAM: 진홍 옻칠 갑옷 — 금테 두른 미늘 줄 사이로 돋은 양털 소용돌이, 줄마다 금 숫양 뿔 메달. 빛 지도 R = 소용돌이 골의 불씨, G = 금테
    nyram_g(S, pal, rng) {
      const Z = sheet(S, pal[0], true), { c, h, g } = Z, n = vnoise(rng, 7), u = S / 4;
      for (let j = 0; j < 4; j++) {
        // 양털 소용돌이 밭
        for (let m = 0; m < 30; m++) { const x = rng() * S, y = (j + 0.06 + rng() * 0.5) * u, r = u * (0.075 + rng() * 0.05), d = rng() < 0.5 ? 1 : -1, a0 = rng() * TAU; Z.both(x, y, r * 1.5, (q, k) => { circ(q, 0, 0, r * 1.06, k === 0 ? pal[1] : k === 1 ? '#8a8a8a' : '#000'); if (k === 0) { spiral(q, r, 1.7, pal[5], r * 0.34, d, a0); spiral(q, r * 0.97, 1.7, pal[2], r * 0.2, d, a0); } else if (k === 1) { spiral(q, r, 1.7, '#e8e8e8', r * 0.26, d, a0); } else { spiral(q, r * 0.86, 1.6, 'rgb(190,0,0)', r * 0.1, d, a0 + 0.35); } }); }
        // 미늘 두 줄 (아래에서 위로 겹침)
        for (let r = 2; r >= 0; r--) { const N = 14, w = S / N, y = (j + 0.66 + r * 0.115) * u; for (let i = 0; i < N; i++) Z.both((i + (r & 1 ? 0.5 : 0)) * w, y, w * 1.2, (q, k) => {
          const W = w * 0.49, H = u * 0.2; q.beginPath(); q.moveTo(-W, -H * 0.5); q.lineTo(W, -H * 0.5); q.lineTo(W, H * 0.18); q.quadraticCurveTo(W * 0.8, H * 0.5, 0, H * 0.58); q.quadraticCurveTo(-W * 0.8, H * 0.5, -W, H * 0.18); q.closePath();
          if (k === 2) { q.fillStyle = '#000'; q.fill(); q.strokeStyle = 'rgb(0,150,0)'; q.lineWidth = u * 0.012; q.stroke(); return; }
          const gr = q.createLinearGradient(0, -H * 0.5, 0, H * 0.6); if (k) { gr.addColorStop(0, '#606060'); gr.addColorStop(0.8, '#c8c8c8'); gr.addColorStop(1, '#909090'); } else { gr.addColorStop(0, '#2a0408'); gr.addColorStop(0.5, pal[2]); gr.addColorStop(1, pal[1]); } q.fillStyle = gr; q.fill(); q.strokeStyle = k ? '#f0f0f0' : pal[3]; q.lineWidth = u * 0.018; q.stroke(); circ(q, 0, -H * 0.02, u * 0.017, k ? '#ffffff' : pal[3]);
        }); }
        for (const [o, w, a, b, gl] of [[0.545, 0.03, pal[3], '#e0e0e0', 1], [0.575, 0.012, pal[4], '#909090', 0], [0.985, 0.022, pal[3], '#e0e0e0', 1]]) for (const [ctx, col] of [[c, a], [h, b], [g, gl ? 'rgb(0,90,0)' : '#000']]) { ctx.fillStyle = col; ctx.fillRect(0, (j + o) * u - w * u / 2, S, w * u); }
        // 숫양 메달: 말린 금뿔 한 쌍 + 이마
        for (let i = 0; i < 2; i++) { const x = (i + (j & 1 ? 0.75 : 0.25)) * S / 2, y = (j + 0.3) * u, R = u * 0.26; Z.both(x, y, R * 2, (q, k) => {
          circ(q, 0, 0, R * 1.02, k === 0 ? '#3a060c' : k === 1 ? '#686868' : '#000'); arcs(q, 0, 0, R * 1.02, 0, TAU, k === 0 ? pal[3] : k === 1 ? '#f0f0f0' : 'rgb(0,200,0)', R * 0.08);
          for (const s of [-1, 1]) { q.save(); q.scale(s, 1); q.translate(R * 0.42, -R * 0.06); if (k === 0) { spiral(q, R * 0.42, 1.35, '#6a4210', R * 0.25, 1, -2.4); spiral(q, R * 0.42, 1.35, pal[3], R * 0.17, 1, -2.4); } else spiral(q, R * 0.42, 1.35, k === 1 ? '#ffffff' : 'rgb(0,170,0)', R * (k === 1 ? 0.2 : 0.06), 1, -2.4); q.restore(); }
          poly(q, [[-R * 0.17, -R * 0.36], [R * 0.17, -R * 0.36], [R * 0.12, R * 0.3], [0, R * 0.56], [-R * 0.12, R * 0.3]], k === 0 ? pal[3] : k === 1 ? '#e0e0e0' : '#000'); circ(q, 0, -R * 0.12, R * 0.08, k === 0 ? '#ff4a3a' : k === 1 ? '#ffffff' : 'rgb(255,0,0)');
        }); }
      }
      return Z.done(1.35, (x, y) => 0.9 + 0.14 * n(x / S * 7, y / S * 7));
    },
    // MIDNIGHT BELL: 청동 범종 — 아홉 유두 유곽, 연꽃 당좌, 당초 띠, 골마다 앉은 푸른 녹. 빛 지도 R = 당좌 · 새김 선, G = 유두
    nybell_g(S, pal, rng) {
      const Z = sheet(S, pal[0], true), { c, h, g } = Z, n = vnoise(rng, 5), n2 = vnoise(rng, 19), u = S / 4;
      const D = c.getImageData(0, 0, S, S), c0 = rgb(pal[0]), c1 = rgb(pal[1]), cg = rgb(pal[3]); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const f = n(x / S * 5, y / S * 5) * 0.6 + n2(x / S * 19, y / S * 19) * 0.4, k = ss(0.62, 0.82, f) * 0.5, i = (y * S + x) * 4; for (let m = 0; m < 3; m++) D.data[i + m] = lerp(lerp(c0[m], c1[m], f), cg[m], k); } c.putImageData(D, 0, 0);
      const band = (y, w, a, b, gl) => { for (const [ctx, col] of [[c, a], [h, b], [g, gl ? `rgb(${gl},0,0)` : '#000']]) { ctx.fillStyle = col; ctx.fillRect(0, y - w / 2, S, w); } };
      for (let j = 0; j < 4; j++) {
        const y = j * u;
        band(y + u * 0.02, u * 0.02, pal[2], '#e8e8e8', 120); band(y + u * 0.1, u * 0.13, pal[4], '#606060', 0); band(y + u * 0.18, u * 0.02, pal[2], '#e8e8e8', 120);
        for (let i = 0; i < 20; i++) Z.both((i + 0.5) * S / 20, y + u * 0.1, u * 0.12, (q, k) => spiral(q, u * 0.052, 1.3, k === 0 ? pal[2] : k === 1 ? '#f0f0f0' : 'rgb(95,0,0)', u * (k === 2 ? 0.008 : 0.014), i % 2 ? 1 : -1, i % 2 ? 0 : Math.PI));   // 당초 띠
        for (let i = 0; i < 4; i++) {
          const x = (i + (j & 1 ? 0.5 : 0)) * u, yy = y + u * 0.59;
          if (i % 2 === 0) Z.both(x, yy, u * 0.4, (q, k) => {   // 유곽: 네모 테 속 아홉 유두
            const s = u * 0.29, P = [[-s, -s], [s, -s], [s, s], [-s, s]]; poly(q, P, k === 0 ? 'rgba(20,34,36,0.45)' : k === 1 ? '#6c6c6c' : '#000'); line(q, P, k === 0 ? pal[2] : k === 1 ? '#e8e8e8' : 'rgb(110,0,0)', u * 0.022, true); line(q, P.map(([a, b]) => [a * 0.86, b * 0.86]), k === 0 ? pal[1] : k === 1 ? '#b0b0b0' : '#000', u * 0.008, true);
            for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const X = a * s * 0.52, Y = b * s * 0.52, r = u * 0.058; if (k === 2) { circ(q, X, Y, r * 0.34, 'rgb(0,230,0)'); continue; } const gr = q.createRadialGradient(X - r * 0.3, Y - r * 0.3, r * 0.1, X, Y, r); if (k) { gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#606060'); } else { gr.addColorStop(0, '#fff0c0'); gr.addColorStop(0.5, pal[2]); gr.addColorStop(1, pal[4]); } q.fillStyle = gr; q.beginPath(); q.arc(X, Y, r, 0, TAU); q.fill(); }
          });
          else Z.both(x, yy, u * 0.42, (q, k) => {   // 당좌: 겹연꽃
            const R = u * 0.32, C = (a, b, d) => (k === 0 ? a : k === 1 ? b : d); circ(q, 0, 0, R, C('rgba(16,30,34,0.4)', '#707070', '#000')); arcs(q, 0, 0, R, 0, TAU, C(pal[2], '#f0f0f0', 'rgb(190,0,0)'), R * 0.055); for (let m = 0; m < 20; m++) { const a = m / 20 * TAU; circ(q, Math.cos(a) * R * 0.88, Math.sin(a) * R * 0.88, R * 0.035, C(pal[2], '#f0f0f0', 'rgb(70,0,0)')); }
            bloom(q, R * 0.82, 12, C('#8a6428', '#a8a8a8', '#000'), null, C(pal[2], '#f0f0f0', 'rgb(150,0,0)')); bloom(q, R * 0.5, 8, C(pal[2], '#d8d8d8', '#000'), null, C(pal[4], '#707070', 'rgb(220,0,0)')); circ(q, 0, 0, R * 0.16, C('#ffe9b0', '#ffffff', 'rgb(255,0,0)'));
          });
        }
      }
      return Z.done(1.3, (x, y) => 0.93 + 0.1 * n2(x / S * 19, y / S * 19));
    },
  };
  Object.assign(GunSkin.PAT2, PAT2);

  // ---------- 부속품 ----------
  const { Geo, BX, CY, CO, OC, IC, TO, SECT } = GunParts.kit, HP = Math.PI / 2;
  const around = (n, a0, fn) => { for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU; fn(a, Math.cos(a), Math.sin(a), a - HP, i); } };
  const TB = (P, r, rs = 6, seg = 0) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(p[0], p[1], p[2]))), seg || P.length * 3, r, rs, false);
  // 끝으로 갈수록 가늘어지는 관 (뿔)
  function horn(P, r0, r1, rs = 8, seg = 22) { const cu = new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(p[0], p[1], p[2]))), g = new THREE.TubeGeometry(cu, seg, 1, rs, false), p = g.attributes.position, c = new THREE.Vector3(); for (let i = 0; i <= seg; i++) { cu.getPointAt(i / seg, c); const t = i / seg, k = lerp(r0, r1, t) * (1 + 0.13 * Math.pow(Math.abs(Math.sin(t * Math.PI * 9)), 0.6)); for (let j = 0; j <= rs; j++) { const q = i * (rs + 1) + j; p.setXYZ(q, c.x + (p.getX(q) - c.x) * k, c.y + (p.getY(q) - c.y) * k, c.z + (p.getZ(q) - c.z) * k); } } g.computeVertexNormals(); return g; }
  // 말린 뿔 길: 밑동(0,0,0)에서 위·뒤로 나가 아래로 감김. s: 좌우
  const coil = (s, R, turns, out) => { const P = []; for (let i = 0; i <= 16; i++) { const t = i / 16, a = 1.9 - t * turns * TAU, r = R * (1 - 0.62 * t); P.push([s * out * (0.15 + t), Math.sin(a) * r - Math.sin(1.9) * R, Math.cos(a) * r - Math.cos(1.9) * R]); } return P; };
  const SETS = {
    // 불꽃놀이 밤하늘(Tommy): 총구의 놋쇠 화포 꽃잎 · 옆에 신기전 로켓 세 대(붉은 통 · 금띠 · 타는 심지) · 드럼 앞 금 불꽃 문장
    nyfire: [
      { at: 'ring', mz: -0.05, build(B, r) { B.add(TO(r + 0.004, 0.0028, 6, 22), 3, 0, 0, 0); around(8, 0.2, (a, c, s, rz, i) => { B.add(CO(0.0036, 0.02, 4), 3, c * (r + 0.011), s * (r + 0.011), 0.006, 0.9, 0, rz); B.add(IC(0.0019, 0), 7, c * (r + 0.02), s * (r + 0.02), 0.012); }); } },
      { at: 'LR', z: 0.6, build(B) {
        for (let i = 0; i < 3; i++) { const y = 0.0045 + (i === 1 ? 0.0062 : 0), x = (i - 1) * 0.0084, c = [0xc8202e, 0x2a56b0, 0xe2b23a][i]; B.add(CY(0.004, 0.004, 0.046, 10), 5, x, y, 0, HP, 0, 0, 1, 1, 1, c); for (const z of [-0.018, 0.0, 0.018]) B.add(TO(0.0041, 0.0007, 4, 12), 3, x, y, z); B.add(CO(0.0046, 0.013, 10), 3, x, y, 0.029, HP); B.add(CY(0.0007, 0.0007, 0.02, 4), 4, x, y, -0.032, HP); B.add(IC(0.0021, 0), 7, x, y, -0.043); for (const k of [0, 1, 2]) { const a = k / 3 * TAU + 0.5; B.add(BX(0.0008, 0.0046, 0.009), 3, x + Math.cos(a) * 0.0052, y + Math.sin(a) * 0.0052, -0.018, 0, 0, a - HP); } }
        for (const z of [-0.011, 0.011]) B.add(BX(0.027, 0.0022, 0.0034), 6, 0, 0.0028, z, 0, 0, 0, 1, 1, 1, 0x2a1a10);
      } },
      { at: 'L', z: 0.42, build(B) { B.add(CY(0.011, 0.012, 0.003, 20), 3, 0, 0.001, 0); around(12, 0, (a, c, s, rz, i) => B.add(BX(0.0013, 0.0014, i % 2 ? 0.0062 : 0.0092), 7, c * (i % 2 ? 0.0052 : 0.0064), 0.0034, s * (i % 2 ? 0.0052 : 0.0064), 0, HP - a, 0)); B.add(OC(0.0024), 7, 0, 0.0036, 0, 0, 0, 0, 1, 0.6, 1); } },
    ],
    // FIRST LIGHT(M16A4): 총구의 해 왕관(긴 · 짧은 금 햇살 열여섯 + 빛나는 고리) · 총열 가운데 물결 고리 · 몸통 양옆 파도에서 반쯤 떠오른 해 · 개머리 옆 금 구름
    nydawn: [
      { at: 'ring', mz: -0.04, build(B, r) {
        B.add(TO(r + 0.0032, 0.0026, 8, 28), 3, 0, 0, 0); B.add(TO(r + 0.0068, 0.0013, 5, 28), 7, 0, 0, 0.0012);
        around(16, 0, (a, c, s, rz, i) => { const L = i % 2 ? 0.0125 : 0.024; B.add(CO(0.0034, L, 4), 3, c * (r + 0.0074 + L / 2), s * (r + 0.0074 + L / 2), -0.001 - (i % 2 ? 0 : 0.002), -0.24, 0, rz, 1, 1, 0.6); });
      } },
      { at: 'ring', mz: -0.2, build(B, r) { B.add(TO(r + 0.0022, 0.0022, 6, 24), 3, 0, 0, 0); around(9, 0.1, (a, c, s, rz) => { B.add(TO(0.0052, 0.0012, 4, 10, 0), 3, c * (r + 0.0034), s * (r + 0.0034), 0.002, 0, 0, rz, 1, 1, 1); B.add(IC(0.0015, 0), 7, c * (r + 0.0052), s * (r + 0.0052), 0.003); }); } },
      { at: 'LR', z: 0.52, build(B) {
        // 바깥 = +y, 위 = −x(왼쪽 면)… 옆 자리는 총 공간의 위가 ±x 이므로 해는 앞뒤 대칭인 온 원으로 짓고 물결이 아래 반을 두른다
        B.add(CY(0.0135, 0.0142, 0.0034, 28), 3, 0, 0.0014, 0); B.add(CY(0.0104, 0.0116, 0.0026, 24), 7, 0, 0.0038, 0); B.add(new THREE.SphereGeometry(0.0086, 16, 8), 7, 0, 0.0044, 0, 0, 0, 0, 1, 0.3, 1);
        around(18, 0.1, (a, c, s, rz, i) => B.add(CO(0.0016, i % 2 ? 0.006 : 0.0098, 4), 3, c * (i % 2 ? 0.0172 : 0.0188), 0.0012, s * (i % 2 ? 0.0172 : 0.0188), 0, -a, -HP, 1, 1, 0.6));
      } },
      { at: 'LR', z: 0.14, build(B) { for (const [z, x, R] of [[0, 0, 0.0074], [-0.0105, 0.0015, 0.0052], [0.0105, 0.0015, 0.0052]]) { const P = []; for (let i = 0; i <= 14; i++) { const t = i / 14, a = t * 1.5 * TAU, q = R * (1 - 0.8 * t); P.push([x + Math.cos(a) * q, 0.0014 + t * 0.0022, z + Math.sin(a) * q]); } B.add(TB(P, 0.0011, 5, 26), 3); } } },
    ],
    // RED RAM(S12K): 총구 양옆 크게 말린 금뿔(마디) · 뿔 사이 붉은 보석 이마판 · 덮개 둘레 양털 깃 · 몸통 옆 매듭과 놋방울, 붉은 술
    nyram: [
      { at: 'ring', mz: -0.038, build(B, r) {
        B.add(TO(r + 0.0035, 0.0032, 8, 24), 3, 0, 0, 0); B.add(TO(r + 0.0066, 0.0011, 4, 24), 7, 0, 0, 0.0016);
        for (const s of [1, -1]) { const g = horn(coil(s, 0.027, 1.2, 0.022), 0.0104, 0.0014); B.add(g, 3, s * (r + 0.005), 0.004, -0.004); }
        B.add(BX(0.011, 0.0035, 0.018), 3, 0, r + 0.0048, 0.001, -0.14); B.add(OC(0.0044), 7, 0, r + 0.0066, 0.003, 0, 0, 0, 0.8, 0.6, 1.3);
      } },
      { at: 'ring', mz: -0.105, build(B, r) { around(15, 0.1, (a, c, s, rz, i) => { B.add(IC(0.0062, 1), 6, c * (r + 0.0042), s * (r + 0.0042), (i % 2 ? 1 : -1) * 0.0034, 0, 0, 0, 1, 1, 1, i % 2 ? 0xc4242c : 0x9e141e); }); for (const z of [-0.0085, 0.0085]) B.add(TO(r + 0.0028, 0.0015, 5, 24), 3, 0, 0, z); } },
      { at: 'LR', z: 0.5, build(B) {
        B.add(CY(0.0125, 0.0135, 0.0032, 8), 3, 0, 0.001, 0); B.add(CY(0.0098, 0.0104, 0.0022, 8), 6, 0, 0.0032, 0, 0, 0, 0, 1, 1, 1, 0x7a0c16); for (const q of [0, 1]) for (const s of [-1, 1]) B.add(TO(0.0034, 0.0011, 5, 14), 3, q ? s * 0.0036 : 0, 0.0046, q ? 0 : s * 0.0036, HP); B.add(OC(0.0026), 7, 0, 0.005, 0, 0, 0, 0, 1, 0.6, 1);
        for (const z of [-0.021, 0.021]) { B.add(new THREE.SphereGeometry(0.0052, 12, 8), 3, 0, 0.0056, z); B.add(TO(0.0052, 0.0008, 4, 14), 4, 0, 0.0056, z, HP); B.add(BX(0.0008, 0.0062, 0.006), 5, 0, 0.0074, z, 0, 0, 0, 1, 1, 1, 0x1a0a06); }
      } },
      { at: 'top', z: 0.06, build(B) { B.add(TO(0.0062, 0.0013, 5, 14), 6, 0, 0.0052, 0, 0, HP, 0, 1, 1, 1, 0xc8202c); for (const s of [-1, 1]) B.add(TO(0.0044, 0.0012, 5, 12), 6, 0, 0.0036, s * 0.0078, 0, HP, 0, 1, 1, 1, 0xc8202c); B.add(IC(0.0026, 1), 3, 0, 0.0052, 0); } },
    ],
    // MIDNIGHT BELL(M24): 총구가 청동 범종(아래로 벌어진 종 · 당초 띠 · 유두 줄 · 빛나는 입술) · 총열 가운데 용뉴 고리 · 총열 아래 매단 작은 종 · 몸통 옆 당좌
    nybell: [
      { at: 'ring', mz: -0.05, build(B, r) {
        const P = [[r + 0.0015, -0.03], [r + 0.0062, -0.028], [r + 0.0074, -0.018], [r + 0.0078, 0], [r + 0.0092, 0.018], [r + 0.0118, 0.028], [r + 0.0102, 0.0295], [r + 0.0012, 0.0295]].map(([x, y]) => new THREE.Vector2(x, y));
        B.add(new THREE.LatheGeometry(P, 26), 0, 0, 0, 0, HP); for (const [z, q] of [[-0.021, 0.0076], [-0.0125, 0.0081], [0.0195, 0.0098]]) B.add(TO(r + q - 0.0004, 0.0009, 4, 28), 3, 0, 0, z); B.add(TO(r + 0.0114, 0.0012, 5, 30), 7, 0, 0, 0.0287);
        around(12, 0, (a, c, s, rz) => B.add(new THREE.SphereGeometry(0.0017, 7, 5), 3, c * (r + 0.008), s * (r + 0.008), -0.0066)); around(4, 0.785, (a, c, s, rz) => { B.add(CY(0.0046, 0.0046, 0.0016, 12), 3, c * (r + 0.0084), s * (r + 0.0084), 0.0075, 0, 0, rz); B.add(CY(0.0022, 0.0022, 0.0024, 8), 7, c * (r + 0.0086), s * (r + 0.0086), 0.0075, 0, 0, rz); });
      } },
      { at: 'ring', mz: -0.27, build(B, r) {
        B.add(TO(r + 0.003, 0.0022, 6, 22), 3, 0, 0, 0); const y = -(r + 0.006);
        B.add(TO(0.0036, 0.001, 5, 12), 3, 0, y - 0.0016, 0, 0, HP); const P = [[0.0012, 0.01], [0.0052, 0.0092], [0.0064, 0.004], [0.0068, -0.003], [0.0088, -0.009], [0.0074, -0.0094], [0.0008, -0.0088]].map(([x, q]) => new THREE.Vector2(x, q)); B.add(new THREE.LatheGeometry(P, 16), 0, 0, y - 0.015, 0);
        B.add(TO(0.0066, 0.0007, 4, 18), 3, 0, y - 0.0112, 0, HP); B.add(TO(0.0084, 0.0008, 4, 20), 7, 0, y - 0.0238, 0, HP); B.add(new THREE.SphereGeometry(0.0026, 8, 6), 3, 0, y - 0.026, 0);
        for (const s of [-1, 1]) { const Q = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; Q.push([s * (0.0006 + Math.sin(a) * 0.0046), r + 0.003 + Math.sin(a) * 0.009, (i / 8 - 0.5) * 0.022]); } B.add(TB(Q, 0.0017, 6, 18), 3); }
      } },
      { at: 'LR', z: 0.5, build(B) { B.add(CY(0.014, 0.0148, 0.003, 26), 3, 0, 0.0012, 0); B.add(CY(0.0122, 0.0126, 0.0022, 24), 0, 0, 0.0032, 0); around(10, 0, (a, c, s) => B.add(new THREE.SphereGeometry(0.0034, 8, 5), 3, c * 0.0074, 0.0042, s * 0.0074, 0, -a, 0, 1.25, 0.34, 0.72)); B.add(CY(0.0034, 0.0038, 0.0032, 14), 7, 0, 0.0044, 0); B.add(TO(0.0127, 0.0006, 4, 28), 7, 0, 0.0044, 0, HP); } },
    ],
  };
  Object.assign(GunParts.SETS, SETS); Object.assign(GunParts.SIZE, { nyfire: 1.6, nydawn: 1.35, nyram: 1.6, nybell: 1.55 });

  // ---------- 스킨 ----------
  const gold = 0xe2b65a;
  Object.assign(GSKINS, {
    n_p19_saekdong: { gun: 'p19', box: 'ny27', rar: 1, name: '색동', pat: 'nysaek_g', texS: 512, pal: ['#b8262f', '#d9a42a', '#256c4c', '#d6ccb2', '#27529a', '#cc6680', '#4c2f78'], sc: 2.6, body: { p: 1, mr: [0.05, 0.62] }, steel: { c: 0xb8934a, mr: [0.9, 0.34] }, desc: '색동저고리 소매처럼 오색 비단 띠를 이어 붙인 총 · 띠마다 상침 땀과 금박 꽃' },
    n_dp28_hanji: { gun: 'dp28', box: 'ny27', rar: 1, name: '한지 홍매', pat: 'nyhanji', texS: 512, pal: ['#cbbd9c', '#1e1a18', '#b01c30', '#f0c878'], sc: 2.5, body: { p: 1, mr: [0, 0.82] }, furn: { p: 1, mr: [0, 0.7] }, steel: { c: 0x2c2a2a, mr: [0.7, 0.45] }, desc: '닥 섬유가 비치는 한지에 먹으로 번진 산과 붉은 매화 · 붉은 낙관' },
    n_bizon_kkachi: { gun: 'bizon', box: 'ny27', rar: 1, name: '설날 까치', pat: 'nykkachi', texS: 512, pal: ['#0a0e16', '#f4f7fa', '#1f4f7c', '#14202e', '#18486a', '#e8661c'], sc: 2.4, body: { p: 1, mr: [0.25, 0.42] }, furn: { p: 1, mr: [0.1, 0.5] }, desc: '먹빛 깃에 청록 윤이 도는 까치 깃털 · 가지 끝에 남겨 둔 까치밥 감' },
    n_mini14_kite: { gun: 'mini14', box: 'ny27', rar: 3, name: '방패연', pat: 'nykite_g', texS: 512, pal: ['#1f4478', '#d9ceb2', '#c02a34', '#2458a8', '#dca42e', '#2a7c50'], sc: 1.9, body: { c: 0x7a5228, mr: [0.05, 0.55] }, furn: { p: 1, mr: [0, 0.66] }, steel: { c: 0x8e1c26, mr: [0.35, 0.4] }, desc: '쪽물 들인 모시 하늘에 꼬리를 날리는 방패연 · 대나무 살과 방구멍 · 총을 따라 이어지는 연줄' },
    n_vk9_bok: { gun: 'vk9', box: 'ny27', rar: 3, name: '복주머니', pat: 'nybok_g', texS: 512, pal: ['#a81828', '#e6bd62', '#5e0a14', '#f0d694', '#274f9e', '#2f8a5c'], sc: 2.3, body: { p: 1, mr: [0.18, 0.46] }, furn: { c: 0x24140f, mr: [0.1, 0.5] }, steel: { c: gold, mr: [1, 0.26] }, desc: '다홍 비단에 금박 연꽃 메달 · 색동 주름을 조인 쪽빛 복주머니' },
    n_slr_dancheong: { gun: 'slr', box: 'ny27', rar: 4, name: '단청', pat: 'nydan_g', texS: 512, pal: ['#1f6a54', '#b02e28', '#234c94', '#dca42c', '#cf9a68', '#2f8464', '#101216', '#cfc6aa'], sc: 2.1, env: 0.95, body: { p: 1, mr: [0.15, 0.4] }, furn: { p: 1, mr: [0.05, 0.46] }, steel: { c: gold, mr: [1, 0.22] }, lite: { kind: 'spark', c: 0x4fd0a0, c2: 0xffc06a, lite: 1 }, desc: '뇌록 바탕에 겹연꽃 머리초와 오색 휘 · 먹줄과 분줄, 금문 띠를 돋을새김으로 · 맞힐 때 오색 조각' },
    n_deagle_najeon: { gun: 'deagle', box: 'ny27', rar: 4, name: '나전칠기', pat: 'nynaj_g', texS: 512, pal: ['#0c090b', '#8fa49a', '#6f9a94', '#a4869c', '#7f88ac'], sc: 3.0, env: 1.15, body: { p: 1, mr: [0.35, 0.2] }, furn: { p: 1, mr: [0.3, 0.24] }, steel: { p: 1, mr: [0.35, 0.18] }, glow: { pat: 'nynaj_g', c: 0xffffff, k: 0.5, anim: 54 }, glowMask: [1, 1, 1], lite: { kind: 'spark', c: 0x9fe8dc, c2: 0xf0b8e0, lite: 1 }, desc: '옻칠한 검은 총몸에 자개로 박은 학과 매화 넝쿨 · 보는 각도에 따라 자개가 옥빛 · 분홍 · 보랏빛으로 바뀜' },
    n_tommy_fireworks: { gun: 'tommy', box: 'ny27', rar: 5, name: '불꽃놀이 밤하늘', pat: 'nyfire', texS: 512, pal: ['#0a0c22', '#1c1a4a', '#3c2a68', '#ffd27a', '#ff6a5a', '#6ad8ff', '#ff9ad0', '#9affb0'], sc: 2.1, env: 0.9, body: { p: 1, mr: [0.45, 0.32] }, furn: { p: 1, mr: [0.15, 0.36] }, steel: { c: 0xe2b65a, mr: [1, 0.2] },
      glow: { pat: 'nyfire', c: 0xffe0a8, k: 2.3, anim: 55 }, glowMask: [1, 1, 0], fx: { kind: 'nyfire', c: 0xffc46a, c2: 0xff6a7a, tr: 0xffd89a, pal: [0xffd27a, 0xff6a5a, 0x6ad8ff, 0xff9ad0, 0x9affb0], shot: 'nyfire', hit: 'frontier' },
      parts: 'nyfire', en: 0xffb45a, enK: 2.0, enAnim: 1, desc: '남보라 밤하늘에 불꽃이 하나씩 피었다 스러짐 · 꺼내면 신기전 로켓과 놋쇠 화포 꽃잎이 돋음 · 쏠 때 오색 불티 · 처치하면 머리 위로 불꽃 세 발' },
    // EXCLUSIVE — 대기 · 사격 · 재장전 · 살펴보기는 아래 EXT, 처치는 05_models_gskinfx_ny.js
    nx_m16a4_firstlight: { gun: 'm16a4', box: 'ny27', rar: 8, xm: 1, ny: 1, no: 'N1', name: 'FIRST LIGHT', pat: 'nydawn_g', texS: 512, pal: ['#0d1634', '#22335f', '#b8623e', '#e2b65a', '#ffb24a', '#e0542e', '#4a6aa0', '#4c3a66'], sc: 2.1, env: 1.0,
      body: { p: 1, mr: [0.55, 0.34] }, furn: { p: 1, mr: [0.3, 0.4] }, steel: { c: 0xe8bd62, mr: [1, 0.2] },
      glow: { pat: 'nydawn_g', c: 0xffb45a, k: 2.2, anim: 56 }, glowMask: [1, 1, 0], fx: { kind: 'nysun', c: 0xffb24a, c2: 0xffe6a8, tr: 0xffd88a, pal: [0xffb24a, 0xffe6a8, 0xff7a4a, 0xfff6dc], shot: 'frontier', hit: 'dusk' },
      parts: 'nydawn', en: 0xffb85a, enK: 2.0, enAnim: 7,
      deco: [{ kind: 'text', side: 'LR', z: 0.7, dy: -0.004, text: 'FIRST LIGHT', style: 'engrave', col: '#f2cf7a', w: 0.08 }, { kind: 'rim', col: 0xe8bd62, orn: 'gems' }],
      desc: '다섯 봉우리와 물결을 새긴 새벽빛 총 · 쏠수록 해가 떠올라 능선과 햇살이 금빛으로 밝아지고, 쉬면 다시 새벽으로 · 장전하면 해돋이 · 처치하면 그 자리에 첫 해가 떠오름', lore: '가장 먼저 쏜 사람이 새해를 본다.' },
    nx_s12k_redram: { gun: 's12k', box: 'ny27', rar: 8, xm: 1, ny: 1, no: 'N2', name: 'RED RAM', pat: 'nyram_g', texS: 512, pal: ['#4a0a12', '#7a0e18', '#b8202a', '#e6b352', '#8a5a1c', '#5a0a10'], sc: 2.2, env: 1.0,
      body: { p: 1, mr: [0.35, 0.38] }, furn: { p: 1, mr: [0.12, 0.55] }, steel: { c: 0xe8b650, mr: [1, 0.2] },
      glow: { pat: 'nyram_g', c: 0xff5a2a, k: 2.1, anim: 57 }, glowMask: [1, 1, 0], fx: { kind: 'nyram', c: 0xff4a2a, c2: 0xffc05a, tr: 0xff8a4a, pal: [0xff4a2a, 0xffc05a, 0xff7a3a, 0xffe2a0], shot: 'ember', hit: 'ember' },
      parts: 'nyram', en: 0xff5a2a, enK: 1.9, enAnim: 1,
      deco: [{ kind: 'text', side: 'LR', z: 0.64, dy: -0.004, text: 'RED RAM', style: 'engrave', col: '#f2c866', w: 0.06 }, { kind: 'rim', col: 0xe8b650, orn: 'gems' }],
      desc: '진홍 옻칠 미늘과 양털 소용돌이 사이로 불씨가 달아오름 · 총구에 말린 금뿔 한 쌍, 놋방울과 매듭 · 쏘면 뿔이 들이받듯 불티 · 처치하면 거대한 붉은 양이 들이받음', lore: '물러서지 않는 뿔, 꺼지지 않는 불씨.' },
    nx_m24_bell: { gun: 'm24', box: 'ny27', rar: 8, xm: 1, ny: 1, no: 'N3', name: 'MIDNIGHT BELL', pat: 'nybell_g', texS: 512, pal: ['#141c40', '#27356a', '#d9a94e', '#2c5f72', '#0c1024'], sc: 2.3, env: 1.05,
      body: { p: 1, mr: [0.9, 0.34] }, furn: { p: 1, mr: [0.82, 0.4] }, steel: { c: 0xe0b25c, mr: [1, 0.2] },
      glow: { pat: 'nybell_g', c: 0x86b6ff, k: 2.0, anim: 58 }, glowMask: [1, 1, 0], fx: { kind: 'nybell', c: 0x8ab4ff, c2: 0xffd88a, tr: 0xbcd4ff, pal: [0x8ab4ff, 0xffd88a, 0xe6f0ff, 0x6a7cff], shot: 'nybell', hit: 'zero' },
      parts: 'nybell', en: 0x9cc0ff, enK: 1.9, enAnim: 1,
      deco: [{ kind: 'text', side: 'LR', z: 0.66, dy: -0.004, text: 'MIDNIGHT BELL', style: 'engrave', col: '#e8c680', w: 0.09 }],
      desc: '푸른 녹이 앉은 청동 범종을 그대로 총으로 · 당좌와 유두에 밤빛이 고였다가 울림이 총을 따라 번짐 · 쏘면 종이 울리고 총구에서 고리가 퍼짐 · 처치하면 큰 종이 내려와 세 번 울림', lore: '서른세 번째 종이 울리면, 어제는 끝난다.' },
  });

  // ---------- EXCLUSIVE 연출 (GunSkin.EXT) ----------
  const { pool, emit } = GunSkin.fx, _p = new THREE.Vector3(), _q = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _w = new THREE.Vector3();
  const pk = (A) => A[(R2() * A.length) | 0], own = (c) => !c || !!c.isPlayer;
  const snd = (ph, kind, c) => { if (typeof Audio !== 'undefined' && Audio.skinFx) Audio.skinFx(ph, kind, c && !own(c) ? c.pos : null, own(c)); };
  // 그림 (스프라이트용 · 한 번만)
  const TEX = {}, tex = (k, W, H, fn) => { if (TEX[k]) return TEX[k]; const c = cv(W, H), g = c.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round'; fn(g, W, H); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return (TEX[k] = t); };
  const FONT = (w, px) => `${w} ${px}px "Saira Condensed","Arial Narrow",Arial,sans-serif`;
  const halo = (g, x, y, r, st) => { const q = g.createRadialGradient(x, y, 0, x, y, r); for (const [o, c] of st) q.addColorStop(o, c); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const sunTex = () => tex('sun', 256, 256, (g) => {
    halo(g, 128, 128, 128, [[0, 'rgba(255,190,110,0.55)'], [0.45, 'rgba(255,130,60,0.2)'], [1, 'rgba(255,90,40,0)']]); g.save(); g.translate(128, 128); for (let i = 0; i < 24; i++) { g.rotate(TAU / 24); g.fillStyle = i % 2 ? 'rgba(255,226,150,0.55)' : 'rgba(255,180,90,0.34)'; g.beginPath(); g.moveTo(-5, -58); g.lineTo(0, i % 2 ? -122 : -96); g.lineTo(5, -58); g.fill(); } g.restore();
    const q = g.createRadialGradient(118, 112, 4, 128, 128, 56); q.addColorStop(0, '#fffbe6'); q.addColorStop(0.5, '#ffd88a'); q.addColorStop(0.94, '#ff9a3e'); q.addColorStop(1, 'rgba(255,120,50,0)'); g.fillStyle = q; g.beginPath(); g.arc(128, 128, 56, 0, TAU); g.fill();
  });
  // 산과 물결 그림자 (해가 그 뒤로 떠오름)
  const ridgeTex = () => tex('ridge', 512, 192, (g, W, H) => {
    for (const [x, h, w] of [[90, 74, 96], [422, 74, 96], [176, 112, 104], [336, 112, 104], [256, 94, 112]]) { const q = g.createLinearGradient(0, H - 46 - h, 0, H - 40); q.addColorStop(0, '#31487c'); q.addColorStop(1, '#101a3a'); g.fillStyle = q; g.strokeStyle = '#ffd88a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - w, H - 40); g.bezierCurveTo(x - w * 0.6, H - 60, x - w * 0.42, H - 46 - h, x, H - 46 - h); g.bezierCurveTo(x + w * 0.42, H - 46 - h, x + w * 0.6, H - 60, x + w, H - 40); g.closePath(); g.fill(); g.stroke(); }
    for (let r = 0; r < 2; r++) for (let i = 0; i < 15; i++) { const x = 20 + i * 34 + (r ? 17 : 0), y = H - 32 + r * 18; g.fillStyle = '#16244c'; g.beginPath(); g.arc(x, y, 19, Math.PI, 0); g.fill(); for (const R of [18, 11]) { g.strokeStyle = R === 18 ? '#ffcf7a' : '#7fa4dc'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, R, Math.PI, 0); g.stroke(); } }
    g.globalCompositeOperation = 'destination-in'; const m = g.createLinearGradient(0, 0, W, 0); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(0.14, '#000'); m.addColorStop(0.86, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, W, H);
  });
  // 숫양 문장: 말린 금뿔 한 쌍과 얼굴
  const ramTex = () => tex('ram', 320, 256, (g) => {
    halo(g, 160, 128, 126, [[0, 'rgba(255,90,40,0.5)'], [0.5, 'rgba(255,60,30,0.16)'], [1, 'rgba(255,40,20,0)']]); g.translate(160, 118);
    for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.translate(74, 4); for (const [col, w] of [['#4a2408', 40], ['#e8a83c', 31], ['#ffe6a0', 9]]) { g.strokeStyle = col; g.beginPath(); for (let i = 0; i <= 44; i++) { const t = i / 44, a = -2.5 + t * 1.55 * TAU, r = 60 * (1 - 0.8 * t); g.lineWidth = w * (1 - 0.72 * t); if (i) { g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke(); } g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } } g.strokeStyle = 'rgba(90,40,6,0.7)'; g.lineWidth = 3; for (let i = 0; i < 20; i++) { const t = i / 26, a = -2.5 + t * 1.55 * TAU, r = 60 * (1 - 0.8 * t), w = 15 * (1 - 0.72 * t); g.beginPath(); g.moveTo(Math.cos(a) * (r - w), Math.sin(a) * (r - w)); g.lineTo(Math.cos(a) * (r + w), Math.sin(a) * (r + w)); g.stroke(); } g.restore(); }
    g.fillStyle = '#a81420'; for (let i = 0; i < 11; i++) { const a = Math.PI + i / 10 * Math.PI; g.beginPath(); g.arc(Math.cos(a) * 30, -34 + Math.sin(a) * 20, 15, 0, TAU); g.fill(); } g.strokeStyle = '#ff7a5a'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(-32 + i * 16, -44 - Math.sin(i / 4 * Math.PI) * 8, 7, 0, 4.6); g.stroke(); }
    const q = g.createLinearGradient(0, -30, 0, 92); q.addColorStop(0, '#d8303a'); q.addColorStop(1, '#6a0a14'); g.fillStyle = q; g.beginPath(); g.moveTo(-34, -28); g.quadraticCurveTo(-36, 30, -16, 74); g.quadraticCurveTo(0, 96, 16, 74); g.quadraticCurveTo(36, 30, 34, -28); g.closePath(); g.fill(); g.strokeStyle = '#ffce7a'; g.lineWidth = 4; g.stroke();
    for (const s of [-1, 1]) { g.fillStyle = '#ffe9a0'; g.beginPath(); g.moveTo(s * 10, 8); g.lineTo(s * 27, -2); g.lineTo(s * 24, 14); g.closePath(); g.fill(); g.fillStyle = '#3a0408'; g.beginPath(); g.ellipse(s * 7, 70, 4, 6, 0, 0, TAU); g.fill(); } g.fillStyle = '#ffce7a'; g.beginPath(); g.moveTo(0, -24); g.lineTo(8, -10); g.lineTo(0, 8); g.lineTo(-8, -10); g.fill();
  });
  // 범종 그림
  const bellTex = () => tex('bell', 224, 288, (g) => {
    halo(g, 112, 150, 112, [[0, 'rgba(120,160,255,0.42)'], [0.6, 'rgba(90,120,255,0.14)'], [1, 'rgba(70,90,255,0)']]); const B = () => { g.beginPath(); g.moveTo(58, 72); g.bezierCurveTo(70, 50, 154, 50, 166, 72); g.bezierCurveTo(176, 130, 176, 190, 188, 246); g.quadraticCurveTo(112, 262, 36, 246); g.bezierCurveTo(48, 190, 48, 130, 58, 72); g.closePath(); };
    g.strokeStyle = '#e2b866'; g.lineWidth = 11; g.beginPath(); g.arc(112, 42, 17, Math.PI * 0.9, Math.PI * 2.1); g.stroke(); const q = g.createLinearGradient(36, 0, 188, 0); q.addColorStop(0, '#4a3418'); q.addColorStop(0.28, '#d8ac58'); q.addColorStop(0.46, '#fff0c0'); q.addColorStop(0.7, '#a67a36'); q.addColorStop(1, '#3a2812'); g.fillStyle = q; B(); g.fill(); g.save(); B(); g.clip();
    g.strokeStyle = 'rgba(60,38,12,0.85)'; g.lineWidth = 3; for (const y of [82, 98, 222, 238]) { g.beginPath(); g.ellipse(112, y - 8, 90, 10, 0, 0.1, Math.PI - 0.1); g.stroke(); } for (const x of [72, 124]) { g.strokeRect(x, 110, 30, 34); g.fillStyle = '#5a3c14'; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { g.beginPath(); g.arc(x + 6 + a * 9, 117 + b * 10, 2.8, 0, TAU); g.fill(); } }
    g.translate(112, 184); g.fillStyle = 'rgba(70,44,14,0.5)'; g.beginPath(); g.arc(0, 0, 24, 0, TAU); g.fill(); bloom(g, 22, 8, '#f6d890', '#fff6da', 'rgba(70,44,14,0.9)'); g.restore(); g.strokeStyle = '#9cc0ff'; g.lineWidth = 3; g.beginPath(); g.moveTo(37, 246); g.quadraticCurveTo(112, 262, 187, 246); g.stroke();
  });
  const waveTex = () => tex('wave', 256, 256, (g) => { g.translate(128, 128); for (const [r, w, a] of [[118, 5, 0.95], [108, 2, 0.5], [96, 1.5, 0.3]]) { g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = w; g.shadowColor = '#fff'; g.shadowBlur = 10; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); } });
  // 방패연 명판: 이마에 이름 · 가운데 방구멍 · 아래 번호
  const kiteTex = (d, serial) => tex('kite' + d.name + '|' + serial, 384, 456, (g) => {
    const acc = '#' + new THREE.Color(d.fx.c).getHexString(), K = { nysun: ['#16244c', '#ffb24a'], nyram: ['#8e1220', '#ffcf7a'], nybell: ['#1a2450', '#9cc0ff'] }[d.fx.kind] || ['#8e1220', '#ffcf7a'], X = 36, Y = 26, W = 312, H = 404;
    g.save(); g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 16; const q = g.createLinearGradient(0, Y, 0, Y + H); q.addColorStop(0, '#fffaf0'); q.addColorStop(1, '#efe2c6'); g.fillStyle = q; g.fillRect(X, Y, W, H); g.restore();
    g.strokeStyle = 'rgba(150,120,80,0.25)'; g.lineWidth = 1; for (let i = 0; i < 80; i++) { const x = X + R2() * W, y = Y + R2() * H, a = R2() * TAU; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 20, y + Math.sin(a) * 20); g.stroke(); }
    g.fillStyle = K[0]; g.fillRect(X, Y, W, 108); g.fillStyle = K[1]; g.fillRect(X, Y + 108, W, 6); g.fillStyle = K[0]; g.fillRect(X, Y + H - 72, W, 72); g.fillStyle = K[1]; g.fillRect(X, Y + H - 78, W, 6);
    for (let i = 0; i < 10; i++) { g.fillStyle = ['#c8303a', '#e8b83a', '#2f7d5a', '#f2ead8', '#2f5fa8'][i % 5]; g.fillRect(X + i * W / 10, Y + 118, W / 10 + 0.5, 10); }
    g.strokeStyle = 'rgba(160,118,60,0.9)'; g.lineWidth = 5; for (const P of [[X, Y, X + W, Y + H], [X + W, Y, X, Y + H], [X + W / 2, Y, X + W / 2, Y + H], [X, Y + H / 2, X + W, Y + H / 2]]) { g.beginPath(); g.moveTo(P[0], P[1]); g.lineTo(P[2], P[3]); g.stroke(); }
    const cy = Y + H / 2 + 20; g.save(); g.translate(192, cy); g.fillStyle = K[0]; g.beginPath(); g.arc(0, 0, 76, 0, TAU); g.fill(); g.strokeStyle = K[1]; g.lineWidth = 7; g.stroke(); const im = d.fx.kind === 'nyram' ? ramTex() : d.fx.kind === 'nybell' ? bellTex() : sunTex(), iw = im.image.width, ih = im.image.height, s = 132 / Math.max(iw, ih); g.drawImage(im.image, -iw * s / 2, -ih * s / 2, iw * s, ih * s); g.restore();
    g.fillStyle = K[0]; g.fillRect(X + 4, Y + 8, W - 8, 92); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = acc; g.shadowBlur = 12; g.fillStyle = '#fff6dc'; let fs = 62; g.font = FONT(900, fs); while (g.measureText(d.name).width > W - 26) g.font = FONT(900, --fs); g.fillText(d.name, 192, Y + 46); g.shadowBlur = 0; g.font = FONT(800, 22); g.fillStyle = K[1]; g.fillText(`2027 첫 해  ·  ${d.no}`, 192, Y + 88);
    g.fillRect(X, Y + H - 78, W, 6); g.fillStyle = K[0]; g.fillRect(X, Y + H - 72, W, 72); g.font = FONT(900, 40); g.fillStyle = '#fff6dc'; g.fillText(serial ? `소유 #${serial}` : 'EXCLUSIVE', 192, Y + H - 36);
    g.strokeStyle = '#6a4a24'; g.lineWidth = 4; g.strokeRect(X, Y, W, H);
  });
  const tailTex = () => tex('tail', 64, 256, (g) => { [['#c8303a', 14], ['#e8b83a', 32], ['#2f5fa8', 50]].forEach(([c, x], i) => { g.strokeStyle = c; g.lineWidth = 9; g.beginPath(); for (let y = 0; y <= 250; y += 8) { const X = x + Math.sin(y * 0.045 + i) * 9 * (y / 250); y ? g.lineTo(X, y) : g.moveTo(X, y); } g.stroke(); }); });
  const spr = (map, add) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, opacity: 0, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); s.scale.set(0.001, 0.001, 1); s.renderOrder = 9; s.name = 'gdeco-panel'; return s; };
  const backOut = (u) => { const a = 1.9, v = u - 1; return 1 + (a + 1) * v * v * v + a * v * v; }, mv = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

  // 둘레 고리에서 이는 점 (총 길이 f0~f1)
  function ringPt(I, m, r0, r1, f0 = 0, f1 = 1) { const a = R2() * TAU, r = lerp(r0, r1, R2()); _p.set(Math.cos(a) * r, m.boreY + Math.sin(a) * r, lerp(I.z0, I.z1, lerp(f0, f1, R2()))); I.g.localToWorld(_p); return _p; }
  // 총구에서 퍼지는 고리 (점 n개)
  function muzzleRing(s, n, sp, size, life, col, fwd = 0) { _u.set(0, 1, 0); if (Math.abs(s.d.y) > 0.9) _u.set(1, 0, 0); _q.crossVectors(s.d, _u).normalize(); _u.crossVectors(_q, s.d); for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(a), n2 = Math.sin(a); _r.copy(_q).multiplyScalar(c).addScaledVector(_u, n2); _w.copy(s.p).addScaledVector(_r, 0.012 * s.k); emit(s.P, _w, _r.x * sp + s.d.x * fwd, _r.y * sp + s.d.y * fwd, _r.z * sp + s.d.z * fwd, typeof col === 'function' ? col(i) : col, size * s.k, life, { drag: 3.5, grow: -0.3 }); } }
  // 살펴보기 공통: 연이 얼레 실을 타고 올라 총 위에서 흔들림
  function kiteStart(I, s, g) {
    const root = new THREE.Group(), m = g.userData.meta, serial = own(s.c) && typeof Eco !== 'undefined' ? Eco.serialOf(I.id) : ''; root.name = 'gdeco-panel'; root.userData.noSkin = true;
    s.X = { root, tail: spr(tailTex()), kite: spr(kiteTex(I.d, serial)), ex: [] }; s.X.kite.renderOrder = 11; s.X.tail.renderOrder = 10; root.add(s.X.tail, s.X.kite); g.add(root); s.zc = (I.z0 + I.z1) / 2; s.L = I.z1 - I.z0; s.by = m.boreY || 0;
  }
  const extra = (s, map, add, ro = 9) => { const e = spr(map, add); e.renderOrder = ro; s.X.root.add(e); s.X.ex.push(e); return e; };
  function kiteMove(I, s, u, vm, outK, at = 0.3) {
    const X = s.X, k = mv((u - at) / 0.2), w = (vm ? 0.088 : 0.115) * (0.35 + 0.65 * k), sw = Math.sin(s.t * 2.6) * 0.13, y = s.by + lerp(0.03, vm ? 0.15 : 0.19, backOut(clamp((u - at) / 0.26, 0, 1))), x = Math.sin(s.t * 1.7) * 0.008;
    X.kite.position.set(x, y, s.zc - s.L * 0.02); X.kite.scale.set(w, w * 456 / 384, 1); X.kite.material.opacity = k * outK; X.kite.material.rotation = sw; X.tail.center.set(0.5, 1); X.tail.position.set(x, y - w * 0.5, s.zc - s.L * 0.02); X.tail.scale.set(w * 0.34, w * 1.0, 1); X.tail.material.opacity = k * outK * 0.95; X.tail.material.rotation = -sw * 1.6 + Math.sin(s.t * 4) * 0.08;
  }
  function kiteStop(s) { const X = s.X; if (!X) return; X.root.traverse((o) => { if (o.material) o.material.dispose(); }); if (X.root.parent) X.root.parent.remove(X.root); s.X = null; }

  // 빛의 높이(해) — uRise 를 0 = 한밤 · 1 = 해가 다 뜸 으로 씀 (셰이더 빛 모드 56)
  const SUN = { base: 0.26, shot: 0.07, hold: 2.2, fall: 0.085 };
  Object.assign(GunSkin.EXT, {
    nysun: {
      idle(I, g, dt) {
        if (I.sun === undefined) { I.sun = 0.5; I.sunW = 99; }
        I.sunW += dt;
        if (I.insp && I.insp.X) { /* 살펴보기가 직접 정함 */ }
        else if (I.sunTo !== undefined) { const d = I.sunTo - I.sun, v = dt * (I.sunV || 1.6); I.sun = Math.abs(d) <= v ? I.sunTo : I.sun + Math.sign(d) * v; if (I.sun === I.sunTo) I.sunTo = undefined; }
        else if (I.sunW > 20) I.sun += ((0.52 + 0.4 * Math.sin(GunSkin.time * 0.42)) - I.sun) * Math.min(1, dt * 0.8);   // 오래 쏘지 않은 총(로비 · 진열): 천천히 해가 떴다 짐
        else if (I.sunW > SUN.hold) I.sun = Math.max(SUN.base, I.sun - dt * SUN.fall);
        I.U.uRise.value = I.sun;
      },
      mote(I, g, vm, m, k, P) { const s = I.sun === undefined ? 0.5 : I.sun; I.moteT = (vm ? 0.13 : 0.22) / (0.5 + s); ringPt(I, m, 0.03, 0.07); emit(P, _p, (R2() - 0.5) * 0.015, 0.02 + 0.035 * s, (R2() - 0.5) * 0.015, s > 0.55 ? pk([0xffe6a8, 0xffb24a, 0xfff6dc]) : pk([0xff8a4a, 0x8aa8e8, 0xffb24a]), (0.003 + R2() * 0.003) * k, 1.0, { grow: -0.5 }); },
      shot(I, s) { I.sunTo = undefined; I.sun = Math.min(1, (I.sun === undefined ? 0.4 : I.sunW > 20 ? Math.min(I.sun, 0.35) : I.sun) + SUN.shot); I.sunW = 0; if (!s.dim && I.sun > 0.45) muzzleRing(s, 10, 0.55 + I.sun * 0.5, 0.008, 0.2, (i) => (i % 2 ? 0xffe6a8 : 0xff9a4a), 0.3); },
      reload(I, g, c, ph, s) {
        I.sunW = 0;
        if (ph === 'start') { I.sunTo = 0.04; I.sunV = 2.4; } else if (ph === 'mag') { I.sunTo = 0.62; I.sunV = 1.3; snd('reload', 'nysun', c); }
        else if (ph === 'done') { I.sunTo = 1; I.sunV = 2; I.flash = Math.max(I.flash || 0, 0.6); s.act(); for (let i = 0; i < 16; i++) { ringPt(I, s.m, 0.02, 0.05); emit(s.P, _p, (R2() - 0.5) * 0.06, 0.08 + R2() * 0.1, (R2() - 0.5) * 0.06, pk(I.d.fx.pal), (0.004 + R2() * 0.004) * s.k, 0.7, { drag: 1.5, grow: -0.4 }); } }
      },
      // 살펴보기: 산 그림자 뒤로 해가 떠오르며 총이 아래부터 밝아짐 → 꼭대기에서 햇살이 터지고 연이 오름
      start(I, s, g) { kiteStart(I, s, g); s.sun = extra(s, sunTex(), true, 7); s.rdg = extra(s, ridgeTex(), false, 8); snd('mosun', 'dusk', s.c); },
      insp(I, s, g, u, dt, vm, k, P, m) {
        const inK = clamp(u / 0.1, 0, 1), outK = clamp((1 - u) / 0.14, 0, 1), up = mv((u - 0.06) / 0.42), W = vm ? 0.3 : Math.min(0.5, s.L * 0.72); I.sun = lerp(0.02, 1, up); I.sunW = 0; I.U.uRise.value = I.sun;
        const y0 = s.by + 0.05; s.rdg.position.set(0, y0 + W * 0.13, s.zc); s.rdg.scale.set(W, W * 0.375, 1); const hz = 1 - mv((u - 0.56) / 0.16); s.rdg.material.opacity = inK * outK * hz * 0.95;
        const sw = W * (0.36 + 0.16 * up); s.sun.position.set(0, y0 + lerp(-0.02, W * 0.42, up) * (1 - 0) , s.zc); s.sun.scale.set(sw, sw, 1); s.sun.material.opacity = inK * outK * (0.35 + 0.65 * up) * (0.4 + 0.6 * hz); s.sun.material.rotation = s.t * 0.25;
        if (!s.bst && up > 0.98) { s.bst = 1; I.flash = Math.max(I.flash || 0, 0.8); _q.set(0, y0 + W * 0.42, s.zc); g.localToWorld(_q); for (let i = 0; i < 34; i++) { const a = i / 34 * TAU; _r.set(0, Math.sin(a), Math.cos(a)).transformDirection(g.matrixWorld).multiplyScalar(0.28 + (i % 2) * 0.16); emit(P, _q, _r.x, _r.y, _r.z, pk(I.d.fx.pal), (0.005 + R2() * 0.004) * k, 0.6, { drag: 2.4, grow: -0.3 }); } snd('mosun', 'dusk', s.c); }
        if (R2() < dt * 26 * inK * outK) { ringPt(I, m, 0.02, 0.06); emit(P, _p, 0, 0.05 + R2() * 0.04, 0, pk([0xffe6a8, 0xffb24a, 0xff8a4a]), (0.003 + R2() * 0.003) * k, 0.9, { grow: -0.4 }); }
        kiteMove(I, s, u, vm, outK, 0.52);
      },
      stop(I, s) { kiteStop(s); I.sunW = 0; },
    },
    nyram: {
      mote(I, g, vm, m, k, P) { I.moteT = vm ? 0.1 : 0.18; ringPt(I, m, 0.02, 0.045, 0.1, 1); emit(P, _p, (R2() - 0.5) * 0.03, 0.05 + R2() * 0.06, (R2() - 0.5) * 0.03, pk([0xff4a2a, 0xffa04a, 0xffd88a]), (0.0028 + R2() * 0.003) * k, 0.55 + R2() * 0.4, { g: 0.05, drag: 0.6, grow: -0.5 }); },
      // 쏠 때: 양옆 뿔 자리에서 호를 그리며 감기는 불티 두 줄
      shot(I, s) { if (s.dim) return; _u.set(0, 1, 0); _q.crossVectors(s.d, _u).normalize(); for (const sd of [-1, 1]) for (let i = 0; i < 7; i++) { const t = i / 6, a = 0.2 + t * 2.6; _r.copy(_q).multiplyScalar(sd * Math.sin(a) * 1.3).addScaledVector(_u, Math.cos(a) * 0.9).addScaledVector(s.d, 1.1 - t * 0.8); _w.copy(s.p).addScaledVector(_q, sd * 0.02 * s.k); emit(s.P, _w, _r.x, _r.y, _r.z, i % 2 ? 0xffc05a : 0xff4a2a, (0.009 - t * 0.004) * s.k, 0.16 + t * 0.1, { drag: 5, grow: -0.3 }); } },
      reload(I, g, c, ph, s) { if (ph !== 'mag' && ph !== 'done') return; I.U.uDeploy.value = 0.8; I.coreT = 0.35; if (ph === 'done') I.flash = Math.max(I.flash || 0, 0.8); s.act(); if (ph === 'mag') snd('reload', 'nyram', c); for (let i = 0; i < 14; i++) { ringPt(I, s.m, 0.015, 0.035, 0.2, 0.8); emit(s.P, _p, (R2() - 0.5) * 0.25, 0.1 + R2() * 0.25, (R2() - 0.5) * 0.25, pk(I.d.fx.pal), (0.004 + R2() * 0.004) * s.k, 0.45, { g: -0.5, drag: 1.5 }); } },
      // 살펴보기: 붉은 양 문장이 두 번 땅을 구르듯 들썩이다 앞으로 들이받음 → 불티와 고리 → 연
      start(I, s, g) { kiteStart(I, s, g); s.ram = extra(s, ramTex(), false, 8); s.rg = extra(s, waveTex(), true, 7); s.rg.material.color.setHex(0xff7a3a); s.hit = 0; },
      insp(I, s, g, u, dt, vm, k, P, m) {
        const outK = clamp((1 - u) / 0.14, 0, 1), W = vm ? 0.16 : 0.2, T = [0.12, 0.24, 0.42], y0 = s.by + 0.11, inK = clamp(u / 0.08, 0, 1);
        let y = y0, sc = 1, op = inK; for (const t of [T[0], T[1]]) { const d = (u - t) / 0.09; if (d > 0 && d < 1) { y -= 0.016 * Math.sin(d * Math.PI); sc = 1 + 0.08 * Math.sin(d * Math.PI); } } const ch = clamp((u - 0.34) / 0.08, 0, 1), af = clamp((u - T[2]) / 0.12, 0, 1); sc *= 1 - 0.18 * Math.sin(Math.min(1, ch) * Math.PI) + 1.5 * af * af; op *= 1 - af; y += 0.01 * Math.sin(ch * Math.PI);
        s.ram.position.set(0, y, s.zc); s.ram.scale.set(W * sc, W * sc * 0.8, 1); s.ram.material.opacity = op; s.ram.visible = op > 0.01;
        if (s.hit < 3 && u >= T[s.hit]) { const big = s.hit === 2; s.hit++; s.rT = 0; s.rB = big ? 1 : 0.5; I.flash = Math.max(I.flash || 0, big ? 0.9 : 0.45); _q.set(0, y0 - (big ? 0 : 0.05), s.zc); g.localToWorld(_q); for (let i = 0; i < (big ? 44 : 14); i++) { _r.set(R2() - 0.5, R2() * 0.8, R2() - 0.5).normalize().multiplyScalar((big ? 0.5 : 0.22) * (0.5 + R2())); emit(P, _q, _r.x, _r.y, _r.z, pk(I.d.fx.pal), (0.004 + R2() * 0.005) * k, 0.4 + R2() * 0.4, { g: -0.7, drag: 2 }); } snd(big ? 'ramhit' : 'ramstep', 'nyram', s.c); }
        if (s.rT !== undefined) { s.rT += dt; const q = clamp(s.rT / 0.4, 0, 1), R = (0.08 + 0.26 * q) * s.rB * (vm ? 1 : 1.5); s.rg.position.set(0, y0 - 0.03, s.zc); s.rg.scale.set(R, R * 0.5, 1); s.rg.material.opacity = (1 - q) * 0.9; }
        I.U.uDeploy.value = Math.max(I.U.uDeploy.value, 0.35 * outK * (0.5 + 0.5 * Math.sin(s.t * 9)));
        kiteMove(I, s, u, vm, outK, 0.5);
      },
      stop(I, s) { kiteStop(s); },
    },
    nybell: {
      mote(I, g, vm, m, k, P) { I.moteT = vm ? 0.14 : 0.24; ringPt(I, m, 0.03, 0.075); emit(P, _p, (R2() - 0.5) * 0.012, -0.006 + R2() * 0.02, (R2() - 0.5) * 0.012, pk([0x8ab4ff, 0xe6f0ff, 0xffd88a]), (0.0026 + R2() * 0.0032) * k, 1.1, { grow: -0.5 }); },
      // 쏠 때: 종소리 고리 셋이 총구에서 차례로 퍼짐 (뒤의 둘은 늦게)
      shot(I, s) { I.toll = { t: 0, n: s.dim ? 3 : 1 }; if (!s.dim) muzzleRing(s, 22, 0.95, 0.008, 0.34, (i) => (i % 3 ? 0x9cc0ff : 0xffe2a8), 0.1); I.tollS = { sc: GunSkin.sceneOf(I.g), k: s.k }; },
      idle(I, g, dt) { const T = I.toll; if (!T) return; T.t += dt; if (T.n < 3 && T.t > T.n * 0.16) { T.n++; const sc = GunSkin.sceneOf(g); if (sc) { const m = g.userData.meta; _p.set(0, m.boreY, m.muzzleZ + 0.01); g.localToWorld(_p); _r.set(0, 0, 1).transformDirection(g.matrixWorld); const s = { P: pool(sc), p: _p.clone(), d: _r.clone(), k: I.tollS.k }; muzzleRing(s, 18, 0.7 - T.n * 0.1, 0.0055, 0.4, 0x8ab4ff, 0.05); } } if (T.t > 1) I.toll = null; },
      reload(I, g, c, ph, s) { if (ph !== 'done') return; I.flash = Math.max(I.flash || 0, 0.9); s.act(); snd('reload', 'nybell', c); _q.set(0, s.m.boreY, lerp(I.z0, I.z1, 0.5)); g.localToWorld(_q); _r.set(0, 0, 1).transformDirection(g.matrixWorld); muzzleRing({ P: s.P, p: _q.clone(), d: _r.clone(), k: s.k }, 20, 0.22, 0.0045, 0.6, 0x9cc0ff); },
      // 살펴보기: 큰 종이 내려와 흔들리며 세 번 울림 — 칠 때마다 고리가 퍼지고 총의 새김이 번쩍 → 연
      start(I, s, g) { kiteStart(I, s, g); s.bell = extra(s, bellTex(), false, 8); s.rgs = [0, 1, 2].map(() => { const r = extra(s, waveTex(), true, 7); r.material.color.setHex(0x9cc0ff); return r; }); s.n = 0; s.rt = [-1, -1, -1]; },
      insp(I, s, g, u, dt, vm, k, P, m) {
        const outK = clamp((1 - u) / 0.14, 0, 1), W = vm ? 0.11 : 0.14, T = [0.16, 0.3, 0.44], y0 = s.by + 0.125, dn = mv(u / 0.12), go = clamp((u - 0.52) / 0.12, 0, 1);
        let sw = 0; if (s.n) { const d = (u - T[s.n - 1]) * s.dur; sw = Math.sin(d * 11) * 0.2 * Math.exp(-d * 2.4) * (s.n % 2 ? 1 : -1); }
        s.bell.center.set(0.5, 0.94); s.bell.position.set(0, y0 + W * 0.6 + (1 - dn) * 0.05 + go * 0.05, s.zc); s.bell.scale.set(W, W * 288 / 224, 1); s.bell.material.rotation = sw; s.bell.material.opacity = dn * (1 - go);
        if (s.n < 3 && u >= T[s.n]) { s.rt[s.n] = 0; s.n++; I.flash = Math.max(I.flash || 0, 0.9); snd('toll', 'nybell', s.c); _q.set(0, y0 - W * 0.3, s.zc); g.localToWorld(_q); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; _r.set(0, Math.sin(a), Math.cos(a)).transformDirection(g.matrixWorld).multiplyScalar(0.3); emit(P, _q, _r.x, _r.y, _r.z, i % 3 ? 0x9cc0ff : 0xffd88a, 0.0045 * k, 0.55, { drag: 1.6, grow: -0.3 }); } }
        s.rt.forEach((t, i) => { const r = s.rgs[i]; if (t < 0) return; s.rt[i] += dt; const q = clamp(s.rt[i] / 0.7, 0, 1), R = (0.07 + 0.4 * Math.sqrt(q)) * (vm ? 1 : 1.4); r.position.set(0, y0 - W * 0.1, s.zc); r.scale.set(R, R, 1); r.material.opacity = (1 - q) * 0.8; });
        kiteMove(I, s, u, vm, outK, 0.54);
      },
      stop(I, s) { kiteStop(s); },
    },
  });
  // 울트라레어 사격: 총구에서 작은 불꽃송이 (오색 살 + 흰 씨)
  Object.assign(GunSkin.SHOT, {
    nyfire(P, k, fx) { const { p, d } = GunSkin.shotAt(); emit(P, p, 0, 0, 0, 0xfff2cc, 0.05 * k, 0.07, { grow: 0.8 }); const s = { P, p: p.clone().addScaledVector(d, 0.03 * k), d: d.clone(), k }; const c0 = pk(fx.pal); muzzleRing(s, 12, 1.1, 0.0085, 0.2, (i) => (i % 2 ? c0 : 0xfff0c8), 0.9); for (let i = 0; i < 6; i++) emit(P, p, d.x * (1.5 + R2() * 2) + (R2() - 0.5) * 0.7, d.y * 2 + (R2() - 0.3) * 0.7, d.z * (1.5 + R2() * 2) + (R2() - 0.5) * 0.7, pk(fx.pal), (0.006 + R2() * 0.005) * k, 0.2 + R2() * 0.14, { drag: 4, g: -1.5 }); },
    nybell(P, k) { const { p, d } = GunSkin.shotAt(); emit(P, p, 0, 0, 0, 0xe6f0ff, 0.055 * k, 0.08, { grow: 0.9 }); emit(P, p, d.x * 0.4, d.y * 0.4, d.z * 0.4, 0x8ab4ff, 0.035 * k, 0.16, { grow: 1.1, drag: 3 }); for (let i = 0; i < 6; i++) emit(P, p, d.x * 2.4 + (R2() - 0.5) * 0.8, d.y * 2.4 + (R2() - 0.5) * 0.8, d.z * 2.4 + (R2() - 0.5) * 0.8, i % 2 ? 0xffd88a : 0x8ab4ff, 0.006 * k, 0.18 + R2() * 0.1, { drag: 5 }); },
  });
  return { sunTex, ramTex, bellTex, waveTex, ridgeTex, horn, coil, bloom, cloud, spiral, sheet, tex, halo, cv, vnoise, muzzleRing };
})();
