// ============================================================
// 06_combat_lob.js — v31 박격포 · 플레어건 (06_combat.js 의 날아가는 탄 ROCKETS 를 같이 씀)
//  · 박격포: 조준점이 가리키는 땅(30~350m · 하늘이면 그 방향 최대 사거리)으로 높은 포물선. 비행 시간 2.6초 + 60m 마다 1초
//    → 떨어질 자리를 땅에 표시(HUD 거리) · 거리가 멀수록 조금 흩어짐(1m + 거리 1.2%) · 지붕 아래·차 안에서는 못 쏨
//    → 땅에 닿으면 폭발(반경 12m · v33.3 85% 안은 처치, 가장자리만 줄어듦 · 엄폐하면 1/5 — 바로 옆은 그래도 처치) · 떨어지기 2초 전 가까이 있으면 휘파람 소리
//  · 플레어건: 하늘로(35° 이상) 쏘면 신호탄이 꼭대기에서 붉게 터지고 → 그 자리로 BRDM 보급(08_flaredrop.js). 사람에게 피해 없음
//  · 스킨: 탄·신호탄 모양은 GunSkin.dress, 꼬리·터짐 모양은 아래 표(LOB_TRAIL · LOB_BURST · Boom 폭발 style)에 스킨 효과 종류(fx.kind)로 더한다
// ============================================================
const LOB_FLAME = {};    // 스킨 fx.kind → 신호탄 불꽃 색
const LOB_TRAIL = {};    // 스킨 fx.kind → (r, p, dx, dy, dz, dt) 꼬리 효과 (박격포탄·신호탄)
const LOB_BURST = {};    // 스킨 fx.kind → (x, y, z, r) 신호탄이 터질 때 효과 (기본 효과 대신)
const LOB_PROJ = {};     // 스킨 fx.kind → (g) => 날아가는 탄 모양을 g 에 지음 (+z 가 앞 · 스킨 색은 직접) — 없으면 총 모델의 proj 에 스킨을 입힘
const _lbA = new THREE.Vector3(), _lbD = new THREE.Vector3(), _lbP = new THREE.Vector3();
// 머리 위가 트였나 (지붕·다리 아래면 못 쏨)
function mortarSky(c) { const h = rayBoxes(c.pos.x, c.pos.y + 1.7, c.pos.z, 0, 1, 0, 25, false); return !(h.t < 25); }
// 떨어질 자리: 조준선(내 화면 가운데)이 닿는 땅·지붕 · 하늘이면 그 방향 최대 사거리 · 수평 거리는 rMin~rMax
function mortarAim(c, out) {
  const d = ITEMS.mortar; let ox, oy, oz;
  if (c.isPlayer && G.camera) { G.camera.getWorldDirection(_lbD); ox = G.camera.position.x; oy = G.camera.position.y; oz = G.camera.position.z; }
  else { c.eye(_lbA); ox = _lbA.x; oy = _lbA.y; oz = _lbA.z; _lbD.set(Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch), Math.cos(c.yaw) * Math.cos(c.pitch)); }
  const far = d.rMax * 1.5; let t = far;
  const hb = rayBoxes(ox, oy, oz, _lbD.x, _lbD.y, _lbD.z, t, false); if (hb.t < t) t = hb.t;
  const ht = rayTerrain(ox, oy, oz, _lbD.x, _lbD.y, _lbD.z, t); if (ht < t) t = ht;
  const hit = t < far;
  let hx = ox + _lbD.x * t - c.pos.x, hz = oz + _lbD.z * t - c.pos.z, hd = Math.hypot(hx, hz);
  if (!hit || hd < 0.5) { const L = Math.hypot(_lbD.x, _lbD.z); hx = L > 1e-3 ? _lbD.x / L : Math.sin(c.yaw); hz = L > 1e-3 ? _lbD.z / L : Math.cos(c.yaw); hd = hit ? d.rMin : d.rMax; hx *= hd; hz *= hd; }
  const k = clamp(hd, d.rMin, d.rMax) / hd;
  out.x = c.pos.x + hx * k; out.z = c.pos.z + hz * k; out.d = hd * k; out.clamped = k !== 1 || !hit;
  out.y = groundAt(out.x, out.z, 999); if (out.y < WATER_Y && heightAt(out.x, out.z) < WATER_Y) out.y = WATER_Y;
  return out;
}
// v37.9 봇 박격포(07_bot_arms.js): 겨눈 땅 p {x, z} — 수평 거리는 rMin~rMax 로 자름 (mortarAim 과 같은 out)
function lobAt(c, p, out) {
  const d = ITEMS.mortar, hx = p.x - c.pos.x, hz = p.z - c.pos.z, hd = Math.hypot(hx, hz) || 1, k = clamp(hd, d.rMin, d.rMax) / hd;
  out.x = c.pos.x + hx * k; out.z = c.pos.z + hz * k; out.d = hd * k; out.clamped = k !== 1;
  out.y = groundAt(out.x, out.z, 999); if (out.y < WATER_Y && heightAt(out.x, out.z) < WATER_Y) out.y = WATER_Y;
  return out;
}
// ---------- v31.1 박격포 설치 · 조준 ----------
//  들고 사격 = 그 자리에 설치(MORTAR_SET초 · 무릎 꿇고 받침판을 몸 앞 땅에) → 설치된 동안은 움직이지 않고:
//   · 겨눌 자리 = 카메라 방향 + 거리(스틱·W/S 위아래 · 휠) 또는 지도에서 찍은 자리(지도 조준 — 카메라를 돌려도 그대로 · 스틱을 움직이면 그 자리에서 이어서 손조준)
//   · 스틱·A/D 좌우 = 방향 미세 조정 · 관은 거리에 따라 세움(가까울수록 높이 — el)
//   · 사격 = 포탄을 넣어 발사 → 포탄이 있으면 바로 다음 포탄 장전 · 장전·설치 중에 누르면 끝나는 대로 쏨
//  해체: 점프(모바일 해체 버튼) · 달리기 → MORTAR_PACK초 / 무기 바꾸기 · 기절 · 죽음 · 차 · 물 → 바로
//  c.mdep = { on, t(설치 진행 0~1), az(관 방향), el(관 고각) } — 다른 기기 캐릭터는 10_net.js 가 채움(FL.mortar) · 04_motion.js 가 무릎 꿇은 자세 + 땅에 놓인 박격포
const MORTAR_SET = 0.9, MORTAR_PACK = 0.6;
const mortarT = (d) => 2.8 + d / 120;          // 비행 시간(초): 100m 3.6 · 500m 7 · 1000m 11.1
const mortarSpread = (d) => 0.6 + d * 0.004;   // 떨어지는 자리 흩어짐 반지름(m): 100m 1 · 1000m 4.6
const Mortar = (() => {
  const S = { d: 150, lock: null, q: false, wheel: 0 }, _a = {}, _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _o = new THREE.Vector3(), _dv = new THREE.Vector3();
  const FWD = 0.36, SIDE = 0.05;   // 받침판 자리: 몸 앞 · 조금 왼쪽 (왼손이 관을 잡음)
  const D = () => ITEMS.mortar;
  const held = (p) => !!(p && p.weapon && ITEMS[p.weapon.id].lob);
  const ready = (c) => !!(c && c.mdep && c.mdep.on && c.mdep.t >= 1);
  // 관 고각: 가까울수록 세움 (약 76° → 47°)
  function el(d) { const m = D(); return 1.32 - 0.5 * clamp((d - m.rMin) / (m.rMax - m.rMin), 0, 1); }
  // 설치할 수 없으면 까닭 ('wait' = 잠깐 뒤에)
  function why(p) {
    if (p.veh || p.mode !== 'ground') return '여기서는 설치할 수 없습니다';
    if (p.inWater) return '물속에서는 설치할 수 없습니다';
    if (!p.onGround || p.vault) return '땅을 딛고 설치하세요';
    if (p.equipT > 0 || p.rl || p.heal || p.throwMode) return 'wait';
    if (!mortarSky(p)) return '지붕 아래에서는 박격포를 설치할 수 없습니다';
    return '';
  }
  function deploy(p) {
    const w = why(p);
    if (w) { if (w !== 'wait' && G.time - (p.mortarTold || -9) > 1.5) { p.mortarTold = G.time; HUD.toast(w, 'warn'); } return false; }
    aim(p, _a); p.mdep = { on: true, t: 0, az: _a.az, el: el(_a.d) }; p.stance = 'stand'; p.sprint = false; p.lean = 0; p.inspectT = 0;
    Audio.mech('equip', null, 'mortar', true);
    return true;
  }
  function pack(p, now) {
    if (!p || !p.mdep) return; S.q = false;
    if (now) { p.mdep = null; return; }
    if (p.mdep.on) { p.mdep.on = false; p.mdep.t = Math.min(p.mdep.t, 1); Audio.mech('equip', null, 'mortar', true); }
  }
  // 내 박격포가 지금 겨눈 자리 → out {x, y, z, d, az, clamped, lock}
  function aim(p, out) {
    const m = D(); let x, z, d;
    if (S.lock) { x = S.lock.x - p.pos.x; z = S.lock.z - p.pos.z; d = Math.hypot(x, z); if (d < 0.5) { x = Math.sin(p.yaw); z = Math.cos(p.yaw); d = 1; } else { x /= d; z /= d; } }
    else { x = Math.sin(p.yaw); z = Math.cos(p.yaw); d = S.d; }
    const dc = clamp(d, m.rMin, m.rMax);
    out.x = p.pos.x + x * dc; out.z = p.pos.z + z * dc; out.d = dc; out.clamped = Math.abs(dc - d) > 0.5; out.az = Math.atan2(x, z); out.lock = !!S.lock;
    out.y = groundAt(out.x, out.z, 999); if (out.y < WATER_Y && heightAt(out.x, out.z) < WATER_Y) out.y = WATER_Y;
    return out;
  }
  // 매 프레임 (09_player.js updatePlayer · 지도를 연 동안은 11_game.js 가 입력 없이): 설치(해체) 중이면 true — 이동 입력은 조준에 씀
  function step(p, dt, mx, mz, jump, sprint) {
    const m = p.mdep;
    if (m && (!held(p) || p.veh || p.inWater || p.knocked || p.mode !== 'ground')) { pack(p, true); return false; }
    if (!m) { S.q = false; S.wheel = 0; return false; }
    if (!m.on) { m.t -= dt / MORTAR_PACK; if (m.t <= 0) p.mdep = null; return true; }
    m.t = Math.min(1, m.t + dt / MORTAR_SET);
    if (jump || sprint) { pack(p); return true; }
    const wh = S.wheel; S.wheel = 0;
    if (Math.abs(mz) > 0.05 || Math.abs(mx) > 0.05 || wh) {
      if (S.lock) { aim(p, _a); p.yaw = _a.az; S.d = _a.d; S.lock = null; }   // 지도 조준에서 이어서 손조준
      const md = D();
      S.d = clamp(S.d + mz * (30 + S.d * 0.35) * dt - Math.sign(wh) * Math.max(5, Math.round(S.d * 0.04)), md.rMin, md.rMax);
      p.yaw -= mx * 0.45 * dt;
    }
    aim(p, _a); m.az += angleDiff(m.az, _a.az) * clamp(dt * 9, 0, 1); m.el += (el(_a.d) - m.el) * clamp(dt * 5, 0, 1);
    if (S.q && m.t >= 1) fire(p);
    return true;
  }
  // 사격 버튼 (09_player.js playerFire): 설치 전이면 설치, 설치됐으면 쏨
  function input(p) {
    p.fireHold = false;
    const press = Input.fire && !p.firedThisPress; if (Input.fire) p.firedThisPress = true; else p.firedThisPress = false;
    if (!press) return;
    if (!p.mdep) { deploy(p); return; }
    if (!p.mdep.on) return;
    fire(p);
  }
  function fire(p) {
    S.q = false;
    const wi = p.weapon; if (!wi || !held(p) || !p.mdep || !p.mdep.on) return false;
    if (p.mdep.t < 1 || p.rl || p.cycle || p.equipT > 0 || p.fireCd > 0) { S.q = true; return false; }   // 설치·장전이 끝나면 쏨
    if (wi.mag <= 0) { if (startReload(p)) S.q = true; else { Audio.dryfire(); HUD.toast('박격포탄(60mm)이 없습니다', 'warn'); } return false; }
    p.eye(_o); _dv.set(Math.sin(p.mdep.az), 1, Math.cos(p.mdep.az)).normalize();
    if (!fireWeapon(p, _o, _dv)) return false;
    p.lastShotT = G.time;
    if (wi.mag <= 0) startReload(p);   // 바로 다음 포탄
    return true;
  }
  // 설치된 박격포의 총 월드 회전 q · 원점 o (04_motion.js placeGun) — 관 방향 a.dAz · 고각 a.dEl, 받침판의 가장 낮은 점을 몸 앞 땅에
  function pose(c, a, gun, q, o) {
    const meta = gun.userData.meta, P = meta.plate; if (!P) return false;
    _e.set(-(a.dEl - (meta.el || 0.8)), a.dAz, 0); q.setFromEuler(_e);
    const s = Math.sin(a.dAz), co = Math.cos(a.dAz), bx = c.pos.x + s * FWD + co * SIDE, bz = c.pos.z + co * FWD - s * SIDE;
    let lo = 1e9, cx = 0, cz = 0;
    for (const v of P) { _p.fromArray(v).applyQuaternion(q); if (_p.y < lo) lo = _p.y; cx += _p.x; cz += _p.z; }
    cx /= P.length; cz /= P.length;
    o.set(bx - cx, groundAt(bx, bz, c.pos.y + 0.8) - lo - 0.012, bz - cz);
    return true;
  }
  // 지도 (10_hud.js drawMapLayer): 박격포를 들었으면 사거리 원 · 겨눈 자리 · 날아가는 내 포탄
  function drawMap(ctx, toPx, scale, opts) {
    const p = G.player; if (!held(p) || !p.alive || p.mode !== 'ground' || p.veh) return;
    const m = D(), [px, py] = toPx(p.pos.x, p.pos.z), big = !!opts.labels;
    ctx.save();
    ctx.fillStyle = 'rgba(255,176,74,0.07)'; ctx.beginPath(); ctx.arc(px, py, m.rMax * scale, 0, TAU); ctx.arc(px, py, m.rMin * scale, 0, TAU, true); ctx.fill('evenodd');
    ctx.setLineDash([7, 5]); ctx.strokeStyle = 'rgba(255,176,74,0.95)'; ctx.lineWidth = big ? 2 : 1.2; ctx.beginPath(); ctx.arc(px, py, m.rMax * scale, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(224,69,58,0.3)'; ctx.beginPath(); ctx.arc(px, py, Math.max(2, m.rMin * scale), 0, TAU); ctx.fill();
    if (big) { ctx.font = `600 ${Math.max(11, Math.round(ctx.canvas.width / 64))}px 'IBM Plex Sans KR', sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(0,0,0,0.6)'; const ty = py - m.rMax * scale - 6; ctx.fillText(`박격포 최대 ${m.rMax}m`, px + 1, ty + 1); ctx.fillStyle = '#ffb04a'; ctx.fillText(`박격포 최대 ${m.rMax}m`, px, ty); }
    if (p.mdep || S.lock) {
      const A = aim(p, _a), [tx, ty] = toPx(A.x, A.z), r = Math.max(big ? 8 : 4, m.blastR * scale), lk = A.lock;
      ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(255,240,200,0.75)'; ctx.lineWidth = big ? 1.5 : 1; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(tx, ty); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = lk ? 'rgba(255,80,50,0.28)' : 'rgba(255,190,80,0.22)'; ctx.strokeStyle = lk ? '#ff5a3a' : '#ffc860'; ctx.lineWidth = big ? 2.2 : 1.4;
      ctx.beginPath(); ctx.arc(tx, ty, r, 0, TAU); ctx.fill(); ctx.stroke();
      const k = r + (big ? 7 : 3); ctx.beginPath(); ctx.moveTo(tx - k, ty); ctx.lineTo(tx - r * 0.35, ty); ctx.moveTo(tx + r * 0.35, ty); ctx.lineTo(tx + k, ty); ctx.moveTo(tx, ty - k); ctx.lineTo(tx, ty - r * 0.35); ctx.moveTo(tx, ty + r * 0.35); ctx.lineTo(tx, ty + k); ctx.stroke();
      if (big) { const t = `${Math.round(A.d)}m · ${mortarT(A.d).toFixed(1)}초`; ctx.font = `700 ${Math.max(12, Math.round(ctx.canvas.width / 56))}px 'IBM Plex Sans KR', sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillText(t, tx + 1, ty - k - 5); ctx.fillStyle = lk ? '#ff8a6a' : '#ffd27a'; ctx.fillText(t, tx, ty - k - 6); }
    }
    for (const r of ROCKETS) if (r.id === 'mortar' && r.owner === p) { const [sx, sy] = toPx(r.x, r.z); ctx.fillStyle = '#fff2c8'; ctx.strokeStyle = '#111'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(sx, sy, big ? 3.5 : 2, 0, TAU); ctx.fill(); ctx.stroke(); }
    ctx.restore();
  }
  // 지도를 누름 (10_hud.js): 박격포를 들었으면 그 자리를 겨눔(지도 조준) — 찍은 자리를 다시 누르면 풂. 다른 마커는 그대로
  function mapTap(x, z, near) {
    const p = G.player; if (!held(p) || !p.alive || p.mode !== 'ground' || p.veh) return false;
    const m = D(), d = Math.hypot(x - p.pos.x, z - p.pos.z);
    if (S.lock && Math.hypot(S.lock.x - x, S.lock.z - z) < near) { S.lock = null; HUD.toast('지도 조준을 풀었습니다 — 카메라 방향으로 겨눕니다'); return true; }
    if (d > m.rMax) { HUD.toast(`사거리 밖입니다 (${Math.round(d)}m · 최대 ${m.rMax}m)`, 'warn'); return true; }
    if (d < m.rMin) { HUD.toast(`너무 가깝습니다 (최소 ${m.rMin}m)`, 'warn'); return true; }
    S.lock = { x, z }; S.d = d; p.yaw = Math.atan2(x - p.pos.x, z - p.pos.z);
    return true;
  }
  // 지도 옆 단추 (10_hud.js): 포격 = 안 했으면 설치부터 · 끝나는 대로 쏨
  function mapFire() {
    const p = G.player; if (!held(p) || !p.alive) return;
    if (!S.lock && !p.mdep) { HUD.toast('지도를 눌러 포격 지점을 먼저 찍으세요', 'warn'); return; }
    if (!p.mdep && !deploy(p)) return;
    if (p.mdep && p.mdep.on) S.q = true;
  }
  // 지도 옆 글 · 단추 상태
  function panel() {
    const p = G.player, on = held(p) && p.alive && p.mode === 'ground' && !p.veh, A = on && (p.mdep || S.lock) ? aim(p, _a) : null, wi = on ? p.weapon : null;
    const ammo = wi ? wi.mag + p.inv.count('a60') : 0;
    return { on, lock: !!S.lock, dep: !!(on && p.mdep && p.mdep.on), d: A ? Math.round(A.d) : 0, t: A ? mortarT(A.d) : 0, ammo, q: S.q };
  }
  function clearLock() { S.lock = null; }
  function wheel(dy) { if (G.player && G.player.mdep && G.player.mdep.on) S.wheel += dy > 0 ? 1 : -1; }
  function reset() { S.lock = null; S.q = false; S.wheel = 0; }
  return { el, deploy, pack, aim, step, input, fire, pose, drawMap, mapTap, mapFire, panel, clearLock, wheel, reset, ready, get queued() { return S.q; } };
})();
function fireLob(c, wi, d, id, origin, dir, g, meta) {
  const tl = meta && meta.tipPos, tip = tl ? gunWorldPoint(c, tl[0], tl[1], tl[2], new THREE.Vector3()) : null;
  const start = tip && tip.distanceTo(origin) < 3 ? tip.clone() : origin.clone().addScaledVector(dir, 0.6);
  let D, sp;
  if (d.lob) {
    const A = c.isPlayer && c.mdep ? Mortar.aim(c, {}) : c.botLob && c.botLob.x !== undefined ? lobAt(c, c.botLob, {}) : mortarAim(c, {}), e = mortarSpread(A.d) * Math.sqrt(Math.random()), ea = Math.random() * TAU;   // v31.1 설치한 박격포: 겨눈 자리(손조준·지도 조준)
    const tx = A.x + Math.cos(ea) * e, tz = A.z + Math.sin(ea) * e, ty = Math.max(groundAt(tx, tz, 999), WATER_Y - 0.3);
    const T = mortarT(A.d), gg = d.rg, vx = (tx - start.x) / T, vz = (tz - start.z) / T, vy = (ty - start.y + 0.5 * gg * T * T) / T;
    sp = Math.hypot(vx, vy, vz); D = new THREE.Vector3(vx / sp, vy / sp, vz / sp);
  } else {
    const s = weaponSpread(c) * DEG * 0.5, a = Math.random() * TAU, r = Math.sqrt(Math.random()) * Math.tan(s);
    const up = Math.abs(dir.y) > 0.95 ? _v2.set(1, 0, 0) : _v2.set(0, 1, 0), ax = _rk.crossVectors(dir, up).normalize(), bx = _rk2.crossVectors(ax, dir).normalize();
    D = new THREE.Vector3().copy(dir).addScaledVector(ax, Math.cos(a) * r).addScaledVector(bx, Math.sin(a) * r).normalize(); sp = d.rv;
  }
  const rk = spawnRocket(c, start, D, start, id, false, sp);
  if (G.net) Net.ev({ k: 'rkt', c: c.id, w: id, s: +sp.toFixed(2), p: [+start.x.toFixed(2), +start.y.toFixed(2), +start.z.toFixed(2)], v: [+D.x.toFixed(4), +D.y.toFixed(4), +D.z.toFixed(4)] });
  lobMuzzle(id, start, D, c.isPlayer);
  if (g && g.userData.skin) GunSkin.shot(g, c);
  c.bloom = Math.min(c.bloom + d.recoil * 0.22, 4); c.inspectT = 0;
  if (d.rocket) { c.spentT = 0.7; c.spentSlot = c.inv.cur; }   // 플레어건: 다 쓰면 버림
  Audio.lob(d.lob ? 'mortar' : 'flare', origin, c.isPlayer);
  G.noises.push({ x: origin.x, y: origin.y, z: origin.z, t: G.time, r: d.lob ? 260 : 140, by: c, kind: 'shot' });
  if (d.lob && c.isPlayer) G.shake = Math.max(G.shake || 0, 0.35);
  return !!rk;
}
// 쏠 때 포구 효과: 박격포 = 짧은 섬광 + 포구 위로 솟는 연기 고리 · 플레어건 = 붉은 불티와 연기
function lobMuzzle(id, p, D, own) {
  const s = own ? 0.7 : 1;
  if (id === 'mortar') {
    // 포구(05_models_guns5.js tipPos)에서: 하얀 섬광 + 짧은 불빛 · 관 방향으로 솟는 연기 · 발밑 실제 땅에서 흙먼지
    FX.puff(p.x, p.y, p.z, 0xfff0c8, 0.55 * s, 0.06, 2.2, 0); FX.puff(p.x + D.x * 0.12, p.y + D.y * 0.12, p.z + D.z * 0.12, 0xffe2a8, 0.9 * s, 0.09, 1.6, 0);
    if (G.muzzleLight && G.camera && p.distanceTo(G.camera.position) < 60) { G.muzzleLight.position.copy(p); G.muzzleLight.intensity = own ? 3.2 : 2.4; }
    for (let i = 0; i < 6; i++) FX.puff(p.x + D.x * i * 0.25 + rnd(-0.15, 0.15), p.y + D.y * i * 0.25, p.z + D.z * i * 0.25 + rnd(-0.15, 0.15), i < 1 ? 0xffb060 : 0xc8c2b8, (0.5 + i * 0.12) * s, 0.6 + i * 0.12, 2.2, 0.6);
    const gy = groundAt(p.x, p.z, p.y);
    for (let i = 0; i < 5; i++) FX.puff(p.x + rnd(-0.6, 0.6), gy + 0.15 + rnd(0, 0.25), p.z + rnd(-0.6, 0.6), 0x9a8e7c, 0.7 * s, 0.9, 2.4, 0.2);   // 바닥 흙먼지
  } else {
    FX.puff(p.x, p.y, p.z, 0xff6040, 0.5 * s, 0.1, 1.4, 0);
    for (let i = 0; i < 3; i++) FX.puff(p.x - D.x * 0.2 * i, p.y - D.y * 0.2 * i, p.z - D.z * 0.2 * i, 0xe8d4cc, 0.3 + i * 0.1, 0.8, 2.6, 0.4);
  }
}
// 날아가는 동안 (06_combat.js stepRockets 가 위치를 옮긴 뒤 부름)
function lobStep(r, dt, dx, dy, dz) {
  const p = r.mesh.position;
  r.trailT -= dt;
  if (r.id === 'mortar') {
    if (r.trailT <= 0) { r.trailT = 0.04; if (r.t < 1.6) FX.puff(p.x - dx * 0.3, p.y - dy * 0.3, p.z - dz * 0.3, 0xcfc9bf, 0.18, 0.7, 2.2, 0.1); }
    r.spin = (r.spin || 0) + dt * 6; r.mesh.rotateZ(r.spin);   // 날개로 천천히 돎 (placeRocket 의 lookAt 이 매 프레임 되돌리므로 누적 각도)
    // 떨어지기 2초 전 · 150m 안이면 휘파람 (한 번)
    if (!r.wh && r.vy < 0 && G.player && G.camera) {
      const gh = groundAt(r.x, r.z, r.y), tl = (r.y - gh) / Math.max(1, -r.vy);
      if (tl < 2.1 && Math.hypot(r.x - G.camera.position.x, r.z - G.camera.position.z) < 150) { r.wh = true; Audio.lob('whistle', p, false); }
    }
  } else {   // 신호탄: 밝은 붉은 불꽃 + 불티 + 분홍빛 연기 꼬리
    r.fl.scale.setScalar(0.5 + Math.random() * 0.35);
    if (r.trailT <= 0) {
      r.trailT = 0.02; FX.puff(p.x - dx * 0.25, p.y - dy * 0.25, p.z - dz * 0.25, 0xf0c8c0, 0.32, 1.6, 3.2, 0.3);
      if (G.camera && p.distanceTo(G.camera.position) < 200) { const P = GunSkin.fx.pool(G.scene); _lbP.set(p.x - dx * 0.15, p.y - dy * 0.15, p.z - dz * 0.15); GunSkin.fx.emit(P, _lbP, rnd(-0.8, 0.8), rnd(-1.5, 0.2), rnd(-0.8, 0.8), Math.random() < 0.6 ? 0xff4a30 : 0xffd0a0, rnd(0.05, 0.09), rnd(0.3, 0.6), { g: -3, drag: 1 }); }
    }
    r.flyT -= dt; if (r.flyT <= 0 && G.player) { r.flyT = 0.5; Audio.lob('hiss', p, false); }
  }
  const T = r.st && LOB_TRAIL[r.st]; if (T) T(r, p, dx, dy, dz, dt);
}
// 박격포탄 폭발 (피해는 쏜 사람 기기에서만)
function mortarBoom(r, x, y, z, hit) {
  const big = r.st && LOB_BIG[r.st];   // 핵미사일 스킨 등: 더 큰 폭발 모양(크기 k) — 피해는 같음
  FX.blast(x, y, z, r.st, big || 1.05); Audio.rocket('boom', { x, y, z }, false, r.st);
  G.noises.push({ x, y, z, t: G.time, r: 320, by: r.owner, kind: 'blast' });
  if (G.player && G.player.alive) { const R = big ? 160 : 75, dd = Math.hypot(G.player.pos.x - x, G.player.pos.z - z); if (dd < R) G.shake = Math.max(G.shake || 0, (1 - dd / R) * (big ? 2.4 : 1.4)); }
  if (r.remote) return;
  // v31.1 판처파우스트보다 강하게: 사람 직격 = 즉사 · 차 직격 = 판처파우스트와 같음(BRDM 은 45%) · 폭발 반경 12m(판처파우스트 10m) · 가운데 320(240) · 차량 2000(1400)
  const own = r.owner, R = ITEMS.mortar.blastR, direct = hit && hit.type === 'char' ? hit.char : null, dveh = hit && hit.type === 'veh' ? hit.veh : null;
  if (direct && !sealed(direct)) rocketLethal(direct, own);
  if (dveh) { if (!dveh.T.closed) for (const d of Veh.riders(dveh)) rocketLethal(d, own); Veh.damage(dveh, 1e6, own, 'mortar'); }
  // v33.3 반경 안이면 거의 다 죽는다: 반경의 85%(10.2m)까지는 처치(방탄복 무시 · 기절도 바로 처치) · 바깥 가장자리 1.8m 만 220 → 30 으로 줄어듦
  //  엄폐(폭발 지점과 사이가 막힘): 바로 옆(반경 35% 안)이면 그래도 처치 · 그 밖은 예전처럼 1/5
  for (const ch of CHARS) {
    if (!ch.alive || ch === direct || ch.mode !== 'ground' || sealed(ch)) continue;
    ch.chest(_v1); const dd = _v1.distanceTo(_v2.set(x, y + 0.2, z)); if (dd > R) continue;
    const k = dd / R, clear = losClear(x, y + 0.3, z, _v1.x, _v1.y, _v1.z, dveh);
    if (k <= (clear ? MORTAR_KILL_K : 0.35)) { mortarLethal(ch, own); continue; }
    applyDamage(ch, clear ? 30 + 190 * Math.pow((1 - k) / (1 - MORTAR_KILL_K), 1.1) : BLAST_DMG.mortar * Math.pow(1 - k, 0.9) * 0.2, 'blast', own, 'mortar');
  }
  Veh.blast(x, y, z, R, 2000, own, dveh); SkyTower.blast(x, y, z, R, 600, own);
}
// v33.3 박격포 폭발 처치 범위(반경 비율)와 처치: 기절시키는 피해 → 기절했으면 한 번 더 (다른 기기 캐릭터는 그 기기에 처치 요청)
const MORTAR_KILL_K = 0.85;
function mortarLethal(t, own) {
  if (!t.alive || sameTeam(own, t) || (G.dm && t.spawnProt > G.time)) return;
  applyDamage(t, 900, 'impact', own, 'mortar');
  if (G.net && !Net.mine(t)) { if (t.alive) Net.killReq(t, own, 'mortar'); return; }
  if (t.alive && t.knocked) applyDamage(t, 900, 'impact', own, 'mortar');
}
const LOB_BIG = {};   // 스킨 fx.kind → 폭발 모양 크기 (기본 0.85)
// 신호탄이 터짐: 꼭대기(top)에서 터졌고 위로 쏜 것이면 보급 요청 (쏜 사람 기기에서만)
function flareBurst(r, x, y, z, top) {
  const B = r.st && LOB_BURST[r.st];
  if (B) B(x, y, z, r); else flareLight(x, y, z, top);
  Audio.lob('pop', { x, y, z }, false);
  if (r.remote || !r.owner) return;
  const gh = groundAt(x, z, y);
  if (top && r.up && y - gh > 18) { if (typeof FlareDrop !== 'undefined') FlareDrop.call(x, z, r.owner); }
  else if (r.owner.isPlayer) HUD.toast('신호탄을 하늘 높이 쏘아야 보급이 옵니다', 'warn');
}
// 기본 신호탄: 붉은 별 섬광 → 낙하산에 매달린 붉은 불빛이 천천히 내려오며(약 14초) 연기 꼬리 · 주변을 붉게 비춤
function flareLight(x, y, z, top) {
  if (typeof SkinFx === 'undefined' || !SkinFx.kit || !G.scene) return;
  const K = SkinFx.kit, P = K.pool(), c = new THREE.Vector3(x, y, z);
  K.glow(c, 0xffd0c0, 9, 0.5); K.glow(c, 0xff3020, 14, 1.4);
  for (let i = 0; i < 40; i++) { _lbA.set(rnd(-1, 1), rnd(-0.6, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(4, 8)); K.E(P, c, _lbA.x, _lbA.y, _lbA.z, Math.random() < 0.7 ? 0xff3a28 : 0xffc890, rnd(0.12, 0.2), rnd(0.8, 1.4), { g: -4, drag: 1.6, so: 0.8 }); }
  if (!top) return;
  const s = new THREE.Sprite(K.sprMat(0xff3a26)), s2 = new THREE.Sprite(K.sprMat(0xfff0e0)); s.renderOrder = s2.renderOrder = 7;
  const p = c.clone(); let acc = 0, lit = false;
  // 공용 불빛(G.muzzleLight)을 빌려 붉게 비춤 — 빌리지 않은 프레임 · 끝에서 원래 색·거리로 (06_boom.js 와 같은 값)
  const back = () => { const L = G.muzzleLight; if (lit && L) { L.color.setHex(0xffb060); L.distance = 9; L.intensity = 0; } lit = false; };
  K.add(s, 14, (e, u, dt) => {
    p.y -= (dt || 0) * 2.2; p.x += Math.sin(e.t * 0.7) * 0.02; const f = 0.85 + Math.random() * 0.3, fade = u > 0.85 ? (1 - u) / 0.15 : 1;
    s.position.copy(p); s.scale.setScalar(5.5 * f); s.material.opacity = 0.9 * fade; s2.position.copy(p); s2.scale.setScalar(1.6 * f); s2.material.opacity = fade;
    acc += dt || 0; while (acc > 0.06) { acc -= 0.06; FX.puff(p.x + rnd(-0.1, 0.1), p.y + 0.3, p.z + rnd(-0.1, 0.1), 0xe8a8a0, 0.6, 3.2, 3.6, 0.25); }
    if (u < 1 && G.muzzleLight && G.camera && p.distanceTo(G.camera.position) < 120 && Math.random() < 0.5) { const L = G.muzzleLight; L.position.copy(p); L.color.setHex(0xff4030); L.distance = 60; L.intensity = 4 * f * fade; lit = true; }
    else back();
    if (u >= 1) { if (G.scene) G.scene.remove(s2); s2.material.dispose(); }
  });
  G.scene.add(s2);
}
// ---------- 박격포 조준 표시 (내 캐릭터가 박격포를 들었을 때) ----------
//  떨어질 자리: 땅 고리(바깥 = 흩어지는 범위 · 안 = 폭발 반경 9m) + 퍼져 나가는 고리 + 카메라를 보는 세로 빛기둥 + 위에 떠서 흔들리는 화살표
//   → 낮은 3인칭 카메라에서 30m 넘게 떨어진 땅이 납작하게 보여도 기둥·화살표로 자리가 보인다 (빛기둥·화살표는 거리에 비례해 커져 화면 크기가 거의 일정)
//  날아갈 길: 포구(meta.tipPos)에서 떨어질 자리까지 포물선 점선 — 점은 화면에서 거의 같은 간격(카메라 거리로 나눈 길이로 배치) · 가까운 점은 크게 · 포구 → 목표로 흘러감
//  지붕 아래(쏠 수 없음)면 모두 붉게 · 화면 가운데 아래 거리·비행 시간 글자
//  들고 있는 동안은 관을 들어 겨눈 자세(combatFacing — 04_motion.js ready). 달릴 때는 내려 듦
//  매 프레임 새 객체를 만들지 않음 · 그리는 것 6개(고리 3 · 기둥 · 화살표 · 점선)
const MortarMark = (() => {
  const N = 56, NS = 96, pos = new Float32Array(N * 3), alp = new Float32Array(N), siz = new Float32Array(N), cx = new Float32Array(NS + 1), cy = new Float32Array(NS + 1), cz = new Float32Array(NS + 1), cw = new Float32Array(NS + 1);
  const _o = {}, _m = new THREE.Vector3(), COL = { ok: [0xffd27a, 0xff7a3a, 0xffb04a, 0xfff0c8, 0xffe2a0], no: [0xff4a3a, 0xff3020, 0xff3a28, 0xffb0a0, 0xff7060] };
  let O = null, el = null, hudK = '', mode = '', sky = true, skyT = -9;
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return new THREE.CanvasTexture(c); };
  function build() {
    // 땅 고리: 굵은 바깥 테 + 안쪽 점선 테 + 십자 눈금 · 폭발 반경: 가장자리가 밝은 원판 · 기둥: 가운데가 밝고 위로 흐려지는 세로 띠 · 화살표: 아래를 가리키는 겹 꺾쇠
    const ringT = canvas(128, 128, (g) => {
      g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 58, 0, TAU); g.stroke();
      g.lineWidth = 3; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; g.beginPath(); g.arc(64, 64, 44, a, a + TAU / 32); g.stroke(); }
      g.lineWidth = 4; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; g.beginPath(); g.moveTo(64 + Math.cos(a) * 24, 64 + Math.sin(a) * 24); g.lineTo(64 + Math.cos(a) * 38, 64 + Math.sin(a) * 38); g.stroke(); }
      g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 5, 0, TAU); g.fill();
    });
    const pulseT = canvas(128, 128, (g) => { g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 59, 0, TAU); g.stroke(); g.lineWidth = 2; g.globalAlpha = 0.5; g.beginPath(); g.arc(64, 64, 52, 0, TAU); g.stroke(); });
    const diskT = canvas(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 63); r.addColorStop(0, 'rgba(255,255,255,0.10)'); r.addColorStop(0.75, 'rgba(255,255,255,0.28)'); r.addColorStop(0.93, 'rgba(255,255,255,0.75)'); r.addColorStop(0.97, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
    const beamT = canvas(64, 128, (g, w, h) => { const img = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = (x + 0.5) / w * 2 - 1, v = 1 - (y + 0.5) / h, a = Math.exp(-u * u * 9) * (0.35 + 0.65 * Math.exp(-u * u * 60)) * Math.pow(1 - v, 1.6) * Math.min(1, v * 14 + 0.35), k = (y * w + x) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = 255; img.data[k + 3] = Math.round(a * 255); } g.putImageData(img, 0, 0); });
    const chevT = canvas(128, 128, (g) => {
      const V = (y, s) => { g.beginPath(); g.moveTo(64 - 40 * s, y); g.lineTo(64, y + 34 * s); g.lineTo(64 + 40 * s, y); };
      g.lineJoin = 'round'; g.lineCap = 'round';
      g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 20; V(18, 1); g.stroke(); V(52, 0.8); g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = 12; V(18, 1); g.stroke(); g.lineWidth = 10; V(52, 0.8); g.stroke();
      g.fillStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.arc(64, 106, 12, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 106, 8, 0, TAU); g.fill();
    });
    const pl = new THREE.PlaneGeometry(1, 1), add = (map, blend, test) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: test, blending: blend, fog: false });
    const flat = (m) => { const o = new THREE.Mesh(pl, m); o.rotation.x = -Math.PI / 2; o.renderOrder = 9; o.frustumCulled = false; return o; };
    const ring = flat(add(ringT, THREE.AdditiveBlending, false)), blast = flat(add(diskT, THREE.AdditiveBlending, false)), pulse = flat(add(pulseT, THREE.AdditiveBlending, false));
    const bg = new THREE.PlaneGeometry(1, 1); bg.translate(0, 0.5, 0);
    const beam = new THREE.Mesh(bg, add(beamT, THREE.NormalBlending, true)); beam.renderOrder = 8; beam.frustumCulled = false;
    const chev = new THREE.Sprite(new THREE.SpriteMaterial({ map: chevT, transparent: true, depthWrite: false, depthTest: false, fog: false })); chev.renderOrder = 10; chev.center.set(0.5, 0.15);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aA', new THREE.BufferAttribute(alp, 1)); geo.setAttribute('aS', new THREE.BufferAttribute(siz, 1));
    const dm = new THREE.ShaderMaterial({ uniforms: { uCol: { value: new THREE.Color(0xffe2a0) }, uK: { value: 400 }, uMin: { value: 3 }, uMax: { value: 12 } }, transparent: true, depthWrite: false,
      vertexShader: 'attribute float aA; attribute float aS; varying float vA; uniform float uK, uMin, uMax; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uK * aS / max(0.2, -mv.z), uMin, uMax); vA = aA; }',
      fragmentShader: 'uniform vec3 uCol; varying float vA; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float a = smoothstep(1.0, 0.78, r); vec3 c = mix(vec3(0.08, 0.06, 0.04), mix(uCol, vec3(1.0), smoothstep(0.5, 0.0, r) * 0.55), smoothstep(0.78, 0.6, r)); gl_FragColor = vec4(c, a * vA); }' });
    const dots = new THREE.Points(geo, dm); dots.frustumCulled = false; dots.renderOrder = 9;
    O = { ring, blast, pulse, beam, chev, dots, list: [ring, blast, pulse, beam, chev, dots] };
    for (const o of O.list) o.visible = false;
  }
  function hide() { if (O && O.ring.visible) for (const o of O.list) o.visible = false; if (el && !el.hidden) el.hidden = true; }
  function tint(no) {
    const m = no ? 'no' : 'ok'; if (mode === m) return; mode = m; const C = COL[m];
    O.ring.material.color.setHex(C[0]); O.blast.material.color.setHex(C[1]); O.pulse.material.color.setHex(C[0]); O.beam.material.color.setHex(C[2]); O.chev.material.color.setHex(C[3]); O.dots.material.uniforms.uCol.value.setHex(C[4]);
  }
  // 1인칭 장전 손(VM.shellL, 09_player.js)의 12게이지 탄피를 박격포탄으로 바꿔 끼움 (꼬리부터 넣으니 꼬리가 포구 쪽) — 들 때/놓을 때만 손댐
  let vmB = null, vmOn = false;
  function vmShell(on) {
    const s = typeof VM !== 'undefined' && VM.shellL; if (!s || (vmOn === on && (!on || (vmB && vmB.parent === s)))) return; vmOn = on;
    if (on && !vmB) { vmB = new THREE.Group(); const b = Models.cluster('gh:mortar:p', Models.GUNS.mortar.proj); b.rotation.set(1.95, 0, -0.15); b.position.set(0.012, -0.075, -0.028); b.scale.setScalar(0.85); vmB.add(b); }
    if (vmB && vmB.parent !== s) s.add(vmB);
    for (const c of s.children) c.visible = c === vmB ? on : !on;
  }
  function update() {
    const p = G.player, wi = p && p.weapon, held = !!(p && G.scene && wi && wi.id === 'mortar' && p.alive && !p.knocked && !p.veh && p.mode === 'ground');
    // 들고 있으면 관을 들어 겨눈 자세 (달릴 때는 내림) — 바꿀 때만 손댐 (내 캐릭터는 다른 곳에서 combatFacing 을 쓰지 않음)
    if (p) { const cf = held && !p.sprint; if (!!p.mortarCF !== cf) { p.mortarCF = cf; p.combatFacing = cf; } }
    if (p && p.mdep && (!held || p.inWater)) Mortar.pack(p, true);   // v31.1 들고 있지 않으면 설치도 없음
    vmShell(held);
    if (!held) { hide(); return; }
    // v31.1 설치하기 전·해체 중: 땅 표시 없이 글자만 (설치 진행은 10_hud.js 진행 고리)
    const dep = !!(p.mdep && p.mdep.on);
    if (!dep) {
      if (O && O.ring.visible) for (const o of O.list) o.visible = false;
      if (!el) { el = document.createElement('div'); el.className = 'mortar-hud'; document.body.appendChild(el); }
      el.hidden = HUD.modalOpen();   /* v31.1 지도·가방을 연 동안은 숨김 */ const pk = Mortar.panel(), key = 'set|' + (p.mdep ? 'out' : '') + '|' + (pk.lock ? pk.d : '');
      if (key !== hudK) { hudK = key; el.innerHTML = p.mdep ? '<b class="set">해체 중</b>' : `<b class="set">박격포</b><span>${IS_TOUCH ? '사격 버튼' : '좌클릭'}으로 땅에 설치한 뒤 쏠 수 있습니다${pk.lock ? ` · 지도 조준 ${pk.d}m` : ''}</span>`; }
      return;
    }
    if (!O) build();
    if (O.ring.parent !== G.scene) for (const o of O.list) G.scene.add(o);
    const t = G.time || 0; if (!(Math.abs(t - skyT) < 0.2)) { skyT = t; sky = mortarSky(p); }   // 지붕 검사는 0.2초마다
    const A = Mortar.aim(p, _o), d = ITEMS.mortar, T = mortarT(A.d), spr = mortarSpread(A.d), cam = G.camera.position;
    tint(!sky);
    const dc = Math.max(4, Math.hypot(A.x - cam.x, A.y - cam.y, A.z - cam.z));
    // 땅 고리 · 폭발 반경 · 퍼져 나가는 고리 (1.4초마다)
    O.ring.position.set(A.x, A.y + 0.16, A.z); O.ring.scale.setScalar(spr * 2 + 1.2); O.ring.rotation.z = t * 0.4; O.ring.material.opacity = sky ? 0.95 : 0.8;
    O.blast.position.set(A.x, A.y + 0.12, A.z); O.blast.scale.setScalar(d.blastR * 2); O.blast.material.opacity = 0.75;
    const u = (t % 1.4) / 1.4, ue = 1 - (1 - u) * (1 - u); O.pulse.position.set(A.x, A.y + 0.14, A.z); O.pulse.scale.setScalar(d.blastR * 2 * (0.2 + 0.8 * ue)); O.pulse.material.opacity = 0.75 * (1 - u);
    // 세로 빛기둥 (카메라 쪽으로 돌림) · 떠 있는 화살표 — 거리에 비례
    const bw = 0.7 + dc * 0.014, bh = 5 + dc * 0.13; O.beam.position.set(A.x, A.y + 0.05, A.z); O.beam.rotation.set(0, Math.atan2(cam.x - A.x, cam.z - A.z), 0); O.beam.scale.set(bw, bh, 1); O.beam.material.opacity = 0.62 + 0.12 * Math.sin(t * 5);
    const cs = dc * 0.055; O.chev.position.set(A.x, A.y + 1.2 + dc * 0.06 + Math.sin(t * 3.2) * dc * 0.008, A.z); O.chev.scale.set(cs, cs, 1);
    // 포물선: 포구에서 (06 fireLob 과 같은 식) — 카메라 거리로 나눈 길이로 점을 나눠 화면에서 고르게
    const tl = wi && p.rig && p.rig.gunObj && p.rig.gunObj.userData.meta.tipPos, s = (tl && gunWorldPoint(p, tl[0], tl[1], tl[2], _m)) || p.eye(_m);
    const sx = s.x, sy = s.y, sz = s.z, gg = d.rg, vx = (A.x - sx) / T, vz = (A.z - sz) / T, vy = (A.y - sy + 0.5 * gg * T * T) / T;
    let px = sx, py = sy, pz = sz; cx[0] = sx; cy[0] = sy; cz[0] = sz; cw[0] = 0;
    for (let k = 1; k <= NS; k++) {
      const tt = T * k / NS, x = sx + vx * tt, y = sy + vy * tt - 0.5 * gg * tt * tt, z = sz + vz * tt;
      const L = Math.hypot(x - px, y - py, z - pz), D = Math.max(2.5, Math.hypot((x + px) * 0.5 - cam.x, (y + py) * 0.5 - cam.y, (z + pz) * 0.5 - cam.z));
      cx[k] = x; cy[k] = y; cz[k] = z; cw[k] = cw[k - 1] + L / D; px = x; py = y; pz = z;
    }
    const W = cw[NS], ph = (t * 0.9) % 1; let k = 1;
    for (let i = 0; i < N; i++) {
      const f = (i + ph) / N, w = f * W; while (k < NS && cw[k] < w) k++;
      const a = (w - cw[k - 1]) / Math.max(1e-6, cw[k] - cw[k - 1]);
      pos[i * 3] = cx[k - 1] + (cx[k] - cx[k - 1]) * a; pos[i * 3 + 1] = cy[k - 1] + (cy[k] - cy[k - 1]) * a; pos[i * 3 + 2] = cz[k - 1] + (cz[k] - cz[k - 1]) * a;
      alp[i] = Math.min(1, f / 0.06) * (0.8 + 0.2 * f) * (sky ? 1 : 0.7) * Math.min(1, (1 - f) / 0.02); siz[i] = 0.16 + 0.1 * f;
    }
    const ga = O.dots.geometry.attributes; ga.position.needsUpdate = ga.aA.needsUpdate = ga.aS.needsUpdate = true;
    const H = G.renderer ? G.renderer.domElement.height : 720, hs = H / 720, U = O.dots.material.uniforms; U.uK.value = H / (2 * Math.tan((G.camera.fov || 70) * DEG / 2)); U.uMin.value = 3.4 * hs; U.uMax.value = 8.5 * hs;
    for (const o of O.list) o.visible = true;
    // 글자 (바뀔 때만 다시 씀)
    if (!el) { el = document.createElement('div'); el.className = 'mortar-hud'; document.body.appendChild(el); }
    el.hidden = HUD.modalOpen();   /* v31.1 지도·가방을 연 동안은 숨김 */
    const rl = !!p.rl, ammo = p.weapon.mag + p.inv.count('a60'), q = Mortar.queued;
    const key = sky ? Math.round(A.d) + '|' + T.toFixed(1) + '|' + spr.toFixed(1) + '|' + (A.clamped ? (A.d <= d.rMin + 0.5 ? 1 : 2) : 0) + '|' + A.lock + '|' + rl + '|' + ammo + '|' + q : 'no';
    if (key !== hudK) {
      hudK = key;
      const st = !ammo ? '<em class="no">포탄 없음</em>' : rl ? '<em>장전 중' + (q ? ' · 끝나면 발사' : '') + '</em>' : '<em class="ok">발사 준비</em>';
      const help = IS_TOUCH ? '스틱 ↕ 거리 · ↔ 방향 · 미니맵을 눌러 지도 조준 · 해체 버튼' : 'W/S·휠 거리 · A/D 방향 · M 지도 조준 · Space 해체';
      el.innerHTML = sky ? `<b>${Math.round(A.d)}m</b><span>${A.lock ? '<i class="lk">지도 조준</i> · ' : ''}비행 ${T.toFixed(1)}초 · 오차 ±${spr.toFixed(1)}m${A.clamped ? ' · ' + (A.d <= d.rMin + 0.5 ? '최소' : '최대') + ' 사거리' : ''} · ${st}</span><small>${help}</small>` : `<b class="no">지붕 아래</b><span>하늘이 트인 곳에서 쏘세요</span>`;
    }
  }
  return { update, hide };
})();
