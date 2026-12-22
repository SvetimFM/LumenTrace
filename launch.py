"""Open the prebuilt LumenTrace camera on this computer, using Python 3.8+."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser


class Camera(SimpleHTTPRequestHandler):
    # The camera loads about 170 modules. Reuse connections for them.
    protocol_version = "HTTP/1.1"
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".css": "text/css",
        ".wasm": "application/wasm",
        ".wgsl": "text/plain",
        ".frag": "text/plain",
    }

    def end_headers(self):
        # Revalidate so an edited module never runs beside a cached one.
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_request(self, code="-", size="-"):
        if str(code).startswith(("4", "5")):
            super().log_request(code, size)


class Server(ThreadingHTTPServer):
    # The default backlog of 5 resets connections during the module burst,
    # and one missing module stops the camera from starting.
    request_queue_size = 128


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8080)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    root = Path(__file__).resolve().parent / "dist"
    if not (root / "index.html").is_file():
        parser.error("Extract the complete archive before launching LumenTrace.")
    if not 0 <= args.port <= 65535:
        parser.error("Choose a port from 0 to 65535.")
    try:
        server = Server(("127.0.0.1", args.port), partial(Camera, directory=str(root)))
    except OSError as e:
        parser.error(f"{e}. Try another port with --port 8081.")
    with server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"LumenTrace  {url}   Press Ctrl+C to stop.", flush=True)
        if not args.no_browser:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
