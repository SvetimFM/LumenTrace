// Views from the air through the real controller and the real renderer. The
// bare globe is a formula and is painted without a single ray. Over a place
// rays look for the light on its solids, and its low clouds have a map of
// their own. By default on the null device: which passes run, and what stays
// from frame to frame. DAWN_BACKEND=metal also draws, and holds what the
// screen shows in flight against the finished exposure of the same view.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {studio} from './frame-fixture.mjs'
import {flight,pin,town} from './flight-fixture.mjs'
import {shares} from '../dist/transport.js'
import {sceneFrame} from '../dist/scene-frame.js'
import {buildCity,detailView,street} from '../dist/streets.js'
const backend=process.env.DAWN_BACKEND||'null',metal=backend==='metal',W=metal?768:384,H=metal?512:256,only=process.argv.slice(2)
const {room,tracer,frame,tick,ready,shown,sent}=await studio({W,H,backend,still:metal?64:10})
const pinned=()=>{if(room.rays){room.rays.paint(shares[4]);room.rays.pixels=room.rays.min=room.rays.max=Math.round(W*H/45)}}
const amalfi=[40.634,14.602],rays=/ \/ main$/
// The street from a roof looks far out over the planet's own ground.
async function roof(){
  const s=street(await town('paris'),'Étoile','2026-06-14',15)
  Object.assign(s,{people:0,traffic:0,rain:0,yaw:0,pitch:.12,lens:28,target:[0,300,0]})
  return {s,city:buildCity(s,detailView(s))}
}
const bare=['sight / globe','persist / develop','persist / fragment','motion / fragment']
const over=['sight / world','sight / solid','sight / clouds','sight / globe','viewfinder / main','recall / fragment','persist / develop','persist / fragment','motion / fragment']
const above=over.flatMap(name=>name==='sight / clouds'?['sight / layers','sight / fore']:[name])
const decibels=(a,b)=>{let sum=0;for(let i=0;i<a.length;i++)if(i%4<3)sum+=((a[i]-b[i])/255)**2;return -10*Math.log10(sum/(.75*a.length))}
const light=a=>[0,1,2].map(c=>{let sum=0;for(let i=c;i<a.length;i+=4)sum+=a[i];return 4*sum/a.length})
// By how many pixels one picture lies beside another: least squares on the slopes.
function beside(a,b){
  const grey=p=>{
    let v=new Float64Array(W*H);for(let i=0;i<v.length;i++)v[i]=p[4*i]+p[4*i+1]+p[4*i+2]
    for(let k=0;k<2;k++){const f=v.slice();for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=x+y*W;f[i]=(4*v[i]+2*(v[i-1]+v[i+1]+v[i-W]+v[i+W])+v[i-W-1]+v[i-W+1]+v[i+W-1]+v[i+W+1])/16}v=f}
    return v
  }
  const A=grey(a),B=grey(b);let xx=0,xy=0,yy=0,u=0,v=0
  for(let y=5;y<H-5;y++)for(let x=5;x<W-5;x++){const i=x+y*W,gx=(B[i+1]-B[i-1])/2,gy=(B[i+W]-B[i-W])/2,e=B[i]-A[i];xx+=gx*gx;xy+=gx*gy;yy+=gy*gy;u+=gx*e;v+=gy*e}
  const det=xx*yy-xy*xy;return Math.hypot((yy*u-xy*v)/det,(xx*v-xy*u)/det)
}
// name, what is prepared, the view of step i, the passes, and on a real device:
// decibels against the still, pixels beside it, levels of light more or less.
const views=[
  ['orbit',()=>null,(p,i)=>flight(null,{W,H,lat:20,lon:10-.25*i,height:1.35e7,clock:{lat:20,lon:10}}),bare,33.5,.12,.6],
  ['alps',()=>null,(p,i)=>flight(null,{W,H,lat:46.4,lon:9.5-.02*i,height:1e6,clock:{lat:46.4,lon:9.5}}),bare,45,.12,.35],
  ['plain',()=>null,(p,i)=>flight(null,{W,H,lat:45.2,lon:9.19-.0004*i,height:2e4,pitch:20,hour:17}),bare,46,.25,.5],
  ['hills',()=>pin(...amalfi),(p,i)=>flight(p,{W,H,lat:amalfi[0]-.03,lon:amalfi[1]-.0003*i,height:5000,pitch:35,hour:10}),above,40,.4,.6],
  ['valley',()=>pin(...amalfi),(p,i)=>flight(p,{W,H,lat:amalfi[0]-.004,lon:amalfi[1]-.00002*i,height:700,pitch:25,hour:15,yaw:20}),over,40,.15,.6],
  ['paris',()=>town('paris'),(p,i)=>flight(p,{W,H,lat:48.868,lon:2.295-.00002*i,height:600,pitch:40,hour:10}),over,28.5,.15,1.2],
  ['roof',roof,(p,i)=>({scene:{...p.s,yaw:-.004*i},city:p.city}),over,28.5,.15,1.2]]
for(const [name,prepare,view,order,least,most,bias] of views){
  if(only.length&&!only.includes(name))continue
  const follow=(seen,order,what)=>{let at=-1;for(const step of order){const next=seen.findIndex((p,i)=>i>at&&p===step);assert(next>at,`${name}, ${what}: ${step} is missing after ${seen[at]||'the start'} in ${seen.join(', ')}`);at=next}}
  const place=await prepare(),show=async(v,quick=true)=>{room.projection=v.projection??null;if(v.city)room.city=v.city;const seen=await frame(v.scene,quick);pinned();return seen}
  const from=view(place,60),free=order===bare
  if(from.city)await ready(from.scene,from.city)
  else{
    const {geometry,params,dynamic}=sceneFrame(from.scene,{projection:from.projection,city:from.projection.city,aspect:W/H,quick:true})
    for(let i=0;i<4;i++){const wait=tracer.compiling(geometry,params,dynamic);if(!wait)break;await wait}
  }
  // The painter is compiled beside the first pictures.
  let seen=await show(from);for(let i=0;!seen.includes('persist / fragment')&&i<4000;i++){await tick();seen=await show(from)}
  const turns=metal?40:4
  for(let i=turns;i>=0;i--){
    const now=view(place,i);seen=await show(now);follow(seen,order,'in flight')
    assert.equal(seen.some(p=>rays.test(p)),!free,`${name}: ${free?'the globe was traced':'no ray looked for the light'}`)
    assert.equal(seen.includes('sight / fore'),order===above,`${name}: ${seen.includes('sight / fore')?'a':'no'} map of near clouds`)
    if(i<turns){
      assert.equal(sent()[1039],1,`${name}: a flight dropped the memory`)
      assert.equal(sent()[1019]&96,96,`${name}: the screen does not keep its picture`)
    }
  }
  assert(Math.abs(sent()[1106]-shares[4])<2/H,`${name}: painted at ${sent()[1106]}`)
  const moving=metal&&await shown(),rest=view(place,0)
  await show(rest,false);const still=metal&&await shown()
  // Going on starts from the exposure.
  const on=await show(view(place,-1));assert.equal(sent()[1039],1,`${name}: the still dropped the memory`);follow(on,['persist / take','persist / fragment'],'after a still')
  if(!metal){console.log(name.padEnd(7),free?'painted without a ray':order===above?'painted under its clouds, light from rays':'painted, light from rays');continue}
  const db=decibels(moving,still),off=beside(moving,still),more=light(moving).map((v,i)=>v-light(still)[i])
  if(process.env.SAVE)writeFileSync(`${process.env.SAVE}-${name}.raw`,Buffer.concat([moving,still]))
  console.log(name.padEnd(7),db.toFixed(2),'dB,',off.toFixed(3),'pixels beside the still, light',more.map(v=>v.toFixed(2)).join(' '))
  assert(db>least,`${name}: in flight one sees another picture than at rest`)
  assert(off<most,`${name}: the picture lags ${off.toFixed(3)} pixels behind`)
  assert(more.every(v=>Math.abs(v)<bias),`${name}: the light changes by ${more.map(v=>v.toFixed(2))} levels`)
}
console.log(metal?'What is shown in flight is the picture that the exposure ends in.':'The globe is painted, places are painted and lit, and every view is remembered.')
process.exit(0)
