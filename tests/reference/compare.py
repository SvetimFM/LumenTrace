"""Compare raw v26 and candidate films at equal poses and development.

Expected layout: head/ and candidate/ under the selected working directory.
Write lossless, native-resolution pairs and metrics. No tone or size matching.
"""
import argparse
import json
from pathlib import Path
from subprocess import run

import numpy as np

cli = argparse.ArgumentParser()
cli.add_argument("directory", type=Path)
cli.add_argument("--subjects", action="store_true")
cli.add_argument("--environment", action="store_true",
                 help="Compare matching named poses from environment.mjs")
args = cli.parse_args()
root = args.directory
left, right = root/"head", root/"candidate"
out = root/"pairs"
out.mkdir(exist_ok=True)
report = {}


def frame(folder, name, w, h):
    return np.fromfile(folder/(name+".rgba"), np.uint8).reshape(h, w, 4)


def compare(name, w, h, n=None):
    a, b = [frame(folder, name, w, h) for folder in (left, right)]
    # Write at native resolution. Both halves remain exact, down to the
    # decoded RGB bytes. Skip the alpha plane in the exposure statistics.
    filename = out/(name+".png")
    strip = np.concatenate((a, b), axis=1).tobytes()
    run(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-s", f"{w*2}x{h}",
         "-pix_fmt", "rgba", "-i", "-", "-frames:v", "1", str(filename)], input=strip, check=True)
    decoded = run(["ffmpeg", "-v", "error", "-i", str(filename), "-pix_fmt", "rgba",
                   "-f", "rawvideo", "-"], capture_output=True, check=True)
    assert strip == decoded.stdout
    a, b = [p[:, :, :3].astype(float)/255 for p in (a, b)]
    rgb = np.array([.2126, .7152, .0722])
    old, new = a@rgb, b@rgb
    assert old.mean() > .001 and new.mean() > .001
    # Compare horizontal and vertical gradient energies at multiple
    # footprints. Review changes in person, especially bright areas where
    # clipping and differences in sampling noise can alter the ratio.
    def energy(x, step):
        clipped = x[:h//step*step, :w//step*step]
        grid = clipped.reshape(h//step, step, w//step, step).mean((1, 3))
        return sum(np.square(np.diff(grid, axis=i)).mean() for i in (0, 1))**.5
    contrast = [float(energy(new, k)/energy(old, k)) for k in (2, 4, 8)]
    stats = dict(width=w, height=h, printMAE=float(abs(b-a).mean()), contrastRatio=contrast,
                 printY=[float(old.mean()), float(new.mean())])
    if n:
        films = [np.fromfile(folder/(name+".f32"), "<f4").reshape(h, w, 3).astype(float)/n
                 for folder in (left, right)]
        delta = abs(films[1]-films[0])
        assert np.isfinite(delta).all()
        stats.update(samples=n, linearY=[float((f@rgb).mean()) for f in films],
                     linearMAE=float(delta.mean()), peak=float(delta.max()), equal=bool(np.all(delta == 0)))
    print(name, "mean", *[round(i, 4) for i in stats["printY"]],
          "image MAE", round(stats["printMAE"], 5), "contrast", *[round(i, 3) for i in contrast])
    report[name] = stats


if args.environment:
    def shots(folder):
        result = {}
        entries = json.loads((folder/"environment.json").read_text())
        for entry in entries:
            for timing in ("setupMs", "traceMs"):
                entry.pop(timing)
            assert entry["id"] not in result
            result[entry["id"]] = entry
        return result

    setups, current = shots(left), shots(right)
    assert current and current.keys() <= setups.keys()
    for name, a in current.items():
        assert a == setups[name], (a, setups[name])
        compare(name, a["w"], a["h"], a["n"])
else:
    for material in ("Bark", "Foliage"):
        for field in range(4):
            compare(material+str(field), 700, 360)
    for level in ("nano", "molecule", "atom", "nucleus", "proton", "quarks"):
        compare(level, 640, 380)
if args.subjects:
    setups, current = [json.loads((folder/"setups.json").read_text()) for folder in (left, right)]
    assert len(setups) == len(current) == 12
    for a, b in zip(setups, current):
        assert a == b, (a, b)
        compare(a["id"], a["w"], a["h"], a["n"])
(out/"comparisons.json").write_text(json.dumps(report, indent=2, allow_nan=False)+"\n")
