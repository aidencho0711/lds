# assets/human — 사실 얼굴 · 팔 · 손 데이터 (초대규모 1부)

`head.bin` 은 `tools/human_bake.js` 가, `limb.bin` 은 `tools/human_bake_limb.js` 가 아래 원본에서 필요한 부분만 잘라 작게 구운 파일입니다. 원본 파일은 저장소에 넣지 않습니다.

- **원본**: MakeHuman 1.x 의 핵심 데이터 — https://github.com/makehumancommunity/makehuman (`makehuman/data`, 2026-12-18 에 받음)
  - `3dobjs/base.obj` (기본 사람 메시) · `rigs/default.mhskel` · `rigs/default_weights.mhw` (기본 뼈 · 무게)
  - `targets/macrodetails/*` 중 아프리카 · 아시아 · 유럽 × 남녀, `targets/{head,forehead,eyebrows,eyes,nose,mouth,chin,cheek,ears,neck}/*` 의 얼굴 target
- **라이선스**: MakeHuman 의 기본 메시 · 뼈 · target 은 **CC0 1.0** (퍼블릭 도메인 기증)입니다 — 출처 표시 의무는 없지만 여기에 적어 둡니다.
  MakeHuman 프로그램 자체(AGPL)의 코드는 쓰지 않았고, 데이터 파일만 읽어 새 형식으로 바꿨습니다.

## head.bin — 머리 · 목 (~600KB, 전송 ~330KB)

- **다시 굽기**: `node tools/human_bake.js <내려받은 makehuman/data 폴더>` → `assets/human/head.bin`
  (형식: 'LDH1' + 머리글 길이 + JSON 머리글 + 4바이트 맞춤 덩어리들 — 자세한 것은 `tools/human_bake.js` 맨 위 주석)

## limb.bin — 왼팔 · 왼손 (~180KB, gzip ~130KB)

- 왼쪽만 굽고 오른쪽은 게임이 거울로 만듭니다. 정점 2122 · 삼각형 4210 (한 팔).
- 원본 팔을 펴서(원본은 팔꿈치가 47° 굽음) 게임 뼈대(A 자세)의 위팔 · 아래팔 길이와 팔 단면(04_body.js ARM)에 맞추고, 손은 게임 손 크기(가운뎃손가락 뿌리까지 9.4cm)에 맞춥니다.
  지역 × 성별 변형(6개)도 **그 모양의 관절로 다시 맞춘 뒤의 차이**만 담아, 팔 길이 · 손 위치는 늘 게임 뼈대 그대로이고 굵기 · 생김만 달라집니다.
- 손가락 마디 15개(엄지 · 검지 · 중지 · 약지 · 소지 × 3)의 쉬는 자리 · 방향 · 굽힘과, 정점마다 손톱 · 손바닥 · 마디 주름 · 가림(AO) 값을 같이 굽습니다.
- **다시 굽기**: `node tools/human_bake_limb.js <makehuman/data 폴더> <three 폴더>` → `assets/human/limb.bin` (여성 몸 비율 참고값도 출력)
- **빌드**: `build.js` 가 `dist/c/head.<해시>.bin` · `dist/c/limb.<해시>.bin` 으로 복사하고 `src/04_body_head.js` 에 주소를 넣습니다 (데모 빌드는 `/demo/c/…`).
