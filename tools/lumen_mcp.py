"""Give a stdio MCP client its own local LumenTrace camera."""
import argparse
import asyncio
import base64
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import secrets
from threading import Thread

import anyio
from mcp import types
from mcp.server import Server
from mcp.server.stdio import stdio_server
from playwright.async_api import async_playwright

DIST = Path(__file__).resolve().parents[1] / "dist"
CHUNK = 196608
SUFFIX = {
    "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp",
    "image/x-adobe-dng": ".dng", "image/x-dng": ".dng",
    "video/webm": ".webm", "video/mp4": ".mp4",
}


class Assets(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript",
                      ".wasm": "application/wasm", ".wgsl": "text/plain"}

    def send_head(self):
        path = Path(self.translate_path(self.path)).resolve()
        if (self.headers.get("Host") != f"127.0.0.1:{self.server.server_port}"
                or not path.is_relative_to(DIST) or not path.is_file()):
            self.send_error(404)
            return None
        return super().send_head()

    def log_message(self, *args):
        pass


class Site(ThreadingHTTPServer):
    # The camera loads about 170 modules at once. The default backlog of 5
    # resets some of those connections and the page never starts.
    request_queue_size = 128


@contextmanager
def site():
    if not (DIST / "glass.html").is_file():
        raise FileNotFoundError("Keep tools/ and dist/ together in the LumenTrace checkout.")
    with Site(("127.0.0.1", 0), partial(Assets, directory=DIST)) as http:
        Thread(target=http.serve_forever, daemon=True).start()
        try:
            yield f"http://127.0.0.1:{http.server_port}/"
        finally:
            http.shutdown()


async def invoke(page, name, args):
    # Propagate MCP request cancellation to the same browser AbortSignal as WebMCP.
    key = secrets.token_hex(12)
    try:
        return await page.evaluate("""async ([id,name,args]) => {
            const running = window.lumenBridgeCalls ??= new Map()
            const ac = new AbortController()
            running.set(id, ac)
            try {return await window.lumenMCP.callTool(name, args, {signal:ac.signal})}
            finally {running.delete(id)}
        }""", [key, name, args])
    except asyncio.CancelledError:
        with anyio.move_on_after(2, shield=True):
            await page.evaluate("id => window.lumenBridgeCalls?.get(id)?.abort()", key)
        raise


async def save(page, output, info):
    # Only the operator's output directory and generated names reach the filesystem.
    mime = info["mime"].split(";", 1)[0]
    suffix = SUFFIX.get(mime)
    if not suffix or not isinstance(info["bytes"], int) or info["bytes"] <= 0:
        raise ValueError("Unsupported capture type or invalid size.")
    output.mkdir(parents=True, exist_ok=True)
    path = output / f"Lumen-{secrets.token_hex(10)}{suffix}"
    size, offset = info["bytes"], 0
    with path.open("xb") as out:
        try:
            while offset < size:
                chunk = await invoke(page, "lumen_media", {
                    "action": "read", "fileId": info["id"], "offset": offset,
                    "length": min(CHUNK, size - offset),
                })
                if not chunk.get("ok"):
                    raise ValueError(chunk.get("error", "Capture is no longer available."))
                data = base64.b64decode(chunk["base64"], validate=True)
                offset += len(data)
                if (not 0 < len(data) <= CHUNK or offset > size or chunk["nextOffset"] != offset
                        or chunk["eof"] != (offset == size)):
                    raise ValueError("Incomplete or inconsistent media stream.")
                out.write(data)
            out.flush()
        except BaseException:
            out.close()
            path.unlink(missing_ok=True)
            raise
    return {"ok": True, "path": str(path), "mime": mime, "bytes": size}


def response(result):
    """Keep images out of the text transcript and avoid duplicating them in JSON."""
    content = []
    for key in ("preview", "thumbnail"):
        url = result.get(key)
        if isinstance(url, str) and url.startswith("data:image/jpeg;base64,"):
            content.append(types.ImageContent(type="image", mimeType="image/jpeg",
                                              data=result.pop(key).split(",", 1)[1]))
    content.insert(0, types.TextContent(type="text", text=json.dumps(result, separators=(",", ":"))))
    return types.CallToolResult(content=content, structuredContent=result, isError=not result.get("ok"))


def bridge(page, output):
    app = Server(
        "LumenTrace",
        instructions="Inspect the scene, preview, then capture. Use lumen_save with a completed "
                     "file ID to keep media on this computer. Browser downloads are disabled.",
    )
    files = {}

    @app.list_tools()
    async def tools():
        entries = await page.evaluate("() => window.lumenMCP.listTools()")
        public = []
        for entry in entries:
            hints = entry.get("annotations") or {}
            public.append(types.Tool(
                name=entry["name"], description=entry["description"], inputSchema=entry["inputSchema"],
                annotations=types.ToolAnnotations(readOnlyHint=hints.get("readOnlyHint", False),
                                                  openWorldHint=False),
            ))
        public.append(types.Tool(
            name="lumen_save",
            description="Save a finished capture from this session to the configured local folder. "
                        "Use files[].id from a completed job. Returns a new unique path.",
            inputSchema={"type": "object", "properties": {"fileId": {"type": "string"}},
                         "required": ["fileId"], "additionalProperties": False},
            annotations=types.ToolAnnotations(readOnlyHint=False, destructiveHint=False, openWorldHint=False),
        ))
        return public

    @app.call_tool()
    async def call(name, arguments):
        if name == "lumen_save":
            info = files.get(arguments["fileId"])
            if not info:
                return response({"ok": False, "error": "Use a file ID from a completed capture in this session."})
            return response(await save(page, output, info))
        result = await invoke(page, name, arguments)
        if result.get("ok"):
            for item in result.get("files", []):
                files[item["id"]] = item
        return response(result)

    return app


async def run(options):
    with site() as origin:
        async with async_playwright() as pw:
            browser = await pw.chromium.launch(
                executable_path=os.getenv("CHROMIUM"), headless=not options.headed,
                args=["--enable-features=WebMCP,WebMCPTesting", "--disable-dev-shm-usage"],
            )
            context = await browser.new_context(accept_downloads=False, service_workers="block")

            async def local(route):
                if route.request.url.startswith(origin) and route.request.method == "GET":
                    await route.continue_()
                else:
                    await route.abort()

            await context.route("**/*", local)
            page = await context.new_page()
            await page.goto(origin + "glass.html", wait_until="domcontentloaded")
            await page.wait_for_function("!!window.lumenMCP", timeout=60000)
            await page.evaluate("() => window.lumenMCP.ready")
            app = bridge(page, options.output.expanduser().resolve())
            async with stdio_server() as (reader, writer):
                await app.run(reader, writer, app.create_initialization_options())
            await browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path.home() / "Pictures" / "Lumen")
    parser.add_argument("--headed", action="store_true", help="Show the dedicated camera window.")
    asyncio.run(run(parser.parse_args()))
