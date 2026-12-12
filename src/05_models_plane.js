// ============================================================
// 05_models_plane.js — v31.3 수송기: 새 제트 수송기 모델 + 수송기 스킨
//  · 모양: 높은 날개 · 터보팬 엔진 4개 · T자 꼬리 · 위로 들린 꼬리와 열린 뒤 화물 문(강하하는 곳) · 바퀴 덮개 · 조종석 창 · 항법등(빨강·초록·흰 번쩍임)
//    몸통은 앞뒤 길이(z)·둘레 길이(s, 미터)를 그대로 캔버스 좌표로 쓰는 변환으로 칠함 → 원·선이 기체 위에서 찌그러지지 않음
//  · 스킨 PLANE_SKINS: 상점 「수송기」에서 골드 탄피로 바로 구매 · 창고 › 차량 › 수송기에서 장착 (10_eco.js buyPlane · equipPlane)
//    경기 수송기는 그 경기 사람들이 장착한 스킨 중 가장 비싼 것 — 모든 기기가 같은 스킨 (PlaneSkin.pick · 11_game.js)
//  · userData.props: 엔진 팬(예전 프로펠러처럼 rotation.z 로 돌림 — 08_airdrop.js · 08_flaredrop.js · 08_recall.js 그대로)
//  · PlaneModel.tick(mesh, dt, scene, k): 스킨 비행 입자(엔진·날개 끝) — 경기 수송기 · 로비 진열
// ============================================================
const PLANE_SKINS = {
  pl_aurora: { name: '오로라 항로', rar: 5, price: 30000, desc: '밤하늘 남색 기체 위로 초록·청록·보라 극광이 흐르고, 엔진 뒤로 극광 입자가 남습니다',
    top: '#1b2c57', belly: '#0b1430', trim: '#e9d9a6', eng: 0x1d2a4c, lip: 0xe9d9a6, pat: 'aurora', glow: 0x6dffd6, fx: [0x3dffc4, 0x6fd8ff, 0xb08aff, 0x9dffb0] },
  pl_sakura: { name: '벚꽃 비행', rar: 5, price: 40000, desc: '진주빛 흰 기체에 꼬리로 갈수록 짙어지는 분홍 · 옆면을 따라 벚나무 가지와 꽃이 피고, 날아가는 뒤로 꽃잎이 흩날립니다',
    top: '#fbf6f8', belly: '#f1e6ec', trim: '#d8a94e', eng: 0xf3e8ee, lip: 0xd8a94e, pat: 'sakura', glow: null, fx: [0xffb7d0, 0xffd6e4, 0xff8fb8, 0xffffff] },
  pl_neon: { name: '네온 펄스', rar: 5, price: 45000, desc: '무광 검은 기체를 청록·분홍 회로 선이 감싸고, 박동처럼 빛이 회로를 따라 번집니다',
    top: '#15171d', belly: '#0b0c10', trim: '#28f0ff', eng: 0x14161b, lip: 0x28f0ff, pat: 'neon', glow: 0x28f0ff, fx: [0x28f0ff, 0xff3dbb, 0x9b7bff] },
  pl_phoenix: { name: '불사조', rar: 8, price: 60000, desc: '진홍에서 주황으로 타오르는 기체에 꼬리로 휘어 나가는 불꽃 깃털 · 엔진이 불씨를 뿜으며 날아갑니다',
    top: '#8a0f18', belly: '#e0591a', trim: '#ffd36a', eng: 0x5a0c12, lip: 0xffc04a, pat: 'phoenix', glow: 0xff8a2a, fx: [0xff5a1e, 0xffa03a, 0xffe08a, 0xff2a1a] },
  pl_royal: { name: '황금 제왕', rar: 8, price: 75000, desc: '광택 나는 흑단 기체에 금 덩굴무늬와 겹 금선 · 금빛 엔진 · 꼬리에는 왕관 문장, 지나간 자리에 금가루가 반짝입니다',
    top: '#121216', belly: '#08080a', trim: '#e6c062', eng: 0xc9a24a, lip: 0xfff0b8, pat: 'royal', glow: 0xffd77a, fx: [0xffd77a, 0xfff2c0, 0xe6b04a] },
  pl_galaxy: { name: '은하 횡단', rar: 8, price: 90000, desc: '보랏빛 우주를 칠한 기체 · 성운이 소용돌이치고 별이 반짝이며, 비행운 대신 별가루 길을 남깁니다 (가장 귀한 수송기)',
    top: '#1a0f35', belly: '#07051a', trim: '#c9b6ff', eng: 0x160c2e, lip: 0xc9b6ff, pat: 'galaxy', glow: 0xc9b6ff, fx: [0xffffff, 0xc9b6ff, 0x7ad8ff, 0xff8ad8, 0xfff0a0] },
};
const PLANE_SKIN_IDS = Object.keys(PLANE_SKINS);

const PlaneModel = (() => {
  const R0 = 2.3, ZA = -9, ZB = 15.5, ZT = -17.6, GAP = 1.9;   // 몸통 반지름 · 몸통 앞뒤 끝 · 꼬리 끝 · 뒤 화물 문(아래 열린 각)
  const up = (z) => (z < ZA ? 1.3 * Math.pow((ZA - z) / (ZA - ZT), 1.6) : 0);   // 꼬리가 위로 들림
  const rad = (z) => {
    if (z > 11) { const u = Math.min(1, (z - 11) / (ZB - 11)); return R0 * Math.pow(Math.max(0, 1 - Math.pow(u, 2.3)), 0.5); }
    if (z < ZA) { const u = (ZA - z) / (ZA - ZT); return R0 - (R0 - 0.42) * Math.pow(u, 1.35); }
    return R0;
  };
  // ---------- 칠하기: 몸통 (z, s) 미터 좌표 → 캔버스 ----------
  //  s = 둘레 길이(아래 가운데 0 · 왼쪽 옆 π/2·R0 · 위 π·R0 · 오른쪽 옆 3π/2·R0) · 왼쪽 = +x
  const SL = Math.PI / 2 * R0, ST = Math.PI * R0, SR = 1.5 * Math.PI * R0, SC = 2 * Math.PI * R0;
  function tf(g, W, H, zA, zB, phA, phL) { g.setTransform(0, -H / (zB - zA), W / (R0 * phL), 0, -phA / phL * W, H + zA * H / (zB - zA)); }
  const cv = (W, H) => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const T = (c, rep) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  // 씨앗 난수 (스킨마다 같은 무늬)
  const sr = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
  // 옆면 띠: 두 옆에 거울처럼 같은 무늬 — fn(g) 는 (z, y) 미터 (y: 옆 가운데 0, 위로 +)
  function sides(g, fn) { for (const [s0, k] of [[SL, 1], [SR, -1]]) { g.save(); g.translate(0, s0); g.scale(1, k); fn(g, k); g.restore(); } }
  // 위·아래 색: 둘레 방향 그러데이션 (아래 → 옆 → 위 → 옆 → 아래)
  function baseFill(g, S, zA, zB) {
    const gr = g.createLinearGradient(0, 0, 0, SC);
    gr.addColorStop(0, S.belly); gr.addColorStop(0.2, S.belly); gr.addColorStop(0.36, S.top); gr.addColorStop(0.64, S.top); gr.addColorStop(0.8, S.belly); gr.addColorStop(1, S.belly);
    g.fillStyle = gr; g.fillRect(zA - 1, -1, zB - zA + 2, SC + 2);
  }
  function windows(g, S, dark) {
    // 조종석 앞 유리(위 가운데 앞) · 옆 창 · 그 앞 눈부심 막이
    const fr = dark ? 'rgba(255,255,255,0.75)' : 'rgba(30,34,40,0.9)';
    g.fillStyle = dark ? '#05070a' : '#1a1d22'; g.fillRect(13.55, ST - 1.0, 0.75, 2.0);
    for (const [z0, z1, a, b] of [[12.85, 13.55, 0.05, 0.62], [12.85, 13.55, -0.62, -0.05], [12.1, 12.8, 0.7, 1.3], [12.1, 12.8, -1.3, -0.7], [11.3, 12.0, 1.05, 1.5], [11.3, 12.0, -1.5, -1.05]]) {
      const gr = g.createLinearGradient(z0, 0, z1, 0); gr.addColorStop(0, '#0c1420'); gr.addColorStop(1, '#3a5a78');
      g.fillStyle = gr; g.fillRect(z0, ST + a, z1 - z0, b - a); g.strokeStyle = fr; g.lineWidth = 0.05; g.strokeRect(z0, ST + a, z1 - z0, b - a);
    }
    // 옆: 승무원 문(앞) · 강하 문(뒤) · 작은 둥근 창
    sides(g, () => {
      g.strokeStyle = fr; g.lineWidth = 0.045;
      g.strokeRect(9.4, -1.25, 0.95, 1.9); g.strokeRect(-8.3, -1.35, 1.05, 2.0);
      g.fillStyle = '#16202c'; for (const z of [9.87, -7.78]) { g.beginPath(); g.arc(z, 0.15, 0.17, 0, TAU); g.fill(); g.stroke(); }
      for (let z = -5.5; z <= 7.5; z += 1.85) { g.fillStyle = '#16202c'; g.beginPath(); g.arc(z, 0.55, 0.15, 0, TAU); g.fill(); g.lineWidth = 0.035; g.stroke(); }
    });
  }
  // 문장(엠블럼): 원 + 날개 + 별 (기본) — 스킨은 각자
  function emblem(g, x, y, r, S) {
    g.save(); g.translate(x, y);
    if (S && S.pat === 'royal') {   // 왕관
      g.fillStyle = S.trim; g.beginPath(); g.moveTo(-r, r * 0.55); g.lineTo(-r, -r * 0.2); g.lineTo(-r * 0.5, r * 0.2); g.lineTo(0, -r * 0.75); g.lineTo(r * 0.5, r * 0.2); g.lineTo(r, -r * 0.2); g.lineTo(r, r * 0.55); g.closePath(); g.fill();
      g.fillStyle = '#b01a2a'; for (const k of [-0.5, 0, 0.5]) { g.beginPath(); g.arc(k * r, r * 0.33, r * 0.11, 0, TAU); g.fill(); }
    } else if (S && S.pat === 'phoenix') {   // 날개 편 불새
      g.fillStyle = S.trim; g.beginPath(); g.moveTo(0, -r * 0.9);
      for (const k of [-1, 1]) { g.quadraticCurveTo(k * r * 0.3, -r * 0.2, k * r, -r * 0.55); g.quadraticCurveTo(k * r * 0.55, r * 0.05, k * r * 0.25, r * 0.15); g.lineTo(0, r * 0.9); g.moveTo(0, -r * 0.9); }
      g.fill();
    } else if (S && S.pat === 'sakura') flower(g, 0, 0, r, '#ff9fc2', '#d8a94e');
    else if (S && S.pat === 'galaxy') { star(g, 0, 0, r, 4, 0.22, '#ffffff'); g.strokeStyle = S.trim; g.lineWidth = r * 0.08; g.beginPath(); g.ellipse(0, 0, r * 1.1, r * 0.4, 0.4, 0, TAU); g.stroke(); }
    else {
      const c = S ? S.trim : '#2a2f35';
      g.strokeStyle = c; g.lineWidth = r * 0.14; g.beginPath(); g.arc(0, 0, r * 0.62, 0, TAU); g.stroke();
      star(g, 0, 0, r * 0.45, 5, 0.42, c);
      g.fillStyle = c; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * r * 0.7, -r * 0.08); g.lineTo(k * r * 1.35, -r * 0.2); g.lineTo(k * r * 1.2, r * 0.06); g.lineTo(k * r * 0.7, r * 0.1); g.closePath(); g.fill(); }
    }
    g.restore();
  }
  function star(g, x, y, r, n, inner, col) { g.fillStyle = col; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU - Math.PI / 2, rr = i % 2 ? r * inner : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }
  function flower(g, x, y, r, col, mid) {
    g.fillStyle = col; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.5, r * 0.34, a, 0, TAU); g.fill(); }
    g.fillStyle = mid; g.beginPath(); g.arc(x, y, r * 0.2, 0, TAU); g.fill();
  }
  // ---------- 스킨 무늬 (옆면 띠 · e: 빛나는 판(발광 지도)에 같은 선을 밝게) ----------
  const PAT = {
    aurora(g, S, e, R) {
      sides(g, () => {
        const cols = [['rgba(61,255,196,', 'rgba(111,216,255,'], ['rgba(111,216,255,', 'rgba(176,138,255,'], ['rgba(157,255,176,', 'rgba(61,255,196,']];
        for (let k = 0; k < 3; k++) {
          const ph = k * 1.7, A = 0.55 - k * 0.12, y0 = 0.2 - k * 0.5;
          for (const [gg, al, w] of [[g, 0.5, 0.9], [g, 0.85, 0.32], [e, 1, 0.22]]) {
            if (!gg) continue;
            const gr = gg.createLinearGradient(-16, 0, 15, 0); gr.addColorStop(0, cols[k][0] + '0)'); gr.addColorStop(0.35, cols[k][0] + al + ')'); gr.addColorStop(0.7, cols[k][1] + al + ')'); gr.addColorStop(1, cols[k][1] + '0)');
            gg.strokeStyle = gr; gg.lineWidth = w; gg.lineCap = 'round'; gg.beginPath();
            for (let z = -16.5; z <= 13; z += 0.25) gg.lineTo(z, y0 + Math.sin(z * 0.32 + ph) * A + Math.sin(z * 0.9 + ph * 2) * 0.12);
            gg.stroke();
          }
        }
      });
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 420; i++) { const z = ZT + R() * (ZB - ZT), s = R() * SC; g.fillRect(z, s, 0.035, 0.035); }
      cheat(g, S.trim, -1.55, 0.06); cheat(g, S.trim, -1.72, 0.03);
    },
    sakura(g, S, e, R) {
      // 꼬리 쪽 분홍 물들임
      const gr = g.createLinearGradient(-17, 0, 6, 0); gr.addColorStop(0, 'rgba(255,140,185,0.95)'); gr.addColorStop(0.55, 'rgba(255,185,210,0.55)'); gr.addColorStop(1, 'rgba(255,200,220,0)');
      g.fillStyle = gr; g.fillRect(ZT - 1, -1, 25, SC + 2);
      sides(g, () => {
        // 가지 (뒤에서 앞으로 뻗음)
        const br = (x, y, a, len, w, d) => {
          if (d > 4 || len < 0.25) return; const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
          g.strokeStyle = '#4a2a2e'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + x2) / 2 + 0.2, (y + y2) / 2 + 0.25, x2, y2); g.stroke();
          for (let i = 0; i < 4 - d * 0.5; i++) { const t = 0.3 + R() * 0.7; flower(g, x + (x2 - x) * t + (R() - 0.5) * 0.5, y + (y2 - y) * t + (R() - 0.5) * 0.5, 0.16 + R() * 0.14, R() < 0.5 ? '#ff9fc2' : '#ffc4d8', '#e8a84e'); }
          br(x2, y2, a + 0.45 + R() * 0.2, len * 0.66, w * 0.68, d + 1); br(x2, y2, a - 0.4 - R() * 0.2, len * 0.6, w * 0.62, d + 1);
        };
        br(-15.5, -0.9, 0.12, 4.5, 0.2, 0); br(-9, 1.1, -0.18, 3.6, 0.15, 1);
        for (let i = 0; i < 46; i++) { g.fillStyle = R() < 0.5 ? 'rgba(255,150,190,0.8)' : 'rgba(255,200,220,0.9)'; g.beginPath(); g.ellipse(-4 + R() * 16, (R() - 0.5) * 2.6, 0.12, 0.07, R() * 3, 0, TAU); g.fill(); }
      });
      cheat(g, S.trim, -1.5, 0.05);
    },
    neon(g, S, e, R) {
      for (const gg of [g, e]) {
        if (!gg) continue;
        const R2 = sr(77);
        sides(gg, () => {
          for (let i = 0; i < 26; i++) {
            const col = R2() < 0.6 ? '#28f0ff' : '#ff3dbb'; gg.strokeStyle = col; gg.fillStyle = col; gg.lineWidth = gg === e ? 0.07 : 0.05;
            let z = -16 + R2() * 28, y = (R2() - 0.5) * 3.2; gg.beginPath(); gg.moveTo(z, y);
            for (let k = 0; k < 4; k++) { if (k % 2) y += (R2() - 0.5) * 1.6; else z += (R2() < 0.5 ? -1 : 1) * (0.8 + R2() * 2.5); gg.lineTo(z, y); }
            gg.stroke(); gg.beginPath(); gg.arc(z, y, 0.09, 0, TAU); gg.fill();
          }
          gg.strokeStyle = '#28f0ff'; gg.lineWidth = 0.1; gg.beginPath(); gg.moveTo(-17, -1.45); gg.lineTo(14, -1.45); gg.stroke();
          gg.strokeStyle = '#ff3dbb'; gg.lineWidth = 0.05; gg.beginPath(); gg.moveTo(-17, -1.62); gg.lineTo(14, -1.62); gg.stroke();
        });
      }
    },
    phoenix(g, S, e, R) {
      sides(g, () => {
        for (let i = 0; i < 9; i++) {
          const z0 = 9 - i * 2.6, y0 = -1.3 + (i % 3) * 0.35, L = 5 + R() * 3, h = 0.6 + R() * 0.5;
          for (const gg of [g, e]) {
            if (!gg) continue;
            const gr = gg.createLinearGradient(z0, 0, z0 - L, 0); gr.addColorStop(0, gg === e ? 'rgba(255,190,80,0.9)' : '#ffe08a'); gr.addColorStop(0.4, gg === e ? 'rgba(255,110,30,0.6)' : '#ff8a1e'); gr.addColorStop(1, 'rgba(160,10,20,0)');
            gg.fillStyle = gr; gg.beginPath(); gg.moveTo(z0, y0); gg.bezierCurveTo(z0 - L * 0.3, y0 + h * 1.6, z0 - L * 0.7, y0 + h * 0.4, z0 - L, y0 + h * 1.3);
            gg.bezierCurveTo(z0 - L * 0.65, y0 - h * 0.1, z0 - L * 0.3, y0 + h * 0.2, z0, y0); gg.fill();
          }
        }
      });
      cheat(g, S.trim, -1.6, 0.06);
    },
    royal(g, S, e, R) {
      for (const gg of [g, e]) {
        if (!gg) continue;
        sides(gg, () => {
          gg.strokeStyle = S.trim; gg.lineCap = 'round';
          for (const [y, w] of [[-1.35, 0.07], [-1.55, 0.035], [1.35, 0.035]]) { gg.lineWidth = w; gg.beginPath(); gg.moveTo(-16.8, y); gg.lineTo(13.6, y); gg.stroke(); }
          // 덩굴무늬: 물결 줄기 + 소용돌이
          gg.lineWidth = 0.045; gg.beginPath(); for (let z = -15; z <= 10; z += 0.2) gg.lineTo(z, -0.95 + Math.sin(z * 1.1) * 0.22); gg.stroke();
          for (let z = -14.5; z <= 9.5; z += 2.85) for (const k of [-1, 1]) {
            gg.beginPath(); const cx = z + k * 0.35, cy = -0.95 + Math.sin(cx * 1.1) * 0.22 + k * 0.28;
            for (let t = 0; t < 4.5; t += 0.15) { const r = 0.32 * (1 - t / 5), a = t * 2.2 * k; gg.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } gg.stroke();
          }
        });
      }
      g.fillStyle = S.trim; for (const z of [-3, 4]) emblem(g, z, ST, 0.6, S);
    },
    galaxy(g, S, e, R) {
      // 성운 덩어리 + 은하 띠 + 별
      for (let i = 0; i < 34; i++) {
        const z = ZT + R() * (ZB - ZT), s = R() * SC, r = 1 + R() * 2.6, c = [[255, 90, 210], [110, 140, 255], [90, 230, 255], [190, 120, 255]][(R() * 4) | 0];
        const gr = g.createRadialGradient(z, s, 0, z, s, r); gr.addColorStop(0, `rgba(${c},0.5)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(z - r, s - r, r * 2, r * 2);
      }
      sides(g, () => { for (let i = 0; i < 260; i++) { const z = -16 + R() * 29, y = Math.sin(z * 0.22) * 0.6 + (R() - 0.5) * (0.6 + R() * 1.2); g.fillStyle = `rgba(255,${220 + R() * 35 | 0},255,${0.4 + R() * 0.6})`; g.fillRect(z, y, 0.05, 0.05); } });
      for (const gg of [g, e]) {
        if (!gg) continue;
        const R2 = sr(31); for (let i = 0; i < 520; i++) { const z = ZT + R2() * (ZB - ZT), s = R2() * SC, big = R2() < 0.08; gg.fillStyle = big ? '#ffffff' : `rgba(255,255,255,${0.5 + R2() * 0.5})`; if (big) star(gg, z, s, 0.16, 4, 0.25, '#ffffff'); else gg.fillRect(z, s, 0.04, 0.04); }
      }
      cheat(g, S.trim, -1.6, 0.04);
    },
  };
  function cheat(g, col, y, w) { sides(g, () => { g.fillStyle = col; g.fillRect(ZT, y, ZB - ZT, w); }); }
  // 기본(스킨 없음): 저시인성 회색 군용 도색
  function plain(g) {
    g.fillStyle = 'rgba(40,46,52,0.35)'; g.fillRect(-6, ST - 0.04, 16, 0.08);   // 위 걷는 길
    for (const y of [-0.9, 0.9]) g.fillRect(-6, ST + y, 16, 0.04);
    g.fillStyle = 'rgba(30,34,40,0.18)'; for (let z = -8; z < 11; z += 2.2) g.fillRect(z, 0, 0.03, SC);   // 판 이음새
    sides(g, () => emblem(g, 5.2, 0.9, 0.55, null));
  }
  // ---------- 재료 (스킨마다 한 번) ----------
  const MATS = new Map();
  function mats(id) {
    const key = id && PLANE_SKINS[id] ? id : '';
    if (MATS.has(key)) return MATS.get(key);
    const S = PLANE_SKINS[key] || null, R = sr(key.length * 977 + 13);
    const body = cv(1024, 1024), bg = body.getContext('2d'), glow = S && S.glow ? cv(1024, 1024) : null, eg = glow && glow.getContext('2d');
    const paint = (g, e, zA, zB, phA, phL) => {
      for (const c of [g, e]) if (c) tf(c, c.canvas.width, c.canvas.height, zA, zB, phA, phL);
      if (e) { e.fillStyle = '#000'; e.fillRect(zA - 1, -SC, zB - zA + 2, SC * 3); }
      if (S) { baseFill(g, S, zA, zB); PAT[S.pat](g, S, e, sr(key.length * 131 + 7)); }
      else { baseFill(g, { top: '#8d959b', belly: '#7b838a' }, zA, zB); plain(g); }
      // 코 덮개
      g.fillStyle = S ? (S.pat === 'sakura' ? '#e9dde3' : '#0d0e12') : '#3a4046'; g.fillRect(14.35, -1, 2, SC + 2);
      windows(g, S, !!S && S.pat !== 'sakura');
    };
    paint(bg, eg, ZT, ZB, 0, TAU);
    const tail = cv(512, 512), tg = tail.getContext('2d'), tglow = glow ? cv(512, 512) : null;
    paint(tg, tglow && tglow.getContext('2d'), ZT, ZA, GAP / 2, TAU - GAP);
    // 날개·꼬리 판: 위 = 몸통 위 색 · 앞전 금속 띠 · 스킨 무늬는 띠와 점으로
    const wing = cv(256, 256), wg = wing.getContext('2d');
    wg.fillStyle = S ? S.top : '#8a9298'; wg.fillRect(0, 0, 256, 256);
    wg.fillStyle = S ? S.belly : '#7d858b'; wg.fillRect(128, 0, 128, 256);
    wg.fillStyle = '#c8ccd0'; wg.fillRect(118, 0, 20, 256);
    if (S) { wg.fillStyle = S.trim; wg.fillRect(70, 0, 6, 256); wg.fillRect(180, 0, 6, 256); if (S.pat === 'galaxy' || S.pat === 'aurora') { const R3 = sr(5); for (let i = 0; i < 300; i++) { wg.fillStyle = '#fff'; wg.fillRect(R3() * 256, R3() * 256, 1.5, 1.5); } } }
    else { wg.fillStyle = 'rgba(30,34,40,0.25)'; for (let y = 20; y < 256; y += 40) wg.fillRect(0, y, 118, 2); }
    const fin = cv(256, 256), fg = fin.getContext('2d');
    fg.fillStyle = S ? S.top : '#8a9298'; fg.fillRect(0, 0, 256, 256);
    if (S && S.pat === 'sakura') { const gr = fg.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, '#ff9cc0'); gr.addColorStop(1, '#ffe0ea'); fg.fillStyle = gr; fg.fillRect(0, 0, 256, 256); }
    if (S && S.pat === 'phoenix') { const gr = fg.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, S.belly); gr.addColorStop(1, S.top); fg.fillStyle = gr; fg.fillRect(0, 0, 256, 256); }
    fg.setTransform(128, 0, 0, -128, 64, 150);   // 앞뒤 길이 방향 → 가로, 높이 → 세로 (펼친 꼬리날개 한쪽 면)
    emblem(fg, 0, 0, 0.42, S); fg.setTransform(-128, 0, 0, -128, 192, 150); emblem(fg, 0, 0, 0.42, S); fg.setTransform(1, 0, 0, 1, 0, 0);
    fg.fillStyle = S ? S.trim : '#6d757b'; fg.fillRect(0, 236, 256, 8);
    const lipC = S ? S.lip : 0xd2d6da;
    const ph = (map, extra) => new THREE.MeshPhongMaterial(Object.assign({ map, shininess: S && (S.pat === 'royal' || S.pat === 'sakura') ? 90 : 40, specular: S && S.pat === 'royal' ? 0x6a5a3a : 0x2a2a2a }, extra || {}));
    const em = (c) => (c ? { emissive: 0xffffff, emissiveMap: T(c), emissiveIntensity: 0.9 } : null);
    const M = {
      S, body: ph(T(body), em(glow)), tail: ph(T(tail), em(tglow)), wing: ph(T(wing)), fin: ph(T(fin)),
      eng: new THREE.MeshPhongMaterial({ color: S ? S.eng : 0x7d858b, shininess: S && S.pat === 'royal' ? 110 : 50, specular: S && S.pat === 'royal' ? 0x8a7040 : 0x333333 }),
      lip: new THREE.MeshPhongMaterial({ color: lipC, shininess: 120, specular: 0x888888 }),
      dark: new THREE.MeshPhongMaterial({ color: 0x1b1e22, shininess: 20 }), inside: new THREE.MeshLambertMaterial({ color: 0x2c3034, side: THREE.BackSide }),
      fan: new THREE.MeshBasicMaterial({ map: T(fanCanvas()), transparent: true }),
    };
    MATS.set(key, M); return M;
  }
  function fanCanvas() {
    const c = cv(128, 128), g = c.getContext('2d'); g.fillStyle = '#16181b'; g.beginPath(); g.arc(64, 64, 63, 0, TAU); g.fill();
    g.strokeStyle = '#5a6068'; g.lineWidth = 5; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; g.beginPath(); g.moveTo(64 + Math.cos(a) * 14, 64 + Math.sin(a) * 14); g.quadraticCurveTo(64 + Math.cos(a + 0.35) * 40, 64 + Math.sin(a + 0.35) * 40, 64 + Math.cos(a + 0.5) * 62, 64 + Math.sin(a + 0.5) * 62); g.stroke(); }
    g.fillStyle = '#9aa0a8'; g.beginPath(); g.arc(64, 64, 13, 0, TAU); g.fill(); return c;
  }
  const glowTx = (() => { let t = null; return () => { if (t) return t; const c = cv(64, 64), g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,0.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return (t = T(c)); }; })();
  // ---------- 도형 ----------
  // 몸통 회전체: 점은 z(앞뒤) 오름차순 · UV 는 v = (z−zA)/(zB−zA) 로 다시 매김 (칠하기 좌표와 같게)
  function lathe(zA, zB, n, rf, phA, phL, seg) {
    const pts = []; for (let i = 0; i < n; i++) { const z = zA + (zB - zA) * i / (n - 1); pts.push(new THREE.Vector2(Math.max(0.001, rf(z)), z)); }
    const g = new THREE.LatheGeometry(pts, seg, phA, phL); g.rotateX(Math.PI / 2);
    const P = g.attributes.position, U = g.attributes.uv;
    for (let i = 0; i < P.count; i++) { const z = P.getZ(i); U.setY(i, (z - zA) / (zB - zA)); P.setY(i, P.getY(i) + up(z)); }
    g.computeVertexNormals(); return g;
  }
  // 날개꼴 (닫힌 뒷전 NACA 4자리 두께 분포) — 0: 뒷전 위 → 앞전 → 뒷전 아래
  const AF = (() => { const K = 10, o = []; const t = (x) => 5 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4); for (let i = K; i >= 0; i--) { const x = (1 - Math.cos(Math.PI * i / K)) / 2; o.push([x, t(x)]); } for (let i = 1; i <= K; i++) { const x = (1 - Math.cos(Math.PI * i / K)) / 2; o.push([x, -t(x)]); } return o; })();
  // 단면을 이어 붙인 판 (날개·꼬리): sec(f) → { o: [x,y,z] 앞전, c: 시위, th: 두께 비율, ax: 'y'(날개: 두께가 y) | 'x'(세로 꼬리: 두께가 x) } · 끝은 막음
  function loft(sec, m, flip) {
    const n = AF.length, pos = [], uv = [], idx = [];
    for (let j = 0; j <= m; j++) {
      const f = j / m, s = sec(f);
      for (let i = 0; i < n; i++) { const [x, t] = AF[i], d = t * s.th * s.c; if (s.ax === 'x') pos.push(s.o[0] + d, s.o[1], s.o[2] - x * s.c); else pos.push(s.o[0], s.o[1] + d, s.o[2] - x * s.c); uv.push(i / (n - 1), f); }
    }
    const q = (a, b, c) => (flip ? idx.push(a, c, b) : idx.push(a, b, c));
    for (let j = 0; j < m; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; q(a, b, c); q(c, b, d); }
    // 끝 막기: 끝 단면 가운데 점
    const e = m * n, s = sec(1), ci = pos.length / 3; pos.push(s.ax === 'x' ? s.o[0] : s.o[0], s.o[1], s.o[2] - s.c * 0.4); uv.push(0.5, 1);
    for (let i = 0; i < n - 1; i++) q(e + i, e + i + 1, ci);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
  const ell = (mat, x, y, z, sx, sy, sz) => { const m = mesh(new THREE.SphereGeometry(1, 16, 10), mat, x, y, z); m.scale.set(sx, sy, sz); return m; };
  // 날개 위치 (왼쪽 +x 기준)
  const WX0 = 1.3, WX1 = 19.2, wy = (x) => 2.02 - 0.85 * (x - WX0) / (WX1 - WX0), wle = (x) => 5.3 - (x - WX0) * 0.3, wc = (x) => 6.0 - 3.9 * (x - WX0) / (WX1 - WX0);
  // ---------- 조립 ----------
  function build(skinId) {
    const M = mats(skinId), g = new THREE.Group(), props = [], lights = [];
    g.add(mesh(lathe(ZA - 0.05, ZB, 64, rad, 0, TAU, 28), M.body));
    g.add(mesh(lathe(ZT, ZA, 22, rad, GAP / 2, TAU - GAP, 24), M.tail));
    g.add(mesh(lathe(ZT + 0.5, ZA + 0.6, 10, (z) => rad(z) - 0.06, 0, TAU, 16), M.inside));
    // 뒤 화물 문(경사로)을 내림 · 안쪽 붉은 등
    const rp = new THREE.Group(); rp.position.set(0, -R0 + 0.12, ZA - 0.2); rp.rotation.x = -0.32; g.add(rp);
    rp.add(mesh(new THREE.BoxGeometry(2 * R0 * Math.sin(GAP / 2) - 0.1, 0.16, 4.6).translate(0, 0, -2.3), M.dark));
    const red = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTx(), color: 0xff3a2a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 })); red.scale.setScalar(3.6); red.position.set(0, 0.2 + up(-12), -12); g.add(red);
    // 날개 뿌리 덮개 · 바퀴 덮개 · 안테나
    g.add(ell(M.eng, 0, 2.05, 2.2, 1.55, 0.62, 5.4));
    for (const s of [-1, 1]) g.add(ell(M.eng, s * 2.0, -1.45, 0.6, 0.82, 0.95, 5.2));
    g.add(mesh(new THREE.BoxGeometry(0.06, 0.5, 0.35), M.dark, 0, R0 + 0.22, 7.5)); g.add(mesh(new THREE.BoxGeometry(0.06, 0.4, 0.3), M.dark, 0, -R0 - 0.18, 5));
    // 날개 (+x 왼쪽 · −x 오른쪽) · 날개 끝 위로 꺾인 작은 날개 · 엔진 4개
    for (const s of [-1, 1]) {
      g.add(mesh(loft((f) => { const x = WX0 + (WX1 - WX0) * f; return { o: [s * x, wy(x), wle(x)], c: wc(x), th: 0.14 - 0.04 * f, ax: 'y' }; }, 8, s < 0), M.wing));
      g.add(mesh(loft((f) => ({ o: [s * (WX1 + 0.25 * f), wy(WX1) + 2.0 * f, wle(WX1) - 0.9 * f], c: wc(WX1) * (1 - 0.45 * f), th: 0.1, ax: 'x' }), 3, true), M.wing));
      for (const x of [7.0, 12.6]) {
        const zl = wle(x), cy = wy(x) - 1.3, zc = zl + 0.9, eng = new THREE.Group(); eng.position.set(s * x, cy, zc); g.add(eng);
        const pr = []; for (let i = 0; i <= 14; i++) { const u = i / 14, z = -2.3 + 4.6 * u; pr.push(new THREE.Vector2(0.7 + 0.3 * Math.pow(Math.sin(u * Math.PI / 2), 0.7), z)); }
        const nac = new THREE.LatheGeometry(pr, 20); nac.rotateX(Math.PI / 2); eng.add(mesh(nac, M.eng));
        eng.add(mesh(new THREE.TorusGeometry(0.9, 0.09, 8, 24), M.lip, 0, 0, 2.3));
        const fan = mesh(new THREE.CircleGeometry(0.86, 24), M.fan, 0, 0, 1.95); eng.add(fan); props.push(fan);
        eng.add(mesh(new THREE.ConeGeometry(0.26, 0.6, 14).rotateX(Math.PI / 2), M.lip, 0, 0, 2.2));
        eng.add(mesh(new THREE.ConeGeometry(0.42, 1.1, 14).rotateX(-Math.PI / 2), M.dark, 0, 0, -2.75));
        eng.add(mesh(new THREE.BoxGeometry(0.3, 1.0, 3.4).translate(0, 0.75, -0.2), M.eng));
        eng.userData.ex = new THREE.Vector3(s * x, cy, zc - 3.2); g.userData.engs = (g.userData.engs || []).concat([eng.userData.ex]);
        if (M.S && M.S.glow) { const ex = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTx(), color: M.S.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); ex.scale.setScalar(2.2); ex.position.set(0, 0, -3.3); eng.add(ex); }
      }
      // 항법등: 왼쪽 빨강 · 오른쪽 초록 · 끝마다 흰 번쩍임
      lights.push(light(g, s * (WX1 + 0.1), wy(WX1) + 0.05, wle(WX1) - 0.6, s > 0 ? 0xff2a2a : 0x2aff5a, 1.6, 0));
      lights.push(light(g, s * (WX1 + 0.1), wy(WX1) + 0.05, wle(WX1) - 1.6, 0xffffff, 2.6, s > 0 ? 1 : 2));
      g.userData.tips = (g.userData.tips || []).concat([new THREE.Vector3(s * (WX1 + 0.3), wy(WX1) + 2.0, wle(WX1) - 1.4)]);
    }
    // 세로 꼬리 · 위의 수평 꼬리(T자)
    const fy = up(-14.5) + rad(-14.5) - 0.5, fy2 = fy + 7.4;
    g.add(mesh(loft((f) => ({ o: [0, fy + (fy2 - fy) * f, -11.0 - 4.4 * f], c: 6.2 - 3.0 * f, th: 0.13, ax: 'x' }), 6, true), M.fin));
    for (const s of [-1, 1]) g.add(mesh(loft((f) => ({ o: [s * 6.6 * f, fy2 - 0.1 - 0.35 * f, -15.0 - 2.0 * f], c: 3.4 - 1.8 * f, th: 0.11, ax: 'y' }), 4, s < 0), M.wing));
    lights.push(light(g, 0, fy2 + 0.2, -17.6, 0xffffff, 2.4, 3)); lights.push(light(g, 0, R0 + 0.3, 3.5, 0xff2a2a, 2.0, 4)); lights.push(light(g, 0, -R0 - 0.5, 0.5, 0xff2a2a, 2.0, 5));
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    g.userData.props = props; g.userData.skin = skinId && PLANE_SKINS[skinId] ? skinId : null; g.userData.lights = lights;
    if (M.S && M.S.glow) { const b = g.children[0], mat = M.body; b.onBeforeRender = () => { mat.emissiveIntensity = 0.65 + 0.35 * Math.sin(performance.now() * 0.0024); }; }
    return g;
  }
  // 항법등: 계속 켜짐(kind 0) · 번쩍임(1·2 날개 끝 번갈아 · 3 꼬리) · 붉은 회전등(4·5)
  function light(g, x, y, z, col, size, kind) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTx(), color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.position.set(x, y, z); s.scale.setScalar(size); g.add(s);
    if (kind) s.onBeforeRender = () => { const t = performance.now() / 1000, ph = kind === 2 ? 0.12 : kind === 3 ? 0.24 : kind === 5 ? 0.6 : 0, u = (t * (kind >= 4 ? 1 : 0.9) + ph) % 1; s.material.opacity = kind >= 4 ? 0.25 + 0.75 * Math.pow(Math.max(0, Math.sin(u * TAU)), 6) : u < 0.06 ? 1 : 0.05; };
    return s;
  }
  // ---------- 비행 효과: 스킨 입자 (엔진 뒤 · 날개 끝) ----------
  const _v = new THREE.Vector3(), _w = new THREE.Vector3();
  function tick(m, dt, sc, k = 1) {
    const id = m.userData.skin, S = id && PLANE_SKINS[id]; if (!S || !sc || typeof GunSkin === 'undefined' || !GunSkin.fx) return;
    if (sc === G.scene && G.camera && G.camera.position.distanceTo(m.position) > 700) return;
    const P = GunSkin.fx.pool(sc), E = GunSkin.fx.emit; m.userData.acc = (m.userData.acc || 0) + dt * 60;
    const fwd = _w.set(0, 0, 1).applyQuaternion(m.quaternion), sp = m.userData.speed === undefined ? 38 : m.userData.speed;
    while (m.userData.acc >= 1) {
      m.userData.acc -= 1;
      const src = Math.random() < 0.6 ? m.userData.engs : m.userData.tips, p = src[(Math.random() * src.length) | 0];
      _v.copy(p); m.localToWorld(_v); const col = S.fx[(Math.random() * S.fx.length) | 0], j = () => (Math.random() - 0.5) * 1.2 * k;
      const v = -sp * 0.15 * k, pet = S.pat === 'sakura', em = S.pat === 'phoenix';
      E(P, _v, fwd.x * v + j(), (pet ? -0.6 : em ? 0.8 : 0) * k + j() * 0.5, fwd.z * v + j(), col, (pet ? 0.32 : S.pat === 'galaxy' ? 0.22 : 0.38) * k, pet ? 2.6 : 1.8, { drag: 0.6, grow: pet ? 0 : 1.2, sq: pet || S.pat === 'neon', g: pet ? -0.4 * k : 0 });
    }
  }
  return { build, mats, tick, R0, GAP };
})();
// 경기 수송기 스킨: 사람들(cfg.humans 순서)이 장착한 스킨 중 가장 비싼 것 · 같으면 앞 사람 — 모든 기기가 같은 목록이라 같은 결과
const PlaneSkin = {
  pick(humans) { let best = null, by = null; for (const h of humans || []) { const id = h && h.look && h.look.pl; if (id && PLANE_SKINS[id] && (!best || PLANE_SKINS[id].price > PLANE_SKINS[best].price)) { best = id; by = h.name; } } return best ? { id: best, by } : null; },
};
