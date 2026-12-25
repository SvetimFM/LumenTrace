"""The subject stays sharp: the audit of v29's showcases as a control.

python tests/focus.py [dist] [open] [zoom] [modes] [move] [panes] [late] [ring] [motor] [props] [slides] [daily] [n/m] [destination ...]
Without a part every part runs. n/m takes the n-th of m shares of the destinations.
With GPU set as in viewfinder.py the finder runs on WebGPU.
The disc of every blur is computed here from the formula of a thin lens, and every
depth comes from a ray of the kernel, never from what the autofocus believes.
"""
import functools
from http.server import ThreadingHTTPServer
import json
import math
from pathlib import Path
import sys
import threading
from playwright.sync_api import sync_playwright
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.
from convergence import Quiet
from viewfinder import chromium, connected

kit = """(async()=>{
 const {Darkroom}=await import('./darkroom.js'),update=Darkroom.prototype.update
 // A long walk moves the origin of the scene along. Points are compared in the world.
 const world=(p,s=current)=>[p[0]+(s?.ox||0),p[1],p[2]+(s?.oz||0)]
 let room=null,current=null,film=null
 // Every picture that the finder is asked for, with the camera it is taken
 // by. The packet holds the distance that the lens is set to.
 Darkroom.prototype.update=function(...a){
   room??=this;current=a[0]
   const r=update.apply(this,a),s=current,shown=room.packed?.[35]
   film?.push({t:performance.now(),shown:shown>=1e7?1000:shown,goal:s.focus,lens:s.lens,stop:s.stop,
     eye:s.distance?null:world(s.target),yaw:s.yaw,pitch:s.pitch,distance:s.distance,target:world(s.target),macro:!!s.inspect})
   return r
 }
 const $=id=>document.getElementById(id),pic=$('screen')
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),frame=()=>new Promise(requestAnimationFrame)
 pic.setPointerCapture=pic.releasePointerCapture=()=>{}
 const tool=async(name,args={})=>{
   const r=await lumenMCP.callTool(name,args)
   if(!r.ok)throw Error(name+' '+JSON.stringify(args)+' '+r.error)
   return r
 }
 // Mouse events carry whole pixels. Every ray of the test goes through the same ones.
 const at=(x,y)=>{
   const r=pic.getBoundingClientRect(),X=Math.round(r.left+x*r.width),Y=Math.round(r.top+y*r.height)
   return {X,Y,x:X-r.left,y:Y-r.top}
 }
 const send=(type,x,y,o={})=>{
   const {X,Y}=at(x,y)
   pic.dispatchEvent(new (type==='wheel'?WheelEvent:PointerEvent)(type,{bubbles:true,cancelable:true,clientX:X,clientY:Y,
     pointerId:7,isPrimary:true,button:0,buttons:type==='pointerup'?0:1,pointerType:'mouse',...o}))
 }
 window.probe={$,wait,frame,tool,send,get room(){return room},get scene(){return current},
  // A macro closes a virtual pupil on its way in. Read how far it is open.
  camera:async()=>{
   const {camera}=await tool('lumen_inspect',{detail:'camera'}),d=current?.inspect
   return {...camera,position:world(camera.position),close:!current?.optic&&[9,13].includes(current?.type),pupil:d?.deep?1-(d.relay??1):1}
  },
  // What a ray through this place meets: the depth on the axis, or null for the sky.
  async see(x,y,surface=false){
   for(let k=0;k<40;k++){
     const px=at(x,y),hit=await room.pick(px.x,px.y,0,false,{surface})
     if(hit)return {depth:hit[0]===-2?null:hit[1],at:world([hit[2],hit[3],hit[4]],hit.observation?.scene()),kind:hit[5],id:hit[0]}
     await wait(100)
   }
   throw Error('No answer from the depth query')
  },
  // Where the subject of a macro is, and how far before the lens its surface
  // stands. A question has the rays of the whole frame, and none of them runs
  // through the narrow window of a macro. The middle one is the axis: let it
  // leave from where it leads through the subject.
  async subject(){
   const s=current,d=s.inspect,{forward}=await probe.camera(),{width,height}=pic.getBoundingClientRect()
   const behind=forward.map((v,i)=>v*d.distance-d.point[i]+s.target[i])
   const hit=await room.pick(width/2,height/2,0,false,{behind,surface:true})
   return {at:world(d.point,s),depth:hit&&hit[0]!==-2?hit[1]:null}
  },
  async tap(x,y,o){send('pointerdown',x,y,o);send('pointerup',x,y,o);await wait(30)},
  async wheel(x,y,ticks,sign=-1,gap=28){for(let k=0;k<ticks;k++){send('wheel',x,y,{deltaY:sign*120});await wait(gap)}},
  async drag(x,y,dx,dy,steps=12,o){
   send('pointerdown',x,y,o)
   for(let k=1;k<=steps;k++){send('pointermove',x+dx*k/steps,y+dy*k/steps,o);await frame()}
   send('pointerup',x+dx,y+dy,o)
  },
  // Two fingers that start at a distance of `from` pixels and end at `to`.
  async pinch(x,y,from,to,steps=16){
   const {X,Y}=at(x,y),finger=(type,id,s)=>pic.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,
     clientX:X+s,clientY:Y,pointerId:id,isPrimary:id===21,button:0,buttons:type==='pointerup'?0:1,pointerType:'touch'}))
   finger('pointerdown',21,-from/2);finger('pointerdown',22,from/2)
   for(let k=1;k<=steps;k++){
     const gap=from*(to/from)**(k/steps)
     finger('pointermove',21,-gap/2);finger('pointermove',22,gap/2);await frame()
   }
   finger('pointerup',21,-to/2);finger('pointerup',22,to/2)
  },
  key(type,code,o){(document.activeElement??document.body).dispatchEvent(new KeyboardEvent(type,{key:code,code:'Key'+code.toUpperCase(),bubbles:true,cancelable:true,...o}))},
  // All pictures of the finder while something happens, and a while after.
  async film(act,after=0){
   const s=current,start=performance.now(),first=room.packed[35]
   film=[{t:start,shown:first>=1e7?1000:first,goal:s.focus,lens:s.lens,stop:s.stop,eye:s.distance?null:world(s.target),
     yaw:s.yaw,pitch:s.pitch,distance:s.distance,target:world(s.target),macro:!!s.inspect}]
   await act();await wait(after)
   const out=film.map(f=>({...f,t:f.t-start}));film=null
   return out
  },
  // Until the finder rests: no movement of the lens, no open question.
  async rest(quiet=700,limit=15000){
   let last='',before='',since=performance.now(),start=since
   while(performance.now()-start<limit){
     const c=await probe.camera(),key=[c.lens,c.focus,c.position,c.forward,c.field].join()
     if(key!==last){before=last;last=key;since=performance.now()}
     if(performance.now()-since>quiet)return c
     await wait(60)
   }
   throw Error(`The camera never came to rest: ${before} -> ${last} at ${current?.time} s`)
  }}
})()"""


def blur(c, depth, focus=None):
    """The disc of a thin lens over the tolerated one: 1/1500 of the sensor's diagonal."""
    f, F, w, h = c['lens'], (focus or c['focus'])*1000, *c['sensorMM']
    far = 1/(depth*1000) if depth else 0
    near = 0 if 999e3 <= F <= 1e6 and c['optic'] == 'zoom' else 1/F
    return c['pupil']*abs(near-far)*F/max(F-f, 1e-9)*f*f/c['aperture']/(math.hypot(w, h)/1500)


def start(browser, url, query='?city=tokyo', size=(1200, 800), tools=True, **context):
    page = browser.new_page(viewport=dict(width=size[0], height=size[1]), **context)
    page.issues = []
    page.on('pageerror', lambda e: page.issues.append(str(e)))
    page.on('console', lambda m: page.issues.append(m.text[:300]) if m.type in ('error', 'warning') else None)
    page.set_default_timeout(120000)
    page.goto(url + query)
    page.locator('#load').wait_for(state='hidden')
    if tools:
        page.wait_for_function('!!window.lumenMCP')
    page.evaluate(kit)
    page.wait_for_function('!!window.probe')
    if tools:
        page.evaluate('()=>lumenMCP.callTool("lumen_inspect",{detail:"camera"})')
        connected(page)
    return page


def places(page):
    return page.evaluate("""async()=>(await probe.tool('lumen_inspect',{detail:'all'})).destinations.map(d=>d.id)
     .filter(id=>id!=='earth'&&!id.startsWith('slide'))""")


def enter(page, name, **more):
    # A destination that is open already keeps its present view.
    for place in ('lab' if name != 'lab' else 'glass', name):
        page.evaluate("""async([name,more])=>{await probe.tool('lumen_open',{destination:name,...more});await probe.wait(300)}""", [place, more if place == name else {}])
    page.wait_for_function('!!probe.room')
    connected(page)


grid = [((i+.5)/9, (j+.5)/6) for j in range(6) for i in range(2, 7)]


def survey(page, surface=False):
    """The nearest and the farthest thing that can be seen."""
    seen = page.evaluate("""async([cells,surface])=>{const out=[];for(const [x,y] of cells)out.push(await probe.see(x,y,surface));return out}""", [grid, surface])
    rows = sorted((s['depth'], p) for s, p in zip(seen, grid) if s['depth'])
    return rows


portion = lambda rows: rows


def same(a, b, eye=2e-5, turn=2e-4, focus=2e-4):
    """Whether two readings of the camera are the same picture."""
    return (max(abs(p-q) for p, q in zip(a['position'], b['position'])) <= eye and a['lens'] == b['lens']
            and abs(a['yaw']-b['yaw']) <= turn and abs(a['pitch']-b['pitch']) <= turn
            and abs(1/a['focus']-1/b['focus']) <= focus and bool(a.get('macro')) == bool(b.get('macro')))


def undo(page):
    page.keyboard.press('ControlOrMeta+z')
    return page.evaluate('probe.rest()')


def read(c):
    m = c.get('macro')
    return f"{c['lens']:g} mm at {c['focus']:.4g} m" + (f" macro {c['field']:.3g} m" if m else '')


def zoom(browser, url, names):
    """A2: towards what is under the pointer, from the wide view into a macro and back."""
    page = start(browser, url)
    bad = []
    for name in portion(names or places(page)):
        enter(page, name)
        first = page.evaluate('probe.rest()')
        rows = survey(page)
        if not rows:
            print(f'{name:16} nothing to focus on', flush=True)
            continue
        for label, (depth, (x, y)) in (('far', rows[-1]), ('near', rows[0])):
            # The glass is only the subject when the lens is set to it.
            pane = page.evaluate('([x,y])=>probe.see(x,y,true)', [x, y])['depth']
            glass = bool(pane) and blur(first, pane) < 1 < blur(first, depth)
            aim = page.evaluate('([x,y,s])=>probe.see(x,y,s)', [x, y, glass])
            line, wrong = [], []

            def on(ticks):
                page.evaluate('([x,y,n])=>probe.wheel(x,y,n)', [x, y, ticks])
                c = page.evaluate('probe.rest()')
                if c.get('macro'):
                    subject = page.evaluate('probe.subject()')
                    now, away = subject['depth'], math.dist(subject['at'], aim['at'])
                    if away > .1+1e-3*aim['depth']:
                        wrong.append(f"the macro stands {away:.3g} m from the place it was shown, {aim['depth']:.0f} m away")
                else:
                    now = page.evaluate('([x,y,s])=>probe.see(x,y,s)', [x, y, glass])['depth']
                off = blur(c, now)
                line.append(f"{read(c)} | {now and round(now, 4)} {off:.2f}")
                if off > 1:
                    wrong.append(f'{off:.1f} times the tolerance after {ticks} more ticks')
                # A macro has a closed pupil. The surface must still be there.
                if c.get('macro') and not (now and .5 < now/c['focus'] < 1.5):
                    wrong.append(f"the macro stands at {c['focus']:.3g} m from its subject and sees {now}")
                if page.evaluate("document.getElementById('surfaceBack').checkVisibility()") != bool(c.get('macro')):
                    wrong.append('the way back out of a macro is ' + ('hidden' if c.get('macro') else 'shown without one'))
                return c
            on(6)
            on(8)
            page.evaluate('([x,y])=>probe.wheel(x,y,14,1)', [x, y])
            back = page.evaluate('probe.rest()')
            if not same(first, back):
                wrong.append('the way back ends at ' + read(back) + ' instead of ' + read(first))
            on(44)
            for _ in range(4):
                again = undo(page)
            if not same(first, again):
                wrong.append('undo ends at ' + read(again) + ' instead of ' + read(first))
                enter(page, name)
                first = page.evaluate('probe.rest()')
            print(f"{name:14} {label:4} {depth:8.3f} m{' glass' if glass else ''} from {read(first)}: " + ', '.join(line), *[' <- '+w for w in wrong], flush=True)
            bad += [f'{name} {label}: {w}' for w in wrong]
    issues = [i for i in page.issues if 'No available adapters' not in i]
    if issues:
        print(*issues, sep='\n')
    page.close()
    return bad


def basis(yaw, pitch):
    c, s, a, b = math.cos(yaw), math.sin(yaw), math.cos(pitch), math.sin(pitch)
    return (s*a, -b, c*a), (c, 0, -s), (s*b, a, c*b)


def dot(a, b):
    return sum(p*q for p, q in zip(a, b))


def where(c, point, view):
    """The place of a point in the finder, in pixels, and its depth on the axis."""
    f, r, u = basis(math.radians(c['yaw']), -math.radians(c['pitch']))
    v = [p-q for p, q in zip(point, c['position'])]
    (a, b), (w, h) = c['sensorMM'], view
    k = max(max(w, h)/a, min(w, h)/b)*c['lens']/dot(v, f)
    # A close lens stands farther from its film.
    if c['close']:
        k /= 1-c['lens']/(1000*c['focus'])
    return w/2+dot(v, r)*k, h/2-dot(v, u)*k, dot(v, f)


def gate(page):
    return page.evaluate("()=>[probe.$('screen').clientWidth,probe.$('screen').clientHeight]")


def switch(page, mode):
    return page.evaluate("""mode=>{const b=document.querySelector('[data-mode="'+mode+'"]');if(!b||b.hidden)return false;b.click();return true}""", mode)


def see(page, x, y, surface=False):
    return page.evaluate('([x,y,s])=>probe.see(x,y,s)', [x, y, surface])


def report(name, line, wrong):
    print(f'{name:16} {line}', *[' <- '+w for w in wrong], flush=True)
    return [f'{name}: {w}' for w in wrong]


studios = ['glass', 'blue-hour', 'studio', 'lab', 'sun-pool', 'neon', 'afterglow', 'portrait', 'macro', 'flowers', 'nocturne', 'rain-glass']


def opening(browser, url, names):
    """A1: every showcase opens with something in the middle in focus, and leaves it alone."""
    page = start(browser, url)
    bad = []
    for name in portion(names or places(page)):
        for seed in [None, 1234, 98765] if name in studios else [None]:
            enter(page, name, **({'seed': seed} if seed else {}))
            first = page.evaluate('probe.camera()')
            rows = survey(page) + survey(page, True)
            # Nobody has touched the camera. Its focus must not move.
            page.wait_for_timeout(2500)
            later = page.evaluate('probe.camera()')
            depth, off = min(((d, blur(first, d)) for d, _ in rows), key=lambda r: r[1], default=(None, 0))
            wrong = []
            if off > 1:
                wrong.append(f'the best thing in the middle is {off:.1f} times out of focus')
            if later['focus'] != first['focus']:
                wrong.append(f"the focus went from {first['focus']} to {later['focus']} m by itself")
            bad += report(name, f"{seed or '':6} {read(first)}, f/{first['aperture']:g}: sharp at {depth and round(depth, 3)} m, {off:.2f}", wrong)
    page.close()
    return bad


def modes(browser, url, names):
    """A2: the wheel, two fingers and the dial zoom alike in every mode."""
    page = start(browser, url)
    bad = []

    def settled():
        # Silk plays as soon as its mode is chosen or a finger holds it, and
        # the lens goes with it.
        page.evaluate("()=>{const b=probe.$('runSilk');if(!b.hidden&&b.textContent.includes('Freeze'))b.click()}")
        return page.evaluate('probe.rest()')

    for name in portion(names or ['glass', 'flowers', 'portrait', 'macro', 'nocturne', 'rain-glass', 'cafe', 'tokyo', 'grove']):
        enter(page, name)
        for mode in ['Liquid', 'Garden', 'Silk', 'Camera', 'Street', 'Light', 'Water', 'Objects', 'Film']:
            if not switch(page, mode):
                continue
            first, view = settled(), gate(page)
            rows = survey(page)
            depth, (x, y) = rows[2*len(rows)//3]
            pane = see(page, x, y, True)['depth']
            glass = bool(pane) and blur(first, pane) < 1 < blur(first, depth)
            point = see(page, x, y, glass)['at']
            done, wrong = [], []
            for way in ['wheel', 'pinch']:
                go = {'wheel': ['([x,y])=>probe.wheel(x,y,3)', '([x,y])=>probe.wheel(x,y,3,1)'],
                      'pinch': ['([x,y])=>probe.pinch(x,y,120,260)', '([x,y])=>probe.pinch(x,y,260,120)']}[way]
                page.evaluate(go[0], [x, y])
                c = settled()
                off = blur(c, see(page, x, y, glass)['depth'])
                if c['lens'] == first['lens'] and apart(c, first) < 1e-3 and not c.get('macro'):
                    wrong.append(f'{way} does nothing in {mode}')
                if off > 1:
                    wrong.append(f'{way} in {mode}: {off:.1f} times the tolerance at {read(c)}')
                if not c.get('macro'):
                    px, py, _ = where(c, point, view)
                    gap = math.hypot(px-x*view[0], py-y*view[1])
                    # The glass of a prime moves its picture a little when it is focused.
                    if gap > (3 if c['optic'] == 'zoom' else 12):
                        wrong.append(f'{way} in {mode}: the point slips by {gap:.1f} px')
                page.evaluate(go[1], [x, y])
                back = settled()
                if not same(first, back, eye=1e-4, turn=2e-3, focus=2e-3):
                    wrong.append(f'{way} back in {mode} ends at {read(back)}')
                done.append(f'{way} {read(c)} {off:.2f}')
            bad += report(name, f'{mode:8} {depth:7.2f} m: ' + ', '.join(done), wrong)
    page.close()
    return bad


def apart(a, b):
    return math.dist(a['position'], b['position'])


def moving(browser, url, names):
    """A3: the subject stays sharp while the camera moves, and hands over when it leaves."""
    page = start(browser, url)
    bad = []
    for name in portion(names or places(page)):
        enter(page, name)
        switch(page, 'Camera')
        rows = survey(page)
        # What lies closest to the middle, but not so close that it fills the frame.
        depth, (x, y) = min(rows, key=lambda r: math.dist(r[1], (.5, .5)))
        page.evaluate('([x,y])=>probe.tap(x,y)', [x, y])
        page.evaluate('probe.rest()')
        view, wrong, line = gate(page), [], []
        c = page.evaluate('probe.camera()')
        here = [see(page, x, y), see(page, x, y, True)]
        here = min(here, key=lambda s: blur(c, s['depth']))
        point, off = here['at'], blur(c, here['depth'])
        line.append(f"tap {here['depth'] and round(here['depth'], 3)} m {off:.2f}")
        if off > 1:
            wrong.append(f'the tap is {off:.1f} times out of focus')
        # The organisms of the drop swim, and the lens goes with them.
        still = name != 'drop'
        urban = page.evaluate('()=>probe.scene.type===6')
        moves = [('turn', 'probe.drag(.5,.5,.10,.05)'), ('slide', 'probe.drag(.5,.5,-.05,.04,12,{shiftKey:true})')]
        if urban:
            moves += [('walk', """(async()=>{probe.$('walk').click();await probe.wait(100);probe.key('keydown','w');await probe.wait(450);probe.key('keyup','w');probe.key('keydown','e');await probe.wait(250);probe.key('keyup','e');await probe.wait(300);probe.$('walk').click()})()""")]
        for label, act in moves:
            film = page.evaluate('()=>probe.film(()=>%s,120)' % act)
            worst, frames = 0, 0
            for f in film if still else []:
                k = dict(c, lens=f['lens'], focus=f['goal'], yaw=math.degrees(f['yaw']), pitch=-math.degrees(f['pitch']))
                axis = basis(f['yaw'], f['pitch'])[0]
                k['position'] = f['eye'] or [t-f['distance']*a for t, a in zip(f['target'], axis)]
                px, py, z = where(k, point, view)
                if z <= 0 or not (0 < px < view[0] and 0 < py < view[1]):
                    break
                worst, frames = max(worst, blur(k, z)), frames+1
            now = page.evaluate('probe.rest()')
            px, py, z = where(now, point, view)
            inside = z > 0 and .02 < px/view[0] < .98 and .02 < py/view[1] < .98
            end = blur(now, z) if inside and still else 0
            line.append(f'{label} {frames} frames {max(worst, end):.2f}')
            if apart(now, c) < 1e-6 and abs(now['yaw']-c['yaw']) < 1e-6:
                wrong.append(f'{label} does not move the camera')
            if max(worst, end) > 1.02:
                wrong.append(f'{label}: the subject is {max(worst, end):.1f} times out of focus')
        if not still:
            x, y = page.evaluate("""()=>{const [m,g]=['reticle','screen'].map(k=>probe.$(k).getBoundingClientRect())
             return [(m.left+m.width/2-g.left)/g.width,(m.top+m.height/2-g.top)/g.height]}""")
            now, seen = page.evaluate('probe.camera()'), [see(page, x, y, s)['depth'] for s in (False, True)]
            off = min(blur(now, d) for d in seen)
            line.append(f'under the mark {off:.2f}')
            if off > 1:
                wrong.append(f"under the mark is {seen}, the lens is at {now['focus']} m")
        # Turn away until the subject has left. What the focus point covers is next.
        for _ in range(4):
            page.evaluate('probe.drag(.15,.5,.8,0)' if not urban else 'probe.drag(.1,.5,.85,0)')
            now = page.evaluate('probe.camera()')
            px, py, z = where(now, point, view)
            if z <= 0 or not (0 < px < view[0] and 0 < py < view[1]):
                break
        else:
            line.append('the subject never leaves')
        page.wait_for_timeout(700)
        now = page.evaluate('probe.rest(900)')
        px, py, z = where(now, point, view)
        if z > 0 and 0 < px < view[0] and 0 < py < view[1]:
            # It is still in the frame. Something may stand before it now.
            x, y = px/view[0], py/view[1]
        seen = [see(page, x, y, s)['depth'] for s in (False, True)]
        off = min(blur(now, d) for d in seen)
        line.append(f'then {read(now)} {off:.2f}')
        if off > 1:
            wrong.append(f'after the hand-over the focus point is {off:.1f} times out of focus: {read(now)}, seen {seen}')
        bad += report(name, ', '.join(line), wrong)
    page.close()
    return bad


def panes(browser, url, names):
    """A4: through clear glass the lens stays on the plane that it is on."""
    page = start(browser, url)
    bad = []
    for name in portion(names or ['cafe', 'rain-glass']):
        enter(page, name)
        switch(page, 'Camera')
        wrong, line = [], []
        first = page.evaluate('probe.camera()')

        def tap(x, y, set_to, expect, **keys):
            """Set the lens to one plane, tap, and compare with what stood in that place."""
            page.evaluate('f=>probe.tool("lumen_camera",{focus:f})', set_to)
            page.wait_for_timeout(200)
            # A close lens takes in less of the scene the closer it is
            # focused. Both planes are read before the tap changes that.
            planes = {'pane': see(page, x, y, True), 'view': see(page, x, y)}
            # A drop is seen, not looked through.
            if planes['pane']['kind'] == 62:
                expect = 'pane'
            page.evaluate('([x,y,o])=>probe.tap(x,y,o)', [x, y, keys])
            c = page.evaluate('probe.rest()')
            depth = planes[expect]['depth']
            other = planes['view' if expect == 'pane' else 'pane']['depth'] or 1000
            line.append(f"{set_to:.3g} m{' Alt' if keys else ''} -> {expect} {c['focus']:.4g} m")
            # A wide lens can show both sharp. It is set to one of them.
            if blur(c, depth) > 1 or abs(1/c['focus']-1/depth) > abs(1/c['focus']-1/other):
                wrong.append(f"set to {set_to:.3g} m{' with Alt' if keys else ''}, a tap gives {c['focus']:.4g} m instead of the {expect} at {depth} m")

        rows = []
        for x, y in grid:
            pane, behind = see(page, x, y, True), see(page, x, y)
            if pane['depth'] and behind['depth'] and pane['kind'] != 62 and behind['depth'] > 1.5*pane['depth']:
                rows.append((behind['depth'], pane['depth'], x, y))
        rows.sort()
        for behind, pane, x, y in (rows[len(rows)//4], rows[3*len(rows)//4]):
            tap(x, y, pane, 'pane')
            tap(x, y, behind, 'view')
            tap(x, y, behind/1.5, 'view')
            tap(x, y, behind*2, 'view')
            tap(x, y, behind, 'pane', altKey=True)
        bad += report(name, ', '.join(line), wrong)
        page.evaluate('f=>probe.tool("lumen_camera",{focus:f})', first['focus'])
    page.close()
    return bad


def late(browser, url, names):
    """A5: a slow or lost depth query delays the focus and never drops it."""
    page = start(browser, url)
    page.evaluate("""async()=>{
     const {Darkroom}=await import('./darkroom.js'),pick=Darkroom.prototype.pick
     window.trouble=null
     Darkroom.prototype.pick=async function(...a){
       const t=window.trouble
       if(t?.lose>0){t.lose--;await probe.wait(60);return null}
       if(t?.fail>0){t.fail--;throw Error('Depth query failed')}
       const hit=await pick.apply(this,a)
       if(t?.slow)await probe.wait(t.slow)
       return hit
     }}""")
    bad = []
    for name in portion(names or ['geiranger', 'glass', 'cafe', 'flowers']):
        enter(page, name)
        switch(page, 'Camera')
        home = page.evaluate('probe.rest()')
        for what, trouble in (('slow', {'slow': 1500}), ('lost', {'lose': 4}), ('failing', {'fail': 3})):
            for act in ('wheel', 'tap'):
                # A city keeps the view that was left, so go back step by step.
                for _ in range(4):
                    if same(home, page.evaluate('probe.rest()'), eye=1e-4):
                        break
                    undo(page)
                rows, wrong = survey(page), []
                c = page.evaluate('probe.camera()')
                # Something that is out of focus now, as far away as there is.
                depth, (x, y) = max(rows, key=lambda r: blur(c, r[0]))
                page.evaluate('t=>{window.trouble=t}', trouble)
                page.evaluate('([x,y])=>probe.wheel(x,y,5)' if act == 'wheel' else '([x,y])=>probe.tap(x,y)', [x, y])
                soon = page.evaluate('probe.camera()')
                page.wait_for_timeout(6500)
                page.evaluate('()=>{window.trouble=null}')
                now = page.evaluate('probe.rest()')
                off = blur(now, see(page, x, y)['depth'])
                if act == 'wheel' and name != 'flowers' and soon['lens'] == c['lens']:
                    wrong.append('the zoom waits for the answer')
                if off > 1:
                    wrong.append(f'{off:.1f} times out of focus after the answer: {read(now)}')
                bad += report(name, f'{what:8} {act:6} {depth:8.2f} m: {read(c)} -> {read(now)} {off:.2f}', wrong)
    page.close()
    return bad


def ring(browser, url, names):
    """A6: whoever turns the ring focuses by hand, and sees it."""
    page = start(browser, url)
    bad = []
    tag = """()=>document.querySelector('#params [data-key="focus"] i')?.textContent"""
    for name in portion(names or ['glass', 'tokyo']):
        enter(page, name)
        switch(page, 'Camera')
        wrong = []
        rows = survey(page)
        depth, (x, y) = min(rows, key=lambda r: math.dist(r[1], (.5, .5)))
        page.evaluate('([x,y])=>probe.tap(x,y)', [x, y])
        page.evaluate('probe.rest()')
        if page.evaluate(tag) != 'AF':
            wrong.append(f'after a tap the focus says {page.evaluate(tag)}')
        page.locator('#params [data-key="focus"]').click()
        for _ in range(3):
            page.keyboard.press('ArrowRight')
        held = page.evaluate('probe.rest()')
        if page.evaluate(tag) != 'MF':
            wrong.append(f'a turned ring says {page.evaluate(tag)}')
        if page.evaluate("()=>!probe.$('reticle').classList.contains('off')&&!probe.$('reticle').hidden"):
            wrong.append('a lens focused by hand shows a focus point')
        for label, act in (('wheel', f'probe.wheel({x},{y},4)'), ('wheel back', f'probe.wheel({x},{y},4,1)'), ('drag', 'probe.drag(.5,.5,.08,.03)')):
            page.evaluate(act)
            c = page.evaluate('probe.rest()')
            if c['focus'] != held['focus']:
                wrong.append(f"{label} moves a held ring from {held['focus']} to {c['focus']} m")
        page.evaluate('([x,y])=>probe.tap(x,y)', [x, y])
        after = page.evaluate('probe.rest()')
        off = blur(after, see(page, x, y)['depth'])
        if page.evaluate(tag) != 'AF' or off > 1:
            wrong.append(f'the next tap leaves {page.evaluate(tag)} and {off:.1f} times the tolerance')
        again = undo(page)
        if page.evaluate(tag) != 'MF' or again['focus'] != held['focus']:
            wrong.append(f"undo leaves {page.evaluate(tag)} at {again['focus']} m")
        bad += report(name, f"held at {held['focus']:.4g} m, then a tap {after['focus']:.4g} m", wrong)
    page.close()
    return bad


def motor(browser, url, names):
    """A8: the finder's lens turns like a motor, and arrives."""
    page = start(browser, url)
    bad = []
    for name in portion(names or ['glass', 'cafe', 'portrait', 'nocturne']):
        enter(page, name)
        switch(page, 'Camera')
        rows, wrong, line = survey(page), [], []
        near, far = rows[0], rows[-1]
        for label, (depth, (x, y)) in (('far', far), ('near', near), ('far', far)):
            film = page.evaluate('([x,y])=>probe.film(()=>probe.tap(x,y),1600)', [x, y])
            c = page.evaluate('probe.rest()')
            power = [1/f['shown'] if f['shown'] < 999 or f['shown'] > 1000 else 0 for f in film]
            goal = 1/c['focus'] if c['focus'] < 999 or c['focus'] > 1000 else 0
            # One dioptre of error makes a disc of so many tolerances.
            per = blur(c, 1/(goal+1e-3))/1e-3
            if abs(power[0]-goal)*per <= 1:
                line.append(f'{label} is in focus already')
                continue
            first = next(i for i, p in enumerate(power) if abs(p-power[0])*per > .01)
            last = next(i for i in range(len(power)) if all(abs(p-goal)*per <= 1 for p in power[i:]))
            took, gap = film[last]['t']-film[first-1]['t'], max(b['t']-a['t'] for a, b in zip(film[first-1:last+1], film[first:last+2]))
            way = [abs(p-goal) for p in power[first-1:]]
            back = max((b-a for a, b in zip(way, way[1:])), default=0)*per
            steps = last-first+1
            line.append(f'{label} {1/power[first-1] if power[first-1] else 1000:.3g} to {c["focus"]:.3g} m in {took:.0f} ms, {steps} pictures')
            if back > .02:
                wrong.append(f'{label}: the lens turns back by {back:.2f} of the depth of field')
            # A picture that is late because the machine is busy is not the motor's.
            if took > 300+gap:
                wrong.append(f'{label}: {took:.0f} ms to arrive, longest picture {gap:.0f} ms')
            if steps < 3 and max(way)*per > 3 and gap < 80:
                wrong.append(f'{label}: the focus jumps by {max(way)*per:.0f} times the depth of field')
        # While the camera moves on, no picture may jump by more than the depth of field.
        x, y = near[1]
        film = page.evaluate("""([x,y])=>probe.film(async()=>{probe.tap(x,y);await probe.drag(.5,.5,.06,.02,40)},900)""", [x, y])
        c = page.evaluate('probe.rest()')
        line.append(f'{len(film)} pictures of a move')
        # The readings run along. A node that comes or goes with each of them
        # makes the browser match every :has() of the page again.
        nodes = page.evaluate("""async()=>{
         const seen={},watch=new MutationObserver(all=>{for(const {target:t} of all){const id=t.closest('[data-key]')?.dataset.key??t.closest('[id]')?.id;seen[id]=(seen[id]||0)+1}})
         watch.observe(document.body,{subtree:true,childList:true})
         await probe.drag(.5,.5,.06,.02,40);watch.disconnect();return seen}""")
        wrong += [f'{k} is built {n} times in 40 pictures' for k, n in nodes.items() if n > 8 and k != 'fps']
        bad += report(name, '; '.join(line), wrong)
    page.close()
    return bad


def props(browser, url, names):
    """An object placed in a street is in focus after its button, wherever it stands."""
    page = start(browser, url)
    bad = []
    for name in portion(names or ['tokyo', 'grove']):
        enter(page, name)
        shapes = page.evaluate("""async()=>{
         const ids=[]
         for(const [shape,screenX,depth,radius] of [['Sphere',.3,2.5,.2],['Box',.5,6,.5],['Column',.7,14,1]]){
           await probe.tool('lumen_edit',{action:'add',shape,screenX,screenY:.5,depth,radius,angle:25});ids.push(shape)
         }
         return ids}""")
        switch(page, 'Objects')
        view, wrong, line = gate(page), [], []
        spots = page.evaluate('()=>probe.scene.objects.map(o=>[o.x,o.y,o.z])')
        for k, spot in enumerate(spots):
            for _ in range(len(spots)):
                if page.evaluate("()=>probe.$('number').textContent").strip().startswith(str(k+1)):
                    break
                page.evaluate("()=>probe.$('nextObject').click()")
            # The lens starts far from it.
            page.evaluate('()=>probe.tool("lumen_camera",{lens:85,aperture:2,focus:300})')
            page.wait_for_timeout(200)
            page.evaluate("()=>probe.$('focusProp').click()")
            c = page.evaluate('probe.rest()')
            px, py, _ = where(c, spot, view)
            if not (0 < px < view[0] and 0 < py < view[1]):
                page.evaluate('y=>probe.tool("lumen_camera",{yaw:y})', math.degrees(math.atan2(*[spot[i]-c['position'][i] for i in (0, 2)])))
                page.evaluate("()=>probe.$('focusProp').click()")
                c = page.evaluate('probe.rest()')
                px, py, _ = where(c, spot, view)
            seen = see(page, px/view[0], py/view[1], True)
            line.append(f"{k+1} at {seen['depth']:.3f} m {blur(c, seen['depth']):.2f}")
            if blur(c, seen['depth']) > 1:
                wrong.append(f"object {k+1} is {blur(c, seen['depth']):.1f} times out of focus at {c['focus']:.4g} m")
        if len(line) < len(shapes) or not shapes:
            wrong.append('no object to focus on')
        bad += report(name, ', '.join(line), wrong)
    page.close()
    return bad


def slides(browser, url, names):
    """A tap focuses the microscope at the height that it meets, and a pick says how far away that is."""
    page = start(browser, url)
    bad = []
    # The objective is out of focus. Then the tap, on the canvas of the slide.
    tap = """async([x,y])=>{
      const c=document.querySelector('.scopeField'),r=c.getBoundingClientRect()
      c.setPointerCapture=()=>{}
      for(const type of ['pointerdown','pointerup'])c.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,
        clientX:r.left+x*r.width,clientY:r.top+y*r.height,pointerId:9,isPrimary:true,button:0,pointerType:'touch'}))
      await probe.wait(400)
    }"""
    # The kernel's own height of a place, in fractions of the field.
    height = """async([x,y])=>{
      const {clientWidth:w,clientHeight:h}=document.querySelector('.scopeField')
      for(let k=0;k<40;k++){
        const hit=await probe.room.pick(x*w,y*h)
        if(hit)return hit[5]===11?hit[1]:0
        await probe.wait(100)
      }
      throw Error('No height')
    }"""
    state = lambda: page.evaluate('async()=>(await probe.tool("lumen_inspect",{detail:"camera"})).camera')
    pick = lambda x, y, action='probe': page.evaluate('async a=>(await probe.tool("lumen_pick",a)).hit', dict(x=x, y=y, action=action))
    for name in portion([n for n in names if n.startswith('slide')] or ['slide0', 'slide4', 'slide8']):
        page.evaluate('id=>probe.tool("lumen_open",{destination:id})', name)
        page.wait_for_function("document.querySelector('.scopeField')?.dataset.phase==='settled'")
        shape = page.evaluate("()=>{const c=document.querySelector('.scopeField');return c.clientHeight/c.clientWidth}")
        wrong, line = [], []
        for turn, (x, y) in enumerate([(.44, .52), (.57, .47)]):
            page.evaluate('()=>probe.tool("lumen_camera",{offset:6})')
            before = state()
            if before['offset'] != 6:
                wrong.append(f"the objective does not go out of focus: {before['offset']}")
            if turn:
                hit = pick(x, y, 'focus')
            else:
                page.evaluate(tap, [x, y])
                hit = pick(x, y)
            after = state()
            if after['offset']:
                wrong.append(f"{'the pick' if turn else 'a tap'} leaves the lens {after['offset']} um beside the surface")
            place = after['frameX'], after['frameY']
            meant = x-.5, (.5-y)*shape
            if max(abs(a-b) for a, b in zip(place, meant)) > 2e-3:
                wrong.append(f'the slide follows {place} instead of {meant}')
            # The objective stands its working distance above the point in focus.
            if hit['sky'] or not hit.get('depth') or abs(hit['depth']/after['focus']-1) > 1e-6:
                wrong.append(f"the point in focus is at {hit.get('depth')} m and the lens is set to {after['focus']} m")
            base = page.evaluate(height, [x, y])
            for u, v in [(x+.09, y-.05), (x-.13, y+.09)]:
                other = pick(u, v)
                if other['sky']:
                    continue
                want = after['focus']-(page.evaluate(height, [u, v])-base)*after['field']
                depth = other.get('depth', 0)
                if abs(depth-want) > 2e-9+1e-6*want:
                    wrong.append(f'a place beside it is at {depth} m instead of {want} m')
                line.append(f'{1e6*depth:.2f}')
        bad += report(name, f"focus {1e6*after['focus']:.2f} um, beside it {', '.join(line)} um", wrong)
        page.evaluate('()=>probe.tool("lumen_open",{destination:"return"})')
    page.close()
    return bad


def daily(browser, url, names):
    """The daily picture has no tools and no macro. Its zoom and its focus are those of everywhere."""
    page = start(browser, url, '?daily=1', tools=False)
    page.evaluate('()=>{for(const d of document.querySelectorAll("dialog[open]"))d.close()}')
    # The next picture tells which scene it is.
    page.set_viewport_size(dict(width=1180, height=780))
    page.wait_for_function('!!probe.scene')
    # Without a tool the camera is read from the scene that is drawn.
    camera = """async()=>{
      const {formats}=await import('./world.js'),{lensCentre}=await import('./spatial.js'),s=probe.scene,[,w,h]=formats[s.sensor||0]
      return {lens:s.lens,focus:s.focus,aperture:s.stop,optic:s.optic?'prime':'zoom',sensorMM:[w,h],pupil:1,close:false,macro:!!s.inspect,
        yaw:s.yaw*180/Math.PI,pitch:-s.pitch*180/Math.PI,position:lensCentre(s),label:document.querySelector('[data-key="focus"] i')?.textContent}
    }"""
    page.evaluate('()=>probe.wait(1500)')
    first, view = page.evaluate(camera), gate(page)
    rows = survey(page)
    wrong, line = [], []
    for depth, (x, y) in (rows[len(rows)//4], rows[3*len(rows)//4]):
        point = see(page, x, y)['at']
        for ticks in (3, 40):
            page.evaluate('([x,y,n])=>probe.wheel(x,y,n)', [x, y, ticks])
            page.wait_for_timeout(1500)
            c = page.evaluate(camera)
            px, py, far = where(c, point, view)
            off, gap = blur(c, far), math.hypot(px-x*view[0], py-y*view[1])
            line.append(f"{c['lens']} mm at {c['focus']:.4g} m {off:.2f}")
            if c['lens'] <= first['lens'] or ticks == 40 and c['lens'] != 2400 or c['macro']:
                wrong.append(f'{ticks} ticks end at {read(c)}')
            # At 2,400 mm the depth of a coarse landscape is a guess.
            if off > 1:
                wrong.append(f'{ticks} ticks: {off:.1f} times the tolerance at {read(c)}')
            if gap > 3:
                wrong.append(f'{ticks} ticks: the point slips by {gap:.1f} px')
            if c['label'] != 'AF':
                wrong.append(f"the focus says {c['label']}")
        page.evaluate('([x,y])=>probe.wheel(x,y,80,1)', [x, y])
        page.wait_for_timeout(600)
        page.keyboard.press('r')
        page.wait_for_timeout(600)
    bad = report('daily', ', '.join(line), wrong)
    page.close()
    return bad


parts = dict(open=opening, zoom=zoom, modes=modes, move=moving, panes=panes, late=late, ring=ring, motor=motor, props=props, slides=slides, daily=daily)

if __name__ == '__main__':
    args = sys.argv[1:]
    dist = Path(args.pop(0) if args and Path(args[0]).is_dir() else 'dist').resolve()
    chosen = [a for a in args if a in parts] or list(parts)
    share = next((a for a in args if '/' in a), None)
    names = [a for a in args if a not in parts and a != share]
    if share:
        n, m = map(int, share.split('/'))
        portion = lambda rows: rows[n-1::m]

    class Server(ThreadingHTTPServer):
        request_queue_size = 128
    with Server(('127.0.0.1', 0), functools.partial(Quiet, directory=str(dist))) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = chromium(pw)
        url = f'http://127.0.0.1:{server.server_port}/'
        problems = []
        for part in chosen:
            problems += parts[part](browser, url, names)
        browser.close()
        server.shutdown()
        if problems:
            print(*problems, sep='\n')
            sys.exit(f'{len(problems)} problems')
