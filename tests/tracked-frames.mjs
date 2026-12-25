// A place that is followed from centimetres to quarks, through the real
// controller and the real renderer. Light shows it above 70 um, light and
// electrons down to 22 um, and below that a beam alone. A zoom or a pan must
// use what the frames before have seen, whatever forms the picture, and a beam
// must never wait for light. By default on the null device, which only counts
// passes. DAWN_BACKEND=metal also draws, and compares with an exposure at rest.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {studio} from './frame-fixture.mjs'
import {framedStudy} from './study-fixture.mjs'
import {placeAt} from './probe-fixture.mjs'
import {setField} from '../dist/inspection.js'
import {engine} from '../dist/world.js'
const backend=process.env.DAWN_BACKEND||'null',W=640,H=427,metal=backend!=='null'
const {room,frame,tick,ready,sent,shown}=await studio({W,H,backend,still:metal?32:10})
const lens=engine(new WebAssembly.Module(read('dist/lens.wasm'))),atlas=read('dist/type.bin')
const at=(open,width,change)=>{const place=open(width);if(change){change(place.scene.inspect);setField(place.scene,width)}return place}
const study=name=>width=>({scene:structuredClone(framedStudy(lens,name,width).scene),city:null})
const show=({scene,city},quick)=>frame(city?{...scene,city}:scene,quick)
const flag=bit=>!!(sent()[1019]&bit),has=(seen,part)=>seen.some(p=>p.startsWith(part))
const light={shell:'subject / main',bark:'viewfinder / main'}

for(const [name,open] of [['shell',study('shell')],['bark',await placeAt('bark',lens,atlas)]]){
  for(const width of [.0006,4e-5,5e-6,1e-8,1e-10,1e-14,1e-18]){
    const kind=width>7e-5?'light':width>2.2e-5?'both':'beam',beam=kind!=='light',where=`${name} at ${width} m`
    const start=at(open,width)
    // Light and beam have a kernel each.
    for(let i=0;i<3;i++)await ready(start.scene,start.city)
    let seen;const painter=beam?'persist / scan':name==='shell'?'persist / restore':'persist / fragment'
    for(let i=0;i<400;i++){seen=await show(at(open,width));await tick();if(seen.includes(painter))break}
    assert(seen.includes(painter),`${where}: no picture is kept, ${seen.join(', ')}`)
    assert.equal(has(seen,'probe / beam'),beam,`${where}: ${seen.join(', ')}`)
    assert.equal(has(seen,light[name]),kind!=='beam',`${where}: ${seen.join(', ')}`)
    // One frame after the other: closer, aside, and both.
    let i=0
    for(const [zoom,x,y] of [[1.01,0,0],[1.02,0,0],[1.02,.01,0],[1.02,.01,-.02],[.99,.02,-.01]]){
      seen=await show(at(open,width*zoom,d=>{d.panX=x;d.panY=y}));i++
      assert(seen.includes(painter),where)
      assert(sent()[1039]===1&&sent()[1139]===1,`${where} forgets its last frame at step ${i}`)
      if(beam||name==='shell')assert(flag(64),`${where}: the kept picture is not used at step ${i}`)
      if(beam)assert(flag(32)&&!has(seen,'resolve /'),where)
      // At this depth of field nothing but a pinhole is left of the lens.
      if(width<1e-6)assert(!has(seen,'iris /'),`${where}: a pinhole blurs its picture`)
    }
    if(!beam)continue
    // A beam may read every pixel, and never less than a sixteenth of them.
    assert.deepEqual([room.rays.min,room.rays.max],[W*H>>4,W*H],where)
    // The budget sets how many places a beam reads. The picture stays.
    const [w,h]=[W,H]
    for(const share of [.7,.45,1]){
      Object.assign(room.rays,{min:w*h*share**2|0,max:w*h*share**2|0,pixels:w*h*share**2|0})
      await show(at(open,width*1.01));seen=await show(at(open,width))
      assert(Math.abs(sent()[1036]/w-share)<.03,`${where}: ${sent()[1036]} columns instead of ${share*w}`)
      assert(sent()[1039]===1&&flag(64),`${where}: another number of readings drops the memory`)
    }
    // Its exposure at rest is the best start for the next frame.
    seen=await show(at(open,width),false)
    const settled=seen.indexOf('persist / scan'),exposed=seen.indexOf('present')
    assert(settled>=0&&settled<exposed&&seen.includes('motion / carry'),`${where}: a still drops the moving picture, ${seen.join(', ')}`)
    seen=await show(at(open,width*1.003))
    assert(seen.includes('persist / take')&&seen.includes('persist / scan'),`${where}: the still is lost, ${seen.join(', ')}`)
  }
  // From light to electrons and back without a frame that starts from nothing.
  let kinds=[]
  for(let i=0;i<60;i++){
    const seen=await show(at(open,1.2e-4*.95**(i<30?i:60-i)));await tick()
    kinds.push(seen.includes('persist / scan')?'scan':seen.includes('persist / restore')?'paint':seen.includes('persist / fragment')?'street':'plain')
    // Electrons go on with the picture that light has left, and with their own.
    if(i&&kinds.at(-1)==='scan')assert(sent()[1039]===1&&flag(64),`${name}: ${kinds.at(-2)} to electrons starts from nothing`)
  }
  assert(!kinds.includes('plain'),`${name}: ${kinds.join(' ')}`)
  assert(kinds.includes('scan')&&kinds.some(k=>k!=='scan'))
  console.log(name,'passed')
}
if(metal){
  // What a zoom of .4 % a frame shows against the finished exposure: the mean
  // difference of 255 grey values. Without memory it was twice to three times as
  // much, with a pinhole that lets light through six times.
  const gold=await placeAt('gold',lens,atlas)
  for(const [name,open,width,most] of [['shell',study('shell'),.005,6],['shell',study('shell'),4e-5,11],['leaf',study('leaf'),5e-6,14],['leaf',study('leaf'),3e-7,8],['gold',gold,1e-8,8],['gold',gold,1e-10,8],['gold',gold,1e-14,8]]){
    const {scene,city}=open(width);for(let i=0;i<3;i++)await ready(scene,city)
    for(let i=0;i<40;i++){await show(at(open,width*1.1));await tick()}
    for(let i=24;i>=0;i--)await show(at(open,width*1.004**i))
    const moving=await shown();for(let i=0;i<2;i++)await show(at(open,width),false)
    const still=await shown();let apart=0
    for(let i=0;i<4*W*H;i++)if(i%4<3)apart+=Math.abs(moving[i]-still[i])/(3*W*H)
    console.log(name.padEnd(6),String(width).padEnd(8),apart.toFixed(2),'of 255 between the zoom and its exposure, rays share',(Math.sqrt(room.rays.pixels/(W*H))).toFixed(2))
    assert(apart<most,`${name} at ${width} m: a zoom shows another picture than the exposure`)
  }
}
console.log('A tracked place is remembered through every zoom and pan, by light and by electrons.')
process.exit(0)
