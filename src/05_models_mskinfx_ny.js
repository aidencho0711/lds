// ============================================================
// 05_models_mskinfx_ny.js — 새해 「첫 해」 해돋이 환도의 처치 효과 (MeleeFx.FXS 에 등록 · 판은 MeleeFx 의 풀 32장에서 빌림 · 입자는 총 스킨 점 구름)
//  수평선을 긋는 한 줄기 빛 → 그 위로 반원의 해가 떠올라 햇살이 퍼짐 → 바닥에 물결 고리 · 금빛 알갱이가 위로 (1.5초)
// ============================================================
(() => {
  const M = MeleeFx.kit, { fx, go, take, emitN, bill, flat, stand, fade, easeOut, flash, ctex } = M;
  // 반쪽 해: 가운데가 흰 금빛 반원 + 길고 짧은 햇살 (아래 반은 비움)
  const sunTex = () => ctex('nySun', 256, 256, (g) => {
    g.translate(128, 150); g.beginPath(); g.rect(-128, -150, 256, 150); g.clip();
    const r = g.createRadialGradient(0, 0, 4, 0, 0, 60); r.addColorStop(0, '#fff'); r.addColorStop(0.75, 'rgba(255,255,255,0.95)'); r.addColorStop(0.88, 'rgba(255,255,255,0.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 60, 0, TAU); g.fill();
    g.fillStyle = '#fff'; for (let i = 0; i < 17; i++) { const a = -Math.PI * (i + 0.5) / 17, L = i % 2 ? 92 : 122, w = 0.045; g.globalAlpha = i % 2 ? 0.65 : 0.95; g.beginPath(); g.moveTo(Math.cos(a - w) * 68, Math.sin(a - w) * 68); g.lineTo(Math.cos(a) * L, Math.sin(a) * L); g.lineTo(Math.cos(a + w) * 68, Math.sin(a + w) * 68); g.fill(); }
  });
  // 물결 고리: 겹 비늘 물결 세 줄이 둥글게
  const waveTex = () => ctex('nyWaveR', 256, 256, (g) => { g.translate(128, 128); g.strokeStyle = '#fff'; for (const [R, n, r, w, al] of [[108, 26, 13, 3, 1], [84, 20, 13, 2.4, 0.75], [60, 14, 13, 2, 0.5]]) { g.lineWidth = w; g.globalAlpha = al; for (let i = 0; i < n; i++) { const a = i / n * TAU; for (const q of [r, r * 0.55]) { g.beginPath(); g.arc(Math.cos(a) * R, Math.sin(a) * R, q, a - Math.PI / 2, a + Math.PI / 2); g.stroke(); } } } });
  // 수평선 베기: 양 끝이 가늘어지는 가로 빛줄기
  const cutTex = () => ctex('nyCut', 256, 32, (g) => { for (const [h, al] of [[15, 0.25], [8, 0.6], [3, 1]]) { g.fillStyle = `rgba(255,255,255,${al})`; g.beginPath(); g.moveTo(0, 16); g.quadraticCurveTo(128, 16 - h * 2, 256, 16); g.quadraticCurveTo(128, 16 + h * 2, 0, 16); g.fill(); } });
  MeleeFx.warmNy = () => [sunTex(), waveTex(), cutTex()];
  MeleeFx.FXS.hwando = (t, th, gp, cp, k, ks, kg) => {
    const e = fx(1.5), P = M.K().pool(), E = M.K().E, p = new THREE.Vector3(), y0 = cp.y - 0.25 * ks;
    const ct = take(e, cutTex(), 0xfff0c8, true, 9), ct2 = take(e, cutTex(), 0xff7a2a, true, 8), sn = take(e, sunTex(), 0xffc060, true, 7), gl = take(e, M.glowTex(), 0xff9040, true, 6), wv = take(e, waveTex(), 0xffc878, true, 4), rg = take(e, M.ringTex(), 0xffb060, true, 4);
    const sd = G.camera.getWorldDirection(new THREE.Vector3()).cross(new THREE.Vector3(0, 1, 0)).normalize();
    flash(cp, th);
    // 베는 순간: 수평선을 따라 양옆으로 튀는 불티
    for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, v = rnd(1.5, 5.5) * s; E(P, cp, sd.x * v + rnd(-0.4, 0.4), rnd(-0.3, 1), sd.z * v + rnd(-0.4, 0.4), i % 4 === 0 ? 0xffffff : i % 2 ? 0xffc060 : 0xff6a2a, rnd(0.03, 0.06) * k, rnd(0.3, 0.6), { g: -3, drag: 2.4, so: 0.6 }); }
    go(e, (e, T, dt) => {
      const u = easeOut(T / 0.12), rise = easeOut((T - 0.1) / 0.75, 2);
      if (ct) { p.set(cp.x, y0, cp.z); bill(ct, p); ct.scale.set(4.4 * ks * u, 0.3 * ks * (1 - 0.6 * Math.min(1, T / 0.6)), 1); ct.material.opacity = fade(T, 0.02, 0.35, 0.6); }
      if (ct2) { p.set(cp.x, y0, cp.z); bill(ct2, p); ct2.scale.set(5.4 * ks * u, 0.75 * ks, 1); ct2.material.opacity = 0.55 * fade(T, 0.03, 0.4, 0.7); }
      // 해는 수평선 위로만 (그림의 아래 반이 비어 있어, 떠오르는 만큼 커짐)
      if (sn) { const s = 2.3 * ks * (0.25 + 0.75 * Math.max(0, rise)); p.set(cp.x, y0 + s * 0.086, cp.z); bill(sn, p); sn.scale.set(s, s, 1); sn.material.opacity = T < 0.1 ? 0 : 0.92 * fade(T - 0.1, 0.12, 0.7, 0.5); sn.material.color.setHex(0xff6a2a).lerp(_h.setHex(0xffd890), Math.min(1, Math.max(0, rise))); }
      if (gl) { p.set(cp.x, y0 + 0.2 * ks, cp.z); bill(gl, p); gl.scale.setScalar(3 * ks * (0.5 + 0.5 * u)); gl.material.opacity = 0.5 * fade(T, 0.05, 0.5, 0.8); }
      if (wv) { flat(wv, gp, 0.06, T * 0.25); wv.scale.setScalar(2.8 * kg * (0.3 + 0.8 * easeOut(T / 0.7))); wv.material.opacity = 0.9 * fade(T, 0.08, 0.7, 0.6); }
      if (rg) { flat(rg, gp, 0.05); const v = T / 0.55; rg.scale.setScalar(2 * kg * (0.3 + 1.8 * easeOut(v, 2.4))); rg.material.opacity = Math.max(0, 1 - v); }
      if (dt && T < 1) for (let i = 0, c = emitN(e, dt, 42); i < c; i++) { const a = Math.random() * TAU, r = rnd(0.2, 1) * kg; p.set(gp.x + Math.cos(a) * r, gp.y + rnd(0.05, 0.4), gp.z + Math.sin(a) * r); E(P, p, 0, rnd(0.7, 1.7), 0, Math.random() < 0.3 ? 0xffffff : 0xffc868, rnd(0.025, 0.05) * k, rnd(0.5, 0.9), { drag: 0.6, so: 0.5 }); }
    });
  };
  const _h = new THREE.Color();
})();
