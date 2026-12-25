"""Real pointer picks through Seattle's café glass. Run with CHROMIUM set
to a system browser or with the Chromium version installed by Playwright.
Pass a staged release folder to test the versioned site before publishing.
"""
import functools
from http.server import ThreadingHTTPServer
import os
import re
from pathlib import Path
import sys
import threading
import time

from playwright.sync_api import expect, sync_playwright
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.

from convergence import Quiet


def check(browser, origin, width, height):
    mobile = width < 600
    page = browser.new_page(viewport=dict(width=width, height=height),
                            has_touch=mobile, is_mobile=mobile,
                            reduced_motion="reduce")
    page.set_default_timeout(60000)
    problems = []
    page.on("pageerror", lambda exc: problems.append(str(exc)))
    page.on("response", lambda r: problems.append(f"{r.status} {r.url}") if r.status >= 400 else None)
    page.on("console", lambda m: print(m.text[:350], flush=True) if m.type == "error" else None)
    start = time.monotonic()
    ui = page.locator

    def mark(label):
        print(f"{width} × {height}, {time.monotonic()-start:.1f}s: {label}", flush=True)
        if folder := os.getenv("PREVIEWS"):
            page.screenshot(path=str(Path(folder) / f"cafe-{width}-{label}.jpg"), quality=91)

    page.goto(origin + "?continuum=1&cafe=bee")
    ui("#load").wait_for(state="hidden")
    expect(ui("#worldName")).to_contain_text("Seattle")
    expect(ui("#earthFlight")).to_have_count(0)
    expect(ui("#vantage")).to_be_visible()
    expect(ui("#kitFocal")).to_have_text("1050 mm")
    # A narrow margin sets heading and height on two lines. Compare the label
    # itself, not how it is laid out.
    before = ui("#globe span").text_content()
    mark("bee")

    # The untouched 8322 seed, initial flight phase and 1050 mm lens provide
    # a repeatable landmark. Coordinates are fractions of the full-frame
    # 36 mm sensor width. The live crop may be landscape or portrait.
    def inspect(dx, dy, wing):
        if mobile:
            ui("#dive").tap()
        else:
            page.keyboard.press("z")
        expect(ui("#screen")).to_have_class(re.compile("probing"))
        box = ui("#screen").bounding_box()
        short, long = sorted((box["width"], box["height"]))
        scale = max(long, 1.5 * short)
        x = box["x"] + box["width"]/2 + dx*scale
        y = box["y"] + box["height"]/2 + dy*scale
        if mobile:
            page.touchscreen.tap(x, y)
        else:
            page.mouse.click(x, y)
        label = ui("#surfaceWidth")
        expect(label).to_be_visible(timeout=30000)
        expect(label).to_have_attribute("title", re.compile("Chitin"))
        identity = label.get_attribute("title").split(" · ")[-1]
        expect(ui("#matter")).to_have_count(0)
        ui("#surfaceMicro").click()
        expect(label).to_contain_text("µm")
        assert label.get_attribute("title").endswith(identity)
        expect(ui("#status span")).to_have_text("Ready",timeout=60000)
        mark(wing.replace(" ", "-"))
        if mobile:
            ui("#surfaceBack").tap()
        else:
            page.keyboard.press("Escape")
        expect(label).to_be_hidden()
        expect(ui("#globe span")).to_have_text(before)
        expect(ui("#kitFocal")).to_have_text("1050 mm")
        expect(ui("#vantage")).to_be_visible()

    inspect(24/550, -12/550, "Left forewing")
    inspect(-57/550, 24/550, "Right forewing")
    ui("#vantage").click()
    expect(ui("[data-cafe]")).to_have_count(3)
    expect(ui("[data-cafe] img")).to_have_count(3)
    page.wait_for_function("""() => Array.from(document.querySelectorAll('[data-cafe] img'))
                                    .every(i => i.naturalWidth >= 400)""")
    mark("views")
    for name, lens in [("entrance", 11), ("window", 18), ("bee", 1050)]:
        if name != "entrance":
            ui("#vantage").click()
        ui(f'[data-cafe="{name}"]').click()
        ui("#dialog").wait_for(state="hidden")
        expect(ui("#worldName")).to_contain_text("Seattle")
        expect(ui("#kitFocal")).to_have_text(f"{lens} mm")
        expect(ui("#globe span")).to_contain_text("1.7 m" if name == "entrance" else "1.3 m")
    expect(ui("#globe span")).to_have_text(before)
    inspect(24/550, -12/550, "Left forewing")
    assert not problems, problems
    mark("returned")
    page.close()


if __name__ == "__main__":
    root = Path(sys.argv[1] if len(sys.argv) > 1 else "dist").resolve()
    handler = functools.partial(Quiet, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(
            executable_path=os.environ.get("CHROMIUM"),
            args=["--disable-dev-shm-usage", "--enable-unsafe-swiftshader", "--disable-webgpu"],
        )
        for size in [(1140, 780), (390, 844)]:
            check(browser, f"http://127.0.0.1:{server.server_port}/", *size)
        browser.close()
        server.shutdown()
