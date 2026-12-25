// The formula that finds a point of a zoomed or panned picture in the last
// frame, as the passes compute it, and the address that a packet gives a beam.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
// The text of the shader itself. WGSL without types is nearly JavaScript.
const text=read('dist/persist.wgsl','utf8').match(/^fn through\([^]*?^}/m)[0]
assert.equal(text,read('dist/recall.wgsl','utf8').match(/^fn through\([^]*?^}/m)[0],'Two formulas for one window')
export const vec=(x,y)=>({x,y})
const plain=text.replace(/->\w+/,'').replace(/:(vec2f|f32)/g,'').replace(/^fn/,'function').replace(/\blet\b/g,'const')
  // Its vectors, component by component.
  .replace('return q*(u[1147]/u[1146]);','return vec2f(q.x*(u[1147]/u[1146]),q.y*(u[1147]/u[1146]));')
  .replace(/return \(q\*\((.*?)\)\+vec2f\(u\[1144\],u\[1145\]\)\)\/max\((.*)\);/,'return vec2f((q.x*($1)+u[1144])/max($2),(q.y*($1)+u[1145])/max($2));')
export const formula=u=>new Function('u','vec2f','dot','select','max',plain+'\nreturn through')(u,vec,(a,b)=>a.x*b.x+a.y*b.y,(a,b,c)=>c?b:a,Math.max)
// Where the packet says a point of the film lies on the surface, in nanometres
// from the origin of another packet. Up is positive.
const tile=(u,i)=>(u[i+1]|u[i+2]<<16)
export const chart=(u,u0,x,y)=>{
  const nm=u[1280]*1e9
  return [0,1].map(k=>4096*(tile(u,1317+3*k)-tile(u0,1317+3*k))+u[1317+3*k]+nm*(x*u[1286+k]+y*u[1288+k]))
}
