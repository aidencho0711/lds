// ============================================================
// 10_hud.js — HUD, 미니맵/전체지도, 인벤토리, 메뉴/설정/결과, 로비 UI
//  모든 표시값은 실제 게임 상태(G, 캐릭터, Zone)에서 매 프레임 읽어 온다.
// ============================================================
const $ = (id) => document.getElementById(id);
const HUD = (() => {
  let loot = [], focusIdx = 0, lastHp = 100, lastLootKey = '', toastQ = [];
  const modals = ['devPanel', 'devCon', 'bdPanel', 'ntPanel', 'ntPop', 'ntZoom','mapPanel', 'invPanel', 'pausePanel', 'settingsPanel', 'helpPanel', 'resultPanel', 'layoutEditor', 'rankPanel', 'matchCfgPanel', 'mapPickPanel', 'acctPanel', 'friendPanel', 'oddsPanel', 'gachaRes', 'rnPanel', 'rjPanel', 'banPanel', 'tutAsk', 'tutDone', 'tutHub', 'tutTour'];
  // 아이콘 칸 — 경기 중 처음 보는 부착물 조합은 기본 아이콘을 먼저 보여 주고 다 그려지면 바꾼다 (v22, 05_models.js idle)
  const ico = (id, att, cls = 'ico') => { const w = h('span', cls), im = h('img'); im.alt = ''; im.draggable = false; const src = Models.icon(id, att, (u) => { if (!u) return; im.src = u; if (!im.parentNode) w.appendChild(im); }); if (src) { im.src = src; w.appendChild(im); } return w; };
  const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  // v22 경기 화면: 바뀐 것만 DOM 에 쓴다 — 매 프레임 같은 글자·폭을 다시 쓰면 휴대폰·태블릿에서 스타일·배치 계산이 매번 일어난다
  const setT = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
  const setSt = (el, k, v) => { if (!el) return; const c = el._st || (el._st = {}); if (c[k] !== v) { c[k] = v; el.style[k] = v; } };
  // 요소 폭(clientWidth)은 읽을 때마다 배치 계산을 강제하므로 저장해 두고, 창 크기가 바뀌면(또는 2초마다) 다시 읽는다
  const BW = {}; let bwT = 0;
  const boxW = (id) => { const t = performance.now(); if (t - bwT > 2000) { bwT = t; for (const k in BW) delete BW[k]; } if (!BW[id]) { const e = $(id); BW[id] = e ? e.clientWidth : 0; } return BW[id]; };   // 0(숨김)은 저장하지 않음
  window.addEventListener('resize', () => { for (const k in BW) delete BW[k]; });

  function modalOpen() { return modals.some(id => !$(id).hidden); }
  function toast(msg, kind = '') {
    if (!msg) return;
    const box = $('toasts');
    if (toastQ.length && toastQ[toastQ.length - 1].msg === msg) return;
    const e = h('div', 'toast ' + kind, msg); box.appendChild(e);
    const item = { msg, e }; toastQ.push(item);
    const max = IS_TOUCH ? 2 : 3; // 모바일은 화면을 덜 가리게 2줄·짧게
    while (box.children.length > max) { box.removeChild(box.firstChild); toastQ.shift(); }
    setTimeout(() => { if (e.parentNode) e.parentNode.removeChild(e); toastQ = toastQ.filter(t => t !== item); }, IS_TOUCH ? 1900 : 2400);
  }
  function damage(fromPos, amount) {
    if (!fromPos || !G.player) return;
    const p = G.player, ang = Math.atan2(fromPos.x - p.pos.x, fromPos.z - p.pos.z);
    const rel = angleDiff(p.yaw, ang); // 왼쪽(+)/오른쪽(-)
    const e = h('div', 'dmg'); e.style.transform = `rotate(${-rel}rad)`; e.style.opacity = clamp(amount / 25, 0.4, 1);
    $('dmgRing').appendChild(e); setTimeout(() => e.remove(), 1400);
  }
  // v22 섬광탄: 화면이 하얗게 → 마지막 1.5초 동안 돌아옴 (+ 귀 울림)
  let flashT = 0;
  function flash(dur, k) { flashT = Math.max(flashT, dur); setSt($('flashFx'), 'opacity', clamp(flashT / 1.5, 0, 1).toFixed(2)); Audio.earRing(dur, k); }
  let hmT = 0;
  function hitmarker(head, kill) { const e = $('hitmark'); e.className = kill ? 'kill' : head ? 'head' : ''; e.style.opacity = 1; hmT = kill ? 0.45 : 0.18; }
  // kind: '' 처치 / 'knock' 기절 / 'wipe' 팀 전멸로 탈락. mate: 피해자가 내 팀원
  // 울트라레어 총기 스킨으로 처치했을 때 조준점 아래 휘장 (fx: 스킨 효과 색·종류, name: 'M416 · 마그마 코어')
  // 엡실론 문양 (총마다 외형 키트의 모양): 별 창날 · 에너지 코어 · 불꽃 왕관 · 낫 · 날개 · 터빈 · 왕관 · Ω — 처치 휘장과 킬 로그에 씀
  const EPS_ICO = {
    celestial: '<path d="M12 1l2.2 8.8L23 12l-8.8 2.2L12 23l-2.2-8.8L1 12l8.8-2.2z"/>',
    divine: '<path d="M12 2l8.7 5v10L12 22l-8.7-5V7z" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="3.6"/>',
    infernal: '<path d="M3 20h18l1.5-12-5.5 5L12 3 7 13 1.5 8z"/>',
    voidr: '<path d="M22 3C11 2 3 8 2 20c4-7 10-10 20-10z"/>',
    seraph: '<path d="M2 20c2-9 8-15 20-17-2 3-4 4-6 5 2 0 3 0 5-.5-2 3-5 4.5-8 5 2 .5 3 .5 5 .2-3 3-7 4.5-11 4.5z"/>',
    apocalypse: '<circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 1v5M12 18v5M1 12h5M18 12h5M4.2 4.2l3.5 3.5M16.3 16.3l3.5 3.5M19.8 4.2l-3.5 3.5M7.7 16.3l-3.5 3.5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
    dynasty: '<path d="M3 19h18v2H3zM3 17L1.5 7l5.5 4.5L12 4l5 7.5L22.5 7 21 17z"/>',
    omega: '<path d="M5 20h5v-2.4C7.6 16.3 6 14 6 11.3 6 7.8 8.7 5 12 5s6 2.8 6 6.3c0 2.7-1.6 5-4 6.3V20h5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/>',
    // EXCLUSIVE(크리스마스): 다섯 갈래 별 · 눈꽃 · 리본 맨 선물 상자
    xstar: '<path d="M12 1.5l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.6l-6.4 3.5 1.4-7.1-5.3-5 7.2-.9z"/>',
    xsnow: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M12 2l-2.4 2.6M12 2l2.4 2.6M12 22l-2.4-2.6M12 22l2.4-2.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    xgift: '<path d="M3 10h18v3H3zM4.5 13h15v8h-15z"/><path d="M12 10v11" stroke="#000" stroke-opacity=".35" stroke-width="2"/><path d="M12 10C9 5 5 6 6.5 8.5 7.6 10 12 10 12 10zm0 0c3-5 7-4 5.5-1.5C16.4 10 12 10 12 10z"/>',
    // v21 판처파우스트: 블랙홀(검은 구 + 기울어진 원반) · 산타 모자
    horizon: '<ellipse cx="12" cy="12" rx="10.6" ry="3.8" fill="none" stroke="currentColor" stroke-width="2.2" transform="rotate(-18 12 12)"/><circle cx="12" cy="12" r="4.6"/>',
    xsanta: '<path d="M3.5 17.5c1-6.5 4.6-12 10.4-12.8 2.8-.4 4.7 1.2 5.6 3.4l-2.8 1c-.8-1.4-2-2-3.3-1.8C9.8 8 7.6 12 7 17.5z"/><rect x="2" y="16.6" width="12.4" height="4.4" rx="2.2"/><circle cx="19.8" cy="9.4" r="2.4"/>',
  };
  // v42.7 UPGRADE 저격 스킨: 소용돌이 속 물칼(ABYSS TIDE) · 가시 고리 속 장미(ROSE NOIR) — 킬 로그 줄과 처치 휘장
  const UPS_ICO = {
    upgtide: '<path d="M12 1.2c1.5 4.6 1.9 13.6 0 21.6-1.9-8-1.5-17 0-21.6z"/><path d="M10.2 5.2C5.6 5.5 2.6 8.6 2.7 12.4c.1 3.4 2.6 5.8 5.6 5.7-2-.9-3.2-2.7-3.1-4.9.1-2.8 2-5 5-5.5zM13.8 18.8c4.6-.3 7.6-3.4 7.5-7.2-.1-3.4-2.6-5.8-5.6-5.7 2 .9 3.2 2.7 3.1 4.9-.1 2.8-2 5-5 5.5z"/>',
    upgrose: '<path d="M12 5.4c2.2-1.9 5.4-1 6 1.7 2.3 1.4 2.2 4.8-.2 6.1-.5 2.7-3.6 3.9-5.8 2.3-2.2 1.6-5.3.4-5.8-2.3-2.4-1.3-2.5-4.7-.2-6.1.6-2.7 3.8-3.6 6-1.7z" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 7.6c1.8 0 3 1.3 3 2.9s-1.4 2.9-3 2.9-2.8-1.1-2.8-2.5 1-2.2 2.2-2.2 1.9.8 1.9 1.7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M12 16v7M12 19.4c-2.6-.2-4.4.6-5.6 2.4 2.6.6 4.6-.2 5.6-2.4zM12 18.2c2.6-.2 4.4.6 5.6 2.4-2.6.6-4.6-.2-5.6-2.4zM3.4 3.2l2.6 1.4M20.6 3.2L18 4.6M1.6 11.4l2.6-.4M22.4 11.4l-2.6-.4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>',
  };
  const upsIco = (kind) => `<svg class="eps-ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${UPS_ICO[kind]}</svg>`;
  const epsIco = (kind) => `<svg class="eps-ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${EPS_ICO[kind] || EPS_ICO.celestial}</svg>`;
  // v23 울트라레어 근접 무기 스킨 문양 (05_models_mskinfx.js 주제): 나비 · 갈고리 날과 손가락 고리 · 회로 칼날 · 얼음 결정 · 프라이팬과 반짝임 — 처치 휘장과 킬 로그에 씀
  const MSK_ICO = {
    'm-balisong': '<path d="M11.4 11.2C9.6 6.2 5.8 3 3 3.6 1 4 1.3 7.6 3.4 9.6c.9.8 2 1.3 3.2 1.5-2 .4-3.6 1.8-3.4 3.6.3 2.2 3 3 5.2 1.6 1.6-1 2.6-2.8 3-5.1zM12.6 11.2C14.4 6.2 18.2 3 21 3.6c2 .4 1.7 4-.4 6-.9.8-2 1.3-3.2 1.5 2 .4 3.6 1.8 3.4 3.6-.3 2.2-3 3-5.2 1.6-1.6-1-2.6-2.8-3-5.1z"/><rect x="11.25" y="7" width="1.5" height="12" rx=".75"/><path d="M12 7.4 10.3 4.4M12 7.4l1.7-3" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round"/>',
    'm-karambit': '<path d="M7.6 15.6C5.8 10.8 8.2 5.2 13.6 3.8 18.1 2.7 21.9 5.3 22.6 9.4 20.9 7.4 18.4 6.7 16.1 7.3 12.7 8.2 10.7 11.6 11 15.4z"/><circle cx="6.3" cy="18.6" r="3.1" fill="none" stroke="currentColor" stroke-width="2.1"/><path d="M8.3 16.4l1.8-1.6" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
    'm-neon': '<path d="M5.4 19.4 16 5.6 21.2 2.8l-2.6 5.2L7.6 21.2z"/><path d="M2.2 22.4l2.3-2.6 1.6 1.4-2.4 2.4z"/><path d="M9.2 13.4H5.8v-3M14.2 15.6v3.6h3.4" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="5.8" cy="9.2" r="1.4"/><circle cx="18.8" cy="19.2" r="1.4"/>',
    'm-frost': '<path d="M12 1.4l2.7 6.3-1 12.6-1.7 2.3-1.7-2.3-1-12.6z"/><path d="M5 6.4l3.8 3.3.5 8.1-3.8-6.6z" opacity=".72"/><path d="M19 6.4l-3.8 3.3-.5 8.1 3.8-6.6z" opacity=".72"/><path d="M20.6 15.4l.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6 1.5-.6z"/>',
    'm-golden': '<path fill-rule="evenodd" d="M9.5 5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zm0 2.6a4.9 4.9 0 1 1 0 9.8 4.9 4.9 0 0 1 0-9.8z"/><circle cx="9.5" cy="12.5" r="3.4" opacity=".55"/><path d="M15.4 8.4l5.7-4.5 1.6 2-5.7 4.5z"/><path d="M19.6 13.6l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z"/>',
    // v26 뇌격 쇠지레: 갈고리 쇠지레 + 내리꽂는 번개 · 화덕 팬: 팬 + 바닥에서 오르는 불꽃 세 갈래
    'm-storm': '<path d="M4.2 21.6l9.6-13.4c.4-.6.2-1.4-.4-1.8l-1.8-1c-1-.6-1.2-1.9-.4-2.7.8-.8 2-.8 2.8 0l2.6 2.4c1 1 1 2.6.2 3.7L7 22.6z"/><path d="M18.6 9.4l-3.2 5.2h2.8l-2.6 6.2 6-7.4h-2.8l2.2-4z"/>',
    'm-hearth': '<path fill-rule="evenodd" d="M10 9.2a6.4 6.4 0 1 0 0 12.8 6.4 6.4 0 0 0 0-12.8zm0 2.4a4 4 0 1 1 0 8 4 4 0 0 1 0-8z"/><path d="M15.4 13.2l6.4-3 .9 1.8-6.4 3z"/><path d="M10 2c1.6 1.8 1.4 3.2.4 4.6-.6-1-1.4-1.4-2.2-1.4.8-1 1.4-1.8 1.8-3.2zM6.4 4.4c.9 1 .8 1.9.2 2.7-.4-.5-.9-.8-1.4-.8.5-.5.9-1 1.2-1.9zM13.6 4.6c.8 1 .7 1.9.1 2.6-.4-.4-.8-.7-1.3-.7.5-.5.9-1.1 1.2-1.9z"/>',
  };
  const mskIco = (kind) => `<svg class="mku-ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${MSK_ICO[kind] || MSK_ICO['m-balisong']}</svg>`;
  const hex6 = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
  // eps: 엡실론 스킨이면 그 스킨 정보(GSKINS 항목) → 더 큰 휘장(도는 빛 테 · 총마다 다른 문양 · EPSILON 번호)
  // mel: v23 울트라레어 근접 무기 스킨(fx = 05_models_mskinfx.js 주제) → 모양마다 다른 테 · 문양 (#skinKill.mel)
  function skinKill(fx, name, eps, mel) {
    const e = $('skinKill'); if (!e || !fx) return;
    e.style.setProperty('--sk1', hex6(fx.c)); e.style.setProperty('--sk2', hex6(fx.c2));
    const ups = !eps && !mel && UPS_ICO[fx.kind];
    e.className = 'k-' + fx.kind + (eps ? ' eps' : '') + (mel ? ' mel' : '') + (ups ? ' eps ups' + (fx.lv >= 6 ? ' hi' : '') : ''); e.innerHTML = '';
    if (eps || ups) { e.appendChild(h('i', 'sk-ring')); const ic = h('i', 'sk-ico'); ic.innerHTML = ups ? upsIco(fx.kind) : epsIco(fx.kind); e.appendChild(ic); }
    else if (mel) { e.appendChild(h('i', 'sk-ring')); const ic = h('i', 'sk-ico'); ic.innerHTML = mskIco(fx.kind); e.appendChild(ic); }
    e.appendChild(h('b', '', '처치')); e.appendChild(h('small', '', name || ''));
    if (ups) e.appendChild(h('u', '', `UPGRADE · LEVEL ${fx.lv}`));
    if (eps) e.appendChild(h('u', '', eps.xm ? `EXCLUSIVE · ✦${eps.no}` : `EPSILON · Ε-${eps.no}`));
    if (eps && eps.xm) e.classList.add('xm');
    void e.offsetWidth; e.classList.add('on');
  }
  // sk: 처치한 총에 장착한 스킨 id (엡실론이면 킬 로그 줄이 그 스킨의 색·문양·이름으로 꾸며지고 더 오래 남는다)
  // ms: v23 처치·기절에 쓴 근접 무기의 스킨 id (MeleeFx.ofKill) — 무기 이름 대신 스킨 이름(레어도 색) · 울트라레어 다섯 종은 모양마다 꾸민 줄이 더 오래 남는다
  // v36.32 기기 표시: 사람은 그 사람이 보낸 외형 묶음의 dv(모바일 m · PC p — 00_core.js myLook), 나는 이 기기,
  //  예전 화면의 사람(dv 없음)은 표시 없음, 봇은 이름·번호로 정한 값(같은 경기의 모든 기기에서 같게 · 난수를 쓰지 않음)
  function devOf(c) {
    if (!c) return null; if (c.isPlayer) return IS_TOUCH ? 'm' : 'p';
    if (c.dev === 'm' || c.dev === 'p') return c.dev; if (c.human || c.uid) return null;
    let x = 2166136261; const s = (c.name || '') + '|' + c.id; for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619);
    return (x >>> 0) % 100 < 62 ? 'm' : 'p';
  }
  const DV_SVG = {
    m: '<svg viewBox="0 0 10 14" aria-hidden="true"><rect x="1.3" y="0.8" width="7.4" height="12.4" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="3.7" y="2.5" width="2.6" height="0.9" rx="0.45" fill="currentColor"/><circle cx="5" cy="10.9" r="0.9" fill="currentColor"/></svg>',
    p: '<svg viewBox="0 0 16 14" aria-hidden="true"><rect x="0.9" y="0.9" width="14.2" height="9.2" rx="1.3" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 10.3v2.6M5.4 13.1h5.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  };
  function dvEl(c) { const d = devOf(c); if (!d) return null; const i = h('i', 'dvi ' + d); i.innerHTML = DV_SVG[d]; i.title = d === 'm' ? '모바일' : 'PC'; return i; }
  const kfN = (name, c, cls) => { const s = h('span', cls || 'kfp', name); const d = dvEl(c); if (d) s.prepend(d); return s; };   // 킬 로그 이름 + 기기 표시
  // kc · vc: v36.32 처치한 · 당한 캐릭터 (기기 표시 — 없으면 이름만)
  function killfeed(killer, victim, weapon, byPlayer, playerDied, kind, mate, sk, ms, kc, vc) {
    const sd = sk && typeof GSKINS !== 'undefined' ? GSKINS[sk] : null, ups = killer && sd && sd.upg && sd.fx && UPS_ICO[sd.fx.kind] ? sd : null, eps = killer && sd && (sd.eps || sd.xm) && sd.fx ? sd : ups;   // 엡실론·EXCLUSIVE: 그 스킨의 색·문양·이름으로 꾸민 킬 로그
    // 근접 무기 스킨 정보 · 울트라레어 주제 (엡실론 총 줄이 먼저)
    const mi = !eps && killer && ms && typeof MeleeFx !== 'undefined' ? MeleeFx.info(ms) : null, mu = mi && mi.th;
    const box = $('killfeed'), e = h('div', 'kf' + (byPlayer ? ' mine' : '') + (playerDied || mate ? ' dead' : '') + (kind === 'knock' ? ' knock' : '') + (eps ? ' eps k-' + eps.fx.kind + (eps.xm ? ' xm' : ups ? ' ups' + (ups.upg.lv >= 6 ? ' hi' : ups.upg.lv < 2 ? ' lo' : '') : '') : '') + (mu ? ' mku k-' + mu.kind : ''));
    if (eps) {
      e.style.setProperty('--sk1', hex6(eps.fx.c)); e.style.setProperty('--sk2', hex6(eps.fx.c2));
      const w = h('em', 'kf-eps'); w.innerHTML = ups ? upsIco(eps.fx.kind) : epsIco(eps.fx.kind); w.appendChild(h('b', '', `${weapon || ''} · ${eps.name}` + (ups && ups.upg.lv ? ` LV${ups.upg.lv}` : '') + (kind === 'knock' ? ' · 기절' : '')));
      e.append(h('i', 'kf-tag', ups ? '⏶' : eps.xm ? '✦' : 'Ε'), kfN(killer, kc, 'kf-n'), w, kfN(victim, vc, 'kf-n'));
    } else if (mu) {
      e.style.setProperty('--sk1', hex6(mu.c)); e.style.setProperty('--sk2', hex6(mu.c2));
      const w = h('em', 'kf-mu'); w.innerHTML = mskIco(mu.kind); w.appendChild(h('b', '', mi.name + (kind === 'knock' ? ' · 기절' : '')));
      e.append(kfN(killer, kc, 'kf-n'), w, kfN(victim, vc, 'kf-n'));
    } else if (mi) {
      const w = h('em', 'kf-msk'); w.style.setProperty('--rc', mi.color); w.appendChild(h('b', '', mi.name)); if (kind === 'knock') w.append(' · 기절');
      e.append(kfN(killer, kc)); e.appendChild(w); e.append(kfN(victim, vc));
    } else if (killer) { e.append(kfN(killer, kc)); e.appendChild(h('em', '', (weapon || '▸') + (kind === 'knock' ? ' · 기절' : kind === 'wipe' ? '' : ''))); e.append(kfN(victim, vc)); }
    else { e.append(kfN(victim, vc)); e.appendChild(h('em', '', kind === 'knock' ? (weapon ? weapon + '(으)로 기절' : '기절') : weapon ? weapon + '(으)로 탈락' : '탈락')); }
    box.prepend(e); while (box.children.length > 5) box.lastChild.remove();
    setTimeout(() => e.remove(), eps || mu ? 9500 : 7000);
    if (byPlayer) toast(kind === 'knock' ? `${victim} 기절` : `${victim} 처치`, 'ok');
  }
  // 줍기 목록 (v22): 상자 안 물건은 상자 이름 아래로 묶고, 주워야 할 것(자동 줍기 대상 · 지금보다 좋은 장비)은 노란색
  function setLoot(list) {
    loot = list; const key = list.map(i => i.id + i.count + (i._want ? '*' : '') + (i.bx || '')).join(',');
    if (focusIdx >= list.length) focusIdx = 0;
    if (key === lastLootKey) return; lastLootKey = key;
    const box = $('lootList'); box.innerHTML = '';
    let bx = null; const MAXL = IS_TOUCH ? 6 : 10;
    list.forEach((it, i) => {
      if (i >= MAXL) return;
      if (it.bx && it.bx !== bx && it.box) { const hd = h('div', 'loot-hd' + (it.box.dead ? '' : ' air')); hd.textContent = Crates.label(it.box); box.appendChild(hd); }
      bx = it.bx || null;
      const b = h('button', 'loot' + (i === focusIdx ? ' focus' : '') + (it._want ? ' want' : '') + (it.bx ? ' inbox' : ''));
      b.appendChild(ico(it.id, it.inst && it.inst.att, wideItem(it.id) ? 'ico wide sm' : 'ico sm'));
      b.appendChild(h('span', 'lt', itemLabel(it)));
      if (ITEMS[it.id].only) { b.title = attOnlyText(it.id); b.appendChild(h('small', 'lonly', attOnlyText(it.id, true))); }   // v37.93 8배율: 장착 가능한 총(짧게)
      const mk = h('span', 'micro'); if (i === 0) { if (IS_TOUCH) mk.innerHTML = Touch.icon('pickup'); else mk.textContent = 'F'; } b.appendChild(mk);
      b.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); if (it.alive && G.player) doPickup(G.player, it); });
      box.appendChild(b);
    });
    // 더 있으면 한 줄로 (누르면 가방 창 — 주변 아이템 전부)
    if (list.length > MAXL) { const more = h('button', 'loot more', `+${list.length - MAXL}개 더 · ${IS_TOUCH ? '눌러서' : 'Tab'} 가방에서 보기`); more.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); openInv(); }); box.appendChild(more); }
    if (!$('invPanel').hidden) renderInventory();
  }
  function focusItem() { return loot[focusIdx] && loot[focusIdx].alive ? loot[focusIdx] : null; }

  // ---------- 모바일 회복·투척 빠른 선택 (버튼 위에 펼침) ----------
  const QUICK = { heal: ['bandage', 'firstaid', 'medkit', 'drink', 'pills'], throw: THROWS };
  const SHORT = { bandage: '붕대', firstaid: '구급상자', medkit: '의료 키트', drink: '드링크', pills: '진통제' };
  for (const id of THROWS) SHORT[id] = ITEMS[id].short;
  const THROW_INFO = { frag: '7초 신관', smoke: '3초 신관', impact: '닿으면 폭발', molotov: '불바다 9초', zonegren: '자기장 10초', flash: '눈멀게' };
  let quickT = 0;
  function closeQuick() { const q = $('qpop'); if (q && !q.hidden) { q.hidden = true; q.dataset.kind = ''; } quickT = 0; }
  function quick(kind, el) {
    const p = G.player; if (!p || !p.alive || p.knocked || G.state !== 'play') return;
    if (kind === 'heal' && p.heal) { p.heal = null; toast('회복 취소'); closeQuick(); return; }
    if (kind === 'throw' && p.throwMode) { exitThrow(p); closeQuick(); return; }
    const pop = $('qpop');
    if (!pop.hidden && pop.dataset.kind === kind) { closeQuick(); return; }
    if (kind === 'throw' && (p.veh || p.mode !== 'ground')) { toast('차량에서는 투척할 수 없습니다'); return; }
    const have = QUICK[kind].filter((id) => p.inv.count(id) > 0);
    if (!have.length) { toast(kind === 'heal' ? '회복 아이템이 없습니다' : '투척 무기가 없습니다'); return; }
    pop.innerHTML = ''; pop.dataset.kind = kind;
    for (const id of have) {
      const d = ITEMS[id], capped = d.type === 'heal' && p.hp >= d.cap;
      const b = h('button', 'qi' + (capped ? ' off' : '') + (kind === 'throw' && p.inv.throwSel === id ? ' sel' : ''));
      b.appendChild(ico(id, null, 'ico'));
      b.appendChild(h('span', 'qn', SHORT[id])); b.appendChild(h('b', 'qc', String(p.inv.count(id))));
      if (capped) b.appendChild(h('small', 'qx', d.cap === 100 ? '가득' : d.cap + '까지'));
      else if (d.type === 'heal') b.appendChild(h('small', 'qx', `+${d.heal} · ${d.time}초`));
      else if (d.type === 'boost') b.appendChild(h('small', 'qx', `부스트 · ${d.time}초`));
      else b.appendChild(h('small', 'qx', THROW_INFO[id] || `${FUSE[id]}초 신관`));
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation(); closeQuick();
        if (kind === 'heal') useConsumable(p, id);   // v33.3 차 안 규칙은 useConsumable (붕대·드링크·진통제는 달리는 중에도)
        else enterThrow(p, id);
      });
      pop.appendChild(b);
    }
    pop.hidden = false;
    // 버튼 바로 위에 가로로. 위 공간이 없으면(버튼이 화면 위쪽) 버튼 옆으로
    const r = el.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight, W = innerWidth, H = innerHeight;
    let x = r.left + r.width / 2 - pw / 2, y = r.top - ph - 8;
    if (y < 6) { y = r.top + r.height / 2 - ph / 2; x = r.left + r.width / 2 < W / 2 ? r.right + 8 : r.left - pw - 8; }
    pop.style.left = clamp(x, 6, W - pw - 6) + 'px'; pop.style.top = clamp(y, 6, H - ph - 6) + 'px';
    quickT = 6;
  }
  // ---------- 소리 방향 표시: 조준점 둘레에 주황 호 (발소리·총소리), 가까운 적 수류탄은 빨강 ----------
  let sndW = 0;
  function drawSound(p, dt) {
    const cv = $('sndCv'); if (!cv) return;
    const on = p.alive && !p.knocked && p.mode === 'ground' && !G.over && G.noises;
    const marks = [];
    if (on) {
      const best = new Map();
      for (const n of G.noises) {
        if (n.by === p || (n.by && sameTeam(p, n.by)) || n.kind === 'engine') continue;
        const age = G.time - n.t, step = n.kind === 'step', life = step ? 0.9 : 1.5; if (age < 0 || age > life) continue;
        const d = Math.hypot(n.x - p.pos.x, n.z - p.pos.z), maxD = step ? Math.min(n.r || 18, 30) : n.kind === 'blast' ? 260 : 230;
        if (d > maxD || d < 1.2) continue;
        const key = (n.by ? n.by.id : n.x.toFixed(0) + n.z.toFixed(0)) + (step ? 's' : 'g'), prev = best.get(key);
        if (!prev || prev.age > age) best.set(key, { n, age, d, step, life, maxD });
      }
      for (const m of best.values()) marks.push({ kind: m.step ? 'step' : 'shot', ang: Math.atan2(m.n.x - p.pos.x, m.n.z - p.pos.z), a: Math.min(1, (1 - m.age / m.life) * 1.25) * (m.step ? 0.78 * (1 - m.d / m.maxD * 0.45) : 0.9 * (1 - m.d / m.maxD * 0.5)) });
      for (const pr of PROJ) {
        if ((pr.type !== 'frag' && pr.type !== 'molotov' && pr.type !== 'impact') || pr.owner === p) continue;
        const d = Math.hypot(pr.x - p.pos.x, pr.z - p.pos.z); if (d > 11 || d < 0.3) continue;
        marks.push({ kind: 'nade', ang: Math.atan2(pr.x - p.pos.x, pr.z - p.pos.z), a: 0.65 + Math.sin(G.time * 14) * 0.3 });
      }
    }
    if (!marks.length) { if (sndW) { cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); sndW = 0; } return; }
    const S = 240, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(S * dpr)) { cv.width = cv.height = Math.round(S * dpr); }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, S, S); sndW = 1;
    g.lineCap = 'round';
    for (const m of marks) {
      const rel = angleDiff(p.yaw, m.ang), phi = -Math.PI / 2 - rel;
      const R = m.kind === 'step' ? 70 : m.kind === 'shot' ? 82 : 56, span = (m.kind === 'step' ? 9 : m.kind === 'shot' ? 13 : 18) * DEG;
      const al = clamp(m.a, 0, 1), lw = m.kind === 'step' ? 3.5 : 5;
      // 밝은 하늘에서도 보이도록 옅은 그림자 테두리
      g.strokeStyle = `rgba(0,0,0,${al * 0.3})`; g.lineWidth = lw + 2.5; g.beginPath(); g.arc(S / 2, S / 2, R, phi - span, phi + span); g.stroke();
      g.strokeStyle = m.kind === 'nade' ? `rgba(255,70,50,${al})` : `rgba(255,145,45,${al})`;
      g.lineWidth = lw;
      g.beginPath(); g.arc(S / 2, S / 2, R, phi - span, phi + span); g.stroke();
      if (m.kind === 'shot') { g.lineWidth = 2; g.beginPath(); g.moveTo(S / 2 + Math.cos(phi) * (R + 5), S / 2 + Math.sin(phi) * (R + 5)); g.lineTo(S / 2 + Math.cos(phi) * (R + 13), S / 2 + Math.sin(phi) * (R + 13)); g.stroke(); }
      if (m.kind === 'step') for (const o of [-0.5, 0.5]) { g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(S / 2 + Math.cos(phi + o * span) * (R + 8), S / 2 + Math.sin(phi + o * span) * (R + 8), 1.8, 0, TAU); g.fill(); }
    }
  }
  // 신관 카운트다운: 핀을 뽑고 쥐고 있을 때 / 내가 던진 수류탄이 터지기 전까지
  function updateFuse(p) {
    const fh = $('fuseHud'), tm = p.alive && p.throwMode, nd = G.myNade;
    let left = null, total = 7, txt = '', imp = false;
    if (tm) { imp = !!ITEMS[tm.type].impact; total = FUSE[tm.type]; left = tm.pin && !imp ? FUSE[tm.type] - tm.cook : total; txt = IS_TOUCH ? (tm.pin ? '떼면 투척' : '누르면 핀 뽑기') : tm.pin ? `${ITEMS[tm.type].name} · 버튼을 떼면 투척` : `${ITEMS[tm.type].name} · 좌클릭: 누르면 핀 뽑기, 떼면 투척 · T 바꾸기 · G 취소`; }
    else if (nd && PROJ.includes(nd) && !ITEMS[nd.type].impact) { total = FUSE[nd.type]; left = nd.fuse - nd.t; txt = ({ frag: '폭발까지', smoke: '연막까지', zonegren: '자기장까지', flash: '섬광까지' })[nd.type] || '터지기까지'; }
    fh.hidden = left === null; if (left === null) return;
    const v = imp ? '충격' : Math.max(0, left).toFixed(1); if ($('fuseNum').textContent !== v) $('fuseNum').textContent = v;
    if ($('fuseTxt').textContent !== txt) $('fuseTxt').textContent = txt;
    fh.classList.toggle('armed', !!(tm && tm.pin) || !tm); fh.classList.toggle('hot', left < 2 && (!tm || tm.pin));
    $('fuseArc').style.strokeDashoffset = (106.8 * (1 - clamp(left / total, 0, 1))).toFixed(1);
  }
  const setLbl = (id, t) => { const b = $(id); if (b && b.textContent !== t) b.textContent = t; };
  // ---------- 매 프레임 갱신 ----------
  let compassBuilt = false, bigT = 0;
  function buildCompass() {
    const s = $('compassStrip'); s.innerHTML = '';
    const lab = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
    for (let k = -2; k <= 2; k++) for (let d = 0; d < 360; d += 15) { const e = h('span', lab[d] ? 'c' : '', lab[d] || String(d)); s.appendChild(e); }
    compassBuilt = true;
  }
  // ---------- 팀 HUD ----------
  const _tp = new THREE.Vector3();
  function teamColor(c) { return TEAM_COLORS[c.slot % TEAM_COLORS.length]; }
  function updateTeam(p) {
    const on = G.teamSize > 1 && G.teams, panel = $('teamPanel'), tags = $('teamTags');
    panel.hidden = !on; tags.hidden = !on; if (!on) { TeamPing.hud(p); return; }   // 솔로: 내 지도 마커만
    const ms = G.teams[p.team].members;
    if (panel.dataset.k !== String(ms.length)) {
      panel.dataset.k = String(ms.length); panel.innerHTML = ''; tags.innerHTML = '';
      const hd = h('div', 'tord'); hd.appendChild(h('span', 'tol', '따라오기'));
      const x = h('button', 'tox', '✕'); x.type = 'button'; x.title = '지시 취소 (모여)';
      x.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (G.teamOrder) setTeamOrder({ kind: 'follow' }); });
      hd.appendChild(x); panel.appendChild(hd);
      for (const m of ms) {
        const r = h('div', 'tm'); r.style.setProperty('--tc', teamColor(m));
        r.appendChild(h('b', 'tn', String(m.slot + 1))); const nm = h('span', 'tnm', m.isPlayer ? '나' : m.name), di = dvEl(m); if (di) nm.prepend(di); r.appendChild(nm);   // v36.32 기기 표시
        const bar = h('div', 'thp'); bar.appendChild(h('i')); r.appendChild(bar); panel.appendChild(r);
        if (!m.isPlayer) { const t = h('div', 'ttag'); t.style.setProperty('--tc', teamColor(m)); t.appendChild(h('b', '', String(m.slot + 1))); const di = dvEl(m); if (di) t.appendChild(di); t.appendChild(h('span')); tags.appendChild(t); }   // 이름 span 이 늘 마지막 (아래 lastChild)
      }
      panel.appendChild(h('div', 'trc'));   // 리콜 상황 한 줄 (팀원 줄 뒤 — 줄 번호는 그대로)
    }
    const rc = panel.lastChild, rt = Recall.hudLine(p); if (rc.textContent !== rt) rc.textContent = rt; rc.hidden = !rt;
    const cam = G.camera, W2 = window.innerWidth, H2 = window.innerHeight;
    let ti = 0;
    const ord = G.teamOrder, hd = panel.firstChild, ol = ord ? (ord.kind === 'attack' ? `공격 · ${ord.target.name}` : '이동 지점 경계') : '따라오기';
    if (hd.firstChild.textContent !== '명령: ' + ol) hd.firstChild.textContent = '명령: ' + ol;
    hd.className = 'tord' + (ord ? ' on ' + ord.kind : '');
    ms.forEach((m, i) => {
      const r = panel.children[i + 1], st = !m.alive ? 'dead' : m.knocked ? 'down' : m.revivedBy && m.revivedBy.revive ? 'down rev' : '';
      const cls = 'tm ' + st + (m === G.spec ? ' spec' : '');
      if (r.className !== cls) r.className = cls;
      r.lastChild.firstChild.style.width = (m.alive ? clamp(m.hp, 0, 100) : 0) + '%';
      if (m.isPlayer) return;
      const t = tags.children[ti++];
      const show = m.alive && m.mode !== 'plane' && (p.alive || m !== G.spec);
      if (show) {
        _tp.set(m.pos.x, m.pos.y + (m.anim.prone > 0.5 ? 1.0 : m.veh ? 2.4 : 2.15), m.pos.z).project(cam);
        const vis = _tp.z < 1 && Math.abs(_tp.x) < 1.05 && Math.abs(_tp.y) < 1.05;
        t.hidden = !vis;
        if (vis) {
          t.style.transform = `translate(${((_tp.x + 1) / 2 * W2).toFixed(0)}px, ${((1 - _tp.y) / 2 * H2).toFixed(0)}px)`;
          const vc = G.viewChar(), d = Math.round(Math.hypot(m.pos.x - vc.pos.x, m.pos.z - vc.pos.z));
          const txt = (m.knocked ? '✚ 기절 · ' : '') + m.name + (d > 25 ? ` ${d}m` : '');
          if (t.lastChild.textContent !== txt) t.lastChild.textContent = txt;
          t.classList.toggle('down', m.knocked);
        }
      } else t.hidden = true;
    });
    TeamPing.hud(p);   // v23 핑·지도 마커: 찍은 팀원 번호 색 점 + 거리 화면 표식 · 3D 점 (09_player_ping.js — 예전 기둥 없앰)
  }
  // 팀원(또는 내가 핑으로) 발견한 적: 미니맵에 6초 표시, 팀원이 발견하면 '적 발견' 알림 (8초에 한 번)
  let spotCallT = -99;
  const DIRS = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
  function dirName(dx, dz) { let deg = (180 - Math.atan2(dx, dz) * 180 / Math.PI) % 360; if (deg < 0) deg += 360; return DIRS[Math.round(deg / 45) % 8]; }
  function spot(o, by) {
    if (!G.spotted) return; G.spotted.set(o, { x: o.pos.x, z: o.pos.z, t: G.time });
    const p = G.player;
    if (by !== p && p && G.time - spotCallT > 8) {
      spotCallT = G.time; const vc = G.viewChar ? G.viewChar() : p, dx = o.pos.x - vc.pos.x, dz = o.pos.z - vc.pos.z;
      toast(`${by.name}: 적 발견! ${dirName(dx, dz)}쪽 ${Math.round(Math.hypot(dx, dz))}m`, 'warn');
    }
  }
  // 모바일(v21): HP 바 위 무기 실루엣 — 주무기 1·2 나란히, 그 위 오른쪽에 보조무기. 누르면 그 무기로 바꾸고, 지금 든 무기를 누르면 살펴보기
  //  실루엣 = 총 아이콘(부착물 포함)을 흰 그림자로. 지금 든 칸은 밝게 + 탄수 크게, 엡실론·EXCLUSIVE 스킨이면 테두리 색
  // 모바일 무기 칸: 총 구성(wkey)이 바뀔 때만 다시 만들고, 탄약 수는 아래 ammoText 가 글자만 바꾼다 (v22: 쏠 때마다 칸을 새로 만들던 것 → 렉)
  function touchWeapons(p, inv, wkey) {
    const pri = $('wsPri'), sec = $('wsSec'); if (!pri) return;
    if (pri.dataset.k !== wkey) {
    pri.dataset.k = wkey; pri.innerHTML = ''; sec.innerHTML = ''; pri._a = [];
    // v22 근접 무기 칸 (보조무기 왼쪽): 누르면 총을 넣고 근접 무기를 든다
    if (inv.melee) {
      const cur = inv.cur < 0, mb = h('button', 'ws-slot melee' + (cur ? ' cur' : '')); mb.type = 'button';
      const im = h('img', 'ws-sil'); im.alt = ''; im.draggable = false; { const ms = meleeSkinSrc(p, inv.melee); if (ms) im.src = ms; else iconInto(im, inv.melee); } mb.appendChild(im);
      mb.appendChild(h('span', 'ws-n', '4')); mb.setAttribute('aria-label', ITEMS[inv.melee].name + (cur ? ' (든 무기)' : ' 들기'));
      mb.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); try { Audio.init(); } catch (e) { /* 소리 없이도 */ } mb.classList.add('down'); setTimeout(() => mb.classList.remove('down'), 140); const P = G.player; Input.press(cur && P && !P.throwMode && KAnim.canInspect(P, P.inv.melee) ? 'inspect' : 'w4'); });   // v23: 전용 동작이 있는 근접 무기 스킨을 든 채 다시 누르면 살펴보기 (그 밖에는 예전처럼 4 — 투척 준비 취소 포함)
      Touch.dragLook(mb); sec.appendChild(mb);
    }
    for (const i of [0, 1, 2]) {
      const w = inv.weapons[i], cur = i === inv.cur, sk = w && p.skinOf(w.id), sd = sk && GSKINS[sk];
      const b = h('button', 'ws-slot' + (cur ? ' cur' : '') + (w ? '' : ' empty') + (sd && sd.rar === 7 ? ' epsilon' : sd && sd.rar === 8 ? ' exclusive' : sd && sd.rar === 9 ? ' upgrade' : '') + (w && ITEMS[w.id].rocket ? ' rocket' : '')); b.type = 'button';
      if (w) {
        const d = ITEMS[w.id];
        const im = h('img', 'ws-sil'); im.alt = ''; im.draggable = false; iconInto(im, w.id, w.att); b.appendChild(im);
        b.appendChild(h('span', 'ws-n', String(i + 1)));
        const a = h('span', 'ws-a'), at = document.createTextNode(''), am = h('small', ''); a.append(at); a.appendChild(am); b.appendChild(a); pri._a[i] = { at, am, x: ' 발' };
        if (cur && d.modes.length > 1) b.appendChild(h('span', 'ws-m', modeName(w.id, fireMode(w))));
        b.setAttribute('aria-label', d.name + (cur ? ' (든 무기 · 누르면 살펴보기)' : ' 들기'));
      } else { const e = h('span', 'ws-e'); e.innerHTML = Touch.icon(i === 2 ? 'pistol' : 'rifle'); b.appendChild(e); b.setAttribute('aria-label', i === 2 ? '보조무기 (비어 있음)' : `주무기 ${i + 1} (비어 있음)`); b.disabled = true; }   // v22: 빈 칸도 글자 대신 총 윤곽
      b.addEventListener('pointerdown', (ev) => {
        ev.preventDefault(); ev.stopPropagation(); if (!w) return;
        try { Audio.init(); } catch (e) { /* 소리 없이도 */ }
        b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 140);
        Input.press(cur ? 'inspect' : ['w1', 'w2', 'w3'][i]);
      });
      Touch.dragLook(b);   // v22: 무기 칸을 누른 채 끌어도 화면이 돈다
      (i === 2 ? sec : pri).appendChild(b);
    }
    }
    ammoText(pri._a, inv);
  }
  // 무기 칸 탄약 글자: 바뀐 것만 고친다 (refs[i] = { at: 탄창 글자 노드, am: '/ 예비' small, x: 1회용 무기 꼬리말 })
  function ammoText(refs, inv) {
    if (!refs) return;
    for (let i = 0; i < 3; i++) {
      const r = refs[i], w = inv.weapons[i]; if (!r || !w) continue;
      const d = ITEMS[w.id], t1 = String(w.mag), t2 = d.ammo ? ' / ' + inv.count(d.ammo) : r.x;
      if (r.at.data !== t1) r.at.data = t1;
      if (r.am.textContent !== t2) r.am.textContent = t2;
    }
  }
  // 아이콘을 img 에 넣는다 — 경기 중 처음 보는 부착물 조합은 잠시 기본 아이콘을 보여 주다가 다 그려지면 바꾼다 (05_models.js)
  function iconInto(im, id, att) { const src = Models.icon(id, att, (u) => { if (u) im.src = u; }); if (src) im.src = src; }
  // v23 근접 무기 스킨: 내 무기 칸 그림도 그 모양으로 (스킨이 없거나 아직 그림이 없으면 기본 아이콘)
  //  그림은 경기 시작 때 MeleeSkin.warm 이 미리 그려 둔 것만 씀 — 경기 중에 그 자리에서 그리면 화면이 멈춤
  const meleeSkinSrc = (p, id) => { const sk = id && p ? MeleeSkin.ofChar(p, id) : null; return sk ? Shop.meleeThumbCached(id, sk) : null; };
  const meleeIco = (p, id, cls) => { const u = meleeSkinSrc(p, id); if (!u) return ico(id, null, cls); const w = h('span', cls), im = h('img'); im.alt = ''; im.draggable = false; im.src = u; w.appendChild(im); return w; };
  function update(dt) {
    const p = G.player; if (!p) return;
    const spec = !p.alive && G.spec && G.spec.alive && !G.over;
    document.body.classList.toggle('knocked', p.alive && p.knocked);
    document.body.classList.toggle('teammode', G.teamSize > 1);
    document.body.classList.toggle('spectating', !!spec);
    updateTeam(p);
    // 기절 / 관전 표시
    const kh = $('knockHud'); kh.hidden = !(p.alive && p.knocked);
    if (!kh.hidden) {
      // 부활받는 중이면 막대가 초록 부활 진행도로 바뀐다
      const rv = p.revivedBy && p.revivedBy.revive, kb = $('knockBar');
      kb.style.width = (rv ? clamp(rv.t / rv.total, 0, 1) * 100 : clamp(p.hp, 0, 100)) + '%'; kb.classList.toggle('rev', !!rv);
      const t = rv ? `${p.revivedBy.name}이(가) 부활시키는 중… ${Math.ceil(rv.total - rv.t)}초` : '기절 — 팀원이 부활시켜 줄 때까지 버티세요';
      if ($('knockTxt').textContent !== t) $('knockTxt').textContent = t;
    }
    const sb = $('specBar'); sb.hidden = !spec;
    if (spec) { const rl = Recall.specLine(p), t = `관전 중 · ${G.spec.name}${G.spec.knocked ? ' (기절)' : ''}${rl ? ' · ' + rl : ''}`; if ($('specName').textContent !== t) $('specName').textContent = t; }
    // 체력
    const hp = Math.max(0, p.hp), hpW = Math.round(hp * 10) / 10 + '%';
    setSt($('hpFill'), 'width', hpW); setSt($('hpLag'), 'width', hpW);
    $('hpBar').classList.toggle('low', hp < 30);
    setSt($('boostBar'), 'width', Math.round(p.boost * 10) / 10 + '%');
    // 장비
    const gr = $('gearRow'), g = p.inv.gear;
    const gearKey = ['helmet', 'vest', 'bag'].map(k => g[k] ? g[k].id + Math.round((g[k].dur || 0) / 10) : '-').join();
    if (gr.dataset.k !== gearKey) {
      gr.dataset.k = gearKey; gr.innerHTML = '';
      for (const k of ['helmet', 'vest', 'bag']) {
        if (!g[k]) continue; const d = ITEMS[g[k].id], e = h('div', 'gear');
        e.append({ helmet: '헬멧', vest: '조끼', bag: '가방' }[k] + ' ' + d.lvl);
        if (d.dur) { const bar = h('i'); bar.style.setProperty('--p', Math.round(g[k].dur / d.dur * 100) + '%'); e.appendChild(bar); }
        gr.appendChild(e);
      }
    }
    // 무기 (v22: 총·부착물·발사 모드·든 칸이 바뀔 때만 칸을 다시 만들고, 탄약·투척물·회복 수는 글자만 바꾼다)
    const wp = $('weaponPanel'), inv = p.inv;
    const wkey = inv.weapons.map(w => w ? w.id + ':' + (w.fm || 0) + ':' + Object.values(w.att).join(',') + ':' + (p.skinOf(w.id) || '') : '-').join('|') + inv.cur + '|' + inv.throwSel + '|' + (inv.melee || '');
    if (wp.dataset.k !== wkey) {
      wp.dataset.k = wkey; wp.innerHTML = ''; wp._a = []; wp._mt = '';
      inv.weapons.forEach((w, i) => {
        if (!w) return; const d = ITEMS[w.id], sk = p.skinOf(w.id), tst = !!sk && !!GSKINS[sk].tester, eps = !!sk && GSKINS[sk].rar === 7, xmS = !!sk && GSKINS[sk].rar === 8, upS = !!sk && GSKINS[sk].rar === 9, e = h('div', 'wslot' + (i === inv.cur ? ' cur' : '') + (tst ? ' tester' : '') + (eps ? ' epsilon' : '') + (xmS ? ' exclusive' : '') + (upS ? ' upgrade' : ''));
        if (i === inv.cur) { e.title = '눌러서 총 살펴보기 (N)'; e.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); Input.press('inspect'); }); }   // 모바일: 지금 무기 칸을 누르면 살펴보기
        if (tst) e.appendChild(h('i', 'beta-badge', 'β' + (GSKINS[sk].no || '')));   // 베타 테스터 한정 컬렉션 표시
        if (eps) e.appendChild(h('i', 'eps-badge', 'ε' + (GSKINS[sk].no || '')));   // 엡실론 컬렉션 표시
        if (upS) e.appendChild(h('i', 'upg-badge', 'LV' + GSKINS[sk].upg.lv));   // UPGRADE: 들고 있는 외형 단계
        e.appendChild(ico(w.id, w.att, 'ico wide wi'));
        e.appendChild(h('span', 'wn', `${i + 1}  ${d.name}`));
        if (d.modes.length > 1 || i === inv.cur) e.appendChild(h('span', 'wm', modeName(w.id, fireMode(w))));
        const a = h('span', 'wa'), at = document.createTextNode(''), am = h('small', ''); a.append(at); a.appendChild(am); e.appendChild(a); wp._a[i] = { at, am, x: ' 발 · 1회용' };
        wp.appendChild(e);
      });
      // v22 근접 무기 줄 (4)
      if (inv.melee) {
        const e = h('div', 'wslot melee' + (inv.cur < 0 ? ' cur' : '')); e.appendChild(meleeIco(p, inv.melee, 'ico wide wi'));
        e.appendChild(h('span', 'wn', `4  ${ITEMS[inv.melee].name}`)); e.appendChild(h('span', 'wm', '근접'));
        const ki = KAnim.canInspect(p, inv.melee);   // v23 근접 무기 스킨 전용 동작: 든 칸을 누르면 살펴보기
        e.title = inv.cur >= 0 ? '눌러서 들기 (4)' : ki ? '눌러서 살펴보기 (N)' : ''; e.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); if (inv.cur >= 0) Input.press('w4'); else if (ki && !(G.player && G.player.throwMode)) Input.press('inspect'); });
        wp.appendChild(e);
      }
      wp._meta = h('div', 'wmeta'); wp.appendChild(wp._meta);
    }
    ammoText(wp._a, inv);
    const ts = inv.throwPick(), mt = `${ITEMS[ts].short} ${inv.count(ts)}${THROWS.filter((id) => id !== ts && inv.count(id)).length ? ' (T)' : ''} · 회복 ${inv.count('bandage')}/${inv.count('firstaid')}/${inv.count('medkit')} · 부스트 ${inv.count('drink')}/${inv.count('pills')}`;
    if (wp._meta && wp._mt !== mt) { wp._mt = mt; wp._meta.textContent = mt; }
    if (IS_TOUCH) touchWeapons(p, inv, wkey);
    // 카운터
    let alive = 0; for (const c of CHARS) if (c.alive) alive++;
    setT($('alive'), String(alive));
    const tc = $('teamsCtr'); tc.hidden = !(G.teamSize > 1); if (!tc.hidden) setT($('teamsAlive'), String(aliveTeamCount())); setT($('kills'), String(p.kills)); setT($('mtime'), fmtTime(G.time));
    // 자기장
    const zi = $('zoneInfo'), out = Zone.cur && !Zone.inside(p.pos.x, p.pos.z, Zone.cur);
    let zt = '';
    if (Zone.state === 'wait') zt = `자기장 대기 ${fmtTime(Zone.timer)}`;
    else if (Zone.state === 'shrink') zt = `자기장 축소 중 ${fmtTime(Zone.timer)}`;
    else zt = '최종 구역';
    if (Zone.next && p.mode === 'ground') { const d = Math.max(0, Math.hypot(p.pos.x - Zone.next.x, p.pos.z - Zone.next.z) - Zone.next.r); if (d > 0) zt += ` · 다음 구역까지 ${Math.round(d)}m`; }
    if (G.training) zt = '훈련장 · 메뉴에서 나가기';
    if (G.dm) zt = '';
    setT(zi, zt); const zc = 'zone-info' + (out ? ' out' : Zone.state === 'shrink' ? ' shrink' : ''); if (zi.className !== zc) zi.className = zc;
    const inField = p.alive && Hazard.list.length && Hazard.inside(p.pos.x, p.pos.y, p.pos.z), hzK = inField ? inField.kind : '';   // v22 불·자기장 수류탄 안
    setSt($('zoneVignette'), 'opacity', (out || hzK === 'field') && p.mode === 'ground' ? '1' : '0');
    setSt($('fireVignette'), 'opacity', hzK === 'fire' ? '1' : '0');
    if (flashT > 0) { flashT = Math.max(0, flashT - dt); setSt($('flashFx'), 'opacity', clamp(flashT / 1.5, 0, 1).toFixed(2)); }
    // 나침반
    if (!compassBuilt) buildCompass();
    let deg = (180 - (p.yaw * 180 / Math.PI)) % 360; if (deg < 0) deg += 360; // 북쪽(-z) 기준 시계방향
    const px = 30 / 15, half = boxW('compass') / 2;
    setSt($('compassStrip'), 'transform', `translateX(${(half - (deg + 360 * 2) * px - 15).toFixed(1)}px)`);
    // 조준점
    const adsE = smoothstep01(Cam.ads), si = Cam.si, ground = p.mode === 'ground' && p.alive && (!p.veh || p.seat > 0) && !p.knocked;
    // 차량: 속도계·내구도 / 탑승 안내
    const v = p.alive ? p.veh : null, vh = $('vehHud');
    vh.hidden = !v;
    if (v) {
      const kmh = Math.round(Math.abs(v.f) * 3.6), hpP = Math.max(0, v.hp / v.T.hp * 100), key = v.type + p.seat + v.seats.map(Boolean).join() + (v.flip ? 'f' : '');
      if (vh.dataset.k !== key) {
        vh.dataset.k = key; const occ = v.seats.filter(Boolean).length;
        $('vehName').textContent = p.seat === 0 ? `${v.T.name} · 최고 ${v.T.kmh}km/h · ${occ}/${v.seats.length}명` : `${v.T.name} · ${p.seat + 1}번 좌석(동승) · ${occ}/${v.seats.length}명`;
        { const k = p.seat === 0 && v.flip ? (IS_TOUCH ? '뒤집혔습니다 — 「세우기」 버튼으로 다시 세우기' : '뒤집혔습니다 — R 다시 세우기 · F 하차') : p.seat === 0 ? (v.T.animal ? 'W/S 달리기·뒤로 · A/D 방향 · Space 점프 · C 좌석 · F 내리기' : 'W/S 가속·후진 · A/D 조향 · Space 핸드브레이크(달리며 꺾으면 드리프트) · C 좌석 · F 하차') : '우클릭 조준 = 창밖으로 몸 내밀기 · 사격 · R 장전 · C 좌석 · F 하차'; $('vehKeys').textContent = G.dm && G.dm.vehLock ? k.replace(/ · F (하차|내리기)/, '') + ' · 차량 난투: 내릴 수 없음' : k; }
      }
      setT($('vehSpd'), String(kmh)); setSt($('vehHp'), 'width', Math.round(hpP * 10) / 10 + '%'); vh.classList.toggle('low', hpP < 30 || v.burnT > 0);
    }
    const free = !v && p.alive && !p.knocked && p.mode === 'ground';
    const riding = !!v && p.seat > 0;
    const km = free && !p.revive ? nearestKnockedMate(p, 1.9) : null;
    const rp = free && !km && !p.revive && !p.recall ? Recall.promptFor(p) || SkyTower.promptFor(p) : null;   // 리콜 타워 단말기 앞 · v36.6 칼덴 타워 엘리베이터 · 단말기
    const nv = free && !km && !(rp && rp.act) ? Veh.nearestBoardable(p) : null, vp = $('vehPrompt');
    const fv = free && !km && !(rp && rp.act) && !nv ? Veh.nearestFlipped(p) : null;   // v33 뒤집힌 차 옆
    const dh = free && !km && !rp && !nv && !fv && !p.revive && p.doorHint && (!focusItem() || p.doorHint.dist < 1.15) ? p.doorHint : null;   // v32 문 (09_player.js 와 같은 조건)
    vp.hidden = !(nv || km || rp || dh || fv);
    if (!vp.hidden) { const fs = nv ? Veh.freeSeats(nv) : 0, t = dh ? `${IS_TOUCH ? '문 버튼' : 'F'} · ${dh.d.open ? '문 닫기' : '문 열기'}` : km ? `${IS_TOUCH ? '부활 버튼' : 'F'} · ${km.name} 부활 (${REVIVE_T}초)` : rp && (rp.act || !nv) ? rp.text : fv ? (IS_TOUCH ? '세우기 버튼' : 'F') + ' · 뒤집힌 ' + fv.T.name + ' 다시 세우기' : (IS_TOUCH ? '탑승 버튼' : 'F') + ' · ' + nv.T.name + ' ' + (!fs ? '동승 (봇 팀원과 자리 바꾸기)' : nv.seats[0] ? `동승 (빈자리 ${fs})` : '탑승'); if (vp.textContent !== t) vp.textContent = t; vp.classList.toggle('rc', !!rp && t === rp.text); }
    document.body.classList.toggle('driving', !!v && !riding); document.body.classList.toggle('riding', riding);
    // v22 모바일 버튼: 글자 대신 그림 (상황에 따라 그림이 바뀜 — 10_touch.js Touch.icon)
    if (v && !riding) { const db = $('tb_dBrake'); if (db) { Touch.setIcon(db, v.T.animal ? 'jump' : 'dbrake', v.T.animal ? '점프' : '브레이크'); db.classList.toggle('brake', !v.T.animal); } }   // v34 말: 브레이크 버튼 = 점프
    const ib = $('tb_interact'); if (ib) { const [ic, lb] = v ? (v.flip && p.seat === 0 && !(v.burnT > 0) ? ['vright', '세우기'] : ['exit', '하차']) : p.revive || p.recall ? ['cancel', '취소'] : km ? ['revive', '부활'] : rp && rp.act ? ['recall', rp.btn || '리콜'] : nv ? ['board', '탑승'] : fv ? ['vright', '세우기'] : dh ? ['door', dh.d.open ? '문 닫기' : '문 열기'] : ['pickup', '줍기']; Touch.setIcon(ib, ic, lb); }
    if (IS_TOUCH || $('tb_jump')) {
      const jb = $('tb_jump'); if (p.mdep) Touch.setIcon(jb, 'mpack', '박격포 해체'); else Touch.setIcon(jb, p.vaultHint === 'vault' ? 'vault' : p.vaultHint === 'climb' ? 'climb' : 'jump', p.vaultHint === 'vault' ? '넘기' : p.vaultHint === 'climb' ? '오르기' : '점프'); if (jb) jb.classList.toggle('hint', !!p.vaultHint);
      Touch.setIcon($('tb_heal'), p.heal ? 'cancel' : 'heal', p.heal ? '회복 취소' : '회복'); Touch.setIcon($('tb_throw'), p.throwMode ? 'cancel' : 'throw', p.throwMode ? '투척 취소' : '투척');
      const mo = !p.throwMode && p.weapon && ITEMS[p.weapon.id].lob;   // v31.1 박격포: 설치 → 포격 · 점프 칸 = 해체
      const [fi, fl] = p.throwMode ? (p.throwMode.pin ? ['toss', '던지기'] : ['pin', '핀 뽑기']) : mo ? (p.mdep ? ['fire', '포격'] : ['mset', '설치']) : p.weapon ? ['fire', '사격'] : p.melee ? ['slash', '휘두르기'] : ['fist', '주먹'];
      Touch.setIcon($('tb_fire'), fi, fl); Touch.setIcon($('tb_fire2'), fi, fl);
      const fm = p.weapon ? fireMode(p.weapon) : 'single'; Touch.setIcon($('tb_mode'), 'mode_' + fm, '사격 모드: ' + modeName(p.weapon ? p.weapon.id : 'm416', fm));
      $('tbtns').classList.toggle('throwing', !!p.throwMode);
    }
    if (quickT > 0) { quickT -= dt; if (quickT <= 0 || !p.alive || p.knocked) closeQuick(); }
    drawSound(p, dt); updateFuse(p);
    // 조준점: 모양 · 색 · 크기 · 벌어짐은 10_hud_xhair.js (캔버스에 그림 · 산탄총 호 · 투척 점 포함)
    const chOn = ground && adsE < 0.3; setSt($('crosshair'), 'display', chOn ? '' : 'none'); Xhair.frame(p, dt, chOn);
    // 배율 조준경: 렌즈 밖은 검게(접안부 판 · 흔들리면 어긋남), 그 아래 조준선 / 레드닷·홀로: 유리 위에 빛나는 조준점
    const scopeOn = ground && si && si.mag && adsE > 0.72;
    const sc = $('scopeCv'), sr = $('scopeRet'); sc.hidden = sr.hidden = !scopeOn;
    if (scopeOn) { if (scopeKey !== si.key + innerWidth + 'x' + innerHeight) { drawScope(si.key); scopeKey = si.key + innerWidth + 'x' + innerHeight; } const sk = clamp((adsE - 0.72) / 0.22, 0, 1); sc.style.opacity = sr.style.opacity = sk; scopeDrift(sc, p, sk); }
    const rt = $('reticle'), dotOn = ground && si && (si.key === 'reddot' || si.key === 'holo') && adsE > 0.8 && !p.rl;
    rt.hidden = !dotOn;
    if (dotOn) { if (reticleKey !== si.key + innerHeight) { drawDot(si.key); reticleKey = si.key + innerHeight; } rt.style.opacity = clamp((adsE - 0.8) / 0.15, 0, 1); }
    const br = $('breath'); br.hidden = !(scopeOn && !IS_TOUCH && SCOPE_SWAY[si.key]);
    if (!br.hidden) br.firstElementChild.style.width = Math.round(Cam.breath * 100) + '%';
    if (hmT > 0) { hmT -= dt; if (hmT <= 0) $('hitmark').style.opacity = 0; }
    // 진행 표시 (재장전/회복/장착)
    let prog = null;
    if (p.revive) prog = [`${p.revive.tgt.name} 부활 중 · 움직이면 취소`, p.revive.t / p.revive.total];
    else if (p.recall) prog = [p.recall.label || '리콜 등록 중 · 움직이면 취소', p.recall.t / p.recall.total];
    else if (p.mdep && (!p.mdep.on || p.mdep.t < 1)) prog = [p.mdep.on ? '박격포 설치' : '박격포 해체', p.mdep.on ? p.mdep.t : 1 - p.mdep.t];   // v31.1
    else if (p.rl) prog = [p.rl.kind === 'mag' || p.rl.kind === 'belt' ? '재장전' : `장전 ${p.weapon ? p.weapon.mag : 0}/${p.weapon ? p.inv.magSize(p.weapon) : 0}`, p.rl.t / p.rl.total];
    else if (p.heal) prog = [ITEMS[p.heal.id].name + ' 사용 중' + (p.heal.chain ? ` · 이어서 ${Math.max(0, p.inv.count('bandage') - 1)}개` : ''), 1 - p.heal.t / p.heal.total];
    $('progress').hidden = !prog;
    if (prog) { setT($('progLabel'), prog[0]); setSt($('progArc'), 'strokeDashoffset', (106.8 * (1 - clamp(prog[1], 0, 1))).toFixed(2)); }
    // 강하 패널
    const dp = $('dropPanel');
    if (p.mode === 'plane' || p.mode === 'fall' || p.mode === 'chute') {
      dp.hidden = false;
      $('jumpBtn').hidden = p.mode !== 'plane'; $('chuteBtn').hidden = p.mode !== 'fall';
      const pp = planeOf(p), gh = p.mode === 'plane' ? pp.pos.y - heightAt(pp.pos.x, pp.pos.z) : p.pos.y - heightAt(p.pos.x, p.pos.z);
      $('dropInfo').textContent = p.mode === 'plane' ? `${p.rplane ? '리콜 수송기' : '수송기'} 탑승 중 · 고도 ${Math.round(gh)}m · ${IS_TOUCH ? '미니맵을 눌러' : '지도(M)에서'} 착지 지점을 고르세요` : `고도 ${Math.round(gh)}m · 낙하 속도 ${Math.round(-p.vel.y)}m/s`;
    } else dp.hidden = true;
    const vc = G.viewChar ? G.viewChar() : p;
    if (!$('mapPanel').hidden) { bigT -= dt; if (bigT <= 0) { bigT = 0.3; drawBig(); } }
    setT($('coord'), `X ${Math.round(vc.pos.x)}  Z ${Math.round(vc.pos.z)}  ·  ${gridRef(vc.pos.x, vc.pos.z)}`);
    drawMini();
  }
  function gridRef(x, z) { const c = 'ABCDEFGH'[clamp(Math.floor((x + HALF) / (SIZE / 8)), 0, 7)], r = clamp(Math.floor((z + HALF) / (SIZE / 8)), 0, 7) + 1; return c + r; }

  // ---------- 지도 그리기 ----------
  function drawMapLayer(ctx, S, toPx, scale, opts) {
    const p = G.player;
    // 자기장 밖 어둡게 + 현재/다음 구역
    if (Zone.cur) {
      const [zx, zy] = toPx(Zone.cur.x, Zone.cur.z);
      ctx.save(); ctx.fillStyle = 'rgba(30,70,170,0.32)'; ctx.beginPath(); ctx.rect(0, 0, S, S); ctx.arc(zx, zy, Zone.cur.r * scale, 0, TAU, true); ctx.fill('evenodd'); ctx.restore();
      ctx.strokeStyle = '#5aa2ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(zx, zy, Zone.cur.r * scale, 0, TAU); ctx.stroke();
      ZoneFx.mapEdge(ctx, zx, zy, Zone.cur.r * scale, S);   // v31.2 축소 중 지지직 떨리는 테두리
    }
    if (Zone.next) { const [nx, ny] = toPx(Zone.next.x, Zone.next.z); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.setLineDash([]); ctx.beginPath(); ctx.arc(nx, ny, Zone.next.r * scale, 0, TAU); ctx.stroke(); }
    // 비행 경로
    if (G.plane && G.plane.active) {
      const pl = G.plane, [ax, ay] = toPx(pl.ax, pl.az), [bx, by] = toPx(pl.bx, pl.bz);
      ctx.setLineDash([6, 5]); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]);
      const [px2, py2] = toPx(pl.pos.x, pl.pos.z); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px2, py2, 4, 0, TAU); ctx.fill();
    }
    // 보급상자 (낙하 중엔 깜빡임)
    for (const m of Airdrop.markers()) {
      if (m.falling && Math.floor(G.time * 3) % 2) continue;
      const [cx, cy] = toPx(m.x, m.z), s = opts.labels ? 7 : 5;
      ctx.fillStyle = '#e2662a'; ctx.strokeStyle = '#111'; ctx.lineWidth = 1.5; ctx.fillRect(cx - s, cy - s, s * 2, s * 2); ctx.strokeRect(cx - s, cy - s, s * 2, s * 2);
      ctx.fillStyle = '#f2ecd8'; ctx.fillRect(cx - s * 0.6, cy - 1, s * 1.2, 2); ctx.fillRect(cx - 1, cy - s * 0.6, 2, s * 1.2);
    }
    // 리콜 타워 · 팀원 리콜 카드 · 리콜 수송기 (듀오·스쿼드)
    Recall.drawMap(ctx, toPx, opts); SkyTower.drawMap(ctx, toPx, opts);
    if (opts.labels) {
      ctx.font = `600 ${Math.round(S / 52)}px 'IBM Plex Sans KR', sans-serif`; ctx.textAlign = 'center';
      // 길가 마을·주유소(minor)는 확대했을 때만 (2km 이하가 보일 때) — 전체 지도에서는 글자가 겹친다
      const showMinor = (opts.span || SIZE) <= 2100;
      for (const poi of W.pois) {
        if (poi.minor && !showMinor) continue;
        const [lx, ly] = toPx(poi.x, poi.z); if (lx < -60 || ly < -20 || lx > S + 60 || ly > S + 20) continue;
        if (poi.minor) { ctx.save(); ctx.font = `500 ${Math.round(S / 66)}px 'IBM Plex Sans KR', sans-serif`; ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillText(poi.name, lx + 1, ly + 1); ctx.fillStyle = '#d9d3bf'; ctx.fillText(poi.name, lx, ly); ctx.restore(); continue; }
        ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText(poi.name, lx + 1, ly + 1); ctx.fillStyle = '#f2ecd8'; ctx.fillText(poi.name, lx, ly);
      }
      // 격자: 8×8 구역(A~H, 1~8) + 확대하면 100m/500m 보조선
      const span = opts.span || SIZE, cell = SIZE / 8, sub = span <= 1400 ? 100 : span <= 3200 ? 500 : 0;
      if (sub && sub < cell) {
        ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 1; ctx.beginPath();
        for (let v = -HALF + sub; v < HALF; v += sub) { const [a] = toPx(v, 0), [, b] = toPx(0, v); ctx.moveTo(a, 0); ctx.lineTo(a, S); ctx.moveTo(0, b); ctx.lineTo(S, b); }
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let i = 1; i < 8; i++) { const [a] = toPx(-HALF + i * cell, 0), [, b] = toPx(0, -HALF + i * cell); ctx.moveTo(a, 0); ctx.lineTo(a, S); ctx.moveTo(0, b); ctx.lineTo(S, b); }
      ctx.stroke();
      ctx.font = `${Math.round(S / 70)}px 'Saira Condensed', sans-serif`; ctx.fillStyle = 'rgba(255,255,255,0.45)';
      for (let i = 0; i < 8; i++) { const [a] = toPx(-HALF + (i + 0.5) * cell, 0), [, b] = toPx(0, -HALF + (i + 0.5) * cell); if (a > 0 && a < S) ctx.fillText('ABCDEFGH'[i], a, 12); if (b > 0 && b < S) ctx.fillText(String(i + 1), 8, b); }
      // 축척 막대
      const bar = [50, 100, 200, 500, 1000, 2000].find((m) => m * scale > S * 0.12) || 2000, bx = S - 14 - bar * scale, by = S - 14;
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(bx - 6, by - 16, bar * scale + 12, 22);
      ctx.strokeStyle = '#f2ecd8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx, by - 4); ctx.lineTo(bx, by); ctx.lineTo(bx + bar * scale, by); ctx.lineTo(bx + bar * scale, by - 4); ctx.stroke();
      ctx.fillStyle = '#f2ecd8'; ctx.fillText(bar >= 1000 ? bar / 1000 + 'km' : bar + 'm', bx + bar * scale / 2, by - 5);
    }
    // 팀원이 발견한 적 (빨간 삼각형, 6초) · 핑
    if (G.spotted && G.spotted.size) for (const [o, s0] of G.spotted) {
      const age = G.time - s0.t; if (age > 6 || !o.alive) { G.spotted.delete(o); continue; }
      const [x, y] = toPx(s0.x, s0.z), r = opts.labels ? 7 : 5;
      ctx.globalAlpha = clamp(1.4 - age / 6, 0.25, 1); ctx.fillStyle = '#e0453a'; ctx.strokeStyle = '#111'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.87, y + r * 0.5); ctx.lineTo(x - r * 0.87, y + r * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1;
    }
    // v23 마커 · 핑(이동·공격·위험): 나와 같은 팀 사람(다른 기기 포함) 것 — 찍은 팀원 번호 색 (09_player_ping.js)
    TeamPing.drawMap(ctx, toPx, opts);
    // 팀원 (번호 색 점, 기절은 붉게 깜빡임)
    if (G.teamSize > 1 && G.teams && p) for (const m of G.teams[p.team].members) {
      if (m === p || !m.alive || m.mode === 'plane') continue;
      const [x, y] = toPx(m.pos.x, m.pos.z), r = opts.labels ? 6 : 5;
      ctx.fillStyle = m.knocked && Math.floor(G.time * 3) % 2 ? '#e0453a' : TEAM_COLORS[m.slot % TEAM_COLORS.length];
      ctx.strokeStyle = '#111'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke();
      if (opts.labels) { ctx.fillStyle = '#111'; ctx.font = `700 ${r * 1.6}px 'Saira Condensed', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(m.slot + 1), x, y + 0.5); ctx.textBaseline = 'alphabetic'; }
    }
    Mortar.drawMap(ctx, toPx, scale, opts);   // v31.1 박격포를 들었으면 사거리 · 겨눈 자리 · 날아가는 포탄
    // 플레이어 (위치 + 방향)
    if (p && p.alive) {
      const src = p.mode === 'plane' ? planeOf(p).pos : p.pos, [x, y] = toPx(src.x, src.z);
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI - p.yaw);
      if (opts.cone) { ctx.fillStyle = 'rgba(240,164,58,0.18)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, opts.cone, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = '#f0a43a'; ctx.strokeStyle = '#111'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6, 6); ctx.lineTo(0, 3); ctx.lineTo(-6, 6); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
  }
  function drawMini() {
    const cv = $('mini'), p0 = G.player; if (!W || !W.minimap || !p0) return;
    const p = G.viewChar ? G.viewChar() : p0;
    const S = Math.round(boxW('mini') * Math.min(2, window.devicePixelRatio || 1)); if (!S) return;
    if (cv.width !== S) { cv.width = cv.height = S; }
    const ctx = cv.getContext('2d');
    const src = p.mode === 'plane' ? planeOf(p).pos : p.pos;
    const R = W.isArena ? (W.arena && W.arena.half > 40 ? W.arena.half + 10 : 42) : p.mode === 'ground' ? (p.veh ? 240 : 110) : 260, scale = S / (R * 2);
    const img = W.minimap, k = img.width / SIZE;
    ctx.fillStyle = '#2c6474'; ctx.fillRect(0, 0, S, S);
    ctx.drawImage(img, (src.x - R + HALF) * k, (src.z - R + HALF) * k, R * 2 * k, R * 2 * k, 0, 0, S, S);
    const toPx = (x, z) => [(x - src.x + R) * scale, (z - src.z + R) * scale];
    drawMapLayer(ctx, S, toPx, scale, { cone: S * 0.22 });
    // 남은 자기장까지 방향 표시 (화면 밖이면 가장자리에 화살표)
    if (Zone.next && p.mode === 'ground') {
      const dx = Zone.next.x - p.pos.x, dz = Zone.next.z - p.pos.z, d = Math.hypot(dx, dz);
      if (d > Zone.next.r && d > R * 0.9) { const a = Math.atan2(dz, dx), ex = S / 2 + Math.cos(a) * S * 0.44, ey = S / 2 + Math.sin(a) * S * 0.44; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey, 4, 0, TAU); ctx.fill(); }
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.strokeRect(0.5, 0.5, S - 1, S - 1);
  }
  // ---------- 전체 지도: 확대(휠·두 손가락·버튼)와 끌어서 이동 ----------
  const MV = { z: 1, cx: 0, cz: 0 };
  const mapMaxZ = () => (W ? Math.max(6, Math.round(SIZE / 333)) : 6);   // 8km 24배 · 4km 12배 · 작은 맵 6배
  function clampView() { const h = SIZE / 2 / MV.z; MV.cx = clamp(MV.cx, -HALF + h, HALF - h); MV.cz = clamp(MV.cz, -HALF + h, HALF - h); }
  function viewToWorld(fx, fy) { const span = SIZE / MV.z; return [MV.cx + (fx - 0.5) * span, MV.cz + (fy - 0.5) * span]; } // fx,fy: 지도 안 비율(0~1)
  function zoomAt(f, fx, fy) {
    const [wx, wz] = viewToWorld(fx, fy);
    MV.z = clamp(MV.z * f, 1, mapMaxZ()); const span = SIZE / MV.z;
    MV.cx = wx - (fx - 0.5) * span; MV.cz = wz - (fy - 0.5) * span; clampView(); drawBig();
  }
  function centerOn(x, z) { MV.cx = x; MV.cz = z; clampView(); }
  function drawBig() {
    const cv = $('bigmap'); if (!W) return;
    const S = Math.round(cv.clientWidth * Math.min(2, window.devicePixelRatio || 1)); if (cv.width !== S) cv.width = cv.height = S;
    clampView();
    const ctx = cv.getContext('2d'), span = SIZE / MV.z, x0 = MV.cx - span / 2, z0 = MV.cz - span / 2, scale = S / span;
    const img = W.minimap, k = img.width / SIZE;
    ctx.fillStyle = '#2c6474'; ctx.fillRect(0, 0, S, S); ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, (x0 + HALF) * k, (z0 + HALF) * k, span * k, span * k, 0, 0, S, S);
    drawMapLayer(ctx, S, (x, z) => [(x - x0) * scale, (z - z0) * scale], scale, { labels: true, cone: 0, span });
    const mo = $('mapOrder'), showMo = G.teamSize > 1 && !!G.marker && !!G.player && G.player.alive; if (mo.hidden === showMo) mo.hidden = !showMo;
    mortarPanel();
    const zv = $('mapZoomVal'), t = '×' + (MV.z < 10 ? MV.z.toFixed(1).replace(/\.0$/, '') : Math.round(MV.z)); if (zv.textContent !== t) zv.textContent = t;
  }
  // v31.1 지도 옆 박격포 칸: 지도 조준 거리 · 포격(설치 안 했으면 설치부터) · 조준 풀기
  let mpK = '';
  function mortarPanel() {
    const P = Mortar.panel(), box = $('mapMortar'); if (!box) return;
    if (box.hidden === P.on) box.hidden = !P.on; if (!P.on) { mpK = ''; return; }
    const k = [P.lock, P.dep, P.d, P.ammo, P.q].join('|'); if (k === mpK) return; mpK = k;
    $('mmInfo').innerHTML = P.lock ? `<b>${P.d}m</b> · 비행 ${P.t.toFixed(1)}초${P.q ? ' · <em>곧 발사</em>' : ''}` : P.dep ? `손조준 <b>${P.d}m</b> · 지도를 눌러 정밀 조준` : '지도를 눌러 포격 지점을 찍으세요';
    $('mmAmmo').textContent = `포탄 ${P.ammo}발`;
    $('mmFire').disabled = !P.ammo || (!P.lock && !P.dep); $('mmFire').textContent = P.dep ? '포격' : '설치하고 포격';
    $('mmClear').hidden = !P.lock;
  }
  function setupMapClick() {
    const cv = $('bigmap'), ptrs = new Map(); let drag = null, pinch = null;
    if (IS_TOUCH) $('mapHelp').textContent = '두 손가락으로 확대·축소, 끌어서 이동. 짧게 눌러 마커를 찍고, 같은 곳을 다시 누르면 지웁니다.';
    const frac = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, r]; };
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) {}
      ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, cx: MV.cx, cz: MV.cz, moved: false };
      else if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()], r = cv.getBoundingClientRect();
        pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z: MV.z }; if (drag) drag.moved = true;
        const mx = ((a[0] + b[0]) / 2 - r.left) / r.width, my = ((a[1] + b[1]) / 2 - r.top) / r.height; pinch.w = viewToWorld(mx, my);
      }
    });
    cv.addEventListener('pointermove', (e) => {
      if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      const r = cv.getBoundingClientRect();
      if (pinch && ptrs.size >= 2) {
        const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
        MV.z = clamp(pinch.z * d / pinch.d, 1, mapMaxZ()); const span = SIZE / MV.z;
        const mx = ((a[0] + b[0]) / 2 - r.left) / r.width, my = ((a[1] + b[1]) / 2 - r.top) / r.height;
        MV.cx = pinch.w[0] - (mx - 0.5) * span; MV.cz = pinch.w[1] - (my - 0.5) * span; clampView(); drawBig();
      } else if (drag) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (Math.hypot(dx, dy) > 6) drag.moved = true;
        if (drag.moved && MV.z > 1) { const span = SIZE / MV.z; MV.cx = drag.cx - dx / r.width * span; MV.cz = drag.cz - dy / r.height * span; clampView(); drawBig(); }
      }
    });
    const up = (e) => {
      if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId);
      if (ptrs.size < 2) pinch = null;
      if (ptrs.size === 0) {
        // 짧게 누르면 마커 찍기/지우기
        if (drag && !drag.moved && e.type === 'pointerup') {
          const [fx, fy] = frac(e), [x, z] = viewToWorld(fx, fy), near = 14 / Math.max(1, MV.z * 0.6);
          if (Dev.mapTap(x, z)) { drag = null; return; }   // 개발자 도구: 순간이동
          if (Mortar.mapTap(x, z, near * (SIZE / 700))) { drawBig(); mortarPanel(); Audio.ui(); drag = null; return; }   // v31.1 박격포를 들었으면 그 자리를 겨눔(지도 조준)
          if (G.marker && Math.hypot(G.marker.x - x, G.marker.z - z) < near * (SIZE / 700)) G.marker = null; else G.marker = { x, z };
          G.updateMarker(); drawBig(); Audio.ui();
        }
        drag = null;
      } else if (ptrs.size === 1) { const [q] = [...ptrs.values()]; drag = { x: q[0], y: q[1], cx: MV.cx, cz: MV.cz, moved: true }; }
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', (e) => { e.preventDefault(); const [fx, fy] = frac(e); zoomAt(e.deltaY < 0 ? 1.3 : 1 / 1.3, fx, fy); }, { passive: false });
    document.querySelectorAll('[data-mz]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation(); Audio.ui(); const k = b.dataset.mz;
      if (k === 'in') zoomAt(1.6, 0.5, 0.5); else if (k === 'out') zoomAt(1 / 1.6, 0.5, 0.5);
      else { const v = G.viewChar ? G.viewChar() : G.player, src = v && v.mode === 'plane' && G.plane ? G.plane.pos : v && v.pos; if (src) { if (MV.z < 2) MV.z = Math.min(4, mapMaxZ()); centerOn(src.x, src.z); drawBig(); } }
    }));
    $('mmFire').addEventListener('click', (e) => { e.stopPropagation(); Audio.ui(); Mortar.mapFire(); mpK = ''; mortarPanel(); });
    $('mmClear').addEventListener('click', (e) => { e.stopPropagation(); Audio.ui(); Mortar.clearLock(); mpK = ''; drawBig(); });
    // 지도 마커 → 팀원 이동 지시
    $('mapOrder').addEventListener('click', (e) => { e.stopPropagation(); if (G.marker && G.player) { setTeamOrder({ kind: 'move', x: G.marker.x, z: G.marker.z, y: heightAt(G.marker.x, G.marker.z) }); drawBig(); } });
    // 미니맵을 누르면 전체 지도
    $('mini').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); Audio.init(); if (G.state === 'play' && !G.paused && $('mapPanel').hidden) openMap(); });
    $('mapLegend').innerHTML = '<div><i style="background:#5aa2ff"></i>현재 안전 구역</div><div><i style="background:#fff"></i>다음 안전 구역</div><div><i style="background:#f0a43a"></i>나</div><div><i style="background:linear-gradient(90deg,#f2c94c 25%,#f2994a 25% 50%,#5ab8f0 50% 75%,#6fcf97 75%)"></i>마커·핑 (찍은 팀원 번호 색)</div><div><i style="background:#d8cfb0"></i>도로</div>';
  }

  // ---------- 인벤토리 ----------
  function btn(label, fn) { const b = h('button', '', label); b.addEventListener('click', (e) => { e.stopPropagation(); fn(); Audio.ui(); renderInventory(); }); return b; }
  function row(name, sub, acts, icon) { const r = h('div', 'irow'); if (icon) r.appendChild(icon); const n = h('div', 'nm'); n.append(name); if (sub) n.appendChild(h('small', '', sub)); r.appendChild(n); const a = h('div', 'acts'); acts.forEach(x => a.appendChild(x)); r.appendChild(a); return r; }
  function renderInventory() {
    const p = G.player; if (!p) return; const inv = p.inv;
    // 주변 아이템
    const gbox = $('invGround'); gbox.innerHTML = '';
    if (!loot.length) gbox.appendChild(h('div', 'micro', '주변에 아이템이 없습니다'));
    loot.forEach(it => { const r = row(itemLabel(it), it.box ? Crates.label(it.box) : attOnlyText(it.id), [btn('줍기', () => doPickup(p, it))], ico(it.id, it.inst && it.inst.att, wideItem(it.id) ? 'ico wide' : 'ico')); if (it._want) r.classList.add('want'); gbox.appendChild(r); });
    // 가방
    const cap = inv.capacity(), wgt = inv.weight();
    $('invCap').textContent = `${Math.round(wgt)} / ${cap}`; $('capBar').style.width = clamp(wgt / cap * 100, 0, 100) + '%';
    const ibox = $('invItems'); ibox.innerHTML = '';
    const ids = Object.keys(inv.items).sort((a, b) => ITEMS[a].type.localeCompare(ITEMS[b].type));
    if (!ids.length) ibox.appendChild(h('div', 'micro', '비어 있음'));
    for (const id of ids) {
      const d = ITEMS[id], acts = [];
      if (d.type === 'heal' || d.type === 'boost') acts.push(btn('사용', () => { useConsumable(p, id); closeInv(); }));
      if (d.type === 'att') acts.push(btn('장착', () => { if (!attachFromBag(p, id)) toast(d.only ? `장착할 수 있는 무기가 없습니다 · ${attOnlyText(id)}` : '장착할 수 있는 무기가 없습니다', 'warn'); }));
      if (d.type === 'throw') acts.push(btn(inv.throwSel === id ? '선택됨' : '선택', () => { inv.throwSel = id; }));
      acts.push(btn('1개 버리기', () => dropFromInventory(p, G.scene, { item: id, count: 1 })));
      if (inv.count(id) > 1) acts.push(btn('모두', () => dropFromInventory(p, G.scene, { item: id })));
      ibox.appendChild(row(`${d.name} ×${inv.count(id)}`, `무게 ${(d.w * inv.count(id)).toFixed(1)}` + (d.only ? ' · ' + attOnlyText(id) : ''), acts, ico(id)));   // v37.93 8배율: 장착 가능한 총
    }
    // 장비
    const gb = $('invGear'); gb.innerHTML = '';
    for (const k of ['helmet', 'vest', 'bag']) {
      const g = inv.gear[k], nm = { helmet: '헬멧', vest: '방탄조끼', bag: '가방' }[k];
      if (!g) { gb.appendChild(row(nm + ' 없음', '', [], h('span', 'ico empty'))); continue; }
      const d = ITEMS[g.id];
      gb.appendChild(row(d.name, d.dur ? `내구도 ${Math.round(g.dur / d.dur * 100)}%` : `용량 ${d.cap}`, [btn('버리기', () => { const r = dropFromInventory(p, G.scene, { gear: k }); if (r && !r.ok) toast(r.msg, 'warn'); })], ico(g.id)));
    }
    // 무기
    const wb = $('invWeapons'); wb.innerHTML = '';
    inv.weapons.forEach((w, i) => {
      const card = h('div', 'wcard' + (i === inv.cur ? ' cur' : ''));
      const top = h('div', 'top');
      if (!w) { top.append(`${i + 1}. ${i === 2 ? '보조 무기' : '주무기'} 비어 있음`); card.appendChild(top); wb.appendChild(card); return; }
      const d = ITEMS[w.id];
      top.append(`${i + 1}. ${d.name}`);
      const acts = h('div', 'acts'); acts.style.display = 'flex'; acts.style.gap = '4px';
      if (i !== inv.cur) acts.appendChild(btn('들기', () => switchWeapon(p, i)));
      acts.appendChild(btn('버리기', () => dropFromInventory(p, G.scene, { weapon: i })));
      top.appendChild(acts); card.appendChild(top);
      card.appendChild(ico(w.id, w.att, 'ico wide big'));
      card.appendChild(h("div", "micro", d.flare ? `신호탄 1발 · ${w.mag ? "장전됨" : "다 씀"} · 하늘 높이(35° 이상) 쏘면 그 자리로 BRDM 장갑차가 낙하산으로 떨어짐` : d.lob ? `60mm 박격포탄 · 장전 ${w.mag}/1 · 보유 ${inv.count(d.ammo)} · 조준점의 땅으로 ${d.rMin}~${d.rMax}m 포격 · 반경 ${d.blastR}m 폭발 · 하늘이 트인 곳에서만` : d.rocket ? `1회용 대전차 로켓 · ${w.mag ? "장전됨" : "빈 발사관"} · 직격하면 사람·차량 파괴 · 반경 ${d.blastR}m 폭발 · 보급 전용` : `${AMMO_NAMES[d.ammo]} · 탄창 ${w.mag}/${inv.magSize(w)} · 보유 ${inv.count(d.ammo)} · 피해 ${d.dmg}${d.pellets ? '×' + d.pellets : ''} · ${d.modes.map(m => modeName(w.id, m)).join('/')}${d.supply ? ' · 보급 전용' : ''}`));
      const chips = h('div', 'chips');
      for (const slot of ['scope', 'muzzle', 'mag', 'grip']) {
        if (slot === 'scope' && d.fixedScope) { const c = h('button', 'chip'); c.disabled = true; c.title = '총에 붙어 있어 뗄 수 없음'; c.append(d.fixedScope.name); chips.appendChild(c); continue; }
        const a = w.att[slot], c = h('button', 'chip' + (a ? '' : ' empty'));
        if (a) c.appendChild(ico(a, null, 'ico xs'));
        c.append(a ? ITEMS[a].name + ' ✕' : { scope: '조준경', muzzle: '총구', mag: '탄창', grip: '손잡이' }[slot]);
        if (a) c.addEventListener('click', () => { dropFromInventory(p, G.scene, { att: { w: i, slot } }); renderInventory(); });
        chips.appendChild(c);
      }
      card.appendChild(chips); wb.appendChild(card);
    });
    // v22 근접 무기 (하나만)
    const mc = h('div', 'wcard melee' + (inv.melee && inv.cur < 0 ? ' cur' : '')), mt = h('div', 'top');
    if (!inv.melee) { mt.append('4. 근접 무기 비어 있음'); mc.appendChild(mt); wb.appendChild(mc); return; }
    const md = ITEMS[inv.melee]; mt.append(`4. ${md.name}`);
    const ma = h('div', 'acts'); ma.style.display = 'flex'; ma.style.gap = '4px';
    if (inv.cur >= 0) ma.appendChild(btn('들기', () => drawMelee(p, true)));
    ma.appendChild(btn('버리기', () => dropFromInventory(p, G.scene, { melee: true })));
    mt.appendChild(ma); mc.appendChild(mt); mc.appendChild(meleeIco(p, inv.melee, 'ico wide big'));
    mc.appendChild(h('div', 'micro', `근접 무기 · 피해 ${md.dmg} (머리 1.5배) · 거리 ${md.reach}m · ${{ stab: '찌르기', slash: '베기 (이어 휘두르면 되베기)', bash: '크게 휘두르기', chop: '내려찍기' }[md.style]} · 하나만 들 수 있음`));
    wb.appendChild(mc);
  }
  function refreshInventory() { if (!$('invPanel').hidden) renderInventory(); }
  function openInv() { if (!G.player || G.player.mode !== 'ground') return; $('invPanel').hidden = false; releaseLock(); renderInventory(); Audio.ui(); }
  function closeInv() { $('invPanel').hidden = true; Audio.ui(); }
  function openMap() {
    $('mapPanel').hidden = false; releaseLock();
    // 확대해 둔 상태면 내 위치(관전 중이면 팀원)를 가운데로
    const v = G.viewChar ? G.viewChar() : G.player; if (MV.z > 1 && v && v.mode !== 'plane') centerOn(v.pos.x, v.pos.z);
    requestAnimationFrame(drawBig); Audio.ui();
  }
  function closeMap() { $('mapPanel').hidden = true; Audio.ui(); }

  // ---------- 설정 ---------- (v29.2: 10_settings.js SetUI 로 옮김)
  function renderSettings() { SetUI.render(); }

  // ---------- 조준경 화면 ----------
  //  v37.93 배율 조준경 = 접안부 그림자 판(#scopeCv · 화면보다 사방 m 만큼 크게 그려서 어긋나도 빈틈 없음) + 그 아래 조준선(#scopeRet · 늘 화면 가운데)
  //   판은 숨 흔들림 · 걸음 · 반동 · 조준 들어갈 때 살짝 어긋나 그림자 테가 한쪽으로 몰림 (눈이 조준경 바로 뒤에서 벗어날 때처럼) — 탄은 늘 조준선 가운데
  //   조준선 크기·굵기는 렌즈 반지름 R 비례 → 폰 가로(높이 412)와 PC(720~1440)에서 같은 모양
  const SCOPE_VIEW = { x2: { r: 0.47, tint: 'rgba(140,190,255,0.035)' }, x3: { r: 0.45, tint: 'rgba(255,196,120,0.04)' }, x4: { r: 0.43, tint: 'rgba(255,176,110,0.04)' }, x6: { r: 0.41, tint: 'rgba(120,230,170,0.035)' }, x8: { r: 0.4, tint: 'rgba(255,214,140,0.045)' }, w94: { r: 0.44, tint: 'rgba(255,220,170,0.05)' } };
  let scopeKey = '', reticleKey = '';
  function drawScope(key) {
    const cv = $('scopeCv'), dpr = Math.min(2, window.devicePixelRatio || 1), W = window.innerWidth, H = window.innerHeight, u = Math.min(W, H), m = Math.round(u * 0.14);
    const CW = W + m * 2, CH = H + m * 2, V = SCOPE_VIEW[key] || SCOPE_VIEW.x4, R = u * V.r, cx = CW / 2, cy = CH / 2;
    cv.width = Math.round(CW * dpr); cv.height = Math.round(CH * dpr); cv.style.width = CW + 'px'; cv.style.height = CH + 'px'; cv.style.left = cv.style.top = -m + 'px';
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, CW, CH);
    // 접안부: 바깥은 검게 · 렌즈 둘레는 경통 안쪽 금속(짙은 회색 → 검정) · 왼쪽 위로 가는 빛 테 · 바깥 고무 테 자국
    c.fillStyle = '#000'; c.fillRect(0, 0, CW, CH);
    const rim = c.createRadialGradient(cx, cy, R * 0.98, cx, cy, R * 1.24); rim.addColorStop(0, '#2b2e33'); rim.addColorStop(0.16, '#15171a'); rim.addColorStop(0.6, '#07080a'); rim.addColorStop(1, '#000');
    c.fillStyle = rim; c.beginPath(); c.arc(cx, cy, R * 1.24, 0, TAU); c.fill();
    const hl = c.createLinearGradient(cx - R, cy - R, cx + R * 0.2, cy + R * 0.2); hl.addColorStop(0, 'rgba(200,208,222,0.34)'); hl.addColorStop(1, 'rgba(200,208,222,0)');
    c.lineCap = 'round'; c.strokeStyle = hl; c.lineWidth = Math.max(1.5, R * 0.012); c.beginPath(); c.arc(cx, cy, R * 1.045, Math.PI * 0.92, Math.PI * 1.62); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.045)'; c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, R * 1.15, 0, TAU); c.stroke();
    c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill(); c.restore();
    // 렌즈 안: 가장자리 어둡게(비네팅) · 조준경마다 코팅 색 · 가장자리 색 번짐(안 청 · 밖 주황) · 유리 반사 한 줄기
    c.save(); c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.clip();
    const vg = c.createRadialGradient(cx, cy, R * 0.6, cx, cy, R); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(0.68, 'rgba(0,0,0,0.2)'); vg.addColorStop(0.92, 'rgba(0,0,0,0.72)'); vg.addColorStop(1, 'rgba(0,0,0,0.97)');
    c.fillStyle = vg; c.fillRect(cx - R, cy - R, R * 2, R * 2); c.fillStyle = V.tint; c.fillRect(cx - R, cy - R, R * 2, R * 2);
    c.lineWidth = Math.max(1.5, R * 0.011); c.strokeStyle = 'rgba(70,130,255,0.17)'; c.beginPath(); c.arc(cx, cy, R * 0.952, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(255,140,60,0.12)'; c.beginPath(); c.arc(cx, cy, R * 0.974, 0, TAU); c.stroke();
    const gl = c.createLinearGradient(cx - R * 0.85, cy - R * 0.85, cx, cy - R * 0.1); gl.addColorStop(0, 'rgba(255,255,255,0.09)'); gl.addColorStop(0.55, 'rgba(255,255,255,0.02)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gl; c.beginPath(); c.ellipse(cx - R * 0.34, cy - R * 0.42, R * 0.56, R * 0.24, -0.62, 0, TAU); c.fill();
    c.restore();
    drawRet(key, R);
  }
  // 조준선 그림 — 검은 선(ink) + 빛나는 붉은 부분(lit) · E = 렌즈 밖까지(판이 어긋나도 끝이 보이지 않게)
  const ARMS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const RETICLES = {
    // 2배: 굵은 기둥 → 가는 십자(위는 비움) · 붉은 원 + 점 (가까운 거리 빠른 조준)
    x2({ c, cx, cy, R, k, E, L, lit }) {
      L(cx - E, cy, cx - R * 0.68, cy, 3.4 * k); L(cx + R * 0.68, cy, cx + E, cy, 3.4 * k); L(cx, cy + R * 0.68, cx, cy + E, 3.4 * k);
      L(cx - R * 0.68, cy, cx - R * 0.2, cy, 1.2 * k); L(cx + R * 0.2, cy, cx + R * 0.68, cy, 1.2 * k); L(cx, cy + R * 0.2, cx, cy + R * 0.68, 1.6 * k);
      lit(() => { c.lineWidth = 1.8 * k; c.beginPath(); c.arc(cx, cy, R * 0.15, 0, TAU); c.stroke(); c.beginPath(); c.arc(cx, cy, 2.3 * k, 0, TAU); c.fill(); });
    },
    // 3배: 붉은 말굽(아래가 트임) + 가운데 점 · 아래로 낙차 점·눈금(4·5·6·8 백 m)
    x3({ c, cx, cy, R, k, E, L, D, T, lit }) {
      L(cx - E, cy, cx - R * 0.62, cy, 3.6 * k); L(cx + R * 0.62, cy, cx + E, cy, 3.6 * k); L(cx, cy + R * 0.62, cx, cy + E, 3.6 * k);
      L(cx - R * 0.62, cy, cx - R * 0.13, cy, 1.1 * k); L(cx + R * 0.13, cy, cx + R * 0.62, cy, 1.1 * k); L(cx, cy + R * 0.11, cx, cy + R * 0.62, 1 * k);
      [[0.17, '4'], [0.26, '5'], [0.36, '6'], [0.48, '8']].forEach(([f, n], i) => { const w = R * (0.05 - i * 0.008); L(cx - w, cy + R * f, cx + w, cy + R * f, 1.2 * k); D(cx, cy + R * f, 1.8 * k); T(n, cx + w + 5 * k, cy + R * f, 'left'); });
      lit(() => { c.lineWidth = 2.3 * k; c.beginPath(); c.arc(cx, cy, R * 0.075, Math.PI * 0.5 + 0.6, Math.PI * 2.5 - 0.6); c.stroke(); c.beginPath(); c.arc(cx, cy, 2 * k, 0, TAU); c.fill(); });
    },
    // 4배: 빛나는 쐐기(광섬유 주황) · 굵은 옆 기둥 · 아래 낙차 사다리(3·4·5·6·8 백 m, 멀수록 좁고 촘촘)
    x4({ c, cx, cy, R, k, E, L, T, lit }) {
      L(cx - E, cy, cx - R * 0.55, cy, 4 * k); L(cx + R * 0.55, cy, cx + E, cy, 4 * k); L(cx, cy + R * 0.66, cx, cy + E, 4 * k);
      L(cx - R * 0.55, cy, cx - R * 0.09, cy, 1.1 * k); L(cx + R * 0.09, cy, cx + R * 0.55, cy, 1.1 * k); L(cx, cy + R * 0.075, cx, cy + R * 0.66, 1.2 * k);
      [[0.12, 0.075, '3'], [0.19, 0.062, '4'], [0.27, 0.05, '5'], [0.36, 0.04, '6'], [0.5, 0.028, '8']].forEach(([f, w, n]) => { L(cx - R * w, cy + R * f, cx + R * w, cy + R * f, 1.3 * k); T(n, cx - R * w - 5 * k, cy + R * f, 'right'); });
      lit(() => { c.lineWidth = 2.7 * k; c.lineJoin = 'miter'; c.beginPath(); c.moveTo(cx - R * 0.045, cy + R * 0.052); c.lineTo(cx, cy); c.lineTo(cx + R * 0.045, cy + R * 0.052); c.stroke(); c.lineWidth = 1.4 * k; c.beginPath(); c.moveTo(cx, cy + R * 0.012); c.lineTo(cx, cy + R * 0.05); c.stroke(); }, '#ff5a22');
    },
    // 6배: 밀 도트 듀플렉스 — 굵은 기둥 · 가는 십자 · 팔마다 점 5개(끝 점은 조금 크게) · 가운데 붉은 점
    x6({ c, cx, cy, R, k, E, L, D, lit }) {
      for (const [dx, dy] of ARMS) {
        L(cx + dx * E, cy + dy * E, cx + dx * R * 0.46, cy + dy * R * 0.46, 4.4 * k); L(cx + dx * R * 0.46, cy + dy * R * 0.46, cx + dx * R * 0.012, cy + dy * R * 0.012, 1 * k);
        for (let i = 1; i <= 5; i++) D(cx + dx * R * 0.077 * i, cy + dy * R * 0.077 * i, (i === 5 ? 2.2 : 1.6) * k);
      }
      lit(() => { c.beginPath(); c.arc(cx, cy, 2 * k, 0, TAU); c.fill(); });
    },
    // 8배 (새로): 정밀 트리 — 가는 십자에 0.04R 눈금(5칸마다 길게 + 숫자) · 아래로 줄마다 점이 늘어나는 바람·낙차 트리 · 떠 있는 붉은 점 + 가는 고리
    x8({ c, cx, cy, R, k, E, L, D, T, lit }) {
      for (const [dx, dy] of ARMS) {
        L(cx + dx * E, cy + dy * E, cx + dx * R * 0.62, cy + dy * R * 0.62, 4 * k); L(cx + dx * R * 0.62, cy + dy * R * 0.62, cx + dx * R * 0.024, cy + dy * R * 0.024, 0.9 * k);
        for (let i = 1; i <= 14; i++) {
          if (dy < 0 && i > 6) break;
          const h = R * (i % 5 ? 0.011 : 0.026), x = cx + dx * R * 0.04 * i, y = cy + dy * R * 0.04 * i; L(x - dy * h, y - dx * h, x + dy * h, y + dx * h, (i % 5 ? 0.8 : 1.1) * k);
          if (!(i % 5) && dx > 0) T(String(i), x, y - R * 0.045, 'center'); else if (!(i % 5) && dy > 0) T(String(i), x + R * 0.04, y, 'left');
        }
      }
      for (let j = 1; j <= 6; j++) for (let i = 1; i <= j; i++) for (const s of [-1, 1]) D(cx + s * R * 0.04 * i, cy + R * 0.08 * j, 1.15 * k);
      lit(() => { c.beginPath(); c.arc(cx, cy, 1.8 * k, 0, TAU); c.fill(); c.globalAlpha = 0.8; c.lineWidth = 1.1 * k; c.beginPath(); c.arc(cx, cy, R * 0.022, 0, TAU); c.stroke(); }, '#ff3328');
    },
    // Win94 고전 듀플렉스: 바깥 굵은 기둥 + 가운데 가는 십자 (빛나는 점 없음)
    w94({ cx, cy, R, k, E, L }) { for (const [dx, dy] of ARMS) { L(cx + dx * E, cy + dy * E, cx + dx * R * 0.3, cy + dy * R * 0.3, 5 * k); L(cx + dx * R * 0.3, cy + dy * R * 0.3, cx, cy, 1.1 * k); } },
  };
  function drawRet(key, R) {
    const cv = $('scopeRet'), dpr = Math.min(2, window.devicePixelRatio || 1), S = Math.ceil(R * 2.5);
    cv.width = cv.height = Math.round(S * dpr); cv.style.width = cv.style.height = S + 'px';
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, S, S);
    const ink = 'rgba(5,5,6,0.94)', cx = S / 2, cy = S / 2, k = Math.max(0.75, R / 300), E = R * 1.2; c.lineCap = 'butt';
    const L = (x0, y0, x1, y1, w) => { c.strokeStyle = ink; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
    const D = (x, y, r) => { c.fillStyle = ink; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
    const T = (s, x, y, al) => { c.fillStyle = ink; c.font = '600 ' + Math.round(11 * k) + 'px "Saira Condensed", Arial, sans-serif'; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(s, x, y); };
    const lit = (fn, col) => { c.save(); c.shadowColor = 'rgba(255,46,26,0.9)'; c.shadowBlur = 6 * k; c.strokeStyle = c.fillStyle = col || '#ff3b2f'; fn(); c.restore(); };
    (RETICLES[key] || RETICLES.x4)({ c, cx, cy, R, k, E, L, D, T, lit });
  }
  // 판 어긋남(매 프레임): 숨 흔들림 · 걸음 · 반동 · 조준 들어가는 중(아래에서 올라오며 테가 좁아짐) — 화면 짧은 변의 4.5% 까지
  function scopeDrift(sc, p, k) {
    const u = Math.min(innerWidth, innerHeight), sp = clamp((p.anim.speed || 0) / 5, 0, 1), t = Cam.swayT, lim = u * 0.045;
    const ox = clamp((Cam.swayX * 6 + Math.sin(t * 6.6) * sp * 0.012) * u, -lim, lim);
    const oy = clamp((-Cam.swayY * 6 + Math.abs(Math.cos(t * 6.6)) * sp * 0.016 + Cam.recoilP * 2.2 + (1 - k) * 0.06) * u, -lim, lim + u * 0.03);
    setSt(sc, 'transform', 'translate(' + ox.toFixed(1) + 'px,' + oy.toFixed(1) + 'px) scale(' + (1 + (1 - k) * 0.1 + Math.min(0.04, Cam.recoilP * 3)).toFixed(3) + ')');
  }
  // 레드닷 · 홀로 (#reticle · 화면 높이 비례): 레드닷 = 또렷한 점 하나(번짐 + 뜨거운 가운데) · 홀로 = 원 + 위·옆 안쪽 눈금 + 아래 낙차 점 + 가운데 점, 홀로그램 잔 알갱이
  function drawDot(key) {
    const cv = $('reticle'), dpr = Math.min(2, window.devicePixelRatio || 1), H = window.innerHeight, S = Math.round(Math.max(110, H * 0.2));
    cv.width = cv.height = Math.round(S * dpr); cv.style.width = cv.style.height = S + 'px';
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, S, S);
    const x = S / 2, y = S / 2, k = Math.max(0.8, H / 720);
    if (key === 'reddot') {
      const r = 2.5 * k, bl = c.createRadialGradient(x, y, 0, x, y, r * 4.5); bl.addColorStop(0, 'rgba(255,70,40,0.5)'); bl.addColorStop(0.35, 'rgba(255,40,25,0.16)'); bl.addColorStop(1, 'rgba(255,30,20,0)');
      c.fillStyle = bl; c.beginPath(); c.arc(x, y, r * 4.5, 0, TAU); c.fill();
      c.shadowColor = 'rgba(255,40,25,0.95)'; c.shadowBlur = 4 * k; c.fillStyle = '#ff2b1c'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      c.shadowBlur = 0; c.fillStyle = 'rgba(255,214,190,0.95)'; c.beginPath(); c.arc(x, y, r * 0.42, 0, TAU); c.fill();
      return;
    }
    const R = Math.max(18, H * 0.036), rnd = mulberry32(4117);
    c.fillStyle = 'rgba(255,70,50,0.18)'; for (let i = 0; i < 160; i++) { const a = rnd() * TAU, d = R * (0.82 + rnd() * 0.36); c.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, 0.9 * k, 0.9 * k); }
    c.shadowColor = 'rgba(255,50,30,0.9)'; c.shadowBlur = 5 * k; c.strokeStyle = c.fillStyle = '#ff3d2e'; c.lineWidth = 1.7 * k; c.lineCap = 'round';
    c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1]]) { c.beginPath(); c.moveTo(x + dx * R, y + dy * R); c.lineTo(x + dx * R * 0.76, y + dy * R * 0.76); c.stroke(); }
    c.beginPath(); c.arc(x, y + R * 0.55, 1.5 * k, 0, TAU); c.fill(); c.beginPath(); c.arc(x, y, 1.9 * k, 0, TAU); c.fill();
  }

  // ---------- 로비 ----------
  // 파티: 방장만 공통 설정(모드·팀 구성·시간대·난이도)을 바꾼다. 팀 구성은 파티 인원보다 작은 것을 고를 수 없다
  const PARTY_KEYS = ['mode', 'squad', 'time', 'difficulty'];
  function seg(id, options, key, after) {
    const box = $(id); box.innerHTML = '';
    const L = Party.lockInfo();
    for (const [v, l] of options) {
      const small = key === 'squad' && L && TEAM_MODES[v] && TEAM_MODES[v].size < L.size;
      const b = h('button', (SETTINGS[key] === v ? 'on' : '') + (small || (L && !L.leader && PARTY_KEYS.includes(key)) ? ' lock' : ''), l); b.type = 'button';
      b.addEventListener('click', (e) => {
        e.preventDefault(); Audio.init(); Audio.ui();
        if (L && !L.leader && PARTY_KEYS.includes(key)) { showLobbyNote('파티 설정은 방장만 바꿀 수 있습니다'); return; }
        if (small) { showLobbyNote(`파티가 ${L.size}명이라 ${TEAM_MODES[v].name}를 고를 수 없습니다`); return; }
        SETTINGS[key] = v; saveSettings(); renderLobby(); after && after(); if (L) Party.settingsChanged();
      });
      box.appendChild(b);
    }
  }
  // ---------- 창고: 슬롯별 스킨 장착 ----------
  //  보유 = 기본 스킨 + STATS.skins(나중에 얻는 스킨 id 목록). 선택 슬롯(모자·장갑)은 '없음'도 고를 수 있다
  let whCat = 'all';
  const hexs = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0').slice(-6);
  const SKIN_ICON = {
    top: (c) => `<path d="M8 3 3 6l2 4 2-1v12h10V9l2 1 2-4-5-3c-.6 1.5-2.2 2.4-4 2.4S8.6 4.5 8 3z" fill="${c}" stroke="rgba(0,0,0,.45)" stroke-width="0.8"/>`,
    bottom: (c) => `<path d="M6 3h12l1.2 18h-5L12 10l-2.2 11h-5z" fill="${c}" stroke="rgba(0,0,0,.45)" stroke-width="0.8"/><path d="M6 5.5h12" stroke="rgba(0,0,0,.5)" stroke-width="1.6"/>`,
    shoes: (c, k) => `<path d="M6 3h7v10l5 2.4c1.3.6 2 1.7 2 3V20H5z" fill="${c}" stroke="rgba(0,0,0,.45)" stroke-width="0.8"/><path d="M5 20h15v1.6H5z" fill="${k || '#222'}"/><path d="M9 6h4M9 8.5h4M9 11h4" stroke="rgba(0,0,0,.45)" stroke-width="0.9"/>`,
    hat: (c) => `<path d="M4 15c0-5 3.6-8 8-8s8 3 8 8z" fill="${c}" stroke="rgba(0,0,0,.45)" stroke-width="0.8"/><path d="M3 16h15l3 2H3z" fill="${c}" stroke="rgba(0,0,0,.45)" stroke-width="0.8"/>`,
    gloves: (c) => `<path d="M7 21v-8L5 9.5 6.5 8 9 11V4h2v6h1V3h2v7h1V4h2v9c0 4-2 8-6 8z" fill="${c}" stroke="rgba(0,0,0,.45)" stroke-width="0.8"/>`,
    chute: (c, k) => `<path d="M2 10c3-5.5 17-5.5 20 0l-1 1.2H3z" fill="${c}" stroke="rgba(0,0,0,.45)" stroke-width="0.8"/><path d="M8 5.6 7 11M16 5.6l1 5.4M12 4.8v6.4" stroke="${k || '#555'}" stroke-width="1.6"/><path d="M4 11.5l7.4 8.5M20 11.5l-7.4 8.5M12 11.5V20" stroke="#bbb" stroke-width="0.6"/><circle cx="12" cy="20.5" r="1.2" fill="#ddd"/>`,
    none: () => `<circle cx="12" cy="12" r="7.5" fill="none" stroke="#777" stroke-width="1.4" stroke-dasharray="3 2"/><path d="M7 17 17 7" stroke="#777" stroke-width="1.4"/>`,
    // v23 헬멧·가방 (창고·상점은 3D 썸네일을 쓰고, 이것은 그림이 없을 때 대신)
    helmet: (c, k) => `<path d="M4 15.5c0-6 3.6-10 8.4-10S20.6 9.5 20.6 15.5z" fill="${c}" stroke="rgba(0,0,0,.45)" stroke-width="0.8"/><path d="M3.4 15.5h17.8v2H3.4z" fill="${k || '#333'}"/><path d="M8 18.8 6.5 22M16.6 18.8l1.5 3.2" stroke="${k || '#333'}" stroke-width="1.2"/>`,
    pack: (c, k) => `<path d="M6.5 7.5c0-2.6 2.4-4.5 5.5-4.5s5.5 1.9 5.5 4.5V20a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 20z" fill="${c}" stroke="rgba(0,0,0,.45)" stroke-width="0.8"/><path d="M8.5 13.5h7v5.5h-7z" fill="${k || 'rgba(0,0,0,.25)'}"/><path d="M9.5 5.5h5" stroke="rgba(0,0,0,.5)" stroke-width="1.2"/>`,
  };
  // v23 근접 무기 4칸 (창고·상점은 3D 썸네일을 쓰고, 이것은 그림이 없을 때 대신 — 칼 실루엣)
  for (const sl of ['m_knife', 'm_machete', 'm_pan', 'm_crowbar']) SKIN_ICON[sl] = (c) => `<path d="M4 20l3-3 2 2-3 3zM8.5 15.5 18 4.5c1-1 2.5-.5 2 1L10.5 17.5z" fill="${c && c[0] === '#' ? c : '#c9cdd1'}" stroke="rgba(0,0,0,.45)" stroke-width="0.8"/>`;
  function ownedSkins() { return Eco.ownedSkins(); }
  function equipSkin(slot, id) {
    const eq = Body.normEquip(SETTINGS.look); eq[slot] = id; SETTINGS.look = eq; saveSettings();
    Lobby.setLook(SETTINGS.look); renderWarehouse(); showcase(); Audio.init(); Audio.ui();   // 근접 무기 진열대도 바로 새 모양으로
  }
  // 무늬 옷은 SVG 패턴(index.html의 pt-*)으로 칠한다
  const skinFill = (S) => (S.ico ? `url(#${S.ico})` : hexs(S.color !== undefined ? S.color : (S.colors ? S.colors[0] : 0x888888)));
  // v42.9 차량 도색 바 (#vpDock): 창고 › 차량에서 진열한 차 바로 아래 — 첫 줄 색상 · 무늬, 둘째 줄 고급 도색, 견본을 누르면 바로 적용 (예전엔 차 목록 위 판이라 차를 고를 자리를 가렸음)
  //  이름은 위 한 줄에만 (고른 것 · 마우스를 올리면 그것) · 사지 않은 고급 도색(자물쇠)은 누르면 차에서 미리 보고 그 줄에서 구매 — 미리 보기 { skin, fx } · 구매 단추 두 번 누르기(arm)
  let whPaintPrev = null, whPaintArm = null, whPaintArmT = 0;
  const PAT_CSS = (id, b) => ({
    stripes: `linear-gradient(90deg, ${b} 0 27%, #b3121a 27% 30%, #0d0e10 30% 44%, ${b} 44% 56%, #0d0e10 56% 70%, #b3121a 70% 73%, ${b} 73%)`,
    strike: `linear-gradient(165deg, ${b} 0 42%, #b3121a 42% 46%, #0d0e10 46% 72%, ${b} 72%)`,
    two: `linear-gradient(180deg, #0d0e10 0 44%, #d8b86c 44% 49%, ${b} 49%)`,
    fade: `linear-gradient(90deg, ${b} 0 25%, #050506)`,
    carbon: `repeating-linear-gradient(45deg, #15171b 0 3px, #2f333a 3px 6px)`,
    pin: `linear-gradient(180deg, ${b} 0 47%, #e2c27a 47% 53%, ${b} 53%)`,
  }[id] || b);
  const paintSkin = () => { const id = lobbyTab === 'custom' && whCat === 'veh' && whVeh !== 'plane' && !Eco.vrand(whVeh) ? Eco.vlook()[whVeh] : null; return id && VehPaint.has(id) ? id : null; };   // 랜덤 · 수송기 · 도색 없는 차는 바를 숨김
  function paintDock() {
    const D = $('vpDock'); if (!D) return;
    const skin = paintSkin(); D.hidden = !skin; D.parentElement.classList.toggle('vp-on', !!skin);
    { const N = $('whNote'); if (N) N.textContent = skin ? '색과 무늬는 오른쪽 차 아래에서 바로 바꿉니다.' : '장착하면 바로 오른쪽 화면과 경기 · 파티원 화면에 적용됩니다.'; }
    if (!skin || (whPaintPrev && whPaintPrev.skin !== skin)) { whPaintPrev = null; whPaintArm = null; clearTimeout(whPaintArmT); }
    if (!skin) { D.innerHTML = ''; return; }
    const fk = D.contains(document.activeElement) ? document.activeElement.dataset.k : null, sx = [...D.querySelectorAll('.vp-dots')].map((e) => e.scrollLeft);   // 다시 그려도 키보드 자리 · 옆으로 민 자리 그대로
    const V = VSKINS[skin], C = VehPaint.colorsOf(skin), cur = Eco.paintOf(skin) || { c: 0, fx: null, p: null }, prev = whPaintPrev ? whPaintPrev.fx : null, fx = prev || cur.fx;
    const won = (n) => Math.floor(n).toLocaleString('ko-KR'), base = VehPaint.swatch(fx ? VehPaint.FX[fx].col : C[cur.c][1]);
    const redo = () => { paintDock(); showcase(); Audio.init(); Audio.ui(); };
    D.innerHTML = ''; const box = h('div', 'vp-box' + (prev ? ' buy' : '')), top = h('div', 'vp-top'), nm = h('b'), sm = h('small'), tx = h('span', 'vp-nm'); tx.append(nm, sm); top.appendChild(tx); box.appendChild(top); D.appendChild(box);
    const say = (n, s) => { nm.textContent = n; sm.textContent = s || ''; };
    const now = () => (prev ? say(`${VehPaint.FX[prev].name} 미리 보기`, `달릴 때: ${VehPaint.FX[prev].run}`) : say(cur.fx ? VehPaint.FX[cur.fx].name : C[cur.c][0], [cur.p && VehPaint.PAT[cur.p].name, cur.fx && `달릴 때: ${VehPaint.FX[cur.fx].run}`].filter(Boolean).join(' · ')));
    now(); tx.setAttribute('role', 'status');
    if (prev) {   // 사지 않은 고급 도색: 차에서 미리 보고, 사면 바로 입힘 (구매는 두 번 누르기 — 상점과 같게)
      const F = VehPaint.FX[prev], armed = whPaintArm === prev, by = h('button', 'vp-buy' + (armed ? ' armed' : ''), armed ? `한 번 더 누르면 구매 · ${won(F.price)}` : `구매 · ${GOLD_NAME} ${won(F.price)}`), cx = h('button', 'vp-x', '✕');
      by.type = cx.type = 'button'; by.dataset.k = 'buy'; by.title = `${F.desc}. 달릴 때: ${F.run}. ${GOLD_NAME} ${won(F.price)} — 한 번 사면 도색할 수 있는 모든 차에서 씁니다`; cx.title = '미리 보기 닫기'; cx.setAttribute('aria-label', '미리 보기 닫기');
      by.addEventListener('click', () => {
        Audio.init();
        if (Eco.gold < F.price) { showLobbyNote(`${GOLD_NAME}이(가) 부족합니다 — 필요 ${won(F.price)}, 보유 ${won(Eco.gold)} (골드 이벤트 · 미션 · 경기로 모을 수 있습니다)`); return; }
        if (whPaintArm !== prev) { whPaintArm = prev; clearTimeout(whPaintArmT); whPaintArmT = setTimeout(() => { if (whPaintArm) { whPaintArm = null; paintDock(); } }, 3500); Audio.ui(); paintDock(); return; }
        whPaintArm = null; clearTimeout(whPaintArmT);
        const r = Eco.buyPaint(prev); if (r.err) { showLobbyNote(r.err); paintDock(); return; }
        Eco.setPaint(skin, { c: cur.c, fx: prev, p: cur.p }); whPaintPrev = null;
        showLobbyNote(`「${F.name}」 도색을 샀습니다 — ${V.name}에 바로 입혔습니다`); redo();
      });
      cx.addEventListener('click', () => { whPaintPrev = null; whPaintArm = null; redo(); });
      top.append(by, cx);
    }
    const row = () => { const r = h('div', 'vp-row'); box.appendChild(r); return r; };
    const grp = (r, label, cls) => { const d = h('div', 'vp-dots ' + cls); d.setAttribute('role', 'group'); d.setAttribute('aria-label', label); r.append(h('span', 'vp-k', label), d); return d; };
    const dot = (to, k, on, sw, name, sub, fn, cls = '', tip = sub) => {
      const b = h('button', 'vp-dot' + (on ? ' on' : '') + cls), i = h('i'); b.type = 'button'; b.dataset.k = k; b.title = tip ? `${name} — ${tip}` : name; b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (sw) i.style.background = sw; b.appendChild(i); b.addEventListener('click', fn); to.appendChild(b);
      b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !prev) say(name, sub); }); b.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') now(); });
    };
    const met = (hex) => { const c = VehPaint.swatch(hex); return `linear-gradient(135deg, #fff 0%, ${c} 38%, #3a3d42 62%, ${c} 82%, #fff 100%)`; };   // 금속 색(실버 · 샴페인): 반사 띠
    const r1 = row(), rc = grp(r1, '색상', 'c'), rp = grp(r1, '무늬', 'p'), rf = grp(row(), '고급', 'f'); rf.setAttribute('aria-label', '고급 도색');
    C.forEach(([n, hex, mo], i) => dot(rc, 'c' + i, !fx && cur.c === i, mo ? met(hex) : VehPaint.swatch(hex), n, i === 0 ? '기본 색' : mo ? '메탈릭' : '', () => { whPaintPrev = null; whPaintArm = null; Eco.setPaint(skin, { c: i, fx: null, p: cur.p }); redo(); }));
    const pat = (p) => () => { Eco.setPaint(skin, { c: cur.c, fx: cur.fx, p }); redo(); };   // 고급 도색을 미리 보는 중에도 무늬를 바꿔 볼 수 있음
    dot(rp, 'p0', !cur.p, '', '무늬 없음', '', pat(null), ' pat none');
    for (const id of VehPaint.PAT_IDS) dot(rp, id, cur.p === id, PAT_CSS(id, base), VehPaint.PAT[id].name, VehPaint.PAT[id].desc, pat(id), ' pat');
    for (const id of VehPaint.FX_IDS) {
      const F = VehPaint.FX[id], own = Eco.ownsPaint(id), cost = `${GOLD_NAME} ${won(F.price)}`;
      dot(rf, id, fx === id, VehPaint.fxCss(id), F.name, own ? F.live : `${F.live} · ${cost}`, () => { whPaintArm = null; if (own) { whPaintPrev = null; Eco.setPaint(skin, { c: cur.c, fx: id, p: cur.p }); } else whPaintPrev = { skin, fx: id }; redo(); }, own ? ' fx' : ' fx lock', `${F.desc} · 달릴 때: ${F.run}${own ? '' : ` · ${cost}`}`);
    }
    [...D.querySelectorAll('.vp-dots')].forEach((e, i) => { if (sx[i]) e.scrollLeft = sx[i]; });
    if (fk) { const e = D.querySelector(`[data-k="${fk}"]`) || D.querySelector('.vp-dot.on'); if (e) e.focus({ preventScroll: true }); }
  }
  let whVeh = 'sedan', whGun = null, whLv = 3, whMel = 'm_knife';   // whLv: 헬멧·가방 탭에서 미리 볼 레벨 · whMel: 근접 무기 탭에서 고른 무기 (v23)
  const whIt = { throw: 't_frag', heal: 'h_bandage' };   // v26 투척·회복 탭에서 고른 아이템
  // v29.1 레일 묶음마다 마지막으로 본 분류 · 공방소 작은 탭(whEvoPick: 이번에 직접 골랐는지) · 목록 위치 열쇠 · 얻는 방법에서 강조할 재료
  let whWear = 'all', whGear = 'helmet', whEvo = 'up', whEvoPick = false, whKey = '', whFocus = null;
  const WH_WEAR = ['hat', 'top', 'bottom', 'shoes', 'gloves', 'chute'];
  const whGroup = (c) => (c === 'all' || WH_WEAR.includes(c) ? 'wear' : c === 'helmet' || c === 'pack' ? 'gear' : c);
  // 분류 레일: [묶음, 이름, 풍선 도움말] (공방소는 EvoLab 이 있을 때 맨 끝에)
  const WH_RAIL = [['look', '외형', '외형 — 성별 · 지역 · 피부색 · 이목구비 · 머리 모양 (초대규모 1부 · 사실 얼굴)'], ['wear', '의상', '의상 — 모자 · 상의 · 하의 · 신발 · 장갑 · 낙하산'], ['gear', '장비', '장비 — 헬멧 · 가방 스킨 (경기에서 주운 모든 레벨에 적용)'], ['melee', '근접', '근접 무기 스킨 — 식칼 · 마체테 · 프라이팬 · 쇠지렛대'],
    ['throw', '투척', '투척 무기 스킨 — 수류탄 · 연막탄 · 화염병 · 섬광탄 …'], ['heal', '회복', '회복 아이템 스킨 — 붕대 · 구급상자 · 의료 키트 · 에너지 드링크 · 진통제'], ['gun', '총기', '총기 스킨'], ['veh', '차량', '차량 스킨']];
  // 레일 아이콘 (선 그림 · currentColor) — 공방소는 에보 코어(Evo.ico)
  const WH_SVG = {
    look: '<path d="M12 3.2c-3.7 0-6.2 2.9-6.2 6.9 0 4.6 2.7 8.7 6.2 8.7s6.2-4.1 6.2-8.7c0-4-2.5-6.9-6.2-6.9z"/><path d="M9.4 10.6h.01M14.6 10.6h.01M10.2 14.6c1.1.8 2.5.8 3.6 0M5.9 9c1.6-1.4 3.6-2.6 6.4-2.6 2.5 0 4.5 1 5.9 2.6"/>',
    wear: '<path d="M8 3 3 6l2 4 2-1v12h10V9l2 1 2-4-5-3c-.6 1.5-2.2 2.4-4 2.4S8.6 4.5 8 3z"/>',
    gear: '<path d="M4 15.5c0-6 3.6-10 8.4-10s8.2 4 8.2 10z"/><path d="M3.4 15.5h17.8v2H3.4zM8 18.8 6.5 22M16.6 18.8l1.5 3.2"/>',
    melee: '<path d="M4 20l3-3 2 2-3 3zM8.5 15.5 18 4.5c1-1 2.5-.5 2 1L10.5 17.5z"/>',
    throw: '<circle cx="11" cy="14.5" r="6.5"/><path d="M8.5 8.6V6h5v2.6M13.5 6.4l4-3.1M16.2 9.2l3.1.8"/>',
    heal: '<rect x="3.5" y="7" width="17" height="13" rx="2"/><path d="M9 7V4.5h6V7M12 10.5v6M9 13.5h6"/>',
    gun: '<path d="M2 9.5h3l1 1.5h9.5V9.5H21v2.5h-5.5l-1 1.5H11l-1.2 4.5H7.2l1-4.5H6.5L5 15H2z"/>',
    veh: '<path d="M3 16.5v-3l2.2-4.6c.4-.9 1.2-1.4 2.2-1.4h9.2c1 0 1.8.5 2.2 1.4l2.2 4.6v3zM3 13.5h18"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/>',
  };
  // 장착 중 알약 (채운 호박색 + 체크)
  const EQ_SVG = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.2 6.4 5 9.1l4.8-6"/></svg>';
  const eqPill = (t) => { const e = h('em', 'wh-eq'); e.innerHTML = EQ_SVG; e.append(t || '장착 중'); return e; };
  function renderWarehouse() {
    const eq = Body.normEquip(SETTINGS.look), own = ownedSkins(), cats = $('whCats'), grid = $('whGrid'), sub = $('whSub'), cnt = $('whCount'), wal = $('whWallet');
    if (!cats || !grid || !sub || !cnt) return;
    const T = typeof EvoLab !== 'undefined' && typeof Evo !== 'undefined' ? EvoLab.tabInfo() : null;
    if (whCat === 'evo' && !T) whCat = 'all';
    // 공방소: 작은 탭을 직접 고른 적이 없고 받을 보급품이 있으면 들어올 때 '재료'부터
    if (whCat === 'evo' && !whEvoPick && T.supply && !whKey.startsWith('evo|')) whEvo = 'mat';   // 다른 분류에서 들어올 때만 (자정·월요일에 보급품이 새로 생겨도 보던 탭 그대로)
    // 같은 화면을 다시 그리면(장착 · 받기 · 교환 · 파티 갱신) 목록·레일 위치 그대로 · 분류나 작은 탭이 바뀌면 맨 위 (위치는 다 그린 뒤 되돌림)
    const key = whCat + '|' + (whCat === 'veh' ? whVeh : whCat === 'melee' ? whMel : whCat === 'evo' ? whEvo : whIt[whCat] || ''), same = key === whKey, keep = same ? grid.scrollTop : 0, rs = cats.scrollTop; whKey = key;
    cats.innerHTML = grid.innerHTML = sub.innerHTML = ''; cnt.textContent = '';
    // 부위별 보유 수 (레일 · 작은 탭 · 상태 줄)
    const per = {}; for (const k of own) { const S = Body.SKINS[k]; if (S) per[S.slot] = (per[S.slot] || 0) + 1; }
    const sum = (f) => Object.keys(per).filter(f).reduce((a, s) => a + per[s], 0);
    const N = { wear: sum((s) => WH_WEAR.includes(s)), gear: (per.helmet || 0) + (per.pack || 0), melee: sum((s) => /^m_/.test(s)), throw: sum((s) => /^t_/.test(s)), heal: sum((s) => /^h_/.test(s)), gun: Eco.gskinsOwned().length, veh: (STATS.vskins || []).length };
    const slotIds = (id) => Object.keys(Body.SKINS).filter((k) => Body.SKINS[k].slot === id && own.has(k)).sort((a, b) => (Body.SKINS[b].rar || 0) - (Body.SKINS[a].rar || 0));
    // 분류 레일: 아이콘 · 이름(글자는 이름만 — 보유 수는 data-n 을 CSS 가 둘째 줄에) · 공방소는 받을 보급품·READY 가 있으면 빨간 점 · 지금 묶음을 다시 누르면 목록 맨 위로
    const G = whGroup(whCat);
    cats.appendChild(h('span', 'eyebrow', '창고'));
    for (const [k, n, tt] of WH_RAIL.concat(T ? [['evo', '공방소', '공방소 — 업그레이드 · 재료 · 교환']] : [])) {
      const on = G === k, b = h('button', (on ? 'on' : '') + (k === 'evo' ? ' evo' : '')); b.type = 'button'; b.title = tt; if (on) b.setAttribute('aria-current', 'true');
      b.innerHTML = k === 'evo' ? Evo.ico('evc', 20) : `<svg viewBox="0 0 24 24" aria-hidden="true">${WH_SVG[k]}</svg>`;
      const t = h('b', '', n); if (N[k] !== undefined) t.dataset.n = N[k]; b.appendChild(t);
      if (k === 'evo' && (T.supply || T.ready)) b.appendChild(h('i', 'wh-dot'));
      b.addEventListener('click', () => { Audio.init(); Audio.ui(); if (on) { grid.scrollTop = 0; return; } whCat = k === 'wear' ? whWear : k === 'gear' ? whGear : k; renderWarehouse(); showcase(); });
      cats.appendChild(b);
    }
    // 작은 탭 (목록 밖 · 넘치면 줄바꿈): [열쇠, 이름, 보유 수, 빨간 점, 풍선 도움말] — 수는 data-n (글자는 이름만)
    const subBar = (items, cur, pick, box = sub) => {
      for (const [k, n, c, dot, tt] of items) {
        const b = h('button', k === cur ? 'on' : '', n); b.type = 'button'; if (c) b.dataset.n = c; if (tt) b.title = tt; b.setAttribute('aria-pressed', k === cur ? 'true' : 'false');
        if (dot) b.appendChild(h('i', 'wh-dot'));
        b.addEventListener('click', () => { if (k === cur) return; pick(k); renderWarehouse(); showcase(); Audio.init(); Audio.ui(); }); box.appendChild(b);
      }
    };
    // 상태 한 줄: '<부위> n종 · 장착 중 <이름(레어도 색)>'
    const ctx = (t, nm, rc) => { cnt.append(t); if (nm) { const e = h('b', '', nm); if (rc) e.style.setProperty('--rc', rc); cnt.appendChild(e); } };
    const eqOf = (sl) => { const S = eq[sl.id] && Body.SKINS[eq[sl.id]]; return S ? [S.name, rarOf(S.rar || 0).color] : sl.gear || sl.melee || sl.item ? ['기본 ' + sl.name, null] : [null, null]; };
    const eqLine = (sl, n) => { const [nm, rc] = eqOf(sl); ctx(`${sl.name} ${n}종 · ` + (nm ? '장착 중 ' : '착용 안 함'), nm, rc); };
    // 빈 칸: 지금과 같은 안내 + 상점 열기
    const empty = (msg) => { const e = h('div', 'wh-empty'); e.appendChild(h('span', '', msg)); const s = h('button', 'btn sm', '상점 열기 ›'); s.type = 'button'; s.addEventListener('click', () => { Audio.init(); Audio.ui(); setTab('shop'); }); e.appendChild(s); return e; };
    // 목록 모양: row = 가로 카드(정사각 그림) · tile = 그림이 위인 타일(옆모습 그림) · evo = 공방소
    grid.dataset.k = whCat === 'look' ? 'look' : whCat === 'evo' ? 'evo' : whCat === 'gun' || whCat === 'veh' || whCat === 'melee' ? 'tile' : 'row';
    { const P = grid.closest('.wh-pane'); if (P) P.classList.toggle('evo', whCat === 'evo'); } if (wal) wal.hidden = whCat !== 'evo';
    const list = (box = grid) => { const l = h('div', 'wh-list'); box.appendChild(l); return l; };
    const card = (slot, id) => {
      const S = id ? Body.SKINS[id] : null, on = (eq[slot.id] || null) === (id || null), R = S ? rarOf(S.rar || 0) : null, base = slot.gear || slot.melee || slot.item;
      const b = h('button', 'wh-item' + (slot.melee ? ' tile mel' : '') + (on ? ' on' : '') + (S ? ' rar r' + (S.rar | 0) : '')); b.type = 'button'; b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (R) b.style.setProperty('--rc', R.color);
      const ico = h('i', 'wh-ico');
      // v23 헬멧·가방: 그 레벨 모양의 3D 썸네일 · 근접 무기: 그 모양의 옆모습 썸네일 · '없음' 대신 기본 모습
      if (slot.gear) ico.appendChild(Shop.gearImgEl(slot.id, id, whLv));
      else if (slot.melee) ico.appendChild(Shop.meleeImgEl(slot.melee, id));
      else if (slot.item) ico.appendChild(Shop.itemImgEl(slot.item, id));   // v26 투척·회복 아이템: 모양 그림
      else ico.innerHTML = `<svg viewBox="0 0 24 24">${S ? SKIN_ICON[slot.id](skinFill(S), S.sole !== undefined ? hexs(S.sole) : S.colors ? hexs(S.colors[1]) : S.color2 !== undefined ? hexs(S.color2) : null) : SKIN_ICON.none()}</svg>`;
      // v23 근접 무기 스킨 혜택: 울트라레어 = 처치 효과·킬 로그 · 슈퍼레어 = 약한 처치 효과 (05_models_mskinfx.js)
      const mt = slot.melee && S && typeof MeleeFx !== 'undefined' ? MeleeFx.tier(id) : 0;
      b.appendChild(ico); b.appendChild(h('b', '', S ? S.name : base ? '기본 ' + slot.name : slot.name + ' 없음'));
      // 둘째 줄: [✓ 장착 중] 레어도(레어도 색) — 부위 이름 · '장착하기' 는 뺌 (작은 탭 · 묶음 제목이 부위를 말해 줌)
      const meta = h('span', 'wh-meta'); if (on) meta.appendChild(eqPill(S || base ? '장착 중' : '선택됨'));
      if (S || base) meta.appendChild(h('em', '', R ? R.name : '기본 모습')); else if (!on) meta.appendChild(h('em', '', '벗기'));
      b.appendChild(meta);
      if (mt) b.appendChild(h('em', 'wh-perk', mt === 2 ? '처치 효과 · 킬 로그' : '약한 처치 효과'));
      const ip = slot.item && S ? Shop.itemPerk(id) : '';   // v26 투척·회복 스킨 혜택: 울트라레어 = 전용 동작 · 슈퍼레어 = 살펴보기
      if (ip) b.appendChild(h('em', 'wh-perk', ip));
      if (slot.item && id) { const tb = ThrowLab.btn(id); if (tb) b.appendChild(tb); }   // v30.8 투척 스킨: 던질 때·터질 때 효과 보기
      b.title = S ? `${S.name} — ${S.desc || ''}` + (slot.gear ? ' (경기에서 주운 모든 레벨의 ' + slot.name + '에 적용)' : slot.item ? ` (경기에서 ${slot.name}을 들면 이 모양 · 사용 시간·효과·범위는 같음)` : slot.melee ? ` (경기에서 ${slot.name}을 들면 이 모양 · 피해·거리는 같음${mt === 2 ? ' · 처치하면 쓰러진 자리에 전용 효과 · 꾸민 킬 로그 · 조준점 휘장' : mt === 1 ? ' · 처치하면 스킨 색의 약한 효과' : ''})` : '') : base ? `기본 ${slot.name} 모습` : `${slot.name} 벗기`;
      b.addEventListener('click', () => { if (!on) equipSkin(slot.id, id || null); });
      return b;
    };
    if (whCat === 'look') {
      LookUI.render(grid, subBar, ctx, () => { renderWarehouse(); showcase(); });   // 초대규모 1부: 외형 (10_look.js)
    } else if (whCat === 'evo') {
      // v27 EPSILON EVOLUTION 공방소 (10_evo_lab.js): 작은 탭 · 지갑(목록 위 고정) · 그 탭 화면
      subBar([['up', '업그레이드', 0, T.ready > 0], ['mat', '재료', 0, T.supply], ['how', '얻는 방법']], whEvo, (k) => { whEvo = k; whEvoPick = true; });
      if (wal) EvoLab.wallet(wal, same);
      EvoLab.renderTab(grid, whEvo, (v, k) => { whEvo = v; whEvoPick = true; whFocus = k || null; renderWarehouse(); Audio.init(); Audio.ui(); }, whFocus);
    } else if (whCat === 'gun') {
      // 총기: 스킨을 가진 총마다 묶음(제목 줄 · '기본' + 가진 스킨). 장착하면 경기에서 그 총을 들 때 내 스킨, 로비 캐릭터도 그 총을 든다
      const gl = Eco.glookRaw(), owned = Eco.gskinsOwned(), order = Object.keys(ITEMS);   // 테스터 스킨은 베타 테스터인 동안만 · UPGRADE 는 기본 id 로 비교 (고른 외형 단계는 10_upg.js)
      { const lb = h('button', 'wh-upglab', ''); lb.type = 'button'; lb.innerHTML = '<i>⏶</i><b>UPGRADE LAB</b><span>업그레이드 스킨 진열 · 단계 미리 보기</span>'; lb.addEventListener('click', () => { Audio.init(); Audio.ui(); UpgLab.open(null); }); grid.appendChild(lb); }
      const guns = [...new Set(owned.map((id) => GSKINS[id].gun))].sort((a, b) => order.indexOf(a) - order.indexOf(b));
      ctx(`총기 스킨 ${owned.length}종 · ${guns.length}개 총기 · 총마다 1개 장착`);
      const gcard = (gun, id) => {
        const S = id ? GSKINS[id] : null, on = (gl[gun] || null) === (id || null), R = S ? rarOf(S.rar) : null, up = !!(S && S.upg);
        const b = h('button', 'wh-item tile gun' + (on ? ' on' : '') + (S ? ' rar r' + (S.rar | 0) : '') + (S && S.tester ? ' tester' : '') + (S && S.rar === 7 ? ' epsilon' : '') + (S && S.rar === 8 ? ' exclusive' : '') + (up ? ' upgrade' : '') + (whGun === gun && on ? ' sel' : '')); b.type = 'button'; b.setAttribute('aria-pressed', on ? 'true' : 'false'); if (R) b.style.setProperty('--rc', R.color);
        const ico = h('i', 'wh-ico'); ico.appendChild(Shop.gunImgEl(gun, up ? Upg.vis(id) : id));
        b.appendChild(ico); b.appendChild(h('b', '', S ? S.name : '기본'));
        const meta = h('span', 'wh-meta'); if (on) meta.appendChild(eqPill()); meta.appendChild(h('em', '', R ? R.name : '기본 모습')); if (S && S.fx) meta.appendChild(h('em', 'wh-tag', '효과')); b.appendChild(meta);
        b.title = S ? GunSkin.name(id) + (S.desc ? ' — ' + S.desc : '') : GunSkin.short(gun) + ' 기본';   // 기본 도움말 — 엡실론 · UPGRADE 는 아래에서 자기 것으로 바꿈
        if (S && S.tester) { b.appendChild(h('i', 'beta-badge', 'β' + (S.no || ''))); b.appendChild(h('em', 'excl', 'EXCLUSIVE — NEVER AVAILABLE AGAIN')); }   // 베타 테스터 한정 컬렉션
        if (S && S.rar === 8) { b.appendChild(h('i', 'xm-badge', '✦' + (S.no || ''))); b.appendChild(h('em', 'excl xm', `EXCLUSIVE · ${S.box === 'hv' ? '중화기' : '크리스마스'} · 소유 #${Eco.serialOf(id)}`)); }   // 크리스마스 · 중화기 EXCLUSIVE
        if (S && S.rar === 7) { b.appendChild(h('i', 'eps-badge', 'ε' + (S.no || ''))); b.appendChild(h('em', 'excl eps', `EPSILON · Ε-${S.no} · 소유 #${Eco.serialOf(id)}`)); b.title = `${GunSkin.name(id)} — EPSILON Ε-${S.no} · 소유 번호 #${Eco.serialOf(id)}
${S.lore || ''}
${S.desc || ''}`; }   // 엡실론: 컬렉션 번호 + 계정마다 다른 소유 번호
        if (up) {   // UPGRADE: 단계 · 고른 외형 · (지금 올릴 수 있을 때만) 업그레이드 가능 — 아래 LAB 줄은 장착 대신 UPGRADE LAB
          const lv = Upg.level(id), sel = Upg.selected(id), mx = Upg.isMax(id), can = !mx && typeof Evo !== 'undefined' && Evo.has(id) && Evo.canUpgrade(id).ok;
          b.appendChild(h('i', 'upg-badge', 'LV ' + lv));
          const ft = h('div', 'wh-foot'); ft.appendChild(h('em', 'excl upg' + (mx ? ' max' : ''), mx ? `LEVEL ${lv} ${UPG_LV[lv].k} · 최대 단계` : `LEVEL ${lv}/${Upg.MAX}` + (sel !== lv ? ` · 외형 LEVEL ${sel}` : '') + (can ? ' · 업그레이드 가능' : '')));
          const lab = h('span', 'upg-labbtn', 'UPGRADE LAB'); lab.setAttribute('role', 'button'); lab.addEventListener('click', (e) => { e.stopPropagation(); Audio.init(); Audio.ui(); UpgLab.open(id); }); ft.appendChild(lab); b.appendChild(ft);
          b.title = `${GunSkin.name(id)} — UPGRADE LEVEL ${lv} ${UPG_LV[lv].k}
${S.lore || ''}`;
        }
        { const sb = id && GunSnd.btn(id); if (sb) b.appendChild(sb); }   // v30.6 고급 스킨 전용 총성 듣기
        { const rb = id && typeof RlFx !== 'undefined' && RlFx.btn(id); if (rb) b.appendChild(rb); }   // v30.9 고급 스킨 장전 모션 보기 (로비 캐릭터가 그 총으로 장전)
        b.addEventListener('click', () => { whGun = gun; if (!on) Eco.equipGun(gun, id); else { SETTINGS.gshow = gun; saveSettings(); Lobby.setGun(false); } renderWarehouse(); showcase(); Audio.init(); Audio.ui(); });
        return b;
      };
      for (const gun of guns) {
        const ids = owned.filter((x) => GSKINS[x].gun === gun).sort((a, b) => GSKINS[b].rar - GSKINS[a].rar), sh = GunSkin.short(gun), nm = ITEMS[gun].name, cl = nm.startsWith(sh) ? nm.slice(sh.length).trim() : '';
        // 총 묶음: 제목(총 이름 · 종류 · 스킨 수 · 장착 중인 스킨)이 묶음 안에서 목록 위에 붙어 있음 · HUD.whOpen 이 data-gun 으로 찾아감
        const sec = h('section', 'wh-sec'), hd = h('div', 'wh-ghead'); sec.dataset.gun = gun;
        hd.appendChild(h('b', '', sh)); hd.appendChild(h('small', '', (cl ? cl + ' · ' : '') + ids.length + '종')); hd.appendChild(h('span', 'wh-geq', '장착 · ' + (gl[gun] && GSKINS[gl[gun]] ? GSKINS[gl[gun]].name : '기본')));
        sec.appendChild(hd); grid.appendChild(sec);
        const l = list(sec); l.appendChild(gcard(gun, null)); for (const id of ids) l.appendChild(gcard(gun, id));
      }
      if (!guns.length) list().appendChild(empty('아직 가진 총기 스킨이 없습니다. 상점의 아스널·네온 상자, 교환소(총기 교환 코인), 옷 상자(드물게)에서 얻을 수 있습니다.'));
    } else if (whCat === 'veh' && whVeh === 'plane') {
      // v31.3 수송기: 기본 + 가진 수송기 스킨 (상점 › 수송기에서 삼) — 장착은 하나, 경기에서는 그 경기 사람들 중 가장 비싼 수송기
      const vN = (t) => Object.keys(VSKINS).filter((k) => VSKINS[k].veh === t && Eco.ownsVeh(k)), ids = PLANE_SKIN_IDS.filter((k) => Eco.ownsPlane(k)), cur = Eco.plook();
      subBar(Object.entries(VEH_SKIN_TYPES).map(([t, nm]) => [t, nm, vN(t).length]).concat([['plane', '수송기', ids.length]]), whVeh, (t) => { whVeh = t; });
      ctx(`수송기 ${ids.length}종 · 장착 중 `, cur ? PLANE_SKINS[cur].name : '기본 수송기', cur ? rarOf(PLANE_SKINS[cur].rar).color : null);
      const pcard = (id) => {
        const P = id ? PLANE_SKINS[id] : null, on = (cur || null) === id, Rr = P ? rarOf(P.rar) : null;
        const b = h('button', 'wh-item tile veh plane' + (on ? ' on' : '') + (P ? ' rar r' + P.rar : '') + (P && P.rar === 8 ? ' exclusive' : '')); b.type = 'button'; b.setAttribute('aria-pressed', on ? 'true' : 'false'); if (Rr) b.style.setProperty('--rc', Rr.color);
        const ico = h('i', 'wh-ico'), src = Shop.planeThumb(id); if (src) { const im = h('img'); im.src = src; im.alt = ''; ico.appendChild(im); }
        b.appendChild(ico); b.appendChild(h('b', '', P ? P.name : '기본 수송기'));
        const meta = h('span', 'wh-meta'); if (on) meta.appendChild(eqPill()); meta.appendChild(h('em', '', Rr ? Rr.name : '기본 모습')); b.appendChild(meta); if (P) b.title = `${P.name} — ${P.desc}`;
        b.addEventListener('click', () => { if (!on) { Eco.equipPlane(id); renderWarehouse(); showcase(); Audio.init(); Audio.ui(); } });
        return b;
      };
      const l = list(); l.appendChild(pcard(null)); for (const id of ids) l.appendChild(pcard(id));
      if (!ids.length) l.appendChild(empty('아직 가진 수송기 스킨이 없습니다. 상점 › 수송기에서 골드 탄피로 살 수 있습니다.'));
    } else if (whCat === 'veh') {
      // 차량: 차종 작은 탭 → 기본 + 가진 스킨. 장착하면 경기에서 그 차종 운전석에 탈 때 스킨으로 바뀜
      const vl = Eco.vlook(), vN = (t) => Object.keys(VSKINS).filter((k) => VSKINS[k].veh === t && Eco.ownsVeh(k));
      subBar(Object.entries(VEH_SKIN_TYPES).map(([t, nm]) => [t, nm, vN(t).length]).concat([['plane', '수송기', PLANE_SKIN_IDS.filter((k) => Eco.ownsPlane(k)).length]]), whVeh, (t) => { whVeh = t; });   // v31.3 끝에 수송기
      const ids = vN(whVeh), cur = vl[whVeh] && VSKINS[vl[whVeh]], rnd = Eco.vrand(whVeh);   // v42.4 랜덤: 가진 스킨 중 경기마다 무작위 (10_eco.js vrandSet)
      ctx(`${VEH_SKIN_TYPES[whVeh]} ${ids.length}종 · 장착 중 `, rnd ? `랜덤 — 이번 경기 ${cur ? cur.name : '기본'}` : cur ? cur.name : `기본 ${VEH_SKIN_TYPES[whVeh]}`, cur ? rarOf(cur.rar).color : null);
      const vcard = (id) => {
        const V = id ? VSKINS[id] : null, on = !rnd && (vl[whVeh] || null) === (id || null), R = V ? rarOf(V.rar) : null;
        const b = h('button', 'wh-item tile veh' + (on ? ' on' : '') + (V ? ' rar r' + (V.rar | 0) : '') + (V && (V.rar === 7 || V.eps) ? ' epsilon' : '') + (V && V.rar === 8 ? ' exclusive' : '')); b.type = 'button'; b.setAttribute('aria-pressed', on ? 'true' : 'false'); if (R) b.style.setProperty('--rc', R.color);
        const ico = h('i', 'wh-ico'), src = V ? Shop.vehThumb(id) : Shop.vehBaseThumb(whVeh); if (src) { const im = h('img'); im.src = src; im.alt = ''; if (V) im.dataset.vth = id; ico.appendChild(im); }
        b.appendChild(ico); b.appendChild(h('b', '', V ? V.name : `기본 ${VEH_SKIN_TYPES[whVeh]}`));
        const meta = h('span', 'wh-meta'); if (on) meta.appendChild(eqPill()); if (rnd && id && vl[whVeh] === id) meta.appendChild(h('em', 'wh-rnow', '이번 경기')); meta.appendChild(h('em', '', R ? R.name : '기본 모습')); if (V && V.brand) meta.appendChild(h('em', 'wh-tag', V.brand)); else if (V && VCLS_NAME[V.cls]) meta.appendChild(h('em', 'wh-tag', VCLS_NAME[V.cls])); if (V && VehPaint.has(id)) meta.appendChild(h('em', 'wh-tag', '도색')); b.appendChild(meta);   // v41.6 실제 차: 브랜드 · v42.4 주석이 줄 가운데 있어 뒤(도색 표시 · 카드에 붙이기)가 주석이 되어 차량 카드에 장착 중 · 레어도 · 브랜드가 안 보이던 것
        if (V && V.rar === 8) { b.appendChild(h('i', 'xm-badge', '✦')); b.appendChild(h('em', 'excl xm', `EXCLUSIVE · ${V.box === 'hv' ? '중화기' : '크리스마스'} · 소유 #${Eco.serialOf(id)}`)); b.title = `${V.name} — ${V.desc || ''}`; }
        if (V && V.rar === 9 && typeof Evo !== 'undefined' && Evo.has(id)) { const L = Evo.lv(id); b.classList.add('upgrade'); b.appendChild(h('i', 'up-badge', 'LV' + L)); b.appendChild(h('em', 'excl up', `LEVEL ${L}/${Evo.maxLv(id)}` + (V.eps ? ` · EP-${V.no} · 소유 #${Eco.serialOf(id)}` : '') + (Evo.canUpgrade(id).ok ? ' · 업그레이드 가능' : ''))); b.title = `${V.name} — ${V.desc || ''} (창고 › 공방소에서 업그레이드)`; }   // v27 업그레이드 스킨
        if (V && V.rar === 7) { b.appendChild(h('i', 'eps-badge', 'ε' + V.no)); b.appendChild(h('em', 'excl eps', `EPSILON · EP-${V.no} · 소유 #${Eco.serialOf(id)}`)); b.title = `${V.name} — ${V.desc || ''}`; }   // 엡실론 차량
        b.addEventListener('click', () => { if (!on) { Eco.equipVeh(whVeh, id); renderWarehouse(); showcase(); Audio.init(); Audio.ui(); } });
        return b;
      };
      // v42.4 「랜덤」 카드: 가진 스킨이 둘 이상인 차종만 — 고르면 경기마다 그중 하나 · 켜 둔 채 다시 누르면 그 자리에서 다시 뽑기 · 그림은 가진 스킨 넷까지 모아서
      const rcard = () => {
        const b = h('button', 'wh-item tile veh rnd' + (rnd ? ' on' : '')); b.type = 'button'; b.setAttribute('aria-pressed', rnd ? 'true' : 'false');
        const ico = h('i', 'wh-ico'), mz = h('span', 'wh-rmz'); for (const id of ids.slice(0, 4)) { const src = Shop.vehThumb(id); if (src) { const im = h('img'); im.src = src; im.alt = ''; im.dataset.vth = id; mz.appendChild(im); } }
        ico.appendChild(mz); ico.appendChild(h('i', 'wh-rdice', '?')); b.appendChild(ico); b.appendChild(h('b', '', '랜덤'));
        const meta = h('span', 'wh-meta'); if (rnd) meta.appendChild(eqPill()); meta.appendChild(h('em', '', `가진 ${ids.length}종 중 경기마다`)); b.appendChild(meta);
        b.title = rnd ? `이번 경기: ${cur ? cur.name : '기본'} — 누르면 다시 뽑기` : `가진 ${VEH_SKIN_TYPES[whVeh]} 스킨 ${ids.length}종 중 하나가 경기마다 무작위로 나옵니다`;
        b.addEventListener('click', () => { if (rnd) Eco.vroll(whVeh); else Eco.vrandSet(whVeh, true); renderWarehouse(); showcase(); Audio.init(); Audio.ui(); });
        return b;
      };
      const l = list(); l.appendChild(vcard(null)); if (ids.length >= 2) l.appendChild(rcard()); for (const id of ids) l.appendChild(vcard(id));
      if (!ids.length) l.appendChild(empty(!Object.keys(VSKINS).some((k) => VSKINS[k].veh === whVeh) ? `${VEH_SKIN_TYPES[whVeh]} 스킨은 아직 없습니다 — 경기에서는 기본 ${VEH_SKIN_TYPES[whVeh]}로 달립니다.` : `아직 가진 ${VEH_SKIN_TYPES[whVeh]} 스킨이 없습니다. ` + (whVeh === 'brdm' ? '상점의 중화기 상자에서 얻을 수 있습니다.' : '상점의 차량 뽑기나 교환소에서 얻을 수 있습니다.')));
    } else if (whCat === 'melee' || whCat === 'throw' || whCat === 'heal') {
      // v23 근접 무기 · v26 투척 무기·회복 아이템: 무기·아이템별 작은 탭 → '기본' + 가진 스킨 (모양이 바뀜). 장착하면 경기에서 들 때·던질 때·허리에 찰 때 그 모양
      const mel = whCat === 'melee', MS = Body.SLOTS.filter((s) => (mel ? s.melee : s.grp === whCat));
      if (mel && !MS.some((s) => s.id === whMel)) whMel = MS[0].id;
      if (!mel && !MS.some((s) => s.id === whIt[whCat])) whIt[whCat] = MS[0].id;
      const slot = MS.find((s) => s.id === (mel ? whMel : whIt[whCat])), ids = slotIds(slot.id);
      subBar(MS.map((s) => [s.id, s.name, per[s.id] || 0]), slot.id, (k) => { if (mel) whMel = k; else whIt[whCat] = k; });
      eqLine(slot, ids.length);
      const l = list(); l.appendChild(card(slot, null)); for (const id of ids) l.appendChild(card(slot, id));
      if (!ids.length) l.appendChild(empty(`아직 가진 ${slot.name} 스킨이 없습니다. 상점의 상자(${mel ? '크리스마스·배틀로얄·스페셜·보급' : '폭풍과 불씨·배틀로얄·스페셜·보급'})에서 얻을 수 있습니다.`));
    } else {
      // 의상(전체 · 부위) · 장비(헬멧 · 가방): 선택 슬롯은 '없음'(장비는 '기본') 카드가 먼저, 그 뒤 레어도 높은 순
      if (whCat === 'helmet' || whCat === 'pack') {
        subBar([['helmet', '헬멧', per.helmet || 0], ['pack', '가방', per.pack || 0]], whCat, (k) => { whGear = whCat = k; });
        // v23 1·2·3 레벨 중 무엇으로 미리 볼지 (로비 캐릭터도 그 레벨) — 슬롯 탭(채운 호박색)과 다른 테두리 단추
        const lv = h('span', 'wh-lv'), lk = h('span', 'wh-subk'); lk.appendChild(h('i', '', '미리 보기 ')); lk.append('레벨'); lv.appendChild(lk); sub.appendChild(lv);
        subBar([1, 2, 3].map((l) => [l, String(l), 0, false, `${l}레벨 모양으로 미리 보기`]), whLv, (l) => { whLv = l; }, lv);
      } else subBar([['all', '전체', N.wear]].concat(WH_WEAR.map((s) => [s, Body.SLOTS.find((x) => x.id === s).name, per[s] || 0])), whCat, (k) => { whWear = whCat = k; });
      if (whCat === 'all') ctx(`의상 ${N.wear}벌 · 부위 제목을 누르면 그 부위만 봅니다`);
      for (const slot of Body.SLOTS.filter((s) => (whCat === 'all' ? WH_WEAR.includes(s.id) : s.id === whCat))) {
        const ids = slotIds(slot.id); let box = grid;
        if (whCat === 'all') {   // 부위 묶음 제목 (누르면 그 부위만) — 묶음 안에서 목록 위에 붙어 있음
          const sec = h('section', 'wh-sec'), hd = h('button', 'wh-ghead'); hd.type = 'button'; hd.title = `${slot.name}만 보기`;
          hd.appendChild(h('b', '', slot.name)); hd.appendChild(h('small', '', `${ids.length}종`)); hd.appendChild(h('span', 'wh-geq', '장착 · ' + (eqOf(slot)[0] || '없음')));
          hd.addEventListener('click', () => { whWear = whCat = slot.id; renderWarehouse(); showcase(); Audio.init(); Audio.ui(); });
          sec.appendChild(hd); grid.appendChild(sec); box = sec;
        } else { eqLine(slot, ids.length); if (slot.gear) cnt.append(' · 모든 레벨에 적용'); }
        const l = list(box);
        if (slot.optional) l.appendChild(card(slot, null));
        for (const id of ids) l.appendChild(card(slot, id));
        if (whCat === slot.id && !ids.length) l.appendChild(empty(`아직 가진 ${slot.name} 스킨이 없습니다. 상점의 상자(크리스마스·배틀로얄·스페셜·보급)에서 얻을 수 있습니다.`));
      }
    }
    // 레일·목록 위치 되돌리기 (다 그린 뒤) · 공방소 비용 칸에서 왔으면 얻는 방법의 그 카드를 위로
    cats.scrollTop = rs; grid.scrollTop = keep;
    { const ob = cats.querySelector('button.on'); if (ob) { const cr = cats.getBoundingClientRect(), br = ob.getBoundingClientRect(); if (br.top < cr.top || br.bottom > cr.bottom) cats.scrollTop += br.top - cr.top - (cr.height - br.height) / 2; } }   // 레일이 짧아 스크롤되면 고른 칸이 보이게
    if (whFocus) { const e = grid.querySelector('.evo-how-b.hl'); if (e) grid.scrollTop = Math.max(0, e.offsetTop - 4); whFocus = null; }
    paintDock();   // v42.9 차 아래 도색 바
  }
  // 창고 3D: 차량 분류면 장착한(없으면 기본) 차량을, 아니면 캐릭터
  function showcase() {
    Lobby.gearView = (whCat === 'helmet' || whCat === 'pack') ? { k: whCat, lv: whLv } : whCat === 'look' ? { k: 'face' } : null;   // v23 창고에서 헬멧·가방 보기 · 외형은 얼굴 가까이
    if (lobbyTab !== 'custom') return;
    if (whCat === 'veh' && whVeh === 'plane') Lobby.show({ kind: 'plane', skin: Eco.plook() });
    else if (whCat === 'veh') {   // v41 도색: 고른 도색 · 사지 않은 고급 도색은 미리 보기
      const vl = Eco.vlook(), sk = vl[whVeh]; let pt = sk ? Eco.paintOf(sk) : null;
      if (sk && whPaintPrev && whPaintPrev.skin === sk) pt = Object.assign({ c: 0, p: null }, pt, { fx: whPaintPrev.fx });
      Lobby.show({ kind: 'veh', type: whVeh, skin: sk, lv: sk && typeof Evo !== 'undefined' ? Evo.lv(sk) : 0, paint: pt ? VehPaint.pack(pt) : 0 });
    }
    else if (whCat === 'evo') { const d = Evo.defs('veh').find((x) => Evo.owns(x.id)) || Evo.defs('veh')[0]; if (d && VSKINS[d.id]) { const pt = Evo.owns(d.id) && Eco.paintOf(d.id); Lobby.show({ kind: 'veh', type: VSKINS[d.id].veh, skin: d.id, lv: Evo.owns(d.id) ? Evo.lv(d.id) : 0, paint: pt ? VehPaint.pack(pt) : 0 }); } else Lobby.show(null); }   // v27 공방소: 업그레이드 차량을 지금 레벨로
    else if (whCat === 'gun') { const gun = whGun || Eco.showGun(); Lobby.show({ kind: 'gun', gun, skin: Eco.glook()[gun] || null }); }
    else if (whCat === 'melee') { const sl = Body.SLOTS.find((s) => s.id === whMel) || Body.SLOTS.find((s) => s.melee); Lobby.show({ kind: 'melee', melee: sl.melee, skin: Body.normEquip(SETTINGS.look)[sl.id] || null }); }   // v23 근접 무기 진열
    else if (whCat === 'throw' || whCat === 'heal') { const sl = Body.SLOTS.find((s) => s.id === whIt[whCat]) || Body.SLOTS.find((s) => s.grp === whCat); Lobby.show({ kind: 'item', item: sl.item, skin: Body.normEquip(SETTINGS.look)[sl.id] || null }); }   // v26 투척·회복 아이템 진열
    else Lobby.show(null);
  }
  // 로비 탭: 플레이 / 전적 / 창고 / 상점 / 미션
  let lobbyTab = 'play';
  function setTab(t) {
    const prev = lobbyTab;
    lobbyTab = t; Lobby.focus = t === 'custom';
    document.querySelectorAll('#lbTabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
    document.querySelectorAll('#lobby .pane').forEach((p) => { p.hidden = p.dataset.pane !== t; });
    $('segQueue').style.visibility = t === 'play' ? '' : 'hidden';
    const L = document.querySelector('.lb-left'); L.className = 'lb-left tab-' + t + ((SETTINGS.queue === 'ranked' || SETTINGS.queue === 'hardcore') && Rank.unlocked() ? ' ranked' : '');
    document.body.classList.toggle('lobby-wide', t === 'shop' || t === 'mission' || t === 'pass' || t === 'ladder');
    if (prev !== t || t === 'shop' || t === 'mission' || t === 'pass') Shop.onTab(t);
    if (t === 'ladder') Ladder.open();   // 랭킹 (10_ranking.js)
    paintDock();   // 창고를 벗어나면 숨김
    if (t === 'custom') { if (prev !== t) renderWarehouse(); showcase(); }   // 뽑기로 얻은 옷이 바로 보이게
  }
  const ringSet = (id, f) => { $(id).style.strokeDashoffset = (100.5 * (1 - clamp(f, 0, 1))).toFixed(1); };
  const mapSize = (k) => mapKm(k);
  // 무작위 아레나 그림: 아레나 4곳을 2×2 로 (v22)
  //  v37 차량 난투: 그 모드의 경기장 3곳 (+ 첫 그림 한 번 더 → 2×2)
  function arenaMosaic(el) { const L = modeArenas(SETTINGS.game), K = L.length < 4 ? L.concat(L).slice(0, 4) : L; el.style.backgroundImage = K.map((k) => `url(${LOBBY_ART[k] || LOBBY_ART.arena || LOBBY_ART.kalden})`).join(', '); el.style.backgroundSize = '50% 50%'; el.style.backgroundPosition = '0 0, 100% 0, 0 100%, 100% 100%'; el.style.backgroundRepeat = 'no-repeat'; }
  function renderLobby() {
    fixSettings();   // v38.04 없는 맵·모드 id 면 기본값으로 (00_core.js) — 예전엔 로비 요약을 반쯤 그리다 멈추고 출격도 실패했다
    if (SET_FIXED.length) { const fx = SET_FIXED.splice(0); saveSettings(); showLobbyNote(`저장된 설정에 지금은 없는 값이 있어 기본값으로 바꿨습니다 (${fx.join(' · ')})`, 12000); }
    const L = levelFromXp(STATS.xp);
    $('lvBadge').textContent = L.lv; $('lvNum').textContent = L.lv; $('xpBar').style.width = (L.cur / L.need * 100) + '%';
    $('opLv').textContent = L.lv; $('opXpBar').style.width = (L.cur / L.need * 100) + '%'; $('xpText').textContent = `${L.cur} / ${L.need} XP`;
    // 오퍼레이터 링: 경기 = 다음 레벨까지 XP, 우승 = 우승률, 처치 = 경기당 처치(5킬 = 가득)
    $('stMatches').textContent = STATS.matches; $('stWins').textContent = STATS.wins; $('stKills').textContent = STATS.kills;
    ringSet('rgMatches', L.cur / L.need); ringSet('rgWins', STATS.matches ? STATS.wins / STATS.matches : 0); ringSet('rgKills', STATS.matches ? STATS.kills / STATS.matches / 5 : 0);
    $('rgMatches').parentElement.parentElement.title = `다음 레벨까지 ${L.need - L.cur} XP`;
    $('rgWins').parentElement.parentElement.title = STATS.matches ? `우승률 ${Math.round(STATS.wins / STATS.matches * 100)}%` : '';
    $('rgKills').parentElement.parentElement.title = STATS.matches ? `경기당 처치 ${(STATS.kills / STATS.matches).toFixed(1)}` : '';
    $('opOutfit').textContent = '창고';
    // 전적
    $('rcMatches').textContent = STATS.matches; $('rcWins').textContent = STATS.wins; $('rcKills').textContent = STATS.kills; $('stBest').textContent = STATS.matches ? '#' + STATS.best : '-';
    $('rcWinRate').textContent = STATS.matches ? Math.round(STATS.wins / STATS.matches * 100) + '%' : '-'; $('rcKpm').textContent = STATS.matches ? (STATS.kills / STATS.matches).toFixed(1) : '-';
    const rc = $('recent'); rc.innerHTML = '';
    if (!STATS.recent.length) rc.appendChild(h('li', 'micro', '아직 경기 기록이 없습니다'));
    for (const r of STATS.recent) {
      if (r.dm) { // 데스매치 기록
        const li = h('li', r.win ? 'win' : ''); li.appendChild(h('b', '', `${r.win ? '승' : r.draw ? '무' : '패'} ${r.us}:${r.them}`));
        li.append(`${GAME_TYPES[r.dm] ? GAME_TYPES[r.dm].name : '데스매치'}${r.party ? ' · 파티' : ''} · ${r.kills}킬 ${r.deaths}데스 · ${fmtTime(r.time)}`); rc.appendChild(li); continue;
      }
      const li = h('li', r.rank === 1 ? 'win' : ''); li.appendChild(h('b', '', `#${r.rank}/${r.total}`));
      li.append(`${r.sq > 1 ? ({ 2: '듀오', 3: '트리오', 4: '스쿼드' }[r.sq] || '팀') + ' · ' : ''}${r.party ? '파티 · ' : ''}${r.kills}킬 · ${fmtTime(r.time)} · ${MAPS[mapIdOf(r.map)] ? MAPS[mapIdOf(r.map)].name : ''}${r.ranked ? (r.hc ? ' · 하드코어' : ' · 랭크') + (r.delta !== undefined ? ` ${r.delta >= 0 ? '+' : ''}${r.delta}RP` : ' 배치') : ''}`); rc.appendChild(li);
    }
    const D = STATS.dm || DM_STATS0;
    $('rcDm').textContent = D.matches ? `${D.wins} / ${D.matches}` : '-'; $('rcDmKd').textContent = D.matches ? (D.kills / Math.max(1, D.deaths)).toFixed(2) : '-';
    renderWarehouse();
    // 경기 설정 창
    seg('segMode', Object.entries(MODES).map(([k, v]) => [k, v.name]), 'mode');
    seg('segSquad', Object.entries(TEAM_MODES).map(([k, v]) => [k, `${v.name}${v.size > 1 ? ' (' + v.size + '인)' : ''}`]), 'squad');
    seg('segTime', [['day', '낮'], ['dusk', '저녁']], 'time', () => Lobby.applyTime());
    seg('segView', [['tpp', '3인칭'], ['fpp', '1인칭']], 'view');
    seg('segDiff', Object.entries(DIFFICULTY_NAMES), 'difficulty');
    const MP = MAPS[SETTINGS.map], maxB = mapMaxBots(SETTINGS.map);
    if (SETTINGS.bots > maxB) { SETTINGS.bots = maxB; saveSettings(); }
    const br = $('botsRange'); br.max = maxB; br.value = SETTINGS.bots; $('botsVal').textContent = SETTINGS.bots;
    // 대기열(하위 탭): 일반 / 랭크 (레벨 3 미만 잠김, 배틀로얄만). 파티면 파티원 모두 레벨 3 이상이어야 한다
    const dm = isDmGame(SETTINGS.game), GT = GAME_TYPES[SETTINGS.game] || GAME_TYPES.br;
    const lock = typeof Party !== 'undefined' ? Party.lockInfo() : null;   // 파티: 방장이 아니면 설정 잠김, 랭크 가능 여부
    const unlocked = Rank.unlocked() && (!lock || lock.rankOk), hcUn = unlocked && Rank.hcOk() && (!lock || lock.hcOk);
    const hc = SETTINGS.queue === 'hardcore' && hcUn && !dm, ranked = (SETTINGS.queue === 'ranked' && unlocked || hc) && !dm;
    const q = $('segQueue'); q.innerHTML = '';
    // 대기열: 일반 / 랭크 / 하드코어 (일반 랭크 최고 다이아 4 이상만 — 파티면 파티원 모두)
    for (const [v, l] of [['normal', '일반'], ['ranked', unlocked ? '랭크' : '랭크 🔒'], ['hardcore', hcUn ? '하드코어' : '하드코어 🔒']]) {
      const on = v === 'hardcore' ? hc : v === 'ranked' ? ranked && !hc : !ranked, ok = v === 'hardcore' ? hcUn : v === 'ranked' ? unlocked : true;
      const b = h('button', (v !== 'normal' ? v : '') + (on ? ' on' : '') + (!ok ? ' lock' : ''), l); b.type = 'button';
      b.addEventListener('click', (e) => {
        e.preventDefault(); Audio.init(); Audio.ui();
        if (lock && !lock.leader) { showLobbyNote('파티 설정은 방장만 바꿀 수 있습니다'); return; }
        if (v !== 'normal' && !Rank.unlocked()) { showLobbyNote(`랭크전은 레벨 3부터 할 수 있습니다 (현재 레벨 ${levelFromXp(STATS.xp).lv})`); return; }
        if (v !== 'normal' && lock && !lock.rankOk) { showLobbyNote(`파티원 중 레벨 3 미만이 있어 랭크전을 할 수 없습니다 (${lock.lowNames.join(', ')})`); return; }
        if (v === 'hardcore' && !Rank.hcOk()) { showLobbyNote(`하드코어 랭크전은 일반 랭크 최고 기록이 다이아 4 이상이어야 합니다 (내 최고 ${Rank.placed() ? Rank.peakTier().label : '배치고사 전'})`); return; }
        if (v === 'hardcore' && lock && !lock.hcOk) { showLobbyNote(`파티원 중 다이아 4를 찍어 보지 못한 사람이 있어 하드코어를 할 수 없습니다 (${lock.hcLow.join(', ')})`); return; }
        if (v !== 'normal' && dm) { SETTINGS.game = 'br'; showLobbyNote('랭크전은 배틀로얄만 있습니다 — 배틀로얄로 바꿨습니다'); }
        SETTINGS.queue = v; saveSettings(); renderLobby(); if (lock) Party.settingsChanged();
      });
      q.appendChild(b);
    }
    const partyN = lock ? lock.size : 1;
    $('segDiff').parentElement.classList.toggle('locked', ranked); $('fldBots').classList.toggle('locked', ranked || dm); $('segSquad').parentElement.classList.toggle('locked', dm || (ranked && partyN < 2)); $('segMode').parentElement.classList.toggle('locked', dm);
    const duel = isDuel(SETTINGS.game), DTS = dmTeamSize(SETTINGS.game);
    const TS = dm ? DTS : ranked && partyN < 2 ? 1 : (TEAM_MODES[SETTINGS.squad] || TEAM_MODES.solo).size;
    if (Lobby.syncTheme) Lobby.syncTheme();   // v30 로비 화면 (파티원은 방장의 로비 — 파티에 들어오고 나갈 때 여기로 옴)
    if (Lobby.setTeam) { const pm = lock ? Party.members() : null, others = pm ? pm.filter((m) => m.uid !== Cloud.uid) : null; Lobby.setTeam(pm ? pm.length : dm ? 1 : TS, others ? others.map((m) => m.look || {}) : null, others ? others.map((m) => ({ uid: m.uid, name: m.name, pf: (m.look || {}).pf || null, ent: m.ent || null })) : null); }
    const sqName = dm ? `${DTS} 대 ${DTS}` : ranked && partyN < 2 ? '솔로' : (TEAM_MODES[SETTINGS.squad] || TEAM_MODES.solo).name;
    $('cfgNote').hidden = !(ranked || dm);
    if (duel) {
      // 대결: 파티원은 번갈아 양 팀으로 (방장이 블루) — 미리 보여 줌
      const pm = lock ? Party.members() : null, team = [[], []];
      if (pm) pm.forEach((m, i) => team[i % 2].push(m.uid === Cloud.uid ? '나' : m.name));
      const fill = (t) => team[t].concat(Array(Math.max(0, DTS - team[t].length)).fill('봇')).join(' · ');
      $('cfgNote').textContent = `${GT.name}: ${pm ? `블루 [${fill(0)}] vs 레드 [${fill(1)}]` : `나${DTS > 1 ? ' · 봇' : ''} vs 봇 ${DTS}명 (친구를 파티에 초대하면 상대 팀으로)`} · 먼저 ${DUEL_RULES.win}라운드 · 라운드 ${DUEL_RULES.round}초 · 라운드마다 모두 같은 무작위 총` +
        (pm && pm.length > DTS * 2 ? ` · ⚠ ${DTS * 2}명까지 가능 (지금 ${pm.length}명)` : '');
    } else if (dm) { const RR = dmRules(SETTINGS.game); $('cfgNote').textContent = `${GT.name}: 4 대 4 고정(빈자리는 봇) · 먼저 ${RR.killTarget}킬 · 최대 ${RR.timeLimit / 60}분 · 봇 난이도·시간대·시점만 적용` + (GT.solo ? ' · 혼자(봇과)만 — 같이 하기·온라인 매칭 없음' : ''); }
    else if (hc) $('cfgNote').textContent = `하드코어 랭크전: ${sqName} · 봇 ${Rank.botCount(SETTINGS.map)}명 전원 익스트림 · 스토커 4부터 시작 · 일반 랭크보다 RP가 크게 깎입니다 · 순위 점수는 싸운 만큼만 · 숨어 있으면 봇이 찾아옵니다`;
    else if (ranked) {
      const se = Rank.series();   // v23 승급전 중이면 이 맵의 성공 순위 + 처치
      $('cfgNote').textContent = se ? `랭크 승급전: ${sqName} · 봇 ${Rank.botCount(SETTINGS.map)}명 · 익스트림 봇 95% · ${MAPS[SETTINGS.map].name.replace(/\s*\(.*\)$/, '')} ${se.lim}위 안 + 처치 ${se.k} 이상이면 1회 성공 (우승은 처치 상관없이 · 연속 ${se.n} / ${se.need}) · 숨어 있으면 봇이 찾아옵니다 · 다른 맵: 칼덴·아이언리지 10위 · 키나루·크리스마스 13위 · 노르덴 17위`
        : `랭크전: ${sqName} · 봇 ${Rank.botCount(SETTINGS.map)}명 고정 · 봇 난이도는 ${Rank.placed() ? '현재 티어' : '배치고사 기준(혼합)'}에 맞춰 자동 설정`;
    }
    // 랭크 카드 (랭크·하드코어 대기열에서만) — v23 승급전이면 연속 성공 칸(●)
    const rs = hc ? Rank.hcStatus() : Rank.status(), rc0 = $('rankCard');
    rc0.hidden = !ranked;
    $('rankEmb').src = rs.emb; $('rankLabel').textContent = rs.label;
    if (rs.series) $('rankSub').innerHTML = `<span class="rk-pips sm">${pipsHTML(rs.series.n, rs.series.need)}</span>${rs.sub}`; else $('rankSub').textContent = rs.sub;
    $('rankBar').style.width = rs.kind === 'ranked' ? (rs.series ? rs.series.n / rs.series.need * 100 : rs.tier.pct) + '%' : rs.kind === 'placement' ? (Rank.state.placed / 3 * 100) + '%' : (levelFromXp(STATS.xp).lv >= 2 ? 50 : 0) + '%';
    rc0.className = 'rank-card' + (hc ? ' hc' : '') + (rs.kind === 'locked' ? ' locked' : '') + (rs.kind === 'ranked' && rs.tier.t >= (hc ? 3 : 8) ? ' glow' : '') + (rs.kind === 'ranked' && !hc && rs.tier.t >= 9 ? ' tier-top' : '')
      + (rs.series ? ' series' : '') + (rs.kind === 'ranked' && !hc && rs.tier.sup ? ' sup sup-' + RANK_TIERS[rs.tier.t].id : '');
    // 맵 카드 (왼쪽 아래)
    const nb = ranked ? Rank.botCount(SETTINGS.map) : SETTINGS.bots, total = nb + 1, mins = Math.round(matchMinutes()), nTeams = Math.ceil(total / TS);
    const viewKo = SETTINGS.view === 'fpp' ? '1인칭' : '3인칭';
    if (dm) {
      const ap = arenaPick(), mi = $('mcImg');
      if (ap === 'random') arenaMosaic(mi); else { mi.style.backgroundImage = `url(${LOBBY_ART[ap] || LOBBY_ART.arena || LOBBY_ART.kalden})`; mi.style.backgroundSize = mi.style.backgroundPosition = mi.style.backgroundRepeat = ''; }
      $('mcTop').textContent = `${GT.name} · ${DTS} 대 ${DTS} · ${viewKo}`; $('mcName').textContent = arenaLabel(ap);
      $('mcTime').textContent = duel ? `먼저 ${DUEL_RULES.win}라운드 · 라운드 ${DUEL_RULES.round}초` : `최대 ${dmRules(SETTINGS.game).timeLimit / 60}분`; $('mcPlayers').textContent = `${DTS * 2}명 · 2팀`; $('mcWarn').hidden = true;
    } else {
      { const mi = $('mcImg'); mi.style.backgroundImage = `url(${LOBBY_ART[SETTINGS.map] || LOBBY_ART.kalden})`; mi.style.backgroundSize = mi.style.backgroundPosition = mi.style.backgroundRepeat = ''; }
      $('mcTop').textContent = `${ranked ? '랭크 · ' + sqName : sqName} · ${viewKo} · ${MODES[SETTINGS.mode].name}`;
      $('mcName').textContent = MP.name.replace(/\s*\(.*\)$/, '');
      $('mcTime').textContent = `약 ${mins}분`; $('mcPlayers').textContent = TS > 1 ? `${total}명 · ${nTeams}팀` : `${total}명`; $('mcWarn').hidden = !(MP.big && MP.half >= 2000);
    }
    // 모드 선택 (맵 선택 창 위쪽)
    const gg = $('gameGrid'); gg.innerHTML = '';
    for (const [k, T] of Object.entries(GAME_TYPES)) {
      const b = h('button', 'game-opt' + (k === SETTINGS.game ? ' on' : '') + (lock && !lock.leader ? ' lock' : '')); b.type = 'button'; b.dataset.k = k;   // data-k: 온라인 매칭 인원 배지 (10_mm.js)
      const nb = h('b', '', T.name); if (T.nw) nb.appendChild(h('em', 'go-new', 'NEW')); b.appendChild(nb); b.appendChild(h('span', '', T.desc));   // v35 새 모드 표시
      b.addEventListener('click', () => {
        Audio.init(); Audio.ui();
        if (lock && !lock.leader) { showLobbyNote('모드와 맵은 방장만 바꿀 수 있습니다'); return; }
        SETTINGS.game = k; if (T.dm && SETTINGS.queue !== 'normal') SETTINGS.queue = 'normal';
        saveSettings(); renderLobby(); if (lock) Party.settingsChanged();
      });
      gg.appendChild(b);
    }
    // 맵 선택 창
    const mg = $('mapGrid'); mg.innerHTML = '';
    // 데스매치·대결: 아레나 4곳 + 무작위 (v22) · 배틀로얄: 섬 맵들
    const MA = dm ? modeArenas(SETTINGS.game) : null;   // v37 차량 난투: 전용 경기장 3곳 + 무작위
    const ents = dm ? [['random', null]].concat(MA.map((k) => [k, MAPS[k]])) : Object.entries(MAPS).filter(([, M]) => !M.training && !M.arena);
    for (const [k, M] of ents) {
      const on = dm ? k === arenaPick() : k === SETTINGS.map, b = h('button', 'map-opt' + (on ? ' on' : '')); b.type = 'button'; b.dataset.k = k;
      const im = h('div', 'mo-img');
      if (M) im.style.backgroundImage = `url(${LOBBY_ART[k] || LOBBY_ART.arena || LOBBY_ART.kalden})`; else arenaMosaic(im);
      im.appendChild(h('em', M && M.big && M.half >= 2000 ? 'big' : M && M.snow ? 'xmas' : '', !M ? `${MA.length}곳 중 하나` : M.wall ? `${M.wall * 2}×${M.wall * 2}m` : M.big && M.half >= 2000 ? `${mapSize(k)} · 렉 주의` : M.snow ? `${mapSize(k)} · 크리스마스` : M.arena ? '72×72m' : mapSize(k)));
      const tx = h('div', 'mo-txt'); tx.appendChild(h('b', '', M ? M.name.replace(/\s*\(.*\)$/, '') : '무작위'));
      tx.appendChild(h('span', '', M ? M.desc : `경기마다 ${MA.length}곳 중 한 곳 (같이 하기·온라인 매칭은 방장이 뽑음)`));
      tx.appendChild(h('span', '', !M ? (SETTINGS.game === 'derby' ? '차량 난투' : '데스매치·대결') : M.derby ? (k === 'bowl' ? 'v37 넓어짐 · 차량 난투 전용' : 'v37 새 경기장 · 차량 난투 전용') : M.arena ? (k === 'arena' ? '데스매치·대결' : 'v22 새 아레나 · 데스매치·대결') : `봇 최대 ${mapMaxBots(k)}명`));
      b.appendChild(im); b.appendChild(tx);
      b.addEventListener('click', () => {
        if (lock && !lock.leader) { showLobbyNote('모드와 맵은 방장만 바꿀 수 있습니다'); return; }
        if (dm) SETTINGS[arenaKey(SETTINGS.game)] = k; else SETTINGS.map = k;
        saveSettings(); Audio.init(); Audio.ui(); renderLobby(); if (lock) Party.settingsChanged();
        if (M && M.big && M.half >= 2000) { const mw = $('mapWarn'); mw.classList.remove('flash'); void mw.offsetWidth; mw.classList.add('flash'); }
      });
      mg.appendChild(b);
    }
    // v36 차량 난투: 내 차 고르기 (경기 전 · 파티원도 각자 고름 — 외형 묶음 look.dc 로 모두에게) · 장착한 차량 스킨 모습 그대로
    if (dm && SETTINGS.game === 'derby') {
      const X = DMX.derby, wrap = h('div', 'dcar-pick'), vl = Eco.vlook(), mine = X.myCar();
      wrap.appendChild(h('h4', '', '내 차 고르기 — 차마다 능력 두 가지(' + (IS_TOUCH ? '능력 버튼 두 개' : 'Q · R 키') + ')와 특징이 다릅니다'));
      const val = (t, k) => k === 'hp' ? VEH_TYPES[t].hp / (X.DCAR[t].dk || 1) : VEH_TYPES[t][k];   // v36.2 내구도 = 받는 피해 배수까지 친 실제 버티는 정도 (오토바이 ×0.32 · v37.3 말 ×0.205)
      const MX = { kmh: 0, hp: 0, mass: 0 }; for (const t of X.DCAR_KEYS) for (const k in MX) MX[k] = Math.max(MX[k], val(t, k));
      for (const t of X.DCAR_KEYS) {
        const A = X.DCAR[t], VT = VEH_TYPES[t], sk = vl[t] && VSKINS[vl[t]] ? vl[t] : null, b = h('button', 'dcar-opt' + (t === mine ? ' on' : '')); b.type = 'button';
        b.style.setProperty('--c', '#' + A.col.toString(16).padStart(6, '0'));
        try { const src = sk ? Shop.vehThumb(sk) : Shop.vehBaseThumb(t); if (src) { const im = h('img'); im.src = src; im.alt = ''; b.appendChild(im); } } catch (e) { /* 그림 없이 */ }
        if (sk) b.appendChild(h('em', 'dc-sk', VSKINS[sk].name));
        const nm = h('b', '', VT.name); nm.appendChild(h('small', '', A.role)); b.appendChild(nm);
        b.appendChild(h('span', 'dc-ab', (IS_TOUCH ? '' : 'Q ') + '「' + A.ab + '」 · ' + A.cd + '초')); b.appendChild(h('span', 'dc-tx', A.abD));
        b.appendChild(h('span', 'dc-ab', (IS_TOUCH ? '' : 'R ') + '「' + A.ab2 + '」 · ' + A.cd2 + '초')); b.appendChild(h('span', 'dc-tx', A.ab2D)); b.appendChild(h('span', 'dc-tx', A.trait));
        const st = h('div', 'dc-st'); for (const [lb, k] of [['속도', 'kmh'], ['내구도', 'hp'], ['무게', 'mass']]) { st.appendChild(h('span', '', lb)); const bar = h('i'); bar.style.setProperty('--w', Math.round(val(t, k) / MX[k] * 100) + '%'); st.appendChild(bar); }
        b.appendChild(st);
        b.addEventListener('click', () => { Audio.init(); Audio.ui(); SETTINGS.dcar = t; saveSettings(); renderLobby(); });
        wrap.appendChild(b);
      }
      mg.appendChild(wrap);
    }
    $('mapWarn').hidden = dm || !(MP.big && MP.half >= 2000);
    if (!dm && MP.big && MP.half >= 2000) $('mapWarn').textContent = `⚠ 대형 맵(${mapSize(SETTINGS.map)})은 기기 성능에 따라 렉이 걸릴 수 있습니다. 로딩에 ${MP.half >= 4000 ? '수십 초' : '십여 초'}가 걸리고 메모리를 많이 씁니다(휴대폰은 경기 설정에서 봇 수를 줄이는 것을 권장). 봇 최대 ${maxB}명 · 차량 ${MP.veh || 170}대 · 한 판 약 ${mins}분.`;
    // 출격 버튼 · 요약
    const humans = Math.min(partyN, TS), mateBots = Math.max(0, Math.min(TS, total) - humans);
    if (dm) { const dts = dmTeamSize(SETTINGS.game), dg = isDuel(SETTINGS.game); $('matchBrief').textContent = `${GT.name} · ${arenaLabel(arenaPick())} · ${TIMES_KO[SETTINGS.time] || ''} · ${dts} 대 ${dts} (${partyN > 1 ? `파티 ${partyN}명 + ` : ''}봇 ${Math.max(0, dts * 2 - partyN)}명, ${DIFFICULTY_NAMES[SETTINGS.difficulty]}) · 목표: ${dg ? `먼저 ${DUEL_RULES.win}라운드 (라운드 ${DUEL_RULES.round}초)` : `먼저 ${dmRules(SETTINGS.game).killTarget}킬 (최대 ${dmRules(SETTINGS.game).timeLimit / 60}분)`}`; }
    else $('matchBrief').textContent = `${hc ? '하드코어 랭크전 · ' : ranked ? '랭크전 · ' : ''}${MAPS[SETTINGS.map].name} · ${MODES[SETTINGS.mode].name} · ${TIMES_KO[SETTINGS.time] || ''} · 봇 ${nb}명(${ranked ? '자동' : DIFFICULTY_NAMES[SETTINGS.difficulty]}) · ${TS > 1 ? `${sqName}(${TS}인 팀 · ${partyN > 1 ? `파티 ${humans}명` : '나'}${mateBots ? ` + 봇 ${mateBots}명` : ''}) · 목표: ${nTeams}팀 중 최후의 팀` : `목표: ${total}명 중 최후의 1인`}`;
    $('playBtn').classList.toggle('ranked', ranked); $('playBtn').classList.toggle('hc', hc); $('playBtn').querySelector('span').textContent = hc ? '하드코어 출격' : ranked ? '랭크 출격' : '출격';
    $('playSub').textContent = dm ? `${GT.name} · ${SETTINGS.game === 'derby' ? VEH_TYPES[DMX.derby.myCar()].name + ' · ' + arenaLabel(arenaPick()) : arenaLabel(arenaPick())}` : ranked ? `${MAPS[SETTINGS.map].name} · ${rs.label}` : `${sqName} · ${MAPS[SETTINGS.map].name} · ${DIFFICULTY_NAMES[SETTINGS.difficulty]}`;
    if (lock) Party.decoratePlay();
    MM.decorate();   // 온라인 매칭 켬/끔 · 매칭 중이면 '매칭 취소' (10_mm.js)
    setTab(lobbyTab);
    EvBR.lobby();   // 이벤트: 돌아오기 링크·경기 중 받은 탈출 알림 처리 + 빨간 점
  }
  const TIMES_KO = { day: '낮', dusk: '저녁' };
  // 소식 카드: 6초마다 바뀜, 누르면 해당 화면으로
  let newsI = 0, newsT = null, rankBanner = null;
  const NEWS = [
    { tag: 'v42.7 저격 스킨', h: '새 UPGRADE 저격 스킨', title: 'UPGRADE 저격 스킨 둘 — Win94 「ABYSS TIDE」 접쇠 강철과 소용돌이 · AWM 「ROSE NOIR」 검은 장미와 가시덩굴 — LEVEL 7 까지 미리 보기 (UPGRADE LAB)', img: () => { try { return Shop.gunThumb('awm', 'up_awm_rose_l5') || Shop.gunThumb('win94', 'up_win94_tide_l5'); } catch (e) { return LOBBY_ART.vehicles; } }, act: () => UpgLab.open(Math.random() < 0.5 ? 'up_awm_rose' : 'up_win94_tide') },
    { tag: 'v36.1 알림', h: '휴대폰 · PC 알림 받기', s: '새 업데이트 · 공지 · 내 건의 글 답변, 가끔 보상 · 전투 소식을 알림으로 — 눌러서 켜기 (설정 › 기타)', img: () => Push.banner(), act: () => Push.openAsk() },
    { tag: 'v37.4 차량 난투', h: '세단 · UAZ · 픽업 강화', title: '차량 난투 — 세단 · UAZ · 픽업이 더 단단하고 세게: 니트로 박치기 · 수리 보호막 · 강철 범퍼 기절 · 11m 지면 강타 · 불바다 기름통 · 불붙은 고철 산탄 (내 차 고르기)', img: () => LOBBY_ART.quarry || LOBBY_ART.bowl, act: () => G.ui('mapPick') },
    { tag: 'v35 새 모드', h: '난투전 · 차량 난투', title: '난투전 — 총 없이 근접 무기와 투척 무기로 4 대 4 · 차량 난투 — 크래시 볼에서 차로 들이받아 부수기, 수리 렌치 (모드 고르기)', img: () => LOBBY_ART.bowl || LOBBY_ART.arena, act: () => G.ui('mapPick') },
    { tag: 'v30.5 튜토리얼', title: '튜토리얼 10가지 — 기본 조작 + 로비 · 경기 고르기 · 창고 · 상점 · 미션 · 랭크 · 친구 · 설정 · 경기 규칙 화면 안내 · 하나 끝낼 때마다 골드 탄피, 다 끝내면 칭호 「척척박사」', img: () => LOBBY_ART.training || LOBBY_ART.vehicles, act: () => TutTour.open() },
    { tag: 'v30.1 오늘의 스킨', title: '상점 개편 · 오늘의 스킨 — 1시간마다 새 스킨 3개(기본부터 엡실론·EXCLUSIVE·UPGRADE 까지), 골드 탄피나 공방 재료로 · 미리 바꾸는 재설정 (상점)', img: () => { try { return Shop.dsArt() || LOBBY_ART.vehicles; } catch (e) { return LOBBY_ART.vehicles; } }, act: () => { setTab('shop'); const b = document.querySelector('#shopTabs [data-st=daily]'); if (b && !b.classList.contains('on')) b.click(); } },
    { tag: 'v28.9 공방 금고', h: 'UPGRADE 스킨 공방 금고', title: `UPGRADE 총기 스킨 5종(ION SOVEREIGN · PRISM VEIL · NIGHTFALL PROTOCOL · ABYSS TIDE · ROSE NOIR)을 뽑는 공방 금고 — ${FORGE_PITY}번 안에 반드시 하나 · 얻은 스킨은 재료로 LEVEL ${UPG_MAX} 까지 (상점)`, img: () => { try { return Shop.crateThumb('forge'); } catch (e) { return LOBBY_ART.vehicles; } }, act: () => { setTab('shop'); const b = document.querySelector('#shopTabs [data-st=gacha]'); if (b) b.click(); } },
    { tag: 'v23 랭크 개편', title: '이터널 위 상위 티어 4종 — 노바 · 셀레스티얼 · 이클립스 · 제니스 · 승급전 · 티어 승급 컷신 · 전용 칭호와 테두리 (티어표 보기)', img: () => rankBanner, act: () => G.ui('ranks') },
    { tag: '콜라보 이벤트', title: `LOW WATER 생존 이벤트 — 수력발전소 공포 게임 LOW WATER 에서 CHAPTER 01 을 끝내면 골드 탄피 ${LW_EVENT.gold.toLocaleString()} + 칭호 ‘${LW_EVENT.title}’ (계정마다 1번)`, img: () => EvLW.banner(), act: () => EvBR.open() },
    { tag: '새 이벤트', title: `백룸 완전 탈출 — THE BACKROOMS 를 12가지 방법으로 모두 탈출하면 골드 탄피 ${BR_EVENT.gold12.toLocaleString()} + 칭호·테두리 ‘${BR_EVENT.title12}’ + 사진 ‘Level 0’ (계정마다 1번)`, img: () => EvBR.banner('all'), act: () => EvBR.open() },
    { tag: 'v23 경기 이어하기', h: '나가도 경기 이어하기', title: '새로고침·뒤로가기로 나가도 아직 끝나지 않은 경기라면 다시 들어갈지 물어봄 — 같이 하던 경기도 이어서 (업데이트 로그 보기)', img: () => LOBBY_ART.kalden, act: () => ChangeLog.open() },
    { tag: 'v22 투척·근접 무기', h: '투척 무기 4종 · 근접 무기', title: '화염병 · 섬광탄 · 충격 수류탄 · 자기장 수류탄 · 근접 무기 4종(4번) · 진통제 · 자동 줍기 (업데이트 로그 보기)', img: () => { try { return Models.icon('molotov') || LOBBY_ART.vehicles; } catch (e) { return LOBBY_ART.vehicles; } }, act: () => ChangeLog.open() },
    { tag: 'v22 새 아레나', title: '데스매치·대결 아레나 3곳 추가 — 녹슨 공장 · 모래 사원 · 골목 마을 (72×72m, 맵 선택에서 고르거나 무작위)', img: () => LOBBY_ART.factory || LOBBY_ART.arena, act: () => G.ui('mapPick') },
    { tag: 'v22 새 맵', title: '크리스마스 섬(1.5km) — 눈 덮인 섬 · 북극성 광장 큰 트리 · 산타 공방 · 얼어붙은 호수 · 모든 맵의 집 외형 개편 (맵 선택)', img: () => LOBBY_ART.xmas || LOBBY_ART.kalden, act: () => G.ui('mapPick') },
    { tag: 'v22 온라인 매칭', title: '온라인 매칭 · 스타트 섬 — 같은 모드를 고른 사람끼리 한 경기로, 빈자리는 AI · 시작 전 25초 스타트 섬 (업데이트 로그 보기)', img: () => LOBBY_ART.kalden, act: () => ChangeLog.open() },
    { tag: 'v21 판처파우스트 스킨', title: "핵탄두 · SANTA'S DELIVERY · EVENT HORIZON — 터지면 버섯구름 · 큰 선물 상자 · 큰 블랙홀 (업데이트 로그 보기)", img: () => { try { return Shop.gunThumb('pzf', 'e_pzf_horizon') || Models.icon('pzf'); } catch (e) { return LOBBY_ART.vehicles; } }, act: () => ChangeLog.open() },
    { tag: 'v21 무기', title: '판처파우스트 — 보급상자에서만 나오는 1회용 대전차 로켓 · 직격하면 사람·차량을 한 번에 파괴 (업데이트 로그 보기)', img: () => { try { return Models.icon('pzf') || LOBBY_ART.vehicles; } catch (e) { return LOBBY_ART.vehicles; } }, act: () => ChangeLog.open() },
    { tag: '크리스마스', title: '크리스마스 상자 — 겨울 옷·총기·차량 스킨 · 새 등급 EXCLUSIVE (루돌프 썰매 · 전용 처치 효과 총 · 빛나는 옷)', img: () => { try { return Shop.crateThumb('xmas'); } catch (e) { return LOBBY_ART.vehicles; } }, act: () => { setTab('shop'); const b = document.querySelector('#shopTabs [data-st=gacha]'); if (b) b.click(); } },
    { tag: '콜라보 이벤트', title: `THE BACKROOMS 탈출 이벤트 — 어떤 방법으로든 탈출 1회 → 골드 탄피 ${BR_EVENT.gold.toLocaleString()} + 칭호 ‘${BR_EVENT.title}’ (계정마다 1번)`, img: () => EvBR.banner(), act: () => EvBR.open() },
    { tag: '이벤트', title: '골드 탄피 이벤트 — 골드 러시 · 행운의 골드 상자 · 매치 보너스 · 주간 챌린지 · 현상금', img: () => LOBBY_ART.vehicles, act: () => { setTab('shop'); const b = document.querySelector('#shopTabs [data-st=event]'); if (b) b.click(); } },
    { tag: '상점', title: '상점 — 총기·옷·차량·크리스마스 상자 · 교환소 · 미션·출석 보상', img: () => LOBBY_ART.vehicles, act: () => setTab('shop') },
    { tag: '친구·파티', title: '친구·파티 — 친구와 같은 팀으로 출격 (로그인 후 친구 버튼)', img: () => LOBBY_ART.kalden, act: () => Social.openPanel() },
    { tag: '모드', title: '팀 데스매치 · 웨폰 데스매치 — 4 대 4, 먼저 40킬', img: () => LOBBY_ART.arena, act: () => G.ui('mapPick') },
    { tag: '차량', title: '말부터 오토바이까지 여러 차량 — 팀원과 함께 타고 동승석에서 사격', img: () => LOBBY_ART.vehicles, act: () => G.ui('help') },
    { tag: '모드', title: '듀오·스쿼드 — 기절·부활, 핑(Y)으로 팀원 지휘', img: () => LOBBY_ART.kalden, act: () => G.ui('matchCfg') },
    { tag: '대형 맵', title: '8×8km 노르덴 — 봇 99명과 출격', img: () => LOBBY_ART.norden, act: () => G.ui('mapPick') },
    { tag: '랭크전', title: '배치고사 3판 · 아이언부터 제니스까지', img: () => rankBanner, act: () => G.ui('ranks') },
  ];
  function makeRankBanner() {
    const c = document.createElement('canvas'); c.width = 720; c.height = 240; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 720, 240); gr.addColorStop(0, '#1a1230'); gr.addColorStop(1, '#3a2363'); g.fillStyle = gr; g.fillRect(0, 0, 720, 240);
    const tiers = [9, 10, 11, 12, 13]; let n = 0;   // v23: 이터널 + 상위 티어 4종
    tiers.forEach((t, i) => { const im = new Image(); im.onload = () => { const s = 96 + i * 14; g.drawImage(im, 60 + i * 130 - s / 2 + 30, 112 - s / 2, s, s); if (++n === tiers.length) { rankBanner = c.toDataURL('image/jpeg', 0.85); showNews(0); } }; im.src = Rank.emblem(t, t === 13 ? 0 : 1, 160); });
  }
  // v33.3 소식 카드 개편: 긴 문장을 짧은 제목(h — 없으면 ' — ' 앞) + 설명 두 줄(s)로 나누고, 끝의 '(… 보기)' 같은 안내는 오른쪽 아래 바로가기 글자로
  const CTA_RE = /\s*\(([^()]*(?:보기|상점|맵 선택|눌러서 설치))\)\s*$/;
  function newsText(N) {
    let t = String(N.title || ''), cta = '자세히';
    const m = t.match(CTA_RE); if (m) { t = t.slice(0, m.index); cta = m[1].replace(/ 보기$/, ''); }
    let hd = N.h, sub = N.s;
    if (!hd) { const i = t.indexOf(' — '); if (i > 0) { hd = t.slice(0, i); sub = sub || t.slice(i + 3); } else { hd = t; sub = sub || ''; } }
    else if (sub == null) { const i = t.indexOf(' — '); sub = i > 0 && t.slice(0, i).length <= 14 ? t.slice(i + 3) : t; }
    return { hd, sub, cta };
  }
  function showNews(dir) {
    const n = NEWS.length, k = ((newsI % n) + n) % n, N = NEWS[k], src = N.img(), T = newsText(N), card = $('newsCard');
    $('newsImg').style.backgroundImage = src ? `url(${src})` : 'none'; $('newsTag').textContent = N.tag; $('newsTitle').textContent = T.hd; $('newsSub').textContent = T.sub; $('newsCta').textContent = T.cta;
    $('newsCnt').textContent = `${k + 1} / ${n}`; card.setAttribute('aria-label', `소식 ${k + 1}/${n}: ${N.tag} — ${T.hd}`); card.title = `${T.hd}${T.sub ? ' — ' + T.sub : ''}`;
    if (dir !== 0) { card.classList.remove('swap', 'run'); void card.offsetWidth; card.classList.add('swap', 'run'); }
  }
  // 손으로 넘기면 6초 타이머를 처음부터
  function newsTimer() { clearInterval(newsT); newsT = setInterval(() => { if (G.state === 'lobby' && !$('lobby').hidden) { newsI++; showNews(1); } }, 6000); }
  function newsGo(d) { newsI += d; showNews(d); newsTimer(); Audio.init(); Audio.ui(); }
  // v23 조건부 소식 카드 (10_app.js 앱 설치): on 이면 맨 앞에 넣고 바로 그 카드를 보여 줌 · 아니면 뺌 (같은 tag 는 한 장만)
  function news(card, on) { const i = NEWS.findIndex((N) => N.tag === card.tag); if (i >= 0) NEWS.splice(i, 1); if (on) { NEWS.unshift(card); newsI = 0; } showNews(on ? 1 : 0); }
  function setupLobby() {
    $('botsRange').addEventListener('input', (e) => { const L = Party.lockInfo(); if (L && !L.leader) { e.target.value = SETTINGS.bots; showLobbyNote('파티 설정은 방장만 바꿀 수 있습니다'); return; } SETTINGS.bots = parseInt(e.target.value, 10); $('botsVal').textContent = SETTINGS.bots; saveSettings(); renderLobby(); });
    $('playBtn').addEventListener('click', () => { Audio.init(); Audio.ui(); G.startMatch(); });
    $('jumpBtn').addEventListener('pointerdown', (e) => { e.stopPropagation(); Input.press('interact'); });
    $('chuteBtn').addEventListener('pointerdown', (e) => { e.stopPropagation(); Input.press('interact'); });
    document.querySelectorAll('[data-ui]').forEach(b => b.addEventListener('click', () => { Audio.init(); Audio.ui(); G.ui(b.dataset.ui); }));
    document.querySelectorAll('#hudButtons [data-tap]').forEach(b => b.addEventListener('pointerdown', (e) => { e.stopPropagation(); Input.press(b.dataset.tap); }));
    document.querySelectorAll('#lbTabs button').forEach((b) => b.addEventListener('click', () => { Audio.init(); Audio.ui(); setTab(b.dataset.tab); }));
    document.querySelectorAll('[data-tab-go]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); Audio.init(); Audio.ui(); setTab(b.dataset.tabGo); }));
    { // v33.3 소식 카드: 누르면 그 화면으로 · ‹ › 또는 옆으로 밀어 넘기기 · Enter
      const card = $('newsCard'); let sx = null, swiped = false;
      const open = () => { Audio.init(); Audio.ui(); const n = NEWS.length; NEWS[((newsI % n) + n) % n].act(); };
      $('newsPrev').addEventListener('click', (e) => { e.stopPropagation(); newsGo(-1); });
      $('newsNext').addEventListener('click', (e) => { e.stopPropagation(); newsGo(1); });
      card.addEventListener('pointerdown', (e) => { sx = e.clientX; swiped = false; });
      card.addEventListener('pointerup', (e) => { if (sx != null && Math.abs(e.clientX - sx) > 36) { swiped = true; newsGo(e.clientX < sx ? 1 : -1); } sx = null; });
      card.addEventListener('pointercancel', () => { sx = null; });
      card.addEventListener('click', () => { if (swiped) { swiped = false; return; } open(); });
      card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } else if (e.key === 'ArrowLeft') newsGo(-1); else if (e.key === 'ArrowRight') newsGo(1); });
    }
    MM.setup();   // 출격 옆 '온라인 매칭' 켬/끔 · 매칭 카드 (10_mm.js)
    EvBR.init();   // 상단 '이벤트' (10_event.js)
    ChangeLog.init();   // 메뉴 → 업데이트 로그 (10_changelog.js)
    Board.init();   // v24.5 메뉴 → 건의 게시판 (10_board.js)
    if (!store.set('probe', 1)) $('storeNote').textContent = '이 브라우저에서는 기록을 저장할 수 없어 이번 세션에만 유지됩니다.';
    showNews(1); newsTimer();
    try { makeRankBanner(); } catch (e) { /* 엠블럼 없이도 동작 */ }
    renderLobby(); setupMapClick();
  }
  // 예상 경기 시간(분): 자기장 단계 합 × 모드 배율
  function matchMinutes() {
    const M = MAPS[SETTINGS.map], ph = M.zone || Zone.basePhases, sc = MODES[SETTINGS.mode].zoneScale;
    const tot = ph.reduce((a, q) => a + q.wait + q.shrink, 0) * sc, F = Zone.firstPlan(SETTINGS.map, sc);   // v36.11 첫 대기·첫 축소는 Zone 이 정함
    return (tot + F.w0 - ph[0].wait * sc + ph[0].shrink * sc * (F.k0 - 1)) / 60 + 1;
  }
  // 로비 알림: 한 칸을 덮어쓰지 않고 최대 3줄까지 쌓아 보여 줌 (예전에는 새 알림이 오면 읽기 전의 긴 알림이 지워졌다)
  //  · 글이 길수록 오래(3.5~10초) · 같은 글이 이미 떠 있으면 시간만 다시 잼 · 넘치면 가장 오래된 줄부터 내림
  const notes = [];
  function dropLobbyNote(it) { const i = notes.indexOf(it); if (i < 0) return; notes.splice(i, 1); clearTimeout(it.t); it.el.remove(); if (!notes.length) $('lbNote').hidden = true; }
  function showLobbyNote(msg, ms) {   // ms: 오래 보여 줄 안내 (게임 버전 다름 등) — 없으면 글 길이로
    const box = $('lbNote'); msg = String(msg); let it = notes.find((x) => x.msg === msg);
    if (!it) { it = { msg, el: h('div', '', msg) }; notes.push(it); box.appendChild(it.el); while (notes.length > 3) dropLobbyNote(notes[0]); }
    clearTimeout(it.t); it.t = setTimeout(() => dropLobbyNote(it), ms || Math.min(10000, Math.max(3500, 1200 + msg.length * 70))); box.hidden = false;
  }
  // 승급전 연속 성공 칸: 채운 칸 n / 전체 need (fail: 이번에 실패한 칸을 빨갛게)
  const pipsHTML = (n, need, fail) => Array.from({ length: need }, (_, i) => `<i class="${i < n ? 'on' : fail && i === n ? 'x' : ''}"></i>`).join('');
  // 티어표 — v23: 이터널 위 상위 티어 4종은 따로 (승급전 · 단계 5→1 · 200 RP)
  function renderRanks() {
    const g = $('tierGrid'); g.innerHTML = ''; const cur = Rank.placed() ? Rank.mine() : null;
    let sg = null;
    RANK_TIERS.forEach((T, t) => {
      if (T.sup && !sg) { g.appendChild(h('div', 'tier-sep', '상위 티어 — 이터널 1(4000 RP)에서 승급전을 통과해야 오를 수 있는, 격이 다른 티어')); sg = h('div', 'tier-sup'); g.appendChild(sg); }
      const d = h('div', 'tier' + (cur && cur.t === t ? ' me' : '') + (T.sup ? ' sup sup-' + T.id : '')), im = h('img'); im.src = Rank.emblem(t, cur && cur.t === t ? cur.div : t === RANK_TIERS.length - 1 ? 0 : T.sup ? 5 : 1, 160);   // v37.6 제니스는 단계 명판 없음 im.alt = '';
      const b0 = T.sup ? SUP.base + (t - SUP.t0) * SUP.span : 0;
      d.appendChild(im); d.appendChild(h('b', '', T.name));
      d.appendChild(h('span', '', !T.sup ? (t === 9 ? '3600–4000 RP' : `${t * 400}–${t * 400 + 399} RP`) : t === RANK_TIERS.length - 1 ? `${b0} RP 이상` : `${b0}–${b0 + SUP.span} RP`));
      if (T.sup) d.appendChild(h('span', 'tier-ser', `승급전 ${SUP.need[t - SUP.t0]}연속`));
      const mx = Rank.mixOf(t); if (mx && mx[3]) d.appendChild(h('span', 'tier-ext', `익스트림 봇 ${mx[3]}%`));
      (T.sup ? sg : g).appendChild(d);
    });
    const ul = $('rankRules'); ul.innerHTML = '';
    const st = Rank.state, se = Rank.series();
    [`레벨 3부터 참여할 수 있습니다. 처음 3판은 배치고사이며, 결과에 따라 시작 티어가 정해집니다(최대 플래티넘 1).`,
      `아이언~이터널은 4 → 3 → 2 → 1 단계로 올라갑니다. 한 단계는 100 RP, 한 티어는 400 RP입니다.`,
      `RP는 순위(상위일수록 크게), 우승, 처치, 가한 피해로 오르고, 하위권이면 내려갑니다. 높은 티어일수록 오르기 어렵습니다.`,
      `상위 티어 노바 · 셀레스티얼 · 이클립스는 5 → 4 → 3 → 2 → 1 단계, 한 단계 200 RP입니다. 최고 티어 제니스는 단계가 없습니다. 티어 끝(이터널 1 · 노바 1 · 셀레스티얼 1 · 이클립스 1)에 닿으면 RP가 멈추고 승급전이 열립니다.`,
      `승급전: 칼덴 섬은 10위 안, 키나루 · 크리스마스 섬은 13위 안, 노르덴은 17위 안에 들고 처치 ${SERIES_KILLS} 이상이면 1회 성공(우승은 처치 수와 상관없이 성공). 연속 성공 ${SUP.need.join(' → ')}번(노바 → 셀레스티얼 → 이클립스 → 제니스)이면 다음 티어 5단계로 오릅니다(제니스는 단계 없이 바로 제니스). 한 번이라도 실패하면 연속 기록은 0부터 — RP는 깎이지 않습니다. 승급전 봇은 95%가 익스트림입니다.`,
      `잠수 추적(승급전 · 하드코어): 땅에 내리고 1분이 지난 뒤, 반경 ${HUNT.R}m 안에서 ${HUNT.idle}초 동안 한 번도 피해를 주지 않으면 가까운 봇들이 대략적인 위치를 알아채고 찾아옵니다(${HUNT.warn}초 전에 경고). 움직이거나 싸우면 풀립니다.`,
      `한 번 오른 상위 티어 밑으로는 떨어지지 않습니다. 제니스부터는 상한 없이 RP만 쌓이고, 제니스끼리는 랭킹(랭크 티어 — RP 순)으로 순위를 가립니다. 상위 티어에 오르면 그 티어의 칭호와 전용 테두리를 얻습니다.`,
      `봇 수는 고정(기본 맵·키나루 74명, 노르덴 99명)이고 봇 난이도는 티어가 높을수록 어려워집니다. 골드부터 익스트림 봇(어려움보다 조준·반응·무빙·판단이 한 단계 위)이 섞이고, 이터널은 절반, 상위 티어는 60~88%가 익스트림입니다. 경기 도중 나가면 패배 처리와 추가 감점이 있습니다(승급전이면 실패).`,
      Rank.placed() ? `현재 ${cur.label}${se ? ` · 승급전 연속 ${se.n} / ${se.need}` : ''} · ${st.rp} RP · 최고 ${Rank.peakTier().label} · 랭크 ${st.games}판 ${st.wins}승` : `배치고사 ${st.placed} / 3 진행`].forEach((t) => ul.appendChild(h('li', '', t)));
    // 하드코어 티어표
    const hg = $('hcGrid'); if (!hg) return; hg.innerHTML = '';
    const ok = Rank.hcOk(), H = Rank.hc, hcur = ok ? Rank.hcTierOf(H.rp) : null, PERK = ['', '', '칭호·테두리', '칭호·테두리', '칭호·테두리'];
    HC_TIERS.forEach((T, t) => {
      const d = h('div', 'tier' + (hcur && hcur.t === t ? ' me' : '')), im = h('img'); im.src = Rank.hcEmblem(t, hcur && hcur.t === t ? hcur.div : t === 4 ? 0 : 1, 160);   // v37.6 오버로드는 단계 명판 없음 im.alt = '';
      d.appendChild(im); d.appendChild(h('b', '', T.name)); d.appendChild(h('span', '', t === 4 ? '1600 RP 이상' : `${t * 400}–${t * 400 + 399} RP`));
      if (PERK[t]) d.appendChild(h('span', 'tier-perk', PERK[t]));
      hg.appendChild(d);
    });
    const hl = $('hcRules'); hl.innerHTML = '';
    [`일반 랭크에서 최고 다이아 4 이상을 찍어 본 사람만 참여할 수 있습니다 (파티면 파티원 모두). 배치고사 없이 스토커 4부터 시작합니다.`,
      `티어는 스토커 · 헌터 · 슬레이어 · 리퍼 · 오버로드 5종. 스토커~리퍼는 4 → 3 → 2 → 1 단계(한 단계 100 RP), 최고 티어 오버로드는 단계 없이 RP만 쌓이고 오버로드끼리는 랭킹(하드코어 — RP 순)으로 순위를 가립니다.`,
      `봇은 전원 익스트림. 일반 랭크보다 티어 세금과 하위권·탈주 감점이 큽니다. 슬레이어 · 리퍼 · 오버로드에 오르면 그 티어의 칭호와 테두리를 얻습니다(최고 기록 기준, 계정 정보에서 장착).`,
      `순위 점수는 싸운 만큼만 받습니다 — 처치 2(또는 피해 300)면 전부, 한 번도 싸우지 않았으면 20%만. 숨어서 순위만 올려서는 RP가 오르지 않습니다. 한곳에 숨어 있으면 봇들이 찾아옵니다(잠수 추적).`,
      ok ? `현재 ${hcur.label} · ${H.rp} RP · 최고 ${Rank.hcTierOf(H.peak || 0).label} · 하드코어 ${H.games || 0}판 ${H.wins || 0}승` : `잠김 — 일반 랭크 최고 ${Rank.placed() ? Rank.peakTier().label : '배치고사 전'}`].forEach((t) => hl.appendChild(h('li', '', t)));
  }
  function showResult(win, p, total) {
    $('resultPanel').hidden = false; releaseLock();
    const team = G.teamSize > 1, place = win ? 1 : G.place;
    $('resKicker').textContent = win ? (team ? '최후의 팀' : '최후의 1인') : (team ? '팀 탈락' : '탈락');
    $('resTitle').textContent = win ? (team ? (p.alive ? '우승! 팀이 마지막까지 살아남았습니다' : '팀 우승! 팀원이 끝까지 버텼습니다') : '우승! 마지막까지 살아남았습니다') : (place <= Math.max(2, Math.round(total / 5)) ? '아깝습니다. 상위권 생존' : '다음 강하에서 다시 도전하세요');
    $('resRank').textContent = '#' + place; $('resOf').textContent = '/ ' + total + (team ? '팀' : '');
    $('resKills').textContent = p.kills; $('resTime').textContent = fmtTime(p.alive ? G.matchT || G.time : p.deathTime);   // v23 우승 축하 시간은 빼고
    $('resDmg').textContent = Math.round(p.damageDealt); $('resAcc').textContent = accText(); $('resXp').textContent = '+' + G.lastXp;
    let note = G.statsSaved ? '기록이 저장되었습니다.' : '이 브라우저에서는 기록이 저장되지 않았습니다 (게임은 계속 가능).';
    if (team) { const ms = G.teams[p.team].members; note = `팀 처치 ${ms.reduce((a, m) => a + m.kills, 0)} · 내가 기절시킴 ${p.knocks} · 부활시킴 ${p.revives} — ` + note; }
    if (G.hostGone) note = '방장의 연결이 끊겨 경기가 끝났습니다. ' + note;
    if (p.goldAmt) note = `${GOLD_NAME} +${p.goldAmt} 주움 · ` + note;
    if (Eco.claimable()) note += ' 미션 탭에서 받을 보상이 있습니다.';
    { const B = Eco.bpLast; if (B && B.xp) note = `배틀패스 +${B.xp}` + (B.lv > B.lv0 ? ` (${B.lv}단계 달성 · 보상 지급)` : '') + ' · ' + note; }
    $('resNote').textContent = note;
    // 랭크 결과
    const R = G.rankResult, box = $('resRanked'); box.hidden = !R; box.classList.remove('promo', 'series', 'ok', 'fail');
    const pips = $('resRkPips'); if (pips) pips.hidden = true;
    if (R) {
      const dEl = $('resRkDelta'); dEl.className = 'rp-delta';
      if (R.placement) {
        if (R.revealed) { const a = R.after; $('resEmb').src = Rank.emblem(a.t, a.div, 160); $('resRkKicker').textContent = '배치고사 완료'; $('resRkLabel').textContent = a.label; $('resRkSub').textContent = `시작 티어가 정해졌습니다 · ${a.rp} RP`; $('resRkBar').style.width = (a.top ? 100 : a.into) + '%'; dEl.textContent = ''; void box.offsetWidth; box.classList.add('promo'); }
        else { $('resEmb').src = Rank.emblem(-1, 0, 160); $('resRkKicker').textContent = '배치고사'; $('resRkLabel').textContent = `${R.step} / 3 완료`; $('resRkSub').textContent = `이번 판 점수 ${R.score} · ${3 - R.step}판 남음`; $('resRkBar').style.width = (R.step / 3 * 100) + '%'; dEl.textContent = ''; }
      } else if (R.series) {
        // v23 승급전: 연속 성공 칸 · 통과하면 새 티어 + 컷신
        const a = R.after, b = R.before, mp = MAPS[R.map] ? MAPS[R.map].name.replace(/\s*\(.*\)$/, '') : '이 맵', bar = $('resRkBar');
        $('resEmb').src = Rank.embOf(a, 160); box.classList.add('series', R.ok ? 'ok' : 'fail');
        $('resRkKicker').textContent = R.passed ? '승급전 통과 · 티어 승급!' : R.ok ? `승급전 성공 · ${R.streak} / ${R.need}` : '승급전 실패';
        $('resRkLabel').textContent = R.passed ? a.label : `${b.label} · 승급전`;
        // v23 잠수 막기: 순위 안 + 처치 2 이상 (우승은 처치 상관없이) — 실패 까닭(why)을 함께
        const nk = R.needK || SERIES_KILLS, kl = R.kills !== undefined ? R.kills : p.kills, cond = `${mp} ${R.lim}위 안 + 처치 ${nk} · 이번 #${place} · ${kl}킬`;
        const fw = R.why === 'quit' ? '탈주' : R.why === 'place' ? `${R.lim}위 밖` : R.why === 'kills' ? `처치 부족 (${kl} / ${nk})` : '';
        $('resRkSub').textContent = R.passed ? (a.top ? `최고 티어 — 이제 단계 없이 RP만 쌓입니다 · 제니스끼리는 랭킹(RP 순)으로 · ${a.rp} RP` : `${RANK_TIERS[a.t].name} 5단계부터 · 0 / ${SUP.div} RP`) : `${cond} → ${R.ok ? `${win && kl < nk ? '우승 · ' : ''}성공 (${R.need - R.streak}번 더 연속이면 ${RANK_TIERS[b.t + 1].name})` : `실패${fw ? ' — ' + fw : ''} · 연속 기록이 0부터 (RP는 그대로)`}`;
        if (pips) { pips.hidden = R.passed; pips.innerHTML = pipsHTML(R.streak, R.need, !R.ok); }
        dEl.textContent = R.ok ? '✓' : '✕'; dEl.classList.add(R.ok ? 'up' : 'down');
        bar.style.transition = 'none'; bar.style.width = (R.passed ? 0 : (R.ok ? R.streak - 1 : 0) / R.need * 100) + '%'; void bar.offsetWidth; bar.style.transition = 'width 1.2s ease-out'; bar.style.width = (R.passed ? a.pct : R.streak / R.need * 100) + '%';
        if (R.passed) { void box.offsetWidth; box.classList.add('promo'); }
      } else {
        const a = R.after; $('resEmb').src = Rank.embOf(a, 160);
        $('resRkKicker').textContent = (R.hc ? '하드코어 · ' : '') + (R.tierUp ? '티어 승급!' : R.seriesStart ? '승급전 시작!' : R.promoted ? '승급' : R.demoted ? '강등' : R.guard ? '강등 보호' : '랭크');
        $('resRkLabel').textContent = a.label + (a.series ? ' · 승급전' : '');
        $('resRkSub').textContent = (a.series ? `${RANK_TIERS[a.t + 1].name} 승급전 — 맵마다 정한 순위 안 + 처치 ${SERIES_KILLS} 이상을 ${SUP.need[a.sg]}번 연속으로 하면 승급 · 총 ${a.rp} RP` : a.top ? `${a.rp} RP · 최고 티어 — 랭킹(RP 순)으로 순위를 가립니다` : `${a.into} / ${a.need} RP · 총 ${a.rp} RP` + (R.guard ? ' · 상위 티어 밑으로는 떨어지지 않습니다' : ''))
          + (R.hc && R.lazy ? ` · 싸운 게 적어 순위 점수 −${R.lazy}` : '');   // v23 하드코어: 숨어서 받은 순위 점수는 20%만
        dEl.textContent = (R.delta >= 0 ? '+' : '') + R.delta; dEl.classList.add(R.delta >= 0 ? 'up' : 'down');
        // 막대: 이전 값에서 새 값으로
        const bar = $('resRkBar'); bar.style.transition = 'none'; bar.style.width = (R.promoted || R.demoted ? (R.promoted ? 0 : 100) : (R.before.pct != null ? R.before.pct : R.before.into)) + '%'; void bar.offsetWidth; bar.style.transition = 'width 1.2s ease-out'; bar.style.width = (a.pct != null ? a.pct : a.into) + '%';
        if (R.promoted || R.seriesStart) { void box.offsetWidth; box.classList.add('promo'); }
      }
      // v23 티어가 바뀌면 컷신 (결과 화면 위로 — 끝나면 결과 화면 그대로)
      if (R.tierUp && !R.placement && R.before && R.after) setTimeout(() => { if (G.state === 'result' && !$('resultPanel').hidden) RankFx.play(R.before, R.after, { series: !!R.series }); }, 650);
    }
  }
  // v26 회복 아이템 스킨: 다 쓴 순간 화면 가장자리가 스킨 색으로 한 번 맥박 (06·09 ItemFx.healDone)
  function skinPulse(col) { let d = $('skinPulse'); if (!d) { d = document.createElement('div'); d.id = 'skinPulse'; document.body.appendChild(d); } d.style.setProperty('--sp', '#' + (col >>> 0).toString(16).padStart(6, '0')); d.classList.remove('on'); void d.offsetWidth; d.classList.add('on'); }
  return { lobbyNote: (m, ms) => showLobbyNote(m, ms), goTab: (t) => setTab(t), news, skinPulse, whOpen: (cat, gun, skin) => { if (cat === 'veh' && gun) { if (VEH_SKIN_TYPES[gun]) whVeh = gun; gun = null; } if (/^m_/.test(cat || '')) { whMel = cat; cat = 'melee'; } else if (/^[th]_/.test(cat || '')) { const g = cat[0] === 't' ? 'throw' : 'heal'; whIt[g] = cat; cat = g; } if (whGroup(cat) === 'wear') whWear = cat; else if (whGroup(cat) === 'gear') whGear = cat; whCat = cat; if (gun) whGun = gun; setTab('custom'); renderWarehouse(); showcase(); if (gun) { const g = $('whGrid'), s = g && g.querySelector(`.wh-sec[data-gun="${gun}"]`); if (s) g.scrollTop = s.offsetTop; } if (gun && skin) Lobby.show({ kind: 'gun', gun, skin }); else if (cat === 'melee' && skin) Lobby.show({ kind: 'melee', melee: whMel.slice(2), skin }); }, skinIcon: (slot, c, k) => SKIN_ICON[slot](c, k), renderWarehouse, refreshWarehouse: () => { renderWarehouse(); showcase(); }, quick, closeQuick, spot, renderRanks, modalOpen, toast, damage, flash, hitmarker, killfeed, setLoot, focusItem, update, refreshInventory, renderInventory, openInv, closeInv, openMap, closeMap, skinKill, drawBig, renderSettings, renderLobby, setupLobby, showResult, reset() { MV.z = 1; MV.cx = MV.cz = 0; spotCallT = -99; TeamPing.reset(); document.body.classList.remove('driving', 'riding'); $('teamPanel').dataset.k = ''; $('teamPanel').innerHTML = ''; $('teamTags').innerHTML = ''; document.body.classList.remove('knocked', 'spectating', 'teammode'); $('killfeed').innerHTML = ''; $('toasts').innerHTML = ''; $('dmgRing').innerHTML = ''; closeQuick(); $('fuseHud').hidden = true; flashT = 0; $('flashFx').style.opacity = 0; $('fireVignette').style.opacity = 0; lastLootKey = ''; loot = []; $('lootList').innerHTML = ''; $('weaponPanel').dataset.k = ''; $('gearRow').dataset.k = ''; } };
})();
