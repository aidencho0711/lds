// ============================================================
// 10_evo_lab.js — EPSILON EVOLUTION LAB (공통 화면) + 공방소(창고 하위 탭) + 업그레이드 성공 연출
//  · 종류(차량·총기)와 상관없는 틀: 3D 전시 무대 · 회전/확대/시점 · 단계 목록 · 바뀌는 외형/효과/비용 · 업그레이드 · 성공 연출 · L5 컷신
//    무대에 올릴 물체와 그 움직임은 종류 모듈이 준다 — Evo.kind(kind) = { make(id, lv) → o, tick(o, dt, s), start(o), views, thumb, where, equip, equipped, dispose }
//  · 미리보기는 보유 레벨을 바꾸지 않는다 (잠긴 단계는 LOCKED 표시와 함께 그 외형을 보여 줌)
//  · 그리기: 로비 대신 이 무대를 같은 렌더러로 (11_game.js 루프: EvoLab.active → update · render) — WebGL 컨텍스트를 더 만들지 않음
//  · 성공 연출: 배경이 어두워짐 → 빛 입자가 모여 듦 → 바닥 원형 스캔 · 세로 스캔 면이 앞 → 뒤로 지나가며 새 파츠가 차례로 드러남(클리핑)
//              → 시동 → 가운데 LEVEL n · 단계 이름 → 해금 항목 → 전체 화면 감상(눌러서 돌아가기)
//    L5: 별도 컷신 — 금빛 기둥 · 떠오르는 고리 · 느린 스캔 · 전용 시동 · 카메라 순회 · "EVOLUTION COMPLETE / 이름 / ABSOLUTE FORM"
// ============================================================
const EvoLab = (() => {
  let S = null, active = false, id = null, def = null, K = null, sel = 0, obj = null, dom = null;
  const st = { mode: 'show', t: 0, u: 0, show: 0 };          // 무대 물체 상태 (종류 모듈의 tick 에 넘김)
  const cam = { yaw: 0.7, pitch: 0.16, dist: 8, ty: 0.7, tp: 0.16, td: 8, auto: true, idle: 0 };
  let fx = null, view = false, inspect = null;                 // fx: 성공 연출 진행 · view: 전체 화면 감상 · inspect: 검사 진행
  const ptr = new Map(); let pinch0 = 0, dist0 = 8;
  const txt = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const sfx = (k) => { if (typeof Audio !== 'undefined' && Audio.evo) try { Audio.evo(k); } catch (e) { /* 소리 없음 */ } };

  // ---------- 3D 무대 ----------
  function canvasTex(W, H, draw) { const c = document.createElement('canvas'); c.width = W; c.height = H; draw(c.getContext('2d'), W, H); const t = new THREE.CanvasTexture(c); return t; }
  function build() {
    const sc = new THREE.Scene(); sc.background = new THREE.Color(0x090a0c); sc.fog = new THREE.Fog(0x090a0c, 12, 30);
    const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 80);
    const hemi = new THREE.HemisphereLight(0xb8c2d0, 0x14110c, 0.55); sc.add(hemi);
    const key = new THREE.SpotLight(0xfff4e2, 1.5, 22, 0.62, 0.55); key.position.set(3.5, 7, 4.5); sc.add(key); sc.add(key.target);
    const rim = new THREE.DirectionalLight(0xc9d6ff, 0.6); rim.position.set(-4, 3.5, -6); sc.add(rim);
    const warm = new THREE.DirectionalLight(0xffd9a0, 0.35); warm.position.set(5, 1.5, -2); sc.add(warm);
    // 바닥: 어두운 원판 + 샴페인 원형 눈금 (연구실 전시대)
    const floorT = canvasTex(1024, 1024, (g, W) => {
      const c = W / 2, r = g.createRadialGradient(c, c, 0, c, c, c); r.addColorStop(0, '#24262a'); r.addColorStop(0.55, '#131417'); r.addColorStop(1, '#090a0c'); g.fillStyle = r; g.fillRect(0, 0, W, W);
      g.translate(c, c); g.strokeStyle = 'rgba(230,207,154,0.5)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 300, 0, TAU); g.stroke();
      g.strokeStyle = 'rgba(230,207,154,0.22)'; g.lineWidth = 1.5; for (const rr of [250, 330, 420]) { g.beginPath(); g.arc(0, 0, rr, 0, TAU); g.stroke(); }
      for (let i = 0; i < 120; i++) { const a = i / 120 * TAU, r0 = i % 10 ? 306 : 296; g.lineWidth = i % 10 ? 1 : 2.5; g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * 318, Math.sin(a) * 318); g.stroke(); }
      g.strokeStyle = 'rgba(200,210,224,0.1)'; g.lineWidth = 1; for (let k = -6; k <= 6; k++) { g.beginPath(); g.moveTo(k * 64, -420); g.lineTo(k * 64, 420); g.stroke(); g.beginPath(); g.moveTo(-420, k * 64); g.lineTo(420, k * 64); g.stroke(); }
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(11, 64), new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.42, metalness: 0.5, envMap: Models.env || null, envMapIntensity: 0.35 })); floor.rotation.x = -Math.PI / 2; sc.add(floor);
    const blobT = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,0.75)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.position.y = 0.012; sc.add(blob);
    const add = (geo, col, op = 0) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); sc.add(m); return m; };
    // 바닥 원형 스캔 고리 · 세로 스캔 면 · 떠오르는 고리(L5)
    const ringT = canvasTex(512, 512, (g) => { g.translate(256, 256); for (const [r, w, a] of [[250, 6, 1], [236, 2, 0.6], [200, 2, 0.35]]) { g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); } for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(Math.cos(a) * 214, Math.sin(a) * 214); g.lineTo(Math.cos(a) * (i % 6 ? 224 : 232), Math.sin(a) * (i % 6 ? 224 : 232)); g.stroke(); } });
    const scanRing = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ringT, color: 0xffd98a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); scanRing.rotation.x = -Math.PI / 2; scanRing.position.y = 0.03; sc.add(scanRing);
    const planeT = canvasTex(16, 256, (g) => { const r = g.createLinearGradient(0, 0, 0, 256); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.5, 'rgba(255,255,255,0.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 16, 256); });
    const scan = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: planeT, color: 0xffe2a8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); scan.rotation.z = Math.PI / 2; sc.add(scan);
    const scanLine = add(new THREE.PlaneGeometry(1, 0.012), 0xfff3d6); scanLine.rotation.y = Math.PI / 2;
    const halos = [0, 1, 2].map(() => { const m = add(new THREE.RingGeometry(0.97, 1, 80), 0xffd98a); m.rotation.x = -Math.PI / 2; return m; });
    const pillar = add(new THREE.CylinderGeometry(0.9, 1.4, 9, 32, 1, true), 0xffd98a); pillar.material.map = canvasTex(8, 128, (g) => { const r = g.createLinearGradient(0, 128, 0, 0); r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 8, 128); }); pillar.position.y = 4.5;
    // 빛 입자
    const N = 700, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const dotT = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,0.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    const pm = new THREE.PointsMaterial({ size: 0.07, map: dotT, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const pts = new THREE.Points(pg, pm); pts.frustumCulled = false; sc.add(pts);
    const flashM = new THREE.SpriteMaterial({ map: dotT, color: 0xfff1c8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const flashes = Array.from({ length: 14 }, () => { const s = new THREE.Sprite(flashM.clone()); s.visible = false; sc.add(s); return s; });
    S = { sc, camera, hemi, key, rim, warm, floor, blob, scanRing, scan, scanLine, halos, pillar, pts, pm, pos, col, N, from: new Float32Array(N * 3), to: new Float32Array(N * 3), delay: new Float32Array(N), flashes, clip: new THREE.Plane(new THREE.Vector3(0, 0, 1), 99) };
  }
  // ---------- 무대 물체 (선택한 단계의 외형) ----------
  function stage(L, hideNew) {
    if (obj) { S.sc.remove(obj.root); if (K.dispose) try { K.dispose(obj); } catch (e) { /* 무시 */ } obj = null; }
    obj = K.make(id, L); S.sc.add(obj.root); obj.root.updateMatrixWorld(true);
    const bb = new THREE.Box3(); obj.root.traverse((m) => { if (m.isMesh && !m.userData.fx && m.geometry && m.visible) bb.expandByObject(m); });
    obj.bb = bb; S.blob.scale.set(Math.max(1, bb.max.x - bb.min.x) * 1.5, Math.max(1, bb.max.z - bb.min.z) * 1.25, 1);
    st.show = 0;
    if (hideNew) clipGroup(obj.groups[L] || [], true);
  }
  // 새 파츠를 세로 스캔 면 앞쪽만 보이게 (재질 복제 — 원래 재질은 다른 차량과 공유)
  function clipGroup(list, on) {
    for (const m of list) {
      if (on) { if (!m.userData.clipM) { m.userData.clipM = m.material; m.material = m.material.clone(); m.material.clippingPlanes = [S.clip]; } }
      else if (m.userData.clipM) { const c = m.material; m.material = m.userData.clipM; m.userData.clipM = null; if (m.userData.fx) m.material.color.copy(c.color); c.dispose(); }
    }
  }

  // ---------- 열기 · 닫기 ----------
  function open(skinId, L) {
    const d = Evo.def(skinId); if (!d) return;
    K = Evo.kind(d.kind); if (!K) { HUD.toast('아직 준비 중인 종류입니다', 'warn'); return; }
    if (K.lab) { K.lab(skinId, L); return; }   // v28 총기: 전용 UPGRADE LAB (10_evo_gun.js → 10_upglab.js)
    if (!S) build();
    if (!dom) buildDom();
    id = skinId; def = d; active = true; view = false; fx = null; inspect = null;
    const cur = Evo.lv(id); sel = L !== undefined ? clamp(L, 0, d.max) : cur;
    st.mode = 'show'; st.t = 0;
    cam.yaw = cam.ty = 0.75; cam.pitch = cam.tp = 0.16; cam.auto = true; cam.idle = 0;
    stage(sel); fitCam(true);
    G.renderer.localClippingEnabled = true;
    document.body.classList.add('evo-on'); dom.root.hidden = false; dom.root.className = 'evo-lab';
    refresh(); fitCam(true); sfx('open');   // 패널이 보인 뒤 거리 맞춤
    if (typeof Audio !== 'undefined') Audio.init && Audio.init();
  }
  function close() {
    if (!active) return;
    if (fx) endFx(true);
    active = false; dom.root.hidden = true; document.body.classList.remove('evo-on');
    if (obj) { S.sc.remove(obj.root); if (K && K.dispose) try { K.dispose(obj); } catch (e) { /* 무시 */ } obj = null; }
    G.renderer.localClippingEnabled = false;
    if (typeof HUD !== 'undefined' && HUD.refreshWarehouse) HUD.refreshWarehouse();
    if (typeof G !== 'undefined' && G.onResize) G.onResize();
  }
  // 화면 비율에 맞춘 거리: 양옆 패널 사이(가로 약 56%)에 차 길이가 들어가게 · 좁은 세로 화면은 거의 전체 폭
  const baseD = () => { const s = obj ? obj.size : 5.5, a = (window.innerWidth || 1280) / (window.innerHeight || 720), t = 2 * Math.tan(18 * Math.PI / 180), side = gapF(); return Math.max(s * 1.25, s / side / (t * a)); };
  // 양옆 패널 사이 빈 폭의 비율 (패널이 숨은 연출 중이거나 재지 못하면 0.9)
  const gapF = () => { try { const W = window.innerWidth || 1280, a = dom.left.getBoundingClientRect(), b = dom.right.getBoundingClientRect(); if (!a.width || !b.width || b.left - a.right < 0 || b.top > window.innerHeight * 0.5) return 0.9; return clamp((b.left - a.right) / W * 0.92, 0.3, 0.9); } catch (e) { return 0.9; } };
  let fitA = 0;
  function fitCam(snap) { const d = baseD(); cam.td = d; if (snap) cam.dist = d; dist0 = d; fitA = (window.innerWidth || 1) / (window.innerHeight || 1); }
  function setView(v) { cam.ty = v.yaw; cam.tp = v.pitch; cam.auto = false; cam.idle = 0; sfx('tick'); }

  // ---------- DOM ----------
  function buildDom() {
    const root = el('div', 'evo-lab'); root.id = 'evoLab'; root.hidden = true;
    root.innerHTML = `
      <div class="el-stage" id="elStage"></div>
      <div class="el-top"><button class="el-back" id="elBack" type="button" aria-label="공방소로 돌아가기">‹ 공방소</button>
        <div class="el-title"><span class="el-eps">ε</span><b>EPSILON EVOLUTION LAB</b></div><div class="el-wallet" id="elWallet"></div></div>
      <aside class="el-left el-panel" id="elLeft"></aside>
      <aside class="el-right el-panel" id="elRight"></aside>
      <div class="el-lock" id="elLock" hidden></div>
      <div class="el-bottom el-panel" id="elBottom"></div>
      <div class="el-fx" id="elFx" hidden><div class="el-fx-dim"></div><div class="el-fx-c"><div class="el-fx-k" id="elFxK"></div><div class="el-fx-lv" id="elFxLv"></div><div class="el-fx-name" id="elFxName"></div><ul class="el-fx-list" id="elFxList"></ul></div><div class="el-fx-hint" id="elFxHint"></div></div>`;
    (document.getElementById('app') || document.body).appendChild(root);
    dom = { root, stage: root.querySelector('#elStage'), left: root.querySelector('#elLeft'), right: root.querySelector('#elRight'), bottom: root.querySelector('#elBottom'), wallet: root.querySelector('#elWallet'), lock: root.querySelector('#elLock'),
      fx: root.querySelector('#elFx'), fxK: root.querySelector('#elFxK'), fxLv: root.querySelector('#elFxLv'), fxName: root.querySelector('#elFxName'), fxList: root.querySelector('#elFxList'), fxHint: root.querySelector('#elFxHint') };
    root.querySelector('#elBack').addEventListener('click', () => { if (!fx) { sfx('tick'); close(); } });
    // 회전(끌기) · 확대/축소(휠·두 손가락) · 감상 모드에서 누르면 돌아감
    const sg = dom.stage;
    sg.addEventListener('pointerdown', (e) => { ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); sg.setPointerCapture && sg.setPointerCapture(e.pointerId); cam.auto = false; cam.idle = 0; if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); dist0 = cam.td; } ptr.get(e.pointerId).moved = 0; });
    sg.addEventListener('pointermove', (e) => {
      const p = ptr.get(e.pointerId); if (!p) return;
      if (ptr.size === 2) { const [a, b] = [...ptr.values()]; p.x = e.clientX; p.y = e.clientY; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0 > 0) cam.td = clamp(dist0 * pinch0 / Math.max(20, d), minD(), maxD()); return; }
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; p.moved += Math.abs(dx) + Math.abs(dy);
      cam.ty -= dx * 0.008; cam.tp = clamp(cam.tp + dy * 0.005, -0.05, 1.1);
    });
    const up = (e) => { const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); if (ptr.size < 2) pinch0 = 0; if (view && p && p.moved < 8) endView(); };
    sg.addEventListener('pointerup', up); sg.addEventListener('pointercancel', up);
    sg.addEventListener('wheel', (e) => { e.preventDefault(); cam.td = clamp(cam.td * (1 + Math.sign(e.deltaY) * 0.09), minD(), maxD()); cam.idle = 0; }, { passive: false });
    dom.fx.addEventListener('click', () => { if (view) endView(); else if (fx && fx.t > 1.2) fx.skip = true; });
    Evo.on(() => { if (active && !fx) refresh(); });
    Eco.on(() => { if (active && !fx) refresh(); });
  }
  const minD = () => baseD() * 0.5, maxD = () => baseD() * 1.7;
  const costRow = (c, paid) => { const I = Evo.info(c.id), have = Evo.bal(c.id), ok = have >= c.n; return paid ? `<li class="paid">${Evo.ico(c.id, 16)}<span>${txt(I.name)}</span><b>${c.n.toLocaleString()} · 지불함</b></li>` : `<li class="${ok ? 'ok' : 'no'}">${Evo.ico(c.id, 16)}<span>${txt(I.name)}</span><b>${have.toLocaleString()} / ${c.n.toLocaleString()}</b></li>`; };
  function refresh() {
    if (!dom || !def) return;
    const cur = Evo.lv(id), owned = Evo.owns(id), max = def.max, R = rarOf(def.rar || 9), Ls = def.levels[sel], locked = !owned || sel > cur;
    // 지갑
    const need = new Set(['evc', 'wst']); for (const L of def.levels) for (const c of L.cost || []) need.add(c.id);
    dom.wallet.innerHTML = [...need].map((k) => `<span class="el-chip" title="${txt(Evo.info(k).name)} — ${txt(Evo.info(k).desc || '')}">${Evo.ico(k, 16)}<b>${Evo.bal(k).toLocaleString()}</b></span>`).join('');
    // 왼쪽: 이름 · 등급 · 레벨 · 진행 · 단계 목록
    const pips = def.levels.map((_, i) => `<i class="${i <= cur && owned ? 'on' : ''}${i === sel ? ' sel' : ''}"></i>`).join('');
    dom.left.innerHTML = `<div class="el-name">${txt(def.name)}</div><div class="el-rar" style="--rc:${R.color}">${txt(R.name)}<span>EPSILON COLLECTION${def.tag ? ' · ' + txt(def.tag) : ''}</span></div>
      <div class="el-cur"><span>현재 레벨</span><b>${owned ? 'LEVEL ' + cur : '미보유'}</b><em>/ ${max}</em></div>
      <div class="el-prog"><div class="el-pips">${pips}</div><small>${owned ? (cur >= max ? '최종 단계 달성' : `다음 LEVEL ${cur + 1} · 남은 단계 ${max - cur}`) : '스킨을 얻으면 LEVEL 0 부터 시작'}</small></div>
      <ol class="el-steps">${def.levels.map((L, i) => `<li class="${i === sel ? 'sel' : ''}${owned && i <= cur ? ' got' : ''}${owned && i === cur + 1 ? ' next' : ''}" data-l="${i}"><b>L${i}</b><span>${txt(L.name)}</span><i>${owned && i <= cur ? '✓' : owned && i === cur + 1 ? 'NEXT' : '🔒'}</i></li>`).join('')}</ol>`;
    dom.left.querySelectorAll('.el-steps li').forEach((li) => li.addEventListener('click', () => pick(+li.dataset.l)));
    // 오른쪽: 선택 단계의 바뀌는 외형 · 해금 효과 · 애니메이션 · 비용
    const prevParts = sel > 0 ? '' : '';
    const status = !owned ? '미보유 — 미리보기' : sel <= cur ? (sel === cur ? '현재 단계' : '해금됨') : sel === cur + 1 ? '다음 단계' : 'LOCKED — 미리보기';
    dom.right.innerHTML = `<div class="el-lvh"><small>LEVEL ${sel}</small><b>${txt(Ls.name)}</b><span class="el-st ${locked ? 'lk' : 'ok'}">${status}</span></div><p class="el-sub">${txt(Ls.sub || '')}</p>${prevParts}
      <h5>바뀌는 외형</h5><ul class="el-list">${(Ls.parts || []).map((p) => `<li>${txt(p)}</li>`).join('') || '<li class="dim">—</li>'}</ul>
      ${(Ls.fx || []).length ? `<h5>해금 효과</h5><ul class="el-list fx">${Ls.fx.map((p) => `<li>${txt(p)}</li>`).join('')}</ul>` : ''}
      ${(Ls.anim || []).length ? `<h5>애니메이션</h5><ul class="el-list an">${Ls.anim.map((p) => `<li>${txt(p)}</li>`).join('')}</ul>` : ''}
      ${sel > 0 ? `<h5>비용 <small>LEVEL ${sel - 1} → ${sel}</small></h5><ul class="el-cost">${(Ls.cost || []).map((c) => costRow(c, owned && sel <= cur)).join('')}</ul>` : '<p class="el-sub dim">기본 외형 — 비용 없음</p>'}`;
    // 아래: 이전/다음 · 업그레이드 · 시점 · 시동/검사/감상
    const c = Evo.canUpgrade(id), free = Evo.freeOk(), nextL = cur + 1;
    const upLabel = !owned ? '미보유' : cur >= max ? 'MAX LEVEL' : `UPGRADE → LEVEL ${nextL}`;
    const views = (K.views || []).map((v) => `<button type="button" class="el-vb" data-v="${v.id}">${txt(v.name)}</button>`).join('');
    dom.bottom.innerHTML = `<div class="el-nav"><button type="button" class="el-nb" id="elPrev" ${sel <= 0 ? 'disabled' : ''}>‹ 이전</button><div class="el-nl"><b>LEVEL ${sel}</b><small>현재 ${owned ? cur : '-'} · 최대 ${max}</small></div><button type="button" class="el-nb" id="elNext" ${sel >= max ? 'disabled' : ''}>다음 ›</button></div>
      <button type="button" class="el-up${c.ok || (free && c.next) ? ' ready' : ''}" id="elUp" ${!owned || cur >= max ? 'disabled' : ''}><b>${upLabel}</b><small>${owned && cur < max ? (free ? '개발자 무료 업그레이드' : txt(Evo.costTxt(c.cost)) + (c.ok ? '' : ' · 부족')) : !owned ? txt(K.where ? K.where(id) : '') : '모든 단계를 해금했습니다'}</small></button>
      <div class="el-tools">${views}<button type="button" class="el-vb" id="elAuto">↻</button><span class="el-sep"></span><button type="button" class="el-vb" id="elStart">시동</button><button type="button" class="el-vb" id="elInsp">검사</button>${cur >= max && owned ? '<button type="button" class="el-vb gold" id="elFinal">컷신</button>' : ''}<button type="button" class="el-vb" id="elView">감상</button>${owned && K.equip ? `<button type="button" class="el-vb${K.equipped && K.equipped(id) ? ' on' : ''}" id="elEq">${K.equipped && K.equipped(id) ? '장착 중' : '장착'}</button>` : ''}</div>`;
    const B = (q, f) => { const b = dom.bottom.querySelector(q); if (b) b.addEventListener('click', f); };
    B('#elPrev', () => pick(sel - 1)); B('#elNext', () => pick(sel + 1)); B('#elUp', doUpgrade);
    B('#elAuto', () => { cam.auto = true; sfx('tick'); }); B('#elStart', () => runStart()); B('#elInsp', () => runInspect()); B('#elView', () => startView('')); B('#elFinal', () => playFx(def.max, true, true));
    B('#elEq', () => { if (K.equip) { K.equip(id); sfx('tick'); refresh(); } });
    dom.bottom.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => { const v = (K.views || []).find((x) => x.id === b.dataset.v); if (v) setView(v); }));
    dom.lock.hidden = !locked; dom.lock.innerHTML = locked ? `<b>${owned ? 'LOCKED' : 'PREVIEW'}</b><span>LEVEL ${sel} 미리보기 — 실제 보유 레벨은 바뀌지 않습니다</span>` : '';
  }
  function pick(L) { if (fx) return; L = clamp(L, 0, def.max); if (L === sel) return; sel = L; inspect = null; st.mode = 'show'; stage(sel); refresh(); sfx('tick'); }
  function doUpgrade() {
    if (fx) return;
    const free = Evo.freeOk(), r = Evo.upgrade(id, { free });
    if (r.err) { HUD.toast(r.err, 'warn'); sfx('deny'); return; }
    sel = r.lv; playFx(r.lv, r.lv >= def.max, false);
  }
  function runStart() { if (fx) return; inspect = null; st.mode = 'start'; st.t = -0.6; sfx('tick'); }
  function runInspect() { if (fx) return; inspect = { t: 0, D: 7.5 }; st.mode = 'inspect'; st.t = 0; cam.auto = false; sfx('scan'); }
  function startView(hint) { view = true; dom.root.classList.add('viewing'); dom.fx.hidden = false; dom.fx.classList.add('view'); dom.fxHint.textContent = hint || '화면을 누르면 LAB 으로 돌아갑니다'; cam.auto = true; }
  function endView() { view = false; dom.root.classList.remove('viewing'); dom.fx.hidden = true; dom.fx.className = 'el-fx'; dom.fxK.textContent = dom.fxLv.textContent = dom.fxName.textContent = ''; dom.fxList.innerHTML = ''; refresh(); }

  // ---------- 성공 연출 ----------
  //  to: 새 레벨 · final: L5 컷신 · replay: 이미 가진 단계 다시 보기 (보유 레벨은 그대로)
  function playFx(to, final, replay) {
    const L = def.levels[to];
    stage(to, true);
    const list = obj.groups[to] || [];
    // 입자: 새 파츠 표면 점으로 모여 듦 (없으면 물체 전체)
    const src = (list.length ? list : (() => { const a = []; obj.root.traverse((m) => { if (m.isMesh && m.geometry && !m.userData.fx) a.push(m); }); return a; })()).filter((m) => m.geometry && m.geometry.attributes.position);
    const tot = src.reduce((a, m) => a + m.geometry.attributes.position.count, 0) || 1, _v = new THREE.Vector3(), C = new THREE.Color();
    for (let i = 0; i < S.N; i++) {
      let r = Math.random() * tot, m = src[0]; for (const x of src) { r -= x.geometry.attributes.position.count; if (r < 0) { m = x; break; } }
      if (m) { const a = m.geometry.attributes.position; _v.fromBufferAttribute(a, Math.floor(Math.random() * a.count)).applyMatrix4(m.matrixWorld); } else _v.set(0, 0.6, 0);
      S.to[i * 3] = _v.x; S.to[i * 3 + 1] = _v.y; S.to[i * 3 + 2] = _v.z;
      const an = Math.random() * TAU, rr = (final ? 3 : 5) + Math.random() * 4; S.from[i * 3] = Math.cos(an) * rr; S.from[i * 3 + 1] = final ? Math.random() * 0.4 : 0.3 + Math.random() * 4; S.from[i * 3 + 2] = Math.sin(an) * rr;
      S.delay[i] = Math.random() * 0.8;
      C.setHex(Math.random() < 0.55 ? 0xffd98a : Math.random() < 0.6 ? 0xfff3dc : 0xc9d2e0); S.col[i * 3] = C.r; S.col[i * 3 + 1] = C.g; S.col[i * 3 + 2] = C.b;
    }
    S.pts.geometry.attributes.color.needsUpdate = true;
    // 파츠 공개 순서: 앞 → 뒤 (메시 중심 z) — 스캔 면이 지날 때 번쩍임
    const marks = list.map((m) => { const b = new THREE.Box3().setFromObject(m), c = b.getCenter(new THREE.Vector3()); return { m, c, z: c.z, done: false }; }).sort((a, b) => b.z - a.z);
    const bb = obj.bb, z0 = bb.max.z + 0.4, z1 = bb.min.z - 0.4;
    const T = final ? { dim: 0.7, gather: [0.6, 3.4], scan: [3.0, 5.6], start: 5.4, k: 6.4, lv: 7.5, name: 8.5, list: 9.6, view: 12.5 } : { dim: 0.5, gather: [0.3, 2.2], scan: [2.0, 3.6], start: 3.6, k: 0, lv: 4.0, name: 4.0, list: 4.8, view: 7.0 };
    fx = { t: 0, to, final, replay, L, marks, z0, z1, T, started: false, shown: {}, skip: false };
    S.clip.constant = -z0 - 5;  // 처음엔 새 파츠 모두 숨김 (보이는 쪽: z > 상수)
    st.mode = 'off'; st.t = 0; inspect = null; view = false;
    dom.root.classList.add('fxing'); dom.root.classList.remove('viewing'); dom.fx.hidden = false; dom.fx.className = 'el-fx on' + (final ? ' final' : '');
    dom.fxK.textContent = ''; dom.fxLv.textContent = ''; dom.fxName.textContent = ''; dom.fxList.innerHTML = ''; dom.fxHint.textContent = '';
    cam.auto = false; sfx(final ? 'charge2' : 'charge');
  }
  function fxUpdate(dt) {
    const F = fx; F.t += dt * (F.skip ? 4 : 1); const t = F.t, T = F.T;
    // ① 어두워짐
    const dk = smoothstep01(clamp(t / T.dim, 0, 1)), back = smoothstep01(clamp((t - T.start) / 1.2, 0, 1));
    const lum = lerp(1, F.final ? 0.08 : 0.22, dk) + back * (F.final ? 1.05 : 0.85);
    S.hemi.intensity = 0.55 * lum; S.key.intensity = 1.5 * lum; S.rim.intensity = 0.6 * Math.max(lum, 0.5); S.warm.intensity = 0.35 + 0.5 * back;
    // ② 빛 입자 모임 → 공개 뒤 흩어짐
    const [g0, g1] = T.gather, pos = S.pos;
    for (let k = 0; k < S.N; k++) {
      const j = k * 3, uu = clamp((t - g0 - S.delay[k]) / (g1 - g0 - 0.6), 0, 1), e = 1 - Math.pow(1 - uu, 3), sw = (1 - e) * (F.final ? 1.2 : 0.8), an = t * (F.final ? 2.6 : 1.8) + k;
      let x = lerp(S.from[j], S.to[j], e) + Math.cos(an) * sw, y = lerp(S.from[j + 1], S.to[j + 1], e) + (F.final ? (1 - e) * (t * 0.9 % 4) : Math.sin(an * 1.3) * sw * 0.4), z = lerp(S.from[j + 2], S.to[j + 2], e) + Math.sin(an) * sw;
      if (t > T.scan[1]) { const q = t - T.scan[1]; x += S.to[j] * q * 0.3; y += q * 0.7; z += S.to[j + 2] * q * 0.12; }
      pos[j] = x; pos[j + 1] = y; pos[j + 2] = z;
    }
    S.pts.geometry.attributes.position.needsUpdate = true;
    S.pm.opacity = t < g0 ? 0 : t < T.scan[1] ? Math.min(1, (t - g0) / 0.6) : Math.max(0, 1 - (t - T.scan[1]) / 0.8);
    // ③ 바닥 원형 스캔 + 세로 스캔 면 → 새 파츠가 앞에서 뒤로 드러남
    const [s0, s1] = T.scan, su = clamp((t - s0) / (s1 - s0), 0, 1), rk = clamp((t - s0 + 0.4) / 1.4, 0, 1);
    S.scanRing.scale.setScalar(0.5 + 9 * smoothstep01(rk)); S.scanRing.material.opacity = t > s0 - 0.4 ? (1 - rk) * 0.9 : 0; S.scanRing.rotation.z = t * 0.4;
    const zs = lerp(F.z0, F.z1, smoothstep01(su)), bb = obj.bb, H = (bb.max.y - bb.min.y) + 0.6, W = (bb.max.x - bb.min.x) + 0.8;
    S.clip.constant = t < s0 ? -(F.z0 + 5) : su >= 1 ? 99 : -zs;
    const sOn = t > s0 && su < 1 ? Math.sin(su * Math.PI) : 0;
    S.scan.position.set(0, bb.min.y + H / 2 - 0.2, zs); S.scan.scale.set(H, W, 1); S.scan.rotation.set(0, Math.PI / 2, Math.PI / 2); S.scan.material.opacity = 0.38 * sOn;
    S.scanLine.position.set(0, 0.02, zs); S.scanLine.scale.set(W * 1.1, 1, 1); S.scanLine.rotation.set(-Math.PI / 2, 0, 0); S.scanLine.material.opacity = sOn;
    for (const mk of F.marks) if (!mk.done && t > s0 && zs < mk.z + 0.05) { mk.done = true; const f = S.flashes.find((s) => !s.visible); if (f) { f.visible = true; f.position.copy(mk.c); f.userData.t = 0; } sfx('part'); }
    for (const f of S.flashes) if (f.visible) { f.userData.t += dt; const q = f.userData.t / 0.55; f.material.opacity = Math.max(0, 1 - q) * 0.9; f.scale.setScalar(0.3 + q * 1.4); if (q >= 1) f.visible = false; }
    if (t > s0 && !F.scanSnd) { F.scanSnd = true; sfx('scan'); }
    // L5: 금빛 기둥 · 떠오르는 고리
    if (F.final) {
      const pk = clamp((t - 0.5) / 2.5, 0, 1); S.pillar.material.opacity = Math.sin(pk * Math.PI) * 0.35 * (t < T.start + 0.6 ? 1 : 0); S.pillar.scale.set(1 + pk * 0.6, 1, 1 + pk * 0.6);
      S.halos.forEach((h, i) => { const q = clamp((t - 1.0 - i * 0.55) / 3.2, 0, 1); h.position.y = 0.05 + q * 2.6; h.scale.setScalar(3.4 - q * 1.6); h.material.opacity = Math.sin(q * Math.PI) * 0.8; });
    }
    // ④ 시동 (새 단계의 시동 연출)
    if (t >= T.start && !F.started) { F.started = true; clipGroup(F.marks.map((m) => m.m), false); st.mode = 'start'; st.t = 0; if (K.start) K.start(obj); }
    // 카메라: 일반 = 3/4 앞에서 천천히 돌기 · L5 = 낮은 앞 → 옆 → 뒤 → 비스듬한 앞
    if (F.final) { const q = smoothstep01(clamp(t / T.view, 0, 1)); cam.ty = 0.2 + q * 5.6; cam.tp = 0.05 + 0.2 * Math.sin(q * Math.PI); cam.td = Math.max(obj.size, baseD() * 0.6) * (1.3 + 0.28 * Math.cos(q * TAU)); }
    else { cam.ty += dt * 0.25; cam.tp = 0.14; }
    // ⑤ 글자: (L5 문구) · LEVEL n · 이름 · 해금 항목
    const D = dom, show = (k, f) => { if (!F.shown[k]) { F.shown[k] = true; f(); } };
    if (F.final) {
      if (t >= T.k) show('k', () => { D.fxK.innerHTML = '<span>EVOLUTION COMPLETE</span>'; sfx('level'); });
      if (t >= T.lv) show('lv', () => { D.fxLv.textContent = def.name; sfx('tick'); });
      if (t >= T.name) show('nm', () => { D.fxName.textContent = F.L.name; sfx('final'); });
    } else {
      if (t >= T.lv) show('lv', () => { D.fxK.innerHTML = F.replay ? '<span>REPLAY</span>' : '<span>UPGRADE COMPLETE</span>'; D.fxLv.textContent = `LEVEL ${F.to}`; D.fxName.textContent = F.L.name; sfx('level'); });
    }
    if (t >= T.list) show('list', () => { const items = [...(F.L.parts || []), ...(F.L.fx || []), ...(F.L.anim || [])].slice(0, 9); D.fxList.innerHTML = items.map((s, i) => `<li style="animation-delay:${(i * 0.12).toFixed(2)}s">${txt(s)}</li>`).join(''); });
    if (t >= T.view) endFx(false);
  }
  function endFx(abort) {
    const F = fx; if (!F) return; fx = null;
    clipGroup(F.marks.map((m) => m.m), false);
    S.pm.opacity = 0; S.scan.material.opacity = 0; S.scanLine.material.opacity = 0; S.scanRing.material.opacity = 0; S.pillar.material.opacity = 0; for (const h of S.halos) h.material.opacity = 0; for (const f of S.flashes) f.visible = false;
    S.hemi.intensity = 0.55; S.key.intensity = 1.5; S.rim.intensity = 0.6; S.warm.intensity = 0.35;
    dom.root.classList.remove('fxing');
    if (abort) { dom.fx.hidden = true; return; }
    if (st.mode !== 'start') { st.mode = 'start'; st.t = 0; }
    startView(F.final ? '' : '');   // 전체 화면 감상 (글자는 남겼다가 서서히)
    dom.fx.classList.add('keep');
  }

  // ---------- 매 프레임 ----------
  function update(dt) {
    if (!active || !obj) return;
    if (fx) fxUpdate(dt);
    else if (inspect) {
      inspect.t += dt; const u = inspect.t / inspect.D; st.u = u;
      // 검사 스캔: 세로 면이 앞 → 뒤 → 앞으로 한 번 · 카메라가 따라 돎
      const bb = obj.bb, zz = lerp(bb.max.z + 0.3, bb.min.z - 0.3, u < 0.4 ? smoothstep01(u / 0.4) : 1 - smoothstep01(clamp((u - 0.4) / 0.3, 0, 1))), on = u < 0.72 ? Math.sin(Math.min(1, u / 0.72) * Math.PI) : 0;
      const H = (bb.max.y - bb.min.y) + 0.6, W = (bb.max.x - bb.min.x) + 0.8;
      S.scan.position.set(0, bb.min.y + H / 2 - 0.2, zz); S.scan.scale.set(H, W, 1); S.scan.rotation.set(0, Math.PI / 2, Math.PI / 2); S.scan.material.opacity = 0.4 * on;
      S.scanLine.position.set(0, 0.02, zz); S.scanLine.scale.set(W * 1.1, 1, 1); S.scanLine.rotation.set(-Math.PI / 2, 0, 0); S.scanLine.material.opacity = on;
      S.scanRing.scale.setScalar(2 + u * 6); S.scanRing.material.opacity = u < 0.3 ? (1 - u / 0.3) * 0.7 : 0;
      cam.ty += dt * 0.6; cam.tp = 0.12 + 0.12 * Math.sin(u * TAU);
      if (u >= 1) { inspect = null; S.scan.material.opacity = 0; S.scanLine.material.opacity = 0; st.mode = 'show'; }
    }
    // 무대 물체 움직임
    if (st.mode === 'start') { const t0 = st.t; st.t += dt; if (t0 < 0 && st.t >= 0 && K.start && !fx) K.start(obj); if (st.t < 0) K.tick(obj, dt, { mode: 'off', t: 0, lv: obj.lv }); else { K.tick(obj, dt, { mode: 'start', t: st.t, lv: obj.lv }); if (st.t > 6 && !fx) st.mode = 'show'; } }
    else if (st.mode === 'inspect' && inspect) K.tick(obj, dt, { mode: 'inspect', u: st.u, t: inspect.t, lv: obj.lv });
    else if (st.mode === 'off') K.tick(obj, dt, { mode: 'off', t: 0, lv: obj.lv });
    else { st.mode = 'show'; K.tick(obj, dt, st); }
    if (typeof GunSkin !== 'undefined' && GunSkin.fx && GunSkin.fx.tick) try { GunSkin.fx.tick(S.sc, dt); } catch (e) { /* 없음 */ }
    // 카메라
    cam.idle += dt; if (!cam.auto && cam.idle > 9 && !fx && !inspect) cam.auto = true;
    if (cam.auto && !fx && !inspect) cam.ty += dt * 0.18;
    const k = Math.min(1, dt * 5); cam.yaw += (cam.ty - cam.yaw) * k; cam.pitch += (cam.tp - cam.pitch) * k; cam.dist += (cam.td - cam.dist) * k;
    const c = S.camera, cy = obj.cy || 0.6, cp = Math.cos(cam.pitch);
    c.position.set(Math.sin(cam.yaw) * cp * cam.dist, cy + Math.sin(cam.pitch) * cam.dist + 0.25, Math.cos(cam.yaw) * cp * cam.dist); c.lookAt(0, cy, 0);
    const w = window.innerWidth || 1280, h = window.innerHeight || 720; if (c.aspect !== w / h) { c.aspect = w / h; c.updateProjectionMatrix(); }
    if (!fx && Math.abs(fitA - w / h) > 0.01) fitCam(false);   // 화면을 돌리거나 크기가 바뀌면 다시 맞춤
  }
  function render(R) { if (!active || !S) return false; R.render(S.sc, S.camera); return true; }

  // ---------- 공방소 (창고 하위 탭) ----------
  //  업그레이드 스킨 카드(진행 · LAB 열기) · 재화·재료 보유 · 공방 교환소 · 얻는 방법
  function renderTab(grid) {
    const box = el('div', 'evo-tab');
    const all = [...Object.keys(EVO_CUR), ...Object.keys(EVO_MAT)];
    box.appendChild(el('div', 'evo-wall', all.map((k) => `<span class="el-chip${Evo.isCur(k) ? ' cur' : ''}" title="${txt(Evo.info(k).desc || '')}">${Evo.ico(k, 18)}<i>${txt(Evo.info(k).name)}</i><b>${Evo.bal(k).toLocaleString()}</b></span>`).join('')));
    const list = el('div', 'evo-cards');
    for (const d of Evo.defs()) {
      const k = Evo.kind(d.kind), own = Evo.owns(d.id), L = Evo.lv(d.id), R = rarOf(d.rar || 9), c = own ? Evo.canUpgrade(d.id) : null;
      const card = el('div', 'evo-card' + (own ? '' : ' none'));
      const src = k && k.thumb ? (() => { try { return k.thumb(d.id); } catch (e) { return ''; } })() : '';
      card.innerHTML = `<span class="evo-img">${src ? `<img src="${src}" alt="">` : ''}</span><div class="evo-info"><span class="evo-rar" style="--rc:${R.color}">${txt(R.name)} · ${d.kind === 'veh' ? '차량' : '총기'}</span><b>${txt(d.name)}</b>
        <div class="el-pips">${d.levels.map((_, i) => `<i class="${own && i <= L ? 'on' : ''}"></i>`).join('')}</div>
        <small>${own ? (L >= d.max ? 'ABSOLUTE · 최종 단계' : `LEVEL ${L} → ${L + 1} ${txt(d.levels[L + 1].name)}${c && c.ok ? ' · 업그레이드 가능' : ''}`) : `미보유 — ${txt(k && k.where ? k.where(d.id) : '')}`}</small></div>
        <button type="button" class="btn ${own ? 'amber' : 'ghost'} evo-open">${own ? (k && k.labName) || 'EVOLUTION LAB' : '미리보기'}</button>`;
      if (c && c.ok) card.classList.add('ready');
      card.querySelector('.evo-open').addEventListener('click', () => { Audio.init && Audio.init(); open(d.id); });
      card.querySelector('.evo-img').addEventListener('click', () => open(d.id));
      list.appendChild(card);
    }
    if (!Evo.defs().length) list.appendChild(el('div', 'wh-empty', '아직 업그레이드할 수 있는 스킨이 없습니다.'));
    box.appendChild(list);
    // v28.6 공방 보급품 (하루 한 번 · 한 주 한 번 무료) · 재료 합성
    const done = (r, what) => { if (r.err) { HUD.toast(r.err, 'warn'); sfx('deny'); } else { HUD.toast(`${what} — ` + (r.got ? r.got.map((c) => `${Evo.info(c.id).name} +${c.n}`).join(' · ') : `${Evo.info(r.id).name} +${r.n}`), 'ok'); sfx('part'); } HUD.refreshWarehouse && HUD.refreshWarehouse(); };
    { const U = Evo.supplyInfo(), F = Evo.fuseInfo(), sp = el('div', 'evo-ex sup');
      sp.appendChild(el('h4', '', `공방 보급품 · 재료 합성 <small>매일 · 매주 무료 · 남는 재료를 귀한 재료로</small>`));
      const r2 = el('div', 'evo-ex-row');
      const D = U.U.day, W = U.U.week;
      const bD = el('button', 'evo-ex-b sup', `${Evo.ico('alloy', 20)}<span>오늘의 보급품</span><b>${U.day ? '받기' : '받음'}</b><small>에보 코어 ${D.evc} · 일반 재료 ${D.common} · 플럭스 ${Math.round(D.fluxP * 100)}%</small>`); bD.type = 'button';
      if (!U.day) bD.classList.add('dis'); bD.addEventListener('click', () => done(Evo.claimSupply('day'), '오늘의 보급품')); r2.appendChild(bD);
      const bW = el('button', 'evo-ex-b sup', `${Evo.ico('flux', 20)}<span>주간 보급품</span><b>${U.week ? '받기' : '받음'}</b><small>코어 ${W.evc} · 일반 ${W.common} · 플럭스 ${W.flux} · 토큰 ${W.wst} · 프리즘 ${Math.round(W.prismP * 100)}%</small>`); bW.type = 'button';
      if (!U.week) bW.classList.add('dis'); bW.addEventListener('click', () => done(Evo.claimSupply('week'), '주간 보급품')); r2.appendChild(bW);
      const bF = el('button', 'evo-ex-b', `${Evo.ico('flux', 20)}<span>합성 · ${txt(EVO_MAT.flux.name)} 1</span><b>${Evo.ico(F.from, 12)} ${F.F.common}</b><small>가장 많은 ${txt(EVO_MAT[F.from].name)}로</small>`); bF.type = 'button';
      if (!F.flux) bF.classList.add('dis'); bF.addEventListener('click', () => done(Evo.fuse('flux'), '합성')); r2.appendChild(bF);
      const bP = el('button', 'evo-ex-b', `${Evo.ico('prism', 20)}<span>합성 · ${txt(EVO_MAT.prism.name)} 1</span><b>${Evo.ico('flux', 12)} ${F.F.flux}</b><small>이번 주 ${Math.max(0, F.prismLeft)}개</small>`); bP.type = 'button';
      if (!F.prism) bP.classList.add('dis'); bP.addEventListener('click', () => done(Evo.fuse('prism'), '합성')); r2.appendChild(bP);
      sp.appendChild(r2); box.appendChild(sp); }
    // 공방 교환소
    const I = Evo.shopInfo(), H = I.H, ex = el('div', 'evo-ex');
    ex.appendChild(el('h4', '', `공방 교환소 <small>${Evo.ico('wst', 14)} 공방 토큰 → 재료 · ${GOLD_NAME} → 에보 코어</small>`));
    const row = el('div', 'evo-ex-row');
    for (const m of Object.keys(EVO_MAT)) {
      const b = el('button', 'evo-ex-b', `${Evo.ico(m, 20)}<span>${txt(EVO_MAT[m].name)}</span><b>${Evo.ico('wst', 12)} ${H[m]}</b>${m === 'prism' ? `<small>이번 주 ${Math.max(0, I.prismLeft)}개</small>` : ''}`); b.type = 'button';
      if (Evo.bal('wst') < H[m] || (m === 'prism' && I.prismLeft <= 0)) b.classList.add('dis');
      b.addEventListener('click', () => { const r = Evo.buyMat(m, 1); if (r.err) { HUD.toast(r.err, 'warn'); sfx('deny'); } else { HUD.toast(`${EVO_MAT[m].name} +1`, 'ok'); sfx('part'); } HUD.refreshWarehouse && HUD.refreshWarehouse(); });
      row.appendChild(b);
    }
    { const b = el('button', 'evo-ex-b gold', `${Evo.ico('evc', 20)}<span>${txt(EVO_CUR.evc.name)} ${H.goldEvc}</span><b>${GOLD_NAME} ${H.goldCost}</b><small>오늘 ${Math.max(0, I.goldLeft)}번</small>`); b.type = 'button';
      if (I.goldLeft <= 0 || Eco.gold < H.goldCost) b.classList.add('dis');
      b.addEventListener('click', () => { const r = Evo.buyEvc(); if (r.err) { HUD.toast(r.err, 'warn'); sfx('deny'); } else { HUD.toast(`${EVO_CUR.evc.name} +${r.n}`, 'ok'); sfx('part'); } HUD.refreshWarehouse && HUD.refreshWarehouse(); });
      row.appendChild(b); }
    { const b = el('button', 'evo-ex-b gold', `${Evo.ico('wst', 20)}<span>${txt(EVO_CUR.wst.name)} 1</span><b>${GOLD_NAME} ${H.wstGold}</b><small>오늘 ${Math.max(0, H.wstDay - (Evo.S().x.gx | 0))}번</small>`); b.type = 'button';
      if ((Evo.S().x.gx | 0) >= H.wstDay || Eco.gold < H.wstGold) b.classList.add('dis');
      b.addEventListener('click', () => done(Evo.buyWst(), '교환'));
      row.appendChild(b); }
    ex.appendChild(row); box.appendChild(ex);
    const E = EVO_EARN;
    const M = E.match, P = M.perf;
    box.appendChild(el('p', 'micro evo-how', `얻는 방법 — UPGRADE 총기 스킨: 상점 › 공방 금고(1회 ${GOLD_NAME} ${BOXES.forge.cost} · 스킨마다 ${FORGE_P.upg}% · ${FORGE_PITY}번 안에 반드시 하나 · 얻으면 LEVEL 0 부터 · 이미 가진 스킨은 재료로). 에보 코어: 배틀로얄 한 판 ${M.evc}+ (처치 ${M.kill}씩 · 10위 안 +${M.top10} · 우승 +${M.win} · 오늘 첫 판 +${M.first.evc}) · 일일 미션 보상마다 +${E.claim.daily} · 일일 보너스 +${E.claim.bonus} · 주간 미션 +${E.claim.weekly} · 출석 +${E.attend.evc} · 공방 보급품. ` +
      `재료: 경기가 끝날 때 무작위(하루 ${M.matDay}판까지 · ${Math.round(M.matP * 100)}%로 일반 재료 ${M.matN[0]}~${M.matN[1]}개) · 오늘 첫 판(플럭스 ${M.first.flux} · 일반 ${M.first.common}) · 활약 보너스(${P.kills}킬 플럭스 · 헤드샷 ${P.heads}번 포톤 · 피해 ${P.dmg} 합금 · ${Math.round(P.surv / 60)}분 생존 카본 · 3위 안 플럭스) · 보급 상자를 열면 플럭스(가끔 프리즘) · 골드 주머니마다 공방 토큰 · 우승하면 플럭스 코일 · 공방 보급품(매일·매주 무료) · 재료 합성 · 주간 미션 · 일일 보너스(카본) · 출석 7일째(플럭스·프리즘) · 엡실론 금고(플럭스) · 공방 금고(에보 코어·모든 재료). 공방 토큰: 상자를 뽑을 때 ${GOLD_NAME} ${E.pull.per}마다 1개 · 골드 주머니 · 주간 보급품 · ${GOLD_NAME} ${E.shop.wstGold}로 교환. ` +
      `업그레이드는 겉모습과 연출만 바꾸며 속도·가속·체력·충돌·조향은 그대로입니다. 스킨을 이미 가지고 있던 계정은 LEVEL 1 에서 시작합니다.`));
    grid.appendChild(box);
  }
  return { open, close, update, render, renderTab, get active() { return active; }, get fx() { return fx; }, get sel() { return sel; }, get obj() { return obj; }, _cam: cam, _st: st, playFx, pick, runInspect, runStart, endView, refresh };
})();
