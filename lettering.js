// A centreline, single-weight drafting alphabet. Every pair is an (x,y)
// point on a 6 x 8 em grid. Spaces lift the pen between separate strokes.
// Apertures, reflections, shadows and picking see the same extruded solid.
import {structural,structureGeometry,structureRecipe} from './structure-geometry.js?v=1f299a82ae99'
import {isThing,thingPlan} from './catalogue.js?v=1f299a82ae99'
export const TEXT_FORM=4,TEXT_LIMIT=16
const outlines={
 A:'003860 1353', B:'00084857655404 5463615000', C:'6758180701105061',
 D:'00084867615000', E:'68080060 0444', F:'000868 0454', G:'67581807011050616434',
 H:'0008 6068 0464', I:'1858 3830 1050', J:'186861501001', K:'0008 0368 2460',
 L:'080060', M:'0008346860', N:'00086068', O:'105061675818070110',
 P:'00085867655404', Q:'105061675818070110 3260', R:'00085867655404 3460',
 S:'6758180705145261501001', T:'0868 3830', U:'080110506168',
 V:'083068', W:'0810345068', X:'0860 0068', Y:'083468 3430', Z:'08680060',
 0:'105061675818070110 1167',1:'163830 1050',2:'0718586765020060',3:'085867655424 5463615000',
 4:'580262 5850',5:'680805556461501001',6:'6758180701105061645505',7:'086820',
 8:'105061675818070110 0464',9:'0110506167581807051464',
 Б:'6808005061645505',Г:'000868',Д:'00016160 11285851',Ё:'66060060 0343 1818 5858',
 Ж:'080524446568 00244460 3830',З:'07185867655424 546361501001',
 И:'08006860',Й:'06006660 18274858',Л:'0011286860',П:'00086860',
 У:'083268 321000',Ф:'3830 052646656342220305',Ц:'08015158 516160',
 Ч:'0805146468 6460',Ш:'08006068 3830',Щ:'08015158 3831 516160',Ъ:'0828205061645525',
 Ы:'08004051543505 6860',Ь:'08005061645505',Э:'0718586761501001 2464',
 Ю:'0008 0424 305061675838272130',Я:'60681807051464 3400',
 Ґ:'00066668',Є:'6758180701105061 0444',Ї:'1656 3630 1050 1818 5858',
 '.':'3030',',':'3120',':':'3636 3232','-':'1454','+':'0464 3731','/':'0068',
 '!':'3833 3030','?':'07185867653433 3030','#':'0262 0666 1810 5850',
 '*':'0563 0365 3830','(':'48171340',')':'28575320','=':'0666 0262','_':'0060',
 '№':'00083038 4547676545 4363','«':'360430 663460','»':'063400 366430'
}
Object.assign(outlines,{
 А:outlines.A,В:outlines.B,Е:outlines.E,К:outlines.K,М:outlines.M,Н:outlines.H,
 О:outlines.O,Р:outlines.P,С:outlines.C,Т:outlines.T,Х:outlines.X,І:outlines.I
})
const glyphs=new Map()
for(const [letter,path] of Object.entries(outlines)){
 const strokes=[]
 for(const strip of path.split(' ')){
   for(let i=2;i<strip.length;i+=2)strokes.push([+strip[i-2],+strip[i-1],+strip[i],+strip[i+1]])
 }
 glyphs.set(letter,strokes)
}
// Signs of the map carry whole names. They have letters of their own that a
// text sculpture never had, so an old link still draws its question marks.
const extra=new Map([['&','601617283847460201104062'],["'",'3836'],['’','3836'],['·','3434'],['@','4454535242434464 6458280602104061'],['$','6758180705145261501001 3830'],['%','0860 0818 5060']].map(([c,path])=>
 [c,path.split(' ').flatMap(s=>Array.from({length:s.length/2-1},(_,i)=>[+s[2*i],+s[2*i+1],+s[2*i+2],+s[2*i+3]]))]))
const folds={ß:'SS',Æ:'AE',Œ:'OE',Ø:'O',Ł:'L',Đ:'D',İ:'I'}
export function signLabel(value,longest=24){
 const text=Array.from(value.normalize('NFC').toUpperCase().trim().replace(/\s+/g,' ')).map(c=>glyphs.has(c)||extra.has(c)||c===' '?c:folds[c]??c.normalize('NFD').replace(/[\u0300-\u036f]/g,'')).join('')
 return Array.from(text).filter(c=>c===' '||glyphs.has(c)||extra.has(c)).slice(0,longest).join('').trim()
}
const written=new Map()
export function inscription(text){
 const label=signLabel(text)
 if(!written.has(label)){
   if(written.size>=512)written.delete(written.keys().next().value)
   written.set(label,build(TEXT_FORM,label))
 }
 return written.get(label)
}
export function textLabel(value){
 if(typeof value!=='string')return 'LUMEN'
 const chars=Array.from(value.slice(0,128).normalize('NFC').toUpperCase().trim().replace(/\s+/g,' '))
 return chars.slice(0,TEXT_LIMIT).map(c=>c===' '||glyphs.has(c)?c:'?').join('')||'LUMEN'
}
const {PI,sin,cos,abs,min,max,atan2,hypot}=Math
const cache=new Map()
function build(form,label){
 const parts=[],half=[0,0,0]
 function box(x,y,z,w,h,l,pitch=0){
   // With a nonzero pitch the actor rotates its local depth axis into
   // the lettering plane, exchanging local X and Z for these sections.
   const d=abs(sin(pitch)),c=abs(cos(pitch))
   half[0]=max(half[0],abs(x)+(pitch?h*d+l*c:w))
   half[1]=max(half[1],abs(y)+h*c+l*d)
   half[2]=max(half[2],abs(z)+(pitch?w:l))
   parts.push([x,y,z,w,h,l,pitch])
 }
 function bar(x,y,X,Y,r,depth,end){
   const dx=X-x,dy=Y-y,u=(x+X)*.5,v=(y+Y)*.5
   if(Math.abs(dy)<1e-8)box(u,v,0,dx?abs(dx)*.5+end:r,r,depth)
   else if(Math.abs(dx)<1e-8)box(u,v,0,r,abs(dy)*.5+end,depth)
   else box(u,v,0,depth,r,hypot(dx,dy)*.5+end,-atan2(dy,dx))
 }
 if(form===TEXT_FORM){
   const advance=8.25,span=(label.length-1)*advance+6,scale=min(.2,9/(span+1.5))
   for(let j=0;j<label.length;j++){
     const origin=j*advance-span/2
     for(const [x,y,X,Y] of glyphs.get(label[j])||extra.get(label[j])||[])
       bar((origin+x)*scale,(y-4)*scale,(origin+X)*scale,(Y-4)*scale,.49*scale,.63*scale,.36*scale)
   }
 }else if(form===5||form===6){
   const radius=.875,y=form===5?.5:0,count=form===5?16:32
   const point=i=>[radius*cos(i*PI/16),y+radius*sin(i*PI/16)]
   for(let i=0;i<count;i++)bar(...point(i),...point(i+1),.12,.145,.013)
   if(form===5)for(const j of [-1,1])box(j*radius,-.5,0,.12,1,.145)
 }else if(form===7){
   for(const j of [-1,1]){
     box(j*.875,0,0,.125,1.5,.16)
     box(0,j*1.375,0,.75,.125,.16)
     box(j*.726,0,0,.024,1.245,.205)
     box(0,j*1.222,0,.699,.024,.205)
   }
 }else if(form===8){
   for(let j=0;j<8;j++)box(0,(j+1)/8-1,(j+.5)/4-1,1,(j+1)/8,.125)
 }else if(form===9){
   for(let j=0;j<12;j++)box(0,(j+.5)/6-1,0,1-j/12,1/12,1-j/12)
 }
 return {half,parts}
}
// Keep immutable normalized geometry across camera moves. Radius, position,
// angle and material remain per-object so resize and recoat do not tessellate.
export function sculpture(o){
 if(isThing(o))return thingPlan(o)
 const plan=structural(o.form)?structureRecipe(o):null
 const label=o.form===TEXT_FORM?textLabel(o.text):'',key=o.form+' '+(plan||label)
 if(!cache.has(key)){
   if(cache.size>=96)cache.delete(cache.keys().next().value)
   cache.set(key,plan?structureGeometry(o.form,plan):build(o.form,label))
 }
 return cache.get(key)
}

// Project each stroke separately onto the ground plane. Agents can travel
// through an archway while still respecting either post at the kerb.
export function barriers(o,emit){
 if(isThing(o)){
   const [w,h,l]=sculpture(o).half.map(v=>v*o.r)
   if(o.y-h<2.2&&o.y+h>.08)emit(o.x,o.z,w,l,cos(o.angle),sin(o.angle),o.y+h)
   return true
 }
 if(!(o.form>=TEXT_FORM&&o.form<=9||structural(o.form)))return false
 const c=cos(o.angle),d=sin(o.angle),r=o.r
 for(const [u,y,v,w,h,l,t] of sculpture(o).parts){
   const a=abs(sin(t)),b=abs(cos(t))
   const center=o.y+y*r,vertical=(h*b+l*a)*r
   if(center-vertical>2.2||center+vertical<.08)continue
   emit(o.x+r*(u*c+v*d),o.z+r*(v*c-u*d),r*(t?h*a+l*b:w),r*(t?w:l),c,d,center+vertical)
 }
 return true
}
