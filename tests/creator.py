"""Check the local launcher, structural edits, shared setups and capture exports.

Run from the source checkout or from an extracted build. Requires Playwright
and Chromium. Set CHROMIUM to override Playwright's default executable.
"""
from base64 import urlsafe_b64decode
import json
import os
from pathlib import Path
import subprocess
import sys
from zipfile import ZipFile

from playwright.sync_api import sync_playwright, expect
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.


def objects(link):
    return json.loads(urlsafe_b64decode(link.split('#v=')[1] + '==='))[3]


def check(page, url):
    page.set_default_timeout(45000)
    issues = []
    page.on('pageerror', lambda err: issues.append(str(err)))
    page.on('response', lambda r: issues.append(r.url) if r.status >= 400 else None)
    ui = page.locator
    page.goto(url)
    ui('#earthFlight .efGo:enabled').click()
    ui('#earthFlight').wait_for(state='detached')
    ui('[data-mode="Objects"]').click()
    ui('#addObject').click()
    ui('[data-things="0"]').click()
    ui('[data-form-id="11"]').click()
    seed = ui('#structureSeed')
    if os.getenv('SEED_STEPPER'):
        # Some headless builds accept native spin controls but drop IME
        # insertion. Only the final ArrowUp sends an event to the editor.
        seed.evaluate("el => { el.valueAsNumber = 3158 }")
        seed.press('ArrowUp')
    else:
        seed.fill('3159')
    expect(seed).to_have_value('3159')
    ui('[data-ground="1"]').click()
    ui('[data-finish-id="1"]').click()
    expect(ui('#placeProp')).to_have_text('Place truss')
    ui('#placeProp').click()
    ui('[data-mode="Camera"]').click()
    ui('#share').click()
    setup = ui('#setupURL').input_value()
    assert objects(setup)[-1][-1] == [3159, 4, 100]
    # First navigate within the current document, then start a fresh one.
    assert page.url.split('#')[0] == setup.split('#')[0]
    for fresh in [False, True]:
        if fresh:
            page.goto('about:blank')
        page.goto(setup)
        ui('#dialog').wait_for(state='hidden')
        ui('#load').wait_for(state='hidden')
        ui('#share').click()
        assert objects(ui('#setupURL').input_value()) == objects(setup)
        ui('#close').click()
    print('Ground truss, measurements, same-tab and fresh setup links passed.')
    # A thing of the catalogue: found by a word, in a substance of one's choice.
    ui('[data-mode="Objects"]').click()
    ui('#addObject').click()
    ui('[data-things="1"]').click()
    ui('#thingSearch').fill('thonet')
    expect(ui('[data-thing]:visible')).to_have_count(1)
    ui('#thingSubstance').select_option(label='Oak')
    expect(ui('#propDetail')).to_have_text('42 × 84 × 51 cm')
    ui('#placeProp').click()
    ui('#dialog').wait_for(state='hidden')
    expect(ui('[data-key=substance] b')).to_have_text('Oak')
    expect(ui('[data-key=r] b')).to_have_text('Real')
    ui('[data-mode="Camera"]').click()
    ui('#share').click()
    assert objects(ui('#setupURL').input_value())[-1][-1] == [1, -1, 70]
    ui('#close').click()
    print('A chair of oak was found, placed and shared.')
    ui('#sequences').click()
    for mode in ('long', 'motion'):
        ui(f'[data-sequence="{mode}"]').click()
        for name, value in [('count', '3'), ('side', '320'), ('n', '2')]:
            ui(f'#sqProgram select[name={name}]').select_option(value)
        ui('#sqExpose').click()
        ui('#sqSave').wait_for(timeout=90000)
        with page.expect_download() as linear:
            ui('#sqLinear').click()
        magic, size, scale, pixels = linear.value.path().read_bytes().split(b'\n', 3)
        width, height = map(int, size.split())
        assert magic == b'PF' and float(scale) < 0
        # The whole 3:2 sensor in whole pixels, inside the chosen long edge.
        assert (width, height) == (318, 212) and len(pixels) == width * height * 12
        with page.expect_download() as archive:
            ui('#sqFramesZip').click()
        with ZipFile(archive.value.path()) as frames:
            assert not frames.testzip()
            assert len(frames.namelist()) == 4
            assert json.loads(frames.read('sequence.json'))['mode'] == mode
            for i in range(1, 4):
                assert frames.read(f'frame-{i:03}.jpg').startswith(b'\xff\xd8')
        print(mode, 'linear RGB and JPEG frame archive passed.')
        ui('#sqBack').click()
    assert not issues, issues


if __name__ == '__main__':
    launch = Path(__file__).resolve().parents[1] / 'launch.py'
    proc = subprocess.Popen([sys.executable, str(launch), '--no-browser', '--port', '0'],
                            stdout=subprocess.PIPE, text=True)
    try:
        origin = proc.stdout.readline().split()[1]
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
                args=['--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--disable-webgpu'])
            page = browser.new_page(viewport=dict(width=1440, height=900), reduced_motion='reduce')
            check(page, origin)
            browser.close()
    finally:
        proc.terminate()
        proc.wait()
