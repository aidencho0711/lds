#!/usr/bin/env node
// ============================================================
// test/smoke.mjs — 렌더 스모크 · 직접 시험 틀 (클라우드 처리기 docs/claude-inbox.md · Node 18+ · playwright-core + 시스템 Chrome)
//  · dist/index.html 을 이 컴퓨터의 로컬 주소로 띄운다 (localhost → 디버그 핸들 window.__LD 가 붙음 — 10_dev.js hooks)
//  · 부팅 → 로비 → 배틀로얄 경기 시작(스타트 섬 건너뜀 · 스쿼드) → 모든 캐릭터(CHARS)의 뿌리가 G.scene 에 있는지
//    → 내 캐릭터 옆에 봇 넷을 세워 3인칭 화면을 찍는다 · 페이지 오류(pageerror · console.error)를 모은다
//    (2026-11-24: 통합하다 sc.add(c.root) 줄이 빠져 2시간 동안 모든 캐릭터가 투명했다 — 시뮬레이션 시험은 그리지 않아 놓침)
//  · three.js 는 node_modules/three 의 같은 파일로 대신 준다 (CDN 세 곳과 바이트까지 같음 → SRI 그대로) · Supabase SDK 는 막는다 (손님으로)
//    글꼴(fonts.googleapis.com · fonts.gstatic.com)은 그대로 보낸다 — 막힌 환경이면 한글이 네모로 보일 수 있음 (그때는 글자 모양은 확인 못 함)
//  준비: npm install && npm i --no-save playwright-core && node build.js
//  사용: node test/smoke.mjs [--out 폴더] [--map kalden] [--mobile] [--lobby] [--eval 파일.js] [--chrome /usr/bin/google-chrome]
//    --mobile : 휴대폰 가로(915×412 · 터치 · 화면 배율 2)로 — 주 시험 기기 Galaxy S26 Ultra 와 비슷하게
//    --lobby  : 경기는 시작하지 않고 로비까지만 (UI 시험)
//    --eval   : 그 파일의 JS 식(예: (async () => { …; return { … }; })())을 로비 뒤(--lobby) 또는 경기 화면 뒤에 페이지에서 실행 → 결과를 eval 에 · eval.jpg
//  결과: 마지막 줄에 JSON { ok, errors, boot_ms, match_ms, roots, view, eval, shots } · 실패하면 종료 코드 1 · 사진은 --out 폴더(기본 임시 폴더)
// ============================================================
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import url from 'node:url';
import http from 'node:http';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const has = (n) => process.argv.includes(n);
const OUT = path.resolve(arg('--out', path.join(os.tmpdir(), 'ldr-smoke')));
const MAP = arg('--map', '');
const EVAL = arg('--eval', '');
const MOBILE = has('--mobile'), LOBBY = has('--lobby');
const CHROME = arg('--chrome', process.env.CHROME_PATH || '/usr/bin/google-chrome');
const DIST = path.join(ROOT, 'dist');
const THREE = path.join(ROOT, 'node_modules', 'three', 'build', 'three.min.js');
fs.mkdirSync(OUT, { recursive: true });
const result = { ok: false, errors: [], boot_ms: 0, match_ms: 0, roots: null, view: null, eval: undefined, shots: [] };
const finish = (code) => { console.log(JSON.stringify(result)); process.exit(code); };
if (!fs.existsSync(path.join(DIST, 'index.html'))) { result.errors.push('dist/index.html 이 없습니다 — node build.js 먼저'); finish(1); }
if (!fs.existsSync(THREE)) { result.errors.push('node_modules/three 가 없습니다 — npm install 먼저'); finish(1); }
if (EVAL && !fs.existsSync(EVAL)) { result.errors.push('--eval 파일이 없습니다: ' + EVAL); finish(1); }
let chromium;
try { chromium = createRequire(path.join(ROOT, 'package.json'))('playwright-core').chromium; }
catch (e) { result.errors.push('playwright-core 가 없습니다 — npm i --no-save playwright-core'); finish(1); }

// dist 를 그대로 주는 작은 서버 (127.0.0.1 · 빈 포트)
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p === '/') p = '/index.html';
  const f = path.join(DIST, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
  if (!f.startsWith(DIST) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://localhost:${server.address().port}/`;

if (!fs.existsSync(CHROME)) { result.errors.push('Chrome 이 없습니다: ' + CHROME + ' (--chrome 또는 CHROME_PATH)'); server.close(); finish(1); }
let browser = null, page = null;
const shot = async (name) => { const f = path.join(OUT, name); await page.screenshot({ path: f, type: 'jpeg', quality: 80 }); result.shots.push(f); };
const wait = async (fn, ms) => page.waitForFunction(fn, undefined, { timeout: ms, polling: 250 });
const runEval = async () => { if (!EVAL) return; try { result.eval = await page.evaluate(fs.readFileSync(EVAL, 'utf8')); } catch (e) { result.errors.push('eval: ' + String(e && e.message || e).slice(0, 600)); } await page.waitForTimeout(600); await shot('eval.jpg'); };
try {
  browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--mute-audio'] });
  const context = await browser.newContext(MOBILE ? { viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1280, height: 720 } });
  page = await context.newPage();
  page.on('pageerror', (e) => result.errors.push('pageerror: ' + String(e && e.message || e).slice(0, 400)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_|supabase|fonts\.g/i.test(m.text())) result.errors.push('console: ' + m.text().slice(0, 400)); });
  await page.route('**/*', (route) => {
    const u = route.request().url();
    if (u.startsWith(BASE)) return route.continue();
    if (/three(\.js\/r128|@0\.128\.0\/build)\/three\.min\.js/.test(u)) return route.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(THREE), headers: { 'Access-Control-Allow-Origin': '*' } });
    // 글꼴 — 8초 안에 못 받으면 빈 답 (막힌 환경에서 글꼴 스타일시트가 게임 시작을 붙잡지 않게)
    if (/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u)) return route.fetch({ timeout: 8000 }).then((r) => route.fulfill({ response: r }), () => route.fulfill({ status: 404, body: '' }));
    return route.abort();   // Supabase SDK · 그 밖의 바깥 주소 — 손님으로 돌게
  });
  const t0 = Date.now();
  await page.goto(BASE, { waitUntil: 'load', timeout: 120000 });
  await wait(() => window.__LD && window.__LD.G && window.__LD.G.state === 'lobby', 180000);
  result.boot_ms = Date.now() - t0;
  // 부팅 화면(#bootSplash '낙하 고도계')이 착지 연출을 마치고 사라진 뒤에 찍는다 (10초까지)
  try { await page.waitForFunction(() => !document.getElementById('bootSplash'), undefined, { timeout: 10000, polling: 250 }); } catch { /* 남아 있어도 계속 */ }
  await page.waitForTimeout(800); await shot('lobby.jpg');
  if (LOBBY) { await runEval(); result.ok = result.errors.length === 0; }
  else {
    const t1 = Date.now();
    await page.evaluate((map) => { const L = window.__LD, G = L.G; if (map && L.SETTINGS) L.SETTINGS.map = map; G.skipIsland = true; if (L.SETTINGS) L.SETTINGS.squad = 'squad'; G.startMatch(true); }, MAP);
    await wait(() => window.__LD.G.state === 'play' && !!window.__LD.G.player, 300000);
    result.match_ms = Date.now() - t1;
    // 모든 캐릭터 뿌리가 장면에 있는가
    result.roots = await page.evaluate(() => { const L = window.__LD, G = L.G, C = L.CHARS; const miss = C.filter((c) => !c.root || c.root.parent !== G.scene).map((c) => c.name); return { n: C.length, inScene: C.length - miss.length, missing: miss.slice(0, 20) }; });
    // 내 캐릭터를 큰 장소에 내려 세우고 봇 넷을 앞에 — 3인칭 화면
    result.view = await page.evaluate(() => {
      const L = window.__LD, G = L.G, p = G.player, W = L.W;
      if (L.HUD && L.HUD.closeMap) L.HUD.closeMap();
      G.previewT = 0;
      if (p.mode === 'plane') L.jumpOut(p);
      const poi = (W.pois || []).find((q) => !q.minor) || (W.pois || [])[0] || { x: 0, z: 0 };
      p.mode = 'ground'; p.pos.set(poi.x, L.fns.groundAt(poi.x, poi.z), poi.z); p.vel.set(0, 0, 0); p.onGround = true; p.root.visible = true; p.yaw = 0; p.pitch = -0.05;
      const bots = L.CHARS.filter((c) => !c.isPlayer && c.alive).slice(0, 4);
      bots.forEach((b, i) => { if (b.mode === 'plane') L.jumpOut(b); const x = p.pos.x - 4 + i * 2.6, z = p.pos.z + 7 + (i % 2) * 2; b.mode = 'ground'; b.pos.set(x, L.fns.groundAt(x, z), z); b.vel.set(0, 0, 0); b.onGround = true; b.root.visible = true; if (b.brain && b.brain.setState) b.brain.setState('EXPLORE'); });
      L.sim(8);
      return { player: { mode: p.mode, visible: p.root.visible, inScene: p.root.parent === G.scene }, bots: bots.map((b) => ({ name: b.name, visible: b.root.visible, inScene: b.root.parent === G.scene })) };
    });
    await page.waitForTimeout(1200); await shot('match_tpp.jpg');
    const R = result.roots, V = result.view;
    if (!R || R.n < 2 || R.inScene !== R.n) result.errors.push(`장면에 없는 캐릭터: ${R ? R.missing.join(', ') : '?'}`);
    if (!V || !V.player.visible || !V.player.inScene || V.bots.some((b) => !b.visible || !b.inScene)) result.errors.push('3인칭 화면: 내 캐릭터나 봇이 장면에 없거나 숨어 있음');
    await runEval();
    result.ok = result.errors.length === 0;
  }
} catch (e) {
  result.errors.push('smoke: ' + String(e && e.message || e).slice(0, 600));
  try { if (page) await shot('fail.jpg'); } catch { /* */ }
}
try { if (browser) await browser.close(); } catch { /* */ }
server.close();
finish(result.ok ? 0 : 1);
