// ============================================================
// 10_hud_xhair.js — 조준점 (v36.2)
//  · 모양 8가지(십자+점 · 십자 · 점 · 원 · 원+점 · T자 · 갈매기 · 모서리) · 색(6가지 + 직접 고르기) · 가운데 점 색
//    · 길이 · 두께 · 간격 · 테두리(그림자 · 검은 테 · 없음) · 불투명도 · 반동·움직임에 따라 벌어짐 켜고 끄기
//  · 캔버스 하나에 코드로 그림 — 기기 픽셀에 맞춰 또렷하게, 화면 정가운데에. 설정 미리 보기도 같은 함수(Xhair.paint)
//  · 벌어짐 = 실제 탄이 퍼지는 원의 화면 크기 (화면 높이 · 시야각 반영)
//    예전 고칠 것: ① 소총 십자는 「4 + 퍼짐° × 9px」 고정이라 휴대폰(화면이 낮음)에서 실제 퍼짐보다 약 1.8배 넓게 보였고, 산탄총 호(실제 크기)와도 맞지 않음
//    ② 산탄총을 든 채 수류탄을 겨누면 산탄 호가 그대로 남음 ③ 산탄총 조준점은 색 · 크기 설정을 무시(늘 흰 점 · 같은 굵기)
//    ④ 맨손 · 근접 무기에도 총처럼 벌어진 십자(1.5° 가정) ⑤ 고해상도 휴대폰에서 반 픽셀 어긋나 한쪽 간격이 1px 더 넓고 흐릿함
//    ⑥ 설정 미리 보기의 간격이 경기와 달랐음(고정 9px)
// ============================================================
const CH_SHAPES = [['crossdot', '십자+점'], ['cross', '십자'], ['dot', '점'], ['circle', '원'], ['circledot', '원+점'], ['tee', 'T자'], ['chevron', '갈매기'], ['corner', '모서리']];
const Xhair = (() => {
  const AMBER = '#f0a43a';
  // 지금 설정 (o.touch: 휴대폰은 가운데 점 1px 크게)
  function opts() {
    const S = SETTINGS, c = S.chColor || '#ffffff', dc = S.chDotCol || 'auto';
    return { shape: S.chShape || 'crossdot', color: c, dot: dc === 'auto' ? (c.toLowerCase() === '#ffffff' ? AMBER : c) : dc === 'same' ? c : dc,
      len: 9 * (S.chScale || 1), thick: S.chThick || 2, gap: S.chGap == null ? 4 : S.chGap, outline: S.chOutline || 'shadow', alpha: S.chAlpha || 0.92, dyn: S.chDyn !== false, scale: S.chScale || 1, touch: IS_TOUCH };
  }
  const hasDot = (s) => s === 'crossdot' || s === 'dot' || s === 'circledot';
  // 그릴 것 목록 (단위: 기기 픽셀 · 가운데 c) — mode: gun · sg(산탄 호) · nade(점만) · plain(맨손: 벌어짐 없음)
  //  R = 퍼짐 반지름(css px · 실제 탄 원) · sgR = 산탄 호 반지름 · ex = 가만히 섰을 때보다 더 벌어진 만큼(점 · 갈매기의 옅은 원)
  function prims(o, k, c, mode, R, sgR, ex) {
    const P = [], sn = (v) => Math.round(v * k), tp = Math.max(1, sn(o.thick)), half = tp >> 1;
    const dotD = Math.max(2, (Math.max(1, o.thick) + 1 + (o.touch ? 1 : 0)) * o.scale) * (o.shape === 'dot' ? 1.5 : 1);
    const dot = (col) => P.push({ t: 'dot', x: c, y: c, r: Math.max(1, dotD * k / 2), col });
    if (mode === 'nade') { dot(o.dot); return P; }
    if (mode === 'sg') {
      const r = sn(sgR), lw = tp;
      if (o.shape === 'circle' || o.shape === 'circledot') P.push({ t: 'arc', x: c, y: c, r, a0: 0, a1: Math.PI * 2, lw, col: o.color });
      else { const a = 25 * DEG; for (const q of [-Math.PI / 2, 0, Math.PI / 2, Math.PI]) P.push({ t: 'arc', x: c, y: c, r, a0: q - a, a1: q + a, lw, col: o.color }); }
      dot(o.dot); return P;
    }
    const g = Math.max(0, o.gap + (mode === 'gun' ? R : 0)), a0 = sn(g), L = Math.max(1, sn(o.len)), a1 = a0 + L;
    const bar = (dir) => {   // 위 · 아래 · 왼 · 오른 막대 — 기기 픽셀에 딱 맞춰 네 방향이 똑같은 간격
      if (dir === 'u') P.push({ t: 'rect', x: c - half, y: c - a1, w: tp, h: L });
      else if (dir === 'd') P.push({ t: 'rect', x: c - half, y: c + a0, w: tp, h: L });
      else if (dir === 'l') P.push({ t: 'rect', x: c - a1, y: c - half, w: L, h: tp });
      else P.push({ t: 'rect', x: c + a0, y: c - half, w: L, h: tp });
    };
    const faint = () => { if (mode === 'gun' && o.dyn && ex > 1.5) P.push({ t: 'arc', x: c, y: c, r: sn(o.gap + R + 2), a0: 0, a1: Math.PI * 2, lw: Math.max(1, sn(1)), col: o.color, al: 0.45 }); };
    switch (o.shape) {
      case 'cross': case 'crossdot': for (const d of 'udlr') bar(d); break;
      case 'tee': for (const d of 'dlr') bar(d); break;
      case 'circle': case 'circledot': P.push({ t: 'arc', x: c, y: c, r: sn(g + o.len * 0.5), a0: 0, a1: Math.PI * 2, lw: tp, col: o.color }); break;
      case 'dot': faint(); break;
      case 'chevron': { const s = sn(o.len * 0.85), y0 = c + Math.max(0, sn(Math.min(o.gap, 6) * 0.25)); P.push({ t: 'line', pts: [[c - s, y0 + s], [c, y0], [c + s, y0 + s]], lw: tp }); faint(); break; }
      case 'corner': { const d = sn(g + o.len * 0.45), s = Math.max(2, sn(o.len * 0.6)); for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P.push({ t: 'line', pts: [[c + sx * d, c + sy * (d - s)], [c + sx * d, c + sy * d], [c + sx * (d - s), c + sy * d]], lw: tp }); break; }
    }
    if (hasDot(o.shape)) dot(o.dot);
    return P;
  }
  // 캔버스에 그리기: 테두리(검정) 먼저 → 색. N = 캔버스 한 변(기기 픽셀) · 가운데 = N/2 (짝수라 정수)
  function draw(ctx, N, k, o, mode, R, sgR, ex) {
    const c = N >> 1, P = prims(o, k, c, mode, R, sgR, ex || 0), ow = o.outline === 'line' ? Math.max(1, Math.round(k)) : 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, N, N); ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
    const pass = (col, e, sh) => {
      ctx.shadowColor = sh ? 'rgba(0, 0, 0, 0.85)' : 'transparent'; ctx.shadowBlur = sh ? 2.2 * k : 0;
      for (const q of P) {
        ctx.globalAlpha = o.alpha * (q.al || 1); const cc = col || q.col || o.color; ctx.fillStyle = ctx.strokeStyle = cc;
        if (q.t === 'rect') ctx.fillRect(q.x - e, q.y - e, q.w + e * 2, q.h + e * 2);
        else if (q.t === 'dot') { ctx.beginPath(); ctx.arc(q.x, q.y, q.r + e, 0, Math.PI * 2); ctx.fill(); }
        else if (q.t === 'arc') { ctx.lineWidth = q.lw + e * 2; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, q.a0, q.a1); ctx.stroke(); }
        else if (q.t === 'line') { ctx.lineWidth = q.lw + e * 2; ctx.lineCap = e ? 'square' : 'butt'; ctx.beginPath(); q.pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); ctx.lineCap = 'butt'; }
      }
    };
    if (ow) pass('#000', ow, false);
    pass(null, 0, o.outline === 'shadow');
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  }
  // 화면 px 반지름: 각도(도) → 지금 카메라 · 화면 높이에서의 크기 (탄은 조준선에서 최대 spread° 만큼 벗어남 — 06_combat.js fireWeapon)
  const pxOf = (deg, H, fov) => H / 2 * Math.tan(deg * DEG) / Math.tan(fov / 2 * DEG);
  const extent = (o, R, sgR) => Math.max(o.gap + R + o.len * 1.3, sgR, (o.gap + R) * 1.42 + o.len) + o.thick + 6;

  // ---------- 경기 화면 ----------
  let cv = null, ctx = null, key = '', Rs = 0, N = 0;
  function el() { if (!cv) { const h = $('crosshair'); if (!h) return null; cv = h.querySelector('canvas') || h.appendChild(document.createElement('canvas')); cv.className = 'xh'; ctx = cv.getContext('2d'); } return cv; }
  // 매 프레임 (10_hud.js): show = 보일 때만 그림
  function frame(p, dt, show) {
    if (!show || !el()) return;
    const o = opts(), w = p.weapon, d = w && ITEMS[w.id], H = innerHeight, fov = G.camera.fov;
    const mode = p.throwMode ? 'nade' : !w ? 'plain' : d.cls === 'SG' ? 'sg' : 'gun';
    // 퍼짐: 끄면 무기의 기본 퍼짐(움직임 · 반동 없이)으로 고정 — 산탄 호는 늘 실제 크기
    const sp = !w ? 0 : o.dyn ? weaponSpread(p) : d.spread * attMul(w, d.cls === 'SG' ? 'pelletMul' : 'spreadMul');
    const tgt = mode === 'gun' && o.dyn ? Math.min(180, pxOf(sp, H, fov)) : 0;
    Rs = !(dt > 0) || Math.abs(tgt - Rs) > 120 ? tgt : Rs + (tgt - Rs) * (1 - Math.exp(-dt * 22));   // 부드럽게 (한 발마다 툭툭 튀지 않게)
    const sgR = mode === 'sg' ? clamp(pxOf(sp, H, fov), 10, 160) : 0, ex = mode === 'gun' && w ? Math.max(0, Rs - pxOf(d.spread * attMul(w, d.cls === 'SG' ? 'pelletMul' : 'spreadMul'), H, fov)) : 0;
    const k = Math.min(4, window.devicePixelRatio || 1), S = Math.ceil(extent(o, Rs, sgR) / 24) * 48, n = Math.round(S * k / 2) * 2;
    const W = innerWidth, cx = Math.round(W * k / 2), cy = Math.round(H * k / 2);
    if (n !== N) { N = n; cv.width = cv.height = n; cv.style.width = cv.style.height = n / k + 'px'; key = ''; }
    const pos = ((cx - n / 2) / k).toFixed(3) + ',' + ((cy - n / 2) / k).toFixed(3);
    if (cv._pos !== pos) { cv._pos = pos; cv.style.left = ((cx - n / 2) / k) + 'px'; cv.style.top = ((cy - n / 2) / k) + 'px'; }
    const kk = JSON.stringify(o) + mode + Math.round(Rs * k) + '|' + Math.round(sgR * k) + '|' + k;
    if (kk !== key) { key = kk; draw(ctx, N, k, o, mode, Rs, sgR, ex); }
  }

  // ---------- 설정 미리 보기 (10_settings.js) — 반동을 흉내 내며 벌어졌다 모임 · 소총 / 산탄총 / 투척 · 배경 3가지 ----------
  let pvMode = 'gun', pvBg = 0;
  const BGS = [['sky', '하늘'], ['field', '풀밭'], ['dark', '실내']];
  function preview(h) {
    const w = h('div', 'set-chprev'), box = h('div', 'set-ch bg-' + BGS[pvBg][0]), c = document.createElement('canvas'); box.appendChild(c);
    const side = h('div', 'set-chside'), seg = h('div', 'seg set-seg sm');
    for (const [m, l] of [['gun', '소총'], ['sg', '산탄총'], ['nade', '투척'], ['plain', '맨손']]) {
      const b = h('button', pvMode === m ? 'on' : '', l); b.type = 'button';
      b.addEventListener('click', () => { pvMode = m; Audio.ui(); seg.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); });
      seg.appendChild(b);
    }
    const bg = h('button', 'btn sm ghost set-chbg', '배경: ' + BGS[pvBg][1]); bg.type = 'button';
    bg.addEventListener('click', () => { pvBg = (pvBg + 1) % BGS.length; box.className = 'set-ch bg-' + BGS[pvBg][0]; bg.textContent = '배경: ' + BGS[pvBg][1]; Audio.ui(); });
    side.append(seg, bg, h('span', 'micro', '경기와 같은 크기 · 같은 방식으로 그립니다 — 소총은 쏠 때처럼 벌어졌다 모입니다'));
    w.append(box, side);
    // 벌어짐 크기는 이 화면 높이 · 시야각 기준 (경기에서 보이는 크기와 같게)
    let t0 = performance.now(), lastKey = '';
    const loop = () => {
      if (!c.isConnected) return;
      const o = opts(), k = Math.min(4, window.devicePixelRatio || 1), bw = box.clientWidth || 220, bh = box.clientHeight || 120;
      const t = (performance.now() - t0) / 1000, cyc = t % 1.6, burst = cyc < 0.7 ? Math.min(1, cyc / 0.5) : Math.max(0, 1 - (cyc - 0.7) / 0.5);
      const H = innerHeight, fov = SETTINGS.fov || 72, R = pvMode === 'gun' && o.dyn ? pxOf(0.95 + burst * 1.4, H, fov) : 0, sgR = clamp(pxOf(2.8, H, fov), 10, 160);
      const n = Math.round(Math.min(bw, bh) * k / 2) * 2;
      if (c.width !== n) { c.width = c.height = n; c.style.width = c.style.height = n / k + 'px'; lastKey = ''; }
      const kk = JSON.stringify(o) + pvMode + Math.round(R * k);
      if (kk !== lastKey) { lastKey = kk; draw(c.getContext('2d'), n, k, o, pvMode, R, sgR, R - pxOf(0.95, H, fov)); }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    return w;
  }
  // 모양 고르기 칸의 작은 그림
  function icon(shape) {
    const c = document.createElement('canvas'), k = Math.min(3, window.devicePixelRatio || 1), n = Math.round(40 * k / 2) * 2;
    c.width = c.height = n; c.style.width = c.style.height = n / k + 'px';
    const o = Object.assign(opts(), { shape, alpha: 1, gap: 3, len: 7, scale: 1, thick: 2, touch: false });
    draw(c.getContext('2d'), n, k, o, 'plain', 0, 0); return c;
  }
  return { frame, preview, icon, paint: draw, opts, pxOf };
})();
