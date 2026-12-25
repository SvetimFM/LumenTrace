// Things that fall, against the formulas of a book of mechanics. Nothing here was
// measured with the solver itself. Run one part alone with its name: node tests/rigid.mjs stack
import assert from 'node:assert/strict'
import {createRigid,TICK} from '../dist/rigid.js'
import {substanceId} from '../dist/substance.js'
import {frictionOf,slidingOf,bounceOf} from '../dist/weights.js'
import {box,ball,round,egg,together,bulk,flat,wheels} from '../dist/pieces.js'
const G=9.80665,only=process.argv.slice(2),close=(a,b,share,what)=>{const off=Math.abs(a/b-1);assert.ok(off<=share,`${what}: ${a} instead of ${b}, ${(100*off).toFixed(2)} %`);said.push(`${what} ${(100*off).toFixed(2)} %`)}
const said=[],parts={}
const slope=(angle=0)=>{const n=[Math.sin(angle),Math.cos(angle),0];return ()=>({height:x=>-x*Math.tan(angle),normal:n})}
const world=(o={})=>createRigid({land:slope(),air:0,...o})
const run=(w,s,each)=>{for(let i=Math.round(s/TICK);i>0;i--){w.step();each?.(w)}}
const about=(axis,a)=>axis===2?[Math.cos(a),Math.sin(a),0,-Math.sin(a),Math.cos(a),0,0,0,1]:[1,0,0,0,Math.cos(a),Math.sin(a),0,-Math.sin(a),Math.cos(a)]

parts.fall=()=>{
 const w=world({land:null}),b=w.add({pieces:[box(.1,.2,.3)],y:100,v:[3,5,0]})
 run(w,2);close(100-b.y,-(5*2-G*2),.001,'a fall of two seconds');close(b.x,6,.001,'its way along')
 // With air: a football settles at the speed where its drag is its weight.
 const a=createRigid({}),c=a.add({pieces:[ball(.11)],mass:.43,y:5000,drag:.25});run(a,25)
 close(-c.v[1],Math.sqrt(2*.43*G/(1.2*.25*Math.PI*.11**2)),.01,'the last speed of a football')
}
parts.slide=()=>{
 for(const [deg,rub] of [[30,.3],[20,.1],[45,.6]]){
   const a=deg*Math.PI/180,w=world({land:slope(a),pair:()=>({rub,bounce:0,roll:0})}),m=about(2,-a),b=w.add({pieces:[box(.2,.1,.2)],m,x:.1*Math.sin(a),y:.1*Math.cos(a)}),x0=b.x,y0=b.y
   run(w,1);close(Math.hypot(b.x-x0,b.y-y0),.5*G*(Math.sin(a)-rub*Math.cos(a)),.01,`sliding down ${deg}°`)
 }
 const a=15*Math.PI/180,w=world({land:slope(a),pair:()=>({rub:.3,bounce:0,roll:0})}),b=w.add({pieces:[box(.2,.1,.2)],m:about(2,-a),x:.1*Math.sin(a),y:.1*Math.cos(a)}),x0=b.x
 run(w,5);assert.ok(Math.abs(b.x-x0)<.002,`a box stays on a slope that is flat enough: ${b.x-x0}`)
}
parts.roll=()=>{
 const a=10*Math.PI/180,S=Math.sin(a),C=Math.cos(a)
 for(const [name,piece,k] of [['ball',ball(.2),.4],['cylinder',round(.2,.2,.3,[0,0,0],[0,0,1]),.5]]){
   const w=world({land:slope(a),pair:()=>({rub:.8,bounce:0,roll:0})}),b=w.add({pieces:[piece],x:.2*S,y:.2*C}),x0=b.x,y0=b.y
   run(w,2);close(Math.hypot(b.x-x0,b.y-y0),.5*G*S/(1+k)*4,.01,`a rolling ${name}`)
   close(-b.w[2]*.2,Math.hypot(...b.v),.01,`it does not slip (${name})`)
 }
 // A ball that slides first and then rolls keeps 5/7 of its speed.
 const w=world({pair:()=>({rub:.2,bounce:0,roll:0})}),b=w.add({pieces:[ball(.1)],y:.1,v:[7,0,0]});run(w,3);close(b.v[0],5,.01,'a bowling ball that takes hold')
 // Rolling resistance brings it to rest after v²/(2 c g /1.4).
 const c=.02,r=world({pair:()=>({rub:.8,bounce:0,roll:c*.11})}),d=r.add({pieces:[ball(.11)],y:.11,v:[3,0,0],w:[0,0,-3/.11]});run(r,40);close(d.x,9/(2*c*G/1.4),.01,'how far a ball rolls on grass')
}
// A cart: down the hill as fast as its wheels let it, and not at all to the side.
parts.wheel=()=>{
 const a=6*Math.PI/180,c=.01,S=Math.sin(a),C=Math.cos(a)
 for(const side of [false,true]){
   const list=wheels([box(.25,.1,.4,[0,.3,0]),...[[-.2,-.3],[.2,-.3],[-.2,.3],[.2,.3]].map(([x,z])=>round(.06,.06,.015,[x,.06,z],[1,0,0]))],c);assert.equal(list.filter(p=>p.wheel).length,4)
   const w=world({land:slope(a),pair:()=>({rub:.7,bounce:0,roll:0})}),tip=about(2,-a),m=side?tip:tip.map((v,i)=>[-tip[6],-tip[7],-tip[8],tip[3],tip[4],tip[5],tip[0],tip[1],tip[2]][i])
   const b=w.add({pieces:list,density:300,m}),x0=b.x,y0=b.y;run(w,3);const way=Math.hypot(b.x-x0,b.y-y0)
   if(side)assert.ok(way<.01,'it stands across the hill: '+way);else close(way,.5*9*G*(S-c*C),.01,'a cart that runs downhill')
 }
}
parts.bounce=()=>{
 for(const e of [.9,.75,.5]){
   const w=world({pair:()=>({rub:.5,bounce:e,roll:0})}),b=w.add({pieces:[ball(.1)],y:1.6});let top=0,down=false
   run(w,Math.sqrt(3/G)*(1+e)+.1,()=>{if(b.v[1]>0)down=true;if(down)top=Math.max(top,b.y)})
   close(top-.1,1.5*e*e,.01,`how high it bounces with ${e}`)
 }
 // Newton's cradle, two of the same: the first stops, the second goes.
 const w=world({land:null,gravity:0,pair:()=>({rub:0,bounce:1,roll:0})}),a=w.add({pieces:[ball(.05)],v:[2,0,0]}),b=w.add({pieces:[ball(.05)],x:.5})
 run(w,1);close(b.v[0],2,.01,'a full bounce between two');assert.ok(Math.abs(a.v[0])<.02,`the first one stops: ${a.v[0]}`)
}
parts.swing=()=>{
 const w=world({land:null}),l=1,a0=.5,b=w.add({pieces:[ball(.02)],x:l*Math.sin(a0),y:-l*Math.cos(a0)});w.tie({a:b,at:[0,0,0],to:[0,0,0],long:l})
 const times=[];let last=b.x;run(w,12,()=>{if(last>0!==b.x>0)times.push(w.tick*TICK);last=b.x})
 const k=Math.sin(a0/2);let a=1,g=Math.sqrt(1-k*k);for(let i=0;i<6;i++)[a,g]=[(a+g)/2,Math.sqrt(a*g)]
 const T=2*Math.PI*Math.sqrt((l*l+.4*.02**2)/(G*l))/a
 close(2*(times.at(-1)-times[0])/(times.length-1),T,.01,'a pendulum')
}
// A stack that never moves would hide a solver that lets it lean slowly.
parts.stack=()=>{
 const w=world({pair:()=>({rub:.6,bounce:0,roll:0})}),all=[],e=.25
 for(let i=0;i<10;i++)all.push(w.add({pieces:[box(e,e,e)],density:500,x:.01*Math.sin(5*i),z:.01*Math.cos(7*i),y:e+2*e*i+.002*i}))
 let most=w.energy(),grown=0,late=0,n=0;run(w,60,()=>{const E=w.energy();grown=Math.max(grown,E-most);if(++n>3/TICK)late=Math.max(late,E-most);most=Math.min(most,E)})
 all.forEach((b,i)=>{assert.ok(Math.abs(b.y-e-2*e*i)<.01,`box ${i} of the stack stands at ${b.y}`);assert.ok(Math.hypot(b.x-.01*Math.sin(5*i),b.z-.01*Math.cos(7*i))<.01,`box ${i} has walked to ${b.x}, ${b.z}`);assert.ok(b.asleep,'it sleeps')})
 // What presses into another when it lands comes out again: that force is not in energy(). It may
 // lift the stack by less than a millimetre, and once it stands by nothing.
 const up=v=>v/(10*all[0].mass*G);assert.ok(up(grown)<1e-3,`the stack came up by ${up(grown)} m`);assert.ok(up(late)<1e-5,`standing it still rose by ${up(late)} m`)
 said.push(`ten boxes stand for a minute, up ${(1e3*up(grown)).toFixed(2)} mm after landing, ${(1e3*up(late)).toFixed(4)} mm later`)
 // The same without sleep.
 const u=world({pair:()=>({rub:.6,bounce:0,roll:0})}),row=[];for(let i=0;i<10;i++)row.push(u.add({pieces:[box(e,e,e)],density:500,y:e+2*e*i}))
 run(u,20,()=>row.forEach(b=>{b.calm=0}));assert.ok(Math.abs(row[9].y-19*e)<.01&&Math.hypot(row[9].x,row[9].z)<.01,`awake it stands as well: ${row[9].x} ${row[9].y} ${row[9].z}`)
}
parts.energy=()=>{
 // Turning in empty space, about the axis in the middle, where it tumbles.
 const w=world({land:null,gravity:0}),b=w.add({pieces:[box(.1,.02,.3)],w:[.01,8,.01].reverse()}),E0=w.energy(),L=()=>{const m=b.m,I=b.inertia,l=[0,1,2].map(k=>m[3*k]*b.w[0]+m[3*k+1]*b.w[1]+m[3*k+2]*b.w[2]);const p=[I[0]*l[0]+I[1]*l[1]+I[2]*l[2],I[1]*l[0]+I[3]*l[1]+I[4]*l[2],I[2]*l[0]+I[4]*l[1]+I[5]*l[2]];return [0,1,2].map(k=>m[k]*p[0]+m[3+k]*p[1]+m[6+k]*p[2])},L0=L()
 let most=0;run(w,10,()=>{most=Math.max(most,w.energy()/E0)})
 assert.ok(most<1+1e-6,`energy of a tumbling board grew: ${most}`);assert.ok(w.energy()/E0>.8,`and it does not die: ${w.energy()/E0}`)
 // A heap of all sorts loses energy and never gains any.
 const h=world({pair:()=>({rub:.5,bounce:.4,roll:.001})}),kinds=[()=>box(.15,.1,.2),()=>ball(.15),()=>round(.12,.12,.2),()=>round(.15,.08,.15),()=>egg(.2,.12,.15)]
 let s=1;const rnd=()=>(s=s*16807%2147483647)/2147483647
 for(let i=0;i<40;i++)h.add({pieces:[kinds[i%5]()],density:600,x:rnd()-.5,z:rnd()-.5,y:.5+.4*i,w:[6*rnd()-3,6*rnd()-3,6*rnd()-3]})
 let E=h.energy(),worst=0;run(h,15,()=>{const n=h.energy();worst=Math.max(worst,n-E);E=n})
 assert.ok(worst<.002*40*5*G*.15,`a heap gained ${worst} J in one step`)
 assert.ok(h.bodies.every(b=>b.y>.05&&b.y<3),'nothing sinks and nothing flies off')
 said.push(`heap: ${h.bodies.filter(b=>b.asleep).length} of 40 sleep after 15 s`)
}
// A row of dominoes against speeds that somebody measured with a sound recorder: R. Larham,
// "Validation of a Model of the Domino Effect?", arXiv 0803.2898 (2008), table 1, V/sqrt(g H)
// for a gap d/H. The paper does not say how thick they were (assumed: 9.5 mm, as sold) nor how
// they rub and bounce: that is what dist/weights.js has for plastic on plastic and on wood.
parts.domino=()=>{
 const H=.0508,W=.0254,T=.0095,A=substanceId('plastic-gloss'),B=substanceId('oak'),sort=(p,q)=>{const b=p.uid&&q.uid?A:B;return {rub:.5*(frictionOf(A,b)+slidingOf(A,b)),bounce:bounceOf(A,b,.5),roll:0}}
 if(process.env.SAY)console.log(sort({uid:1},{uid:1}),sort({uid:1},{uid:0}))
 for(const [gap,speed] of [[.23,1.53],[.33,1.51],[.43,1.47],[.53,1.5]]){
   const w=world({pair:sort}),pitch=gap*H+T,n=40,row=[]
   for(let i=0;i<n;i++){const b=w.add({pieces:[box(T/2,H/2,W/2)],density:1700,x:i*pitch,y:H/2});row.push(b)}
   row[0].w[2]=-6;row[0].v[0]=6*H/2
   const at=[];run(w,2.5,()=>row.forEach((b,i)=>{if(at[i]===undefined&&Math.abs(b.m[4])<Math.cos(.05))at[i]=w.tick*TICK}))
   assert(at.length===n&&!at.includes(undefined),'the whole row falls')
   close((30-10)*pitch/(at[30]-at[10])/Math.sqrt(G*H),speed,.15,`dominoes ${gap} apart`)
 }
}
parts.bulk=()=>{
 const V=4/3*Math.PI,c=round(.3,.1,.5),b=bulk(c),R=.3,r=.1,H=1,v=Math.PI*H/3*(R*R+R*r+r*r)
 close(b.volume,v,1e-9,'a cone without its tip');close(b.centre[1]+.5,H/4*(R*R+2*R*r+3*r*r)/(R*R+R*r+r*r),1e-9,'its middle')
 close(b.inertia[3],.3*v*(R**5-r**5)/(R**3-r**3),1e-9,'its inertia')
 const q=together([box(.1,.2,.3)],1000);close(q.mass,48,1e-9,'a box');close(q.inertia[0],48*(.04+.09)/3,1e-9,'its inertia')
 // A tetrahedron with its corners on the axes.
 const t=bulk(flat([[0,0,0],[1,0,0],[0,1,0],[0,0,1]],[[0,1,2],[0,1,3],[0,2,3],[1,2,3]]));close(t.volume,1/6,1e-9,'a tetrahedron');close(t.centre[0],.25,1e-9,'its middle');close(t.inertia[0],2*(1/60-1/6/16),1e-9,'its inertia')
}
// Archimedes: how deep it lies. And how fast it bobs.
parts.float=()=>{
 for(const [name,piece,rho,deep] of [['a crate',box(.3,.2,.3),400,.4*.4],['a ball',ball(.2),500,.2]]){
   const w=world({land:null,water:()=>({height:0})}),b=w.add({pieces:[piece],density:rho,y:.05});run(w,20)
   const low=b.y-(piece.size?piece.size[1]:piece.r);close(-low,deep,.01,`how deep ${name} floats`)
 }
 const w=world({land:null,water:()=>({height:0})}),b=w.add({pieces:[ball(.1)],density:2500,y:-1});run(w,3);assert.ok(b.y<-2,'a stone sinks')
 // A raft on its edge falls over and lies flat.
 const r=world({land:null,water:()=>({height:0})}),c=r.add({pieces:[box(.5,.05,.5)],density:400,m:about(2,1.4),y:.1});run(r,20);assert.ok(Math.abs(c.m[4])>.99,`a board lies flat on the water: ${c.m[4]}`)
}
parts.same=()=>{
 const go=()=>{const w=world({pair:()=>({rub:.5,bounce:.4,roll:.002})});for(let i=0;i<20;i++)w.add({pieces:[i%2?box(.1,.1,.1):ball(.12)],x:.05*i%.31,z:.07*i%.23,y:.3+.25*i});run(w,6);return w.bodies.map(b=>[b.x,b.y,b.z,...b.q].join()).join()}
 assert.equal(go(),go(),'the same start gives the same end, bit by bit');said.push('same start, same end')
}
parts.floor=()=>{
 // Ten thousand throws at thin boards: up to 60 m/s, tumbling, all sorts.
 let s=7;const rnd=()=>(s=s*16807%2147483647)/2147483647,kinds=[()=>box(.05,.03,.08),()=>ball(.04),()=>round(.03,.03,.06),()=>round(.04,.02,.05),()=>egg(.05,.03,.04),()=>box(.2,.01,.2),()=>round(.015,.015,.002)]
 const slabs=[];for(let x=-3;x<3;x++)for(let z=-3;z<3;z++){const p=box(.5,.01,.5,[x+.5,-.01,z+.5]);slabs.push(putStill(p))}
 let through=0;const N=+(process.env.THROWS??10000)
 for(let n=0;n<N;n+=20){
   const w=createRigid({air:0,near:()=>slabs,pair:()=>({rub:.5,bounce:.5*rnd(),roll:0})})
   for(let i=0;i<20;i++)w.add({pieces:[kinds[(n/20+i)%7]()],density:800,x:4*(rnd()-.5),z:4*(rnd()-.5),y:.3+2*rnd(),v:[4*(rnd()-.5),-60*rnd()**2,4*(rnd()-.5)],w:[40*(rnd()-.5),40*(rnd()-.5),40*(rnd()-.5)]})
   run(w,.7);for(const b of w.bodies)if(b.y<-.005&&Math.abs(b.x)<2.7&&Math.abs(b.z)<2.7)through++
 }
 assert.equal(through,0,`${through} of ${N} fell through a board of 2 cm`);said.push(`${N} throws, none through`)
}
const {put}=await import('../dist/pieces.js')
function putStill(p){return put(p,0,0,0,[1,0,0,0,1,0,0,0,1])}
// The time of the processor comes in steps of 16 ms under Windows, so this is the clock on
// the wall: on a busy machine only the half that was not disturbed says something.
parts.pace=()=>{
 const w=world({pair:()=>({rub:.5,bounce:.2,roll:.001})});let s=3;const rnd=()=>(s=s*16807%2147483647)/2147483647
 for(let i=0;i<200;i++)w.add({pieces:[i%3===0?ball(.15):i%3===1?box(.15,.12,.2):round(.12,.12,.15)],density:600,x:3*rnd(),z:3*rnd(),y:.3+.02*i})
 run(w,.5);const t=[];for(let i=0;i<240;i++){w.bodies.forEach(b=>{b.calm=0});const a=performance.now();w.step();t.push(performance.now()-a)}
 t.sort((a,b)=>a-b);said.push(`200 bodies: ${t[120].toFixed(2)} ms a step (half), ${t[216].toFixed(2)} ms (nine of ten), ${w.stats.points} points`)
 if(process.env.PACE)assert.ok(t[120]<3,`a step takes ${t[120]} ms`)
}
let bad=0
for(const [name,f] of Object.entries(parts)){if(only.length&&!only.includes(name))continue;const t=performance.now();said.length=0;try{f();console.log('ok  ',name.padEnd(8),Math.round(performance.now()-t)+' ms ',said.join(', '))}catch(e){bad++;console.log('FAIL',name.padEnd(8),e.code==='ERR_ASSERTION'?e.message:e.stack,'|',said.join(', '))}}
if(bad)process.exit(1)
console.log('rigid: things fall as the book says')
