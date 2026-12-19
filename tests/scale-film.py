"""Exercise the native scale-film controls, worker picks and decoded video.

Run CHROMIUM=/path/to/chromium python tests/scale-film.py [staged-directory].
Set PREVIEWS to a directory for visual review of the UI and rendered clips.
"""
from functools import partial
from http.server import ThreadingHTTPServer
import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import expect, sync_playwright
from convergence import Quiet


OCCLUDED = """items=>items.filter(item=>{
  const r=item.getBoundingClientRect()
  return r.left<0 || r.top<0 || r.right>innerWidth || r.bottom>innerHeight ||
    !item.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
}).map(item=>item.outerHTML.slice(0,110))"""


def verify(path, size, count, returning):
    probe = json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_streams', '-show_packets', '-show_format', '-of', 'json', str(path)]))
    stream, = probe['streams']
    assert (stream['width'], stream['height']) == size, stream
    assert len(probe['packets']) == count
    assert abs(float(probe['format']['duration']) - count / 12) < .002
    for i, pkt in enumerate(probe['packets']):
        assert abs(float(pkt['pts_time']) - i / 12) < .00051, pkt
    pixels = subprocess.check_output([
        'ffmpeg', '-v', 'error', '-xerror', '-i', str(path), '-vf', 'scale=40:24:flags=area',
        '-fps_mode', 'passthrough', '-pix_fmt', 'gray', '-f', 'rawvideo', '-'])
    assert len(pixels) == count * 960
    frames = [pixels[i:i+960] for i in range(0, len(pixels), 960)]
    assert len(set(frames)) >= (count // 2 if returning else count - 1)
    assert min(max(f) for f in frames) > 8, 'A blank frame interrupted the move'

    def delta(a, b):
        return sum(abs(x-y) for x, y in zip(a, b)) / len(a)

    if returning:
        assert delta(frames[0], frames[-1]) < 8
        assert delta(frames[0], frames[count//2]) > 10
    else:
        assert delta(frames[0], frames[-1]) > 10
    print(path.name, count, 'decoded frames, correct timing and endpoints', flush=True)


def check(browser, url, width, height):
    mobile = width < 600
    page = browser.new_page(viewport=dict(width=width, height=height), has_touch=mobile,
                            is_mobile=mobile, reduced_motion='reduce')
    page.set_default_timeout(60000)
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    ui = page.locator
    panel = ui('#scaleFilm')
    start = panel.locator('button[type=submit]')
    dest = panel.locator('[name=to]')
    source = panel.locator('[name=from]')

    def check_controls(selector, label):
        shown = ui(selector)
        assert shown.count(), (width, label, 'missing controls')
        blocked = shown.evaluate_all(OCCLUDED)
        if directory := os.getenv('PREVIEWS'):
            page.screenshot(path=str(Path(directory)/f'scale-{width}-{label}.jpg'), quality=93)
        assert not blocked, (width, label, blocked)
        assert not errors, errors

    def edit(origin):
        ui(origin).tap() if mobile else ui(origin).click()
        panel.wait_for()
        page.wait_for_function('document.querySelector("#scaleFilmStyle")?.sheet')
        expect(start).to_be_enabled(timeout=10000)
        check_controls('#scaleFilm :is(button,select,input):visible', origin[1:])

    def finish(seconds, size, returning=False, looping=False):
        panel.locator('[name=seconds]').fill(str(seconds))
        expect(panel.locator('.sfSummary')).to_contain_text(f'{12*seconds} frames')
        start.click()
        page.wait_for_function('document.querySelector("#scaleFilm .sfCancel").hidden', timeout=150000)
        assert panel.locator('video').is_visible(), panel.locator('.sfStatus').inner_text()
        page.wait_for_function('document.querySelector("#scaleFilm video").readyState>=2')
        assert panel.locator('video').evaluate('v => v.loop') == looping
        check_controls('#scaleFilm :is(button,a):visible', 'loop' if looping else 'return' if returning else 'inward')
        with page.expect_download() as event:
            panel.locator('a[download]').click()
        with TemporaryDirectory() as tmp:
            file = event.value
            path = Path(os.getenv('PREVIEWS') or tmp)/file.suggested_filename
            file.save_as(path)
            verify(path, size, 12*seconds, returning or looping)

    page.goto(url + ('glass.html?seed=8322' if mobile else '?city=seattle&hour=17.25&date=2026-06-14'))
    ui('#load').wait_for(state='hidden')
    ui('#surfaceTool').wait_for()
    rect = ui('#screen').bounding_box()
    x = rect['x'] + rect['width']*.5
    y = rect['y'] + rect['height']*(.53 if mobile else .75)
    if mobile:
        ui('#surfaceTool').tap()
        page.touchscreen.tap(x, y)
    else:
        ui('#surfaceTool').click()
        page.mouse.click(x, y)
    label = ui('#surfaceWidth')
    label.wait_for()
    original = label.inner_text()
    check_controls('#surfaceTools button:visible', 'macro')
    edit('#surfaceFilm')
    first = 'camera' if mobile else 'earth'
    expect(source).to_have_value(first)
    expect(dest).to_have_value('quarks')
    loop = panel.locator('[name=loop]')
    returning = panel.locator('[name=roundTrip]')
    if not mobile:
        returning.check()
        loop.check()
        expect(returning).not_to_be_checked()
        expect(panel.locator('.sfCaption')).to_contain_text('artistic transition')
        returning.check()
        expect(loop).not_to_be_checked()
        loop.check()
    panel.locator('.sfSwap').click()
    expect(loop).not_to_be_checked()
    expect(loop).to_be_hidden()
    expect(source).to_have_value('quarks')
    expect(dest).to_have_value(first)
    if not mobile:
        # A cancelled path may own an Earth, camera or slide worker. The
        # following take must succeed in the same view and shutter session.
        start.click()
        page.wait_for_function('document.querySelector("#scaleFilm .sfBadge").textContent.startsWith("Frame ")')
        panel.locator('.sfCancel').click()
        expect(panel.locator('.sfStatus')).to_have_text('Render cancelled.', timeout=30000)
        expect(start).to_be_enabled()
        panel.locator('.sfSwap').click()
        finish(2, (480, 270))
        panel.locator('.sfEdit').click()
        loop.check()
        finish(1, (480, 270), looping=True)
    page.keyboard.press('Escape')
    panel.wait_for(state='detached')
    expect(label).to_have_text(original)
    ui('#surfaceMicro').click()
    ui('#matter .depthRail [data-level=quarks]').click()
    expect(ui('#matter')).to_have_attribute('data-level', 'quarks')
    check_controls('#matter button:visible', 'microscope')
    edit('#scopeFilm')
    expect(source).to_have_value('current')
    dest.select_option('quarks')
    expect(start).to_be_disabled()
    dest.select_option('atom')
    if width == 390:
        returning.check()
        panel.locator('[name=aspect]').select_option(str(9/16))
        panel.locator('[name=format]').select_option('webm')
        finish(1, (270, 480), returning=True)
    panel.locator('[aria-label="Close film"]').click()
    panel.wait_for(state='detached')
    expect(ui('#matter')).to_have_attribute('data-level', 'quarks')
    ui('#exitLayer').click()
    expect(label).to_have_text(original)
    ui('#surfaceBack').click()
    expect(label).to_be_hidden()
    if width == 320:
        # Shared standalone slides have no return camera. Do not invent an
        # Earth address. A browser without WebCodecs can still inspect it.
        page.add_init_script("Object.defineProperty(window,'VideoEncoder',{value:undefined})")
        page.goto(url + 'drop.html?slide=6&seed=8322&scale=atom')
        ui('#load').wait_for(state='hidden')
        ui('#matter canvas').focus()
        page.keyboard.press('f')
        expect(panel.locator('.sfStatus')).to_contain_text('WebCodecs', timeout=15000)
        expect(start).to_be_disabled()
        assert source.evaluate("s=>Array.from(s.options,o=>o.value)") == [
            'slide', 'nano', 'molecule', 'atom', 'nucleus', 'proton', 'quarks', 'current']
        page.keyboard.press('Escape')
        panel.wait_for(state='detached')
        expect(ui('#matter')).to_have_attribute('data-level', 'atom')
    assert not errors, errors
    print(width, 'surface, film, microscope and return passed', flush=True)
    page.close()


if __name__ == '__main__':
    root = Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
    handler = partial(Quiet, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),
                                     args=['--disable-dev-shm-usage', '--disable-webgpu'])
        for size in [(1168, 760), (390, 844), (320, 740)]:
            check(browser, f'http://127.0.0.1:{server.server_port}/', *size)
        browser.close()
        server.shutdown()
