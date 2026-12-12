// ============================================================
// 06_boom_hv.js — v31 중화기 상자 박격포 스킨 폭발 모양 (Boom.ext · 스타일 이름 = 스킨 fx.kind) · 폭발 소리 (Audio.boomStyle)
//  · hvstorm 천둥 포격: 보통 폭발 + 하늘의 먹구름에서 벼락이 두 번 내리꽂힘 · 파란 충격파 · 땅을 따라 사방으로 기어가는 전기 · 파랗게 달아오른 균열
//  · hvstar 유성 낙하: 떨어져 온 방향으로 남은 유성 꼬리 빛줄기 + 보통 폭발 + 다섯 꼭짓점 별 섬광 · 보랏빛으로 빛나는 운석 구덩이와 도는 별 문양
//    · 튀어 오르는 별 조각 · 피어오르는 별가루 · 솟아오르는 빛 고리
//  모양만 — 피해·반경·시간은 그대로 (06_combat_lob.js mortarBoom). 보통 폭발(main)은 항상 그대로 터져 폭발로 읽힘
// ============================================================
const HvBoom = (() => {
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _s1 = new THREE.Vector3(), _s2 = new THREE.Vector3(), _dir = new THREE.Vector3();
  // 06_combat_lob_hv.js 의 날아가는 탄 꼬리가 마지막 위치·속도를 적어 둠 (유성 꼬리 방향)
  const last = { hvstar: { x: 0, y: 0, z: 0, vx: 0, vy: -1, vz: 0, t: -9 } };

  // ---------- 번개 띠: 꺾인 점을 따라 십자로 엇갈린 띠 두 장 (어느 옆에서 봐도 보임) · 가운데가 밝은 빛 결 ----------
  function zapGeo(n) {
    const g = new THREE.BufferGeometry(), pos = new Float32Array((n + 1) * 12), uv = new Float32Array((n + 1) * 8), idx = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j < 4; j++) { uv[(i * 4 + j) * 2] = j % 2; uv[(i * 4 + j) * 2 + 1] = 0.5; }
    for (let i = 0; i < n; i++) for (const r of [0, 2]) { const a = i * 4 + r; idx.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); }
    g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return g;
  }
  // a → b 사이를 끝은 고정한 채 옆으로 마구 흔든 점들
  function jag(P, a, b, amp) {
    const n = P.length - 1, L = a.distanceTo(b); let ox = 0, oz = 0;
    for (let i = 0; i <= n; i++) {
      const u = i / n, env = Math.sin(u * Math.PI); ox = ox * 0.55 + (Math.random() - 0.5); oz = oz * 0.55 + (Math.random() - 0.5);
      P[i].lerpVectors(a, b, u); if (i && i < n) P[i].addScaledVector(_s1, ox * amp * L * env).addScaledVector(_s2, oz * amp * L * env);
    }
  }
  function basis(a, b) { _dir.subVectors(b, a).normalize(); _s1.crossVectors(_dir, Math.abs(_dir.y) > 0.9 ? _b.set(1, 0, 0) : _b.set(0, 1, 0)).normalize(); _s2.crossVectors(_dir, _s1).normalize(); }
  function fill(g, P, w) {
    const A = g.attributes.position, p = A.array;
    for (let i = 0; i < P.length; i++) {
      const q = P[i], o = i * 12, h = w * (i === P.length - 1 ? 0.35 : 1) / 2;
      p[o] = q.x - _s1.x * h; p[o + 1] = q.y - _s1.y * h; p[o + 2] = q.z - _s1.z * h; p[o + 3] = q.x + _s1.x * h; p[o + 4] = q.y + _s1.y * h; p[o + 5] = q.z + _s1.z * h;
      p[o + 6] = q.x - _s2.x * h; p[o + 7] = q.y - _s2.y * h; p[o + 8] = q.z - _s2.z * h; p[o + 9] = q.x + _s2.x * h; p[o + 10] = q.y + _s2.y * h; p[o + 11] = q.z + _s2.z * h;
    }
    A.needsUpdate = true;
  }
  // 벼락 하나: 흰 심 + 색 빛 + 가지 br 개 · 두 번 번쩍이고 잦아듦 (모양은 0.06초마다 바뀜)
  function zap(K, a, b, col, w, dur, n = 18, br = 2, amp = 0.06) {
    const grp = new THREE.Group(), paths = [{ a: a.clone(), b: b.clone(), n, w, amp }];
    for (let i = 0; i < br; i++) { const s = new THREE.Vector3().lerpVectors(a, b, rnd(0.25, 0.6)), L = a.distanceTo(b) * rnd(0.2, 0.35); paths.push({ a: s, b: s.clone().add(new THREE.Vector3(rnd(-1, 1) * L * 0.7, -L, rnd(-1, 1) * L * 0.7)), n: 8, w: w * 0.45, amp: 0.14 }); }
    for (const P of paths) {
      P.pts = Array.from({ length: P.n + 1 }, () => new THREE.Vector3());
      P.core = new THREE.Mesh(zapGeo(P.n), K.addMat(K.tex.glow(), 0xffffff)); P.glow = new THREE.Mesh(zapGeo(P.n), K.addMat(K.tex.glow(), col));
      for (const m of [P.core, P.glow]) { m.userData.own = true; m.frustumCulled = false; m.renderOrder = 8; grp.add(m); }
    }
    let next = 0;
    K.add(grp, dur, (e, u) => {
      if (e.t >= next) { next = e.t + 0.06; for (const P of paths) { basis(P.a, P.b); jag(P.pts, P.a, P.b, P.amp); fill(P.core.geometry, P.pts, P.w * 0.32); fill(P.glow.geometry, P.pts, P.w * 1.6); } }
      const on = u < 0.16 || (u > 0.24 && u < 0.46) || (u > 0.54 && Math.random() < 0.6), op = on ? 1 - u * 0.75 : 0;
      for (const P of paths) { P.core.material.opacity = op; P.glow.material.opacity = op * 0.8; }
    });
  }
  // 땅을 기어가는 전기: 폭발 자리에서 사방으로 꺾이며 달려 나가는 불티 줄기
  function crawl(K, gp, k, n, pal) {
    const P = K.pool();
    for (let i = 0; i < n; i++) {
      let a = i / n * TAU + rnd(-0.3, 0.3), x = gp.x, z = gp.z, acc = 0; const sp = rnd(8, 12) * k, life = rnd(0.55, 0.85);
      K.add(null, life, (e, u, dt) => {
        if (!dt) return; a += rnd(-1, 1) * dt * 9; x += Math.cos(a) * sp * dt; z += Math.sin(a) * sp * dt; acc += dt;
        for (; acc > 0.02; acc -= 0.02) { _a.set(x + rnd(-0.15, 0.15), groundAt(x, z, gp.y + 2) + 0.12, z + rnd(-0.15, 0.15)); K.E(P, _a, rnd(-1, 1), rnd(0, 1.5), rnd(-1, 1), pal[(Math.random() * pal.length) | 0], rnd(0.18, 0.3) * k, rnd(0.12, 0.26), { drag: 5, so: 0.3 }); }
      });
    }
  }

  // ---------- 천둥 포격 ----------
  const ST_PAL = [0x7fd4ff, 0xbfeaff, 0xffffff, 0x4a9bff];
  Boom.ext.hvstorm = (o) => {
    const { c, gp, k, lod, K } = o, P = K.pool(), far = lod === 0;
    o.main();
    // 먹구름: 폭발 자리 위 30m 남짓 · 안에서 번쩍
    const top = new THREE.Vector3(c.x + rnd(-5, 5), c.y + 34 * k + 6, c.z + rnd(-5, 5));
    if (!far) for (let i = 0; i < 16; i++) { _a.set(top.x + rnd(-6, 6) * k, top.y + rnd(-1, 2), top.z + rnd(-6, 6) * k); K.E(P, _a, rnd(-0.4, 0.4), rnd(-0.1, 0.2), rnd(-0.4, 0.4), Math.random() < 0.6 ? 0x2a313c : 0x46505e, rnd(3, 4.6) * k, rnd(1.8, 2.6), { grow: 0.5, so: 0.92 }); }
    K.glow(top, 0xbfe8ff, 22 * k, 0.4);
    // 벼락 두 번 (두 번째는 조금 옆에서)
    zap(K, top, c, 0x7fd4ff, 1.1 * k, 0.55);
    if (!far) K.delayed(0.2, () => { _a.set(top.x + rnd(-4, 4), top.y, top.z + rnd(-4, 4)); zap(K, _a, c, 0xa8e4ff, 0.8 * k, 0.4, 14, 1); K.glow(c, 0xeaf8ff, 9 * k, 0.25); });
    // 파란 섬광 · 충격파 · 전기 불티
    K.glow(c, 0xeaf8ff, 14 * k, 0.3); K.glow(c, 0x7fd4ff, 22 * k, 0.8);
    if (!o.air) { K.ring(gp, 0x3a8bff, 12 * k, 0.55); K.ring(gp, 0xbfeaff, 7 * k, 0.32, null, 0.06); }
    if (!o.air && !o.wet && lod) { K.decal(gp, K.tex.lava(), 3.4 * k, 2.6, 0xd8f4ff, 0x0a2a5a); crawl(K, gp, k, lod > 1 ? 7 : 4, ST_PAL);
      if (lod > 1) for (let i = 0; i < 3; i++) { const a = rnd(0, TAU), R = rnd(2.5, 5) * k; _b.set(gp.x + Math.cos(a) * R, 0, gp.z + Math.sin(a) * R); _b.y = groundAt(_b.x, _b.z, gp.y + 2) + 0.2; zap(K, _a.set(gp.x, gp.y + 0.4, gp.z), _b, 0x4a9bff, 0.35 * k, 0.32, 8, 0, 0.12); }   // 땅으로 튀는 짧은 전기 줄기
    }
    for (let i = 0; i < (lod > 1 ? 40 : lod ? 18 : 6); i++) { _a.set(rnd(-1, 1), rnd(-0.2, 1.2), rnd(-1, 1)).normalize().multiplyScalar(rnd(9, 20) * k); K.E(P, c, _a.x, _a.y, _a.z, ST_PAL[i % 4], rnd(0.06, 0.12) * k, rnd(0.2, 0.5), { drag: 3.5, so: 0.3 }); }
  };

  // ---------- 유성 낙하 ----------
  const SR_PAL = [0xb48cff, 0x7fe8ff, 0xffffff, 0xffd0f0];
  Boom.ext.hvstar = (o) => {
    const { c, gp, k, lod, K } = o, P = K.pool(), L = last.hvstar;
    // 유성 꼬리: 방금 떨어져 온 방향으로 남은 빛줄기 (꼬리 기록이 없으면 비스듬히 위에서)
    let dx = 0.4, dy = -0.85, dz = 0.3;
    if (G.time - L.t < 0.5 && Math.hypot(L.x - c.x, L.y - c.y, L.z - c.z) < 10) { const s = Math.hypot(L.vx, L.vy, L.vz) || 1; dx = L.vx / s; dy = L.vy / s; dz = L.vz / s; }
    _a.set(c.x - dx * 24 * k, c.y - dy * 24 * k, c.z - dz * 24 * k); K.beam(_a, c, 0xa070ff, 2.4 * k, 0.4); K.beam(_a, c, 0xf2ecff, 0.7 * k, 0.28);
    o.main();
    // 별 섬광 (다섯 꼭짓점 별이 돌며 커짐 + 네 갈래 빛)
    const cu = c.clone(); cu.y += 2.2 * k;   // 땅에 반쯤 묻히지 않게 조금 위에서
    K.card(cu, K.tex.star5(), 0xe6dcff, 0.7, (m, u) => { m.scale.setScalar(18 * k * (0.25 + 0.75 * Math.sqrt(u))); m.rotateZ(u * 0.9); m.material.opacity = (1 - u) * (1 - u); });
    K.card(cu, K.tex.star4(), 0x9fe8ff, 0.45, (m, u) => { m.scale.setScalar(26 * k * (0.3 + 0.7 * u)); m.material.opacity = (1 - u) * (1 - u) * 0.9; });
    K.glow(cu, 0xf2ecff, 12 * k, 0.3); K.glow(cu, 0xb48cff, 22 * k, 1.0);
    if (!o.air && !o.wet && lod) {   // 빛나는 운석 구덩이 · 도는 별 문양 · 별빛 충격파
      K.decal(gp, K.tex.lava(), 3.6 * k, 7, 0xeadcff, 0x2a0a5a); K.spinDecal(gp, K.tex.star5(), 6.5 * k, 3.2, 0xb48cff, 0.5, 0.35);
      K.ring(gp, 0xd2b8ff, 13 * k, 0.6); K.ring(gp, 0x7fe8ff, 8 * k, 0.45, null, 0.08);
    }
    if (lod) K.halo3(c, 0xc8b0ff, 0.3, 4.5 * k, 1, 8 * k, 1.5);
    // 튀어 오르는 별 조각(네모 · 무겁게 떨어짐) + 피어오르는 별가루
    for (let i = 0; i < (lod > 1 ? 30 : lod ? 14 : 5); i++) { _a.set(rnd(-1, 1), rnd(0.5, 1.6), rnd(-1, 1)).normalize().multiplyScalar(rnd(6, 13) * k); K.E(P, c, _a.x, _a.y, _a.z, SR_PAL[i % 4], rnd(0.18, 0.3) * k, rnd(1.1, 1.8), { sq: 1, g: -9, drag: 0.4, so: 0.35 }); }
    if (lod > 1) for (let i = 0; i < 26; i++) { _a.set(gp.x + rnd(-2.5, 2.5) * k, gp.y + rnd(0.2, 1.5), gp.z + rnd(-2.5, 2.5) * k); K.E(P, _a, rnd(-0.2, 0.2), rnd(0.4, 1.3), rnd(-0.2, 0.2), SR_PAL[i % 4], rnd(0.12, 0.2) * k, rnd(1.8, 3), { g: 0.15, drag: 0.6, grow: -0.4, so: 0.4 }); }
  };

  // ---------- 소리 (본 폭발 소리 위에 얹음 · 같은 시각에 터짐) ----------
  // 천둥: 찢어지는 '딱' + 지직거림 + 아주 낮게 길게 구르는 천둥
  Audio.boomStyle('hvstorm', (S, out, t, d) => {
    S.noise(out, t, 0.06, 'highpass', 3400, 0.7, 0.55); S.tone(out, t, 0.1, 'square', 2600, 260, 0.07);
    for (let i = 0; i < 10; i++) S.noise(out, t + 0.02 + i * 0.035 + Math.random() * 0.03, 0.02, 'highpass', 4200, 1, 0.16 * (1 - i / 12));
    S.noise(out, t + 0.2, 0.06, 'highpass', 3000, 0.7, 0.3);   // 두 번째 벼락
    S.noise(out, t + 0.1, 3.4, 'lowpass', 140, 0.7, 0.7); S.tone(out, t + 0.1, 2.6, 'sine', 58, 30, 0.35); S.noise(out, t + 0.9, 2.2, 'lowpass', 220, 0.6, 0.25);
    return t;
  });
  // 유성: 날카로운 바람 소리 + 낮은 쿵 + 흩어지는 맑은 별 소리
  Audio.boomStyle('hvstar', (S, out, t, d) => {
    S.noise(out, t, 0.12, 'highpass', 5200, 0.8, 0.35); S.tone(out, t, 0.6, 'sine', 70, 34, 0.4);
    [2093, 2637, 3136, 3951, 3136, 2637].forEach((f, i) => { S.tone(out, t + 0.12 + i * 0.07, 0.9, 'sine', f, f * 0.998, 0.045); S.tone(out, t + 0.12 + i * 0.07, 0.4, 'sine', f * 2.76, f * 2.76, 0.012); });
    S.noise(out, t + 0.3, 1.6, 'highpass', 6500, 0.6, 0.06);
    return t;
  });
  return { last, zap };
})();
