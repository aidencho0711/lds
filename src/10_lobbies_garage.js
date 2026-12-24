// ============================================================
// 10_lobbies_garage.js — v42.3 로비 캐릭터 뒤 「마지막으로 건드린 차량」 (크리스마스 업데이트 v2)
//  · 마지막 차량 = SETTINGS.lveh (차종 'uaz' · 'sedan' …) — 경기에서 운전석·동승석에 탈 때(08_vehicle.js enter) · 창고에서 그 차종 스킨을 장착하거나 도색할 때(10_eco.js)
//    설정이라 계정(서버 설정)과 함께 저장 · 다른 기기에서도 같음
//  · 보이는 차: 그 차종 + 내가 장착한 그 차종 스킨(없으면 기본 차) + 고른 도색 + 업그레이드 레벨 — 경기에서 타는 내 차와 같은 모습
//  · 파티원: 외형 묶음 myLook().lvh(차종) + veh(차종별 스킨) · vp(도색) · ev(레벨) — 모두가 모두의 차를 봄 (10_social.js memberInfo 의 look)
//    lvh 를 보내지 않는 옛 빌드 파티원 · 아직 아무 차도 타지 않은 사람은 차를 두지 않음
//  · 자리: 캐릭터 뒤(카메라에서 캐릭터를 지나는 방향으로 차 크기만큼 더) · 카메라 쪽을 비스듬히 봄 — 캐릭터를 가리지 않고 앞모습·옆모습이 함께 보이게
//    가운데(나)는 오른쪽 앞을, 파티원 차는 바깥쪽을 봄 · 진열(상점·창고) · 옷 보기 · 장전 미리보기 중에는 숨김
//  · 성능: 지오메트리는 VehModels 가 차종·스킨마다 공유(같은 차 4대도 지오메트리 1벌) · 0.25초마다 바뀐 자리만 다시 지음 · 파티원 차는 그림자 없음
//    받기 전인 실제 차(05_models_vskin_real.js)는 먼저 기본 모양으로 두고, 다 받으면 그 모습으로 다시 지음
// ============================================================
const LobbyGarage = (() => {
  const own = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
  const okType = (t) => typeof t === 'string' && own(VEH_SKIN_TYPES, t);
  // 내 차 (null = 아직 탄 차 없음)
  function mine() {
    const t = SETTINGS.lveh; if (!okType(t)) return null;
    const vl = Eco.vlook(), skin = vl[t] || null;
    return { t, skin, vp: skin ? Eco.paintOf(skin) : null, lv: skin && typeof Evo !== 'undefined' ? Evo.lv(skin) | 0 : 0 };
  }
  // 파티원 차: 외형 묶음에서 (받은 값은 모두 걸러서 — 없는 스킨 · 다른 차종 스킨은 기본 차)
  function ofLook(L) {
    if (!L || !okType(L.lvh)) return null;
    const t = L.lvh, s0 = L.veh && typeof L.veh === 'object' && own(L.veh, t) ? L.veh[t] : null, skin = typeof s0 === 'string' && own(VSKINS, s0) && VSKINS[s0].veh === t ? s0 : null;
    const vp = skin && L.vp && typeof L.vp === 'object' && own(L.vp, skin) ? L.vp[skin] : null, lv = skin && L.ev && typeof L.ev === 'object' && own(L.ev, skin) ? clamp(L.ev[skin] | 0, 0, 9) : 0;
    return { t, skin, vp, lv };
  }
  // 받기 전인 실제 차: 받기를 부탁하고, 아직은 기본 모양 (다 받으면 key 가 바뀌어 다시 지음)
  const ready = (s) => { if (!s.skin) return true; if (VehModels.has(s.skin)) return true; if (typeof RealCars !== 'undefined') RealCars.need(s.skin); return false; };
  const keyOf = (s) => (s ? [s.t, s.skin || '', ready(s) ? 1 : 0, JSON.stringify(s.vp || 0), s.lv].join('|') : '');
  // 자리 하나 = { key, P(VehModels 인스턴스), rig, len, wid }
  const slots = new Map();
  let chkT = 0, any = false;
  function build(s, shadow) {
    const P = VehModels.instance(s.t, ready(s) ? s.skin : null, s.lv);
    if (s.vp && P.skin) VehPaint.set(P, s.vp);
    if (P.fx) VehFx.attach(P);   // 엡실론: 시동이 걸린 채 (빛 · 화면)
    VehModels.setLod(P, 0);
    P.root.traverse((o) => { if (o.isMesh) { o.castShadow = !!shadow && o.castShadow; o.receiveShadow = false; } });
    P.root.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(P.root), sz = bb.getSize(new THREE.Vector3());
    return { P, len: Math.max(1.2, sz.z), wid: Math.max(0.5, sz.x) };
  }
  function drop(L, id) { const S = slots.get(id); if (!S) return; if (S.P) L.scene.remove(S.P.root); slots.delete(id); }
  // 지금 로비에 선 캐릭터들(나 + 파티원)과 그 차를 맞춤 — 바뀐 자리만 다시 지음
  function sync(L) {
    const want = new Map();
    if (L.rig) want.set('me', { rig: L.rig, s: mine(), me: true });
    for (const m of L.mates || []) want.set('m' + (m.uid || m.si), { rig: m, s: ofLook(m.pl) });
    for (const id of [...slots.keys()]) if (!want.has(id)) drop(L, id);
    any = false;
    for (const [id, w] of want) {
      const k = keyOf(w.s); let S = slots.get(id);
      if (S && S.key !== k) { drop(L, id); S = null; }
      if (!w.s) continue;
      if (!S) { try { S = Object.assign(build(w.s, w.me), { key: k }); L.scene.add(S.P.root); slots.set(id, S); } catch (e) { console.warn('로비 차량 생략', w.s, e); slots.set(id, { key: k, P: null }); continue; } }
      S.rig = w.rig; S.me = !!w.me; if (S.P) any = true;
    }
  }
  const _d = new THREE.Vector3();
  // 매 프레임: 캐릭터 뒤 자리로 · 보이기 · 엡실론 빛 (hide: 진열 · 옷 보기 중)
  function update(L, dt, hide) {
    chkT -= dt; if (chkT <= 0) { chkT = 0.25; sync(L); }
    const cx = 0.2, cz = 4.9;   // 로비 카메라 기본 자리 (11_game.js Lobby.update)
    for (const S of slots.values()) {
      if (!S.P) continue;
      const r = S.rig, vis = !hide && !!r && r.root.visible && !!r.root.parent; S.P.root.visible = vis; if (!vis) continue;
      const rx = r.root.position.x, rz = r.root.position.z; _d.set(rx - cx, 0, rz - cz).normalize();
      // 차 방향: 카메라를 향한 방향에서 가운데(나)는 왼쪽으로 0.75 · 오른쪽 파티원은 오른쪽, 왼쪽 파티원은 왼쪽으로 더 돌려 바깥을 봄
      const face = Math.atan2(-_d.x, -_d.z), side = S.me ? -1 : rx >= 0 ? 1 : -1, yaw = face + side * (S.me ? 0.78 : 0.6);
      const rel = yaw - face, ext = Math.abs(Math.cos(rel)) * S.len / 2 + Math.abs(Math.sin(rel)) * S.wid / 2, D = (S.me ? 1.45 : 2.1) + ext;
      S.P.root.position.set(rx + _d.x * D, 0.02, rz + _d.z * D); S.P.root.rotation.set(0, yaw, 0);
      if (S.P.fx && S.P.efx) VehFx.showroom(S.P, dt);
    }
  }
  function clear(L) { for (const id of [...slots.keys()]) drop(L, id); any = false; }
  return { update, clear, mine, ofLook, get any() { return any; }, slots };
})();
