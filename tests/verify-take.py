"""Check a downloaded WebMCP take against its public camera commands.

Requires ffprobe, ffmpeg and NumPy. Report large adjacent-frame changes
for visual inspection rather than interpreting scene motion as an edit.
"""
import argparse
from fractions import Fraction
import hashlib
import json
from pathlib import Path
import subprocess

import numpy as np

parser = argparse.ArgumentParser()
parser.add_argument("movie", type=Path)
parser.add_argument("take", type=Path, nargs="?", default=Path("docs/evidence/waterfront.json"))
parser.add_argument("--pilot", action="store_true", help="check the 8 fps scouting exposure")
parser.add_argument("--log", type=Path)
parser.add_argument("--sheets", type=Path, help="complete frame grids and enlarged strips of the fastest changes")
args = parser.parse_args()
steps = json.loads(args.take.read_text())
plan = steps[-1]["arguments"]
fps = 8 if args.pilot else plan["fps"]
count = round(plan["duration"] * fps)
width, height = (224, 126) if args.pilot else (plan["width"], plan["height"])
data = json.loads(subprocess.check_output([
    "ffprobe", "-v", "error", "-select_streams", "v", "-show_entries",
    "format_tags=comment:stream=width,height,time_base,duration:frame=best_effort_timestamp",
    "-of", "json", str(args.movie)
]))
stream, = data["streams"]
assert stream["width"] == width and stream["height"] == height
tick = float(Fraction(stream["time_base"]))
pts = [int(row["best_effort_timestamp"]) for row in data["frames"]]
assert len(pts) == count, len(pts)
time_error = max(abs(stamp * tick - i / fps) for i, stamp in enumerate(pts))
assert time_error <= tick and abs(float(stream["duration"]) - count / fps) <= tick
text = data["format"]["tags"]["comment"]
assert text.startswith("LumenTrace 2")
meta = json.loads(text[text.index("{"):])
models = meta["models"]
samples = meta["samples"]
track = next((k for k in plan["keyframes"] if "track" in k), None)
keys = [dict(k, at=min(k["at"], (count-1)/fps)) for k in plan["keyframes"] if "field" in k]
start = 0
if track:
    start = round(track["at"] * fps)
    initial = samples[0][2]
    if plan["name"] == "waterfront":
        expected = json.loads(Path(__file__).with_name("waterfront-expected.json").read_text())
        initial = expected["field"]
        assert all(m["id"] == expected["id"] for m in models)
    keys.insert(0, {"at":track["at"], "field":initial})
if plan.get("name") == "maple":
    assert all(m["id"] == "402768123/21/-12376403/5531140/2454764" for m in models)
    assert all(m["material"] == "Cellulose" for m in models)
    assert samples[0][2] == samples[-1][2] == keys[-1]["field"]
if keys[0]["at"] > 0:
    keys.insert(0, {"at":0, "field":samples[0][2]})
assert [i for i, _, _ in samples] == list(range(start, count))
assert len({m["id"] for m in models}) == 1
assert all(0 <= index < len(models) for _, index, _ in samples)
if plan.get("name") in ("waterfront", "maple"):
    assert not any(m["fallback"] for m in models)
if min(k["field"] for k in keys) <= 6.5e-16:
    drawn = any(k.get("view") == "model" for k in [plan, *plan["keyframes"], *(s["arguments"] for s in steps)])
    assert ("Illustrative model" in text) == drawn and any(m["science"] for m in models)
    assert drawn or any(m.get("probe") == "Deep inelastic scattering" for m in models)
    assert any(m["title"] == "Quarks and gluons" for m in models)


def field(t):
    for a, b in zip(keys, keys[1:]):
        if b["at"] >= t:
            f = (t - a["at"]) / (b["at"] - a["at"])
            if plan.get("easing", "smooth") == "smooth":
                f = f*f*(3 - 2*f)
            return a["field"] * (b["field"]/a["field"]) ** f
    return keys[-1]["field"]


errors = [abs(measured/field(i/fps) - 1) for i, _, measured in samples]
assert max(errors) < 1e-9, (max(errors), errors.index(max(errors))+start)
prev = None
sequence = []
pixels = hashlib.sha256()
# Decode the entire video with presentation order and no rate conversion.
with subprocess.Popen(["ffmpeg", "-v", "error", "-i", str(args.movie), "-fps_mode", "passthrough",
                       "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE) as decoder:
    for i in range(count):
        raw = decoder.stdout.read(width*height*3)
        assert len(raw) == width*height*3, i
        pixels.update(raw)
        rgb = np.frombuffer(raw, np.uint8).reshape(height, width, 3).astype(np.float32)/255
        y = .2126*rgb[:,:,0]+.7152*rgb[:,:,1]+.0722*rgb[:,:,2]
        mean = float(y.mean())
        assert float(y.max()) > .015 and mean > .001, ("dark frame", i)
        mae = 0 if prev is None else float(np.abs(rgb-prev).mean())
        delta = abs(mean-sequence[-1]["mean"]) if sequence else 0
        row = dict(i=i, t=pts[i]*tick, mean=mean, mae=mae, delta=delta)
        if i >= start:
            _, index, width_m = samples[i-start]
            row.update(model=index, field=width_m)
        sequence.append(row)
        prev = rgb
    assert decoder.stdout.read(1) == b""
assert decoder.returncode == 0
changes = [b["i"] for a, b in zip(sequence, sequence[1:]) if a.get("model") != b.get("model")]
duplicates = [r["i"] for r in sequence[1:] if r["mae"] == 0]
if plan.get("name") in ("waterfront", "maple"):
    assert not duplicates, ("duplicate frames in moving take", duplicates[:10])
summary = {"decoded_rgb_sha256":pixels.hexdigest(), "model_changes":changes, "duplicates":duplicates, "count":count, "width":width, "height":height, "fps":fps, "tick":tick,
           "max_timestamp_error_s":time_error, "max_relative_field_error":max(errors),
           "first_site_frame":start, "id":models[0]["id"], "models":[m["title"] for m in models],
           "minimum_field":min(f for _, _, f in samples)}
for metric in ("mae", "delta"):
    summary[metric] = [(r["i"],round(r[metric],5)) for r in sorted(sequence, key=lambda p:-p[metric])[:10]]
print(json.dumps(summary))
if args.log:
    args.log.write_text(json.dumps({"summary":summary,"sequence":sequence,"models":models},separators=(",",":")))


if args.sheets:
    # Frame numbers are zero based. A sheet contains at most 64 pictures
    # in presentation order, read left to right then top to bottom.
    out = args.sheets
    out.mkdir(exist_ok=True, parents=True)
    manifest = {"frames":[], "changes":[]}

    def render(graph, filename):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(args.movie),
                        "-vf", graph, "-fps_mode", "passthrough", "-start_number", "0",
                        str(out/filename)], check=True)

    render("scale=160:-2:flags=area,tile=8x8:padding=2:color=0x232428", "frames-%03d.png")
    for j in range(0, count, 64):
        name = "frames-%03d.png" % (j//64)
        assert (out/name).stat().st_size > 0
        manifest["frames"].append({"file":name, "first":j, "last":min(j+63, count-1)})

    # Four consecutive, decoded frames surround the transition at i.
    # Collect disjoint intervals so FFmpeg's select never drops repeated
    # indices. Keep model boundaries in the full grids even if they occur
    # within one of the fast camera movements.
    fast = []
    for metric in ("mae", "delta"):
        selected = 0
        for row in sorted(sequence, key=lambda r:-r[metric]):
            i = row["i"]
            if 2 <= i < count-1 and all(abs(i-k) >= max(4, fps//2) for k in fast):
                fast.append(i)
                selected += 1
                if selected == 4:
                    break
    for i in changes:
        if 2 <= i < count-1 and all(abs(i-k) >= 4 for k in fast):
            fast.append(i)
    if fast:
        fast.sort()
        select = "+".join(f"between(n,{i-2},{i+1})" for i in fast)
        render(f"select='{select}',scale=320:-2:flags=area,tile=4x5:padding=2:color=0x232428",
               "changes-%03d.png")
        for j in range(0, len(fast), 5):
            name = "changes-%03d.png" % (j//5)
            assert (out/name).stat().st_size > 0
            manifest["changes"].append({"file":name, "third_column":fast[j:j+5]})
    (out/"index.json").write_text(json.dumps(manifest, indent=2)+"\n")
