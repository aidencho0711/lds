// ============================================================
// 08_vehicle_paintfx.js — v42.8 고급 도색 주행 효과: 달리는 동안 차 둘레에 도색마다 다른 효과 (보이는 것만 — 속도 · 충돌 · 소리 그대로)
//  · 도색 목록은 05_models_vpaint.js VehPaint.FX · 여기 SPEC 이 도색마다 무엇을 낼지 정한다
//      glow 바닥에 번지는 빛 [색…] · rib 뒤로 끌리는 띠(양쪽 대칭) · em 입자 · arc 차체를 감싸는 번개
//  · 그리기는 장면마다 두 번뿐: 입자(점 구름 하나 — 모양 여덟 가지는 셰이더가 그림) + 띠 · 바닥 빛 · 번개(사각형 묶음 하나). 차가 몇 대든 같음
//  · 켜지는 때: 운전자가 있고 최고 속도의 10% 를 넘으면 서서히 → 55% 에서 최대 · 멈추면 0.4초에 걸쳐 사라짐 · 카메라 90 m 안에서만
//  · 다른 기기가 모는 차도 같은 모습: 위치 변화로 속도를 잰다 (보내는 것 없음) · 도색은 외형 묶음(look.vp)으로 이미 옴
//  · 카메라에 아주 가까운 입자 · 띠는 투명해짐 (뒤에서 보는 운전 화면을 가리지 않게) · 그래픽 낮음은 입자를 40% 만
//  · 창고 진열: 차는 서 있고 바람이 뒤로 부는 것처럼 (show) — 사기 전에 미리 볼 수 있음
// ============================================================
const PaintFx = (() => {
  const GLOW = 0, SMOKE = 1, STAR = 2, PETAL = 3, BUBBLE = 4, FLAKE = 5, SHARD = 6, DROP = 7;
  const PRISM = [0xff5ad8, 0x9b7bff, 0x45d8ff, 0x4dffc4, 0xfff07a, 0xffa34a];
  // ---------- 도색마다 (자리: x 차 폭의 비율 · y 문턱~지붕 비율 · z 꼬리 0 ~ 코 1) ----------
  //  rib: { x, y, z, w 폭, len 길이 m, a 진하기, c 앞→뒤 색, m 'cam'(카메라를 봄) | 'up'(커튼 — h 높이) | 'flat'(바닥), wave [폭, 굽이/m, 빠르기], cyc 색이 흐르는 빠르기, jag 들쭉날쭉, so 덮어 그리기 0~1, one 한 줄만 }
  //  em: { k 모양, r 초당 개수, z 'side'|'around'|'wheel'|'tail'|'roof', c 색, s 크기, l 수명, cv 차를 따라가는 비율, o 옆으로, u 위로, j 흔들림, g 중력, d 저항, sp 회전, tw 반짝임, fl 나풀거림, gr 커짐, so, a }
  const SPEC = {
    cham: { glow: [0x7b2fd8, 0x1fa9c4, 0x3fd6a0, 0xe2c25a], gs: 0.5,
      rib: [{ x: 0.98, y: 0.42, z: 0.04, w: 0.24, len: 8, a: 0.75, c: [0x8a3bff, 0x1fb4e8, 0x3fe0a0, 0xffd25a], wave: [0.13, 1.0, 6], cyc: 0.45 }, { x: 0.72, y: 0.72, z: 0.1, w: 0.09, len: 6, a: 0.7, c: [0xffd25a, 0x3fe0a0, 0x1fb4e8, 0x8a3bff], wave: [0.1, 1.3, 7], cyc: 0.45 }],
      em: [{ k: GLOW, r: 26, z: 'side', c: [0x8a3bff, 0x1fb4e8, 0x3fe0a0, 0xffd25a], s: [0.07, 0.15], l: [0.4, 0.9], cv: 0.82, o: 0.3, u: 0.35, j: 0.5 }] },
    chrome: { glow: [0xdfeaff], gs: 0.35,
      rib: [{ x: 0.45, y: 1.0, z: 0.35, w: 0.05, len: 6, a: 0.6, c: [0xffffff, 0xd4e4f4, 0x9fb4c8] }, { x: 1.03, y: 0.3, z: 0.25, w: 0.06, len: 7, a: 0.7, c: [0xffffff, 0xd4e4f4, 0x9fb4c8] }, { x: 0.8, y: 0.62, z: 0.08, w: 0.05, len: 6, a: 0.6, c: [0xffffff, 0xd4e4f4, 0x9fb4c8] }],
      em: [{ k: DROP, r: 30, z: 'side', c: [0xf2f7fc, 0xb9c6d4, 0xdfe8f2], s: [0.05, 0.14], l: [0.5, 0.95], cv: 0.86, o: 0.9, u: 1.2, j: 0.5, g: -5, so: 1 }, { k: STAR, r: 7, z: 'side', c: [0xffffff], s: [0.16, 0.34], l: [0.2, 0.4], cv: 0.95, j: 0.2, sp: 2 }] },
    star: { glow: [0x4f7bff], gs: 0.5,
      rib: [{ x: 0.86, y: 0.45, z: 0.02, w: 0.32, len: 9, a: 0.5, c: [0xbcd4ff, 0x4a66e8, 0x1c2478] }],
      em: [{ k: STAR, r: 30, z: 'around', c: [0xffffff, 0x9fc4ff, 0xffe9b0], s: [0.14, 0.36], l: [0.6, 1.2], cv: 0.86, o: 0.3, u: 0.25, j: 0.3, sp: 1.5, tw: 9 }, { k: GLOW, r: 26, z: 'tail', c: [0x9fc4ff, 0x5a7bff, 0xffffff], s: [0.05, 0.11], l: [0.4, 0.9], cv: 0.6, j: 0.5 }] },
    aur: { glow: [0x2fffb0, 0x2fd6ff, 0x8a5cff], gs: 0.55,
      rib: [{ x: 0.98, y: 0.02, z: 0.3, h: 1.15, len: 10, a: 0.62, c: [0x3dffb0, 0x2fe0ff, 0x8a5cff, 0xc45cff], m: 'up', wave: [0.34, 0.75, 3.2], cyc: 0.08 }, { x: 0.6, y: 0.4, z: 0.02, h: 0.8, len: 8, a: 0.4, c: [0x2fe0ff, 0x8a5cff, 0x3dffb0], m: 'up', wave: [0.3, 0.9, -2.6], cyc: 0.08 }],
      em: [{ k: GLOW, r: 12, z: 'side', c: [0x3dffb0, 0x8a5cff, 0x2fe0ff], s: [0.06, 0.13], l: [0.6, 1.1], cv: 0.84, u: 0.5, j: 0.3 }] },
    ember: { glow: [0xff6a1a], gs: 0.7, flick: 0.35,
      rib: [{ x: 0.84, y: -9, z: 0.2, w: 0.26, len: 8, a: 0.9, c: [0xffe08a, 0xff7a1e, 0x9a1c08, 0x3a0a05], m: 'flat', so: 0.35 }],
      em: [{ k: GLOW, r: 52, z: 'side', c: [0xffb347, 0xff7a1e, 0xffe08a], s: [0.05, 0.12], l: [0.5, 1.2], cv: 0.82, o: 0.4, u: 1.3, j: 0.9, g: 0.7, fl: 0.8 }, { k: SMOKE, r: 9, z: 'wheel', c: [0x2a1512, 0x3a1c14], s: [0.5, 0.9], l: [0.5, 1.0], cv: 0.6, u: 0.7, gr: 1.4, so: 1, a: 0.3 }] },
    frost: { glow: [0x9fd8ff], gs: 0.45,
      rib: [{ x: 0.84, y: -9, z: 0.2, w: 0.42, len: 10, a: 0.75, c: [0xffffff, 0xcfeaff, 0x8fc4ec], m: 'flat', ice: 1, so: 0.8 }],
      em: [{ k: FLAKE, r: 28, z: 'around', c: [0xffffff, 0xd8efff], s: [0.12, 0.26], l: [0.8, 1.5], cv: 0.84, o: 0.35, u: 0.15, j: 0.4, sp: 2.4, fl: 0.9, so: 0.75 }, { k: SMOKE, r: 16, z: 'wheel', c: [0xe4f3ff], s: [0.5, 1.0], l: [0.6, 1.1], cv: 0.72, o: 0.5, u: 0.2, gr: 1.5, so: 0.7, a: 0.24 }] },
    gold: { glow: [0xffc04a], gs: 0.55,
      rib: [{ x: 0.98, y: 0.44, z: 0.04, w: 0.15, len: 9, a: 0.85, c: [0xfff4cc, 0xffbe3a, 0xb06a10, 0x5a3208], wave: [0.14, 0.9, 5], so: 0.45 }, { x: 0.86, y: 0.6, z: 0.05, w: 0.06, len: 7, a: 0.8, c: [0xffe9a0, 0xffb52a, 0x8a5410], wave: [0.16, 1.1, -6], so: 0.45 }],
      em: [{ k: SHARD, r: 26, z: 'around', c: [0xffd970, 0xffb52a, 0xfff0b8], s: [0.05, 0.12], l: [0.6, 1.3], cv: 0.84, o: 0.4, u: 0.5, j: 0.6, g: -0.6, sp: 7, tw: 14, so: 0.8 }, { k: STAR, r: 13, z: 'side', c: [0xfff4d0, 0xffd36a], s: [0.16, 0.36], l: [0.3, 0.6], cv: 0.9, j: 0.3, sp: 1.5 }] },
    ruby: { glow: [0xff1f3d], gs: 0.6,
      rib: [{ x: 0.78, y: 0.42, z: 0.01, w: 0.17, len: 11, a: 0.9, c: [0xffc4cc, 0xff2442, 0xa00820, 0x30000a] }, { x: 0.62, y: 0.42, z: 0.01, w: 0.08, len: 8, a: 0.7, c: [0xff8a98, 0xff2442, 0x5a0010] }],
      em: [{ k: SHARD, r: 28, z: 'around', c: [0xff2a4a, 0xff8a9a, 0xd00a2c], s: [0.08, 0.2], l: [0.5, 1.1], cv: 0.86, o: 0.4, u: 0.4, j: 0.5, g: -0.4, sp: 5, tw: 11, so: 0.6 }] },
    sakura: { glow: [0xff9cc2], gs: 0.35,
      rib: [{ x: 0.94, y: 0.4, z: 0.04, w: 0.2, len: 7, a: 0.4, c: [0xffe6ef, 0xffa8c6, 0xf07aa6], wave: [0.2, 0.8, 4], so: 0.3 }],
      em: [{ k: PETAL, r: 30, z: 'around', c: [0xffd3e2, 0xffb3cd, 0xffeef4, 0xff94b8], s: [0.11, 0.23], l: [0.9, 1.7], cv: 0.86, o: 0.5, u: 0.45, j: 0.5, sp: 4, fl: 1.5, so: 1 }, { k: PETAL, r: 14, z: 'wheel', c: [0xffc4d8, 0xff94b8, 0xffffff], s: [0.09, 0.18], l: [0.8, 1.5], cv: 0.6, o: 1.0, u: 1.4, j: 0.7, g: -1.1, sp: 6, fl: 1.2, so: 1 }] },
    ocean: { glow: [0x2fc4ff], gs: 0.45,
      rib: [{ x: 1.02, y: -9, z: 0.24, w: 0.6, len: 10, a: 0.85, c: [0xffffff, 0xaeefff, 0x3fb4e0, 0x0e5a8a], m: 'flat', ice: 1, so: 0.7, spread: 0.14 }],
      em: [{ k: DROP, r: 54, z: 'wheel', c: [0xffffff, 0xb4efff, 0x5fd0f4], s: [0.05, 0.13], l: [0.4, 0.75], cv: 0.86, o: 2.3, u: 3.0, j: 0.9, g: -9.5, so: 0.85 }, { k: SMOKE, r: 15, z: 'wheel', c: [0xe4f8ff], s: [0.45, 0.9], l: [0.4, 0.8], cv: 0.72, o: 1.1, u: 0.9, gr: 1.5, so: 0.8, a: 0.26 }, { k: BUBBLE, r: 7, z: 'side', c: [0xb4efff], s: [0.09, 0.18], l: [0.6, 1.1], cv: 0.85, u: 0.6, j: 0.3, fl: 0.4 }] },
    volt: { glow: [0x5a7bff, 0xb07bff], gs: 0.75, flick: 0.6, arc: 22, ac: [0xffffff, 0x6f8bff],
      rib: [{ x: 0.92, y: 0.42, z: 0.03, w: 0.1, len: 7, a: 0.9, c: [0xffffff, 0x7f9bff, 0x5a2fd8], jag: 0.22 }],
      em: [{ k: GLOW, r: 34, z: 'around', c: [0xffffff, 0x9fc4ff, 0xb48aff], s: [0.05, 0.11], l: [0.12, 0.34], cv: 0.94, j: 3.2, g: -3 }, { k: STAR, r: 6, z: 'side', c: [0xdfe8ff], s: [0.3, 0.6], l: [0.06, 0.12], cv: 1 }] },
    toxic: { glow: [0x7bff2a], gs: 0.6,
      rib: [{ x: 0.86, y: -9, z: 0.2, w: 0.34, len: 7, a: 0.7, c: [0xd4ff7a, 0x7be01a, 0x2a6a08], m: 'flat', ice: 1, so: 0.5 }],
      em: [{ k: BUBBLE, r: 26, z: 'around', c: [0xb4ff4a, 0x7bff2a, 0xe4ff9a], s: [0.1, 0.28], l: [0.8, 1.5], cv: 0.86, o: 0.3, u: 0.9, j: 0.35, fl: 0.6, so: 0.4 }, { k: DROP, r: 16, z: 'side', c: [0x8aff1a, 0x5ad010], s: [0.05, 0.12], l: [0.4, 0.7], cv: 0.8, o: 0.4, u: 0.4, j: 0.4, g: -8, so: 1 }, { k: SMOKE, r: 15, z: 'wheel', c: [0x6ad02a, 0x8ae04a], s: [0.5, 1.0], l: [0.6, 1.1], cv: 0.7, o: 0.4, u: 0.5, gr: 1.4, so: 0.6, a: 0.24 }] },
    holo: { glow: PRISM, gs: 0.5, gcy: 0.5,
      rib: PRISM.map((c, i) => ({ x: 1.0, y: 0.08 + i * 0.1, z: 0.05, w: 0.11, len: 9.5, a: 0.85, c: [c, c, PRISM[(i + 1) % 6]], so: 0.3 })),
      em: [{ k: SHARD, r: 24, z: 'around', c: PRISM, s: [0.08, 0.18], l: [0.5, 1.0], cv: 0.88, o: 0.4, u: 0.4, j: 0.4, sp: 5, tw: 12, so: 0.4 }] },
    phantom: { glow: [0x6a2fd0], gs: 0.55,
      rib: [{ x: 0.9, y: 0.4, z: 0.04, w: 0.3, len: 8, a: 0.55, c: [0x9a6cff, 0x3a1a80, 0x0a0514], wave: [0.24, 0.9, 5], so: 0.55 }],
      em: [{ k: SMOKE, r: 32, z: 'side', c: [0x0c0814, 0x1a1030, 0x281448], s: [0.6, 1.1], l: [0.6, 1.2], cv: 0.82, o: 0.25, u: 0.4, j: 0.3, gr: 1.3, so: 1, a: 0.42 }, { k: GLOW, r: 16, z: 'around', c: [0x9b5cff, 0x6a2fd0, 0xc49aff], s: [0.06, 0.14], l: [0.5, 1.1], cv: 0.84, u: 0.7, j: 0.4, fl: 0.7 }] },
  };
  const rgb = (h) => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
  //  so 의 바닥값: 더하기 빛만으로는 눈밭 · 밝은 하늘 앞에서 하얗게 사라짐 → 띠 0.62 · 입자 0.6 만큼은 덮어 그려 색이 남게
  for (const k in SPEC) { const S = SPEC[k]; for (const r of S.rib) r.so = Math.max(0.62, r.so || 0); for (const e of S.em) e.so = Math.max(0.6, e.so || 0); S.glow = S.glow.map(rgb); if (S.ac) S.ac = S.ac.map(rgb); for (const r of S.rib) r.c = r.c.map(rgb); for (const e of S.em) e.c = e.c.map(rgb); }

  // ---------- 그리기: 점 구름 · 사각형 묶음 ----------
  const NP = 720, NQ = 1100;
  const PV = `attribute vec4 ps; attribute vec4 pcol; attribute float so; uniform float uVH; varying vec4 vC; varying vec3 vS; varying float vSo;
void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float nr = smoothstep(0.9, 2.8, -mv.z);
  if (ps.y > 0.5 && ps.y < 1.5) { vec4 b = projectionMatrix * vec4(mv.xy, min(mv.z + ps.x * 0.4, -0.2), 1.0); gl_Position.z = b.z / b.w * gl_Position.w; }   // 연기: 땅에 반듯하게 잘려 보이지 않게 깊이를 조금 앞으로
  vC = vec4(pcol.rgb, pcol.a * nr); vS = vec3(ps.y, cos(ps.z), sin(ps.z)); gl_PointSize = nr > 0.0 ? clamp(ps.x * projectionMatrix[1][1] * uVH * 0.5 / max(0.05, -mv.z), 1.0, 220.0) : 0.0; vSo = so; }`;
  const PF = `varying vec4 vC; varying vec3 vS; varying float vSo;
void main() { vec2 q0 = gl_PointCoord * 2.0 - 1.0, q = vec2(q0.x * vS.y - q0.y * vS.z, q0.x * vS.z + q0.y * vS.y), r = abs(q); float d = length(q), a = 0.0, w = 0.0, sh = 1.0;
  if (vS.x < 0.5) { float e = clamp(1.0 - d, 0.0, 1.0); a = e * e * (0.7 + 0.6 * e); w = e * e * e * 0.7; }
  else if (vS.x < 1.5) { a = smoothstep(1.0, 0.0, d); a *= a; }
  else if (vS.x < 2.5) { float s = 1.0 - sqrt(r.x) - sqrt(r.y); a = smoothstep(0.0, 0.16, s) + 0.35 * pow(clamp(1.0 - d, 0.0, 1.0), 3.0); w = smoothstep(0.1, 0.4, s) * 0.8; }
  else if (vS.x < 3.5) { float px = 0.62 * (1.0 + q.y * 0.55), e = length(vec2(q.x / px, q.y / 0.96)); a = smoothstep(1.0, 0.9, e) * smoothstep(-0.02, 0.06, 0.6 + r.x * 1.5 - q.y); sh = 0.78 + 0.26 * smoothstep(-0.9, 0.6, q.y) - 0.1 * smoothstep(0.08, 0.0, r.x); }
  else if (vS.x < 4.5) { float rg = smoothstep(1.0, 0.92, d); a = rg * (0.14 + 0.86 * smoothstep(0.6, 0.94, d)); float hl = smoothstep(0.3, 0.05, length(q0 - vec2(-0.36, -0.4))); a = max(a, hl); w = hl; }
  else if (vS.x < 5.5) { float an = abs(mod(atan(q.y, q.x) + 0.5236, 1.0472) - 0.5236); vec2 p = d * vec2(cos(an), sin(an)); a = smoothstep(0.1, 0.045, p.y) * step(p.x, 0.95);
    float b = min(abs(p.y - (p.x - 0.34) * 1.2), abs(p.y - (p.x - 0.58) * 1.2)); a = max(a, smoothstep(0.08, 0.03, b) * step(p.y, 0.3) * step(p.x, 0.88) * step(0.3, p.x)); a += 0.18 * pow(clamp(1.0 - d, 0.0, 1.0), 2.0); w = 0.3; }
  else if (vS.x < 6.5) { float e = r.x * 1.7 + r.y; a = smoothstep(0.98, 0.9, e); sh = q.x * q.y > 0.0 ? 1.15 : 0.68; w = smoothstep(0.75, 0.9, e) * 0.35 + (q.x < 0.0 && q.y < 0.0 ? 0.25 : 0.0); }
  else { a = smoothstep(1.0, 0.8, d) * 0.9; sh = 1.05 - 0.45 * smoothstep(-0.2, 0.9, q0.y); w = smoothstep(0.5, 0.05, length(q0 - vec2(-0.28, -0.34))); }
  float k = min(a, 1.0) * vC.a; if (k < 0.004) discard; gl_FragColor = vec4(mix(vC.rgb * sh, vec3(1.0), w) * k, k * vSo); }`;
  //  uvk: x 가로(−1~1 · 커튼은 아래 0 ~ 위 1) · y 길이 방향(m) · z 종류(0 띠 · 1 바닥 빛 · 2 번개 · 3 커튼 · 4 서리 · 거품) · w 덮어 그리기
  const QV = `attribute vec4 pcol; attribute vec4 uvk; varying vec4 vC; varying vec4 vU;
void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; vC = vec4(pcol.rgb, pcol.a * smoothstep(0.7, 2.6, -mv.z)); vU = uvk; }`;
  const QF = `varying vec4 vC; varying vec4 vU;
float h2(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
void main() { float a = 0.0, w = 0.0, e = 1.0 - vU.x * vU.x;
  if (vU.z < 0.5) { a = e * e; w = pow(e, 9.0) * 0.55; }
  else if (vU.z < 1.5) { float d = length(vU.xy); a = smoothstep(1.0, 0.3, d); a *= a; }
  else if (vU.z < 2.5) { e = 1.0 - abs(vU.x); a = e * e; w = smoothstep(0.62, 0.86, e); }
  else if (vU.z < 3.5) { float u = vU.x, s = 0.55 + 0.45 * sin(vU.y * 5.0 + sin(vU.y * 1.9) * 2.2); a = smoothstep(0.0, 0.1, u) * pow(max(0.0, 1.0 - u), 1.25) * s * 1.3; w = smoothstep(0.3, 0.05, u) * 0.3 * s; }
  else { float n = n2(vec2(vU.x * 2.5, vU.y * 4.0)) * 0.6 + n2(vec2(vU.x * 7.0, vU.y * 13.0)) * 0.4; a = max(0.0, e) * smoothstep(0.28, 0.62, n + e * 0.2); w = smoothstep(0.6, 0.8, n) * 0.4; }
  float k = min(a, 1.0) * vC.a; if (k < 0.004) discard; gl_FragColor = vec4(mix(vC.rgb, vec3(1.0), w) * k, k * vU.w); }`;
  const blend = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const POOLS = new Map(), _vs4 = new THREE.Vector4();
  function pool(sc) {
    let S = POOLS.get(sc); if (S) return S;
    for (const [k, o] of POOLS) if (k !== sc && !o.air) drop(k, o);   // 끝난 경기의 것은 정리 (창고 진열은 남김)
    const pg = new THREE.BufferGeometry(), qg = new THREE.BufferGeometry(), A = (g, nm, n, c) => { const a = new THREE.BufferAttribute(new Float32Array(c * n), n).setUsage(THREE.DynamicDrawUsage); g.setAttribute(nm, a); return a; };
    S = { sc, pg, qg, pp: A(pg, 'position', 3, NP), ps: A(pg, 'ps', 4, NP), pc: A(pg, 'pcol', 4, NP), po: A(pg, 'so', 1, NP), qp: A(qg, 'position', 3, NQ * 4), qc: A(qg, 'pcol', 4, NQ * 4), qu: A(qg, 'uvk', 4, NQ * 4), n: 0, nq: 0, list: [], cars: [], air: null, t: 0, sb: 0 };
    const ix = new Uint16Array(NQ * 6); for (let i = 0; i < NQ; i++) { const v = i * 4; ix.set([v, v + 1, v + 2, v + 2, v + 1, v + 3], i * 6); } qg.setIndex(new THREE.BufferAttribute(ix, 1));
    const pm = new THREE.ShaderMaterial(Object.assign({ uniforms: { uVH: { value: 720 } }, vertexShader: PV, fragmentShader: PF }, blend));
    const qm = new THREE.ShaderMaterial(Object.assign({ vertexShader: QV, fragmentShader: QF, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, blend));
    S.pts = new THREE.Points(pg, pm); S.quads = new THREE.Mesh(qg, qm);
    S.pts.onBeforeRender = (r) => { pm.uniforms.uVH.value = r.getCurrentViewport(_vs4).w; };   // v44.4 지금 그리는 네모의 높이 (배율 조준경 렌즈 안에서도 같은 크기로)
    for (const o of [S.quads, S.pts]) { o.frustumCulled = false; o.visible = false; o.castShadow = o.receiveShadow = false; o.renderOrder = o === S.pts ? 5 : 4; sc.add(o); }
    for (let i = 0; i < NP; i++) S.list.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, c: null, t: 0, max: 1, s: 0, k: 0, r: 0, e: null, ph: 0 });
    POOLS.set(sc, S); return S;
  }
  function drop(k, o) { k.remove(o.pts); k.remove(o.quads); o.pg.dispose(); o.qg.dispose(); o.pts.material.dispose(); o.quads.material.dispose(); POOLS.delete(k); }

  // ---------- 차 한 대의 상태 ----------
  const _p = new THREE.Vector3(), _q = new THREE.Vector3(), _bb = new THREE.Box3(), _cam = new THREE.Vector3(), rnd = (a, b) => a + (b - a) * Math.random();
  // 차체 크기: 도색 차체 메시의 상자 (차마다 한 번)
  function bounds(P) {
    if (P.pfxB) return P.pfxB; const b = new THREE.Box3(), g = VehPaint.pgOf(P.skin);
    for (const m of P.paintMeshes) { const G = m.userData.hiG || m.geometry; if (!G.boundingBox) G.computeBoundingBox(); if (!G.boundingBox.isEmpty()) b.union(_bb.copy(G.boundingBox)); }
    if (b.isEmpty()) b.set(new THREE.Vector3(-0.95, 0.2, -2.3), new THREE.Vector3(0.95, 1.3, 2.3));
    return (P.pfxB = { hx: clamp(Math.max(b.max.x, -b.min.x), 0.8, 1.15), y0: clamp(g.sill, 0.2, 0.8), y1: Math.max(b.max.y, g.sill + 0.6), z0: b.min.z, z1: b.max.z, aF: g.aF, aR: g.aR });
  }
  const stOf = (P) => P.pfx || (P.pfx = { fx: null, k: 0, x: null, y: 0, z: 0, vx: 0, vy: 0, vz: 0, od: 0, acc: [], ribs: [], arcs: [], at: 0, t: Math.random() * 50 });
  function reset(st, fx) { st.fx = fx; st.ribs.length = 0; st.arcs.length = 0; st.acc = SPEC[fx].em.map(() => Math.random()); for (const r of SPEC[fx].rib) for (const sd of r.one ? [0] : [1, -1]) st.ribs.push({ d: r, sd, pts: [] }); }
  function emit(S, st, B, M, e, sc) {
    const p = S.list[S.n < NP ? S.n++ : (Math.random() * NP) | 0], sd = Math.random() < 0.5 ? 1 : -1; let lx, ly, lz, ox = sd;
    if (e.z === 'wheel') { lx = sd * B.hx * rnd(0.86, 1.02); ly = rnd(0.08, 0.3); lz = (Math.random() < 0.3 ? B.aF : B.aR) - rnd(0.2, 0.5); }
    else if (e.z === 'tail') { lx = sd * B.hx * Math.random() * 0.95; ox *= Math.abs(lx) / B.hx; ly = lerp(B.y0, B.y1, rnd(0, 0.65)); lz = B.z0 - 0.05; }
    else if (e.z === 'around') { const a = Math.random() * TAU, c = Math.cos(a), s = Math.sin(a); lx = c * (B.hx + rnd(0.1, 0.5)); ox = c; ly = lerp(B.y0, B.y1 + 0.35, Math.random()); lz = (B.z0 + B.z1) / 2 + s * (B.z1 - B.z0) * 0.5 * rnd(0.85, 1.1); }
    else { lx = sd * (B.hx + rnd(0.02, 0.18)); ly = lerp(B.y0, B.y1, Math.random() * 0.75); lz = lerp(B.z0, B.z1 * 0.8, Math.random()); }
    _p.set(lx, ly, lz).applyMatrix4(M); const E = M.elements, o = (e.o || 0) * ox * rnd(0.6, 1.3), u = (e.u || 0) * rnd(0.5, 1.4), j = e.j || 0, cv = S.air ? e.cv - 1 : e.cv, cy = S.air ? 0 : e.cv;
    p.x = _p.x; p.y = _p.y; p.z = _p.z; p.vx = st.vx * cv + E[0] * o + rnd(-j, j); p.vy = st.vy * cy + E[1] * o + u + rnd(-j, j) * 0.6; p.vz = st.vz * cv + E[2] * o + rnd(-j, j);
    p.e = e; p.c = e.c[(Math.random() * e.c.length) | 0]; p.t = 0; p.max = rnd(e.l[0], e.l[1]) * (S.air ? 0.8 : 1); p.s = rnd(e.s[0], e.s[1]) * (sc || 1); p.r = Math.random() * TAU; p.ph = Math.random() * TAU; if (e.k === SMOKE) p.y += p.s * 0.35;
  }
  // 경기: Veh.update 끝에서 차마다 (syncMesh 뒤 — 띠가 차에 딱 붙게)
  function car(v, dt) {
    const P = v.P, fx = !v.dead && P.vpFx && SPEC[P.vpFx] ? P.vpFx : null; if (!fx && !(P.pfx && P.pfx.fx)) return;
    const st = stOf(P); if (fx !== st.fx) { if (!fx) { st.fx = null; st.k = 0; return; } reset(st, fx); }
    const sc = P.root.parent; if (!sc || dt <= 0) return;
    if (st.x === null || Math.hypot(v.pos.x - st.x, v.pos.z - st.z) > 12) { st.x = v.pos.x; st.y = v.pos.y; st.z = v.pos.z; for (const r of st.ribs) r.pts.length = 0; }
    const q = Math.min(1, dt * 14); st.vx += ((v.pos.x - st.x) / dt - st.vx) * q; st.vy += ((v.pos.y - st.y) / dt - st.vy) * q; st.vz += ((v.pos.z - st.z) / dt - st.vz) * q; st.x = v.pos.x; st.y = v.pos.y; st.z = v.pos.z;
    const sp = Math.hypot(st.vx, st.vz), cam = G.camera, dist = cam ? cam.position.distanceTo(v.pos) : 999, on = v.driver && v.driver.alive && P.root.visible && dist < 90;
    const want = on ? smoothstep01(clamp((sp / v.T.vmax - 0.1) / 0.45, 0, 1)) * clamp((90 - dist) / 15, 0, 1) : 0;
    st.k += (want - st.k) * Math.min(1, dt * (want > st.k ? 5 : 7)); if (st.k < 0.01 && !want) { st.k = 0; for (const r of st.ribs) r.pts.length = 0; st.arcs.length = 0; return; }
    step(pool(sc), P, st, dt, sp, (SETTINGS.quality === 'low' ? 0.4 : 1) * (dist < 30 ? 1 : lerp(1, 0.35, clamp((dist - 30) / 50, 0, 1))), v.onGround !== false);
  }
  function step(S, P, st, dt, sp, rate, ground) {
    const D = SPEC[st.fx], B = bounds(P); P.body.updateWorldMatrix(true, false); const M = P.body.matrixWorld;
    st.t += dt; st.od += sp * dt; st.B = B; st.M = M; st.ground = ground; S.cars.push(st);
    D.em.forEach((e, i) => { st.acc[i] += dt * e.r * st.k * rate; for (let n = 0; st.acc[i] >= 1 && n < 12; n++) { st.acc[i]--; if (e.z !== 'wheel' || ground) emit(S, st, B, M, e); } if (st.acc[i] > 3) st.acc[i] = 0; });
    // 띠: 붙은 자리의 지난 위치 (0.42 m 마다 · 먼 차와 그래픽 낮음은 0.8 m — 단 물결치는 띠는 낮음에서도 가까우면 0.42 m: 드물면 꺾여 보임)
    const E = M.elements, fine = rate >= 0.75, near = rate >= (SETTINGS.quality === 'low' ? 0.35 : 0.75);
    for (const r of st.ribs) {
      const d = r.d, pts = r.pts, gap = fine || near && d.wave ? 0.42 : 0.8; _p.set(r.sd * d.x * B.hx, d.y < -1 ? 0.1 : lerp(B.y0, B.y1, d.y), lerp(B.z0, B.z1, d.z)).applyMatrix4(M);
      if (S.air) for (const o of pts) { o.x += S.air.x * dt; o.y += S.air.y * dt; o.z += S.air.z * dt; }
      const L = pts[pts.length - 1]; r.hx = _p.x; r.hy = _p.y; r.hz = _p.z; r.rx = E[0]; r.ry = E[1]; r.rz = E[2];
      if (!L || Math.hypot(L.x - _p.x, L.y - _p.y, L.z - _p.z) > gap) {
        const o = pts.length > 40 ? pts.shift() : {}; o.x = _p.x; o.y = _p.y; o.z = _p.z; o.rx = E[0]; o.ry = E[1]; o.rz = E[2]; o.od = st.od; o.t = st.t; o.j = d.jag ? rnd(-d.jag, d.jag) : 0; o.j2 = d.jag ? rnd(-d.jag, d.jag) : 0; o.off = d.m === 'flat' && !ground; pts.push(o);
      }
      while (pts.length && (st.od - pts[0].od > d.len + 2 || st.t - pts[0].t > 1.2)) pts.shift();
    }
    // 번개: 차체 겉을 따라 두 점 사이 · 가끔 바닥으로
    if (D.arc) {
      st.at += dt * D.arc * st.k * (rate < 0.5 ? 0.6 : 1);
      for (; st.at >= 1; st.at--) {
        const hull = (a, y, o) => new THREE.Vector3(Math.cos(a) * (B.hx + 0.06 + o), y, (B.z0 + B.z1) / 2 + Math.sin(a) * ((B.z1 - B.z0) / 2 + 0.06 + o)), a0 = Math.random() * TAU, gnd = Math.random() < 0.35, a1 = a0 + rnd(0.25, 0.9) * (Math.random() < 0.5 ? 1 : -1), y0 = lerp(B.y0, B.y1, rnd(0.1, 0.8)), y1 = gnd ? 0.06 : lerp(B.y0, B.y1, rnd(0, 0.8)), n = 7, p = [];
        for (let i = 0; i <= n; i++) { const f = i / n, w = i && i < n ? 0.13 : 0, h = hull(lerp(a0, a1, f), lerp(y0, y1, f), (gnd ? f * 0.7 : Math.sin(f * Math.PI) * 0.22)); h.x += rnd(-w, w); h.y = Math.max(0.05, h.y + rnd(-w, w)); h.z += rnd(-w, w); p.push(h); }
        st.arcs.push({ p, t: 0, l: rnd(0.06, 0.15), w: rnd(0.05, 0.1) });
      }
      st.arcs = st.arcs.filter((a) => (a.t += dt) < a.l);
    }
  }
  // ---------- 한 프레임: 입자 이동 · 사각형 다시 짓기 ----------
  function vert(S, x, y, z, c, a, u, v, k, so) { if (so < S.sb) so = S.sb; const i = S.vi++, p = S.qp.array, q = S.qc.array, t = S.qu.array; p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z; q[i * 4] = c[0]; q[i * 4 + 1] = c[1]; q[i * 4 + 2] = c[2]; q[i * 4 + 3] = a; t[i * 4] = u; t[i * 4 + 1] = v; t[i * 4 + 2] = k; t[i * 4 + 3] = so; }
  const _c = [0, 0, 0], grad = (C, f, o) => { const n = C.length; if (n === 1) return C[0]; let x; if (o) { x = ((f + o) % 1 + 1) % 1 * n; } else x = clamp(f, 0, 0.9999) * (n - 1); const i = x | 0, a = C[i % n], b = C[(i + 1) % n], g = x - i; _c[0] = a[0] + (b[0] - a[0]) * g; _c[1] = a[1] + (b[1] - a[1]) * g; _c[2] = a[2] + (b[2] - a[2]) * g; return _c; };
  // 폭 방향: 진행 방향 × 카메라 쪽
  function side(dx, dy, dz, x, y, z, w) { const cx = _cam.x - x, cy = _cam.y - y, cz = _cam.z - z; _q.set(dy * cz - dz * cy, dz * cx - dx * cz, dx * cy - dy * cx); const l = _q.length(); return l > 1e-6 ? _q.multiplyScalar(w / l) : _q.set(0, w, 0); }
  function ribbon(S, st, r) {
    const d = r.d, pts = r.pts, n = pts.length; if (!n || S.vi / 4 + n + 2 > NQ) return; const len = d.len * (S.air ? 0.62 : 1), so = d.so || 0, wv = d.wave;
    let px = 0, py = 0, pz = 0, first = true, ps = null, cut = false;
    for (let i = n; i >= 0; i--) {
      const head = i === n, o = head ? null : pts[i], dist = head ? 0 : st.od - o.od, f = dist / len; if (!head && dist < 0.02) continue;
      let x = head ? r.hx : o.x, y = head ? r.hy : o.y, z = head ? r.hz : o.z; const rx = head ? r.rx : o.rx, ry = head ? r.ry : o.ry, rz = head ? r.rz : o.rz, od = head ? st.od : o.od;
      if (wv) { const w = Math.sin(od * wv[1] + st.t * wv[2] + r.sd) * wv[0] * Math.min(1, dist / 2.2), w2 = d.m === 'up' ? 0 : Math.cos(od * wv[1] * 0.8 + st.t * wv[2] * 0.9) * wv[0] * 0.6 * Math.min(1, dist / 2.2); x += rx * w; y += ry * w + w2; z += rz * w; }
      if (d.spread) { const w = r.sd * dist * d.spread; x += rx * w; z += rz * w; }
      if (o && o.j) { const w = Math.min(1, dist); x += rx * o.j * w; y += o.j2 * w; z += rz * o.j * w; }
      const age = head ? 0 : st.t - o.t, a = d.a * st.k * Math.pow(clamp(1 - f, 0, 1), 1.1) * clamp((1.2 - age) * 2.5, 0, 1) * clamp(0.25 + dist * 1.6, 0, 1);
      const cur = { x, y, z, a, od, rx, ry, rz, f, off: o && o.off };
      if (!first) {
        const dx = px - x, dy = py - y, dz = pz - z, kd = d.m === 'up' ? 3 : d.jag ? 2 : d.ice ? 4 : 0;
        if (cut || cur.off) cut = !!cur.off; else seg(S, d, ps, cur, dx, dy, dz, kd, so, d.cyc ? -st.t * d.cyc : 0);
      }
      px = x; py = y; pz = z; ps = cur; first = false; if (f >= 1) break;
    }
  }
  function seg(S, d, A, C, dx, dy, dz, kd, so, off) {
    for (const o of [A, C]) {
      const c = grad(d.c, o.f, off);
      if (d.m === 'up') { const h = d.h * (0.75 + 0.25 * Math.sin(o.od * 0.9)) * Math.min(1, 0.35 + o.f * 4); vert(S, o.x, o.y, o.z, c, o.a, 0, o.od, 3, so); vert(S, o.x, o.y + h, o.z, c, o.a, 1, o.od, 3, so); continue; }
      const w = d.w * (d.m === 'flat' ? 0.5 + o.f * (d.spread ? 0.9 : 0.15) : 0.5 * (1 - o.f * 0.55));
      if (d.m === 'flat') { vert(S, o.x - o.rx * w, o.y - o.ry * w, o.z - o.rz * w, c, o.a, -1, o.od, kd, so); vert(S, o.x + o.rx * w, o.y + o.ry * w, o.z + o.rz * w, c, o.a, 1, o.od, kd, so); }
      else { const q = side(dx, dy, dz, o.x, o.y, o.z, w); vert(S, o.x - q.x, o.y - q.y, o.z - q.z, c, o.a, -1, o.od, kd, so); vert(S, o.x + q.x, o.y + q.y, o.z + q.z, c, o.a, 1, o.od, kd, so); }
    }
  }
  function build(S, st) {
    const D = SPEC[st.fx], B = st.B, M = st.M;
    if (st.ground && S.vi / 4 + 2 < NQ) {   // 바닥 빛: 차 밑에서 둘레로 (0.09 m 위)
      const c = grad(D.glow, 0, D.glow.length > 1 ? (st.t * (D.gcy || 0.22)) % 1 + 1e-4 : 0), fl = D.flick ? 1 - D.flick * Math.random() : 1, a = D.gs * st.k * fl, X = B.hx + 1.15, Z0 = B.z0 - 1.3, Z1 = B.z1 + 0.9;
      for (const [x, z, u, w] of [[-X, Z0, -1, -1], [X, Z0, 1, -1], [-X, Z1, -1, 1], [X, Z1, 1, 1]]) { _p.set(x, 0.1, z).applyMatrix4(M); vert(S, _p.x, _p.y, _p.z, c, a, u, w, 1, 0.55); }
    }
    for (const r of st.ribs) ribbon(S, st, r);
    for (const a of st.arcs) {
      if (S.vi / 4 + a.p.length * 2 > NQ) break; const k = st.k * (1 - a.t / a.l * 0.6); for (const p of a.p) { p.w = p.w || new THREE.Vector3(); p.w.copy(p).applyMatrix4(M); }
      for (const [w, c, al] of [[a.w * 3.6, D.ac[1], 0.5 * k], [a.w, D.ac[0], k]]) for (let i = 0; i + 1 < a.p.length; i++) { const P0 = a.p[i].w, P1 = a.p[i + 1].w, dx = P1.x - P0.x, dy = P1.y - P0.y, dz = P1.z - P0.z; for (const o of [P0, P1]) { const q = side(dx, dy, dz, o.x, o.y, o.z, w * 0.5); vert(S, o.x - q.x, o.y - q.y, o.z - q.z, c, al, -1, 0, c === D.ac[0] ? 2 : 0, 0.6); vert(S, o.x + q.x, o.y + q.y, o.z + q.z, c, al, 1, 0, c === D.ac[0] ? 2 : 0, 0.6); } }
    }
  }
  function frame(sc, dt, cam) {
    const S = POOLS.get(sc); if (!S) return; if (cam) _cam.copy(cam.position); S.t += dt; S.sb = S.air || W && (W.xmas || W.snowy) ? 0.95 : 0;   // sb: 눈밭(크리스마스 섬 · 빙판 호수)과 창고 진열은 거의 덮어 그림 — 흰 땅 앞에서도 색이 남게
    const pp = S.pp.array, ps = S.ps.array, pc = S.pc.array, po = S.po.array, ax = S.air ? S.air.x : 0, az = S.air ? S.air.z : 0;
    for (let i = 0; i < S.n; i++) {
      const p = S.list[i], e = p.e; p.t += dt; if (p.t >= p.max) { S.n--; S.list[i] = S.list[S.n]; S.list[S.n] = p; i--; continue; }
      const f = p.t / p.max; if (e.g) p.vy += e.g * dt; if (e.d) { const q = Math.max(0, 1 - e.d * dt); p.vx = ax + (p.vx - ax) * q; p.vy *= q; p.vz = az + (p.vz - az) * q; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; let x = p.x, y = p.y, z = p.z;
      if (e.fl) { const w = e.fl * 0.16 * Math.min(1, p.t * 3); x += Math.sin(p.t * 5.2 + p.ph) * w; y += Math.sin(p.t * 6.7 + p.ph * 2) * w * 0.7; z += Math.cos(p.t * 4.6 + p.ph) * w; }
      let a = (e.a || 1) * Math.min(1, p.t * 12) * Math.pow(1 - f, 0.6); if (e.tw) a *= 0.35 + 0.65 * Math.abs(Math.sin(p.t * e.tw + p.ph));
      pp[i * 3] = x; pp[i * 3 + 1] = y; pp[i * 3 + 2] = z; ps[i * 4] = p.s * (1 + (e.gr || 0) * f) * (e.k === BUBBLE ? 0.6 + Math.min(0.5, p.t * 1.5) : 1); ps[i * 4 + 1] = e.k; ps[i * 4 + 2] = p.r + (e.sp || 0) * p.t * (p.ph > 3.14 ? 1 : -1); ps[i * 4 + 3] = 0;
      pc[i * 4] = p.c[0]; pc[i * 4 + 1] = p.c[1]; pc[i * 4 + 2] = p.c[2]; pc[i * 4 + 3] = a; po[i] = Math.max(e.so, S.sb);
    }
    S.vi = 0; for (const st of S.cars) if (st.fx) build(S, st); S.cars.length = 0; S.nq = S.vi >> 2;
    const up = (a, n) => { a.updateRange.count = n * a.itemSize; a.needsUpdate = true; };
    S.pts.visible = S.n > 0; if (S.n) { S.pg.setDrawRange(0, S.n); up(S.pp, S.n); up(S.ps, S.n); up(S.pc, S.n); up(S.po, S.n); }
    S.quads.visible = S.nq > 0; if (S.nq) { S.qg.setDrawRange(0, S.nq * 6); up(S.qp, S.vi); up(S.qc, S.vi); up(S.qu, S.vi); }
  }
  // 창고 · 상점 진열: 차는 서 있고 공기가 뒤로 흐름 (12 m/s)
  function show(P, dt, sc, cam) {
    const fx = P && P.vpFx && SPEC[P.vpFx] ? P.vpFx : null, old = POOLS.get(sc); if (!fx) { if (old) { if (P && P.pfx) P.pfx.fx = null; frame(sc, dt, cam); } return; }
    dt = Math.min(dt, 0.05); const S = pool(sc), st = stOf(P); if (st.fx !== fx) { reset(st, fx); st.k = 0; }
    st.k += (1 - st.k) * Math.min(1, dt * 2.5); P.body.updateWorldMatrix(true, false); const E = P.body.matrixWorld.elements, w = 12;
    st.vx = E[8] * w; st.vy = 0; st.vz = E[10] * w; S.air = S.air || new THREE.Vector3(); S.air.set(-st.vx, 0, -st.vz);
    if (dt > 0) step(S, P, st, dt, w, SETTINGS.quality === 'low' ? 0.5 : 1, true); frame(sc, dt, cam);
  }
  const hide = (sc) => { const S = POOLS.get(sc); if (S) { S.n = 0; S.pts.visible = S.quads.visible = false; } };   // 진열을 닫을 때
  const warm = (sc) => { pool(sc); };   // 셰이더를 경기 시작 때 미리 컴파일하게 장면에 넣어 둠 (11_game.js warmFar)
  return { SPEC, car, frame, show, hide, warm, pools: POOLS, release: (sc) => { const o = POOLS.get(sc); if (o) drop(sc, o); } };   // release: 경기가 끝난 장면의 것을 바로 정리 (disposeMatch)
})();
