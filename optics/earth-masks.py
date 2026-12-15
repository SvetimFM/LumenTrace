"""Build the static planetary atlas from source masks and city-light data.

Run from the project root with Playwright installed. CHROMIUM can point to
a local Chromium executable. Pass --check to compare with the shipped asset.
"""
import base64
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import sys
import threading

from playwright.sync_api import sync_playwright


def encode(data):
    """Literal blocks of 1..128 bytes or (high bit set) runs of 3..130."""
    packed = bytearray()
    start = i = 0
    while i < len(data):
        end = i + 1
        while end < min(i + 130, len(data)) and data[end] == data[i]:
            end += 1
        run = end - i
        if run >= 3 or i - start == 128:
            if i > start:
                packed.append(i - start - 1)
                packed.extend(data[start:i])
            if run >= 3:
                packed.extend((128 + run - 3, data[i]))
                i = end
            start = i
        else:
            i += 1
    if start < i:
        packed.append(i - start - 1)
        packed.extend(data[start:i])
    return packed


def bake(root):
    handler = functools.partial(SimpleHTTPRequestHandler, directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
                                     args=['--disable-gpu'])
        page = browser.new_page()
        page.goto(f'http://127.0.0.1:{server.server_port}/dist/credits.txt')
        data = page.evaluate("async()=> (await import('/optics/earth-masks.js')).bake()")
        browser.close()
        server.shutdown()
    return encode(base64.b64decode(data))


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1]
    target = root / 'dist/earth-masks.bin'
    packed = bake(root)
    if '--check' in sys.argv:
        if target.read_bytes() != packed:
            raise SystemExit('Atlas does not match source masks and lights')
    else:
        target.write_bytes(packed)
    print(f'{target.name} ({len(packed)} bytes)')
