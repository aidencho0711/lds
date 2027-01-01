// ============================================================
// 10_shop.js — 상점·미션 화면 + 상자 3D 모델 + 고등급 뽑기 컷신
//  · 상점 탭: 지갑(골드 탄피·차량 교환 코인·총기 교환 코인), 뽑기 6종(총기 2 · 옷 3 · 차량, 1회·10회, 확률 공개)
//    교환소: 총기(총기 교환 코인 → 총기 스킨) · 차량(차량 교환 코인 → 차량 스킨)
//  · 미션 탭: 7일 출석 보상, 일일 미션 4개(+모두 받기 보너스), 주간 미션 4개
//  · 결과: 레어도 색 카드. 초희귀 이상이 나오면 먼저 3D 컷신(상자가 흔들리며 빛이 파랑→보라→핑크→빨강으로 바뀌고 열림)
//  · 로비 3D: 고른 상자·차량을 가운데 받침대에 올려 천천히 돌려 보여 준다 (Lobby.show)
// ============================================================
const Shop = (() => {
  let passOpen = false;   // v29 지금 결과 창이 배틀패스 보상인가
  let tab = 'daily', selBox = BOXES.ny27 ? 'ny27' : 'g1', selVeh = 'sedan_gt_red', selGun = 'g1_m416_magma', exSub = 'gun', armed = null, armT = null, lastPull = null;
  let selPlane = null;   // v31.3 수송기 탭에서 고른 스킨 (null = 기본)
  let selDs = 0, tryOn = false, dsT = null, dsShown = '', shKey = '', rollT = 0;   // v30.1 오늘의 스킨: 고른 칸 · 옷 입어 보는 중 · 1초 시계 · 그린 3칸(시각:재설정 수) · 그린 화면
  const fmt = (n) => Math.round(n).toLocaleString('ko-KR');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // 이 파일의 문구는 모두 게임 안 고정 목록(이름은 esc 처리) → innerHTML로 아이콘과 함께 넣는다
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const goldIco = () => `<svg class="ico-cur" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7.5 9.2 4h5.6L16 7.5V20H8z" fill="url(#g-gold)" stroke="#5a3c08" stroke-width=".8"/><rect x="7.2" y="19.2" width="9.6" height="2.6" rx=".5" fill="url(#g-gold)" stroke="#5a3c08" stroke-width=".8"/><path d="M10 9v8" stroke="rgba(255,255,255,.55)" stroke-width="1.1"/></svg>`;
  const coinIco = () => `<svg class="ico-cur" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="url(#g-coin)" stroke="#0b3a52" stroke-width="1"/><circle cx="12" cy="12" r="7" fill="none" stroke="rgba(255,255,255,.45)" stroke-width=".8"/><path d="M6.8 13.6h10.4l-.6-2-1.7-.4-1.4-1.6H10.3l-1.6 1.6-1.4.4z" fill="#e8f7ff"/><circle cx="9" cy="14.2" r="1.1" fill="#0b3a52"/><circle cx="15" cy="14.2" r="1.1" fill="#0b3a52"/></svg>`;
  // 총기 교환 코인: 붉은 동전 + 탄 모양
  const gcoinIco = () => `<svg class="ico-cur" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="url(#g-gcoin)" stroke="#5a1408" stroke-width="1"/><circle cx="12" cy="12" r="7" fill="none" stroke="rgba(255,255,255,.45)" stroke-width=".8"/><path d="M10.3 16.6V10.2c0-1.5.7-2.8 1.7-3.6 1 .8 1.7 2.1 1.7 3.6v6.4z" fill="#fff3e4"/><path d="M9.7 16.6h4.6v1.6H9.7z" fill="#ffcf9a"/></svg>`;
  const curIco = (k) => (k === 'coin' ? coinIco() : k === 'gcoin' ? gcoinIco() : goldIco());
  const curHtml = (k, n) => `<span class="amt">${curIco(k)}<b>${fmt(n)}</b></span>`;
  // 재화 칸: keys 를 주면 그것만 (v30.1 상점 제목 줄 — 그 분류에서 쓰는 재화 · 공방 재료 alloy … prism 도)
  function wallet(el, keys) {
    if (!el) return;
    el.innerHTML = (keys || ['gold', 'coin', 'gcoin']).map((k) => k === 'gold' ? `<span class="cur gold" title="${GOLD_NAME}">${goldIco()}<b>${fmt(Eco.gold)}</b><i>${GOLD_NAME}</i></span>`
      : k === 'coin' ? `<span class="cur coin" title="${COIN_NAME}">${coinIco()}<b>${fmt(Eco.coin)}</b><i>차량 코인</i></span>`
      : k === 'gcoin' ? `<span class="cur gcoin" title="${GCOIN_NAME}">${gcoinIco()}<b>${fmt(Eco.gcoin)}</b><i>총기 코인</i></span>`
      : typeof Evo !== 'undefined' ? `<span class="cur mat" style="--mc:${Evo.info(k).col}" title="${esc(Evo.info(k).name)}">${Evo.ico(k, 18)}<b>${fmt(Evo.bal(k))}</b><i>${esc(Evo.info(k).name)}</i></span>` : '').join('');
  }

  // ---------- 3D 상자 ----------
  //  base(몸통)·lid(뚜껑) 따로 — 컷신에서 뚜껑이 날아간다. seam: 뚜껑 틈의 빛 띠(색이 바뀜)
  //  dim: 뚜껑 높이·틈 크기 (총기 상자는 길고 낮은 총 케이스)
  function crate(box) {
    const K = Models.kit, D = CRATE[box].dim || {}, lidY = D.lidY || 0.62;
    const root = new THREE.Group(), base = Models.cluster('gc:' + box + ':b', (g) => CRATE[box].base(g, K)), lid = new THREE.Group();
    lid.add(Models.cluster('gc:' + box + ':l', (g) => CRATE[box].lid(g, K))); lid.position.y = lidY;
    const seamMat = new THREE.MeshBasicMaterial({ color: 0x4d8fff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const seam = new THREE.Mesh(new THREE.BoxGeometry(D.sw || 1.06, 0.035, D.sd || 0.76), seamMat); seam.position.y = lidY;
    root.add(base); root.add(lid); root.add(seam);
    return { root, base, lid, seam, seamMat, lidY };
  }
  const CRATE = {
    // v30 로비 상자: 남청색 진열 상자 · 하늘색 테두리 빛 · 앞면 풍경 창(하늘·노을·땅 띠) · 뚜껑 위 작은 풍경(눈 덮인 산 · 나무 · 해)
    lobby: {
      base(g, { A, BX, RB, M }) {
        const nv = M('anod', 0x16283a), dk = M('rubber', 0x0d1824), sv = M('metal', 0xb8c4cc), cy = new THREE.MeshBasicMaterial({ color: 0x7ad8ff });
        A(g, RB(1.0, 0.6, 0.7, 0.04), nv, 0, 0.31, 0); A(g, BX(1.03, 0.05, 0.73), dk, 0, 0.025, 0);
        A(g, BX(1.014, 0.016, 0.714), cy, 0, 0.58, 0); A(g, BX(1.014, 0.012, 0.714), cy, 0, 0.07, 0);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) A(g, BX(0.05, 0.6, 0.05), sv, sx * 0.485, 0.31, sz * 0.335);
        // 앞면 풍경 창: 하늘 → 노을 → 산 → 땅
        A(g, BX(0.56, 0.34, 0.012), dk, 0, 0.32, 0.352);
        [[0x3a6fb0, 0.44], [0x9ac8e8, 0.38], [0xffb06a, 0.33], [0x2f5a3a, 0.24]].forEach(([c, y], i) => A(g, BX(0.5, i === 3 ? 0.1 : 0.06, 0.006), new THREE.MeshBasicMaterial({ color: c }), 0, y, 0.36));
        for (const [x, s] of [[-0.14, 0.11], [0.05, 0.15], [0.17, 0.09]]) { const m = new THREE.Mesh(new THREE.ConeGeometry(s * 0.6, s, 3), new THREE.MeshBasicMaterial({ color: 0x24324a })); m.position.set(x, 0.29 + s / 2, 0.362); m.rotation.y = Math.PI / 6; g.add(m); }
        A(g, BX(0.6, 0.02, 0.016), sv, 0, 0.495, 0.355); A(g, BX(0.6, 0.02, 0.016), sv, 0, 0.145, 0.355);
      },
      lid(g, { A, BX, RB, M }) {
        const nv = M('anod', 0x1d3550), sv = M('metal', 0xb8c4cc), cy = new THREE.MeshBasicMaterial({ color: 0x7ad8ff }), wh = new THREE.MeshLambertMaterial({ color: 0xeef4f8 });
        A(g, RB(1.03, 0.1, 0.73, 0.04), nv, 0, 0.05, 0); A(g, BX(1.04, 0.02, 0.74), sv, 0, 0.005, 0);
        A(g, BX(0.8, 0.03, 0.5), M('rubber', 0x0d1824), 0, 0.11, 0); A(g, BX(0.74, 0.012, 0.44), new THREE.MeshLambertMaterial({ color: 0x3d6a46 }), 0, 0.128, 0);
        for (const [x, z, s] of [[-0.18, -0.08, 0.22], [0.02, -0.12, 0.28], [0.22, -0.06, 0.18]]) {
          const mt = new THREE.Mesh(new THREE.ConeGeometry(s * 0.55, s, 6), M('anod', 0x4a5a72)); mt.position.set(x, 0.134 + s / 2, z); g.add(mt);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(s * 0.2, s * 0.36, 6), wh); cap.position.set(x, 0.134 + s * 0.82, z); g.add(cap);
        }
        for (const [x, z] of [[-0.28, 0.12], [-0.2, 0.15], [0.3, 0.13]]) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.1, 6), M('polymer', 0x1d4a2e)); t.position.set(x, 0.185, z); g.add(t); }
        const sun = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a })); sun.position.set(0.26, 0.36, -0.16); g.add(sun);
        A(g, BX(0.82, 0.016, 0.016), cy, 0, 0.13, 0.255); A(g, BX(0.82, 0.016, 0.016), cy, 0, 0.13, -0.255);
      },
    },
    // v29 배틀패스 보상 상자 (패스 한정 스킨이 나올 때 — 상점에는 없음): 남색 보관함 · 옆면 노을 띠 · 금빛 지평선 · 뚜껑 위 반쪽 해와 햇살
    bp: {
      base(g, { A, BX, RB, M }) {
        const nt = M('anod', 0x1b1530), dk = M('rubber', 0x120d20), au = M('brass', 0xffc35a), gl = new THREE.MeshBasicMaterial({ color: 0xffd27a });
        A(g, RB(1.0, 0.6, 0.7, 0.04), nt, 0, 0.31, 0); A(g, BX(1.03, 0.05, 0.73), dk, 0, 0.025, 0);
        [0xff8a3d, 0xe0457b, 0x6b3fa0].forEach((c, i) => A(g, BX(1.012, 0.07, 0.712), new THREE.MeshBasicMaterial({ color: c }), 0, 0.1 + i * 0.075, 0));
        A(g, BX(1.016, 0.012, 0.716), gl, 0, 0.3, 0);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) A(g, BX(0.06, 0.62, 0.06), au, sx * 0.48, 0.31, sz * 0.33);
        A(g, BX(0.16, 0.1, 0.03), au, 0, 0.52, 0.36);
      },
      lid(g, { A, BX, RB, CY, M }) {
        const nt = M('anod', 0x231b3e), au = M('brass', 0xffc35a), sun = new THREE.MeshBasicMaterial({ color: 0xffb45a }), ray = new THREE.MeshBasicMaterial({ color: 0xffd27a });
        A(g, RB(1.03, 0.1, 0.73, 0.04), nt, 0, 0.05, 0); A(g, BX(1.04, 0.02, 0.74), au, 0, 0.005, 0);
        A(g, new THREE.CylinderGeometry(0.16, 0.16, 0.02, 24, 1, false, Math.PI / 2, Math.PI), sun, 0, 0.11, 0.06);
        for (let i = 0; i < 7; i++) { const a = (i + 1) / 8 * Math.PI; A(g, BX(0.018, 0.012, 0.09), ray, Math.cos(a) * 0.24, 0.11, 0.06 - Math.sin(a) * 0.24, 0, a + Math.PI / 2, 0); }
        A(g, BX(0.62, 0.014, 0.012), ray, 0, 0.112, 0.062);
      },
    },
    // 아스널(총기): 올리브 하드 총 케이스 + 검정 고무 범퍼 + 황동 걸쇠 4개 + 주황 띠 + 뚜껑 위 볼록 줄·육각 황동 엠블럼
    g1: {
      dim: { lidY: 0.4, sw: 1.56, sd: 0.6 },
      base(g, { A, BX, RB, M }) {
        const od = M('anod', 0x4b5233), dk = M('rubber', 0x1c1d1a), br = M('brass', 0xc9a24a), st = M('gunmetal', 0x2e302c), or = M('polymer', 0xe0892a);
        A(g, RB(1.5, 0.38, 0.56, 0.05), od, 0, 0.2, 0);
        for (const x of [-0.56, 0.56]) A(g, RB(0.07, 0.4, 0.58, 0.03), dk, x, 0.2, 0);
        A(g, RB(1.52, 0.04, 0.58, 0.02), dk, 0, 0.02, 0);
        for (const sz of [-1, 1]) { for (const x of [-0.4, -0.2, 0.2, 0.4]) A(g, BX(0.09, 0.08, 0.03), br, x, 0.34, sz * 0.285); A(g, BX(0.6, 0.025, 0.006), or, 0, 0.13, sz * 0.281); }
        A(g, BX(0.3, 0.035, 0.045), dk, 0, 0.26, 0.31); for (const x of [-0.14, 0.14]) A(g, BX(0.03, 0.06, 0.04), st, x, 0.27, 0.295);
      },
      lid(g, { A, BX, RB, CY, M }) {
        const od = M('anod', 0x535b39), dk = M('rubber', 0x1c1d1a), br = M('brass', 0xc9a24a);
        A(g, RB(1.53, 0.09, 0.58, 0.04), od, 0, 0.045, 0);
        for (const z of [-0.2, -0.11, 0.11, 0.2]) A(g, BX(1.3, 0.022, 0.04), dk, 0, 0.098, z);
        A(g, CY(0.075, 0.075, 0.03, 6, 'y'), br, 0, 0.11, 0); A(g, CY(0.045, 0.045, 0.034, 6, 'y'), M('anod', 0x2a2d22), 0, 0.112, 0);
      },
    },
    // 네온(총기): 광택 검정 총 케이스 + 분홍·하늘 빛 줄 + 크롬 모서리 + 뚜껑 위 사선 빛 줄·육각 엠블럼
    g2: {
      dim: { lidY: 0.4, sw: 1.56, sd: 0.6 },
      base(g, { A, BX, RB, M }) {
        const bk = M('polymer', 0x121216), ch = M('metal', 0xd6dade), pk = new THREE.MeshBasicMaterial({ color: 0xff2d95 }), cy = new THREE.MeshBasicMaterial({ color: 0x2ae8ff });
        A(g, RB(1.5, 0.38, 0.56, 0.06), bk, 0, 0.2, 0);
        for (const sz of [-1, 1]) { A(g, BX(1.36, 0.014, 0.006), pk, 0, 0.35, sz * 0.281); A(g, BX(1.36, 0.01, 0.006), cy, 0, 0.06, sz * 0.281); A(g, BX(0.12, 0.08, 0.02), ch, 0, 0.3, sz * 0.287); }
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) A(g, BX(0.06, 0.4, 0.06), ch, sx * 0.73, 0.2, sz * 0.26);
        for (const sx of [-1, 1]) A(g, BX(0.006, 0.014, 0.46), pk, sx * 0.752, 0.35, 0);
      },
      lid(g, { A, BX, RB, CY, M }) {
        const bk = M('polymer', 0x17171c), ch = M('metal', 0xd6dade), pk = new THREE.MeshBasicMaterial({ color: 0xff2d95 }), cy = new THREE.MeshBasicMaterial({ color: 0x2ae8ff });
        A(g, RB(1.53, 0.09, 0.58, 0.06), bk, 0, 0.045, 0);
        for (let i = 0; i < 3; i++) A(g, BX(0.46, 0.008, 0.022), i === 1 ? cy : pk, -0.42 + i * 0.08, 0.093, 0, 0, 0.7, 0);
        A(g, CY(0.08, 0.08, 0.02, 6, 'y'), ch, 0.38, 0.1, 0); A(g, CY(0.05, 0.05, 0.024, 6, 'y'), pk, 0.38, 0.102, 0);
      },
    },
    // 엡실론 금고(총기): 흑요석 금고 케이스 + 금 모서리 + 보라 빛 줄 + 뚜껑 위 금빛 마름모 판과 ε 무늬(빛나는 막대 셋)
    eps: {
      dim: { lidY: 0.42, sw: 1.6, sd: 0.64 },
      base(g, { A, BX, RB, M }) {
        const ob = M('polymer', 0x0e0b14), gd = M('brass', 0xd9b45a), vi = new THREE.MeshBasicMaterial({ color: 0xa65cff }), wh = new THREE.MeshBasicMaterial({ color: 0xffe9b0 });
        A(g, RB(1.54, 0.4, 0.6, 0.05), ob, 0, 0.21, 0);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) A(g, BX(0.08, 0.42, 0.08), gd, sx * 0.74, 0.21, sz * 0.28);
        for (const sz of [-1, 1]) { A(g, BX(1.34, 0.012, 0.006), vi, 0, 0.33, sz * 0.302); A(g, BX(1.34, 0.008, 0.006), wh, 0, 0.08, sz * 0.302); A(g, BX(0.16, 0.1, 0.02), gd, 0, 0.27, sz * 0.31); }
        A(g, RB(1.56, 0.04, 0.62, 0.02), gd, 0, 0.02, 0);
      },
      lid(g, { A, BX, RB, CY, M }) {
        const ob = M('polymer', 0x120e1a), gd = M('brass', 0xd9b45a), vi = new THREE.MeshBasicMaterial({ color: 0xc084fc });
        A(g, RB(1.57, 0.1, 0.62, 0.05), ob, 0, 0.05, 0);
        A(g, BX(0.36, 0.02, 0.36), gd, 0, 0.105, 0, 0, Math.PI / 4, 0);
        A(g, BX(0.3, 0.024, 0.3), ob, 0, 0.108, 0, 0, Math.PI / 4, 0);
        for (const z of [-0.06, 0, 0.06]) A(g, BX(z ? 0.11 : 0.08, 0.008, 0.016), vi, z ? 0.012 : 0.0, 0.122, z);
        A(g, BX(0.016, 0.008, 0.13), vi, -0.045, 0.122, 0);
        for (const sx of [-1, 1]) A(g, BX(0.5, 0.01, 0.012), vi, sx * 0.5, 0.102, 0);
      },
    },
    // v28.9 공방 금고(UPGRADE): 흑연빛 단조 금고 + 금빛 받침·마름모 모서리 기둥 · 양 끝 단조로 통풍구(주황 빛 틈) · 앞뒤 LEVEL 0~7 눈금(어두운 청동 → 흰 금)
    //  앞면 육각 자물쇠 판 + 흰 프리즘 보석(PRISM VEIL) · 뚜껑 가운데 육각 금판과 겹 갈매기(⏶ UPGRADE) · 왼쪽 시안 육각 결정(ION SOVEREIGN) · 오른쪽 붉은 칼날 결정(NIGHTFALL)
    forge: {
      dim: { lidY: 0.42, sw: 1.6, sd: 0.66 },
      base(g, { A, BX, RB, CY, M }) {
        const gr = M('gunmetal', 0x1b1e23), gd = M('brass', 0xd9c08a), st = M('metal', 0x8d949c), heat = new THREE.MeshBasicMaterial({ color: 0xff9a3a }), wl = new THREE.MeshBasicMaterial({ color: 0xfff1cf });
        const vc = new THREE.MeshBasicMaterial({ vertexColors: true }), tint = (geo, hex) => { const n = geo.attributes.position.count, a = new Float32Array(n * 3), cc = new THREE.Color(hex); for (let i = 0; i < n; i++) { a[i * 3] = cc.r; a[i * 3 + 1] = cc.g; a[i * 3 + 2] = cc.b; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; };
        A(g, RB(1.5, 0.38, 0.6, 0.04), gr, 0, 0.21, 0);
        A(g, RB(1.58, 0.045, 0.66, 0.015), gd, 0, 0.022, 0);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) A(g, BX(0.07, 0.4, 0.07), gd, sx * 0.735, 0.22, sz * 0.285, 0, Math.PI / 4, 0);
        for (const sz of [-1, 1]) { A(g, BX(1.36, 0.016, 0.008), gd, 0, 0.385, sz * 0.302); A(g, BX(1.36, 0.007, 0.006), wl, 0, 0.371, sz * 0.304); }
        for (const sx of [-1, 1]) { A(g, BX(0.012, 0.2, 0.36), st, sx * 0.752, 0.22, 0); for (const y of [0.15, 0.22, 0.29]) A(g, BX(0.006, 0.022, 0.3), heat, sx * 0.759, y, 0); }
        const LV = [0x3e3020, 0x5e482a, 0x806438, 0xa2824a, 0xc4a25e, 0xe0c07a, 0xf2dba0, 0xfff7e2];
        for (const sz of [-1, 1]) {
          A(g, BX(0.62, 0.05, 0.012), M('polymer', 0x0b0c0e), 0, 0.1, sz * 0.302);
          LV.forEach((hx, i) => A(g, tint(BX(0.058, 0.026, 0.008), hx), vc, -0.245 + i * 0.07, 0.1, sz * 0.309));
          A(g, CY(0.075, 0.075, 0.016, 6, 'z'), gd, 0, 0.25, sz * 0.305, 0, 0, Math.PI / 6);
          A(g, CY(0.056, 0.056, 0.02, 6, 'z'), gr, 0, 0.25, sz * 0.307, 0, 0, Math.PI / 6);
        }
        const oc = new THREE.OctahedronGeometry(0.044, 0); oc.scale(0.78, 1.15, 0.5);
        A(g, oc, new THREE.MeshBasicMaterial({ color: 0xeefcff }), 0, 0.25, 0.322);
        for (const s of [-1, 1]) A(g, BX(0.05, 0.006, 0.006), new THREE.MeshBasicMaterial({ color: 0x9fe8ff }), s * 0.085, 0.25, 0.316);
      },
      lid(g, { A, BX, RB, CY, M }) {
        const gr = M('gunmetal', 0x20242a), gd = M('brass', 0xd9c08a), st = M('metal', 0xb9c0c8), dk = M('gunmetal', 0x121417), wl = new THREE.MeshBasicMaterial({ color: 0xfff1cf });
        A(g, RB(1.55, 0.1, 0.64, 0.04), gr, 0, 0.05, 0);
        A(g, RB(1.57, 0.02, 0.66, 0.01), gd, 0, 0.006, 0);
        for (const sz of [-1, 1]) A(g, BX(1.18, 0.01, 0.026), gd, 0, 0.101, sz * 0.25);
        // 가운데: 육각 금판 + 겹 갈매기(⏶)
        A(g, CY(0.17, 0.18, 0.03, 6, 'y'), gd, 0, 0.11, 0);
        A(g, CY(0.142, 0.142, 0.034, 6, 'y'), dk, 0, 0.112, 0);
        const a = 0.72, L = 0.13;
        for (const z0 of [-0.075, -0.005]) for (const s of [-1, 1]) A(g, BX(L, 0.012, 0.022), wl, s * L / 2 * Math.cos(a), 0.132, z0 + L / 2 * Math.sin(a), 0, s < 0 ? a : -a, 0);
        // 왼쪽: ION 시안 육각 결정 (강철 받침)
        A(g, CY(0.07, 0.078, 0.03, 6, 'y'), st, -0.52, 0.112, 0);
        A(g, CY(0.04, 0.048, 0.1, 6, 'y'), new THREE.MeshBasicMaterial({ color: 0x5ef0ff }), -0.52, 0.175, 0);
        A(g, CY(0.001, 0.04, 0.045, 6, 'y'), new THREE.MeshBasicMaterial({ color: 0xc8fbff }), -0.52, 0.247, 0);
        for (let i = 0; i < 3; i++) { const t = i / 3 * Math.PI * 2 + 0.5; A(g, BX(0.012, 0.05, 0.03), st, -0.52 + Math.cos(t) * 0.062, 0.145, Math.sin(t) * 0.062, 0, -t, 0); }
        // 오른쪽: NIGHTFALL 붉은 칼날 결정 둘 (검은 이빨 받침)
        A(g, CY(0.07, 0.078, 0.03, 6, 'y'), dk, 0.52, 0.112, 0);
        for (let i = 0; i < 5; i++) { const t = i / 5 * Math.PI * 2; A(g, CY(0.001, 0.014, 0.04, 4, 'y'), dk, 0.52 + Math.cos(t) * 0.066, 0.145, Math.sin(t) * 0.066); }
        const b1 = new THREE.OctahedronGeometry(0.05, 0); b1.scale(0.34, 1.9, 0.7); A(g, b1, new THREE.MeshBasicMaterial({ color: 0xff2a3a }), 0.52, 0.2, 0, 0, 0.3, -0.28);
        const b2 = new THREE.OctahedronGeometry(0.03, 0); b2.scale(0.34, 1.7, 0.7); A(g, b2, new THREE.MeshBasicMaterial({ color: 0x9a3cff }), 0.565, 0.16, 0.02, 0, 0.3, 0.42);
      },
    },
    // 배틀로얄: 올리브 탄약 상자 + 철 띠 + 주황 줄 + 마름모 표식 + 걸쇠
    br: {
      base(g, { A, BX, RB, M }) {
        const od = M('anod', 0x4f5a34), dk = M('anod', 0x2f3622), am = M('polymer', 0xf0a43a), st = M('gunmetal', 0x3a3d3a);
        A(g, RB(1.0, 0.6, 0.7, 0.03), od, 0, 0.31, 0);
        for (const x of [-0.42, 0.42]) A(g, RB(0.07, 0.62, 0.73, 0.01), dk, x, 0.31, 0);
        A(g, BX(1.02, 0.05, 0.72), dk, 0, 0.04, 0);
        for (const sz of [-1, 1]) { A(g, BX(0.6, 0.05, 0.006), am, 0, 0.47, sz * 0.352); A(g, BX(0.12, 0.12, 0.006), am, 0, 0.27, sz * 0.352, 0, 0, Math.PI / 4); A(g, BX(0.07, 0.07, 0.008), od, 0, 0.27, sz * 0.352, 0, 0, Math.PI / 4); }
        for (const x of [-0.25, 0.25]) A(g, BX(0.08, 0.1, 0.03), st, x, 0.56, 0.365);
        for (const sx of [-1, 1]) A(g, BX(0.03, 0.05, 0.22), st, sx * 0.515, 0.42, 0);
      },
      lid(g, { A, BX, RB, M }) {
        const od = M('anod', 0x56623a), dk = M('anod', 0x2f3622), st = M('gunmetal', 0x3a3d3a);
        A(g, RB(1.04, 0.1, 0.74, 0.03), od, 0, 0.05, 0);
        A(g, BX(1.05, 0.03, 0.06), dk, 0, 0.1, 0); A(g, BX(0.06, 0.03, 0.75), dk, 0, 0.1, 0);
        A(g, BX(0.26, 0.03, 0.05), st, 0, 0.13, 0.18); for (const x of [-0.12, 0.12]) A(g, BX(0.03, 0.05, 0.05), st, x, 0.115, 0.18);
      },
    },
    // 스페셜: 광택 검정 케이스 + 핑크·하늘 빛 테두리 + 크롬 모서리 + 마름모 엠블럼
    sp: {
      base(g, { A, BX, RB, M }) {
        const bk = M('polymer', 0x15151a), ch = M('metal', 0xd8dce0), pk = new THREE.MeshBasicMaterial({ color: 0xff4fb0 }), cy = new THREE.MeshBasicMaterial({ color: 0x46e6ff });
        A(g, RB(1.0, 0.6, 0.7, 0.06), bk, 0, 0.31, 0);
        for (const sz of [-1, 1]) { A(g, BX(0.9, 0.012, 0.006), pk, 0, 0.12, sz * 0.352); A(g, BX(0.9, 0.012, 0.006), cy, 0, 0.5, sz * 0.352); }
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) A(g, BX(0.06, 0.6, 0.06), ch, sx * 0.48, 0.31, sz * 0.33);
        for (const sx of [-1, 1]) { A(g, BX(0.006, 0.012, 0.6), pk, sx * 0.502, 0.12, 0); A(g, BX(0.006, 0.012, 0.6), cy, sx * 0.502, 0.5, 0); }
      },
      lid(g, { A, BX, RB, M }) {
        const bk = M('polymer', 0x1c1c22), ch = M('metal', 0xd8dce0), pk = new THREE.MeshBasicMaterial({ color: 0xff4fb0 });
        A(g, RB(1.04, 0.1, 0.74, 0.06), bk, 0, 0.05, 0);
        A(g, BX(0.2, 0.02, 0.2), ch, 0, 0.105, 0, 0, Math.PI / 4, 0); A(g, BX(0.13, 0.024, 0.13), pk, 0, 0.11, 0, 0, Math.PI / 4, 0);
      },
    },
    // 보급: 청회색 철 상자 + 주황 V 표시 + 뚜껑 위 묶인 낙하산 꾸러미
    sup: {
      base(g, { A, BX, RB, M }) {
        const bl = M('anod', 0x3d4c5a), dk = M('anod', 0x23303a), or = M('polymer', 0xff8a1e), st = M('gunmetal', 0x3a3d3a);
        A(g, RB(1.0, 0.6, 0.7, 0.02), bl, 0, 0.31, 0);
        for (const z of [-0.2, 0.2]) A(g, RB(1.03, 0.62, 0.05, 0.01), dk, 0, 0.31, z);
        for (const sz of [-1, 1]) for (let i = 0; i < 2; i++) { A(g, BX(0.26, 0.05, 0.006), or, -0.11, 0.26 + i * 0.14, sz * 0.352, 0, 0, 0.55); A(g, BX(0.26, 0.05, 0.006), or, 0.11, 0.26 + i * 0.14, sz * 0.352, 0, 0, -0.55); }
        for (const sx of [-1, 1]) A(g, BX(0.03, 0.06, 0.2), st, sx * 0.515, 0.45, 0);
      },
      lid(g, { A, BX, RB, CY, M }) {
        const bl = M('anod', 0x45566a), cl = M('cloth', 0xe9e2cf), or = M('cloth', 0xd65a1e), sp = M('cloth', 0x2a2a26);
        A(g, RB(1.04, 0.08, 0.74, 0.02), bl, 0, 0.04, 0);
        A(g, RB(0.6, 0.16, 0.42, 0.06), or, 0, 0.16, 0); A(g, RB(0.62, 0.05, 0.44, 0.02), cl, 0, 0.2, 0);
        for (const x of [-0.18, 0.18]) A(g, BX(0.04, 0.18, 0.45), sp, x, 0.15, 0);
      },
    },
    // v26 폭풍과 불씨: 그을린 무쇠 상자 — 왼쪽 반은 청백 번개(폭풍선), 오른쪽 반은 주황 불씨 균열(불씨 공방)
    //  · 가운데 세로 이음매에서 두 빛이 맞부딪힘 · 모서리 쇠 덧판과 리벳 · 뚜껑 위 둥근 판에 번개와 불꽃이 반씩
    ss: {
      base(g, { A, BX, RB, SPH, M }) {
        const ir = M('gunmetal', 0x2a2a2e), dk = M('gunmetal', 0x17171a), st = M('gunmetal', 0x45454c), bl = new THREE.MeshBasicMaterial({ color: 0x8fdcff }), bw = new THREE.MeshBasicMaterial({ color: 0xe6f7ff }), or = new THREE.MeshBasicMaterial({ color: 0xff7a1a }), oy = new THREE.MeshBasicMaterial({ color: 0xffc04a });
        A(g, RB(1.0, 0.6, 0.7, 0.03), ir, 0, 0.31, 0); A(g, BX(1.03, 0.05, 0.73), dk, 0, 0.025, 0); A(g, BX(1.02, 0.03, 0.72), st, 0, 0.6, 0);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) { A(g, BX(0.07, 0.63, 0.07), dk, sx * 0.48, 0.31, sz * 0.33); for (const y of [0.1, 0.31, 0.52]) A(g, SPH(0.014, 6, 4), st, sx * 0.515, y, sz * 0.33); }
        A(g, BX(0.035, 0.6, 0.735), dk, 0, 0.31, 0);
        // 번개 (꺾은선) — 앞뒤 면 왼쪽
        const zig = (pts, sz, m, w) => { for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], L = Math.hypot(x1 - x0, y1 - y0); A(g, BX(L + w, w, 0.006), m, (x0 + x1) / 2, (y0 + y1) / 2, sz * 0.352, 0, 0, Math.atan2(y1 - y0, x1 - x0)); } };
        for (const sz of [-1, 1]) {
          zig([[-0.36, 0.56], [-0.29, 0.44], [-0.36, 0.38], [-0.26, 0.24], [-0.31, 0.18], [-0.2, 0.06]], sz, bl, 0.022); zig([[-0.36, 0.56], [-0.29, 0.44], [-0.36, 0.38], [-0.26, 0.24], [-0.31, 0.18], [-0.2, 0.06]], sz * 1.01, bw, 0.008);
          zig([[-0.29, 0.44], [-0.17, 0.4], [-0.12, 0.3]], sz, bl, 0.012); zig([[-0.26, 0.24], [-0.14, 0.2]], sz, bl, 0.01);
          // 불씨 균열 — 아래에서 위로 갈라짐 + 불티 점
          zig([[0.3, 0.05], [0.26, 0.16], [0.31, 0.25], [0.25, 0.36], [0.29, 0.47]], sz, or, 0.018); zig([[0.26, 0.16], [0.16, 0.21], [0.12, 0.31]], sz, or, 0.012); zig([[0.31, 0.25], [0.4, 0.32], [0.38, 0.42]], sz, or, 0.012); zig([[0.3, 0.05], [0.26, 0.16], [0.31, 0.25]], sz * 1.01, oy, 0.006);
          for (const [x, y] of [[0.18, 0.44], [0.36, 0.53], [0.42, 0.18], [0.14, 0.1], [0.22, 0.55]]) A(g, SPH(0.009, 6, 4), oy, x, y, sz * 0.353);
        }
        // 옆면: 왼쪽 파랑 · 오른쪽 주황 띠 + 손잡이
        for (const sx of [-1, 1]) { const m = sx < 0 ? bl : or; A(g, BX(0.006, 0.014, 0.6), m, sx * 0.502, 0.55, 0); A(g, BX(0.006, 0.014, 0.6), m, sx * 0.502, 0.08, 0); A(g, BX(0.04, 0.05, 0.24), dk, sx * 0.52, 0.42, 0); }
        // 가운데 이음매 빛 (위아래로 두 빛이 섞임)
        for (const sz of [-1, 1]) { A(g, BX(0.008, 0.26, 0.006), bl, -0.006, 0.42, sz * 0.37); A(g, BX(0.008, 0.26, 0.006), or, 0.006, 0.18, sz * 0.37); }
      },
      lid(g, { A, BX, RB, CY, SPH, TOR, M }) {
        const ir = M('gunmetal', 0x303034), dk = M('gunmetal', 0x1c1c20), st = M('gunmetal', 0x4a4a52), bl = new THREE.MeshBasicMaterial({ color: 0xbfeaff }), or = new THREE.MeshBasicMaterial({ color: 0xffa040 }), oy = new THREE.MeshBasicMaterial({ color: 0xffd27a });
        A(g, RB(1.04, 0.1, 0.74, 0.03), ir, 0, 0.05, 0); A(g, BX(0.035, 0.105, 0.75), dk, 0, 0.05, 0);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) A(g, BX(0.12, 0.11, 0.12), dk, sx * 0.47, 0.05, sz * 0.32);
        // 둥근 엠블럼 판 + 테 (반은 파랑 · 반은 주황)
        A(g, CY(0.2, 0.21, 0.04, 32, 'y'), dk, 0, 0.12, 0); A(g, TOR(0.205, 0.012, 6, 16, Math.PI), bl, 0, 0.142, 0, -Math.PI / 2, 0, Math.PI / 2); A(g, TOR(0.205, 0.012, 6, 16, Math.PI), or, 0, 0.142, 0, -Math.PI / 2, 0, -Math.PI / 2);
        A(g, BX(0.012, 0.01, 0.38), st, 0, 0.144, 0);
        // 번개 (왼쪽 반)
        for (const [x, z, r, l] of [[-0.1, -0.1, 0.9, 0.13], [-0.09, 0.0, -0.6, 0.12], [-0.1, 0.09, 0.9, 0.12]]) A(g, BX(l, 0.012, 0.03), bl, x, 0.15, z, 0, r, 0);
        // 불꽃 (오른쪽 반): 방울 셋
        for (const [x, z, s, m] of [[0.1, 0.03, 0.06, or], [0.1, -0.05, 0.035, oy], [0.14, 0.06, 0.03, or]]) { const f = SPH(s, 10, 8); f.scale(0.7, 0.35, 1.5); A(g, f, m, x, 0.15, z); }
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; A(g, SPH(0.012, 6, 4), st, Math.cos(a) * 0.24, 0.11, Math.sin(a) * 0.24); }
      },
    },
    // v31 중화기 상자: 국방색 탄약 궤 + 강철 모서리 · 아래 경고 줄무늬 · 앞면 박격포탄 스텐실(왼쪽)과 붉은 신호탄 표지(오른쪽) · 주황 이음매 빛
    //  뚜껑: 강철 모서리 · 걸쇠 · 가운데 낙하산에 매달린 작은 장갑차 엠블럼(플레어 보급) + 양옆 내려오는 주황 꺾쇠 · 끈으로 묶은 신호탄 두 발
    hv: {
      base(g, { A, BX, RB, CY, SPH, TOR, M }) {
        const od = M('polymer', 0x4f5a2a), odk = M('polymer', 0x3b4320), st = M('gunmetal', 0x2a2d28), stl = M('gunmetal', 0x5c6058), yl = M('polymer', 0xe2b41e), bk = M('polymer', 0x191a15), rp = M('cloth', 0x8c7b54);
        const og = new THREE.MeshBasicMaterial({ color: 0xff7a2e }), oy = new THREE.MeshBasicMaterial({ color: 0xffc070 }), rd = new THREE.MeshBasicMaterial({ color: 0xff3a26 }), wh = new THREE.MeshBasicMaterial({ color: 0xf2ead2 });
        A(g, RB(1.0, 0.6, 0.7, 0.025), od, 0, 0.31, 0); A(g, BX(1.04, 0.06, 0.74), st, 0, 0.03, 0);
        for (const y of [0.21, 0.43]) A(g, BX(1.012, 0.018, 0.712), odk, 0, y, 0);   // 판자 이음 띠
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          A(g, BX(0.08, 0.62, 0.08), st, sx * 0.48, 0.31, sz * 0.33);
          for (const y of [0.1, 0.31, 0.52]) { A(g, SPH(0.012, 6, 4), stl, sx * 0.522, y, sz * 0.33); A(g, SPH(0.012, 6, 4), stl, sx * 0.48, y, sz * 0.372); }
        }
        for (const sz of [-1, 1]) {
          const z = sz * 0.352;
          // 아래 경고 줄무늬
          A(g, BX(0.8, 0.075, 0.006), bk, 0, 0.1, z); for (let i = -5; i <= 5; i++) A(g, BX(0.03, 0.07, 0.007), yl, i * 0.072, 0.1, z, 0, 0, 0.55);
          // 왼쪽: 박격포탄 스텐실 (머리 위 · 꼬리 날개 아래)
          const sh = SPH(0.055, 14, 10); sh.scale(1, 2.0, 0.12); A(g, sh, wh, -0.26, 0.39, z);
          A(g, BX(0.026, 0.1, 0.006), wh, -0.26, 0.24, z); A(g, BX(0.1, 0.022, 0.006), wh, -0.26, 0.2, z);
          for (const s of [-1, 1]) A(g, BX(0.06, 0.018, 0.006), wh, -0.26 + s * 0.04, 0.225, z, 0, 0, s * 0.7);
          A(g, BX(0.13, 0.012, 0.006), wh, -0.26, 0.49, z); A(g, BX(0.13, 0.012, 0.006), wh, -0.26, 0.29, z);   // 위아래 눈금
          // 오른쪽: 붉은 신호탄 표지 (검은 원판 + 붉은 테 + 별 터짐)
          A(g, CY(0.115, 0.115, 0.008, 28, 'z'), bk, 0.25, 0.34, z); A(g, TOR(0.105, 0.011, 6, 28), rd, 0.25, 0.34, z * 1.012);
          for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.13, L = i % 2 ? 0.06 : 0.115, w = i % 2 ? 0.01 : 0.016; A(g, BX(L, w, 0.006), i % 2 ? oy : rd, 0.25 + Math.cos(a) * (0.035 + L / 2), 0.34 + Math.sin(a) * (0.035 + L / 2), z * 1.016, 0, 0, a); if (!(i % 2)) A(g, SPH(0.011, 6, 4), oy, 0.25 + Math.cos(a) * 0.168, 0.34 + Math.sin(a) * 0.168, z * 1.012); }
          A(g, SPH(0.024, 10, 8), oy, 0.25, 0.34, z * 1.01);
          // 가운데 주황 이음매 빛
          A(g, BX(0.01, 0.3, 0.006), og, 0, 0.34, sz * 0.355); A(g, BX(0.004, 0.3, 0.007), oy, 0, 0.34, sz * 0.356);
        }
        // 옆면: 밧줄 손잡이 + 고정쇠 + 주황 띠
        for (const sx of [-1, 1]) {
          for (const z of [-0.12, 0.12]) A(g, BX(0.04, 0.05, 0.05), st, sx * 0.515, 0.46, z);
          A(g, TOR(0.12, 0.014, 6, 14, Math.PI), rp, sx * 0.535, 0.46, 0, 0, Math.PI / 2, Math.PI);
          A(g, BX(0.006, 0.014, 0.6), og, sx * 0.502, 0.56, 0); A(g, BX(0.006, 0.014, 0.6), og, sx * 0.502, 0.07, 0);
        }
      },
      lid(g, { A, BX, RB, CY, SPH, M }) {
        const od = M('polymer', 0x56622e), odk = M('polymer', 0x3b4320), st = M('gunmetal', 0x2a2d28), stl = M('gunmetal', 0x5c6058), cl = M('cloth', 0xe0662a), cl2 = M('cloth', 0xf0e6cc), ar = M('gunmetal', 0x3d4426), fl = M('polymer', 0xc8281e), br = M('brass', 0xd9b048), sp = M('cloth', 0x2a2820);
        const og = new THREE.MeshBasicMaterial({ color: 0xff7a2e }), oy = new THREE.MeshBasicMaterial({ color: 0xffc070 });
        A(g, RB(1.05, 0.1, 0.75, 0.025), od, 0, 0.05, 0);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) A(g, BX(0.12, 0.115, 0.12), st, sx * 0.47, 0.05, sz * 0.32);
        for (const x of [-0.3, 0.3]) { A(g, BX(0.08, 0.09, 0.025), stl, x, 0.0, 0.385); A(g, BX(0.03, 0.03, 0.03), st, x, -0.04, 0.392); A(g, BX(0.1, 0.03, 0.03), st, x, 0.03, -0.385); }
        // 가운데 판 + 주황 테
        A(g, RB(0.52, 0.03, 0.38, 0.01), odk, 0, 0.115, 0);
        for (const sz of [-1, 1]) A(g, BX(0.5, 0.006, 0.01), og, 0, 0.132, sz * 0.18); for (const sx of [-1, 1]) A(g, BX(0.01, 0.006, 0.36), og, sx * 0.25, 0.132, 0);
        // 낙하산 엠블럼: 주황·흰 조각 반구 + 줄 넷 + 작은 장갑차
        for (let i = 0; i < 8; i++) A(g, SPH(0.11, 3, 6, 0, Math.PI / 2, i / 8 * TAU, TAU / 8), i % 2 ? cl2 : cl, 0, 0.215, 0);
        A(g, BX(0.1, 0.035, 0.15), ar, 0, 0.147, 0); A(g, CY(0.028, 0.03, 0.022, 10, 'y'), ar, 0, 0.175, -0.01); A(g, BX(0.008, 0.008, 0.06), st, 0, 0.18, 0.03);
        for (const s of [-1, 1]) { A(g, BX(0.004, 0.064, 0.004), sp, s * 0.07, 0.19, 0, 0, 0, s * 0.95); A(g, BX(0.004, 0.064, 0.004), sp, 0, 0.19, s * 0.07, -s * 0.95, 0, 0); }
        // 양옆: 아래로 내려오는 겹 꺾쇠 (보급이 떨어짐)
        for (const sx of [-1, 1]) for (const [y, m] of [[0, og], [0.065, oy]]) for (const s of [-1, 1]) A(g, BX(0.07, 0.008, 0.016), m, sx * 0.165 + s * 0.024, 0.134, -0.06 + y, 0, s * 0.75, 0);
        // 끈으로 묶은 신호탄 두 발 (뚜껑 오른쪽 위)
        for (const x of [0.355, 0.405]) { A(g, CY(0.022, 0.022, 0.15, 12, 'z'), fl, x, 0.124, -0.12); A(g, CY(0.024, 0.024, 0.025, 12, 'z'), br, x, 0.124, -0.205); }
        A(g, BX(0.11, 0.052, 0.014), sp, 0.38, 0.124, -0.12);
      },
    },
    // v46 첫 해 상자: 붉은 비단 복주머니 — 금 수 테를 두른 둥근 몸(주름 열여섯) · 앞뒤 금 해 판과 파도 · 놋쇠 소반 받침 / 뚜껑 = 주름 잡아 묶은 목 + 꼰 금 끈 + 매듭 · 술
    ny27: {
      dim: { lidY: 0.56, sw: 0.6, sd: 0.5 },
      base(g, { A, BX, CY, SPH, TOR, M }) {
        const silk = M('cloth', 0xc2242c), dk = M('cloth', 0x8e141c), gd = M('brass', 0xe9b84c), nv = M('cloth', 0x1c2a5e), wh = M('cloth', 0xf6efe0), wood = M('wood', 0x3a1c12), sun = new THREE.MeshBasicMaterial({ color: 0xff8a3a }), ray = new THREE.MeshBasicMaterial({ color: 0xffd98a });
        A(g, CY(0.46, 0.4, 0.05, 8, 'y'), wood, 0, 0.055, 0); A(g, TOR(0.44, 0.014, 6, 8), gd, 0, 0.08, 0, Math.PI / 2, 0, 0); for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * TAU; A(g, CY(0.03, 0.045, 0.06, 8, 'y'), wood, Math.cos(a) * 0.32, 0.02, Math.sin(a) * 0.32); }
        // 몸: 주름이 위로 모이는 둥근 주머니
        const N = 64, V = [], I = [], L = [[0.085, 0.2], [0.1, 0.33], [0.15, 0.43], [0.24, 0.49], [0.34, 0.475], [0.43, 0.4], [0.5, 0.31], [0.56, 0.25]];
        L.forEach(([y, r], i) => { const pl = 0.035 * Math.max(0, (i - 3) / 4); for (let j = 0; j <= N; j++) { const a = j / N * TAU, q = r * (1 + pl * Math.cos(a * 16)); V.push(Math.sin(a) * q, y, Math.cos(a) * q * 0.84); } });
        for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + N + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(V.length / 3 * 2), 2)); geo.setIndex(I); geo.computeVertexNormals(); A(g, geo, silk);
        for (const [y, r, m, w] of [[0.118, 0.382, nv, 0.03], [0.15, 0.436, gd, 0.011], [0.088, 0.3, gd, 0.011]]) { const t = TOR(r, w, 8, 48); t.scale(1, 0.84, 1); A(g, t, m, 0, y, 0, Math.PI / 2, 0, 0); }
        // 앞뒤: 금 테 둥근 판 + 떠오르는 해 · 빛살 · 산 · 파도
        for (const s of [1, -1]) {
          const o = new THREE.Group(); o.position.set(0, 0.3, s * 0.405); o.rotation.set(-s * 0.12, s > 0 ? 0 : Math.PI, 0); g.add(o);
          A(o, CY(0.16, 0.16, 0.02, 36, 'z'), nv); A(o, TOR(0.16, 0.014, 8, 40), gd, 0, 0, 0.008);
          for (let i = 0; i < 11; i++) { const a = lerp(-1.35, 1.35, i / 10), R = i % 2 ? 0.095 : 0.11; A(o, BX(0.009, 0.045, 0.006), ray, Math.sin(a) * R, 0.0 + Math.cos(a) * R, 0.013, 0, 0, -a); }
          A(o, CY(0.062, 0.062, 0.014, 28, 'z'), sun, 0, 0, 0.012); A(o, TOR(0.064, 0.006, 6, 30), gd, 0, 0, 0.016);
          for (const [x, y, q, m] of [[-0.06, -0.055, 0.055, dk], [0.062, -0.058, 0.05, dk], [0, -0.07, 0.062, M('cloth', 0x2a5a8a)]]) { const c = SPH(q, 16, 8, 0, TAU, 0, Math.PI / 2); c.scale(1, 0.85, 0.28); A(o, c, m, x, y - 0.02, 0.012); }
          for (let i = -2; i <= 2; i++) A(o, TOR(0.022, 0.005, 6, 12, Math.PI), wh, i * 0.04, -0.105 + Math.abs(i) * 0.006, 0.02);
        }
      },
      lid(g, { A, BX, CY, SPH, TOR, M }) {
        const silk = M('cloth', 0xd23038), inn = M('cloth', 0x8e141c), gd = M('brass', 0xf0c05a), cord = M('cloth', 0xe9b84c), jd = M('metal', 0x6ad8a8), red = M('cloth', 0xe0484a), blue = M('cloth', 0x2f6fb0), N = 96;
        const skirt = (L, m, side) => { const V = [], I = []; L.forEach(([y, r, pl]) => { for (let j = 0; j <= N; j++) { const a = j / N * TAU, q = r * (1 + pl * Math.cos(a * 16)); V.push(Math.sin(a) * q, y + pl * 0.06 * Math.cos(a * 8), Math.cos(a) * q * 0.84); } }); for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + N + 1; if (side) I.push(a, b, a + 1, a + 1, b, b + 1); else I.push(a, a + 1, b, a + 1, b + 1, b); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(V.length / 3 * 2), 2)); q.setIndex(I); q.computeVertexNormals(); A(g, q, m); };
        skirt([[0, 0.25, 0.035], [0.04, 0.2, 0.05], [0.075, 0.175, 0.06], [0.12, 0.23, 0.1], [0.18, 0.31, 0.15], [0.215, 0.335, 0.17]], silk); skirt([[0.075, 0.165, 0.06], [0.12, 0.21, 0.1], [0.18, 0.29, 0.15], [0.214, 0.33, 0.17]], inn, true);
        for (const [y, r] of [[0.062, 0.19], [0.086, 0.188]]) { const t = TOR(r, 0.014, 8, 40); t.scale(1, 0.86, 1); A(g, t, cord, 0, y, 0, Math.PI / 2, 0, 0); }
        // 앞 매듭: 고리 여섯 + 금 구슬 · 양쪽 늘어진 끈 · 옥 · 술
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, t = TOR(0.03, 0.008, 6, 16); t.scale(0.75, 1.15, 1); const o = new THREE.Group(); o.position.set(Math.sin(a) * 0.036, 0.074 + Math.cos(a) * 0.036, 0.2); o.rotation.z = -a; g.add(o); A(o, t, cord); } A(g, SPH(0.02, 12, 9), gd, 0, 0.074, 0.212);
        for (const [s, m] of [[1, red], [-1, blue]]) { A(g, BX(0.009, 0.15, 0.009), cord, s * 0.045, 0.0, 0.265, -0.75, 0, s * 0.3); A(g, SPH(0.021, 12, 9), jd, s * 0.07, -0.065, 0.33); A(g, CY(0.011, 0.019, 0.1, 10, 'y'), m, s * 0.07, -0.13, 0.335); A(g, TOR(0.014, 0.004, 5, 12), gd, s * 0.07, -0.092, 0.333, Math.PI / 2, 0, 0); }
      },
    },
    // 크리스마스(v20): 빨간 선물 상자 + 금 리본 십자 + 초록 테 + 뚜껑 위 큰 금 리본 매듭과 꼬리 · 흰 눈 테
    xmas: {
      base(g, { A, BX, RB, M }) {
        const rd = M('polymer', 0xb8141e), gd = M('brass', 0xe2bd58), gr = M('cloth', 0x1d5a33), sn = M('cloth', 0xf4f6f8);
        A(g, RB(1.0, 0.6, 0.7, 0.03), rd, 0, 0.31, 0);
        for (const sz of [-1, 1]) A(g, BX(0.14, 0.6, 0.012), gd, 0, 0.31, sz * 0.352);
        for (const sx of [-1, 1]) A(g, BX(0.012, 0.6, 0.14), gd, sx * 0.502, 0.31, 0);
        A(g, BX(1.02, 0.04, 0.72), gr, 0, 0.03, 0);
        for (const sz of [-1, 1]) for (const x of [-0.32, 0.32]) A(g, BX(0.05, 0.05, 0.01), sn, x, 0.45, sz * 0.354, 0, 0, Math.PI / 4);   // 눈꽃 점
      },
      lid(g, { A, BX, RB, CY, TOR, M }) {
        const rd = M('polymer', 0xc41a24), gd = M('brass', 0xe2bd58), sn = M('cloth', 0xf4f6f8);
        A(g, RB(1.05, 0.1, 0.75, 0.03), rd, 0, 0.05, 0);
        A(g, BX(1.06, 0.105, 0.14), gd, 0, 0.05, 0); A(g, BX(0.14, 0.105, 0.76), gd, 0, 0.05, 0);
        A(g, RB(1.07, 0.025, 0.77, 0.012), sn, 0, 0.1, 0);   // 뚜껑 위 쌓인 눈
        for (const s of [-1, 1]) { const loop = TOR(0.11, 0.032, 8, 16); A(g, loop, gd, s * 0.11, 0.2, 0, Math.PI / 2, s * 0.5, 0); A(g, BX(0.06, 0.02, 0.24), gd, s * 0.08, 0.13, 0.16, 0.3, s * 0.4, 0); }
        A(g, CY(0.05, 0.05, 0.06, 10, 'y'), gd, 0, 0.16, 0);
      },
    },
    // 차량: 탄소 케이스 + 금 테 + 뚜껑 위 금 핸들 엠블럼 + 하늘색 빛 줄
    veh: {
      base(g, { A, BX, RB, M }) {
        const cb = M('polymer', 0x18191c), gd = M('brass', 0xd8b04a), cy = new THREE.MeshBasicMaterial({ color: 0x46c8ff });
        A(g, RB(1.0, 0.6, 0.7, 0.04), cb, 0, 0.31, 0);
        for (const sz of [-1, 1]) { A(g, BX(1.0, 0.025, 0.012), gd, 0, 0.6, sz * 0.352); A(g, BX(1.0, 0.025, 0.012), gd, 0, 0.03, sz * 0.352); A(g, BX(0.7, 0.012, 0.006), cy, 0, 0.32, sz * 0.355); }
        for (const sx of [-1, 1]) A(g, BX(0.012, 0.58, 0.72), gd, sx * 0.5, 0.31, 0);
      },
      lid(g, { A, BX, RB, CY, TOR, M }) {
        const cb = M('polymer', 0x1d1e22), gd = M('brass', 0xd8b04a);
        A(g, RB(1.04, 0.1, 0.74, 0.04), cb, 0, 0.05, 0);
        A(g, TOR(0.14, 0.02, 8, 28), gd, 0, 0.11, 0, Math.PI / 2, 0, 0); A(g, CY(0.04, 0.04, 0.03, 16, 'y'), gd, 0, 0.11, 0);
        for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + Math.PI / 2; A(g, BX(0.13, 0.015, 0.025), gd, Math.cos(a) * 0.075, 0.11, Math.sin(a) * 0.075, 0, -a, 0); }
      },
    },
  };
  // ---------- 썸네일(오프스크린 렌더 → 그림) ----------
  const THUMB = {};
  // v41.6 실제 차 모델(05_models_vskin_real.js)을 늦게 받으면: 받기 전 기본 세단으로 그린 썸네일을 지우고 상점이 열려 있으면 다시 그림
  function vehReady(id) { delete THUMB['veh:' + id]; for (const k in THUMB) if (k.startsWith('vp:' + id + ':')) delete THUMB[k];
    for (const im of document.querySelectorAll('#vpDock img[data-vpc]')) { const [s, ch] = JSON.parse(im.dataset.vpc); if (s === id) im.src = vehPaintSrc(s, ch); }   // 도색 바의 무늬 견본
    const b = $('shopBody'); if (b && b.offsetParent) render();
    { const w = $('whGrid'); if (w && w.offsetParent) for (const im of w.querySelectorAll('img[data-vth]')) if (im.dataset.vth === id) { const u = vehThumb(id); if (u) im.src = u; } }   // v42.9 창고 차 목록: 그 차 카드 그림만 바꿈 (예전엔 기본 차 그림으로 남았음)
    //  v42.1 로비 진열대(창고 · 진화)가 받기 전 모양(차종 기본)을 띄우고 있었으면 받은 모양으로 다시 — sc.vk 도 지움 (같은 차면 색만 바꾸는 지름길을 타지 않게)
    try { const L = typeof Lobby !== 'undefined' && Lobby, k = L && L.scKey; if (k && k.includes('"skin":"' + id + '"')) { L.scKey = null; if (L.sc) L.sc.vk = null; L.show(JSON.parse(k)); } } catch (e) { console.warn(e); } }
  function thumb(key, make, W, H, dir, fr) {   // fr: 정해 둔 틀(서 있는 사람 — 05_models.js iconShot)
    if (THUMB[key] !== undefined) return THUMB[key];
    let u; try { u = Models._render(make(), W, H, dir, fr); } catch (e) { console.warn('썸네일 실패', key, e); u = ''; }
    if (u === null) return '';   // 화면(GL)이 끊긴 동안: 저장하지 않고 다음에 다시 그림 (05_models.js renderIcon)
    return (THUMB[key] = u);
  }
  const crateThumb = (box) => thumb('crate:' + box, () => crate(box).root, 200, 160, [0.9, 0.75, 1.3]);
  const vehThumb = (id) => { const V = VSKINS[id]; if (V.real && typeof RealCars !== 'undefined') RealCars.need(id);   // v41.7 실제 차: 아직 안 받았으면 바로 받기 (받으면 vehReady 가 다시 그림)
    return thumb('veh:' + id, () => VehModels.instance(V.veh, id).root, 240, 140, V.veh === 'sedan' || V.veh === 'buggy' || V.veh === 'coupe' || V.veh === 'uaz' || V.veh === 'pickup' || V.veh === 'brdm' ? [1.2, 0.55, 1.0] : [1.3, 0.45, 0.6]); };
  // v42.92 도색 바의 무늬 견본: 이 차에 그 도색 · 무늬를 입힌 작은 3D 그림 (ch = { c, fx, p } — 로비 프레임마다 하나씩 그려 넣음 · 그리는 동안은 같은 무늬의 앞 그림)
  let vpHold = null; const VPL = {}, VPW = Math.round(clamp(48 * (window.devicePixelRatio || 1), 72, 144));   // vpHold: 마지막 견본의 재질은 다음 것을 그릴 때까지 쥐고 있음 — 바로 버리면 셰이더 프로그램도 지워져 견본마다 다시 컴파일 (PC 250 ms)
  const vpKey = (id, ch) => 'vp:' + id + ':' + [ch.c || 0, ch.fx || '', ch.p || ''].join('|');
  function vehPaintSrc(id, ch) {
    const k = vpKey(id, ch), l = id + '|' + ch.p, V = VSKINS[id]; if (V.real && typeof RealCars !== 'undefined') RealCars.need(id);
    const u = queued(k, () => { let P = null; const s = thumb(k, () => { P = VehModels.instance(V.veh, id); VehPaint.set(P, ch); return P.root; }, VPW, Math.round(VPW * 0.6), [1.25, 0.5, 0.62]); if (P && P.vpMat) { if (vpHold) vpHold.dispose(); vpHold = P.vpMat; } if (s) VPL[l] = s; return s; });
    return u === BLANK ? VPL[l] || u : (VPL[l] = u);
  }
  function vehPaintImgEl(id, ch) { const im = document.createElement('img'); im.dataset.th = vpKey(id, ch); im.dataset.vpc = JSON.stringify([id, ch]); im.alt = ''; im.src = vehPaintSrc(id, ch); return im; }
  const vehBaseThumb = (type) => thumb('vehb:' + type, () => VehModels.instance(type).root, 240, 140, type === 'sedan' || type === 'buggy' || type === 'coupe' || type === 'uaz' || type === 'pickup' || type === 'brdm' ? [1.2, 0.55, 1.0] : [1.3, 0.45, 0.6]);
  // 총기 스킨 썸네일 (id 없으면 기본 총). 목록은 한꺼번에 렌더하면 휴대폰에서 끊기므로
  //  아직 없는 그림은 빈 칸으로 두고 로비 프레임마다 하나씩 그려 넣는다(<img data-th>)
  const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', TQ = [];
  const gkey = (gun, id) => 'gs:' + gun + ':' + (id || '');
  const gunThumb = (gun, id) => thumb(gkey(gun, id), () => buildGunMesh(gun, {}, id || null, 'hi'), 240, 104, [-1, 0.22, 0.12]);
  // 대기열: [열쇠, 그리는 함수] — 총기 스킨·헬멧·가방 스킨 썸네일이 같이 쓴다
  function queued(k, make) { if (THUMB[k] !== undefined) return THUMB[k] || BLANK; if (!TQ.some((q) => q[0] === k)) TQ.push([k, make]); return BLANK; }
  const gunSrc = (gun, id) => queued(gkey(gun, id), () => gunThumb(gun, id));
  const gunImg = (gun, id) => `<img data-th="${gkey(gun, id)}" src="${gunSrc(gun, id)}" alt="">`;
  function gunImgEl(gun, id) { const im = document.createElement('img'); im.dataset.th = gkey(gun, id); im.src = gunSrc(gun, id); im.alt = ''; return im; }
  // v23 헬멧·가방 스킨 썸네일 (slot 'helmet'·'pack', id 없으면 기본 모습, lv = 보여 줄 레벨) — 가방은 등 쪽에서
  const grKey = (slot, id, lv) => 'gr:' + slot + lv + ':' + (id || '');
  const gearSrc = (slot, id, lv = 3) => queued(grKey(slot, id, lv), () => thumb(grKey(slot, id, lv), () => Gear.thumb(slot, lv, id), 200, 200, slot === 'pack' ? [-0.7, 0.32, -1] : [0.75, 0.38, 1]));
  const gearImg = (slot, id, lv = 3) => `<img data-th="${grKey(slot, id, lv)}" src="${gearSrc(slot, id, lv)}" alt="">`;
  function gearImgEl(slot, id, lv = 3) { const im = document.createElement('img'); im.dataset.th = grKey(slot, id, lv); im.src = gearSrc(slot, id, lv); im.alt = ''; return im; }
  // v23 근접 무기 스킨 썸네일 (모양이 바뀌므로 옆모습 그림 · id 없으면 기본 무기) — 목록은 대기열, 경기 중 내 무기 칸은 바로(meleeThumb)
  const msKey = (melee, id) => 'ms:' + melee + ':' + (id || '');
  const meleeThumb = (melee, id) => thumb(msKey(melee, id), () => MeleeSkin.model(melee, id || null), 240, 120, [-1, 0.3, 0.08]);
  const meleeThumbCached = (melee, id) => THUMB[msKey(melee, id)] || null;   // 경기 중: 미리 그려 둔 것만 (없으면 null → 기본 아이콘)
  const meleeSrc = (melee, id) => queued(msKey(melee, id), () => meleeThumb(melee, id));
  const meleeImg = (melee, id) => `<img data-th="${msKey(melee, id)}" src="${meleeSrc(melee, id)}" alt="">`;
  function meleeImgEl(melee, id) { const im = document.createElement('img'); im.dataset.th = msKey(melee, id); im.src = meleeSrc(melee, id); im.alt = ''; return im; }
  const meleeOfSlot = (slot) => (/^m_/.test(slot || '') ? slot.slice(2) : null);
  // v26 투척 무기·회복 아이템 스킨 썸네일 (모양이 바뀌므로 비스듬한 그림 · id 없으면 기본 아이템)
  const itKey = (item, id) => 'it:' + item + ':' + (id || '');
  const itemThumb = (item, id) => thumb(itKey(item, id), () => ItemSkin.model(item, id || null), 200, 200, [0.7, 0.45, 1]);
  const itemSrc = (item, id) => queued(itKey(item, id), () => itemThumb(item, id));
  const itemImg = (item, id) => `<img data-th="${itKey(item, id)}" src="${itemSrc(item, id)}" alt="">`;
  function itemImgEl(item, id) { const im = document.createElement('img'); im.dataset.th = itKey(item, id); im.src = itemSrc(item, id); im.alt = ''; return im; }
  const itemOfSlot = (slot) => (/^[th]_/.test(slot || '') ? slot.slice(2) : null);
  // v26 투척·회복 스킨 혜택 글: 울트라레어 = 전용 동작 · 슈퍼레어 = 살펴보기 · 그 밖에 꼬리·연기·회복 효과가 있으면 효과
  const itemPerk = (id) => { const S = Body.SKINS[id], D = S && ISHAPE[S.shape]; if (!D) return ''; const A = IAnim.SPEC[S.shape], tf = typeof ThrowFx !== 'undefined' && ThrowFx.ofSkin(id), fx = tf && (tf.toss || D.toss) ? '던질 때·터질 때 효과' : tf ? '터질 때 효과' : '효과'; return A && A.full ? '전용 동작 · ' + fx : A ? '살펴보기 · ' + fx : tf || D.trail || D.burst || D.heal || D.smoke ? fx : ''; };   // v30.8 투척 스킨 효과
  function pump() { if (!TQ.length) return; const [k, make] = TQ.shift(), src = make() || BLANK; if (THUMB[k] === undefined) { TQ.unshift([k, make]); return; } document.querySelectorAll(`img[data-th="${k}"]`).forEach((im) => { im.src = src; }); }   // 못 그렸으면(화면이 끊김) 다음에 다시
  // ---------- 아이콘 ----------
  const SLOT_NAME = { hat: '모자', top: '상의', bottom: '하의', shoes: '신발', gloves: '장갑', chute: '낙하산', helmet: '헬멧 스킨 · 모든 레벨', pack: '가방 스킨 · 모든 레벨',
    m_knife: '식칼 스킨 · 모양이 바뀜', m_machete: '마체테 스킨 · 모양이 바뀜', m_pan: '프라이팬 스킨 · 모양이 바뀜', m_crowbar: '쇠지렛대 스킨 · 모양이 바뀜' };
  for (const s of Body.SLOTS) if (s.item) SLOT_NAME[s.id] = s.name + ' 스킨 · 모양이 바뀜';   // v26 투척·회복 아이템
  const hexs = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0').slice(-6);
  function skinFill(S) { if (S.ico) return `url(#${S.ico})`; const c = S.color !== undefined ? S.color : (S.colors ? S.colors[0] : 0x888888); return hexs(c); }
  function skinSvg(id) {
    const S = Body.SKINS[id]; if (!S) return '';
    if (S.slot === 'helmet' || S.slot === 'pack') return gearImg(S.slot, id);
    if (meleeOfSlot(S.slot)) return meleeImg(meleeOfSlot(S.slot), id);   // v23 근접 무기: 모양 그림
    if (itemOfSlot(S.slot)) return itemImg(itemOfSlot(S.slot), id);   // v26 투척·회복 아이템: 모양 그림
    const second = S.sole !== undefined ? hexs(S.sole) : S.colors ? hexs(S.colors[1]) : S.color2 !== undefined ? hexs(S.color2) : null;
    return `<svg viewBox="0 0 24 24">${HUD.skinIcon(S.slot, skinFill(S), second)}</svg>`;
  }
  function itemIcon(o) {
    if (o.k === 'gold') return goldIco();
    if (o.k === 'coin') return coinIco();
    if (o.k === 'gcoin') return gcoinIco();
    if (o.k === 'evo') return Evo.ico(o.id, 40);   // v28.9 공방 금고: 에보 코어·재료
    if (o.k === 'lobby') return `<img class="lb-art" src="${LobbyTheme.art(o.id)}" alt="">`;   // v30 로비 화면: 카드 그림
    if (o.k === 'gskin') return gunImg(GSKINS[o.id].gun, o.id);
    if (o.k === 'vskin') { const src = vehThumb(o.id); return src ? `<img src="${src}" alt="">` : coinIco(); }
    const S = Body.SKINS[o.id]; if (S && (S.slot === 'helmet' || S.slot === 'pack')) return gearImg(S.slot, o.id);   // v23 헬멧·가방: 3D 썸네일
    if (S && meleeOfSlot(S.slot)) return meleeImg(meleeOfSlot(S.slot), o.id);   // v23 근접 무기: 모양 그림
    if (S && itemOfSlot(S.slot)) return itemImg(itemOfSlot(S.slot), o.id);   // v26 투척·회복 아이템
    if (SKIN_SET[o.id]) return setImg(o.id);   // v46 한 벌: 입은 모습
    return skinSvg(o.id);
  }
  // v46 한 벌로 나오는 옷(10_eco.js SKIN_SET): 이름 · 입은 모습 그림 · 입힐 칸
  const setName = (id) => (SKIN_SET[id] ? Body.SKINS[id].name.replace(/ [^ ]+$/, '') + ' 한 벌' : '');
  const setEq = (id) => { const o = {}; for (const k of SKIN_SET[id] || []) o[Body.SKINS[k].slot] = k; return o; };
  const setKey = (id) => 'set:' + id, setThumb = (id) => thumb(setKey(id), () => { const e = setEq(id); delete e.helmet; delete e.pack; const r = buildRig(Body.makeLook(e, SETTINGS.body)); r.armL.sh.rotation.z = 0.2; r.armR.sh.rotation.z = -0.2; r.root.updateMatrixWorld(true); return r.root; }, 200, 260, [0.42, 0.1, 1], { cy: 1.0, h: 2.16 });
  const setImg = (id) => `<img class="set-img" data-th="${setKey(id)}" src="${queued(setKey(id), () => setThumb(id))}" alt="">`;
  function itemName(o) {
    if (o.k === 'gold') return `${GOLD_NAME} ×${fmt(o.n)}`;
    if (o.k === 'coin') return `${COIN_NAME} ×${o.n}`;
    if (o.k === 'gcoin') return `${GCOIN_NAME} ×${o.n}`;
    if (o.k === 'evo') return `${Evo.info(o.id).name} ×${fmt(o.n)}`;
    if (o.k === 'vskin') return VSKINS[o.id].name;
    if (o.k === 'lobby') return LOBBIES[o.id].name;
    if (o.k === 'gskin') return GunSkin.name(o.id);
    return setName(o.id) || Body.SKINS[o.id].name;
  }
  // v29 패스 한정 스킨이면 뒤에 붙임
  function itemSub(o) { if (o.k === 'lobby') return LobbyTheme.sub(o.id) + (LOBBIES[o.id].pass ? ' · 시즌 2 패스 한정' : ''); const d = o.k === 'gskin' ? GSKINS[o.id] : o.k === 'skin' ? Body.SKINS[o.id] : null; return itemSub0(o) + (bpLimited(d) ? ' · 시즌 2 패스 한정' : ''); }
  function itemSub0(o) {
    if (o.k === 'gold' || o.k === 'coin' || o.k === 'gcoin') return '재화';
    if (o.k === 'evo') return Evo.isCur(o.id) ? '업그레이드 재화' : '업그레이드 재료';
    if (o.k === 'gskin') { const S = GSKINS[o.id], cls = ITEMS[S.gun].name.replace(GunSkin.short(S.gun), '').trim() || ITEMS[S.gun].name; if (S.rar === 9) return `UPGRADE 총기 스킨 · ${cls} · LEVEL 0 부터 공방소에서 LEVEL ${UPG_MAX} 까지`; return `총기 스킨 · ${cls}` + (S.xm ? ' · 대기·살펴보기·사격·처치 효과·킬 로그' : S.fx ? ' · 사격·교체 효과' + (S.parts ? ' · 부속품' : '') : S.lite ? ' · 약한 사격·맞힘 효과' : '') + (S.mo ? ' · 전용 꺼내기·살펴보기·재장전 동작' : S.insp ? ' · 살펴보기 효과' : '') + (S.gun === 'pzf' ? ' · 로켓·폭발 모양' : ''); }
    if (o.k === 'vskin') { const V = VSKINS[o.id]; return `${VEH_SKIN_TYPES[V.veh]} 스킨 · ${VCLS_NAME[V.cls]}` + (V.brand ? ` · 실제 차 ${V.brand} ${V.car || V.name.split(' ')[0]}` : '') + (V.perk ? ' · ' + V.perk : V.rar === 8 && V.box === 'xmas' ? ' · 움직이는 썰매·빛나는 코' : ''); }
    // v23 근접 무기: 울트라레어 = 처치 효과 · 킬 로그 · 슈퍼레어 = 약한 처치 효과 (05_models_mskinfx.js)
    const SK = Body.SKINS[o.id], mp = meleeOfSlot(SK.slot) && typeof MeleeFx !== 'undefined' ? MeleeFx.perk(o.id) : '' || (itemOfSlot(SK.slot) ? itemPerk(o.id) : '');
    if (SKIN_SET[o.id]) return `옷 한 벌 · ${SKIN_SET[o.id].length}점 (${SKIN_SET[o.id].map((k) => SLOT_NAME[Body.SKINS[k].slot]).join(' · ')}) · 입으면 몸 둘레 효과`;
    return (SLOT_NAME[SK.slot] || '') + (mp ? ' · ' + mp : '') + (SK.fx ? (SK.slot === 'helmet' ? ' · 쓰면 몸 둘레 효과' : SK.slot === 'pack' ? ' · 메면 몸 둘레 효과' : ' · 입으면 몸 둘레 효과') : '');
  }

  // ---------- 상점 화면 (v30.1 틀) ----------
  //  왼쪽 레일 #shopTabs(오늘의 스킨 · 뽑기 · 교환소 · 골드 이벤트) · 제목 줄(그 분류에서 쓰는 재화만) · 작은 탭 #shopSub · 목록 #shopBody 만 스크롤
  //  같은 화면을 다시 그리면(사기 · 받기 · 동기화) 목록 위치 그대로, 분류가 바뀌면 맨 위. 긴 안내 글은 목록 끝에 접어 둠(.sh-more)
  const SH_TITLE = { daily: ['오늘의 스킨', '1시간마다 새 스킨 3개 · 골드 탄피 또는 공방 재료로'], gacha: ['뽑기', '상자를 열어 스킨 · 교환 코인 · 재료를'], exch: ['교환소', '교환 코인으로 고른 스킨을 바로'], event: ['골드 이벤트', '골드 탄피를 모으는 상시 이벤트 — 날마다 · 주마다 다시 열림'] };
  SH_TITLE.plane = ['수송기', '경기 시작 수송기 스킨 · 골드 탄피로 바로'];
  const MATS = ['alloy', 'carbon', 'photon', 'flux', 'prism'];
  const walKeys = () => (tab === 'plane' ? ['gold'] : tab === 'daily' ? ['gold'].concat(typeof Evo !== 'undefined' ? MATS : []) : tab === 'exch' ? [exSub === 'gun' ? 'gcoin' : 'coin', 'gold'] : tab === 'event' ? ['gold'] : ['gold', 'coin', 'gcoin']);
  function shopWal() { const el = $('shopWallet'); if (!el) return; wallet(el, walKeys()); el.classList.toggle('many', tab === 'daily'); }
  const MORE = new Set();   // 펼쳐 둔 안내 (다시 그려도 그대로)
  function more(title, text) { const d = h('details', 'sh-more'); d.appendChild(h('summary', '', esc(title))); d.appendChild(h('p', '', esc(text))); d.open = MORE.has(title); d.addEventListener('toggle', () => { if (d.open) MORE.add(title); else MORE.delete(title); }); return d; }
  // 묶음 제목 (스크롤 중 위에 고정): 이름 · 설명 · 수
  const ghead = (name, desc, n, col) => h('h4', 'sh-ghead', `<b${col ? ` style="color:${col}"` : ''}>${name}</b>${desc ? `<small>${desc}</small>` : ''}${n !== undefined ? `<i>${n}</i>` : ''}`);
  function render() {
    const body = $('shopBody'), sub = $('shopSub'); if (!body || !sub) return;
    const key = tab + '|' + (tab === 'exch' ? exSub : ''), keep = key === shKey ? body.scrollTop : 0; shKey = key;
    document.querySelectorAll('#shopTabs button').forEach((b) => { const on = b.dataset.st === tab; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    const T = SH_TITLE[tab] || SH_TITLE.gacha; $('shopTitle').textContent = T[0]; $('shopSubT').textContent = T[1];
    const M = body.closest('.sh-main'); if (M) M.dataset.st = tab;   // 분류별 CSS (휴대폰: 오늘의 스킨은 제목 대신 재화 칸을 넓게)
    shopWal();
    body.innerHTML = ''; sub.innerHTML = ''; sub.className = 'wh-sub' + (tab === 'exch' ? ' ex-subtabs' : ''); $('shopFoot').textContent = '';
    if (tab === 'daily') renderDaily(body);
    else if (tab === 'event') { renderEvents(body); badge(); }
    else if (tab === 'gacha') renderGacha(body);
    else if (tab === 'plane') renderPlane(body);
    else renderExch(body, sub);
    body.scrollTop = keep;
    dsTick();
  }

  // ---------- v31.3 수송기 스킨 (Eco.buyPlane · equipPlane) ----------
  //  기본 + 스킨 6종 · 골드 탄피로 바로 구매(두 번 눌러 확인) · 가진 것은 장착 · 칸을 누르면 오른쪽 진열대에 그 수송기가 날아다님
  //  경기 수송기 = 그 경기 사람들이 장착한 수송기 중 가장 비싼 것 → 파티원 모두 같은 수송기를 탐
  const planeThumb = (id) => thumb('plane:' + (id || 'base'), () => PlaneModel.build(id || null), 240, 140, [1.25, 0.55, 1.1]);
  function renderPlane(body) {
    const cur = Eco.plook(), list = h('div', 'ds-list pl-list');
    for (const id of [null, ...PLANE_SKIN_IDS]) {
      const P = id ? PLANE_SKINS[id] : null, Rr = rarOf(P ? P.rar : 0), own = !id || Eco.ownsPlane(id), on = (cur || null) === id, key = 'pl:' + id;
      const c = h('div', 'ds-card pl-card r' + (P ? P.rar : 0) + (selPlane === id ? ' on' : '') + (own ? ' done' : '')); c.style.setProperty('--rc', Rr.color); c.tabIndex = 0;
      const src = planeThumb(id);
      c.innerHTML = `<span class="ds-img wide">${src ? `<img src="${src}" alt="">` : ''}</span><span class="ds-txt"><span class="ds-rar"><i>수송기</i>${P ? Rr.name : '기본'}</span><b>${esc(P ? P.name : '기본 수송기')}</b><small>${esc(P ? P.desc : '회색 군용 도색의 제트 수송기 — 처음부터 가지고 있습니다')}</small></span>`;
      const pay = h('span', 'ds-pay');
      if (own) {
        const eb = h('button', 'ds-buy pl-eq' + (on ? ' on' : '')); eb.type = 'button'; eb.innerHTML = on ? '<b>✓</b>장착 중' : '장착'; eb.disabled = on;
        eb.addEventListener('click', (e) => { e.stopPropagation(); click(); Eco.equipPlane(id); selPlane = id; render(); showcase(); }); pay.appendChild(eb);
      } else {
        const gb = h('button', 'ds-buy gold' + (armed === key ? ' armed' : '') + (Eco.gold < P.price ? ' poor' : '')); gb.type = 'button';
        gb.innerHTML = armed === key ? `<em>${fmt(P.price)} 사용 — 한 번 더</em>` : `${curHtml('gold', P.price)}<i>${GOLD_NAME}</i>`;
        gb.addEventListener('click', (e) => { e.stopPropagation(); plBuyClick(id); }); pay.appendChild(gb);
      }
      c.appendChild(pay);
      c.addEventListener('click', () => { click(); selPlane = id; render(); showcase(); });
      c.addEventListener('keydown', (e) => { if (e.target === c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); c.click(); } });
      list.appendChild(c);
    }
    body.appendChild(list);
    body.appendChild(more('수송기 스킨 안내', '경기를 시작할 때 모두가 타는 수송기의 모습입니다. 그 경기에 있는 사람(파티원·같은 경기 사람)이 장착한 수송기 중 가장 비싼 것이 나오므로, 파티원 모두 같은 수송기를 타고 함께 봅니다. 쓰러진 팀원을 다시 부르는 리콜 수송기도 같은 모습입니다. 골드 탄피로 바로 사며, 한 번 사면 계속 가집니다.'));
    $('shopFoot').textContent = '칸을 누르면 오른쪽 진열대에 크게 · 구매는 두 번 눌러 확인 · 장착한 수송기는 경기에서 보입니다';
  }
  function plBuyClick(id) {
    click(); const P = PLANE_SKINS[id]; if (!P || Eco.ownsPlane(id)) return;
    selPlane = id; showcase();
    if (Eco.gold < P.price) { HUD.lobbyNote(`${GOLD_NAME}이(가) 부족합니다 — 필요 ${fmt(P.price)}, 보유 ${fmt(Eco.gold)} (골드 이벤트 · 미션 · 경기로 모을 수 있습니다)`); render(); return; }
    const key = 'pl:' + id; if (armed !== key) { arm(key); return; }
    armed = null; clearTimeout(armT);
    const r = Eco.buyPlane(id); if (r.err) { HUD.lobbyNote(r.err); render(); return; }
    HUD.lobbyNote(`「${P.name}」 수송기를 샀습니다${Eco.plook() === id ? ' — 바로 장착했습니다' : ' — 장착 단추로 바꿀 수 있습니다'}`); Audio.ui(); render();
  }

  // ---------- v30.1 오늘의 스킨 (Eco.dsInfo · dsBuy · dsReroll) ----------
  //  위: 새 스킨까지 남은 시간 · 재설정(할 때마다 비싸짐, 첫 재설정 6시간 뒤 처음 값) · 아래: 3칸 [그림][칸 · 레어도 · 종류 / 이름 / 설명][골드 탄피 | 공방 재료]
  //  칸을 누르면 오른쪽에 크게 — 총 · 근접 · 투척·회복 · 차량은 진열대, 옷 · 장비는 캐릭터가 입어 봄(상점을 나가면 원래 옷)
  const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)), hh = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (hh ? hh + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
  //  입어 보기 = 창고처럼 카메라를 남은 화면 가운데 캐릭터로(Lobby.focus · 헬멧·가방이면 그 장비 보기) — 끝나면 원래 옷 · 창고로 가는 중이면 창고가 focus 를 그대로 씀
  function undress() { if (!tryOn) return; tryOn = false; Lobby.setLook(SETTINGS.look); if (!document.querySelector('.lb-left.tab-custom')) { Lobby.focus = false; Lobby.gearView = null; } }
  function dsPreview(o) {
    if (!o) { undress(); Lobby.show(null); return; }
    if (o.k === 'gskin') { undress(); Lobby.show({ kind: 'gun', gun: GSKINS[o.id].gun, skin: o.id }); return; }
    if (o.k === 'vskin') { undress(); Lobby.show({ kind: 'veh', type: VSKINS[o.id].veh, skin: o.id, lv: 0 }); return; }
    const S = Body.SKINS[o.id], m = meleeOfSlot(S.slot), it = itemOfSlot(S.slot);
    if (m) { undress(); Lobby.show({ kind: 'melee', melee: m, skin: o.id }); return; }
    if (it) { undress(); Lobby.show({ kind: 'item', item: it, skin: o.id }); return; }
    Lobby.show(null); Lobby.setLook(Object.assign(Body.normEquip(SETTINGS.look), SKIN_SET[o.id] ? setEq(o.id) : { [S.slot]: o.id })); tryOn = true;
    Lobby.focus = true; Lobby.gearView = S.slot === 'helmet' || S.slot === 'pack' ? { k: S.slot, lv: 3 } : null;
  }
  // 결과 컷신에 쓸 상자: 스킨이 나오는 상자(없으면 차량 뽑기 · 공방 금고 · 패스 상자)
  const dsBox = (o) => { const d = o.k === 'gskin' ? GSKINS[o.id] : o.k === 'vskin' ? VSKINS[o.id] : Body.SKINS[o.id]; return d && CRATE[d.box] ? d.box : o.k === 'vskin' ? 'veh' : o.rar === 9 ? 'forge' : 'bp'; };
  const matHtml = (cost, px = 16) => cost.map((x) => `<span class="amt" style="--mc:${Evo.info(x.id).col}" title="${esc(Evo.info(x.id).name)}">${Evo.ico(x.id, px)}<b>${fmt(x.n)}</b></span>`).join('');
  const matShort = (cost) => Evo.short(cost).map((x) => `${Evo.info(x.id).name} ${fmt(x.need - x.have)}개`).join(' · ');
  function renderDaily(body) {
    const I = Eco.dsInfo(), now = I.h + ':' + I.s, fresh = dsShown && dsShown !== now; dsShown = now;
    if (fresh && armed && armed.startsWith('ds:')) { armed = null; clearTimeout(armT); }   // 3칸이 바뀌면 두 번 눌러 확인도 처음부터
    if (!I.offers[selDs]) selDs = 0;
    // 위 줄: 남은 시간 · 재설정
    const top = h('div', 'ds-top'), R = I.roll;
    top.innerHTML = `<span class="ds-clock"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13.2" r="7.8"/><path d="M12 9.2v4.2l2.7 1.7M9.2 2.8h5.6M12 2.8v2.6"/></svg><span><small>새 스킨 3개까지</small><b data-ds="next">${clock(I.next)}</b></span></span>`;
    const rk = 'ds:roll:' + now + ':' + R.n, rb = h('button', 'ds-roll' + (armed === rk ? ' armed' : '') + (Eco.gold < R.price ? ' poor' : '')); rb.type = 'button';
    rb.title = '지금 3칸을 모두 다른 스킨으로 바꿉니다 — 할 때마다 비싸지고, 첫 재설정 6시간 뒤 처음 값으로 돌아옵니다';
    rb.innerHTML = armed === rk ? `<em>${fmt(R.price)} 사용 — 한 번 더</em>` : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.6 3.8v4.6H15"/></svg><em>재설정</em>${curHtml('gold', R.price)}`;
    rb.addEventListener('click', (e) => { e.stopPropagation(); dsRollClick(); });
    const rbox = h('span', 'ds-rbox'); rbox.appendChild(rb);
    rbox.appendChild(h('small', 'ds-rinfo' + (R.n ? ' up' : ''), R.n ? `6시간 안에 ${R.n}번 · 그다음 ${fmt(R.after)} · <b data-ds="reset">${clock(R.reset)}</b> 뒤 ${fmt(R.base)}으로` : `할 때마다 비싸짐 ${DS_ROLL.slice(0, 4).map(fmt).join(' → ')} … · 6시간 뒤 처음 값으로`));
    top.appendChild(rbox); body.appendChild(top);
    // 3칸
    const list = h('div', 'ds-list' + (fresh ? ' fresh' : ''));
    for (const o of I.offers) {
      const Rr = rarOf(o.rar), done = o.bought || o.owned, wide = o.k === 'gskin' || o.k === 'vskin' || o.cat === 'melee';
      const c = h('div', 'ds-card r' + o.rar + (o.i === selDs ? ' on' : '') + (done ? ' done' : '')); c.style.setProperty('--rc', Rr.color); c.tabIndex = 0; c.dataset.i = o.i;
      c.innerHTML = `<span class="ds-img${wide ? ' wide' : ''}">${itemIcon(o)}</span><span class="ds-txt"><span class="ds-rar"><i>${o.slot}</i>${Rr.name} · ${esc(o.kind)}</span><b>${esc(itemName(o))}</b><small>${esc(itemSub0(o))}</small></span>`;
      const pay = h('span', 'ds-pay');
      if (done) pay.appendChild(h('span', 'ds-done', o.bought ? '<b>✓</b>구매 완료' : '<b>✓</b>보유 중'));
      else {
        const gk = 'ds:' + o.id + ':gold', mk = 'ds:' + o.id + ':mat', noEvo = typeof Evo === 'undefined';   // 확인 열쇠 = 스킨 (칸 번호 아님)
        const gb = h('button', 'ds-buy gold' + (armed === gk ? ' armed' : '') + (Eco.gold < o.gold ? ' poor' : '')); gb.type = 'button';
        gb.innerHTML = armed === gk ? `<em>${fmt(o.gold)} 사용 — 한 번 더</em>` : `${curHtml('gold', o.gold)}<i>${GOLD_NAME}</i>`;
        gb.addEventListener('click', (e) => { e.stopPropagation(); dsBuyClick(o, 'gold'); }); pay.appendChild(gb);
        if (!noEvo) {
          const mb = h('button', 'ds-buy mat' + (armed === mk ? ' armed' : '') + (Evo.canPay(o.mat) ? '' : ' poor')); mb.type = 'button'; mb.title = Evo.costTxt(o.mat);
          mb.innerHTML = armed === mk ? `<em><span class="ds-mats">${matHtml(o.mat)}</span> 사용 — 한 번 더</em>` : `<span class="ds-mats">${matHtml(o.mat)}</span><i>공방 재료</i>`;
          mb.addEventListener('click', (e) => { e.stopPropagation(); dsBuyClick(o, 'mat'); }); pay.appendChild(mb);
        }
      }
      c.appendChild(pay);
      if (o.k === 'gskin') { const sb = GunSnd.btn(o.id); if (sb) c.appendChild(sb); }   // v30.6 고급 스킨 전용 총성 듣기
      else if (o.k === 'skin') { const tb = ThrowLab.btn(o.id); if (tb) c.appendChild(tb); }   // v30.8 투척 스킨 효과 보기
      if (o.k === 'gskin' && typeof RlFx !== 'undefined') { const rb = RlFx.btn(o.id); if (rb) c.appendChild(rb); }   // v30.9 고급 스킨 장전 모션 보기
      c.addEventListener('click', () => { click(); selDs = o.i; render(); dsPreview(o); });
      c.addEventListener('keydown', (e) => { if (e.target === c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); c.click(); } });
      list.appendChild(c);
    }
    body.appendChild(list);
    body.appendChild(more('오늘의 스킨 안내', `1시간마다(정각) 새 스킨 3개가 나옵니다 — 낮은 칸은 기본 · 희귀, 가운데 칸은 초희귀 · 슈퍼레어, 높은 칸은 울트라레어 · 엡실론 · EXCLUSIVE · UPGRADE. 가지고 있지 않은 스킨 중에서 칸마다 다른 종류(옷 · 장비 · 근접 무기 · 투척·회복 · 총기 · 차량)로 고릅니다. 값은 ${GOLD_NAME} 또는 공방 재료(창고 › 공방소) 가운데 하나로 냅니다 — 등급이 높을수록 아주 비쌉니다. 재설정은 지금 3칸을 모두 다른 스킨으로 바꾸며, 할 때마다 값이 올라가고(${DS_ROLL.map(fmt).join(' → ')}) 첫 재설정 6시간 뒤 처음 값으로 돌아옵니다. 시즌 패스 한정 · 기본 · 테스터 스킨은 나오지 않습니다. 로그인하면 다른 기기에서도 같은 3칸이 보입니다.`));
    $('shopFoot').textContent = `칸을 누르면 오른쪽에서 크게 보기(옷은 입어 보기) · 1,000 이상 · 귀한 재료는 두 번 눌러 확인`;
  }
  function dsBuyClick(o, how) {
    click();
    if (o.bought || o.owned) return;
    if (how === 'gold' && Eco.gold < o.gold) { HUD.lobbyNote(`${GOLD_NAME}이(가) 부족합니다 — 필요 ${fmt(o.gold)}, 보유 ${fmt(Eco.gold)} (골드 이벤트 · 미션 · 경기로 모을 수 있습니다)`); return; }
    if (how === 'mat' && !Evo.canPay(o.mat)) { HUD.lobbyNote(`공방 재료가 모자랍니다 — ${matShort(o.mat)} 더 필요 (창고 › 공방소 › 얻는 방법)`); return; }
    const I = Eco.dsInfo(); if (I.h + ':' + I.s !== dsShown || (I.offers[o.i] || {}).id !== o.id) { armed = null; clearTimeout(armT); render(); showcase(); return; }   // 누르는 사이 3칸이 바뀜 → 새 3칸부터
    const key = 'ds:' + o.id + ':' + how;
    if ((how === 'gold' ? o.gold >= 1000 : o.rar >= 3) && armed !== key) { arm(key); return; }
    armed = null; clearTimeout(armT);
    const r = Eco.dsBuy(o.i, how, o.id); if (r.err) { HUD.lobbyNote(r.err); render(); if (r.stale) showcase(); return; }
    lastPull = null;
    reveal(r, `오늘의 스킨 · ${itemName(o)}`, dsBox(o));
  }
  function dsRollClick() {
    click();
    if (performance.now() - rollT < 800) return;   // 빠르게 두 번 눌러 두 번 재설정되지 않게 (기기 시계가 바뀌어도 흔들리지 않는 시계)
    const I = Eco.dsInfo(), R = I.roll, k = 'ds:roll:' + I.h + ':' + I.s + ':' + R.n;
    if (I.h + ':' + I.s !== dsShown) { armed = null; clearTimeout(armT); render(); showcase(); return; }   // 누르는 사이 3칸이 바뀜 (정각 · 다른 기기)
    if (Eco.gold < R.price) { HUD.lobbyNote(`${GOLD_NAME}이(가) 부족합니다 — 재설정 ${fmt(R.price)}, 보유 ${fmt(Eco.gold)}`); return; }
    if (R.price >= 1000 && armed !== k) { arm(k); return; }
    armed = null; clearTimeout(armT);
    const r = Eco.dsReroll(); if (r.err) { HUD.lobbyNote(r.err); render(); return; }
    rollT = performance.now();
    selDs = 0; if (Audio.gacha) Audio.gacha('small', 1);
    HUD.lobbyNote(`재설정 — 새 스킨 3개 (${GOLD_NAME} ${fmt(r.cost)} 사용 · 6시간 안에 ${r.n}번째, 다음은 ${fmt(Eco.dsInfo().roll.price)})`);
    render(); dsPreview(Eco.dsInfo().offers[0]);
  }
  // 1초마다(상점이 열려 있을 때만): 레일의 남은 분 · 오늘의 스킨 시계 · 시간이 바뀌거나 재설정 값이 처음으로 돌아오면 다시 그림
  function railTime() { if (typeof Eco.dsInfo !== 'function') return null; const I = Eco.dsInfo(), b = document.querySelector('#shopTabs [data-st=daily] b'); if (b) b.dataset.n = I.next >= 60000 ? Math.ceil(I.next / 60000) + '분' : Math.ceil(I.next / 1000) + '초'; return I; }
  function dsTick() {
    clearTimeout(dsT); dsT = null;
    const P = document.querySelector('[data-pane=shop]'); if (!P || P.hidden || G.state !== 'lobby') return;
    const I = railTime();
    if (I && tab === 'daily') {
      if (I.h + ':' + I.s !== dsShown) { render(); showcase(); return; }
      const nx = document.querySelector('[data-ds=next]'); if (nx) nx.textContent = clock(I.next);
      const rs = document.querySelector('[data-ds=reset]'); if (rs) { if (!I.roll.n) { render(); return; } rs.textContent = clock(I.roll.reset); }
    }
    dsT = setTimeout(dsTick, 1030 - (Date.now() % 1000));
  }
  // 소식 카드 그림: 지금 높은 칸 스킨(그릴 수 있는 것만)
  function dsArt() { try { const I = Eco.dsInfo(), o = I.offers[I.offers.length - 1]; if (!o) return null; if (o.k === 'gskin') return gunThumb(GSKINS[o.id].gun, o.id); if (o.k === 'vskin') return vehThumb(o.id); const S = Body.SKINS[o.id], m = meleeOfSlot(S.slot), it = itemOfSlot(S.slot); return m ? meleeThumb(m, o.id) : it ? itemThumb(it, o.id) : null; } catch (e) { return null; } }

  // ---------- 뽑기: 묶음별 한 줄 카드 [상자 그림][이름 · 테마 · 내용물 칩 · 확률][1회 | 10회] ----------
  const GC_GROUP = [['특별 상자', ['ny27', 'hv', 'lobby', 'forge', 'eps', 'ss']], ['총기 상자', ['g1', 'g2']], ['옷 상자', ['br', 'sp', 'sup']], ['차량', ['veh']], ['한정판 · 판매 종료', ['xmas']]];
  function gcTags(k) {
    const B = BOXES[k], P = Eco.pool(k), n = (f) => P.filter(f).length, sk = (re) => n((x) => x.k === 'skin' && re.test(Body.SKINS[x.id].slot)), gs = n((x) => x.k === 'gskin');
    let T;
    if (B.lobby) T = [[`로비 화면 ${n((x) => x.k === 'lobby')}종`], [`울트라레어 ${+P.filter((x) => x.k === 'lobby' && x.rar === 5).reduce((a, x) => a + x.p, 0).toFixed(1)}%`, 'hot'], ['설정에서 바꿔 씀']];   // v30 로비 상자
    else if (B.hv) T = [[`박격포 ${n((x) => x.k === 'gskin' && GSKINS[x.id].gun === 'mortar')}종`], [`플레어건 ${n((x) => x.k === 'gskin' && GSKINS[x.id].gun === 'flare')}종`], [`BRDM ${n((x) => x.k === 'vskin')}종`], [`EXCLUSIVE ${+P.filter((x) => x.rar === 8).reduce((a, x) => a + x.p, 0).toFixed(1)}%`, 'hot']];   // v31 중화기 상자
    else if (B.forge) T = [[`UPGRADE 각 ${FORGE_P.upg}%`], [`보증까지 ${Eco.forgeInfo().left}번`, 'hot']];
    else if (k === 'veh') T = [['차량 교환 코인 · 높은 확률'], [`차량 스킨 ${Object.keys(VSKINS).filter((id) => !VSKINS[id].box).length}종`]];
    else if (B.eps) T = [[`엡실론 총기 ${n((x) => x.k === 'gskin' && x.rar === 7)}종 · 각 0.1%`, 'hot'], [`엡실론 차량 ${n((x) => x.k === 'vskin')}종`], ['총기 교환 코인 68.3%']];
    else if (B.gun) T = [[`총기 스킨 ${gs}종`], ['총기 교환 코인 70%']];
    else if (B.mix) T = [[`투척·회복 ${sk(/^[th]_/)}종`], [`근접 ${sk(/^m_/)}종`], [`총기 ${gs}종`], ['울트라레어 6%', 'hot']];
    else if (B.ny) T = [[`EXCLUSIVE 한 벌 ${n((x) => x.k === 'skin' && SKIN_SET[x.id])}종 (각 7점)`, 'hot'], [`EXCLUSIVE ${n((x) => x.rar === 8)}종 · 2%`, 'hot'], [`옷·장비 ${n((x) => x.k === 'skin' && !SKIN_SET[x.id])}종`], [`총기 ${gs}종`], [`차량 ${n((x) => x.k === 'vskin')}종`]];   // v46 첫 해 상자
    else if (B.xmas) T = [[`옷·장비 ${n((x) => x.k === 'skin')}종`], [`총기 ${gs}종`], [`차량 ${n((x) => x.k === 'vskin')}종`], [`EXCLUSIVE ${n((x) => x.rar === 8)}종`, 'hot']];
    else T = [[`옷·장비 ${n((x) => x.k === 'skin')}종`], [`총기 스킨 ${gs}종`], [GOLD_NAME]];
    return T.filter((t) => !/ 0종/.test(t[0]));
  }
  function gcCard(k) {
    const B = BOXES[k], card = h('div', 'gc-card' + (k === selBox ? ' on' : '') + (k === 'veh' ? ' veh' : '') + (B.gun ? ' gun' : '') + (B.xmas ? ' xmas' : '') + (B.ny ? ' ny' : '') + (B.closed ? ' closed' : '') + (B.forge ? ' forge' : '')); card.style.setProperty('--acc', B.accent); card.tabIndex = 0; card.dataset.box = k;
    card.innerHTML = `<span class="gc-img"><img src="${crateThumb(k)}" alt=""></span><span class="gc-txt"><b>${B.name}${B.isNew && !(Eco.E().pulls[k] > 0) ? '<em class="gc-new">NEW</em>' : ''}${B.closed ? `<em class="lim-badge">${B.limited}</em>` : ''}</b><span class="gc-sub">${esc(B.theme)}</span><span class="gc-tags">${gcTags(k).map(([t, c]) => `<i${c ? ` class="${c}"` : ''}>${t}</i>`).join('')}</span></span>`;
    const odds = h('button', 'gc-odds', B.closed ? '내용물 보기' : '확률 보기'); odds.type = 'button'; odds.addEventListener('click', (e) => { e.stopPropagation(); click(); openOdds(k); }); card.querySelector('.gc-txt').appendChild(odds);
    const btns = h('span', 'gc-btns');
    if (B.closed) {   // v46 판매 종료: 열 수 없는 잠긴 칸 + 가진 수
      const P = Eco.pool(k).filter((x) => x.k !== 'gold'), own = P.filter((x) => (x.k === 'gskin' ? Eco.ownsGun(x.id) : x.k === 'vskin' ? Eco.ownsVeh(x.id) : Eco.owns(x.id))).length;
      btns.appendChild(h('span', 'gc-closed', `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10.5V8a5 5 0 0 1 10 0v2.5M5.5 10.5h13v9.5h-13zM12 14v2.6"/></svg><b>${B.closed}</b><small>보유 ${own} / ${P.length}</small>`));
    } else for (const n2 of [1, 10]) {
      const cost = B.cost * n2, key = k + ':' + n2, b = h('button', 'gc-buy' + (armed === key ? ' armed' : '') + (Eco.gold < cost ? ' poor' : '')); b.type = 'button';
      b.innerHTML = armed === key ? `<em>${fmt(cost)} 사용 — 한 번 더</em>` : `<em>${n2}회</em>${curHtml('gold', cost)}`;
      b.addEventListener('click', (e) => { e.stopPropagation(); buy(k, n2); }); btns.appendChild(b);
    }
    card.appendChild(btns);
    card.addEventListener('click', () => { click(); selBox = k; render(); Lobby.show({ kind: 'crate', box: k }); });
    card.addEventListener('keydown', (e) => { if (e.target === card && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); card.click(); } });
    return card;
  }
  function renderGacha(body) {
    const ok = (k) => BOXES[k] && !(BOXES[k].lobby && !Eco.pool(k).some((x) => x.k === 'lobby'));   // v30 로비 화면이 없는 빌드면 로비 상자를 숨김
    const groups = GC_GROUP.map(([g, ks]) => [g, ks.filter(ok)]).concat([['그 밖의 상자', Object.keys(BOXES).filter((k) => ok(k) && !GC_GROUP.some(([, ks]) => ks.includes(k)))]]);
    for (const [g, ks] of groups) {
      if (!ks.length) continue;
      const sec = h('section', 'gc-sec'); sec.appendChild(ghead(g, '', ks.length));
      const grid = h('div', 'gc-grid'); for (const k of ks) grid.appendChild(gcCard(k));
      sec.appendChild(grid); body.appendChild(sec);
    }
    body.appendChild(more('상자 안내 · 값과 중복', (BOXES.lobby && ok('lobby') ? `로비 상자는 1회 ${BOXES.lobby.cost}(로비 화면 — 얻으면 설정 › 로비 화면에서 고릅니다 · 파티에서는 방장의 로비가 보임). ` : '') + `공방 금고는 1회 ${BOXES.forge.cost}(UPGRADE 총기 스킨 ${UPGM.IDS.length}종 각 ${FORGE_P.upg}% · ${FORGE_PITY}번 안에 반드시 하나 · 나머지는 에보 코어와 업그레이드 재료 — 얻은 스킨은 창고 › 공방소에서 LEVEL ${UPG_MAX} 까지 올립니다). 폭풍과 불씨 상자는 1회 300(투척 무기·회복 아이템·총기·근접 무기 스킨 — 울트라레어는 모든 동작 전용), 첫 해 상자는 1회 300(새해 옷·장비·총기·차량 — EXCLUSIVE 2% · EXCLUSIVE 옷은 겉옷부터 가방까지 일곱 점이 한 벌로 한꺼번에 들어옵니다). 크리스마스 상자는 2026 한정판으로 판매가 끝나 이제 열 수 없고 그 스킨은 오늘의 스킨 · 보상에서도 나오지 않습니다(이미 가진 스킨은 그대로 · 창고에 「LIMITED 2026」 표시). 총기 상자·차량 뽑기는 1회 200, 옷 상자는 1회 100 ${GOLD_NAME}. 총기 상자는 70% 확률로 총기 교환 코인, 나머지는 총기 스킨이 나오고 울트라레어 스킨은 쏠 때와 총을 바꿀 때 효과가 있습니다. 근접 무기 스킨은 모양이 바뀌고, 울트라레어는 처치 효과·킬 로그, 슈퍼레어는 약한 처치 효과가 있습니다. 이미 가진 것이 나오면 일부를 돌려받습니다.`));
    $('shopFoot').textContent = '상자를 누르면 오른쪽에서 크게 보기 · 1,000 이상은 두 번 눌러 확인';
  }

  // ---------- 교환소: 작은 탭(총기 · 차량, 가진 수/전체) · 등급별 묶음(제목 고정) · 타일 ----------
  function exCard(o) {
    const card = h('div', 'ex-card' + (o.on ? ' on' : '') + (o.own ? ' own' : '') + (o.cls || '')); card.style.setProperty('--rc', o.R.color);
    card.innerHTML = `<span class="ex-img">${o.img}</span><span class="ex-rar">${o.rar}</span><b>${esc(o.name)}</b>` + (o.badge || '');
    const b = h('button', 'ex-buy' + (o.armed ? ' armed' : '') + (!o.own && o.poor ? ' poor' : '')); b.type = 'button';
    b.innerHTML = o.own ? '✓ 보유' : o.armed ? '<em>교환 확인</em>' : `<em>교환</em>${curHtml(o.cur, o.price)}`;
    b.disabled = o.own;
    b.addEventListener('click', (e) => { e.stopPropagation(); o.buy(); });
    card.appendChild(b);
    if (o.snd) { const sb = GunSnd.btn(o.snd); if (sb) card.appendChild(sb); }   // v30.6 고급 스킨 전용 총성 듣기
    if (o.snd && typeof RlFx !== 'undefined') { const rb = RlFx.btn(o.snd); if (rb) card.appendChild(rb); }   // v30.9 고급 스킨 장전 모션 보기
    card.addEventListener('click', () => { click(); o.pick(); render(); showcase(); });
    return card;
  }
  function renderExch(body, sub) {
    const gIds = Object.keys(GSKINS).filter((id) => Eco.gunPrice(id)), vIds = Object.keys(VSKINS).filter((id) => VSKINS[id].box !== 'xmas' && VSKINS[id].box !== 'hv' && VSKINS[id].box !== 'ny27');   // 크리스마스 · 첫 해 차량·v31 BRDM 스킨(중화기 상자)은 상자에서만
    for (const [k, nm, own, all] of [['gun', '총기 스킨', gIds.filter((id) => Eco.ownsGun(id)).length, gIds.length], ['veh', '차량 스킨', vIds.filter((id) => Eco.ownsVeh(id)).length, vIds.length]]) {
      const b = h('button', exSub === k ? 'on' : '', nm); b.type = 'button'; b.dataset.n = own + '/' + all; b.setAttribute('aria-pressed', exSub === k ? 'true' : 'false');
      b.addEventListener('click', () => { if (exSub === k) return; click(); exSub = k; armed = null; render(); showcase(); }); sub.appendChild(b);
    }
    if (exSub === 'gun') {
      for (const r of [7, 5, 4, 3, 1]) {
        const ids = gIds.filter((id) => GSKINS[id].rar === r); if (!ids.length) continue;
        const R = rarOf(r), sec = h('section', 'ex-sec'); sec.appendChild(ghead(R.name, r === 7 ? '전용 디자인 · 꺼내기 · 살펴보기 · 처치 연출 · 획득 컷신' : r === 5 ? '사격 · 교체 효과' : '', ids.filter((id) => Eco.ownsGun(id)).length + '/' + ids.length, R.color));
        const grid = h('div', 'ex-grid gun');
        for (const id of ids) { const S = GSKINS[id]; grid.appendChild(exCard({ R, on: id === selGun, own: Eco.ownsGun(id), img: gunImg(S.gun, id), rar: `${R.name} · ${esc(GunSkin.short(S.gun))}`, name: S.name, cur: 'gcoin', price: Eco.gunPrice(id), poor: Eco.gcoin < Eco.gunPrice(id), armed: armed === 'exg:' + id, snd: id, buy: () => swapGun(id), pick: () => { selGun = id; } })); }
        sec.appendChild(grid); body.appendChild(sec);
      }
      body.appendChild(more('총기 교환소 안내', `${GCOIN_NAME}은 아스널 · 네온 · 엡실론 상자에서 70% 확률로 나옵니다. 교환한 스킨은 창고 › 총기에서 장착하면 경기 · 훈련장에서 그 총을 들 때 적용됩니다. 총기 상자에서 이미 가진 스킨이 나오면 교환 값의 절반을 ${GCOIN_NAME}으로 돌려받습니다.`));
      $('shopFoot').textContent = `${GCOIN_NAME} ${fmt(Eco.gcoin)}개 · 교환은 두 번 눌러 확인`;
    } else {
      for (const t of Object.keys(VEH_SKIN_TYPES)) {
        const ids = vIds.filter((id) => VSKINS[id].veh === t); if (!ids.length) continue;
        const sec = h('section', 'ex-sec'); sec.appendChild(ghead(VEH_SKIN_TYPES[t], t === 'sedan' ? '세단에 적용' : t === 'coupe' ? '2인승 세단에 적용' : t === 'buggy' ? '버기에 적용' : t === 'uaz' ? 'UAZ에 적용' : t === 'pickup' ? '픽업트럭에 적용' : t === 'bike' ? '픽시는 브레이크 없이 스키딩으로 멈춤' : '', ids.filter((id) => Eco.ownsVeh(id)).length + '/' + ids.length));
        const grid = h('div', 'ex-grid');
        for (const id of ids) {
          const V = VSKINS[id], R = rarOf(V.rar), own = Eco.ownsVeh(id);
          grid.appendChild(exCard({ R, on: id === selVeh, own, cls: (V.rar === 7 || V.eps ? ' epsilon' : '') + (V.rar === 9 ? ' upgrade' : ''), img: `<img src="${vehThumb(id)}" alt="">`, rar: `${R.name} · ${V.brand || VCLS_NAME[V.cls]}`, name: V.name,   // v41.6 실제 차는 브랜드를 보이게 (설명 툴팁은 휴대폰에서 안 보임)
           
            badge: (V.rar === 7 || V.eps ? `<i class="eps-badge">ε${V.no}</i>` : '') + (V.rar === 9 && typeof Evo !== 'undefined' && Evo.has(id) ? `<i class="up-badge">LV${own ? Evo.lv(id) : 0}</i>` : ''),   // v27 업그레이드 스킨: 지금 레벨
            cur: 'coin', price: V.price, poor: Eco.coin < V.price, armed: armed === 'ex:' + id, buy: () => swap(id), pick: () => { selVeh = id; } }));
        }
        sec.appendChild(grid); body.appendChild(sec);
      }
      body.appendChild(more('차량 교환소 안내', `${COIN_NAME}은 차량 뽑기(높은 확률)와 출석 6일째 보상으로 얻습니다. 엡실론 차량 21종(IMPERIAL X-01 · AURELION GT · TITAN VANGUARD · SOVEREIGN ECLIPSE · URUS · FULMINE R · 765LT SPIDER · CHIRON · P1 GTR · SESTO ELEMENTO · CC850 · GEMERA · REVUELTO · COUNTACH LPI 800-4 · COUNTACH SE · GALLARDO · GALLARDO DRIFT · CORVETTE C8 · GHOST · 911 TURBO · CYBERTRUCK)은 엡실론 금고에서도 각 0.1% 확률로 나옵니다. 교환한 차량은 창고 › 차량에서 장착하면, 경기 중 그 차종의 운전석에 탈 때 내 스킨으로 바뀝니다. AURELION GT · FULMINE R 와 실제 차 16종은 창고 › 차량에서 도색도 고를 수 있습니다. 실제 차(McLaren 765LT · P1 GTR, Bugatti Chiron, Lamborghini Sesto Elemento · Revuelto · Countach · Gallardo · Urus, Koenigsegg CC850 · Gemera, Chevrolet Corvette, Rolls-Royce Ghost, Porsche 911 Turbo, Tesla Cybertruck)는 실제 차를 본뜬 모델이라 값이 터무니없이 비싸고, 금고에서 겹쳐 나오면 코인 200개만 돌려받습니다 (모델 크레딧: 설정 › 정보). 2인승 슈퍼카(765LT · CHIRON · P1 GTR · SESTO ELEMENTO · CC850 · REVUELTO · COUNTACH · GALLARDO · CORVETTE)는 2인승 세단에, 4인승 GEMERA · GHOST · 911 TURBO 는 세단에, URUS 는 SUV 에, CYBERTRUCK 은 픽업트럭에 씌워집니다. 슈퍼카는 세게 밟아 속도를 올리면 배기구에서 불꽃이 튀고(GHOST · 전기차 CYBERTRUCK 은 없음), 차마다 엔진 소리가 다릅니다.`));
      $('shopFoot').textContent = `${COIN_NAME} ${fmt(Eco.coin)}개 · 교환은 두 번 눌러 확인`;
    }
  }
  // 오른쪽 3D: 지금 분류에서 고른 것
  function showcase() {
    if (tab === 'daily') { const I = Eco.dsInfo(); dsPreview(I.offers[selDs] || I.offers[0]); return; }
    undress();
    if (tab === 'plane') { Lobby.show({ kind: 'plane', skin: selPlane }); return; }
    Lobby.show(tab === 'exch' ? (exSub === 'gun' ? { kind: 'gun', gun: GSKINS[selGun].gun, skin: selGun } : { kind: 'veh', type: VSKINS[selVeh].veh, skin: selVeh }) : { kind: 'crate', box: selBox });
  }
  const click = () => { Audio.init(); Audio.ui(); };
  let whGo = null;
  // 1,000 이상 쓰는 버튼은 두 번 눌러 확인
  function arm(key) { armed = key; clearTimeout(armT); armT = setTimeout(() => { armed = null; if (tab) render(); }, 3500); render(); }
  function buy(box, n) {
    click();
    if (BOXES[box].closed) { HUD.lobbyNote(`${BOXES[box].name}는 판매가 끝났습니다 — 이제 열 수 없습니다`); render(); return; }
    const cost = BOXES[box].cost * n;
    if (Eco.gold < cost) { HUD.lobbyNote(`${GOLD_NAME}이(가) 부족합니다 — 필요 ${fmt(cost)}, 보유 ${fmt(Eco.gold)} (미션·출석 보상·경기 중 주머니로 모을 수 있습니다)`); return; }
    if (cost >= 1000 && armed !== box + ':' + n) { arm(box + ':' + n); return; }
    armed = null; clearTimeout(armT);
    const r = Eco.pull(box, n); if (r.err) { HUD.lobbyNote(r.err); render(); return; }
    lastPull = { box, n };
    reveal(r, `${BOXES[box].name} × ${n}`, box);
  }
  function swap(id) {
    click();
    const V = VSKINS[id]; if (Eco.ownsVeh(id)) return;
    if (Eco.coin < V.price) { HUD.lobbyNote(`${COIN_NAME}이 부족합니다 — 필요 ${fmt(V.price)}, 보유 ${fmt(Eco.coin)} (차량 뽑기·출석 보상으로 모을 수 있습니다)`); return; }
    if (armed !== 'ex:' + id) { arm('ex:' + id); return; }
    armed = null; clearTimeout(armT);
    const r = Eco.exchange(id); if (r.err) { HUD.lobbyNote(r.err); render(); return; }
    lastPull = null;
    reveal(r, `교환소 · ${V.name}`, 'veh');
  }
  function swapGun(id) {
    click();
    const S = GSKINS[id], price = Eco.gunPrice(id); if (!S || !price || Eco.ownsGun(id)) return;
    if (Eco.gcoin < price) { HUD.lobbyNote(`${GCOIN_NAME}이 부족합니다 — 필요 ${price}, 보유 ${Eco.gcoin} (아스널·네온 상자에서 70% 확률로 나옵니다)`); return; }
    if (armed !== 'exg:' + id) { arm('exg:' + id); return; }
    armed = null; clearTimeout(armT);
    const r = Eco.exchangeGun(id); if (r.err) { HUD.lobbyNote(r.err); render(); return; }
    lastPull = null;
    reveal(r, `교환소 · ${GunSkin.name(id)}`, S.box);
  }
  // 결과: 초희귀 이상이면 컷신 → 카드
  //  v29 opt.pass: 배틀패스 단계 보상으로 열리는 것 (머리말 '배틀패스 보상' · 다시 뽑기 없음)
  function reveal(r, title, box, opt) {
    passOpen = !!(opt && opt.pass); if (passOpen) lastPull = null;
    render(); renderMissions(); badge();
    const top = r.res.reduce((m, x) => (x.rar > m.rar ? x : m), r.res[0]);
    const show = () => showResults(r, title);
    if (r.best >= 3 || passOpen) Cutscene.play(box, Math.max(3, r.best), top, show); else show();   // v29 패스 보상은 늘 상자 여는 장면부터
  }
  function showResults(r, title) {
    const P = $('gachaRes'), grid = $('gresGrid'); grid.innerHTML = '';
    $('gresTitle').textContent = title; $('gresKicker').textContent = passOpen ? '배틀패스 보상' : '획득'; $('gachaRes').classList.toggle('bp', passOpen);
    // v29 뽑기로 패스 경험치가 차서 단계가 올랐으면: 그 보상이 패스에서 나온 것임을 알리고, 이 창을 닫으면 이어서 연다
    const bpN = passOpen ? [] : Eco.bpPeek(), bpB = $('gresBp');
    if (bpN.length) { const lv = Math.max(...bpN.map((o) => o.lv)), big = bpN.filter((o) => o.res && o.res.length).length; bpB.innerHTML = `<b>배틀패스 ${lv}단계 달성!</b><span>방금 뽑기로 패스 경험치가 차서 단계 보상이 들어왔습니다${big ? ' — 이 창을 닫으면 <i>패스 보상 상자</i>가 이어서 열립니다' : ' — 이 창을 닫으면 알려 드립니다'}</span>`; bpB.hidden = false; } else bpB.hidden = true;
    grid.classList.toggle('one', r.res.length === 1);
    r.res.forEach((o, i) => {
      const R = rarOf(o.rar), c = h('div', 'gr-card r' + o.rar); c.style.setProperty('--rc', R.color); c.style.animationDelay = (i * 0.07) + 's';
      c.innerHTML = `<span class="gr-ico">${itemIcon(o)}</span><span class="gr-rar">${R.name}</span><b class="gr-name">${esc(itemName(o))}</b><span class="gr-sub">${esc(itemSub(o))}</span>` +
        (o.isNew ? `<em class="gr-tag new">${o.pity ? 'NEW · 보증' : 'NEW'}</em>` : o.dup ? `<em class="gr-tag dup">중복 → ${o.refundEvo ? o.refundEvo.map((x) => Evo.info(x.id).name + ' +' + fmt(x.n)).join(' · ') : o.refund ? GOLD_NAME + ' +' + o.refund : o.refundGC ? '총기 코인 +' + o.refundGC : '차량 코인 +' + o.refundCoin}</em>` : '');
      grid.appendChild(c);
    });
    const gotG = r.res.reduce((a, o) => a + (o.k === 'gold' ? o.n : 0) + (o.refund || 0), 0), gotC = r.res.reduce((a, o) => a + (o.k === 'coin' ? o.n : 0) + (o.refundCoin || 0), 0), gotGC = r.res.reduce((a, o) => a + (o.k === 'gcoin' ? o.n : 0) + (o.refundGC || 0), 0);
    const gotE = {}; for (const o of r.res) { if (o.k === 'evo') gotE[o.id] = (gotE[o.id] || 0) + o.n; for (const x of o.refundEvo || []) gotE[x.id] = (gotE[x.id] || 0) + x.n; }   // v28.9 공방 금고 재화·재료
    const evoTxt = Object.keys(gotE).map((k) => `<span class="gres-evo">${Evo.ico(k, 14)}${esc(Evo.info(k).name)} +${fmt(gotE[k])}</span>`).join(' ');
    $('gresNote').innerHTML = (evoTxt ? `받은 재료 ${evoTxt} · ` : '') + (r.mat ? `사용 재료 ${r.mat.map((x) => `<span class="gres-evo">${Evo.ico(x.id, 14)}${esc(Evo.info(x.id).name)} ${fmt(x.n)}</span>`).join(' ')} · ` : '') + (r.cost ? `사용 ${curHtml('gold', r.cost)} · ` : '') + (gotG ? `받은 ${GOLD_NAME} ${curHtml('gold', gotG)} · ` : '') + (gotC ? `받은 차량 코인 ${curHtml('coin', gotC)} · ` : '') + (gotGC ? `받은 총기 코인 ${curHtml('gcoin', gotGC)} · ` : '') + `남은 ${curHtml('gold', Eco.gold)} ${curHtml('coin', Eco.coin)} ${curHtml('gcoin', Eco.gcoin)}`;
    // 새로 얻은 것이 있으면 창고로: 총기 스킨이면 창고 → 총기(그 총)로 바로
    const nw = r.res.filter((o) => o.isNew && (o.k === 'skin' || o.k === 'vskin' || o.k === 'gskin' || o.k === 'lobby')), ng = nw.find((o) => o.k === 'gskin');
    const ns = nw.filter((o) => o.k === 'skin'), nm = ns.filter((o) => meleeOfSlot(Body.SKINS[o.id].slot) || itemOfSlot(Body.SKINS[o.id].slot));   // v23 새로 얻은 옷이 모두 근접 무기 스킨이면 창고 → 근접 무기(그 무기)로
    whGo = ng && !ns.length ? { cat: 'gun', gun: GSKINS[ng.id].gun, skin: ng.id } : nm.length && nm.length === ns.length && !ng ? { cat: Body.SKINS[nm[0].id].slot, skin: nm[0].id } : nw.some((o) => o.k === 'vskin') && !ns.length ? { cat: 'veh', gun: VSKINS[nw.find((o) => o.k === 'vskin').id].veh } : null;
    { const st = nw.filter((o) => o.k === 'skin' && SKIN_SET[o.id]).pop(); if (st) whGo = { set: st.id }; }   // v46 새 한 벌: 바로 통째로 입는 버튼
    if (nw.length && nw.every((o) => o.k === 'lobby')) whGo = { lobby: nw[nw.length - 1].id };   // v30 새 로비 화면만: 바로 그 로비로 바꾸는 버튼
    $('gresAgain').hidden = !lastPull; $('gresWh').hidden = !nw.length; $('gresWh').textContent = whGo && whGo.lobby ? '이 로비로 바꾸기' : whGo && whGo.set ? '한 벌 모두 입기' : whGo && (whGo.cat === 'gun' || /^[mth]_/.test(whGo.cat)) ? '창고에서 장착' : '창고에서 입기';
    P.hidden = false;
    if (r.best >= 3) Audio.gacha && Audio.gacha('show', r.best); else Audio.gacha && Audio.gacha('small', r.best);
  }
  // ---------- 확률 공개 ----------
  function openOdds(box) {
    const B = BOXES[box], P = Eco.pool(box), grid = $('oddsGrid'); grid.innerHTML = '';
    $('oddsTitle').textContent = B.closed ? `${B.name} 내용물` : `${B.name} 확률`;
    if (B.closed) $('oddsNote').textContent = `${B.limited} — 판매가 끝난 한정판 상자입니다. 이제 열 수 없고, 아래 스킨은 다른 상자 · 오늘의 스킨 · 보상에서도 나오지 않습니다. 이미 가진 스킨은 그대로 쓸 수 있습니다. 아래 확률은 판매하던 때의 것입니다.`;
    else $('oddsNote').textContent = `1회 ${fmt(B.cost)} ${GOLD_NAME}. 한 번 뽑을 때마다 아래 확률로 하나가 나옵니다(10회는 10번 각각). 합계 100%.` + (B.forge ? ` 보증: UPGRADE 스킨이 나오지 않고 ${FORGE_PITY}번째가 되면 그 한 번은 반드시 UPGRADE 스킨(가지지 않은 것 먼저) — 지금 ${Eco.forgeInfo().left}번 남음. 이미 가진 UPGRADE 스킨이 나오면 대신 ${FORGE_DUP.map((x) => Evo.info(x.id).name + ' ' + fmt(x.n)).join(' · ')} 을 줍니다. 얻은 스킨은 LEVEL 0 부터 시작합니다.` : '') + (B.ny ? ` EXCLUSIVE 옷은 「한 벌」로 나와 겉옷 · 바지 · 모자 · 신발 · 장갑 · 헬멧 · 가방 일곱 점이 모두 들어옵니다. 이미 가진 것이 나오면 골드 탄피로 돌려받습니다(EXCLUSIVE ${fmt(DUP_GOLD[8])}).` : '');
    for (let r = RARITY.length - 1; r >= 0; r--) {
      const rows = P.filter((x) => x.rar === r); if (!rows.length) continue;
      const R = rarOf(r), sum = rows.reduce((a, x) => a + x.p, 0), sec = h('div', 'od-sec'); sec.style.setProperty('--rc', R.color);
      sec.appendChild(h('div', 'od-head', `<b>${R.name}</b><span>${sum.toFixed(2)}%</span>`));
      // 근접 무기 스킨도 총처럼 넓은 그림 칸 (' gun')
      for (const x of rows) { const row = h('div', 'od-row' + (x.k === 'gskin' || x.k === 'lobby' || (x.k === 'skin' && Body.SKINS[x.id] && meleeOfSlot(Body.SKINS[x.id].slot)) ? ' gun' : '')); row.innerHTML = `<span class="od-ico">${itemIcon(x)}</span><span class="od-name">${esc(itemName(x))}<small>${esc(itemSub(x))}</small></span><span class="od-p">${x.p.toFixed(x.p < 1 ? 3 : 2)}%</span>`; sec.appendChild(row); }
      grid.appendChild(sec);
    }
    $('oddsPanel').hidden = false;
  }
  // ---------- 미션 화면 ----------
  function renderMissions() {
    wallet($('misWallet'));
    const A = Eco.attendInfo(), row = $('attRow'); if (!row) return;
    row.innerHTML = '';
    let done = A.n % 7; if (!A.can && done === 0 && A.n > 0) done = 7;
    $('attSub').textContent = `누적 ${A.n}일` + (A.back ? ' · 기기 날짜가 마지막 출석보다 이릅니다' : '');
    ATTEND.forEach((R, i) => {
      const st = i < done ? 'got' : i === done && A.can ? 'now' : 'later', c = h('button', 'att-cell ' + st + (i === 6 ? ' big' : '')); c.type = 'button';
      c.innerHTML = `<span>${i + 1}일</span>${R.coin ? curHtml('coin', R.coin) : curHtml('gold', R.gold)}<em>${st === 'got' ? '받음' : st === 'now' ? '받기' : ''}</em>`;
      if (st === 'now') c.addEventListener('click', () => { click(); const r = Eco.attend(); if (r.err) return HUD.lobbyNote(r.err); Audio.gacha && Audio.gacha('small', 2); HUD.lobbyNote(`출석 ${r.day}일째 보상: ${r.reward.coin ? COIN_NAME + ' +' + r.reward.coin : GOLD_NAME + ' +' + r.reward.gold}`); });
      else c.disabled = true;
      row.appendChild(c);
    });
    // v46 새해 출석 (기간 안에만 보임)
    const N = Eco.nyInfo(), nr = $('nyAttRow'); $('nyAtt').hidden = !N.on; nr.innerHTML = '';
    if (N.on) {
      $('nyAttSub').textContent = N.n >= 7 ? `모두 받음 — 칭호 「${NY_ATT.title}」` : `${N.n} / 7일 · 1월 31일까지 · 이어서 오지 않아도 됨`;
      NY_ATT.days.forEach((R, i) => {
        const st = i < N.n ? 'got' : i === N.n && N.can ? 'now' : 'later', c = h('button', 'att-cell ' + st + (R.ti ? ' big' : '')); c.type = 'button';
        c.innerHTML = `<span>${i + 1}일</span>${R.coin ? curHtml('coin', R.coin) : curHtml('gold', R.gold)}${R.ti ? `<b class="nya-ti">칭호 「${NY_ATT.title}」</b>` : ''}<em>${st === 'got' ? '받음' : st === 'now' ? '받기' : ''}</em>`;
        if (st === 'now') c.addEventListener('click', () => { click(); const r = Eco.nyAttend(); if (r.err) return HUD.lobbyNote(r.err); Audio.gacha && Audio.gacha('small', r.reward.ti ? 4 : 2); HUD.lobbyNote(`새해 출석 ${r.day}일째: ${r.reward.coin ? COIN_NAME + ' +' + r.reward.coin : GOLD_NAME + ' +' + r.reward.gold}${r.reward.ti ? ` · 칭호 「${NY_ATT.title}」 (내 정보에서 달 수 있어요)` : ''}`); });
        else c.disabled = true;
        nr.appendChild(c);
      });
    }
    const L = Eco.questList();
    const list = (el, items) => {
      el.innerHTML = '';
      for (const q of items) {
        const r = h('div', 'mq' + (q.claimed ? ' claimed' : q.done ? ' done' : ''));
        const cur = q.unit === 'm' ? `${(q.cur / 1000).toFixed(1)} / ${q.goal / 1000}km` : q.unit === 's' ? `${Math.floor(q.cur / 60)} / ${q.goal / 60}분` : `${fmt(q.cur)} / ${fmt(q.goal)}`;
        r.innerHTML = `<span class="mq-txt"><b>${esc(q.name)}</b><span class="bar"><i style="width:${(q.cur / q.goal * 100).toFixed(1)}%"></i></span><small>${cur}</small></span>${curHtml('gold', q.gold)}`;
        const b = h('button', 'btn mq-btn', q.claimed ? '완료' : q.done ? '받기' : '진행 중'); b.type = 'button'; b.disabled = !q.done || q.claimed;
        b.addEventListener('click', () => { click(); const x = Eco.claim(q.id); if (x.err) return HUD.lobbyNote(x.err); Audio.gacha && Audio.gacha('small', 2); });
        r.appendChild(b); el.appendChild(r);
      }
    };
    list($('misDaily'), L.daily); list($('misWeekly'), L.weekly);
    const bo = $('misBonus'); bo.innerHTML = `<span>일일 미션 4개를 모두 받으면 보너스</span>${curHtml('gold', L.bonus.gold)}`;
    const bb = h('button', 'btn mq-btn', L.bonus.got ? '완료' : L.bonus.can ? '받기' : '잠김'); bb.type = 'button'; bb.disabled = !L.bonus.can;
    bb.addEventListener('click', () => { click(); const x = Eco.claimBonus(); if (x.err) return HUD.lobbyNote(x.err); Audio.gacha && Audio.gacha('small', 3); });
    bo.appendChild(bb);
    const now = new Date(), mid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1), left = Math.max(0, mid - now) / 60000;
    $('misReset').textContent = `초기화까지 ${Math.floor(left / 60)}시간 ${Math.floor(left % 60)}분`;
  }
  // ---------- 골드 탄피 이벤트 (상점 → 골드 이벤트) ----------
  const fmtLeft = (ms) => { const m = Math.ceil(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m}분`; };
  let evTimer = null;
  function renderEvents(body) {
    const I = Eco.evInfo(), EV = GOLD_EV;
    const card = (cls, icon, title, sub, prog, btnTxt, can, onClick, note) => {
      const c = h('div', 'ev-card ' + cls + (can ? ' ready' : ''));
      c.innerHTML = `<span class="ev-ico">${icon}</span><span class="ev-txt"><b>${title}</b><span>${sub}</span>${prog ? `<span class="ev-prog">${prog}</span>` : ''}</span>`;
      const b = h('button', 'ev-btn' + (can ? '' : ' off')); b.type = 'button'; b.innerHTML = btnTxt; b.disabled = !can;
      b.addEventListener('click', (e) => { e.stopPropagation(); if (can) onClick(); }); c.appendChild(b);
      if (note) c.appendChild(h('span', 'ev-note', note));
      body.appendChild(c);
    };
    const got = (r, what) => { if (r.err) { HUD.lobbyNote(r.err); return; } Audio.ui(); HUD.lobbyNote(`${what} · ${GOLD_NAME} +${fmt(r.gold)}`); wallet($('shopWallet')); render(); };
    card('rush', '🎁', '골드 러시', `하루 한 번 무료로 ${fmt(EV.rush)} 골드 탄피`, I.rush ? '오늘 받을 수 있음' : '내일 다시 열림', I.rush ? `받기 ${curHtml('gold', EV.rush)}` : '받음', I.rush, () => got(Eco.evClaim('rush'), '골드 러시'));
    const lk = I.luckyIn <= 0;
    card('lucky', '🎰', '행운의 골드 상자', `4시간마다 무료 · 50 ~ 1,000 골드 탄피 무작위 (1,000은 3%)`, lk ? '지금 열 수 있음' : `다음 상자까지 ${fmtLeft(I.luckyIn)}`, lk ? '열기' : '대기 중', lk, () => got(Eco.evClaim('lucky'), '행운의 골드 상자'));
    card('match', '⚔', '매치 보너스', `배틀로얄 한 판마다 자동 지급 · 기본 ${EV.match.base} + 처치당 ${EV.match.kill} + 10위 안 ${EV.match.top10} + 우승 ${EV.match.win} (하루 ${EV.match.max}판까지)`, `오늘 ${I.mg} / ${EV.match.max}판 · 받은 양 ${fmt(I.mgGold)}`, '자동', false, () => {}, '경기가 끝나면 바로 들어옵니다 (중간에 나가면 제외)');
    const wk = h('div', 'ev-card week' + (I.weekReady ? ' ready' : ''));
    wk.innerHTML = `<span class="ev-ico">📅</span><span class="ev-txt"><b>주간 출격 챌린지</b><span>이번 주 배틀로얄 판수를 채우면 보상 · 월요일 초기화</span><span class="ev-prog">이번 주 ${I.wm}판</span></span>`;
    const steps = h('span', 'ev-steps');
    EV.week.forEach(([n, g], i) => { const done = I.wc.includes(i), can = !done && I.wm >= n, b = h('button', 'ev-btn sm' + (can ? '' : ' off')); b.type = 'button'; b.disabled = !can; b.innerHTML = done ? `${n}판 ✓` : `${n}판 ${curHtml('gold', g)}`; b.addEventListener('click', () => got(Eco.evClaim('week', i), `주간 ${n}판 달성`)); steps.appendChild(b); });
    wk.appendChild(steps); body.appendChild(wk);
    const br = I.bountyReady > 0;
    card('bounty', '🎯', '처치 현상금', `이번 주 처치 ${EV.bounty.per}명마다 ${fmt(EV.bounty.gold)} 골드 탄피 (주 ${EV.bounty.max}번까지)`, `이번 주 처치 ${I.wk}명 · 받은 횟수 ${I.bc} / ${EV.bounty.max}`, br ? `받기 ${curHtml('gold', EV.bounty.gold)}` : '대기 중', br, () => got(Eco.evClaim('bounty'), '처치 현상금'));
    $('shopFoot').textContent = `이벤트 보상은 로그인하면 계정에 저장되고, 다른 기기에서 같은 날·같은 주 보상을 다시 받을 수는 없습니다. 훈련장·데스매치는 판수·처치에 들어가지 않습니다.`;
    clearTimeout(evTimer); if (!lk) evTimer = setTimeout(() => { const P = document.querySelector('[data-pane=shop]'); if (tab === 'event' && P && !P.hidden) render(); }, Math.min(60000, I.luckyIn + 200));
  }
  function badge() { const d = $('misDot'); if (d) d.hidden = !Eco.claimable(); const ev = Eco.evClaimable(), s = $('shopDot'), e2 = $('evDot'); if (s) s.hidden = !ev; if (e2) e2.hidden = !ev; }
  // 탭이 바뀔 때 (HUD.setTab에서 호출): 로비 3D 진열
  function onTab(t) {
    if ((t === 'shop' || t === 'mission' || t === 'pass') && Cloud.user) Cloud.pull();
    if (t !== 'shop') { clearTimeout(dsT); dsT = null; undress(); }   // v30.1 상점을 나가면 시계를 멈추고 입어 보던 옷을 원래대로
    if (t === 'shop') { render(); showcase(); }
    else if (t === 'mission') { renderMissions(); Lobby.show(null); }
    else if (t === 'pass') { Pass.render(true); Lobby.show(null); }
    else if (t !== 'custom') Lobby.show(null);
    badge();
  }
  function setup() {
    // v30.1 레일: 지금 분류를 다시 누르면 목록 맨 위로
    document.querySelectorAll('#shopTabs button').forEach((b) => b.addEventListener('click', () => { click(); if (tab === b.dataset.st) { const B = $('shopBody'); if (B) B.scrollTop = 0; return; } tab = b.dataset.st; armed = null; onTab('shop'); }));
    $('oddsClose').addEventListener('click', () => { click(); $('oddsPanel').hidden = true; });
    $('oddsPanel').addEventListener('click', (e) => { if (e.target === $('oddsPanel')) $('oddsPanel').hidden = true; });
    $('gresOk').addEventListener('click', () => { click(); $('gachaRes').hidden = true; setTimeout(() => Pass.notify(), 60); });   // v29 이어서 패스 보상
    $('gresAgain').addEventListener('click', () => { $('gachaRes').hidden = true; if (lastPull) buy(lastPull.box, lastPull.n); });
    $('gresWh').addEventListener('click', () => { click(); $('gachaRes').hidden = true; setTimeout(() => Pass.notify(), 60); if (whGo && whGo.lobby) { LobbyTheme.set(whGo.lobby); closeAll(); HUD.goTab('play'); HUD.lobbyNote(LobbyTheme.leaderLb() ? `로비 화면을 「${LOBBIES[whGo.lobby].name}」(으)로 골랐습니다 — 파티 중에는 방장의 로비가 보이고, 파티에서 나오면 보입니다` : `로비 화면을 「${LOBBIES[whGo.lobby].name}」(으)로 바꿨습니다 — 설정 › 로비에서 다시 고를 수 있습니다`); } else if (whGo && whGo.set) { HUD.wearSet(whGo.set); HUD.whOpen('top', null, whGo.set); } else if (whGo) HUD.whOpen(whGo.cat, whGo.gun, whGo.skin); else HUD.goTab('custom'); });
    $('csSkip').addEventListener('click', (e) => { e.stopPropagation(); Cutscene.skip(); });
    $('csLayer').addEventListener('click', () => Cutscene.skip());
    if (typeof Evo !== 'undefined' && Evo.on) Evo.on(() => shopWal());   // 공방 재료가 바뀌면 오늘의 스킨 재화 칸도
    Eco.on(() => { shopWal(); wallet($('misWallet')); badge(); if (!$('lobby').hidden) { const P = document.querySelector('[data-pane=mission]'); if (P && !P.hidden) renderMissions(); } });
    badge();
    // 첫 접속 선물 안내 (재화가 새로 생긴 경우)
    //  v33.3 새 계정에만 한 번: 로그인 기록을 받아 합친 뒤에 확인 · 경기를 한 번이라도 한 계정이나 이미 띄운 계정(welcomed — 서버와 합쳐도 유지)은 띄우지 않음
    const welcome = (n) => {
      if ((Cloud.status === 'restoring' || Cloud.status === 'syncing') && n < 40) { setTimeout(() => welcome(n + 1), 500); return; }
      const e = Eco.E(); if (e.welcome !== 1 || e.welcomed) return;
      e.welcomed = 1; saveStats(); if (!(STATS.matches > 0)) HUD.lobbyNote(`첫 접속 선물: ${GOLD_NAME} ${fmt(WELCOME_GOLD)} — 상점에서 상자를 뽑아 보세요`);
    };
    setTimeout(() => welcome(0), 1200);
    setInterval(() => { if (G.state === 'lobby') badge(); }, 30000);
  }
  // 경기가 시작되면 상점 창·컷신을 닫는다 (파티 방장이 시작하는 경우 등)
  function closeAll() { if (Cutscene.active) Cutscene.skip(); for (const id of ['gachaRes', 'oddsPanel']) { const e = $(id); if (e) e.hidden = true; } armed = null; clearTimeout(dsT); dsT = null; undress(); }
  // v29 배틀패스 보상 열기 (10_shop_pass.js): 결과 창이나 컷신이 떠 있으면 false
  const busy = () => Cutscene.active || !$('gachaRes').hidden;
  function passReveal(r, title, box) { if (busy()) return false; reveal(r, title, box, { pass: true }); return true; }
  return { vehReady, planeThumb, passReveal, busy, render, dsArt, showcase, renderMissions, setup, onTab, closeAll, crate, crateThumb, vehThumb, vehPaintImgEl, vehBaseThumb, gunThumb, gunImgEl, gearImgEl, gearImg, meleeThumb, meleeThumbCached, meleeImgEl, meleeImg, itemImgEl, itemImg, itemThumb, itemPerk, pump, itemIcon, itemName, skinSvg, wallet, openOdds, badge, goldIco, coinIco, gcoinIco, curHtml, get sel() { return { tab, box: selBox, veh: selVeh, gun: selGun, ex: exSub }; } };
})();

// ============================================================
// 고등급 뽑기 컷신 (초희귀·슈퍼레어·울트라레어)
//  어두운 무대 → 카메라가 다가감 → 상자가 흔들리며 뚜껑 틈 빛이 파랑→보라→핑크→빨강으로 단계 상승(등급까지)
//  → 뚜껑이 튀어 오르고 빛기둥·불꽃 → 등급·이름 표시 → 결과 카드. 화면을 누르면 건너뛴다
//  총기 상자는 상자만 총 케이스로 바뀌고, 총기 스킨이 나오면 열린 케이스에서 그 총이 떠올라 돈다(울트라레어는 빛 띠와 함께 나타남)
// ============================================================
const Cutscene = (() => {
  let S = null, active = false, t = 0, t0 = 0, last = 0, D = 3, tier = 3, cb = null, steps = [], stepI = 0, opened = false, item = null;
  const DUR = { 3: 3.0, 4: 3.8, 5: 4.9, 8: 5.6 };
  function texDot() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
  function texBeam() { const c = document.createElement('canvas'); c.width = 8; c.height = 128; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 8, 128); return new THREE.CanvasTexture(c); }
  function texFloor() { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, '#2a2f33'); gr.addColorStop(0.6, '#121517'); gr.addColorStop(1, '#07090b'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(255,255,255,0.05)'; for (let r = 20; r < 128; r += 18) { g.beginPath(); g.arc(128, 128, r, 0, TAU); g.stroke(); } return new THREE.CanvasTexture(c); }
  function build() {
    const sc = new THREE.Scene(); sc.background = new THREE.Color(0x07090b); sc.fog = new THREE.Fog(0x07090b, 8, 22);
    const cam = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.05, 60);
    sc.add(new THREE.HemisphereLight(0x8090a0, 0x101010, 0.55));
    const key = new THREE.SpotLight(0xffffff, 1.6, 14, 0.6, 0.5); key.position.set(1.5, 5, 3); sc.add(key); sc.add(key.target);
    const glow = new THREE.PointLight(0x4d8fff, 0, 6, 2); glow.position.set(0, 0.9, 0); sc.add(glow);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(7, 48), new THREE.MeshBasicMaterial({ map: texFloor() })); floor.rotation.x = -Math.PI / 2; sc.add(floor);
    const ringM = new THREE.MeshBasicMaterial({ color: 0x4d8fff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.05, 48), ringM); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; sc.add(ring);
    const pillarM = new THREE.MeshBasicMaterial({ map: texBeam(), color: 0x4d8fff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.42, 9, 24, 1, true), pillarM); pillar.position.y = 0.6 + 4.5; pillar.scale.y = 0.01; sc.add(pillar);
    // 뚜껑 틈에서 새는 빛살 (방사형 판)
    const raysM = new THREE.MeshBasicMaterial({ map: texBeam(), color: 0x4d8fff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const rays = new THREE.Group(); for (let i = 0; i < 10; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 2.2), raysM); p.position.y = 1.1; p.rotation.set(0, i / 10 * Math.PI, (i % 2 ? 1 : -1) * 0.35); rays.add(p); } sc.add(rays);
    // 불꽃 입자
    const N = 260, pos = new Float32Array(N * 3), vel = new Float32Array(N * 3);
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pm = new THREE.PointsMaterial({ map: texDot(), color: 0x4d8fff, size: 0.09, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const pts = new THREE.Points(pg, pm); pts.frustumCulled = false; sc.add(pts);
    S = { sc, cam, key, glow, ring, ringM, pillar, pillarM, rays, raysM, pts, pm, pos, vel, N, box: null, crate: null, floor };
  }
  const colOf = (r) => rarOf(r).hex;
  function setCol(hex) { for (const m of [S.ringM, S.pillarM, S.raysM, S.pm]) m.color.setHex(hex); S.glow.color.setHex(hex); if (S.crate) S.crate.seamMat.color.setHex(hex); }
  function resetParticles(burst) {
    for (let i = 0; i < S.N; i++) {
      const a = Math.random() * TAU, r = burst ? 0.1 : 0.9 + Math.random() * 0.8;
      S.pos[i * 3] = Math.cos(a) * r; S.pos[i * 3 + 1] = burst ? (S.crate ? S.crate.lidY : 0.62) + 0.08 : Math.random() * 0.4; S.pos[i * 3 + 2] = Math.sin(a) * r;
      const sp = burst ? 2 + Math.random() * 4 : 0.2 + Math.random() * 0.5;
      S.vel[i * 3] = burst ? Math.cos(a) * sp * 0.5 : -Math.sin(a) * sp; S.vel[i * 3 + 1] = burst ? 2 + Math.random() * 5 : 0.4 + Math.random() * 0.8; S.vel[i * 3 + 2] = burst ? Math.sin(a) * sp * 0.5 : Math.cos(a) * sp;
    }
    S.pts.geometry.attributes.position.needsUpdate = true;
  }
  // ---------- 엡실론 획득 연출 (6.6초, 눌러서 건너뛰기) ----------
  //  ① 공간 전환: 상자·바닥이 사라지고 어둠 속 가운데에 가는 빛의 균열이 생김
  //  ② 무기 등장: 균열 앞 어둠 속에서 총이 천천히 돌며 나타남(빛 띠와 함께) · 균열이 넓어져 빛의 문이 됨
  //  ③ 엡실론 각인: 총 옆에 ε 엠블럼이 떠오르고 EPSILON · 무기 이름 · 컬렉션 번호가 나타남
  //  ④ 최종 공개: 번쩍임 · 빛기둥 · 스킨 색 입자 폭발 · 그 스킨의 살펴보기 효과
  const EPS_D = 6.6, EPS = { crack: 0.2, show: 1.2, mark: 3.2, reveal: 4.5 };
  const crackTex = () => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(32, 0); for (let y = 0; y <= 256; y += 12) g.lineTo(32 + (Math.random() - 0.5) * 10 + Math.sin(y / 256 * Math.PI) * 10, y); for (let y = 256; y >= 0; y -= 12) g.lineTo(32 + (Math.random() - 0.5) * 10 - Math.sin(y / 256 * Math.PI) * 10, y); g.closePath(); g.fill(); return new THREE.CanvasTexture(c); };
  function epsSetup(top) {
    const d = GSKINS[top.id], pal = (d.fx && d.fx.pal) || [0xc084fc];
    if (!S.eps) {
      const grp = new THREE.Group(), add = (map, color) => new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
      const crack = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), add(crackTex(), 0xffffff)); crack.position.set(0, 1.25, -0.6); grp.add(crack);
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), add(texDot(), 0xc084fc)); halo.position.set(0, 1.25, -0.65); grp.add(halo);
      const emb = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false })); emb.position.set(-0.95, 1.55, 0.1); grp.add(emb);
      S.sc.add(grp); S.eps = { grp, crack, halo, emb };
    }
    const E = S.eps; E.grp.visible = true; E.pal = pal; E.burst = false; E.drawn = false; E.marked = false;
    E.emb.material.map = GunDeco.epsTex(d.no || '01'); E.emb.material.needsUpdate = true; E.emb.material.opacity = 0; E.emb.scale.setScalar(0.001);
    E.crack.material.opacity = 0; E.halo.material.opacity = 0; E.halo.material.color.setHex(pal[0]);
    S.crate.root.visible = false; S.floor.visible = false; S.ring.visible = false; S.key.intensity = 0; S.pm.color.setHex(pal[0]);
    $('csLayer').classList.add('eps');
    Audio.gacha && Audio.gacha('start', 5);
  }
  function epsMark() {
    const E = S.eps, d = GSKINS[item.id]; E.marked = true;
    $('csRar').textContent = 'EPSILON'; $('csRar').style.color = ''; $('csName').textContent = `${GunSkin.name(item.id)} · Ε-${d.no || '01'}`;
    $('csText').className = 'cs-text on r7 eps';
    if (typeof Audio !== 'undefined' && Audio.skinFx) Audio.skinFx('draw', d.fx.kind, null, true);
  }
  function epsReveal(silent) {
    const E = S.eps; opened = true; E.burst = true;
    if (!E.marked) epsMark();
    if (S.gun && !S.gun.visible) { S.gun.visible = true; S.gun.position.set(0, 1.25, 0); }
    resetParticles(true); for (let i = 0; i < S.N; i++) { S.pos[i * 3] = 0; S.pos[i * 3 + 1] = 1.25; S.pos[i * 3 + 2] = 0; }
    S.pm.opacity = 1; $('csFlash').className = 'cs-flash on';
    if (!silent) { Audio.gacha && Audio.gacha('open', 5); if (S.gun) GunSkin.inspect(S.gun.userData.gun, null, 0.2); }
  }
  function epsUpdate(dt) {
    const E = S.eps, cam = S.cam, g = S.gun;
    const dolly = smoothstep01(clamp((t - EPS.show) / 2.4, 0, 1)), back = smoothstep01(clamp((t - EPS.reveal) / 1.2, 0, 1));
    cam.position.set(Math.sin(t * 0.25) * 0.15, 1.3, lerp(lerp(3.3, 2.5, dolly), 3.0, back)); cam.lookAt(0, 1.25, 0);
    // ① 균열
    const ck = clamp((t - EPS.crack) / 0.9, 0, 1), wide = smoothstep01(clamp((t - EPS.show) / 1.6, 0, 1));
    E.crack.scale.set(0.04 + 0.12 * ck + 0.36 * wide + (Math.random() - 0.5) * 0.02, 0.1 + 2.2 * ck, 1); E.crack.material.opacity = Math.min(1, ck * 1.4) * (1 - wide * 0.45) * (1 - back * 0.6);
    E.halo.scale.setScalar(0.4 + 2.2 * ck + 1.6 * wide); E.halo.material.opacity = 0.42 * ck * (1 - back * 0.5);
    // ② 무기: 어둠 속에서 돌며 나타남 (빛이 천천히 들어옴)
    if (g) {
      if (t >= EPS.show && !E.drawn) { E.drawn = true; g.visible = true; GunSkin.draw(g.userData.gun, 1.1, null); }
      g.position.set(0, 1.25 + Math.sin(t * 1.4) * 0.025, 0); g.rotation.set(0.08, 0.6 + t * 0.55, 0);
    }
    S.key.intensity = 1.8 * smoothstep01(clamp((t - EPS.show) / 1.8, 0, 1)); S.glow.intensity = 1.5 * wide + 2 * back; S.glow.color.setHex(E.pal[0]);
    // ③ 각인: ε 엠블럼 + 이름
    if (t >= EPS.mark && !E.marked) epsMark();
    const mk = smoothstep01(clamp((t - EPS.mark) / 0.6, 0, 1)); E.emb.material.opacity = mk; E.emb.scale.set(0.5 * mk + 0.001, 0.66 * mk + 0.001, 1); E.emb.rotation.y = 0.35 + Math.sin(t * 1.2) * 0.12;
    // ④ 최종 공개
    if (t >= EPS.reveal && !opened) epsReveal(false);
    if (opened) {
      const u = t - EPS.reveal; S.pillar.position.y = 1.25; S.pillar.scale.y = Math.max(0.01, Math.min(1, u * 3)); S.pillarM.opacity = Math.min(0.22, u * 1.5) * (0.85 + 0.15 * Math.sin(u * 20)); S.pillarM.color.setHex(E.pal[0]);
      if (u > 0.25 && $('csFlash').className === 'cs-flash on') $('csFlash').className = 'cs-flash';
      S.pm.opacity = Math.max(0, 1 - u * 0.5);
    } else S.pm.opacity = Math.min(0.7, t * 0.3);
    // 입자: 공개 전에는 균열 쪽으로 천천히 떠오름, 공개 때 사방으로
    const P = S.pos, V = S.vel;
    for (let i = 0; i < S.N; i++) {
      const j = i * 3;
      if (opened) { V[j + 1] -= 1.2 * dt; P[j] += V[j] * dt * 0.8; P[j + 1] += V[j + 1] * dt * 0.5; P[j + 2] += V[j + 2] * dt * 0.8; }
      else { P[j + 1] += V[j + 1] * dt * 0.6; if (P[j + 1] > 2.6) P[j + 1] = 0; }
    }
    S.pts.geometry.attributes.position.needsUpdate = true;
    if (t >= D) finish();
  }
  // ---------- v28.9 UPGRADE 총기 스킨 획득 연출 (7초, 눌러서 건너뛰기) — 공방 금고 ----------
  //  ① 단조로: 공방 금고가 열리지 않고 금빛 육각 문양 속으로 가라앉음 · 바닥에서 불티가 솟음
  //  ② 단조 고리: 총 뒤에 세로 육각 고리(그 스킨의 빛 색)가 돌며 커지고 · 총이 어둠 속에서 돌며 나타남 · 고리 아래 LEVEL 0~7 눈금이 하나씩 켜짐
  //  ③ 각인: 그 스킨의 엠블럼 + UPGRADE · 이름 · LEVEL 0  ④ 최종 공개: 번쩍임 · 빛기둥 · 불티 폭발 · 그 스킨의 살펴보기 효과
  const UPG_D = 7.0, UP = { show: 1.1, pips: 1.55, mark: 3.7, reveal: 4.8 };
  function sigilTex() {   // 바닥 문양: 겹 육각 · 바퀴살 · 바깥 원과 눈금
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), C = 256;
    const hex = (r, a0 = 0) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = a0 + i * Math.PI / 3; g.lineTo(C + Math.cos(a) * r, C + Math.sin(a) * r); } g.closePath(); };
    g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.arc(C, C, 244, 0, TAU); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(C, C, 226, 0, TAU); g.stroke();
    for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, r0 = i % 6 ? 230 : 212; g.lineWidth = i % 6 ? 2 : 5; g.beginPath(); g.moveTo(C + Math.cos(a) * r0, C + Math.sin(a) * r0); g.lineTo(C + Math.cos(a) * 244, C + Math.sin(a) * 244); g.stroke(); }
    g.lineWidth = 5; hex(190, Math.PI / 6); g.stroke(); g.lineWidth = 3; hex(150); g.stroke(); hex(96, Math.PI / 6); g.stroke();
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.beginPath(); g.moveTo(C + Math.cos(a) * 96, C + Math.sin(a) * 96); g.lineTo(C + Math.cos(a) * 150, C + Math.sin(a) * 150); g.stroke(); }
    return new THREE.CanvasTexture(c);
  }
  // 단조 고리: 두꺼운 육각 테 + 바깥 원 + 아래쪽 호의 LEVEL 0~7 눈금(n 개 켜짐)
  function forgeRing(cv, n) {
    const g = cv.getContext('2d'), C = 256; g.clearRect(0, 0, 512, 512);
    const hex = (r) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * Math.PI / 3; g.lineTo(C + Math.cos(a) * r, C + Math.sin(a) * r); } g.closePath(); };
    g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 14; hex(200); g.stroke(); g.lineWidth = 3; hex(176); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 3; g.beginPath(); g.arc(C, C, 236, -Math.PI * 0.95, -Math.PI * 0.05); g.stroke();
    for (let i = 0; i <= UPG_MAX; i++) {
      const a = Math.PI * (0.78 - i / UPG_MAX * 0.56), x = C + Math.cos(a) * 232, y = C + Math.sin(a) * 232, on = i < n;
      g.fillStyle = on ? '#ffffff' : 'rgba(255,255,255,0.18)'; g.beginPath(); g.moveTo(x, y - 13); g.lineTo(x + 9, y); g.lineTo(x, y + 13); g.lineTo(x - 9, y); g.closePath(); g.fill();
    }
  }
  function upgSetup(top) {
    const sk = UPGM.SK[top.id], col = sk ? sk.acc : 0xe6cf9a;
    if (!S.upg) {
      const grp = new THREE.Group(), add = (map, color) => new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
      const sigil = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), add(sigilTex(), 0xe6cf9a)); sigil.rotation.x = -Math.PI / 2; sigil.position.y = 0.02; grp.add(sigil);
      const cv = document.createElement('canvas'); cv.width = cv.height = 512; const rt = new THREE.CanvasTexture(cv);
      const ring = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), add(rt, 0xffffff)); ring.position.set(0, 1.25, -0.55); grp.add(ring);
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), add(texDot(), 0xffffff)); halo.position.set(0, 1.25, -0.62); grp.add(halo);
      const emb = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false })); emb.position.set(-0.98, 1.55, 0.1); grp.add(emb);
      S.sc.add(grp); S.upg = { grp, sigil, ring, halo, emb, cv, rt };
    }
    const E = S.upg; E.grp.visible = true; E.col = col; E.base = top.id; E.burst = false; E.drawn = false; E.marked = false; E.pip = -1;
    forgeRing(E.cv, 0); E.rt.needsUpdate = true;
    E.ring.material.color.setHex(col); E.halo.material.color.setHex(col); E.ring.material.opacity = 0; E.halo.material.opacity = 0; E.sigil.material.opacity = 0; E.ring.scale.setScalar(0.001);
    E.emb.material.map = UPGM.emblemTex(top.id, 2); E.emb.material.needsUpdate = true; E.emb.material.opacity = 0; E.emb.scale.setScalar(0.001);
    S.ring.visible = false; S.pm.color.setHex(0xffc870); setCol(0xe6cf9a); S.pm.color.setHex(0xffc870);
    $('csLayer').classList.add('upg');
    Audio.gacha && Audio.gacha('start', 5);
  }
  function upgMark() {
    const E = S.upg, d = GSKINS[item.id]; E.marked = true;
    $('csRar').textContent = 'UPGRADE'; $('csRar').style.color = ''; $('csName').textContent = `${GunSkin.name(item.id)} · LEVEL 0 → ${UPG_MAX}`;
    $('csText').className = 'cs-text on r9 upg';
    if (typeof Audio !== 'undefined' && Audio.skinFx && d && d.fx) Audio.skinFx('draw', d.fx.kind, null, true);
  }
  function upgReveal(silent) {
    const E = S.upg; opened = true; E.burst = true;
    if (!E.marked) upgMark();
    if (E.pip < UPG_MAX + 1) { E.pip = UPG_MAX + 1; forgeRing(E.cv, E.pip); E.rt.needsUpdate = true; }
    if (S.gun && !S.gun.visible) { S.gun.visible = true; S.gun.position.set(0, 1.25, 0); }
    if (S.crate) S.crate.root.visible = false;
    resetParticles(true); for (let i = 0; i < S.N; i++) { S.pos[i * 3] = 0; S.pos[i * 3 + 1] = 1.25; S.pos[i * 3 + 2] = 0; }
    S.pm.color.setHex(E.col); S.pm.opacity = 1; $('csFlash').className = 'cs-flash on';
    if (!silent) { Audio.gacha && Audio.gacha('open', 5); if (S.gun) GunSkin.inspect(S.gun.userData.gun, null, 0.2); }
  }
  function upgUpdate(dt) {
    const E = S.upg, cam = S.cam, g = S.gun, C = S.crate;
    const app = smoothstep01(clamp(t / UP.show, 0, 1)), dolly = smoothstep01(clamp((t - UP.show) / 2.2, 0, 1)), back = smoothstep01(clamp((t - UP.reveal) / 1.2, 0, 1));
    cam.position.set(lerp(1.4, Math.sin(t * 0.25) * 0.15, dolly), lerp(lerp(2.6, 1.9, app), 1.32, dolly), lerp(lerp(4.6, 3.6, app), lerp(2.55, 3.05, back), dolly)); cam.lookAt(0, lerp(0.45, 1.25, dolly), 0);
    // ① 단조로: 금고가 문양 속으로 가라앉음 (뚜껑 틈 금빛)
    if (C && C.root.visible) { const sk = smoothstep01(clamp((t - 0.35) / 1.3, 0, 1)); C.root.position.y = -0.75 * sk; C.root.rotation.y = t * 0.5; C.seamMat.opacity = Math.min(1, t * 1.6) * (1 - sk * 0.6); if (sk >= 1) C.root.visible = false; }
    E.sigil.material.opacity = Math.min(0.85, t * 0.9) * (1 - back * 0.4); E.sigil.rotation.z = t * 0.18;
    // ② 단조 고리 + 총
    const rg = smoothstep01(clamp((t - UP.show + 0.3) / 1.2, 0, 1));
    E.ring.scale.setScalar(0.001 + rg * (1 + back * 0.08)); E.ring.material.opacity = rg * 0.9; E.ring.rotation.z = Math.sin(t * 0.7) * 0.08;
    E.halo.scale.setScalar(0.5 + 2.4 * rg + 1.2 * back); E.halo.material.opacity = 0.35 * rg;
    if (g) {
      if (t >= UP.show && !E.drawn) { E.drawn = true; g.visible = true; GunSkin.draw(g.userData.gun, 1.1, null); }
      g.position.set(0, 1.25 + Math.sin(t * 1.4) * 0.025, 0); g.rotation.set(0.08, Math.PI / 2 + 0.35 + (t - UP.reveal) * 0.45, 0);   // 총구 쪽부터 나와 공개 때 옆모습
    }
    // LEVEL 0~7 눈금이 하나씩 (UP.pips → UP.mark)
    if (!opened) { const want = clamp(Math.floor((t - UP.pips) / ((UP.mark - UP.pips) / (UPG_MAX + 1))) + 1, 0, UPG_MAX + 1); if (want !== E.pip && want > 0) { E.pip = want; forgeRing(E.cv, want); E.rt.needsUpdate = true; Audio.gacha && Audio.gacha('tick', Math.min(5, 1 + (want >> 1))); } }
    S.key.intensity = 1.8 * smoothstep01(clamp((t - UP.show) / 1.8, 0, 1)); S.glow.color.setHex(E.col); S.glow.intensity = 1.4 * rg + 2 * back;
    // ③ 각인
    if (t >= UP.mark && !E.marked) upgMark();
    const mk = smoothstep01(clamp((t - UP.mark) / 0.6, 0, 1)); E.emb.material.opacity = mk; E.emb.scale.set(0.62 * mk + 0.001, 0.62 * mk + 0.001, 1); E.emb.rotation.y = 0.35 + Math.sin(t * 1.2) * 0.12;
    // ④ 최종 공개
    if (t >= UP.reveal && !opened) upgReveal(false);
    if (opened) {
      const u = t - UP.reveal; S.pillar.position.y = 1.25; S.pillar.scale.y = Math.max(0.01, Math.min(1, u * 3)); S.pillarM.opacity = Math.min(0.24, u * 1.5) * (0.85 + 0.15 * Math.sin(u * 20)); S.pillarM.color.setHex(E.col);
      if (u > 0.25 && $('csFlash').className === 'cs-flash on') $('csFlash').className = 'cs-flash';
      S.pm.opacity = Math.max(0, 1 - u * 0.5);
    } else S.pm.opacity = Math.min(0.8, t * 0.5);
    // 불티: 공개 전에는 바닥에서 솟아오름, 공개 때 사방으로
    const P = S.pos, V = S.vel;
    for (let i = 0; i < S.N; i++) {
      const j = i * 3;
      if (opened) { V[j + 1] -= 1.2 * dt; P[j] += V[j] * dt * 0.8; P[j + 1] += V[j + 1] * dt * 0.5; P[j + 2] += V[j + 2] * dt * 0.8; }
      else { P[j + 1] += V[j + 1] * dt * 1.1; P[j] *= 1 - dt * 0.15; P[j + 2] *= 1 - dt * 0.15; if (P[j + 1] > 2.6) { const a = Math.random() * TAU, r = 0.5 + Math.random() * 1.1; P[j] = Math.cos(a) * r; P[j + 1] = 0; P[j + 2] = Math.sin(a) * r; } }
    }
    S.pts.geometry.attributes.position.needsUpdate = true;
    if (t >= D) finish();
  }
  // ---------- 엡실론 차량 획득 연출 (8.8초, 눌러서 건너뛰기) ----------
  //  ① 화면이 어두워지며 바닥에 거대한 금색 원형 문양 ② 사방에서 금속 파편이 모여 차량의 윤곽을 만듦 ③ 헤드램프가 켜지며 차량 전체 공개(시동음)
  //  ④ 카메라가 앞 → 옆 → 뒤로 ⑤ 화면 가운데 EPSILON ⑥ 마지막으로 이름(IMPERIAL X-01)과 엠블럼
  const VEPS_D = 8.8, VE = { form: 1.0, reveal: 3.3, lights: 3.45, eps: 4.6, name: 7.0 };
  const VCAM = [[0, [0, 7.4, 9.6], [0, 0.4, 0]], [3.0, [6.6, 3.3, 6.6], [0, 0.7, 0]], [3.9, [0.9, 1.05, 6.7], [0, 0.85, 1.4]], [5.2, [7.0, 1.35, 0.4], [0, 0.85, 0]],
    [6.5, [-1.4, 1.6, -7.0], [0, 0.9, -0.6]], [7.1, [-5.8, 1.7, -4.4], [0, 0.9, -0.2]], [7.9, [-5.3, 1.9, 5.7], [0, 0.95, 0.2]], [8.8, [-5.9, 2.1, 6.3], [0, 1.0, 0.2]]];   // 뒤 → 왼쪽 옆을 돌아 → 비스듬한 앞 (차를 뚫고 지나가지 않게)
  const CIRC = {};
  function circleTex(V) {
    if (CIRC[V.name]) return CIRC[V.name];
    const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.translate(512, 512); g.strokeStyle = '#fff'; g.fillStyle = '#fff';
    const ring = (r, w, a = 1) => { g.globalAlpha = a; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.globalAlpha = 1; };
    ring(500, 6); ring(482, 2, 0.7); ring(382, 4); ring(300, 2, 0.6); ring(150, 3);
    for (let i = 0; i < 120; i++) { const a = i / 120 * TAU, r0 = i % 10 ? 470 : 452; g.lineWidth = i % 10 ? 2 : 4; g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * 482, Math.sin(a) * 482); g.stroke(); }
    const txt = `EPSILON VEHICLE COLLECTION  ·  ${V.name}  ·  EP-${V.no}  ·  `, n = txt.length; g.font = '800 36px "Saira Condensed","Arial Narrow",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * TAU); g.translate(0, -428); g.fillText(txt[i], 0, 0); g.restore(); }
    for (const rot of [0, Math.PI / 4]) { g.save(); g.rotate(rot); g.lineWidth = 3; g.strokeRect(-268, -268, 536, 536); g.restore(); }
    g.globalAlpha = 0.5; g.lineWidth = 2; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 160, Math.sin(a) * 160); g.lineTo(Math.cos(a) * 292, Math.sin(a) * 292); g.stroke(); } g.globalAlpha = 1;
    g.lineWidth = 6; g.beginPath(); g.moveTo(0, -132); g.lineTo(102, 0); g.lineTo(0, 132); g.lineTo(-102, 0); g.closePath(); g.stroke();
    return (CIRC[V.name] = new THREE.CanvasTexture(c));
  }
  function vepsSetup(top) {
    const V = VSKINS[top.id];
    if (!S.veps) {
      const grp = new THREE.Group(), tex = circleTex(V);
      const addM = (map, color) => new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
      const circ = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), addM(tex, 0xffcf6e)); circ.rotation.x = -Math.PI / 2; circ.position.y = 0.03; grp.add(circ);
      const circ2 = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), addM(tex, 0xfff1c8)); circ2.rotation.x = -Math.PI / 2; circ2.position.y = 0.035; grp.add(circ2);
      const rim = new THREE.DirectionalLight(0xcfd8ff, 0); rim.position.set(-3, 4, -6); grp.add(rim);
      const fill = new THREE.DirectionalLight(0xffe6c0, 0); fill.position.set(4, 3, 6); grp.add(fill);
      const emb = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false })); grp.add(emb);
      const N = 1200, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), pg = new THREE.BufferGeometry();
      pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const pm = new THREE.PointsMaterial({ size: 0.06, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
      const frag = new THREE.Points(pg, pm); frag.frustumCulled = false; grp.add(frag);
      S.sc.add(grp); S.veps = { grp, circ, circ2, rim, fill, emb, frag, pm, pos, col, N, from: new Float32Array(N * 3), to: new Float32Array(N * 3), delay: new Float32Array(N), L: VehFx.mkL() };
    }
    const E = S.veps; E.grp.visible = true; E.marked = E.named = E.lit = false; E.V = V; E.circ.material.map = E.circ2.material.map = circleTex(V); E.circ.material.needsUpdate = E.circ2.material.needsUpdate = true;
    if (S.car) S.sc.remove(S.car.root);
    const P = S.car = VehModels.instance(V.veh, top.id, typeof Evo !== 'undefined' ? Evo.lv(top.id) : 0); VehFx.attach(P); P.root.visible = false; S.sc.add(P.root); P.root.updateMatrixWorld(true);
    { const bb = new THREE.Box3(); for (const m of P.meshes) if (!m.userData.fx && m.geometry) bb.expandByObject(m); E.camK = clamp((bb.max.z - bb.min.z) / 4.7, 1, 1.35); }   // 긴 차(픽업)는 카메라를 그만큼 멀리 (빛줄기 같은 효과는 빼고 잼)
    VehFx.setSerial(P, Eco.serialOf(top.id)); VehFx.apply(P, VehFx.mkL());
    // 파편이 모일 자리: 차체 표면의 점들 (정점 수에 비례해 고름)
    const src = P.meshes.filter((m) => m.geometry && m.geometry.attributes.position && !m.userData.fx && m.parent === P.body && m.geometry.attributes.position.count > 60);
    const tot = src.reduce((a, m) => a + m.geometry.attributes.position.count, 0), _v = new THREE.Vector3(), C = new THREE.Color();
    for (let i = 0; i < E.N; i++) {
      let r = Math.random() * tot, m = src[0]; for (const x of src) { r -= x.geometry.attributes.position.count; if (r < 0) { m = x; break; } }
      const a = m.geometry.attributes.position; _v.fromBufferAttribute(a, Math.floor(Math.random() * a.count)).applyMatrix4(m.matrixWorld);
      E.to[i * 3] = _v.x; E.to[i * 3 + 1] = _v.y; E.to[i * 3 + 2] = _v.z;
      const an = Math.random() * TAU, rr = 6 + Math.random() * 5; E.from[i * 3] = Math.cos(an) * rr; E.from[i * 3 + 1] = 0.2 + Math.random() * 5; E.from[i * 3 + 2] = Math.sin(an) * rr;
      E.delay[i] = Math.random() * 0.9;
      C.setHex(Math.random() < 0.62 ? 0xc9ced6 : Math.random() < 0.6 ? 0xe0b45a : 0xffffff); E.col[i * 3] = C.r; E.col[i * 3 + 1] = C.g; E.col[i * 3 + 2] = C.b;
    }
    E.frag.geometry.attributes.color.needsUpdate = true;
    E.emb.material.map = GunDeco.epsTex(V.no || 'V001'); E.emb.material.needsUpdate = true; E.emb.material.opacity = 0;
    if (S.crate) S.crate.root.visible = false; S.ring.visible = false; S.key.intensity = 0; S.glow.intensity = 0; S.pm.opacity = 0;
    S.fogSave = [S.sc.fog.near, S.sc.fog.far]; S.sc.fog.near = 14; S.sc.fog.far = 40;
    $('csLayer').classList.add('eps');
    Audio.gacha && Audio.gacha('start', 5);
  }
  function vepsReveal(silent) {
    opened = true; const E = S.veps; S.car.root.visible = true; $('csFlash').className = 'cs-flash on';
    if (!silent) Audio.gacha && Audio.gacha('open', 5);
    else { E.marked = E.named = true; $('csRar').textContent = E.V.rar === 9 ? 'EPSILON · UPGRADE' : 'EPSILON'; $('csName').textContent = `${E.V.name} · EP-${E.V.no}`; $('csText').className = 'cs-text on r7 eps'; }
  }
  function vepsUpdate(dt) {
    const E = S.veps, P = S.car, cam = S.cam, L = E.L;
    // 카메라: 위에서 넓게 → 둘레를 돌며 → 앞 → 옆 → 뒤 → 비스듬한 앞
    let i = 0; while (i < VCAM.length - 2 && t > VCAM[i + 1][0]) i++;
    const a = VCAM[i], b = VCAM[i + 1], u = smoothstep01(clamp((t - a[0]) / (b[0] - a[0]), 0, 1));
    const cmk = E.camK || 1; cam.position.set(lerp(a[1][0], b[1][0], u) * cmk, lerp(a[1][1], b[1][1], u) * (0.6 + 0.4 * cmk), lerp(a[1][2], b[1][2], u) * cmk); cam.lookAt(lerp(a[2][0], b[2][0], u), lerp(a[2][1], b[2][1], u), lerp(a[2][2], b[2][2], u));
    // ① 금색 원형 문양
    const ck = smoothstep01(clamp(t / 1.2, 0, 1));
    E.circ.scale.setScalar(9.4 * (0.55 + 0.45 * ck)); E.circ.rotation.z = t * 0.12; E.circ.material.opacity = 0.9 * ck * (opened ? 0.75 : 1);
    E.circ2.scale.setScalar(5.4 * (0.4 + 0.6 * ck)); E.circ2.rotation.z = -t * 0.32; E.circ2.material.opacity = 0.45 * ck;
    // ② 금속 파편이 모여 윤곽을 만듦 → 공개 뒤 흩어지며 사라짐
    const pos = E.pos;
    for (let k = 0; k < E.N; k++) {
      const j = k * 3, uu = clamp((t - VE.form - E.delay[k]) / 1.45, 0, 1), e = 1 - Math.pow(1 - uu, 3), sw = (1 - e) * 0.7, an = t * 2 + k;
      pos[j] = lerp(E.from[j], E.to[j], e) + Math.cos(an) * sw; pos[j + 1] = lerp(E.from[j + 1], E.to[j + 1], e) + Math.sin(an * 1.3) * sw * 0.5; pos[j + 2] = lerp(E.from[j + 2], E.to[j + 2], e) + Math.sin(an) * sw;
      if (opened) { const q = t - VE.reveal; pos[j] += E.to[j] * q * 0.25; pos[j + 1] += q * 0.6; pos[j + 2] += E.to[j + 2] * q * 0.1; }
    }
    E.frag.geometry.attributes.position.needsUpdate = true;
    E.pm.opacity = t < VE.form ? 0.7 * t / VE.form : !opened ? 1 : Math.max(0, 1 - (t - VE.reveal) / 0.7);
    // ③ 공개 + 헤드램프 점등 (한 칸씩) → 엠블럼 → 실내 · 바닥 조명 · 빛줄기
    if (t >= VE.reveal && !opened) vepsReveal(false);
    if (opened) {
      const lt = t - VE.lights;
      if (lt >= 0 && !E.lit) { E.lit = true; Audio.vehStart && Audio.vehStart(P.efx ? P.efx.kind : 'imperial', null, true); }
      VehFx.preview(P, Math.max(0, lt), { night: true, still: Math.min(1.1, Math.max(0, lt - 0.5)), wing: P.mov && P.mov.wing ? smoothstep01(clamp((t - 5.2) / 0.8, 0, 1)) : undefined });   // 차량 고유의 시동 연출 (AURELION 은 옆 장면에서 윙이 솟음)
      const lk = smoothstep01(clamp((t - VE.reveal) / 0.8, 0, 1)); E.rim.intensity = 1.2 * lk; E.fill.intensity = 0.55 * lk; S.key.intensity = 1.3 * lk;
      if (t - VE.reveal > 0.25 && $('csFlash').className === 'cs-flash on') $('csFlash').className = 'cs-flash';
    }
    // ⑤ EPSILON · ⑥ 이름과 엠블럼
    if (t >= VE.eps && !E.marked) { E.marked = true; $('csRar').textContent = E.V.rar === 9 ? 'EPSILON · UPGRADE' : 'EPSILON'; $('csName').textContent = ''; $('csText').className = 'cs-text on r7 eps'; Audio.gacha && Audio.gacha('tick', 5); }
    if (t >= VE.name && !E.named) { E.named = true; $('csName').textContent = `${E.V.name} · EP-${E.V.no}`; Audio.gacha && Audio.gacha('show', 5); }
    const nk = smoothstep01(clamp((t - VE.name) / 0.6, 0, 1));
    E.emb.position.set(0, 3.0 + Math.sin(t * 1.6) * 0.04, -0.2); E.emb.quaternion.copy(cam.quaternion); E.emb.scale.set(1.25 * nk + 0.001, 1.66 * nk + 0.001, 1); E.emb.material.opacity = nk;
    if (t >= D) finish();
  }
  function play(box, best, top, done) {
    if (!S) build();
    if (S.crate) S.sc.remove(S.crate.root);
    S.crates = S.crates || {}; S.crate = S.crates[box] = S.crates[box] || Shop.crate(box); S.sc.add(S.crate.root); S.box = box;
    const C = S.crate; C.root.position.set(0, 0, 0); C.root.rotation.set(0, 0, 0); C.lid.position.set(0, C.lidY, 0); C.lid.rotation.set(0, 0, 0); C.seamMat.opacity = 0;
    // 총기 스킨이 나오면 케이스에서 떠오를 총 (가운데를 축으로 돌게 감쌈)
    if (S.gun) { S.sc.remove(S.gun); if (S.gun.userData.card) S.gun.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); S.gun = null; }   // v30 로비 그림 액자는 그때그때 만든 것이라 치움
    if (top && top.k === 'gskin' && GSKINS[top.id]) {
      const g = buildGunMesh(GSKINS[top.id].gun, {}, top.id, 'hi'), bb = new THREE.Box3().setFromObject(g), pv = new THREE.Group();
      g.position.sub(bb.getCenter(new THREE.Vector3())); pv.add(g); pv.scale.setScalar(Math.min(2.6, 1.75 / Math.max(0.3, bb.max.z - bb.min.z)));
      pv.visible = false; pv.userData.gun = g; S.sc.add(pv); S.gun = pv;
    } else if (top && top.k === 'lobby' && LOBBIES[top.id]) {
      // v30 로비 화면: 등급 색 액자에 담긴 로비 그림이 케이스에서 떠오름 (총 자리 — 천천히 흔들림)
      const pv = new THREE.Group(), rc = new THREE.Color((RARITY[top.rar] || RARITY[3]).color), tex = new THREE.TextureLoader().load(LobbyTheme.art(top.id, 480, 270));
      pv.add(new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.98, 0.05), new THREE.MeshBasicMaterial({ color: rc })));
      for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.9), new THREE.MeshBasicMaterial({ map: tex })); p.position.z = s * 0.027; if (s < 0) p.rotation.y = Math.PI; pv.add(p); }
      pv.visible = false; pv.userData.card = true; S.sc.add(pv); S.gun = pv;
    }
    S.epsMode = !!(top && top.k === 'gskin' && GSKINS[top.id] && GSKINS[top.id].rar === 7);   // 엡실론: 전용 획득 연출
    S.upgMode = !!(top && top.k === 'gskin' && GSKINS[top.id] && GSKINS[top.id].rar === 9 && typeof UPGM !== 'undefined' && UPGM.SK[top.id]);   // v28.9 UPGRADE 총기 스킨: 공방 금고 전용 연출
    S.vepsMode = !!(top && top.k === 'vskin' && VSKINS[top.id] && (VSKINS[top.id].rar === 7 || VSKINS[top.id].eps));   // v27: UPGRADE 로 바뀐 엡실론 차량(AURELION)도   // 엡실론 차량: 차량 전용 획득 연출
    tier = S.upgMode ? 9 : S.epsMode || S.vepsMode ? 7 : best === 8 ? 8 : clamp(best, 3, 5); D = S.upgMode ? UPG_D : S.vepsMode ? VEPS_D : S.epsMode ? EPS_D : DUR[tier]; t = 0; t0 = last = performance.now(); cb = done; opened = false; item = top;
    // 빛 단계: 레어(파랑)부터 결과 등급까지 (EXCLUSIVE 는 울트라레어 다음 금빛 — 테스터·엡실론 색은 건너뜀)
    steps = []; for (let r = 2; r <= Math.min(tier, 8); r++) if (tier !== 8 || r <= 5 || r === 8) steps.push(r); stepI = 0; setCol(colOf(2));
    S.ringM.opacity = 0; S.pillarM.opacity = 0; S.pillar.scale.y = 0.01; S.raysM.opacity = 0; S.pm.opacity = 0; S.glow.intensity = 0;
    resetParticles(false);
    if (S.epsMode) epsSetup(top);   // 색 초기화(setCol) 뒤에 엡실론 색으로
    if (S.upgMode) upgSetup(top);
    if (S.vepsMode) vepsSetup(top);
    active = true;
    $('csLayer').hidden = false; $('csText').className = 'cs-text'; $('csFlash').className = 'cs-flash';
    $('csRar').textContent = ''; $('csName').textContent = '';
    $('lobby').classList.add('cs-hide');
    if (!S.upgMode) Audio.gacha && Audio.gacha('start', tier);
  }
  function finish() {
    if (!active) return; active = false;
    $('csLayer').hidden = true; $('lobby').classList.remove('cs-hide'); $('csLayer').classList.remove('eps', 'upg');
    if (S.upg) { S.upg.grp.visible = false; S.ring.visible = true; if (S.crate) { S.crate.root.visible = true; S.crate.root.position.y = 0; S.crate.root.rotation.y = 0; } S.key.intensity = 1.6; }
    if (S.eps) { S.eps.grp.visible = false; S.floor.visible = true; S.ring.visible = true; if (S.crate) S.crate.root.visible = true; S.key.intensity = 1.6; }
    if (S.veps) { S.veps.grp.visible = false; if (S.car) { S.sc.remove(S.car.root); S.car = null; } if (S.fogSave) { S.sc.fog.near = S.fogSave[0]; S.sc.fog.far = S.fogSave[1]; S.fogSave = null; } S.ring.visible = true; if (S.crate) S.crate.root.visible = true; S.key.intensity = 1.6; }
    const f = cb; cb = null; if (f) f();
  }
  function skip() { if (!active) return; if (!opened) open(true); finish(); }
  function open(silent) {
    opened = true; setCol(colOf(tier));
    if (S.vepsMode) { vepsReveal(silent); return; }
    if (S.epsMode) { epsReveal(silent); return; }
    if (S.upgMode) { upgReveal(silent); return; }
    if (S.gun) { S.gun.visible = true; S.gunT = 0; S.gun.position.set(0, S.crate.lidY - 0.1, 0); if (!silent && S.gun.userData.gun) GunSkin.draw(S.gun.userData.gun, 0.9, null); }
    resetParticles(true); S.pm.opacity = 1;
    $('csFlash').className = 'cs-flash on';
    const R = rarOf(item && item.rar < 3 ? item.rar : tier); $('csRar').textContent = R.name;   /* v29 패스 보상 상자에서 낮은 등급이 나와도 그 등급 이름 */ $('csRar').style.color = R.color; $('csName').textContent = item ? Shop.itemName(item) : '';
    $('csText').className = 'cs-text on r' + tier;
    if (!silent) Audio.gacha && Audio.gacha('open', tier);
  }
  function update() {
    if (!active) return;
    // 프레임이 느려도 실제 시간대로 진행(장면 길이가 기기와 무관)
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; t = (now - t0) / 1000;
    if (S.vepsMode) { vepsUpdate(dt); return; }
    if (S.epsMode) { epsUpdate(dt); return; }
    if (S.upgMode) { upgUpdate(dt); return; }
    const C = S.crate, cam = S.cam, tOpen = D - 1.35;
    // 카메라: 멀리 위에서 → 상자 앞으로
    const k = smoothstep01(clamp(t / 1.1, 0, 1)), sh = !opened ? clamp((t - 0.5) / Math.max(0.1, tOpen - 0.5), 0, 1) : 0;
    const shake = sh * sh * (0.012 + tier * 0.006), back = opened ? smoothstep01(clamp((t - tOpen) / 0.8, 0, 1)) : 0;   // 열린 뒤 뒤로 빠져 빛기둥까지 보이게
    cam.position.set(lerp(lerp(2.6, 1.2, k), 2.0, back) + (Math.random() - 0.5) * shake * 0.5, lerp(lerp(3.4, 1.35, k), 1.9, back), lerp(lerp(5.6, 2.9, k), 4.6, back));
    cam.lookAt(0, opened ? lerp(0.6, 1.25, back) : 0.55, 0);
    S.ringM.opacity = Math.min(0.8, t * 0.8);
    if (!opened) {
      // 단계별 색 바꾸기 (각 단계에서 번쩍)
      const segT = (tOpen - 0.5) / steps.length, want = clamp(Math.floor((t - 0.5) / segT), 0, steps.length - 1);
      if (t > 0.5 && want !== stepI) { stepI = want; setCol(colOf(steps[stepI])); Audio.gacha && Audio.gacha('tick', steps[stepI]); }
      const pulse = 0.5 + 0.5 * Math.sin(t * (10 + sh * 18));
      C.root.position.x = (Math.random() - 0.5) * shake; C.root.rotation.z = (Math.random() - 0.5) * shake * 1.6; C.root.rotation.y = Math.sin(t * 1.3) * 0.15;
      C.lid.position.y = C.lidY + sh * 0.025 * pulse; C.seamMat.opacity = t > 0.5 ? 0.35 + 0.65 * sh * pulse : 0;
      S.glow.intensity = t > 0.5 ? (0.6 + sh * 2.2) * (0.6 + 0.4 * pulse) : 0;
      S.raysM.opacity = t > 0.5 ? 0.12 + sh * 0.35 * pulse : 0; S.rays.rotation.y += dt * 0.6;
      S.pm.opacity = Math.min(0.85, t * 0.5);
      if (t >= tOpen) open();
    } else {
      const u = t - tOpen;
      C.root.position.x = 0; C.root.rotation.z = 0;
      // 총이 떠오를 때는 뚜껑이 멀리 뒤로 날아가 총을 가리지 않게
      if (S.gun) { C.lid.position.y = C.lidY + u * 2.6 - u * u * 3.2; C.lid.rotation.x = -u * 3.2; C.lid.position.z = -u * 2.6; }
      else { C.lid.position.y = C.lidY + u * 3.2 - u * u * 2.2; C.lid.rotation.x = -u * 2.4; C.lid.position.z = -u * 0.8; }
      // 총: 빛기둥 앞쪽으로 떠올라 천천히 돈다
      if (S.gun) { S.gunT += dt; const k = smoothstep01(clamp(S.gunT / 0.9, 0, 1)); S.gun.position.set(0, lerp(C.lidY - 0.1, C.lidY + 0.85, k), lerp(0, 0.55, k)); if (S.gun.userData.card) S.gun.rotation.set(-0.08, Math.sin(S.gunT * 0.9) * 0.3, 0); else S.gun.rotation.set(0.12 * (1 - k), 0.5 + S.gunT * 0.9, 0); }
      C.seamMat.opacity = Math.max(0, 1 - u * 1.5);
      S.pillar.scale.y = Math.min(1, u * 3.5); S.pillar.position.y = C.lidY - 0.02 + 4.5 * S.pillar.scale.y; S.pillarM.opacity = Math.min(S.gun ? 0.42 : 0.7, u * 3) * (0.85 + 0.15 * Math.sin(u * 20));
      S.glow.intensity = 3.2 + Math.sin(u * 14) * 0.6; S.raysM.opacity = Math.max(0, 0.7 - u * 0.4); S.rays.rotation.y += dt * 1.4;
      S.pm.opacity = Math.max(0, 1 - u * 0.55);
      if (u > 0.25 && $('csFlash').className === 'cs-flash on') $('csFlash').className = 'cs-flash';
      if (t >= D) finish();
    }
    // 입자
    const P = S.pos, V = S.vel;
    for (let i = 0; i < S.N; i++) {
      const j = i * 3;
      if (opened) { V[j + 1] -= 3.5 * dt; P[j] += V[j] * dt; P[j + 1] += V[j + 1] * dt; P[j + 2] += V[j + 2] * dt; if (P[j + 1] < 0) { P[j + 1] = 0; V[j + 1] *= -0.3; } }
      else { const x = P[j], z = P[j + 2]; P[j] += (V[j] - x * 0.25) * dt; P[j + 2] += (V[j + 2] - z * 0.25) * dt; P[j + 1] += V[j + 1] * dt; if (P[j + 1] > 2.2) { P[j + 1] = 0; } }
    }
    S.pts.geometry.attributes.position.needsUpdate = true;
  }
  function render(R) { if (!active || !S) return false; R.render(S.sc, S.cam); return true; }
  function resize(w, h) { if (S) { S.cam.aspect = w / h; S.cam.updateProjectionMatrix(); } }
  return { play, skip, update, render, resize, get active() { return active; } };
})();
