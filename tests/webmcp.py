"""Exercise the browser's own WebMCP discovery and execution path, plus the JS fallback."""
import base64
import functools
from http.server import ThreadingHTTPServer
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import threading
from playwright.sync_api import sync_playwright
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.
from convergence import Quiet

NATIVE = """async ([name,args])=>{
 const ctx=document.modelContext
 const tool=(await ctx.getTools()).find(t=>t.name===name)
 const result=await ctx.executeTool(tool,args)
 return typeof result==='string'?JSON.parse(result):result
}"""
FALLBACK = "([name,args])=>lumenMCP.callTool(name,args)"
EXPECTED = {'lumen_'+name for name in 'inspect open camera edit pick refine preview photo video job media'.split()}


def exercise(page, url, native=True):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url, wait_until='domcontentloaded', timeout=120000)
    page.wait_for_function('!!window.lumenMCP', timeout=120000)
    ready = page.evaluate('lumenMCP.ready')
    assert not ready.get('errors'), ready
    if native:
        assert ready['native'], 'Enable WebMCP and WebMCPTesting on a supporting Chromium build.'
        assert set(ready['registered']) == EXPECTED
        assert set(page.evaluate('async()=> (await document.modelContext.getTools()).map(t=>t.name)')) == EXPECTED
    assert set(page.evaluate('lumenMCP.listTools().map(t=>t.name)')) == EXPECTED

    def call(tool, valid=True, **args):
        result = page.evaluate(NATIVE if native else FALLBACK, ['lumen_'+tool, args])
        assert result['ok'] == valid, (tool, str(result)[:350])
        return result

    rendering = call('inspect')['rendering']
    assert rendering['backend'] in ('WASM', 'WebGPU') and rendering['adapter']
    assert rendering['backend'] == 'WebGPU' or rendering['fallback']
    assert 'status' in call('refine')['refinement']
    call('refine', valid=False, action='start', samples=0)

    def read(file):
        data = bytearray()
        while len(data) < file['bytes']:
            part = call('media', action='read', fileId=file['id'], offset=len(data), length=65536)
            data.extend(base64.b64decode(part['base64'], validate=True))
            assert part['nextOffset'] == len(data) and part['eof'] == (len(data) == file['bytes'])
        return bytes(data)

    def movie(format, end):
        clip = call('video', width=160, height=90, duration=1, fps=6, format=format, samples=1,
                    keyframes=[dict(at=1, **end)])
        assert clip['status'] == 'running'
        while clip['status'] == 'running':
            clip = call('job', id=clip['id'], waitMs=15000)
        assert clip['status'] == 'done' and clip['frames'] == 6
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder)/('clip.'+format)
            path.write_bytes(read(clip['files'][0]))
            stream = json.loads(subprocess.check_output(
                ['ffprobe', '-loglevel', 'error', '-show_streams', '-of', 'json', str(path)]))['streams'][0]
            assert (stream['width'], stream['height'], stream['r_frame_rate']) == (160, 90, '6/1'), stream
            frames = subprocess.check_output(
                ['ffmpeg', '-loglevel', 'error', '-i', str(path), '-f', 'framemd5', '-'], text=True)
            hashes = [line.split(',')[-1] for line in frames.splitlines() if not line.startswith('#')]
            assert len(hashes) == len(set(hashes)) == 6, hashes
        print(format, 'verified six different frames,', clip['files'][0]['bytes'], 'bytes', flush=True)

    info = call('inspect')
    assert info['camera']['id'] == 'glass', info['camera']
    assert {'earth', 'quay', 'glass', 'drop', 'macro'} <= {v['id'] for v in info['destinations']}
    skyward = call('camera', pitch=75)['camera']
    assert skyward['position'] == info['camera']['position'] and skyward['pitch'] == 75
    call('camera', pitch=info['camera']['pitch'])
    cam = call('camera', pan=3, lens=60, auto=False, iso=200, aperture=4)['camera']
    assert (cam['lens'], cam['iso'], cam['yaw']) == (60, 200, 3)
    small = dict(width=192, height=108, samples=2)
    result = call('preview', **small)
    assert result['preview'].startswith('data:image/jpeg;base64,/9j/')
    assert sum(result['luminance']['histogram']) == 192*108
    print('Native' if native else 'Fallback', 'preview', info['videoFormats'], result['backend'], flush=True)
    if not native:
        call('camera', False, apiKey='ignored')
        call('camera', False, focus=-42)
        call('open', False, destination='pavilion')
        call('video', False, duration=1, keyframes=[{'at':.6, 'pan':5}, {'at':.1, 'pan':15}])
        assert call('inspect')['camera'] == cam
        assert not errors, errors
        return
    call('camera', False, lat=3)
    call('video', False, duration=1, width=201)
    call('media', False, action='read', fileId='private')
    assert 'hit' in call('pick', action='focus', x=.5, y=.5)
    still = call('photo', format='png', raw=True, name='take-one', **small)
    assert still['gallery']['stored'] and len(still['files']) == 2
    png, raw = still['files']
    assert read(png).startswith(b'\x89PNG') and read(raw).startswith(b'II*\0')
    with page.expect_download() as download:
        call('media', fileId=png['id'], action='download')
    assert download.value.suggested_filename == 'take-one.png'
    assert download.value.path().read_bytes() == read(png)
    call('job', id=still['id'], action='release')
    call('media', False, action='read', fileId=raw['id'])
    print('PNG + DNG, Gallery, download and release verified', flush=True)
    before = call('inspect')['camera']
    movie('webm', {'pan':15, 'focus':.55, 'dolly':.15})
    assert call('inspect')['camera'] == before
    running = call('video', duration=5, width=320, height=180, samples=8)
    call('camera', False, tilt=2)
    stopped = call('job', False, id=running['id'], action='cancel')
    assert stopped['status'] == 'cancelled' and not stopped['files']
    assert call('open', destination='quay')['camera']['id'] == 'quay'
    assert call('camera', weather='snow', hour=17.5)['camera']['weather'] == 'snow'
    call('edit', action='add', shape='Text', text='LUMEN', material='Light', gel='Cyan',
         screenX=.5, screenY=.4, depth=5, power=4)
    call('preview', **small)
    before = call('inspect')['camera']
    detail = call('pick', action='macro', x=.5, y=.8)['camera']
    assert detail['macro']['deepFocus']
    assert not call('camera', aperture=8)['camera']['macro']['deepFocus']
    call('preview', **small)
    assert call('open', destination='return')['camera'] == before
    call('open', destination='sun-pool', seed=1558)
    pool = call('camera', position=[.2, .52, -.42], pitch=-90, yaw=0, lens=52, focus=.52,
                time=2, poolDepth=.31, wind=0)
    assert pool['camera']['poolDepth'] == .31
    gate = dict(x=.34, y=.58, aspect=16/9)
    call('pick', valid=False, action='splash', strength=3, **gate)
    hit = call('pick', action='splash', strength=1.3, **gate)['hit']
    assert hit['water']['displacement'] == 0
    call('camera', time=2.16)
    pulse = call('pick', **gate)['hit']['water']
    assert pulse['displacement'] > .004 and abs(pulse['verticalSpeed']) > .01
    call('camera', time=1.98)
    assert call('pick', **gate)['hit']['water']['displacement'] == 0
    call('camera', time=2.16)
    assert call('pick', **gate)['hit']['water'] == pulse
    call('open', destination='rain-glass')
    assert call('camera', density=.6, sheet=.2)['camera']['density'] == .6
    jpeg = call('photo', gallery=False, **small)
    assert 'gallery' not in jpeg and read(jpeg['files'][0]).startswith(b'\xff\xd8')
    sky = call('open', destination='earth')
    seattle = next(pin for pin in sky['pins'] if pin['city'] == 'seattle')
    call('camera', lat=seattle['lat'], lon=seattle['lon'], altitude=2500000)
    flight = call('photo', raw=True, gallery=False, **small)
    assert read(flight['files'][1]).startswith(b'II*\0')
    movie('mp4' if 'mp4' in info['videoFormats'] else 'webm', {'altitude':750000, 'yaw':25})
    assert call('inspect')['camera']['altitude'] == 2500000
    assert call('open', destination='land')['camera']['id'] == 'seattle'
    call('preview', **small)
    assert not errors, errors
    print('Verified scene control, cancellation, wet pane, Earth and landing', flush=True)


def test_registration(browser, url):
    # Simulate the ToolManager draft and the original navigator surface
    # independently from the real Chromium ModelContext test above.
    for draft in (True, False):
        page = browser.new_page()
        owner, key = ('window', 'toolManager') if draft else ('navigator', 'modelContext')
        page.add_init_script("""
            window.registered = new Map()
            Object.defineProperty(document,'modelContext',{value:undefined})
            Object.defineProperty(%s,'%s',{value:{
              registerTool(def) {
                const meta=def.naturalLanguageProperties||def
                if(!meta.inputSchema||!meta.description||!meta.outputSchema)throw Error('Missing schema')
                registered.set(def.name,def)
              }
            }})""" % (owner, key))
        page.goto(url, wait_until='domcontentloaded')
        page.wait_for_function('!!window.lumenMCP')
        assert page.evaluate('lumenMCP.ready')['native']
        assert page.evaluate('registered.size') == len(EXPECTED)
        assert page.evaluate("!!registered.get('lumen_inspect').naturalLanguageProperties") == draft
        assert page.evaluate("""async()=> (await registered.get('lumen_inspect')
            .execute({detail:'camera'},{signal:new AbortController().signal})).camera.id""") == 'glass'
        page.close()


if __name__ == '__main__':
    root = Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
    server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as pw:
        for native in (True, False):
            args = ['--disable-webgpu', '--disable-dev-shm-usage']
            if native:
                args.append('--enable-features=WebMCP,WebMCPTesting')
            browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'), args=args)
            exercise(browser.new_page(), f'http://127.0.0.1:{server.server_port}/glass.html', native)
            if not native:
                test_registration(browser, f'http://127.0.0.1:{server.server_port}/glass.html')
            browser.close()
    server.shutdown()
