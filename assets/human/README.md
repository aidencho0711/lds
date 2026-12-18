# assets/human — 사실 얼굴 데이터 (초대규모 1부)

`head.bin` 은 `tools/human_bake.js` 가 아래 원본에서 머리 · 목 부분만 잘라 작게 구운 파일입니다. 원본 파일은 저장소에 넣지 않습니다.

- **원본**: MakeHuman 1.x 의 핵심 데이터 — https://github.com/makehumancommunity/makehuman (`makehuman/data`, 2026-12-18 에 받음)
  - `3dobjs/base.obj` (기본 사람 메시) · `rigs/default.mhskel` · `rigs/default_weights.mhw` (기본 뼈 · 무게)
  - `targets/macrodetails/*` 중 아프리카 · 아시아 · 유럽 × 남녀, `targets/{head,forehead,eyebrows,eyes,nose,mouth,chin,cheek,ears,neck}/*` 의 얼굴 target
- **라이선스**: MakeHuman 의 기본 메시 · 뼈 · target 은 **CC0 1.0** (퍼블릭 도메인 기증)입니다 — 출처 표시 의무는 없지만 여기에 적어 둡니다.
  MakeHuman 프로그램 자체(AGPL)의 코드는 쓰지 않았고, 데이터 파일만 읽어 새 형식으로 바꿨습니다.
- **다시 굽기**: `node tools/human_bake.js <내려받은 makehuman/data 폴더>` → `assets/human/head.bin`
  (형식: 'LDH1' + 머리글 길이 + JSON 머리글 + 4바이트 맞춤 덩어리들 — 자세한 것은 `tools/human_bake.js` 맨 위 주석)
- **빌드**: `build.js` 가 `dist/c/head.<해시>.bin` 으로 복사하고 `src/04_body_head.js` 에 주소를 넣습니다 (데모 빌드는 `/demo/c/…`).
