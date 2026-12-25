"""Tap a building in a real page and read what the map says about it.

CHROMIUM=/path/to/chromium python tests/place-card.py [staged-directory]
"""
import functools
from http.server import ThreadingHTTPServer
import os
from pathlib import Path
import sys
import threading

from playwright.sync_api import expect, sync_playwright
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.

from convergence import Quiet


def check(browser, origin, city, title, gate, size):
    mobile = size[0] < 700
    page = browser.new_page(viewport=dict(width=size[0], height=size[1]), has_touch=mobile,
                            is_mobile=mobile, reduced_motion='reduce')
    page.set_default_timeout(90000)
    problems = []
    page.on('pageerror', lambda error: problems.append(str(error)))
    # The page builds a district on its own thread when the worker fails. That
    # works, and stands still for as long.
    page.on('console', lambda m: problems.append(m.text) if 'locally' in m.text or 'No facts' in m.text else None)
    page.goto(f'{origin}?city={city}')
    page.locator('#load').wait_for(state='hidden')
    page.evaluate('lumenMCP.ready')
    ui = page.locator
    expect(ui('#specimen')).to_be_hidden()
    told = page.evaluate("async([x,y])=>(await lumenMCP.callTool('lumen_pick',{x,y})).hit.place", gate)
    assert told['title'] == title, told
    place = page.evaluate("async()=>(await lumenMCP.callTool('lumen_inspect',{})).place")
    assert place['buildings'] > 500 and 'mapped' in place['buildingFacts']['height'], place

    frame = ui('#screen').bounding_box()
    at = frame['x']+frame['width']*gate[0], frame['y']+frame['height']*gate[1]
    page.touchscreen.tap(*at) if mobile else page.mouse.click(*at)
    expect(ui('#specimen')).to_be_visible()
    expect(ui('#organism')).to_contain_text(title)
    expect(ui('#placeFacts')).to_be_hidden()
    fits = """el=>{const word=document.createRange();word.selectNodeContents(el)
        return word.getBoundingClientRect().width<=el.getBoundingClientRect().width}"""
    assert ui('#placeMore').evaluate(fits), 'the word is wider than its button'
    ui('#placeMore').click()
    assert ui('#placeMore').evaluate(fits), 'the other word is wider than its button'
    expect(ui('#placeFacts dl > div')).to_have_count(len(told['lines']))
    for row, line in zip(ui('#placeFacts dl > div').all(), told['lines']):
        expect(row).to_contain_text(line['what'])
        expect(row).to_contain_text(line['value'])
        expect(row.locator('.known')).to_have_text(line['known'], ignore_case=True)
    expect(ui('#placeFacts a')).to_have_text('© OpenStreetMap contributors')
    # Over the picture the list scrolls inside the card. Beside it the list
    # opens away from its name, over the picture, and says the name again.
    beside = page.evaluate("document.querySelector('#view').hasAttribute('data-beside')")
    card, facts = ui('#specimen').bounding_box(), ui('#placeFacts').bounding_box()
    if size == (1280, 720):
        assert abs(card['height']-ui('#walk').bounding_box()['height']) < 1, ('the card is no line of its column', card)
    around = frame if beside else card
    assert facts['y'] >= around['y'] and facts['y']+facts['height'] <= around['y']+around['height']+1, (facts, around)
    assert (facts['x'] >= card['x']+card['width']) is beside, (facts, card)
    expect(ui('#placeFacts h2')).to_be_visible(visible=beside)
    expect(ui('#placeFacts h2')).to_have_text(ui('#organism').text_content())
    first, last = ui('#placeFacts dt').first, ui('#placeFacts a')
    assert first.bounding_box()['y'] >= facts['y'], 'the first line lies outside the list'
    read = [row for row in ui('#placeFacts dl > div').all() if (lambda r: r['y'] >= facts['y'] and
            r['y']+r['height'] <= facts['y']+facts['height'])(row.bounding_box())]
    assert len(read) >= 3, (len(read), 'lines can be read without scrolling')
    # No button that shows lies under them, not even with an edge.
    under = page.evaluate("""()=>[...document.querySelectorAll('#view button')].filter(el=>{
        if(!el.checkVisibility({visibilityProperty:true}))return false
        const r=el.getBoundingClientRect()
        return ![[.5,.5],[.5,.1],[.5,.9],[.1,.5],[.9,.5]].every(([u,v])=>
            el.contains(document.elementFromPoint(r.left+u*r.width,r.top+v*r.height)))
    }).map(el=>el.id||el.textContent)""")
    assert not under, under
    last.scroll_into_view_if_needed()
    end, facts = last.bounding_box(), ui('#placeFacts').bounding_box()
    assert end['y']+end['height'] <= facts['y']+facts['height']+1, ('the last line cannot be read', end, facts)
    # The full view leaves nothing but the picture and the way back.
    page.keyboard.press('h')
    expect(ui('#specimen')).to_be_hidden()
    page.keyboard.press('h')
    expect(ui('#specimen')).to_be_visible()
    page.keyboard.press('Escape')
    expect(ui('#specimen')).to_be_hidden()
    # Somebody else's name must not stay while the camera moves on. Two taps
    # in a row would ask for a macro view instead.
    page.wait_for_timeout(600)
    page.touchscreen.tap(*at) if mobile else page.mouse.click(*at)
    expect(ui('#specimen')).to_be_visible()
    ui('#placeMore').click()
    assert first.bounding_box()['y'] >= ui('#placeFacts').bounding_box()['y'], 'the next list begins in its middle'
    page.evaluate("lumenMCP.callTool('lumen_open',{destination:'glass'})")
    expect(ui('#specimen')).to_be_hidden()
    assert not problems, problems
    print(f'{city} {size[0]} x {size[1]}: {title}, {len(told["lines"])} lines', flush=True)
    page.close()


if __name__ == '__main__':
    root = Path(sys.argv[1] if len(sys.argv) > 1 else 'dist').resolve()
    handler = functools.partial(Quiet, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
            args=['--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--disable-webgpu'])
        origin = f'http://127.0.0.1:{server.server_port}/'
        check(browser, origin, 'tokyo', 'MAGNET SHIBUYA', [.2, .4], (1140, 780))
        # A phone, one with a browser's bars, a low window, a small one, one with
        # a column on either side and the narrowest column.
        for size in (390, 844), (375, 553), (667, 420), (820, 740), (1280, 720), (740, 1080):
            check(browser, origin, 'paris', 'Arc de Triomphe', [.55, .35], size)
        browser.close()
        server.shutdown()
