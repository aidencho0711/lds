// ============================================================
// 10_upglab.js — UPGRADE LAB: 업그레이드 스킨 전용 진열 화면 (v28)
//  · 어두운 금속 실험실 · 은색 + 총마다 다른 빛 색(배경·조명·바닥 고리·먼지) · 단계를 바꿀 때 총마다 다른 전환
//  · 가운데: 3D 총 — 끌어서 돌리기 · 휠/두 손가락 확대 · 각도(왼쪽·오른쪽·위·정면) · 단계 비교(현재 단계 ↔ 보는 단계 나란히) · 살펴보기
//  · 왼쪽: 이름 · 희귀도(UPGRADE) · 현재 단계 · 진행(0~5) · 오른쪽: 보는 단계의 디자인·효과 · 다음 단계 비용
//  · 아래: 이전/다음 단계 · 단계 칸 · 업그레이드 버튼 · 현재/최대 단계 · 이 외형 사용
//  · 잠긴 단계도 미리 볼 수 있다(LOCKED). 미리 보기 단계(view)와 보유 단계(Upg.level)는 따로 — 미리 보기는 저장 값을 바꾸지 않음
//  · LEVEL 5 에 오르면 획득 컷신 (ABSOLUTE)
//  · 그리기: 로비 루프(11_game.js)가 열려 있는 동안 로비 3D 대신 이 장면을 그림 (렌더러 하나 · 로비 화면은 숨김)
// ============================================================
const UpgLab = (() => {
  const SK = UPGM.SK, IDS = UPGM.IDS;
  let S = null, el = null, open = false;
  const st = { base: IDS[0], view: 0, cmp: false, az: Math.PI / 2 - 0.35, el: 0.12, dist: 1, taz: null, tel: null, tdist: null, idle: 0, t: 0, anim: null, cut: null, drag: null, pins: new Map(), busy: false, cutT: 0 };
  const css = (c) => '#' + c.toString(16).padStart(6, '0');

  // ---------- 장면 ----------
  function floorTex() {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    const gr = g.createRadialGradient(256, 256, 0, 256, 256, 256); gr.addColorStop(0, '#3a4048'); gr.addColorStop(0.45, '#1c2025'); gr.addColorStop(1, '#08090b'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    // 육각 판 이음매 · 동심 눈금
    g.strokeStyle = 'rgba(255,255,255,0.05)'; g.lineWidth = 1; const R = 18;
    for (let y = 0; y < 540; y += R * 1.5) for (let x = ((y / (R * 1.5)) % 2) * R * 0.866; x < 540; x += R * 1.732) { g.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } g.closePath(); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.12)'; for (const r of [70, 120, 200]) { g.beginPath(); g.arc(256, 256, r, 0, TAU); g.stroke(); }
    for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, r0 = i % 6 ? 196 : 186; g.beginPath(); g.moveTo(256 + Math.cos(a) * r0, 256 + Math.sin(a) * r0); g.lineTo(256 + Math.cos(a) * 204, 256 + Math.sin(a) * 204); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }
  function stripTex() { const c = document.createElement('canvas'); c.width = 8; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 8, 256); return new THREE.CanvasTexture(c); }
  function build() {
    const sc = new THREE.Scene(); sc.background = new THREE.Color(0x05070a); sc.fog = new THREE.Fog(0x05070a, 5, 14);
    const cam = new THREE.PerspectiveCamera(32, 1, 0.03, 40);
    const hemi = new THREE.HemisphereLight(0xb8c2cc, 0x0a0a0c, 0.6); sc.add(hemi);
    const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(2.2, 4, 3); sc.add(key); sc.add(key.target); key.target.position.set(0, 1, 0);
    const rim = new THREE.DirectionalLight(0x3ff0ff, 0.55); rim.position.set(-2.5, 2.2, -3); sc.add(rim); sc.add(rim.target); rim.target.position.set(0, 1, 0);
    const under = new THREE.PointLight(0x3ff0ff, 0.45, 3.5, 2); under.position.set(0, 0.45, 0); sc.add(under);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(6, 64), new THREE.MeshStandardMaterial({ map: floorTex(), metalness: 0.75, roughness: 0.42, envMap: Models.env, envMapIntensity: 0.5 })); floor.rotation.x = -Math.PI / 2; sc.add(floor);
    // 받침대: 육각 금속 기둥 + 빛 고리 두 겹(총 색)
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.32, 6), new THREE.MeshStandardMaterial({ color: 0x2a2f36, metalness: 0.9, roughness: 0.3, envMap: Models.env })); ped.position.y = 0.16; sc.add(ped);
    const pedTop = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.02, 6), new THREE.MeshStandardMaterial({ color: 0xc8d0d8, metalness: 1, roughness: 0.18, envMap: Models.env })); pedTop.position.y = 0.33; sc.add(pedTop);
    const ringM = new THREE.MeshBasicMaterial({ color: 0x3ff0ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const ring1 = new THREE.Mesh(new THREE.RingGeometry(0.66, 0.69, 6), ringM); ring1.rotation.x = -Math.PI / 2; ring1.position.y = 0.012; sc.add(ring1);
    const ring2 = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.065, 64), ringM); ring2.rotation.x = -Math.PI / 2; ring2.position.y = 0.012; sc.add(ring2);
    const ring3 = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.47, 6), ringM); ring3.rotation.x = -Math.PI / 2; ring3.position.y = 0.335; sc.add(ring3);
    // 뒤 벽: 휘어진 금속 판 + 세로 빛줄
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 9, 40, 1, true, Math.PI * 0.55, Math.PI * 0.9), new THREE.MeshStandardMaterial({ color: 0x15191e, metalness: 0.85, roughness: 0.5, side: THREE.BackSide, envMap: Models.env, envMapIntensity: 0.4 })); wall.position.y = 2.1; sc.add(wall);
    const stripM = new THREE.MeshBasicMaterial({ map: stripTex(), color: 0x3ff0ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const strips = new THREE.Group(); for (let i = 0; i < 9; i++) { const a = Math.PI * 0.62 + i / 8 * Math.PI * 0.76, s = new THREE.Mesh(new THREE.PlaneGeometry(0.035, i % 2 ? 2.4 : 3.6), stripM); s.position.set(Math.sin(a) * 4.1, 2.0, Math.cos(a) * 4.1); s.lookAt(0, 2.0, 0); strips.add(s); } sc.add(strips);
    // 떠다니는 먼지(총 색)
    const N = 90, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const a = Math.random() * TAU, r = 0.6 + Math.random() * 2.6; pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = Math.random() * 3; pos[i * 3 + 2] = Math.sin(a) * r; }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dustM = new THREE.PointsMaterial({ map: GunUpg.glowTex(), color: 0x3ff0ff, size: 0.035, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const dust = new THREE.Points(pg, dustM); dust.frustumCulled = false; sc.add(dust);
    // 단계 전환 빛 기둥
    const beamM = new THREE.MeshBasicMaterial({ map: stripTex(), color: 0x3ff0ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 4, 24, 1, true), beamM); beam.position.y = 2.2; sc.add(beam);
    const pivots = [0, 1].map(() => { const p = new THREE.Group(); p.position.set(0, 1.0, 0); sc.add(p); return p; });
    S = { sc, cam, hemi, key, rim, under, floor, ringM, ring1, ring2, ring3, stripM, dust, dustM, pos, beam, beamM, pivots, guns: [null, null], ids: [null, null] };
  }
  // 총마다 빛 색
  function theme() {
    const s = SK[st.base], L = s.lab;
    S.sc.background.setHex(L.bg); S.sc.fog.color.setHex(L.fog); S.key.color.setHex(L.key); S.rim.color.setHex(L.rim); S.under.color.setHex(s.acc);
    S.ringM.color.setHex(s.acc); S.stripM.color.setHex(s.kind === 'night' ? 0xff1a2e : s.acc); S.dustM.color.setHex(s.kind === 'night' ? 0xff4a5a : s.kind === 'prism' ? 0xe8f6ff : s.acc); S.beamM.color.setHex(s.acc);
    el.dataset.k = s.kind; el.style.setProperty('--acc', s.css); el.style.setProperty('--acc2', s.css2); el.style.setProperty('--floor', L.floor);
  }
  // ---------- 총 놓기 ----------
  // 부속품 보기: 누를 때마다 0 없음 → 1 보정기 묶음(AUG 는 손잡이 자리가 없어 빠짐) → 2 소음기 묶음 → 3 제동기 묶음 (v45.4 · 배열은 그 총에 맞는 첫 부착물)
  const LAB_ATT = [{}, { scope: 'x4', muzzle: 'comp', grip: 'grip', mag: 'extmag' }, { scope: 'x4', muzzle: ['supp'], grip: ['lgrip'], mag: ['eqmag'], stock: ['sttac', 'stfold', 'cheek', 'loops'] }, { scope: 'x4', muzzle: ['brake', 'fhide'], grip: ['agrip'], mag: ['qmag'], stock: ['sthvy', 'stfold', 'loops', 'cheek'] }];
  const labAtt = (gun) => { const o = {}, s = LAB_ATT[st.att | 0]; for (const k in s) { const v = Array.isArray(s[k]) ? s[k].find((a) => attFits(a, gun)) : s[k]; if (v) o[k] = v; } return o; };
  function place(slot, id, fx) {
    const pv = S.pivots[slot];
    if (S.guns[slot]) { const old = S.guns[slot]; GunSkin.inspectStop(old.userData.gun); if (fx) GunSkin.holster(old.userData.gun, 0.28); pv.remove(old); }   // 넣기: 장면에 남겨 빛 띠로 사라지게
    S.guns[slot] = null; S.ids[slot] = id; if (!id) return;
    const gun = buildGunMesh(GSKINS[id].gun, labAtt(GSKINS[id].gun), id, 'hi'), bb = new THREE.Box3().setFromObject(gun), c = bb.getCenter(new THREE.Vector3());
    // 총 길이를 1.35m 로 맞춤 (총마다 크기가 달라도 화면 가운데에 같은 크기로)
    gun.position.sub(c); const w = new THREE.Group(); w.add(gun); w.userData.gun = gun; w.userData.len = bb.max.z - bb.min.z; w.scale.setScalar(1.35 / Math.max(0.3, w.userData.len)); pv.add(w); S.guns[slot] = w;
    if (fx) GunSkin.draw(gun, 0.75, null, true);
  }
  function layout() {
    const two = st.cmp && S.ids[1];
    // 비교: 위 = 보는 단계 · 아래 = 현재 단계 (옆에서 보므로 위아래로)
    S.pivots[0].position.set(0, two ? 1.2 : 1.0, 0); S.pivots[1].position.set(0, 0.78, 0);
    S.pivots[1].visible = !!two;
  }
  const lv = () => Upg.level(st.base), owned = () => Upg.owned(st.base);
  function showView(fx) {
    const id = UPGM.vid(st.base, st.view); if (S.ids[0] !== id) place(0, id, fx);
    const cid = st.cmp && st.view !== lv() ? UPGM.vid(st.base, lv()) : null; if (S.ids[1] !== cid) place(1, cid, fx);
    layout(); ui();
  }

  // ---------- 단계 전환·업그레이드 연출 (총마다 다름) ----------
  //  ION: 코어로 빛 입자가 빨려 들고 바닥 고리가 퍼짐 · PRISM: 크리스털 조각이 모여 무지개 기둥 · NIGHTFALL: 붉은 룬 고리가 바닥에 번쩍이고 보라 연기 + 화면 흔들림
  function burst(big) {
    const s = SK[st.base], P = GunSkin.fx.pool(S.sc), em = GunSkin.fx.emit, c = new THREE.Vector3(0, 1.0, 0), v = new THREE.Vector3(), q = new THREE.Vector3(), n = big ? 90 : 36;
    st.anim = { t: 0, dur: big ? 1.6 : 0.7, big, kind: s.kind };
    for (let i = 0; i < n; i++) {
      if (UPGX[s.kind]) {   // v42.7 ABYSS TIDE: 물이 소용돌이치며 총으로 감겨 듦 · ROSE NOIR: 꽃잎이 휘돌며 모임
        const a = i / n * TAU * 5, R = 0.75 + Math.random() * 0.75, y = 0.35 + Math.random() * 1.35, T = 0.45 + Math.random() * 0.35, rose = s.kind === 'rose'; q.set(Math.cos(a) * R, y, Math.sin(a) * R); em(P, q, (-Math.cos(a) - Math.sin(a) * 0.9) * R / T, (1.0 - y) / T, (-Math.sin(a) + Math.cos(a) * 0.9) * R / T, s.pal[i % s.pal.length], (rose ? 0.026 : 0.02) + Math.random() * 0.02, T, { sq: rose ? 1 : 0, so: rose ? 0.6 : 0 }); continue; }
      if (s.kind === 'ion') { v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); const R = 0.9 + Math.random() * 0.6, T = 0.35 + Math.random() * 0.3; q.copy(c).addScaledVector(v, R); em(P, q, -v.x * R / T, -v.y * R / T, -v.z * R / T, i % 3 ? s.acc : 0xffffff, 0.02 + Math.random() * 0.02, T, { sq: 1 }); }
      else if (s.kind === 'prism') { const a = Math.random() * TAU, R = 1 + Math.random() * 0.8, y = Math.random() * 1.6, T = 0.45 + Math.random() * 0.3; q.set(Math.cos(a) * R, 0.3 + y, Math.sin(a) * R); em(P, q, -Math.cos(a) * R / T, (1.0 - q.y) / T, -Math.sin(a) * R / T, GunSkin.PRISM[i % 6], 0.025 + Math.random() * 0.02, T, { sq: 1 }); }
      else { const a = Math.random() * TAU, R = Math.random() * 1.1; q.set(Math.cos(a) * R, 0.05, Math.sin(a) * R); em(P, q, 0, 0.4 + Math.random() * 1.2, 0, i % 4 ? 0xff1a2e : 0x8a2cff, 0.02 + Math.random() * 0.03, 0.7 + Math.random() * 0.5, { g: 0.2, drag: 0.5 }); if (i % 5 === 0) em(P, q, 0, 0.3, 0, 0x2a0a3a, 0.25 + Math.random() * 0.2, 1.2, { grow: 1.5, so: 0.7, a: 0.7 }); }
    }
    if (typeof Audio !== 'undefined' && Audio.skinFx) Audio.skinFx(big ? 'upgrade' : 'draw', 'upg' + s.kind, null, true, false, st.view);
  }
  function animUpd(dt) {
    const A = st.anim; if (!A) return; A.t += dt; const u = clamp(A.t / A.dur, 0, 1), e = Math.sin(u * Math.PI);
    S.beamM.opacity = (A.big ? 0.9 : 0.45) * e; S.beam.scale.set(1 + u * (A.kind === 'ion' ? 1.2 : 0.4), 1, 1 + u * (A.kind === 'ion' ? 1.2 : 0.4)); S.beam.rotation.y += dt * 2;
    S.ring2.scale.setScalar(1 + (A.kind === 'night' ? 0.25 : 0.6) * e); S.ringM.opacity = 0.85 + 0.6 * e; S.under.intensity = 0.45 + (A.big ? 3 : 1.5) * e;
    if (A.kind === 'night' && A.big && u < 0.5) { st.shake = 0.03 * (1 - u * 2); }
    if (u >= 1) { st.anim = null; S.beamM.opacity = 0; S.ring2.scale.setScalar(1); S.ringM.opacity = 0.85; S.under.intensity = 0.45; st.shake = 0; }
  }

  // ---------- 획득 컷신: LEVEL 5 ABSOLUTE · 6 BEYOND · 7 FINALE (피날레는 금빛 테 · 더 긴 연출) ----------
  function cutscene(L = 5) {
    const s = SK[st.base], c = document.createElement('div'); c.className = 'ul-cut' + (L >= 7 ? ' fin' : L >= 6 ? ' bey' : ''); c.dataset.k = s.kind;
    c.innerHTML = `<div class="ul-cut-bg"></div><div class="ul-cut-in"><img class="ul-cut-emb" alt=""><div class="ul-cut-k">UPGRADE · LEVEL ${L}</div><div class="ul-cut-t">${UPG_LV[L].k}</div><div class="ul-cut-n">${GunSkin.short(s.gun)} · ${s.name}</div><div class="ul-cut-s">${s.lv[L].t}</div><button type="button" class="ul-cut-ok">확인</button></div>`;
    const img = c.querySelector('img'); img.src = UPGM.emblemTex(st.base, L).image.toDataURL();
    el.appendChild(c); el.classList.add('cut'); st.cut = { t: 0, c, t0: performance.now() }; st.taz = Math.PI / 2; st.tel = 0.08; st.tdist = 0.85;
    // v29.11 닫기: 확인 버튼 · 배경 아무 데나(1.2초 뒤 — 나타나자마자 잘못 눌러 닫히지 않게) · Esc (작은 화면에서 확인 버튼이 화면 밖이어도 갇히지 않음)
    c.addEventListener('click', (e) => { if (st.cut && st.cut.c === c && (e.target.closest('.ul-cut-ok') || performance.now() - st.cut.t0 > 1200)) cutClose(); });
    burst(true); setTimeout(() => { if (S.guns[0]) GunSkin.inspect(S.guns[0].userData.gun, null, 0.2); }, 900);
  }

  function cutClose() { const C = st.cut; if (!C) return; Audio.ui(); C.c.classList.add('out'); setTimeout(() => C.c.remove(), 400); st.cut = null; st.tdist = 1; el.classList.remove('cut'); ui(); }
  addEventListener('keydown', (e) => { if (open && st.cut && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); cutClose(); } });

  // ---------- 화면(DOM) ----------
  const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  function makeDom() {
    el = h('div', 'upg-lab'); el.id = 'upgLab'; el.hidden = true;
    el.innerHTML = `
<div class="ul-scan"></div>
<header class="ul-top"><button type="button" class="ul-back">← 나가기</button><div class="ul-title"><i>⏶</i><b>UPGRADE LAB</b><span>업그레이드 실험실</span></div><nav class="ul-tabs"></nav></header>
<aside class="ul-left">
  <div class="ul-rar"><i>⏶</i>UPGRADE</div>
  <div class="ul-gun"></div><h2 class="ul-name"></h2><div class="ul-ko"></div>
  <div class="ul-cur"><span>현재 단계</span><b></b></div>
  <div class="ul-prog"></div>
  <div class="ul-own"></div>
  <p class="ul-lore"></p>
</aside>
<div class="ul-stage"><div class="ul-lock">LOCKED<small>잠긴 단계 미리 보기 · 저장 값은 바뀌지 않음</small></div><div class="ul-cmpl"><span class="a"></span><span class="b"></span></div>
  <div class="ul-ang"><button type="button" data-a="L">왼쪽</button><button type="button" data-a="R">오른쪽</button><button type="button" data-a="T">위</button><button type="button" data-a="F">정면</button><button type="button" data-a="I">살펴보기</button><button type="button" data-a="C" class="ul-cmp">단계 비교</button><button type="button" data-a="A" class="ul-attb">부속품</button><button type="button" data-a="S" class="ul-sndb" title="보고 있는 단계의 총성 듣기">🔊 총성</button></div>
  <div class="ul-hint">끌어서 돌리기 · 휠/두 손가락 확대</div></div>
<aside class="ul-right">
  <div class="ul-vh"><span class="ul-vk"></span><b class="ul-vn"></b><em class="ul-vs"></em></div>
  <p class="ul-vt"></p>
  <ul class="ul-fx"></ul>
  <div class="ul-next"><div class="ul-nh">다음 단계</div><div class="ul-nn"></div><div class="ul-cost"></div><div class="ul-why"></div></div>
  <button type="button" class="ul-use">이 외형 사용</button>
</aside>
<div class="ul-msg" role="status" aria-live="polite"></div>
<footer class="ul-bot"><button type="button" class="ul-prev">◀</button><div class="ul-pips"></div><button type="button" class="ul-nextb">▶</button><button type="button" class="ul-up"><b>UPGRADE</b><small></small></button><div class="ul-max"></div></footer>`;
    document.getElementById('app').appendChild(el);
    const $q = (s) => el.querySelector(s);
    $q('.ul-back').addEventListener('click', () => { Audio.ui(); close(); });
    $q('.ul-prev').addEventListener('click', () => setView(st.view - 1));
    $q('.ul-nextb').addEventListener('click', () => setView(st.view + 1));
    $q('.ul-use').addEventListener('click', useLook);
    $q('.ul-up').addEventListener('click', doUpgrade);
    for (const b of el.querySelectorAll('.ul-ang button')) b.addEventListener('click', () => { Audio.ui(); angle(b.dataset.a); });
    // 끌어서 돌리기 · 확대
    const stage = $q('.ul-stage');
    stage.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; stage.setPointerCapture(e.pointerId); st.pins.set(e.pointerId, { x: e.clientX, y: e.clientY }); st.idle = 0; st.taz = st.tel = null; });
    stage.addEventListener('pointermove', (e) => {
      const p = st.pins.get(e.pointerId); if (!p) return;
      if (st.pins.size >= 2) { const [a, b] = [...st.pins.values()], d0 = Math.hypot(a.x - b.x, a.y - b.y); p.x = e.clientX; p.y = e.clientY; const [a2, b2] = [...st.pins.values()], d1 = Math.hypot(a2.x - b2.x, a2.y - b2.y); if (d0 > 0) zoom(d0 / Math.max(1, d1)); return; }
      st.az -= (e.clientX - p.x) * 0.008; st.el = clamp(st.el + (e.clientY - p.y) * 0.006, -0.6, 1.3); p.x = e.clientX; p.y = e.clientY; st.idle = 0;
    });
    const up = (e) => st.pins.delete(e.pointerId); stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    stage.addEventListener('wheel', (e) => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.1 : 0.9); }, { passive: false });
  }
  function zoom(k) { st.tdist = null; st.dist = clamp(st.dist * k, 0.4, 1.8); st.idle = 0; }
  function angle(a) {
    st.idle = 0;
    if (a === 'I') { for (const w of S.guns) if (w) GunSkin.inspect(w.userData.gun, null, 0); return; }
    if (a === 'C') { st.cmp = !st.cmp; showView(true); return; }
    if (a === 'A') { st.att = ((st.att | 0) + 1) % LAB_ATT.length; S.ids[0] = S.ids[1] = '-'; showView(true); return; }
    if (a === 'S') { if (typeof GunSnd !== 'undefined') GunSnd.preview(UPGM.vid(st.base, st.view), true); return; }   // v30.7 보고 있는 단계의 총성 (잠긴 단계도 미리 듣기)   // v28.8 부속품 달고 보기 (승천부터 부속품·조준경 외장)
    const T = { L: [Math.PI / 2, 0.08, 1], R: [-Math.PI / 2, 0.08, 1], T: [Math.PI / 2, 1.25, 1.05], F: [0.3, 0.1, 0.75] }[a];
    st.taz = st.az + (((T[0] - st.az) % TAU) + TAU * 1.5) % TAU - Math.PI; st.tel = T[1]; st.tdist = T[2];
  }
  function tabs() {
    const nav = el.querySelector('.ul-tabs'); nav.innerHTML = '';
    for (const id of IDS) {
      const s = SK[id], b = h('button', id === st.base ? 'on' : ''); b.type = 'button'; b.style.setProperty('--tc', s.css);
      b.innerHTML = `<small>${GunSkin.short(s.gun)}</small><b>${s.name}</b><em>${Upg.owned(id) ? 'LV ' + Upg.level(id) : '미보유'}</em>`;
      b.addEventListener('click', () => { if (st.base === id) return; Audio.ui(); setBase(id, true); });
      nav.appendChild(b); if (id === st.base) requestAnimationFrame(() => { nav.scrollLeft = b.offsetLeft - nav.offsetLeft - 20; });   // 좁은 화면: 고른 총이 보이게
    }
  }
  function ui() {
    if (!el) return;
    const s = SK[st.base], L = lv(), own = owned(), V = st.view, lockd = !own || V > L, sel = Upg.selected(st.base), $q = (q) => el.querySelector(q);
    $q('.ul-gun').textContent = GunSkin.short(s.gun); $q('.ul-name').textContent = s.name; $q('.ul-ko').textContent = s.ko;
    $q('.ul-cur b').textContent = own ? `LEVEL ${L} · ${UPG_LV[L].k}` : '미보유';
    const pg = $q('.ul-prog'); pg.innerHTML = '';
    for (let i = 0; i <= UPG_MAX; i++) { const d = h('div', 'ul-pr' + (own && i <= L ? ' done' : '') + (i === V ? ' view' : '') + (own && i === sel ? ' sel' : '')); d.innerHTML = `<i>${i}</i><span>${UPG_LV[i].k}</span>`; pg.appendChild(d); }
    $q('.ul-own').textContent = own ? (Upg.isMax(st.base) ? '최대 단계 도달 · 모든 외형 열림' : `업그레이드 가능 · ${L + 1}/${Upg.MAX + 1} 단계 열림`) : `아직 보유하지 않은 스킨 — 상점 › 공방 금고에서 얻을 수 있습니다 (${FORGE_PITY}번 안에 반드시 하나) · 모든 단계를 미리 볼 수 있습니다`;
    $q('.ul-lore').textContent = s.lore;
    $q('.ul-vk').textContent = `LEVEL ${V}`; $q('.ul-vn').textContent = `${UPG_LV[V].k} · ${UPG_LV[V].n}`;
    $q('.ul-vs').textContent = lockd ? 'LOCKED' : V === sel ? '사용 중인 외형' : '열린 외형'; $q('.ul-vs').className = 'ul-vs' + (lockd ? ' lock' : V === sel ? ' on' : '');
    $q('.ul-vt').textContent = s.lv[V].t;
    const fx = $q('.ul-fx'); fx.innerHTML = ''; for (const f of s.lv[V].fx) fx.appendChild(h('li', '', f));
    if (typeof GunSnd !== 'undefined' && GunSnd.upName(s.kind, V)) fx.appendChild(h('li', 'snd', `총성 · ${GunSnd.upName(s.kind, V)}`));   // v30.7 단계마다 다른 총성 (01_audio_gskin.js)
    const c = Upg.cost(st.base);
    $q('.ul-nn').textContent = c.nextLevel ? `LEVEL ${c.nextLevel} · ${UPG_LV[c.nextLevel].k}` : '최대 단계';
    // v28.9 비용 전체(보유/필요) — 모자란 것은 붉게 · 개발 환경은 모자라도 무료
    const cl = own && c.nextLevel && typeof Evo !== 'undefined' ? Evo.costOf(st.base, c.nextLevel) : [];
    $q('.ul-cost').innerHTML = !own ? '상점 › 공방 금고에서 얻은 뒤 업그레이드' : !c.nextLevel ? '—' : cl.length ? cl.map((x) => `<span class="ul-ci${Evo.bal(x.id) < x.n ? ' miss' : ''}">${Evo.ico(x.id, 15)}<i>${Evo.info(x.id).name}</i><b>${Evo.bal(x.id).toLocaleString()} / ${x.n.toLocaleString()}</b></span>`).join('') : c.free ? '무료 (개발 환경)' : '비용 미정';
    $q('.ul-why').textContent = c.why || '';
    const use = $q('.ul-use'); use.hidden = lockd || (V === sel && Eco.glookRaw()[s.gun] === st.base); use.textContent = V === sel ? '이 스킨 장착' : `LEVEL ${V} 외형 사용`;
    // v29.11 disabled 를 쓰지 않음: 예전엔 단계 전환 연출(st.anim) 동안 끈 뒤 연출이 끝나도 다시 켜지 않아 한 번 올리거나 단계를 본 뒤 버튼이 계속 꺼져 있었음 → 못 하면 눌렀을 때 까닭 안내 · 처리 중 표시
    const upb = $q('.ul-up'); upb.disabled = false; upb.querySelector('small').textContent = st.busy ? ({ save: '기록 저장 중…', server: '서버 확인 중…' }[st.step] || '처리 중…') : c.nextLevel ? (c.canUpgrade ? `LEVEL ${c.nextLevel} 로` : c.why || '지금은 올릴 수 없음') : '최대 단계';
    upb.classList.toggle('max', !c.nextLevel); upb.classList.toggle('no', !st.busy && !!c.nextLevel && !c.canUpgrade); upb.classList.toggle('busy', st.busy); upb.setAttribute('aria-disabled', String(st.busy || !c.canUpgrade));
    $q('.ul-max').innerHTML = `현재 <b>LEVEL ${own ? L : '-'}</b> / 최대 <b>LEVEL ${Upg.MAX}</b>`;
    $q('.ul-prev').disabled = V <= 0; $q('.ul-nextb').disabled = V >= UPG_MAX;
    const pips = $q('.ul-pips'); pips.innerHTML = '';
    for (let i = 0; i <= UPG_MAX; i++) { const b = h('button', 'ul-pip' + (i === V ? ' on' : '') + (own && i <= L ? ' open' : ' lock')); b.type = 'button'; b.innerHTML = `<b>${i}</b><small>${UPG_LV[i].k}</small>`; b.addEventListener('click', () => setView(i)); pips.appendChild(b); }
    el.classList.toggle('locked', lockd);
    $q('.ul-cmp').classList.toggle('on', st.cmp); $q('.ul-attb').classList.toggle('on', !!st.att); $q('.ul-attb').textContent = '부속품' + (st.att ? ' ' + st.att + '/' + (LAB_ATT.length - 1) : '');
    const two = st.cmp && S.ids[1]; el.classList.toggle('cmp', !!two);
    if (two) { $q('.ul-cmpl .a').textContent = `보는 단계 · LEVEL ${V}`; $q('.ul-cmpl .b').textContent = `현재 단계 · LEVEL ${L}`; }
  }
  function setView(v) { v = clamp(v, 0, UPG_MAX); if (v === st.view) return; Audio.ui(); st.view = v; burst(false); showView(true); }
  function setBase(id, fx) { st.base = id; st.view = Upg.owned(id) ? Upg.selected(id) : 0; theme(); tabs(); showView(fx); }
  function useLook() {
    const s = SK[st.base]; if (!Upg.unlocked(st.base, st.view)) return;
    Audio.ui(); Upg.select(st.base, st.view, true); Eco.equipGun(s.gun, st.base); tabs(); ui();
    say(`${s.name} · LEVEL ${st.view} 외형을 사용합니다`, 'ok');
  }
  // v29.12 안내는 LAB 안의 한 줄로: 예전 HUD.toast 는 경기 HUD(#hud — 로비에서는 숨김) 안에 있어 로비에서 연 LAB 에서는 실패 까닭이 하나도 보이지 않았음
  function say(m, kind) {
    const e = el && el.querySelector('.ul-msg'); if (!e) return;
    e.textContent = m; e.className = 'ul-msg on ' + (kind || ''); clearTimeout(st.msgT);
    st.msgT = setTimeout(() => e.classList.remove('on'), kind === 'warn' ? 6000 : kind === 'wait' ? 60000 : 3200);
  }
  const warn = (m) => say(m, 'warn');
  async function doUpgrade() {
    if (st.busy || st.cut || st.cutT) return;   // 컷신이 뜨기 전 0.7초 동안 또 눌러 컷신을 건너뛰지 않게
    const c = Upg.cost(st.base);
    if (!c.canUpgrade) { Audio.ui(); warn(!Upg.owned(st.base) ? '아직 보유하지 않은 스킨입니다 — 상점 › 공방 금고에서 얻을 수 있습니다' : !c.nextLevel ? '이미 최대 단계입니다' : '업그레이드할 수 없습니다: ' + (c.why || '재료·재화가 부족합니다')); return; }
    st.busy = true; st.step = ''; ui();
    const slow = setTimeout(() => { if (st.busy) say('서버 응답을 기다리는 중입니다…', 'wait'); }, 4000);
    let r; try { r = await c.upgradeCallback((k) => { st.step = k; if (open) ui(); }); } catch (e) { console.warn('UPGRADE', e); r = { ok: false, why: '오류가 났습니다 — 다시 눌러 주세요' }; } finally { st.busy = false; st.step = ''; clearTimeout(slow); }
    if (!r || !r.ok) { warn('업그레이드할 수 없습니다: ' + ((r && r.why) || '다시 눌러 주세요')); ui(); return; }
    if (!open) return;
    say(`LEVEL ${r.lv} · ${UPG_LV[r.lv].k} 달성`, 'ok');
    st.view = r.lv; burst(true); showView(true); tabs();
    if (r.lv >= 5) st.cutT = setTimeout(() => { st.cutT = 0; if (open && !st.cut) cutscene(r.lv); }, 700);
  }

  // ---------- 열기·닫기 · 매 프레임 ----------
  function openLab(id) {
    if (!S) build(); if (!el) makeDom();
    open = true; el.hidden = false; document.body.classList.add('upg-on');
    st.cmp = false; st.dist = 1; st.az = Math.PI / 2 - 0.35; st.el = 0.12; st.idle = 0;
    setBase(id && SK[id] ? id : (IDS.find((x) => Upg.owned(x)) || IDS[0]), true);
  }
  function close() {
    open = false; if (el) el.hidden = true; document.body.classList.remove('upg-on');
    for (let i = 0; i < 2; i++) { if (S.guns[i]) { GunSkin.inspectStop(S.guns[i].userData.gun); S.pivots[i].remove(S.guns[i]); } S.guns[i] = null; S.ids[i] = null; }
    if (st.cut) { st.cut.c.remove(); st.cut = null; } clearTimeout(st.cutT); st.cutT = 0; if (el) { el.classList.remove('cut'); el.querySelector('.ul-msg').classList.remove('on'); }
    if (typeof HUD !== 'undefined' && HUD.renderWarehouse) HUD.renderWarehouse();
    if (typeof Lobby !== 'undefined' && Lobby.setGun) Lobby.setGun(true);
  }
  const _v = new THREE.Vector3();
  function update(dt) {
    if (!open) return;
    st.t += dt; st.idle += dt;
    // 각도 버튼으로 정한 목표로 부드럽게 · 한참 손대지 않으면 천천히 돎
    const k = Math.min(1, dt * 5);
    if (st.taz !== null) { st.az += (st.taz - st.az) * k; if (Math.abs(st.taz - st.az) < 0.002) st.taz = null; }
    if (st.tel !== null) { st.el += (st.tel - st.el) * k; if (Math.abs(st.tel - st.el) < 0.002) st.tel = null; }
    if (st.tdist !== null) { st.dist += (st.tdist - st.dist) * k; if (Math.abs(st.tdist - st.dist) < 0.002) st.tdist = null; }
    if (st.idle > 5 && st.taz === null && !st.cut) st.az += dt * 0.18;
    const cam = S.cam, c = S.sc; const cv = G.renderer.domElement, asp = (cv.clientWidth || innerWidth) / (cv.clientHeight || innerHeight); if (Math.abs(cam.aspect - asp) > 0.001) { cam.aspect = asp; cam.updateProjectionMatrix(); }
    // 왼쪽·오른쪽 패널을 피해 화면 가운데에 오도록 (가로 화면) — 시선 대상을 조금 옮김
    // 거리: 총(1.35m)이 왼쪽·오른쪽 패널 사이 무대 폭의 85% 를 차지하도록 맞춘 값 × 확대(st.dist)
    const stg = el.querySelector('.ul-stage'), fr = clamp((stg && stg.clientWidth ? stg.clientWidth : (cv.clientWidth || innerWidth) * 0.45) / (cv.clientWidth || innerWidth), 0.25, 1), tanH = Math.tan(cam.fov * DEG / 2) * cam.aspect;
    const fit = Math.max(1.4, 0.675 / (0.85 * fr * tanH)), cmpK = st.cmp && S.ids[1] ? 1.15 : 1, D = fit * st.dist * cmpK;
    _v.set(Math.sin(st.az) * Math.cos(st.el), Math.sin(st.el), Math.cos(st.az) * Math.cos(st.el)).multiplyScalar(D);
    cam.position.set(_v.x, 1.0 + _v.y, _v.z); cam.lookAt(0, 1.0, 0);
    if (st.shake) { cam.position.x += (Math.random() - 0.5) * st.shake; cam.position.y += (Math.random() - 0.5) * st.shake; }
    for (let i = 0; i < 2; i++) { const w = S.guns[i]; if (w) w.position.y = 0.02 * Math.sin(st.t * 1.1 + i); }
    S.ring1.rotation.z += dt * 0.25; S.ring3.rotation.z -= dt * 0.4;
    const P = S.pos; for (let i = 0; i < P.length; i += 3) { P[i + 1] += dt * 0.08; if (P[i + 1] > 3) P[i + 1] = 0; } S.dust.geometry.attributes.position.needsUpdate = true;
    animUpd(dt);
  }
  function render(R) { if (!open || !S) return false; R.render(S.sc, S.cam); return true; }
  return { open: openLab, close, update, render, get active() { return open; }, get state() { return { base: st.base, view: st.view, cmp: st.cmp }; }, _S: () => S };
})();
