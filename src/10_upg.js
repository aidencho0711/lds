// ============================================================
// 10_upg.js — UPGRADE 총기 스킨 진행 · 외형 선택 · 업그레이드 비용 연결부 (v28)
//  · 단계(레벨): EPSILON EVOLUTION 공통 코어 — STATS.evo.lv[기본 id] (Evo.lv · 10_evo_gun.js 가 등록). 차량 AURELION GT 와 같은 저장·합치기
//  · 총기 쪽 저장: STATS.upg = { [기본 id]: { sel 고른 외형 단계, s 고른 시각, lv · u(열린 단계 비트) · max(최대 단계 도달) = 저장할 때의 단계 사본(표시·기록용) } }
//    보유는 STATS.gskins(기본 id) — 희귀도(rar 9)와 단계는 따로. 서버 player_data.stats 에 함께 저장돼 다시 접속해도 그대로
//  · 검증: 고른 외형 ≤ 현재 단계 · 보유하지 않은 스킨은 단계 0 · 서버 쪽은 supabase/upgrade.sql (stats.evo.lv 의 총기 단계는 upg_level_up 함수로만 바뀜)
//  · 비용: { currencyId, amount, cost(전체 목록), nextLevel, canUpgrade, upgradeCallback } — v28.9 가격 10_evo_gun.js UPG_COST (Evo 재화·재료로 냄)
//    개발 환경(개발자 계정 · localhost)은 재료가 모자라도 무료 · 얻는 곳은 상점 › 공방 금고 (10_eco.js FORGE_P)
//  · 미리 보기(LOCKED 단계 외형 보기)는 UPGRADE LAB 화면 상태만 바꾸고 저장 값은 건드리지 않는다 (10_upglab.js)
// ============================================================
const Upg = (() => {
  const MAX = UPG_MAX, SK = UPGM.SK, ev = [];
  const isBase = (id) => !!SK[id];
  const box = () => (STATS.upg && typeof STATS.upg === 'object' && !Array.isArray(STATS.upg) ? STATS.upg : (STATS.upg = {}));
  const owned = (b) => isBase(b) && (STATS.gskins || []).includes(b);
  const int = (v) => (Number.isFinite(+v) ? Math.floor(+v) : 0);
  const evo = (b) => typeof Evo !== 'undefined' && Evo.has(b);
  const level = (b) => (owned(b) && evo(b) ? clamp(Evo.lv(b), 0, MAX) : 0);
  // 한 스킨 기록 정리 (서버·다른 기기에서 온 값도): 고른 외형만 의미가 있고 lv · u · max 는 지금 단계로 다시 씀
  function clean(b, r) {
    r = r && typeof r === 'object' ? r : {};
    const lv = level(b), sel = clamp(int(r.sel), 0, MAX);
    return { sel, s: int(r.s) || 0, lv, u: (1 << (lv + 1)) - 1, max: lv >= MAX ? 1 : 0 };
  }
  function cleanAll(o) { const out = {}; if (o && typeof o === 'object' && !Array.isArray(o)) for (const b in o) if (isBase(b)) out[b] = clean(b, o[b]); return out; }
  const rec = (b) => clean(b, box()[b]);
  const selected = (b) => (owned(b) ? Math.min(rec(b).sel, level(b)) : 0);
  const unlocked = (b, n) => owned(b) && n >= 0 && n <= level(b);
  const isMax = (b) => level(b) >= MAX;
  // 장착·전송용 id: 고른 외형 단계의 GSKINS id
  const vis = (id) => { const b = UPGM.baseOf(id); if (!b || id !== b) return id; return UPGM.vid(b, selected(b)); };
  function save(b, r, why) { box()[b] = clean(b, r); if (typeof Eco !== 'undefined') Eco.changed(why || 'gequip'); for (const f of ev) try { f(b, why); } catch (e) { console.warn(e); } }
  // 외형 고르기: 열린 단계만 · quiet 면 장착 갱신 알림은 Eco.equipGun 이 보냄
  function select(b, n, quiet) {
    if (!unlocked(b, n)) return false;
    const r = rec(b); if (r.sel === n) return true;
    r.sel = n; r.s = Date.now();
    if (quiet) { box()[b] = clean(b, r); if (typeof saveStats === 'function') saveStats(); return true; }
    save(b, r, 'gequip'); return true;
  }
  // ---------- 비용 (EPSILON EVOLUTION 재화·재료) ----------
  //  setCurrency 는 다른 결제 수단을 꽂을 자리로 남겨 둠: cur = { id, name, price(base, nextLv) → amount, have() → 숫자, spend(amount, meta) → Promise<boolean> }
  let CUR = null;
  const setCurrency = (c) => { CUR = c && typeof c.spend === 'function' && typeof c.price === 'function' ? c : null; };
  const devEnv = () => (typeof Dev !== 'undefined' && Dev.is()) || /^(localhost|127\.0\.0\.1|\[::1\])$|\.localhost$|\.test$/.test(location.hostname);
  function cost(b) {
    const lv = level(b), next = lv + 1, ownedB = owned(b), max = lv >= MAX, cu = evo(b) && ownedB && !max ? Evo.canUpgrade(b) : null;
    let amount = null, currencyId = null, currencyName = null, list = [], canUpgrade = false, free = false, why = '';
    if (!ownedB) why = '보유하지 않은 스킨';
    else if (max) why = '최대 단계';
    else if (CUR) { currencyId = CUR.id; currencyName = CUR.name || CUR.id; amount = CUR.price(b, next); const have = typeof CUR.have === 'function' ? CUR.have() : Infinity; canUpgrade = amount !== null && amount !== undefined && have >= amount; if (!canUpgrade) why = `${currencyName} 부족`; }
    else if (cu && !cu.tbd) { list = cu.cost || []; if (list[0]) { currencyId = list[0].id; currencyName = Evo.info(list[0].id).name; amount = list[0].n; } canUpgrade = !!cu.ok; if (!canUpgrade) why = cu.err; }
    if (!canUpgrade && ownedB && !max && devEnv() && (!cu || cu.tbd || !CUR)) { canUpgrade = true; free = true; amount = 0; list = []; why = '개발 환경 · 무료'; }
    else if (!canUpgrade && ownedB && !max && !why) why = '업그레이드 재화 준비 중';
    return { currencyId, currencyName, amount, cost: list, nextLevel: max ? null : next, canUpgrade, why, free, upgradeCallback: (step) => upgrade(b, step) };
  }
  let busy = false, late = null;   // late: 답을 못 받고 시간이 지난 서버 요청 { b, to } — 뒤늦게 서버에 닿았으면 다음 누름에 'sync:<to>' 로 돌아옴
  // v29.12 기다림에 끝을 둠: 휴대폰이 서버 요청을 보내지 못하거나 답을 못 받으면 예전엔 '처리 중…'에서 끝없이 멈췄음
  const TIMEOUT = {}, within = (p, ms) => Promise.race([p, new Promise((res) => setTimeout(() => res(TIMEOUT), ms))]);
  // 한 단계 올림 → { ok, lv, why } · step(k): 지금 하는 일 ('save' 기록 저장 · 'server' 서버 확인) — UPGRADE LAB 버튼에 표시
  async function upgrade(b, step) {
    if (busy) return { ok: false, why: '이전 업그레이드를 처리하는 중입니다' };
    const c = cost(b); if (!c.canUpgrade) return { ok: false, why: c.why };
    const now = (k) => { try { if (step) step(k); } catch (e) { /* 표시 실패는 무시 */ } };
    busy = true;
    try {
      const r = rec(b), from = level(b), next = from + 1;
      if (CUR && !c.free) { const paid = await CUR.spend(c.amount, { kind: 'upg', skin: b, from, to: next }); if (!paid) return { ok: false, why: '결제되지 않음' }; }
      // 로그인 중이면 서버 함수로 (supabase/upgrade.sql 이 깔린 서버는 stats.evo.lv 의 총기 단계를 이 함수로만 올림). 함수가 없으면 기기 기록만
      const sb = typeof Cloud !== 'undefined' && Cloud.uid && Cloud.client && Cloud.client();
      if (sb) {
        // v28.9 공방 금고에서 방금 얻은 스킨·재료가 서버에 먼저 있도록 한 번 저장 (서버가 보유를 확인함)
        now('save');
        try { if (Cloud.pushNow) await within(Cloud.pushNow(), 6000); } catch (e) { /* 저장 실패·지연이어도 서버가 판단 (v29.11 6초까지만 기다림) */ }
        { const c2 = cost(b); if (!c2.canUpgrade || level(b) !== from) return { ok: false, why: c2.canUpgrade ? '다른 기기 기록과 합쳤습니다 — 다시 눌러 주세요' : c2.why }; }   // 저장하며 다른 기기 기록과 합쳐졌으면 다시 확인
        // 함수가 없을 때(PGRST202 — SQL 미적용)만 기기 기록으로 · 그 밖의 오류·오프라인은 올리지 않음(서버와 단계가 어긋나지 않게)
        //  'sync:<n>' = 서버 단계가 기기와 다름 → 기기 단계를 서버 값으로 맞춤
        now('server');
        let r0; try { r0 = await within(sb.rpc('upg_level_up', { p_skin: b, p_to: next }), 15000); } catch (e) { return { ok: false, why: '서버에 연결하지 못했습니다 — 인터넷 연결을 확인하고 다시 눌러 주세요' }; }
        if (r0 === TIMEOUT) { late = { b, to: next }; return { ok: false, why: '서버 응답이 없습니다 — 인터넷 연결을 확인하고 다시 눌러 주세요 (계속되면 게임을 새로 고침)' }; }
        const { data, error } = r0 || {};
        // v29.12 앞서 답을 못 받은 같은 요청이 뒤늦게 서버에 닿아 서버만 한 단계 앞섬 → 그 단계의 값을 지금 내고 마침 (재료를 안 내고 단계만 맞춰지지 않게)
        const landed = !error && late && late.b === b && late.to === next && data === 'sync:' + next; late = null;
        if (!landed) {
          if (error && !/PGRST202|could not find|does not exist/i.test(String(error.code) + ' ' + String(error.message))) return { ok: false, why: '서버가 거절했습니다' + (error.message ? ` (${String(error.message).slice(0, 60)})` : '') };
          if (!error && typeof data === 'string' && data.startsWith('sync:')) { const n = clamp(int(data.slice(5)), 0, MAX); Evo.S().lv[b] = n; Evo.changed('sync'); return { ok: false, why: `서버 단계(LEVEL ${n})로 맞췄습니다 — 다시 눌러 주세요` }; }
          // v30.31 서버는 이미 최대 단계(기기만 낮음 — 예전 개발자 도구 '레벨 0'은 기기 기록만 낮췄음) → 기기를 서버 값으로 맞춤
          if (!error && data === '최대 단계') { Evo.S().lv[b] = MAX; Evo.changed('sync'); return { ok: false, why: `서버에는 이미 LEVEL ${MAX} 입니다 — 기기 단계를 서버에 맞췄습니다` }; }
          if (!error && data === '보유하지 않은 스킨') return { ok: false, why: '서버에 아직 저장되지 않았습니다 — 잠시 뒤 다시 눌러 주세요' };
          // v42.7 서버 목록(upg_guns)에 아직 없는 새 스킨: SQL 이 적용되기 전에는 예전 함수가 없을 때처럼 기기 기록으로 올림
          if (!error && data && data !== 'ok' && data !== '업그레이드 총기 스킨이 아님') return { ok: false, why: String(data) };
        }
      }
      // 단계: 공통 코어에 (가격이 있으면 Evo 재화·재료를 내고, 개발 환경 무료는 바로 지정)
      if (c.free || CUR) Evo.devSet(b, next); else { const u = Evo.upgrade(b); if (u.err) return { ok: false, why: u.err }; }
      r.sel = next; r.s = Date.now();
      save(b, r, 'gequip');
      return { ok: true, lv: next };
    } finally { busy = false; }
  }
  // ---------- 여러 기기 합치기 (10_eco.js mergeStats 가 부름) — 외형 선택은 나중에 고른 쪽 (단계는 Evo.merge 가 큰 쪽) ----------
  function merge(B, L, S) {
    const l = cleanAll(L), s = cleanAll(S), out = {};
    for (const b of new Set([...Object.keys(l), ...Object.keys(s)])) { const a = l[b] || clean(b, null), c = s[b] || clean(b, null); out[b] = (a.s || 0) > (c.s || 0) ? a : c; }
    return out;
  }
  // 불러올 때 한 번: 형식이 깨진 기록 정리
  function init() { if (STATS.upg) STATS.upg = cleanAll(STATS.upg); }
  // 개발 환경 전용(개발자 계정 · localhost): 스킨 지급 + 단계·외형 바로 지정 (시험용 — 운영 일반 계정에서는 아무것도 하지 않음)
  function devSet(b, lv, sel) {
    if (!devEnv() || !isBase(b)) return false;
    if (!(STATS.gskins || (STATS.gskins = [])).includes(b)) STATS.gskins.push(b);
    Evo.devSet(b, clamp(int(lv), 0, MAX));
    const r = clean(b, { sel: sel === undefined ? lv : sel, s: Date.now() }); save(b, r, 'gequip'); return true;
  }
  // v30.31 개발자 도구 '레벨 n'(10_dev.js): 서버 단계도 함께 바꿈 → { ok, lv, why }. 서버 upg_dev_set(supabase/upgrade.sql)은 관리자 계정만 받음
  //  예전엔 기기 단계만 0 이 되고 서버(upg_guard)는 단계를 지켜, 다음 업그레이드를 서버가 '최대 단계'로 거절 → '처리 중…' 뒤 아무 변화 없었음
  //  서버를 먼저 바꾸고 기기를 바꿈 (그 사이 저장·합치기가 큰 쪽(Evo.merge)으로 되돌리지 않게) · 로그인하지 않았으면 기기만
  async function devReset(b, lv) {
    if (!isBase(b) || typeof Evo === 'undefined' || !evo(b)) return { ok: false, why: '업그레이드 총기 스킨이 아님' };
    if (busy) return { ok: false, why: '업그레이드를 처리하는 중입니다' };
    lv = clamp(int(lv), 0, MAX);
    const sb = typeof Cloud !== 'undefined' && Cloud.uid && Cloud.client && Cloud.client();
    if (sb) {
      busy = true;
      try {
        let r0; try { r0 = await within(sb.rpc('upg_dev_set', { p_skin: b, p_lv: lv }), 15000); } catch (e) { return { ok: false, why: '서버에 연결하지 못했습니다' }; }
        if (r0 === TIMEOUT) return { ok: false, why: '서버 응답이 없습니다 — 다시 눌러 주세요' };
        const { data, error } = r0 || {};
        if (error) return { ok: false, why: /PGRST202|could not find|does not exist/i.test(String(error.code) + ' ' + String(error.message)) ? '서버에 upg_dev_set 함수가 없습니다 (supabase/upgrade.sql 다시 실행) — 서버 단계는 그대로' : '서버가 거절했습니다' + (error.message ? ` (${String(error.message).slice(0, 60)})` : '') };
        if (data !== 'ok' && data !== '업그레이드 총기 스킨이 아님') return { ok: false, why: String(data) };
      } finally { busy = false; }
    }
    late = null; Evo.devSet(b, lv); save(b, rec(b), 'gequip');
    return { ok: true, lv, srv: !!sb };
  }
  init();
  return { MAX, isBase, owned, level, selected, unlocked, isMax, vis, select, cost, upgrade, merge, clean, cleanAll, setCurrency, devEnv, devSet, devReset, on: (f) => ev.push(f), get currency() { return CUR; } };
})();
