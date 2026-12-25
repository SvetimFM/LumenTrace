"""Every recorded frame is the whole sensor, seen exactly like the viewfinder.

python tests/sensor-frame.py [dist] [pose] [files] [native]
pose:   the same view in the finder and in the photograph, matched by features.
files:  dimensions of photographs, negatives, films and sequences for each body.
native: one photograph with a pixel per photosite, 6000 × 4000 on full frame.
With GPU set as in viewfinder.py the finder and the photographs use WebGPU.
"""
import functools
from http.server import ThreadingHTTPServer
from io import BytesIO
import base64
from pathlib import Path
import struct
import sys
import threading
import time

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.

from convergence import Quiet
from viewfinder import bodies, chromium, connected, device, kit

Image.MAX_IMAGE_PIXELS = None
grids = [(6000, 4000), (6240, 4160), (5184, 3888), (5472, 3648), (8256, 6192), (7728, 5152)]

# The room is private to the page. Follow the one that updates the picture.
watch = """async()=>{
 const {Darkroom}=await import('./darkroom.js')
 for(const key of ['update','repaint','cover']){
   const f=Darkroom.prototype[key]
   if(f)Darkroom.prototype[key]=function(...a){window.room=this;return f.apply(this,a)}
 }
 const shots=()=>new Promise((ok,no)=>{
   const open=indexedDB.open('lumen-camera-v1',1)
   open.onerror=no;open.onsuccess=()=>{
     const all=open.result.transaction('shots').objectStore('shots').getAll()
     all.onsuccess=()=>{ok(all.result);open.result.close()};all.onerror=no
   }})
 const text=async blob=>{
   const b=new Uint8Array(await blob.arrayBuffer());let s=''
   for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768))
   return btoa(s)
 }
 finder.count=async()=>(await shots()).length
 finder.last=async(whole=true)=>{
   const item=(await shots()).sort((a,b)=>a.id-b.id).at(-1),jpeg=await (await fetch(item.url)).blob()
   return {jpeg:await text(jpeg),raw:item.raw?await text(whole?item.raw:item.raw.slice(0,65536)):null,rawBytes:item.raw?.size??0,stats:{w:item.stats.w,h:item.stats.h,n:item.stats.n,seconds:item.stats.seconds}}
 }
 finder.settled=()=>{
   const o=window.room?.output,[,,w,h]=finder.box(finder.$('screen')),live=window.room?.refine()
   if(live?.backend==='WebGPU')return live.status==='idle'&&live.samples>=Math.min(6,live.target)&&Math.abs(live.output[0]/live.output[1]*h/w-1)<.01
   return !!o&&!room.busy&&o.n>=Math.min(6,room.maxSamples||6)&&(o.quality===1||o.quality===undefined)&&Math.abs(o.w/o.h*h/w-1)<.01
 }
 finder.film=()=>{
   const c=finder.$('screen'),r=finder.box(c)
   return {png:c.toDataURL('image/png').split(',')[1],box:r}
 }
}"""


def start(browser, url, query, size=(1280, 720), **settings):
    page = browser.new_page(viewport=dict(width=size[0], height=size[1]))
    page.issues = []
    page.on('pageerror', lambda e: page.issues.append(str(e)))
    page.set_default_timeout(120000)
    choice = {**dict(backend='gpu' if device else 'cpu', detail='native', side=1280, n=8, bounces=6, fps=60), **settings}
    page.add_init_script(f'localStorage.lumenEngine=JSON.stringify({choice!r})')
    page.goto(url + query)
    page.locator('#load').wait_for(state='hidden')
    page.evaluate(kit)
    page.evaluate(watch)
    connected(page)
    return page


def finder(page):
    """The picture in the finder. The canvas of a device can only be read from the screen."""
    film = page.evaluate('finder.film()')
    if device:
        area = dict(zip(('x', 'y', 'width', 'height'), film['box']))
        bare = '#view *{visibility:hidden!important}#view canvas{visibility:visible!important}'
        film['png'] = base64.b64encode(page.screenshot(clip=area, style=bare)).decode()
    return film


def picture(data):
    return Image.open(BytesIO(base64.b64decode(data)))


def tags(data):
    """Width and height of a DNG, from its first directory."""
    raw = base64.b64decode(data)
    assert raw[:4] == b'II*\0', raw[:4]
    at, = struct.unpack_from('<I', raw, 4)
    count, = struct.unpack_from('<H', raw, at)
    found = {}
    for i in range(count):
        tag, kind, n, value = struct.unpack_from('<HHII', raw, at+2+12*i)
        found[tag] = value & 0xffff if kind == 3 else value
    return found[256], found[257]


def shoot(page, whole=True):
    count = page.evaluate('finder.count()')
    page.keyboard.press('Space')
    return page.evaluate('async([n,w])=>{while(await finder.count()<=n)await finder.wait(250);return finder.last(w)}', [count, whole])


def detail(image):
    """Edges only. Exposure, noise and the tone of a file do not matter."""
    a = np.log1p(np.asarray(image.convert('L'), float))
    pad = np.pad(a, 4, mode='edge')
    k = np.cumsum(np.cumsum(np.pad(pad, ((1, 0), (1, 0))), 0), 1)
    n = 9
    blur = (k[n:, n:]-k[:-n, n:]-k[n:, :-n]+k[:-n, :-n])/n/n
    return a-blur


def lag(a, b, y, x, size, reach=4):
    """Shift of one patch of a inside b, below a pixel, and its correlation."""
    p = a[y:y+size, x:x+size]
    p = p-p.mean()
    score = np.full((2*reach+1, 2*reach+1), -1.)
    for dy in range(-reach, reach+1):
        for dx in range(-reach, reach+1):
            q = b[y+dy:y+dy+size, x+dx:x+dx+size]
            if q.shape != p.shape:
                return None
            q = q-q.mean()
            score[dy+reach, dx+reach] = (p*q).sum()/max(1e-9, np.sqrt((p*p).sum()*(q*q).sum()))
    i, j = np.unravel_index(score.argmax(), score.shape)
    if not (0 < i < 2*reach and 0 < j < 2*reach):
        return (i-reach, j-reach, score[i, j])
    def peak(l, m, r):
        return .5*(l-r)/(l-2*m+r)
    return (i-reach+peak(score[i-1, j], score[i, j], score[i+1, j]),
            j-reach+peak(score[i, j-1], score[i, j], score[i, j+1]), score[i, j])


def compare(label, film, photo, whole=None):
    """Lay the photograph over the finder and measure where features moved."""
    left, top, w, h = film['box']
    seen = picture(film['png'])
    # In a filled window the photograph continues beyond the picture.
    W, H = whole or (w, h)
    k = seen.width/w
    full = photo.convert('RGB').resize((round(W*k), round(H*k)), Image.LANCZOS)
    x0, y0 = (full.width-seen.width)//2, (full.height-seen.height)//2
    # A crop starts on a whole pixel. The middle of an odd margin does not.
    odd = [(full.width-seen.width)/2-x0, (full.height-seen.height)/2-y0]
    a, b = detail(seen.convert('RGB')), detail(full.crop((x0, y0, x0+seen.width, y0+seen.height)))
    size, found = 72, []
    for y in np.linspace(6, seen.height-size-6, 5).astype(int):
        for x in np.linspace(6, seen.width-size-6, 7).astype(int):
            if a[y:y+size, x:x+size].std() < .02:
                continue
            m = lag(a, b, y, x, size)
            if m and m[2] > .45:
                found.append((x, y, (m[1]-odd[0])/k, (m[0]-odd[1])/k, m[2]))
    assert len(found) >= 6, (label, 'only', len(found), 'patches match')
    shift = np.array([[f[2], f[3]] for f in found])
    at = np.array([[f[0], f[1]] for f in found], float)
    middle = np.median(shift, 0)
    # Scale: how the horizontal shift grows from one side to the other.
    grow = np.polyfit(at[:, 0], shift[:, 0], 1)[0] if np.ptp(at[:, 0]) > 200 else 0
    worst = np.sort(np.hypot(*shift.T))[int(len(found)*.9)-1]
    print(f'  {label:34s} finder {w:.0f}×{h:.0f}  photo {photo.width}×{photo.height}  {len(found)} patches, shift',
          f'{middle[0]:+.2f} {middle[1]:+.2f} px, 90 % within {worst:.2f} px, scale {1+grow:.4f}', flush=True)
    assert abs(middle).max() < .5 and worst < 1, (label, middle, worst)
    assert abs(grow) < .003, (label, 'scale', grow)


views = [
    ('street', '?city=tokyo', {}, None, bodies),
    ('street, turned', '?city=tokyo', {}, 'c', [bodies[0], bodies[2]]),
    ('street, filled window', '?city=tokyo', dict(fill=1), None, [bodies[0], bodies[4]]),
    ('macro', '?field=alpine&seed=8322', {}, "finder.tool('lumen_pick',{x:.54,y:.73,action:'macro'})", [bodies[0], bodies[2]]),
    ('macro, filled window', '?field=alpine&seed=8322', dict(fill=1), "finder.tool('lumen_pick',{x:.54,y:.73,action:'macro'})", [bodies[0]]),
    ('slide', '?city=tokyo', {}, "finder.tool('lumen_open',{destination:'slide4'})", [bodies[0], bodies[4]]),
    ('slide, filled window', '?city=tokyo', dict(fill=1), "finder.tool('lumen_open',{destination:'slide4'})", [bodies[0]]),
    ('Earth', '?city=tokyo', {}, "finder.tool('lumen_open',{destination:'earth'})", [bodies[0], bodies[2]]),
    ('Earth, filled window', '?city=tokyo', dict(fill=1), "finder.tool('lumen_open',{destination:'earth'})", [bodies[0]]),
]


def pose(browser, url, cases=views):
    for label, query, settings, step, choice in cases:
        page = start(browser, url, query, **settings)
        if step == 'c':
            page.keyboard.press('c')
        elif step:
            page.evaluate(step)
        if 'Earth' in label:
            page.locator('.efPhoto:enabled').wait_for()
            page.evaluate("finder.tool('lumen_camera',{altitude:3000000})")
        for name, a, b in choice:
            page.evaluate("n=>finder.tool('lumen_camera',{sensor:n})", name)
            page.wait_for_timeout(500)
            page.wait_for_function('finder.settled()', timeout=240000, polling=200)
            page.wait_for_timeout(150)
            film = finder(page)
            _, _, w, h = film['box']
            shot = shoot(page)
            photo = picture(shot['jpeg'])
            assert max(photo.size) > 1270, photo.size
            upright = h > w
            a_, b_ = (b, a) if upright else (a, b)
            assert photo.width*b_ == photo.height*a_, (label, name, photo.size)
            assert tags(shot['raw']) == photo.size, (label, name, tags(shot['raw']), photo.size)
            whole = None
            if settings.get('fill'):
                whole = (h*a_/b_, h) if upright else (w, w*b_/a_)
            compare(f'{label}, {name}', film, photo, whole)
        assert not page.issues, (label, page.issues)
        page.close()
    print('K2 photographs repeat the finder, feature by feature', flush=True)


def files(browser, url):
    page = start(browser, url, '?city=tokyo')
    tool = lambda name, args: page.evaluate("([n,a])=>finder.tool(n,a)", [name, args])
    def cancel(job):
        page.evaluate("id=>lumenMCP.callTool('lumen_job',{id,action:'cancel'})", job['id'])
        page.wait_for_timeout(120)
    for turned in (False, True):
        for (name, a, b), grid in zip(bodies, grids):
            tool('lumen_camera', dict(sensor=name))
            if turned:
                a, b = b, a
            whole = lambda w, h, what: (_ for _ in ()).throw(AssertionError((name, what, w, h))) if w*b != h*a else f'{w}×{h}'
            row = []
            preview = tool('lumen_preview', dict(samples=1, bounces=2))
            image = picture(preview['preview'].split(',')[1])
            assert image.size == (preview['width'], preview['height'])
            row.append('preview '+whole(*image.size, 'preview'))
            photo = tool('lumen_photo', dict(samples=1, bounces=1, wait=False, gallery=False, raw=True, format='png'))
            row.append('photo '+whole(photo['width'], photo['height'], 'photo'))
            cancel(photo)
            film = tool('lumen_video', dict(duration=.2, fps=10, samples=1, bounces=1, wait=False))
            row.append('film '+whole(film['width'], film['height'], 'film'))
            assert film['width'] % 2 == 0 and film['height'] % 2 == 0
            cancel(film)
            print(f'  {name:14s}{"upright" if turned else "":8s} native {grid[1] if turned else grid[0]}×{grid[0] if turned else grid[1]} ', '  '.join(row), flush=True)
        page.keyboard.press('c')
    # The two dialogs that plan several frames name the size they will have.
    tool('lumen_camera', dict(sensor='micro-4-3'))
    page.locator('#sequences').click()
    page.locator('#dialog[open]').wait_for()
    page.wait_for_timeout(500)
    label = page.locator('#dialog').inner_text()
    w, h = next(tuple(map(int, line.split(' · ')[0].split(' × '))) for line in label.split('\n') if ' frames · ' in line and ' × ' in line)
    assert w*3 == h*4, (w, h)
    print('  sequence', w, h, flush=True)
    page.keyboard.press('Escape')
    page.wait_for_timeout(300)
    page.keyboard.press('f')
    page.locator('#scaleFilm').wait_for()
    first = page.locator('#scaleFilm select[name=aspect] option').first.inner_text()
    chosen = page.locator('#scaleFilm select[name=aspect]').input_value()
    assert '4 ∶ 3' in first and chosen == '0', (first, chosen)
    print('  scale film', first, flush=True)
    assert not page.issues, page.issues
    page.close()
    print('K2 every kind of file has the ratio of its body', flush=True)


def native(browser, url):
    """K3: 24 million photosites, exposed in tiles by the software path."""
    page = start(browser, url, 'glass.html?seed=8322', side=-1, n=4)
    begin = time.monotonic()
    shot = shoot(page, False)
    seconds = time.monotonic()-begin
    photo = picture(shot['jpeg'])
    assert photo.size == (6000, 4000), photo.size
    assert tags(shot['raw']) == (6000, 4000)
    # 16 bits a photosite, plus a preview and the directories.
    assert shot['rawBytes'] >= 6000*4000*2, shot['rawBytes']
    small = np.asarray(photo.convert('L').resize((600, 400), Image.BOX), float)
    # The first and the last row of tiles are exposed like the rest.
    rows = small.mean(1)
    assert rows.min() > 4 and small.std() > 12, (rows.min(), small.std())
    assert abs(np.diff(rows)).max() < 25, 'a seam between tiles'
    assert not page.issues, page.issues
    print(f"K3 {photo.width} × {photo.height} at {shot['stats']['n']} samples in {seconds:.0f} s, JPEG {len(shot['jpeg'])*3/4/1e6:.1f} MB, DNG {shot['rawBytes']/1e6:.1f} MB", flush=True)
    page.close()


if __name__ == '__main__':
    parts = dict(pose=pose, files=files, native=native)
    args = sys.argv[1:]
    root = Path(args.pop(0) if args and args[0] not in parts else 'dist').resolve()
    handler = functools.partial(Quiet, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = chromium(pw)
        for name in args or parts:
            parts[name](browser, f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
