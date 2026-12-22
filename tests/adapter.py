# Offline hardware test for machines without the optional Dawn npm module.
# Bundle the shipping modules and pass through the exact staged shader bytes.
from pathlib import Path
from staged import imports
import base64
import json
import os
import re
import subprocess
import sys
from tempfile import TemporaryDirectory

src = Path(sys.argv[1] if len(sys.argv) > 1 else 'dist').resolve()
out = Path(sys.argv[2] if len(sys.argv) > 2 else '/tmp/lumen-adapter.html')
assets = {f.name: base64.b64encode(f.read_bytes()).decode()
          for f in [*src.glob('*.wgsl'), src/'type.bin', src/'portrait.glb', src/'portrait.jpg', src/'locations/seattle.json', src/'cities/paris.json', src/'lens.wasm', src/'lens-scalar.wasm']}
entry = imports(src, Path('tests/adapter.js').read_text())
with TemporaryDirectory() as folder:
    for label in re.findall(r"from '\./([a-z-]+)-fixture\.mjs'", entry):
        fixture = Path(folder, label+'-fixture.mjs')
        fixture.write_text(imports(src, Path('tests', fixture.name).read_text()))
        entry = entry.replace("'./"+fixture.name+"'", repr(fixture.as_posix()))
    runtime = subprocess.check_output([os.environ.get('ESBUILD', 'esbuild'), '--bundle',
                                       '--format=esm', '--platform=browser'], input=entry.encode()).decode()
out.write_text('''<!doctype html><meta charset=utf-8>
<title>Lumen · hardware checks</title>
<style>body{background:#111619;color:#e9efe9;font:16px/1.4 system-ui;margin:30px}
pre{white-space:pre-wrap;font:14px/1.35 monospace;color:#b8dfbb}canvas{float:right;width:30vw}</style>
<h2>Lumen · hardware checks</h2><canvas></canvas><pre id=result>Starting…</pre>
<script>
addEventListener('error',e=>document.querySelector('#result').textContent+='Load error '+e.message)
</script><script type=module>
const testResources=''' + json.dumps(assets) + ''';
globalThis.fetch=async path=>{
 const name=String(path).split('?')[0].split('/').pop()
 if(!Object.hasOwn(testResources,name))throw Error('Asset missing '+name)
 return new Response(Uint8Array.from(atob(testResources[name]),c=>c.charCodeAt(0)))
}
''' + runtime.replace('</script', '<\\/script') + '</script>')
print(out.resolve().as_uri())
