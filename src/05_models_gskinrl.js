// ---------- v30.9 고급 총 스킨 장전 모션 (RlFx) ----------
// 등급이 높을수록 같은 장전 시간 안에서 손동작·총 움직임·빛이 화려해짐 — 보이는 것만 바꿈
//  장전 시간 · 탄이 채워지는 때(magIn …) · 이동·취소 규칙은 06_combat.js 그대로. 여기서는 weaponAnim 결과 A 의 손·탄창·기울기만 고치고
//  소리·입자는 updateReload 가 부르는 tick 에서 (경기 판정에 쓰는 값은 읽기만)
//  T1 패스 한정(희귀·영웅): 끝에 손목 털기 + 끼울 때 작은 불티
//  T2 울트라레어: 새 탄창을 손가락으로 한 바퀴 돌려 가져옴 + 꼬리 빛 + 털기
//  T3 테스터: 두 바퀴 + 손바닥으로 탄창 바닥을 '탁' + 빈 탄창 자리에 홀로그램 윤곽 + 스캔
//  T4 엡실론: 새 탄창을 총 옆으로 던져 공중에서 한 바퀴 뒤집어 받음 + 탁 + 탄창 충전 빛
//  T5 EXCLUSIVE: 더 높이 두 바퀴 + 탁 + 마지막에 총을 놓고 총열 축으로 한 바퀴 휙 돌려 다시 잡음 + 피날레
//  UPGRADE: 단계마다 하나씩 (L0 털기 → L1 탁 → L2 돌리기 → L3 홀로그램 → L4 던지기 → L5 총 돌리기 · L6·L7 은 원래 재구성 장전 + 털기)
//  1인칭(09_player.js) · 3인칭(04_motion.js, 가까울 때) · 창고·상점 미리보기(poseLobby) 가 같은 mo/post 를 씀
//  총 좌표 기준: x+ = 총 왼쪽(왼손 쪽) · y+ = 위 · z+ = 총구 쪽 / 탄창 부품 원점 = 탄창 윗면(다 끼운 자리 = userData.home)
const RlFx = (() => {
  const sm = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  const TIER = [null,
    { flick: 1, spark: 1 },
    { tw: 1, flick: 1, spark: 1, trail: 1 },
    { tw: 2, tap: 1, holo: 1, flick: 1, spark: 1, trail: 1, scan: 1 },
    { toss: 1, tap: 1, charge: 1, flick: 1, spark: 1, trail: 1, scan: 1 },
    { toss: 2, tap: 1, spin: 1, charge: 1, fin: 1, spark: 1, trail: 1, scan: 1 }];
  // UPGRADE 단계 0–7 (L6·L7 recon = GunUpg.rlMo 의 재구성 장전을 그대로 두고 끝 털기만)
  const UPG = [{ flick: 1 }, { flick: 1, tap: 1, spark: 1 }, { tw: 1, flick: 1, spark: 1, trail: 1 }, { tw: 1, tap: 1, holo: 1, flick: 1, spark: 1, trail: 1, scan: 1 },
    { toss: 1, tap: 1, flick: 1, spark: 1, trail: 1, scan: 1 }, { toss: 1, tap: 1, spin: 1, fin: 1, spark: 1, trail: 1, scan: 1 }, { flick: 1, recon: 1 }, { flick: 1, recon: 1 }];
  const UPT = [1, 1, 2, 3, 4, 5, 5, 5];
  // 스킨 결: 입자 움직임·소리 높이
  const STY = { ember: 'fire', flame: 'fire', molten: 'fire', infernal: 'fire', dusk: 'fire', apocalypse: 'fire', frost: 'ice', xsnow: 'ice', aurora: 'ice', lake: 'ice',
    spark: 'elec', storm: 'elec', divine: 'elec', omega: 'elec', upgion: 'elec', glitch: 'glitch', zero: 'glitch', chaos: 'glitch',
    void: 'void', voidr: 'void', horizon: 'void', upgnight: 'void', frontier: 'star', celestial: 'star', seraph: 'star', dynasty: 'star', xstar: 'star', xgift: 'star', upgprism: 'star' };
  const OPT = { fire: { g: 0.5, drag: 2, grow: -0.3 }, ice: { g: -0.4, drag: 2.5, sq: 1 }, elec: { drag: 7 }, glitch: { sq: 1, drag: 9 }, void: { grow: -0.7, drag: 1.5, so: 0.5 }, star: { drag: 2.2, grow: 0.5 } };
  const O_TRAIL = { drag: 3, grow: -0.5 }, O_CHG = { grow: -0.6 }, O_FLASH = { grow: 1.5 };
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3(), _r = new THREE.Vector3();
  const ACT = new Set(), SPUN = new Set(); let FRM = 0;

  // ---------- 총마다 한 번: 등급 · 색 ----------
  function stOf(g) {
    const ud = g.userData; if (ud.rlx !== undefined) return ud.rlx;
    const I = ud.skin, d = I && I.d; let X = null;
    if (d && d.gun !== 'pzf' && ud.meta) {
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
      R.box = R.an === 'well' || R.an === 'knock' || R.an === 'wellRock';   // 아래로 끼우는 상자 탄창 (드럼·원판·탄통은 던지기·치기 없이 돌리기만)
    }
    return (T._rk = R);
  }
  const nToss = (X, rl, K) => (rl.kind === 'mag' && K.box ? X.F.toss || 0 : 0);
  const nTw = (X, rl, K) => (rl.kind === 'mag' && !nToss(X, rl, K) ? X.F.tw || (X.F.toss ? 1 : 0) : 0);
  const tapOn = (X, rl, K) => !!X.F.tap && rl.kind === 'mag' && K.box && K.seat > 0;
  // 총 돌리기 구간 [st, st + D/tot] (D 초) — 손을 다 뗀 뒤 · 끝나기 전에 넉넉히 들어갈 때만
  const SW = { st: 0, D: 0, ov: undefined, T: null, M: null };   // ov: 왼손이 오른쪽에서 출발하는지 (T·meta·st 가 같으면 다시 안 셈)
  function spinWin(X, rl, K) {
    if (!X.F.spin || !K) return null;
    const tot = rl.total, st = Math.max(K.rel, K.relR, tapOn(X, rl, K) ? K.seat + 0.22 / tot : 0) + 0.02, D = Math.min(0.45, (0.95 - st) * tot);
    if (D < 0.3) return null;
    if (SW.st !== st) SW.ov = undefined;
    SW.st = st; SW.D = D; return SW;
  }
  const setI = (info, a, b, k) => { info.a = a; info.b = b; info.k = k; };

  // ---------- 동작 (weaponAnim 다음 · applyParts 전) ----------
  function mo(I, g, A, c) {
    const X = stOf(g); if (!X) return;
    unspin(g);
    const rl = c.rl; if (!rl) return;
    X.frm = FRM; ACT.add(g); X.hk = X.ck = 0;
    const meta = g.userData.meta, F = X.F, tot = rl.total;
    if (rl.kind !== 'mag' && rl.kind !== 'belt') { if (F.flick) flick(A, (rl.t - (tot - 0.36)) / 0.32, 0.8); ovl(X, g); return; }
    const T = rl.tl, K = T && keys(T), f = rl.t / tot;
    if (!K || F.recon) { if (F.flick) flick(A, (f - (K ? K.rel : 0.8)) * tot / 0.3, 1); ovl(X, g); return; }
    X.part = K.part;
    const ntoss = nToss(X, rl, K), ntw = nTw(X, rl, K);
    if ((ntoss || ntw) && f > K.pm && f < K.arr) carry(X, g, A, rl, T, K, meta, f, ntoss, ntw);
    if (tapOn(X, rl, K)) tap(X, g, A, K, f, tot);
    if (F.holo) { const h1 = K.seat > 0 ? K.seat : K.arr; X.hk = f > K.h0 && f < h1 + 0.12 / tot ? sm((f - K.h0) * tot / 0.12) * (1 - sm((f - h1) * tot / 0.12)) : 0; }
    if (F.charge) { const s = K.seat > 0 ? K.seat : K.arr; X.ck = f <= K.pm || f >= s + 0.3 / tot ? 0 : f < s ? 0.15 + 0.6 * sm((f - K.pm) / (s - K.pm)) : (0.75 + 0.9 * Math.exp(-(f - s) * tot * 20)) * (1 - (f - s) * tot / 0.3); }
    const W = spinWin(X, rl, K);
    if (W) { if (W.ov === undefined || W.T !== T || W.M !== meta) { W.T = T; W.M = meta; track(T.hand, W.st, meta, _p); W.ov = _p.x < 0.06; } spin(A, meta, (f - W.st) * tot / W.D, W.ov); }
    else if (F.flick || F.spin) flick(A, (f - K.rel) * tot / 0.3, 1);
    ovl(X, g);
  }
  // 손목 털기: 손을 뗀 뒤 총을 한 번 휙 굴렸다 제자리 (두 손 다 총에 붙어 있어 같이 움직임)
  function flick(A, x, k) {
    if (x <= 0 || x >= 1) return;
    const e = Math.exp(-4 * x) * (1 - x);
    A.tiltZ += 0.6 * k * Math.sin(2.6 * Math.PI * x) * e; A.tiltX += 0.12 * k * Math.sin(2 * Math.PI * x) * e;
  }
  // 새 탄창: 손가락으로 돌리며 가져옴(ntw) / 총 옆으로 던져 뒤집어 받음(ntoss)
  function carry(X, g, A, rl, T, K, meta, f, ntoss, ntw) {
    const B = geoOf(g, K.part); if (!B) return;
    const u = (f - K.pm) / (K.arr - K.pm), m2 = K.part === 'mag2', off = m2 ? A.mag2Off : A.magOff;
    track(T.hand, K.inE, meta, _b);   // 손에 든 탄창의 기준 (weaponAnim 의 inn·spare 와 같음)
    // 들어올 때의 젖힘 (AK식·로킹) — weaponAnim 은 inn 전에는 탄창을 숨기므로 그 앞은 들어올 때의 각도로
    const rb = m2 ? A.mag2Rot : T.inn && f < T.inn[0] ? (T.rock ? T.rock.amt : rl.style === 'ak' ? -0.42 : 0) : A.magRot;
    if (!m2) { A.magVis = true; A.magRot = rb; } else A.mag2Vis = true;
    let fl = 0, ry = 0;
    if (ntoss) {
      // 0–0.3 손이 총 옆 아래(던질 자리)로 · 0.3–0.72 공중에서 뒤집힘(손은 비켜 펼침) · 0.72–0.8 받으며 살짝 내려감 · 0.8–0.9 안쪽으로 · 0.9–1 우물로 밀어 넣음
      const hi = ntoss > 1, sx = hi ? 0.085 : 0.075;
      anchorPos(meta, 'pouch', _a); anchorPos(meta, K.an, _c); _d.copy(_c); _d.x += sx; _d.y -= hi ? 0.12 : 0.1;
      if (u < 0.3) { const v = sm(u / 0.3); A.left.copy(_a).lerp(_d, v); setI(A.li, 'pouch', K.an, v); off.copy(A.left).sub(_b); }
      else if (u < 0.72) {
        const v = (u - 0.3) / 0.42, w = Math.sin(Math.PI * v);
        A.left.copy(_d); A.left.x += 0.016 * w; A.left.y -= 0.03 * w; setI(A.li, K.an, 'wopen', Math.min(1, w * 1.8));
        off.copy(_d).sub(_b); off.y += (hi ? 0.2 : 0.15) * 4 * v * (1 - v); fl = TAU * ntoss * v;
      } else if (u < 0.8) { A.left.copy(_d); A.left.y -= 0.012 * Math.sin(Math.PI * (u - 0.72) / 0.08); setI(A.li, K.an, K.an, 1); off.copy(A.left).sub(_b); }
      else {
        // 옆에서 바로 대각선으로 들어가면 탄창 윗면이 우물 테를 긁으니 ㄴ자로: 먼저 안쪽, 그다음 위로
        const v1 = sm((u - 0.8) / 0.1), v2 = sm((u - 0.9) / 0.1);
        A.left.set(lerp(_d.x, _c.x, v1), lerp(_d.y, _c.y, v2), lerp(_d.z, _c.z, v1)); setI(A.li, K.an, K.an, 1); off.copy(A.left).sub(_b);
      }
    } else {
      off.copy(A.left).sub(_b);
      ry = TAU * ntw * sm(u / 0.8);   // 우물 가까이 오기 전에 다 돎
      // 쥔 채로 돌리면 탄창 모서리가 손가락을 뚫으니, 도는 동안 손바닥 위로 4.5cm 띄우고 손가락을 반쯤 폄 (손바닥 위에서 돌리기)
      const e = sm(u / 0.15) * (1 - sm((u - 0.62) / 0.18)); off.y += 0.045 * e; A.li.c = 'wopen'; A.li.kc = 0.6 * e;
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
    const s0 = Math.max(K.arr, K.seat - 0.1 / tot), tp = K.seat, s1 = tp + 0.22 / tot;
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
  // 총 돌리기: 두 손을 놓고(오른손은 손잡이 아래, 왼손은 돌아가는 총이 닿지 않는 바깥) 총을 앞·가운데로 띄워 총열 축으로 한 바퀴 — 총 자체는 post 에서
  //  (제자리에서 돌리면 1인칭에서 개머리판이 카메라 앞을 덮으므로 앞으로 0.2 · 화면 가운데 쪽으로 0.045 내밀었다가 돌아옴)
  //  over: 왼손이 총 오른쪽(장전 손잡이 등)에서 출발 — 몸통을 가로지르지 않게 위로 넘어감 (x 는 늦게, y 는 들어 올림)
  function spin(A, meta, u, over) {
    if (u <= 0 || u >= 1) return;
    const w = sm(u / 0.16) * (1 - sm((u - 0.84) / 0.16)), by = meta.boreY || 0.03;
    anchorPos(meta, 'grip', _a); _a.y -= 0.09; _a.z -= 0.04; A.right.lerp(_a, w); A.ri.c = 'free'; A.ri.kc = w;
    _c.set(0.3, by - 0.1, meta.forePos ? meta.forePos[2] - 0.06 : 0.18);
    if (over && u < 0.5) { const wx = sm((w - 0.3) / 0.7); A.left.x = lerp(A.left.x, _c.x, wx); A.left.y = lerp(A.left.y, _c.y, w) + 0.22 * Math.sin(Math.PI * w); A.left.z = lerp(A.left.z, _c.z, w); }
    else A.left.lerp(_c, w);
    A.li.c = 'free'; A.li.kc = w;
    A.spin = TAU * sm((u - 0.2) / 0.62); A.spinW = sm((u - 0.1) / 0.16) * (1 - sm((u - 0.78) / 0.14)); A.spinL = 0.04 * A.spinW;   // 손을 다 뗀 뒤에 내밀고, 손이 돌아오기 전에 제자리 (손 속으로 미끄러지지 않게)
  }
  // 손을 맞춘 뒤 총만 띄워 총열 축(0, boreY, z) 둘레로 돌림 — 다음 프레임 처음(update · mo)에 되돌림
  function post(g, A) {
    const X = g.userData.rlx; if (!X || !(A.spin >= 0)) return;
    unspin(g);
    const th = A.spin, by = g.userData.meta.boreY || 0.03, w = A.spinW || 0, S = X.sp || (X.sp = { on: false, x: 0, y: 0, z: 0, r: 0 });
    S.x = by * Math.sin(th) + 0.045 * w; S.y = by * (1 - Math.cos(th)) + (A.spinL || 0); S.z = 0.2 * w; S.r = th;
    g.position.x += S.x; g.position.y += S.y; g.position.z += S.z; g.rotation.z += S.r; S.on = true; SPUN.add(g);
  }
  function unspin(g) { const X = g.userData.rlx, S = X && X.sp; if (!S || !S.on) return; g.position.x -= S.x; g.position.y -= S.y; g.position.z -= S.z; g.rotation.z -= S.r; S.on = false; }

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
      // 한 발씩 넣는 총: 넣을 때마다 작은 불티 · 끝에 털기 · (T3+) 끝나면 스캔
      for (let i = 0; i < rl.events.length; i++) {
        const e = rl.events[i]; if (!(t0 < e[0] && t1 >= e[0])) continue;
        if (X.tier >= 2 && (e[1] === 'shellIn' || e[1] === 'roundIn' || e[1] === 'gateIn' || e[1] === 'clipStrip')) {
          const lp = m.loadPort || m.magPos || [0, 0, 0.1]; _p.fromArray(lp); g.localToWorld(_p); burst(X, P, _p, e[1] === 'clipStrip' ? 12 : 5, 0.25, k * 0.8, 0.3, k, kv);
        }
      }
      if (F.flick && t0 < tot - 0.36 && t1 >= tot - 0.36) snd('flick', X, pos, own);
      if (X.tier >= 3 && t0 < tot - 0.05 && t1 >= tot - 0.05) GunSkin.scan(X.I, 0.32, X.c1);
      return;
    }
    const T = rl.tl, K = T && keys(T); if (!K) return;
    const f = t1 / tot;
    if (F.recon) { if (F.flick && hit(K.rel, tot, t0, t1)) snd('flick', X, pos, own); return; }
    const ntoss = nToss(X, rl, K), ntw = nTw(X, rl, K), W = spinWin(X, rl, K);
    if ((ntoss || ntw) && hit(K.pm, tot, t0, t1)) snd('whoosh', X, pos, own);
    if (ntoss && hit(K.pm + 0.3 * (K.arr - K.pm), tot, t0, t1)) snd('toss', X, pos, own);
    if (ntoss && hit(K.pm + 0.72 * (K.arr - K.pm), tot, t0, t1)) { snd('catch', X, pos, own); if (magC(g, K.part, _p)) burst(X, P, _p, 8, 0.3, 1, 0.3, k, kv); }
    // 돌리는·나는 탄창 꼬리 빛
    if (F.trail && (ntoss || ntw) && f > K.pm + 0.04 && f < K.arr - 0.01 && magC(g, K.part, _p)) {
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
    // 총 돌리기 · 피날레
    if (W) {
      if (hit(W.st + 0.1 * W.D / tot, tot, t0, t1)) snd('spin', X, pos, own);
      if (F.fin && hit(W.st + 0.86 * W.D / tot, tot, t0, t1)) {
        const I = X.I; _p.set(0, m.boreY || 0.03, (I.z0 + I.z1) * 0.5); g.localToWorld(_p);
        snd('fin', X, pos, own); burst(X, P, _p, 26, 0.5, 1.2, 0.45, k, kv); ring(X, P, g, _p, 22, 0.7, k, kv, 'z');
        GunSkin.fx.emit(P, _p, 0, 0, 0, 0xffffff, 0.05 * k, 0.16, O_FLASH); GunSkin.scan(I, 0.42, X.c1);
      }
    } else if ((F.flick || F.spin) && hit(K.rel, tot, t0, t1)) snd('flick', X, pos, own);
  }
  // ---------- 매 프레임 처음 (GunSkin.update): 지난 프레임에 띄운 총 되돌리기 · 장전이 끝난 총의 덧그림 끄기 ----------
  function update() {
    FRM++;
    if (SPUN.size) { for (const g of SPUN) unspin(g); SPUN.clear(); }
    if (ACT.size) for (const g of ACT) { const X = g.userData.rlx; if (!X || X.frm < FRM - 1) { if (X) ovlOff(X); ACT.delete(g); } }
  }
  // 상점·창고 표시용: 이 스킨의 장전 모션 등급 (0 = 없음) · UPGRADE 는 카드가 보여 주는 외형 단계(GunSnd.cardKind 와 같은 규칙)
  function lvOf(d) { return d.upg.lv || (typeof Upg !== 'undefined' && Upg.owned && Upg.owned(d.upg.base) ? Upg.selected(d.upg.base) | 0 : 0); }
  function tierOf(id) {
    const d = typeof GSKINS !== 'undefined' && GSKINS[id]; if (!d || d.gun === 'pzf') return 0;
    if (d.upg) return UPT[clamp(lvOf(d), 0, 7)];
    return d.xm ? 5 : d.eps ? 4 : d.tester ? 3 : d.rar >= 5 && (d.fx || d.mo) ? 2 : d.pass ? 1 : 0;
  }
  const TNAME = ['', '손목 털기', '탄창 돌리기', '탄창 두 바퀴 · 탁 · 홀로그램', '탄창 던져 받기 · 충전 빛', '두 바퀴 던지기 · 총 돌리기 · 피날레'];
  const UNAME = ['손목 털기', '탁 치기', '탄창 돌리기', '돌리기 · 탁 · 홀로그램', '탄창 던져 받기', '던지기 · 총 돌리기 · 피날레', '재구성 장전', '재구성 장전'];

  // ---------- 창고·상점 미리보기: 로비 가운데 캐릭터가 이 스킨 총으로 전술 → 빈 탄창 장전을 한 번씩 (11_game.js Lobby.show({kind:'rl'})) ----------
  //  경기와 같은 reloadPlan · weaponAnim · mo/post · tick 을 가짜 캐릭터로 — 탄이 채워지는 때도 같은 사건(magIn …)에서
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
  function pvEnd(P) { if (!P) return; unspin(P.g); const X = P.g.userData.rlx; if (X) ovlOff(X); }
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
  return { mo, post, tick, update, tierOf, stOf, keys, pvMake, pvStep, pvEnd, preview, btn, _act: ACT, _spun: SPUN };
})();
