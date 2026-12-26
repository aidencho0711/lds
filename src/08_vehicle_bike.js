// ============================================================
// 08_vehicle_bike.js — 초대규모 2부 자전거 타기 연출 (08_vehicle.js Veh 가 부름: step · remote · sync)
//  · 크랭크: 픽시(고정 기어)는 뒷바퀴와 늘 같이 돎(뒤로 가면 거꾸로) · 다른 자전거는 밟을 때만 — 밟지 않고 굴러가면 페달이 멈추고 프리휠 '딸깍' 소리
//  · 픽시 스키딩: 브레이크가 없어 제동(S · Space · 모바일 브레이크) = 다리로 크랭크를 수평에서 버텨 뒷바퀴를 잠금
//    → 뒷바퀴가 멈춘 채 미끄러지며 검은 자국(08_skid.js) · 고무가 끌리는 소리 · 길이면 옅은 연기, 흙이면 먼지
//    v42.71 꼬리가 진짜로 흐름 (물리 08_vehicle_phys.js fxK): 핸들을 꺾은 쪽으로 최대 29° · 앞바퀴는 맞받아 꺾임 · 놓으면 접지가 돌아오며 그쪽으로 나아감(스키드 턴)
//    멈추는 거리는 다른 자전거와 같음 (스킨으로 더 잘 서거나 못 서지 않게)
//    소리: Audio.bikeSkid (01_audio.js) — 잠기는 순간 '끽' → 빠를 땐 높고 촘촘하게, 느려질수록 낮고 드르륵 → 다시 물릴 때 체인 '철컥'
//  · 정지: 왼발을 땅에 딛고 자전거를 살짝 기울임 · 빈 자전거는 킥스탠드에 기대 섬 · 출발 · 오르막은 서서 페달 (04_motion_bike.js 가 이 값으로 자세)
// ============================================================
const BikeRide = (() => {
  const isFix = (v) => { const s = v.skin && VSKINS[v.skin]; return !!(s && s.cls === 'fixie'); };
  const HZ = Math.PI / 2;
  const pedPitch = (an, sk) => 0.2 + 0.13 * Math.cos(an) + sk * 0.1;   // 발 · 페달 기울기 (앞이 내려가면 +) — 04_motion_bike.js 도 씀
  const level = (a) => HZ + Math.round((a - HZ) / Math.PI) * Math.PI;   // 가장 가까운 수평 크랭크
  function common(v, dt, sp, thr, brake) {
    const P = v.P, rig = P.rig || {}, wr = P.wr || 0.345, fix = isFix(v), drv = !!(v.driver && !v.dead);
    const g = fix ? rig.gear || 3.4 : Math.max(rig.gear || 2.6, Math.abs(sp) / wr / 10.5);   // v42.71 변속: 빨라지면 무거운 기어로 (발이 1분에 100번 넘게 돌지 않게) · 픽시는 기어 하나라 빠를수록 발도 빨라짐
    const was = v.bkSkid; v.bkSkid = fix && drv && brake && sp > 1.2 && v.onGround !== false;
    if (v.bkSkid && !was) { v.skT = 0; v.skS = Math.abs(v.steer) > 0.1 ? Math.sign(v.steer) : Math.sin(v.crank || 0) > 0 ? 1 : -1; }   // 꼬리가 처음 흐르는 쪽: 꺾은 쪽 · 곧으면 앞에 있는 발 쪽
    if (v.bkSkid) v.skT += dt;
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
    // 스키딩: 미끄럼 각(차 머리 ↔ 가는 쪽) · 소리 · 길 위 고무 연기 / 흙먼지
    const vx = v.vx || 0, vz = v.vz || 0, hs = Math.hypot(vx, vz), slip = (v.skidK || 0) > 0 && sp > 1 ? Math.atan2(vx * Math.cos(v.yaw) - vz * Math.sin(v.yaw), sp) : 0;
    v.bkSlip = slip;
    if (v.bkSkid) {
      Audio.bikeSkid && Audio.bikeSkid(v.id, v.pos, v.driver.isPlayer, hs, clamp(Math.abs(slip) / 0.5, 0, 1), !!v.road); v.skOn = true;
      v.skidDust = (v.skidDust || 0) - dt;
      if (v.skidDust <= 0 && (!v.road || hs > 4)) { const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), x = v.pos.x - fx * 0.55, z = v.pos.z - fz * 0.55; v.skidDust = v.road ? 0.08 : 0.07;
        if (v.road) FX.puff(x, v.pos.y + 0.2, z, 0xb9b7b2, 0.22 + hs * 0.012, 0.6, 1.3, 0.35); else FX.puff(x, v.pos.y + 0.12, z, 0xa8987a, 0.5, 0.6, 1.4, 0.35); }
    } else if (v.skOn) { v.skOn = false; Audio.bikeSkidEnd && Audio.bikeSkidEnd(v.id, v.pos, !!(v.driver && v.driver.isPlayer), hs); }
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
    const sf = surfaceAt(v.pos.x, v.pos.z); v.road = sf === 4 || sf === 5 || sf === 11;
    common(v, dt, sp, v._bdec < -0.3 || sp > 2 ? 1 : 0, (v._bdec > 2.2 || v.skidNet) && sp > 0.3);   // 픽시는 받은 '미끄러짐' 표시로 바로
    if (v.bkSkid) v.skidNet = true;
  }
  // 메시 (08_vehicle.js syncMesh 끝): 뒷바퀴(스키딩이면 멈춤) · 앞 뭉치는 헤드튜브 축 둘레로 · 크랭크 · 킥스탠드 · 정지 기울기 · 스키딩 흔들림
  const _ax = new THREE.Vector3();
  function sync(v, ang) {
    const P = v.P, rig = P.rig; if (!rig) return;
    // 포장도로는 땅보다 4cm 위에 그려짐(02_world_road.js) — 가는 타이어 밑이 도로에 잠겨 잘려 보이지 않게 그만큼 올려 그림 (보이기만)
    const sf = surfaceAt(v.pos.x, v.pos.z), up = (sf === 4 || sf === 5 || sf === 11) && v.pos.y < heightAt(v.pos.x, v.pos.z) + 0.12 ? RD.off - 0.005 : 0;
    v.rdUp = lerp(v.rdUp || 0, up, 0.25); P.root.position.y += v.rdUp;
    if (P.wheels[1]) P.wheels[1].rotation.x = v.rearRot || 0;
    if (v.skidK > 0 && v.bkSlip) ang = lerp(ang, clamp(ang * 0.35 - v.bkSlip, -0.8, 0.8), v.skidK);   // 스키딩: 앞바퀴는 가는 쪽을 봄 (맞받아 꺾기)
    _ax.set(rig.axis[0], rig.axis[1], rig.axis[2]); for (const s of P.steerPivots) s.quaternion.setFromAxisAngle(_ax, -ang);
    const kk = v.kickK || 0, fk = v.footK || 0, sk = v.skidK || 0, t = G.time || 0, cr = v.crank === undefined ? HZ * 3 : v.crank, M = P.mov;
    if (M) {
      if (M.crank) M.crank.rotation.x = cr; if (M.kick) M.kick.rotation.x = (1 - kk) * 1.45;
      // 페달: 크랭크 끝을 따라 · 탈 때는 발 각도, 빈 자전거는 수평
      for (const k of ['pedR', 'pedL']) { const g = M[k]; if (!g) continue; const an = k === 'pedR' ? cr : cr + Math.PI;
        g.position.set(g.userData.p0[0], rig.bb[1] - rig.crank * Math.cos(an), rig.bb[0] - rig.crank * Math.sin(an)); g.rotation.x = v.driver && !v.dead ? pedPitch(an, sk) : 0; }
    }
    const jt = sk * clamp(Math.abs(v.f || 0) / 8, 0, 1);   // 스키딩: 끌리는 뒷바퀴가 잘게 떨림 (꼬리 흐름은 물리가)
    P.body.rotation.set(jt * Math.sin(t * 67) * 0.005, jt * Math.sin(t * 41) * 0.006, -(fk * 0.13 + kk * 0.16) + jt * Math.sin(t * 9.1) * 0.012);
  }
  return { step, remote, sync, isFix, pedPitch };
})();
