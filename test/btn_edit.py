# v41.9 모바일 버튼 편집: 눌러서 「삭제 · 복사」 · 끌어서 옮기기 · 「추가」로 되살리기 · 저장/새로 고침 · 경기에서 복사본 사격·조준·점프 · 초기화 · 조이스틱 삭제 확인 · PC 영향 없음
#  py -X utf8 test/btn_edit.py <출력폴더>     (LD_ROOT = 저장소 폴더 · 기본 D:/조용민/projects/Lds)
import sys, os, json, threading, functools, http.server
from playwright.sync_api import sync_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp'
ROOT = os.environ.get('LD_ROOT', 'D:/조용민/projects/Lds')
W, H = 915, 412   # 갤럭시 S26 Ultra 가로 (CSS px)
THREE = open('D:/조용민/projects/Lds/node_modules/three/build/three.min.js', 'rb').read()
def route(r):
    u = r.request.url
    if 'three' in u and 'cdnjs' in u: return r.fulfill(body=THREE, content_type='application/javascript')
    if 'fonts.g' in u or 'supabase' in u: return r.abort()
    return r.continue_()
fails = []
def check(name, ok, info=''):
    print(('OK  ' if ok else 'FAIL') + ' ' + name + (' · ' + str(info) if info != '' else ''))
    if not ok: fails.append(name)
SETTINGS = {'map': 'kalden', 'bots': 4, 'difficulty': 'easy', 'queue': 'normal', 'squad': 'solo', 'view': 'tpp', 'quality': 'low', 'shadows': 'off'}
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=[*os.environ.get('LD_GL', '--use-angle=d3d11 --enable-gpu').split(), '--autoplay-policy=no-user-gesture-required'])
    ctx = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, has_touch=True, is_mobile=True)
    pg = ctx.new_page(); logs = []
    pg.on('console', lambda m: logs.append(f'[{m.type}] {m.text}') if m.type == 'error' and 'Failed to load' not in m.text and 'ERR_' not in m.text else None)
    pg.on('pageerror', lambda e: logs.append(f'[pageerror] {e}'))
    pg.route('**/*', route)
    cdp = ctx.new_cdp_session(pg)
    def touch(kind, pts): cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i} for (x, y, i) in pts]})
    def tap(x, y, i=1): touch('touchStart', [(x, y, i)]); touch('touchEnd', []); pg.wait_for_timeout(120)
    def ctr(sel): return pg.evaluate("(s)=>{const e=document.querySelector(s); if(!e) return null; const r=e.getBoundingClientRect(); return r.width ? [r.left+r.width/2, r.top+r.height/2] : null}", sel)
    def tapSel(sel):
        c = ctr(sel)
        if not c: raise Exception('no element ' + sel)
        tap(c[0], c[1])
    def drag(sel, dx, dy, steps=8):
        c = ctr(sel); touch('touchStart', [(c[0], c[1], 1)])
        for k in range(1, steps + 1): touch('touchMove', [(c[0] + dx * k / steps, c[1] + dy * k / steps, 1)]); pg.wait_for_timeout(16)
        touch('touchEnd', []); pg.wait_for_timeout(120); return c
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(type('Q', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None}), directory=ROOT + '/dist'))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
    pg.goto(url); pg.wait_for_timeout(1200)
    pg.evaluate("(s)=>{ localStorage.clear(); localStorage.setItem('lastdrop.settings', JSON.stringify(s)); localStorage.setItem('lastdrop.tutAsk', '1'); }", SETTINGS)
    pg.reload(); pg.wait_for_function("()=>window.__LD && __LD.G && __LD.G.state==='lobby'", timeout=120000); pg.wait_for_timeout(800)
    pg.evaluate("()=>{ for (const id of ['tutAsk','tutDone','tutHub','tutTour']) { const e=document.getElementById(id); if (e) e.hidden=true; } }")
    check('touch mode', pg.evaluate("()=>matchMedia('(pointer: coarse)').matches"))
    st = pg.evaluate("async ()=>{ document.getElementById('clBtn').click(); const t=document.getElementById('clPanel').innerText; document.getElementById('clPanel').hidden=true; const h=await (await fetch('/index.html')).text(); return {v:(/bs-ver\">([^<]+)</.exec(h)||[])[1], log:t.includes('v41.9') && t.includes('버튼 삭제')} }")
    check('update log + version label', st['log'] and st['v'] == 'v41.9', st)
    # ---------- 편집기 ----------
    pg.evaluate("()=>__LD.Touch.openEditor()"); pg.wait_for_timeout(200)
    check('editor open', pg.evaluate("()=>!document.getElementById('layoutEditor').hidden"))
    pg.screenshot(path=f'{OUT}/be1_editor.png')
    # 누르기 → 메뉴
    tapSel('#ed_jump')
    m = pg.evaluate("()=>{const m=document.getElementById('edMenu'), r=m.getBoundingClientRect(), b=document.getElementById('ed_jump').getBoundingClientRect(); return {hidden:m.hidden, inside:r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight, near:Math.hypot((r.left+r.right)/2-(b.left+b.right)/2,(r.top+r.bottom)/2-(b.top+b.bottom)/2), del:document.getElementById('edDel').disabled, cp:document.getElementById('edCopy').disabled}}")
    check('tap shows menu', not m['hidden'] and m['inside'] and m['near'] < 120 and not m['del'] and not m['cp'], m)
    pg.screenshot(path=f'{OUT}/be2_menu_jump.png')
    # 같은 버튼을 다시 누르면 닫힘
    tapSel('#ed_jump'); check('tap again closes', pg.evaluate("()=>document.getElementById('edMenu').hidden"))
    # 끌기는 옮기기만 (메뉴 없음)
    before = pg.evaluate("()=>{const r=document.getElementById('ed_reload').getBoundingClientRect(); return [r.left,r.top]}")
    drag('#ed_reload', -60, -20)
    after = pg.evaluate("()=>{const r=document.getElementById('ed_reload').getBoundingClientRect(); return [r.left,r.top, document.getElementById('edMenu').hidden]}")
    check('drag moves without menu', abs(after[0] - before[0] + 60) < 3 and abs(after[1] - before[1] + 20) < 3 and after[2], [before, after])
    # 작은 흔들림(5px)은 누르기로
    c = ctr('#ed_crouch'); touch('touchStart', [(c[0], c[1], 1)]); touch('touchMove', [(c[0] + 4, c[1] + 3, 1)]); touch('touchEnd', []); pg.wait_for_timeout(120)
    check('small jitter = tap', pg.evaluate("()=>!document.getElementById('edMenu').hidden && document.getElementById('edName').textContent.includes('앉기')"))
    tap(W / 2, H - 30)   # 빈 곳 → 닫기
    check('empty tap closes menu', pg.evaluate("()=>document.getElementById('edMenu').hidden"))
    # 복사: 사격 · 조준 · 점프
    for bid in ['fire', 'aim', 'jump']:
        tapSel('#ed_' + bid); tapSel('#edCopy')
    st = pg.evaluate("()=>({ids:[...document.querySelectorAll('#edStage [data-id]')].map(e=>e.dataset.id).filter(i=>i.includes('_c')), name:document.getElementById('edName').textContent})")
    check('copies made', st['ids'] == ['aim_c1', 'fire_c1', 'jump_c1'] or sorted(st['ids']) == ['aim_c1', 'fire_c1', 'jump_c1'], st)
    fc = pg.evaluate("()=>{const a=document.getElementById('ed_fire').getBoundingClientRect(), b=document.getElementById('ed_fire_c1').getBoundingClientRect(); return [Math.round(a.left+a.width/2), Math.round(b.left+b.width/2), Math.round(a.width), Math.round(b.width)]}")
    check('fire copy on the other side, same size', fc[1] < W / 2 < fc[0] and fc[2] == fc[3], fc)
    check('copies placed on free spots', pg.evaluate("()=>document.querySelectorAll('#edStage .cp.overlap').length===0"))
    pg.screenshot(path=f'{OUT}/be3_copies.png')
    # 원래 점프 지우기 (복사본은 남음)
    tapSel('#ed_jump'); tapSel('#edDel')
    st = pg.evaluate("()=>({jump:!!document.getElementById('ed_jump'), jc:!!document.getElementById('ed_jump_c1'), add:document.querySelector('#edAdd span').textContent, name:document.getElementById('edName').textContent})")
    check('delete jump', not st['jump'] and st['jc'] and st['add'] == '추가 (1)', st)
    # 메뉴 버튼은 못 지움 · 조이스틱은 복사 못 함 + 지울 때 확인
    tapSel('#ed_menu')
    st = pg.evaluate("()=>({del:document.getElementById('edDel').disabled, cp:document.getElementById('edCopy').disabled, why:document.getElementById('edMenuWhy').textContent})")
    check('menu undeletable', st['del'] and st['cp'] and '지울 수 없습니다' in st['why'], st)
    pg.screenshot(path=f'{OUT}/be4_menu_btn.png')
    tap(W / 2, H - 30)
    tapSel('#ed_stick')
    st = pg.evaluate("()=>({del:document.getElementById('edDel').disabled, cp:document.getElementById('edCopy').disabled, why:document.getElementById('edMenuWhy').textContent})")
    check('stick: copy disabled with reason', not st['del'] and st['cp'] and '복사할 수 없습니다' in st['why'], st)
    tapSel('#edDel')
    st = pg.evaluate("()=>({stick:!!document.getElementById('ed_stick'), armed:document.getElementById('edDel').classList.contains('armed'), lbl:document.querySelector('#edDel span').textContent, why:document.getElementById('edMenuWhy').textContent})")
    check('stick delete asks once more', st['stick'] and st['armed'] and st['lbl'] == '정말 삭제' and '움직일 수 없습니다' in st['why'], st)
    pg.screenshot(path=f'{OUT}/be5_stick_confirm.png')
    tap(W / 2, H - 30)   # 취소
    check('stick kept after cancel', pg.evaluate("()=>!!document.getElementById('ed_stick')"))
    # 사격: fire2 · 복사본이 있으니 원래 사격은 확인 없이 지워짐 → 되살림
    tapSel('#ed_fire'); tapSel('#edDel')
    check('fire deleted at once (others remain)', pg.evaluate("()=>!document.getElementById('ed_fire')"))
    # 창 지우기 (킬 로그) · 가방은 한 번 더 확인
    tapSel('#ed_killfeed')
    st = pg.evaluate("()=>({del:document.getElementById('edDel').disabled, cp:document.getElementById('edCopy').disabled, why:document.getElementById('edMenuWhy').textContent})")
    check('window: delete ok, copy off', not st['del'] and st['cp'] and '창은 복사할 수 없습니다' in st['why'], st)
    tapSel('#edDel'); check('killfeed deleted', pg.evaluate("()=>!document.getElementById('ed_killfeed')"))
    tapSel('#ed_bag'); tapSel('#edDel')
    check('bag delete asks once more', pg.evaluate("()=>!!document.getElementById('ed_bag') && document.getElementById('edDel').classList.contains('armed')"))
    tap(W / 2, H - 30)
    tapSel('#ed_minimap'); tapSel('#edDel')
    check('minimap delete asks once more', pg.evaluate("()=>!!document.getElementById('ed_minimap') && document.getElementById('edMenuWhy').textContent.includes('큰 지도')"))
    tap(W / 2, H - 30)
    # 운전 버튼도 복사 (가속)
    tapSel('#edGrp'); tapSel('#ed_dGas'); tapSel('#edCopy')
    check('drive copy', pg.evaluate("()=>!!document.getElementById('ed_dGas_c1')"))
    tapSel('#edGrp')
    # 추가 목록
    tapSel('#edAdd')
    st = pg.evaluate("()=>[...document.querySelectorAll('#edAddPop .ed-chip')].map(e=>e.textContent)")
    check('add list', sorted(st) == sorted(['사격', '점프', '킬 로그']), st)
    pg.screenshot(path=f'{OUT}/be6_add_list.png')
    pg.evaluate("()=>[...document.querySelectorAll('#edAddPop .ed-chip')].find(e=>e.textContent==='사격').dataset.id")
    tapSel('#edAddPop .ed-chip[data-id=fire]')
    st = pg.evaluate("()=>({fire:!!document.getElementById('ed_fire'), add:document.querySelector('#edAdd span').textContent, pop:document.getElementById('edAddPop').hidden})")
    check('restore fire', st['fire'] and st['add'] == '추가 (2)' and st['pop'], st)
    # 저장
    tapSel('#edSave')
    L = pg.evaluate("()=>__LD.G && JSON.parse(localStorage.getItem('lastdrop.settings')).touchLayout")
    slot = pg.evaluate("()=>JSON.parse(localStorage.getItem('lastdrop.settings')).tslots[0]")
    check('saved layout', L.get('jump', {}).get('off') == 1 and 'fire_c1' in L and 'aim_c1' in L and 'jump_c1' in L and not L.get('fire', {}).get('off'), json.dumps(L)[:300])
    check('saved into slot 1', slot and slot['l'].get('jump', {}).get('off') == 1 and 'fire_c1' in slot['l'], '')
    # 새로 고침 뒤에도
    pg.reload(); pg.wait_for_function("()=>window.__LD && __LD.G && __LD.G.state==='lobby'", timeout=120000); pg.wait_for_timeout(600)
    pg.evaluate("()=>{ for (const id of ['tutAsk','tutDone','tutHub','tutTour']) { const e=document.getElementById(id); if (e) e.hidden=true; } }")
    check('layout kept after reload', pg.evaluate("()=>{ const l=__LD.SETTINGS ? __LD.SETTINGS.touchLayout : JSON.parse(localStorage.getItem('lastdrop.settings')).touchLayout; return !!(l.jump && l.jump.off && l.fire_c1 && l.aim_c1 && l.jump_c1) }"))
    # ---------- 경기 ----------
    pg.evaluate("()=>__LD.G.startMatch()"); pg.wait_for_function("()=>window.__LD.G.state==='play'", timeout=120000)
    pg.evaluate("()=>{ const b=document.querySelector('[data-ui=closeMap]'); if(b) b.click(); }")
    land = pg.evaluate("""()=>{ const L=__LD; for(let i=0;i<4000;i++){ L.sim(1); const pl=L.G.plane; if(!pl || Math.abs(pl.pos.x)<150&&Math.abs(pl.pos.z)<150){ L.Input.press('interact'); L.sim(1); break; } } for(let i=0;i<6000 && L.G.player.mode!=='ground';i++) L.sim(1);
      const p=L.G.player; for(const c of L.CHARS) if(!c.isPlayer){ c.brain.update=()=>{}; c.pos.x+=900; }
      p.inv.weapons[0]=L.fns.newWeapon('m416',30); p.inv.items.a556=90; p.inv.cur=0; p.setVisibleGear(); p.hp=1e9; L.sim(10);
      // 물에 떨어졌으면 마른 땅(바닥 물건 자리)으로 — 물에서는 쏘기·점프가 안 됨
      const its=L.fns.itemsNear(0,0,1e5,[]); for (let i=0;i<its.length && (p.inWater || !p.onGround);i+=Math.max(1,its.length>>4)){ const q=its[i].pos||(its[i].mesh&&its[i].mesh.position)||its[i]; if(q.x===undefined) continue; const gy=L.fns.groundAt(q.x,q.z,999); if(Math.abs(gy-q.y)>0.6) continue; p.pos.set(q.x+1.2,gy+0.3,q.z+1.2); if(p.vel) p.vel.set(0,0,0); L.sim(30); }
      return {water:p.inWater, ground:p.onGround}; }""")
    print('  landed', land)
    pg.wait_for_timeout(300)
    st = pg.evaluate("""()=>{ const v=(id)=>{const e=document.getElementById(id); return e ? getComputedStyle(e).display : 'missing'}; const o=document.getElementById('tb_fire'), c=document.getElementById('tb_fire_c1');
      return {mode:__LD.G.player.mode, jump:v('tb_jump'), jc:v('tb_jump_c1'), fc:v('tb_fire_c1'), ac:v('tb_aim_c1'), fire:v('tb_fire'), same:o&&c&&o.innerHTML===c.innerHTML, n:document.querySelectorAll('#tbtns .tbtn.cp').length} }""")
    check('match: jump hidden, copies shown', st['mode'] == 'ground' and st['jump'] == 'none' and st['jc'] != 'none' and st['fc'] != 'none' and st['ac'] != 'none' and st['fire'] != 'none' and st['same'] and st['n'] == 4, st)
    pg.screenshot(path=f'{OUT}/be7_match.png')
    # 복사본 사격: 누르는 동안 쏘고 · 누른 채 끌면 시점이 돎
    pg.evaluate("()=>{ __LD.G.player.inv.weapons[0].mag=30; }")
    c = ctr('#tb_fire_c1'); yaw0 = pg.evaluate("()=>__LD.G.player.yaw")
    print('  at fire copy:', pg.evaluate("(c)=>{ const e=document.elementFromPoint(c[0],c[1]); return e ? (e.id || e.className || e.tagName) + ' < ' + (e.parentElement && (e.parentElement.id || e.parentElement.className)) : null }", c), c)
    touch('touchStart', [(c[0], c[1], 5)])
    st1 = pg.evaluate("()=>({fire:__LD.Input.fire, down:document.getElementById('tb_fire_c1').classList.contains('down')})")
    for k in range(1, 7): touch('touchMove', [(c[0] + 12 * k, c[1], 5)]); pg.evaluate("()=>__LD.sim(4)")
    st2 = pg.evaluate("()=>({mag:__LD.G.player.inv.weapons[0].mag, yaw:__LD.G.player.yaw})")
    touch('touchEnd', []); pg.wait_for_timeout(80)
    st3 = pg.evaluate("()=>({fire:__LD.Input.fire, down:document.getElementById('tb_fire_c1').classList.contains('down')})")
    check('copy fire holds + drag look', st1['fire'] and st1['down'] and st2['mag'] < 30 and abs(st2['yaw'] - yaw0) > 0.01 and not st3['fire'] and not st3['down'], [st1, st2, yaw0, st3])
    # 복사본 조준: 켜짐 표시가 원래 버튼 · 복사본 모두에
    tapSel('#tb_aim_c1'); pg.evaluate("()=>__LD.sim(20)")
    st = pg.evaluate("()=>({t:__LD.Input.aimToggle, o:document.getElementById('tb_aim').classList.contains('active'), c:document.getElementById('tb_aim_c1').classList.contains('active'), ads:__LD.Cam ? __LD.Cam.ads : null})")
    check('copy aim toggles', st['t'] and st['o'] and st['c'], st)
    pg.screenshot(path=f'{OUT}/be8_aim.png')
    tapSel('#tb_aim'); pg.evaluate("()=>__LD.sim(2)")
    st = pg.evaluate("()=>({t:__LD.Input.aimToggle, c:document.getElementById('tb_aim_c1').classList.contains('active')})")
    check('original aim turns copy off too', not st['t'] and not st['c'], st)
    # 복사본 점프 (원래 점프는 지워져 있음)
    pg.evaluate("()=>__LD.sim(30)")
    y0 = pg.evaluate("()=>__LD.G.player.pos.y")
    tapSel('#tb_jump_c1')
    ys = pg.evaluate("()=>{ const a=[]; for(let i=0;i<20;i++){ __LD.sim(1); a.push(__LD.G.player.pos.y); } return a }")
    check('copy jump', max(ys) - y0 > 0.2, round(max(ys) - y0, 3))
    # 상황별 숨김이 복사본에도 (운전 중 · 기절)
    st = pg.evaluate("""()=>{ const d=(id)=>getComputedStyle(document.getElementById(id)).display; const B=document.body; B.classList.add('driving'); const a=[d('tb_fire_c1'), d('tb_jump_c1'), d('tb_interact')]; B.classList.remove('driving'); B.classList.add('knocked'); const k=[d('tb_fire_c1'), d('tb_aim_c1')]; B.classList.remove('knocked'); return {a, k} }""")
    check('state CSS applies to copies', st['a'][0] == 'none' and st['a'][1] == 'none' and st['a'][2] != 'none' and st['k'] == ['none', 'none'], st)
    # 지운 창 · 운전 버튼 복사본
    check('killfeed window hidden in match', pg.evaluate("()=>getComputedStyle(document.getElementById('killfeed')).display==='none'"))
    st = pg.evaluate("""()=>{ const B=document.body, e=document.getElementById('tb_dGas_c1'); const d0=getComputedStyle(e).display; B.classList.add('driving'); const d1=getComputedStyle(e).display; const r=e.getBoundingClientRect(), o={pointerId:31,pointerType:'touch',clientX:r.left+r.width/2,clientY:r.top+r.height/2,bubbles:true};
      e.dispatchEvent(new PointerEvent('pointerdown',o)); const k1=__LD.Input.keys.ArrowUp; e.dispatchEvent(new PointerEvent('pointerup',o)); const k2=__LD.Input.keys.ArrowUp; B.classList.remove('driving'); return {d0,d1,k1,k2} }""")
    check('drive copy: only while driving, holds key', st['d0'] == 'none' and st['d1'] != 'none' and st['k1'] and not st['k2'], st)
    # 같은 기능 버튼 둘을 함께 누르면 마지막 손가락을 뗄 때까지 유지 (사격 · 운전 키) · 운전 복사본도 짝 버튼으로 밀어 바꾸기
    st = pg.evaluate("""()=>{ const I=__LD.Input, B=document.body, ev=(el,t,id,x,y)=>{ const r=el.getBoundingClientRect(); el.dispatchEvent(new PointerEvent(t,{pointerId:id,pointerType:'touch',clientX:x!==undefined?x:r.left+r.width/2,clientY:y!==undefined?y:r.top+r.height/2,bubbles:true})); };
      const f1=document.getElementById('tb_fire_c1'), f0=document.getElementById('tb_fire'); ev(f1,'pointerdown',41); ev(f0,'pointerdown',42); ev(f0,'pointerup',42); const fireA=I.fire; ev(f1,'pointerup',41); const fireB=I.fire;
      B.classList.add('driving'); const g1=document.getElementById('tb_dGas_c1'), g0=document.getElementById('tb_dGas'), bk=document.getElementById('tb_dBack');
      ev(g1,'pointerdown',43); ev(g0,'pointerdown',44); ev(g0,'pointerup',44); const keyA=I.keys.ArrowUp; ev(g1,'pointerup',43); const keyB=I.keys.ArrowUp;
      const br=bk.getBoundingClientRect(); ev(g1,'pointerdown',45); ev(g1,'pointermove',45,br.left+br.width/2,br.top+br.height/2); const sl={up:I.keys.ArrowUp, down:I.keys.ArrowDown, bkDown:bk.classList.contains('down')}; ev(g1,'pointerup',45); const after={up:I.keys.ArrowUp, down:I.keys.ArrowDown};
      B.classList.remove('driving'); return {fireA, fireB, keyA, keyB, sl, after} }""")
    check('two same buttons hold until last release', st['fireA'] and not st['fireB'] and st['keyA'] and not st['keyB'], st)
    check('drive copy slides to partner', not st['sl']['up'] and st['sl']['down'] and st['sl']['bkDown'] and not st['after']['up'] and not st['after']['down'], st)
    # 잘못된 저장값이 메뉴 버튼 · 알림 창을 숨기지 못함
    st = pg.evaluate("()=>{ const S=__LD.SETTINGS, old=S.touchLayout; S.touchLayout=Object.assign({}, old, {menu:{off:1}, toasts:{off:1}}); __LD.Touch.apply(); const r={menu:getComputedStyle(document.getElementById('hbMenu')).display, toasts:document.getElementById('toasts').classList.contains('tb-off')}; S.touchLayout=old; __LD.Touch.apply(); return r }")
    check('menu/toasts never hidden', st['menu'] != 'none' and not st['toasts'], st)
    # 그림이 원래 버튼을 따라감 (투척 중 사격 = 핀 그림 등) — 원래 버튼 그림을 바꾸면 복사본도
    st = pg.evaluate("async ()=>{ const o=document.getElementById('tb_jump'), c=document.getElementById('tb_jump_c1'); __LD.Touch.setIcon(o, 'vault', '넘기'); o.classList.add('hint'); await Promise.resolve(); return {ic:c.dataset.ic, lb:c.getAttribute('aria-label'), hint:c.classList.contains('hint'), same:c.innerHTML===o.innerHTML} }")
    check('copy icon/class mirrors original', st['ic'] == 'vault' and st['lb'] == '넘기' and st['hint'] and st['same'], st)
    # ---------- 경기 중 편집 → 되살리기 · 전체 초기화 ----------
    pg.evaluate("()=>__LD.Touch.openEditor()"); pg.wait_for_timeout(150)
    tapSel('#edAdd'); tapSel('#edAddPop .ed-chip[data-id=jump]')
    check('restore jump in match editor', pg.evaluate("()=>!!document.getElementById('ed_jump') && document.querySelector('#edAdd span').textContent==='추가 (1)'"))
    tapSel('#ed_minimap'); tapSel('#edDel'); tapSel('#edDel')
    st = pg.evaluate("()=>{ const ed=document.getElementById('ed_minimap'); return ed ? null : true }")
    tapSel('#edAdd'); tapSel('#edAddPop .ed-chip[data-id=minimap]')
    check('minimap delete + restore keeps auto-fit', st and pg.evaluate("()=>!!document.getElementById('ed_minimap')"))
    tapSel('#edResetAll')
    st = pg.evaluate("()=>({cp:document.querySelectorAll('#edStage .cp').length, name:document.getElementById('edName').textContent})")
    check('reset all removes copies', st['cp'] == 0, st)
    tapSel('#edSave'); pg.wait_for_timeout(100)
    st = pg.evaluate("()=>({n:document.querySelectorAll('#tbtns .tbtn.cp').length, off:document.querySelectorAll('#tbtns .tb-off').length, L:JSON.stringify(JSON.parse(localStorage.getItem('lastdrop.settings')).touchLayout), paused:__LD.G.paused})")
    check('after reset: no copies, nothing hidden', st['n'] == 0 and st['off'] == 0 and st['L'] == '{}', st)
    # ---------- 조이스틱 지우기 (확인 두 번) → 왼쪽은 시점 돌리기 ----------
    pg.evaluate("()=>__LD.Touch.openEditor()"); pg.wait_for_timeout(150)
    tapSel('#ed_stick'); tapSel('#edDel'); tapSel('#edDel')
    check('stick deleted after confirm', pg.evaluate("()=>!document.getElementById('ed_stick')"))
    tapSel('#edSave'); pg.wait_for_timeout(100)
    yaw0 = pg.evaluate("()=>__LD.G.player.yaw")
    touch('touchStart', [(140, H - 120, 7)])
    for k in range(1, 6): touch('touchMove', [(140 + 15 * k, H - 120 - 10 * k, 7)]); pg.evaluate("()=>__LD.sim(2)")
    st = pg.evaluate("()=>({mx:__LD.Input.move.x, mz:__LD.Input.move.z, stick:getComputedStyle(document.getElementById('stick')).display, yaw:__LD.G.player.yaw})")
    touch('touchEnd', [])
    check('no stick: left side looks around', st['mx'] == 0 and st['mz'] == 0 and st['stick'] == 'none' and abs(st['yaw'] - yaw0) > 0.01, st)
    pg.evaluate("()=>__LD.Touch.openEditor()"); pg.wait_for_timeout(150)
    tapSel('#edAdd'); tapSel('#edAddPop .ed-chip[data-id=stick]'); tapSel('#edSave'); pg.wait_for_timeout(100)
    touch('touchStart', [(140, H - 120, 8)]); touch('touchMove', [(140, H - 170, 8)]); pg.evaluate("()=>__LD.sim(2)")
    st = pg.evaluate("()=>({mz:__LD.Input.move.z, stick:getComputedStyle(document.getElementById('stick')).display})")
    touch('touchEnd', [])
    check('stick back and moves', st['mz'] > 0.3 and st['stick'] != 'none', st)
    # 옛 저장값(off · 복사본 없음)은 그대로
    pg.evaluate("()=>{ const s=JSON.parse(localStorage.getItem('lastdrop.settings')); s.touchLayout={fire:{ax:'r',ay:'b',x:90,y:140,s:1.2}}; localStorage.setItem('lastdrop.settings', JSON.stringify(s)); }")
    ctx.close()
    # ---------- PC (마우스) — 영향 없음 ----------
    ctx2 = b.new_context(viewport={'width': 1280, 'height': 720}); pg2 = ctx2.new_page(); logs2 = []
    pg2.on('pageerror', lambda e: logs2.append(f'[pageerror] {e}')); pg2.route('**/*', route)
    pg2.goto(url); pg2.wait_for_timeout(800)
    pg2.evaluate("(s)=>{ localStorage.clear(); s.touchLayout={jump:{off:1}, fire_c1:{ax:'l',ay:'b',x:80,y:120,s:1}}; localStorage.setItem('lastdrop.settings', JSON.stringify(s)); localStorage.setItem('lastdrop.tutAsk', '1'); }", SETTINGS)
    pg2.reload(); pg2.wait_for_function("()=>window.__LD && __LD.G && __LD.G.state==='lobby'", timeout=120000)
    pg2.evaluate("()=>__LD.G.startMatch()"); pg2.wait_for_function("()=>window.__LD.G.state==='play'", timeout=120000)
    pg2.evaluate("()=>{ const b=document.querySelector('[data-ui=closeMap]'); if(b) b.click(); __LD.sim(30); }")
    st = pg2.evaluate("()=>({touch:document.getElementById('touch').hidden, coarse:matchMedia('(pointer: coarse)').matches, bag:getComputedStyle(document.getElementById('hbBag')).display})")
    check('PC: touch layer hidden, HUD untouched', st['touch'] and not st['coarse'] and st['bag'] != 'none', st)
    pg2.screenshot(path=f'{OUT}/be9_pc.png')
    check('PC page errors', not logs2, logs2[:5])
    ctx2.close(); b.close()
check('mobile page errors', not logs, logs[:8])
print('FAILS', fails)
