"""The viewfinder is the sensor: its shape, its place and what surrounds it.

python tests/viewfinder.py [dist] [shapes] [handover] [furniture] [link]
Without a name every part runs. Set PREVIEWS to a folder for screenshots, and
PLACES to a comma separated list for a part of the furniture.

The browser traces on the processor. GPU holds the flags that give it a real
graphics device, such as GPU='--use-angle=metal --ignore-gpu-blocklist'.
"""
import functools
from http.server import ThreadingHTTPServer
import itertools
import math
import os
from pathlib import Path
import sys
import threading
from playwright.sync_api import sync_playwright
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.
from convergence import Quiet

# Sensor id and the photosites that give each body its shape.
bodies = [('full-frame', 3, 2), ('aps-c', 3, 2), ('micro-4-3', 4, 3),
          ('one-inch', 3, 2), ('medium-format', 4, 3), ('monochrome', 3, 2)]
windows = [(1600, 950), (1280, 720), (2560, 1080), (844, 390), (768, 1024), (390, 844)]
screens = [(360, 640), (390, 844), (844, 390), (768, 1024), (1280, 720), (1600, 950), (2560, 1080)]
# Windows between those, where one layout hands over to the next, and what a
# browser's own bars leave of a tablet or of a phone on its side.
between = [(1240, 610), (1240, 670), (1240, 700), (1024, 700), (1024, 768), (1080, 740), (1180, 750), (1180, 820),
           (1366, 1024), (1440, 900), (1920, 1080), (820, 1180), (412, 915), (932, 430), (932, 378), (844, 342),
           (736, 414), (667, 375), (667, 331), (1240, 860)]

device = os.environ.get('GPU', '').split()


def chromium(pw):
    args = ['--enable-unsafe-webgpu', *device] if device else ['--disable-webgpu']
    return pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'), args=['--disable-dev-shm-usage', *args])


def connected(page):
    """The device joins the processor once its shaders are compiled."""
    if device:
        page.wait_for_function("""async()=>{
           const {rendering:r}=await lumenMCP.callTool('lumen_inspect',{detail:'camera'})
           return r.backend==='WebGPU'&&!r.fallback}""", polling=250, timeout=300000)


kit = """(async()=>{
 const {readings}=await import('./viewfinder.js').catch(()=>({}))
 const $=id=>document.getElementById(id)
 const box=el=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.width,r.height]}
 const frame=()=>new Promise(requestAnimationFrame)
 const wait=ms=>new Promise(r=>setTimeout(r,ms))
 const tool=async(name,args={})=>{
   const r=await lumenMCP.callTool(name,args)
   if(!r.ok)throw Error(name+' '+r.error)
   return r
 }
 // The canvas that shows a picture right now, whichever instrument has it.
 const picture=()=>[...document.querySelectorAll('.efField,.scopeField')].at(-1)??$('screen')
 const gate=()=>$('gate')??$('screen')
 const tab=name=>[...document.querySelectorAll('#tabs button')].find(b=>b.textContent.includes(name)).click()
 const seen=async q=>{
   for(let i=0;i<300;i++){
     const el=document.querySelector(q)
     // Nobody can press what another instrument hides.
     if(el?.checkVisibility({visibilityProperty:true}))return el
     await wait(100)
   }
   throw Error('never saw '+q)
 }
 window.finder={$,box,frame,wait,tool,picture,gate,tab,seen:async q=>!!await seen(q),press:async q=>(await seen(q)).click(),
  shape(){
   const view=$('view'),space=view.querySelector('.stage')??view,film=$('liveGPU').hidden?$('screen'):$('liveGPU')
   return {gate:box(picture()),live:box(film),space:box(space),window:[innerWidth,innerHeight],film:[film.width,film.height]}
  },
  // Every control and reading that is visible, without its containers.
  controls(){
   const view=$('view'),out=[],notice=$('notice')
   // The longest things that the renderer's button, the probe's line and a
   // notice ever say. Only a slide and a tracked surface leave light behind.
   readings?.($('quality').firstChild,'WASM draft · 3840×2160')
   for(const line of document.querySelectorAll('.probeLine')){
     const near=!!line.closest('#matter')||!line.closest('#earthFlight')&&!$('surfaceTools').hidden
     readings?.(line,near?'Scanning transmission electron microscope · 80 keV · λ 4.18 pm · resolves 281 pm · 3,120 electrons per pixel':
       'Camera · 550 nm · resolves 84.6 mm · 127,000 photons per pixel')
     line.parentElement.querySelector('.probeModel').hidden=!near
   }
   // A name on the map is as long as its owner likes.
   if($('specimen').matches('.place'))$('organism').textContent='旧西武渋谷店パーキング館 · Former Seibu Shibuya Department Store Parking Building'
   notice.hidden=false
   notice.textContent='Bring the bee into view, then tap a visible wing or use Track bee'
   for(const el of view.querySelectorAll('button,a,output,input,select,small,label,h1,strong,span,.status,.efHint,.efMeta,#evMeter,#tip,#histogram,#stick,#notice')){
     if(!el.checkVisibility({opacityProperty:true,visibilityProperty:true})||el.closest('dialog,#load,#reticle,#printHint,#pluck,svg'))continue
     const inside=el.parentElement.closest('button,a,label,.status,#tip,#stick,#evMeter,output,h1,strong')
     if(inside&&view.contains(inside))continue
     // Only what is painted: its own text, an icon or a control's box.
     const solid=el.matches('button,a,input,select,#evMeter,#histogram,#stick,#notice')
     if(!solid&&!el.textContent.trim())continue
     // A line of text with buttons in it: each is looked at by itself.
     const own=[...el.childNodes].filter(n=>n.nodeType===3&&n.data.trim()),mixed=el.querySelector('button,a')&&own.length
     let r=el.getBoundingClientRect()
     if(!solid){
       const range=document.createRange()
       range.selectNodeContents(el)
       if(mixed){range.setStartBefore(own[0]);range.setEndAfter(own.at(-1))}
       r=range.getBoundingClientRect()
     }
     // Lines without room are clipped as a whole, and a long text scrolls.
     let {left,top,right,bottom}=r
     for(let p=solid?el.parentElement:el;p!==view;p=p.parentElement){
       if(getComputedStyle(p).overflowY==='visible')continue
       const c=p.getBoundingClientRect()
       left=Math.max(left,c.left);top=Math.max(top,c.top);right=Math.min(right,c.right);bottom=Math.min(bottom,c.bottom)
     }
     if(right-left<2||bottom-top<2)continue
     // A label may end in an ellipsis. It may not spill out of its button.
     const spill=el.matches('button,a')&&getComputedStyle(el).textOverflow!=='ellipsis'?el.scrollWidth-el.clientWidth:0
     out.push({spill,mark:!!el.closest('.efMarks,.efMark'),note:!!el.closest('.efFilm'),name:(el.id?'#'+el.id:'')+(el.className&&typeof el.className==='string'?'.'+el.className.split(' ')[0]:'')+' '+(el.getAttribute('aria-label')||el.textContent.trim()).slice(0,22),
       box:[left,top,right,bottom],beside:!el.closest('.gate,.agentTray,#notice')})
   }
   return out
  },
  // The table behind the probe's line and the facts behind a building's name,
  // each opened and closed again.
  tables(){
   const all=[...document.querySelectorAll('.probeLine')].map(line=>['table',line,line.parentElement.querySelector('.probeTable')])
   return [...all,['facts',$('placeMore'),$('placeFacts')]].filter(([,line])=>line.checkVisibility({visibilityProperty:true})).map(([name,line,table])=>{
     line.click()
     const r=table.getBoundingClientRect(),notice=$('notice')
     const top=(el,x,y)=>el.contains(document.elementFromPoint(x,y))
     // Its middle, and just inside of every edge.
     const free=el=>{
       const {left,top:y,width,height}=el.getBoundingClientRect()
       return [[.5,.5],[.5,.1],[.5,.9],[.1,.5],[.9,.5]].every(([u,v])=>top(el,left+u*width,y+v*height))
     }
     const out={name,table:box(table),text:table.scrollHeight,
       hit:!!r.width&&[[r.left+9,r.top+9],[r.right-9,r.top+9],[r.left+9,r.bottom-9],[r.right-9,r.bottom-9]].every(([x,y])=>top(table,x,y)),
       covered:[...$('view').querySelectorAll('button,#stick')].filter(el=>el.checkVisibility({visibilityProperty:true})&&!free(el)).map(el=>el.id||el.className)}
     // A notice lets a finger through. Here it has to show where it lies.
     notice.hidden=false;notice.style.pointerEvents='auto';out.said=free(notice);notice.style.pointerEvents=''
     line.click()
     return out
   })
  }}
})()"""


def start(browser, url, size, query='?city=tokyo', **context):
    page = browser.new_page(viewport=dict(width=size[0], height=size[1]), **context)
    page.issues = []
    page.on('pageerror', lambda e: page.issues.append(str(e)))
    page.on('console', lambda m: page.issues.append(m.text[:300]) if m.type == 'error' else None)
    page.set_default_timeout(60000)
    page.goto(url + query)
    page.locator('#load').wait_for(state='hidden')
    page.evaluate(kit)
    connected(page)
    return page


def shapes(browser, url):
    """K1: the largest rectangle of the body's own ratio, turned with the window or by hand."""
    page = start(browser, url, windows[0])
    count = 0
    for size in windows:
        page.set_viewport_size(dict(width=size[0], height=size[1]))
        for turned in (False, True):
            page.wait_for_timeout(100)
            for name, a, b in bodies:
                now = page.evaluate("""async name=>{
                   await finder.tool('lumen_camera',{sensor:name});await finder.frame();await finder.frame()
                   for(const m of document.getAnimations())if(m.effect?.target?.closest?.('#view'))m.finish()
                   return finder.shape()}""", name)
                # The film of the last body stays until the new one is exposed.
                if abs(now['film'][0]/now['film'][1]*now['gate'][3]/now['gate'][2]-1) > .02:
                    page.wait_for_function("""()=>{const g=finder.shape();return Math.abs(g.film[0]/g.film[1]*g.gate[3]/g.gate[2]-1)<.02}""")
                    now = page.evaluate('finder.shape()')
                what = (size, name, 'turned' if turned else 'following', now)
                upright = (size[1] > size[0]) != turned
                a_, b_ = (b, a) if upright else (a, b)
                x, y, w, h = now['gate']
                sx, sy, sw, sh = now['space']
                # Exact to the CSS pixel, and exactly the body in the film.
                assert w*b_ == h*a_, what
                assert abs(now['film'][0]*b_-now['film'][1]*a_) <= (a_+b_)/2, what
                assert now['live'] == now['gate'], what
                assert x >= 0 and y >= 0 and x+w <= size[0] and y+h <= size[1], what
                assert x >= sx and y >= sy and x+w <= sx+sw+.01 and y+h <= sy+sh+.01, what
                # Two opposite edges touch, up to one step of the ratio.
                across, down = sw-w, sh-h
                assert across < a_+1 or down < b_+1, what
                # Centred, then set back to a whole CSS pixel.
                assert 0 <= sx+across/2-x < 1 and 0 <= sy+down/2-y < 1, what
                count += 1
            page.keyboard.press('c')
        # Two presses return the camera to following the window.
    assert not page.issues, page.issues
    page.close()
    print(f'K1 {count} frames: {len(windows)} windows, {len(bodies)} bodies, held both ways', flush=True)


# Record where the picture lies and its focal length in CSS pixels, for
# every frame the window paints, whichever instrument draws it.
record = """async()=>{
 const [{Darkroom},{filmScale}]=await Promise.all([import('./darkroom.js'),import('./world.js')])
 const update=Darkroom.prototype.update
 let last=null
 Darkroom.prototype.update=function(s,...rest){last=s;return update.call(this,s,...rest)}
 window.track=[]
 // A flight runs on the clock of the frame, however late its turn comes.
 const step=now=>{
   if(!window.track)return
   const el=finder.picture(),r=finder.box(el)
   if(last&&el.isConnected)track.push({at:now/1000,who:el.className||el.id,box:r,f:filmScale(last,r[2],r[3]),height:last.orbitProjection?last.orbitProjection.pose[15]*1000:last.target[1]})
   requestAnimationFrame(step)
 }
 requestAnimationFrame(step)
}"""


def steady(rows, label, rate=.2):
    """The place never moves and the focal length has no step of its own."""
    assert len(rows) > 5, (label, len(rows))
    places = {tuple(r['box']) for r in rows}
    assert len(places) == 1, (label, places)
    worst = 0
    for a, b in zip(rows, rows[1:]):
        worst = max(worst, abs(b['f']/a['f']-1))
    assert worst < rate, (label, 'focal step', worst)
    return worst


def handover(browser, url):
    """K4: no instrument, dialog or landing moves the picture in one step."""
    size = (1280, 720)
    page = start(browser, url, size)
    run = page.evaluate
    run(record)
    take = lambda: run("()=>{const t=track.splice(0);return t}")
    # Dialogs, the kit and the quality panel open over an unmoved picture.
    for opener in ('#bag', '#quality', '#world', '#gallery', '#guide'):
        if not page.locator(opener).is_visible():
            page.evaluate("id=>document.querySelector(id).click()", opener)
        else:
            page.locator(opener).click()
        page.locator('#dialog[open]').wait_for()
        page.wait_for_timeout(250)
        page.keyboard.press('Escape')
        page.wait_for_timeout(250)
        assert not page.locator('#dialog[open]').count(), opener
        print('K4', opener, 'largest focal step', steady(take(), opener, 1e-9), flush=True)
    # The full view grows out of the frame. Step its clock instead of waiting.
    before = run("finder.box(finder.gate())")
    track = run("""()=>{
      finder.$('clean').click()
      const all=finder.gate().getAnimations(),out=[]
      if(!all.length)return []
      const end=all[0].effect.getComputedTiming().endTime
      for(const m of all)m.pause()
      for(let t=0;t<=end;t+=end/20){for(const m of all)m.currentTime=Math.min(t,end-.001);out.push(finder.box(finder.gate()))}
      for(const m of all)m.finish()
      out.push(finder.box(finder.gate()))
      return out}""")
    assert len(track) > 20, 'the full view cuts to its new size'
    assert max(abs(a-b) for a, b in zip(before, track[0])) < 1.01, (before, track[0])
    grown = track[-1][2]-track[0][2]
    assert grown > 100
    for a, b in zip(track, track[1:]):
        assert abs(b[2]-a[2]) < .25*grown, (a, b)
        assert abs(b[2]/b[3]-track[0][2]/track[0][3]) < .01, 'the frame changed shape'
    page.keyboard.press('h')
    page.wait_for_timeout(500)
    take()
    # The microscope and the map borrow the same frame.
    run("finder.tool('lumen_open',{destination:'slide4'})")
    page.locator('.scopeField').wait_for()
    page.wait_for_timeout(400)
    page.keyboard.press('Escape')
    page.wait_for_timeout(600)
    rows = take()
    assert {'scopeField', 'screen'} <= {r['who'] for r in rows}, {r['who'] for r in rows}
    assert len({tuple(r['box']) for r in rows}) == 1, {tuple(r['box']) for r in rows}
    print('K4 microscope opens and closes in the same frame,', len(rows), 'frames', flush=True)
    # One landing, from orbit into the street, sampled at every paint.
    run("finder.tool('lumen_open',{destination:'earth'})")
    page.locator('.efPhoto:enabled').wait_for()
    run("finder.tool('lumen_camera',{altitude:1500})")
    page.wait_for_timeout(400)
    take()
    page.locator('.efGo').click()
    page.locator('#earthFlight').wait_for(state='detached')
    page.wait_for_timeout(1500)
    rows = take()
    kinds = [r['who'].split(' ')[0] for r in rows]
    assert 'efField' in kinds and 'screen' in kinds, set(kinds)
    cut = kinds.index('screen')
    near = rows[max(0, cut-12):cut+24]
    # The scale of the ground is the focal length over the height. It never
    # changes faster than the cruise of the flight, 2.05 in the logarithm a
    # second. Loading the street may take time, but nothing jumps after it.
    # What a frame shows was computed after the look at the frame before it.
    # That one frame matters less the longer the stretch.
    for i, j in itertools.combinations(range(1, len(near)), 2):
        before, a, b = near[i-1], near[i], near[j]
        step = abs(math.log(b['height']*a['f']/(a['height']*b['f'])))
        assert step < 2.06*(b['at']-before['at']), ('landing', step, j-i, before, a, b)
    print('K4 landing', len(rows), 'frames, focal length at the handover',
          [round(r['f'], 1) for r in rows[cut-3:cut+3]], 'largest step', round(steady(near, 'landing', .03), 4),
          'heights', [round(r['height']) for r in rows[cut-3:cut+3]], flush=True)
    assert not page.issues, page.issues
    page.close()


def overlaps(rows, frame, beside, size, view):
    bad = []
    for i, p in enumerate(rows):
        a = p['box']
        if p['spill'] > 1:
            bad.append(('does not fit its button', p['name'], p['spill']))
        if a[0] < -.5 or a[1] < -.5 or a[2] > size[0]+.5 or a[3] > size[1]+.5:
            bad.append(('outside the window', p['name'], [round(v) for v in a]))
        # The finder ends where the dials begin, and cuts what does not fit.
        elif a[1] < view[1]-.5 or a[3] > view[1]+view[3]+.5:
            bad.append(('cut off', p['name'], [round(v) for v in a], 'the finder ends at', round(view[1]+view[3])))
        if beside and p['beside']:
            x = min(a[2], frame[0]+frame[2])-max(a[0], frame[0])
            y = min(a[3], frame[1]+frame[3])-max(a[1], frame[1])
            if x > .5 and y > .5:
                bad.append(('over the picture', p['name'], [round(v) for v in a]))
        for q in rows[i+1:]:
            b = q['box']
            # The note of an exposure is a solid slip laid over the globe's marks.
            if p['mark'] and q['note'] or p['note'] and q['mark']:
                continue
            x, y = min(a[2], b[2])-max(a[0], b[0]), min(a[3], b[3])-max(a[1], b[1])
            if x > 1 and y > 1:
                bad.append(('overlap', p['name'], q['name'], round(x), round(y)))
    return bad


def furniture(browser, url):
    """K5: controls use the free margins, and nothing covers anything."""
    folder, only = os.environ.get('PREVIEWS'), os.environ.get('PLACES')
    places = [
        ('street', '?city=tokyo', []),
        # Flowers within reach put a button beside the compass.
        ('flowers near', '?city=paris', []),
        ('a building', '?city=paris', ['tap']),
        ('a building on foot', '?city=paris', ["finder.$('walk').click()", 'tap']),
        ('macro', '?city=tokyo', ["finder.tool('lumen_pick',{x:.5,y:.6,action:'macro'})"]),
        ('studio macro', '?city=tokyo', ["finder.tool('lumen_open',{destination:'neon'})", "finder.tool('lumen_pick',{x:.5,y:.6,action:'macro'})"]),
        ('portrait macro', '?city=tokyo', ["finder.tool('lumen_open',{destination:'portrait'})", "finder.tool('lumen_pick',{x:.5,y:.6,action:'macro'})", "finder.tab('Light')"]),
        ('silk macro', '?city=tokyo', ["finder.tool('lumen_open',{destination:'nocturne'})", "finder.tool('lumen_pick',{x:.5,y:.6,action:'macro'})"]),
        ('garden macro', '?city=tokyo', ["finder.tool('lumen_open',{destination:'flowers'})", "finder.tool('lumen_pick',{x:.5,y:.6,action:'macro'})", "finder.tab('Garden')"]),
        ('walking', '?city=tokyo', ["finder.$('walk').click()"]),
        ('histogram', '?city=tokyo', ["finder.$('hist').click()"]),
        ('walking by it', '?city=tokyo', ["finder.$('hist').click()", "finder.$('walk').click()"]),
        ('light', '?city=tokyo', ["finder.tab('Light')"]),
        ('objects', '?city=tokyo', ["finder.tab('Objects')"]),
        ('an object', '?city=tokyo', ["finder.tool('lumen_edit',{action:'add',shape:'Sphere',depth:%d})" % d for d in (6, 9)] + ["finder.tab('Objects')"]),
        ('flower', '', ["finder.press('#earthFlight .efGo:enabled')", "finder.press('#macroHere')", "finder.seen('#lockBee')"]),
        ('drop', 'drop.html', []),
        ('swimming', 'drop.html', ["finder.$('walk').click()"]),
        ('4:3 body', '?city=tokyo', ["finder.tool('lumen_camera',{sensor:'micro-4-3'})"]),
        ('garden', 'flowers.html', []),
        ('silk', 'nocturne.html', []),
        ('studio', '?city=tokyo', ["finder.tool('lumen_open',{destination:'portrait'})"]),
        ('pool', '?city=tokyo', ["finder.tool('lumen_open',{destination:'sun-pool'})", "finder.tab('Water')"]),
        ('earth', '?city=tokyo', ["finder.tool('lumen_open',{destination:'earth'})"]),
        ('earth, photographed', '?city=tokyo', ["finder.tool('lumen_open',{destination:'earth'})", 'expose']),
        ('slide', '?city=tokyo', ["finder.tool('lumen_open',{destination:'slide4'})"]),
    ]
    problems, looked = [], 0
    for name, query, steps in places:
        if only and name not in only.split(','):
            continue
        page = start(browser, url, screens[-1], query)
        for step in steps:
            if step == 'expose':
                page.locator('.efPhoto:enabled').click()
                page.locator('.efReview').wait_for()
                continue
            if step == 'tap':
                x, y, w, h = page.evaluate("finder.box(finder.picture())")
                page.mouse.click(x+w*.55, y+h*.35)
                page.locator('#placeMore').wait_for()
                continue
            page.evaluate(step)
            if 'earth' in name:
                page.locator('.efPhoto:enabled').wait_for()
        page.locator('#load').wait_for(state='hidden')
        page.wait_for_timeout(600)
        for size in screens+between:
            page.set_viewport_size(dict(width=size[0], height=size[1]))
            # A phone held one way can hold the camera the other way.
            for turned in (False, True) if min(size) < 400 and name in ('street', 'a building', 'earth', 'slide') else (False,):
                if turned:
                    page.keyboard.press('c')
                page.wait_for_timeout(350)
                rows = page.evaluate("finder.controls()")
                assert len(rows) > 5, (name, size, len(rows))
                assert 'a building' not in name or any('#placeMore' in r['name'] for r in rows), (name, size, 'the card is gone')
                frame, margin, beside, view = page.evaluate("""()=>{const v=finder.$('view')
                   return [finder.box(finder.picture()),v.dataset.margin??'',v.hasAttribute('data-beside'),finder.box(v)]}""")
                bad = overlaps(rows, frame, beside, size, view)
                if 'a building' in name:
                    card, named = page.evaluate("['specimen','organism'].map(id=>finder.box(finder.$(id)))")
                    if named[2] < 60 or margin == 'stack' and card[3] > 40:
                        bad.append(('no room for a name', [round(v) for v in named], 'or no line of its band', round(card[3])))
                    # Nothing looks out from under the card.
                    for r in rows:
                        a = r['box']
                        if not r['name'].startswith(('#organism', '#placeMore', '#hideSubject', '#notice')) and \
                                min(a[2], card[0]+card[2])-max(a[0], card[0]) > 1 and min(a[3], card[1]+card[3])-max(a[1], card[1]) > 1:
                            bad.append(('under the card', r['name'], [round(v) for v in a]))
                # What a line or a name opens lies inside the finder, on top of
                # everything there. Nobody reads the first while walking.
                for opened in page.evaluate("finder.tables()"):
                    if opened['name'] == 'table' and name in ('walking', 'walking by it', 'swimming', 'a building on foot'):
                        continue
                    x, y, w, h = opened['table']
                    said = opened['name'], [round(v) for v in opened['table']]
                    if x < view[0]-.5 or y < view[1]-.5 or x+w > view[0]+view[2]+.5 or y+h > view[1]+view[3]+.5:
                        bad.append(('outside the finder', *said))
                    if h < min(100, opened['text']) or w < 240 or not opened['hit']:
                        bad.append(('hard to read', *said, opened['hit']))
                    # The facts of a place leave every button free. Beside a
                    # picture they may cover the other column of a small window.
                    if opened['name'] == 'facts' and (not opened['said'] or opened['covered'] and not beside):
                        bad.append(('under the facts', opened['covered'], 'and a notice' * (not opened['said']), said[1]))
                free = max(frame[0], 0)
                # Three times a tool's width is room for a column. A phone on its
                # side is too low for a narrow one and needs a wider margin.
                room = 170 if frame[3] < 430 else 94
                assert beside or free < room, (name, size, 'a free margin of', free, 'stays empty')
                for b in bad:
                    problems.append((name, size, margin, *b))
                looked += 1
                if folder:
                    page.screenshot(path=str(Path(folder)/f'{name}-{size[0]}x{size[1]}{"-turned" if turned else ""}.jpg'), quality=88, type='jpeg')
                if turned:
                    page.keyboard.press('c')
        problems += [(name, issue) for issue in page.issues]
        page.close()
    for p in problems:
        print('  ', *p, flush=True)
    assert not problems, f'{len(problems)} problems in {looked} layouts'
    print(f'K5 {looked} layouts at {len(screens)+len(between)} window sizes without a collision', flush=True)


def link(browser, url):
    """A turned camera travels in its link. Every other link follows the window."""
    page = start(browser, url, (1280, 720))
    page.keyboard.press('c')
    page.wait_for_timeout(300)
    hash_ = page.evaluate("""async()=>{
       let copied='';Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async v=>{copied=v}}})
       finder.$('share').click();await finder.wait(500)
       const field=[...document.querySelectorAll('#dialog input,#dialog textarea')].map(i=>i.value).find(v=>/#v=/.test(v))
       return field||copied}""")
    assert '#v=' in hash_, hash_
    shape = lambda p: (lambda g: g['gate'][2] < g['gate'][3])(p.evaluate("finder.shape()"))
    assert shape(page)
    other = browser.new_page(viewport=dict(width=1280, height=720))
    other.goto(hash_)
    other.locator('#load').wait_for(state='hidden')
    other.evaluate(kit)
    assert shape(other), 'the link lost the turned camera'
    other.keyboard.press('c')
    other.wait_for_timeout(300)
    assert not shape(other)
    other.set_viewport_size(dict(width=500, height=900))
    other.wait_for_timeout(300)
    assert shape(other), 'a camera turned back no longer follows the window'
    other.close()
    page.close()
    print('A turned camera is kept in the link', flush=True)


if __name__ == '__main__':
    args = sys.argv[1:]
    root = Path(args.pop(0) if args and args[0] not in ('shapes', 'handover', 'furniture', 'link') else 'dist').resolve()
    parts = dict(shapes=shapes, handover=handover, furniture=furniture, link=link)
    handler = functools.partial(Quiet, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = chromium(pw)
        for name in args or parts:
            parts[name](browser, f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
