# assets/sky — 하늘 사진 (내려받은 HDRI 를 게임용으로 구운 것)

v44.3 부터. 게임이 쓰는 것은 여기 `.webp` 뿐이고, 원본 HDR(4K · 한 장 17~21 MB)은 저장소에 싣지 않는다.
`build.js` 가 `<이름>.webp` 를 `dist/c/sky-<이름>.해시.webp` 로 내보내고 `src/02_sky.js` 의 `/*LD_SKY*/null` 자리에 주소를 넣는다.
굽기: `py -X utf8 tools/sky_bake.py <HDR 폴더> assets/sky` (설치된 Chrome 으로 처리 — 이미지 라이브러리 필요 없음).

| 파일 | 원본 (Poly Haven) | 만든 사람 |
|---|---|---|
| day.webp · day_s.webp | [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) | Greg Zaal (원본) · Jarod Guest (하늘 편집) |
| dusk.webp · dusk_s.webp | [Kloppenheim 06 (Pure Sky)](https://polyhaven.com/a/kloppenheim_06_puresky) | Greg Zaal (원본) · Jarod Guest (하늘 편집) |
| night.webp · night_s.webp | [Qwantani Night (Pure Sky)](https://polyhaven.com/a/qwantani_night_puresky) | Greg Zaal · Jarod Guest |
| dawn.webp · dawn_s.webp | [Qwantani Dawn (Pure Sky)](https://polyhaven.com/a/qwantani_dawn_puresky) | Greg Zaal · Jarod Guest |
| sunrise.webp · sunrise_s.webp | [Qwantani Sunrise (Pure Sky)](https://polyhaven.com/a/qwantani_sunrise_puresky) | Greg Zaal · Jarod Guest |

- **라이선스**: **CC0 1.0** (퍼블릭 도메인 — 표시 의무 없음) — https://polyhaven.com/license · 2026-12-27 에 4K `.hdr` 로 받음 (night · dawn · sunrise 는 2027-01-01 — v46 「첫 해돋이」)
- **고친 것**: 지평선 위(0~90°)만 잘라 4096×1024 로 · 해가 가로 가운데 오게 돌림 · 밝기 범위를 눌러 모니터 색으로 · 채도 조금 올림 · 해 질 녘은 지평선 쪽을 노을빛으로 · `_s` 는 반 크기(품질 「낮음」 · 데이터 절약)
