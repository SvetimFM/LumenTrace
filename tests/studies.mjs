import {cityLimit,treeWords} from '../dist/budget.js'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {pack,generate,engine} from '../dist/world.js'
import {points} from '../dist/sampling.js'
import {buildSubject,readPortrait} from '../dist/subjects.js'
import {parseProfile,helios} from '../dist/profiles.js'
import {rig} from '../dist/lighting.js'
const dat='# scene to film\n'+helios.surfaces.map(row=>row.join(' ')).join('\n');
const parsed=parseProfile(dat);
assert.deepEqual(parseProfile(read('dist/Helios-44M.json','utf8')),helios);
assert.equal(parsed.focal,58.6);assert.equal(parsed.fStop,2);
assert.deepEqual(parseProfile(JSON.stringify(helios)),helios);
assert.doesNotMatch(parseProfile(dat,'<img onerror="alert(1)">').name,/[<>="]/);
for(const bad of [dat.replace('19.15','-1'),dat.replace('0 4.63 0','0 4.63 1'),dat.repeat(2),dat+'\n1e999 1 1 1','{"surfaces":null}','broken','',JSON.stringify({...helios,blades:35}),JSON.stringify({...helios,focal:300})])assert.throws(()=>parseProfile(bad));
let samples=new Float32Array(1280);
for(let n=1;n<=4096;n*=2){
 let bins=Array.from({length:5},()=>new Set());
 for(let i=0;i<n;i++){points(samples,i,1);for(let d=0;d<5;d++)bins[d].add((samples[1200+5*(i%16)+d]*n)>>16)}
 for(const b of bins)assert.equal(b.size,n)
}
const e=engine(new WebAssembly.Module(read('dist/lens.wasm')));
readPortrait(read('dist/portrait.glb').buffer);
function portraitPixels(){
 const options={maxBuffer:5000000}
 try{return execFileSync('convert',['dist/portrait.jpg','-depth','8','rgba:-'],options)}
 catch(error){
   if(error.code!=='ENOENT')throw error
   return execFileSync('ffmpeg',['-v','error','-i','dist/portrait.jpg','-pix_fmt','rgba','-f','rawvideo','-'],options)
 }
}
const texture=portraitPixels()
assert.equal(texture.length,1024*1024*4)
e.upload(null,null,null,texture)
const render=(s,i=0)=>{
  e.set(pack(s));const frame=e.batch(62,40,0,40,i,2);
  assert(frame.every(v=>v>=0&&Number.isFinite(v)));assert(frame.some(v=>v>.05));return frame
};
for(const type of [7,8,9]){
 let s=generate(type,1101*type),g=buildSubject(s);
 assert(g.static.length<treeWords(cityLimit)&&g.dynamic.length<179204);e.upload(g.static,g.dynamic);
 const ref=render(s);
 assert.deepEqual(render(s),ref);
 assert.notDeepEqual(render({...s,bounces:0}),ref);
 assert.notDeepEqual(render(s,4094),ref);
 render({...s,bounces:32},2048);
 const h=e.pick(31,20,62,40);
 assert(h[1]>0&&h[1]<2);
 const split=structuredClone(s);Object.assign(split,rig(3));
 assert.notDeepEqual(render(split),ref);
 split.lights[0].intensity=0;assert.notDeepEqual(render(split),ref);
 if(type===7){
    const c={...s,optic:6,profile:helios};assert.deepEqual(render(c),ref);
    const other=structuredClone(helios);other.surfaces[0][0]*=1.01;
    assert.notDeepEqual(render({...c,profile:other}),ref);assert.deepEqual(render(c),ref);
    let p=e.prepare().params;assert.equal(p[560],11);assert(p[561]>38&&p[561]<60);
    console.log('Helios rear gap at 546 mm focus',p[561],'mm')
 }
 console.log('study',type,'primitives',(g.static[0]+1)/2,'centre focus',h[1],'m')
}
console.log('Profiles, sampling, focus, light controls, deterministic exposures, high sample indices and bounce limits passed.')
