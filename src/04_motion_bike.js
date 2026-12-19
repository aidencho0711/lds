// ============================================================
// 04_motion_bike.js — 초대규모 2부 자전거 탄 자세 (04_motion.js poseRider 가 pose 'bike' 면 여기로)
//  · 자전거 모양의 rig 점(05_models_vskin_bike.js)을 그대로: 안장 · 손잡이(드롭 바 후드 · 드롭 · 불혼 끝 · 플랫 바 그립) · 크랭크 축 · 조향 축
//  · 손: 핸들이 헤드튜브 축으로 돌면 같이 돎 · 발: 페달 위(크랭크 각 v.crank, 오른쪽 팔이 아래 = 0) — 발목을 조금씩 숙임(앵클링)
//  · 상체: 손잡이에 닿을 만큼 숙임을 찾아감(시티는 곧게 · 로드 · 픽시는 깊게) · 서서 페달(엉덩이를 들고 좌우로) · 픽시 스키딩(체중을 앞으로) · 정지(왼발을 땅에)
//  값(skidK · standK · footK · crank)은 08_vehicle_bike.js 가 만든다
// ============================================================
const _byQ = new THREE.Quaternion(), _byP = new THREE.Vector3(), _byS = new THREE.Vector3(), _byG = new THREE.Vector3(), _byK = new THREE.Vector3(), _byF = new THREE.Vector3(), _byH = new THREE.Quaternion(), _byFQ = new THREE.Quaternion();
const _byV = new THREE.Vector3(), _byW = new THREE.Vector3(), _byN = new THREE.Vector3();
function poseBike(c, v, dt) {
  const r = c.rig, a = c.anim, P = v.P, rig = P.rig, T = v.T, seat = T.seats[c.seat || 0] || T.seat;
  resetPose(r);
  // 뿌리: 자전거 몸체(정지 기울기 · 스키딩 흔들림 포함) 그대로 — c.pos = 몸체의 (좌석 x, 좌석 높이 − 0.9, 좌석 z)
  P.body.updateMatrixWorld(); P.body.matrixWorld.decompose(_byP, _byQ, _byS);
  r.root.position.copy(c.pos); r.root.quaternion.copy(_byQ);
  r.chute.visible = false; r.gunMount.visible = false;
  a.speed = 0; a.crouch = 0; a.prone = 0; a.fall = 0; a.chute = 0; a.land = 0; a.air = 0;
  if (!rig) { r.hips.position.y = 0.95; return; }
  const sk = v.skidK || 0, sd = v.standK || 0, fk = v.footK || 0, cr = v.crank === undefined ? Math.PI * 1.5 : v.crank, oy = seat[1] - 0.9, oz = seat[2];
  // 엉덩이: 안장 위 (서서 타면 들고 앞으로 · 크랭크 따라 좌우로 / 스키딩이면 앞으로)
  const S = rig.saddle, sway = Math.sin(cr);
  r.hips.position.set(sd * sway * 0.035, S[1] + 0.085 + sd * 0.12 + sk * 0.04 - oy, S[0] - 0.005 + sd * 0.14 + sk * 0.13 - oz);
  r.hips.rotation.set(sd * 0.25, 0, -sway * (0.025 + sd * 0.07));
  // 상체 숙임: 어깨 → 손목 거리가 팔 길이의 0.9 가 되게 (프레임마다 조금씩 맞춤)
  const pv = rig.pivot, g = rig.grip, sp0 = P.steerPivots[0], kind = rig.gripK;
  const wrist = (s, out) => {   // 손목 목표: 잡는 점에서 뒤 · 위로 (손이 바를 감쌈)
    const up = kind === 'drop' ? 0.035 : 0.04, back = kind === 'swept' ? 0.05 : 0.07;
    out.set(s * g[0] - pv[0], g[1] + up - pv[1], g[2] - back - pv[2]);
    if (sp0) { sp0.updateMatrixWorld(); out.applyMatrix4(sp0.matrixWorld); } else out.add(_byV.set(pv[0], pv[1] - oy, pv[2] - oz)).applyMatrix4(r.root.matrixWorld);
    return out;
  };
  let ln = c.bikeLn === undefined || c.bikeV !== v ? (rig.cls === 'city' ? 0.35 : 0.85) : c.bikeLn;
  const setLean = (x) => { r.spine.rotation.set(x * 0.62, 0, 0); r.chest.rotation.set(x * 0.38, 0, 0); };
  for (let it = 0; it < 2; it++) {
    setLean(ln + sk * 0.12); r.root.updateMatrixWorld(true);
    _byS.setFromMatrixPosition(r.armL.sh.matrixWorld); const d = _byS.distanceTo(wrist(1, _byG)), want = (Body.LEN.upper + Body.LEN.fore) * 0.88;
    ln = clamp(ln + clamp((d - want) * 2.2, -0.2, 0.2), 0.1, 1.45);
  }
  c.bikeLn = ln; c.bikeV = v;
  setLean(ln + sk * 0.12);
  const look = c.isPlayer ? clamp(angleDiff(v.yaw, c.yaw), -1.1, 1.1) : 0;
  r.neck.rotation.set(-ln * 0.55 - sk * 0.1, look * 0.5, 0); r.head.rotation.set(-ln * 0.3, look * 0.5, 0);
  a.flinch = Math.max(0, a.flinch - dt * 5); r.spine.rotation.z = a.flinch * 0.25 * a.flinchDir;
  r.root.updateMatrixWorld(true);
  // 팔: 손목 → 잡는 점 · 팔꿈치는 바깥 아래로 · 손가락은 감쌈
  for (const A of [r.armL, r.armR]) {
    const s = A.side;
    wrist(s, _byG); bodyPt(r, s * 0.55, 0.75, -0.05, _byK);
    if (kind === 'drop' && rig.cls !== 'fixie') handQuat(_byH, _byF.set(-s * 0.15, -0.35, 0.92).applyQuaternion(_byQ), _byN.set(-s * 0.75, -0.65, 0).applyQuaternion(_byQ), s);
    else handQuat(_byH, _byF.set(-s * 0.25, -0.5, 0.83).applyQuaternion(_byQ), _byN.set(-s * 0.15, -0.95, 0.25).applyQuaternion(_byQ), s);
    A.clav.updateMatrixWorld(true); armIK(A, _byG, _byK, _byH, 1); setFingers(A, FING.wheel);
  }
  // 다리: 페달 위 발 (공 자리 = 페달 윗면, 발목은 뒤 · 위) — 멈추면 왼발은 땅
  const BB = rig.bb, Lc = rig.crank;
  for (const L of [r.legL, r.legR]) {
    const s = L.side, ang = s < 0 ? cr : cr + Math.PI, fp = BikeRide.pedPitch(ang, sk);
    const bz = BB[0] - Lc * Math.sin(ang), by = BB[1] - Lc * Math.cos(ang) + 0.012;   // 페달 축 → 윗면
    const px = rig.pedX;
    _byW.set(s * px, by + 0.085 * Math.cos(fp) + 0.14 * Math.sin(fp) - oy, bz + 0.085 * Math.sin(fp) - 0.14 * Math.cos(fp) - oz).applyMatrix4(r.root.matrixWorld);
    _byFQ.copy(_byQ).multiply(_byH.setFromAxisAngle(AX_X, fp));
    if (s > 0 && fk > 0.01) {   // 왼발 땅 짚기
      _byV.set(0.3, 0, -0.05 - oz).add(_byS.set(0, -oy, 0)).applyMatrix4(r.root.matrixWorld); _byV.y = groundAt(_byV.x, _byV.z, _byV.y + 0.6) + 0.085;
      _byW.lerp(_byV, smoothstep01(fk)); _byFQ.slerp(_byQ, fk);
    }
    _byK.set(s * 0.12, 0.25, 1).applyQuaternion(_byQ);
    legIK(L, _byW, _byK, _byFQ, 1);
  }
}
