# tools/photo_bake.py — 벽 · 땅 사진 재질을 게임용 WebP 로 굽기 (v44.3 훈련장 「사진 무늬 구역」 · v45.2 모든 맵)
#  쓰는 법: py -X utf8 tools/photo_bake.py <원본 폴더> assets/photo [이름 …]   (이름을 주면 그것만 — 나머지 파일의 해시를 바꾸지 않게)
#  원본: Poly Haven 의 CC0 재질 1K jpg — <이름>__Diffuse · nor_gl · Rough · AO · Displacement .jpg (저장소에 싣지 않음 · 목록은 assets/photo/README.md)
#  재질마다 두 장:
#   · <이름>_c.webp  색 1024 (틈의 그늘 AO 를 곱해 둠)
#   · <이름>_n.webp  회색 1024 한 장에 512 칸 넷 — 왼위 법선 x · 오른위 법선 y · 왼아래 거칠기 · 오른아래 높이 (색 압축이 법선을 뭉개지 않게 밝기로만)
#  이미지 라이브러리 없이 설치된 Chrome 으로 처리 (playwright · channel=chrome)
import sys, os, json, base64, threading, functools, http.server
from playwright.sync_api import sync_playwright
MATS = {  # 게임 이름: (원본, AO 세기)
  'brick': ('red_brick', 0.7), 'plaster': ('plastered_wall_04', 0.5), 'stone': ('stone_wall', 0.75), 'plank': ('weathered_brown_planks', 0.6), 'concrete': ('concrete_wall_008', 0.5),
  'floor': ('wood_floor', 0.5), 'tile': ('ceramic_roof_01', 0.7), 'metal': ('corrugated_iron_02', 0.5), 'grass': ('leafy_grass', 0.7), 'mud': ('brown_mud_leaves_01', 0.7),
  'asphalt': ('asphalt_02', 0.5), 'gravel': ('gravel_floor_02', 0.7), 'pave': ('cobblestone_floor_08', 0.7),
  'sand': ('aerial_beach_01', 0.5), 'snow': ('snow_02', 0.5), 'rock': ('rock_face_03', 0.8), 'forest': ('forrest_ground_01', 0.7), 'thatch': ('thatch_roof_angled', 0.7), 'slate': ('grey_roof_tiles_02', 0.6), 'siding': ('wood_planks_grey', 0.6),   # v45.2
}
JS = """async ([src, ao]) => {
  const im = async (k) => { const i = new Image(); i.src = src + '__' + k + '.jpg'; try { await i.decode(); return i; } catch (e) { return null; } };
  const [C, N, R, A, H] = await Promise.all(['Diffuse', 'nor_gl', 'Rough', 'AO', 'Displacement'].map(im)); if (!C || !N || !R) throw new Error('원본 없음 ' + src);
  const px = (i, s) => { const c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, s, s); return g.getImageData(0, 0, s, s); };
  const out = (d, s, q) => { const c = document.createElement('canvas'); c.width = c.height = s; c.getContext('2d').putImageData(d, 0, 0); return c.toDataURL('image/webp', q); };
  const c = px(C, 1024), a = A ? px(A, 1024).data : null, m = [0, 0, 0];
  for (let i = 0; i < c.data.length; i += 4) { const k = a ? 1 - ao * (1 - a[i] / 255) : 1; for (let j = 0; j < 3; j++) { c.data[i + j] *= k; m[j] += c.data[i + j]; } }
  const n = px(N, 512).data, r = px(R, 512).data, h = H ? px(H, 512).data : null, q = new ImageData(1024, 1024), D = q.data;
  let h0 = 255, h1 = 0; if (h) for (let i = 0; i < h.length; i += 4) { if (h[i] < h0) h0 = h[i]; if (h[i] > h1) h1 = h[i]; }
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const i = (y * 512 + x) * 4, put = (X, Y, v) => { const o = (Y * 1024 + X) * 4; D[o] = D[o + 1] = D[o + 2] = v; D[o + 3] = 255; };
    put(x, y, n[i]); put(x + 512, y, n[i + 1]); put(x, y + 512, r[i]); put(x + 512, y + 512, h ? (h[i] - h0) / Math.max(1, h1 - h0) * 255 : 128); }
  return { c: out(c, 1024, 0.72), n: out(q, 1024, 0.78), mean: m.map((v) => Math.round(v / (1024 * 1024))) };
}"""
def main():
    src, dst, only = sys.argv[1], sys.argv[2], sys.argv[3:]; os.makedirs(dst, exist_ok=True); tot = 0
    H = functools.partial(type('Q', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None}), directory=src)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start(); base = f'http://127.0.0.1:{srv.server_address[1]}/'
    open(os.path.join(src, 'blank.html'), 'w').write('<!doctype html>')
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome'); pg = b.new_page(); pg.goto(base + 'blank.html')
        for k, (s, ao) in MATS.items():
            if only and k not in only: continue
            r = pg.evaluate(JS, [base + s, ao]); kb = []
            for e in 'cn':
                d = base64.b64decode(r[e].split(',')[1]); open(os.path.join(dst, f'{k}_{e}.webp'), 'wb').write(d); kb.append(round(len(d) / 1024)); tot += len(d)
            print(k, s, 'KB', kb, 'mean', r['mean'], flush=True)
        b.close()
    print('합 %.2f MB' % (tot / 1048576))
if __name__ == '__main__': main()
