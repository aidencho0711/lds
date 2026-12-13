// ============================================================
// supabase/functions/push/index.ts — 웹 푸시 알림 보내기 (v36.1 · Supabase Edge Function — 대시보드 이름 'smooth-action' · Verify JWT 끔)
//  · 할 일은 모두 DB(supabase/push.sql)가 정한다 — 이 함수는 줄 선 알림(push_jobs)을 꺼내 보내기만 한다
//    (사건 알림: 공지 · 건의 답변 트리거 / 접속 유도: 5분마다 pg_cron 의 push_tick 이 3~4시간에 한 번 주사위 / 새 버전: 아래 ver())
//  · 부르는 곳: push_tick(pg_cron · 5분마다) · push_kick(공지 · 건의 답변 · 시험 알림 직후) — 몸통 { k: 비밀값, a: 공개 키(publishable) }
//    비밀값 k 는 DB 의 push_cfg.secret (SQL 이 만들고 SQL 만 읽음) — 맞아야 push_* 함수가 일을 한다. JWT 확인은 끔(verify_jwt false)
//  · VAPID 키: 처음 불릴 때 여기서 만들어 DB(push_cfg — 정책 없는 RLS 표)에 넣는다 → 저장소 · 대시보드 어디에도 비밀값을 적지 않는다
//  · 새 버전: 운영 사이트 첫 페이지 → 업데이트 로그 묶음(c/notes.<해시>.js)의 맨 위 { v, t } → push_ver (중간 · 대규모 업데이트만 알림 — SQL 이 판단)
//  · 암호화(RFC 8291 aes128gcm) · VAPID(RFC 8292 ES256) 모두 WebCrypto 로 — 외부 라이브러리 없음 (node 에서도 그대로 돌아가 로컬 시험에 씀)
// ============================================================
const enc = new TextEncoder();
const cat = (...a) => { const n = a.reduce((s, x) => s + x.length, 0), o = new Uint8Array(n); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
export const b64u = (u8) => { let s = ''; for (const c of u8) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const unb64u = (s) => { const b = atob(String(s).replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((String(s).length + 3) % 4)); const o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o; };
async function hmac(key, data) {
  const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, data));
}

// VAPID 키 한 쌍 — pub: 브라우저 구독에 쓰는 공개 키(65바이트 → base64url) · jwk: 서명용 개인 키 (DB 에만)
export async function makeKeys() {
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const j = await crypto.subtle.exportKey('jwk', kp.privateKey);
  return { pub: b64u(new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey))), jwk: { kty: j.kty, crv: j.crv, x: j.x, y: j.y, d: j.d } };
}
// Authorization 머리 — aud: 푸시 서비스 주소의 출처 · sub: 연락처 (운영 사이트 주소)
const jwtKey = new Map();
async function vapid(ep, keys, sub) {
  const aud = new URL(ep).origin, now = Math.floor(Date.now() / 1000);
  const h = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))), p = b64u(enc.encode(JSON.stringify({ aud, exp: now + 12 * 3600, sub })));
  let k = jwtKey.get(keys.pub);
  if (!k) { k = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: keys.jwk.x, y: keys.jwk.y, d: keys.jwk.d, ext: true }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']); jwtKey.set(keys.pub, k); }
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, enc.encode(h + '.' + p)));   // WebCrypto 는 r‖s (JWS 모양 그대로)
  return `vapid t=${h}.${p}.${b64u(sig)}, k=${keys.pub}`;
}
// 알림 내용 암호화 (RFC 8291) — 받는 브라우저의 p256dh(공개 키) · auth(16바이트)로
export async function encrypt(text, p256dh, auth) {
  const ua = unb64u(p256dh), sec = unb64u(auth);
  const eph = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const as = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const uk = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uk }, eph.privateKey, 256));
  const ikm = await hmac(await hmac(sec, ecdh), cat(enc.encode('WebPush: info\0'), ua, as, Uint8Array.of(1)));
  const salt = crypto.getRandomValues(new Uint8Array(16)), prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, cat(enc.encode('Content-Encoding: aes128gcm\0'), Uint8Array.of(1)))).slice(0, 16);
  const iv = (await hmac(prk, cat(enc.encode('Content-Encoding: nonce\0'), Uint8Array.of(1)))).slice(0, 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, cat(enc.encode(text), Uint8Array.of(2))));   // 2 = 마지막 조각
  const hd = new Uint8Array(86); hd.set(salt, 0); new DataView(hd.buffer).setUint32(16, 4096); hd[20] = 65; hd.set(as, 21);
  return cat(hd, ct);
}
// 하나 보내기 → 푸시 서비스의 답 번호 (201 · 200 성공, 404 · 410 = 구독이 사라짐, 0 = 연결 실패)
export async function send(job, keys, sub) {
  try {
    const msg = JSON.stringify({ title: job.title, body: job.body || '', tag: job.tag || job.kind || 'ldr', url: job.url || './', kind: job.kind || '' });
    const r = await fetch(job.ep, {
      method: 'POST',
      headers: { Authorization: await vapid(job.ep, keys, sub), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(job.ttl || 86400), Urgency: job.kind === 'nudge' ? 'low' : 'normal' },
      body: await encrypt(msg, job.p256dh, job.auth),
    });
    try { await r.arrayBuffer(); } catch (e) { /* 답 몸통은 버림 */ }
    return r.status;
  } catch (e) { return 0; }
}

// ---------- 운영 사이트의 새 버전 ----------
//  첫 페이지(ETag 가 그대로면 304 로 끝) → 업데이트 로그 묶음 주소(c/notes.<해시>.js — 그대로면 받지 않음) → 그 묶음의 맨 위 항목 { v, t }
//  (묶음은 파일 코드를 JSON 글자열로 담고 있다 — build.js) · 돌려주는 값: null(바뀐 것 없음 · 실패) 또는 push_ver 에 넘길 { v, t, etag, notes }
export async function ver(site, etag, notes) {
  try {
    const r = await fetch(site, { headers: Object.assign({ 'Cache-Control': 'no-cache' }, etag ? { 'If-None-Match': etag } : {}) });
    if (r.status === 304 || !r.ok) { try { await r.arrayBuffer(); } catch (e) { /* */ } return null; }
    const h = await r.text(), et = r.headers.get('etag') || null;
    const m = h.match(/["']\.?\/?(c\/notes\.[0-9a-f]{10}\.js)["']/); if (!m) return null;
    if (m[1] === notes) return { v: null, t: null, etag: et, notes: m[1] };
    const js = await (await fetch(new URL(m[1], site).href)).text();
    const e = js.match(/\{ v: '(v\d+(?:\.\d+)?)', d: '[^']*', t: '((?:[^'\\]|\\.)*)'/); if (!e) return null;
    return { v: e[1], t: e[2].replace(/\\\\/g, '\\').replace(/\\(['"])/g, '$1').slice(0, 120), etag: et, notes: m[1] };
  } catch (e) { return null; }
}

// ---------- 한 번 불릴 때 ----------
//  base: Supabase 주소 · k: 비밀값 · a: 공개 키 → 결과 요약
export async function run(base, k, a) {
  const rpc = async (fn, args) => {
    const r = await fetch(`${base}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: a, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
    const t = await r.text(); if (!r.ok) throw new Error(`${fn} ${r.status} ${t.slice(0, 200)}`);
    return t ? JSON.parse(t) : null;
  };
  let st = await rpc('push_state', { p_k: k });
  if (!st || !st.ok) return { err: 'denied' };
  if (!st.pub) { const nk = await makeKeys(); await rpc('push_setkeys', { p_k: k, p_pub: nk.pub, p_jwk: nk.jwk }); st = await rpc('push_state', { p_k: k }); }
  const keys = { pub: st.pub, jwk: st.jwk }, sub = String(st.site || 'https://lds-training.vercel.app/').replace(/\/+$/, '');
  const out = { sent: 0, gone: 0, fail: 0 };
  const v = st.site ? await ver(st.site, st.etag, st.notes) : null;
  if (v) out.ver = await rpc('push_ver', { p_k: k, p_ver: v.v, p_title: v.t, p_etag: v.etag, p_notes: v.notes });
  for (let round = 0; round < 4; round++) {   // 한 번에 300개씩 · 많으면 몇 번 더
    const jobs = await rpc('push_take', { p_k: k, p_n: 300 });
    if (!Array.isArray(jobs) || !jobs.length) break;
    const res = [];
    for (let i = 0; i < jobs.length; i += 25) {   // 25개씩 동시에
      const part = jobs.slice(i, i + 25), sts = await Promise.all(part.map((j) => send(j, keys, sub)));
      part.forEach((j, n) => { const s = sts[n]; res.push({ ep: j.ep, st: s }); if (s >= 200 && s < 300) out.sent++; else if (s === 404 || s === 410) out.gone++; else out.fail++; });
    }
    await rpc('push_done', { p_k: k, p_res: res });
    if (jobs.length < 300) break;
  }
  return out;
}

if (typeof Deno !== 'undefined') {
  Deno.serve(async (req) => {
    let b = {}; try { b = await req.json(); } catch (e) { /* 빈 몸통 */ }
    const base = Deno.env.get('SUPABASE_URL'), a = b.a || Deno.env.get('SUPABASE_ANON_KEY') || '';
    if (!b.k || !base) return new Response(JSON.stringify({ err: 'bad' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    try { const o = await run(base, String(b.k), String(a)); return new Response(JSON.stringify(o), { status: o.err ? 403 : 200, headers: { 'Content-Type': 'application/json' } }); }
    catch (e) { console.error(e); return new Response(JSON.stringify({ err: String((e && e.message) || e) }), { status: 500, headers: { 'Content-Type': 'application/json' } }); }
  });
}
