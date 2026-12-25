"""Exercise the actual browser, including reloading a wing deep link.
Requires Python Playwright and Chromium. Pass a staged release directory to
verify its versioned imports. Set CHROMIUM to select a system executable.
"""
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import sys
import threading
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright, expect
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.

# The camera loads about 170 modules at once. The default backlog of 5
# resets some of those connections and the page never starts.
ThreadingHTTPServer.request_queue_size = 128


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def run(browser, origin, width, height):
    mobile = width < 600
    page = browser.new_page(viewport=dict(width=width, height=height),
                            reduced_motion='reduce' if mobile else 'no-preference')
    page.set_default_timeout(45000)
    issues = []
    page.on('pageerror', lambda err: issues.append(str(err)))
    page.on('console', lambda msg: print(msg.text[:450],flush=True) if msg.type=='error' or 'Passage' in msg.text else None)
    page.on('response', lambda r: issues.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    page.add_init_script("""Object.defineProperty(navigator,'clipboard',{value:{
        writeText:async value=>window.lastSlide=value
    }})""")
    def shot(label):
        print(width,label,flush=True)
        if out := os.getenv('PREVIEWS'):
            page.wait_for_timeout(1000)
            page.screenshot(path=str(Path(out) / f'{width}-{label}.jpg'), quality=92)
    ui = page.locator
    def check_linked_camera():
        ui('#quality').click()
        expect(ui('#pathInfo')).to_contain_text('District and planting')
        ui('#finishQuality').click()
    page.goto(origin)
    ui('#earthFlight .efGo:enabled').wait_for()
    ui('.efPhoto:enabled').wait_for()
    shot('orbit')
    ui('.efGo').click()
    ui('#earthFlight').wait_for(state='detached')
    expect(ui('#globe')).to_be_visible()
    assert ui('#routeAction').count() == 0
    shot('waterfront')
    expect(ui('#macroHere')).to_be_visible(timeout=10000)
    ui('#macroHere').click()
    expect(ui('#lockBee')).to_have_text('Track bee', timeout=15000)
    check_linked_camera()
    shot('flower')
    ui('#bag').click()
    ui('#kitFrame.exposed').wait_for()
    shot('lens')
    ui('#close').click()
    ui('#lockBee').click()
    expect(ui('#lockBee')).to_have_text('Release')
    page.wait_for_timeout(680)
    ui('#lockBee').click()
    shot('bee')
    ui('#share').click()
    setup = ui('#setupURL').input_value()
    query = parse_qs(urlparse(setup).query)
    assert query['linkSeed'] == ['8322'] and 'at' in query and 'seed' in query
    ui('#close').click()
    ui('#toWing').click()
    shot('wing')
    expect(ui('#surfaceWidth')).to_be_visible(timeout=30000)
    ui('#surfaceMicro').click()
    expect(ui('#surfaceWidth')).to_contain_text('µm')
    identity = ui('#surfaceWidth').get_attribute('title').split(' · ')[-1]
    expect(ui('#matter')).to_have_count(0)
    shot('cells')
    ui('#share').click()
    link = ui('#setupURL').input_value()
    assert '#v=' in link
    ui('#close').click()
    ui('#surfaceBack').click()
    ui('#passage').click()
    expect(ui('#macroHere')).to_be_visible(timeout=20000)
    page.goto(link)
    expect(ui('#surfaceWidth')).to_contain_text('µm', timeout=30000)
    assert ui('#surfaceWidth').get_attribute('title').endswith(identity)
    ui('#surfaceBack').click()
    ui('#load').wait_for(state='hidden')
    expect(ui('#lockBee')).to_have_text('Track bee', timeout=30000)
    ui('#passage').click()
    expect(ui('#walk')).to_be_visible(timeout=30000)
    expect(ui('#worldName')).to_contain_text('Seattle')
    page.goto(setup)
    ui('#load').wait_for(state='hidden')
    expect(ui('#lockBee')).to_have_text('Track bee')
    check_linked_camera()
    ui('#sequences').click()
    ui('#sqProgram select[name=count]').select_option('3')
    ui('#sqProgram select[name=side]').select_option('320')
    ui('#sqExpose').click()
    ui('#sqSave').wait_for(timeout=90000)
    ui('#sqSave').click()
    expect(ui('#sqSave')).to_have_text('Saved')
    shot('develop')
    assert not issues, issues
    page.close()
    print(f'{width} × {height} passed orbit, free landing, flower, bee, wing, development, return, links and save.',flush=True)


if __name__=='__main__':
    root = Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
    handler = functools.partial(Quiet, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0),handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
            args=['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--disable-webgpu'])
        for size in [(1280,840),(390,844)]:
            run(browser,f'http://127.0.0.1:{server.server_port}/',*size)
        browser.close()
        server.shutdown()
