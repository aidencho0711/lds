// ============================================================
// 05_models_vskin_buggy.js — v43 버기 스킨 일곱 (자체 디자인 — 실제 회사 이름 · 로고 없음 · 글자는 지어낸 이름만)
//  · 모두 기본 버기 모델(BuggyKit.build — 05_models_veh_buggy.js)에 색 · 글자 · 덧붙임(o)만 바꿔 지음 → 물리 · 좌석 · 바퀴 축 · 충돌은 기본 버기 그대로
//  · 초희귀(15 코인): 듄 러너 · 라임 스파크 / 슈퍼레어(30): 아틱 레스큐(짐받이 · 경광등) · 선셋 랠리(그라데이션 · 뒤 날개)
//    울트라레어(50): 네온 나이트(빛나는 선) · 볼케이노(용암 균열 · 달궈진 배기) · 에어드롭(보급 상자 도장 · 낙하산 가방 · 연막 통)
//  · 빛나는 부분은 'glow' 묶음 하나(빛을 받지 않는 재질 — 그리기 +1) · 움직이는 효과 없음 → 경기 프레임 시간은 기본 버기와 같음
//  · 도색(창고 › 차량 › 도색): 차체가 한 가지 색인 셋(듄 · 라임 · 네온)은 colors 가 있어 기본 색 · 고급 도색 · 무늬를 고름 (무늬 자리 VehPaint PG.buggy)
//  · 차량 뽑기 · 교환소 · 오늘의 스킨 · 봇 스킨은 VSKINS 를 그대로 읽어 저절로 들어감
// ============================================================
Object.assign(VSKINS, {
  buggy_dune: { veh: 'buggy', cls: 'bgdune', name: '듄 러너 · 샌드 스톰', rar: 3, price: 15, paint: 0xc9a066,
    colors: [['샌드 스톰', 0xc9a066], ['데저트 카키', 0x9b8a5e], ['올리브 드랩', 0x5b6141], ['테라코타', 0xb4582f], ['본 화이트', 0xe6dfcf], ['그래파이트', 0x3a3c40]],
    desc: '모래빛 차체에 녹슨 붉은 띠와 청동 비드록 휠 — 사막 랠리를 막 끝내고 돌아온 듯한 버기' },
  buggy_lime: { veh: 'buggy', cls: 'bglime', name: '라임 스파크', rar: 3, price: 15, paint: 0xa4e21c,
    colors: [['라임 스파크', 0xa4e21c], ['핫 마젠타', 0xd8237a], ['네온 오렌지', 0xff7a12], ['아쿠아 블루', 0x19b8e8], ['선 옐로', 0xf2d21a], ['스노 화이트', 0xeef0f2]],
    desc: '형광 라임 차체 · 검은 케이지 · 마젠타 스프링, 휠 살까지 라임색인 거리 버기' },
  buggy_arctic: { veh: 'buggy', cls: 'bgarctic', name: '아틱 레스큐', rar: 4, price: 30,
    desc: '흰 차체에 빨간 펜더를 두른 설원 구조 버기 — 지붕 짐받이에 제리캔 둘과 삽, 파란 경광등' },
  buggy_rally: { veh: 'buggy', cls: 'bgrally', name: '선셋 랠리', rar: 4, price: 30,
    desc: '코의 주황에서 꼬리의 보라로 물드는 노을빛 랠리 도장 — 금빛 휠과 뒤 날개, 번호 88' },
  buggy_neon: { veh: 'buggy', cls: 'bgneon', name: '네온 나이트', rar: 5, price: 50, perk: '빛나는 네온 선 · 바닥 조명', paint: 0x111216,
    colors: [['미드나잇 블랙', 0x111216], ['딥 바이올렛', 0x2b1050], ['다크 네이비', 0x0d1a3a], ['건메탈', 0x3a3e45], ['펄 화이트', 0xeef0f2], ['크림슨', 0x5c0b16]],
    desc: '검은 광택 차체를 따라 하늘빛 네온 선이 흐르고, 바닥 관은 분홍빛으로 빛나는 밤의 버기 — 번호와 글자도 빛남' },
  buggy_magma: { veh: 'buggy', cls: 'bgmagma', name: '볼케이노', rar: 5, price: 50, perk: '용암 균열 · 달궈진 배기',
    desc: '그을린 숯빛 차체 위로 용암 균열이 빛나고, 배기 끝이 달궈져 붉게 타오르는 버기' },
  buggy_supply: { veh: 'buggy', cls: 'bgsupply', name: '에어드롭', rar: 5, price: 50, perk: '보급 상자 도장 · 등에 멘 낙하산',
    desc: '보급 상자와 같은 올리브 도장에 노란 V 표시 — 뒤에는 주황 · 크림 낙하산 가방과 주황 연막 통을 멘 보급 특송 버기' },
});
Object.assign(VCLS_NAME, { bgdune: '사막 랠리', bglime: '스트리트 버기', bgarctic: '설원 구조', bgrally: '랠리 레이드', bgneon: '야간 질주', bgmagma: '용암 트로피', bgsupply: '보급 특송' });

(() => {
  const mix = MotoKit.mixC;
  //  선셋 랠리: 코(z 2.05) 주황 → 가운데(z 0.2) 분홍 → 꼬리(z −1.0 뒤) 보라 (정점마다 — 옆판은 칸을 나눈 판 · BuggyKit panel)
  const sunset = (p) => { const z = p[2]; return z > 0.2 ? mix(0xe8306e, 0xff8a1c, Math.min(1, (z - 0.2) / 1.85)) : mix(0xe8306e, 0x5b1f9e, Math.min(1, (0.2 - z) / 1.2)); };
  const S = {
    // 듄 러너: 모래 · 짙은 갈색 케이지 · 녹슨 붉은 띠 · 청동 휠 · 금빛 스프링
    buggy_dune: { body: 0xc9a066, body2: 0x8f6e44, cage: 0x3a3226, line: 0x2b2620, tip: 0x2b2620, band: 0x7c2e1a, acc: 0x7c2e1a, coil: 0xe0b04a, alu: 0xa59a86, seat: 0x6a5842, shell: 0x2b2620,
      head: 0x7c2e1a, arm: 0xb5a88f, disc: 0x2b2620, num: '21', numC: 0xe9dcc0, brand: 'DUNE RUNNER', brandC: 0xe9dcc0, ring: 0xa98654, spoke: 0x2b2620, barrel: 0x2b2620 },
    // 라임 스파크: 형광 라임 · 검정 · 마젠타 포인트 · 라임 휠 살
    buggy_lime: { body: 0xa4e21c, body2: 0x6f9c14, cage: 0x151618, line: 0x151618, tip: 0xe0247e, band: 0x151618, acc: 0xe0247e, seat: 0x1d1f22, shell: 0x111214, head: 0xe0247e, arm: 0x2a2c30,
      disc: 0x151618, num: '13', numC: 0xa4e21c, brand: 'DROPWORKS', brandC: 0xa4e21c, ring: 0x151618, spoke: 0xa4e21c, barrel: 0x151618 },
    // 아틱 레스큐: 흰 차체 · 빨간 펜더 · 띠 · 코 끝 · 회청 케이지 + 지붕 짐받이(빨강 · 회색 제리캔 · 삽) · 파란 경광등
    buggy_arctic: { body: 0xeef1f3, body2: 0xb8c2ca, fend: 0xc8202a, cage: 0x2c3238, line: 0xc8202a, tip: 0xc8202a, band: 0xc8202a, acc: 0xc8202a, alu: 0xc0c7cd, seat: 0x2c3238, shell: 0x1b1e22,
      head: 0xc8202a, arm: 0xd6dbe0, disc: 0xc8202a, num: '04', numC: 0xeef1f3, brand: 'ARCTIC RESCUE', brandC: 0xeef1f3, ring: 0xdfe5ea, spoke: 0x2c3238, barrel: 0x2c3238,
      rack: { bar: 0x2c3238, c1: 0xc8202a, c2: 0x5f6a72, blade: 0x9aa3ab }, beacon: 0x2f8fff },
    // 선셋 랠리: 노을 그라데이션 · 검정 케이지 · 금빛 포인트 · 금 휠 · 뒤 날개(검정 · 금 끝판)
    buggy_rally: { body: 0xe8306e, bodyAt: sunset, body2: 0x2a1238, cage: 0x15151a, line: 0xfff1dc, tip: 0xffc93a, band: 0x15151a, acc: 0xffc93a, seat: 0x1d1d22, shell: 0x111114, head: 0x15151a,
      disc: 0xfff1dc, num: '88', numC: 0x15151a, brand: 'SUNSET', brandC: 0xffc93a, ring: 0xd9a84a, spoke: 0x15151a, barrel: 0x15151a, wing: { col: 0x15151a, plate: 0xffc93a } },
    // 네온 나이트: 검은 광택 · 하늘빛 네온 선(옆판 · 보닛 · 펜더) · 분홍 로커 관 · 빛나는 번호와 글자
    buggy_neon: { body: 0x111216, body2: 0x0a0a0d, cage: 0x1b1d22, line: null, tip: 0x19e6ff, band: 0x0d0e11, acc: 0x19e6ff, coil: 0xff2bd6, seat: 0x16171b, shell: 0x0d0e11, head: 0x1b1d22, arm: 0x2a2d33,
      disc: 0x0d0e11, num: '00', numC: 0x19e6ff, numGlow: 1, brand: 'NEON', brandC: 0xff2bd6, brandGlow: 1, ring: 0x19e6ff, spoke: 0x0d0e11, barrel: 0x0d0e11, cap: 0xff2bd6,
      glow: { a: 0x19e6ff, b: 0xff2bd6 } },
    // 볼케이노: 숯빛 · 용암 균열(옆판 · 보닛) · 달궈진 배기 끝 · 빛나는 번호와 글자
    buggy_magma: { body: 0x1e1b19, body2: 0x110f0e, cage: 0x26211e, line: null, tip: 0x3a1608, band: 0x141210, acc: 0xff6a1a, coil: 0xff5a10, alu: 0x4a4644, seat: 0x1d1a18, shell: 0x110f0e, head: 0x26211e, arm: 0x3a3532,
      disc: 0x141210, num: '66', numC: 0xff7a1a, numGlow: 1, brand: 'VOLCANO', brandC: 0xff7a1a, brandGlow: 1, ring: 0x4a3a2c, spoke: 0x141210, barrel: 0x141210,
      lava: { col: 0xd8320a, hot: 0xffc24a, seed: 6606 } },
    // 에어드롭: 보급 상자 올리브(08_airdrop · Models.crate 와 같은 색) · 노란 V 표시 · 노란 보닛 줄 · 낙하산 가방(주황 · 크림) · 주황 연막 통
    buggy_supply: { body: 0x4a5236, body2: 0x2f3424, cage: 0x2b2f22, line: 0xd8a21e, tip: 0x2f3424, band: 0x2f3424, acc: 0xd65a1e, coil: 0xd8a21e, alu: 0x5d6248, seat: 0x3a3f2a, shell: 0x22261a, head: 0x2f3424, arm: 0x8a8f80,
      disc: 0xd8a21e, num: '01', numC: 0x1c1e14, brand: 'AIRDROP', brandC: 0xd8a21e, ring: 0x3a3d3a, spoke: 0x2b2f22, barrel: 0x2b2f22, cap: 0xd8a21e,
      chev: 0xd8a21e, chute: { a: 0xd65a1e, b: 0xe9e2cf, strap: 0x2a2a26, smoke: 0xe2662a } },
  };
  for (const id in S) VehModels.register(id, () => BuggyKit.build(S[id]));
})();
