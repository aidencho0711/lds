// ============================================================
// 10_lobbies_neon.js — 로비 화면 「네온 옥상」 (v30 · 로비 상자 · 슈퍼레어)
//  · 비 오는 밤, 도시 높은 곳의 옥상: 젖은 바닥(네온 빛이 번져 비침) · 난간 · 실외기(팬이 돎) · 물탱크 · 계단실 · 배관·환기구
//  · 뒤로 밤 도시: 불 켜진 창문 텍스처의 빌딩 숲 3겹(가까이·중간·멀리 — 안개로 흐려짐, 한 메시로 합침) · 항공 장애등이 깜빡이는 첨탑
//    · 하늘을 훑는 탐조등 · 도시 불빛 안개 · 낮게 깔린 구름
//  · 네온 간판(지어낸 말): 「보급소」(세로·글자 하나가 자주 나감) · 「24시 야식」 · 「별빛 노래방」 — 지직거리다 가끔 깜빡임 · 바닥 물웅덩이에 비친 빛 줄기
//  · 오른쪽 뒤(주인공 자리): 홀로그램 전광판 — 4장면이 위로 넘어가며 글리치(가로 줄 밀림·색 번짐·주사선) · 빛이 비와 바닥을 물들임
//  · 빗줄기(선 900개) · 바닥 물튀김(점) · 깜빡이는 드론 2대(하나는 탐조등)
//  · 빛: PointLight 2개(자홍·청록 — 젖은 바닥 반사와 캐릭터 윤곽) · 나머지는 모두 발광 재질·더하기 빛
// ============================================================
LOBBIES.neon.desc = '비 내리는 밤 옥상 · 네온 간판 · 홀로그램 전광판 · 드론';
const NeonLobby = (() => {
  const CY = 0x2ae8ff, MG = 0xff3ad0, VI = 0x9a5cff;
  const add = THREE.AdditiveBlending;
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const tex = (c, rep) => { const t = new THREE.CanvasTexture(c); if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } return t; };
  const glowMat = (col, o = 1) => new THREE.SpriteMaterial({ map: LobbyArt.glowTex(), color: col, transparent: true, opacity: o, depthWrite: false, blending: add });
  const hexCss = (h) => '#' + h.toString(16).padStart(6, '0');

  // ---------- 텍스처 (모두 캔버스) ----------
  // 빌딩 창문: 16칸 × 20층 (한 칸 = 폭 2m · 높이 3m) · 왼쪽 아래 모서리는 어두운 벽(옥상 면) · 오른쪽 위 모서리는 흰 칸(빛 띠)
  function windowTex(R) {
    const c = cv(512, 512), g = c.getContext('2d'); g.fillStyle = '#07060d'; g.fillRect(0, 0, 512, 512);
    const L = ['#ffd9a0', '#ffe8c8', '#bfe6ff', '#9fd0ff', '#ff9ae6', '#7af0ff', '#c8b0ff'];
    for (let r = 0; r < 20; r++) {
      g.fillStyle = 'rgba(40,30,70,0.5)'; g.fillRect(0, r * 25.6 + 23, 512, 1.5);   // 층 사이 띠
      const rowLit = R() < 0.15 ? 0.85 : R() < 0.3 ? 0.05 : 0.38;   // 층마다 불 켜진 정도가 다름 (한 층이 통째로 켜진 사무실 · 꺼진 층)
      for (let k = 0; k < 16; k++) {
        const x = k * 32 + 6, y = r * 25.6 + 5; if (R() < rowLit) { const col = R() < 0.88 ? L[(R() * 4) | 0] : L[4 + ((R() * 3) | 0)]; g.globalAlpha = 0.3 + R() * 0.6; g.fillStyle = col; g.fillRect(x, y, 20, 14); g.globalAlpha = 1; if (R() < 0.4) { g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x + R() * 12, y, 3 + R() * 6, 14); } }   // 블라인드·사람 그림자
        else { g.fillStyle = 'rgba(18,20,38,0.55)'; g.fillRect(x, y, 20, 14); }
      }
    }
    g.fillStyle = '#07060d'; g.fillRect(0, 502, 10, 10); g.fillStyle = '#fff'; g.fillRect(502, 0, 10, 10);
    const t = tex(c, true); t.anisotropy = 4; return t;
  }
  // 네온 글자: 색 빛 번짐 두 번 + 하얀 심 (투명 바탕 — 더하기 빛으로 붙임)
  function neonText(g, s, x, y, size, col, font = '900 ') {
    g.font = font + size + 'px "Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = col; g.fillStyle = col; g.shadowBlur = size * 0.45; g.fillText(s, x, y); g.shadowBlur = size * 0.2; g.fillText(s, x, y);
    g.shadowBlur = 0; g.globalAlpha = 0.6; g.fillStyle = '#fff'; g.fillText(s, x, y); g.globalAlpha = 1;
  }
  // 간판 테두리 네온 관 (둥근 사각형)
  function neonFrame(g, x, y, w, h, r, col, lw = 5) { g.save(); g.strokeStyle = col; g.shadowColor = col; g.shadowBlur = 14; g.lineWidth = lw; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.stroke(); g.shadowBlur = 0; g.globalAlpha = 0.5; g.strokeStyle = '#fff'; g.lineWidth = lw * 0.35; g.stroke(); g.restore(); }
  // 바닥 물웅덩이 반사 줄기: 위(멀리)는 밝고 아래로 흐려짐 · 가로로 물결
  function streakTex() {
    const c = cv(64, 256), g = c.getContext('2d'), R = mulberry32(77);
    for (let y = 0; y < 256; y++) { const v = y / 255, a = Math.pow(1 - v, 1.4) * (0.55 + 0.45 * R()), wob = Math.sin(y * 0.35) * 6 + (R() - 0.5) * 8, wd = 10 + 14 * (1 - v) + R() * 6; const gr = g.createLinearGradient(32 + wob - wd, 0, 32 + wob + wd, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,' + a.toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, y, 64, 1); }
    return tex(c);
  }
  // 옥상 바닥: 젖은 콘크리트 판 · 이음매 · 얼룩 · 노란 경계선 / 거칠기: 물웅덩이는 매끈(반들거림)
  function floorTex() {
    const R = mulberry32(31), c = cv(512, 512), g = c.getContext('2d'); g.fillStyle = '#1a1822'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) { const v = 18 + R() * 22; g.fillStyle = `rgba(${v},${v - 2},${v + 8},0.35)`; g.fillRect(R() * 512, R() * 512, 2 + R() * 10, 2 + R() * 10); }
    for (let i = 0; i < 26; i++) { const x = R() * 512, y = R() * 512, r = 10 + R() * 50, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(6,5,12,0.55)'); gr.addColorStop(1, 'rgba(6,5,12,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    g.strokeStyle = 'rgba(5,4,10,0.9)'; g.lineWidth = 3; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * 128, 0); g.lineTo(k * 128, 512); g.stroke(); g.beginPath(); g.moveTo(0, k * 128); g.lineTo(512, k * 128); g.stroke(); }
    const r = cv(512, 512), q = r.getContext('2d'); q.fillStyle = '#b4b4b4'; q.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 18; i++) { const x = R() * 512, y = R() * 512, rx = 25 + R() * 80, ry = 12 + R() * 40, a = R() * TAU; q.save(); q.translate(x, y); q.rotate(a); const gr = q.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, 'rgba(18,18,18,1)'); gr.addColorStop(0.75, 'rgba(30,30,30,0.9)'); gr.addColorStop(1, 'rgba(180,180,180,0)'); q.scale(1, ry / rx); q.fillStyle = gr; q.beginPath(); q.arc(0, 0, rx, 0, TAU); q.fill(); q.restore(); g.save(); g.translate(x, y); g.rotate(a); g.scale(1, ry / rx); g.fillStyle = 'rgba(8,6,16,0.5)'; g.beginPath(); g.arc(0, 0, rx * 0.8, 0, TAU); g.fill(); g.restore(); }
    const A = tex(c, true), B = tex(r, true); A.repeat.set(2, 2); B.repeat.set(2, 2); A.anisotropy = B.anisotropy = 4; return [A, B];
  }
  // 낮은 구름: 부드러운 덩어리 (가장자리는 투명)
  function cloudTex() {
    const c = cv(256, 256), g = c.getContext('2d'), R = mulberry32(5);
    for (let i = 0; i < 140; i++) { const x = 20 + R() * 216, y = 20 + R() * 216, d = Math.hypot(x - 128, y - 128) / 128, r = 10 + R() * 30, a = 0.16 * Math.max(0, 1 - d); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,255,255,${a.toFixed(3)})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    return tex(c);
  }
  // 세로 그라데이션 (빛 안개·탐조등): 아래 밝음 → 위 투명 · rev: 뒤집음 (원뿔은 꼭짓점 쪽이 v=1 — 빛이 나오는 쪽을 밝게)
  function fadeTex(rad, rev) { const c = cv(64, 128), g = c.getContext('2d'); if (rad) { const gr = g.createRadialGradient(32, 128, 0, 32, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; } else { const gr = g.createLinearGradient(0, 128, 0, 0); gr.addColorStop(rev ? 1 : 0, 'rgba(255,255,255,1)'); gr.addColorStop(rev ? 0 : 1, 'rgba(255,255,255,0)'); g.fillStyle = gr; } g.fillRect(0, 0, 64, 128); return tex(c); }

  // ---------- 홀로그램 전광판 화면 (512×256 장면 4장을 세로로 쌓은 한 장) ----------
  const SLIDE_COL = [MG, 0xffb84a, CY, VI];
  function billboardTex() {
    const c = cv(512, 1024), g = c.getContext('2d'), R = mulberry32(13);
    const bg = (j, a, b) => { const gr = g.createLinearGradient(0, j * 256, 512, j * 256 + 256); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, j * 256, 512, 256); g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 1; for (let x = 0; x < 512; x += 24) { g.beginPath(); g.moveTo(x, j * 256); g.lineTo(x, j * 256 + 256); g.stroke(); } for (let y = 0; y < 256; y += 24) { g.beginPath(); g.moveTo(0, j * 256 + y); g.lineTo(512, j * 256 + y); g.stroke(); } };
    const txt = (s, x, y, size, col, al = 'center', font = '900 ') => { g.font = font + size + 'px "Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif'; g.textAlign = al; g.textBaseline = 'middle'; g.shadowColor = col; g.shadowBlur = size * 0.35; g.fillStyle = col; g.fillText(s, x, y); g.shadowBlur = 0; };
    const corner = (j, col) => { g.strokeStyle = col; g.lineWidth = 4; const y0 = j * 256; for (const [x, y, sx, sy] of [[10, y0 + 10, 1, 1], [502, y0 + 10, -1, 1], [10, y0 + 246, 1, -1], [502, y0 + 246, -1, -1]]) { g.beginPath(); g.moveTo(x + sx * 30, y); g.lineTo(x, y); g.lineTo(x, y + sy * 30); g.stroke(); } };
    // 1 — 「라스트 드롭」 + 낙하산 보급 상자
    bg(0, '#1a0630', '#06021a'); corner(0, '#ff3ad0');
    { const x = 92, y = 118; g.strokeStyle = '#ff7ae0'; g.shadowColor = '#ff3ad0'; g.shadowBlur = 12; g.lineWidth = 4; g.beginPath(); g.arc(x, y - 18, 52, Math.PI, 0); g.stroke(); for (const k of [-52, -26, 0, 26, 52]) { g.beginPath(); g.moveTo(x + k, y - 18); g.lineTo(x, y + 52); g.stroke(); } g.fillStyle = '#ffb84a'; g.shadowColor = '#ffb84a'; g.fillRect(x - 22, y + 48, 44, 36); g.shadowBlur = 0; g.strokeStyle = '#6a3a10'; g.lineWidth = 3; g.strokeRect(x - 22, y + 48, 44, 36); g.beginPath(); g.moveTo(x - 22, y + 66); g.lineTo(x + 22, y + 66); g.stroke(); }
    { g.font = '900 74px "Malgun Gothic","Apple SD Gothic Neo",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const gr = g.createLinearGradient(170, 0, 500, 0); gr.addColorStop(0, '#5ff4ff'); gr.addColorStop(1, '#ff4ad8'); g.shadowColor = '#ff3ad0'; g.shadowBlur = 24; g.fillStyle = gr; g.fillText('라스트 드롭', 330, 104); g.shadowBlur = 0; g.fillText('라스트 드롭', 330, 104); }
    txt('LAST DROP ROYALE', 330, 160, 24, '#e8d8ff', 'center', '700 '); txt('오늘 밤 · 마지막 한 명이 남을 때까지', 330, 200, 20, '#ff9ae6', 'center', '700 ');
    // 2 — 「보급 상자 낙하 중」 + 카운트다운
    bg(1, '#241002', '#0a0418'); corner(1, '#ffb84a');
    { const x = 400, y = 256 + 130; g.fillStyle = '#ffb84a'; g.shadowColor = '#ffb84a'; g.shadowBlur = 20; g.fillRect(x - 62, y - 50, 124, 100); g.shadowBlur = 0; g.fillStyle = '#7a4210'; g.fillRect(x - 62, y - 8, 124, 16); g.fillRect(x - 8, y - 50, 16, 100); g.strokeStyle = '#3a1e06'; g.lineWidth = 4; g.strokeRect(x - 62, y - 50, 124, 100); for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(255,184,74,' + (0.5 - i * 0.08) + ')'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 50 + i * 20, y - 70 - i * 4); g.lineTo(x - 50 + i * 20, y - 120); g.stroke(); } }
    txt('보급 상자', 40, 256 + 70, 60, '#ffd28a', 'left'); txt('낙하 중', 40, 256 + 130, 44, '#ff9ae6', 'left'); txt('00:24', 40, 256 + 200, 54, '#5ff4ff', 'left', '700 ');
    // 3 — 「자기장 경보」 + 좁혀지는 원
    bg(2, '#021a2a', '#08021a'); corner(2, '#2ae8ff');
    for (let i = 0; i < 5; i++) { g.strokeStyle = `rgba(42,232,255,${0.95 - i * 0.17})`; g.shadowColor = '#2ae8ff'; g.shadowBlur = 10; g.lineWidth = i ? 2 : 5; g.setLineDash(i ? [8, 6] : []); g.beginPath(); g.arc(110, 512 + 128, 26 + i * 20, 0, TAU); g.stroke(); } g.setLineDash([]); g.shadowBlur = 0;
    g.fillStyle = '#ff3ad0'; g.beginPath(); g.arc(122, 512 + 118, 7, 0, TAU); g.fill();
    txt('자기장 경보', 340, 512 + 92, 64, '#7af6ff'); txt('안전 구역으로 이동하세요', 340, 512 + 156, 26, '#e8d8ff', 'center', '700 '); txt('3단계 · 남은 시간 01:30', 340, 512 + 198, 22, '#ff9ae6', 'center', '700 ');
    // 4 — 「네온 옥상」 + 작은 스카이라인
    bg(3, '#12052e', '#030212'); corner(3, '#9a5cff');
    { const y0 = 768 + 256; let x = 0; while (x < 512) { const w = 18 + R() * 30, h = 30 + R() * 70; g.fillStyle = '#1c0f3a'; g.fillRect(x, y0 - h, w - 3, h); g.fillStyle = 'rgba(255,214,150,0.8)'; for (let yy = y0 - h + 6; yy < y0 - 6; yy += 9) for (let xx = x + 3; xx < x + w - 6; xx += 7) if (R() < 0.35) g.fillRect(xx, yy, 3, 4); x += w; } }
    txt('네온 옥상', 256, 768 + 88, 82, '#c9a8ff'); txt('N E O N   R O O F T O P', 256, 768 + 150, 22, '#5ff4ff', 'center', '700 ');
    return tex(c);
  }
  // 전광판 셰이더: 장면 넘김(위로 밀림) · 글리치(가로 줄 밀림 + 색 번짐) · 주사선 · 내려가는 밝은 띠 · 가장자리 어둡게
  const BB_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const BB_FS = [
    'uniform sampler2D map; uniform float t, gk, sl, br; varying vec2 vUv;',
    'float h(float n){ return fract(sin(n) * 43758.5453); }',
    'vec3 slide(float j, vec2 p){ j = mod(j, 4.0); p.y = clamp(p.y, 0.004, 0.996); return texture2D(map, vec2(p.x, 1.0 - (j + 1.0 - p.y) * 0.25)).rgb; }',
    'vec3 pick(vec2 p){ float k = fract(sl), j = floor(sl); float y = p.y - k; return y >= 0.0 ? slide(j, vec2(p.x, y)) : slide(j + 1.0, vec2(p.x, y + 1.0)); }',
    'void main(){ vec2 p = vUv; float row = floor(p.y * 36.0), g = gk * step(0.55, h(row + floor(t * 24.0)));',
    ' p.x += g * (h(row * 1.7 + floor(t * 30.0)) - 0.5) * 0.18; float ca = 0.003 + gk * 0.018;',
    ' vec3 c = vec3(pick(p + vec2(ca, 0.0)).r, pick(p).g, pick(p - vec2(ca, 0.0)).b);',
    ' c *= 0.82 + 0.18 * sin(vUv.y * 420.0 + t * 8.0); float band = fract(t * 0.23); c += 0.18 * smoothstep(0.06, 0.0, abs(vUv.y - 1.0 + band));',
    ' vec2 e = abs(vUv - 0.5) * 2.0; c *= 1.0 - 0.35 * pow(max(e.x, e.y), 6.0); c += g * 0.12 * vec3(0.4, 0.9, 1.0);',
    ' gl_FragColor = vec4(c * br, 1.0); }',
  ].join('\n');

  // ---------- 빌딩 숲: 상자들을 한 BufferGeometry 로 (창문 uv 는 실제 크기 기준 — 창문 크기가 모두 같음) ----------
  function skyline(R, lights) {
    const P = [], U = [], C = [], I = []; let n = 0; const col = new THREE.Color();
    const quad = (a, b, c, d, u0, u1, v0, v1) => { P.push(...a, ...b, ...c, ...d); U.push(u0, v0, u1, v0, u1, v1, u0, v1); for (let k = 0; k < 4; k++) C.push(col.r, col.g, col.b); I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; };
    // flat: 'd' = 어두운 벽 · 'w' = 흰 칸(빛 띠 — 정점 색이 곧 빛 색)
    const box = (x, z, w, d, y0, y1, uo, vo, flat) => {
      const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2;
      const F = flat === 'w' ? [0.992, 0.992] : flat === 'd' ? [0.008, 0.008] : null, v0 = F ? F[1] : y0 / 60 + vo, v1 = F ? F[1] : y1 / 60 + vo;
      let u = uo; const s = (len) => { const a = F ? F[0] : u, b = F ? F[0] : (u += len / 32); return [a, b]; };
      let q = s(w); quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], q[0], q[1], v0, v1);
      q = s(d); quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], q[0], q[1], v0, v1);
      q = s(w); quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], q[0], q[1], v0, v1);
      q = s(d); quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], q[0], q[1], v0, v1);
      const T = flat === 'w' ? 0.992 : 0.008; quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], T, T, T, T);
    };
    const tower = (x, z, w, d, top, k, hue) => {
      col.setRGB(k * (0.92 + hue * 0.08), k * 0.9, k); const uo = R(), vo = R();
      const tiers = top > 15 && R() < 0.55 ? 2 : 1; let y0 = -90, ww = w, dd = d;
      for (let i = 0; i < tiers; i++) { const y1 = i === tiers - 1 ? top : y0 + (top - y0) * (0.72 + R() * 0.12); box(x, z, ww, dd, y0, y1, uo, vo); y0 = y1; ww *= 0.72; dd *= 0.72; }
      // 꼭대기 빛 띠 (일부) · 첨탑 + 항공 장애등 (높은 것)
      if (R() < 0.35 && top > 0) { col.setHex(R() < 0.5 ? CY : R() < 0.5 ? MG : VI).multiplyScalar(k * 0.9); box(x, z, ww + 0.25, dd + 0.25, top - 0.9, top - 0.45, 0, 0, 'w'); }
      if (top > 16 && lights.length < 7) { col.setRGB(0.05, 0.05, 0.08); const sh = 5 + R() * 7; box(x, z, 0.5, 0.5, top, top + sh, 0, 0, 'd'); lights.push([x, top + sh + 0.3, z]); }
    };
    // 간판이 붙는 빌딩 (정해진 자리)
    tower(8, -48, 9, 8, 17, 1.0, 0.5); tower(-9, -62, 11, 9, 13, 0.95, 0.2); tower(-26, -52, 12, 10, 18, 0.9, 0.8);
    // 세 겹: 가까이(40~65m · 대부분 이 옥상보다 낮음) · 중간(70~110m) · 멀리(115~170m · 높은 실루엣) — 정면 뒤쪽 반원 + 옆
    const layers = [[14, 40, 65, -12, 14, 1.0], [24, 70, 110, -10, 26, 0.8], [40, 115, 170, 0, 46, 0.58]];
    for (const [cnt, r0, r1, h0, h1, k] of layers) for (let i = 0; i < cnt; i++) {
      const a = (-0.62 + 1.24 * (i + R() * 0.8) / cnt) * Math.PI * (r0 < 40 ? 0.9 : 1), r = r0 + R() * (r1 - r0), x = Math.sin(a) * r, z = -Math.cos(a) * r;
      if (Math.abs(x) < 10 && z > -66) continue;   // 정면 가까이는 간판 빌딩 자리 · 지붕 끝이 탁 트이게
      const tall = R(); tower(x, z, 7 + R() * 12, 7 + R() * 12, lerp(h0, h1, tall * tall * (0.6 + 0.4 * R())), k, R());
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setIndex(I); geo.computeBoundingSphere();
    return geo;
  }

  // 깜빡이는 네온: 지직거림(작은 떨림) + 가끔 깜빡임(0.2~0.7초 동안 켜졌다 꺼졌다) — 매 프레임 값을 하나 돌려줌
  function flicker(rate) { const s = { v: 1, burst: 0, next: rnd(2, 6) }; return (dt, t) => { s.next -= dt; if (s.next < 0) { s.burst = rnd(0.2, 0.7); s.next = rnd(3, 9) / rate; } if (s.burst > 0) { s.burst -= dt; s.v = Math.random() < 0.45 ? 0.12 : 1; } else s.v = 0.9 + 0.1 * Math.sin(t * 53 + Math.sin(t * 7.3) * 4); return s.v; }; }

  function build(sc, ctx) {
    const root = new THREE.Group(), R = mulberry32(2929), low = SETTINGS.quality === 'low';
    const mesh = (geo, mat, x, y, z, ry = 0, par = root) => { const m = ctx.mesh(geo, mat, x, y, z, ry); par.add(m); return m; };
    const basic = (col, o) => new THREE.MeshBasicMaterial(Object.assign({ color: col }, o || {}));
    const metal = new THREE.MeshStandardMaterial({ color: 0x2c2a38, metalness: 0.55, roughness: 0.42 }), dark = new THREE.MeshStandardMaterial({ color: 0x1c1a24, metalness: 0.2, roughness: 0.7 });
    const conc = new THREE.MeshStandardMaterial({ color: 0x3a3644, roughness: 0.85 }), wet = new THREE.MeshStandardMaterial({ color: 0x4a4658, metalness: 0.35, roughness: 0.3 });
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const fx = [];   // 깜빡임·발광 갱신 목록

    // ── 옥상 바닥 (x −13.3~13.3 · z −10.3~20) · 경계 턱 · 난간
    const [fm, fr] = floorTex(), floorMat = new THREE.MeshStandardMaterial({ map: fm, roughnessMap: fr, roughness: 1, metalness: 0.25, color: 0xb8b0cc });
    const floor = mesh(new THREE.PlaneGeometry(26.6, 30.3), floorMat, 0, 0, 4.85); floor.rotation.x = -Math.PI / 2; floor.castShadow = false;
    const curbG = box(26.8, 0.2, 0.3); mesh(curbG, conc, 0, 0.1, -10.15); for (const s of [-1, 1]) { const m = mesh(box(0.3, 0.2, 30.3), conc, s * 13.3, 0.1, 4.85); m.castShadow = false; }
    { // 난간 기둥: InstancedMesh 하나 (뒤 18개 + 양옆 13개씩)
      const pts = []; for (let i = 0; i <= 17; i++) pts.push([-12.75 + i * 1.5, -10.15]); for (const s of [-1, 1]) for (let i = 1; i <= 13; i++) pts.push([s * 13.3, -10.15 + i * 2.2]);
      const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 6), metal, pts.length), m4 = new THREE.Matrix4();
      pts.forEach(([x, z], i) => { m4.makeTranslation(x, 0.75, z); im.setMatrixAt(i, m4); }); im.instanceMatrix.needsUpdate = true; root.add(im);
      for (const y of [1.28, 0.75]) { mesh(box(26.6, 0.06, 0.06), wet, 0, y, -10.15); for (const s of [-1, 1]) mesh(box(0.06, 0.06, 28.6), wet, s * 13.3, y, 4.15); }
    }
    // ── 가운데 받침 둘레 네온 고리 (바닥 높이)
    const ringM = basic(CY, { transparent: true, opacity: 0.8, blending: add, depthWrite: false }), ring = mesh(new THREE.RingGeometry(2.46, 2.56, 64), ringM, 0, 0.012, 0); ring.rotation.x = -Math.PI / 2; ring.castShadow = ring.receiveShadow = false;
    const ring2M = basic(MG, { transparent: true, opacity: 0.35, blending: add, depthWrite: false }), ring2 = mesh(new THREE.RingGeometry(2.62, 2.66, 64), ring2M, 0, 0.012, 0); ring2.rotation.x = -Math.PI / 2;

    // ── 옥상 잡동사니: 실외기 3대(앞 팬이 돎) · 배관 · 환기구 · 계단실 · 물탱크
    const fans = [];
    { const grillC = cv(64, 64), g = grillC.getContext('2d'); g.strokeStyle = '#8a8898'; g.lineWidth = 3; for (let r = 8; r < 32; r += 6) { g.beginPath(); g.arc(32, 32, r, 0, TAU); g.stroke(); } g.beginPath(); g.moveTo(32, 2); g.lineTo(32, 62); g.moveTo(2, 32); g.lineTo(62, 32); g.stroke();
      const bladeC = cv(64, 64), b = bladeC.getContext('2d'); b.fillStyle = '#3a3846'; for (let i = 0; i < 4; i++) { b.save(); b.translate(32, 32); b.rotate(i * TAU / 4); b.beginPath(); b.ellipse(0, -15, 7, 15, 0.4, 0, TAU); b.fill(); b.restore(); } b.fillStyle = '#555'; b.beginPath(); b.arc(32, 32, 5, 0, TAU); b.fill();
      const gM = new THREE.MeshBasicMaterial({ map: tex(grillC), transparent: true, alphaTest: 0.3, color: 0x6a6878 }), bM = new THREE.MeshLambertMaterial({ map: tex(bladeC), transparent: true, alphaTest: 0.3 }), bodyM = new THREE.MeshStandardMaterial({ color: 0x8a8a96, metalness: 0.3, roughness: 0.5 }), circ = new THREE.CircleGeometry(0.34, 20), bodyG = box(1.15, 0.92, 0.75);
      for (const [x, z, ry] of [[3.7, -5.6, -0.25], [5.05, -5.3, -0.35], [7.6, -4.2, -0.6]]) { const u = new THREE.Group(); u.position.set(x, 0, z); u.rotation.y = ry; root.add(u); mesh(bodyG, bodyM, 0, 0.48, 0, 0, u); mesh(box(1.25, 0.06, 0.85), metal, 0, 0.03, 0, 0, u); const bl = mesh(circ, bM, -0.12, 0.5, 0.378, 0, u); bl.castShadow = false; fans.push(bl); const gr = mesh(circ, gM, -0.12, 0.5, 0.385, 0, u); gr.castShadow = false; mesh(box(0.3, 0.5, 0.02), dark, 0.38, 0.5, 0.38, 0, u); }
    }
    { const pipeG = new THREE.CylinderGeometry(0.09, 0.09, 24, 8); pipeG.rotateZ(Math.PI / 2); for (const [y, z] of [[0.22, -9.5], [0.42, -9.62]]) mesh(pipeG, wet, 0, y, z); const supG = box(0.12, 0.45, 0.4); for (let i = 0; i < 7; i++) mesh(supG, dark, -11 + i * 3.6, 0.22, -9.55);
      const ventG = new THREE.CylinderGeometry(0.16, 0.16, 1.3, 10), capG = new THREE.ConeGeometry(0.32, 0.25, 10); for (const [x, z] of [[1.8, -8.2], [-2.4, -8.8], [9.6, -7.2], [10.4, -2.0]]) { mesh(ventG, metal, x, 0.65, z); mesh(capG, metal, x, 1.42, z); }
      mesh(box(4.2, 0.55, 0.55), new THREE.MeshStandardMaterial({ color: 0x5a5868, metalness: 0.5, roughness: 0.45 }), 7.2, 0.3, -8.6, 0.05);   // 환기 덕트
    }
    { // 계단실 (왼쪽 뒤) + 문 위 등 + 접시 안테나 · 물탱크
      const st = new THREE.Group(); st.position.set(-7.6, 0, -6.6); st.rotation.y = 0.18; root.add(st);
      mesh(box(3.6, 3.0, 3.2), conc, 0, 1.5, 0, 0, st); mesh(box(3.8, 0.15, 3.4), dark, 0, 3.07, 0, 0, st); mesh(box(1.0, 2.1, 0.05), new THREE.MeshStandardMaterial({ color: 0x2a3a48, metalness: 0.6, roughness: 0.35 }), 0.6, 1.05, 1.62, 0, st);
      const lamp = mesh(box(0.3, 0.1, 0.18), basic(0xffd8a0), 0.6, 2.35, 1.68, 0, st); lamp.castShadow = false; const lg = new THREE.Sprite(glowMat(0xffc070, 0.7)); lg.scale.setScalar(1.6); lg.position.set(0.6, 2.3, 1.75); st.add(lg);
      const dish = mesh(new THREE.SphereGeometry(0.6, 14, 8, 0, TAU, 0, 0.9), new THREE.MeshStandardMaterial({ color: 0xb8b8c4, metalness: 0.3, roughness: 0.5, side: THREE.DoubleSide }), 0.9, 3.75, -0.6, 0, st); dish.rotation.set(-1.1, 0.6, 0); mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.6), metal, 0.9, 3.4, -0.6, 0, st);
      const tk = new THREE.Group(); tk.position.set(-10.3, 0, -8.6); root.add(tk);
      mesh(new THREE.CylinderGeometry(1.25, 1.25, 2.3, 18), new THREE.MeshStandardMaterial({ color: 0x4a6a8a, metalness: 0.3, roughness: 0.4 }), 0, 2.75, 0, 0, tk); mesh(new THREE.ConeGeometry(1.32, 0.45, 18), metal, 0, 4.12, 0, 0, tk);
      const legG = box(0.12, 1.6, 0.12); for (const [x, z] of [[-0.85, -0.85], [0.85, -0.85], [-0.85, 0.85], [0.85, 0.85]]) mesh(legG, metal, x, 0.8, z, 0, tk);
    }

    // ── 빌딩 숲 + 항공 장애등 + 탐조등 + 도시 빛 안개 + 구름
    const lightsAt = [], skyMat = new THREE.MeshBasicMaterial({ map: windowTex(R), vertexColors: true });
    const city = new THREE.Mesh(skyline(R, lightsAt), skyMat); root.add(city);
    const avia = [glowMat(0xff2a2a), glowMat(0xff2a2a)], aviaDot = [basic(0xff4040), basic(0xff4040)], dotG = new THREE.SphereGeometry(0.22, 6, 4);
    lightsAt.forEach(([x, y, z], i) => { const s = new THREE.Sprite(avia[i % 2]); s.scale.setScalar(3.2); s.position.set(x, y, z); root.add(s); const d = new THREE.Mesh(dotG, aviaDot[i % 2]); d.position.set(x, y, z); root.add(d); });
    const fade = fadeTex(false), fadeV = fadeTex(false, true), fadeR = fadeTex(true);
    const beams = []; for (const [x, z, col, ph] of [[-38, -120, 0x9ab8ff, 0], [52, -140, 0xd8a0ff, 2.1]]) { const g = new THREE.ConeGeometry(7, 150, 16, 1, true); g.translate(0, -75, 0); g.rotateX(Math.PI); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: fadeV, color: col, transparent: true, opacity: 0.09, blending: add, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.position.set(x, -20, z); root.add(m); beams.push([m, ph]); }
    for (const [x, w, col] of [[-30, 160, MG], [45, 180, CY], [0, 260, VI]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 55), new THREE.MeshBasicMaterial({ map: fade, color: col, transparent: true, opacity: 0.22, blending: add, depthWrite: false, fog: false })); m.position.set(x, 12, -175); root.add(m); }
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(420, 220), new THREE.MeshBasicMaterial({ map: fadeR, color: 0x6a2a90, transparent: true, opacity: 0.55, blending: add, depthWrite: false, fog: false })); m.rotation.x = -Math.PI / 2; m.position.set(0, -6, -122); root.add(m); }   // 빌딩 아래 깔린 도시 불빛 안개
    const cloudM = new THREE.MeshBasicMaterial({ map: cloudTex(), color: 0x5a3a8a, transparent: true, opacity: 0.85, depthWrite: false, fog: false }), clouds = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), cloudM); clouds.rotation.x = Math.PI / 2; clouds.position.set(0, 52, -120); root.add(clouds);

    // ── 네온 간판: 판(어두운 상자) + 발광 글자(더하기 빛) + 빛 번짐 + 바닥 반사 줄기
    const sTex = streakTex();
    const streak = (col, x, z, w, len, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), new THREE.MeshBasicMaterial({ map: sTex, color: col, transparent: true, opacity: o, blending: add, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.015, z + len / 2); root.add(m); return m; };
    const signMat = (t) => new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: add, depthWrite: false, color: 0xffffff });
    // 「보급소」 세로 간판 — 글자마다 따로(아래 글자가 자주 나감)
    const boC = cv(128, 384), bg2 = boC.getContext('2d'); neonFrame(bg2, 8, 8, 112, 368, 18, '#ff3ad0', 5); ['보', '급', '소'].forEach((s, i) => neonText(bg2, s, 64, 70 + i * 120, 92, '#ff4ad8'));
    const boT = tex(boC), bo = new THREE.Group(); bo.position.set(3.6, 9.4, -43.8); root.add(bo);
    mesh(box(3.3, 10, 0.5), dark, 0, 0, -0.3, 0, bo); mesh(box(0.25, 0.25, 1.8), metal, 0, 4, -1.0, 0, bo); mesh(box(0.25, 0.25, 1.8), metal, 0, -4, -1.0, 0, bo);
    const boF = [flicker(0.6), flicker(0.5), flicker(1.8)], boM = [];
    for (let i = 0; i < 3; i++) { const g = new THREE.PlaneGeometry(3.2, 3.2), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / 3); const m = signMat(boT); boM.push(m); const p = new THREE.Mesh(g, m); p.position.set(0, 3.2 - i * 3.2, 0); bo.add(p); }
    const boG = new THREE.Sprite(glowMat(MG, 0.55)); boG.scale.set(9, 16, 1); bo.add(boG);
    const boS = streak(MG, 0.5, -9.9, 1.4, 7.2, 0.6);
    fx.push((dt, t) => { let s = 0; for (let i = 0; i < 3; i++) { const v = boF[i](dt, t); boM[i].opacity = v; s += v; } s /= 3; boG.material.opacity = 0.5 * s; boS.material.opacity = 0.6 * s; return s; });
    // 「24시 야식」 가로 간판 (청록 + 노랑 화살표)
    const yaC = cv(512, 160), yg = yaC.getContext('2d'); neonFrame(yg, 10, 10, 492, 140, 22, '#2ae8ff', 5); neonText(yg, '24시', 120, 82, 84, '#ffd060'); neonText(yg, '야식', 340, 82, 92, '#3af0ff');
    yg.save(); yg.strokeStyle = '#ffd060'; yg.shadowColor = '#ffd060'; yg.shadowBlur = 10; yg.lineWidth = 6; yg.beginPath(); yg.moveTo(430, 52); yg.lineTo(470, 82); yg.lineTo(430, 112); yg.stroke(); yg.restore();
    const ya = new THREE.Group(); ya.position.set(-9, 14.7, -57.3); ya.scale.setScalar(1.4); root.add(ya); mesh(box(7.4, 2.4, 0.4), dark, 0, 0, -0.25, 0, ya);
    const yaM = signMat(tex(yaC)), yaP = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.25), yaM); ya.add(yaP);
    const yaG = new THREE.Sprite(glowMat(CY, 0.45)); yaG.scale.set(14, 6, 1); ya.add(yaG); const yaS = streak(CY, -1.5, -9.9, 1.0, 6.4, 0.5); const yaF = flicker(0.8);
    fx.push((dt, t) => { const v = yaF(dt, t); yaM.opacity = v; yaG.material.opacity = 0.45 * v; yaS.material.opacity = 0.5 * v; return v; });
    // 「별빛 노래방」 (왼쪽 · 보라 + 별) — 넓은 화면에서 보임
    const nrC = cv(512, 128), ng = nrC.getContext('2d'); neonText(ng, '★', 46, 64, 60, '#ffe070'); neonText(ng, '별빛 노래방', 280, 66, 70, '#b07aff'); neonFrame(ng, 6, 6, 500, 116, 20, '#ff3ad0', 4);
    const nr = new THREE.Group(); nr.position.set(-23, 11, -46.7); root.add(nr); mesh(box(9.2, 2.5, 0.4), dark, 0, 0, -0.25, 0, nr);
    const nrM = signMat(tex(nrC)), nrP = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.25), nrM); nr.add(nrP); const nrG = new THREE.Sprite(glowMat(VI, 0.45)); nrG.scale.set(16, 6, 1); nr.add(nrG); const nrF = flicker(0.7);
    fx.push((dt, t) => { const v = nrF(dt, t); nrM.opacity = v; nrG.material.opacity = 0.45 * v; return v; });

    // ── 홀로그램 전광판 (오른쪽 뒤 · 강철 틀 위) — 이 로비의 중심
    const bbU = { map: { value: billboardTex() }, t: { value: 0 }, gk: { value: 0 }, sl: { value: 0 }, br: { value: 1.25 } };
    const bb = new THREE.Group(); bb.position.set(6.4, 0, -11.8); bb.rotation.y = -0.4; root.add(bb);
    const BW = 6.2, BH = 3.1, BY = 3.7;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), new THREE.ShaderMaterial({ uniforms: bbU, vertexShader: BB_VS, fragmentShader: BB_FS, fog: false })); scr.position.set(0, BY, 0.16); bb.add(scr);
    mesh(box(BW + 0.5, BH + 0.5, 0.3), dark, 0, BY, 0, 0, bb);
    const trimM = basic(MG); for (const [w, h, x, y] of [[BW + 0.36, 0.07, 0, BY + BH / 2 + 0.2], [BW + 0.36, 0.07, 0, BY - BH / 2 - 0.2], [0.07, BH + 0.4, -BW / 2 - 0.18, BY], [0.07, BH + 0.4, BW / 2 + 0.18, BY]]) { const m = mesh(box(w, h, 0.05), trimM, x, y, 0.17, 0, bb); m.castShadow = false; }
    const legG = box(0.28, BY - BH / 2 + 0.1, 0.28); for (const x of [-2.2, 2.2]) { mesh(legG, metal, x, (BY - BH / 2) / 2, -0.25, 0, bb); }
    const brG = box(0.08, 3.4, 0.08); for (const s of [-1, 1]) { const m = mesh(brG, metal, s * 1.1, 1.4, -0.25, 0, bb); m.rotation.z = s * 0.72; }
    mesh(box(BW + 0.8, 0.1, 1.0), metal, 0, BY - BH / 2 - 0.42, 0.35, 0, bb);   // 정비 발판
    const lampG = box(0.3, 0.16, 0.36); for (let i = 0; i < 4; i++) { const m = mesh(lampG, metal, -2.4 + i * 1.6, BY + BH / 2 + 0.42, 0.45, 0, bb); m.rotation.x = 0.6; }
    const bbGlow = new THREE.Sprite(glowMat(MG, 0.5)); bbGlow.scale.set(15, 9, 1); bbGlow.position.set(0, BY, -0.4); bb.add(bbGlow);
    const bbS = streak(MG, 3.4, -9.9, 3.2, 8.2, 0.6); bbS.rotation.z = 0.12;
    const bbCol = new THREE.Color(), bbTmp = new THREE.Color();
    // 전광판 타이밍: 장면마다 4.2초 · 0.55초 동안 위로 밀려 넘어감 · 넘어갈 때와 가끔 글리치
    let glT = 0, glNext = 2.5;
    fx.push((dt, t) => {
      const per = 4.2, i = Math.floor(t / per), f = t / per - i, k = smoothstep01(clamp((f - (1 - 0.55 / per)) / (0.55 / per), 0, 1));
      bbU.sl.value = (i % 4) + k; bbU.t.value = t;
      glNext -= dt; if (glNext < 0) { glT = rnd(0.12, 0.35); glNext = rnd(2, 6); } if (glT > 0) glT -= dt;
      bbU.gk.value = glT > 0 ? 0.6 + Math.random() * 0.4 : k > 0 && k < 1 ? 0.5 : 0.03;
      bbCol.setHex(SLIDE_COL[i % 4]).lerp(bbTmp.setHex(SLIDE_COL[(i + 1) % 4]), k);
      const b = glT > 0 ? 0.6 + Math.random() * 0.5 : 1; bbU.br.value = 1.25 * b; bbGlow.material.color.copy(bbCol); bbGlow.material.opacity = 0.42 * b; bbS.material.color.copy(bbCol); trimM.color.copy(bbCol);
      return b;
    });

    // ── 빛: 자홍(간판 쪽) · 청록(전광판 쪽) — 젖은 바닥 반짝임 + 캐릭터 윤곽
    const pl1 = new THREE.PointLight(MG, 1.5, 24, 2); pl1.position.set(-2.2, 3.6, -7.5); root.add(pl1);
    const pl2 = new THREE.PointLight(CY, 1.3, 24, 2); pl2.position.set(5.2, 4.2, -8.6); root.add(pl2);

    // ── 드론 2대: 몸통·팔·날개 원판 · 빨강/초록 등 깜빡 · 하나는 아래로 탐조등
    const drones = [];
    { const bodyG = box(0.55, 0.16, 0.55), armG = box(1.25, 0.05, 0.07), rotG = new THREE.CylinderGeometry(0.24, 0.24, 0.015, 14), dM = new THREE.MeshStandardMaterial({ color: 0x22202c, metalness: 0.5, roughness: 0.4 }), rM = new THREE.MeshBasicMaterial({ color: 0x9090a0, transparent: true, opacity: 0.25, depthWrite: false });
      const lr = glowMat(0xff3030), lg = glowMat(0x30ff70), lw = glowMat(0xffffff);
      for (const [y, z, sp, ph, beam] of [[7.5, -22, 2.2, 0, true], [10, -34, 3.1, 30, false]]) {
        const d = new THREE.Group(); d.scale.setScalar(1.5); root.add(d); d.add(new THREE.Mesh(bodyG, dM));
        for (const a of [0.785, -0.785]) { const m = new THREE.Mesh(armG, dM); m.rotation.y = a; d.add(m); }
        for (const [x, zz] of [[0.44, 0.44], [-0.44, 0.44], [0.44, -0.44], [-0.44, -0.44]]) { const r = new THREE.Mesh(rotG, rM); r.position.set(x, 0.06, zz); d.add(r); }
        const a = new THREE.Sprite(lr), b = new THREE.Sprite(lg), w = new THREE.Sprite(lw); a.position.set(-0.44, 0, 0.44); b.position.set(0.44, 0, 0.44); w.position.set(0, -0.12, 0); a.scale.setScalar(1.2); b.scale.setScalar(1.2); w.scale.setScalar(1.6); d.add(a, b, w);
        let cone = null; if (beam) { const g = new THREE.ConeGeometry(1.6, 9, 14, 1, true); g.translate(0, -4.5, 0); cone = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: fadeV, color: 0xcfe8ff, transparent: true, opacity: 0.12, blending: add, depthWrite: false, side: THREE.DoubleSide })); d.add(cone); }
        drones.push({ d, y, z, sp, ph, w, cone });
      }
      fx.push((dt, t) => { const k = Math.sin(t * 3.2) > 0.6 ? 1 : 0.15; lr.opacity = k; lg.opacity = 1.15 - k; lw.opacity = (t * 1.3) % 1 < 0.08 ? 1 : 0; return 1; });
    }

    // ── 비: 선분 900개 (위 끝은 검정 → 더하기 빛이라 위로 흐려짐) · 바닥 물튀김 점
    const NR = low ? 450 : 900, rp = new Float32Array(NR * 6), rc = new Float32Array(NR * 6), rv = new Float32Array(NR), WIND = 0.12;
    for (let i = 0; i < NR; i++) { const j = i * 6, x = rnd(-15, 15), y = rnd(0, 13), z = rnd(-20, 9), L = rnd(0.35, 0.7); rp[j] = x; rp[j + 1] = y + L; rp[j + 2] = z; rp[j + 3] = x - WIND * L; rp[j + 4] = y; rp[j + 5] = z; rv[i] = rnd(13, 18); const b = rnd(0.35, 0.75); rc[j + 3] = 0.62 * b; rc[j + 4] = 0.7 * b; rc[j + 5] = b; }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('color', new THREE.BufferAttribute(rc, 3));
    const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, blending: add, depthWrite: false })); rain.frustumCulled = false; root.add(rain);
    const NS = low ? 70 : 140, sp = new Float32Array(NS * 3), scl = new Float32Array(NS * 3), sl = new Float32Array(NS); let si = 0;
    for (let i = 0; i < NS; i++) { sp[i * 3 + 1] = -5; sl[i] = 0; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.BufferAttribute(scl, 3));
    const splash = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.11, map: LobbyArt.glowTex(), vertexColors: true, transparent: true, blending: add, depthWrite: false })); splash.frustumCulled = false; root.add(splash);

    const env = { top: 0x04030c, hor: 0x2a1240, fog: 0x1a0f2c, sun: 0x8a8cff, sunI: 0.38, hemiS: 0x6a5aaa, hemiG: 0x1a1024, hemiI: 0.55, dir: [-0.35, 0.75, 0.45], near: 22, far: 165 };
    return {
      root, env, hideBase: true, hideGround: true, pad: 0x2a2636,
      update(dt, t) {
        dt = Math.min(dt, 0.1);
        for (let i = 0; i < fx.length; i++) fx[i](dt, t);
        pl1.intensity = 1.1 + 0.5 * boM[0].opacity; pl2.intensity = 0.9 + 0.5 * (bbU.br.value / 1.25); pl2.color.copy(bbCol).lerp(bbTmp.setHex(CY), 0.5);
        ringM.opacity = 0.55 + 0.3 * Math.sin(t * 2.0); ring2M.opacity = 0.25 + 0.2 * Math.sin(t * 2.0 + 1.6);
        for (const f of fans) f.rotation.z -= dt * 9;
        for (let i = 0; i < 2; i++) { const p = 0.35 + 0.65 * Math.pow(Math.max(0, Math.sin(t * 2.4 + i * Math.PI)), 6); avia[i].opacity = p; aviaDot[i].color.setRGB(0.3 + 0.7 * p, 0.05 + 0.15 * p, 0.05 + 0.15 * p); }
        for (let i = 0; i < beams.length; i++) { const m = beams[i][0], ph = beams[i][1]; m.rotation.z = Math.sin(t * 0.21 + ph) * 0.38; m.rotation.x = -0.18 + Math.sin(t * 0.17 + ph) * 0.12; }
        cloudM.map.offset.x = (t * 0.004) % 1; cloudM.map.offset.y = (t * 0.0013) % 1;
        for (const D of drones) { const u = ((t * D.sp + D.ph) % 90) - 45; D.d.position.set(u, D.y + Math.sin(t * 0.9 + D.ph) * 0.4, D.z + Math.sin(t * 0.13 + D.ph) * 3); D.d.rotation.z = -0.12; D.d.rotation.y = Math.sin(t * 0.3 + D.ph) * 0.2; if (D.cone) { D.cone.rotation.x = Math.sin(t * 0.7) * 0.35; D.cone.material.opacity = 0.09 + 0.03 * Math.sin(t * 5); } }
        // 비: 떨어지고, 바닥에 닿으면 위로 + 옥상 위면 물튀김
        for (let i = 0; i < NR; i++) { const j = i * 6, dy = rv[i] * dt; rp[j + 1] -= dy; rp[j + 4] -= dy; rp[j] -= WIND * dy; rp[j + 3] -= WIND * dy; if (rp[j + 4] < 0) { const x = rp[j + 3], z = rp[j + 5]; if (Math.abs(x) < 13 && z > -10 && z < 9 && Math.random() < 0.35) { const k = si++ % NS; sp[k * 3] = x; sp[k * 3 + 1] = 0.03; sp[k * 3 + 2] = z; sl[k] = 1; } const L = rp[j + 1] - rp[j + 4], nx = rnd(-15, 15), ny = rnd(11, 14); rp[j] = nx; rp[j + 1] = ny + L; rp[j + 3] = nx - WIND * L; rp[j + 4] = ny; rp[j + 2] = rp[j + 5] = rnd(-20, 9); } }
        rg.attributes.position.needsUpdate = true;
        for (let k = 0; k < NS; k++) { if (sl[k] > 0) { sl[k] -= dt * 5; const b = Math.max(0, sl[k]); scl[k * 3] = 0.6 * b; scl[k * 3 + 1] = 0.75 * b; scl[k * 3 + 2] = b; sp[k * 3 + 1] = 0.03 + (1 - b) * 0.06; } }
        sg.attributes.position.needsUpdate = true; sg.attributes.color.needsUpdate = true;
      },
    };
  }
  return { build };
})();
LOBBY_FX.neon = (sc, ctx) => NeonLobby.build(sc, ctx);
// 카드 그림: 밤 도시 · 불 켜진 빌딩 · 오른쪽 전광판 · 세로 간판 · 빗줄기 · 젖은 옥상 바닥의 반사
LOBBY_PIC.neon = (c, w, h) => {
  const A = LobbyArt, R = mulberry32(21); A.sky(c, w, h, ['#04030c', '#1a0c30', '#3a1650']);
  A.glow(c, w * 0.2, h * 0.6, h * 0.6, 'rgba(255,58,208,0.25)'); A.glow(c, w * 0.85, h * 0.55, h * 0.6, 'rgba(42,232,255,0.2)');
  // 빌딩 두 겹 (멀리 흐리게 · 가까이 진하게) + 창문
  for (const [k, top, col] of [[0, 0.22, '#21143a'], [1, 0.12, '#120a22']]) { let x = -5; while (x < w) { const bw = 10 + R() * 22, by = h * (top + R() * 0.32); c.fillStyle = col; c.fillRect(x, by, bw - 2, h * 0.72 - by); for (let yy = by + 3; yy < h * 0.7; yy += 5) for (let xx = x + 2; xx < x + bw - 4; xx += 4) if (R() < (k ? 0.3 : 0.18)) { c.fillStyle = R() < 0.8 ? 'rgba(255,214,160,0.85)' : 'rgba(122,240,255,0.85)'; c.fillRect(xx, yy, 2, 2.5); } x += bw; } }
  c.fillStyle = '#ff3030'; c.fillRect(w * 0.31, h * 0.1, 2, 2);
  // 세로 간판 「보급소」
  c.fillStyle = '#0a0612'; c.fillRect(w * 0.43, h * 0.14, w * 0.05, h * 0.34); A.glow(c, w * 0.455, h * 0.31, h * 0.22, 'rgba(255,58,208,0.5)'); c.fillStyle = '#ff7ae4'; c.font = `900 ${Math.round(h * 0.085)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; ['보', '급', '소'].forEach((s, i) => c.fillText(s, w * 0.455, h * (0.2 + i * 0.105)));
  // 전광판 (오른쪽)
  const bx = w * 0.62, by = h * 0.18, bw = w * 0.32, bh = h * 0.27; A.glow(c, bx + bw / 2, by + bh / 2, w * 0.25, 'rgba(255,58,208,0.4)'); c.fillStyle = '#16161e'; c.fillRect(bx + bw * 0.25, by + bh, 3, h * 0.3); c.fillRect(bx + bw * 0.72, by + bh, 3, h * 0.3);
  const gr = c.createLinearGradient(bx, by, bx + bw, by + bh); gr.addColorStop(0, '#2a0a4a'); gr.addColorStop(1, '#0a0420'); c.fillStyle = gr; c.fillRect(bx, by, bw, bh); c.strokeStyle = '#ff3ad0'; c.lineWidth = 1.5; c.strokeRect(bx, by, bw, bh);
  const tg = c.createLinearGradient(bx, 0, bx + bw, 0); tg.addColorStop(0, '#5ff4ff'); tg.addColorStop(1, '#ff4ad8'); c.fillStyle = tg; c.font = `900 ${Math.round(h * 0.07)}px sans-serif`; c.fillText('라스트 드롭', bx + bw / 2, by + bh * 0.45); c.fillStyle = 'rgba(255,255,255,0.12)'; for (let y = by; y < by + bh; y += 2) c.fillRect(bx, y, bw, 0.6);
  // 옥상 바닥 + 난간 + 반사 줄기
  c.fillStyle = '#100c18'; c.fillRect(0, h * 0.72, w, h); c.strokeStyle = 'rgba(120,110,150,0.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, h * 0.66); c.lineTo(w, h * 0.66); c.moveTo(0, h * 0.69); c.lineTo(w, h * 0.69); c.stroke(); for (let x = 0; x < w; x += w / 18) { c.beginPath(); c.moveTo(x, h * 0.66); c.lineTo(x, h * 0.72); c.stroke(); }
  for (const [x, col, ww] of [[0.45, 'rgba(255,58,208,0.35)', 0.03], [0.74, 'rgba(255,58,208,0.3)', 0.07], [0.56, 'rgba(42,232,255,0.3)', 0.02]]) { const g2 = c.createLinearGradient(0, h * 0.72, 0, h); g2.addColorStop(0, col); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g2; c.fillRect(w * (x - ww), h * 0.72, w * ww * 2, h * 0.28); }
  c.fillStyle = '#6a6a78'; c.fillRect(w * 0.7, h * 0.66, w * 0.09, h * 0.08); c.fillStyle = '#2a2a34'; c.beginPath(); c.arc(w * 0.73, h * 0.7, h * 0.022, 0, TAU); c.fill();
  // 빗줄기
  c.strokeStyle = 'rgba(170,190,255,0.35)'; c.lineWidth = 0.8; for (let i = 0; i < 70; i++) { const x = R() * w, y = R() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 1.2, y + 6); c.stroke(); }
  A.figure(c, w, h); c.strokeStyle = 'rgba(42,232,255,0.7)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(w * 0.5, h * 0.86, w * 0.13, h * 0.045, 0, 0, TAU); c.stroke();
};
