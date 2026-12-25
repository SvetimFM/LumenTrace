// Standing on the Moon and on Mars: the Sun stands where the Apollo crews found it, the Earth hangs where
// it must, the eye in orbit and the eye on the way down are the same eye, and a leap takes as long as
// the gravity of the place says.
import assert from 'node:assert/strict'
import * as B from '../dist/cosmos-bodies.js'
import * as S from '../dist/cosmos-scale.js'
import * as G from '../dist/cosmos-stand.js'
const {rad,dot,sub,size,angle}=B
const show=process.env.SHOW?console.log:()=>{}
const {abs,log,exp}=Math

// 1. The Sun over the landing sites at touchdown. NASA's mission reports give its height:
// Apollo 11 10.8 degrees, Apollo 15 12.2, Apollo 17 13.0, each in the east, low in the morning.
const landings=[
 ['Apollo 11',.67408,23.47297,Date.UTC(1969,6,20,20,17,40),10.8],
 ['Apollo 15',26.13222,3.63386,Date.UTC(1971,6,30,22,16,29),12.2],
 ['Apollo 17',20.19080,30.77168,Date.UTC(1972,11,11,19,54,57),13.0]
]
for(const [name,lat,lon,utc,high] of landings){
 const days=B.daysOf(utc),at=B.where(days),site={body:'moon',lat,lon,low:-2000,high:-1900,metres:60}
 const st=G.arrive('x',site,G.eyes),v=G.standing(st,site,days,at,-1950)
 show(name,'Sun',v.sunHigh.toFixed(2),'published',high,'Earth',v.lampHigh.toFixed(1),'lit',v.lampLit.toFixed(2))
 assert(abs(v.sunHigh-high)<.6,name+': the Sun stands '+v.sunHigh.toFixed(2)+' high, the report says '+high)
 assert(dot(v.ground.sun,v.east)>.9,name+': a morning Sun stands in the east')
 // The Earth stands as far from the zenith as the site is from the middle of the near side, give or take the nodding.
 const middle=angle([Math.cos(lat*rad)*Math.cos(lon*rad),Math.cos(lat*rad)*Math.sin(lon*rad),Math.sin(lat*rad)],[1,0,0])/rad
 assert(abs(90-middle-v.lampHigh)<9,name+': the Earth is '+v.lampHigh.toFixed(1)+' high')
 assert.equal(v.lamp,'earth')
 assert(v.ground.fillLux>1&&v.ground.fillLux<90,'earthlight is a few dozen lux at most: '+v.ground.fillLux)
 assert(size(sub(v.eye,at.moon))>v.sunk.radius,'the ball lies under the feet')
}

// 2. The eye that comes down is the eye that circled: same place, looking straight down, north at the top.
{
 const days=B.daysOf(Date.UTC(2026,7,12,17,46)),at=B.where(days),site={body:'moon',lat:-2.5,lon:87,low:-4200,high:-3600,metres:60}
 const ground=-3944,st=G.arrive('smythii',site),v=G.standing(st,site,days,at,ground)
 const state=S.settle({anchor:'moon',range:G.datum.moon+(ground+G.top)/1000,lat:site.lat,lon:site.lon,az:0,el:30,gaz:0,gel:35,yaw:0,pitch:0},days)
 const p=S.pose(state,days,at)
 assert(size(sub(p.eye,v.eye))<1e-3,'the same eye, km apart: '+size(sub(p.eye,v.eye)))
 assert(angle(p.forward,v.forward)<1e-6&&angle(p.up,v.up)<1e-6&&angle(p.right,v.right)<1e-6,'the same view')
 // And back up: over the same point of the Moon.
 const o=G.orbitOf(st,v,days,at)
 assert(abs(o.lat-site.lat)<1e-6&&abs(o.lon-site.lon)<1e-6&&abs(o.range-state.range)<1e-6)
 // On the way down the head comes up evenly, never by more than a few degrees a step.
 let before=v.forward
 for(let h=log(G.top);h>log(G.eyes);h-=.05){
   st.over=exp(h)
   const w=G.standing(st,site,days,at,ground)
   assert(angle(before,w.forward)<4*rad,'no jerk of the head at '+st.over.toFixed(0)+' m')
   before=w.forward
 }
 st.over=G.eyes
 const low=G.standing(st,site,days,at,ground)
 assert(abs(dot(low.forward,low.zenith))<1e-9,'on the ground one looks level')
 // From Mare Smythii the Earth hangs low over the horizon: that is why one goes there.
 show('Smythii: Earth',low.lampHigh.toFixed(1),'Sun',low.sunHigh.toFixed(1))
 assert(low.lampHigh>-9&&low.lampHigh<12)
 // The light for the film: day is bright, a night under the Earth is not black, the Sun behind the ground does not glare.
 const night=Math.floor(days)+[...Array(60).keys()].map(i=>i*.5).find(d=>G.standing(st,site,Math.floor(days)+d,B.where(Math.floor(days)+d),ground).sunHigh<-3)
 const dark=G.standing(st,site,night,B.where(night),ground)
 assert.equal(G.glare(dark),0)
 if(dark.lampHigh>1)assert(G.glow(dark)>0&&G.glow(dark)<3,'earthlight on the ground, cd/m2: '+G.glow(dark))
 const noon=Math.floor(days)+[...Array(60).keys()].map(i=>i*.5).find(d=>G.standing(st,site,Math.floor(days)+d,B.where(Math.floor(days)+d),ground).sunHigh>40)
 const day=G.standing(st,site,noon,B.where(noon),ground)
 assert(G.glow(day)>1500&&G.glow(day)<6000&&G.glare(day)===1,'sunlit soil, cd/m2: '+G.glow(day))
}

// 3. A leap. With the same legs: 2.1 m high and 3.2 s long on the Moon, 0.93 m and 1.4 s on Mars.
for(const [body,g] of [['moon',1.62],['mars',3.71]]){
 const site={body,lat:0,lon:0,low:0,high:0,metres:60},st=G.arrive('x',site,G.eyes),flat=()=>0
 let t=0,peak=0
 G.walk(st,1/240,{jump:1},site,flat)
 assert(st.aloft)
 while(st.aloft&&t<20){G.walk(st,1/240,{},site,flat);t+=1/240;peak=Math.max(peak,st.over-G.eyes)}
 show(body,'leap',peak.toFixed(2),'m',t.toFixed(2),'s')
 assert(abs(peak/(G.leap**2/(2*g))-1)<.03&&abs(t/(2*G.leap/g)-1)<.03,body+': '+peak+' m, '+t+' s')
 assert.equal(st.over,G.eyes)
}

// 4. Walking leaves prints, left and right of the way, one for every step. Up a slope the eye stays over the ground.
{
 const site={body:'moon',lat:0,lon:0,low:0,high:0,metres:60},st=G.arrive('x',site,G.eyes),hill=(e,n)=>e*.1
 st.az=90
 for(let i=0;i<600;i++)G.walk(st,1/60,{ahead:1},site,hill)
 assert(abs(st.east-15)<.01&&abs(st.north)<1e-9,'ten seconds at a stroll are 15 m: '+st.east)
 const many=st.prints.length/2
 assert(many>=22&&many<=25,'a print every 62 cm: '+many)
 for(let i=0;i<many;i++)assert(abs(abs(st.prints[2*i+1])-.11)<.01,'prints lie 11 cm beside the way')
 assert(st.prints[1]*st.prints[3]<0,'left, right')
 assert.equal(st.over,G.eyes)
 // The wheel lifts off and sets down again.
 G.lift(st,3)
 for(let i=0;i<600;i++)G.walk(st,1/60,{},site,hill)
 assert(abs(st.over/(G.eyes*exp(3))-1)<.01,'lifted to '+st.over)
 G.lift(st,-9)
 for(let i=0;i<900;i++)G.walk(st,1/60,{},site,hill)
 assert.equal(st.over,G.eyes)
 // At the edge of the measured ground one stops.
 st.east=1e9;G.walk(st,1/60,{ahead:1},site,hill)
 assert(st.east<=253*60)
}

// 5. Words for the sky.
{
 const days=B.daysOf(Date.UTC(1969,6,20,20,17,40)),site={body:'moon',lat:.67408,lon:23.47297,low:-2000,high:-1900,metres:60}
 const text=G.skyWords(G.standing(G.arrive('x',site,G.eyes),site,days,B.where(days),-1950))
 assert.match(text,/^The Sun is 11° high\. The Earth is \d+° high, \d+ % lit\.$/)
}
console.log('cosmos-stand: ok')
