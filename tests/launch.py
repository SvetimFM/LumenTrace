"""Start the real launcher and request every module at the same moment.

python3 tests/launch.py
One reset connection leaves the camera on its error screen.
"""
from collections import Counter
from pathlib import Path
import socket
import subprocess
import sys
from threading import Barrier, Thread

root = Path(__file__).resolve().parent.parent
# Every script that serves the camera needs the same queue of its own or
# from the handler that the browser tests share.
for script in sorted([*root.glob('*.py'), *root.glob('t*/*.py')]):
    text = script.read_text()
    if script.name != 'launch.py' and 'HTTPServer' in text or script == root/'launch.py':
        assert any(s in text for s in ('request_queue_size = 128', 'from convergence import', 'from unified import')), script.name
files = sorted(p for p in (root/'dist').iterdir() if p.suffix in {'.js', '.wgsl', '.css', '.wasm'})
server = subprocess.Popen([sys.executable, root/'launch.py', '--port', '0', '--no-browser'],
                          stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
try:
    port = int(server.stdout.readline().split('127.0.0.1:')[1].split('/')[0])
    # Four rounds of up to 100 simultaneous clients. A browser opens fewer,
    # but reopens them quickly enough to overflow a short backlog.
    results = Counter()

    def fetch(path, gate):
        gate.wait()
        try:
            with socket.create_connection(('127.0.0.1', port), 10) as s:
                s.sendall(f'GET /{path.name} HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n'.encode())
                data = b''
                while part := s.recv(1 << 16):
                    data += part
            head, body = data.split(b'\r\n\r\n', 1)
            good = head.startswith(b'HTTP/1.1 200') and b'no-cache' in head and body == path.read_bytes()
            results['ok' if good else 'wrong'] += 1
        except OSError as e:
            results[type(e).__name__] += 1

    for turn in range(4):
        batch = files[turn::2][:100]
        gate = Barrier(len(batch))
        clients = [Thread(target=fetch, args=(p, gate)) for p in batch]
        for t in clients:
            t.start()
        for t in clients:
            t.join()
    print(dict(results))
    assert set(results) == {'ok'}, results
finally:
    server.terminate()
    server.wait()
