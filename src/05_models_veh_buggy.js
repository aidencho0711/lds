// ============================================================
// 05_models_veh_buggy.js — v42 새 차종 「버기」 기본 모델 · BuggyKit (자체 디자인 — 실제 회사 이름 · 배지 · 모양은 쓰지 않음)
//  · 2인승 롱 트래블 사막 버기: 드러난 관 프레임(롤 케이지 · 알루미늄 지붕 판 · 앞 프리런너 범퍼 · 비스듬한 뒤 케이지) + 유리섬유 차체
//    (낮은 앞 코 · 높이 띄운 펜더 · 옆 번호판 · 뒤 펜더) — 차체는 파랑, 케이지는 무광에 가까운 검정, 주황 띠
//  · 바퀴: 옆면이 불룩한 험지 타이어(가운데 · 어깨 블록 엇갈림 · 옆면 돌기) + 비드록 휠(볼트 고리 · 여섯 살 · 브레이크 디스크) — 휠은 바깥면만 짓고 오른쪽은 뒤집어 씀(wheelFlip)
//    긴 서스펜션: 앞 A 암 둘 + 코일오버(저장통) · 뒤 긴 트레일링 암 + 코일오버 둘 · 등속 축(고무 부츠)
//  · 실내(트인 옆으로 보임): 레이싱 버킷 둘(5점 벨트) · 핸들(04_motion.js WHEEL.buggy 고리) · 계기 판 · GPS 화면 · 순차 변속 레버 · 소화기 · 바닥 판
//  · 뒤: 드러난 엔진(헤드 덮개 둘 · 흡기 필터 · 배기 다발 → 소음기 둘) · 라디에이터와 팬 · 둥근 미등 · 안전 깃대
//  · 지붕 앞 LED 바 · 범퍼 위 둥근 전조등 둘 · 가상 이름 「DROPWORKS」 · 번호 07 (지어낸 것)
//  · 좌석 · 바퀴 축 [±0.82, 0.38, ±1.33] · wr 0.38 · 충돌 상자 · 물리는 08_vehicle.js VEH_TYPES.buggy · 08_vehicle_phys.js VPH.buggy
//  · 재질 다섯(도장 · 무광 · 금속 · 전조등 · 후미등) + 바퀴 4 × (타이어 · 휠) = 그리기 13
//  · 거리 단계(LOD): 같은 윤곽 · 색의 상자 · 굵은 관 모델 (vb.lo) · 바퀴 userData.lo (휠은 멀리서 숨김)
//  · MotoKit(05_models_veh_moto.js)의 도구를 쓴다 — 뒤 파일이라 지을 때(build) 찾음
// ============================================================
const BuggyKit = (() => {
  const { VB, mtx, tube, ball } = VehModels.kit, V3 = THREE.Vector3;
  // ---------- 치수 (08_vehicle.js VEH_TYPES.buggy 와 같음) ----------
  const WX = 0.82, WR = 0.38, ZF = 1.33, ZR = -1.33, RR = 0.215;   // 바퀴 가로 · 반지름 · 앞뒤 축 · 휠 반지름
  const SX = 0.38, SY = 0.55, SZ = -0.15;                          // 운전석 엉덩이 (동승석 −x)
  const SW = [0.38, 0.97, 0.42, 0.25, 0.155];                      // 핸들 고리 (04_motion.js WHEEL.buggy 와 같게)
  const DARK = 0x141517, RUB = 0x19191b;
  //  색 · 글자 기본값 (기본 버기) — v43 스킨은 build(o) 로 바꿈 (05_models_vskin_buggy.js): body 차체 · body2 코 아래 · cage 관 · line 보닛 가운데 줄(null = 없음) · tip 코 끝 · band 옆판 아래 띠
  //   acc 포인트(핸들 단추 · 변속 손잡이 — coil · belt · flag · cap 이 따로 없으면 이것) · alu 지붕 판 · seat 좌석 천 · shell 좌석 껍데기 · head 엔진 덮개 · arm 서스펜션 암
  //   disc 번호 원판 · num 번호 · numC 그 색 · brand 옆 글자 · brandC 그 색 · ring 비드록 고리 · spoke 휠 살 · barrel 휠 통 · fend 펜더(없으면 차체) · bodyAt(p) 자리마다 차체 색(그라데이션)
  const DEF = { body: 0x1d5fc4, body2: 0x15468f, cage: 0x1b1d20, line: 0xeceff1, tip: 0xff6a1a, band: 0xff6a1a, acc: 0xff6a1a, alu: 0xa6acb2, seat: 0x2c2f34, shell: 0x17181a, head: 0xb3121e, arm: 0xc4c9ce,
    disc: 0xeceff1, num: '07', numC: DARK, brand: 'DROPWORKS', brandC: 0xeceff1, ring: 0xb8bdc2, spoke: 0x1c1e21, barrel: 0x2a2c30 };
  // fn(t) 로 지은 VB 를 행렬 m 으로 옮겨 dst 에 더함 (좌석 등받이 · 스페어 타이어)
  function xf(dst, m, fn) {
    const t = new VB(); fn(t); const nm = new THREE.Matrix3().getNormalMatrix(m), v = new V3();
    for (let i = 0; i < t.p.length; i += 3) { v.set(t.p[i], t.p[i + 1], t.p[i + 2]).applyMatrix4(m); dst.p.push(v.x, v.y, v.z); v.set(t.n[i], t.n[i + 1], t.n[i + 2]).applyMatrix3(nm).normalize(); dst.n.push(v.x, v.y, v.z); dst.c.push(t.c[i], t.c[i + 1], t.c[i + 2]); }
  }
  // ---------- 블록 글꼴 (가로 2 · 세로 4 칸 획) — 지어낸 이름 · 번호만 ----------
  const FONT = {
    D: [[0, 0, 0, 4], [0, 4, 1.4, 4], [0, 0, 1.4, 0], [2, 0.6, 2, 3.4], [1.4, 4, 2, 3.4], [1.4, 0, 2, 0.6]], R: [[0, 0, 0, 4], [0, 4, 2, 4], [2, 2, 2, 4], [0, 2, 2, 2], [0.8, 2, 2, 0]],
    O: [[0, 0, 0, 4], [2, 0, 2, 4], [0, 4, 2, 4], [0, 0, 2, 0]], P: [[0, 0, 0, 4], [0, 4, 2, 4], [2, 2, 2, 4], [0, 2, 2, 2]], W: [[0, 4, 0.45, 0], [0.45, 0, 1, 2.4], [1, 2.4, 1.55, 0], [1.55, 0, 2, 4]],
    K: [[0, 0, 0, 4], [0, 1.8, 2, 4], [0.7, 2.4, 2, 0]], S: [[0, 4, 2, 4], [0, 2, 0, 4], [0, 2, 2, 2], [2, 0, 2, 2], [0, 0, 2, 0]], '0': [[0, 0, 0, 4], [2, 0, 2, 4], [0, 4, 2, 4], [0, 0, 2, 0]], '7': [[0, 4, 2, 4], [2, 4, 0.8, 0]],
    //  v43 스킨 글자 · 번호
    A: [[0, 0, 0, 4], [2, 0, 2, 4], [0, 4, 2, 4], [0, 2, 2, 2]], C: [[0, 0, 0, 4], [0, 4, 2, 4], [0, 0, 2, 0]], E: [[0, 0, 0, 4], [0, 4, 2, 4], [0, 2, 1.5, 2], [0, 0, 2, 0]], I: [[1, 0, 1, 4], [0.3, 4, 1.7, 4], [0.3, 0, 1.7, 0]],
    L: [[0, 0, 0, 4], [0, 0, 2, 0]], N: [[0, 0, 0, 4], [0, 4, 2, 0], [2, 0, 2, 4]], T: [[0, 4, 2, 4], [1, 0, 1, 4]], U: [[0, 0, 0, 4], [2, 0, 2, 4], [0, 0, 2, 0]], V: [[0, 4, 1, 0], [1, 0, 2, 4]],
    '1': [[1, 0, 1, 4], [0.3, 3.3, 1, 4], [0.3, 0, 1.7, 0]], '2': [[0, 4, 2, 4], [2, 2, 2, 4], [0, 2, 2, 2], [0, 0, 0, 2], [0, 0, 2, 0]], '3': [[0, 4, 2, 4], [2, 0, 2, 4], [0.6, 2, 2, 2], [0, 0, 2, 0]], '4': [[0, 2, 0, 4], [0, 2, 2, 2], [2, 0, 2, 4]],
    '5': [[0, 4, 2, 4], [0, 2, 0, 4], [0, 2, 2, 2], [2, 0, 2, 2], [0, 0, 2, 0]], '6': [[0, 0, 0, 4], [0, 4, 2, 4], [0, 2, 2, 2], [2, 0, 2, 2], [0, 0, 2, 0]], '8': [[0, 0, 0, 4], [2, 0, 2, 4], [0, 4, 2, 4], [0, 2, 2, 2], [0, 0, 2, 0]],
    '9': [[0, 2, 0, 4], [0, 4, 2, 4], [2, 0, 2, 4], [0, 2, 2, 2], [0, 0, 2, 0]],
  };
  //  O 가운데 · R 읽는 방향 · U 글자 위 · N 바깥 법선 · h 글자 높이 (면에서 1.5 mm 띄움)
  function text(vb, tri, str, h, O, R, U, N, col) {
    const g = h / 4, adv = 3.4 * g, th = 0.8 * g, u0 = -(str.length * adv - 1.4 * g) / 2;
    const P = (u, v) => [0, 1, 2].map((k) => O[k] + R[k] * u + U[k] * v + N[k] * 0.0015);
    for (let i = 0; i < str.length; i++) for (const [x0, y0, x1, y1] of FONT[str[i]] || []) {
      const ax = u0 + i * adv + x0 * g, ay = (y0 - 2) * g, bx = u0 + i * adv + x1 * g, by = (y1 - 2) * g, L = Math.hypot(bx - ax, by - ay) || 1, dx = (bx - ax) / L * th / 2, dy = (by - ay) / L * th / 2;
      const a = P(ax - dx - dy, ay - dy + dx), b = P(bx + dx - dy, by + dy + dx), c = P(bx + dx + dy, by + dy - dx), d = P(ax - dx + dy, ay - dy - dx);
      tri(vb, a, b, c, col, N); tri(vb, a, c, d, col, N);
    }
  }

  // ---------- 바퀴 ----------
  //  험지 타이어: 불룩한 옆면(가장 넓은 곳 ±0.157) + 가운데 블록 · 엇갈린 어깨 블록 · 옆면 돌기 (축 x · 양쪽 면 같게)
  function tyreVB(MK, t, seg = 18, nk = 14) {
    const prof = [[-0.118, RR - 0.004], [-0.15, 0.262], [-0.157, 0.3], [-0.142, 0.342], [0, 0.358], [0.142, 0.342], [0.157, 0.3], [0.15, 0.262], [0.118, RR - 0.004]];
    MK.latheX(t, prof, seg, (p, i) => (i === 2 || i === 6 ? 0x232326 : i === 0 || i === 8 ? 0x0f0f10 : RUB), (p) => { const r = Math.hypot(p[1], p[2]) || 1; return [p[0], p[1] / r * (r - 0.29), p[2] / r * (r - 0.29)]; });
    const da = TAU / nk;
    for (let k = 0; k < nk; k++) {
      const a = k * da, b = a + da / 2;
      MK.knob(t, -0.052, 0.052, 0.35, WR, a, da * 0.42, 0x1d1d1f);                                 // 가운데 블록
      for (const s of [1, -1]) MK.knob(t, s * 0.064, s * 0.148, 0.344, WR - 0.004, b, da * 0.46, 0x1d1d1f);   // 어깨 블록 (반 칸 엇갈림)
      if (k % 2 === 0) for (const s of [1, -1]) MK.knob(t, s * 0.146, s * 0.166, 0.29, 0.336, b, da * 0.34, 0x202022);   // 옆면 돌기
    }
  }
  //  비드록 휠 (바깥 +x 쪽만 자세히 — 오른쪽 바퀴는 x 를 뒤집어 씀 · wheelFlip): 통 · 볼트 고리(깎은 은색) · 여섯 살 · 허브 · 주황 덮개
  //    · 살 사이로 보이는 브레이크 디스크 · 안쪽은 어두운 막음판
  function rimVB(MK, m, seg = 14, P = DEF) {
    MK.latheX(m, [[-0.118, RR - 0.002], [-0.11, RR - 0.018], [0, RR - 0.024], [0.11, RR - 0.018], [0.118, RR - 0.002]], seg, P.barrel, (p) => [0, -p[1], -p[2]]);   // 통 (안쪽을 봄)
    MK.annX(m, 0.02, 0, 0, 0.065, 0.152, 12, 0x8d9196, 0.016);              // 브레이크 디스크
    MK.annX(m, -0.06, 0, 0, 0, RR - 0.02, 10, 0x18191b, 0.004, false);       // 안쪽 막음판
    MK.annX(m, 0.104, 0, 0, 0.172, 0.222, seg, P.ring, 0.014);            // 비드록 고리
    MK.annX(m, 0.092, 0, 0, 0.152, 0.176, seg, 0x1f2124, 0.012, false);     // 살을 잇는 안쪽 테
    for (let k = 0; k < 10; k++) { const a = (k + 0.5) / 10 * TAU; m.add(new THREE.BoxGeometry(0.012, 0.014, 0.014), mtx(0.114, Math.cos(a) * 0.197, Math.sin(a) * 0.197, a, 0, 0), 0x6f747a); }   // 볼트
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; m.add(new THREE.BoxGeometry(0.026, 0.112, 0.034), mtx(0.081, Math.cos(a) * 0.106, Math.sin(a) * 0.106, a, 0, 0), P.spoke); }   // 살 (축에서 바깥으로)
    MK.annX(m, 0.082, 0, 0, 0, 0.07, 10, P.spoke, 0.024, true);            // 허브 면
    const cap = new THREE.CylinderGeometry(0.026, 0.03, 0.016, 8); cap.rotateZ(Math.PI / 2); m.add(cap, mtx(0.1, 0, 0), P.cap !== undefined ? P.cap : P.acc);   // 가운데 덮개 (기본 주황)
  }
  function wheelGeo(MK, P = DEF) {
    const t = new VB(), m = new VB(); tyreVB(MK, t); rimVB(MK, m, 14, P);
    const tire = t.build(), rim = m.build(), lo = new VB(), g = new THREE.CylinderGeometry(WR - 0.006, WR - 0.006, 0.3, 10); g.rotateZ(Math.PI / 2); lo.add(g, null, RUB);
    for (const s of [1, -1]) { const d = new THREE.CircleGeometry(0.2, 8); d.rotateY(s * Math.PI / 2); lo.add(d, mtx(s * 0.152, 0, 0), 0x2b2d30); }
    tire.userData.lo = lo.build(); rim.userData.lo = 0;
    return { tire, rim };
  }

  // ============================================================
  function build(o = {}) {
    const MK = MotoKit, { tri, sweep, smooth, rod, loftZ, shell, slab, mixC } = MK, { sub, add, mul, nrm, dot, cross } = MK.V;
    const P = Object.assign({}, DEF, o); for (const k of ['coil', 'belt', 'flag', 'cap']) if (P[k] === undefined) P[k] = P.acc;
    const { body: BODY, body2: BODY2, cage: CAGE, acc: ACC, alu: ALU } = P, BC = typeof P.bodyAt === 'function' ? P.bodyAt : () => BODY, FC = P.fend !== undefined ? () => P.fend : BC;
    const GL = new VB();   // v43 빛나는 부분 (스킨의 네온 선 · 용암 균열 · 경광등) — 'glow' 재질 (빛을 받지 않고 제 색 그대로)
    const pt = new VB(), mt = new VB(), me = new VB(), lp = new VB(), tl = new VB();   // 도장(차체 · 케이지) · 무광(실내 · 고무) · 금속(서스펜션 · 엔진 · 판) · 전조등 · 후미등
    const lpt = new VB(), lmt = new VB(), lme = new VB();                              // 멀리서 (같은 색 · 굵은 모양)
    const mir = (p) => [-p[0], p[1], p[2]];
    const both = (fn) => { for (const s of [1, -1]) fn(s); };
    const bar = (pts, r, k = 3, col = CAGE, vb = pt) => sweep(vb, k ? smooth(pts, k) : pts, r, col, 6);   // 케이지 관 (굽은 곳은 매끈하게)
    const barLo = (pts, r = 0.03, col = CAGE) => sweep(lpt, pts, r, col, 4);
    const sx = (s, p) => [s * p[0], p[1], p[2]];

    // ============ 1) 프레임 · 롤 케이지 (도장 VB — 검정 관) ============
    const MH = [[0.74, 0.4, -0.5], [0.745, 1.28, -0.56], [0.69, 1.52, -0.585], [0.56, 1.612, -0.595], [0.25, 1.632, -0.6]];   // 주 후프 (왼쪽 반)
    const FH = [[0.745, 0.4, 0.86], [0.745, 0.93, 0.8], [0.66, 1.46, 0.37], [0.56, 1.605, 0.29], [0.25, 1.626, 0.275]];          // 앞 후프 · A 필러 (왼쪽 반)
    bar([...MH, ...MH.slice().reverse().map(mir)], 0.026); bar([...FH, ...FH.slice().reverse().map(mir)], 0.025);
    both((s) => {
      bar([sx(s, [0.56, 1.608, 0.29]), sx(s, [0.56, 1.614, -0.595])], 0.024, 0);                     // 지붕 옆 관
      bar([sx(s, [0.745, 0.4, 0.86]), sx(s, [0.74, 0.4, -0.5])], 0.027, 0);                           // 아래 옆 관 (로커)
      bar([sx(s, [0.745, 0.93, 0.8]), sx(s, [0.745, 0.95, 0.2]), sx(s, [0.745, 0.96, -0.54])], 0.022, 2);   // 어깨 관
      bar([sx(s, [0.745, 0.43, 0.68]), sx(s, [0.745, 0.9, 0.05])], 0.018, 0);                         // 문 대각 관
      bar([sx(s, [0.745, 0.4, 0.86]), sx(s, [0.4, 0.4, 1.02])], 0.024, 0);                            // 앞 아래 모서리
      bar([sx(s, [0.4, 0.4, 1.02]), sx(s, [0.34, 0.44, 1.5]), sx(s, [0.3, 0.52, 1.96])], 0.024, 2);    // 앞 아래 레일
      bar([sx(s, [0.745, 0.93, 0.8]), sx(s, [0.5, 1.02, 1.12]), sx(s, [0.45, 1.06, 1.32]), sx(s, [0.36, 0.92, 1.78]), sx(s, [0.3, 0.84, 1.99])], 0.023, 3);   // 앞 위 관 → 쇼크 탑
      bar([sx(s, [0.45, 1.06, 1.32]), sx(s, [0.36, 0.44, 1.32])], 0.02, 0);                           // 앞 쇼크 탑 기둥
      bar([sx(s, [0.4, 0.4, -0.5]), sx(s, [0.42, 0.42, -1.2]), sx(s, [0.44, 0.47, -1.96])], 0.024, 2); // 뒤 아래 레일
      bar([sx(s, [0.56, 1.612, -0.595]), sx(s, [0.55, 1.42, -0.98]), sx(s, [0.52, 1.2, -1.38]), sx(s, [0.47, 0.96, -1.97])], 0.024, 3);   // 뒤 케이지 (비스듬히)
      bar([sx(s, [0.745, 0.96, -0.54]), sx(s, [0.6, 0.9, -1.0]), sx(s, [0.5, 0.78, -1.6]), sx(s, [0.46, 0.6, -1.97])], 0.02, 3);     // 뒤 가운데 관
      bar([sx(s, [0.52, 1.2, -1.38]), sx(s, [0.43, 0.46, -1.36])], 0.02, 0);                          // 뒤 쇼크 탑 기둥
      bar([sx(s, [0.74, 0.4, -0.5]), sx(s, [0.4, 0.4, -0.5])], 0.022, 0);
      bar([sx(s, [0.47, 0.96, -1.97]), sx(s, [0.46, 0.5, -1.97])], 0.022, 0);                         // 뒤 범퍼 세로
      bar([sx(s, [0.3, 0.84, 1.99]), sx(s, [0.32, 0.56, 2.04])], 0.022, 0);                            // 앞 범퍼 세로
    });
    bar([[-0.745, 0.4, 0.86], [0.745, 0.4, 0.86]], 0.024, 0); bar([[-0.745, 0.93, 0.8], [0.745, 0.93, 0.8]], 0.024, 0);   // 앞 칸막이 아래 · 대시 관
    bar([[-0.745, 1.16, -0.56], [0.745, 1.16, -0.56]], 0.022, 0);                                      // 어깨띠 관
    bar([[0.72, 0.44, -0.52], [-0.6, 1.56, -0.59]], 0.019, 0);                                         // 주 후프 대각
    bar([[-0.45, 1.06, 1.32], [0.45, 1.06, 1.32]], 0.02, 0); bar([[-0.52, 1.2, -1.38], [0.52, 1.2, -1.38]], 0.022, 0); bar([[-0.55, 1.42, -0.98], [0.55, 1.42, -0.98]], 0.02, 0);
    bar([[-0.47, 0.96, -1.97], [0.47, 0.96, -1.97]], 0.024, 0);
    // 앞 프리런너 범퍼 (둥글게 감싼 관 + 위 고리) · 뒤 범퍼
    bar([[-0.56, 0.6, 1.94], [-0.5, 0.56, 2.07], [-0.2, 0.55, 2.12], [0.2, 0.55, 2.12], [0.5, 0.56, 2.07], [0.56, 0.6, 1.94]], 0.028, 3);
    bar([[-0.46, 0.56, 2.08], [-0.4, 0.78, 2.07], [-0.3, 0.86, 2.0], [0.3, 0.86, 2.0], [0.4, 0.78, 2.07], [0.46, 0.56, 2.08]], 0.022, 3);
    bar([[-0.62, 0.55, -1.9], [-0.56, 0.5, -2.05], [0.56, 0.5, -2.05], [0.62, 0.55, -1.9]], 0.028, 3);
    for (const x of [0.4, -0.4]) bar([[x, 0.4, 1.02], [x, 0.4, -0.5]], 0.026, 0);                      // 바닥 아래 레일
    // 멀리서: 주요 관만 (4각 단면 · 굽지 않음)
    barLo([...MH, ...MH.slice().reverse().map(mir)], 0.034); barLo([...FH, ...FH.slice().reverse().map(mir)], 0.032);
    both((s) => { barLo([sx(s, [0.56, 1.61, 0.29]), sx(s, [0.56, 1.61, -0.595])]); barLo([sx(s, [0.745, 0.4, 0.86]), sx(s, [0.74, 0.4, -0.5])]); barLo([sx(s, [0.745, 0.93, 0.8]), sx(s, [0.745, 0.96, -0.54])], 0.026);
      barLo([sx(s, [0.56, 1.612, -0.595]), sx(s, [0.52, 1.2, -1.38]), sx(s, [0.47, 0.96, -1.97])]); barLo([sx(s, [0.745, 0.93, 0.8]), sx(s, [0.45, 1.06, 1.32]), sx(s, [0.3, 0.84, 1.99])], 0.028); });
    barLo([[-0.5, 0.56, 2.08], [0.5, 0.56, 2.08]], 0.036); barLo([[-0.56, 0.5, -2.04], [0.56, 0.5, -2.04]], 0.036);

    // ============ 2) 유리섬유 차체 (도장 VB) ============
    //  앞 코: 단면 로프트 — 위는 둥근 보닛, 아래는 흙받이 판까지 · 가운데 흰 줄 · 주황 끝
    const nose = [[0.84, 0.74, 0.43, 0.2, 0.3], [1.0, 0.74, 0.42, 0.19, 0.29], [1.35, 0.72, 0.39, 0.15, 0.25], [1.65, 0.7, 0.35, 0.12, 0.2], [1.88, 0.68, 0.3, 0.09, 0.15], [2.0, 0.67, 0.24, 0.06, 0.11]];
    const noseC = (p) => (Math.abs(p[0]) < 0.07 && p[1] > 0.78 ? (P.line === null ? BC(p) : P.line) : p[1] < 0.6 ? BODY2 : p[2] > 1.93 ? P.tip : BC(p));
    loftZ(pt, nose, noseC, 18, 3.2);
    loftZ(lpt, [nose[0], nose[2], nose[5]], (p) => (p[1] < 0.6 ? BODY2 : BC(p)), 8, 3.2);
    // 보닛 위 공기 구멍 (양쪽 넷씩 · 어두운 틈): 보닛 윗면 높이 = 단면 가운데 + 위 높이 × (1 − (x / 반폭)^n)^(1/n)
    const hoodY = (x, z) => { let i = 0; while (i < nose.length - 2 && z > nose[i + 1][0]) i++; const a = nose[i], b = nose[i + 1], t = clamp((z - a[0]) / (b[0] - a[0]), 0, 1), L = (k) => a[k] + (b[k] - a[k]) * t;
      return L(1) + L(3) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / L(2), 3.2)), 1 / 3.2); };
    both((s) => { for (let k = 0; k < 4; k++) { const z = 1.2 + k * 0.065, y = hoodY(s * 0.21, z + 0.015); mt.add(new THREE.BoxGeometry(0.17, 0.012, 0.026), mtx(s * 0.21, y - 0.002, z + 0.015, 0, 0, -s * 0.2), 0x0c0d0e); } });
    //  앞 펜더: 바퀴 위로 높이 띄운 얇은 껍데기 (바퀴가 오르내릴 자리) + 코와 잇는 받침
    const arcP = (zc, r, a0, a1, n) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([0, WR + Math.sin(a) * r, zc + Math.cos(a) * r]); } return o; };
    both((s) => {
      for (const [zc, a0, a1, col] of [[ZF, 0.42, 2.62, FC], [ZR, 0.5, 2.72, FC]]) {
        const P = arcP(zc, 0.56, a0, a1, 11).map((p) => [s * (WX - 0.01), p[1], p[2]]);
        shell(pt, P, 0.185, 0.035, 0.012, col, [0, 1, 0], 5);
        shell(lpt, arcP(zc, 0.56, a0, a1, 4).map((p) => [s * (WX - 0.01), p[1], p[2]]), 0.185, 0.03, 0.02, col, [0, 1, 0], 3);
      }
      // 펜더 받침 (프레임에 묶는 판 · 검정)
      for (const z of [ZF - 0.22, ZF + 0.22, ZR - 0.24, ZR + 0.24]) me.box(s * 0.46, 0.86, z - 0.012, s * 0.64, 0.9, z + 0.012, DARK);
    });
    //  v43 옆판 (그라데이션 차체용 — slab 은 삼각형마다 한 색): 윤곽 O([[z, y], …])의 z 칸 nz × y 칸(띠 0.42~0.48 + 셋) 격자 · 바깥면 깊이 f(z, y) · 두께 t · 정점마다 col(z, y) · 안쪽 면 · 둘레 벽
    const _c = new THREE.Color(), pv = (vb, p, n, hex) => { vb.p.push(p[0], p[1], p[2]); vb.n.push(n[0], n[1], n[2]); _c.setHex(hex); vb.c.push(_c.r, _c.g, _c.b); };
    const tri3 = (vb, a, b, c, ca, cb, cc, want) => { let n = nrm(cross(sub(b, a), sub(c, a))); if (dot(n, want) < 0) { [b, c] = [c, b]; [cb, cc] = [cc, cb]; n = mul(n, -1); } pv(vb, a, n, ca); pv(vb, b, n, cb); pv(vb, c, n, cc); };
    const panel = (vb, O, f, t, col, s, nz = 14) => {
      const T = O.filter((q) => q[1] > 0.5).sort((a, b) => b[0] - a[0]), z0 = Math.min(...O.map((q) => q[0])), z1 = Math.max(...O.map((q) => q[0])), NK = 5;
      const top = (z) => { if (z >= T[0][0]) return T[0][1]; for (let i = 0; i < T.length - 1; i++) if (z >= T[i + 1][0]) return T[i][1] + (T[i + 1][1] - T[i][1]) * (T[i][0] - z) / (T[i][0] - T[i + 1][0]); return T[T.length - 1][1]; };
      const Z = [], G = [], H = [], yAt = (z, k) => (k === 0 ? 0.42 : k === 1 ? 0.48 : 0.48 + (top(z) - 0.48) * (k - 1) / 3);
      for (let i = 0; i <= nz; i++) { const z = z1 - (z1 - z0) * i / nz, g = [], h = []; for (let k = 0; k < NK; k++) { const y = yAt(z, k), d = f(z, y); g.push([s * d, y, z]); h.push([s * (d - t), y, z]); } Z.push(z); G.push(g); H.push(h); }
      const cc = (i, k, band) => col(Z[i], band ? 0.45 : yAt(Z[i], k)), out = [s, 0, 0], inn = [-s, 0, 0];   // 띠 칸은 네 꼭짓점 모두 띠 색 (경계가 번지지 않게)
      for (let i = 0; i < nz; i++) for (let k = 0; k < NK - 1; k++) {
        const b = k === 0, c00 = cc(i, k, b), c10 = cc(i + 1, k, b), c01 = cc(i, k + 1, b), c11 = cc(i + 1, k + 1, b);
        for (const [Q, w] of [[G, out], [H, inn]]) { tri3(vb, Q[i][k], Q[i + 1][k], Q[i + 1][k + 1], c00, c10, c11, w); tri3(vb, Q[i][k], Q[i + 1][k + 1], Q[i][k + 1], c00, c11, c01, w); }
      }
      const wall = (a0, a1, b0, b1, ca, cb, w) => { tri3(vb, a0, a1, b1, ca, ca, cb, w); tri3(vb, a0, b1, b0, ca, cb, cb, w); };
      for (let i = 0; i < nz; i++) { wall(G[i][0], H[i][0], G[i + 1][0], H[i + 1][0], cc(i, 0, true), cc(i + 1, 0, true), [0, -1, 0]); wall(G[i][NK - 1], H[i][NK - 1], G[i + 1][NK - 1], H[i + 1][NK - 1], cc(i, NK - 1), cc(i + 1, NK - 1), [0, 1, 0]); }
      for (let k = 0; k < NK - 1; k++) { const b = k === 0; wall(G[0][k], H[0][k], G[0][k + 1], H[0][k + 1], cc(0, k, b), cc(0, k + 1, b), [0, 0, 1]); wall(G[nz][k], H[nz][k], G[nz][k + 1], H[nz][k + 1], cc(nz, k, b), cc(nz, k + 1, b), [0, 0, -1]); }
    };
    //  옆 판 (문 아래 · 번호판): 바깥으로 살짝 볼록한 판 · 흰 원판 위 07 · 아래 주황 띠 · DROPWORKS
    const sideF = (u, v) => 0.762 + 0.012 * Math.sin(clamp((v - 0.42) / 0.33, 0, 1) * Math.PI);
    const sideO = [[0.84, 0.42], [0.84, 0.76], [0.6, 0.79], [-0.2, 0.8], [-0.48, 0.79], [-0.5, 0.42]];
    both((s) => {
      if (P.bodyAt) panel(pt, sideO, sideF, 0.008, (z, y) => (y < 0.48 ? P.band : BC([s * 0.77, y, z])), s);   // v43 그라데이션 차체: 칸을 나눠 정점마다 색
      else slab(pt, sideO, sideF, 0.008, (u, v) => (v < 0.48 ? P.band : BODY), 'x', s);
      slab(lpt, [[0.84, 0.42], [0.84, 0.78], [-0.5, 0.79], [-0.5, 0.42]], () => 0.765, 0.01, BC([s * 0.77, 0.62, 0.17]), 'x', s);
      // 번호 원판 (흰색) + 07
      const cz = 0.18, cy = 0.63, X = s * (sideF(cz, cy) + 0.003), disc = new THREE.CircleGeometry(0.105, 18); disc.rotateY(s * Math.PI / 2); pt.add(disc, mtx(X, cy, cz, 0, 0, 0, 1, 1, 1.25), P.disc);
      text(P.numGlow ? GL : pt, tri, P.num, 0.11, [X + s * 0.001, cy, cz], [0, 0, -s], [0, 1, 0], [s, 0, 0], P.numC);
      text(P.brandGlow ? GL : pt, tri, P.brand, 0.034, [s * (sideF(0.2, 0.45) + 0.002), 0.452, 0.2], [0, 0, -s], [0, 1, 0], [s, 0, 0], P.brandC);
    });
    //  뒤 엔진 옆 덮개 (공기 구멍 줄) · 지붕 판(알루미늄 — 금속)
    both((s) => {
      slab(pt, [[-0.58, 0.44], [-0.58, 0.9], [-0.8, 0.86], [-0.98, 0.7], [-0.98, 0.44]], () => 0.7, 0.008, BC([s * 0.7, 0.66, -0.78]), 'x', s);
      for (let k = 0; k < 4; k++) mt.box(s * 0.7, 0.6 + k * 0.055, -0.92, s * 0.712, 0.625 + k * 0.055, -0.66, 0x0c0d0e);
    });
    const roof = [[0.27, 1.648, 0.55, 0.012, 0.006], [0.2, 1.652, 0.57, 0.014, 0.006], [-0.5, 1.654, 0.57, 0.014, 0.006], [-0.59, 1.65, 0.55, 0.012, 0.006]];
    loftZ(me, roof, ALU, 12, 6); loftZ(lme, roof, ALU, 6, 6);
    for (let k = 0; k < 5; k++) me.box(-0.5, 1.664, 0.12 - k * 0.15, 0.5, 1.672, 0.15 - k * 0.15, 0x8e949a);   // 지붕 판 갈비

    // ============ 3) 서스펜션 · 구동축 (금속 · 무광) ============
    const ARM = P.arm, COIL = P.coil, SHK = 0x2e3136;
    //  코일오버 (top → bot): 몸통 · 은색 축 · 스프링 받침 둘 · 굵은 코일(5 바퀴) · 옆 저장통 res — sp 0 = 스프링 없는 바이패스 쇼크
    const cov = (top, bot, sp, res) => {
      const d = sub(bot, top), at = (t) => add(top, mul(d, t));
      tube(me, at(0), at(0.6), 0.03, SHK, 6); rod(me, at(0.56), at(1), 0.012, 0xd6dade, 4);
      if (res) tube(me, add(at(0.04), res), add(at(0.34), res), 0.022, SHK, 6);
      if (!sp) return;
      tube(me, at(0.07), at(0.11), 0.054, SHK, 8); tube(me, at(0.89), at(0.93), 0.05, COIL, 8);
      const T = nrm(d); let U = Math.abs(T[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]; U = nrm(sub(U, mul(T, dot(U, T)))); const W = cross(T, U), n = 5, m = n * 5, P = [];
      for (let i = 0; i <= m; i++) { const t = i / m, q = t * n * TAU; P.push(add(at(0.11 + 0.78 * t), add(mul(U, Math.cos(q) * 0.045), mul(W, Math.sin(q) * 0.045)))); }
      sweep(me, P, 0.0095, COIL, 3);
    };
    both((s) => {
      // 앞: A 암 둘 (안쪽 두 점 → 바깥 볼 조인트) · 너클 · 코일오버 (저장통) · 조향 막대
      const uo = sx(s, [0.62, 0.6, ZF]), lo = sx(s, [0.64, 0.24, ZF]);
      for (const zz of [-0.17, 0.17]) { rod(me, sx(s, [0.34, 0.8, ZF + zz]), uo, 0.017, ARM, 6); rod(me, sx(s, [0.36, 0.44, ZF + zz * 1.2]), lo, 0.019, ARM, 6); }
      tube(me, uo, lo, 0.03, 0x3a3d42, 6); tube(me, sx(s, [0.6, 0.38, ZF]), sx(s, [0.7, 0.38, ZF]), 0.05, 0x3a3d42, 8);   // 너클 · 허브
      cov(sx(s, [0.45, 1.06, ZF - 0.03]), sx(s, [0.58, 0.29, ZF - 0.03]), 1, [s * 0.055, 0, 0]);
      rod(me, sx(s, [0.3, 0.5, ZF - 0.2]), sx(s, [0.62, 0.42, ZF - 0.16]), 0.011, ARM, 5);
      // 등속 축 + 고무 부츠
      rod(me, sx(s, [0.14, 0.42, ZF]), sx(s, [0.6, 0.38, ZF]), 0.016, 0x7d8288, 6);
      for (const x of [0.2, 0.55]) tube(mt, sx(s, [x - 0.04, 0.42 - (x - 0.14) * 0.087, ZF]), sx(s, [x + 0.04, 0.42 - (x + 0.06) * 0.087, ZF]), 0.032, RUB, 8, 0.02);
      // 뒤: 긴 트레일링 암 (안쪽 피벗 → 허브) · 레이디어스 막대 · 코일오버 둘 · 등속 축
      const hub = sx(s, [0.62, 0.38, ZR]);
      sweep(me, [sx(s, [0.42, 0.48, -0.46]), sx(s, [0.5, 0.43, -0.9]), hub], 0.03, ARM, 8, { ell: [1.6, 0.7] });
      rod(me, sx(s, [0.4, 0.42, -0.9]), sx(s, [0.6, 0.33, ZR + 0.05]), 0.014, ARM, 6);
      tube(me, sx(s, [0.56, 0.38, ZR]), sx(s, [0.7, 0.38, ZR]), 0.05, 0x3a3d42, 8);
      cov(sx(s, [0.5, 1.19, ZR + 0.09]), sx(s, [0.58, 0.34, ZR + 0.15]), 1, [s * 0.055, 0, 0]); cov(sx(s, [0.44, 1.19, ZR - 0.08]), sx(s, [0.52, 0.34, ZR - 0.02]), 0, 0);   // 코일오버 + 바이패스
      rod(me, sx(s, [0.16, 0.48, ZR]), sx(s, [0.6, 0.38, ZR]), 0.017, 0x7d8288, 6);
      for (const x of [0.22, 0.54]) tube(mt, sx(s, [x - 0.04, 0.47, ZR]), sx(s, [x + 0.04, 0.4, ZR]), 0.033, RUB, 8, 0.021);
      // 멀리서: 암 · 쇼크 한 줄씩
      rod(lme, sx(s, [0.36, 0.62, ZF]), sx(s, [0.64, 0.4, ZF]), 0.04, ARM, 3); rod(lme, sx(s, [0.45, 1.06, ZF]), sx(s, [0.58, 0.3, ZF]), 0.05, COIL, 3);
      rod(lme, sx(s, [0.42, 0.48, -0.46]), hub, 0.045, ARM, 3); rod(lme, sx(s, [0.5, 1.19, ZR]), sx(s, [0.58, 0.34, ZR]), 0.05, COIL, 3);
    });
    // 앞 · 뒤 차동기 · 바닥 보호판
    me.box(-0.15, 0.36, ZF - 0.12, 0.15, 0.52, ZF + 0.12, 0x5d6268); me.box(-0.3, 0.33, 1.55, 0.3, 0.36, 2.02, 0x7b8086, -0.25, 0, 0);

    // ============ 4) 실내 (무광 · 금속) ============
    me.box(-0.74, 0.355, -0.52, 0.74, 0.375, 0.86, 0x6c7177);                    // 바닥 판 (알루미늄)
    for (let k = 0; k < 9; k++) me.box(-0.7, 0.375, 0.78 - k * 0.15, 0.7, 0.381, 0.8 - k * 0.15, 0x868b91);   // 바닥 미끄럼 막이 줄
    me.box(-0.74, 0.375, 0.845, 0.74, 0.93, 0.86, 0x3b3f44);                     // 앞 칸막이
    me.box(-0.74, 0.375, -0.545, 0.74, 1.12, -0.525, 0x2f3236);                  // 뒤 칸막이 (엔진과 나눔)
    mt.box(-0.11, 0.375, -0.5, 0.11, 0.56, 0.72, 0x1d1f22);                       // 가운데 터널
    lme.box(-0.74, 0.355, -0.52, 0.74, 0.38, 0.86, 0x6c7177); lme.box(-0.74, 0.38, -0.545, 0.74, 1.1, -0.525, 0x2f3236);
    // 대시: 비스듬한 판 · 계기 묶음(운전석 앞) · 가운데 GPS 화면 · 스위치 줄
    //  판은 위가 앞으로 누움(dA) — 탄 사람 쪽 면 = 뒤 · 위를 봄 · dP(x, v, off): 판 가운데에서 위로 v · 면에서 off
    const dA = 0.45, dP = (x, v, off) => mtx(x, 0.83 + Math.cos(dA) * v + Math.sin(dA) * off, 0.75 + Math.sin(dA) * v - Math.cos(dA) * off, dA, 0, 0);
    const dS = (x, v, off) => mtx(x, 0.83 + Math.cos(dA) * v + Math.sin(dA) * off, 0.75 + Math.sin(dA) * v - Math.cos(dA) * off, dA, Math.PI, 0);   // 뒤를 보는 평면
    mt.add(new THREE.BoxGeometry(1.42, 0.26, 0.03), dP(0, 0, 0), 0x1a1b1e);
    mt.add(new THREE.BoxGeometry(0.3, 0.06, 0.1), dP(SX, 0.1, 0.05), 0x121315);    // 계기 후드
    mt.add(new THREE.PlaneGeometry(0.24, 0.075), dS(SX, 0.035, 0.017), 0x24566a);   // 계기 화면
    mt.add(new THREE.BoxGeometry(0.26, 0.17, 0.03), dP(0, 0.02, 0.03), 0x0e0f10);   // GPS 화면 틀
    mt.add(new THREE.PlaneGeometry(0.22, 0.13), dS(0, 0.02, 0.046), 0x2f6f4a);
    for (let k = 0; k < 6; k++) mt.add(new THREE.BoxGeometry(0.018, 0.03, 0.02), dP(-0.2 - k * 0.045, -0.06, 0.02), k % 2 ? 0xc8202a : 0x2a2c30);
    lmt.add(new THREE.BoxGeometry(1.42, 0.26, 0.04), dP(0, 0, 0), 0x1a1b1e);
    // 핸들: 고리 · 살 셋 · 빠른 탈착 허브 · 기둥 (WHEEL.buggy)
    {
      const [x, y, z, a, r] = SW, M = mtx(x, y, z, a, 0, 0);
      mt.add(new THREE.TorusGeometry(r, 0.019, 6, 18), M, 0x161718);
      xf(mt, M, (t) => { for (const q of [0, Math.PI, -Math.PI / 2]) { const g = new THREE.BoxGeometry(r, 0.024, 0.01); t.add(g, mtx(Math.cos(q) * r / 2, Math.sin(q) * r / 2, 0.006, 0, 0, q), 0x8e949a); }
        const h = new THREE.CylinderGeometry(0.034, 0.03, 0.06, 10); h.rotateX(Math.PI / 2); t.add(h, mtx(0, 0, 0.035), 0x2a2c30); const k = new THREE.CylinderGeometry(0.022, 0.022, 0.014, 10); k.rotateX(Math.PI / 2); t.add(k, mtx(0, 0, -0.004), ACC); });   // 살 셋 · 빠른 탈착 허브(앞) · 주황 단추(타는 사람 쪽)
      lmt.add(new THREE.TorusGeometry(r, 0.022, 3, 8), M, 0x161718);
      const nz = [0, -Math.sin(a), Math.cos(a)]; rod(me, add([x, y, z], mul(nz, 0.05)), add([x, y, z], mul(nz, 0.38)), 0.017, 0x55595e, 6);
    }
    // 변속 레버 · 손 브레이크 · 소화기 (빨강)
    rod(me, [0.06, 0.56, 0.18], [0.07, 0.86, 0.12], 0.009, 0x9aa0a6, 5); ball(mt, 0.07, 0.875, 0.118, 0.024, 0.03, 0.024, ACC, 10);
    rod(me, [-0.05, 0.56, -0.05], [-0.05, 0.82, -0.12], 0.009, 0x9aa0a6, 5);
    tube(mt, [0.0, 0.57, 0.56], [0.0, 0.57, 0.86], 0.045, 0xc01a22, 10); tube(me, [0.0, 0.57, 0.53], [0.0, 0.57, 0.56], 0.03, 0xb8bdc2, 8);
    // 거울: 가운데 (지붕 앞 관) · 양옆 (A 필러)
    me.box(-0.13, 1.54, 0.27, 0.13, 1.59, 0.29, 0x2a2c30); me.box(-0.12, 1.545, 0.262, 0.12, 1.585, 0.27, 0xd8e0e6);
    both((s) => { rod(me, sx(s, [0.7, 1.32, 0.48]), sx(s, [0.86, 1.3, 0.46]), 0.008, 0x2a2c30, 4); me.box(s * 0.84, 1.25, 0.43, s * 0.98, 1.35, 0.46, 0x1c1e21); me.box(s * 0.85, 1.26, 0.425, s * 0.97, 1.34, 0.43, 0xd8e0e6); });

    // ---------- 레이싱 버킷 (좌석 둘): 깔판 · 등받이 · 옆 받침 · 머리 날개 · 5점 벨트 (주황) ----------
    const SHELL = P.shell, PAD = P.seat, BELT = P.belt;
    both((s) => {
      const cx = s * SX, z0 = SZ;
      // 깔판 (엉덩이 높이보다 6 cm 아래) + 허벅지 받침
      loftZ(mt, [[z0 - 0.2, SY - 0.07, 0.2, 0.04, 0.05, 2.6, cx], [z0 - 0.15, SY - 0.06, 0.21, 0.05, 0.06, 2.6, cx], [z0 + 0.15, SY - 0.055, 0.205, 0.05, 0.06, 2.6, cx], [z0 + 0.27, SY - 0.05, 0.18, 0.04, 0.05, 2.6, cx]], (p) => (Math.abs(p[0] - cx) > 0.15 ? SHELL : PAD), 12);
      // 등받이: 아래(엉덩이 뒤)에서 위로 — 뒤로 12° 기욺 · 등받이 좌표: z = 위 · −y = 앞(앉는 쪽)
      const B = mtx(cx, SY - 0.08, z0 - 0.2, -Math.PI / 2 - 0.21, 0, 0);
      xf(mt, B, (t) => {
        loftZ(t, [[0, 0, 0.21, 0.07, 0.035], [0.12, 0, 0.215, 0.075, 0.035], [0.4, 0, 0.225, 0.07, 0.035], [0.6, 0, 0.19, 0.065, 0.035], [0.74, 0, 0.17, 0.06, 0.03]], (p) => (Math.abs(p[0]) > 0.16 ? SHELL : PAD), 12);
        for (const q of [1, -1]) loftZ(t, [[0.02, -0.05, 0.035, 0.03, 0.06, 2.6, q * 0.215], [0.35, -0.06, 0.04, 0.03, 0.07, 2.6, q * 0.225], [0.55, -0.035, 0.035, 0.03, 0.05, 2.6, q * 0.2], [0.66, -0.05, 0.03, 0.03, 0.08, 2.6, q * 0.17], [0.74, -0.05, 0.03, 0.03, 0.07, 2.6, q * 0.16]], SHELL, 8);
        // 벨트: 어깨 둘(등받이 구멍 → 아래로) · 금속 고리 (얇은 띠 — 앉으면 몸 속에 묻힘)
        for (const q of [1, -1]) { t.box(q * 0.07 - 0.024, -0.046, 0.3, q * 0.07 + 0.024, -0.04, 0.7, BELT); t.box(q * 0.06 - 0.015, -0.05, 0.4, q * 0.06 + 0.015, -0.047, 0.43, 0xb8bdc2); }
        t.box(-0.09, -0.05, 0.53, 0.09, -0.045, 0.6, 0x111214);   // 머리 구멍 아래 (어두운 판)
      });
      for (const q of [1, -1]) mt.box(cx + q * 0.13 - 0.022, SY - 0.025, z0 - 0.02, cx + q * 0.13 + 0.022, SY - 0.02, z0 + 0.12, BELT);   // 허리띠
      mt.box(cx - 0.035, SY - 0.03, z0 + 0.12, cx + 0.035, SY - 0.004, z0 + 0.17, 0xb8bdc2);   // 버클
      // 좌석 받침대
      me.box(cx - 0.17, 0.375, z0 - 0.18, cx + 0.17, SY - 0.1, z0 + 0.2, 0x2a2c30);
      // 멀리서: 상자 둘
      lpt.box(cx - 0.2, SY - 0.11, z0 - 0.22, cx + 0.2, SY - 0.02, z0 + 0.26, SHELL); lpt.add(new THREE.BoxGeometry(0.42, 0.74, 0.09), mtx(cx, SY + 0.28, z0 - 0.29, -0.21, 0, 0), SHELL);
    });

    // ============ 5) 엔진 · 뒤 (금속 · 무광) ============
    {
      const BLK = 0x8f959b, HEAD = P.head;
      me.box(-0.24, 0.4, -1.15, 0.24, 0.74, -0.68, BLK); me.box(-0.18, 0.4, -1.55, 0.18, 0.6, -1.15, 0x6e7379);   // 블록 · 변속기
      both((s) => {   // V 헤드 · 빨간 덮개 (DROPWORKS 없이 갈비 줄)
        me.add(new THREE.BoxGeometry(0.16, 0.12, 0.46), mtx(s * 0.2, 0.8, -0.915, 0, 0, s * 0.55), HEAD);
        for (let k = 0; k < 5; k++) me.add(new THREE.BoxGeometry(0.15, 0.01, 0.02), mtx(s * 0.22, 0.86, -0.75 - k * 0.085, 0, 0, s * 0.55), 0xd8d8d8);
        // 배기 다발: 머리 옆 → 아래 → 뒤 → 소음기 (열에 그을린 색)
        for (let k = 0; k < 4; k++) sweep(me, smooth([sx(s, [0.3, 0.72, -0.74 - k * 0.11]), sx(s, [0.38, 0.62, -0.78 - k * 0.11]), sx(s, [0.36, 0.5, -1.2]), sx(s, [0.27, 0.6, -1.55])], 2), 0.016, (t) => mixC(0xd6b98c, 0x5a4a3c, t), 4);
        tube(me, sx(s, [0.25, 0.64, -1.5]), sx(s, [0.25, 0.64, -1.92]), 0.075, 0x9da2a8, 10); tube(me, sx(s, [0.25, 0.64, -1.92]), sx(s, [0.25, 0.64, -2.04]), 0.038, 0x3a3d42, 8);   // 소음기 · 꼬리관
      });
      // 흡기 필터 (빨간 통 · 검은 망 끝)
      tube(me, [0, 0.82, -0.9], [0, 0.96, -0.98], 0.05, 0x55595e, 8); tube(mt, [0, 0.96, -0.98], [0, 0.97, -1.22], 0.085, 0x1a1b1d, 10); tube(me, [0, 0.96, -0.97], [0, 0.96, -1.0], 0.088, HEAD, 10);
      // 라디에이터 (뒤 위 · 비스듬히) + 팬 통
      const RM = mtx(0, 1.0, -1.76, -0.35, 0, 0);
      xf(me, RM, (t) => { t.box(-0.36, -0.16, -0.03, 0.36, 0.16, 0.03, 0x3a3d42); for (let k = 0; k < 10; k++) t.box(-0.34, -0.15 + k * 0.032, 0.031, 0.34, -0.14 + k * 0.032, 0.034, 0x1a1b1d); });
      xf(mt, RM, (t) => { for (const x of [-0.17, 0.17]) { const g = new THREE.CylinderGeometry(0.14, 0.14, 0.05, 16, 1, true); g.rotateX(Math.PI / 2); t.add(g, mtx(x, 0, -0.06), 0x141517); const f = new THREE.CircleGeometry(0.135, 7); f.rotateY(Math.PI); t.add(f, mtx(x, 0, -0.075), 0x2a2c30); } });
      lme.box(-0.26, 0.4, -1.55, 0.26, 0.86, -0.68, BLK); lme.add(new THREE.BoxGeometry(0.72, 0.32, 0.08), RM, 0x3a3d42);
      both((s) => lme.add(new THREE.CylinderGeometry(0.075, 0.075, 0.5, 6).rotateX(Math.PI / 2), mtx(s * 0.25, 0.64, -1.78), 0x9da2a8));
    }
    // 안전 깃대 (왼쪽 뒤 · 주황 깃발)
    rod(me, [0.52, 1.2, -1.38], [0.56, 2.45, -1.46], 0.006, 0x2a2c30, 4);
    tri(pt, [0.56, 2.45, -1.46], [0.56, 2.3, -1.45], [0.56, 2.38, -1.72], P.flag, [1, 0, 0]); tri(pt, [0.56, 2.45, -1.46], [0.56, 2.3, -1.45], [0.56, 2.38, -1.72], P.flag, [-1, 0, 0]);

    // ============ 6) 등화 ============
    // 앞: 범퍼 위 둥근 전조등 둘 (검은 통 + 크롬 테) · 지붕 앞 LED 바
    both((s) => {
      const x = s * 0.27, y = 0.95, z = 2.03;
      tube(mt, [x, y, z - 0.08], [x, y, z], 0.085, 0x141517, 12); me.add(new THREE.TorusGeometry(0.078, 0.009, 4, 14), mtx(x, y, z + 0.002), 0xc9ced3);
      const g = new THREE.CircleGeometry(0.072, 16); lp.add(g, mtx(x, y, z + 0.004), 0xffffff);
      rod(me, [x, y - 0.08, z - 0.04], [x, 0.84, 2.0], 0.012, 0x2a2c30, 5);
      lmt.add(new THREE.BoxGeometry(0.17, 0.17, 0.08), mtx(x, y, z - 0.04), 0x141517);
      // 뒤: 둥근 미등 (범퍼 세로 관 위) · 주황 방향등
      const tx = s * 0.47, ty = 0.84, tz = -1.995;
      tube(mt, [tx, ty, tz + 0.03], [tx, ty, tz - 0.01], 0.05, 0x141517, 12); const r = new THREE.CircleGeometry(0.042, 14); r.rotateY(Math.PI); tl.add(r, mtx(tx, ty, tz - 0.013), 0xffffff);
      mt.box(tx - s * 0.0 - 0.025, ty - 0.12, tz - 0.012, tx + 0.025, ty - 0.07, tz + 0.01, 0xff8a1a);
    });
    mt.box(-0.52, 1.66, 0.27, 0.52, 1.74, 0.36, 0x141517); lp.box(-0.5, 1.672, 0.361, 0.5, 1.728, 0.364, 0xffffff);   // LED 바
    for (let k = 1; k < 6; k++) mt.box(-0.5 + k * 0.1667 - 0.005, 1.672, 0.364, -0.5 + k * 0.1667 + 0.005, 1.728, 0.367, 0x141517);
    tl.box(-0.16, 1.585, -0.625, 0.16, 1.605, -0.62, 0xffffff); mt.box(-0.17, 1.58, -0.618, 0.17, 1.61, -0.6, 0x141517);   // 높은 제동등
    // 멀리서 등화
    lp.lo = (() => { const v = new VB(); for (const s of [1, -1]) v.add(new THREE.CircleGeometry(0.072, 8), mtx(s * 0.27, 0.95, 2.034), 0xffffff); v.box(-0.5, 1.672, 0.361, 0.5, 1.728, 0.366, 0xffffff); return v; })();
    tl.lo = (() => { const v = new VB(); for (const s of [1, -1]) { const r = new THREE.CircleGeometry(0.042, 6); r.rotateY(Math.PI); v.add(r, mtx(s * 0.47, 0.84, -2.009), 0xffffff); } return v; })();

    // ============ 7) v43 스킨 덧붙임 (05_models_vskin_buggy.js 가 o 로 켬 — 기본 버기는 없음) ============
    //  glow { a, b }: 네온 — 옆판 위 · 띠 위 선(a) · 펜더 바깥 가장자리 · 로커 관(바닥 조명처럼 · b) · 보닛 가운데 줄(a)
    if (o.glow) {
      const A = o.glow.a, B2 = o.glow.b || o.glow.a;
      both((s) => {
        for (const y of [0.784, 0.482]) GL.box(s * 0.771, y - 0.006, -0.47, s * 0.782, y + 0.006, 0.82, A);
        for (const [zc, a0, a1] of [[ZF, 0.42, 2.62], [ZR, 0.5, 2.72]]) sweep(GL, arcP(zc, 0.545, a0, a1, 11).map((p) => [s * (WX - 0.01 + 0.186), p[1], p[2]]), 0.008, B2, 4);
        sweep(GL, [sx(s, [0.745, 0.4, 0.86]), sx(s, [0.74, 0.4, -0.5])], 0.031, B2, 6);
      });
      { const L = []; for (let k = 0; k <= 10; k++) { const z = 0.95 + k * 0.1; L.push([0, hoodY(0, z) + 0.004, z]); } sweep(GL, L, 0.011, A, 4); }
    }
    //  lava { col, hot, seed }: 용암 균열 — 옆판 · 보닛 위를 기어가는 갈라진 금(시드 고정 무작위 걸음 · 끝으로 갈수록 가늘고 어두움) · 달궈진 배기 끝 · 엔진 덮개 틈
    if (o.lava) {
      const L = o.lava, R = mulberry32(L.seed || 4242), LC = (t) => mixC(L.hot, L.col, t);
      //  걸음 하나: 굵게 시작해 가늘게 · 가운데쯤에서 짧은 가지 하나 (r0 굵기)
      const walk = (u, v, a, n, du, dv, ok, at, r0 = 0.0095, br = 1) => { const pts = [], uv = []; for (let i = 0; i < n; i++) { pts.push(at(u, v)); uv.push([u, v, a]); a += (R() - 0.5) * 1.5; u += Math.cos(a) * du; v += Math.sin(a) * dv; if (!ok(u, v)) break; }
        if (pts.length > 2) sweep(GL, pts, (t) => r0 * (1 - t * 0.65), LC, 3);
        if (br && uv.length > 4) { const q = uv[1 + Math.floor(R() * (uv.length - 3))]; walk(q[0], q[1], q[2] + (R() < 0.5 ? 1 : -1) * (0.7 + R() * 0.6), 5, du * 0.8, dv * 0.8, ok, at, r0 * 0.6, 0); } };
      both((s) => { for (let k = 0; k < 6; k++) walk(-0.42 + R() * 1.2, 0.52 + R() * 0.22, (R() < 0.5 ? 0 : Math.PI) + (R() - 0.5) * 0.9, 13, 0.055, 0.03, (z, y) => z > -0.46 && z < 0.82 && y > 0.49 && y < 0.77, (z, y) => [s * (sideF(z, y) + 0.003), y, z]); });
      for (let k = 0; k < 6; k++) walk(-0.22 + R() * 0.44, 1.0 + R() * 0.85, R() * TAU, 12, 0.05, 0.06, (x, z) => Math.abs(x) < 0.32 - (z - 0.95) * 0.12 && z > 0.95 && z < 1.95, (x, z) => [x, hoodY(x, z) + 0.004, z]);
      both((s) => { const d = new THREE.CircleGeometry(0.03, 10); d.rotateY(Math.PI); GL.add(d, mtx(s * 0.25, 0.64, -2.043), L.hot); GL.add(new THREE.BoxGeometry(0.014, 0.018, 0.42), mtx(s * 0.125, 0.745, -0.915, 0, 0, s * 0.55), L.col); });
    }
    //  chev col: 보급 상자의 노란 Λ 표시 둘 (옆판 앞쪽 · 위아래로 겹쳐 — Models.crate 와 같은 모양)
    if (o.chev) both((s) => {
      const st = (za, ya, zb, yb) => { const L = Math.hypot(zb - za, yb - ya), dz = -(yb - ya) / L * 0.018, dy = (zb - za) / L * 0.018, Q = (z, y) => [s * (sideF(z, y) + 0.0025), y, z];
        const A = Q(za + dz, ya + dy), B = Q(zb + dz, yb + dy), C = Q(zb - dz, yb - dy), D = Q(za - dz, ya - dy); tri(pt, A, B, C, o.chev, [s, 0, 0]); tri(pt, A, C, D, o.chev, [s, 0, 0]); };
      for (const yb of [0.545, 0.645]) { st(0.48, yb, 0.6, yb + 0.085); st(0.6, yb + 0.085, 0.72, yb); }
    });
    //  rack { bar, c1, c2, blade }: 지붕 짐받이 (관 고리 · 다리 여섯 · 가로 막대 둘) · 누운 제리캔 둘 · 삽 (나무 자루 · 날)
    if (o.rack) {
      const K = o.rack, RC = K.bar !== undefined ? K.bar : CAGE, Y = 1.735;
      bar([[0.48, Y, 0.22], [0.48, Y, -0.52], [-0.48, Y, -0.52], [-0.48, Y, 0.22], [0.48, Y, 0.22]], 0.014, 0, RC);
      for (const x of [0.48, -0.48]) for (const z of [0.22, -0.15, -0.52]) rod(me, [x, 1.66, z], [x, Y, z], 0.011, RC, 4);
      for (const z of [0.02, -0.34]) rod(me, [0.48, Y, z], [-0.48, Y, z], 0.01, RC, 4);
      const can = (x, col) => { const z = -0.17; me.box(x - 0.17, Y + 0.004, z - 0.23, x + 0.17, Y + 0.124, z + 0.23, col);
        for (const q of [-0.09, 0.09]) me.box(x - 0.173, Y + 0.02, z + q - 0.014, x + 0.173, Y + 0.108, z + q + 0.014, mixC(col, 0x000000, 0.22));
        me.box(x - 0.1, Y + 0.124, z + 0.17, x + 0.1, Y + 0.142, z + 0.21, 0x2a2c30); tube(me, [x + 0.12, Y + 0.08, z + 0.23], [x + 0.12, Y + 0.08, z + 0.27], 0.022, 0x2a2c30, 8);
        lme.box(x - 0.17, Y, z - 0.23, x + 0.17, Y + 0.124, z + 0.23, col); };
      can(0.21, K.c1); can(-0.21, K.c2);
      rod(me, [-0.4, Y + 0.03, 0.17], [0.3, Y + 0.03, 0.17], 0.013, 0x6b4a2a, 5); me.box(0.3, Y + 0.022, 0.1, 0.5, Y + 0.038, 0.24, K.blade);
    }
    //  beacon col: 지붕 앞 경광등 (검은 받침 + 빛나는 덮개)
    if (o.beacon) { me.box(-0.42, 1.655, 0.06, -0.3, 1.69, 0.18, 0x1c1e21); ball(GL, -0.36, 1.715, 0.12, 0.05, 0.045, 0.05, o.beacon, 10); }
    //  wing { col, plate }: 뒤 날개 (뒤 케이지 위 · 다리 둘 · 끝판 · 거니 플랩 — 뒤가 살짝 들림)
    if (o.wing) {
      const W2 = o.wing, y = 1.66, z = -1.16, ch = 0.36, a = 0.12;
      pt.add(new THREE.BoxGeometry(1.34, 0.028, ch), mtx(0, y, z, a, 0, 0), W2.col);
      pt.add(new THREE.BoxGeometry(1.34, 0.05, 0.016), mtx(0, y + 0.03, z - ch / 2 * Math.cos(a), 0, 0, 0), W2.plate);
      both((s) => { pt.add(new THREE.BoxGeometry(0.016, 0.2, 0.44), mtx(s * 0.675, y - 0.02, z, 0, 0, 0), W2.plate); rod(me, sx(s, [0.4, 1.42, -0.98]), sx(s, [0.4, y - 0.02, -1.1]), 0.013, CAGE, 5); });
      lpt.add(new THREE.BoxGeometry(1.34, 0.04, ch), mtx(0, y, z, a, 0, 0), W2.col);
    }
    //  chute { a, b, strap, smoke }: 뒤 케이지에 얹은 접은 낙하산 가방 (크림 · 주황 · 크림 셋으로 묶음 — 보급 상자 낙하산 색) · 끈 둘 · 왼쪽에 주황 연막 통
    if (o.chute) {
      const Cc = o.chute, cy = (k) => 1.66 - k * 0.0784, ang = Math.atan2(0.0784, 0.14);
      for (const [xo, col] of [[-0.22, Cc.b], [0, Cc.a], [0.22, Cc.b]]) {
        const rows = []; for (let k = 0; k <= 4; k++) { const e = k === 0 || k === 4; rows.push([-0.74 - k * 0.14, cy(k), e ? 0.095 : 0.112, e ? 0.07 : 0.115, e ? 0.06 : 0.1, 2.4, xo]); }
        loftZ(pt, rows, col, 10); loftZ(lpt, [rows[0], rows[2], rows[4]], col, 6);
      }
      for (const k of [1.1, 2.9]) { const z = -0.74 - k * 0.14, y = cy(k); me.add(new THREE.BoxGeometry(0.72, 0.024, 0.045), mtx(0, y + 0.118, z, -ang, 0, 0), Cc.strap); for (const s of [1, -1]) me.add(new THREE.BoxGeometry(0.02, 0.2, 0.045), mtx(s * 0.345, y + 0.02, z, -ang, 0, 0), Cc.strap); }
      const t0 = [0.4, cy(0.43) + 0.02, -0.8], t1 = [0.4, cy(2.9) + 0.02, -1.15];
      tube(me, t0, t1, 0.04, Cc.smoke, 10); tube(me, t1, add(t1, [0, -0.012, -0.03]), 0.028, 0xb3121e, 8);
      for (const q of [0.25, 0.7]) { const p = add(t0, mul(sub(t1, t0), q)); tube(me, add(p, [0, 0.003, 0.012]), add(p, [0, -0.003, -0.012]), 0.044, Cc.strap, 10); }
    }

    pt.lo = lpt; mt.lo = lmt; me.lo = lme;
    const W = wheelGeo(MK, P);
    return { paint: pt, matte: mt, metal: me, lamp: lp, tail: tl, glow: GL.p.length ? GL : undefined, wheel: W.tire, rim: W.rim, rimMat: 'metal',
      wheelFlip: true, wheels: [[WX, WR, ZF, 1], [-WX, WR, ZF, 1], [WX, WR, ZR, 0], [-WX, WR, ZR, 0]], wr: WR };
  }
  return { build, tyreVB, rimVB, xf, text, SW };
})();
VehModels.addType('buggy', () => BuggyKit.build());
