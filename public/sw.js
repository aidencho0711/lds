// ============================================================
// sw.js — 서비스 워커 (v23 앱 설치 · 오프라인 시작) · 원본은 public/sw.js, 빌드가 dist/sw.js 로 복사
//  등록: src/10_app.js — https 에서만 (로컬 http 는 localStorage 'lastdrop.sw' 가 '1' 일 때만 · file: 은 안 함)
//  · 페이지 이동: 네트워크 먼저 → 받은 게임 페이지(범위 맨 위 · index.html)는 주소 꼬리(?slot=2 등)를 떼고 HOME 한 칸에 저장
//    → 네트워크가 안 되면 저장본 (같은 출처의 어느 페이지로 가든 게임 페이지)
//  · 주소에 버전이 박힌 CDN 파일(three.js · supabase-js · 구글 글꼴 파일) · v30.3 해시가 박힌 게임 묶음(c/*.js · css): 캐시 먼저 — 같은 주소의 내용은 바뀌지 않는다
//  · 구글 글꼴 CSS(fonts.googleapis.com): 네트워크 먼저 — 페이지는 no-cors 로 불러 불투명(저장 안 함)이라 워커가 cors 로 받아 저장 (오프라인 시작에도 글꼴)
//  · 같은 출처의 다른 GET(manifest · 아이콘 등): 네트워크 먼저, 안 되면 저장본
//  · 건드리지 않음(브라우저가 그대로): GET 이 아닌 요청(10_ver.js 새 배포 확인 HEAD 등) · Supabase(*.supabase.co) · 그 밖의 다른 출처
//  · 저장하지 않음: 불투명(opaque)·리디렉트·200 이 아닌 응답 · 페이지를 억지로 새로고침하지 않는다 (새 배포는 10_ver.js 막대가 알림)
//  · 캐시는 덤: 캐시 저장소가 고장 나도(저장 공간 부족 · 브라우저 내부 오류) 열기·읽기·쓰기 실패는 삼키고 네트워크 응답을 그대로 — 온라인이면 캐시 없이도 늘 뜬다
//  · 저장 방식을 바꾸면 V 를 올린다 → 새 워커가 켜질 때 옛 'ldr-' 캐시를 지움
// ============================================================
const V = 'ldr-v1';
// 게임 페이지 저장 칸 = 등록 범위 주소 (배포: https://…/ · 하위 경로에 올려도 그 경로)
const HOME = self.registration.scope;
// 설치 때 미리 저장할 three.js — src/index.html 받기 코드의 첫 주소와 같게
const THREE = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
const LIB = [/^https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/r\d+\//, /^https:\/\/(cdn\.jsdelivr\.net\/npm|unpkg\.com)\/(three|@supabase\/supabase-js)@\d+\.\d+\.\d+\//, /^https:\/\/fonts\.gstatic\.com\//];
const FONT_CSS = /^https:\/\/fonts\.googleapis\.com\/css2?\?/;
// v30.3 게임 코드 묶음 · CSS (dist/c/이름.해시.js|css): 이름에 내용 해시가 있어 같은 주소의 내용은 바뀌지 않는다 → 캐시 먼저 (옛 묶음은 페이지가 시작 20초 뒤 지움 · src/index.html prune)
const PART = /\/c\/[\w-]+\.[0-9a-f]{10}\.(js|css|bin|webp)$/;   // .bin · .webp = 구운 에셋 (머리 · 차 · 하늘 사진 · 벽·땅 무늬)
const ok = (r) => !!r && r.status === 200 && !r.redirected && (r.type === 'basic' || r.type === 'cors');
// 캐시 저장소를 쓰는 일: 바로 나는 오류(저장소를 아예 못 씀)도 거절로 바꿔 받는 쪽의 catch 가 함께 삼키게
const cs = (f) => new Promise((res) => res(f()));
// 저장본 찾기 — 오류는 '없음'으로
const hit = (k) => cs(() => caches.match(k, { ignoreVary: true, cacheName: V })).catch(() => null);
// 응답을 돌려주면서 (저장해도 되는 것이면) 사본을 캐시에 — 사본은 지금 바로 떠 두고, 저장이 끝날 때까지 워커를 살려 둔다 (실패는 무시)
const keep = (e, k, r) => { if (ok(r)) { const c = r.clone(); e.waitUntil(cs(() => caches.open(V)).then((x) => x.put(k, c)).catch(() => 0)); } return r; };

self.addEventListener('install', (e) => {
  self.skipWaiting();
  // 게임 페이지 · three.js 를 미리 (대개 브라우저 캐시에서 바로 옴) — 실패해도(캐시 오류 포함) 설치는 계속, 다음 방문 때 저절로 채워짐
  e.waitUntil(cs(() => caches.open(V)).then((c) => Promise.all([HOME, THREE].map((u) => fetch(u).then((r) => (ok(r) ? c.put(u, r) : 0)).catch(() => 0)))).catch(() => 0));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(cs(() => caches.keys()).then((ks) => Promise.all(ks.filter((k) => k.indexOf('ldr-') === 0 && k !== V).map((k) => caches.delete(k)))).catch(() => 0).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const q = e.request; if (q.method !== 'GET') return;
  if (q.cache === 'only-if-cached' && q.mode !== 'same-origin') return;   // 개발자 도구가 만드는 요청 — 워커에서 fetch 하면 실패하므로 그대로
  const u = new URL(q.url), same = u.origin === self.location.origin;
  if (q.mode === 'navigate') { if (same) e.respondWith(page(e, u)); return; }
  if (same && PART.test(u.pathname)) e.respondWith(lib(e, q));
  else if (same) e.respondWith(net(e, q));
  else if (LIB.some((re) => re.test(q.url))) e.respondWith(lib(e, q));
  else if (FONT_CSS.test(q.url)) e.respondWith(css(e, q));
});
// 모두 네트워크를 먼저 (lib 만 저장본 먼저) — 캐시를 열지 못해도 네트워크 응답은 그대로 간다
async function page(e, u) {
  const p = u.origin + u.pathname, home = p === HOME || p === HOME + 'index.html';
  // v45.51 10초 넘게 답이 없으면 저장본으로 켠다 (연결이 걸린 채 흰 화면으로 기다리지 않게 — 늦게 온 새 페이지는 저장만 해 두고 다음에 씀)
  const net = fetch(e.request).then((r) => (home ? keep(e, HOME, r) : r)); let t = 0;
  const late = new Promise((res) => { t = setTimeout(() => { hit(HOME).then((h) => { if (h) res(h); }); }, 10000); }); e.waitUntil(net.catch(() => 0));
  try { return await Promise.race([net, late]); }
  catch (err) { const h = await hit(HOME); if (h) return h; throw err; } finally { clearTimeout(t); }
}
async function net(e, q) {
  try { return keep(e, q, await fetch(q)); }
  catch (err) { const h = await hit(q); if (h) return h; throw err; }
}
// v45.51 엉뚱한 내용(공용 와이파이 로그인 화면 등이 200 으로 온 HTML)은 저장하지도, 이미 저장돼 있어도 쓰지도 않는다 — 한 번 저장되면 그 기기만 늘 열리지 않았다
//  받기 코드가 캐시를 건너뛰고 다시 받을 때(cache: 'reload')는 저장본을 쓰지 않고 새로 받아 덮어씀
const junk = (r) => /text\/html/i.test((r && r.headers.get('content-type')) || '');
async function lib(e, q) { if (q.cache !== 'reload') { const h = await hit(q); if (h && !junk(h)) return h; } const r = await fetch(q); return junk(r) ? r : keep(e, q, r); }
// 구글 글꼴 CSS: cors 로 받아 저장 (구글은 Access-Control-Allow-Origin: * · 쿠키 없이) → 안 되면 저장본 → 그것도 없으면 페이지의 원래 요청 그대로 (저장 안 함)
async function css(e, q) {
  try { return keep(e, q.url, await fetch(q.url, { mode: 'cors', credentials: 'omit' })); }
  catch (err) { return (await hit(q.url)) || fetch(q); }
}

// ---------- v36.1 알림 (웹 푸시) ----------
//  보내는 곳: Supabase Edge Function 'push' (supabase/functions/push · supabase/push.sql) — 내용은 { title, body, tag, url, kind } JSON (암호화되어 옴)
//  · 받으면 바로 알림을 띄운다 (userVisibleOnly — 알림 없이 조용히 받으면 브라우저가 권한을 거둔다)
//  · 같은 tag 는 한 장만 (새 것이 옛 것을 바꿈) · 게임 화면을 보고 있어도 띄운다 (경기 중 방해는 하지 않음 — 휴대폰 알림 줄로만)
//  · 누르면: 열려 있는 게임 창이 있으면 그 창을 앞으로, 없으면 새로 연다 · 'go' 를 그 창에 알림 (건의 답변 → 게시판 열기 · 10_push.js)
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (err) { try { d = { body: e.data.text() }; } catch (err2) { /* 빈 알림 */ } }
  const title = String(d.title || 'Last Drop Royale').slice(0, 80);
  const opt = { body: String(d.body || '').slice(0, 240), tag: String(d.tag || 'ldr'), renotify: !!d.tag, icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', lang: 'ko', data: { url: d.url || './', kind: d.kind || '' } };
  e.waitUntil(self.registration.showNotification(title, opt).catch(() => self.registration.showNotification(title, { body: opt.body })));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const d = e.notification.data || {}, url = new URL(d.url || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    const c = cs.find((x) => x.url.indexOf(self.registration.scope) === 0);
    if (c) { try { c.postMessage({ ldrPush: d.kind || '' }); } catch (err) { /* 알림만 */ } return c.focus ? c.focus() : c; }
    return self.clients.openWindow(url + (d.kind ? (url.indexOf('?') < 0 ? '?' : '&') + 'from=push&go=' + encodeURIComponent(d.kind) : ''));
  }));
});
