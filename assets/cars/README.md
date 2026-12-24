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

## 다시 굽기

```bash
# 원본 glTF 를 받은 폴더(빈 새 폴더에 풀 것)와 굽기 도구가 쓰는 모듈 폴더를 넘김 — 저장소 package.json 에는 넣지 않음
npm install --prefix <모듈 폴더> @gltf-transform/core@4 meshoptimizer@0.22 sharp
node tools/car_bake.js <765lt|chiron|p1gtr|sesto|cc850|gemera|revuelto> <원본>/scene.gltf <모듈 폴더>/node_modules
# 지울 조각 찾기: LDBOX="x0,y0,z0,x1,y1,z1" (게임 좌표 m) 를 붙여 돌리면 그 상자 안 삼각형을 노드 · 재질별로 셈 → 설정의 fx 에 { k: null, mat, node, t } 로
```

형식 'LDV1': `'LDV1'` · u32 머리글 길이 · JSON 머리글(`{ id, title, author, license, src, q, g: { 묶음: { v, i, p, n, c, x, x32 } }, wheels, wrF, wrR, box, exh, hl }` — exh 배기구 끝 · hl 헤드램프 빛 가운데 · v41.7) · 덩어리
(위치 int16×3 × q · 법선 int8×3 · 색 uint8×3 · 인덱스 uint16 | uint32 — 덩어리마다 4바이트 맞춤). 읽는 곳은 `src/05_models_vskin_real.js` `parse`.
