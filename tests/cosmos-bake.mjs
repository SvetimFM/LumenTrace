import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {existsSync,readFileSync as read,readdirSync as list,statSync as stat} from 'node:fs'
import {inflateSync} from 'node:zlib'
// The measured surfaces in dist/cosmos/ (optics/cosmos-bake.py): are they all there and small enough, does each one
// say where it is from, is north up and nothing mirrored, and does the ground stand where others have measured it.
const home=new URL('../dist/cosmos/',import.meta.url),open=name=>read(new URL(name,home))
const facts=JSON.parse(open('facts.json')),checks=JSON.parse(open('checks.json'))
const show=(...a)=>process.env.SHOW&&console.log(...a),rad=Math.PI/180
const of=file=>facts.find(f=>f.file===file)??assert.fail('no facts about '+file)

// --- What should be there ---
const sizes={moon:2048,mars:2048,mercury:1024,jupiter:1024,saturn:1024,uranus:256,neptune:256,io:1024,europa:1024,
 ganymede:1024,callisto:1024,titan:512,enceladus:512,phobos:512,pluto:1024,charon:512}
for(const [body,wide] of Object.entries(sizes)){
 const f=of(body+'.jpg')
 assert.deepEqual([f.what,f.body,f.width,f.height],['colour',body,wide,wide/2],f.file)
 assert(f.albedo>0&&f.albedo<=1&&f.mean>.01&&f.mean<1,f.file+' says how bright it is')
}
for(const body of ['moon','mars'])assert.deepEqual([of(body+'-height.png').width,of(body+'-height.png').height],[1024,512])
const places=['tranquility','hadley','taurus-littrow','tycho','smythii','shackleton','gale','jezero','olympus','marineris']
for(const name of places){
 const f=of('site-'+name+'.png')
 assert.deepEqual([f.what,f.width,f.height,f.metresPerPixel],['site',512,512,f.body==='moon'?60:463],f.file)
}
assert.deepEqual([of('saturn-rings.png').width,of('saturn-rings.png').height],[1024,1])

// --- Files, sizes, sources, licences ---
/** Width and height from the head of a PNG or JPEG. */
const measure=b=>{
 if(b.readUInt32BE(0)===0x89504e47)return [b.readUInt32BE(16),b.readUInt32BE(20)]
 for(let i=2;;i+=2+b.readUInt16BE(i+2)){
   assert(b[i]===255&&i<b.length)
   if(b[i+1]>=0xc0&&b[i+1]<=0xc3)return [b.readUInt16BE(i+7),b.readUInt16BE(i+5)]
 }
}
const allowed=/^(public domain|CC0|CC BY [34]\.0|ODbL)/,shut=/BY-(SA|NC|ND)|non.?commercial/i,machine=/\/Users\/|\/private\/|\/tmp\/|\/home\/|scratchpad/
let ours=0
for(const f of facts){
 const b=open(f.file);ours+=b.length
 assert.equal(b.length,f.bytes,f.file+' is not the file that was baked')
 assert.deepEqual(measure(b),[f.width,f.height],f.file)
 assert(allowed.test(f.licence)&&!shut.test(f.licence),f.file+': '+f.licence)
 assert(/https:\/\//.test(f.source),f.file+' does not say where it is from')
 for(const k of ['measured','filled'])assert(f[k].length&&f[k].every(s=>s.length>9),f.file+' does not say what is '+k)
 if(/height|site/.test(f.what))assert(f.low<f.high&&f.metresPerPixel>0,f.file)
}
// The pictures of the sky beyond the planets have their facts in dist/cosmos-deep.js, which loads them by name.
const deep=existsSync(new URL('../cosmos-deep.js',home))?read(new URL('../cosmos-deep.js',home),'utf8'):''
for(const name of list(home))if(/\.(jpg|png)$/.test(name)&&!deep.includes(`'${name}'`))of(name)
for(const file of ['facts.json','checks.json'])assert(!machine.test(open(file)),file+' names a machine')
const all=list(home).reduce((sum,name)=>sum+stat(new URL(name,home)).size,0)
show('surfaces',(ours/1e6).toFixed(2),'MB, all of dist/cosmos',(all/1e6).toFixed(2),'MB')
assert(ours<=9e6&&all<=12e6,'dist/cosmos is too heavy')

// --- Is north up, is anything mirrored ---
// Node cannot read a JPEG, so the bake sampled the finished files. The checksum ties each sample to its file.
const grey=v=>v.length>1?.2126*v[0]+.7152*v[1]+.0722*v[2]:v[0],red=v=>v[0]/v[2]
const sorts={bright:(a,b)=>grey(a)-grey(b)>3,dark:(a,b)=>grey(b)-grey(a)>3,rough:(a,b)=>grey(a)>1.2*grey(b),red:(a,b)=>red(a)>1.3*red(b)}
const seen=checks.filter(c=>c.kind==='light')
for(const c of seen){
 assert.equal(createHash('sha256').update(open(c.file)).digest('hex'),c.sha256,c.file+' changed after it was sampled')
 for(const k of c.against)assert(sorts[c.sort](c.here,c[k]),`${c.name} in ${c.file} is not ${c.sort} against its mirror image (${k})`)
}
for(const file of ['moon','mars','mercury','jupiter','io','europa','ganymede','callisto','titan','enceladus','phobos','pluto'])
 assert(seen.some(c=>c.file===file+'.jpg'),'nothing known was looked up on '+file)

// --- Heights ---
/** The rows of an 8 bit PNG without interlace, as its bytes. */
function pixels(b){
 const w=b.readUInt32BE(16),h=b.readUInt32BE(20),n={2:3,6:4}[b[25]],parts=[]
 assert(b[24]===8&&n&&!b[28])
 for(let i=8;i<b.length;){const size=b.readUInt32BE(i);if(b.toString('latin1',i+4,i+8)==='IDAT')parts.push(b.subarray(i+8,i+8+size));i+=size+12}
 const raw=inflateSync(Buffer.concat(parts)),line=w*n,out=new Uint8Array(line*h)
 for(let y=0;y<h;y++){
   const how=raw[y*(line+1)],from=y*(line+1)+1,to=y*line
   for(let x=0;x<line;x++){
     const left=x<n?0:out[to+x-n],up=y?out[to+x-line]:0,corner=x<n||!y?0:out[to+x-line-n]
     let guess=0
     if(how===1)guess=left
     else if(how===2)guess=up
     else if(how===3)guess=left+up>>1
     else if(how===4){const p=left+up-corner,a=Math.abs(p-left),c=Math.abs(p-up),d=Math.abs(p-corner);guess=a<=c&&a<=d?left:c<=d?up:corner}
     out[to+x]=raw[from+x]+guess
   }
 }
 return {w,h,n,out}
}
/** Height in metres at a place, bilinear between the centres of the cells. The same arithmetic serves the page:
    code=R*256+G, height=low+code/65535*(high-low); a site has square cells around its middle, a globe all longitudes. */
const radius={moon:1737400,mars:3396000}
function ground(file){
 const f=of(file),{w,h,n,out}=pixels(open(file)),R=radius[f.body],site=f.what==='site'
 const cell=(i,j)=>{
   if(!site){i=(i%w+w)%w;j=Math.max(0,Math.min(h-1,j))}
   assert(i>=0&&i<w&&j>=0&&j<h,'outside '+file)
   const k=(j*w+i)*n;return f.low+(out[k]*256+out[k+1])/65535*(f.high-f.low)
 }
 return (lat,lon)=>{
   const east=((lon-(f.lon??0)+540)%360-180)*rad
   const x=site?w/2-.5+east*R*Math.cos(f.lat*rad)/f.metresPerPixel:(east/rad+180)/360*w-.5
   const y=site?h/2-.5-(lat-f.lat)*rad*R/f.metresPerPixel:(90-lat)/180*h-.5
   const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
   return (cell(i,j)*(1-u)+cell(i+1,j)*u)*(1-v)+(cell(i,j+1)*(1-u)+cell(i+1,j+1)*u)*v
 }
}
const grounds={},at=(file,lat,lon)=>(grounds[file]??=ground(file))(lat,lon)

// C4: single shots of the laser altimeter LOLA, taken from the archive of its raw data and not from the maps that the
// tiles were made of. One shot is the nearest to the named point; others lie around a spot 9 km east and 6 km north of
// it: there a tile that is mirrored would be far off.
const shots=checks.filter(c=>c.kind==='shot'),mirrored=[]
assert.equal(new Set(shots.map(c=>c.file)).size,6)
for(const c of shots){
 const z=at(c.file,c.shotLat,c.shotLon),off=z-c.lola
 show(c.name.padEnd(24),'laser',c.lola.toFixed(1).padStart(8),'ours',z.toFixed(1).padStart(8),'off',off.toFixed(1).padStart(5),'m;',c.shots,'shots there, half of them within',c.median,'m')
 assert(Math.abs(off)<=30,`${c.point}: ${off.toFixed(1)} m off`)
 assert(Math.abs(z-c.ours)<.05,'the bake and this test read the tile differently')
 assert(c.median<5&&c.away<800,c.name)
 const f=of(c.file),apart=place=>Math.sqrt(c.some.reduce((sum,[lat,lon,z])=>sum+(at(c.file,...place(lat,lon))-z)**2,0)/c.some.length)
 const right=apart((a,o)=>[a,o]),wrong=[[-1,1],[1,-1],[-1,-1]].map(([p,q])=>apart((a,o)=>[f.lat+p*(a-f.lat),f.lon+q*(o-f.lon)]))
 assert(c.some.length===12&&right<12,`${c.name}: ${right.toFixed(1)} m off as a rule`)
 if(c.name.endsWith('-ne')){
   show('  twelve shots there: off by',right.toFixed(1),'m; upside down, mirrored, turned:',wrong.map(v=>v.toFixed(0)).join(', '),'m')
   mirrored.push(Math.min(...wrong)/right)
 }
}
assert(mirrored.length===6&&mirrored.every(v=>v>3),'the shots would not betray a mirrored tile')

// What others published: the summits of the Moon and Mars, and where the rovers of NASA landed and drove to.
const known=checks.filter(c=>c.kind==='height');assert.equal(known.length,6)
for(const c of known){
 const z=at(c.file,c.lat,c.lon)
 show(c.name.padEnd(48),'published',c.published.toFixed(0).padStart(6),'ours',z.toFixed(0).padStart(6))
 assert(Math.abs(z-c.published)<=c.within,`${c.name}: ${z.toFixed(0)} m, published ${c.published}`)
}

// --- The rings of Saturn, by their known edges and gaps (km from the centre of Saturn) ---
const f=of('saturn-rings.png'),ring=pixels(open(f.file)),thick=km=>ring.out[4*Math.floor((km-f.innerKm)/(f.outerKm-f.innerKm)*1024)+3]/255
assert.deepEqual([f.innerKm,f.outerKm,ring.n],[74500,140220,4])
const mean=(a,b)=>{let sum=0;for(let i=0;i<50;i++)sum+=thick(a+(i+.5)*(b-a)/50)/50;return sum}
show('opacity: C',mean(75000,91500).toFixed(2),'B',mean(100000,117000).toFixed(2),'Cassini',mean(118000,121800).toFixed(2),'A',mean(122500,133000).toFixed(2),'Encke',thick(133589).toFixed(2))
assert(mean(75000,91500)<.25&&mean(100000,117000)>.85&&mean(118000,121800)<.25&&mean(122500,133000)>.35)
for(const [edge,thin] of [[117570,1],[136770,1],[91975,-1],[122050,-1]])assert(mean(edge-thin*600,edge-thin*200)>mean(edge+thin*200,edge+thin*600)+.15,'the edge of a ring at '+edge+' km')
assert(thick(133589)<.1&&thick(138500)<.02,'the gap of Encke, and nothing beyond the A ring')
show('cosmos-bake: ok')
