// ============================================================
// 08_zone.js — 안전 구역(자기장) 축소
//  단계별: 대기 → 축소. 다음 구역은 현재 구역 안에서 무작위.
//  구역 밖이면 플레이어/봇 모두 실제 체력 감소(방어구 무시).
// ============================================================
const Zone = {
  phases0: [
    { wait: 95, shrink: 50, r: 200, dps: 0.8 },
    { wait: 60, shrink: 40, r: 120, dps: 1.6 },
    { wait: 50, shrink: 35, r: 68, dps: 3 },
    { wait: 40, shrink: 30, r: 34, dps: 5 },
    { wait: 30, shrink: 25, r: 14, dps: 8 },
    { wait: 20, shrink: 25, r: 7, dps: 12 },
  ],
  get basePhases() { return this.phases0; }, cur: null, next: null, from: null, phase: 0, state: 'wait', timer: 0, dps: 0, scale: 1, mesh: null, ring: null, warned: false,
  wait0: 0, k0: 1, coverR: {},
  // v36.11 첫 자기장 = 섬 전체: 높이맵에서 물 위 땅(바깥 해안·곶·작은 섬까지)을 모두 덮는 가장 작은 원(근사) + 여유 — 맵마다 한 번 (W 에 둠)
  //  예전에는 반지름 zone0 원을 중앙에서 zoneOff 까지 무작위로 옮겨 놓아, 시작부터 섬 바깥쪽(칼덴 4% · 노르덴 4% 땅)이 자기장 밖이었다
  //  줄마다 가장 왼쪽·오른쪽 땅, 칸마다 가장 위·아래 땅만 모아(볼록 껍질은 그 안에 있음) → 바도이우-클락슨 반복 → 8방향 걸음 줄이기
  cover() {
    if (W._zc) return W._zc;
    const hf = W.hf, N = HF_N, st = Math.max(1, Math.round(N / 600)), lim = WATER_Y + 0.3, px = [], pz = [];
    const at = (i, j) => hf[j * N + i] > lim, put = (i, j) => { px.push(-HALF + i * HF_RES); pz.push(-HALF + j * HF_RES); };
    for (let j = 0; j < N; j += st) { let a = -1, b = -1; for (let i = 0; i < N; i += st) if (at(i, j)) { if (a < 0) a = i; b = i; } if (a >= 0) { put(a, j); if (b !== a) put(b, j); } }
    for (let i = 0; i < N; i += st) { let a = -1, b = -1; for (let j = 0; j < N; j += st) if (at(i, j)) { if (a < 0) a = j; b = j; } if (a >= 0) { put(i, a); if (b !== a) put(i, b); } }
    const n = px.length;
    if (!n) return (W._zc = { x: 0, z: 0, r: HALF });
    const far = (cx, cz) => { let m = 0, k = 0; for (let q = 0; q < n; q++) { const d = (px[q] - cx) ** 2 + (pz[q] - cz) ** 2; if (d > m) { m = d; k = q; } } return [Math.sqrt(m), k]; };
    let cx = 0, cz = 0;
    for (let it = 1; it <= 300; it++) { const k = far(cx, cz)[1]; cx += (px[k] - cx) / (it + 1); cz += (pz[k] - cz) / (it + 1); }
    let r = far(cx, cz)[0], s = r * 0.1;
    while (s > 1) { let mv = false; for (let d = 0; d < 8; d++) { const a = d * TAU / 8, x = cx + Math.cos(a) * s, z = cz + Math.sin(a) * s, f = far(x, z)[0]; if (f < r - 0.01) { cx = x; cz = z; r = f; mv = true; } } if (!mv) s *= 0.5; }
    return (W._zc = { x: cx, z: cz, r: r + Math.max(20, r * 0.03) });   // 여유: 해안 물가 · 얕은 물
  },
  // 첫 대기 시간: 단계 표의 시간 · 맵 최소(wait0Min) · 「수송기가 섬을 다 지난 뒤 + 비행 경로 보기 4.5초 + 파밍 2분(쾌속전 1분 30초)」 중 가장 긴 것
  //  예전 칼덴 쾌속전은 55초라 수송기 끝(약 35초)에 뛰어내리면 착지하자마자 줄어들기 시작했다
  firstWait(MP, scale) {
    const PC = MP.plane || { L: 470, speed: 38 }, fly = PC.L * 2 / PC.speed + 4.5;
    return Math.max(((MP.zone || Zone.basePhases)[0].wait) * scale, MP.wait0Min || 0, fly + 120 * clamp(scale, 0.75, 1));
  },
  // 첫 축소 시간 배율: 섬 전체 원(R)에서 줄어드는 길이가 예전(zone0 → 1단계)보다 긴 만큼 늘린다 → 벽이 다가오는 빠르기는 예전 그대로 (최대 2배)
  //  R 은 맵(높이맵)으로만 정해져 방장·파티원 기기가 같은 값을 쓴다 (다음 원 자리만 무작위)
  firstK(MP, R) { const P = (MP.zone || Zone.basePhases)[0], r0 = MP.zone0 || 330; return clamp((R - P.r) / Math.max(1, r0 - P.r), 1, 2); },
  waitT(i) { return i ? this.phases[i].wait * this.scale : this.wait0; },
  shrinkT(i) { return this.phases[i].shrink * this.scale * (i ? 1 : this.k0); },
  // 로비 예상 경기 시간(10_hud.js) — 섬 전체 원은 그 맵을 한 번 만든 뒤에 알 수 있어 그 전에는 zone0 × 1.25 로 어림
  firstPlan(mapId, scale) { const MP = MAPS[mapId] || {}; return { w0: this.firstWait(MP, scale), k0: this.firstK(MP, this.coverR[mapId] || (MP.zone0 || 330) * 1.25) }; },
  init(scene, scale, mapId) {
    this.scale = scale; this.fz = false;   // fz: v37.5 같이 하기 경기의 개발자 자기장 멈춤 (방장이 정해 자기장 상태와 함께 보냄 — 10_dev.js zoneStop)
    const MP = MAPS[mapId] || {};
    this.phases = MP.zone || Zone.basePhases;
    // 첫 구역: 섬 전체(위 cover) — 1단계 원은 예전처럼 「중앙에서 zoneOff 까지 옮긴 zone0 원」 안에서 고른다 (원이 잡히는 자리 분포 그대로)
    const C = this.cover(); this.coverR[mapId] = C.r;
    const a = Math.random() * TAU, d = Math.random() * (MP.zoneOff || 90);
    this.next = this.pickNext({ x: Math.cos(a) * d, z: Math.sin(a) * d, r: MP.zone0 || 330 }, this.phases[0].r);
    this.cur = { x: C.x, z: C.z, r: Math.max(C.r, Math.hypot(this.next.x - C.x, this.next.z - C.z) + this.next.r + 5) };
    // 첫 대기 동안은 피해 없음 (섬 밖 먼 바다에 있어도) — 첫 축소가 시작될 때 1단계 피해
    this.phase = 0; this.state = 'wait'; this.dps = 0; this.finalT = 0;
    this.k0 = this.firstK(MP, C.r);
    this.timer = this.wait0 = this.firstWait(MP, scale);
    this.from = null;
    // 구역 벽(원통) + 다음 구역 지면 링 — v31.2 벽은 전기 셰이더 · 땅 경계 · 번개 (08_zone_fx.js, 원통·재질은 경기마다 다시 씀)
    this.mesh = new THREE.Mesh(ZoneFx.wallGeo(), ZoneFx.wallMat());
    this.mesh.renderOrder = 5; scene.add(this.mesh);
    const pts = []; for (let i = 0; i <= 128; i++) pts.push(new THREE.Vector3());
    this.ring = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, fog: false }));
    this.ring.frustumCulled = false; scene.add(this.ring);
    this.updateMeshes(); this.updateRing();
    ZoneFx.init(scene);
  },
  pickNext(c, r) {
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * TAU, d = Math.random() * Math.max(0, c.r - r);
      const x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d;
      // 중심이 깊은 물이면 다시
      if (W && heightAt(x, z) < -0.5 && i < 30) continue;
      if (Math.abs(x) + r > HALF - 15 || Math.abs(z) + r > HALF - 15) { if (i < 30) continue; }
      return { x, z, r };
    }
    return { x: c.x, z: c.z, r };
  },
  inside(x, z, c, m = 0) { return !!c && Math.hypot(x - c.x, z - c.z) <= c.r + m; },
  timeToNextEdge() { if (!this.next) return 999; return this.state === 'wait' ? this.timer + this.shrinkT(this.phase) * 0.6 : this.timer * 0.6; },
  update(dt) {
    if (!this.cur) return;
    if (G.net ? this.fz : Dev.cheat('zone')) return;   // 개발자 도구: 자기장 멈춤 (줄어들지도 피해를 주지도 않음) — 같이 하기는 경기 전체(fz)
    this.timer -= dt;
    const P = this.phases[this.phase];
    if (this.state === 'wait') {
      if (!this.warned && this.timer < 10 && this.next) { this.warned = true; Audio.zoneWarn(); HUD.toast('10초 후 안전 구역이 줄어듭니다', 'warn'); }
      if (this.timer <= 0 && this.next) {
        this.state = 'shrink'; this.timer = this.shrinkT(this.phase); this.from = Object.assign({}, this.cur); this.shrinkTotal = this.timer;
        this.dps = P.dps; HUD.toast('안전 구역 축소 시작', 'warn'); Audio.zoneWarn(); NY.zone(this.phase);
      }
    } else if (this.state === 'shrink') {
      const t = 1 - clamp(this.timer / this.shrinkTotal, 0, 1);
      this.cur.x = lerp(this.from.x, this.next.x, t); this.cur.z = lerp(this.from.z, this.next.z, t); this.cur.r = lerp(this.from.r, this.next.r, t);
      if (this.timer <= 0) {
        this.cur = Object.assign({}, this.next); this.phase++; this.warned = false;
        if (this.phase < this.phases.length) {
          this.state = 'wait'; this.timer = this.phases[this.phase].wait * this.scale;
          this.next = this.pickNext(this.cur, this.phases[this.phase].r);
          HUD.toast(`${this.phase + 1}단계 안전 구역이 표시되었습니다`, 'info');
        } else { this.state = 'final'; this.next = null; this.timer = 0; }
        this.updateRing();
      }
    } else { this.finalT = (this.finalT || 0) + dt; this.dps = 14 + this.finalT * 1.5; this.cur.r = Math.max(0.5, this.cur.r - dt * 0.12); }
    this.updateMeshes();
    // 구역 밖 피해
    for (const c of CHARS) {
      if (!c.alive || c.mode === 'plane' || (c.net && !c.net.mine)) continue; // 다른 기기 캐릭터는 그 기기가 계산
      if (!this.inside(c.pos.x, c.pos.z, this.cur)) {
        c.outsideZoneT += dt;
        if (c.mode === 'ground' && this.dps > 0) { applyDamage(c, this.dps * dt, 'zone', null, 'zone'); if (c.isPlayer) Audio.zoneTick(); }
      } else { c.outsideZoneT = 0; if (this.state === 'final' && this.cur.r <= 0.6 && c.mode === 'ground') applyDamage(c, this.dps * 0.5 * dt, 'zone', null, 'zone'); }
    }
  },
  updateMeshes() { this.mesh.scale.set(this.cur.r, 400, this.cur.r); this.mesh.position.set(this.cur.x, 150, this.cur.z); },
  updateRing() {
    const p = this.ring.geometry.attributes.position, n = this.next;
    this.ring.visible = !!n;
    if (!n) return;
    for (let i = 0; i <= 128; i++) {
      const a = i / 128 * TAU, x = n.x + Math.cos(a) * n.r, z = n.z + Math.sin(a) * n.r;
      p.setXYZ(i, x, Math.max(heightAt(x, z), WATER_Y) + 1.2, z);
    }
    p.needsUpdate = true;
  },
  dispose(scene) { if (this.mesh) scene.remove(this.mesh); if (this.ring) scene.remove(this.ring); ZoneFx.dispose(scene); this.cur = this.next = null; },
};
