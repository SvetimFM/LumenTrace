// Shaders, C headers and pages that a script writes are part of the repository.
// An edit in such a file is lost with the next build. So run every script that
// optics/build.sh names in a copy, and compare the files.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {cpSync,mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const copy=mkdtempSync(join(tmpdir(),'lumen-generated-')),python=process.env.PYTHON||'python3'
const written=/\.(wgsl|h|html|txt|js|json|xml)$/
const files=folder=>readdirSync(folder,{withFileTypes:true}).filter(f=>f.isFile()&&written.test(f.name)).map(f=>folder+'/'+f.name)
try{
 for(const folder of ['dist','optics'])cpSync(folder,join(copy,folder),{recursive:true,filter:path=>!/__pycache__|\.(wasm|png|jpg|glb|mp4)$/.test(path)})
 const scripts=[...readFileSync('optics/build.sh','utf8').matchAll(/^"\$PYTHON"(?: -B)? (optics\/[\w-]+\.py)$/gm)].map(m=>m[1])
 assert(scripts.length>=8,'optics/build.sh names no generators any more')
 for(const script of [...scripts,'optics/pages.py'])execFileSync(python,['-B',script],{cwd:copy,stdio:['ignore','ignore','inherit']})
 const changed=['dist','optics'].flatMap(files).filter(name=>!readFileSync(name).equals(readFileSync(join(copy,name))))
 assert.deepEqual(changed,[],'These files differ from what their generators write. Change the source of the generator')
 console.log(scripts.length+1,'generators leave every file as it is.')
}finally{rmSync(copy,{recursive:true,force:true})}
