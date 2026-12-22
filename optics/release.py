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
# Bump the staging format with any change to request rewriting.
digest=hashlib.sha256(b'LumenTrace Pages 3\0')
for src in files:
    digest.update(str(src.relative_to(root)).encode()+b'\0'+hashlib.sha256(src.read_bytes()).digest())
version=digest.hexdigest()[:12]
asset=re.compile(r"""(['"])((?:\./)?(?:[\w-]*\.(?:js|css|wasm|wgsl|frag|bin|woff2|webp)|portrait\.(?:glb|jpg)|(?:locations|cities)/[\w-]+\.json))\1""")
# Pin only bundled district data. Remote providers and the user's own
# downloaded filenames must not inherit a site revision.
computed=re.compile(r"""(\./(?:locations|cities)/['"]\s*\+\s*[\w.]+\s*\+\s*['"]\.json)(?=['"])""")
font=re.compile(r"(url\(inter\.woff2)(?=\))")
def pin(match):
    quote,name=match.groups()
    if name=='.wgsl' or (root/name).is_file():
        return quote+name+'?v='+version+quote
    return match[0]
for src in files:
    target=stage/src.relative_to(root)
    target.parent.mkdir(parents=True,exist_ok=True)
    if src.suffix in {'.html','.js','.css'}:
        text=asset.sub(pin,src.read_text())
        text=computed.sub(r'\1?v='+version,text)
        target.write_text(font.sub(r'\1?v='+version,text))
    else:
        shutil.copyfile(src,target)
(stage/'.nojekyll').touch()
print(version)

