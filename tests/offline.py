"""Create a local integration test for environments without localhost sockets.

Open the printed file URL in a secure-context WebGPU browser. The original
page, production assets, JS entry point and three module workers are used.
Only file transport and the local test database name are substituted.
"""
import ast
import base64
import json
import os
from pathlib import Path
from staged import imports
import re
import subprocess
import sys
from tempfile import TemporaryDirectory

source = Path(sys.argv[1] if len(sys.argv) > 1 else 'dist').resolve()
out = Path(sys.argv[2] if len(sys.argv) > 2 else '/tmp/lumen-browser.html').resolve()
bundle = os.environ.get('ESBUILD', 'esbuild')
def pack(entry):
    return subprocess.check_output([
        bundle, str(source / entry), '--platform=browser', '--format='+('iife' if '-worker.' in entry else 'esm'), '--bundle',
        '--define:import.meta.url=' + json.dumps((source / entry).as_uri()),
        '--log-level=error'
    ]).decode()
def assets(patterns):
    files = {('cities/'+p.name if p.parent.name=='cities' else p.name):base64.b64encode(p.read_bytes()).decode()
             for pat in patterns for p in source.glob(pat)}
    return """{
      const assets=""" + json.dumps(files) + """
      globalThis.fetch=async path=>{
        const url=String(path).split('?')[0],name=url.split('/').slice(url.includes('cities/')?-2:-1).join('/')
        if(!Object.hasOwn(assets,name))throw Error('Offline asset missing '+name)
        return new Response(Uint8Array.from(atob(assets[name]),c=>c.charCodeAt(0)))
      }
    }
    """
def script(code, module=False):
    return '<script' + (' type=module' if module else '') + '>' + code.replace('</script','<\\/script') + '</script>'
def worker(name):
    return pack(name)
page = (source / 'index.html').read_text()
page = re.sub(r'<link rel="(?:modulepreload|preload)".+?>', '', page)
page = page.replace('<head>', '<head><base href="' + source.as_uri() + '/">')
workers = {p.name:worker(p.name) for p in source.glob('*-worker.js')}
pre = assets(['*.wasm','*.bin','*.wgsl','locations/*.json','cities/*.json','portrait.glb','portrait.jpg'])
pre += 'const programs=' + json.dumps(workers) + """
const jobs=new Map()
const ParentWorker=Worker
window.Worker=class extends ParentWorker{
 constructor(url,opts){
   const id=String(url).split('?')[0].split('/').pop()
   if(!Object.hasOwn(programs,id))throw Error(id+' not in staged build')
   if(!jobs.has(id))jobs.set(id,URL.createObjectURL(new Blob([programs[id]],{type:'text/javascript'})))
   super(jobs.get(id))
   this.addEventListener('error',e=>proof('WORKER ERROR',id,e.message,e.lineno,e.error?.stack?.slice(0,350)))
 }
}
const idbOpen=indexedDB.open.bind(indexedDB)
indexedDB.open=(id,...v)=>idbOpen('lumen-tests-'+id,...v)
const checkParams=new URLSearchParams(location.search)
const checks=document.createElement('pre')
checks.id='integration-result'
checks.style.cssText='position:fixed;right:10px;top:80px;background:#0e171bda;color:white;max-width:45vw;white-space:pre-wrap;font:12px/1.4 monospace;padding:10px;z-index:9999999;pointer-events:none;max-height:75vh;overflow:hidden'
document.body.append(checks)
function proof(...s){
 const line=document.createElement('div')
 line.textContent=s.join(' ')
 checks.append(line)
 if(checks.children.length>65)checks.firstChild.remove()
}
addEventListener('error',e=>proof('ERROR',e.message||e.error))
addEventListener('unhandledrejection',e=>proof('ERROR',e.reason?.stack||e.reason))
for(const level of ['warn','error']){
 const log=console[level]
 console[level]=(...xs)=>{proof(level,...xs.map(q=>String(q?.stack||q).slice(0,350)));log(...xs)}
}
if(checkParams.has('cpu'))Object.defineProperty(navigator,'gpu',{value:null})
proof('Lumen test',isSecureContext?'secure':'insecure',navigator.gpu?'GPU':'CPU')
"""
takes = {name:json.loads(Path('docs/evidence/'+name+'.json').read_text()) for name in ('maple','seattle','waterfront')}
def javascript(filename, key):
    tree = ast.parse(Path('tests/'+filename+'.py').read_text())
    return next(ast.literal_eval(item.value) for item in tree.body
                if isinstance(item, ast.Assign) and item.targets[0].id == key)
# Reuse the exact browser test bodies when Chromium cannot listen on a
# local port. Turn the computed imports into a static module table.
film = javascript('agent-film','CHECK')
modules = ['agent-video', *ast.literal_eval(re.search(r"(\['darkroom'.*?\])\.map",film)[1])]
tests = 'const modules={' + ','.join(repr(name)+':()=>import('+repr('./'+name+'.js')+')' for name in modules) + '}\n'
tests += 'async function integration(){const run=' + film.replace("import('./'+k+'.js'+revision)",'modules[k]()') + """
 proof(await run(''))
 const check=""" + javascript('agent-video','CHECK') + """
 const encode=""" + javascript('agent-video','ENCODE') + """
 const formats=await check()
 if(formats.includes('webm'))formats.push('vp8')
 for(const name of formats){
   const format=name==='vp8'?'webm':name
   const data=await encode({format,frames:65,fps:24000/1001,forceVP8:name==='vp8'})
   const blob=new Blob([Uint8Array.from(atob(data),q=>q.charCodeAt(0))],{type:'video/'+format})
   if(checkParams.get('save')===name){
     const link=document.createElement('a')
     link.download='lumen-test-'+name+'.'+format
     link.href=URL.createObjectURL(blob)
     link.click()
   }
   proof('Decoded',name,blob.size)
 }
}
"""
checks = subprocess.check_output([bundle,'--bundle','--format=esm','--platform=browser',
    '--define:import.meta.url='+json.dumps((source/'camera.js').as_uri()),
    '--log-level=error'],input=imports(source, tests+'\nwindow.integration=integration').encode(),cwd=source).decode()
test = 'const expectedWing=' + Path('tests/waterfront-expected.json').read_text() + 'const takes='  + json.dumps(takes) + '\n' + Path('tests/browser-check.js').read_text()
# Exercise the exact published scouting function and native discovery request.
guide = Path("docs/webmcp.md").read_text()
test = re.search(r"```js\n(async function scout\(steps\).*?)\n```", guide, re.S)[1] + "\n" + test
test = "const nativeCall=" + javascript("webmcp","NATIVE") + "\n" + test
runtime = script(pre) + script((source/'icons.js').read_text()) + script(pack('camera.js'),True) + script(checks,True) + script(test,True)
if '--measure' in sys.argv:
    # Run the application's real Test walk with fixed canvas dimensions,
    # leaving the motion controller free to choose the tracing density.
    fixture = 'const expectedWing=' + Path('tests/waterfront-expected.json').read_text()
    fixture += 'const performanceTake=' + json.dumps(takes['waterfront']) + '\n'
    for name in ('waterfront-fixture', 'waterfront-plan-fixture'):
        fixture += Path('tests/'+name+'.mjs').read_text().replace('../dist/', './')
    with TemporaryDirectory() as folder:
        for name, exports in [('meadow-fixture','meadowScene,meadowCases'),('water-fixture','waterSetup'),('maple-fixture','mapleProbe')]:
            module = Path(folder, name+'.mjs')
            module.write_text(imports(source, Path('tests', module.name).read_text()))
            fixture += 'import {'+exports+'} from '+json.dumps(str(module))+'\n'
        run = subprocess.check_output([bundle,'--bundle','--format=esm','--platform=browser',
            '--define:import.meta.url='+json.dumps((source/'darkroom.js').as_uri()),
            '--log-level=error'],input=imports(source, fixture + '\n' + Path('tests/measure.js').read_text()).encode(),cwd=source)
    runtime = script(pre)+script(run.decode(), True)
page, n = re.subn(r'<script src="icons\.js[^"]*"></script>\s*<script type="module" src="camera\.js[^"]*"></script>', lambda _:runtime, page)
assert n == 1
out.write_text(page)
print(out.as_uri()+('?test=bench' if '--measure' in sys.argv else '?scene=glass&test=film'))
