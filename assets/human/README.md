# assets/human — 사실 얼굴 · 몸 데이터 (초대규모 1부)

`head.bin` 은 `tools/human_bake.js` 가, `body.bin` 은 `tools/human_bake_body.js` 가 아래 원본에서 필요한 부분만 잘라 작게 구운 파일입니다. 원본 파일은 저장소에 넣지 않습니다.

- **원본**: MakeHuman 1.x 의 핵심 데이터 — https://github.com/makehumancommunity/makehuman (`makehuman/data`, 2026-12-18 에 받음)
  - `3dobjs/base.obj` (기본 사람 메시) · `rigs/default.mhskel` · `rigs/default_weights.mhw` (기본 뼈 · 무게)
  - `targets/macrodetails/*` 중 아프리카 · 아시아 · 유럽 × 남녀, `targets/{head,forehead,eyebrows,eyes,nose,mouth,chin,cheek,ears,neck}/*` 의 얼굴 target
- **라이선스**: MakeHuman 의 기본 메시 · 뼈 · target 은 **CC0 1.0** (퍼블릭 도메인 기증)입니다 — 출처 표시 의무는 없지만 여기에 적어 둡니다.
  MakeHuman 프로그램 자체(AGPL)의 코드는 쓰지 않았고, 데이터 파일만 읽어 새 형식으로 바꿨습니다.

## head.bin — 머리 · 목 (~600KB, 전송 ~330KB)

- **다시 굽기**: `node tools/human_bake.js <내려받은 makehuman/data 폴더>` → `assets/human/head.bin`
  (형식: 'LDH1' + 머리글 길이 + JSON 머리글 + 4바이트 맞춤 덩어리들 — 자세한 것은 `tools/human_bake.js` 맨 위 주석)

## body.bin — 목 아래 몸 한 덩어리: 몸통 · 어깨 · 팔 · 손 (~260KB, gzip ~180KB)

- 예전 `limb.bin`(팔 · 손만 따로)을 대신합니다 — 몸통과 팔을 따로 만들어 붙이면 어깨 · 겨드랑이 · 목이 부품처럼 보여서, 원본 메시의 이어진 면을 그대로 씁니다.
- 왼쪽 반(+가운데 줄)만 굽고 오른쪽은 게임이 거울로 만듭니다. 정점 2,983 · 삼각형 5,848 (반쪽 · 엉덩이 위부터 목 끝까지).
- 몸통: 엉덩이 · 어깨 · 목 높이를 게임 뼈대에 맞추고, 단면은 높이마다 예전 몸 단면(04_body.js TORSO · PELVIS)에 맞춘 배율(가로 0.9~1.15 · 앞뒤 0.85~1.2)로만 늘여 생김은 그대로 둡니다.
  팔: 예전 limb 굽기와 같이 펴서 게임 위팔 · 아래팔 길이와 팔 단면에 맞춥니다. 둘 사이(어깨 · 겨드랑이)는 원본 팔 무게로 섞습니다(λ).
- 목 끝 고리(정점 25개 · 반쪽)는 머리 데이터(`head.bin`)의 목 끝 고리 정점 번호를 같이 적어, 게임이 얼굴 목 끝에 정점 하나하나 꿰맵니다.
- 지역 × 성별 변형 6개 · 손가락 마디 15개(쉬는 자리 · 방향 · 굽힘) · 정점마다 손톱 · 손바닥 · 마디 주름 · 가림(AO) · 팔 길이 좌표 · 손 무게를 같이 굽습니다.
- **다시 굽기**: `node tools/human_bake_body.js <makehuman/data 폴더> <three 폴더>` → `assets/human/body.bin` (단면 맞춤 표도 출력)
- **빌드**: `build.js` 가 `dist/c/head.<해시>.bin` · `dist/c/body.<해시>.bin` 으로 복사하고 `src/04_body_head.js` 에 주소를 넣습니다 (데모 빌드는 `/demo/c/…`).
