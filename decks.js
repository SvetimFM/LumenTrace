// How high a way runs that crosses above something. The tiles of a live map
// know layers, not metres. A deck over a street or a railway lies one storey up
// for each of its layers and comes down to the street where it meets one. Over
// water a bridge stays on the level of its banks. A railway keeps its height to
// the end of its bridge and goes on along a bank. optics/atlas.py does the same
// for the six cities, where it also counts the steps that lead up to a deck.
import {put,crossed} from './cells.js?v=0e2865b371bb'
const {abs,min,max,hypot}=Math
const LEVEL=5.4,LANDING=16,cell=30
// A road climbs slowly, a railway far more slowly, people climb a ramp.
const slope=way=>way.foot?.3:.065,BANK=.035
// A bus fits below a bridge.
const CLEAR=3.6
const ends=({line})=>[line[0]+','+line[1],line.at(-2)+','+line.at(-1)]
const meets=(p,x,z)=>hypot(p[0]-x,p[1]-z)<.5||hypot(p.at(-2)-x,p.at(-1)-z)<.5
const long=({line})=>{let l=0;for(let i=2;i<line.length;i+=2)l+=hypot(line[i]-line[i-2],line[i+1]-line[i-1]);return l}

// `ways` are {line, foot, steps, wheels, rail, bridge, layer}: `wheels` for a
// road or a railway. Those that run above the ground get their `up`, the height
// at both ends, and their `top`, that of the deck between them. Rails on a bank
// get `bank` as well, and come back in pieces where a street crosses them.
export function raise(ways){
 const above=[],ground=new Set(),cells=new Map()
 for(const way of ways){
   if(way.bridge||way.layer>0){above.push(way);continue}
   // Stairs may lead up to a deck. Everything else that meets it is a street.
   if(!way.steps)for(let i=0;i<way.line.length;i+=2)ground.add(way.line[i]+','+way.line[i+1])
   for(const e of segments(way.line)){e.way=way;e.line=way.line;for(const k of crossed(e.x,e.z,e.dx,e.dz,e.l,cell))put(cells,k,e)}
 }
 // How far from the start of a way it crosses others.
 const meetings=(way,which)=>{
   const found=[]
   let at=0
   for(const e of segments(way.line)){
     for(const k of crossed(e.x,e.z,e.dx,e.dz,e.l,cell))for(const o of cells.get(k)??[]){
       const D=e.dx*o.dz-e.dz*o.dx
       if(abs(D)<.05||!which(o.way))continue
       const x=o.x-e.x,z=o.z-e.z,u=(x*o.dz-z*o.dx)/D,v=(x*e.dz-z*e.dx)/D
       // Two ways that only meet do not cross.
       if(u>=0&&u<=e.l&&v>=0&&v<=o.l&&!meets(way.line,e.x+e.dx*u,e.z+e.dz*u)&&!meets(o.line,e.x+e.dx*u,e.z+e.dz*u))found.push(at+u)
     }
     at+=e.l
   }
   return found
 }
 const over=way=>way.layer>1||meetings(way,o=>o.wheels).length,{banks,level,pieces}=beside(ways,way=>meetings(way,o=>!o.rail))
 // A footbridge that crosses a street near its end cannot come down there.
 const tight=(way,i)=>way.foot&&meetings(way,o=>o.wheels).some(d=>(i?long(way)-d:d)*slope(way)<CLEAR)
 // Decks that touch belong together: all of them are up if one crosses.
 const decks=above.filter(way=>!way.steps),at=new Map(),heights=new Map()
 for(const way of decks)for(const q of ends(way))put(at,!!way.rail+q,way)
 const seen=new Set()
 for(const first of decks){
   if(seen.has(first))continue
   seen.add(first)
   const group=[first]
   for(const way of group)for(const q of ends(way))for(const o of at.get(!!way.rail+q))if(!seen.has(o)){seen.add(o);group.push(o)}
   if(!group.some(over))continue
   // The way to the nearest street, along the decks.
   const away=new Map()
   for(const way of group)ends(way).forEach((q,i)=>{if(ground.has(q)&&!(way.rail&&banks.has(q)&&!level.has(q))&&!tight(way,i))away.set(q,0)})
   for(let more=!first.rail;more;){
     more=false
     for(const way of group){
       const [a,b]=ends(way),l=way.long??=long(way)
       for(const [m,n] of [[a,b],[b,a]])if((away.get(m)??Infinity)+l<(away.get(n)??Infinity)){away.set(n,away.get(m)+l);more=true}
     }
   }
   for(const way of group){
     way.top=LEVEL*max(1,way.layer||0)
     way.up=ends(way).map(q=>min(way.top,(away.get(q)??Infinity)*slope(way)))
     ends(way).forEach((q,i)=>{if(way.up[i]>.2&&!heights.has(q))heights.set(q,way.up[i])})
   }
 }
 // How high a deck lies where another way meets it in its middle.
 const deckAt=q=>{
   const [x,z]=q.split(',').map(Number)
   let top
   for(const way of decks)if(way.up&&!landings.has(way)&&!way.rail){
     let at=0
     for(const e of segments(way.line)){
       const u=min(e.l,max(0,(x-e.x)*e.dx+(z-e.z)*e.dz))
       if(hypot(e.x+e.dx*u-x,e.z+e.dz*u-z)<.5)top=max(top??0,min(way.top,way.up[0]+slope(way)*(at+u),way.up[1]+slope(way)*(long(way)-at-u)))
       at+=e.l
     }
   }
   return top
 }
 // Stairs with landings. Their layers only say which of them lies above which: a short deck that
 // crosses no street is as high as its stairs make it, between the ground and the bridge above.
 const landings=new Set(decks.filter(way=>way.up&&way.foot&&(way.long??=long(way))<LANDING&&!meetings(way,o=>o.wheels||o.rail).length))
 for(const way of landings)if(!ways.some(o=>o.steps&&ends(o).some(q=>ends(way).includes(q))))landings.delete(way)
 if(landings.size){
   // All that is level is one node, and the flights lead from one to another.
   const flights=ways.filter(way=>way.steps),level=new Map(),of=q=>{while(level.has(q))q=level.get(q);return q}
   for(const way of landings){const [a,b]=ends(way).map(of);if(a!==b)level.set(a,b)}
   const nodes=new Map(),node=q=>{const k=of(q);if(!nodes.has(k))nodes.set(k,{ends:new Set(),links:[],lands:[]});const p=nodes.get(k);p.ends.add(q);return p}
   for(const way of landings){node(ends(way)[1]);node(ends(way)[0]).lands.push(way)}
   for(const way of flights){const [a,b]=ends(way).map(node),l=max(.5,long(way));a.links.push([b,l]);b.links.push([a,l])}
   const others=new Set(decks.filter(way=>way.up&&!landings.has(way)).flatMap(ends))
   for(const p of nodes.values())for(const q of p.ends)p.fixed??=ground.has(q)?0:others.has(q)?heights.get(q)??0:deckAt(q)
   for(const first of nodes.values())if(first.lands.length&&!first.done){
     const all=[first];first.done=true
     for(const p of all)for(const [o] of p.links)if(!o.done){o.done=true;all.push(o)}
     // Nothing up there that anybody knows: half a storey for each of them.
     const order=p=>min(...p.lands.map(way=>way.layer||0)),layers=[...new Set(all.filter(p=>p.lands.length).map(order))].sort((a,b)=>a-b)
     if(!all.some(p=>p.fixed>.3))for(const p of all)if(p.lands.length)p.fixed=.5*LEVEL*(layers.indexOf(order(p))+1)
     for(const p of all)p.h=p.fixed??0
     for(let i=0;i<400;i++)for(const p of all)if(p.fixed===undefined&&p.links.length){let sum=0,much=0;for(const [o,l] of p.links){sum+=o.h/l;much+=1/l}p.h=sum/much}
     for(const p of all)for(const way of p.lands){way.up=[p.h,p.h];way.top=p.h;for(const q of ends(way))heights.set(q,p.h)}
   }
 }
 // The highest rails first, each as far down as it gets from there.
 const high=new Map()
 for(const way of decks)if(way.rail&&way.up)ends(way).forEach((q,i)=>{if(banks.has(q))high.set(q,max(way.up[i],high.get(q)??0))})
 for(const todo=new Set(high.keys());todo.size;){
   const q=[...todo].reduce((a,b)=>high.get(b)>high.get(a)?b:a)
   todo.delete(q)
   for(const way of banks.get(q)){
     const n=ends(way).find(n=>n!==q)??q,v=level.has(n)?0:high.get(q)-BANK*long(way)
     if(v>(high.get(n)??0)){high.set(n,v);todo.add(n)}
   }
 }
 for(const way of new Set([...banks.values()].flat())){
   const up=ends(way).map(q=>high.get(q)??0)
   if(max(...up)>.3){way.up=up;way.top=max(...up);way.bank=true}
 }
 for(const way of ways)if(way.steps){
   const up=ends(way).map(q=>ground.has(q)?0:heights.get(q)??deckAt(q)??0)
   if(max(...up)>.3){way.up=up;way.top=max(...up)}
 }
 return ways.flatMap(way=>pieces.get(way)?.some(p=>p.bank)?pieces.get(way):[way])
}
// Over a valley a bridge leads from bank to bank like a string pulled tight over the land.
// `lines` are the bridges that raise() left on the ground, in pieces. bank(x,z,n): how high
// the land is where n of them end, undefined where that is no bank. land(x,z): how high it
// is below. Returns every piece as {line, up, station}, up: the height at each corner of the
// line, which has new ones where the bridge bends down, station: how far along the whole
// bridge its two ends lie. null: no bank of its bridge is known.
export function spans(lines,bank,land){
 const nodes=new Map()
 const node=(x,z)=>{const k=x+','+z;if(!nodes.has(k))nodes.set(k,{x,z,links:[]});return nodes.get(k)}
 const pieces=lines.map(line=>{
   const a=node(line[0],line[1]),b=node(line.at(-2),line.at(-1)),l=max(.1,long({line})),piece={line,a,b,l}
   a.links.push(piece);if(b!==a)b.links.push(piece)
   return piece
 })
 const far=(p,q)=>p.a===q?p.b:p.a,open=[]
 for(const q of nodes.values()){
   q.h=bank(q.x,q.z,q.links.length)
   if(q.h===undefined)open.push(q)
 }
 // At first the nearer a bank along the bridges, the more it counts.
 const heights=open.map(q=>{
   const away=new Map([[q,0]]),todo=new Set([q])
   let sum=0,all=0
   while(todo.size){
     const p=[...todo].reduce((a,b)=>away.get(b)<away.get(a)?b:a),d=away.get(p)
     todo.delete(p)
     if(p.h!==undefined){sum+=p.h/d;all+=1/d;continue}
     for(const s of p.links){const o=far(s,p);if(d+s.l<(away.get(o)??Infinity)){away.set(o,d+s.l);todo.add(o)}}
   }
   return all?sum/all:null
 })
 open.forEach((q,i)=>{q.h=heights[i];q.inner=q.links.length===2})
 // Then every one lies where its neighbours hold it, as a net of strings would.
 const held=open.filter(q=>q.h!==null)
 for(let i=0,most=1;i<500&&most>.0005;i++){
   most=0
   for(const q of held){
     let sum=0,all=0
     for(const p of q.links){const o=far(p,q);if(o!==q){sum+=o.h/p.l;all+=1/p.l}}
     const h=all?sum/all:q.h
     most=max(most,abs(h-q.h));q.h=h
   }
 }
 // One string from a bank, a fork or an end to the next.
 for(const from of nodes.values())if(!from.inner&&from.h!=null)for(const first of from.links){
   if(first.up)continue
   const chain=[]
   let q=from,s=first,run=0
   for(;;){
     const back=s.a!==q
     chain.push({s,back,run});run+=s.l;q=far(s,q);s.up=[]
     if(!q.inner)break
     s=q.links.find(o=>o!==s)
     if(!s||s.up)break
   }
   const points=[[0,from.h]]
   for(const {s,back,run} of chain)for(const [d,x,z] of along(s.line))points.push([run+(back?s.l-d:d),land(x,z)])
   points.push([run,q.h])
   const string=taut(points.filter(p=>p[0]>=0&&p[0]<=run))
   for(const {s,back,run} of chain){
     const at=d=>{const v=run+(back?s.l-d:d);let i=1;while(i<string.length-1&&string[i][0]<v)i++;const [[a,b],[c,e]]=[string[i-1],string[i]];return b+(e-b)*min(1,max(0,(v-a)/max(1e-6,c-a)))}
     const bends=string.slice(1,-1).map(p=>back?run+s.l-p[0]:p[0]-run).filter(d=>d>1&&d<s.l-1)
     s.line=bends.length?bent(s.line,bends):s.line
     s.station=back?[run+s.l,run]:[run,run+s.l]
     let d=0
     for(let i=0;i<s.line.length;i+=2){if(i)d+=hypot(s.line[i]-s.line[i-2],s.line[i+1]-s.line[i-1]);s.up.push(at(d))}
   }
 }
 return pieces.map(p=>p.up?.length?{line:p.line,up:p.up,station:p.station}:null)
}
// Points every few metres of a line, with their distance from its start.
function along(line){
 const out=[]
 let run=0
 for(const e of segments(line)){
   const n=Math.ceil(e.l/4)
   for(let i=0;i<=n;i++)out.push([run+e.l*i/n,e.x+e.dx*e.l*i/n,e.z+e.dz*e.l*i/n])
   run+=e.l
 }
 return out
}
// The string over points [distance, height] from the first to the last.
function taut(points){
 const first=points[0],last=points.at(-1),out=[first]
 for(const p of [...points.slice(1,-1).filter(p=>p[0]>first[0]+1&&p[0]<last[0]-1).sort((a,b)=>a[0]-b[0]),last]){
   // A bend of a few centimetres is none.
   while(out.length>1){const [a,b]=out.slice(-2);if(b[1]>a[1]+(p[1]-a[1])*(b[0]-a[0])/(p[0]-a[0])+.03)break;out.pop()}
   out.push(p)
 }
 return out
}
// The line with more corners, at these distances from its start.
function bent(line,at){
 const cuts=[...at].sort((a,b)=>a-b),out=line.slice(0,2)
 let from=0
 for(let i=2;i<line.length;i+=2){
   const [x,z,X,Z]=line.slice(i-2,i+2),l=hypot(X-x,Z-z)
   for(;cuts[0]<from+l;){const t=(cuts.shift()-from)/l;if(t>.001&&t<.999)out.push(x+(X-x)*t,z+(Z-z)*t)}
   out.push(X,Z);from+=l
 }
 return out
}
// The rails that may lie on a bank, by their ends, and the ends that stay on the
// ground: where a street crosses them, and those of a piece that is too short to
// come down before it.
function beside(ways,crossings){
 const level=new Set(),pieces=new Map(),flat=new Set(),banks=new Map()
 for(const way of ways)if(way.rail&&!way.bridge&&!(way.layer>0)){
   const at=crossings(way),lines=at.length?cutAt(way.line,at):[]
   for(const line of lines.slice(1))level.add(line[0]+','+line[1])
   pieces.set(way,lines.length>1?lines.map(line=>({...way,line})):[way])
 }
 const rails=[...pieces.values()].flat()
 for(let more=true;more;){
   more=false
   for(const way of rails)if(!flat.has(way)&&long(way)<10*LEVEL&&ends(way).some(q=>level.has(q))){
     flat.add(way);more=true
     for(const q of ends(way))level.add(q)
   }
 }
 for(const way of rails)if(!flat.has(way))for(const q of ends(way))put(banks,q,way)
 return {banks,level,pieces}
}
// A line in pieces, cut at these distances from its start. Its own corners stay
// as they are: ways find each other by them.
function cutAt(line,at){
 const out=[line.slice(0,2)],cuts=[...new Set(at)].sort((a,b)=>a-b)
 let from=0
 for(let i=2;i<line.length;i+=2){
   const [x,z,X,Z]=line.slice(i-2,i+2),l=hypot(X-x,Z-z)
   for(;cuts[0]<from+l;){
     const t=(cuts.shift()-from)/l,q=[x+(X-x)*t,z+(Z-z)*t]
     out.at(-1).push(...q);out.push(q)
   }
   out.at(-1).push(X,Z)
   from+=l
 }
 return out
}
function segments(p){
 const out=[]
 for(let i=2;i<p.length;i+=2){
   const x=p[i-2],z=p[i-1],l=hypot(p[i]-x,p[i+1]-z)
   if(l>.01)out.push({x,z,dx:(p[i]-x)/l,dz:(p[i+1]-z)/l,l})
 }
 return out
}
