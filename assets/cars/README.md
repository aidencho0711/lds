# assets/cars — 실제 차 모델 (내려받은 3D 모델을 게임용으로 구운 것)

v41.6 부터. 게임이 쓰는 것은 여기 `.bin` 뿐이고, 원본 모델 파일은 저장소에 싣지 않는다 (용량 · 원본 그대로 재배포하지 않음).
`build.js` 가 `<id>.bin` 을 `dist/c/car-<id>.해시.bin` 으로 내보내고 `src/05_models_vskin_real.js` 의 `/*LD_CARS*/null` 자리에 주소를 넣는다.
게임은 로비가 뜬 뒤(페이지가 다 뜨고 4초) 받고 — 서비스 워커가 캐시 — 받기 전에는 그 스킨이 그 차종의 기본 모양 (v42.1 부터 2인승 여섯은 2인승 세단 · GEMERA 는 세단).
크레딧은 게임 안 **설정 › 정보** 에도 같은 내용으로 있다 — 새 모델을 넣으면 거기에도 적는다.

## 765lt.bin — 765LT SPIDER (엡실론 차량 V007 · `sedan_765lt`)

- **원본**: 「3d model Supercar McLaren 765LT VR Ready」 — 제작 **zizian** (Sketchfab)
  https://sketchfab.com/3d-models/3d-model-supercar-mclaren-765lt-vr-ready-70106c466d664a909b9920f292a64bbe (2026-12-23 에 glTF 로 받음)
- **라이선스**: **CC BY 4.0** — https://creativecommons.org/licenses/by/4.0/ (제작자 · 출처 · 라이선스 · 고친 것을 밝히면 고쳐 쓰고 나눌 수 있음)
- **고친 것** (`tools/car_bake.js`):
  삼각형 약 22만 → 정밀 약 3만 2천 (meshoptimizer · v42.4 부터 약 4만 6천) · 거리 단계(.lo) 따로 · 차 로고(Logo · FrontColor 재질)와 다른 모델 이름이 붙은 부품(Calliper… 노드 · 가운데 빨간 띠)을 지움 ·
  원본에 없는 브레이크 디스크와 캘리퍼를 코드로 더함 · 후미등 렌즈 유리를 지우고 램프를 빛 연출 묶음으로 · 텍스처 없이 재질 색만 정점 색으로 · 도색(body)은 흰색으로 구워 게임 색을 받게 · 게임 좌표(앞 +z · 축거 2.66 m · 바닥 y 0)로 크기 맞춤
- **출처 확인**: 재질 이름이 한 사람의 포르투갈어 규칙(Pintura · Vidros · Banco …)으로 통일되어 제작자 본인 작업으로 봄. 같은 제작자의 Regera 모델은 몸체 재질 · 부품이 다른 모델 이름이라(다른 사람 모델을 짜깁기) 쓰지 않음
- **상표**: McLaren · 765LT 는 McLaren Automotive 의 상표 — 이 게임은 McLaren 과 관계없음 (차 로고는 지움 · 이름은 스킨 설명과 크레딧에만)

## v41.7 — ALIEEEN 의 무료 모델 여섯 (엡실론 차량 V008~V013)

모두 제작 **ALIEEEN** (Sketchfab · 옛 이름 Desiccated_Lemon — 일부 license.txt 에 옛 이름) · **CC BY 4.0** · 2026-12-23 에 glTF 로 받음.
출처 확인: 재질 · 노드 이름이 한 사람의 깔끔한 Blender 규칙(Main_Body · Headlight_glass · Tail_light …)으로 모델마다 같아 본인 작업으로 봄.

| 파일 | 스킨 | 원본 |
|---|---|---|
| chiron.bin | CHIRON (V008 · `sedan_chiron`) | 「Free Bugatti Chiron」 https://sketchfab.com/3d-models/free-bugatti-chiron-374890e62c5a44e9a739ca638b6e0a18 |
| p1gtr.bin | P1 GTR (V009 · `sedan_p1gtr`) | 「Free McLaren P1 GTR」 https://sketchfab.com/3d-models/free-mclaren-p1-gtr-d805bec04cf5407fa7c036c20c726d39 |
| sesto.bin | SESTO ELEMENTO (V010 · `sedan_sesto`) | 「Free Lamborghini Sesto Elemento」 https://sketchfab.com/3d-models/free-lamborghini-sesto-elemento-d96a03102e744dccae648c381a734d1c |
| cc850.bin | CC850 (V011 · `sedan_cc850`) | 「Free Koenigsegg CC850」 https://sketchfab.com/3d-models/free-koenigsegg-cc850-a6a3561352084a0a9a32d57e4a75b478 |
| gemera.bin | GEMERA (V012 · `sedan_gemera`) | 「Free Koenigsegg Gemera」 https://sketchfab.com/3d-models/free-koenigsegg-gemera-8bae74bd359940508717afb5c1f212a3 |
| revuelto.bin | REVUELTO (V013 · `sedan_revuelto`) | 「Free Lamborghini Revuelto」 https://sketchfab.com/3d-models/free-lamborghini-revuelto-cf52245eb68f48daa909c7ad2a8deaa3 |

- **고친 것** (`tools/car_bake.js` 의 각 설정): 삼각형 약 5~10만 → 정밀 약 2.8~3.3만(v42.4 부터 약 3.5~4.7만) · 거리 단계 따로 · 차 로고 · 휠 캡 로고 · 타이어 글자 · CC850 문 글자를 지움 · 텍스처 없이 재질 색(비우면 텍스처 평균)만 정점 색으로 ·
  도색(body)은 흰색으로 · 헤드램프 · 후미등을 빛 연출 묶음으로(렌즈 유리는 뺌) · 게임 좌표(앞 +z · 축거 2.66 m · 바닥 y 0)로 크기 · 방향 맞춤 · 캘리퍼 · 디스크는 원본 것.
- **상표**: Bugatti · Chiron(Bugatti Automobiles) · McLaren · P1(McLaren Automotive) · Lamborghini · Sesto Elemento · Revuelto(Automobili Lamborghini) · Koenigsegg · CC850 · Gemera(Koenigsegg Automotive) — 이 게임은 이 회사들과 관계없음.

## v42.4 — 휠 · 디테일 손질 (일곱 대 다시 굽기)

- 줄이는 몫을 차마다 `KEEP({ … })` 로 (기본 몸체 1.1만 · 광택 1.4만 · 휠 3,600 · 타이어 800 …) — 765LT 몸체 1.3만 · 광택 1.6만 · SESTO 광택 1.22만 · REVUELTO 휠 5,600.
  정밀 단계 약 3.5~4.7만 삼각형 · 일곱 파일 합 약 5.8 MB (전 4.9 MB) · 경기 중 일곱 대만 한 장면에 두고 그리기 시간을 재면 전과 거의 같음 (삼각형 24만 → 35만 · 그리기 호출 104 그대로 · 중앙 약 3.2~3.9 → 3.7~3.8 ms)
- 휠(rim) 묶음만 테두리를 잠그고(meshoptimizer `LockBorder`) 줄임 — 스포크 사이 구멍 · 틈이 생기지 않게. 몫의 1.3배를 넘으면 예전처럼 잠그지 않고 줄임.
  몸체는 잠그지 않음 (잠그면 765LT 뒤 디퓨저 판이 하얗게 비침)
- `rimIn` (GEMERA): 원본은 휠이 몸체 카본 묶음(Object_49 · 54 · 55 — 밑판 · 옆 스커트와 한 덩어리)에 들어 있어 돌지 않았음 → 타이어 원통 안에 온전히 든 삼각형만 휠로 옮김 (노란 캘리퍼 Object_36 은 몸체에 그대로)
- `flipMat` (REVUELTO): 왼쪽 휠(재질 'material')의 법선이 77% 안쪽을 보아 굽기가 바깥 면을 뒤로 감았음 → 그 재질만 감김을 뒤집음 · 휠 색 건메탈 0x6a6f77
- 찾기 도구: `LDWHEEL=1` 휠 원통 안의 휠 아닌 삼각형을 재질 · 노드별로 셈 · `LDOUT=<폴더>` 출력 폴더 · `LDKEEP=<배수>` 몫을 배수로 (원본에 가까운 비교용 굽기)

## v42.5 — 실제 차 아홉 (엡실론 차량 V014~V021 + URUS V005)

모두 Sketchfab 에서 **CC BY 4.0** 으로 공개된 모델 — 제작자 · 출처 · 라이선스 · 고친 것은 게임 설정 › 정보 크레딧과 아래 표에.
URUS 는 v41 의 자체 디자인 UAZ 스킨 ARDENTE RS(`uaz_ardente`)를 같은 id · 번호 그대로 실제 차로 바꾼 것 (가진 사람은 그대로 · 파일을 받기 전에는 ARDENTE RS 코드 모양).

| 파일 | 스킨 (차종) | 원본 · 제작 |
|---|---|---|
| countach.bin | COUNTACH LPI 800-4 (V014 · `coupe_countach` · 2인승 세단) | 「Free Lamborghini Countach 2021」 ALIEEEN — https://sketchfab.com/3d-models/free-lamborghini-countach-2021-cf4e16b74ef7499abbdf591c665fc0ee |
| countachse.bin | COUNTACH SE (V015 · `coupe_countachse` · 2인승 세단) | 「Free Lamborghini countach SE」 ALIEEEN — https://sketchfab.com/3d-models/free-lamborghini-countach-se-1fba239e5e66456eb5cff55f96485f00 |
| gallardo.bin | GALLARDO (V016 · `coupe_gallardo` · 2인승 세단) | 「Free Lamborghini Gallardo 2004」 ALIEEEN — https://sketchfab.com/3d-models/free-lamborghini-gallardo-2004-e6a7d7e98f4c46ca841eb930184b0f09 |
| tokyo.bin | GALLARDO DRIFT (V017 · `coupe_gdrift` · 2인승 세단) | 「Free Lamborghini Gallardo Tokyo Drift」 ALIEEEN — https://sketchfab.com/3d-models/free-lamborghini-gallardo-tokyo-drift-4e52dc4049f54cecb0b0445379c9a5c3 |
| corvette.bin | CORVETTE C8 (V018 · `coupe_c8` · 2인승 세단) | 「2019 Chevrolet Corvette C8 Stingray」 Haris3D (Hari Prasath R) — https://sketchfab.com/3d-models/2019-chevrolet-corvette-c8-stingray-790c40ccff6843eab0b7b4bd18421ff8 |
| ghost.bin | GHOST (V019 · `sedan_ghost` · 세단) | 「Rolls Royce Ghost」 kurojishi — https://sketchfab.com/3d-models/rolls-royce-ghost-1f614e803fc24946b83bdc2dd9926d62 |
| p911.bin | 911 TURBO (V020 · `sedan_930` · 세단) | 「FREE 1975 Porsche 911 (930) Turbo」 Lionsharp Studios — https://sketchfab.com/3d-models/free-1975-porsche-911-930-turbo-8568d9d14a994b9cae59499f0dbed21e |
| urus.bin | URUS (V005 · `uaz_ardente` · UAZ) | 「Lamborghini Urus 2018」 Kai Xiang (kirikom9000) — https://sketchfab.com/3d-models/lamborghini-urus-2018-32964087f5d24c3e90482724ddfc2fef |
| cyber.bin | CYBERTRUCK (V021 · `pickup_cyber` · 픽업트럭) | 「Tesla Cybertruck」 vasyl.yarmola — https://sketchfab.com/3d-models/tesla-cybertruck-936a6e7c4e6f46e1a3b270c93c8ea2ee |

- **고친 것**: 다른 차와 같이 — 삼각형 줄임(정밀 약 4~5만) · 거리 단계 · 텍스처 대신 재질 색 · 빛 · 도색을 게임 방식으로 · 차종 물리 축거(2인승 세단 · 세단 2.66 m · UAZ 2.4 m · 픽업 3.22 m)에 맞춰 크기.
  지운 것: 차 로고 · 배지(GHOST 트렁크 · 그릴 위 · 911 「turbo」 글씨 · 보닛 문장 · CORVETTE 뒤 문장 · URUS 휠 캡 로고 · 앞 방패 그림) · 번호판 글자 · 스티커 · 911 안테나와 실내 방향제(상표) · COUNTACH SE 진열 상자.
  URUS 코 끝 방패는 판만 남김 (지우면 밑의 문장 · 구멍이 드러남 — 차체 한 색이라 무늬가 없음).
- **새 굽기 도구**: `tex: { mat, f }` — 텍스처 한 장에 모든 부품이 든 모델(URUS · CYBERTRUCK)에서 삼각형마다 가운데 UV 의 텍스처 색(과 발광 색)을 뽑아 이름을 붙여 묶음으로 나눔 (`재질#이름`) ·
  `cut: { node, t }` — 크기를 재기 전에 원본 좌표로 조각을 지움 (911 안테나 끝이 높이를 늘리던 것) · `LDEXH="x0,y0,z0,x1,y1,z1"` (`LDEXHMIN` · `LDEXHMAX`) — 상자 안의 작은 연결 조각을 재질별로 나열 (배기구 끝 · 배지 찾기)
- **용량**: 열여섯 파일 합 약 13.1 MB (전 5.8 MB · 한 대 0.7~1.1 MB). 로비가 뜬 뒤 가진 차 먼저 하나씩 3초 쉬며 받고, 데이터 절약이면 가진 차만 · 나머지는 상점 · 창고가 그 차를 그릴 때.
  74 봇 경기에서 새 차 아홉을 한 장면에 두고 재면 이미 있던 실제 차 아홉과 그리기 · 시뮬레이션 시간이 같은 수준 (삼각형 137만 → 138만).
- **상표**: Lamborghini · Countach · Gallardo · Urus(Automobili Lamborghini) · Chevrolet · Corvette · Stingray(General Motors) · Rolls-Royce · Ghost(Rolls-Royce Motor Cars) · Porsche · 911 · Turbo(Dr. Ing. h.c. F. Porsche AG) · Tesla · Cybertruck(Tesla, Inc.) —
  이 게임은 이 회사들과 관계없고 허락 · 후원을 받지 않음. 차 디자인의 권리도 각 회사에 있음 (911 원본 설명도 그렇게 밝힘). 상표권자가 알려 오면 바로 고치거나 내림.
- **출처 확인**: COUNTACH 2021 페이지에 「훔친 모델」이라는 댓글이 하나 있으나 근거가 없고 제작자가 반박함 · 다른 원본은 제작자 본인 작업으로 보임 (게임에서 뽑은 모델이 아님).

## v42.51 — COUNTACH 두 대 다시 굽기 (countach.bin · countachse.bin)

- **면 방향**: 두 원본은 양면 재질이라 법선이 곳곳에서 안쪽을 봐도 원본에서는 티가 나지 않음 — 굽기가 감기를 원본 법선 쪽으로 맞추고 게임은 앞면만 그려서
  옆 흡기 · 문 뒤 루버 · 문턱 · 범퍼 아래의 바깥면이 빠지고 그 뒤 판(과 바탕)이 보였음. 새 굽기 설정 `orient: 1` — 삼각형 가운데에서 양쪽 반구로 광선 48 개를 쏴(유리는 지나감)
  밖으로 더 많이 빠지는 쪽을 앞면으로 · 양쪽 다 잘 보이는 얇은 판(날 · 날개 · 루버)은 뒷면을 하나 더 (LPI 800-4 뒤집음 14689 · 더함 311 / SE 896 · 218) · 양쪽 다 막힌 속 부품은 원본 법선대로.
  두 대 다 굽는 데 20 초쯤. 다른 실제 차 열넷은 한 면 · 양면으로 그려 비교해 보니 비쳐 보이는 구멍이 차 화소의 0.4 % 아래라 그대로 둠.
- **색**: LPI 800-4 의 Extra_things(배기 끝 · 디퓨저 · 엔진 덮개 틀)는 삼각형이 모두 텍스처의 짙은 회색 자리인데 텍스처 평균(보라 빈자리가 섞임)으로 칠해 보라 · 회색으로 보였음 → 0x222224.
  엔진은 `tex` 로 삼각형마다 텍스처 색 · 카본 0x37373a · 유리 0x22262a · 지붕과 엔진 덮개 유리(LPI Object_13 · SE Object_28)는 원본의 거의 검은 색유리(불투명 70 %)라
  게임 유리(36 %)로는 밑의 엔진이 하얗게 비쳐 짙은 유광 판(0x141416)으로.
- **삼각형**: 차체 11000 → 13000 · 유광 LPI 16000 · SE 20000 (SE 유광이 원본 26724 → 14000 으로 반이 되던 것) — 정밀 LPI 44870 · SE 48473.
- **용량**: countach 912864 → 952444 · countachse 818492 → 939680 바이트 · 열여섯 파일 합 약 13.2 MB.
  74 봇 경기에서 새 차 아홉(고친 COUNTACH 둘 포함)을 한 장면에 두고 재면 이미 있던 실제 차 아홉과 그리기 시간이 같은 수준.

## 다시 굽기

```bash
# 원본 glTF 를 받은 폴더(빈 새 폴더에 풀 것)와 굽기 도구가 쓰는 모듈 폴더를 넘김 — 저장소 package.json 에는 넣지 않음
npm install --prefix <모듈 폴더> @gltf-transform/core@4 meshoptimizer@0.22 sharp
node tools/car_bake.js <765lt|chiron|p1gtr|sesto|cc850|gemera|revuelto|countach|countachse|gallardo|tokyo|corvette|ghost|p911|urus|cyber> <원본>/scene.gltf <모듈 폴더>/node_modules
# 지울 조각 찾기: LDBOX="x0,y0,z0,x1,y1,z1" (게임 좌표 m) 를 붙여 돌리면 그 상자 안 삼각형을 노드 · 재질별로 셈 → 설정의 fx 에 { k: null, mat, node, t } 로
```

형식 'LDV1': `'LDV1'` · u32 머리글 길이 · JSON 머리글(`{ id, title, author, license, src, q, g: { 묶음: { v, i, p, n, c, x, x32 } }, wheels, wrF, wrR, box, exh, hl }` — exh 배기구 끝 · hl 헤드램프 빛 가운데 · v41.7) · 덩어리
(위치 int16×3 × q · 법선 int8×3 · 색 uint8×3 · 인덱스 uint16 | uint32 — 덩어리마다 4바이트 맞춤). 읽는 곳은 `src/05_models_vskin_real.js` `parse`.
