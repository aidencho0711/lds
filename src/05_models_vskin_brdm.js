// ============================================================
// 05_models_vskin_brdm.js — v31 BRDM 차량 스킨 6종 (중화기 상자 · box 'hv' · 교환소·차량 뽑기에는 없음)
//  · 모양은 기본 BRDM(05_models_veh_brdm.js BrdmKit.build)에 색·무늬·재질·장식만 바꿔 넘김 → 좌석·바퀴·충돌·성능은 그대로 (겉모습만)
//  · 초희귀   : 사막 디지털(모래색 네 가지 네모 무늬) · 설원 스플린터(흰색·회청색 파편 무늬)
//  · 슈퍼레어 : 코발트 스트라이크(코발트 메탈릭 + 하늘빛 선) · 퍼레이드 골드(검은 광택 + 금 테·금 바퀴 + 따뜻한 빛 띠)
//  · 울트라레어: 마그마 코어 — 현무암 장갑의 용암 균열(앞→뒤 여섯 구역 line0~5)·기관실 그릴·포탑 고리(emb)가 숨 쉬듯 빛나고, 달리면 열기가 앞에서 뒤로 흐름 · 불씨 잔상
//  · EXCLUSIVE: AEGIS BASTION — 미래 이동 요새: 세라믹 흰 장갑 + 흑연색 아래 차체 · 빛 패널 선(line0~5) · 앞 빛 막대(hl0~4) · 포탑 감지 고리(bar0~5)
//               레일포(기관총 대신 · 충전 빛 emb) · 회전 레이더(mov.radar) · 옆 방어막 발생기(mov.podL·podR — 달리면 밖으로 나옴) · 뒤 추진구(jet)
//               달리면 육각 방어막이 일렁임 · 바퀴 빛 고리 · 파란 바닥 조명 (방어막·고리는 처음 연출 때 한 번 만들어 붙임: anim)
//    연출 순서·밝기는 08_vehicle_eps_brdm.js (VehFx 스크립트) · 시동음은 01_audio.js vehStart('bmagma'·'bastion')
//  · 실제 군대·회사의 표지·이름·디자인은 쓰지 않는다 (무늬·색·장식은 일반적인 위장·도장 유형만)
// ============================================================
Object.assign(VSKINS, {
  brdm_sand: { veh: 'brdm', cls: 'bdigi', box: 'hv', name: 'BRDM · 사막 디지털', rar: 3, price: 15, desc: '모래색 네 가지로 찍은 네모 디지털 위장' },
  brdm_frost: { veh: 'brdm', cls: 'bsplint', box: 'hv', name: 'BRDM · 설원 스플린터', rar: 3, price: 15, desc: '눈밭에 녹아드는 흰색·회청색 파편 위장' },
  brdm_cobalt: { veh: 'brdm', cls: 'bneon', box: 'hv', name: 'BRDM · 코발트 스트라이크', rar: 4, price: 30, desc: '코발트 메탈릭 장갑에 하늘빛 선이 흐르는 야간 강습형' },
  brdm_parade: { veh: 'brdm', cls: 'bparade', box: 'hv', name: 'BRDM · 퍼레이드 골드', rar: 4, price: 30, desc: '검은 광택 도장에 금 테·금 바퀴, 따뜻한 빛 띠를 두른 열병식 장갑차' },
  brdm_magma: { veh: 'brdm', cls: 'bmagma', box: 'hv', name: 'BRDM · 마그마 코어', rar: 5, price: 50, perk: '숨 쉬는 용암 균열·불씨',
    desc: '현무암 장갑 틈으로 용암이 숨 쉬듯 빛나고, 달리면 열기가 앞에서 뒤로 흐르며 불씨를 흩뿌린다' },
  brdm_bastion: { veh: 'brdm', cls: 'bastion', box: 'hv', name: 'AEGIS BASTION', rar: 8, no: 'H1', price: 400, perk: '움직이는 요새·빛 패널·육각 방어막',
    desc: '미래의 이동 요새 — 시동을 걸면 패널 빛이 앞에서 뒤로 켜지고 레일포가 충전되며, 달리면 육각 방어막이 일렁이고 레이더가 돈다' },
});
Object.assign(VCLS_NAME, { bdigi: '디지털 위장', bsplint: '스플린터 위장', bneon: '메탈릭 · 빛 선', bparade: '의장 도장', bmagma: '용암 코어', bastion: '미래 요새' });
(() => {
  const K = BrdmKit, { VB, mtx, tube } = VehModels.kit, { shade, mix, S, surfX, YT } = K;
  let N1 = null, N2 = null;   // 무늬 노이즈 (자체 시드 — 월드 난수를 건드리지 않음)
  const nz = () => N1 || (N1 = makeNoise(mulberry32(73117))), nz2 = () => N2 || (N2 = makeNoise(mulberry32(91573)));
  // 무늬 좌표: 옆은 (z, y) · 지붕은 (z, |x|) — 오른쪽은 u 를 띄워 양옆이 똑같지 않게
  const uv = (x, y, z) => [z + (x < -0.05 ? 23.7 : 0), y + Math.abs(x) * 0.9];
  const low = (c, y) => (y < 0.98 ? shade(c, 0.84) : c);   // 바닥 쪽은 조금 어둡게
  // 디지털 위장: 칸(px)으로 자른 좌표의 노이즈 → 문턱 th 로 색 cols (어두운 것부터)
  function digital(cols, th, px, sc) {
    return (x, y, z) => { const [u, v] = uv(x, y, z), qu = Math.floor(u / px), qv = Math.floor(v / px), n = fbm(nz(), qu * px * sc, qv * px * sc, 3) + nz2()(qu * 0.9, qv * 0.9) * 0.14; let i = 0; while (i < th.length && n > th[i]) i++; return low(cols[i], y); };
  }
  // 스플린터 위장: 기운 직선 여러 개로 나눈 조각마다 색 하나 (조각 = 직선의 어느 쪽인지 비트 → 해시 → 가중치)
  function splinter(cols, wts, seed) {
    const r = mulberry32(seed), Ls = [];
    for (let i = 0; i < 16; i++) { const a = (i % 5 === 0 ? Math.PI / 2 : 0) + (r() < 0.5 ? 0.42 : -0.36) + (r() - 0.5) * 0.4, c = Math.cos(a), s = Math.sin(a), pu = (r() - 0.5) * 6.4 + (r() < 0.5 ? 23.7 : 0), pv = 0.4 + r() * 2.6; Ls.push([c, s * 1.8, pu * c + pv * s * 1.8]); }
    const W = []; let acc = 0; for (const w of wts) W.push(acc += w);
    return (x, y, z) => { const [u, v] = uv(x, y, z); let h = 0x9e3779b9 | 0; for (let i = 0; i < Ls.length; i++) if (u * Ls[i][0] + v * Ls[i][1] > Ls[i][2]) h = Math.imul(h ^ (i + 1), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; const f = (h >>> 0) / 4294967296 * acc; let i = 0; while (i < W.length - 1 && f > W[i]) i++; return low(cols[i], y); };
  }
  // 앞→뒤 여섯 구역 (빛 선 fx line0~5)
  const zone = (z) => clamp(Math.floor((2.9 - z) / 5.8 * 6), 0, 5);
  // 꺾은선을 0.45m 이하 마디로 잘라 관으로 (구역 나눔 vb(z) 또는 한 vb)
  function strip(pts, r, col, vbOf) { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.45)); for (let k = 0; k < n; k++) { const p = a.map((v, q) => v + (b[q] - v) * k / n), q2 = a.map((v, q) => v + (b[q] - v) * (k + 1) / n); tube(vbOf((p[2] + q2[2]) / 2), p, q2, r, col, 4); } } }
  // 단면 j 번 점(양쪽) 위를 따라가는 선 — dx 바깥으로 · dy 위로
  const sideLine = (k, j, dx, dy, s) => k.along(j, dx, dy).map(([x, y, z]) => [s * x, y, z]);

  // ---------- 초희귀: 위장 둘 ----------
  function buildSand() {
    const cols = [0x6e5a40, 0x9c855e, 0xc4ae84, 0xdccba4];
    return K.build({ p: 0xc4ae84, pat: digital(cols, [-0.2, 0.0, 0.2], 0.15, 0.8), cell: 0.13, mark: 0x4a3c2a, metal: 0x4a4436, dark: 0x221d16, jerry: 0x8a7652, rimC: 0x8e7b58, hubC: 0x3a3226, seam: 0.88, dirt: 0.6 });
  }
  function buildFrost() {
    const cols = [0xe6eaec, 0xb9c1c7, 0x7c8995, 0x3e4853];
    return K.build({ p: 0xe6eaec, pat: splinter(cols, [46, 27, 18, 9], 5150), cell: 0.12, mark: 0x2e3640, metal: 0x4d545b, dark: 0x1b2026, jerry: 0x8c969f, rimC: 0xa9b2ba, hubC: 0x3a4148, seam: 0.86, dirt: 0.45 });
  }
  // ---------- 슈퍼레어: 코발트 스트라이크 (메탈릭 + 하늘빛 선) ----------
  function buildCobalt() {
    const C1 = 0x1e3d7a, C2 = 0x262b33, G = 0x52e6ff;
    return K.build({ mat: 'metal', p: C1, pat: (x, y, z) => (y < 1.335 || z < -1.16 ? C2 : C1), mark: null, metal: 0x30363f, dark: 0x0f1216, jerry: 0x262b33, lampC: 0xdaf6ff, amber: G, rimC: 0x2e3642, hubC: 0x14181d, seam: 1.3, extra: (B, k) => {
      const g = B.glow, one = () => g;
      for (const s of [1, -1]) { strip(sideLine(k, 4, 0.012, 0.004, s), 0.012, G, one); strip(sideLine(k, 3, 0.018, -0.012, s), 0.009, 0x2a8cff, one); }
      for (const s of [1, -1]) strip([[s * 0.92, k.gY(1.95) + 0.014, 1.95], [s * 0.14, k.gY(2.24) + 0.014, 2.24]], 0.014, G, one);   // 경사판 갈매기
      { const t = new THREE.TorusGeometry(0.615, 0.012, 4, 40); t.rotateX(Math.PI / 2); g.add(t, mtx(0, k.TY + 0.05, k.TZ), G); }   // 포탑 고리
      for (const s of [1, -1]) strip([[s * 0.35, 1.36, -2.915], [s * 0.62, 1.36, -2.915]], 0.012, G, one);   // 뒤 빛 막대
    } });
  }
  // ---------- 슈퍼레어: 퍼레이드 골드 (검은 광택 · 금 테 · 금 바퀴 · 따뜻한 빛 띠) ----------
  function buildParade() {
    const BK = 0x141418, GD = 0xd8b04a, WM = 0xffe2a4;
    return K.build({ mat: 'gloss', p: BK, pat: (x, y) => (y < 1.0 ? 0x0e0e11 : BK), mark: GD, metal: 0x2a2a2e, dark: 0x08080a, jerry: 0x1a1a1e, lampC: 0xfff0cc, amber: 0xffc860, rimMat: true, rimC: GD, hubC: 0x2a2620, seam: 1.0, extra: (B, k) => {
      const ch = B.chrome = new VB(), one = () => ch;
      for (const s of [1, -1]) { strip(sideLine(k, 3, 0.004, 0, s), 0.026, GD, one); strip(sideLine(k, 4, 0.004, 0, s), 0.017, GD, one); strip(sideLine(k, 5, 0.004, 0.004, s), 0.017, GD, one); }
      for (const z of [2.9, 1.85, 1.5, -1.15, -1.35, -2.55]) { const q = S(z); tube(ch, [-q.xt, q.yt + 0.004, z], [q.xt, q.yt + 0.004, z], 0.017, GD, 4); }
      // 따뜻한 빛 띠: 스폰슨 면 가운데 (단면 3·4 점 사이)
      for (const s of [1, -1]) strip(k.secs.map((sc) => [s * ((sc[3].x + sc[4].x) / 2 + 0.012), (sc[3].y + sc[4].y) / 2, sc[3].z]).filter((p, i, a) => i === 0 || Math.abs(p[2] - a[i - 1][2]) > 0.05), 0.011, WM, () => B.glow);
      // 포탑 금 테 · 포방패 금 띠 · 옆 금 마름모 문장
      { const t = new THREE.TorusGeometry(0.6, 0.02, 4, 32); t.rotateX(Math.PI / 2); ch.add(t, mtx(0, k.TY + 0.05, k.TZ), GD); const t2 = new THREE.TorusGeometry(0.46, 0.016, 4, 32); t2.rotateX(Math.PI / 2); ch.add(t2, mtx(0, k.TY + 0.352, k.TZ), GD); }
      ch.add(new THREE.BoxGeometry(0.38, 0.03, 0.17), mtx(0, k.GY + 0.1, k.TZ + 0.53, 0.18), GD);
      for (const [s, z] of [[1, 0.25], [-1, 0.75]]) { const y = 1.64, { x, t } = k.onSide(z, y), d = new THREE.BoxGeometry(0.012, 0.16, 0.16); d.rotateX(Math.PI / 4); d.applyMatrix4(mtx(s * (x + 0.01), y, z, 0, 0, s * t)); ch.add(d, null, GD); }
    } });
  }
  // ---------- 울트라레어: 마그마 코어 ----------
  //  균열: 시드 고정 무작위 걸음(옆판·지붕) — 마디마다 구역 vb(fx line0~5)에 관으로 · 가지 침 · 끝으로 갈수록 가늘게
  function cracks(fx, seed, col, n) {
    const r = mulberry32(seed), vbOf = (z) => fx['line' + zone(z)];
    const P = (roof, s, x, y, z) => roof ? [x, S(z).yt + 0.012, z] : [s * (surfX(z, y) + 0.014), y, z];
    const walk = (roof, s, x, y, z, a, steps, w, depth) => {
      let prev = P(roof, s, x, y, z);
      for (let i = 0; i < steps; i++) {
        a += (r() - 0.5) * 0.9; const st = 0.09 + r() * 0.08;
        z = clamp(z + Math.cos(a) * st, -2.5, 2.55);
        if (roof) { const xm = S(z).xt - 0.08; x = clamp(x + Math.sin(a) * st, -xm, xm); } else y = clamp(y + Math.sin(a) * st * 0.7, 1.02, S(z).yt - 0.06);
        if (roof && z > 1.45) z = 1.45;   // 지붕 균열은 관측창 판을 넘지 않게
        const p = P(roof, s, x, y, z); tube(vbOf((p[2] + prev[2]) / 2), prev, p, w * (1 - i / steps * 0.65), col, 4); prev = p;
        if (depth < 1 && r() < 0.18) walk(roof, s, x, y, z, a + (r() < 0.5 ? 0.9 : -0.9), 3 + (r() * 3 | 0), w * 0.6, depth + 1);
      }
    };
    for (let i = 0; i < n; i++) {
      const roof = r() < 0.2, s = r() < 0.5 ? 1 : -1, z = -2.4 + r() * 4.8, y = 1.06 + r() * 0.8, x = (r() - 0.5) * 1.3;
      walk(roof, s, roof ? x : 0, y, roof && z > 1.45 ? 1.2 : z, (r() - 0.5) * 1.0 + (r() < 0.5 ? 0 : Math.PI), 5 + (r() * 7 | 0), 0.024 + r() * 0.014, 0);
    }
  }
  const magmaAnim = (P) => { const A = P.efxA; if (A && A.under && !A.under.userData.rc) { A.under.material.color.setHex(0xff5a1a); A.under.userData.rc = 1; } };   // 바닥 조명을 용암색으로 (한 번)
  function buildMagma() {
    const LAVA = 0xff7a1c;
    return K.build({ p: 0x2a2624, pat: (x, y, z) => { const [u, v] = uv(x, y, z), n = fbm(nz(), u * 1.7, v * 1.7, 3); return mix(0x151211, 0x3d3631, clamp(0.5 + n * 1.2, 0, 1)); }, cell: 0.28, mark: null, metal: 0x1d1a19, dark: 0x0a0808, jerry: 0x2b2624, lampC: 0xffc27a, amber: 0xff7a1a, rimC: 0x2a2523, hubC: 0x3a1a0c, seam: 0.7, extra: (B, k) => {
      const fx = B.fx = { line0: new VB(), line1: new VB(), line2: new VB(), line3: new VB(), line4: new VB(), line5: new VB(), emb: new VB() };
      cracks(fx, 6061, LAVA, 34);
      for (const s of [1, -1]) fx.emb.box(s * 0.42 - 0.27, 1.79, -2.26, s * 0.42 + 0.27, 1.805, -1.52, 0xff5a10);   // 기관실 그릴 아래 용암
      { const t = new THREE.TorusGeometry(0.6, 0.016, 4, 36); t.rotateX(Math.PI / 2); fx.emb.add(t, mtx(0, k.TY + 0.055, k.TZ), 0xff7a1a); }   // 포탑 고리 틈
      B.efx = { kind: 'bmagma', screens: [], beams: [], under: { w: 2.4, l: 5.4, z: 0 }, trail: { y: 1.3, z0: -2.5, z1: 2.3, x: 1.12 }, anim: magmaAnim };
    } });
  }
  // ---------- EXCLUSIVE: AEGIS BASTION ----------
  const CY = 0x62f2ff, CY2 = 0x2aa4ff;
  //  옆 방어막 발생기 바깥 방향(차 로컬 법선) — 모든 차가 같은 지오메트리라 한 번만 잼
  const POD = { z: -1.72, y: 1.58, n: { podL: [0, 0], podR: [0, 0] } };
  let HEX = null, RING = null, RINGM = null;
  const hexTex = () => {
    if (HEX) return HEX;
    const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'), R = 20, h = R * Math.sqrt(3) / 2;
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2.5;
    for (let row = -1; row < 6; row++) for (let col = -1; col < 6; col++) { const cx = col * R * 1.5, cy = row * h * 2 + (col & 1 ? h : 0); g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI * 2; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * R * 0.94, cy + Math.sin(a) * R * 0.94); } g.stroke(); }
    HEX = new THREE.CanvasTexture(c); HEX.wrapS = HEX.wrapT = THREE.RepeatWrapping; HEX.repeat.set(7, 4); return HEX;
  };
  // 첫 연출 때 붙임: 육각 방어막(차마다 재질 하나 — 밝기 따로) · 바퀴 빛 고리(지오메트리·재질 공유) — wreck 가 숨기도록 fx 표시
  function bastionAttach(P) {
    const sg = new THREE.SphereGeometry(1, 28, 16), sh = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: hexTex(), color: CY, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    sh.scale.set(1.62, 1.32, 3.42); sh.position.set(0, 1.18, 0); sh.renderOrder = 3; sh.visible = false; sh.userData.fx = true; sh.castShadow = false; P.body.add(sh); P.meshes.push(sh);
    if (!RING) {
      const vb = new VB(); for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const t = new THREE.TorusGeometry(0.4, 0.011, 3, 14, Math.PI * 0.5); t.rotateZ(i / 3 * Math.PI * 2); t.rotateY(Math.PI / 2); vb.add(t, mtx(s * 0.195, 0, 0), 0xffffff); }
      RING = vb.build(); RINGM = new THREE.MeshBasicMaterial({ color: CY });
    }
    const rings = P.wheels.map((w) => { const m = new THREE.Mesh(RING, RINGM); m.userData.fx = true; w.add(m); P.meshes.push(m); return m; });
    const A = P.efxA; if (A && A.under) A.under.material.color.setHex(0x52c8ff);
    return (P.bas = { sh, rings });
  }
  // 매 프레임(VehFx 스크립트 뒤): 방어막 밝기·일렁임 · 레이더 회전 · 발생기 나옴 (L.shield · L.pod · L.radS 는 08_vehicle_eps_brdm.js 가 정함)
  const bastionAnim = (P, C) => {
    const X = P.bas || bastionAttach(P), L = C.L, st = C.st, dt = C.dt || 1 / 60;
    const op = clamp(L.shield || 0, 0, 1); X.sh.material.opacity = op * 0.5; X.sh.visible = op > 0.01;
    if (X.sh.visible) { const T = X.sh.material.map; T.offset.y = (T.offset.y + dt * 0.05) % 1; X.sh.scale.set(1.62 + 0.015 * Math.sin(st.t * 7), 1.32, 3.42 + 0.02 * Math.sin(st.t * 5)); }
    for (const r of X.rings) r.visible = (L.ring || 0) > 0.02;
    const M = P.mov; if (!M) return;
    st.radA = ((st.radA || 0) + dt * (L.radS || 0)) % (Math.PI * 2); if (M.radar) M.radar.rotation.y = st.radA;
    for (const id of ['podL', 'podR']) { const g = M[id]; if (!g) continue; const p0 = g.userData.p0, n = POD.n[id], e = 0.11 * (L.pod || 0); g.position.set(p0[0] + n[0] * e, p0[1] + n[1] * e, p0[2]); }
  };
  function buildBastion() {
    const W = 0xe2e6ea, W2 = 0xc6ccd3, GR = 0x2a2f37, GR2 = 0x1d2128;
    const pat = (x, y, z) => (y < 1.335 ? GR : z < -1.16 ? (Math.abs(x) < 0.24 ? W2 : GR2) : y > 1.92 && Math.abs(x) < 0.26 ? W2 : W);
    return K.build({ mat: 'gloss', p: W, pat, mark: null, tools: false, gun: false, metal: 0x3a404a, dark: 0x0d1014, lampC: 0xe4fbff, amber: CY, rimMat: true, rimC: 0x3a424e, hubC: 0x22282f, seam: 0.82, extra: (B, k) => {
      const fx = B.fx = { hl0: new VB(), hl1: new VB(), hl2: new VB(), hl3: new VB(), hl4: new VB(), line0: new VB(), line1: new VB(), line2: new VB(), line3: new VB(), line4: new VB(), line5: new VB(),
        bar0: new VB(), bar1: new VB(), bar2: new VB(), bar3: new VB(), bar4: new VB(), bar5: new VB(), emb: new VB(), amb: new VB(), tail: new VB(), brake: new VB(), jet: new VB() };
      const lineOf = (z) => fx['line' + zone(z)], mt = B.metal, { TY, TZ, GY, GZ, gY, gRx, gN } = k;
      // 빛 패널 선: 어깨선 · 옆판 세로 이음(위 옆판) · 경사판 갈매기 · 지붕 가장자리
      for (const s of [1, -1]) {
        strip(sideLine(k, 4, 0.013, 0.004, s), 0.013, CY, lineOf);
        strip(sideLine(k, 5, 0.006, 0.01, s).filter((p) => p[2] > -1.15), 0.009, CY2, lineOf);
        for (const z of [1.38, 0.45, -0.78, -2.28]) { const q = S(z); strip([[s * (q.xw + 0.014), q.yw + 0.01, z], [s * (q.xt + 0.012), q.yt - 0.02, z]], 0.011, CY, lineOf); }
        strip([[s * 0.92, gY(1.93) + 0.016, 1.93], [s * 0.14, gY(2.22) + 0.016, 2.22]], 0.015, CY, lineOf);
      }
      // 앞 빛 막대(가운데부터 켜짐: hl0~4 를 왼쪽→오른쪽 순서로)
      for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.17, z = 2.84, y = gY(z); fx['hl' + i].add(new THREE.BoxGeometry(0.14, 0.03, 0.05), mtx(x, y + gN[0] * 0.035, z + gN[1] * 0.035, gRx), 0xe6fbff); }
      { const z = 2.84, y = gY(z); mt.add(new THREE.BoxGeometry(0.88, 0.05, 0.07), mtx(0, y + gN[0] * 0.02, z + gN[1] * 0.02, gRx), 0x1a1e24); }
      // 관측창 안 화면 빛(amb)
      for (const s of [1, -1]) { const [zc, yc] = k.cab(0.46, 0.022); fx.amb.add(new THREE.BoxGeometry(0.46, 0.14, 0.004), mtx(s * 0.45, yc, zc, k.cabRx), 0x3ad8ff); }
      // 포탑 감지 고리 여섯 조각(bar0~5) + 바깥 테
      for (let i = 0; i < 6; i++) { const t = new THREE.TorusGeometry(0.455, 0.016, 4, 8, Math.PI * 2 / 6 * 0.78); t.rotateX(Math.PI / 2); t.rotateY(-i / 6 * Math.PI * 2); fx['bar' + i].add(t, mtx(0, TY + 0.358, TZ), CY); }
      { const t = new THREE.TorusGeometry(0.62, 0.022, 4, 40); t.rotateX(Math.PI / 2); mt.add(t, mtx(0, TY + 0.06, TZ), 0x1a1e24); const t2 = new THREE.TorusGeometry(0.6, 0.01, 4, 40); t2.rotateX(Math.PI / 2); fx.line3.add(t2, mtx(0, TY + 0.085, TZ), CY2); }
      // 레일포: 몸통 · 레일 둘 · 코일 고리 · 충전 빛(가운데 · 포구 고리)
      k.hv.add(new THREE.BoxGeometry(0.3, 0.2, 0.5), mtx(0, GY, GZ + 0.05), W2);
      for (const s of [1, -1]) { mt.add(new THREE.BoxGeometry(0.045, 0.1, 1.42), mtx(s * 0.075, GY, GZ + 0.72), 0x3a414c); k.hv.add(new THREE.BoxGeometry(0.02, 0.06, 1.2), mtx(s * 0.105, GY, GZ + 0.66), W); }
      for (let i = 0; i < 3; i++) k.hv.add(new THREE.BoxGeometry(0.24, 0.05, 0.06), mtx(0, GY + 0.07, GZ + 0.45 + i * 0.3), W2);
      fx.emb.add(new THREE.BoxGeometry(0.03, 0.03, 1.3), mtx(0, GY, GZ + 0.76), CY);
      { const t = new THREE.TorusGeometry(0.075, 0.013, 4, 14); fx.emb.add(t, mtx(0, GY, GZ + 1.44), CY); mt.add(new THREE.BoxGeometry(0.22, 0.16, 0.05), mtx(0, GY, GZ + 1.41), 0x1a1e24); }
      // 옆 육각 문장 (emb): 왼쪽 앞 · 오른쪽 옆문 앞
      for (const [s, z] of [[1, 0.1], [-1, 0.72]]) {
        const y = 1.64, { x, t } = k.onSide(z, y), sh = new THREE.Shape(), hole = new THREE.Path();
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 0.13, Math.sin(a) * 0.13); hole[i ? 'lineTo' : 'moveTo'](Math.cos(-a) * 0.105, Math.sin(-a) * 0.105); }
        sh.holes.push(hole); const g = new THREE.ShapeGeometry(sh); g.rotateY(s * Math.PI / 2); g.rotateZ(s * t); fx.emb.add(g, mtx(s * (x + 0.006), y, z), CY);
        const c = new THREE.BoxGeometry(0.008, 0.11, 0.025); for (const q of [1, -1]) { const g2 = c.clone(); g2.rotateX(q * 0.5); g2.translate(0, -0.005, -q * 0.03); g2.rotateZ(s * t); fx.emb.add(g2, mtx(s * (x + 0.008), y, z), CY); }
      }
      // 뒤: 미등 띠(뒤 경사판) · 브레이크 · 추진구 둘(머플러·연료통 자리)
      { const rx = 0.651, nY = 0.606, nZ = -0.796, z = -2.786, y = 1.45;
        for (const s of [1, -1]) { fx.tail.add(new THREE.BoxGeometry(0.5, 0.035, 0.012), mtx(s * 0.43, y + nY * 0.012, z + nZ * 0.012, rx), 0xff2a3a); fx.brake.add(new THREE.BoxGeometry(0.5, 0.05, 0.012), mtx(s * 0.43, y + nY * 0.02, z + nZ * 0.02, rx), 0xff4a5a); } }
      for (const s of [1, -1]) {
        const x = s * 0.5, y = 1.94, z = -2.42; const g = new THREE.CylinderGeometry(0.13, 0.16, 0.34, 12); g.rotateX(Math.PI / 2); mt.add(g, mtx(x, y, z), 0x2a2f37);
        const r = new THREE.TorusGeometry(0.115, 0.018, 4, 16); mt.add(r, mtx(x, y, z - 0.17), 0x1a1e24); const d = new THREE.CircleGeometry(0.105, 16); d.rotateY(Math.PI); fx.jet.add(d, mtx(x, y, z - 0.172), CY);
        mt.add(new THREE.BoxGeometry(0.06, 0.12, 0.3), mtx(x, 1.84, z + 0.02), 0x1a1e24);
      }
      // 움직이는 부품: 회전 레이더(포탑 뒤 위) · 옆 방어막 발생기 둘
      { const rd = { pivot: [0.24, TY + 0.352, TZ - 0.24], metal: new VB(), fx: { rad: new VB() } };
        rd.metal.add(new THREE.CylinderGeometry(0.03, 0.045, 0.3, 8), mtx(0, 0.15, 0), 0x2a2f37);
        rd.metal.add(new THREE.BoxGeometry(0.36, 0.2, 0.04), mtx(0, 0.38, 0, -0.25), 0x323844);
        rd.fx.rad.add(new THREE.BoxGeometry(0.3, 0.13, 0.006), mtx(0, 0.38 + 0.0, 0.023, -0.25), 0x8ff6ff);
        B.mov = { radar: rd };
      }
      for (const [id, s] of [['podL', 1], ['podR', -1]]) {
        const { x, t } = k.onSide(POD.z, POD.y), g = { pivot: [s * x, POD.y, POD.z], metal: new VB(), fx: {} }, fk = s > 0 ? 'pod0' : 'pod1';
        POD.n[id] = [s * Math.cos(t), Math.sin(t)];
        const body = new THREE.BoxGeometry(0.09, 0.32, 0.72); body.translate(s * 0.045, 0, 0); body.rotateZ(s * t); g.metal.add(body, null, 0x2a2f37);
        g.fx[fk] = new VB(); for (const dz of [-0.24, 0, 0.24]) { const e = new THREE.BoxGeometry(0.006, 0.22, 0.12); e.translate(s * 0.093, 0, dz); e.rotateZ(s * t); g.fx[fk].add(e, null, CY); }
        B.mov[id] = g;
      }
      B.efx = { kind: 'bastion', screens: [], beams: [[0.79, gY(2.56) + 0.15, 2.68], [-0.79, gY(2.56) + 0.15, 2.68]], under: { w: 2.8, l: 6.2, z: 0 }, trail: { y: 1.32, z0: -2.6, z1: 2.2, x: 1.1 }, anim: bastionAnim };
    } });
  }
  const B = { brdm_sand: buildSand, brdm_frost: buildFrost, brdm_cobalt: buildCobalt, brdm_parade: buildParade, brdm_magma: buildMagma, brdm_bastion: buildBastion };
  for (const id in B) VehModels.register(id, B[id]);
})();
