// ---------- v30.9 고급 총 스킨 장전 모션 (RlFx) ----------
// 등급이 높을수록 같은 장전 시간 안에서 손동작·총 움직임·빛이 화려해짐 — 보이는 것만 바꿈
//  장전 시간 · 탄이 채워지는 때(magIn …) · 이동·취소 규칙은 06_combat.js 그대로. 여기서는 weaponAnim 결과 A 의 손·탄창·기울기만 고치고
//  소리·입자는 updateReload 가 부르는 tick 에서 (경기 판정에 쓰는 값은 읽기만)
//  T1 패스 한정(희귀·영웅): 끝에 손목 털기 + 끼울 때 작은 불티
//  T2 울트라레어: 새 탄창을 손가락으로 한 바퀴 돌려 가져옴 + 꼬리 빛 + 털기
//  T3 테스터: 돌리기 + 손바닥으로 탄창 바닥을 '탁' + 빈 탄창 자리에 홀로그램 윤곽 + 스캔 + 털기
//  T4 엡실론: 새 탄창을 총 옆으로 던져 공중에서 한 바퀴 뒤집어 받음 + 탁 + 탄창 충전 빛 + 총을 기울여 보여 주기
//  T5 EXCLUSIVE: 조금 더 높이 던지기 + 탁 + 충전 빛 + 크게 기울여 보여 주기 + 피날레
//  UPGRADE: 단계마다 하나씩 (L0 털기 → L1 탁 → L2 돌리기 → L3 홀로그램 → L4 던지기 → L5 보여 주기·피날레 · L6·L7 은 원래 재구성 장전 + 털기)
//  v30.91: 같은 장전 시간 안에서 서두르지 않게 — 던지기 높이는 실제 중력으로 그 시간에 맞추고(한 바퀴만), 큰 동작(보여 주기 · 털기)은
//   탄창이 맞물린 뒤 남는 시간(전술 장전 약 0.8초)에 둠. 두 손을 놓고 총열 축으로 돌리던 동작은 뺌 (손이 늘 총에 붙어 있음)
//  1인칭(09_player.js) · 3인칭(04_motion.js, 가까울 때) · 창고·상점 미리보기(poseLobby) 가 같은 mo/post 를 씀
//  총 좌표 기준: x+ = 총 왼쪽(왼손 쪽) · y+ = 위 · z+ = 총구 쪽 / 탄창 부품 원점 = 탄창 윗면(다 끼운 자리 = userData.home)
const RlFx = (() => {
  const sm = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  const TIER = [null,
    { flick: 1, spark: 1 },
    { tw: 1, flick: 1, spark: 1, trail: 1 },
    { tw: 1, tap: 1, holo: 1, flick: 1, spark: 1, trail: 1, scan: 1 },
    { toss: 1, tap: 1, charge: 1, show: 1, flick: 1, spark: 1, trail: 1, scan: 1 },
    { toss: 2, tap: 1, show: 2, charge: 1, fin: 1, flick: 1, spark: 1, trail: 1, scan: 1 }];
  // UPGRADE 단계 0–7 (L6·L7 recon = GunUpg.rlMo 의 재구성 장전을 그대로 두고 끝 털기만)
  const UPG = [{ flick: 1 }, { flick: 1, tap: 1, spark: 1 }, { tw: 1, flick: 1, spark: 1, trail: 1 }, { tw: 1, tap: 1, holo: 1, flick: 1, spark: 1, trail: 1, scan: 1 },
    { toss: 1, tap: 1, flick: 1, spark: 1, trail: 1, scan: 1 }, { toss: 1, tap: 1, show: 2, fin: 1, flick: 1, spark: 1, trail: 1, scan: 1 }, { flick: 1, recon: 1 }, { flick: 1, recon: 1 }];
  const UPT = [1, 1, 2, 3, 4, 5, 5, 5];
  // 스킨 결: 입자 움직임·소리 높이
  const STY = { ember: 'fire', flame: 'fire', molten: 'fire', infernal: 'fire', dusk: 'fire', apocalypse: 'fire', frost: 'ice', xsnow: 'ice', aurora: 'ice', lake: 'ice',
    spark: 'elec', storm: 'elec', divine: 'elec', omega: 'elec', upgion: 'elec', glitch: 'glitch', zero: 'glitch', chaos: 'glitch',
    void: 'void', voidr: 'void', horizon: 'void', upgnight: 'void', upgtide: 'water', upgrose: 'petal', frontier: 'star', celestial: 'star', seraph: 'star', dynasty: 'star', xstar: 'star', xgift: 'star', upgprism: 'star',
    nyfire: 'star', nysun: 'fire', nyram: 'fire', nybell: 'star' };   // 새해 「첫 해」
  const OPT = { fire: { g: 0.5, drag: 2, grow: -0.3 }, ice: { g: -0.4, drag: 2.5, sq: 1 }, elec: { drag: 7 }, glitch: { sq: 1, drag: 9 }, void: { grow: -0.7, drag: 1.5, so: 0.5 }, star: { drag: 2.2, grow: 0.5 }, water: { g: -1.4, drag: 1 }, petal: { sq: 1, g: -0.5, drag: 1.8, so: 0.5 } };
  const O_TRAIL = { drag: 3, grow: -0.5 }, O_CHG = { grow: -0.6 }, O_FLASH = { grow: 1.5 };
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3(), _r = new THREE.Vector3();
  const ACT = new Set(); let FRM = 0;

  // ---------- 총마다 한 번: 등급 · 색 ----------
  function stOf(g) {
    const ud = g.userData; if (ud.rlx !== undefined) return ud.rlx;
    const I = ud.skin, d = I && I.d; let X = null;
    if (d && held(d.gun) && ud.meta) {
      let F = null, tier = 0;
      if (d.upg) { const lv = clamp(Math.round((I.upgX ? I.upgX.lv : d.upg.lv) || 0), 0, 7); F = UPG[lv]; tier = UPT[lv]; }
      else { tier = d.xm ? 5 : d.eps ? 4 : d.tester ? 3 : d.rar >= 5 && (d.fx || d.mo) ? 2 : d.pass ? 1 : 0; F = TIER[tier]; }
      if (F) {
        const fx = d.fx, kind = fx ? fx.kind : '';
        const pal = fx ? (fx.pal || (fx.rainbow ? GunSkin.PRISM : [fx.c, fx.c2 || fx.c, 0xffffff])) : [d.en || 0xffc070, (d.glow && d.glow.c) || 0xffb060, 0xffd27a];
        X = { I, d, F, tier, kind, sty: STY[kind] || (fx ? 'star' : 'fire'), pal, c1: fx ? fx.c : pal[0], c2: fx ? fx.c2 || fx.c : pal[1], frm: -9, sp: null, holo: null, chg: {}, hk: 0, ck: 0, part: 'mag' };
        X.glitch = X.sty === 'glitch';
      }
    }
    return (ud.rlx = X);
  }
  // 손에 들고 탄창을 갈아 끼우는 총만 — 판처파우스트(일회용) · 박격포 · 플레어건(v31)은 빼고
  const held = (gun) => { const it = typeof ITEMS !== 'undefined' && ITEMS[gun]; return gun !== 'pzf' && !(it && (it.lob || it.flare)); };
  const col = (X) => X.pal[(Math.random() * X.pal.length) | 0];
  // 탄창 부품의 상자 (부품 좌표 — 처음 한 번만)
  function geoOf(g, name) {
    const P = g.userData.parts, mg = P && P[name]; if (!mg) return null;
    if (mg.userData.rlB) return mg.userData.rlB;
    mg.updateWorldMatrix(true, true);
    const inv = new THREE.Matrix4().copy(mg.matrixWorld).invert(), M = new THREE.Matrix4(), b = new THREE.Box3(), B = new THREE.Box3();
    mg.traverse((o) => { const ge = o.isMesh && !o.userData.noSkin && o.geometry; if (!ge) return; if (!ge.boundingBox) ge.computeBoundingBox(); b.copy(ge.boundingBox).applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld)); B.union(b); });
    if (B.isEmpty()) B.min.set(-0.015, -0.12, -0.03), B.max.set(0.015, 0, 0.05);
    const hy = (B.max.y - B.min.y) / 2, hz = (B.max.z - B.min.z) / 2;
    return (mg.userData.rlB = { cx: (B.min.x + B.max.x) / 2, cy: (B.min.y + B.max.y) / 2, cz: (B.min.z + B.max.z) / 2, r: Math.hypot(hy, hz), hx: (B.max.x - B.min.x) / 2, bot: B.min.y });
  }
  // ---------- 장전 줄거리(RL_TL)에서 쓰는 때 (비율 · 줄거리마다 한 번) ----------
  //  pm = 주머니에서 새 탄창을 쥔 때 · arr = 손이 탄창 우물(또는 쳐내기 자리)에 닿는 때 · inE = 새 탄창이 손을 따라 오는 기준 · seat = 맞물림 · rel = 손을 떼는 때
  const SEAT = { magSeat: 1, magRock: 1, drumSeat: 1, panSeat: 1, boxSeat: 1 };
  function keys(T) {
    if (T._rk !== undefined) return T._rk;
    const H = T.hand; let a = -1, b = -1, R = null;
    for (let i = 0; i < H.length; i++) { if (H[i][1] === 'pouch') { if (a < 0) a = i; b = i; } else if (a >= 0) break; }
    if (a >= 0 && b + 1 < H.length) {
      let seat = -1; for (const e of T.ev) if (SEAT[e[1]] && e[0] > H[b][0]) { seat = e[0]; break; }
      R = { ph0: H[a][0], ph1: H[b][0], arr: H[b + 1][0], an: H[b + 1][1], inE: T.spare ? T.spare[1] : T.inn ? T.inn[1] : H[b + 1][0], seat, rel: H[H.length - 2][0],
        relR: T.handR ? T.handR[T.handR.length - 2][0] : 0, part: T.spare ? 'mag2' : 'mag', h0: T.drop ? T.drop[0] + 0.03 : T.out ? T.out[0] + 0.06 : T.hide ? T.hide[0] : H[a][0] };
      R.pm = R.ph0 + 0.5 * (R.ph1 - R.ph0);
      R.c0 = R.ph0 + 0.2 * (R.ph1 - R.ph0);   // 나르기 시작: 주머니에 닿자마자 쥐고 바로 나옴 (기본은 주머니에서 머뭇거림 — 그 시간을 나르는 데 씀)
      R.ch = 0; for (const h of H) if (h[1] === 'charge' && h[0] > R.seat) { R.ch = h[0]; break; }   // 맞물린 뒤 장전 손잡이로 가는 때 (빈 탄창)
      // 맞물린 뒤 오른손이 일하는 구간 [rb, rg] (AWM 빈 탄창 노리쇠 · 데저트 이글 슬라이드 멈치) — 그동안은 보여 주기 없음 · 털기는 몸 쪽으로
      R.rb = R.rg = 0; if (T.handR) for (const h of T.handR) { if (h[0] <= R.seat) continue; if (h[1] !== 'grip') { if (!R.rb) R.rb = h[0]; R.rg = 0; } else if (R.rb && !R.rg) R.rg = h[0]; }
      R.box = R.an === 'well' || R.an === 'knock' || R.an === 'wellRock';   // 아래로 끼우는 상자 탄창 (드럼·원판·탄통은 던지기·치기 없이 돌리기만)
    }
    return (T._rk = R);
  }
  const nToss = (X, rl, K) => (rl.kind === 'mag' && K.box ? X.F.toss || 0 : 0);
  const nTw = (X, rl, K) => (rl.kind === 'mag' && !nToss(X, rl, K) ? X.F.tw || (X.F.toss ? 1 : 0) : 0);
  const tapOn = (X, rl, K) => !!X.F.tap && rl.kind === 'mag' && K.box && K.seat > 0;
  // 끝 동작 자리 (비율 s0 · 길이 D 초): 보여 주기(show)가 넉넉히 들어가면 그것, 아니면 털기
  //  보여 주기: 맞물린 뒤(탁이 끝난 뒤)부터 끝 바로 앞까지 · 그 사이 장전 손잡이를 당기면(빈 탄창) 털기로
  //  털기: 기본 장전 기울임이 돌아온 뒤 — 그 위에 겹치면 묻혀서 안 보임
  const WS = { s0: 0, D: 0, show: false, k: 1 };
  function endWin(X, rl, K, T) {
    const tot = rl.total, F = X.F, t1 = T && T.tilt ? T.tilt[1] : 0.8;
    if (F.show && K && !K.ch && !K.rb) {
      const s0 = tapOn(X, rl, K) ? K.seat + 0.16 / tot : (K.seat > 0 ? K.seat : K.arr) + 0.04, D = (0.97 - s0) * tot;
      if (D >= 0.42) { WS.s0 = s0; WS.D = Math.min(0.85, D); WS.show = true; WS.k = 1; return WS; }
    }
    if (!F.flick) return null;
    let s0 = Math.max(K ? K.rel : 0.6, t1 - 0.02); const D = 0.44;
    if ((0.98 - s0) * tot < D) s0 = Math.max(K ? K.rel : 0.5, 0.98 - D / tot);
    WS.s0 = s0; WS.D = Math.min(D, (0.98 - s0) * tot); WS.show = false; WS.k = K && K.rb && K.rg > s0 ? -0.7 : 1; return WS.D >= 0.26 ? WS : null;
  }
  const setI = (info, a, b, k) => { info.a = a; info.b = b; info.k = k; };

  // ---------- 동작 (weaponAnim 다음 · applyParts 전) ----------
  function mo(I, g, A, c) {
    const X = stOf(g); if (!X) return;
    const rl = c.rl; if (!rl) return;
    X.frm = FRM; ACT.add(g); X.hk = X.ck = 0;
    const meta = g.userData.meta, F = X.F, tot = rl.total;
    // 한 발씩 넣는 총: 끝 0.44초에 털기 — 노리쇠·레버(오른손이 끝까지 일함)는 몸 쪽으로 굴림 (바깥으로 굴리면 노리쇠를 쥔 오른팔이 화면을 가림)
    //  v41.91: 펌프 산탄총('착착') · 중절식(휙 올려 닫기)은 끝 동작이 따로 있어 털기 없음 — 그 순간에 불티만 (tick)
    if (rl.kind !== 'mag' && rl.kind !== 'belt') { if (F.flick && !rl.pump && rl.kind !== 'break') { const D = Math.min(0.44, tot * 0.3); flick(A, (rl.t - (tot * 0.98 - D)) / D, rl.kind === 'bolt' || rl.kind === 'gate' ? -0.7 : 0.85); } ovl(X, g); return; }
    const T = rl.tl, K = T && keys(T), f = rl.t / tot;
    if (!K || F.recon) { const W = F.flick && endWin(X, rl, null, T); if (W) flick(A, (f - W.s0) * tot / W.D, 1); ovl(X, g); return; }
    X.part = K.part;
    const ntoss = nToss(X, rl, K), ntw = nTw(X, rl, K);
    if ((ntoss || ntw) && f > K.c0 && f < K.arr) carry(X, g, A, rl, T, K, meta, f, ntoss, ntw);
    if (tapOn(X, rl, K)) tap(X, g, A, K, f, tot);
    if (F.holo) { const h1 = K.seat > 0 ? K.seat : K.arr; X.hk = f > K.h0 && f < h1 + 0.12 / tot ? sm((f - K.h0) * tot / 0.12) * (1 - sm((f - h1) * tot / 0.12)) : 0; }
    if (F.charge) { const s = K.seat > 0 ? K.seat : K.arr; X.ck = f <= K.pm || f >= s + 0.3 / tot ? 0 : f < s ? 0.15 + 0.6 * sm((f - K.pm) / (s - K.pm)) : (0.75 + 0.9 * Math.exp(-(f - s) * tot * 20)) * (1 - (f - s) * tot / 0.3); }
    const W = endWin(X, rl, K, T);
    if (W) { const x = (f - W.s0) * tot / W.D; if (W.show) show(A, x, F.show); else flick(A, x, W.k); }
    ovl(X, g);
  }
  // 손목 털기: 총을 바깥(오른쪽)으로 휙 굴렸다가 되돌리며 살짝 지나쳐 멈춤 — 두 손은 총에 붙은 채 (0.44초)
  //  빠르게 나가고(0.12초) 천천히 돌아옴 · 기본 장전 기울임이 다 돌아온 뒤라 크게 보임 · k < 0 이면 몸 쪽으로
  function flick(A, x, k) {
    if (x <= 0 || x >= 1) return;
    const p = x < 0.28 ? Math.sin(Math.PI * 0.5 * x / 0.28) : x < 0.84 ? 0.5 + 0.5 * Math.cos(Math.PI * (x - 0.28) / 0.56) : -0.16 * Math.sin(Math.PI * (x - 0.84) / 0.16);
    A.tiltZ -= 0.58 * k * p; A.tiltX += 0.12 * Math.abs(k) * Math.max(0, p);
  }
  // 기울여 보여 주기: 두 손으로 쥔 채 총을 몸 쪽으로 크게 눕혀 옆면(스킨)을 보이고 잠깐 멈췄다가 제자리로 · 끝에 살짝 털며 멈춤
  //  lv 1 = 엡실론(조금) · 2 = EXCLUSIVE · UPGRADE L5(크게, 피날레는 가장 눕혔을 때)
  function show(A, x, lv) {
    if (x <= 0 || x >= 1) return;
    const e = sm(x / 0.3) * (1 - sm((x - 0.7) / 0.2)), big = lv > 1;
    A.tiltZ = lerp(A.tiltZ, big ? 0.86 : 0.7, e) + 0.035 * Math.sin(Math.PI * 2 * clamp((x - 0.3) / 0.4, 0, 1)) * e;   // 멈춘 동안 살짝 숨 쉬듯
    A.tiltX = lerp(A.tiltX, big ? 0.26 : 0.2, e);
    if (x > 0.88) A.tiltZ -= 0.1 * Math.sin(Math.PI * (x - 0.88) / 0.12);
  }
  // 새 탄창: 손가락으로 돌리며 가져옴(ntw) / 총 옆으로 던져 뒤집어 받음(ntoss)
  function carry(X, g, A, rl, T, K, meta, f, ntoss, ntw) {
    const B = geoOf(g, K.part); if (!B) return;
    const u = (f - K.c0) / (K.arr - K.c0), m2 = K.part === 'mag2', off = m2 ? A.mag2Off : A.magOff, span = (K.arr - K.c0) * rl.total;
    track(T.hand, K.inE, meta, _b);   // 손에 든 탄창의 기준 (weaponAnim 의 inn·spare 와 같음)
    // 들어올 때의 젖힘 (AK식·로킹) — weaponAnim 은 inn 전에는 탄창을 숨기므로 그 앞은 들어올 때의 각도로
    const rb = m2 ? A.mag2Rot : T.inn && f < T.inn[0] ? (T.rock ? T.rock.amt : rl.style === 'ak' ? -0.42 : 0) : A.magRot;
    if (!m2) { A.magVis = true; A.magRot = rb; } else A.mag2Vis = true;
    let fl = 0, ry = 0;
    if (ntoss) {
      // 0–0.3 손이 총 옆 아래(던질 자리)로 · 0.3–0.72 공중에서 뒤집힘(손은 비켜 펼침) · 0.72–0.8 받으며 살짝 내려감 · 0.8–0.9 안쪽으로 · 0.9–1 우물로 밀어 넣음
      // 높이: 나는 시간(0.52·span 초)에 실제 중력으로 맞는 만큼 — 시간이 짧은 총(권총)은 낮게 · 한 바퀴만
      const hi = ntoss > 1, sx = hi ? 0.085 : 0.075, tf = 0.52 * span, ht = clamp(9.8 * tf * tf / 8 * (hi ? 1.25 : 1), 0.04, 0.13);
      anchorPos(meta, 'pouch', _a); anchorPos(meta, K.an, _c); _d.copy(_c); _d.x += sx; _d.y -= hi ? 0.12 : 0.1;
      if (u < 0.22) { const v = sm(u / 0.22); A.left.copy(_a).lerp(_d, v); setI(A.li, 'pouch', K.an, v); off.copy(A.left).sub(_b); }
      else if (u < 0.74) {
        const v = (u - 0.22) / 0.52, w = Math.sin(Math.PI * v);
        A.left.copy(_d); A.left.x += 0.016 * w; A.left.y -= 0.03 * w; setI(A.li, K.an, 'wopen', Math.min(1, w * 1.8));
        off.copy(_d).sub(_b); off.y += ht * 4 * v * (1 - v); fl = TAU * v;
      } else if (u < 0.82) { A.left.copy(_d); A.left.y -= 0.012 * Math.sin(Math.PI * (u - 0.74) / 0.08); setI(A.li, K.an, K.an, 1); off.copy(A.left).sub(_b); }
      else {
        // 옆에서 바로 대각선으로 들어가면 탄창 윗면이 우물 테를 긁으니 ㄴ자로: 먼저 안쪽, 그다음 위로
        const v1 = sm((u - 0.82) / 0.09), v2 = sm((u - 0.91) / 0.09);
        A.left.set(lerp(_d.x, _c.x, v1), lerp(_d.y, _c.y, v2), lerp(_d.z, _c.z, v1)); setI(A.li, K.an, K.an, 1); off.copy(A.left).sub(_b);
      }
    } else {
      // 손은 주머니에서 바로 나와 우물까지 한 번에 (기본처럼 주머니에서 머뭇거렸다 서두르지 않게)
      anchorPos(meta, 'pouch', _a); anchorPos(meta, K.an, _c); const hv = sm(u); A.left.copy(_a).lerp(_c, hv); setI(A.li, 'pouch', K.an, hv);
      off.copy(A.left).sub(_b);
      ry = TAU * ntw * sm((u - 0.08) / 0.76);   // 한 바퀴 · 우물 가까이 오기 전에 다 돎
      // 쥔 채로 돌리면 탄창 모서리가 손가락을 뚫으니, 도는 동안 손바닥 위로 4.5cm 띄우고 손가락을 반쯤 폄 (손바닥 위에서 돌리기)
      const e = sm((u - 0.02) / 0.16) * (1 - sm((u - 0.66) / 0.16)); off.y += 0.045 * e; A.li.c = 'wopen'; A.li.kc = 0.6 * e;
      if (X.glitch && ry > 0 && ry < TAU * ntw) { ry = Math.round(ry / 0.7) * 0.7; if (Math.random() < 0.12) off.x += (Math.random() - 0.5) * 0.012; }
    }
    // 세로축 돌림(ry): 탄창 가운데 축 둘레로 · 뒤집기(fl): 가운데 점 둘레로 — 부품 원점(윗면)이 축이 아니니 위치를 보정
    if (ry) {
      const s = Math.sin(ry), cs = Math.cos(ry), vx = B.cx - B.cx * cs - B.cz * s, vz = B.cz + B.cx * s - B.cz * cs;
      off.x += vx; off.y -= vz * Math.sin(rb); off.z += vz * Math.cos(rb);
      if (m2) A.mag2Ry = ry; else A.magRy = ry;
    }
    if (fl) {
      const c0 = Math.cos(rb), s0 = Math.sin(rb), c1 = Math.cos(rb + fl), s1 = Math.sin(rb + fl);
      off.y += (B.cy * c0 - B.cz * s0) - (B.cy * c1 - B.cz * s1); off.z += (B.cy * s0 + B.cz * c0) - (B.cy * s1 + B.cz * c1);
      if (m2) A.mag2Rot = rb + fl; else A.magRot = rb + fl;
    }
  }
  // 손바닥으로 탄창 바닥을 '탁': 옆으로 비켜 내려간 뒤 바닥 아래로 → 맞물리는 순간 쳐 올림 → 옆으로 빠져 원래 길로
  function tap(X, g, A, K, f, tot) {
    const s0 = Math.max(K.arr, K.seat - 0.13 / tot), tp = K.seat, s1 = tp + 0.22 / tot;
    if (f <= s0 || f >= s1) return;
    const mg = g.userData.parts && g.userData.parts.mag, B = geoOf(g, 'mag'); if (!mg || !B) return;
    const h = mg.userData.home, tx = h.x + B.cx, tz = h.z + B.cz, low = h.y + B.bot - 0.034, hitY = h.y + B.bot - 0.018;
    let w, x, y;
    if (f < tp) {
      const q = (f - s0) / (tp - s0);
      w = sm(q / 0.5); x = lerp(A.left.x + 0.022 * Math.sin(Math.PI * Math.min(1, q / 0.7)), tx, sm((q - 0.3) / 0.4)); y = lerp(low, hitY, sm((q - 0.72) / 0.28));
    } else {
      const q = (f - tp) * tot;
      w = 1 - sm((q - 0.09) / 0.13); x = lerp(tx, A.left.x + 0.022, sm(q / 0.09)); y = hitY - 0.01 * sm(q / 0.05);
      const e = Math.exp(-q * 16) * Math.sin(Math.min(1, q / 0.03) * Math.PI * 0.5); A.tiltX -= 0.07 * e * (X.tier >= 4 ? 1.3 : 1); A.tiltZ += 0.03 * e;   // 맞은 총이 살짝 튐
    }
    A.left.x = lerp(A.left.x, x, w); A.left.y = lerp(A.left.y, y, w); A.left.z = lerp(A.left.z, tz, w);
    A.li.c = 'tap'; A.li.kc = w;   // 손 자세는 원래 길(우물 → 앞손잡이 사이 어디든) 위에 세 번째 자세로 얹음 — 끝날 때 튀지 않게
  }

  // ---------- 덧그림: 빈 탄창 자리 홀로그램 · 새 탄창 충전 빛 (처음 쓸 때 한 번 만들고 다시 씀) ----------
  function mkHolo(X, g) {
    const mg = g.userData.parts && g.userData.parts.mag; X.holo = { root: null, mat: null };
    if (!mg || !mg.parent) return;
    mg.updateWorldMatrix(true, true);
    const inv = new THREE.Matrix4().copy(mg.matrixWorld).invert(), root = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: X.c1, wireframe: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const ms = []; mg.traverse((o) => { if (o.isMesh && !o.userData.noSkin) ms.push(o); });
    for (const o of ms) { const h = new THREE.Mesh(o.geometry, mat); h.matrixAutoUpdate = false; h.matrix.multiplyMatrices(inv, o.matrixWorld); h.userData.noSkin = true; h.renderOrder = 3; root.add(h); }
    root.position.copy(mg.userData.home); root.visible = false; root.userData.noSkin = true; mg.parent.add(root);
    X.holo.root = root; X.holo.mat = mat;
  }
  function mkChg(X, g, part) {
    const mg = g.userData.parts && g.userData.parts[part], L = (X.chg[part] = []);
    if (!mg) return;
    X.chgMat = X.chgMat || new THREE.MeshBasicMaterial({ color: X.c2, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const ms = []; mg.traverse((o) => { if (o.isMesh && !o.userData.noSkin) ms.push(o); });
    for (const o of ms) { const h = new THREE.Mesh(o.geometry, X.chgMat); h.scale.setScalar(1.035); h.visible = false; h.userData.noSkin = true; h.renderOrder = 2; o.add(h); L.push(h); }
  }
  function ovl(X, g) {
    const tm = GunSkin.time;
    if (X.hk > 0.002 && !X.holo) mkHolo(X, g);
    if (X.holo && X.holo.root) {
      const H = X.holo, on = X.hk > 0.002; H.root.visible = on;
      if (on) { const fl = X.glitch ? (Math.random() < 0.18 ? 0.25 : 1) : 0.8 + 0.2 * Math.sin(tm * 31); H.mat.opacity = 0.6 * X.hk * fl; }
    }
    if (X.ck > 0.002 && !X.chg[X.part]) mkChg(X, g, X.part);
    for (const k in X.chg) { const on = X.ck > 0.002 && k === X.part; for (const m of X.chg[k]) m.visible = on; }
    if (X.chgMat) X.chgMat.opacity = Math.min(1, X.ck * (0.8 + 0.2 * Math.sin(tm * 24)));
  }
  function ovlOff(X) { X.hk = X.ck = 0; if (X.holo && X.holo.root) X.holo.root.visible = false; for (const k in X.chg) for (const m of X.chg[k]) m.visible = false; }

  // ---------- 소리·입자 (06_combat.js updateReload — rl.t 를 더한 뒤 · 이번 프레임에 지난 때만) ----------
  const hit = (fr, tot, t0, t1) => fr > 0 && t0 < fr * tot && t1 >= fr * tot;
  const snd = (ph, X, pos, own) => { if (typeof Audio !== 'undefined' && Audio.rlFx) Audio.rlFx(ph, X.sty, pos, own, X.tier); };
  function pe(X, P, pos, vx, vy, vz, sz, life) {
    const s = X.sty, c = col(X), o = OPT[s];
    if (s === 'elec') GunSkin.fx.emit(P, pos, vx * 1.8, vy * 1.8, vz * 1.8, Math.random() < 0.3 ? 0xffffff : c, sz * 0.8, life * 0.5, o);
    else if (s === 'void') GunSkin.fx.emit(P, pos, -vx * 0.5, -vy * 0.5, -vz * 0.5, c, sz * 1.3, life, o);
    else if (s === 'glitch') GunSkin.fx.emit(P, pos, vx, vy * 0.2, vz, c, sz * 1.2, life * 0.6, o);
    else if (s === 'ice') GunSkin.fx.emit(P, pos, vx * 0.6, vy * 0.6, vz * 0.6, c, sz, life * 1.3, o);
    else if (s === 'star') GunSkin.fx.emit(P, pos, vx, vy, vz, Math.random() < 0.35 ? 0xffffff : c, sz, life * 1.2, o);
    else GunSkin.fx.emit(P, pos, vx, vy, vz, c, sz, life, o);
  }
  function burst(X, P, pos, n, spd, sz, life, k, kv) {
    for (let i = 0; i < n; i++) { _r.set(Math.random() - 0.5, Math.random() - 0.35, Math.random() - 0.5).normalize().multiplyScalar(spd * kv * (0.5 + Math.random())); pe(X, P, pos, _r.x, _r.y, _r.z, (0.003 + Math.random() * 0.003) * k, life * (0.7 + Math.random() * 0.6)); }
  }
  // 총 좌표의 둘레(축 = 총 좌표 ax)로 퍼지는 고리
  function ring(X, P, g, pos, n, spd, k, kv, ax) {
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU; if (ax === 'z') _r.set(Math.cos(a), Math.sin(a), 0); else _r.set(Math.cos(a), 0, Math.sin(a));
      _r.transformDirection(g.matrixWorld).multiplyScalar(spd * kv * (i % 2 ? 0.75 : 1));
      GunSkin.fx.emit(P, pos, _r.x, _r.y, _r.z, i % 3 ? col(X) : 0xffffff, (0.0035 + Math.random() * 0.002) * k, 0.26 + Math.random() * 0.1, O_TRAIL);
    }
  }
  function magC(g, part, out) { const mg = g.userData.parts && g.userData.parts[part], B = geoOf(g, part); if (!mg || !B) return null; out.set(B.cx, B.cy, B.cz); return mg.localToWorld(out); }
  function tick(c, rl, dt) {
    if (!c.pv && c.isPlayer && typeof VM !== 'undefined' && VM.active && VM.gun) tg(VM.gun, c, rl, dt, true);
    const g = c.rig && c.rig.gunObj; if (g && g.userData.skin) tg(g, c, rl, dt, false);
  }
  function tg(g, c, rl, dt, vm) {
    const X = stOf(g); if (!X || !GunSkin.shown(g)) return;
    const sc = GunSkin.sceneOf(g); if (!sc) return;
    if (!vm && !c.isPlayer && G.camera && Math.hypot(c.pos.x - G.camera.position.x, c.pos.z - G.camera.position.z) > 32) return;
    const tot = rl.total, t1 = rl.t, t0 = t1 - dt, P = GunSkin.fx.pool(sc), k = vm ? 1 : 2.4, kv = vm ? 1 : 1.6, own = !!c.isPlayer, pos = own ? null : c.pos, F = X.F, m = g.userData.meta;
    if (rl.kind !== 'mag' && rl.kind !== 'belt') {
      // 한 발씩 넣는 총: 넣을 때마다 작은 불티 · 끝에 털기(노리쇠 · 레버) 또는 착착 · 닫힘 불티 · (T3+) 끝나면 스캔
      for (let i = 0; i < rl.events.length; i++) {
        const e = rl.events[i]; if (!(t0 < e[0] && t1 >= e[0])) continue;
        if (X.tier >= 2 && (e[1] === 'shellIn' || e[1] === 'roundIn' || e[1] === 'gateIn' || e[1] === 'clipStrip')) {
          const lp = m.loadPort || m.breechHand || m.magPos || [0, 0, 0.1]; _p.fromArray(lp); g.localToWorld(_p); burst(X, P, _p, e[1] === 'clipStrip' ? 12 : 5, 0.25, k * 0.8, 0.3, k, kv);
        }
        // v41.91 끝 동작의 불티: 펌프 '착'(배출구) · 중절식 닫힘(약실)
        if (X.tier >= 2 && (e[1] === 'rackFwd' || e[1] === 'breakClose')) { _p.fromArray(e[1] === 'rackFwd' ? m.ejectPos || [0, 0.04, 0] : m.breechHand || [0, 0.05, 0.08]); g.localToWorld(_p); burst(X, P, _p, X.tier >= 4 ? 14 : 9, 0.4, k, 0.35, k, kv); }
      }
      { const D = Math.min(0.44, tot * 0.3), ft = tot * 0.98 - D + 0.04; if (F.flick && !rl.pump && rl.kind !== 'break' && t0 < ft && t1 >= ft) snd('flick', X, pos, own); }
      if (X.tier >= 3 && t0 < tot - 0.05 && t1 >= tot - 0.05) GunSkin.scan(X.I, 0.32, X.c1);
      return;
    }
    const T = rl.tl, K = T && keys(T); if (!K) return;
    const f = t1 / tot;
    if (F.recon) { const W = F.flick && endWin(X, rl, null, T); if (W && hit(W.s0 + 0.04 / tot, tot, t0, t1)) snd('flick', X, pos, own); return; }
    const ntoss = nToss(X, rl, K), ntw = nTw(X, rl, K), W = endWin(X, rl, K, T);
    if ((ntoss || ntw) && hit(K.c0 + 0.04 * (K.arr - K.c0), tot, t0, t1)) snd('whoosh', X, pos, own);
    if (ntoss && hit(K.c0 + 0.22 * (K.arr - K.c0), tot, t0, t1)) snd('toss', X, pos, own);
    if (ntoss && hit(K.c0 + 0.74 * (K.arr - K.c0), tot, t0, t1)) { snd('catch', X, pos, own); if (magC(g, K.part, _p)) burst(X, P, _p, 8, 0.3, 1, 0.3, k, kv); }
    // 돌리는·나는 탄창 꼬리 빛
    if (F.trail && (ntoss || ntw) && f > K.c0 + 0.04 && f < K.arr - 0.01 && magC(g, K.part, _p)) {
      for (let i = 0; i < (X.tier >= 4 ? 2 : 1); i++) GunSkin.fx.emit(P, _p, (Math.random() - 0.5) * 0.05 * kv, (Math.random() - 0.5) * 0.05 * kv, (Math.random() - 0.5) * 0.05 * kv, col(X), (0.003 + Math.random() * 0.0025) * k, 0.3 + Math.random() * 0.15, O_TRAIL);
    }
    // 충전: 새 탄창 둘레에서 알갱이가 빨려 듦
    const sEnd = K.seat > 0 ? K.seat : K.arr;
    if (F.charge && hit(K.pm, tot, t0, t1)) snd('charge', X, pos, own);
    if (F.charge && f > K.pm && f < sEnd && magC(g, K.part, _p)) {
      _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.05 * kv); _a.copy(_p).add(_r);
      GunSkin.fx.emit(P, _a, -_r.x / 0.22, -_r.y / 0.22, -_r.z / 0.22, col(X), (0.0028 + Math.random() * 0.002) * k, 0.22, O_CHG);
    }
    // 맞물림: 탁(T3+·UPGRADE L1+) = 큰 불티 + 고리 / 그 아래는 작은 불티
    if (K.seat > 0 && hit(K.seat, tot, t0, t1)) {
      const mp = m.magPos || [0, -0.02, 0.1];
      if (tapOn(X, rl, K)) {
        const mg = g.userData.parts && g.userData.parts.mag, B = geoOf(g, 'mag');
        if (mg && B) { _p.set(B.cx, B.bot - 0.01, B.cz); mg.localToWorld(_p); } else { _p.fromArray(mp); g.localToWorld(_p); }
        snd('tap', X, pos, own); burst(X, P, _p, 8 + X.tier * 4, 0.45, 1, 0.32, k, kv); ring(X, P, g, _p, 10 + X.tier * 2, 0.55, k, kv, 'y');
        GunSkin.fx.emit(P, _p, 0, 0, 0, 0xffffff, 0.03 * k, 0.12, O_FLASH);
      } else if (F.spark) { _p.fromArray(mp); _p.y -= 0.02; g.localToWorld(_p); burst(X, P, _p, 4 + X.tier * 2, 0.3, 0.8, 0.25, k, kv); }
      if (F.scan) GunSkin.scan(X.I, 0.32, X.c1);
    }
    if (F.holo && hit(K.h0, tot, t0, t1)) snd('holo', X, pos, own);
    // 보여 주기 · 털기 · 피날레(가장 눕혔을 때 — 보여 주기가 안 들어가는 빈 탄창 장전은 털기 끝에 작게)
    if (W) {
      if (hit(W.s0 + (W.show ? 0.06 : 0.03) / tot, tot, t0, t1)) snd(W.show ? 'show' : 'flick', X, pos, own);
      if (F.fin && hit(W.s0 + (W.show ? 0.45 : 0.7) * W.D / tot, tot, t0, t1)) {
        const I = X.I, n = W.show ? 1 : 0.55; _p.set(0, m.boreY || 0.03, (I.z0 + I.z1) * 0.5); g.localToWorld(_p);
        snd('fin', X, pos, own); burst(X, P, _p, Math.round(26 * n), 0.5, 1.2, 0.45, k, kv); ring(X, P, g, _p, Math.round(22 * n), 0.7, k, kv, 'z');
        GunSkin.fx.emit(P, _p, 0, 0, 0, 0xffffff, 0.05 * k * n, 0.16, O_FLASH); GunSkin.scan(I, 0.42, X.c1);
      }
    }
  }
  // ---------- 매 프레임 처음 (GunSkin.update): 장전이 끝난 총의 덧그림 끄기 ----------
  function update() {
    FRM++;
    if (ACT.size) for (const g of ACT) { const X = g.userData.rlx; if (!X || X.frm < FRM - 1) { if (X) ovlOff(X); ACT.delete(g); } }
  }
  // 상점·창고 표시용: 이 스킨의 장전 모션 등급 (0 = 없음) · UPGRADE 는 카드가 보여 주는 외형 단계(GunSnd.cardKind 와 같은 규칙)
  function lvOf(d) { return d.upg.lv || (typeof Upg !== 'undefined' && Upg.owned && Upg.owned(d.upg.base) ? Upg.selected(d.upg.base) | 0 : 0); }
  function tierOf(id) {
    const d = typeof GSKINS !== 'undefined' && GSKINS[id]; if (!d || !held(d.gun)) return 0;
    if (d.upg) return UPT[clamp(lvOf(d), 0, 7)];
    return d.xm ? 5 : d.eps ? 4 : d.tester ? 3 : d.rar >= 5 && (d.fx || d.mo) ? 2 : d.pass ? 1 : 0;
  }
  const TNAME = ['', '손목 털기', '탄창 돌리기', '탄창 돌리기 · 탁 · 홀로그램', '탄창 던져 받기 · 충전 빛 · 보여 주기', '던져 받기 · 크게 보여 주기 · 피날레'];
  const UNAME = ['손목 털기', '탁 치기', '탄창 돌리기', '돌리기 · 탁 · 홀로그램', '탄창 던져 받기', '던지기 · 보여 주기 · 피날레', '재구성 장전', '재구성 장전'];

  // ---------- 창고·상점 미리보기: 로비 가운데 캐릭터가 이 스킨 총으로 전술 → 빈 탄창 장전을 한 번씩 (11_game.js Lobby.show({kind:'rl'})) ----------
  //  경기와 같은 reloadPlan · weaponAnim · mo · tick 을 가짜 캐릭터로 — 탄이 채워지는 때도 같은 사건(magIn …)에서
  function pvMake(spec, rig, g) {
    const d = ITEMS[spec.gun], wi = newWeapon(spec.gun, d.mag);
    const c = { pv: true, isPlayer: true, rl: null, cycle: null, slideKick: 0, fireCd: 0, bodyYaw: 0, rig, pos: null, weapon: wi, inv: { magSize: () => d.mag, count: () => 999 } };
    return { c, g, rig, d, n: 0, wait: 0.6, tgt: new THREE.Vector3(), tv: new THREE.Vector3(), init: false, opts: { still: true, rlc: c } };
  }
  function pvStep(P, dt) {
    const c = P.c, wi = c.weapon;
    if (!c.rl) {
      P.wait -= dt; if (P.wait > 0) return true;
      if (P.n >= 2) return false;
      wi.mag = P.n ? 0 : Math.max(1, Math.round(P.d.mag * 0.35)); c.rl = reloadPlan(c, wi, P.d); P.n++;
      GunSkin.reload(c, 'start'); return true;
    }
    const rl = c.rl; rl.t += dt; tick(c, rl, dt);
    while (c.rl && rl.ev < rl.events.length && rl.t >= rl.events[rl.ev][0]) {
      const e = rl.events[rl.ev][1]; rl.ev++;
      if (e === 'magIn' || e === 'magInAk' || e === 'boxIn' || e === 'drumIn' || e === 'panOn' || e === 'clipStrip') wi.mag = P.d.mag;
      else if (e === 'shellIn' || e === 'roundIn' || e === 'gateIn') wi.mag = Math.min(P.d.mag, wi.mag + 1);
      if (e === 'magFree' || e === 'magIn' || e === 'magInAk') GunSkin.reload(c, 'mag', e);
      if (typeof Audio !== 'undefined' && Audio.mech) Audio.mech(e, null, wi.id, true);
    }
    if (rl.t >= rl.total) { c.rl = null; wi.mag = P.d.mag; GunSkin.reload(c, 'done'); P.wait = 0.8; }
    return true;
  }
  function pvEnd(P) { if (!P) return; const X = P.g.userData.rlx; if (X) ovlOff(X); }
  let pvT = 0;
  function preview(id) {
    const d = typeof GSKINS !== 'undefined' && GSKINS[id]; if (!d || typeof Lobby === 'undefined' || !Lobby.rig || performance.now() - pvT < 300) return;
    pvT = performance.now(); if (typeof Audio !== 'undefined' && Audio.init) Audio.init();
    let back = null; try { back = Lobby.scKey ? JSON.parse(Lobby.scKey) : null; } catch (e) { back = null; }
    if (back && back.kind === 'rl') back = back.back || null;
    Lobby.show({ kind: 'rl', gun: d.gun, skin: d.upg && !d.upg.lv && lvOf(d) ? `${d.upg.base}_l${lvOf(d)}` : id, back, n: pvT });
  }
  // 카드에 붙이는 작은 '장전 모션 보기' 단추 (🔊 총성 듣기 옆 · 버튼 안에도 들어가게 span role=button)
  const ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11.5a8 8 0 1 0-2.4 5.9"/><path d="M20.4 4.2v7.2h-7.2"/><rect x="10.1" y="8.6" width="3.8" height="7" rx=".7" fill="currentColor" stroke="none"/></svg>';
  function btn(id) {
    const t = tierOf(id), d = t && GSKINS[id]; if (!t || typeof Lobby === 'undefined') return null;
    const b = document.createElement('span'); b.className = 'grl-btn t' + t; b.setAttribute('role', 'button'); b.tabIndex = 0; b.innerHTML = ICON;
    b.title = '장전 모션 보기 — ' + (d.upg ? 'UPGRADE LV ' + clamp(lvOf(d), 0, 7) + ' · ' + UNAME[clamp(lvOf(d), 0, 7)] + ' (단계마다 바뀜)' : TNAME[t]); b.setAttribute('aria-label', b.title);
    const go = (e) => { e.stopPropagation(); e.preventDefault(); b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); preview(id); };
    b.addEventListener('click', go); b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') go(e); });
    return b;
  }
  return { mo, tick, update, tierOf, stOf, keys, endWin, pvMake, pvStep, pvEnd, preview, btn, _act: ACT };
})();
