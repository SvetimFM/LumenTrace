// The other ways to see belong to the scene: a link, an undo and an agent keep them, and
// their films say what they ought to say.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {say,wayOf} from '../dist/eyes.js'
import {packEyes} from '../dist/heat.js'
import {onlyThrough,withoutEyes} from '../dist/gpu.js'
import {linkTo,restoreLink} from '../dist/share.js'
import {worldInputs} from '../dist/world-edits.js'
import {generate} from '../dist/world.js'
import {street,attach} from '../dist/streets.js'
import {cameraPatch,cameraSchema,describeCamera} from '../dist/agent-camera.js'
import {canSee,echoColour,filmWay,lastWay,radioColour,rayColour,readEyes,seeWith,swingColour,twoCones,wayNames,writeEyes} from '../dist/eyes-film.js'
import {ways} from '../dist/eyes.js'
import {senderWord} from '../dist/waves.js'

attach('paris',{lat:48.86,lon:2.35,roads:[],buildings:[],water:[],green:[]})
const town=()=>street('paris','Paris','2026-06-14',13,0,false)
// A link brings the same way back, with its film, its scale, its clock and its lamp.
for(const seen of [{eyes:1,eyesPalette:2,eyesSpan:[-5,60]},{eyes:2,eyesPalette:0},{eyes:4,eyesPalette:0,eyesTime:31.5,eyesFrom:[1.25,3,-7.5]},{eyes:9,eyesPalette:0},{eyes:lastWay,eyesPalette:0}]){
 const s=Object.assign(town(),seen),there=restoreLink(town(),new URL(linkTo(s,'https://example.org/')).hash)
 for(const k in seen)assert.deepEqual(there[k],seen[k],`${wayNames[seen.eyes]}: ${k} comes with the link`)
}
// A link without one shows what eyes see, also where somebody has just seen warmth.
const plain=restoreLink(Object.assign(town(),{eyes:1}),new URL(linkTo(town(),'https://example.org/')).hash)
assert.equal(filmWay(plain),0)
for(const wrong of [null,[],[99,0],[1,9],[1,0,60,-5],[4,0,1e9,0,0,0],[4,0,5,0,0],['1',0],[1,0,NaN,5]])assert.equal(readEyes(wrong),null,'a link cannot bring '+JSON.stringify(wrong))
assert.deepEqual(readEyes(JSON.parse(JSON.stringify(writeEyes({eyes:7})))),{eyes:7,eyesPalette:0})
// The world knows of the change, so undo and the kept pictures do as well.
assert.notEqual(worldInputs(town()),worldInputs(Object.assign(town(),{eyes:1})))
// Warmth needs a street, a dog may look at everything that a camera sees.
assert(canSee(town(),1)&&!canSee(generate(0),1)&&canSee(generate(0),7))
assert.equal(filmWay({...generate(0),eyes:1}),0)
// A flower has light beyond violet and a thickness, but no wifi.
{const flower=generate(7);assert(canSee(flower,3)&&canSee(flower,5)&&canSee(flower,2)&&!canSee(flower,9)&&!canSee(flower,1))}
// An agent asks by name.
assert.deepEqual(cameraSchema.properties.see.enum,wayNames)
assert.equal(ways.length,wayNames.length);assert(ways.every(({way,name,line},i)=>way===i&&name&&line(town()).length>10))
const asked=Object.assign(town(),cameraPatch(town(),{see:'x-ray'}))
assert.equal(asked.eyes,5);assert.equal(describeCamera(asked).see,'x-ray');assert.equal(describeCamera(town()).see,undefined)
assert.throws(()=>cameraPatch(generate(0),{see:'heat'}),/street/)
// The films. More metal is darker, what a dog calls red and green is one colour, an echo
// from far is blue, wifi is blue and a phone is orange, light without order is grey.
const light=c=>c[0]+c[1]+c[2]
assert(light(rayColour([0,0,0]))>2.9&&light(rayColour([0,0,3]))<light(rayColour([0,0,1])))
{const [r,g]=twoCones(.6,.1,.1);assert.equal(r,g)}
{const near=echoColour([.8,.8*.05]),far=echoColour([.8,.8*.9]);assert(near[0]>near[2]&&far[2]>far[0])}
{const wifi=radioColour([.8,0,1]),phone=radioColour([0,.8,1]);assert(wifi[2]>wifi[0]&&phone[0]>phone[2])}
{const grey=swingColour(.5,.5,.5),flat=swingColour(1,.25,.25),upright=swingColour(0,.75,.75)
 assert(Math.max(...grey)-Math.min(...grey)<1e-9&&flat[0]>2*flat[1]&&upright[1]>2*upright[0])}
// A sender fits into one number, and what is out of reach is left out.
{const w=senderWord([3.5,4,-20],true,[0,0,0]),n=-w-1;assert(w<0&&Number.isInteger(w)&&-w<2**24+1)
 assert.deepEqual([(n&511)/2-128,(n>>18)/2-8,((n>>9)&511)/2-128],[3.5,4,-20]);assert.equal(senderWord([200,1,0],false,[0,0,0]),0)}
// Nobody pays for eyes that they do not use: the camera's street is compiled without them.
{const street=readFileSync('dist/viewfinder.wgsl','utf8'),plain=withoutEyes(street),film=readFileSync('dist/present.wgsl','utf8')
 assert(street.includes('u[2168]')&&!plain.includes('u[2168]')&&!/u\[(2169|21[789]\d)\]\s*=/.test(plain));assert.equal(withoutEyes(film),film)
 // What passes through things needs no kernel that shades them.
 const own=onlyThrough(street).split('fn surfaceStep(')[1]
 assert(own&&!own.includes('worldStepHit(')&&!own.includes('upperTransfer(')&&own.includes('closestBounded('))}
// The page and the card develop a picture alike: light gets the curve of a screen, a scale has its own colours.
for(const file of ['present','motion']){
 const film=readFileSync(new URL(`../dist/${file}.wgsl`,import.meta.url),'utf8')
 for(const way of [4,5,8,9])assert(new RegExp(`u\\[2168\\]==${way}\\.\\)\\{return vec4f\\(pow\\(.*vec3f\\(\\.455\\)\\),1\\.\\);`).test(film),file+' shows way '+way+' without its curve')
 for(const [r,g,b] of [[4,0,24],[206,46,104],[255,252,226]])assert(film.includes(`vec3f(${r}.,${g}.,${b}.)`),file)
}
// Three metres of stone and thirty are two different greys.
{const [three,thirty]=[17,170].map(v=>rayColour([0,v,0],1)[1]**.455);assert(thirty<.985&&thirty-three>.05,three+' '+thirty)}
// The eagle brings its lens and takes it along again, whichever way one leaves.
{const s={...town(),lens:35};seeWith(s,11);assert.equal(s.lens,70);seeWith(s,11);assert.equal(s.lens,70);seeWith(s,1);assert.equal(s.lens,35);seeWith(s,0);assert.equal(s.lens,35)
 const seen=packEyes(new Float32Array(2400),{...s,eyes:11});assert(seen.every(v=>v===0),'the eagle takes the kernel of the day')}
{const s=town(),far=Object.assign(s,cameraPatch(s,{see:'eagle'})),lens=s.lens;assert.equal(lens,2*town().lens);Object.assign(far,cameraPatch(far,{see:'eyes'}));assert.equal(far.lens,town().lens)}
// A sentence finds its way, and a dog that is only an animal does not.
for(const [text,way] of Object.entries({'show me the heat':1,'infrared':2,'what does it look like to a dog':null,'see it like a dog':7,'X-ray please':5,'as a thermal camera':1,'like a bat':8,'where is the wifi':9,'my own eyes':0,'like an eagle':11,'an eagle on the roof':null,'add a dog':null,'a heat wave':null}))
 assert.equal(wayOf(text),way,text)
{let scene={type:6,alt:.6,focus:8,hour:14,date:'2026-07-14',lat:48.9,lon:2.3,target:[0,1.6,0],yaw:0,pitch:0,lens:35,sensor:0};const on=[]
 const world={scene:()=>scene,change(edit){scene=edit({...scene})},turn:(id,yes)=>on.push([id,yes])}
 assert.match(say(world,{text:'x-ray'}),/^X-ray\. /);assert.equal(scene.eyes,5);assert.deepEqual(on,[['eyes',true]])
 say(world,{text:'turn off the x-ray'});assert.equal(scene.eyes,0);assert.equal(say(world,{text:'a red chair'}),undefined)
 scene={...scene,type:12};assert.match(say(world,{text:'heat'}),/does not work here/)}
// Less motion wanted: the flash stands in the middle of its way and does not begin in the dark.
{const at=still=>{globalThis.matchMedia=()=>({matches:still});let scene={type:6,alt:.6,focus:8,hour:20,date:'2026-07-14',lat:48.9,lon:2.3,target:[0,1.6,0],yaw:0,pitch:0,lens:35,sensor:0}
  say({scene:()=>scene,change(edit){scene=edit({...scene})},turn(){}},{text:'the speed of light'});delete globalThis.matchMedia;return scene}
 assert.equal(at(false).eyesTime,0);const calm=at(true);assert.equal(calm.eyes,4);assert.equal(calm.eyesTime,undefined);assert.equal(writeEyes(calm)[2],18)}
console.log('seen-ways: links, undo, agents and films agree about what one sees')
