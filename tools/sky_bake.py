# tools/sky_bake.py — 하늘 사진(HDR) 을 게임용 WebP 로 굽기 (v44.3)
#  쓰는 법: py -X utf8 tools/sky_bake.py <HDR 폴더> assets/sky [day dusk …]
#  원본: Poly Haven 의 CC0 「pure sky」 HDRI (4K .hdr) — 이름은 아래 SKY · 원본 파일은 저장소에 싣지 않는다 (assets/sky/README.md)
#  · 지평선 위(0~90°)만 잘라 4096×1024 등장방형으로 · 해가 가로 가운데(u=0.5)에 오게 돌림 → 게임이 햇빛 방향에 맞춰 돌려 씀 (02_sky.js)
#  · 밝기 범위를 필름처럼 눌러(1-exp) 모니터 색으로 · 해 높이 · 지평선 색을 재서 출력 → 02_sky.js 의 SKIES 에 적는다
#  이미지 라이브러리 없이 설치된 Chrome 으로 처리 (playwright · channel=chrome)
import sys, os, json, base64, threading, functools, http.server
from playwright.sync_api import sync_playwright
SKY = {
  'day':  { 'src': 'kloofendal_48d_partly_cloudy_puresky', 'key': 0.40, 'sat': 1.10, 'q': 0.92 },
  'dusk': { 'src': 'kloppenheim_06_puresky', 'key': 0.25, 'sat': 1.22, 'q': 0.92, 'warm': [1.5, 0.93, 0.56] },   # warm: 지평선 · 해 쪽으로 갈수록 곱하는 색 (게임의 노을 분위기)
  # v46 「첫 해돋이」: 같은 자리에서 차례로 찍은 밤 → 새벽 → 해돋이 (02_sky.js SKIES · 08_dawn.js 가 섞음)
  #  night: 도시 불빛 · 달빛 번짐(넓게 퍼진 빛)을 빼고 별과 은하수만 남겨 남색 바탕에 얹음 [은하수 밝기, 천장 색, 지평선 색]
  'night':   { 'src': 'qwantani_night_puresky', 'key': 0.2, 'sat': 1.5, 'q': 0.82, 'night': [1.0, [0.030, 0.052, 0.125], [0.092, 0.150, 0.262]] },
  'dawn':    { 'src': 'qwantani_dawn_puresky', 'key': 0.17, 'sat': 1.75, 'q': 0.93, 'warm': [1.5, 0.92, 0.86] },
  'sunrise': { 'src': 'qwantani_sunrise_puresky', 'key': 0.27, 'sat': 1.5, 'q': 0.93, 'warm': [1.5, 1.0, 0.72] },
}
JS = r"""async ([url, O]) => {
  const buf = new Uint8Array(await (await fetch(url)).arrayBuffer()); let p = 0;
  const line = () => { let s = ''; while (buf[p] !== 10) s += String.fromCharCode(buf[p++]); p++; return s; };
  while (line() !== '') {} const m = /-Y (\d+) \+X (\d+)/.exec(line()), H = +m[1], W = +m[2], HH = H / 2, F = new Float32Array(W * HH * 3), row = new Uint8Array(W * 4);
  for (let y = 0; y < HH; y++) {   // 위쪽 절반만 (RGBE · 새 RLE)
    p += 4; for (let c = 0; c < 4; c++) { let x = 0; while (x < W) { let n = buf[p++]; if (n > 128) { n -= 128; const v = buf[p++]; while (n--) row[c * W + x++] = v; } else while (n--) row[c * W + x++] = buf[p++]; } }
    for (let x = 0; x < W; x++) { const e = Math.pow(2, row[3 * W + x] - 136), i = (y * W + x) * 3; F[i] = row[x] * e; F[i + 1] = row[W + x] * e; F[i + 2] = row[2 * W + x] * e; }
  }
  const L = (i) => F[i] * 0.2126 + F[i + 1] * 0.7152 + F[i + 2] * 0.0722;
  // 해: 가장 밝은 곳 둘레의 무게 중심
  let mx = 0; for (let i = 0; i < F.length; i += 3) mx = Math.max(mx, L(i));
  let sx = 0, cx = 0, sy = 0, sw = 0; for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) { const l = L((y * W + x) * 3); if (l > mx * 0.35) { const a = x / W * 2 * Math.PI; sx += Math.sin(a) * l; cx += Math.cos(a) * l; sy += y * l; sw += l; } }
  const su = ((Math.atan2(sx, cx) / (2 * Math.PI)) % 1 + 1) % 1, sunEl = 90 - (sy / sw + 0.5) / HH * 90;
  // 노출: 해를 뺀 하늘 밝기의 기하 평균(cos 가중)을 key 로
  let la = 0, lw = 0; for (let y = 0; y < HH; y += 4) { const w = Math.cos((0.5 - (y + 0.5) / H) * Math.PI); for (let x = 0; x < W; x += 4) { const l = Math.min(L((y * W + x) * 3), mx * 0.02 + 4); la += Math.log(l + 1e-4) * w; lw += w; } }
  // 밤: 72×18 칸으로 뭉갠 밝기(번짐)를 낮은 하늘에서는 거의 다, 높은 하늘에서는 반쯤 뺀다
  if (O.night) {
    const BW = 72, BH = 18, B = new Float32Array(BW * BH * 3), q = new Float32Array(3); for (let j = 0; j < BH; j++) for (let i = 0; i < BW; i++) { const v = [[], [], []]; for (let y = Math.floor(j * HH / BH); y < (j + 1) * HH / BH; y += 3) for (let x = Math.floor(i * W / BW); x < (i + 1) * W / BW; x += 3) for (let c = 0; c < 3; c++) v[c].push(F[(y * W + x) * 3 + c]); for (let c = 0; c < 3; c++) { v[c].sort((a, b) => a - b); B[(j * BW + i) * 3 + c] = v[c][v[c].length >> 1]; } }
    let m = 0; for (let j = 2; j < 9; j++) for (let i = 0; i < BW; i++) m += B[(j * BW + i) * 3 + 1]; m /= 7 * BW;
    for (let y = 0; y < HH; y++) { const fy = Math.min(BH - 1.001, Math.max(0, y / HH * BH - 0.5)), j = fy | 0, ty = fy - j, el = 1 - y / HH, k = 0.97 - 0.32 * Math.min(1, Math.max(0, (el - 0.25) / 0.35));
      for (let x = 0; x < W; x++) { const fx = x / W * BW - 0.5, i0 = Math.floor(fx), tx = fx - i0, a = (i0 + BW) % BW, b = (a + 1) % BW, o = (y * W + x) * 3;
        for (let c = 0; c < 3; c++) q[c] = (B[(j * BW + a) * 3 + c] * (1 - tx) + B[(j * BW + b) * 3 + c] * tx) * (1 - ty) + (B[((j + 1) * BW + a) * 3 + c] * (1 - tx) + B[((j + 1) * BW + b) * 3 + c] * tx) * ty;
        for (let c = 0; c < 3; c++) F[o + c] = Math.max(0, F[o + c] - q[c] * k) / m; } }
  }
  const E = -Math.log(1 - O.key) / Math.exp(la / lw), s = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055), sh = Math.round(su * W - W / 2);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = HH; const g = cv.getContext('2d'), im = g.createImageData(W, HH), D = im.data, hz = [0, 0, 0, 0], ze = [0, 0, 0, 0];
  for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + ((x + sh) % W + W) % W) * 3, o = (y * W + x) * 4, k = O.warm ? Math.pow(Math.max(0, (y + 0.5) / HH - 0.15) / 0.85, 1.6) * (0.68 + 0.32 * Math.cos((x / W - 0.5) * 2 * Math.PI)) : 0, wm = O.warm || [1, 1, 1];
    let r = 1 - Math.exp(-F[i] * E * (1 + (wm[0] - 1) * k)), q = 1 - Math.exp(-F[i + 1] * E * (1 + (wm[1] - 1) * k)), b = 1 - Math.exp(-F[i + 2] * E * (1 + (wm[2] - 1) * k));
    const l = r * 0.2126 + q * 0.7152 + b * 0.0722; r = s(Math.min(1, Math.max(0, l + (r - l) * O.sat))); q = s(Math.min(1, Math.max(0, l + (q - l) * O.sat))); b = s(Math.min(1, Math.max(0, l + (b - l) * O.sat)));
    if (O.night) { const i = (y * W + x) * 3, h = Math.pow((y + 0.5) / HH, 1.7), N = O.night, lo = Math.min(1, Math.max(0, (1 - y / HH - 0.05) / 0.28)), fd = lo * lo * (3 - 2 * lo), f = (c) => (1 - Math.exp(-F[i + c] * N[0] * 0.5)) * fd, l = f(0) * 0.3 + f(1) * 0.5 + f(2) * 0.2, cu = (c, t) => Math.min(1, s(N[1][c] * N[1][c] * 2.2 * (1 - h) + N[2][c] * N[2][c] * 2.2 * h) + Math.pow(Math.max(0, l + (f(c) - l) * O.sat - 0.1), 0.9) * t); r = cu(0, 0.86); q = cu(1, 0.94); b = cu(2, 1.12); b = Math.min(1, b); }
    D[o] = r * 255 + 0.5; D[o + 1] = q * 255 + 0.5; D[o + 2] = b * 255 + 0.5; D[o + 3] = 255;
    const el = 90 - (y + 0.5) / HH * 90, T = el < 4 ? hz : el > 60 ? ze : null; if (T) { T[0] += r; T[1] += q; T[2] += b; T[3]++; }
  }
  g.putImageData(im, 0, 0); const hex = (T) => '0x' + [0, 1, 2].map((k) => Math.round(T[k] / T[3] * 255).toString(16).padStart(2, '0')).join('');
  return { size: [W, HH], sunEl: +sunEl.toFixed(1), horizon: hex(hz), zenith: hex(ze), url: cv.toDataURL('image/webp', O.q), small: (() => { const c = document.createElement('canvas'); c.width = W / 2; c.height = HH / 2; const q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(cv, 0, 0, W / 2, HH / 2); return c.toDataURL('image/webp', 0.88); })(), prev: (() => { const c = document.createElement('canvas'); c.width = 1600; c.height = 400; c.getContext('2d').drawImage(cv, 0, 0, 1600, 400); return c.toDataURL('image/jpeg', 0.9); })() };
}"""
def main():
    src, out = sys.argv[1], sys.argv[2]; names = sys.argv[3:] or list(SKY); os.makedirs(out, exist_ok=True)
    H = functools.partial(type('Q', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None}), directory=src)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start(); base = f'http://127.0.0.1:{srv.server_address[1]}/'
    open(os.path.join(src, 'blank.html'), 'w').write('<!doctype html>')
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome'); pg = b.new_page(); pg.goto(base + 'blank.html')
        for n in names:
            O = SKY[n]; r = pg.evaluate(JS, [base + O['src'] + '.hdr', O]); d = base64.b64decode(r.pop('url').split(',')[1]); prev = base64.b64decode(r.pop('prev').split(',')[1])
            open(os.path.join(out, n + '.webp'), 'wb').write(d); r['KB'] = round(len(d) / 1024)
            s = base64.b64decode(r.pop('small').split(',')[1]); open(os.path.join(out, n + '_s.webp'), 'wb').write(s); r['smallKB'] = round(len(s) / 1024)   # 품질 「낮음」 · 데이터 절약
            if os.environ.get('SKY_PREV'): open(os.path.join(os.environ['SKY_PREV'], 'prev_' + n + '.jpg'), 'wb').write(prev)
            print(n, O['src'], json.dumps(r))
        b.close()
if __name__ == '__main__': main()
