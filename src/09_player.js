// ============================================================
// 09_player.js — 입력(키보드·마우스·터치), 카메라(3인칭/1인칭, 충돌), 플레이어 조작
// ============================================================
const Input = {
  keys: {}, fire: false, aim: false, aimToggle: false, lookX: 0, lookY: 0, locked: false, lockFailed: false,
  breath: false,   // 모바일 「숨 참기」 버튼 (PC 는 Shift)
  move: { x: 0, z: 0 }, touchSprint: false, edge: new Set(), mouseBtns: 0,
  press(a) { this.edge.add(a); if (a === 'ping') this.pingQ.push(performance.now() / 1000); }, // 핑은 누른 시각을 쌓아 둔다(두 번 누르기 판정)
  pingQ: [],
  consume(a) { if (this.edge.has(a)) { this.edge.delete(a); return true; } return false; },
  reset() { this.pingQ.length = 0; this.pingDown = false; this.keys = {}; this.fire = false; this.aim = false; this.move.x = this.move.z = 0; this.edge.clear(); this.lookX = this.lookY = 0; this.touchSprint = false; this.breath = false; },
};
const KEYMAP = { Space: 'jump', KeyC: 'crouch', KeyZ: 'prone', Tab: 'inventory', KeyI: 'inventory', KeyM: 'map', KeyF: 'interact', Escape: 'pause', KeyR: 'reload', Digit1: 'w1', Digit2: 'w2', Digit3: 'w3', Digit4: 'w4', KeyX: 'holster', KeyG: 'throw', KeyT: 'throwSwap', KeyH: 'heal', KeyJ: 'drink', KeyV: 'view', KeyP: 'pause', KeyB: 'fireMode', KeyY: 'ping', KeyN: 'inspect' };   // Q·E 는 기울이기(누르는 동안) — 핑은 Y
const INSPECT_DUR = 2.4;   // 총 살펴보기 길이(초)

function setupInput(canvas) {
  const inGame = () => G.state === 'play' && !G.paused && !HUD.modalOpen();
  // v31.1 설치한 박격포: 휠 = 거리 · v45 주변 물건이 둘 이상이면 줍기 목록에서 고르기 · 아니면 무기 바꾸기
  let whA = 0, whT = 0;
  window.addEventListener('wheel', (e) => {
    const p = G.player; if (!inGame() || !p) return; if (p.mdep) { Mortar.wheel(e.deltaY); return; }
    if (!Input.locked && !Input.lockFailed) return; const t = performance.now(); if (t - whT > 220) whA = 0; whA += Math.sign(e.deltaY) * Math.min(120, Math.abs(e.deltaY) || 0); if (Math.abs(whA) < 60 || t - whT < 70) return;
    const k = whA > 0 ? 1 : -1; whA = 0; whT = t; if (p.veh || p.knocked || p.mode !== 'ground' || p.dance) return;
    if (!HUD.focusMove(k)) Input.press(k > 0 ? 'weaponCycle' : 'weaponBack');
  }, { passive: true });
  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
    // 경기 중 문자 (10_chat.js): Enter 로 입력창 — 받을 파티원·관전자가 있을 때만
    if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !e.repeat && inGame() && Chat.openBox()) { e.preventDefault(); return; }
    Input.keys[e.code] = true;
    const a = KEYMAP[e.code];
    if (e.code === 'Tab') e.preventDefault();
    if (a === 'pause' && G.paused && !$('pausePanel').hidden && $('settingsPanel').hidden) { G.pause(false); return; }
    if (e.code === 'Escape' && !$('acctPanel').hidden) { Cloud.close(); return; }
    if (e.code === 'Escape' && !$('helpPanel').hidden) { $('helpPanel').hidden = true; return; }
    if (e.code === 'Escape' && !$('settingsPanel').hidden) { G.ui('closeSettings'); return; }
    if (e.code === 'Escape' && !$('matchCfgPanel').hidden) { G.ui('closeMatchCfg'); return; }
    if (e.code === 'Escape' && !$('mapPickPanel').hidden) { G.ui('closeMapPick'); return; }
    if (e.code === 'Escape' && !$('rankPanel').hidden) { G.ui('closeRanks'); return; }
    if (a && !e.repeat) Input.press(a);
    if (e.code === 'Space' && G.state === 'play') e.preventDefault();
  });
  window.addEventListener('keyup', (e) => { Input.keys[e.code] = false; });
  window.addEventListener('blur', () => Input.reset());
  // 마우스
  window.addEventListener('mousedown', (e) => {
    if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return;
    if (e.target !== canvas && e.target.id !== 'touchLayer') return;
    Audio.init();
    if (G.state !== 'play' || G.paused || HUD.modalOpen()) return;
    // 마우스 고정을 얻는 첫 클릭은 사격하지 않음
    if (!Input.locked && !Input.lockFailed) { requestLock(canvas); return; }
    Input.mouseBtns = e.buttons;
    if (e.button === 0) Input.fire = true;
    if (e.button === 2) Input.aim = true;
  });
  window.addEventListener('mouseup', (e) => { if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return; Input.mouseBtns = e.buttons; if (e.button === 0) Input.fire = false; if (e.button === 2) Input.aim = false; });
  window.addEventListener('contextmenu', (e) => { if (e.target === canvas || e.target.id === 'touchLayer') e.preventDefault(); });
  window.addEventListener('mousemove', (e) => {
    if (!inGame()) return;
    // 포인터 락이 안 되는 환경: 버튼을 누른 채 드래그로 시점 회전
    if (Input.locked || (Input.mouseBtns & 3)) { Input.lookX += e.movementX || 0; Input.lookY += (e.movementY || 0) * (SETTINGS.invertY ? -1 : 1); }
  });
  document.addEventListener('pointerlockchange', () => {
    const was = Input.locked; Input.locked = document.pointerLockElement === canvas;
    if (was && !Input.locked && G.state === 'play' && !G.paused && !HUD.modalOpen() && !G.suppressPause) { if (Chat.typing()) Chat.closeBox(); else G.pause(true); }   // 문자를 쓰다 Esc → 입력창만 닫음
    G.suppressPause = false;
  });
  document.addEventListener('pointerlockerror', () => { Input.lockFailed = true; HUD.toast('마우스 고정이 지원되지 않아 클릭한 채 드래그로 시점을 돌립니다', 'info'); });
}
function requestLock(canvas) {
  try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => { Input.lockFailed = true; }); } catch (e) { Input.lockFailed = true; }
}
function releaseLock() { if (document.pointerLockElement) { G.suppressPause = true; document.exitPointerLock(); } }

// ---------- 카메라 ----------
// ads: 0(허리 사격)~1(정조준). 정조준은 항상 눈 위치에서 조준경/가늠자를 통해 본다(3인칭이어도)
const Cam = { dist: 3.3, ads: 0, zoom: 1, si: null, recoilP: 0, kick: 0, kickRot: 0, swayT: 0, swayX: 0, swayY: 0, breath: 1, gasp: false, wasAds: false };
const VM = { scene: null, cam: null, root: null, pivot: null, tilt: null, gun: null, key: null, shellL: null, shellL2: null, roundR: null, dir: null, hemi: null, flashLight: null, active: false, arms: null, armsKey: null,
  // 장전 중 1인칭 총 위치·회전 보정: L = 왼손이 일하는 장전(탄창·탄띠·산탄), R = 오른손이 일하는 장전(볼트·클립·장전구)
  rp: { L: { x: 0.0, y: 0.02, z: 0.0, rx: -0.05, ry: -0.12, rz: 0.55 }, R: { x: 0.03, y: -0.04, z: 0.02, rx: 0.0, ry: 0.22, rz: 1.0 }, B: { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 } } };
const _cv = new THREE.Vector3(), _cf = new THREE.Vector3(), _cp = new THREE.Vector3(), _tp = new THREE.Vector3(), _hw = new THREE.Vector3(), _ew = new THREE.Vector3(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0);
function buildViewModel() {
  VM.scene = new THREE.Scene();
  VM.cam = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.01, 30);
  VM.hemi = new THREE.HemisphereLight(0xdfe8f0, 0x3a3428, 0.55); VM.scene.add(VM.hemi);
  VM.dir = new THREE.DirectionalLight(0xfff2da, 0.85); VM.scene.add(VM.dir); VM.scene.add(VM.dir.target);
  VM.flashLight = new THREE.PointLight(0xffb060, 0, 1.5, 2); VM.scene.add(VM.flashLight);
  VM.root = new THREE.Group(); VM.scene.add(VM.root);
  VM.pivot = new THREE.Group(); VM.pivot.rotation.y = Math.PI; VM.root.add(VM.pivot);
  VM.tilt = new THREE.Group(); VM.pivot.add(VM.tilt);
  VM.shellL = Models.casing('hull'); VM.shellL2 = Models.casing('hull'); VM.roundR = Models.casing('rnd762'); VM.roundKey = 'rnd762'; VM.tilt.add(VM.shellL); VM.tilt.add(VM.shellL2); VM.tilt.add(VM.roundR);
  VM.root.visible = false;
  KAnim.warmVM(VM.scene);   // v23 나비 나이프·카람빗 잔상 재질을 미리 (경기 시작 때 셰이더를 같이 만들어 둠)
}
// ---------- 1인칭 팔: 내 외형(창고 장착)으로 만든 팔 메시 + 뼈대, 손은 IK로 총·물건에 ----------
//  어깨는 화면 밖 아래(카메라 공간 VM_SH). 총이 길어도 손이 닿도록 팔 크기 ×1.1
const VM_SC = 1.15, VM_SH = new THREE.Vector3(0, -0.22, -0.19), _vq = new THREE.Quaternion(), _vs = new THREE.Vector3(), _vt = new THREE.Vector3(), _vp = new THREE.Vector3(), _vh = new THREE.Quaternion(), _vpole = new THREE.Vector3();
function vmArms() {
  // 초대규모 1부: 사실 몸(04_body_real.js)을 받았으면 그 팔 쪽(팔 · 손 · 소매 껍질)으로 — 예전 팔 피부·손·소매 관은 뺌 (받는 순간 다음 호출에서 바뀜)
  const lon = typeof RealBody !== 'undefined' && RealBody.on && RealBody.ready, look = Body.makeLook(SETTINGS.look, SETTINGS.body), key = Body.lookKey(look) + (lon ? '|real' : '');
  if (VM.armsKey === key && VM.arms) return VM.arms;
  if (VM.arms) { VM.root.remove(VM.arms.root); if (VM.arms.limb) VM.arms.limb.dispose(); }
  const I = Body.armsInstance(look), B = I.B, root = new THREE.Group();
  root.add(B.hips); root.add(I.mesh);
  let limb = null;
  if (lon) { try { limb = RealBody.make(I, look, { hi: I.mesh.geometry, arms: true }); } catch (e) { console.error(e); } }
  if (limb) { I.mesh.geometry = RealBody.cutBody(I.mesh.geometry, false, true); limb.setCulled(false); limb.setShadow(false); root.add(limb.mesh); } root.rotation.y = Math.PI; root.scale.setScalar(VM_SC);
  root.position.set(0, VM_SH.y - 1.421 * VM_SC, VM_SH.z);
  const arm = (k) => { const s = k === 'L' ? 1 : -1, hold = new THREE.Group(); hold.position.set(-s * 0.022, -0.072, 0.004); B['hand' + k].add(hold);
    return { clav: B['clav' + k], sh: B['sh' + k], el: B['el' + k], hand: B['hand' + k], thumb1: B['thumb1' + k], thumb2: B['thumb2' + k], idx1: B['idx1' + k], idx2: B['idx2' + k], fin1: B['fin1' + k], fin2: B['fin2' + k], hold, side: s, item: null }; };
  VM.arms = { root, B, list: I.list, mesh: I.mesh, limb, L: arm('L'), R: arm('R') };
  VM.root.add(root); VM.armsKey = key;
  return VM.arms;
}
// 1인칭 손에 든 물건 (skin: v23 근접 무기 스킨 — 모양이 바뀜)
function vmHeld(Ar, id, skin) {
  const key = id && skin ? id + '~' + skin : id;
  if (Ar.itemId === key) return; Ar.itemId = key;
  while (Ar.hold.children.length) Ar.hold.remove(Ar.hold.children[0]);
  if (!id) return;
  const o = heldModel(id, skin), P = HOLD_POSE[id] || [0, 0, 0, 0, 0, 0, 1];
  o.position.set(-Ar.side * P[0], P[1], P[2]); o.rotation.set(P[3], P[4], P[5]); o.scale.setScalar(P[6] / VM_SC);
  o.traverse((m) => { if (m.isMesh) m.castShadow = false; }); Ar.hold.add(o);
}
// 팔 하나를 카메라 공간 목표로: wpos = 손바닥 가운데, q = 손 방향(카메라 공간), pole = 팔꿈치 방향 점
function vmReach(Ar, wpos, q, pole, fing, slide) {
  _vt.copy(Ar.side > 0 ? PALM.L : PALM.R).multiplyScalar(VM_SC).applyQuaternion(q);
  _vp.copy(wpos).sub(_vt);
  Ar.clav.updateMatrixWorld(true);
  // 닿지 않으면(긴 총) 총열을 따라 몸 쪽으로 당김
  if (slide) { _vs.setFromMatrixPosition(Ar.sh.matrixWorld); const reach = (Body.LEN.upper + Body.LEN.fore) * VM_SC * 0.98; for (let it = 0; it < 3; it++) { const d = _vp.distanceTo(_vs); if (d <= reach) break; _vp.addScaledVector(slide, d - reach + 0.005); } }
  armIK(Ar, _vp, pole, q, 1, null, VM_SC);
  setFingers(Ar, fing);
}
function vmResetArms(R) {
  for (const b of R.list) b.quaternion.set(0, 0, 0, 1);
  for (const Ar of [R.L, R.R]) { const T = Body.REST['thumb1' + (Ar.side > 0 ? 'L' : 'R')]; Ar.thumb1.rotation.set(T[0], T[1], T[2]); }
  R.root.updateMatrixWorld(true);
}
// ---------- v23 1인칭 줍기 ----------
//  줍는 동안(pickT, 0.5초) 화면이 살짝 숙여지고, 손 하나가 화면 아래로 뻗어 내려가 펴진 손으로 집은 뒤 쥐고 돌아온다
//  총 = 총을 조금 내리고 왼손이 앞손잡이에서 떨어져 내려감 · 근접 무기·주먹 = 왼손 · 빈손 = 오른손이 화면 아래에서 올라와 집음
//  VM.pk = { u: 진행(0~1, 안 줍는 중 -1), w: 손이 내려간 정도, d: 화면 숙임 } — updateCamera 가 매 프레임 부드럽게 갱신
const _pkP = new THREE.Vector3(), _pkQ = new THREE.Quaternion(), _pkD = new THREE.Vector3(), _pkN = new THREE.Vector3(), _pkF = [0, 0, 0, 0, 0];
function pickTick(dt, p, on) {
  const S = VM.pk || (VM.pk = { u: -1, w: 0, d: 0 });
  const u = on && p.pickT > 0 ? clamp(1 - p.pickT / PICK_T, 0, 1) : -1;
  const tw = u >= 0 ? sstep(0, 0.32, u) * (1 - sstep(0.64, 1, u)) : 0, td = u >= 0 ? Math.sin(Math.PI * u) : 0;
  S.u = u; S.w = lerp(S.w, tw, clamp(dt * 18, 0, 1)); S.d = lerp(S.d, td, clamp(dt * 14, 0, 1));
  if (S.w < 1e-3) S.w = 0; if (S.d < 1e-3) S.d = 0;
  return S;
}
// 손 하나의 목표(pos·q·손가락)를 '바닥에서 집는 자리'로 섞는다 — 내려가는 동안 손을 펴고, 바닥에서 쥔 채 돌아옴. 섞은 손가락 배열을 돌려줌
function pickBlend(Ar, pos, q, fing, w, lift = 0) {
  const x = -Ar.side, S = VM.pk, grab = S.u >= 0 ? sstep(0.36, 0.5, S.u) : 1;
  _pkP.set(x * 0.03, -0.185 + lift, -0.45);   // 화면 아래 가운데 (숙인 화면에서 발 앞 바닥 쪽)
  handQuat(_pkQ, _pkD.set(x * 0.15, -0.62, -0.77), _pkN.set(-x * 0.1, -0.77, 0.62), Ar.side);   // 손가락은 앞아래, 손바닥은 바닥 쪽
  pos.lerp(_pkP, w); q.slerp(_pkQ, w);
  for (let i = 0; i < 5; i++) _pkF[i] = lerp(fing[i], lerp(FING.open[i], FING.hold[i], grab), w);
  return _pkF;
}
// 집은 물건을 줍는 손에 잠깐 보여 줌 (작은 것만 — 회복·부스트·투척·탄약·부착물·골드·리콜 카드), 아니면 빈손
const PICK_SHOW = { heal: 1, boost: 1, throw: 1, ammo: 1, att: 1, gold: 1, card: 1 };
function pickHeld(Ar, p) { const S = VM.pk, id = p.pickId, d = id && ITEMS[id]; vmHeld(Ar, S && S.u > 0.44 && S.u < 0.8 && S.w > 0.25 && d && PICK_SHOW[d.type] ? id : null); }
// 빈손으로 줍기: 오른손이 화면 아래에서 올라와 집고 내려감 (왼손은 화면 밖)
function updatePickVM(dt, p) {
  const A = vmArms(); A.root.visible = true; vmResetArms(A); vmHeld(A.L, null); pickHeld(A.R, p);
  _fvP.set(0.2, -0.62, -0.3); handQuat(_fvQ, _fvD.set(0.1, 0.5, -0.86), _fvN.set(-0.3, -0.8, -0.4), -1);
  const f = pickBlend(A.R, _fvP, _fvQ, FING.relax, VM.pk.w, 0.03);
  vmReach(A.R, _fvP, _fvQ, _vpole.set(0.55, -0.7, 0.1), f);
  _fvP.set(-0.24, -0.72, -0.24); handQuat(_fvQ, _fvD.set(-0.1, 0.5, -0.86), _fvN.set(0.3, -0.8, -0.4), 1);
  vmReach(A.L, _fvP, _fvQ, _vpole.set(-0.55, -0.7, 0.1), FING.relax);
  if (G.sunDir) { _q.copy(G.camera.quaternion).invert(); VM.dir.position.copy(G.sunDir).applyQuaternion(_q).multiplyScalar(5); }
}
// v22 1인칭 던지기: 놓은 뒤 손 궤적 [u, 오른손(x,y,d), 왼손(x,y,d), 오른손가락 방향(x,y,z), 손바닥 방향(x,y,z)] — 카메라 공간(z+ = 뒤)
//  핀을 뽑으면 오른손을 오른쪽 위 뒤로 젖히고 왼팔은 앞으로 뻗어 겨눔 → 놓으면 머리 위를 지나 화면 가운데 위에서 손을 떠나 왼쪽 아래로 휘둘러 내림
const VMT_HOLD = [0.13, -0.12, 0.38, -0.03, -0.14, 0.4, 0.35, 0.45, -0.85, -0.9, 0.2, 0.2], VMT_WIND = [0.23, 0.07, 0.26, -0.07, -0.03, 0.5, 0.1, 0.9, 0.35, -0.2, 0.1, -0.95];
const VMT_KF = [[0].concat(VMT_WIND),
  [0.14, 0.22, 0.2, 0.34, -0.12, -0.12, 0.46, 0.05, 0.8, -0.4, -0.1, 0.4, -0.9],
  [0.28, 0.1, 0.12, 0.62, -0.2, -0.25, 0.42, 0, 0.3, -0.95, 0, -0.8, -0.5],
  [0.45, -0.1, -0.2, 0.55, -0.26, -0.38, 0.36, -0.2, -0.7, -0.6, 0.3, -0.5, 0.8],
  [0.7, -0.16, -0.45, 0.36, -0.3, -0.5, 0.32, -0.2, -0.9, -0.3, 0.4, -0.2, 0.9],
  [1, 0.05, -0.55, 0.3, -0.2, -0.5, 0.35, 0, -1, -0.2, 0.5, 0, 0.85]];
const _vt12 = new Array(12).fill(0);
// 1인칭 회복·투척: 손 위치(x 오른쪽, y 위, d 앞쪽 거리)와 아이템
function updateHoldVM(dt, p) {
  if (IAnim.vm(dt, p)) return;   // v26 투척·회복 스킨 전용 동작 (09_player_iskin.js) — 동작표가 없으면 아래 기본 동작
  const T = G.time, tm = p.throwMode;
  let L = [-0.13, -0.2, 0.4], R = [0.15, -0.17, 0.4], itL = null, itR = null, Q = null, direct = false;
  if (p.heal) {
    const id = p.heal.id, u = 1 - p.heal.t / p.heal.total;
    if (id === 'bandage') { itR = 'bandage'; L = [-0.06, -0.18, 0.48]; R = [0.05 + Math.cos(T * 8) * 0.05, -0.14 + Math.sin(T * 8) * 0.035, 0.46]; }
    else if (id === 'drink' || id === 'pills') { itR = id; const up = id === 'pills' ? sstep(0.25, 0.4, u) * (1 - sstep(0.62, 0.8, u)) : sstep(0, 0.2, u) * (1 - sstep(0.88, 1, u)); R = [lerp(0.15, 0.03, up), lerp(-0.17, -0.06, up) + (id === 'pills' && u < 0.25 ? Math.sin(T * 26) * 0.018 : 0), lerp(0.4, 0.2, up)]; L = [-0.17, -0.3, 0.38]; }
    else { itL = id; L = [-0.05, -0.17, 0.44]; R = [0.08 + Math.sin(T * 6) * 0.03, -0.1 + Math.cos(T * 7) * 0.02, 0.41]; }
  } else {
    const nade = tm ? tm.type : (p.inv.throwSel || 'frag');
    const thr = p.throwAnim > 0 ? clamp(1 - p.throwAnim / THROW_ANIM, 0, 1) : 0;
    itR = thr > 0.28 ? null : nade;
    if (thr > 0) { kfSample(VMT_KF, thr, _vt12); direct = true; }
    else { const w = tm && tm.pin ? 1 : 0; for (let i = 0; i < 12; i++) _vt12[i] = w ? VMT_WIND[i] : VMT_HOLD[i]; }
    R = [_vt12[0], _vt12[1], _vt12[2]]; L = [_vt12[3], _vt12[4], _vt12[5]]; Q = _vt12;
  }
  // 부드럽게 따라가는 손 위치 (카메라 공간: x 오른쪽, y 위, -z 앞) — 던지는 동안은 궤적을 그대로
  const k = direct ? 1 : clamp(dt * 14, 0, 1);
  const S = VM.holdS || (VM.holdS = { L: new THREE.Vector3(-0.13, -0.2, -0.4), R: new THREE.Vector3(0.15, -0.17, -0.4), fd: new THREE.Vector3(0.35, 0.45, -0.85), pn: new THREE.Vector3(-0.9, 0.2, 0.2) });
  S.L.x = lerp(S.L.x, L[0], k); S.L.y = lerp(S.L.y, L[1], k); S.L.z = lerp(S.L.z, -L[2], k);
  S.R.x = lerp(S.R.x, R[0], k); S.R.y = lerp(S.R.y, R[1], k); S.R.z = lerp(S.R.z, -R[2], k);
  const A = vmArms(); A.root.visible = true; vmResetArms(A);
  const drinkUp = (itR === 'drink' || itR === 'pills') && S.R.z > -0.3;
  if (Q) { S.fd.lerp(_vs.set(Q[6], Q[7], Q[8]), k); S.pn.lerp(_vt.set(Q[9], Q[10], Q[11]), k); }
  else { S.fd.lerp(_vs.set(0.35, drinkUp ? 0.2 : 0.45, -0.85), k); S.pn.lerp(_vt.set(-0.9, 0.2, 0.2), k); }
  handQuat(_vq, _vs.copy(S.fd), _vt.copy(S.pn), -1); vmReach(A.R, S.R, _vq, _vpole.set(0.55, -0.7, 0.1), FING.hold);
  handQuat(_vh, _vs.set(-0.3, 0.4, -0.85), _vt.set(itL ? 0.2 : 0.9, itL ? 0.9 : 0.2, 0.2), 1); vmReach(A.L, S.L, _vh, _vpole.set(-0.55, -0.7, 0.1), itL ? FING.hold : FING.relax);
  vmHeld(A.L, itL, itL ? ItemSkin.ofChar(p, itL) : null); vmHeld(A.R, itR, itR ? ItemSkin.ofChar(p, itR) : null);   // v26 스킨 모양 (동작표가 없는 낮은 등급도)
  if (G.sunDir) { _q.copy(G.camera.quaternion).invert(); VM.dir.position.copy(G.sunDir).applyQuaternion(_q).multiplyScalar(5); }
}
// 1인칭 맨손: 가드(두 주먹을 화면 아래 양쪽, 손등이 보이게 — 손바닥이 보이면 갈고리처럼 보임) → 지르기(화면 가운데로 뻗음) → 복귀
const _fvP = new THREE.Vector3(), _fvJ = new THREE.Vector3(), _fvD = new THREE.Vector3(), _fvN = new THREE.Vector3(), _fvQ = new THREE.Quaternion(), _fvQ2 = new THREE.Quaternion();
function updateFistVM(dt, p) {
  const A = vmArms(); A.root.visible = true; vmResetArms(A); pickHeld(A.L, p); vmHeld(A.R, null);
  const pu = p.punch, low = 1 - smoothstep01(clamp(p.anim.guard, 0, 1));   // 가드를 내리면 화면 아래로
  const bobAmp = clamp(p.anim.speed / 5, 0, 1), bobX = Math.sin(p.anim.phase) * 0.008 * bobAmp, bobY = -Math.abs(Math.cos(p.anim.phase)) * 0.01 * bobAmp;
  for (const Ar of [A.L, A.R]) {
    const s = Ar.side, x = -s, e = pu && pu.side === s ? punchExt(pu.t) : 0;   // x: 카메라 공간 오른쪽 부호 (왼손 −1, 오른손 +1)
    // 자리 (카메라 공간: x 오른쪽, y 위, −z 앞)
    _fvP.set(x * 0.13 + bobX, -0.11 - low * 0.36 + bobY, -0.45);
    _fvJ.set(x * 0.035, -0.07, -0.72); _fvP.lerp(_fvJ, e);
    // 손 방향: 손목이 꺾이지 않게 마디 방향을 팔뚝 방향에 맞춘다 (손이 아래로 처지면 손가락이 보여 갈고리처럼 보임)
    //  가드 = 마디가 위·앞(팔뚝이 서 있음), 손등이 카메라 쪽 / 지르기 = 어깨→주먹 방향, 손바닥은 아래
    handQuat(_fvQ, _fvD.set(x * 0.03, 0.72, -0.69), _fvN.set(-x * 0.4, -0.85, 0.25), s);
    if (e > 0) { _fvD.copy(_fvJ).sub(_fvN.setFromMatrixPosition(Ar.sh.matrixWorld)).normalize(); handQuat(_fvQ2, _fvD, _fvN.set(-x * 0.22, -1, 0), s); _fvQ.slerp(_fvQ2, e); }
    const pw = s > 0 && VM.pk ? VM.pk.w : 0;   // v23 줍기: 왼손이 내려가 집음
    vmReach(Ar, _fvP, _fvQ, _vpole.set(x * 0.5, -0.8, 0.1), pw > 0 ? pickBlend(Ar, _fvP, _fvQ, FING.fist, pw) : FING.fist); if (pw < 0.05) setFist(Ar);
  }
  if (G.sunDir) { _q.copy(G.camera.quaternion).invert(); VM.dir.position.copy(G.sunDir).applyQuaternion(_q).multiplyScalar(5); }
}
// v22 1인칭 근접 무기: 오른손에 무기 · 왼손은 화면 왼쪽 아래 가드 (휘두를 때 반대로 당김) · 휘두르는 구간엔 자국
//  한 줄 = [u, 손(x, y, d앞), 날 방향(x, y, 앞), 때리는 쪽(x, y, 앞)] — 카메라 공간
const vmKf = (u, row) => [u].concat(row.slice(1));
const VMK_READY = [0, 0.17, -0.2, 0.42, -0.18, 0.62, 0.76, 0, -0.75, 0.66];
const VMK_PAN = [0, 0.19, -0.24, 0.4, -0.2, 0.8, 0.55, 0.3, -0.5, 0.8];
const VMK_CROW = [0, 0.18, -0.18, 0.4, -0.15, 0.92, 0.36, 0.1, -0.35, 0.93];
const VMK = {
  stab: [VMK_READY, [0.24, 0.22, -0.19, 0.28, -0.02, 0.15, 1, 0, -1, 0.15], [0.43, 0.04, -0.07, 0.78, -0.04, 0.06, 1, 0, -1, 0.06], [0.56, 0.05, -0.08, 0.75, -0.04, 0.06, 1, 0, -1, 0.06], vmKf(1, VMK_READY)],
  slash: [VMK_READY, [0.29, 0.3, 0.15, 0.34, 0.35, 0.6, -0.4, -0.6, -0.15, 0.7], [0.39, 0.06, 0.02, 0.62, -0.3, 0.62, 0.7, -0.65, -0.6, 0.5], [0.48, -0.34, -0.34, 0.5, -0.82, -0.3, 0.5, -0.35, -0.9, 0.2], [0.62, -0.42, -0.46, 0.4, -0.8, -0.5, 0.3, -0.3, -0.95, 0], vmKf(1, VMK_READY)],
  slashB: [VMK_READY, [0.29, -0.3, -0.32, 0.45, -0.8, -0.3, 0.45, 0.6, 0.5, 0.6], [0.39, 0, 0.02, 0.62, 0.2, 0.62, 0.75, 0.8, 0.3, 0.4], [0.48, 0.38, 0.24, 0.4, 0.72, 0.6, 0.2, 0.5, 0.6, -0.5], [0.62, 0.42, 0.3, 0.32, 0.75, 0.62, 0.05, 0.45, 0.65, -0.6], vmKf(1, VMK_READY)],
  bash: [VMK_PAN, [0.34, 0.37, 0.0, 0.32, 0.72, 0.4, -0.5, -0.5, 0, 0.85], [0.44, 0.05, 0.03, 0.6, 0.1, 0.4, 0.9, -1, 0, 0.1], [0.51, -0.4, -0.05, 0.42, -0.8, 0.3, 0.4, -0.4, 0, -0.8], [0.66, -0.48, -0.15, 0.32, -0.9, 0.15, 0.1, -0.2, 0, -1], vmKf(1, VMK_PAN)],
  chop: [VMK_CROW, [0.33, 0.1, 0.3, 0.28, 0, 0.4, -0.9, 0, 1, 0.3], [0.42, 0.06, 0.3, 0.5, 0, 0.86, 0.5, 0, 0.5, 0.86], [0.51, 0.04, -0.3, 0.62, 0, -0.5, 0.86, 0, -0.86, -0.5], [0.66, 0.04, -0.42, 0.55, 0, -0.75, 0.66, 0, -0.66, -0.75], vmKf(1, VMK_CROW)],
};
const _mv9 = new Array(9).fill(0), _mvP = new THREE.Vector3(), _mvB = new THREE.Vector3(), _mvE = new THREE.Vector3(), _mvQ = new THREE.Quaternion(), _mvT = new THREE.Vector3(), _mvT2 = new THREE.Vector3();
function updateMeleeVM(dt, p) {
  const A = vmArms(); A.root.visible = true; vmResetArms(A);
  const id = p.melee, D = ITEMS[id], st = D.style, sw = p.swing && p.swing.id === id ? p.swing : null;
  const ready = st === 'bash' ? VMK_PAN : st === 'chop' ? VMK_CROW : VMK_READY;
  if (sw) kfSample(VMK[st === 'slash' && sw.side < 0 ? 'slashB' : st], clamp(sw.t / sw.total, 0, 1), _mv9); else for (let i = 0; i < 9; i++) _mv9[i] = ready[i + 1];
  // 꺼내기: 아래에서 올라옴 · 걷는 흔들림 · 달리면 아래로 내림
  const eq = clamp(p.equipT / 0.35, 0, 1), bobAmp = clamp(p.anim.speed / 5, 0, 1);
  const S = VM.melS || (VM.melS = { run: 0 }); S.run = lerp(S.run, p.sprint && !sw ? 1 : 0, clamp(dt * 8, 0, 1));
  const msk = MeleeSkin.ofChar(p, id);   // v23 근접 무기 스킨 (모양이 바뀜)
  const ks = KAnim.vm(dt, p, A, S.run);   // v23 근접 무기 스킨 전용 동작: 오른손·무기는 09_player_mskin.js 가 그림 — 왼손만 아래에서
  if (ks) pickHeld(A.L, p);
  else {
    KAnim.unplace(A.R.hold.children[0]);   // 전용 동작이 돌려 놓은 손 안 자리를 원래대로 (같은 모델을 기본 동작이 그릴 때)
    _mvP.set(_mv9[0] + Math.sin(p.anim.phase) * 0.012 * bobAmp + S.run * 0.05, _mv9[1] - Math.abs(Math.cos(p.anim.phase)) * 0.014 * bobAmp - eq * 0.36 - S.run * 0.14, -_mv9[2]);
    _mvB.set(_mv9[3], _mv9[4] - S.run * 0.55, -_mv9[5]); _mvE.set(_mv9[6], _mv9[7], -_mv9[8]);
    bladeQuat(_mvQ, _mvB, _mvE);
    vmHeld(A.R, id, msk); pickHeld(A.L, p);
    vmReach(A.R, _mvP, _mvQ, _vpole.set(0.6, -0.7, 0.15), FING.fist); setFist(A.R);
  }
  // v23 살펴보기 중 왼손을 내린 정도는 부드럽게 따라감 (살펴보기를 휘두르기·달리기로 끊어도 왼손이 한 프레임에 튀어 오르지 않게)
  S.low = lerp(S.low || 0, ks ? ks.low : 0, clamp(dt * 10, 0, 1));
  const u = sw ? clamp(sw.t / sw.total, 0, 1) : 0, pull = ks ? ks.pull : sw ? Math.sin(Math.PI * clamp((u - 0.2) / 0.55, 0, 1)) : 0, low = S.low * 0.22;
  _fvP.set(-0.17 - pull * 0.09, -0.31 - pull * 0.1 - eq * 0.2 - S.run * 0.1 - low, -0.42 + pull * 0.1);
  handQuat(_fvQ, _fvD.set(0.03, 0.72, -0.69), _fvN.set(0.4, -0.85, 0.25), 1);
  const pw = VM.pk ? VM.pk.w : 0;   // v23 줍기: 왼손이 내려가 집음
  vmReach(A.L, _fvP, _fvQ, _vpole.set(-0.5, -0.8, 0.1), pw > 0 ? pickBlend(A.L, _fvP, _fvQ, FING.fist, pw) : FING.fist); if (pw < 0.05) setFist(A.L);
  if (!ks && sw && sw.t > D.wind * 0.85 && sw.t < D.wind + D.strike * 1.4) {
    A.R.hold.updateWorldMatrix(true, false);
    _mvT.set(0, 0, MeleeSkin.tip(id, msk)).applyMatrix4(A.R.hold.matrixWorld); _mvT2.set(0, 0, 0.1).applyMatrix4(A.R.hold.matrixWorld);
    FX.trail('vm', VM.scene, _mvT, _mvT2, MeleeSkin.trail(id, msk));
  }
  if (G.sunDir) { _q.copy(G.camera.quaternion).invert(); VM.dir.position.copy(G.sunDir).applyQuaternion(_q).multiplyScalar(5); }
}
// v37.93 배율 → 시야각: 화면 가운데 크기가 기준 시야 b° 의 z 배가 되는 시야각 (z 배율 조준경)
const magFov = (b, z) => Math.atan(Math.tan(b * Math.PI / 360) / z) * 360 / Math.PI;
// 배율 조준경 숨 흔들림 세기 (10_hud.js 숨 막대도 이 목록에 있는 조준경만)
const SCOPE_SWAY = { x3: 0.0011, x4: 0.0017, x6: 0.0027, x8: 0.0034, w94: 0.001 };
function sightInfo(p) {
  const w = p.weapon; if (!w) return { key: 'iron', zoom: 1.05, mag: false, aimT: 0.18, reticle: null };
  const am = (ITEMS[w.id].adsMul || 1) * attMul(w, 'aimMul');
  if (w.att.scope) { const s = ITEMS[w.att.scope]; return { key: w.att.scope, zoom: s.zoom, mag: s.zoom >= 2, aimT: s.aimT * am, reticle: w.att.scope }; }
  const fs = ITEMS[w.id].fixedScope; if (fs) return { key: fs.key, sens: fs.sens, zoom: fs.zoom, mag: fs.zoom >= 2, aimT: fs.aimT * am, reticle: fs.key };
  return { key: 'iron', zoom: ITEMS[w.id].zoom, mag: false, aimT: 0.16 * am, reticle: null };
}
// 차량 추적 카메라: 마우스/드래그로 자유롭게 돌려 보고, 손을 떼면 진행 방향 뒤로 돌아온다
function vehicleCamera(dt, p, v) {
  const cam = G.camera, T = v.T, sp = Math.hypot(v.vx, v.vz);
  Cam.ads = 0; Cam.zoom = 1;
  cam.fov = (SETTINGS.fov || 72) + clamp(sp / T.vmax, 0, 1) * 9; cam.updateProjectionMatrix();
  const yaw = p.yaw, pitch = p.pitch;
  _cf.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  _cv.set(v.pos.x, v.pos.y + T.camUp, v.pos.z);
  const bx = -_cf.x, by = -_cf.y, bz = -_cf.z, dist = T.camDist;
  let d = dist;
  const hb = rayBoxes(_cv.x, _cv.y, _cv.z, bx, by, bz, dist + 0.3, true);
  if (hb.t < d + 0.25) d = Math.max(0.6, hb.t - 0.3);
  const ht = rayTerrain(_cv.x, _cv.y, _cv.z, bx, by, bz, d + 0.4);
  if (ht < d + 0.35) d = Math.max(0.6, ht - 0.4);
  Cam.dist = d < Cam.dist ? d : lerp(Cam.dist, d, clamp(dt * 4, 0, 1));
  cam.position.set(_cv.x + bx * Cam.dist, _cv.y + by * Cam.dist, _cv.z + bz * Cam.dist);
  const gy = heightAt(cam.position.x, cam.position.z) + 0.4; if (cam.position.y < gy) cam.position.y = gy;
  cam.rotation.order = 'YXZ'; cam.rotation.set(pitch - 0.08, yaw + Math.PI, 0);
  if (G.shake > 0) { G.shake = Math.max(0, G.shake - dt * 2.5); cam.position.x += rnd(-1, 1) * G.shake * 0.15; cam.position.y += rnd(-1, 1) * G.shake * 0.15; }
  cam.updateMatrixWorld();
  p.root.visible = true; VM.active = false; VM.root.visible = false;
}
function updateCamera(dt) {
  const cam = G.camera, p = G.player;
  if (!p) return;
  // 운전석은 추적 카메라, 동승석은 조준할 때만 일반(어깨·조준경) 카메라
  if (p.veh && !(p.seat > 0 && (p.aiming || Cam.ads > 0.05))) { Cam.ads = Math.max(0, Cam.ads - dt * 6); vehicleCamera(dt, p, p.veh); return; }
  const si = Cam.si = sightInfo(p);
  Cam.ads = clamp(Cam.ads + (p.aiming ? 1 : -1.4) * dt / si.aimT, 0, 1);
  const adsE = smoothstep01(Cam.ads);
  if (adsE > 0.05 && !Cam.wasAds) { Audio.mech('aimIn', null, p.weapon ? p.weapon.id : 'm416', true); Cam.wasAds = true; }
  if (adsE < 0.02) Cam.wasAds = false;
  Cam.zoom = lerp(1, si.zoom, adsE);
  const fppBase = G.firstPerson && p.mode === 'ground' && p.alive && !p.mdep;   // v31.1 박격포를 설치한 동안은 3인칭 (땅에 놓인 박격포와 날아갈 길을 봄)
  const PK = pickTick(dt, p, fppBase && !p.veh && !p.knocked);   // v23 1인칭 줍기 진행
  // v29.2 시야각 설정: 3인칭 72° 기준의 차이를 더함 — 정조준할수록 줄여 조준경 배율은 그대로
  //  v37.93 배율 조준경은 진짜 배율: 화면 가운데 물체가 맨눈(78°)보다 정확히 N배 크게 — tan(시야/2) 를 N 으로 나눔 (예전엔 각도를 나눠 6배가 7.1배·4배가 4.7배로 보였음)
  //   레드닷·홀로·가늠자(1.05~1.3)는 예전처럼 각도를 나눠 그대로
  const fb = (fppBase ? 78 : lerp(72, 78, adsE)) + ((SETTINGS.fov || 72) - 72) * (1 - adsE);
  //  v44.4 배율 조준경은 본 화면을 확대하지 않는다 — 둘레는 맨눈 시야, 렌즈 안만 magFov 로 따로 그림 (09_player_scope.js)
  cam.fov = si.mag ? fb : fb / Cam.zoom; cam.updateProjectionMatrix();
  // 배율 조준경 흔들림 (호흡). PC는 Shift, 모바일은 「숨 참기」 버튼을 누르는 동안 잠시 숨참기 — 다 쓰면(gasp) 손을 떼었다가 다시 눌러야 함
  const swayBase = adsE > 0.5 ? (SCOPE_SWAY[si.key] || 0) : 0;
  const bKey = Input.keys.ShiftLeft || Input.keys.ShiftRight || Input.breath; if (!bKey) Cam.gasp = false;
  const hold = bKey && swayBase > 0 && Cam.breath > 0 && !Cam.gasp;
  Cam.breath = clamp(Cam.breath + (hold ? -dt / 4.5 : dt / 7), 0, 1); if (hold && Cam.breath <= 0) Cam.gasp = true;
  const amp = swayBase * (p.stance === 'prone' ? 0.35 : p.stance === 'crouch' ? 0.6 : 1) * (p.anim.speed > 0.8 ? 2 : 1) * (hold ? 0.15 : 1) * (IS_TOUCH ? 0.6 : 1) * attMul(p.weapon, 'swayMul');
  Cam.swayT += dt;
  Cam.swayX = lerp(Cam.swayX, amp * (Math.sin(Cam.swayT * 0.9) + Math.sin(Cam.swayT * 2.3 + 1) * 0.35), clamp(dt * 4, 0, 1));
  Cam.swayY = lerp(Cam.swayY, amp * (Math.sin(Cam.swayT * 1.3 + 2) * 0.8 + Math.sin(Cam.swayT * 3.1) * 0.25), clamp(dt * 4, 0, 1));
  const yaw = p.yaw + Cam.swayX, pitch = p.pitch + Cam.recoilP + Cam.swayY;
  _cf.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  p.eye(_cp);
  if (fppBase) cam.position.copy(_cp);
  else {
    const aimK = 0;
    let up = p.mode === 'ground' ? 1.58 - p.anim.crouch * 0.45 - p.anim.prone * 1.0 : 1.2;
    const dist = p.mode === 'ground' ? 3.3 * (p.stance === 'prone' ? 1.1 : 1) * (1 + 0.22 * (p.anim.dep || 0)) : 7;
    let side = p.mode === 'ground' ? 0.62 : 0;
    const mk = p.anim.dep || 0; if (mk > 0.001) { up += 0.55 * mk; side += 0.25 * mk; }   // v31.1 설치한 박격포: 조금 높고 바깥에서
    const rx = -Math.cos(yaw), rz = Math.sin(yaw);
    // 기울이기: 오른쪽이면 어깨 너머 카메라가 더 바깥으로, 왼쪽이면 왼쪽 어깨 너머로 넘어간다. 그 사이에 벽이 있으면 벽 앞에서 멈춤
    if (p.leanA) { side += p.leanA * (p.leanA > 0 ? 0.6 : 1.5); up -= Math.abs(p.leanA) * 0.05; const sd = side < 0 ? -1 : 1, hs = rayBoxes(p.pos.x, p.pos.y + up, p.pos.z, rx * sd, 0, rz * sd, Math.abs(side) + 0.25, true); if (hs.t < Math.abs(side) + 0.25) side = sd * Math.max(0, hs.t - 0.25); }
    const pr = p.anim.prone > 0.5; if (pr) { Lie.point(p, 0.9, up, _cv); if (!p.leanA) { const hs = rayBoxes(_cv.x, _cv.y, _cv.z, rx, 0, rz, side + 0.25, true); if (hs.t < side + 0.25) side = Math.max(0, hs.t - 0.25); } }   // v45.6 엎드려 벽에 붙으면 어깨 너머 카메라가 벽을 넘어가지 않게
    else _cv.set(p.pos.x, p.pos.y + up, p.pos.z);
    _cv.x += rx * side; _cv.z += rz * side;
    // 카메라 충돌: 벽/지형 안쪽으로 들어가지 않도록
    const bx = -_cf.x, by = -_cf.y, bz = -_cf.z;
    let d = dist;
    const hb = rayBoxes(_cv.x, _cv.y, _cv.z, bx, by, bz, dist + 0.3, true);
    if (hb.t < d + 0.25) d = Math.max(0.25, hb.t - 0.25);
    const ht = rayTerrain(_cv.x, _cv.y, _cv.z, bx, by, bz, d + 0.4);
    if (ht < d + 0.35) d = Math.max(0.25, ht - 0.35);
    Cam.dist = d < Cam.dist ? d : lerp(Cam.dist, d, clamp(dt * 5, 0, 1));
    _tp.set(_cv.x + bx * Cam.dist, _cv.y + by * Cam.dist, _cv.z + bz * Cam.dist);
    const gy = heightAt(_tp.x, _tp.z) + 0.25; if (_tp.y < gy) _tp.y = gy;
    cam.position.lerpVectors(_tp, _cp, adsE);
  }
  p.root.visible = !(fppBase || adsE > 0.5) && !(Cam.dist < 0.6 && adsE < 0.2);
  // v22 던지기·근접 무기: 휘두르는 순간 화면이 따라 숙여지고(내려찍기·던지기) 기운다(베기·가로 휘두르기) — 1인칭은 크게, 3인칭은 작게
  let fxP = 0, fxR = 0;
  if (p.throwAnim > 0) { const u = 1 - p.throwAnim / THROW_ANIM; fxP -= Math.sin(Math.PI * clamp((u - 0.12) / 0.45, 0, 1)) * 0.028; }
  const kc = KAnim.cam(p);   // v23 나비 나이프·카람빗: 동작마다 다른 기울임 + 맞힌 순간 작은 흔들림
  if (kc) { fxP += kc[0]; fxR += kc[1]; }
  else if (p.swing && ITEMS[p.swing.id]) { const D = ITEMS[p.swing.id], u = (p.swing.t - D.wind * 0.6) / (D.strike + D.wind * 0.4 + D.rec * 0.4); if (u > 0 && u < 1) { const kk = Math.sin(Math.PI * u); if (D.style === 'chop') fxP -= kk * 0.05; else if (D.style === 'stab') fxP -= kk * 0.014; else fxR += kk * 0.04 * (D.style === 'slash' ? p.swing.side : 1); } }
  if (fppBase && PK.d > 0) { const kd = PK.d * (1 - adsE); fxP -= 0.16 * kd; fxR -= 0.025 * kd; cam.position.y -= 0.05 * kd; }   // v23 줍기: 바닥을 보며 살짝 숙임
  if (!fppBase) { fxP *= 0.4; fxR *= 0.35; }
  cam.rotation.order = 'YXZ'; cam.rotation.set(pitch + fxP, yaw + Math.PI, -(p.leanA || 0) * lerp(fppBase ? 0.13 : 0.045, 0.1, adsE) + fxR);   // 기울이면 화면도 살짝 기운다(1인칭·조준 때 더)
  if (G.shake > 0) { G.shake = Math.max(0, G.shake - dt * 2.5); cam.position.x += rnd(-1, 1) * G.shake * 0.15; cam.position.y += rnd(-1, 1) * G.shake * 0.15; }
  cam.updateMatrixWorld();
  Cam.recoilP = lerp(Cam.recoilP, 0, clamp(dt * 9, 0, 1));
  // 뷰모델: 1인칭이거나 정조준 중일 때 (v44.4 배율 조준경도 총과 조준경 뒷모습이 그대로 보임)
  const holding = p.alive && !p.knocked && p.mode === 'ground' && !p.veh && (p.heal || p.throwMode || p.throwAnim > 0 || p.nadeQ);
  const mel = !holding && !p.weapon && !!p.melee && p.alive && p.mode === 'ground' && !p.veh;   // v22 근접 무기
  const fists = !holding && !mel && !p.weapon && p.alive && !p.knocked && p.mode === 'ground' && !p.veh && p.anim.guard > 0.02;   // 맨손 가드·주먹
  const pickOnly = !holding && !mel && !fists && !p.weapon && PK.w > 0 && p.alive && !p.knocked && p.mode === 'ground' && !p.veh;   // v23 빈손으로 줍기
  const melOut = !mel && !holding && fppBase && !p.veh && !p.knocked && KAnim.outActive(p);   // v23 나비 나이프·카람빗 넣기: 다른 무기로 바꾼 직후 0.2초 칼을 접으며 내림 (새 무기는 그 뒤에 · 회복·투척이 먼저)
  // v28.6 UPGRADE 피날레(L7): 맨손·근접으로 넣을 때도 넣기 연출(빛 띠 + 전용 입자) → 다시 꺼내면 총을 새로 만들어 꺼내기 연출 (다른 스킨은 예전처럼 총을 바꿀 때만)
  if (!p.weapon && VM.gun && VM.gun.parent === VM.tilt && fppBase && VM.root.visible && VM.pivot && VM.pivot.visible) { const uX = VM.gun.userData.skin && VM.gun.userData.skin.upgX; if (uX && uX.lv >= 7 && GunSkin.holster(VM.gun, 0.3, p)) { VM.gun = null; VM.key = null; VM.base = null; VM.holT = 0.45; } }
  if (VM.holT > 0) VM.holT -= dt;   // 넣는 총·입자가 사라질 때까지는 뷰모델 장면을 계속 그림 (renderViewModel)
  VM.active = holding || fists || mel || pickOnly || melOut ? fppBase : !!p.weapon && p.alive && !p.knocked && p.mode === 'ground' && (fppBase || adsE > 0.35);
  VM.root.visible = VM.active;
  if (VM.pivot) VM.pivot.visible = !holding && !fists && !mel && !pickOnly && !melOut;
  if (!(VM.active && (mel || melOut))) KAnim.vmOff();
  if (VM.wasOut && !melOut && p.weapon && p.equipT > 0) VM.eqFrom = Math.max(0.05, p.equipT);   // 넣기가 막 끝남 → 총은 남은 시간 동안 아래에서
  VM.wasOut = melOut;
  if (VM.active) { if (melOut && KAnim.vmOut(dt, p)) { /* 넣는 중 */ } else if (holding) updateHoldVM(dt, p); else if (mel) updateMeleeVM(dt, p); else if (fists) updateFistVM(dt, p); else if (pickOnly) updatePickVM(dt, p); else if (p.weapon) updateViewModel(dt, p, adsE); else VM.root.visible = false; }
  Scope.update(dt, p, adsE, p.weapon && VM.pivot && VM.pivot.visible ? si : null);
}
function updateViewModel(dt, p, adsE) {
  const w = p.weapon, sk = p.skinOf(w.id);
  const key = w.id + '|' + attStr(w.att) + '|' + (sk || '');
  if (VM.key !== key) {
    // 총을 바꿨을 때(부착물만 바뀐 게 아니라): 울트라레어 스킨이면 헌 총은 그 자리에서 사라지고 새 총은 빛 띠와 함께 나타남
    const base = w.id + '|' + p.inv.cur, swap = !!VM.base && VM.base !== base;
    if (VM.gun && !(swap && GunSkin.holster(VM.gun, 0.3, p))) VM.tilt.remove(VM.gun);
    VM.gun = buildGunMesh(w.id, w.att, sk, 'hi'); VM.gun.traverse((o) => { if (o.isMesh) o.castShadow = false; });
    VM.tilt.add(VM.gun); VM.key = key;
    if (swap || !VM.base) GunSkin.draw(VM.gun, 0.45, p);
    VM.base = base;
  }
  const m = VM.gun.userData.meta; ANIM_VM = true; const A = weaponAnim(p, m); if (p.rl) GunSkin.rlMo(VM.gun, A, p); ANIM_VM = false;
  applyParts(VM.gun, A);
  // 장전 중: 총을 조금 들고 더 기울여 손동작이 보이게 — 왼손 장전은 왼쪽 옆면·탄창 우물, 오른손 장전(볼트·클립·장전구)은 오른쪽 옆면 쪽으로 (권총은 절반, 불펍은 그대로)
  const rw = A.rw * (1 - adsE) * (m.pistol ? 0.5 : 1);
  // 허리 위치 ↔ 조준 위치 (조준선이 화면 중앙을 지나도록)
  const hx = m.hip[0], hy = m.hip[1], hz = m.hip[2];
  const ax = 0, ay = -m.sightY, az = m.sightRearZ - m.relief;
  const bobAmp = clamp(p.anim.speed / 5, 0, 1) * (1 - adsE * 0.85);
  const bobX = Math.sin(p.anim.phase) * 0.008 * bobAmp, bobY = -Math.abs(Math.cos(p.anim.phase)) * 0.01 * bobAmp;
  //  v23 나비 나이프·카람빗을 넣고 나서 꺼내는 총은 남은 꺼내기 시간(VM.eqFrom) 동안 맨 아래에서 올라옴 (넣는 0.2초 동안 반쯤 올라간 채 튀어나오지 않게 · 쏠 수 있게 되는 순간은 같음)
  if (p.equipT <= 0) VM.eqFrom = 0;
  const eq = clamp(p.equipT / (VM.eqFrom || 0.6), 0, 1), sprintK = p.sprint ? 1 : 0;
  Cam.kick = lerp(Cam.kick, 0, clamp(dt * 16, 0, 1)); Cam.kickRot = lerp(Cam.kickRot, 0, clamp(dt * 12, 0, 1));
  const RP = VM.rp[A.rk] || VM.rp.L;
  // 살펴보기: 총을 몸 앞으로 들어 한쪽 옆면 → 반대쪽 옆면·윗면을 차례로 보여 줌
  const insU = p.inspectT > 0 ? 1 - p.inspectT / INSPECT_DUR : 0, insE = insU > 0 ? smoothstep01(clamp(insU / 0.16, 0, 1)) * smoothstep01(clamp((1 - insU) / 0.16, 0, 1)) : 0, insB = smoothstep01(clamp((insU - 0.42) / 0.18, 0, 1));
  const pkD = VM.pk ? VM.pk.d * (1 - adsE) : 0, pkW = VM.pk ? VM.pk.w * (1 - adsE) : 0;   // v23 줍기: 총을 조금 내려 비키고 왼손이 내려감
  const swK = Cam.si && Cam.si.mag ? 0.3 * adsE : 0;   // v44.4 배율 조준경: 숨 흔들림에 조준경도 조금 끌려감
  const tx = lerp(hx, ax, adsE) + bobX - Cam.swayX * swK + sprintK * 0.03 + RP.x * rw - 0.05 * insE + 0.035 * pkD, ty = lerp(hy, ay, adsE) + bobY - Cam.swayY * swK - eq * 0.25 - sprintK * 0.03 + RP.y * rw + 0.03 * insE - 0.07 * pkD, tz = lerp(hz, az, adsE) + Cam.kick * (1 - adsE * 0.5) + RP.z * rw + 0.03 * pkD;
  //  v23: 다른 뷰모델(근접 무기·회복·맨손 …)이었다가 총으로 돌아온 첫 프레임은 목표 자리에 바로 (예전 자리 — 들어 올린 채 — 에서 출발해 총이 크게 튀어 보이지 않게)
  const k = VM.gunF === G.frame - 1 ? clamp(dt * 22, 0, 1) : 1; VM.gunF = G.frame;
  VM.pivot.position.x = lerp(VM.pivot.position.x, tx, k); VM.pivot.position.y = lerp(VM.pivot.position.y, ty, k); VM.pivot.position.z = lerp(VM.pivot.position.z, tz, k);
  VM.pivot.rotation.set(0, Math.PI + sprintK * 0.5, sprintK * -0.25);
  VM.tilt.rotation.set(-(A.tiltX + Cam.kickRot * (1 - adsE * 0.6)) - eq * 0.6 + RP.rx * rw, RP.ry * rw, clamp(A.tiltZ * (1 + RP.rz * rw), -0.95, 0.95));
  if (pkD > 0) { VM.tilt.rotation.x += 0.12 * pkD; VM.tilt.rotation.z += 0.24 * pkD; }
  if (insE > 0) { VM.tilt.rotation.x += lerp(0.32, -0.1, insB) * insE; VM.tilt.rotation.y += lerp(0.3, -0.55, insB) * insE; VM.tilt.rotation.z += lerp(-0.42, 0.55, insB) * insE;
    // 엡실론 전용 살펴보기: 두 자세 사이에서 총이 총열 축으로 한 바퀴 휙 돎
    // 크리스마스 EXCLUSIVE(v21): 돌리지 않고 종을 흔들듯 세 번 살랑 + 살짝 들어 올림 (흔들 때마다 방울 소리 — GunSkin.xmInsp)
    const epsI = VM.gun.userData.skin;
    if (epsI && epsI.d.xm) { const w = clamp((insU - 0.44) / 0.26, 0, 1), sw = Math.sin(w * Math.PI * 3) * Math.sin(w * Math.PI); VM.tilt.rotation.z += sw * 0.24; VM.tilt.rotation.y += sw * 0.06; VM.tilt.rotation.x += Math.abs(sw) * 0.05 + 0.06 * insE; }
    else if (epsI && epsI.d.eps) VM.tilt.rotation.z += smoothstep01(clamp((insU - 0.4) / 0.2, 0, 1)) * TAU; }
  // v26 울트라레어 전용 모션(뇌운 사수·용광 심장): 꺼내기·살펴보기 자세 (GunSkin.vmMo — 기본 살펴보기 기울이기는 되돌리고 전용 자세로)
  if (VM.gun.userData.skin && (VM.gun.userData.skin.d.mo || VM.gun.userData.skin.d.upg)) GunSkin.vmMo(VM.gun, VM.tilt, A, insU, insE); else if (VM.tilt.position.lengthSq()) VM.tilt.position.set(0, 0, 0);
  VM.shellL.visible = A.shellL; if (A.shellL) { VM.shellL.position.copy(A.left).add(_hw.set(-0.01, 0.025, 0.02)).add(A.shellOff); VM.shellL.rotation.set(A.shellRx, 0, 0); }
  // v41.91 중절식: 넣을 두 발을 한꺼번에 쥠 — 두 번째 탄은 첫 탄 뒤 손가락 사이 (첫 탄이 들어가면 굴러 와 shellL 로 이어짐)
  VM.shellL2.visible = A.shellL2; if (A.shellL2) { VM.shellL2.position.copy(A.left).add(_hw.set(-0.01, 0.025, 0.02)).add(A.shell2Off); VM.shellL2.rotation.set(A.shellRx, 0, 0); }
  // 오른손에 든 탄: 무기 탄약에 맞는 모델(7.62 소총탄 · .45 권총탄 …)
  const ck = CASE_KIND[ITEMS[w.id].ammo] || '762', rk = 'rnd' + (ck === 'hull' ? '762' : ck);
  if (VM.roundKey !== rk) { if (VM.roundR) VM.tilt.remove(VM.roundR); VM.roundR = Models.casing(rk); VM.tilt.add(VM.roundR); VM.roundKey = rk; }
  VM.roundR.visible = A.shellR; if (A.shellR) { VM.roundR.position.copy(A.right).add(_hw.set(0.01, 0.025, 0.03)); }
  // 손: 총의 anchor(손바닥 가운데)로 팔 IK
  VM.root.updateMatrixWorld(true);
  const R = vmArms(), gsI = VM.gun.userData.skin, spinHide = !!(gsI && gsI.spinHide);   // 테스터 스킨 꺼내기: 총이 공중에서 도는 동안 손은 숨김
  R.root.visible = !spinHide; vmResetArms(R); pickHeld(R.L, p); vmHeld(R.R, null);
  VM.tilt.matrixWorld.decompose(_vs, _vq, _vt);
  if (!spinHide) for (const [Ar, anc, info] of [[R.R, A.right, A.ri], [R.L, A.left, A.li]]) {
    gripQuat(_vh, info, Ar.side, _vq);
    anchorAdj(info, _hw.copy(anc)).applyMatrix4(VM.tilt.matrixWorld);
    const pw = Ar.side > 0 ? pkW : 0, sl = pw < 0.1 && Ar.side > 0 && info.a === 'fore' && info.b === 'fore' ? _cf.set(0, 0, -1).applyQuaternion(_vq) : null;
    vmReach(Ar, _hw, _vh, _ew.set(Ar.side > 0 ? -0.5 : 0.45, -0.75, 0.05), pw > 0 ? pickBlend(Ar, _hw, _vh, gripFing(info), pw) : gripFing(info), sl);
  }
  // 조명: 태양 방향을 카메라 공간으로
  if (G.sunDir) { _q.copy(G.camera.quaternion).invert(); VM.dir.position.copy(G.sunDir).applyQuaternion(_q).multiplyScalar(5); }
}
function renderViewModel() {
  if ((!VM.active && !(VM.holT > 0)) || !VM.scene) return;
  const r = G.renderer;
  VM.cam.aspect = G.camera.aspect; VM.cam.updateProjectionMatrix();
  r.autoClear = false; r.clearDepth(); r.render(VM.scene, VM.cam); r.autoClear = true;
}

// ---------- 플레이어 조작 ----------
const _aimO = new THREE.Vector3(), _aimD = new THREE.Vector3(), _near = [];
// 기절: 시점 돌리기 + 기어가기만 (사격·회복·줍기·탑승 불가). 부활받는 동안은 멈춘다
const KNOCK_IGNORE = ['inspect', 'crouch', 'prone', 'reload', 'w1', 'w2', 'w3', 'w4', 'weaponCycle', 'holster', 'throw', 'throwSwap', 'fireMode', 'jump', 'view', 'interact', 'heal', 'drink'];
function updateKnockedPlayer(dt, p) {
  const sens = 0.0023 * SETTINGS.lookSens;
  p.yaw -= Input.lookX * sens; p.pitch = clamp(p.pitch - Input.lookY * sens, -0.9, 0.9); Input.lookX = Input.lookY = 0;
  for (const k of KNOCK_IGNORE) Input.consume(k);
  if (Input.consume('ping')) pingInputs(p); // 기절해도 핑은 가능
  let mx = 0, mz = 0;
  if (Input.keys.KeyW || Input.keys.ArrowUp) mz += 1;
  if (Input.keys.KeyS || Input.keys.ArrowDown) mz -= 1;
  if (Input.keys.KeyD || Input.keys.ArrowRight) mx += 1;
  if (Input.keys.KeyA || Input.keys.ArrowLeft) mx -= 1;
  mx += Input.move.x; mz += Input.move.z;
  const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
  const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), rx = -Math.cos(p.yaw), rz = Math.sin(p.yaw);
  let wx = fx * mz + rx * mx, wz = fz * mz + rz * mx; const an = Math.hypot(wx, wz); if (an > 0.01) { wx /= an; wz /= an; }
  const held = p.revivedBy && p.revivedBy.revive;
  p.stance = 'prone'; p.aiming = false; p.sprint = false; p.fireHold = false; p.moving = an > 0.05 && !held;
  stepPhysics(p, dt, wx, wz, held ? 0 : CRAWL_SPEED * clamp(an, 0, 1) * (p.inWater ? 1.6 : 1), false);
}
function updatePlayer(dt) {
  const p = G.player;
  if (!p || !p.alive || p.mode !== 'ground') return;
  if (p.knocked) { p.throwMode = null; updateKnockedPlayer(dt, p); return; }
  const s = SETTINGS;
  // 시점
  // 스코프별 감도: 100%면 배율과 상관없이 화면에서 같은 속도로 움직인다
  const adsE = smoothstep01(Cam.ads), sensK = adsE > 0.5 && Cam.si ? (SETTINGS['sens_' + (Cam.si.sens || Cam.si.key)] || 1) / Math.max(1, Cam.zoom) : 1;
  const sensBase = 0.0023 * s.lookSens * sensK;
  p.yaw -= Input.lookX * sensBase; p.pitch -= Input.lookY * sensBase;
  p.pitch = clamp(p.pitch, -1.35, 1.35);
  Input.lookX = Input.lookY = 0;
  // 단발 입력
  if (Input.consume('crouch') && !p.mdep) p.stance = p.stance === 'crouch' ? 'stand' : 'crouch';   // v31.1 박격포를 설치한 동안은 무릎 꿇은 그대로
  if (Input.consume('prone') && !p.mdep) { if (p.stance === 'prone') p.stance = 'crouch'; else if (!p.inWater) { if (Lie.start(p)) p.stance = 'prone'; else HUD.toast('엎드릴 자리가 없습니다 — 벽이나 바위에서 조금 떨어져 주세요', 'info'); } }   // v45.6 몸이 들어갈 자리가 있을 때만 (04_lie.js)
  if (Input.consume('reload')) { if (p.throwMode) exitThrow(p, true); startReload(p); }
  for (const [k, i] of [['w1', 0], ['w2', 1], ['w3', 2]]) if (Input.consume(k)) { if (p.throwMode) exitThrow(p, true); switchWeapon(p, i); }
  if (Input.consume('w4')) { if (p.throwMode) exitThrow(p, true); drawMelee(p, true); }   // v22 근접 무기 (4)
  { const nf = Input.consume('weaponCycle'), nb = Input.consume('weaponBack');   // v45 휠을 위로 = 앞 무기
    if (nf || nb) { if (p.throwMode) exitThrow(p, true);
      else { const order = [0, 1, 2].filter(i => p.inv.weapons[i]); if (p.inv.melee) order.push(-1); if (order.length) { const n = order.length, at = order.indexOf(p.inv.cur), nx = order[at < 0 ? 0 : (at + (nb && !nf ? n - 1 : 1)) % n]; if (nx < 0) drawMelee(p); else switchWeapon(p, nx); } } } }
  dropHold(p, dt);
  if (Input.consume('holster')) { if (p.throwMode) exitThrow(p, true); if (p.inv.melee) drawMelee(p); else { p.inv.cur = -1; p.reloadT = 0; p.cycle = null; p.setVisibleGear(); } }
  if (Input.consume('heal')) usePlayerHeal(p);
  if (Input.consume('drink')) useBoost(p);
  if (Input.consume('throwSwap')) {
    // v22: 가진 투척 무기를 차례로 (T)
    const cur = p.throwMode ? p.throwMode.type : p.inv.throwSel, nx = p.inv.nextThrow(cur);
    if (p.throwMode && !p.throwMode.pin) { if (nx !== cur && p.inv.count(nx)) { p.throwMode.type = nx; p.inv.throwSel = nx; HUD.toast(ITEMS[nx].name + ' 선택'); } else HUD.toast('다른 투척 무기가 없습니다'); }
    else if (!p.throwMode) { if (nx !== cur) { p.inv.throwSel = nx; HUD.toast(ITEMS[nx].name + ' 선택'); } else HUD.toast(p.inv.count(cur) ? ITEMS[cur].name + '만 있습니다' : '투척 무기가 없습니다'); }
  }
  if (Input.consume('throw')) { if (p.throwMode) exitThrow(p); else enterThrow(p); }
  if (!G.victory && Input.consume('fireMode') && p.weapon) {   // v23 우승 축하 중 B 는 동상 세우기 (10_victory.js)
    if (cycleFireMode(p.weapon)) { p.burstQ = 0; Audio.mech('selector', null, p.weapon.id, true); HUD.toast('사격 모드: ' + modeName(p.weapon.id, fireMode(p.weapon))); }
    else HUD.toast(ITEMS[p.weapon.id].name + '은(는) ' + modeName(p.weapon.id, fireMode(p.weapon)) + '만 가능합니다');
  }
  if (Input.consume('view')) { G.firstPerson = !G.firstPerson; SETTINGS.view = G.firstPerson ? 'fpp' : 'tpp'; saveSettings(); }
  if (Input.consume('ping')) pingInputs(p);
  // 총 살펴보기 (N · 모바일은 무기 칸 누르기): 1인칭은 총을 들어 옆면을 보여 주고, 테스터 스킨은 전용 연출. 쏘기·조준·장전·교체·달리기면 멈춤
  //  v23 전용 동작이 있는 근접 무기 스킨을 들고 있으면 그 스킨의 살펴보기 (09_player_mskin.js — 대기 중일 때만, 여러 개면 무작위 · 휘두르기·달리기·회복·투척이면 멈춤)
  const insReq = Input.consume('inspect');
  if (insReq && !p.weapon && p.melee && !p.throwMode) KAnim.inspect(p);
  if (insReq && p.throwMode && !p.throwMode.pin) IAnim.inspect(p);   // v26 투척 무기 스킨 살펴보기 (핀을 뽑기 전)
  if (insReq && p.weapon && !p.rl && !p.cycle && p.equipT <= 0 && !p.throwMode) {
    p.inspectT = INSPECT_DUR;
    for (const g of [VM.active && VM.gun, p.rig && p.rig.gunObj]) if (g) GunSkin.inspect(g, p);
  }
  if (p.inspectT > 0) {
    p.inspectT -= dt;
    if (p.inspectT <= 0 || p.aiming || p.fireHold || p.rl || p.equipT > 0 || !p.weapon || p.sprint || p.throwMode) { p.inspectT = 0; for (const g of [VM.gun, p.rig && p.rig.gunObj]) if (g) GunSkin.inspectStop(g); }
  }
  // 이동 입력
  let mx = 0, mz = 0;
  if (Input.keys.KeyW || Input.keys.ArrowUp) mz += 1;
  if (Input.keys.KeyS || Input.keys.ArrowDown) mz -= 1;
  if (Input.keys.KeyD || Input.keys.ArrowRight) mx += 1;
  if (Input.keys.KeyA || Input.keys.ArrowLeft) mx -= 1;
  mx += Input.move.x; mz += Input.move.z;
  const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
  const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), rx = -Math.cos(p.yaw), rz = Math.sin(p.yaw);
  let wx = fx * mz + rx * mx, wz = fz * mz + rz * mx;
  const analog = Math.hypot(wx, wz);
  if (analog > 0.01) { wx /= analog; wz /= analog; }
  const wantAim = (Input.aim || Input.aimToggle) && p.weapon && p.reloadT <= 0 && p.equipT <= 0 && !p.inWater;
  const sprintKey = Input.keys.ShiftLeft || Input.keys.ShiftRight || Input.touchSprint || Input.touchSprintBtn;
  // 사격 중에는 달리기를 끊는다 → 조이스틱을 끝까지 민 상태에서도 이동하며 쏠 수 있음
  const firing = Input.fire && !p.throwMode;   // 맨손이면 주먹 — 역시 달리기를 끊는다
  // 기울이기 (Q 왼쪽 · E 오른쪽 — 누르는 동안 / 모바일은 버튼으로 켜고 끔): 서거나 앉은 채 상체만 옆으로 내밀어 벽 옆으로 보고 쏜다
  //  벽에 막히면 그만큼만 기울고(카메라가 벽 속으로 안 들어감), 엎드림·수영·넘기·회복 중에는 안 됨. 기울인 동안은 달리지 못하고 걸음이 느려짐
  const leanIn = ((Input.keys.KeyE ? 1 : 0) - (Input.keys.KeyQ ? 1 : 0)) || Input.touchLean || 0;
  p.lean = p.stance === 'prone' || p.inWater || p.vault || p.heal || p.revive || p.recall ? 0 : leanIn;
  if (p.lean) { const lx = -Math.cos(p.yaw) * p.lean, lz = Math.sin(p.yaw) * p.lean, hb = rayBoxes(p.pos.x, p.pos.y + 1.64 - p.anim.crouch * 0.44, p.pos.z, lx, 0, lz, LEAN_EYE + 0.22, true); p.leanCap = hb.t < LEAN_EYE + 0.22 ? clamp((hb.t - 0.22) / LEAN_EYE, 0, 1) : 1; } else p.leanCap = 1;
  // 앉기·엎드리기 상태에서는 달리기를 눌러도(모바일: 스틱을 끝까지 밀어도) 일어나지 않는다 — 앉으면 조금 빠른 앉은걸음, 엎드리면 조금 빠른 포복
  //  일어나려면 앉기·엎드리기 버튼을 다시 누르거나 점프
  const low = p.stance !== 'stand', hurry = low && !!sprintKey && mz > 0.3 && !wantAim && !p.heal && !firing;
  p.sprint = !!sprintKey && mz > 0.3 && !wantAim && !p.heal && !p.inWater && !firing && !p.vault && !low && !p.lean;
  p.aiming = !!wantAim && !p.sprint && !p.throwMode && !(p.weapon && ITEMS[p.weapon.id].lob);   // v31 박격포: 조준경 대신 땅의 떨어질 자리 표시 (06_combat_lob.js MortarMark)
  let speed = 4.6;
  if (p.sprint) speed = 6.3 + (p.boost > 60 ? 0.4 : 0);
  if (p.aiming) speed = 2.6;
  if (p.stance === 'crouch') speed = Math.min(speed, hurry ? 3.3 : 2.7); else if (p.stance === 'prone') speed = hurry ? 1.45 : 1.1;
  if (p.lean) speed = Math.min(speed, 2.2);
  if (p.heal) speed = Math.min(speed, 1.9);
  if (p.inWater) speed = 2.3;
  // 부활 중: 움직이거나 쏘면 취소
  if (p.revive) { if (analog > 0.05 || Input.fire || p.sprint) cancelRevive(p); else speed = 0; }
  if (p.recall) { if (analog > 0.05 || Input.fire || p.sprint) Recall.cancel(p); else speed = 0; }   // 리콜 등록 중도 같음
  if (p.weapon && ITEMS[p.weapon.id].moveMul) speed *= ITEMS[p.weapon.id].moveMul;
  if (mz < -0.2) speed *= 0.8;
  speed *= clamp(analog, 0, 1);
  // 점프 버튼: 앞에 넘을 수 있는 창문·담·턱이 있으면 넘기/오르기, 없으면 점프
  let jump = Input.consume('jump');
  // v31.1 박격포 설치 중: 움직이지 않고 스틱·WASD 로 조준(06_combat_lob.js Mortar.step) · 점프·달리기 버튼(Shift) = 해체
  if (Mortar.step(p, dt, mx, mz, jump, !!(Input.keys.ShiftLeft || Input.keys.ShiftRight || Input.touchSprintBtn))) { jump = false; speed = 0; p.sprint = false; }
  p.vaultHint = null;
  if (!p.vault && p.onGround && !p.inWater && p.stance !== 'prone' && !p.revive) {
    p.vaultT = (p.vaultT || 0) - dt;
    if (jump || p.vaultT <= 0) {
      p.vaultT = 0.12;
      const dl = analog > 0.3 ? 1 : 0, vx = dl ? wx : Math.sin(p.yaw), vz = dl ? wz : Math.cos(p.yaw);
      p.vaultPlanC = vaultPlan(p, vx, vz);
    }
    p.vaultHint = p.vaultPlanC ? p.vaultPlanC.kind : null;
    if (jump && p.vaultPlanC) { const pl = vaultPlan(p, p.vaultPlanC.dx, p.vaultPlanC.dz); if (pl) { if (p.throwMode && !p.throwMode.pin) exitThrow(p, true); startVault(p, pl); jump = false; p.vaultPlanC = null; } }
  } else p.vaultPlanC = null;
  p.moving = analog > 0.05 && speed > 0;
  stepPhysics(p, dt, wx, wz, p.vault ? 0 : speed, jump);
  if (p.throwMode) updateThrow(p, dt);
  else if (!p.vault) {
    playerFire(p);
    // 맨손: 누르면 주먹, 누르고 있으면 좌우 번갈아 연타 (던지기 등 다른 동작에 쓴 누름으로는 시작하지 않음)
    if (Input.fire && !p.weapon && (!p.firedThisPress || p.punchHold) && p.fireCd <= 0) { G.camera.getWorldDirection(_aimD); p.punchHold = melee(p, _aimD) || p.punchHold; p.firedThisPress = true; }
    if (!Input.fire) p.punchHold = false;
  }
  // 상호작용 (주변 아이템) · v22 자동 줍기
  updateNearbyLoot(p);
  autoPickup(p, dt);
  // 봇에게 자리를 부탁해 둔 차: 자리가 나면 바로 탄다 (같이 하기 파티원 기기 — 봇은 방장 기기가 움직임)
  if (p.pendingBoard) { const pb = p.pendingBoard; if (p.veh || !p.alive || G.time > pb.until) p.pendingBoard = null; else if (Veh.freeSeats(pb.v) && Veh.nearestEnterable(p, 3) === pb.v) { p.pendingBoard = null; if (Veh.enter(p, pb.v)) HUD.setLoot([]); } }
  p.doorHint = Doors.count ? Doors.near(p) : null;   // v32 앞에 있는 문 (HUD 안내·모바일 버튼 그림)
  if (Input.consume('interact')) {
    const km = !p.revive && nearestKnockedMate(p, 1.9), rp = !km && !p.revive && !p.recall && (Recall.promptFor(p) || SkyTower.promptFor(p)), v = !km && !(rp && rp.act) && Veh.nearestBoardable(p), fv = !km && !(rp && rp.act) && !v && Veh.nearestFlipped(p);
    if (p.revive) cancelRevive(p);
    else if (p.recall) { if (p.recall.sky) SkyTower.cancel(p); else Recall.cancel(p); }
    else if (km) startRevive(p, km);
    else if (rp && rp.act) { if (rp.sky) SkyTower.start(p, rp.sky); else Recall.start(p, rp.tw); }   // v36.6 칼덴 타워 엘리베이터 · 단말기
    else if (v) { const r = Veh.board(p, v); if (r === 'in') HUD.setLoot([]); else if (r === 'wait') HUD.toast('봇 팀원이 자리를 비켜 줍니다…', 'info'); }
    else if (fv) Veh.right(fv, p);   // v33 걸어서 뒤집힌 차 밀어 세우기
    else { const it = HUD.focusItem(), dh = p.doorHint; if (dh && (!it || dh.dist < 1.15)) { if (!Doors.act(dh.d, !dh.d.open, p) && dh.d.open) HUD.toast('문 앞에 누가 있어 닫을 수 없습니다', 'info'); } else if (it) doPickup(p, it); }   // v32 문 여닫기 (아이템이 있으면 문에 아주 가까울 때만)
  }
}
// ---------- 운전 ----------
const DRIVE_IGNORE = ['inspect', 'prone', 'reload', 'w1', 'w2', 'w3', 'w4', 'weaponCycle', 'holster', 'throw', 'throwSwap', 'fireMode', 'jump', 'view'];
// 동승석: 자유 시점 + 조준·사격·장전·무기 교체 (이동은 운전자가)
function updatePassenger(dt, p, v) {
  const adsE = smoothstep01(Cam.ads), sensK = adsE > 0.5 && Cam.si ? (SETTINGS['sens_' + (Cam.si.sens || Cam.si.key)] || 1) / Math.max(1, Cam.zoom) : 1, sens = 0.0023 * SETTINGS.lookSens * sensK;
  p.yaw -= Input.lookX * sens; p.pitch = clamp(p.pitch - Input.lookY * sens, -1.1, 1.0); Input.lookX = Input.lookY = 0;
  for (const k of ['prone', 'holster', 'throw', 'throwSwap', 'jump', 'view', 'w4', 'inspect']) Input.consume(k);   // v23: 탄 채 누른 살펴보기가 내린 뒤에 실행되지 않게
  if (Input.consume('reload')) startReload(p);
  for (const [k, i] of [['w1', 0], ['w2', 1], ['w3', 2]]) if (Input.consume(k)) switchWeapon(p, i);
  if (Input.consume('weaponCycle')) { const order = [0, 1, 2].filter(i => p.inv.weapons[i]); if (order.length) switchWeapon(p, order[(order.indexOf(p.inv.cur) + 1) % order.length]); }
  if (Input.consume('fireMode') && p.weapon && cycleFireMode(p.weapon)) { p.burstQ = 0; Audio.mech('selector', null, p.weapon.id, true); HUD.toast('사격 모드: ' + modeName(p.weapon.id, fireMode(p.weapon))); }
  if (Input.consume('crouch') || Input.consume('seat')) Veh.switchSeat(p);
  if (Input.consume('heal')) usePlayerHeal(p);
  if (Input.consume('drink')) useBoost(p);
  p.aiming = !!((Input.aim || Input.aimToggle) && p.weapon && p.reloadT <= 0 && p.equipT <= 0 && !v.T.closed);   // v31 BRDM: 닫힌 차체 — 몸을 내밀 수 없음
  p.sprint = false; p.moving = false;
  if (!v.T.closed) playerFire(p);
  if (Input.consume('interact')) Veh.exit(p);
  if (Input.consume('ping')) pingInputs(p);
}
function updateDriving(dt) {
  const p = G.player, v = p.veh; if (!v) return;
  if (p.seat > 0) { updatePassenger(dt, p, v); return; }
  const lx = Input.lookX, ly = Input.lookY, sens = 0.0023 * SETTINGS.lookSens;
  p.yaw -= lx * sens; p.pitch = clamp(p.pitch - ly * sens, -0.9, 0.55); Input.lookX = Input.lookY = 0;
  if (Math.abs(lx) + Math.abs(ly) > 0.5) Cam.vLookT = G.time;
  const sp = Math.hypot(v.vx, v.vz);
  // 시점을 놓고 1.3초가 지나면 진행 방향 뒤로 천천히 돌아온다
  if (G.time - (Cam.vLookT || -9) > 1.3 && sp > 2) {
    const head = v.f < -1 ? v.yaw + Math.PI : v.yaw;
    p.yaw += angleDiff(p.yaw, head) * clamp(dt * 2.4, 0, 1); p.pitch = lerp(p.pitch, -0.12, clamp(dt * 1.5, 0, 1));
  }
  let thr = 0, st = 0;
  if (Input.keys.KeyW || Input.keys.ArrowUp) thr += 1;
  if (Input.keys.KeyS || Input.keys.ArrowDown) thr -= 1;
  if (Input.keys.KeyD || Input.keys.ArrowRight) st += 1;
  if (Input.keys.KeyA || Input.keys.ArrowLeft) st -= 1;
  thr += Input.move.z; st += Input.move.x; // 모바일 조이스틱: 위/아래 = 가속/후진, 좌우 = 조향
  // Space(모바일 「브레이크」): 차 = 핸드브레이크(달리며 꺾으면 드리프트) · 말 = 점프 (누를 때 한 번)
  const spc = !!Input.keys.Space;
  v.ctrl.throttle = clamp(thr, -1, 1); v.ctrl.steer = clamp(st, -1, 1); v.ctrl.hand = spc && !v.T.animal;
  if (v.T.animal && spc && !p._spcWas) v.ctrl.jump = true;
  p._spcWas = spc;
  p.fireHold = false; p.aiming = false; p.sprint = false; p.moving = sp > 0.5;
  // v33 뒤집힌 차: R(장전 키) · 모바일은 「세우기」(상호작용 버튼, 불붙으면 하차)
  if (v.flip && Input.consume('reload')) Veh.right(v, p);
  for (const k of DRIVE_IGNORE) if (k !== 'reload' || v.derbyTeam === undefined) Input.consume(k);   // v36.21 차량 난투: R 은 두 번째 능력(10_dm_modes.js 가 받음)
  if (Input.consume('heal')) usePlayerHeal(p);   // v33.3 달리는 중에도 붕대·드링크·진통제 (구급상자·의료 키트는 useConsumable 이 막음)
  if (Input.consume('drink')) useBoost(p);
  if (Input.consume('interact')) { if (IS_TOUCH && v.flip && !(v.burnT > 0)) Veh.right(v, p); else Veh.exit(p); }
  if (Input.consume('ping')) pingInputs(p);
  if (Input.consume('crouch') || Input.consume('seat')) Veh.switchSeat(p);
}
// ---------- 팀 지휘 (핑) ----------
// Y / 핑 버튼: 조준점 근처에 보이는 적이 있으면 '공격', 아니면 그 지점으로 '이동'
//  빠르게 두 번(0.4초 안) → '위험' 표시(빨간 경고: 팀원이 그쪽을 경계하며 엄폐), 길게 누르기(0.55초) → '모여'(따라오기)
//  v23: 핑·지도 마커는 다른 기기의 사람 팀원에게도 보인다 (09_player_ping.js TeamPing — 봇 팀원이 없어도 찍을 수 있다)
let _pingT = -9, _pingPrev = null, _pingHold0 = 0, _pingHoldDone = false;
const rtNow = () => performance.now() / 1000; // 실제 시간 (프레임이 느려도 두 번 누르기 판정이 흔들리지 않게)
const _pv = new THREE.Vector3(), _pc = new THREE.Vector3();
function mateBots(p) { return teamMembers(p).filter((m) => m !== p && m.brain && standing(m)); }
function teamCallout(text, kind) { const ms = mateBots(G.player); if (ms.length) HUD.toast(`${pick(ms).name}: ${text}`, kind || 'info'); }
function setTeamOrder(ord, quiet) {
  const p = G.player; if (!p) return;
  ord.t = G.time; G.teamOrder = ord.kind === 'follow' ? null : ord;
  if (ord.kind === 'follow') TeamPing.followed();   // 사람 팀원에게도 '모여' 알림
  for (const m of mateBots(p)) {
    const b = m.brain; b.thinkT = 0; b.goal = null; b.path = null; b.wantPath = null;
    if (b.investigate && b.investigate.kind === 'order') b.investigate = null;
    if (b.state === 'ORDER' || b.state === 'FOLLOW' || b.state === 'MOVE' || b.state === 'EXPLORE' || b.state === 'LOOT') b.setState('EXPLORE');
  }
  Audio.ping(ord.kind);
  if (!quiet) teamCallout({ follow: '알겠다, 따라간다', move: '이동한다', attack: '목표 확인, 공격한다' }[ord.kind], 'ok');
}
// 조준점이 가리키는 지면·건물 지점 (없으면 null)
function aimPoint(p, maxD) {
  const cam = G.camera, o = cam.position; cam.getWorldDirection(_pv);
  const h = raycastAll(o.x, o.y, o.z, _pv.x, _pv.y, _pv.z, maxD, p);
  return h.type && h.t <= maxD ? { x: o.x + _pv.x * h.t, y: o.y + _pv.y * h.t, z: o.z + _pv.z * h.t } : null;
}
function setDanger(pt) {
  G.danger = { x: pt.x, y: pt.y, z: pt.z, t: G.time };
  for (const m of mateBots(G.player)) { m.brain.thinkT = 0; m.brain.holdCover = null; }
  Audio.ping('danger'); teamCallout('위험 지역 확인, 엄폐한다', 'warn');
}
// 길게 누르기 → 모여 (매 프레임 확인)
function pingHoldCheck() {
  const held = Input.keys.KeyY || Input.pingDown;
  if (!held) { _pingHold0 = 0; _pingHoldDone = false; return; }
  if (!_pingHold0) _pingHold0 = rtNow();
  else if (!_pingHoldDone && rtNow() - _pingHold0 > 0.55 && G.teamSize > 1 && G.player && G.player.alive) {
    _pingHoldDone = true; _pingT = -9;
    G.teamOrder = _pingPrev && _pingPrev.kind !== 'follow' ? _pingPrev : null; // 누르는 순간 찍힌 핑은 취소
    setTeamOrder({ kind: 'follow' });
  }
}
function pingInputs(p) { const q = Input.pingQ.splice(0); if (!q.length) q.push(rtNow()); for (const t of q) playerPing(p, t); }
function playerPing(p, tPress) {
  const now = tPress || rtNow();
  if (!(G.teamSize > 1)) { HUD.toast('핑은 듀오·스쿼드에서 팀원에게 위치를 알릴 때 씁니다'); return; }
  if (!TeamPing.hasMates(p)) { HUD.toast('핑을 볼 팀원이 없습니다', 'warn'); return; }
  // 두 번째 누름: 방금 찍은 핑을 되돌리고 그 자리에 '위험' 표시
  if (now - _pingT < 0.4) {
    _pingT = -9; G.teamOrder = _pingPrev || null;
    const pt = aimPoint(p, 700); if (pt) setDanger(pt); else HUD.toast('너무 멀어서 표시할 수 없습니다', 'warn');
    return;
  }
  _pingT = now; _pingPrev = G.teamOrder;
  const cam = G.camera, o = cam.position; cam.getWorldDirection(_pv);
  // 적: 조준점 2.5° 안에서 실제로 보이는 적 (가장 정면)
  let best = null, bd = Math.cos(2.5 * DEG);
  for (const c of CHARS) {
    if (!c.alive || c.mode !== 'ground' || c.team === p.team) continue;
    c.chest(_pc); const dx = _pc.x - o.x, dy = _pc.y - o.y, dz = _pc.z - o.z, L = Math.hypot(dx, dy, dz);
    if (L > 350 || L < 1) continue;
    const dot = (dx * _pv.x + dy * _pv.y + dz * _pv.z) / L;
    if (dot > bd && losClear(o.x, o.y, o.z, _pc.x, _pc.y, _pc.z)) { bd = dot; best = c; }
  }
  if (best) { setTeamOrder({ kind: 'attack', target: best, x: best.pos.x, y: best.pos.y, z: best.pos.z }); HUD.spot(best, p); return; }
  const pt = aimPoint(p, 700);
  if (!pt) { HUD.toast('너무 멀어서 표시할 수 없습니다', 'warn'); return; }
  setTeamOrder({ kind: 'move', x: pt.x, y: pt.y, z: pt.z });
}
// 지시 유지·해제: 공격 목표 탈락/40초, 이동 지점에서 플레이어가 160m 넘게 멀어지거나 150초
function updateTeamOrder() {
  pingHoldCheck(); TeamPing.update();   // 내 핑을 사람 팀원에게 보내고, 받은 핑의 시간을 센다
  if (G.danger && G.time - G.danger.t > 25) G.danger = null;
  const ord = G.teamOrder, p = G.player; if (!ord) return;
  if (!p || !p.alive) { G.teamOrder = null; return; }
  if (ord.kind === 'attack') {
    if (!ord.target.alive) { G.teamOrder = null; teamCallout('목표 처치 확인', 'ok'); }
    else if (G.time - ord.t > 40) { G.teamOrder = null; teamCallout('목표를 놓쳤다, 따라간다'); }
  // 이동 지시: 땅 위에서 160m 넘게 멀어지면 취소. 수송기·강하 중에는 거리로 취소하지 않는다 (예전엔 비행기에서 찍은 핑이 바로 사라짐)
  } else if (ord.kind === 'move' && ((p.mode === 'ground' && Math.hypot(ord.x - p.pos.x, ord.z - p.pos.z) > 160) || G.time - ord.t > 150)) { G.teamOrder = null; teamCallout('너무 멀어졌다, 따라간다'); }
}
// 사격 입력 처리 (걸을 때·동승석 공용)
function playerFire(p) {
  if (p.weapon && ITEMS[p.weapon.id].lob) { Mortar.input(p); return; }   // v31.1 박격포: 누르면 설치 → 설치됐으면 발사 (06_combat_lob.js)
  p.fireHold = Input.fire;
  // 산탄총·볼트액션은 한 발씩 넣는 중에도 쏘면 장전을 멈추고 바로 사격
  if (Input.fire && p.rl && p.rl.canCancel && p.weapon && p.weapon.mag > 0 && !p.firedThisPress) cancelReload(p);
  if (!p.weapon || p.sprint || p.rl) p.burstQ = 0;
  if (p.weapon && p.fireCd <= 0 && !p.sprint && !p.rl && !p.cycle) {
    const d = ITEMS[p.weapon.id], mode = fireMode(p.weapon);
    // 사격 모드: 연사/저속 연사는 누르는 동안, 단발은 한 번 누를 때 1발, 점사는 한 번 누르면 정해진 발수(3발, Vector 2발 — 손을 떼도 끝까지)
    let want = p.burstQ > 0;
    if (!want && Input.fire && (mode === 'auto' || mode === 'slow' || !p.firedThisPress)) { want = true; if (mode === 'burst' && p.weapon.mag > 0) p.burstQ = d.burstN; }
    if (want) {
      if (p.weapon.mag <= 0) { p.burstQ = 0; if (!p.firedThisPress) { if (!startReload(p)) { Audio.dryfire(); HUD.toast(d.flare ? '다 쓴 플레어건입니다 — 곧 버립니다' : d.rocket ? '빈 발사관입니다 — 곧 버립니다' : d.lob ? '박격포탄이 없습니다' : '탄약이 없습니다'); } } p.firedThisPress = true; }
      else {
        computeAim(p, _aimO, _aimD);
        if (fireWeapon(p, _aimO, _aimD)) {
          p.lastShotT = G.time; p.firedThisPress = true;
          const lmgProne = d.cls === 'LMG' && p.stance === 'prone';
          const rec = d.recoil * attMul(p.weapon, 'recoilMul') * (p.aiming ? 0.7 : 1) * (lmgProne ? 0.4 : p.stance === 'prone' ? 0.6 : p.stance === 'crouch' ? 0.85 : 1);
          p.pitch += rec * 0.011; p.yaw += rnd(-1, 1) * rec * 0.004 * attMul(p.weapon, 'sideMul'); Cam.recoilP += rec * 0.006 / Math.max(1, Cam.zoom * 0.5); Cam.kick += 0.022 * rec; Cam.kickRot += 0.035 * rec;
          if (p.burstQ > 0 && --p.burstQ === 0) p.fireCd = Math.max(p.fireCd, d.burstGap);
        } else p.burstQ = 0;
      }
    }
  }
  if (!Input.fire) p.firedThisPress = false;
}
function computeAim(p, origin, dir) {
  const cam = G.camera;
  cam.getWorldDirection(_cf);
  p.eye(origin);
  if (G.firstPerson || Cam.ads > 0.5) { dir.copy(_cf); return; }
  // 3인칭: 화면 중앙 조준점이 가리키는 지점으로, 캐릭터 눈 위치에서 발사
  const startT = cam.position.distanceTo(origin);
  const h = raycastAll(cam.position.x, cam.position.y, cam.position.z, _cf.x, _cf.y, _cf.z, 800, p);
  let t = h.type && h.t > startT ? h.t : 600;
  const tx = cam.position.x + _cf.x * t, ty = cam.position.y + _cf.y * t, tz = cam.position.z + _cf.z * t;
  origin.x += -Math.cos(p.yaw) * 0.12; origin.z += Math.sin(p.yaw) * 0.12;
  dir.set(tx - origin.x, ty - origin.y, tz - origin.z).normalize();
}
function switchWeapon(p, i) {
  if (!p.inv.weapons[i] || p.inv.cur === i) return;
  p.inv.cur = i; p.equipT = 0.6; p.reloadT = 0; p.cycle = null; p.aiming = false; p.burstQ = 0; p.swing = null; p.setVisibleGear();
  Audio.mech('equip', null, p.inv.weapons[i].id, true);
}
// v22 근접 무기 들기: 총을 넣고(맨손 자리) 허리의 근접 무기를 꺼낸다 (4 · 무기 칸 · X)
function drawMelee(p, say) {
  if (!p.inv.melee) { if (say) HUD.toast('근접 무기가 없습니다'); return; }
  if (p.inv.cur < 0) return;
  p.inv.cur = -1; p.reloadT = 0; p.cycle = null; p.aiming = false; p.burstQ = 0; p.equipT = 0.35; p.swing = null; p.inspectT = 0; p.setVisibleGear();
  if (!(KAnim.ownDraw(p, p.inv.melee) && !p.veh)) Audio.melee('draw', p.inv.melee, null, true);   // v23 근접 무기 스킨 중 전용 꺼내는 소리가 있는 것은 꺼내는 동작에 맞춘 소리(09_player_mskin*.js) — 탑승 중(동작 없음)은 기본 소리
}
// J: 부스트 — 부스트가 낮으면 진통제(큰 것)부터
function useBoost(p) { const id = p.inv.bestBoost(p.boost); if (!id) { HUD.toast('부스트 아이템이 없습니다 (에너지 드링크·진통제)'); return; } useConsumable(p, id); }
// v33.3 차량 안(운전·동승)에서도 붕대 · 에너지 드링크 · 진통제는 바로 쓸 수 있다 — 구급상자·의료 키트만 운전 중이면 차를 멈춘 뒤
const VEH_USE = { bandage: 1, drink: 1, pills: 1 };
const drivingFast = (p) => !!(p.veh && p.seat === 0 && Math.hypot(p.veh.vx || 0, p.veh.vz || 0) > 0.8);
function usePlayerHeal(p) {
  let id = p.inv.bestHeal(p.hp);
  if (id && !VEH_USE[id] && drivingFast(p) && p.hp < ITEMS.bandage.cap && p.inv.count('bandage')) id = 'bandage';   // 달리는 차: 붕대로
  if (!id) { HUD.toast(p.hp >= 100 ? '체력이 가득 찼습니다' : (p.hp >= 75 && (p.inv.count('bandage') || p.inv.count('firstaid')) ? '75 이상은 의료 키트만 회복됩니다' : '회복 아이템이 없습니다')); return; }
  useConsumable(p, id);
}
function useConsumable(p, id) {
  const d = ITEMS[id];
  if (p.knocked) { HUD.toast('기절 중에는 사용할 수 없습니다', 'warn'); return; }
  if (!p.inv.count(id)) { HUD.toast(d.name + ' 없음'); return; }
  if (d.type === 'heal' && p.hp >= d.cap) { HUD.toast(`${d.name}은(는) 체력 ${d.cap}까지만 회복합니다`); return; }
  if (p.heal) return;
  if (!VEH_USE[id] && drivingFast(p)) { HUD.toast(`${d.name}은(는) 차를 멈춘 뒤 사용할 수 있습니다`); return; }
  if (p.throwMode) exitThrow(p);
  beginHeal(p, id); p.reloadT = 0;
  // v33.3 붕대 이어 쓰기: 붕대 2개 이상 · 체력 75% 이하로 시작하면 다 쓸 때마다 다음 붕대 (updateCharTimers) — 움직여 달리거나 쏘거나 맞으면 멈춤
  if (id === 'bandage' && SETTINGS.healChain !== false && p.inv.count('bandage') >= 2 && p.hp <= 75) p.heal.chain = 1;
}
// 회복 시작 (플레이어·봇 공용): 아이템별 소리 — 봇은 가까이 있으면 들린다
function beginHeal(c, id) {
  const d = ITEMS[id];
  c.heal = { id, t: d.time, total: d.time }; c.aiming = false;
  if (c.isPlayer || (G.player && Math.hypot(c.pos.x - G.player.pos.x, c.pos.z - G.player.pos.z) < 18)) Audio.heal(id, 'start', c.pos, c.isPlayer);
}
// ---------- 투척 ----------
// G/투척 버튼 → 투척 준비(총을 내리고 수류탄을 쥠, 궤적 표시) → 사격 버튼을 누르면 핀 뽑기(카운트다운 시작) → 떼면 던짐
//  수류탄은 핀을 뽑고 7초, 연막탄은 3초 뒤 터진다. 쥐고 있다가 시간이 다 되면 손에서 터진다
//  v22: 화염병·충격 수류탄은 닿는 곳에서 바로 (쥐고 있어도 손에서 터지지 않음) · 떼면 팔을 휘둘러 THROW_REL 초 뒤 손을 떠남(06_combat.js queueThrow)
const THROW_POWER = 17;
const NADE_WORD = { frag: '폭발', smoke: '연막', zonegren: '자기장', flash: '섬광', fwork: '불꽃' };
const _tpo = new THREE.Vector3(), _tpd = new THREE.Vector3();
function throwOrigin(p, o, d) { G.camera.getWorldDirection(d); p.eye(o); o.addScaledVector(d, 0.5); return o; }
const throwPower = (type) => THROW_POWER * ((ITEMS[type] && ITEMS[type].power) || 1);
function enterThrow(p, type) {
  if (!type) type = p.inv.throwPick();
  if (!p.inv.count(type)) { HUD.toast('투척 무기가 없습니다'); return false; }
  if (p.knocked || p.veh || p.mode !== 'ground' || p.nadeQ) return false;
  p.swing = null;
  if (p.heal) p.heal = null;
  if (p.revive) cancelRevive(p);
  if (p.recall) Recall.cancel(p);
  p.reloadT = 0; p.cycle = null; p.burstQ = 0; p.aiming = false;
  if (Input.aimToggle) { Input.aimToggle = false; const ab = $('tb_aim'); if (ab) ab.classList.remove('active'); }
  p.throwMode = { type, pin: false, cook: 0, armed: !Input.fire };
  p.inv.throwSel = type;
  Audio.pickup('nade', null, true);
  return true;
}
function exitThrow(p, quiet) { if (!p.throwMode) return; const pin = p.throwMode.pin; p.throwMode = null; if (!quiet) HUD.toast(pin ? '핀을 다시 꽂았습니다' : '투척 취소'); }
function updateThrow(p, dt) {
  const tm = p.throwMode; if (!tm) return;
  if (!p.inv.count(tm.type)) { p.throwMode = null; return; }
  if (!tm.armed) { if (!Input.fire) tm.armed = true; return; }
  if (!tm.pin) { if (Input.fire) { tm.pin = true; tm.cook = 0; Audio.pin(); } return; }
  const D = ITEMS[tm.type], cook = !D.impact;
  tm.cook += dt;
  const left = FUSE[tm.type] - (cook ? tm.cook : 0);
  if (left <= 0) { // 너무 오래 쥐고 있었다
    p.chest(_tpo); _tpd.set(Math.sin(p.yaw), 0, Math.cos(p.yaw));
    const pr = throwItem(p, tm.type, _tpo, _tpd, 0.5, 0); if (pr) pr.inHand = true; p.throwMode = null;
    if (tm.type === 'frag') HUD.toast('수류탄을 너무 오래 쥐고 있었습니다!', 'warn');
    return;
  }
  if (!Input.fire) {
    G.camera.getWorldDirection(_tpd);
    queueThrow(p, tm.type, _tpd, throwPower(tm.type), left);   // 팔을 휘두르다 손을 떠남
    Audio.spoon();
    HUD.toast(cook ? `${D.name} 투척 — ${left.toFixed(1)}초 뒤 ${NADE_WORD[tm.type] || '폭발'}` : `${D.name} 투척`);
    p.throwMode = null; p.firedThisPress = true;
  }
}
// 궤적 미리보기: 실제 투척물과 같은 물리로 첫 충돌 지점까지 (튕겨 굴러가는 것은 제외)
const ThrowViz = (() => {
  const MAXP = 160; let pts = null, ring = null, dot = null, scene = null, area = null;
  const RING_COL = { frag: 0xff8a3d, impact: 0xffb03d, molotov: 0xff5a1a, zonegren: 0x5ab4ff, flash: 0xffffff, smoke: 0xe8eef2, fwork: 0xffd070 }, AREA_R = { molotov: 3.6, zonegren: 5.5 };
  function init(sc) {
    scene = sc;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAXP * 3), 3));
    pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: IS_TOUCH ? 6 : 4, sizeAttenuation: false, transparent: true, opacity: 0.9, depthTest: false, depthWrite: false }));
    pts.frustumCulled = false; pts.renderOrder = 998; pts.visible = false; sc.add(pts);
    ring = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.5, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff8a3d, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false }));
    ring.renderOrder = 999; ring.visible = false; sc.add(ring);
    dot = new THREE.Mesh(new THREE.CircleGeometry(0.12, 16).rotateX(-Math.PI / 2), ring.material); dot.renderOrder = 999; ring.add(dot);
    // v22 화염병·자기장 수류탄: 번질 범위를 얇은 원으로
    area = new THREE.Mesh(new THREE.RingGeometry(0.965, 1, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff8a3d, transparent: true, opacity: 0.6, depthTest: false, depthWrite: false }));
    area.renderOrder = 999; area.visible = false; sc.add(area);
  }
  function predict(o, d, power, arr) {
    let x = o.x, y = o.y, z = o.z, vx = d.x * power, vy = d.y * power + 3.2, vz = d.z * power, n = 0, acc = 0;
    const dt = 1 / 60, put = () => { if (n < MAXP) { arr[n * 3] = x; arr[n * 3 + 1] = y; arr[n * 3 + 2] = z; n++; } };
    put();
    for (let i = 0; i < 360; i++) {
      vy -= GRAVITY * 0.9 * dt;
      const sp = Math.hypot(vx, vy, vz), L = sp * dt, r = rayBoxes(x, y, z, vx / sp, vy / sp, vz / sp, L + 0.1, true);
      if (r.t <= L + 0.1) { const t = Math.max(0, r.t - 0.04); x += vx / sp * t; y += vy / sp * t; z += vz / sp * t; put(); return { n, x, y, z, up: r.ny > 0 }; }
      x += vx * dt; y += vy * dt; z += vz * dt; acc += L;
      const g = groundAt(x, z, y + 0.3);
      if (y < g + 0.08) { y = g + 0.08; put(); return { n, x, y: g, z, up: true }; }
      if (acc > 0.45) { acc = 0; put(); }
    }
    return { n, x, y, z, up: false };
  }
  function update(p) {
    if (!pts) return;
    const on = !!(p && p.alive && p.throwMode && p.mode === 'ground' && !p.veh && G.state === 'play');
    pts.visible = ring.visible = on; if (area) area.visible = false; if (!on) return;
    throwOrigin(p, _tpo, _tpd);
    const ty = p.throwMode.type, arr = pts.geometry.attributes.position.array, r = predict(_tpo, _tpd, throwPower(ty), arr);
    pts.geometry.setDrawRange(1, Math.max(0, r.n - 1)); pts.geometry.attributes.position.needsUpdate = true;
    ring.position.set(r.x, r.y + 0.04, r.z); ring.visible = r.up;
    const col = RING_COL[ty] || 0xff8a3d; if (ring.material.color.getHex() !== col) ring.material.color.setHex(col);
    ring.scale.setScalar(1 + Math.sin(G.time * 6) * 0.08);
    if (area && AREA_R[ty] && r.up) { area.visible = true; area.position.set(r.x, r.y + 0.05, r.z); area.scale.setScalar(AREA_R[ty]); if (area.material.color.getHex() !== col) area.material.color.setHex(col); }
  }
  return { init, update, predict };
})();
// 줍기 목록 순서 (v22): 바라보는 방향·거리 순 (팀원 리콜 카드는 맨 앞) · 상자 안 물건은 상자 자리로 묶고, 안에서는 주워야 할 것(노란색) → 종류 순
const LOOT_ORDER = { weapon: 0, melee: 1, ammo: 2, vest: 3, helmet: 4, bag: 5, att: 6, heal: 7, boost: 8, throw: 9, gold: 10, card: -1 };
let _lootList = [];
function updateNearbyLoot(p) {
  itemsNear(p.pos.x, p.pos.z, 2.6, _near);
  const list = _near.filter(it => Math.abs(it.y - p.pos.y) < 1.6 && (it.id !== 'rcard' || Recall.canTake(p, it)));   // 다른 팀 리콜 카드는 목록에 없음
  const yaw = p.yaw;
  for (const it of list) {
    it._want = lootWant(p, it);
    it._g = Math.abs(angleDiff(yaw, Math.atan2(it.x - p.pos.x, it.z - p.pos.z))) + Math.hypot(it.x - p.pos.x, it.z - p.pos.z) * 0.3 - (it.id === 'rcard' ? 9 : 0) - (it.bx ? 0.4 : 0);
    it._o = (it._want ? 0 : 20) + (LOOT_ORDER[ITEMS[it.id].type] || 0);
  }
  list.sort((a, b) => a._g - b._g || a._o - b._o || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));   // 같은 상자 물건은 자리가 같아 _g 가 같다 → 안에서는 _o 순
  // 상자는 한데 모은다 (같은 상자 물건이 흩어지지 않게: 처음 나온 자리에 전부)
  const out = [], seen = new Set();
  for (const it of list) {
    if (!it.bx) { out.push(it); continue; }
    if (seen.has(it.bx)) continue; seen.add(it.bx);
    for (const o of list) if (o.bx === it.bx) out.push(o);
  }
  _lootList = out;
  HUD.setLoot(out.length > 40 ? out.slice(0, 40) : out);   // 화면 목록은 앞의 몇 개만, 가방 창은 전부 (10_hud.js setLoot)
}
// ---------- v22 자동 줍기 (설정 · 기본 켬) ----------
//  가까이(2m · 상자는 2.4m) 가면 05_items.js autoWant 규칙대로 하나씩 줍는다 — 좋은 총부터, 벽 너머는 안 줍는다
//  쏘기·조준·던지기·넘기·부활·리콜 중에는 쉬고, 주운 것은 모아서 한 줄로 알린다
const _apE = new THREE.Vector3();
let autoT = 0, autoMsg = new Map(), autoMsgT = 0;   // 알림: 이름 → 개수 (같은 것은 합침)
function autoPickup(p, dt) {
  if (autoMsg.size && (autoMsgT -= dt) <= 0) { HUD.toast('자동 줍기 · ' + [...autoMsg].map(([k, n]) => k + (n > 1 ? ' ×' + n : '')).join(', '), 'ok'); autoMsg = new Map(); }
  if (SETTINGS.autoPick === false || G.training) return;   // v23 훈련장에서는 자동 줍기 안 함 (무기고를 지나가기만 해도 줍던 것 — 손으로 줍기는 그대로)
  autoT -= dt; if (autoT > 0) return; autoT = 0.12;
  if (p.knocked || p.veh || p.vault || p.throwMode || p.nadeQ || p.fireHold || p.aiming || p.revive || p.recall || p.mode !== 'ground' || p.inWater || HUD.modalOpen()) return;
  let best = null, bs = -1e9, bn = 0;
  for (const it of _lootList) {
    if (!it.alive || (it.autoNo && G.time < it.autoNo)) continue;
    if (Math.hypot(it.x - p.pos.x, it.z - p.pos.z) > (it.bx ? 2.4 : 2.0)) continue;
    const n = autoWant(p, it); if (n <= 0) continue;
    const s = autoRank(it) - Math.hypot(it.x - p.pos.x, it.z - p.pos.z); if (s > bs) { bs = s; best = it; bn = n; }
  }
  if (!best) return;
  if (!best.bx) { p.eye(_apE); if (!losClear(_apE.x, _apE.y, _apE.z, best.x, best.y + 0.25, best.z)) { best.autoNo = G.time + 1.5; return; } }
  const d = ITEMS[best.id], before = best.count, r = pickupItem(p, best, G.scene, { max: bn, auto: true });
  if (!r.ok) { best.autoNo = G.time + 4; return; }
  autoT = 0.2;
  const got = best.alive ? before - best.count : before;
  { const f = r.fit && r.fit.find((q) => q.id === best.id); if (f) HUD.gearCard('fit', best.id, p.inv.weapons[f.w].id); }   // v45 자동으로 단 부착물
  const nm = d.type === 'gold' || d.type === 'card' ? r.msg : d.type === 'att' && r.fit ? r.msg : d.short || d.name; autoMsg.set(nm, (autoMsg.get(nm) || 0) + (d.type === 'gold' || d.type === 'card' ? 1 : Math.max(1, got))); autoMsgT = 0.8;
  if (d.type === 'weapon' && p.weapon && p.weapon.mag === 0) startReload(p);
  HUD.refreshInventory();
}
// v45 든 무기 버리기 (PC: U 를 0.45초 누르고 있으면 — 잘못 누르지 않게 · 모바일은 무기 칸을 길게 누르면 메뉴)
let dropH = 0;
function dropHold(p, dt) {
  const i = p.inv.cur, id = i >= 0 ? p.inv.weapons[i] && p.inv.weapons[i].id : p.inv.melee;
  if (!Input.keys.KeyU || !id || p.throwMode || p.rl || p.heal || p.mdep || p.nadeQ) { if (dropH) { dropH = Input.keys.KeyU && dropH < 0 ? -1 : 0; HUD.dropRing(0); } return; }
  if (dropH < 0) return; dropH += dt; const nm = i >= 0 ? gunShort(id) : ITEMS[id].name;
  if (dropH < 0.45) { HUD.dropRing(dropH / 0.45, nm + ' 버리기'); return; }
  dropH = -1; HUD.dropRing(0); dropFromInventory(p, G.scene, i >= 0 ? { weapon: i } : { melee: true }); HUD.toast(nm + ' 버림');
}
function doPickup(p, it, opts) {
  if (p.knocked || !p.alive) return;
  const r = pickupItem(p, it, G.scene, opts);
  if (r.ok && r.old && r.old !== it.id) HUD.gearCard('swap', r.old, it.id);   // v45 바꿔 든 총을 그림으로
  else { const f = r.ok && r.fit && r.fit.find((q) => q.id === it.id); if (f) HUD.gearCard('fit', it.id, p.inv.weapons[f.w].id); }
  HUD.toast(r.msg, r.ok ? 'ok' : 'warn');
  if (r.ok && p.weapon && p.weapon.mag === 0 && ITEMS[it.id].type === 'weapon') startReload(p);
  HUD.refreshInventory();
}

// 공용: 재장전/회복/장착 타이머 (플레이어·봇)
function updateCharTimers(c, dt) {
  if (c.punch) updatePunch(c, dt);
  if (c.swing) updateSwing(c, dt);   // v22 근접 무기
  if (c.nadeQ) updateNadeQ(c, dt);   // v22 던지는 중 (손을 떠나기 전)
  if (!c.alive) { c.lean = c.leanA = 0; return; }
  // 기울이기: 목표(방향 × 벽에 막힌 비율)를 부드럽게 따라간다 — 기절·차량·낙하·엎드림에서는 0 으로
  { const lt = c.knocked || c.veh || c.mode !== 'ground' || c.stance === 'prone' ? 0 : (c.lean || 0) * (c.leanCap == null ? 1 : c.leanCap); c.leanA += (lt - c.leanA) * Math.min(1, dt * 11); if (!lt && Math.abs(c.leanA) < 0.003) c.leanA = 0; }
  if (c.pickT > 0) c.pickT = Math.max(0, c.pickT - dt);
  if (c.rollT > 0) c.rollT = Math.max(0, c.rollT - dt);
  if (c.throwAnim > 0) c.throwAnim = Math.max(0, c.throwAnim - dt);
  if (c.spentT > 0) { c.spentT -= dt; if (c.spentT <= 0) discardSpent(c); }   // 판처파우스트: 쏜 뒤 빈 발사관 버리기
  if (c.knocked) { updateKnocked(c, dt); return; }
  if (c.revive) updateRevive(c, dt);
  if (c.recall && !c.recall.net) { if (c.recall.sky) SkyTower.updateUse(c, dt); else Recall.updateReg(c, dt); }
  c.fireCd -= dt; c.bloom = Math.max(0, c.bloom - dt * 2.4 * (c.bloom > 0 ? attMul(c.weapon, 'recoverMul') : 1));
  if (c.equipT > 0) { c.equipT -= dt / attMul(c.weapon, 'equipMul'); if (c.equipT <= 0.25 && c.rig.gunId !== (c.weapon && c.weapon.id)) c.setVisibleGear(); }
  if (c.rl) updateReload(c, dt);
  if (c.cycle) updateCycle(c, dt);
  if (c.slideKick > 0) c.slideKick -= dt;
  if (c.heal) {
    if (c.sprint || (c.isPlayer && c.fireHold && c.weapon)) { c.heal = null; }
    else {
      c.heal.t -= dt;
      if (c.heal.t <= 0) {
        const d = ITEMS[c.heal.id]; let next = false;
        if (c.inv.take(c.heal.id, 1)) {
          if (d.type === 'heal') c.hp = Math.min(Math.max(c.hp, Math.min(d.cap, c.hp + d.heal)), d.cap === 100 ? 100 : Math.max(c.hp, d.cap));
          else c.boost = Math.min(100, c.boost + d.boost);
          next = !!(c.heal.chain && c.isPlayer && c.alive && !c.knocked && c.heal.id === 'bandage' && SETTINGS.healChain !== false && c.inv.count('bandage') > 0 && c.hp < d.cap);
          if (c.isPlayer) { c.healN = (c.healN || 0) + 1; HUD.toast(d.name + ' 사용 완료' + (next ? ` — 이어서 다음 붕대 (${c.inv.count('bandage')}개 남음)` : ''), 'ok'); HUD.refreshInventory(); Audio.heal(c.heal.id, 'done', null, true); }
          ItemFx.healDone(c, c.heal.id);   // v26 회복 아이템 스킨: 다 쓴 순간 효과
        }
        c.heal = null;
        if (next) { beginHeal(c, 'bandage'); c.heal.chain = 1; }
      }
    }
  }
  // 부스트: 서서히 체력 회복
  if (c.boost > 0) { c.boost = Math.max(0, c.boost - dt * 1.6); if (c.hp < 100) c.hp = Math.min(100, c.hp + dt * (c.boost > 60 ? 1.6 : 0.8)); }
}
