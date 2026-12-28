// ============================================================
// 06_ballistics.js — v44.5 탄도: 모든 총의 탄속 · 탄낙 · 공기 저항 (예전에는 쏘는 순간 끝까지 닿는 히트스캔)
//  · BULLET[총] = [총구 속도 m/s, 공기 저항 k (1/m — 속도가 거리마다 e^(−k·거리) 로 줄어듦), 영점 m]
//  · 영점: 그 거리에서 조준점과 탄착점이 같게 총구를 조금 들어 쏨 (소총 100m · 기관단총 50m · 권총 40m · 산탄 25m) → 영점까지는 겨눈 대로, 그보다 멀면 떨어짐
//  · 중력은 사람 · 수류탄과 같은 GRAVITY. M416 기준 200m = 0.25초 · 32cm 아래, 300m = 0.4초 · 1.05m 아래, 400m = 0.57초 · 2.3m 아래 → 멀면 위를, 달리는 적은 앞을 겨눠야 맞는다
//  · 한 프레임에 간 만큼을 선분으로 raycastAll — 프레임 수가 달라도 같은 길 (속도 · 낙차를 닫힌 식으로 적분)
//  · 피해 · 거리 감쇠 · 부위는 예전 그대로 (06_combat.js fireWeapon 의 표) · 산탄은 한 알마다 따로 날아감
//  · 같이 하기: 쏜 기기가 날리고 맞힘을 판정 · 다른 기기는 같은 방향으로 보이기만 (remote — 10_net.js remoteShot)
//  · time · hold(id, 거리): 닿는 시간 · 조준점 아래로 떨어지는 길이 — 봇 조준(07_bot.js) · 조준경 거리 눈금(10_hud.js)이 같은 표를 씀
//  · 예광: 날아가는 탄마다 빛줄기 하나 (한 번에 그림) · 1인칭은 총구에서 나와 40m 안에서 실제 길로 합쳐짐
// ============================================================
const BULLET = {
  m416: [880, 0.0011, 100], aug: [940, 0.0011, 100], akm: [715, 0.001, 100], asm: [900, 0.0011, 100], beryl: [740, 0.001, 100], m16a4: [920, 0.0011, 100], groza: [715, 0.001, 100],
  mini14: [990, 0.001, 100], slr: [840, 0.0009, 100], m24: [790, 0.0008, 100], kar98k: [760, 0.0008, 100], win94: [760, 0.0012, 100], awm: [945, 0.0005, 100], amr: [1030, 0.0004, 100],
  m249: [915, 0.0011, 100], mg3: [820, 0.001, 100], dp28: [715, 0.001, 100],
  vk9: [400, 0.0016, 50], vector: [380, 0.0016, 50], bizon: [410, 0.0016, 50], tommy: [300, 0.0013, 50], p19: [380, 0.0016, 40], deagle: [470, 0.0014, 40],
  s686: [370, 0.004, 25], s12k: [350, 0.004, 25], s1897: [360, 0.004, 25], dbs: [370, 0.004, 25],
};
const Bal = (() => {
  const NOHIT = { t: Infinity }, LIST = [], DEF = [800, 0.001, 100], of = (id) => BULLET[id] || DEF, TB = {}, DX = 5, NX = 200;
  // 거리 표 (5m 마다 1000m 까지): 수평으로 쏜 탄의 시간 · 총구선 아래로 떨어진 길이 — 날리는 식과 같은 적분
  function table(id) {
    if (TB[id]) return TB[id];
    const [v0, k] = of(id), T = new Float32Array(NX + 1), Y = new Float32Array(NX + 1), h = 1 / 960; let x = 0, y = 0, vx = v0, vy = 0, t = 0, i = 1;
    while (i <= NX && t < 12) {
      const s = Math.hypot(vx, vy), f = 1 / (1 + k * s * h), q = Math.log(1 + k * s * h) / (k * s), x1 = x + vx * q, y1 = y + vy * q - 0.5 * GRAVITY * h * h;
      while (i <= NX && x1 >= i * DX) { const u = (i * DX - x) / (x1 - x); T[i] = t + h * u; Y[i] = -(y + (y1 - y) * u); i++; }
      x = x1; y = y1; vx *= f; vy = vy * f - GRAVITY * h; t += h;
    }
    for (; i <= NX; i++) { T[i] = T[i - 1]; Y[i] = Y[i - 1]; }
    return (TB[id] = { T, Y, up: Y[Math.round(of(id)[2] / DX)] / of(id)[2] });
  }
  const at = (A, x) => { const q = clamp(x / DX, 0, NX - 0.001), i = q | 0; return A[i] + (A[i + 1] - A[i]) * (q - i); };
  const time = (id, x) => at(table(id).T, x), hold = (id, x) => { const t = table(id); return at(t.Y, x) - t.up * x; };
  // 조준 방향 → 영점만큼 든 총구 방향 (위아래로 겨눌수록 중력이 옆으로 덜 작용 → cos 만큼)
  function lift(id, dir, out) {
    const h = Math.hypot(dir.x, dir.z), a = table(id).up * h; out.copy(dir); if (h < 1e-4) return out;
    out.x -= dir.y * dir.x / h * a; out.z -= dir.y * dir.z / h * a; out.y += h * a; return out.normalize();
  }
  //  o: 눈(실제 길의 출발점) · mz: 총구(보이는 출발점) · dx·dy·dz: 단위 방향 · sh: 한 발(산탄 여러 알)이 함께 쓰는 명중 표시 · o2: { p 몇 번째 알, col 예광 색, sk 스킨 효과, vis 보임, remote }
  function fire(c, id, o, mz, dx, dy, dz, sh, o2) {
    const v = of(id)[0], d = ITEMS[id];
    LIST.push({ c, id, d, x: o.x, y: o.y, z: o.z, vx: dx * v, vy: dy * v, vz: dz * v, k: of(id)[1], s: 0, t: 0, max: d.range * 2.4, ox: mz.x - o.x, oy: mz.y - o.y, oz: mz.z - o.z, sh, p: o2.p, col: o2.col || 0xffa63c, sk: o2.sk, vis: o2.vis, remote: !!o2.remote, ghost: false, end: false, ef: 0, wz: 0 });
    if (LIST.length > 400) LIST.shift();
  }
  // 맞힘이 이미 정해진 빛줄기 (보안 포탑 — 08_skytower.js): 부딪힘을 보지 않고 끝점까지만 날아감
  function streak(c, o, ex, ey, ez, col) {
    const dx = ex - o.x, dy = ey - o.y, dz = ez - o.z, L = Math.hypot(dx, dy, dz) || 1, v = 380;
    LIST.push({ c, id: '', d: null, x: o.x, y: o.y, z: o.z, vx: dx / L * v, vy: dy / L * v, vz: dz / L * v, k: 0.0001, s: 0, t: 0, max: L, ox: 0, oy: 0, oz: 0, sh: null, p: 0, col, sk: null, vis: true, remote: true, ghost: true, end: false, ef: 0, wz: 1 });
  }
  const stop = (b) => { b.end = true; b.ef = G.frame; };
  function step(dt) {
    for (let i = LIST.length - 1; i >= 0; i--) {
      const b = LIST[i]; if (!b) continue;
      if (b.end) { if (b.ef !== G.frame) LIST.splice(i, 1); continue; }   // 닿은 탄: 마지막 빛줄기를 한 번 보이고 지움
      const sp = Math.hypot(b.vx, b.vy, b.vz), f = 1 / (1 + b.k * sp * dt), q = Math.log(1 + b.k * sp * dt) / (b.k * sp);
      const mx = b.vx * q, my = b.vy * q - 0.5 * GRAVITY * dt * dt, mz = b.vz * q, L0 = Math.hypot(mx, my, mz), ux = mx / L0, uy = my / L0, uz = mz / L0, L = Math.min(L0, b.max - b.s + 0.01);
      let h = b.ghost ? NOHIT : raycastAll(b.x, b.y, b.z, ux, uy, uz, L, b.c);
      // rayTerrain 은 띄엄띄엄 보므로 끝점이 땅 밑이면 그 사이에서 닿은 곳을 찾음
      if (!b.ghost && !(h.t <= L) && b.y + uy * L < heightAt(b.x + ux * L, b.z + uz * L)) { let a = 0, e = L; for (let n = 0; n < 8; n++) { const m = (a + e) / 2; if (b.y + uy * m < heightAt(b.x + ux * m, b.z + uz * m)) e = m; else a = m; } h = { t: e, type: 'terrain', n: [0, 1, 0] }; }
      const hit = h.t <= L, t = hit ? h.t : L;
      if (!b.wz && !b.c.isPlayer) whiz(b, ux, uy, uz, t);
      b.x += ux * t; b.y += uy * t; b.z += uz * t; b.s += t; b.t += dt; b.vx *= f; b.vy = b.vy * f - GRAVITY * dt; b.vz *= f;
      if (hit) { stop(b); land(b, h, ux, uy, uz); } else if (b.s >= b.max || b.t > 6 || b.y < -60) stop(b);
    }
  }
  // 닿음: 피해 · 효과 (예전 fireWeapon 의 판정 그대로) — remote 는 효과만
  function land(b, h, ux, uy, uz) {
    const { c, d, id, x, y, z } = b, main = b.p === 0;
    if (b.remote) {
      FX.impact(x, y, z, h.type === 'char' ? 'blood' : h.type === 'terrain' ? 'dirt' : 'spark');
      if (h.type === 'char') { if (b.sk) SkinFx.hit(null, x, y, z, ux, uy, uz, b.sk, c); } else if (main) Audio.impact({ x, y, z }, false);
      return;
    }
    const dmg = d.dmg * (b.s > d.range ? clamp(1 - (b.s - d.range) / (d.range * 1.4), 0.35, 1) : 1);
    if (h.type === 'char') {
      const foe = h.char.alive && !sameTeam(c, h.char);
      if (b.sk && foe && !(G.dm && h.char.spawnProt > G.time)) SkinFx.hit(h.char, x, y, z, ux, uy, uz, b.sk, c);
      if (foe && !b.sh.hit) { b.sh.hit = true; if (c.isPlayer && b.sh.st) b.sh.st.hits++; }   // 명중률은 발 단위 (산탄은 한 알이라도)
      applyDamage(h.char, dmg, h.part, c, id, x, y, z);
      FX.impact(x, y, z, 'blood');
    } else if (h.type === 'veh') {
      Veh.damage(h.veh, dmg, c, id);
      FX.impact(x, y, z, h.veh.T.animal ? 'blood' : 'spark'); if (main) Audio.impact({ x, y, z }, !!h.veh.T.animal);
      if (c.isPlayer && !h.veh.dead) HUD.hitmarker(false, false);
    } else if (h.type === 'sky') { SkyTower.hit(h.tur, dmg, c); FX.impact(x, y, z, 'spark'); if (main) Audio.impact({ x, y, z }, false); }   // v37.92 보안 포탑
    else if (h.type === 'wall' && h.box && h.box.door) Doors.hit(h.box, dmg, x, y, z, ux, uz);   // v32 닫힌 문: 맞으면 흔들리고 어느 정도 맞으면 부서짐 (08_doors.js)
    else { FX.impact(x, y, z, h.type === 'terrain' ? 'dirt' : 'spark'); if (main) Audio.impact({ x, y, z }, false); }
  }
  // 내 머리 곁(2.8m)을 지나가는 남의 탄: '피융' — 쏜 자리가 가까우면 총소리에 묻히므로 뺌
  function whiz(b, ux, uy, uz, L) {
    const p = G.player; if (!p || !p.alive || p.mode !== 'ground' || b.s < 10) return;
    const ex = p.pos.x - b.x, ey = p.pos.y + p.height * 0.9 - b.y, ez = p.pos.z - b.z, a = ex * ux + ey * uy + ez * uz; if (a < 0 || a > L) return;
    const qx = ux * a - ex, qy = uy * a - ey, qz = uz * a - ez, r = Math.hypot(qx, qy, qz); if (r > 2.8) return;
    b.wz = 1; Audio.whiz({ x: b.x + ux * a, y: b.y + uy * a, z: b.z + uz * a }, 1 - r / 3.4, Math.hypot(b.vx, b.vy, b.vz) > 400);
  }

  // ---------- 예광 (빛줄기) ---------- 뒤를 조금 덮고 더함(밝은 하늘 앞에서도 빛깔이 보이게)
  const N = 128; let mesh = null, warm = 0; const _h = new THREE.Vector3(), _tl = new THREE.Vector3(), _w = new THREE.Vector3(), _c = new THREE.Color();
  function init(scene) {
    LIST.length = 0;
    if (!mesh) {
      const g = new THREE.BufferGeometry(), dyn = (n) => { const a = new THREE.BufferAttribute(new Float32Array(N * 4 * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; }, uv = [], ix = [];
      for (let i = 0; i < N; i++) { uv.push(-1, 0, 1, 0, -1, 1, 1, 1); const o = i * 4; ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }
      g.setAttribute('position', dyn(3)); g.setAttribute('aC', dyn(3)); g.setAttribute('aUV', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.setDrawRange(0, 0);
      mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
        vertexShader: 'attribute vec3 aC; attribute vec2 aUV; varying vec3 vC; varying vec2 vU; void main() { vC = aC; vU = aUV; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec3 vC; varying vec2 vU; void main() { float x = vU.x * vU.x, a = exp(-x * 4.5) * vU.y * (0.35 + 0.65 * vU.y), k = exp(-x * 20.0) * vU.y; gl_FragColor = vec4(vC * a * 1.15 + vec3(0.5, 0.42, 0.3) * k * dot(vC, vec3(0.4)), a * 0.85 * max(vC.r, max(vC.g, vC.b))); }',
        transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, fog: false }));
      mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.name = 'bullets';
    }
    warm = 3; if (scene) scene.add(mesh); else if (mesh.parent) mesh.parent.remove(mesh);
  }
  // 매 프레임 카메라가 정해진 뒤 (11_game.js): 날아가는 탄의 빛줄기 자리
  function draw() {
    if (!mesh || !G.camera) return;
    const g = mesh.geometry, P = g.attributes.position, C = g.attributes.aC, cam = G.camera.position, px = 2 * Math.tan(Scope.viewFov() * DEG / 2) / innerHeight; let n = 0;
    for (const b of LIST) {
      if (!b.vis || n >= N) continue;
      const sp = Math.hypot(b.vx, b.vy, b.vz), len = Math.min(b.s, clamp(sp * 0.022, 6, 22)), ka = Math.max(0, 1 - b.s / 40), kb = Math.max(0, 1 - (b.s - len) / 40), q = len / sp;
      _h.set(b.x + b.ox * ka, b.y + b.oy * ka, b.z + b.oz * ka); _tl.set(b.x - b.vx * q + b.ox * kb, b.y - b.vy * q + b.oy * kb, b.z - b.vz * q + b.oz * kb);
      _c.setHex(b.col); const e = b.p ? 0.45 : b.c.isPlayer ? 0.7 : 0.95;
      for (let s = 0; s < 2; s++) {
        const v = s ? _h : _tl, dx = v.x - cam.x, dy = v.y - cam.y, dz = v.z - cam.z, D = Math.hypot(dx, dy, dz);
        _w.set(dy * (_h.z - _tl.z) - dz * (_h.y - _tl.y), dz * (_h.x - _tl.x) - dx * (_h.z - _tl.z), dx * (_h.y - _tl.y) - dy * (_h.x - _tl.x)); const w = clamp(D * px * 3.8, 0.014, 0.8) / (_w.length() || 1), o = n * 4 + s * 2;
        P.setXYZ(o, v.x - _w.x * w, v.y - _w.y * w, v.z - _w.z * w); P.setXYZ(o + 1, v.x + _w.x * w, v.y + _w.y * w, v.z + _w.z * w); C.setXYZ(o, _c.r * e, _c.g * e, _c.b * e); C.setXYZ(o + 1, _c.r * e, _c.g * e, _c.b * e);
      }
      n++;
    }
    if (!n && warm > 0) { warm--; for (let i = 0; i < 4; i++) { P.setXYZ(i, cam.x, cam.y - 5, cam.z); C.setXYZ(i, 0, 0, 0); } n = 1; }   // 첫 발에 셰이더를 만드느라 끊기지 않게 미리
    g.setDrawRange(0, n * 6); mesh.visible = n > 0; if (n) { P.needsUpdate = true; C.needsUpdate = true; }
  }
  return { fire, streak, step, draw, init, clear: () => { LIST.length = 0; }, lift, time, hold, of, list: LIST };
})();
