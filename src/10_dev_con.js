// ============================================================
// 10_dev_con.js — v30.4 개발자 명령어 콘솔 (개발자·부개발자 계정만)
//  · 여는 법: 개발자 도구 위쪽 「⌨ 명령어 콘솔」 · PC 는 ` (숫자 1 왼쪽 키) · 닫기 Esc / ✕
//  · 명령어는 /이름 인자… — 모르는 명령어는 /help (전체 목록) · /help 이름 (사용법·예시) · 틀린 이름은 비슷한 명령을 알려 준다
//  · 개발자 도구(10_dev.js)의 모든 기능을 명령어로: 재화·레벨·미션·에보·스킨 / 무적·무한 탄약·순간이동·자기장·총·차량·장비·적 탈락 /
//    FPS 표시 / 티어 컷신 / 관전 / 계정 관리(목록·상세·골드 탄피(비밀번호 확인)·초기화·삭제·아이디 변경·밴·베타 테스터·부개발자)
//  · 프로그래밍(확장): 한 줄에 ; 로 여러 명령 · > 자바스크립트 (게임 코드 안에서 실행 — G · CHARS · ITEMS · Dev · Eco … 그대로)
//    /def 로 새 명령(매크로 · JS) · /edit 로 여러 줄 스크립트 편집기 · /bind 단축키 · /every 반복 · /repeat · /wait · /on 사건(경기 시작·끝·로비·로그인)
//    스크립트에서 ld.cmd(이름, { desc, run(args) }) 로 명령을 바로 추가 · /export · /import 로 다른 기기에 옮김
//  · 저장: 만든 명령·단축키·사건·입력 기록은 이 기기에만 (store 'devcon') — 서버로 가지 않음
//  · 경기 치트는 개발자 도구와 같은 규칙: 같이 하기(파티) 경기에서는 꺼짐 · 서버 권한(계정 관리)은 서버가 다시 확인한다
//  · 새 내장 명령을 코드에서 더하려면: DevCon.register('이름', { cat, desc, usage, ex, alias, rest, match, devOnly, comp, run })
// ============================================================
const DevCon = (() => {
  const D0 = { cmds: {}, binds: {}, on: {}, hist: [] };
  const S = Object.assign({}, D0, store.get('devcon', null) || {});
  for (const k of ['cmds', 'binds', 'on']) if (!S[k] || typeof S[k] !== 'object') S[k] = {};
  if (!Array.isArray(S.hist)) S.hist = [];
  const save = () => store.set('devcon', { cmds: S.cmds, binds: S.binds, on: S.on, hist: S.hist.slice(-100) });
  const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const ok = () => Dev.is();
  const inMatch = () => G.state === 'play' && !!G.player;

  // ---------- 명령 목록 ----------
  //  spec: cat 분류 · desc 한 줄 설명 · usage 사용법 · ex 예시 · alias 다른 이름 · rest 앞 인자 n개 뒤의 나머지를 글 그대로(rest) 받음
  //        match 경기 치트(같이 하기에선 꺼짐) · devOnly 개발자만(부개발자 안 됨) · comp(i, args) 자동완성 후보 · run(args, rest, ctx)
  const CMDS = {}, ALIAS = {}, CATS = [];
  function register(name, spec) {
    name = String(name).toLowerCase();
    CMDS[name] = Object.assign({ cat: '확장', desc: '', usage: '', ex: [], alias: [] }, spec, { name });
    if (!CATS.includes(CMDS[name].cat)) CATS.push(CMDS[name].cat);
    for (const a of CMDS[name].alias) ALIAS[a.toLowerCase()] = name;
    return CMDS[name];
  }
  const findCmd = (n) => CMDS[n] || CMDS[ALIAS[n]] || null;

  // ---------- 화면 ----------
  let ui = null;
  const isOpen = () => !!ui && !ui.root.hidden;
  const LOG_MAX = 500;
  function print(t, kind = '') {
    if (t === undefined) return;
    const txt = typeof t === 'string' ? t : fmt(t);
    if (!ui) build();
    const e = h('div', 'dcon-l' + (kind ? ' ' + kind : ''), txt);
    ui.log.appendChild(e);
    while (ui.log.childNodes.length > LOG_MAX) ui.log.removeChild(ui.log.firstChild);
    ui.log.scrollTop = ui.log.scrollHeight;
    return txt;
  }
  // 값 보여 주기: 순환 참조·three.js 객체도 짧게 (깊이 2 · 키 30개)
  function fmt(v, d = 0, seen = new Set()) {
    if (v === null) return 'null'; if (v === undefined) return 'undefined';
    const t = typeof v;
    if (t === 'string') return d ? JSON.stringify(v.length > 120 ? v.slice(0, 120) + '…' : v) : v;
    if (t === 'number') return Number.isInteger(v) ? String(v) : String(+v.toFixed(4));
    if (t === 'boolean' || t === 'bigint') return String(v);
    if (t === 'function') return `ƒ ${v.name || '(익명)'}()`;
    if (t === 'symbol') return v.toString();
    if (seen.has(v)) return '[순환]';
    if (v.isVector3) return `Vector3(${fmt(v.x)}, ${fmt(v.y)}, ${fmt(v.z)})`;
    if (v.isVector2) return `Vector2(${fmt(v.x)}, ${fmt(v.y)})`;
    if (v.isObject3D) return `${v.type}${v.name ? ' "' + v.name + '"' : ''} (자식 ${v.children.length})`;
    if (v instanceof Element) return `<${v.tagName.toLowerCase()}${v.id ? '#' + v.id : ''}>`;
    if (v instanceof Error) return `${v.name}: ${v.message}`;
    if (d >= 2) return Array.isArray(v) ? `[배열 ${v.length}]` : v instanceof Map ? `[Map ${v.size}]` : '{…}';
    seen.add(v);
    const pad = '  '.repeat(d + 1), end = '  '.repeat(d);
    let out;
    if (Array.isArray(v)) {
      const xs = v.slice(0, 30).map((x) => fmt(x, d + 1, seen)); if (v.length > 30) xs.push(`… ${v.length - 30}개 더`);
      out = xs.join(', ').length < 90 ? `[${xs.join(', ')}]` : `[\n${pad}${xs.join(',\n' + pad)}\n${end}]`;
    } else if (v instanceof Map || v instanceof Set) {
      const xs = [...v].slice(0, 30).map((x) => (v instanceof Map ? `${fmt(x[0], d + 1, seen)} → ${fmt(x[1], d + 1, seen)}` : fmt(x, d + 1, seen)));
      out = `${v instanceof Map ? 'Map' : 'Set'}(${v.size}) {${xs.length ? '\n' + pad + xs.join(',\n' + pad) + '\n' + end : ''}}`;
    } else {
      let ks = []; try { ks = Object.keys(v); } catch (e) { /* 프록시 등 */ }
      const xs = ks.slice(0, 30).map((k) => { let x; try { x = v[k]; } catch (e) { x = '[읽기 실패]'; } return `${k}: ${fmt(x, d + 1, seen)}`; });
      if (ks.length > 30) xs.push(`… 키 ${ks.length - 30}개 더`);
      out = !xs.length ? '{}' : xs.join(', ').length < 90 ? `{ ${xs.join(', ')} }` : `{\n${pad}${xs.join(',\n' + pad)}\n${end}}`;
    }
    seen.delete(v); return out;
  }

  // ---------- 입력 나누기 ----------
  //  토큰: 공백으로 나눔 · "따옴표" '따옴표' 안의 공백은 그대로
  function tokens(s) {
    const out = []; let i = 0, n = s.length;
    while (i < n) {
      while (i < n && /\s/.test(s[i])) i++; if (i >= n) break;
      let t = '';
      while (i < n && !/\s/.test(s[i])) {
        const q = s[i];
        if (q === '"' || q === "'") { i++; while (i < n && s[i] !== q) { if (s[i] === '\\' && i + 1 < n) i++; t += s[i++]; } i++; } else t += s[i++];
      }
      out.push(t);
    }
    return out;
  }
  //  앞 토큰 k개와 그 뒤 나머지 글(그대로)
  function head(s, k) {
    const out = []; let i = 0; const n = s.length;
    for (let j = 0; j < k; j++) {
      while (i < n && /\s/.test(s[i])) i++; if (i >= n) break;
      let t = '';
      while (i < n && !/\s/.test(s[i])) { const q = s[i]; if (q === '"' || q === "'") { i++; while (i < n && s[i] !== q) { if (s[i] === '\\' && i + 1 < n) i++; t += s[i++]; } i++; } else t += s[i++]; }
      out.push(t);
    }
    return { toks: out, rest: s.slice(i).trim() };
  }
  //  한 줄을 ; 로 나눈 명령들 — 따옴표 안의 ; 는 그대로 · '>'(자바스크립트)나 나머지 글을 받는 명령(rest)이 나오면 그 뒤 줄 끝까지가 그 명령의 것
  function split(line) {
    const out = []; let i = 0; const n = line.length;
    while (i < n) {
      while (i < n && /[\s;]/.test(line[i])) i++; if (i >= n) break;
      const seg0 = line.slice(i), nm = (tokens(seg0.replace(/^\//, '').split(/\s/)[0] || '')[0] || '').toLowerCase(), c = findCmd(nm);
      if (seg0[0] === '>' || (c && c.rest !== undefined)) { out.push(seg0.trim()); break; }
      let j = i, q = '';
      for (; j < n; j++) { const ch = line[j]; if (q) { if (ch === '\\') j++; else if (ch === q) q = ''; } else if (ch === '"' || ch === "'") q = ch; else if (ch === ';') break; }
      out.push(line.slice(i, j).trim()); i = j + 1;
    }
    return out.filter(Boolean);
  }

  // ---------- 실행 ----------
  let depth = 0;
  // line: 한 줄(여러 명령 가능) · ctx.src: 'user'(입력) · 'bind' · 'timer' · 'on' · 'script' — 콘솔이 닫혀 있을 때 단축키 결과는 화면 알림으로
  async function exec(line, ctx = {}) {
    if (!ok()) { print('개발자·부개발자 계정으로 로그인해야 씁니다', 'bad'); return; }
    if (depth > 12) { print('명령이 너무 깊게 이어졌습니다 (자기 자신을 부르는 매크로?) — 멈춤', 'bad'); return; }
    depth++;
    try { let r; for (const c of split(String(line || ''))) r = await one(c, ctx); return r; }
    finally { depth--; }
  }
  function out(r, kind, ctx) {
    if (r === undefined || r === '') return;
    if (ctx.src === 'timer' && kind !== 'bad') return;   // 반복은 오류만 (값을 보려면 print(…))
    const t = print(r, kind);
    if (!isOpen() && (ctx.src === 'bind' || ctx.src === 'on') && typeof HUD !== 'undefined') HUD.toast(String(t).split('\n')[0].slice(0, 90), kind === 'bad' ? 'warn' : 'ok');
  }
  async function one(c, ctx) {
    let t = c.trim(); if (!t) return;
    if (t[0] === '>') { try { const r = await runJs(t.slice(1)); if (r !== undefined) out(r, 'val', ctx); return r; } catch (e) { out(`JS 오류: ${e && e.message || e}`, 'bad', ctx); return; } }
    if (t[0] === '/') t = t.slice(1);
    const nm = (t.match(/^\S+/) || [''])[0].toLowerCase();
    const spec = findCmd(nm), user = !spec && S.cmds[nm];
    if (!spec && !user) { out(unknown(nm), 'bad', ctx); return; }
    if (user) {
      const { toks } = head(t, 99), args = toks.slice(1);
      try {
        if (user.k === 'js') { const r = await callJs(user.body, args, nm); if (r !== undefined) out(r, 'val', ctx); return r; }
        const body = user.body.replace(/\$\*/g, args.join(' ')).replace(/\$(\d)/g, (m, d) => (args[d - 1] !== undefined ? args[d - 1] : ''));
        return await exec(body, ctx);
      } catch (e) { out(`/${nm} 오류: ${e && e.message || e}`, 'bad', ctx); return; }
    }
    let args, rest = '';
    if (spec.rest !== undefined) { const p = head(t, 1 + spec.rest); args = p.toks.slice(1); rest = p.rest; } else args = tokens(t).slice(1);
    if (spec.devOnly && Dev.sub()) { out(`/${spec.name} 은 개발자만 쓸 수 있습니다 (부개발자 안 됨)`, 'bad', ctx); return; }
    if (spec.match) {
      if (!inMatch()) { out(`/${spec.name} 은 경기·훈련장·데스매치 중에만 쓸 수 있습니다`, 'bad', ctx); return; }
      if (Dev.netOff()) { out(Dev.offWhy(), 'bad', ctx); return; }   // v37.5 친구 파티의 같이 하기(일반) 경기는 됨 — 온라인 매칭·랭크만 꺼짐
    }
    try {
      const r = await spec.run(args, rest, ctx);
      if (typeof r === 'string') out(r, 'ok', ctx); else if (r && r.err) out(r.err, 'bad', ctx);
      return r;
    } catch (e) { out(`/${spec.name} 오류: ${e && e.message || e}`, 'bad', ctx); }
  }
  // 모르는 명령: 비슷한 이름(편집 거리 2 이하 · 앞글자 같음)을 알려 준다
  function lev(a, b) {
    const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i]);
    for (let j = 1; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  function names() { return [...Object.keys(CMDS), ...Object.keys(ALIAS), ...Object.keys(S.cmds)]; }
  function unknown(nm) {
    if (!nm) return '명령어를 입력하세요 — 전체 목록은 /help';
    const near = names().map((x) => [x, x.startsWith(nm) ? 0 : lev(nm, x)]).filter((x) => x[1] <= Math.max(1, Math.min(2, nm.length - 1))).sort((a, b) => a[1] - b[1]).slice(0, 4).map((x) => '/' + x[0]);
    return `알 수 없는 명령어: /${nm}` + (near.length ? ` — 혹시 ${near.join(' · ')} ?` : '') + ' · 전체 목록은 /help';
  }

  // ---------- 자바스크립트 ----------
  //  게임 코드 안(이 모듈)에서 직접 eval — 게임의 모든 모듈·값(G · CHARS · ITEMS · Dev · Eco · HUD …)을 그대로 쓸 수 있다
  //  스크립트에서 쓰는 도우미: print(값) · run('/명령') · sleep(초) · ask('질문') · ld (아래) · args(명령 인자)
  const sleep = (s) => new Promise((r) => setTimeout(r, Math.max(0, +s || 0) * 1000));
  const run = (line) => exec(line, { src: 'script' });
  const ld = {
    run, print, sleep, ask: (q, o) => ask(q, o),
    cmd: (name, spec) => { if (typeof spec === 'function') spec = { run: spec }; const n0 = String(name).toLowerCase(); if ((CMDS[n0] && !CMDS[n0].ext) || ALIAS[n0]) throw new Error(`/${n0} 은 내장 명령입니다`); const s = register(name, Object.assign({ cat: '확장', desc: '스크립트로 추가한 명령' }, spec, { ext: 1 })); return `/${s.name} 추가`; },
    toast: (t, k) => HUD.toast(String(t), k || 'ok'),
    // v30.71 경기 치트 스크립트의 첫 줄: 경기 중 · 혼자 하는 경기 · 살아 있음을 확인하고 내 캐릭터를 돌려줌 (아니면 오류로 멈춤 — 내장 경기 명령과 같은 규칙)
    cheat() { const p = G.player; if (G.state !== 'play' || !p) throw new Error('경기·훈련장·데스매치 중에만 쓸 수 있습니다'); if (Dev.netOff()) throw new Error(Dev.offWhy()); if (!p.alive) throw new Error('살아 있을 때만 쓸 수 있습니다'); return p; },
    get player() { return G.player; }, get state() { return G.state; },
    get cmds() { return Object.keys(CMDS); }, store: { get: (k, d) => store.get('devcon.u.' + k, d), set: (k, v) => store.set('devcon.u.' + k, v) },
  };
  // 아래 함수 안의 eval 은 직접 eval — 이 자리에서 보이는 이름(print · run · sleep · ask · ld 와 게임 전체)이 코드에 보인다
  function compile(src) { return eval(src); }
  function fnOf(body, name) {
    try { return compile('(async function ' + (name ? 'dc_' + name.replace(/[^\w$]/g, '_') : '') + '(args) {\n' + body + '\n})'); }
    catch (e) { throw new Error(`스크립트 문법 오류 — ${e.message}`); }
  }
  async function runJs(code) {
    code = String(code || '').trim(); if (!code) return;
    let f; try { f = compile('(async function (args) { return (' + code + '\n); })'); } catch (e) { f = null; }
    if (!f) f = fnOf(code);
    return f([]);
  }
  //  /def 의 한 줄 JS: 식이면 return (식) 으로, 아니면 문장 그대로
  function jsBody(b) { try { fnOf('return (' + b + '\n);'); return 'return (' + b + '\n);'; } catch (e) { fnOf(b); return b; } }
  const JSC = new Map();   // 이름 → [본문, 함수] (본문이 바뀌면 다시 만든다)
  function callJs(body, args, name) {
    let c = JSC.get(name); if (!c || c[0] !== body) { c = [body, fnOf(body, name)]; JSC.set(name, c); }
    return c[1](args);
  }

  // ---------- 질문 (다음 입력 한 줄을 답으로) ----------
  //  pw: 입력칸을 비밀번호 칸으로 (화면·입력 기록에 남지 않음) · Esc = 취소(null)
  let pending = null;
  function ask(q, o = {}) {
    if (!ui) build();
    if (pending) pending.res(null);
    print(q, 'ask');
    return new Promise((res) => {
      pending = { res, pw: !!o.pw };
      ui.inp.type = o.pw ? 'password' : 'text'; ui.inp.autocomplete = o.pw ? 'current-password' : 'off';
      ui.inp.placeholder = o.pw ? '비밀번호 (Esc = 취소)' : '답을 입력 (Esc = 취소)';
      ui.root.classList.add('asking');
      if (!isOpen()) open(); else setTimeout(() => ui.inp.focus(), 0);
    });
  }
  function answer(v) {
    const P = pending; if (!P) return false;
    pending = null; ui.inp.type = 'text'; ui.inp.autocomplete = 'off'; ui.inp.placeholder = PH; ui.root.classList.remove('asking');
    if (v !== null) print(P.pw ? '••••••' : v, 'in');
    P.res(v); return true;
  }
  const yes = async (q) => { const a = await ask(q + '  (y = 예)'); return !!a && /^(y|yes|예|네|ㅇ)$/i.test(a.trim()); };

  // ---------- 공용 도우미 ----------
  const onOff = (a, cur) => { const s = String(a || '').toLowerCase(); return /^(on|1|켬|켜|true|y)$/.test(s) ? true : /^(off|0|끔|꺼|false|n)$/.test(s) ? false : !cur; };
  const OOC = () => ['on', 'off'];
  const F = Dev.flags;
  function flag(k, label, a) { Dev.setFlag(k, onOff(a, F[k])); return `${label} ${F[k] ? '켬' : '끔'}`; }   // setFlag: 저장 · 같이 하기면 무적을 알림
  const num = (a, def, lo = -Infinity, hi = Infinity) => { if (a === undefined || a === '') return def; const n = Number(String(a).replace(/[,_]/g, '')); if (!Number.isFinite(n)) throw new Error(`숫자가 아닙니다: ${a}`); return clamp(n, lo, hi); };
  const need = (a, what) => { if (a === undefined || a === '') throw new Error(`${what}을(를) 적어 주세요`); return a; };
  const P = () => { const p = G.player; if (!p || !p.alive) throw new Error('살아 있을 때만 쓸 수 있습니다'); return p; };
  function lvUp(k) { for (let i = 0; i < k; i++) { const l = levelFromXp(STATS.xp || 0); STATS.xp = (STATS.xp || 0) + (l.need - l.cur); } saveStats(); HUD.renderLobby(); return `레벨 ${levelFromXp(STATS.xp).lv}`; }
  const ids = (pred) => Object.keys(ITEMS).filter((id) => pred(ITEMS[id]));
  const idMatch = (a, list, name) => {
    const s = String(a || '').toLowerCase(); if (!s) return null;
    return list.find((id) => id.toLowerCase() === s) || list.find((id) => name(id).toLowerCase() === s) || list.find((id) => name(id).toLowerCase().replace(/\s/g, '').includes(s.replace(/\s/g, ''))) || null;
  };
  const tierIdx = (a) => { const s = String(a || '').toLowerCase(); const n = Number(s); if (Number.isInteger(n) && n >= 1 && n < RANK_TIERS.length) return n; const i = RANK_TIERS.findIndex((t, i2) => i2 > 0 && (t.name.toLowerCase() === s || t.name.toLowerCase().startsWith(s))); return i > 0 ? i : -1; };
  const parseDur = (a) => { const m = /^(\d+)\s*(m|분|h|시간|d|일)?$/i.exec(String(a || '').trim()); if (!m) return null; const n = +m[1], u = (m[2] || 'd').toLowerCase(), mul = /^(m|분)$/.test(u) ? 1 : /^(h|시간)$/.test(u) ? 60 : 1440; return n >= 1 && n <= 999 ? { min: n * mul, label: n + (mul === 1 ? '분' : mul === 60 ? '시간' : '일') } : null; };

  // ============================================================
  // 내장 명령
  // ============================================================
  // ---------- 기본 ----------
  register('help', { cat: '기본', alias: ['?', '도움말'], desc: '명령어 목록 · /help 이름 = 사용법과 예시', usage: '/help [명령어 | 분류]', ex: ['/help', '/help give', '/help 계정'],
    comp: () => names(), run(a) {
      const q = String(a[0] || '').replace(/^\//, '').toLowerCase();
      if (q) {
        const c = findCmd(q);
        if (c) {
          print(`/${c.name}${c.alias.length ? '  (= ' + c.alias.map((x) => '/' + x).join(' ') + ')' : ''} — ${c.desc}`, 'hd');
          if (c.usage) print('사용법  ' + c.usage, 'dim');
          if (c.ex && c.ex.length) print('예시    ' + c.ex.join('   '), 'dim');
          if (c.more) print(c.more, 'dim');
          if (c.match) print('· 경기 중에만 (같이 하기 경기에서는 꺼짐)', 'dim'); if (c.devOnly) print('· 개발자만 (부개발자 안 됨)', 'dim');
          return;
        }
        if (S.cmds[q]) { const u = S.cmds[q]; print(`/${q} — 내가 만든 ${u.k === 'js' ? '스크립트' : '매크로'}${u.desc ? ' · ' + u.desc : ''}`, 'hd'); print(u.body, 'dim'); return; }
        const cat = CATS.find((x) => x === a[0] || x.toLowerCase() === q);
        if (cat) { listCat(cat); return; }
        return { err: unknown(q) };
      }
      print(`개발자 명령어 콘솔 — 명령 ${Object.keys(CMDS).length}개 · Tab 자동완성 · ↑↓ 입력 기록 · ; 로 여러 명령 · > 로 자바스크립트`, 'hd');
      for (const cat of CATS) listCat(cat);
      if (Object.keys(S.cmds).length) print('[내가 만든 명령]  ' + Object.keys(S.cmds).map((k) => '/' + k).join('  '), 'cat');
      print('자세히: /help 명령어 (예: /help acc) · 프로그래밍 안내: /help js', 'dim');
    } });
  function listCat(cat) {
    const L = Object.values(CMDS).filter((c) => c.cat === cat);
    print(`[${cat}]`, 'cat');
    for (const c of L) print(`  /${c.name.padEnd(9)} ${c.desc}`, 'li');
  }
  register('clear', { cat: '기본', alias: ['cls'], desc: '화면 지우기 (Ctrl+L)', usage: '/clear', run() { ui.log.innerHTML = ''; } });
  register('echo', { cat: '기본', rest: 0, desc: '글 출력 (매크로 안내용)', usage: '/echo 글', ex: ['/echo 준비 완료'], run: (a, r) => r || ' ' });
  register('history', { cat: '기본', alias: ['hist'], desc: '입력 기록 보기 · /history clear = 지우기', usage: '/history [clear]', run(a) {
    if (a[0] === 'clear') { S.hist = []; save(); return '입력 기록을 지웠습니다'; }
    if (!S.hist.length) return '입력 기록이 없습니다';
    S.hist.slice(-30).forEach((x, i, L) => print(`  ${String(S.hist.length - L.length + i + 1).padStart(3)}  ${x}`, 'li'));
  } });
  register('status', { cat: '기본', alias: ['who'], desc: '내 계정·권한·지금 상태', usage: '/status', run() {
    const p = G.player;
    return `${Dev.roleName()} ${Cloud.name || '?'} · 화면 ${G.state}${inMatch() ? ` · ${G.training ? '훈련장' : G.dm ? '데스매치' : '배틀로얄'}${G.net ? Dev.netOff() ? ' · 같이 하기(치트 꺼짐)' : ' · 같이 하기(치트 켬)' : ''}` : ''}` +
      (p && inMatch() ? ` · 체력 ${Math.round(p.hp)} · X ${p.pos.x.toFixed(1)} Z ${p.pos.z.toFixed(1)}` : '') +
      ` · 켜 둔 것: ${['god', 'ammo', 'tp', 'zone', 'stats', 'evoFree'].filter((k) => F[k]).map((k) => FLAGN[k]).join(', ') || '없음'}`;
  } });
  const FLAGN = { god: '무적', ammo: '무한 탄약', tp: '지도 순간이동', zone: '자기장 멈춤', stats: 'FPS 표시', evoFree: '무료 업그레이드' };
  register('close', { cat: '기본', alias: ['exit', 'q'], desc: '콘솔 닫기 (Esc)', usage: '/close', run() { close(); } });
  register('menu', { cat: '기본', desc: '개발자 도구 창 열기 (버튼 메뉴)', usage: '/menu', run() { close(); Dev.open(); } });

  // ---------- 재화 · 레벨 ----------
  const cur = (k, label, def, unit) => (a) => { const n = Math.round(num(a[0], def, -1e9, 1e9)); Eco.devAdd(k, n); HUD.renderLobby(); return `${label} ${n >= 0 ? '+' : ''}${n.toLocaleString()}${unit || ''}`; };
  register('gold', { cat: '재화·레벨', desc: '골드 탄피 더하기 (기본 10,000 · 음수 = 빼기)', usage: '/gold [개수]', ex: ['/gold', '/gold 500000'], run: (a) => cur('gold', GOLD_NAME, 10000)(a) + ` · 지금 ${Eco.gold.toLocaleString()}` });
  register('coin', { cat: '재화·레벨', desc: '차량 교환 코인 더하기 (기본 100)', usage: '/coin [개수]', run: (a) => cur('coin', '차량 교환 코인', 100)(a) + ` · 지금 ${Eco.coin}` });
  register('gcoin', { cat: '재화·레벨', desc: '총기 교환 코인 더하기 (기본 100)', usage: '/gcoin [개수]', run: (a) => cur('gcoin', '총기 교환 코인', 100)(a) + ` · 지금 ${Eco.gcoin}` });
  register('bp', { cat: '재화·레벨', desc: '배틀패스 경험치 (기본 500 = 5단계)', usage: '/bp [경험치]', run: cur('bp', '배틀패스 경험치', 500) });
  register('level', { cat: '재화·레벨', alias: ['lv'], desc: '레벨 올리기 (기본 +1)', usage: '/level [올릴 수]', ex: ['/level 5'], run: (a) => lvUp(Math.round(num(a[0], 1, 1, 500))) });
  register('attend', { cat: '재화·레벨', desc: '오늘 출석 보상 다시 받기', usage: '/attend', run() { Eco.devAttend(); HUD.renderLobby(); return '오늘 출석 보상을 다시 받을 수 있습니다'; } });
  register('quests', { cat: '재화·레벨', alias: ['missions'], desc: '일일·주간 미션 모두 완료', usage: '/quests', run() { Eco.devQuests(); HUD.renderLobby(); return '일일·주간 미션을 모두 완료 상태로 (보상은 미션 탭에서 받기)'; } });
  register('skins', { cat: '재화·레벨', desc: '모든 스킨 다시 지급 (옷·차량·총기)', usage: '/skins', run() { const n = Eco.devGrantAll(); return n ? `스킨 ${n}개 지급` : '이미 모든 스킨을 가지고 있습니다'; } });
  register('evo', { cat: '재화·레벨', desc: 'EPSILON EVOLUTION — free · fill · zero · list', usage: '/evo free [on|off] · /evo fill [개수] · /evo zero <스킨> · /evo list', ex: ['/evo free on', '/evo fill 50', '/evo zero all'],
    comp: (i, a) => (i === 0 ? ['free', 'fill', 'zero', 'list'] : i === 1 && a[0] === 'zero' && typeof Evo !== 'undefined' ? ['all', ...Evo.defs().map((d) => d.id)] : i === 1 && a[0] === 'free' ? OOC() : []),
    async run(a) {
      if (typeof Evo === 'undefined') return { err: '이 빌드에는 EPSILON EVOLUTION 이 없습니다' };
      const s = a[0] || 'list';
      if (s === 'free') return flag('evoFree', '무료 업그레이드', a[1]);
      if (s === 'fill') { const n = Math.round(num(a[1], 50, 1, 1e6)); Evo.devFill(n); return `재료 ${n}개씩 · 재화 ${n * 10}씩`; }
      if (s === 'list') { for (const d of Evo.defs()) print(`  ${d.id.padEnd(20)} ${d.name} · Lv ${Evo.lv(d.id)}`, 'li'); return `에보 코어 ${Evo.bal('evc').toLocaleString()} · 공방 토큰 ${Evo.bal('wst')}`; }
      if (s === 'zero') {
        const L = Evo.defs(), want = need(a[1], '스킨 이름(또는 all)'), list = want === 'all' ? L : L.filter((d) => d.id === want || d.name === want || d.name.toLowerCase().includes(want.toLowerCase()));
        if (!list.length) return { err: `없는 스킨: ${want} — /evo list` };
        for (const d of list) {
          if (typeof Upg !== 'undefined' && Upg.isBase(d.id)) { const r = await Upg.devReset(d.id, 0); print(r.ok ? `${d.name} Level 0` + (r.srv ? ' (서버도)' : ' (기기만 — 로그인하지 않음)') : `${d.name} 레벨 0 실패: ${r.why}`, r.ok ? 'ok' : 'bad'); }
          else { Evo.devSet(d.id, 0); print(`${d.name} Level 0`, 'ok'); }
        }
        return;
      }
      return { err: '알 수 없는 하위 명령 — /help evo' };
    } });

  // ---------- 경기 ----------
  register('god', { cat: '경기', desc: '무적 켜기·끄기 (인자 없으면 바꾸기)', usage: '/god [on|off]', comp: OOC, run: (a) => flag('god', '무적', a[0]) });
  register('ammo', { cat: '경기', desc: '무한 탄약', usage: '/ammo [on|off]', comp: OOC, run: (a) => flag('ammo', '무한 탄약', a[0]) });
  register('tpmap', { cat: '경기', desc: '지도를 눌러 순간이동 켜기·끄기', usage: '/tpmap [on|off]', comp: OOC, run: (a) => flag('tp', '지도 눌러 순간이동', a[0]) });
  register('zone', { cat: '경기', desc: '자기장 — stop(멈춤 켜기·끄기) · next(다음 단계) · info', usage: '/zone stop [on|off] · /zone next · /zone info', ex: ['/zone stop on', '/zone next'],
    comp: (i, a) => (i === 0 ? ['stop', 'next', 'info'] : i === 1 && a[0] === 'stop' ? OOC() : []),
    run(a) {
      const s = a[0] || 'info';
      if (s === 'stop') return Dev.coop() && inMatch() ? Dev._zoneStop(onOff(a[1], !!Zone.fz)) : flag('zone', '자기장 멈춤', a[1]);   // v37.5 같이 하기: 경기 전체 (방장 기기)
      if (s === 'next') { if (!inMatch()) return { err: '경기 중에만' }; if (Dev.netOff()) return { err: Dev.offWhy() }; return Dev._zoneNext(); }
      if (s === 'info') { if (!inMatch() || !Zone.cur) return '지금 자기장이 없습니다'; return `자기장 ${Zone.state} · 남은 ${Math.ceil(Zone.timer || 0)}초 · 중심 (${Math.round(Zone.cur.x)}, ${Math.round(Zone.cur.z)}) · 반지름 ${Math.round(Zone.cur.r)}m${(Dev.coop() ? Zone.fz : F.zone) ? ' · 멈춤 켬' : ''}`; }
      return { err: '알 수 없는 하위 명령 — /help zone' };
    } });
  const GUNS = () => ids((d) => d.type === 'weapon');
  const GIVES = () => ids((d) => ['weapon', 'ammo', 'heal', 'boost', 'throw', 'helmet', 'vest', 'bag', 'melee', 'att'].includes(d.type));
  register('give', { cat: '경기', alias: ['gun'], match: true, desc: '총(부착물·탄약 포함)·탄약·회복·투척·장비·근접 무기 지급', usage: '/give <아이템 id 또는 이름> [개수]', ex: ['/give m416', '/give awm', '/give frag 5', '/give helm3'],
    more: '아이템 id 목록: /list guns · /list items', comp: (i) => (i === 0 ? GIVES() : []),
    run(a) {
      const p = P(), id = idMatch(need(a[0], '아이템'), GIVES(), (x) => ITEMS[x].name); if (!id) return { err: `없는 아이템: ${a[0]} — /list items` };
      const d = ITEMS[id], inv = p.inv, n = Math.round(num(a[1], d.type === 'ammo' ? (d.stack || 30) * 3 : 1, 1, 9999));
      if (d.type === 'weapon') return Dev._giveGun(id);
      const bad = Dev._giveTo(p, id, n); if (bad) return { err: bad };
      HUD.refreshInventory();
      return `${d.name}${['ammo', 'heal', 'boost', 'throw'].includes(d.type) ? ' ×' + n : ''} 지급`;
    } });
  // v36.41 모두에게 지급: 경기의 살아 있는 사람·봇 모두(훈련장 과녁 더미 제외) — 대상: all(기본) · ai(봇만) · team(우리 팀) · enemy(적)
  const GA_WHO = { all: '모두', ai: '봇', team: '우리 팀', enemy: '적' }, GA_ALIAS = { 모두: 'all', 전체: 'all', 봇: 'ai', bot: 'ai', bots: 'ai', 팀: 'team', 적: 'enemy', enemies: 'enemy' };
  register('giveall', { cat: '경기', alias: ['ga', '모두지급'], match: true, desc: '경기의 모든 플레이어(봇 포함)에게 총·탄약·회복·투척·장비·근접 무기 지급', usage: '/giveall <아이템 id 또는 이름> [개수] [all|ai|team|enemy]', ex: ['/giveall m416', '/giveall awm 1 ai', '/giveall frag 5', '/giveall helm3 1 enemy'],
    more: '총은 부착물·탄약까지 넣고 바로 듭니다 · 부착물은 지금 든 총에 맞는 사람에게만 · 죽은 사람·비행기 안·훈련장 더미는 빼고 · 내가 죽어 관전 중이어도 쓸 수 있음 · 아이템 id 목록: /list guns · /list items',
    comp: (i) => (i === 0 ? GIVES() : i === 2 ? Object.keys(GA_WHO) : []),
    run(a) {
      const p = G.player, id = idMatch(need(a[0], '아이템'), GIVES(), (x) => ITEMS[x].name); if (!id) return { err: `없는 아이템: ${a[0]} — /list items` };
      const d = ITEMS[id], n = Math.round(num(a[1], d.type === 'ammo' ? (d.stack || 30) * 3 : 1, 1, 9999));
      const wk = String(a[2] || 'all').toLowerCase(), who = GA_WHO[wk] ? wk : GA_ALIAS[wk]; if (!who) return { err: `대상은 ${Object.keys(GA_WHO).join(' · ')} 중 하나` };
      const to = CHARS.filter((c) => c.alive && !c.dummy && c.inv && c.mode !== 'plane' && (who === 'all' || (who === 'ai' ? !c.isPlayer && !c.human : who === 'team' ? c === p || sameTeam(p, c) : c !== p && !sameTeam(p, c))));   // sameTeam(나, 나) 는 false
      if (!to.length) return { err: `지급할 ${GA_WHO[who]} 대상이 없습니다 (살아 있고 땅·낙하산에 있는 캐릭터만)` };
      let ok = 0, skip = 0;
      for (const c of to) {
        if (G.net && !Net.mine(c)) { Dev._charOp(c, 'give', { i: id, n }); ok++; continue; }   // v37.5 같이 하기: 다른 기기 캐릭터(파티원 · 파티원 기기의 봇)는 그 기기가 넣는다
        let bad = null; try { bad = Dev._giveTo(c, id, n); } catch (e) { console.warn(e); bad = e.message; } if (bad) skip++; else ok++;
      }
      HUD.refreshInventory();
      if (!ok) return { err: `아무에게도 주지 못했습니다 — ${d.type === 'att' ? '지금 든 총에 맞지 않음' : '대상 없음'}` };
      Dev._say('ga', id);
      return `${GA_WHO[who]} ${ok}명에게 ${d.name}${['ammo', 'heal', 'boost', 'throw'].includes(d.type) ? ' ×' + n : ''} 지급${skip ? ` (${skip}명은 건너뜀 — 든 총에 맞지 않음)` : ''}`;
    } });
  register('veh', { cat: '경기', alias: ['car'], match: true, desc: '차량 소환 (앞 5m)', usage: '/veh <종류>', ex: ['/veh uaz'], more: '종류: ' + Object.keys(VEH_TYPES).join(' · '),
    comp: (i) => (i === 0 ? Object.keys(VEH_TYPES) : []),
    run(a) { const k = idMatch(a[0] || F.veh || 'uaz', Object.keys(VEH_TYPES), (x) => VEH_TYPES[x].name); if (!k) return { err: `없는 차량: ${a[0]} — ${Object.keys(VEH_TYPES).join(' · ')}` }; return Dev._spawnVeh(k); } });
  register('kit', { cat: '경기', match: true, desc: '장비 풀세트 (3레벨 장비 · 회복 · 투척 · 마체테 · 체력 가득)', usage: '/kit', run: () => Dev._kit() });
  register('killall', { cat: '경기', match: true, desc: '적 모두 탈락', usage: '/killall', run: () => Dev._killAll() });
  register('tp', { cat: '경기', match: true, desc: '좌표로 순간이동 (땅 높이 자동) · 인자 없으면 지금 좌표', usage: '/tp <x> <z>  ·  /tp +<앞으로 m>', ex: ['/tp 120 -340', '/tp +50'],
    run(a) {
      const p = P();
      if (!a.length) return `지금 X ${p.pos.x.toFixed(1)} Y ${p.pos.y.toFixed(1)} Z ${p.pos.z.toFixed(1)} · 땅 범위 ±${Math.round(HALF)}`;
      if (p.mode !== 'ground') return { err: '땅에 있을 때만 순간이동할 수 있습니다' };
      let x, z;
      if (a.length === 1 && /^\+/.test(a[0])) { const d = num(a[0].slice(1), 0); x = p.pos.x + Math.sin(p.yaw) * d; z = p.pos.z + Math.cos(p.yaw) * d; }
      else { x = num(need(a[0], 'x'), 0); z = num(need(a[1], 'z'), 0); }
      if (p.veh) Veh.exit(p, true, true);
      const lim = HALF - 2; x = clamp(x, -lim, lim); z = clamp(z, -lim, lim);
      p.pos.set(x, groundAt(x, z, 999) + 0.05, z); p.vel.set(0, 0, 0); p.onGround = true;
      return `순간이동 (${Math.round(x)}, ${Math.round(z)})`;
    } });
  register('hp', { cat: '경기', alias: ['heal'], match: true, desc: '체력 정하기 (기본 100) · 부스트도 가득', usage: '/hp [0~100]', run(a) { const p = P(); p.hp = num(a[0], 100, 1, 100); p.boost = 100; return `체력 ${Math.round(p.hp)} · 부스트 100`; } });
  register('speed', { cat: '경기', alias: ['timescale'], match: true, desc: '경기 시간 배속 (0.1 ~ 5 · 1 = 보통)', usage: '/speed [배속]', ex: ['/speed 0.3', '/speed 1'], run(a) {
      if (!a.length) return `지금 ${G.timeScale}배속`;
      const v = num(a[0], 1, 0.1, 5);
      if (Dev.coop()) { Dev._allOp('ts', { v }); Dev._say('ts', v); } else G.timeScale = v;   // v37.5 같이 하기: 모든 기기가 같은 배속 (시간이 어긋나지 않게)
      return `경기 시간 ${G.timeScale}배속${Dev.coop() ? ' (모두에게)' : ''}${G.timeScale !== 1 ? ' — 되돌리려면 /speed 1' : ''}`;
    } });
  register('pos', { cat: '경기', desc: '내 좌표·방향', usage: '/pos', run() { const p = G.player; if (!p || !inMatch()) return { err: '경기 중에만' }; return `X ${p.pos.x.toFixed(2)} Y ${p.pos.y.toFixed(2)} Z ${p.pos.z.toFixed(2)} · 방향 ${Math.round(((p.yaw * 180 / Math.PI) % 360 + 360) % 360)}° · 땅 ${groundAt(p.pos.x, p.pos.z, 999).toFixed(2)}`; } });
  register('list', { cat: '경기', alias: ['ls'], desc: 'id 목록 — guns · items · veh · tiers · chars', usage: '/list <guns|items|veh|tiers|chars>', ex: ['/list guns'],
    comp: (i) => (i === 0 ? ['guns', 'items', 'veh', 'tiers', 'chars'] : []),
    run(a) {
      const k = a[0] || '';
      if (k === 'guns') { const by = {}; for (const id of GUNS()) (by[ITEMS[id].cls] = by[ITEMS[id].cls] || []).push(`${id}(${ITEMS[id].name})`); for (const c in by) print(`  ${c.padEnd(7)} ${by[c].join('  ')}`, 'li'); return; }
      if (k === 'items') { const by = {}; for (const id of GIVES()) if (ITEMS[id].type !== 'weapon') (by[ITEMS[id].type] = by[ITEMS[id].type] || []).push(`${id}(${ITEMS[id].name})`); for (const c in by) print(`  ${c.padEnd(7)} ${by[c].join('  ')}`, 'li'); return '총은 /list guns'; }
      if (k === 'veh') { print('  ' + Object.keys(VEH_TYPES).map((x) => `${x}(${VEH_TYPES[x].name})`).join('  '), 'li'); return; }
      if (k === 'tiers') { print('  ' + RANK_TIERS.map((t, i) => `${i} ${t.name}`).join(' · '), 'li'); return; }
      if (k === 'chars') { if (!inMatch()) return { err: '경기 중에만' }; const L = CHARS.filter((c) => c.alive); for (const c of L.slice(0, 40)) print(`  ${String(c.name || c.id || '?').padEnd(12)} 팀 ${c.team} · 체력 ${Math.round(c.hp)} · (${Math.round(c.pos.x)}, ${Math.round(c.pos.z)})${c === G.player ? ' ← 나' : ''}`, 'li'); return `생존 ${L.length}명`; }
      return { err: '무엇의 목록? guns · items · veh · tiers · chars' };
    } });
  register('stats', { cat: '표시', alias: ['fps'], desc: 'FPS·좌표 표시 켜기·끄기', usage: '/stats [on|off]', comp: OOC, run: (a) => flag('stats', 'FPS·좌표 표시', a[0]) });
  register('rankfx', { cat: '표시', desc: '티어 승급 컷신 보기 (기록은 그대로)', usage: '/rankfx <티어 번호 또는 이름>', ex: ['/rankfx 5', '/rankfx 제니스'], more: '/list tiers 로 번호 확인',
    comp: (i) => (i === 0 ? RANK_TIERS.slice(1).map((t) => t.name) : []),
    run(a) { const t = tierIdx(need(a[0], '티어')); if (t < 0) return { err: `없는 티어: ${a[0]} — /list tiers` }; close(); Dev.close(); setTimeout(() => RankFx.demo(t), 120); return `→ ${RANK_TIERS[t].name} 컷신`; } });
  register('notice', { cat: '표시', desc: '랭크 개편 안내 미리보기', usage: '/notice', run() { close(); Dev.close(); RankFx.cutNotice({ from: 6600, got: [{ k: 'gskin', id: 'e_m416_divine', rar: 7 }, { k: 'vskin', id: 'uaz_sleigh', rar: 8 }, { k: 'skin', id: 'top_x_frost', rar: 8 }], preview: 1 }); return '개편 안내'; } });

  // ---------- 관전 ----------
  const playing = () => [...Social.online.values()].filter((o) => o && o.uid && o.uid !== Cloud.uid && o.pl);
  register('watch', { cat: '관전', desc: '경기 중인 계정 목록 · /watch 아이디 = 그 화면 관전 (로비에서)', usage: '/watch [아이디]', ex: ['/watch', '/watch 홍길동'],
    comp: (i) => (i === 0 ? playing().map((o) => o.name) : []),
    run(a) {
      if (!Social.connected) return { err: '실시간 서버에 연결 중입니다 — 잠시 뒤에' };
      const L = playing();
      if (!a[0]) { if (!L.length) return '지금 경기 중인 계정이 없습니다'; for (const o of L) print(`  👁 ${o.name} · Lv ${o.lv || 1}${o.pn > 1 ? ` · 파티 ${o.pn}명` : ''}`, 'li'); return `${L.length}명 경기 중 — /watch 아이디`; }
      const o = L.find((x) => x.name === a[0]) || L.find((x) => String(x.name || '').includes(a[0])); if (!o) return { err: `경기 중인 '${a[0]}' 이(가) 없습니다` };
      if (G.state !== 'lobby') return { err: '로비에서만 관전할 수 있습니다' };
      close(); Dev.close(); Watch.open(o.uid, o.name); return `${o.name} 관전`;
    } });

  // ---------- 계정 관리 (서버 함수 supabase/admin.sql · 서버가 권한을 다시 확인) ----------
  const A = () => Dev._acc;
  const sbx = () => { const sb = Cloud.client(); if (!sb || !Cloud.user) throw new Error('로그인이 필요합니다'); return sb; };
  const missing = (e) => e && (e.code === 'PGRST202' || /could not find|does not exist/i.test(String(e.message || '')));
  async function accList(q) {
    const sb = sbx(); let r = await sb.rpc('admin_accounts', { p_q: q || '' });
    if (r.error && missing(r.error)) r = await sb.rpc('admin_list', { p_q: q || '' });
    if (r.error) throw new Error(A().rpcErr(r.error));
    const L = r.data || [], subs = L.filter((x) => x.role === 'sub').map((x) => x.id);   // v38.1 부개발자 직함 (16명씩 · 없는 옛 서버면 '부개발자')
    for (let i = 0; i < subs.length; i += 16) { const t = await sb.rpc('staff_titles', { p_ids: subs.slice(i, i + 16) }); if (t.error || !t.data || typeof t.data !== 'object') break; for (const x of L) if (typeof t.data[x.id] === 'string') x.title = t.data[x.id]; }
    return L;
  }
  async function accFind(name) {
    const L = await accList(need(name, '아이디')), u = L.find((x) => x.username === name) || (L.length === 1 ? L[0] : null);
    if (!u) throw new Error(L.length ? `'${name}' 와 똑같은 아이디가 없습니다 — 비슷한 것: ${L.slice(0, 6).map((x) => x.username).join(', ')}` : `'${name}' 계정을 찾지 못했습니다`);
    return u;
  }
  async function rpc(fn, args, res0, sb0) {
    const { data, error } = await (sb0 || sbx()).rpc(fn, args);
    if (error) throw new Error(A().rpcErr(error));
    if (data !== 'ok') throw new Error((res0 && res0[data]) || A().RES[data] || `실패: ${data}`);
    return data;
  }
  const roleOf = (u) => u.role || (u.admin ? 'dev' : null);
  const banLeft = (t) => (t && new Date(t).getTime() > Date.now() ? Math.ceil((new Date(t).getTime() - Date.now()) / 60000) : 0);
  const accLine = (u) => `${u.username}${roleOf(u) === 'dev' ? ' ★개발자' : roleOf(u) === 'sub' ? ' ☆' + (u.title || '부개발자') : ''}${u.id === Cloud.uid ? ' (나)' : ''} · Lv ${levelFromXp(u.xp || 0).lv} · ${u.matches || 0}판 ${u.wins || 0}승 ${u.kills || 0}킬 · 골드 ${(u.gold || 0).toLocaleString()} · RP ${u.rp || 0}${banLeft(u.banned_until) ? ` · ⛔ 정지 ${banLeft(u.banned_until)}분` : ''}${Social.online && Social.online.get(u.id) ? ' · ● 접속' : ''}`;
  const subBlock = (u) => { if (Dev.sub() && u.id !== Cloud.uid && roleOf(u)) throw new Error(A().SUB_RES.admin); };
  const ACC_SUB = ['list', 'info', 'gold', 'reset', 'delete', 'rename', 'ban', 'unban', 'beta', 'role', 'title'];
  register('acc', { cat: '계정', alias: ['account'], desc: '계정 관리 — list · info · gold · reset · delete · rename · ban · unban · beta · role · title',
    usage: '/acc list [검색] · /acc info <아이디> · /acc gold <아이디> <±개수> · /acc reset <아이디> · /acc delete <아이디> · /acc rename <아이디> <새 아이디> · /acc ban <아이디> <기간 3d|12h|30m> [사유] · /acc unban <아이디> · /acc beta <아이디> [on|off] · /acc role <아이디> <sub|none> · /acc title <아이디> <직함|기본>',
    ex: ['/acc list', '/acc info 홍길동', '/acc gold 홍길동 5000', '/acc ban 홍길동 3d 욕설', '/acc title 홍길동 계정 관리 담당자'],
    more: '되돌리기 어려운 것(초기화·삭제·밴·아이디 변경·역할·골드 회수)은 y 로 한 번 더 확인 · 골드 탄피 지급·회수는 내 비밀번호를 한 번 더 (서버가 확인)',
    comp: (i, a) => (i === 0 ? ACC_SUB : i === 2 && a[0] === 'role' ? ['sub', 'none'] : i === 2 && a[0] === 'beta' ? OOC() : []),
    async run(a) {
      const s = (a[0] || 'list').toLowerCase(), nm = a[1];
      if (!ACC_SUB.includes(s)) return { err: `알 수 없는 하위 명령: ${s} — ${ACC_SUB.join(' · ')}` };
      if (s === 'list') { print('불러오는 중…', 'dim'); const L = await accList(nm); for (const u of L.slice(0, 60)) print('  ' + accLine(u), 'li'); return `계정 ${L.length}개${L.length > 60 ? ' (앞 60개만 — 검색어를 붙이세요)' : ''}${nm ? ` · '${nm}' 검색` : ''}`; }
      const u = await accFind(nm);
      if (s === 'info') {
        print(accLine(u), 'hd');
        const { data, error } = await sbx().rpc('admin_get', { p_id: u.id });
        if (error) { if (missing(error)) return '자세한 기록은 supabase/admin.sql 을 다시 실행하면 보입니다'; throw new Error(A().rpcErr(error)); }
        const x = data || {}, St = x.stats || {}, R = x.rank || {}, E = St.eco || {};
        print(`  티어 ${Rank.tierOf(R.rp || 0).label} (${R.rp || 0} RP · 최고 ${R.peak || 0}) · 랭크 ${R.games || 0}판 ${R.wins || 0}승`, 'li');
        print(`  ${GOLD_NAME} ${(E.gold != null ? E.gold : u.gold || 0).toLocaleString()} · ${COIN_NAME} ${E.coin || 0} · ${GCOIN_NAME} ${E.gcoin || 0} · 옷 ${(St.skins || []).length} · 총 ${(St.gskins || []).length} · 차량 ${(St.vskins || []).length}`, 'li');
        if (St.beta && St.beta.on) print('  베타 테스터', 'li');
        if (banLeft(x.banned_until || u.banned_until)) print(`  ⛔ 정지 — ${new Date(x.banned_until || u.banned_until).toLocaleString('ko-KR')}까지${x.ban_reason ? ' · 사유: ' + x.ban_reason : ''}`, 'li');
        return `가입 ${u.created_at || x.created_at ? new Date(u.created_at || x.created_at).toLocaleDateString('ko-KR') : '-'} · 마지막 저장 ${u.updated_at ? new Date(u.updated_at).toLocaleString('ko-KR') : '-'} · 고유번호 ${String(u.id).slice(0, 8)}`;
      }
      if (s === 'gold') {
        if (Dev.sub()) return { err: A().RES.devonly };
        const n = Math.round(num(need(a[2], '개수 (+지급 · -회수)'), 0, -A().GOLD_MAX, A().GOLD_MAX)); if (!n) return { err: A().RES.amount };
        if (n < 0 && !await yes(`${u.username}님의 ${GOLD_NAME} ${(-n).toLocaleString()}개를 회수할까요?`)) return '취소했습니다';
        const pw = await ask(`${Cloud.name} 계정의 비밀번호를 입력하세요 — 다른 계정의 ${GOLD_NAME}를 바꿀 때 서버가 확인합니다`, { pw: true });
        if (!pw) return `취소했습니다 — ${GOLD_NAME}를 바꾸지 않았습니다`;
        print('확인 중…', 'dim');
        await Cloud.reauth(pw, (tsb) => rpc('admin_gold', { p_id: u.id, p_amount: n }, n < 0 ? { amount: '회수하려면 서버 설정이 필요합니다: supabase/admin.sql 의 admin_gold 를 다시 실행해 주세요' } : null, tsb));
        return `${u.username}님 ${GOLD_NAME} ${n > 0 ? '+' : '−'}${Math.abs(n).toLocaleString()} — 접속 중이면 다음 저장 때 합쳐짐`;
      }
      if (s === 'reset') { subBlock(u); if (!await yes(`${u.username}님의 기록(전적·레벨·재화·스킨·랭크)을 초기화할까요?`)) return '취소했습니다'; await rpc('admin_reset', { p_id: u.id }, A().SUB_RES); return `${u.username}님의 기록을 초기화했습니다`; }
      if (s === 'delete') {
        if (u.admin || roleOf(u)) return { err: A().RES.admin }; if (u.id === Cloud.uid) return { err: A().RES.self };
        if (!await yes(`${u.username} 계정을 삭제할까요? 되돌릴 수 없습니다`)) return '취소했습니다'; await rpc('admin_delete', { p_id: u.id }); return `${u.username} 계정을 삭제했습니다`;
      }
      if (s === 'rename') {
        subBlock(u); const nn = String(need(a[2], '새 아이디')).normalize('NFC').trim(), bad = Cloud.checkId(nn); if (bad) return { err: bad }; if (nn === u.username) return { err: A().RES.same };
        if (!await yes(`${u.username} → ${nn} 으로 아이디를 바꿀까요?`)) return '취소했습니다';
        await rpc('admin_rename', { p_id: u.id, p_name: nn }, A().SUB_RES);
        if (u.id === Cloud.uid) Cloud.refreshName(); else Social.send(u.id, 'rn', {});
        return `${u.username} → ${nn} — 다음 로그인부터 '${nn}' + 원래 비밀번호`;
      }
      if (s === 'ban') {
        if (u.id === Cloud.uid) return { err: A().BAN_RES.self }; if (roleOf(u) === 'dev' || (Dev.sub() && roleOf(u))) return { err: A().BAN_RES.admin };
        const d = parseDur(need(a[2], '기간 (예: 3d · 12h · 30m)')); if (!d) return { err: '기간은 1~999 + m(분) · h(시간) · d(일) — 예: 3d' };
        const why = a.slice(3).join(' ').trim().slice(0, 60);
        if (!await yes(`${u.username} 계정을 ${d.label} 밴할까요?${why ? ' (사유: ' + why + ')' : ''}`)) return '취소했습니다';
        await rpc('admin_ban', { p_id: u.id, p_minutes: d.min, p_reason: why }, A().BAN_RES); Social.send(u.id, 'ban', {});
        return `${u.username} 계정을 ${d.label} 밴했습니다 — 접속 중이면 바로 로그아웃`;
      }
      if (s === 'unban') { await rpc('admin_unban', { p_id: u.id }, A().BAN_RES); return `${u.username} 계정의 밴을 풀었습니다`; }
      if (s === 'beta') {
        subBlock(u); const on = a[2] === undefined ? true : onOff(a[2], false);
        await rpc('admin_beta', { p_id: u.id, p_on: on }, A().SUB_RES); if (u.id === Cloud.uid) Cloud.pushNow();
        return `${u.username}님 베타 테스터 ${on ? '부여' : '회수'}`;
      }
      if (s === 'role') {
        if (Dev.sub()) return { err: A().ROLE_RES.devonly };
        const r = String(need(a[2], 'sub 또는 none')).toLowerCase(), toSub = /^(sub|부개발자|on)$/.test(r); if (!toSub && !/^(none|off|일반|x)$/.test(r)) return { err: 'sub(부개발자로) 또는 none(일반으로)' };
        if (!await yes(`${u.username}님을 ${toSub ? '부개발자로 지정' : '일반 계정으로 (부개발자 회수)'}할까요?`)) return '취소했습니다';
        await rpc('admin_set_role', { p_id: u.id, p_sub: toSub }, A().ROLE_RES); Cloud.staffForget(u.id); Social.send(u.id, 'role', {});
        return `${u.username}님 → ${toSub ? '부개발자' : '일반 계정'}`;
      }
      if (s === 'title') {   // v38.1 부개발자 직함 (개발자만) — '기본' 또는 '부개발자'면 기본으로
        if (Dev.sub()) return { err: A().TITLE_RES.devonly };
        if (roleOf(u) !== 'sub') return { err: A().TITLE_RES.notsub.replace(/ \(.*\)$/, '') };
        const raw = A().titleNorm(need(a.slice(2).join(' ') || undefined, '직함 (기본으로 되돌리려면 기본)')), t = /^(기본|none|off|x)$/i.test(raw) || raw === '부개발자' ? '' : raw, bad = A().titleBad(t);
        if (bad) return { err: bad };
        await rpc('admin_set_title', { p_id: u.id, p_title: t }, A().TITLE_RES); Cloud.staffForget(u.id); Social.send(u.id, 'role', {});
        return `${u.username}님 직함 → 「${t || '부개발자'}」`;
      }
    } });

  // ---------- 프로그래밍 ----------
  register('js', { cat: '프로그래밍', alias: ['eval'], rest: 0, desc: '자바스크립트 실행 (> 코드 와 같음) — 게임 코드 안에서', usage: '/js 코드   또는   > 코드',
    ex: ['> G.player.hp', '> CHARS.filter(c => c.alive).length', '> for (const c of CHARS) if (c.bot) c.hp = 1'],
    more: '쓸 수 있는 것: 게임의 모든 모듈·값(G · CHARS · ITEMS · VEH_TYPES · Dev · Eco · HUD · Zone · Veh …) · print(값) · await run("/god on") · await sleep(초) · await ask("질문") · ld.cmd("이름", { desc, run(args) { … } }) 로 새 명령 · ld.store.get/set (이 기기에 저장) · ld.toast(글) · ld.cheat() (경기 치트 확인 → 내 캐릭터)\n' +
      '마지막 식의 값이 출력됩니다 · 여러 문장이면 return 으로 · await 를 바로 쓸 수 있음 · 바로 쓸 수 있는 예제 20개: /ex',
    async run(a, r) { const v = await runJs(r); if (v !== undefined) print(v, 'val'); } });
  register('get', { cat: '프로그래밍', rest: 0, desc: '값 보기 (식)', usage: '/get 식', ex: ['/get G.player.pos', '/get SETTINGS'], async run(a, r) { print(await runJs(need(r, '식')), 'val'); } });
  register('set', { cat: '프로그래밍', rest: 1, desc: '값 바꾸기 — 값은 자바스크립트 식 (안 되면 글자)', usage: '/set 경로 값', ex: ['/set G.player.hp 100', '/set SETTINGS.fov 90'],
    async run(a, r) {
      const path = need(a[0], '경로'); if (!/^[\w$]+(\.[\w$]+|\[\d+\])*$/.test(path)) return { err: `경로 형식이 아닙니다: ${path}` };
      let v; try { v = await runJs(need(r, '값')); } catch (e) { v = r; }
      compile('(function (v) { ' + path + ' = v; })')(v);
      return `${path} = ${fmt(v, 1)}`;
    } });
  register('def', { cat: '프로그래밍', alias: ['alias', 'macro'], rest: 1, desc: '새 명령 만들기 — 매크로(명령들) 또는 > 자바스크립트', usage: '/def 이름 명령; 명령…   ·   /def 이름 > 자바스크립트',
    ex: ['/def ready /god on; /ammo on; /kit; /give m416', '/def g /give $1 $2', '/def bots > CHARS.filter(c => c.alive && c !== G.player).length'],
    more: '매크로 안에서 $1 $2 … = 인자 · $* = 인자 전부 · /wait 초 로 쉬기 · 자바스크립트 명령은 args 배열로 인자를 받음 · 여러 줄은 /edit 이름 · 지우기 /undef 이름',
    run(a, r) {
      const nm = String(need(a[0], '이름')).replace(/^\//, '').toLowerCase(); if (!/^[\w가-힣.-]{1,24}$/.test(nm)) return { err: '이름은 1~24자 (한글·영문·숫자·_ . -)' };
      if (CMDS[nm] || ALIAS[nm]) return { err: `/${nm} 은 내장 명령입니다 — 다른 이름으로` };
      if (!r) { if (S.cmds[nm]) { print(S.cmds[nm].body, 'dim'); return; } return { err: '본문을 적어 주세요 — /help def' }; }
      const js = r[0] === '>'; const body = js ? r.slice(1).trim() : r;
      let b2 = body; if (js) { try { b2 = jsBody(body); } catch (e) { return { err: e.message }; } }
      S.cmds[nm] = { k: js ? 'js' : 'mac', body: b2, t: Date.now() };
      JSC.delete(nm); save(); return `/${nm} 저장 (${js ? '자바스크립트' : '매크로'}) — 이 기기에 남습니다`;
    } });
  register('undef', { cat: '프로그래밍', desc: '내가 만든 명령 지우기', usage: '/undef 이름', comp: (i) => (i === 0 ? Object.keys(S.cmds) : []),
    run(a) { const nm = String(need(a[0], '이름')).replace(/^\//, '').toLowerCase(); if (!S.cmds[nm]) return { err: `내가 만든 /${nm} 이 없습니다` }; delete S.cmds[nm]; JSC.delete(nm); save(); return `/${nm} 지움`; } });
  register('defs', { cat: '프로그래밍', desc: '내가 만든 명령 목록', usage: '/defs', run() {
    const ks = Object.keys(S.cmds); if (!ks.length) return '아직 없습니다 — /def 또는 /edit 로 만드세요';
    for (const k of ks) print(`  /${k.padEnd(10)} ${S.cmds[k].k === 'js' ? '[JS]' : '[매크로]'} ${S.cmds[k].body.split('\n')[0].slice(0, 80)}`, 'li');
  } });
  register('edit', { cat: '프로그래밍', desc: '여러 줄 스크립트 편집기 (자바스크립트 명령 만들기·고치기)', usage: '/edit 이름', ex: ['/edit heal_all'], comp: (i) => (i === 0 ? Object.keys(S.cmds) : []),
    more: '편집기 안: 저장(Ctrl+S) · 저장하고 실행 · 닫기(Esc) — 본문은 async 함수 몸통 (args = 인자 배열 · return 값이 출력됨)',
    run(a) { const nm = String(need(a[0], '이름')).replace(/^\//, '').toLowerCase(); if (CMDS[nm] || ALIAS[nm]) return { err: `/${nm} 은 내장 명령입니다` }; if (!/^[\w가-힣.-]{1,24}$/.test(nm)) return { err: '이름은 1~24자 (한글·영문·숫자·_ . -)' }; editor(nm); } });
  register('wait', { cat: '프로그래밍', alias: ['sleep'], desc: '잠시 쉬기 (매크로 안에서)', usage: '/wait 초', ex: ['/def boom /kit; /wait 2; /killall'], run: async (a) => { await sleep(num(a[0], 1, 0, 600)); } });
  register('repeat', { cat: '프로그래밍', rest: 1, desc: '명령을 n번', usage: '/repeat 횟수 명령…', ex: ['/repeat 3 /veh uaz; /wait 0.2'], async run(a, r) { const n = Math.round(num(need(a[0], '횟수'), 1, 1, 200)); need(r, '명령'); for (let i = 0; i < n; i++) await exec(r, { src: 'script' }); return `${n}번 실행`; } });
  const TM = new Map(); let tmN = 0;
  register('every', { cat: '프로그래밍', rest: 1, desc: '명령을 몇 초마다 (끄기 /stop)', usage: '/every 초 명령…', ex: ['/every 1 /hp 100', '/every 5 > print(CHARS.filter(c=>c.alive).length)'],
    run(a, r) {
      const s = num(need(a[0], '초'), 1, 0.1, 3600); need(r, '명령'); const id = ++tmN;
      const T = { id, s, line: r, busy: false };
      T.h = setInterval(async () => { if (!ok()) return; if (T.busy) return; T.busy = true; try { await exec(r, { src: 'timer' }); } finally { T.busy = false; } }, s * 1000);
      TM.set(id, T); return `반복 #${id}: ${s}초마다 ${r} — 끄기 /stop ${id}`;
    } });
  register('timers', { cat: '프로그래밍', desc: '돌고 있는 반복 목록', usage: '/timers', run() { if (!TM.size) return '돌고 있는 반복이 없습니다'; for (const T of TM.values()) print(`  #${T.id}  ${T.s}초마다  ${T.line}`, 'li'); } });
  register('stop', { cat: '프로그래밍', desc: '반복 끄기', usage: '/stop [번호 | all]', comp: (i) => (i === 0 ? ['all', ...[...TM.keys()].map(String)] : []),
    run(a) { const k = a[0] || 'all'; if (k === 'all') { const n = TM.size; for (const T of TM.values()) clearInterval(T.h); TM.clear(); return `반복 ${n}개 끔`; } const T = TM.get(+k); if (!T) return { err: `반복 #${k} 이 없습니다 — /timers` }; clearInterval(T.h); TM.delete(+k); return `반복 #${k} 끔`; } });
  // 단축키: 'F6' · 'Ctrl+K' · 'Alt+1' (콘솔이 닫혀 있고, 글을 쓰는 중이 아닐 때 · 게임 키와 겹치면 둘 다 동작)
  const keyName = (e) => { let k = e.code || e.key || ''; k = k.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'Num'); return [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', k].filter(Boolean).join('+'); };
  const normKey = (s) => String(s).split('+').map((x) => x.trim()).filter(Boolean).map((x) => (/^ctrl$|^control$/i.test(x) ? 'Ctrl' : /^alt$/i.test(x) ? 'Alt' : /^shift$/i.test(x) ? 'Shift' : x.length === 1 ? x.toUpperCase() : x[0].toUpperCase() + x.slice(1))).sort((a, b) => ['Ctrl', 'Alt', 'Shift'].indexOf(b) - ['Ctrl', 'Alt', 'Shift'].indexOf(a)).join('+');
  register('bind', { cat: '프로그래밍', rest: 1, desc: '키에 명령 붙이기 (PC)', usage: '/bind 키 명령…', ex: ['/bind F6 /killall', '/bind Ctrl+H /hp 100; /kit'], more: '키 이름: F1~F12 · A~Z · 0~9 · Ctrl+ · Alt+ · Shift+ 조합 · 지우기 /unbind 키 · 목록 /binds',
    run(a, r) { const k = normKey(need(a[0], '키')); if (k === 'Backquote' || k === '`') return { err: '` 는 콘솔 열기 키입니다' }; if (!r) return S.binds[k] ? `${k} → ${S.binds[k]}` : `${k} 에 붙은 명령이 없습니다`; S.binds[k] = r; save(); return `${k} → ${r}`; } });
  register('unbind', { cat: '프로그래밍', desc: '단축키 지우기', usage: '/unbind 키 | all', comp: (i) => (i === 0 ? ['all', ...Object.keys(S.binds)] : []), run(a) { const k = need(a[0], '키'); if (k === 'all') { S.binds = {}; save(); return '단축키를 모두 지웠습니다'; } const n = normKey(k); if (!S.binds[n]) return { err: `${n} 에 붙은 명령이 없습니다` }; delete S.binds[n]; save(); return `${n} 지움`; } });
  register('binds', { cat: '프로그래밍', desc: '단축키 목록', usage: '/binds', run() { const ks = Object.keys(S.binds); if (!ks.length) return '단축키가 없습니다 — /bind F6 /killall'; for (const k of ks) print(`  ${k.padEnd(10)} ${S.binds[k]}`, 'li'); } });
  // 사건: start(경기 시작) · end(경기 끝) · lobby(로비로) · login(개발자 계정으로 로그인 — 콘솔 확장 스크립트를 여기에)
  const EVS = { start: '경기 시작', end: '경기 끝', lobby: '로비로 돌아옴', login: '개발자 계정 로그인(이 기기에서 게임을 켤 때도)' };
  register('on', { cat: '프로그래밍', rest: 1, desc: '사건이 일어날 때 명령 — start · end · lobby · login', usage: '/on 사건 명령…  ·  /on 사건 clear  ·  /on (목록)',
    ex: ['/on start /god on; /ammo on', '/on login > ld.cmd("hi", () => "안녕")', '/on start clear'], comp: (i) => (i === 0 ? Object.keys(EVS) : i === 1 ? ['clear'] : []),
    run(a, r) {
      if (!a[0]) { let n = 0; for (const e in EVS) for (const [i, l] of (S.on[e] || []).entries()) { print(`  ${e.padEnd(6)} #${i + 1}  ${l}`, 'li'); n++; } return n ? undefined : '등록된 사건 명령이 없습니다 — 사건: ' + Object.keys(EVS).map((e) => `${e}(${EVS[e]})`).join(' · '); }
      const e = a[0].toLowerCase(); if (!EVS[e]) return { err: `사건은 ${Object.keys(EVS).join(' · ')}` };
      if (!r) { const L = S.on[e] || []; if (!L.length) return `${e} 에 등록된 명령이 없습니다`; L.forEach((l, i) => print(`  #${i + 1}  ${l}`, 'li')); return; }
      if (r === 'clear') { delete S.on[e]; save(); return `${e} 명령을 모두 지웠습니다`; }
      (S.on[e] = S.on[e] || []).push(r); save(); return `${EVS[e]} 때: ${r}`;
    } });
  register('export', { cat: '프로그래밍', desc: '만든 명령·단축키·사건을 글로 (클립보드 복사)', usage: '/export', run() {
    const t = JSON.stringify({ ldcon: 1, cmds: S.cmds, binds: S.binds, on: S.on });
    print(t, 'val'); try { navigator.clipboard.writeText(t).then(() => print('클립보드에 복사했습니다 — 다른 기기에서 /import', 'ok'), () => {}); } catch (e) { /* 복사 안 되는 환경 */ }
  } });
  register('import', { cat: '프로그래밍', rest: 0, desc: '/export 글 붙여 넣기 (같은 이름은 덮어씀)', usage: '/import 글  (글 없이 치면 물어봄)', async run(a, r) {
    let t = r || await ask('/export 로 만든 글을 붙여 넣으세요'); if (!t) return '취소했습니다';
    let o; try { o = JSON.parse(t); } catch (e) { return { err: 'JSON 이 아닙니다' }; }
    if (!o || o.ldcon !== 1) return { err: '/export 로 만든 글이 아닙니다' };
    let n = 0; for (const k in o.cmds || {}) if (!CMDS[k] && !ALIAS[k] && o.cmds[k] && typeof o.cmds[k].body === 'string') { S.cmds[k] = o.cmds[k]; JSC.delete(k); n++; }
    for (const k in o.binds || {}) if (typeof o.binds[k] === 'string') S.binds[k] = o.binds[k];
    for (const e in o.on || {}) if (EVS[e] && Array.isArray(o.on[e])) S.on[e] = [...new Set([...(S.on[e] || []), ...o.on[e].filter((x) => typeof x === 'string')])];
    save(); return `명령 ${n}개 · 단축키 ${Object.keys(o.binds || {}).length}개 · 사건 명령을 가져왔습니다`;
  } });

  // ---------- 스크립트 편집기 ----------
  function editor(nm) {
    if (!ui) build();
    const U = S.cmds[nm], E = ui.ed;
    E.name.textContent = '/' + nm;
    E.ta.value = U ? (U.k === 'js' ? U.body : `// 매크로였던 것: ${U.body.replace(/\n/g, ' ')}\nreturn await run(${JSON.stringify(U.body)});`) : `// /${nm} — args = 입력한 인자 배열 · return 값이 콘솔에 나옵니다\n// 게임 값 그대로: G · CHARS · ITEMS · Dev · Eco · HUD … · 도우미: print · run('/명령') · sleep(초) · ask('질문') · ld\nconst p = G.player;\nif (!p) return '경기 중에만';\nreturn \`체력 \${Math.round(p.hp)}\`;\n`;
    E.desc.value = U && U.desc || '';
    E.cur = nm; E.err.textContent = ''; ui.root.classList.add('editing'); E.box.hidden = false;
    setTimeout(() => E.ta.focus(), 0);
  }
  function edSave(andRun) {
    const E = ui.ed, nm = E.cur; if (!nm) return;
    try { fnOf(E.ta.value, nm); } catch (e) { E.err.textContent = e.message; return; }
    S.cmds[nm] = { k: 'js', body: E.ta.value, desc: E.desc.value.trim().slice(0, 60), t: Date.now() }; JSC.delete(nm); save();
    print(`/${nm} 저장 (자바스크립트 ${E.ta.value.split('\n').length}줄)`, 'ok');
    if (andRun) { edClose(); exec('/' + nm, { src: 'user' }); } else E.err.textContent = '저장했습니다 ✓';
  }
  function edClose() { ui.ed.box.hidden = true; ui.ed.cur = ''; ui.root.classList.remove('editing'); setTimeout(() => ui.inp.focus(), 0); }

  // ---------- 화면 만들기 ----------
  const PH = '/help 로 명령어 보기 · Tab 자동완성 · ↑↓ 기록';
  let hi = -1, draft = '';
  function build() {
    const root = $('devCon'); if (!root) return;
    root.innerHTML = '';
    const box = h('div', 'dcon'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '개발자 명령어 콘솔');
    const hd = h('div', 'dcon-hd');
    const ttl = h('div', 'dcon-ttl'); ttl.append(h('i', 'dcon-led'), h('b', '', 'DEV CONSOLE'), h('span', 'dcon-sub', 'LDR · 명령어 모듈'));
    const who = h('span', 'dcon-who');
    const x = h('button', 'map-x dcon-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', '닫기'); x.onclick = () => { Audio.ui(); close(); };
    hd.append(ttl, who, x);
    const log = h('div', 'dcon-log'); log.setAttribute('aria-live', 'polite');
    // 편집기
    const eb = h('div', 'dcon-ed'); eb.hidden = true;
    const eh = h('div', 'dcon-edh'), name = h('b', 'dcon-edn'), desc = h('input', 'dcon-edd'); desc.placeholder = '설명 (선택 · /help 에 보임)'; desc.maxLength = 60; desc.spellcheck = false; desc.autocomplete = 'off';
    eh.append(h('span', 'dcon-sub', '스크립트'), name, desc);
    const ta = h('textarea', 'dcon-ta'); ta.spellcheck = false; ta.autocapitalize = 'off'; ta.setAttribute('autocorrect', 'off'); ta.wrap = 'off';
    const err = h('div', 'dcon-ederr');
    const eb2 = h('div', 'dcon-edb');
    const bS = h('button', 'btn sm amber', '저장'); bS.type = 'button'; bS.onclick = () => edSave(false);
    const bR = h('button', 'btn sm', '저장하고 실행'); bR.type = 'button'; bR.onclick = () => edSave(true);
    const bC = h('button', 'btn sm', '닫기'); bC.type = 'button'; bC.onclick = edClose;
    eb2.append(err, bS, bR, bC); eb.append(eh, ta, eb2);
    ta.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart, en = ta.selectionEnd; ta.setRangeText('  ', s, en, 'end'); }
      else if (e.key === 's' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); edSave(false); }
      else if (e.key === 'Escape') { e.preventDefault(); edClose(); }
    });
    desc.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); edClose(); } });
    // 입력줄
    const fm = h('form', 'dcon-in'); fm.autocomplete = 'off'; fm.noValidate = true;
    const ps = h('span', 'dcon-ps', '›');
    const inp = h('input', 'dcon-inp'); inp.type = 'text'; inp.placeholder = PH; inp.spellcheck = false; inp.autocapitalize = 'off'; inp.setAttribute('autocorrect', 'off'); inp.autocomplete = 'off'; inp.enterKeyHint = 'send'; inp.setAttribute('aria-label', '명령어');
    const go = h('button', 'btn sm amber dcon-go', '실행'); go.type = 'submit';
    fm.append(ps, inp, go);
    fm.onsubmit = (e) => { e.preventDefault(); submit(); };
    inp.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); if (pending) { print('(취소)', 'dim'); answer(null); } else close(); }
      else if (pending) return;
      else if (e.key === 'ArrowUp') { e.preventDefault(); histMove(-1); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); histMove(1); }
      else if (e.key === 'Tab') { e.preventDefault(); complete(); }
      else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); log.innerHTML = ''; }
    });
    inp.addEventListener('keyup', (e) => e.stopPropagation());
    // 휴대폰: Tab · ↑ · ↓ 가 없는 자판 대신 버튼 + 자주 쓰는 명령
    const keys = h('div', 'dcon-keys');
    const kb = (label, fn, cls) => { const b = h('button', 'dcon-k' + (cls ? ' ' + cls : ''), label); b.type = 'button'; b.addEventListener('pointerdown', (e) => e.preventDefault()); b.onclick = () => { fn(); if (!matchMedia('(pointer: coarse)').matches) inp.focus(); }; keys.appendChild(b); return b; };
    kb('⇥ 완성', complete); kb('↑', () => histMove(-1)); kb('↓', () => histMove(1)); kb('/', () => { if (!inp.value.startsWith('/')) inp.value = '/' + inp.value; inp.focus(); });
    for (const c of ['/help', '/status', '/god', '/kit', '/defs']) kb(c, () => { inp.value = c; submit(); }, 'q');
    kb('지우기', () => { log.innerHTML = ''; }, 'r');
    box.append(hd, log, eb, fm, keys);
    root.appendChild(box);
    root.addEventListener('pointerdown', (e) => { if (e.target === root) close(); });
    ui = { root, box, log, inp, who, ed: { box: eb, ta, name, desc, err, cur: '' } };
    print('LDR 개발자 콘솔 — /help 로 명령어 목록 · /help 명령어 로 사용법 · > 로 자바스크립트', 'hd');
  }
  function submit() {
    const v = ui.inp.value; ui.inp.value = ''; hi = -1; draft = '';
    if (pending) { answer(v); return; }
    const t = v.trim(); if (!t) return;
    print('› ' + t, 'in');
    if (S.hist[S.hist.length - 1] !== t) { S.hist.push(t); if (S.hist.length > 100) S.hist.splice(0, S.hist.length - 100); save(); }
    exec(t, { src: 'user' });
  }
  function histMove(d) {
    if (!S.hist.length) return;
    if (hi < 0) { if (d > 0) return; draft = ui.inp.value; hi = S.hist.length; }
    hi = clamp(hi + d, 0, S.hist.length);
    ui.inp.value = hi >= S.hist.length ? draft : S.hist[hi]; if (hi >= S.hist.length) hi = -1;
    const n = ui.inp.value.length; ui.inp.setSelectionRange(n, n);
  }
  // Tab: 첫 낱말 = 명령 이름 · 그 뒤 = 그 명령의 comp 후보 · 후보가 여럿이면 공통 앞부분까지 채우고 목록을 보여 줌
  function complete() {
    const v = ui.inp.value, slash = v.startsWith('/') || !v.length, body = v.replace(/^\//, '');
    const parts = body.split(/\s+/), last = parts[parts.length - 1] || '', idx = parts.length - 1;
    let cands;
    if (idx === 0) cands = names();
    else { const c = findCmd(parts[0].toLowerCase()); cands = c && c.comp ? (c.comp(idx - 1, parts.slice(1)) || []) : []; }
    cands = [...new Set(cands.map(String))].filter((x) => x.toLowerCase().startsWith(last.toLowerCase())).sort();
    if (!cands.length) return;
    let pre = cands[0]; for (const c of cands) while (!c.toLowerCase().startsWith(pre.toLowerCase())) pre = pre.slice(0, -1);
    const fill = cands.length === 1 ? cands[0] + ' ' : pre.length > last.length ? pre : last;
    parts[idx] = fill; ui.inp.value = (slash || idx > 0 ? '/' : '') + parts.join(' ').replace(/^\//, '');
    if (cands.length > 1) print('  ' + cands.slice(0, 40).map((x) => (idx === 0 ? '/' : '') + x).join('  ') + (cands.length > 40 ? ` … ${cands.length - 40}개 더` : ''), 'dim');
  }

  function open() {
    if (!ok()) return;
    if (!ui) build(); if (!ui) return;
    ui.who.textContent = `${Dev.roleName()} · ${Cloud.name || ''}`;
    ui.root.hidden = false;
    if (document.pointerLockElement) { G.suppressPause = true; document.exitPointerLock(); }
    setTimeout(() => (ui.ed.box.hidden ? ui.inp : ui.ed.ta).focus(), 30);
  }
  function close() {
    if (!ui || ui.root.hidden) return;
    if (pending) answer(null);
    ui.root.hidden = true; ui.inp.blur();
  }
  const toggle = () => (isOpen() ? close() : open());

  // ---------- 시작 ----------
  let st0 = '', was = false;
  function tick() {
    const on = ok();
    if (!on) { if (isOpen()) close(); for (const T of TM.values()) clearInterval(T.h); TM.clear(); was = false; st0 = G.state; return; }
    if (!was) { was = true; fire('login'); }
    const s = G.state;
    if (s !== st0) {
      if (s === 'play') fire('start');
      else if (st0 === 'play') { fire('end'); if (G.timeScale !== 1) G.timeScale = 1; }
      if (s === 'lobby' && st0) fire('lobby');
      st0 = s;
    }
  }
  function fire(e) { for (const l of S.on[e] || []) exec(l, { src: 'on' }).catch((x) => print(`/on ${e} 오류: ${x && x.message || x}`, 'bad')); }
  function setup() {
    const b = $('devConBtn'); if (b) b.addEventListener('click', () => { Audio.ui(); Dev.close(); open(); });
    window.addEventListener('keydown', (e) => {
      if (!ok()) return;
      const tg = e.target, typing = tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable);
      if (e.code === 'Backquote' && !e.ctrlKey && !e.altKey && !e.metaKey && (!typing || tg === (ui && ui.inp))) {
        if (tg === (ui && ui.inp) && ui.inp.value) return;
        e.preventDefault(); e.stopPropagation(); toggle(); return;
      }
      if (typing || isOpen() || e.repeat) return;
      const k = keyName(e), line = S.binds[k]; if (!line) return;
      e.preventDefault(); exec(line, { src: 'bind' });
    }, true);
    setInterval(() => { try { tick(); } catch (e) { console.warn('콘솔', e); } }, 400);
  }
  // v30.71 예제 모음(10_dev_con_ex.js)이 쓰는 것: 내 명령(자바스크립트)으로 설치 · 본문을 설치 없이 한 번 실행 · 내 명령 읽기
  const addUser = (nm, body, desc) => { S.cmds[nm] = { k: 'js', body, desc: desc || '', t: Date.now() }; JSC.delete(nm); save(); };
  const runBody = (body, args, nm) => callJs(body, args, '_ex_' + nm);
  return { setup, open, close, toggle, exec, register, print, isOpen, get cmds() { return CMDS; }, addUser, runBody, user: (nm) => S.cmds[nm] || null, _split: split, _tokens: tokens, _S: S };
})();
