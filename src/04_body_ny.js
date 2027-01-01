// ============================================================
// 04_body_ny.js — v46 새해 모음 「첫 해」 옷감 · 입체 장식 · 모자 · 바지 (2027 붉은 양의 해 · 첫 해돋이 · 한국 전통 무늬)
//  · 옷감(몸 아틀라스 아래 세 줄 · 04_body.js CELL): EXCLUSIVE 세 벌의 몸판 · 자락 · 소매 — 첫 해(새벽 남색 → 금빛 · 떠오르는 해 · 산 · 파도) ·
//    붉은 양(붉은 옻칠 찰갑 · 금 두정) · 제야(밤하늘 · 기와지붕 · 불꽃) / 색동 · 누비 · 양털 · 단청 · 나전 · 청동 · 방패연 · 비단 · 금박
//  · 칸에서 차례로 피는 불꽃 · 떠오르는 빛 · 나전 무지갯빛은 재질의 덧칠(04_body.js atlasFx)
//  · 입체 장식(DECO): 자락(다리를 따라 갈라지는 네 폭) · 깃과 동정 · 넓은 끝동 · 흉배 · 허리띠 · 노리개 · 매듭 · 방울 · 양털 숄 · 어깨 갑옷 · 운견 …
//  · 모자(HATS): 갓 · 전립 · 해돋이 금관 · 양뿔 투구 · 말린 뿔 머리띠 / 바지(BOTTOMS): 한복 바지(행전) / 신발 장식(BDECO)
// ============================================================
const BodyNy = (() => {
  const K = Body.kit, { EXT, DECO, BDECO, HATS, BOTTOMS, LEN, GB, tube, ellipsoid, rbox, rod, sheet, grid, soft, torsoBand, armBand, facing, lift, onLine, lampC, col, TP, torsoW, chainW, one, pants, belt, headShell, shellAt, brim, fluffy, cellUV, bindPose, BI, SIDES, sleeveW, PAD } = K;
  const V3 = THREE.Vector3, WHITE = [1, 1, 1], GOLD = 0xf2c14e, HW = [[BI.head, 1]];
  // ────────────────────────────── 옷감 칸 ──────────────────────────────
  const rg = (x, cx, cy, r, c0, c1) => { const q = x.createRadialGradient(cx, cy, 0, cx, cy, r); q.addColorStop(0, c0); q.addColorStop(1, c1); return q; };
  const lin = (x, H, st) => { const q = x.createLinearGradient(0, 0, 0, H); for (const [t, c] of st) q.addColorStop(t, c); return q; };
  const dust = (x, W, H, n, r, cs, s0 = 1, s1 = 1) => { for (let i = 0; i < n; i++) { x.fillStyle = cs[(r() * cs.length) | 0]; const s = s0 + r() * (s1 - s0); x.fillRect(r() * W, r() * H, s, s); } };
  // 비단 결: 가로 씨실 + 은은한 사선 윤기
  const silk = (x, W, H, r, a = 1) => {
    for (let y = 0; y < H; y += 2) { x.fillStyle = `rgba(0,0,0,${0.05 * a})`; x.fillRect(0, y, W, 1); }
    for (let k = 0; k < 12; k++) { const cx = r() * W, w = 20 + r() * 50, q = x.createLinearGradient(cx, 0, cx + w, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.5, `rgba(255,255,255,${0.05 * a})`); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.save(); x.transform(1, 0, -0.25, 1, 0, 0); x.fillRect(cx, 0, w, H); x.restore(); }
  };
  // 구름무늬 (세 송이 머리 + 물결 꼬리) — 선
  const cloud = (x, cx, cy, s, fl = 1) => {
    x.save(); x.translate(cx, cy); x.scale(s * fl, s); x.beginPath();
    x.arc(-9, 0, 6, 0.4, Math.PI * 1.75); x.moveTo(-5, -6); x.arc(0, -6, 7, Math.PI * 0.85, Math.PI * 2.1); x.moveTo(7, -3); x.arc(9, 0, 5.5, -Math.PI * 0.7, Math.PI * 0.7);
    x.moveTo(-9, 6); x.quadraticCurveTo(0, 2, 10, 5.5); x.quadraticCurveTo(20, 9, 30, 4); x.moveTo(-4, 9); x.quadraticCurveTo(8, 7, 20, 12); x.moveTo(-9, 0); x.arc(-9, 0, 2.4, 0, TAU); x.moveTo(2.5, -6); x.arc(0, -6, 2.5, 0, TAU); x.stroke(); x.restore();
  };
  // 파도 비늘(해파문): 겹친 반원 세 겹
  const scales = (x, W, y0, y1, w, h, c) => {
    let row = 0;
    for (let y = y0; y < y1 + h; y += h * 0.5, row++) for (let i = -1; i <= W / w + 1; i++) {
      const cx = i * w + (row % 2 ? w / 2 : 0);
      for (let k = 0; k < 4; k++) { const f = 1 - k * 0.25; x.beginPath(); x.ellipse(cx, y + h, w * 0.5 * f, h * f, 0, Math.PI, TAU); x.fillStyle = c[k % c.length]; x.fill(); if (k === 0 || k === 2) { x.strokeStyle = c[c.length - 1]; x.lineWidth = 0.9; x.stroke(); } }
    }
  };
  // 산봉우리 줄 (일월오봉처럼 둥근 봉우리 · 금 테)
  const peaks = (x, W, base, P, fill, line, lw = 1.4, H = 999) => {
    for (const [cx, w, h] of P) for (const o of [-W, 0, W]) {
      const X = cx * W + o; if (X + w < 0 || X - w > W) continue;
      x.beginPath(); x.moveTo(X - w, H); x.lineTo(X - w, base); x.bezierCurveTo(X - w * 0.7, base - h * 0.25, X - w * 0.42, base - h, X, base - h); x.bezierCurveTo(X + w * 0.42, base - h, X + w * 0.7, base - h * 0.25, X + w, base); x.lineTo(X + w, H); x.closePath();
      x.fillStyle = fill; x.fill(); x.strokeStyle = line; x.lineWidth = lw; x.stroke();
      x.lineWidth = lw * 0.55; for (let k = 1; k < 4; k++) { const f = 1 - k * 0.2; x.globalAlpha = 0.5; x.beginPath(); x.moveTo(X - w * f * 0.8, base + 2); x.bezierCurveTo(X - w * 0.6 * f, base - h * 0.25 * f, X - w * 0.38 * f, base - h * f + 2, X, base - h * f + 2); x.stroke(); x.globalAlpha = 1; }
    }
  };
  // 학 (날개 깃 · 긴 목 · 다리)
  const crane = (x, cx, cy, s, fl, c, c2) => {
    x.save(); x.translate(cx, cy); x.scale(s * fl, s * 0.66); x.lineCap = 'round';
    for (const sd of [-1, 1]) for (let k = 0; k < 8; k++) { const a = (sd < 0 ? -2.25 : -0.95) + (k - 3.5) * 0.13 * (sd < 0 ? 1 : 1), L = 25 - Math.abs(k - 3) * 2.2; x.strokeStyle = k > 5 || k < 1 ? c2 : c; x.lineWidth = 2.5; x.beginPath(); x.moveTo(sd * 2, -1); x.quadraticCurveTo(sd * 8 + Math.cos(a) * 8, -9 + Math.sin(a) * 4, sd * 5 + Math.cos(a) * L, Math.sin(a) * L); x.stroke(); }
    x.fillStyle = c; x.beginPath(); x.ellipse(0, 0, 8, 4, 0.3, 0, TAU); x.fill();
    x.strokeStyle = c; x.lineWidth = 2.2; x.beginPath(); x.moveTo(6, 1); x.quadraticCurveTo(14, 2, 18, -6); x.stroke(); x.strokeStyle = c2; x.lineWidth = 1.4; x.beginPath(); x.moveTo(-7, 1); x.lineTo(-20, 7); x.moveTo(-7, 2); x.lineTo(-19, 10); x.moveTo(18, -6); x.lineTo(24, -7); x.stroke();
    x.fillStyle = '#d8302a'; x.beginPath(); x.arc(18, -7, 1.8, 0, TAU); x.fill(); x.restore();
  };
  // 해: 원반 + 긴 · 짧은 빛살 (ax · ay: 가로 · 세로 배율 — 몸판 칸은 세로가 눌려 있음)
  const sun = (x, cx, cy, R, ax, ay, glow) => {
    x.save(); x.translate(cx, cy); x.scale(ax, ay);
    if (!glow) { x.fillStyle = rg(x, 0, 0, R * 2.6, 'rgba(255,190,90,0.55)', 'rgba(255,150,70,0)'); x.fillRect(-R * 2.6, -R * 2.6, R * 5.2, R * 5.2); }
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, L = R * (k % 2 ? 1.62 : 2.15), w = k % 2 ? 0.05 : 0.07; x.fillStyle = glow ? '#c98a34' : k % 2 ? '#ffd98a' : '#f5b23e'; x.beginPath(); x.moveTo(Math.cos(a - w) * R * 1.12, Math.sin(a - w) * R * 1.12); x.lineTo(Math.cos(a) * L, Math.sin(a) * L); x.lineTo(Math.cos(a + w) * R * 1.12, Math.sin(a + w) * R * 1.12); x.fill(); }
    x.fillStyle = glow ? rg(x, 0, 0, R, '#e0603a', '#8a2a14') : rg(x, 0, -R * 0.2, R * 1.1, '#ff6a3a', '#d6201c'); x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fill();
    x.strokeStyle = glow ? '#a87428' : '#ffe2a0'; x.lineWidth = R * 0.09; x.beginPath(); x.arc(0, 0, R * 1.02, 0, TAU); x.stroke(); x.lineWidth = R * 0.05; x.beginPath(); x.arc(0, 0, R * 0.8, 0, TAU); x.stroke();
    x.restore();
  };
  // 불꽃 한 송이: 칸(128px) 가운데에서 퍼지는 빛살 + 끝 알갱이 (재질이 칸마다 차례로 피움)
  const burst = (x, cx, cy, rx, ry, cs, r, glow, kind) => {
    const n = kind === 2 ? 11 : 20, pt = (a, f) => [cx + Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f];
    x.lineCap = 'round';
    for (let k = 0; k < n; k++) {
      const a = k / n * TAU + r() * 0.12, L = (k % 2 ? 0.72 : 0.96) * (0.94 + r() * 0.08), c = cs[k % cs.length];
      x.strokeStyle = c; x.globalAlpha = glow ? 0.85 : 0.34; x.lineWidth = glow ? 1.7 : 1.2; x.beginPath(); let p = pt(a, 0.2); x.moveTo(p[0], p[1]); p = pt(a + 0.05, L * 0.94); x.lineTo(p[0], p[1]); x.stroke();
      p = pt(a + 0.05, L); x.globalAlpha = glow ? 1 : 0.5; x.fillStyle = glow ? '#fff2d8' : c; x.beginPath(); x.arc(p[0], p[1], glow ? 2 : 1.5, 0, TAU); x.fill();
      if (kind === 1) for (const f of [0.5, 0.7]) { p = pt(a + 0.16, L * f); x.fillStyle = cs[(k + 1) % cs.length]; x.beginPath(); x.arc(p[0], p[1], 1.3, 0, TAU); x.fill(); }
    }
    x.globalAlpha = glow ? 0.9 : 0.4; x.fillStyle = cs[0]; x.beginPath(); x.ellipse(cx, cy, rx * 0.1, ry * 0.1, 0, 0, TAU); x.fill(); x.globalAlpha = 1;
  };
  const FWC = [['#ffcf5a', '#ff8a3a'], ['#ff5a5a', '#ffb0a0'], ['#6ad0ff', '#c8f0ff'], ['#ffd66a', '#ff5a9a'], ['#7affb0', '#eaffd8'], ['#c88aff', '#ffc8f0'], ['#ffe9a8', '#ff6a4a'], ['#5ab0ff', '#ffd66a']];
  const bursts = (x, W, H, glow, seed) => { const r = mulberry32(seed); let i = seed % 5; for (let y = 64; y < H; y += 128) for (let k = 64; k < W; k += 128) { burst(x, k, y, 58, 39, FWC[i % FWC.length], r, glow, i % 3); i++; } };
  const PAINT = {
    // 첫 해 몸판: 별이 남은 새벽(어깨) → 보랏빛 → 장밋빛(허리) · 등 가운데 금실 해 · 가슴과 옆에 나는 학 · 구름
    nydT(x, W, H, glow) {
      const r = mulberry32(20270101);
      if (!glow) {
        x.fillStyle = lin(x, H, [[0, '#0a1030'], [0.28, '#171b52'], [0.5, '#43296c'], [0.74, '#8c3a66'], [1, '#c25a5a']]); x.fillRect(0, 0, W, H);
        x.strokeStyle = 'rgba(255,214,150,0.13)'; x.lineWidth = 1.1; for (let i = 0; i < 26; i++) cloud(x, (i % 7) * 76 + (((i / 7) | 0) % 2) * 38, 30 + ((i / 7) | 0) * 62, 0.95, i % 2 ? 1 : -1);
        silk(x, W, H, r);
      }
      for (let i = 0; i < 46; i++) { const px = r() * W, py = Math.pow(r(), 1.6) * H * 0.5, s = 0.7 + r() * 1.1; x.fillStyle = glow ? 'rgba(255,226,170,0.4)' : 'rgba(255,236,200,0.9)'; x.beginPath(); x.arc(px, py, s, 0, TAU); x.fill(); if (i % 6 === 0) { x.fillRect(px - 4, py - 0.4, 8, 0.8); x.fillRect(px - 0.4, py - 3, 0.8, 6); } }
      for (const X of [PAD, W - PAD]) sun(x, X, 128, 27, 1.18, 0.78, glow);
      if (glow) return;
      // 해를 받치는 금 구름 띠 (등 · 가슴 아래)
      x.strokeStyle = '#ffd98a'; x.lineWidth = 1.5; for (const [X, Y, s, f] of [[40, 166, 1.25, 1], [W - 44, 172, 1.25, -1], [0, 190, 1.0, 1], [W - 4, 186, 1, -1], [196, 186, 1.05, 1], [318, 180, 1.05, -1], [256, 208, 0.9, 1]]) cloud(x, X, Y, s, f);
      crane(x, 176, 112, 1.02, 1, '#fbf4e4', '#2b2540'); crane(x, 334, 92, 0.9, -1, '#fbf4e4', '#2b2540'); crane(x, 92, 66, 0.72, -1, '#ffe9c0', '#3a2c50'); crane(x, 424, 72, 0.72, 1, '#ffe9c0', '#3a2c50');
    },
    // 첫 해 자락 (u 0 앞 → 1 뒤): 장밋빛 → 주홍 → 금빛 하늘 · 둥근 봉우리 세 겹(금 테) · 밑단 파도 비늘과 금 단
    nydS(x, W, H, glow) {
      const r = mulberry32(20270102);
      if (!glow) {
        x.fillStyle = lin(x, H, [[0, '#c0585a'], [0.3, '#e27a48'], [0.52, '#f6ab52'], [0.66, '#ffd27a'], [1, '#ffd27a']]); x.fillRect(0, 0, W, H);
        x.strokeStyle = 'rgba(255,240,200,0.35)'; x.lineWidth = 1.2; for (let i = 0; i < 14; i++) cloud(x, (i % 5) * 110 + ((i / 5) | 0) * 40, 22 + ((i / 5) | 0) * 38, 1.05, i % 2 ? 1 : -1);
        peaks(x, W, 196, [[0.02, 90, 84], [0.3, 82, 66], [0.55, 96, 92], [0.84, 88, 74]], '#6a3a6c', '#ffd98a', 1.4, H);
        peaks(x, W, 208, [[0.16, 80, 62], [0.43, 70, 52], [0.7, 84, 66], [0.98, 70, 54]], '#35306a', '#ffd98a', 1.5, H);
        peaks(x, W, 214, [[0.06, 54, 34], [0.3, 56, 36], [0.57, 54, 32], [0.84, 58, 38]], '#153a5c', '#f2c14e', 1.5, H);
        scales(x, W, 204, 236, 32, 15, ['#f6efe0', '#2f6f9a', '#123a66', '#ffd98a']);
        x.fillStyle = '#7a1c22'; x.fillRect(0, 240, W, 16); x.fillStyle = '#f2c14e'; x.fillRect(0, 238, W, 2.5); x.fillRect(0, 251, W, 5); x.strokeStyle = '#ffd98a'; x.lineWidth = 1.3; x.beginPath(); for (let k = 0; k < W; k += 12) { x.moveTo(k + 1, 249); x.lineTo(k + 1, 243); x.lineTo(k + 9, 243); x.lineTo(k + 9, 247); x.lineTo(k + 4, 247); } x.stroke();
        silk(x, W, H, r, 0.8);
      } else {
        // 봉우리 테 · 파도 마루에만 옅은 금빛
        x.fillStyle = lin(x, H, [[0, 'rgba(60,20,10,0)'], [0.5, 'rgba(120,64,22,0.5)'], [0.7, 'rgba(120,64,22,0.1)'], [1, 'rgba(0,0,0,0)']]); x.fillRect(0, 0, W, H * 0.7);
        peaks(x, W, 196, [[0.02, 90, 84], [0.3, 82, 66], [0.55, 96, 92], [0.84, 88, 74]], '#000', '#b87c30', 1.6, H); peaks(x, W, 208, [[0.16, 80, 62], [0.43, 70, 52], [0.7, 84, 66], [0.98, 70, 54]], '#000', '#a06a28', 1.6, H); peaks(x, W, 214, [[0.06, 54, 34], [0.3, 56, 36], [0.57, 54, 32], [0.84, 58, 38]], '#000', '#8a5a20', 1.4, H);
        x.fillStyle = '#000'; x.fillRect(0, 214, W, 42); x.fillStyle = '#9a6a28'; x.fillRect(0, 238, W, 2);
      }
    },
    // 첫 해 소매 (그림 위 = 손목): 손목 장밋빛 → 어깨 남색 · 금 구름 · 별
    nydA(x, W, H, glow) {
      const r = mulberry32(20270103);
      if (!glow) { x.fillStyle = lin(x, H, [[0, '#a8486a'], [0.35, '#5a2f72'], [0.7, '#1e2058'], [1, '#0d1334']]); x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(255,214,140,0.75)'; x.lineWidth = 1.4; for (const [X, Y, f] of [[40, 52, 1], [150, 34, -1], [214, 78, 1], [88, 104, -1], [176, 128, 1]]) cloud(x, X, Y, 1, f); silk(x, W, H, r); }
      for (let i = 0; i < 30; i++) { x.fillStyle = glow ? 'rgba(255,226,170,0.4)' : 'rgba(255,236,200,0.85)'; x.beginPath(); x.arc(r() * W, H * 0.45 + r() * H * 0.55, 0.7 + r(), 0, TAU); x.fill(); }
    },
    // 붉은 양 몸판: 붉은 옻칠 찰갑 비늘 (아래가 둥근 찰 · 금 테 · 끈 구멍 둘) · 가슴과 등 가운데 세로 금 두정 줄 · 비늘 사이 잉걸불
    nyrT(x, W, H, glow) {
      const r = mulberry32(20270201), w = 32, h = 21;
      if (!glow) { x.fillStyle = '#21070a'; x.fillRect(0, 0, W, H); }
      let row = 0;
      for (let y = H + 4; y > -h; y -= h * 0.72, row++) for (let i = -1; i <= W / w; i++) {
        const X = i * w + (row % 2 ? w / 2 : 0), k = ((i + W / w) % (W / w)) * 7 + row * 3, gd = row % 5 === 2;
        if (glow) { x.strokeStyle = 'rgba(190,60,14,0.55)'; x.lineWidth = 2; x.beginPath(); x.moveTo(X + 2, y - h + 5); x.lineTo(X + 2, y - 6); x.quadraticCurveTo(X + 2, y + 1, X + w / 2, y + 1); x.quadraticCurveTo(X + w - 2, y + 1, X + w - 2, y - 6); x.stroke(); continue; }
        x.beginPath(); x.moveTo(X + 1, y - h); x.lineTo(X + w - 1, y - h); x.lineTo(X + w - 1, y - 7); x.quadraticCurveTo(X + w - 1, y, X + w / 2, y); x.quadraticCurveTo(X + 1, y, X + 1, y - 7); x.closePath();
        const g2 = x.createLinearGradient(0, y - h, 0, y), t = (k % 4) * 0.05; if (gd) { g2.addColorStop(0, '#8a5a1a'); g2.addColorStop(0.55, '#f2c65a'); g2.addColorStop(1, '#a8701e'); } else { g2.addColorStop(0, `rgb(${84 + t * 200 | 0},9,14)`); g2.addColorStop(0.55, `rgb(${196 + t * 180 | 0},${26 + t * 60 | 0},30)`); g2.addColorStop(1, '#6e0c12'); }
        x.fillStyle = g2; x.fill(); x.strokeStyle = gd ? '#5a2c08' : '#e0a040'; x.lineWidth = 1.5; x.stroke(); x.strokeStyle = 'rgba(0,0,0,0.6)'; x.lineWidth = 1; x.beginPath(); x.moveTo(X + 1, y); x.lineTo(X + w - 1, y); x.stroke();
        x.fillStyle = 'rgba(255,220,200,0.34)'; x.beginPath(); x.ellipse(X + w * 0.32, y - h * 0.36, 5, 2.4, -0.3, 0, TAU); x.fill();
        x.strokeStyle = gd ? '#7a1018' : '#f4e2b8'; x.lineWidth = 1.7; for (const q of [0.38, 0.62]) { x.beginPath(); x.moveTo(X + w * q, y - h * 0.84); x.lineTo(X + w * q, y - h * 0.58); x.stroke(); }
      }
      if (glow) return;
      for (const X of [W / 2, PAD, W - PAD]) { x.fillStyle = '#3a0a0c'; x.fillRect(X - 13, 0, 26, H); x.fillStyle = '#d9a23c'; x.fillRect(X - 14, 0, 2.5, H); x.fillRect(X + 11.5, 0, 2.5, H); for (let y = 10; y < H; y += 19) { x.fillStyle = rg(x, X - 2, y - 2, 8, '#fff2c0', '#b8761c'); x.beginPath(); x.ellipse(X, y, 7.4, 5, 0, 0, TAU); x.fill(); x.strokeStyle = '#4a2608'; x.lineWidth = 1; x.stroke(); } }
      dust(x, W, H, 260, r, ['rgba(255,200,160,0.14)', 'rgba(0,0,0,0.16)']);
    },
    // 붉은 양 자락: 큰 네모 찰 네 줄 (검붉은 옻 · 금 테 · 금 회오리 뿔) + 금 단 + 아래 구름 단
    nyrS(x, W, H, glow) {
      const rows = [[6, 50], [60, 50], [114, 50], [168, 44]], w = 64;
      if (!glow) { x.fillStyle = '#1a0507'; x.fillRect(0, 0, W, H); }
      rows.forEach(([y, h], j) => { for (let i = -1; i < W / w; i++) {
        const X = i * w + (j % 2 ? w / 2 : 0);
        if (glow) { x.fillStyle = 'rgba(200,66,16,0.5)'; x.fillRect(X, y + h - 1, w, 4); continue; }
        x.beginPath(); x.moveTo(X + 2, y); x.lineTo(X + w - 2, y); x.lineTo(X + w - 2, y + h - 8); x.lineTo(X + w / 2, y + h); x.lineTo(X + 2, y + h - 8); x.closePath();
        const q = x.createLinearGradient(X, y, X + w * 0.4, y + h); q.addColorStop(0, '#d0282e'); q.addColorStop(0.5, '#a01620'); q.addColorStop(1, '#5c0a10'); x.fillStyle = q; x.fill(); x.strokeStyle = '#e8b04a'; x.lineWidth = 2.4; x.stroke();
        x.strokeStyle = '#f6d484'; x.lineWidth = 2.1; x.lineCap = 'round';
        for (const s of [-1, 1]) { x.beginPath(); for (let k = 0; k <= 22; k++) { const t = k / 22, a = t * TAU * 1.25 - 0.6, R = 9.5 * (1 - t * 0.82), px = X + w / 2 + s * (4 + 9.5 - Math.cos(a) * R), py = y + h * 0.46 - Math.sin(a) * R * 0.72; if (k) x.lineTo(px, py); else x.moveTo(px, py); } x.stroke(); }
        for (const qx of [0.14, 0.86]) { x.fillStyle = '#ffe6a8'; x.beginPath(); x.ellipse(X + w * qx, y + 7, 3, 2.3, 0, 0, TAU); x.fill(); }
      } });
      if (glow) return;
      x.fillStyle = '#5a0a10'; x.fillRect(0, 214, W, 42); x.fillStyle = '#e8b04a'; x.fillRect(0, 213, W, 3); x.fillRect(0, 250, W, 6); x.strokeStyle = '#f2c65a'; x.lineWidth = 1.8; for (let k = 0; k < 9; k++) cloud(x, k * 60 + 14, 234, 1.05, k % 2 ? 1 : -1);
      dust(x, W, H, 200, mulberry32(20270202), ['rgba(255,210,170,0.14)', 'rgba(0,0,0,0.18)']);
    },
    // 붉은 양 소매: 두정갑 — 짙은 붉은 비단 · 금 구름 비침 · 금 두정(둥근 못) 줄
    nyrA(x, W, H, glow) {
      if (glow) return;
      const r = mulberry32(20270203); x.fillStyle = lin(x, H, [[0, '#8e1420'], [0.5, '#7a101a'], [1, '#56090f']]); x.fillRect(0, 0, W, H);
      x.strokeStyle = 'rgba(240,160,80,0.4)'; x.lineWidth = 1.2; for (let i = 0; i < 20; i++) cloud(x, (i % 4) * 66 + (((i / 4) | 0) % 2) * 33 + 12, 22 + ((i / 4) | 0) * 52, 1, i % 2 ? 1 : -1); silk(x, W, H, r);
      for (let j = 0; j < 9; j++) for (let i = 0; i < 8; i++) { const X = i * 32 + (j % 2 ? 16 : 0) + 8, Y = j * 29 + 12; x.fillStyle = 'rgba(0,0,0,0.45)'; x.beginPath(); x.ellipse(X + 1, Y + 1.6, 5.6, 4, 0, 0, TAU); x.fill(); x.fillStyle = rg(x, X - 1.5, Y - 1.5, 6.5, '#fff0b8', '#a86a18'); x.beginPath(); x.ellipse(X, Y, 5, 3.6, 0, 0, TAU); x.fill(); }
    },
    // 제야 몸판: 밤하늘(별 · 은은한 은하) + 불꽃 여덟 송이
    nyeT(x, W, H, glow) { PAINT.night(x, W, H, glow, 7); },
    nyeA(x, W, H, glow) { PAINT.night(x, W, H, glow, 23); },
    // 제야 자락: 불꽃 아래 기와지붕과 종각 · 불 켜진 창 · 청동 단
    nyeS(x, W, H, glow) {
      PAINT.night(x, W, H, glow, 41);
      const roof = (X, Y, w, h, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(X - w, Y); x.quadraticCurveTo(X - w * 0.6, Y - h * 0.3, X - w * 0.52, Y - h); x.lineTo(X + w * 0.52, Y - h); x.quadraticCurveTo(X + w * 0.6, Y - h * 0.3, X + w, Y); x.lineTo(X + w * 0.9, Y + 4); x.lineTo(X - w * 0.9, Y + 4); x.closePath(); x.fill(); };
      const r = mulberry32(20270301), L = [[40, 212, 46, 16], [128, 206, 40, 15], [214, 212, 50, 18], [300, 204, 44, 16], [384, 212, 48, 17], [474, 206, 44, 16]];
      for (const [X, Y, w, h] of L) {
        if (!glow) { roof(X, Y, w, h, '#04050c'); x.strokeStyle = '#c08a3c'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(X - w, Y); x.quadraticCurveTo(X - w * 0.6, Y - h * 0.3, X - w * 0.52, Y - h); x.lineTo(X + w * 0.52, Y - h); x.quadraticCurveTo(X + w * 0.6, Y - h * 0.3, X + w, Y); x.stroke(); x.fillStyle = '#090a14'; x.fillRect(X - w * 0.7, Y + 4, w * 1.4, 60); }
        for (let k = 0; k < 4; k++) { const lit = r() < 0.75, wx = X - w * 0.55 + k * w * 0.3; if (!lit) continue; x.fillStyle = glow ? '#a8642a' : '#ffc46a'; x.fillRect(wx, Y + 9, w * 0.2, 14); if (!glow) { x.strokeStyle = '#3a1c08'; x.lineWidth = 1; x.strokeRect(wx, Y + 9, w * 0.2, 14); x.beginPath(); x.moveTo(wx + w * 0.1, Y + 9); x.lineTo(wx + w * 0.1, Y + 23); x.stroke(); } }
      }
      x.fillStyle = glow ? '#000' : '#14100a'; x.fillRect(0, 238, W, 18); if (glow) return;
      x.fillStyle = '#c08a3c'; x.fillRect(0, 237, W, 2.5); x.fillRect(0, 251, W, 5); x.fillStyle = '#e0b060'; for (let k = 8; k < W; k += 16) { x.beginPath(); x.ellipse(k, 245, 4.4, 3.2, 0, 0, TAU); x.fill(); }
    },
    night(x, W, H, glow, seed) {
      const r = mulberry32(20270300 + seed);
      if (!glow) {
        x.fillStyle = lin(x, H, [[0, '#050716'], [0.5, '#0a1030'], [1, '#131a44']]); x.fillRect(0, 0, W, H);
        for (let i = 0; i < 9; i++) { const X = r() * W, Y = r() * H, R = 30 + r() * 46; x.fillStyle = rg(x, X, Y, R, i % 2 ? 'rgba(70,60,150,0.28)' : 'rgba(30,80,140,0.26)', 'rgba(20,30,80,0)'); x.fillRect(X - R, Y - R, R * 2, R * 2); }
        silk(x, W, H, r, 0.9);
      }
      for (let i = 0; i < (W > 300 ? 120 : 60); i++) { const a = 0.35 + r() * 0.5; x.fillStyle = glow ? `rgba(190,205,255,${a * 0.5})` : `rgba(225,232,255,${a})`; x.beginPath(); x.arc(r() * W, r() * H, 0.5 + r() * 0.7, 0, TAU); x.fill(); }
      bursts(x, W, H, glow, seed);
    },
    // 비단(밝은 회색 — 정점 색이 곱해짐): 구름 · 연꽃 넝쿨 무늬가 도톰하게 비침
    nysilk(x, W, H, glow) {
      if (glow) return; const r = mulberry32(801); x.fillStyle = '#c6c6c6'; x.fillRect(0, 0, W, H); silk(x, W, H, r, 1.3);
      for (const [dx, dy, c, lw] of [[1, 1.2, 'rgba(0,0,0,0.3)', 2.2], [0, 0, 'rgba(255,255,255,0.75)', 1.9]]) { x.strokeStyle = c; x.lineWidth = lw; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const X = i * 64 + (j % 2 ? 32 : 0) + dx, Y = j * 64 + 32 + dy; if ((i + j) % 2) cloud(x, X, Y, 1.15, i % 2 ? 1 : -1); else { for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; x.beginPath(); x.ellipse(X + Math.cos(a) * 8, Y + Math.sin(a) * 8, 7, 3.6, a, 0, TAU); x.stroke(); } x.beginPath(); x.arc(X, Y, 3.4, 0, TAU); x.stroke(); } } }
    },
    // 색동: 열 가지 색 줄 (실 결 · 줄마다 금실 경계 · 사이사이 꽃 수)
    nysaek(x, W, H, glow) {
      if (glow) return; const r = mulberry32(802), C = ['#d8343a', '#f6f0e2', '#1f6fb0', '#f5c33a', '#2f8a52', '#ec7aa0', '#5a3a8c', '#f08a34', '#f6f0e2', '#1d9a98'], n = 16, h = H / n;
      for (let j = 0; j < n; j++) { const c = C[j % C.length]; x.fillStyle = c; x.fillRect(0, j * h, W, h + 1); x.fillStyle = 'rgba(0,0,0,0.13)'; x.fillRect(0, j * h + h - 2.5, W, 2.5); x.fillStyle = 'rgba(255,255,255,0.2)'; x.fillRect(0, j * h, W, 2); x.fillStyle = '#e0b050'; x.fillRect(0, j * h - 0.7, W, 1.4);
        if (j % 3 === 1) for (let i = 0; i < 8; i++) { const X = i * 32 + (j % 2 ? 16 : 6), Y = j * h + h / 2; x.fillStyle = c === '#f6f0e2' ? '#d8343a' : '#fff4d8'; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU - 1.57; x.beginPath(); x.arc(X + Math.cos(a) * 3.3, Y + Math.sin(a) * 2.9, 2, 0, TAU); x.fill(); } x.fillStyle = '#f5b82e'; x.beginPath(); x.arc(X, Y, 1.5, 0, TAU); x.fill(); } }
      for (let i = 0; i < W; i += 2) { x.fillStyle = 'rgba(0,0,0,0.045)'; x.fillRect(i, 0, 1, H); } dust(x, W, H, 500, r, ['rgba(255,255,255,0.16)', 'rgba(0,0,0,0.08)']);
    },
    // 보글보글 양털(밝은 회색): 말린 털 뭉치 — 그늘 위에 소용돌이
    nycurl(x, W, H, glow) {
      if (glow) return; const r = mulberry32(803); x.fillStyle = '#8f8f8f'; x.fillRect(0, 0, W, H); x.lineCap = 'round';
      const P = []; for (let j = 0; j < 15; j++) for (let i = 0; i < 15; i++) P.push([(i + (j % 2 ? 0.5 : 0) + (r() - 0.5) * 0.5) * W / 15, (j + 0.5 + (r() - 0.5) * 0.5) * H / 15]);
      for (const [px, py] of P) for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) {
        const X = px + ox, Y = py + oy; if (X < -14 || X > W + 14 || Y < -14 || Y > H + 14) continue;
        x.fillStyle = rg(x, X - 2, Y - 3, 13, '#f4f4f4', 'rgba(170,170,170,0.0)'); x.beginPath(); x.arc(X, Y, 12.5, 0, TAU); x.fill();
        const a0 = px * 0.7 + py, d = (px | 0) % 2 ? 1 : -1; x.strokeStyle = 'rgba(70,70,70,0.5)'; x.lineWidth = 1.5; x.beginPath(); for (let k = 0; k <= 20; k++) { const t = k / 20, a = a0 + d * t * TAU * 1.5, R = 9.5 * (1 - t * 0.85); x[k ? 'lineTo' : 'moveTo'](X + Math.cos(a) * R, Y + Math.sin(a) * R); } x.stroke();
        x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = 1.1; x.beginPath(); for (let k = 0; k <= 14; k++) { const t = k / 14, a = a0 + 0.4 + d * t * TAU * 1.2, R = 7.6 * (1 - t * 0.85); x[k ? 'lineTo' : 'moveTo'](X + Math.cos(a) * R - 0.6, Y + Math.sin(a) * R - 0.9); } x.stroke();
      }
    },
    // 단청: 뇌록 바탕 · 색 휘(겹 물결) 띠 · 연꽃 줄 · 금 · 먹선
    nydan(x, W, H, glow) {
      if (glow) return; x.fillStyle = '#1d6a58'; x.fillRect(0, 0, W, H);
      const hwi = (y, d, sets) => sets.map((cs, s) => [cs, s]).reverse().forEach(([cs, s]) => { for (let k = 0; k < cs.length; k++) { x.fillStyle = cs[k]; x.beginPath(); x.moveTo(0, y); for (let X = 0; X <= W; X += 4) x.lineTo(X, y + d * (s * 21 + (cs.length - k) * 4.4 + 5 + 5.5 * Math.abs(Math.cos(X / W * Math.PI * 8)))); x.lineTo(W, y); x.closePath(); x.fill(); } });
      const RED = ['#14100e', '#f6ead2', '#f0a890', '#e0503a', '#a81e22'], BLU = ['#14100e', '#f6ead2', '#9cc8e0', '#3a7ec0', '#1c3a86'], GRN = ['#14100e', '#f6ead2', '#a8d8a8', '#3f9a5e', '#15543c'], ORG = ['#14100e', '#fbeed0', '#f8c86a', '#ee8a2a', '#b0480e'];
      for (const [y, d] of [[0, 1], [H, -1]]) hwi(y, d, [ORG, GRN, BLU, RED].reverse());
      // 가운데 연꽃 줄
      x.fillStyle = '#14100e'; x.fillRect(0, 97, W, 62); x.fillStyle = '#f6ead2'; x.fillRect(0, 99, W, 58); x.fillStyle = '#1b5c9a'; x.fillRect(0, 102, W, 52);
      for (let i = 0; i < 4; i++) { const X = i * 64 + 32, Y = 128; for (const [R, n, c, e] of [[25, 8, '#e0503a', '#f6ead2'], [17, 8, '#f8c86a', '#a81e22'], [10, 6, '#f6ead2', '#3a7ec0']]) for (let k = 0; k < n; k++) { const a = (k + (R === 17 ? 0.5 : 0)) / n * TAU; x.fillStyle = c; x.strokeStyle = e; x.lineWidth = 1.5; x.beginPath(); x.ellipse(X + Math.cos(a) * R * 0.62, Y + Math.sin(a) * R * 0.62, R * 0.42, R * 0.25, a, 0, TAU); x.fill(); x.stroke(); } x.fillStyle = '#f2c14e'; x.beginPath(); x.arc(X, Y, 5, 0, TAU); x.fill(); x.strokeStyle = '#14100e'; x.lineWidth = 1; x.stroke(); x.fillStyle = '#3f9a5e'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(X + 32, Y + s * 13, 9, 5, s * 0.6, 0, TAU); x.fill(); } }
      dust(x, W, H, 700, mulberry32(804), ['rgba(255,255,255,0.1)', 'rgba(0,0,0,0.12)']);
    },
    // 나전칠기: 검은 옻칠 위 자개 — 귀갑문(육각) 테 · 모란 넝쿨 · 학 (밝은 조각만 재질이 무지갯빛으로)
    nynaj(x, W, H, glow) {
      if (glow) return; const r = mulberry32(805); x.fillStyle = '#08070b'; x.fillRect(0, 0, W, H); dust(x, W, H, 260, r, ['rgba(120,20,30,0.25)', 'rgba(60,50,70,0.3)']);
      const sh = () => { const v = 175 + r() * 70 | 0; return `rgb(${v},${Math.min(255, v + 12)},${Math.min(255, v + 8)})`; };
      for (const y0 of [0, H - 34]) { x.fillStyle = sh(); x.fillRect(0, y0 + (y0 ? 0 : 31), W, 2.4); for (let j = 0; j < 2; j++) for (let i = 0; i <= 16; i++) { const X = i * 16 + (j ? 8 : 0), Y = y0 + 8 + j * 14; x.fillStyle = sh(); x.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + Math.PI / 6; x.lineTo(X + Math.cos(a) * 7.2, Y + Math.sin(a) * 7.2); } x.closePath(); x.fill(); x.fillStyle = '#08070b'; x.beginPath(); x.arc(X, Y, 2.3, 0, TAU); x.fill(); } }
      // 모란 넝쿨
      x.lineCap = 'round'; for (let i = 0; i < 4; i++) { const X = i * 64 + 32, Y = i % 2 ? 92 : 160; x.strokeStyle = sh(); x.lineWidth = 2; x.beginPath(); x.moveTo(X - 32, 126); x.quadraticCurveTo(X - 14, i % 2 ? 150 : 100, X, Y); x.quadraticCurveTo(X + 20, i % 2 ? 150 : 100, X + 32, 126); x.stroke();
        for (let q = 0; q < 2; q++) for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + q * 0.45, R = q ? 8 : 16; x.fillStyle = sh(); x.beginPath(); x.ellipse(X + Math.cos(a) * R * 0.8, Y + Math.sin(a) * R * 0.8, q ? 4.4 : 7.4, q ? 2.8 : 5, a, 0, TAU); x.fill(); } x.fillStyle = '#f6e6b0'; x.beginPath(); x.arc(X, Y, 3, 0, TAU); x.fill();
        for (let k = 0; k < 6; k++) { const a = r() * TAU, LX = X + 32 + Math.cos(a) * 17, LY = 126 + Math.sin(a) * 30; x.save(); x.translate(LX, LY); x.rotate(a); x.fillStyle = sh(); x.beginPath(); x.moveTo(-8, 0); x.quadraticCurveTo(0, -5, 8, 0); x.quadraticCurveTo(0, 5, -8, 0); x.fill(); x.strokeStyle = '#08070b'; x.lineWidth = 0.9; x.beginPath(); x.moveTo(-7, 0); x.lineTo(7, 0); x.stroke(); x.restore(); }
        crane(x, X + (i % 2 ? 2 : 0), i % 2 ? 190 : 64, 0.72, i % 2 ? 1 : -1, sh(), sh()); }
      for (let i = 0; i < 90; i++) { x.fillStyle = sh(); x.fillRect(r() * W, 38 + r() * (H - 76), 1.6, 1.6); }
    },
    // 누비(밝은 회색): 가는 세로 골 · 홈질 땀
    nynubi(x, W, H, glow) {
      if (glow) return; const n = 20, w = W / n;
      for (let i = 0; i < n; i++) { const q = x.createLinearGradient(i * w, 0, (i + 1) * w, 0); q.addColorStop(0, '#8c8c8c'); q.addColorStop(0.25, '#d6d6d6'); q.addColorStop(0.5, '#f6f6f6'); q.addColorStop(0.8, '#d0d0d0'); q.addColorStop(1, '#8a8a8a'); x.fillStyle = q; x.fillRect(i * w, 0, w + 1, H); x.strokeStyle = 'rgba(60,60,60,0.75)'; x.lineWidth = 1.3; x.setLineDash([4, 3]); x.beginPath(); x.moveTo(i * w + 0.5, 0); x.lineTo(i * w + 0.5, H); x.stroke(); x.setLineDash([]); }
      const r = mulberry32(806); dust(x, W, H, 900, r, ['rgba(255,255,255,0.2)', 'rgba(0,0,0,0.1)']); for (let i = 0; i < 80; i++) { x.fillStyle = 'rgba(0,0,0,0.07)'; x.fillRect(((r() * n) | 0) * w + 2, r() * H, w - 4, 1.4); }
    },
    // 청동 돋을새김(청동 색 그대로): 비천 구름 · 연곽(아홉 꼭지) · 당초 띠 · 푸른 녹
    nybrz(x, W, H, glow) {
      if (glow) return; const r = mulberry32(807); x.fillStyle = lin(x, H, [[0, '#8a6430'], [0.5, '#a87c3e'], [1, '#74522a']]); x.fillRect(0, 0, W, H);
      for (let i = 0; i < 34; i++) { const X = r() * W, Y = r() * H, R = 8 + r() * 22; x.fillStyle = rg(x, X, Y, R, 'rgba(70,150,130,0.24)', 'rgba(60,130,110,0)'); x.fillRect(X - R, Y - R, R * 2, R * 2); }
      const rel = (fn) => { for (const [dx, dy, c] of [[1.3, 1.5, 'rgba(36,20,6,0.8)'], [-0.8, -0.9, 'rgba(255,232,170,0.8)'], [0, 0, '#c89a54']]) { x.save(); x.translate(dx, dy); x.strokeStyle = x.fillStyle = c; fn(); x.restore(); } };
      rel(() => { x.fillRect(0, 26, W, 3); x.fillRect(0, 62, W, 3); x.fillRect(0, 196, W, 3); x.fillRect(0, 232, W, 3); });
      rel(() => { x.lineWidth = 2; for (const y of [45, 214]) { x.beginPath(); for (let X = 0; X <= W; X += 3) x.lineTo(X, y + Math.sin(X / W * TAU * 6) * 9); x.stroke(); for (let i = 0; i < 12; i++) { const X = (i + 0.5) * W / 12, s = i % 2 ? 1 : -1; x.beginPath(); x.arc(X, y + s * 2, 5, 0, TAU * 0.8); x.stroke(); } } });
      for (let k = 0; k < 2; k++) { const X0 = 24 + k * 128; rel(() => { x.lineWidth = 2; x.strokeRect(X0 - 8, 74, 64, 56); }); for (let i = 0; i < 9; i++) { const X = X0 + 2 + (i % 3) * 22, Y = 85 + ((i / 3) | 0) * 17; x.fillStyle = 'rgba(30,16,4,0.6)'; x.beginPath(); x.arc(X + 1.5, Y + 2, 6.4, 0, TAU); x.fill(); x.fillStyle = rg(x, X - 2, Y - 2, 8, '#ffe8ac', '#8a5e26'); x.beginPath(); x.arc(X, Y, 5.6, 0, TAU); x.fill(); } rel(() => { x.lineWidth = 1.9; cloud(x, X0 + 92, 96, 1.2, k ? 1 : -1); cloud(x, X0 + 20, 166, 1.25, 1); cloud(x, X0 + 84, 158, 1.2, -1); }); }
      dust(x, W, H, 900, r, ['rgba(255,240,200,0.14)', 'rgba(20,10,0,0.16)']);
    },
    // 방패연: 한지(닥 섬유) · 머리 색띠 · 가운데 방구멍 고리 · 아래 세 색 치마 · 대나무 살
    nykite(x, W, H, glow) {
      if (glow) return; const r = mulberry32(808); x.fillStyle = '#f3ecd9'; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 260; i++) { x.strokeStyle = r() < 0.5 ? 'rgba(190,170,120,0.35)' : 'rgba(255,255,255,0.7)'; x.lineWidth = 0.8; const X = r() * W, Y = r() * H, a = r() * TAU; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + Math.cos(a) * 8, Y + Math.sin(a) * 8 + 3, X + Math.cos(a + 0.5) * 16, Y + Math.sin(a + 0.5) * 16); x.stroke(); }
      x.fillStyle = '#1c2a5e'; x.fillRect(0, 0, W, 40); x.fillStyle = '#f2c14e'; x.fillRect(0, 38, W, 4); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#d8343a' : '#f6ead2'; x.beginPath(); x.moveTo(i * 32, 38); x.lineTo(i * 32 + 16, 12); x.lineTo(i * 32 + 32, 38); x.fill(); }
      for (const [y, c] of [[192, '#d8343a'], [214, '#f5c33a'], [236, '#1f6fb0']]) { x.fillStyle = c; x.fillRect(0, y, W, 21); x.fillStyle = 'rgba(255,255,255,0.25)'; x.fillRect(0, y, W, 2); }
      x.strokeStyle = 'rgba(150,110,50,0.75)'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(0, 0); x.lineTo(W, H); x.moveTo(W, 0); x.lineTo(0, H); x.moveTo(W / 2, 0); x.lineTo(W / 2, H); x.moveTo(0, H / 2); x.lineTo(W, H / 2); x.stroke();
      for (const [R, c] of [[46, '#d8343a'], [38, '#f3ecd9'], [33, '#1f6fb0'], [26, '#17243f']]) { x.fillStyle = c; x.beginPath(); x.arc(W / 2, H / 2 - 8, R, 0, TAU); x.fill(); }
      x.fillStyle = '#d8343a'; for (const sx of [0.17, 0.83]) for (let k = 0; k < 5; k++) { const a = k / 5 * TAU - 1.57; x.beginPath(); x.ellipse(W * sx + Math.cos(a) * 9, 118 + Math.sin(a) * 9, 8, 5.4, a, 0, TAU); x.fill(); } x.fillStyle = '#f5c33a'; for (const sx of [0.17, 0.83]) { x.beginPath(); x.arc(W * sx, 118, 5, 0, TAU); x.fill(); }
    },
    // 둥근 보(흉배 · 어깨 · 모자 표): 해 · 산 · 파도 / 양 머리와 말린 뿔 / 종의 당좌(연꽃 고리)
    nySun(x, W, H, glow) {
      const c = W / 2; if (!glow) { x.fillStyle = '#141a4a'; x.fillRect(0, 0, W, H); x.fillStyle = rg(x, c, 52, 58, '#ffb85a', 'rgba(150,50,90,0)'); x.fillRect(0, 0, W, H); } sun(x, c, 50, 18, 1, 1, glow); if (glow) return;
      peaks(x, W, 92, [[0.2, 30, 24], [0.5, 34, 32], [0.8, 30, 24]], '#1d3a66', '#ffd98a', 2, H); scales(x, W, 86, 112, 22, 13, ['#f6efe0', '#2f6f9a', '#123a66', '#ffd98a']);
      x.strokeStyle = '#f2c14e'; x.lineWidth = 7; x.beginPath(); x.arc(c, c, c - 4, 0, TAU); x.stroke(); x.strokeStyle = '#8a5a14'; x.lineWidth = 1.4; x.setLineDash([3, 3]); x.beginPath(); x.arc(c, c, c - 4, 0, TAU); x.stroke(); x.setLineDash([]);
    },
    nyRam(x, W, H, glow) {
      const c = W / 2; if (glow) return; x.fillStyle = rg(x, c, c, c, '#b8202a', '#4a070c'); x.fillRect(0, 0, W, H);
      const rel = (fn) => { for (const [d, q] of [[2, '#3a1604'], [-1.4, '#fff0b8'], [0, '#e6ad44']]) { x.save(); x.translate(d, d); x.strokeStyle = x.fillStyle = q; fn(); x.restore(); } };
      for (const s of [-1, 1]) rel(() => { x.lineCap = 'round'; for (let k = 0; k < 26; k++) { const a0 = k / 26, a1 = (k + 1) / 26, p = (t) => { const a = -2.0 + t * TAU * 1.2, R = 25 * (1 - t * 0.78); return [c + s * (30 + Math.cos(a) * R * -1 * -1), 52 + Math.sin(a) * R]; }; const A = p(a0), Bq = p(a1); x.lineWidth = 11 * (1 - a0 * 0.7); x.beginPath(); x.moveTo(A[0], A[1]); x.lineTo(Bq[0], Bq[1]); x.stroke(); } });
      rel(() => { x.beginPath(); x.moveTo(c - 15, 40); x.quadraticCurveTo(c, 28, c + 15, 40); x.quadraticCurveTo(c + 15, 72, c + 8, 92); x.quadraticCurveTo(c, 101, c - 8, 92); x.quadraticCurveTo(c - 15, 72, c - 15, 40); x.fill(); });
      x.fillStyle = '#4a070c'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(c + s * 8, 60, 4.4, 2.5, s * 0.35, 0, TAU); x.fill(); x.beginPath(); x.ellipse(c + s * 3.4, 88, 1.8, 2.6, s * 0.5, 0, TAU); x.fill(); } x.strokeStyle = '#8a5a14'; x.lineWidth = 2; for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(c - 6 + k * 6, 42, 4.4, 0, Math.PI * 1.7); x.stroke(); }
      x.strokeStyle = '#e6ad44'; x.lineWidth = 7; x.beginPath(); x.arc(c, c, c - 4, 0, TAU); x.stroke(); x.fillStyle = '#fff0b8'; for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; x.beginPath(); x.arc(c + Math.cos(a) * (c - 4), c + Math.sin(a) * (c - 4), 1.9, 0, TAU); x.fill(); }
    },
    nyBell(x, W, H, glow) {
      const c = W / 2; if (glow) { x.strokeStyle = '#8a5a20'; x.lineWidth = 2; for (const R of [20, 40, 56]) { x.beginPath(); x.arc(c, c, R, 0, TAU); x.stroke(); } return; }
      x.fillStyle = rg(x, c - 14, c - 14, c * 1.4, '#c0904a', '#5a3c18'); x.fillRect(0, 0, W, H);
      const rel = (fn) => { for (const [d, q] of [[1.8, '#2c1806'], [-1.2, '#ffeab0'], [0, '#c8984e']]) { x.save(); x.translate(d, d); x.strokeStyle = x.fillStyle = q; fn(); x.restore(); } };
      rel(() => { x.lineWidth = 2.4; for (const [R, n] of [[44, 12], [26, 8]]) for (let k = 0; k < n; k++) { const a = k / n * TAU; x.beginPath(); x.ellipse(c + Math.cos(a) * R * 0.78, c + Math.sin(a) * R * 0.78, R * 0.3, R * 0.19, a, 0, TAU); x.stroke(); } x.beginPath(); x.arc(c, c, 11, 0, TAU); x.fill(); x.lineWidth = 3.4; x.beginPath(); x.arc(c, c, 47, 0, TAU); x.stroke(); x.beginPath(); x.arc(c, c, 59, 0, TAU); x.stroke(); });
      for (let k = 0; k < 20; k++) { const a = k / 20 * TAU; x.fillStyle = '#ffe8ac'; x.beginPath(); x.arc(c + Math.cos(a) * 53, c + Math.sin(a) * 53, 2.2, 0, TAU); x.fill(); } for (let k = 0; k < 7; k++) { const a = k / 6 * TAU; x.fillStyle = '#4a2e10'; x.beginPath(); x.arc(c + (k < 6 ? Math.cos(a) * 6 : 0), c + (k < 6 ? Math.sin(a) * 6 : 0), 1.7, 0, TAU); x.fill(); }
    },
    // 금박 비단 (깃 · 끝동 · 단): 금 바탕에 짙은 금 구름 · 번개무늬
    nygold(x, W, H, glow) {
      if (glow) return; const r = mulberry32(809); x.fillStyle = lin(x, H, [[0, '#e0a83a'], [0.5, '#f4ca62'], [1, '#c98f2a']]); x.fillRect(0, 0, W, H); silk(x, W, H, r, 1.2);
      for (const [d, c] of [[1, 'rgba(96,52,8,0.75)'], [0, 'rgba(255,244,196,0.85)']]) { x.strokeStyle = c; x.lineWidth = 1.6; for (let i = 0; i < 6; i++) cloud(x, (i % 3) * 43 + (i > 2 ? 21 : 6) + d, 34 + (i > 2 ? 58 : 0) + d, 0.95, i % 2 ? 1 : -1); }
      x.strokeStyle = 'rgba(110,60,10,0.8)'; x.lineWidth = 1.5; for (const y of [8, 112]) { x.beginPath(); for (let k = 0; k < W; k += 16) { x.moveTo(k + 1, y + 8); x.lineTo(k + 1, y); x.lineTo(k + 12, y); x.lineTo(k + 12, y + 6); x.lineTo(k + 6, y + 6); x.lineTo(k + 6, y + 3); } x.stroke(); }
    },
  };
  EXT.paint.push((g, eg, CELL) => {
    for (const k in PAINT) {
      const c = CELL[k]; if (!c) continue;
      for (const [x, glow] of [[g, false], [eg, true]]) { x.save(); x.beginPath(); x.rect(c[0], c[1], c[2], c[3]); x.clip(); x.translate(c[0], c[1]); PAINT[k](x, c[2], c[3], glow); x.restore(); }
    }
  });
  // ────────────────────────────── 입체 도구 ──────────────────────────────
  const c3 = (c, k) => [c[0] * k, c[1] * k, c[2] * k], C = (h, k) => col(h, k);
  const _n = new V3(), _a = new V3(), _b = new V3();
  // 안팎이 다른 천: G[v][u] = [x, y, z, nx, ny, nz, W] · o.out / o.in {cell, col(u, v) | 색, uv(u, v)} · o.t 두께 · 가장자리 o.edge 색
  function cloth(B, G, o) {
    const nv = G.length, nu = G[0].length, t = o.t === undefined ? 0.004 : o.t, lf = o.lift || 0, mat = o.mat || null, cf = (S, u, v) => (typeof S.col === 'function' ? S.col(u, v) : S.col);
    const A = G[(nv >> 1) - 1 < 0 ? 0 : (nv >> 1) - 1][(nu >> 1) - 1 < 0 ? 0 : (nu >> 1) - 1], i0 = Math.max(0, (nv >> 1) - 1), j0 = Math.max(0, (nu >> 1) - 1), Bq = G[i0][j0 + 1], Cq = G[i0 + 1][j0];
    _a.set(Bq[0] - A[0], Bq[1] - A[1], Bq[2] - A[2]); _b.set(Cq[0] - A[0], Cq[1] - A[1], Cq[2] - A[2]); _a.cross(_b); const fl = _a.x * A[3] + _a.y * A[4] + _a.z * A[5] < 0;
    const P = (q, d) => { _n.set(q[0] + q[3] * d, q[1] + q[4] * d, q[2] + q[5] * d); if (mat) _n.applyMatrix4(mat); return _n; };
    for (const [S, d, f] of [[o.out, lf + t, fl], [o.in || o.out, lf, !fl]]) {
      const b0 = B.n;
      for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) { const u = j / (nu - 1), v = i / (nv - 1), q = G[i][j], p = P(q, d), w = S.uv ? S.uv(u, v) : [u, v], uv = cellUV(S.cell, w[0], w[1]); B.vert(p.x, p.y, p.z, cf(S, u, v), uv[0], uv[1], q[6].slice()); }
      for (let i = 0; i < nv - 1; i++) for (let j = 0; j < nu - 1; j++) { const a = b0 + i * nu + j, b = a + 1, c = a + nu, e = c + 1; if (f) B.I.push(a, c, b, b, c, e); else B.I.push(a, b, c, b, e, c); }
    }
    if (o.edge === null) return;
    const L = []; for (let j = 0; j < nu; j++) L.push([0, j]); for (let i = 1; i < nv; i++) L.push([i, nu - 1]); for (let j = nu - 2; j >= 0; j--) L.push([nv - 1, j]); for (let i = nv - 2; i >= 0; i--) L.push([i, 0]);
    const b0 = B.n, ec = o.edge || c3(cf(o.out, 0.5, 0.5), 0.7), uv = cellUV(o.edgeCell || 'matte', 0.5, 0.5);
    for (const [i, j] of L) { const q = G[i][j]; for (const d of [lf + t, lf]) { const p = P(q, d); B.vert(p.x, p.y, p.z, ec, uv[0], uv[1], q[6].slice()); } }
    for (let k = 0; k < L.length - 1; k++) { const a = b0 + k * 2, b = a + 1, c = a + 2, d = a + 3; B.I.push(a, b, c, c, b, d, a, c, b, c, d, b); }
  }
  // 둥근 판(흉배 · 보): 겉면 점 at(dx, dy) 를 따라 휘는 원판 — 그림 칸을 통째로 · 가장자리 둥근 테
  function patch(B, at, R, o) {
    const nr = o.nr || 4, na = o.na || 24, t = o.t || 0.004, mat = o.mat || null, b0 = B.n, pos = (q, d) => { _n.set(q[0] + q[3] * d, q[1] + q[4] * d, q[2] + q[5] * d); if (mat) _n.applyMatrix4(mat); return _n; };
    const cc = o.col || WHITE, rim = [];
    for (let i = 0; i <= nr; i++) for (let j = 0; j <= na; j++) { const a = j / na * TAU, r = i / nr, x = Math.cos(a) * r, y = Math.sin(a) * r, q = at(x * R, y * R), p = pos(q, t), uv = cellUV(o.cell, 0.5 + x * 0.5, 0.5 + y * 0.5); B.vert(p.x, p.y, p.z, cc, uv[0], uv[1], q[6].slice()); if (i === nr) rim.push(q); }
    // 감김: 첫 고리 법선이 바깥인지
    const q0 = at(0, 0); _a.set(B.P[(b0 + na + 1) * 3] - B.P[b0 * 3], B.P[(b0 + na + 1) * 3 + 1] - B.P[b0 * 3 + 1], B.P[(b0 + na + 1) * 3 + 2] - B.P[b0 * 3 + 2]); const k4 = b0 + na + 1 + (na >> 2); _b.set(B.P[k4 * 3] - B.P[b0 * 3], B.P[k4 * 3 + 1] - B.P[b0 * 3 + 1], B.P[k4 * 3 + 2] - B.P[b0 * 3 + 2]); _a.cross(_b);
    _b.set(q0[3], q0[4], q0[5]); if (mat) _b.transformDirection(mat); const f = _a.dot(_b) < 0;
    for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { const a = b0 + i * (na + 1) + j, b = a + na + 1; if (f) B.I.push(a, b + 1, b, a, a + 1, b + 1); else B.I.push(a, b, b + 1, a, b + 1, a + 1); }
    rod(B, rim.map((q) => { const p = lift(q, t * 0.6); return [p[0], p[1], p[2], q[6]]; }), o.rim || 0.0035, { mat, col: o.rimCol || C(GOLD), cell: 'metal', seg: 6 });
  }
  // 납작한 판 도려내기 (윤곽 2차원 점들 · 두께 t): 로컬 xy 평면 · z = 두께 → mat
  function plate(B, pts, t, o) {
    const sh = pts.map((p) => new THREE.Vector2(p[0], p[1])), area = THREE.ShapeUtils.area(sh); if (area < 0) sh.reverse();
    const F = THREE.ShapeUtils.triangulateShape(sh, []), uv = o.uvc ? cellUV(o.cell, o.uvc[0], o.uvc[1]).slice() : cellUV(o.cell || 'metal', 0.5, 0.5).slice(), cc = o.col, dk = c3(cc, 0.72), W = o.W, put = (x, y, z, c) => { _n.set(x, y, z); if (o.bend) o.bend(_n); if (o.mat) _n.applyMatrix4(o.mat); return B.vert(_n.x, _n.y, _n.z, c, uv[0], uv[1], W.slice()); };
    for (const s of [1, -1]) { const b = B.n; for (const p of sh) put(p.x, p.y, s * t / 2, cc); for (const f of F) if (s > 0) B.I.push(b + f[0], b + f[1], b + f[2]); else B.I.push(b + f[0], b + f[2], b + f[1]); }
    for (let i = 0; i < sh.length; i++) { const p = sh[i], q = sh[(i + 1) % sh.length], a = put(p.x, p.y, t / 2, dk), b = put(p.x, p.y, -t / 2, dk), c = put(q.x, q.y, t / 2, dk), d = put(q.x, q.y, -t / 2, dk); B.I.push(a, b, c, c, b, d); }
  }
  const starPts = (R, r, n, a0 = Math.PI / 2) => Array.from({ length: n * 2 }, (_, i) => { const a = a0 + i * Math.PI / n, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; });
  const M4 = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
  const MM = (a, b) => new THREE.Matrix4().multiplyMatrices(a, b);
  // 종(방울): 꼭지 고리 → 아래로 벌어지는 몸 · 입 테 · 속 추 — 로컬 원점 = 매단 자리, 아래로 h
  function bell(B, mat, h, W, o = {}) {
    const r = h * 0.44, cc = o.col || C(0xc8924a), cell = o.cell || 'metal';
    const ring = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU; ring.push([Math.sin(a) * h * 0.13, h * 0.02 + Math.cos(a) * h * 0.13, 0, W]); }
    rod(B, ring, h * 0.045, { mat, col: cc, cell: 'metal', seg: 5 });
    tube(B, [[h * 0.1, r * 0.3, r * 0.3, r * 0.3], [h * 0.16, r * 0.66, r * 0.66, r * 0.66], [h * 0.3, r * 0.82, r * 0.82, r * 0.82], [h * 0.7, r * 0.94, r * 0.94, r * 0.94], [h * 0.9, r * 1.06, r * 1.06, r * 1.06], [h, r * 1.0, r * 1.0, r * 1.0]], { mat, dir: -1, seg: o.seg || 14, step: h * 0.09, col: cc, cell, cap0: h * 0.03, hem1: h * 0.06, W: () => W.map((w) => w.slice()) });
    for (const q of [0.34, 0.86]) rod(B, Array.from({ length: 15 }, (_, i) => { const a = i / 14 * TAU, R = r * (q < 0.5 ? 0.86 : 1.06); return [Math.cos(a) * R, -h * q, Math.sin(a) * R, W]; }), h * 0.025, { mat, col: c3(cc, 1.25), cell: 'metal', seg: 4 });
    ellipsoid(B, { mat, c: [0, -h * 1.0, 0], r: [h * 0.1, h * 0.1, h * 0.1], ws: 8, hs: 5, col: C(0x3a2410), cell: 'metal', W });
  }
  // 둥근 방울 (금 · 아래 틈)
  const jingle = (B, mat, x, y, z, r, W, cc = C(GOLD)) => { ellipsoid(B, { mat, c: [x, y, z], r: [r, r, r], ws: 10, hs: 7, col: cc, cell: 'metal', W }); ellipsoid(B, { mat, c: [x, y - r * 0.55, z], r: [r * 0.72, r * 0.3, r * 0.72], ws: 8, hs: 4, col: C(0x2a1606), cell: 'matte', W }); rod(B, Array.from({ length: 11 }, (_, i) => { const a = i / 10 * TAU; return [x + Math.cos(a) * r * 1.03, y, z + Math.sin(a) * r * 1.03, W]; }), r * 0.12, { mat, col: c3(cc, 1.2), cell: 'metal', seg: 4 }); };
  // 매듭(국화매듭): 꽃잎 고리 n + 가운데 짜임 — 로컬 xy 평면
  function knot(B, mat, R, W, cc, n = 6) {
    const P = []; for (let i = 0; i <= n * 12; i++) { const a = i / (n * 12) * TAU, r = R * (0.62 + 0.38 * Math.cos(a * n)); P.push([Math.sin(a) * r, Math.cos(a) * r, 0.0016 * Math.sin(a * n * 0.5 + 0.6), W]); }
    rod(B, P, R * 0.1, { mat, col: cc, cell: 'canvas', seg: 5 });
    for (let k = 0; k < 4; k++) { const d = (k - 1.5) * R * 0.17; rod(B, [[-R * 0.3, d, R * 0.1, W], [0, d, R * 0.17, W], [R * 0.3, d, R * 0.1, W]], R * 0.085, { mat, col: c3(cc, k % 2 ? 0.8 : 1.15), cell: 'canvas', seg: 5 }); }
  }
  // 술: 금 모자 + 아래로 퍼지는 실 다발 — pts 를 따라 (끝으로 갈수록 가늘게 갈라짐)
  function tassel(B, mat, x, y, z, L, W, cc, cap = C(GOLD)) {
    ellipsoid(B, { mat, c: [x, y, z], r: [L * 0.13, L * 0.11, L * 0.13], ws: 8, hs: 5, col: cap, cell: 'metal', W });
    tube(B, [[0, L * 0.1, L * 0.1, L * 0.1, x, z], [L * 0.25, L * 0.13, L * 0.13, L * 0.13, x, z], [L, L * 0.17, L * 0.17, L * 0.17, x, z]], { mat: mat ? MM(mat, M4(0, y - L * 0.06, 0)) : M4(0, y - L * 0.06, 0), dir: -1, seg: 10, step: L * 0.2, col: (s, px, pz) => c3(cc, 0.8 + 0.3 * Math.abs(Math.sin(Math.atan2(pz - z, px - x) * 5))), cell: 'fleece', cap1: L * 0.03, W: () => W.map((w) => w.slice()) });
    rod(B, Array.from({ length: 11 }, (_, i) => { const a = i / 10 * TAU; return [x + Math.cos(a) * L * 0.125, y - L * 0.24, z + Math.sin(a) * L * 0.125, W]; }), L * 0.022, { mat, col: cap, cell: 'metal', seg: 4 });
  }
  // 말린 양뿔: 머리 옆에서 위 · 뒤 · 아래 · 앞으로 한 바퀴 반 감기는 굵은 뿔 (마디 주름) — s 왼 +1 / 오른 −1 · o {c: [x, y, z] 소용돌이 가운데, R, r 굵기, out 바깥으로 벌어짐, turn}
  function hornPts(s, o) {
    const N = o.n || 34, out = [], turn = o.turn || 1.3, a0 = o.a0 === undefined ? 1.1 : o.a0;
    for (let i = 0; i <= N; i++) { const t = i / N, a = a0 + t * TAU * turn, R = o.R * Math.pow(1 - t, 0.72) * 0.86 + o.R * 0.14; out.push([s * (o.c[0] + o.out * Math.pow(t, 1.15) - (o.inset || 0) * Math.pow(Math.max(0, 1 - t / 0.2), 1.6)), o.c[1] + Math.sin(a) * R, o.c[2] + Math.cos(a) * R, 1 - t, t]); }
    return out;
  }
  function horn(B, s, o, W, cc, mat) {
    const P = hornPts(s, o), n = P.length, c2 = o.col2 || c3(cc, 0.62);
    rod(B, P.map((p, i) => [p[0], p[1], p[2], W, (0.16 + 0.84 * Math.pow(p[3], 0.75)) * (1 + 0.055 * Math.cos(i * Math.PI))]), o.r, { mat, col: (i) => (i >= n - 3 ? c3(cc, 1.25) : i % 2 ? c2 : cc), cell: o.cell || 'metal', seg: o.seg || 10 });
  }
  // ────────────────────────────── 자락 (다리를 따라 갈라지는 네 폭) ──────────────────────────────
  //  허리띠 밑에서 시작해 밑단으로 퍼짐 · 왼 · 오른 반 바퀴씩 — 앞 가운데와 뒤 가운데가 트여 그 쪽 다리(엉덩이 뼈)를 따라 움직임 → 달리기 · 앉기 · 엎드리기에서 허벅지를 뚫지 않음
  //  o: {y0 허리, y1 밑단, f0 앞 트임 각, b0 뒤 트임 각, a 옆 벌어짐, zf · zb 앞뒤 벌어짐, pl 주름 깊이, pn 주름 수, hem(ph) 밑단 높이 더하기}
  // 어깨 위(top)와 가슴 · 등 면(side)을 |sn| 으로 부드럽게 이음 — 숄 · 운견이 어깨 모서리에서 늘어나거나 파묻히지 않게 살짝 띄움
  function overEdge(sn, top, side, a = 0.3, b = 0.74, up = 0.013) {
    const k = sstep(a, b, Math.abs(sn)); if (k <= 0) return top(); if (k >= 1) return side(); const p = top(), q = side(), n = [0, 1, 2].map((i) => lerp(p[3 + i], q[3 + i], k)), l = Math.hypot(...n) || 1, h = up * Math.sin(Math.PI * k);
    return [0, 1, 2].map((i) => lerp(p[i], q[i], k) + n[i] / l * h).concat(n.map((v) => v / l), [k < 0.5 ? p[6] : q[6]]);
  }
  function skirt(S, o) {
    const ease = (y) => sstep(o.y0, o.y0 - 0.1, y);
    return {
      o,
      at(s, ph, y, d = 0) {
        const th = Math.PI / 2 - s * ph, k = ease(y), q = S.t(th, Math.max(y, 0.935), 0.002), v = clamp((o.y0 - y) / (o.y0 - o.y1), 0, 1), cz = -0.002;
        const A = lerp(0.2, o.a, v), zz = Math.cos(ph) >= 0 ? lerp(0.142, o.zf, v) : lerp(0.146, o.zb, v), pl = o.pl * v * Math.cos(ph * o.pn) * (0.35 + 0.65 * v);
        const sx = Math.sin(ph), cz2 = Math.cos(ph), ex = 2 / 2.25, ux = Math.pow(Math.abs(sx), ex) * Math.sign(sx), uz = Math.pow(Math.abs(cz2), ex) * Math.sign(cz2);
        const ex2 = s * ux * (A + pl), ez = cz + uz * (zz + pl), x = lerp(q[0], ex2, k), z = lerp(q[2], ez, k); let nx = ux / A * s, nz = uz / zz; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
        const h = (0.96 - 0.075 * Math.max(0, Math.cos(ph)) * v) * sstep(0.985, 0.8, y), W = h > 0.001 ? [[BI.hips, 1 - h], [BI['hip' + (s > 0 ? 'L' : 'R')], h]] : torsoW(y, x), low = y < 0.56 ? sstep(0.56, 0.45, y) * 0.8 : 0;
        if (low > 0) { W[0][1] *= 1 - low; W[1][1] *= 1 - low; W.push([BI['knee' + (s > 0 ? 'L' : 'R')], low]); }
        return [x + nx * d, y, z + nz * d, nx, -0.12 * v, nz, W];
      },
    };
  }
  function panels(B, sk, o) {
    const q = sk.o, nu = o.nu || 21, nv = o.nv || 12;
    for (const s of [1, -1]) {
      const G = grid(nv, nu, (u, v) => { const ph = lerp(o.p0 === undefined ? q.f0 : o.p0, Math.PI - (o.p1 === undefined ? q.b0 : o.p1), u), yh = (o.y1 || q.y1) + (q.hem ? q.hem(ph) : 0); return sk.at(s, ph, lerp(yh, o.y0 || q.y0, v), (o.d || 0) + (s > 0 ? 0.0085 * (1 - 0.7 * v) : 0)); });   // 왼 자락이 겉 (겹친 여밈)
      cloth(B, G, { t: o.t || 0.005, out: o.out, in: o.in, edge: o.edge, edgeCell: o.edgeCell });
      if (o.trim) for (const [u0, u1, v0, v1] of [[0, 1, 0, 0]].concat(o.sides === false ? [] : [[0, 0, 0, 1], [1, 1, 0, 1]])) { const ps = [], N = u1 > u0 ? nu - 1 : nv - 1; for (let i = 0; i <= N; i++) { const t = i / N, g = G[Math.round(lerp(v0, v1, t) * (nv - 1))][Math.round(lerp(u0, u1, t) * (nu - 1))], p = lift(g, (o.t || 0.005) * 0.5); ps.push([p[0], p[1], p[2], g[6]]); } rod(B, ps, o.trim, { col: o.trimCol || C(GOLD), cell: 'metal', seg: 5 }); }
    }
  }
  const SKC = {   // 자락 모양 (세트마다)
    dawn: (S) => skirt(S, { y0: 1.03, y1: 0.55, f0: -0.2, b0: -0.16, a: 0.262, zf: 0.2, zb: 0.222, pl: 0.011, pn: 9, hem: (p) => 0.035 * Math.max(0, Math.cos(p)) - 0.02 * Math.max(0, -Math.cos(p)) }),
    ram: (S) => skirt(S, { y0: 1.02, y1: 0.69, f0: 0.16, b0: -0.12, a: 0.25, zf: 0.19, zb: 0.2, pl: 0, pn: 1 }),
    eve: (S) => skirt(S, { y0: 1.03, y1: 0.47, f0: 0.3, b0: -0.14, a: 0.244, zf: 0.19, zb: 0.232, pl: 0.009, pn: 7, hem: (p) => 0.27 * Math.pow(Math.max(0, Math.cos(p * 0.5)), 1.9) }),
    dan: (S) => skirt(S, { y0: 1.02, y1: 0.72, f0: -0.2, b0: -0.14, a: 0.235, zf: 0.178, zb: 0.188, pl: 0.007, pn: 8 }),
  };
  // 허리띠 위 · 자락 위에 늘어지는 노리개: 고리 → 매듭 → 옥 · 산호 → 술 (자락 무게를 따름)
  function norigae(B, sk, s, ph, y0, o) {
    const P = (y, d) => { const q = sk.at(s, ph, y, d); return q; }, a = P(y0, 0.012), m = facing([a[0], a[1], a[2], a[3], 0, a[5]]), W = P(y0 - 0.1, 0)[6];
    rod(B, [0.012, 0, -0.016, -0.03].map((d) => [0, d, 0.004, W]), 0.0022, { mat: m, col: o.cord, cell: 'canvas', seg: 5 });
    knot(B, MM(m, M4(0, -0.044, 0.006)), 0.019, W, o.cord, 5);
    ellipsoid(B, { mat: m, c: [0, -0.079, 0.006], r: [0.014, 0.011, 0.005], ws: 12, hs: 6, col: o.gem, cell: 'gloss', W }); rod(B, Array.from({ length: 13 }, (_, i) => { const t = i / 12 * TAU; return [Math.cos(t) * 0.0145, -0.079 + Math.sin(t) * 0.0115, 0.006, W]; }), 0.0016, { mat: m, col: C(GOLD), cell: 'metal', seg: 4 });
    for (const [x, L, cc] of [[-0.011, 0.062, o.t1], [0.011, 0.062, o.t2 || o.t1], [0, 0.074, o.t3 || o.t1]]) { rod(B, [[0, -0.09, 0.006, W], [x, -0.1, 0.006, W]], 0.0015, { mat: m, col: o.cord, cell: 'canvas', seg: 4 }); tassel(B, m, x, -0.102, 0.007, L, W, cc); }
  }
  // 깃: 목 옆 → 앞 가운데 → 반대쪽 허리로 겹치는 두 줄 (왼 깃이 위) + 안쪽 흰 동정
  function gitDeco(B, S, o) {
    const line = (A, Z, side, ht, W2) => {
      const dx = Z[0] - A[0], dy = Z[1] - A[1], L = Math.hypot(dx, dy), nx = -dy / L * side, ny = dx / L * side, at = (u, v) => { const t = v, sag = 0.008 * Math.sin(t * Math.PI), x = A[0] + dx * t + nx * ((u - 0.5) * W2 + sag), y = A[1] + dy * t + ny * ((u - 0.5) * W2 + sag); return S.x(x, y, ht); };
      sheet(B, grid(13, 5, at), { t: (u, v) => 0.0035 * soft(u, 0.5, 0.2, 0.55), col: (u, v, sd) => (sd ? c3(o.col, 0.6) : o.col), cell: o.cell, uvf: (u, v) => { const f = (v * 3) % 2; return [0.04 + 0.92 * (f <= 1 ? f : 2 - f), 0.22 + u * 0.56]; } });
      const ps = (u) => Array.from({ length: 14 }, (_, i) => at(u, i / 13));
      rod(B, onLine(ps(0.02), 0.004), 0.0017, { col: o.pipe, cell: 'metal', seg: 4 });
      if (o.white) sheet(B, grid(9, 3, (u, v) => { return at(0.84 + u * 0.36, 0.04 + v * (side > 0 ? 0.9 : 0.46)); }), { lift: 0.0042, t: () => 0.0022, col: (u, v, sd) => (sd ? c3(o.white, 0.75) : o.white), cell: 'twill' });
      else rod(B, onLine(ps(0.98), 0.004), 0.0017, { col: o.pipe, cell: 'metal', seg: 4 });
    };
    line([-0.046, 1.503], [0.008, 1.3], 1, 0.0014, 0.04); line([0.046, 1.503], [-0.142, 1.045], -1, 0.005, 0.045);
  }
  const sideCol = (c) => (u, v, sd) => (sd ? c3(c, 0.62) : c);
  // 넓은 끝동: 손목 위로 퍼지는 띠 (1인칭에도 보임) — 안쪽 어두운 천
  function cuffDeco(B, S, o) {
    const M = bindPose().M;
    for (const [s, k] of SIDES) {
      const q0 = o.q0, q1 = o.q1, fl = o.flare;
      const G = grid(6, 21, (u, v) => { const a = -Math.PI / 2 + u * TAU, q = lerp(q0, q1, v), p = S.arm(s, q, a); return lift(p, 0.003 + fl * Math.pow(v, 1.4)); });
      cloth(B, G, { mat: M['sh' + k], t: 0.004, out: { cell: o.cell, col: o.col, uv: (u, v) => [u * 0.999, v] }, in: { cell: 'canvas', col: o.inn }, edge: o.pipe, edgeCell: 'metal' });
      for (const v of [0, 1]) rod(B, G[v ? 5 : 0].map((p) => { const t = lift(p, 0.003); return [t[0], t[1], t[2], p[6]]; }), o.pr || 0.0026, { mat: M['sh' + k], col: o.pipe, cell: 'metal', seg: 5 });
    }
  }
  Object.assign(DECO, {
    // ===== FIRST LIGHT · 첫 해 =====
    nydSkirt(B, it, o) { const sk = SKC.dawn(o.S), uv = (u, v) => [u, v]; panels(B, sk, { nu: o.lo ? 9 : 27, nv: o.lo ? 5 : 15, t: 0.005, out: { cell: 'nydS', col: WHITE, uv }, in: { cell: 'nygold', col: C(0xffe0a0, 0.82) }, edge: C(GOLD), edgeCell: 'metal', trim: o.lo ? 0 : 0.0032 }); },
    nydGit(B, it, o) { if (o.arms) return; gitDeco(B, o.S, { col: C(0xffffff), cell: 'nygold', pipe: C(0xc2242c), white: C(0xfbf7ec) }); },
    nydCuff(B, it, o) { cuffDeco(B, o.S, { q0: 0.425, q1: 0.545, flare: 0.011, cell: 'nygold', col: WHITE, inn: C(0x8e1a24), pipe: C(0xc2242c) }); },
    // 보: 어깨 둘 · 가슴 · 등에 해 · 산 · 파도를 수놓은 둥근 판 (금 테)
    nydBo(B, it, o) {
      const S = o.S, M = bindPose().M;
      for (const [s, k] of SIDES) patch(B, (dx, dy) => S.arm(s, 0.052 - dy, -s * 0 + dx / 0.082 * s), 0.052, { mat: M['sh' + k], cell: 'nySun', t: 0.005, rim: 0.0034 });
      if (o.arms) return;
      patch(B, (dx, dy) => S.x(0.098 + dx, 1.3 + dy), 0.04, { cell: 'nySun', t: 0.007, rim: 0.003 });
    },
    // 등 한가운데: 수놓은 해를 돋을새김 판으로 — 둘레에 금 빛살 스물 (길고 짧게 번갈아)
    nydRays(B, it, o) {
      if (o.arms) return; const S = o.S, cy = 1.192;
      for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, L = i % 2 ? 0.108 : 0.134, r0 = 0.068, ps = []; for (let k = 0; k <= 5; k++) { const r = lerp(r0, L, k / 5); ps.push(S.x(Math.sin(a) * r, cy + Math.cos(a) * r, 0, -1)); } rod(B, onLine(ps, 0.0035, (t) => 1.15 - t * 0.95), 0.0052, { col: i % 2 ? C(0xffd98a) : C(GOLD), cell: 'metal', seg: 5 }); }
      patch(B, (dx, dy) => S.x(-dx, cy + dy, 0, -1), 0.066, { cell: 'nySun', t: 0.009, rim: 0.0046, nr: 5, na: 30 });
    },
    // 허리띠: 붉은 광다회(꼰 끈 두 줄) + 옥 띠돈 · 앞 매듭 · 술 둘 · 노리개
    nydBelt(B, it, o) {
      if (o.arms) return; const S = o.S, red = C(0xa81c2a), sk = SKC.dawn(S);
      torsoBand(B, S, 1.002, 1.05, (v) => 0.0165 + 0.002 * soft(0.5, v, 0.2, 0), C(0x1a1f52), 'nysilk', 4, 41);
      for (const y of [1.011, 1.041]) { const ps = []; for (let k = 0; k <= 60; k++) ps.push(S.t(-Math.PI / 2 + k / 60 * TAU, y)); rod(B, onLine(ps, 0.019, (t) => 1 + 0.18 * Math.sin(t * 200)), 0.0042, { col: (i) => (i % 2 ? red : C(0xd8434a)), cell: 'canvas', seg: 5 }); }
      for (let k = 0; k < 7; k++) { const a = Math.PI / 2 + (k - 3) * 0.62; if (k === 3) continue; const p = S.t(a, 1.026), m = facing(p); rbox(B, { mat: m, c: [0, 0, 0.02], w: 0.03, h: 0.026, d: 0.006, ex: 5, col: C(GOLD), cell: 'metal', W: () => p[6].slice(), seg: 8 }); ellipsoid(B, { mat: m, c: [0, 0, 0.0235], r: [0.0095, 0.008, 0.0035], ws: 10, hs: 5, col: C(0x7fd8b0), cell: 'gloss', W: p[6] }); }
      const p = S.x(0, 1.026), m = facing(p); knot(B, MM(m, M4(0, 0, 0.027)), 0.03, p[6], red, 6); ellipsoid(B, { mat: m, c: [0, 0, 0.034], r: [0.009, 0.009, 0.005], ws: 12, hs: 6, col: C(GOLD), cell: 'metal', W: p[6] });
      for (const s of [1, -1]) { const A = sk.at(s, 0.16, 0.985, 0.016), E = sk.at(s, 0.2, 0.86, 0.014); rod(B, [[p[0] + s * 0.008, 1.012, p[2] + 0.025, p[6]], [A[0], A[1], A[2], A[6]], [E[0], E[1], E[2], E[6]]], 0.0034, { col: red, cell: 'canvas', seg: 5 }); tassel(B, null, E[0], E[1], E[2], 0.085, E[6], C(0xd8343a)); }
      norigae(B, sk, 1, 0.95, 0.99, { cord: C(0x2f6fb0), gem: C(0x8fe0b8), t1: C(0xd8343a), t2: C(0xf2c14e), t3: C(0x2f6fb0) });
    },
    // ===== RED RAM · 붉은 양 =====
    nyrSkirt(B, it, o) {
      const sk = SKC.ram(o.S), lo = o.lo;
      // 아래 겹: 양털 단 · 위 겹: 찰갑 네 폭 (옆도 트임)
      panels(B, sk, { nu: lo ? 9 : 23, nv: lo ? 4 : 9, t: 0.006, out: { cell: 'nyrS', col: WHITE }, in: { cell: 'nycurl', col: C(0x8a1a20) }, edge: C(0xe6ad44), edgeCell: 'metal', trim: lo ? 0 : 0.0036, trimCol: C(0xe6ad44) });
      if (lo) return;
      for (const s of [1, -1]) { const G = grid(4, 27, (u, v) => { const ph = lerp(0.2, Math.PI - 0.2, u); return sk.at(s, ph, lerp(0.672, 0.712, v), 0); }); sheet(B, G, { t: (u, v) => 0.008 + 0.012 * Math.sin(Math.PI * v) * (0.8 + 0.2 * Math.sin(u * 60)), col: (u, v, sd) => C(0xb4262c, sd ? 0.7 : 1), cell: 'nycurl' }); }
      // 앞 가운데 드림: 금 단 비단 + 양 머리 판
      const G = grid(8, 7, (u, v) => { const y = lerp(0.7, 1.0, v), x = (u - 0.5) * (0.085 + 0.02 * (1 - v)), q = sk.at(1, 0.12, y, 0.012), q2 = sk.at(-1, 0.12, y, 0.012), W = sstep(0.985, 0.8, y) * 0.9; return [x, y + 0.02 * Math.abs(u - 0.5) * (1 - v) * 4, (q[2] + q2[2]) / 2, x * 2, 0, 1, [[BI.hips, 1 - W], [BI.hipL, W * (0.5 + (u - 0.5) * 0.6)], [BI.hipR, W * (0.5 - (u - 0.5) * 0.6)]]]; });
      cloth(B, G, { t: 0.005, out: { cell: 'nygold', col: (u, v) => (Math.abs(u - 0.5) > 0.36 || v < 0.1 ? WHITE : C(0xa81c26, 1)), uv: (u, v) => [u, v] }, in: { cell: 'canvas', col: C(0x5a0a10) }, edge: C(0xe6ad44), edgeCell: 'metal' });
    },
    // 양털 숄: 목 둘레에서 어깨 · 등으로 내려앉는 두툼한 붉은 양털 (가장자리 몽글몽글)
    nyrWool(B, it, o) {
      if (o.arms) return; const S = o.S, c0 = C(it.wool || 0xe03a3e), lo = o.lo, nu = lo ? 17 : 89, nv = lo ? 4 : 13, zc = S.c(1.47)[1] - 0.004;
      const G = grid(nv, nu, (u, v) => {   // u 한 바퀴(등 가운데에서) · v 0 바깥 → 1 목
        const a = -Math.PI / 2 + u * TAU, cs = Math.cos(a), sn = Math.sin(a), R0 = 0.085, out = sn > 0 ? 0.088 + 0.05 * Math.abs(cs) : 0.15 + 0.01 * Math.abs(cs), R = lerp(out, R0, v), x = cs * lerp(0.165, 0.082, v), zr = sn * R;
        return overEdge(sn, () => S.top(cs > 0 ? Math.max(0.07, x) : Math.min(-0.07, x), zc + zr * 0.72),
          () => (sn > 0 ? S.x(x * 0.98, lerp(1.418, 1.492, v) - 0.014 * (1 - v) * (1 - Math.abs(cs)), 0, 1) : S.x(x * 0.98, lerp(1.33, 1.5, v) + 0.045 * (1 - v) * Math.abs(cs), 0, -1)));
      });
      const fold = (u, n) => { const k = (u * n) % 2; return 0.06 + 0.88 * (k < 1 ? k : 2 - k); }, curl = (u, v) => { const r = Math.floor(v * 3.2), a = Math.abs(Math.sin(u * Math.PI * (22 - r * 3) + r * 1.57)), b = Math.abs(Math.sin(v * 3.2 * Math.PI)); return Math.sqrt(a * b); };
      sheet(B, G, { wrap: true, t: (u, v) => (lo ? 0.016 : 0.009 + 0.017 * curl(u, v)) * Math.pow(Math.sin(Math.PI * clamp(v * 0.86 + 0.1, 0, 1)), 0.5), col: (u, v, sd) => c3(c0, sd ? 0.62 : lo ? 0.95 : 0.62 + 0.62 * curl(u, v)), cell: 'nycurl', uvf: (u, v) => [fold(u, 8), 0.05 + v * 0.9] });
      if (lo) return;
      // 가장자리 뭉치 둘레 (크고 작게 번갈아)
      for (let k = 0; k < 34; k++) { const q = G[k % 2 ? 1 : 0][Math.round(k / 34 * (nu - 1))], r = k % 2 ? 0.0165 : 0.021, p = lift(q, 0.006); ellipsoid(B, { c: [p[0], p[1], p[2]], r: [r, r * 0.9, r], ry: k * 1.7, rx: k, ws: 7, hs: 5, col: c3(c0, 0.86 + 0.34 * ((k * 7) % 5) / 4), cell: 'nycurl', W: p[6] }); }
      // 가슴 앞 금 사슬 고리 + 작은 양 머리 걸쇠 둘
      const ps = []; for (let k = 0; k <= 16; k++) { const t = k / 16, x = lerp(-0.082, 0.082, t); ps.push(S.x(x, 1.408 - 0.028 * Math.sin(t * Math.PI))); } rod(B, onLine(ps, 0.014, (t) => 0.8 + 0.4 * Math.abs(Math.sin(t * 50))), 0.0036, { col: C(GOLD), cell: 'metal', seg: 5 });
      for (const s of [1, -1]) patch(B, (dx, dy) => S.x(s * 0.088 + dx, 1.412 + dy), 0.02, { cell: 'nyRam', t: 0.02, rim: 0.0028, nr: 2, na: 16 });
    },
    // 어깨 갑옷: 금 테 두른 붉은 판 세 겹 + 앞으로 말린 작은 금뿔
    nyrPauld(B, it, o) {
      const S = o.S, M = bindPose().M, gold = C(0xe6ad44); if (o.arms) return;
      for (const [s, k] of SIDES) {
        const mat = M['sh' + k];
        [[-0.03, 0.055, 1.75, 0.014], [0.042, 0.1, 1.6, 0.011], [0.088, 0.144, 1.45, 0.008]].forEach(([q0, q1, w, h], i) => {
          const G = grid(7, 17, (u, v) => S.arm(s, lerp(q1, q0, v) - (1 - v) * 0.012 * Math.abs(u - 0.5) * 2, (u - 0.5) * 2 * w));
          sheet(B, G, { mat, t: (u, v) => h + 0.005 * soft(u, v, 0.3, 0), col: (u, v, sd) => (sd ? c3(gold, 0.8) : i === 0 && v > 0.84 ? gold : WHITE), cell: i === 0 ? 'nyrT' : 'nyrS' });
          rod(B, G[0].map((p) => { const t = lift(p, h + 0.002); return [t[0], t[1], t[2], p[6]]; }), 0.0036, { mat, col: gold, cell: 'metal', seg: 6 });
        });
        // 금뿔: 어깨 위 바깥에서 뒤로 감김
        const p = S.arm(s, 0.012, 0.12), m = MM(mat, M4(p[0] + s * 0.016, p[1] + 0.006, p[2], 0, 0, s * 0.35)); horn(B, s, { c: [0, 0, -0.004], R: 0.034, r: 0.0125, out: 0.022, turn: 1.15, a0: 0.2, n: 26, seg: 8 }, p[6], gold, m);
      }
    },
    nyrCuff(B, it, o) { // 아래팔 금 팔찌 갑 + 양털 끝동
      const S = o.S, M = bindPose().M, gold = C(0xe6ad44);
      for (const [s, k] of SIDES) { const mat = M['sh' + k];
        sheet(B, grid(7, 15, (u, v) => S.arm(s, lerp(0.49, 0.345, v) - 0.016 * (1 - v) * Math.abs(u - 0.5), -0.1 + (u - 0.5) * 3.9)), { mat, t: (u, v) => 0.006 + 0.004 * soft(u, v, 0.2, 0), col: (u, v, sd) => (sd || v < 0.1 || v > 0.9 || u < 0.05 || u > 0.95 ? gold : WHITE), cell: 'nyrS' });
        for (const q of [0.35, 0.486]) { const ps = Array.from({ length: 15 }, (_, i) => S.arm(s, q, -0.1 + (i / 14 - 0.5) * 3.9)); rod(B, onLine(ps, 0.0095), 0.0034, { mat, col: gold, cell: 'metal', seg: 6 }); }
        patch(B, (dx, dy) => S.arm(s, 0.418 - dy, -0.1 + dx / 0.05 * s), 0.024, { mat, cell: 'nyRam', t: 0.0125, rim: 0.0028, nr: 3, na: 18 });
        armBand(B, S, s, 0.5, 0.542, (v) => 0.003 + 0.011 * Math.sin(Math.PI * v), C(0xd6363a), 'nycurl', 5, 21); }
    },
    // 호심경: 가슴 가운데 큰 금 거울(양 머리) + 십자 가죽띠 · 등에도
    nyrMirror(B, it, o) {
      if (o.arms) return; const S = o.S;
      for (const s of [1, -1]) { const ps = (sd) => grid(9, 4, (u, v) => S.x(s * lerp(0.03, 0.13, v) + (u - 0.5) * 0.022, lerp(1.3, 1.44, v), 0, sd)); for (const sd of [1, -1]) sheet(B, ps(sd), { t: () => 0.005, col: sideCol(C(0x2a0c0a)), cell: 'leather' }); }
      patch(B, (dx, dy) => S.x(dx, 1.265 + dy), 0.062, { cell: 'nyRam', t: 0.01, rim: 0.005, nr: 5, na: 30 });
      patch(B, (dx, dy) => S.x(-dx, 1.2 + dy, 0, -1), 0.07, { cell: 'nyRam', t: 0.009, rim: 0.005, nr: 5, na: 30 });
    },
    // 허리띠: 검은 가죽 + 금 판 · 앞 사자문 대신 말린 뿔 버클 · 등에 큰 붉은 매듭과 금 방울 둘
    nyrBelt(B, it, o) {
      if (o.arms) return; const S = o.S, gold = C(0xe6ad44), red = C(0xd8343a), sk = SKC.ram(S);
      torsoBand(B, S, 0.99, 1.058, (v) => 0.008 + 0.004 * soft(0.5, v, 0.2, 0), C(0x1c0a08), 'leather', 5, 41);
      for (const y of [0.993, 1.055]) { const ps = []; for (let k = 0; k <= 48; k++) ps.push(S.t(-Math.PI / 2 + k / 48 * TAU, y)); rod(B, onLine(ps, 0.01), 0.0032, { col: gold, cell: 'metal', seg: 5 }); }
      for (let k = 0; k < 10; k++) { const p = S.t(Math.PI / 2 + 0.45 + k / 9 * (TAU - 0.9), 1.024); if (Math.sin(Math.PI / 2 + 0.45 + k / 9 * (TAU - 0.9)) < -0.93) continue; plate(B, starPts(0.018, 0.012, 4), 0.004, { mat: MM(facing(p), M4(0, 0, 0.014)), col: gold, W: p[6] }); }
      const p = S.x(0, 1.024), m = facing(p); rbox(B, { mat: m, c: [0, 0, 0.015], w: 0.072, h: 0.06, d: 0.01, ex: 4, col: gold, cell: 'metal', W: () => p[6].slice(), seg: 12 });
      for (const s of [1, -1]) horn(B, s, { c: [0.018, 0, 0.022], R: 0.019, r: 0.0066, out: 0.0, turn: 1.1, a0: 2.4, n: 20, seg: 6 }, p[6], C(0xffe09a), MM(m, new THREE.Matrix4().makeRotationY(0)));
      ellipsoid(B, { mat: m, c: [0, 0, 0.022], r: [0.009, 0.015, 0.006], ws: 10, hs: 6, col: C(0xc2242c), cell: 'gloss', W: p[6] });
      const b = S.x(0, 1.045, 0, -1), mb = facing(b); knot(B, MM(mb, M4(0, 0.01, 0.024)), 0.05, b[6], red, 6); ellipsoid(B, { mat: mb, c: [0, 0.01, 0.034], r: [0.013, 0.013, 0.008], ws: 12, hs: 6, col: gold, cell: 'metal', W: b[6] });
      for (const s of [1, -1]) { const E = sk.at(s, Math.PI - 0.26, 0.9, 0.02), T = sk.at(s, Math.PI - 0.3, 0.84, 0.02); rod(B, [[s * 0.014, 1.03, b[2] - 0.022, b[6]], [E[0] * 0.8, 0.96, E[2], E[6]], [E[0], E[1], E[2], E[6]]], 0.0042, { col: red, cell: 'canvas', seg: 6 }); jingle(B, null, E[0], E[1] - 0.012, E[2], 0.019, E[6]); tassel(B, null, T[0], T[1] + 0.022, T[2], 0.1, T[6], red); }
    },
    // ===== MIDNIGHT · 제야 =====
    nyeSkirt(B, it, o) { const sk = SKC.eve(o.S); panels(B, sk, { nu: o.lo ? 8 : 23, nv: o.lo ? 6 : 16, t: 0.005, out: { cell: 'nyeS', col: WHITE }, in: { cell: 'nydan', col: C(0xffffff, 0.8) }, edge: C(0xc08a3c), edgeCell: 'metal', trim: o.lo ? 0 : 0.003, trimCol: C(0xc08a3c) }); },
    // 운견: 네 갈래 구름 모양 어깨 덮개 — 단청 · 금 테 · 끝마다 작은 청동 종
    nyeCloud(B, it, o) {
      if (o.arms) return; const S = o.S, bz = C(0xd09a4a), lo = o.lo, nu = lo ? 25 : 97, nv = lo ? 3 : 8, zc = S.c(1.47)[1] - 0.004;
      const lobe = (a) => { const q = Math.abs(Math.cos(a * 2)), r = Math.abs(Math.cos(a * 6)); return 0.62 + 0.38 * Math.pow(q, 0.8) - 0.09 * (1 - r) * q; };   // 앞 · 뒤 · 양 어깨로 네 잎
      const at = (u, v) => { const a = -Math.PI / 2 + u * TAU, cs = Math.cos(a), sn = Math.sin(a), k = lerp(lobe(a), 0, v), x = cs * (0.078 + 0.118 * k); return overEdge(sn, () => S.top(Math.abs(x) < 0.07 ? Math.sign(cs || 1) * 0.07 : x, zc + sn * (0.06 + 0.05 * k)), () => (sn > 0 ? S.x(x * 0.95, 1.492 - 0.135 * k * (0.3 + 0.7 * sn), 0, 1) : S.x(x * 0.95, 1.5 - 0.16 * k * (0.3 - 0.7 * sn), 0, -1)), 0.26, 0.7, 0.016); };
      const G = grid(nv, nu, at); sheet(B, G, { wrap: true, t: (u, v) => 0.0065 + 0.002 * soft(0.5, v, 0.2, 0), col: (u, v, sd) => (sd ? bz : WHITE), cell: 'nydan' });
      if (lo) return;
      rod(B, onLine(G[0], 0.0085), 0.0036, { col: bz, cell: 'metal', seg: 6 }); rod(B, onLine(G[nv - 1], 0.009), 0.0032, { col: bz, cell: 'metal', seg: 6 });
      for (const u of [0.25, 0.75, 0.43, 0.57]) { const p = lift(at(u, 0), 0.012), m = M4(p[0], p[1] + 0.002, p[2]); bell(B, m, u === 0.25 || u === 0.75 ? 0.034 : 0.028, p[6], { seg: 10 }); }
    },
    // 가슴 청동 종 브로치 · 등에 큰 당좌(종의 연꽃 고리)와 매단 종
    nyeBell(B, it, o) {
      if (o.arms) return; const S = o.S, bz = C(0xd09a4a);
      patch(B, (dx, dy) => S.x(-dx, 1.2 + dy, 0, -1), 0.078, { cell: 'nyBell', t: 0.008, rim: 0.005, nr: 5, na: 32, rimCol: bz });
      for (const [x, y, h] of [[-0.085, 1.285, 0.036], [0.085, 1.285, 0.036], [0, 1.24, 0.046]]) { const p = lift(S.x(x, y), 0.02), q = S.x(x, y + 0.045); rod(B, [[q[0], q[1], q[2] + 0.005, q[6]], [p[0], p[1], p[2], p[6]]], 0.0022, { col: C(0xa81c2a), cell: 'canvas', seg: 5 }); bell(B, M4(p[0], p[1], p[2]), h, p[6], { seg: 12 }); }
      const ps = []; for (let k = 0; k <= 20; k++) { const t = k / 20, x = lerp(-0.12, 0.12, t); ps.push(S.x(x, 1.352 - 0.062 * Math.sin(t * Math.PI))); } rod(B, onLine(ps, 0.005, (t) => 1 + 0.25 * Math.sin(t * 120)), 0.0034, { col: (i) => (i % 2 ? C(0xa81c2a) : C(0xe0504a)), cell: 'canvas', seg: 5 });
    },
    // 여밈 선: 오른쪽으로 비낀 단청 단 + 청동 단추 다섯
    nyePlacket(B, it, o) {
      if (o.arms) return; const S = o.S, bz = C(0xd09a4a), X = (t) => lerp(-0.052, -0.035, t);
      for (const [a, b] of [[0.915, 0.992], [1.056, 1.3]]) { const n = a < 1 ? 4 : 10; sheet(B, grid(n, 4, (u, v) => S.x(X(v) + (u - 0.5) * 0.034, lerp(a, b, v))), { t: () => 0.0045, col: sideCol(WHITE), cell: 'nydan' }); for (const u of [-0.018, 0.018]) { const ps = Array.from({ length: n + 1 }, (_, i) => S.x(X(i / n) + u, lerp(a, b, i / n))); rod(B, onLine(ps, 0.004), 0.0022, { col: bz, cell: 'metal', seg: 4 }); } }
      for (let k = 0; k < 4; k++) { const y = 1.09 + k * 0.058, p = S.x(-0.05, y); ellipsoid(B, { mat: facing(p), c: [0, 0, 0.007], r: [0.0092, 0.0092, 0.0055], ws: 12, hs: 6, col: bz, cell: 'metal', W: p[6] }); }
    },
    nyeCuff(B, it, o) { cuffDeco(B, o.S, { q0: 0.435, q1: 0.545, flare: 0.009, cell: 'nydan', col: WHITE, inn: C(0x0a1030), pipe: C(0xd09a4a) }); const S = o.S, M = bindPose().M; for (const [s, k] of SIDES) for (const q of [0.15, 0.175]) { const ps = Array.from({ length: 19 }, (_, i) => S.arm(s, q, -Math.PI / 2 + i / 18 * TAU)); rod(B, onLine(ps, 0.002), 0.0028, { mat: M['sh' + k], col: C(0xd09a4a), cell: 'metal', seg: 5 }); } },
    // 각대: 검은 띠 + 청동 네모 띠돈(돋을새김) · 오른쪽에 큰 종과 단청 술
    nyeBelt(B, it, o) {
      if (o.arms) return; const S = o.S, bz = C(0xd09a4a), sk = SKC.eve(S);
      torsoBand(B, S, 0.998, 1.052, (v) => 0.006 + 0.003 * soft(0.5, v, 0.2, 0), C(0x0c0e1a), 'leather', 4, 41);
      for (let k = 0; k < 12; k++) { const a = -Math.PI / 2 + (k + 0.5) / 12 * TAU, p = S.t(a, 1.025); rbox(B, { mat: facing(p), c: [0, 0, 0.0105], w: 0.05, h: 0.04, d: 0.008, ex: 6, col: k % 2 ? bz : WHITE, cell: k % 2 ? 'metal' : 'nybrz', W: () => p[6].slice(), seg: 10 }); if (k % 2) ellipsoid(B, { mat: facing(p), c: [0, 0, 0.016], r: [0.01, 0.0085, 0.004], ws: 10, hs: 5, col: C(0xb8242c), cell: 'gloss', W: p[6] }); }
      const E = sk.at(-1, 1.05, 0.965, 0.03), W = sk.at(-1, 1.05, 0.86, 0)[6]; rod(B, [[E[0], 1.01, E[2] - 0.004, E[6]], [E[0], E[1], E[2], W]], 0.0034, { col: C(0xa81c2a), cell: 'canvas', seg: 5 }); bell(B, M4(E[0], E[1], E[2]), 0.07, W, { seg: 16, cell: 'nybrz', col: WHITE }); tassel(B, null, E[0], E[1] - 0.082, E[2], 0.07, W, C(0xc2242c), bz);
    },
    // ===== 낮은 등급 =====
    nyGit(B, it, o) { if (o.arms) return; gitDeco(B, o.S, { col: C(it.git || 0xd8343a), cell: it.gitCell || 'nysilk', pipe: C(it.pipe || GOLD), white: C(0xfbf7ec) }); },
    nyGoreum(B, it, o) {   // 고름: 오른가슴 리본 매듭 + 늘어진 두 가닥
      if (o.arms) return; const S = o.S, c = C(it.goreum || 0xd8343a), p = S.x(-0.078, 1.19), m = facing(p), W = p[6];
      for (const [x, L, a] of [[-0.004, 0.16, 0.06], [0.016, 0.13, -0.08]]) { const G = grid(8, 4, (u, v) => { const y = 1.19 - L * (1 - v), q = S.x(-0.078 + x + (u - 0.5) * 0.026 + a * (1 - v) * 0.12, Math.max(0.93, y), 0.006 + 0.004 * Math.sin((1 - v) * 7)); return q; }); cloth(B, G, { t: 0.0025, out: { cell: 'nysilk', col: c }, edge: c3(c, 0.7) }); }
      ellipsoid(B, { mat: MM(m, M4(-0.026, 0.006, 0.01, 0, 0, 0.35)), c: [0, 0, 0], r: [0.028, 0.0125, 0.007], ws: 12, hs: 6, col: c, cell: 'nysilk', W }); rbox(B, { mat: m, c: [0, 0, 0.012], w: 0.018, h: 0.024, d: 0.012, ex: 3, col: c3(c, 0.85), cell: 'nysilk', W: () => W.slice(), seg: 8 });
    },
    nydanSkirt(B, it, o) { const sk = SKC.dan(o.S); panels(B, sk, { nu: o.lo ? 8 : 19, nv: o.lo ? 3 : 8, t: 0.005, out: { cell: it.cell, col: WHITE }, in: { cell: 'canvas', col: C(it.color2 || 0x14100e) }, edge: C(it.pipe || GOLD), edgeCell: 'metal', trim: o.lo ? 0 : 0.0026, trimCol: C(it.pipe || GOLD) }); },
    nyBelt(B, it, o) {   // 세조대: 비단 띠 + 끈 · 매듭 · 술
      if (o.arms) return; const S = o.S, c = C(it.sash || 0xa81c2a), sk = SKC.dan(S); torsoBand(B, S, 1.0, 1.048, (v) => 0.0165 + 0.002 * soft(0.5, v, 0.2, 0), C(it.belt || 0x14100e), 'nysilk', 4, 41);
      const ps = []; for (let k = 0; k <= 48; k++) ps.push(S.t(-Math.PI / 2 + k / 48 * TAU, 1.024)); rod(B, onLine(ps, 0.0195), 0.0045, { col: (i) => (i % 2 ? c : c3(c, 1.35)), cell: 'canvas', seg: 5 });
      const p = S.x(0.03, 1.024), m = facing(p); knot(B, MM(m, M4(0, 0, 0.026)), 0.024, p[6], c, 5); for (const d of [0.1, 0.32]) { const E = sk.at(1, 0.12 + d, 0.93, 0.014); rod(B, [[p[0], 1.01, p[2] + 0.025, p[6]], [E[0], E[1], E[2], E[6]]], 0.003, { col: c, cell: 'canvas', seg: 5 }); tassel(B, null, E[0], E[1], E[2], 0.07, E[6], c, C(it.pipe || GOLD)); }
    },
    nyCuff(B, it, o) { cuffDeco(B, o.S, { q0: 0.44, q1: 0.545, flare: 0.007, cell: it.cuffCell2 || 'nysilk', col: C(it.cuff2 === undefined ? 0xffffff : it.cuff2), inn: C(0x1a1210), pipe: C(it.pipe || GOLD) }); },
    // 단청 어깨판: 처마 끝처럼 살짝 들린 판 둘 + 막새(둥근 기와) 세 개
    nyEave(B, it, o) {
      if (o.arms) return; const S = o.S, M = bindPose().M, pc = C(it.pipe || GOLD);
      for (const [s, k] of SIDES) { const mat = M['sh' + k], G = grid(6, 17, (u, v) => lift(S.arm(s, lerp(0.082, -0.02, v), (u - 0.5) * 3.2), 0.004 + 0.014 * Math.pow(1 - v, 2) * (0.5 + Math.abs(u - 0.5)))); cloth(B, G, { mat, t: 0.005, out: { cell: it.eave || 'nydan', col: WHITE }, in: { cell: 'matte', col: C(0x14100e) }, edge: pc, edgeCell: 'metal' }); rod(B, G[0].map((p) => { const t = lift(p, 0.003); return [t[0], t[1], t[2], p[6]]; }), 0.0034, { mat, col: pc, cell: 'metal', seg: 6 });
        for (let i = 1; i < 6; i++) { const p = G[0][Math.round(i / 6 * 16)], m = MM(mat, facing([p[0], p[1] - 0.002, p[2], p[3], -0.3, p[5]])); ellipsoid(B, { mat: m, c: [0, 0, 0.006], r: [0.0088, 0.0088, 0.005], ws: 10, hs: 5, col: i % 2 ? pc : C(0xe0503a), cell: 'metal', W: p[6] }); } }
    },
    // 붉은 양 후드: 등에 접힌 후드 위로 작게 말린 금뿔 둘 + 처진 귀
    nyRamHood(B, it, o) {
      if (o.arms) return; for (const s of [1, -1]) { const w = torsoW(1.5, s * 0.08), p = TP(s * 0.088, 1.545, -0.13), m = M4(p[0], p[1], p[2], -0.35, s * 0.35, 0); horn(B, s, { c: [0, 0, 0], R: 0.036, r: 0.0125, out: 0.026, turn: 1.2, a0: 0.5, n: 26, seg: 8 }, w, C(0xe6ad44), m); ellipsoid(B, { c: TP(s * 0.118, 1.5, -0.135), r: [0.03, 0.013, 0.01], rz: -s * 0.4, ry: s * 0.5, ws: 10, hs: 6, col: C(0xf0d8c8), cell: 'nycurl', W: w }); }
    },
    nyWoolBand(B, it, o) { if (!o.arms) torsoBand(B, o.S, 0.893, 0.968, (v) => 0.004 + 0.012 * Math.sin(Math.PI * v), C(0xf6ece0), 'nycurl', 5, 41); for (const [s] of SIDES) armBand(B, o.S, s, 0.488, 0.545, (v) => 0.003 + 0.012 * Math.sin(Math.PI * v), C(0xf6ece0), 'nycurl', 5, 21); },
    nyKnotBack(B, it, o) { if (o.arms) return; const p = o.S.x(0, 1.28, 0, -1), m = facing(p); knot(B, MM(m, M4(0, 0, 0.009)), 0.05, p[6], C(it.git || 0xd8343a), 6); for (const s of [1, -1]) tassel(B, m, s * 0.014, -0.062, 0.01, 0.07, p[6], C(it.git || 0xd8343a)); },
  });
  for (const k of ['nydSkirt', 'nyrSkirt', 'nyrWool', 'nyeSkirt', 'nyeCloud', 'nydanSkirt']) DECO[k].lo = true;
  // ────────────────────────────── 바지 · 신발 ──────────────────────────────
  // 한복 바지: 넉넉한 통 + 무릎 아래 행전(다리 감개 · 다른 무늬) + 대님 · it {cell, color, wrap 행전 색, wrapCell, tie 대님 색, colL 색 띠}
  BOTTOMS.paji = (B, look, it, lod) => {
    const M = bindPose().M, c = C(it.color), lo = lod > 0, cell = it.cell || 'nysilk', wc = C(it.wrap === undefined ? it.color : it.wrap, it.wrap === undefined ? 0.7 : 1), wcell = it.wrapCell || 'nysilk';
    pants(B, it, lod, c, { add: 0.021, cell, hem: lo ? 0 : 0.014, end: 0.525, flare: -0.007 });   // 무릎 밑에서 끈으로 조여 도톰하게 부푼 통
    const sk = Body.SKINS[look && look.shoes], r0 = sk && sk.tall ? 0 : 0.0125;   // 행전: 목 긴 세트 신발은 그 속으로 · 보통 신발은 목을 겉에서 감쌈
    for (const [s, k] of SIDES) {
      const H = M['hip' + k], LW = K.legW(k);
      tube(B, [[0.49, 0.07, 0.066, 0.08, 0, -0.002], [0.53, 0.0725, 0.0665, 0.0845, 0, -0.004], [0.6, 0.068 + r0 * 0.3, 0.063 + r0 * 0.3, 0.077 + r0 * 0.3, 0, -0.003], [0.65, 0.0565 + r0, 0.053 + r0, 0.0625 + r0, 0, -0.002], [0.74, 0.051 + r0 * 1.3, 0.051 + r0 * 1.3, 0.053 + r0 * 1.9, 0, 0], [0.79, 0.049 + r0 * 1.4, 0.05 + r0 * 1.4, 0.051 + r0 * 2.2, 0, 0]], { mat: H, dir: -1, seg: lo ? 9 : 20, step: lo ? 0.13 : 0.03, col: wc, cell: wcell, hem1: lo ? 0 : 0.006, W: LW });
      if (lo) continue;
      for (const [q, x, zf, zb] of [[0.522, 0.0755, 0.069, 0.0885], [0.536, 0.0745, 0.068, 0.0875]]) { const ps = Array.from({ length: 21 }, (_, i) => { const a = i / 20 * TAU, n = Math.sin(a); return [Math.cos(a) * x, -q, -0.003 + n * (n > 0 ? zf : zb), LW(q)]; }); rod(B, ps, 0.0046, { mat: H, col: C(it.tie || GOLD), cell: 'canvas', seg: 6 }); }
      const kx = s * 0.05, kz = 0.054; knot(B, MM(H, M4(kx, -0.529, kz + 0.008, 0, s * 0.8, 0)), 0.02, LW(0.51), C(it.tie || GOLD), 4); for (const d of [-0.008, 0.01]) rod(B, [[kx + d, -0.535, kz + 0.01, LW(0.52)], [kx + d * 1.6, -0.575, kz + 0.012, LW(0.55)], [kx + d * 2, -0.612, kz + 0.008, LW(0.59)]], 0.0034, { mat: H, col: C(it.tie || GOLD), cell: 'canvas', seg: 5 });
    }
    if (lo) return;
    belt(B, it, c, cell);
  };
  Object.assign(BDECO, {
    // 무릎 · 정강이 갑 (금 테 붉은 판)
    ramGreave(B, it) { const M = bindPose().M, gold = C(0xe6ad44); for (const [s, k] of SIDES) { const H = M['hip' + k], W = K.legW(k);
      const G = grid(8, 9, (u, v) => { const q = lerp(0.71, 0.5, v), a = Math.PI / 2 + (u - 0.5) * 2.5, r = lerp(0.0655, 0.079, v); return [Math.cos(a) * r, -q, -0.004 + Math.sin(a) * r, Math.cos(a), 0, Math.sin(a), W(q)]; }); sheet(B, G, { mat: H, t: (u, v) => 0.006 + 0.005 * soft(u, v, 0.25, 0), col: (u, v, sd) => (sd || v < 0.08 || v > 0.92 || u < 0.08 || u > 0.92 ? gold : WHITE), cell: 'nyrS' });
      patch(B, (dx, dy) => { const a = Math.PI / 2 - dx / 0.082, q = 0.425 - dy; return [Math.cos(a) * 0.08, -q, 0.0 + Math.sin(a) * 0.08, Math.cos(a), 0, Math.sin(a), W(q)]; }, 0.046, { mat: H, cell: 'nyRam', t: 0.011, rim: 0.0042, nr: 4, na: 22 }); } },
    // 옆줄: 단청 띠 + 청동 테
    danStripe(B, it) { const M = bindPose().M; for (const [s, k] of SIDES) { const H = M['hip' + k], W = K.legW(k), G = grid(18, 4, (u, v) => { const q = lerp(0.505, 0.0, v), a = (u - 0.5) * 0.52, r = lerp(0.0815, 0.1075, sstep(0.5, 0.1, q)); return [s * Math.cos(a) * r, -q, Math.sin(a) * r, s * Math.cos(a), 0, Math.sin(a), W(q)]; }); sheet(B, G, { mat: H, t: () => 0.004, col: sideCol(WHITE), cell: 'nydan' }); for (const u of [0, 3]) rod(B, G.map((r) => { const p = lift(r[u], 0.004); return [p[0], p[1], p[2], p[6]]; }), 0.0024, { mat: H, col: C(0xd09a4a), cell: 'metal', seg: 4 }); } },
    // 신발: 목 단(털 · 금) · 앞코
    shoeWool(B, it) { const M = bindPose().M, c = C(it.wool === undefined ? 0xf6ece0 : it.wool); for (const [s, k] of SIDES) { const W = [[BI['knee' + k], 1]], G = grid(5, 21, (u, v) => { const a = -Math.PI / 2 + u * TAU, q = lerp(0.25, 0.19, v); return [Math.cos(a) * 0.067, -q, -0.005 + Math.sin(a) * 0.071, Math.cos(a), 0, Math.sin(a), W]; }); sheet(B, G, { mat: M['knee' + k], wrap: true, t: (u, v) => 0.004 + 0.016 * Math.sin(Math.PI * v) * (0.85 + 0.2 * Math.sin(u * 40)), col: (u, v, sd) => c3(c, sd ? 0.75 : 1), cell: 'nycurl' }); } },
    shoeBand(B, it) { const M = bindPose().M, c = C(it.band || GOLD); for (const [s, k] of SIDES) { const W = [[BI['knee' + k], 1]]; for (const [q, r] of [[0.193, 0.005], [0.214, 0.003], [0.33, 0.0036]]) { const R = q > 0.3 ? 0.0595 : 0.0695; rod(B, Array.from({ length: 19 }, (_, i) => { const a = i / 18 * TAU; return [Math.cos(a) * R, -q, -0.003 + Math.sin(a) * (R + 0.004), W]; }), r, { mat: M['knee' + k], col: c, cell: 'metal', seg: 6 }); } } },
    // 앞코 판: 발끝을 감싼 금 · 청동 코 (구름 코 / 갈라진 양 발굽)
    shoeToe(B, it) {
      const M = bindPose().M, c = C(it.toe || GOLD), hoof = it.hoof;
      for (const [s, k] of SIDES) { const Mf = M['foot' + k].clone().multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)), TW = [[BI['toe' + k], 1]];
        if (hoof) { for (const d of [-1, 1]) ellipsoid(B, { mat: Mf, c: [d * 0.0235, -0.178, -0.041], r: [0.024, 0.042, 0.031], rz: -d * 0.16, ws: 12, hs: 8, col: c, cell: 'metal', W: TW }); continue; }
        tube(B, [[0.158, 0.0505, 0.0225, 0.031, 0, -0.035], [0.18, 0.0465, 0.0195, 0.0285, 0, -0.037], [0.206, 0.0365, 0.0165, 0.0235, 0, -0.04]], { mat: Mf, dir: -1, seg: 14, step: 0.02, ex: 2.4, col: c, cell: 'metal', cap1: 0.018, hem0: 0.006, W: () => [[BI['toe' + k], 1]] });
        rod(B, [[0, -0.204, -0.034, TW, 1], [0, -0.222, -0.029, TW, 0.8], [0, -0.231, -0.016, TW, 0.62], [0, -0.228, -0.003, TW, 0.48], [0, -0.218, 0.001, TW, 0.36]], 0.0092, { mat: Mf, col: c, cell: 'metal', seg: 8 }); }
    },
  });
  // ────────────────────────────── 모자 ──────────────────────────────
  const ringAt = (line, t, off, n = 48) => { const o = [], p = new V3(); for (let i = 0; i <= n; i++) { shellAt(line, t, -Math.PI + i / n * TAU, off, p); o.push([p.x, p.y, p.z, HW]); } return o; };
  const surfH = (line, t, a, off) => { const p = new V3(); shellAt(line, t, a, off, p); return [p.x, p.y, p.z, K.hn.x, K.hn.y, K.hn.z, HW]; };
  const flatLine = (y0, y1) => (a) => lerp(y0, y1, sstep(0.3, 2.8, Math.abs(a)));
  // 갓: 낮은 이마 띠 → 곧은 통(대우) → 넓은 챙(양태 · 살짝 아래로 휨) · 구슬 갓끈 · 꼭대기 옥 장식
  HATS.gat = (B, it) => {
    const c = C(it.color), gl = C(it.trim || GOLD), y0 = 0.158, R0 = 0.098, zc = -0.004, cell = it.cell || 'nysilk';
    // 탕건(속): 머리를 감싼 검은 망 띠
    headShell(B, { line: flatLine(0.4, 0.16), cell: 'canvas', col: C(0x17161a), off: () => 0.016, t0: 0.45, RN: 5 });
    const ring = (y, r, rz = 1.08) => (a) => [Math.sin(a) * r, y, zc + Math.cos(a) * r * rz, Math.sin(a), 0, Math.cos(a), HW];
    const lathe = (L, cc, cl) => { const n = 40, b0 = B.n; L.forEach(([y, r, dk], i) => { for (let j = 0; j <= n; j++) { const a = j / n * TAU, p = ring(y, r)(a), uv = cellUV(cl, j / n, i / (L.length - 1)); B.vert(p[0], p[1], p[2], c3(cc, dk || 1), uv[0], uv[1], HW); } }); for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < n; j++) { const a = b0 + i * (n + 1) + j, b = a + n + 1; B.I.push(a, a + 1, b, a + 1, b + 1, b); } for (let i = 0; i < L.length; i++) B.seam.push([b0 + i * (n + 1), b0 + i * (n + 1) + n]); };
    // 챙 윗면 · 아랫면 · 통
    lathe([[y0 - 0.014, 0.215], [y0 - 0.01, 0.2152], [y0 - 0.002, 0.19], [y0 + 0.003, 0.15], [y0 + 0.004, R0], [y0 + 0.05, R0 - 0.005], [y0 + 0.105, R0 - 0.011], [y0 + 0.112, R0 - 0.016], [y0 + 0.113, 0.002]], c, cell);
    lathe([[y0 + 0.0, R0 - 0.004, 0.5], [y0 - 0.002, 0.15, 0.5], [y0 - 0.007, 0.19, 0.5], [y0 - 0.014, 0.215, 0.5]], C(it.under === undefined ? it.color : it.under), it.underCell || 'matte');
    const loop = (y, r, w, cc, cl = 'metal') => rod(B, Array.from({ length: 49 }, (_, i) => { const p = ring(y, r)(i / 48 * TAU); return [p[0], p[1], p[2], HW]; }), w, { col: cc, cell: cl, seg: 6 });
    loop(y0 - 0.012, 0.215, 0.0036, gl); loop(y0 + 0.11, R0 - 0.013, 0.0024, gl);
    // 통 아래 비단 띠 + 금 줄
    lathe([[y0 + 0.006, R0 + 0.003], [y0 + 0.034, R0 + 0.0005]], C(it.band || 0xa81c2a), 'nysilk'); loop(y0 + 0.007, R0 + 0.0035, 0.0022, gl); loop(y0 + 0.034, R0 + 0.001, 0.0022, gl);
    // 앞 장식: 해(또는 종) 판 · 꼭대기 옥로
    if (it.front) { patch(B, (dx, dy) => { const a = dx / R0, r = R0 - 0.004; return [Math.sin(a) * r, y0 + 0.062 + dy, zc + Math.cos(a) * r * 1.08, Math.sin(a), 0, Math.cos(a), HW]; }, 0.03, { cell: it.front, t: 0.006, rim: 0.0028, nr: 3, na: 22 }); }
    ellipsoid(B, { c: [0, y0 + 0.118, zc], r: [0.016, 0.006, 0.016], ws: 14, hs: 5, col: gl, cell: 'metal', W: HW }); ellipsoid(B, { c: [0, y0 + 0.134, zc], r: [0.0105, 0.014, 0.0105], ws: 12, hs: 8, col: C(it.gem || 0xa8ecc8), cell: 'gloss', W: HW });
    // 구슬 갓끈: 챙 밑 양옆 → 턱 아래로 늘어진 호박 · 산호 구슬
    for (let i = 0; i <= 22; i++) { const t = i / 22, a = lerp(-1, 1, t), x = a * 0.098, y = y0 - 0.008 - 0.245 * Math.pow(Math.cos(a * Math.PI / 2), 0.62), z = 0.012 + 0.112 * Math.cos(a * Math.PI / 2), big = i % 4 === 2; ellipsoid(B, { c: [x, y, z], r: big ? [0.0078, 0.0078, 0.0078] : [0.0052, 0.0052, 0.0052], ws: 8, hs: 6, col: big ? C(it.bead || 0xf0a030) : C(i % 2 ? 0x2a1a10 : 0xd8343a), cell: 'gloss', W: HW }); }
  };
  // 전립: 둥근 털벙거지 + 넓은 챙(밑면 단청) · 청동 테 · 공작 깃 · 붉은 상모 · 옆에 매단 종
  HATS.jeonrip = (B, it) => {
    const c = C(it.color), bz = C(it.trim || 0xd09a4a), line = flatLine(0.46, 0.2), cell = it.cell || 'fleece';
    const o = { line, cell, col: c, off: (t) => 0.03 + 0.016 * Math.sin(Math.PI * Math.min(1, t * 1.15)), shape: (v, t) => { v.y += 0.014 * Math.max(0, 1 - t / 0.5); } };
    headShell(B, o); brim(B, o, -Math.PI, Math.PI, 48, () => 0.088, (f, a) => 0.12 * f * f - 0.3 * f * Math.pow(Math.abs(Math.sin(a)), 3) * f, c, cell, 0.004);
    brim(B, { line, off: (t) => o.off(t) - 0.001, shape: (v, t, a) => { o.shape(v, t); v.y -= 0.0062; } }, -Math.PI, Math.PI, 48, () => 0.084, (f, a) => 0.12 * f * f - 0.3 * f * Math.pow(Math.abs(Math.sin(a)), 3) * f, WHITE, it.under || 'nydan', 0.0015);
    const P = new V3(), rim = []; for (let i = 0; i <= 64; i++) { const a = -Math.PI + i / 64 * TAU; K.shellEdge(o, a, P); const dr = 0.12 - 0.3 * Math.pow(Math.abs(Math.sin(a)), 3); rim.push([P.x + Math.sin(a) * 0.088, P.y - dr * 0.088, P.z + Math.cos(a) * 0.088, HW]); } rod(B, rim, 0.0044, { col: bz, cell: 'metal', seg: 6 });
    headShell(B, { line: (a) => line(a) + 0.005, cell: it.bandCell || 'nydan', col: WHITE, off: (t) => o.off(t) + 0.003, t0: 0.84, RN: 2 }); rod(B, ringAt(line, 0.835, 0.0405), 0.003, { col: bz, cell: 'metal', seg: 5 });
    const f = surfH(line, 0.9, 0, 0.036); patch(B, (dx, dy) => surfH(line, 0.86 - dy * 6, dx * 9, 0.036), 0.024, { cell: it.front || 'nyBell', t: 0.006, rim: 0.003, nr: 3, na: 20, rimCol: bz });
    const top = surfH(line, 0.0, 0, 0.044); ellipsoid(B, { c: [top[0], top[1] + 0.002, top[2]], r: [0.013, 0.01, 0.013], ws: 12, hs: 6, col: bz, cell: 'metal', W: HW });
    // 붉은 상모: 꼭지에서 사방으로 흘러내린 짧은 실 (겹으로)
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU + (k % 2) * 0.1, L = k % 2 ? 0.046 : 0.056, x = Math.cos(a), z = Math.sin(a); rod(B, [[top[0], top[1] + 0.006, top[2], HW, 1], [top[0] + x * L * 0.45, top[1] + 0.008, top[2] + z * L * 0.45, HW, 1.1], [top[0] + x * L * 0.85, top[1] - 0.004, top[2] + z * L * 0.85, HW, 1], [top[0] + x * L, top[1] - 0.016, top[2] + z * L, HW, 0.4]], 0.0052, { col: C(k % 2 ? 0xd8343a : 0xa81a22), cell: 'fleece', seg: 5 }); }
    // 공작 깃 셋: 꼭지에서 뒤로 누워 챙 너머로 늘어짐 — 가는 대 + 깃가지 판(끝으로 갈수록 넓게) + 눈 무늬
    for (const k of [0, -1, 1]) {
      const L = k ? 0.27 : 0.31, yaw = k * 0.34, sy = Math.sin(yaw), cy2 = Math.cos(yaw), pt = (t) => { const d = L * t, h = 0.01 + 0.034 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.62) - 0.125 * t * t; return [top[0] + sy * -d, top[1] + h, top[2] - cy2 * d]; };
      const wd = (t) => 0.003 + 0.0245 * Math.pow(Math.sin(Math.PI * clamp((t - 0.12) / 0.9, 0, 1)), 0.8) * (0.45 + 0.55 * t), G = grid(13, 7, (u, v) => { const q = pt(v), q2 = pt(Math.min(1, v + 0.02)), q1 = pt(Math.max(0, v - 0.02)), x = (u - 0.5) * 2 * wd(v) * (1 + 0.1 * Math.sin(v * 40)); _a.set(q2[0] - q1[0], q2[1] - q1[1], q2[2] - q1[2]).normalize(); _b.set(cy2, 0, -sy); _n.crossVectors(_a, _b).normalize(); const nn = _n.y < 0 ? -1 : 1, w = 0.006 * Math.pow(Math.abs(u - 0.5) * 2, 2); return [q[0] + cy2 * x, q[1] - w, q[2] - sy * x, _n.x * nn, _n.y * nn, _n.z * nn, HW]; });
      const fc = (u, v) => { const du = (u - 0.5) * 2 * wd(v) / 0.021, dv = (v - 0.8) / 0.115, r = Math.hypot(du, dv); return r < 0.34 ? C(0x1a2a8a) : r < 0.6 ? C(0x2fa8c8) : r < 0.86 ? C(0xd9a23c) : C(Math.abs(u - 0.5) < 0.1 ? 0xbfae5a : 0x2f8f5c, 0.75 + 0.35 * Math.abs(Math.sin(v * 46))); };
      cloth(B, G, { t: 0.0016, out: { cell: 'nysilk', col: fc }, edge: C(0x1f6a44), edgeCell: 'matte' });
      rod(B, Array.from({ length: 9 }, (_, i) => { const q = pt(i / 8 * 0.94); return [q[0], q[1] + 0.0022, q[2], HW, 1 - i * 0.07]; }), 0.0024, { col: C(0xe0cf90), cell: 'matte', seg: 5 });
      const e = pt(0.8), m = new THREE.Matrix4(); { const q2 = pt(0.84), q1 = pt(0.76); _a.set(q2[0] - q1[0], q2[1] - q1[1], q2[2] - q1[2]).normalize(); _b.set(cy2, 0, -sy); _n.crossVectors(_b, _a).normalize(); if (_n.y < 0) _n.negate(); m.makeBasis(_b.clone(), _n.clone(), _a.clone()); m.setPosition(e[0], e[1] + 0.001, e[2]); }
      for (const [r, cc, d] of [[1, 0xd9a23c, 0.0012], [0.74, 0x2fa8c8, 0.0024], [0.46, 0x1a1f6a, 0.0036]]) ellipsoid(B, { mat: m, c: [0, d, 0], r: [0.0155 * r, 0.0024, 0.023 * r], ws: 14, hs: 4, col: C(cc), cell: 'gloss', W: HW });
    }
    const sR = rim[16], sL = rim[48]; for (const q of [sR, sL]) { rod(B, [[q[0] * 0.97, q[1], q[2], HW], [q[0] * 0.97, q[1] - 0.02, q[2], HW]], 0.0018, { col: C(0xa81c2a), cell: 'canvas', seg: 4 }); bell(B, M4(q[0] * 0.97, q[1] - 0.022, q[2]), 0.032, HW, { seg: 12 }); tassel(B, null, q[0] * 0.97, q[1] - 0.058, q[2], 0.05, HW, C(0xc2242c), bz); }
  };
  // 해돋이 금관: 이마 띠 + 솟은 빛살 가지 일곱(가지마다 곡옥 · 영락) · 앞 가운데 떠오르는 해 · 옆에 늘어진 드리개
  HATS.suncrown = (B, it) => {
    const g = C(0xf6c552), g2 = C(0xffe29a), line = flatLine(0.44, 0.22);
    // 속: 남색 비단 두건
    headShell(B, { line: flatLine(0.4, 0.16), cell: 'nysilk', col: C(0x1a2262), off: (t) => 0.018 + 0.004 * (1 - t), RN: 10 });
    headShell(B, { line, cell: 'nygold', col: WHITE, off: () => 0.027, t0: 0.72, RN: 3, AN: 48 }); for (const t of [0.72, 1]) rod(B, ringAt(line, t, 0.0275), 0.0034, { col: g2, cell: 'metal', seg: 6 });
    for (let k = 0; k < 16; k++) { const q = surfH(line, 0.86, k / 16 * TAU, 0.0285); ellipsoid(B, { mat: facing(q), c: [0, 0, 0.002], r: [0.0052, 0.0052, 0.003], ws: 8, hs: 4, col: C(k % 2 ? 0xc2242c : 0x6ad8a8), cell: 'gloss', W: HW }); }
    const ray = (h, w) => [[-w, 0], [-w * 0.72, h * 0.34], [-w * 1.55, h * 0.4], [-w * 0.62, h * 0.52], [-w * 1.15, h * 0.66], [-w * 0.44, h * 0.74], [0, h], [w * 0.44, h * 0.74], [w * 1.15, h * 0.66], [w * 0.62, h * 0.52], [w * 1.55, h * 0.4], [w * 0.72, h * 0.34], [w, 0]];
    for (let k = -3; k <= 3; k++) { const a = k * 0.46, h = [0.15, 0.112, 0.094, 0.07][Math.abs(k)], q = surfH(line, 0.76, a, 0.0285), m = MM(M4(q[0], q[1], q[2], 0, a, 0), M4(0, 0, 0, 0.14, 0, 0)); plate(B, ray(h, 0.0115), 0.003, { mat: m, col: g, W: HW }); plate(B, ray(h * 0.84, 0.0062).map((p) => [p[0], p[1] + h * 0.04]), 0.0052, { mat: m, col: g2, W: HW });
      for (const f of [0.4, 0.66]) for (const s of [-1, 1]) { const x = s * 0.0115 * (f < 0.5 ? 1.4 : 1.05), y = h * f - 0.006; ellipsoid(B, { mat: m, c: [x, y, 0.0045], r: [0.0032, 0.0048, 0.0022], ws: 7, hs: 4, col: C(f < 0.5 ? 0x5fd0a0 : 0xffe29a), cell: 'gloss', W: HW }); }
      ellipsoid(B, { mat: m, c: [0, h * 1.0, 0], r: [0.0062, 0.0062, 0.0062], ws: 9, hs: 6, col: C(k ? 0xffe29a : 0xff8a4a), cell: 'gloss', W: HW }); }
    // 앞 해: 붉은 알 + 금 빛살 고리 (은은히 빛남)
    const q = surfH(line, 0.84, 0, 0.033), m = facing(q); plate(B, starPts(0.04, 0.025, 14), 0.0035, { mat: MM(m, M4(0, 0.004, 0.0)), col: g, W: HW }); plate(B, starPts(0.032, 0.021, 14, Math.PI / 2 + 0.22), 0.0035, { mat: MM(m, M4(0, 0.004, 0.0032)), col: g2, W: HW }); ellipsoid(B, { mat: m, c: [0, 0.004, 0.0055], r: [0.0185, 0.0185, 0.006], ws: 18, hs: 6, col: C(0xe23a20), cell: 'gloss', W: HW }); ellipsoid(B, Object.assign({ mat: m, c: [0, 0.004, 0.009], r: [0.0125, 0.0125, 0.0042], ws: 14, hs: 5, W: HW }, lampC('orange')));
    // 드리개: 양옆 금 사슬 · 곡옥
    for (const s of [1, -1]) for (const [d, n] of [[0, 9], [0.2, 7]]) { const p = surfH(line, 0.98, s * (1.42 + d), 0.03); for (let i = 0; i < n; i++) { const y = p[1] - 0.006 - i * 0.0125, x = p[0] + s * 0.004; ellipsoid(B, { c: [x, y, p[2]], r: i % 2 ? [0.0044, 0.0052, 0.0016] : [0.0026, 0.005, 0.0026], ws: 7, hs: 4, col: i % 2 ? g2 : g, cell: 'metal', W: HW }); } const yE = p[1] - 0.006 - n * 0.0125; ellipsoid(B, { c: [p[0] + s * 0.004, yE - 0.002, p[2]], r: [0.0058, 0.0098, 0.004], rz: 0.4, ws: 9, hs: 6, col: C(0x4fc894), cell: 'gloss', W: HW }); }
  };
  // 붉은 양 투구: 옻칠 둥근 투구 + 금 능선 넷 · 이마 양 머리 판 · 크게 말린 금뿔 · 붉은 상모 · 뒤 드림(찰갑 + 양털)
  HATS.ramhelm = (B, it) => {
    const g = C(0xe6ad44), g2 = C(0xffe09a), line = (a) => { const t = Math.abs(a); return t < 0.9 ? 0.42 : lerp(0.42, -0.02, sstep(0.9, 1.9, t)); }, off = (t) => 0.026 + 0.01 * Math.sin(Math.PI * Math.min(1, t * 1.1));
    headShell(B, { line, cell: 'nyrT', col: WHITE, off, shape: (v, t) => { v.y += 0.016 * Math.pow(Math.max(0, 1 - t / 0.55), 2); }, AN: 48, RN: 12 });
    headShell(B, { line, cell: 'nygold', col: WHITE, off: (t) => off(t) + 0.004, t0: 0.86, RN: 2, AN: 48 }); for (const t of [0.855, 1]) rod(B, ringAt(line, t, off(t) + 0.005), 0.0036, { col: g2, cell: 'metal', seg: 6 });
    for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const ps = []; for (let i = 0; i <= 12; i++) { const t = lerp(0.84, 0.03, i / 12), p = surfH(line, t, a, off(t) + 0.002); ps.push([p[0], p[1] + 0.016 * Math.pow(Math.max(0, 1 - t / 0.55), 2), p[2], HW, 1.1 - 0.4 * i / 12]); } rod(B, ps, 0.0058, { col: g, cell: 'metal', seg: 7 }); for (let i = 1; i < 12; i += 3) ellipsoid(B, { c: [ps[i][0], ps[i][1], ps[i][2]], r: [0.0085, 0.0085, 0.0085], ws: 8, hs: 6, col: g2, cell: 'metal', W: HW }); }
    patch(B, (dx, dy) => surfH(line, 0.84 - dy * 5.6, dx * 8.5, off(0.84) + 0.006), 0.031, { cell: 'nyRam', t: 0.007, rim: 0.0036, nr: 4, na: 24 });
    const ty = 0.072 + 0.121 + off(0) + 0.016; tube(B, [[0, 0.019, 0.019, 0.019], [0.01, 0.013, 0.013, 0.013], [0.022, 0.0075, 0.0075, 0.0075], [0.05, 0.004, 0.004, 0.004]], { mat: M4(0, ty - 0.004, -0.002), dir: 1, seg: 12, step: 0.008, col: g, cell: 'metal', cap1: 0.006, W: () => [[BI.head, 1]] });
    for (let k = 0; k < 7; k++) tassel(B, MM(M4(0, ty + 0.022, -0.002, 0, k / 7 * TAU, 0), M4(0, 0, 0.004, -0.62, 0, 0)), 0, 0, 0, 0.066, HW, C(k % 2 ? 0xd8343a : 0xb41c24), g);
    for (const s of [1, -1]) horn(B, s, { c: [0.104, 0.126, -0.03], R: 0.092, r: 0.03, out: 0.098, inset: 0.05, turn: 1.34, a0: 0.8, n: 42, seg: 12, col2: C(0xa8701e) }, HW, g);
    // 뒤 · 옆 드림
    const G = grid(6, 25, (u, v) => { const a = lerp(1.25, TAU - 1.25, u), y = lerp(-0.03, 0.082, v), r = lerp(0.122, 0.104, v); return [Math.sin(a) * r, y, -0.004 + Math.cos(a) * r * 1.1, Math.sin(a), 0, Math.cos(a), y < 0.03 ? [[BI.head, 1]] : HW]; }); cloth(B, G, { t: 0.005, out: { cell: 'nyrS', col: WHITE, uv: (u, v) => [u, 0.17 + v * 0.8] }, in: { cell: 'leather', col: C(0x3a0c0e) }, edge: g, edgeCell: 'metal' });
    sheet(B, grid(4, 31, (u, v) => { const a = lerp(1.2, TAU - 1.2, u), y = lerp(-0.045, -0.018, v), r = 0.122; return [Math.sin(a) * r, y, -0.004 + Math.cos(a) * r * 1.1, Math.sin(a), 0, Math.cos(a), HW]; }), { t: (u, v) => 0.006 + 0.01 * Math.sin(Math.PI * v) * (0.85 + 0.2 * Math.sin(u * 70)), col: (u, v, sd) => C(0xd6363a, sd ? 0.7 : 1), cell: 'nycurl' });
  };
  // 말린 뿔 머리띠: 양털 띠 + 작은 상아빛 뿔 + 처진 귀 + 홍매 한 송이
  HATS.ramhorn = (B, it) => {
    const ac = C(it.color), band = []; for (let i = 0; i <= 24; i++) { const th = lerp(-1.3, 1.3, i / 24); band.push([Math.sin(th) * 0.091, 0.072 + Math.cos(th) * 0.146, 0.006, HW, 1 + 0.12 * Math.sin(i * 2.4)]); } rod(B, band, 0.0165, { col: C(it.band || 0xf6ece0), cell: 'nycurl', seg: 9 });
    for (const s of [1, -1]) { horn(B, s, { c: [0.083, 0.158, -0.012], R: 0.052, r: 0.0178, out: 0.062, inset: 0.03, turn: 1.25, a0: 0.9, n: 34, seg: 10, cell: it.hornCell || 'leather', col2: C(it.color, 0.74) }, HW, ac); ellipsoid(B, { c: [s * 0.112, 0.098, 0.012], r: [0.028, 0.0125, 0.008], rz: -s * 0.55, ry: s * 0.4, ws: 12, hs: 7, col: C(it.band || 0xf6ece0), cell: 'nycurl', W: HW }); ellipsoid(B, { c: [s * 0.113, 0.0965, 0.0175], r: [0.018, 0.0072, 0.0045], rz: -s * 0.55, ry: s * 0.4, ws: 10, hs: 5, col: C(0xf0a0a0), cell: 'fleece', W: HW }); }
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; ellipsoid(B, { c: [-0.04 + Math.sin(a) * 0.0105, 0.214 + Math.cos(a) * 0.0105, 0.016], r: [0.0072, 0.0072, 0.0035], ws: 8, hs: 5, col: C(0xd8343a), cell: 'nysilk', W: HW }); } ellipsoid(B, { c: [-0.04, 0.214, 0.02], r: [0.0045, 0.0045, 0.0035], ws: 7, hs: 4, col: C(GOLD), cell: 'metal', W: HW });
  };
  // 조바위(까치): 귀를 덮는 겨울 모자 + 이마 구슬 · 뒤 술
  HATS.jobawi = (B, it) => {
    const c = C(it.color), line = (a) => { const t = Math.abs(a); return t < 0.55 ? 0.5 : t < 1.5 ? lerp(0.5, -0.32, sstep(0.55, 1.35, t)) : lerp(-0.32, 0.02, sstep(1.5, 2.6, t)); }, off = (t) => 0.021 + 0.01 * Math.sin(Math.PI * Math.min(1, t * 1.2));
    headShell(B, { line, cell: it.cell || 'nysilk', col: c, off, RN: 12, AN: 48 }); headShell(B, { line, cell: 'fleece', col: C(it.fur || 0xf6f1e6), off: (t) => off(t) + 0.004 + 0.007 * Math.sin(Math.PI * clamp((t - 0.88) / 0.12, 0, 1)), t0: 0.88, RN: 4, AN: 48 });
    const q = surfH(line, 0.8, 0, off(0.8) + 0.002), m = facing(q); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; ellipsoid(B, { mat: m, c: [Math.sin(a) * 0.011, Math.cos(a) * 0.011, 0.003], r: [0.0075, 0.0075, 0.0035], ws: 8, hs: 5, col: C(0xd8343a), cell: 'nysilk', W: HW }); } ellipsoid(B, { mat: m, c: [0, 0, 0.005], r: [0.005, 0.005, 0.004], ws: 8, hs: 5, col: C(GOLD), cell: 'metal', W: HW });
    const t = surfH(line, 0.02, 0, off(0.02)); knot(B, M4(t[0], t[1] + 0.012, t[2]), 0.017, HW, C(0xd8343a), 5); tassel(B, M4(t[0], t[1], t[2] - 0.01, 0.9, 0, 0), 0, 0, 0, 0.07, HW, C(0xd8343a));
  };
  return { PAINT };
})();
