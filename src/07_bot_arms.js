// ============================================================
// 07_bot_arms.js — v37.9 봇이 특수 무기를 쓴다: 박격포 · 플레어건 · 판처파우스트 (예전엔 봇이 줍지도 쏘지도 않았다)
//  · 줍기(desire): 쓸 총이 따로 있을 때 빈 칸에만 — 쓰던 총을 버리지 않는다 (플레어건은 권총 자리와 바꿈 · 박격포탄은 8발까지)
//    탄이 남은 특수 무기는 새 총을 주울 때도 버리지 않는다(keepScore) · 데스매치·차량 난투(G.dm)·스타트 섬에서는 줍지도 쓰지도 않음
//  · 평소에는 총을 든다: 특수 무기는 쓸 때만 꺼냈다가 다 쓰면 다시 총으로 (usableWeapons 에서 빠짐 → 맨손 판단에도 셈하지 않음)
//  · 박격포(MORTAR 상태): 알고 있는(보이거나 10초 안에 본 · 팀원이 알려 준) 45~420m 적 — 숨었거나 멈춰 있을수록 — 에게
//    그 자리에 설치(c.mdep.bot → 04_motion.js 무릎 자세 · 땅에 놓인 박격포)하고 2~4발. 겨눌 땅 = 마지막으로 안 위치 + 움직임 앞지르기(난이도)
//    + 오차(난이도 · 거리 비례 · 쏠수록 줄어드는 '탄착 수정') → 06_combat.js fireWeapon(c.botLob = 겨눌 땅 → 06_combat_lob.js lobAt)
//    — 플레이어와 같은 포물선·흩어짐·폭발. 팀원이 떨어질 자리 16m 안이면 쏘지 않음 · 35m 안에 적이 보이거나 맞으면 접고 총으로 · 끝나면 18~32초 쉼
//  · 플레어건(FLARE 상태): 조용할 때(10초 동안 안 맞음 · 150m 안에 보이는 적 없음 · 체력 50↑) 안전구역 안 · 머리 위가 트인 곳에서 하늘로(69°)
//    → BRDM 보급(08_flaredrop.js)이 내려앉으면 가서 운전(TOVEH) · 근처 팀원은 그 자리로 와서 동승(boardTarget)
//    자기장 가운데까지 멀어 차가 쓸모 있을 때 쏘고, 2분 넘게 들고만 있었으면 그냥 쏜다 · 팀에서 한 번에 하나
//  · 판처파우스트(전투 중): 보이는 적이 22~150m — 차에 탄 적이면 언제나, 걸어 다니는 적은 난이도 확률로(6초에 한 번 굴림) — 꺼내 겨눠(앞지르기 · 낙차 보정) 한 발
//    → 빈 발사관은 06_combat.js discardSpent 가 버림 · 적 곁 12m 안에 팀원이 있으면 쏘지 않음
//  · 테스트: G.botArms = { mortar, flare, pzf (쏜 수), pick (주운 수) }
// ============================================================
STATE_KO.MORTAR = '박격포 포격'; STATE_KO.FLARE = '신호탄 발사';
// 봇이 따로 다루는 무기 (박격포 · 플레어건 · 판처파우스트)
function botArm(id) { const d = ITEMS[id]; return !!d && !!(d.lob || d.flare || d.rocket); }
// 난이도별: err 100m 당 오차 반지름(m) · lead 움직임 앞지르기 · p 걸어 다니는 적에게 판처파우스트를 쓸 확률
const BOT_LOB = { easy: { err: 9, lead: 0, p: 0.25 }, normal: { err: 6, lead: 0.5, p: 0.4 }, hard: { err: 4, lead: 0.8, p: 0.55 }, extreme: { err: 2.5, lead: 1, p: 0.65 } };
const FLARE_PITCH = 1.2;   // 신호탄을 쏘는 각도(라디안 · 약 69°) — 35° 넘게 위로 쏴야 보급이 옴 (06_combat.js spawnRocket)
const _amA = new THREE.Vector3(), _amB = new THREE.Vector3(), _amD = new THREE.Vector3(), _armSeen = new WeakSet();
const armStat = (k) => { const s = G.botArms || (G.botArms = { mortar: 0, flare: 0, pzf: 0, pick: 0 }); s[k]++; };
Object.assign(Brain.prototype, {
  armsOff() { return !!G.dm || !!G.island; },
  // 조건 f(d, w) 에 맞는 무기 칸 (없으면 -1)
  armSlot(f) { const w = this.c.inv.weapons; for (let i = 0; i < 3; i++) if (w[i] && f(ITEMS[w[i].id], w[i])) return i; return -1; },
  mortarSlot() { const inv = this.c.inv; return this.armSlot((d, w) => d.lob && (w.mag > 0 || inv.count(d.ammo) > 0)); },
  armsBusy() { return this.state === 'MORTAR' || this.state === 'FLARE' || (!!this.pzf && G.time - this.pzf.t < 6); },
  // 총을 바꿀 때 남길 점수: 탄이 남은 특수 무기는 버리지 않음(999) · 다 쓴 것은 0
  keepScore(w) {
    if (!w) return 0; const d = ITEMS[w.id]; if (!botArm(w.id)) return weaponScore(w);
    return (d.lob ? w.mag + this.c.inv.count(d.ammo) > 0 : w.mag > 0) ? 999 : 0;
  },
  armsDesire(it) {
    const inv = this.c.inv, d = ITEMS[it.id];
    if (this.armsOff() || inv.weapons.some((w) => w && w.id === it.id)) return 0;   // 같은 것은 하나만
    const armed = this.usableWeapons().length > 0;
    if (d.flare) { const s = inv.weapons[2]; return !s ? (armed ? 20 : 8) : armed && !botArm(s.id) ? 12 : 0; }   // 권총 자리 (권총과 바꿈)
    if (inv.weapons[0] && inv.weapons[1]) return 0;   // 빈 주무기 칸에만
    if (d.lob) return armed ? 24 : 0;                  // 박격포: 쓸 총이 따로 있을 때만
    return armed ? 28 : 14;                            // 판처파우스트
  },
  armsEquip(i) { const c = this.c; if (c.inv.cur === i) return; c.inv.cur = i; c.equipT = 0.55; c.reloadT = 0; c.cycle = null; c.setVisibleGear(); },
  armsStow() { const c = this.c; c.inv.cur = -1; c.equipT = 0.35; c.reloadT = 0; c.cycle = null; c.setVisibleGear(); },
  // 특수 무기를 내려놓고 총으로 (쓸 총이 없으면 맨손·근접 무기)
  armsPut(dist) { const c = this.c; if (!c.weapon || !botArm(c.weapon.id)) return; if (this.usableWeapons().length) this.chooseWeapon(dist); else this.armsStow(); },
  armsEnd() {
    const c = this.c;
    if (c.mdep && c.mdep.bot) c.mdep = null;
    if (this.state === 'MORTAR') { this.lobCd = G.time + (this.lobN >= this.lobMax ? rnd(18, 32) : rnd(8, 14)); this.setState('EXPLORE'); }
    else if (this.state === 'FLARE') this.setState('EXPLORE');
    this.pzf = null; this.lobO = null; this.armsPut();
  },
  // 이 자리 r 안에 팀원(사람 포함)이 있나
  lobMateNear(x, z, r = 16) { const c = this.c; for (const m of teamMembers(c)) if (m !== c && m.alive && Math.hypot(m.pos.x - x, m.pos.z - z) < r) return true; return false; },
  // 적 o 의 아는 자리 [x, z] — 보이면 지금 자리, 10초 안에 봤으면 마지막 자리, 팀원이 8초 안에 알려 줬으면 그 자리
  lobKnown(o, r) {
    if (r.visible) return [o.pos.x, o.pos.z];
    if (G.time - r.last < 10) return [r.x, r.z];
    const iv = this.intel; if (iv && iv.o === o && G.time - iv.t < 8) return [iv.x, iv.z];
    return null;
  },
  // ---------- 판단 (think — 07_bot.js 가 자기장 판단 다음에 부름) · true = 이번 판단은 여기서 끝 ----------
  //  k: { tgt, tr, threatD, lootPhase, inZoneNow, pskip, cautious }
  armsThink(k) {
    const c = this.c;
    for (const w of c.inv.weapons) if (w && botArm(w.id) && !_armSeen.has(w)) { _armSeen.add(w); armStat('pick'); }
    if (c.mdep && c.mdep.bot && this.state !== 'MORTAR') c.mdep = null;
    if (this.armsOff() || c.veh || c.mode !== 'ground') { if (this.armsBusy()) this.armsEnd(); return false; }
    if (this.state === 'MORTAR') return this.mortarKeep(k);
    if (this.state === 'FLARE') return this.flareKeep(k);
    if (this.state === 'SKY') return false;   // v37.9 칼덴 타워에 가는 중이면 그 일을 먼저 (08_skytower.js)
    if ((this.flareCall || this.flareMate) && this.flareFollow(k)) return true;
    return this.mortarStart(k) || this.flareStart(k);
  },
  // ---------- 박격포 ----------
  lobTarget() {
    const c = this.c, M = ITEMS.mortar; let best = null, bs = -1e9;
    for (const [o, r] of this.aware) {
      if (!o.alive || o.knocked || o.mode !== 'ground' || o.team === c.team || Pace.ign(c, o, r)) continue;
      const P = this.lobKnown(o, r); if (!P) continue;
      const dist = Math.hypot(P[0] - c.pos.x, P[1] - c.pos.z); if (dist < 45 || dist > Math.min(M.rMax, 420)) continue;
      const v = o.veh, sp = v ? Math.hypot(v.vx, v.vz) : Math.hypot(o.vel.x, o.vel.z);
      if (v ? sp > 5 : r.visible && sp > 3.2 && dist < 160) continue;   // 달리는 차 · 가까이 보이며 뛰는 적은 총으로
      if (this.lobMateNear(P[0], P[1])) continue;
      let s = (r.visible ? (sp < 1 ? 1.2 : 0.6) : 1.5) - dist / 600 - (r.visible ? 0 : (G.time - r.last) * 0.05);
      if (o === this.target) s += 0.2;
      if (s > bs) { bs = s; best = o; }
    }
    return best;
  },
  mortarStart(k) {
    const c = this.c, i = this.mortarSlot();
    if (i < 0 || G.time < (this.lobCd || 0) || k.lootPhase || k.cautious || !k.inZoneNow || k.threatD < 40 || G.time - c.lastDamageT < 4) return false;
    if (c.heal || c.revive || c.recall || c.inWater || !c.onGround || c.nadeQ || Math.random() > 0.35) return false;
    const o = this.lobTarget(); if (!o) return false;
    if (!mortarSky(c)) { this.lobCd = G.time + 6; return false; }   // 지붕·다리 아래 — 잠시 뒤 다시
    const w = c.inv.weapons[i];
    this.lobO = o; this.lobN = 0; this.lobMax = Math.min(rndi(2, 4), w.mag + c.inv.count('a60')); this.lobT0 = G.time; this.lobFail = 0;
    this.armsEquip(i); this.goal = null; this.path = null; this.wantPath = null; this.target = o;
    this.setState('MORTAR'); return true;
  },
  mortarKeep(k) {
    const c = this.c, o = this.lobO, r = o && this.aware.get(o);
    const done = this.lobN >= this.lobMax || this.mortarSlot() < 0 || this.lobFail > 40;
    const lost = !o || !o.alive || o.knocked || !r || !this.lobKnown(o, r);
    const hot = k.threatD < 35 || G.time - c.lastDamageT < 1 || (!k.inZoneNow && Zone.state === 'shrink') || G.time - this.lobT0 > 30;
    if (done || lost || hot) { this.armsEnd(); return false; }
    this.target = o; return true;
  },
  mortarUpdate(dt) {
    const c = this.c, o = this.lobO, r = o && this.aware.get(o), P = r ? this.lobKnown(o, r) : null;
    c.combatFacing = true; if (!P) return 'stand';
    const dx = P[0] - c.pos.x, dz = P[1] - c.pos.z, dist = Math.hypot(dx, dz), az = Math.atan2(dx, dz);
    c.yaw += angleDiff(c.yaw, az) * clamp(dt * 5, 0, 1); c.pitch = lerp(c.pitch, 0.1, clamp(dt * 3, 0, 1));
    if (c.equipT > 0 || !c.weapon || !ITEMS[c.weapon.id].lob) return 'stand';   // 꺼내는 중
    let m = c.mdep;
    if (!m || !m.bot) { m = c.mdep = { on: true, t: 0, az, el: Mortar.el(dist), bot: true }; Audio.mech('equip', c.pos, 'mortar', false); }
    m.t = Math.min(1, m.t + dt / MORTAR_SET); m.az += angleDiff(m.az, az) * clamp(dt * 9, 0, 1); m.el += (Mortar.el(dist) - m.el) * clamp(dt * 5, 0, 1);
    if (m.t < 1 || c.rl || c.cycle || c.fireCd > 0) return 'stand';
    if (c.weapon.mag <= 0) { if (!startReload(c)) this.lobFail++; return 'stand'; }
    if (Math.abs(angleDiff(m.az, az)) > 0.05) return 'stand';
    // 겨눌 땅: 아는 자리 + 앞지르기 + 오차 (쏠 때마다 0.72 배로 — 앞 탄이 떨어진 걸 보고 고침)
    const B = BOT_LOB[this.d.key] || BOT_LOB.normal, T = mortarT(dist), v = o.veh, vis = r.visible;
    const lx = vis ? (v ? v.vx : o.vel.x) * T * B.lead : 0, lz = vis ? (v ? v.vz : o.vel.z) * T * B.lead : 0;
    const e = Math.max(1.5, B.err * dist / 100) * Math.pow(0.72, this.lobN) * (vis ? 1 : 1.4) / Pace.pk(c, o), ea = Math.random() * TAU, er = e * Math.sqrt(Math.random());
    const tx = P[0] + lx + Math.cos(ea) * er, tz = P[1] + lz + Math.sin(ea) * er;
    if (this.lobMateNear(tx, tz) || Math.hypot(tx - c.pos.x, tz - c.pos.z) < 40) { this.lobN = this.lobMax; return 'stand'; }   // 팀원 곁 · 너무 가까움 → 다음 판단에서 접음
    c.eye(_amA); _amB.set(Math.sin(m.az), 1, Math.cos(m.az)).normalize();
    c.botLob = { x: tx, z: tz }; const ok = fireWeapon(c, _amA, _amB); c.botLob = null;
    if (ok) { c.lastShotT = G.time; this.lobN++; armStat('mortar'); if (c.weapon && c.weapon.mag <= 0) startReload(c); }
    else this.lobFail++;
    return 'stand';
  },
  // ---------- 플레어건 ----------
  flareSlot() { return this.armSlot((d, w) => d.flare && w.mag > 0); },
  flareStart(k) {
    const c = this.c, i = this.flareSlot();
    if (i < 0) { this.flareHeld = 0; return false; }
    if (!this.flareHeld) this.flareHeld = G.time;
    if (typeof FlareDrop === 'undefined' || this.flareCall || G.time < (this.flareCd || 0) || G.time - this.landT < 20) return false;
    if ((k.tgt && k.tr && k.tr.visible && !k.pskip) || k.threatD < 150 || G.time - c.lastDamageT < 10 || c.hp < 50) return false;
    if (c.heal || c.revive || c.recall || c.inWater || !c.onGround || c.nadeQ || !Zone.inside(c.pos.x, c.pos.z, Zone.cur, 0)) return false;
    for (const m of teamMembers(c)) if (m !== c && m.brain && (m.brain.state === 'FLARE' || m.brain.flareCall)) return false;   // 팀에서 한 번에 하나
    const z = Zone.next || Zone.cur, far = !!z && Math.hypot(c.pos.x - z.x, c.pos.z - z.z) > z.r * 0.55 + 70;
    if ((!far && G.time - this.flareHeld < 120) || Math.random() > 0.5) return false;
    if (!mortarSky(c)) { this.flareCd = G.time + 5; return false; }   // 지붕 아래
    this.armsEquip(i); this.goal = null; this.path = null; this.wantPath = null; this.flareT0 = G.time;
    this.setState('FLARE'); return true;
  },
  flareKeep(k) {
    const c = this.c;
    if (this.flareSlot() < 0 || (k.tgt && k.tr && k.tr.visible && !k.pskip && k.tr.dist < 90) || G.time - c.lastDamageT < 2 || G.time - this.flareT0 > 8) {
      if (!this.flareCall) this.flareCd = G.time + 20;
      this.armsEnd(); return false;
    }
    return true;
  },
  flareUpdate(dt) {
    const c = this.c; c.combatFacing = true; c.aiming = true;
    c.pitch = lerp(c.pitch, FLARE_PITCH, clamp(dt * 4, 0, 1));
    const w = c.weapon; if (c.equipT > 0 || !w || !ITEMS[w.id].flare || c.fireCd > 0 || w.mag <= 0 || Math.abs(c.pitch - FLARE_PITCH) > 0.06) return 'stand';
    c.eye(_amA); _amB.set(Math.sin(c.yaw) * Math.cos(FLARE_PITCH), Math.sin(FLARE_PITCH), Math.cos(c.yaw) * Math.cos(FLARE_PITCH));
    c.botLob = { flare: true }; const ok = fireWeapon(c, _amA, _amB); c.botLob = null;
    if (!ok) return 'stand';
    c.lastShotT = G.time; armStat('flare');
    const F = this.flareCall = { x: c.pos.x, z: c.pos.z, t: G.time };
    for (const m of teamMembers(c)) if (m !== c && m.brain && standing(m) && !m.veh && Math.hypot(m.pos.x - c.pos.x, m.pos.z - c.pos.z) < 150) m.brain.flareMate = F;   // 근처 팀원도 보급 자리로
    if (G.player && sameTeam(G.player, c)) HUD.toast(`팀원 ${c.name} 이(가) 신호탄을 쐈습니다 — BRDM 보급`, 'info');
    return 'stand';
  },
  // 신호탄을 쏜 뒤: 내려오는 BRDM 자리로 가고(investigate 'crate'), 내려앉으면 쏜 봇은 운전하러(TOVEH) — 팀원은 곁으로 와서 동승(boardTarget)
  flareFollow(k) {
    const c = this.c, F = this.flareCall || this.flareMate;
    const drop = () => { this.flareCall = this.flareMate = null; return false; };
    if (G.time - F.t > 100 || typeof FlareDrop === 'undefined') return drop();
    let D = null, bd = 130; for (const d of FlareDrop.drops) { const dd = Math.hypot(d.x - F.x, d.z - F.z); if (dd < bd) { bd = dd; D = d; } }
    if (!D) return G.time - F.t > 12 ? drop() : false;   // 평지가 없어 수송기가 돌아감
    if ((k.tgt && k.tr && k.tr.visible && !k.pskip) || k.cautious) return false;   // 싸움·회복이 먼저
    if (D.landed) {
      const v = Veh.nearestFree(D.x, D.z, 14, (o) => o.T.key === 'brdm');
      if (!v) return G.time - D.landT > 6 ? drop() : false;   // 다른 사람이 먼저 탐
      if (this.flareCall && !this.playerMate()) { this.flareCall = null; this.vehTarget = v; this.setState('TOVEH'); return true; }
      if (G.time - D.landT > 25) return drop();
    }
    if (Math.hypot(D.x - c.pos.x, D.z - c.pos.z) > 10) this.investigate = { x: D.x + rnd(-4, 4), z: D.z + rnd(-4, 4), t: G.time + 6, kind: 'crate' };
    return false;
  },
  // ---------- 판처파우스트 (combat 맨 앞에서) · true = 이번 프레임은 여기서 끝 ----------
  armsCombat(dt, tgt, tr) {
    const c = this.c, w = c.weapon;
    if (this.pzf) return this.pzfAim(dt, tgt, tr);
    if (w && botArm(w.id) && !this.armsBusy()) { this.armsPut(tr.dist); return false; }   // 사람이 들던 것 · 다 쓴 것 → 총으로
    if (this.armsOff() || c.veh || !tr.visible || G.time - tr.first < tr.react || c.heal || (c.rl && !c.rl.canCancel) || G.time < (this.pzfT || 0)) return false;
    const i = this.armSlot((d, wi) => d.rocket && !d.flare && wi.mag > 0), dist = tr.dist || 50;
    if (i < 0 || dist < 22 || dist > 150) return false;
    this.pzfT = G.time + 6;
    if (Math.random() > (tgt.veh ? 1 : (BOT_LOB[this.d.key] || BOT_LOB.normal).p) || this.lobMateNear(tgt.pos.x, tgt.pos.z, 12)) return false;
    const e = this.d.aimErr * DEG * 0.6;
    this.pzf = { o: tgt, t: G.time, ey: rnd(-e, e), ep: rnd(-e, e) };
    if (c.rl) cancelReload(c);
    this.armsEquip(i); return true;
  },
  pzfAim(dt, tgt, tr) {
    const c = this.c, P = this.pzf, w = c.weapon, d = w && ITEMS[w.id];
    if (!d || !d.rocket || d.flare || w.mag <= 0 || P.o !== tgt || !tr.visible || G.time - P.t > 6 || (tr.dist || 50) < 16) { this.pzf = null; this.armsPut(tr.dist); return false; }
    const v = tgt.veh; if (v) _amB.set(v.pos.x, v.pos.y + 1.1, v.pos.z); else tgt.chest(_amB);
    c.eye(_amA); const B = BOT_LOB[this.d.key] || BOT_LOB.normal, T = _amA.distanceTo(_amB) / d.rv;
    _amB.x += (v ? v.vx : tgt.vel.x) * T * B.lead; _amB.z += (v ? v.vz : tgt.vel.z) * T * B.lead; _amB.y += 0.5 * d.rg * T * T;   // 앞지르기 · 낙차
    const yaw = Math.atan2(_amB.x - _amA.x, _amB.z - _amA.z) + P.ey, pitch = Math.atan2(_amB.y - _amA.y, Math.hypot(_amB.x - _amA.x, _amB.z - _amA.z)) + P.ep, turn = clamp(dt * 6, 0, 1);
    c.aiming = true; c.yaw += angleDiff(c.yaw, yaw) * turn; c.pitch = lerp(c.pitch, pitch, turn);
    if (c.equipT > 0 || c.fireCd > 0 || G.time - P.t < 0.8 || Math.abs(angleDiff(c.yaw, yaw)) > 0.04) return true;
    _amD.set(Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch), Math.cos(c.yaw) * Math.cos(c.pitch));
    if (fireWeapon(c, _amA, _amD)) { c.lastShotT = G.time; armStat('pzf'); this.pzf = null; }
    return true;
  },
  // 매 프레임 (update 의 MORTAR · FLARE) — 원하는 자세
  armsUpdate(dt) { return this.state === 'MORTAR' ? this.mortarUpdate(dt) : this.flareUpdate(dt); },
});
