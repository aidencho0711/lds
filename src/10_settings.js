// ============================================================
// 10_settings.js — 설정 화면 (v29.2 개편)
//  · 탭: 그래픽 · 조작 · 소리 · 화면 · 모바일 · 기타 — 한 줄로 길게 늘어놓던 옛 목록을 나눔
//  · 항목마다 설명 · 기본값과 다르면 ↺(그 항목만 되돌림) · 탭별 기본값 · 「이 기기」 표시(DEVICE_SETTINGS — 계정에 올리지 않음)
//  · 봇 수·난이도는 로비 「경기 설정」 한 곳에서만 (파티 방장 잠금이 거기에만 있어서 설정 창에서 빼냄)
//  · v30 로비 탭: 로비 화면 고르기 (10_lobbies.js — 가진 것은 눌러서 바로 바꿈 · 못 가진 것은 얻는 곳)
//  · 새 설정: 렌더링 해상도(resScale) · 시야각(fov) · 상하 반전(invertY) · 전체 음량(vol) · 조준점 색·크기(chColor·chScale) · 진동(vibrate)
//  · v36.2 조준점 꾸미기(화면 탭): 모양(shape 칸) · 색 직접 고르기(color custom) · 점 색 · 두께 · 간격 · 테두리 · 불투명도 · 벌어짐 — 그림은 10_hud_xhair.js
// ============================================================
const SetUI = (() => {
  const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const pct = (v) => Math.round(v * 100) + '%';
  const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const CH_COLORS = [['#ffffff', '흰색'], ['#7dff6a', '초록'], ['#ffe14a', '노랑'], ['#5ee0ff', '하늘'], ['#ff5a5a', '빨강'], ['#ff86e8', '분홍']];
  // 빠른 그래픽 설정 — 품질·그림자·프레임·해상도를 한 번에
  const PRESETS = [
    { id: 'save', n: '절전', d: '배터리 · 발열 ↓', v: { quality: 'low', shadows: 'off', fps: 30, resScale: 0.85 } },
    { id: 'bal', n: '균형', d: '대부분 기기', v: { quality: 'medium', shadows: 'low', fps: 60, resScale: 1 } },
    { id: 'sharp', n: '선명', d: '최신 휴대폰 · PC', v: { quality: 'high', shadows: 'high', fps: 60, resScale: 1 } },
    { id: 'max', n: '최고', d: '고성능 PC', v: { quality: 'extra', shadows: 'ultra', fps: 0, resScale: 1 } },
  ];
  const sensRow = (k, n) => ({ k, n, t: 'range', r: [0.2, 2, 0.05], f: pct, sm: true });
  const TABS = [
    { id: 'gfx', n: '그래픽', ico: svg('<rect x="3" y="5" width="18" height="12" rx="1.5"/><path d="M8 21h8M12 17v4M6.5 13.5l3.2-3.6 2.6 2.4 2.4-2.6 2.8 3.8"/>'), items: [
      { t: 'preset' },
      { k: 'quality', n: '그래픽 품질', d: '풀 · 시야 거리 · 기본 해상도를 정합니다. 맵 모양과 엄폐물은 품질과 관계없이 같습니다', t: 'seg', o: [['low', '낮음'], ['medium', '중간'], ['high', '높음'], ['extra', '엑스트라']] },
      { k: 'shadows', n: '그림자', d: '높을수록 선명하고 멀리까지 그립니다 · 휴대폰에서는 발열이 큽니다', t: 'seg', o: [['off', '끔'], ['low', '낮음'], ['high', '높음'], ['ultra', '최고']] },
      { k: 'resScale', n: '렌더링 해상도', d: '품질 단계의 해상도에 곱합니다. 낮추면 프레임이 오르고 화면이 흐려집니다', t: 'range', r: [0.5, 1.5, 0.05], f: pct, info: () => { const pr = renderPR(); return `실제 ${Math.round(innerWidth * pr)} × ${Math.round(innerHeight * pr)}`; } },
      { k: 'fps', n: '프레임 제한', d: '무제한은 화면 주사율까지 그립니다 · 120은 120Hz 화면에서 브라우저가 허용할 때만 (절전 모드는 60에 묶임)', t: 'seg', o: [[30, '30'], [60, '60'], [120, '120'], [0, '무제한']] },
      { t: 'note', when: () => SETTINGS.quality === 'extra' && SETTINGS.fps === 120, n: '⚠ 엑스트라 품질과 120fps를 같이 골랐습니다 — 둘 다 켜면 기기가 버거워 오히려 프레임이 떨어지거나 발열이 커질 수 있습니다' },
      { k: 'autoPerf', n: '자동 성능 조절', d: '경기 중 프레임이 목표(60, 또는 프레임 제한)에 못 미치면 해상도와 먼 경치(안개 거리)를 한 단계씩 낮추고, 여유가 생기면 되돌립니다 · 캐릭터가 보이는 거리는 그대로 · 저사양 기기에 권장', t: 'tog', info: () => Perf.info() },
      { k: 'showFps', n: 'FPS 표시', d: '경기 중 화면 구석에 실제로 그린 프레임 수를 보여 줍니다', t: 'tog' },
    ] },
    { id: 'ctl', n: '조작', ico: svg('<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="1.6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>'), items: [
      { k: 'view', n: '기본 시점', d: '경기를 시작할 때의 시점 · 경기 중에도 시점 버튼(PC: V)으로 바꿀 수 있습니다', t: 'seg', o: [['tpp', '3인칭'], ['fpp', '1인칭']] },
      { k: 'fov', n: '시야각 (FOV)', d: '넓을수록 주변이 많이 보이고 멀리 있는 것은 작아집니다 · 1인칭은 +6° · 조준경을 볼 때는 배율대로', t: 'range', r: [60, 95, 1], f: (v) => v + '°' },
      { k: 'lookSens', n: '시야 감도', d: '마우스 · 터치 모두에 쓰는 기본 감도', t: 'range', r: [0.3, 2.5, 0.05], f: pct },
      { k: 'touchSens', n: '터치 감도 배율', d: '화면을 끌어 돌릴 때 시야 감도에 한 번 더 곱합니다', t: 'range', r: [0.3, 2.5, 0.05], f: pct, dev: 'touch' },
      { k: 'invertY', n: '상하 반전', d: '마우스를 올리거나 위로 끌면 아래를 봅니다', t: 'tog' },
      { k: 'autoPick', n: '자동 줍기', d: '총(없을 때) · 맞는 탄 · 투척 2개씩 · 근접 무기 · 회복템 · 가진 총에 달 수 있고 지금보다 좋은 부착물을 지나가며 줍습니다', t: 'tog' },
      { k: 'autoAtt', n: '부착물 자동 장착', d: '주운 부착물 중 더 좋은 것을 바로 답니다 · 직접 달거나 뗀 칸은 그 총을 버릴 때까지 자동으로 바꾸지 않습니다', t: 'tog' },
      { k: 'autoDoor', n: '문 자동 열기', d: '닫힌 문 가까이 가면 저절로 열립니다 · F(상호작용)로 직접 닫은 문은 멀어졌다 다시 올 때까지 닫힌 채로', t: 'tog' },
      { k: 'healChain', n: '붕대 이어 쓰기', d: '붕대가 2개 이상이고 체력이 75% 이하면 다 쓴 뒤 바로 다음 붕대를 씁니다 (움직이거나 쏘면 멈춤)', t: 'tog' },
      { t: 'head', n: '조준경별 감도', d: '100% = 배율과 관계없이 화면에서 같은 속도로 움직입니다', act: ['모두 100%', () => { for (const k of SENS_KEYS) set(k, 1, true); saveSettings(); render(); }] },
      sensRow('sens_iron', '가늠자'), sensRow('sens_reddot', '레드닷'), sensRow('sens_holo', '홀로그램'),
      sensRow('sens_x2', '2배율'), sensRow('sens_x3', '3배율'), sensRow('sens_x4', '4배율'), sensRow('sens_x6', '6배율'), sensRow('sens_x8', '8배율'),
    ] },
    { id: 'snd', n: '소리', ico: svg('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'), items: [
      { k: 'vol', n: '전체 음량', d: '효과음과 배경음 모두에 곱합니다', t: 'range', r: [0, 1, 0.05], f: pct },
      { k: 'sfx', n: '효과음', d: '총소리 · 발소리 · 차량 · 버튼 소리', t: 'range', r: [0, 1, 0.05], f: pct },
      { k: 'music', n: '배경음', d: '로비와 경기 배경 음악', t: 'range', r: [0, 1, 0.05], f: pct },
      { t: 'btn', n: '소리 확인', d: '지금 음량으로 짧은 소리를 냅니다', b: '▶ 들어 보기', fn: () => { Audio.init && Audio.init(); Audio.ui(); setTimeout(() => Audio.ui(), 140); } },
    ] },
    { id: 'hud', n: '화면', ico: svg('<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="M3 8h18M7 12h4M7 15.5h7"/><circle cx="17" cy="14" r="2"/>'), items: [
      { k: 'hudScale', n: 'HUD 크기', d: '체력 · 무기 · 미니맵 같은 경기 화면 정보의 크기', t: 'range', r: [0.75, 1.3, 0.05], f: pct },
      { k: 'hudOpacity', n: 'HUD 투명도', d: '낮출수록 경기 화면 정보가 투명해집니다', t: 'range', r: [0.4, 1, 0.05], f: pct },
      { t: 'head', n: '조준점', d: '정조준하지 않을 때 화면 가운데에 보이는 표시 · 바꾸면 미리 보기와 경기에 바로 적용됩니다' },
      { t: 'chprev' },
      { k: 'chShape', n: '모양', d: '산탄총은 고른 색 · 굵기로 탄이 퍼지는 호를 그리고, 수류탄을 겨눌 때는 가운데 점만 보입니다', t: 'shape', o: CH_SHAPES },
      { k: 'chColor', n: '색', d: '맨 끝 무지개 단추로 원하는 색을 직접 고를 수 있습니다', t: 'color', o: CH_COLORS, custom: true },
      { k: 'chDotCol', n: '가운데 점 색', d: '자동 = 흰색 조준점이면 호박색 점, 다른 색이면 같은 색', t: 'seg', o: [['auto', '자동'], ['same', '같은 색'], ['#f0a43a', '호박'], ['#ff4d4d', '빨강']], when: () => ['crossdot', 'dot', 'circledot'].includes(SETTINGS.chShape) },
      { k: 'chScale', n: '크기 (길이)', d: '선의 길이 · 원 · 점의 크기', t: 'range', r: [0.6, 1.8, 0.05], f: pct },
      { k: 'chThick', n: '두께', t: 'range', r: [1, 4, 0.5], f: (v) => v + 'px' },
      { k: 'chGap', n: '가운데 간격', d: '가운데에서 선이 시작하는 거리 (쏘지 않고 서 있을 때)', t: 'range', r: [0, 14, 1], f: (v) => v + 'px', when: () => SETTINGS.chShape !== 'dot' },
      { k: 'chOutline', n: '테두리', d: '밝은 하늘 · 눈밭에서도 잘 보이게', t: 'seg', o: [['shadow', '그림자'], ['line', '검은 테'], ['none', '없음']] },
      { k: 'chAlpha', n: '불투명도', t: 'range', r: [0.3, 1, 0.05], f: pct },
      { k: 'chDyn', n: '반동 · 움직임에 따라 벌어짐', d: '켜면 쏘거나 뛰거나 점프할 때 실제로 탄이 퍼지는 만큼 벌어집니다 (점 · 갈매기는 옅은 원으로) · 끄면 늘 같은 자리', t: 'tog' },
    ] },
    { id: 'lby', n: '로비', ico: svg('<path d="M3 19h18M5 19V9l7-4.5L19 9v10"/><path d="M9.5 19v-5h5v5"/><circle cx="17.5" cy="5" r="1.4"/>'), items: [
      { t: 'head', n: '로비 화면', d: '로비 뒤 배경을 고릅니다 · 크리스마스 기지 · 보급 기지는 기본 · 나머지는 로비 상자와 배틀패스에서 · 파티에서는 방장의 로비가 보입니다' },
      { t: 'lobby' },
    ] },
    { id: 'tch', n: '모바일', ico: svg('<rect x="2.5" y="6.5" width="19" height="11" rx="2.5"/><circle cx="7.5" cy="12" r="2.2"/><circle cx="16.5" cy="10.5" r="1.2"/><circle cx="18.5" cy="13.5" r="1.2"/>'), items: [
      { t: 'note', when: () => !IS_TOUCH, n: '이 탭은 터치 화면(휴대폰 · 태블릿)에서 쓰는 설정입니다. 이 기기에는 영향이 없습니다' },
      { k: 'btnScale', n: '버튼 전체 크기', d: '모든 터치 버튼을 한꺼번에 키우거나 줄입니다', t: 'range', r: [0.7, 1.5, 0.05], f: pct },
      { k: 'stickFixed', n: '이동 스틱 고정', d: '켜면 스틱이 정해진 자리에만 있고, 끄면 왼쪽 화면 어디를 눌러도 그 자리에 생깁니다', t: 'tog' },
      { t: 'btn', n: '버튼 위치 · 크기 편집', d: '버튼을 하나씩 끌어 옮기고 크기를 바꿉니다 · 저장하면 지금 고른 배치 칸에도 저장', b: '편집 열기', fn: () => Touch.openEditor() },
      { t: 'tslot' },
    ] },
    { id: 'etc', n: '기타', ico: svg('<circle cx="12" cy="8" r="3.2"/><path d="M5 20c.6-3.8 3.4-6 7-6s6.4 2.2 7 6"/>'), items: [
      { t: 'btn', n: '튜토리얼 배우기', d: '기본 조작 · 로비 · 상점 · 친구 · 설정 등 10가지를 하나씩 따라 해 봅니다 · 끝내면 골드 탄피와 칭호', b: '열기', when: () => G.state === 'lobby', fn: () => { close(); TutTour.open(); } },
      { t: 'head', n: '알림', d: '휴대폰 · PC 알림 (웹 푸시) — 이 브라우저(기기)에만 적용됩니다' },
      { t: 'push' },
      { t: 'head', n: '그 밖' },
      { k: 'watchOk', n: '친구가 내 경기 관전', d: '꺼도 운영자는 볼 수 있습니다 (관전 중이면 화면 위에 표시)', t: 'seg', o: [[true, '허용'], [false, '끔']] },
      { k: 'vibrate', n: '진동', d: '매칭이 잡혔을 때 휴대폰을 진동시킵니다 (지원하는 기기만)', t: 'tog' },
      { t: 'btn', n: '경기 설정', d: '모드 · 팀 구성 · 시간대 · 봇 수 · 봇 난이도는 로비의 「경기 설정」에서 바꿉니다 (파티는 방장만)', b: '경기 설정 열기', when: () => G.state === 'lobby', fn: () => { close(); G.ui('matchCfg'); } },
      { t: 'btn', n: '모든 설정 초기화', d: '그래픽 · 조작 · 소리 · 화면 · 모바일 설정을 처음 값으로 되돌립니다 (버튼 배치 포함 · 로비의 경기 선택은 그대로)', b: '초기화', danger: true, fn: (b) => {
        if (!b.classList.contains('armed')) { b.classList.add('armed'); b.textContent = '한 번 더 누르면 초기화'; setTimeout(() => { if (b.isConnected) { b.classList.remove('armed'); b.textContent = '초기화'; } }, 3000); return; }
        resetKeys(ALL_KEYS.concat(['touchLayout'])); HUD.toast('모든 설정을 처음 값으로 되돌렸습니다', 'ok');
      } },
    ] },
    // v39.12 정보: 이 게임이 어떤 게임인지 — 배틀그라운드를 모방한 비공식 팬 게임 · 수익 없음 (공식 SNS 소개글과 같은 내용 · 설정 키 없음)
    { id: 'info', n: '정보', ico: svg('<circle cx="12" cy="12" r="9"/><path d="M12 10.5v6.5M12 7v.6"/>'), items: [
      { t: 'head', n: '이 게임은', d: 'Last Drop Royale 은 배틀그라운드(PUBG: BATTLEGROUNDS)를 모방해 만든 비공식 팬 게임입니다. 하늘에서 뛰어내려 무기와 장비를 줍고, 좁아지는 자기장 안에서 마지막 한 명(한 팀)이 남을 때까지 싸우는 배틀로얄 방식을 그대로 따릅니다.' },
      { t: 'head', n: '공식 게임과의 관계', d: 'KRAFTON · PUBG STUDIOS 와 아무 관계가 없고, 그 회사들의 허락이나 후원을 받지 않았습니다. 「배틀그라운드」 · 「PUBG」 이름과 상표는 각 권리자의 것입니다.' },
      { t: 'head', n: '직접 만든 것', d: '원작의 로고 · 그림 · 3D 모델 · 소리 · 지도는 하나도 가져오지 않았습니다. 섬과 지명 · 건물 · 총 · 차량 · 캐릭터 · 효과음은 이 게임에서 직접 만들었고(대부분 코드로 생성), 사람 얼굴 · 몸의 바탕과 하늘 · 땅 · 벽의 사진에는 누구나 자유롭게 쓸 수 있는 공개 자료(CC0)를, 실제 차를 본뜬 차량 스킨에는 제작자가 공개한 3D 모델(CC BY)을 썼습니다 — 아래 크레딧.' },
      { t: 'head', n: '수익 없음', d: '이 게임으로는 돈을 일절 벌지 않습니다. 누구나 무료로 하고, 광고 · 유료 아이템 · 결제 · 후원이 없습니다. 골드 탄피 같은 게임 안 재화는 경기 · 미션으로만 얻으며 현금으로 사거나 바꿀 수 없습니다.' },
      { t: 'head', n: '정리하면', d: '게임 방식은 원작을 본떴지만, 원작의 자산을 쓰지 않고, 공식과 무관하며, 어떤 수익도 내지 않는 비영리 팬 프로젝트입니다. 원작 권리자가 문제를 알려 오면 바로 고치거나 내리겠습니다.' },
      // v41.6 크레딧: 내려받은 자료(제작자 · 출처 · 라이선스 · 고친 것)와 실제 차 브랜드 — 새 자료를 넣으면 여기에도 (assets/*/README.md 와 같은 내용)
      { t: 'head', n: '크레딧 · 765LT SPIDER 3D 모델', d: '엡실론 차량 765LT SPIDER(V007)의 모델은 zizian 님이 Sketchfab 에 공개한 「3d model Supercar McLaren 765LT VR Ready」를 썼습니다 (라이선스 CC BY 4.0). 게임에 맞게 고친 것: 삼각형을 약 22만 개에서 3만 2천 개로 줄임 · 로고와 일부 부품을 지움 · 브레이크 디스크와 캘리퍼를 새로 더함 · 색 · 빛 · 도색을 게임 방식으로 바꿈.', act: ['원본 보기', () => window.open('https://sketchfab.com/3d-models/3d-model-supercar-mclaren-765lt-vr-ready-70106c466d664a909b9920f292a64bbe', '_blank', 'noopener')] },
      { t: 'head', n: '크레딧 · CHIRON 3D 모델', d: '엡실론 차량 CHIRON(V008)의 모델은 ALIEEEN 님(옛 이름 Desiccated_Lemon)이 Sketchfab 에 공개한 「Free Bugatti Chiron」를 썼습니다 (라이선스 CC BY 4.0). 게임에 맞게 고친 것: 삼각형 수를 줄임 · 로고를 지움 · 텍스처 대신 재질 색으로 · 색 · 빛 · 도색을 게임 방식으로 바꿈.', act: ['원본 보기', () => window.open('https://sketchfab.com/3d-models/free-bugatti-chiron-374890e62c5a44e9a739ca638b6e0a18', '_blank', 'noopener')] },
      { t: 'head', n: '크레딧 · P1 GTR 3D 모델', d: '엡실론 차량 P1 GTR(V009)의 모델은 ALIEEEN 님(옛 이름 Desiccated_Lemon)이 Sketchfab 에 공개한 「Free McLaren P1 GTR」를 썼습니다 (라이선스 CC BY 4.0). 게임에 맞게 고친 것: 삼각형 수를 줄임 · 로고를 지움 · 텍스처 대신 재질 색으로 · 색 · 빛 · 도색을 게임 방식으로 바꿈.', act: ['원본 보기', () => window.open('https://sketchfab.com/3d-models/free-mclaren-p1-gtr-d805bec04cf5407fa7c036c20c726d39', '_blank', 'noopener')] },
      { t: 'head', n: '크레딧 · SESTO ELEMENTO 3D 모델', d: '엡실론 차량 SESTO ELEMENTO(V010)의 모델은 ALIEEEN 님(옛 이름 Desiccated_Lemon)이 Sketchfab 에 공개한 「Free Lamborghini Sesto Elemento」를 썼습니다 (라이선스 CC BY 4.0). 게임에 맞게 고친 것: 삼각형 수를 줄임 · 로고를 지움 · 텍스처 대신 재질 색으로 · 색 · 빛 · 도색을 게임 방식으로 바꿈.', act: ['원본 보기', () => window.open('https://sketchfab.com/3d-models/free-lamborghini-sesto-elemento-d96a03102e744dccae648c381a734d1c', '_blank', 'noopener')] },
      { t: 'head', n: '크레딧 · CC850 3D 모델', d: '엡실론 차량 CC850(V011)의 모델은 ALIEEEN 님(옛 이름 Desiccated_Lemon)이 Sketchfab 에 공개한 「Free Koenigsegg CC850」를 썼습니다 (라이선스 CC BY 4.0). 게임에 맞게 고친 것: 삼각형 수를 줄임 · 로고를 지움 · 텍스처 대신 재질 색으로 · 색 · 빛 · 도색을 게임 방식으로 바꿈.', act: ['원본 보기', () => window.open('https://sketchfab.com/3d-models/free-koenigsegg-cc850-a6a3561352084a0a9a32d57e4a75b478', '_blank', 'noopener')] },
      { t: 'head', n: '크레딧 · GEMERA 3D 모델', d: '엡실론 차량 GEMERA(V012)의 모델은 ALIEEEN 님(옛 이름 Desiccated_Lemon)이 Sketchfab 에 공개한 「Free Koenigsegg Gemera」를 썼습니다 (라이선스 CC BY 4.0). 게임에 맞게 고친 것: 삼각형 수를 줄임 · 로고를 지움 · 텍스처 대신 재질 색으로 · 색 · 빛 · 도색을 게임 방식으로 바꿈.', act: ['원본 보기', () => window.open('https://sketchfab.com/3d-models/free-koenigsegg-gemera-8bae74bd359940508717afb5c1f212a3', '_blank', 'noopener')] },
      { t: 'head', n: '크레딧 · REVUELTO 3D 모델', d: '엡실론 차량 REVUELTO(V013)의 모델은 ALIEEEN 님(옛 이름 Desiccated_Lemon)이 Sketchfab 에 공개한 「Free Lamborghini Revuelto」를 썼습니다 (라이선스 CC BY 4.0). 게임에 맞게 고친 것: 삼각형 수를 줄임 · 로고를 지움 · 텍스처 대신 재질 색으로 · 색 · 빛 · 도색을 게임 방식으로 바꿈.', act: ['원본 보기', () => window.open('https://sketchfab.com/3d-models/free-lamborghini-revuelto-cf52245eb68f48daa909c7ad2a8deaa3', '_blank', 'noopener')] },
      { t: 'head', n: '크레딧 · COUNTACH LPI 800-4 3D 모델', d: '엡실론 차량 COUNTACH LPI 800-4(V014)의 모델은 ALIEEEN 님이 Sketchfab 에 공개한 「Free Lamborghini Countach 2021」를 썼습니다 (라이선스 CC BY 4.0). 게임에 맞게 고친 것: 삼각형 수를 줄임 · 로고를 지움 · 텍스처 대신 재질 색으로 · 색 · 빛 · 도색을 게임 방식으로 바꿈 · 안쪽을 보던 면 방향을 바로잡음 · 지붕 · 엔진 덮개 유리를 짙은 판으로.', act: ['원본 보기', () => window.open('https://sketchfab.com/3d-models/free-lamborghini-countach-2021-cf4e16b74ef7499abbdf591c665fc0ee', '_blank', 'noopener')] },
      { t: 'head', n: '크레딧 · COUNTACH SE 3D 모델', d: '엡실론 차량 COUNTACH SE(V015)의 모델은 ALIEEEN 님이 Sketchfab 에 공개한 「Free Lamborghini countach SE」를 썼습니다 (라이선스 CC BY 4.0). 게임에 맞게 고친 것: 진열 상자를 걷어 냄 · 삼각형 수를 줄임 · 로고를 지움 · 텍스처 대신 재질 색으로 · 색 · 빛 · 도색을 게임 방식으로 바꿈 · 안쪽을 보던 면 방향을 바로잡음 · 지붕 · 엔진 덮개 유리를 짙은 판으로.', act: ['원본 보기', () => window.open('https://sketchfab.com/3d-models/free-lamborghini-countach-se-1fba239e5e66456eb5cff55f96485f00', '_blank', 'noopener')] },
      { t: 'head', n: '크레딧 · GALLARDO 3D 모델', d: '엡실론 차량 GALLARDO(V016)의 모델은 ALIEEEN 님이 Sketchfab 에 공개한 「Free Lamborghini Gallardo 2004」를 썼습니다 (라이선스 CC BY 4.0). 게임에 맞게 고친 것: 삼각형 수를 줄임 · 로고를 지움 · 텍스처 대신 재질 색으로 · 색 · 빛 · 도색을 게임 방식으로 바꿈.', act: ['원본 보기', () => window.open('https://sketchfab.com/3d-models/free-lamborghini-gallardo-2004-e6a7d7e98f4c46ca841eb930184b0f09', '_blank', 'noopener')] },
      { t: 'head', n: '크레딧 · GALLARDO DRIFT 3D 모델', d: '엡실론 차량 GALLARDO DRIFT(V017)의 모델은 ALIEEEN 님이 Sketchfab 에 공개한 「Free Lamborghini Gallardo Tokyo Drift」를 썼습니다 (라이선스 CC BY 4.0). 게임에 맞게 고친 것: 차체 그림(글자 · 무늬)을 한 색 도색으로 · 삼각형 수를 줄임 · 로고를 지움 · 텍스처 대신 재질 색으로 · 색 · 빛 · 도색을 게임 방식으로 바꿈.', act: ['원본 보기', () => window.open('https://sketchfab.com/3d-models/free-lamborghini-gallardo-tokyo-drift-4e52dc4049f54cecb0b0445379c9a5c3', '_blank', 'noopener')] },
      { t: 'head', n: '크레딧 · CORVETTE C8 3D 모델', d: '엡실론 차량 CORVETTE C8(V018)의 모델은 Haris3D(Hari Prasath R) 님이 Sketchfab 에 공개한 「2019 Chevrolet Corvette C8 Stingray」를 썼습니다 (라이선스 CC BY 4.0). 게임에 맞게 고친 것: 번호판 · 배지를 지움 · 삼각형 수를 줄임 · 로고를 지움 · 텍스처 대신 재질 색으로 · 색 · 빛 · 도색을 게임 방식으로 바꿈.', act: ['원본 보기', () => window.open('https://sketchfab.com/3d-models/2019-chevrolet-corvette-c8-stingray-790c40ccff6843eab0b7b4bd18421ff8', '_blank', 'noopener')] },
      { t: 'head', n: '크레딧 · GHOST 3D 모델', d: '엡실론 차량 GHOST(V019)의 모델은 kurojishi 님이 Sketchfab 에 공개한 「Rolls Royce Ghost」를 썼습니다 (라이선스 CC BY 4.0). 게임에 맞게 고친 것: 세단 크기에 맞춰 줄임 · 삼각형 수를 줄임 · 로고를 지움 · 텍스처 대신 재질 색으로 · 색 · 빛 · 도색을 게임 방식으로 바꿈.', act: ['원본 보기', () => window.open('https://sketchfab.com/3d-models/rolls-royce-ghost-1f614e803fc24946b83bdc2dd9926d62', '_blank', 'noopener')] },
      { t: 'head', n: '크레딧 · 911 TURBO 3D 모델', d: '엡실론 차량 911 TURBO(V020)의 모델은 Lionsharp Studios이 Sketchfab 에 공개한 「FREE 1975 Porsche 911 (930) Turbo」를 썼습니다 (라이선스 CC BY 4.0). 게임에 맞게 고친 것: 번호판 · 스티커 · 안테나 · 방향제를 지움 · 4k 텍스처 대신 재질 색으로 · 삼각형 수를 줄임 · 색 · 빛 · 도색을 게임 방식으로 바꿈.', act: ['원본 보기', () => window.open('https://sketchfab.com/3d-models/free-1975-porsche-911-930-turbo-8568d9d14a994b9cae59499f0dbed21e', '_blank', 'noopener')] },
      { t: 'head', n: '크레딧 · CYBERTRUCK 3D 모델', d: '엡실론 차량 CYBERTRUCK(V021)의 모델은 vasyl.yarmola 님이 Sketchfab 에 공개한 「Tesla Cybertruck」를 썼습니다 (라이선스 CC BY 4.0). 게임에 맞게 고친 것: 번호판 글자를 지움 · 텍스처 색을 조각마다 뽑아 차체 · 램프 · 바퀴로 나눔 · 삼각형 수를 줄임 · 빛 · 도색을 게임 방식으로 바꿈.', act: ['원본 보기', () => window.open('https://sketchfab.com/3d-models/tesla-cybertruck-936a6e7c4e6f46e1a3b270c93c8ea2ee', '_blank', 'noopener')] },
      { t: 'head', n: '크레딧 · URUS 3D 모델', d: '엡실론 차량 URUS(V005)의 모델은 Kai Xiang(kirikom9000) 님이 Sketchfab 에 공개한 「Lamborghini Urus 2018」를 썼습니다 (라이선스 CC BY 4.0). 게임에 맞게 고친 것: 방패 배지 · 휠 가운데 로고를 지움 · 텍스처 색을 조각마다 뽑아 차체 · 램프 · 바퀴로 나눔 · SUV 크기에 맞춰 줄임 · 삼각형 수를 줄임 · 빛 · 도색을 게임 방식으로 바꿈.', act: ['원본 보기', () => window.open('https://sketchfab.com/3d-models/lamborghini-urus-2018-32964087f5d24c3e90482724ddfc2fef', '_blank', 'noopener')] },
      { t: 'head', n: '크레딧 · 하늘과 무늬 사진', d: '하늘 사진 두 장(Greg Zaal · Jarod Guest)과 땅 · 도로 · 벽 · 지붕 사진 20가지(Rob Tuytel · Charlotte Baglioni · Dario Barresi · Dimitrios Savva · Rico Cilliers · Jenelle van Heerden · Sergej Majboroda)는 Poly Haven 이 공개한 자료입니다 (CC0 · 퍼블릭 도메인). 게임에 맞게 크기를 줄이고 색을 다듬었습니다.', act: ['Poly Haven', () => window.open('https://polyhaven.com', '_blank', 'noopener')] },
      { t: 'head', n: '크레딧 · 라이선스', d: 'CC BY 4.0 — 제작자를 밝히면 누구나 고쳐 쓰고 나눌 수 있는 라이선스입니다. 사람 얼굴 · 몸의 바탕은 MakeHuman 프로젝트의 기본 자료(CC0 · 퍼블릭 도메인)입니다.', act: ['CC BY 4.0', () => window.open('https://creativecommons.org/licenses/by/4.0/deed.ko', '_blank', 'noopener')] },
      { t: 'head', n: '실제 자동차 브랜드', d: 'McLaren · 765LT · P1 은 McLaren Automotive, Bugatti · Chiron 은 Bugatti Automobiles, Lamborghini · Sesto Elemento · Revuelto 는 Automobili Lamborghini, Koenigsegg · CC850 · Gemera 는 Koenigsegg Automotive, Countach · Gallardo · Urus 도 Automobili Lamborghini, Chevrolet · Corvette · Stingray 는 General Motors, Rolls-Royce · Ghost 는 Rolls-Royce Motor Cars, Porsche · 911 · Turbo 는 Dr. Ing. h.c. F. Porsche AG, Tesla · Cybertruck 은 Tesla, Inc. 의 상표입니다. 이 게임은 이 회사들과 아무 관계가 없고 허락이나 후원을 받지 않았으며, 실제 차의 모습을 본뜬 팬 모델을 보여 줄 뿐입니다 (차 로고는 지움). 상표권자가 문제를 알려 오면 바로 고치거나 내리겠습니다.' },
    ] },
  ];
  const SENS_KEYS = ['sens_iron', 'sens_reddot', 'sens_holo', 'sens_x2', 'sens_x3', 'sens_x4', 'sens_x6', 'sens_x8'];
  const keysOf = (tab) => tab.items.filter((it) => it.k).map((it) => it.k);
  const ALL_KEYS = [].concat(...TABS.map(keysOf));
  let tabId = 'gfx';
  const order = () => IS_TOUCH ? ['gfx', 'ctl', 'tch', 'hud', 'snd', 'lby', 'etc', 'info'] : ['gfx', 'ctl', 'hud', 'snd', 'lby', 'etc', 'tch', 'info'];
  const same = (a, b) => typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-6 : JSON.stringify(a) === JSON.stringify(b);
  const isDef = (k) => same(SETTINGS[k], DEFAULT_SETTINGS[k]);

  // 값 바꾸기 — quiet: 저장·다시 그리기는 호출한 쪽이
  function set(k, v, quiet) {
    SETTINGS[k] = v;
    // 엑스트라 품질을 고르면 그림자도 최고로 (그림자가 꺼져 있지 않을 때) — 따로 낮출 수 있음
    if (k === 'quality' && v === 'extra' && !quiet && SETTINGS.shadows !== 'off' && SETTINGS.shadows !== 'ultra') { SETTINGS.shadows = 'ultra'; G.applySettings('shadows'); }
    G.applySettings(k);
  }
  function resetKeys(keys) {
    for (const k of keys) { const d = DEFAULT_SETTINGS[k]; set(k, d && typeof d === 'object' ? JSON.parse(JSON.stringify(d)) : d, true); }
    if (keys.includes('touchLayout') && typeof Touch !== 'undefined') Touch.apply();
    saveSettings(); render(); Audio.ui();
  }
  function close() { $('settingsPanel').hidden = true; HUD.renderLobby(); }

  // ---------- 그리기 ----------
  function render() {
    const tabs = $('setTabs'), pane = $('setPane'); if (!tabs || !pane) return;
    const keep = pane.dataset.tab === tabId ? pane.scrollTop : 0;
    tabs.innerHTML = '';
    for (const id of order()) {
      const T = TABS.find((x) => x.id === id), b = h('button', 'set-tab' + (id === tabId ? ' on' : '')); b.type = 'button';
      b.innerHTML = T.ico; b.appendChild(h('span', '', T.n));
      const n = keysOf(T).filter((k) => !isDef(k)).length; if (n) { const c = h('i', 'set-cnt', String(n)); c.title = `기본값과 다른 항목 ${n}개`; b.appendChild(c); }
      b.addEventListener('click', () => { if (tabId === id) return; tabId = id; Audio.ui(); render(); });
      tabs.appendChild(b);
    }
    const T = TABS.find((x) => x.id === tabId);
    $('setTitle').textContent = T.n;
    const rs = $('setReset'), changed = keysOf(T).some((k) => !isDef(k));
    rs.disabled = !changed; rs.onclick = () => { resetKeys(keysOf(T)); HUD.toast(`${T.n} 설정을 기본값으로 되돌렸습니다`, 'ok'); };
    pane.innerHTML = ''; pane.dataset.tab = tabId;
    for (const it of T.items) {
      if (it.when && !it.when()) continue;
      if (it.dev === 'touch' && !IS_TOUCH) continue;
      pane.appendChild(row(it));
    }
    pane.scrollTop = keep;
  }
  function head(it, r) {
    const L = h('div', 'set-lbl'), nm = h('div', 'set-nm', it.n); L.appendChild(nm);
    if (it.k && DEVICE_SETTINGS.includes(it.k)) { const tg = h('span', 'set-dev', '이 기기'); tg.title = '이 기기에만 저장 — 로그인해도 다른 기기와 공유하지 않습니다'; nm.appendChild(tg); }
    if (it.k && !isDef(it.k)) {
      const rb = h('button', 'set-undo', '↺'); rb.type = 'button'; rb.title = '기본값으로 (' + fmtVal(it, DEFAULT_SETTINGS[it.k]) + ')';
      rb.addEventListener('click', () => resetKeys([it.k])); nm.appendChild(rb);
    }
    if (it.d) L.appendChild(h('div', 'set-desc', it.d));
    r.appendChild(L); return L;
  }
  function fmtVal(it, v) {
    if (it.f) return it.f(v);
    if (it.t === 'tog') return v ? '켬' : '끔';
    const o = (it.o || []).find((x) => x[0] === v); return o ? o[1] : String(v);
  }
  function row(it) {
    if (it.t === 'head') {
      const r = h('div', 'set-sec'), L = h('div', 'set-lbl'); L.appendChild(h('div', 'set-sec-t', it.n)); if (it.d) L.appendChild(h('div', 'set-desc', it.d)); r.appendChild(L);
      if (it.act) { const b = h('button', 'btn sm ghost', it.act[0]); b.type = 'button'; b.addEventListener('click', () => { Audio.ui(); it.act[1](); }); r.appendChild(b); }
      return r;
    }
    if (it.t === 'note') return h('div', 'set-note warn', it.n);
    if (it.t === 'preset') return presetRow();
    if (it.t === 'chprev') return chPreview();
    if (it.t === 'lobby') return lobbyPick();
    if (it.t === 'tslot') return slotRow();
    if (it.t === 'push') return Push.row();   // v36.1 알림 받기 (10_push.js)
    const r = h('div', 'set-item' + (it.sm ? ' sm' : '')); head(it, r);
    const C = h('div', 'set-ctl'); r.appendChild(C);
    if (it.t === 'seg') {
      const s = h('div', 'seg set-seg');
      for (const [v, l] of it.o) {
        const b = h('button', SETTINGS[it.k] === v ? 'on' : '', l); b.type = 'button';
        b.addEventListener('click', () => { if (SETTINGS[it.k] === v) return; set(it.k, v); saveSettings(); render(); Audio.ui(); });
        s.appendChild(b);
      }
      C.appendChild(s);
    } else if (it.t === 'tog') {
      const b = h('button', 'set-sw' + (SETTINGS[it.k] ? ' on' : '')); b.type = 'button'; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(!!SETTINGS[it.k]));
      b.innerHTML = '<i></i>'; b.appendChild(h('span', '', SETTINGS[it.k] ? '켬' : '끔'));
      b.addEventListener('click', () => { set(it.k, !SETTINGS[it.k]); saveSettings(); render(); Audio.ui(); });
      C.appendChild(b);
      if (it.info) { const tx = it.info(); if (tx) C.appendChild(h('div', 'set-info', tx)); }   // v34.1 켬/끔 항목도 지금 상태 한 줄
    } else if (it.t === 'color') {
      const s = h('div', 'set-sw-row'), cur = String(SETTINGS[it.k] || '').toLowerCase();
      for (const [v, l] of it.o) {
        const b = h('button', 'set-col' + (cur === v ? ' on' : '')); b.type = 'button'; b.title = l; b.style.setProperty('--c', v); b.setAttribute('aria-label', l);
        b.addEventListener('click', () => { set(it.k, v); saveSettings(); render(); Audio.ui(); });
        s.appendChild(b);
      }
      // v36.2 직접 고르기: 무지개 테 안에 지금 색 · 누르면 기기의 색 고르기 창 (끄는 동안에도 미리 보기에 바로 반영)
      if (it.custom) {
        const own = !it.o.some(([v]) => v === cur), b = h('label', 'set-col cust' + (own ? ' on' : '')); b.title = '직접 고르기'; b.style.setProperty('--c', own ? cur : '#20262a');
        const inp = h('input'); inp.type = 'color'; inp.value = /^#[0-9a-f]{6}$/.test(cur) ? cur : '#ffffff'; inp.setAttribute('aria-label', '조준점 색 직접 고르기');
        inp.addEventListener('input', () => { set(it.k, inp.value.toLowerCase()); b.style.setProperty('--c', inp.value); });
        inp.addEventListener('change', () => { set(it.k, inp.value.toLowerCase()); saveSettings(); render(); });
        b.appendChild(inp); s.appendChild(b);
      }
      C.appendChild(s);
    } else if (it.t === 'shape') {
      const s = h('div', 'set-shapes');
      for (const [v, l] of it.o) {
        const b = h('button', 'set-shp' + (SETTINGS[it.k] === v ? ' on' : '')); b.type = 'button'; b.title = l; b.setAttribute('aria-label', '조준점 모양: ' + l);
        b.appendChild(Xhair.icon(v)); b.appendChild(h('span', '', l));
        b.addEventListener('click', () => { if (SETTINGS[it.k] === v) return; set(it.k, v); saveSettings(); render(); Audio.ui(); });
        s.appendChild(b);
      }
      C.appendChild(s);
    } else if (it.t === 'range') {
      const [mn, mx, st] = it.r, w = h('div', 'set-rng');
      const minus = h('button', 'set-step', '−'), plus = h('button', 'set-step', '+'); minus.type = plus.type = 'button';
      const inp = h('input'); inp.type = 'range'; inp.min = mn; inp.max = mx; inp.step = st; inp.value = SETTINGS[it.k]; inp.id = 'set_' + it.k;
      const val = h('b', 'set-val', fmtVal(it, SETTINGS[it.k])), info = it.info ? h('div', 'set-info', it.info()) : null;
      const fill = () => inp.style.setProperty('--p', ((SETTINGS[it.k] - mn) / (mx - mn) * 100).toFixed(1) + '%');
      const live = (v) => { v = Math.round(clamp(v, mn, mx) / st) * st; v = +v.toFixed(4); set(it.k, v); inp.value = v; val.textContent = fmtVal(it, v); fill(); if (info) info.textContent = it.info(); };
      inp.addEventListener('input', () => live(parseFloat(inp.value)));
      inp.addEventListener('change', () => { saveSettings(); render(); });
      // −/+ : 한 칸씩 (꾹 누르면 계속)
      for (const [b, dir] of [[minus, -1], [plus, 1]]) {
        let tm = 0; const stop = () => { clearTimeout(tm); tm = 0; };
        const stepOnce = () => live(SETTINGS[it.k] + dir * st);
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); stepOnce(); Audio.ui(); const rep = (d) => { tm = setTimeout(() => { stepOnce(); rep(70); }, d); }; rep(380); });
        b.addEventListener('pointerup', () => { if (tm) { stop(); saveSettings(); render(); } });
        b.addEventListener('pointerleave', () => { if (tm) { stop(); saveSettings(); render(); } });
        b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); stepOnce(); saveSettings(); render(); } });
      }
      fill(); w.append(minus, inp, plus, val); C.appendChild(w); if (info) C.appendChild(info);
    } else if (it.t === 'btn') {
      const b = h('button', 'btn sm' + (it.danger ? ' danger' : ''), it.b); b.type = 'button';
      b.addEventListener('click', () => { Audio.ui(); it.fn(b); }); C.appendChild(b);
    }
    return r;
  }
  // v33.3 버튼 배치 칸 1·2·3 — 계정에 저장되어 다른 기기에서도 그대로 · 저장된 칸을 누르면 그 배치로, 빈 칸을 누르면 지금 배치를 그 칸에 저장
  function slotRow() {
    const r = h('div', 'set-item'), L = h('div', 'set-lbl'), nm = h('div', 'set-nm', '버튼 배치 칸');
    L.appendChild(nm); L.appendChild(h('div', 'set-desc', '배치를 3개까지 저장해 두고 바꿔 씁니다 · 로그인하면 다른 기기에서도 같은 배치 · 빈 칸을 누르면 지금 배치를 그 칸에 저장'));
    r.appendChild(L); const C = h('div', 'set-ctl'), s = h('div', 'seg set-seg tslots'); r.appendChild(C);
    for (let i = 0; i < 3; i++) {
      const has = Touch.slotHas(i), b = h('button', (SETTINGS.tslot === i ? 'on' : '') + (has ? '' : ' empty')); b.type = 'button';
      b.innerHTML = `<b>${i + 1}</b><small>${has ? '저장됨' : '비어 있음'}</small>`;
      b.addEventListener('click', () => { Audio.ui(); Touch.useSlot(i); render(); });
      s.appendChild(b);
    }
    C.appendChild(s); return r;
  }
  function presetRow() {
    const r = h('div', 'set-presets');
    for (const P of PRESETS) {
      const on = Object.keys(P.v).every((k) => same(SETTINGS[k], P.v[k]));
      const b = h('button', 'set-pre p-' + P.id + (on ? ' on' : '')); b.type = 'button';
      const bars = h('span', 'bars'); for (let i = 0; i < 4; i++) bars.appendChild(h('i', i <= PRESETS.indexOf(P) ? 'f' : ''));
      b.append(bars, h('b', '', P.n), h('small', '', P.d));
      b.addEventListener('click', () => { for (const k in P.v) set(k, P.v[k], true); saveSettings(); render(); Audio.ui(); HUD.toast(`그래픽: ${P.n}`, 'ok'); });
      r.appendChild(b);
    }
    return r;
  }
  // v36.2 조준점 미리 보기: 경기와 같은 그리기 함수 · 같은 크기 (10_hud_xhair.js)
  function chPreview() { return Xhair.preview(h); }
  // v30 로비 화면 카드: 가진 것은 눌러서 바로 바꿈 · 못 가진 것은 얻는 곳 · 파티원이면 지금은 방장의 로비가 보인다고 알림
  function lobbyPick() {
    const box = h('div', 'lbp'), cur = LobbyTheme.mine(), lead = LobbyTheme.leaderLb(), msg = h('div', 'lbp-msg');
    if (lead) msg.textContent = `파티 중에는 방장의 로비가 보입니다 — 지금: ${LOBBIES[lead].name}. 파티에서 나오면 내가 고른 로비로 돌아옵니다.`;
    const grid = h('div', 'lbp-grid');
    for (const id of LobbyTheme.list()) {
      const L = LOBBIES[id], own = LobbyTheme.owns(id), rc = RARITY[L.rar] || RARITY[0], on = id === cur;
      const b = h('button', 'lbp-card' + (on ? ' on' : '') + (own ? '' : ' lock') + (L.dev ? ' dev' : '') + (L.free ? ' free' : '')); b.type = 'button'; b.style.setProperty('--rc', rc.color);
      const img = h('img'); img.src = LobbyTheme.art(id); img.alt = ''; b.appendChild(img);
      b.appendChild(h('span', 'lbp-nm', L.name));
      b.appendChild(h('span', 'lbp-tag', on ? '사용 중' : own ? (L.dev ? '개발자 전용' : L.free ? '기본' : L.lim ? 'LIMITED ' + L.lim : rc.name) : L.dev ? '개발자 전용' : L.src));
      if (!own) b.appendChild(h('span', 'lbp-lock', '🔒'));
      b.addEventListener('click', () => {
        Audio.ui();
        if (!own) { msg.textContent = L.dev ? `「${L.name}」은 개발자·부개발자 계정만 쓸 수 있습니다.` : L.lim ? `「${L.name}」은 ${L.src} 쓸 수 있는 한정 로비입니다. 지금은 얻을 수 없습니다.` : `「${L.name}」은 ${L.src}에서 얻을 수 있습니다.`; return; }
        LobbyTheme.set(id); render();
      });
      grid.appendChild(b);
    }
    box.appendChild(grid); box.appendChild(msg);
    return box;
  }
  function open() { render(); $('settingsPanel').hidden = false; }
  return { render, open, close, TABS };
})();
