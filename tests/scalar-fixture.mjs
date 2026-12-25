// Run a formula of the shared sources itself. optics/detail.py compiles
// this one-line subset of WGSL to C, and the same few rules turn it into
// JavaScript, so a test never checks a second copy of the physics.
import {readFileSync as read} from 'node:fs'

const vector=(x,y,z)=>({x,y,z})
const lib={
 vec3f:(x,y,z)=>vector(x,y??x,z??x),sq:x=>x*x,saturate:x=>Math.min(1,Math.max(0,x)),fract:x=>x-Math.floor(x),
 smoothstep:(a,b,x)=>{const t=lib.saturate((x-a)/(b-a));return t*t*(3-2*t)},mix:(a,b,t)=>a+(b-a)*t,
 select:(a,b,p)=>p?b:a,i32:x=>Math.trunc(x)|0,u32:x=>Math.trunc(x)>>>0,f32:x=>+x,
 ...Object.fromEntries(['abs','floor','cos','sin','log2','sqrt','exp','min','max','pow'].map(k=>[k,Math[k]]))
}
// Integers wrap at 32 bits, as they do in both kernels.
const nest=d=>`\\((?:[^()]${d?'|'+nest(d-1):''})*\\)`
const product=new RegExp(`(\\w*${nest(3)}|\\w+)\\*(0x[0-9a-f]+|\\d+)u\\b`,'g')
const word=new DataView(new ArrayBuffer(4))
lib.floatBits=x=>{word.setFloat32(0,x);return word.getUint32(0)}
lib.hash32=a=>{
 a^=a>>>16;a=Math.imul(a,0x7feb352d);a^=a>>>15;a=Math.imul(a,0x846ca68b)
 return (a^a>>>16)>>>0
}
lib.unit=j=>(lib.hash32(j)>>>8)/16777216
Object.assign(lib,{nMul:(a,f)=>vector(a.x*f,a.y*f,a.z*f),nAdd:(a,b)=>vector(a.x+b.x,a.y+b.y,a.z+b.z),wrap:Math.imul})
// What the sources ask about a material is generated from the registry, by
// optics/composition.py, into the shaders that ship.
const registry=[...read('dist/rays.wgsl','utf8').matchAll(/^fn \w+\(material:i32\)->\w+\{\n[^]*?\n\}$/gm)].map(m=>m[0]).join('\n')
// u is the packet and model the table of positions and constants, as in the
// kernels. fixed sets the private variables of the sources.
export function shared(files,names,{u=new Float32Array(1408),model=[],fixed={}}={}){
 let src=[...files.map(f=>read('optics/'+f+'.wgsl','utf8')),registry].join('\n').replace(/\/\/.*$/gm,'')
 const structs=[...src.matchAll(/struct (\w+)\{([\w:,]+)\}/g)].map(([,name,fields])=>
   `const ${name}=(...a)=>Object.fromEntries(${JSON.stringify(fields.split(',').map(f=>f.split(':')[0]))}.map((k,i)=>[k,a[i]]));`)
 const state=[...src.matchAll(/^var<private> (\w+):f32;/gm)].map(([,name])=>`let ${name}=${fixed[name]??0};`)
 src=src.replace(/struct \w+\{[^}]*\}/g,'').replace(/^(@|var<private>).*$/gm,'').replaceAll('bitcast<u32>(','floatBits(')
 const start=[...src.matchAll(/^fn (\w+)\(/gm)]
 const bodies=start.map((m,i)=>[m[1],src.slice(m.index,start[i+1]?.index)])
 const code=bodies.map(([,b])=>b
   .replace(/^fn (\w+)\(([^)]*)\)->\w+\{/,(_,name,args)=>`function ${name}(${args.replace(/:\w+/g,'')}){`)
   .replace(/\blet (\w+):\w+=/g,'const $1=').replace(/\bvar (\w+):\w+=/g,'let $1=')
   .replace(product,'wrap($1,$2)').replace(/(?<!\bi32\(\w+\))>>/g,'>>>').replace(/\b(0x[0-9a-f]+|\d+)u\b/g,'$1'))
 const keys=Object.keys(lib)
 return new Function('u','model',...keys,'"use strict";'+structs.join('')+state.join('')+code.join('\n')+`\nreturn {${names}}`)(u,model,...keys.map(k=>lib[k]))
}
