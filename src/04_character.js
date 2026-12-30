// ============================================================
// 04_character.js — 관절 캐릭터 모델, 애니메이션, 이동 물리, 히트박스
//  플레이어와 봇이 동일한 클래스/물리/피해 규칙을 공유한다.
// ============================================================
let CHARS = [];                // 경기 중 모든 캐릭터
const STANCE_H = { stand: 1.8, crouch: 1.25, prone: 0.6 };
// ---------- 팀 ----------
const sameTeam = (a, b) => !!a && !!b && a !== b && a.team === b.team;
const standing = (c) => c.alive && !c.knocked;
function teamMembers(c) { return G.teams && G.teams[c.team] ? G.teams[c.team].members : [c]; }
function teamHasStanding(team, except) { for (const m of G.teams[team].members) if (m !== except && standing(m)) return true; return false; }
function teamAlive(T) { for (const m of T.members) if (m.alive) return true; return false; }
function aliveTeamCount() { let n = 0; for (const T of G.teams || []) if (teamAlive(T)) n++; return n; }
// 가까운 기절한 팀원 (부활 대상)
function nearestKnockedMate(c, r) {
  let best = null, bd = r;
  for (const m of teamMembers(c)) {
    if (m === c || !m.alive || !m.knocked || Math.abs(m.pos.y - c.pos.y) > 1.6) continue;
    if (m.revivedBy && m.revivedBy !== c && m.revivedBy.revive) continue;
    const d = Math.hypot(m.pos.x - c.pos.x, m.pos.z - c.pos.z); if (d < bd) { bd = d; best = m; }
  }
  return best;
}
const _matCache = {};
function lam(hex) { return _matCache[hex] || (_matCache[hex] = new THREE.MeshLambertMaterial({ color: hex })); }
// v23 아주 멀리(화면에서 작게) 보이는 캐릭터의 총: 부품 여러 개(그리기 4~10번) 대신 그 총 크기의 상자 하나 (rig.setFar — 11_game.js)
//  gun 은 아직 손에 붙이기 전(부모 없음)이어야 크기가 총 좌표로 잡힌다 · 보이는 메시만 잰다(스킨 효과의 점·선·빛은 빼고)
//  굵기(x·y)는 70% — 총은 대부분 가늘다 · 재질은 몸처럼 안개 상한(Body.charFog)
const GUN_BOX = new THREE.BoxGeometry(1, 1, 1), _gpb = new THREE.Box3(), _gpm = new THREE.Box3(), _gpk = new THREE.Vector3(0.7, 0.7, 1);
let GUN_BOX_MAT = null;
const gunBoxMat = () => GUN_BOX_MAT || (GUN_BOX_MAT = Body.charFog(new THREE.MeshLambertMaterial({ color: 0x2c2e30 })));   // 경기 시작 때 셰이더를 미리 만듦 (11_game.js warmFar)
function gunProxy(gun) {
  _gpb.makeEmpty(); gun.updateMatrixWorld(true);
  gun.traverseVisible((o) => { if (!o.isMesh) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); _gpb.union(_gpm.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); });
  if (_gpb.isEmpty()) return null;
  const m = new THREE.Mesh(GUN_BOX, gunBoxMat());
  _gpb.getSize(m.scale).multiply(_gpk); _gpb.getCenter(m.position); m.castShadow = false;
  return m;
}

// 여성 체형에 맞춘 장비 배율 [x, y, z] (가슴 뼈 · 위팔 뼈 로컬) — 몸통 폭 약 0.9배 · 위팔 굵기 약 0.88배 (04_body.js FEM)
const FEM_GEAR = { vest: [0.92, 1, 0.98], arm: [0.9, 1, 0.9], hip: [1.06, 1, 1.08] };   // hip: 허리에 찬 근접 무기 — 여성 골반이 넓어(04_body.js FEM) 무기가 묻히지 않게 바깥으로
// ---------- 캐릭터 모델 (04_body.js의 뼈대·스킨드 메시 + 05_models_gear.js의 장비) ----------
// look: Body.makeLook(장착 스킨, 몸) 결과. 옛 형식(복장 색 표)이 오면 기본 외형
function buildRig(look) {
  const L = look && look.top ? look : Body.makeLook(null, null);
  const I = Body.instance(L), B = I.B;
  const hiGeo = I.hi.geometry;   // 사실 얼굴을 켜면 머리를 뺀 판(Face.headless)으로 바꿔 끼움
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.add(B.hips);
  root.add(I.hi); root.add(I.lo);
  const arm = (k) => {
    const s = k === 'L' ? 1 : -1, hold = new THREE.Group(); hold.position.set(-s * 0.022, -0.072, 0.004); B['hand' + k].add(hold); // 손바닥 가운데
    return { clav: B['clav' + k], sh: B['sh' + k], el: B['el' + k], hand: B['hand' + k], thumb1: B['thumb1' + k], thumb2: B['thumb2' + k], idx1: B['idx1' + k], idx2: B['idx2' + k], fin1: B['fin1' + k], fin2: B['fin2' + k], hold, side: s };
  };
  const leg = (k) => ({ hip: B['hip' + k], knee: B['knee' + k], foot: B['foot' + k], toe: B['toe' + k], side: k === 'L' ? 1 : -1 });
  const gunMount = new THREE.Group(); B.chest.add(gunMount);
  const backGuns = new THREE.Group(); B.chest.add(backGuns);   // 등에 멘 주무기(손에 없는 것)
  const meleeHip = new THREE.Group(); B.hips.add(meleeHip);     // v22 허리에 찬 근접 무기(손에 없을 때)
  const helmet = new THREE.Group(), vest = new THREE.Group(), pack = new THREE.Group(); B.head.add(helmet); B.chest.add(vest); B.chest.add(pack);
  const vestL = new THREE.Group(), vestR = new THREE.Group(); B.shL.add(vestL); B.shR.add(vestR);   // v23 위팔에 붙는 조끼 부품 (3레벨 어깨 보호대)
  // 초대규모 1부 여성 체형(04_body.js FEM): 조끼·가방은 좁은 몸통에, 어깨 보호대는 가는 위팔에 맞춰 줄임 (뼈 기준이라 위치는 그대로)
  if (L.sex === 'f') { const v = FEM_GEAR.vest, a = FEM_GEAR.arm; vest.scale.set(v[0], v[1], v[2]); pack.scale.set(v[0], v[1], v[2]); vestL.scale.set(a[0], a[1], a[2]); vestR.scale.set(a[0], a[1], a[2]); }
  if (L.sex === 'f') { const h = FEM_GEAR.hip; meleeHip.scale.set(h[0], h[1], h[2]); }
  // 모자 스킨: 머리 뼈에 붙는 단단한 메시. 헬멧을 쓰면 숨긴다
  const hat = new THREE.Group(); B.head.add(hat);
  if (L.hat) { const hm = Body.hatMesh(L.hat); if (hm) hat.add(hm); }
  const chute = Gear.canopy(L.chute); chute.visible = false; root.add(chute);
  const rig = { root, body, hips: B.hips, spine: B.spine, chest: B.chest, neck: B.neck, head: B.head, armL: arm('L'), armR: arm('R'), legL: leg('L'), legR: leg('R'),
    gunMount, reachP: 0, reachK: new THREE.Vector3(0, -1, 0), backGuns, backKey: ['', ''], meleeHip, meleeKey: '', chute, helmet, vest, pack, vestL, vestR, hat, mesh: I.hi, meshLo: I.lo, skel: I.skel, bones: I.list, look: L, gunId: null, gunObj: null, gearKey: '', lod: 0, shadow: true,
    ofx: typeof OutfitFx !== 'undefined' ? OutfitFx.kindsOf(L) : [],   // EXCLUSIVE 옷 효과 종류 (08_outfitfx.js)
    // 장비 단계(0 = 없음): 바뀔 때만 메시 교체 · v23 헬멧·가방 스킨(look.helmet·look.pack) · 멀리(lod 1)는 간략 모델 · 가방은 조끼 레벨에 맞춰 뒤로
    gearLv: [0, 0, 0],
    setGear(h, v, p) {
      const lo = this.lod !== 0, key = h + '|' + v + '|' + p + (lo ? '|lo' : ''); if (this.gearKey === key) return; this.gearKey = key; this.gearLv = [h, v, p];
      for (const [grp, m] of [[helmet, h ? Gear.helmet(h, L.helmet, lo) : null], [vest, v ? Gear.vest(v, lo) : null], [pack, p ? Gear.pack(p, L.pack, lo, v) : null], [vestL, v ? Gear.vestArm(v, 'L', lo) : null], [vestR, v ? Gear.vestArm(v, 'R', lo) : null]]) {
        while (grp.children.length) grp.remove(grp.children[0]);
        if (m) { m.traverse((o) => { if (o.isMesh) o.castShadow = this.shadow; }); grp.add(m); }
      }
      hat.visible = !h && !this.far;
      if (this.face && this.face.capHair) this.face.capHair(!!(h || L.hat));
      if (typeof OutfitFx !== 'undefined') this.ofx = OutfitFx.kindsOf(L, this.gearLv);   // EXCLUSIVE 헬멧·가방 효과는 그 장비를 썼을 때만
    },
    setShadow(on) {
      if (this.shadow === on) return; this.shadow = on;
      this.mesh.castShadow = this.meshLo.castShadow = on;
      if (this.face) this.face.mesh.castShadow = on;
      if (this.real) this.real.setShadow(on);
      for (const grp of [helmet, vest, pack, vestL, vestR, hat, gunMount, backGuns, meleeHip]) grp.traverse((o) => { if (o.isMesh) o.castShadow = on; });
    },
    // 0 = 가까이(정밀), 1 = 멀리(간략)
    setLod(l) { if (this.lod === l) return; this.lod = l; this.mesh.visible = l === 0; this.meshLo.visible = l !== 0; const g = this.gearLv; this.setGear(g[0], g[1], g[2]); this.applyFace(); if (this.gunObj && this.gunObj.userData.setLod) this.gunObj.userData.setLod(l); },
    // 초대규모 1부 사실 얼굴(04_body_head.js) · 사실 몸 한 덩어리(04_body_real.js — 몸통 · 팔 · 손 · 상의 껍질): 원할 때(로비·창고·가까운 캐릭터) + 정밀 메시일 때만. 데이터를 아직 못 받았으면 받는 대로 켬
    face: null, faceWant: false, faceOn: false, real: null, realOn: false,
    setFace(want) {
      want = !!want; if (this.faceWant === want) return; this.faceWant = want;
      if (want && typeof Face !== 'undefined' && !Face.ready) { Face.load(); Face.onReady(() => this.applyFace()); }
      if (want && typeof RealBody !== 'undefined' && !RealBody.ready) { RealBody.load(); RealBody.onReady(() => this.applyFace()); }
      this.applyFace();
    },
    // 외형 탭에서 이목구비만 바꿀 때: 몸은 그대로, 얼굴만 새로 (look 의 얼굴 값을 이 캐릭터 외형에 옮김)
    refreshFace(look) {
      for (const k of ['sex', 'reg', 'sk', 'eyeI', 'fx', 'hs']) { if (look[k] === undefined) delete L[k]; else L[k] = look[k]; }
      if (this.face) { const m = this.face.mesh; if (m.parent) m.parent.remove(m); m.traverse((o) => { if (o.material) [].concat(o.material).forEach((x) => x.dispose()); }); this.face = null; }   // 모양은 캐시가 가짐 — 재질만 버림
      if (this.real) { this.real.dispose(); this.real = null; }   // 몸 모양도 지역·성별 비율을 따르고 목은 얼굴 목 끝에 꿰맴
      this.faceOn = false; this.realOn = false; this.mesh.geometry = hiGeo; this.applyFace();
    },
    applyFace() {
      const near = this.faceWant && this.lod === 0 && !this.far;
      let on = near && typeof Face !== 'undefined' && Face.on && Face.ready, ron = near && typeof RealBody !== 'undefined' && RealBody.on && RealBody.ready;
      if (on && !this.face) { if (Face.busy(L)) { Face.later(this); on = false; } else { try { this.face = Face.make(I, L); } catch (e) { console.error(e); } if (this.face) { this.face.geo = this.face.mesh.geometry; this.face.mesh.castShadow = this.shadow; root.add(this.face.mesh); } else on = false; } }
      // 사실 몸은 얼굴 목 끝 고리에 꿰매므로, 얼굴이 켜지거나 꺼지면(목 끝이 달라짐) 다시 만듦
      const fg = on && this.face ? this.face.geo : null;
      if (ron && this.real && this.real.faceGeo !== fg) { this.real.dispose(); this.real = null; }
      if (ron && !this.real) { try { this.real = RealBody.make(I, L, { hi: hiGeo, face: fg }); } catch (e) { console.error(e); } if (this.real) { this.real.setShadow(this.shadow); root.add(this.real.mesh); } else ron = false; }
      if (on === this.faceOn && ron === this.realOn) return;
      this.faceOn = on; this.realOn = ron;
      // 모자·헬멧: 예전 머리에 맞춘 장비를 사실 머리(+머리카락)에 맞춤 (Face capFit) · 묶은 머리는 속으로
      const cf = on && this.face && this.face.cap, cs = cf ? cf.s : [1, 1, 1];
      for (const grp of [helmet, hat]) { grp.scale.set(cs[0], cs[1], cs[2]); grp.position.z = cf ? cf.z : 0; }
      if (this.face && this.face.capHair) this.face.capHair(!!(this.gearLv[0] || L.hat));
      if (this.face) { this.face.mesh.visible = on; this.face.mesh.geometry = on && ron && this.real && this.real.faceGeo ? Face.noSkirt(this.face.geo) : this.face.geo; }   // 몸이 목에 꿰매지면 얼굴의 목 띠는 뺌
      if (this.real) this.real.mesh.visible = ron;
      this.mesh.geometry = ron ? RealBody.cutBody(hiGeo, on, true) : on ? Face.headless(hiGeo) : hiGeo;
    },
    // v23 아주 멀리(120m 밖이면서 화면에서 키 5화소 미만, 또는 캐릭터 안개 상한이 걸리기 시작하는 거리 밖 — 11_game.js charView loD): 손의 총은 상자 하나로,
    //  헬멧·조끼·가방·모자·허리의 근접 무기는 숨김 → 캐릭터 하나 그리기 10~16번이 2번으로 (몸 실루엣은 그대로)
    //  상한이 걸리는 자리에서 바꾸므로 장비만 더 옅게 안개에 묻히는 구간이 없고, 총과 상자의 안개도 같아 바뀌는 순간 튀지 않는다
    far: false, gunProxy: null,
    setFar(f) {
      if (this.far === f) return; this.far = f;
      if (this.gunObj && this.gunProxy) { this.gunObj.visible = !f; this.gunProxy.visible = f; }
      for (const grp of [helmet, vest, pack, vestL, vestR, meleeHip]) grp.visible = !f;
      hat.visible = !f && !this.gearLv[0];
      this.applyFace();
    },
  };
  return rig;
}

class Character {
  constructor(opts) {
    this.id = opts.id; this.name = opts.name; this.isPlayer = !!opts.isPlayer;
    this.look = opts.look && opts.look.top ? opts.look : Body.makeLook(null, null);
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3();
    this.yaw = 0; this.pitch = 0; this.bodyYaw = 0;
    this.hp = 100; this.boost = 0; this.alive = true;
    this.stance = 'stand'; this.mode = 'plane'; this.onGround = false; this.inWater = false;
    this.lean = 0; this.leanA = 0;   // 기울이기: lean = -1 왼쪽 · 0 · +1 오른쪽(목표), leanA = 부드럽게 따라가는 값. 상체·눈·피격 판정이 그쪽으로 옮겨 감
    this.sprint = false; this.aiming = false; this.moving = false;
    this.inv = new Inventory(this);
    this.kills = 0; this.meleeKills = 0; this.damageDealt = 0; this.deathTime = 0; this.place = 0;
    this.fireCd = 0; this.rl = null; this.cycle = null; this.slideKick = 0; this.equipT = 0; this.bloom = 0;
    this.heal = null; // {id, t, total}
    this.rig = buildRig(this.look); this.root = this.rig.root;
    if (!this.isPlayer) {   // v22: 안 보이는(멀리 있는) 캐릭터는 관절 행렬 계산을 건너뜀 (내 캐릭터는 1인칭에서 숨겨도 그대로)
      this.root.updateMatrixWorld = rootMatrixWorld;
      //  v23 멀리서 숨기는 장비 묶음(헬멧·조끼·가방·어깨·모자·허리 근접 무기·등의 총·낙하산)도 숨은 동안은 통째로 건너뜀. 손의 총(gunObj)은 총구 자리를 읽으므로 그대로
      const r = this.rig; for (const g of [r.helmet, r.vest, r.pack, r.vestL, r.vestR, r.hat, r.meleeHip, r.backGuns, r.chute]) g.updateMatrixWorld = rootMatrixWorld;
    }
    this.anim = { phase: 0, crouch: 0, prone: 0, aim: 0, flinch: 0, flinchDir: 1, land: 0, dead: 0, fall: 0, chute: 0, speed: 0, armed: 0, stepAcc: 0 };
    this.lastAttacker = null; this.lastDamageT = -99; this.outsideZoneT = 0;
    // 팀·기절·부활
    this.team = opts.team || 0; this.slot = 0;
    this.knocked = false; this.knockN = 0; this.knockedBy = null; this.knocks = 0; this.revives = 0;
    this.revive = null;      // 내가 부활시키는 중: { tgt, t, total }
    this.revivedBy = null;   // 나를 부활시키는 팀원
    // 넘기·낙하·줍기·투척 동작
    this.vault = null;       // { kind:'vault'|'climb', t, dur, x0..z1, top }
    this.airT = 0; this.rollT = 0; this.pickT = 0; this.throwAnim = 0;
    this.throwMode = null;   // 플레이어: 투척 준비 { type, pin, cook, armed }
  }
  get height() { return STANCE_H[this.stance]; }
  // 장전 남은 시간(읽기) / 0을 넣으면 장전 취소
  get reloadT() { return this.rl ? Math.max(1e-4, this.rl.total - this.rl.t) : 0; }
  set reloadT(v) { if (!v) this.rl = null; }
  get weapon() { return this.inv.current(); }
  // v22 손에 든 근접 무기 id — 총을 넣었고(맨손 자리) 근접 무기가 있을 때
  get melee() { return !this.inv.current() && !this.knocked ? this.inv.melee : null; }
  forward(out) { out.set(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch)); return out; }
  eye(out) {
    const a = this.anim;
    if (a.prone > 0.5) out.set(this.pos.x + Math.sin(this.bodyYaw) * 1.45, this.pos.y + 0.42, this.pos.z + Math.cos(this.bodyYaw) * 1.45);
    else { const lk = this.leanA || 0; out.set(this.pos.x - Math.cos(this.yaw) * lk * LEAN_EYE, this.pos.y + 1.64 - a.crouch * 0.44 - Math.abs(lk) * 0.06, this.pos.z + Math.sin(this.yaw) * lk * LEAN_EYE); }
    return out;
  }
  chest(out) {
    if (this.anim.prone > 0.5) return out.set(this.pos.x + Math.sin(this.bodyYaw) * 1.05, this.pos.y + 0.28, this.pos.z + Math.cos(this.bodyYaw) * 1.05);
    const lk = (this.leanA || 0) * LEAN_EYE * 0.6; return out.set(this.pos.x - Math.cos(this.yaw) * lk, this.pos.y + 1.25 - this.anim.crouch * 0.36, this.pos.z + Math.sin(this.yaw) * lk);
  }
  // 이 캐릭터가 이 총에 입힌 스킨 (사람: 장착 목록 glook, 봇: 없음)
  skinOf(id) { const s = this.glook && this.glook[id]; return s && typeof GSKINS !== 'undefined' && GSKINS[s] && GSKINS[s].gun === id ? s : null; }
  setVisibleGear() {
    const r = this.rig, inv = this.inv;
    const lv = (g) => (g && ITEMS[g.id] && ITEMS[g.id].lvl) || (g ? 1 : 0);
    r.setGear(lv(inv.gear.helmet), lv(inv.gear.vest), lv(inv.gear.bag));
    const w = this.dance ? null : this.weapon, sk = w ? this.skinOf(w.id) : null, gid = w && this.equipT <= 0.25 && !this.knocked ? w.id + '|' + attStr(w.att) + '|' + (sk || '') : null;   // v23 춤추는 동안은 총을 등에
    // 등에 멘 주무기: 1번은 왼쪽 어깨 위로, 2번은 오른쪽 어깨 위로 비스듬히 (가방이 있으면 가방 위)
    for (let i = 0; i < 2; i++) {
      const bw = inv.weapons[i], inHand = !this.dance && i === inv.cur && this.equipT <= 0.25 && !this.knocked;   // v23 춤추는 동안은 손의 총도 등에
      const bsk = bw ? this.skinOf(bw.id) : null, key = bw && !inHand ? bw.id + '|' + attStr(bw.att) + '|' + lv(inv.gear.bag) + lv(inv.gear.vest) + '|' + (bsk || '') : '';
      if (r.backKey[i] === key) continue;
      r.backKey[i] = key;
      const old = r.backGuns.getObjectByName('back' + i); if (old) r.backGuns.remove(old);
      if (!key) continue;
      // 등 뒤 거리: 가방(레벨·조끼에 따라 두께가 다름) 바깥 → 없으면 조끼 등판 바깥 → 맨몸 · 데모: 등의 총은 간략 모델('lo')
      const g = buildGunMesh(bw.id, bw.att, bsk, 'lo'), s = i === 0 ? 1 : -1, zb = (inv.gear.bag ? Gear.packBack(lv(inv.gear.bag), lv(inv.gear.vest)) - 0.012 : inv.gear.vest ? Gear.vestBack(lv(inv.gear.vest)) - 0.03 : -0.16) - i * 0.045;
      g.name = 'back' + i; g.traverse((o) => { if (o.isMesh) o.castShadow = r.shadow; });
      _bz.set(s * 0.42, 0.9, 0).normalize(); _bx.set(0, 0, -1); _by.crossVectors(_bz, _bx);
      g.quaternion.setFromRotationMatrix(_bm.makeBasis(_bx, _by, _bz));
      g.position.set(0, 0.04, zb).addScaledVector(_bz, -0.05);
      r.backGuns.add(g);
      // 손에서 등으로 옮긴 울트라레어 총: 손에서는 사라지고 등에서 빛 띠와 함께 나타남
      if (bsk && r.gunBase === bw.id + '|' + i && typeof GunSkin !== 'undefined' && this.root.visible && !!this.root.parent && (!G.camera || this.pos.distanceTo(G.camera.position) < 45)) GunSkin.draw(g, 0.4, this, true);
    }
    if (r.gunId !== gid) {
      // 울트라레어 스킨: 다른 총으로 바꾸거나 넣으면 손을 떠난 자리에서 사라지고, 새 총은 빛 띠와 함께 나타난다 (부착물만 바뀌면 효과 없음)
      const base = gid ? w.id + '|' + inv.cur : null, swap = base !== r.gunBase;
      const fx = swap && typeof GunSkin !== 'undefined' && this.root.visible && !!this.root.parent && (!G.camera || this.pos.distanceTo(G.camera.position) < 45);
      if (fx && r.gunObj) GunSkin.holster(r.gunObj, 0.3, this);
      while (r.gunMount.children.length) r.gunMount.remove(r.gunMount.children[0]);
      r.gunObj = gid ? buildGunMesh(w.id, w.att, sk) : null; if (gid && hushed(w)) Audio.hushWant(w.id);   // 소음기 소리를 미리 만들어 둠
      if (r.gunObj) { r.gunObj.rotation.y = 0; if (r.gunObj.userData.setLod) r.gunObj.userData.setLod(r.lod); }   // 데모: 손의 총도 거리 단계 (rig.setLod)
      r.gunProxy = r.gunObj && !this.isPlayer ? gunProxy(r.gunObj) : null;   // 아주 멀리서 보일 상자 (손에 붙이기 전에 크기를 잰다 · 내 캐릭터는 늘 가까움)
      if (r.gunProxy) { r.gunObj.visible = !r.far; r.gunProxy.visible = r.far; r.gunMount.add(r.gunProxy); }
      if (r.gunObj) { r.gunMount.add(r.gunObj); if (fx) GunSkin.draw(r.gunObj, 0.3, this); }
      r.gunId = gid; r.gunBase = base;
    }
  }
}

const _bx = new THREE.Vector3(), _by = new THREE.Vector3(), _bz = new THREE.Vector3(), _bm = new THREE.Matrix4();
// ---------- 히트박스 (구 목록) ----------
// v22: 캐릭터 뿌리의 행렬 갱신 — 화면에 안 그리는(root.visible=false: 봇 표시 거리 밖·수송기 안) 캐릭터는 관절 60여 개의 행렬 계산을 통째로 건너뛴다
//  (한 판 75명이면 매 프레임 노드 4천여 개 → 보이는 캐릭터만). 맞힘 판정(hitSpheres)·총구 위치(gunObj)는 안 보이는 캐릭터의 관절을 쓰지 않는다
function rootMatrixWorld(force) { if (this.visible) THREE.Object3D.prototype.updateMatrixWorld.call(this, force); }
function hitSpheres(c, out) {
  out.length = 0; if (!c.alive || c.mode === 'plane') return out;
  const a = c.anim, x = c.pos.x, y = c.pos.y, z = c.pos.z;
  if (a.prone > 0.5) {
    const fx = Math.sin(c.bodyYaw), fz = Math.cos(c.bodyYaw);
    out.push({ x: x + fx * 1.62, y: y + 0.3, z: z + fz * 1.62, r: 0.15, part: 'head' });
    out.push({ x: x + fx * 1.15, y: y + 0.26, z: z + fz * 1.15, r: 0.27, part: 'body' });
    out.push({ x: x + fx * 0.75, y: y + 0.24, z: z + fz * 0.75, r: 0.25, part: 'body' });
    out.push({ x: x + fx * 0.3, y: y + 0.2, z: z + fz * 0.3, r: 0.22, part: 'legs' });
  } else {
    const k = a.crouch, lk = (c.leanA || 0) * LEAN_EYE, lx = -Math.cos(c.yaw) * lk, lz = Math.sin(c.yaw) * lk;   // 기울이면 머리·윗몸 판정도 옆으로
    out.push({ x: x + lx, y: y + 1.66 - k * 0.45 - Math.abs(lk) * 0.12, z: z + lz, r: 0.15, part: 'head' });
    out.push({ x: x + lx * 0.6, y: y + 1.3 - k * 0.38, z: z + lz * 0.6, r: 0.27, part: 'body' });
    out.push({ x: x + lx * 0.2, y: y + 0.95 - k * 0.36, z: z + lz * 0.2, r: 0.25, part: 'body' });
    out.push({ x, y: y + 0.5 - k * 0.2, z, r: 0.22, part: 'legs' });
  }
  return out;
}

// ---------- 이동 물리 ----------
const _boxes = [];
function collideChar(c) {
  const r = CHAR_R, feet = c.pos.y, head = feet + c.height;
  queryBoxes(c.pos.x - 1, c.pos.z - 1, c.pos.x + 1, c.pos.z + 1, _boxes);
  for (let it = 0; it < 3; it++) {
    let moved = false;
    for (const b of _boxes) {
      if (b.y1 <= feet + STEP_H || b.y0 >= head) continue;
      const px = clamp(c.pos.x, b.x0, b.x1), pz = clamp(c.pos.z, b.z0, b.z1);
      const dx = c.pos.x - px, dz = c.pos.z - pz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      moved = true;
      if (d2 > 1e-9) {
        const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, push = r - d;
        c.pos.x += nx * push; c.pos.z += nz * push;
        const vn = c.vel.x * nx + c.vel.z * nz; if (vn < 0) { c.vel.x -= vn * nx; c.vel.z -= vn * nz; }
      } else { // 중심이 박스 내부: 최소 침투 축으로 밀어냄
        const pen = [[c.pos.x - b.x0 + r, -1, 0], [b.x1 - c.pos.x + r, 1, 0], [c.pos.z - b.z0 + r, 0, -1], [b.z1 - c.pos.z + r, 0, 1]].sort((p, q) => p[0] - q[0])[0];
        c.pos.x += pen[1] * pen[0]; c.pos.z += pen[2] * pen[0];
      }
    }
    if (!moved) break;
  }
  Veh.pushChar(c);
  const lim = HALF - 3;
  c.pos.x = clamp(c.pos.x, -lim, lim); c.pos.z = clamp(c.pos.z, -lim, lim);
  if (G.island) Island.clamp(c);   // 스타트 섬 밖(바다)으로는 못 나감
}
// wx, wz: 원하는 이동 방향(정규화), speed: 목표 속도
function stepPhysics(c, dt, wx, wz, speed, jump) {
  if (c.vault) { updateVault(c, dt); return; }
  if (c.rollT > 0) speed = Math.max(speed, 3.2); // 구르는 동안은 앞으로 밀려 나간다
  // v37 난투전: 돌진(c.dashT 까지 그 방향으로 12m/s) · 광폭화(이동 ×1.15) — 10_dm_modes.js
  const dashing = c.dashT > G.time && !c.inWater;
  if (dashing) { wx = c.dashX; wz = c.dashZ; speed = 12; } else if (c.bzT > G.time && G.dm && G.dm.brawl) speed *= 1.15;
  const accel = dashing ? 120 : c.onGround || c.inWater ? 34 : 5;
  c.vel.x += clamp(wx * speed - c.vel.x, -accel * dt, accel * dt);
  c.vel.z += clamp(wz * speed - c.vel.z, -accel * dt, accel * dt);
  if (jump && c.onGround && !c.inWater) {
    if (c.stance !== 'stand') c.stance = 'stand';
    else { c.vel.y = 5.6; c.onGround = false; }
  }
  // 이동 (큰 dt는 분할)
  const sub = Math.max(1, Math.ceil(Math.hypot(c.vel.x, c.vel.z) * dt / 0.25));
  for (let s = 0; s < sub; s++) { c.pos.x += c.vel.x * dt / sub; c.pos.z += c.vel.z * dt / sub; collideChar(c); }
  // 수직
  const g = groundAt(c.pos.x, c.pos.z, c.pos.y);
  const deep = g < WATER_Y - 1.25;
  if (deep && c.pos.y <= WATER_Y - 1.2) { // 수영
    c.inWater = true; c.stance = 'stand'; c.vel.y = 0; c.pos.y = WATER_Y - 1.25; c.onGround = false; c.airT = 0; return;
  }
  c.inWater = false;
  c.vel.y -= GRAVITY * dt;
  c.pos.y += c.vel.y * dt;
  if (c.vel.y > 0) { const ceil = ceilingAt(c.pos.x, c.pos.z, c.pos.y + c.height - 0.1); if (c.pos.y + c.height > ceil) { c.pos.y = ceil - c.height; c.vel.y = 0; } }
  const g2 = groundAt(c.pos.x, c.pos.z, c.pos.y);
  if (c.pos.y <= g2) {
    if (!c.onGround) landImpact(c, -c.vel.y);
    c.pos.y = g2; c.vel.y = 0; c.onGround = true;
  } else if (c.onGround && c.vel.y <= 0 && c.pos.y - g2 < 0.5) { c.pos.y = g2; c.vel.y = 0; }
  else c.onGround = false;
  c.airT = c.onGround ? 0 : c.airT + dt;
}
// 착지: 낙하 속도(m/s)에 따라 가볍게 굽힘 → 크게 웅크림 → 앞구르기. 피해는 약 4.5m(13.5m/s)부터, 예전보다 완만하게
//  (예전: 3.6m부터 ×7 → 2층 지붕에서 뛰어내려도 28 피해. 지금: 6.4m 약 11, 10m 약 29, 20m 약 66, 30m 약 95)
const FALL_SAFE = 13.5, FALL_K = 4.5, ROLL_T = 0.7;
function landImpact(c, v) {
  if (v < 6) return;
  const hs = Math.hypot(c.vel.x, c.vel.z), a = c.anim;
  if (v > FALL_SAFE) applyDamage(c, (v - FALL_SAFE) * FALL_K, 'fall', null, 'fall');
  if (!c.alive) return;
  if (v > 11.5 && (hs > 1.8 || v > 15) && c.stance !== 'prone' && !c.knocked && !c.inWater) { c.rollT = ROLL_T; c.rollYaw = hs > 1 ? Math.atan2(c.vel.x, c.vel.z) : c.bodyYaw; }
  else a.land = Math.max(a.land, v > 9 ? 1 : 0.55);
  Audio.land(c.pos, c.isPlayer, v / 11, stepFloor(c.pos.x, c.pos.z, groundAt(c.pos.x, c.pos.z, c.pos.y)));
  if (c.isPlayer && v > 10) G.shake = Math.max(G.shake || 0, clamp((v - 10) / 12, 0.15, 0.6));
}
// ---------- 넘기 / 오르기 ----------
// (x,z) 지점의 장애물 기둥: 발 높이 기준 가슴 아래에서 시작하는 박스들의 최고 높이 top, 그 위 첫 천장 ceil
const _vcol = { top: 0, ceil: 0 };
function vaultColumn(x, z, feet) {
  let top = -1e9, ceil = 1e9;
  const list = W.grid[cellIndex(x, z)];
  for (let n = 0; n < list.length; n++) {
    const b = list[n];
    if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1 || b.y1 <= feet + 0.05) continue;
    if (b.y0 < feet + 1.45 && b.y1 > top) top = b.y1;
  }
  if (top > -1e9) for (let n = 0; n < list.length; n++) {
    const b = list[n];
    if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && b.y0 >= top - 0.01 && b.y0 < ceil) ceil = b.y0;
  }
  _vcol.top = top; _vcol.ceil = ceil; return _vcol;
}
// y 높이에 서 있을 때 몸(무릎~머리 h)이 들어갈 공간이 있는지
function roomAt(x, z, y, h) {
  const list = W.grid[cellIndex(x, z)];
  for (let n = 0; n < list.length; n++) { const b = list[n]; if (x >= b.x0 - CHAR_R * 0.7 && x <= b.x1 + CHAR_R * 0.7 && z >= b.z0 - CHAR_R * 0.7 && z <= b.z1 + CHAR_R * 0.7 && b.y1 > y + STEP_H && b.y0 < y + h) return false; }
  return true;
}
// 정면(dx,dz) 장애물을 넘을 수 있는지: 얇고 낮으면(≤1.4m, 두께 ≤1.35m) 넘기, 위가 넓으면(≤2.05m) 오르기
function vaultPlan(c, dx, dz) {
  if (!c.onGround || c.inWater || c.veh || c.knocked || c.vault || c.stance === 'prone' || c.mode !== 'ground') return null;
  const feet = c.pos.y, x = c.pos.x, z = c.pos.z, px = -dz, pz = dx;
  let d0 = -1, top = 0;
  for (let d = 0.3; d <= 0.95; d += 0.08) { const q = vaultColumn(x + dx * d, z + dz * d, feet); if (q.top > feet + STEP_H + 0.02) { d0 = d; top = q.top; break; } }
  if (d0 < 0 || top - feet > 2.05) return null;
  // 장애물을 따라가며 두께·최고 높이·위 공간 (몸통 폭 ±0.2m 세 줄)
  let topMax = top, gapMin = 9, d1 = -1;
  for (let d = d0 + 0.04; d <= d0 + 1.6; d += 0.06) {
    let ct = -1e9, cc = 1e9;
    for (const s of [0, -0.2, 0.2]) { const q = vaultColumn(x + dx * d + px * s, z + dz * d + pz * s, feet); if (q.top > ct) ct = q.top; if (q.top > feet + STEP_H + 0.02 && q.ceil < cc) cc = q.ceil; }
    if (ct <= feet + STEP_H + 0.02) { d1 = d; break; }
    if (ct > topMax) topMax = ct;
    if (cc - ct < gapMin) gapMin = cc - ct;
    if (topMax - feet > 2.05) return null;
  }
  const h = topMax - feet;
  // 넘기
  if (d1 > 0 && h <= 1.4 && gapMin >= 0.7) {
    const L = d1 + 0.42, lx = x + dx * L, lz = z + dz * L, gl = groundAt(lx, lz, topMax);
    if (gl <= topMax + 0.05 && roomAt(lx, lz, gl, 1.7)) {
      const drop = topMax - gl, y1 = drop <= 1.3 ? gl : topMax - 0.35;
      return { kind: 'vault', x0: x, y0: feet, z0: z, x1: lx, y1, z1: lz, top: topMax, land: drop <= 1.3, dur: 0.48 + 0.17 * h, dx, dz, d0 };
    }
  }
  // 오르기: 앞면 높이 그대로 0.45m 이상 이어지는 평평한 윗면
  if (h <= 2.05) {
    const C = d0 + 0.45, cx = x + dx * C, cz = z + dz * C;
    for (const s of [0, -0.2, 0.2]) { const q = vaultColumn(cx + px * s, cz + pz * s, feet); if (Math.abs(q.top - top) > 0.12) return null; }
    const gc = groundAt(cx, cz, top);
    if (Math.abs(gc - top) > 0.12 || !roomAt(cx, cz, gc, 1.25)) return null;
    for (let d = d0; d <= C; d += 0.1) { const q = vaultColumn(x + dx * d, z + dz * d, feet); if (q.ceil - q.top < 1.0) return null; }
    return { kind: 'climb', x0: x, y0: feet, z0: z, x1: cx, y1: gc, z1: cz, top, land: true, crouch: !roomAt(cx, cz, gc, 1.8), dur: 0.55 + 0.3 * (top - feet), dx, dz, d0 };
  }
  return null;
}
function startVault(c, plan) {
  c.vault = Object.assign({ t: 0 }, plan);
  c.heal = null; c.aiming = false; c.sprint = false; c.burstQ = 0; c.onGround = false; c.rollT = 0;
  if (c.revive) cancelRevive(c, true);
  c.bodyYaw = Math.atan2(plan.dx, plan.dz);
  if (plan.kind === 'climb' || c.stance === 'prone') c.stance = 'stand';
  Audio.vault(c.pos, c.isPlayer);
  G.noises.push({ x: c.pos.x, y: c.pos.y, z: c.pos.z, t: G.time, r: 16, by: c, kind: 'step' });
}
function updateVault(c, dt) {
  const V = c.vault; V.t += dt;
  const u = Math.min(1, V.t / V.dur), px = c.pos.x, py = c.pos.y, pz = c.pos.z;
  const s = V.kind === 'vault' ? sstep(0, 1, u) : sstep(0.32, 1, u);
  const peak = V.top + (V.kind === 'vault' ? 0.1 : 0.04), a = V.kind === 'vault' ? 0.45 : 0.62;
  c.pos.x = lerp(V.x0, V.x1, s); c.pos.z = lerp(V.z0, V.z1, s);
  c.pos.y = u < a ? lerp(V.y0, peak, V.kind === 'vault' ? Math.sin(u / a * Math.PI / 2) : sstep(0, 1, u / a)) : lerp(peak, V.y1, V.kind === 'vault' ? 1 - Math.cos((u - a) / (1 - a) * Math.PI / 2) : sstep(0, 1, (u - a) / (1 - a)));
  if (dt > 0) c.vel.set((c.pos.x - px) / dt, (c.pos.y - py) / dt, (c.pos.z - pz) / dt);
  c.onGround = false; c.airT = 0;
  if (u >= 1) {
    c.vault = null;
    if (V.kind === 'vault') { c.vel.set(V.dx * 3.2, V.land ? 0 : -1.5, V.dz * 3.2); c.onGround = V.land; }
    else { c.vel.set(0, 0, 0); c.onGround = true; if (V.crouch) c.stance = 'crouch'; }
    collideChar(c);
    if (V.land) Audio.land(c.pos, c.isPlayer, 0.6, stepFloor(c.pos.x, c.pos.z, c.pos.y));
  }
}
// 캐릭터끼리 겹침 방지
function separateChars() {
  for (let i = 0; i < CHARS.length; i++) {
    const a = CHARS[i]; if (!a.alive || a.mode !== 'ground' || a.veh) continue;
    for (let j = i + 1; j < CHARS.length; j++) {
      const b = CHARS[j]; if (!b.alive || b.mode !== 'ground' || b.veh) continue;
      const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d2 = dx * dx + dz * dz;
      if (d2 > 0.49 || d2 < 1e-6 || Math.abs(a.pos.y - b.pos.y) > 1.5) continue;
      const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, ma = !a.net || a.net.mine, mb = !b.net || b.net.mine;
      if (!ma && !mb) continue;
      const p = (0.7 - d) / (ma && mb ? 2 : 1), pa = ma ? p : 0, pb = mb ? p : 0; // 다른 기기 캐릭터는 밀지 않는다
      a.pos.x -= nx * pa; a.pos.z -= nz * pa; b.pos.x += nx * pb; b.pos.z += nz * pb;
    }
  }
}

// 애니메이션은 04_motion.js
