// The deep sky of the cosmos against things that were not written here: published distances and
// brightnesses of stars, the IAU galactic frame, Andromeda, the Virgo and Coma clusters, and plain
// double arithmetic against the float32 arithmetic of the shader. With DAWN_MODULE set
// (bin/job -d node tests/cosmos-deep.mjs) the WGSL is compiled and every pipeline made on the null device.
import {readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {Worker,isMainThread} from 'node:worker_threads'
// The compiler of the shaders goes deep. The first thread of node has 1 MB of stack on Windows, where it ends
// without a word (seen: exit 139, and green on a thread with more). So the whole test runs on a thread of its own.
if(isMainThread&&process.env.DAWN_MODULE){
 const code=await new Promise((done,fail)=>{
  const w=new Worker(new URL(import.meta.url),{resourceLimits:{stackSizeMb:64}})
  w.on('error',fail);w.on('exit',done)
 })
 process.exit(code)
}
const D=await import('../dist/cosmos-deep.js')
const {LY,PC,MPC,AU}=D,rad=Math.PI/180
const file=name=>{const b=readFileSync(new URL('../dist/cosmos/'+name,import.meta.url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}
const worst={}
const within=(what,got,want,part)=>{
 const off=Math.abs(got/want-1);worst[what]=Math.max(worst[what]||0,off)
 assert.ok(off<=part,`${what}: ${got} against ${want}, off by ${(100*off).toFixed(1)} % (allowed ${100*part} %)`)
}
const separation=(a,b)=>Math.acos(Math.min(1,D.dot(D.unit(a),D.unit(b))))/rad

// The galactic frame. Sagittarius A* (Reid & Brunthaler 2004): l 359.9442°, b −0.0462°, RA 266.4168°, Dec −29.0078°.
{
 const [ra,dec]=D.angles(D.fromGalactic(359.9442,-.0462))
 assert.ok(Math.abs(ra-266.4168)<.001&&Math.abs(dec+29.0078)<.001,`Sagittarius A* at ${ra}, ${dec}`)
 const pole=D.angles(D.fromGalactic(0,90));assert.ok(Math.abs(pole[0]-192.85948)<1e-6&&Math.abs(pole[1]-27.12825)<1e-6)
 // The origin of longitude (Blaauw et al. 1960, in J2000): 17h45m37.2s, −28°56'10".
 const zero=D.angles(D.fromGalactic(0,0));assert.ok(Math.abs(zero[0]-266.405)<.001&&Math.abs(zero[1]+28.936)<.001,`l=0 at ${zero}`)
 // And back: the north celestial pole lies at longitude 122.932°, latitude 27.128°.
 const north=D.toGalactic([0,0,1]);assert.ok(Math.abs(north[0]-122.93192)<1e-5&&Math.abs(north[1]-27.12825)<1e-5)
 const m=D.GALACTIC;for(let i=0;i<3;i++)for(let k=0;k<3;k++)assert.ok(Math.abs(D.dot(m[i],m[k])-(i===k))<1e-12,'the frame is not a rotation')
 assert.ok(D.dot(D.cross(m[0],m[1]),m[2])>.999999,'the frame is left handed')
}

// Stars. Distances in light years as published (parallaxes of Hipparcos and Gaia, RECONS for the faint ones).
const stars=D.decodeStars(file('stars3d.bin'))
const star=name=>{
 const i=[...stars.names].find(([,v])=>v===name)?.[0];assert.ok(i!=null,name+' is missing')
 const p=[...stars.place.subarray(3*i,3*i+3)];return {i,p,pc:Math.hypot(...p),M:stars.magnitude[i],flag:stars.flags[i]}
}
assert.ok(stars.count>8400&&stars.count<8500&&stars.flags[0]===32&&stars.magnitude[0]===Math.fround(4.83),'the Sun is not record 0')
// These eight the catalogue places within 2 %.
for(const [name,ly] of [['Proxima Centauri',4.2465],['Rigil Kentaurus',4.37],["Barnard's Star",5.96],['Sirius',8.60],['Procyon',11.46],['Altair',16.73],['Arcturus',36.7],['Polaris',433]])
 within('distance of a star',star(name).pc*PC/LY,ly,.02)
// These it does not: a parallax measured from the ground is good to some 0.008 arc seconds. Held to what that allows,
// so that a change of the bake shows, and named in the report.
for(const [name,ly,part] of [['Vega',25.04,.07],['Capella',42.9,.05],['Pollux',33.8,.04],['Fomalhaut',25.1,.14]])
 within('distance from a poor parallax',star(name).pc*PC/LY,ly,part)
// Too far for the catalogue's parallax: from the kind of star. Betelgeuse 550 (400 to 720), Rigel 860, Antares 550, Deneb 1,400 to 2,600.
for(const [name,ly] of [['Betelgeuse',550],['Rigel',860],['Antares',550],['Deneb',2000]]){
 const s=star(name);assert.ok(s.flag&4,name+' should be marked as filled in')
 within('distance from the spectral type',s.pc*PC/LY,ly,.5)
}
// What is seen from home, from place and absolute magnitude: V as published (SIMBAD).
for(const [name,V] of [['Sirius',-1.46],['Vega',.03],['Arcturus',-.05],['Rigel',.13],['Procyon',.37],['Altair',.76],['Capella',.08],['Aldebaran',.86],['Pollux',1.14],['Deneb',1.25]]){
 const s=star(name),m=D.apparent(s.M,s.pc);worst.magnitude=Math.max(worst.magnitude||0,Math.abs(m-V))
 assert.ok(Math.abs(m-V)<.0201,`${name}: magnitude ${m} against ${V}`)
}
// Where they stand: Sirius 101.287°, −16.716°; Betelgeuse and Rigel 18.6° apart in our sky.
{
 const [ra,dec]=D.angles(star('Sirius').p);assert.ok(Math.abs(ra-101.287)<.01&&Math.abs(dec+16.716)<.01,`Sirius at ${ra}, ${dec}`)
 within('Orion from home',separation(star('Betelgeuse').p,star('Rigel').p),18.60,.005)
}
// Light: a star of magnitude 0 gives 2.54e-6 lux, and the Sun from the Earth what INTERFACE.md says (128,000 lux).
assert.equal(D.lux(0),2.54e-6);within('sunlight',D.lux(D.apparent(4.83,AU/PC)),128000,.02)
within('temperature of the Sun',D.temperature(.656),5772,.01);within('temperature of Vega',D.temperature(0),9600,.06)
{
 // A black body of 6,500 K is nearly the white of sRGB; a cool star is red, a hot one blue.
 let bv=.3;for(let i=0;i<60;i++)bv+=(D.temperature(bv)-6504)*1e-4
 for(const v of D.colour(bv))within('white',v,1,.08)
 const cool=D.colour(1.85),hot=D.colour(-.2);assert.ok(cool[0]>2*cool[2]&&hot[2]>1.3*hot[0])
 for(const c of [cool,hot])within('luminance of a colour',.2126*c[0]+.7152*c[1]+.0722*c[2],1,1e-9)
}

// From 100 light years towards Orion's belt, Orion is no longer Orion: the shader's float32 arithmetic against doubles.
const view=(eye,to,range=1e3*LY)=>{
 const forward=D.unit(to),right=D.unit(D.cross(forward,[0,0,1])),up=D.cross(right,forward),width=1440,height=900,tx=Math.tan(30*rad),ty=tx*height/width
 return {width,height,right,up,forward,tan:[tx,ty],eye,days:0,exposure:100,range,pixel:(2*tx/width)**2}
}
{
 const eye=D.direction(84.05,-1.2).map(v=>v*100*LY),s=D.split(eye,PC),a=star('Betelgeuse'),b=star('Rigel')
 const exact=p=>p.map((v,i)=>v-eye[i]/PC)
 const card=separation(D.relative(a.p,s),D.relative(b.p,s)),plain=separation(exact(a.p),exact(b.p))
 assert.ok(Math.abs(card-plain)<2e-5,`Orion from 100 ly: ${card}° on the card, ${plain}° in doubles`)
 assert.ok(Math.abs(plain-18.6)>1,'from 100 ly Orion should have changed')
 worst['Orion from 100 ly, degrees']=Math.abs(card-plain)
 // The eye at the Earth, then 100,000 light years out, then a thousand Earth distances from Sirius: directions hold.
 const sirius=star('Sirius').p,close=sirius.map((v,i)=>v*PC+(i===0)*1e3*AU)
 for(const [what,at,limit] of [['from the Earth',[AU,0,0],.03],['from 100,000 ly',[0,0,1e5*LY],.1],['beside Sirius',close,.1]]){
  const t=D.split(at,PC);let off=0
  for(const name of ['Proxima Centauri','Sirius','Vega','Betelgeuse']){const p=star(name).p;off=Math.max(off,3600*separation(D.relative(p,t),p.map((v,i)=>v-at[i]/PC)))}
  worst['arc seconds '+what]=off;assert.ok(off<limit,`${what}: ${off} arc seconds between float32 and doubles`)
 }
 // A star keeps its light when it moves by part of a pixel: the sum over the pixels is lux × exposure / pixel.
 const v=view([0,0,0],sirius),spot=D.spot(v,sirius,D.lux(6),.6,1);let low=1e9,high=0
 for(const shift of [0,.25,.5]){
  let sum=0;for(let y=-9;y<=9;y++)for(let x=-9;x<=9;x++)sum+=spot.peak*Math.exp(-((x+shift)**2+(y+shift/2)**2)/(2*spot.sigma**2))
  low=Math.min(low,sum);high=Math.max(high,sum)
 }
 within('light of a star summed over pixels',low,D.lux(6)*v.exposure/v.pixel,.01);assert.ok(high/low<1.005,'a star flickers when it moves')
 const p=D.project(v,sirius);assert.ok(Math.abs(p[0]-720)<1e-6&&Math.abs(p[1]-450)<1e-6)
 // A bright star grows wider and does not only burn out.
 assert.ok(D.spot(v,sirius,D.lux(-1.46),.6,1).sigma>2*spot.sigma)
}

// The Sun as a star, and every fade: smooth, and never a step.
assert.equal(D.sunAsStar(.1*LY),0);assert.equal(D.sunAsStar(.3*LY),1);assert.ok(Math.abs(D.sunAsStar(Math.sqrt(.03)*LY)-.5)<1e-9)
{
 let before=null,jump=0
 for(let x=-3;x<11;x+=.01){
  const r=10**x*LY,now=D.fades({eye:[r,0,0],range:r})
  if(before)for(const k in now)jump=Math.max(jump,Math.abs(now[k]-before[k]))
  before=now;assert.ok(Math.abs(now.milkyway+now.model-1)<1e-12)
  const e=D.exposureFor({range:r});assert.ok(e>0&&isFinite(e))
 }
 worst['step of a fade per 2.3 % of range']=jump;assert.ok(jump<.04,'a fade jumps by '+jump)
 assert.ok(typeof D.words({eye:[4.2*LY,0,0],range:4.2*LY})==='string'&&D.words({eye:[4.2*LY,0,0],range:4.2*LY}).startsWith('4.2 light years from home'))
}

// The model of the Galaxy: the Sun is the origin, 8.2 kpc from the centre, and the centre lies where Sagittarius A* is.
{
 const sun=D.fromCentre([-D.SUN,0,D.ABOVE]);assert.ok(Math.hypot(...sun)<1e-12)
 const centre=D.fromCentre([0,0,0]);within('distance to the centre',Math.hypot(...centre),8.2,.001)
 assert.ok(separation(centre,D.fromGalactic(359.9442,-.0462))<.2)
 // The Sun moves towards l = 90°: that is +y of the model.
 assert.ok(separation(D.fromCentre([-D.SUN,1,D.ABOVE]),D.fromGalactic(90,0))<1e-6)
 let bar=[0,0],disc=0,n=0,dark=0,height=0
 for(let i=0;i<160000;i+=7){
  const c=D.cloud(i),part=(i+.5)/160000,[x,y,z]=c.place
  assert.ok(isFinite(x+y+z+c.light)&&c.light>=0)
  if(part>=.58&&part<.72){bar[0]+=x*x-y*y;bar[1]+=2*x*y}
  if(part<.3){disc+=Math.hypot(x,y);height+=Math.abs(z);n++}
 }
 // Mean radius of an exponential disc is twice its scale length (2.6 kpc), mean height its scale height (0.3 kpc).
 within('scale length of the disc',disc/n/2,2.6,.03);within('scale height of the disc',height/n,.3,.05)
 // The long axis of the bar: 27° from the line to the Sun, its near end at positive longitude.
 const angle=Math.atan2(bar[1],bar[0])/2/rad;within('angle of the bar',180-((angle+180)%180),27,.05)
 // On the line from the Sun to the centre the young stars sit in the Sagittarius arm (6.6 kpc from the centre,
 // Reid et al. 2019) and not around the Sun, which lives between two arms.
 let arm=0,here=0
 for(let i=48000;i<92800;i++){
  const c=D.cloud(i),[x,y]=c.place,R=Math.hypot(x,y)
  if(c.bv>.1||x>0||Math.abs(y)>.12*R)continue
  if(Math.abs(R-6.6)<.3)arm++;if(Math.abs(R-8.2)<.3)here++
 }
 assert.ok(arm>4*here&&arm>40,`young stars on the line to the centre: ${arm} in the Sagittarius arm, ${here} around the Sun`)
}

// Andromeda: 2.5 million light years (within 5 %), at RA 10.685°, Dec 41.269°, tilted 77°.
{
 const m31=D.GROUP.find(g=>g.name==='Andromeda Galaxy');within('Andromeda',Math.hypot(...m31.place)*MPC/LY,2.5e6,.05)
 const [ra,dec]=D.angles(m31.place);assert.ok(Math.abs(ra-10.685)<.01&&Math.abs(dec-41.269)<.01)
 const normal=D.unit(D.cross(m31.a,m31.b));within('tilt of Andromeda',Math.acos(Math.abs(D.dot(normal,D.unit(m31.place))))/rad,77,.001)
 // The middle of its disc: about 21 magnitudes per square arc second, 4.3e-4 cd/m².
 within('surface brightness of Andromeda',m31.light,1.08e5*10**(-.4*21),.2)
 const lmc=D.GROUP.find(g=>g.name==='Large Magellanic Cloud');within('Large Magellanic Cloud',Math.hypot(...lmc.place)*MPC/LY,163000,.03)
 assert.ok(D.GROUP.length>100&&D.GROUP.every(g=>isFinite(g.light)&&g.light>0&&g.size>0))
}

// The web: Hubble's law with H0 = 70 from the redshift alone. A cluster's own motions (700 km/s in Virgo) and our
// fall towards it move single galaxies by 10 Mpc, so M87 is held to 30 % and the middle of each cluster to 15 %.
if(existsSync(new URL('../dist/cosmos/galaxies.bin',import.meta.url))){
 const web=D.decodeGalaxies(file('galaxies.bin'));assert.ok(web.count>40000&&web.hubble===70)
 const around=(ra,dec,degrees,low,high)=>{
  const to=D.direction(ra,dec),out=[]
  for(let i=0;i<web.count;i++){const p=web.place(i),d=Math.hypot(...p);if(d>low&&d<high&&separation(p,to)<degrees)out.push(d)}
  return out.sort((a,b)=>a-b)
 }
 const m87=around(187.7059,12.3911,.03,10,40);assert.ok(m87.length>=1,'M87 is missing');within('M87 by redshift',m87[0],16.5,.3)
 const virgo=around(187.7059,12.3911,6,10,35);assert.ok(virgo.length>60,'Virgo has '+virgo.length);within('Virgo cluster',virgo[virgo.length>>1],16.5,.15)
 const coma=around(194.95,27.98,1.5,70,130);assert.ok(coma.length>40,'Coma has '+coma.length);within('Coma cluster',coma[coma.length>>1],99,.05)
 // The Local Void: towards RA 18h38m, Dec +18°, hardly a galaxy for 40 Mpc. The same cone towards Virgo is full.
 assert.ok(around(279.5,18,15,10,40).length*8<around(187.7,12.4,15,10,40).length,'the Local Void is not empty')
}else console.log('galaxies.bin is not there: the web is not tested')

// The numbers of a frame: the order that the shader reads.
{
 const v=view([3e3*LY,-2e3*LY,1e3*LY],[1,2,3],1e4*LY),u=D.uniforms(v)
 assert.ok(u.length===60&&u[3]===Math.fround(v.tan[0])&&u[11]===100&&u[14]===Math.fround(v.pixel))
 for(let i=0;i<3;i++){within('eye in parsec',u[16+i]+u[20+i],v.eye[i]/PC,1e-12);assert.equal(u[48+4*i],Math.fround(D.GALACTIC[i][0]))}
}

// The WGSL, on a device without a card.
if(process.env.DAWN_MODULE){
 const {create,globals}=await import(process.env.DAWN_MODULE);Object.assign(globalThis,globals)
 const device=await(await create(['backend=null']).requestAdapter()).requestDevice()
 for(const options of [{},{depth:'depth32float'}]){
  device.pushErrorScope('validation')
  const code=D.shaders(),module=device.createShaderModule({code})
  const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error')
  for(const m of errors.slice(0,8))console.log(m.lineNum,m.linePos,m.message,code.split('\n')[m.lineNum-1]?.slice(0,160))
  const pipes=D.pipelines(device,'rgba16float',code,options),scope=await device.popErrorScope()
  assert.ok(!errors.length&&!scope,'the shader does not compile: '+(scope?.message||'').slice(0,600))
  assert.deepEqual(Object.keys(pipes).sort(),['back','fill','group','model','pictures','shared','star','web'])
 }
 console.log('WGSL compiled, 6 pipelines')
}else console.log('DAWN_MODULE is not set: the WGSL is not compiled')
console.log('cosmos-deep passed. Worst:',Object.entries(worst).map(([k,v])=>`${k} ${v<.001?v.toExponential(1):v.toFixed(4)}`).join('; '))
