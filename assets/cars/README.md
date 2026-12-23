# assets/cars — 실제 차 모델 (내려받은 3D 모델을 게임용으로 구운 것)

v41.6 부터. 게임이 쓰는 것은 여기 `.bin` 뿐이고, 원본 모델 파일은 저장소에 싣지 않는다 (용량 · 원본 그대로 재배포하지 않음).
`build.js` 가 `<id>.bin` 을 `dist/c/car-<id>.해시.bin` 으로 내보내고 `src/05_models_vskin_real.js` 의 `/*LD_CARS*/null` 자리에 주소를 넣는다.
게임은 로비가 뜬 뒤(페이지가 다 뜨고 4초) 받고 — 서비스 워커가 캐시 — 받기 전에는 그 스킨이 기본 세단 모양.
크레딧은 게임 안 **설정 › 정보** 에도 같은 내용으로 있다 — 새 모델을 넣으면 거기에도 적는다.

## 765lt.bin — 765LT SPIDER (엡실론 차량 V007 · `sedan_765lt`)

- **원본**: 「3d model Supercar McLaren 765LT VR Ready」 — 제작 **zizian** (Sketchfab)
  https://sketchfab.com/3d-models/3d-model-supercar-mclaren-765lt-vr-ready-70106c466d664a909b9920f292a64bbe (2026-12-23 에 glTF 로 받음)
- **라이선스**: **CC BY 4.0** — https://creativecommons.org/licenses/by/4.0/ (제작자 · 출처 · 라이선스 · 고친 것을 밝히면 고쳐 쓰고 나눌 수 있음)
- **고친 것** (`tools/car_bake.js`):
  삼각형 약 22만 → 정밀 약 3만 2천 (meshoptimizer) · 거리 단계(.lo) 따로 · 차 로고(Logo · FrontColor 재질)와 다른 모델 이름이 붙은 부품(Calliper… 노드 · 가운데 빨간 띠)을 지움 ·
  원본에 없는 브레이크 디스크와 캘리퍼를 코드로 더함 · 후미등 렌즈 유리를 지우고 램프를 빛 연출 묶음으로 · 텍스처 없이 재질 색만 정점 색으로 · 도색(body)은 흰색으로 구워 게임 색을 받게 · 게임 좌표(앞 +z · 축거 2.66 m · 바닥 y 0)로 크기 맞춤
- **출처 확인**: 재질 이름이 한 사람의 포르투갈어 규칙(Pintura · Vidros · Banco …)으로 통일되어 제작자 본인 작업으로 봄. 같은 제작자의 Regera 모델은 몸체 재질 · 부품이 다른 모델 이름이라(다른 사람 모델을 짜깁기) 쓰지 않음
- **상표**: McLaren · 765LT 는 McLaren Automotive 의 상표 — 이 게임은 McLaren 과 관계없음 (차 로고는 지움 · 이름은 스킨 설명과 크레딧에만)

## 다시 굽기

```bash
# 원본 glTF 를 받은 폴더(빈 새 폴더에 풀 것)와 굽기 도구가 쓰는 모듈 폴더를 넘김 — 저장소 package.json 에는 넣지 않음
npm install --prefix <모듈 폴더> @gltf-transform/core@4 meshoptimizer@0.22
node tools/car_bake.js 765lt <원본>/scene.gltf <모듈 폴더>/node_modules
```

형식 'LDV1': `'LDV1'` · u32 머리글 길이 · JSON 머리글(`{ id, title, author, license, src, q, g: { 묶음: { v, i, p, n, c, x, x32 } }, wheels, wrF, wrR, box }`) · 덩어리
(위치 int16×3 × q · 법선 int8×3 · 색 uint8×3 · 인덱스 uint16 | uint32 — 덩어리마다 4바이트 맞춤). 읽는 곳은 `src/05_models_vskin_real.js` `parse`.
