#!/usr/bin/env python3
"""우주 놀이 고르기 화면의 그림(tex/plays.jpg)을 실제 장면에서 다시 찍습니다. 쓰는 법: python3 tools-plays.py   (playwright 와 pillow 가 필요해요)"""
import io, re, subprocess, sys, time
from PIL import Image
from playwright.sync_api import sync_playwright
W, H = 400, 250
src = open('play-data.js').read(); ids = re.findall(r"'(\w+)'", ' '.join(re.findall(r"\['[^']+', \[([^\]]*)\]", re.search(r'GROUPS = \[(.*?)\];\n', src, re.S)[1])))
q = "const q=t=>[...document.querySelectorAll('.roll button,.seg button,.wide')].find(b=>b.textContent.includes(t)).click();const R=()=>dispatchEvent(new Event('resize'));"
CROP = {'mass': (.5, .5, .95), 'gravity': (.5, .47, .8), 'bend': (.5, .5, .95), 'orbit': (.5, .5, .95), 'dino': (.5, .5, .9), 'pits': (.5, .47, .85), 'guard': (.5, .5, .95), 'sizep': (.55, .44, .9), 'sizem': (.3, .43, .6), 'sized': (.47, .43, .9), 'reuse': (.5, .5, .8), 'air': (.5, .45, 1), 'sats': (.5, .5, .85), 'day': (.47, .57, .7), 'season': (.42, .57, .74), 'phase': (.52, .46, .96), 'eclipse': (.47, .56, .72), 'travel': (.52, .5, .8), 'stars': (.5, .5, .95), 'inside': (.5, .5, .95), 'tour': (.5, .46, .9), 'weight': (.5, .56, .85)} # 자를 자리 (가운데 x, y, 너비)
SHOT = {  # 장면마다 보기 좋은 순간: (단추를 누르는 코드, 그다음 움직일 장면 수)
    'tour': ("space.play.close();space.visit('saturn');document.getElementById('card').hidden=true;R()", 110), 'travel': ("q('로켓');R();q('출발!')", 52), 'launch': ("q('발사!')", 122), 'probe': ("", 6), 'day': ("const r=document.querySelector('.run input');r.value=16.4;r.oninput();R()", 3),
    'season': ("q('겨울');R()", 4), 'phase': ("q('초승달');R()", 4), 'eclipse': ("const r=document.querySelector('.run input');r.value=0;r.oninput();R()", 3), 'inside': ("R();q('외핵')", 12), 'weight': ("R()", 22),
    'night': ("q('오리온');R()", 40), 'stars': ("q('베텔');R()", 60), 'life': ("q('초신성');R()", 70), 'hole': ("R()", 30), 'galaxy': ("R()", 8),
    'sizep': ("R()", 110), 'sizem': ("R()", 110), 'sized': ("R()", 110),
    'reuse': ("const c=[...document.querySelectorAll('.roll button')].find(b=>b.textContent=='착륙!');c.click();R()", 60), 'air': ("q('열권');R()", 60), 'sats': ("q('GPS');R()", 30),
    'mass': ("[...document.querySelectorAll('.wide')].find(b=>b.textContent.includes('속을')).click();R();q('다 같이')", 24), 'gravity': ("R()", 20), 'bend': ("q('태양');R()", 210), 'orbit': ("R();q('더 세게');q('발사')", 300), 'round': ("q('아주 많이');R();q('뭉쳐라')", 76),
    'impact': ("q('바다에');R();q('떨어뜨리기!')", 104), 'dino': ("R()", 20), 'guard': ("R()", 75), 'pits': ("R()", 6)}
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8792'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
sheet = Image.new('RGB', (W * 4, H * ((len(ids) + 3) // 4)), (7, 11, 30))
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); p = b.new_page(viewport={'width': 556, 'height': 486}, device_scale_factor=1.3, service_workers='block'); p.add_init_script('window.hold=true'); p.goto('http://localhost:8792/'); p.wait_for_function('window.full', timeout=120000)
        p.add_style_tag(content='body>*:not(canvas):not(#ui),#ui>*:not(#panel){opacity:0!important}#panel{opacity:0!important;max-height:0!important;padding:0!important;border:0!important;bottom:70px!important}#ui .bar{display:none!important}#eye{opacity:0!important}')
        for i, k in enumerate(ids):
            js, n = SHOT[k]; VW, VH = (640, 560) if k.startswith('size') else (556, 486); p.set_viewport_size({'width': VW, 'height': VH}) # 560보다 좁아야 세로 화면처럼 가운데에 놓여요
            p.evaluate(f"()=>{{{q}{'' if k == 'tour' else f'space.play.start({k!r});'}space.play.act();R();}}"); p.wait_for_timeout(1800); p.evaluate(f'()=>{{{q}{js}}}'); p.wait_for_timeout(500); p.evaluate(f'()=>{{for(let i=0;i<{n};i++)space.frame(.05)}}'); p.wait_for_timeout(80); p.evaluate('space.frame(.01)')
            im = Image.open(io.BytesIO(p.screenshot())).convert('RGB'); x, y, w = CROP.get(k, (.5, .5, 1)); IW, IH = im.size; w *= IW; h = w * H / W; x = min(IW - w, max(0, x * IW - w / 2)); y = min(IH - h, max(0, y * IH - h / 2)); im = im.crop((round(x), round(y), round(x + w), round(y + h))).resize((W, H), Image.LANCZOS); sheet.paste(im, (i % 4 * W, i // 4 * H)); print(k, end=' ', flush=True)
    sheet.save('tex/plays.jpg', quality=82, optimize=True, progressive=True)
finally: srv.terminate()
