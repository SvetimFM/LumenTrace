# Filming in LumenTrace with WebMCP

Open [Glass Tide](https://svetimfm.github.io/LumenTrace/glass.html) or [Earth](https://svetimfm.github.io/LumenTrace/?continuum=1) in a top-level tab with a WebMCP-capable browser and agent. The agent controls the camera in that tab. You can watch it work, press Escape to cancel a render, and review or download the latest take. Use the [local MCP server](../tools/README.md) for desktop clients that speak MCP over standard input and output. It runs a separate camera with its own Gallery and adds a local save tool.

Try this prompt with a connected agent.

> Explore Glass Quay just after sunset. Find a street with reflections, add a small cyan sign, then mount Rain Glass. Preview two compositions at 16∶9. Pick the stronger one and explain your choice. Save a photo with its DNG. Film a four-second focus pull from a droplet to the lights behind it. Save the clip too.

## Tools

Call `lumen_inspect` first. Use the returned destination IDs, allowed inputs in each tool’s schema, and the stage description for the active location. Every response contains `ok`. Check `error` when it is false. For long renders, take the job ID and poll.

| Tool | What it does |
| --- | --- |
| `lumen_inspect` | Read the pose, lens, available scenes, stage, video formats, viewfinder size, scale stops and recent jobs. Use `detail: "camera"` for a shorter response. |
| `lumen_open` | Open a destination with an optional seed. Use `earth` then `land` for ground level, `drop` for a 3D microscopic scene, or `orbit` for Far Meridian. The last two take a viewpoint from 0 to 5. Other actions include `shuffle`, `return` and `nearby-flower`. |
| `lumen_camera` | Set the pose, optics, exposure, film, sun or scene-specific settings. Omitted controls keep their current values. Inspect the response for lens limits. |
| `lumen_pick` | Trace a ray in the live viewfinder. Probe depth, focus at a point, use `action="macro"` on a surface, place a water bead on Rain Glass, or enter a flower bed. In macro, set focus or aperture to restore optical depth of field. Use `lumen_open` with `destination="return"` to leave. |
| `lumen_edit` | Add, change or remove a prop. Set a lamp, finish, architectural recipe, or glowing text. Inspect the stage for supported values. Stage a city before opening `rain-glass` to photograph it through a wet pane. |
| `lumen_preview` | Trace a JPEG with a 16-bin luminance histogram and fractions near black and white. The image is a data URL in `preview`. The local bridge returns a native MCP image. |
| `lumen_photo` | Render JPEG or PNG. Set `raw: true` for a DNG alongside it, `gallery: false` to skip saving in the photo Gallery, or `wait: false` for a background job. |
| `lumen_video` | Render a silent WebM or MP4. Supply `duration` in seconds and optionally either `keyframes` or a `scale` move. Check `videoFormats` first. Available encoders depend on WebCodecs, frame size and device. |
| `lumen_job` | Use the job `id` and action `status`, `cancel` or `release`. Optional `waitMs` waits up to 30 seconds for completion. Terminal states are `done`, `failed` and `cancelled`. |
| `lumen_media` | Use a completed job’s `files[].id` as `fileId`. Request `download` or `read` base64 chunks. For reads, decode each chunk separately, advancing the byte offset to `nextOffset` until `eof`. |

## A reproducible camera move

This example uses the same tool calls from the browser console. It starts close to the surface, tracks a refracting sphere while rising above the water, and moves the sun across its centre. The motion plays for four seconds regardless of the time each exposure takes. The video uses a copy of the scene and leaves the camera at its starting pose.

```js
await window.lumenMCP.ready
const call = async (tool, args = {}) => {
  const result = await window.lumenMCP.callTool("lumen_" + tool, args)
  if (!result.ok) throw Error(result.error)
  return result
}

await call("open", {destination: "glass", seed: 48713})
const target = [.04, .258, 0]
await call("camera", {
  position: [-.63, .08, -2.5], lookAt: target, lens: 44,
  aperture: 5.6, dispersion: 1.8, ev: -.3, sunAzimuth: -20, sunElevation: 2
})
const preview = await call("preview", {width: 384, height: 216, samples: 4})
console.log(preview.luminance)
const still = await call("photo", {width: 1280, height: 720, samples: 16, raw: true})
console.log(still.files)
let clip = await call("video", {
  width: 768, height: 432, duration: 4, fps: 24, samples: 10, bounces: 8,
  format: (await call("inspect")).videoFormats.includes("mp4") ? "mp4" : "webm",
  keyframes: [
    {at: 0, lookAt: target},
    {at: 4, position: [.48, .431, -1.46], sunAzimuth: 9, sunElevation: 6.5}
  ]
})
while (clip.status === "running") {
  clip = await call("job", {id: clip.id, waitMs: 10000})
}
await call("media", {action: "download", fileId: clip.files[0].id})
```

## Film one surface across scales

Begin in the local scene that contains the subject. On the globe, land first. Aim the camera, then use the `call` helper above to probe the subject. The point uses the live viewfinder's coordinates, even when exporting at a different aspect ratio. Both coordinates default to the centre.

```js
const point = {x: 0.5, y: 0.6}
const {hit, scaleStops} = await call("pick", {...point, action: "probe"})
if (hit.sky) throw Error("Aim at a surface first.")
let zoom = await call("video", {
  width: 640, height: 360, duration: 12, fps: 24, samples: 2,
  scale: {...point, from: scaleStops.includes("earth") ? "earth" : "camera",
          to: "quarks", roundTrip: true}
})
while (zoom.status === "running") {
  zoom = await call("job", {id: zoom.id, waitMs: 10000})
}
await call("media", {action: "download", fileId: zoom.files[0].id})
```

Choose two different entries from `scaleStops` in either order. A geolocated ground camera offers `earth` before `camera`, `macro`, `slide`, `nano`, `molecule`, `atom`, `nucleus`, `proton` and `quarks`. For metals, the molecular stop shows the lattice. Microscopic and deeper views are representative material models.

The take freezes the scene at one instant. Omit `keyframes`, `easing`, `speed`, `bounces` and `spectral`. Use even dimensions up to 1920 pixels per side. With `roundTrip: true` the duration includes the return to the first stop, and the take needs at least three frames. The source camera stays in place.

For a forward loop, use `scale: {from: "earth", to: "quarks", loop: true}` on a geolocated ground camera. The ending passes into a luminous quark and matches back to the opening planet. This artistic transition requires at least 12 frames and cannot be combined with `roundTrip`.

<details>
<summary>Recreate Seattle Gold, a 12-second descent into a gold sphere</summary>

Start in a fresh Glass Tide tab with a landscape viewfinder. Use the `call` helper above. Changing the viewport can slightly shift the sampled point.

```js
await call("open", {destination: "seattle", seed: 8322})
await call("camera", {
  date: "2026-06-14", hour: 20.18, time: 3.64, wetness: .18, haze: .025, wind: 0,
  lens: 34, aperture: 8, focus: 1.26, ev: .18
})
await call("edit", {
  action: "add", shape: "Sphere", material: "Gold", depth: 1.42, radius: .16, screenY: .49
})
const gold = await call("video", {
  name: "Lumen-Seattle-Gold", width: 800, height: 340,
  duration: 12, fps: 24, samples: 2, wait: true,
  format: (await call("inspect")).videoFormats.includes("mp4") ? "mp4" : "webm",
  scale: {from: "earth", to: "quarks", x: .51, y: .48}
})
await call("media", {action: "download", fileId: gold.files[0].id})
```

</details>

## Framing and time

- Use normalized pick coordinates from the top left of the **live viewfinder**. Its aspect ratio can differ from your exports. Set the same width-to-height ratio on previews and final output to check the crop.
- Local axes are X right/east, Y up, Z forward/north. Use metres except in Living Drop, which uses scene units. Angles are in degrees. Positive pitch points up. `lookAt` uses a local point and focuses there unless you supply a focus distance. Focal length is in millimetres. Set `auto: false` to take manual exposure control.
- Keyframes have strictly increasing `at` times in seconds. Each property interpolates independently. The first and last frames sample the endpoints. Relative moves refer to the original pose. Use `pan: 360` for a full turn, `dolly` along the viewing axis, `truck` to move right, or `lift` to move vertically. Choose `smooth`, `linear` or `hold` easing. Focus interpolates in reciprocal distance.
- Scene time advances by `speed / fps` per frame. Zero speed freezes simulation while the camera moves. Earth has its own renderer and fixed scene time. It accepts latitude `lat`, longitude `lon`, altitude in metres and yaw. Omit speed, spectral and bounces on Earth. Earth altitude interpolates logarithmically and longitude crosses the antimeridian by the shorter path.
- One capture owns the camera at a time. Start with a low sample count. Maximum dimensions are 4096 per side and 12 megapixels total, or 960 per side for scouting. Video uses even dimensions, 2–36,000 frames and up to 512 MiB of encoded data. The actual frame count is the rounded product of duration and fps. Render time can greatly exceed playback time.

## Access and retention

Use HTTPS or localhost. Native discovery depends on browser and client support. Check `await window.lumenMCP.ready` for the registered names. The browser adapter supports the [WebMCP ToolManager draft](https://webmachinelearning.github.io/webmcp/) and ModelContext variants. Without native discovery the same schemas are available at `window.lumenMCP.listTools()`. In the local bridge use `lumen_save` instead of browser downloads.

The tools can modify the open scene. They cannot enumerate existing Gallery photos, open the private Pavilion for capture, execute arbitrary scripts or choose a filesystem path. The daily challenge and embedded frames do not register tools. The website can request external terrain and map tiles for custom Earth pins when flying below 2 km or landing. The desktop bridge blocks these network requests.

Previews are temporary. Finished jobs and file handles belong to the current tab. Older jobs are evicted after 16 jobs or when retained media exceed 512 MiB, keeping the newest job. Save important files before release, reload or closing the tab. Releasing a job leaves its Gallery entry intact. The browser may require permission for multiple downloads. Use Review to save individual files.

## Check the integration

The native test needs Playwright, a Chromium build exposing the ModelContext test interface, FFmpeg and ffprobe. Set `CHROMIUM` to use a specific browser. The test enables WebMCP in its own isolated browser process.

```sh
node tests/agent-camera.mjs
node tests/agent-stage.mjs
python tests/webmcp.py
python tests/agent-film.py
python tests/agent-video.py
python tools/test_lumen_mcp.py
```
