// ============================================================
// 09_player_iskin.js — v26 투척 무기·회복 아이템 스킨 전용 동작 (울트라레어 — 동작표는 09_player_iskin_<throw|heal>.js)
//  · 투척 상태: 꺼내기(equip — 투척 준비에 들어간 순간) · 대기(idle — 숨 쉬듯 + 가끔 손장난) · 살펴보기(inspect — 핀을 뽑기 전 N · 모바일은 투척 칸)
//               · 핀 뽑기(pin — 사격 버튼을 누른 순간) · 쥐고 겨눔(cook — 반복) · 던지기(throw — 기본과 같은 0.5초 · 0.28 에 손을 떠남)
//    회복 상태: 사용(use — 회복 시간 전체가 한 줄: u = 쓴 시간 / 전체 시간 → 아이템 시간이 그대로 · 중간에 끊기면 그 자리에서 끝)
//  · 시간·판정은 기본과 똑같다 — 핀을 뽑는 순간 · 손을 떠나는 순간(THROW_REL) · 신관 · 회복 시간은 06_combat.js·09_player.js 가 정하고 여기는 그리기만
//  · 줄(row) = [u, 오른손 자리 3, 왼손 자리 3 (카메라 공간 x 오른쪽 · y 위 · d 앞 거리 — 09_player.js updateHoldVM 과 같음),
//      오른손 손가락 방향 3, 오른손 손바닥 방향 3, 왼손 손가락 방향 3, 왼손 손바닥 방향 3 (카메라 공간 — z 는 뒤가 +),
//      쥠 2 (오른손·왼손: 0 폄 · 1 편히 · 2 쥠 · 3 집기 · 4 주먹 사이를 섞음), 아이템 회전 3 (rad · 손 로컬), 아이템 이동 3 (m · 손 로컬),
//      부품 4 (05_models_iskin.js 모양의 parts 채널)] — 키프레임 사이는 Catmull-Rom (kfSample)
//  · K(u, { r, l, rf, rp, lf, lp, g, w, t, p }) — 빠진 칸은 그 상태의 기본 자세 (투척 = 쥔 자세 · 핀 뒤 = 젖힌 자세 · 회복 = 아이템마다)
//  · 동작표의 S = [[u, 소리 이름], …](snd 의 소리 — Audio.mskin) · E = [[u, 'spark', [x, y, z](아이템 로컬), 색, 개수, 크기], …](1인칭 불꽃)
//    hand = 'R'|'L'(아이템을 쥔 손 — 회복은 아이템마다 기본) · sw = [[u, 'R'|'L'|null], …](도중에 손을 바꿈 · null = 손에 없음)
//  · 상태가 바뀌면 직전 줄을 붙잡아 짧게 섞어 넘어감(순간이동 없음) · 3인칭은 부품 채널만(뚜껑이 열리고 핀이 빠짐)
// ============================================================
const IAnim = (() => {
  const NV = 30, IR = 0, IL = 3, IRF = 6, IRP = 9, ILF = 12, ILP = 15, IG = 18, IW = 20, IT = 23, IP = 26;
  const SPEC = {};
  const FL = () => [FING.open, FING.relax, FING.hold, FING.pinch, FING.fist];
  // 기본 자세 (09_player.js updateHoldVM 의 자리 그대로)
  const LF0 = [-0.3, 0.4, -0.85], LP0 = [0.9, 0.2, 0.2];
  const pose = (r, l, rf, rp, lf, lp, g) => ({ r, l, rf, rp, lf: lf || LF0, lp: lp || LP0, g: g || [2, 1] });
  const B = {
    hold: pose([0.13, -0.12, 0.38], [-0.03, -0.14, 0.4], [0.35, 0.45, -0.85], [-0.9, 0.2, 0.2]),
    wind: pose([0.23, 0.07, 0.26], [-0.07, -0.03, 0.5], [0.1, 0.9, 0.35], [-0.2, 0.1, -0.95]),
    bandage: pose([0.05, -0.14, 0.46], [-0.06, -0.18, 0.48], [0.35, 0.45, -0.85], [-0.9, 0.2, 0.2]),
    drink: pose([0.15, -0.17, 0.4], [-0.17, -0.3, 0.38], [0.35, 0.45, -0.85], [-0.9, 0.2, 0.2]),
    firstaid: pose([0.08, -0.1, 0.41], [-0.05, -0.17, 0.44], [0.35, 0.45, -0.85], [-0.9, 0.2, 0.2], LF0, [0.2, 0.9, 0.2], [1, 2]),
  };
  B.pills = B.drink; B.medkit = B.firstaid;
  const HAND = { bandage: 'R', drink: 'R', pills: 'R', firstaid: 'L', medkit: 'L' };
  function K(u, o) { return Object.assign({ u }, o || {}); }
  function rowOf(k, b) {
    const o = new Array(NV + 1).fill(0); o[0] = k.u;
    const put = (a, i, n) => { for (let j = 0; j < n; j++) o[1 + i + j] = a[j] || 0; };
    put(k.r || b.r, IR, 3); put(k.l || b.l, IL, 3); put(k.rf || b.rf, IRF, 3); put(k.rp || b.rp, IRP, 3); put(k.lf || b.lf, ILF, 3); put(k.lp || b.lp, ILP, 3);
    put(k.g || b.g, IG, 2); if (k.w) put(k.w, IW, 3); if (k.t) put(k.t, IT, 3); if (k.p) put(k.p, IP, 4);
    return o;
  }
  // 기본 던지기 (09_player.js VMT_KF 그대로 — 동작표에 throw 가 없으면)
  const DEF_THROW = () => ({ K: VMT_KF.map((r) => K(r[0], { r: r.slice(1, 4), l: r.slice(4, 7), rf: r.slice(7, 10), rp: r.slice(10, 13) })) });
  const DEF_EQUIP = { dur: 0.3, K: [K(0, { r: [0.15, -0.42, 0.34], l: [-0.05, -0.4, 0.36] }), K(1)] };
  //  def(모양 id, { snd, equip, idle: { fid: [트랙 …], every: [최소, 최대 초], amp }, pin, cook, throw, inspect: [트랙 …], use, hand })
  //   트랙 = { dur(초 — use·throw 는 쓰지 않음), K: [K(…)…], S, E, hand, sw, base: 'hold'|'wind'|아이템 id, blend(섞는 초) }
  function def(shape, sp) {
    const D = ISHAPE[shape]; if (!D) { console.warn('IAnim: 모양 없음', shape); return null; }
    const item = D.item, heal = !ItemSkin.THROWS.includes(item);
    const tr = (t, base) => { if (!t) return null; const b = B[t.base || base] || B.hold; return Object.assign({}, t, { R: t.K.map((k) => rowOf(k, b)), hand: t.hand || (heal ? HAND[item] : 'R') }); };
    const S = { shape, item, heal, snd: sp.snd || {}, idle: sp.idle || {}, full: !!(sp.use || sp.pin || sp.equip) };   // full = 울트라레어 전용 동작 전부 (아니면 살펴보기만)
    if (heal) { S.use = tr(sp.use, item); S.inspect = (sp.inspect || []).map((t) => tr(t, item)); S.rest = rowOf(K(0), B[item]); }
    else {
      S.equip = tr(sp.equip || DEF_EQUIP, 'hold'); S.pin = tr(sp.pin || null, 'hold'); S.cook = tr(sp.cook || null, 'wind'); S.throw = tr(sp.throw || DEF_THROW(), 'wind');
      S.inspect = (sp.inspect || []).map((t) => tr(t, 'hold')); S.fid = (S.idle.fid || []).map((t) => tr(t, 'hold'));
      S.rest = rowOf(K(0), B.hold); S.windR = rowOf(K(0), B.wind);
    }
    SPEC[shape] = S; return S;
  }
  // 이 캐릭터가 이 아이템에 전용 동작이 있는 스킨을 꼈으면 그 동작표
  function specOf(c, item) { const sk = item && ItemSkin.ofChar(c, item), Sk = sk && Body.SKINS[sk]; return Sk && SPEC[Sk.shape] ? { S: SPEC[Sk.shape], sk } : null; }
  const has = (c, item) => !!specOf(c, item);

  // ---------- 상태 (내 캐릭터 1인칭) ----------
  const out = new Array(NV).fill(0), tgt = new Array(NV).fill(0), _f = [0, 0, 0, 0, 0];
  const st = { s: null, t: 0, id: null, sk: null, tr: null, from: null, bt: 0, bd: 0, req: false, fi: -1, ft: 0, next: 3, last: -1, lt: -9, su: -1, iv: -1 };
  function enter(s, tr, bd) {
    st.from = out.slice(); st.bt = 0; st.bd = st.su < 0 ? 0 : bd; st.s = s; st.tr = tr; st.t = 0; st.su = 0; st.fi = -1;
    for (let i = IW; i < IW + 3; i++) st.from[i] = Math.atan2(Math.sin(st.from[i]), Math.cos(st.from[i]));   // 한 바퀴 돈 회전은 접어서 섞음 (되감기 없음)
  }
  const smooth = (x) => x * x * (3 - 2 * x);
  // 트랙 u 에서 소리·불꽃 (지난 u 와 이번 u 사이에 든 것)
  function fire(tr, u0, u1, S, obj) {
    if (!tr || u1 < u0) return;
    if (tr.S) for (const [u, n] of tr.S) if (u > u0 && u <= u1 && S.snd[n]) Audio.mskin(S.snd[n][1], S.snd[n][0], null, true, n);
    if (tr.E && obj) for (const e of tr.E) if (e[0] > u0 && e[0] <= u1 && e[1] === 'spark') ItemFx.vmSpark(VM.scene, obj, e[2], e[3], e[4] || 3, e[5] || 0.02);
  }
  const handAt = (tr, u) => { let h = tr.hand; if (tr.sw) for (const [su, hh] of tr.sw) if (u >= su) h = hh; return h; };
  function sample(tr, u, o) { kfSample(tr.R, clamp(u, 0, 1), _row); for (let i = 0; i < NV; i++) o[i] = _row[i]; }
  const _row = new Array(NV).fill(0);
  const _pR = new THREE.Vector3(), _pL = new THREE.Vector3(), _d = new THREE.Vector3(), _n = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler();
  // 1인칭 (09_player.js updateHoldVM 첫머리) — 전용 동작이 없으면 false (기본 동작)
  function vm(dt, p) {
    const tm = p.throwMode, heal = p.heal;
    const id = heal ? heal.id : tm ? tm.type : p.nadeQ ? p.nadeQ.type : (p.inv.throwSel || 'frag');
    const R = specOf(p, id); if (!R || (heal && !R.S.use)) { st.s = null; return false; }   // 회복 스킨에 사용 동작이 없으면 기본 동작 (모양만)
    const S = R.S, now = G.time;
    if (now - st.lt > 0.25 || st.id !== id || st.sk !== R.sk) { st.s = null; st.su = -1; }   // 한동안 안 들었으면 처음부터
    st.lt = now; st.id = id; st.sk = R.sk;
    let u = 0, loop = false;
    if (heal) { if (st.s !== 'use') enter('use', S.use, 0.15); u = clamp(1 - heal.t / heal.total, 0, 1); }
    else if (p.throwAnim > 0) { if (st.s !== 'throw') enter('throw', S.throw, 0.06); u = clamp(1 - p.throwAnim / THROW_ANIM, 0, 1); }
    else if (tm && tm.pin) {
      if (st.s !== 'pin' && st.s !== 'cook') enter(S.pin ? 'pin' : 'cook', S.pin || S.cook, 0.1);
      st.t += dt;
      if (st.s === 'pin' && st.t >= S.pin.dur) enter('cook', S.cook, 0.12);
      if (st.s === 'pin') u = st.t / S.pin.dur; else if (S.cook) { u = (st.t / (S.cook.dur || 1)) % 1; loop = true; }
    } else {
      if (!st.s || st.s === 'use' || st.s === 'throw' || st.s === 'pin' || st.s === 'cook') { enter('equip', S.equip, 0.08); st.req = false; }
      st.t += dt;
      if (st.req && S.inspect && S.inspect.length && (st.s === 'idle' || st.s === 'equip')) { st.req = false; let i = Math.floor(Math.random() * S.inspect.length); if (S.inspect.length > 1 && i === st.iv) i = (i + 1) % S.inspect.length; st.iv = i; enter('inspect', S.inspect[i], 0.14); }
      st.req = false;
      if (st.s === 'equip' && st.t >= S.equip.dur) enter('idle', null, 0.1);
      if (st.s === 'inspect' && st.t >= st.tr.dur) enter('idle', null, 0.18);
      if (st.s === 'equip' || st.s === 'inspect') u = st.t / st.tr.dur;
    }
    // 목표 줄
    const tr = st.tr;
    if (st.s === 'idle') {
      for (let i = 0; i < NV; i++) tgt[i] = S.rest[i + 1];
      const a = S.idle.amp !== undefined ? S.idle.amp : 1, T = G.time;
      tgt[IR + 1] += Math.sin(T * 1.7) * 0.004 * a; tgt[IR] += Math.sin(T * 0.9) * 0.003 * a; tgt[IL + 1] += Math.sin(T * 1.7 + 0.6) * 0.003 * a;
      // 손장난: every 초마다 무작위 하나 (방금 것 빼고)
      if (S.fid && S.fid.length) {
        if (st.fi < 0) { st.ft += dt; if (st.ft > st.next) { st.ft = 0; let i = Math.floor(Math.random() * S.fid.length); if (S.fid.length > 1 && i === st.last) i = (i + 1) % S.fid.length; st.fi = i; st.last = i; st.su = 0; } }
        else { const F = S.fid[st.fi]; st.ft += dt; const fu = st.ft / F.dur; if (fu >= 1) { st.fi = -1; st.ft = 0; const E = S.idle.every || [4, 8]; st.next = rnd(E[0], E[1]); } else { sample(F, fu, tgt); fire(F, st.su, fu, S, heldObj()); st.su = fu; } }
      }
    } else if (tr) { sample(tr, u, tgt); if (!loop) { fire(tr, st.su, u, S, heldObj()); st.su = u; } else { if (u < st.su) st.su = -0.001; fire(tr, st.su, u, S, heldObj()); st.su = u; } }
    else for (let i = 0; i < NV; i++) tgt[i] = (st.s === 'cook' ? S.windR : S.rest)[i + 1];
    // 섞기
    st.bt += dt; const k = st.bd > 0 && st.from ? smooth(clamp(st.bt / st.bd, 0, 1)) : 1;
    for (let i = 0; i < NV; i++) out[i] = k < 1 ? lerp(st.from[i], tgt[i], k) : tgt[i];
    // 그리기: 팔 · 손 · 아이템
    const A = vmArms(); A.root.visible = true; vmResetArms(A);
    _pR.set(out[IR], out[IR + 1], -out[IR + 2]); _pL.set(out[IL], out[IL + 1], -out[IL + 2]);
    handQuat(_q, _d.set(out[IRF], out[IRF + 1], out[IRF + 2]), _n.set(out[IRP], out[IRP + 1], out[IRP + 2]), -1);
    vmReach(A.R, _pR, _q, _vpole.set(0.55, -0.7, 0.1), fing(out[IG]));
    handQuat(_q2, _d.set(out[ILF], out[ILF + 1], out[ILF + 2]), _n.set(out[ILP], out[ILP + 1], out[ILP + 2]), 1);
    vmReach(A.L, _pL, _q2, _vpole.set(-0.55, -0.7, 0.1), fing(out[IG + 1]));
    let hand = st.s === 'idle' ? (S.heal ? HAND[id] : 'R') : tr ? handAt(tr, u) : 'R';
    if (st.s === 'throw' && u > THROW_REL / THROW_ANIM) hand = null;   // 손을 떠난 뒤 (06_combat.js 와 같은 순간)
    vmHeld(A.R, hand === 'R' ? id : null, hand === 'R' ? R.sk : null); vmHeld(A.L, hand === 'L' ? id : null, hand === 'L' ? R.sk : null);
    const o = hand ? (hand === 'R' ? A.R : A.L).hold.children[0] : null;
    if (o) { place(o, out); ItemSkin.setParts(o, out.slice(IP, IP + 4)); }
    if (G.sunDir) { _q.copy(G.camera.quaternion).invert(); VM.dir.position.copy(G.sunDir).applyQuaternion(_q).multiplyScalar(5); }
    return true;
  }
  function heldObj() { const A = VM.arms; if (!A) return null; return A.R.hold.children[0] || A.L.hold.children[0] || null; }
  function fing(g) { const L = FL(), i = clamp(Math.floor(g), 0, 3), f = clamp(g - i, 0, 1); for (let j = 0; j < 5; j++) _f[j] = lerp(L[i][j], L[i + 1][j], f); return _f; }
  // 손 안 아이템 회전·이동 (HOLD_POSE 자리 기준 — vmHeld 가 놓은 자리를 처음 한 번 기억)
  function place(o, v) {
    const b = o.userData.ib || (o.userData.ib = { p: o.position.clone(), q: o.quaternion.clone() });
    _e.set(v[IW], v[IW + 1], v[IW + 2]); _q2.setFromEuler(_e); o.quaternion.copy(b.q).multiply(_q2);
    o.position.set(b.p.x + v[IT], b.p.y + v[IT + 1], b.p.z + v[IT + 2]);
  }
  function inspect(p) { const tm = p.throwMode; if (tm && specOf(p, tm.type)) st.req = true; }

  // ---------- 3인칭: 손에 든 모델의 부품만 (뚜껑·핀·패드) ----------
  const _tp = new Array(NV).fill(0), _ch = [0, 0, 0, 0];
  function tppApply(c, r, nid, hid) {
    const id = nid || hid, R = specOf(c, id); if (!R) return;
    const S = R.S, o = (r.armR.hold.children[0] && r.armR.hold.children[0].userData.ir ? r.armR.hold.children[0] : r.armL.hold.children[0]);
    if (!o || !o.userData.ir) return;
    let tr = null, u = 0;
    if (hid && c.heal && S.use) { tr = S.use; u = clamp(1 - c.heal.t / c.heal.total, 0, 1); }
    else if (nid && c.throwMode && c.throwMode.pin && S.pin) { tr = S.pin; u = 1; }
    if (tr) { sample(tr, u, _tp); for (let i = 0; i < 4; i++) _ch[i] = _tp[IP + i]; } else for (let i = 0; i < 4; i++) _ch[i] = S.rest[IP + 1 + i];
    ItemSkin.setParts(o, _ch);
  }
  // 날아가는 투척물: 핀을 뽑은(불을 붙인) 모습
  function fly(o, skinId) { const Sk = Body.SKINS[skinId], S = Sk && SPEC[Sk.shape]; if (!S || !S.pin || !o.userData.ir) return; sample(S.pin, 1, _tp); for (let i = 0; i < 4; i++) _ch[i] = _tp[IP + i]; ItemSkin.setParts(o, _ch); }
  // 진열대(로비 창고): 살펴보기 동작의 부품 채널을 몇 초마다 (손 없이 아이템만)
  function showcase(o, skinId, t) {
    const Sk = skinId && Body.SKINS[skinId], S = Sk && SPEC[Sk.shape]; if (!S || !o.userData.ir) return;
    const tr = (S.inspect && S.inspect[0]) || S.use; if (!tr) return;
    const dur = tr.dur || 3, cyc = dur + 2.5, tt = t % cyc; sample(tr, tt < dur ? tt / dur : 1, _tp); for (let i = 0; i < 4; i++) _ch[i] = tt < dur ? _tp[IP + i] : 0;
    ItemSkin.setParts(o, _ch);
  }
  return { def, K, vm, inspect, tppApply, showcase, fly, has, SPEC };
})();
