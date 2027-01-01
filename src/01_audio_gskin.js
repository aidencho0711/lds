// ============================================================
// 01_audio_gskin.js — v30.6 고급 총기 스킨 전용 총성 (외부 음원 없음, 전부 합성)
//  · 울트라레어(사격 효과가 있는 것) · 테스터 · 엡실론 · EXCLUSIVE · 패스 AFTERGLOW 스킨은 기본 총성 대신 그 스킨만의 총성을 쓴다
//    v30.7 UPGRADE 총기 스킨 3종도: LEVEL 0~7 단계마다 다른 총성(아래 UPL) — 단계가 오를수록 겹이 늘어 올리는 보람이 들리게.
//    예전 초월(L6)부터의 실시간 얹는 소리(01_audio.js upgFx 'shot')와 재생 속도 바꾸기는 그 단계 버퍼가 아직 없을 때만
//  · 총 종류의 특성은 그대로: 그 총의 총성 파라미터(01_audio.js GUN — 크랙·폭압·킥·꼬리 길이)로 기본 총성을 그리고, 스킨마다 몇 가지만 살짝 바꾼 뒤(tw)
//    스킨 고유 겹(lay: 전자음·종·금속 공명·글리치·천둥 …)을 얹어 OfflineAudioContext 에서 한 번에 렌더 → 쏠 때는 버퍼만 재생 (매 발 합성 없음 · 연사·모바일에 가벼움)
//    겹의 길이는 총의 꼬리 길이(P.tail)에 맞춤 — 권총·기관단총은 짧게, 저격총은 길게
//  · 버퍼는 필요할 때만: 경기에서 그 스킨 총이 만들어질 때(내 총 · 봇 · 다른 플레이어) · 처음 쏠 때 · 창고/상점 미리 듣기. 로비 썸네일은 만들지 않음
//    만들어지기 전 몇 발은 기본 총성 + 예전 얹는 소리(Audio.skinFx 'shot')
//  · 다른 플레이어: 같이 하기 총성(10_net.js remoteShot)도 그 캐릭터 총 모델의 스킨으로 고름 — 봇은 06_combat.js 같은 길
//  · 거리 감쇠·음속 지연·고역 감쇠·잔향은 기본 총성과 같은 재생 길(playBuf). 이 게임엔 소음기가 없음(총구 부속은 보정기뿐)
// ============================================================
const GunSnd = (() => {
  const S = () => Audio._syn;
  const rnd = (a, b) => a + Math.random() * (b - a);
  // ---------- 오프라인 합성 도우미 (oc = OfflineAudioContext) ----------
  // FM 음: 반송파 fc · 변조 비 ratio · 변조 깊이 idx(감쇠) — 종·크리스털·금속
  function fmo(oc, out, t, dur, fc, ratio, idx, g0, f1, att = 0.002) {
    const c = oc.createOscillator(), m = oc.createOscillator(), mg = oc.createGain(), g = oc.createGain();
    c.frequency.setValueAtTime(fc, t); m.frequency.setValueAtTime(fc * ratio, t);
    if (f1) { c.frequency.exponentialRampToValueAtTime(f1, t + dur); m.frequency.exponentialRampToValueAtTime(f1 * ratio, t + dur); }
    mg.gain.setValueAtTime(fc * idx, t); mg.gain.exponentialRampToValueAtTime(Math.max(1, fc * idx * 0.05), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(g0, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    m.connect(mg); mg.connect(c.frequency); c.connect(g); g.connect(out); m.start(t); c.start(t); m.stop(t + dur + 0.02); c.stop(t + dur + 0.02);
  }
  // 종: 비정수배 부분음이 각자 사라짐 (높은 음일수록 빨리)
  const BELL = [[1, 1], [2.76, 0.42], [5.4, 0.2], [8.93, 0.08]];
  function bell(oc, out, t, f, dur, g0, parts = BELL) { S().modal(oc, out, t, parts.map(([r, a]) => [f * r, dur / (1 + r * 0.5), a]), g0); }
  // 커지다 뚝 끊기는 음 (충전·재충전)
  function rise(oc, out, t, dur, type, f0, f1, g0, cut) {
    const o = oc.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = oc.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(g0, t + dur * 0.85); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    let n = o; if (cut) { const f = oc.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; o.connect(f); n = f; }
    n.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
  }
  // 화음 덩어리: 음마다 살짝 어긋난 두 겹 + 닫히는 저역 필터
  function pad(oc, out, t, dur, fs, type, g0, cut, att = 0.01) {
    const lp = oc.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.2; lp.frequency.setValueAtTime(cut, t); lp.frequency.exponentialRampToValueAtTime(cut * 0.35, t + dur);
    const g = oc.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(g0, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    lp.connect(g); g.connect(out);
    for (const f of fs) for (const dt of [-7, 7]) { const o = oc.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = dt; o.connect(lp); o.start(t); o.stop(t + dur + 0.02); }
  }
  // 계단 파형 (비트 깎기) — steps 가 작을수록 거칠게 · 0.5/steps 보다 작은 소리는 0 이 되므로 작은 신호는 pre 배로 키워 깎고 다시 줄임
  function crush(oc, out, steps, pre = 1) {
    const ws = oc.createWaveShaper(), n = 4096, c = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.round(x * steps) / steps; }
    ws.curve = c;
    if (pre === 1) { ws.connect(out); return ws; }
    const a = oc.createGain(), b = oc.createGain(); a.gain.value = pre; b.gain.value = 1 / pre; a.connect(ws); ws.connect(b); b.connect(out); return a;
  }
  // 비트 깎기를 원음과 나란히: 전체를 깎으면 작은 잔향 꼬리가 0 으로 잘려 소리가 뚝 끊김 → 원음(dry) + 깎은 소리(wet)
  function grit(oc, out, steps, dry, wet) {
    const i = oc.createGain(), d = oc.createGain(), w = oc.createGain(); d.gain.value = dry; w.gain.value = wet;
    i.connect(d); d.connect(out); i.connect(crush(oc, w, steps)); w.connect(out); return i;
  }
  // 떨림(진폭 변조): 들어온 소리를 rate Hz 로 depth 만큼 흔듦 (square = 끊김)
  function trem(oc, out, t, dur, rate, depth, type = 'sine') {
    const g = oc.createGain(); g.gain.value = 1 - depth / 2;   // 1-depth ~ 1 사이로 (부호가 뒤집히지 않게)
    const l = oc.createOscillator(); l.type = type; l.frequency.value = rate; const lg = oc.createGain(); lg.gain.value = depth / 2;
    l.connect(lg); lg.connect(g.gain); l.start(t); l.stop(t + dur + 0.05); g.connect(out); return g;
  }
  // 관 공명: 짧은 잡음을 되먹임 지연에 넣어 음높이 있는 울림 (되먹임 지연은 한 처리 단위 128샘플보다 짧을 수 없어 f ≤ 340Hz)
  function comb(oc, out, t, f, fb, dur, g0, bright = 1200) {
    const s = oc.createBufferSource(); s.buffer = S().oNoise(oc);
    const eg = oc.createGain(); eg.gain.setValueAtTime(0, t); eg.gain.linearRampToValueAtTime(g0, t + 0.001); eg.gain.exponentialRampToValueAtTime(0.0001, t + 0.015);
    const sum = oc.createGain(), d = oc.createDelay(0.1), lp = oc.createBiquadFilter(), fg = oc.createGain(), og = oc.createGain();
    d.delayTime.value = 1 / Math.min(340, f); lp.type = 'lowpass'; lp.Q.value = 0.5; lp.frequency.value = bright; fg.gain.value = Math.min(0.85, fb);   // Q 0.5 = 공진 봉우리 없음 · 되먹임이 1 을 넘으면 소리가 계속 커짐
    og.gain.setValueAtTime(1, t); og.gain.setTargetAtTime(0, t + dur * 0.6, dur * 0.12);
    s.connect(eg); eg.connect(sum); sum.connect(d); d.connect(lp); lp.connect(fg); fg.connect(sum); sum.connect(og); og.connect(out);
    s.start(t, Math.random()); s.stop(t + 0.03);
  }
  // nz 의 f1 을 0 으로 주면 주파수 고정 (01_audio.js nz 는 f1 로 지수 이동)
  const nz = (oc, out, t, dur, type, f0, f1, q, g0, att) => S().nz(oc, out, t, dur, type, f0, f1 || f0, q, g0, att), os = (...a) => S().os(...a), metal = (...a) => S().metal(...a);
  const ticks = (oc, out, t, n, span, f0, f1, g0) => { for (let i = 0; i < n; i++) nz(oc, out, t + Math.random() * span, 0.004 + Math.random() * 0.008, 'highpass', rnd(f0, f1), 0, 0.7, g0 * rnd(0.5, 1), 0.0003); };

  // ---------- 스킨별 총성 설계 ----------
  //  tw: 그 총 기본 총성 파라미터에 곱하는 값 (crack 크랙 · hp 크랙 대역 · boom 폭압 · lp 폭압 밝기 · body 중역 스냅 · drv 포화 · tail 꼬리 · er 반사)
  //  wrap: 총성 전체를 지나게 할 처리 (글리치 비트 깎기 등) · lay(oc, out, P, t, L): 고유 겹 — L = 꼬리 길이 배수(권총 0.55 ~ 대물 저격 2)
  //  n: 미리 듣기·도움말에 쓰는 소리 이름
  const D = {
    // ── 울트라레어 ──
    ember: { n: '용암 분출 · 불씨 탁탁', tw: { boom: 1.12, lp: 0.85, drv: 1.08, tail: 1.1 }, lay(oc, o, P, t, L) {   // 마그마 코어: 묵직한 용암 '훅' + 끓는 거품 + 튀는 불씨 + 치익
      nz(oc, o, t + 0.005, 0.35 * L, 'lowpass', 380, 140, 0.9, 0.5, 0.01); os(oc, o, t + 0.01, 0.18, 'sine', 140, 68, 0.22);
      ticks(oc, o, t + 0.03, 14, 0.5 * L, 2800, 6200, 0.3); nz(oc, o, t + 0.02, 0.5 * L, 'highpass', 5500, 7200, 0.6, 0.07, 0.03);
    } },
    flame: { n: '용의 포효 · 화염', tw: { boom: 1.08, body: 0.9, drv: 1.1 }, lay(oc, o, P, t, L) {   // 홍룡: 낮게 으르렁 + 불길이 훅 지나감
      const lp = oc.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100; lp.connect(o);
      fmo(oc, lp, t + 0.01, 0.34 * L, 96, 0.5, 2.6, 0.2, 52, 0.01); os(oc, lp, t + 0.01, 0.3 * L, 'sawtooth', 110, 58, 0.08);
      nz(oc, o, t + 0.01, 0.42 * L, 'bandpass', 720, 260, 0.8, 0.45, 0.04); nz(oc, o, t + 0.02, 0.25, 'highpass', 3800, 3000, 0.7, 0.06, 0.02);
    } },
    frost: { n: '얼음 금 · 크리스털 울림', tw: { hp: 1.12, body: 1.15, lp: 1.1, tail: 1.05 }, lay(oc, o, P, t, L) {   // 서리 결정 · 오로라 서리: 쩍 갈라지는 얼음 + 비정수배 크리스털 종 + 파편 딸랑
      for (let i = 0; i < 4; i++) nz(oc, o, t + i * 0.011, 0.02, 'bandpass', rnd(6000, 8500), 0, 6, 0.32, 0.0003);
      fmo(oc, o, t + 0.01, 0.7 * L, 2637, 3.5, 1.6, 0.11); fmo(oc, o, t + 0.03, 0.55 * L, 3951, 1.41, 0.9, 0.05);
      for (let i = 0; i < 7; i++) bell(oc, o, t + 0.05 + Math.random() * 0.35 * L, rnd(3000, 6500), 0.25, 0.028);
      nz(oc, o, t + 0.01, 0.3 * L, 'highpass', 7000, 8000, 0.6, 0.05, 0.02);
    } },
    spark: { n: '플라즈마 방전 · 지직', tw: { crack: 1.15, drv: 1.05 }, lay(oc, o, P, t, L) {   // 플라즈마: 방전 '퓽' + 비트 깎인 전기 웅 + 아크 탁탁 + 남는 이온 음
      os(oc, o, t, 0.07, 'square', 3600, 420, 0.12); os(oc, o, t + 0.005, 0.12, 'sawtooth', 1800, 160, 0.1);
      const cr = crush(oc, trem(oc, o, t, 0.25 * L, 55, 0.7), 5, 7); os(oc, cr, t + 0.01, 0.22 * L, 'sawtooth', 130, 105, 0.12);
      ticks(oc, o, t + 0.02, 8, 0.18 * L, 4000, 7000, 0.35); os(oc, o, t + 0.03, 0.3 * L, 'sine', 880, 850, 0.03);
    } },
    glitch: { n: '데이터 깨짐 · 끊김', tw: { body: 1.1, tail: 0.9 }, wrap: (oc, out) => grit(oc, out, 14, 0.8, 0.45), lay(oc, o, P, t, L) {   // 크림슨 글리치: 총성 전체가 비트 깎이고 crack 이 두세 번 끊겨 되풀이
      for (let i = 0; i < 3; i++) os(oc, o, t + 0.03 + i * 0.034, 0.03, 'square', rnd(900, 2500), rnd(300, 700), 0.1);
      os(oc, o, t + 0.01, 0.09, 'square', 2400, 120, 0.06);
      const st = trem(oc, o, t, 0.2, 38, 1, 'square'); nz(oc, st, t + 0.05, 0.12, 'bandpass', 3000, 1800, 4, 0.4, 0.002);
    } },
    void: { n: '빨려 드는 공허 · 낮은 울림', tw: { lp: 0.8, boom: 1.1, tail: 1.15 }, lay(oc, o, P, t, L) {   // 공허: 소리가 빨려 내려가며(높→낮) 깊은 저음 + 관 공명
      os(oc, o, t, 0.22 * L, 'sine', 700, 55, 0.28); os(oc, o, t + 0.01, 0.6 * L, 'sine', 62, 28, 0.42);
      nz(oc, o, t + 0.01, 0.5 * L, 'lowpass', 500, 120, 0.9, 0.32, 0.03); comb(oc, o, t + 0.004, 190, 0.9, 0.5 * L, 0.3, 1400);
      nz(oc, o, t + 0.01, 0.4 * L, 'bandpass', 1400, 220, 2, 0.45, 0.01);   // 높은 데서 낮게 쓸려 내려가는 '부웅' (휴대폰 스피커에서도 들리는 대역)
    } },
    storm: { n: '번개 · 천둥', tw: { crack: 1.25, hp: 1.1 }, lay(oc, o, P, t, L) {   // 뇌운 사수: 번개 '딱' + 굴러가는 천둥 + 전기 탁탁
      nz(oc, o, t, 0.025, 'highpass', 2500, 2500, 0.7, 0.6, 0.0002); os(oc, o, t, 0.05, 'square', 2800, 200, 0.08);
      const r = trem(oc, o, t, 1.2 * L, 7, 0.6); nz(oc, r, t + 0.03, 1.1 * L, 'lowpass', 180, 120, 0.7, 0.45, 0.05);
      os(oc, o, t + 0.02, 0.8 * L, 'sine', 58, 32, 0.22); ticks(oc, o, t + 0.02, 6, 0.3 * L, 4200, 7000, 0.3);
    } },
    molten: { n: '모루 쇳소리 · 증기', tw: { body: 0.85, boom: 1.1, th: 1.05 }, lay(oc, o, P, t, L) {   // 용광 심장: 모루를 친 쇳소리 + 쇳물 '훅' + 증기 치익
      S().modal(oc, o, t + 0.002, [[1180, 0.18, 1], [2950, 0.1, 0.6], [4630, 0.06, 0.4], [6310, 0.04, 0.25]], 0.09);
      nz(oc, o, t + 0.005, 0.2, 'lowpass', 600, 220, 0.9, 0.3, 0.005); nz(oc, o, t + 0.04, Math.max(0.3, 0.45 * L), 'highpass', 3400, 5200, 0.6, 0.1, 0.04);
    } },
    dusk: { n: '저녁 종소리 · 노을 바람', tw: { boom: 1.05, tail: 1.1 }, lay(oc, o, P, t, L) {   // AFTERGLOW: 따뜻한 종 두 음 + 저녁 바람
      bell(oc, o, t + 0.008, 784, 0.9 * L, 0.1); bell(oc, o, t + 0.022, 1175, 0.7 * L, 0.055);
      nz(oc, o, t + 0.02, 0.6 * L, 'bandpass', 520, 300, 0.7, 0.12, 0.08); os(oc, o, t + 0.02, 0.5, 'triangle', 196, 190, 0.04, 0.03);
    } },
    // ── 테스터 ──
    zero: { n: '디지털 확인음 · 재충전', tw: { hp: 1.08, body: 1.12 }, wrap: (oc, out) => grit(oc, out, 24, 0.85, 0.35), lay(oc, o, P, t, L) {   // ZERO PROTOCOL: 데이터 칩 '삑삑' + 빠른 디지털 하강 + 재충전 상승음
      os(oc, o, t + 0.012, 0.03, 'square', 1760, 1760, 0.07); os(oc, o, t + 0.045, 0.03, 'square', 2640, 2640, 0.06);
      os(oc, o, t, 0.04, 'square', 4200, 900, 0.06); rise(oc, o, t + 0.05, 0.22 * Math.min(L, 1.2), 'sine', 420, 1700, 0.05);
    } },
    chaos: { n: '불안정한 코어 · 지직 웅웅', tw: { drv: 1.25, boom: 1.12, body: 0.9 }, lay(oc, o, P, t, L) {   // CHAOS CORE: 일그러진 낮은 웅 + 제멋대로 튀는 전자음 + 흔들리는 울림
      const cr = crush(oc, o, 6, 4); os(oc, cr, t + 0.005, 0.3 * L, 'sawtooth', 140, 92, 0.2);
      for (let i = 0; i < 7; i++) os(oc, o, t + 0.02 + i * 0.035 + Math.random() * 0.02, 0.035, 'square', rnd(400, 2200), 200, 0.09);
      os(oc, trem(oc, o, t, 0.45, 13, 0.85), t + 0.01, 0.4 * L, 'sawtooth', 220, 180, 0.09);
    } },
    frontier: { n: '별자리 종 · 들판 바람', tw: { tail: 1.08, er: 1.1 }, lay(oc, o, P, t, L) {   // LAST FRONTIER: 맑은 별 종 화음이 멀리 메아리 + 들판 바람
      bell(oc, o, t + 0.01, 1568, 1.3, 0.065); bell(oc, o, t + 0.04, 2093, 1.1, 0.045); bell(oc, o, t + 0.08, 3136, 0.9, 0.03);
      bell(oc, o, t + 0.35 * L, 1568, 0.8, 0.022); nz(oc, o, t + 0.05, 1.0 * L, 'bandpass', 900, 600, 0.7, 0.06, 0.1);
    } },
    // ── 엡실론 ──
    celestial: { n: '천상의 화음 · 심판의 종', tw: { crack: 1.1, boom: 1.05, tail: 1.1 }, sec: 0.4, lay(oc, o, P, t, L) {   // CELESTIAL JUDGMENT: 심판의 종 + 합창 같은 장조 화음 + 위로 퍼지는 빛 + 하늘 천둥
      bell(oc, o, t + 0.006, 1047, 1.4, 0.11); pad(oc, o, t + 0.02, Math.min(2, 1.2 * L), [523, 659, 784, 1047], 'sawtooth', 0.035, 3200, 0.08);
      nz(oc, o, t + 0.03, 0.7 * L, 'highpass', 6000, 9000, 0.6, 0.06, 0.2); nz(oc, o, t + 0.04, 0.9 * L, 'lowpass', 200, 120, 0.7, 0.2, 0.04);
    } },
    divine: { n: '황금 울림 · 오버드라이브', tw: { hp: 1.08, body: 1.1 }, lay(oc, o, P, t, L) {   // DIVINE OVERDRIVE: 금빛 '팅' + 밝은 장조 찌르기 + 출력이 다시 차오르는 소리
      fmo(oc, o, t + 0.006, 0.45 * L, 2093, 2, 1.2, 0.17); fmo(oc, o, t + 0.012, 0.35 * L, 3136, 2, 0.8, 0.08); pad(oc, o, t + 0.01, 0.3 * L, [784, 988, 1175], 'sawtooth', 0.075, 5000, 0.005);
      rise(oc, o, t + 0.06, 0.2, 'sawtooth', 300, 1200, 0.06, 2600);
    } },
    infernal: { n: '지옥불 포효 · 불협 저음', tw: { drv: 1.2, boom: 1.15, lp: 0.85 }, lay(oc, o, P, t, L) {   // INFERNAL SOVEREIGN: 지옥불 훅 + 반음 어긋난 두 저음이 맥놀이로 으르렁 + 불똥
      nz(oc, o, t + 0.005, 0.55 * L, 'bandpass', 420, 220, 0.8, 0.5, 0.02);
      const lp = oc.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.connect(o);
      os(oc, lp, t + 0.01, 0.45 * L, 'sawtooth', 73, 62, 0.12); os(oc, lp, t + 0.01, 0.45 * L, 'sawtooth', 77.8, 66, 0.12);
      os(oc, o, t + 0.005, 0.5, 'sine', 55, 30, 0.28); ticks(oc, o, t + 0.04, 8, 0.4 * L, 2500, 5000, 0.25);
    } },
    voidr: { n: '낫 휘두름 · 망령의 속삭임', tw: { lp: 0.9, body: 0.95 }, lay(oc, o, P, t, L) {   // VOID REAPER: 낫이 '쉭' 베는 소리 + 칼날 울림 + 빨려 드는 음 + 맥놀이 속삭임
      nz(oc, o, t + 0.005, 0.18, 'bandpass', 4200, 900, 3, 0.7, 0.02); S().modal(oc, o, t + 0.02, [[3200, 0.12, 1], [4870, 0.07, 0.5], [6950, 0.04, 0.3]], 0.09);
      os(oc, o, t, 0.16, 'sine', 520, 70, 0.22); os(oc, o, t + 0.03, 0.55 * L, 'sine', 680, 600, 0.06, 0.05); os(oc, o, t + 0.03, 0.55 * L, 'sine', 694, 610, 0.06, 0.05);
    } },
    seraph: { n: '천사의 날개 · 맑은 맥놀이', tw: { hp: 1.1, body: 1.1, boom: 0.95 }, lay(oc, o, P, t, L) {   // PHANTOM SERAPH: 날갯짓 바람 + 살짝 어긋난 두 맑은 음(유령 같은 떨림) + 하늘 화음
      fmo(oc, o, t + 0.01, 0.6 * L, 1319, 1, 0.5, 0.055); fmo(oc, o, t + 0.01, 0.6 * L, 1323, 2, 0.4, 0.045);
      nz(oc, o, t + 0.005, 0.22, 'bandpass', 1200, 2600, 0.9, 0.2, 0.06); pad(oc, o, t + 0.02, 0.5 * L, [1319, 1661, 1976], 'triangle', 0.025, 4000, 0.04);
    } },
    apocalypse: { n: '기관 굉음 · 피스톤 · 사이렌', tw: { boom: 1.12, drv: 1.1, tail: 1.05 }, sec: 0.4, lay(oc, o, P, t, L) {   // APOCALYPSE ENGINE: 땅 울리는 기관 저음 + 피스톤 철컹 두 번 + 내려가는 사이렌 + 관 공명
      os(oc, o, t, 1.1, 'sine', 48, 24, 0.48); metal(oc, o, t + 0.06, [820, 1340, 2210], 0.12, 0.32); metal(oc, o, t + 0.14, [700, 1150, 1990], 0.1, 0.24);
      const lp = oc.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1200; lp.connect(o); os(oc, lp, t + 0.05, 0.9, 'sawtooth', 440, 110, 0.05, 0.05);
      comb(oc, o, t + 0.004, 74, 0.88, 1.0, 0.2, 700);
    } },
    dynasty: { n: '왕조의 징', tw: { tail: 1.05 }, sec: 0.5, lay(oc, o, P, t, L) {   // ETERNAL DYNASTY: 크게 울리는 징(낮은 비정수배 부분음이 천천히 사라짐) + 치는 순간
      S().modal(oc, o, t + 0.01, [[180, 0.9, 1], [261, 0.7, 0.7], [342, 0.55, 0.55], [497, 0.4, 0.4], [733, 0.3, 0.3], [1012, 0.2, 0.2]], 0.075);
      nz(oc, o, t + 0.005, 0.05, 'bandpass', 600, 500, 1, 0.3, 0.002); bell(oc, o, t + 0.25 * L, 1175, 0.6, 0.02);
    } },
    omega: { n: '충격파 파쇄 · 유리 깨짐', tw: { drv: 1.25, boom: 1.2, crack: 1.1 }, lay(oc, o, P, t, L) {   // OMEGA BREAKER: 비트 깎인 충격파 + 산산조각 유리 + 깊은 쿵
      nz(oc, crush(oc, o, 7, 1.6), t + 0.004, 0.25, 'lowpass', 1800, 200, 0.8, 0.5, 0.002);
      for (let i = 0; i < 10; i++) nz(oc, o, t + 0.02 + Math.random() * 0.25 * L, 0.03, 'bandpass', rnd(4000, 9000), 0, 8, 0.2, 0.0005);
      for (let i = 0; i < 4; i++) bell(oc, o, t + 0.04 + Math.random() * 0.3 * L, rnd(3500, 6000), 0.2, 0.02);
      os(oc, o, t + 0.005, 0.4, 'sine', 70, 30, 0.42);
    } },
    // ── EXCLUSIVE (크리스마스) ──
    xstar: { n: '별 반짝 · 썰매 방울', tw: { hp: 1.05 }, lay(oc, o, P, t, L) {   // TREETOP STAR: 반짝이는 별 종 + 썰매 방울 차르르
      bell(oc, o, t + 0.01, 2637, 0.6 * L, 0.065); bell(oc, o, t + 0.05, 3520, 0.5 * L, 0.045);
      for (let i = 0; i < 5; i++) metal(oc, o, t + 0.03 + i * 0.045 + Math.random() * 0.02, [rnd(5200, 5800), rnd(7100, 7800), 9400], 0.05, 0.12);
    } },
    xgift: { n: '선물 리본 팡 · 사탕 바삭', tw: { body: 1.05 }, lay(oc, o, P, t, L) {   // CANDY CANE: 리본 '퐁' + 사탕 깨물듯 바삭 + 오르골 한 음 + 방울
      os(oc, o, t + 0.008, 0.05, 'sine', 900, 300, 0.14); nz(oc, o, t + 0.008, 0.03, 'bandpass', 1500, 1200, 2, 0.28, 0.001);
      for (let i = 0; i < 6; i++) nz(oc, o, t + 0.02 + i * 0.02, 0.01, 'bandpass', rnd(2500, 5000), 0, 3, 0.2, 0.0005);
      bell(oc, o, t + 0.03, 1568, 0.4 * L, 0.05); metal(oc, o, t + 0.06, [5400, 7300, 9100], 0.06, 0.12);
    } },
    xsnow: { n: '성당 종 · 눈 내리는 고요', tw: { tail: 1.1 }, sec: 0.4, lay(oc, o, P, t, L) {   // WHITE CHRISTMAS: 단3도가 섞인 성당 종 + 메아리 + 눈 쌓이는 쉬익
      const CH = [[1, 1], [2, 0.5], [2.4, 0.45], [3, 0.3], [4.2, 0.18], [5.4, 0.1]];
      bell(oc, o, t + 0.01, 523, Math.min(2.2, 1.6 * L), 0.09, CH); bell(oc, o, t + 0.45 * L, 523, 1.0, 0.035, CH);
      nz(oc, o, t + 0.05, 1.0 * L, 'highpass', 3000, 2000, 0.5, 0.07, 0.15);
    } },
  };
  // ── 새해 「첫 해」 (울트라레어 1 · EXCLUSIVE 3) ──
  Object.assign(D, {
    nyfire: { n: '신기전 · 불꽃 탁탁', tw: { body: 1.05, tail: 1.05 }, lay(oc, o, P, t, L) {   // 불꽃놀이 밤하늘: 쉬익 오르는 심지 + 펑 + 잔불 탁탁
      nz(oc, o, t + 0.004, 0.12, 'bandpass', 1800, 4200, 3, 0.16, 0.01); os(oc, o, t + 0.02, 0.16, 'sine', 190, 70, 0.16); ticks(oc, o, t + 0.06, 12, 0.5 * L, 3200, 7600, 0.24); bell(oc, o, t + 0.03, 1760, 0.35 * L, 0.03);
    } },
    nysun: { n: '편경 · 아침 화음', tw: { hp: 1.06, tail: 1.1 }, lay(oc, o, P, t, L) {   // FIRST LIGHT: 편경(돌 경쇠)이 맑게 울리고 낮은 장조가 따뜻하게 받침
      const ST = [[1, 1], [2.52, 0.5], [4.6, 0.28], [7.1, 0.12]]; bell(oc, o, t + 0.008, 1175, 0.55 * L, 0.08, ST); bell(oc, o, t + 0.05, 1760, 0.45 * L, 0.05, ST); pad(oc, o, t + 0.02, 0.5 * L, [294, 440, 587], 'triangle', 0.06, 2600, 0.03); nz(oc, o, t + 0.03, 0.4 * L, 'highpass', 5200, 7400, 0.6, 0.05, 0.05);
    } },
    nyram: { n: '큰북 · 뿔나팔', tw: { boom: 1.12, body: 1.05, drv: 1.08 }, lay(oc, o, P, t, L) {   // RED RAM: 큰북이 둥 + 짧은 뿔나팔 + 불씨
      os(oc, o, t + 0.003, 0.34, 'sine', 128, 52, 0.42); nz(oc, o, t + 0.002, 0.05, 'bandpass', 620, 380, 1.2, 0.4, 0.001); fmo(oc, o, t + 0.02, 0.26 * L, 174, 1, 2.2, 0.13, 164, 0.02); ticks(oc, o, t + 0.05, 9, 0.4 * L, 2600, 5600, 0.2);
    } },
    nybell: { n: '범종 · 긴 맥놀이', tw: { tail: 1.14, boom: 1.05 }, sec: 0.6, lay(oc, o, P, t, L) {   // MIDNIGHT BELL: 낮은 범종이 맥놀이를 지으며 길게 (두 음이 살짝 어긋남)
      const CH = [[1, 1], [1.006, 0.8], [2.0, 0.4], [2.74, 0.34], [3.76, 0.2], [5.1, 0.1]]; bell(oc, o, t + 0.006, 165, Math.min(2.8, 1.9 * L), 0.16, CH); bell(oc, o, t + 0.01, 496, Math.min(1.8, 1.2 * L), 0.05, CH); nz(oc, o, t + 0.004, 0.05, 'bandpass', 900, 500, 1.4, 0.3, 0.001);
    } },
  });
  // 엡실론 EVENT HORIZON · 핵탄두 · SANTA'S DELIVERY 는 판처파우스트(로켓 발사음 Audio.rocket) — 총성이 아님

  // ---------- v30.7 UPGRADE 단계별 총성 ('u' + 종류 + 단계: uion0 ~ unight7) ----------
  //  LEVEL 0 은 기본 총성에 작은 표식 하나 → 단계마다 겹이 하나씩 늘고 → 초월(L6) 음색이 옮겨 감(ION·PRISM 밝게 · NIGHTFALL 어둡게) → 피날레(L7) 가장 큼
  //  음색은 그 스킨의 다른 효과음(01_audio.js upgFx)과 같은 집안: ION = 디지털 차임·충전·이온 방전(밝은 장조) ·
  //  PRISM = 크리스털 종(비정수배 FM)·유리 파편·굴절 · NIGHTFALL = 일그러진 저음·금속 공명·단2도 불협
  //  총은 스킨마다 하나라(ion = M416 · prism = AUG · night = 기관단총 VK9) 꼬리 길이 L 도 그 총 것 (VK9 는 짧게)
  //  v42.7 저격 둘: TIDE(Win94) = 물방울 · 물기둥 · 칼날 울림 · 뜯는 현 / ROSE(AWM) = 심장 박동 · 낮은 현 · 조종 · 꽃잎 스침 — 꼬리가 긴 총이라 울림을 길게
  const UP_GUN = { ion: 'm416', prism: 'aug', night: 'vk9', tide: 'win94', rose: 'awm' }, UP_NAME = { ion: 'ION SOVEREIGN', prism: 'PRISM VEIL', night: 'NIGHTFALL PROTOCOL', tide: 'ABYSS TIDE', rose: 'ROSE NOIR' };
  const UPN = {
    ion: ['잠든 코어 딸깍', '티타늄 울림', '코어 점등음', '이온 충전', '이온 방전', '완전 활성 화음', '특이점 방전', '소버린 레일 · 왕관의 화음'],
    prism: ['유리 결 딸깍', '크리스털 핑', '수정 종', '굴절 이중 종', '프리즘 화음', '빛 갈라짐', '유리 폭포', '프리즘 개화'],
    night: ['어두운 탄음', '그림자 쿵', '일그러진 저음', '금속 공명', '단2도 불협', '끊기는 신호', '어둠의 장막', '종말의 밤'],
    tide: ['젖은 탄음', '물방울 튐', '접쇠 울림', '물기둥', '뜯는 현', '되밀리는 파도', '심해의 울림', '용오름'],
    rose: ['벨벳 탄음', '가시 튕김', '심장 한 번', '낮은 현', '두 번 뛰는 심장', '장미의 화음', '한밤의 조종', '검은 정원'],
  };
  // 음높이 옮김: 크랙·폭압·스냅·킥 주파수를 함께 (초월부터 — 예전 재생 속도 바꾸기를 미리 렌더에 담음)
  const shift = (f, ex) => Object.assign({ hp: f, lo: f, body: f, tf: f, te: f, lp: f }, ex);
  const UPL = {
    ion(oc, o, t, L, lv) {
      nz(oc, o, t, 0.01, 'highpass', 7200, 0, 0.7, 0.12 + lv * 0.02, 0.0002); os(oc, o, t + 0.002, 0.014, 'square', 2400, 1700, 0.025);   // L0 잠든 코어: 아주 짧은 전기 '틱'
      if (lv >= 1) metal(oc, o, t + 0.004, [2350, 3720, 5110], 0.08 + lv * 0.01, 0.12);   // 티타늄 패널 울림
      if (lv >= 2) { fmo(oc, o, t + 0.008, 0.18 * L, 2637, 2, 1, 0.09); os(oc, o, t + 0.004, 0.09, 'sine', 170, 60, 0.12); }   // 코어 점등 차임 + 낮은 '툼'
      if (lv >= 3) rise(oc, o, t + 0.05, 0.16, 'sine', 600, 2400, 0.06);   // 셀 재충전
      if (lv >= 4) { os(oc, o, t, 0.06, 'square', 3600, 500, 0.1); ticks(oc, o, t + 0.01, 5 + lv, 0.12 * L, 4500, 7500, 0.26); fmo(oc, o, t + 0.012, 0.22 * L, 2093, 2, 0.9, 0.05); }   // 이온 방전 + 두 음 차임
      if (lv >= 5) { pad(oc, o, t + 0.01, 0.3 * L, [1047, 1319, 1568], 'sawtooth', 0.045, 4200, 0.004); comb(oc, o, t + 0.003, 330, 0.8, 0.3 * L, 0.16, 2400); }   // 장조 화음 + 레일 공명
      if (lv >= 6) { nz(oc, o, t, 0.08, 'bandpass', 7000, 1800, 2, 0.3, 0.001); os(oc, o, t + 0.006, 0.28 * L, 'sine', 95, 34, 0.26); fmo(oc, o, t + 0.01, 0.4 * L, 3136, 2, 1.4, 0.07); }   // 특이점: 플라즈마 '퓽' + 깊은 낙하 + 높은 차임
      if (lv >= 7) {   // 소버린: 레일 크랙 + 왕관 상승 아르페지오 + 낮은 울림 + 남는 화음
        nz(oc, o, t, 0.018, 'highpass', 5200, 0, 0.7, 0.45, 0.0002); [2093, 2637, 3136, 4186].forEach((f, i) => fmo(oc, o, t + 0.03 + i * 0.028, 0.32, f, 2, 0.8, 0.032));
        nz(oc, o, t + 0.03, 0.6 * L, 'lowpass', 220, 120, 0.7, 0.22, 0.03); pad(oc, o, t + 0.12, 0.7 * L, [1047, 1568, 2093], 'triangle', 0.035, 5000, 0.03);
      }
    },
    prism(oc, o, t, L, lv) {
      nz(oc, o, t + 0.002, 0.02, 'bandpass', 7600, 0, 4, 0.32 + lv * 0.03, 0.0003);   // L0 유리 결 '틱'
      if (lv >= 1) fmo(oc, o, t + 0.006, 0.14 + lv * 0.02, 2637, 3.5, 0.8, 0.05);   // 크리스털 핑
      if (lv >= 2) { bell(oc, o, t + 0.008, 1760, 0.4 * L, 0.03); nz(oc, o, t + 0.01, 0.22 * L, 'highpass', 8000, 0, 0.6, 0.04, 0.02); }   // 수정 종 + 반짝임
      if (lv >= 3) { bell(oc, o, t + 0.022, 2637, 0.4 * L, 0.035); for (let i = 0; i < 3; i++) nz(oc, o, t + 0.02 + Math.random() * 0.1, 0.02, 'bandpass', rnd(4500, 8000), 0, 6, 0.3, 0.0004); }   // 5도 위 둘째 종 + 파편
      if (lv >= 4) { pad(oc, o, t + 0.01, 0.35 * L, [1319, 1661, 1976], 'triangle', 0.045, 6000, 0.006); for (let i = 0; i < 4; i++) nz(oc, o, t + 0.04 + Math.random() * 0.15 * L, 0.02, 'bandpass', rnd(5000, 9000), 0, 8, 0.14, 0.0004); }   // 프리즘 화음 + 파편
      if (lv >= 5) { fmo(oc, o, t + 0.012, 0.5 * L, 3951, 1.41, 0.9, 0.05); fmo(oc, o, t + 0.012, 0.5 * L, 3965, 1.41, 0.9, 0.05); nz(oc, o, t + 0.03, 0.4 * L, 'highpass', 9000, 6000, 0.6, 0.05, 0.05); }   // 빛 갈라짐: 살짝 어긋난 두 고음의 반짝 떨림
      if (lv >= 6) { for (let i = 0; i < 10; i++) nz(oc, o, t + 0.02 + Math.random() * 0.3 * L, 0.03, 'bandpass', rnd(4000, 9000), 0, 8, 0.18, 0.0005); for (let i = 0; i < 4; i++) bell(oc, o, t + 0.05 + Math.random() * 0.3 * L, rnd(3000, 6000), 0.25, 0.022); }   // 유리 폭포
      if (lv >= 7) { [659, 988, 1319].forEach((f) => fmo(oc, o, t + 0.02, 1.0, f, 3.5, 2, 0.03)); [1319, 1661, 1976, 2637, 3322, 3951].forEach((f, i) => bell(oc, o, t + 0.04 + i * 0.025, f, 0.5, 0.024)); }   // 프리즘 개화: 큰 수정 화음 + 위로 오르는 하프
    },
    night(oc, o, t, L, lv) {
      nz(oc, o, t + 0.002, 0.06, 'lowpass', 700, 300, 0.8, 0.2 + lv * 0.01, 0.001); os(oc, o, t + 0.002, 0.06, 'sine', 160, 70, 0.1);   // L0 어두운 '툭' (낮게 깎인 탄음)
      if (lv >= 1) { os(oc, o, t + 0.004, 0.14, 'sine', 140, 55, 0.2); nz(oc, o, t + 0.004, 0.1, 'bandpass', 340, 260, 1.2, 0.45, 0.002); }   // 그림자 쿵 (휴대폰에서도 들리는 300Hz 몸통)
      if (lv >= 2) { const lp = oc.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; lp.connect(o); os(oc, crush(oc, lp, 6, 4), t + 0.004, 0.13, 'sawtooth', 150, 60, 0.26); }   // 일그러진 저음 (깎인 배음이 위로)
      if (lv >= 3) comb(oc, o, t + 0.003, 147, 0.86, 0.28, 0.28, 1600);   // 금속 공명
      if (lv >= 4) for (const f of [233, 247, 466, 494]) os(oc, o, t + 0.01, 0.3, 'triangle', f, f * 0.99, f > 300 ? 0.035 : 0.045, 0.01);   // 단2도 불협 맥놀이 (한 옥타브 위도 — 휴대폰)
      if (lv >= 5) { const tr = trem(oc, o, t, 0.16, 42, 1, 'square'); nz(oc, tr, t + 0.03, 0.12, 'bandpass', 2400, 1400, 2, 0.6, 0.002); os(oc, tr, t + 0.03, 0.12, 'square', 880, 620, 0.03); }   // 끊기는 신호
      if (lv >= 6) { os(oc, o, t + 0.004, 0.35, 'sine', 58, 26, 0.34); nz(oc, o, t + 0.01, 0.3, 'bandpass', 520, 200, 0.9, 0.45, 0.01); }   // 어둠의 장막: 무거운 저음 + 검은 '훅'
      if (lv >= 7) {   // 종말의 밤: 그림자 메아리 두 번 + 내려가는 사이렌 + 쇠 울림
        for (const [dt, g] of [[0.085, 0.3], [0.17, 0.18]]) { nz(oc, o, t + dt, 0.05, 'lowpass', 900, 400, 0.8, g, 0.001); os(oc, o, t + dt, 0.07, 'sine', 110, 50, g * 0.6); }
        const lp = oc.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1000; lp.connect(o); os(oc, lp, t + 0.03, 0.45, 'sawtooth', 330, 110, 0.05, 0.03); fmo(oc, o, t + 0.005, 0.3, 220, 1.41, 4, 0.035);
      }
    },
  };
  // v42.7 저격 스킨 둘 (총 꼬리가 길어 L 이 1 을 넘음 — AWM ≈ 1.36 · Win94 ≈ 0.9)
  const drop = (oc, o, t, f, g) => { os(oc, o, t, 0.05, 'sine', f, f * 2.5, g); os(oc, o, t + 0.028, 0.045, 'sine', f * 1.7, f * 3, g * 0.5); };
  const pluckO = (oc, o, t, f, d, g) => { fmo(oc, o, t, d, f, 1, 2.4, g); fmo(oc, o, t, d * 0.45, f * 2.01, 1.5, 1, g * 0.35); };
  UPL.tide = (oc, o, t, L, lv) => {
    nz(oc, o, t + 0.002, 0.05, 'bandpass', 2600, 900, 1, 0.22 + lv * 0.015, 0.001);   // L0 젖은 '촤'
    if (lv >= 1) for (let i = 0; i < 2 + lv; i++) drop(oc, o, t + 0.05 + Math.random() * 0.3 * L, rnd(420, 1100), 0.05);   // 물방울
    if (lv >= 2) metal(oc, o, t + 0.004, [1180, 2140, 3310], 0.14 + lv * 0.012, 0.13);   // 접쇠 칼날 울림
    if (lv >= 3) { nz(oc, o, t + 0.02, 0.42 * L, 'bandpass', 1900, 380, 0.8, 0.3, 0.02); os(oc, o, t + 0.004, 0.2, 'sine', 150, 52, 0.18); }   // 물기둥이 솟았다 떨어짐
    if (lv >= 4) { pluckO(oc, o, t + 0.015, 587, 0.5 * L, 0.055); pluckO(oc, o, t + 0.05, 880, 0.5 * L, 0.04); }   // 뜯는 현 두 음
    if (lv >= 5) { nz(oc, o, t + 0.18 * L, 0.6 * L, 'lowpass', 500, 1500, 0.8, 0.13, 0.25); comb(oc, o, t + 0.004, 147, 0.82, 0.5 * L, 0.2, 1500); }   // 되밀리는 파도 + 관 속 물울림
    if (lv >= 6) { os(oc, o, t + 0.004, 0.75 * L, 'sine', 74, 30, 0.34); nz(oc, o, t + 0.01, 0.5 * L, 'lowpass', 420, 160, 0.9, 0.4, 0.008); fmo(oc, o, t + 0.012, 0.8 * L, 1175, 1.41, 1.2, 0.04); }   // 심해의 울림
    if (lv >= 7) { [294, 440, 587, 880, 1175].forEach((f, i) => pluckO(oc, o, t + 0.05 + i * 0.045, f, 0.9, 0.036)); const lp = oc.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(o); os(oc, lp, t + 0.06, 0.9, 'sawtooth', 98, 58, 0.07, 0.08); for (let i = 0; i < 9; i++) drop(oc, o, t + 0.25 + Math.random() * 0.8, rnd(380, 1300), 0.04); }   // 용오름: 오르는 현 + 낮은 포효 + 쏟아지는 물
  };
  UPL.rose = (oc, o, t, L, lv) => {
    const bt = (at, g) => { os(oc, o, at, 0.15, 'sine', 96, 44, g); nz(oc, o, at, 0.05, 'lowpass', 300, 160, 0.8, g * 0.8, 0.001); };
    nz(oc, o, t + 0.002, 0.07, 'lowpass', 900, 380, 0.8, 0.2 + lv * 0.012, 0.001);   // L0 벨벳처럼 눌린 탄음
    if (lv >= 1) fmo(oc, o, t + 0.004, 0.09, 1480, 2, 2.2, 0.06);   // 가시 튕김
    if (lv >= 2) bt(t + 0.26, 0.22 + lv * 0.01);   // 심장 한 번
    if (lv >= 3) pad(oc, o, t + 0.02, 0.7 * L, [147, 220], 'sawtooth', 0.05, 1500, 0.03);   // 낮은 현
    if (lv >= 4) { bt(t + 0.43, 0.17); for (let i = 0; i < 5; i++) nz(oc, o, t + 0.08 + Math.random() * 0.4 * L, 0.05, 'highpass', rnd(4200, 7000), 0, 0.7, 0.07, 0.004); }   // 두 번째 박동 + 꽃잎 스침
    if (lv >= 5) { pad(oc, o, t + 0.03, 0.8 * L, [294, 349, 440], 'triangle', 0.05, 3200, 0.02); fmo(oc, o, t + 0.01, 0.6 * L, 880, 2, 1.4, 0.035); }   // 단조 화음
    if (lv >= 6) { bell(oc, o, t + 0.012, 147, 1.5 * L, 0.13); fmo(oc, o, t + 0.012, 1.1 * L, 294, 3.5, 1.8, 0.045); os(oc, o, t + 0.004, 0.6, 'sine', 62, 28, 0.3); }   // 한밤의 조종
    if (lv >= 7) { pad(oc, o, t + 0.08, 1.2, [147, 220, 294, 349], 'sawtooth', 0.05, 1900, 0.12); bell(oc, o, t + 0.5, 220, 1.2, 0.07); [587, 698, 880].forEach((f, i) => fmo(oc, o, t + 0.06 + i * 0.05, 0.8, f, 2, 1.6, 0.03)); for (let i = 0; i < 9; i++) nz(oc, o, t + 0.2 + Math.random() * 0.9, 0.06, 'highpass', rnd(3800, 7000), 0, 0.7, 0.06, 0.006); }   // 검은 정원: 합창 같은 현 + 두 번째 종 + 흩날리는 꽃잎
  };
  const UPTW = {
    tide: (lv) => (lv >= 7 ? shift(0.94, { tail: 1.3, er: 1.2, boom: 1.12 }) : lv >= 6 ? shift(0.95, { tail: 1.2, boom: 1.08 }) : { tail: 1 + lv * 0.025, body: 1 + lv * 0.012, boom: 1 + lv * 0.012 }),
    rose: (lv) => (lv >= 7 ? shift(0.9, { drv: 1.12, boom: 1.12, tail: 1.2 }) : lv >= 6 ? shift(0.92, { drv: 1.08, boom: 1.08, tail: 1.12 }) : { lp: 0.98 - lv * 0.01, boom: 1 + lv * 0.014, drv: 1 + lv * 0.012 }),
    ion: (lv) => (lv >= 7 ? shift(1.1, { crack: 1.2, boom: 1.08, drv: 1.08 }) : lv >= 6 ? shift(1.08, { crack: 1.12, tail: 0.95 }) : { hp: 1 + lv * 0.01, body: 1 + lv * 0.015, crack: 1 + lv * 0.02 }),
    prism: (lv) => (lv >= 7 ? shift(1.06, { tail: 1.15, er: 1.1 }) : lv >= 6 ? shift(1.05, { tail: 1.1 }) : { hp: 1 + lv * 0.012, body: 1 + lv * 0.02, lp: 1 + lv * 0.01 }),
    night: (lv) => (lv >= 7 ? shift(0.85, { drv: 1.2, boom: 1.12, tail: 1.15 }) : lv >= 6 ? shift(0.88, { drv: 1.15, tail: 1.1 }) : { lp: 0.95 - lv * 0.015, drv: 1 + lv * 0.02, boom: 1 + lv * 0.015 }),
  };
  const UPK = new Set();
  for (const k in UPL) for (let lv = 0; lv <= 7; lv++) {
    const id = 'u' + k + lv; UPK.add(id);
    D[id] = { n: `${UP_NAME[k]} LEVEL ${lv} · ${UPN[k][lv]}`, up: { k, lv }, tw: UPTW[k](lv), sec: lv >= 7 ? 0.4 : lv >= 6 ? 0.2 : 0,
      wrap: k === 'night' && lv >= 6 ? (oc, out) => grit(oc, out, 16, 0.85, 0.3) : null, lay: (oc, o, P, t, L) => UPL[k](oc, o, t, L, lv) };
  }
  const upKind = (k, lv) => { const id = 'u' + k + clamp(lv | 0, 0, 7); return D[id] ? id : null; };
  const isUp = (kind) => UPK.has(kind);

  // ---------- 버퍼 (Audio 뱅크에 'sk_종류_총' 이름으로) ----------
  const st = {};   // key → 0 대기 · 1 만드는 중 · 2 하나 됨 · 3 둘 다 됨
  const q = [], waiters = {}, used = {};
  let busy = false;
  const CAP = 14;   // 동시에 들고 있는 조합 수 — 넘으면 가장 오래 안 쓴 것을 버림 (버퍼 하나 ≈ 1.3MB)
  const gunOf = (gun) => { const G = S().GUN; return G[gun] ? gun : (S().CLS_ID[gun] || 'm416'); };
  const key = (kind, gun) => 'sk_' + kind + '_' + gunOf(gun);
  const has = (kind) => !!D[kind];
  function graph(kind, gun) {
    const d = D[kind], P0 = S().GUN[gunOf(gun)], P = Object.assign({}, P0);
    for (const k in d.tw || {}) P[k] = P0[k] * d.tw[k];
    const L = Math.min(2, Math.max(0.55, P0.tail / 1.1));
    return { sec: (P0.sec || 1.5) + (d.sec || 0), loud: P0.loud || 1.15, fn: (oc, out) => { const o = d.wrap ? d.wrap(oc, out) : out; S().shotGraph(P)(oc, o); d.lay(oc, o, P, 0.004, L); } };
  }
  function want(kind, gun, first) {
    if (!D[kind] || !S()) return;
    const k = key(kind, gun); if (st[k] !== undefined) return; st[k] = 0;
    if (first) q.unshift([kind, gun, k, 0]); else q.push([kind, gun, k, 0]);
    pump();
  }
  // 끝 60ms 를 줄여 버퍼 끝에서 '틱' 하지 않게 (긴 종소리가 아직 남아 있을 때)
  function fadeEnd(b) { const n = Math.min(b.length, Math.floor(b.sampleRate * 0.06)); for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[b.length - n + i] *= 1 - (i + 1) / n; } return b; }
  function evict(keep) {
    const bank = S().bank, ks = Object.keys(st).filter((k) => st[k] >= 2 && k !== keep);
    while (ks.length + 1 > CAP) { ks.sort((a, b) => (used[a] || 0) - (used[b] || 0)); const k = ks.shift(); delete bank[k]; delete st[k]; delete v2[k]; }
  }
  const done = (k, r) => { (waiters[k] || []).forEach((f) => f(r)); delete waiters[k]; };
  async function pump() {
    if (busy || !q.length || !Audio.ready) return; busy = true;
    while (q.length) {
      const [kind, gun, k, v] = q.shift(); if (st[k] === undefined) continue;   // 그 사이 버려짐
      st[k] = Math.max(st[k], 1);
      try {
        const g = graph(kind, gun), b = fadeEnd(await S().render(g.sec, g.fn, 0.95, g.loud)), bank = S().bank;
        if (st[k] === undefined) continue;
        (bank[k] || (bank[k] = [])).push(b); st[k] = v ? 3 : 2;
        if (!v) { used[k] = performance.now(); evict(k); done(k, k); }
      } catch (e) { console.warn('스킨 총성 렌더 실패', k, e); if (!v) { delete st[k]; done(k, null); } }   // 다음에 다시 시도 · 기다리던 미리 듣기는 끝냄
    }
    busy = false;
  }
  // 쏠 때: 준비된 버퍼 이름 또는 null(그때는 만들기를 부탁 — 이번 발은 기본 총성)
  //  own: 내 총이면 두 번째 변형도 만듦(줄 맨 뒤 · 연사가 덜 기계적으로 들림) — 봇·다른 사람 총은 하나만 (메모리 절약)
  //  (미리 듣기는 경기 밖이라 두 번째 변형 없음)
  const v2 = {};
  function buf(kind, gun, own) {
    if (!D[kind] || !S()) return null;
    const k = key(kind, gun); used[k] = performance.now();
    if (st[k] >= 2) { if (own && !v2[k] && typeof G !== 'undefined' && G.state === 'play') { v2[k] = 1; q.push([kind, gun, k, 1]); pump(); } return k; }
    if (st[k] === undefined) want(kind, gun, true);
    else { if (own && st[k] === 0) { const i = q.findIndex((x) => x[2] === k && !x[3]); if (i > 0) q.unshift(q.splice(i, 1)[0]); } pump(); }   // 내 총은 봇 스킨보다 먼저
    return null;
  }
  function ready(kind, gun) {
    const k = key(kind, gun); used[k] = performance.now(); if (st[k] >= 2) return Promise.resolve(k);
    return new Promise((res) => { (waiters[k] || (waiters[k] = [])).push(res); if (st[k] === 0) { const i = q.findIndex((x) => x[2] === k && !x[3]); if (i > 0) q.unshift(q.splice(i, 1)[0]); } want(kind, gun, true); pump(); });
  }
  // 이 스킨 정의가 전용 총성을 쓰는가 → 종류 이름 (v30.7 UPGRADE 는 그 외형 단계의 총성 — 장착 id 가 고른 외형 단계 `_lN`)
  const kindOf = (d) => (!d ? null : d.upg ? upKind(d.upg.kind, d.upg.lv) : d.fx && D[d.fx.kind] ? d.fx.kind : null);
  // UPGRADE 단계 총성이 이미 만들어졌는가 (01_audio.js upgFx 'shot' — 만들어졌으면 예전 실시간 얹는 소리는 건너뜀: Audio.gunshot 이 그 버퍼를 냄)
  const upOk = (k, lv) => { const id = upKind(k, lv); return !!id && st[key(id, UP_GUN[k])] >= 2; };
  // 총 모델(그룹)에서
  const of = (g) => { const I = g && g.userData && g.userData.skin; return I ? kindOf(I.d) : null; };
  // 캐릭터의 장착 스킨에서 (06_combat.js · 10_net.js 가 Audio.gunshot 에 넘김) — 총 모델은 1인칭 몸 · 멀어서 숨긴 봇이면 없으므로(gunObj → null) 장착 목록(glook)을 먼저
  const ofChar = (c, gun, g) => { const id = c && c.skinOf ? c.skinOf(gun) : null; return id ? kindOf(GSKINS[id]) : of(g); };
  // 경기에서 스킨 총이 만들어질 때 미리 만들어 둠 (05_models_gskin.js apply) — 로비 썸네일·진열대는 건너뜀
  function warm(d) { const k = kindOf(d); if (k && typeof G !== 'undefined' && (G.state === 'play' || G.state === 'loading')) want(k, d.gun, false); }

  // ---------- 미리 듣기 (창고 · 상점 · UPGRADE LAB) ----------
  //  연발 총은 그 총 연사 간격으로 3발, 단발·볼트·펌프는 1발
  //  UPGRADE 카드(기본 id = LEVEL 0): 가진 스킨이면 지금 고른 외형 단계의 총성 · 아니면 LEVEL 0 · exact = 그 id 의 단계 그대로 (LAB 에서 보는 단계)
  let pvT = 0;
  const cardKind = (d, exact) => (d && d.upg && !exact && !d.upg.lv && typeof Upg !== 'undefined' && Upg.owned(d.upg.base) ? upKind(d.upg.kind, Upg.selected(d.upg.base)) : kindOf(d));
  function canPreview(id) { const d = typeof GSKINS !== 'undefined' && GSKINS[id]; return !!(d && kindOf(d)); }
  async function preview(id, exact) {
    const d = GSKINS[id]; if (!d || performance.now() - pvT < 350) return; pvT = performance.now();
    Audio.init(); if (!Audio.ready) return;
    const it = ITEMS[d.gun] || {}, auto = (it.modes || []).includes('auto'), gap = 60 / (it.rpm || 600), n = auto ? 3 : 1;
    const kind = cardKind(d, exact); if (!kind || !(await ready(kind, d.gun))) return;   // 렌더 실패
    // 총성은 오디오 시계로 간격을 맞춤(at) — 타이머는 백그라운드·느린 기기에서 밀림
    for (let i = 0; i < n; i++) Audio.gunshot(null, d.gun, true, false, null, kind, i * gap);
  }
  // 카드에 붙이는 작은 '총소리 듣기' 단추 (버튼 안에도 들어가게 span role=button)
  function btn(id) {
    if (!canPreview(id)) return null;
    const d = GSKINS[id], k = cardKind(d), b = document.createElement('span');
    b.className = 'gsnd-btn'; b.setAttribute('role', 'button'); b.tabIndex = 0; b.textContent = '🔊';
    b.title = `전용 총성 듣기 — ${D[k].n}` + (d.upg ? ' (단계마다 바뀜)' : '');
    b.setAttribute('aria-label', b.title);
    const go = (e) => { e.stopPropagation(); e.preventDefault(); b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); preview(id); };
    b.addEventListener('click', go); b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') go(e); });
    return b;
  }
  return { has, of, ofChar, buf, want, warm, ready, preview, canPreview, btn, kindOf, upKind, isUp, upOk, upName: (k, lv) => (UPN[k] ? UPN[k][clamp(lv | 0, 0, 7)] : ''), name: (k) => (D[k] ? D[k].n : ''), _graph: graph, _def: (k) => D[k], get kinds() { return Object.keys(D); }, get state() { return Object.assign({}, st); } };
})();
Audio.gsnd = GunSnd;   // 콘솔·시험용 (__LD.Audio.gsnd) — 게임 코드는 GunSnd 를 직접 씀
