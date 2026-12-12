// ============================================================
// 10_throwlab.js — v30.8 투척 무기 스킨 효과 미리보기 (창고 · 오늘의 스킨 카드의 💥 단추)
//  · 로비 3D 대신 작은 시험장을 그린다 (11_game.js 로비 루프 — UpgLab 과 같은 자리): 평평한 바닥 · 왼쪽에서 던져 가운데에 떨어짐
//  · 경기와 같은 코드로 그린다 — 던질 때(ItemFx.toss) · 날아가는 꼬리(ItemFx.proj) · 터짐(06_combat.js detonateLook: 피해·소음 판정 없이 모습과 소리만) · 터질 때 장식(ItemFx.burst)
//  · 열려 있는 동안만 효과 장면(FX · SkinFx · Hazard)을 이 시험장에 두고, 땅 높이(groundAt · heightAt)는 0 — 닫으면 모두 되돌림 (경기 중에는 열리지 않음)
//  · '기본과 비교' 는 같은 던지기를 스킨 없이 (피해·범위·연막 크기는 같고 모습만 다름을 바로 견줘 봄)
// ============================================================
const ThrowLab = (() => {
  let el = null, sc = null, stage = null, open = false, saved = null, skin = null, item = null, plain = false, P = null, t = 0, auto = 0;
  // 효과 설명 (모양 id → [던질 때, 터진 뒤])
  const DESC = {
    f_desert: [null, '모래빛 불덩이 · 모래 먼지 고리 · 흩날리는 모래알'],
    f_brass: ['금빛 고리 · 탄피가 튕겨 나감 · 짤랑 소리', '금빛 불덩이 · 하늘에서 쏟아지는 탄피 비 · 반짝이는 별 · 탄피 소리'],
    f_seed: ['손끝에서 튀는 작은 번개', '청백 불덩이 · 머리 위 먹구름에서 번개 세 줄기 · 비 · 바닥 소용돌이 · 천둥'],
    f_core: ['번개 세 갈래 · 푸른 번쩍임', '하늘에서 내려꽂는 낙뢰 · 전기 돔 · 번개 그을음 · 바닥을 달리는 전기 · 낙뢰 소리'],
    f_dusk: ['노을 불똥 고리 · 종소리', '노을빛 불덩이 · 땅에 지는 해와 햇살 · 노을 고리 · 떠오르는 별'],
    i_hazard: ['노랑 · 주황 경고등이 두 번 깜빡', '노란 불덩이 · 도는 경고 줄무늬 고리 · 경광 두 번 · 경고음'],
    i_hammer: ['모루를 친 듯 불똥 부채', '쇳빛 파편 · 불똥 부채 · 달아오른 금 · 충격 고리 둘 · 모루 소리'],
    s_moss: [null, '같은 밝기의 이끼 녹색 연기(얼룩 무늬) · 흩날리는 잎 · 떠다니는 포자'],
    s_spray: ['칙 — 분홍 · 하늘 스프레이', '분홍 · 하늘이 섞인 연기(같은 밝기) · 바닥 그래피티 얼룩 · 물감 방울'],
    s_dusk: ['노을 불똥 고리 · 종소리', '노을 띠 연기(같은 밝기) · 지평선 고리 · 연기 속 반짝이는 별'],
    m_wine: ['포도주 방울 · 붉은 고리', '진홍 · 자홍 불꽃 · 깨진 녹색 병 조각 · 바닥에 번진 포도주 · 금빛 불티 · 병 깨지는 소리'],
    m_crucible: ['쇳물 방울 · 부싯돌 불빛', '흰 금빛 불꽃 · 빛나는 쇳물 웅덩이(식어 감) · 튀어 오르는 쇳물 · 지글지글'],
    l_chrome: [null, '차가운 은빛 번쩍 · 네 갈래 반짝 · 거울 조각'],
    l_bulb: ['충전등 · 작은 번쩍 · 충전 소리', '사진 틀 번쩍 · 마그네슘 연기 · 즉석 사진 한 장이 팔랑이며 떨어짐 · 셔터 소리'],
    z_reson: ['보랏빛 고리 · 화음', '보라 · 청록 자기장 · 퍼지는 공명 물결 · 공중의 궤도 고리 · 맥놀이 화음'],
  };
  const FUSE_LOOK = { frag: 0.7, smoke: 0.5, flash: 0.5, zonegren: 0.3 };   // 땅에 닿은 뒤 터질 때까지 (미리보기용 짧게)
  const css = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0').slice(-6);

  function build() {
    stage = new THREE.Group();
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    const gr = g.createRadialGradient(256, 256, 0, 256, 256, 256); gr.addColorStop(0, '#5a5f66'); gr.addColorStop(0.6, '#3a3e44'); gr.addColorStop(1, '#14161a'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = 'rgba(255,255,255,0.07)'; g.lineWidth = 1; for (let i = 0; i <= 512; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
    g.strokeStyle = 'rgba(255,210,120,0.35)'; g.lineWidth = 2; for (const r of [60, 130]) { g.beginPath(); g.arc(256, 256, r, 0, TAU); g.stroke(); }
    const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(c) }));
    stage.add(floor);
    stage.add(new THREE.HemisphereLight(0xcfd8ff, 0x2a2420, 0.9));
    const d = new THREE.DirectionalLight(0xffffff, 0.8); d.position.set(-6, 10, 6); stage.add(d);
  }
  function makeDom() {
    el = document.createElement('div'); el.id = 'tfLab'; el.hidden = true;
    el.innerHTML = '<div class="tfl-top"><div class="tfl-name"><b></b><small></small></div><button type="button" class="tfl-x" aria-label="닫기">✕</button></div>'
      + '<div class="tfl-desc"><p class="tfl-d1"></p><p class="tfl-d2"></p><p class="tfl-fair">피해 · 범위 · 지속 시간 · 연막이 가리는 정도 · 섬광 효과는 모든 스킨이 같습니다 (모습만 다름)</p></div>'
      + '<div class="tfl-bar"><button type="button" class="tfl-go">▶ 다시 던지기</button><button type="button" class="tfl-cmp">기본과 비교</button></div>';
    document.body.appendChild(el);
    el.querySelector('.tfl-x').addEventListener('click', () => { Audio.ui(); close(); });
    el.querySelector('.tfl-go').addEventListener('click', () => { Audio.init(); Audio.ui(); plain = false; ui(); throwOne(); });
    el.querySelector('.tfl-cmp').addEventListener('click', () => { Audio.init(); Audio.ui(); plain = !plain; ui(); throwOne(); });
  }
  function ui() {
    const S = Body.SKINS[skin], R = RARITY[S.rar | 0] || RARITY[0], D = DESC[S.shape] || [null, ''];
    el.style.setProperty('--rc', R.color);
    el.querySelector('.tfl-name b').textContent = plain ? `기본 ${ITEMS[item].name}` : S.name;
    el.querySelector('.tfl-name small').textContent = plain ? '비교 — 스킨 없는 모습' : `${R.name} · ${ITEMS[item].name} 스킨`;
    el.querySelector('.tfl-d1').textContent = plain ? '' : D[0] ? '던질 때 — ' + D[0] : '던질 때 — (초희귀 이상 스킨에만 있음)';
    el.querySelector('.tfl-d2').textContent = plain ? '' : '터진 뒤 — ' + D[1];
    el.querySelector('.tfl-cmp').classList.toggle('on', plain); el.querySelector('.tfl-cmp').textContent = plain ? '스킨으로 보기' : '기본과 비교';
  }

  // ---------- 장면 빌려 쓰기 ----------
  function hook() {
    const cam = G.camera;
    saved = { ga: groundAt, ha: heightAt, sc: G.scene, time: G.time, noises: G.noises, cp: cam.position.clone(), cq: cam.quaternion.clone(), fov: cam.fov, near: cam.near, far: cam.far, smokes: SMOKES };
    groundAt = () => 0; heightAt = () => 0;   // 평평한 시험장
    sc = new THREE.Scene(); sc.background = new THREE.Color(0x101318); sc.add(stage);
    G.scene = sc; G.time = 0; G.noises = []; SMOKES = [];
    cam.fov = 55; cam.near = 0.1; cam.far = 200; cam.position.set(0, 3.6, 10); cam.lookAt(0, 1.2, 0); cam.updateProjectionMatrix();
    FX.init(sc);
    if (Audio.setListener) Audio.setListener(0, 3.6, 10, Math.PI, false);
  }
  //  땅 높이는 언제나 되돌림. 효과 장면 · G.scene · 연막 목록은 아직 이 시험장 것일 때만 (그 사이 다른 장면이 들어왔으면 건드리지 않음)
  function unhook() {
    if (!saved) return;
    groundAt = saved.ga; heightAt = saved.ha;
    const mine = G.scene === sc;
    clearP();
    if (mine) Hazard.init(null);
    labDrop();
    if (mine) {
      for (const s of SMOKES) if (s.g.parent) s.g.parent.remove(s.g);
      SkinFx.init(null); if (typeof MeleeFx !== 'undefined' && MeleeFx.dispose) MeleeFx.dispose();
      G.scene = saved.sc; G.time = saved.time; G.noises = saved.noises; SMOKES = saved.smokes;
      const cam = G.camera; cam.position.copy(saved.cp); cam.quaternion.copy(saved.cq); cam.fov = saved.fov; cam.near = saved.near; cam.far = saved.far; cam.updateProjectionMatrix();
    }
    if (sc) sc.remove(stage);
    saved = null; sc = null;
  }
  // 무대에서 끝난 불·자기장의 지오메트리·재질 버리기 (경기와 달리 몇 초마다 다시 던지므로) — 공유 판(kit plane)·스프라이트 지오메트리·텍스처는 남김
  const HZ = [];
  function labFree(h) { const pl = SkinFx.kit.geo().plane; h.g.traverse((o) => { if (o.material) o.material.dispose(); if (o.geometry && !o.isSprite && o.geometry !== pl) o.geometry.dispose(); }); }
  function labHz() { const L = Hazard.list; for (let i = HZ.length - 1; i >= 0; i--) if (L.indexOf(HZ[i]) < 0) { labFree(HZ[i]); HZ.splice(i, 1); } for (const h of L) if (HZ.indexOf(h) < 0) HZ.push(h); }
  function labDrop() { for (const h of HZ) labFree(h); HZ.length = 0; }
  function clearP() { if (P && P.mesh && P.mesh.parent) P.mesh.parent.remove(P.mesh); P = null; }
  // 한 번 던지기: 왼쪽 앞에서 포물선으로 가운데에 — 지난 불·자기장·연막은 지움
  function throwOne() {
    if (!open) return;
    clearP(); Hazard.init(sc); labDrop(); for (const s of SMOKES) if (s.g.parent) s.g.parent.remove(s.g); SMOKES.length = 0;
    const T = 1.0, x0 = -6.5, y0 = 1.7, z0 = 2.6, gy = GRAVITY * 0.9;
    P = { type: item, lab: 1, owner: { isPlayer: false }, x: x0, y: y0, z: z0, vx: -x0 / T, vy: (0.08 - y0 + 0.5 * gy * T * T) / T, vz: -z0 / T, t: 0, fuse: 99, skin: plain ? null : skin, landed: -1 };
    P.mesh = FX.grenadeMesh(item, P.skin); P.mesh.position.set(P.x, P.y, P.z);
    if (P.skin) ItemFx.toss(P);
    if (Audio.spoon) Audio.spoon({ x: x0, y: y0, z: z0 }, false);
    auto = 0;
  }
  function step(dt) {
    const p = P; if (!p) return;
    p.t += dt; const imp = !!ITEMS[p.type].impact;
    if (p.landed < 0) {
      p.vy -= GRAVITY * 0.9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y <= 0.08) { p.y = 0.08; p.landed = p.t; if (!imp) { if (Audio.nadeBounce) Audio.nadeBounce(p); p.vx *= 0.25; p.vz *= 0.25; p.vy = 0; } }
      p.mesh.rotation.x += dt * (p.type === 'molotov' ? 11 : 8); if (p.type === 'molotov') p.mesh.rotation.z += dt * 3;
    } else { p.x += p.vx * dt; p.z += p.vz * dt; p.vx *= Math.max(0, 1 - dt * 4); p.vz *= Math.max(0, 1 - dt * 4); }
    p.mesh.position.set(p.x, p.y, p.z);
    if (p.skin) ItemFx.proj(p, dt);
    if (p.landed >= 0 && (imp || p.t - p.landed >= (FUSE_LOOK[p.type] || 0.5))) { clearP(); detonateLook(p); }
  }
  function update(dt) {
    if (!open) return;
    if (G.state !== 'lobby') { close(); return; }
    dt = Math.min(dt, 0.05); t += dt; G.time += dt;
    const cam = G.camera, cv = G.renderer.domElement, asp = (cv.clientWidth || innerWidth) / (cv.clientHeight || innerHeight);
    if (Math.abs(cam.aspect - asp) > 0.001) { cam.aspect = asp; cam.updateProjectionMatrix(); }
    const a = Math.sin(t * 0.15) * 0.12, dd = cv.clientWidth && cv.clientWidth < cv.clientHeight * 1.2 ? 13 : 10; cam.position.set(Math.sin(a) * dd, 3.6, Math.cos(a) * dd); cam.lookAt(0, 1.2, 0);
    step(dt);
    for (let i = SMOKES.length - 1; i >= 0; i--) if (!FX.updateSmoke(SMOKES[i], dt)) SMOKES.splice(i, 1);
    Hazard.update(dt); labHz(); FX.update(dt);
    // 효과가 다 끝나면 저절로 한 번 더 (연막·불·자기장은 끝까지 보여 줌)
    if (!P && !SMOKES.length && !Hazard.list.length) { auto += dt; if (auto > 1.6) throwOne(); }
  }
  function render(R) { if (!open || !sc) return false; R.render(sc, G.camera); return true; }

  function openLab(id) {
    const S = id && Body.SKINS[id], it = S && /^t_/.test(S.slot) ? S.slot.slice(2) : null;
    if (!it || !ItemSkin.skinOf(it, id) || G.state !== 'lobby' || open) return false;
    if (!stage) build(); if (!el) makeDom();
    skin = id; item = it; plain = false; t = 0; open = true;
    hook(); el.hidden = false; document.body.classList.add('tfl-on'); ui();
    throwOne(); return true;
  }
  function close() {
    if (!open) return;
    open = false; unhook(); if (el) el.hidden = true; document.body.classList.remove('tfl-on');
  }
  // 창고 · 오늘의 스킨 카드의 작은 단추 (투척 무기 스킨만)
  function btn(id) {
    const S = id && Body.SKINS[id]; if (!S || !/^t_/.test(S.slot) || !ThrowFx.ofSkin(id)) return null;
    const b = document.createElement('span'); b.className = 'gsnd-btn tfx-btn'; b.setAttribute('role', 'button'); b.tabIndex = 0; b.textContent = '💥';
    b.title = `던질 때 · 터질 때 효과 보기 — ${S.name}`; b.setAttribute('aria-label', b.title);
    const go = (e) => { e.stopPropagation(); e.preventDefault(); Audio.init(); Audio.ui(); openLab(id); };
    b.addEventListener('click', go); b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') go(e); });
    return b;
  }
  return { open: openLab, close, update, render, btn, throwOne, get active() { return open; }, get state() { return { skin, item, plain, p: !!P, smokes: SMOKES.length, hz: Hazard.list.length }; } };
})();
