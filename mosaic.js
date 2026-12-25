// Vector tiles cut the map into squares and give each one a margin of what lies
// beyond it. Here the squares come together again: everything once, an outline
// whole wherever its tiles are at hand, a line from end to end. Places are
// counted in units of the tile grid of the whole Earth. So they are the same
// whichever tile or extract something was read from.
//
// `tiles` is a list of [tile, column, row]. `pick(properties)` returns what to
// keep of a feature, or nothing. Pieces join where they kept the same.
import {features} from './mapdata.js?v=21db25e10399'
import {put,boundsOf as box} from './cells.js?v=21db25e10399'
const {abs,min,max,floor,hypot,atan2,PI}=Math
export const unit=4096
// The margin of a tile, and how far apart two halves of one point can lie
// after each tile has rounded its own.
const margin=64,near=3

export const extent=p=>{let a=0;for(let i=p.length-2,j=0;j<p.length;i=j,j+=2)a+=p[i]*p[j+1]-p[j]*p[i+1];return a/2}
function holds(rings,x,y){
 let yes=false
 for(const p of rings)for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)
   if((p[i+1]>y)!==(p[j+1]>y)&&x<(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])+p[i])yes=!yes
 return yes
}
// A point well inside: the middle of the widest stretch of a row across.
export function heart(rings){
 const [,y0,,y1]=box(rings[0])
 let best=null
 for(const k of [.5,.31,.73]){
   const y=y0+(y1-y0)*k+.0137,at=[]
   for(const p of rings)for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)
     if((p[i+1]>y)!==(p[j+1]>y))at.push((p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])+p[i])
   at.sort((a,b)=>a-b)
   for(let i=1;i<at.length;i+=2)if(!best||at[i]-at[i-1]>best[2])best=[(at[i]+at[i-1])/2,y,at[i]-at[i-1]]
 }
 return best??[rings[0][0],rings[0][1],0]
}
function lineOf(points,k,i,j,closed){
 const p=[]
 for(const q of points){
   const x=q.x*k+i*unit,y=q.y*k+j*unit
   if(x!==p.at(-2)||y!==p.at(-1))p.push(x,y)
 }
 if(closed&&p.length>2&&p[0]===p.at(-2)&&p[1]===p.at(-1))p.splice(-2)
 return p
}
function* kept(tiles,layer,type,pick){
 for(const [tile,i,j] of tiles)for(const f of features(tile,layer)){
   if(f.type!==type)continue
   const what=pick(f.properties)
   if(what)yield [f,what,JSON.stringify(what),i,j,unit/f.extent]
 }
}

// Sutherland and Hodgman against the square of a tile.
function clip(p,x0,y0){
 for(const [axis,limit,sign] of [[0,x0,1],[0,x0+unit,-1],[1,y0,1],[1,y0+unit,-1]]){
   const out=[]
   for(let a=p.length-2,b=0;b<p.length;a=b,b+=2){
     const da=sign*(p[a+axis]-limit),db=sign*(p[b+axis]-limit)
     if((da>=0)!==(db>=0)){
       const t=da/(da-db),q=[p[a]+(p[b]-p[a])*t,p[a+1]+(p[b+1]-p[a+1])*t]
       q[axis]=limit;out.push(q[0],q[1])
     }
     if(db>=0)out.push(p[b],p[b+1])
   }
   p=out
 }
 return p
}
// Pieces that end at the same border grow together there: what one of them has
// along the border the other has as well, the other way round, and both go. The
// rest is linked into rings again.
function grown(rings){
 const borders=new Map(),edges=[]
 const border=(axis,at)=>{const k=axis+':'+at;if(!borders.has(k))borders.set(k,{at,axis,runs:[],ends:new Set()});return borders.get(k)}
 const ends=(x,y)=>{if(x%unit===0)border(0,x).ends.add(y);if(y%unit===0)border(1,y).ends.add(x)}
 for(const p of rings)for(let a=p.length-2,b=0;b<p.length;a=b,b+=2){
   const x=p[a],y=p[a+1],X=p[b],Y=p[b+1]
   if(x===X&&y===Y)continue
   ends(x,y);ends(X,Y)
   if(x===X&&x%unit===0)border(0,x).runs.push([y,Y])
   else if(y===Y&&y%unit===0)border(1,y).runs.push([x,X])
   else edges.push([x,y,X,Y])
 }
 // Two tiles round the same crossing of a border each in its own way.
 for(const line of borders.values()){
   const sorted=[...line.ends].sort((a,b)=>a-b),same=line.same=new Map()
   for(let i=0;i<sorted.length;){
     let j=i
     while(j<sorted.length&&sorted[j]-sorted[i]<=near)j++
     const group=sorted.slice(i,j),corner=group.find(v=>v%unit===0),middle=corner??group.reduce((a,b)=>a+b)/group.length
     for(const v of group)same.set(v,middle)
     i=j
   }
 }
 const moved=(x,y)=>[y%unit===0?border(1,y).same.get(x):x,x%unit===0?border(0,x).same.get(y):y]
 for(const e of edges){[e[0],e[1]]=moved(e[0],e[1]);[e[2],e[3]]=moved(e[2],e[3])}
 for(const {at,axis,runs,same} of borders.values()){
   const sum=new Map(),add=(v,n)=>sum.set(v,(sum.get(v)??0)+n)
   for(const [a,b] of runs){add(same.get(a),1);add(same.get(b),-1)}
   const stops=[...sum.keys()].sort((a,b)=>a-b)
   let level=0
   for(let i=0;i+1<stops.length;i++){
     level+=sum.get(stops[i])
     if(!level)continue
     // Two outlines can lie over each other. Each keeps its own edge.
     const [a,b]=level>0?[stops[i],stops[i+1]]:[stops[i+1],stops[i]]
     for(let n=abs(level);n;n--)edges.push(axis?[a,at,b,at]:[at,a,at,b])
   }
 }
 const from=new Map(),out=[]
 for(const e of edges)if(e[0]!==e[2]||e[1]!==e[3])put(from,e[0]+','+e[1],e)
 for(const first of edges){
   if(first.used||first[0]===first[2]&&first[1]===first[3])continue
   const p=[]
   let e=first,closed=false
   while(e&&!closed){
     e.used=true;p.push(e[0],e[1])
     // The sharpest way round to the right keeps two outlines apart that touch
     // in a point. The way straight back comes last.
     const back=atan2(e[1]-e[3],e[0]-e[2])
     let next=null,least=Infinity
     for(const o of from.get(e[2]+','+e[3])??[])if(!o.used||o===first){
       let turn=(back-atan2(o[3]-o[1],o[2]-o[0]))%(2*PI)
       if(turn<.03)turn+=2*PI
       if(turn<least){least=turn;next=o}
     }
     closed=next===first;e=next
   }
   // Where an edge went on across the border nothing is left of the cut.
   for(let i=0;i<p.length&&p.length>6;){
     const a=(i+p.length-2)%p.length,b=(i+2)%p.length,x=p[b]-p[a],y=p[b+1]-p[a+1]
     if((p[i]%unit===0||p[i+1]%unit===0)&&abs((p[i]-p[a])*y-(p[i+1]-p[a+1])*x)<1.2*hypot(x,y)&&(p[i]-p[a])*x+(p[i+1]-p[a+1])*y>0)p.splice(i,2);else i+=2
   }
   if(p.length>5)out.push(p)
 }
 return shapesOf(out)
}
// Outer rings run with the sun on a map that has north on top, holes against
// it. A hole belongs to the smallest outline around it.
function shapesOf(rings){
 const outer=rings.filter(p=>extent(p)>0).map(p=>[p]),size=new Map(outer.map(s=>[s,extent(s[0])]))
 for(const h of rings)if(extent(h)<0){
   const [x,y]=heart([h])
   let best=null
   for(const s of outer)if(size.get(s)>-extent(h)&&holds([s[0]],x,y)&&(!best||size.get(s)<size.get(best)))best=s
   best?.push(h)
 }
 return outer
}

// All outlines of a layer: [{what, rings: [outer, ...holes]}].
export function outlines(tiles,layer,pick){
 const out=[],over=new Map(),cut=new Map()
 for(const [f,what,key,i,j,k] of kept(tiles,layer,3,pick)){
   const x0=i*unit,y0=j*unit
   let sign=0,shape=null
   const shapes=[]
   // One feature can hold a hundred houses that have the same height.
   for(const points of f.loadGeometry()){
     const p=lineOf(points,k,i,j,true),a=p.length>5?extent(p):0
     if(!a)continue
     sign||=a
     if(a>0===sign>0)shapes.push(shape=[p]);else shape.push(p)
   }
   for(const rings of shapes){
     if(sign<0)for(const [n,p] of rings.entries()){const r=[];for(let q=p.length-2;q>=0;q-=2)r.push(p[q],p[q+1]);rings[n]=r}
     const [x,y,X,Y]=box(rings[0])
     if(x>x0-margin&&y>y0-margin&&X<x0+unit+margin&&Y<y0+unit+margin){
       // Both neighbours have it whole. It belongs where its middle lies.
       if(floor((x+X)/2/unit)!==i||floor((y+Y)/2/unit)!==j)continue
       const q={what,rings}
       out.push(q)
       if(x<x0||y<y0||X>x0+unit||Y>y0+unit)put(over,key,q)
     }else if(X>x0&&Y>y0&&x<x0+unit&&y<y0+unit){
       const pieces=rings.map(p=>clip(p,x0,y0)).filter(p=>p.length>5&&extent(p))
       if(pieces.length)put(cut,key,{what,pieces,x0,y0})
     }
   }
 }
 for(const [key,list] of cut){
   // What a neighbour has whole needs no pieces.
   const left=list.filter(({pieces,x0,y0})=>{
     const mine=box(pieces[0])
     return !over.get(key)?.some(q=>{
       const p=clip(q.rings[0],x0,y0),b=p.length>5&&box(p)
       return b&&mine.every((v,i)=>abs(v-b[i])<2)
     })
   })
   for(const rings of grown(left.flatMap(q=>q.pieces)))out.push({what:list[0].what,rings})
 }
 return out
}

// All lines of a layer: [{what, line}]. Only the cuts of the tiles are mended:
// what else keeps two lines apart that meet is up to whoever asks. A line with
// `one` in what was kept leads one way, any other can be turned round.
export function courses(tiles,layer,pick){
 const all=[],borders=new Map(),out=[]
 for(const [f,what,key,i,j,k] of kept(tiles,layer,2,pick))for(const points of f.loadGeometry())
   for(const line of within(lineOf(points,k,i,j,false),i*unit,j*unit)){
     const q={what,line,mates:[]}
     all.push(q)
     for(const end of [0,1])for(const axis of [0,1]){
       const n=end?line.length-2:0,at=line[n+axis],next=line[(end?n-2:2)+axis]
       if(at%unit===0&&next!==at)put(borders,[key,axis,at].join(),{q,end,axis,at,v:line[n+1-axis],after:next>at})
     }
   }
 for(const list of borders.values())for(const a of list)if(!a.after&&!a.q.mates[a.end]){
   let best=null
   for(const b of list)if(b.after&&!b.q.mates[b.end]&&(b.end!==a.end||!a.q.what.one)&&abs(b.v-a.v)<=near&&(!best||abs(b.v-a.v)<abs(best.v-a.v)))best=b
   if(best){a.q.mates[a.end]=best;best.q.mates[best.end]=a}
 }
 for(const first of all){
   if(first.used)continue
   // Back to where it begins, then all the way along.
   let q=first,end=0
   for(let m=q.mates[0];m&&m.q!==first;m=q.mates[end]){q=m.q;end=1-m.end}
   const begin=q
   let line=null
   while(!q.used){
     q.used=true
     const p=end?turned(q.line):q.line,n=line?.length-2
     if(line){
       // Both tiles have rounded the place where the halves meet. Where the
       // line goes straight on nothing is left of it.
       const m=[(line[n]+p[0])/2,(line[n+1]+p[1])/2],x=p[2]-line[n-2],y=p[3]-line[n-1]
       line.length=n
       if(abs((m[0]-line[n-2])*y-(m[1]-line[n-1])*x)>=1.2*hypot(x,y))line.push(...m)
       line.push(...p.slice(2))
     }else line=p.slice()
     const m=q.mates[1-end]
     if(!m)break
     if(m.q===begin)line.splice(-2,2,line[0],line[1])
     q=m.q;end=m.end
   }
   out.push({what:first.what,line})
 }
 return out
}
const turned=p=>{const q=[];for(let i=p.length-2;i>=0;i-=2)q.push(p[i],p[i+1]);return q}
// The pieces of a line inside the square of a tile.
function within(p,x0,y0){
 const out=[]
 let piece=null
 for(let i=2;i<p.length;i+=2){
   const a=[p[i-2],p[i-1]],b=[p[i],p[i+1]]
   let t=0,u=1
   for(const axis of [0,1]){
     const low=axis?y0:x0,d=b[axis]-a[axis]
     // What runs along a border belongs to the square after it.
     if(!d&&(a[axis]<low||a[axis]>=low+unit))u=-1
     else if(d){const v=(low-a[axis])/d,w=(low+unit-a[axis])/d;t=max(t,min(v,w));u=min(u,max(v,w))}
   }
   if(t>=u){piece=null;continue}
   const at=v=>v<=0?a:v>=1?b:[0,1].map(axis=>{
     const q=a[axis]+(b[axis]-a[axis])*v,low=axis?y0:x0
     return abs(q-low)<1e-6?low:abs(q-low-unit)<1e-6?low+unit:q
   })
   if(!piece)out.push(piece=[...at(t)])
   piece.push(...at(u))
   if(u<1)piece=null
 }
 return out.filter(q=>q.length>3)
}

export function points(tiles,layer,pick){
 const out=[]
 for(const [f,what,,i,j,k] of kept(tiles,layer,1,pick))for(const [q] of f.loadGeometry()){
   const x=q.x*k,y=q.y*k
   if(x>=0&&y>=0&&x<unit&&y<unit)out.push({what,x:x+i*unit,y:y+j*unit})
 }
 return out
}
