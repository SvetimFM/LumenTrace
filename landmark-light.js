// How famous buildings are lit at night, as it is done where they stand. Those that
// stay dark have no row: nobody lights the Taj Mahal, Stonehenge or Machu Picchu.
//
// Floodlights stand on roofs and lawns far away. Here lamps without a housing hang a few
// metres off the walls: they give a wall the same light, and no lamp has to shine farther
// than the 25 m that the kernels allow (dist/practical.js). light() finds their places from
// the building as it is drawn from afar.
//   wash  [from,to] heights that are lit from outside
//   where a part of it: the towers of a bridge, not its cables
//   core  [from,to] heights with lamps along the middle, for towers lit from within
//   at    single places [u,y,v]
//   lux   on the wall next to a lamp, k kelvin, or rgb for coloured light
import {glowOf,luxPerUnit} from './practical.js?v=e4181a4310c5'
import {extents} from './solids.js?v=e4181a4310c5'
const {abs,atan2,ceil,cos,floor,hypot,max,min,round,sin,PI}=Math
const RADIUS=.6,MOST=140
const white=4000
const lit={
 // 336 sodium lamps shine up from inside of the girders.
 'eiffel-tower':[{wash:[0,300],lux:90,k:2150,off:9,gap:26},{core:[60,300],lux:260,k:2150,gap:20}],
 'arc-de-triomphe':[{wash:[0,50],lux:130,k:2700},{at:[[0,14,0],[0,14,-7],[0,14,7]],lux:120,k:2700}],
 'notre-dame-de-paris':[{wash:[0,69],lux:70,k:2900}],
 // The pyramid is lit from below and shines through its glass.
 'louvre-pyramid':[{at:[[-8,3,-8],[8,3,-8],[-8,3,8],[8,3,8],[0,9,0]],lux:220,k:2900}],
 'elizabeth-tower':[{wash:[0,96],lux:110,k:3300,off:8}],
 'tower-bridge':[{wash:[8,65],lux:90,k:4300,gap:20}],
 'st-pauls-cathedral':[{wash:[20,111],lux:75,k:3300,gap:22}],
 'london-eye':[{wash:[20,135],lux:60,rgb:[2.2,.35,1.5],gap:24,off:8}],
 'the-shard':[{core:[250,300],lux:200,k:white,gap:14}],
 'empire-state-building':[{wash:[270,440],lux:170,k:white,off:9}],
 'chrysler-building':[{wash:[225,319],lux:120,k:white,off:9}],
 'one-world-trade-center':[{wash:[417,541],lux:200,k:5200,off:7}],
 'statue-of-liberty':[{wash:[0,93],lux:110,k:3900}],
 'brooklyn-bridge':[{wash:[0,84],lux:60,k:3000,gap:20,where:u=>abs(abs(u)-243)<40}],
 'flatiron-building':[{wash:[60,87],lux:40,k:3000}],
 'space-needle':[{wash:[0,184],lux:80,k:white,gap:24}],
 'willis-tower':[{wash:[442,527],lux:150,k:5200,off:7}],
 'gateway-arch':[{wash:[0,192],lux:60,k:white,gap:24}],
 'golden-gate-bridge':[{wash:[0,227],lux:60,k:2200,gap:24,where:u=>abs(abs(u)-640)<40}],
 'transamerica-pyramid':[{wash:[200,260],lux:120,k:white,off:8}],
 'cn-tower':[{wash:[0,553],lux:70,rgb:[2.9,.5,.4],off:10,gap:28}],
 'christ-the-redeemer':[{wash:[0,38],lux:170,k:4300,off:9}],
 // From October to July its light is orange, in summer it is white.
 'tokyo-tower':[{wash:[0,333],lux:80,k:2100,off:9,gap:26},{core:[50,250],lux:240,k:2100,gap:20}],
 'tokyo-skytree':[{wash:[0,634],lux:60,rgb:[.62,1.02,1.9],gap:32,off:11}],
 'himeji-castle':[{wash:[0,60],lux:90,k:3900,gap:22}],
 'itsukushima-torii':[{wash:[0,17],lux:130,k:2700,off:8,gap:14}],
 'st-marks-basilica':[{wash:[0,43],lux:55,k:2700,gap:22}],
 'st-marks-campanile':[{wash:[0,99],lux:70,k:2700,off:9}],
 'rialto-bridge':[{wash:[0,20],lux:70,k:2700,off:9}],
 'colosseum':[{wash:[0,49],lux:70,k:2400,gap:24}],
 'pantheon':[{wash:[0,44],lux:50,k:2700,gap:24}],
 'leaning-tower-of-pisa':[{wash:[0,57],lux:100,k:3000}],
 'hagia-sophia':[{wash:[0,75],lux:65,k:2700,gap:24}],
 'blue-mosque':[{wash:[0,64],lux:65,k:3000,gap:24}],
 'st-basils-cathedral':[{wash:[0,62],lux:110,k:3400}],
 'atomium':[{wash:[0,102],lux:40,k:5200,gap:24}],
 'berlin-tv-tower':[{wash:[0,250],lux:60,k:white,gap:26}],
 'birds-nest-stadium':[{at:[[-120,20,0],[120,20,0],[0,20,-135],[0,20,135],[-85,20,95],[85,20,95],[-85,20,-95],[85,20,-95]],lux:260,rgb:[3.6,.32,.2],off:14},{wash:[0,69],lux:35,k:3000,gap:30}],
 'temple-of-heaven':[{wash:[7,38],lux:80,k:2700}],
 'oriental-pearl-tower':[{wash:[0,350],lux:110,rgb:[2.3,.4,1.7],gap:28}],
 'canton-tower':[{core:[10,440],lux:320,rgb:[1.9,.35,3.1],gap:18},{wash:[440,600],lux:70,rgb:[2.6,.45,.8],off:9}],
 'jin-mao-tower':[{wash:[300,421],lux:90,k:3300}],
 'shanghai-world-financial-center':[{wash:[440,492],lux:90,k:5200}],
 'shanghai-tower':[{wash:[560,632],lux:100,k:5200}],
 'bank-of-china-tower':[{wash:[305,367],lux:90,k:5200}],
 'taipei-101':[{wash:[390,508],lux:120,rgb:[1.25,1.0,.45]}],
 'petronas-towers':[{wash:[0,452],lux:85,k:5200,gap:32}],
 'marina-bay-sands':[{wash:[185,207],lux:60,k:3300,gap:30}],
 'burj-khalifa':[{wash:[585,828],lux:70,k:white,gap:28}],
 'burj-al-arab':[{wash:[0,321],lux:80,k:5200,gap:32}],
 'sydney-opera-house':[{wash:[0,67],lux:75,k:3900,gap:24}],
 'sydney-harbour-bridge':[{wash:[0,89],lux:70,k:3000,gap:28,where:u=>abs(u)>240&&abs(u)<290},
  // Along the arch, half way between its two chords.
  {at:[-30,30].flatMap(v=>Array.from({length:20},(_,i)=>{const u=24*(i-9.5);return [u,43+82*(1-(u/251.5)**2),v]})),lux:120,k:3000}],
 'great-sphinx-of-giza':[{wash:[0,20],lux:70,k:2400,gap:22}],
 'great-pyramid-of-giza':[{wash:[0,60],lux:35,k:2400,gap:30,off:12}],
 'pyramid-of-khafre':[{wash:[0,60],lux:35,k:2400,gap:30,off:12}],
 'pyramid-of-menkaure':[{wash:[0,40],lux:35,k:2400,gap:30,off:12}],
 'dome-of-the-rock':[{wash:[0,35],lux:75,k:3000,gap:20}],
 'sacre-coeur':[{wash:[0,90],lux:80,k:white,gap:22}],
 'st-peters-basilica':[{wash:[0,137],lux:60,k:3000,gap:30}],
 'florence-cathedral':[{wash:[0,117],lux:60,k:2900,gap:30}],
 'azadi-tower':[{wash:[0,45],lux:90,k:white,gap:22}],
 'brandenburg-gate':[{wash:[0,26],lux:90,k:3000}],
 'buckingham-palace':[{wash:[0,26],lux:55,k:3000,gap:24}],
 'cologne-cathedral':[{wash:[0,157],lux:60,k:3500,gap:30}],
 'lincoln-memorial':[{wash:[0,31],lux:90,k:3500}],
 'milan-cathedral':[{wash:[0,109],lux:75,k:3500,gap:28}],
 'parthenon':[{wash:[0,18],lux:80,k:3300}],
 'sagrada-familia':[{wash:[0,173],lux:55,k:3300,gap:30}],
 'shwedagon-pagoda':[{wash:[0,112],lux:130,k:2700,gap:28}],
 'trevi-fountain':[{wash:[0,27],lux:90,k:3300}],
 'us-capitol':[{wash:[0,88],lux:90,k:3900,gap:28}],
 'washington-monument':[{wash:[0,170],lux:100,k:3900,gap:22}],
 'wat-arun':[{wash:[0,82],lux:100,k:2900,gap:24}],
 'white-house':[{wash:[5,21],lux:80,k:3500,gap:24}],
 'potala-palace':[{wash:[0,120],lux:60,k:3900,gap:34}],
 'tiananmen':[{wash:[0,36],lux:80,k:3000,gap:22}],
 'abu-simbel':[{wash:[0,30],lux:70,k:2700,gap:20}],
 'angel-of-independence':[{wash:[0,49],lux:110,k:3300,off:8}],
 'belem-tower':[{wash:[0,35],lux:90,k:3000,gap:20}],
 'brasilia-cathedral':[{at:[[-10,6,0],[10,6,0],[0,6,10],[0,6,-10],[0,18,0]],lux:200,k:4300}],
 'gateway-of-india':[{wash:[0,26],lux:80,k:2900,gap:20}],
 'golden-temple':[{wash:[0,26],lux:130,k:2700}],
 'hassan-ii-mosque':[{wash:[0,200],lux:80,k:3500,gap:30}],
 'hungarian-parliament':[{wash:[0,96],lux:90,k:2700,gap:32}],
 'india-gate':[{wash:[0,42],lux:90,k:3000,gap:20}],
 'lotus-temple':[{wash:[7,18],lux:60,k:4300,gap:22},{wash:[18,41],lux:70,k:4300,gap:20}],
 'merlion':[{wash:[0,9],lux:130,k:4300,off:7,gap:10}],
 // The abbey over its rock, and the ramparts by the sea.
 'mont-saint-michel':[{wash:[77,157],lux:60,k:2900,gap:30},{at:Array.from({length:20},(_,i)=>{const a=(i*8.5-60)*PI/180;return [154*sin(a),7,146*cos(a)]}),lux:70,k:2700}],
 'motherland-calls':[{wash:[0,85],lux:100,k:4300,gap:22}],
 'mount-rushmore':[{wash:[18,55],lux:60,k:4300,off:12,gap:22,where:(u,v)=>v>0}],
 'nelsons-column':[{wash:[0,52],lux:70,k:3500,off:8}],
 'neuschwanstein':[{wash:[0,65],lux:70,k:3300,gap:28}],
 'obelisco-de-buenos-aires':[{wash:[0,67],lux:110,k:4300,off:8}],
 'palace-of-westminster':[{wash:[0,98],lux:80,k:2900,gap:34}],
 'pont-du-gard':[{wash:[0,48],lux:45,k:3000,gap:30}],
 'qutb-minar':[{wash:[0,73],lux:90,k:2900,off:9}],
 'reichstag':[{wash:[0,40],lux:70,k:3300,gap:28},{at:[[0,30,0]],lux:220,k:3900}],
 'st-stephens-cathedral':[{wash:[0,136],lux:70,k:3000,gap:28}],
 'westminster-abbey':[{wash:[0,69],lux:70,k:3000,gap:28}],
}
export const isLit=id=>!!lit[id]
export const washes=id=>lit[id]??[]
// The cells of CELL metres that a building fills between two heights.
const CELL=4
function filled(solids,y0,y1){
 const cells=new Set(),put=(u,y,v)=>{if(y>=y0&&y<=y1)cells.add(floor(u/CELL)+','+floor(v/CELL))}
 for(const q of solids){
   if(q[3]===21){
     const [A,B,C]=[[q[0],q[1],q[2]],[q[4],q[5],q[6]],[q[8],q[12],q[13]]],n=min(40,ceil(max(...[[A,B],[B,C],[C,A]].map(([a,b])=>hypot(...a.map((v,i)=>v-b[i]))))/3)||1)
     if(max(A[1],B[1],C[1])<y0||min(A[1],B[1],C[1])>y1)continue
     for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++)put(...A.map((v,k)=>v+(B[k]-v)*i/n+(C[k]-v)*j/n))
     continue
   }
   const [w,h,l]=extents(q),s=q[3]===1?0:q[14]||0,c=s?q[15]:1,up=h*abs(c)+l*abs(s)
   if(q[1]+up<y0||q[1]-up>y1)continue
   // Its six sides. The inside of a thick solid adds nothing.
   const half=[w,h,l],n=half.map(v=>ceil(v/3))
   for(let e=0;e<3;e++){
     const f=(e+1)%3,g=(e+2)%3,p=[0,0,0]
     for(const side of n[e]>1?[-1,1]:[0])for(let i=-n[f];i<=n[f];i++)for(let j=-n[g];j<=n[g];j++){
       p[e]=side*half[e];p[f]=half[f]*i/n[f];p[g]=half[g]*j/n[g]
       const y=p[1]*c-p[2]*s,z=p[1]*s+p[2]*c
       put(q[0]+p[0]*q[7]+z*q[8],q[1]+y,q[2]-p[0]*q[8]+z*q[7])
     }
   }
 }
 return cells
}
// Places around a building between two heights, `off` metres from its walls and at least
// `gap` metres from one another.
function around(solids,[from,to],off,gap,where=()=>true){
 const spots=[],n=max(1,round((to-from)/gap)),step=(to-from)/n,wide=ceil(off/CELL)+1
 for(let t=0;t<n;t++){
   const y=from+(t+.5)*step,cells=filled(solids,y-step/2,y+step/2),near=new Map()
   for(const key of cells){
     const [a,b]=key.split(',').map(Number)
     for(let i=-wide;i<=wide;i++)for(let j=-wide;j<=wide;j++){
       const at=(a+i)+','+(b+j),d=CELL*hypot(i,j)
       if(d<(near.get(at)??1e9))near.set(at,d)
     }
   }
   const ring=[...near].filter(([,d])=>d>=off&&d<off+CELL).map(([key])=>key.split(',').map(v=>CELL*(+v+.5)))
   ring.sort((p,q)=>atan2(...p)-atan2(...q))
   for(const [u,v] of ring)if(where(u,v)&&!spots.some(q=>hypot(q[0]-u,q[1]-y,q[2]-v)<gap*.96))spots.push([u,y,v])
 }
 return spots
}
// The lamps of a building in its own frame: [u,y,v,radius,r,g,b].
export function light(id,solids){
 const out=[]
 for(const {wash,core,at,lux,k,rgb,off=10,gap=18,where} of washes(id)){
   const spots=at??(core?Array.from({length:floor((core[1]-core[0])/gap)+1},(_,i)=>[0,core[0]+i*gap,0]):around(solids,wash,off,gap,where))
   const colour=(rgb??glowOf(k)).map(v=>v*lux*(at||core?8:off)**2/(8*RADIUS*RADIUS*luxPerUnit))
   for(const p of spots)out.push([...p,RADIUS,...colour])
 }
 return out.length>MOST?out.filter((_,i)=>i%ceil(out.length/MOST)===0):out
}
