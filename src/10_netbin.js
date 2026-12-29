// ============================================================
// 10_netbin.js — 초대 방(최대 30명) 경기의 상태 묶음을 글자(JSON) 대신 숫자 바이트로 (v45.5)
//  예전 묶음(10_net.js encChar·encVeh 배열의 JSON)은 사람 하나에 약 100글자 · 차 한 대에 110글자 — 30명이면 방장이 초당 1.3MB(난투전) · 2.2MB(차량 난투)를 보내야 했다
//  → 같은 배열을 사람 11~19바이트 · 차 30바이트로 줄인다. 푼 결과는 encChar·encVeh 와 같은 모양의 배열이라 받는 쪽(applyChar·applyVeh)은 그대로 쓴다
//   · 드물게 바뀌는 칸(든 무기와 부착물 · 방어구 · 처치 수)은 바뀐 뒤 0.5초 동안과 1초마다만 — 그 밖에는 받는 쪽이 마지막 값을 채운다
//   · 차에 탄 사람은 자리를 차에서 알 수 있으므로 자리 칸을 뺀다 (드물게 바뀌는 칸을 보낼 때만 같이)
//   · 보이기만 하는 사건(총 쏘기 'shot' · 휘두르기 'pu')도 이 묶음에 — 하나 빠져도 되는 것이라 순서 · 재전송이 없는 채널로
//  무기 · 아이템은 ITEMS 표의 차례 번호로 (같은 NET_VER 이면 표가 같다)
//  한 묶음: 0xB1 · t(4) · 머리표(1) [경기 시각 · 수송기 · 스타트 섬 · 관전 번호] · 사람 수 · 사람… · 차 수 · 차… · 보이기 사건 수 · 사건…
// ============================================================
const NetBin = (() => {
  const MAGIC = 0xb1, PER = 20;   // PER: 드문 칸을 다시 보내는 틱 간격 (초당 20틱 → 1초)
  let KEYS = null, IDX = null;
  const keys = () => { if (!KEYS) { KEYS = Object.keys(ITEMS); IDX = new Map(KEYS.map((k, i) => [k, i + 1])); } return KEYS; };
  const idxOf = (id) => { keys(); return (id && IDX.get(id)) || 0; }, keyOf = (i) => (i > 0 && i <= keys().length ? KEYS[i - 1] : '');
  const WB = new ArrayBuffer(4096), W = new DataView(WB), WU = new Uint8Array(WB); let o = 0;
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v || 0);
  const u8 = (v) => { W.setUint8(o, v & 255); o++; }, u16 = (v) => { W.setUint16(o, cl(Math.round(v), 0, 65535)); o += 2; }, i16 = (v) => { W.setInt16(o, cl(Math.round(v), -32768, 32767)); o += 2; }, i8 = (v) => { W.setInt8(o, cl(Math.round(v), -128, 127)); o++; };
  const i24 = (v) => { const n = cl(Math.round(v), -8388608, 8388607) + 8388608; W.setUint8(o, n >> 16); W.setUint16(o + 1, n & 65535); o += 3; };
  const ang = (v) => u16((((v / TAU) % 1) + 1) % 1 * 65535.999 - 0.5);   // 0~2π
  const age = (ms) => u8(cl(Math.round(ms / 4), 0, 255));
  const pos = (x, y, z) => { i24(x * 256); i24(z * 256); i16(y * 50); };   // x·z 4mm · y 2cm (±655m)
  // ---------- 보내기: 사람 · 차 (한 틱에 한 번 만들어 받는 사람마다 이어 붙인다) ----------
  // o1: 캐릭터 객체(드문 칸이 언제 바뀌었는지 적어 둠) · a: encChar 배열 · ms: 받은 지 지난 시간(남의 것) · tn: 틱 번호
  function char(o1, a, ms, tn) {
    const xk = a[8] + '|' + a[9] + '|' + a[14] + '|' + a[15] + '|' + a[12] + '|' + a[10] + '|' + a[11];
    if (o1._xk !== xk) { o1._xk = xk; o1._xt = tn; }
    const ext = tn - o1._xt < 10 || (tn + a[0]) % PER === 0, veh = a[10] >= 0, hx = !!a[13], md = a.length > 17, ag = ms >= 2;
    o = 0; u8(a[0]); u8((ext ? 1 : 0) | (veh ? 2 : 0) | (ag ? 4 : 0) | (md ? 8 : 0) | (hx ? 16 : 0));
    const f = a[6]; u8(f >> 16); u16(f & 65535); u8(a[12]); u8(Math.min(255, Math.ceil(a[7]))); ang(a[4]); i8(a[5] * 80);
    if (veh) { u16(a[10]); u8(a[11]); }
    if (!veh || ext) pos(a[1], a[2], a[3]);
    if (ag) age(ms);
    if (hx) u16(idxOf(a[13]));
    if (md) { i16(a[16] * 5000); i16(a[17] * 5000); }
    if (ext) {
      u16(a[14] || 0); u16(a[15] || 0); u16(a[9] || 0);
      const w = a[8] || ''; if (!w) u8(0); else if (w.startsWith('m.')) { u8(1); u16(idxOf(w.slice(2))); } else { const p = w.split('.'); u8(p.length + 1); for (const k of p) u16(idxOf(k)); }
    }
    return WU.slice(0, o);
  }
  function veh(a, ms) {
    const ag = ms >= 2, ln = Math.abs(a[7]) > 0.0005; o = 0;
    u16(a[0]); u8((a[14] & 31) | (ag ? 32 : 0) | (ln ? 64 : 0)); pos(a[1], a[2], a[3]); ang(a[4]); i16(a[5] * 10000); i16(a[6] * 10000); if (ln) i16(a[7] * 10000);
    i16(a[8] * 100); i16(a[9] * 100); i16(a[10] * 100); i16(a[11] * 100); i8(a[12] * 100); u16(a[13]); i8(a[15] * 100); if (ag) age(ms);
    return WU.slice(0, o);
  }
  // 보이기 사건: shot { c, o, d, w } · pu { c, s, w }
  function fx(e) {
    o = 0;
    if (e.k === 'shot') { u8(1); u8(e.c); u16(idxOf(e.w)); pos(e.o[0], e.o[1], e.o[2]); i16(e.d[0] * 32000); i16(e.d[1] * 32000); i16(e.d[2] * 32000); }
    else { u8(2); u8(e.c); u8(e.s > 0 ? 1 : 0); u16(idxOf(e.w)); }
    return WU.slice(0, o);
  }
  // 묶음: C 사람 · V 차 · F 보이기 사건 (바이트 조각 목록)
  function pack(t, w, f, C, V, F) {
    o = 0; u8(MAGIC); W.setUint32(o, t >>> 0); o += 4;
    const h = (w ? 1 : 0) | (w && w.pt !== undefined ? 2 : 0) | (w && w.isl !== undefined ? 4 : 0) | (f !== undefined ? 8 : 0);
    u8(h); if (w) { W.setFloat32(o, w.t); o += 4; if (h & 2) { W.setFloat32(o, w.pt); o += 4; } if (h & 4) { W.setFloat32(o, w.isl); o += 4; } } if (h & 8) i16(f);
    for (const L of [C, V, F]) { u8(L.length); for (const b of L) { WU.set(b, o); o += b.length; } }
    return WB.slice(0, o);
  }
  // ---------- 받기 → { t, w, f, s, o, v, q, e } (10_net.js recv 가 JSON 묶음과 똑같이 다룬다) ----------
  // M: 이 경기의 마지막 드문 칸 · 자리 (번호 → { x: [무기, 방어구, 처치, 기절], p: [x, y, z] })
  function unpack(buf, M) {
    const D = new DataView(buf), n = D.byteLength; let i = 0;
    const need = (k) => { if (i + k > n) throw new RangeError('짧은 묶음'); };
    const g8 = () => { need(1); return D.getUint8(i++); }, g16 = () => { need(2); i += 2; return D.getUint16(i - 2); }, s16 = () => { need(2); i += 2; return D.getInt16(i - 2); }, s8 = () => { need(1); return D.getInt8(i++); };
    const s24 = () => { need(3); i += 3; return ((D.getUint8(i - 3) << 16) | D.getUint16(i - 2)) - 8388608; }, gp = () => { const x = s24() / 256, z = s24() / 256; return [x, s16() / 50, z]; }, ga = () => { const a = g16() / 65536 * TAU; return a > Math.PI ? a - TAU : a; }, f32 = () => { need(4); i += 4; return D.getFloat32(i - 4); };
    if (g8() !== MAGIC) return null;
    need(4); const m = { t: D.getUint32(1), s: [], v: [], o: [], q: [], e: [] }; i = 5;
    const h = g8(); if (h & 1) { m.w = { t: f32() }; if (h & 2) m.w.pt = f32(); if (h & 4) m.w.isl = f32(); } if (h & 8) m.f = s16();
    for (let k = g8(); k > 0; k--) {
      const id = g8(), r = g8(), fl = (g8() << 16) | g16(), life = g8(), hp = g8(), yaw = ga(), pt = s8() / 80, L = M.get(id) || {};
      let vn = -1, st = 0, p = null, x = 0, az = 0, el = 0; if (r & 2) { vn = g16(); st = g8(); }
      if (!(r & 2) || (r & 1)) p = gp();
      if (r & 4) m.o.push(id, g8() * 4); if (r & 16) x = keyOf(g16()) || 0; if (r & 8) { az = s16() / 5000; el = s16() / 5000; }
      if (r & 1) { const ki = g16(), kn = g16(), gk = g16(), c = g8(); let wk = ''; if (c === 1) { const w = keyOf(g16()); wk = w ? 'm.' + w : ''; } else if (c > 1) { const a = []; for (let j = 1; j < c; j++) a.push(keyOf(g16())); wk = a.join('.'); } L.x = [wk, gk, ki, kn]; }
      if (p) L.p = p; M.set(id, L);
      const X = L.x || ['', 0, 0, 0], P = L.p; if (!P) continue;   // 자리를 아직 모름 (차에 탄 사람의 첫 묶음) — 1초 안에 온다
      const a = [id, P[0], P[1], P[2], yaw, pt, fl, hp, X[0], X[1], vn, st, life, x, X[2], X[3]]; if (r & 8) a.push(az, el); m.s.push(a);
    }
    for (let k = g8(); k > 0; k--) {
      const nid = g16(), fl = g8(), p = gp(), yaw = ga(), pi = s16() / 10000, ro = s16() / 10000, ln = fl & 64 ? s16() / 10000 : 0, vx = s16() / 100, vy = s16() / 100, vz = s16() / 100, f = s16() / 100, sr = s8() / 100, hp = g16(), th = s8() / 100;
      if (fl & 32) m.q.push(nid, g8() * 4);
      m.v.push([nid, p[0], p[1], p[2], yaw, pi, ro, ln, vx, vy, vz, f, sr, hp, fl & 31, th]);
    }
    for (let k = g8(); k > 0; k--) {
      const ty = g8(), c = g8();
      if (ty === 1) { const w = keyOf(g16()), P = gp(), d = [s16() / 32000, s16() / 32000, s16() / 32000]; m.e.push({ k: 'shot', c, o: P, d, w }); }
      else if (ty === 2) { const s = g8() ? 1 : -1, w = keyOf(g16()); m.e.push({ k: 'pu', c, s, w: w || undefined }); }
      else return null;
    }
    if (!m.v.length) { m.v = undefined; m.q = undefined; } if (!m.e.length) m.e = undefined;
    return m;
  }
  return { char, veh, fx, pack, unpack };
})();
