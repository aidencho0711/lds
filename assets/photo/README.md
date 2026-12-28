# assets/photo — 벽 · 땅 사진 재질 (내려받은 재질을 게임용으로 구운 것)

v44.3 부터(훈련장) · v45.2 부터 모든 맵 — 맵마다 쓰는 것만(`Photo` `SETS`) 월드를 만드는 동안 받음: 맵 하나에 3.0 ~ 5.4 MB (「낮음」은 색만 · 절반) · 20가지 모두 5.7 MB.
`build.js` 가 `<이름>.webp` 를 `dist/c/photo-<이름>.해시.webp` 로 내보내고 `src/02_world_photo.js` 의 `/*LD_PHOTO*/null` 자리에 주소를 넣는다.
굽기: `py -X utf8 tools/photo_bake.py <원본 폴더> assets/photo` — `<이름>_c` = 색(틈의 그늘 포함) 1024 · `<이름>_n` = 512 칸 넷(법선 x · 법선 y · 거칠기 · 높이).
원본(1K jpg)은 저장소에 싣지 않는다. 새 재질을 넣으면 `tools/photo_bake.py` `MATS` 와 `src/02_world_photo.js` `ALL`(크기 · 평균 색 · 색 섞기) · `SETS`(맵) · `FB`(없을 때 대신) 에도 더한다.

| 이름 | 원본 (Poly Haven) | 만든 사람 | 한 장의 크기 |
|---|---|---|---|
| brick | [Red Brick](https://polyhaven.com/a/red_brick) | Rob Tuytel | 1.4 m |
| plaster | [Plastered Wall 04](https://polyhaven.com/a/plastered_wall_04) | Rob Tuytel | 3.2 m |
| stone | [Stone Wall](https://polyhaven.com/a/stone_wall) | Dario Barresi · Charlotte Baglioni | 2.0 m |
| plank | [Weathered Brown Planks](https://polyhaven.com/a/weathered_brown_planks) | Dimitrios Savva · Rico Cilliers | 1.8 m |
| concrete | [Concrete Wall 008](https://polyhaven.com/a/concrete_wall_008) | Dario Barresi · Charlotte Baglioni | 2.7 m |
| floor | [Wood Floor](https://polyhaven.com/a/wood_floor) | Dimitrios Savva | 1.7 m |
| tile | [Ceramic Roof 01](https://polyhaven.com/a/ceramic_roof_01) | Rob Tuytel | 3.5 m |
| metal | [Corrugated Iron 02](https://polyhaven.com/a/corrugated_iron_02) | Jenelle van Heerden · Sergej Majboroda | 2.7 m |
| grass | [Leafy Grass](https://polyhaven.com/a/leafy_grass) | Charlotte Baglioni | 2.0 m |
| mud | [Brown Mud Leaves 01](https://polyhaven.com/a/brown_mud_leaves_01) | Rob Tuytel | 1.3 m |
| asphalt | [Asphalt 02](https://polyhaven.com/a/asphalt_02) | Rob Tuytel | 3.0 m |
| gravel | [Gravel Floor 02](https://polyhaven.com/a/gravel_floor_02) | Jenelle van Heerden · Dimitrios Savva | 2.0 m |
| pave | [Cobblestone Floor 08](https://polyhaven.com/a/cobblestone_floor_08) | Rob Tuytel | 2.0 m |
| sand | [Aerial Beach 01](https://polyhaven.com/a/aerial_beach_01) | Rob Tuytel | 2.5 m |
| snow | [Snow 02](https://polyhaven.com/a/snow_02) | Rob Tuytel | 2.0 m |
| rock | [Rock Face 03](https://polyhaven.com/a/rock_face_03) | Dario Barresi · Rico Cilliers | 2.7 m |
| forest | [Forest Ground 01](https://polyhaven.com/a/forrest_ground_01) | Rob Tuytel | 2.0 m |
| thatch | [Thatch Roof Angled](https://polyhaven.com/a/thatch_roof_angled) | Rob Tuytel · Dimitrios Savva | 1.4 m |
| slate | [Grey Roof Tiles 02](https://polyhaven.com/a/grey_roof_tiles_02) | Rob Tuytel | 1.5 m |
| siding | [Wood Planks Grey](https://polyhaven.com/a/wood_planks_grey) | Rob Tuytel | 1.5 m |

- **라이선스**: **CC0 1.0** (퍼블릭 도메인 — 표시 의무 없음) — https://polyhaven.com/license · 2026-12-27 · 28 에 받음
