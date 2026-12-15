// ============================================================
// 10_dev_con_ex.js — v30.71 명령어 콘솔 예제 모음 (/ex) — /js(> 코드)로 할 만한 스크립트 20개
//  · /ex 목록 · /ex 이름 = 코드 보기 · /ex run 이름 [인자] = 설치 없이 한 번 · /ex add 이름|all = 내 명령으로 설치 (/이름 으로 쓰고 /edit 이름 으로 고침)
//  · 본문은 아래 함수의 몸통 그대로(toString) — 설치하면 /def·/edit 로 만든 자바스크립트 명령과 똑같이 저장된다 (args = 인자 배열 · return 값이 출력)
//    그래서 이 파일이 곧 예제 코드: 콘솔 안에서 실행되므로 게임의 이름(G · CHARS · ITEMS · Veh · Zone · Airdrop · explode · killChar · aimPoint …)과
//    도우미(print · run · sleep · ask · ld)를 그대로 쓴다 · 경기 치트는 첫 줄 ld.cheat() 로 확인 (온라인 매칭·랭크 같이 하기 경기에서는 막힘 — 내장 경기 명령과 같은 규칙)
//    v37.5 친구 파티의 같이 하기 경기: 다른 캐릭터를 바꾸는 명령은 Dev._charOp 로 그 캐릭터를 움직이는 기기에 · 차량·보급품은 방장 기기 · 폭발 모양은 Dev._fx · 알림 Dev._say
//  · 처치·피해를 내 이름으로 남기지 않는다(폭발·탈락은 처치자 없음) — 개발자 계정 전적이 치트로 부풀지 않게
// ============================================================
(() => {
  const print = DevCon.print;   // 이 파일에서 그냥 print 는 window.print(인쇄 창) — 콘솔 출력은 DevCon.print
  const EX = [
    // ---------- 보기 ----------
    { n: 'near', c: '보기', d: '가까운 적 — 거리 · 시계 방향 · 체력 · 봇 상태', u: '/near [명수=5]', f: async function (args) {
      const p = G.player; if (!p || G.state !== 'play') return '경기 중에만';
      const n = +args[0] || 5;
      const L = CHARS.filter((c) => c.alive && c !== p && !sameTeam(p, c))
        .map((c) => ({ c, d: Math.hypot(c.pos.x - p.pos.x, c.pos.z - p.pos.z) }))
        .sort((a, b) => a.d - b.d);
      if (!L.length) return '남은 적이 없습니다';
      const pad = (s, w) => { s = String(s); for (const ch of s) w -= ch.codePointAt(0) > 0x2e80 ? 2 : 1; return s + ' '.repeat(Math.max(0, w)); };   // 한글은 두 칸
      for (const { c, d } of L.slice(0, n)) {
        // 내가 보는 쪽 = 12시 · 오른쪽 = 3시 (앞 = sin·cos(yaw) · 오른쪽 = -cos·sin(yaw))
        const dx = c.pos.x - p.pos.x, dz = c.pos.z - p.pos.z;
        const a = Math.atan2(-dx * Math.cos(p.yaw) + dz * Math.sin(p.yaw), dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw));
        const clock = ((Math.round(a / (Math.PI / 6)) % 12) + 12) % 12 || 12;
        const st = c.dummy ? '훈련 더미' : c.brain ? STATE_KO[c.brain.state] || c.brain.state : c.isPlayer ? '사람' : '-';
        print(`  ${pad(c.name, 12)} ${String(Math.round(d)).padStart(4)}m · ${String(clock).padStart(2)}시 · 체력 ${Math.round(c.hp)}${c.knocked ? ' (기절)' : ''} · ${st}`, 'li');
      }
      return `적 ${L.length}명 중 가까운 ${Math.min(n, L.length)}명`;
    } },
    { n: 'bots', c: '보기', d: '봇 상태(전투·파밍·이동 …)와 난이도별 수', u: '/bots', f: async function (args) {
      const B = CHARS.filter((c) => c.alive && c.brain);
      if (!B.length) return '봇이 없습니다 (배틀로얄 경기 중에)';
      const count = (key) => {
        const m = {}; for (const c of B) { const k = key(c); m[k] = (m[k] || 0) + 1; }
        return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' · ');
      };
      const DN = { easy: '쉬움', normal: '보통', hard: '어려움', extreme: '익스트림' };
      print('  상태   ' + count((c) => STATE_KO[c.brain.state] || c.brain.state), 'li');
      print('  난이도 ' + count((c) => DN[c.brain.d.key] || c.brain.d.key), 'li');
      return `봇 ${B.length}명 · 기절 ${B.filter((c) => c.knocked).length}명`;
    } },
    { n: 'top', c: '보기', d: '이번 경기 처치 순위 (탈락한 사람 포함)', u: '/top [명수=10]', f: async function (args) {
      const n = +args[0] || 10;
      const L = CHARS.filter((c) => c.kills > 0).sort((a, b) => b.kills - a.kills || b.damageDealt - a.damageDealt);
      if (!L.length) return '아직 처치가 없습니다';
      const pad = (s, w) => { s = String(s); for (const ch of s) w -= ch.codePointAt(0) > 0x2e80 ? 2 : 1; return s + ' '.repeat(Math.max(0, w)); };   // 한글은 두 칸
      L.slice(0, n).forEach((c, i) => print(`  ${String(i + 1).padStart(2)}. ${pad(c.name, 12)} ${c.kills}킬 · 피해 ${Math.round(c.damageDealt || 0)}${c.alive ? '' : ' (탈락)'}${c === G.player ? ' ← 나' : ''}`, 'li'));
      return `처치한 사람 ${L.length}명`;
    } },
    { n: 'perf', c: '보기', d: '성능 — FPS · 그리기 횟수 · 삼각형 · 메모리 (1초 측정)', u: '/perf', f: async function (args) {
      // 한 프레임에 여러 번 그리므로(장면 + 손에 든 총) 자동 초기화를 끄고 1초 동안 모은 뒤 프레임 수로 나눈다
      //  프레임 수: 경기는 G.frame(경기 갱신 횟수) · 로비는 G.frame 이 멈춰 있으므로 화면 프레임(requestAnimationFrame)을 직접 센다
      const R = G.renderer, I = R.info, f0 = G.frame || 0, t0 = performance.now();
      let raf = 0, on = true; const tick = () => { if (on) { raf++; requestAnimationFrame(tick); } }; requestAnimationFrame(tick);
      I.autoReset = false; I.reset();
      await sleep(1); on = false;
      const fr = Math.max(1, (G.frame || 0) - f0 || raf), sec = (performance.now() - t0) / 1000;
      const calls = I.render.calls / fr, tris = I.render.triangles / fr;
      I.autoReset = true;
      let mesh = 0; if (G.scene) G.scene.traverse((o) => { if (o.isMesh) mesh++; });
      print(`  프레임당 그리기 ${Math.round(calls)}번 · 삼각형 ${Math.round(tris).toLocaleString()} · 지오메트리 ${I.memory.geometries} · 텍스처 ${I.memory.textures} · 셰이더 ${I.programs ? I.programs.length : '?'}`, 'li');
      if (G.state === 'play') print(`  장면 메시 ${mesh} · 캐릭터 ${CHARS.filter((c) => c.alive).length}/${CHARS.length} · 바닥 아이템 ${GROUND.filter((i) => i.alive).length} · 차량 ${Veh.list.length}`, 'li');
      if (performance.memory) print(`  JS 메모리 ${Math.round(performance.memory.usedJSHeapSize / 1048576)}MB / 한도 ${Math.round(performance.memory.jsHeapSizeLimit / 1048576)}MB`, 'li');
      return `FPS ${(fr / sec).toFixed(1)} · 화질 ${SETTINGS.quality} · 화면 배율 ${R.getPixelRatio().toFixed(2)} · ${R.domElement.width}×${R.domElement.height}`;
    } },
    { n: 'storage', c: '보기', d: '이 기기 저장소(localStorage) 사용량 — 큰 것부터', u: '/storage [개수=10]', f: async function (args) {
      const L = []; let all = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i), n = (k.length + (localStorage.getItem(k) || '').length) * 2;   // 글자당 2바이트(UTF-16)
        all += n; L.push([k, n]);
      }
      L.sort((a, b) => b[1] - a[1]).slice(0, +args[0] || 10).forEach(([k, n]) => print(`  ${(n / 1024).toFixed(1).padStart(7)}KB  ${k}`, 'li'));
      return `모두 ${L.length}개 · ${(all / 1024).toFixed(1)}KB (브라우저 한도는 보통 5MB 안팎)`;
    } },

    // ---------- 경기 (치트 — 첫 줄 ld.cheat()) ----------
    { n: 'pull', c: '경기', d: '가까운 적을 내 앞 반원에 세우기 — 사격·근접·투척 시험', u: '/pull [명수=5] [거리=10]', f: async function (args) {
      const p = ld.cheat(), n = Math.min(+args[0] || 5, 30), R = Math.min(Math.max(+args[1] || 10, 3), 60);
      const L = CHARS.filter((c) => c.alive && c !== p && !sameTeam(p, c) && c.mode === 'ground')
        .sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos)).slice(0, n);
      L.forEach((c, i) => {
        const a = p.yaw + (L.length > 1 ? (i / (L.length - 1) - 0.5) * Math.PI * 0.8 : 0);   // 앞 144° 에 고르게
        const x = p.pos.x + Math.sin(a) * R, z = p.pos.z + Math.cos(a) * R;
        Dev._charOp(c, 'pull', { x, z, h: p.pos.y + 3, y: Math.atan2(p.pos.x - x, p.pos.z - z) });   // 나를 보게 · 같이 하기: 그 캐릭터를 움직이는 기기가 옮김
      });
      if (L.length) Dev._say('pull', L.length);
      return L.length ? `적 ${L.length}명을 ${R}m 앞으로` : '데려올 적이 없습니다 (땅에 있는 적만)';
    } },
    { n: 'onehit', c: '경기', d: '적 모두 체력 1 · 헬멧·조끼 벗김', u: '/onehit', f: async function (args) {
      const p = ld.cheat(); let n = 0;
      for (const c of CHARS) if (c.alive && c !== p && !sameTeam(p, c)) { Dev._charOp(c, 'oh'); n++; }   // 같이 하기: 그 캐릭터를 움직이는 기기가
      if (n) Dev._say('oh', n);
      return `적 ${n}명 체력 1`;
    } },
    { n: 'lastone', c: '경기', d: '가장 가까운 적(팀) 하나만 남기고 모두 탈락 — 우승 화면 시험', u: '/lastone', f: async function (args) {
      const p = ld.cheat(); if (G.training) return '훈련장 더미는 쏴서 쓰러뜨리세요';
      const E = CHARS.filter((c) => c.alive && c !== p && !sameTeam(p, c));
      const keep = E.reduce((a, c) => (!a || c.pos.distanceTo(p.pos) < a.pos.distanceTo(p.pos) ? c : a), null);
      if (!keep || E.every((c) => c.team === keep.team)) return '이미 적 팀이 하나뿐입니다';
      let n = 0; for (const c of E) if (c.team !== keep.team) { killChar(c, null, 'dev'); n++; }
      if (n) Dev._say('lo', n);
      return `${n}명 탈락 · 남은 적 ${keep.name} (${Math.round(keep.pos.distanceTo(p.pos))}m)`;
    } },
    { n: 'strike', c: '경기', d: '공습 — 가까운 적 자리에 차례로 폭발 (12m 안은 건너뜀)', u: '/strike [명수=5]', f: async function (args) {
      const p = ld.cheat(), n = Math.min(+args[0] || 5, 20);
      const L = CHARS.filter((c) => c.alive && c !== p && !sameTeam(p, c) && c.mode === 'ground')
        .sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos)).slice(0, n);
      if (!L.length) return '목표가 없습니다';
      let k = 0;
      for (const c of L) {
        if (!c.alive) continue;
        if (c.pos.distanceTo(p.pos) < 12) { print(`  ${c.name} — 너무 가까워 건너뜀`, 'dim'); continue; }
        explode({ x: c.pos.x, y: c.pos.y + 0.2, z: c.pos.z, owner: null, type: 'frag' });   // 수류탄과 같은 폭발 (처치자 없음)
        Dev._fx(c.pos.x, c.pos.y + 0.2, c.pos.z, 1);   // 같이 하기: 다른 화면에도 폭발 모양 (피해는 이 기기가 판정해 보냄)
        k++; await sleep(0.35);
      }
      if (k) Dev._say('strike', k);
      return `공습 ${k}곳`;
    } },
    { n: 'boom', c: '경기', d: '조준점(화면 가운데가 가리키는 곳)에 폭발 · 크기 배율', u: '/boom [배율=1 · 0.3~3]', f: async function (args) {
      const p = ld.cheat(), k = Math.min(Math.max(+args[0] || 1, 0.3), 3);
      const pt = aimPoint(p, 400); if (!pt) return '너무 멀거나 하늘을 보고 있습니다';
      const d = Math.hypot(pt.x - p.pos.x, pt.z - p.pos.z);
      if (d < 9 * k + 2 && !Dev.flags.god) return `너무 가깝습니다 (${Math.round(d)}m) — /god on 이면 됩니다`;
      // explode(위치, 피해 반경, 최대 피해, 차량 반경, 차량 피해, 모양 크기)
      explode({ x: pt.x, y: pt.y, z: pt.z, owner: null, type: 'frag' }, 9 * k, BLAST_DMG.frag, 8 * k, 420, 0.62 * k);
      Dev._fx(pt.x, pt.y, pt.z, k); Dev._say('boom');
      return `폭발 ${Math.round(d)}m 앞 (×${k})`;
    } },
    { n: 'tpaim', c: '경기', d: '조준점으로 순간이동 (지붕·먼 언덕도)', u: '/tpaim', f: async function (args) {
      const p = ld.cheat(); if (p.mode !== 'ground') return '땅에 있을 때만';
      const pt = aimPoint(p, 700); if (!pt) return '너무 멀거나 하늘을 보고 있습니다';
      const dx = pt.x - p.pos.x, dz = pt.z - p.pos.z, L = Math.hypot(dx, dz) || 1, lim = HALF - 2;
      const x = clamp(pt.x - dx / L * 0.6, -lim, lim), z = clamp(pt.z - dz / L * 0.6, -lim, lim);   // 벽에 박히지 않게 0.6m 앞
      if (p.veh) Veh.exit(p, true, true);
      const y = groundAt(x, z, pt.y + 0.6);
      p.pos.set(x, y + 0.05, z); p.vel.set(0, 0, 0); p.onGround = true;
      return `순간이동 ${Math.round(L)}m → (${Math.round(x)}, ${Math.round(z)}) 높이 ${y.toFixed(1)}`;
    } },
    { n: 'drop', c: '경기', d: '보급품 수송기를 불러 내 앞에 떨어뜨리기', u: '/drop [앞 거리=25]', f: async function (args) {
      const p = ld.cheat(), d = +args[0] || 25;
      const x = p.pos.x + Math.sin(p.yaw) * d, z = p.pos.z + Math.cos(p.yaw) * d;
      const r = Dev._drop(x, z); if (!r) return '이 모드에서는 보급품을 부를 수 없습니다';   // 같이 하기: 방장 기기가 불러 모두에게
      Dev._say('drop');
      return `보급품 → (${Math.round(x)}, ${Math.round(z)}) · ${r === 'sent' ? '방장 기기에 보냄' : '수송기 접근 중'}`;
    } },
    { n: 'rain', c: '경기', d: '내 둘레에 아이템 뿌리기 — all · guns · gear · heal · throw', u: '/rain [개수=12] [종류=all]', f: async function (args) {
      const p = ld.cheat(), n = Math.min(+args[0] || 12, 60), kind = args[1] || 'all';
      const T = { guns: ['weapon'], gear: ['helmet', 'vest', 'bag', 'att', 'melee'], heal: ['heal', 'boost'], throw: ['throw'] };
      if (kind !== 'all' && !T[kind]) return '종류: all · guns · gear · heal · throw';
      const types = T[kind] || [].concat(...Object.values(T));
      const pool = Object.keys(ITEMS).filter((id) => types.includes(ITEMS[id].type));
      const KO = { weapon: '총', helmet: '헬멧', vest: '조끼', bag: '가방', att: '부착물', melee: '근접', heal: '회복', boost: '부스트', throw: '투척' };
      const got = {};
      for (let i = 0; i < n; i++) {
        const id = pool[Math.floor(Math.random() * pool.length)], d = ITEMS[id];
        const a = Math.random() * Math.PI * 2, r = 2 + Math.random() * 5, x = p.pos.x + Math.sin(a) * r, z = p.pos.z + Math.cos(a) * r;
        // 바닥 아이템의 inst: 총 = 새 총(탄창 가득) · 헬멧·조끼 = 내구도 · 가방 = { id } (11_game.js __spawn 과 같음)
        const inst = d.type === 'weapon' ? newWeapon(id, d.mag) : d.dur ? { id, dur: d.dur } : d.type === 'bag' ? { id } : null;
        spawnItem(G.scene, id, ['heal', 'boost', 'throw'].includes(d.type) ? 2 : 1, x, groundAt(x, z, p.pos.y + 1), z, inst);
        if (d.type === 'weapon' && d.ammo) spawnItem(G.scene, d.ammo, ITEMS[d.ammo].stack || 30, x + 0.4, groundAt(x + 0.4, z, p.pos.y + 1), z);   // 탄약도 옆에
        got[KO[d.type]] = (got[KO[d.type]] || 0) + 1;
      }
      Dev._say('rain', n);   // 바닥 아이템은 같이 하기에서도 저절로 모두에게 (gadd)
      return `아이템 ${n}개 — ` + Object.entries(got).map(([k, v]) => `${k} ${v}`).join(' · ');
    } },
    { n: 'cars', c: '경기', d: '모든 종류의 차량을 내 앞에 한 줄로', u: '/cars', f: async function (args) {
      const p = ld.cheat(); if (p.mode !== 'ground' || p.veh) return '땅에 서 있을 때만';
      const K = Object.keys(VEH_TYPES), fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), rx = -Math.cos(p.yaw), rz = Math.sin(p.yaw);
      K.forEach((k, i) => { const o = (i - (K.length - 1) / 2) * 6; Dev._mkVeh(k, p.pos.x + fx * 12 + rx * o, p.pos.z + fz * 12 + rz * o, p.yaw); });   // 같이 하기: 방장 기기가 만들어 모두에게
      Dev._say('cars');
      return `차량 ${K.length}대 (12m 앞 · 6m 간격): ${K.map((k) => VEH_TYPES[k].name).join(' · ')}`;
    } },
    { n: 'diff', c: '경기', d: '적 봇 난이도를 한꺼번에 (이번 경기만)', u: '/diff <easy|normal|hard|extreme>', f: async function (args) {
      const k = String(args[0] || '').toLowerCase();
      if (!DIFF[k]) return '난이도: ' + Object.keys(DIFF).join(' · ');
      const p = ld.cheat(); let n = 0;
      for (const c of CHARS) if (c.alive && (c.brain || (G.net && Dev._isBot(c))) && !sameTeam(p, c)) { Dev._charOp(c, 'diff', { d: k }); n++; }   // 같이 하기: 봇을 움직이는 방장 기기가
      if (n) Dev._say('diff', k);
      return `적 봇 ${n}명 → ${k}`;
    } },
    { n: 'freeze', c: '경기', d: '적 봇을 그 자리에 멈추기 · 한 번 더 = 풀기', u: '/freeze', f: async function (args) {
      const p = ld.cheat(), B = CHARS.filter((c) => c.alive && (c.brain || (G.net && Dev._isBot(c))) && !sameTeam(p, c));   // 파티원 기기의 봇은 생각(brain)이 없다
      const on = !B.some((c) => (c.brain && c.brain.frozen) || c.dvFrz);   // dvFrz: 같이 하기에서 방장에게 멈추라고 보낸 봇
      for (const c of B) { c.dvFrz = on; Dev._charOp(c, 'frz', { on: on ? 1 : 0 }); }   // 멈춤은 10_dev.js COP.frz — 봇을 움직이는 기기가
      if (B.length) Dev._say('frz', on ? 1 : 0);
      return `적 봇 ${B.length}명 ${on ? '멈춤 — 풀려면 /freeze 한 번 더' : '다시 움직임'}`;
    } },

    // ---------- 도구 (스크립트로 새 기능 만들기 예시) ----------
    { n: 'goto', c: '도구', d: '지도 지명으로 순간이동 · 인자 없으면 지명 목록', u: '/goto [지명]', f: async function (args) {
      const P = []; for (const o of (W && W.pois) || []) if (o.name && !P.some((q) => q.name === o.name)) P.push(o);
      const q = args.join(' ').trim();
      if (!q) { if (!P.length) return '경기 중에만 (지명이 있는 맵)'; print('  ' + P.map((o) => o.name).join(' · '), 'li'); return `지명 ${P.length}곳 — /goto 이름`; }
      const o = P.find((x) => x.name === q) || P.find((x) => x.name.includes(q)); if (!o) return `없는 지명: ${q} — /goto 로 목록`;
      const p = ld.cheat(); if (p.mode !== 'ground') return '땅에 있을 때만';
      if (p.veh) Veh.exit(p, true, true);
      p.pos.set(o.x, groundAt(o.x, o.z, heightAt(o.x, o.z) + 1.5) + 0.05, o.z); p.vel.set(0, 0, 0); p.onGround = true;   // 지붕 말고 1층 바닥에
      return `${o.name} (${Math.round(o.x)}, ${Math.round(o.z)})`;
    } },
    { n: 'wp', c: '도구', d: '위치 저장·이동 (맵마다 · 이 기기에) — save · del · list', u: '/wp save 이름 · /wp 이름 · /wp list · /wp del 이름', f: async function (args) {
      const all = ld.store.get('wp', {}), key = G.training ? 'training' : G.dm ? 'dm' : SETTINGS.map, M = (all[key] = all[key] || {});
      const [s, nm] = args;
      if (!s || s === 'list') {
        const ks = Object.keys(M); if (!ks.length) return '저장한 위치가 없습니다 — /wp save 이름';
        for (const k of ks) print(`  ${k.padEnd(10)} (${M[k].map((v) => Math.round(v)).join(', ')})`, 'li');
        return `${(MAPS[key] && MAPS[key].name) || key} — ${ks.length}곳`;
      }
      if (s === 'save') { const p = ld.cheat(); if (!nm) return '이름을 적어 주세요'; M[nm] = [p.pos.x, p.pos.y, p.pos.z]; ld.store.set('wp', all); return `${nm} 저장 (${Math.round(p.pos.x)}, ${Math.round(p.pos.z)})`; }
      if (s === 'del') { if (!M[nm]) return `없는 위치: ${nm}`; delete M[nm]; ld.store.set('wp', all); return `${nm} 지움`; }
      const v = M[s]; if (!v) return `없는 위치: ${s} — /wp list`;
      const p = ld.cheat(); if (p.mode !== 'ground') return '땅에 있을 때만';
      if (p.veh) Veh.exit(p, true, true);
      p.pos.set(v[0], v[1] + 0.05, v[2]); p.vel.set(0, 0, 0); p.onGround = true;
      return `${s} (으)로`;
    } },
    { n: 'radar', c: '도구', d: '화면 위쪽에 가까운 적 3명의 방향·거리 · 한 번 더 = 끄기', u: '/radar', f: async function (args) {
      // 켜 둔 것은 ld 에 걸어 둔다 (명령을 다시 불러도 같은 것을 찾게) · 경기가 끝나면 저절로 꺼짐
      if (ld.radar) { clearInterval(ld.radar.t); ld.radar.el.remove(); ld.radar = null; return '레이더 끔'; }
      ld.cheat();
      const el = document.createElement('div');
      el.style.cssText = 'position:fixed;left:50%;top:calc(58px + env(safe-area-inset-top));transform:translateX(-50%);z-index:26;pointer-events:none;' +
        'font:700 13px/1.5 ui-monospace,monospace;color:#7ff3ff;background:rgba(4,14,20,.62);border:1px solid rgba(127,243,255,.35);border-radius:8px;padding:2px 12px;text-shadow:0 1px 2px #000;white-space:pre';
      document.body.appendChild(el);
      const AR = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
      const t = setInterval(() => {
        const p = G.player;
        if (G.state !== 'play' || !p) { clearInterval(t); el.remove(); ld.radar = null; return; }
        const L = CHARS.filter((c) => c.alive && c !== p && !sameTeam(p, c)).map((c) => {
          const dx = c.pos.x - p.pos.x, dz = c.pos.z - p.pos.z;
          return { c, d: Math.hypot(dx, dz), a: Math.atan2(-dx * Math.cos(p.yaw) + dz * Math.sin(p.yaw), dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) };
        }).sort((a, b) => a.d - b.d).slice(0, 3);
        el.textContent = L.length ? L.map((o) => `${AR[((Math.round(o.a / (Math.PI / 4)) % 8) + 8) % 8]} ${Math.round(o.d)}m${o.c.knocked ? ' 기절' : ''}`).join('    ') : '적 없음';
      }, 200);
      ld.radar = { t, el };
      return '레이더 켬 — 끄려면 /radar 한 번 더';
    } },
    { n: 'shot', c: '도구', d: '지금 3D 화면(HUD 빼고)을 PNG 로 저장', u: '/shot', f: async function (args) {
      // 그린 직후 같은 순간에 읽어야 빈 그림이 아니다 (그리기 버퍼는 화면에 내보낸 뒤 지워짐)
      drawNow();
      const cv = G.renderer.domElement, url = cv.toDataURL('image/png');
      const t = new Date(), z = (n) => String(n).padStart(2, '0');   // 파일 이름은 이 기기 시각
      const a = document.createElement('a'); a.href = url; a.download = `ldr-${t.getFullYear()}${z(t.getMonth() + 1)}${z(t.getDate())}-${z(t.getHours())}${z(t.getMinutes())}${z(t.getSeconds())}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      return `저장 ${cv.width}×${cv.height} (${Math.round(url.length * 0.75 / 1024)}KB)`;
    } },
  ];

  // 함수 몸통 = 설치·실행할 본문 (들여쓰기 정리)
  const bodyOf = (f) => {
    const s = f.toString(), L = s.slice(s.indexOf('{') + 1, s.lastIndexOf('}')).replace(/^[ \t]*\n/, '').replace(/\s+$/, '').split('\n');
    const ind = Math.min(...L.filter((l) => l.trim()).map((l) => l.match(/^[ \t]*/)[0].length));
    return L.map((l) => l.slice(ind)).join('\n');
  };
  for (const e of EX) e.b = bodyOf(e.f);
  // v37.5 예전(v30.71) 본문 그대로 설치한 경기 예제는 새 본문으로 바꿔 준다 — 같이 하기 경기에서 쓰도록 고친 것 (다른 캐릭터는 그 기기에 · 차량·보급품은 방장 기기에)
  //  예전 본문 그대로인 것만(본문 해시가 같음) · 고쳐 쓴 것은 그대로 둔다. 예전 /cars 는 같이 하기에서 이 기기에만 차를 만든다
  const OLD = { pull: '7bbe1ce3', onehit: 'd09789e6', lastone: '12e276d3', strike: 'd72d7ef8', boom: '1d0c2eb4', drop: 'f9deba22', rain: 'b1d37e46', cars: '8ec61b43', diff: 'dfd16b19', freeze: '67f367ee' };
  const fnv = (s) => { s = String(s).replace(/\r/g, ''); let x = 0x811c9dc5; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; } return x.toString(16).padStart(8, '0'); };
  for (const e of EX) { const u = OLD[e.n] && DevCon.user(e.n); if (u && u.k === 'js' && fnv(u.body) === OLD[e.n]) DevCon.addUser(e.n, e.b, u.desc || e.d); }
  const find = (n) => EX.find((e) => e.n === String(n || '').replace(/^\//, '').toLowerCase()) || null;
  // 설치 상태: 없음 · 설치됨(본문 같음) · 고쳐 씀(같은 이름 · 본문 다름 — 덮어쓰지 않는다)
  const stOf = (e) => { const u = DevCon.user(e.n); return !u ? '' : u.body === e.b ? 'in' : 'mod'; };
  const ST = { in: ' [설치됨]', mod: ' [고쳐 씀]' };

  DevCon.register('ex', { cat: '프로그래밍', alias: ['examples', '예제'], desc: `/js 예제 ${EX.length}개 — 코드 보기 · 한 번 실행 · 내 명령으로 설치`,
    usage: '/ex (목록) · /ex 이름 (코드 보기) · /ex run 이름 [인자…] · /ex add 이름|all', ex: ['/ex', '/ex near', '/ex run perf', '/ex add all'],
    more: '설치한 예제는 /이름 으로 바로 쓰고 /edit 이름 으로 고칩니다 (지우기 /undef 이름) · 이미 고쳐 쓰고 있는 이름은 덮어쓰지 않습니다\n' +
      '경기 예제는 온라인 매칭·랭크 같이 하기 경기에서 막힙니다 (ld.cheat — 친구 파티의 일반 경기는 됨) · 처치·피해는 내 이름으로 남기지 않습니다',
    comp: (i, a) => (i === 0 ? ['run', 'add', ...EX.map((e) => e.n)] : i === 1 && (a[0] === 'run' || a[0] === 'add') ? [...(a[0] === 'add' ? ['all'] : []), ...EX.map((e) => e.n)] : []),
    async run(a) {
      const s = String(a[0] || '').toLowerCase();
      if (!s) {
        print(`[/js 예제 ${EX.length}개] — 코드 보기 /ex 이름 · 한 번 실행 /ex run 이름 · 설치 /ex add 이름 (all = 전부)`, 'hd');
        for (const c of [...new Set(EX.map((e) => e.c))]) {
          print(`[${c}]`, 'cat');
          for (const e of EX.filter((x) => x.c === c)) print(`  /${e.n.padEnd(8)} ${e.d}${ST[stOf(e)] || ''}`, 'li');
        }
        return;
      }
      if (s === 'run') {
        const e = find(a[1]); if (!e) return { err: `없는 예제: ${a[1] || ''} — /ex` };
        try { const r = await DevCon.runBody(e.b, a.slice(2), e.n); if (r !== undefined) print(r, 'val'); return; }
        catch (x) { return { err: `/${e.n} 오류: ${x && x.message || x}` }; }
      }
      if (s === 'add') {
        const w = String(a[1] || '').toLowerCase(); if (!w) return { err: '무엇을? /ex add 이름 · /ex add all' };
        const L = w === 'all' ? EX : [find(w)].filter(Boolean); if (!L.length) return { err: `없는 예제: ${w} — /ex` };
        const add = [], keep = [], had = [];
        for (const e of L) { const st = stOf(e); if (st === 'mod') { keep.push(e.n); continue; } if (st === 'in') { had.push(e.n); continue; } DevCon.addUser(e.n, e.b, e.d); add.push(e.n); }
        if (keep.length) print(`  고쳐 쓰는 중이라 그대로 둠: ${keep.map((n) => '/' + n).join(' ')} (새로 받으려면 /undef 이름 뒤 다시)`, 'dim');
        const tail = had.length ? ` (이미 설치됨 ${had.length}개)` : '';
        return add.length ? `설치 ${add.length}개: ${add.map((n) => '/' + n).join(' ')}${tail} — /이름 으로 쓰고 /edit 이름 으로 고칩니다` : `새로 설치한 것이 없습니다${tail}`;
      }
      const e = find(s); if (!e) return { err: `없는 예제: ${s} — /ex 로 목록` };
      print(`/${e.n} — ${e.d}${ST[stOf(e)] || ''}`, 'hd');
      print('사용법  ' + e.u, 'dim');
      print(e.b, 'code');
      return `한 번 실행 /ex run ${e.n} · 설치 /ex add ${e.n}`;
    } });
})();
