// ============================================================
// 10_look.js — 창고 「외형」 (초대규모 1부): 성별 · 지역 · 출발 얼굴 · 피부색 · 눈 색 · 이목구비 · 머리 모양 · 수염
//  값은 SETTINGS.body 에 — 새 값(sex · reg · sk · eyeI · fx · hs)과 함께 옛 빌드가 읽는 tone · hair · hairColor · beard · eye 도 맞춰 씀
//  지역은 출발 얼굴일 뿐 — 모든 값은 따로 바꿀 수 있다. 성별은 얼굴·머리 모양만 (키·뼈 길이·맞는 판정은 모두 같음)
//  로비 캐릭터: 피부색·머리 색처럼 몸까지 바뀌는 값은 Lobby.setLook, 이목구비는 얼굴만 다시 만듦 (rig.refreshFace)
// ============================================================
const LookUI = (() => {
  const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0').slice(-6);
  let sub = 'base', grp = 'eyes', saveT = 0, raf = 0, pend = null;
  // 지금 값 (검사한 것) — 옛 설정은 피부색에서 가장 가까운 단계
  function cur() {
    const b = Object.assign({}, SETTINGS.body || {}), n = Face.norm(b), look = Body.makeLook(null, b), f = Face.resolve(look);
    return Object.assign(b, { sex: n.sex, reg: n.reg, sk: f.sk, eyeI: n.eyeI >= 0 ? n.eyeI : Math.max(0, Face.EYE.indexOf(look.eye)), fx: Object.assign({}, n.fx), hs: Face.hairOf(look), hairColor: look.hairColor, beard: look.beard });
  }
  // 저장 + 로비에 보이기 (full = 몸까지 다시)
  function commit(b, full) {
    b.tone = Face.SKIN[b.sk]; b.eye = Face.EYE[b.eyeI] !== undefined ? Face.EYE[b.eyeI] : b.eye; b.hair = Face.LEGACY_HAIR[b.hs] || 'short';
    if (b.sex === 'f') b.beard = 'none';
    if (!Object.keys(b.fx).length) delete b.fx;
    SETTINGS.body = b;
    clearTimeout(saveT); saveT = setTimeout(() => saveSettings(), full ? 0 : 500);
    if (full || !Lobby.rig || !Lobby.rig.refreshFace) { Lobby.setLook(SETTINGS.look); return; }
    pend = b; if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; const x = pend; pend = null; if (x && Lobby.rig) Lobby.rig.refreshFace(Body.makeLook(SETTINGS.look, x)); });
  }
  // 출발 얼굴: 그 지역·성별의 n 번째 — 머리 모양·색은 지금 것 그대로 (성별이 바뀌면 수염은 없앰)
  function preset(b, reg, sex, k) {
    const L = Face.PRESETS.filter((p) => p.reg === reg && p.sex === sex), p = L[k % L.length];
    return Object.assign(b, { sex, reg, sk: p.sk, eyeI: p.eyeI, fx: Object.assign({}, p.fx) });
  }
  const chip = (box, label, on, fn, title) => { const e = h('button', 'lk-chip' + (on ? ' on' : ''), label); e.type = 'button'; e.setAttribute('aria-pressed', on ? 'true' : 'false'); if (title) e.title = title; e.addEventListener('click', () => { Audio.init(); Audio.ui(); fn(); }); box.appendChild(e); return e; };
  const sw = (box, color, on, fn, title) => { const e = h('button', 'lk-sw' + (on ? ' on' : '')); e.type = 'button'; e.style.setProperty('--c', hex(color)); e.title = title || ''; e.setAttribute('aria-pressed', on ? 'true' : 'false'); e.addEventListener('click', () => { Audio.init(); Audio.ui(); fn(); }); box.appendChild(e); return e; };
  const row = (box, title, note) => { const r = h('div', 'lk-row'), t = h('div', 'lk-t'); t.appendChild(h('b', '', title)); if (note) t.appendChild(h('small', '', note)); r.appendChild(t); const c = h('div', 'lk-c'); r.appendChild(c); box.appendChild(r); return c; };
  // 창고 목록 자리에 그림 — subBar(작은 탭 그리기 · renderWarehouse 의 것), again(다시 그리기)
  function render(grid, subBar, ctx, again) {
    if (!Face.ready) Face.load();
    subBar([['base', '기본'], ['feat', '이목구비'], ['hair', '머리']], sub, (k) => { sub = k; });
    const b = cur(), wrap = h('div', 'lk'); grid.appendChild(wrap);
    const RN = (id) => { const r = Face.REGIONS.find((x) => x.id === id); return r ? r.name : '지역 없음'; };
    ctx(`외형 · ${b.sex === 'f' ? '여성' : '남성'} · ${RN(b.reg)} · 피부 ${b.sk + 1}단계`);
    if (!Face.ready) { const w = h('div', 'lk-wait', '사실 얼굴 데이터를 받는 중… (받기 전에는 예전 얼굴로 보입니다)'); wrap.appendChild(w); Face.onReady(() => again()); }
    if (sub === 'base') {
      const s = row(wrap, '성별', '얼굴·머리 모양만 달라집니다 — 키와 맞는 판정은 같음');
      chip(s, '남성', b.sex === 'm', () => { if (b.sex !== 'm') { preset(b, b.reg || 'ea', 'm', 0); commit(b, true); again(); } });
      chip(s, '여성', b.sex === 'f', () => { if (b.sex !== 'f') { preset(b, b.reg || 'ea', 'f', 0); if (b.hs === 'buzz' || b.hs === 'crew') b.hs = 'bun'; commit(b, true); again(); } });
      const r = row(wrap, '지역', '고르면 그 지역의 출발 얼굴로 — 이목구비·피부색은 따로 바꿀 수 있습니다');
      for (const R of Face.REGIONS) chip(r, R.name, b.reg === R.id, () => { preset(b, R.id, b.sex, 0); commit(b, true); again(); });
      if (b.reg) {
        const p = row(wrap, '출발 얼굴');
        const L = Face.PRESETS.filter((x) => x.reg === b.reg && x.sex === b.sex);
        L.forEach((x, i) => chip(p, '얼굴 ' + 'ABCD'[i], b.sk === x.sk && JSON.stringify(b.fx) === JSON.stringify(x.fx), () => { preset(b, b.reg, b.sex, i); commit(b, true); again(); }, '이목구비를 이 얼굴로 (머리 모양은 그대로)'));
        chip(p, '무작위', false, () => {
          const fx = {}; for (let i = 0; i < Face.FEAT.length; i++) if (Math.random() < 0.45) fx['f' + i] = Math.round((Math.random() * 2 - 1) * 40);
          const R = Face.REGIONS.find((x) => x.id === b.reg); b.fx = fx; b.sk = R.sk[0] + Math.floor(Math.random() * (R.sk[1] - R.sk[0] + 1)); commit(b, true); again();
        }, '이 지역 안에서 이목구비·피부색을 무작위로');
      }
      const k = row(wrap, '피부색');
      Face.SKIN.forEach((c, i) => sw(k, c, b.sk === i, () => { b.sk = i; commit(b, true); again(); }, `피부 ${i + 1}단계`));
      const e = row(wrap, '눈 색');
      const EN = ['진한 갈색', '갈색', '개암색', '파랑', '회청'];
      Face.EYE.forEach((c, i) => sw(e, c, b.eyeI === i, () => { b.eyeI = i; commit(b, true); again(); }, EN[i]));
    } else if (sub === 'feat') {
      const g = row(wrap, '부위');
      const groups = Object.keys(Face.GROUPS);
      if (!groups.includes(grp)) grp = 'eyes';
      for (const k of groups) chip(g, Face.GROUPS[k], grp === k, () => { grp = k; again(); });
      const list = h('div', 'lk-sl'); wrap.appendChild(list);
      const items = Face.FEAT.map((f, i) => [f[0], f[1], 'f' + i]).concat(Face.PAINT.map((p) => [p[0], p[1], p[2]])).filter((x) => x[0] === grp);
      for (const [, name, key] of items) {
        const it = h('label', 'lk-s'), v = b.fx[key] || 0, out = h('output', '', String(v));
        it.appendChild(h('span', '', name));
        const inp = h('input'); inp.type = 'range'; inp.min = -100; inp.max = 100; inp.step = 1; inp.value = v; inp.setAttribute('aria-label', name);
        inp.addEventListener('input', () => { const x = +inp.value; out.textContent = String(x); if (x) b.fx[key] = x; else delete b.fx[key]; commit(b, false); });
        inp.addEventListener('dblclick', () => { inp.value = 0; out.textContent = '0'; delete b.fx[key]; commit(b, false); });
        it.appendChild(inp); it.appendChild(out); list.appendChild(it);
      }
      const ft = h('div', 'lk-foot');
      const rs = h('button', 'btn sm', `${Face.GROUPS[grp]} 되돌리기`); rs.type = 'button';
      rs.addEventListener('click', () => { Audio.init(); Audio.ui(); for (const [, , key] of items) delete b.fx[key]; commit(b, false); again(); });
      ft.appendChild(rs); ft.appendChild(h('small', '', '막대를 두 번 누르면 0 으로')); wrap.appendChild(ft);
    } else {
      const s = row(wrap, '머리 모양', '헬멧·모자를 쓰면 그 밑으로 들어갑니다');
      for (const id of Face.HAIR_IDS) chip(s, Face.HAIR_NAMES[id], b.hs === id, () => { b.hs = id; commit(b, true); again(); });
      const c = row(wrap, '머리 색');
      const HN = ['검정', '흑갈색', '진한 갈색', '갈색', '밝은 갈색', '적갈색', '회색'];
      Face.HAIRC.forEach((x, i) => sw(c, x, b.hairColor === x, () => { b.hairColor = x; commit(b, true); again(); }, HN[i]));
      if (b.sex === 'm') {
        const d = row(wrap, '수염');
        for (const [id, nm] of [['none', '없음'], ['stubble', '짧은 수염'], ['beard', '턱수염']]) chip(d, nm, b.beard === id, () => { b.beard = id; commit(b, true); again(); });
      }
    }
  }
  return { render };
})();
