"""Run with CHROMIUM=/path/to/chromium python tests/navigation.py."""
import functools
from http.server import ThreadingHTTPServer
import os
import re
import sys
from pathlib import Path
import threading
from playwright.sync_api import expect, sync_playwright
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.
from convergence import Quiet


def check(browser, origin, width, height):
    mobile = width < 600
    page = browser.new_page(viewport=dict(width=width, height=height),
                            has_touch=mobile, is_mobile=mobile)
    page.set_default_timeout(20000)
    issues = []
    page.on('pageerror', lambda e: issues.append(str(e)))
    page.on('response', lambda r: issues.append(r.url) if r.status >= 400 else None)
    ui = page.locator
    def click(selector):
        ui(selector).tap() if mobile else ui(selector).click()

    def mark(name):
        print(width, name, issues, flush=True)
        if folder := os.getenv('PREVIEWS'):
            page.screenshot(path=f'{folder}/nav-{width}-{name}.jpg',quality=90)

    page.goto(origin)
    ui('.efExplore').wait_for()
    mark('orbit')
    click('.efExplore')
    mark('discover')
    for index in [1,4,3,2,0]:
        click(f'[data-shelf="{index}"]')
        assert ui('#dialog').evaluate('d=>d.scrollWidth<=d.clientWidth+1')
    ui('#findPlace').fill('cafe')
    expect(ui('#landings button')).to_have_count(1)
    page.keyboard.press('Escape')
    expect(ui('#findPlace')).to_have_value('')
    page.keyboard.press('Escape')
    expect(ui('#earthFlight')).to_be_visible()
    click('.efExplore')
    click('[data-destination=cafe]')
    expect(ui('#kitFocal')).to_have_text('18 mm',timeout=20000)
    mark('cafe')
    click('#world')
    click('[data-destination=slide8]')
    ui('#matter').wait_for()
    mark('wing')
    click('.scopeExplore')
    click('#continueHere')
    expect(ui('#matter')).to_be_visible()
    click('.scopeExplore')
    click('[data-shelf="3"]')
    click('[data-destination="0"]')
    ui('#matter').wait_for(state='detached')
    ui('#dialog').wait_for(state='hidden')
    click('#world')
    expect(ui('#stops button')).to_have_count(2)
    click('#stops button:last-child')
    expect(ui('#passage')).to_be_hidden()
    expect(ui('#worldName')).to_contain_text('Seattle')
    click('#tools')
    click('[data-command="guide"]')
    expect(ui('#sheetTitle')).to_have_text('Field guide')
    page.keyboard.press('Escape')
    expect(ui('#sheetTitle')).to_have_text('Camera menu')
    page.keyboard.press('Escape')
    page.keyboard.press('z')
    expect(ui('#screen')).to_have_class(re.compile('probing'))
    page.keyboard.press('x')
    expect(ui('#dialog')).to_be_visible()
    assert not ui('#screen').evaluate("c=>c.classList.contains('probing')")
    click('#close')
    mark('restored')
    assert not issues, issues
    page.close()


if __name__ == '__main__':
    handler = functools.partial(Quiet, directory=str(Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
            args=['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--disable-webgpu'])
        for size in [(390,844),(1140,780)]:
            check(browser,f'http://127.0.0.1:{server.server_port}/',*size)
        browser.close()
        server.shutdown()
