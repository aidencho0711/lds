// ============================================================
// 01_audio_lobby.js — v42.11 로비 배경 음악 「첫눈 마을」 (외부 음원 없음 · 전부 합성 · 이 게임을 위해 새로 지은 곡)
//  · 눈 내리는 아늑한 마을 분위기 — 3/4 왈츠 · 84 BPM · F 장조 · 32마디(약 69초)를 끝없이 되풀이
//    A(8마디) → A'(8) → B(8, 썰매 방울이 들어옴) → A'(8, 글로켄슈필이 한 옥타브 위로 겹침)
//  · 악기: 오르골(선율) · 피치카토 베이스(첫 박) · 하프 같은 화음 '짝짝'(둘째 · 셋째 박) · 따뜻한 패드(마디마다) · 썰매 방울 · 글로켄슈필 · 잔향
//  · 마디 하나를 시작 1.2초 전에 통째로 예약 → 창이 숨어 타이머가 1초씩 늦어도 끊기지 않음 · 한참 숨었다 돌아오면 밀린 마디는 건너뜀
//  · Audio.music(true/false) 가 켜고 끔 (01_audio.js) · 크기는 설정 「배경음」(musicBus) · Audio._lobby.preview(초) 는 테스트용 미리 듣기 (OfflineAudioContext)
// ============================================================
const LobbyMus = (() => {
  const NF = (n) => 440 * Math.pow(2, (n - 69) / 12);   // MIDI 번호 → 주파수
  const BEAT = 60 / 84, BAR = BEAT * 3;
  // 화음: [베이스 음, 짝짝 · 패드 화음] — F 장조
  const CH = {
    F: [41, [53, 57, 60]], FC: [36, [53, 57, 60]], FA: [45, [53, 57, 60]], Am: [45, [57, 60, 64]], AmE: [40, [57, 60, 64]], Dm: [38, [50, 53, 57]],
    Bb: [46, [50, 53, 58]], Gm: [43, [50, 55, 58]], Gm7: [43, [53, 58, 62]], C: [48, [52, 55, 60]], C7: [48, [52, 55, 58]],
  };
  // 마디: [화음, 선율 [[음, 박], ...]] — 한 마디 = 3박
  const A = [
    ['F', [[69, 1], [72, 1], [77, 1]]], ['AmE', [[76, 2], [74, 1]]], ['Dm', [[72, 1], [74, 0.5], [72, 0.5], [69, 1]]], ['FC', [[72, 3]]],
    ['Bb', [[74, 1], [77, 1], [74, 1]]], ['FA', [[72, 2], [69, 1]]], ['Gm7', [[70, 1], [69, 1], [67, 1]]], ['C7', [[67, 1.5], [69, 0.5], [70, 1]]],
  ];
  const A2 = [
    ['F', [[69, 1], [72, 1], [77, 1]]], ['Am', [[76, 1], [79, 1], [76, 1]]], ['Dm', [[77, 2], [74, 1]]], ['Bb', [[74, 1], [72, 1], [70, 1]]],
    ['Gm', [[70, 1], [74, 1], [79, 1]]], ['C', [[76, 1.5], [74, 0.5], [72, 1]]], ['F', [[69, 1], [72, 1], [81, 1]]], ['F', [[77, 3]]],
  ];
  const B = [
    ['Bb', [[74, 1.5], [72, 0.5], [70, 1]]], ['C', [[72, 1.5], [70, 0.5], [67, 1]]], ['Am', [[69, 1], [72, 1], [76, 1]]], ['Dm', [[74, 3]]],
    ['Gm', [[70, 1], [74, 1], [77, 1]]], ['C', [[76, 1.5], [77, 0.5], [79, 1]]], ['F', [[81, 2], [77, 1]]], ['C7', [[76, 1], [72, 1], [70, 1]]],
  ];
  const SONG = [...A.map((m) => [...m, 0]), ...A2.map((m) => [...m, 0]), ...B.map((m) => [...m, 1]), ...A2.map((m) => [...m, 2])];   // 셋째 값: 0 기본 · 1 방울 · 2 방울 + 글로켄

  // 악기 묶음 (오디오 컨텍스트 하나에 한 벌): 악기마다 버스 → (좌우 자리) → 출력 + 잔향 보내기
  function rig(ctx, dest) {
    const sr = ctx.sampleRate, out = ctx.createGain(); out.connect(dest);
    const lite = Audio.lite, nc = lite ? 1 : 2, ir = ctx.createBuffer(nc, Math.floor(sr * (lite ? 1.1 : 2.0)), sr);   // 잔향: 부드럽게 퍼지는 2초 꼬리 (좌우 따로)
    for (let c = 0; c < nc; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < d.length; i++) { lp = lp * 0.7 + (Math.random() * 2 - 1) * 0.3; d[i] = lp * Math.exp(-i / sr * 2.6) * Math.min(1, i / (sr * 0.012)); } }
    const verb = ctx.createConvolver(); verb.buffer = ir; if (lite) { verb.channelCount = 1; verb.channelCountMode = 'explicit'; } const wet = ctx.createGain(); wet.gain.value = 0.5; verb.connect(wet); wet.connect(out);
    const nz = ctx.createBuffer(1, sr, sr); { const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const bus = (rv, pan) => {
      const b = ctx.createGain(); let n = b;
      if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; b.connect(p); n = p; }
      n.connect(out); const s = ctx.createGain(); s.gain.value = rv; n.connect(s); s.connect(verb); return b;
    };
    return { ctx, out, nz, mel: bus(0.35, 0.08), glk: bus(0.5, -0.25), bass: bus(0.08, 0), stab: bus(0.25, -0.12), pad: bus(0.4, 0), bell: bus(0.3, 0.3) };
  }
  // 울림 하나: 배음마다 [배수, 크기, 길이] 사인 → 바로 솟고 길게 사라짐 (오르골 · 글로켄)
  function ring(R, dest, t, f, v, parts) {
    const { ctx } = R;
    for (const [r, a, d] of parts) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * r;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0005, t + d);
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + 0.02);
    }
  }
  const BOX = [[1, 1, 1.6], [2, 0.2, 0.55], [3.01, 0.08, 0.3]];   // 오르골: 맑은 바탕음 + 빨리 사라지는 쇠 빗살 배음
  const GLK = [[1, 1, 1.2], [2.76, 0.4, 0.4]];                    // 글로켄슈필: 쇠막대의 어긋난 배음
  // 피치카토 베이스: 삼각파 + 한 옥타브 위 사인(휴대폰 스피커에서도 들리게) · 닫히는 저역 통과
  function bass(R, t, n, v) {
    const { ctx } = R, f = NF(n), o = ctx.createOscillator(), s = ctx.createOscillator(), sg = ctx.createGain(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = f; s.frequency.value = f * 2; sg.gain.value = 0.35;
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(1100, t); lp.frequency.exponentialRampToValueAtTime(260, t + 0.35);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + 1.1);
    o.connect(lp); s.connect(sg); sg.connect(lp); lp.connect(g); g.connect(R.bass);
    o.start(t); s.start(t); o.stop(t + 1.15); s.stop(t + 1.15);
  }
  // 하프 같은 짝짝: 화음을 아주 살짝 흩어 뜯음
  function stab(R, t, notes, v) {
    const { ctx } = R, lp = ctx.createBiquadFilter(), g = ctx.createGain();
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(2200, t); lp.frequency.exponentialRampToValueAtTime(500, t + 0.3);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.6);
    lp.connect(g); g.connect(R.stab);
    notes.forEach((n, i) => { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = NF(n); o.connect(lp); o.start(t + i * 0.012); o.stop(t + 0.65); });
  }
  // 따뜻한 패드: 화음 음마다 톱니 하나(서로 조금씩 어긋나게) → 어두운 저역 통과 · 다음 마디와 겹쳐 이어짐
  function pad(R, t, notes, v, dur) {
    const { ctx } = R, lp = ctx.createBiquadFilter(), g = ctx.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 650; lp.Q.value = 0.5;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.7); g.gain.setValueAtTime(v, t + dur - 0.5); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.4);
    lp.connect(g); g.connect(R.pad);
    notes.forEach((n, i) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = NF(n); o.detune.value = [-6, 5, -3][i % 3]; o.connect(lp); o.start(t); o.stop(t + dur + 0.45); });
  }
  // 썰매 방울: 아주 높은 잡음 '찰' (방울 쇳소리는 높은 띠를 좁게)
  function bell(R, t, v) {
    const { ctx } = R, src = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = R.nz; hp.type = 'bandpass'; hp.frequency.value = 7800; hp.Q.value = 1.6;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.09);
    src.connect(hp); hp.connect(g); g.connect(R.bell); src.start(t, Math.random() * 0.8); src.stop(t + 0.1);
  }
  function playBar(R, t, m) {
    const [ck, mel, k] = m, [bn, tri] = CH[ck], jit = () => (Math.random() - 0.5) * 0.012, vv = () => 0.9 + Math.random() * 0.15;
    bass(R, t, bn, 0.34 * vv());
    stab(R, t + BEAT, tri, 0.05 * vv()); stab(R, t + BEAT * 2, tri, 0.042 * vv());
    pad(R, t, tri, 0.03, BAR);
    let b = 0;
    for (const [n, d] of mel) {
      if (n) { const tt = Math.max(t, t + b * BEAT + jit()), v = 0.13 * vv() * (b === 0 ? 1.1 : 1); ring(R, R.mel, tt, NF(n), v, BOX); if (k === 2) ring(R, R.glk, tt + 0.004, NF(n + 12), v * 0.35, GLK); }
      b += d;
    }
    if (k) for (let i = 2; i < 6; i++) bell(R, t + i * BEAT / 2 + jit() * 0.5, (i % 2 ? 0.022 : 0.04) * vv());
  }
  return {
    BAR, bars: SONG.length,
    // 켜기 → { stop() } (끄면 0.4초에 걸쳐 작아지고 4초 뒤 연결을 끊음 · 이미 예약된 음은 소리 없이 끝남)
    start(ctx, dest) {
      const R = rig(ctx, dest), S = { bar: 0, next: ctx.currentTime + 0.15, iv: 0 };
      R.out.gain.setValueAtTime(0.0001, ctx.currentTime); R.out.gain.setTargetAtTime(1, ctx.currentTime, 1.2);
      const tick = () => {
        const now = ctx.currentTime;
        if (S.next < now - 0.05) S.next = now + 0.1;   // 오래 숨었다 돌아옴: 밀린 마디는 건너뜀
        while (S.next < now + 1.2) { playBar(R, S.next, SONG[S.bar % SONG.length]); S.bar++; S.next += BAR; }
      };
      tick(); S.iv = setInterval(tick, 250);
      return { stop() { clearInterval(S.iv); R.out.gain.setTargetAtTime(0, ctx.currentTime, 0.4); setTimeout(() => { try { R.out.disconnect(); } catch (_) { /* 이미 끊김 */ } }, 4000); } };
    },
    // 미리 듣기 (테스트용): 처음부터 sec 초를 따로 렌더해 AudioBuffer 로
    preview(sec, sr = 44100) {
      const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, off = new OC(2, Math.ceil(sec * sr), sr), R = rig(off, off.destination);
      for (let i = 0; i * BAR < sec; i++) playBar(R, 0.05 + i * BAR, SONG[i % SONG.length]);
      return off.startRendering();
    },
  };
})();
Audio._lobby = LobbyMus;
