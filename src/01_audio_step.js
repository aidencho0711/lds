// ============================================================
// 01_audio_step.js — 바닥마다 다른 발소리 (v45.2)
//  · 풀 · 낙엽 · 흙 · 진흙 · 모래 · 자갈 · 눈 · 얼음 · 돌 · 아스팔트 · 콘크리트 · 나무 · 쇠 · 기와 · 물웅덩이 · 얕은 물 · 헤엄 — 종류마다 4가지씩, 녹음 없이 전부 코드로 합성
//  · 한 걸음 = 뒤꿈치가 닿는 소리 + 앞꿈치로 구르는 소리. 재료는 세 가지: 거른 잡음(쓸림) · 알갱이(자갈 · 눈 · 잎 · 물방울) · 울림(나무판 · 쇠판)
//  · 음압을 종류마다 똑같이 맞춤 → 어느 바닥이든 들리는 거리가 같다 (경기에 유리한 바닥 · 불리한 바닥이 생기지 않게)
//  · 소리를 켤 때 한꺼번에 만들지 않고 하나씩 쉬엄쉬엄(한 번에 1~3ms) · 아직 없으면 예전 발소리로 · 어느 바닥인지는 02_world_step.js
// ============================================================
const StepSnd = (() => {
  const SR = 32000, NV = 4, TAU2 = Math.PI * 2;
  const r = (a, b) => a + Math.random() * (b - a), lr = (a, b) => a * Math.pow(b / a, Math.random());
  // 거른 잡음 한 번: 차오름 at → 잦아듦 (dur 끝에서 -60dB) · 주파수 f0 → f1 · ty 0 저역 1 대역 2 고역
  function nb(x, t, dur, ty, f0, f1, q, g, at = 0.001) {
    const i0 = Math.max(0, Math.round(t * SR)), n = Math.min(x.length - i0, Math.round(dur * SR)), na = Math.max(1, at * SR), kd = Math.exp(-6.9 / Math.max(1, dur * SR - na)), k = 1 / q; let e = 1, z1 = 0, z2 = 0, gg = 0, a1 = 0, a2 = 0, a3 = 0;
    for (let i = 0; i < n; i++) {
      if (!(i & 15)) { const f = Math.min(f0 * Math.pow(f1 / f0, i / n), SR * 0.45); gg = Math.tan(Math.PI * f / SR); a1 = 1 / (1 + gg * (gg + k)); a2 = gg * a1; a3 = gg * a2; }
      const v0 = Math.random() * 2 - 1, v3 = v0 - z2, v1 = a1 * z1 + a2 * v3, v2 = z2 + a2 * z1 + a3 * v3; z1 = 2 * v1 - z1; z2 = 2 * v2 - z2;
      if (i > na) e *= kd; x[i0 + i] += (ty === 0 ? v2 : ty === 1 ? v1 * k : v0 - k * v1 - v2) * g * (i < na ? i / na : e);
    }
  }
  // 울림 하나: 잦아드는 사인 (dec = -60dB 까지 초 · f1 = 끝 주파수)
  function md(x, t, f, dec, g, f1 = f) {
    const i0 = Math.round(t * SR), n = Math.min(x.length - i0, Math.round(dec * SR)), kd = Math.exp(-6.9 / (dec * SR)); let p = r(0, 0.6), e = 1;
    for (let i = 0; i < n; i++) { p += TAU2 * (f + (f1 - f) * i / n) / SR; x[i0 + i] += Math.sin(p) * g * e * Math.min(1, i / 24); e *= kd; }
  }
  // 알갱이: dur 동안 n 개가 흩어져 부딪힘 (가운데가 짙음 · 큰 것은 드물게) · len = 한 알의 길이 · q 가 크면 돌처럼 맑고 작으면 바스락
  function gr(x, t, dur, n, f0, f1, q, g, len = 0.006) { for (let i = 0; i < n; i++) { const u = (Math.random() + Math.random() * 0.7) / 1.7, a = Math.pow(Math.random(), 2.2) * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, u * 1.25))), f = lr(f0, f1); nb(x, t + u * dur, len * r(0.6, 1.6), 1, f, f * r(0.8, 1.1), q, g * (0.12 + a), 0.0003); } }
  // 물방울 · 거품: 음이 올라가는 짧은 사인
  function bb(x, t, dur, n, f0, f1, g) { for (let i = 0; i < n; i++) { const f = lr(f0, f1), d = r(0.018, 0.05) * Math.pow(600 / f, 0.35); md(x, t + Math.random() * dur, f, d, g * r(0.3, 1), f * r(1.25, 1.9)); } }
  // 뒤꿈치 · 앞꿈치: 두 번에 나눠 (앞꿈치가 조금 작게)
  const two = (gap, k, fn) => { fn(0.004, 1); fn(0.004 + gap * r(0.85, 1.15), k); };
  const thud = (x, t, f, g) => { md(x, t, f * r(0.92, 1.08), 0.07, g, f * 0.6); nb(x, t, 0.035, 0, f * 4, f * 2, 0.7, g * 0.7); };
  const K = {
    grass: [0.34, (x) => { thud(x, 0.004, 95, 0.3); two(0.1, 0.8, (t, k) => { nb(x, t, 0.15, 1, r(2100, 2800), r(3600, 4600), 0.7, 0.42 * k, 0.03); gr(x, t, 0.12, 16, 2600, 7200, 1.6, 0.42 * k, 0.005); }); }],
    leaf: [0.38, (x) => { thud(x, 0.004, 90, 0.3); two(0.11, 0.85, (t, k) => { nb(x, t, 0.12, 1, r(2600, 3200), 2200, 0.8, 0.2 * k, 0.015); gr(x, t, 0.15, 34, 1900, 8200, 2.2, 0.85 * k, 0.006); }); if (Math.random() < 0.5) { const t = r(0.02, 0.12); nb(x, t, 0.02, 1, 1500, 1100, 3, 0.9); md(x, t, r(700, 1000), 0.03, 0.2); } }],
    dirt: [0.26, (x) => { two(0.085, 0.6, (t, k) => { thud(x, t, 105, 0.36 * k); nb(x, t, 0.08, 1, r(760, 980), 520, 0.7, 0.95 * k, 0.003); gr(x, t + 0.006, 0.085, 13, 1500, 4400, 1.8, 0.5 * k); }); }],
    mud: [0.4, (x) => { thud(x, 0.004, 80, 0.3); nb(x, 0.004, 0.13, 1, 420, 1000, 1.4, 0.95, 0.012); nb(x, 0.15, 0.17, 1, 520, 1700, 2.4, 0.55, 0.07); bb(x, 0.03, 0.22, 9, 260, 900, 0.2); gr(x, 0.15, 0.14, 14, 900, 2600, 2.5, 0.35, 0.008); }],
    sand: [0.36, (x) => { thud(x, 0.004, 85, 0.24); two(0.12, 0.9, (t, k) => { nb(x, t, 0.17, 1, r(1500, 1900), r(1000, 1300), 0.55, 0.62 * k, 0.035); gr(x, t, 0.14, 22, 3000, 9000, 1.2, 0.2 * k, 0.004); }); }],
    gravel: [0.34, (x) => { thud(x, 0.004, 110, 0.3); two(0.1, 0.8, (t, k) => { nb(x, t, 0.08, 1, 1700, 1200, 0.8, 0.28 * k, 0.004); gr(x, t, 0.13, 26, 1300, 5600, 7, 1.15 * k, 0.011); gr(x, t, 0.1, 6, 700, 1500, 6, 0.8 * k, 0.014); }); }],
    snow: [0.4, (x) => {   // 뽀드득: 눈 알갱이가 눌려 부서지는 소리 + 1초에 150번쯤 붙었다 미끄러지는 떨림
      thud(x, 0.004, 75, 0.2); const y = new Float32Array(x.length); nb(y, 0.008, 0.2, 1, r(1000, 1300), r(1900, 2400), 1.3, 0.9, 0.05); nb(y, 0.17, 0.17, 1, r(1500, 1800), r(1000, 1200), 1.5, 0.6, 0.05);
      let p = 0; const f0 = r(120, 170), f1 = r(190, 260); for (let i = 0; i < x.length; i++) { p += (f0 + (f1 - f0) * i / x.length) / SR; const s = p % 1; x[i] += y[i] * (0.25 + 1.1 * Math.exp(-s * 5)); }
      gr(x, 0.01, 0.3, 46, 1100, 4600, 2.6, 0.5, 0.006); }],
    ice: [0.32, (x) => { two(0.09, 0.45, (t, k) => { nb(x, t, 0.012, 1, 3600, 2400, 1, 1.0 * k); for (const f of [1320, 2210, 3480, 5150]) md(x, t, f * r(0.96, 1.04), r(0.04, 0.09), 0.2 * k); md(x, t, r(170, 210), 0.09, 0.4 * k); }); nb(x, 0.03, 0.18, 1, r(3800, 4600), 6200, 1.1, 0.16, 0.05); gr(x, 0.03, 0.16, 7, 3200, 8000, 5, 0.3); }],
    stone: [0.24, (x) => { two(0.085, 0.55, (t, k) => { nb(x, t, 0.02, 1, r(2300, 2900), 1500, 1.1, 1.15 * k); md(x, t, r(820, 980), 0.028, 0.3 * k); md(x, t, r(1650, 1900), 0.02, 0.2 * k); thud(x, t, 150, 0.25 * k); }); nb(x, 0.03, 0.08, 1, 3000, 4200, 0.8, 0.13, 0.02); gr(x, 0.02, 0.1, 5, 2400, 5200, 5, 0.25); }],
    asphalt: [0.24, (x) => { two(0.085, 0.6, (t, k) => { nb(x, t, 0.028, 1, r(1350, 1700), 900, 0.8, 1.0 * k); thud(x, t, 125, 0.28 * k); nb(x, t + 0.012, 0.07, 1, r(2600, 3200), 2200, 0.7, 0.26 * k, 0.012); }); gr(x, 0.01, 0.12, 13, 2400, 6200, 2.4, 0.26, 0.004); }],
    concrete: [0.22, (x) => { two(0.08, 0.5, (t, k) => { nb(x, t, 0.024, 1, r(1700, 2100), 1200, 0.9, 1.1 * k); md(x, t, r(430, 520), 0.04, 0.34 * k); thud(x, t, 140, 0.3 * k); }); nb(x, 0.025, 0.06, 1, 2500, 3400, 0.8, 0.14, 0.015); }],
    wood: [0.32, (x) => { const f = r(118, 150); two(0.09, 0.6, (t, k) => { md(x, t, f, 0.15, 0.42 * k, f * 0.94); md(x, t, f * 2.6, 0.11, 0.5 * k); md(x, t, f * 4.3, 0.075, 0.42 * k); md(x, t, f * 6.9, 0.045, 0.24 * k); nb(x, t, 0.026, 1, r(900, 1200), 650, 1, 1.2 * k); nb(x, t, 0.012, 1, 2600, 2000, 1, 0.5 * k); });
      if (Math.random() < 0.4) { const y = new Float32Array(x.length); nb(y, 0.09, 0.17, 1, r(620, 800), r(820, 1000), 9, 1.3, 0.06); let p = 0; for (let i = 0; i < x.length; i++) { p += (70 + 60 * i / x.length) / SR; x[i] += y[i] * Math.exp(-(p % 1) * 4) * 0.8; } } }],   // 가끔 삐걱
    metal: [0.46, (x) => { const f = r(215, 265); two(0.085, 0.5, (t, k) => { for (const [m, d, a] of [[1, 0.3, 0.42], [2.32, 0.34, 0.34], [3.87, 0.27, 0.32], [5.63, 0.2, 0.26], [8.21, 0.14, 0.14], [11.4, 0.09, 0.09]]) md(x, t, f * m * r(0.99, 1.01), d * r(0.8, 1.2), a * k); nb(x, t, 0.012, 1, 3200, 2200, 1, 0.8 * k); }); gr(x, 0.03, 0.12, 4, 1800, 4200, 9, 0.3, 0.014); }],
    tile: [0.3, (x) => { two(0.08, 0.6, (t, k) => { for (const f of [1180, 1960, 3120]) md(x, t, f * r(0.94, 1.06), r(0.03, 0.05), 0.3 * k); nb(x, t, 0.014, 1, 2600, 1900, 1.2, 0.9 * k); thud(x, t, 165, 0.35 * k); }); gr(x, 0.03, 0.13, 6, 1400, 3400, 8, 0.6, 0.012); }],
    puddle: [0.46, (x) => { nb(x, 0.004, 0.02, 1, 1700, 1100, 0.9, 0.55); thud(x, 0.004, 120, 0.3); nb(x, 0.006, 0.19, 1, r(1300, 1700), r(3200, 4200), 0.7, 0.75, 0.012); nb(x, 0.03, 0.26, 2, 4200, 5200, 0.7, 0.16, 0.05); bb(x, 0.03, 0.2, 9, 600, 2400, 0.16); gr(x, 0.09, 0.3, 22, 2600, 7600, 3, 0.4, 0.005); }],
    water: [0.62, (x) => { nb(x, 0.004, 0.3, 1, r(480, 620), r(1300, 1700), 0.7, 0.95, 0.04); nb(x, 0.05, 0.36, 1, 2400, 3400, 0.7, 0.26, 0.09); nb(x, 0.27, 0.3, 1, 900, 520, 0.8, 0.45, 0.1); bb(x, 0.06, 0.42, 20, 280, 1300, 0.2); gr(x, 0.14, 0.36, 18, 2200, 6400, 3, 0.26, 0.006); }],
    swim: [0.85, (x) => { nb(x, 0.004, 0.5, 1, 360, 900, 0.7, 0.9, 0.12); nb(x, 0.14, 0.52, 1, 1600, 2600, 0.6, 0.24, 0.16); bb(x, 0.1, 0.6, 26, 220, 950, 0.2); gr(x, 0.3, 0.4, 12, 2000, 5200, 3, 0.18, 0.006); }],
  };
  // 음압 맞추기: 귀가 둔한 저역(300Hz 아래)을 덜 세고, 가장 큰 90ms 의 평균 크기를 같게 — 뾰족한 끝은 부드럽게 눌러 넣음
  const WIN = Math.round(SR * 0.09), LOUD = 0.105;
  function level(x) { const a = Math.exp(-TAU2 * 300 / SR); let l = 0, s = 0, m = 0; const q = new Float32Array(x.length); for (let i = 0; i < x.length; i++) { l = l * a + x[i] * (1 - a); const h = x[i] - l * 0.92; q[i] = h * h; s += q[i]; if (i >= WIN) s -= q[i - WIN]; if (s > m) m = s; } return Math.sqrt(m / WIN); }
  function make(kind) {
    const [sec, fn] = K[kind], n = Math.round(sec * SR), x = new Float32Array(n); fn(x);
    const nf = Math.round(SR * 0.012); for (let i = 0; i < nf; i++) x[n - 1 - i] *= i / nf;
    for (let k = 0; k < 2; k++) { const g = LOUD / Math.max(1e-6, level(x)); for (let i = 0; i < n; i++) { const v = x[i] * g; x[i] = Math.abs(v) < 0.6 ? v : Math.sign(v) * (0.6 + 0.38 * Math.tanh((Math.abs(v) - 0.6) / 0.38)); } }
    return x;
  }
  // 하나씩 쉬엄쉬엄 (자주 밟는 것부터 · 종류마다 하나씩 먼저)
  const ORDER = ['grass', 'dirt', 'asphalt', 'concrete', 'wood', 'stone', 'gravel', 'leaf', 'sand', 'puddle', 'water', 'snow', 'metal', 'tile', 'mud', 'ice', 'swim'];
  let on = false;
  function init(ctx, bank) {
    if (on) return; on = true; const Q = []; for (let v = 0; v < NV; v++) for (const k of ORDER) Q.push(k);
    const later = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 400 }) : (f) => setTimeout(f, 35);
    const step = () => { const k = Q.shift(); if (!k) return; try { const x = make(k), b = ctx.createBuffer(1, x.length, SR); b.getChannelData(0).set(x); (bank['st_' + k] || (bank['st_' + k] = [])).push(b); } catch (e) { console.warn('발소리 만들기 실패', k, e); } later(step); };
    setTimeout(step, 60);
  }
  return { init, make, level, K, ORDER, SR };
})();
Audio._st = StepSnd;
