"""Exercise the static camera and read its downloaded DNGs with LibRaw.

Run with python tests/dng.py. Requires Playwright, a Chromium browser,
rawpy, tifffile and NumPy. Set CHROMIUM to choose a local browser binary.
The temporary Playwright browser profile keeps the user's Gallery untouched.
"""
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from urllib.parse import urljoin

import numpy as np
from playwright.sync_api import sync_playwright
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.
import rawpy
import tifffile

ROOT = Path(__file__).resolve().parents[1]


def inspect(path, mono=False):
    with rawpy.imread(str(path)) as raw, tifffile.TiffFile(path) as tiff:
        image = tiff.pages[0]
        assert np.array_equal(raw.raw_image_visible, image.asarray())
        assert raw.white_level == 16383
        assert raw.black_level_per_channel[0] == 512
        assert image.tags[34665].value["ISOSpeedRatings"] == 100
        developed = raw.postprocess(use_camera_wb=True)
        assert developed.shape[-1] == (1 if mono else 3)
        assert developed.max() > 0
        print(image.tags[272].value, developed.shape)
    return path.read_bytes()


def browser_test(url):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"),
            args=["--disable-dev-shm-usage", "--disable-webgpu", "--enable-unsafe-swiftshader"])
        page = browser.new_page(viewport={"width": 1100, "height": 780}, reduced_motion="reduce")
        page.set_default_timeout(90000)
        issues = []
        page.on("pageerror", lambda e: issues.append(str(e)))
        page.on("response", lambda r: issues.append(r.url) if r.status >= 400 else None)
        page.add_init_script("""if(!localStorage.lumenEngine)
            localStorage.lumenEngine=JSON.stringify({backend:'cpu',side:1280,n:4,fps:60,bounces:4,spectral:1})""")
        ui = page.locator

        def download(button):
            with page.expect_download() as event:
                ui(button).click()
            assert event.value.suggested_filename.endswith(".dng")
            return inspect(event.value.path())

        page.goto(urljoin(url, "glass.html"))
        ui("#load").wait_for(state="hidden")
        ui("#quality").click()
        ui('button[data-option=coating][data-v="2"]').click()
        assert "stops" in ui("#sensorReadout").text_content()
        ui("#finishQuality").click()
        ui("#shoot").click()
        ui("#printing").wait_for(state="hidden")
        ui("#gallery").click()
        ui('[data-shot="0"]').click()
        saved = download("#downloadDNG")
        page.reload()
        ui("#load").wait_for(state="hidden")
        ui("#gallery").click()
        ui('[data-shot="0"]').click()
        assert saved == download("#downloadDNG")
        ui("#close").click()
        ui("#sequences").click()
        ui("[data-sequence=long]").click()
        for name, value in [("count", "3"), ("side", "320"), ("n", "2")]:
            ui(f"#sqProgram select[name={name}]").select_option(value)
        ui("#sqExpose").click()
        ui("#sqSave").wait_for()
        original = download("#sqRaw")
        ui("#gradeev").press("ArrowRight")
        assert download("#sqRaw") == original
        page.set_viewport_size({"width": 390, "height": 844})
        assert ui("#sqReview").evaluate("e=>e.offsetWidth>=e.scrollWidth")
        assert not issues, issues
        browser.close()


if __name__ == "__main__":
    with TemporaryDirectory() as folder:
        subprocess.run(["node", "tests/negative.mjs"], cwd=ROOT,
                       env={**os.environ, "PROOFS": folder}, check=True)
        for index in range(6):
            inspect(Path(folder) / f"sensor-{index}.dng", index == 5)
    server = subprocess.Popen([sys.executable, str(ROOT / "launch.py"), "--no-browser", "--port", "0"],
                              stdout=subprocess.PIPE, text=True)
    try:
        browser_test(server.stdout.readline().split()[1])
    finally:
        server.terminate()
        server.wait()
    print("DNG round trips passed on all six sensors and both browser capture paths.")
