// ============================================================
// 10_ui_profile_pz.js — v37.2 명예 테두리: 얻기 어려운 칭호 10종의 테두리를 새로 그림 (흔한 테두리는 10_ui_profile.js 그대로)
//  대상: 랭킹 1위 3종(정점의 베테랑 · 랭크 챔피언 · 하드코어 패왕) · 상위 티어 4종(노바 · 셀레스티얼 · 이클립스 · 제니스)
//        · 시즌 1 · 2 정복자 · 백룸 정복자(12가지 탈출)
//  여러 겹 구조 (.pf.pz — 모두 SVG · CSS, 외부 그림 없음):
//   뒤판(pz-back: 칭호마다 다른 실루엣 — 산맥과 햇살 · 훈장 별 · 칼날 태양 · 수정 첨탑 · 코로나 …)
//   → 도는 문양(pz-spin / pz-spin2: 티어 보석 고리 · 룬 고리 · 천구 고리 …) → 사진 → 사진 위를 훑는 빛(px-sheen)
//   → 금속 베젤(pz-bez: 바깥 테 · 무늬 새긴 띠 · 안쪽 테 — 빛이 왼쪽 위에서 오는 입체 그라데이션) → 테를 도는 반사광(pz-glint)
//   → 앞 장식(pf-orn: 관 · 날개 · 뿔 · 명판) → 움직이는 입자(pz-fx: 잎 · 불티 · 깃털 · 별 · 먼지 …)
//  좌표: 사진 지름 64 단위(가운데 32,32) · 뒤판·장식 SVG 는 viewBox -20..84 (테두리 크기의 31.25% 씩 밖으로)
//  그라데이션은 처음 그릴 때 전역 defs 한 번 (pzg-*) · 움직임은 CSS 애니메이션만 (SMIL 없음 → 움직임 줄이기에서 .pf * 로 모두 멈춤)
//  작은 크기(.pf-sm < 46px)에선 글자·두 번째 고리·입자 일부, 아주 작은 크기(.pf-xs < 30px)에선 움직이는 겹을 숨긴다
// ============================================================
const ProfPZ = (() => {
  const D = Math.PI / 180, f = (v) => +v.toFixed(2);
  // 극좌표 (a: 0 = 위, 시계 방향, 도)
  const P = (r, a, cx = 32, cy = 32) => [cx + Math.sin(a * D) * r, cy - Math.cos(a * D) * r];
  const q = (r, a, cx, cy) => { const p = P(r, a, cx, cy); return f(p[0]) + ' ' + f(p[1]); };
  const rnd = (i, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const around = (n, fn, a0 = 0) => Array.from({ length: n }, (_, i) => fn(a0 + i * 360 / n, i)).join('');
  const mir = (s) => s + `<g transform="matrix(-1 0 0 1 64 0)">${s}</g>`;
  const circ = (r, sw, st, x = '') => `<circle cx="32" cy="32" r="${r}" fill="none" stroke="${st}" stroke-width="${sw}"${x}/>`;
  const arcD = (r, a0, a1, cx = 32, cy = 32) => `M${q(r, a0, cx, cy)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${q(r, a1, cx, cy)}`;
  // 방향 a 로 길이 L, 밑동 반폭 w 인 좌표 도우미 (t: 길이 비율, m: 폭 비율)
  const axis = (x, y, a, L, w) => { const dx = Math.sin(a * D), dy = -Math.cos(a * D); return (t, m) => f(x + dx * L * t - dy * w * m) + ' ' + f(y + dy * L * t + dx * w * m); };
  // 두 면 수정 조각 (밝은 면 · 어두운 면)
  const crystal = (x, y, a, L, w, lf, df, st = 'none', sw = 0.5, k = 0.62) => {
    const p = axis(x, y, a, L, w);
    return `<path d="M${p(0, 1)}L${p(k, 0.9)}L${p(1, 0)}L${p(0, 0)}z" fill="${lf}"/><path d="M${p(0, 0)}L${p(1, 0)}L${p(k, -0.9)}L${p(0, -1)}z" fill="${df}"/>`
      + (st !== 'none' ? `<path d="M${p(0, 1)}L${p(k, 0.9)}L${p(1, 0)}L${p(k, -0.9)}L${p(0, -1)}" fill="none" stroke="${st}" stroke-width="${sw}" stroke-linejoin="round"/>` : '');
  };
  const leaf = (x, y, a, L, w, fill, edge = 'none', sw = 0.45) => {
    const p = axis(x, y, a, L, w);
    return `<path d="M${p(0, 0)}Q${p(0.45, 1.5)} ${p(1, 0)}Q${p(0.45, -1.5)} ${p(0, 0)}z" fill="${fill}" stroke="${edge}" stroke-width="${sw}"/>` + (edge !== 'none' ? `<path d="M${p(0.08, 0)}L${p(0.8, 0)}" stroke="${edge}" stroke-width="${sw * 0.8}" opacity=".6"/>` : '');
  };
  const feather = (x, y, a, L, w, fill, edge = 'none', sw = 0.45) => {
    const p = axis(x, y, a, L, w);
    return `<path d="M${p(0, 0.35)}C${p(0.3, 1.15)} ${p(0.78, 1)} ${p(1, 0)}C${p(0.8, -0.75)} ${p(0.35, -0.95)} ${p(0, -0.35)}z" fill="${fill}" stroke="${edge}" stroke-width="${sw}"/>`
      + `<path d="M${p(0.04, 0)}Q${p(0.5, 0.12)} ${p(0.92, 0)}M${p(0.55, 0.05)}L${p(0.68, 0.7)}" fill="none" stroke="${edge}" stroke-width="${sw * 0.7}" opacity=".55"/>`;
  };
  // 불꽃 혀 (휘어짐 b)
  const flame = (x, y, a, L, w, fill, b = 0) => { const p = axis(x, y, a, L, w); return `<path d="M${p(0, 1)}C${p(0.35, 1.1 + b)} ${p(0.62, 0.3 + b)} ${p(1, b * 1.4)}C${p(0.62, -0.3 + b)} ${p(0.38, -1.05)} ${p(0, -1)}z" fill="${fill}"/>`; };
  const star = (x, y, n, r1, r2, a0, fill, ex = '') => `<path d="M${Array.from({ length: n * 2 }, (_, i) => q(i % 2 ? r2 : r1, a0 + i * 180 / n, x, y)).join('L')}z" fill="${fill}"${ex}/>`;
  // 면이 나뉜 별 (갈래마다 밝은 반쪽 · 어두운 반쪽)
  const fstar = (x, y, n, r1, r2, a0, lf, df, st = 'none', sw = 0.5) => {
    let s = ''; const h = 180 / n;
    for (let i = 0; i < n; i++) { const a = a0 + i * 360 / n; s += `<path d="M${f(x)} ${f(y)}L${q(r2, a - h, x, y)}L${q(r1, a, x, y)}z" fill="${lf}"/><path d="M${f(x)} ${f(y)}L${q(r1, a, x, y)}L${q(r2, a + h, x, y)}z" fill="${df}"/>`; }
    return s + (st !== 'none' ? star(x, y, n, r1, r2, a0, 'none', ` stroke="${st}" stroke-width="${sw}" stroke-linejoin="round"`) : '');
  };
  const spark = (x, y, r, fill) => star(x, y, 4, r, r * 0.26, 0, fill);
  const gem = (x, y, r, c, st = '#fff', sw = 0.5) => `<path d="M${f(x)} ${f(y - r)}L${f(x + r * 0.78)} ${f(y)}L${f(x)} ${f(y + r)}L${f(x - r * 0.78)} ${f(y)}z" fill="${c}" stroke="${st}" stroke-width="${sw}"/><path d="M${f(x)} ${f(y - r)}L${f(x - r * 0.78)} ${f(y)}H${f(x)}z" fill="#fff" opacity=".45"/>`;
  const cab = (x, y, r, c, set = 'url(#pzg-gold)') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 0.8)}" fill="${set}" stroke="#3a2504" stroke-width=".35"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}"/><circle cx="${f(x - r * 0.32)}" cy="${f(y - r * 0.36)}" r="${f(r * 0.32)}" fill="#fff" opacity=".8"/>`;
  const txt = (x, y, s, fs, fill, ls = 0.6) => `<text class="pz-t" x="${x}" y="${f(y)}" text-anchor="middle" font-size="${fs}" letter-spacing="${ls}" fill="${fill}">${s}</text>`;
  // 양끝이 파인 명판 (가운데 x 32)
  const plaque = (cy, W, H, fill, st, s, fs, tf, ls) => { const x0 = 32 - W / 2, n = H * 0.45; return `<path d="M${f(x0)} ${f(cy - H / 2)}h${W}l${f(-n)} ${f(H / 2)} ${f(n)} ${f(H / 2)}h${-W}l${f(n)} ${f(-H / 2)}z" fill="${fill}" stroke="${st}" stroke-width=".9" stroke-linejoin="round"/>` + (s ? txt(32, cy + fs * 0.36, s, fs, tf, ls) : ''); };
  // 제비꼬리 띠 (가운데가 살짝 처진 곡선 · 뒤로 접힌 꼬리)
  const ribbon = (cy, W, H, fill, dark, st, s, fs, tf, ls) => {
    const x0 = 32 - W / 2, x1 = 32 + W / 2, t = 6.5, y0 = cy - H / 2, y1 = cy + H / 2;
    const tail = (k) => { const xa = k < 0 ? x0 + 3 : x1 - 3, xb = k < 0 ? x0 - t : x1 + t, n = k < 0 ? 2.6 : -2.6; return `<path d="M${f(xa)} ${f(y0 + 2.4)}H${f(xb)}l${n} ${f(H / 2)}l${-n} ${f(H / 2)}H${f(xa)}z" fill="${dark}" stroke="${st}" stroke-width=".6" stroke-linejoin="round"/>`; };
    return tail(-1) + tail(1) + `<path d="M${f(x0)} ${f(y0)}Q32 ${f(y0 + 2.2)} ${f(x1)} ${f(y0)}V${f(y1)}Q32 ${f(y1 + 2.2)} ${f(x0)} ${f(y1)}z" fill="${fill}" stroke="${st}" stroke-width=".8" stroke-linejoin="round"/>`
      + (s ? txt(32, cy + 1.1 + fs * 0.36, s, fs, tf, ls) : '');
  };
  // 금속 베젤: 바깥 그림자 · 바깥 테(29.7–31.3) · 띠(24.6–29.8) · 띠 무늬 · 안쪽 테(23.5–24.9) · 왼쪽 위 하이라이트
  const bezel = ({ rim, rimI, band, deco = '', after = '' }) => circ(31.4, 1.3, '#000', ' opacity=".6"') + circ(30.5, 1.6, rim) + (band ? circ(27.2, 5.2, band) : '') + deco
    + circ(24.2, 1.4, rimI) + circ(23.45, 0.5, 'rgba(0,0,0,.6)') + after
    + `<path d="${arcD(30.7, 290, 345)}" fill="none" stroke="#fff" stroke-width=".6" stroke-linecap="round" opacity=".8"/><path d="${arcD(24.4, 110, 160)}" fill="none" stroke="#fff" stroke-width=".4" stroke-linecap="round" opacity=".5"/>`;

  // ---------- 그라데이션 (전역 defs · 처음 그릴 때 한 번) ----------
  const st = (s) => s.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a !== undefined ? ` stop-opacity="${a}"` : ''}/>`).join('');
  const LG = (id, s, x1 = 0, y1 = 0, x2 = 0, y2 = 1, us = false) => `<linearGradient id="pzg-${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${us ? ' gradientUnits="userSpaceOnUse"' : ''}>${st(s)}</linearGradient>`;
  const RG = (id, s, cx = 0.5, cy = 0.5, r = 0.5, us = false) => `<radialGradient id="pzg-${id}" cx="${cx}" cy="${cy}" r="${r}"${us ? ' gradientUnits="userSpaceOnUse"' : ''}>${st(s)}</radialGradient>`;
  // 베젤 금속: 빛은 왼쪽 위 → 바깥 테는 왼쪽 위가 밝고, 안쪽 테는 거꾸로 (파인 느낌)
  const metal = (id, s) => LG(id + '-r', s, 10, 2, 54, 62, true) + LG(id + '-ri', s, 54, 62, 10, 2, true);
  const DEFS = [
    metal('gold', [[0, '#fffbe0'], [0.22, '#ffe08a'], [0.5, '#a8730c'], [0.72, '#ffe9a6'], [1, '#5a3a04']]),
    metal('iron', [[0, '#d8dce2'], [0.28, '#6a7078'], [0.55, '#16181b'], [0.78, '#8a9098'], [1, '#08090a']]),
    metal('zen', [[0, '#ffffff'], [0.25, '#fff3c4'], [0.5, '#c8962a'], [0.72, '#fffbe8'], [1, '#8a5a08']]),
    metal('ecl', [[0, '#ffe3a0'], [0.25, '#b0661a'], [0.5, '#1a0204'], [0.75, '#ff8a3a'], [1, '#0a0102']]),
    metal('ice', [[0, '#ffffff'], [0.25, '#bff3ff'], [0.5, '#3a7ac8'], [0.72, '#e0f8ff'], [1, '#143a78']]),
    metal('rose', [[0, '#fff0e8'], [0.25, '#f0a890'], [0.5, '#8a3a3a'], [0.72, '#ffd0c0'], [1, '#4a1424']]),
    metal('brass', [[0, '#fff8d0'], [0.3, '#d8c36a'], [0.55, '#5a4a16'], [0.75, '#efd978'], [1, '#2a2208']]),
    LG('gold', [[0, '#fffbe0'], [0.45, '#ffd76a'], [1, '#a8730c']]),
    LG('goldd', [[0, '#fff3c4'], [0.5, '#e2a922'], [1, '#7a4e05']], 0, 0, 1, 1),
    LG('goldk', [[0, '#c8901a'], [0.6, '#7a4e05'], [1, '#3a2402']], 0, 0, 1, 1),
    RG('glow-gold', [[0.45, '#fff3c4', 0.55], [1, '#ffd76a', 0]]),
    RG('glow-white', [[0, '#ffffff', 0.95], [0.4, '#e9fbff', 0.6], [1, '#bff3ff', 0]]),
    // 정점의 베테랑
    LG('lv-band', [[0, '#b8f59a'], [0.3, '#3fbf55'], [0.7, '#0f5a2a'], [1, '#062c14']], 10, 2, 54, 62, true),
    RG('lv-ray', [[0.55, '#fff3c4', 0.95], [0.8, '#ffd76a', 0.45], [1, '#ffd76a', 0]], 32, 32, 48, true),
    LG('leafg', [[0, '#c8ff9a'], [0.5, '#3fbf55'], [1, '#0f5a2a']], 0, 0, 1, 1),
    LG('rock', [[0, '#5d7a8a'], [0.55, '#2c4252'], [1, '#14202a']], 0, 0, 1, 1),
    LG('rock-l', [[0, '#e4eef4'], [0.4, '#9ab4c4'], [1, '#4a6476']], 1, 0, 0, 1),
    LG('lv-rib', [[0, '#2fa84a'], [0.5, '#1d6a2a'], [1, '#0c3a14']]),
    // 랭크 챔피언
    LG('ct-l', [[0, '#ffffff'], [0.45, '#ece8ff'], [1, '#a89ed8']], 0, 0, 1, 1),
    LG('ct-d', [[0, '#8a7ab8'], [0.6, '#4a3a80'], [1, '#1e1440']], 0, 0, 1, 1),
    LG('ct-band', [[0, '#c4a4ff'], [0.32, '#6a3ad0'], [0.72, '#2a0f5c'], [1, '#14062e']], 10, 2, 54, 62, true),
    RG('ct-wing', [[0, '#ffffff'], [0.55, '#d8f2ff'], [1, '#5fb8f0']], 4, 30, 26, true),
    LG('ct-wing2', [[0, '#bfe8ff'], [1, '#3a8ad8']], 0, 0, 1, 1),
    LG('ct-vel', [[0, '#9f6cff'], [0.5, '#5a2aa8'], [1, '#2a0f5c']]),
    RG('glow-violet', [[0.4, '#c8b4ff', 0.6], [1, '#7a5ad8', 0]]),
    // 하드코어 패왕
    LG('hc-band', [[0, '#4a1616'], [0.5, '#1a0808'], [1, '#050202']], 10, 2, 54, 62, true),
    LG('hc-ob', [[0, '#3a0c0c'], [1, '#080202']], 0, 0, 1, 1),
    LG('hc-ob2', [[0, '#7a1c1c'], [0.6, '#2a0808'], [1, '#100303']], 0, 0, 1, 1),
    RG('hc-fl', [[0.58, '#ffe08a'], [0.7, '#ff9a2e'], [0.84, '#e8281e', 0.9], [1, '#6a0606', 0]], 32, 32, 48, true),
    LG('hc-horn', [[0, '#ff4a4a'], [0.18, '#8a1a1a'], [0.5, '#2e0c0c'], [1, '#0a0303']], 0, 0, 1, 1),
    LG('hc-plq', [[0, '#3a0a0a'], [1, '#0a0202']]),
    RG('glow-red', [[0.4, '#ff6a3a', 0.55], [1, '#c4203a', 0]]),
    // 제니스
    LG('cry-l', [[0, '#ffffff'], [0.5, '#e6f8ff'], [1, '#a8e8ff']], 0, 0, 1, 1),
    LG('cry-d', [[0, '#c8b8ff'], [0.55, '#7a6ae0'], [1, '#2a1060']], 0, 0, 1, 1),
    LG('prism', [[0, '#ff9be8'], [0.3, '#a99bff'], [0.55, '#7fe0ff'], [0.8, '#fff08a'], [1, '#ffb36b']], 0, 0, 1, 1),
    LG('zen-gold', [[0, '#ffffff'], [0.45, '#ffe08a'], [1, '#9a6a08']]),
    LG('zen-glass', [[0, '#ffffff', 0.55], [0.45, '#ffffff', 0.08], [1, '#2a1060', 0.35]], 10, 2, 54, 62, true),
    LG('zen-plq', [[0, '#4a2aa0'], [1, '#1a0840']]),
    RG('glow-zen', [[0.4, '#fffbe8', 0.7], [0.7, '#e6d8ff', 0.35], [1, '#a99bff', 0]]),
    // 이클립스
    LG('ecl-band', [[0, '#3a0a0c'], [0.5, '#050102'], [1, '#220406']], 10, 2, 54, 62, true),
    RG('ecl-fl', [[0.58, '#fffaf0'], [0.66, '#ffcf6a'], [0.78, '#ff4a2e'], [0.9, '#a8100e', 0.7], [1, '#5a0004', 0]], 32, 32, 52, true),
    RG('ecl-fl2', [[0.5, '#fffaf0'], [0.68, '#ffcf6a'], [1, '#ff4a2e', 0.2]], 32, -7, 17, true),
    LG('ecl-ob', [[0, '#ff9a6a'], [0.4, '#5a0a10'], [1, '#0a0204']], 0, 0, 1, 1),
    LG('ecl-loop', [[0, '#fff3c4'], [0.3, '#ffcf6a'], [0.65, '#ff4a2e'], [1, '#8a0a0e']], 1, 0, 0, 0),
    RG('glow-ecl', [[0.4, '#ff7a3a', 0.6], [0.75, '#c42018', 0.25], [1, '#5a0004', 0]]),
    // 셀레스티얼
    LG('cel-band', [[0, '#ffffff'], [0.35, '#fff6dc'], [0.7, '#e8d29a'], [1, '#a8883a']], 10, 2, 54, 62, true),
    LG('cel-f', [[0, '#fffdf3'], [0.6, '#f3d98b'], [1, '#c8a040']], 0, 0, 1, 1),
    RG('glow-cel', [[0.4, '#fffbe8', 0.75], [0.7, '#fff0c0', 0.3], [1, '#ffe39a', 0]]),
    // 노바
    LG('nova-band', [[0, '#2a7ad8'], [0.45, '#0b2f6e'], [1, '#040c22']], 10, 2, 54, 62, true),
    LG('ice-l', [[0, '#ffffff'], [0.5, '#c8f4ff'], [1, '#7fd8ff']], 0, 0, 1, 1),
    LG('ice-d', [[0, '#5fb8f0'], [0.6, '#1d5fb8'], [1, '#0b2f6e']], 0, 0, 1, 1),
    RG('glow-nova', [[0.4, '#bff3ff', 0.65], [0.75, '#5fd8ff', 0.25], [1, '#1d5fb8', 0]]),
    // 시즌 정복자
    LG('s1-band', [[0, '#ff7a7a'], [0.35, '#c4203a'], [0.75, '#6a0a18'], [1, '#3a0408']], 10, 2, 54, 62, true),
    LG('s1-flag', [[0, '#ff5a6a'], [0.5, '#c4203a'], [1, '#6a0a18']]),
    LG('s1-rib', [[0, '#e8384a'], [0.5, '#a8182c'], [1, '#6a0a18']]),
    LG('s2-band', [[0, '#fff2d0'], [0.15, '#ffd27a'], [0.35, '#ff8a3d'], [0.55, '#e0457b'], [0.78, '#6b3fa0'], [1, '#1b1530']], 32, 0.6, 32, 63.4, true),
    RG('sun', [[0, '#fffbe8'], [0.45, '#ffd27a'], [0.8, '#ff8a3d'], [1, '#e0457b']], 0.5, 0.62, 0.6),
    LG('s2-cloud', [[0, '#ffb0a0'], [0.5, '#e0457b'], [1, '#6b3fa0']]),
    LG('s2-plq', [[0, '#40246a'], [1, '#1b1530']]),
    RG('glow-dusk', [[0.3, '#ffd27a', 0.7], [0.7, '#ff8a3d', 0.3], [1, '#e0457b', 0]], 32, -2, 34, true),
    // 백룸 정복자
    RG('br-vig', [[0.5, '#3a2c08', 0], [1, '#2a2006', 0.62]], 32, 32, 52, true),
    RG('br-light', [[0, '#fffdf2', 0.85], [1, '#fffbe0', 0]], 32, -6, 40, true),
  ].join('');
  let defsOn = false;
  function defs() { if (defsOn || typeof document === 'undefined' || !document.body) return; defsOn = true; const d = document.createElement('div'); d.innerHTML = `<svg class="svg-defs" id="pzDefs" width="0" height="0" aria-hidden="true" focusable="false"><defs>${DEFS}</defs></svg>`; document.body.appendChild(d.firstChild); }

  // 입자: [x%, y%, 크기%, 지연 s, 길이 s, 추가 스타일]
  const parts = (L) => L.map(([x, y, w, d, du, ex]) => `<b style="left:${x}%;top:${y}%;--z:${w}%;animation-delay:${d}s;animation-duration:${du}s${ex ? ';' + ex : ''}"></b>`).join('');
  const Z = {};

  // ================= 정점의 베테랑 (레벨 랭킹 1위): 정상에 꽂힌 '1' 깃발 · 산맥과 햇살 · 금·초록 두 겹 월계관 · 경험치가 차오르는 띠 =================
  Z.champ_lv = (() => {
    const rays = around(32, (a, i) => { const L = i % 2 ? 41 : 48, w = i % 2 ? 1.7 : 2.6; return `<path d="M${q(28, a - w)}L${q(L, a)}L${q(28, a + w)}z"/>`; });
    // 산: 꼭대기 (x, y) · 밑 너비 w · 높이 h — 왼쪽 밝은 면 · 오른쪽 그늘 면 · 눈 덮인 꼭대기 · 뒤에서 비치는 금빛 테두리
    const peak = (x, y, w, h) => { const b = y + h, xl = x - w / 2, xr = x + w / 2, xm = x - w * 0.06, s = h * 0.3;
      return `<path d="M${f(x)} ${f(y)}L${f(xl)} ${f(b)}H${f(xm)}z" fill="url(#pzg-rock-l)"/><path d="M${f(x)} ${f(y)}L${f(xm)} ${f(b)}H${f(xr)}z" fill="url(#pzg-rock)"/>`
        + `<path d="M${f(x)} ${f(y)}L${f(x - s * 0.72)} ${f(y + s)}l${f(s * 0.24)} ${f(-s * 0.18)} ${f(s * 0.2)} ${f(s * 0.26)} ${f(s * 0.28)} ${f(-s * 0.3)}z" fill="#ffffff"/><path d="M${f(x)} ${f(y)}L${f(x - s * 0.06)} ${f(y + s * 0.8)}l${f(s * 0.3)} ${f(-s * 0.22)} ${f(s * 0.36)} ${f(s * 0.12)}z" fill="#c8dcea"/>`
        + `<path d="M${f(xl)} ${f(b)}L${f(x)} ${f(y)}L${f(xr)} ${f(b)}" fill="none" stroke="#ffe7a0" stroke-width=".55" stroke-linejoin="round" opacity=".9"/>`; };
    const back = `<circle cx="32" cy="32" r="46" fill="url(#pzg-glow-gold)"/><g fill="url(#pzg-lv-ray)">${rays}</g>` + peak(18.5, -7, 26, 17) + peak(45.5, -8, 26, 18) + peak(32, -16.5, 38, 27);
    const spin = `<circle cx="32" cy="32" r="43.5" fill="none" stroke="#ffe08a" stroke-width=".45" stroke-dasharray=".6 2" opacity=".75"/>` + around(12, (a) => spark(...P(43.5, a), 1.8, '#fff3c4'), 15);
    const bez = bezel({ rim: 'url(#pzg-gold-r)', rimI: 'url(#pzg-gold-ri)', band: 'url(#pzg-lv-band)',
      deco: `<path class="pz-xp" pathLength="100" d="M32 4.8a27.2 27.2 0 1 1 0 54.4a27.2 27.2 0 1 1 0-54.4" fill="none" stroke="#d8ff8a" stroke-width="4.4" opacity=".55"/>`
        + around(30, (a) => `<path d="M${q(24.8, a)}L${q(29.6, a)}" stroke="#04220e" stroke-width=".6"/>`)
        + circ(27.2, 0.35, '#fff3c4', ' opacity=".35"') });
    // 월계관: 오른쪽을 그리고 좌우 대칭 — 바깥 잎 금, 안쪽 잎 초록 (아래에서 위로 갈수록 작게)
    let wr = `<path d="${arcD(35.4, 44, 168)}" fill="none" stroke="#6b4a08" stroke-width="1.1" stroke-linecap="round"/>`;
    for (let i = 0; i < 9; i++) { const a = 165 - i * 14.6, L = 8.6 - i * 0.42, [xo, yo] = P(36.2, a), [xi, yi] = P(35.4, a + 3); wr += leaf(xi, yi, a - 112, L * 0.8, 2.6, 'url(#pzg-leafg)', '#0c3a14') + leaf(xo, yo, a - 58, L, 2.9, 'url(#pzg-goldd)', '#6b4505'); if (i % 3 === 1) { const [bx, by] = P(38, a - 7); wr += `<circle cx="${f(bx)}" cy="${f(by)}" r=".95" fill="#fff3c4" stroke="#8a5a08" stroke-width=".3"/>`; } }
    const orn = mir(wr)
      + `<path d="M32 -16.5V-24" stroke="#3a2402" stroke-width=".9" stroke-linecap="round"/><g class="pz-wav"><path d="M32.2 -24C35 -25.4 38.4 -22.6 42.6 -24V-18.4C38.4 -17 35 -19.8 32.2 -18.4z" fill="url(#pzg-gold)" stroke="#7a4e05" stroke-width=".5"/>${txt(37.3, -19.4, '1', 4.6, '#3a2402', 0)}</g>`
      + `<circle cx="32" cy="-16.5" r="1" fill="#fff3c4"/>`
      + ribbon(68.6, 38, 7.6, 'url(#pzg-lv-rib)', '#0c3a14', '#ffd76a', 'VETERAN', 4.9, '#fff3c4', 0.9)
      + cab(32, 62, 2.2, '#5fe07a');
    const fx = parts([[18, 18, 6, 0, 5.2], [72, 14, 5, -1.6, 6], [10, 46, 5, -3.1, 5.6], [84, 40, 6, -2.2, 5], [40, 8, 4.5, -4.2, 6.4]]);
    return { back, spin, bez, orn, fx, under: '<i class="pf-rays lv"></i>' };
  })();

  // ================= 랭크 챔피언 (랭크 티어 랭킹 1위): 훈장 별 두 겹 · 14개 티어 보석이 도는 고리 · 제왕관 · 큰 날개 · CHAMPION 띠 =================
  Z.champ_tier = (() => {
    const back = `<circle cx="32" cy="32" r="46" fill="url(#pzg-glow-violet)"/>` + fstar(32, 32, 8, 48, 29, 0, 'url(#pzg-ct-l)', 'url(#pzg-ct-d)', '#fff', 0.4)
      + fstar(32, 32, 8, 41, 28.5, 22.5, 'url(#pzg-goldd)', 'url(#pzg-goldk)', '#5a3a04', 0.35);
    const spin = circ(37.4, 0.5, '#ffe08a', ' opacity=".85"') + RANK_TIERS.map((T, i) => { const a = i * 360 / RANK_TIERS.length, [x, y] = P(37.4, a); return `<g transform="rotate(${f(a)} ${f(x)} ${f(y)})">${gem(x, y, 2.7, T.c[1], '#fff', 0.45)}</g>`; }).join('');
    const spin2 = `<circle cx="32" cy="32" r="44" fill="none" stroke="#c8b4ff" stroke-width=".4" stroke-dasharray="1.2 2.6" opacity=".7"/>` + around(8, (a) => spark(...P(44, a), 1.6, '#fff'), 22.5);
    const bez = bezel({ rim: 'url(#pzg-gold-r)', rimI: 'url(#pzg-gold-ri)', band: 'url(#pzg-ct-band)',
      deco: circ(27.2, 0.45, '#ffe08a', ' stroke-dasharray=".5 1.4" opacity=".8"') + around(8, (a) => { const [x, y] = P(27.2, a); return `<g transform="rotate(${a} ${f(x)} ${f(y)})">${gem(x, y, 2, '#ffd76a', '#6b4505', 0.35)}</g>`; }, 22.5) });
    // 날개(왼쪽을 그리고 대칭): 뒤 큰 깃 · 가운데 하늘빛 깃 · 앞 금빛 덮깃
    let w = '';
    for (let i = 0; i < 6; i++) { const ra = 302 - i * 9, [x, y] = P(30.4, ra), a = 318 - i * 14.5, L = [21, 23, 22, 19.5, 16.5, 13][i]; w += feather(x, y, a, L, 3.3, 'url(#pzg-ct-wing)', '#2a4a8a', 0.4); }
    for (let i = 0; i < 5; i++) { const ra = 298 - i * 10, [x, y] = P(30.6, ra), a = 312 - i * 15; w += feather(x, y, a, [14, 15, 14, 12, 10][i], 2.8, 'url(#pzg-ct-wing2)', '#1a3a7a', 0.4); }
    for (let i = 0; i < 4; i++) { const ra = 292 - i * 11, [x, y] = P(31, ra), a = 300 - i * 18; w += leaf(x, y, a, 7.2, 2.4, 'url(#pzg-goldd)', '#6b4505'); }
    const crown = `<path d="M23 0.5Q32 -15 41 0.5z" fill="url(#pzg-ct-vel)"/>`
      + `<path d="M19.6 4.8L18 -6.2L23.8 -1.8L26 -10.6L32 -4.4L38 -10.6L40.2 -1.8L46 -6.2L44.4 4.8z" fill="url(#pzg-gold)" stroke="#6b4505" stroke-width=".7" stroke-linejoin="round"/>`
      + `<path d="M19.4 2.6Q32 0.2 44.6 2.6L44.2 5.8Q32 3.6 19.8 5.8z" fill="url(#pzg-goldd)" stroke="#6b4505" stroke-width=".5"/>`
      + cab(32, 3.4, 1.5, '#ff3b6a') + cab(25.6, 3.9, 1.05, '#7ad7ff') + cab(38.4, 3.9, 1.05, '#7ad7ff')
      + [[18, -6.2], [26, -10.6], [38, -10.6], [46, -6.2]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.2" fill="#fff" stroke="#b89848" stroke-width=".3"/>`).join('')
      + `<path d="M32 -14.6V-10.6" stroke="#6b4505" stroke-width=".8"/><circle cx="32" cy="-12.4" r="2.5" fill="url(#pzg-gold)" stroke="#6b4505" stroke-width=".5"/>` + spark(32, -17.6, 3.6, '#fff');
    const orn = mir(w) + crown + gem(32, 61.6, 3, '#c084fc', '#fff', 0.5)
      + ribbon(68.6, 40, 7.6, 'url(#pzg-ct-vel)', '#1e0a46', '#ffd76a', 'CHAMPION', 4.8, '#fff3c4', 0.7);
    const fx = parts([[14, 14, 7, 0, 2.6], [82, 22, 6, -0.9, 2.8], [8, 70, 5, -1.7, 2.4], [86, 74, 6.5, -0.4, 3], [50, 4, 5, -2.1, 2.6]]);
    return { back, spin, spin2, bez, orn, fx, under: '<i class="pf-rays"></i>' };
  })();

  // ================= 하드코어 패왕 (하드코어 랭킹 1위): 소용돌이 칼날 태양 · 넘실대는 불길 · 룬 고리 · 마그마가 갈라진 현무암 띠 · 굽은 두 뿔 · 칼날 관 =================
  Z.champ_hc = (() => {
    const blades = around(18, (a, i) => { const L = i % 2 ? 11 : 19, [x, y] = P(28.5, a); return crystal(x, y, a + 14, L, i % 2 ? 2.6 : 3.4, 'url(#pzg-hc-ob2)', 'url(#pzg-hc-ob)', '#c4203a', 0.45, 0.4); }, 10);
    const back = `<circle cx="32" cy="32" r="45" fill="url(#pzg-glow-red)"/>` + blades;
    const fl = (n, r, L0, L1, w, k) => Array.from({ length: n }, (_, i) => { const a = -100 + i * 200 / (n - 1), [x, y] = P(r, a); return flame(x, y, a, L0 + rnd(i, k) * (L1 - L0), w, 'url(#pzg-hc-fl)', (rnd(i, k + 3) - 0.5) * 0.7); }).join('');
    const flA = fl(11, 29, 9, 17, 4.2, 1), flB = fl(9, 29.5, 7, 12, 3.2, 7);
    // 봉인 고리: 글자처럼 보이지 않는 도형 기호(삼각 · 갈퀴 · 눈 · 겹 갈매기 · 단검 · 마름모)와 점
    const R = ['M0 -1.7L1.5 1.1H-1.5z', 'M0 1.8V-1.6M-1.2 -1.6V-.5Q0 .5 1.2 -.5V-1.6', 'M-1.7 0Q0 -1.5 1.7 0Q0 1.5 -1.7 0zM0 -.45V.45', 'M-1.2 -1.5L0 -.3L1.2 -1.5M-1.2 .3L0 1.5L1.2 .3', 'M0 -1.9V1.9M-1.1 -.7H1.1', 'M0 -1.6L1.1 0L0 1.6L-1.1 0z'];
    const spin = circ(35.2, 0.5, '#ff3352', ' opacity=".7"') + circ(40.2, 0.4, '#ff3352', ' opacity=".5"')
      + `<g fill="none" stroke="#ff4a3a" stroke-width=".6" stroke-linecap="round" stroke-linejoin="round" opacity=".9">${around(18, (a, i) => { const [x, y] = P(37.7, a); return `<path d="${R[i % R.length]}" transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"/>`; })}</g>`
      + around(18, (a) => `<circle cx="${f(P(37.7, a)[0])}" cy="${f(P(37.7, a)[1])}" r=".45" fill="#ff6a4a"/>`, 10);
    // 마그마 균열: 띠를 따라 번개처럼 갈라지고 가지를 침
    let cr = ''; for (let i = 0; i < 7; i++) { const a0 = 8 + i * 51.4 + (rnd(i) - 0.5) * 16; let br = ''; cr += `M${q(27.2 + (rnd(i, 9) - 0.5) * 3, a0)}`;
      for (let k = 1; k <= 6; k++) { const r = Math.max(25.3, Math.min(29.2, 27.2 + (rnd(i, k) - 0.5) * 4)), a = a0 + k * 2.7; cr += `L${q(r, a)}`; if (k === 3) br = `M${q(r, a)}L${q(r + (rnd(i, 20) > 0.5 ? 1.5 : -1.5), a + 1.6)}L${q(r + (rnd(i, 20) > 0.5 ? 1.9 : -1.9), a + 3)}`; }
      cr += br; }
    const bez = bezel({ rim: 'url(#pzg-iron-r)', rimI: 'url(#pzg-iron-ri)', band: 'url(#pzg-hc-band)',
      deco: `<g class="pz-mag" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${cr}" stroke="#ff3a10" stroke-width="1.6" opacity=".55"/><path d="${cr}" stroke="#ff8a1e" stroke-width=".8"/><path d="${cr}" stroke="#ffe8a0" stroke-width=".3"/></g>`,
      after: around(12, (a) => { const [x, y] = P(30.5, a); return `<circle cx="${f(x)}" cy="${f(y)}" r=".62" fill="#b8bec6" stroke="#000" stroke-width=".25"/>`; }, 15) });
    // 뿔(왼쪽 → 대칭): 밑동은 어둡고 끝은 붉게 달아오름 · 마디 결
    const horn = `<path d="M9.4 14.6C-6 9 -10.4 -7.6 -3 -18.6C-5 -6.4 1.6 1.6 17.4 7.4z" fill="url(#pzg-hc-horn)" stroke="#000" stroke-width=".55" stroke-linejoin="round"/>`
      + `<path d="M7.2 12.6Q9.6 9.4 13.8 8.6M2.6 8.2Q5 5 9.2 5.2M-1.6 2.6Q.4 -.4 3.8 -.6M-4.2 -4Q-2.8 -6.4 -.4 -7M-4.6 -10.2Q-3.6 -11.6 -2.2 -12" fill="none" stroke="#ff4a3a" stroke-width=".5" opacity=".6"/>`;
    const blade = [-2, -1, 0, 1, 2].map((k) => crystal(32 + k * 5.6, 3.2 + Math.abs(k) * 0.9, k * 15, 18 - Math.abs(k) * 4, 2.5, 'url(#pzg-hc-ob2)', 'url(#pzg-hc-ob)', '#ff3352', 0.45)).join('');
    const spikes = [146, 158, 202, 214].map((a, i) => { const [x, y] = P(30, a); return crystal(x, y, a, i % 3 ? 10.5 : 8, 2.3, 'url(#pzg-hc-ob2)', 'url(#pzg-hc-ob)', '#ff3352', 0.4); }).join('');
    const orn = mir(horn) + blade + `<path d="M32 -6.2L37.4 -0.6L32 5L26.6 -0.6z" fill="#c4203a" stroke="#ffb02e" stroke-width=".9"/><path d="M32 -6.2L26.6 -0.6H32z" fill="#fff" opacity=".3"/>` + txt(32, 1.6, '1', 6, '#fff', 0)
      + spikes + plaque(67.6, 30, 7.4, 'url(#pzg-hc-plq)', '#ff3352', 'SUPREME', 4.7, '#ffd0b0', 0.7) + gem(32, 61.8, 2.4, '#ff3352', '#ffb02e', 0.5);
    const fx = parts([[22, 76, 3.2, 0, 2.6], [34, 80, 2.6, -0.8, 3], [62, 78, 3, -1.5, 2.4], [74, 72, 2.4, -2.1, 2.8], [12, 60, 2.6, -1.1, 3.2], [86, 58, 3, -0.3, 2.7], [48, 84, 2.2, -1.9, 3.4]]);
    return { back, spin, spin2: null, bez, orn, fx, under: `<i class="pz-l pz-flame"><svg viewBox="-20 -20 104 104" aria-hidden="true">${flA}</svg></i><i class="pz-l pz-flame b"><svg viewBox="-20 -20 104 104" aria-hidden="true">${flB}</svg></i>` };
  })();

  // ================= 제니스 (최상위 티어): 수정 첨탑 십자판 · 프리즘 빛살 · 흐르는 무지개 띠 · 첨탑 왕관과 후광 · 프리즘 칼날·금 깃털 세 겹 날개 =================
  Z.zenith = (() => {
    const PC = ['#ff9be8', '#a99bff', '#7fe0ff', '#fff08a', '#ffb36b'];
    const back = `<circle cx="32" cy="32" r="47" fill="url(#pzg-glow-zen)"/>`
      + [45, 135, 225, 315].map((a) => crystal(32, 32, a, 41, 6.4, 'url(#pzg-zen-gold)', 'url(#pzg-goldk)', '#fff3c4', 0.3, 0.42)).join('')
      + [0, 90, 180, 270].map((a) => crystal(32, 32, a, a % 180 ? 45 : 52, 10, 'url(#pzg-cry-l)', 'url(#pzg-cry-d)', '#fff', 0.4, 0.36)).join('');
    const spin = around(24, (a, i) => { const L = i % 2 ? 39 : 46, w = i % 2 ? 1 : 1.6; return `<path d="M${q(30, a - w)}L${q(L, a)}L${q(30, a + w)}z" fill="${PC[i % 5]}" opacity=".8"/>`; }, 7.5);
    const spin2 = around(24, (a, i) => { const [x, y] = P(42, a); return i % 2 ? `<circle cx="${f(x)}" cy="${f(y)}" r=".7" fill="#fff"/>` : `<g transform="rotate(${f(a)} ${f(x)} ${f(y)})">${gem(x, y, 1.7, PC[(i / 2) % 5], '#fff', 0.35)}</g>`; });
    const bez = bezel({ rim: 'url(#pzg-zen-r)', rimI: 'url(#pzg-zen-ri)', band: null,
      deco: circ(27.2, 5.2, 'url(#pzg-zen-glass)') + around(12, (a) => `<path d="M${q(24.8, a)}L${q(29.7, a)}" stroke="#fff" stroke-width=".4" opacity=".55"/>`, 15) });
    let w = '';
    for (let i = 0; i < 3; i++) { const [x, y] = P(30.4, 298 - i * 14); w += crystal(x, y, 304 - i * 17, [25, 22, 17][i], 2.8, 'url(#pzg-prism)', 'url(#pzg-cry-d)', '#fff', 0.4); }
    for (let i = 0; i < 5; i++) { const [x, y] = P(30.2, 300 - i * 9); w += feather(x, y, 308 - i * 14, 18 - i * 2, 2.9, i % 2 ? '#fffdf3' : 'url(#pzg-zen-gold)', '#9a6a08', 0.4); }
    for (let i = 0; i < 4; i++) { const [x, y] = P(30.8, 292 - i * 10); w += leaf(x, y, 290 - i * 16, 7.6, 2.3, 'url(#pzg-zen-gold)', '#7a4e05'); }
    const cry = (x, y, a, L, wd) => crystal(x, y, a, L, wd, 'url(#pzg-cry-l)', 'url(#pzg-cry-d)', '#fff', 0.45, 0.55);
    const orn = mir(w)
      + `<ellipse cx="32" cy="-6" rx="16" ry="4.6" fill="none" stroke="#fff6d0" stroke-width="5" opacity=".3"/><ellipse cx="32" cy="-6" rx="16" ry="4.6" fill="none" stroke="url(#pzg-prism)" stroke-width="2"/>`
      + cry(19.6, 6.6, -34, 9, 2) + cry(44.4, 6.6, 34, 9, 2) + cry(25.2, 4.6, -15, 14, 2.7) + cry(38.8, 4.6, 15, 14, 2.7) + cry(32, 3.6, 0, 22, 3.7)
      + `<path d="M19.6 5.2Q32 1 44.4 5.2L43.6 9Q32 5.4 20.4 9z" fill="url(#pzg-zen-gold)" stroke="#7a4e05" stroke-width=".6"/>` + cab(32, 5.4, 1.6, '#ff9be8') + cab(26, 6, 1.1, '#7fe0ff') + cab(38, 6, 1.1, '#7fe0ff')
      + cry(32, 70.6, 180, 10, 2.3) + plaque(67, 32, 7.6, 'url(#pzg-zen-plq)', '#ffd76a', 'ZENITH', 5.1, '#fff3c4', 0.9) + gem(15, 67, 2.4, '#ff9be8') + gem(49, 67, 2.4, '#7fe0ff') + gem(32, 61.4, 2.6, '#fff08a', '#fff', 0.5);
    const fx = parts([[50, 1, 9, 0, 2.2], [10, 30, 6, -0.7, 2.6, '--c:#7fe0ff'], [88, 34, 6, -1.4, 2.4, '--c:#ff9be8'], [20, 84, 5, -1.9, 2.8, '--c:#fff08a'], [80, 82, 5.5, -1.1, 2.5, '--c:#a99bff']]);
    return { back, spin, spin2, bez, orn, fx, under: '<i class="pz-band"></i>' };
  })();

  // ================= 이클립스: 일식 코로나(제각각 길이의 불꽃 혀) · 검은 띠를 도는 다이아몬드 반지 섬광 · 위에 검은 태양 · 양옆 홍염 고리 · 아래 초승달 받침 =================
  Z.eclipse = (() => {
    const fl = Array.from({ length: 30 }, (_, i) => { const a = i * 12 + (rnd(i) - 0.5) * 5, L = (9 + rnd(i, 3) * 13) * (i % 2 ? 0.62 : 1), [x, y] = P(28.4, a); return flame(x, y, a, L, 3.3, 'url(#pzg-ecl-fl)', (rnd(i, 5) - 0.5) * 0.9); }).join('');
    const back = `<circle cx="32" cy="32" r="46" fill="url(#pzg-glow-ecl)"/>` + fl;
    const spin = `<g stroke="#ffcf6a" stroke-width=".35" opacity=".55">${around(40, (a, i) => `<path d="M${q(31.5, a)}L${q(36 + rnd(i, 9) * 10, a)}"/>`)}</g>`;
    const spin2 = `<circle cx="32" cy="32" r="45" fill="none" stroke="#ff4a2e" stroke-width=".4" stroke-dasharray=".8 3" opacity=".6"/>` + around(6, (a) => `<circle cx="${f(P(45, a)[0])}" cy="${f(P(45, a)[1])}" r=".9" fill="#ffcf6a"/>`, 30);
    const bez = bezel({ rim: 'url(#pzg-ecl-r)', rimI: 'url(#pzg-ecl-ri)', band: 'url(#pzg-ecl-band)', deco: circ(29.55, 0.35, '#ffcf6a', ' opacity=".8"') + circ(25, 0.3, '#ff4a2e', ' opacity=".6"') });
    // 홍염 고리: 테에서 솟아 바깥으로 휘었다 다시 테로 (굵은 붉은 선 + 가는 흰 선 + 흐르는 빛)
    const prom = (a0, a1, c1, c2) => { const S = q(31, a0), E = q(31, a1), k = 0.2, ic = (c) => f(c[0] + (32 - c[0]) * k) + ' ' + f(c[1] + (32 - c[1]) * k), oc = (c) => c[0] + ' ' + c[1];
      return `<path d="M${S}C${oc(c1)} ${oc(c2)} ${E}C${ic(c2)} ${ic(c1)} ${S}z" fill="url(#pzg-ecl-loop)" stroke="#ff4a2e" stroke-width=".5" stroke-linejoin="round"/><path d="M${S}C${ic(c1)} ${ic(c2)} ${E}" fill="none" stroke="#fff3c4" stroke-width=".45" opacity=".8"/><path class="pz-flow" d="M${S}C${oc(c1)} ${oc(c2)} ${E}"/>`; };
    const loops = `<g opacity=".3"><path d="M${q(31, 236)}C-10 60 -18 40 ${q(31, 264)}M${q(31, 280)}C-18 26 -11 4 ${q(31, 308)}" fill="none" stroke="#ff4a2e" stroke-width="4" stroke-linecap="round"/></g>` + prom(238, 262, [-8, 57], [-15, 41]) + prom(282, 306, [-15, 25], [-9, 7]);
    const sun = Array.from({ length: 16 }, (_, i) => { const a = i * 22.5 + 6, [x, y] = P(8.2, a, 32, -7); return flame(x, y, a, i % 2 ? 4 : 7, 1.7, 'url(#pzg-ecl-fl2)', (rnd(i, 4) - 0.5) * 0.6); }).join('')
      + `<circle cx="32" cy="-7" r="8.4" fill="#050102" stroke="url(#pzg-gold)" stroke-width="1.1"/><circle cx="32" cy="-7" r="6.9" fill="none" stroke="#ff4a2e" stroke-width=".4" opacity=".7"/>`
      + `<circle cx="38.4" cy="-12.2" r="3.4" fill="#fffaf0" opacity=".35"/>` + spark(38.4, -12.2, 5.6, '#fffaf0');
    const orn = mir(loops) + sun
      + `<path d="M23.2 61.4A8.8 8.8 0 0 0 40.8 61.4A11 11 0 0 1 23.2 61.4z" fill="url(#pzg-ecl-ob)" stroke="#ffcf6a" stroke-width=".6"/>` + gem(32, 65.6, 2.6, '#ff3b1f', '#ffcf6a', 0.5)
      + crystal(22.6, 61.6, 214, 6, 1.6, 'url(#pzg-ecl-ob)', '#0a0204', '#ff5a2a', 0.35) + crystal(41.4, 61.6, 146, 6, 1.6, 'url(#pzg-ecl-ob)', '#0a0204', '#ff5a2a', 0.35);
    const fx = parts([[16, 22, 2.6, 0, 3], [84, 28, 2.2, -1, 3.4], [10, 64, 2.4, -1.8, 2.8], [88, 70, 2.8, -0.6, 3.2], [30, 88, 2.2, -2.4, 3.6], [68, 90, 2.4, -1.3, 3]]);
    return { back, spin, spin2, bez, orn, fx, under: '<i class="pz-dring"><b></b></i>' };
  })();

  // ================= 셀레스티얼: 천구 고리 두 개가 도는 후광 · 여덟 갈래 별 고리 · 금 세공 상아 띠 · 여섯 날개(세라핌) · 떠 있는 고리 후광 · 별 펜던트 =================
  Z.celestial = (() => {
    const back = `<circle cx="32" cy="32" r="46" fill="url(#pzg-glow-cel)"/><g stroke="#f3d98b" stroke-width=".35" opacity=".6">${around(40, (a, i) => `<path d="M${q(31.5, a)}L${q(i % 2 ? 39 : 44, a)}"/>`)}</g>`;
    const orb = (a, rx, ry, t) => { const x = 32 + Math.cos(t * D) * rx, y = 32 + Math.sin(t * D) * ry; return `<g transform="rotate(${a} 32 32)"><circle cx="${f(x)}" cy="${f(y)}" r="1.5" fill="#fffdf3" stroke="#a8780a" stroke-width=".35"/></g>`; };
    const spin = `<g fill="none" stroke="#fff6d0" stroke-width="2.6" opacity=".25"><ellipse cx="32" cy="32" rx="42" ry="12.5" transform="rotate(-28 32 32)"/><ellipse cx="32" cy="32" rx="42" ry="12.5" transform="rotate(28 32 32)"/></g>`
      + `<g fill="none" stroke="url(#pzg-gold)" stroke-width="1.1"><ellipse cx="32" cy="32" rx="42" ry="12.5" transform="rotate(-28 32 32)"/><ellipse cx="32" cy="32" rx="42" ry="12.5" transform="rotate(28 32 32)"/></g>` + orb(-28, 42, 12.5, 200) + orb(28, 42, 12.5, -20) + orb(-28, 42, 12.5, 30) + orb(28, 42, 12.5, 160);
    const spin2 = around(12, (a) => star(...P(38.6, a), 8, 1.9, 0.7, 0, '#fffbe8'), 15);
    const bez = bezel({ rim: 'url(#pzg-gold-r)', rimI: 'url(#pzg-gold-ri)', band: 'url(#pzg-cel-band)',
      deco: `<g fill="none" stroke="#b8862a" stroke-width=".55">${around(16, (a) => `<path d="M${q(25.5, a - 7)}Q${q(29.6, a)} ${q(25.5, a + 7)}"/>`)}</g>` + around(16, (a) => `<circle cx="${f(P(28.5, a)[0])}" cy="${f(P(28.5, a)[1])}" r=".45" fill="#a8780a"/>`, 11.25)
        + around(4, (a) => cab(...P(27.2, a), 1.5, '#a9d8ff'), 45) });
    // 여섯 날개(세라핌): 가운데 큰 날개는 테 옆에서 위로 휘어 오르는 팔을 따라 깃이 아래(뿌리) → 위(끝)로 돌며 길어짐,
    //  위 작은 날개는 후광 쪽으로, 아래 작은 날개는 펜던트 쪽으로 접힘 — 왼쪽을 그리고 좌우 대칭
    const fan = (ra, dirs, Ls, wd) => { const [x, y] = P(30.4, ra); return dirs.map((a, i) => feather(x, y, a, Ls[i], wd, i % 2 ? '#fffdf3' : 'url(#pzg-cel-f)', '#a8780a', 0.4)).join(''); };
    const big = (() => { let fe = '', cov = '', arm = ''; for (let k = 7; k >= 0; k--) { const t = k / 7, x = 4 - 21 * t, y = 23 - 22 * Math.pow(t, 1.25), a = 244 + 78 * t, L = 11 + 10 * Math.sin(t * Math.PI * 0.8);
      fe += feather(x, y, a, L, 3.6, k % 2 ? '#fffdf3' : 'url(#pzg-cel-f)', '#a8780a', 0.4); cov += feather(x, y, a + 12, L * 0.42, 2.6, 'url(#pzg-cel-f)', '#8a6a10', 0.35); arm = `L${f(x)} ${f(y)}` + arm; }
      return fe + cov + `<path d="${arm.replace(/^L/, 'M')}" fill="none" stroke="url(#pzg-gold)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`; })();
    const w = fan(214, [198, 210, 222], [9.5, 11.5, 10], 2.7) + fan(334, [352, 341, 330], [9, 11.5, 10.5], 2.7) + big;
    const orn = mir(w)
      + `<ellipse cx="32" cy="-9" rx="13.5" ry="3.9" fill="none" stroke="#fff6d0" stroke-width="4.6" opacity=".38"/><ellipse cx="32" cy="-9" rx="13.5" ry="3.9" fill="none" stroke="url(#pzg-gold)" stroke-width="2"/><ellipse cx="32" cy="-9.4" rx="13" ry="3.4" fill="none" stroke="#fff" stroke-width=".45" opacity=".8"/>`
      + gem(32, 1.4, 3.4, '#a9d8ff') + spark(32, -16.4, 3, '#fffbe8')
      + `<path d="M32 61.6V64.4" stroke="#a8780a" stroke-width=".7" stroke-dasharray=".7 .5"/>` + fstar(32, 69.4, 8, 7, 3, 0, 'url(#pzg-cel-f)', 'url(#pzg-goldk)', '#7a5a10', 0.35) + cab(32, 69.4, 1.6, '#a9d8ff');
    const fx = parts([[14, 10, 6, 0, 6.4], [78, 6, 5.5, -2.6, 7], [46, 2, 5, -4.4, 6.6]]) + `<s>${parts([[24, 86, 2.4, 0, 3.4], [64, 84, 2, -1.2, 3], [10, 52, 2.2, -2, 3.6], [88, 48, 2.4, -0.6, 3.2]])}</s>`;
    return { back, spin, spin2, bez, orn, fx };
  })();

  // ================= 노바: 폭발하는 수정 파편 · 퍼져 나가는 충격파 · 별이 박힌 우주 띠 · 수정 관 위 초신성 핵 · 양옆 수정 무리 · 수정 펜던트 =================
  Z.nova = (() => {
    const sh = Array.from({ length: 16 }, (_, i) => { const a = i * 22.5 + (rnd(i) - 0.5) * 10, L = (10 + rnd(i, 2) * 16) * (i % 2 ? 0.58 : 1), [x, y] = P(27, a); return crystal(x, y, a, L, 2.3 + rnd(i, 4) * 1.2, 'url(#pzg-ice-l)', 'url(#pzg-ice-d)', '#e9fbff', 0.35); }).join('');
    const back = `<circle cx="32" cy="32" r="46" fill="url(#pzg-glow-nova)"/>` + sh;
    const spin = Array.from({ length: 26 }, (_, i) => { const [x, y] = P(33 + rnd(i, 6) * 13, i * 13.8 + rnd(i, 8) * 6); return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.35 + rnd(i, 7) * 0.6)}" fill="#e6f8ff"/>`; }).join('');
    const bez = bezel({ rim: 'url(#pzg-ice-r)', rimI: 'url(#pzg-ice-ri)', band: 'url(#pzg-nova-band)',
      deco: Array.from({ length: 24 }, (_, i) => { const [x, y] = P(25.4 + rnd(i, 11) * 3.8, i * 15 + rnd(i, 12) * 9); return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.22 + rnd(i, 13) * 0.38)}" fill="#fff" opacity="${f(0.55 + rnd(i, 14) * 0.45)}"/>`; }).join('')
        + around(8, (a) => `<path d="M${q(29.4, a)}L${q(27.6, a)}" stroke="#8fe3ff" stroke-width=".7" stroke-linecap="round"/>`) });
    const ice = (x, y, a, L, w) => crystal(x, y, a, L, w, 'url(#pzg-ice-l)', 'url(#pzg-ice-d)', '#e9fbff', 0.4);
    const side = (() => { const [x, y] = P(30.4, 270), [x1, y1] = P(30.4, 244), [x2, y2] = P(30.4, 297); return ice(x1, y1, 238, 8, 1.9) + ice(x2, y2, 304, 8, 1.9) + ice(x, y + 3, 252, 12, 2.4) + ice(x, y - 3, 289, 11, 2.3) + ice(x, y, 270, 16.5, 2.9); })();
    const orn = mir(side)
      + [-34, -17, 17, 34].map((a) => ice(32 + a * 0.2, 3.2 + Math.abs(a) * 0.05, a, Math.abs(a) > 20 ? 10 : 14, 2.3)).join('') + ice(32, 3, 0, 15, 2.8)
      + `<circle cx="32" cy="-9.5" r="7" fill="url(#pzg-glow-white)"/>` + star(32, -9.5, 4, 13, 1.3, 0, '#fff') + star(32, -9.5, 4, 6.6, 1.1, 45, '#bff3ff') + `<circle cx="32" cy="-9.5" r="2.4" fill="#fff"/>`
      + ice(32, 62, 180, 12, 3.2) + ice(30.4, 62.4, 198, 7, 1.8) + ice(33.6, 62.4, 162, 7, 1.8) + cab(32, 62.6, 1.8, '#bff3ff', 'url(#pzg-ice-r)');
    const fx = parts([[16, 14, 6, 0, 2.4], [84, 18, 5, -0.8, 2.8], [12, 80, 5, -1.5, 2.6], [82, 84, 6, -0.3, 2.2]]) + `<s>${parts([[46, 46, 3, 0, 2.4, '--a:-40deg'], [46, 46, 2.6, -0.6, 2.4, '--a:60deg'], [46, 46, 3, -1.2, 2.4, '--a:170deg'], [46, 46, 2.6, -1.8, 2.4, '--a:250deg']])}</s>`;
    return { back, spin, bez, orn, fx, under: '<i class="pz-wave"></i><i class="pz-wave b"></i>' };
  })();

  // ================= 시즌 1 정복자: 엇갈려 꽂힌 두 군기(깃발이 펄럭) · 금별 고리 · 진홍 에나멜 띠 · 위에 S1 금별과 월계 가지 · CONQUEROR 띠 =================
  Z.bp_s1 = (() => {
    const flag = `<path d="M3 76L58.6 -7.4" stroke="#3a2402" stroke-width="2.4" stroke-linecap="round"/><path d="M3 76L58.6 -7.4" stroke="url(#pzg-gold)" stroke-width="1.4" stroke-linecap="round"/><circle cx="3" cy="76" r="1.8" fill="url(#pzg-gold)" stroke="#3a2402" stroke-width=".4"/><path d="M58.6 -7.4l1.4 -5.4 1.6 4.4z" fill="url(#pzg-gold)" stroke="#6b4505" stroke-width=".4"/>`
      + `<g transform="translate(55 -2) scale(1.22) translate(-55 2)"><g class="pz-wav"><path d="M52.6 1.6L57.6 -5.8C62 -4.6 66.4 -8 72.4 -5.8L70 -1.6L74.6 3C68.6 1 64.4 4.6 59.8 3.2L56.6 7.4z" fill="url(#pzg-s1-flag)" stroke="#ffd76a" stroke-width=".6" stroke-linejoin="round"/>${star(63.2, -0.6, 5, 2.4, 1, 0, '#ffd76a')}</g></g>`;
    const back = `<circle cx="32" cy="32" r="45" fill="url(#pzg-glow-gold)"/>` + mir(flag);
    const spin = circ(37.6, 0.4, '#ffd76a', ' opacity=".6"') + around(10, (a) => star(...P(37.6, a), 5, 2.2, 0.9, 0, '#ffd76a', ' stroke="#6b4505" stroke-width=".3"'), 18);
    const bez = bezel({ rim: 'url(#pzg-gold-r)', rimI: 'url(#pzg-gold-ri)', band: 'url(#pzg-s1-band)',
      deco: circ(27.2, 0.4, '#ffe08a', ' stroke-dasharray=".4 1.3" opacity=".8"') + around(10, (a) => star(...P(27.2, a), 5, 1.6, 0.66, a, '#ffd76a'), 0) });
    let lw = ''; for (let i = 0; i < 5; i++) { const a = 160 - i * 12, [x, y] = P(35, a); lw += leaf(x, y, a - 55, 7 - i * 0.4, 2.6, 'url(#pzg-goldd)', '#6b4505'); }
    const sprig = [0, 1, 2].map((i) => leaf(24 - i * 3.4, -1.4 - i * 1.6, 290 - i * 14, 5.6, 2.1, 'url(#pzg-goldd)', '#6b4505')).join('');
    const orn = mir(lw + sprig) + fstar(32, -6.4, 5, 12, 5, 0, 'url(#pzg-gold)', 'url(#pzg-goldk)', '#5a3a04', 0.6) + txt(32, -4.2, 'S1', 5.2, '#7a0a18', 0.2)
      + ribbon(68.6, 42, 7.6, 'url(#pzg-s1-rib)', '#4a0610', '#ffd76a', 'CONQUEROR', 4.6, '#fff3c4', 0.6) + gem(32, 61.8, 2.6, '#ff5a6a', '#ffd76a', 0.5);
    const fx = parts([[12, 26, 6, 0, 2.6], [86, 30, 5.5, -1, 2.8], [18, 76, 5, -1.8, 2.4], [80, 80, 6, -0.5, 3]]);
    return { back, spin, bez, orn, fx };
  })();

  // ================= 시즌 2 정복자 (AFTERGLOW): 구름 너머로 지는 해 · 숨 쉬는 햇살 · 노을 하늘 띠 · 아래로 노을 띠 세 겹(흐르는 빛) · 새 · 첫 별 · AFTERGLOW 명판 =================
  Z.bp_s2 = (() => {
    const rays = Array.from({ length: 13 }, (_, i) => { const a = -78 + i * 13, L = i % 2 ? 15 : 22; return `<path d="M${q(9, a - 3, 32, -1.5)}L${q(L, a, 32, -1.5)}L${q(9, a + 3, 32, -1.5)}z"/>`; }).join('');
    const back = `<circle cx="32" cy="32" r="46" fill="url(#pzg-glow-dusk)"/><g class="pz-sunray" fill="#ffd27a" opacity=".85">${rays}</g>`
      + `<g class="pz-cloud"><ellipse cx="-4" cy="56" rx="15" ry="2.6" fill="#e0457b" opacity=".6"/><ellipse cx="4" cy="62" rx="13" ry="2" fill="#ff8a3d" opacity=".55"/><ellipse cx="-8" cy="67" rx="10" ry="1.6" fill="#6b3fa0" opacity=".6"/></g>`
      + `<g class="pz-cloud b"><ellipse cx="68" cy="55" rx="14" ry="2.4" fill="#6b3fa0" opacity=".65"/><ellipse cx="60" cy="61.5" rx="13" ry="2" fill="#e0457b" opacity=".55"/><ellipse cx="72" cy="66.6" rx="10" ry="1.6" fill="#ff8a3d" opacity=".5"/></g>`;
    const spin = Array.from({ length: 10 }, (_, i) => spark(...P(38 + rnd(i, 3) * 6, i * 36 + rnd(i, 4) * 16), 1 + rnd(i, 5) * 0.8, i % 3 ? '#fff2d0' : '#ffd27a')).join('');
    const bez = bezel({ rim: 'url(#pzg-rose-r)', rimI: 'url(#pzg-rose-ri)', band: 'url(#pzg-s2-band)',
      deco: [150, 168, 186, 204, 128, 232].map((a, i) => spark(...P(26.6 + (i % 2) * 1.4, a), 0.9 + (i % 2) * 0.4, '#fff2d0')).join('') + circ(27.2, 0.3, '#fff2d0', ' opacity=".3"') });
    const bands = ['#ff8a3d', '#e0457b', '#6b3fa0'].map((c, i) => { const d = arcD(35.6 + i * 3, 116, 244); return `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" opacity="${1 - i * 0.12}"/>` + (i === 1 ? `<path class="pz-flow" d="${d}"/>` : ''); }).join('');
    const cloud = `<path d="M17.4 5.6C16.6 2.2 20.6 0.4 22.6 2.4C23 -1.4 28.4 -2.2 29.6 1C31 -2 36.2 -1.6 36.6 1.6C38.6 -0.8 43.4 0.2 43 3.6C45.4 3.2 47.6 5.2 46.6 7.4H17.6z" fill="url(#pzg-s2-cloud)"/>`
      + `<path d="M22.6 2.4C23 -1.4 28.4 -2.2 29.6 1M29.6 1C31 -2 36.2 -1.6 36.6 1.6M36.6 1.6C38.6 -0.8 43.4 0.2 43 3.6" fill="none" stroke="#ffd0b0" stroke-width=".6" opacity=".8"/>`;
    const birds = [[11, -9, 1], [15.5, -12.6, 0.8], [52, -10, 0.9]].map(([x, y, s]) => `<path d="M${x - 2.4 * s} ${y - 1 * s}Q${x - 1.2 * s} ${y - 1.4 * s} ${x} ${y}Q${x + 1.2 * s} ${y - 1.4 * s} ${x + 2.4 * s} ${y - 1 * s}" fill="none" stroke="#2a1530" stroke-width=".7" stroke-linecap="round"/>`).join('');
    const orn = bands + `<circle cx="32" cy="-1.5" r="10" fill="url(#pzg-sun)"/><circle cx="32" cy="-2.6" r="6.4" fill="#fffbe8" opacity=".45"/>` + cloud + birds
      + plaque(68.2, 38, 7.4, 'url(#pzg-s2-plq)', '#ffd27a', 'AFTERGLOW', 4.5, '#ffe8c0', 0.55) + spark(11.2, 68.2, 3, '#ffd27a') + spark(52.8, 68.2, 3, '#ffd27a') + gem(32, 61.8, 2.4, '#ff8a3d', '#fff2d0', 0.5);
    const fx = parts([[8, 36, 5, 0, 2.8], [88, 40, 4.5, -1.1, 3.2], [22, 88, 4, -2, 2.6], [76, 90, 4.5, -0.6, 3], [92, 14, 4, -1.6, 2.7]]);
    return { back, spin, bez, orn, fx };
  })();

  // ================= 백룸 정복자 (12가지 탈출): 형광등 아래 노란 벽지 벽(네모 실루엣) · 벽지 줄무늬 띠 · 차례로 켜지는 초록 비상등 12개 · EXIT 표지 · 12 / 12 명판 =================
  Z.br_all = (() => {
    let stripes = ''; for (let x = -3; x < 68; x += 4) { stripes += `<rect x="${x}" y="-4" width="1.6" height="64" fill="#c9ad48" opacity=".85"/><rect x="${x + 2.6}" y="-4" width=".35" height="64" fill="#a08a34" opacity=".7"/>`; for (let y = 0; y < 60; y += 5) stripes += `<path d="M${x + 3.2} ${y + (x % 8 ? 2.5 : 0)}l.6 .9-.6 .9-.6-.9z" fill="#a8902e" opacity=".55"/>`; }
    const back = `<rect x="-4" y="-4" width="72" height="72" rx="2.4" fill="#ecd86c" stroke="#3a3010" stroke-width="1"/>${stripes}<rect x="-4" y="59.5" width="72" height="8.5" fill="#6a5a1e"/><path d="M-4 59.5H68" stroke="#3a3010" stroke-width=".8"/>`
      + `<ellipse cx="54" cy="18" rx="7" ry="4" fill="#8a7424" opacity=".22"/><ellipse cx="6" cy="48" rx="5" ry="6" fill="#8a7424" opacity=".18"/>`
      + `<rect x="-4" y="-4" width="72" height="72" rx="2.4" fill="url(#pzg-br-vig)"/><rect class="pz-fluo" x="-4" y="-4" width="72" height="72" rx="2.4" fill="url(#pzg-br-light)"/>`
      + [-1, 50].map((x) => `<rect x="${x - 1}" y="-3.4" width="17" height="4.4" rx="1" fill="#fffbe0" opacity=".35"/><rect class="pz-fluo" x="${x}" y="-2.4" width="15" height="2.4" rx=".8" fill="#fffdf2" stroke="#bfb07a" stroke-width=".35"/>`).join('') + [[-1.6, 65.6], [65.6, 65.6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.1" fill="#b8a04a" stroke="#3a3010" stroke-width=".35"/>`).join('');
    const bez = bezel({ rim: 'url(#pzg-brass-r)', rimI: 'url(#pzg-brass-ri)', band: '#dcc66c',
      deco: around(48, (a) => `<path d="M${q(24.8, a - 1.6)}L${q(29.8, a - 1.6)}L${q(29.8, a + 1.6)}L${q(24.8, a + 1.6)}z" fill="#b49a3a" opacity=".7"/>`) + `<ellipse cx="45" cy="50" rx="3" ry="2" fill="#6a5a1e" opacity=".3"/><ellipse cx="14" cy="22" rx="2.4" ry="1.8" fill="#6a5a1e" opacity=".25"/>` + circ(25, 0.5, '#6a5a1e', ' opacity=".8"') });
    // 비상등 12개: 오른쪽 위에서 시계 방향으로 차례로 켜졌다 꺼짐 (꺼진 등 위에 켜진 등 — 움직임 줄이기에선 모두 켜진 채)
    const lamps = [38, 58, 78, 102, 122, 142, 218, 238, 258, 282, 302, 322].map((a, i) => { const [x, y] = P(34.4, a); return `<g transform="rotate(${a} ${f(x)} ${f(y)})"><rect x="${f(x - 3.2)}" y="${f(y - 1.55)}" width="6.4" height="3.1" rx="1.1" fill="#123a16" stroke="#2f7a2a" stroke-width=".55"/><rect class="pz-lamp" style="animation-delay:${f(i * 0.2)}s" x="${f(x - 2.7)}" y="${f(y - 1.05)}" width="5.4" height="2.1" rx=".8" fill="#c8ffbe"/></g>`; }).join('');
    const man = `<g fill="none" stroke="#c4ffbe" stroke-width=".8" stroke-linecap="round" stroke-linejoin="round"><circle cx="20.6" cy="-12.2" r=".85" fill="#c4ffbe" stroke="none"/><path d="M20.3 -10.8L19.7 -7.9L21.6 -6.3M19.7 -7.9L18.2 -6.1M20.2 -10.2L22 -9.2M20 -10.4L18.5 -9.4"/></g>`;
    const orn = `<rect x="15.4" y="-17" width="33.2" height="13.4" rx="3" fill="none" stroke="#8dff9a" stroke-width="2.4" opacity=".22"/><rect x="17" y="-15.4" width="30" height="10.6" rx="1.6" fill="#0c3a16" stroke="#8dff9a" stroke-width="1.1"/>` + man
      + txt(31.6, -7.2, 'EXIT', 7, '#c4ffbe', 0.7) + `<path d="M40.4 -10.1h5m-2 -2.4 2.4 2.4-2.4 2.4" fill="none" stroke="#c4ffbe" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 -4.8V0.6M42 -4.8V0.6" stroke="#3a3010" stroke-width=".8"/>`
      + lamps + plaque(68.2, 30, 7.6, '#2a2208', '#f4e07a', '12 / 12', 5.2, '#fff3b0', 0.5) + gem(32, 61.8, 2.3, '#8dff9a', '#2f7a2a', 0.5);
    const fx = parts([[20, 30, 2, 0, 5.6], [70, 22, 1.8, -2.1, 6.2], [30, 70, 1.6, -3.6, 5.4], [80, 62, 2, -1.2, 6.6]]);
    return { back, bez, orn, fx };
  })();

  const V = '<svg viewBox="-20 -20 104 104" aria-hidden="true">';
  function draw(id, av, size, extra) {
    defs();
    const z = Z[id];
    return `<span class="pf pz fr-${id}${size < 46 ? ' pf-sm' : ''}${size < 30 ? ' pf-xs' : ''}${extra ? ' ' + extra : ''}" style="--s:${size}px">`
      + `<i class="pz-l pz-back">${V}${z.back}</svg></i>` + (z.spin ? `<i class="pz-l pz-spin">${V}${z.spin}</svg></i>` : '') + (z.spin2 ? `<i class="pz-l pz-spin2">${V}${z.spin2}</svg></i>` : '') + (z.under || '')
      + `<span class="pf-av">${Prof.avatarSVG(av)}</span><i class="px-sheen"></i><i class="pz-bez"><svg viewBox="0 0 64 64" aria-hidden="true">${z.bez}</svg></i><i class="pz-glint"></i>`
      + `<span class="pz-l pf-orn">${V}${z.orn}</svg></span>` + (z.fx ? `<i class="pz-fx">${z.fx}</i>` : '') + '</span>';
  }
  Prof.PZ.has = (id) => !!Z[id];
  Prof.PZ.draw = draw;
  return { Z, draw, ids: Object.keys(Z) };
})();
