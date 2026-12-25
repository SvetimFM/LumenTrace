"""Browser validation of tracing, cancellation and orbital JPEG download."""
import functools
from http.server import ThreadingHTTPServer
import os
from pathlib import Path
import sys
import threading
from playwright.sync_api import expect, sync_playwright
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.
from convergence import Quiet


def check(page, origin):
    failures = []
    page.on('pageerror', lambda exc: failures.append(str(exc)))
    page.on('response', lambda response: failures.append(response.url)
            if response.status >= 400 else None)
    page.set_default_timeout(60000)
    ui = page.locator
    page.add_init_script("localStorage.lumenEngine=JSON.stringify({backend:'cpu',side:1280,n:4,still:4,fps:60,raw:1,bounces:6})")
    page.goto(origin+'?continuum=1')
    save = ui('#earthFlight .efPhoto')
    save.wait_for()
    ui('.efNegative').wait_for()
    save.click()
    expect(save).to_have_accessible_name('Cancel exposure')
    save.click()
    expect(save).to_have_accessible_name('Save orbital view')
    ui('[data-zoom=".82"]').click()
    expect(ui('.efZone')).to_have_text('City map', timeout=30000)
    ui('.efNegative').wait_for()
    ui('[data-zoom="0"]').click()
    expect(ui('.efLevel output')).to_contain_text('13,500 km')
    ui('.efNegative').wait_for()
    with page.expect_download(timeout=120000) as pending:
        save.click()
    download = pending.value
    assert download.suggested_filename.endswith('13500000m.jpg')
    raw = download.path().read_bytes()
    assert raw[:2] == b'\xff\xd8' and raw[-2:] == b'\xff\xd9'
    assert len(raw) > 30000
    expect(ui('.efFilm')).to_contain_text('4 spp')
    with page.expect_download() as pending_raw:
        ui('.efDNG').click()
    dng = pending_raw.value
    assert dng.suggested_filename.endswith('13500000m.dng')
    assert dng.path().read_bytes()[:4] == b'II*\x00'
    expect(ui('.efFilm')).to_contain_text('1278 × 852')
    if out := os.getenv('PREVIEWS'):
        download.save_as(Path(out) / 'earth.jpg')
        page.screenshot(path=str(Path(out) / 'earth-camera.jpg'),quality=95)
    ui('.efGo').click()
    ui('#earthFlight').wait_for(state='detached')
    expect(ui('#walk')).to_be_visible(timeout=30000)
    assert not failures, failures
    print('Planetary exposure cancellation, chart, 4 spp JPEG, DNG and landing passed.')


if __name__ == '__main__':
    root = Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
    handler = functools.partial(Quiet, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
            args=['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--disable-webgpu'])
        check(browser.new_page(viewport=dict(width=1130,height=740)), f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
