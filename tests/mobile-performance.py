"""Measure the Seattle street in Chromium with WebGPU and WebGL disabled.

CHROMIUM=/path/to/chrome python tests/mobile-performance.py ../v19/dist dist --rounds 2
Use --startup-only --profiles tablet --rounds 6 to isolate first-frame costs.

Use two paths and at least two rounds for counterbalanced results. Each line
of JSON describes one fresh browser context. Device geometry, touch, reported
memory and CPU count are emulated. The test does not reproduce mobile processor
speed, thermals or RAM limits. A frame counts when it reaches the visible canvas.
Its timestamp excludes compositor latency and physical display scanout.
Refinement measures the first higher-quality pass after release at the app's
automatic preview size, before convergence. Compare the grids as well as time.
"""
import argparse
import base64
from contextlib import ExitStack
from functools import partial
from http.server import ThreadingHTTPServer
import json
from math import ceil
import os
from pathlib import Path
from statistics import median
import threading

from playwright.sync_api import sync_playwright
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.
from convergence import Quiet

# Width, height, screen scale, touch, hardwareConcurrency, deviceMemory (GiB).
PROFILES = {
    'phone': (390, 844, 3, True, 4, 2),
    'tablet': (1024, 768, 2, True, 6, 4),
    'laptop': (1280, 800, 1, False, 4, 4),
}

# Associate each film write with the worker pass that produced it. Perform
# a sparse luminance check *after* timestamping, with no canvas readbacks.
PROBE = """
(() => {
 const trace=window.filmTrace={frames:[]}
 let pass,down
 window.addEventListener('pointerdown',event=>{
   if(event.target.id==='screen')down=event
 },true)
 window.addEventListener('pointerup',event=>{
   if(event.pointerId===down?.pointerId)trace.released=performance.now()
 },true)
 const post=Worker.prototype.postMessage
 Worker.prototype.postMessage=function(m,...args){
   // A dense pass can start at the centre instead of row zero.
   if(m?.quality!=null&&m.id!==pass?.id&&m.w&&m.h){
     pass={id:m.id,quality:m.quality,at:performance.now(),w:m.w,h:m.h,sample:m.sample}
   }
   return post.call(this,m,...args)
 }
 const put=CanvasRenderingContext2D.prototype.putImageData
 CanvasRenderingContext2D.prototype.putImageData=function(image,...args){
   put.call(this,image,...args)
   // Skip provisional rows from dirty-rectangle updates.
   if(this.canvas.id!=='screen'||!pass||args.length>2)return
   const end=performance.now(),{width:w,height:h,data}=image
   if(w!==pass.w||h!==pass.h)return
   let sum=0,sq=0,n=0,signature=0
   const step=4*Math.max(1,Math.floor(w*h/1024))
   for(let i=0;i<data.length;i+=step){
     const y=(data[i]+2*data[i+1]+data[i+2])/4
     sum+=y;sq+=y*y;n++
     signature=Math.imul(signature^Math.round(y),16777619)
   }
   trace.frames.push({...pass,end,mean:sum/n,sd:Math.sqrt(sq/n-(sum/n)**2),signature})
   if(pass.quality<=0&&pass.at>=trace.started&&!trace.released)trace.lastMotion=image
   if(pass.quality>0&&pass.at>=trace.released)trace.refined??=image
   pass=null
 }
 // Start and end with real browser input for pointer capture. Drive intermediate
 // moves locally to avoid measuring Python round trips on every animation tick.
 trace.sweep=ms=>new Promise((resolve,reject)=>{
   if(!down)return reject(Error('Did not capture the initial pointer'))
   const {pointerId,pointerType,target,clientX,clientY}=down
   const width=target.clientWidth
   let moves=0
   const step=()=>{
     const now=performance.now()
     trace.started??=now
     const phase=Math.min(1,(now-trace.started)/ms)
     target.dispatchEvent(new PointerEvent('pointermove',{
       pointerId,pointerType,buttons:1,isPrimary:true,bubbles:true,
       clientX:clientX+width*(.025+.12*Math.sin(phase*2*Math.PI)),
       clientY:clientY+10*Math.sin(phase*Math.PI)
     }))
     moves++
     if(phase<1)return requestAnimationFrame(step)
     resolve(moves)
   }
   requestAnimationFrame(step)
 })
})()
"""


def run(browser, base, name, duration, previews, startup_only=False):
    width, height, scale, touch, cores, memory = PROFILES[name]
    page = browser.new_page(viewport=dict(width=width, height=height),
                            device_scale_factor=scale, is_mobile=touch, has_touch=touch)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.add_init_script(f"""
        Object.defineProperty(navigator,'hardwareConcurrency',{{value:{cores}}});
        Object.defineProperty(navigator,'deviceMemory',{{value:{memory}}});
        Object.defineProperty(navigator,'gpu',{{value:undefined}});
    """ + PROBE)
    page.goto(base + '?city=seattle&hour=17.25&date=2026-06-14')
    page.wait_for_function('filmTrace.frames.length>0')
    if startup_only:
        first = page.evaluate('filmTrace.frames[0]')
        assert not errors, errors
        assert first['sd'] > 5, 'Blank preview'
        page.close()
        return dict(profile=name, viewport=[width, height], dpr=scale, cores=cores, GiB=memory,
                    first_ms=round(first['end']), first_grid=[first['w'], first['h']],
                    dispatch_ms=round(first['at']), tracing_ms=round(first['end'] - first['at']))
    page.locator('#load').wait_for(state='hidden')
    box = page.locator('#screen').bounding_box()
    x, y = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
    if touch:
        cdp = page.context.new_cdp_session(page)
        cdp.send('Input.dispatchTouchEvent', dict(type='touchStart', touchPoints=[dict(x=x, y=y)]))
    else:
        page.mouse.move(x, y)
        page.mouse.down()
    moves = page.evaluate('ms=>filmTrace.sweep(ms)', duration)
    if touch:
        cdp.send('Input.dispatchTouchEvent', dict(type='touchEnd', touchPoints=[]))
    else:
        page.mouse.up()
    assert page.evaluate('!!filmTrace.released'), 'Missing pointer release'
    page.wait_for_function('!!filmTrace.refined', timeout=60000)
    start, end, frames, badge = page.evaluate(
        "[filmTrace.started,filmTrace.released,filmTrace.frames,document.querySelector('#quality').textContent]")
    motion = [f for f in frames if f['quality'] <= 0 and f['at'] >= start and f['end'] <= end]
    sharp = next(f for f in frames if f['quality'] > 0 and f['at'] >= end)
    assert not errors, errors
    assert 'WASM' in badge and motion, (badge, frames)
    assert len({f['signature'] for f in motion}) > 1, 'Camera did not move'
    assert all(f['sd'] > 5 and 0 < f['mean'] < 254 for f in [*motion, sharp]), 'Blank or clipped film'
    gaps = sorted(b['end'] - a['end'] for a, b in zip(motion, motion[1:]))
    # Negative quality uses a checkerboard. Half the grid is reconstructed.
    traced = [ceil(f['w'] * f['h'] / (2 if f['quality'] < 0 else 1)) for f in motion]
    result = dict(
        profile=name, viewport=[width, height], dpr=scale, cores=cores, GiB=memory,
        first_ms=round(frames[0]['end']), first_grid=[frames[0]['w'], frames[0]['h']],
        first_motion_ms=round(motion[0]['end'] - start),
        duration_ms=round(end - start), moves=moves, frames=len(motion),
        fps=round(1000 * len(motion) / (end - start), 2),
        p95_frame_gap_ms=round(gaps[ceil(.95 * len(gaps)) - 1]),
        median_grid=[median(f[k] for f in motion) for k in ('w', 'h')],
        checker_frames=sum(f['quality'] < 0 for f in motion), median_traced_pixels=median(traced),
        median_contrast=round(median(f['sd'] for f in motion), 2),
        refinement_ms=round(sharp['end'] - end), refinement_grid=[sharp['w'], sharp['h']])
    if previews:
        previews.mkdir(exist_ok=True, parents=True)
        for kind in ('lastMotion', 'refined'):
            png = page.evaluate("""key=>{
                const image=filmTrace[key],canvas=document.createElement('canvas')
                canvas.width=image.width;canvas.height=image.height
                canvas.getContext('2d').putImageData(image,0,0)
                return canvas.toDataURL().split(',')[1]
            }""", kind)
            (previews / f'{name}-{kind}.png').write_bytes(base64.b64decode(png))
    page.close()
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('roots', nargs='*', default=['dist'])
    parser.add_argument('--rounds', type=int, default=1)
    parser.add_argument('--startup-only', action='store_true', help='stop at the first worker frame')
    parser.add_argument('--duration', type=int, default=3500, help='drag duration in milliseconds')
    parser.add_argument('--profiles', nargs='+', choices=PROFILES, default=list(PROFILES))
    parser.add_argument('--previews', type=Path, help='write motion and refinement PNGs for visual review')
    args = parser.parse_args()
    with ExitStack() as resources:
        urls = []
        for root in args.roots:
            handler = partial(Quiet, directory=str(Path(root).resolve()))
            server = resources.enter_context(ThreadingHTTPServer(('127.0.0.1', 0), handler))
            threading.Thread(target=server.serve_forever, daemon=True).start()
            resources.callback(server.shutdown)
            urls.append(f'http://127.0.0.1:{server.server_port}/')
        pw = resources.enter_context(sync_playwright())
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
                                     args=['--disable-dev-shm-usage', '--disable-webgpu', '--disable-webgl'])
        resources.callback(browser.close)
        for i in range(args.rounds):
            for j, profile in enumerate(args.profiles):
                for k in range(len(urls))[::(-1)**(i+j)]:
                    previews = args.previews and args.previews / f'root-{k+1}-round-{i+1}'
                    row = run(browser, urls[k], profile, args.duration, previews, args.startup_only)
                    print(json.dumps(dict(root=args.roots[k], round=i+1, **row)), flush=True)


if __name__ == '__main__':
    main()
