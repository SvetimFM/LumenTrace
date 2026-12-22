# Filming in LumenTrace with WebMCP

Open [Glass Tide](https://svetimfm.github.io/LumenTrace/glass.html) or [Earth](https://svetimfm.github.io/LumenTrace/?continuum=1) in a top-level tab with a WebMCP-capable browser and agent. The agent controls the camera in that tab. You can watch it work, press Escape to cancel a render, and review or download the latest take. Use the [local MCP server](../tools/README.md) for desktop clients that speak MCP over standard input and output. It runs a separate camera with its own Gallery and adds a local save tool.

Try this prompt with a connected agent.

> Explore Glass Quay just after sunset. Find a street with reflections, add a small cyan sign, then mount Rain Glass. Preview two compositions at 16∶9. Pick the stronger one and explain your choice. Save a photo with its DNG. Film a four-second focus pull from a droplet to the lights behind it. Save the clip too.

## Tools

Call `lumen_inspect` first. Use the returned destination IDs, allowed inputs in each tool’s schema, and the stage description for the active location. The returned `rendering` record reports the current viewfinder backend, adapter, fallback reason, internal resolution and output dimensions. Captures report their own actual backend. Every response contains `ok`. Check `error` when it is false. For long renders, take the job ID and poll.

| Tool | What it does |
| --- | --- |
| `lumen_inspect` | Read the pose, lens, available scenes, stage, video formats, viewfinder size and recent jobs. Use `detail: "camera"` for a shorter response. |
| `lumen_open` | Open a destination with an optional seed. Use `earth` then `land` for ground level, `drop` for a 3D microscopic scene, or `orbit` for Far Meridian. The last two take a viewpoint from 0 to 5. Other actions include `shuffle`, `return` and `nearby-flower`. |
| `lumen_camera` | Set the pose, optics, exposure, film, sun or scene-specific settings. Omitted controls keep their current values. Inspect the response for lens limits. |
| `lumen_pick` | Probe depth, focus, track a patch, select a model atom, frame a macro view, place a bead or enter a planting. Use `lumen_open` with `destination="return"` to leave an inspection. |
| `lumen_refine` | Request native resolution and a noise target for the frame or a selected point. Inspect progress, pause or resume. |
| `lumen_edit` | Add, change or remove a prop. Set a lamp, finish, architectural recipe, or glowing text. Inspect the stage for supported values. Stage a city before opening `rain-glass` to photograph it through a wet pane. |
| `lumen_preview` | Trace a JPEG with a 16-bin luminance histogram and fractions near black and white. The image is a data URL in `preview`. The local bridge returns a native MCP image. |
| `lumen_photo` | Render JPEG or PNG. Set `raw: true` for a DNG alongside it, `gallery: false` to skip saving in the photo Gallery, or `wait: false` for a background job. |
| `lumen_video` | Render a silent WebM or MP4. Supply `duration` in seconds and optional `keyframes`. Check `videoFormats` first. Available encoders depend on WebCodecs, frame size and device. |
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

## Replay the waterfront

[Waterfront](evidence/waterfront.json) starts above Earth and records one 56-second exposure sequence at 1280 × 720, 24 fps and 16 samples per pixel. Send the array entries in order. The first two calls open Earth and set the source clock, lens and pin. The third starts a single movie job. At 16 seconds the camera acquires the wing at 38.75% across and 52.22% down the movie gate. Simulation continues at 0.025× during both the descent and the pullback. The public controls also support [frozen Maple bark](evidence/maple.json) and a [short Seattle take](evidence/seattle.json).

To scout the path, copy the video arguments and change only the sampling and encoding settings. Keep the aspect ratio. For example, this function uses the bridge in the open camera tab. Its input is a parsed replay array.

```js
async function scout(steps) {
  const call = async (name, args) => {
    const reply = await window.lumenMCP.callTool(name, args)
    if (!reply.ok) throw Error(reply.error)
    return reply
  }
  let movie
  for (const {name, arguments: args} of steps) {
    const settings = name === 'lumen_video'
      ? {...args, width: 224, height: 126, fps: 8, samples: 2, bounces: 6, wait: false}
      : args
    movie = await call(name, settings)
  }
  while (movie.status === 'running') {
    movie = await call('lumen_job', {id: movie.id, waitMs: 1500})
  }
  if (movie.status !== 'done') throw Error(movie.error || movie.status)
  return movie
}
```

Use the returned file ID with `lumen_media`. A completed job reports the backend, any fallback reason and the latest observation. The movie also records the model and physical field along the way. At sub-optical scales the image is an illustrative material model. Unknown surface finishes use a marked mineral fallback. Chemical composition and particle structure are illustrative.

## Framing and time

- Give `lumen_pick` normalized coordinates from the top left. The default gate is the live viewfinder. Pass `aspect` equal to the export width divided by height for a different crop. Use the same ratio on the preview and final exposure.
- Use `action: "track"` to retain a surface address. Set `throughGlass: true` for a subject behind a pane. On an illustrative section, `action: "core"` selects a highlighted atom. A smaller `field` opens finer structure at the selected site. The long edge is measured in metres down to `6.5e-16`. Use `frameX` and `frameY` to move the tracked patch relative to the centre in fractions of the long edge. Positive Y points up.
- For a mid-shot acquisition, put `track: {x, y}` on a keyframe. It uses the movie gate at that timestamp. Later field keys interpolate logarithmically about that site. A subsequent position key can release the site and carry on walking. Keep lens zoom, manual focus and physical field as separate controls.
- Local axes are X east, Y up and Z north. Distances are metres except for the scene units in Living Drop. Angles are degrees. Positive pitch looks up. `lookAt` focuses at its target unless you set a focus distance. Focal length is in millimetres. Use `auto: false` for manual exposure.
- On Earth, specify latitude `lat`, longitude `lon`, altitude in metres and yaw. Positive altitudes interpolate logarithmically. Longitude takes the short route across the antimeridian. Each shutter sample resolves its own camera and map coverage.
- Give keyframes strictly increasing `at` times in seconds. Each property has its own track. Relative moves refer to the initial pose. Use `pan: 360` for a turn, `dolly` along the viewing axis, `truck` to move right or `lift` to rise. Choose `smooth`, `linear` or `hold` easing. Focus interpolates in reciprocal distance.
- Frame centres are spaced by `1 / fps`. A terminal key at the duration lands on the final frame. The simulation advances by `speed / fps` seconds per frame, independent of render time. Zero speed freezes the subject through the entire move.
- One capture owns the camera at a time. Each side can be up to 4,096 pixels, with a 12-megapixel limit. Previews allow up to 960 pixels per side. Video uses even dimensions and 2–36,000 frames, with a 512 MiB encoded limit. Frame count rounds the product of duration and fps.

## Refine a composition

Call `lumen_refine` with `{"action":"start","x":0.23,"y":0.63,"radius":0.12,"samples":64,"noise":0.01}`. Omit the point to refine the full frame. The radius is a fraction of the long edge. Noise is a relative target. Set it to zero for a fixed sample count. Use actions `status`, `pause` and `resume` to check the sample count or preserve an exposure in progress. Moving the camera invalidates its samples. In the camera UI open **Performance & quality** and choose **Choose point**, **Tracked point** when available, or **Full frame**. Stills and video start fresh exposures.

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
