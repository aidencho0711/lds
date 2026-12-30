// ============================================================
// 04_body_head.js — 초대규모 1부: 사실적인 얼굴 (가까운 캐릭터 · 로비 · 창고)
//  머리 모양: MakeHuman(CC0) 기본 머리 + 모양 변형을 tools/human_bake.js 로 구운 c/head.*.bin (로비가 뜬 뒤 늦게 받음 · 받기 전엔 예전 머리)
//  피부·눈썹·입술·수염·짧은 머리는 질감 없이 셰이더가 기본 머리 좌표(bpos)로 그림 — 얼굴마다 질감 메모리가 들지 않는다
//  지역(출발 얼굴) · 성별 · 피부색 · 이목구비 조절값은 설정 body 에 (옛 빌드가 읽는 tone · hair · hairColor · beard · eye 는 그대로 둠)
// ============================================================
const Face = (() => {
  const ASSET = /*LD_ASSET*/null;   // build.js 가 { head: 'c/head.해시.bin' } 로 채움
  // ---------- 고를 수 있는 값 ----------
  // 지역: 출발 얼굴(골격 혼합) · 피부색 범위 · 흔한 머리·눈 색 — 이름은 지역만, 모든 값은 따로 바꿀 수 있다
  //  mix: MakeHuman 의 세 기본 골격(아프리카·아시아·유럽 계열 평균형)을 섞는 비율 [af, as, eu]
  const REGIONS = [
    { id: 'ea', name: '동아시아', mix: [0.02, 0.88, 0.1], sk: [1, 5], eye: [0, 1] },
    { id: 'se', name: '동남아시아', mix: [0.12, 0.66, 0.22], sk: [4, 9], eye: [0, 1] },
    { id: 'sa', name: '남아시아', mix: [0.2, 0.18, 0.62], sk: [6, 11], eye: [0, 1] },
    { id: 'me', name: '서아시아·북아프리카', mix: [0.12, 0.06, 0.82], sk: [3, 8], eye: [0, 1, 3] },
    { id: 'eu', name: '유럽', mix: [0.02, 0.04, 0.94], sk: [0, 4], eye: [1, 2, 3, 4] },
    { id: 'af', name: '아프리카', mix: [0.88, 0.02, 0.1], sk: [9, 15], eye: [0] },
    { id: 'am', name: '아메리카', mix: [0.14, 0.46, 0.4], sk: [4, 10], eye: [0, 1] },
    { id: 'oc', name: '오세아니아', mix: [0.46, 0.34, 0.2], sk: [8, 13], eye: [0] },
  ];
  const REG = {}; REGIONS.forEach((r, i) => { REG[r.id] = i; });
  // 피부색 16단계 (밝음 → 어두움). 설정의 tone(옛 빌드도 읽음)에는 이 색을 그대로 넣는다
  const SKIN = [0xf5dccb, 0xefcfb8, 0xe8c3a6, 0xe0b694, 0xd6a883, 0xcb9a74, 0xbf8b65, 0xb07b57, 0xa06b4a, 0x905d3f, 0x7f5035, 0x6e442d, 0x5e3a27, 0x4f3021, 0x41271b, 0x342016];
  const EYE = [0x3a2618, 0x5a3c22, 0x4e5a3a, 0x3d5a72, 0x6a7a86];   // 진한 갈색 · 갈색 · 개암색 · 파랑 · 회청
  // 이목구비 조절: id → [묶음, 이름, 줄일 때 변형, 늘릴 때 변형] (값 -100 ~ 100)
  const FEAT = [
    ['face', '얼굴 살', 'head-fat-decr', 'head-fat-incr'], ['face', '둥근 얼굴', null, 'head-round'], ['face', '각진 얼굴', null, 'head-square'],
    ['face', '이마 높이', 'forehead-scale-vert-decr', 'forehead-scale-vert-incr'], ['face', '이마 기울기', 'forehead-nubian-decr', 'forehead-nubian-incr'], ['face', '관자놀이', 'forehead-temple-decr', 'forehead-temple-incr'],
    ['eyes', '눈 크기', 'eye-scale-decr', 'eye-scale-incr'], ['eyes', '눈 높이', 'eye-vtrans-down', 'eye-vtrans-up'], ['eyes', '눈 사이', 'eye-trans-in', 'eye-trans-out'],
    ['eyes', '눈 깊이', 'eye-push1-in', 'eye-push1-out'], ['eyes', '눈매 높이', 'eye-height2-decr', 'eye-height2-incr'], ['eyes', '눈꼬리', 'eye-corner1-down', 'eye-corner1-up'],
    ['eyes', '눈 앞머리', 'eye-corner2-down', 'eye-corner2-up'], ['eyes', '쌍꺼풀', 'eye-eyefold-down', 'eye-eyefold-up'], ['eyes', '몽고 주름', 'eye-epicanthus-in', 'eye-epicanthus-out'],
    ['eyes', '눈 밑', 'eye-bag-decr', 'eye-bag-incr'],
    ['brow', '눈썹 높이', 'eyebrows-trans-down', 'eyebrows-trans-up'], ['brow', '눈썹 각도', 'eyebrows-angle-down', 'eyebrows-angle-up'], ['brow', '눈썹뼈', 'eyebrows-depth-backward', 'eyebrows-depth-forward'],
    ['nose', '코 너비', 'nose-scale-horiz-decr', 'nose-scale-horiz-incr'], ['nose', '코 길이', 'nose-scale-vert-decr', 'nose-scale-vert-incr'], ['nose', '코 높이', 'nose-scale-depth-decr', 'nose-scale-depth-incr'],
    ['nose', '코끝 방향', 'nose-point-down', 'nose-point-up'], ['nose', '콧볼', 'nose-flaring-decr', 'nose-flaring-incr'], ['nose', '콧등 굴곡', 'nose-hump-decr', 'nose-hump-incr'],
    ['nose', '코끝 너비', 'nose-point-width-decr', 'nose-point-width-incr'], ['nose', '콧대', 'nose-width1-decr', 'nose-width1-incr'], ['nose', '콧구멍', 'nose-nostrils-width-decr', 'nose-nostrils-width-incr'],
    ['mouth', '입 너비', 'mouth-scale-horiz-decr', 'mouth-scale-horiz-incr'], ['mouth', '윗입술', 'mouth-upperlip-volume-decr', 'mouth-upperlip-volume-incr'], ['mouth', '아랫입술', 'mouth-lowerlip-volume-decr', 'mouth-lowerlip-volume-incr'],
    ['mouth', '입꼬리', 'mouth-angles-down', 'mouth-angles-up'], ['mouth', '인중 길이', 'mouth-upperlip-height-decr', 'mouth-upperlip-height-incr'], ['mouth', '입 앞뒤', 'mouth-trans-backward', 'mouth-trans-forward'],
    ['mouth', '입술 산', 'mouth-cupidsbow-decr', 'mouth-cupidsbow-incr'],
    ['jaw', '턱 너비', 'chin-width-decr', 'chin-width-incr'], ['jaw', '턱 끝', 'chin-prominent-decr', 'chin-prominent-incr'], ['jaw', '턱 길이', 'chin-height-decr', 'chin-height-incr'],
    ['jaw', '턱뼈', 'chin-bones-decr', 'chin-bones-incr'], ['jaw', '주걱턱', 'chin-prognathism-decr', 'chin-prognathism-incr'],
    ['jaw', '광대', 'cheek-bones-decr', 'cheek-bones-incr'], ['jaw', '볼살', 'cheek-volume-decr', 'cheek-volume-incr'], ['jaw', '볼 안쪽', 'cheek-inner-decr', 'cheek-inner-incr'],
    ['ears', '귀 크기', 'ear-scale-decr', 'ear-scale-incr'], ['ears', '귀 벌어짐', 'ear-wing-decr', 'ear-wing-incr'], ['ears', '귓불', 'ear-lobe-decr', 'ear-lobe-incr'],
    ['neck', '목 굵기', 'neck-scale-horiz-decr', 'neck-scale-horiz-incr'],
  ];
  // 셰이더로 그리는 값 (변형 아님)
  const PAINT = [['brow', '눈썹 숱', 'browD'], ['brow', '눈썹 굵기', 'browT'], ['skin', '주근깨', 'freck'], ['skin', '볼 홍조', 'blush'], ['skin', '입술 색', 'lipC']];
  const FKEYS = FEAT.map((f, i) => 'f' + i).concat(PAINT.map((p) => p[2]));
  const GROUPS = { face: '얼굴형', eyes: '눈', brow: '눈썹', nose: '코', mouth: '입', jaw: '턱·볼', ears: '귀', neck: '목', skin: '피부' };

  // ---------- 설정 값 검사 (서버·파티에서 온 값도 이 함수를 거친다) ----------
  const clampI = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, Math.round(v))) : d);
  function norm(b) {
    b = b && typeof b === 'object' ? b : {};
    const o = { sex: b.sex === 'f' ? 'f' : 'm', reg: typeof b.reg === 'string' && REG[b.reg] !== undefined ? b.reg : null, sk: clampI(b.sk, 0, SKIN.length - 1, -1), eyeI: clampI(b.eyeI, 0, EYE.length - 1, -1), fx: {} };
    if (b.fx && typeof b.fx === 'object') for (const k of FKEYS) { const v = clampI(b.fx[k], -100, 100, 0); if (v) o.fx[k] = v; }
    return o;
  }
  // 옛 설정(얼굴 값 없음) → 피부색(tone)에서 가장 가까운 단계 · 지역은 피부 밝기로 짐작하지 않고 '유럽/동아시아' 같은 기본 없이 혼합 평균
  const hexRGB = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
  function nearSkin(tone) { if (typeof tone !== 'number') return 2; const a = hexRGB(tone); let bi = 2, bd = 1e9; SKIN.forEach((s, i) => { const c = hexRGB(s), d = (c[0] - a[0]) ** 2 + (c[1] - a[1]) ** 2 + (c[2] - a[2]) ** 2; if (d < bd) { bd = d; bi = i; } }); return bi; }
  // 실제로 쓰는 얼굴 값: look(= makeLook 결과) → { mix, g, sk, skinHex, eyeHex, fx }
  function resolve(look) {
    const n = norm(look), r = n.reg !== null ? REGIONS[REG[n.reg]] : null;
    const sk = n.sk >= 0 ? n.sk : nearSkin(look.tone);
    return { sex: n.sex, mix: r ? r.mix : [0.3, 0.3, 0.4], g: n.sex === 'f' ? 0 : 1, sk, skin: typeof look.tone === 'number' && n.sk < 0 ? look.tone : SKIN[sk],
      eye: n.eyeI >= 0 ? EYE[n.eyeI] : (typeof look.eye === 'number' ? look.eye : EYE[1]), fx: n.fx, reg: n.reg };
  }
  // 출발 얼굴(봇 · 외형 탭의 「지역」 첫 얼굴): 지역 8 × 성별 2 × 2가지 — 이목구비는 조금씩만 흔듦 (고정 씨앗이라 늘 같음)
  // 머리 모양: 옛 빌드가 아는 것(hair: buzz · short · crew · none)은 hair 에, 새 모양은 hs 에 (옛 빌드는 hs 를 모르고 hair 로 그림)
  const HAIR_IDS = ['buzz', 'short', 'crew', 'side', 'quiff', 'undercut', 'curly', 'mohawk', 'bun', 'pony', 'bob', 'none'];
  const HAIR_NAMES = { buzz: '아주 짧게', short: '짧게', crew: '스포츠', side: '옆가르마', quiff: '앞머리 올림', undercut: '투블럭', curly: '곱슬', mohawk: '모히칸', bun: '뒤로 묶음', pony: '포니테일', bob: '단발', none: '민머리' };
  const LEGACY_HAIR = { buzz: 'buzz', short: 'short', crew: 'crew', side: 'short', quiff: 'crew', undercut: 'crew', curly: 'crew', mohawk: 'buzz', bun: 'short', pony: 'short', bob: 'short', none: 'none' };
  const hairOf = (look) => (HAIR_IDS.includes(look.hs) ? look.hs : HAIR_IDS.includes(look.hair) ? look.hair : 'short');
  const HAIRC = [0x15110e, 0x2a2019, 0x3d2b1d, 0x5a3e26, 0x8a6a45, 0x6a3a20, 0x6d6862];
  const PRESETS = (() => {
    const R = mulberry32(31337), R2 = mulberry32(5150), out = [];
    const pick = (W) => { let t = R2() * W.reduce((a, w) => a + w[1], 0); for (const w of W) { if ((t -= w[1]) <= 0) return w[0]; } return W[0][0]; };
    const jitter = () => { const fx = {}; for (let i = 0; i < FEAT.length; i++) if (R() < 0.35) fx['f' + i] = Math.round((R() * 2 - 1) * 28); return fx; };
    REGIONS.forEach((r) => {
      for (const sex of ['m', 'f']) for (let v = 0; v < 2; v++) {
        const sk = r.sk[0] + Math.round((r.sk[1] - r.sk[0]) * (v ? 0.7 : 0.3)), eyeI = r.eye[Math.floor(R() * r.eye.length)];
        const light = sk <= 4, hc = light ? HAIRC[1 + Math.floor(R() * 5)] : HAIRC[Math.floor(R() * 2)];
        if (sex !== 'f') R();   // (예전 남성 머리 고르기 몫 — 뒤 얼굴 값이 그대로 나오게)
        const cu = 0.3 + 3 * r.mix[0], hs = sex === 'f' ? pick([['bun', 2], ['pony', 2.5], ['bob', 2.5], ['short', 0.8], ['curly', cu]]) : pick([['short', 2], ['crew', 2], ['buzz', 1.5], ['side', 2], ['quiff', 1.4], ['undercut', 1.5], ['curly', cu], ['mohawk', 0.25]]);
        out.push({ sex, reg: r.id, sk, eyeI, fx: jitter(), tone: SKIN[sk], eye: EYE[eyeI], hairColor: hc, hs, hair: LEGACY_HAIR[hs],
          beard: sex === 'f' ? 'none' : ['none', 'stubble', 'none', 'beard'][Math.floor(R() * 4)] });
      }
    });
    return out;
  })();
  // 봇 몸: 지역 8 × 성별 2 × 2 (여성 체형은 04_body.js SEXP — 뼈·키·맞는 판정은 같음)
  const BOTS = PRESETS;
  const shapeKey = (f) => f.mix.join(',') + '|' + f.g + '|' + FEAT.map((x, i) => f.fx['f' + i] || 0).join(',');

  // ---------- 데이터 받기 ----------
  let D = null, loading = null, failed = false;
  const listeners = [];
  function load() {
    if (typeof RealBody !== 'undefined') RealBody.load();   // 몸 한 덩어리(04_body_real.js)도 같이 받기 시작
    if (D || loading || failed || !ASSET || !ASSET.head || typeof fetch !== 'function') return loading;
    loading = fetch(ASSET.head).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).then((buf) => {
      D = parse(buf); loading = null; for (const f of listeners.splice(0)) try { f(); } catch (e) { console.error(e); }
    }).catch((e) => { failed = true; loading = null; console.warn('얼굴 데이터를 받지 못함 — 예전 머리로', e && e.message); });
    return loading;
  }
  const onReady = (f) => { if (D) f(); else listeners.push(f); };
  function parse(buf) {
    const dv = new DataView(buf); if (String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) !== 'LDH1') throw new Error('머리 데이터 형식이 다름');
    const n = dv.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), base = 8 + n;
    const A = (T, e) => new T(buf, base + e[0], e[1]);
    const T = {};
    for (const t of H.targets) T[t.n] = { idx: new Uint16Array(buf, base + t.i, t.c), d: t.q === 1 ? new Int8Array(buf, base + t.d, t.c * 3) : new Int16Array(buf, base + t.d, t.c * 3), s: t.s };
    const d = { H, pos: A(Float32Array, H.buf.pos), vpos: A(Uint16Array, H.buf.vpos), uv: A(Uint16Array, H.buf.uv), pw: A(Uint8Array, H.buf.pw), ph: A(Uint8Array, H.buf.ph), idx: A(Uint16Array, H.buf.idx), T };
    // 경계 고리(목 끝)와 위치별 이웃 삼각형(법선용)
    d.nP = H.nP; d.nV = H.nV; d.skinV = H.skinV; d.nSkin = H.nSkin; d.nLash = H.nLash;
    // 목 끝 고리: 피부 삼각형의 경계 모서리 → 위치 번호를 각도(위에서 본 atan2(z, x)) 순으로 · 고리마다 대표 정점
    const E = new Map(), I = d.idx, vp = d.vpos;
    for (let i = 0; i < d.nSkin; i += 3) for (let k = 0; k < 3; k++) { const a = vp[I[i + k]], b = vp[I[i + (k + 1) % 3]], key = a < b ? a * 65536 + b : b * 65536 + a; E.set(key, (E.get(key) || 0) + 1); }
    const rs = new Set(); for (const [k, c] of E) if (c === 1) { rs.add(Math.floor(k / 65536)); rs.add(k % 65536); }
    const mz = H.lm.ring.c[2], ang = (p) => Math.atan2(d.pos[p * 3 + 2] - mz, d.pos[p * 3]);
    d.ring = [...rs].sort((a, b) => ang(a) - ang(b));
    const pv = new Int32Array(d.nP).fill(-1); for (let i = 0; i < d.skinV; i++) if (pv[vp[i]] < 0) pv[vp[i]] = i;
    d.ringV = d.ring.map((p) => pv[p]);
    // 머리 맞춤 기준: 머리 뼈 무게가 큰 피부 정점(목 빼고) — 무게중심 · 크기(제곱합)
    { const ref = []; for (let p = 0; p < d.nP; p++) if (d.ph[p] > 240 && pv[p] >= 0) ref.push(p); d.headRef = ref;
      const c = [0, 0, 0]; for (const p of ref) for (let k = 0; k < 3; k++) c[k] += d.pos[p * 3 + k] / ref.length; d.headC = c;
      let s2 = 0; for (const p of ref) s2 += (d.pos[p * 3] - c[0]) ** 2 + (d.pos[p * 3 + 1] - c[1]) ** 2 + (d.pos[p * 3 + 2] - c[2]) ** 2; d.headS = s2; }
    d.hw = new Float32Array(d.nP); for (let p = 0; p < d.nP; p++) d.hw[p] = hairW(d.pos[p * 3], d.pos[p * 3 + 1], d.pos[p * 3 + 2]);
    return d;
  }

  // 머리선 (기본 머리 좌표 m): 1 = 머리카락, 0 = 피부 · 방위각 az(0 = 이마 가운데, π/2 = 귀, π = 뒤통수)마다 머리선 높이
  //  이마 → 관자놀이(조금 올라감) → 구레나룻(귀 앞으로 내려옴) → 귀 위 → 귀 뒤로 내려가 목덜미
  const HLINE = [[0, 0.104], [0.32, 0.108], [0.55, 0.103], [0.85, 0.083], [1.03, 0.07], [1.14, 0.04], [1.3, 0.036], [1.42, 0.06], [1.75, 0.064], [1.98, 0.028], [2.35, -0.03], [2.75, -0.047], [Math.PI, -0.05]];
  function hairW(x, y, z) {
    const az = Math.atan2(Math.abs(x), z); let i = 0; while (i < HLINE.length - 2 && az > HLINE[i + 1][0]) i++;
    const a = HLINE[i], b = HLINE[i + 1], line = a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (az - a[0]) / (b[0] - a[0])));
    return sstep(line - 0.003, line + 0.007, y);
  }
  // ---------- 모양 만들기 ----------
  // 머리 크기·위치 맞춤: 원본(키 1.75m)보다 조금 작게 · 목 끝은 몸의 목 관(NECK)에 붙인다
  const FIT = { k: 0.955, dy: 0.040, dz: 0, span: 0.07, ringY: 1.53 - 1.603, lean: -0.008 };
  function shape(f) {
    NSEX = f.g ? 'm' : 'f';
    const P = new Float32Array(D.pos), add = (name, w) => {
      const t = D.T[name]; if (!t || !w) return; const { idx, d, s } = t, k = w * s;
      for (let i = 0; i < idx.length; i++) { const o = idx[i] * 3, j = i * 3; P[o] += d[j] * k; P[o + 1] += d[j + 1] * k; P[o + 2] += d[j + 2] * k; }
    };
    const R = ['african', 'asian', 'caucasian'];
    R.forEach((r, i) => { add(r + '-male', f.mix[i] * f.g); add(r + '-female', f.mix[i] * (1 - f.g)); });
    // 기본 골격 변형은 몸 전체용이라 머리를 통째로 옮기고 키운다(여성형 = 작고 낮게, 큰 골격 = 크고 높게) — 머리 안의 비율만 남기고
    //  옮김·크기는 되돌린다 (머리 뼈 쪽 정점들의 무게중심·크기 맞춤). 여성형 머리는 3.5% 작게
    { const ref = D.headRef, c0 = D.headC, c1 = [0, 0, 0]; for (const p of ref) for (let k = 0; k < 3; k++) c1[k] += P[p * 3 + k] / ref.length;
      let s1 = 0; for (const p of ref) s1 += (P[p * 3] - c1[0]) ** 2 + (P[p * 3 + 1] - c1[1]) ** 2 + (P[p * 3 + 2] - c1[2]) ** 2;
      const k = Math.sqrt(D.headS / s1) * (1 - 0.035 * (1 - f.g));
      for (let i = 0; i < P.length; i += 3) for (let j = 0; j < 3; j++) P[i + j] = (P[i + j] - c1[j]) * k + c0[j]; }
    FEAT.forEach((ft, i) => { const v = (f.fx['f' + i] || 0) / 100; if (v < 0 && ft[2]) add(ft[2], -v); else if (v > 0 && ft[3]) add(ft[3], v); });
    // 크기·위치
    for (let i = 0; i < P.length; i += 3) { P[i] *= FIT.k; P[i + 1] = P[i + 1] * FIT.k + FIT.dy; P[i + 2] = P[i + 2] * FIT.k + FIT.dz; }
    fitNeck(P);
    return P;
  }
  // 목 끝을 몸의 목 관 바깥(+1.5mm)에 맞춤 — 머리 쪽(ph 큼)은 그대로, 아래로 갈수록 관 모양으로
  //  관: 04_body.js NECK (몸 좌표) → 머리 뼈 로컬 (바인드 자세에서 머리 뼈는 회전 없이 평행 이동)
  //  성별마다 몸의 목 관이 다르다 (Body.neckOf) — shape(f) 가 지금 만드는 얼굴의 성별을 NSEX 에 둠
  let NECKL = null, NSEX = 'm';
  const NECKS = {};
  function neckAt(y) {
    if (!NECKS[NSEX]) { const M = Body.bindPose().M.head, oy = M.elements[13], oz = M.elements[14]; NECKS[NSEX] = Body.neckOf(NSEX).map((r) => [r[0] - oy, r[1], r[2], r[3], r[4], r[5] - oz]); }
    const N = NECKL = NECKS[NSEX]; let i = 0; while (i < N.length - 2 && y > N[i + 1][0]) i++;
    const a = N[i], b = N[i + 1], t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0])));
    return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t, a[5] + (b[5] - a[5]) * t];
  }
  // 목: 원본 목 끝 고리(비스듬함)를 몸의 목 높이 FIT.ringY(평평)에 맞추고, 고리에서 FIT.span 위까지는 몸 목 관(NECK) 모양 쪽으로 섞는다
  //  몸의 목 관은 사실 얼굴이 켜지면 숨기고, 대신 고리 아래로 옷깃 속(NECK 첫 높이)까지 이어 붙인 띠(치마)가 덮는다 — geometry()
  function neckTarget(y) {   // 그 높이의 목 단면: [가로 반지름, 앞, 뒤, 가운데 z] (+1.5mm) · 고리 높이에서는 뒤로 FIT.lean 만큼 (목이 앞으로 살짝 기운 모양)
    const [rx, rf, rb, cz] = neckAt(y), y0 = NECKL[0][0], k = Math.max(0, Math.min(1, (y - y0) / (FIT.ringY - y0)));
    return [rx + 0.0015, rf + 0.0015, rb + 0.0015, cz + FIT.lean * k];
  }
  function fitNeck(P) {
    neckAt(0);
    const R = D.ring, n = R.length, Yr = FIT.ringY, y1 = Yr + FIT.span;
    let mz = 0; for (const p of R) mz += P[p * 3 + 2] / n;
    const ra = R.map((p) => Math.atan2(P[p * 3 + 2] - mz, P[p * 3])), ry = R.map((p) => P[p * 3 + 1]);
    const yr = (a) => {   // 각도 a 에서 고리 높이 (각도 순 정렬 · 한 바퀴 이어짐)
      let i = 0; while (i < n && ra[i] < a) i++;
      const i0 = (i - 1 + n) % n, i1 = i % n; let a0 = ra[i0], a1 = ra[i1]; if (i === 0) a0 -= Math.PI * 2; if (i === n) a1 += Math.PI * 2;
      const t = a1 > a0 ? (a - a0) / (a1 - a0) : 0; return ry[i0] + (ry[i1] - ry[i0]) * t;
    };
    for (let p = 0; p < D.nP; p++) {
      const o = p * 3; if (P[o + 1] > y1) continue;
      const a = Math.atan2(P[o + 2] - mz, P[o]), y0 = yr(a), u = Math.max(0, Math.min(1, (P[o + 1] - y0) / (y1 - y0)));
      const y = Yr + u * (y1 - Yr); P[o + 1] = y;
      const h = D.ph[p] / 255, t = (1 - u) ** 1.5 * (1 - h) ** 0.6; if (t <= 0) continue;
      const [rx, rf, rb, cz] = neckTarget(y), s = Math.sin(a);
      P[o] += (Math.cos(a) * rx - P[o]) * t; P[o + 2] += (cz + s * (s > 0 ? rf : rb) - P[o + 2]) * t;
    }
  }
  // 위치 법선 (피부 삼각형만 · UV 이음새는 같은 위치라 매끈)
  function normals(P) {
    const N = new Float32Array(P.length), I = D.idx, vp = D.vpos;
    for (let i = 0; i < D.nSkin; i += 3) {
      const a = vp[I[i]] * 3, b = vp[I[i + 1]] * 3, c = vp[I[i + 2]] * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[c] - P[a], wy = P[c + 1] - P[a + 1], wz = P[c + 2] - P[a + 2];
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      for (const q of [a, b, c]) { N[q] += nx; N[q + 1] += ny; N[q + 2] += nz; }
    }
    for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
    return N;
  }
  // 눈알 중심·반지름 (변형된 위치에서)
  function eyeBall(P, list) {
    const c = [0, 0, 0]; for (const p of list) for (let k = 0; k < 3; k++) c[k] += P[p * 3 + k] / list.length;
    let r = 0; for (const p of list) r += Math.hypot(P[p * 3] - c[0], P[p * 3 + 1] - c[1], P[p * 3 + 2] - c[2]) / list.length;
    return { c, r };
  }

  // ---------- 지오메트리 (얼굴 모양마다 한 번 · 몸 바인드 자세 좌표 · 머리/목 뼈 무게) ----------
  const GEO = new Map(), GEO_MAX = 40;
  // 화면 밖 판정(경계 구)은 몸과 같은 넉넉한 구 — 꼭짓점은 선 자세의 머리 자리(y 1.6)라, 그대로 재면 엎드렸을 때 머리를 비추는 좁은 화면에서 얼굴이 통째로 빠졌다
  const POSE_BALL = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2);
  const EYE_SEG = [18, 12];
  function geometry(f) {
    const key = shapeKey(f); let g = GEO.get(key);
    if (g) { GEO.delete(key); GEO.set(key, g); return g; }
    const P = shape(f), N = normals(P), M = Body.bindPose().M.head, BI = Body.BI;
    const nV = D.nV, eyes = [eyeBall(P, D.H.eyeL), eyeBall(P, D.H.eyeR)];
    const SK = 3, RN = D.ring.length, SV = RN * SK;   // 목 띠: 고리 아래로 3단
    const EV = (EYE_SEG[0] + 1) * (EYE_SEG[1] + 1), tot = nV + SV + EV * 2;
    const pos = new Float32Array(tot * 3), nor = new Float32Array(tot * 3), uv = new Float32Array(tot * 2), bp = new Float32Array(tot * 3), ao = new Float32Array(tot), hw = new Float32Array(tot);
    const si = new Uint16Array(tot * 4), sw = new Float32Array(tot * 4);
    const v = new THREE.Vector3(), n3 = new THREE.Matrix3().setFromMatrix4(M);
    for (let i = 0; i < nV; i++) {
      const p = D.vpos[i], o = p * 3;
      v.set(P[o], P[o + 1], P[o + 2]).applyMatrix4(M); pos.set([v.x, v.y, v.z], i * 3);
      v.set(N[o], N[o + 1], N[o + 2]).applyMatrix3(n3).normalize(); nor.set([v.x, v.y, v.z], i * 3);
      uv[i * 2] = D.uv[i * 2] / 65535; uv[i * 2 + 1] = D.uv[i * 2 + 1] / 65535;
      bp[i * 3] = D.pos[o]; bp[i * 3 + 1] = D.pos[o + 1]; bp[i * 3 + 2] = D.pos[o + 2];
      ao[i] = 1 - D.pw[p * 4 + 3] / 255;   // 구운 값 = 가림 정도
      hw[i] = i < D.skinV ? D.hw[p] : 0;
      const h = D.ph[p] / 255; si[i * 4] = BI.head; si[i * 4 + 1] = BI.neck; sw[i * 4] = h; sw[i * 4 + 1] = 1 - h;
    }
    // 목 띠(치마): 고리(FIT.ringY)에서 몸 목 관의 맨 아래(옷깃 속)까지 · 몸 쪽은 가슴 뼈와 섞음 (04_body.js buildNeck 과 같은 무게)
    const neckIdx = [], hy = M.elements[13], yb = NECKL[0][0]; let at = nV;
    const [rxr, rfr, rbr, czr] = neckTarget(FIT.ringY);
    for (let k = 1; k <= SK; k++) {
      const y = FIT.ringY + (yb - FIT.ringY) * k / SK, [rx, rf, rb, cz] = neckTarget(y), wn = Math.max(0, Math.min(1, (y + hy - 1.45) / 0.08)), w = wn * wn * (3 - 2 * wn);
      for (let i = 0; i < RN; i++) {
        const p = D.ring[i], o = p * 3, dz = P[o + 2] - czr, a = Math.atan2(dz / (dz > 0 ? rfr : rbr), P[o] / rxr), sn = Math.sin(a), at2 = nV + (k - 1) * RN + i;
        v.set(Math.cos(a) * rx, y, cz + sn * (sn > 0 ? rf : rb)).applyMatrix4(M); pos.set([v.x, v.y, v.z], at2 * 3);
        v.set(Math.cos(a), 0, sn).applyMatrix3(n3).normalize(); nor.set([v.x, v.y, v.z], at2 * 3);
        bp.set([D.pos[o], D.pos[o + 1] - (FIT.ringY - y) / FIT.k, D.pos[o + 2]], at2 * 3); ao[at2] = 1;
        si[at2 * 4] = BI.neck; si[at2 * 4 + 1] = BI.chest; sw[at2 * 4] = w; sw[at2 * 4 + 1] = 1 - w;
      }
    }
    {
      const ringIdx = (k, i) => (k === 0 ? D.ringV[i % RN] : nV + (k - 1) * RN + (i % RN));
      // 감김 방향: 첫 사각형의 법선이 바깥을 보게
      const A = ringIdx(0, 0), B2 = ringIdx(0, 1), C = ringIdx(1, 0), g3 = (i) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
      const nn = g3(B2).sub(g3(A)).cross(g3(C).sub(g3(A))), out = new THREE.Vector3(nor[nV * 3], nor[nV * 3 + 1], nor[nV * 3 + 2]), flip = nn.dot(out) < 0;
      for (let k = 0; k < SK; k++) for (let i = 0; i < RN; i++) { const a = ringIdx(k, i), b = ringIdx(k, i + 1), c = ringIdx(k + 1, i), d2 = ringIdx(k + 1, i + 1); if (flip) neckIdx.push(a, c, b, b, c, d2); else neckIdx.push(a, b, c, b, d2, c); }
    }
    at = nV + SV;
    const eyeIdx = [];
    // 눈알: 앞(+z)이 동공 · bpos = 단위 방향(홍채 그림용) · 각막은 살짝 볼록
        for (const e of eyes) {
      const r = e.r * 0.93, base = at;
      for (let iy = 0; iy <= EYE_SEG[1]; iy++) for (let ix = 0; ix <= EYE_SEG[0]; ix++) {
        const th = iy / EYE_SEG[1] * Math.PI, ph = ix / EYE_SEG[0] * Math.PI * 2;
        const dx = Math.sin(th) * Math.sin(ph), dy = Math.cos(th), dz = Math.sin(th) * Math.cos(ph);
        const bulge = 1 + 0.09 * Math.max(0, (dz - 0.82) / 0.18) ** 1.5;
        v.set(e.c[0] + dx * r * bulge, e.c[1] + dy * r * bulge, e.c[2] + dz * r * bulge).applyMatrix4(M); pos.set([v.x, v.y, v.z], at * 3);
        v.set(dx, dy, dz).applyMatrix3(n3).normalize(); nor.set([v.x, v.y, v.z], at * 3);
        bp.set([dx, dy, dz], at * 3); ao[at] = 1; si[at * 4] = BI.head; sw[at * 4] = 1; at++;
      }
      for (let iy = 0; iy < EYE_SEG[1]; iy++) for (let ix = 0; ix < EYE_SEG[0]; ix++) { const a = base + iy * (EYE_SEG[0] + 1) + ix, b = a + EYE_SEG[0] + 1; eyeIdx.push(a, b, a + 1, a + 1, b, b + 1); }
    }
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('bpos', new THREE.BufferAttribute(bp, 3)); g.setAttribute('aao', new THREE.BufferAttribute(ao, 1)); g.setAttribute('ahw', new THREE.BufferAttribute(hw, 1));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    const nS = D.nSkin + neckIdx.length, idx = new Uint16Array(nS + D.nLash + eyeIdx.length);
    idx.set(D.idx.subarray(0, D.nSkin)); idx.set(neckIdx, D.nSkin); idx.set(D.idx.subarray(D.nSkin, D.nSkin + D.nLash), nS); idx.set(eyeIdx, nS + D.nLash);
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.addGroup(0, nS, 0); g.addGroup(nS, D.nLash, 1); g.addGroup(nS + D.nLash, eyeIdx.length, 2);
    g.boundingSphere = POSE_BALL;
    g.userData.eyes = eyes; g.userData.P = P; g.userData.N = N;
    GEO.set(key, g);
    // 오래 안 쓴 모양은 GPU 버퍼를 놓음 (아직 쓰는 캐릭터가 있으면 three 가 다음 그릴 때 다시 올림)
    while (GEO.size > GEO_MAX) { const k = GEO.keys().next().value, o = GEO.get(k); GEO.delete(k); o.dispose(); }
    return g;
  }

  // ---------- 머리카락: 두피(머리선 위) 삼각형을 법선 방향으로 띄운 껍질 + 모양마다 덧붙이는 조각(묶은 뭉치 · 꽁지 · 단발 커튼) ----------
  //  th(x, y, z, w): 껍질 두께(m · 기본 머리 좌표 +x 왼쪽 · +y 위 · +z 앞 · w = 머리선 가중치) · mask: 보이는 정도(작으면 가닥 사이로 깎임 — 옆을 민 모양)
  //  dz: 앞으로 밀기(앞머리 올림) · on: 두피 그림(1 = 짧게 민 자리) · curl: 곱슬 무늬 · flat: 모자·헬멧 속에서 눌린 두께
  const gs = (x, s) => Math.exp(-x * x / (s * s));
  const base = (th, top) => (x, y, z, w) => th * sstep(0, 0.5, w) * (1 + top * sstep(0.07, 0.15, y));
  const HAIR = {
    buzz: null, none: null,
    short: { th: base(0.0075, 0.3) }, crew: { th: base(0.011, 0.6) }, bun: { th: base(0.0055, 0.15), bun: 0.028 },
    // 옆가르마: 왼쪽에 가르마 골 · 오른쪽으로 넘겨 볼륨 · 앞이 조금 높음
    side: { th: (x, y, z, w) => { const t = sstep(0.06, 0.11, y), part = gs(x - 0.027, 0.0045) * sstep(0.07, 0.095, y) * sstep(-0.045, -0.005, z);
      return sstep(0, 0.5, w) * (0.007 + t * (0.006 + 0.005 * sstep(0.035, -0.03, x) + 0.004 * sstep(0.02, 0.075, z))) * (1 - 0.65 * part); }, flat: 0.009 },
    // 앞머리 올림: 옆은 짧게 · 정수리에서 앞으로 갈수록 높이 세워 앞으로 넘김
    quiff: { th: (x, y, z, w) => { const t = sstep(0.06, 0.1, y) * sstep(0.062, 0.04, Math.abs(x)); return sstep(0, 0.5, w) * (0.0045 + t * (0.009 + 0.019 * sstep(-0.03, 0.07, z))); },
      dz: (x, y, z) => 0.011 * sstep(0.06, 0.1, y) * sstep(0.062, 0.04, Math.abs(x)) * sstep(0.0, 0.07, z), flat: 0.008 },
    // 투블럭: 옆·뒤는 짧게 밀고(두피 그림) 윗머리만 길게
    undercut: { th: (x, y, z, w) => { const t = sstep(0.066, 0.086, y) * sstep(0.064, 0.05, Math.abs(x)); return sstep(0, 0.5, w) * (0.0015 + t * (0.012 + 0.005 * sstep(0.02, 0.07, z))); },
      mask: (x, y, z, w) => w * sstep(0.15, 0.55, sstep(0.066, 0.086, y) * sstep(0.064, 0.05, Math.abs(x))), on: 1, flat: 0.008 },
    // 곱슬: 두껍고 둥글게 · 울퉁불퉁 · 가닥 대신 말린 무늬
    curly: { th: (x, y, z, w) => sstep(0, 0.6, w) * (0.015 + 0.009 * sstep(0.04, 0.12, y) + 0.004 * Math.sin(x * 210 + 1.3) * Math.sin(y * 190 + 0.4) * Math.sin(z * 230 + 2.1)), curl: 1, flat: 0.009 },
    // 모히칸: 가운데 한 줄만 높이 세움 · 나머지는 밀어 두피 그림
    mohawk: { th: (x, y, z, w) => sstep(0, 0.5, w) * (0.0015 + 0.0035 * gs(x, 0.02)), mask: (x, y, z, w) => w * sstep(0.05, 0.35, gs(x, 0.024)), fin: 1, on: 1, flat: 0.007 },
    // 포니테일: 뒤로 바짝 넘겨 묶고 꽁지를 늘어뜨림
    pony: { th: base(0.0055, 0.1), pony: 1 },
    // 단발: 턱선까지 내려오는 커튼이 귀를 덮음
    bob: { th: base(0.0075, 0.5), bob: 1 },
  };
  const HGEO = new Map();
  // 모자·헬멧 속에서 눌린 두께 (flat 이 있는 모양만 · 묶은 뭉치는 뺌)
  const capDiff = (HS) => !!HS && (!!HS.bun || !!HS.flat);
  const thOf = (HS, capped, x, y, z, w) => { const t = HS.th(x, y, z, w); return capped && HS.flat ? Math.min(t, HS.flat * sstep(0, 0.5, w)) : t; };
  // ---------- 모자·헬멧 맞춤: 장비는 예전 코드 머리(04_body.js headPoint · 머리 뼈 로컬)에 맞춰 만들어져 있음 ----------
  //  두피(머리선 위) + 머리카락 껍질의 범위를 예전 머리 두피 + 예전 머리카락 두께와 견줘 축마다 배율 · 앞뒤는 옮김까지
  //  → { s: [x, y, z] 배율, z: 앞뒤 옮김 } (머리 뼈 원점 기준 · 1~1.15) · 묶은 뭉치·꽁지·커튼은 재지 않음 (모자 속 눌린 두께로 잼)
  const OLD_TH = { buzz: 0.0035, short: 0.010, crew: 0.016, bun: 0.010, none: 0 }, OLD_TOP = { crew: 0.006 };
  let OLDS = null;
  function oldScalp() {
    if (OLDS) return OLDS; const v = new THREE.Vector3(); let mx = 0, my = -1, mf = -1, mb = -1;
    for (let i = 0; i < 64; i++) {
      const a = -Math.PI + (i + 0.5) * Math.PI / 32, y0 = Body.HAIRLINE(a);
      for (let j = 0; j <= 20; j++) { const uy = y0 + (1 - y0) * j / 20, r = Math.sqrt(Math.max(0, 1 - uy * uy)); Body.headPoint(Math.sin(a) * r, uy, Math.cos(a) * r, v); mx = Math.max(mx, Math.abs(v.x)); my = Math.max(my, v.y); mf = Math.max(mf, v.z); mb = Math.max(mb, -v.z); }
    }
    return (OLDS = [mx, my, mf, mb]);
  }
  const CAPS = new Map();
  function capFit(look) {
    const f = resolve(look), s = hairOf(look), key = shapeKey(f) + '#' + s; let c = CAPS.get(key); if (c) return c;
    const g = geometry(f), P = g.userData.P, N = g.userData.N, HS = HAIR[s];
    let mx = 0, my = -1, mf = -1, mb = -1;
    for (let p = 0; p < D.nP; p++) {
      const w = D.hw[p]; if (w < 0.01) continue;
      const o = p * 3, th = HS ? thOf(HS, true, D.pos[o], D.pos[o + 1], D.pos[o + 2], w) : 0;
      const x = Math.abs(P[o] + N[o] * th), y = P[o + 1] + N[o + 1] * th, z = P[o + 2] + N[o + 2] * th;
      if (x > mx) mx = x; if (y > my) my = y; if (z > mf) mf = z; if (-z > mb) mb = -z;
    }
    // 늘리기만 (줄이면 턱끈·귀 덮개가 얼굴로 들어가고 모자는 디자인 여유보다 끼어 버림 — 재 보니 그대로 두는 편이 예전 머리 때와 같은 틈)
    const O = oldScalp(), ot = OLD_TH[LEGACY_HAIR[s] || s] || 0, oy = ot + (OLD_TOP[LEGACY_HAIR[s] || s] || 0), cl = (v) => Math.max(1, Math.min(1.15, v));
    const oF = O[2] + ot, oB = O[3] + ot, sz = cl((mf + mb) / (oF + oB)), lo = mf - sz * oF, hi = sz * oB - mb;
    c = { s: [cl(mx / (O[0] + ot)), cl(my / (O[1] + oy)), sz], z: Math.max(-0.02, Math.min(0.02, lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, 0)))) };
    CAPS.set(key, c); if (CAPS.size > 200) CAPS.delete(CAPS.keys().next().value);
    return c;
  }
  // 뒤통수 가운데(기본 좌표 y 근처에서 가장 뒤) 점
  function backPoint(y0) { let bp = 0, bd = 1e9; for (let p = 0; p < D.nP; p++) { const o = p * 3, x = D.pos[o], y = D.pos[o + 1], z = D.pos[o + 2]; if (z > -0.04 || Math.abs(x) > 0.015 || D.hw[p] < 0.5) continue; const d = Math.abs(y - y0) + 0.5 * Math.abs(x) - 0.2 * Math.min(0, z + 0.08); if (d < bd) { bd = d; bp = p; } } return bp; }   // (데모 고침: 그 높이의 가운데 점이 뒤에는 없어 이마 점을 집던 문제 — 뒤쪽 두피 가운데에서 가장 가까운 높이)
  // 조각 쌓기: 기본 머리 좌표의 점 · 법선 · 무늬 좌표 · 보이는 정도 · 머리/목 가중치(머리 몫)
  function Piece() { return { p: [], n: [], b: [], h: [], wh: [], t: [] }; }
  const pushV = (A, p, n, b, h, wh) => { A.p.push(p[0], p[1], p[2]); A.n.push(n[0], n[1], n[2]); A.b.push(b[0], b[1], b[2]); A.h.push(h); A.wh.push(wh); return A.h.length - 1; };
  // 겉면이 바깥(out 쪽)을 보게 감기 순서를 고름
  function quadOut(A, a, b, c, d, out) {
    const P = A.p, ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, ok = nx * out[0] + ny * out[1] + nz * out[2] >= 0;
    if (ok) A.t.push(a, b, c, b, d, c); else A.t.push(a, c, b, b, c, d);
  }
  // 꽁지(포니테일): 뒤통수 묶은 자리에서 뒤로 나왔다가 아래로 늘어짐 · 끝은 가늘고 성기게(가닥 사이로 깎임)
  function ponyPiece(A, P, HS) {
    const p0 = backPoint(0.045), o = p0 * 3, c = [P[o], P[o + 1], P[o + 2] - HS.th(0, 0.045, -0.1, 1) * 0.6];
    const NS = 16, NR = 10, crown = [0, 0.118, -0.035];
    const at = (t) => [c[0], c[1] + 0.004 - 0.185 * Math.pow(t, 1.1), c[2] + 0.004 - 0.055 * Math.sin(Math.min(1, t * 1.7) * Math.PI / 2) + 0.024 * sstep(0.45, 1, t)];
    const rad = (t) => (0.011 + 0.0125 * sstep(0, 0.14, t)) * (1 - 0.7 * sstep(0.4, 1, t));
    const rows = [];
    for (let i = 0; i <= NS; i++) {
      const t = i / NS, q = at(t), q1 = at(Math.min(1, t + 0.02)), q0 = at(Math.max(0, t - 0.02));
      let tx = q1[0] - q0[0], ty = q1[1] - q0[1], tz = q1[2] - q0[2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      // 단면 축: 옆(x) · 그것과 진행 방향에 수직
      const ax = [1, 0, 0], bx = [ty * ax[2] - tz * ax[1], tz * ax[0] - tx * ax[2], tx * ax[1] - ty * ax[0]], bl = Math.hypot(bx[0], bx[1], bx[2]) || 1; bx[0] /= bl; bx[1] /= bl; bx[2] /= bl;
      const r = rad(t), row = [], whd = 1 - 0.45 * sstep(0.25, 1, t), hw = 1 - 0.78 * sstep(0.78, 1, t);
      for (let j = 0; j <= NR; j++) {
        const a = (j / NR) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), rx = r * 1.05, rz = r * 0.82;
        const nx = ax[0] * sa + bx[0] * ca, ny = ax[1] * sa + bx[1] * ca, nz = ax[2] * sa + bx[2] * ca;
        const p = [q[0] + ax[0] * sa * rx + bx[0] * ca * rz, q[1] + ax[1] * sa * rx + bx[1] * ca * rz, q[2] + ax[2] * sa * rx + bx[2] * ca * rz];
        // 무늬 좌표: 정수리에서 퍼지는 가닥이 꽁지를 따라 길게 (둘레 = 방위각 1.1 rad · 길이 = 거리)
        const lon = Math.PI + (j / NR - 0.5) * 1.1, rr = 0.1 + 0.2 * t;
        row.push(pushV(A, p, [nx, ny, nz], [crown[0] + Math.sin(lon) * rr, crown[1], crown[2] + Math.cos(lon) * rr], hw, whd));
      }
      rows.push(row);
    }
    for (let i = 0; i < NS; i++) for (let j = 0; j < NR; j++) {
      const a = rows[i][j], b = rows[i][j + 1], cc = rows[i + 1][j], d = rows[i + 1][j + 1];
      const m = (k) => [A.n[k * 3], A.n[k * 3 + 1], A.n[k * 3 + 2]], na = m(a);
      quadOut(A, a, b, cc, d, na);
    }
  }
  // 단발 커튼: 옆·뒤를 둘러 귀를 덮고 턱선까지 · 머리 표면 바깥(위쪽의 가장 넓은 곳에서 곧게 떨어짐) · 겉 · 속 두 겹 + 끝 띠
  function bobPiece(A, P, HS) {
    const I = D.idx, vp = D.vpos, Y0 = -0.12, BIN = 0.004, NB = 72, bins = Array.from({ length: NB }, () => []);
    for (let i = 0; i < D.nSkin; i += 3) {
      const a = vp[I[i]] * 3, b = vp[I[i + 1]] * 3, c = vp[I[i + 2]] * 3, y0 = Math.min(P[a + 1], P[b + 1], P[c + 1]), y1 = Math.max(P[a + 1], P[b + 1], P[c + 1]);
      for (let k = Math.max(0, Math.floor((y0 - Y0) / BIN)); k <= Math.min(NB - 1, Math.floor((y1 - Y0) / BIN)); k++) bins[k].push(a, b, c);
    }
    const zc = D.headC ? D.headC[2] : -0.012;
    // 가로 반직선(0, y, zc) → (sin az, 0, cos az) 가 머리 겉면(귀 포함)에서 가장 멀리 닿는 거리
    const surf = (az, y) => {
      const k = Math.floor((y - Y0) / BIN); if (k < 0 || k >= NB) return 0.06;
      const L = bins[k], dx = Math.sin(az), dz = Math.cos(az); let best = 0;
      for (let i = 0; i < L.length; i += 3) {
        const a = L[i], b = L[i + 1], c = L[i + 2];
        const e1x = P[b] - P[a], e1y = P[b + 1] - P[a + 1], e1z = P[b + 2] - P[a + 2], e2x = P[c] - P[a], e2y = P[c + 1] - P[a + 1], e2z = P[c + 2] - P[a + 2];
        const px = -e2y * dz, py = dz * e2x - dx * e2z, pz = dx * e2y, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) continue;
        const inv = 1 / det, sx = -P[a], sy = y - P[a + 1], sz = zc - P[a + 2], u = (sx * px + sy * py + sz * pz) * inv; if (u < 0 || u > 1) continue;
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dx * qx + dz * qz) * inv; if (v < 0 || u + v > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) * inv; if (t > best) best = t;
      }
      return best || 0.06;
    };
    // 귀 뒤로 넘긴 단발: 위는 관자놀이까지 덮고, 귀 윗부분을 감아 넘겨 귀 뒤로 턱선까지 떨어짐 (얼굴 옆을 판처럼 가리지 않고 귀가 머리카락을 뚫지 않음)
    const NC = 31, NRw = 14, YT = 0.09, R = [], th0 = HS.th(0, 0.08, -0.05, 1) + 0.002;
    const azF = (y, v) => lerp(1.86, 2.05, sstep(0.07, 0.04, y)) - 0.14 * sstep(0.74, 1, v);   // 앞 가장자리 방위각: 관자놀이 · 귀 앞은 두피 머리가 덮으니 귀 바로 위에서 시작해 귀 뒤로 (끝은 턱 쪽으로 살짝 감김)
    for (let j = 0; j < NC; j++) {
      const u = j / (NC - 1), back = 1 - Math.abs(u - 0.5) * 2, fe = 1 - sstep(0, 3.5, Math.min(j, NC - 1 - j)), yB = lerp(-0.062, -0.05, back) + 0.008 * fe * fe;
      const dy = (YT - yB) / (NRw - 1), sv = [], col = [];
      for (let i = 0; i < NRw; i++) { const y = YT - i * dy, v = i / (NRw - 1), a0 = azF(y, v), az = a0 + u * (Math.PI * 2 - 2 * a0); col.push([az, y, 0, v]); sv.push(surf(az, y)); }
      // 머리 겉면을 감싸는 껍데기: 귀(뒷면)는 위 머리 너비 + 0.8cm 까지만 · 아래로는 넓은 곳에서 천천히 안으로(턱 · 목 쪽으로 모임) · 위로는 미리 부풂
      const top = sv[0]; for (let i = 0; i < NRw; i++) sv[i] = Math.min(sv[i], top + 0.008);
      for (let i = 1; i < NRw; i++) sv[i] = Math.max(sv[i], sv[i - 1] - 0.35 * dy);
      for (let i = NRw - 2; i >= 0; i--) sv[i] = Math.max(sv[i], sv[i + 1] - 0.9 * dy);
      for (let i = 0; i < NRw; i++) col[i][2] = sv[i];
      R.push(col);
    }
    // 둘레로 매끈하게 (귀 굴곡이 커튼에 찍히지 않게)
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < NRw; i++) { const r0 = R.map((c) => c[i][2]); for (let j = 1; j < NC - 1; j++) R[j][i][2] = Math.max(r0[j], (r0[j - 1] + 2 * r0[j] + r0[j + 1]) / 4); }
    const outer = [], inner = [];
    for (let j = 0; j < NC; j++) {
      const oc = [], ic = [], edge = Math.min(j, NC - 1 - j) / 3;
      for (let i = 0; i < NRw; i++) {
        const [az, y, m, v] = R[j][i], dx = Math.sin(az), dz = Math.cos(az), ro = m + th0 + 0.002 * sstep(0.3, 0.8, v) - 0.005 * sstep(0.8, 1, v), ri = Math.max(m + 0.0012, ro - 0.006);   // 끝은 안으로 살짝 말림
        const hw = (1 - 0.8 * sstep(0.8, 1, v)) * (1 - 0.55 * (1 - sstep(0, 1, edge))), wh = 1 - 0.35 * sstep(0.4, 1, v), up = 0.35 * (1 - sstep(0, 0.25, v));   // 아래쪽은 목 뼈를 더 따라 고개를 숙여도 덜 들림
        const po = [dx * ro, y, zc + dz * ro], pi = [dx * ri, y, zc + dz * ri], nl = Math.hypot(dx, up, dz);
        oc.push(pushV(A, po, [dx / nl, up / nl, dz / nl], po, hw, wh)); ic.push(pushV(A, pi, [-dx, 0, -dz], po, hw, wh));
      }
      outer.push(oc); inner.push(ic);
    }
    for (let j = 0; j < NC - 1; j++) for (let i = 0; i < NRw - 1; i++) {
      const az = R[j][i][0], o = [Math.sin(az), 0, Math.cos(az)];
      quadOut(A, outer[j][i], outer[j + 1][i], outer[j][i + 1], outer[j + 1][i + 1], o);
      quadOut(A, inner[j][i], inner[j + 1][i], inner[j][i + 1], inner[j + 1][i + 1], [-o[0], 0, -o[2]]);
    }
    // 끝 띠(아래) · 앞 가장자리 두 줄
    for (let j = 0; j < NC - 1; j++) { const i = NRw - 1; quadOut(A, outer[j][i], outer[j + 1][i], inner[j][i], inner[j + 1][i], [0, -1, 0]); }
    for (const j of [0, NC - 1]) for (let i = 0; i < NRw - 1; i++) { const az = R[j][i][0], s = j ? 1 : -1, o = [Math.cos(az) * s, 0, -Math.sin(az) * s]; quadOut(A, outer[j][i], outer[j][i + 1], inner[j][i], inner[j][i + 1], o); }
  }
  // 모히칸 볏: 이마 머리선에서 정수리를 지나 뒤통수까지 가운데 두피 선을 따라 세운 납작한 볏 (단면은 끝이 뾰족한 아치 · 위 끝은 성기게)
  function finPiece(A, P) {
    const zc = D.headC ? D.headC[2] : -0.012, cy = 0.03, pts = [];
    for (let p = 0; p < D.nP; p++) { const o = p * 3, x = D.pos[o], y = D.pos[o + 1], z = D.pos[o + 2]; if (Math.abs(x) > 0.009 || D.hw[p] < 0.6 || y < -0.02) continue; pts.push([Math.atan2(z - zc, y - cy), p]); }
    if (pts.length < 6) return;
    pts.sort((a, b) => b[0] - a[0]);
    const aF = pts[0][0], aB = pts[pts.length - 1][0], NS = 22, NR = 8, line = [];
    for (let i = 0; i <= NS; i++) {
      const a = aF + (aB - aF) * (i / NS), win = Math.abs(aB - aF) / NS; let sp = [0, 0, 0], sb = [0, 0, 0], k = 0;
      for (const [b, p] of pts) if (Math.abs(b - a) < win) { const o = p * 3; sp[0] += P[o]; sp[1] += P[o + 1]; sp[2] += P[o + 2]; sb[0] += D.pos[o]; sb[1] += D.pos[o + 1]; sb[2] += D.pos[o + 2]; k++; }
      if (!k) { if (line.length) line.push(line[line.length - 1]); continue; }
      line.push([[0, sp[1] / k, sp[2] / k], [0, sb[1] / k, sb[2] / k]]);
    }
    if (line.length < 4) return;
    const k0 = A.h.length, M = line.length - 1;
    for (let i = 0; i <= M; i++) {
      const t = i / M, [q, qb] = line[i], ny = q[1] - cy, nz = q[2] - zc, nl = Math.hypot(ny, nz) || 1, up = [0, ny / nl, nz / nl];
      const h = 0.026 * sstep(0, 0.12, t) * (1 - 0.8 * sstep(0.5, 1, t)) + 0.002, b = 0.012 * (1 - 0.35 * sstep(0.55, 1, t)) * (0.6 + 0.4 * sstep(0, 0.1, t));
      for (let j = 0; j <= NR; j++) {
        const sx = -1 + 2 * j / NR, ar = Math.pow(1 - sx * sx, 0.7), hh = h * ar + 0.0015, lat = b * sx;
        const g = -h * 0.7 * Math.pow(Math.max(1 - sx * sx, 0.02), -0.3) * (-2 * sx) / b, gl = Math.hypot(g, 1), nn = [g / gl, up[1] / gl, up[2] / gl];
        const hw = (1 - 0.45 * Math.pow(ar, 3) * sstep(0.004, 0.02, h)) * (0.55 + 0.45 * sstep(0, 0.08, t) * (1 - sstep(0.85, 1, t)));
        pushV(A, [lat, q[1] + up[1] * hh, q[2] + up[2] * hh], nn, [qb[0] + sx * 0.012, qb[1], qb[2]], hw, 1);
      }
    }
    for (let i = 0; i < M; i++) for (let j = 0; j < NR; j++) { const a = k0 + i * (NR + 1) + j, c = a + NR + 1, mid = line[i][0]; quadOut(A, a, a + 1, c, c + 1, [(j + 0.5 - NR / 2) * 0.03, mid[1] - cy, mid[2] - zc]); }   // 바깥 = 옆 + 위
  }
  function hairGeometry(f, style, capped) {
    let HS = HAIR[style]; if (!HS) return null;
    const cp = !!capped && capDiff(HS);
    const fg = geometry(f), key = shapeKey(f) + '#' + style + (cp ? '#cap' : ''); let g = HGEO.get(key);
    if (g && g.userData.src === fg) return g;
    const P = fg.userData.P, N = fg.userData.N, M = Body.bindPose().M.head, BI = Body.BI, I = D.idx, vp = D.vpos, map = new Int32Array(D.nP).fill(-1), list = [], tri = [];
    for (let i = 0; i < D.nSkin; i += 3) {
      const a = vp[I[i]], b = vp[I[i + 1]], c = vp[I[i + 2]]; if (Math.max(D.hw[a], D.hw[b], D.hw[c]) < 0.01) continue;
      if (HS.mask && Math.max(HS.mask(D.pos[a * 3], D.pos[a * 3 + 1], D.pos[a * 3 + 2], D.hw[a]), HS.mask(D.pos[b * 3], D.pos[b * 3 + 1], D.pos[b * 3 + 2], D.hw[b]), HS.mask(D.pos[c * 3], D.pos[c * 3 + 1], D.pos[c * 3 + 2], D.hw[c])) < 0.05) continue;   // 민 자리는 껍질 없음
      for (const p of [a, b, c]) if (map[p] < 0) { map[p] = list.length; list.push(p); }
      tri.push(map[a], map[b], map[c]);
    }
    // 덧붙일 조각 (기본 머리 좌표 → 아래에서 머리 뼈 바인드로 옮김)
    const X = Piece();
    if (HS.bun && !cp) {
      // 뒤로 묶은 머리 뭉치: 뒤통수(기본 좌표 y 0.06 근처에서 가장 뒤) 바깥에 납작한 공
      const bp0 = backPoint(0.06), c = [P[bp0 * 3], P[bp0 * 3 + 1] + 0.004, P[bp0 * 3 + 2] - HS.bun * 0.62], SX = 14, SY = 10, k0 = X.h.length;
      for (let iy = 0; iy <= SY; iy++) for (let ix = 0; ix <= SX; ix++) {
        const th = iy / SY * Math.PI, ph = ix / SX * Math.PI * 2, dx = Math.sin(th) * Math.cos(ph), dy = Math.cos(th), dz = Math.sin(th) * Math.sin(ph);
        const r = HS.bun * (1 + 0.06 * Math.sin(ph * 5 + th * 3));
        pushV(X, [c[0] + dx * r, c[1] + dy * r * 0.8, c[2] + dz * r * 0.75], [dx, dy, dz], [dx * 0.05, 0.118 + dy * 0.05, -0.035 + dz * 0.05 - 0.1], 1, 1);
      }
      for (let iy = 0; iy < SY; iy++) for (let ix = 0; ix < SX; ix++) { const a = k0 + iy * (SX + 1) + ix, b = a + SX + 1; X.t.push(a, a + 1, b, a + 1, b + 1, b); }
    }
    if (HS.pony) ponyPiece(X, P, HS);
    if (HS.fin && !cp) finPiece(X, P);
    if (HS.bob) bobPiece(X, P, HS);
    const n = list.length, nx = X.h.length, nt = n + nx;
    const pos = new Float32Array(nt * 3), nor = new Float32Array(nt * 3), bp = new Float32Array(nt * 3), hw = new Float32Array(nt), si = new Uint16Array(nt * 4), sw = new Float32Array(nt * 4);
    const v = new THREE.Vector3(), n3 = new THREE.Matrix3().setFromMatrix4(M);
    list.forEach((p, i) => {
      const o = p * 3, w = D.hw[p], x0 = D.pos[o], y0 = D.pos[o + 1], z0 = D.pos[o + 2], th = thOf(HS, cp, x0, y0, z0, w), dz = HS.dz && !cp ? HS.dz(x0, y0, z0) : 0;
      v.set(P[o] + N[o] * th, P[o + 1] + N[o + 1] * th, P[o + 2] + N[o + 2] * th + dz).applyMatrix4(M); pos.set([v.x, v.y, v.z], i * 3);
      v.set(N[o], N[o + 1], N[o + 2]).applyMatrix3(n3).normalize(); nor.set([v.x, v.y, v.z], i * 3);
      bp.set([x0, y0, z0], i * 3); hw[i] = HS.mask ? HS.mask(x0, y0, z0, w) : w;
      const h = D.ph[p] / 255; si[i * 4] = BI.head; si[i * 4 + 1] = BI.neck; sw[i * 4] = h; sw[i * 4 + 1] = 1 - h;
    });
    for (let k = 0; k < nx; k++) {
      const i = n + k, o = k * 3;
      v.set(X.p[o], X.p[o + 1], X.p[o + 2]).applyMatrix4(M); pos.set([v.x, v.y, v.z], i * 3);
      v.set(X.n[o], X.n[o + 1], X.n[o + 2]).applyMatrix3(n3).normalize(); nor.set([v.x, v.y, v.z], i * 3);
      bp.set([X.b[o], X.b[o + 1], X.b[o + 2]], i * 3); hw[i] = X.h[k];
      si[i * 4] = BI.head; si[i * 4 + 1] = BI.neck; sw[i * 4] = X.wh[k]; sw[i * 4 + 1] = 1 - X.wh[k];
    }
    for (const t of X.t) tri.push(t + n);
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('bpos', new THREE.BufferAttribute(bp, 3));
    g.setAttribute('ahw', new THREE.BufferAttribute(hw, 1));   // (데모 고침: 예전엔 빠져 있어 셰이더가 0 으로 읽고 껍질 대부분을 깎아 버렸음)
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    g.setIndex(tri); g.boundingSphere = POSE_BALL; g.userData.src = fg;
    if (HGEO.has(key)) HGEO.get(key).dispose(); HGEO.set(key, g);
    while (HGEO.size > GEO_MAX) { const k = HGEO.keys().next().value, o = HGEO.get(k); HGEO.delete(k); o.dispose(); }
    return g;
  }

  // ---------- 재질 ----------
  // 피부: 감싸는 확산(빛이 살 속으로 번짐 — 빨강이 더 멀리) · 모공·잔주름 요철 · 부위별 색(볼·코·귀 붉음, 눈두덩, 입술, 수염 자리, 눈썹, 짧은 머리)
  const GLSL_NOISE = `
float ldH3(vec3 p){ p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float ldN3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(ldH3(i), ldH3(i + vec3(1,0,0)), f.x), mix(ldH3(i + vec3(0,1,0)), ldH3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(ldH3(i + vec3(0,0,1)), ldH3(i + vec3(1,0,1)), f.x), mix(ldH3(i + vec3(0,1,1)), ldH3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float ldG(float x, float s){ return exp(-x * x / (s * s)); }
vec3 ldPerturb(vec3 sp, vec3 sn, vec2 dH, float fd){ vec3 sx = dFdx(sp), sy = dFdy(sp); vec3 r1 = cross(sy, sn), r2 = cross(sn, sx); float det = dot(sx, r1) * fd;
  vec3 gr = sign(det) * (dH.x * r1 + dH.y * r2); return normalize(abs(det) * sn - gr); }
`;
  // 기본 머리 좌표(m, 머리 뼈 기준, +x 왼쪽 · +y 위 · +z 앞) 의 부위 — tools/human_bake.js 기준점과 렌더로 맞춘 값
  const SKIN_FRAG = `
  vec3 q = vBP; float ax = abs(q.x);
  // 부위 가중치
  float eyeR = ldG(length(vec2(ax - 0.0325, (q.y - 0.031) * 1.25)), 0.024) * step(0.05, q.z);
  float lipY = q.y + 0.031;
  float lipUp = smoothstep(0.0115, 0.0085, lipY) * smoothstep(-0.002, 0.0015, lipY);
  float lipLo = smoothstep(-0.0175, -0.0125, lipY) * smoothstep(0.0005, -0.002, lipY);
  float lipW = 0.0255 - 0.004 * smoothstep(0.0, 0.01, lipY) ;
  float lips = max(lipUp, lipLo) * smoothstep(lipW, lipW - 0.006, ax) * step(0.075, q.z);
  float cheek = ldG(length(vec2(ax - 0.045, q.y + 0.003)), 0.022) * step(0.02, q.z);
  float noseT = ldG(length(vec2(q.x, q.y + 0.003)), 0.014) * smoothstep(0.09, 0.11, q.z);
  float ear = smoothstep(0.066, 0.078, ax) * step(q.z, 0.03) * smoothstep(-0.05, -0.02, q.y) * smoothstep(0.07, 0.045, q.y);
  // 수염 자리 (턱·볼 아래·윗입술 위) — 입술은 빼고
  float jawBand = smoothstep(-0.005, -0.03, q.y) * smoothstep(-0.098, -0.082, q.y) * smoothstep(-0.02, 0.035, q.z) * smoothstep(0.035, 0.06, q.z + (q.y + 0.08) * 0.6);
  float mous = smoothstep(-0.008, -0.016, lipY - 0.0115) * smoothstep(-0.028, -0.016, lipY - 0.0115 - 0.02) * smoothstep(0.03, 0.02, ax) * step(0.08, q.z);
  float sideBurn = smoothstep(0.058, 0.066, ax) * smoothstep(0.035, 0.015, q.y) * smoothstep(-0.03, -0.005, q.y) * smoothstep(-0.02, 0.005, q.z);
  float beardZone = clamp(max(max(jawBand * (1.0 - smoothstep(0.035, 0.05, ax) * smoothstep(-0.03, -0.01, q.y)), mous), sideBurn), 0.0, 1.0) * (1.0 - lips);
  // 눈썹: 안쪽(x 1.4cm) → 바깥(6.2cm) 곡선, 굵기는 안쪽이 두껍게
  float bt = clamp((ax - 0.013) / 0.05, 0.0, 1.0);
  float browY = 0.0525 + 0.0072 * sin(bt * 2.6) - 0.0035 * bt * bt + uBrow.z;
  float browH = (0.0058 - 0.0026 * bt) * uBrow.y;
  float browM = smoothstep(browH, browH * 0.15, abs(q.y - browY)) * smoothstep(0.0115, 0.016, ax) * smoothstep(0.066, 0.058, ax) * step(0.055, q.z);
  float strand = ldN3(vec3(q.x * 650.0 + q.y * 300.0, q.y * 2600.0, q.z * 900.0));
  float brow = browM * smoothstep(0.55 - 0.5 * uBrow.x, 1.0 - 0.4 * uBrow.x, strand * 0.8 + 0.45 * browM);
  // 짧은 머리(두피에 그림): 머리선 위 (vHW — 정점마다 구운 머리선 무게) · 가장자리는 가닥 무늬로 흩어짐
  float hairN = ldN3(vec3(q.x * 900.0, q.y * 900.0, q.z * 900.0));
  float scalp = smoothstep(0.25, 0.75, vHW + (hairN - 0.5) * 0.5) * uHairOn;
  // 색
  vec3 sk = uSkin;
  float lum = dot(sk, vec3(0.3, 0.55, 0.15));
  float mott = ldN3(q * 160.0) * 0.6 + ldN3(q * 420.0) * 0.4;
  vec3 col = sk * (0.955 + 0.09 * mott);
  vec3 redT = vec3(1.04, 0.9, 0.89);
  col *= mix(vec3(1.0), redT, clamp(cheek * (0.3 + uBlush) + noseT * 0.4 + ear * 0.45, 0.0, 1.0) * (0.3 + 0.6 * lum));
  col *= mix(vec3(1.0), vec3(0.86, 0.82, 0.86), eyeR * 0.55);
  vec3 lipC = mix(sk * vec3(0.9, 0.7, 0.68), sk * vec3(0.76, 0.6, 0.62), smoothstep(0.55, 0.25, lum)) * (1.0 + 0.12 * uLip);
  col = mix(col, lipC, lips * 0.8);
  float stub = uBeard * beardZone;
  float dots = smoothstep(0.5, 0.8, ldN3(q * 2600.0)) * 0.6 + smoothstep(0.35, 0.75, ldN3(q * 700.0)) * 0.4;
  col = mix(col, col * vec3(0.8, 0.82, 0.86), clamp(stub * 0.55, 0.0, 1.0));
  col = mix(col, uHair * 1.1, clamp(stub * (uBeard > 0.6 ? 0.85 : 0.3) * dots, 0.0, 1.0));
  float frk = uFreck * smoothstep(0.7, 0.86, ldN3(q * 900.0)) * (cheek + noseT) ;
  col *= 1.0 - 0.22 * clamp(frk, 0.0, 1.0);
  col = mix(col, uBrowC, brow * 0.8);
  col = mix(col, uHair * (0.55 + 0.35 * hairN), min(1.0, scalp) * (uHairOn > 1.5 ? 0.96 : 0.62 + 0.3 * hairN));
  col *= mix(0.6, 1.0, vAO);
  ldRough = 0.52 - 0.1 * noseT - 0.06 * smoothstep(0.06, 0.08, q.y) * step(0.05, q.z) - 0.14 * lips + 0.25 * max(brow, scalp) + 0.08 * stub;
  // 요철: 모공(가까이서만) + 잔결
  float fw = length(fwidth(q)) * 1200.0;
  ldBump = (ldN3(q * 1300.0) - 0.5) * 0.6 * (1.0 - smoothstep(0.4, 1.2, fw)) + (mott - 0.5) * 0.5 + brow * 0.4 + scalp * hairN * 0.5;
  ldBump *= 0.00042;
  diffuseColor.rgb = col;
`;
  // 피부 빛: 감싸는 확산 (몸 04_body_real.js 도 같이 씀 — 얼굴과 몸이 같은 빛을 받게)
  let SKIN_LIGHTS = null;
  const skinLights = () => SKIN_LIGHTS || (SKIN_LIGHTS = THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += ( 1.0 - clearcoatDHR ) * irradiance * BRDF_Diffuse_Lambert( material.diffuseColor );',
    `{ float nl = dot( geometry.normal, directLight.direction ); vec3 w = vec3(0.42, 0.2, 0.14);
       vec3 wrapNL = clamp( ( vec3( nl ) + w ) / ( 1.0 + w ), 0.0, 1.0 ); wrapNL *= wrapNL * (3.0 - 2.0 * wrapNL) * 0.35 + 0.65;
       vec3 irr = wrapNL * directLight.color;
       #ifndef PHYSICALLY_CORRECT_LIGHTS
         irr *= PI;
       #endif
       reflectedLight.directDiffuse += irr * BRDF_Diffuse_Lambert( material.diffuseColor ); }`));
  function skinMaterial() {
    const env = typeof Models !== 'undefined' ? Models.env : null;
    const m = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0, envMap: env || null, envMapIntensity: 0.22 });
    m.skinning = true;
    const U = { uSkin: { value: new THREE.Color() }, uHair: { value: new THREE.Color() }, uBrowC: { value: new THREE.Color() }, uBrow: { value: new THREE.Vector3(0.5, 1, 0) },
      uBeard: { value: 0 }, uHairOn: { value: 1 }, uBlush: { value: 0 }, uFreck: { value: 0 }, uLip: { value: 0 } };
    m.userData.U = U;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U); sh.uniforms.uFogMax = Body.fogMax;
      sh.vertexShader = 'attribute vec3 bpos;\nattribute float aao;\nattribute float ahw;\nvarying vec3 vBP;\nvarying float vAO;\nvarying float vHW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBP = bpos; vAO = aao; vHW = ahw;');
      const lights = skinLights();
      sh.fragmentShader = 'uniform vec3 uSkin, uHair, uBrowC, uBrow; uniform float uBeard, uHairOn, uBlush, uFreck, uLip, uFogMax;\nvarying vec3 vBP;\nvarying float vAO;\nvarying float vHW;\n' + GLSL_NOISE + sh.fragmentShader
        .replace('#include <lights_physical_pars_fragment>', lights)
        .replace('#include <color_fragment>', 'float ldRough = 0.55; float ldBump = 0.0;\n{' + SKIN_FRAG + '}')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(ldRough, 0.2, 0.95);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = ldPerturb( -vViewPosition, normal, vec2( dFdx( ldBump ), dFdy( ldBump ) ) * 1.0, faceDirection );')
        .replace('#include <fog_fragment>', THREE.ShaderChunk.fog_fragment.replace('fogColor, fogFactor', 'fogColor, min( fogFactor, uFogMax )'));
    };
    m.customProgramCacheKey = () => 'ldskin1';
    return m;
  }
  // 머리카락: 정수리에서 퍼지는 가닥 무늬(색·요철) · 머리선 쪽은 가닥 사이로 비침(알파 자르기)
  function hairMaterial() {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0, alphaTest: 0.5 });
    m.skinning = true;
    const U = { uHair: { value: new THREE.Color() }, uCurl: { value: 0 } }; m.userData.U = U;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U); sh.uniforms.uFogMax = Body.fogMax;
      sh.vertexShader = 'attribute vec3 bpos;\nattribute float ahw;\nvarying vec3 vBP;\nvarying float vHW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBP = bpos; vHW = ahw;');
      sh.fragmentShader = 'uniform vec3 uHair; uniform float uFogMax, uCurl;\nvarying vec3 vBP;\nvarying float vHW;\n' + GLSL_NOISE + sh.fragmentShader
        .replace('#include <color_fragment>', `float hB = 0.0; {
          vec3 d = vBP - vec3(0.0, 0.118, -0.035); float lon = atan(d.x, d.z), r = length(d);
          float s1 = ldN3(vec3(lon * 26.0, r * 90.0, 0.5)), s2 = ldN3(vec3(lon * 95.0, r * 260.0, 3.0)), s3 = ldN3(vec3(lon * 260.0, r * 520.0, 7.0));
          float st = s1 * 0.35 + s2 * 0.4 + s3 * 0.25;
          if (uCurl > 0.5) { float c1 = ldN3(vBP * 420.0), c2 = ldN3(vBP * 1100.0 + 3.1); s2 = c1; s3 = c2; st = smoothstep(0.25, 0.75, c1) * 0.6 + c2 * 0.4; }   // 곱슬: 가닥 대신 작게 말린 덩이
          diffuseColor.rgb = uHair * (0.55 + 0.8 * st) * mix(0.7, 1.0, smoothstep(0.2, 0.8, vHW));
          float a = smoothstep(0.12, 0.42, vHW + (s2 - 0.5) * 0.35 + (s3 - 0.5) * 0.2);
          if (a < 0.5) discard;
          hB = (s2 * 0.6 + s3 * 0.4) * 0.0006; }`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = ldPerturb( -vViewPosition, normal, vec2( dFdx( hB ), dFdy( hB ) ), faceDirection );')
        .replace('#include <fog_fragment>', THREE.ShaderChunk.fog_fragment.replace('fogColor, fogFactor', 'fogColor, min( fogFactor, uFogMax )'));
    };
    m.customProgramCacheKey = () => 'ldhair1';
    return m;
  }
  // 속눈썹: 가닥 무늬 알파 (뿌리 진하고 끝 가늘게)
  function lashMaterial() {
    const m = new THREE.MeshStandardMaterial({ color: 0x120d0a, roughness: 0.7, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5 });
    m.skinning = true;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uFogMax = Body.fogMax;
      sh.vertexShader = 'varying vec2 vLU;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLU = uv;');
      sh.fragmentShader = 'uniform float uFogMax;\nvarying vec2 vLU;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>',
        `{ float s = fract(vLU.x * 46.0 + sin(vLU.x * 97.0) * 0.3); float w = mix(0.42, 0.08, vLU.y); float a = smoothstep(w, w * 0.4, abs(s - 0.5)) * smoothstep(1.0, 0.75, vLU.y) * smoothstep(0.0, 0.08, vLU.x) * smoothstep(1.0, 0.92, vLU.x);
           diffuseColor.a = a; if (a < 0.5) discard; }`)
        .replace('#include <fog_fragment>', THREE.ShaderChunk.fog_fragment.replace('fogColor, fogFactor', 'fogColor, min( fogFactor, uFogMax )'));
    };
    m.customProgramCacheKey = () => 'ldlash1';
    return m;
  }
  // 눈: 흰자(가장자리 붉은 기) · 홍채(방사 무늬 + 바깥 고리 어둡게) · 동공 · 젖은 각막 반사 · 위 눈꺼풀 그늘
  function eyeMaterial() {
    const env = typeof Models !== 'undefined' ? Models.env : null;
    const m = new THREE.MeshStandardMaterial({ roughness: 0.08, metalness: 0, envMap: env || null, envMapIntensity: 0.9 });
    m.skinning = true;
    const U = { uIris: { value: new THREE.Color() } }; m.userData.U = U;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U); sh.uniforms.uFogMax = Body.fogMax;
      sh.vertexShader = 'attribute vec3 bpos;\nvarying vec3 vBP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBP = bpos;');
      sh.fragmentShader = 'uniform vec3 uIris; uniform float uFogMax;\nvarying vec3 vBP;\n' + GLSL_NOISE + sh.fragmentShader.replace('#include <color_fragment>', `{
        vec3 d = normalize(vBP); float r = length(d.xy) * sign(d.z);
        float ang = atan(d.y, d.x);
        float fib = 0.75 + 0.25 * ldN3(vec3(ang * 9.0, r * 60.0, 0.0)) + 0.15 * sin(ang * 70.0 + r * 30.0);
        vec3 sclera = vec3(0.86, 0.83, 0.8) * mix(1.0, 0.9, smoothstep(0.55, 0.95, length(d.xy))) ;
        sclera = mix(sclera, vec3(0.8, 0.55, 0.52), 0.18 * smoothstep(0.75, 1.0, abs(d.x)) * ldN3(d * 40.0));
        float ir = 0.5;   // 홍채 반지름 (단위구 xy)
        float inIris = smoothstep(ir + 0.03, ir - 0.02, r) * step(0.0, d.z);
        vec3 iris = uIris * fib * mix(1.25, 0.55, smoothstep(ir * 0.55, ir, r));
        float pupil = smoothstep(0.19, 0.16, r) * step(0.0, d.z);
        vec3 c = mix(sclera, iris, inIris); c = mix(c, vec3(0.015), pupil);
        c *= mix(0.55, 1.0, smoothstep(0.75, 0.3, d.y));
        diffuseColor.rgb = c; }`)
        .replace('#include <fog_fragment>', THREE.ShaderChunk.fog_fragment.replace('fogColor, fogFactor', 'fogColor, min( fogFactor, uFogMax )'));
    };
    m.customProgramCacheKey = () => 'ldeye1';
    return m;
  }
  // 얼굴 하나의 재질 3개 (피부 · 속눈썹 · 눈) — 값만 다르고 셰이더는 같다
  const BEARD = { none: 0, stubble: 0.35, beard: 1 };
  const hairOn = (s) => (s === 'none' ? 0 : s === 'buzz' ? 1 : (HAIR[s] && HAIR[s].on) || 2);   // 두피 그림: 1 = 짧게 깎은 머리(살짝 비침) · 2 = 껍질 밑(진하게)
  // 재질은 얼굴마다 새로 (셰이더 프로그램은 customProgramCacheKey 로 함께 씀 · 값(uniform)만 다름)
  function materials(f, look) { const m = [skinMaterial(), lashMaterial(), eyeMaterial()]; set(m, f, look); return m; }
  function set(mats, f, look) {
    const U = mats[0].userData.U, hc = typeof look.hairColor === 'number' ? look.hairColor : 0x2a2019, fx = f.fx;
    U.uSkin.value.setHex(f.skin); U.uHair.value.setHex(hc);
    U.uBrowC.value.setHex(hc).multiplyScalar(0.85);
    U.uBrow.value.set(0.55 + (fx.browD || 0) / 220, (f.g ? 1.08 : 0.82) * (1 + (fx.browT || 0) / 250), 0);
    U.uBeard.value = f.g ? (BEARD[look.beard] || 0) : 0; U.uHairOn.value = hairOn(hairOf(look));
    U.uBlush.value = (fx.blush || 0) / 100 + (f.g ? 0 : 0.15); U.uFreck.value = Math.max(0, (fx.freck || 0) / 100); U.uLip.value = (fx.lipC || 0) / 100;
    mats[1].color.setHex(hc).multiplyScalar(0.55);
    mats[2].userData.U.uIris.value.setHex(f.eye);
  }

  // ---------- 캐릭터에 붙이기 ----------
  //  inst: Body.instance() 결과 { skel, hi, ... } · 반환 { mesh, update(look), dispose() } — mesh 는 hi 와 같은 부모에 넣는다
  // 처음 보는 얼굴은 한 프레임에 하나만 만든다 (한 번에 약 20ms) — 처음 보는 얼굴 여럿이 한꺼번에 가까이 와도 끊기지 않게.
  //  기다리는 캐릭터는 예전 머리로 있다가 tick() 이 차례로 켬 · 로비에서 쉬는 동안 봇 출발 얼굴을 미리 만들어 둠
  let spent = 0, warm = 0; const WAIT = new Set();
  const cached = (look) => { const f = resolve(look), k = shapeKey(f), s = hairOf(look); return GEO.has(k) && (!HAIR[s] || HGEO.has(k + '#' + s)) && CAPS.has(k + '#' + s); };
  const busy = (look) => spent > 0 && !cached(look);
  function later(r) { WAIT.add(r); }
  function tick(lobby) {
    spent = 0; if (!D) return;
    for (const r of WAIT) { WAIT.delete(r); r.applyFace(); if (spent) return; }
    if (lobby && warm < BOTS.length) { const L = Body.makeLook(null, BOTS[warm++]), f = resolve(L); geometry(f); hairGeometry(f, hairOf(L)); capFit(L); }
  }
  function make(inst, look) {
    if (!D) return null;
    if (!cached(look)) spent++;
    const f = resolve(look), g = geometry(f), mats = materials(f, look);
    const m = new THREE.SkinnedMesh(g, mats); m.bind(inst.skel, new THREE.Matrix4()); m.castShadow = true; m.receiveShadow = false; m.name = 'face';
    const hs = hairOf(look), hg = hairGeometry(f, hs); let h = null;
    if (hg) {
      const hm = hairMaterial(); hm.userData.U.uHair.value.setHex(typeof look.hairColor === 'number' ? look.hairColor : 0x2a2019); hm.userData.U.uCurl.value = HAIR[hs].curl ? 1 : 0;
      h = new THREE.SkinnedMesh(hg, hm); h.bind(inst.skel, new THREE.Matrix4()); h.castShadow = true; h.receiveShadow = false; h.name = 'hair'; m.add(h);
    }
    // 모자·헬멧을 쓰면 묶은 머리 뭉치를 넣음 (capHair) · 장비 맞춤은 capFit
    let capped = false;
    const capHair = (on) => { on = !!on; if (on === capped || !h || !capDiff(HAIR[hs])) { capped = on; return; } capped = on; h.geometry = hairGeometry(f, hs, on); };   // 묶은 뭉치는 빼고 높은 머리는 눌림
    return { mesh: m, key: shapeKey(f), capHair, cap: capFit(look) };
  }
  // 몸 지오메트리에서 머리(+머리카락·수염)를 뺀 판 — 속성은 공유, 색인만 따로 (04_body.js geometry 가 headI 를 적어 둠)
  const HEADLESS = new WeakMap();
  // 사실 몸(04_body_real.js)이 붙으면 목 띠(치마)는 뺌 — 몸이 목 끝 고리에 바로 꿰매짐 · 재질 묶음(피부 · 속눈썹 · 눈)은 그대로
  const NOSKIRT = new WeakMap();
  function noSkirt(g) {
    let h = NOSKIRT.get(g); if (h) return h;
    const n0 = D.nSkin, nk = g.groups[0].count - n0, I = g.index.array, idx = new (I.constructor)(I.length - nk);
    idx.set(I.subarray(0, n0)); idx.set(I.subarray(n0 + nk), n0);
    h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]);
    h.setIndex(new THREE.BufferAttribute(idx, 1)); h.addGroup(0, n0, 0); h.addGroup(n0, D.nLash, 1); h.addGroup(n0 + D.nLash, idx.length - n0 - D.nLash, 2);
    h.boundingSphere = g.boundingSphere; h.userData = g.userData; NOSKIRT.set(g, h); return h;
  }
  function headless(g) {
    let h = HEADLESS.get(g); if (h) return h;
    const n = g.userData.headI; if (!n) return g;
    h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]);
    h.setIndex(new THREE.BufferAttribute(g.index.array.subarray(n), 1)); h.boundingSphere = g.boundingSphere; h.boundingBox = g.boundingBox; h.userData = g.userData;
    HEADLESS.set(g, h); return h;
  }
  let on = true;   // 끄면 모든 캐릭터가 예전 머리 (성능 비교 · 문제가 생겼을 때)
  return { get on() { return on; }, set on(v) { on = !!v; }, busy, later, tick, assets: ASSET, kit: { NOISE: GLSL_NOISE, lights: skinLights }, REGIONS, SKIN, EYE, FEAT, PAINT, GROUPS, FKEYS, PRESETS, HAIRC, HAIR_IDS, HAIR_NAMES, LEGACY_HAIR, hairOf, botBodies: () => BOTS, norm, resolve, load, onReady, get ready() { return !!D; }, get data() { return D; }, geometry, materials, set, make, headless, noSkirt, shapeKey, FIT };
})();
