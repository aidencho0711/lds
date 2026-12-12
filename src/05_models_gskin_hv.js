// ============================================================
// 05_models_gskin_hv.js — v31 중화기 상자(hv) 총기 스킨: 박격포 7종 · 플레어건 4종 (모두 자체 디자인)
//  · 희귀 = 단색 도장 · 초희귀 = 무늬(스플린터 위장 · 경고 줄무늬) · 슈퍼레어 = 금속 광택 + 빛나는 선(사거리 눈금 · 육각 이음매) + 약한 효과(lite)
//  · 울트라레어: 천둥 포격 · 유성 낙하(박격포) · 불사조(플레어건) — 움직이는 빛(총 셰이더 모드 40~42, 05_models_gskin.js) · 꺼내면 돋는 부속품 · 각인
//    날아가는 탄·꼬리·폭발/신호탄 모양은 06_combat_lob_hv.js · 06_boom_hv.js (스타일 이름 = fx.kind)
//  · 박격포 부속품·각인은 들린 관을 따라 붙인다: 자리 = meta.tipPos(포구)에서 관을 따라 뒤로 tb(m) · 관 각도 = meta.elev || 0.8 라디안
//    GunParts 의 'ring' 자리로 지오메트리를 만들고(관 좌표: +z = 관을 따라 포구 쪽, +y = 관에 수직인 위·뒤, ±x = 옆), 붙인 뒤 관 자리·기울기로 옮긴다
//    관 반지름은 몸체에 광선을 쏴서 재고 부속품 크기를 맞춤 (모델이 바뀌어도 포구 자리·관 각도만 같으면 그대로 맞음)
// ============================================================
const HvSkin = (() => {
  const cv = (S) => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  const W9 = (S, fn) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) fn(dx, dy); };
  const black = (S) => { const c = cv(S), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, S, S); return c; };
  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  // 이어 붙여도 맞는 값 잡음 (주기 N)
  function vnoise(rng, N) {
    const v = []; for (let i = 0; i < N * N; i++) v.push(rng());
    return (x, y) => {
      const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, X0 = ((x0 % N) + N) % N, Y0 = ((y0 % N) + N) % N, X1 = (X0 + 1) % N, Y1 = (Y0 + 1) % N;
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      return lerp(lerp(v[Y0 * N + X0], v[Y0 * N + X1], sx), lerp(v[Y1 * N + X0], v[Y1 * N + X1], sx), sy);
    };
  }
  // 갈라지는 번개 줄기 (W9 로 이음매 없이) — 마구 걷다가 가끔 가지
  function bolts(c, S, rng, n, w0) {
    const bolt = (x, y, a, k, w) => {
      for (let i = 0; i < k; i++) {
        const L = S * (0.012 + rng() * 0.02), nx = x + Math.cos(a) * L, ny = y + Math.sin(a) * L;
        W9(S, (dx, dy) => { c.lineWidth = w; c.beginPath(); c.moveTo(x + dx, y + dy); c.lineTo(nx + dx, ny + dy); c.stroke(); });
        x = nx; y = ny; a += (rng() - 0.5) * 1.3; w = Math.max(0.6, w * 0.97);
        if (rng() < 0.09 && k > 6) bolt(x, y, a + (rng() < 0.5 ? 0.9 : -0.9), Math.floor((k - i) * 0.45), w * 0.6);
      }
    };
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (let b = 0; b < n; b++) bolt(rng() * S, rng() * S, rng() * TAU, 22 + Math.floor(rng() * 18), w0);
  }

  // ---------- 무늬 (무늬 + 빛 지도) ----------
  const PAT2 = {
    // 스플린터 위장 — pal: [바탕, 조각1, 조각2, 어두운 조각, 빗줄기]: 한쪽으로 기운 날카로운 다각형 조각 + 짧은 빗줄기
    hvsplinter(S, pal, rng) {
      const a = cv(S), c = a.getContext('2d'), tilt = -0.45;
      c.fillStyle = pal[0]; c.fillRect(0, 0, S, S);
      const shard = (col, n, r0, r1) => {
        c.fillStyle = col;
        for (let i = 0; i < n; i++) {
          const x = rng() * S, y = rng() * S, k = 3 + Math.floor(rng() * 3), a0 = rng() * TAU, t0 = tilt + (rng() - 0.5) * 0.3, ct = Math.cos(t0), st = Math.sin(t0), pts = [];
          for (let j = 0; j < k; j++) { const t = a0 + j / k * TAU + (rng() - 0.5) * 0.8, r = S * (r0 + rng() * (r1 - r0)), px = Math.cos(t) * r * 1.9, py = Math.sin(t) * r * 0.55; pts.push([px * ct - py * st, px * st + py * ct]); }
          W9(S, (dx, dy) => { c.beginPath(); pts.forEach(([px, py], j) => (j ? c.lineTo(x + dx + px, y + dy + py) : c.moveTo(x + dx + px, y + dy + py))); c.closePath(); c.fill(); });
        }
      };
      shard(pal[1], 24, 0.05, 0.12); shard(pal[2], 18, 0.04, 0.1); shard(pal[3], 12, 0.03, 0.07);
      c.strokeStyle = pal[4]; c.globalAlpha = 0.5; c.lineWidth = Math.max(1, S / 256);
      for (let i = 0; i < 240; i++) { const x = rng() * S, y = rng() * S, L = S * (0.015 + rng() * 0.03); W9(S, (dx, dy) => { c.beginPath(); c.moveTo(x + dx, y + dy); c.lineTo(x + dx + L * 0.22, y + dy + L); c.stroke(); }); }
      c.globalAlpha = 1;
      return { alb: a, glow: black(S) };
    },
    // 경고 줄무늬 — pal: [줄 A, 줄 B, 벗겨진 쇠, 표식 색]: 사선 줄 + 벗겨진 자국·긁힘 + 가운데 띠의 스텐실 경고 삼각형
    //  (총 무늬는 옆면에서 좌우가 뒤집혀 보이므로 글자 대신 좌우 대칭인 삼각형)
    hvhazard(S, pal, rng) {
      const a = cv(S), c = a.getContext('2d'), P = S / 4;
      c.fillStyle = pal[0]; c.fillRect(0, 0, S, S); c.fillStyle = pal[1];
      for (let k = -4; k < 9; k++) { const x0 = k * P; c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0 + P / 2, 0); c.lineTo(x0 + P / 2 - S, S); c.lineTo(x0 - S, S); c.closePath(); c.fill(); }
      // 가운데 띠 + 스텐실 표식 넷 (띠 안에서만 — 가장자리를 넘지 않게)
      const by = S * 0.42, bh = S * 0.16, lw = Math.max(1, S / 200); c.fillStyle = pal[1]; c.fillRect(0, by, S, bh);
      c.fillStyle = pal[0]; c.fillRect(0, by + bh * 0.05, S, lw); c.fillRect(0, by + bh * 0.95 - lw, S, lw);
      for (let i = 0; i < 4; i++) {
        const x = S * (i + 0.5) / 4, y = by + bh * 0.5, r = bh * 0.34; c.fillStyle = pal[3];
        c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * 1.1, y + r * 0.85); c.lineTo(x - r * 1.1, y + r * 0.85); c.closePath(); c.fill(); c.fillStyle = pal[1]; c.fillRect(x - r * 0.1, y - r * 0.45, r * 0.2, r * 0.75); c.fillRect(x - r * 0.1, y + r * 0.42, r * 0.2, r * 0.2);
      }
      // 벗겨진 자국(쇠가 드러남)·긁힘·때
      c.fillStyle = pal[2];
      for (let i = 0; i < 70; i++) { const x = rng() * S, y = rng() * S, r = S * (0.003 + rng() * 0.012), pts = []; for (let j = 0; j < 7; j++) { const t = j / 7 * TAU, rr = r * (0.5 + rng() * 0.8); pts.push([Math.cos(t) * rr * 1.4, Math.sin(t) * rr]); } c.globalAlpha = 0.55 + rng() * 0.4; W9(S, (dx, dy) => { c.beginPath(); pts.forEach(([px, py], j) => (j ? c.lineTo(x + dx + px, y + dy + py) : c.moveTo(x + dx + px, y + dy + py))); c.closePath(); c.fill(); }); }
      c.strokeStyle = pal[2]; c.lineWidth = Math.max(1, S / 380);
      for (let i = 0; i < 50; i++) { const x = rng() * S, y = rng() * S, a0 = rng() * TAU, L = S * (0.02 + rng() * 0.07); c.globalAlpha = 0.3 + rng() * 0.4; W9(S, (dx, dy) => { c.beginPath(); c.moveTo(x + dx, y + dy); c.lineTo(x + dx + Math.cos(a0) * L, y + dy + Math.sin(a0) * L); c.stroke(); }); }
      const n = vnoise(rng, 8); c.globalAlpha = 1;
      const D = c.getImageData(0, 0, S, S), d = D.data;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = 0.82 + 0.18 * n(x / S * 8, y / S * 8), i4 = (y * S + x) * 4; d[i4] *= k; d[i4 + 1] *= k; d[i4 + 2] *= k; }
      c.putImageData(D, 0, 0);
      return { alb: a, glow: black(S) };
    },
    // 축포(불꽃놀이) — pal: [밤하늘, 색1~4]: 짙은 바탕에 크고 작은 불꽃이 터진 자리(바깥으로 뻗는 빛살 + 끝의 불똥) · 흩어진 작은 불티
    hvfirework(S, pal, rng) {
      const a = cv(S), c = a.getContext('2d'); c.fillStyle = pal[0]; c.fillRect(0, 0, S, S); c.lineCap = 'round';
      for (let i = 0; i < 260; i++) { const x = rng() * S, y = rng() * S, r = S * (0.0015 + rng() * 0.002); c.fillStyle = pal[1 + ((rng() * 4) | 0)]; c.globalAlpha = 0.35 + rng() * 0.4; W9(S, (dx, dy) => { c.beginPath(); c.arc(x + dx, y + dy, r, 0, TAU); c.fill(); }); }
      for (let b = 0; b < 13; b++) {
        const x = rng() * S, y = rng() * S, R = S * (0.05 + rng() * 0.07), n = 14 + ((rng() * 10) | 0), col = pal[1 + (b % 4)], col2 = pal[1 + ((b + 1 + ((rng() * 3) | 0)) % 4)];
        const rays = Array.from({ length: n }, (_, k) => [k / n * TAU + rng() * 0.2, R * (0.8 + rng() * 0.25)]);   // 이어 붙인 아홉 벌이 같은 모양이게 미리
        W9(S, (dx, dy) => {
          for (const [t, r1] of rays) {
            const r0 = R * 0.22, cx = x + dx, cy = y + dy;
            const gr = c.createLinearGradient(cx + Math.cos(t) * r0, cy + Math.sin(t) * r0, cx + Math.cos(t) * r1, cy + Math.sin(t) * r1); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, col); gr.addColorStop(1, col);
            c.globalAlpha = 0.9; c.strokeStyle = gr; c.lineWidth = Math.max(1, S / 260); c.beginPath(); c.moveTo(cx + Math.cos(t) * r0, cy + Math.sin(t) * r0); c.lineTo(cx + Math.cos(t) * r1, cy + Math.sin(t) * r1); c.stroke();
            c.fillStyle = col2; c.beginPath(); c.arc(cx + Math.cos(t) * r1 * 1.06, cy + Math.sin(t) * r1 * 1.06, Math.max(1, S / 220), 0, TAU); c.fill();
          }
          c.globalAlpha = 1; c.fillStyle = '#fff6e0'; c.beginPath(); c.arc(x + dx, y + dy, Math.max(1, S / 180), 0, TAU); c.fill();
        });
      }
      c.globalAlpha = 1;
      return { alb: a, glow: black(S) };
    },
    // 천둥 포격 — pal: [먹구름 짙은, 중간, 밝은 구름 테, 번개 빛]: 겹친 먹구름 덩이 + 사선 빗줄기 · 빛 지도 = 갈라지는 번개 (무늬에도 옅게 새겨짐)
    hvstorm(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), A = c.createImageData(S, S);
      const n1 = vnoise(rng, 5), n2 = vnoise(rng, 11), n3 = vnoise(rng, 27), c0 = rgb(pal[0]), c1 = rgb(pal[1]), c2 = rgb(pal[2]);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const u = x / S, v = y / S, f = n1(u * 5, v * 5) * 0.55 + n2(u * 11, v * 11) * 0.3 + n3(u * 27, v * 27) * 0.15, b = ss(0.36, 0.7, f), rim = ss(0.6, 0.8, f) * 0.55, i4 = (y * S + x) * 4;
        for (let ch = 0; ch < 3; ch++) A.data[i4 + ch] = lerp(lerp(c0[ch], c1[ch], b), c2[ch], rim);
        A.data[i4 + 3] = 255;
      }
      c.putImageData(A, 0, 0);
      c.strokeStyle = pal[2]; c.lineWidth = Math.max(1, S / 300);
      for (let i = 0; i < 160; i++) { const x = rng() * S, y = rng() * S, L = S * (0.03 + rng() * 0.05); c.globalAlpha = 0.12 + rng() * 0.18; W9(S, (dx, dy) => { c.beginPath(); c.moveTo(x + dx, y + dy); c.lineTo(x + dx - L * 0.3, y + dy + L); c.stroke(); }); }
      gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      const seed = rng() * 1e9, r1 = mulberry32(seed | 0), r2 = mulberry32(seed | 0);
      c.globalAlpha = 0.5; c.strokeStyle = pal[3]; bolts(c, S, r1, 7, S / 150);
      c.globalAlpha = 1; gc.strokeStyle = '#fff'; gc.shadowColor = '#fff'; gc.shadowBlur = S / 90; bolts(gc, S, r2, 7, S / 150);
      return { alb: a, glow: g };
    },
    // 유성 낙하 — pal: [밤하늘, 성운 보라, 성운 청록, 별]: 짙은 남색 하늘 + 성운 + 별 무리 + 사선 혜성 줄 · 빛 지도 = 별·혜성·별자리 선
    hvstar(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), A = c.createImageData(S, S);
      const n1 = vnoise(rng, 4), n2 = vnoise(rng, 9), n3 = vnoise(rng, 23), c0 = rgb(pal[0]), c1 = rgb(pal[1]), c2 = rgb(pal[2]);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const u = x / S, v = y / S, f = n1(u * 4, v * 4) * 0.6 + n2(u * 9, v * 9) * 0.3 + n3(u * 23, v * 23) * 0.1, h = n2(u * 9 + 3.7, v * 9 + 1.3), neb = ss(0.45, 0.85, f) * 0.75, i4 = (y * S + x) * 4;
        for (let ch = 0; ch < 3; ch++) A.data[i4 + ch] = lerp(c0[ch], lerp(c1[ch], c2[ch], ss(0.35, 0.75, h)), neb);
        A.data[i4 + 3] = 255;
      }
      c.putImageData(A, 0, 0);
      gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      const star = (x, y, r, b, big) => {
        for (const [ctx, col] of [[c, pal[3]], [gc, '#ffffff']]) {
          W9(S, (dx, dy) => {
            ctx.globalAlpha = b; const gr = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r * 3); gr.addColorStop(0, col); gr.addColorStop(0.3, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fillRect(x + dx - r * 3, y + dy - r * 3, r * 6, r * 6);
            if (big) { ctx.fillStyle = col; ctx.globalAlpha = b * 0.8; ctx.fillRect(x + dx - r * 5, y + dy - r * 0.18, r * 10, r * 0.36); ctx.fillRect(x + dx - r * 0.18, y + dy - r * 5, r * 0.36, r * 10); }
          });
        }
      };
      const bright = [];
      for (let i = 0; i < 260; i++) star(rng() * S, rng() * S, S / 512 * (0.6 + rng() * 0.9), 0.35 + rng() * 0.6, false);
      for (let i = 0; i < 16; i++) { const x = rng() * S, y = rng() * S; bright.push([x, y]); star(x, y, S / 512 * (1.4 + rng() * 1.2), 1, true); }
      // 별자리 선 (빛 지도에만 옅게)
      gc.globalAlpha = 0.32; gc.strokeStyle = '#fff'; gc.lineWidth = Math.max(1, S / 400);
      for (let i = 0; i + 1 < bright.length; i += 2) { const [x0, y0] = bright[i], [x1, y1] = bright[i + 1]; if (Math.hypot(x1 - x0, y1 - y0) > S * 0.35) continue; W9(S, (dx, dy) => { gc.beginPath(); gc.moveTo(x0 + dx, y0 + dy); gc.lineTo(x1 + dx, y1 + dy); gc.stroke(); }); }
      // 혜성 줄: 밝은 머리 → 보라·청록으로 사라지는 꼬리 (모두 같은 사선)
      for (let i = 0; i < 5; i++) {
        const x = rng() * S, y = rng() * S, L = S * (0.16 + rng() * 0.14), tx = x - L * 0.8, ty = y + L * 0.6, w = S / 512 * (1.6 + rng());
        for (const [ctx, head, tail] of [[c, pal[3], pal[1]], [gc, '#ffffff', 'rgba(255,255,255,0)']]) {
          W9(S, (dx, dy) => { const gr = ctx.createLinearGradient(x + dx, y + dy, tx + dx, ty + dy); gr.addColorStop(0, head); gr.addColorStop(0.25, tail); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = 0.9; ctx.strokeStyle = gr; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + dx, y + dy); ctx.lineTo(tx + dx, ty + dy); ctx.stroke(); });
        }
      }
      c.globalAlpha = gc.globalAlpha = 1;
      return { alb: a, glow: g };
    },
    // 불사조 — pal: [짙은 진홍, 주홍, 금, 불씨 주황, 검정]: 겹겹이 내려앉은 긴 깃털(금빛 깃대 · 비스듬한 깃가지 · 끝이 불씨처럼 달아오름) · 빛 지도 = 깃대·깃 끝·테두리
    hvphoenix(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), n = 6, w = S / n, h = S / n;
      c.fillStyle = pal[4]; c.fillRect(0, 0, S, S); gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      const lw = Math.max(1, S / 300);
      // 위 줄부터 그리면 아래 줄 깃털이 위 깃털 끝을 덮는다 → 아래에서 위로: 깃 끝(아래)이 다음 줄 위로 내려앉음
      for (let row = n + 1; row >= -1; row--) {
        const y = row * h, off = ((row % 2) + 2) % 2 * w * 0.5;
        for (let col = -1; col <= n; col++) {
          const x = col * w + off + (rng() - 0.5) * w * 0.08, H2 = h * 1.85, W2 = w * 0.56;
          const path = (ctx, dx, dy) => { ctx.beginPath(); ctx.moveTo(x + dx, y + dy - H2 * 0.15); ctx.bezierCurveTo(x + dx + W2, y + dy + H2 * 0.05, x + dx + W2 * 0.8, y + dy + H2 * 0.7, x + dx, y + dy + H2 * 0.85); ctx.bezierCurveTo(x + dx - W2 * 0.8, y + dy + H2 * 0.7, x + dx - W2, y + dy + H2 * 0.05, x + dx, y + dy - H2 * 0.15); ctx.closePath(); };
          W9(S, (dx, dy) => {
            const gr = c.createLinearGradient(0, y + dy, 0, y + dy + H2 * 0.85); gr.addColorStop(0, pal[0]); gr.addColorStop(0.45, pal[1]); gr.addColorStop(0.82, pal[3]); gr.addColorStop(1, pal[2]);
            path(c, dx, dy); c.fillStyle = gr; c.fill(); c.strokeStyle = pal[4]; c.lineWidth = lw * 1.6; c.stroke();
            // 깃가지: 깃대에서 비스듬히 아래로
            c.strokeStyle = 'rgba(0,0,0,0.28)'; c.lineWidth = lw; for (let k = 1; k < 7; k++) { const yy = y + dy + H2 * k * 0.1; for (const s of [1, -1]) { c.beginPath(); c.moveTo(x + dx, yy); c.lineTo(x + dx + s * W2 * 0.62, yy + H2 * 0.09); c.stroke(); } }
            c.strokeStyle = pal[2]; c.lineWidth = lw * 1.4; c.beginPath(); c.moveTo(x + dx, y + dy - H2 * 0.1); c.lineTo(x + dx, y + dy + H2 * 0.78); c.stroke();
            // 빛 지도: 아래 줄 깃털이 덮을 자리는 검게 칠해 가림 → 깃대 · 깃 끝 · 테두리
            path(gc, dx, dy); gc.fillStyle = '#000'; gc.fill();
            const gg = gc.createLinearGradient(0, y + dy + H2 * 0.5, 0, y + dy + H2 * 0.85); gg.addColorStop(0, 'rgba(255,255,255,0)'); gg.addColorStop(1, 'rgba(255,255,255,0.85)'); gc.fillStyle = gg; path(gc, dx, dy); gc.fill();
            gc.strokeStyle = 'rgba(255,255,255,0.55)'; gc.lineWidth = lw * 1.2; path(gc, dx, dy); gc.stroke();
            gc.strokeStyle = '#fff'; gc.lineWidth = lw * 1.5; gc.beginPath(); gc.moveTo(x + dx, y + dy - H2 * 0.1); gc.lineTo(x + dx, y + dy + H2 * 0.78); gc.stroke();
          });
        }
      }
      return { alb: a, glow: g };
    },
  };
  // ---------- 빛 지도만 (흰 선 = 빛남) ----------
  const GLOW = {
    // 사거리 눈금: 두 줄 기준선 + 긴·중간·짧은 눈금 + 큰 눈금마다 마름모 표 + 작은 갈매기표 (옆면에서 뒤집혀 보여도 어색하지 않게 숫자 없이)
    hvscale(gc, S) {
      const lw = Math.max(1, S / 220); gc.fillStyle = '#fff';
      for (const y0 of [0.2, 0.7]) {
        gc.fillRect(0, S * y0, S, lw);
        for (let i = 0; i < 32; i++) { const L = i % 8 === 0 ? 0.1 : i % 4 === 0 ? 0.065 : i % 2 === 0 ? 0.042 : 0.026; gc.fillRect(i * S / 32, S * y0, lw, S * L); }
        for (let i = 0; i < 4; i++) { const x = i * S / 4 + S * 0.004, y = S * (y0 + 0.135), r = S * 0.016; gc.beginPath(); gc.moveTo(x, y - r); gc.lineTo(x + r, y); gc.lineTo(x, y + r); gc.lineTo(x - r, y); gc.closePath(); gc.fill(); }
        gc.lineWidth = lw; gc.strokeStyle = '#fff'; for (let i = 0; i < 4; i++) { const x = i * S / 4 + S * 0.125, y = S * (y0 + 0.12); gc.beginPath(); gc.moveTo(x - S * 0.018, y); gc.lineTo(x, y + S * 0.018); gc.lineTo(x + S * 0.018, y); gc.stroke(); }
      }
    },
    // 육각 이음매: 장갑판 사이 가는 선 + 꼭짓점 작은 점 (4줄 · 이어 붙여도 맞게 살짝 눌린 육각)
    hvhex(gc, S) {
      const w = S / 4, H = S / 3, lw = Math.max(1, S / 240); gc.strokeStyle = '#fff'; gc.fillStyle = '#fff'; gc.lineWidth = lw; gc.lineJoin = 'round';
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const cx = (i + (j % 2) * 0.5) * w, cy = (j + 0.5) * S / 4, P = [[cx, cy - H / 2], [cx + w / 2, cy - H / 4], [cx + w / 2, cy + H / 4], [cx, cy + H / 2], [cx - w / 2, cy + H / 4], [cx - w / 2, cy - H / 4]];
        W9(S, (dx, dy) => { gc.beginPath(); P.forEach(([x, y], k) => (k ? gc.lineTo(x + dx, y + dy) : gc.moveTo(x + dx, y + dy))); gc.closePath(); gc.stroke(); for (const [x, y] of [P[0], P[2]]) { gc.beginPath(); gc.arc(x + dx, y + dy, lw * 1.8, 0, TAU); gc.fill(); } });
      }
    },
  };
  Object.assign(GunSkin.PAT2, PAT2); Object.assign(GunSkin.GLOW, GLOW);

  // ---------- 부속품 (05_models_gparts.js 세트로 등록) ----------
  const HP = Math.PI / 2, R0 = 0.034;   // 박격포 관 설계 반지름 (실제 관 반지름에 맞춰 크기를 바꿈)
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d), CY = (rt, rb, h, s = 8) => new THREE.CylinderGeometry(rt, rb, h, s), CO = (r, h, s = 5) => new THREE.ConeGeometry(r, h, s);
  const OC = (r) => new THREE.OctahedronGeometry(r, 0), IC = (r, d = 0) => new THREE.IcosahedronGeometry(r, d), TO = (R, r, rs = 6, ts = 18, arc = TAU) => new THREE.TorusGeometry(R, r, rs, ts, arc);
  const _m4 = new THREE.Matrix4(), _e = new THREE.Euler(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();
  // a → b 로 뻗은 조각: 원기둥·원뿔(+y 가 b 쪽) · 폭 방향 wv (납작한 날은 그 방향으로 넓고 수직으로 얇음)
  function orient(a, b, wv) {
    _y.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = _y.length(); _y.divideScalar(L);
    _z.set(...(wv || [0, 0, 1])); _z.addScaledVector(_y, -_z.dot(_y)); if (_z.lengthSq() < 1e-6) _z.set(1, 0, 0).addScaledVector(_y, -_y.x); _z.normalize(); _x.crossVectors(_y, _z);
    _m4.makeBasis(_x, _y, _z); _e.setFromRotationMatrix(_m4, 'XYZ'); return L;
  }
  const rod = (B, kd, a, b, r0, r1, sides = 6) => { const L = orient(a, b); B.add(CY(r1, r0, L, sides), kd, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, _e.x, _e.y, _e.z); };
  const blade = (B, kd, a, b, wid, thk, wv) => { const L = orient(a, b, wv); B.add(CO(1, 1, 4), kd, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, _e.x, _e.y, _e.z, thk / 2, L, wid / 2); };
  // 마름모 잎 (가운데가 가장 넓고 양끝이 뾰족)
  const leaf = (B, kd, a, b, wid, thk, wv) => { const L = orient(a, b, wv); B.add(OC(1), kd, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, _e.x, _e.y, _e.z, thk / 2, L / 2, wid / 2); };
  // 깃·날개 한 장: 금속 잎 + 가운데 빛나는 깃대 (kd 7)
  const feather = (B, kd, a, b, wid, thk, wv) => { leaf(B, kd, a, b, wid, thk, wv); const m = [a[0] + (b[0] - a[0]) * 0.06, a[1] + (b[1] - a[1]) * 0.06, a[2] + (b[2] - a[2]) * 0.06], e = [a[0] + (b[0] - a[0]) * 0.9, a[1] + (b[1] - a[1]) * 0.9, a[2] + (b[2] - a[2]) * 0.9]; leaf(B, 7, m, e, wid * 0.16, thk * 1.4, wv); };
  // 원호를 따라 폭이 변하는 판(초승달) — xz 평면, 가운데 (cx, cz) 반지름 R 각 t0 → t1, 폭 hw(u) · 안쪽 테두리 kd 7 · s = 좌우
  function crescent(B, s, cx, cz, R, t0, t1, n, hw, thk) {
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, t = t0 + (t1 - t0) * u, h = hw(u), L = Math.abs(t1 - t0) / n * R * 1.25, rc = R - h / 2, ri = R - h;
      B.add(BX(h, thk, L), 0, s * (cx + rc * Math.cos(t)), 0, cz + rc * Math.sin(t), 0, s * -t, 0);
      B.add(BX(0.0034, thk * 1.35, L), 7, s * (cx + ri * Math.cos(t)), 0, cz + ri * Math.sin(t), 0, s * -t, 0);
    }
  }
  //  tb: 포구에서 관을 따라 뒤로 (m) · top: 관 둘레를 돌려 붙일 각 (0 = 그대로) · spin: 대기 중 관 축으로 도는 빠르기 (06_combat_lob_hv.js 가 돌림)
  const SETS = {
    // 천둥 포격: 포구의 피뢰침 왕관(세 갈래 · 끝의 번개 구슬) · 관을 감은 테슬라 코일 · 양옆으로 뻗은 번개 날개 · 관 뒷면 축전지 두 줄
    hvstorm: [
      { at: 'ring', mz: 0, tb: 0, build(B) {
        B.add(TO(R0 + 0.006, 0.0062, 6, 22), 3, 0, 0, -0.016); B.add(TO(R0 + 0.0072, 0.0024, 4, 26), 7, 0, 0, -0.004);
        for (let i = 0; i < 3; i++) {
          const a = HP + i * TAU / 3, c = Math.cos(a), s = Math.sin(a), r0 = R0 + 0.009, base = [c * r0, s * r0, -0.034], tip = [c * (r0 + 0.036), s * (r0 + 0.036), 0.085];
          rod(B, 3, base, tip, 0.0046, 0.0022); B.add(OC(0.0078), 7, tip[0], tip[1], tip[2] + 0.004, 0, 0, a, 1, 1, 1.7);
          for (const k of [0.35, 0.62]) B.add(TO(0.0062 - k * 0.002, 0.0016, 4, 10), 7, base[0] + (tip[0] - base[0]) * k, base[1] + (tip[1] - base[1]) * k, base[2] + (tip[2] - base[2]) * k, -0.33 * s, 0.33 * c, 0);
          B.add(BX(0.013, 0.011, 0.024), 0, c * (R0 + 0.005), s * (R0 + 0.005), -0.03, 0, 0, a - HP);
        }
      } },
      { at: 'ring', mz: 0, tb: 0.12, build(B) {
        for (const z of [-0.052, 0.052]) B.add(TO(R0 + 0.0045, 0.0056, 6, 22), 3, 0, 0, z);
        for (let i = 0; i < 6; i++) B.add(TO(R0 + 0.0036, 0.002, 4, 24), 7, 0, 0, -0.036 + i * 0.0144);
        for (let i = 0; i < 4; i++) { const a = HP / 2 + i * HP; B.add(BX(0.0046, 0.0046, 0.108), 3, Math.cos(a) * (R0 + 0.009), Math.sin(a) * (R0 + 0.009), 0, 0, 0, a); }
      } },
      { at: 'ring', mz: 0, tb: 0.215, build(B) {
        for (const s of [1, -1]) {   // 번개 날개: 바깥·뒤로 꺾이는 두 마디 (가운데 빛 줄)
          const p0 = [s * (R0 + 0.002), 0, 0.04], p1 = [s * (R0 + 0.068), 0, -0.002], p2 = [s * (R0 + 0.05), 0, 0.012], p3 = [s * (R0 + 0.135), 0, -0.07];
          feather(B, 0, p0, p1, 0.036, 0.007, [0, 0, 1]); feather(B, 0, p2, p3, 0.03, 0.007, [0, 0, 1]);
          B.add(BX(0.024, 0.014, 0.036), 3, s * (R0 + 0.007), 0, 0.03);
        }
      } },
      { at: 'ring', mz: 0, tb: 0.47, build(B) {
        for (const s of [1, -1]) {   // 관 뒷면(+y) 축전지: 쇠 통 마디 사이로 빛나는 심
          const x = s * 0.016, y = R0 + 0.012;
          B.add(CY(0.0098, 0.0098, 0.1, 10), 7, x, y, 0, HP, 0, 0);
          for (const z of [-0.04, -0.0135, 0.0135, 0.04]) B.add(CY(0.0118, 0.0118, 0.018, 10), 3, x, y, z, HP, 0, 0);
          B.add(CY(0.006, 0.0118, 0.012, 10), 3, x, y, 0.056, HP, 0, 0); B.add(OC(0.0052), 7, x, y, 0.066);
          B.add(BX(0.012, 0.01, 0.06), 0, x * 0.7, R0 + 0.002, 0);
        }
      } },
    ],
    // 유성 낙하: 포구의 다섯 꼭짓점 별 왕관(빛나는 날 · 별 보석) · 기울어 도는 공전 고리와 작은 별 셋 · 양옆 초승달 날개 · 관 뒷면 혜성 꼬리 깃
    hvstar: [
      { at: 'ring', mz: 0, tb: 0, build(B) {
        B.add(TO(R0 + 0.005, 0.0056, 6, 24), 3, 0, 0, -0.012);
        for (let i = 0; i < 5; i++) {
          const a = HP + i * TAU / 5, c = Math.cos(a), s = Math.sin(a), a2 = a + TAU / 10;
          blade(B, 3, [c * (R0 + 0.003), s * (R0 + 0.003), -0.02], [c * (R0 + 0.052), s * (R0 + 0.052), 0.038], 0.018, 0.005, [-s, c, 0]);
          blade(B, 7, [c * (R0 + 0.006), s * (R0 + 0.006), -0.016], [c * (R0 + 0.042), s * (R0 + 0.042), 0.029], 0.0045, 0.0066, [-s, c, 0]);
          B.add(OC(0.006), 7, Math.cos(a2) * (R0 + 0.008), Math.sin(a2) * (R0 + 0.008), -0.006, 0, 0, a2);
        }
      } },
      { at: 'ring', mz: 0, tb: 0.15, spin: 0.9, build(B) {
        const tl = 0.42, ct = Math.cos(tl), st = Math.sin(tl);
        B.add(TO(0.078, 0.0024, 4, 48), 7, 0, 0, 0, tl, 0, 0); B.add(TO(0.086, 0.0011, 4, 48), 7, 0, 0, 0, tl, 0, 0);
        for (const [t, r, kd] of [[0.4, 0.0095, 7], [2.5, 0.007, 3], [4.3, 0.006, 7]]) B.add(IC(r, 1), kd, Math.cos(t) * 0.078, Math.sin(t) * 0.078 * ct, Math.sin(t) * 0.078 * st);
        for (const s of [1, -1]) B.add(BX(0.046, 0.004, 0.006), 3, s * (R0 + 0.022), 0, 0);   // 고리 받침
      } },
      { at: 'ring', mz: 0, tb: 0.225, build(B) {
        for (const s of [1, -1]) {
          crescent(B, s, R0 + 0.012, 0, 0.056, -1.3, 1.3, 15, (u) => 0.004 + 0.024 * Math.sin(u * Math.PI), 0.006);
          B.add(BX(0.05, 0.006, 0.012), 3, s * (R0 + 0.022), 0, 0); B.add(OC(0.0085), 7, s * (R0 + 0.05), 0, 0, 0, 0, 0, 1, 1, 1.2);
        }
      } },
      { at: 'ring', mz: 0, tb: 0.5, build(B) {
        for (let i = 0; i < 3; i++) {   // 혜성 꼬리 깃: 관 뒷면에서 뒤로 길게
          const a = HP + (i - 1) * 0.55, c = Math.cos(a), s = Math.sin(a), L = i === 1 ? 0.12 : 0.09;
          feather(B, 3, [c * (R0 + 0.002), s * (R0 + 0.002), 0.03], [c * (R0 + 0.03), s * (R0 + 0.03), 0.03 - L], 0.02, 0.005, [-s, c, 0]);
        }
        B.add(TO(R0 + 0.004, 0.004, 6, 22), 3, 0, 0, 0.034); B.add(OC(0.007), 7, 0, R0 + 0.01, 0.034);
      } },
    ],
    // 불사조(플레어건): 총구의 금빛 볏(뒤로 솟는 깃 셋)과 불씨 눈 · 몸통 양옆으로 펼친 금빛 날개(깃 넷) · 뒤쪽 위로 솟는 꼬리 깃
    hvphoenix: [
      { at: 'ring', mz: -0.014, build(B, r) {
        B.add(TO(r + 0.004, 0.0036, 6, 20), 3, 0, 0, 0.006);
        for (let i = 0; i < 3; i++) feather(B, 3, [0, r + 0.002, -0.004 - i * 0.012], [0, r + 0.026 + i * 0.008, -0.04 - i * 0.022], 0.012 - i * 0.002, 0.003, [0, 0, 1]);
        for (const s of [1, -1]) B.add(OC(0.0042), 7, s * (r + 0.002), 0.004, -0.006, 0, 0, 0, 0.6, 1, 1.4);
      } },
      { at: 'ring', z: 0.48, build(B, r) {
        const X = Math.min(0.022, r) + 0.004;
        for (const s of [1, -1]) for (let i = 0; i < 5; i++) {   // 다섯 장 부채꼴: 앞 깃은 옆으로 길게, 뒤 깃일수록 뒤로 눕고 짧게
          const e = 0.42 - i * 0.13, L = 0.105 - i * 0.012, sw = 0.25 + i * 0.28, a = [s * X, 0.004 - i * 0.002, 0.02 - i * 0.011];
          const b = [a[0] + s * Math.cos(e) * Math.cos(sw) * L, a[1] + Math.sin(e) * L, a[2] - Math.sin(sw) * L];
          feather(B, 3, a, b, 0.036 - i * 0.004, 0.0036, [a[2] - b[2], 0, b[0] - a[0]]);   // 날 폭은 수평으로 (위에서 넓게 보임)
        }
      } },
      { at: 'ring', z: 0.1, build(B, r) {
        const y0 = Math.min(r, 0.02) * 0.75;
        for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.006, L = i === 1 ? 0.085 : 0.065, d = [(i - 1) * 0.22, 0.78, -0.62]; feather(B, 3, [x, y0, 0.005], [x + d[0] * L, y0 + d[1] * L, 0.005 + d[2] * L], 0.013, 0.003, [0, 0.62, 0.78]); B.add(OC(0.0036), 7, x + d[0] * L * 1.04, y0 + d[1] * L * 1.04, 0.005 + d[2] * L * 1.04); }
      } },
    ],
  };
  Object.assign(GunParts.SETS, SETS);

  // ---------- 박격포 관 좌표 (meta.tipPos · 관 각도) ----------
  const _r = new THREE.Raycaster(), _o = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Quaternion();
  const TUBE = {};
  function bodyMeshes(g) { const out = []; if (g.children[0]) g.children[0].traverse((o) => { if (o.isMesh) out.push(o); }); return out; }
  // 총 공간의 from → to 로 쏜 광선이 몸체에 처음 닿는 점 (총 공간) — 총이 장면 안에 있어도(월드 변환·배율) 맞게
  const _w0 = new THREE.Vector3(), _w1 = new THREE.Vector3();
  function castLocal(g, ms, from, to) {
    g.updateMatrixWorld(true); g.localToWorld(_w0.copy(from)); g.localToWorld(_w1.copy(to));
    const L = _w0.distanceTo(_w1); _r.set(_w0, _w1.sub(_w0).normalize()); _r.far = L; const h = _r.intersectObjects(ms, false)[0];
    return h ? g.worldToLocal(h.point.clone()) : null;
  }
  // 관 축 위의 점(포구에서 tb 뒤)에서 잰 관 겉면까지 거리 (옆·위·아래 네 방향 중 가장 먼 것)
  function radiusAt(g, T, tb, ms) {
    const c = T.at(tb, new THREE.Vector3()); let best = 0;
    for (const v of [new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0), T.up.clone(), T.up.clone().negate()]) {
      const h = castLocal(g, ms, _o.copy(c).addScaledVector(v, 0.3), c); if (h) best = Math.max(best, h.sub(c).length());
    }
    return best;
  }
  function tube(g) {
    const id = g.userData.id; if (TUBE[id]) return TUBE[id];
    const m = Models.GUNS[id].meta, el = m.elev || 0.8, tip = new THREE.Vector3(...m.tipPos), ax = new THREE.Vector3(0, Math.sin(el), Math.cos(el)), up = new THREE.Vector3(0, Math.cos(el), -Math.sin(el));
    const T = { el, tip, ax, up, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-el, 0, 0)), at: (tb, out) => out.copy(tip).addScaledVector(ax, -tb), r: R0 };
    g.updateMatrixWorld(true); const ms = bodyMeshes(g), rr = radiusAt(g, T, 0.06, ms);
    if (rr > 0.012 && rr < 0.09) T.r = rr;
    return (TUBE[id] = T);
  }
  // 박격포에 붙은 부속품을 관 자리로 옮김 (GunSkin.apply 뒤)
  function fitParts(g, I, set, T) {
    const list = GunParts.SETS[set], k = clamp(T.r / R0, 0.8, 1.5);
    I.parts.forEach((p, i) => {
      const P = list[i]; if (!P || P.tb === undefined) return;
      T.at(P.tb, p.outer.position); p.outer.quaternion.copy(T.q); p.outer.scale.setScalar(k);
      p.zn = clamp((p.outer.position.z - I.z0) / Math.max(0.01, I.zt - I.z0), 0, 1); p.sight = false; p.hvSpin = P.spin || 0;
    });
  }
  // 관을 따라 기울인 글자 (양옆) — deco 의 tb 항목
  const PLANE = new THREE.PlaneGeometry(1, 1);
  function tubeDeco(g, I, d, T) {
    const ms = bodyMeshes(g), out = I.deco || (I.deco = []);
    for (const e of d.deco) {
      if (e.tb === undefined) continue;
      const c = T.at(e.tb, new THREE.Vector3()), sE = Math.sin(T.el), cE = Math.cos(T.el);
      for (const side of e.side === 'LR' ? ['L', 'R'] : [e.side || 'L']) {
        const s = side === 'L' ? 1 : -1;
        const h = castLocal(g, ms, _o.set(s * 0.4, c.y, c.z), c), x = h ? h.x : s * T.r;
        const mat = new THREE.MeshBasicMaterial({ map: GunDeco.textTex(e.text, e.style || 'neon', e.col), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: e.style === 'neon' ? false : true });
        const mesh = new THREE.Mesh(PLANE, mat);
        _x.set(0, -s * sE, -s * cE); _y.set(0, cE, -sE); _z.set(s, 0, 0); _m4.makeBasis(_x, _y, _z); mesh.quaternion.setFromRotationMatrix(_m4);
        mesh.position.set(x + s * 0.0008, c.y + (e.dy || 0) * cE, c.z - (e.dy || 0) * sE); mesh.scale.set(e.w, e.h || e.w * 96 / 512, 1);
        mesh.renderOrder = 3; mesh.name = 'gdeco'; mesh.userData.noSkin = true; g.add(mesh);
        out.push({ mesh, kind: 'text', zg: c.z });
      }
    }
  }
  // GunDeco 는 관 글자(tb)를 건너뛰게 — 원래 각인(z·dy)만 넘김
  const _att = GunDeco.attach;
  GunDeco.attach = function (g, d, z0, z1) { return d && d.hv && d.deco && d.deco.some((e) => e.tb !== undefined) ? _att.call(this, g, Object.assign({}, d, { deco: d.deco.filter((e) => e.tb === undefined) }), z0, z1) : _att.apply(this, arguments); };
  const LIVE = new Set();   // 들고 있는 hv 울트라레어 총 (06_combat_lob_hv.js 가 대기 효과·고리 회전)
  const _apply = GunSkin.apply;
  GunSkin.apply = function (g, id) {
    const out = _apply.apply(this, arguments), d = GSKINS[id], I = g && g.userData.skin;
    if (!d || !d.hv || !I || I.id !== id) return out;
    const m = g.userData.meta;
    if (m && m.tipPos && g.userData.id === 'mortar') {
      const T = tube(g);
      if (I.parts) fitParts(g, I, d.parts, T);
      if (d.deco && d.deco.some((e) => e.tb !== undefined)) tubeDeco(g, I, d, T);
    }
    if (d.fx) LIVE.add(I);
    return out;
  };
  // 쏜 자리·방향: 박격포는 포구(tipPos)에서 관 방향, 그 밖은 총구(boreY · muzzleZ)에서 앞으로 — 월드 좌표로
  function muzzle(g, outP, outD) {
    const m = g.userData.meta;
    if (g.userData.id === 'mortar' && m.tipPos) { const T = tube(g); outP.copy(T.tip).addScaledVector(T.ax, 0.02); outD.copy(T.tip).addScaledVector(T.ax, 1); }
    else { outP.set(0, m.boreY, m.muzzleZ + 0.015); outD.set(0, m.boreY, m.muzzleZ + 1); }
    g.localToWorld(outP); g.localToWorld(outD); outD.sub(outP).normalize();
    return outP;
  }
  return { PAT2, GLOW, SETS, LIVE, tube, muzzle };
})();

// ---------- 스킨 목록 (box 'hv' · 레어도 1 희귀 · 3 초희귀 · 4 슈퍼레어 · 5 울트라레어 → 10_eco.js 가 중화기 상자에 자동으로 넣음) ----------
//  박격포 몸체는 무광 금속(anod·gunmetal)·플라스틱이라 body 가 거의 전부 · 강철(steel)은 광택 금속 부품 · head = 날아가는 포탄 껍데기(shell, kd 8)
//  플레어건: 몸체(polymer) · 강철(metal) · 신호탄은 종이(색 그대로)와 금속 띠(steel)
Object.assign(GSKINS, {
  // ----- 박격포 -----
  hv_mortar_sand: { gun: 'mortar', box: 'hv', rar: 1, hv: 1, name: '사막 포병', body: { c: 0x8a7250, mr: [0.1, 0.78] }, steel: { c: 0x3b352b, mr: [0.8, 0.42] }, head: { c: 0x7d6a48, mr: [0.15, 0.66] },
    desc: '모래빛 사막 도장 · 포탄도 같은 모래색' },
  hv_mortar_navy: { gun: 'mortar', box: 'hv', rar: 1, hv: 1, name: '함대 회색', body: { c: 0x5c6872, mr: [0.35, 0.48] }, steel: { c: 0x252a30, mr: [0.85, 0.3] }, head: { c: 0x4b5761, mr: [0.3, 0.5] },
    desc: '군함 갑판 같은 짙은 청회색 도장' },
  hv_mortar_splinter: { gun: 'mortar', box: 'hv', rar: 3, hv: 1, name: '스플린터', pat: 'hvsplinter', pal: ['#7b7c58', '#4a5034', '#2c2f21', '#aea676', '#22241a'], sc: 3.2, body: { p: 1, mr: [0.1, 0.78] }, head: { c: 0x5b6143, mr: [0.15, 0.6] },
    desc: '한쪽으로 기운 날카로운 조각과 빗줄기 무늬의 위장 도장' },
  hv_mortar_hazard: { gun: 'mortar', box: 'hv', rar: 3, hv: 1, name: '위험 구역', pat: 'hvhazard', pal: ['#e2b01c', '#16161a', '#8e8a80', '#e2b01c'], sc: 3.6, body: { p: 1, mr: [0.28, 0.52] }, head: { c: 0xe2b01c, mr: [0.25, 0.5] },
    desc: '노랑·검정 경고 줄무늬 · 벗겨지고 긁힌 자국 · 경고 삼각형 스텐실 띠' },
  hv_mortar_cobalt: { gun: 'mortar', box: 'hv', rar: 4, hv: 1, name: '코발트 탄도', env: 1.0, body: { c: 0x1c3b78, mr: [0.85, 0.26] }, steel: { c: 0xc9d3df, mr: [1, 0.16] }, head: { c: 0x22488f, mr: [0.85, 0.25] },
    glow: { pat: 'hvscale', c: 0x4ad8ff, k: 1.7, anim: 0 }, sc: 3.4, lite: { kind: 'spark', c: 0x4ad8ff, c2: 0xd8f6ff, lite: 1 },
    desc: '코발트빛 금속 포신에 하늘색 사거리 눈금이 빛남 · 쏘면 하늘색 불티' },
  hv_mortar_brass: { gun: 'mortar', box: 'hv', rar: 4, hv: 1, name: '황동 예포', pat: 'engrave', pal: ['#b0822e', '#ecca74', '#6a4a14', '#3a2808'], sc: 3.6, env: 1.0, body: { p: 1, mr: [1, 0.22] }, steel: { c: 0x1d1813, mr: [0.6, 0.36] }, head: { c: 0xc89a3a, mr: [1, 0.2] },
    glow: { pat: 'hvhex', c: 0xffa53a, k: 1.5, anim: 0 }, lite: { kind: 'ember', c: 0xffa53a, c2: 0xffe0a0, lite: 1 },
    desc: '덩굴 각인을 새긴 광택 황동 포신 · 육각 이음매가 주황으로 빛남 · 쏘면 불씨' },
  // 울트라레어 — 천둥 포격: 먹구름 포신 · 번개(모드 40) · 피뢰침 왕관 · 벼락 폭발
  hv_mortar_storm: { gun: 'mortar', box: 'hv', rar: 5, hv: 1, name: '천둥 포격', pat: 'hvstorm', pal: ['#141922', '#2a3341', '#56647a', '#8fdcff'], sc: 3.0, env: 0.8,
    body: { p: 1, mr: [0.45, 0.42] }, steel: { c: 0x1a1f27, mr: [0.9, 0.3] }, head: { c: 0x222a36, mr: [0.6, 0.35] },
    glow: { pat: 'hvstorm', c: 0x7fd4ff, k: 2.7, anim: 40 }, glowMask: [1, 1, 0], fx: { kind: 'hvstorm', c: 0x7fd4ff, c2: 0xeaf8ff, tr: 0x9fe0ff, pal: [0x7fd4ff, 0xbfeaff, 0xffffff, 0x4a9bff] },
    parts: 'hvstorm', en: 0x8fdcff, enK: 2.6, enAnim: 6,
    deco: [{ kind: 'text', tb: 0.47, side: 'LR', text: 'THUNDERHEAD', style: 'neon', col: '#8fdcff', w: 0.13 }],
    desc: '먹구름 포신 속 번개가 일렁이다 번쩍이고 전류가 포구로 솟음 · 꺼내면 피뢰침 왕관·테슬라 코일·번개 날개·축전지가 돋음 · 쏘면 포구에서 전기가 튐 · 포탄이 전기를 두르고 날아감 · 떨어지면 하늘에서 벼락이 내리꽂히며 폭발하고 땅을 따라 전기가 기어감 · 처치하면 먹구름 낙뢰' },
  // 울트라레어 — 유성 낙하: 밤하늘 포신 · 혜성 빛(모드 41) · 별 왕관·공전 고리 · 운석 충돌
  hv_mortar_star: { gun: 'mortar', box: 'hv', rar: 5, hv: 1, name: '유성 낙하', pat: 'hvstar', pal: ['#090a1f', '#5a2a9a', '#1f8a9a', '#f4f0ff'], sc: 2.8, env: 0.9,
    body: { p: 1, mr: [0.55, 0.32] }, steel: { c: 0xd8d0f0, mr: [1, 0.14] },
    glow: { pat: 'hvstar', c: 0xc8a8ff, k: 2.5, anim: 41 }, glowMask: [1, 1, 0], fx: { kind: 'hvstar', c: 0xb48cff, c2: 0xf2ecff, tr: 0xc8b0ff, pal: [0xb48cff, 0x7fe8ff, 0xffffff, 0xffd0f0] },
    parts: 'hvstar', en: 0xc8a8ff, enK: 2.4, enAnim: 7,
    deco: [{ kind: 'text', tb: 0.47, side: 'LR', text: 'STARFALL', style: 'neon', col: '#d2b8ff', w: 0.11 }],
    desc: '별과 성운이 박힌 밤하늘 포신에 혜성 빛이 포구로 흐름 · 꺼내면 별 왕관·도는 공전 고리·초승달 날개·혜성 꼬리 깃이 돋음 · 쏘면 별빛이 터짐 · 포탄이 별가루 꼬리를 끄는 유성이 되어 떨어지고 · 땅에 닿으면 별 섬광과 함께 빛나는 운석 구덩이·별 조각이 흩어지고 별가루가 피어오름 · 처치하면 별자리' },
  // ----- 플레어건 -----
  hv_flare_yellow: { gun: 'flare', box: 'hv', rar: 1, hv: 1, name: '구명 노랑', body: { c: 0xf0c018, mr: [0.06, 0.5] }, steel: { c: 0x25272b, mr: [0.8, 0.34] },
    desc: '구명조끼 같은 선명한 노랑 몸체' },
  hv_flare_fireworks: { gun: 'flare', box: 'hv', rar: 3, hv: 1, name: '축포', pat: 'hvfirework', pal: ['#0d1230', '#ff4a5a', '#ffc94a', '#4ae0ff', '#ff7ad8'], sc: 5, body: { p: 1, mr: [0.15, 0.48] }, steel: { c: 0x1c1c20, mr: [0.85, 0.32] },
    desc: '짙은 밤하늘 몸체에 색색 불꽃놀이가 터진 무늬' },
  hv_flare_chrome: { gun: 'flare', box: 'hv', rar: 4, hv: 1, name: '크롬 신호', env: 1.15, body: { c: 0xc8ced8, mr: [1, 0.1] }, steel: { c: 0x18181c, mr: [0.9, 0.3] },
    glow: { pat: 'hvhex', c: 0xff3048, k: 1.7, anim: 0 }, sc: 7, lite: { kind: 'spark', c: 0xff3048, c2: 0xffc8d0, lite: 1 }, flame: 0xff2a5a,
    desc: '거울 같은 크롬 몸체에 진홍 육각 이음매가 빛남 · 쏘면 진홍 불티 · 신호탄 불꽃이 진홍빛' },
  // 울트라레어 — 불사조: 붉은 깃털 · 일렁이는 불꽃(모드 42) · 금빛 날개 · 하늘에 거대한 불사조
  hv_flare_phoenix: { gun: 'flare', box: 'hv', rar: 5, hv: 1, name: '불사조', pat: 'hvphoenix', pal: ['#3a0507', '#b0141c', '#f2bc4c', '#ff6a1a', '#140203'], sc: 7, env: 0.9,
    body: { p: 1, mr: [0.45, 0.36] }, steel: { c: 0xe2b04a, mr: [1, 0.2] },
    glow: { pat: 'hvphoenix', c: 0xff7a22, k: 2.4, anim: 42 }, glowMask: [1, 1, 0], fx: { kind: 'hvphoenix', c: 0xff6a1a, c2: 0xffd27a, tr: 0xff8a3a, pal: [0xff6a1a, 0xffd27a, 0xff3a1a, 0xfff0c0] },
    parts: 'hvphoenix', en: 0xff8a2a, enK: 2.6, enAnim: 2,
    deco: [{ kind: 'text', side: 'LR', z: 0.62, dy: -0.004, text: 'PHOENIX', style: 'engrave', col: '#f2bc4c', w: 0.075 }],
    desc: '겹겹이 내려앉은 붉은 깃털에 불꽃이 일렁이며 금빛으로 달아오름 · 꺼내면 금빛 볏·날개·꼬리 깃이 돋음 · 쏘면 불꽃 깃털이 퍼짐 · 신호탄이 불새가 되어 날개를 치며 솟아오르고 · 꼭대기에서 하늘을 덮는 거대한 불사조가 날개를 펴고 천천히 내려오며 불꽃 깃털을 흩뿌림' },
});
