# Use LumenTrace from a desktop MCP client

This optional server gives a client that speaks MCP over standard input and output its own Chromium camera. It starts in Glass Tide and reads the bundled app from `dist/` over a temporary loopback address. The browser tools and the graphical camera use the same scene and renderer. A client with native WebMCP can use the website directly.

## Install

From the repository root, use Python 3.10 or later and run these commands in a virtual environment.

```sh
python -m pip install -r tools/requirements.txt
python -m playwright install chromium
python tools/test_lumen_mcp.py
```

To reuse a compatible Chromium installation, set `CHROMIUM` to its executable path in the server environment. The test uses a fresh browser and a temporary output folder. It checks the MCP handshake, a visual preview, a JPEG, a DNG, a WebM clip and rejection of arbitrary output paths.

## Connect

Add a local stdio server in your MCP client. For clients using the `mcpServers` convention, replace all three absolute paths in this example. The executable should be the Python interpreter that has the dependencies installed.

```json
{
  "mcpServers": {
    "lumen": {
      "command": "/absolute/path/to/.venv/bin/python",
      "args": [
        "/absolute/path/to/LumenTrace/tools/lumen_mcp.py",
        "--output",
        "/absolute/path/to/Pictures/Lumen"
      ]
    }
  }
}
```

Add `"--headed"` to `args` to watch the camera. The default output folder is `~/Pictures/Lumen`. Each client session gets a fresh tab with an isolated Gallery. The bridge blocks off-origin browser requests, so custom Earth locations can fall back to generated terrain. Bundled cities and studios work offline.

## Make a take

Try asking your agent to do the following.

> Open Glass Quay at blue hour. Preview the street and use the reflections to choose a composition. Take a still with a DNG and film a slow five-degree pan. Save the still, negative and clip locally, then give me their paths.

Use `lumen_inspect` to discover settings and `lumen_preview` to see an image in the conversation. For a short test, call `lumen_video` with the following input.

```json
{
  "width": 320, "height": 180, "samples": 1,
  "fps": 6, "duration": 1, "format": "webm",
  "keyframes": [{"at": 1, "pan": 5}],
  "wait": true
}
```

For longer renders use `"wait": false` and check `lumen_job` with `{"id":"<job ID>","action":"status"}`. Once a capture finishes, call `lumen_save` with `{"fileId":"<files[].id>"}` for each file you want. It writes a fresh filename under the configured output folder and returns its absolute path. Save before releasing the job or closing the client. Browser downloads are disabled in the bridge.
