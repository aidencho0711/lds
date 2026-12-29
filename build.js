// 모듈 소스(src/*.js, style.css, index.html)를 단일 HTML로 묶는 빌드 스크립트
// 사용: node build.js  →  dist/last-drop.html · dist/index.html (+ src/head.html 을 <head> 에) · dist/c/ 묶음 파일 · public/** 를 dist/ 로 복사
//  · 쓰기 전에 문법 검사: main push 가 곧 운영 배포(vercel.json)라, 문법이 깨진 코드는 dist 를 쓰지 않고 빌드를 실패시킨다
//    (Vercel 은 실패한 배포를 올리지 않으므로 운영은 이전 버전 그대로 남는다)
//  · v23 앱 설치(PWA): head.html = manifest·아이콘·링크 미리보기 태그 · public/ = manifest.webmanifest · sw.js
//    앱 아이콘(dist/icons)은 로고에서 코드로 만들어 커밋해 둔 것 — 로고가 바뀌었는데 다시 만들지 않았으면 경고만 한다 (빌드는 계속)
//  · v30.3 게임 파일 나누기: dist/index.html(배포)은 CSS 와 게임 코드를 dist/c/ 의 묶음 파일로 따로 받는다 — 이름에 내용 해시(배포 때 바뀐 묶음만 새로 받음)
//    묶음 = 파일별 코드를 글자열로 window.__LDC 에 넣는 스크립트 · 실행은 src/index.html 받기 코드가 모두 모인 뒤 원래 순서대로 이어 붙여 (예전 한 덩어리와 똑같은 코드)
//    dist/last-drop.html 은 예전처럼 CSS·코드를 모두 품은 한 파일 (어디서든 혼자 열림) · dist/c/ 의 옛 묶음은 빌드 때 지운다
//  · 데모 채널: node build.js --demo → dist-demo/ (index.html + c/ 묶음 — 주소는 /demo/ 기준) · 운영 dist/ 는 건드리지 않는다 (CLAUDE.md 「데모 채널」)
//    00_channel.js 의 LD_DEMO 자리에 { sha, base, at, dirty } · 부팅 화면은 src/demo/boot.html(데모 부팅 화면 + 개발자 출입 확인) · <head> 는 검색 제외만 (앱 설치 manifest 없음 → 서비스 워커를 등록 · 해제하지 않음)
//    운영에 올리기는 node demo.js publish (dist-demo → main 의 dist/demo — build.js 는 dist/demo 를 지우지 않는다)
const fs = require('fs'), path = require('path'), vm = require('vm');
const DEMO = process.argv.includes('--demo'), DEMO_BASE = '/demo/';
const fail = (m) => { console.error('빌드 실패 — ' + m); process.exit(1); };
const src = path.join(__dirname, 'src');
const files = fs.readdirSync(src).filter(f => /^\d\d_.*\.js$/.test(f)).sort();
// 줄 끝은 LF 로 (윈도 체크아웃의 CRLF 그대로면 묶음 해시가 Vercel 빌드와 달라짐 · JS 의미는 같음: 템플릿 글자열 속 CRLF 도 LF 로 읽힘)
const lf = (t) => t.replace(/\r\n/g, '\n');
const piece = {}; for (const f of files) piece[f] = `// ---------- ${f} ----------\n` + lf(fs.readFileSync(path.join(src, f), 'utf8'));
// 데모: 빌드 정보를 LD_DEMO 자리에 (운영 빌드는 null 그대로)
let demoInfo = null;
if (DEMO) {
  const git = (a) => { try { return require('child_process').execFileSync('git', a, { cwd: __dirname, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { return ''; } };
  const ver = (/<div class="bs-ver">([^<]+)<\/div>/.exec(fs.readFileSync(path.join(src, 'index.html'), 'utf8')) || [])[1] || '';
  demoInfo = { sha: git(['rev-parse', '--short=7', 'HEAD']) || 'local', base: ver, at: new Date().toISOString(), dirty: !!git(['status', '--porcelain', '--', 'src', 'build.js']) };
  const k = '00_channel.js', M = '/*LD_DEMO*/null';
  if (!piece[k] || piece[k].split(M).length !== 2) fail('src/00_channel.js 에 /*LD_DEMO*/null 자리가 한 곳 있어야 함');
  piece[k] = piece[k].replace(M, () => '/*LD_DEMO*/' + JSON.stringify(demoInfo));
}
// 초대규모 1부: 내려받은 에셋을 구운 데이터(assets/ — tools/human_bake.js 가 MakeHuman CC0 원본에서 만듦)는 c/이름.해시.bin 으로 내보내고
//  (head = 머리 · body = 목 아래 몸 한 덩어리(몸통 · 팔 · 손) — tools/human_bake_body.js) 주소를 04_body_head.js 의 /*LD_ASSET*/null 자리에 { 이름: 주소 } 로 (데모는 /demo/ 로 시작) — 게임은 로비가 뜬 뒤 늦게 받는다
const ASSET = {}, assetOut = {};
for (const [k, f] of [['head', 'assets/human/head.bin'], ['body', 'assets/human/body.bin']]) {
  const p = path.join(__dirname, f); if (!fs.existsSync(p)) continue;
  const b = fs.readFileSync(p), u = 'c/' + k + '.' + require('crypto').createHash('sha256').update(b).digest('hex').slice(0, 10) + '.bin'; assetOut[u] = b; ASSET[k] = u;
}
{
  const k = '04_body_head.js', M = '/*LD_ASSET*/null';
  if (piece[k]) {
    if (piece[k].split(M).length !== 2) fail('src/04_body_head.js 에 /*LD_ASSET*/null 자리가 한 곳 있어야 함');
    const at0 = (u) => (DEMO ? DEMO_BASE + u : u);
    piece[k] = piece[k].replace(M, () => '/*LD_ASSET*/' + JSON.stringify(Object.fromEntries(Object.entries(ASSET).map(([n, u]) => [n, at0(u)]))));
  }
}
// v41.6 실제 차 모델: 내려받은 CC BY 모델을 구운 것(assets/cars/<id>.bin — tools/car_bake.js · 출처는 assets/cars/README.md)도 c/car-<id>.해시.bin 으로
//  주소는 05_models_vskin_real.js 의 /*LD_CARS*/null 자리에 { id: 주소 } (데모는 /demo/ 로 시작) — 게임은 로비가 뜬 뒤 늦게 받는다
const CARS = {};
{
  const d = path.join(__dirname, 'assets', 'cars');
  if (fs.existsSync(d)) for (const f of fs.readdirSync(d).filter((f) => f.endsWith('.bin')).sort()) {
    const b = fs.readFileSync(path.join(d, f)), u = 'c/car-' + f.slice(0, -4) + '.' + require('crypto').createHash('sha256').update(b).digest('hex').slice(0, 10) + '.bin';
    assetOut[u] = b; CARS[f.slice(0, -4)] = DEMO ? DEMO_BASE + u : u;
  }
  const k = '05_models_vskin_real.js', M = '/*LD_CARS*/null';
  if (piece[k]) { if (piece[k].split(M).length !== 2) fail('src/05_models_vskin_real.js 에 /*LD_CARS*/null 자리가 한 곳 있어야 함'); piece[k] = piece[k].replace(M, () => '/*LD_CARS*/' + JSON.stringify(CARS)); }
}
// v44.3 하늘 사진(assets/sky — tools/sky_bake.py) · 벽·땅 사진 재질(assets/photo — tools/photo_bake.py): CC0 원본을 구운 .webp 를 c/<sky|photo>-<이름>.해시.webp 로
//  주소는 02_sky.js 의 /*LD_SKY*/null · 02_world_photo.js 의 /*LD_PHOTO*/null 자리에 { 이름: 주소 } — 게임은 필요할 때 늦게 받는다
const PICS = [];
for (const [dir, k, M] of [['sky', '02_sky.js', '/*LD_SKY*/null'], ['photo', '02_world_photo.js', '/*LD_PHOTO*/null']]) {
  const d = path.join(__dirname, 'assets', dir), A = {};
  if (fs.existsSync(d)) for (const f of fs.readdirSync(d).filter((f) => f.endsWith('.webp')).sort()) {
    const b = fs.readFileSync(path.join(d, f)), u = 'c/' + dir + '-' + f.slice(0, -5) + '.' + require('crypto').createHash('sha256').update(b).digest('hex').slice(0, 10) + '.webp';
    assetOut[u] = b; A[f.slice(0, -5)] = DEMO ? DEMO_BASE + u : u; PICS.push(A[f.slice(0, -5)]);
  }
  if (piece[k]) { if (piece[k].split(M).length !== 2) fail('src/' + k + ' 에 ' + M + ' 자리가 한 곳 있어야 함'); piece[k] = piece[k].replace(M, () => M.slice(0, -4) + JSON.stringify(A)); }
}
const js = files.map(f => piece[f]).join('\n');
const css = lf(fs.readFileSync(path.join(src, 'style.css'), 'utf8'));
// 데모: 부팅 화면 블록(「낙하 고도계」 ~ 웹 글꼴 CSS 앞)을 src/demo/boot.html 로 · 제목 앞에 DEMO · 출입 확인에 쓸 서버 설정(00_config.js 의 CLOUD_CFG)과 빌드 정보를 넣음
const demoTpl = (t) => {
  const a = t.indexOf('<!-- v23 부팅 화면 「낙하 고도계」'), b = t.indexOf('<!-- 웹 글꼴 CSS 는 부팅 화면 뒤에');
  if (a < 0 || b < a) fail('src/index.html 에서 부팅 화면 블록을 찾지 못함 (데모 부팅 화면으로 바꿀 자리)');
  const cfg = vm.runInNewContext(piece['00_config.js'] + '\n;({ url: CLOUD_CFG.url, key: CLOUD_CFG.key, idDomain: CLOUD_CFG.idDomain, sdk: CLOUD_CFG.sdk })');
  let boot = fs.readFileSync(path.join(src, 'demo', 'boot.html'), 'utf8');
  if (boot.split('/*DEMO_INFO*/null').length !== 2 || boot.split('/*DEMO_CFG*/null').length !== 2) fail('src/demo/boot.html 에 /*DEMO_INFO*/null · /*DEMO_CFG*/null 자리가 한 곳씩 있어야 함');
  boot = boot.replace('/*DEMO_INFO*/null', () => JSON.stringify(demoInfo)).replace('/*DEMO_CFG*/null', () => JSON.stringify(cfg));
  const out = t.slice(0, a) + boot.trim() + '\n  ' + t.slice(b), ti = '<title>Last Drop Royale</title>';
  if (out.split(ti).length !== 2) fail('src/index.html 에 ' + ti + ' 가 없음');
  return out.replace(ti, '<title>DEMO · Last Drop Royale</title>');
};
const tpl0 = fs.readFileSync(path.join(src, 'index.html'), 'utf8'), tpl = DEMO ? demoTpl(tpl0) : tpl0;
let html = tpl.replace('/*STYLE*/', () => css).replace('/*SCRIPT*/', () => `(() => {\n${js}\n})();`);
// v30.3 묶음 나누기 — 파일 이름으로 (실행 순서는 묶음과 상관없이 늘 파일 이름 순서) · 자주 바뀌는 것(업데이트 로그 등)은 따로 두어 나머지가 캐시에 남게
//  core 설정·그림·소리 · world 월드·길찾기 · body 몸·동작 · models 총·차량·장비 모델 · guns 총 스킨·강화 · play 전투·봇·차량·플레이어
//  match 경기 화면(HUD·터치·네트워크·관전·결과) · lobby 로비·상점·랭크·소셜 · lobby3d 로비 화면·파티·랭크 연출 · notes 업데이트 로그
const partOf = (f) => f === '10_changelog.js' ? 'notes'
  : /^0[01]_/.test(f) ? 'core' : /^0[23]_/.test(f) ? 'world' : /^04_/.test(f) ? 'body' : /^05_models_g/.test(f) ? 'guns' : /^05_/.test(f) ? 'models' : /^0[6-9]_/.test(f) ? 'play'
  : /^11_/.test(f) || /^10_(hud|inv|touch|dm|training|watch|net|dev|victory|resume|loading)(_|\.)/.test(f) ? 'match'
  : /^10_(lobbies|partyfx|rankfx)(_|\.)/.test(f) ? 'lobby3d' : 'lobby';
const PARTS = ['core', 'world', 'body', 'models', 'guns', 'play', 'match', 'lobby', 'lobby3d', 'notes'];
const hash = (t) => require('crypto').createHash('sha256').update(t).digest('hex').slice(0, 10);
// 묶음 파일 글: 파일마다 (self.__LDC||…)["파일"]="코드" — JSON 글자열 (U+2028·2029 는 \u 로 · 옛 브라우저에서도 글자열 안 줄바꿈이 되지 않게)
const LS = new RegExp('[' + String.fromCharCode(0x2028, 0x2029) + ']', 'g');
const partText = (name) => '// Last Drop Royale — 게임 코드 묶음 「' + name + '」 (build.js 가 만듦 · 고치지 말 것 · 원본은 src/)\n'
  + files.filter(f => partOf(f) === name).map(f => '(self.__LDC||(self.__LDC={}))[' + JSON.stringify(f) + ']=' + JSON.stringify(piece[f]).replace(LS, (c) => '\\u' + c.charCodeAt(0).toString(16)) + ';\n').join('');
const out = {}; // 'c/이름.해시.js' → 글
const partSrc = PARTS.map((n) => { const t = partText(n); if (t.indexOf('__LDC') < 0) return null; const u = 'c/' + n + '.' + hash(t) + '.js'; out[u] = t; return u; }).filter(Boolean);
for (const f of files) if (!PARTS.includes(partOf(f))) { console.error('빌드 실패 — 묶음을 정하지 못한 파일: ' + f); process.exit(1); }
const cssUrl = 'c/style.' + hash(css) + '.css'; out[cssUrl] = css;
Object.assign(out, assetOut);   // 구운 에셋(c/*.bin)도 같은 c/ 폴더에 쓰고, 목록에 없는 옛 것은 지움 (문법 검사는 partSrc 만)
// 배포용 HTML: <style>/*STYLE*/</style> 는 빼고(<head> 의 link) · run 자리 = null · parts 자리 = 목록
const RUN = /\(function \(THREE\) \{\r?\n\/\*SCRIPT\*\/\r?\n\}\)/;
if (!RUN.test(tpl) || tpl.indexOf('/*PARTS*/null') < 0 || tpl.indexOf('<style>/*STYLE*/</style>') < 0) { console.error('빌드 실패 — src/index.html 에 /*SCRIPT*/ · /*PARTS*/null · <style>/*STYLE*/</style> 자리가 없음'); process.exit(1); }
// 데모는 묶음 주소를 /demo/ 로 시작 (/demo 처럼 끝 / 없이 열어도 운영 묶음을 받지 않게)
const at = (u) => (DEMO ? DEMO_BASE + u : u);
const splitHtml = tpl.replace('<style>/*STYLE*/</style>', '').replace(RUN, 'null').replace('/*PARTS*/null', () => '/*PARTS*/' + JSON.stringify({ files, own: PARTS.map((n) => files.map((f, i) => (partOf(f) === n ? i : -1)).filter((i) => i >= 0)).filter((a) => a.length), src: partSrc.map(at), css: [at(cssUrl)], as: Object.values(ASSET).map(at).concat(Object.values(CARS), PICS) }));
// v45.51 CSS 는 <head> 의 stylesheet 가 아니라 preload 만 — 받기 코드가 묶음처럼 붙이고(실패 · 멈춤이면 다시) 다 온 뒤 게임을 시작한다
//  (예전: CSS 가 답하지 않으면 까만 화면에서 멈춤 · 실패하면 모양이 깨진 채 열림) · CSS 가 오기 전 부팅 화면 · 오류 안내에 필요한 것만 head 에 (style.css 앞부분과 같은 값)
const CRIT = '[hidden]{display:none!important}:root{--ink:#0d1113;--sand:#e9e2cf;--amber:#f0a43a;--f-display:"Saira Condensed","IBM Plex Sans KR","Arial Narrow",sans-serif;--f-body:"IBM Plex Sans KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif;--sat:env(safe-area-inset-top,0px);--sab:env(safe-area-inset-bottom,0px);--sal:env(safe-area-inset-left,0px);--sar:env(safe-area-inset-right,0px);color-scheme:dark}'
  + 'html,body{height:100%}body{margin:0;background:var(--ink);color:var(--sand);font-family:var(--f-body);overflow:hidden}#app{position:fixed;inset:0;overflow:hidden}.svg-defs{position:absolute;width:0;height:0;overflow:hidden}#fatal{position:absolute;inset:0;z-index:60;background:var(--ink);padding:24px;display:grid;place-items:center;text-align:center}';
const splitHead = '<style>' + CRIT + '</style><link rel="preload" href="' + at(cssUrl) + '" as="style">' + partSrc.map((u) => '<link rel="preload" href="' + at(u) + '" as="script">').join('');
// 문법 검사: 페이지의 인라인 <script> 를 모두 파싱만 한다(실행 안 함). 오류 줄은 '// ---------- 파일 ----------' 머리로 원래 파일·줄로 되돌린다
const syntaxErrors = (doc) => {
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi; const errs = []; let m;
  while ((m = re.exec(doc))) {
    const attrs = m[1], code = m[2]; if (/\bsrc\s*=/i.test(attrs) || !code.trim()) continue;
    const ty = (attrs.match(/\btype\s*=\s*["']?([^"'\s>]+)/i) || [])[1]; if (ty && !/^(text|application)\/javascript$/i.test(ty)) continue;
    try { new vm.Script(code, { filename: 'inline-script' }); } catch (e) {
      const ln = +((String(e.stack).match(/inline-script:(\d+)/) || [])[1] || 0), lines = code.split('\n'); let where = 'index.html 인라인 스크립트';
      for (let i = Math.min(ln, lines.length) - 1; i >= 0; i--) { const h = /^\/\/ ---------- (\d\d_[^ ]*\.js) ----------\r?$/.exec(lines[i]); if (h) { where = `src/${h[1]}:${ln - i - 1}`; break; } }
      errs.push(`${where} — ${e.message}` + (ln ? `\n    ${(lines[ln - 1] || '').trim().slice(0, 200)}` : ''));
    }
  }
  return errs;
};
const errs = syntaxErrors(html).concat(syntaxErrors(splitHtml).map(e => '(배포용 index.html) ' + e));
for (const u of partSrc) try { new vm.Script(out[u], { filename: u }); } catch (e) { errs.push(u + ' — ' + e.message); }
if (errs.length) { console.error('빌드 실패 — 문법 오류 ' + errs.length + '곳 (dist 를 쓰지 않음):\n  ' + errs.join('\n  ')); process.exit(1); }
// 데모: dist-demo/ 에 index.html + c/ 만 (운영 dist/ · last-drop.html · public 복사 · 앱 아이콘 확인은 하지 않음)
if (DEMO) {
  const dd = path.join(__dirname, 'dist-demo'), dc = path.join(dd, 'c');
  const dhead = '<meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#081420"><meta name="color-scheme" content="dark"><link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32.png">';
  fs.mkdirSync(dc, { recursive: true });
  fs.writeFileSync(path.join(dd, 'index.html'), '<!doctype html>\n<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">' + dhead + splitHead + '</head><body>\n' + splitHtml + '\n</body></html>');
  for (const [u, t] of Object.entries(out)) fs.writeFileSync(path.join(dd, u), t);
  for (const n of fs.readdirSync(dc)) if (!out['c/' + n]) fs.unlinkSync(path.join(dc, n));
  console.log('built DEMO ' + demoInfo.base + '+' + demoInfo.sha + (demoInfo.dirty ? '*' : '') + ' → dist-demo/ (주소 ' + DEMO_BASE + ') · index.html ' + (splitHtml.length / 1024).toFixed(1) + 'KB + 묶음 ' + partSrc.length + '개 · 문법 검사 통과');
  process.exit(0);
}
const dist = path.join(__dirname, 'dist');
fs.mkdirSync(dist, { recursive: true });
fs.writeFileSync(path.join(dist, 'last-drop.html'), html);
// 로컬 단독 실행용 (DOCTYPE 포함) · v23 src/head.html 이 있으면 앞뒤 공백을 잘라 <head> 안 viewport 바로 뒤에 (last-drop.html 에는 넣지 않음)
const headFile = path.join(src, 'head.html'), head = fs.existsSync(headFile) ? fs.readFileSync(headFile, 'utf8').trim() : '';
//  v30.3 배포용은 나눈 판: CSS link · 묶음 preload 를 head.html 뒤에 · dist/c/ 에 묶음을 쓰고 지금 목록에 없는 옛 파일은 지움
fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html>\n<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">' + head + splitHead + '</head><body>\n' + splitHtml + '\n</body></html>');
const cdir = path.join(dist, 'c'); fs.mkdirSync(cdir, { recursive: true });
for (const [u, t] of Object.entries(out)) fs.writeFileSync(path.join(dist, u), t);
for (const n of fs.readdirSync(cdir)) if (!out['c/' + n]) fs.unlinkSync(path.join(cdir, n));
// v23 public/** 를 dist/ 로 그대로 복사 — 폴더는 만들고 같은 이름은 덮어쓴다 (dist 의 다른 파일 · 아이콘은 지우지 않음)
const copyDir = (from, to) => {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (e.isDirectory()) copyDir(a, b); else if (e.isFile()) fs.copyFileSync(a, b);
  }
};
const pub = path.join(__dirname, 'public');
if (fs.existsSync(pub)) copyDir(pub, dist);
// v23 앱 아이콘이 지금 로고로 만든 것인지: dist/icons/SOURCE.txt 의 'ldrDefs-fnv1a32: …' = src/index.html 로고 블록(#ldrDefs)의 해시
//  ldrDefsText · fnv1a32 는 src/10_app.js 의 같은 이름 함수와 똑같이 둔다 (내보내기가 SOURCE.txt 에 쓰는 해시와 같은 계산)
//  로고 블록 글: id 가 ldrDefs 인 svg 여는 태그(속성 순서는 상관없음)부터 짝이 맞는 닫는 svg 태그까지 (CR 은 지움 · HTML 주석 안의 svg 태그는 세지 않음) — 없으면 null
const ldrDefsText = (s) => {
  s = s.replace(/\r/g, ''); const t = s.replace(/<!--[\s\S]*?-->/g, (c) => ' '.repeat(c.length)), o = /<svg\b[^>]*\bid=["']ldrDefs["'][^>]*>/.exec(t); if (!o) return null; const i = o.index;
  const re = /<(\/?)svg\b[^>]*?(\/?)>/g; re.lastIndex = i; let d = 0, m;
  while ((m = re.exec(t))) { if (m[1]) { if (--d === 0) return s.slice(i, m.index + m[0].length); } else if (!m[2]) d++; }
  return null;
};
// FNV-1a 32비트 (UTF-8 바이트) → 16진수 8자리
const fnv1a32 = (b) => { let h = 0x811c9dc5; for (let k = 0; k < b.length; k++) { h ^= b[k]; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
try {
  const blk = ldrDefsText(fs.readFileSync(path.join(src, 'index.html'), 'utf8')), sf = path.join(dist, 'icons', 'SOURCE.txt');
  if (blk === null) console.warn('경고: src/index.html 에 로고 블록(#ldrDefs)이 없어 앱 아이콘을 확인하지 않음');
  else if (!fs.existsSync(sf)) console.warn('경고: dist/icons/SOURCE.txt 가 없음 — 앱 아이콘을 아직 만들지 않았음 (로컬 서버에서 __LD.App.exportIcons() 후 dist/icons 커밋)');
  else {
    const want = fnv1a32(Buffer.from(blk, 'utf8')), got = (/ldrDefs-fnv1a32:\s*([0-9a-f]{8})/.exec(fs.readFileSync(sf, 'utf8')) || [])[1];
    if (got !== want) console.warn('경고: 앱 아이콘이 지금 로고와 다름 (dist/icons ' + (got || '해시 없음') + ' · #ldrDefs ' + want + ') — 로컬 서버에서 __LD.App.exportIcons() 로 다시 만들어 dist/icons 커밋');
  }
} catch (e) { console.warn('경고: 앱 아이콘 확인을 건너뜀 — ' + e.message); }
console.log('built', (html.length / 1024).toFixed(1) + 'KB · 배포용 index.html ' + (splitHtml.length / 1024).toFixed(1) + 'KB + 묶음 ' + partSrc.length + '개 (' + partSrc.map((u) => u.split('/')[1].split('.')[0] + ' ' + Math.round(out[u].length / 1024) + 'KB').join(' · ') + ') · 문법 검사 통과');
