// ============================================================
// 10_inv.js — v45 가방 창 (인벤토리)
//  왼쪽부터 주변 목록 · 배낭 목록 · 내 캐릭터(둘레에 헬멧·조끼·가방·근접 무기·던질 것) · 총 세 자루(총 둘레에 부착물 칸). 뒤로 경기 화면이 비친다
//  · 부착물 칸 자리: 조준경은 총 위, 나머지는 총 아래에 뒤 → 앞(개머리판 · 탄창 · 손잡이 · 총구). 그 총에 달 수 없는 칸은 보이지 않는다
//  · 한 번 누르기: 주변 = 줍기 · 총 · 근접 무기 = 들기 · 짐·부착물 칸·장비 = 설명과 할 수 있는 일
//  · 끌어 놓기(마우스 · 손가락): 주변 → 배낭/총/캐릭터 · 짐 → 땅/총/캐릭터(쓰기) · 부착물 → 다른 총/배낭/땅 · 총 → 땅/다른 칸 · 장비 → 땅
//  · 마우스: 오른쪽 클릭 = 버리기(짐·장비·총) / 떼기(부착물) · 두 번 클릭 = 쓰기·달기·고르기 · 올려 두면 아래 줄에 할 수 있는 일
//  · 손가락: 길게 누르면 자세히 (주변 물건 · 총 · 근접 무기)
//  · PC 는 창을 연 채 걸을 수 있고(WASD) 1~4 로 무기를 바꾸고 F 로 줍는다. 주변 물건 위에서 1·2 = 그 총(칸)으로
//  · 바뀐 구역만 다시 그린다 (열려 있는 동안 0.15초마다 주변을 새로 살핌)
//  규칙(자동 장착 · 손댄 자리 · 버리는 자리)은 모두 05_items.js, 이 파일은 화면과 조작만
// ============================================================
const InvUI = (() => {
  const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const G24 = {
    stock: '<path d="M21 7.6h-8.6L3 11v7.2h3.8l5-4.6H21z"/><path d="M17.6 7.6v6"/>',
    mag: '<path d="M8 3.6h7.4l1 8.2c.4 2.8 1 5.2 2.1 7.4l-7.4 1.6c-1.1-2.6-1.6-5-2-7.8z"/><path d="M8.6 8h7.2M9.2 12h7.2"/>',
    scope: '<path d="M2.8 7.6h4l2 1.4h6.4l2-1.4h4v7.2h-4l-2-1.4H8.8l-2 1.4h-4z"/><path d="M12 13.6v3.6M8.6 19h6.8v-1.8H8.6z"/>',
    grip: '<path d="M4.6 5h14.8M8.6 5v2.6l1 1.4v9.2c0 1.2 1 1.8 2.4 1.8s2.4-.6 2.4-1.8V9l1-1.4V5"/><path d="M9.6 12.2h4.8M9.6 15.4h4.8"/>',
    muzzle: '<path d="M2.6 9.8h4V8h14.2v8H6.6v-1.8h-4z"/><path d="M10.4 8v3.6M14 8v3.6M17.6 8v3.6"/>',
    hold: '<path d="M6.6 12.6V8.4a1.5 1.5 0 0 1 3 0V6.6a1.5 1.5 0 0 1 3 0v.8a1.5 1.5 0 0 1 3 0v1.4a1.5 1.5 0 0 1 3 0v5.4c0 3.6-2.4 6-6 6-2.8 0-4.4-1.2-5.6-3.6l-2-3.8c-.6-1.2 1-2 1.6-.2z"/>',
    drop: '<path d="M12 2.8v10.6M7.4 8.8l4.6 4.6 4.6-4.6"/><path d="M3.4 17.4c2.8-1.4 5.2 1.2 8.6 0s5.8 1.4 8.6 0M6.4 21h11.2"/>',
    swap: '<path d="M8 4.4v14.4M4.6 15.4L8 18.8l3.4-3.4M16 19.6V5.2M12.6 8.6L16 5.2l3.4 3.4"/>',
    auto: '<path d="M19.6 12a7.6 7.6 0 1 1-2.5-5.6"/><path d="M19.9 3.2v4.4h-4.4"/><path d="M9.2 15.2L12 8.6l2.8 6.6M10.2 13h3.6"/>',
    pick: '<path d="M12 2.8v10.4M7.4 8.8l4.6 4.6 4.6-4.6"/><path d="M4 13.8v6h16v-6"/>',
    bag: '<path d="M8 6.2V4.6A1.6 1.6 0 0 1 9.6 3h4.8A1.6 1.6 0 0 1 16 4.6v1.6"/><rect x="4.8" y="6.2" width="14.4" height="15" rx="3.2"/><path d="M8.6 13h6.8v4.4H8.6zM4.8 11h14.4"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    helmet: '<path d="M3.4 15.4a8.6 8.6 0 0 1 17.2 0v1.8H15l-1.4 2H3.4z"/><path d="M8 7.8v4.6M14.6 13.6h6"/>',
    vest: '<path d="M7.4 3.4l1.4 3.8h6.4l1.4-3.8 3 1.4-.8 6.4 1 9.4H4.2l1-9.4-.8-6.4z"/><path d="M8.6 12h6.8v4.6H8.6z"/>',
    melee: '<path d="M4.4 19.6L16.2 7.8l3.4-1.2-1.2 3.4L6.6 21.8z"/><path d="M8.8 12.4l3 3"/>',
    throw: '<path d="M8.4 8.2h5.4v2.2a5.6 5.6 0 1 1-5.4 0z"/><path d="M9.4 8.2V5h3.4v3.2M12.8 5.6l5 2.4v4"/>',
    warn: '<path d="M12 3.6l9 16H3z"/><path d="M12 9.6v5M12 17v.4"/>',
  };
  const svg = (k, c = '') => `<svg class="ivg ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${G24[k] || ''}</svg>`;
  const gl = (k, c) => { const s = h('i', 'ivi' + (c ? ' ' + c : '')); s.innerHTML = svg(k); return s; };
  const ico = (id, att, cls) => { const w = h('span', 'iv-ic' + (cls ? ' ' + cls : '')), im = h('img'); im.alt = ''; im.draggable = false; const s = Models.icon(id, att, (u) => { if (!u) return; im.src = u; if (!im.parentNode) w.appendChild(im); }); if (s) { im.src = s; w.appendChild(im); } return w; };
  const T = {};   // 만든 요소들
  let on = false, tickT = 0, K = { g: '', b: '', m: '', w: '' }, hov = null, P = null, last = null, pop = null, pend = false, sayT = null, pickQ = null, needN = -1;
  const pl = () => G.player, inv = () => G.player.inv;
  const gunN = (i) => gunShort(inv().weapons[i].id);

  // ---------- 틀 ----------
  function build() {
    if (T.root) return;
    const ov = $('invPanel'); ov.innerHTML = '';
    const root = T.root = h('div', 'iv'); ov.appendChild(root);
    const zone = (k, cls) => { const z = h('section', 'iv-z ' + cls), hd = h('header', 'iv-h'); z.dataset.zone = k; z.appendChild(hd); root.appendChild(z); return { z, hd }; };
    // 주변
    const g = zone('ground', 'iv-gnd'); T.gz = g.z; g.hd.appendChild(h('b', '', '주변')); T.gn = h('em', 'iv-n'); g.hd.appendChild(T.gn);
    T.gl = h('div', 'iv-sc iv-gl'); g.z.appendChild(T.gl);
    T.need = h('button', 'iv-b iv-need'); T.need.type = 'button'; T.need.addEventListener('click', pickNeed); g.z.appendChild(T.need);
    // 배낭
    const b = zone('bag', 'iv-pack'); T.bz = b.z; b.hd.appendChild(h('b', '', '배낭')); T.cap = h('em', 'iv-n'); b.hd.appendChild(T.cap);
    T.sort = h('button', 'iv-sort'); T.sort.type = 'button'; T.sort.title = '배낭 목록 순서'; T.sort.append(h('span', '', '종류'), h('span', '', '최근')); T.sort.addEventListener('click', () => { SETTINGS.invSort = SETTINGS.invSort === 'new' ? 'kind' : 'new'; saveSettings(); Audio.ui(); render(true); }); b.hd.appendChild(T.sort);
    T.bl = h('div', 'iv-sc iv-bl'); b.z.appendChild(T.bl);
    // 내 캐릭터
    const m = zone('me', 'iv-me'); T.mz = m.z; T.name = h('b', 'iv-name'); m.hd.appendChild(T.name);
    const st = h('div', 'iv-stage'); m.z.appendChild(st); T.fig = h('img', 'iv-fig'); T.fig.alt = ''; T.fig.draggable = false; T.fig.hidden = true;
    T.load = h('div', 'iv-load'); T.lu = h('i', 'u'); T.lp = h('i', 'p'); T.load.append(T.lu, T.lp);
    T.gear = h('div', 'iv-gear l'); T.hand = h('div', 'iv-gear r'); st.append(T.fig, T.load, T.gear, T.hand);
    T.hp = h('div', 'iv-hp'); T.bo = h('i', 'bo'); T.hu = h('i', 'hu'); T.hp.append(T.bo, T.hu); m.z.appendChild(T.hp);
    // 총
    const w = zone('bench', 'iv-bench'); T.wz = w.z; T.cnt = h('span', 'iv-cnt'); w.hd.appendChild(T.cnt);
    T.x = h('button', 'iv-b iv-x'); T.x.type = 'button'; T.x.setAttribute('aria-label', '가방 닫기'); T.x.innerHTML = svg('x') + (IS_TOUCH ? '' : '<kbd>Tab</kbd>'); T.x.addEventListener('click', () => HUD.closeInv()); w.hd.appendChild(T.x);
    T.wl = h('div', 'iv-guns'); w.z.appendChild(T.wl);
    T.tip = h('footer', 'iv-tip'); root.appendChild(T.tip);
    T.say = h('div', 'iv-say'); T.say.hidden = true; root.appendChild(T.say);
    T.pop = h('div', 'iv-pop'); T.pop.hidden = true; ov.appendChild(T.pop);
    T.ghost = h('div', 'iv-ghost'); T.ghost.hidden = true; ov.appendChild(T.ghost);
    // 누르기 · 끌기 · 올려 두기 (단추는 저마다 click)
    ov.addEventListener('pointerdown', down); ov.addEventListener('pointermove', move); ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', cancel);
    ov.addEventListener('contextmenu', (e) => { e.preventDefault(); if (IS_TOUCH) return; const s = srcOf(e.target); if (s) quickDrop(s, s._el); });
    ov.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse' || P) return; setHov(srcOf(e.target)); });
    ov.addEventListener('pointerleave', () => setHov(null));
  }
  const srcOf = (t) => { let e = t && t.closest ? t : null; while (e && e !== T.root) { if (e._src) { e._src._el = e; return e._src; } if (e.tagName === 'BUTTON' || e === T.pop) return null; e = e.parentElement; } return null; };

  // ---------- 알림 (경기 화면의 알림은 창 뒤에 가려지므로 창 아래쪽에) ----------
  function say(msg, kind) {
    if (!msg || !T.say) return; T.say.className = 'iv-say ' + (kind || ''); T.say.textContent = msg; T.say.hidden = false; void T.say.offsetWidth; T.say.classList.add('on');
    clearTimeout(sayT); sayT = setTimeout(() => { T.say.hidden = true; }, 2200);
  }

  // ---------- 그리기 ----------
  const KIND = { ammo: 0, heal: 1, boost: 1, throw: 2, att: 3 };
  const SHORT = { bandage: '붕대', firstaid: '구급상자', medkit: '의료 키트', drink: '드링크', pills: '진통제', extmag: '대용량', grip: '수직', reddot: '레드닷', holo: '홀로', x2: '2배율', x3: '3배율', x4: '4배율', x6: '6배율', x8: '8배율' };
  const shortName = (id) => SHORT[id] || ITEMS[id].short || (ITEMS[id].type === 'ammo' ? AMMO_NAMES[id] : ITEMS[id].name);
  const usesAmmo = (id) => [0, 1, 2].filter((i) => { const w = inv().weapons[i]; return w && ITEMS[w.id].ammo === id; });
  const fitsAtt = (id) => [0, 1, 2].filter((i) => { const w = inv().weapons[i]; return w && attFits(id, w.id); });
  const wkey = () => { const v = inv(); return v.weapons.map((w) => (w ? w.id + Object.values(w.att).join('.') + '/' + Object.keys(w.lock || {}).join('') : '-')).join('|') + '|' + v.cur + '|' + v.melee; };
  function list() {
    const L = HUD.lootList().filter((i) => i.alive), box = [], free = [];
    for (const it of L) (it.bx ? box : free).push(it);
    const o = (a, b) => (b._want ? 1 : 0) - (a._want ? 1 : 0) || (LOOT_ORDER[ITEMS[a.id].type] || 0) - (LOOT_ORDER[ITEMS[b.id].type] || 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : (a.x - b.x) || (a.z - b.z));
    free.sort(o); box.sort((a, b) => (a.bx < b.bx ? -1 : a.bx > b.bx ? 1 : o(a, b)));
    return box.concat(free);
  }
  function render(force) {
    if (!on || !pl()) return;
    if (P && P.drag && !force) { pend = true; return; } pend = false;
    const v = inv(), wk = wkey(), gear = JSON.stringify(v.gear);
    // 주변
    const L = list(), gk = L.map((i) => i.id + i.count + (i._want ? '*' : '') + (i.bx || '') + (i.inst ? (i.inst.mag || 0) + Object.values(i.inst.att || {}).join('.') + Math.round(i.inst.dur || 0) : '')).join(',') + '#' + wk + SETTINGS.autoAtt + gear;
    if (gk !== K.g || force) {
      K.g = gk; T.gn.textContent = L.length ? String(L.length) : ''; const st = T.gl.scrollTop; T.gl.innerHTML = '';
      if (!L.length) T.gl.appendChild(h('div', 'iv-none', '주변에 아이템이 없습니다'));
      let bx = null;
      for (const it of L) {
        if (it.bx !== bx) { bx = it.bx; T.gl.appendChild(h('div', 'iv-box' + (it.bx && it.box && !it.box.dead ? ' air' : ''), it.bx ? Crates.label(it.box) : '바닥')); }
        T.gl.appendChild(groundRow(it));
      }
      T.gl.scrollTop = st;
      const n = L.filter((i) => canNeed(i)).length; if (n !== needN || force) { needN = n; T.need.hidden = n < 2; T.need.textContent = `필요한 것 ${n}개 줍기`; }
    }
    // 배낭
    const cap = v.capacity(), wgt = v.weight(), bk = JSON.stringify(v.items) + v.throwSel + '#' + wk + JSON.stringify([v.keep || 0, (pl().cards || []).length]) + cap + SETTINGS.invSort;
    if (bk !== K.b || force) { K.b = bk; const st = T.bl.scrollTop; packDraw(v, cap, wgt); T.bl.scrollTop = st; }
    // 캐릭터 둘레의 칸
    const mk = gear + v.melee + v.cur + v.throwPick() + v.count(v.throwPick()); if (mk !== K.m || force) { K.m = mk; meDraw(v); }
    // 총
    const ak = v.weapons.map((w) => (w ? `${w.mag}/${v.count(ITEMS[w.id].ammo || '')}/${w.fm || 0}` : '')).join(), ks = wk + ak + JSON.stringify(Object.keys(v.items).filter((k) => ITEMS[k].type === 'att')) + L.filter((i) => ITEMS[i.id].type === 'att').map((i) => i.id).join() + SETTINGS.autoAtt;
    if (ks !== K.w || force) { K.w = ks; benchDraw(v, L); }
    if (pop) { const ok = pop.live ? pop.live() : true; if (!ok) closePop(); else if (pop.k !== gk + bk + mk + ks) { pop.k = gk + bk + mk + ks; pop.draw(); } }
  }
  // 체력 · 부스트 · 킬/생존 (매번 — 글자·폭만)
  let hpK = '';
  function live() {
    const p = pl(), solo = G.training || G.dm, al = solo ? '' : $('alive').textContent, k = Math.round(p.hp) + '|' + Math.round(p.boost || 0) + '|' + p.kills + '|' + al; if (k === hpK) return; hpK = k;
    T.hu.style.width = clamp(p.hp, 0, 100) + '%'; T.bo.style.width = clamp(p.boost || 0, 0, 100) + '%'; T.hp.classList.toggle('low', p.hp < 40); T.hp.title = `체력 ${Math.round(p.hp)}` + (p.boost > 0 ? ` · 부스트 ${Math.round(p.boost)}` : '');
    T.cnt.innerHTML = ''; if (!G.training) { T.cnt.append(h('b', '', String(p.kills)), '킬'); if (al) T.cnt.append(h('b', '', al), '생존'); }
  }
  function groundRow(it) {
    const d = ITEMS[it.id], hn = lootHint(pl(), it), r = h('div', 'iv-row' + (hn.k === 'no' ? ' dim' : '')); r._src = { k: 'gnd', it };
    r.appendChild(ico(it.id, it.inst && it.inst.att, wideItem(it.id) ? 'w' : ''));
    const t = h('div', 'iv-rt'), cnt = d.type !== 'weapon' && !(it.inst && it.inst.dur !== undefined) && it.count > 1; t.appendChild(h('b', '', d.type === 'weapon' ? gunShort(it.id) : cnt ? shortName(it.id) : itemLabel(it)));
    if (hn.k === 'up' && hn.t) t.appendChild(h('small', '', hn.t));
    r.appendChild(t); if (cnt) r.appendChild(h('em', 'iv-c', String(it.count)));
    return r;
  }
  function packDraw(v, cap, wgt) {
    const free = cap >= 9999; T.cap.textContent = free ? '무제한' : `${Math.round(wgt)}/${cap}`;
    const k = free ? 0 : wgt / cap; T.lu.style.height = clamp(k * 100, 0, 100) + '%'; T.load.classList.toggle('full', k > 0.92); T.lp.style.height = '0'; T.load.title = free ? '무게 제한 없음' : `배낭 무게 ${Math.round(wgt)} / ${cap}`;
    const nw = SETTINGS.invSort === 'new'; T.sort.firstChild.classList.toggle('on', !nw); T.sort.lastChild.classList.toggle('on', nw);
    T.bl.innerHTML = '';
    for (const c of pl().cards || []) { const r = h('div', 'iv-row card'); r.appendChild(ico('rcard')); const who = CHARS.find((x) => x.id === c), t = h('div', 'iv-rt'); t.appendChild(h('b', '', `${who ? who.name : '팀원'}의 리콜 카드`)); t.appendChild(h('small', '', '리콜 타워에서 등록')); r.appendChild(t); T.bl.appendChild(r); }
    const ord = Object.keys(ITEMS), ids = Object.keys(v.items).filter((id) => ITEMS[id].type in KIND && v.count(id) > 0), kd = (id) => KIND[ITEMS[id].type];
    if (nw) ids.reverse(); else ids.sort((a, b) => kd(a) - kd(b) || (ITEMS[a].type === 'ammo' ? (usesAmmo(b).length ? 1 : 0) - (usesAmmo(a).length ? 1 : 0) : 0) || ord.indexOf(a) - ord.indexOf(b));
    let pk = null; for (const id of ids) { const r = bagRow(v, id); if (!nw && pk !== null && pk !== kd(id)) r.classList.add('gap'); pk = kd(id); T.bl.appendChild(r); }
    if (!T.bl.children.length) T.bl.appendChild(h('div', 'iv-none', '배낭이 비어 있습니다'));
  }
  function bagRow(v, id) {
    const d = ITEMS[id], n = v.count(id), r = h('div', 'iv-row'); r._src = { k: 'bag', id };
    r.appendChild(ico(id)); const t = h('div', 'iv-rt'); t.appendChild(h('b', '', d.type === 'ammo' ? AMMO_NAMES[id] : d.name)); r.appendChild(t);
    const u = d.type === 'ammo' ? usesAmmo(id) : d.type === 'att' ? fitsAtt(id) : null;
    if (u && !u.length) r.classList.add('dim');
    r.appendChild(h('em', 'iv-c', n > 1 || d.type === 'ammo' ? String(n) : '')); return r;
  }
  // 캐릭터 왼쪽 = 헬멧 · 조끼 · 가방, 오른쪽 = 근접 무기(4) · 던질 것(G)
  function meDraw(v) {
    T.gear.innerHTML = ''; T.hand.innerHTML = '';
    for (const s of ['helmet', 'vest', 'bag']) {
      const g = v.gear[s], nm = { helmet: '헬멧', vest: '조끼', bag: '가방' }[s], e = h('div', 'iv-gs' + (g ? '' : ' none')); T.gear.appendChild(e);
      if (!g) { e.appendChild(gl(s)); e.title = nm + ' 없음'; continue; }
      const d = ITEMS[g.id], q = d.dur ? g.dur / d.dur : 1; e._src = { k: 'gear', s }; e.appendChild(ico(g.id)); e.appendChild(h('b', 'lv' + d.lvl, String(d.lvl)));
      if (d.dur) { const m = h('i', 'iv-du' + (q < 0.25 ? ' lo' : q < 0.6 ? ' mid' : '')); m.appendChild(h('u')); m.firstChild.style.width = Math.round(q * 100) + '%'; e.appendChild(m); }
    }
    const e = h('div', 'iv-gs' + (v.melee ? v.cur < 0 ? ' held' : '' : ' none')); if (v.melee) { e._src = { k: 'mel' }; e.appendChild(HUD.meleeIco(pl(), v.melee, 'iv-ic mel')); } else { e.appendChild(gl('melee')); e.title = '근접 무기 없음'; } if (!IS_TOUCH) e.appendChild(h('b', '', '4')); T.hand.appendChild(e);
    const id = v.throwPick(), n = id ? v.count(id) : 0, q = h('div', 'iv-gs' + (n ? '' : ' none')); if (n) { q._src = { k: 'bag', id }; q.appendChild(ico(id)); q.appendChild(h('em', 'iv-c', String(n))); } else { q.appendChild(gl('throw')); q.title = '투척 무기 없음'; } if (!IS_TOUCH) q.appendChild(h('b', '', 'G')); T.hand.appendChild(q);
  }
  // 가운데 인물: 내 캐릭터와 같은 차림의 마네킹을 세워 한 장 찍는다 (차림·든 무기가 바뀔 때만)
  let M = null, figK = '', figT = 0, figU = '';
  function figTick(dt) {
    const p = pl(), v = p.inv, k = [v.gear.helmet && v.gear.helmet.id, v.gear.vest && v.gear.vest.id, v.gear.bag && v.gear.bag.id, wkey(), p.id].join('|') + (M && M.look === p.look ? '' : '!'); if (k === figK) { figT = 0.12; return; }
    if ((figT -= dt) > 0 && figK) return;
    try {
      if (!M || M.look !== p.look) { M = new Character({ id: -9, name: '', look: p.look }); M.mode = 'ground'; M.onGround = true; if (M.rig.setLod) M.rig.setLod(0); if (M.rig.setFace) M.rig.setFace(true); }
      M.inv = v; M.glook = p.glook; M.equipT = 0; M.yaw = M.bodyYaw = 0; M.pos.copy(p.pos); M.vel.set(0, 0, 0); M.rig.chute.visible = false; M.setVisibleGear();
      for (let i = 0; i < 36; i++) { M.yaw = M.bodyYaw = 0; animateChar(M, 1 / 20); }
      M.root.position.set(0, 0, 0); M.root.rotation.set(0, 0.34, 0); M.root.visible = true;
    } catch (e) { console.warn('가방 창 인물', e); figK = k; return; }
    figK = k.replace(/!$/, ''); Models.figure(M.root, IS_TOUCH ? 220 : 330, IS_TOUCH ? 372 : 558, (u) => { if (!u) { figK = ''; return; } if (figU.startsWith('blob:')) URL.revokeObjectURL(figU); figU = u; T.fig.src = u; T.fig.hidden = false; });
  }
  // 이 칸에 달 수 있는 것 (가방 + 주변) — 점수 높은 순
  function options(w, slot, L) {
    const v = inv(), wi = v.weapons[w], out = [], seen = new Set(); if (!wi) return out;
    for (const id in v.items) if (ITEMS[id].type === 'att' && ITEMS[id].slot === slot && attFits(id, wi.id)) { out.push({ id, bag: true }); seen.add(id); }
    for (const it of L || list()) if (it.alive && ITEMS[it.id].type === 'att' && ITEMS[it.id].slot === slot && !seen.has(it.id) && attFits(it.id, wi.id)) { out.push({ id: it.id, it }); seen.add(it.id); }
    return out.sort((a, b) => attScore(b.id, wi.id) - attScore(a.id, wi.id));
  }
  function modeTxt(w) { const d = ITEMS[w.id]; return d.modes.map((m) => modeName(w.id, m)).join('/'); }
  function benchDraw(v, L) {
    T.wl.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const w = v.weapons[i], c = h('div', 'iv-card c' + i + (w ? '' : ' none') + (w && i === v.cur ? ' held' : '')); c.dataset.w = i; T.wl.appendChild(c); c.appendChild(h('i', 'iv-no', String(i + 1)));
      if (!w) { c.appendChild(h('span', 'iv-emp', i === 2 ? '권총 없음' : '총 없음')); continue; }
      const d = ITEMS[w.id]; c._src = { k: 'gun', w: i };
      const nm = h('div', 'iv-nm'); nm.appendChild(h('b', '', gunShort(w.id))); c.appendChild(nm);
      const am = h('span', 'iv-am'); if (d.ammo) { am.appendChild(h('small', v.count(d.ammo) ? '' : 'z', AMMO_NAMES[d.ammo])); am.appendChild(h('b', w.mag ? '' : 'z', String(w.mag))); am.appendChild(h('em', v.count(d.ammo) ? '' : 'z', String(v.count(d.ammo)))); am.title = `탄창 ${w.mag}/${v.magSize(w)} · 가진 탄 ${v.count(d.ammo)}`; } else am.appendChild(h('small', '', w.mag ? '장전됨' : '다 씀')); c.appendChild(am);
      const im = h('div', 'iv-im'); im.appendChild(ico(w.id, w.att, 'gun')); c.appendChild(im);
      // 부착물 칸
      if (d.rocket || d.lob || d.flare) c.appendChild(h('p', 'iv-sp', d.flare ? '하늘 높이(35° 이상) 쏘면 그 자리로 BRDM 장갑차가 떨어집니다' : d.lob ? `조준점의 땅으로 ${d.rMin}~${d.rMax}m 포격 · 반경 ${d.blastR}m · 하늘이 트인 곳에서만` : `1회용 대전차 로켓 · 직격하면 사람·차량 파괴 · 반경 ${d.blastR}m · 보급 전용`));
      else for (const s of ATT_SLOTS) {
        const a = w.att[s], fx = s === 'scope' && d.fixedScope; if (!fx && !attSlotFits(s, w.id)) continue;
        const k = h('div', 'iv-s s-' + s + (a || fx ? ' has' : '')); k.dataset.w = i; c.appendChild(k);
        if (fx) { k.appendChild(gl('scope')); k.title = d.fixedScope.name + ' — 총에 붙어 있어 뗄 수 없음'; continue; }
        k._src = a ? { k: 'att', w: i, slot: s, id: a } : { k: 'slot', w: i, slot: s }; k.title = a ? ITEMS[a].name : ATT_SLOT_KO[s] + ' 비어 있음';
        k.appendChild(a ? ico(a) : gl(s));
      }
      if (i === v.cur) c.appendChild(btn('drop', '', () => dropGun(i), 'dr iv-dg', gunShort(w.id) + ' 버리기'));
    }
  }
  function btn(g, label, fn, cls, title) {
    const b = h('button', 'iv-b' + (cls ? ' ' + cls : '')); b.type = 'button'; b.innerHTML = svg(g); if (label) b.appendChild(h('span', '', label)); if (title) { b.title = title; b.setAttribute('aria-label', title); }
    b.addEventListener('click', (e) => { e.stopPropagation(); fn(); Audio.ui(); after(); }); return b;
  }
  function after() { if (!on) return; if (pl()) updateNearbyLoot(pl()); render(); }

  // ---------- 하는 일 ----------
  function hold(i) { const p = pl(); if (p.throwMode) exitThrow(p, true); if (i < 0) drawMelee(p, true); else switchWeapon(p, i); }
  function dropGun(i) { const w = inv().weapons[i]; if (!w) return; const n = gunShort(w.id); dropFromInventory(pl(), G.scene, { weapon: i }); say(`${n} 버림`, 'info'); }
  function reAuto(i) { attAuto(pl(), i); say(`${gunN(i)} — 부착물을 다시 자동으로 맞춥니다`, 'info'); }   // 직접 고른 칸을 풀고 가장 알맞은 부착물로
  function take(it, o) {
    const p = pl(); if (!it.alive || p.knocked || !p.alive) return;
    const r = o && o.att !== undefined ? attMount(p, o.att, it.id, { it }) : pickupItem(p, it, G.scene, o || {});
    if (r.ok && ITEMS[it.id].type === 'weapon' && p.weapon && p.weapon.mag === 0) startReload(p);
    say(r.msg, r.ok ? 'ok' : 'warn'); if (!r.ok) Audio.dryfire(); after();
  }
  const canNeed = (it) => it._want && it.autoNo !== Infinity && autoWant(pl(), it) > 0;
  // 필요한 것 줍기: 자동 줍기와 같은 규칙으로 하나씩 (0.09초 간격)
  function pickNeed() { if (pickQ) return; Audio.ui(); let n = 0; const step = () => { const p = pl(); pickQ = null; if (!on || !p || !p.alive || p.knocked || n > 30) return; updateNearbyLoot(p); const it = list().filter(canNeed).sort((a, b) => autoRank(b) - autoRank(a))[0]; if (!it) { if (n) say(`${n}개 주웠습니다`, 'ok'); render(); return; } const r = pickupItem(p, it, G.scene, { auto: true, max: autoWant(p, it) }); if (!r.ok) { say(r.msg, 'warn'); render(); return; } n++; after(); pickQ = setTimeout(step, 90); }; step(); }
  function use(id) { const p = pl(); HUD.closeInv(); useConsumable(p, id); }
  function dropItem(id, n) { const c = inv().count(id); dropFromInventory(pl(), G.scene, { item: id, count: n }); say(`${ITEMS[id].name}${(n || c) > 1 ? ' ×' + (n || c) : ''} 버림`, 'info'); }
  function dropGear(s) { const g = inv().gear[s], r = dropFromInventory(pl(), G.scene, { gear: s }); if (r && !r.ok) say(r.msg, 'warn'); else if (g) say(`${ITEMS[g.id].name} 버림`, 'info'); }
  function mount(w, id, src) { const r = attMount(pl(), w, id, src); if (r.msg) say(r.msg, r.ok ? 'ok' : 'warn'); }
  function detach(w, slot, ground) { const r = attOff(pl(), w, slot, ground); if (r.msg) say(r.msg, 'info'); }
  // 부착물을 두 번 누르기: 지금보다 좋아지는 총 → 빈 총 → 든 총
  function attachBest(id) { const v = inv(), f = fitsAtt(id); if (!f.length) { say(ITEMS[id].only ? `달 수 있는 총이 없습니다 · ${attOnlyText(id)}` : '달 수 있는 총이 없습니다', 'warn'); return; } const s = ITEMS[id].slot, sc = (i) => attScore(id, v.weapons[i].id) - attScoreOf(v.weapons[i], s) + (i === v.cur ? 0.01 : 0); mount(f.sort((a, b) => sc(b) - sc(a))[0], id); }

  // ---------- 누르기 · 끌기 ----------
  function tap(s, el, e) {
    const t = performance.now(), key = [s.k, s.id, s.w, s.s, s.slot, s.it && s.it.id].join(), dbl = last && last.key === key && t - last.t < 380; last = { key, t };
    if (s.k === 'gnd') { closePop(); take(s.it); return; }
    if (s.k === 'gun') { if (s.w !== inv().cur) { hold(s.w); Audio.ui(); closePop(); after(); } else openPop(s, el); return; }
    if (s.k === 'mel') { if (inv().cur >= 0) { hold(-1); after(); } else openPop(s, el); return; }
    if (dbl) {
      last = null; closePop();
      if (s.k === 'bag') { const d = ITEMS[s.id]; if (d.type === 'heal' || d.type === 'boost') return use(s.id); if (d.type === 'att') attachBest(s.id); else if (d.type === 'throw') { inv().throwSel = s.id; Audio.ui(); } else openPop(s, el); after(); return; }
      if (s.k === 'att') { detach(s.w, s.slot); after(); return; }
    }
    Audio.ui(); if (pop && pop.key === key) closePop(); else openPop(s, el, key);
  }
  function quickDrop(s) {
    closePop();
    if (s.k === 'bag') dropItem(s.id); else if (s.k === 'gear') dropGear(s.s); else if (s.k === 'gun') dropGun(s.w); else if (s.k === 'mel') dropFromInventory(pl(), G.scene, { melee: true }); else if (s.k === 'att') detach(s.w, s.slot); else if (s.k === 'gnd' || s.k === 'slot') { openPop(s, s._el); return; }
    after();
  }
  function down(e) {
    if (e.button > 0 && e.pointerType === 'mouse') return;
    if (!T.pop.hidden && !T.pop.contains(e.target) && !srcOf(e.target)) closePop();
    if (P) return; const s = srcOf(e.target); if (!s) return;
    P = { id: e.pointerId, s, el: s._el, x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse', drag: false, long: false, ts: e.timeStamp, stop: null };
    if (P.touch && (s.k === 'gnd' || s.k === 'gun' || s.k === 'mel')) P.stop = holdPress(420, () => { if (P && !P.drag) { P.long = true; openPop(P.s, P.el); if (navigator.vibrate && SETTINGS.vibrate !== false) try { navigator.vibrate(12); } catch (er) { /* */ } } });
  }
  function move(e) {
    if (!P || e.pointerId !== P.id) return;
    const dx = e.clientX - P.x, dy = e.clientY - P.y;
    if (!P.drag) {
      if (P.long || Math.hypot(dx, dy) < (P.touch ? 12 : 7)) return;
      if (P.s.k === 'slot') return;
      if (P.stop) P.stop(); P.drag = true; closePop(); setHov(null);
      const s = P.s, id = s.k === 'gnd' ? s.it.id : s.k === 'gear' ? inv().gear[s.s] && inv().gear[s.s].id : s.k === 'gun' ? inv().weapons[s.w] && inv().weapons[s.w].id : s.k === 'mel' ? inv().melee : s.id;
      if (!id) { cancel(e); return; } P.idn = id;
      T.ghost.innerHTML = ''; T.ghost.appendChild(ico(id, s.k === 'gun' ? inv().weapons[s.w].att : s.it && s.it.inst && s.it.inst.att, wideItem(id) ? 'w' : '')); T.ghost.appendChild(h('span')); T.ghost.hidden = false;
      P.el.classList.add('lift'); try { $('invPanel').setPointerCapture(P.id); } catch (er) { /* */ }
      for (const [el, ok] of targets(s)) el.classList.add(ok ? 'dz' : 'dn');
    }
    T.ghost.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    const t = hit(e.clientX, e.clientY), pl2 = plan(P.s, t), key = pl2 ? pl2.t : '';
    if (P.over !== (pl2 && pl2.el)) { if (P.over) P.over.classList.remove('dh'); P.over = pl2 && pl2.el; if (P.over) P.over.classList.add('dh'); }
    if (P.tx !== key) { P.tx = key; T.ghost.lastChild.textContent = key; T.ghost.classList.toggle('ok', !!pl2); }
  }
  function up(e) {
    if (!P || e.pointerId !== P.id) return; const q = P; if (q.stop) q.stop(); P = null;
    if (q.long && e.timeStamp - q.ts < 360) { q.long = false; closePop(); }   // 손은 짧게 눌렀는데 화면이 밀려 길게 누른 것으로 본 경우
    if (q.drag) { endDrag(q); const r = plan(q.s, hit(e.clientX, e.clientY)); if (r) { r.go(); Audio.ui(); } K.g = K.b = K.w = ''; after(); return; }
    if (q.long) { if (pend) render(); return; }
    if (e.target && T.pop.contains(e.target)) return;
    tap(q.s, q.el, e);
  }
  function endDrag(q) { T.ghost.hidden = true; if (q.el) q.el.classList.remove('lift'); if (q.over) q.over.classList.remove('dh'); for (const el of T.root.querySelectorAll('.dz, .dn')) el.classList.remove('dz', 'dn'); if (T.root.classList) T.root.classList.remove('dz', 'dn'); }
  function cancel() { if (!P) return; const q = P; P = null; if (q.stop) q.stop(); if (q.drag) endDrag(q); if (pend) render(); }
  // 화면 자리 → { card: 0~3 | null, zone }
  function hit(x, y) { const el = document.elementFromPoint(x, y); if (!el || !el.closest) return null; const c = el.closest('.iv-card'), z = el.closest('.iv-z'); return z ? { card: c ? +c.dataset.w : null, cel: c, zone: z.dataset.zone, zel: z } : null; }
  // 끌어 놓으면 할 일 { el: 밝힐 곳, t: 글자, go } (없으면 null)
  function plan(s, t) {
    if (!t) return null; const v = inv(), Z = t.zone, C = t.card, w = C !== null && C < 3 ? v.weapons[C] : null;
    if (s.k === 'gnd') {
      const it = s.it, d = ITEMS[it.id];
      if (Z === 'bench' && d.type === 'weapon' && C !== null && C < 3 && (C === 2) === (d.slot === 'secondary')) return { el: t.cel, t: w ? `${gunN(C)}와(과) 바꾸기` : `${C + 1}번 칸에`, go: () => take(it, { slot: C }) };
      if (Z === 'bench' && d.type === 'att' && w) return attFits(it.id, w.id) ? { el: t.cel, t: `${gunN(C)}에 달기`, go: () => take(it, { att: C }) } : null;
      if (Z === 'bag' && d.type !== 'weapon' && d.type !== 'melee') return { el: t.zel, t: d.type === 'att' ? '배낭에 넣기' : '줍기', go: () => take(it, { bag: true }) };
      if (Z === 'me' && d.type !== 'weapon') return { el: t.zel, t: d.type === 'vest' || d.type === 'helmet' || d.type === 'bag' ? '입기' : '줍기', go: () => take(it) };
      if (Z !== 'ground' && (d.type === 'weapon' || d.type === 'melee' || Z === 'bag')) return { el: t.zel, t: '줍기', go: () => take(it) };
      return null;
    }
    if (s.k === 'bag') {
      const d = ITEMS[s.id];
      if (Z === 'ground') return { el: t.zel, t: '버리기', go: () => { if (inv().count(s.id) > 1) openPop({ k: 'bag', id: s.id, qty: 1 }, T.gz); else dropItem(s.id, 1); } };
      if (Z === 'bench' && d.type === 'att' && w && attFits(s.id, w.id)) return { el: t.cel, t: `${gunN(C)}에 달기`, go: () => mount(C, s.id) };
      if (Z === 'me' && (d.type === 'heal' || d.type === 'boost')) return { el: t.zel, t: '사용', go: () => use(s.id) };
      if (Z === 'me' && d.type === 'throw') return { el: t.zel, t: '던질 것으로', go: () => { inv().throwSel = s.id; } };
      return null;
    }
    if (s.k === 'att') {
      if (Z === 'ground') return { el: t.zel, t: '떼어 버리기', go: () => detach(s.w, s.slot, true) };
      if (Z === 'bag' || Z === 'me') return { el: t.zel, t: '배낭으로 떼기', go: () => detach(s.w, s.slot) };
      if (Z === 'bench' && w && C !== s.w && attFits(s.id, w.id)) return { el: t.cel, t: w.att[s.slot] && attFits(w.att[s.slot], v.weapons[s.w].id) ? `${gunN(C)}의 것과 바꾸기` : `${gunN(C)}(으)로 옮기기`, go: () => mount(C, s.id, { w: s.w }) };
      return null;
    }
    if (s.k === 'gun') {
      if (Z === 'ground') return { el: t.zel, t: '버리기', go: () => dropGun(s.w) };
      if (Z === 'bench' && s.w < 2 && C !== null && C < 2 && C !== s.w) return { el: t.cel, t: `${C + 1}번 자리로`, go: () => swapGuns(pl()) };
      return null;
    }
    if (Z === 'ground') return { el: t.zel, t: '버리기', go: () => (s.k === 'gear' ? dropGear(s.s) : dropFromInventory(pl(), G.scene, { melee: true })) };
    return null;
  }
  // 끄는 동안 놓을 수 있는 곳을 밝힘
  function targets(s) {
    const out = [], cards = [...T.wl.querySelectorAll('.iv-card')];
    for (const [z, el] of [['ground', T.gz], ['bag', T.bz], ['me', T.mz]]) out.push([el, !!plan(s, { zone: z, zel: el, card: null })]);
    for (const c of cards) out.push([c, !!plan(s, { zone: 'bench', zel: T.wz, card: +c.dataset.w, cel: c })]);
    return out;
  }

  // ---------- 설명 창 (누른 것 옆에) ----------
  // 부착물이 이 총에서 하는 일: [글자, 좋음(1)·나쁨(-1)·보통(0)]
  const AFX = [['noiseMul', '총소리가 들리는 거리', '감소', '증가', true], ['flashMul', '총구 화염', '감소', '증가', true], ['magMul', '탄창 용량', '감소', '증가', false], ['reloadMul', '장전 시간', '감소', '증가', true], ['shellMul', '한 발씩 넣는 시간', '감소', '증가', true],
    ['pelletMul', '산탄 퍼짐', '감소', '증가', true], ['recoilMul', '반동', '감소', '증가', true], ['sideMul', '좌우 반동', '감소', '증가', true], ['aimMul', '조준 시간', '감소', '증가', true], ['spreadMul', '탄 퍼짐', '감소', '증가', true], ['bloomMul', '연사 때 퍼짐', '감소', '증가', true],
    ['recoverMul', '퍼짐 회복', '느려짐', '빨라짐', false], ['swayMul', '조준 흔들림', '감소', '증가', true], ['equipMul', '꺼내는 시간', '감소', '증가', true], ['spotMul', '쏠 때 봇에게 들킬 확률', '감소', '증가', true]];
  function attFx(id) {
    const a = ITEMS[id], o = [], pc = (k) => `${Math.round(Math.abs(1 - k) * 100)}%`;
    if (a.zoom) { o.push([a.zoom < 1.5 ? '배율 없음 — 가까운 거리에서 빠르게 조준' : `배율 ${a.zoom}배`, 1]); o.push([`조준 시간 ${a.aimT.toFixed(2)}초`, a.aimT <= 0.2 ? 1 : a.aimT >= 0.3 ? -1 : 0]); }
    // v45.3 능력치 이름 → [글자, 1보다 작을 때, 클 때, 작은 것이 좋은가] · 좋은 것부터, 나쁜 것은 뒤로
    const up = [], dn = [];
    for (const [k, t, lo, hi, less] of AFX) { const v = a[k]; if (!v || v === 1) continue; const good = v < 1 === less; (good ? up : dn).push([`${t} ${pc(v)} ${v < 1 ? lo : hi}`, good ? 1 : -1]); }
    o.push(...up); if (a.hush) o.push(['멀리 있는 적의 지도에 총소리가 표시되지 않음', 1]); o.push(...dn);
    if (a.only) o.push([attOnlyText(id), 0]);
    return o;
  }
  const BAR = [['피해', (d) => d.dmg * (d.pellets || 1), 160], ['연사', (d) => d.rpm, 1100], ['사거리', (d) => d.range, 1000], ['반동 억제', (d) => 6.4 - Math.min(6, d.recoil), 6.4], ['탄창', (d) => d.mag, 100]];
  function statBars(id, vs) {
    const d = ITEMS[id], o = vs && ITEMS[vs], box = h('div', 'iv-bars'); if (d.rocket || d.lob || d.flare || !d.dmg) return box;
    for (const [n, f, m] of BAR) { const a = f(d), b = o && o.dmg ? f(o) : a, r = h('div', 'iv-bar'); r.appendChild(h('span', '', n)); const t = h('i'); const u = h('u'); u.style.width = clamp(a / m * 100, 3, 100) + '%'; t.appendChild(u); if (o && o.dmg) { const k = h('s'); k.style.left = clamp(b / m * 100, 0, 100) + '%'; t.appendChild(k); } r.appendChild(t); const df = a - b; r.appendChild(h('em', df > 1e-6 ? 'up' : df < -1e-6 ? 'dn' : '', n === '반동 억제' ? (df > 1e-6 ? '▲' : df < -1e-6 ? '▼' : '=') : String(Math.round(a)) + (df > 1e-6 ? ' ▲' : df < -1e-6 ? ' ▼' : ''))); box.appendChild(r); }
    return box;
  }
  function closePop() { if (pop) { pop = null; T.pop.hidden = true; T.pop.innerHTML = ''; } }
  function openPop(s, el, key) {
    const an = el.getBoundingClientRect ? el.getBoundingClientRect() : { left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 };
    let qty = s.qty ? inv().count(s.id) : 0;
    const act = (g, label, fn, cls) => { const b = btn(g, label, () => { fn(); }, cls); return b; };
    const draw = () => {
      const v = inv(), B = T.pop, sc = B.scrollTop; B.innerHTML = ''; const x = h('button', 'iv-px'); x.type = 'button'; x.setAttribute('aria-label', '닫기'); x.innerHTML = svg('x'); x.addEventListener('click', closePop);
      const head = (id, att, name, sub) => { const t = h('div', 'iv-ph'); t.appendChild(ico(id, att, wideItem(id) ? 'w' : '')); const n = h('div'); n.appendChild(h('b', '', name)); if (sub) n.appendChild(h('small', '', sub)); t.appendChild(n); t.appendChild(x); B.appendChild(t); };
      const fx = (id) => { const u = h('ul', 'iv-fx'); for (const [t, k] of attFx(id)) u.appendChild(h('li', k > 0 ? 'up' : k < 0 ? 'dn' : '', t)); B.appendChild(u); };
      const acts = h('div', 'iv-pa'), done = (fn) => () => { closePop(); fn(); };
      // 수량 고르기
      const pickN = (id, max, label, go) => {
        qty = clamp(qty || max, 1, max); const w = h('div', 'iv-q'), n = h('b', '', String(qty)), r = h('input'); r.type = 'range'; r.min = 1; r.max = max; r.step = 1; r.value = qty;
        const set = (k) => { qty = clamp(k, 1, max); r.value = qty; n.textContent = String(qty); }; r.addEventListener('input', () => set(+r.value)); r.addEventListener('change', () => r.blur());
        const mk = (t, f) => { const b = h('button', 'iv-b', t); b.type = 'button'; b.addEventListener('click', () => { f(); Audio.ui(); }); return b; }, st = max > 60 ? 10 : 1;
        w.append(mk('−', () => set(qty - st)), r, mk('+', () => set(qty + st)), n); const c = h('div', 'iv-qc'); c.append(mk('1', () => set(1)), mk('절반', () => set(Math.ceil(max / 2))), mk('모두', () => set(max))); B.append(w, c);
        acts.appendChild(act('drop', label, done(() => go(qty)), 'dr'));
      };
      if (s.k === 'gnd') {
        const it = s.it, d = ITEMS[it.id], hn = lootHint(pl(), it); head(it.id, it.inst && it.inst.att, itemLabel(it), it.box ? Crates.label(it.box) : hn.t);
        if (d.type === 'weapon') { const cw = v.weapons[d.slot === 'secondary' ? 2 : v.cur === 1 ? 1 : 0]; if (cw) B.appendChild(h('div', 'iv-vs', `세로 줄 = ${gunShort(cw.id)}`)); B.appendChild(statBars(it.id, cw && cw.id)); const at = Object.values((it.inst && it.inst.att) || {}).filter(Boolean); if (at.length) B.appendChild(h('p', 'iv-p', '달린 것: ' + at.map((a) => ITEMS[a].name).join(' · '))); }
        if (d.type === 'att') { fx(it.id); for (const i of fitsAtt(it.id)) { const now = v.weapons[i].att[d.slot]; acts.appendChild(act('hold', `${i + 1}번 ${gunN(i)}에 달기${now ? ` (${shortName(now)} 대신)` : ''}`, done(() => take(it, { att: i })), 'go')); } acts.appendChild(act('bag', '배낭에 넣기', done(() => take(it, { bag: true })))); }
        else if (d.type === 'weapon' && d.slot !== 'secondary' && v.weapons[0] && v.weapons[1]) for (const i of [0, 1]) acts.appendChild(act('swap', `${i + 1}번 ${gunN(i)} 대신`, done(() => take(it, { slot: i })), 'go'));
        else acts.appendChild(act('pick', '줍기', done(() => take(it)), 'go'));
      } else if (s.k === 'bag') {
        const id = s.id, d = ITEMS[id], n = v.count(id), w = (d.w || 0) * n;
        head(id, null, d.name, `${n}개 · 무게 ${w.toFixed(w % 1 ? 1 : 0)}`);
        if (d.type === 'heal') B.appendChild(h('p', 'iv-p', `체력 +${d.heal} · ${d.time}초 · 체력 ${d.cap}까지`)); if (d.type === 'boost') B.appendChild(h('p', 'iv-p', `부스트 +${d.boost} · ${d.time}초 · 천천히 회복하고 걸음이 빨라짐`));
        if (d.type === 'ammo') { const u = usesAmmo(id); B.appendChild(h('p', 'iv-p', u.length ? u.map((i) => `${i + 1}번 ${gunN(i)}`).join(' · ') + '에 씁니다' : '지금 가진 총에는 쓰지 않습니다')); }
        if (d.type === 'att') { fx(id); if (!s.qty) for (const i of fitsAtt(id)) { const now = v.weapons[i].att[d.slot]; acts.appendChild(act('hold', `${i + 1}번 ${gunN(i)}에 달기${now ? ` (${shortName(now)} 대신)` : ''}`, done(() => mount(i, id)), 'go')); } }
        if (!s.qty && (d.type === 'heal' || d.type === 'boost')) acts.appendChild(act('hold', '사용', () => use(id), 'go'));
        if (!s.qty && d.type === 'throw') { if (v.throwSel !== id) acts.appendChild(act('hold', '던질 것으로 고르기', done(() => { inv().throwSel = id; }), 'go')); else B.appendChild(h('p', 'iv-p', `G · 투척 버튼으로 던집니다`)); }
        if (n > 1) pickN(id, n, '버리기', (k) => dropItem(id, k)); else acts.appendChild(act('drop', '버리기', done(() => dropItem(id, 1)), 'dr'));
      } else if (s.k === 'gear') {
        const g = v.gear[s.s], d = ITEMS[g.id]; head(g.id, null, d.name, d.dur ? `내구도 ${Math.round(g.dur)} / ${d.dur}` : `용량 ${d.cap}`);
        if (d.red) B.appendChild(h('p', 'iv-p', `${s.s === 'helmet' ? '머리' : '몸통'} 피해 ${Math.round(d.red * 100)}% 감소`)); acts.appendChild(act('drop', '버리기', done(() => dropGear(s.s)), 'dr'));
      } else if (s.k === 'att' || s.k === 'slot') {
        const w = v.weapons[s.w], a = w.att[s.slot], gn = gunShort(w.id);
        if (a) { head(a, null, ITEMS[a].name, `${gn} · ${ATT_SLOT_KO[s.slot]}`); fx(a); } else { const t = h('div', 'iv-ph'); t.appendChild(gl(s.slot, 'big')); const n = h('div'); n.appendChild(h('b', '', `${ATT_SLOT_KO[s.slot]} 비어 있음`)); n.appendChild(h('small', '', gn)); t.appendChild(n); t.appendChild(x); B.appendChild(t); }
        const op = options(s.w, s.slot).filter((o) => o.id !== a);
        if (op.length) { B.appendChild(h('div', 'iv-gh', a ? '바꿔 달기' : '달 수 있는 것')); const g = h('div', 'iv-op'); for (const o of op) { const b = h('button', 'iv-b iv-o'); b.type = 'button'; b.appendChild(ico(o.id)); const n = h('span'); n.appendChild(h('b', '', ITEMS[o.id].name)); n.appendChild(h('small', '', (o.bag ? '배낭' : '바닥') + ' · ' + attFx(o.id).slice(0, 2).map((f) => f[0]).join(' · '))); b.appendChild(n); b.addEventListener('click', () => { closePop(); mount(s.w, o.id, o.bag ? {} : { it: o.it }); after(); }); g.appendChild(b); } B.appendChild(g); }
        else if (!a) B.appendChild(h('p', 'iv-p', '배낭과 주변에 달 수 있는 것이 없습니다. 이 총에 맞는 것: ' + ATT_IDS.filter((k) => ITEMS[k].slot === s.slot && attFits(k, w.id)).map((k) => ITEMS[k].name).join(' · ')));
        if (a) { for (const i of [0, 1, 2]) if (i !== s.w && v.weapons[i] && attFits(a, v.weapons[i].id)) acts.appendChild(act('swap', `${i + 1}번 ${gunN(i)}(으)로 옮기기`, done(() => mount(i, a, { w: s.w })), 'go')); acts.appendChild(act('bag', '떼어 배낭에', done(() => detach(s.w, s.slot)))); acts.appendChild(act('drop', '떼어 버리기', done(() => detach(s.w, s.slot, true)), 'dr')); }
        if (attLocked(w, s.slot)) acts.appendChild(act('auto', '다시 자동으로', done(() => reAuto(s.w))));
        if (attLocked(w, s.slot)) B.appendChild(h('p', 'iv-p hand', '직접 고른 칸이라 자동으로 바뀌지 않습니다. '));
      } else if (s.k === 'gun') {
        const w = v.weapons[s.w], d = ITEMS[w.id]; head(w.id, w.att, d.name, `${d.ammo ? AMMO_NAMES[d.ammo] + ' · ' : ''}${modeTxt(w)}${d.supply ? ' · 보급 전용' : ''}`);
        const o = v.weapons[s.w === 0 ? 1 : 0]; if (s.w < 2 && o) B.appendChild(h('div', 'iv-vs', `세로 줄 = ${gunShort(o.id)}`)); B.appendChild(statBars(w.id, s.w < 2 && o && o.id));
        if (s.w !== v.cur) acts.appendChild(act('hold', '들기', done(() => hold(s.w)), 'go')); if (s.w < 2) acts.appendChild(act('swap', '1번 ↔ 2번', done(() => swapGuns(pl())))); if (Object.keys(w.lock || {}).length) acts.appendChild(act('auto', '부착물 다시 자동으로', done(() => reAuto(s.w)))); acts.appendChild(act('drop', '버리기', done(() => dropGun(s.w)), 'dr'));
      } else if (s.k === 'mel') {
        const d = ITEMS[v.melee]; head(v.melee, null, d.name, '근접 무기'); B.appendChild(h('p', 'iv-p', `피해 ${d.dmg} (머리 1.5배) · 거리 ${d.reach}m · ${{ stab: '찌르기', slash: '베기 (이어 휘두르면 되베기)', bash: '크게 휘두르기', chop: '내려찍기' }[d.style]} · 하나만 들 수 있음`));
        acts.appendChild(act('drop', '버리기', done(() => dropFromInventory(pl(), G.scene, { melee: true })), 'dr'));
      }
      B.appendChild(acts); B.scrollTop = sc;
    };
    const live = () => (s.k === 'gnd' ? s.it.alive && HUD.lootList().includes(s.it) : s.k === 'bag' ? inv().count(s.id) > 0 : s.k === 'gear' ? !!inv().gear[s.s] : s.k === 'mel' ? !!inv().melee : !!inv().weapons[s.w] && (s.k !== 'att' || inv().weapons[s.w].att[s.slot] === s.id));
    if (!live()) return;
    pop = { s, key, draw, live, k: null }; draw(); T.pop.hidden = false; T.pop.scrollTop = 0;
    // 누른 것의 오른쪽 → 왼쪽 → 아래, 화면 안으로
    const pw = T.pop.offsetWidth, ph = T.pop.offsetHeight, W = innerWidth, H = innerHeight; let x = an.right + 8, y = an.top + an.height / 2 - ph / 2;
    if (x + pw > W - 6) x = an.left - pw - 8; if (x < 6) { x = clamp(an.left + an.width / 2 - pw / 2, 6, W - pw - 6); y = an.bottom + 8 + ph > H - 6 ? an.top - ph - 8 : an.bottom + 8; }
    T.pop.style.left = clamp(x, 6, Math.max(6, W - pw - 6)) + 'px'; T.pop.style.top = clamp(y, 6, Math.max(6, H - ph - 6)) + 'px';
  }

  // ---------- 올려 두기 (PC): 아래 줄에 할 수 있는 일 · 무게 미리 보기 ----------
  const TIP0 = '';
  function setHov(s) {
    if (hov === s) return; hov = s; if (IS_TOUCH || !T.tip) return; let t = TIP0;
    if (s) {
      const d = s.it ? ITEMS[s.it.id] : null;
      if (s.k === 'gnd') t = '클릭 줍기 · ' + (d.type === 'weapon' && d.slot !== 'secondary' ? '1 · 2 그 칸으로 줍기 · ' : d.type === 'att' ? '1 · 2 · 3 그 총에 달기 · ' : '') + '오른쪽 클릭 자세히';
      else if (s.k === 'bag') { const b = ITEMS[s.id]; t = (b.type === 'att' ? '두 번 클릭 달기 · 1 · 2 · 3 그 총에 달기' : b.type === 'throw' ? '두 번 클릭 고르기' : b.type === 'ammo' ? '클릭 수량 고르기' : '두 번 클릭 사용') + ' · 오른쪽 클릭 모두 버리기'; }
      else if (s.k === 'att') t = '클릭 자세히 · 두 번 클릭 · 오른쪽 클릭 떼기 · 끌어서 다른 총으로';
      else if (s.k === 'slot') t = '클릭 달 수 있는 것 보기';
      else if (s.k === 'gun' || s.k === 'mel') t = '클릭 들기 · 오른쪽 클릭 버리기 · 끌어서 자리 바꾸기';
      else if (s.k === 'gear') t = '클릭 자세히 · 오른쪽 클릭 버리기';
    }
    T.tip.textContent = t;
    const v = inv(), cap = v.capacity(); let p = 0; if (s && s.k === 'gnd' && cap < 9999) { const d = ITEMS[s.it.id]; if (d.w && d.type !== 'weapon') p = Math.min(1 - v.weight() / cap, d.w * s.it.count / cap); } T.lp.style.height = clamp(p * 100, 0, 100) + '%';
  }

  // ---------- 열기 · 닫기 · 매 프레임 ----------
  function open() { build(); on = true; K = { g: '', b: '', m: '', w: '' }; T.name.textContent = pl().name || ''; figT = 0; hpK = ''; needN = -1; hov = undefined; $('invPanel').hidden = false; document.body.classList.add('inv-open'); updateNearbyLoot(pl()); render(true); live(); setHov(null); T.say.hidden = true; tickT = 0.15; }
  function close() { document.body.classList.remove('inv-open'); on = false; cancel(); closePop(); clearTimeout(pickQ); pickQ = null; hov = null; }
  // 경기 갱신에서 (11_game.js): 창을 연 동안의 키 — 주변 물건 위에서 1·2·3 은 그 칸으로 · F 는 올려 둔 것(없으면 목록 맨 위) 줍기
  function keys() {
    if (!on) return; const s = hov;
    for (const [k, i] of [['w1', 0], ['w2', 1], ['w3', 2]]) if (s && Input.edge.has(k)) {
      const w = inv().weapons[i], id = s.k === 'gnd' ? s.it.id : s.k === 'bag' || s.k === 'att' ? s.id : null, d = id && ITEMS[id]; if (!d) continue;
      if (d.type === 'weapon' && s.k === 'gnd' && d.slot !== 'secondary' && i < 2) { Input.consume(k); take(s.it, { slot: i }); }
      else if (d.type === 'att' && w && !(s.k === 'att' && s.w === i)) { Input.consume(k); if (s.k === 'gnd') take(s.it, { att: i }); else { mount(i, id, s.k === 'att' ? { w: s.w } : {}); after(); } }
    }
    if (Input.consume('interact')) { const it = s && s.k === 'gnd' && s.it.alive ? s.it : list()[0]; if (it) take(it); }
    for (const k of ['throw', 'throwSwap', 'view', 'ping', 'inspect', 'fireMode', 'weaponCycle', 'weaponBack']) Input.consume(k);
  }
  function tick(dt) {
    if (!on) return; const p = pl(); if (!p || !p.alive || p.mode !== 'ground') { HUD.closeInv(); return; }
    live(); figTick(dt); tickT -= dt; if (tickT > 0) return; tickT = 0.15; updateNearbyLoot(p); render();
  }
  // 창을 연 채 걷기 (PC — 휴대폰은 창이 조이스틱을 덮는다)
  const walk = () => on && !IS_TOUCH && ['pausePanel', 'mapPanel', 'settingsPanel', 'helpPanel'].every((i) => $(i).hidden);
  return { open, close, render, tick, keys, walk, say, get on() { return on; }, _t: T };
})();
