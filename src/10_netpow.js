// ============================================================
// 10_netpow.js — v45.1 같이 하기: 방장(서버 역할) 기기 고르기 · 방장이 화면을 숨겨도 경기 이어 가기
//  같이 하기에는 따로 둔 서버 컴퓨터가 없다 — 방장 기기가 봇·자기장·빈 차량을 계산해 모두에게 나눠 준다(10_net.js). 그래서 방장 기기가 느리면 모두가 끊긴다
//  · 기기 힘(pw): 로비에서 쉬는 틈에 같은 계산을 짧게(4ms) 여러 번 해 본 빠르기 × 지난 경기에서 실제로 나온 FPS(그래픽이 버거운 기기를 거름)
//    휴대폰은 0.75배(전화·앱 전환으로 멈추기 쉬움) · 메모리 4GB 이하 0.7배 · 모바일 데이터 0.6배(보내는 길이 좁음)
//  · 파티장이 출격할 때 파티원 가운데 확실히(1.3배) 더 좋은 기기가 있으면 그 기기가 방장 역할을 맡는다 — 파티장(왕관 · 설정 고르기)은 그대로
//    온라인 매칭은 다른 줄 사람이면 1.8배부터 (모르는 사람 기기는 확실할 때만) · pw 를 모르는(이번 업데이트 전) 화면은 고르지 않음
//    pw 는 보내는 화면이 적은 값이라 꾸밀 수 있다 — 방장이 되는 것은 예전에도 줄을 먼저 서면 됐으므로 새로 얻는 것은 없다
// ============================================================
const NetPow = (() => {
  let best = 0, n = 0, fps = +store.get('netFps', 0) || 0, savedAt = 0;
  // 한 번 재기: 4ms 동안 해시를 몇 번 하는지 (방장 일처럼 한 스레드 계산)
  function once() { const m = 'x'.repeat(300), t0 = performance.now(); let k = 0, t = t0; while (t - t0 < 4) { for (let i = 0; i < 4; i++) Net.hmac('pow', m + i); k += 4; t = performance.now(); } best = Math.max(best, k / (t - t0)); n++; }
  function run() { if (n >= 8) return; if (G.state === 'lobby' && !document.hidden) try { once(); } catch (e) { n = 99; } setTimeout(run, 900); }
  setTimeout(run, 5000);
  // 경기 FPS (10_perf.js 2초 묶음의 가운데 값): 천천히 따라가는 평균 — 한 판의 잠깐 끊김에 흔들리지 않게
  function note(f) { if (!(f > 0)) return; fps = fps ? fps + (Math.min(f, 60) - fps) * 0.08 : Math.min(f, 60); const t = Date.now(); if (t - savedAt > 20000) { savedAt = t; store.set('netFps', Math.round(fps)); } }
  function power() {
    if (n < 4 || !best) return 0;   // 아직 재는 중 → 모름
    const nv = navigator, cell = nv.connection && nv.connection.type === 'cellular';
    return Math.max(1, Math.round(best * (IS_TOUCH ? 0.75 : 1) * ((nv.deviceMemory || 8) <= 4 ? 0.7 : 1) * (cell ? 0.6 : 1) * (fps ? clamp(fps / 50, 0.2, 1) : 1)));
  }
  let last = 0; const mine = () => { const p = power(); if (!last || Math.abs(p - last) > last * 0.15) last = p; return last; };   // 조금 달라진 것은 알리지 않음 (파티 채널 메시지를 아낌)
  // humans: [{ uid, pw, g }] · me: 설정을 만드는 사람(파티장) → 방장 역할을 맡을 uid
  const val = (h) => (h && Number.isFinite(h.pw) && h.pw > 0 && h.pw < 1e6 ? h.pw : 0);
  function pick(humans, me) {
    const a = humans.find((h) => h.uid === me), base = val(a); if (!base) return me;
    let u = me, top = base;
    for (const h of humans) { const p = val(h); if (h.uid !== me && p > base * ((h.g || 0) === (a.g || 0) ? 1.3 : 1.8) && p > top) { u = h.uid; top = p; } }
    return u;
  }
  return { mine, pick, note, state: () => ({ best, n, fps, pw: power() }), set: (v) => { last = v; best = v; n = 8; } };   // set: 시험용
})();

// 방장이 다른 탭·창을 보거나 창을 내리면 브라우저가 화면 갱신(requestAnimationFrame)을 멈춘다 — 예전엔 그동안 모두의 봇·차량·자기장이 멈췄고 20초 뒤 다른 사람이 방장을 넘겨받았다
//  → 숨은 동안은 워커 시계(숨은 탭에서도 느려지지 않음)로 경기만 이어서 돌린다: 그리지 않고, 소리도 내지 않음. 휴대폰이 앱을 아예 얼리면 이것도 멈춘다 (그때는 예전처럼 넘겨줌)
const BgHost = (() => {
  let wk = null, last = 0;
  const need = () => document.hidden && !!G.net && Net.isHost() && (G.state === 'play' || (G.state === 'result' && G.bgSim && aliveTeamCount() > 1)) && Net.othersPlaying();
  function start() {
    if (wk || !need()) return;
    try {
      const url = URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 50)'], { type: 'text/javascript' }));
      wk = new Worker(url); wk.onmessage = step; wk.onerror = () => stop(); setTimeout(() => URL.revokeObjectURL(url), 10000);
      last = performance.now(); Input.reset(); Audio.hush(true);
    } catch (e) { console.warn('숨은 동안 이어 가기', e); stop(); }
  }
  function stop() { if (wk) { try { wk.terminate(); } catch (e) { /* */ } } wk = null; Audio.hush(false); }
  function step() {
    if (!wk) return; if (!need()) { stop(); return; }
    const t = performance.now(); let el = Math.min((t - last) / 1000, 0.5); last = t;   // 0.5초 넘게 밀렸으면 그만큼은 건너뜀
    try { while (el > 0.004) { const d = Math.min(el, 0.05); G.update(d * G.timeScale); el -= d; } } catch (e) { console.error(e); stop(); }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) start(); else if (wk) stop(); });
  return { get on() { return !!wk; } };
})();
