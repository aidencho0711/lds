// ============================================================
// 05_models_gskin_icbm.js — v31 중화기 상자 EXCLUSIVE 「LAST DAWN」 핵미사일 박격포 스킨 (자체 디자인 · 모양만 — 박격포 성능은 그대로)
//  · 몸체 무늬(PAT2 icbm): 검은 강철 발사관 — 판 이음매·리벳 · 노랑/검정 경고 띠 · 방사능 표지 · 관을 따라 흐르는 초록 반응로 선과 붉은 경고등(빛 45)
//    무늬는 관 방향(약 45°)으로 기울여 그림 → 옆에서 보면 선이 관을 따라, 경고 띠는 관을 감음
//  · 부속품(관 방향에 맞춰 직접 지음 — 05_models_gparts.js 의 레이 자리 찾기는 눕힌 총에 맞춘 것이라 들린 관에 맞지 않음)
//    발사 통(관을 감싼 굵은 통 + 테 + 경고 띠) · 초록 연료봉 셋과 죔쇠 · 포구 왕관(경고 띠 · 초록 테 · 날개) · 꼬리 날개 넷
//    회전 경고등(붉은 덮개 속 반사판이 돌며 번쩍) · 무장 표시등 다섯(꺼내면 하나씩 붉게 → 모두 초록 ARMED · 쏘면 붉게 깜빡)
//    발사 받침대(받침판 위 경고 무늬 판 · 초록 고리 · 방사능 표지) · 받침 다리 둘(유압 피스톤)
//  · 각인: LAST DAWN 경고판(양옆, 관 방향) · 방사능 표지 판 · 쏘면 포구 섬광·초록 불티 (세상 쪽 발사 효과·소리는 06_combat_lob_icbm.js)
//  · 기준점(05_models_guns5.js 박격포 meta): tipPos = 포구(관 축 위) · forePos = 관 가운데쯤 앞손 → 관 방향 D, 관 길이 ≈ 2.05 × |tip − fore|
//    관 반지름·받침판 높이·크기는 몸체에 레이를 쏘아 잼 (모델이 바뀌어도 따라감 · 몸체 지오메트리마다 한 번)
// ============================================================
GSKINS.hv_mortar_icbm = { gun: 'mortar', box: 'hv', rar: 8, no: 'H1', name: 'LAST DAWN', pat: 'icbm', pal: ['#121417', '#262a30', '#f2b81c', '#0a0b0c', '#62e82e', '#9aa2aa'], sc: 3.2, env: 0.95, texS: 512,
  body: { p: 1, mr: [0.62, 0.4] }, furn: { c: 0x15171a, mr: [0.3, 0.6] }, steel: { c: 0x23272c, mr: [0.72, 0.5] },
  glow: { pat: 'icbm', c: 0x7dff3a, k: 2.4, anim: 45 }, glowMask: [1, 0, 0],
  fx: { kind: 'icbm', c: 0x8dff3a, c2: 0xffe27a, tr: 0xa6ff5a, pal: [0x8dff3a, 0xffe27a, 0xff7a2a, 0xffffff], shot: 'nuke', hit: 'chaos' },
  parts: 'icbm', en: 0x6cff2a, enK: 2.2, enAnim: 2,
  desc: '검은 강철 발사관에 관을 따라 초록 반응로 빛이 흐르고 붉은 경고등이 깜빡임 · 발사 통·연료봉·회전 경고등·무장 표시등·발사 받침대 · 꺼내면 표시등이 하나씩 켜지며 ARMED · 쏘면 핵미사일이 연기 기둥을 끌고 솟았다가 경보음과 함께 떨어짐 · 터지면 하늘이 하얗게 → 땅을 휩쓰는 충격파와 거대한 버섯구름 · 처치하면 몸이 빛나는 재로 흩어짐',
  lore: '하늘에 두 번째 태양이 뜨는 날.' };

const IcbmSkin = (() => {
  const HP = Math.PI / 2;
  const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _r = new THREE.Vector3();
  const ray = new THREE.Raycaster();
  const cvs = (S, H = S) => { const c = document.createElement('canvas'); c.width = S; c.height = H; return c; };
  // 방사능 표지 (바탕 원 + 세 날개 + 가운데 점)
  function tref(c, x, y, R, bg, fg) {
    c.fillStyle = bg; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill(); c.fillStyle = fg; c.beginPath(); c.arc(x, y, R * 0.17, 0, TAU); c.fill();
    for (let i = 0; i < 3; i++) { const a0 = -HP + i * TAU / 3 - Math.PI / 6, a1 = a0 + Math.PI / 3; c.beginPath(); c.arc(x, y, R * 0.84, a0, a1); c.arc(x, y, R * 0.27, a1, a0, true); c.closePath(); c.fill(); }
  }
  // ---------- 무늬 + 빛 지도 ----------
  //  관 방향 좌표 (s 관을 따라 · n 관을 감아) 로 그림: 캔버스를 -45° 돌린 틀 · 주기 P = S/√2 (s·n 모두) 이면 이음매 없이 이어짐
  GunSkin.PAT2.icbm = (S, pal, rng) => {
    const a = cvs(S), g = cvs(S), c = a.getContext('2d'), gc = g.getContext('2d'), lw = S / 256, P = S / Math.SQRT2;
    const W9 = (fn) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) fn(i * S, j * S); };
    const rot = (ctx, fn) => { for (let i = -2; i <= 1; i++) for (let j = -2; j <= 1; j++) { ctx.save(); ctx.translate(S / 2, S / 2); ctx.rotate(-Math.PI / 4); ctx.translate(i * P, j * P); fn(ctx); ctx.restore(); } };
    // 바탕: 검은 강철 얼룩 + 관 방향 쓸린 자국
    c.fillStyle = pal[0]; c.fillRect(0, 0, S, S);
    for (let i = 0; i < 160; i++) { const x = rng() * S, y = rng() * S, r = S * (0.03 + rng() * 0.09), al = 0.12 + rng() * 0.22, col = rng() < 0.7 ? pal[1] : '#07080a'; W9((dx, dy) => { const gr = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = al; c.fillStyle = gr; c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); }); }
    c.globalAlpha = 1; gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
    rot(c, (x) => { for (let i = 0; i < 70; i++) { const s0 = rng() * P, n0 = rng() * P; x.strokeStyle = rng() < 0.5 ? 'rgba(160,170,180,0.07)' : 'rgba(0,0,0,0.12)'; x.lineWidth = lw * (0.5 + rng()); x.beginPath(); x.moveTo(s0, n0); x.lineTo(s0 + P * (0.05 + rng() * 0.2), n0); x.stroke(); } });
    // 판 이음매(관을 감는 고리) + 리벳 · 관을 따라가는 이음매 하나
    rot(c, (x) => {
      for (const [s0, w] of [[0, 1.6], [0.5 * P, 1]]) { x.fillStyle = 'rgba(0,0,0,0.7)'; x.fillRect(s0 - lw * w, 0, lw * 2 * w, P); x.fillStyle = 'rgba(190,200,210,0.16)'; x.fillRect(s0 + lw * w, 0, lw * 0.8, P); }
      for (let k = 0; k < 10; k++) for (const s0 of [-5 * lw, 5 * lw]) { const n0 = (k + 0.5) * P / 10; x.fillStyle = 'rgba(0,0,0,0.6)'; x.beginPath(); x.arc(s0 + lw * 0.4, n0 + lw * 0.5, 1.9 * lw, 0, TAU); x.fill(); x.fillStyle = pal[5]; x.beginPath(); x.arc(s0, n0, 1.5 * lw, 0, TAU); x.fill(); }
      x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(0, P * 0.97, P, lw * 1.6);
    });
    // 노랑·검정 경고 띠 (관을 감음)
    rot(c, (x) => {
      const s0 = P * 0.6, bw = P * 0.13, st = P / 14;
      x.save(); x.beginPath(); x.rect(s0, 0, bw, P); x.clip(); x.fillStyle = pal[3]; x.fillRect(s0, 0, bw, P); x.fillStyle = pal[2];
      for (let k = -1; k < 15; k++) { const n0 = k * st; x.beginPath(); x.moveTo(s0, n0); x.lineTo(s0 + bw, n0 + bw * 0.8); x.lineTo(s0 + bw, n0 + bw * 0.8 + st * 0.5); x.lineTo(s0, n0 + st * 0.5); x.closePath(); x.fill(); }
      x.fillStyle = 'rgba(20,16,6,0.3)'; for (let i = 0; i < 40; i++) x.fillRect(s0 + rng() * bw, rng() * P, lw * (1 + rng() * 3), lw * (1 + rng() * 2));
      x.restore(); x.fillStyle = 'rgba(0,0,0,0.6)'; x.fillRect(s0 - lw * 1.4, 0, lw * 1.4, P); x.fillRect(s0 + bw, 0, lw * 1.4, P);
    });
    // 초록 반응로 선: 관을 따라 (경고 띠에서 끊김) · 중간에 계단처럼 꺾임 · 마디마다 빛 구슬
    const LINES = [[0.2, 0.07], [0.7, -0.06]], seg = (n0, dn) => [[0, n0], [0.28, n0], [0.34, n0 + dn], [0.57, n0 + dn], null, [0.76, n0 + dn], [0.82, n0], [1.0, n0]];
    const path = (x, n0, dn) => { let first = true; x.beginPath(); for (const q of seg(n0, dn)) { if (!q) { first = true; continue; } const [s, n] = q; if (first) { x.moveTo(s * P, n * P); first = false; } else x.lineTo(s * P, n * P); } x.stroke(); };
    for (const [n0, dn] of LINES) {
      rot(c, (x) => { x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#040504'; x.lineWidth = lw * 6; path(x, n0, dn); x.strokeStyle = pal[4]; x.lineWidth = lw * 1.8; path(x, n0, dn); });
      rot(gc, (x) => { x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = 'rgba(255,0,0,0.35)'; x.lineWidth = lw * 5; path(x, n0, dn); x.strokeStyle = '#ff0000'; x.lineWidth = lw * 1.8; path(x, n0, dn); });
      for (const [s, n] of [[0.28, n0], [0.57, n0 + dn], [0.76, n0 + dn]]) {
        rot(c, (x) => { x.fillStyle = '#040504'; x.beginPath(); x.arc(s * P, n * P, lw * 4.2, 0, TAU); x.fill(); x.fillStyle = pal[4]; x.beginPath(); x.arc(s * P, n * P, lw * 2.6, 0, TAU); x.fill(); });
        rot(gc, (x) => { x.fillStyle = '#ff0000'; x.beginPath(); x.arc(s * P, n * P, lw * 2.8, 0, TAU); x.fill(); });
      }
    }
    // 붉은 경고등 (빛 지도 G)
    for (const [s, n] of [[0.45, 0.45], [0.45, 0.95], [0.9, 0.33]]) {
      rot(c, (x) => { x.fillStyle = '#050505'; x.fillRect(s * P - lw * 4, n * P - lw * 3, lw * 8, lw * 6); x.fillStyle = '#6a0c06'; x.fillRect(s * P - lw * 2.8, n * P - lw * 1.8, lw * 5.6, lw * 3.6); });
      rot(gc, (x) => { x.fillStyle = '#00ff00'; x.fillRect(s * P - lw * 2.8, n * P - lw * 1.8, lw * 5.6, lw * 3.6); });
    }
    // 방사능 표지 · 작은 글씨
    rot(c, (x) => {
      for (const [s, n, R] of [[0.15, 0.45, 0.065], [0.88, 0.95, 0.05]]) { x.save(); x.translate(s * P, n * P); x.rotate(HP); tref(x, 0, 0, R * P, pal[2], pal[3]); x.strokeStyle = pal[3]; x.lineWidth = lw * 1.2; x.beginPath(); x.arc(0, 0, R * P, 0, TAU); x.stroke(); x.restore(); }
      x.font = `800 ${Math.round(P * 0.05)}px "Saira Condensed","Arial Narrow",Arial,sans-serif`; x.textBaseline = 'middle'; x.fillStyle = 'rgba(220,226,232,0.55)';
      x.fillText('LD-00 · DAWN', P * 0.36, P * 0.83); x.fillText('☢ 위험', P * 0.04, P * 0.6);
    });
    return { alb: a, glow: g };
  };

  // ---------- 부속품 지오메트리: position · normal · color · kd (05_models_gparts.js 의 Geo 와 같은 꼴 · kd 4 크롬은 색을 따로 주지 않으면 어두운 은색) ----------
  function Geo() {
    const L = [];
    const B = {
      add(geo, kd, m4, dark = kd === 4 ? 0x8c9298 : false) { const g = geo.index ? geo.toNonIndexed() : geo.clone(); geo.dispose(); g.applyMatrix4(m4); L.push({ g, kd, dark }); return B; },
      done() {
        let n = 0; for (const e of L) n += e.g.attributes.position.count;
        const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), kd = new Float32Array(n); let o = 0;
        for (const e of L) {
          const c = e.g.attributes.position.count; pos.set(e.g.attributes.position.array, o * 3); nor.set(e.g.attributes.normal.array, o * 3);
          if (typeof e.dark === 'number') { const cc = new THREE.Color(e.dark); for (let i = o; i < o + c; i++) { col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b; } } else col.fill(e.dark === true ? 0.07 : 1, o * 3, (o + c) * 3);
          kd.fill(e.kd, o, o + c); o += c; e.g.dispose();
        }
        const out = new THREE.BufferGeometry();
        out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.setAttribute('kd', new THREE.BufferAttribute(kd, 1));
        out.computeBoundingSphere(); out.computeBoundingBox(); return out;
      },
    };
    return B;
  }
  const CY = (rt, rb, h, s = 12, open = false, t0 = 0, tl = TAU) => new THREE.CylinderGeometry(rt, rb, h, s, 1, open, t0, tl);
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const TO = (R, r, rs = 6, ts = 24) => new THREE.TorusGeometry(R, r, rs, ts);
  const YEL = 0xf2b81c, BLK = 0x0c0d0e, RED = 0xb8180e;

  // ---------- 관 틀 (총 모델마다 한 번 — 몸체 지오메트리가 같으면 같은 값) ----------
  const FR = {};
  function hitL(g, meshes, o, d, far = 1) {
    _o.copy(o); g.localToWorld(_o); _d.copy(d).transformDirection(g.matrixWorld); ray.set(_o, _d); ray.far = far;
    const h = ray.intersectObjects(meshes, false)[0]; return h ? g.worldToLocal(h.point.clone()) : null;
  }
  function frame(g) {
    const m = g.userData.meta, body = g.children[0]; if (!m || !m.tipPos || !body) return null;
    const key = body.children.map((o) => (o.geometry ? o.geometry.uuid : '')).join('|'); if (FR[key]) return FR[key];
    const T = new THREE.Vector3().fromArray(m.tipPos), Fp = new THREE.Vector3().fromArray(m.forePos || m.loadPort || [0, 0, 0]);
    const D = T.clone().sub(Fp); D.x = 0; if (D.lengthSq() < 1e-4) D.set(0, Math.sin(0.8), Math.cos(0.8)); D.normalize();
    const X = new THREE.Vector3(1, 0, 0), U = new THREE.Vector3().crossVectors(D, X).normalize(), L = clamp(Math.hypot(T.y - Fp.y, T.z - Fp.z) * 2.05, 0.4, 0.9);
    g.updateMatrixWorld(true); const meshes = []; body.traverse((o) => { if (o.isMesh) meshes.push(o); });
    const at = (s) => T.clone().addScaledVector(D, s - L);   // 관 축 위 (s = 0 꼬리 · L 포구)
    // 반지름: 관 옆에서 축 쪽으로 (여러 자리 중 큰 값)
    let r = 0; for (const f of [0.35, 0.55, 0.75, 0.92]) for (const sx of [1, -1]) { const c = at(L * f), h = hitL(g, meshes, _r.copy(c).addScaledVector(X, sx * 0.3), _s.set(-sx, 0, 0)); if (h) { const d = Math.abs(h.x - c.x); if (d < 0.08) r = Math.max(r, d); } }
    if (r < 0.015) r = 0.036;
    // 받침판 윗면 · 크기: 관 꼬리 밑으로 레이
    const foot = at(0); let yTop = -1e9, zc = foot.z;
    for (const x of [0.045, -0.045, 0.07, -0.07]) { const h = hitL(g, meshes, _r.set(x, foot.y + 0.4, zc), _s.set(0, -1, 0), 1.2); if (h && h.y < foot.y - 0.02 && h.y > yTop) yTop = h.y; }
    let hx = 0.08, z0 = 0.06, z1 = 0.06;
    if (yTop > -1e8) {
      const on = (x, z) => { const h = hitL(g, meshes, _r.set(x, yTop + 0.3, z), _s.set(0, -1, 0), 0.35); return h && Math.abs(h.y - yTop) < 0.006; };
      hx = 0; for (let x = 0.03; x <= 0.2; x += 0.01) if (on(x, zc) && on(-x, zc)) hx = x; else if (x > 0.05) break;
      z0 = z1 = 0; for (let z = 0.02; z <= 0.2; z += 0.01) { if (on(0.05, zc + z)) z1 = z; if (on(0.05, zc - z)) z0 = z; }
      if (hx < 0.04) hx = 0.06; if (z1 < 0.03) z1 = 0.05; if (z0 < 0.03) z0 = 0.05;
    } else yTop = foot.y - 0.1;
    const R = new THREE.Matrix4().makeBasis(X, U, D), qR = new THREE.Quaternion().setFromRotationMatrix(R);
    return (FR[key] = { T, D, X, U, L, r, rs: r + 0.012, at, yTop, pad: { x: hx * 0.92, z0: z0 * 0.92, z1: z1 * 0.92, c: new THREE.Vector3(0, yTop, zc + (z1 - z0) * 0.46) }, R, qR, key: [r.toFixed(3), L.toFixed(3), D.y.toFixed(3), hx.toFixed(2), z0.toFixed(2), z1.toFixed(2)].join(',') });
  }

  // ---------- 부속품 짓기 ----------
  //  관 틀 조각 = R × (위치·회전·크기) — 부속품 묶음(outer)은 기준점에 두고 돌리지 않음 → 스킨 무늬(물체 공간 vOP)가 몸체와 같은 방향으로 기울어 이어짐
  function tubeM(F, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { _e.set(rx, ry, rz); _q.setFromEuler(_e); return _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz)).premultiply(F.R); }
  const gunM = (x, y, z, rx = 0, ry = 0, rz = 0) => { _e.set(rx, ry, rz); _q.setFromEuler(_e); return _m.compose(_p.set(x, y, z), _q, _s.set(1, 1, 1)); };
  // a → b 를 잇는 막대 (총 공간)
  const rodM = (a, b, len) => { _d.copy(b).sub(a); const l = _d.length(); _q.setFromUnitVectors(_s.set(0, 1, 0), _d.divideScalar(l)); return { m: _m.compose(_p.copy(a).add(b).multiplyScalar(0.5), _q, _r.set(1, len === undefined ? 1 : len, 1)), l }; };
  // 관을 감는 노랑·검정 띠 (조각 n 개)
  function band(B, F, R0, z, w, n, kd = 5) { for (let k = 0; k < n; k++) B.add(CY(R0, R0, w, 3, true, k * TAU / n, TAU / n), kd, tubeM(F, 0, 0, z, HP), k % 2 ? YEL : BLK); }
  const PART = {
    // 발사 통: 관을 감싼 굵은 통(몸체 무늬·빛) + 양 끝 테 + 가운데 경고 띠 + 연료봉 셋과 죔쇠
    sleeve(B, F) {
      const rs = F.rs, len = F.L * 0.42;
      B.add(CY(rs, rs, len, 28, true), 2, tubeM(F, 0, 0, 0, HP));
      for (const z of [-len / 2, len / 2]) { B.add(CY(rs + 0.006, rs + 0.006, 0.012, 28), 3, tubeM(F, 0, 0, z, HP)); B.add(TO(rs + 0.006, 0.0016, 4, 28), 4, tubeM(F, 0, 0, z + (z > 0 ? 0.006 : -0.006))); }
      band(B, F, rs + 0.0012, -len * 0.2, 0.026, 14);
      for (const ph of [Math.PI / 6, Math.PI * 5 / 6, Math.PI * 1.5]) {
        const c = Math.cos(ph), s = Math.sin(ph), q = rs + 0.0048;
        B.add(CY(0.0042, 0.0042, len * 0.86, 8), 7, tubeM(F, c * q, s * q, 0, HP));
        for (const z of [-len * 0.43, len * 0.43]) B.add(CY(0.0062, 0.0062, 0.01, 8), 3, tubeM(F, c * q, s * q, z, HP));
        for (const z of [-0.3, 0, 0.3]) B.add(BX(0.015, 0.007, 0.011), 3, tubeM(F, c * (rs + 0.0035), s * (rs + 0.0035), z * len, 0, 0, ph - HP));
      }
    },
    // 포구 왕관: 굵은 테(구멍은 열어 둠) + 경고 띠 + 초록 테 + 앞으로 뻗은 날개 넷 (노란 끝)
    crown(B, F) {
      const r = F.r, R1 = r + 0.012;
      B.add(CY(R1, R1, 0.05, 28, true), 3, tubeM(F, 0, 0, 0, HP));
      for (const z of [-0.025, 0.025]) B.add(new THREE.RingGeometry(r - 0.002, R1, 28, 1), 3, tubeM(F, 0, 0, z, 0, z > 0 ? 0 : Math.PI, 0));
      band(B, F, R1 + 0.0012, -0.006, 0.026, 16);
      B.add(TO(r + 0.0015, 0.0026, 6, 28), 7, tubeM(F, 0, 0, 0.026));
      for (let k = 0; k < 4; k++) { const ph = Math.PI / 4 + k * HP, c = Math.cos(ph), s = Math.sin(ph); B.add(BX(0.003, 0.011, 0.046), 3, tubeM(F, c * (R1 + 0.005), s * (R1 + 0.005), 0.002, 0, 0, ph - HP)); B.add(BX(0.0034, 0.0115, 0.008), 5, tubeM(F, c * (R1 + 0.005), s * (R1 + 0.005), 0.022, 0, 0, ph - HP), YEL); }
    },
    // 꼬리 날개 넷 (X 자) + 꼬리 테
    fins(B, F) {
      const r = F.r, sh = new THREE.Shape(); sh.moveTo(-0.035, 0); sh.lineTo(0.075, 0); sh.lineTo(0.005, 0.044); sh.lineTo(-0.045, 0.044); sh.closePath();
      const tip = new THREE.Shape(); tip.moveTo(-0.045, 0.034); tip.lineTo(0.0115, 0.034); tip.lineTo(0.005, 0.0445); tip.lineTo(-0.0455, 0.0445); tip.closePath();
      for (let k = 0; k < 4; k++) {
        const ph = Math.PI / 4 + k * HP, rad = _o.set(Math.cos(ph), Math.sin(ph), 0), tan = _d.set(-Math.sin(ph), Math.cos(ph), 0);
        const mk = (shape, th) => { const g = new THREE.ExtrudeGeometry(shape, { depth: th, bevelEnabled: false }); g.translate(0, 0, -th / 2); return g; };
        const M = new THREE.Matrix4().makeBasis(_r.set(0, 0, 1), rad, tan).setPosition(rad.x * (r - 0.003), rad.y * (r - 0.003), 0).premultiply(F.R);
        B.add(mk(sh, 0.004), 3, M); B.add(mk(tip, 0.0046), 5, M, YEL);
      }
      B.add(TO(r + 0.003, 0.0035, 6, 28), 3, tubeM(F, 0, 0, -0.03)); band(B, F, r + 0.0008, 0.02, 0.014, 12);
    },
    // 회전 경고등 받침 · 덮개 틀 (붉은 덮개·반사판·빛은 따로 — beacon())
    beacon(B, F) {
      const y0 = F.rs;
      B.add(CY(0.011, 0.0135, 0.012, 14), 3, tubeM(F, 0, y0 + 0.004, 0));
      for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * HP; B.add(BX(0.0024, 0.028, 0.0024), 3, tubeM(F, Math.cos(a) * 0.0098, y0 + 0.024, Math.sin(a) * 0.0098)); }
      B.add(CY(0.0108, 0.0108, 0.0045, 14), 3, tubeM(F, 0, y0 + 0.0395, 0)); B.add(CY(0.003, 0.004, 0.006, 8), 4, tubeM(F, 0, y0 + 0.044, 0));
    },
    // 무장 표시등 판 (오른쪽 -X) — 등 다섯은 따로 (armLights())
    panel(B, F) {
      const x = -(F.rs + 0.004);
      B.add(BX(0.008, 0.03, 0.066), 3, tubeM(F, x, 0, 0)); B.add(BX(0.0085, 0.026, 0.054), 5, tubeM(F, x - 0.0004, 0, 0), BLK);
      for (const z of [-0.0295, 0.0295]) for (const y of [-0.0115, 0.0115]) B.add(CY(0.002, 0.002, 0.002, 6), 4, tubeM(F, x - 0.0045, y, z, 0, 0, HP));
      for (const z of [-0.0275, 0.0275]) B.add(BX(0.0087, 0.026, 0.0016), 5, tubeM(F, x - 0.0005, 0, z), YEL);
    },
    // 발사 받침대: 받침판 위 경고 무늬 판 · 둘레 노랑/검정 테 · 관 발치의 초록 고리 · 모서리 볼트 (총 공간 방향)
    pad(B, F) {
      const P = F.pad, w = P.x * 2, d = P.z0 + P.z1, cz = 0, foot = F.at(0);
      B.add(BX(w, 0.005, d), 3, gunM(0, 0.0025, cz));
      const seg = (x0, z0, x1, z1, n) => { for (let k = 0; k < n; k++) { const u0 = k / n, u1 = (k + 1) / n, xa = lerp(x0, x1, u0), xb = lerp(x0, x1, u1), za = lerp(z0, z1, u0), zb = lerp(z0, z1, u1); B.add(BX(Math.max(0.008, Math.abs(xb - xa)), 0.0018, Math.max(0.008, Math.abs(zb - za))), 5, gunM((xa + xb) / 2, 0.0055, cz + (za + zb) / 2), k % 2 ? YEL : BLK); } };
      const hw = w / 2 - 0.004, hd = d / 2 - 0.004;
      seg(-hw, -hd, hw, -hd, 10); seg(-hw, hd, hw, hd, 10); seg(-hw, -hd + 0.008, -hw, hd - 0.008, 8); seg(hw, -hd + 0.008, hw, hd - 0.008, 8);
      B.add(TO(F.r + 0.024, 0.0026, 6, 32), 7, gunM(0, 0.0065, foot.z - P.c.z, HP));
      B.add(TO(F.r + 0.034, 0.0014, 4, 32), 4, gunM(0, 0.006, foot.z - P.c.z, HP));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.add(CY(0.0055, 0.0055, 0.004, 6), 4, gunM(sx * (hw - 0.012), 0.0065, cz + sz * (hd - 0.012)));
    },
    // 받침 다리 둘(유압 피스톤) + 관을 무는 고리 (총 공간 · 기준점 = 받침대 가운데)
    cradle(B, F) {
      const P = F.pad, sC = F.L * 0.4, C = F.at(sC).sub(P.c), rs = F.rs;
      B.add(CY(rs + 0.006, rs + 0.006, 0.016, 28, true), 3, _m.copy(tubeM(F, 0, 0, 0, HP)).setPosition(C));
      for (const z of [-0.008, 0.008]) B.add(TO(rs + 0.006, 0.0018, 4, 28), 4, _m.copy(tubeM(F, 0, 0, z)).setPosition(_p.copy(C).addScaledVector(F.D, z)));
      const hw = P.x - 0.016, zf = (P.z0 + P.z1) / 2 - 0.018;
      for (const sx of [-1, 1]) {
        const a = new THREE.Vector3(sx * hw, 0.008, zf), b = C.clone().addScaledVector(F.X, sx * (rs + 0.006)).addScaledVector(F.U, -0.006), mid = a.clone().lerp(b, 0.56);
        { const { m } = rodM(a, mid); B.add(CY(0.0072, 0.0072, a.distanceTo(mid), 10), 2, m); }
        { const { m } = rodM(mid, b); B.add(CY(0.0036, 0.0036, mid.distanceTo(b), 8), 4, m); }
        B.add(new THREE.SphereGeometry(0.0085, 10, 6), 3, gunM(a.x, a.y, a.z)); B.add(new THREE.SphereGeometry(0.006, 8, 6), 3, gunM(b.x, b.y, b.z));
        { const { m } = rodM(mid.clone().addScaledVector(_o.copy(b).sub(a).normalize(), -0.004), mid.clone().addScaledVector(_o, 0.004)); B.add(CY(0.0084, 0.0084, 0.008, 10), 5, m, YEL); }
      }
    },
  };
  const GEO = {};
  function geoOf(name, F) { const k = name + '|' + F.key; if (!GEO[k]) { const B = Geo(); PART[name](B, F); GEO[k] = B.done(); } return GEO[k]; }

  // ---------- 따로 그리는 조각 재질 (한 번 만들어 모든 총이 같이 씀) ----------
  let MAT = null, LG = null;
  function mats() {
    if (MAT) return MAT;
    const bm = (color, o = {}) => new THREE.MeshBasicMaterial(Object.assign({ color }, o));
    const tex = (key, W, H, fn) => { const c = cvs(W, H); fn(c.getContext('2d'), W, H); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
    const trefT = tex('tref', 128, 128, (g, W) => { g.fillStyle = '#0c0d0e'; g.beginPath(); g.arc(W / 2, W / 2, W * 0.49, 0, TAU); g.fill(); tref(g, W / 2, W / 2, W * 0.42, '#f2b81c', '#0c0d0e'); });
    const padT = tex('padtref', 256, 256, (g, W) => {
      g.translate(W / 2, W / 2); g.fillStyle = 'rgba(12,13,14,0.85)'; g.beginPath(); g.arc(0, 0, W * 0.48, 0, TAU); g.fill();
      g.strokeStyle = '#f2b81c'; g.lineWidth = W * 0.02; g.beginPath(); g.arc(0, 0, W * 0.45, 0, TAU); g.stroke();
      tref(g, 0, 0, W * 0.34, '#f2b81c', '#0c0d0e'); g.font = `800 ${W * 0.07}px "Saira Condensed","Arial Narrow",Arial,sans-serif`; g.textAlign = 'center'; g.fillStyle = '#f2b81c';
      for (let i = 0; i < 2; i++) { g.save(); g.rotate(i * Math.PI); g.fillText('DANGER · LAUNCH ZONE', 0, -W * 0.385); g.restore(); }
    });
    const glowT = (typeof SkinFx !== 'undefined' && SkinFx.kit) ? SkinFx.kit.tex.glow() : null;
    MAT = {
      dome: bm(0xff2a18, { transparent: true, opacity: 0.5, depthWrite: false }),
      refl: bm(0xff7050, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
      spr: new THREE.SpriteMaterial({ map: glowT, color: 0xff3018, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 }),
      off: bm(0x1c0a08), red: bm(0xff2410, { toneMapped: false }), amb: bm(0xffb018, { toneMapped: false }), grn: bm(0x7dff3a, { toneMapped: false }),
      txt: new THREE.MeshStandardMaterial({ map: GunDeco.textTex('LAST DAWN', 'warn', '#ffd23a', 512, 96), transparent: true, roughness: 0.5, metalness: 0.25 }),
      arm: bm(0xffffff, { map: GunDeco.textTex('ARMED', 'neon', '#7dff3a', 512, 96), transparent: true, depthWrite: false, toneMapped: false }),
      tref: new THREE.MeshStandardMaterial({ map: trefT, transparent: true, roughness: 0.45, metalness: 0.3 }),
      padTref: new THREE.MeshStandardMaterial({ map: padT, transparent: true, roughness: 0.6, metalness: 0.1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    };
    LG = { light: new THREE.BoxGeometry(0.0034, 0.0068, 0.0082), dome: new THREE.CylinderGeometry(0.0086, 0.0086, 0.025, 14, 1, true), refl: new THREE.PlaneGeometry(0.0128, 0.016), plane: new THREE.PlaneGeometry(1, 1) };
    return MAT;
  }

  // ---------- 입히기 ----------
  const LIVE = new Set();
  function dress(g, I) {
    const F = frame(g); if (!F) return;
    const M = mats(), body = g.children[0]; let pm = null, br = null;
    body.traverse((o) => { if (!pm && o.isMesh && o.userData.gsInst === I) { pm = o.material; br = o.onBeforeRender; } }); if (!pm) return;
    const parts = [], deco = I.deco || [], z0 = I.z0, z1 = I.z1, zn = (z) => clamp((z - z0) / Math.max(0.01, z1 - z0), 0, 1);
    const add = (name, anchor, sight = false) => {
      const outer = new THREE.Group(), inner = new THREE.Group(), mesh = new THREE.Mesh(geoOf(name, F), pm);
      outer.position.copy(anchor); outer.add(inner); inner.add(mesh); outer.name = 'gpart'; g.add(outer);
      mesh.userData.gsInst = I; if (br) mesh.onBeforeRender = br; mesh.castShadow = true;
      const p = { outer, inner, mesh, zn: zn(anchor.z), ring: true, popped: true, sight, spin: 0, core: false, zg: anchor.z, icbm: name }; parts.push(p); return p;
    };
    // 관 틀을 따르는 작은 묶음 (따로 그리는 조각용)
    const tg = (p, x, y, z) => { const t = new THREE.Group(); t.quaternion.copy(F.qR); t.position.copy(_o.set(x, y, z).applyQuaternion(F.qR)); p.inner.add(t); return t; };
    const sl = add('sleeve', F.at(F.L * 0.31));
    add('crown', F.at(F.L - 0.025)); add('fins', F.at(F.L * 0.05));
    const bc = add('beacon', F.at(F.L * 0.27), true), pn = add('panel', F.at(F.L * 0.15));
    const pd = add('pad', F.pad.c); add('cradle', F.pad.c);
    // 회전 경고등: 붉은 덮개 · 도는 반사판 · 번쩍이는 빛
    const bq = tg(bc, 0, F.rs + 0.024, 0);
    const dome = new THREE.Mesh(LG.dome, M.dome), refl = new THREE.Group(), spr = new THREE.Sprite(M.spr);
    refl.add(new THREE.Mesh(LG.refl, M.refl)); const rf2 = new THREE.Mesh(LG.refl, M.refl); rf2.rotation.y = HP; rf2.scale.set(0.55, 0.8, 1); refl.add(rf2);
    spr.scale.setScalar(0.05); dome.renderOrder = 4; refl.children.forEach((o) => { o.renderOrder = 5; }); spr.renderOrder = 6;
    bq.add(refl, dome, spr);
    // 무장 표시등 다섯 + ARMED 글씨
    const lq = tg(pn, -(F.rs + 0.0086), 0.0045, 0), lights = [];
    for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(LG.light, M.off); l.position.z = -0.022 + i * 0.011; lq.add(l); lights.push(l); }
    const at = new THREE.Mesh(LG.plane, M.arm); at.position.set(-0.0006, -0.012, 0); at.rotation.y = -HP; at.scale.set(0.046, 0.0086, 1); lq.add(at);
    // 경고판 「LAST DAWN」 양옆 · 방사능 표지 판 양옆 · 받침대의 큰 방사능 표지
    //  host = 붙일 곳(부속품이면 그 묶음 — 같이 펼쳐짐 · 없으면 총 — 몸체 위라 빛 띠와 같이 나타남)
    const plate = (mat, s, side, w, h, rad, host) => {
      const m = new THREE.Mesh(LG.plane, mat), base = host ? host.outer.position : _o.set(0, 0, 0);
      m.quaternion.copy(F.qR).multiply(_q.setFromEuler(_e.set(0, side * HP, 0))); m.position.copy(F.at(s)).addScaledVector(F.X, side * rad); const zg = m.position.z; m.position.sub(base);
      m.scale.set(w, h, 1); m.renderOrder = 3; m.name = 'gdeco'; (host ? host.inner : g).add(m); deco.push({ mesh: m, kind: 'icbm', zg });
    };
    for (const side of [1, -1]) { plate(M.txt, F.L * 0.37, side, 0.15, 0.15 * 96 / 512, F.rs + 0.0016, sl); plate(M.tref, F.L * 0.64, side, 0.034, 0.034, F.r + 0.0012, null); }
    { const m = new THREE.Mesh(LG.plane, M.padTref), s = Math.min(F.pad.x * 2, F.pad.z0 + F.pad.z1) * 0.86; m.rotation.x = -HP; m.position.set(0, 0.0058, F.at(0).z - F.pad.c.z); m.scale.set(s, s, 1); m.renderOrder = 3; pd.inner.add(m); }
    I.parts = (I.parts || []).concat(parts); I.deco = deco;
    I.ic = { F, refl, spr, lights, lit: [0, 0, 0, 0, 0], armT: 9, fireT: 0, sweep: null, gone: 0, moteT: 0, hid: false, ang: Math.random() * TAU };
    LIVE.add(I);
  }
  // 원래 입히기 뒤에 (다른 스킨은 그대로)
  const apply0 = GunSkin.apply;
  GunSkin.apply = function (g, id) {
    const r = apply0.apply(this, arguments), I = g && g.userData.skin;
    if (I && I.id === id && I.d.fx && I.d.fx.kind === 'icbm' && !I.ic) try { dress(g, I); } catch (e) { console.warn('LAST DAWN 부속품', e); }
    return r;
  };

  // ---------- 쏠 때 (총 장면 — 1인칭은 화면 속 총): 관 방향으로 섬광·초록 불티·연기 (06 의 세상 쪽 효과와 따로) ----------
  const shot0 = GunSkin.shot;
  GunSkin.shot = function (g, c) {
    const I = g && g.userData.skin; if (!I || !I.ic) return shot0.apply(this, arguments);
    const X = I.ic; X.fireT = 1.3; I.flash = 1; GunSkin._active.add(I);
    const sc = GunSkin.sceneOf(g); if (!sc || !GunSkin.shown(g)) return;
    const vm = GunSkin.isVM(sc), k = vm ? 1.3 : 2.4;
    if (!vm && G.camera && _p.setFromMatrixPosition(g.matrixWorld).distanceTo(G.camera.position) > 80) return;
    const P = GunSkin.fx.pool(sc), E = GunSkin.fx.emit, F = X.F;
    _p.copy(F.T).addScaledVector(F.D, 0.02); g.localToWorld(_p); _d.copy(F.D).transformDirection(g.matrixWorld);
    E(P, _p, 0, 0, 0, 0xffffff, 0.16 * k, 0.07, { grow: 2 }); E(P, _p, 0, 0, 0, 0xb8ff7a, 0.24 * k, 0.12, { grow: 1.2 });
    for (let i = 0; i < 18; i++) { const sp = 1.5 + Math.random() * 4; _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(1.6); E(P, _p, _d.x * sp + _r.x, _d.y * sp + _r.y, _d.z * sp + _r.z, i % 3 ? 0x9dff4a : 0xffe27a, (0.006 + Math.random() * 0.007) * k, 0.25 + Math.random() * 0.35, { drag: 2.2, g: -1.5, sq: Math.random() < 0.4, so: 0.4 }); }
    for (let i = 0; i < 8; i++) { const sp = 0.3 + Math.random() * 0.8; E(P, _p, _d.x * sp + (Math.random() - 0.5) * 0.4, _d.y * sp + 0.15, _d.z * sp + (Math.random() - 0.5) * 0.4, 0xb8b4ac, (0.02 + Math.random() * 0.02) * k, 0.6 + Math.random() * 0.5, { grow: 2.4, drag: 1.4, so: 0.85 }); }
    // 받침대 둘레 그을린 먼지 (총 장면 기준)
    _o.set(0, F.yTop + 0.01, F.pad.c.z); g.localToWorld(_o);
    for (let i = 0; i < 10; i++) { const a = Math.random() * TAU, sp = 0.4 + Math.random() * 0.6; E(P, _o, Math.cos(a) * sp, 0.05 + Math.random() * 0.15, Math.sin(a) * sp, Math.random() < 0.5 ? 0x6a5e50 : 0x8a7c68, (0.015 + Math.random() * 0.015) * k, 0.5 + Math.random() * 0.4, { grow: 2, drag: 2, so: 0.9 }); }
    if (typeof Audio !== 'undefined' && Audio.skinFx) Audio.skinFx('shot', 'icbm', c && !c.isPlayer ? c.pos : null, !c || !!c.isPlayer);
  };

  // ---------- 들고 있는 동안: 경고등 회전 · 무장 표시등 · 초록 김 ----------
  const _w = new THREE.Vector3(), ROD = [Math.PI / 6, Math.PI * 5 / 6, Math.PI * 1.5];   // 연료봉 셋의 둘레 각
  function idle(dt) {
    for (const I of LIVE) {
      const X = I.ic, g = I.g, sc = GunSkin.sceneOf(g);
      if (!sc) { X.gone += dt; if (X.gone > 8) LIVE.delete(I); continue; }
      X.gone = 0; if (!GunSkin.shown(g)) continue;
      // 꺼낼 때마다 표시등을 처음부터 (빛 띠가 들어오는 동안)
      if (I.sweep && !I.sweep.out && X.sweep !== I.sweep) { X.sweep = I.sweep; X.armT = 0; }
      X.armT += dt; if (X.fireT > 0) X.fireT -= dt;
      // 넣을 때: 빛 띠가 지나간 부속품부터 사라짐 · 끝나면 되돌림
      if (I.sweep && I.sweep.out) { for (const p of I.parts) if (p.icbm && p.zg > I.U.uSweepZ.value) p.inner.scale.setScalar(0.001); X.hid = true; }
      else if (X.hid && !I.sweep) { X.hid = false; if (!I.dep) for (const p of I.parts) if (p.icbm) p.inner.scale.setScalar(1); }
      // 경고등: 반사판이 돌고, 반사판이 카메라 쪽을 볼 때 번쩍
      X.ang += dt * (X.fireT > 0 ? 17 : 6.5); X.refl.rotation.y = X.ang;
      const fl = Math.pow(Math.abs(Math.cos(X.ang * 0.5)), 6); X.spr.scale.setScalar(0.022 + 0.05 * fl + (X.fireT > 0 ? 0.02 : 0));
      // 표시등: 하나씩 붉게(0.3초부터) → 모두 초록 깜빡(ARMED) → 초록에 호박빛 하나가 지나감 · 쏘면 모두 붉게 깜빡
      const t = X.armT, M = MAT;
      for (let i = 0; i < 5; i++) {
        let s;
        if (X.fireT > 0) s = Math.floor(X.fireT * 9) % 2 ? 1 : 0;
        else if (t < 0.3 + i * 0.13) s = 0; else if (t < 1.05) s = 1; else if (t < 1.4) s = Math.floor(t * 12) % 2 ? 3 : 0;
        else { const ch = Math.floor(t / 0.16) % 9; s = ch === i ? 2 : 3; if (i === 0 && Math.floor(t * 1.5) % 2) s = 1; }
        if (X.lit[i] !== s) { X.lit[i] = s; X.lights[i].material = s === 1 ? M.red : s === 2 ? M.amb : s === 3 ? M.grn : M.off; }
      }
      // 초록 김: 포구에서 천천히 · 가끔 연료봉에서 불티 (가까울 때만)
      const vm = GunSkin.isVM(sc); if (!vm && G.camera && _w.setFromMatrixPosition(g.matrixWorld).distanceTo(G.camera.position) > 22) continue;
      X.moteT -= dt; if (X.moteT > 0) continue; X.moteT = (vm ? 0.1 : 0.18) * (0.6 + Math.random() * 0.8);
      const k = vm ? 1 : 2.2, P = GunSkin.fx.pool(sc), E = GunSkin.fx.emit, F = X.F;
      if (Math.random() < 0.65) { const a = Math.random() * TAU; _w.copy(F.T).addScaledVector(F.X, Math.cos(a) * F.r * 0.7).addScaledVector(F.U, Math.sin(a) * F.r * 0.7); g.localToWorld(_w); E(P, _w, (Math.random() - 0.5) * 0.02, 0.05 + Math.random() * 0.05, (Math.random() - 0.5) * 0.02, Math.random() < 0.7 ? 0x9dff4a : 0xd8ffb0, (0.005 + Math.random() * 0.004) * k, 0.8 + Math.random() * 0.6, { grow: 0.8, drag: 0.6, so: 0.25 }); }
      else { const ph = ROD[(Math.random() * 3) | 0], q = F.rs + 0.006; _w.copy(F.T).addScaledVector(F.D, F.L * (0.15 + Math.random() * 0.33) - F.L).addScaledVector(F.X, Math.cos(ph) * q).addScaledVector(F.U, Math.sin(ph) * q); g.localToWorld(_w); E(P, _w, (Math.random() - 0.5) * 0.06, 0.03 + Math.random() * 0.06, (Math.random() - 0.5) * 0.06, 0xb8ff6a, (0.003 + Math.random() * 0.003) * k, 0.35 + Math.random() * 0.3, { sq: 1, drag: 1 }); }
    }
  }
  const up0 = GunSkin.update;
  GunSkin.update = function (dt) { up0.call(this, dt); if (LIVE.size) idle(dt); };
  return { frame, LIVE, get MAT() { return MAT; } };
})();
