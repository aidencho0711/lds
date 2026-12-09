// ============================================================
// 10_evo.js — EPSILON EVOLUTION 공통 진행 시스템: 단계(LEVEL 0~5) · 재료 · 재화 · 비용 · 저장 · 획득 경로
//  · 종류(차량·총기)와 상관없는 부분만 여기. 외형은 종류별 모듈이 맡는다
//    차량: 05_models_vevo.js(레벨별 파츠) · 10_evo_veh.js(AURELION GT 정의 · LAB 무대)  /  총기: 총기 업그레이드 모듈이 Evo.define(…, { kind: 'gun' })
//    LAB 화면·성공 연출: 10_evo_lab.js (EvoLab) — 창고 → 공방소
//  · 정의: Evo.define(스킨 id, { kind, name, rar, max, levels: [{ code, name, sub, parts: [바뀌는 외형], fx: [해금 효과], anim: [애니메이션], cost: [{ id, n }] }] })
//    levels[0] = 기본(INITIAL FORM, 비용 없음) · levels[L].cost = L-1 → L 로 올리는 비용 (재화·재료 id + 수량)
//  · 저장: STATS.evo = { v, lv: { 스킨: 레벨 }, w: { 재화·재료: 수량 }, x: { d 날짜, ex 오늘 바꾼 횟수, md 오늘 재료 받은 판수, fm 오늘 첫 판, sd 오늘 보급품, gx 오늘 토큰 교환, wk 주, px 이번 주 프리즘 교환, sw 이번 주 보급품, pc 이번 주 프리즘 합성 } }
//    → STATS 와 함께 서버(player_data.stats)에 저장 · 여러 기기는 Evo.merge(마지막 동기화, 이 기기, 서버): 수량은 바뀐 양만, 레벨은 큰 쪽
//  · 이미 가진 스킨은 레벨 기록이 없으면 Level 1 로 시작(v27 출시 보상) · 출시 뒤 새로 얻은 스킨은 Level 0 (Eco.give → Evo.acquired)
//  · 레벨은 겉모습·연출만 바꾼다 (속도·가속·체력·충돌·조향·피해는 그대로)
// ============================================================
// 재화 (기존 골드 탄피 · 차량/총기 교환 코인은 그대로)
const EVO_CUR = {
  evc: { name: '에보 코어', en: 'EVO CORE', col: '#ffd98a', desc: '업그레이드에 드는 기본 재화 — 배틀로얄 경기 · 미션 · 출석 · 공방 교환소(골드 탄피) · 공방 금고' },
  wst: { name: '공방 토큰', en: 'FORGE TOKEN', col: '#9fd6ff', desc: '상자를 뽑을 때(골드 탄피 100마다 1개) · 공방 교환소에서 재료로 바꿈' },
};
// 업그레이드 재료 (총기 쪽에서 더 필요하면 여기에 추가)
const EVO_MAT = {
  alloy: { name: '리퀴드 합금', en: 'LIQUID ALLOY', col: '#cfd5de', desc: '차체·휠·도장 — 경기 보상 · 주간 미션 · 공방 교환소 · 공방 금고' },
  carbon: { name: '카본 위브', en: 'CARBON WEAVE', col: '#7d8794', desc: '카본 패널·에어로 파츠 — 경기 보상 · 일일 미션 보너스 · 공방 교환소 · 공방 금고' },
  photon: { name: '포톤 렌즈', en: 'PHOTON LENS', col: '#a8ecff', desc: '헤드라이트·LED·발광 — 경기 보상 · 주간 미션 · 공방 교환소 · 공방 금고' },
  flux: { name: '플럭스 코일', en: 'FLUX COIL', col: '#ffb45a', desc: '에너지 연출 — 경기 보상 · 활약 보너스 · 보급 상자 · 오늘 첫 판 · 우승 · 공방 보급품 · 합성 · 엡실론 금고 · 출석 7일째 · 공방 금고' },
  prism: { name: '엡실론 프리즘', en: 'EPSILON PRISM', col: '#d9a8ff', desc: '최종 단계 핵심 — 출석 7일째 · 우승 · 보급 상자(드묾) · 주간 공방 보급품 · 공방 교환소(주 2개) · 합성(주 2개) · 공방 금고' },
};
// 재화·재료 아이콘 (SVG 안쪽)
const EVO_ICO = {
  evc: '<path d="M12 2l8 5v10l-8 5-8-5V7z" fill="#3a2a10" stroke="#ffd98a" stroke-width="1.6"/><path d="M12 6l4.5 3v6L12 18l-4.5-3V9z" fill="#ffd98a"/><circle cx="12" cy="12" r="2" fill="#fff6dc"/>',
  wst: '<circle cx="12" cy="12" r="9" fill="#10243a" stroke="#9fd6ff" stroke-width="1.6"/><path d="M8 15l4-7 4 7zM10 12.5h4" fill="none" stroke="#9fd6ff" stroke-width="1.6"/>',
  alloy: '<path d="M3 15l5-6h8l5 6-5 4H8z" fill="#8f98a4" stroke="#eef2f7" stroke-width="1.3"/><path d="M8 9l4 10 4-10" fill="none" stroke="#eef2f7" stroke-width="1"/>',
  carbon: '<rect x="4" y="4" width="16" height="16" rx="2" fill="#1b1e22" stroke="#7d8794" stroke-width="1.4"/><path d="M4 9l5-5M4 14l10-10M4 19l15-15M9 20l11-11M14 20l6-6" stroke="#5a636e" stroke-width="1.4"/>',
  photon: '<circle cx="12" cy="12" r="8" fill="#0c2a36" stroke="#a8ecff" stroke-width="1.5"/><circle cx="12" cy="12" r="4.2" fill="#a8ecff"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke="#e6fbff" stroke-width="1.3"/>',
  flux: '<path d="M7 4c6 0 10 3 10 8s-4 8-10 8" fill="none" stroke="#ffb45a" stroke-width="2"/><path d="M9 7c3.6 0 6 2 6 5s-2.4 5-6 5" fill="none" stroke="#ffd9a0" stroke-width="1.6"/><path d="M13 3l-3 9h4l-3 9" fill="none" stroke="#fff3dc" stroke-width="1.4"/>',
  prism: '<path d="M12 2l7 7-7 13-7-13z" fill="#3a1a5a" stroke="#d9a8ff" stroke-width="1.5"/><path d="M5 9h14M12 2v20M8.5 9L12 22l3.5-13" fill="none" stroke="#f0dcff" stroke-width="1"/>',
};
// 획득·교환 수치 (한곳에서 조정)
const EVO_EARN = {
  // v28.6 재료가 너무 귀해서 늘림: 판마다 확률·양·하루 판수 ↑ · 오늘 첫 판 · 활약 보너스 · 보급 상자 · 골드 주머니 (아래 supply · fuse · shop.wst 도 새 경로)
  match: { evc: 12, kill: 3, killMax: 10, top10: 10, win: 40, matDay: 15, matP: 0.85, matN: [3, 5], fluxP: 0.35, prismP: 0.04, winFlux: 2, winPrismP: 0.15,
    first: { evc: 20, flux: 1, common: 4 },
    perf: { kills: 5, killFlux: 1, heads: 3, headPhoton: 2, dmg: 600, dmgAlloy: 2, surv: 600, survCarbon: 2, top3Flux: 1 },
    drop: { flux: 1, max: 3, prismP: 0.12 }, gold: { wst: 1, max: 4 } },
  attend: { evc: 40, d7: { flux: 3, prism: 1 } },
  claim: { daily: 15, weekly: 60, weeklyMat: 5, bonus: 40, bonusCarbon: 3 },
  pull: { per: 100, epsFluxP: 0.15 },
  // 공방 교환소: 공방 토큰 → 재료 · 골드 탄피 → 에보 코어(하루 10번)
  shop: { alloy: 2, carbon: 2, photon: 3, flux: 6, prism: 40, prismWeek: 2, goldCost: 200, goldEvc: 50, goldDay: 10, wstGold: 120, wstDay: 20 },
  // 공방 보급품: 공방소에서 하루 한 번 · 한 주 한 번 무료로 받음
  supply: { day: { evc: 15, common: 4, fluxP: 0.3 }, week: { evc: 60, common: 10, flux: 3, wst: 4, prismP: 0.35 } },
  // 재료 합성: 가장 많은 일반 재료 3 → 플럭스 코일 1 · 플럭스 코일 6 → 엡실론 프리즘 1 (한 주 2개)
  fuse: { common: 3, flux: 6, prismWeek: 2 },
};
const Evo = (() => {
  const DEFS = {}, KINDS = {}, listeners = [];
  const isCur = (k) => !!EVO_CUR[k], isMat = (k) => !!EVO_MAT[k];
  const info = (k) => EVO_CUR[k] || EVO_MAT[k] || { name: k, col: '#ccc' };
  // ---------- 정의 ----------
  function define(id, d) { d.id = id; d.max = d.max || (d.levels.length - 1); DEFS[id] = d; return d; }
  const def = (id) => DEFS[id] || null, has = (id) => !!DEFS[id];
  const defs = (kind) => Object.values(DEFS).filter((d) => !kind || d.kind === kind);
  // 종류별 모듈: { owns(id), equipped(id), stage(...) … } — LAB 이 무대·미리보기를 맡김
  function kind(k, mod) { if (mod) KINDS[k] = mod; return KINDS[k] || null; }
  const owns = (id) => { const d = DEFS[id]; if (!d) return false; const K = KINDS[d.kind]; return K && K.owns ? !!K.owns(id) : d.kind === 'veh' ? Eco.ownsVeh(id) : Eco.ownsGun(id); };
  // ---------- 저장 ----------
  function S() {
    if (!STATS.evo || typeof STATS.evo !== 'object') STATS.evo = { v: 1, lv: {}, w: {}, x: {} };
    const s = STATS.evo; if (!s.lv || typeof s.lv !== 'object') s.lv = {}; if (!s.w || typeof s.w !== 'object') s.w = {}; if (!s.x || typeof s.x !== 'object') s.x = {};
    const d = Eco.today(), wk = Eco.weekKey(), x = s.x;
    if (!(x.d >= d)) { x.d = d; x.ex = 0; x.md = 0; x.fm = 0; x.sd = 0; x.gx = 0; }
    if (!(x.wk >= wk)) { x.wk = wk; x.px = 0; x.sw = 0; x.pc = 0; }
    return s;
  }
  function changed(what, info) { S(); STATS.evo.rev = (STATS.evo.rev || 0) + 1; saveStats(); for (const f of listeners) try { f(what, info); } catch (e) { console.warn(e); } }
  // ---------- 레벨 ----------
  //  기록이 없는데 가지고 있으면 Level 1 (이미 가진 사람 보상) — 처음 읽을 때 기록해 둠(저장은 다음 변경 때 함께)
  function lv(id) {
    const d = DEFS[id]; if (!d) return 0;
    const s = S(), v = s.lv[id];
    if (v === undefined || v === null) { if (!owns(id)) return 0; s.lv[id] = Math.min(1, d.max); return s.lv[id]; }
    return clamp(v | 0, 0, d.max);
  }
  const maxLv = (id) => (DEFS[id] ? DEFS[id].max : 0);
  // 새로 얻음 (Eco.give 에서): 기록이 없을 때만 Level 0 으로 (출시 뒤 얻은 스킨은 처음부터)
  function acquired(id) { if (!DEFS[id]) return; const s = S(); if (s.lv[id] === undefined || s.lv[id] === null) s.lv[id] = 0; }
  // 다른 사람(파티원·같이 하기)에게 보내는 묶음: 장착한 업그레이드 스킨의 레벨 { id: lv } (0 은 뺌)
  function lookLv() {
    const out = {};
    const add = (id) => { if (id && DEFS[id]) { const l = lv(id); if (l > 0) out[id] = l; } };
    try { const v = Eco.vlook(); for (const t in v) add(v[t]); } catch (e) { /* 로딩 중 */ }
    try { const g = Eco.glook(); for (const k in g) add(g[k]); } catch (e) { /* 로딩 중 */ }
    return Object.keys(out).length ? out : null;
  }
  // ---------- 지갑 ----------
  const bal = (k) => Math.max(0, (S().w[k] | 0));
  function add(k, n, silent) { if (!n || !(isCur(k) || isMat(k))) return; const s = S(); s.w[k] = Math.max(0, (s.w[k] | 0) + Math.round(n)); if (!silent) changed('add'); }
  // 비용 [{ id, n }]: 모자란 것 목록 (빈 배열이면 낼 수 있음)
  const short = (cost) => (cost || []).filter((c) => bal(c.id) < c.n).map((c) => ({ id: c.id, need: c.n, have: bal(c.id) }));
  const canPay = (cost) => short(cost).length === 0;
  function pay(cost, silent) { if (!canPay(cost)) return false; const s = S(); for (const c of cost || []) s.w[c.id] = (s.w[c.id] | 0) - c.n; if (!silent) changed('pay'); return true; }
  const costOf = (id, L) => { const d = DEFS[id]; return d && d.levels[L] ? d.levels[L].cost || [] : []; };
  // ---------- 업그레이드 ----------
  function canUpgrade(id) {
    const d = DEFS[id]; if (!d) return { ok: false, err: '업그레이드할 수 없는 스킨입니다' };
    if (!owns(id)) return { ok: false, err: '가지고 있지 않은 스킨입니다', locked: true };
    const cur = lv(id); if (cur >= d.max) return { ok: false, err: '이미 최종 단계입니다', max: true, cur };
    // v28: 가격을 아직 정하지 않은 단계(cost 없음)는 올릴 수 없음 — 개발자 무료(free)만 (총기 UPGRADE 10_evo_gun.js)
    if (d.levels[cur + 1] && d.levels[cur + 1].cost == null) return { ok: false, err: '업그레이드 재화 준비 중', tbd: true, cur, next: cur + 1, cost: [], miss: [] };
    const next = cur + 1, cost = costOf(id, next), miss = short(cost);
    return { ok: !miss.length, err: miss.length ? '재료·재화가 부족합니다' : '', cur, next, cost, miss };
  }
  const freeOk = () => typeof Dev !== 'undefined' && Dev.evoFree && Dev.evoFree();   // 개발자 설정의 무료 업그레이드
  function upgrade(id, o = {}) {
    const free = !!o.free && freeOk(), c = canUpgrade(id);
    if (!c.ok && !(free && c.next)) return { err: c.err };
    if (!free && !pay(c.cost, true)) return { err: '재료·재화가 부족합니다' };
    S().lv[id] = c.next; changed('upgrade', { id, from: c.cur, lv: c.next });
    return { id, from: c.cur, lv: c.next, free };
  }
  // 개발자: 레벨 바로 정하기
  function devSet(id, L) { if (!DEFS[id]) return; S().lv[id] = clamp(L | 0, 0, DEFS[id].max); changed('dev'); }
  function devFill(n) { const s = S(); for (const k of [...Object.keys(EVO_CUR), ...Object.keys(EVO_MAT)]) s.w[k] = (s.w[k] | 0) + (isCur(k) ? n * 10 : n); changed('dev'); }
  // ---------- 획득 경로 (10_eco.js 가 부름) ----------
  const R = () => Math.random(), RI = (a, b) => a + Math.floor(R() * (b - a + 1)), COM = ['alloy', 'carbon', 'photon'], com = () => COM[RI(0, 2)];
  // 받은 것 모으기 (같은 재료는 합침)
  const giver = (s, got) => (k, n) => { if (n > 0) { s.w[k] = (s.w[k] | 0) + n; const g = got.find((x) => x.id === k); if (g) g.n += n; else got.push({ id: k, n }); } };
  // 배틀로얄 한 판 끝: 에보 코어(처치·순위) + 오늘 첫 판 + 재료(하루 15판까지 무작위 · 활약 · 보급 상자 · 골드 주머니) → 받은 것 [{ id, n }] (결과 화면 알림용)
  let lastMatch = null;
  function onMatch(m) {
    const E = EVO_EARN.match, s = S(), got = [];
    const put = giver(s, got);
    const kills = Math.min(E.killMax, m.kills || 0);
    if (m.quit) put('evc', kills * E.kill);
    else {
      put('evc', E.evc + kills * E.kill + (m.place <= 10 ? E.top10 : 0) + (m.win ? E.win : 0));
      if ((s.x.md | 0) < E.matDay) {
        s.x.md = (s.x.md | 0) + 1;
        if (R() < E.matP) put(com(), RI(E.matN[0], E.matN[1]));
        if (R() < E.fluxP) put('flux', RI(1, 2));
        if (R() < E.prismP) put('prism', 1);
        // 활약 보너스 · 보급 상자(연 만큼 플럭스 · 가끔 프리즘) · 골드 주머니(공방 토큰)
        const P = E.perf;
        if ((m.kills | 0) >= P.kills) put('flux', P.killFlux);
        if ((m.heads | 0) >= P.heads) put('photon', P.headPhoton);
        if ((m.dmg || 0) >= P.dmg) put('alloy', P.dmgAlloy);
        if ((m.surv || 0) >= P.surv) put('carbon', P.survCarbon);
        if (m.place > 0 && m.place <= 3) put('flux', P.top3Flux);
        const dr = Math.min(E.drop.max, m.drops | 0); if (dr > 0) { put('flux', dr * E.drop.flux); for (let i = 0; i < dr; i++) if (R() < E.drop.prismP) put('prism', 1); }
        put('wst', Math.min(E.gold.max, m.goldN | 0) * E.gold.wst);
      }
      if (!s.x.fm) { s.x.fm = 1; put('evc', E.first.evc); put('flux', E.first.flux); put(com(), E.first.common); }   // 오늘 첫 판 (끝까지 한 판)
      if (m.win) { put('flux', E.winFlux); if (R() < E.winPrismP) put('prism', 1); }
    }
    lastMatch = got; return got;
  }
  function onAttend(day) { const A = EVO_EARN.attend, s = S(); s.w.evc = (s.w.evc | 0) + A.evc; if (day === 7) for (const k in A.d7) s.w[k] = (s.w[k] | 0) + A.d7[k]; }
  function onClaim(kind) {
    const C = EVO_EARN.claim, s = S(), p = (k, n) => { s.w[k] = (s.w[k] | 0) + n; };
    if (kind === 'daily') p('evc', C.daily);
    else if (kind === 'weekly') { p('evc', C.weekly); p(['alloy', 'photon'][RI(0, 1)], C.weeklyMat); }
    else if (kind === 'bonus') { p('evc', C.bonus); p('carbon', C.bonusCarbon); }
  }
  function onPull(box, n, cost) {
    const P = EVO_EARN.pull, s = S(); s.w.wst = (s.w.wst | 0) + Math.floor((cost || 0) / P.per);
    if (box === 'eps') for (let i = 0; i < n; i++) if (R() < P.epsFluxP) s.w.flux = (s.w.flux | 0) + 1;
  }
  // ---------- 공방 교환소 ----------
  function shopInfo() { const s = S(), H = EVO_EARN.shop; return { goldLeft: H.goldDay - (s.x.ex | 0), prismLeft: H.prismWeek - (s.x.px | 0), H }; }
  function buyMat(k, n = 1) {
    const H = EVO_EARN.shop, price = H[k], s = S(); if (!isMat(k) || !price) return { err: '바꿀 수 없는 재료입니다' };
    if (k === 'prism' && (s.x.px | 0) + n > H.prismWeek) return { err: `${EVO_MAT.prism.name}는 한 주에 ${H.prismWeek}개까지 바꿀 수 있습니다` };
    if (bal('wst') < price * n) return { err: `${EVO_CUR.wst.name}이 부족합니다 (필요 ${price * n} · 보유 ${bal('wst')})` };
    s.w.wst -= price * n; s.w[k] = (s.w[k] | 0) + n; if (k === 'prism') s.x.px = (s.x.px | 0) + n; changed('buy');
    return { id: k, n };
  }
  // 골드 탄피 → 공방 토큰 (하루 20번)
  function buyWst() {
    const H = EVO_EARN.shop, s = S(), e = Eco.E(); if ((s.x.gx | 0) >= H.wstDay) return { err: `오늘은 ${H.wstDay}번 모두 바꿨습니다` };
    if (e.gold < H.wstGold) return { err: `${GOLD_NAME}이(가) 부족합니다 (필요 ${H.wstGold} · 보유 ${e.gold.toLocaleString()})` };
    e.gold -= H.wstGold; s.w.wst = (s.w.wst | 0) + 1; s.x.gx = (s.x.gx | 0) + 1; Eco.changed('evo'); changed('buy');
    return { id: 'wst', n: 1 };
  }
  // 공방 보급품 (하루 한 번 · 한 주 한 번 무료)
  function supplyInfo() { const s = S(); return { day: !s.x.sd, week: !s.x.sw, U: EVO_EARN.supply }; }
  function claimSupply(kind) {
    const U = EVO_EARN.supply, s = S(), got = [], put = giver(s, got);
    if (kind === 'week') { if (s.x.sw) return { err: '이번 주 보급품은 이미 받았습니다' }; s.x.sw = 1; const W = U.week; put('evc', W.evc); for (let i = 0; i < W.common; i++) put(com(), 1); put('flux', W.flux); put('wst', W.wst); if (R() < W.prismP) put('prism', 1); }
    else { if (s.x.sd) return { err: '오늘 보급품은 이미 받았습니다' }; s.x.sd = 1; const D = U.day; put('evc', D.evc); for (let i = 0; i < D.common; i++) put(com(), 1); if (R() < D.fluxP) put('flux', 1); }
    changed('supply'); return { got };
  }
  // 재료 합성: 'flux' = 가장 많은 일반 재료 3 → 플럭스 1 · 'prism' = 플럭스 6 → 프리즘 1 (한 주 2개)
  function fuseInfo() { const s = S(), F = EVO_EARN.fuse, k = COM.slice().sort((a, b) => bal(b) - bal(a))[0]; return { from: k, flux: bal(k) >= F.common, prism: bal('flux') >= F.flux && (s.x.pc | 0) < F.prismWeek, prismLeft: F.prismWeek - (s.x.pc | 0), F }; }
  function fuse(to) {
    const F = EVO_EARN.fuse, s = S(), I = fuseInfo();
    if (to === 'flux') { if (!I.flux) return { err: `일반 재료가 부족합니다 (한 종류 ${F.common}개 필요)` }; s.w[I.from] -= F.common; s.w.flux = (s.w.flux | 0) + 1; changed('fuse'); return { id: 'flux', n: 1, from: I.from }; }
    if (to === 'prism') { if ((s.x.pc | 0) >= F.prismWeek) return { err: `합성 프리즘은 한 주에 ${F.prismWeek}개까지입니다` }; if (bal('flux') < F.flux) return { err: `${EVO_MAT.flux.name}이(가) 부족합니다 (필요 ${F.flux} · 보유 ${bal('flux')})` }; s.w.flux -= F.flux; s.w.prism = (s.w.prism | 0) + 1; s.x.pc = (s.x.pc | 0) + 1; changed('fuse'); return { id: 'prism', n: 1 }; }
    return { err: '합성할 수 없습니다' };
  }
  function buyEvc() {
    const H = EVO_EARN.shop, s = S(), e = Eco.E(); if ((s.x.ex | 0) >= H.goldDay) return { err: `오늘은 ${H.goldDay}번 모두 바꿨습니다` };
    if (e.gold < H.goldCost) return { err: `${GOLD_NAME}이(가) 부족합니다 (필요 ${H.goldCost} · 보유 ${e.gold.toLocaleString()})` };
    e.gold -= H.goldCost; s.w.evc = (s.w.evc | 0) + H.goldEvc; s.x.ex = (s.x.ex | 0) + 1; Eco.changed('evo'); changed('buy');
    return { id: 'evc', n: H.goldEvc };
  }
  // ---------- 여러 기기 합치기 (Eco.mergeStats 가 부름) ----------
  function merge(B, L, Sv) {
    if (!L && !Sv) return undefined;
    const b = B || {}, l = L || {}, s = Sv || {}, out = { v: 1, lv: {}, w: {}, x: {} };
    for (const id of new Set([...Object.keys(l.lv || {}), ...Object.keys(s.lv || {})])) out.lv[id] = Math.max((l.lv || {})[id] | 0, (s.lv || {})[id] | 0);
    for (const k of new Set([...Object.keys(l.w || {}), ...Object.keys(s.w || {})])) {
      const lb = (b.w || {})[k] | 0, lv = (l.w || {})[k] | 0, sv = (s.w || {})[k] | 0;
      out.w[k] = Math.max(0, L && Sv ? (B ? sv + (lv - lb) : Math.max(lv, sv)) : (L ? lv : sv));
    }
    const lx = l.x || {}, sx = s.x || {};
    out.x = Object.assign({}, lx.d >= (sx.d || '') ? lx : sx);
    if (lx.d === sx.d) for (const k of ['ex', 'md', 'fm', 'sd', 'gx']) out.x[k] = Math.max(lx[k] | 0, sx[k] | 0);
    if (lx.wk === sx.wk) { out.x.wk = lx.wk; for (const k of ['px', 'sw', 'pc']) out.x[k] = Math.max(lx[k] | 0, sx[k] | 0); } else { const w = (lx.wk || '') > (sx.wk || '') ? lx : sx; out.x.wk = w.wk; for (const k of ['px', 'sw', 'pc']) out.x[k] = w[k] | 0; }
    out.rev = Math.max(l.rev | 0, s.rev | 0) + 1;
    return out;
  }
  // ---------- 표시 도우미 ----------
  const ico = (k, px = 18) => `<svg class="evo-ico" viewBox="0 0 24 24" width="${px}" height="${px}" aria-hidden="true">${EVO_ICO[k] || ''}</svg>`;
  const costTxt = (cost) => (cost || []).map((c) => `${info(c.id).name} ${c.n.toLocaleString()}`).join(' · ');
  return { define, def, has, defs, kind, owns, lv, maxLv, acquired, lookLv, bal, add, short, canPay, pay, costOf, canUpgrade, upgrade, freeOk, devSet, devFill,
    onMatch, onAttend, onClaim, onPull, shopInfo, buyMat, buyEvc, buyWst, supplyInfo, claimSupply, fuseInfo, fuse, merge, ico, info, costTxt, isCur, isMat, changed,
    get lastMatch() { return lastMatch; }, on: (f) => listeners.push(f), S };
})();
