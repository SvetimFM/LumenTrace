"""Run the actual MCP stdio handshake, camera tools and local media export."""
import asyncio
from base64 import b64decode
import os
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client


async def exercise(output):
    server = StdioServerParameters(
        command=sys.executable,
        args=[str(Path(__file__).with_name("lumen_mcp.py")), "--output", str(output)],
        env={k: os.environ[k] for k in ("CHROMIUM", "PLAYWRIGHT_BROWSERS_PATH") if k in os.environ},
    )
    async with stdio_client(server) as streams, ClientSession(*streams) as client:
        await client.initialize()
        tools = {tool.name for tool in (await client.list_tools()).tools}
        assert {"lumen_inspect", "lumen_preview", "lumen_photo", "lumen_video", "lumen_save"} <= tools

        async def call(name, **args):
            result = await client.call_tool(name, args)
            assert not result.isError, result.content[0].text
            return result.structuredContent

        async def export(file):
            result = await call("lumen_save", fileId=file["id"])
            path = Path(result["path"])
            assert path.parent == output and path.stat().st_size == file["bytes"]
            return path

        assert "quarks" in (await call("lumen_inspect"))["scaleStops"]
        await call("lumen_camera", pan=4)
        preview = await client.call_tool("lumen_preview", {"width": 256, "height": 144})
        assert not preview.isError, preview.content[0].text
        assert any(c.type == "image" and b64decode(c.data).startswith(b"\xff\xd8") for c in preview.content)
        photo = await call("lumen_photo", width=448, height=256, samples=2, raw=True, gallery=False)
        image, raw = sorted(photo["files"], key=lambda f: f["mime"] != "image/jpeg")
        first = await export(image)
        second = await export(image)
        assert first != second and first.read_bytes() == second.read_bytes()
        assert first.read_bytes().startswith(b"\xff\xd8") and raw["bytes"] > 196608
        assert (await export(raw)).read_bytes().startswith(b"II*\x00")
        clip = await call("lumen_video", width=320, height=180, samples=1, fps=6, duration=1,
                          format="webm", keyframes=[{"at": 1, "pan": 5}], wait=True)
        assert (await export(clip["files"][0])).read_bytes().startswith(b"\x1aE\xdf\xa3")
        zoom = await call("lumen_video", width=160, height=90, samples=1, fps=6, duration=1,
                          format="webm", scale={"from": "macro", "to": "quarks"}, wait=True)
        assert zoom["scale"]["to"] == "quarks" and zoom["frames"] == 6
        assert (await export(zoom["files"][0])).read_bytes().startswith(b"\x1aE\xdf\xa3")
        for bad in ({"fileId": "../outside"}, {"fileId": image["id"], "path": "../outside"}):
            assert (await client.call_tool("lumen_save", bad)).isError
        assert len(list(output.iterdir())) == 5
        print(f"{len(tools)} MCP tools, image preview, JPEG, multi-chunk DNG, keyframe and scale WebM, file isolation passed.")


def test_stdio():
    with TemporaryDirectory() as directory:
        asyncio.run(exercise(Path(directory).resolve()))


if __name__ == "__main__":
    test_stdio()
