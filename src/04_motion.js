// ============================================================
// 04_motion.js — 캐릭터 동작 (새 뼈대용)
//  · 두 뼈 IK(팔·다리): 손을 총 손잡이·총열 덮개·탄창·장전손잡이에 정확히 붙이고, 발은 땅에 디딘다
//  · 걷기·뛰기·옆걸음·뒷걸음(발 궤적 → 다리 IK), 앉기·엎드림·기기, 점프·착지·구르기
//  · 스카이다이빙(박스 자세·급강하·기울기), 낙하산(조종줄 당기기), 넘기(장애물에 손 짚기), 오르기(턱 잡고 끌어올리기)
//  · 줍기·회복 4종·투척(핀·젖힘·던짐)·부활(동료 가슴 누르기)·기절·사망·무기 꺼내기
//  · 총 자세: 조준(개머리판 어깨)·로우 레디·질주(가슴 앞 사선)·엎드려 쏴·권총(양손)
//  좌표 규칙(모든 뼈 공통): 기본 자세 = 선 자세, 팔은 아래로. 위팔 rotation.x 음수 = 앞으로, 팔꿈치 x 음수 = 굽힘
//   허벅지 x 음수 = 앞으로, 무릎 x 양수 = 굽힘, 발 x 양수 = 발끝 내림, 허리 x 양수 = 앞으로 숙임
// ============================================================
const UA = Body.LEN.upper, FA = Body.LEN.fore, TH = Body.LEN.thigh, SH = Body.LEN.shin;
const _S = new THREE.Vector3(), _E = new THREE.Vector3(), _U = new THREE.Vector3(), _V = new THREE.Vector3(), _X = new THREE.Vector3(), _Y = new THREE.Vector3(), _Z = new THREE.Vector3(), _F = new THREE.Vector3();
const _t1 = new THREE.Vector3(), _t2 = new THREE.Vector3(), _t3 = new THREE.Vector3(), _t4 = new THREE.Vector3(), _t5 = new THREE.Vector3(), _t6 = new THREE.Vector3();
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qc = new THREE.Quaternion(), _qd = new THREE.Quaternion(), _qp = new THREE.Quaternion(), _qh = new THREE.Quaternion(), _qg = new THREE.Quaternion(), _qL = new THREE.Quaternion(), _qR = new THREE.Quaternion();
const _mr = new THREE.Matrix4(), _mi = new THREE.Matrix4(), _eu = new THREE.Euler(), _eu2 = new THREE.Euler(0, 0, 0, 'YXZ');
const AX_X = new THREE.Vector3(1, 0, 0), AX_Y = new THREE.Vector3(0, 1, 0), AX_Z = new THREE.Vector3(0, 0, 1);
const qx = (q, a) => q.setFromAxisAngle(AX_X, a), qy = (q, a) => q.setFromAxisAngle(AX_Y, a), qz = (q, a) => q.setFromAxisAngle(AX_Z, a);
// 월드 회전(크기 성분 제거 — 1인칭 팔은 ×1.1로 키워서 setFromRotationMatrix를 쓰면 틀어진다)
const _dv = new THREE.Vector3(), _ds = new THREE.Vector3();
const worldQuat = (o, out) => { o.matrixWorld.decompose(_dv, out, _ds); return out; };

// ---------- 두 뼈 IK ----------
// 팔: T = 손목 목표(월드), P = 팔꿈치가 향할 점(월드), Qh = 손 방향(월드, 없으면 팔뚝과 일직선), w = 섞기(1 = IK)
//  부모(쇄골) 월드 행렬이 최신이어야 한다. 실제 닿은 손목 위치를 out에 돌려준다
function armIK(A, T, P, Qh, w, out, sc) {
  if (w <= 0.001) return null;
  const UA = Body.LEN.upper * (sc || 1), FA = Body.LEN.fore * (sc || 1);
  _S.setFromMatrixPosition(A.sh.matrixWorld);
  _U.subVectors(T, _S); const d0 = _U.length(); _U.divideScalar(d0 || 1);
  const d = clamp(d0, Math.abs(UA - FA) + 0.02, (UA + FA) * 0.995);
  _V.subVectors(P, _S); _V.addScaledVector(_U, -_V.dot(_U));
  if (_V.lengthSq() < 1e-8) { _V.set(0, -1, 0); _V.addScaledVector(_U, -_V.dot(_U)); }
  _V.normalize();
  const ca = clamp((UA * UA + d * d - FA * FA) / (2 * UA * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
  _E.copy(_S).addScaledVector(_U, UA * ca).addScaledVector(_V, UA * sa);
  const W = out || _t6; W.copy(_S).addScaledVector(_U, d);
  _Y.subVectors(_S, _E).normalize();
  _F.subVectors(W, _E).normalize();
  _Z.copy(_F).addScaledVector(_Y, -_F.dot(_Y));
  if (_Z.lengthSq() < 1e-6) _Z.copy(_V).negate().addScaledVector(_Y, _V.dot(_Y)); // 팔을 다 편 경우
  _Z.normalize(); _X.crossVectors(_Y, _Z).normalize(); _Z.crossVectors(_X, _Y);
  _mr.makeBasis(_X, _Y, _Z); _qa.setFromRotationMatrix(_mr);                    // 위팔 월드 회전
  worldQuat(A.clav, _qp).invert();
  _qb.copy(_qp).multiply(_qa);                                                    // 위팔 로컬
  const flex = Math.acos(clamp(-_F.dot(_Y), -1, 1));
  qx(_qc, -flex);                                                                 // 팔꿈치 로컬
  A.sh.quaternion.slerp(_qb, w);
  if (Qh) {
    _qd.copy(_qa).multiply(_qc).invert().multiply(Qh);                            // 손 로컬
    if (_qd.w < 0) _qd.set(-_qd.x, -_qd.y, -_qd.z, -_qd.w);                       // 같은 회전의 짧은 쪽(w ≥ 0) — 안 그러면 비틀림이 ±180° 넘게 잡혀 팔꿈치가 꼬인다
    // 손목 비틀림의 절반을 아래팔로 나눠 손목이 꼬이지 않게
    const tw = Math.atan2(_qd.y, _qd.w) * 2 * 0.5;
    _qh.setFromAxisAngle(AX_Y, tw); _qc.multiply(_qh); _qh.invert(); _qd.premultiply(_qh);
    A.hand.quaternion.slerp(_qd, w);
  } else A.hand.quaternion.slerp(_qh.identity(), w);
  A.el.quaternion.slerp(_qc, w);
  return W;
}
// 다리: T = 발목 목표(월드), fwd = 무릎이 향할 방향(월드), Qf = 발 방향(월드)
const _lgT = [0, 1].map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), f: new THREE.Vector3(), tb: 0 }));   // 두 발 목표 (닿기 맞춤 뒤 IK)
function legIK(L, T, fwd, Qf, w) {
  if (w <= 0.001) return;
  _S.setFromMatrixPosition(L.hip.matrixWorld);
  _U.subVectors(T, _S); const d0 = _U.length(); _U.divideScalar(d0 || 1);
  const d = clamp(d0, 0.12, (TH + SH) * 0.999);
  _V.copy(fwd).addScaledVector(_U, -fwd.dot(_U)); if (_V.lengthSq() < 1e-8) _V.set(0, 0, 1); _V.normalize();
  const ca = clamp((TH * TH + d * d - SH * SH) / (2 * TH * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
  _E.copy(_S).addScaledVector(_U, TH * ca).addScaledVector(_V, TH * sa);
  _t5.copy(_S).addScaledVector(_U, d);
  _Y.subVectors(_S, _E).normalize(); _F.subVectors(_t5, _E).normalize();
  _Z.copy(_F).addScaledVector(_Y, -_F.dot(_Y));
  if (_Z.lengthSq() < 1e-6) _Z.copy(_V); else _Z.normalize().negate();
  _Z.addScaledVector(_Y, -_Z.dot(_Y)).normalize(); _X.crossVectors(_Y, _Z).normalize();
  _mr.makeBasis(_X, _Y, _Z); _qa.setFromRotationMatrix(_mr);
  worldQuat(L.hip.parent, _qp).invert();
  _qb.copy(_qp).multiply(_qa); L.hip.quaternion.slerp(_qb, w);
  const flex = Math.acos(clamp(-_F.dot(_Y), -1, 1)); qx(_qc, flex); L.knee.quaternion.slerp(_qc, w);
  if (Qf) { _qd.copy(_qa).multiply(_qc).invert().multiply(Qf); L.foot.quaternion.slerp(_qd, w); }
}
// 손 방향 쿼터니언: 손가락 방향 fd, 손바닥이 향하는 방향 pn (월드), side +1 왼손 / -1 오른손
function handQuat(out, fd, pn, side) {
  _Y.copy(fd).negate().normalize();
  _X.copy(pn).multiplyScalar(side > 0 ? -1 : 1); _X.addScaledVector(_Y, -_X.dot(_Y)).normalize();
  _Z.crossVectors(_X, _Y);
  _mr.makeBasis(_X, _Y, _Z); return out.setFromRotationMatrix(_mr);
}
// ---------- 손가락 ----------
//  f1·f2 = 나머지 손가락 굽힘, i1·i2 = 검지, t = 엄지 감싸기
const FING = {
  relax: [0.35, 0.3, 0.25, 0.2, 0.15], grip: [1.35, 1.25, 0.55, 0.45, 0.9], trig: [1.35, 1.25, 0.95, 0.75, 0.9], fore: [1.05, 0.9, 1.0, 0.85, 0.5],
  mag: [1.0, 0.85, 0.9, 0.7, 0.75], pinch: [1.4, 1.35, 0.85, 0.75, 1.0], flat: [0.08, 0.05, 0.05, 0.05, 0.05], fist: [1.6, 1.55, 1.5, 1.4, 1.1],
  wheel: [1.25, 1.1, 1.15, 1.0, 0.8], hold: [0.95, 0.8, 0.85, 0.7, 0.85], open: [0.2, 0.1, 0.15, 0.1, 0.0], claw: [0.7, 0.6, 0.6, 0.5, 0.3],
};
const _fing = [0, 0, 0, 0, 0];
function setFingers(A, P, w = 1) {
  const s = A.side, R = Body.REST['thumb1' + (s > 0 ? 'L' : 'R')];
  A.fin1.rotation.set(0, 0, -s * P[0] * w); A.fin2.rotation.set(0, 0, -s * P[1] * w);
  A.idx1.rotation.set(0, 0, -s * P[2] * w); A.idx2.rotation.set(0, 0, -s * P[3] * w);
  A.thumb1.rotation.set(R[0] - 0.25 * P[4] * w, s * 0.15 * P[4] * w, R[2] - s * 0.45 * P[4] * w); A.thumb2.rotation.set(0, 0, -s * 0.7 * P[4] * w);
}
function mixFing(a, b, k) { for (let i = 0; i < 5; i++) _fing[i] = lerp(a[i], b[i], k); return _fing; }
// 꽉 쥔 주먹(주먹질): 손가락을 끝까지 말고 엄지는 검지·중지 앞으로 접어 넣는다
//  FING.fist는 엄지가 손바닥 아래로 벌어져서 가까이(1인칭) 보면 갈고리처럼 보임 — 엄지 첫 마디를 x축으로 +0.8 돌리면 접힌다 (좌우 공통)
function setFist(A, w = 1) {
  const s = A.side, R = Body.REST['thumb1' + (s > 0 ? 'L' : 'R')];
  A.fin1.rotation.set(0, 0, -s * 1.85 * w); A.fin2.rotation.set(0, 0, -s * 1.8 * w);
  A.idx1.rotation.set(0, 0, -s * 1.8 * w); A.idx2.rotation.set(0, 0, -s * 1.75 * w);
  A.thumb1.rotation.set(R[0] + 0.8 * w, R[1], R[2]); A.thumb2.rotation.set(0, 0, -s * 0.6 * w);
}
// 총 부품 위치(anchor)별 손 모양 / 손 방향(총 좌표계 기준 쿼터니언)
const ANCHOR_FING = { grip: 'trig', fore: 'fore', well: 'mag', pouch: 'mag', pouchR: 'mag', charge: 'pinch', chargeBack: 'pinch', port: 'pinch', bolt: 'pinch', boltUp: 'pinch', boltBack: 'pinch', cover: 'claw', coverUp: 'claw', tray: 'flat', lever: 'grip', breech: 'pinch', foreOpen: 'fore',
  vfore: 'grip', wellRock: 'mag', knock: 'mag', catch: 'flat', catchIn: 'flat', knob: 'pinch', knobBack: 'pinch', drum: 'claw', drumOut: 'claw', pan: 'claw', panOut: 'claw', stop: 'grip', gate: 'pinch', clip: 'pinch', clipPush: 'pinch',
  tap: 'flat', wopen: 'open' };   // v30.9 고급 스킨 장전 모션: 손바닥으로 탄창 치기 · 던진 탄창 받을 손(편 손) (05_models_gskinrl.js)
const GQ = {};   // 총 좌표계에서 손 방향
(() => {
  const mk = (name, fd, pn, side) => { const q = new THREE.Quaternion(); handQuat(q, new THREE.Vector3().fromArray(fd), new THREE.Vector3().fromArray(pn), side); GQ[name + (side > 0 ? 'L' : 'R')] = q; };
  // 오른손(-1): 손잡이 = 악수 자세(손가락 앞, 손바닥 왼쪽) + 손잡이 기울기
  mk('grip', [0, -0.28, 0.96], [1, 0, 0], -1); mk('lever', [0, 0.2, 0.98], [0.3, -0.9, 0], -1);
  mk('bolt', [0.2, -0.3, 0.93], [0.6, -0.75, 0], -1); mk('boltUp', [0.3, 0.1, 0.95], [0.7, -0.6, 0.2], -1); mk('boltBack', [0.3, 0.1, 0.95], [0.7, -0.6, 0.2], -1);
  mk('pouchR', [0, -1, 0.1], [1, 0, 0], -1); mk('port', [0.3, -0.2, 0.93], [0.3, 0.9, 0], -1);
  // 왼손(+1): 총열 덮개 = 아래에서 받침(손바닥 위, 손가락이 오른쪽으로 감쌈)
  mk('fore', [-0.75, 0.35, 0.55], [0.15, 1, 0], 1); mk('foreOpen', [-0.75, 0.35, 0.55], [0.15, 1, 0], 1);
  mk('well', [0.0, 0.1, 0.99], [-0.85, 0.3, 0], 1); mk('pouch', [0, -0.95, 0.3], [-1, 0, 0], 1);
  mk('charge', [0.2, 0.1, 0.97], [-0.9, -0.3, 0], 1); mk('chargeBack', [0.2, 0.1, 0.97], [-0.9, -0.3, 0], 1);
  mk('port', [-0.2, 0.0, 0.98], [0.1, 1, 0], 1); mk('cover', [-0.2, -0.3, 0.93], [0, -1, 0], 1); mk('coverUp', [-0.2, 0.4, 0.9], [0, -0.8, 0.6], 1);
  mk('tray', [-0.3, -0.2, 0.93], [0, -1, 0], 1); mk('breech', [-0.2, -0.3, 0.93], [0.2, -0.9, 0], 1);
  mk('grip', [0, -0.28, 0.96], [-1, 0, 0], 1); mk('fore', [-0.75, 0.35, 0.55], [0.15, 1, 0], -1);
  // v16 — 왼손: 앞 수직 손잡이 · 젖힌 탄창 · 탄창 쳐내기 · 노리쇠 멈치(손바닥) · 위 장전 손잡이(위에서) · 드럼 옆면 · 원판 가장자리(위에서)
  mk('vfore', [0, -0.28, 0.96], [-1, 0, 0], 1); mk('wellRock', [0.0, 0.1, 0.99], [-0.85, 0.3, 0], 1); mk('knock', [0.0, 0.25, 0.97], [-0.85, 0.3, 0], 1);
  mk('catch', [0.05, 0.4, 0.92], [-1, 0, 0], 1); mk('catchIn', [0.05, 0.4, 0.92], [-1, 0, 0], 1);
  mk('knob', [-0.45, -0.25, 0.86], [0, -1, 0], 1); mk('knobBack', [-0.45, -0.25, 0.86], [0, -1, 0], 1);
  mk('drum', [0, -0.6, 0.8], [-1, 0, 0], 1); mk('drumOut', [0, -0.6, 0.8], [-1, 0, 0], 1);
  mk('pan', [-0.55, -0.35, 0.76], [-0.3, -0.95, 0], 1); mk('panOut', [-0.55, -0.35, 0.76], [-0.3, -0.95, 0], 1);
  // 오른손: 슬라이드 멈치(엄지) · 장전구(손바닥이 총 오른쪽 옆면) · 클립(위에서 엄지로 누름)
  mk('stop', [0, -0.18, 0.98], [1, 0, 0], -1); mk('gate', [0.05, -0.15, 0.98], [1, 0, 0], -1);
  mk('clip', [0.35, -0.4, 0.85], [0.15, -0.95, 0.2], -1); mk('clipPush', [0.35, -0.4, 0.85], [0.15, -0.95, 0.2], -1);
  // v30.9 고급 스킨 장전 모션 — 왼손: 탄창 바닥 아래 손바닥을 위로(치기) · 탄창 옆 편 손(던진 탄창 받기) · 총을 놓은 손 / 오른손: 손잡이를 놓고 편 손(총 돌리기)
  mk('tap', [-0.15, 0.05, 0.99], [0.05, 1, 0], 1); mk('wopen', [0.0, 0.1, 0.99], [-0.85, 0.3, 0], 1);
})();
// 손바닥 가운데(손목 기준, 손 로컬) — 총 anchor는 손바닥 가운데 자리
const PALM = { L: new THREE.Vector3(-0.012, -0.06, 0.004), R: new THREE.Vector3(0.012, -0.06, 0.004) };
function gripQuat(out, info, side, gunQ) {
  const ka = GQ[info.a + (side > 0 ? 'L' : 'R')] || GQ[(side > 0 ? 'fore' : 'grip') + (side > 0 ? 'L' : 'R')];
  const kb = GQ[info.b + (side > 0 ? 'L' : 'R')] || ka;
  out.copy(ka).slerp(kb, info.k);
  if (info.kc > 0) { const kc = GQ[info.c + (side > 0 ? 'L' : 'R')]; if (kc) out.slerp(kc, info.kc); }   // v30.9 세 번째 자세 — 앞 두 자세 사이 어디쯤이든 그 자리에서 이어서 (튀지 않게)
  return out.premultiply(gunQ);
}
// 총 anchor(예전 떠 있는 손 모델 기준)를 관절 손에 맞게 보정: 왼손 받침은 총열 덮개 '아래'에 손바닥
const ANCHOR_ADJ = { fore: [-0.022, -0.04, 0], foreOpen: [-0.022, -0.04, 0] };
function anchorAdj(info, out) {
  const a = ANCHOR_ADJ[info.a], b = ANCHOR_ADJ[info.b], kk = info.kc > 0 ? 1 - info.kc : 1, ka = a ? (1 - info.k) * kk : 0, kb = b ? info.k * kk : 0;
  if (a) { out.x += a[0] * ka; out.y += a[1] * ka; out.z += a[2] * ka; }
  if (b) { out.x += b[0] * kb; out.y += b[1] * kb; out.z += b[2] * kb; }
  return out;
}
// v45.52 3인칭 왼손: fore·foreOpen·vfore 자리에만 F(foreAdj)를, 다른 부품으로 옮겨 가는 동안은 섞은 만큼
const FORE_N = { fore: 1, foreOpen: 1, vfore: 1 }, FORE_V = { vfore: 1 };
const ancW = (info, S) => ((S[info.a] ? 1 - info.k : 0) + (S[info.b] ? info.k : 0)) * (info.kc > 0 ? 1 - info.kc : 1);   // 손이 S 자리들에 있는 정도
function foreAdd(info, F, out) { const k = ancW(info, FORE_N); out.x += F[0] * k; out.y += F[1] * k; out.z += F[2] * k; return out; }
function gripFing(info) {
  const fa = FING[ANCHOR_FING[info.a] || 'grip'], fb = FING[ANCHOR_FING[info.b] || 'grip'], o = mixFing(fa, fb, info.k);
  if (info.kc > 0) { const fc = FING[ANCHOR_FING[info.c] || 'grip']; for (let i = 0; i < 5; i++) o[i] = lerp(o[i], fc[i], info.kc); }   // v30.9 세 번째 자세(c)로 kc 만큼 (고급 스킨 장전 모션: 탁 치기 · 총 놓기)
  return o;
}
// 총 개머리판 끝(총 좌표 z 최솟값) — 만든 총마다 한 번 계산
//  v45.52: 부품마다 총 좌표에서 바로 잰다 (예전: 비스듬히 든 총을 감싼 월드 상자를 총 좌표로 되돌려 쟀기 때문에 상자가 부풀어
//  개머리판이 7~10cm 더 긴 것으로 나옴 → 총이 어깨에서 그만큼 앞으로 떠 있었고 왼손이 앞손잡이에 닿지 못함)
const _bb = new THREE.Box3(), _bb1 = new THREE.Box3(), _bbM = new THREE.Matrix4();
function gunBox(o, M, all) {
  for (const k of o.children) {
    if (!all && !k.visible) continue;
    k.updateMatrix(); const W = new THREE.Matrix4().multiplyMatrices(M, k.matrix);
    if (k.isMesh && k.geometry.attributes.position) { if (!k.geometry.boundingBox) k.geometry.computeBoundingBox(); if (!k.geometry.boundingBox.isEmpty()) _bb.union(_bb1.copy(k.geometry.boundingBox).applyMatrix4(W)); }
    gunBox(k, W, all);
  }
}
function gunButt(gun) {
  const m = gun.userData.meta; if (m.buttZ !== undefined) return m.buttZ;
  _bb.makeEmpty(); gunBox(gun, _bbM.identity(), false); if (_bb.isEmpty()) gunBox(gun, _bbM, true);
  m.buttZ = isFinite(_bb.min.z) ? _bb.min.z : -0.3; m.muzZ = isFinite(_bb.max.z) ? _bb.max.z : 0.4; return m.buttZ;
}

// ---------- 걸음 ----------
// 한 주기 보폭(m)과 디딤 비율: 속도에 따라 걷기 → 뛰기
const strideLen = (sp, cr) => cr ? 0.8 + 0.3 * sp : clamp(0.95 + 0.42 * sp, 1.0, 3.7);
// 발 궤적: u(0..1 주기), 반환 [앞뒤 오프셋, 높이, 발 각도, 발가락 굽힘]
const _foot = [0, 0, 0, 0];
function footPath(u, S, df, lift, run) {
  const Ls = Math.min(S * df, run ? 0.85 : 0.62);
  if (u < df) {
    const t = u / df; _foot[0] = (0.5 - t) * Ls; _foot[1] = 0;
    _foot[2] = t < 0.15 ? lerp(-0.22, 0, t / 0.15) : t > 0.62 ? sstep(0.62, 1, t) * (run ? 0.55 : 0.45) : 0;
    _foot[3] = t > 0.62 ? -sstep(0.62, 1, t) * 0.55 : 0;
  } else {
    const t = (u - df) / (1 - df);
    _foot[0] = lerp(-Ls / 2, Ls / 2, run ? sstep(0.18, 1, t) : sstep(0, 1, t)) - (run ? 0.12 * Math.sin(Math.PI * Math.min(1, t * 1.6)) : 0);
    _foot[1] = lift * Math.pow(Math.sin(Math.PI * (run ? Math.min(1, t * 1.25) : t)), 0.85);
    _foot[2] = lerp(run ? 0.55 : 0.45, -0.25, sstep(0, 0.85, t)); _foot[3] = -0.3 * (1 - sstep(0, 0.4, t));
  }
  return _foot;
}

// ---------- 총 자세 ----------
// 가슴 뼈 로컬: 오른쪽 어깨 개머리판 자리 / 질주 때 가슴 앞
//  v45.52: 개머리판 길이를 바로 재면서 어깨 살 표면으로 옮김 (POCKET0 로우 레디 · POCKET 조준) — 예전 자리(-0.135, 0.165, 0.11)는 부풀려 잰 길이에 맞춘 값
const POCKET0 = new THREE.Vector3(-0.147, 0.225, 0.16), POCKET = new THREE.Vector3(-0.137, 0.27, 0.11), PORT = new THREE.Vector3(0.0, 0.02, 0.27);
const _gqD = new THREE.Quaternion(), _gpD = new THREE.Vector3(), _gq = new THREE.Quaternion(), _gq2 = new THREE.Quaternion(), _gp = new THREE.Vector3(), _gp2 = new THREE.Vector3(), _gb = new THREE.Vector3(), _cw = new THREE.Quaternion();
// ---------- v45.52 왼손 닿기 ----------
//  긴 총은 팔(0.55m)만으로 앞손잡이에 닿지 않음 → 모자란 만큼만 ① 왼 어깨를 목표 쪽으로 내밀고 ② 허리·가슴을 왼 어깨가 앞으로 나오게 비튼다
//   (실제 사격 자세의 옆으로 선 몸 — 엎드리면 같은 식으로 어깨선이 땅 위에서 비스듬해짐). 총은 겨눈 방향 그대로, 머리는 비튼 만큼 되돌려 그대로 앞을 본다
//  총과 어깨 자리는 모두 가슴에 붙어 있어 가슴의 '회전'만으로 거리가 정해짐 → 행렬을 다시 만들지 않고 벡터 몇 개로 푼 뒤 뼈는 한 번만 돌린다
const FORE_GAP = 0.009;             // 손바닥 기준점(PALM)에서 손바닥 살 표면까지
const REACH_K = 0.955, CLAV_MAX = 0.5, PSI_MIN = 0.28;   // 팔을 쭉 펴지 않는 길이 비율 · 어깨뼈를 더 돌릴 수 있는 각 · 어깨선과 총 사이에 남길 각
const _zqI = new THREE.Quaternion(), _zrc = new THREE.Quaternion(), _zrb = new THREE.Quaternion(), _zrn = new THREE.Vector3(), _zrk = new THREE.Vector3(), _zrv = new THREE.Vector3(), _zrf = new THREE.Vector3(), _zrt = new THREE.Vector3(), _zrs = new THREE.Vector3(), _zro = new THREE.Vector3(), _zrx = new THREE.Vector3(), _zry = new THREE.Vector3();
const foreUp = (m) => !!m.foreShape && Math.abs(m.foreShape.a[1]) > 0.7;   // 앞손잡이를 세로로 쥐는 총 (수직 손잡이 · AUG)
// 총의 실제 면을 재서 손바닥이 닿을 높이: up=false 밑면(-y 쪽) · true 왼쪽 면(+x 쪽). P = 모양표(foreShape)로 어림한 닿는 점 → 그 둘레 점들에서 면이 얼마나 더 나와 있는지의 평균(m)
//  (표의 상자는 부착 손잡이 · 덮개 아래 레일 · 스킨 조각을 모름 — 손이 1~3cm 묻혔음). 같은 총 · 손잡이 · 스킨이면 한 번만 잰다
const _foreD = new Map(), _zq3 = [0, 0, 0, 0, 0, 0, 0, 0, 0];
function foreSurf(gun, up, P) {
  const U = gun.userData, key = U.id + '|' + ((U.att && U.att.grip) || '') + '|' + (U.skin ? U.skin.id : ''); if (_foreD.has(key)) return _foreD.get(key);
  const T = _zq3, pu = [], pv = [], bh = [], h0 = up ? P[0] : -P[1];
  for (const a of [-0.02, -0.01, 0, 0.01, 0.02]) for (const b of [-0.01, 0, 0.01]) { pu.push(up ? P[1] + a : P[0] + b); pv.push(P[2] + (up ? b : a)); bh.push(-9); }
  const scan = (o, M) => { for (const k of o.children) {
    if (!k.visible) continue; k.updateMatrix(); const W = new THREE.Matrix4().multiplyMatrices(M, k.matrix); scan(k, W);
    if (!k.isMesh || !k.geometry.attributes.position || (k.material && k.material.transparent)) continue;
    const A = k.geometry.attributes.position, I = k.geometry.index, n = I ? I.count : A.count;
    for (let i = 0; i + 2 < n; i += 3) {
      for (let c = 0; c < 3; c++) { _zrx.fromBufferAttribute(A, I ? I.getX(i + c) : i + c).applyMatrix4(W); T[c * 3] = up ? _zrx.y : _zrx.x; T[c * 3 + 1] = _zrx.z; T[c * 3 + 2] = up ? _zrx.x : -_zrx.y; }
      const D = (T[4] - T[7]) * (T[0] - T[6]) + (T[6] - T[3]) * (T[1] - T[7]); if (Math.abs(D) < 1e-12) continue;
      for (let q = 0; q < pu.length; q++) {
        const du = pu[q] - T[6], dv = pv[q] - T[7], l1 = ((T[4] - T[7]) * du + (T[6] - T[3]) * dv) / D, l2 = ((T[7] - T[1]) * du + (T[0] - T[6]) * dv) / D; if (l1 < 0 || l2 < 0 || l1 + l2 > 1) continue;
        const h = l1 * T[2] + l2 * T[5] + (1 - l1 - l2) * T[8]; if (h > bh[q] && h < h0 + 0.12) bh[q] = h;
      }
    }
  } };
  scan(gun, new THREE.Matrix4()); let sum = 0, m = 0; for (const h of bh) if (h > h0 - 0.03) { sum += h - h0; m++; }
  const d = m > 4 ? sum / m : 0; _foreD.set(key, d); return d;
}
// 3인칭 왼손 자리 meta.fore3: 총열 덮개는 바로 밑면, 세로 손잡이는 왼쪽 면에 손바닥이 닿게 (meta.forePos 에서의 차이 — 1인칭은 예전 자리 그대로)
function foreAdj(gun) {
  const m = gun.userData.meta, s = m.foreShape, f = m.forePos; if (!s || m.pistol || m.tube) return m.fore3 = m.vfore ? [0, 0, 0] : ANCHOR_ADJ.fore;
  const cyl = s.k === 'cyl', up = foreUp(m), P = up ? [s.c[0] + (cyl ? s.r : s.s[0]), f[1], s.c[2] - 0.01] : [s.c[0], s.c[1] - (cyl ? s.r : s.s[1]), f[2] - clamp(f[2] - gunButt(gun) - 0.86, 0, 0.02)];   // 아주 긴 총(AMR)은 덮개의 2cm 뒤쪽을 받침
  const d = foreSurf(gun, up, P) + FORE_GAP; return m.fore3 = up ? [P[0] + d - f[0], 0, P[2] - f[2]] : [P[0] - f[0], P[1] - d - f[1], P[2] - f[2]];
}
// 월드 축 n 둘레로 뼈를 돌림 (부모 회전 pq 는 돌리기 전 값이어도 됨 — 같은 축이라 차례로 돌려도 축이 그대로)
function turnBone(b, n, ang) { worldQuat(b.parent, _qp).invert(); _qb.setFromAxisAngle(_zry.copy(n).applyQuaternion(_qp), ang); b.quaternion.premultiply(_qb); }
const ownWorld = (b) => { b.updateMatrix(); b.matrixWorld.multiplyMatrices(b.parent.matrixWorld, b.matrix); };
//  gq: 총 월드 회전(장전 기울임 앞) — 로우 레디에서는 비틀 몫 일부를 총이 나눠 짐 · pl: 총 기준점의 가슴 로컬 자리 · gb: 그 점의 총 좌표 · ew: 월드에서 더할 몫(권총) · rd: 조준 · w: 세기 · lim: 비틀 수 있는 가장 큰 각
function gunReach(r, meta, gq, pl, gb, ew, rd, w, lim, prone) {
  const Ar = r.armL; r.reachP = 0; if (w < 0.01) return;
  const F = meta.fore3, up = foreUp(meta) || meta.vfore, f = meta.forePos, R = (UA + FA) * REACH_K;
  // 손목 목표 - 기준점 (월드)
  _zrt.set(f[0] + F[0], f[1] + F[1], f[2] + F[2]).sub(_zrx.copy(PALM.L).applyQuaternion(GQ[up ? 'vforeL' : 'foreL'])).sub(gb).applyQuaternion(gq); if (ew) _zrt.add(ew);
  worldQuat(r.chest, _zrc);
  // 어깨 (가슴 로컬): 쇄골 기본 각은 handsOnGun 과 같게
  _zrb.setFromEuler(_eu.set(0, -0.22 * rd * w, 0.06 * w)); _zro.copy(Ar.sh.position).applyQuaternion(_zrb);
  _zrs.copy(Ar.clav.position).sub(pl);
  _zrv.copy(_zrs).add(_zro).applyQuaternion(_zrc); if (_zrv.distanceTo(_zrt) <= R) return;
  // 어깨뼈를 돌릴 축(가슴 로컬): 어깨가 목표 쪽으로 가게
  _zrk.copy(_zrt).sub(_zrv).applyQuaternion(_zqI.copy(_zrc).invert()); _zrk.crossVectors(_zro, _zrk); if (_zrk.lengthSq() < 1e-8) return; _zrk.normalize();
  // 몸통을 비틀 축(월드): 왼쪽(어깨선) → 총구 쪽
  _zrx.set(1, 0, 0).applyQuaternion(_zrc); _zrf.set(0, 0, 1).applyQuaternion(gq); _zrn.crossVectors(_zrx, _zrf); const sn = _zrn.length(); if (sn < 0.05) return; _zrn.divideScalar(sn);
  const tm = clamp(Math.atan2(sn, _zrx.dot(_zrf)) - PSI_MIN, 0, lim);
  const need = (t) => _zrv.copy(_zro).applyAxisAngle(_zrk, CLAV_MAX * Math.min(1, t * 2)).add(_zrs).applyQuaternion(_zrc).applyAxisAngle(_zrn, tm * t).distanceTo(_zrt);
  let lo = 0, hi = 1; if (need(1) < R) for (let i = 0; i < 9; i++) { const k = (lo + hi) / 2; if (need(k) > R) lo = k; else hi = k; }
  const th = tm * hi * w, gs = th * 0.45 * (1 - rd), bs = th - gs;
  r.reachP = CLAV_MAX * Math.min(1, hi * 2) * w; r.reachK.copy(_zrk);
  if (gs > 1e-4) gq.premultiply(_qb.setFromAxisAngle(_zrn, -gs));
  if (bs > 1e-4) {
    const hs = bs * 0.45 * prone, cs = (bs - hs) * 0.5;   // 엎드리면 골반·다리도 함께 비스듬히 (허리만 꺾이지 않게 · 땅에 붙게 수직축으로)
    if (hs > 1e-4) { turnBone(r.hips, _zrx.set(0, _zrn.y < 0 ? -1 : 1, 0), hs); ownWorld(r.hips); ownWorld(r.spine); ownWorld(r.chest); }
    turnBone(r.neck, _zrn, -bs * 0.45); turnBone(r.head, _zrn, -bs * 0.55); turnBone(r.chest, _zrn, cs); turnBone(r.spine, _zrn, cs);
    ownWorld(r.spine); ownWorld(r.chest);
  }
}
// c: 캐릭터, r: 리그, a: 애니메이션 상태, aimYaw/aimPitch: 겨눌 방향(월드), A: weaponAnim 결과 · rw: 왼손 닿기 세기(두 손이 총을 잡은 정도) · lim: 몸통을 비틀 수 있는 각
const _zrp = new THREE.Vector3(), _zrg = new THREE.Vector3(), _zre = new THREE.Vector3();
function placeGun(c, r, a, aimYaw, aimPitch, A, prone, rw = 1, lim = 1) {
  const gun = r.gunObj, meta = gun.userData.meta, pistol = !!meta.pistol;
  const by = c.bodyYaw; if (!meta.fore3) foreAdj(gun);
  // 자세 가중치: 조준·준비(rd) / 로우 레디 / 질주(sp) / 들고 이동(넘기)
  const rd = a.ready || 0, spr = (a.sprint || 0) * (1 - rd), carry = a.carry || 0, pr2 = clamp(prone * 2 - 1, 0, 1);   // pr2: 엎드림 (어깨 자리를 5cm 당김 — 엎드리면 가슴의 위쪽이 총구 쪽이라 총이 앞으로 밀림)
  // 방향
  let yaw = lerp(aimYaw + angleDiff(aimYaw, by + 0.36), aimYaw, rd), pitch = lerp(-0.46, aimPitch, rd), roll = lerp(0.1, 0, rd);
  if (pistol) { yaw = lerp(by + 0.1, aimYaw, rd); pitch = lerp(-0.95, aimPitch, rd); roll = 0; }
  if (spr > 0.001) { yaw = lerp(yaw, by + (pistol ? 0.2 : 0.95), spr); pitch = lerp(pitch, pistol ? -1.1 : 0.42, spr); roll = lerp(roll, pistol ? 0 : 0.65, spr); }
  if (prone) { const ls = Math.atan(c.lsl || 0); pitch = lerp(pitch, clamp(aimPitch, ls - 0.25, ls + 0.35), prone); roll = lerp(roll, 0, prone); }
  if (carry > 0.001) { yaw = lerp(yaw, by + 0.15, carry); pitch = lerp(pitch, -1.15, carry); roll = lerp(roll, 0.2, carry); }
  _eu2.set(-pitch, yaw, roll); _gq.setFromEuler(_eu2);
  // 왼손이 닿게 몸통·어깨를 맞춤 (장전 기울임은 빼고 — 장전하는 동안 몸이 손을 따라 흔들리지 않게)
  if (pistol) { _zrp.set(-0.04, lerp(0.2 - (1 - rd) * 0.28, 0.2, rd), lerp(0.24 + rd * 0.24, 0, rd)); _zre.set(Math.sin(aimYaw) * Math.cos(aimPitch), Math.sin(aimPitch), Math.cos(aimYaw) * Math.cos(aimPitch)).multiplyScalar(0.5 * rd); _zrg.fromArray(meta.gripPos); }
  else {
    _zrp.copy(POCKET0).lerp(POCKET, rd); _zrp.y -= 0.05 * pr2; _zrp.lerp(PORT, spr).lerp(_t2.set(-0.2, -0.32, 0.06), carry); _zre.set(0, 0, 0);
    _zrg.set(0, (meta.boreY || 0.03) - 0.02, gunButt(gun) + 0.01).lerp(_t2.set(0, -0.03, (gunButt(gun) + (meta.muzZ || 0.5)) * 0.5 - 0.05), spr).lerp(_t3.fromArray(meta.gripPos), carry);
  }
  gunReach(r, meta, _gq, _zrp, _zrg, _zre, rd, rw * (1 - (a.dep || 0)), lim + 0.4 * pr2, pr2);
  // 장전 중 기울임(총 좌표 축) — 손잡이를 중심으로
  if (A && (A.tiltX || A.tiltZ)) { _eu.set(A.tiltX, 0, A.tiltZ); _gq2.setFromEuler(_eu); _gq.multiply(_gq2); }
  // 기준점
  r.chest.matrixWorld.decompose(_gp2, _cw, _gb);
  if (pistol) {
    // 권총: 팔을 뻗은 자리(눈 높이 조금 아래)에 손잡이
    _gp.set(-0.04, 0.2 - (1 - rd) * 0.28, 0.24 + rd * 0.24).applyMatrix4(r.chest.matrixWorld);
    if (rd > 0.01) { _gp2.set(Math.sin(aimYaw) * Math.cos(aimPitch), Math.sin(aimPitch), Math.cos(aimYaw) * Math.cos(aimPitch)); _t1.set(-0.04, 0.2, 0.0).applyMatrix4(r.chest.matrixWorld); _gp.lerp(_t1.addScaledVector(_gp2, 0.5), rd); }
    _gb.fromArray(meta.gripPos);
  } else {
    _gp.copy(POCKET0).lerp(POCKET, rd); _gp.y -= 0.05 * pr2; if (spr > 0.001) _gp.lerp(PORT, spr);
    if (A && A.tiltZ > 0) _gp.lerp(_t1.set(-0.06, 0.08, 0.16), Math.min(1, A.tiltZ * 1.6));   // 장전: 몸 쪽으로 끌어옴 (v45.52 반대로 기울이는 볼트·레버 총은 어깨에 그대로 — 예전에는 음수로 섞여 밀려났음)
    _gp.applyMatrix4(r.chest.matrixWorld);
    _gb.set(0, (meta.boreY || 0.03) - 0.02, gunButt(gun) + 0.01);
    if (spr > 0.001) _gb.lerp(_t2.set(0, -0.03, (gunButt(gun) + (meta.muzZ || 0.5)) * 0.5 - 0.05), spr);
    if (carry > 0.001) { _gp.lerp(_t2.set(-0.2, -0.32, 0.06).applyMatrix4(r.chest.matrixWorld), carry); _gb.lerp(_t3.fromArray(meta.gripPos), carry); }
  }
  // 총 원점 = 기준점 - 회전 × 기준점의 총 좌표
  _t2.copy(_gb).applyQuaternion(_gq); _gp.sub(_t2);
  // v31.1 설치한 박격포: 받침판을 몸 앞 땅에 (06_combat_lob.js Mortar.pose) — 장전 기울임 없이
  if (a.dep > 0.001 && a.dAz !== undefined && Mortar.pose(c, a, gun, _gqD, _gpD)) { _gq.slerp(_gqD, a.dep); _gp.lerp(_gpD, a.dep); }
  // 월드 → 가슴 로컬
  _mi.copy(r.chest.matrixWorld).invert(); r.gunMount.position.copy(_gp).applyMatrix4(_mi);
  r.gunMount.quaternion.copy(_cw).invert().multiply(_gq);
  r.gunMount.updateMatrixWorld(true);
  return _gq;
}

// v31.1 땅에 설치한 박격포: 손잡이는 땅에 너무 가까워 무릎 꿇은 팔이 닿지 않음 → 오른손은 관 가운데 옆, 왼손은 관 위쪽(장전 중에는 포탄을 넣는 원래 손 길)
const _dh = new THREE.Vector3();
function depHands(c, A, meta, w) {
  const T = meta.tube; if (!T) return;
  const at = (s, up, x, o) => o.set(x, T[0] + Math.sin(T[2]) * s + Math.cos(T[2]) * up, T[1] + Math.cos(T[2]) * s - Math.sin(T[2]) * up);
  A.right.lerp(at(0.36, 0.0, -0.05, _dh), w);
  if (!c.rl) A.left.lerp(at(0.58, 0.012, 0.046, _dh), w);
}
// 두 손을 총의 anchor(weaponAnim 결과 A)로: 총 월드 회전 gq, 섞기 w
function handsOnGun(r, gun, A, gq, w, fine, rd, prone) {
  for (const [Ar, anc, info, P] of [[r.armR, A.right, A.ri, PALM.R], [r.armL, A.left, A.li, PALM.L]]) {
    const s = Ar.side, meta = gun.userData.meta;
    // v45.52 왼손: 앞손잡이 모양(meta.foreShape)의 표면에 손바닥을 — 세로 손잡이(AUG)는 세로로 쥠
    if (s > 0 && foreUp(meta)) { if (info.a === 'fore') info.a = 'vfore'; if (info.b === 'fore') info.b = 'vfore'; }
    gripQuat(_hq, info, s, gq);
    (s > 0 ? foreAdd(info, meta.fore3, _t1.copy(anc)) : _t1.copy(anc)).applyMatrix4(gun.matrixWorld);
    _t2.copy(P).applyQuaternion(_hq); _t1.sub(_t2);                       // 손바닥 가운데 → 손목
    // 어깨뼈 먼저 (예전: 어깨를 내밀기 전 자리로 닿는지 재서 닿는 총도 손을 뒤로 밀었음)
    Ar.clav.rotation.set(0, s > 0 ? -0.22 * rd * w : (meta.pistol ? 0.08 * rd : -0.05) * w, (s > 0 ? 0.06 : meta.pistol ? -0.06 : 0.12) * w);
    if (s > 0 && r.reachP > 1e-4) Ar.clav.quaternion.premultiply(_qb.setFromAxisAngle(r.reachK, r.reachP));   // v45.52 어깨를 내밂 (gunReach)
    Ar.clav.updateMatrixWorld(true);
    // v45.52 방아쇠가 개머리판에서 먼 총(AUG · Groza · DBS …): 오른손이 닿을 만큼만 오른 어깨를 앞으로
    if (s < 0 && !meta.pistol) for (let it = 0, k = -0.05; it < 4 && k < 0.5; it++) {
      const dd = _t1.distanceTo(_S.setFromMatrixPosition(Ar.sh.matrixWorld)) - (UA + FA) * 0.99; if (dd < 5e-4) break;
      k = Math.min(0.5, k + dd * 9); Ar.clav.rotation.y = k * w; Ar.clav.updateMatrixWorld(true);
    }
    // 그래도 닿지 않으면(거의 수직으로 겨눔 등) 왼손을 총열을 따라 뒤로
    if (s > 0 && info.a === 'fore' && info.b === 'fore') {
      _S.setFromMatrixPosition(Ar.sh.matrixWorld); const reach = (UA + FA) * 0.985;
      _t3.set(0, 0, -1).applyQuaternion(gq); for (let it = 0; it < 3; it++) { const dd = _t1.distanceTo(_S); if (dd <= reach) break; _t1.addScaledVector(_t3, dd - reach + 0.01); }
    }
    // 팔꿈치: 아래·바깥쪽 (오른팔은 조준할 때 들림)
    if (s > 0 || meta.pistol) chestPt(r, s * 0.45, s > 0 ? -0.35 : lerp(-0.3, -0.12, rd), s > 0 ? 0.05 : -0.05, _t3);
    else chestPt(r, -0.9, -0.1, -0.1, _t3);   // v45.52 어깨총: 오른 어깨를 조금 뒤로, 팔꿈치는 바깥으로 (개머리판이 위팔에, 위팔이 조끼에 묻히지 않게)
    if (prone > 0.5) bodyPt(r, s * 0.5, 1.1, -0.6, _t3);
    armIK(Ar, _t1, _t3, _hq, w);
    if (fine) {
      const P = gripFing(info), kv = s > 0 ? ancW(info, FORE_V) : 0; if (kv > 0) { P[2] = lerp(P[2], 1.3, kv); P[3] = lerp(P[3], 1.2, kv); }   // v45.52 세로 손잡이는 검지까지 감아쥠 (예전: 방아쇠 손처럼 펴 있었음)
      setFingers(Ar, P, w);
    }
  }
}
// 로비·창고: 편하게 선 자세 + 총은 로우 레디 (root 위치는 부른 쪽에서)
const _lobbyA = { ready: 0, sprint: 0, carry: 0 }, _lobbyC = { bodyYaw: 0, rl: null, cycle: null, weapon: null, slideKick: 0, fireCd: 0 };
function poseLobby(r, t, yaw, opts) {
  resetPose(r);
  r.root.rotation.set(0, yaw, 0);
  const br = Math.sin(t * 1.6), shift = Math.sin(t * 0.35);
  r.hips.position.set(0.012 * shift, 0.952 + br * 0.003, 0); r.hips.rotation.set(0.02, 0.06, -0.035 + shift * 0.01);
  r.spine.rotation.set(0.03 + br * 0.008, -0.1, 0.025); r.chest.rotation.set(0.012 * br, -0.08, 0);
  const lk = Math.sin(t * 0.4) * (opts && opts.still ? 0.05 : 0.3);
  r.neck.rotation.set(-0.04, lk * 0.5, 0); r.head.rotation.set(-0.03, lk * 0.5, 0);
  r.root.updateMatrixWorld(true);
  const gy = r.root.position.y; _fw.set(Math.sin(yaw), 0, Math.cos(yaw));
  for (const L of [r.legL, r.legR]) {
    const s = L.side; bodyPt(r, s * (s > 0 ? 0.15 : 0.1), 0, s > 0 ? 0.07 : -0.03, _t1); _t1.y = gy + 0.085;
    _eu2.set(0, yaw + s * 0.16, 0); _hq.setFromEuler(_eu2); legIK(L, _t1, _fw, _hq, 1);
  }
  r.root.updateMatrixWorld(true);
  for (const A of [r.armL, r.armR]) { A.sh.rotation.set(0.02, 0, A.side * 0.08); A.el.rotation.set(-0.2, 0, 0); setFingers(A, FING.relax); }
  if (r.gunObj) {
    const C = (opts && opts.rlc) || _lobbyC; C.bodyYaw = yaw;   // v30.9 창고·상점 장전 미리보기: 장전 중인 가짜 캐릭터 (05_models_gskinrl.js RlFx.pv)
    const A = weaponAnim(C, r.gunObj.userData.meta);
    if (C.rl) { GunSkin.rlMo(r.gunObj, A, C); applyParts(r.gunObj, A); }
    const gq = placeGun(C, r, _lobbyA, yaw, 0, A, 0);
    handsOnGun(r, r.gunObj, A, gq, 1, true, 0, 0);
  }
}

// ---------- 메인 ----------
const PICK_T = 0.5;
const HOLD_POSE = {   // [손바닥 쪽, 위아래, 앞뒤, rx, ry, rz, 크기] (손 로컬)
  bandage: [0.02, -0.01, 0.0, 0, 0, Math.PI / 2, 1.2], firstaid: [0.045, -0.01, 0.0, 0, 0, Math.PI / 2, 0.95], medkit: [0.055, -0.01, 0.0, 0, 0, Math.PI / 2, 0.85],
  drink: [0.035, -0.005, 0.0, Math.PI / 2, 0, 0, 1.15], frag: [0.035, -0.005, 0.0, 0, 0, 0, 1.15], smoke: [0.035, -0.005, 0.0, 0, 0, 0, 1.1],
  // v22: 투척물 4종 · 진통제 · 근접 무기(모델이 손 좌표계 그대로라 회전 없음)
  molotov: [0.035, -0.005, -0.075, Math.PI / 2, 0, 0, 1.0], zonegren: [0.035, -0.005, 0.0, 0, 0, 0, 1.1], flash: [0.035, -0.005, 0.0, 0, 0, 0, 1.1], impact: [0.035, -0.005, 0.0, 0, 0, 0, 1.15], fwork: [0.045, -0.02, 0.0, 0, Math.PI / 2, 0, 0.95],
  pills: [0.03, -0.005, -0.01, Math.PI / 2, 0, 0, 1.15],
  knife: [0, 0, 0, 0, 0, 0, 1], machete: [0, 0, 0, 0, 0, 0, 1], pan: [0, 0, 0, 0, 0, 0, 1], crowbar: [0, 0, 0, 0, 0, 0, 1],
};
// v22 허리에 찬 근접 무기 (엉덩이 뼈 로컬: x 왼쪽, y 위, z 앞) [x, y, z, rx, ry, rz] — 날이 아래·조금 뒤로
const SHEATH = { knife: [0.175, -0.06, -0.05, 1.85, 0, 0.12], machete: [0.18, -0.05, -0.07, 1.82, 0, 0.16], crowbar: [0.19, 0.04, -0.09, 1.72, 0, 0.12], pan: [-0.13, -0.02, -0.16, 1.68, 0, -0.18] };
//  skin: v23 근접 무기 스킨(05_models_mskin.js) — 허리에 찬 것도 그 사람의 스킨 모양
function setSheath(r, id, skin) {
  id = id || ''; const key = id + (skin ? '|' + skin : ''); if (r.meleeKey === key) return; r.meleeKey = key;
  while (r.meleeHip.children.length) r.meleeHip.remove(r.meleeHip.children[0]);
  if (!id) return;
  const o = MeleeSkin.model(id, skin), P = SHEATH[id] || SHEATH.knife;
  KAnim.sheath(o);   // v23 나비 나이프는 접은 채 허리에
  o.position.set(P[0], P[1], P[2]); o.rotation.set(P[3], P[4], P[5]); o.traverse((m) => { if (m.isMesh) m.castShadow = r.shadow; });
  r.meleeHip.add(o);
}
// ---------- v22 던지기 · 근접 무기 키프레임 ----------
//  한 줄 = [u, 손(x,y,z), 방향 A(x,y,z), 방향 B(x,y,z), 허리 비틀기, 숙이기, 골반 높이, 골반 앞뒤, 왼손(x,y,z), 오른팔꿈치가 향할 점(x,y,z)]
//   좌표는 가슴 뼈 로컬(x 왼쪽, y 위, z 앞) · 비틀기 + = 왼쪽으로 돎(오른손으로 칠 때) · 숙이기 + = 앞으로
//   던지기: A = 손가락 방향, B = 손바닥 방향 / 근접 무기: A = 날(손잡이→끝) 방향, B = 때리는 쪽(날·팬 바닥·갈고리)
//  u 사이는 Catmull-Rom 으로 이어 부드러운 호를 그린다 (휘두르는 구간은 짧아서 빠르게)
function kfSample(K, u, out) {
  let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++;
  const P0 = K[Math.max(0, i - 1)], P1 = K[i], P2 = K[i + 1], P3 = K[Math.min(K.length - 1, i + 2)];
  const t = clamp((u - P1[0]) / Math.max(1e-5, P2[0] - P1[0]), 0, 1), t2 = t * t, t3 = t2 * t;
  for (let k = 1; k < P1.length; k++) { const a = P0[k], b = P1[k], c = P2[k], d = P3[k]; out[k - 1] = 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3); }
  return out;
}
const kfAt = (u, row) => [u].concat(row.slice(1));
//                 u   손                    날·손가락            때리는 쪽·손바닥      비틀  숙임   골반y  골반z   왼손                  팔꿈치
const TH_HOLD = [0, -0.06, 0.02, 0.3, 0.2, 0.6, 0.8, 0.8, 0, -0.2, -0.1, 0, 0, 0, 0.04, 0.02, 0.3, -0.55, -0.2, -0.1];
const TH_WIND = [0, -0.3, 0.36, -0.2, 0.1, 0.8, -0.4, 0.1, 0.2, 0.95, -0.55, -0.12, -0.02, -0.05, 0.16, 0.26, 0.5, -0.62, 0.18, -0.12];
const TH_KF = [TH_WIND,
  [0.14, -0.24, 0.5, 0.06, 0.1, 0.9, 0.3, 0, 0.3, 0.95, -0.32, -0.02, -0.03, 0, 0.18, 0.18, 0.42, -0.55, 0.32, 0.05],
  [0.28, -0.1, 0.4, 0.48, 0, 0.3, 1, 0, -0.6, 0.8, 0.25, 0.15, -0.06, 0.06, 0.24, -0.05, 0.25, -0.48, 0.3, 0.25],
  [0.45, 0.12, 0.05, 0.5, 0.1, -0.6, 0.8, 0.3, -0.7, -0.6, 0.5, 0.32, -0.07, 0.08, 0.27, -0.18, 0.08, -0.38, -0.1, 0.22],
  [0.7, 0.2, -0.22, 0.3, 0.2, -0.9, 0.3, 0.4, -0.3, -0.8, 0.4, 0.25, -0.05, 0.06, 0.22, -0.28, 0.06, -0.35, -0.3, 0.1],
  [1, 0, -0.3, 0.18, 0, -1, 0.2, 0.6, 0, -0.8, 0.05, 0.05, -0.01, 0.01, 0.14, -0.35, 0.05, -0.45, -0.35, 0]];
const MEL_READY = [0, -0.2, -0.12, 0.25, -0.05, 0.6, 0.8, 0, -0.8, 0.6, -0.12, 0.05, 0, 0, 0.15, 0.05, 0.25, -0.5, -0.35, -0.05];
const PAN_READY = [0, -0.22, -0.16, 0.2, -0.1, 0.85, 0.5, 0.2, -0.5, 0.85, -0.15, 0.05, 0, 0, 0.15, 0.03, 0.25, -0.5, -0.4, -0.05];
// 쇠지렛대 준비 자세 (v23): 막대 끝을 몸 쪽으로 조금(9°) 기울여 쥠 — 손잡이 뒤로 26cm 나온 끝(스킨도 24~27cm)이 바깥으로 비켜
//  오른 허벅지(앉으면 올라오는)에 박히지 않게 · 스킨의 3인칭 대기 자세도 같은 쪽 (예전: 끝을 바깥으로 6°·앞으로 21°)
const CROW_READY = [0, -0.2, -0.1, 0.2, 0.15, 0.93, 0.25, 0, -0.26, 0.97, -0.12, 0.05, 0, 0, 0.15, 0.05, 0.25, -0.5, -0.35, -0.05];
const MEL_RUN = [0, -0.22, -0.34, 0.08, 0, -0.3, 1, 0, -1, -0.3, 0, 0.1, 0, 0, 0.2, -0.3, 0.05, -0.4, -0.5, -0.1];
const MEL_KF = {
  // 식칼 찌르기: 옆구리로 당겼다가(젖히기) 어깨를 틀어 넣으며 곧게 찌르고 잠깐 멈춤
  stab: [MEL_READY,
    [0.24, -0.23, -0.02, 0.03, 0, 0.12, 1, 0, -1, 0.12, -0.35, -0.02, -0.01, -0.03, 0.2, 0.12, 0.36, -0.55, -0.1, -0.25],
    [0.43, -0.06, 0.12, 0.6, 0.04, 0.04, 1, 0, -1, 0.04, 0.32, 0.15, -0.05, 0.08, 0.24, -0.05, 0.1, -0.4, -0.2, 0.25],
    [0.56, -0.07, 0.1, 0.57, 0.04, 0.04, 1, 0, -1, 0.04, 0.3, 0.14, -0.05, 0.07, 0.24, -0.06, 0.1, -0.4, -0.22, 0.22], kfAt(1, MEL_READY)],
  // 마체테: 오른 어깨 위로 크게 젖혀 왼쪽 아래로 대각선 베기 (몸통 전체를 틀어 넣음)
  slash: [MEL_READY,
    [0.29, -0.34, 0.44, -0.02, -0.3, 0.6, -0.74, 0.45, 0.1, 0.9, -0.55, -0.1, -0.01, -0.04, 0.22, 0.2, 0.4, -0.6, 0.3, -0.2],
    [0.39, -0.12, 0.3, 0.5, 0.25, 0.75, 0.6, 0.7, -0.4, 0.6, -0.05, 0.1, -0.04, 0.05, 0.25, 0, 0.2, -0.5, 0.15, 0.2],
    [0.48, 0.18, -0.22, 0.42, 0.85, -0.25, 0.45, 0.4, -0.85, 0.3, 0.5, 0.3, -0.07, 0.08, 0.28, -0.15, -0.05, -0.2, -0.3, 0.25],
    [0.62, 0.24, -0.3, 0.3, 0.8, -0.5, 0.2, 0.3, -0.9, 0, 0.52, 0.28, -0.06, 0.07, 0.27, -0.2, -0.05, -0.15, -0.35, 0.2], kfAt(1, MEL_READY)],
  // 마체테 되베기: 왼쪽 아래에서 오른쪽 위로 걷어 올림
  slashB: [MEL_READY,
    [0.29, 0.22, -0.18, 0.3, 0.8, -0.35, 0.45, -0.6, 0.5, 0.6, 0.45, 0.2, -0.04, 0.02, 0.3, -0.1, 0.05, -0.15, -0.35, 0.3],
    [0.39, -0.08, 0.12, 0.55, 0.1, 0.6, 0.8, -0.8, 0.4, 0.4, 0.05, 0.12, -0.05, 0.06, 0.25, 0, 0.15, -0.45, -0.05, 0.25],
    [0.48, -0.38, 0.36, 0.3, -0.75, 0.55, 0.35, -0.5, 0.6, -0.4, -0.45, 0.02, -0.03, 0.04, 0.22, 0.1, 0.3, -0.65, 0.2, 0],
    [0.62, -0.42, 0.38, 0.18, -0.8, 0.5, 0.1, -0.4, 0.7, -0.5, -0.5, 0, -0.02, 0.03, 0.2, 0.1, 0.3, -0.68, 0.22, -0.05], kfAt(1, MEL_READY)],
  // 프라이팬: 오른쪽 뒤로 크게 젖혔다가 머리 높이로 가로 휘두르기 (왼팔은 반대로 당김)
  bash: [PAN_READY,
    [0.34, -0.46, 0.22, -0.1, -0.75, 0.45, -0.45, 0.4, 0.1, 0.9, -0.75, -0.05, -0.03, -0.05, 0.18, 0.2, 0.45, -0.65, 0.05, -0.2],
    [0.44, -0.15, 0.24, 0.55, -0.1, 0.35, 0.93, 0.95, 0.1, 0.1, -0.05, 0.08, -0.05, 0.06, 0.25, 0.05, 0.2, -0.5, 0.1, 0.25],
    [0.51, 0.32, 0.16, 0.38, 0.8, 0.3, 0.5, 0.55, 0.1, -0.8, 0.62, 0.18, -0.07, 0.08, 0.28, -0.12, -0.08, -0.15, 0.05, 0.3],
    [0.66, 0.38, 0.05, 0.22, 0.9, 0.1, 0, 0.2, 0, -1, 0.68, 0.2, -0.06, 0.06, 0.27, -0.18, -0.08, -0.12, -0.05, 0.25], kfAt(1, PAN_READY)],
  // 쇠지렛대: 머리 위 뒤로 젖혀(허리를 뒤로) 체중을 실어 내려찍기
  //  되돌아오기(v23): 손을 몸 앞에 둔 채 막대를 앞으로 눕혔다가 세워 올리고 나서 손을 당김 — 예전엔 손을 먼저 당기며 막대를 돌려
  //   손잡이 뒤 끝이 배·골반·오른 허벅지 속으로 지나갔다 (스킨 휘두르기도 이 궤적을 섞어 쓴다 · 맞히는 시간·거리는 그대로)
  //  0.15: 들어 올릴 때 막대가 머리 옆(스킨 갈고리)·오른 어깨에서 떨어지게 손을 조금 앞으로
  //  0.66: 내려찍은 뒤 막대를 바로 아래가 아니라 앞쪽 아래로 두고 손을 조금 높게 — 걸으며 휘둘러도 내딛는 무릎·정강이에 덜 걸리게
  chop: [CROW_READY,
    [0.15, -0.18, 0.23, 0.065, 0.03, 0.65, -0.36, 0, 0.33, 0.59, -0.19, -0.08, 0, -0.02, 0.135, 0.24, 0.2, -0.52, 0.05, -0.06],
    [0.33, -0.14, 0.62, -0.08, 0.05, 0.35, -0.94, 0, 1, 0.2, -0.25, -0.22, 0, -0.04, 0.12, 0.45, 0.15, -0.55, 0.55, -0.05],
    [0.42, -0.08, 0.5, 0.42, 0, 0.85, 0.5, 0, 0.5, 0.85, -0.05, 0.05, -0.03, 0.04, 0.15, 0.25, 0.3, -0.5, 0.45, 0.15],
    [0.51, -0.06, -0.08, 0.55, 0, -0.55, 0.83, 0, -0.85, -0.5, 0.12, 0.4, -0.09, 0.09, 0.2, -0.1, 0.2, -0.4, 0, 0.3],
    [0.66, -0.07, -0.12, 0.5, -0.05, -0.62, 0.78, 0, -0.78, -0.62, 0.12, 0.42, -0.08, 0.08, 0.2, -0.15, 0.18, -0.4, -0.1, 0.25],
    [0.78, -0.12, -0.13, 0.5, -0.1, 0.1, 1, 0, -1, 0.1, 0.08, 0.32, -0.06, 0.06, 0.19, -0.1, 0.2, -0.45, -0.15, 0.2],
    [0.9, -0.2, 0, 0.36, 0.1, 0.85, 0.5, 0, -0.5, 0.85, -0.02, 0.15, -0.02, 0.02, 0.16, 0, 0.23, -0.5, -0.3, 0.05], kfAt(1, CROW_READY)],
};
const MEL_TIP = { knife: 0.27, machete: 0.47, pan: 0.4, crowbar: 0.42 };   // 휘두르기 자국: 날 끝까지 거리(손잡이 가운데부터)
// 무기를 쥔 오른손 방향: B = 날 방향(엄지 쪽) · E = 때리는 쪽(손가락 쪽) → 손바닥 = (-E) × B
const _bq1 = new THREE.Vector3(), _bq2 = new THREE.Vector3(), _bq3 = new THREE.Vector3();
function bladeQuat(out, B, E) {
  _bq1.copy(B).normalize(); _bq2.copy(E).addScaledVector(_bq1, -E.dot(_bq1)); if (_bq2.lengthSq() < 1e-6) _bq2.set(0, -1, 0); _bq2.normalize();
  _bq3.copy(_bq2).negate().cross(_bq1);
  return handQuat(out, _bq2, _bq3, -1);
}
// 지금 동작: 던지기(a.nade) 또는 근접 무기(들고 있음·휘두르기) → { kind, w, v(19) } · 없으면 null
const _kv = new Array(19).fill(0), _kv2 = new Array(19).fill(0);
function actPose(c, a, tm, sw, busy, dt) {
  if (a.nade > 0.01) {
    const thr = c.throwAnim > 0 ? clamp(1 - c.throwAnim / THROW_ANIM, 0, 1) : 0;
    a.wind = lerp(a.wind || 0, tm && tm.pin ? 1 : 0, clamp(dt * 9, 0, 1));
    if (thr > 0) kfSample(TH_KF, thr, _kv);
    else { const k = smoothstep01(clamp(a.wind, 0, 1)); for (let i = 0; i < 19; i++) _kv[i] = lerp(TH_HOLD[i + 1], TH_WIND[i + 1], k); }
    return { kind: 'throw', w: a.nade, v: _kv, thr };
  }
  const mw = (a.mel || 0) * (1 - busy) * (1 - a.prone) * (1 - (a.swim || 0)) * (1 - Math.max(a.fall, a.chute, a.air || 0));
  if (mw < 0.01 || !a.melId) return null;
  // v23 나비 나이프·카람빗: 1인칭과 같은 키프레임 줄을 가슴 좌표로 옮김 (대기 중 달리면 기본처럼 손을 허리 옆으로 — 그 비율은 부드럽게 따라가 상태가 바뀌어도 튀지 않음)
  //  마지막 자세(ka.tv)를 남겨 두었다가, 칼을 넣거나 기절해 손에서 사라지는 동안(a.mel 이 줄어드는 동안)은 그 자세에서 그대로 풀림 (기본 준비 자세로 튀지 않게)
  if (KAnim.on(c) && c.ka.mid === a.melId) {
    KAnim.tppRow(c, _kv);
    // 동작표에 달리기 자세(run)가 있는 스킨(카람빗)은 그 자세로 (09_player_mskin.js tppRun — 어깨를 축으로 흔듦)
    if (!KAnim.tppRun(c, _kv, a.phase)) {
      const tg = !sw && c.ka.st === 'idle' ? smoothstep01(clamp(a.sprint || 0, 0, 1)) : 0, rk = c.ka.rk = lerp(c.ka.rk || 0, tg, clamp(dt * 10, 0, 1));
      if (rk > 0.001) { const sg = Math.sin(a.phase) * 0.14 * rk; for (let i = 0; i < 19; i++) _kv[i] = lerp(_kv[i], MEL_RUN[i + 1], rk); _kv[2] += sg; _kv[1] += Math.abs(sg) * 0.3; }
    }
    const tv = c.ka.tv || (c.ka.tv = new Array(19).fill(0)); for (let i = 0; i < 19; i++) tv[i] = _kv[i];
    return { kind: 'melee', w: mw, v: _kv, sw, ka: true };
  }
  if (!c.melee && c.ka && c.ka.tv && c.ka.kind && c.ka.mid === a.melId) { for (let i = 0; i < 19; i++) _kv[i] = c.ka.tv[i]; return { kind: 'melee', w: mw, v: _kv, sw: null, ka: true }; }
  const st = ITEMS[a.melId].style, ready = st === 'bash' ? PAN_READY : st === 'chop' ? CROW_READY : MEL_READY;
  if (sw) kfSample(MEL_KF[st === 'slash' && sw.side < 0 ? 'slashB' : st], clamp(sw.t / sw.total, 0, 1), _kv);
  else {
    // 달리기: 손을 허리 옆으로 내리고 걸음에 맞춰 흔든다
    const rk = smoothstep01(clamp(a.sprint || 0, 0, 1)), sg = Math.sin(a.phase) * 0.14 * rk;
    for (let i = 0; i < 19; i++) _kv[i] = lerp(ready[i + 1], MEL_RUN[i + 1], rk);
    _kv[2] += sg; _kv[1] += Math.abs(sg) * 0.3;
  }
  return { kind: 'melee', w: mw, v: _kv, sw };
}
let _rollGeo = null;
// skin: 근접 무기 스킨이면 그 모양 (05_models_mskin.js — 없거나 다른 무기 것이면 기본 모델)
function heldModel(id, skin) {
  if (skin && ITEMS[id] && ITEMS[id].type !== 'melee') return ItemSkin.model(id, skin);   // v26 투척 무기·회복 아이템 스킨 (05_models_iskin.js)
  if (skin) return MeleeSkin.model(id, skin);
  if (id !== 'bandage') return Models.display(id);
  if (!_rollGeo) _rollGeo = [new THREE.CylinderGeometry(0.03, 0.03, 0.07, 16).rotateZ(Math.PI / 2), new THREE.BoxGeometry(0.06, 0.003, 0.11).translate(0, -0.03, 0.05)];
  const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: 0xe9e3d2 });
  g.add(new THREE.Mesh(_rollGeo[0], m)); g.add(new THREE.Mesh(_rollGeo[1], m)); return g;
}
function setHeld(c, R, L) {
  const r = c.rig, sk = R && ITEMS[R] && ITEMS[R].type === 'melee' ? MeleeSkin.ofChar(c, R) : R ? ItemSkin.ofChar(c, R) : null;   // v23 오른손 근접 무기는 그 사람의 스킨 모양 · v26 투척·회복 아이템도
  const skL = L ? ItemSkin.ofChar(c, L) : null;   // v26 왼손 구급상자·의료 키트 스킨
  const key = (R || '') + (sk ? '~' + sk : '') + '|' + (L || '') + (skL ? '~' + skL : '');
  if (r.heldKey === key) return; r.heldKey = key;
  for (const [arm, id] of [[r.armR, R], [r.armL, L]]) {
    while (arm.hold.children.length) arm.hold.remove(arm.hold.children[0]);
    if (!id) continue;
    const o = heldModel(id, arm === r.armR ? sk : skL), P = HOLD_POSE[id] || [0, 0, 0, 0, 0, 0, 1];
    o.position.set(-arm.side * P[0], P[1], P[2]); o.rotation.set(P[3], P[4], P[5]); o.scale.setScalar(P[6]);
    o.traverse((m) => { if (m.isMesh) m.castShadow = false; });
    arm.hold.add(o);
  }
}
// 모든 뼈를 기본 자세로
function resetPose(r) {
  for (const b of r.bones) b.quaternion.set(0, 0, 0, 1);
  for (const A of [r.armL, r.armR]) { const R = Body.REST['thumb1' + (A.side > 0 ? 'L' : 'R')]; A.thumb1.rotation.set(R[0], R[1], R[2]); }
  r.hips.position.set(0, 0.97, 0); r.body.position.set(0, 0, 0); r.body.rotation.set(0, 0, 0);
}
const _fv1 = new THREE.Vector3(), _fv2 = new THREE.Vector3(), _fv3 = new THREE.Vector3(), _fq1 = new THREE.Quaternion(), _fq2 = new THREE.Quaternion();   // 주먹 자세용
const _bw = new THREE.Vector3(), _fw = new THREE.Vector3(), _rq = new THREE.Quaternion(), _lt = new THREE.Vector3(), _rt = new THREE.Vector3(), _pl = new THREE.Vector3(), _pr = new THREE.Vector3(), _hq = new THREE.Quaternion();
// 몸(가슴) 로컬 점 → 월드
const chestPt = (r, x, y, z, out) => out.set(x, y, z).applyMatrix4(r.chest.matrixWorld);
const bodyPt = (r, x, y, z, out) => out.set(x, y, z).applyMatrix4(r.body.matrixWorld);
// 가슴 로컬 방향 → 월드 방향 (worldQuat 는 전용 임시 벡터에 분해 — _t3(팔꿈치 방향 점)·_t4 를 덮어쓰면 안 된다)
const chestDir = (r, x, y, z, out) => out.set(x, y, z).applyQuaternion(worldQuat(r.chest, _qg));
const bodyDir = (r, x, y, z, out) => out.set(x, y, z).applyQuaternion(worldQuat(r.body, _qg));

function animateChar(c, dt) {
  KAnim.tick(c, dt);   // v23 나비 나이프·카람빗 전용 동작: 상태·시간을 한 프레임에 한 번 (1인칭 뷰모델도 이것을 그림 · 탑승·춤 중에도 돌려 상태가 멈춰 남지 않게)
  if (c.veh) { Veh.animateRider(c, dt); return; }
  if (c.dance && c.alive && !c.knocked && c.mode === 'ground') { Victory.pose(c, dt); return; }   // v23 우승 축하 춤 (10_victory.js)
  const a = c.anim, r = c.rig, T = G.time || 0;
  const camD = c.isPlayer || !G.camera ? 0 : Math.hypot(c.pos.x - G.camera.position.x, c.pos.z - G.camera.position.z);
  const fine = c.isPlayer || camD < 30;          // 손가락·발 디딤 등 세부
  const sp = Math.hypot(c.vel.x, c.vel.z);
  a.speed = lerp(a.speed, sp, clamp(dt * 10, 0, 1));
  const k = clamp(dt * 9, 0, 1);
  // ----- 동작 가중치 -----
  const V = c.vault, vu = V ? clamp(V.t / V.dur, 0, 1) : 0, vk = V ? Math.sin(Math.PI * vu) : 0, climb = !!V && V.kind === 'climb';
  const ru = c.rollT > 0 ? 1 - c.rollT / ROLL_T : 0, rk = c.rollT > 0 ? Math.sin(Math.PI * clamp(ru * 1.1, 0, 1)) : 0;
  const pk = c.pickT > 0 && c.alive ? Math.sin(Math.PI * (1 - c.pickT / PICK_T)) : 0;
  a.air = lerp(a.air || 0, c.alive && c.mode === 'ground' && !c.onGround && !c.inWater && !V && c.airT > 0.2 && c.vel.y < -2 ? 1 : 0, clamp(dt * 7, 0, 1));
  a.heal = lerp(a.heal || 0, c.heal && c.alive ? 1 : 0, clamp(dt * 8, 0, 1)); if (c.heal) a.healId = c.heal.id;
  const tm = c.throwMode, nadeOn = c.alive && !c.knocked && (!!tm || c.throwAnim > 0);
  a.nade = lerp(a.nade || 0, nadeOn ? 1 : 0, clamp(dt * 12, 0, 1)); if (tm) a.nadeId = tm.type;
  const rv = c.revive && c.revive.tgt; a.rev = lerp(a.rev || 0, rv ? 1 : 0, clamp(dt * 6, 0, 1));
  // v31.1 박격포 설치(06_combat_lob.js Mortar): 무릎 꿇고 몸 앞 땅에 놓은 박격포를 잡음 — 관 방향·고각은 풀 때도 쓰도록 기억 (봇이 이어 맡으면 없음)
  const mdp = c.mdep && c.alive && !c.knocked && c.mode === 'ground' && !c.veh && !(c.brain && !c.isPlayer && !c.mdep.bot) && c.weapon && ITEMS[c.weapon.id].lob ? c.mdep : null;   // (v37.9 봇이 직접 설치한 박격포 mdep.bot 은 보임 — 07_bot_arms.js)
  a.dep = lerp(a.dep || 0, mdp && mdp.on ? 1 : 0, clamp(dt * (mdp && mdp.on ? 3 / MORTAR_SET : 3 / MORTAR_PACK), 0, 1)); if (mdp) { const k2 = clamp(dt * 12, 0, 1); if (a.dAz === undefined || a.dep < 0.05) { a.dAz = mdp.az; a.dEl = mdp.el; } else { a.dAz += angleDiff(a.dAz, mdp.az) * k2; a.dEl += (mdp.el - a.dEl) * k2; } } else if (a.dep < 0.02) a.dep = 0;
  // v22 근접 무기: 들고 있음(a.mel) · 휘두르는 중(sw)
  const md = c.alive && !c.knocked && c.mode === 'ground' && !c.veh ? c.melee : null, sw = md && c.swing && c.swing.id === md ? c.swing : null;
  a.mel = lerp(a.mel || 0, md && (c.equipT <= 0.15 || KAnim.on(c)) ? 1 : 0, clamp(dt * 10, 0, 1)); if (md) a.melId = md;   // v23 나비 나이프·카람빗은 꺼내는 동작이 바로 보이게
  const busy = Math.max(a.heal, a.nade, climb ? Math.min(1, vk * 2) : 0, rk, a.rev, a.swim || 0);   // 총을 내려놓는 동작 (v36.4 헤엄칠 때도 — 두 팔로 물을 저음)
  a.crouch = lerp(a.crouch, c.stance === 'crouch' ? 1 : 0, k);
  a.prone = lerp(a.prone, c.stance === 'prone' ? 1 : 0, clamp(dt * 6, 0, 1));
  const hasGun = !!(c.weapon && !c.knocked && r.gunObj);
  a.armed = lerp(a.armed, hasGun && c.equipT <= 0 ? 1 : 0, k);
  const armed = a.armed * (1 - busy);
  // 주먹 가드: 맨손으로 지르는 중이거나 방금 쳤을 때 (달리기 시작하면 내림)
  const pu = c.punch, guardOn = !hasGun && !md && c.alive && !c.knocked && (!!pu || (G.time - (c.punchT || -99) < PUNCH.guardT && !c.sprint));
  a.guard = lerp(a.guard || 0, guardOn ? 1 : 0, clamp(dt * 12, 0, 1));
  a.knock = lerp(a.knock || 0, c.knocked ? 1 : 0, k);
  a.aim = lerp(a.aim, c.aiming ? 1 : 0, k);
  const ready = c.aiming || c.combatFacing || (c.fireHold && c.weapon && !tm) || (G.time - (c.lastShotT || -99) < 1.5) || !!c.rl || !!c.cycle;
  a.ready = lerp(a.ready || 0, ready ? 1 : 0, clamp(dt * 8, 0, 1));
  a.sprint = lerp(a.sprint || 0, c.sprint && sp > 3.2 && !ready && c.onGround ? 1 : 0, clamp(dt * 6, 0, 1));
  a.carry = lerp(a.carry || 0, V && !climb ? 1 : 0, clamp(dt * 12, 0, 1));
  a.flinch = Math.max(0, a.flinch - dt * 5);
  a.land = Math.max(0, a.land - dt * 3);
  a.fall = lerp(a.fall, c.mode === 'fall' ? 1 : 0, clamp(dt * 4, 0, 1));
  a.chute = lerp(a.chute, c.mode === 'chute' ? 1 : 0, clamp(dt * 4, 0, 1));
  a.swim = lerp(a.swim || 0, c.inWater && c.alive ? 1 : 0, clamp(dt * 5, 0, 1));
  // v36.4 헤엄: a.swc 0 = 제자리에 떠 있기(선헤엄 — 몸을 세우고 팔·다리로 물을 저음) · 1 = 앞으로 나아갈 때 자유형. a.sst = 젓기 위상(자유형이 더 빠름)
  a.swc = lerp(a.swc || 0, c.inWater && sp > 0.8 ? 1 : 0, clamp(dt * 3, 0, 1));
  if (c.inWater) a.sst = ((a.sst || 0) + dt * lerp(2.3, 4.6, a.swc)) % TAU;
  const swim = a.swim, swN = a.swc, sst = a.sst || 0;
  if (!c.alive) a.dead = Math.min(1, a.dead + dt * 1.6);
  // 걸음 위상: 이동 거리 ÷ 보폭
  const crouchW = a.crouch * (1 - a.prone);
  const S = strideLen(a.speed, crouchW > 0.5);
  if (c.onGround && !c.inWater) a.phase += sp * dt * TAU / (a.prone > 0.5 ? 1.6 : S);
  else if (c.inWater) a.phase += dt * 3.2;
  // ----- 몸 방향 -----
  const mv = sp > 0.6;
  let targetYaw = c.yaw;
  if (!c.isPlayer || !(c.aiming || c.fireHold || c.firstPerson)) { if (mv && !c.aiming && !c.combatFacing && !(a.ready > 0.5 && c.isPlayer)) targetYaw = Math.atan2(c.vel.x, c.vel.z); }
  if (pu || a.guard > 0.5 || sw || (md && (c.fireHold || G.time - (c.swingT || -99) < 1.4))) targetYaw = c.yaw;   // 주먹·가드·근접 무기: 치는 쪽을 본다
  if (c.nadeQ || (tm && tm.pin) || c.throwAnim > 0) targetYaw = c.yaw;   // 던질 때도 던지는 쪽으로
  if (rv) targetYaw = Math.atan2(rv.pos.x - c.pos.x, rv.pos.z - c.pos.z);
  if (V) targetYaw = Math.atan2(V.dx, V.dz); else if (c.rollT > 0) targetYaw = c.rollYaw;
  if (a.dep > 0.05) targetYaw = a.dAz;   // v31.1 설치한 박격포 쪽으로
  const yaw1 = c.bodyYaw + angleDiff(c.bodyYaw, targetYaw) * clamp(dt * (a.prone > 0.5 ? 4 : V || c.rollT > 0 ? 20 : 11), 0, 1);
  if (a.prone > 0.02 || c.stance === 'prone') Lie.turn(c, yaw1, dt); else c.bodyYaw = yaw1;   // v45.6 엎드린 몸은 벽 · 바위에 막히면 돌지 않음 (04_lie.js)
  Lie.update(c, dt); const lieP = Math.atan(c.lsl || 0) * a.prone;   // 땅에 맞춘 몸 기울기 (오르막 +)
  c.root.position.copy(c.pos); c.root.rotation.set(0, c.bodyYaw, 0);
  resetPose(r);
  const pitch = c.alive ? clamp(c.pitch, -1.3, 1.3) : 0;
  // 몸 기준 이동 방향 (x 왼쪽, z 앞)
  const cy = Math.cos(c.bodyYaw), sy = Math.sin(c.bodyYaw);
  let lvx = c.vel.x * cy - c.vel.z * sy, lvz = c.vel.x * sy + c.vel.z * cy;
  const lsp = Math.hypot(lvx, lvz); if (lsp > 0.05) { lvx /= lsp; lvz /= lsp; } else { lvx = 0; lvz = 1; }
  const gait = clamp(a.speed / 1.1, 0, 1) * (1 - a.prone) * (1 - a.air) * (1 - rk) * (V ? 1 - vk : 1) * (1 - a.swim);
  const run = sstep(2.4, 4.2, a.speed) * (1 - crouchW);
  const ph = a.phase, sph = Math.sin(ph), cph = Math.cos(ph);
  // ----- 골반·허리·목 -----
  const stoop = pk * (1 - a.prone);
  const kneel = Math.max(a.rev, a.dep) * (1 - a.prone);
  let hipsY = 0.962 - crouchW * 0.36 - a.land * 0.22 - stoop * 0.3 - kneel * 0.42;
  // 걸음 위아래 (데모 · 뒤뚱거림 고침): mid = 1 은 어느 한 발 디딤 가운데 — 걷기는 디딘 다리 위로 넘어갈 때 가장 높고(두 발이 닿을 때 낮아지는 몫은 아래 다리 닿기 맞춤이 골반을 내려 만듦),
  //  뛰기는 디딤 가운데 무릎이 받아 가장 낮고 떠 있을 때 높음 (예전: 걷기는 발이 닿을 때 솟고 뛰기는 늘 무릎을 깊이 굽힌 채 엇박자로 출렁임)
  const dfG = lerp(0.6, 0.38, run), mid = Math.cos(2 * (ph - Math.PI * dfG)), side = -Math.cos(ph - Math.PI * dfG);   // side: +1 = 왼발 디딤 가운데 · -1 = 오른발
  hipsY += gait * lerp(-0.012 + 0.008 * mid, -0.05 - 0.026 * mid, run);
  r.hips.position.y = hipsY;
  r.hips.position.z = -crouchW * 0.05 - stoop * 0.08;
  r.hips.position.x = gait * lerp(0.022, 0.008, run) * side * (1 - crouchW * 0.5);   // 디딘 발 쪽으로 무게를 옮김
  const hRoll = gait * lerp(0.05, 0.02, run) * side;   // 디디지 않은 쪽 골반이 조금 처짐 — 허리·가슴이 되받아 어깨는 수평 (예전: 상체째 좌우로 흔들림)
  r.hips.rotation.set(crouchW * 0.25 + run * 0.08 * gait, gait * lerp(0.085, 0.06, run) * cph, hRoll);   // 골반 돌림: 앞으로 내딛는 다리 쪽이 발 닿을 때 가장 앞 (예전: 4분의 1 주기 늦음)
  const blade = -(0.12 * (1 - a.ready) + 0.38 * a.ready) * armed * (1 - a.prone) * (1 - a.dead) * (1 - a.sprint);
  const lean = crouchW * 0.18 + run * 0.18 * gait + stoop * 0.75 + kneel * 0.3 + a.dep * 0.22 + a.heal * 0.1 + (V ? vk * (climb ? 0.2 : 0.35) : 0) + rk * 0.5 - a.air * 0.08;
  r.spine.rotation.set(lean - pitch * 0.25 * (1 - a.prone) * (armed > 0.5 ? 1 : 0.5), blade * 0.5 - r.hips.rotation.y * 0.7, a.flinch * 0.3 * a.flinchDir - hRoll * 0.75);
  r.chest.rotation.set(-pitch * 0.2 * (1 - a.prone) * (armed > 0.5 ? 1 : 0.4) + 0.012 * Math.sin(T * 1.7), blade * 0.5 - r.hips.rotation.y * 0.3, -hRoll * 0.25);
  // 머리: 바라보는 방향 (몸 회전과 차이만큼 목을 돌림)
  const look = clamp(angleDiff(c.bodyYaw + blade, c.yaw), -1.1, 1.1) * (1 - a.prone * 0.6) * (c.alive ? 1 : 0);
  r.neck.rotation.set(-pitch * 0.3 * (1 - a.prone) - a.prone * 0.55 + lieP * 0.5, look * 0.45, 0);
  r.head.rotation.set(-pitch * 0.25 * (1 - a.prone) - a.prone * 0.55 + lieP * 0.4 + a.aim * 0.08, look * 0.55, -a.aim * 0.12 * armed);
  // 기울이기: 발은 그대로 두고 허리·가슴을 옆으로 꺾는다(머리는 반대로 조금 세워 눈이 수평에 가깝게)
  // v36.4 헤엄: 허리는 곧게(바라보는 위아래를 따라 꺾지 않음) · 자유형은 고개를 들어 앞을 보고 숨 쉴 때 옆으로 돌림
  if (swim > 0.01) {
    r.spine.rotation.x = lerp(r.spine.rotation.x, lerp(0.1, -0.06, swN), swim); r.chest.rotation.x = lerp(r.chest.rotation.x, lerp(0.04, -0.05, swN), swim);
    r.neck.rotation.x -= swim * lerp(0.2, 0.85, swN); r.head.rotation.x -= swim * swN * 0.3; r.neck.rotation.y += swim * swN * Math.sin(sst) * 0.32;
  }
  if (c.leanA) { const lk = c.leanA * (1 - a.prone); r.hips.rotation.z += lk * 0.06; r.spine.rotation.z += lk * 0.27; r.chest.rotation.z += lk * 0.2; r.head.rotation.z -= lk * 0.17; }
  // v22 던지기·근접 무기: 허리를 틀고 숙이며 골반을 낮춰 체중을 싣는다 (머리·목은 반대로 돌려 겨눈 쪽을 그대로 본다)
  const act = c.alive ? actPose(c, a, tm, sw, busy, dt) : null;
  if (act) {
    const v = act.v, bw = act.w * (1 - a.prone);
    r.spine.rotation.y += v[9] * 0.6 * bw; r.chest.rotation.y += v[9] * 0.4 * bw; r.neck.rotation.y -= v[9] * 0.55 * bw; r.head.rotation.y -= v[9] * 0.35 * bw;
    r.spine.rotation.x += v[10] * 0.6 * bw; r.chest.rotation.x += v[10] * 0.4 * bw; r.neck.rotation.x -= v[10] * 0.5 * bw;
    r.hips.position.y += v[11] * bw; r.hips.position.z += v[12] * bw; r.hips.rotation.y += v[9] * 0.25 * bw;
  }
  // ----- 몸 전체 회전: 엎드림 / 자유낙하 / 사망 / 구르기 / 넘기 기울임 -----
  const fallP = a.fall * (Math.PI * 0.46 + 0.5 * clamp((-c.vel.y - 36) / 12, 0, 1));
  let bx = a.prone * Math.PI / 2 + fallP - lieP, by = a.prone * (0.12 + (c.lup || 0)), bz = 0;
  r.body.rotation.z = a.knock * 0.3 * a.prone + (V && !climb ? 0.28 * vk : 0) + (a.fall > 0.01 ? clamp(-lvx * 0.5, -0.5, 0.5) * a.fall * clamp(sp / 8, 0, 1) : 0);
  if (a.dead > 0 && a.prone < 0.5) { const d = smoothstep01(clamp(a.dead * 1.15 - 0.15, 0, 1)); bx = lerp(bx, -Math.PI / 2, d); by = lerp(by, 0.16, d); }
  if (c.rollT > 0 && c.alive) { const th = TAU * sstep(0.08, 0.88, ru), pv = 0.5; bx += th; by += pv - pv * Math.cos(th); bz = -pv * Math.sin(th); }
  r.body.rotation.x = bx; r.body.position.set(0, by + a.fall * 0.7, bz);
  // v36.4 헤엄: 선헤엄은 어깨가 물에 잠기게 살짝 낮추고 출렁임 · 자유형은 몸을 거의 눕혀(발 쪽 원점에서 앞으로 기욺) 등이 물 위로 오게 올리고, 젓는 팔 쪽으로 몸을 굴림
  if (swim > 0.01) {
    r.body.rotation.x += swim * lerp(0.08, 1.32, swN); r.body.rotation.y = swim * swN * Math.sin(sst) * 0.42;
    r.body.position.y += swim * lerp(-0.2 + Math.sin(T * 2.3) * 0.035, 0.84 + Math.sin(sst * 2) * 0.02, swN); r.body.position.z -= swim * swN * 0.85;
  }
  // ----- 다리 (FK 기본: 엎드림·낙하·공중·접기) -----
  const dk = a.dead > 0 && a.prone < 0.5 ? sstep(0, 0.6, a.dead) * (1 - sstep(0.6, 1, a.dead)) : 0;   // 쓰러지며 무릎이 꺾임
  const tuck = Math.max(rk, V && !climb ? vk : 0);
  for (const L of [r.legL, r.legR]) {
    const s = L.side, lp = s > 0 ? ph + Math.PI : ph;
    let hx = 0, hz = s * 0.02, kx = 0.05, fx = 0;
    // 엎드림: 다리를 뒤로 쭉, 발끝은 땅 / 기어갈 때 무릎을 옆으로 번갈아 끌어올림
    if (a.prone > 0.01) { const cr = clamp(a.speed / 1.0, 0, 1) * Math.max(0, Math.sin(lp)); hx = lerp(hx, -0.1 - cr * 0.9, a.prone); hz = lerp(hz, s * (0.14 + cr * 0.55), a.prone); kx = lerp(kx, 0.1 + cr * 1.2, a.prone); fx = lerp(fx, 1.1, a.prone); }
    // 스카이다이빙: 무릎 60° / 낙하산: 모아 늘어뜨림
    if (a.fall > 0.01) { const dv = clamp((-c.vel.y - 36) / 12, 0, 1); hx = lerp(hx, lerp(0.25, 0.05, dv), a.fall); hz = lerp(hz, s * lerp(0.28, 0.1, dv), a.fall); kx = lerp(kx, lerp(1.15, 0.25, dv), a.fall); fx = lerp(fx, 0.6, a.fall); }
    if (a.chute > 0.01) { hx = lerp(hx, -0.18 + Math.sin(T * 1.3 + s) * 0.06, a.chute); hz = lerp(hz, s * 0.04, a.chute); kx = lerp(kx, 0.28, a.chute); fx = lerp(fx, 0.55, a.chute); }
    // 공중(높은 곳에서 떨어짐): 한 무릎을 앞으로
    if (a.air > 0.01) { hx = lerp(hx, s > 0 ? -0.8 : 0.12, a.air); kx = lerp(kx, s > 0 ? 1.3 : 0.6, a.air); fx = lerp(fx, 0.3, a.air); }
    if (tuck > 0.01) { hx = lerp(hx, -1.45 - (s > 0 ? 0.2 : 0), tuck); kx = lerp(kx, 2.1, tuck); hz = lerp(hz, (V && !climb ? 0.45 : s * 0.1) * 1, tuck); }
    if (climb) { const up = s > 0 ? sstep(0.25, 0.55, vu) * (1 - sstep(0.75, 1, vu)) : 0, w = Math.max(up, vk * 0.4); hx = lerp(hx, s > 0 ? -1.55 : 0.15, w); kx = lerp(kx, s > 0 ? 2.0 : 0.4, w); }
    // v36.4 헤엄 다리: 선헤엄 = 무릎을 굽혀 두 다리를 번갈아 둥글게 저음 · 자유형 = 팔 한 바퀴에 발차기 세 번(위아래로 번갈아, 발끝을 폄)
    if (swim > 0.01) {
      const tl = sst + (s > 0 ? 0 : Math.PI), fk = Math.sin(sst * 3 + (s > 0 ? 0 : Math.PI));
      hx = lerp(hx, lerp(-0.5 + Math.sin(tl) * 0.28, 0.06 + fk * 0.3, swN), swim); hz = lerp(hz, lerp(s * (0.22 + Math.cos(tl) * 0.1), s * 0.04, swN), swim);
      kx = lerp(kx, lerp(1.05 + Math.sin(tl) * 0.4, 0.2 + Math.max(0, -fk) * 0.45, swN), swim); fx = lerp(fx, lerp(0.35, 0.95, swN), swim);
    }
    if (dk > 0) { hx = lerp(hx, -0.6, dk); kx = lerp(kx, 1.4, dk); }
    L.hip.rotation.set(hx, 0, hz); L.knee.rotation.set(kx, 0, 0); L.foot.rotation.set(fx, 0, 0);
  }
  // ----- 다리 IK: 서기·걷기·앉기·착지·줍기·무릎 꿇기 (발을 땅에 디딤) -----
  const legW = (1 - a.prone) * (1 - a.fall) * (1 - a.chute) * (1 - a.air) * (1 - tuck) * (climb ? 1 - vk : 1) * (1 - a.swim) * (1 - dk) * (c.alive ? 1 : 1 - a.dead);
  r.root.updateMatrixWorld(true);
  if (legW > 0.01) {
    const gy = c.pos.y, lift = lerp(0.09, 0.26, run) * (1 - crouchW * 0.4);
    const df = lerp(0.6, 0.38, run);
    _fw.set(sy, 0, cy);                                       // 몸 앞쪽(월드)
    let drop = 0;
    for (const L of [r.legL, r.legR]) {
      const s = L.side, u = ((ph / TAU + (s > 0 ? 0.5 : 0)) % 1 + 1) % 1;
      const nG = gait * (1 - crouchW * 0.6);   // 걸을수록 발을 몸 가운데 쪽으로 (예전: 서 있을 때처럼 20cm 벌린 채 걸어 뒤뚱거림) — 걷기 12cm · 뛰기 8cm 너비
      let ox = s * (lerp(0.1, lerp(0.062, 0.04, run), nG) + crouchW * 0.04 + kneel * 0.03), oz = 0.0, oy = 0, fp = 0, tb = 0, toeOut = s * 0.1;
      // 앉기: 왼발 앞, 오른발 뒤(뒤꿈치 듦) / 무릎 꿇기(부활): 오른 무릎을 땅에
      if (crouchW > 0.01) { oz += crouchW * (s > 0 ? 0.12 : -0.17); fp += crouchW * (s > 0 ? 0 : 0.75); tb -= crouchW * (s > 0 ? 0 : 0.8); }
      if (kneel > 0.01) { oz += kneel * (s > 0 ? 0.22 : -0.28); fp += kneel * (s > 0 ? 0 : 1.1); tb -= kneel * (s > 0 ? 0 : 0.9); oy += kneel * (s > 0 ? 0 : 0.0); }
      if (stoop > 0.01) { oz += stoop * (s > 0 ? 0.1 : -0.12); }
      if (gait > 0.01) {
        const P = footPath(u, S, df, lift, run > 0.5);
        const pz = P[0] - 0.07 * run * Math.min(S * df, 0.85);   // 뛰기: 발을 몸 바로 앞에 딛고 뒤로 길게 밀어 냄 (예전: 너무 앞에 디뎌 제동을 거는 듯)
        ox += lvx * pz * gait; oz += lvz * pz * gait; oy += P[1] * gait; fp += P[2] * gait * (lvz >= -0.2 ? 1 : -0.4); tb += P[3] * gait;
        toeOut *= 1 - gait * 0.6;
      } else {
        // 서 있을 때: 무게 이동
        ox += Math.sin(T * 0.7) * 0.012;
      }
      // 발목 목표: 발바닥이 땅(gy) — 발목 높이 0.085
      const T1 = L === r.legL ? _lgT[0] : _lgT[1];
      bodyPt(r, ox, 0, oz, T1.p); T1.p.y = gy + 0.085 + oy + (fp > 0 ? fp * 0.07 : 0);
      _eu2.set(fp, c.bodyYaw + toeOut, 0); T1.q.setFromEuler(_eu2);
      T1.f.copy(_fw).applyAxisAngle(AX_Y, toeOut * 0.6); T1.tb = tb;
      // 닿기 맞춤: 땅에 닿은(닿는 중인) 발이 다리 길이(조금 굽힌 무릎) 안에 들도록 골반을 내릴 몫 — 걷기의 두 발 디딤에서 골반이 자연스럽게 낮아짐
      const wg = gait * (1 - sstep(0, 0.05, oy));
      //  (v39.11: 발이 다리 길이 밖으로 나가면 몫을 0 으로 끊던 것을 이어지게 — 그 순간 골반·머리가 몇 cm 씩 튀어 화면이 흔들려 보였음)
      if (wg > 0.01) { _S.setFromMatrixPosition(L.hip.matrixWorld); const dx = T1.p.x - _S.x, dz = T1.p.z - _S.z, Lm = (TH + SH) * 0.985, h2 = Math.min(dx * dx + dz * dz, Lm * Lm * 0.9);
        const need = (_S.y - T1.p.y - Math.sqrt(Lm * Lm - h2)) * wg; if (need > drop) drop = need; }
    }
    // 내릴 몫은 부드럽게 포화(최대 7cm)시키고 시간에 걸쳐 따라감 — 한 프레임에 골반이 툭 내려가거나 올라오지 않게
    const dT = 0.07 * (1 - Math.exp(-Math.max(drop, 0) / 0.07));
    a.hdrop = (a.hdrop || 0) + (dT - (a.hdrop || 0)) * Math.min(1, 1 - Math.exp(-(dt || 1 / 60) * 14));
    if (a.hdrop > 0.0005) { r.hips.position.y -= a.hdrop; r.root.updateMatrixWorld(true); }
    for (const L of [r.legL, r.legR]) { const T1 = L === r.legL ? _lgT[0] : _lgT[1]; legIK(L, T1.p, T1.f, T1.q, legW); if (fine) L.toe.rotation.x = T1.tb * legW; }
    r.root.updateMatrixWorld(true);
  } else a.hdrop = 0;
  // ----- 팔: FK 기본(흔들기·엎드림 기기·공중 균형) -----
  const swingK = gait * (1 - armed);
  for (const A of [r.armL, r.armR]) {
    const s = A.side, lp = s > 0 ? ph : ph + Math.PI;
    let x = -Math.cos(lp - 0.2 * run) * lerp(0.4, 0.72, run) * swingK + 0.04, e = -0.18 - run * 0.95 * swingK - 0.2 * swingK, z = s * (0.07 + run * 0.08 * swingK);
    if (a.prone > 0.01) { const cr = a.prone * clamp(a.speed / 1.0, 0, 1) * Math.sin(lp); x = lerp(x, -Math.PI + 0.35 + cr * 0.5 + a.knock * 0.3, a.prone); e = lerp(e, -0.5 - Math.max(0, cr) * 0.6, a.prone); z = lerp(z, s * (0.35 + a.knock * 0.2), a.prone); }
    const ak = a.air * (1 - armed * 0.7); x = lerp(x, -1.0, ak); e = lerp(e, -0.6, ak); z = lerp(z, s * 1.05, ak);
    // v36.4 헤엄 팔: 선헤엄 = 팔을 앞 물속에 두고 손을 안팎으로 저음 · 자유형 = 두 팔을 번갈아 크게 돌림
    //  (앞으로 뻗어 물에 넣고 → 몸 아래로 당겨 허리까지 밀고 → 팔꿈치를 높이 든 채 물 위로 되돌림). 몸이 누운 만큼 어깨 각 -π 가 머리 쪽(앞)
    if (swim > 0.01) {
      const sc = Math.sin(sst * 1.6), u = (sst + (s > 0 ? 0 : Math.PI)) % TAU, pull = u < Math.PI;
      let xc = -Math.PI + u; if (xc > Math.PI - 1.2) xc -= TAU;   // 선헤엄 자세(-1.05) 근처에서 끊기지 않게 각을 이음
      const ec = pull ? -0.15 - Math.sin(u) * 0.95 : -0.25 - Math.sin(u - Math.PI) * 1.5, zc = s * (pull ? 0.08 + Math.sin(u) * 0.12 : 0.3 + Math.sin(u - Math.PI) * 0.5);
      x = lerp(x, lerp(-1.05, xc, swN), swim); e = lerp(e, lerp(-0.85 - sc * 0.15, ec, swN), swim); z = lerp(z, lerp(s * (0.5 + sc * 0.32), zc, swN), swim);
    }
    if (dk > 0 || (!c.alive && a.prone < 0.5)) { const d = Math.max(dk, a.dead); x = lerp(x, -0.6, d); e = lerp(e, -0.4, d); z = lerp(z, s * 0.9, d); }
    A.sh.rotation.set(x, 0, z); A.el.rotation.set(e, 0, 0);
    if (fine) setFingers(A, FING.relax);
  }
  // v36.4 자유형: 손이 앞으로 물에 들어갈 때마다 작은 물보라 (가까운 사람만)
  if (swim > 0.5 && swN > 0.5 && fine && a.sstP !== undefined) for (const off of [0, Math.PI]) {
    if ((sst + off) % TAU < (a.sstP + off) % TAU) { const sd = off ? -1 : 1, fx2 = Math.sin(c.bodyYaw), fz2 = Math.cos(c.bodyYaw); FX.puff(c.pos.x + fx2 * 1.15 + fz2 * 0.22 * sd, WATER_Y + 0.06, c.pos.z + fz2 * 1.15 - fx2 * 0.22 * sd, 0xe6f0f4, 0.18, 0.4, 1.6, 0.6); }
  }
  a.sstP = c.inWater ? sst : undefined;
  // ----- 총 -----
  let gun = r.gunObj, gunVis = !!gun && hasGun && busy < 0.5 && a.chute < 0.3 && a.fall < 0.3 && c.equipT <= 0.25;
  r.gunMount.visible = gunVis;
  let A = null;
  if (gun && gunVis) {
    const near = c.isPlayer || camD < 45;
    if (near && (c.rl || c.cycle || c.slideKick > 0 || (c.weapon && c.weapon.mag === 0))) { A = weaponAnim(c, gun.userData.meta); if (c.rl) GunSkin.rlMo(gun, A, c); applyParts(gun, A); gun.userData.posed = true; }
    else { if (gun.userData.posed) { applyParts(gun, weaponAnim({ rl: null, cycle: null, weapon: c.weapon, slideKick: 0 }, gun.userData.meta)); gun.userData.posed = false; } A = weaponAnim({ rl: null, cycle: null, weapon: c.weapon, slideKick: 0, fireCd: 0 }, gun.userData.meta); if (gun.userData.meta.openBolt) applyParts(gun, A); }
    const aimYaw = c.isPlayer || c.aiming || c.combatFacing || c.fireHold ? c.yaw : c.bodyYaw;
    const wL = armed * (1 - Math.max(a.fall, a.chute));
    const gq = placeGun(c, r, a, aimYaw, pitch, A, a.prone > 0.5 ? a.prone : 0, wL);
    if (a.dep > 0.01) depHands(c, A, gun.userData.meta, a.dep);   // v31.1 땅에 놓은 박격포: 두 손이 관을 잡음
    // 손 → 총 (anchor = 손바닥 가운데)
    if (wL > 0.01) handsOnGun(r, gun, A, gq, wL, fine, a.ready, a.prone);
  }
  // ----- 손 동작 (IK): 줍기·회복·투척·넘기·오르기·부활·스카이다이빙·낙하산·무기 꺼내기 -----
  const ik = (Ar, wpos, pole, q, w, fing) => { if (w <= 0.01) return; Ar.clav.updateMatrixWorld(true); armIK(Ar, wpos, pole, q, w); if (fine && fing) setFingers(Ar, FING[fing], w); };
  // 주먹: 가드(두 주먹을 턱 앞, 팔꿈치는 아래로 모음) → 지르기(한 팔을 조준 방향으로 뻗고 어깨를 틀어 넣음) → 복귀
  const gw = a.guard * (1 - busy) * (1 - a.prone) * (1 - Math.max(a.fall, a.chute, a.swim, a.air)) * (1 - a.knock);
  if (gw > 0.01) {
    const ext = pu ? punchExt(pu.t) : 0, cp = Math.cos(pitch);
    if (pu) { r.spine.rotation.y -= pu.side * 0.3 * ext * gw; r.chest.rotation.y -= pu.side * 0.14 * ext * gw; r.root.updateMatrixWorld(true); }
    _fv3.set(Math.sin(c.yaw) * cp, Math.sin(pitch), Math.cos(c.yaw) * cp);   // 조준 방향(월드)
    for (const Ar of [r.armL, r.armR]) {
      const s = Ar.side, e = pu && pu.side === s ? ext : 0;
      // 손 방향 (chestDir가 _t3·_t4를 덮어쓰므로 위치보다 먼저): 가드 = 주먹 마디가 위·앞, 손바닥은 안쪽 / 지르기 = 마디가 앞, 손바닥은 아래로 비틀어
      handQuat(_fq1, chestDir(r, -s * 0.05, 0.75, 0.6, _fv1), chestDir(r, -s, 0, -0.3, _fv2), s);
      if (e > 0) {
        chestDir(r, -s * 0.3, 0.04, 0, _fv1).add(_fv3).normalize();                          // 지르는 방향: 조준 방향 + 몸 가운데 쪽으로 조금
        handQuat(_fq2, _fv1, chestDir(r, -s * 0.35, -1, 0, _fv2), s); _fq1.slerp(_fq2, e);
      }
      chestPt(r, s * 0.13, 0.21, 0.23, _t1);                                                 // 가드: 턱 앞
      if (e > 0) { _t2.setFromMatrixPosition(Ar.sh.matrixWorld).addScaledVector(_fv1, (UA + FA) * 0.95); _t1.lerp(_t2, e); }   // 어깨에서 팔을 거의 다 펴서
      chestPt(r, s * lerp(0.3, 0.45, e), lerp(-0.32, -0.15, e), lerp(0.12, 0.05, e), _t3);   // 팔꿈치: 아래로 (지를 때는 옆으로 조금)
      ik(Ar, _t1, _t3, _fq1, gw, null); if (fine) setFist(Ar, gw);
    }
  }
  // 줍기: 오른손을 발 앞 바닥으로
  if (pk > 0.01) {
    _t1.set(c.pos.x + Math.sin(c.bodyYaw) * 0.45 - Math.cos(c.bodyYaw) * 0.12, c.pos.y + (a.prone > 0.5 ? 0.1 : 0.12), c.pos.z + Math.cos(c.bodyYaw) * 0.45 + Math.sin(c.bodyYaw) * 0.12);
    if (a.prone > 0.5) bodyPt(r, -0.2, 1.75, 0.1, _t1);
    chestPt(r, -0.5, -0.2, 0.1, _t3); handQuat(_hq, _t4.set(Math.sin(c.bodyYaw), -1, Math.cos(c.bodyYaw)), _t5.set(0, -1, 0), -1);
    ik(r.armR, _t1, _t3, _hq, pk, pk > 0.6 ? 'hold' : 'open');
  }
  // 회복
  if (a.heal > 0.01 && c.alive) {
    const id = a.healId, hu = c.heal ? 1 - c.heal.t / c.heal.total : 1, w = a.heal;
    if (id === 'bandage') {
      // 왼팔을 배 앞에 가로로, 오른손이 그 둘레를 감는다
      chestPt(r, 0.06, -0.14, 0.27, _t1); chestPt(r, 0.5, -0.3, 0.0, _t3); handQuat(_hq, chestDir(r, -1, 0, 0.3, _t4), chestDir(r, 0, -1, 0, _t5), 1);
      ik(r.armL, _t1, _t3, _hq, w, 'relax');
      const an = T * 8.5; chestPt(r, -0.02 + Math.cos(an) * 0.055, -0.12 + Math.sin(an) * 0.05, 0.27 + Math.sin(an) * 0.02, _t1); chestPt(r, -0.45, -0.3, -0.05, _t3);
      handQuat(_hq, chestDir(r, 0.6, -0.2, 0.6, _t4), chestDir(r, 0.2, 0.3 * Math.sin(an), -1, _t5), -1);
      ik(r.armR, _t1, _t3, _hq, w, 'hold');
    } else if (id === 'drink' || id === 'pills') {
      // 드링크: 캔을 입에 대고 마신다 · 진통제(v22): 병을 흔들어(앞 20%) 입에 털어 넣는다
      const pl = id === 'pills', up = pl ? sstep(0.25, 0.4, hu) * (1 - sstep(0.62, 0.8, hu)) : sstep(0, 0.22, hu) * (1 - sstep(0.88, 1, hu));
      r.neck.rotation.x -= 0.25 * up * w; r.head.rotation.x -= 0.3 * up * w; r.root.updateMatrixWorld(true);
      _t1.set(-0.025, -0.09, 0.115).applyMatrix4(r.head.matrixWorld); chestPt(r, -0.12, -0.08, 0.3, _t2); _t1.lerp(_t2, 1 - up);
      if (pl && hu < 0.25) _t1.y += Math.sin(T * 26) * 0.02 * w;   // 약병 흔들기
      chestPt(r, -0.4, -0.25, -0.1, _t3); handQuat(_hq, chestDir(r, 0.95, 0.1, 0.25, _t4), chestDir(r, 0, 0, -1, _t5), -1);
      ik(r.armR, _t1, _t3, _hq, w, 'hold');
      chestPt(r, 0.14, -0.4, 0.06, _t1); chestPt(r, 0.5, -0.3, -0.1, _t3); ik(r.armL, _t1, _t3, null, w * 0.6, 'relax');
    } else {
      // 구급상자·의료 키트: 왼손에 들고 오른손으로 처치
      chestPt(r, 0.07, -0.18, 0.28, _t1); chestPt(r, 0.5, -0.35, 0.0, _t3); handQuat(_hq, chestDir(r, -0.3, 0, 1, _t4), chestDir(r, 0, 1, 0, _t5), 1);
      ik(r.armL, _t1, _t3, _hq, w, 'hold');
      chestPt(r, -0.03 + Math.sin(T * 6) * 0.03, -0.1 + Math.cos(T * 7) * 0.02, 0.31, _t1); chestPt(r, -0.45, -0.3, 0, _t3);
      handQuat(_hq, chestDir(r, 0.3, -0.5, 0.8, _t4), chestDir(r, 0, -1, 0, _t5), -1);
      ik(r.armR, _t1, _t3, _hq, w, 'pinch');
    }
  }
  // v22 투척·근접 무기 (actPose 키프레임): 오른손 = 손 자리·방향, 왼손 = 균형(던질 땐 겨누는 손 → 당겨 붙임)
  //  투척: 가슴 앞에 쥠 → 핀을 뽑으면 머리 뒤로 크게 젖히고 왼팔로 겨눔 → 놓으면 어깨 위로 채찍처럼 휘둘러 몸 반대쪽 아래까지
  if (act && act.w > 0.01) {
    const v = act.v, w = act.w, thr = act.kind === 'throw';
    r.root.updateMatrixWorld(true);
    if (thr) handQuat(_hq, chestDir(r, v[3], v[4], v[5], _t4), chestDir(r, v[6], v[7], v[8], _t5), -1);
    else bladeQuat(_hq, chestDir(r, v[3], v[4], v[5], _t4), chestDir(r, v[6], v[7], v[8], _t5));
    chestPt(r, v[0], v[1], v[2], _t1); _t2.copy(PALM.R).applyQuaternion(_hq); _t1.sub(_t2);
    chestPt(r, v[16], v[17], v[18], _t3);
    ik(r.armR, _t1, _t3, _hq, w, thr ? (act.thr > 0.3 ? 'open' : 'hold') : null);
    if (!thr && act.ka) KAnim.fingers3(c, r.armR, w);   // 카람빗은 검지 뼈 위치로 칼을 놓으므로 멀어도 손가락을 늘 맞춤
    else if (!thr && fine) setFist(r.armR, w);   // v23 나비 나이프·카람빗: 동작마다 손가락(받기·검지 펴기·엄지로 걸쇠)
    chestPt(r, v[13], v[14], v[15], _t1); chestPt(r, 0.55, -0.3, thr ? 0 : -0.05, _t3);
    ik(r.armL, _t1, _t3, null, w * (thr ? 1 : 0.85), thr ? (a.wind > 0.5 || (act.thr > 0 && act.thr < 0.3) ? 'open' : 'pinch') : 'fist');
    // 휘두르기 자국: 날 끝·뿌리 (휘두르는 구간만 · 가까이)
    const s2 = act.sw;
    if (s2 && G.scene && !(c.isPlayer && VM.active) && (c.isPlayer || camD < 28) && !KAnim.trail3(c, r, s2)) {   // v23 나비 나이프·카람빗은 실제 날 끝(부품 자리)에서
      const D = ITEMS[s2.id], u = s2.t;
      if (u > D.wind * 0.85 && u < D.wind + D.strike * 1.35) {
        r.armR.hold.updateWorldMatrix(true, false);
        const sk2 = MeleeSkin.ofChar(c, s2.id);   // v23 근접 무기 스킨: 날 길이·자국 색
        _t4.set(0, 0, MeleeSkin.tip(s2.id, sk2)).applyMatrix4(r.armR.hold.matrixWorld); _t5.set(0, 0, 0.08).applyMatrix4(r.armR.hold.matrixWorld);
        FX.trail('c' + c.id, G.scene, _t4, _t5, MeleeSkin.trail(s2.id, sk2));
      }
    }
  }
  // 넘기: 왼손을 장애물 위에 짚음 / 오르기: 두 손으로 턱을 잡고 끌어올림
  if (V) {
    const fx = V.dx, fz = V.dz, px = fz, pz = -fx, edge = V.d0 !== undefined ? V.d0 + 0.06 : 0.55;   // px,pz: 왼쪽
    if (climb) {
      const hw = Math.min(1, vk * 2.5) * (1 - sstep(0.82, 1, vu));
      for (const Ar of [r.armL, r.armR]) {
        const s = Ar.side;
        _t1.set(V.x0 + fx * edge + px * s * 0.2, V.top + 0.03, V.z0 + fz * edge + pz * s * 0.2);
        _t3.set(_t1.x - fx * 0.3 + px * s * 0.4, _t1.y - 0.4, _t1.z - fz * 0.3 + pz * s * 0.4);
        handQuat(_hq, _t4.set(fx, -0.3, fz), _t5.set(0, -1, 0), s); _t1.y += 0.012;
        ik(Ar, _t1, _t3, _hq, hw, 'claw');
      }
    } else {
      const hw = sstep(0.05, 0.25, vu) * (1 - sstep(0.55, 0.75, vu));
      _t1.set(V.x0 + fx * edge + px * 0.12, V.top + 0.035, V.z0 + fz * edge + pz * 0.12);
      _t3.set(_t1.x + px * 0.4 - fx * 0.2, _t1.y + 0.1, _t1.z + pz * 0.4 - fz * 0.2);
      handQuat(_hq, _t4.set(fx + px * 0.3, 0, fz + pz * 0.3), _t5.set(0, -1, 0), 1);
      ik(r.armL, _t1, _t3, _hq, hw, 'flat');
    }
  }
  // 구르기: 팔을 몸에 붙임
  if (rk > 0.01) for (const Ar of [r.armL, r.armR]) { Ar.sh.quaternion.slerp(_qa.setFromEuler(_eu.set(-1.6, 0, Ar.side * 0.2)), rk); Ar.el.quaternion.slerp(qx(_qb, -2.0), rk); if (fine) setFingers(Ar, FING.fist, rk); }
  // 부활: 무릎 꿇고 두 손으로 동료 가슴을 누름
  if (a.rev > 0.01 && rv) {
    rv.chest(_t1);
    for (const Ar of [r.armL, r.armR]) {
      const s = Ar.side; _t2.set(_t1.x + Math.cos(c.bodyYaw) * s * 0.06, _t1.y + 0.06 + Math.sin(T * 7 + s) * 0.02 * (Math.sin(T * 1.3) > 0 ? 1 : 0), _t1.z - Math.sin(c.bodyYaw) * s * 0.06);
      chestPt(r, s * 0.5, -0.2, 0, _t3); handQuat(_hq, _t4.set(Math.sin(c.bodyYaw), -0.6, Math.cos(c.bodyYaw)), _t5.set(0, -1, 0), s);
      ik(Ar, _t2, _t3, _hq, a.rev, 'flat');
    }
  }
  // 기절: 왼손으로 배를 감싸고 오른팔로 기어감
  if (a.knock > 0.01 && c.alive && a.prone > 0.5) { chestPt(r, 0.02, -0.16, 0.16, _t1); chestPt(r, 0.5, -0.1, 0.2, _t3); ik(r.armL, _t1, _t3, null, a.knock * 0.85, 'claw'); }
  // 스카이다이빙: 박스 자세(팔을 W자로 벌림) → 급강하는 팔을 뒤로
  if (a.fall > 0.01) {
    const dv = clamp((-c.vel.y - 36) / 12, 0, 1), turn = clamp(lvx * 0.6, -1, 1) * clamp(sp / 8, 0, 1);
    for (const Ar of [r.armL, r.armR]) {
      const s = Ar.side, tw = 1 + turn * s * 0.25;
      _t1.set(s * lerp(0.47 * tw, 0.3, dv), lerp(1.66, 0.95, dv), lerp(0.02, -0.12, dv)); bodyPt(r, _t1.x, _t1.y, _t1.z, _t1);
      bodyPt(r, s * 0.7, lerp(1.25, 1.05, dv), lerp(0.05, -0.2, dv), _t3);
      handQuat(_hq, bodyDir(r, s * 0.1, 1, lerp(0.3, -0.2, dv), _t4), bodyDir(r, 0, 0, 1, _t5), s);
      ik(Ar, _t1, _t3, _hq, a.fall, 'open');
      if (dv > 0.01) Ar.hand.quaternion.slerp(_qh.identity(), dv);   // 급강하: 손을 아래팔과 일직선으로 (박스 자세 손 방향 그대로면 엉덩이 옆 손목이 뒤로 접힌다)
    }
    r.neck.rotation.x = lerp(r.neck.rotation.x, -0.75, a.fall); r.head.rotation.x = lerp(r.head.rotation.x, -0.45, a.fall);
  }
  // 낙하산: 머리 위 조종줄 손잡이 — 당기는 쪽으로 회전, 둘 다 당기면 감속
  if (a.chute > 0.01) {
    const dvz = clamp((-c.vel.y - 5.2) / 2.2, -1, 1), turn = clamp(lvx * 0.5, -1, 1);
    for (const Ar of [r.armL, r.armR]) {
      const s = Ar.side, pull = clamp(Math.max(0, -dvz) * 0.8 + Math.max(0, turn * s) * 0.9, 0, 1);
      bodyPt(r, s * lerp(0.2, 0.27, pull), lerp(1.86 + Math.max(0, dvz) * 0.06, 1.38, pull), lerp(0.04, 0.12, pull), _t1);
      bodyPt(r, s * 0.6, lerp(1.6, 1.2, pull), -0.1, _t3);
      handQuat(_hq, bodyDir(r, 0, 1, 0.1, _t4), bodyDir(r, -s, 0, 0.3, _t5), s);
      const wp = ik(Ar, _t1, _t3, _hq, a.chute, 'fist');
      if (s > 0) _pl.copy(_t1); else _pr.copy(_t1);
    }
  }
  // 무기 꺼내기(등 뒤로 손을 뻗었다 내림)
  if (hasGun && c.equipT > 0 && c.alive && busy < 0.3 && a.fall < 0.1 && a.chute < 0.1) {
    const e = clamp(c.equipT / 0.6, 0, 1), w = Math.sin(Math.PI * e) * (1 - a.prone);
    chestPt(r, -0.16, 0.32, -0.12, _t1); chestPt(r, -0.5, 0.3, 0.1, _t3); ik(r.armR, _t1, _t3, null, w, 'claw');
  }
  // v22 근접 무기 꺼내기: 허리(프라이팬은 오른쪽 뒤)로 손을 뻗었다 올림
  if (md && c.equipT > 0 && c.alive && busy < 0.3 && a.fall < 0.1 && a.chute < 0.1 && !KAnim.on(c)) {   // v23 나비 나이프·카람빗은 꺼내는 동작이 따로(09_player_mskin.js)
    const e = clamp(c.equipT / 0.35, 0, 1), w = Math.sin(Math.PI * e) * (1 - a.prone), bk = ITEMS[md].style === 'bash';
    chestPt(r, bk ? -0.16 : 0.1, -0.44, bk ? -0.14 : 0.02, _t1); chestPt(r, -0.5, -0.2, 0.1, _t3); ik(r.armR, _t1, _t3, null, w, 'claw');
  }
  // ----- 손에 든 물건 -----
  const near = c.isPlayer || camD < 40;
  if (near) {
    const hid = a.heal > 0.3 ? a.healId : null, nid = a.nade > 0.3 && (c.throwAnim <= 0 || c.throwAnim > THROW_ANIM * (1 - 0.28)) ? (a.nadeId || 'frag') : null;
    const mid = !nid && !hid && md && a.mel > 0.3 ? md : null;   // v22 근접 무기는 오른손에
    setHeld(c, nid || (hid === 'bandage' || hid === 'drink' || hid === 'pills' ? hid : null) || mid, !nid && (hid === 'firstaid' || hid === 'medkit') ? hid : null);
    { const sh = c.alive && c.inv.melee && !mid ? c.inv.melee : null; setSheath(r, sh, sh ? MeleeSkin.ofChar(c, sh) : null); }   // 손에 없으면 허리에 (스킨 모양 그대로)
    if (mid) KAnim.tppApply(c, r);   // v23 나비 나이프·카람빗: 손에 든 모델의 부품(날·손잡이·걸쇠 / 검지 둘레 회전)을 매 프레임
    else if (nid || hid) IAnim.tppApply(c, r, nid, hid);   // v26 투척·회복 스킨: 손에 든 모델의 부품(뚜껑·핀·패드)을 회복·핀 진행에 맞춰
  } else if (r.heldKey && r.heldKey !== '|') setHeld(c, null, null);
  // ----- 낙하산 -----
  r.chute.visible = a.chute > 0.05; r.chute.scale.set(Math.max(0.05, a.chute), Math.max(0.05, Math.min(1, a.chute * 1.3)), Math.max(0.05, a.chute));
  if (r.chute.visible) {
    r.chute.rotation.set(0, 0, clamp(lvx * 0.25, -0.3, 0.3) * clamp(sp / 4, 0, 1));
    const br = r.chute.userData.brakes;
    if (br && a.chute > 0.5) {
      r.root.updateMatrixWorld(true); _mi.copy(r.root.matrixWorld).invert();
      const P = br.geometry.attributes.position, tl = r.chute.userData.tipL, tr = r.chute.userData.tipR;
      r.armL.hand.getWorldPosition(_t1).applyMatrix4(_mi); r.armR.hand.getWorldPosition(_t2).applyMatrix4(_mi);
      P.setXYZ(0, tl[0], tl[1], tl[2]); P.setXYZ(1, _t1.x, _t1.y + 0.08, _t1.z); P.setXYZ(2, tr[0], tr[1], tr[2]); P.setXYZ(3, _t2.x, _t2.y + 0.08, _t2.z); P.needsUpdate = true;
      br.visible = true;
    } else if (br) br.visible = false;
  }
}
function smoothstep01(t) { return t * t * (3 - 2 * t); }

// ---------- 탑승 자세 (08_vehicle.js의 Veh.animateRider가 부름) ----------
//  운전: 두 손을 핸들(차) / 손잡이(오토바이) / 고삐(말)에. 동승자: 총을 들고 조준 방향으로 상체를 돌림
const WHEEL = { sedan: [0.4, 0.98, 0.42, -0.45, 0.17], buggy: [0.38, 0.97, 0.42, 0.25, 0.155], coupe: [0.4, 0.87, 0.12, -0.45, 0.17], pickup: [0.42, 1.24, 0.72, -0.5, 0.18], uaz: [0.42, 1.27, 0.4, 0.4, 0.19], brdm: [0.45, 1.3, 1.02, -0.7, 0.2] };
// v41.5 스킨이 정하는 탑승 자리 (VSKINS[id].seats 좌석 · wheel 핸들 고리 · hb 피격 상자 — 예: 낮게 앉는 ARDENTE RS) · 없으면 차종 값 그대로
const vRide = (v, k) => { const s = v && v.skin && VSKINS[v.skin]; return s ? s[k] : undefined; };
const vSeats = (v) => vRide(v, 'seats') || v.T.seats;
const _lw = new THREE.Vector3(), _lq = new THREE.Quaternion();
function poseRider(c, v, dt) {
  if (v.T.pose === 'bike') return poseBike(c, v, dt);   // 초대규모 2부 자전거 (04_motion_bike.js)
  const r = c.rig, a = c.anim, T = v.T, pose = T.pose, Tm = G.time || 0;
  resetPose(r);
  r.root.rotation.order = 'YXZ'; r.root.position.copy(c.pos); r.root.rotation.set(-v.pitch, v.yaw, v.roll + v.lean);
  r.chute.visible = false;
  a.speed = 0; a.crouch = 0; a.prone = 0; a.fall = 0; a.chute = 0; a.land = 0; a.air = 0;
  // 말: 걸음걸이가 정한 탄 사람 오르내림(v.rBob — 경속보 · 습보에서 엉덩이 띄움) · 숙임(v.rLean) — 08_vehicle_horse.js
  const bob = pose === 'horse' ? (v.rBob !== undefined ? v.rBob : Math.sin(v.phase * 2) * 0.03 * clamp(Math.abs(v.f) / 6, 0, 1)) : 0;
  const st = v.steer, seat = vSeats(v)[c.seat || 0] || T.seat, sx = seat[0], sy0 = seat[1] - 0.9, sz = seat[2];
  // 초대규모 2부 오토바이: 모델이 준 자세 점(rig — 손잡이·발판·상체 숙임 · hip 엉덩이 높이 보정(낮은 크루저 시트), 05_models_veh_moto.js)
  const rig = pose === 'moto' && v.P && v.P.rig;
  r.hips.position.y = 0.95 + bob + (rig && rig.hip || 0);
  // 동승석 사격(v20): 조준하거나 쏘면 창 쪽으로 옮겨 앉아 상체를 창밖으로 내민다 (08_vehicle.js syncRider 가 자리를 옮김)
  //  — 머리·상체가 밖으로 나와 맞을 수도 있다. 픽업 적재함은 이미 바깥이라 조금만
  const wantLean = pose === 'car' && c.seat > 0 && c.weapon && c.equipT <= 0 && c.aiming;   // 조준 상태는 같이 하기로 전해지므로 모든 기기에서 같은 자리
  c.leanK = clamp((c.leanK || 0) + (wantLean ? dt * 5 : -dt * 3.5), 0, 1);
  const lk = c.leanK > 0 ? smoothstep01(c.leanK) * (v.type === 'pickup' && c.seat >= 2 ? 0.4 : 1) : 0, lside = seat[0] < 0 ? -1 : 1;
  if (lk) r.hips.rotation.y = -lside * 0.9 * lk;   // 창틀에 걸터앉듯 엉덩이를 돌려 다리는 차 안쪽으로
  for (const L of [r.legL, r.legR]) {
    const s = L.side;
    if (pose === 'car') { const bed = v.type === 'pickup' && (c.seat || 0) >= 2, lw = !bed && seat[1] < 0.6; L.hip.rotation.set(bed ? -1.86 : lw ? -1.88 : -1.42, 0, s * (bed || lw ? 0.12 : 0.08)); L.knee.rotation.x = bed ? 0.7 : lw ? 0.9 : 1.25; L.foot.rotation.x = bed ? 0.1 : lw ? 0.75 : -0.25; }   // 새 픽업 적재함(낮은 벤치): 다리를 앞으로 뻗음 · 낮은 좌석(세단): 무릎을 세워 발을 차 바닥에 (정강이·발이 바닥/차 밑으로 나오지 않게)
    else if (pose === 'moto') { L.hip.rotation.set(-1.0, 0, s * 0.3); L.knee.rotation.x = 1.55; L.foot.rotation.x = 0.1; }
    else if (v.P.skel) { L.hip.rotation.set(-0.871, s * 0.359, s * 0.727); L.knee.rotation.x = 0.967; L.foot.rotation.set(-0.18, -s * 0.583, 0); }   // 뼈대 말: 무릎은 안장날개 뒤 · 발 앞꿈치는 등자 (발끝 조금 바깥 · 뒤꿈치 내림)
    else { L.hip.rotation.set(-0.45, 0, s * 0.5); L.knee.rotation.x = 0.95; L.foot.rotation.x = 0.35; }
  }
  const mLean = rig ? (c.seat > 0 ? (rig.plean !== undefined ? rig.plean : 0.12) : rig.lean) : 0.4;   // 오토바이 상체 숙임 (동승자는 조금만)
  r.spine.rotation.set(pose === 'moto' ? mLean : pose === 'horse' ? 0.12 + bob * 2 + (v.rLean || 0) : -0.08, 0, 0);
  const look = c.isPlayer ? clamp(angleDiff(v.yaw, c.yaw), -1.1, 1.1) : 0;
  r.neck.rotation.set(pose === 'moto' ? -mLean * 0.85 : -0.05, look * 0.5, 0); r.head.rotation.set(0, look * 0.5, 0);
  a.flinch = Math.max(0, a.flinch - dt * 5); r.spine.rotation.z = a.flinch * 0.25 * a.flinchDir;
  const shoot = c.seat > 0 && c.weapon && c.equipT <= 0 && r.gunObj;
  if (shoot) { const tw = clamp(angleDiff(v.yaw, c.yaw), -2.7, 2.7); r.spine.rotation.set(-(c.pitch || 0) * 0.3 + (pose === 'moto' ? 0.15 : 0), tw * 0.6 - r.hips.rotation.y, 0); r.chest.rotation.y = tw * 0.25; r.neck.rotation.set(-(c.pitch || 0) * 0.3, tw * 0.15, 0);
    if (lk) { _lw.set(lside, 0, 0).applyAxisAngle(AX_Y, -r.hips.rotation.y); _lq.setFromAxisAngle(_lw.crossVectors(AX_Y, _lw).normalize(), 0.55 * lk); r.spine.quaternion.premultiply(_lq); }   // 상체를 창 쪽으로 기울여 밖으로
  }
  r.root.updateMatrixWorld(true);
  if (rig && rig.peg) {   // 발을 발판에 (다리 IK): 운전자 peg · 동승자 ppeg (차량 좌표 +x 쪽) — 발목은 발판 위·조금 뒤, 무릎은 앞·바깥
    const pg = c.seat > 0 && rig.ppeg ? rig.ppeg : rig.peg; r.root.matrixWorld.decompose(_t4, _qg, _t5);
    for (const L of [r.legL, r.legR]) {
      const s = L.side; _t1.set(s * pg[0] - sx, pg[1] + 0.075 - sy0, pg[2] - 0.045 - sz).applyMatrix4(r.root.matrixWorld);
      _fw.set(s * (rig.knee || 0.3), 0.1, 1).applyQuaternion(_qg); _hq.copy(_qg).multiply(_lq.setFromAxisAngle(AX_Y, s * 0.15)); legIK(L, _t1, _fw, _hq, 1);
    }
  }
  for (const A of [r.armL, r.armR]) { A.sh.rotation.set(-0.4, 0, A.side * 0.1); A.el.rotation.x = -0.8; setFingers(A, FING.relax); }
  r.gunMount.visible = !!shoot;
  if (shoot) {
    a.ready = 1; a.sprint = 0; a.carry = 0;
    const gun = r.gunObj, A = weaponAnim({ rl: c.rl, cycle: c.cycle, weapon: c.weapon, slideKick: c.slideKick || 0, fireCd: c.fireCd || 0 }, gun.userData.meta);
    const gq = placeGun(c, r, a, c.yaw, clamp(c.pitch || 0, -1, 1), A, 0, 1, 0.55);
    handsOnGun(r, gun, A, gq, 1, true, 1, 0);
    return;
  }
  if (c.seat > 0) return;   // 맨손 동승자: 팔을 무릎 위에
  // 운전자: 손을 핸들에
  for (const A of [r.armL, r.armR]) {
    const s = A.side;
    if (pose === 'car') {
      const W = vRide(v, 'wheel') || WHEEL[v.type] || WHEEL.sedan, ang = (s > 0 ? 0.55 : Math.PI - 0.55) + st * 0.9;
      _t1.set(Math.cos(ang) * W[4], Math.sin(ang) * W[4], 0).applyAxisAngle(AX_X, W[3]).add(_t2.set(W[0] - sx, W[1] - sy0, W[2] - sz - 0.01));
      _t1.applyMatrix4(r.root.matrixWorld);
      bodyPt(r, s * 0.45, 1.05, 0.1, _t3); r.root.matrixWorld.decompose(_t4, _qg, _t5);
      handQuat(_hq, _t4.set(-s * 0.3, 0.6, 0.75).applyQuaternion(_qg), _t5.set(-s * 0.2, -0.3, 0.9).applyQuaternion(_qg), s);
      A.clav.updateMatrixWorld(true); armIK(A, _t1, _t3, _hq, 1); setFingers(A, FING.wheel);
    } else if (pose === 'moto') {
      const ang = -st * (T.steerMax || 0.5);
      // rig: 손잡이(조향 축 좌표)를 조향각 → 축 기울기 순으로 돌려 차량 좌표로 + 손목 자리(hand)
      if (rig) { const g = rig.grip, h = rig.hand || [0, 0, 0], pv = rig.pivot; _t1.set(s * g[0], g[1], g[2]).applyAxisAngle(AX_Y, ang).applyAxisAngle(AX_X, -(rig.rake || 0)).add(_t2.set(pv[0] - sx + s * h[0], pv[1] - sy0 + h[1], pv[2] - sz + h[2])).applyMatrix4(r.root.matrixWorld); }
      else _t1.set(s * 0.31, 0.17, -0.1).applyAxisAngle(AX_Y, ang).add(_t2.set(0 - sx, 0.98 - sy0, 0.52 - sz)).applyMatrix4(r.root.matrixWorld);
      bodyPt(r, s * 0.5, 1.1, -0.1, _t3); r.root.matrixWorld.decompose(_t4, _qg, _t5);
      handQuat(_hq, _t4.set(-s * 1, -0.2, 0.3).applyQuaternion(_qg), _t5.set(0, -1, 0.2).applyQuaternion(_qg), s);
      A.clav.updateMatrixWorld(true); armIK(A, _t1, _t3, _hq, 1); setFingers(A, FING.wheel);
    } else {
      // 말: 안장 앞 고삐 — 뼈대 말은 고삐 끝 뼈 자리(v.hRein · 말 몸 좌표)를 몸 앞뒤 흔들림까지 따라 탄 사람 기준으로
      const H = v.hRein;
      if (H) _t1.set(s * H[0], H[1] - seat[1] + 0.9, H[2] - seat[2]).applyAxisAngle(AX_X, v.P.body.rotation.x).applyMatrix4(r.root.matrixWorld);
      else _t1.set(s * 0.1, 1.28 + bob, 0.38).applyMatrix4(r.root.matrixWorld);
      bodyPt(r, s * 0.45, 1.0, 0, _t3);
      r.root.matrixWorld.decompose(_t4, _qg, _t5); handQuat(_hq, _t4.set(-s * 0.6, 0.2, 0.75).applyQuaternion(_qg), _t5.set(0, -0.6, -0.8).applyQuaternion(_qg), s);
      A.clav.updateMatrixWorld(true); armIK(A, _t1, _t3, _hq, 1); setFingers(A, FING.fist);
    }
  }
}
