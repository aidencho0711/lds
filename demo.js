// ============================================================
// demo.js — 개발자 데모 채널 올리기 (CLAUDE.md 「데모 채널」 · 데모 빌드는 build.js --demo · 데모 안의 동작은 src/00_channel.js)
//  node demo.js                       데모 빌드만 (dist-demo/ — 로컬 서버에서 /demo/ 로 내주고 열어 보기)
//  node demo.js publish -m "제목" [-m "본문" …] [--dry] [--dirty] [--no-tag]
//    1) 데모 빌드  2) git fetch origin main
//    3) origin/main 의 트리에서 dist/demo/ 만 dist-demo/ 로 바꾼 커밋을 만든다 — 임시 인덱스로만 (작업 폴더 · 브랜치 · 로컬 main 은 건드리지 않음)
//    4) 바뀐 파일이 dist/demo/ 밖에 하나라도 있으면 멈춤  5) main 으로 push (= 운영 배포: 루트의 운영 게임은 바이트까지 그대로 · /demo/ 만 바뀜)
//       main 이 그사이 바뀌어 push 가 거절되면 새 main 위에 한 번 다시 만든다
//    6) 지금 소스 커밋(HEAD)을 태그 demo-wip 로 백업 (강제로 옮김 — GitHub 에는 브랜치를 main 하나만 둔다)
//    --dry: 커밋만 만들고 push 하지 않음 · --dirty: 커밋하지 않은 고침이 있어도 올림(백업 태그엔 안 들어감) · --no-tag: 백업 태그를 옮기지 않음
//  커밋 제목은 'demo — …' (버전 번호를 올리지 않고 버전 태그도 없음 — 버전은 메인으로 옮길 때 한 번)
// ============================================================
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const ROOT = __dirname, args = process.argv.slice(2), cmd = args[0] && !args[0].startsWith('-') ? args[0] : 'build';
const flag = (f) => args.includes(f);
const msgs = []; for (let i = 0; i < args.length; i++) if (args[i] === '-m' && args[i + 1] != null) msgs.push(args[++i]);
const die = (m) => { console.error('demo.js — ' + m); process.exit(1); };
function git(a, o = {}) {
  const r = spawnSync('git', a, { cwd: ROOT, encoding: 'utf8', env: o.env || process.env, input: o.input, maxBuffer: 64 << 20 });
  if (o.ok) return r;
  if (r.status !== 0) die('git ' + a.join(' ') + ' 실패\n' + (r.stderr || r.stdout));
  return r.stdout.trim();
}
function build() { const r = spawnSync(process.execPath, [path.join(ROOT, 'build.js'), '--demo'], { cwd: ROOT, stdio: 'inherit' }); if (r.status !== 0) die('데모 빌드 실패'); }
const walk = (d, b = '') => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name), b + e.name + '/') : e.isFile() ? [b + e.name] : []));

if (cmd === 'build') { build(); process.exit(0); }
if (cmd !== 'publish') die('모르는 명령: ' + cmd + ' (build · publish)');

const dirty = git(['status', '--porcelain', '--', 'src', 'build.js']);
if (dirty && !flag('--dirty')) die('커밋하지 않은 고침이 있습니다 (src · build.js) — 먼저 커밋하세요 (백업 태그 demo-wip 는 커밋만 담음 · 그래도 올리려면 --dirty)\n' + dirty);
build();
const DD = path.join(ROOT, 'dist-demo'), files = walk(DD);
const html = fs.readFileSync(path.join(DD, 'index.html'), 'utf8');
for (const r of new Set([...html.matchAll(/["']\/demo\/(c\/[\w.-]+)["']/g)].map((m) => m[1]))) if (!files.includes(r)) die('index.html 이 가리키는 ' + r + ' 가 dist-demo/ 에 없음');
if (html.indexOf('LDGate') < 0 || html.indexOf('noindex') < 0) die('dist-demo/index.html 에 출입 확인(LDGate) 또는 검색 제외가 없음 — 데모 빌드가 아닌 것 같음');
if (files.some((f) => /^(sw\.js|manifest\.webmanifest)$/.test(f))) die('dist-demo/ 에 서비스 워커 · manifest 가 있음 — 데모는 앱 설치를 켜지 않는다');

const sha = git(['rev-parse', '--short=7', 'HEAD']), subj = git(['log', '-1', '--format=%s']);
const parts = msgs.length ? msgs.slice() : [subj];
if (!/^demo — /.test(parts[0])) parts[0] = 'demo — ' + parts[0];
parts.splice(1, 0, '데모 소스 ' + sha + (dirty ? ' (+ 커밋하지 않은 고침)' : '') + ' · 바뀐 곳은 dist/demo/ 뿐 (node demo.js publish)');
const message = parts.join('\n\n') + '\n';

function makeCommit() {
  git(['fetch', '-q', 'origin', 'main']);
  const base = git(['rev-parse', 'origin/main']);
  const env = Object.assign({}, process.env, { GIT_INDEX_FILE: path.join(os.tmpdir(), 'ld-demo-index-' + process.pid + '-' + Date.now()) });
  try {
    git(['read-tree', base], { env });
    git(['rm', '-r', '-q', '--cached', '--ignore-unmatch', 'dist/demo'], { env });
    const info = files.map((f) => '100644 ' + git(['hash-object', '-w', '--no-filters', path.join(DD, f)]) + '\tdist/demo/' + f).join('\n') + '\n';
    git(['update-index', '--index-info'], { env, input: info });
    const tree = git(['write-tree'], { env });
    if (tree === git(['rev-parse', base + '^{tree}'])) return { base, same: true };
    const c = git(['commit-tree', tree, '-p', base, '-F', '-'], { input: message });
    const ch = git(['diff', '--name-status', base, c]).split('\n').filter(Boolean);
    const bad = ch.filter((l) => !/\tdist\/demo\//.test(l));
    if (bad.length) die('dist/demo/ 밖의 파일이 바뀌는 커밋이 됨 — 멈춤:\n' + bad.join('\n'));
    return { base, c, ch };
  } finally { try { fs.unlinkSync(env.GIT_INDEX_FILE); } catch (e) { /* 없음 */ } }
}

let r = makeCommit();
if (r.same) console.log('바뀐 것 없음 — main 의 dist/demo/ 가 이미 이 빌드와 같습니다');
else {
  console.log('main(' + r.base.slice(0, 7) + ') 위 데모 커밋 ' + r.c.slice(0, 7) + ' — ' + r.ch.length + '개 파일:\n  ' + r.ch.join('\n  ').replace(/\t/g, ' '));
  if (flag('--dry')) { console.log('--dry: push 하지 않음'); process.exit(0); }
  let p = git(['push', 'origin', r.c + ':refs/heads/main'], { ok: true });
  if (p.status !== 0) {
    console.log('main 이 그사이 바뀌어 거절됨 — 새 main 위에 다시 만듦');
    r = makeCommit();
    if (!r.same) { p = git(['push', 'origin', r.c + ':refs/heads/main'], { ok: true }); if (p.status !== 0) die('push 실패\n' + p.stderr); }
  }
  console.log('main ← ' + (r.c || r.base).slice(0, 7) + ' · Vercel 이 배포하면 https://lds-training.vercel.app/demo/ 가 바뀜 (루트 운영 게임은 그대로)');
}
if (!flag('--dry') && !flag('--no-tag')) {
  const t = git(['push', '-f', 'origin', 'HEAD:refs/tags/demo-wip'], { ok: true });
  console.log(t.status === 0 ? '소스 백업: 태그 demo-wip ← ' + sha : '경고: 백업 태그 demo-wip push 실패 — ' + t.stderr);
}
