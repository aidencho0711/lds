// ============================================================
// 05_models_vskin_real.js — v41.6 실제 차 모델: 내려받은 CC BY 모델을 게임용으로 구운 것 (assets/cars/<id>.bin — tools/car_bake.js · 출처 assets/cars/README.md · 크레딧 설정 › 정보)
//  · v41.7 실제 차 여섯 (V008~V013): ALIEEEN 의 무료 모델 (CC BY 4.0) — CHIRON(Bugatti) · P1 GTR(McLaren) · SESTO ELEMENTO · REVUELTO(Lamborghini) · CC850 · GEMERA(Koenigsegg)
//    로고는 굽기에서 지우고, 캘리퍼 · 디스크는 원본 것 · 연출 자리(efxOf)는 구운 머리글(헤드램프 빛 가운데 hl · 상자 box)과 스킨의 핸들 자리에서
//  · v42.5 실제 차 여덟 (V014~V021) + URUS (V005 — 자체 디자인 ARDENTE RS 였던 UAZ 스킨을 실제 차로 · v44.11 옛 ARDENTE RS 코드 모양은 지움 — 받기 전에는 다른 실제 차처럼 차종 기본 모양):
//    COUNTACH LPI 800-4 · COUNTACH SE · GALLARDO · GALLARDO DRIFT (ALIEEEN) · CORVETTE C8 (Haris3D) — 2인승 세단 · GHOST (kurojishi) · 911 TURBO (Lionsharp Studios) — 세단 ·
//    URUS (Kai Xiang) — SUV · CYBERTRUCK (vasyl.yarmola) — 픽업트럭 (모두 CC BY 4.0) · URUS · CYBERTRUCK 은 텍스처 한 장에 모든 부품이 든 모델이라 굽기가 조각마다 텍스처 색을 뽑아 나눔 (car_bake.js tex)
//  · 765LT SPIDER (V007): zizian 의 「3d model Supercar McLaren 765LT VR Ready」 (Sketchfab · CC BY 4.0) — 삼각형 22만 → 약 3.2만 · 로고와 다른 모델 이름이 붙은 부품은 지우고
//    원본에 없는 브레이크 디스크 · 캘리퍼는 굽기 도구가 코드로 더함 (McLaren · 765LT 는 McLaren Automotive 의 상표 — 이 게임은 McLaren 과 관계없음)
//  · 로비가 뜬 뒤(페이지가 다 뜨고 4초) 늦게 하나씩 받는다 (장착한 차 → 가진 차 → 나머지 · v41.7 · v44.11) — c/car-<id>.해시.bin (서비스 워커가 캐시) · 그 전에 상점 · 창고가 그 차를 그리려 하면 바로 받기 시작
//    받기 전에는 스킨을 등록하지 않아(VehModels.has 거짓) 그 차종의 기본 모양(v42.1 부터 2인승은 2인승 세단 · GEMERA 는 세단) · 받으면 등록하고 상점 썸네일을 다시 그림 (Shop.vehReady) · 경기 중이면 그 스킨으로 달리는 차도 바꿈 (Veh.skinReady)
//    받지 못하면 잠시 뒤 다시 (v44.11 · 5 · 10 · 20 · 40초 … 여섯 번까지 — 예전엔 한 번 실패하면 새로고침할 때까지 기본 모양)
//  · 묶음: body(도색 차체 — 정점 색 흰색) · gloss(카본 · 유광 검정 · 캘리퍼) · matte(실내 · 그릴) · sglass(유리) · 거리 단계(.lo — 없는 묶음은 멀리서 숨김)
//    바퀴: 앞(wheelF · rimF)과 뒤(wheel · rim)의 왼쪽 것만 — 오른쪽은 x 를 뒤집어 씀 (05_models_veh.js wheelFlip) · 휠(rim)은 멀리서 숨김
//    빛(엡실론 연출 · 08_vehicle_eps_real.js): hl0 헤드램프 속 · tail 후미등 칼날(렌즈 유리는 굽기에서 뺌) · brake = tail 모양을 법선 쪽으로 2 mm 띄워 더 밝은 빨강으로 (겹쳐 깜빡이지 않게)
// ============================================================
const RealCars = (() => {
  const ADDR = /*LD_CARS*/null;   // build.js 가 { '765lt': 'c/car-765lt.해시.bin', … } 로 채움 (assets/cars/*.bin 모두)
  const SKIN = {}; for (const k in VSKINS) if (VSKINS[k].real) SKIN[VSKINS[k].real] = k;   // 차 데이터 id → 스킨 id (VSKINS 의 real)
  // 엡실론 연출 자리 (08_vehicle_eps.js attach · 빛 연출은 08_vehicle_eps_real.js): 계기판 · 가운데 화면 · 바닥 조명 · 헤드램프 빛줄기 · 빠른 주행 잔상
  const EFX = { '765lt': { kind: 'longtail', screens: [{ id: 'cluster', p: [0.3, 0.74, 0.62], w: 0.16, h: 0.06, rx: -0.5 }, { id: 'center', p: [0, 0.66, 0.66], w: 0.12, h: 0.09, rx: -0.3 }],
    under: { w: 1.85, l: 4.2, z: 0.12 }, beams: [[0.75, 0.49, 1.95], [-0.75, 0.49, 1.95]], trail: { y: 0.62, z0: -2.05, z1: 1.9, x: 1.0 } } };
  // v41.7 나머지 실제 차: 765LT 의 손으로 잡은 자리와 같은 비율로 — 계기판 = 핸들 앞 위 · 가운데 화면 = 가운데 · 빛줄기 = 헤드램프 빛 가운데 · 잔상 = 차체 옆 어깨
  function efxOf(id, H) {
    if (EFX[id]) return EFX[id];
    const S = VSKINS[SKIN[id]] || {}, w = S.wheel || [0.3, 0.78, 0.5], B = H.box, hl = H.hl || [B.x[1] * 0.7, 0.55, B.z[1] - 0.45];
    return (EFX[id] = { kind: 'real', screens: [{ id: 'cluster', p: [w[0], w[1] - 0.06, w[2] + 0.12], w: 0.16, h: 0.06, rx: -0.5 }, { id: 'center', p: [0, w[1] - 0.14, w[2] + 0.16], w: 0.12, h: 0.09, rx: -0.3 }],
      under: { w: (B.x[1] - B.x[0]) * 0.86, l: (B.z[1] - B.z[0]) * 0.92, z: 0.12 }, beams: [[hl[0], hl[1], hl[2] + 0.08], [-hl[0], hl[1], hl[2] + 0.08]],
      trail: { y: B.y[1] * 0.52, z0: B.z[0] + 0.1, z1: B.z[1] - 0.5, x: B.x[1] * 0.93 } });
  }
  const D = {}, busy = {}, bad = {}, now = () => performance.now();   // bad[id] = { n: 실패한 횟수, t: 이때까지 다시 받지 않음 }
  const wait = (id) => !!bad[id] && now() < bad[id].t;
  // 'LDV1' · u32 머리글 길이 · JSON 머리글 · 덩어리 (위치 int16×3 × q · 법선 int8×3 · 색 uint8×3 · 인덱스 uint16|uint32) — tools/car_bake.js
  function parse(buf) {
    const dv = new DataView(buf);
    if (String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) !== 'LDV1') throw new Error('차 데이터 형식이 다름');
    const n = dv.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), base = 8 + n, G = {};
    for (const k in H.g) {
      const e = H.g[k], c3 = e.v * 3, P = new Int16Array(buf, base + e.p[0], c3), N = new Int8Array(buf, base + e.n[0], c3), C = new Uint8Array(buf, base + e.c[0], c3);
      const p = new Float32Array(c3), nn = new Float32Array(c3), c = new Float32Array(c3);
      for (let i = 0; i < c3; i++) { p[i] = P[i] * H.q; nn[i] = N[i] / 127; c[i] = C[i] / 255; }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      g.setIndex(new THREE.BufferAttribute(e.x32 ? new Uint32Array(buf.slice(base + e.x[0], base + e.x[0] + e.x[1])) : new Uint16Array(buf.slice(base + e.x[0], base + e.x[0] + e.x[1])), 1));
      g.computeBoundingSphere(); G[k] = g;
    }
    // 제동등: 후미등 모양을 법선 쪽으로 2 mm (같은 자리에 겹치면 깜빡임)
    const lamp = (g) => { const b = g.clone(), P = b.attributes.position.array, N = b.attributes.normal.array, C = b.attributes.color.array; for (let i = 0; i < P.length; i++) P[i] += N[i] * 0.002; for (let i = 0; i < C.length; i += 3) { C[i] = 1; C[i + 1] = 0.36; C[i + 2] = 0.34; } return b; };
    if (G['fx.tail']) G['fx.brake'] = lamp(G['fx.tail']);
    if (G['fx.tail.lo']) G['fx.brake.lo'] = lamp(G['fx.tail.lo']);
    return { H, G };
  }
  // 게임 모양 (05_models_veh.js geos 가 차종마다 한 번 부름): 묶음은 build() 가 지오메트리를 주는 꼴 · lo: 거리 단계 (false = 멀리서 숨김 · 없음 = 늘 정밀)
  function build(id) {
    const { H, G } = D[id];
    const one = (k, far) => (G[k] ? { build: () => G[k], lo: G[k + '.lo'] ? { build: () => G[k + '.lo'] } : far } : null);
    const tyre = (k) => { const g = G[k]; if (g) g.userData.lo = G[k + '.lo'] || 0; return g; }, rim = (k) => { const g = G[k]; if (g) g.userData.lo = 0; return g; };
    return {
      body: one('body', false), gloss: one('gloss', false), matte: one('matte', false), chrome: one('chrome', false), sglass: one('sglass', false),
      fx: Object.fromEntries(['hl0', 'tail', 'brake'].map((k) => [k, one('fx.' + k)]).filter((e) => e[1])),
      wheel: tyre('wheelR'), rim: rim('rimR'), wheelF: tyre('wheelF'), rimF: rim('rimF'), rimMat: 'gloss', wheelFlip: true, wheels: H.wheels, wr: (H.wrF + H.wrR) / 2,
      efx: efxOf(id, H),
    };
  }
  function ready(id) {
    const s = SKIN[id]; VehModels.register(s, () => build(id));
    if (typeof Shop !== 'undefined' && Shop.vehReady) try { Shop.vehReady(s); } catch (e) { console.warn(e); }
    if (typeof Veh !== 'undefined' && Veh.skinReady) try { Veh.skinReady(s); } catch (e) { console.warn(e); }
  }
  function load(id) {
    if (D[id] || busy[id] || wait(id) || !ADDR || !ADDR[id] || typeof fetch !== 'function') return busy[id] || null;
    busy[id] = fetch(ADDR[id]).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
      .then((buf) => { D[id] = parse(buf); busy[id] = null; delete bad[id]; ready(id); })
      .catch((e) => { const n = bad[id] ? bad[id].n + 1 : 1; bad[id] = { n, t: n < 6 ? now() + 5000 * Math.pow(2, n - 1) : Infinity }; busy[id] = null; console.warn('차 모델을 받지 못함 — 차종 기본 모양으로', id, e && e.message); });
    return busy[id];
  }
  const loadAll = () => { for (const id in SKIN) load(id); };   // 한꺼번에 (시험용)
  // v41.7 차가 일곱이라(합 약 4.9 MB) 한꺼번에 받지 않음: 가진 차 먼저 → 나머지는 하나씩 3초 쉬며 (화면이 숨겨지면 기다림)
  //  데이터 절약(saveData)이면 가진 차만 — 나머지는 상점 · 창고가 그 차를 그릴 때 (need · 10_shop.js vehThumb)
  function queue() {
    const use = (() => { try { return Object.values(Eco.vlook()); } catch (e) { return []; } })();
    const own = (s) => typeof STATS !== 'undefined' && (STATS.vskins || []).includes(s), rank = (s) => (use.includes(s) ? 2 : own(s) ? 1 : 0), lite = !!(navigator.connection && navigator.connection.saveData);
    const ids = Object.keys(SKIN).sort((a, b) => rank(SKIN[b]) - rank(SKIN[a]));
    const next = () => {
      if (document.hidden) return void setTimeout(next, 3000);
      const left = ids.filter((k) => !D[k] && !busy[k] && !(bad[k] && bad[k].t === Infinity) && (!lite || rank(SKIN[k]))), id = left.find((k) => !wait(k));
      if (!id) { if (left.length) setTimeout(next, 5000); return; }
      const p = load(id); (p || Promise.resolve()).then(() => setTimeout(next, rank(SKIN[id]) > 1 ? 200 : 3000));   // 장착한 차는 쉬지 않고 이어서
    };
    next();
  }
  // 로비가 뜬 뒤 늦게 (첫 화면 · 게임 코드를 받는 동안에는 받지 않음)
  if (typeof window !== 'undefined') { const go = () => setTimeout(queue, 4000); if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true }); }
  const idOf = (skin) => Object.keys(SKIN).find((k) => SKIN[k] === skin);
  return { load, loadAll, need: (skin) => { const id = idOf(skin); if (id) load(id); }, skins: SKIN, get ready() { return Object.keys(D); }, data: (id) => D[id] || null };
})();
