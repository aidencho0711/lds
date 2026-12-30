// ============================================================
// 04_lie.js — 엎드린 몸 (v45.6)
//  예전: 엎드려도 충돌은 발 자리(반지름 0.34m)만 봤다. 몸은 앞으로 1.8m 뻗으므로 벽을 보고 엎드리면 머리와 눈이 벽을 지나갔고,
//   바위는 충돌 상자가 보이는 바위보다 작아서 옆이나 위에 엎드리면 몸이 바위 속에 묻혀 보이지 않았다
//  지금: · 발에서 머리까지 긴 몸 전체가 벽 · 문 · 나무 · 서 있는 차 · 바위(보이는 겉면)에 부딪힌다 — 밀려나거나, 자리가 없으면 엎드리지 못한다
//        · 몸이 땅 · 계단 · 바위 겉면의 기울기를 따라 눕는다 (sl 기울기 · up 들림) — 눈 · 맞는 자리(hitSpheres)도 같이
//  자리와 몸 방향만 있으면 어느 기기에서나 같은 값이 나오므로 주고받는 것은 없다. 자리를 미는 것은 그 캐릭터를 움직이는 기기만
// ============================================================
const Lie = (() => {
  const HEAD = 1.62, R = 0.27, TIP = 1.75, SS = [0, 0.45, 0.9, 1.35, TIP], UP = 1, DN = 0.62;   // 머리 가운데 · 몸 반지름 · 머리 끝 · 땅을 재는 자리 · 기울기 한도(오르막 45° · 내리막 32°)
  const own = (c) => !c.net || c.net.mine;
  let on = true;   // 끄면 예전처럼 발 자리만 (비교 · 문제가 생겼을 때)

  // ---------- 보이는 바위 ----------
  //  만들 때(02_world*.js) 적어 둔 자리 · 기울기 · 모형으로 월드 삼각형을 처음 가까이 갔을 때 한 번 만든다
  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3();
  const keep = (r, d, g) => { r.rx = d.rotation.x; r.rz = d.rotation.z; r.py = d.position.y; r.geo = g; };
  function tris(r) {
    const P = r.geo.attributes.position, I = r.geo.index, n = I ? I.count : P.count, a = new Float32Array(n * 3); let far = 0;
    _m.compose(_p.set(r.x, r.py, r.z), _q.setFromEuler(_e.set(r.rx, r.rot, r.rz)), _s.set(r.sx, r.sy, r.sz));
    for (let i = 0; i < n; i++) { _p.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(_m); a[i * 3] = _p.x; a[i * 3 + 1] = _p.y; a[i * 3 + 2] = _p.z; far = Math.max(far, Math.hypot(_p.x - r.x, _p.z - r.z)); }
    r.far = far; return (r.tri = a);
  }
  // (x, z) 에서 바위의 윗면 · 아랫면 높이 → _sp (바위 밖이면 false)
  const _sp = { top: 0, bot: 0 };
  function span(r, x, z) {
    const T = r.tri || tris(r); if ((x - r.x) ** 2 + (z - r.z) ** 2 > r.far * r.far) return false;
    let top = -1e9, bot = 1e9;
    for (let i = 0; i < T.length; i += 9) {
      const ax = T[i] - x, az = T[i + 2] - z, bx = T[i + 3] - x, bz = T[i + 5] - z, cx = T[i + 6] - x, cz = T[i + 8] - z;
      const u = bx * cz - bz * cx, v = cx * az - cz * ax, w = ax * bz - az * bx;
      if (!((u >= 0 && v >= 0 && w >= 0) || (u <= 0 && v <= 0 && w <= 0))) continue;
      const s = u + v + w; if (Math.abs(s) < 1e-9) continue;
      const y = (u * T[i + 1] + v * T[i + 4] + w * T[i + 7]) / s; if (y > top) top = y; if (y < bot) bot = y;
    }
    _sp.top = top; _sp.bot = bot; return top > -1e8;
  }
  // 몸 둘레의 충돌 상자 · 바위 모으기 (바위는 보이는 크기가 상자보다 커서 넓게)
  const _bx = [], _rk = []; let foot = null;   // foot: 딛고 선 바위
  function gather(x, y, z, fx, fz) {
    const mx = x + fx * 0.9, mz = z + fz * 0.9; queryBoxes(mx - 4.5, mz - 4.5, mx + 4.5, mz + 4.5, _bx); _rk.length = 0; foot = null; let n = 0;
    for (const b of _bx) {
      if (b.rk && b.rk.geo) {
        const r = b.rk; if (!r.tri) tris(r);
        if (Math.hypot(r.x - mx, r.z - mz) < r.far + 1.6) { _rk.push(r); if (Math.abs(y - b.y1) < 0.1 && x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1) foot = r; }
      }
      if (b.x1 > mx - 2.2 && b.x0 < mx + 2.2 && b.z1 > mz - 2.2 && b.z0 < mz + 2.2) _bx[n++] = b;
    }
    _bx.length = n;
  }

  // ---------- 땅에 맞추기: 몸 줄 높이 = y + up + sl × (발에서 앞으로 간 거리) ----------
  const F = { sl: 0, up: 0 }, _g = new Float64Array(SS.length);
  function fit(x, y, z, fx, fz) {
    let g = y, last = 0;
    for (let i = 0; i < SS.length; i++) {
      const px = x + fx * SS[i], pz = z + fz * SS[i]; let h = i ? groundAt(px, pz, g) : y;
      for (const r of _rk) if ((i || r === foot) && span(r, px, pz) && _sp.top > h && _sp.bot < h + 0.45 && (r === foot || _sp.top - g <= STEP_H)) {
        h = _sp.top;
        if (r === foot) for (const s of [-0.2, 0.2]) if (span(r, px - fz * s, pz + fx * s)) h = Math.max(h, _sp.top - 0.1);   // 옆으로 기운 면: 몸 옆이 묻히지 않게
      }
      _g[i] = h; if (last === i - 1 && g - h <= STEP_H) { last = i; g = h; }   // 0.6m 넘게 꺼지면 그 앞은 허공 (지붕 끝 · 바위 끝) — 거기까지로만 기울기를 잰다
      else if (h > g) g = h;
    }
    const N = SS.length - 1, sl = last ? clamp((_g[last] - _g[0]) / SS[last] * (last / N), -DN, UP) : 0; let up = 0;
    for (let i = 0; i <= N; i++) up = Math.max(up, _g[i] - y - sl * SS[i]);
    F.sl = sl; F.up = up; return F;
  }

  // ---------- 부딪힘 ----------
  // 밀어 볼 몸: collideChar(04_character.js) 가 읽는 값만 가진 빈 캐릭터
  const Q = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), height: STANCE_H.prone, veh: null, mode: 'ground' };
  const _c = [0, 0, 0, 0, 0, 0], _d = [[-1, 0], [1, 0], [0, -1], [0, 1], [0, 0], [0, 0]];
  // 몸(발 → 앞으로 L, 반지름 R)과 네모(가운데 cx·cz, 반폭 hx·hz, 옆축 ux·uz): 겹치면 Q.pos 를 가장 조금 미는 쪽으로 — 단 발이 네모를 건너가는 쪽은 안 됨. 0 안 겹침 · 1 밀었음 · -1 길이 없음
  function box(cx, cz, hx, hz, ux, uz, fx, fz, L, test) {
    const dx = Q.pos.x - cx, dz = Q.pos.z - cz, ax = dx * ux + dz * uz, az = dz * ux - dx * uz, gx = fx * ux + fz * uz, gz = fz * ux - fx * uz, bx = ax + gx * L, bz = az + gz * L;
    _c[0] = Math.max(ax, bx) + hx + R; _c[1] = hx + R - Math.min(ax, bx); _c[2] = Math.max(az, bz) + hz + R; _c[3] = hz + R - Math.min(az, bz);
    const nx = -gz, nz = gx, t = ax * nx + az * nz, w = hx * Math.abs(nx) + hz * Math.abs(nz) + R; _c[4] = w - t; _c[5] = w + t; _d[4][0] = nx; _d[4][1] = nz; _d[5][0] = -nx; _d[5][1] = -nz;
    for (let i = 0; i < 6; i++) if (_c[i] <= 1e-3) return 0;
    if (test) return 1;
    const inn = Math.abs(ax) < hx && Math.abs(az) < hz; let best = -1;
    for (let i = 0; i < 6; i++) {
      if (best >= 0 && _c[i] >= _c[best]) continue;
      if (!inn) {   // 발이 가는 길이 네모를 지나는지
        const sx = _d[i][0] * _c[i], sz = _d[i][1] * _c[i]; let t0 = 0, t1 = 1;
        for (const [p, d, h] of [[ax, sx, hx - 0.02], [az, sz, hz - 0.02]]) { if (Math.abs(d) < 1e-9) { if (Math.abs(p) > h) t1 = -1; } else { const u = (-h - p) / d, v = (h - p) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } }
        if (t0 < t1) continue;
      }
      best = i;
    }
    if (best < 0) return -1;
    const k = _c[best] + 2e-3, lx = _d[best][0] * k, lz = _d[best][1] * k; Q.pos.x += lx * ux - lz * uz; Q.pos.z += lx * uz + lz * ux; return 1;
  }
  // 바위 겉면이 몸보다 0.3m(가운데는 0.5m) 넘게 솟은 자리가 있는지 → 거기까지의 거리(없으면 -1)
  function inRock(r, x, z, fx, fz, L, y) {
    for (let s = Math.min(L + 0.13, TIP); s > 0.15; s -= 0.3) for (let k = -1; k < 2; k++) {
      const w = (s > 1.45 ? 0.12 : 0.22) * k, yl = y + F.up + F.sl * s;
      if (span(r, x + fx * s - fz * w, z + fz * s + fx * w) && _sp.top > yl + (k ? 0.3 : 0.5) && _sp.bot < yl + 0.42) return s;
    }
    return -1;
  }
  function rock(r, fx, fz, L, test) {
    const x = Q.pos.x, z = Q.pos.z, y = Q.pos.y, s = inRock(r, x, z, fx, fz, L, y); if (s < 0) return 0; if (test) return 1;
    let ox = x + fx * s - r.x, oz = z + fz * s - r.z, o = Math.hypot(ox, oz) || 1; ox /= o; oz /= o;
    let qx = x - r.x, qz = z - r.z; o = Math.hypot(qx, qz) || 1; qx /= o; qz /= o;
    const D = [[ox, oz], [-fz, fx], [fz, -fx], [qx, qz], [-fx, -fz]];
    for (let t = 0.04; t < 2.2; t += t < 0.3 ? 0.04 : 0.1) for (const [dx, dz] of D) {
      if (dx * qx + dz * qz < -0.3) continue;   // 바위 가운데 쪽으로는 밀지 않음
      if (inRock(r, x + dx * t, z + dz * t, fx, fz, L, y) < 0) { Q.pos.x = x + dx * t; Q.pos.z = z + dz * t; return 1; }
    }
    return -1;
  }
  // 한 바퀴: Q.pos 의 몸이 닿는 것마다 밀기. 0 닿는 것 없음 · 1 밀었음(다시 볼 것) · -1 막힘 (test: 밀지 않고 닿는지만)
  const _vh = [];
  function pass(fx, fz, L, test) {
    gather(Q.pos.x, Q.pos.y, Q.pos.z, fx, fz); fit(Q.pos.x, Q.pos.y, Q.pos.z, fx, fz); let hit = 0;
    for (const b of _bx) {
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, hx = (b.x1 - b.x0) / 2, hz = (b.z1 - b.z0) / 2;
      const s = clamp((clamp(Q.pos.x + fx * L / 2, b.x0, b.x1) - Q.pos.x) * fx + (clamp(Q.pos.z + fz * L / 2, b.z0, b.z1) - Q.pos.z) * fz, 0, L), yl = Q.pos.y + F.up + F.sl * s;
      if (b.y0 >= yl + 0.55 || b.y1 <= yl + (Math.min(hx, hz) >= 0.5 ? STEP_H : 0.3)) continue;   // 0.6m 까지의 넓은 단은 타고 오르고, 얇은 턱은 0.3m 까지만
      if (b.rk && b.rk === foot) continue;
      const k = box(cx, cz, hx, hz, 1, 0, fx, fz, L, test); if (k < 0) return -1; if (k) { hit = 1; if (test) return 1; }
    }
    for (const r of _rk) { if (r === foot) continue; const k = rock(r, fx, fz, L, test); if (k < 0) return -1; if (k) { hit = 1; if (test) return 1; } }
    if (Veh.active) for (const v of Veh.near(Q.pos.x, Q.pos.z, 6, _vh)) {
      const T = v.T; if (v.dead && T.animal || Math.hypot(v.vx, v.vz) > 1.5) continue;   // 달리는 차는 예전대로 (치임 판정은 08_vehicle.js)
      const yl = Q.pos.y + F.up; if (yl > v.pos.y + T.H - 0.2 || yl + 0.6 < v.pos.y + 0.3) continue;
      const sx = Math.sin(v.yaw), cz = Math.cos(v.yaw), k = box(v.pos.x + sx * T.zc, v.pos.z + cz * T.zc, T.hw, T.hl, cz, -sx, fx, fz, L, test); if (k < 0) return -1; if (k) { hit = 1; if (test) return 1; }
    }
    return hit;
  }
  // 밀려난 자리(Q.pos)로 옮겨도 되는지: 너무 멀거나 · 아래로 떨어지거나 · 그 사이에 벽이 있으면 안 됨
  function reach(c) {
    const dx = Q.pos.x - c.pos.x, dz = Q.pos.z - c.pos.z, d = Math.hypot(dx, dz); if (d < 0.02) return true;
    if (d > 2.3 || c.pos.y - Q.pos.y > 0.7) return false;
    const h = rayBoxes(c.pos.x, c.pos.y + STEP_H + 0.05, c.pos.z, dx / d, 0, dz / d, d, true); return h.t >= d;
  }
  const land = (c) => { if (c.onGround) Q.pos.y = groundAt(Q.pos.x, Q.pos.z, Q.pos.y); };
  // c 를 yaw 쪽으로 길이 k(0~1)만큼 눕혔을 때 들어갈 자리 → Q.pos (없으면 false)
  function solve(c, yaw, k) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw), L = HEAD * k; Q.pos.copy(c.pos); Q.vel.set(0, 0, 0);
    for (let i = 0; i < 7; i++) { const r = pass(fx, fz, L); if (!r) return reach(c); if (r < 0) break; collideChar(Q); land(c); }
    // 그래도 걸리면 뒤로 물러난다 (정면의 벽 · 벽 모서리)
    for (let t = 0.12; t <= 2.2; t += 0.12) {
      const x = c.pos.x - fx * t, z = c.pos.z - fz * t; Q.pos.set(x, c.pos.y, z); collideChar(Q); if (Math.hypot(Q.pos.x - x, Q.pos.z - z) > 0.3) return false;
      land(c); if (!pass(fx, fz, L, true)) return reach(c);
    }
    return false;
  }
  const fits = (c, yaw) => { Q.pos.copy(c.pos); return !pass(Math.sin(yaw), Math.cos(yaw), HEAD - 0.12, true); };
  // yaw 에서 가까운 방향부터 들어갈 자리를 찾음 (n 칸 × 15°) → 방향 · 없으면 null
  function around(c, yaw, n, ok) { for (let i = 0; i <= n; i++) for (const s of i && i < 12 ? [1, -1] : [1]) if (ok(yaw + s * i * Math.PI / 12)) return yaw + s * i * Math.PI / 12; return null; }

  // ---------- 쓰는 곳 ----------
  const take = (c) => {
    const dx = Q.pos.x - c.pos.x, dz = Q.pos.z - c.pos.z, d = Math.hypot(dx, dz);
    if (d > 1e-4) { const v = (c.vel.x * dx + c.vel.z * dz) / d; if (v < 0) { c.vel.x -= dx / d * v; c.vel.z -= dz / d * v; } }
    c.pos.x = Q.pos.x; c.pos.z = Q.pos.z; if (c.onGround) c.pos.y = Q.pos.y;
  };
  // lieFree: 기절한 봇이 좁은 곳에 걸렸을 때 잠깐 끔 (07_bot.js updateKnocked)
  const down = (c) => on && c.stance === 'prone' && c.alive && !c.veh && !c.inWater && c.mode === 'ground' && !(c.lieFree > G.time), len = (c) => Math.min(1, c.anim.prone * 2);
  // 엎드려도 되는지 (보는 쪽 → 안 되면 좌우 60° 까지) · 눕는 동안 그쪽으로 몸을 돌림
  function start(c) {
    if (!on || !c.onGround) return true;
    const y = around(c, c.yaw, 4, (a) => solve(c, a, 1)); if (y === null) return false;
    c.lieYaw = y; if (!c.root.visible && !c.isPlayer) c.bodyYaw = y; return true;
  }
  // 움직인 뒤 (stepPhysics 끝 · 이 기기가 움직이는 캐릭터) — px·pz: 움직이기 전 자리
  function step(c, px, pz) {
    if (!down(c)) return; const k = len(c), A = c.lieA || (c.lieA = { x: 0, z: 0, y: 0, w: 0, k: -1, t: 0 });
    if (k < 0.05 || (A.x === c.pos.x && A.z === c.pos.z && A.y === c.pos.y && A.w === c.bodyYaw && A.k === k && G.time < A.t)) return;   // 가만히 있으면 0.25초마다만 (문 · 차)
    if (solve(c, c.bodyYaw, k)) take(c);
    else {
      const x = c.pos.x, z = c.pos.z; c.pos.x = px; c.pos.z = pz; c.vel.x = c.vel.z = 0;
      if (solve(c, c.bodyYaw, k)) take(c);
      else if (c.lieYaw == null) {
        if (c.knocked) { c.pos.x = x; c.pos.z = z; const y = around(c, c.bodyYaw, 12, (a) => solve(c, a, 1)); if (y !== null) { c.lieYaw = y; take(c); } }   // 기절: 못 일어나므로 몸이 들어가는 방향으로 돌림
        else { c.stance = 'crouch'; c.noLie = G.time + 2; }
      }
    }
    A.x = c.pos.x; A.z = c.pos.z; A.y = c.pos.y; A.w = c.bodyYaw; A.k = k; A.t = G.time + 0.25;
  }
  // 몸 방향 돌리기 (animateChar) — yaw: 이번 프레임에 돌리려는 방향. 막히면 그대로
  function turn(c, yaw, dt) {
    if (!down(c)) { c.lieYaw = null; c.bodyYaw = yaw; return; }
    const k = len(c), mine = own(c);
    if (c.lieYaw != null) {
      const d = angleDiff(c.bodyYaw, c.lieYaw); c.bodyYaw += d * clamp(dt * (c.knocked ? 9 : 25), 0, 1); if (mine && solve(c, c.bodyYaw, k)) take(c);
      if (Math.abs(d) < 0.03 && c.anim.prone > 0.9) c.lieYaw = null; return;
    }
    if (Math.abs(angleDiff(c.bodyYaw, yaw)) < 1e-4) return;
    if (k < 0.05) { c.bodyYaw = yaw; return; }
    if ((c.lieWait || 0) > G.time && G.time > c.lieWait - 0.2) return;
    // 한 번에 0.6m 넘게 비켜야 하면 순간이동처럼 보이므로 돌지 않음
    if (mine) { if (solve(c, yaw, k) && Math.hypot(Q.pos.x - c.pos.x, Q.pos.z - c.pos.z) < 0.6) { take(c); c.bodyYaw = yaw; } else c.lieWait = G.time + 0.1; return; }
    // 다른 기기의 캐릭터: 자리는 그 기기가 정함 → 들어가는 방향으로만 돌린다
    if (fits(c, yaw)) c.bodyYaw = yaw; else { if (!fits(c, c.bodyYaw)) { const y = around(c, c.yaw, 12, (a) => fits(c, a)); if (y !== null) c.lieYaw = y; } c.lieWait = G.time + 0.1; }
  }
  // 땅에 맞춘 기울기 · 들림을 캐릭터에 (매 프레임 · dt 없으면 바로)
  function update(c, dt) {
    if (!(c.anim.prone > 0.02)) { c.lsl = c.lup = 0; return; } if (!c.alive && c.lsl !== undefined) return;
    if (!on || c.veh || c.inWater || c.mode !== 'ground') { c.lsl = c.lup = 0; return; }
    const B = c.lieB || (c.lieB = { x: 1e9, y: 0, z: 0, w: 0, sl: 0, up: 0 });
    if (Math.abs(B.x - c.pos.x) + Math.abs(B.z - c.pos.z) + Math.abs(B.y - c.pos.y) + Math.abs(B.w - c.bodyYaw) > 0.004) {
      const fx = Math.sin(c.bodyYaw), fz = Math.cos(c.bodyYaw); gather(c.pos.x, c.pos.y, c.pos.z, fx, fz); fit(c.pos.x, c.pos.y, c.pos.z, fx, fz);
      B.x = c.pos.x; B.y = c.pos.y; B.z = c.pos.z; B.w = c.bodyYaw; B.sl = F.sl; B.up = F.up;
    }
    const q = dt === undefined || c.anim.prone < 0.25 ? 1 : clamp(dt * 12, 0, 1); c.lsl = lerp(c.lsl || 0, B.sl, q); c.lup = lerp(c.lup || 0, B.up, q);
  }
  // 엎드린 몸 위의 점: 발에서 몸을 따라 s, 몸 위로 h
  function point(c, s, h, out) {
    const sl = c.lsl || 0, n = 1 / Math.sqrt(1 + sl * sl), f = (s - h * sl) * n;
    out.x = c.pos.x + Math.sin(c.bodyYaw) * f; out.y = c.pos.y + (c.lup || 0) + (s * sl + h) * n; out.z = c.pos.z + Math.cos(c.bodyYaw) * f; return out;
  }
  return { keep, start, step, turn, update, point, solve, span, fits, get on() { return on; }, set on(v) { on = !!v; }, get fit() { return F; }, Q };
})();
