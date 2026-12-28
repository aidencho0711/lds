// ============================================================
// 02_world_step.js — 발밑이 무엇인지 (v45.2 · 소리는 01_audio_step.js)
//  · 상자 · 경사로 위면 그 재질(만들 때의 무늬 · 색 → mt), 아니면 땅의 표면 번호 · 사진 무늬가 그린 물웅덩이 · 바다와 강의 얕은 물 · 훈련장 마을 길의 바닥 판
//  · 사진 무늬를 끈 기기에서도 같은 소리 (물웅덩이만 그때는 없음 — 보이지 않으니까)
// ============================================================
let STEP_PAT = null;   // 집 무늬 → 소리
// 상자의 소리: 무늬가 있으면 무늬로, 없으면 색으로 (갈색 = 나무 · 초록 = 풀 · 선명한 색 = 칠한 쇠 · 나머지 = 콘크리트)
function stepMat(pat, color) {
  if (pat) {
    if (!STEP_PAT) { STEP_PAT = new Map(); const A = { brick: 'stone', stucco: 'concrete', stone: 'stone', log: 'wood', plank: 'wood', siding: 'wood', concrete: 'concrete', tile: 'tile', shingle: 'tile', slate: 'tile', thatch: 'leaf', metal: 'metal', floor: 'wood', ice: 'ice', snow: 'snow' }; for (const k in A) { if (HTX.P[k]) STEP_PAT.set(HTX.P[k], A[k]); } const B = { brick: 'stone', plaster: 'concrete', stone: 'stone', plank: 'wood', concrete: 'concrete', floor: 'wood', tile: 'tile', metal: 'metal', grass: 'grass', mud: 'dirt', asphalt: 'asphalt', gravel: 'gravel', pave: 'stone', sand: 'sand', snow: 'snow', rock: 'stone', forest: 'leaf', thatch: 'leaf', slate: 'tile', siding: 'wood', log: 'wood' }; STEP_PAT.names = B; for (const k in B) if (Photo.P[k]) STEP_PAT.set(Photo.P[k], B[k]); }
    const m = STEP_PAT.get(pat) || STEP_PAT.names[pat.nm]; if (m) return m;
  }
  if (typeof color !== 'number') return 'concrete';
  const r = (color >> 16 & 255) / 255, g = (color >> 8 & 255) / 255, b = (color & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), st = (mx - mn) / Math.max(mx, 0.01);
  if (g > r * 1.15 && b < g * 0.72) return st > 0.3 ? 'grass' : 'metal';
  if (r > b * 1.3 && g > r * 0.5 && g < r * 0.92 && st < 0.72 && mx < 0.78) return 'wood';
  return st > 0.42 ? 'metal' : 'concrete';
}
const STEP_KIND = { rock: 'stone', tree: 'wood', fence: 'wood', tower: 'metal', door: 'wood' };
const STEP_SURF = ['grass', 'dirt', 'stone', 'sand', 'asphalt', 'stone', 'leaf', 'leaf', 'leaf', 'puddle', 'mud', 'dirt'], STEP_SNOW = { 0: 'snow', 3: 'gravel', 6: 'snow', 7: 'snow', 8: 'snow', 9: 'ice' };
function stepGround(x, z, h) {
  const w = W, s = surfaceAt(x, z), M = MAPS[w.mapId] || {};
  if (h < WATER_Y - 0.12) return 'water'; if (h < WATER_Y - 0.01) return 'puddle';
  if (w.photo && w.photo.spec) { const q = w.photo.spec; if (x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1) { const v = q.at(x, z); if (v.e > 0.5) { if (v.w > 0.6) return 'puddle'; if (v.a > 0.5) return 'asphalt'; if (v.p > 0.5) return 'stone'; if (v.g > 0.45) return 'gravel'; if (v.m > 0.5) return 'dirt'; return 'grass'; } } }
  if (M.derby) return M.layout === 'icelake' ? (s === 5 ? 'ice' : 'snow') : M.layout === 'quarry' ? 'gravel' : 'dirt';
  if (PhotoMap.puddle(x, z) > 0.55) return 'puddle';
  if ((w.xmas || w.snowy) && STEP_SNOW[s]) return STEP_SNOW[s];
  if (w.v2 === 'kalden' && h > 86 && s !== 4) return 'snow';   // 이글피크 꼭대기 (02_world_kd.js 의 눈 경계 80 ~ 92m)
  if (s === 4 && w.roadDist && !w.isArena && !w.isTraining && w.roadDist(x, z) > 4.1) return 'gravel';   // 갓길
  if (s === 5 && PhotoMap.hardAt(w, x, z)) return 'concrete';
  return STEP_SURF[s] || 'grass';
}
// (x, z) 에서 발 높이 y 로 서 있을 때 밟은 것
function stepFloor(x, z, y) {
  const h = heightAt(x, z), c = cellIndex(x, z), top = y + 0.12; let g = h + 0.03, m = null;
  for (const b of W.grid[c]) if (b.y1 > g && b.y1 <= top && x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1) { g = b.y1; m = b.mt || STEP_KIND[b.kind] || 'concrete'; }
  for (const r of W.rgrid[c]) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) { const v = rampYAt(r, x, z); if (v > g - 0.02 && v <= top) { g = v; m = r.mt || 'concrete'; } }
  return m || stepGround(x, z, h);
}
