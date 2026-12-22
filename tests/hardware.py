"""Run the Node graphics tests on a browser's native WebGPU implementation.

Usage: ESBUILD=esbuild python3 tests/hardware.py [staged directory]
Open each printed URL. All imports are bundled locally, no HTTP server.
The adapter and the tested dispatches are real. The mobile and tablet
dimensions in gpu-memory are simulated, just as in the Node test.
"""
from pathlib import Path
from staged import imports
from tempfile import TemporaryDirectory
import base64
import json
import os
import subprocess
import sys

root=Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
out=Path(sys.argv[2] if len(sys.argv)>2 else '/tmp/lumen-metrics.html')
assets={file.name:base64.b64encode(file.read_bytes()).decode() for file in
        [*root.glob('*.wgsl'),*root.glob('*.bin'),*root.glob('*.wasm'),root/'locations/seattle.json']}
cases=['dawn','gpu-memory','guide-grid','device-parity']
with TemporaryDirectory() as tmp:
    target=Path(tmp)
    for test in Path('tests').glob('*.mjs'):
        code=imports(root, test.read_text()).replace('../dist/',root.as_posix()+'/')
        code=code.replace("import(process.env.DAWN_MODULE||'webgpu')","import('./browser-device.js')")
        code=code.replace("'node:fs'","'./browser-device.js'").replace("'node:assert/strict'","'./browser-device.js'")
        (target/test.name).write_text(code)
    (target/'browser-device.js').write_bytes(Path('tests/browser-device.js').read_bytes())
    entry="const cases={"+",".join(repr(k)+":()=>import('./"+k+".mjs')" for k in cases)+"}"
    entry+="""
try{
 const test=new URLSearchParams(location.search).get('test')||'dawn'
 if(!Object.hasOwn(cases,test))throw Error('Unknown test')
 const start=performance.now()
 await cases[test]()
 if(process.exitCode)throw Error('Failed '+test)
 report('PASS',test,Math.round(performance.now()-start)+' ms')
}catch(e){report('FAIL',e.stack||e)}
"""
    run=subprocess.check_output([os.environ.get('ESBUILD','esbuild'),'--platform=browser','--format=esm','--bundle',
        '--define:import.meta.url='+json.dumps((root/'gpu.js').as_uri()),'--log-level=error'],input=entry.encode(),cwd=tmp).decode()
out.write_text("""<!doctype html><meta charset=utf-8><title>Lumen · device tests</title>
<style>body{background:#102028;color:#e5efed}pre{white-space:pre-wrap;font:16px/1.4 monospace}</style>
<h2>Lumen · device tests</h2><pre id=result></pre><script>
const data="""+json.dumps(assets)+"""
const report=(...args)=>{
 const row=document.createElement('div')
 row.textContent=args.map(a=>typeof a==='object'?JSON.stringify(a):String(a)).join(' ')
 document.querySelector('#result').append(row)
}
const process={argv:['browser','test',...new URLSearchParams(location.search).getAll('case')],env:{}}
const consoleLog=console.log
console.log=(...args)=>{consoleLog(...args);report(...args)}
addEventListener('error',e=>report('ERROR',e.message))
addEventListener('unhandledrejection',e=>report('ERROR',String(e.reason)))
report('Lumen test',location.search,isSecureContext,!!navigator.gpu)
</script><script type=module>"""+run.replace('</script','<\\/script')+'</script>')
for case in cases:
    print(out.resolve().as_uri()+'?test='+case)
