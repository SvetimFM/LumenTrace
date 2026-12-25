// The sea is the height that all others are counted from, and a town lies above it: a
// harbour, a cliff, a lake among mountains, and a town whose heights nobody knows.
// SHOW=1 prints what was measured, SHOW=directory writes the films as well.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {box} from './tiles-fixture.mjs'
import {found,lakeside,quayside,view,solids,near,mean,spread,show,blocks,streets} from './relief-fixture.mjs'
import {street} from '../dist/streets.js'
import {settle,sheets,levelAt,edge} from '../dist/water-levels.js'
import {groundMesh} from '../dist/earth-ground.js'
import {basinFloor,waterBase} from '../dist/water.js'
import {mirrorPlane} from '../dist/mirror.js'

const {abs,min,max,sign,hypot,sqrt,exp,log,PI,sin,cos,atan,atan2}=Math,R=6371000

const town={building:blocks,transportation:streets}

// --- A harbour ---
// 9 m above the sea by the height model, which has the first metres of water too high.
// Further out its waves stand up to 4 m high. A street runs along its quay in the west,
// and open ground lies beside it in the east.
// The satellite's picture lies 30 m too far to the south.
const pool=box(-150,-24,6),pier=box(-60,135,3,34),quayHouse=box(90,118,9)
const harbour=await found('harbour',{...town,
 building:[...blocks,[{render_height:12},'area',quayHouse]],
 transportation:[...streets,[{class:'minor'},'line',[-260,95,-20,95]],[{class:'pier'},'area',pier],[{class:'minor',brunnel:'bridge'},'line',[168,84,168,300]]],
 water:[[{class:'ocean'},'area',[-9000,100,9000,100,9000,9000,-9000,9000]],[{class:'swimming_pool'},'area',pool]]},
 (e,n)=>n<100?9+max(0,-n-900)*.08:3*exp(-(n-100)/40)+(n>330?2+2*sin(e/150)*cos(n/170):0),(e,n)=>n>70)
{
 const {g}=harbour,{relief}=g
 assert(relief.quay&&relief.ocean)
 near(relief.pin,9,.3,'the pin above the sea')
 near(relief.base,1.2,1e-6,'the town comes down to a quay');near(relief.sea,-1.2,1e-6,'its sea')
 near(levelAt(g,0,200),-1.2,1e-6,'the level of the harbour')
 assert(levelAt(g,0,50)===undefined&&levelAt(g,-150,-24)===undefined)
 const [basins,seas]=[0,-1.2].map(y=>sheets(g).filter(q=>abs(q[2]-y)<1e-6))
 assert(basins.length===1&&basins[0][0]==='swimming_pool'&&seas.length&&basins.length+seas.length===sheets(g).length)
 // The sheet of the sea fills its part of the town's square, and nothing else.
 const area=p=>{let a=0;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)a+=p[j]*p[i+1]-p[i]*p[j+1];return abs(a)/2}
 for(const [,p] of seas)assert(p.every(v=>abs(v)<=edge+1e-6),'a sheet leaves the town')
 near(seas.reduce((a,[,p])=>a+area(p),0),640*220,150,'the sea beside the town')
 // The land comes down with the pin, and a hill keeps its height above the sea.
 let hills=0,open=0,most=0
 for(const q of groundMesh(g,'2026-06-14',5200))for(const [x,y,z] of [[q[0],q[1],q[2]],[q[4],q[5],q[6]],[q[8],q[12],q[13]]]){
   if(z<-2000&&z>-9000&&abs(x)<3000){const by=y-((-z-900)*.08+9-1.2-(x*x+z*z)/2/R);most=max(most,abs(by));hills++}
   // As far as the map goes the sea has its own level, and not that of the height model.
   if(z>340&&max(z,abs(x))<1400){near(y,-1.2-(x*x+z*z)/2/R,.01,`the sea at ${x}, ${z}`);open++}
 }
 show('hills',hills,'off by up to',most,'points of the sea',open)
 assert(hills>50&&most<1&&open>200)
 // Boats float on it, and divers find its ground.
 const s=street('harbour','harbour','2026-06-14',12)
 near(waterBase(s,0,200),.004-1.2,1e-6,'where boats float');near(waterBase(s,-150,-24),.004,1e-6,'the pool')
 near(basinFloor(s,0,200),waterBase(s,0,200)-8,1e-6,'the ground of the harbour')
}
{
 const {g}=harbour,v=view(harbour,{x:40,z:96,above:2,yaw:.3,down:6}),{tree,params}=v
 near(params[1156],1.2,1e-6,'the sphere of the planet');assert(params[1157]===1)
 // One surface lies under every point: in the town the water of the map at its level or
 // what is built over it, and land that nothing floods. The seams of the town's square
 // and its shore as well.
 const seams=[...spread(150).map(([u])=>[640*u-320,320]),...spread(150).map(([u])=>[640*u-320,-320]),...spread(150).flatMap(([u,w])=>[[320,640*u-320],[-320,640*w-320],[640*u-320,100]])]
   .flatMap(([x,z],i)=>[-.02,.0004,.02].map(d=>[x+(abs(x)===320?d:0),z+(abs(x)===320?0:d)]))
 const kinds={}
 for(const [x,z] of [...spread(1500).map(q=>q.map(u=>900*u-450)),...seams]){
   const q=v.plumb(x,z),y=q.at[1],wet=z>100,bank=wet&&z<103.2
   const what=`${x.toFixed(3)}, ${z.toFixed(3)} is type ${q.type} at ${y.toFixed(3)}`;kinds[q.type]=(kinds[q.type]??0)+1
   assert(q.type>0&&y>-1.3,`there is a hole: ${what}`)
   if(max(abs(x),abs(z))>319.9)continue
   if(!wet)assert(y>-.05,`water on the quay: ${what}`)
   else if(!bank&&y<-.05)assert(q.type===4&&y<-1.19,`not the harbour: ${what}`)
 }
 show('harbour: what lies under 2,900 points',JSON.stringify(kinds))
 // The quay ends at a wall and the open country at a bank, but the square of the town
 // ends at neither.
 const upright=q=>q.high[2]-q.low[2]<.1||q.high[0]-q.low[0]<.1
 const ends=solids(tree,[21],q=>q.low[1]<-1&&q.low[2]<101),walls=ends.filter(upright),banks=ends.filter(q=>!upright(q))
 show('walls',walls.length,'banks',banks.length)
 const covers=(list,x)=>list.some(q=>q.low[0]<x&&q.high[0]>x)
 show('walls from',min(...walls.map(q=>q.low[0])),'to',max(...walls.map(q=>q.high[0])))
 for(let x=-310;x<319;x+=9)assert(covers(x>-250&&x<-30?walls:x<-275||x>-5&&abs(x-168)>20?banks:ends,x),`no wall or bank at ${x}`)
 // Stones lie along the top of the wall and nowhere else.
 const stones=solids(tree,[7],q=>q.low[2]>99&&q.high[2]<101.5&&q.high[1]>.01&&q.high[1]<.3&&q.high[0]-q.low[0]>1&&abs((q.low[0]+q.high[0])/2-168)>20&&!(q.low[0]>-66&&q.high[0]<-54))
 show('stones of the quay from',min(...stones.map(q=>q.low[0])),'to',max(...stones.map(q=>q.high[0])))
 for(let x=-245;x<319;x+=9)if(!(x>-80&&x<-40)&&abs(x-168)>20&&!(x>-32&&x<-5))assert(stones.some(q=>q.low[0]<x&&q.high[0]>x)===x<-30,`the stones of the quay at ${x}`)
 // The end of a bank is closed there, and no more.
 for(const {low,high} of ends)assert(low[1]>-1.7&&high[1]<.1&&(low[0]<319.8&&high[0]>-319.8||high[2]-low[2]<3.2),'a wall along the end of the town')
 // Both from a boat.
 for(const [x,z] of [[-150,100.05],[40,101.5]]){
   const q=view(harbour,{x,z:130,above:-.6,yaw:PI,down:0}).pick(48,32)
   assert(q.type===21&&abs(q.at[2]-z)<.15,`the shore at ${x} is type ${q.type} at ${q.at}`)
 }
 // Where the level town ends, the land beside it already runs down to the shore. Nobody
 // sees through between the two, neither from the water nor from out there.
 for(const m of [-1,1])for(const [x,z,above,seen] of [[300,104,-.8,true],[323,99,-.04,false]]){
   const q=view(harbour,{x:m*x,z,above,seen,yaw:m*sign(320-x)*PI/2,down:0,focal:200}).pick(48,32)
   assert(q.type===20&&abs(q.at[0]-m*320)<.01,`a gap at the end of the town, seen from ${m*x}, ${z}: type ${q.type} at ${q.at}`)
 }
 // The jetty stands on piles, the bridge has a body and piers, the house a foot.
 const over=(q,x0,x1)=>q.low[0]>x0&&q.high[0]<x1&&q.low[2]>99&&q.high[2]<232
 const piles=solids(tree,[22],q=>over(q,-64,-56)),bodies=solids(tree,[7],q=>over(q,150,186)&&q.low[1]<-.4)
 show('piles',piles.length,'bodies of the bridge',bodies.length)
 assert(piles.length>25&&piles.every(q=>q.low[1]<-1.8&&q.high[1]<.05)&&bodies.length>8&&bodies.some(q=>q.low[1]<-1.8))
 for(const u of [-.8,0,.8])for(const [x,z,X,Z] of [[90+9*u,150,90+9*u,127],[60,118+9*u,81,118+9*u]]){
   const yaw=Math.atan2(X-x,Z-z),q=view(harbour,{x,z,above:-.6,yaw,down:0,focal:200}).pick(48,32)
   assert(q.type===21&&hypot(q.at[0]-X,q.at[2]-Z)<.2,`the house in the water has no foot at ${X}, ${Z}: type ${q.type} at ${q.at}`)
 }
 const side=view(harbour,{x:140,z:140,above:-.3,yaw:PI/2,down:0,focal:100}).pick(48,32)
 assert(side.type===7&&side.at[0]>160&&side.at[0]<168,`the bridge is as thin as paper: type ${side.type} at ${side.at}`)
 // What stands in the water is the shore, the jetty, the house and the bridge. The hills
 // of the town, which reach below its surface as well, are not looked for there.
 const [x0,y0,z0,one,x1,y1,z1]=params.slice(2152,2160)
 show('stands in the water',x0,y0,z0,x1,y1,z1)
 assert(one===1&&x0>-324&&x1<324&&z0>99&&y0>-2.6&&y1<0)
 // The painter's second eye lies under the harbour, on a rainy day under the street.
 near(mirrorPlane(v.geometry,params).offset,.004-1.2,1e-6,'the plane that mirrors')
 const wet=params.slice();wet[48]=.7
 assert.equal(mirrorPlane(v.geometry,wet).offset,0)
}

{
 // A height model has the same water at many heights. What lies nearly as high as the quay's
 // water, or above the street, is the same water, and a pond is part of the ground.
 const g={water:[['ocean',box(0,300,300,200)],['river',box(-200,-100,20,100)],['river',box(200,-100,20,100)],['lake',box(0,-250,60,50)],['lake',box(0,-1500,300)],['pond',box(50,0,10)],['fountain',box(-60,60,30)]],
   relief:{base:3,local:new Float32Array(1681),y:new Float32Array(97*288)}}
 // Trees stand over most of one river.
 settle(g,(x,z)=>z>90?-3:z<-1000?40:x<-100?-9+(x>-205?14:0):x>100?9:-1.5)
 assert.deepEqual(g.water.map(q=>q[2]===undefined?null:+q[2].toFixed(3)),[-1.2,-7.2,-1.2,-1.2,41.8,null,null])
 near(g.relief.base,1.2,1e-9,'the town');near(g.relief.local[0],1.8,1e-6,'the land that comes along')
}

// --- What this water shows ---
// From the last quay to the horizon it mirrors one sky. The town's own sheet of water
// ends 320 m to the north, and the planet's sea goes on.
{
 const measured=[]
 for(const [above,hour,rows] of [[30,12,60],[30,18,60],[90,9,60],[8,12,14],[30,23,60]])for(const yaw of above>8?[0,.5]:[0]){
   // The picture of a cloud would lie across the lines that are fitted below.
   const far=(320-90)/cos(yaw),down=atan((above+1.2)/far)*180/PI,clouds={cover:0,cirrus:0,halo:0,veil:0}
   const v=view(harbour,{z:90,above,yaw,down,hour,focal:192,clouds},32,200),f=v.film(48)
   const row=j=>mean(f,Array.from({length:v.w},(_,i)=>i+j*v.w)),kinds=Array.from({length:v.h},(_,j)=>v.pick(16,j).type),seam=kinds.lastIndexOf(20)
   assert(abs(seam-v.h/2)<4&&kinds[seam+1]===4,`the sheet ends at row ${seam}`)
   // Lines through the logarithms of some rows on both sides, read where they meet.
   const line=(a,b)=>[0,1,2].map(c=>{
     let sx=0,sy=0,sxx=0,sxy=0,n=0
     for(let j=a;j<b;j++){const y=log(row(j)[c]),x=j-seam;sx+=x;sy+=y;sxx+=x*x;sxy+=x*y;n++}
     const m=(n*sxy-sx*sy)/(n*sxx-sx*sx);return (sy-m*sx)/n
   })
   const [planet,sheet]=[line(seam-rows,seam-1),line(seam+2,seam+2+rows)],off=max(...planet.map((q,c)=>abs(exp(sheet[c]-q)-1)))
   show(`a seam seen from ${above} m at ${hour} h, turned by ${yaw}: ${(100*off).toFixed(2)} %`);measured.push(off)
 }
 assert(max(...measured)<.045&&measured.reduce((a,v)=>a+v)/measured.length<.015,`the water of the town and the sea differ by ${measured.map(v=>(100*v).toFixed(1))} %`)
}
// The sun stands in it where a mirror has it, and its glitter spreads around that.
{
 const v=view(harbour,{x:-40,z:90,above:12,yaw:-1.17,down:14,hour:20,focal:24}),[a,h]=[v.params[3],v.params[4]],f=v.film(64)
 const [i,j]=v.pixel([sin(a)*cos(h),-sin(h),cos(a)*cos(h)])
 let best=0,at=0;for(let k=0;k<v.w*v.h;k++)if(f[3*k]>best){best=f[3*k];at=k}
 show('the sun should shine at',i,j,'and does at',at%v.w,at/v.w|0,best)
 assert(hypot(at%v.w-i,(at/v.w|0)-j)<3,`the sun stands at ${at%v.w}, ${at/v.w|0} instead of ${i}, ${j}`)
}
// One sees through its surface where it is shallow, down to the bank that goes on below it.
{
 const v=view(harbour,{x:40,z:107,above:2,yaw:PI,down:42,hour:8,focal:35}),f=v.film(32),shallow=[],deep=[]
 for(let k=0;k<v.w*v.h;k++){const q=v.pick(k%v.w,k/v.w|0);if(q.type===4){if(q.at[2]>102.2&&q.at[2]<102.7)shallow.push(k);else if(q.at[2]>104.5)deep.push(k)}}
 const [s,d]=[mean(f,shallow),mean(f,deep)];show('water above the bank',shallow.length,s,'and beyond it',deep.length,d)
 assert(shallow.length>300&&deep.length>300&&s[0]>4*d[0],'the bank ends at the surface of the water')
}
// The satellite's picture lies 30 m beside the map. No quay is drowned by that: the ground
// there looks as it does under a picture that lies where it should.
{
 const strip=place=>{const v=view(place,{x:-180,z:74,above:40,down:90,hour:12,focal:24}),f=v.film(24);return mean(f,Array.from({length:v.w*v.h},(_,k)=>k).filter(k=>{const q=v.pick(k%v.w,k/v.w|0);return q.type===20&&q.at[2]>73&&q.at[2]<79}))}
 const drowned=strip(harbour),dry=strip(harbour.under((e,n)=>n>100));harbour.use();show('ground the satellite calls water',drowned,'and where it does not',dry)
 for(const c of [0,1,2])near(drowned[c]/dry[c],1,.1,'the light of a quay that the satellite calls water, colour '+c)
}

// --- A quay across the map ---
// The box around its wall holds most of the town's water. A ray that does not meet the
// wall itself has nothing to look for below the surface and brings all that the water
// sends, so that one ray per point shows it without grain.
const slant=await quayside('slant')
{
 // A fountain on the quay runs out over the harbour. The box around it does not.
 const v=view(slant)
 for(const [x,z,y] of [[-196,-85,.004],[-180,-75,-1.196],[-199,-78,.004],[-172,-71.5,-1.196]]){const q=v.plumb(x,z);show('  two waters',x,z,q.type,q.at[1]);assert.equal(q.type,4);near(q.at[1],y,.004,`the water at ${x}, ${z}`)}
 assert(solids(view(slant).tree,[21],q=>q.low[1]<-1.5&&q.high[0]-q.low[0]>300&&q.high[2]-q.low[2]>300).length===2,'the wall is not one piece')
 for(const [x,z,yaw,down] of [[0,96,-PI/4,30],[-60,34,.6-PI/4,25]]){
   const v=view(slant,{x,z,above:3,yaw,down,hour:12,focal:35}),[one,many]=[v.film(1),v.film(64)];let n=0,off=0,sum=0
   for(let k=0;k<v.w*v.h;k++){const q=v.pick(k%v.w,k/v.w|0),far=(q.at[2]-q.at[0]-100)/Math.SQRT2;if(q.type===4&&far>3&&far<40){n++;off+=abs(one[3*k+1]-many[3*k+1]);sum+=many[3*k+1]}}
   show('one ray per point beside the wall is off by',off/sum,'at',n,'points');assert(n>3000&&off/sum<.06,`the water beside the wall is full of grain: ${off/sum}`)
 }
}

// --- A cliff ---
// 60 m above the sea, which begins 175 m to the north. The height model has it up to 6 m high.
const cliff=await found('cliff',{...town,water:[[{class:'ocean'},'area',[-9000,175,9000,175,9000,9000,-9000,9000]],[{class:'swimming_pool'},'area',pool]]},
 (e,n)=>n<175?60*min(1,(175-n)/25):3+3*sin(e/40)*cos(n/40),(e,n)=>n>175)
{
 const {g}=cliff,{relief}=g
 assert(!relief.quay&&relief.ocean)
 near(relief.pin,60,.3,'the pin above the sea');near(relief.base,60,.3,'its streets');near(relief.sea,-60,.3,'the sea below')
 assert.deepEqual(sheets(g).map(q=>[q[0],q[2]]),[['swimming_pool',0]])
 const v=view(cliff,{z:120,above:30,down:45})
 near(v.params[1156],60,.3,'the sphere of the planet');assert(v.params[1157]===1)
 // The slope goes down to the water, and the water goes on to the horizon.
 let last=1
 for(const z of [100,130,150,162,172,190,320,600]){
   const q=v.plumb(.5,z);show('  below the cliff',z,q.type,q.at[1])
   assert(q.type===20&&q.at[1]<=last+.01,`the slope rises at ${z}: ${q.at[1]}`);last=q.at[1]
   if(z>180)near(q.at[1],-60-z*z/2/R,.3,`the sea at ${z}`)
   else assert(q.at[1]>-56,`the slope at ${z} is drowned: ${q.at[1]}`)
 }
 // From a boat the rock is rock, and the sea in front of it water.
 const b=view(cliff,{z:400,above:-58,yaw:PI,down:0,focal:30}),f=b.film(48),rock=[],sea=[]
 for(let k=0;k<b.w*b.h;k++){const q=b.pick(k%b.w,k/b.w|0);if(q.type===20){if(q.at[1]>-50&&q.at[1]<-12)rock.push(k);else if(q.at[1]<-59.5)sea.push(k)}}
 const [r,w]=[mean(f,rock),mean(f,sea)];show('rock',rock.length,r,'sea',sea.length,w)
 assert(rock.length>900&&sea.length>2500&&r[0]/r[2]>1.6*w[0]/w[2],'the rock has the colour of water')
}

// --- A lake among mountains ---
const [lake,plain]=[await lakeside('lake',true),await lakeside('plain')]
{
 const {g}=lake,{relief}=g
 assert(relief.quay&&!relief.ocean)
 near(relief.pin,440,.3,'the pin above the sea');near(relief.base,435.2,.3,'its streets above the sea')
 near(relief.sea,0,1e-6,'no sea lies below these mountains')
 // The lake lies in the town with its own level, and so it goes on outside of it. The
 // smaller one is not in the town.
 assert.deepEqual([...new Set(sheets(g).map(q=>q[2].toFixed(2)))],['-1.20'])
 const v=view(lake,{x:-200,z:50,above:2,down:0,hour:12,focal:24},120,120)
 assert(v.params[1156]===0&&v.params[1157]===0,'a lake is the sea of the planet')
 for(const [x,z,type,y] of [[-200,70,4,-1.196],[-200,319.9,4,-1.196],[-200,320.1,20,-1.2],[-200,500,20,-1.2],[-900,480,20,-1.2],[-1400,300,20,-1.2],[400,700,20,-1.2],[1100,-240,20,24.8]]){
   const q=v.plumb(x,z,400);show('  lake',x,z,q.type,q.at[1])
   assert(q.type===type,`${x}, ${z} is type ${q.type}`);near(q.at[1],y-(type===20?(x*x+z*z)/2/R:0),type===4?.005:.4,`the water at ${x}, ${z}`)
 }
 // It mirrors the mountains and the sky between them. Beside the tree on the left, whose
 // branches are nearer to the eye than to the water.
 const left=v.w*.45|0,f=v.film(96),row=j=>{const a=Array.from({length:v.w-left},(_,i)=>log([0,1,2].reduce((s,c)=>s+f[3*(i+left+j*v.w)+c],0))),m=a.reduce((s,q)=>s+q)/a.length;return a.map(q=>q-m)}
 let ab=0,aa=0,bb=0
 for(let k=5;k<22;k++){const [a,b]=[row(59-k),row(60+k)];a.forEach((q,i)=>{ab+=q*b[i];aa+=q*q;bb+=b[i]*b[i]})}
 show('the mountains and their image',ab/sqrt(aa*bb));assert(ab/sqrt(aa*bb)>.9,`the lake does not mirror its mountains: ${ab/sqrt(aa*bb)}`)
 // And no sun where a mountain hides it.
 const [hidden,open]=[lake,plain].map(place=>{
   // In the water of the town, and in that of the planet beyond it.
   return [[4,50],[150,200]].map(([above,z])=>{
     const q=view(place,{x:-200,z,above,yaw:-1.2518,down:12,hour:20}),e=q.film(48)
     let best=0,sum=0,n=0;for(let j=0;j<q.h;j++)for(let i=q.w/2-8;i<q.w/2+8;i++)if(q.pick(i,j).at[1]<-1){const v=e[3*(i+j*q.w)];best=max(best,v);if(abs(i+.5-q.w/2)<4){sum+=v;n++}}
     return [best,sum/n]
   })
 })
 show('the brightest water behind a mountain, and all of it',hidden,'and without one',open)
 // The ray that looks for the sun brings nothing from the mountain either: that has its
 // image in the water already, and is darker there than the evening sky.
 for(const k of [0,1])assert(open[k][0]>1.5&&hidden[k][0]<.08*open[k][0]&&hidden[k][1]<.06*open[k][1],`the sun shines through a mountain: ${hidden[k]} beside ${open[k]}`)
 // From above both lakes have the colour of water.
 const colour=(x,z)=>{const q=view(lake,{x,z,above:300,down:90,hour:12,focal:50},16,16);return mean(q.film(32),Array.from({length:256},(_,i)=>i))}
 for(const [x,z] of [[-200,200],[-900,480],[1100,-240]]){const c=colour(x,z);show('  water from above',x,z,c);assert(c[2]>1.25*c[0],`the lake at ${x}, ${z} has the colour of land: ${c}`)}
 // The map knows the large one even if no satellite has seen it.
 for(const [x,z,water] of [[-900,480,true],[-200,-700,false]]){
   const q=view(lake,{x,z,above:300,down:90,hour:12,focal:50,seen:false},16,16),c=mean(q.film(32),Array.from({length:256},(_,i)=>i))
   show('  and without satellites',x,z,c);assert(c[2]>1.25*c[0]===water,`${x}, ${z} has the colour ${c}`)
 }
}
// --- An island ---
// Seen from a pin on the sea there is only what rises out of it.
const bay=await found('bay',{water:[[{class:'ocean'},'area',box(0,0,9000)]]},(e,n)=>max(0,300-.3*hypot(e-500,n-2500)),(e,n)=>hypot(e-500,n-2500)>1000)
{
 const v=view(bay,{above:20,yaw:.2,down:2})
 assert(bay.g.ground.code===4&&v.params[1156]===0)
 const top=v.plumb(500,2500,900),near_=[[0,0],[300,900],[-2500,2500],[500,6000]].map(([x,z])=>v.plumb(x,z,900));show('the island',top.at[1],'the sea',near_.map(q=>[q.type,q.at[1].toFixed(2)].join(' ')).join(' | '))
 near(top.at[1],280,40,'the top of the island');assert.equal(top.type,20)
 near_.forEach((q,k)=>near(q.at[1],[0,-.07,-.98,-2.84][k],.25,'the sea around it'))
 assert(solids(v.tree,[20],q=>q.high[1]<-3).length===0,'the mesh goes on under the sea')
}
// --- No heights at all ---
// Then the sea lies where the street does, as before.
const flat=await found('flat',{...town,water:[[{class:'ocean'},'area',[-9000,100,9000,100,9000,9000,-9000,9000]]]},null)
{
 const v=view(flat,{z:80,above:3,down:5})
 assert(sheets(flat.g).every(q=>q[2]===0)&&v.params[1156]===0&&v.params[1157]===0)
 near(v.plumb(0,200).at[1],.004,.002,'the sea of a town without heights')
}
// --- A moving picture ---
// It keeps what it knows of the planet's water under the name of a surface of its own,
// and remembers that as long as it does the water of a map (surface() in optics/recall.py).
for(const file of ['viewfinder','sight'])assert.equal(+/const lakeName=(\d+)\./.exec(read(`dist/${file}.wgsl`,'utf8'))?.[1],64*(26+1),file)
for(const file of ['recall','persist','plan'])assert.match(read(`dist/${file}.wgsl`,'utf8'),/if\(kind==4\|\|kind==26\)\{s\.grain=\.08;\}/,file)
