// ============================================================
// 04_skins_ny.js — v46 새해 모음 「첫 해」(첫 해 상자 · box 'ny27') 옷 · 헬멧 · 가방 · 낙하산 · 근접 무기
//  · EXCLUSIVE 세 벌(FIRST LIGHT · RED RAM · MIDNIGHT)은 일곱 점이 한 벌: set = 묶음 이름 — 상자에서는 한 벌이 통째로 나옴 (10_eco.js SETS)
//    lead: 1 = 그 벌을 대표하는 겉옷(뽑기 · 확률 창에 이 이름으로)
//  · 무늬 · 입체 장식 · 모자 모양은 04_body_ny.js · 헬멧 · 가방 장식은 05_models_gear_ny.js · 입은 효과(fx)는 08_outfitfx.js
// ============================================================
(() => {
  const W = 0xffffff, N = (o) => Object.assign({ box: 'ny27' }, o);
  const S = {
    // ── 기본 · 일반
    top_ls_nysaek: N({ slot: 'top', rar: 0, name: '색동 소매 긴팔', desc: '옥색 누비 몸판 · 열 가지 색을 이은 색동 소매', kind: 'longsleeve', color: 0x8fc8b8, cell: 'nynubi', sleeveCell: 'nysaek', trim: 0xa81c2a, collar: 0xa81c2a, ico: 'pt-nysaek' }),
    gloves_ny_nubi: N({ slot: 'gloves', rar: 0, name: '누비 장갑', desc: '솜을 두고 촘촘히 누빈 남색 장갑 · 붉은 끝동', kind: 'full', color: 0x2a3a6e, cuff: 0xb0242e, cell: 'nynubi' }),
    bottom_ny_nubi: N({ slot: 'bottom', rar: 0, name: '누비 바지', desc: '세로로 촘촘히 누빈 겨울 바지 · 붉은 대님', kind: 'paji', color: 0x56608c, cell: 'nynubi', wrap: 0xe6dcc6, tie: 0xb0242e, belt: 0x23262f }),
    hat_ny_jobawi: N({ slot: 'hat', rar: 1, name: '까치 조바위', desc: '흰 털 테 검은 비단 겨울 모자 · 이마의 홍매 · 붉은 술', kind: 'jobawi', color: 0x2b3152, fur: 0xf6f1e6 }),
    helm_ny_kkachi: N({ slot: 'helmet', rar: 1, name: '까치 헬멧', desc: '설날 아침 까치 · 흰 어깨 깃과 푸른 꼬리 깃', kind: 'cloth', color: 0x1b1f2e, color2: 0xf2efe6, strap: 0x10121c, dark: 0x10121c, lens: 0x2f5fa0, deco: 'kkachi' }),
    pack_ny_saek: N({ slot: 'pack', rar: 1, name: '색동 배낭', desc: '색동 띠를 이어 붙인 설빔 가방 · 붉은 매듭', cell: 'nysaek', color2: 0xa81c2a, strap: 0x23305e, dark: 0x1a1a1a, roll: 0xf5c33a, deco: 'knot' }),
    chute_ny_kite: N({ slot: 'chute', rar: 1, name: '방패연 낙하산', desc: '한지 바탕 · 가운데 붉은 방구멍 고리 · 세 색 치마 · 길게 나부끼는 꼬리', kind: 'ramair', colors: [0xd8343a, 0xf3ecd9, 0x1f6fb0, 0xf3ecd9, 0xf5c33a], mirror: true, edge: 0x1c2a5e, kite: true }),
    // ── 희귀 「붉은 양」
    top_hood_nyram: N({ slot: 'top', rar: 3, name: '붉은 양 양털 후드', desc: '보글보글한 붉은 양털 · 흰 털 단 · 등에 접힌 후드에 말린 금뿔과 귀', kind: 'hoodie', color: 0xc8383c, color2: 0xf0dcc8, plainBelly: 1, cord: 0xf2c14e, cell: 'nycurl', hem: 0xf6ece0, hemCell: 'nycurl', deco: ['kangaroo', 'nyRamHood', 'nyWoolBand', 'pompom'], ico: 'pt-nycurl' }),
    hat_nyram: N({ slot: 'hat', rar: 3, name: '말린 뿔 머리띠', desc: '양털 띠 · 동그랗게 말린 상아빛 뿔 · 처진 귀 · 홍매 한 송이', kind: 'ramhorn', color: 0xe8cfa0, band: 0xf6ece0 }),
    shoes_nyram: N({ slot: 'shoes', rar: 3, name: '양털 부츠', desc: '몽글몽글한 양털 목 단 · 갈라진 금 발굽 코', kind: 'boots', color: 0xa8262c, sole: 0x3a2416, tall: 1, wool: 0xf6ece0, toe: 0xd9a23c, hoof: 1, deco: ['shoeWool', 'shoeToe'] }),
    pack_ny_kite: N({ slot: 'pack', rar: 3, name: '방패연 가방', desc: '등에 멘 방패연과 얼레 · 바람에 늘어진 종이 꼬리', color: 0x23305e, color2: 0xa81c2a, strap: 0xf3ecd9, dark: 0x1a1a1a, roll: 0xf5c33a, deco: 'kite' }),
    crow_ny_yut: N({ slot: 'm_crowbar', rar: 3, name: '윷가락', desc: '한쪽은 둥글고 한쪽은 납작한 박달나무 윷 · 불로 지진 × 표 · 붉은 끈', shape: 'yut' }),
    // ── 슈퍼레어 「단청」
    top_jk_nydan: N({ slot: 'top', rar: 4, name: '단청 철릭', desc: '처마 밑 단청을 두른 무인의 겉옷 · 처마처럼 들린 어깨판 · 비단 띠와 술', kind: 'jacket', robe: 1, color: W, cell: 'nydan', sleeveCell: 'nysilk', colorS: 0x17503f, collar: 0xa81c2a, collarCell: 'nysilk', cuff: 0xa81c2a, cuffCell: 'nysilk', belt: 0x1b2a5a, sash: 0xc2242c, pipe: 0xd9a23c, git: 0xa81c2a, cuffCell2: 'nydan', eave: 'nydan', deco: ['nydanSkirt', 'nyGit', 'nyEave', 'nyCuff', 'nyBelt'], ico: 'pt-nydan' }),
    bottom_nydan: N({ slot: 'bottom', rar: 4, name: '단청 바지', desc: '뇌록빛 비단 바지 · 연꽃 단청 행전', kind: 'paji', color: 0x17503f, wrap: W, wrapCell: 'nydan', tie: 0xc2242c, belt: 0x1b2a5a, ico: 'pt-nydan' }),
    hat_nygat: N({ slot: 'hat', rar: 4, name: '호박 갓', desc: '검은 갓 · 옥 꼭지 · 이마 금 해 판 · 턱 아래 늘어진 호박 구슬 갓끈', kind: 'gat', color: 0x26242c, band: 0xa81c2a, front: 'nySun', trim: 0xd9a23c, under: 0x131218 }),
    pack_ny_bok: N({ slot: 'pack', rar: 4, name: '복주머니 가방', desc: '주름 잡아 묶은 붉은 비단 복주머니 · 금 수 · 매듭과 술', cell: 'nysilk', color: 0xc2242c, cell2: 'nygold', strap: 0x1b2a5a, dark: 0xd9a23c, darkKind: 'brass', roll: 0xf2c14e, deco: 'bok' }),
    helm_ny_horn: N({ slot: 'helmet', rar: 4, name: '말린 뿔 헬멧', desc: '양옆으로 크게 말린 상아빛 뿔 · 양털 테두리', cell: 'nycurl', color: 0xd9c4a4, strap: 0x6a1a1c, dark: 0x3a1a14, lens: 0xd9a23c, deco: 'ramhorn', antler: 0xe8cfa0 }),
    pan_ny_jing: N({ slot: 'm_pan', rar: 4, name: '놋쇠 징', desc: '두드린 자국이 남은 놋쇠 징 · 붉은 끈 손잡이 · 맞으면 길게 울림', shape: 'jing' }),
    knife_ny_eunjang: N({ slot: 'm_knife', rar: 4, name: '은장도', desc: '은으로 조각한 자루와 칼집 장식 · 옥 · 오색 술', shape: 'eunjang' }),
    // ── 울트라레어 「나전칠기」
    top_jk_nynaj: N({ slot: 'top', rar: 5, name: '나전칠기 도포', desc: '검은 옻칠 위에 모란 넝쿨과 학을 자개로 박음 · 보는 각도에 따라 무지갯빛 · 금 깃과 처마 어깨판', kind: 'jacket', robe: 1, color: W, cell: 'nynaj', collar: 0x17141c, collarCell: 'nysilk', cuff: 0x0c0b10, cuffCell: 'nysilk', belt: 0x120f16, sash: 0x6a2a8a, pipe: 0xe0c070, git: 0x17141c, cuffCell2: 'nynaj', eave: 'nynaj', deco: ['nydanSkirt', 'nyGit', 'nyEave', 'nyCuff', 'nyBelt'], ico: 'pt-nynaj' }),
    bottom_nynaj: N({ slot: 'bottom', rar: 5, name: '나전칠기 바지', desc: '검은 비단 바지 · 자개를 박은 행전 · 무지갯빛', kind: 'paji', color: 0x1a1820, wrap: W, wrapCell: 'nynaj', tie: 0xe0c070, belt: 0x120f16, buckle: 0xe0c070, ico: 'pt-nynaj' }),
    mach_ny_hwando: N({ slot: 'm_machete', rar: 5, name: '해돋이 환도', desc: '날을 따라 새벽빛이 떠오르는 곡도 · 해를 새긴 둥근 코등이 · 금 구름 칼자루', shape: 'hwando' }),
    // ── EXCLUSIVE ① FIRST LIGHT · 첫 해
    top_ny_dawn: N({ slot: 'top', rar: 8, set: 'ny_dawn', lead: 1, name: 'FIRST LIGHT 도포', desc: '새벽 남색이 금빛으로 번지는 비단 도포 · 등에 떠오르는 금실 해 · 자락의 봉우리와 파도 · 어깨 흉배 · 입으면 금빛 햇무리와 떠오르는 빛 알갱이', kind: 'jacket', robe: 1, color: W, cell: 'nydT', sleeveCell: 'nydA', collar: W, collarCell: 'nygold', cuff: 0xa81c2a, cuffCell: 'nysilk', hem: 0xf0884a, hemCell: 'nysilk', fx: 'dawn', deco: ['nydSkirt', 'nydGit', 'nydBo', 'nydRays', 'nydBelt', 'nydCuff'], ico: 'pt-nydawn' }),
    bottom_ny_dawn: N({ slot: 'bottom', rar: 8, set: 'ny_dawn', name: 'FIRST LIGHT 바지', desc: '구름무늬 남색 비단 바지 · 금박 행전 · 붉은 대님', kind: 'paji', color: 0x232c72, wrap: W, wrapCell: 'nygold', tie: 0xc2242c, belt: 0x1a1f52, buckle: 0xf2c14e, fx: 'dawn', ico: 'pt-nydawn' }),
    hat_ny_dawn: N({ slot: 'hat', rar: 8, set: 'ny_dawn', name: 'FIRST LIGHT 금관', desc: '빛살처럼 솟은 금 가지 일곱 · 옥 영락 · 이마에 떠오른 첫 해', kind: 'suncrown', color: 0xf6c552, fx: 'dawn' }),
    shoes_ny_dawn: N({ slot: 'shoes', rar: 8, set: 'ny_dawn', name: 'FIRST LIGHT 목화', desc: '남색 비단 목화 · 금 띠 · 위로 말린 금 앞코', kind: 'boots', color: 0x232c72, cell: 'nysilk', sole: 0x8a6a34, tall: 1, band: 0xf2c14e, toe: 0xf2c14e, deco: ['shoeBand', 'shoeToe'], fx: 'dawn' }),
    gloves_ny_dawn: N({ slot: 'gloves', rar: 8, set: 'ny_dawn', name: 'FIRST LIGHT 장갑', desc: '남색 비단 장갑 · 금 손등 판 · 붉은 끝동', kind: 'tac', color: 0x232c72, pad: 0xe8b84a, cuff: 0xa81c2a, fx: 'dawn' }),
    helm_ny_dawn: N({ slot: 'helmet', rar: 8, set: 'ny_dawn', name: 'FIRST LIGHT 투구', desc: '새벽 하늘을 두른 투구 · 이마에서 부채처럼 펼쳐진 금 햇살 · 옥 구슬 끈', cell: 'nydS', cell2: 'nygold', strap: 0x1a1f52, dark: 0xe8b84a, darkKind: 'brass', trim: 0xf2c14e, trimKind: 'brass', lens: 0xff8a4a, nvg: 0x1a1f52, cup: 0x1a1f52, deco: 'dawn', fx: 'dawn' }),
    pack_ny_dawn: N({ slot: 'pack', rar: 8, set: 'ny_dawn', name: 'FIRST LIGHT 배낭', desc: '봉우리 위로 떠오르는 금빛 해를 돋을새김한 비단 배낭 · 금 매듭과 술', cell: 'nydS', cell2: 'nygold', strap: 0x1a1f52, dark: 0xe8b84a, darkKind: 'brass', roll: 0xa81c2a, deco: 'dawn', fx: 'dawn' }),
    // ── EXCLUSIVE ② RED RAM · 붉은 양
    top_ny_ram: N({ slot: 'top', rar: 8, set: 'ny_ram', lead: 1, name: 'RED RAM 갑옷', desc: '붉은 옻칠 찰갑과 금 두정 · 어깨를 덮은 붉은 양털 숄 · 금뿔 어깨 갑옷 · 가슴의 양 머리 호심경 · 등의 매듭과 방울 · 입으면 붉은 불티', kind: 'jacket', robe: 1, color: W, cell: 'nyrT', sleeveCell: 'nyrA', collar: 0xd6363a, collarCell: 'fleece', cuff: 0x5a0a10, cuffCell: 'nysilk', hem: 0x5a0a10, hemCell: 'nysilk', fx: 'ram', deco: ['nyrSkirt', 'nyrMirror', 'nyrPauld', 'nyrWool', 'nyrBelt', 'nyrCuff'], ico: 'pt-nyram' }),
    bottom_ny_ram: N({ slot: 'bottom', rar: 8, set: 'ny_ram', name: 'RED RAM 갑옷 바지', desc: '검붉은 비단 바지 · 금 테 정강이 갑 · 무릎의 양 머리 판', kind: 'paji', color: 0x5e0f18, wrap: 0x2a0c0a, wrapCell: 'leather', tie: 0xe6ad44, belt: 0x1c0a08, buckle: 0xe6ad44, deco: ['ramGreave'], fx: 'ram', ico: 'pt-nyram' }),
    hat_ny_ram: N({ slot: 'hat', rar: 8, set: 'ny_ram', name: 'RED RAM 뿔투구', desc: '크게 말린 금뿔 · 붉은 옻칠 투구와 상모 · 목을 덮는 찰갑 드림', kind: 'ramhelm', color: 0xb8202a, fx: 'ram' }),
    shoes_ny_ram: N({ slot: 'shoes', rar: 8, set: 'ny_ram', name: 'RED RAM 장화', desc: '붉은 양털 목 단 · 금 띠 · 갈라진 금 발굽 코', kind: 'boots', color: 0x4a1014, sole: 0x1a0c08, wool: 0xf0464a, tall: 1, band: 0xe6ad44, toe: 0xe6ad44, hoof: 1, deco: ['shoeWool', 'shoeBand', 'shoeToe'], fx: 'ram' }),
    gloves_ny_ram: N({ slot: 'gloves', rar: 8, set: 'ny_ram', name: 'RED RAM 장갑', desc: '검붉은 가죽 장갑 · 금 손등 판 · 양털 끝동', kind: 'tac', color: 0x4a1014, pad: 0xe6ad44, cuff: 0xd6363a, fx: 'ram' }),
    helm_ny_ram: N({ slot: 'helmet', rar: 8, set: 'ny_ram', name: 'RED RAM 투구', desc: '붉은 찰갑 투구 · 크게 말린 금뿔 · 이마의 양 머리 판 · 붉은 상모', cell: 'nyrT', cell2: 'nyrS', strap: 0x2a0c0a, dark: 0xe6ad44, darkKind: 'brass', trim: 0xe6ad44, trimKind: 'brass', lens: 0xffb040, nvg: 0x3a0c10, cup: 0x8a141c, deco: 'ram', fx: 'ram' }),
    pack_ny_ram: N({ slot: 'pack', rar: 8, set: 'ny_ram', name: 'RED RAM 배낭', desc: '찰갑을 두른 배낭 · 금빛 양 머리와 말린 뿔 · 큰 매듭과 방울 · 양털 말이', cell: 'nyrS', color2: 0x6e1018, strap: 0x2a0c0a, dark: 0xe6ad44, darkKind: 'brass', roll: 0xd6363a, deco: 'ram', fx: 'ram' }),
    // ── EXCLUSIVE ③ MIDNIGHT · 제야
    top_ny_eve: N({ slot: 'top', rar: 8, set: 'ny_eve', lead: 1, name: 'MIDNIGHT 답호', desc: '제야의 밤하늘 · 옷감 위에서 불꽃놀이가 차례로 피고 짐 · 단청 운견과 청동 종 · 불 켜진 기와지붕이 늘어선 긴 뒷자락 · 입으면 작은 불꽃이 둘레에서 피어남', kind: 'jacket', robe: 1, color: W, cell: 'nyeT', sleeveCell: 'nyeA', collar: W, collarCell: 'nydan', cuff: 0x0c1230, cuffCell: 'nysilk', hem: 0x10163c, hemCell: 'nysilk', fx: 'eve', deco: ['nyeSkirt', 'nyePlacket', 'nyeBell', 'nyeCloud', 'nyeBelt', 'nyeCuff'], ico: 'pt-nyeve' }),
    bottom_ny_eve: N({ slot: 'bottom', rar: 8, set: 'ny_eve', name: 'MIDNIGHT 바지', desc: '밤하늘 바지 · 단청 옆줄과 청동 테 · 불꽃이 피는 행전', kind: 'paji', color: 0x141a3c, wrap: W, wrapCell: 'nyeA', tie: 0xd09a4a, belt: 0x0c0e1a, buckle: 0xd09a4a, deco: ['danStripe'], fx: 'eve', ico: 'pt-nyeve' }),
    hat_ny_eve: N({ slot: 'hat', rar: 8, set: 'ny_eve', name: 'MIDNIGHT 전립', desc: '넓은 챙 밑의 단청 · 공작 깃 세 가닥 · 챙 끝에 매단 청동 종', kind: 'jeonrip', color: 0x10152e, trim: 0xd09a4a, fx: 'eve' }),
    shoes_ny_eve: N({ slot: 'shoes', rar: 8, set: 'ny_eve', name: 'MIDNIGHT 목화', desc: '검은 목화 · 청동 띠 · 구름처럼 말린 청동 앞코', kind: 'boots', color: 0x10142a, sole: 0x2a2018, tall: 1, band: 0xd09a4a, toe: 0xc08a3c, deco: ['shoeBand', 'shoeToe'], fx: 'eve' }),
    gloves_ny_eve: N({ slot: 'gloves', rar: 8, set: 'ny_eve', name: 'MIDNIGHT 장갑', desc: '검은 남색 장갑 · 청동 손등 판 · 단청빛 끝동', kind: 'tac', color: 0x10142a, pad: 0xd09a4a, cuff: 0x1d6a58, fx: 'eve' }),
    helm_ny_eve: N({ slot: 'helmet', rar: 8, set: 'ny_eve', name: 'MIDNIGHT 투구', desc: '불꽃이 피고 지는 밤하늘 투구 · 꼭대기의 청동 종과 용뉴 · 단청 띠', cell: 'nyeT', cell2: 'nydan', strap: 0x0c0e1a, dark: 0xd09a4a, darkKind: 'brass', trim: 0xd09a4a, trimKind: 'brass', lens: 0xffd66a, nvg: 0x0c0e1a, cup: 0x141a3c, deco: 'eve', fx: 'eve' }),
    pack_ny_eve: N({ slot: 'pack', rar: 8, set: 'ny_eve', name: 'MIDNIGHT 배낭', desc: '단청 처마 아래 매단 큰 청동 종 · 밤하늘 천에서 불꽃이 피어남', cell: 'nyeS', cell2: 'nydan', strap: 0x0c0e1a, dark: 0xd09a4a, darkKind: 'brass', roll: 0xa81c2a, deco: 'eve', fx: 'eve' }),
  };
  Object.assign(Body.SKINS, S);
})();
