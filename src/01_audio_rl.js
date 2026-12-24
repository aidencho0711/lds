// ============================================================
// 01_audio_rl.js — v38.02 장전 소리: 총마다 다른 부품 울림 (외부 음원 없음 · 배열 계산으로 합성)
//  예전(01_audio.js MECH): 순수 사인파 몇 개를 울린 소리를 모든 총이 같이 쓰고 재생 속도만 바꿨다
//   → 딸깍 뒤에 맑은 '삥' 줄이 남아 전자음처럼 들렸고(소리 에너지의 75~99% 가 좁은 음 봉우리), 총끼리 구별도 안 됐다
//  지금: ① 들뜸 — 부딪힘(닿는 시간이 재질을 정함: 강철끼리 수십 µs · 폴리머 수백 µs · 손바닥 수 ms, 1~2번 되튐)
//                 · 미끄러짐(스틱-슬립 미세 충격열) · 스프링(코일이 관을 긁는 소리 + 분산 지연선 '스프링 울림') · 탄 흔들림 · 덮개 떨림 · 손 · 천
//        ② 그 총의 부품마다 재질 공명 묶음(모드 십수~수십 개를 불규칙하게, 몇~수십 번 떨고 사라짐) + 빽빽한 고역 잡음 울림
//        ③ 무게는 사인 '붕'이 아니라 넓은 펄스가 낮은 공명을 한두 번 흔드는 '쿵'
//   → 총몸(알루미늄 · 프레스 강판 · 깎은 강철 · 폴리머) · 탄창(폴리머 · 얇은 금속 · 강철 · 드럼 · 원판) · 노리쇠 · 나무 · 스프링 · 헐거움이
//     총마다 달라 같은 동작(탄창 넣기 · 장전손잡이 놓기)도 그 총의 소리로 들린다. 손에서 떨어진 탄창 · 튕겨 나간 클립만 길게 운다
//  · 버퍼는 모노(재생할 때 탄창 = 왼손 쪽, 손잡이 = 오른손 쪽으로 패닝) + 꼬리를 잘라 짧게 → 예전 장전 버퍼보다 메모리가 적다
//  · 소리 197개를 웹 워커(다른 스레드)에서 미리 만든다(PC 약 2.5초, 흔한 총 · 든 총 먼저) — 워커를 못 쓰면 총성 뱅크를 다 만든 뒤 쉬는 틈에
//    아직 없는 소리가 필요하면 그 자리에서 바로 만든다(PC 약 5~35ms)
//  · 이벤트 이름(magIn · chargeFwd …)은 06_combat.js 가 탄 넣기 · 스킨 연출에 그대로 쓰므로 바꾸지 않는다 — 소리만 총 id 로 고름
//  · v38.03: 남는 울림을 총 크기에 맞게 높임(sz · grip · thT · smD — VD 위 설명) · 사격 사이 노리쇠 · 펌프 · 레버는 01_audio.js 옛 소리(총소리의 일부)
// ============================================================
// ---------- 계산부: 바깥 이름을 하나도 쓰지 않는 순수 함수 — 메인 스레드와 웹 워커(RL_CORE.toString() 으로 만듦)가 같은 코드를 쓴다 ----------
//  RL_CORE(샘플레이트).render(총, 조리법 이름, 변형 번호) → Float32Array (모노 · 크기 맞춤 · 꼬리 자름)
function RL_CORE(SR) {
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const mkR = (seed) => { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
  // ---------- 재질 ----------
  //  f: 모드 주파수 범위(Hz) · n: 모드 수 · cyc: 몇 번 떨고 1/e 로 줄어드나(손에 쥔 조립품은 수~수십 번, 날아가는 부품은 몇 배)
  //  diff: 빽빽한 고역 잡음 울림 · pk/wd: 가장 크게 우는 대역(Hz)과 폭(옥타브)
  const MAT = {
    al: { f: [900, 9500], n: 22, cyc: 14, diff: 0.5, pk: 3600, wd: 1.3 },       // 단조 알루미늄(AR · AWM 섀시) — 마르고 밝고 짧게
    steel: { f: [520, 8000], n: 24, cyc: 18, diff: 0.45, pk: 2600, wd: 1.4 },   // 깎은 강철(볼트 · 노리쇠 · 슬라이드 · 통강철 총몸)
    stamp: { f: [380, 6500], n: 26, cyc: 32, diff: 0.6, pk: 1800, wd: 1.5 },    // 얇은 프레스 강판(AK 총몸 · 덮개) — 깡통처럼 '쨍'
    poly: { f: [260, 3600], n: 14, cyc: 7, diff: 0.75, pk: 950, wd: 1.2 },      // 폴리머 — 둔한 '톡'
    bake: { f: [420, 4600], n: 14, cyc: 10, diff: 0.7, pk: 1400, wd: 1.2 },     // 베이클라이트 · 단단한 수지 탄창
    wood: { f: [150, 1800], n: 12, cyc: 5, diff: 0.8, pk: 480, wd: 1.1 },       // 나무 개머리 · 앞손잡이 — 노크
    thin: { f: [700, 8000], n: 22, cyc: 20, diff: 0.55, pk: 3000, wd: 1.3 },    // 얇은 금속(알루미늄 STANAG · 드럼 깡통 · 링크 · 클립)
    plate: { f: [160, 3400], n: 28, cyc: 40, diff: 0.55, pk: 750, wd: 1.6 },    // 넓은 얇은 강판(DP-28 원판) — 낮게 출렁
    brass: { f: [3400, 12000], n: 7, cyc: 32, diff: 0.2, pk: 6000, wd: 0.8 },   // 탄(황동) — 탄창 속에선 서로 · 스프링에 눌려 짧게
  };
  // 재질 → 모드 목록 [주파수, 감쇠(s), 크기]. k = 높이 배수(작은 부품일수록 큼) · damp = 떨리는 횟수 배수. 총 id 로 씨앗을 정해 늘 같은 '몸'
  //  grip(Hz): 손 · 어깨가 쥔 총은 이보다 낮은 모드가 금방 멎는다(울림 길이 × f/grip — 크기는 그대로라 짧아진 만큼 에너지가 빠짐) — 낮은 '웅' 꼬리가 남지 않게. 0 = 손을 떠난 물건
  function modes(mat, k, seed, damp = 1, grip = 0) {
    const r = mkR(seed), M = MAT[mat], L = [];
    for (let i = 0; i < M.n; i++) {
      const f = M.f[0] * Math.pow(M.f[1] / M.f[0], (i + r() * 0.95) / M.n) * k, t0 = Math.min(0.07 * Math.max(1, damp / 2), M.cyc * damp / f * (0.6 + r() * 0.8)), tau = t0 * (grip && f < grip ? f / grip : 1), lg = Math.log2(f / (k * M.pk)) / M.wd;
      L.push([f, tau, (0.35 + r() * 0.65) * Math.exp(-0.5 * lg * lg) * Math.sqrt(0.01 / t0) * (r() < 0.5 ? -1 : 1)]);   // 오래 우는 모드라고 더 크지 않게(√τ 로 나눔 — 쥔 손이 줄인 τ 가 아니라 본래 τ)
    }
    return { L, mat: M, k };
  }
  // 공명 묶음: 들뜸 x → 모드마다 2극 공명기(감쇠 사인 응답) + 들뜸 크기를 따라가는 대역 잡음(너무 빽빽해 하나하나 안 들리는 고역 모드)
  //  칠 때마다 맞는 자리가 달라 모드 크기 · 높이가 조금씩 다르다(같은 소리가 되풀이되지 않게)
  function ring(x, md, out, g, rnd) {
    const n = x.length; let i0 = 0, i1 = n - 1;
    while (i0 < n && x[i0] === 0) i0++; while (i1 > i0 && x[i1] === 0) i1--; if (i0 >= n) return;
    for (const [f, tau, a] of md.L) {
      if (f > SR * 0.45) continue;
      const w = 2 * Math.PI * f * (1 + (rnd() - 0.5) * 0.03) / SR, r = Math.exp(-1 / (tau * SR)), a1 = 2 * r * Math.cos(w), a2 = r * r, b0 = Math.sin(w) * a * g * (0.55 + rnd() * 0.9), end = Math.min(n, i1 + Math.ceil(7 * tau * SR));
      let y1 = 0, y2 = 0;
      for (let i = i0; i < end; i++) { const y = b0 * x[i] + a1 * y1 - a2 * y2; out[i] += y; y2 = y1; y1 = y; }
    }
    const M = md.mat, fc = Math.sqrt(M.f[0] * M.f[1]) * md.k, td = Math.min(0.03, M.cyc / fc * 0.7), dg = M.diff * g * 0.6, rr = Math.exp(-1 / (td * SR)), bw = 2 * Math.PI * fc / SR;
    const al = Math.min(1, bw * 1.4), ah = Math.min(1, bw * 0.35), dEnd = Math.min(n, i1 + Math.ceil(8 * td * SR));
    let e = 0, l1 = 0, l2 = 0;
    for (let i = i0; i < dEnd; i++) { e = Math.max(Math.abs(x[i]), e * rr); l1 += al * ((rnd() * 2 - 1) * e - l1); l2 += ah * (l1 - l2); out[i] += (l1 - l2) * dg; }
  }
  // ---------- 한 소리를 만드는 작업대 ----------
  //  부품(part)마다 들뜸 줄(track)을 따로 쌓고, 끝에 그 부품의 공명 묶음으로 울린다. dry = 마른 접촉음 · 스프링 · 손 · lo = 무게 '쿵'
  //  잡음 층 크기: 공명 묶음은 펄스 하나에 봉우리 수십 배로 커진다 — 공명 없이 dry 로 가는 층은 그만큼 키워 설계한 크기(스프링 -20dB · 바탕 잡음 -15dB · 천 -20dB)에 맞춤
  const TWG = 25, HSG = 20, CLG = 6;
  function Bench(sec, seed, V = {}) {
    const sz = V.sz || 1, thT = V.thT || 1, n = Math.ceil(sec * SR), rnd = mkR(seed), tr = {}, dry = new Float32Array(n), lo = new Float32Array(n);
    const hz = {}, T = (p) => tr[p] || (tr[p] = new Float32Array(n)), HZ = (p) => hz[p] || (hz[p] = new Float32Array(n)), idx = (t) => Math.max(0, Math.min(n - 1, Math.round(t * SR)));
    // 접촉 펄스: 폭 w(s) 반사인 × 거칠기. 같은 힘이면 오래 닿을수록 봉우리가 낮다(√ 로 덜 줄임)
    function pulse(arr, t, amp, w, rough = 0.4) { const i0 = idx(t), m = Math.max(2, Math.round(w * SR)), a = amp * Math.min(1.6, Math.sqrt(0.0001 / (m / SR))); for (let i = 0; i < m && i0 + i < n; i++) arr[i0 + i] += a * Math.sin(Math.PI * (i + 0.5) / m) * (1 - rough + rough * (rnd() * 2 - 1)); }
    const B = {
      rnd,
      // 부딪힘: part 공명 (+ part2 에 조금) + 마른 접촉음 + 무게. 단단한 금속끼리는 0.4~3ms 뒤 한두 번 되튄다(한 번의 완벽한 펄스는 전자음처럼 들림)
      //  작은 강철 부품(걸쇠 · 멈치)은 스스로는 거의 안 울리고 붙어 있는 총몸을 울린다 → part2 를 안 주면 총몸에 조금
      hit(t, part, amp, o = {}) {
        let w = (o.w || 0.0003) * (0.8 + rnd() * 0.45) / sz, a = amp; t += (rnd() - 0.5) * 0.002;   // 닿는 시간 · 때가 매번 조금씩 다름
        const tc = t;
        const p2 = o.part2 || (part === 'small' ? 'recv' : null), k2 = o.k2 || (o.part2 ? 0.5 : 0.3);
        const nb = o.nb !== undefined ? o.nb : w <= 0.00016 ? 1 + (rnd() < 0.4 ? 1 : 0) : 0, rough = o.rough !== undefined ? o.rough : 0.35;
        for (let b = 0; b <= nb; b++) {
          pulse(T(part), t, a, w, rough);
          if (p2) pulse(T(p2), t + 0.0003 + rnd() * 0.0015, a * k2, w * 1.5);
          pulse(dry, t, a * (o.dry !== undefined ? o.dry : 0.35), w * 0.6, 0.8);
          t += 0.0004 + rnd() * 0.003; a *= 0.2 + rnd() * 0.25; w *= 0.6 + rnd() * 0.3;
        }
        if (o.thud) B.thud(tc, amp * o.thud, o.tf || 140, o.tw || 0.004);
      },
      // 무게: 총과 손이 함께 밀리는 짧은 저역 잡음 덩어리(f 부근, 음정 없음) + 아주 짧은 몸통 '툭'
      //  (낮은 공명 하나로 만들면 '붕' 음이 남고, 폰 스피커가 못 내는 저역이 소리 크기를 다 잡아먹는다)
      thud(t, amp, f, w = 0.004) {
        const i0 = idx(t), m = Math.max(2, Math.round(w * SR)), td = (0.006 + 1.2 / f) * thT, rr = Math.exp(-1 / (td * SR)), L = Math.round((w + td * 6) * SR);
        const al = 1 - Math.exp(-2 * Math.PI * f * 1.8 / SR), ah = Math.exp(-2 * Math.PI * f * 0.45 / SR), wn = 2 * Math.PI * f / SR, r = Math.exp(-1 / (0.005 * thT * SR)), c1 = 2 * r * Math.cos(wn), c2 = r * r, kk = Math.sin(wn) * 4 / m;
        let e = 0, l1 = 0, l2 = 0, hx = 0, hy = 0, y1 = 0, y2 = 0;
        for (let i = 0; i < L && i0 + i < n; i++) {
          const p = i < m ? Math.sin(Math.PI * (i + 0.5) / m) : 0; e = i < m ? Math.max(e, p) : e * rr;
          l1 += al * ((rnd() * 2 - 1) * e - l1); l2 += al * (l1 - l2); hy = ah * (hy + l2 - hx); hx = l2;
          const y = p * kk + c1 * y1 - c2 * y2; y2 = y1; y1 = y; lo[i0 + i] += (hy * 22 + y) * amp;
        }
      },
      // 미끄러짐: 스틱-슬립 미세 충격열(rate 개/s, 세기는 지수 분포) + 접촉면 거칠기 바탕 잡음(대역은 고정 — 쓸리는 필터는 '휙' 효과음처럼 들림)
      //  ramp 1 = 갈수록 셈(스프링이 밀어 가속) · -1 = 갈수록 약함 · 없으면 손으로 미는 종 모양
      slide(t0, dur, part, amp, o = {}) {
        const rate = (o.rate || 900) * (0.85 + rnd() * 0.3), w0 = (o.w || 0.00012) / sz, cnt = Math.round(dur * rate);
        for (let k = 0; k < cnt; k++) {
          const u = rnd(), env = Math.sin(Math.PI * Math.min(1, u * 1.08)) * (o.ramp ? (o.ramp < 0 ? 1 - u * 0.6 : 0.4 + u * 0.6) : 1), a = amp * env * -Math.log(1 - rnd() * 0.98) * 0.35;
          pulse(T(part), t0 + u * dur, a, w0 * (0.7 + rnd() * 0.8), 0.6); pulse(dry, t0 + u * dur, a * (o.dry !== undefined ? o.dry : 0.25), w0 * 0.5, 0.9);
        }
        const i0 = idx(t0), m = Math.round(dur * SR), al = Math.min(1, 2 * Math.PI * (o.fc || 2500) * sz / SR), hs = amp * 0.08 * HSG * (o.hiss || 1);
        let l = 0, l2 = 0;
        const H = HZ(part);   // 바탕 잡음은 그 부품 재질의 대역으로 물들인다 (총마다 다른 '스르륵') — 30% 는 그대로
        for (let i = 0; i < m && i0 + i < n; i++) { l += al * ((rnd() * 2 - 1) - l); l2 += al * 0.25 * (l - l2); const v = (l - l2) * hs * Math.sin(Math.PI * Math.min(1, i / m * 1.08)); dry[i0 + i] += v * 0.3; H[i0 + i] += v; }
      },
      // 탄이 흔들림: 아주 짧은 황동(또는 플라스틱 탄피 · 링크) 알갱이 — 처음에 몰리고 점점 드묾. 탄마다 다른 물건이라 황동은 세 가지 울림에 나눠 침
      rattle(t0, dur, cnt, amp, part) { for (let k = 0; k < cnt; k++) { const u = Math.pow(rnd(), 1.6); pulse(T(part && part !== 'brass' ? part : ['brass', 'brass2', 'brass3'][Math.floor(rnd() * 3)]), t0 + u * dur, amp * (0.3 + rnd() * 0.7) * (1 - u * 0.5), 0.00006 + rnd() * 0.0001, 0.5); } },
      // 헐거운 덮개 떨림(AK 먼지 덮개 · 기관총 덮개 · 원판): 덮개가 f Hz 로 떨며 매번 총몸을 침, tau 동안 줄어듦
      buzz(t0, amp, f, tau, part = 'cover') { let t = t0, A = 1; while (A > 0.12) { pulse(T(part), t, amp * (A - 0.1) * (0.6 + rnd() * 0.4), 0.00008, 0.5); t += (1 / f) * (0.92 + rnd() * 0.16); A = Math.exp(-(t - t0) / tau); } },
      // 스프링이 움직이는 동안: 코일이 관을 긁는 '스르르' (빽빽한 미세 충격 2~8kHz)
      grate(t0, dur, amp, ramp) { B.slide(t0, dur, 'grate', amp, { rate: 2600, w: 0.00005, dry: 0.15, hiss: 0.7, fc: 5000, ramp }); },
      // 스프링 울림: 지연선 + 전역통과 여러 개(높은 소리가 먼저 돌아오는 분산) + 저역 통과 되먹임 → 짧은 '스프링' (발진기 '퓽'이 아님)
      twang(t0, amp, o) {
        const D = Math.max(8, Math.round(o.D * SR)), M = o.M || 20, a = o.a || 0.6, g = o.g || 0.85, len = Math.round((o.dur || 0.3) * SR), i0 = idx(t0);
        const dl = new Float32Array(D), x1 = new Float32Array(M), y1 = new Float32Array(M), al = 1 - Math.exp(-2 * Math.PI * (o.lp || 5000) / SR), ah = Math.exp(-2 * Math.PI * 500 / SR);
        let wp = 0, lp = 0, hx = 0, hy = 0;
        for (let i = 0; i < len && i0 + i < n; i++) {
          let v = dl[wp]; for (let k = 0; k < M; k++) { const z = a * v + x1[k] - a * y1[k]; x1[k] = v; y1[k] = z; v = z; }
          lp += al * (v - lp); const s = (i < 24 ? (rnd() * 2 - 1) * (1 - i / 24) : 0) + g * lp; dl[wp] = s; wp = (wp + 1) % D;
          hy = ah * (hy + s - hx); hx = s; dry[i0 + i] += amp * TWG * hy;
        }
      },
      // 손 · 천 스침
      cloth(t0, dur, amp, fc = 1100) {
        const i0 = idx(t0), m = Math.round(dur * SR), a1 = Math.min(1, 2 * Math.PI * fc * 1.6 / SR), a2 = Math.min(1, 2 * Math.PI * fc * 0.45 / SR);
        let l = 0, h = 0;
        for (let i = 0; i < m && i0 + i < n; i++) { const u = i / m; l += a1 * ((rnd() * 2 - 1) - l); h += a2 * (l - h); dry[i0 + i] += (l - h) * amp * CLG * Math.pow(Math.sin(Math.PI * u), 1.5) * (0.6 + 0.4 * Math.sin(u * 37 + rnd())); }
      },
      // 손바닥 '탁': 둔한 넓은 펄스 + 살갗 찰싹(1.2~2.5kHz 짧은 잡음)
      palm(t, amp) { pulse(dry, t, amp * 0.9, 0.0025, 0.6); B.thud(t, amp * 0.6, 180, 0.006); const i0 = idx(t); for (let i = 0, m = Math.round(0.004 * SR); i < m && i0 + i < n; i++) dry[i0 + i] += (rnd() * 2 - 1) * amp * 0.12 * (1 - i / m); },
      // 마무리: 부품 줄 → 공명 묶음 → 합치기 → (불펍 · 폴리머 몸통이면 고역을 눌러 줌) → 30Hz 아래 제거
      mix(V) {
        const out = new Float32Array(n), dm = 1 - (V.muffle || 0) * 0.5;
        for (const p in tr) { const md = V.parts[p]; if (md) ring(tr[p], md, out, V.pg[p] || 1, rnd); }
        for (const p in hz) {   // 미끄러짐 바탕 잡음: 그 부품 재질이 가장 크게 우는 대역 ±1옥타브 남짓
          const md = V.parts[p], x = hz[p], fc = md ? md.mat.pk * md.k : 2000, ah = Math.exp(-2 * Math.PI * fc / 2.2 / SR), al = 1 - Math.exp(-2 * Math.PI * Math.min(16000, fc * 2.2) / SR), g = (V.pg[p] || 1) * dm * 0.7;
          let h = 0, hx = 0, l1 = 0, l2 = 0; for (let i = 0; i < n; i++) { h = ah * (h + x[i] - hx); hx = x[i]; l1 += al * (h - l1); l2 += al * (l1 - l2); out[i] += l2 * g; }
        }
        for (let i = 0; i < n; i++) out[i] += dry[i] * dm + lo[i];
        if (V.lp) { const a = 1 - Math.exp(-2 * Math.PI * V.lp / SR); let p = 0; for (let i = 0; i < n; i++) { p += a * (out[i] - p); out[i] = out[i] * 0.35 + p * 0.65; } }
        const a = Math.exp(-2 * Math.PI * 30 / SR); let p = 0; for (let i = 0; i < n; i++) { p = a * p + (1 - a) * out[i]; out[i] -= p; }
        return out;
      },
    };
    return B;
  }
  // ---------- 동작별 조리법 (E = 작업대, V = 총 목소리) ----------
  //  시간은 이벤트 시작부터(초). 주된 충격이 예전 소리와 같은 때에 오도록 맞춰 손 · 탄창 애니메이션과 어긋나지 않게
  //  크기 순서(대략): 노리쇠 닫힘 · 멈치 '철컥' 0dB > 탄창 몸통 -6dB > 긁힘 -12~-18dB > 스프링 -15~-20dB > 천 -20~-25dB
  const R = {
    // ----- 탄창 -----
    // 멈치 버튼 '딸깍'이 주인공, 풀린 탄창은 작게 '톡' (v38.03 — 탄창 소리가 딸깍을 덮어 둔하게 들렸음)
    magRelease: (E, V) => { E.hit(0, 'small', 0.65, { w: 0.00006, dry: 0.5, part2: 'recv', k2: 0.25 }); E.hit(0.012, 'mag', 0.22 * V.magW, { w: V.magHard, part2: 'recv', k2: 0.4 }); E.rattle(0.014, 0.025, Math.round(3 * V.rat), 0.12, V.ratP); },
    magOut: (E, V) => { const L = V.magL; E.cloth(0, 0.1, 0.04); E.slide(0, 0.09 * L, 'mag', 0.42, { rate: 650 * V.grit, ramp: -1, fc: 1800 }); E.slide(0.005, 0.07 * L, 'recv', 0.18, { rate: 500 * V.grit, dry: 0.1 }); E.hit(0.092 * L, 'mag', 0.3 * V.magW, { w: 0.0004, dry: 0.2 }); E.rattle(0.09 * L, 0.05, Math.round(5 * V.rat), 0.16, V.ratP); E.cloth(0.05, 0.16, 0.06); },
    // 멈치를 누르자 헌 탄창이 저절로 미끄러져 빠짐 (M16A4: 누른 뒤 약 20ms 에 탄창이 떨어지기 시작 — 게임의 magFree 는 다 떨어진 뒤라 소리 없음)
    magReleaseFree: (E, V) => { R.magRelease(E, V); E.slide(0.02, 0.05, 'mag', 0.32, { rate: 900 * V.grit, ramp: 1, fc: 2200 }); E.rattle(0.05, 0.04, Math.round(3 * V.rat), 0.1, V.ratP); },
    // 곧게 넣기: 탄창 끝이 우물 턱에 '톡' → 긁으며 올라감 → 맨 윗탄이 노리쇠 아래를 침 → 멈치가 넘어가 '딸-깍'
    magIn: (E, V) => {
      E.hit(0, 'mag', 0.25 * V.magW, { w: V.magHard * 1.3, dry: 0.2 }); E.slide(0.003, 0.067, 'mag', 0.38, { rate: 700 * V.grit, ramp: 1, fc: 1600 }); E.slide(0.01, 0.06, 'recv', 0.16, { rate: 600 * V.grit, dry: 0.1 });
      E.hit(0.072, 'mag', 0.75 * V.magW, { w: V.magHard, part2: 'recv', k2: 0.55, thud: 0.5 * V.mass, tf: V.tf }); E.rattle(0.074, 0.03, Math.round(5 * V.rat), 0.22, V.ratP);
      const tl = 0.084 + V.latchD; E.hit(tl, 'small', 0.95 * V.latch, { w: 0.00005, part2: 'recv', k2: 0.5, dry: 0.5, nb: 0 }); E.hit(tl + 0.003 + E.rnd() * 0.004, 'small', 0.45 * V.latch, { w: 0.00005, part2: 'recv', k2: 0.3, dry: 0.4, nb: 0 });
    },
    magSeat: (E, V) => { E.palm(0, 0.7); E.hit(0.001, 'mag', 0.55 * V.magW, { w: 0.0006, part2: 'recv', k2: 0.6, thud: 0.6 * V.mass, tf: V.tf }); E.hit(0.004, 'small', 0.25, { w: 0.00006 }); E.rattle(0.003, 0.03, Math.round(4 * V.rat), 0.15, V.ratP); },
    // 걸어 젖혀 넣기(AK · Mini14 · SLR · Bizon): 앞 돌기를 걸고 '팅' → 뒤로 젖혀 멈치가 '철컥' (+ AK 는 덮개 떨림)
    magInAk: (E, V) => { E.slide(0, 0.05, 'mag', 0.35, { rate: 800 * V.grit, ramp: 1, fc: 1500 }); E.hit(0.055, 'mag', 0.7 * V.magW, { w: V.magHard, part2: 'recv', k2: 0.6, thud: 0.35 * V.mass, tf: V.tf }); E.hit(0.0555, 'small', 0.3, { w: 0.00005, nb: 0 }); E.rattle(0.056, 0.03, Math.round(4 * V.rat), 0.18, V.ratP); },
    magRock: (E, V) => {
      E.slide(0, 0.038 * V.rockL, 'mag', 0.3, { rate: 900 * V.grit, ramp: 1, fc: 1400 }); E.slide(0, 0.035 * V.rockL, 'recv', 0.2, { rate: 900 * V.grit, dry: 0.1 });
      const t = 0.04 * V.rockL; E.hit(t, 'small', V.latch, { w: 0.00005, part2: 'recv', k2: 0.7, dry: 0.5 }); E.hit(t + 0.0015, 'mag', 0.8 * V.magW, { w: V.magHard, part2: 'recv', k2: 0.6, thud: 0.7 * V.mass, tf: V.tf }); E.rattle(t + 0.003, 0.04, Math.round(5 * V.rat), 0.2, V.ratP);
      if (V.bz) E.buzz(t + 0.004, 0.3, V.bz[0], V.bz[1] * 0.8);
    },
    // Beryl: 새 탄창으로 헌 탄창 · 멈치를 쳐서 떨어뜨림
    magKnock: (E, V) => { E.hit(0, 'mag', V.magW, { w: V.magHard * 0.7, part2: 'small', k2: 0.6, thud: 0.4, tf: V.tf * 1.1 }); E.hit(0.002, 'recv', 0.4, { w: 0.0002 }); E.rattle(0.002, 0.03, Math.round(6 * V.rat), 0.2, V.ratP); E.slide(0.012, 0.05, 'mag', 0.28, { rate: 800 * V.grit, ramp: -1, fc: 1800 }); },
    // 저절로 떨어진 탄창이 바닥에 (Audio.brass 'mag:총'): 손을 떠난 탄창은 길게 울고, 세 번 튐(점점 짧게) + 속의 탄 흔들림
    magDrop: (E, V) => {
      E.thud(0, 0.7 * V.magW, 110, 0.006); E.hit(0, 'magx', 0.8 * V.magW, { w: 0.0005, dry: 0.6, rough: 0.6, nb: 0 }); E.rattle(0.003, 0.05, Math.round(4 * V.rat), 0.16, V.ratP);
      let t = 0; for (const [gap, a] of [[0.29, 0.32], [0.095, 0.1]]) { t += gap * (0.85 + E.rnd() * 0.3); E.hit(t, 'magx', a * V.magW, { w: 0.0004, dry: 0.5, nb: 0 }); E.rattle(t + 0.002, 0.03, 2, a * 0.3, V.ratP); }
    },
    // ----- 장전손잡이 -----
    //  AR = T손잡이 걸쇠 + 버퍼 스프링이 관을 긁음 + 놓으면 '스프링' 울림 · AK = 거친 레일 마찰 + 덮개 떨림(스프링 소리 없음)
    //  열린 노리쇠(DP-28 · M249 · MG3): 당기면 뒤에서 걸쇠가 '철컥' 걸리고, 놓아도 노리쇠는 앞으로 가지 않음(손잡이만 가볍게)
    //  VK9(MP5식): 당겨서 홈에 걸어 둠 → 손바닥으로 쳐서 놓음
    chargeBack: (E, V) => {
      if (V.chLatch) E.hit(0, 'small', 0.4 * V.chLatch, { w: 0.00006, dry: 0.5 });
      const d = 0.09 * V.chL; E.slide(0.008, d, 'bolt', 0.42, { rate: 900 * V.grit, fc: 2600 }); E.slide(0.01, d, 'recv', 0.15 * V.grit, { rate: 700 * V.grit, dry: 0.1 });
      if (V.tw) E.grate(0.01, d, 0.4 * V.twA);
      E.hit(0.008 + d, V.open ? 'small' : 'bolt', (V.open ? 0.9 : 0.45) * V.slam, { w: 0.00012, part2: 'recv', k2: V.open ? 0.8 : 0.5, thud: (V.open ? 0.6 : 0.25) * V.mass, tf: V.tf });
      if (V.notch) { E.hit(0.02 + d, 'small', 0.45, { w: 0.00005, nb: 0 }); E.hit(0.035 + d, 'small', 0.3, { w: 0.00005, nb: 0 }); }
      if (V.loose) E.rattle(0.012 + d, 0.05, Math.round(4 * V.loose), 0.2 * V.loose, 'small');
    },
    // 열린 노리쇠: 노리쇠는 뒤에 걸린 채 손잡이만 제자리로 '착' (가볍게)
    chargeFwdOpen: (E, V) => { E.hit(0.002, 'small', 0.35, { w: 0.00006, part2: 'recv', k2: 0.35, rough: 0.6 }); E.hit(0.003, 'recv', 0.2, { w: 0.0003, nb: 0 }); E.slide(0.004, 0.02, 'recv', 0.12, { rate: 500 * V.grit, fc: 1600, ramp: -1 }); },
    chargeFwd: (E, V) => {
      if (V.slap) E.palm(0, 0.55);
      E.hit(0, 'brass', 0.22, { w: 0.00007, part2: 'bolt', k2: 0.4, nb: 0 });   // 달려온 노리쇠가 탄을 약실로 밀어 넣는 '츽' (닫히기 직전)
      E.hit(0.002, 'bolt', 1.3 * V.slam, { w: 0.00008, part2: 'recv', k2: 0.9, thud: 0.9 * V.mass, tf: V.tf, dry: 0.45 }); E.hit(0.0035, 'small', 0.35, { w: 0.00005, nb: 0 });
      if (V.tw) E.twang(0.003, 0.06 * V.twA, V.tw);
      if (V.dbl) E.hit(0.002 + V.dbl, 'recv', 0.7 * V.slam, { w: 0.00015, part2: 'bolt', k2: 0.5, thud: 0.5 * V.mass, tf: V.tf * 0.9 });   // 두 번 치는 '착-쿵' (ASM: 총열 뭉치가 따라 움직임)
      if (V.bz) E.buzz(0.006, 0.32, V.bz[0], V.bz[1]);
      if (V.loose) E.rattle(0.008, 0.07, Math.round(6 * V.loose), 0.22 * V.loose, 'small'); else E.rattle(0.007, 0.03, 2, 0.1, 'small');
      if (V.wood) E.hit(0.0025, 'wood', 0.5 * V.wood, { w: 0.0006, dry: 0, nb: 0 });
    },
    // ----- 권총 -----
    slideBack: (E, V) => { E.slide(0, 0.055, 'bolt', 0.4, { rate: 1100 * V.grit, fc: 3000 }); if (V.tw) E.grate(0.004, 0.05, 0.3 * V.twA); E.hit(0.058, 'bolt', 0.35, { w: 0.00012, part2: 'recv', k2: 0.4 }); },
    slideRelease: (E, V) => { E.hit(0.002, 'bolt', 1.2 * V.slam, { w: 0.00008, part2: 'recv', k2: 0.7, thud: 0.6 * V.mass, tf: V.tf, dry: 0.45 }); E.hit(0.0035, 'small', 0.3, { w: 0.00005, nb: 0 }); if (V.tw) E.twang(0.003, 0.04 * V.twA, V.tw); E.rattle(0.006, 0.02, 2, 0.08, 'small'); },
    slideStop: (E, V) => { E.hit(0, 'small', 0.45, { w: 0.00005, dry: 0.5 }); E.hit(0.005, 'bolt', 1.25 * V.slam, { w: 0.00008, part2: 'recv', k2: 0.7, thud: 0.75 * V.mass, tf: V.tf, dry: 0.45 }); if (V.tw) E.twang(0.006, 0.04 * V.twA, V.tw); E.rattle(0.009, 0.025, 2, 0.1, 'small'); },
    // M16A4: 손바닥으로 노리쇠 멈치를 '탁' → 노리쇠 '쾅' + 버퍼 스프링
    boltCatch: (E, V) => { E.palm(0, 0.5); E.hit(0.0015, 'small', 0.3, { w: 0.0001 }); E.hit(0.007, 'bolt', 1.3 * V.slam, { w: 0.00008, part2: 'recv', k2: 0.9, thud: 0.9 * V.mass, tf: V.tf, dry: 0.45 }); E.hit(0.0085, 'small', 0.3, { w: 0.00005, nb: 0 }); if (V.tw) E.twang(0.008, 0.06 * V.twA, V.tw); },
    // ----- 볼트 액션: 손으로 움직여 충격이 부드럽고, 닫을 때(boltDown)만 크다 -----
    boltUp: (E, V) => { E.hit(0, 'small', 0.35, { w: 0.00006 }); E.slide(0.003, 0.035, 'bolt', 0.3 * V.cam, { rate: 1200 * V.grit, fc: 2600 }); E.hit(0.036, 'bolt', 0.3, { w: 0.00012, part2: 'recv', k2: 0.3 }); if (V.lugs) E.hit(0.018, 'small', 0.2, { w: 0.00005, nb: 0 }); },
    boltBack: (E, V) => { E.slide(0, 0.13 * V.chL, 'bolt', 0.4, { rate: 800 * V.grit, fc: 2200 }); E.slide(0.01, 0.12 * V.chL, 'recv', 0.12, { rate: 500 * V.grit, dry: 0.1 }); E.hit(0.135 * V.chL, 'bolt', 0.55, { w: 0.00012, part2: 'recv', k2: 0.5, thud: 0.25 * V.mass, tf: V.tf }); },
    boltFwd: (E, V) => { const d = 0.036 + 0.012 * (V.chL - 1); E.slide(0, d, 'bolt', 0.38, { rate: 1100 * V.grit, fc: 2400 }); E.slide(0.008, d - 0.01, 'brass', 0.14, { rate: 1100, dry: 0.05 }); E.hit(d + 0.002, 'bolt', 0.65, { w: 0.0001, part2: 'recv', k2: 0.6, thud: 0.35 * V.mass, tf: V.tf }); },
    // 내려 잠금 '착' (M24 는 밀어 넣는 방식이라 추출기가 탄 테두리를 넘는 '틱'이 하나 더)
    boltDown: (E, V) => { E.hit(0, 'bolt', 0.9, { w: 0.00008, part2: 'recv', k2: 0.7, thud: 0.6 * V.mass, tf: V.tf, dry: 0.45 }); E.hit(0.002, 'small', 0.45, { w: 0.00005, nb: 0 }); if (V.snap) E.hit(0.01 + E.rnd() * 0.004, 'small', 0.35, { w: 0.00005, nb: 0 }); if (V.wood) E.hit(0.001, 'wood', 0.4 * V.wood, { w: 0.0006, dry: 0, nb: 0 }); },
    // 한 발씩 넣기(roundIn · shellIn · gateIn): 엄지로 미는 탄은 총몸을 조금만 울림(v38.03 — 장전 한 번에 많게는 14번 되풀이돼 총몸의 낮은 울림이 쌓이면 무겁게 들림)
    roundIn: (E, V) => { E.slide(0, 0.035, 'brass', 0.35, { rate: 1100, ramp: 1, fc: 3500 }); E.hit(0.036, 'brass', 0.5, { w: 0.00006, part2: 'recv', k2: 0.15 }); E.hit(0.037, 'small', 0.35, { w: 0.00005, nb: 0 }); E.grate(0.036, 0.02, 0.12, -1); },
    // Kar98k 클립: 홈에 '찰칵' → 엄지로 5발을 차례로 밀어 넣음(황동이 강철을 긁는 소리 묶음) → 빈 클립이 '팅' 튕겨 나가 길게 울며 튐
    clipIn: (E) => { E.slide(0, 0.045, 'clipx', 0.25, { rate: 1300, ramp: 1, fc: 3200 }); E.hit(0.047, 'clipx', 0.45, { w: 0.00006, part2: 'recv', k2: 0.4 }); E.rattle(0.048, 0.02, 3, 0.15); },
    clipStrip: (E) => { for (let i = 0; i < 5; i++) { const t = i * 0.034 + (E.rnd() - 0.5) * 0.006; E.slide(t, 0.028, 'brass', 0.26, { rate: 1100, fc: 3200 }); E.hit(t + 0.026, 'brass', 0.32 - i * 0.03, { w: 0.00006, part2: 'recv', k2: 0.25 }); } E.grate(0.02, 0.15, 0.2); E.hit(0.172, 'small', 0.4, { w: 0.00006 }); },
    clipEject: (E) => { E.hit(0, 'clipx', 0.55, { w: 0.00005, dry: 0.5, nb: 0 }); },
    // 빈 클립이 바닥에: 얇은 강판이 '챙' → 한 번 더 튀어 약 0.35초 뒤 작게 (물리: 되튐 0.32배)
    clipLand: (E) => { E.hit(0, 'clipx', 0.5, { w: 0.00006, dry: 0.5, rough: 0.6, nb: 0 }); E.hit(0.33 + E.rnd() * 0.05, 'clipx', 0.17, { w: 0.00006, dry: 0.4, nb: 0 }); },
    // ----- 펌프 · 관형 탄창 -----
    //  S1897 = 덜컹거리는 옛 강철 + 나무, 당길 때 드러난 공이치기가 '딸깍' · DBS = 꽉 맞는 폴리머 하우징이라 둔하고 덜컹거림 없음
    pumpBack: (E, V) => { E.slide(0, 0.1, V.fore, 0.4, { rate: 600 * V.grit, fc: 1400 }); E.slide(0.01, 0.09, 'bolt', 0.32, { rate: 900 * V.grit, fc: 2200 }); if (V.hammer) E.hit(0.07, 'small', 0.5, { w: 0.00005, part2: 'recv', k2: 0.3, nb: 0 }); E.hit(0.105, 'bolt', 0.65, { w: 0.00012, part2: 'recv', k2: 0.6, thud: 0.4 * V.mass, tf: V.tf }); E.hit(0.106, V.fore, 0.4, { w: 0.0005, dry: 0, nb: 0 }); if (V.loose) E.rattle(0.11, 0.05, Math.round(4 * V.loose), 0.2 * V.loose, 'small'); },
    pumpFwd: (E, V) => { E.slide(0, 0.085, V.fore, 0.38, { rate: 650 * V.grit, fc: 1500 }); E.slide(0.005, 0.08, 'bolt', 0.28, { rate: 900 * V.grit, fc: 2400 }); E.hit(0.09, 'bolt', 1.15 * V.slam, { w: 0.0001, part2: 'recv', k2: 0.85, thud: 0.8 * V.mass, tf: V.tf, dry: 0.45 }); E.hit(0.091, V.fore, 0.5, { w: 0.0005, dry: 0, nb: 0 }); E.hit(0.093, 'small', 0.4, { w: 0.00005, nb: 0 }); if (V.loose) E.rattle(0.095, 0.05, Math.round(5 * V.loose), 0.22 * V.loose, 'small'); },
    // v41.91 장전 끝 '착착' (06_combat.js RACK — 탄을 다 넣은 뒤 늘 한 번): 사격 사이 펌프 · pumpBack/Fwd 보다 짧고(뒤 0.08초 · 앞 0.065초) 세고 단단하게
    //  척(rackBack): 손이 펌프를 낚아채는 스침 → 레일을 빠르게 긁음 → 공이치기가 젖혀지며 '딸깍' → 뒤 멈춤에 '척' (앞손잡이 노크 · 헐거운 부품 덜컹)
    //  착(rackFwd): 되밀며 운반대가 탄을 약실로 들어 올려 '츽' → 노리쇠가 잠기며 크게 '착' + 잠금쇠 두 번 딸깍 + 짧은 스프링 울림
    rackBack: (E, V) => { E.cloth(0, 0.03, 0.05, 1400); E.hit(0.004, V.fore, 0.3, { w: 0.0006, dry: 0.2, nb: 0 }); E.slide(0.006, 0.07, V.fore, 0.5, { rate: 780 * V.grit, ramp: 1, fc: 1600 }); E.slide(0.01, 0.066, 'bolt', 0.42, { rate: 1150 * V.grit, ramp: 1, fc: 2700 });
      if (V.hammer) E.hit(0.046, 'small', 0.6, { w: 0.00005, part2: 'recv', k2: 0.35, nb: 0 }); E.hit(0.03, 'small', 0.22, { w: 0.00005, nb: 0 });
      E.hit(0.078, 'bolt', 1.0, { w: 0.0001, part2: 'recv', k2: 0.8, thud: 0.7 * V.mass, tf: V.tf, dry: 0.45 }); E.hit(0.0785, V.fore, 0.55, { w: 0.0005, dry: 0, nb: 0 }); E.hit(0.081, 'small', 0.42, { w: 0.00005, nb: 0 });
      E.rattle(0.082, 0.045, Math.round(3 + 4 * V.loose), 0.14 + 0.12 * V.loose, 'small'); },
    rackFwd: (E, V) => { E.slide(0, 0.06, V.fore, 0.48, { rate: 820 * V.grit, ramp: 1, fc: 1700 }); E.slide(0.003, 0.057, 'bolt', 0.38, { rate: 1200 * V.grit, ramp: 1, fc: 2900 }); E.slide(0.022, 0.034, 'hull', 0.28, { rate: 700, ramp: 1, fc: 1400 });
      E.hit(0.056, 'hull', 0.3, { w: 0.0004, nb: 0 }); E.hit(0.063, 'bolt', 1.5 * V.slam, { w: 0.00008, part2: 'recv', k2: 0.95, thud: 1.15 * V.mass, tf: V.tf, dry: 0.5 }); E.hit(0.0635, V.fore, 0.65, { w: 0.0005, dry: 0, nb: 0 });
      E.hit(0.066, 'small', 0.6, { w: 0.00005, nb: 0 }); E.hit(0.073 + E.rnd() * 0.003, 'small', 0.38, { w: 0.00005, part2: 'recv', k2: 0.3, nb: 0 }); if (V.wood) E.hit(0.0635, 'wood', 0.55 * V.wood, { w: 0.0006, dry: 0, nb: 0 });
      E.twang(0.065, 0.045 * (V.twA || 1), { D: 0.012, g: 0.84, M: 20, a: 0.6, dur: 0.16 }); E.rattle(0.067, 0.05, Math.round(3 + 5 * (V.loose || 0)), 0.15 + 0.12 * (V.loose || 0), 'small'); },
    // 한 발: 플라스틱 탄피가 긁히며 들어가 탄 멈치를 넘어 '딸깍' + 관 스프링이 눌림
    shellIn: (E, V) => { E.slide(0, 0.045, 'hull', 0.35, { rate: 700, ramp: 1, fc: 1400 }); E.hit(0.046, 'small', 0.55, { w: 0.00005, part2: 'recv', k2: 0.15 }); E.hit(0.047, 'hull', 0.45, { w: 0.0005, nb: 0 }); if (!V.noTube) E.grate(0.047, 0.03, 0.15, -1); E.thud(0.046, 0.4, 600, 0.003); },   // 끝의 thud: 관 탄창에 밀려 드는 짧은 '톡' 몸통(음정 없음 — v38.03)
    // ----- 중절식 (S686): 미끄러짐 없이 경첩으로 돎. 닫으면 긴 총열이 잠깐 울고 위 레버가 '탁' 돌아옴 -----
    breakOpen: (E, V) => { E.hit(0, 'small', 0.5, { w: 0.00006, dry: 0.5 }); E.slide(0.03, 0.08, 'recv', 0.2, { rate: 400 * V.grit, fc: 1100 }); E.hit(0.11, 'recv', 0.6, { w: 0.0003, part2: 'barrel', k2: 0.5, thud: 0.5 * V.mass, tf: V.tf }); if (V.wood) E.hit(0.11, 'wood', 0.35 * V.wood, { w: 0.0008, dry: 0, nb: 0 }); },
    shellEject: (E) => { E.hit(0, 'small', 0.35, { w: 0.00005, nb: 0 }); E.slide(0.002, 0.02, 'hull', 0.3, { rate: 800, fc: 1500 }); E.hit(0.012, 'hull', 0.35, { w: 0.0005, dry: 0.4, nb: 0 }); E.hit(0.07, 'hull', 0.22, { w: 0.0006, dry: 0.4, nb: 0 }); E.hit(0.11, 'hull', 0.14, { w: 0.0006, dry: 0.4, nb: 0 }); },
    breakClose: (E, V) => { E.hit(0, 'recv', 1.3 * V.slam, { w: 0.00015, part2: 'barrel', k2: 0.9, thud: V.mass, tf: V.tf, dry: 0.4 }); E.hit(0.004, 'small', 0.7, { w: 0.00005, part2: 'recv', k2: 0.3, nb: 0 }); if (V.wood) E.hit(0.001, 'wood', 0.6 * V.wood, { w: 0.0007, dry: 0, nb: 0 }); },
    // ----- 레버 액션 (Win94): 큰 '쾅'이 없고, 걸쇠 · 공이치기 노치 · 운반대가 잇달아 딸깍이는 묶음 -----
    leverDown: (E, V) => { E.hit(0, 'small', 0.35, { w: 0.00006 }); E.slide(0.005, 0.085, 'bolt', 0.4, { rate: 900 * V.grit, fc: 2200 }); E.hit(0.03, 'small', 0.28, { w: 0.00005, nb: 0 }); E.hit(0.045, 'small', 0.22, { w: 0.00005, nb: 0 }); E.hit(0.088, 'small', 0.4, { w: 0.00005, nb: 0 }); E.hit(0.09, 'bolt', 0.5, { w: 0.00012, part2: 'recv', k2: 0.5, thud: 0.3 * V.mass, tf: V.tf }); E.hit(0.1, 'brass', 0.25, { w: 0.00006, nb: 0 }); },
    leverUp: (E, V) => { E.slide(0, 0.098, 'bolt', 0.38, { rate: 950 * V.grit, fc: 2400 }); E.hit(0.045, 'brass', 0.2, { w: 0.00006, nb: 0 }); E.hit(0.1, 'bolt', 1.05 * V.slam, { w: 0.0001, part2: 'recv', k2: 0.8, thud: 0.7 * V.mass, tf: V.tf, dry: 0.45 }); E.hit(0.102, 'small', 0.45, { w: 0.00005, nb: 0 }); E.hit(0.113, 'small', 0.3, { w: 0.00005, nb: 0 }); if (V.wood) E.hit(0.101, 'wood', 0.45 * V.wood, { w: 0.0007, dry: 0, nb: 0 }); },
    // 옆 장전구: 탄이 스프링 문을 밀고 들어가 '찰' → 문이 닫히며 '깍' + 관 스프링이 눌림
    gateIn: (E) => { E.hit(0, 'small', 0.3, { w: 0.00006 }); E.slide(0.002, 0.04, 'brass', 0.32, { rate: 1000, ramp: 1, fc: 3200 }); E.hit(0.043, 'small', 0.5, { w: 0.00005, part2: 'recv', k2: 0.2, nb: 0 }); E.hit(0.05, 'small', 0.3, { w: 0.00005, nb: 0 }); E.grate(0.043, 0.04, 0.18, -1); },
    // ----- 탄띠 (M249 · MG3): 덮개 들기 → 탄통 바꾸기 → 탄띠 얹기(링크가 찰랑) → 덮개 '쾅' -----
    coverOpen: (E, V) => { E.hit(0, 'small', 0.45, { w: 0.00006, dry: 0.5 }); E.slide(0.02, 0.085, 'recv', 0.2, { rate: 400 * V.grit, fc: 1400 }); E.hit(0.11, 'cover', 0.65, { w: 0.00015, part2: 'recv', k2: 0.4, thud: 0.2 * V.mass, tf: V.tf }); },
    coverClose: (E, V) => { E.hit(0, 'cover', 1.3 * V.slam, { w: 0.0001, part2: 'recv', k2: 0.9, thud: 0.85 * V.mass, tf: V.tf, dry: 0.45 }); E.hit(0.006, 'small', 0.6, { w: 0.00005, nb: 0 }); if (V.bz) E.buzz(0.008, 0.3, V.bz[0], V.bz[1]); E.rattle(0.008, 0.05, 6, 0.2, 'links'); },
    boxOut: (E, V) => { E.cloth(0, 0.14, 0.08); E.slide(0.01, 0.1, 'mag', 0.32, { rate: 450 * V.grit, fc: 1000 }); E.hit(0.1, 'mag', 0.4, { w: 0.0005, nb: 0 }); E.rattle(0.05, 0.1, 10, 0.18, 'links'); },
    boxIn: (E, V) => { E.slide(0, 0.055, 'mag', 0.3, { rate: 500 * V.grit, ramp: 1, fc: 1100 }); E.hit(0.058, 'mag', 0.65, { w: V.magHard, part2: 'recv', k2: 0.4, thud: 0.4 * V.mass, tf: V.tf }); E.hit(0.07, 'small', 0.5, { w: 0.00005 }); E.rattle(0.06, 0.04, 6, 0.15, 'links'); },
    boxSeat: (E, V) => { E.hit(0, 'mag', 0.4, { w: 0.0006, thud: 0.3, tf: V.tf, nb: 0 }); E.hit(0.01, 'small', 0.55, { w: 0.00005, part2: 'recv', k2: 0.3 }); },
    beltLay: (E) => { E.rattle(0, 0.16, 14, 0.25, 'links'); E.rattle(0, 0.16, 8, 0.2, 'brass'); E.slide(0, 0.15, 'links', 0.15, { rate: 700, fc: 3000 }); E.hit(0.15, 'recv', 0.3, { w: 0.0002 }); },
    // ----- 드럼 (Tommy): 옆 레일로 무겁게 미끄러지는 깡통 드럼, 속의 탄이 출렁 -----
    drumLatch: (E) => { E.hit(0, 'small', 0.5, { w: 0.00006, dry: 0.5 }); E.hit(0.006, 'mag', 0.2, { w: 0.0004, nb: 0 }); },
    drumOut: (E, V) => { E.slide(0, 0.16, 'mag', 0.42, { rate: 420 * V.grit, ramp: -1, fc: 900 }); E.slide(0.01, 0.14, 'recv', 0.14, { rate: 400 * V.grit, dry: 0.1 }); E.rattle(0.02, 0.15, 14, 0.2); E.hit(0.16, 'mag', 0.35, { w: 0.0006, nb: 0 }); },
    drumIn: (E, V) => { E.slide(0, 0.11, 'mag', 0.4, { rate: 450 * V.grit, ramp: 1, fc: 1000 }); E.rattle(0.02, 0.1, 10, 0.18); E.hit(0.11, 'mag', 0.85, { w: 0.0004, part2: 'recv', k2: 0.6, thud: 0.8 * V.mass, tf: V.tf }); E.rattle(0.112, 0.05, 8, 0.2); },
    drumSeat: (E, V) => { E.hit(0, 'small', 0.75, { w: 0.00005, part2: 'recv', k2: 0.6, dry: 0.5 }); E.hit(0.002, 'mag', 0.4, { w: 0.0004, thud: 0.4 * V.mass, tf: V.tf, nb: 0 }); E.rattle(0.004, 0.04, 6, 0.15); },
    // 위 손잡이를 당겨 노리쇠를 뒤에 걸어 둠(열린 노리쇠 — 앞으로 '쾅' 없음)
    knobBack: (E, V) => { E.slide(0, 0.085, 'bolt', 0.42, { rate: 850 * V.grit, fc: 2000 }); E.hit(0.09, 'small', 0.75, { w: 0.00005, part2: 'recv', k2: 0.6, dry: 0.5 }); E.hit(0.091, 'bolt', 0.45, { w: 0.00012, thud: 0.3 * V.mass, tf: V.tf }); },
    // ----- 원판 (DP-28): 넓은 강판이 출렁이는 낮은 울림, 탄은 홈에 박혀 덜 흔들림 -----
    panLatch: (E) => { E.hit(0, 'small', 0.5, { w: 0.00006, dry: 0.5 }); },
    panOff: (E) => { E.slide(0, 0.06, 'mag', 0.25, { rate: 400, fc: 900 }); E.hit(0.03, 'mag', 0.35, { w: 0.0008, nb: 0 }); E.rattle(0.03, 0.1, 5, 0.12); E.cloth(0.08, 0.14, 0.06); },
    panOn: (E, V) => { E.hit(0, 'mag', 0.6, { w: 0.0007, part2: 'recv', k2: 0.4, thud: 0.5 * V.mass, tf: V.tf, nb: 0 }); E.slide(0.005, 0.05, 'mag', 0.2, { rate: 400, fc: 900 }); E.rattle(0.004, 0.06, 5, 0.12); },
    panSeat: (E, V) => { E.hit(0, 'small', 0.8, { w: 0.00005, part2: 'recv', k2: 0.6, dry: 0.5 }); E.hit(0.002, 'mag', 0.5, { w: 0.0005, thud: 0.5 * V.mass, tf: V.tf, nb: 0 }); if (V.bz) E.buzz(0.004, 0.25, V.bz[0], V.bz[1], 'mag'); E.rattle(0.004, 0.05, 4, 0.12); },
    // ----- 그 밖 -----
    // 사격 모드 · 접힌 손잡이 펴기: 멈춤쇠 두 번. AK 처럼 큰 강판 레버는 더 둔하고 덜컹
    selector: (E, V) => { const k = V.selW || 1, t2 = V.selT || 0.045; E.hit(0, 'small', 0.45, { w: 0.00005 * k, part2: 'recv', k2: 0.3 * k, nb: 0 }); E.hit(t2, 'small', 0.3, { w: 0.00005 * k, part2: 'recv', k2: 0.25 * k, nb: 0 }); if (k > 1.1) E.slide(0.004, t2 - 0.005, 'recv', 0.12 * k, { rate: 700, fc: 1500 }); },
    // 박격포: 포탄이 관 안을 미끄러져 내려가 바닥 공이에 '텅'
    bombIn: (E, V) => { E.hit(0, 'mag', 0.35, { w: 0.0003 }); E.slide(0.01, 0.2, 'recv', 0.32, { rate: 380, ramp: 1, fc: 700 }); E.hit(0.215, 'recv', 1.0, { w: 0.0005, part2: 'mag', k2: 0.6, thud: V.mass, tf: V.tf }); },
  };
  // 소리별 최대 음량 (작은 딸깍과 노리쇠 '쾅'이 같은 크기로 들리지 않게)
  //  v38.02 검토: 옛 장전 소리와 같은 크기가 되게 맞춘 값 (이벤트마다 600~8000Hz 50ms 단기 크기를 옛 뱅크와 비교 — 촘촘한 새 소리가 최대 10dB 컸다)
  //  v38.03: 울림이 짧아져 작아진 만큼 다시 맞춤(경기관총 · 박격포가 쓰는 조리법은 그대로) — 조리법별 경기관총 빼고 평균이 옛 크기 ±0.25dB — 게임에서 재생되는 변형 기준 (chargeBack 만 -0.85: 경기관총과 같이 씀)
  const PEAK = {
    magRelease: 0.47, magReleaseFree: 0.36, magOut: 0.21, magIn: 0.73, magSeat: 1.03, magInAk: 0.54, magRock: 0.62, magKnock: 0.81, magDrop: 0.18, chargeBack: 0.6, chargeFwd: 1.14, chargeFwdOpen: 0.5, slideBack: 0.61,
    slideRelease: 1.34, slideStop: 1.01, boltCatch: 1.32, boltUp: 0.41, boltBack: 0.62, boltFwd: 0.74, boltDown: 1.03, roundIn: 0.62, clipIn: 0.53, clipStrip: 0.75, clipEject: 0.48, clipLand: 0.4, pumpBack: 0.68, pumpFwd: 0.68, rackBack: 0.86, rackFwd: 1.18,
    shellIn: 0.72, breakOpen: 0.58, shellEject: 0.57, breakClose: 0.86, leverDown: 0.75, leverUp: 0.83, gateIn: 0.67, coverOpen: 0.36, coverClose: 0.57, boxOut: 0.33, boxIn: 0.44, boxSeat: 0.54, beltLay: 0.62, drumLatch: 0.43,
    drumOut: 0.38, drumIn: 0.45, drumSeat: 0.67, knobBack: 0.7, panLatch: 0.54, panOff: 0.22, panOn: 0.29, panSeat: 0.42, selector: 0.45, bombIn: 0.68 };
  // ---------- 총마다 목소리 ----------
  //  recv · mag · bolt · cover · barrel · foreM: [재질, 높이 배수(작을수록 크고 낮은 부품), 떨림 횟수 배수] · small: 걸쇠 · 멈치 같은 작은 강철의 높이 배수
  //  woodM: 나무 부품 높이(있으면 wood = 노크 세기) · tw: 스프링 울림 {D 지연(s), g 되먹임, M 전역통과 수} · twA: 스프링 세기 · bz: 덮개 떨림 [Hz, 감쇠 s]
  //  mass · tf: 무게 '쿵' 세기 · 주파수 · grit: 마찰 거칠기 · loose: 헐거운 부품 덜컹 · slam: 노리쇠 닫힘 세기 · open: 열린 노리쇠(앞으로 '쾅' 없음)
  //  rat · ratP: 탄창 속 탄 흔들림 세기 · 재료 · magW · magL · magHard: 탄창 무게 · 길이 · 닿는 시간(s, 짧을수록 '쨍') · latch: 멈치 딸깍 · chLatch: 손잡이 걸쇠
  //  chL: 손잡이 · 볼트 이동 길이 · rockL: 젖혀 넣는 시간 배수 · cam: 볼트를 들 때 캠 마찰 · dbl: 두 번 치는 닫힘 간격 · slap: MP5식 손바닥 · notch: 홈에 걸어 둠
  //  muffle · lp: 불펍 · 폴리머 몸통이 눌러 주는 정도 · 고역 차단(Hz) · hammer: 펌프할 때 공이치기 딸깍 · snap: 밀어 넣는 볼트의 추출기 '틱' · selW · selT: 조정간 무게 · 두 딸깍 사이(레버가 길수록 김) · vol: 재생 크기
  //  v38.03 높이(총 크기에 맞게): sz 부품 전체 높이 배수 · grip 쥔 손이 낮은 모드를 멎게 하는 경계(Hz) · thT 무게 '쿵' 꼬리 길이 배수 · smD 걸쇠 · 멈치 '딸깍' 울림 길이 · hull 산탄 탄피 높이
  //   v38.02 는 딸깍 뒤 남는 울림이 낮은 모드(300~900Hz) · '쿵' 꼬리로 끝나 모든 총이 경기관총처럼 묵직하게 들렸다(울림 속 500Hz 아래가 종류별 10~51% — 옛 소리 11~26%)
  //   → 총 종류별 목표 높이(권총 · 기관단총 > 소총 > 저격 · 지정사수 · 산탄 > 경기관총)와 '동작 하나하나가 옛 소리보다 많이 낮지 않게'(한 발씩 넣기는 3배 무게)를
  //     함께 본 격자 탐색으로 총마다 고른 값(음정성이 오르면 벌점). 경기관총 · 박격포는 v38.02 그대로(묵직함이 어울림)
  const VDEF = { sz: 1, grip: 0, thT: 1, smD: 0.9, small: 2.4, mass: 1, tf: 150, grit: 1, rat: 1, magW: 1, magL: 1, magHard: 0.00025, latch: 1, latchD: 0, chLatch: 0, chL: 1, rockL: 1, slam: 1, loose: 0, cam: 1, wood: 0, fore: 'wood', twA: 1, vol: 1 };
  const AR_TW = { D: 0.011, g: 0.86, M: 22, a: 0.62 }, AR_TW2 = { D: 0.014, g: 0.88, M: 22, a: 0.6 }, PS_TW = { D: 0.005, g: 0.75, M: 14, a: 0.55, dur: 0.12 };
  const VD = {
    // 알루미늄 AR: 폴리머 탄창 '톡' · 곧게 넣어 멈치 한 번 '딸깍' · T손잡이 걸쇠 + 버퍼 스프링이 관을 긁고 '스프링' 울림. M16A4 = 얇은 알루미늄 탄창 '팅' + 더 긴 소총용 버퍼
    m416: { sz: 0.94, grip: 1900, thT: 0.35, recv: ['al', 1], mag: ['poly', 1.05], bolt: ['steel', 1.25], small: 2.6, tw: AR_TW, twA: 1, chLatch: 1, tf: 155, grit: 0.9, magHard: 0.0004, selT: 0.04 },
    m16a4: { sz: 0.97, grip: 1000, thT: 0.5, recv: ['al', 1.08], mag: ['thin', 1.1], bolt: ['steel', 1.3], small: 2.8, tw: AR_TW2, twA: 1.1, chLatch: 1, tf: 165, rat: 1.5, magHard: 0.00015, latch: 1.1, selT: 0.042 },
    // AUG: 속 빈 폴리머 개머리(불펍, 뺨 옆) — 금속 울림이 적고 둔함 · 버퍼 '징' 없음 · 손잡이가 막대를 따라 매끄럽게
    aug: { sz: 1.29, grip: 1500, thT: 0.35, recv: ['poly', 1.0, 1.2], mag: ['poly', 1.25], bolt: ['steel', 1.2, 0.8], small: 2.4, chL: 0.8, tf: 175, mass: 0.85, grit: 0.7, magHard: 0.0007, latch: 0.8, lp: 7000, selT: 0.034 },
    // AK 계열: 얇은 강판 총몸이 깡통처럼 '쨍' · 레일 마찰이 거칠고 부품이 헐거움 · 닫힌 뒤 먼지 덮개가 '드르르' 떨림 · 스프링 소리 없음
    akm: { sz: 0.91, grip: 1400, thT: 0.7, recv: ['stamp', 0.95], mag: ['steel', 0.95], bolt: ['steel', 1.05], small: 2.2, loose: 1, grit: 1.6, tf: 135, mass: 1.15, slam: 1.2, magHard: 0.00012, latch: 1.2, rat: 1.2, chL: 1.05, bz: [105, 0.045], selW: 1.25, selT: 0.064 },
    asm: { sz: 1.09, grip: 1900, thT: 0.35, recv: ['stamp', 1.1], mag: ['bake', 1.05], bolt: ['steel', 1.15], small: 2.3, loose: 0.6, grit: 1.3, tf: 145, mass: 1.1, slam: 1.1, magHard: 0.0005, dbl: 0.022, bz: [110, 0.04], selW: 1.2, selT: 0.056 },
    beryl: { sz: 1.33, grip: 750, thT: 0.35, recv: ['stamp', 1.0], mag: ['bake', 0.95], bolt: ['steel', 1.05], small: 2.1, loose: 0.7, grit: 1.4, tf: 140, mass: 1.1, slam: 1.15, magHard: 0.0004, latch: 1.1, bz: [120, 0.035], selW: 1.3, selT: 0.061 },
    groza: { sz: 1.06, grip: 1200, thT: 0.5, recv: ['stamp', 1.05, 0.7], mag: ['steel', 0.95], bolt: ['steel', 1.1], small: 2.2, loose: 0.5, grit: 1.3, tf: 150, magHard: 0.00015, pg: { recv: 0.7 }, muffle: 0.5, lp: 5500, bz: [115, 0.03], selW: 1.2, selT: 0.05 },
    // Mini14: 주조 강철 + 나무 개머리, 작은 강철 탄창, 가볍고 맑게 · SLR: 통강철로 무겁고 낮게, 접이 손잡이 딸깍 + 개머리 관 스프링
    mini14: { sz: 0.94, grip: 1200, thT: 0.5, recv: ['steel', 1.1], mag: ['thin', 1.25, 1.2], bolt: ['steel', 1.3], woodM: 0.9, wood: 0.8, small: 2.6, mass: 0.95, magHard: 0.00012, latch: 1.1, chL: 1.15 },
    slr: { sz: 0.94, grip: 1200, thT: 0.5, recv: ['steel', 0.85], mag: ['steel', 1.0], bolt: ['steel', 0.9], small: 2.1, chLatch: 0.7, chL: 1.2, tf: 120, mass: 1.35, slam: 1.3, grit: 0.9, magHard: 0.00012, latch: 1.1, woodM: 0.9, wood: 0.35, tw: { D: 0.013, g: 0.84, M: 20, a: 0.6 }, twA: 0.7 },
    // S12K: 큰 폴리머 상자 탄창이 낮게 '통' · 뻣뻣해서 오래 젖혀 넣음 · 속에서 플라스틱 탄피가 흔들림
    s12k: { sz: 1, grip: 2200, thT: 0.7, recv: ['stamp', 0.85], mag: ['poly', 0.9], bolt: ['steel', 0.9], small: 2.0, loose: 0.8, grit: 1.5, tf: 115, mass: 1.3, slam: 1.3, magHard: 0.0008, ratP: 'hull', rat: 0.8, rockL: 1.6, bz: [95, 0.05], selW: 1.4 },
    // 기관단총: VK9 = 폴리머 + 장전관 손잡이를 홈에 걸었다가 손바닥으로 '탁' · Vector = 가장 둔하고 플라스틱 · Bizon = 긴 원통 탄창이 속 빈 '통' + AK 덮개
    vk9: { sz: 1.06, grip: 1500, thT: 0.35, recv: ['poly', 1.05], mag: ['poly', 1.2], bolt: ['steel', 1.5], small: 2.8, tw: { D: 0.007, g: 0.8, M: 16, a: 0.58, dur: 0.18 }, twA: 0.6, chL: 0.8, tf: 190, mass: 0.7, slam: 0.85, grit: 0.9, magHard: 0.0007, latch: 0.9, slap: 1, notch: 1, selT: 0.046 },
    vector: { sz: 1.12, grip: 1500, thT: 0.35, recv: ['poly', 1.2], mag: ['poly', 1.45], bolt: ['steel', 1.6], small: 3.0, chL: 0.7, tf: 200, mass: 0.6, slam: 0.75, grit: 0.8, magHard: 0.0008, latch: 0.85, magL: 0.8, lp: 7000, vol: 0.9, selT: 0.038 },
    bizon: { sz: 1, grip: 2400, thT: 0.35, recv: ['stamp', 1.3, 0.85], mag: ['poly', 0.8, 1.3], bolt: ['steel', 1.35], small: 2.7, loose: 0.5, grit: 1.3, tf: 160, mass: 0.85, slam: 0.95, magHard: 0.0009, latch: 0.9, rat: 1.4, magL: 1.3, bz: [115, 0.035], selW: 1.2, selT: 0.05 },
    tommy: { sz: 1.09, grip: 2050, thT: 0.35, recv: ['steel', 0.85, 1.1], mag: ['thin', 0.55, 1.6], bolt: ['steel', 0.85], woodM: 0.8, wood: 0.9, small: 1.9, chL: 0.9, tf: 115, mass: 1.3, slam: 1.2, grit: 1.1, rat: 1.5, magHard: 0.0002, latch: 1.1, selW: 1.3, selT: 0.054 },
    // 경기관총(열린 노리쇠): DP-28 = 넓은 강판 원판이 낮게 출렁 · M249 = 폴리머 탄통 + 가벼운 덮개 · MG3 = 강철 탄통 + 강철 링크 + 무거운 덮개, 더 낮고 금속성
    dp28: { smD: 0.45, recv: ['steel', 0.8], mag: ['plate', 0.8], bolt: ['steel', 0.8], woodM: 0.75, wood: 0.7, small: 1.8, chL: 1.25, tf: 105, mass: 1.5, slam: 1.35, loose: 0.4, grit: 1.3, open: 1, bz: [60, 0.05] },
    m249: { smD: 0.45, recv: ['stamp', 0.9], mag: ['poly', 0.8], cover: ['stamp', 1.0], bolt: ['steel', 0.85], small: 2.2, links: 1.1, chL: 1.2, tf: 120, mass: 1.4, slam: 1.3, grit: 1.1, chLatch: 0.5, open: 1, bz: [90, 0.04], magHard: 0.0008 },
    mg3: { smD: 0.45, recv: ['stamp', 0.8, 1.2], mag: ['thin', 0.7, 1.4], cover: ['stamp', 0.85, 1.3], bolt: ['steel', 0.75], small: 1.9, links: 1.0, chL: 1.3, tf: 100, mass: 1.6, slam: 1.45, grit: 1.6, loose: 0.5, pg: { links: 0.9 }, open: 1, bz: [80, 0.06], magHard: 0.00015, selW: 1.3, selT: 0.07 },
    // 볼트 액션: M24 = 기름진 현대식(매끄럽고 조용, 닫을 때 추출기 '틱') · Kar98k = 옛 통강철(거칠고 나무) · AWM = 알루미늄 섀시, 60° 짧게 · AMR = 아주 크고 무겁고 느리게
    m24: { sz: 0.94, grip: 1200, thT: 0.5, recv: ['al', 0.95, 0.8], bolt: ['steel', 1.15, 0.9], mag: ['steel', 1.2], small: 2.6, grit: 0.7, cam: 1.1, tf: 140, slam: 0.9, snap: 1, woodM: 1.3, wood: 0.3 },
    kar98k: { sz: 1.09, grip: 1600, thT: 0.7, recv: ['steel', 0.95], bolt: ['steel', 1.0, 0.9], mag: ['steel', 1.1], woodM: 0.85, wood: 1.0, small: 2.2, grit: 1.5, cam: 1.4, chL: 1.1, tf: 125, mass: 1.1, slam: 1.1, clip: ['thin', 1.3, 2.5] },
    awm: { sz: 0.97, grip: 1500, thT: 0.35, recv: ['al', 0.85], bolt: ['steel', 1.0, 0.9], mag: ['steel', 1.0], small: 2.4, grit: 0.8, cam: 0.8, chL: 0.9, tf: 130, mass: 1.2, slam: 1.05, magHard: 0.00012, latch: 1.1, lugs: 1 },
    amr: { sz: 1.06, grip: 1400, thT: 0.7, recv: ['steel', 0.65, 1.2], bolt: ['steel', 0.7, 1.0], mag: ['steel', 0.75], small: 1.8, cam: 1.3, chL: 1.35, tf: 95, mass: 1.7, slam: 1.4, magHard: 0.0002, latch: 1.2, magW: 1.3, vol: 1.1 },
    win94: { sz: 0.91, grip: 1400, thT: 0.35, recv: ['steel', 1.05], bolt: ['steel', 1.1], mag: ['steel', 1.3], woodM: 0.9, wood: 0.9, small: 2.5, grit: 1.1, tf: 140, slam: 1.05 },
    // 산탄총
    s1897: { sz: 1.03, grip: 1050, thT: 0.5, hull: 3, recv: ['steel', 0.9, 1.1], bolt: ['steel', 0.95], foreM: ['wood', 0.85], fore: 'fore', woodM: 0.85, wood: 0.8, small: 2.0, loose: 1.1, grit: 1.4, tf: 115, mass: 1.25, slam: 1.2, hammer: 1 },
    dbs: { sz: 1.06, grip: 1200, thT: 0.5, hull: 3, recv: ['al', 0.95], bolt: ['steel', 1.1], foreM: ['poly', 1.0], fore: 'fore', small: 2.5, grit: 0.8, tf: 140, mass: 1.1, slam: 1.05, lp: 7000, muffle: 0.3 },
    s686: { sz: 0.97, grip: 1500, thT: 0.5, hull: 3, recv: ['steel', 0.9, 1.2], bolt: ['steel', 0.85], barrel: ['thin', 0.5, 1], woodM: 0.8, wood: 1.0, small: 2.2, tf: 110, mass: 1.3, slam: 1.2, grit: 0.8, noTube: 1 },
    // 권총: Deagle = 무거운 강철 슬라이드, 더 낮고 길게 울림 · P-19 = 폴리머 몸통, 가볍고 높고 짧게
    deagle: { sz: 0.94, grip: 1700, thT: 0.7, recv: ['steel', 0.9, 1.3], bolt: ['steel', 0.85, 1.3], mag: ['steel', 1.3], small: 2.6, tw: PS_TW, twA: 0.5, tf: 170, slam: 1.25, grit: 0.9, magHard: 0.0001, magL: 0.7, vol: 1.05 },
    p19: { sz: 1.15, grip: 1900, thT: 0.35, recv: ['poly', 1.35], bolt: ['steel', 1.6], mag: ['poly', 1.6], small: 3.2, tf: 240, mass: 0.55, slam: 0.8, grit: 0.8, magHard: 0.0007, latch: 0.8, magL: 0.6, vol: 0.85 },
    // 박격포: 긴 강철 관
    mortar: { smD: 0.45, recv: ['steel', 0.55, 1.8], mag: ['steel', 0.9], bolt: ['steel', 0.8], small: 1.8, tf: 90, mass: 1.4 },
  };
  const V = {};
  function voice(id) {
    if (V[id]) return V[id];
    //  sz: 총 부품 전체의 높이 배수(작은 총 = 작은 부품 = 높은 울림) · grip: 쥔 부품의 낮은 모드 감쇠(손을 떠난 탄창 · 클립 · 탄 · 링크엔 없음)
    const d = VD[id], s = hash(id), sz = d.sz || VDEF.sz, gp = d.grip !== undefined ? d.grip : VDEF.grip, P = (a, k, dm = 1, g = gp) => a && modes(a[0], a[1] * sz, s ^ k, (a[2] || 1) * dm, g);
    const parts = {
      recv: P(d.recv, 0x11), mag: P(d.mag, 0x22), bolt: P(d.bolt, 0x33, 0.5),   // 통강철 노리쇠 · 슬라이드는 짧게 (울림은 총몸이)
      cover: P(d.cover || d.recv, 0x99, 1.2), barrel: P(d.barrel, 0xbb),
      magx: P(d.mag, 0x22, 3, 0), clipx: modes(...(d.clip || ['thin', 1.4, 2.5]).slice(0, 2), s ^ 0xcc, (d.clip || ['thin', 1.4, 2.5])[2]),   // 손을 떠난 탄창 · 튕겨 나간 클립은 몇 배 길게 운다
      small: modes('steel', (d.small || VDEF.small) * sz, s ^ 0x44, d.smD || VDEF.smD, gp), brass: modes('brass', 1, s ^ 0x55), brass2: modes('brass', 0.86, s ^ 0x56), brass3: modes('brass', 1.17, s ^ 0x57),
      hull: modes('poly', d.hull || 1.4, s ^ 0x77), links: modes('thin', d.links || 1, s ^ 0x88, 0.7), grate: modes('thin', 1.4 * sz, s ^ 0xdd, 0.5),
    };
    if (d.woodM) parts.wood = modes('wood', d.woodM * sz, s ^ 0x66, 1, gp);
    if (d.foreM) parts.fore = P(d.foreM, 0xaa);
    return (V[id] = Object.assign({}, VDEF, d, { parts, tf: (d.tf || VDEF.tf) * sz, pg: Object.assign({ recv: 1, mag: 1, magx: 1, bolt: 1, small: 0.8, brass: 0.5, brass2: 0.5, brass3: 0.5, wood: 1, hull: 0.8, links: 0.6, cover: 1, fore: 1, barrel: 1, clipx: 0.8, grate: 0.35 }, d.pg) }));
  }
  // 들리는 대역(600~8000Hz) 크기(dB, 봉우리 1 기준 · 봉우리 -40dB 안쪽 구간)
  function bandLoud(x) {
    const ah = Math.exp(-2 * Math.PI * 600 / SR), al = 1 - Math.exp(-2 * Math.PI * 8000 / SR); let h1 = 0, hx = 0, h2 = 0, hx2 = 0, l1 = 0, l2 = 0, s = 0, c = 0;
    for (let i = 0; i < x.length; i++) { h1 = ah * (h1 + x[i] - hx); hx = x[i]; h2 = ah * (h2 + h1 - hx2); hx2 = h1; l1 += al * (h2 - l1); l2 += al * (l1 - l2); if (Math.abs(x[i]) > 0.01) { s += l2 * l2; c++; } }
    return 10 * Math.log10(s / Math.max(1, c) + 1e-12);
  }
  // 마무리: 봉우리를 부드럽게 눌러(tanh) 날카로운 충격이 작게 들리지 않게 → 같은 동작이면 총마다 들리는 크기가 비슷하게(봉우리가 아니라 들리는 대역 크기로, -4~+6dB 안)
  //  → -66dB 아래 꼬리 자르기 · 끝 10ms 페이드 · 넘치는 곳만 다시 부드럽게 누름
  function finish(x, peak) {
    let m = 0; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i]));
    if (!m) m = 1;
    const kc = 2, nc = Math.tanh(kc); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(kc * x[i] / m) / nc;
    const g = peak * Math.pow(10, Math.max(-4, Math.min(6, -18 - bandLoud(x))) / 20);
    let e = x.length - 1; while (e > 0 && Math.abs(x[e]) < 0.0005) e--;
    const n = Math.max(1, Math.min(x.length, e + Math.round(0.01 * SR))), f = Math.round(0.01 * SR), d = new Float32Array(n);
    for (let i = 0; i < n; i++) { const v = x[i] * g * (i > n - f ? (n - i) / f : 1); d[i] = Math.abs(v) > 0.6 ? Math.sign(v) * (0.6 + 0.37 * Math.tanh((Math.abs(v) - 0.6) / 0.37)) : v; }
    return d;
  }
  // 소리 하나: 총 id · 조리법 이름 r · 변형 번호 v (같은 값이면 늘 같은 소리)
  function render(id, r, v) {
    const Vc = voice(id), E = Bench(0.6, hash(id + r) ^ Math.imul(v + 1, 0x9e3779b1), Vc);
    R[r](E, Vc);
    return finish(E.mix(Vc), PEAK[r] || 0.7);
  }
  return { render, R, VD, voice };
}
// ---------- 관리부: 뱅크 이름 · 미리 만들기(웹 워커 → 못 쓰면 메인 스레드 쉬는 틈) · 아직 없으면 그 자리에서 바로 만들기 ----------
const RlSnd = (() => {
  let ctx = null, bank = null, SR = 48000, core = null, wk = null, wkJob = null, wkT = 0;   // wk: null 아직 · Worker · false 못 씀
  const made = {};   // 뱅크 이름 → 만든 변형 번호들
  // 내 총일 때 소리가 나는 쪽 (왼손 = 탄창 · 오른손 = 손잡이 · 볼트)
  const PAN = { magRelease: -0.2, magOut: -0.28, magIn: -0.18, magSeat: -0.12, magInAk: -0.18, magRock: -0.1, magKnock: -0.15, chargeBack: 0.12, chargeFwd: 0.05, boltUp: 0.22, boltBack: 0.25, boltFwd: 0.22, boltDown: 0.2,
    roundIn: 0.12, clipIn: 0.15, clipStrip: 0.12, clipEject: 0.2, pumpBack: -0.12, pumpFwd: -0.1, rackBack: -0.12, rackFwd: -0.08, shellIn: -0.12, breakOpen: 0.1, leverDown: 0.15, leverUp: 0.12, gateIn: 0.18, coverOpen: -0.08, boxOut: -0.28, boxIn: -0.22, boxSeat: -0.15,
    drumLatch: -0.2, drumOut: -0.3, drumIn: -0.22, drumSeat: -0.18, panLatch: -0.1, panOff: -0.15, panOn: -0.12, selector: 0.2 };
  // 한 번 장전에 여러 번 나는 소리는 여러 가지 (같은 소리가 되풀이되지 않게) — 한 발씩 넣는 소리 3 · 조정간 2
  //  사격 사이 노리쇠 · 펌프 · 레버는 v38.03 부터 01_audio.js 옛 소리(총소리의 일부)라 여기 볼트 · 펌프 · 레버는 장전 때 한 번 — 변형 하나
  const NVAR = { roundIn: 3, shellIn: 3, gateIn: 3, selector: 2 };
  // 총마다 미리 만들 소리 (06_combat.js RL_TL · reloadPlan · CYCLE 과 같은 줄거리 — 빠진 것이 있어도 필요할 때 바로 만든다)
  const MAG = ['magRelease', 'magOut', 'magIn', 'magSeat'], AK = ['magRelease', 'magOut', 'magInAk', 'magRock'], CH = ['chargeBack', 'chargeFwd'], BOLT = ['boltUp', 'boltBack', 'boltFwd', 'boltDown'], BELT = ['coverOpen', 'boxOut', 'boxIn', 'boxSeat', 'beltLay', 'coverClose', ...CH];
  const EV = {
    m416: [...MAG, ...CH, 'selector'], aug: [...MAG, ...CH, 'selector'], groza: [...MAG, ...CH, 'selector'], vk9: [...MAG, ...CH, 'selector'], vector: [...MAG, 'selector', ...CH],
    akm: [...AK, ...CH, 'selector'], asm: [...AK, ...CH, 'selector'], bizon: [...AK, ...CH, 'selector'], mini14: [...AK, ...CH], slr: [...AK, ...CH], s12k: [...AK, ...CH],
    beryl: ['magKnock', 'magInAk', 'magRock', ...CH, 'selector', 'magDrop'], m16a4: ['magRelease', 'magIn', 'magSeat', 'boltCatch', 'selector', 'magDrop'],
    m249: BELT, mg3: [...BELT, 'selector'], dp28: ['panLatch', 'panOff', 'panOn', 'panSeat', ...CH], tommy: ['drumLatch', 'drumOut', 'drumIn', 'drumSeat', 'knobBack', 'selector'],
    m24: [...BOLT, 'roundIn'], kar98k: [...BOLT, 'roundIn', 'clipIn', 'clipStrip', 'clipEject', 'clipLand'], awm: [...MAG, ...BOLT], amr: [...MAG, ...BOLT], win94: ['gateIn', 'leverDown', 'leverUp'],
    s686: ['breakOpen', 'shellEject', 'shellIn', 'breakClose'], s1897: ['shellIn', 'rackBack', 'rackFwd', 'pumpBack', 'pumpFwd'], dbs: ['shellIn', 'rackBack', 'rackFwd', 'pumpBack', 'pumpFwd'],
    p19: [...MAG, 'slideBack', 'slideRelease'], deagle: [...MAG, 'slideStop'], mortar: ['shellIn'],
  };
  const OPEN = { chargeFwd: 'chargeFwdOpen' };
  const ALIAS = { mortar: { shellIn: 'bombIn' }, m16a4: { magRelease: 'magReleaseFree' }, dp28: OPEN, m249: OPEN, mg3: OPEN };   // 박격포 '한 발 넣기'는 포탄이 관을 내려감 · M16A4 는 멈치를 누르면 탄창이 저절로 빠짐
  // 쉬는 틈에 만드는 차례: 흔한 총부터
  const ORDER = ['m416', 'akm', 'p19', 'm16a4', 'beryl', 'vk9', 'aug', 'mini14', 'kar98k', 'm24', 's1897', 's686', 'deagle', 'vector', 'bizon', 'tommy', 'asm', 'groza', 's12k', 'slr', 'win94', 'dbs', 'm249', 'dp28', 'awm', 'amr', 'mg3', 'mortar'];
  const keyOf = (id, ev) => 'rl:' + id + ':' + ev, rOf = (id, ev) => (ALIAS[id] && ALIAS[id][ev]) || ev;
  // 계산한 소리 → AudioBuffer → 뱅크 (그 변형이 이미 있으면 버림 — 워커와 '바로 만들기'가 겹칠 때)
  function put(id, ev, v, x) {
    const k = keyOf(id, ev), m = made[k] || (made[k] = []);
    if (!m[v]) { m[v] = 1; const b = ctx.createBuffer(1, x.length, SR); b.getChannelData(0).set(x); (bank[k] || (bank[k] = [])).push(b); }
    return k;
  }
  const make = (id, ev, v) => put(id, ev, v, core.render(id, rOf(id, ev), v));
  const gap = (id, ev) => { const m = made[keyOf(id, ev)] || []; for (let v = 0; v < (NVAR[ev] || 1); v++) if (!m[v]) return v; return -1; };   // 아직 없는 변형
  // ---------- 미리 만들기 ----------
  let queue = [], busy = false, started = false;
  function next() {   // 다음에 만들 [총, 이벤트, 변형] — 그 총의 모든 소리 첫 변형을 먼저, 그다음 나머지 변형
    while (queue.length) {
      const id = queue[0];
      for (const ev of EV[id]) if (!(made[keyOf(id, ev)] || [])[0]) return [id, ev, 0];
      for (const ev of EV[id]) { const v = gap(id, ev); if (v >= 0) return [id, ev, v]; }
      queue.shift();
    }
    return null;
  }
  const drop = (id, why) => { console.warn('장전 소리 만들기 실패', id, why); queue = queue.filter((g) => g !== id); };
  // 웹 워커: 계산을 다른 스레드에서 — 휴대폰은 소리 하나에 수십 ms 라 경기 중에도 화면이 끊기지 않게
  function startWorker() {
    if (wk !== null) return;
    wk = false;
    try {
      if (typeof Worker === 'undefined' || typeof Blob === 'undefined' || !window.URL) return;
      const src = 'const core = (' + RL_CORE.toString() + ')(' + SR + ');\nonmessage = (e) => { const [id, r, v] = e.data; try { const x = core.render(id, r, v); postMessage([x], [x.buffer]); } catch (err) { postMessage([null, String((err && err.message) || err)]); } };';
      const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
      wk = new Worker(url);
      wk.onmessage = (e) => { const [x, err] = e.data, job = wkJob; wkJob = null; clearTimeout(wkT); if (job) { if (x) put(job[0], job[1], job[2], x); else drop(job[0], err); } feed(); };
      wk.onerror = (e) => { if (e && e.preventDefault) e.preventDefault(); giveUp('오류 ' + ((e && e.message) || '')); };
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) { wk = false; }
  }
  // 워커를 못 쓰면(막힘 · 오류 · 응답 없음) 메인 스레드 쉬는 틈으로
  function giveUp(why) { console.warn('장전 소리 워커를 못 써서 쉬는 틈에 만듭니다', why); try { if (wk) wk.terminate(); } catch (e) { /* 이미 닫힘 */ } wk = false; wkJob = null; clearTimeout(wkT); if (started) run(); }
  function feed() {
    if (!wk || wkJob) return;
    const job = next(); if (!job) return;
    wkJob = job; wk.postMessage([job[0], rOf(job[0], job[1]), job[2]]);
    clearTimeout(wkT); wkT = setTimeout(() => giveUp('응답 없음'), 8000);
  }
  // 메인 스레드 쉬는 틈 (워커를 못 쓸 때): 쉬는 시간이 넉넉할 때만(한 번에 약 6ms 넘지 않게) · 넉넉한 틈이 1.5초 넘게 안 오면(경기 중) 하나는 만듦 · rIC 가 없으면 0.25초에 하나
  let lastMk = 0;
  const ric = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 250));
  function run() {
    if (busy || !ctx || wk) return; busy = true;
    const step = (dl) => {
      let job = next(); if (!job) { busy = false; return; }
      const idle = dl && dl.timeRemaining && !dl.didTimeout;
      const t0 = performance.now();
      if (idle && dl.timeRemaining() < 10 && t0 - lastMk < 1500) { ric(step); return; }
      lastMk = t0;
      do { try { make(job[0], job[1], job[2]); } catch (e) { drop(job[0], e); } job = next(); }
      while (job && idle && performance.now() - t0 < 6 && dl.timeRemaining() > 10);
      if (job) ric(step); else busy = false;
    };
    ric(step);
  }
  const go = () => (wk ? feed() : run());
  function want(id) { if (!EV[id] || !ctx) return; queue = queue.filter((g) => g !== id); queue.unshift(id); if (started) go(); }
  return {
    // Audio.init: 워커가 되면 총성 뱅크와 함께 바로 시작 (흔한 총부터)
    init(c, b) {
      ctx = c; bank = b; SR = c.sampleRate; core = RL_CORE(SR);
      startWorker(); if (wk) { started = true; for (const id of ORDER) if (!queue.includes(id)) queue.push(id); feed(); }
    },
    // 총성 뱅크를 다 만든 뒤: 모든 총을 차례로 (워커를 못 쓰면 여기서부터 쉬는 틈에)
    pump() { if (!ctx) return; started = true; for (const id of ORDER) if (!queue.includes(id)) queue.push(id); go(); },
    // 이 총을 먼저 (주웠을 때 · 바꿨을 때)
    want,
    // Audio.mech · Audio.brass 가 부르는 곳: 이 장전 이벤트를 맡으면 뱅크 이름을 돌려준다. 모르는 총은 M416 목소리로
    //  아직 없으면 그 총을 먼저 만들게 하고 — 워커가 없을 때 내 총(own)만 지금 바로 만들고(PC 약 5~40ms), 나머지는 같은 조리법 · 같은 노리쇠 방식의 다른 총 소리를 빌림(없으면 이번엔 조용히)
    key(ev, wid, own) {
      if (!core) return null;
      const id = core.VD[wid] ? wid : 'm416', k = keyOf(id, ev);
      if (!core.R[rOf(id, ev)]) return null;
      if (bank[k] && bank[k].length) return k;
      want(id);
      if (own && !wk) { try { return make(id, ev, Math.max(0, gap(id, ev))); } catch (e) { console.warn('장전 소리 만들기 실패', id, ev, e); return null; } }
      const r = rOf(id, ev), op = !!core.VD[id].open;
      for (const g of ORDER) { const k2 = keyOf(g, ev); if (bank[k2] && bank[k2].length && rOf(g, ev) === r && !!core.VD[g].open === op) return k2; }
      return null;
    },
    vol: (wid) => (core && core.VD[wid] && core.VD[wid].vol) || 1,
    pan: (ev) => PAN[ev] || 0,
    EV, get VD() { return core && core.VD; }, get R() { return core && core.R; },
    // 시험용: 뱅크에 넣지 않고 소리 하나 (AudioBuffer)
    _render(id, ev, v = 0) { const x = core.render(id, rOf(id, ev), v), b = ctx.createBuffer(1, x.length, SR); b.getChannelData(0).set(x); return b; },
    _voice: (id) => core.voice(id), get _wk() { return wk; },
  };
})();
Audio._rl = RlSnd;
