"""Check the shared lens workers and Earth film against a serial replay in Chromium.

CHROMIUM=/path/to/chromium python tests/earth-pool.py [dist] [--rounds 3]
The measured interval is exposure to developed sensor reply on warm maps, at
fixed pose, grid and samples. It excludes DOM updates and compositor time.
"""
import argparse
import functools
from http.server import ThreadingHTTPServer
import os
from pathlib import Path
from statistics import median
import threading

from playwright.sync_api import sync_playwright
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.
from convergence import Quiet

RUN = Path(__file__).with_name('earth-lanes.js').read_text().replace('export async function earthLanes', 'async function earthLanes')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root', type=Path, default=Path('dist'), nargs='?')
    parser.add_argument('--rounds', type=int, default=3)
    args = parser.parse_args()
    handler = functools.partial(Quiet, directory=str(args.root.resolve()))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
            args=['--disable-dev-shm-usage', '--disable-webgpu', '--disable-webgl'])
        page = browser.new_page()
        page.on('console', lambda msg: print(msg.text[:250]) if msg.type in ('error','warning') else None)
        page.goto(f'http://127.0.0.1:{server.server_port}/credits.txt')

        def run(lanes, fallback=False):
            return page.evaluate(RUN, {'lanes': lanes, 'rounds': args.rounds, 'fallback': fallback})

        one, many = run(1), run(5)
        for label, film in one.items():
            other = many[label]
            if label == 'negative':
                assert film == other, 'different DNG bytes'
                continue
            assert film['signature'] == other['signature'], f'{label} changed'
            assert not film['rows'] and other['rows'] and other['active'] == 5, (label, other)
            first, second = median(film['ms']), median(other['ms'])
            print(f'{label} · serial {first:.1f} ms, 5 lanes {second:.1f} ms, {first/second:.2f}×')
        assert run(5, True) == one['orbit']['signature'], 'partial failure corrupted the film'
        print('Earth film, district hits, negative, cancellation, parallel traversal and recovery passed.')
        browser.close()
        server.shutdown()
