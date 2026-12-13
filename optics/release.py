"""Stage the static Pages site with a consistent revision on imports, workers,
WASM, shaders and stylesheets. Run after optics/pages.py. Never edit dist in place.
"""
from pathlib import Path
import hashlib,re,shutil,sys
root=Path('dist').resolve()
stage=Path(sys.argv[1]).resolve()
if stage==root or stage.is_relative_to(root) or stage==Path.cwd():
    raise SystemExit("Use a new directory outside dist")
if stage.exists() and any(stage.iterdir()):
    raise SystemExit("Output directory must be empty")
files=[p for p in sorted(root.rglob('*')) if p.is_file() and p.name!='frame-test.html']
digest=hashlib.sha256()
for src in files:
    digest.update(str(src.relative_to(root)).encode()+b'\0'+hashlib.sha256(src.read_bytes()).digest())
version=digest.hexdigest()[:12]
asset=re.compile(r"""(['"])((?:\./)?[\w-]*\.(?:js|css|wasm|wgsl|frag|bin|woff2))\1""")
def pin(match):
    quote,name=match.groups()
    if name=='.wgsl' or (root/name).is_file():
        return quote+name+'?v='+version+quote
    return match[0]
for src in files:
    target=stage/src.relative_to(root)
    target.parent.mkdir(parents=True,exist_ok=True)
    if src.suffix in {'.html','.js','.css'}:
        target.write_text(asset.sub(pin,src.read_text()))
    else:
        shutil.copyfile(src,target)
print(version)

