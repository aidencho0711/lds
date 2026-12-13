// ============================================================
// 10_perf.js — v34.1 자동 성능 조절 (설정 → 그래픽 「자동 성능 조절」 · 기본 켬 · 이 기기에만)
//  저사양 기기에서 경기가 버벅이면 기기에 맞춰 화면을 가볍게 한다 — 서버를 나눠도 그리는 일은 기기가 하므로, 기기 쪽에서 줄인다
//  · 재는 것: 경기 중 실제로 그린 프레임 간격, 2초씩 묶어 가운데 값(한 번 튀는 끊김·폭발은 무시)
//  · 목표 = min(프레임 제한 — 무제한이면 60, 60) · 목표의 80% 아래면 한 단계 낮춤, 3번(6초) 연속 95% 이상이면 한 단계 되돌림
//  · 단계: 해상도 85% → 시야 85% → 해상도 72% → 시야 72% → 해상도 60% → 해상도 50%  (해상도 = renderPR() 의 PERF.rs · 00_core)
//    시야 = 안개 끝(fog.far) — 칼덴 나무·덤불 고르기와 대형 맵 구역 숨김이 이것을 따른다. 캐릭터를 그리는 거리는 그대로(공정)
//  · 낮춰도 프레임이 오르지 않으면(브라우저 절전 30fps 묶임 · CPU 가 버거움) 두 단계 만에 되돌리고 90초 동안 더 낮추지 않음
//  · 되돌린 직후 다시 떨어지면 되돌리기를 점점 늦게(15 → 45 → 120초) — 오르락내리락 깜박임 방지
//  · 경기(play · result)에만 적용 — 로비 해상도는 그대로 · 고른 단계는 이 기기에 기억해 다음 경기는 한 단계 위에서 시작
// ============================================================
const Perf = (() => {
  const STEPS = [[1, 1], [0.85, 1], [0.85, 0.85], [0.72, 0.85], [0.72, 0.72], [0.6, 0.72], [0.5, 0.72]];
  const BACK = [15000, 45000, 120000];
  const S = { iv: [], t0: 0, last: 0, warm: 0, up: 0, hold: 0, back: 0, upT: 0, fog: null, fb: [0, 0], fset: -1, told: false, inM: false, freeze: 0, tries: [] };
  let lv = 0;
  const saved = () => Math.max(0, Math.min(STEPS.length - 1, (store.get('perfLv', 0) | 0)));
  // 지금 단계를 화면에 반영 (해상도 · 안개 끝)
  function applyPR() { const r = G.renderer; if (!r) return; const want = renderPR(); if (Math.abs(r.getPixelRatio() - want) > 0.005) r.setPixelRatio(want); }
  function applyFar() {
    const fg = G.scene && G.scene.fog; if (!fg) return;
    // 새 경기 · 다른 곳(품질 바꿈 · 훈련장 · 데스매치)이 안개를 새로 정했으면 그 값을 기준으로
    if (fg !== S.fog || Math.abs(fg.far - S.fset) > 0.01) { S.fog = fg; S.fb = [fg.near, fg.far]; }
    const k = PERF.on ? PERF.vf : 1; fg.near = S.fb[0] * k; fg.far = S.fb[1] * k; S.fset = fg.far;
  }
  function setLv(n, why) {
    n = clamp(n, 0, STEPS.length - 1); if (n === lv) return false;
    const down = n > lv; lv = n; PERF.lv = n; PERF.rs = STEPS[n][0]; PERF.vf = STEPS[n][1];
    applyPR(); applyFar(); store.set('perfLv', n);
    if (down && !S.told && why !== 'start') { S.told = true; HUD.toast('기기가 버거워 화면 해상도를 자동으로 낮췄습니다 · 설정 → 그래픽 「자동 성능 조절」'); }
    return true;
  }
  // 경기에 들어가고 나올 때: 경기 화면에만 단계 적용
  function enter() {
    S.inM = true; PERF.on = SETTINGS.autoPerf !== false; S.warm = 0; S.iv.length = 0; S.t0 = 0; S.last = 0; S.up = 0; S.freeze = 0; S.tries.length = 0;
    if (PERF.on) setLv(Math.max(0, (lv || saved()) - 1), 'start');   // 지난 경기(이 기기)에서 낮췄으면 한 단계 위에서 다시 잰다
    applyPR(); applyFar();
  }
  function leave() { S.inM = false; PERF.on = false; applyPR(); }
  // 2초 묶음 하나를 보고 판단
  function judge(t, fps) {
    const cap = Math.min(SETTINGS.fps || 60, 60), lo = cap * 0.8, hi = cap * 0.95;
    // 방금 낮춘 단계가 효과가 있었나 (4% 넘게 올랐나) — 두 번 연속 소용없으면 되돌리고 이번 경기는 그만
    if (S.tries.length && S.tries[S.tries.length - 1].after === undefined) {
      const tr = S.tries[S.tries.length - 1]; tr.after = fps;
      if (fps < tr.before * 1.04) { if (S.tries.length >= 2 && S.tries[S.tries.length - 2].after < S.tries[S.tries.length - 2].before * 1.04) { S.freeze = t + 90000; setLv(S.tries[S.tries.length - 2].from, 'nogain'); S.tries.length = 0; return; } }
      else S.tries.length = 0;
    }
    if (fps < lo) {
      S.up = 0;
      if (S.upT && t - S.upT < 4500) { S.hold = t + BACK[Math.min(S.back, BACK.length - 1)]; S.back++; }   // 되돌린 직후 다시 떨어짐 → 다음 되돌리기를 늦게
      S.upT = 0;
      if (t >= S.freeze && lv < STEPS.length - 1) { const from = lv; if (setLv(lv + 1, 'slow')) S.tries.push({ from, before: fps }); }
    } else if (fps >= hi && lv > 0) {
      if (++S.up >= 3 && t >= S.hold) { S.up = 0; S.tries.length = 0; setLv(lv - 1, 'up'); S.upT = t; }
    } else S.up = 0;
  }
  // loop() 가 그린 프레임마다 부름 (t = performance.now()) · 여기서 난 오류가 그리기 루프를 멈추지 않게 감쌈
  function frame(t) { try { frame0(t); } catch (e) { if (!S.err) { S.err = 1; console.error(e); } } }
  function frame0(t) {
    const inM = (G.state === 'play' || G.state === 'result') && !!G.scene;
    if (inM !== S.inM) { if (inM) enter(); else leave(); }
    if (!inM) return;
    const fg = G.scene.fog; if (fg && (fg !== S.fog || Math.abs(fg.far - S.fset) > 0.01)) applyFar();   // 같은 경기 안에서 안개를 새로 만들거나(데스매치 라운드) 품질을 바꿔 안개 거리가 바뀐 경우
    if (!PERF.on || G.state !== 'play' || G.paused || document.visibilityState !== 'visible') { S.last = 0; S.t0 = 0; S.iv.length = 0; return; }
    if (!S.warm) S.warm = t + 4000;   // 경기 시작·재개 직후 4초는 재지 않음 (셰이더 준비 · 지형 스트리밍)
    if (t < S.warm) { S.last = t; return; }
    if (S.last) S.iv.push(t - S.last); S.last = t;
    if (!S.t0) S.t0 = t;
    if (t - S.t0 < 2000 || S.iv.length < 8) return;
    const a = S.iv.sort((x, y) => x - y), med = a[a.length >> 1];
    S.iv.length = 0; S.t0 = t;
    if (med > 250) return;   // 거의 멈춤(창 전환 · 디버거)은 판단하지 않음
    judge(t, 1000 / med);
  }
  // 설정을 끄면 바로 원래 화면으로, 켜면 처음부터 다시 잰다
  function setting() {
    PERF.on = S.inM && SETTINGS.autoPerf !== false;
    if (SETTINGS.autoPerf === false) { lv = 0; PERF.lv = 0; PERF.rs = 1; PERF.vf = 1; store.set('perfLv', 0); }
    S.warm = 0; S.iv.length = 0; S.t0 = 0; S.up = 0; S.freeze = 0; S.tries.length = 0; S.hold = 0; S.back = 0;
    applyPR(); applyFar();
  }
  const info = () => { if (SETTINGS.autoPerf === false) return ''; if (!lv) return S.inM ? '지금은 원래 화면 그대로입니다' : ''; return `지금 해상도 ${Math.round(PERF.rs * 100)}% · 먼 경치 ${Math.round(PERF.vf * 100)}%`; };
  return { frame, setting, info, steps: STEPS, get lv() { return lv; }, set: (n) => setLv(n, 'dev'), state: () => Object.assign({ lv }, PERF, { freeze: S.freeze > performance.now(), hold: S.hold, inM: S.inM }) };
})();
