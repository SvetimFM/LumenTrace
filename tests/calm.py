"""The calm view: the world has the whole window, and a visitor can do the first things without the instrument.

python tests/calm.py [dist] [windows] [tasks] [first] [card]
Without a name every part runs. PREVIEWS is a folder for pictures, WINDOWS a list like 390x844,1440x900.

windows  Six windows from 320x568 to 2560x1440: the picture fills each, everything that can be pressed lies inside
         it, is large enough for a thumb, and nothing lies over anything. The instrument comes, goes and is remembered.
tasks    A sentence changes the world, a tap says what a house is, the shutter keeps a photograph, back goes back.
card     A link carries a few words and a stamp of the picture, and opens with both.
first    The browser's own record: no layout shift while the page opens, and the second visit of an address
         shows its picture with the first paint.
The browser traces on the processor, or on the card when GPU gives the browser's flags for it. PROFILE is a folder
for a profile that stays, so that the card keeps the kernels it compiled; PATIENCE multiplies every wait.
"""
import functools
from http.server import ThreadingHTTPServer
import json
import os
from pathlib import Path
import sys
import threading
from playwright.sync_api import sync_playwright
from convergence import Quiet

six = [(320, 568), (390, 844), (844, 390), (1024, 768), (1440, 900), (2560, 1440)]
if os.environ.get('WINDOWS'):
    six = [tuple(int(v) for v in w.split('x')) for w in os.environ['WINDOWS'].split(',')]
folder = os.environ.get('PREVIEWS')
CALM = "try{localStorage.lumenFront='calm'}catch{}"
profile, patience = os.environ.get('PROFILE'), float(os.environ.get('PATIENCE', 1))
flags = ['--disable-dev-shm-usage', *(os.environ.get('GPU') or '--disable-webgpu').split()]
held = []

# Everything that a hand can press or an eye must read, with its box. Pins on the globe are part of the picture.
look = """(phone=>{
 const seen=e=>e.checkVisibility({visibilityProperty:true,opacityProperty:true})
 const all=[...document.querySelectorAll('button,a[href],input,#notice,#frontHint,#organism,.efPin h1,#bootState')]
   .filter(e=>seen(e)&&!e.closest('.efMarks,dialog,#load[hidden]'))
 const rows=all.map(e=>{const r=e.getBoundingClientRect();return {e,name:e.id||e.className||e.tagName,l:r.left,t:r.top,r:r.right,b:r.bottom}})
   .filter(b=>b.r-b.l>0&&b.b-b.t>0)
 const bad=[],W=innerWidth,H=innerHeight
 for(const b of rows){
   if(b.l<-.5||b.t<-.5||b.r>W+.5||b.b>H+.5)bad.push(['outside the window',b.name,[b.l,b.t,b.r,b.b].map(Math.round)])
   if(phone&&b.e.closest('#front')&&b.e.matches('button')&&(b.r-b.l<40||b.b-b.t<34))bad.push(['too small for a thumb',b.name,Math.round(b.r-b.l),Math.round(b.b-b.t)])
 }
 for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
   const a=rows[i],b=rows[j]
   if(a.e.contains(b.e)||b.e.contains(a.e))continue
   const x=Math.min(a.r,b.r)-Math.max(a.l,b.l),y=Math.min(a.b,b.b)-Math.max(a.t,b.t)
   if(x>1&&y>1)bad.push(['overlap',a.name,b.name,Math.round(x),Math.round(y)])
 }
 // Words that a visitor must read are whole: the place, the hour, and what the field is for.
 const cut=(e,what)=>{if(e&&seen(e)&&e.scrollWidth>e.clientWidth+1)bad.push(['cut',what,e.textContent.trim().slice(0,40)])}
 cut(document.querySelector('#frontPlace span'),'the name of the place');cut(document.getElementById('frontHour'),'the hour')
 const field=document.getElementById('frontField')
 if(field&&seen(field)){
   const pen=document.createElement('canvas').getContext('2d'),style=getComputedStyle(field)
   pen.font=style.font
   if(pen.measureText(field.placeholder).width>field.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight))bad.push(['cut','the words in the field',field.placeholder])
 }
 const gate=[...document.querySelectorAll('#view .gate')].filter(seen).at(-1).getBoundingClientRect()
 if(gate.left>.5||gate.top>.5||gate.right<W-.5||gate.bottom<H-.5)bad.push(['the picture does not fill the window',[gate.left,gate.top,gate.right,gate.bottom].map(Math.round)])
 return {bad,count:rows.length,names:rows.map(r=>r.name)}
})"""


def start(browser, url, size, query='', phone=None, script=CALM, wait=True):
    phone = size[0] < 600 or size[1] < 500 if phone is None else phone
    window = dict(viewport=dict(width=size[0], height=size[1]), is_mobile=phone, has_touch=phone,
                  device_scale_factor=2 if size[0] < 2000 else 1)
    if profile:
        # One window at a time in a profile that stays. What an earlier window remembered is forgotten first.
        for old in held:
            old.close()
        held.clear()
        context = browser.launch_persistent_context(profile, executable_path=os.environ.get('CHROMIUM'), args=flags,
                                                    service_workers='block', **window)
        held.append(context)
        page = context.pages[0] if context.pages else context.new_page()
        context.new_cdp_session(page).send('Storage.clearDataForOrigin', dict(origin=url.rstrip('/'), storageTypes='local_storage'))
        context.add_init_script(script)
    else:
        context = browser.new_context(**window)
        context.add_init_script(script)
        page = context.new_page()
    page.phone, page.issues = phone, []
    page.on('pageerror', lambda e: page.issues.append(str(e)))
    page.on('console', lambda m: page.issues.append(m.text[:300]) if m.type == 'error' else None)
    page.set_default_timeout(90000*patience)
    page.goto(url + query)
    if wait:
        arrive(page)
    return page


def arrive(page):
    page.locator('#load').wait_for(state='hidden')
    page.evaluate('window.lumenMCP?.ready')


def picture(page, name):
    if folder:
        size = page.viewport_size
        page.screenshot(path=str(Path(folder)/f'calm-{size["width"]}x{size["height"]}-{name}.jpg'), quality=82, type='jpeg',
                        scale='css' if size['width'] > 1500 else 'device')


def windows(browser, url):
    problems, looked = [], 0
    for size in six:
        page = start(browser, url, size)
        def check(state):
            nonlocal looked
            page.wait_for_timeout(500)
            found = page.evaluate(look + f'({json.dumps(page.phone)})')
            problems.extend((size, state, *b) for b in found['bad'])
            looked += 1
            picture(page, state)
            return found
        # The Earth: its own words and the way down, and of ours the field, the shutter and the camera.
        page.wait_for_selector('#earthFlight .efGo', state='visible')
        names = check('earth')['names']
        for must in ('frontField', 'frontShoot', 'frontCamera', 'efGo'):
            assert any(must in n for n in names), (size, 'earth without', must, names)
        assert 'calm' in page.evaluate('document.documentElement.className')
        assert not page.locator('body>header').is_visible() and not page.locator('#deck').is_visible(), 'the instrument shows in the calm view'
        page.close()
        # A street: place and hour, the row, the field with words to press.
        page = start(browser, url, size, '?city=tokyo')
        page.wait_for_function("document.getElementById('frontPlace').textContent.trim()==='Shibuya'")
        names = check('street')['names']
        for must in ('frontPlace', 'frontHour', 'frontField', 'frontShoot', 'frontCamera'):
            assert must in names, (size, 'street without', must, names)
        page.locator('#frontField').click()
        page.wait_for_selector('#frontTry button', state='visible')
        check('field')
        page.keyboard.press('Escape')
        # The instrument on demand, exactly as it was, and remembered.
        page.locator('#frontCamera').click()
        page.wait_for_selector('#shoot', state='visible')
        assert page.locator('#deck').is_visible() and not page.locator('#frontField').is_visible()
        assert page.evaluate("localStorage.lumenFront") == 'camera'
        assert not page.evaluate("document.getElementById('view').dataset.fill"), 'the sensor does not show its frame in the instrument'
        picture(page, 'camera')
        page.locator('#calmBtn').click()
        page.wait_for_selector('#frontField', state='visible')
        assert page.evaluate("localStorage.lumenFront") == 'calm'
        check('again')
        problems += [(size, issue) for issue in page.issues]
        page.close()
    for p in problems:
        print('  ', *p, flush=True)
    assert not problems, f'{len(problems)} problems in {looked} calm layouts'
    print(f'Fr2 {looked} calm layouts at {len(six)} windows without a collision', flush=True)


def tasks(browser, url):
    for size in [s for s in six if s in ((390, 844), (1440, 900))] or six[:1]:
        page = start(browser, url, size, '?city=tokyo')
        tool = lambda name, args={}: page.evaluate("([n,a])=>lumenMCP.callTool(n,a)", [name, args])
        say = lambda text: (page.locator('#frontField').fill(text), page.keyboard.press('Enter'))
        # "make it night"
        # A promise counts as true for the browser's wait. So the hour is read where a visitor reads it, then asked of the camera.
        hour = lambda: page.evaluate("(async()=>(await lumenMCP.callTool('lumen_inspect',{detail:'camera'})).camera.hour)()")
        say('make it noon')
        page.wait_for_function("/^12:00/.test(document.getElementById('frontHour').textContent)")
        assert abs(hour()-12) < .01, hour()
        say('make it night')
        page.wait_for_function("/^22:00/.test(document.getElementById('frontHour').textContent)")
        assert abs(hour()-22) < .01, hour()
        assert 'Night' in page.locator('#frontHour').text_content() or '22' in page.locator('#frontHour').text_content()
        # "find what this building is": a tap on a house says its name, and the card lies clear of everything.
        tap = (lambda x, y: page.touchscreen.tap(x, y)) if page.phone else (lambda x, y: page.mouse.click(x, y))
        for u, v in ((.5, .42), (.3, .4), (.7, .4), (.5, .3), (.2, .5), (.8, .5)):
            tap(size[0]*u, size[1]*v)
            try:
                page.wait_for_selector('#specimen.place #organism', state='visible', timeout=6000*patience)
                break
            except Exception:
                pass
        named = page.locator('#organism').text_content().strip()
        assert named, 'a tap on a house says nothing'
        found = page.evaluate(look + f'({json.dumps(page.phone)})')
        assert not found['bad'], ('the card of a house', found['bad'])
        picture(page, 'house')
        page.locator('#hideSubject').click()
        # "go to Venice" and "go back"
        say('go to Venice')
        page.wait_for_function("document.getElementById('frontPlace').textContent.trim()==='Rialto'", timeout=120000*patience)
        page.locator('#load').wait_for(state='hidden')
        assert page.locator('#frontBack').is_visible(), 'no way back'
        picture(page, 'venice')
        page.locator('#frontBack').click()
        page.wait_for_function("document.getElementById('frontPlace').textContent.trim()==='Shibuya'", timeout=120000*patience)
        page.locator('#load').wait_for(state='hidden')
        # "take a photograph and keep it"
        before = page.evaluate("document.getElementById('frontLast').hidden")
        assert before, 'a photograph before the first one'
        page.locator('#frontShoot').click()
        # While it is exposed the sensor shows its whole frame, inside the window; then the world fills it again.
        page.wait_for_function("document.documentElement.classList.contains('framing')&&!document.getElementById('view').dataset.fill")
        page.wait_for_timeout(350)
        gate = page.evaluate("(()=>{const r=document.getElementById('gate').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom,innerWidth,innerHeight]})()")
        assert gate[0] >= -1 and gate[1] >= -1 and gate[2] <= gate[4]+1 and gate[3] <= gate[5]+1, ('the frame of the sensor leaves the window', gate)
        picture(page, 'exposing')
        page.wait_for_function("!document.getElementById('frontLast').hidden", timeout=240000*patience)
        page.wait_for_function("!document.documentElement.classList.contains('framing')&&!!document.getElementById('view').dataset.fill", timeout=20000*patience)
        picture(page, 'kept')
        # A sentence that nobody understands is answered, and changes nothing.
        say('qwertz uiop')
        page.wait_for_function("/do not know|not understood/.test(document.getElementById('notice').textContent)")
        assert not page.issues, page.issues
        page.close()
        # Whoever came down from the Earth goes back up.
        page = start(browser, url, size)
        page.wait_for_selector('#earthFlight .efGo', state='visible')
        page.locator('#frontField').fill('Venice')
        page.keyboard.press('Enter')
        page.wait_for_function("document.getElementById('frontPlace').textContent.trim()==='Rialto'&&!document.querySelector('#view>#earthFlight')", timeout=180000*patience)
        page.locator('#load').wait_for(state='hidden')
        assert 'Earth' in page.locator('#frontBack').get_attribute('aria-label')
        picture(page, 'landed')
        page.locator('#frontBack').click()
        page.wait_for_selector('#earthFlight .efGo', state='visible', timeout=120000*patience)
        assert not page.issues, page.issues
        page.close()
    print('Fr3 a sentence, a tap, a way back and a photograph work from the calm view', flush=True)


def card(browser, url):
    """A postcard: words and a stamp go into the link, and both are there with the first paint of whoever opens it."""
    size = (1440, 900) if (1440, 900) in six else six[0]
    page = start(browser, url, size, '?city=tokyo')
    page.wait_for_function("document.getElementById('frontPlace').textContent.trim()==='Shibuya'")
    page.wait_for_timeout(1500)
    page.locator('#frontShare').click()
    page.locator('#cardWords').fill('Wish you were here <b>')
    page.wait_for_function("/[?&]stamp=[\\w-]{20,}/.test(document.getElementById('setupURL').value)", timeout=20000*patience)
    link = page.evaluate("document.getElementById('setupURL').value")
    assert 'say=Wish' in link and '#v=' in link, link[:200]
    picture(page, 'write-card')
    page.close()
    opened = start(browser, url, size, link[link.index('?'):], wait=False)
    opened.wait_for_selector('#cardSaid', state='visible')
    assert opened.locator('#cardSaid').text_content() == '\u201cWish you were here <b>\u201d'
    assert opened.evaluate("document.getElementById('load').classList.contains('stamp')"), 'a card opens without its picture'
    assert opened.evaluate("!document.querySelector('#cardSaid b')"), 'the words of a stranger became markup'
    picture(opened, 'open-card')
    arrive(opened)
    assert opened.locator('#cardSaid').is_visible(), 'the words left before the place was seen'
    picture(opened, 'card-alive')
    opened.wait_for_function("!document.getElementById('cardSaid')", timeout=30000*patience)
    assert opened.evaluate("document.getElementById('frontPlace').textContent.trim()") == 'Shibuya'
    assert not opened.issues, opened.issues
    opened.close()
    print('a postcard carries its words and a stamp of its picture', flush=True)


def first(browser, url):
    """What the browser itself recorded while the page opened."""
    watch = CALM + """
    window.shifts=[];new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)shifts.push(+e.value.toFixed(4))}).observe({type:'layout-shift',buffered:true})
    window.paints=[];new PerformanceObserver(l=>{for(const e of l.getEntries())paints.push([e.name,Math.round(e.startTime)])}).observe({type:'paint',buffered:true})"""
    for size in [s for s in six if s in ((390, 844), (1440, 900))] or six[:1]:
        page = start(browser, url, size, '?city=paris', script=watch)
        page.wait_for_function("localStorage.getItem('lumenPoster ?city=paris')", timeout=120000*patience)
        cold = page.evaluate("({shift:shifts.reduce((a,b)=>a+b,0),paints,frame:Math.round(performance.getEntriesByName('lumen-first-frame')[0].startTime)})")
        assert cold['shift'] < .01, ('the page moved while it opened', cold)
        kept = page.evaluate("localStorage.getItem('lumenPoster ?city=paris').length")
        assert 8000 < kept < 400000, kept
        # The second visit: the picture of the address is there with the first paint, before the kernel.
        page.goto(url + '?city=paris', wait_until='commit')
        page.wait_for_function("window.paints&&paints.length>0")
        own = page.evaluate("document.getElementById('load').classList.contains('own')&&!document.getElementById('load').hidden")
        painted = page.evaluate("paints[0][1]")
        assert own, 'the second visit opens without its picture'
        picture(page, 'second-visit')
        arrive(page)
        warm = page.evaluate("({shift:shifts.reduce((a,b)=>a+b,0),paints,frame:Math.round(performance.getEntriesByName('lumen-first-frame')[0].startTime)})")
        assert warm['shift'] < .01, ('the page moved while it opened again', warm)
        assert painted <= 1500, ('the picture of the address came late', painted)
        print(f'  {size[0]}x{size[1]}: cold first paint {cold["paints"][0][1]} ms, live picture {cold["frame"]} ms; '
              f'second visit: its picture at {painted} ms, live picture {warm["frame"]} ms; layout shift {cold["shift"]:.3f} / {warm["shift"]:.3f}', flush=True)
        assert not page.issues, page.issues
        page.close()
    print('Fr1 an address shows its own picture with the first paint, and nothing moves', flush=True)


if __name__ == '__main__':
    args = sys.argv[1:]
    parts = dict(windows=windows, tasks=tasks, first=first, card=card)
    root = Path(args.pop(0) if args and args[0] not in parts else 'dist').resolve()
    handler = functools.partial(Quiet, directory=str(root))
    ThreadingHTTPServer.request_queue_size = 1024
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium if profile else pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'), args=flags)
        for name in args or parts:
            parts[name](browser, f'http://127.0.0.1:{server.server_port}/')
        for context in held:
            context.close()
        if not profile:
            browser.close()
        server.shutdown()
