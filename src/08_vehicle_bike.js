// ============================================================
// 08_vehicle_bike.js — 초대규모 2부 자전거 타기 연출 (08_vehicle.js Veh 가 부름: step · remote · sync)
//  · 크랭크: 픽시(고정 기어)는 뒷바퀴와 늘 같이 돎(뒤로 가면 거꾸로) · 다른 자전거는 밟을 때만 — 밟지 않고 굴러가면 페달이 멈추고 프리휠 '딸깍' 소리
//  · 픽시 스키딩: 브레이크가 없어 제동(S · Space · 모바일 브레이크) = 다리로 크랭크를 수평에서 버텨 뒷바퀴를 잠금
//    → 뒷바퀴가 멈춘 채 미끄러지며 검은 자국(08_skid.js) · 쉬익 소리 · 흙길이면 먼지 · 꼬리가 살짝 흔들림(보이기만)
//    멈추는 거리는 다른 자전거와 같음 (물리는 같고 연출만 다름 — 스킨은 겉모습만 바꾼다)
//  · 정지: 왼발을 땅에 딛고 자전거를 살짝 기울임 · 빈 자전거는 킥스탠드에 기대 섬 · 출발 · 오르막은 서서 페달 (04_motion_bike.js 가 이 값으로 자세)
// ============================================================
const BikeRide = (() => {
  const isFix = (v) => { const s = v.skin && VSKINS[v.skin]; return !!(s && s.cls === 'fixie'); };
  const HZ = Math.PI / 2;
  const pedPitch = (an, sk) => 0.2 + 0.13 * Math.cos(an) + sk * 0.1;   // 발 · 페달 기울기 (앞이 내려가면 +) — 04_motion_bike.js 도 씀
  const level = (a) => HZ + Math.round((a - HZ) / Math.PI) * Math.PI;   // 가장 가까운 수평 크랭크
  function common(v, dt, sp, thr, brake) {
    const P = v.P, rig = P.rig || {}, wr = P.wr || 0.345, fix = isFix(v), drv = !!(v.driver && !v.dead), g = rig.gear || 2.6;
    v.bkSkid = fix && drv && brake && sp > 1.2 && v.onGround !== false;
    v.skidK = clamp((v.skidK || 0) + (v.bkSkid ? dt * 9 : -dt * 5), 0, 1);
    v.rearRot = (v.rearRot || 0) + (v.bkSkid ? 0 : sp * dt / wr);
    let a = v.crank === undefined ? HZ * 3 : v.crank;
    if (fix && !v.bkSkid) a += sp * dt / wr / g;   // 고정 기어: 바퀴가 돌면 페달도
    else if (fix) a += clamp(level(a) - a, -dt * 9, dt * 9);   // 스키딩: 수평에서 버팀
    else if (drv && thr > 0.05) a += Math.max(Math.abs(sp), 1.4) * dt / wr / g * (sp < -0.3 ? -1 : 1);   // 밟는 중 (출발할 때도 천천히 돎)
    else if (!drv) a += clamp(level(a) - a, -dt * 2, dt * 2);   // 빈 자전거: 페달 수평
    v.crank = a;
    // 프리휠 (밟지 않고 굴러갈 때) — 바퀴가 돈 만큼 딸깍
    if (!fix && drv && !(thr > 0.05) && sp > 1.5) { v.tickA = (v.tickA || 0) + sp * dt / wr; if (v.tickA > 0.7) { v.tickA = 0; Audio.bike && Audio.bike('tick', v.pos, v.driver.isPlayer, clamp(sp / 10, 0.2, 1)); } }
    // 스키딩 소리 · 흙먼지
    if (v.bkSkid) {
      v.skidSnd = (v.skidSnd || 0) - dt; if (v.skidSnd <= 0) { v.skidSnd = 0.15; Audio.bike && Audio.bike('skid', v.pos, v.driver.isPlayer, clamp(sp / 9, 0.25, 1)); }
      if (!v.road) { v.skidDust = (v.skidDust || 0) - dt; if (v.skidDust <= 0) { v.skidDust = 0.07; const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw); FX.puff(v.pos.x - fx * 0.5, v.pos.y + 0.12, v.pos.z - fz * 0.5, 0xa8987a, 0.5, 0.6, 1.4, 0.35); } }
    } else v.skidSnd = 0;
    // 멈추면 왼발 딛기 · 출발 · 오르막은 서서 페달 · 빈 자전거는 킥스탠드
    const still = drv && Math.abs(sp) < 0.35 && !(thr > 0.05);
    v.footK = clamp((v.footK || 0) + (still ? dt * 4 : -dt * 6), 0, 1);
    const stand = drv && thr > 0.6 && !v.bkSkid && (sp < 4.5 || (v.pitch || 0) > 0.07);
    v.standK = clamp((v.standK || 0) + (stand ? dt * 3 : -dt * 2.5), 0, 1);
    v.kickK = clamp((v.kickK || 0) + (v.driver || v.dead ? -dt * 5 : Math.abs(sp) < 0.2 ? dt * 2 : 0), 0, 1);
  }
  // 이 기기가 움직이는 자전거: 물리 다음 · 바닥 자국 앞
  function step(v, dt) {
    const sp = v.f || 0, drv = v.driver && !v.dead, thr = drv ? v.ctrl.throttle : 0;
    common(v, dt, sp, thr, drv && (v.ctrl.hand || (thr < -0.05 && sp > 0.3)));
    if (v.bkSkid && v.ws && v.ws[1]) v.ws[1].sk = Math.max(v.ws[1].sk || 0, clamp(0.5 + sp / 14, 0, 0.95));   // 뒷바퀴 검은 자국
  }
  // 다른 기기가 움직이는 자전거: 받은 속도의 변화로 밟기 · 제동을 짐작
  function remote(v, dt) {
    const sp = v.vx * Math.sin(v.yaw) + v.vz * Math.cos(v.yaw), dec = v._bsp !== undefined && dt > 0 ? (v._bsp - sp) / dt : 0;
    v._bsp = sp; v._bdec = lerp(v._bdec || 0, dec, clamp(dt * 8, 0, 1)); v.f = sp;
    common(v, dt, sp, v._bdec < -0.3 || sp > 2 ? 1 : 0, v._bdec > 2.2 && sp > 0.3);
    if (v.bkSkid) v.skidNet = true;
  }
  // 메시 (08_vehicle.js syncMesh 끝): 뒷바퀴(스키딩이면 멈춤) · 앞 뭉치는 헤드튜브 축 둘레로 · 크랭크 · 킥스탠드 · 정지 기울기 · 스키딩 흔들림
  const _ax = new THREE.Vector3();
  function sync(v, ang) {
    const P = v.P, rig = P.rig; if (!rig) return;
    if (P.wheels[1]) P.wheels[1].rotation.x = v.rearRot || 0;
    _ax.set(rig.axis[0], rig.axis[1], rig.axis[2]); for (const s of P.steerPivots) s.quaternion.setFromAxisAngle(_ax, -ang);
    const kk = v.kickK || 0, fk = v.footK || 0, sk = v.skidK || 0, t = G.time || 0, cr = v.crank === undefined ? HZ * 3 : v.crank, M = P.mov;
    if (M) {
      if (M.crank) M.crank.rotation.x = cr; if (M.kick) M.kick.rotation.x = (1 - kk) * 1.45;
      // 페달: 크랭크 끝을 따라 · 탈 때는 발 각도, 빈 자전거는 수평
      for (const k of ['pedR', 'pedL']) { const g = M[k]; if (!g) continue; const an = k === 'pedR' ? cr : cr + Math.PI;
        g.position.set(g.userData.p0[0], rig.bb[1] - rig.crank * Math.cos(an), rig.bb[0] - rig.crank * Math.sin(an)); g.rotation.x = v.driver && !v.dead ? pedPitch(an, sk) : 0; }
    }
    P.body.rotation.set(0, sk * Math.sin(t * 11) * 0.035, -(fk * 0.13 + kk * 0.16) + sk * Math.sin(t * 7.3) * 0.03);
  }
  return { step, remote, sync, isFix, pedPitch };
})();
