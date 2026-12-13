import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {engine,pack,generate,exposure,object,changeMaterial,worlds,develop} from '../dist/world.js';

const view=engine(new WebAssembly.Module(readFileSync('dist/lens.wasm')));
const render=(s,sample=0,q=1)=>{
  const w=112,h=68;
  view.set(pack(s));
  view.render(w,h,0,h,sample,q);
  const f=view.pixels.slice(0,w*h*3);
  assert(f.every(x=>x>=0&&Number.isFinite(x)), 'Invalid radiance');
  const rgb=new Uint8ClampedArray(w*h*4);develop(rgb,f,w,h,1,s);
  assert(rgb.some((x,i)=>i%4!==3&&x>15),'Frame is dark');
  return f
};
const delta=(a,b)=>a.reduce((sum,x,i)=>sum+Math.abs(x-b[i]),0)/a.length;
const check=(s,k,v)=>{
  const d=delta(render(s),render({...s,[k]:v}));
  assert(d>.000001,k+' had no effect');return d;
};
const p={...generate(),target:[0,.3,0],pitch:0,distance:2.53,objects:[object(0,.3,0,.25)]};
view.set(pack(p));
const hit=view.pick(80,45,160,90);
assert.equal(hit[0],0);assert(Math.abs(hit[1]-2.28)<.0001,'front surface');
assert.equal(view.pick(0,0,160,90)[0],-2);
assert.equal(view.pick(0,89,160,90)[0],-1);
assert.equal(exposure({...p,auto:false,stop:8}),-2);
assert.equal(exposure({...p,auto:false,iso:200}),1);
assert.equal(exposure({...p,auto:false,shutter:1/125}),1);
assert.equal(exposure({...p,auto:false,polar:90}),-1);
assert.equal(exposure({...p,auto:true,iso:12800,stop:1,shutter:4}),0);
console.log('Center-ray distance, sky and water hits, exposure ratio and auto compensation passed.');
for (const [k,v] of Object.entries({focus:50,lens:80,stop:1,blades:5,liquid:1.44,shutter:1,wind:0,time:2,polar:90,disp:1.2,az:.2,power:2})){
  check(p,k,v);
}
let base=render(p);
assert.deepEqual(base,render(p),'same seed and sample');
let split=base.length/2;
view.render(112,68,34,34,0,1);
assert.deepEqual(view.pixels.slice(0,split),base.slice(split),'strip boundaries');
let o=p.objects[0];o.ior=1.1;
assert(delta(base,render(p))>.001,'refraction');changeMaterial(o,'Chrome');
assert(delta(base,render(p))>.001,'metal');
console.log('Aperture, focus, material, dispersion, polarizer, water motion, lighting, repeatability and tile alignment passed.');
for(let type=0;type<worlds.length;type++){
  const seed=[48713,2919,4200,7878,1558,7107][type];
  const scene=generate(type,seed);const frame=render(scene);
  if(type===4){
    const deep=render({...scene,poolDepth:.27});
    assert(delta(deep,frame)>.005);
    const peak=img=>Math.max(...img.filter((v,i)=>i%3===1&&i/3%112>45&&i/3%112<62&&i/3/112/68>.47&&i/3/112/68<.77));
    console.log('Sun pool. Peak green radiance behind sphere at 9 cm and 27 cm',peak(frame),peak(deep));
    assert(peak(frame)>peak(deep)*1.4,'focusing on shallow tile surface');
  }
  for(let seed=1;seed<=800;seed++){
    let s=generate(type,seed);assert(s.objects.length>0&&s.objects.length<=30);
    assert(pack(s).every(Number.isFinite))
  }
}
console.log('All six worlds rendered and 4,800 generated scenes packed within bounds.');
