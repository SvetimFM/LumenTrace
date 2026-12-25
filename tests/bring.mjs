// Files that people drop into a street (dist/bring.js): sample models of the Khronos
// Group against what their own accessors say of them, small models written here, files
// that are broken, fewer triangles, solids and pictures.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,statSync} from 'node:fs'
import {read,tint,guess,sized,fit,crate,levels,facets,board} from '../dist/bring.js'
const folder=new URL('./bring/',import.meta.url),file=name=>new Uint8Array(readFileSync(new URL(name,folder)))
const near=(a,b,by,what)=>assert.ok(Math.abs(a-b)<=by,`${what}: ${a} instead of ${b}`)
const nearly=(a,b,by,what)=>{assert.equal(a.length,b.length,what);a.forEach((v,i)=>near(v,b[i],by,what+' ['+i+']'))}
const letters=t=>new TextEncoder().encode(t)
const good=(name,bytes,others)=>{const r=read(name,bytes,others);assert.ok(r.mesh,name+': '+r.error);return r.mesh}
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const at=(list,i)=>[...list.subarray(3*i,3*i+3)],unit=v=>v.map(x=>x/Math.hypot(...v))
const corners=(m,t)=>[0,1,2].map(j=>at(m.positions,m.indices[3*t+j])),faceOf=([a,b,c])=>cross(sub(b,a),sub(c,a))
const area=m=>{let s=0;for(let t=0;t<m.triangles;t++)s+=Math.hypot(...faceOf(corners(m,t)))/2;return s}
// What holds for every mesh, whoever made it.
function sound(m,what){
 assert.equal(m.indices.length,3*m.triangles,what);assert.ok(m.triangles>0,what)
 const n=m.positions.length/3
 assert.ok(m.indices.every(i=>i<n),what+' has all its corners');assert.ok(m.positions.every(Number.isFinite),what)
 for(let k=0;k<3;k++){let lo=Infinity,hi=-Infinity;for(let i=k;i<3*n;i+=3){lo=Math.min(lo,m.positions[i]);hi=Math.max(hi,m.positions[i])};assert.equal(m.lo[k],lo,what);assert.equal(m.hi[k],hi,what)}
 let next=0
 for(const p of m.parts){assert.equal(p.first,next,what);next+=p.count;assert.equal(p.colour.length,3);assert.equal(p.emissive.length,3)}
 assert.equal(next,m.indices.length,what+': the parts are all of it')
 if(m.colours){assert.equal(m.colours.length,3*n);assert.ok(m.colours.every(v=>v>=0&&Number.isFinite(v)),what)}
 if(m.normals)for(let i=0;i<n;i++)near(Math.hypot(...at(m.normals,i)),1,1e-5,what+': length of a normal')
}
// A thing without dents: its normals and its triangles look away from its middle.
function outward(m,what){
 const middle=[0,1,2].map(k=>m.indices.reduce((s,i)=>s+m.positions[3*i+k],0)/m.indices.length)
 for(let t=0;t<m.triangles;t++){
  const c=corners(m,t),out=sub(c[0].map((v,i)=>(v+c[1][i]+c[2][i])/3),middle)
  assert.ok(dot(faceOf(c),out)>0,what+': triangle '+t+' is inside out')
  if(m.normals)for(let j=0;j<3;j++)assert.ok(dot(at(m.normals,m.indices[3*t+j]),out)>0,what+': a normal points into it')
 }
}
const docOf=bytes=>JSON.parse(new TextDecoder().decode(bytes[0]===0x67?bytes.subarray(20,20+new DataView(bytes.buffer,bytes.byteOffset).getUint32(12,true)):bytes))
// The description and the bytes of a model as one GLB.
function packed(doc,blob){
 const json=letters(JSON.stringify(doc)),J=json.length+3&~3,B=blob.length+3&~3,out=new Uint8Array(28+J+B).fill(32,20,20+J),d=new DataView(out.buffer)
 ;[0x46546c67,2,out.length,J,0x4e4f534a].forEach((v,i)=>d.setUint32(4*i,v,true));out.set(json,20)
 d.setUint32(20+J,B,true);d.setUint32(24+J,0x4e4942,true);out.set(blob,28+J)
 return out
}

// --- the sample models ---------------------------------------------------
// The size, the number of triangles and the numbers of colours all come from the files.
const placed=(doc,i=0)=>{const p=doc.meshes[i].primitives[0],a=doc.accessors[p.attributes.POSITION];return {lo:a.min,hi:a.max,triangles:(p.indices===undefined?a.count:doc.accessors[p.indices].count)/3}}
for(const [name,side] of [['Box.glb'],['BoxInterleaved.glb'],['BoxVertexColors.glb'],['BoxTextured.glb'],['Cube.gltf','Cube.bin'],['AnimatedCube.gltf','AnimatedCube.bin']]){
 const bytes=file(name),truth=placed(docOf(bytes)),m=good(name,bytes,side&&new Map([[side,file(side)]]))
 sound(m,name);outward(m,name);assert.ok(m.normals,name)
 assert.equal(m.triangles,truth.triangles,name)
 nearly(sub(m.hi,m.lo),sub(truth.hi,truth.lo),2e-6,name+' size')
 assert.deepEqual([guess(m).scale,m.name],[1,name.split('.')[0]])
}
{
 // One material: its factor arrives, linear as it is.
 const box=good('Box.glb',file('Box.glb'))
 assert.equal(box.colours,null);nearly(box.parts[0].colour,docOf(file('Box.glb')).materials[0].pbrMetallicRoughness.baseColorFactor.slice(0,3),0,'red')
 // The same bytes at an odd place in the memory: no list may be laid upon them.
 const whole=file('Box.glb'),odd=new Uint8Array(whole.length+1);odd.set(whole,1)
 assert.deepEqual(good('Box.glb',odd.subarray(1)),box)
 assert.deepEqual(good('Box.glb',whole),box,'the same bytes give the same mesh')
}
{
 // A colour at each corner. The accessor lies at 576 in the second view, as Float32.
 const bytes=file('BoxVertexColors.glb'),doc=docOf(bytes),m=good('BoxVertexColors.glb',bytes),p=doc.meshes[0].primitives[0].attributes
 const list=i=>{const a=doc.accessors[i],d=new DataView(bytes.buffer,bytes.byteOffset),from=28+d.getUint32(12,true)+(doc.bufferViews[a.bufferView].byteOffset??0)+(a.byteOffset??0);return Array.from({length:3*a.count},(_,k)=>d.getFloat32(from+4*k,true))}
 const P=list(p.POSITION),C=list(p.COLOR_0),N=list(p.NORMAL)
 const theirs=[],ours=[]
 for(let i=0;i<24;i++){theirs.push([-P[3*i],P[3*i+1],P[3*i+2],-N[3*i],N[3*i+1],N[3*i+2],...C.slice(3*i,3*i+3)]);ours.push([...at(m.positions,i),...at(m.normals,i),...at(m.colours,i)])}
 const sorted=l=>l.map(r=>r.map(v=>v+0).join()).sort()
 assert.deepEqual(sorted(ours),sorted(theirs),'place, normal and colour of every corner, with x mirrored')
 assert.ok(new Set(sorted(theirs)).size===24)
}
{
 // One triangle, with indices and without.
 for(const n of ['Triangle','TriangleWithoutIndices']){
  const m=good(n+'.gltf',file(n+'.gltf'),new Map([[n+'.bin',file(n+'.bin')]])),t=placed(docOf(file(n+'.gltf')))
  sound(m,n);assert.equal(m.triangles,1);assert.equal(m.normals,null)
  nearly(m.lo,[-t.hi[0],t.lo[1],t.lo[2]],0,n);nearly(m.hi,[-t.lo[0]+0,t.hi[1],t.hi[2]],0,n)
  assert.ok(faceOf(corners(m,0))[2]>0,n+' looks at the camera of glTF, which is our north')
 }
 // Two nodes with the same mesh, one of them 1 m beside: at -x, since x is mirrored.
 const doc=docOf(file('SimpleMeshes.gltf')),m=good('SimpleMeshes.gltf',file('SimpleMeshes.gltf'),new Map([['SimpleMeshes.bin',file('SimpleMeshes.bin')]])),t=placed(doc)
 sound(m,'SimpleMeshes');assert.equal(m.triangles,2)
 nearly(m.lo,[-t.hi[0]-doc.nodes[1].translation[0],0,0],0,'SimpleMeshes');nearly(m.hi,[0,t.hi[1],0],0,'SimpleMeshes');nearly(at(m.normals,0),[0,0,1],0,'a normal to the north')
 // Three of its corners are only in the sparse list. Without them it would be 1 high.
 const s=docOf(file('SimpleSparseAccessor.gltf')),q=good('SimpleSparseAccessor.gltf',file('SimpleSparseAccessor.gltf'),new Map([['SimpleSparseAccessor.bin',file('SimpleSparseAccessor.bin')]]))
 sound(q,'SimpleSparseAccessor');assert.equal(q.triangles,s.accessors[0].count/3);nearly(sub(q.hi,q.lo),s.accessors[1].max,0,'SimpleSparseAccessor')
}
{
 // Triangles, a strip and a fan that show the same hexagon, beside points and lines.
 const doc=docOf(file('MeshPrimitiveModes.gltf')),m=good('MeshPrimitiveModes.gltf',file('MeshPrimitiveModes.gltf'),new Map([['buffer.bin',file('buffer.bin')]]))
 sound(m,'MeshPrimitiveModes');assert.equal(m.parts.length,3);assert.ok(m.remarks.some(r=>/lines/.test(r)))
 const count=i=>doc.accessors[doc.meshes[i].primitives[0].indices].count
 const sums=m.parts.map(p=>{let s=0;for(let t=p.first/3;t<(p.first+p.count)/3;t++){const f=faceOf(corners(m,t));assert.ok(f[2]>-1e-9,'all of a strip looks the same way');s+=f[2]/2}return s})
 assert.equal(m.parts[0].count,count(4));near(sums[1],sums[0],1e-6,'the strip covers what the triangles cover');near(sums[2],sums[0],1e-6,'and so does the fan')
}
{
 // The corners of a figure are placed by its bones. It was drawn with z up and stands.
 const doc=docOf(file('RiggedFigure.glb')),t=placed(doc),m=good('RiggedFigure.glb',file('RiggedFigure.glb'))
 sound(m,'RiggedFigure');assert.equal(m.triangles,t.triangles)
 near(m.hi[1]-m.lo[1],t.hi[2]-t.lo[2],.02,'its height');near(m.hi[0]-m.lo[0],t.hi[0]-t.lo[0],.02,'its arms')
 // 576 triangles without indices, a picture and bones: 155 units long from nose to tail.
 const bytes=file('Fox.glb'),f=good('Fox.glb',bytes),ft=placed(docOf(bytes))
 sound(f,'Fox');assert.equal(f.triangles,ft.triangles);near(f.hi[2]-f.lo[2],ft.hi[2]-ft.lo[2],.05*ft.hi[2],'length of the fox')
 assert.equal(f.parts[0].texture.uvs.length,2*f.positions.length/3);assert.ok(f.parts[0].texture.bytes.length>1000)
}
{
 // A picture. The page decodes it, here we paint one: the left half red, the right half
 // blue, and the lower half of both dark.
 const bytes=file('BoxTextured.glb'),mesh=()=>good('BoxTextured.glb',bytes),m=mesh(),t=m.parts[0].texture
 assert.equal(t.mime,'image/png');assert.deepEqual([...t.bytes.subarray(0,4)],[0x89,0x50,0x4e,0x47]);assert.equal(t.uvs.length,48);assert.deepEqual(t.wrap,['repeat','repeat'])
 const W=16,H=8,paint=f=>Uint8ClampedArray.from({length:4*W*H},(_,i)=>[...f(i>>2&W-1,i/4/W|0),255][i&3])
 tint(m,0,paint(()=>[188,255,0]),W,H)
 // 188 of a screen is half the light.
 for(let i=0;i<24;i++)nearly(at(m.colours,i),[.5029,1,0],1e-3,'one colour everywhere')
 const again=[...m.colours];tint(m,0,paint(()=>[0,0,0]),W,H);assert.deepEqual([...m.colours],again,'a picture is put on once')
 const n=tint(mesh(),0,paint((x,y)=>[0,0,y<H/2?255:0]),W,H)
 // v grows downwards in glTF: the corners with v 0 are light.
 for(let i=0;i<24;i++)assert.ok(n.parts[0].texture.uvs[2*i+1]<.5?n.colours[3*i+2]>.6:n.colours[3*i+2]<.4,'light above, dark below')
 // With room for more triangles the picture is on the box and not only at its corners.
 const fine=tint(mesh(),0,paint(x=>x<W/2?[255,0,0]:[0,0,255]),W,H,1500)
 sound(fine,'a box with a picture');outward(fine,'a box with a picture');assert.ok(fine.triangles>12&&fine.triangles<100,fine.triangles+' triangles, and no more than it takes')
 near(area(fine),6,1e-4,'its surface is the same')
 let pure=0;for(let i=0;i<fine.triangles;i++){const c=[0,1,2].map(j=>at(fine.colours,fine.indices[3*i+j]));if(c.every(q=>q[0]>.95)||c.every(q=>q[2]>.95))pure+=Math.hypot(...faceOf(corners(fine,i)))/2}
 assert.ok(pure>.95*6,'it is pure red or pure blue: '+pure)
 // A chequered one needs far more than there is room for: 33 splits of three each.
 assert.equal(tint(mesh(),0,paint((x,y)=>x+y&1?[255,255,255]:[0,90,0]),W,H,100).triangles,111,'never more than the room')
 // A picture that did not come along is no reason to refuse.
 const cube=good('Cube.gltf',file('Cube.gltf'),new Map([['Cube.bin',file('Cube.bin')]]))
 assert.ok(!cube.parts[0].texture&&/Cube_BaseColor\.png/.test(cube.remarks[0]))
}
{
 // Whole numbers for places, normals and colours, a data URI, a mirrored node and glow.
 const blob=new Uint8Array(12+12+12),d=new DataView(blob.buffer)
 ;[[0,0,0],[32767,0,0],[0,32767,0]].flat().forEach((v,i)=>d.setInt16(2*i,v,true))
 ;[[0,0,127],[0,0,127],[0,0,127]].forEach((v,i)=>v.forEach((q,j)=>d.setInt8(18+3*i+j,q)))
 ;[255,0,0,0,255,0,0,0,51].forEach((v,i)=>d.setUint8(27+i,v))
 const doc={asset:{version:'2.0'},scenes:[{nodes:[0]}],nodes:[{scale:[-2,1,1],children:[1]},{mesh:0,translation:[0,5,0]}],
  meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1,COLOR_0:2},material:0}]}],materials:[{pbrMetallicRoughness:{baseColorFactor:[.5,1,1,1]},emissiveFactor:[0,2,0]}],
  buffers:[{byteLength:36,uri:'data:application/octet-stream;base64,'+Buffer.from(blob).toString('base64')}],bufferViews:[{buffer:0,byteLength:18},{buffer:0,byteOffset:18,byteLength:9},{buffer:0,byteOffset:27,byteLength:9}],
  accessors:[{bufferView:0,componentType:5122,normalized:true,count:3,type:'VEC3'},{bufferView:1,componentType:5120,normalized:true,count:3,type:'VEC3'},{bufferView:2,componentType:5121,normalized:true,count:3,type:'VEC3'}]}
 const m=good('small.gltf',letters(JSON.stringify(doc)))
 sound(m,'small');nearly(m.lo,[0,5,0],0,'small');nearly(m.hi,[2,6,0],1e-6,'mirrored twice it lies east')
 nearly([...m.colours],[.5,0,0,0,1,0,0,0,.2],1e-6,'colours');nearly(at(m.normals,0),[0,0,1],0,'normal');assert.ok(faceOf(corners(m,0))[2]>0,'a mirrored node keeps its outside');nearly(m.parts[0].emissive,[0,2,0],0,'glow')
 assert.deepEqual(good('small.glb',packed({...doc,buffers:[{byteLength:36}]},blob)).positions,m.positions)
}

// --- models written here -------------------------------------------------
// A cube of 2 m with its corner at 0, its sides counter-clockwise from outside.
const spots=[[0,0,0],[2,0,0],[2,2,0],[0,2,0],[0,0,2],[2,0,2],[2,2,2],[0,2,2]],sides=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[2,3,7,6],[1,2,6,5],[0,4,7,3]],halves=sides.flatMap(([a,b,c,d])=>[[a,b,c],[a,c,d]])
const cube=(m,what)=>{sound(m,what);outward(m,what);assert.equal(m.triangles,12,what);nearly(sub(m.hi,m.lo),[2,2,2],0,what);near(area(m),24,1e-5,what)}
{
 const v=spots.map(p=>'v '+p.join(' ')).join('\n'),m=good('cube.obj',letters('# a cube\n'+v+'\n'+sides.map(s=>'f '+s.map(i=>i+1).join(' ')).join('\n')))
 cube(m,'OBJ');assert.equal(m.normals,null);nearly(m.lo,[-2,0,0],0,'OBJ');assert.equal(guess(m).scale,1)
 cube(good('back.obj',letters(v+'\r\n'+sides.map(s=>'f '+s.map(i=>i-8).join(' \\\r\n')).join('\r\n'))),'OBJ that counts backwards, with lines that go on')
 // Two materials, a normal for each side, texture places that nobody needs.
 const text='mtllib my colours.mtl\n'+v+'\nvt 0 0\nvn 0 0 -3\nusemtl one\nf 1//1 4//1 3//1 2//1\nusemtl two\ng rest\n'+sides.slice(1).map(s=>'f '+s.map(i=>i+1+'/1').join(' ')).join('\n')
 const c=good('cube.obj',letters(text),new Map([['My Colours.mtl',letters('newmtl one\nKd 1 0 0\nKe 0 1 0\nnewmtl two\nKd 0.7354 0.7354 0.7354\n')]]))
 assert.equal(c.triangles,12);assert.deepEqual(c.parts.map(p=>p.count),[6,30]);nearly(c.parts[0].colour,[1,0,0],0,'Kd');nearly(c.parts[0].emissive,[0,1,0],0,'Ke');nearly(c.parts[1].colour,[.5,.5,.5],1e-3,'Kd is a colour of a screen')
 nearly(at(c.normals,0),[0,0,-1],0,'vn');assert.deepEqual(at(c.normals,c.indices[6]),[0,0,0],'none was given')
 assert.ok(/my colours\.mtl/.test(good('cube.obj',letters(text)).remarks[0]),'says which file is missing')
 // Colours behind the places, from 0 to 1 and from 0 to 255.
 for(const top of [1,255]){const p=good('t.obj',letters(`v 0 0 0 ${top} 0 0\nv 1 0 0 0 ${top} 0\nv 0 1 0 0 0 ${top}\nf 1 2 3`));nearly([...p.colours].sort(),[0,0,0,0,0,0,1,1,1],0,'colours of an OBJ');nearly(at(p.colours,[0,1,2].find(i=>p.positions[3*i]===-1)),[0,1,0],0,'green at x 1')}
 // A picture through map_Kd: v grows upwards here.
 const q=good('t.obj',letters('mtllib t.mtl\nv 0 0 0\nv 1 0 0\nv 0 1 0\nvt 0 0\nvt 1 0\nvt 0 1\nusemtl a\nf 1/1 2/2 3/3'),new Map([['t.mtl',letters('newmtl a\nKd 0 0 0\nmap_Kd -s 1 1 1 pictures\\t.png')],['t.png',Uint8Array.of(0x89,0x50,0x4e,0x47,13,10,26,10)]]))
 nearly([...q.parts[0].texture.uvs].sort(),[0,0,0,1,1,1],0,'places on the picture');nearly(q.parts[0].texture.uvs.subarray(0,2),[0,1],0,'its lower left corner');nearly(q.parts[0].colour,[1,1,1],0,'black beside a picture means the picture')
 // From a map, five million metres away: float32 alone would round to half a metre.
 cube(good('far.obj',letters(spots.map(p=>'v '+(p[0]+5e6+.25)+' '+p[1]+' '+(p[2]+4e6+.25)).join('\n')+'\n'+halves.map(t=>'f '+t.map(i=>i+1).join(' ')).join('\n'))),'OBJ far away')
}
const tetra=[[0,0,0],[3,0,0],[0,3,0],[0,0,3]],four=[[0,2,1],[0,1,3],[0,3,2],[1,2,3]]
function binary(points,list,title='solid but not in letters'){
 const out=new Uint8Array(84+50*list.length),d=new DataView(out.buffer);out.set(letters(title));d.setUint32(80,list.length,true)
 list.forEach((t,i)=>t.forEach((p,j)=>points[p].forEach((v,k)=>d.setFloat32(84+50*i+12+12*j+4*k,v,true))))
 return out
}
{
 const text=(p,l)=>'solid thing\n'+l.map(t=>' facet normal 0 0 0\n  outer loop\n'+t.map(i=>'   vertex '+p[i].map(v=>v.toExponential(6)).join(' ')).join('\n')+'\n  endloop\n endfacet').join('\n')+'\nendsolid thing\n'
 const a=good('cube.stl',letters(text(spots,halves))),b=good('cube.stl',binary(spots,halves))
 cube(a,'STL in letters');cube(b,'STL');assert.deepEqual(a.positions,b.positions)
 // z is up for a printer: what was 3 high there is 3 high here, and the front, -y, looks north.
 const tall=good('t.stl',binary(tetra.map(([x,y,z])=>[x,y,2*z]),four));sound(tall,'tetrahedron');assert.equal(tall.triangles,4);nearly(tall.lo,[-3,0,-3],0,'STL');nearly(tall.hi,[0,6,0],0,'STL')
 outward(good('t.stl',letters(text(tetra,four))),'tetrahedron')
 assert.ok(/up/.test(b.remarks[0]))
}
{
 const head=(format,extra='')=>`ply\nformat ${format} 1.0\ncomment written here\nelement vertex 8\nproperty float x\nproperty float y\nproperty float z\n${extra}element face 6\nproperty list uchar int vertex_indices\nend_header\n`
 const inks='property uchar red\nproperty uchar green\nproperty uchar blue\n'
 const a=good('cube.ply',letters(head('ascii',inks)+spots.map((p,i)=>p.join(' ')+' '+(i?'188 188 188':'255 0 0')).join('\n')+'\n'+sides.map(s=>'4 '+s.join(' ')).join('\n')+'\n'))
 cube(a,'PLY in letters')
 const zero=[...Array(8).keys()].find(i=>at(a.positions,i).every(v=>v===0));nearly(at(a.colours,zero),[1,0,0],0,'PLY colour');nearly(at(a.colours,zero?0:1),[.5029,.5029,.5029],1e-3,'PLY colour')
 const made=little=>{
  const top=letters(head(little?'binary_little_endian':'binary_big_endian',inks)),out=new Uint8Array(top.length+8*15+6*17),d=new DataView(out.buffer);out.set(top)
  let k=top.length
  spots.forEach((p,i)=>{p.forEach((v,j)=>d.setFloat32(k+4*j,v,little));out.set(i?[188,188,188]:[255,0,0],k+12);k+=15})
  sides.forEach(s=>{out[k]=4;s.forEach((v,j)=>d.setInt32(k+1+4*j,v,little));k+=17})
  return out
 }
 for(const little of [true,false]){const b=good('cube.ply',made(little));cube(b,'PLY');assert.deepEqual([b.positions,b.colours,b.indices],[a.positions,a.colours,a.indices])}
 const t=good('t.ply',letters('ply\nformat ascii 1.0\nelement vertex 4\nproperty double x\nproperty double y\nproperty double z\nproperty float nx\nproperty float ny\nproperty float nz\nelement face 4\nproperty list uchar uint vertex_index\nproperty int flags\nend_header\n'+tetra.map((p,i)=>p.join(' ')+' '+unit(p.map(v=>v-.75)).join(' ')).join('\n')+'\n'+four.map(f=>'3 '+f.join(' ')+' 7').join('\n')))
 sound(t,'PLY with normals');assert.equal(t.triangles,4);nearly(sub(t.hi,t.lo),[3,3,3],0,'PLY');outward(t,'PLY with normals')
 // How large it is. An STL of 120 is a thing from a printer.
 const said=(f,k)=>guess(good('a.'+f,f==='stl'?binary(spots.map(p=>p.map(v=>v*k)),halves):f==='obj'?letters(spots.map(p=>'v '+p.map(v=>v*k).join(' ')).join('\n')+'\nf 1 2 3\nf 1 3 7'):letters(head('ascii').replace('face 6','face 1')+spots.map(p=>p.map(v=>v*k).join(' ')).join('\n')+'\n8 0 1 2 3 4 5 6 7')))
 assert.equal(said('stl',60).scale,.001);assert.match(said('stl',60).why,/millimetres.*12 cm high/);assert.equal(said('stl',1).scale,1)
 assert.equal(said('obj',90).scale,.01);assert.match(said('obj',90).why,/centimetres.*1\.8 m high/);assert.equal(said('obj',1000).scale,.001);assert.equal(said('ply',60).scale,.001);assert.equal(said('ply',5).scale,1)
 const small=sized(good('a.stl',binary(spots.map(p=>p.map(v=>v*60)),halves)),.001);sound(small,'sized');nearly(sub(small.hi,small.lo),[.12,.12,.12],1e-8,'sized')
}

// --- files that are broken -----------------------------------------------
let seed=7
const random=()=>(seed=Math.imul(seed,48271)%2147483647)&255
{
 const refused=(name,bytes,word,others)=>{
  const start=performance.now(),r=read(name,bytes,others)
  assert.ok(performance.now()-start<1000,name+' takes long')
  assert.equal(typeof r.error,'string',name+' is taken');assert.equal(r.mesh,undefined)
  assert.match(r.error,word);assert.match(r.error,/^[A-Z].*\w\)?\.$/);assert.ok(r.error.length<260&&!/undefined|NaN|TypeError|\bat \w+/.test(r.error),r.error)
 }
 const box=file('Box.glb'),with0=(doc,f)=>{const d=structuredClone(doc);f(d);return d}
 refused('cut.glb',box.subarray(0,box.length/2),/ends too early/)
 refused('cut.glb',box.subarray(0,9),/ends too early/)
 refused('hole.obj',letters('v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 9'),/corners that are not in the file/)
 refused('hole.obj',letters('v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 -4'),/corners that are not in the file/)
 refused('cloud.ply',letters('ply\nformat ascii 1.0\nelement vertex 2\nproperty float x\nproperty float y\nproperty float z\nend_header\n0 0 0\n1 1 1\n'),/2 points and has no surfaces/)
 refused('hole.ply',letters('ply\nformat ascii 1.0\nelement vertex 3\nproperty float x\nproperty float y\nproperty float z\nelement face 1\nproperty list uchar int vertex_indices\nend_header\n0 0 0\n1 0 0\n0 1 0\n3 0 1 3\n'),/corners that are not in the file/)
 refused('joke.ply',letters('ply\nformat binary_little_endian 1.0\nelement vertex 4000000000\nproperty float x\nproperty float y\nproperty float z\nelement face 1\nproperty list uchar int vertex_indices\nend_header\n'),/ends too early/)
 // Draco as the Khronos Group packs it, alone and as a GLB.
 const draco=docOf(file('BoxDraco.gltf')),blob=file('BoxDraco.bin')
 refused('Box.gltf',file('BoxDraco.gltf'),/Draco/,new Map([['Box.bin',blob]]))
 refused('Box.glb',packed(with0(draco,d=>{delete d.buffers[0].uri}),blob),/Draco/)
 refused('Box.glb',packed(with0(draco,d=>{delete d.buffers[0].uri;delete d.extensionsRequired}),blob),/Draco/)
 refused('m.gltf',letters('{"asset":{"version":"2.0"},"extensionsRequired":["EXT_meshopt_compression"]}'),/meshopt/)
 refused('noise.glb',Uint8Array.from({length:5000},random),/ends in \.glb/)
 refused('noise',Uint8Array.from({length:5000},random),/GLB, glTF, OBJ, STL or PLY/)
 refused('noise.stl',Uint8Array.from({length:5000},random),/ends too early/)
 refused('cut.stl',binary(spots,halves).subarray(0,500),/ends too early/)
 refused('cut.stl',letters('solid a\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 1 0'),/ends too early/)
 refused('nan.stl',binary([[0,0,0],[1,0,0],[0,NaN,0]],[[0,1,2]]),/no place/)
 refused('nan.obj',letters('v 0 0 0\nv 1 0 0\nv a b c\nf 1 2 3'),/no place/)
 refused('point.stl',binary([[1,1,1]],[[0,0,0]].map(()=>[0,0,0])),/nothing to see/)
 refused('nothing.stl',letters('solid a\nendsolid a\n'),/nothing to see/)
 refused('nothing.glb',packed({asset:{version:'2.0'}},new Uint8Array(4)),/nothing to see/)
 refused('empty.glb',new Uint8Array(0),/empty/)
 refused('old.gltf',letters('{"asset":{"version":"1.0"}}'),/glTF 1/)
 refused('list.gltf',letters('{"name":"a list"}'),/not a glTF model/)
 refused('Triangle.gltf',file('Triangle.gltf'),/"Triangle\.bin".*both files/)
 refused('a.fbx',letters('Kaydara FBX Binary  \0'),/FBX/)
 refused('large.glb',new Uint8Array(64*1024*1024+1),/64 MB/)
 // A model that says that it has indices beyond its corners, a node that is its own child
 // and an accessor of a billion.
 const doc=docOf(box),bin=box.slice(28+new DataView(box.buffer).getUint32(12,true)),far=bin.slice();far[doc.bufferViews[doc.accessors[0].bufferView].byteOffset]=200
 refused('far.glb',packed(doc,far),/corners that are not in the file/)
 refused('loop.glb',packed(with0(doc,d=>{d.nodes=[{children:[0]}];d.scenes=[{nodes:[0]}]}),bin),/nothing to see/)
 refused('billion.glb',packed(with0(doc,d=>{d.accessors.forEach(a=>{a.count=1e9})}),bin),/4 million/)
 refused('many.glb',packed(with0(doc,d=>{d.meshes[0].primitives=Array(2).fill(d.meshes[0].primitives[0]);d.accessors[0].count=1e6}),bin),/ends too early/)
 // Whatever byte is wrong: an answer, and never an exception.
 for(const [name,side] of [['Box.glb'],['BoxInterleaved.glb'],['RiggedFigure.glb'],['BoxTextured.glb']])for(let i=0;i<60;i++){
  const b=file(name);for(let k=0;k<4;k++)b[(random()*65536+random()*256+random())%Math.min(b.length,4000)]=random()
  const r=read(name,b,side);assert.ok(r.error||r.mesh.triangles>0)
 }
}

// --- fewer triangles -----------------------------------------------------
{
 // A ball of 20,000 triangles, white above and black below.
 const n=100,P=[],I=[]
 for(let j=0;j<=n;j++)for(let i=0;i<n;i++){const a=Math.PI*j/n,b=2*Math.PI*i/n;P.push([Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)])}
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;I.push([a,b,b+n],[a,b+n,a+n])}
 const text='ply\nformat ascii 1.0\nelement vertex '+P.length+'\nproperty float x\nproperty float y\nproperty float z\nproperty float nx\nproperty float ny\nproperty float nz\nproperty uchar red\nproperty uchar green\nproperty uchar blue\nelement face '+I.length+'\nproperty list uchar int vertex_indices\nend_header\n'
  +P.map(p=>[...p,...p,...Array(3).fill(p[1]>0?255:0)].join(' ')).join('\n')+'\n'+I.map(t=>'3 '+t.join(' ')).join('\n')
 const ball=good('ball.ply',letters(text));assert.equal(ball.triangles,20000)
 const less=fit(ball,500),twice=fit(ball,500)
 sound(less,'less');assert.ok(less.triangles<=500&&less.triangles>300,less.triangles+' triangles');assert.deepEqual(less,twice,'the same again')
 for(let k=0;k<3;k++){near(less.lo[k],ball.lo[k],.04,'2 % of the box');near(less.hi[k],ball.hi[k],.04,'2 % of the box')}
 near(area(less),4*Math.PI,.05*4*Math.PI,'the surface of a ball');outward(less,'less')
 for(let i=0;i<less.colours.length/3;i++){const y=less.positions[3*i+1];if(Math.abs(y)>.35)near(less.colours[3*i],y>0?1:0,1e-6,'colours stay in place')}
 assert.equal(fit(ball,30000),ball,'nothing to do')
 const [a,b,c]=levels(ball);assert.ok(a.triangles<=4000&&a.triangles>2500&&b.triangles<=800&&b.triangles>500&&c.triangles<=120&&c.triangles<=a.triangles/10,[a,b,c].map(m=>m.triangles).join())
 for(const m of [a,b,c]){sound(m,'a level');for(let k=0;k<3;k++){near(m.lo[k],-1,.04,'level');near(m.hi[k],1,.04,'level')}}
 // A ball of 2 cm has 4 pi square centimetres: a ray would not find 4000 triangles on it.
 assert.ok(levels(sized(ball,.01))[0].triangles<=260)
 // A cube cut into 4800 triangles is a cube again, with edges and with its normals.
 const m=20,q=[];for(const s of sides){const [o,u,,v]=s.map(i=>spots[i]);for(let i=0;i<m;i++)for(let j=0;j<m;j++){const p=(x,y)=>o.map((w,k)=>w+(u[k]-w)*x/m+(v[k]-w)*y/m);q.push([p(i,j),p(i+1,j),p(i+1,j+1)],[p(i,j),p(i+1,j+1),p(i,j+1)])}}
 const fine=good('cube.stl',binary(q.flat(),q.map((_,i)=>[3*i,3*i+1,3*i+2]))),block=fit(fine,400)
 assert.equal(fine.triangles,4800);sound(block,'block');assert.ok(block.triangles<=400);near(area(block),24,.01,'a cube keeps its edges');outward(block,'block')
 for(let i=0;i<block.normals.length;i+=3)near(Math.max(...block.normals.subarray(i,i+3).map(Math.abs)),1,1e-6,'and its flat sides')
 // Two parts keep their own colours, with no brown between them.
 const two=good('two.obj',letters('mtllib t.mtl\n'+q.flat().map(p=>'v '+p.join(' ')).join('\n')+'\nusemtl a\n'+q.map((_,i)=>(i===2400?'usemtl b\n':'')+'f '+[1,2,3].map(k=>3*i+k).join(' ')).join('\n')),new Map([['t.mtl',letters('newmtl a\nKd 1 0 0\nnewmtl b\nKd 0 1 0\nKe 0 0 1')]])),half=fit(two,300)
 assert.equal(half.colours,null);assert.deepEqual(half.parts.map(p=>[p.colour,p.emissive]),[[[1,0,0],[0,0,0]],[[0,1,0],[0,0,1]]])
 // The box that stands for a thing far away.
 const far=levels(fit(two,200))[2];sound(far,'crate');outward(far,'crate');assert.equal(far.triangles,12);nearly(far.lo,two.lo,0,'crate');nearly(far.hi,two.hi,0,'crate');nearly(crate(two).parts[0].colour,[.5,.5,0],1e-6,'crate')
}

// --- solids --------------------------------------------------------------
{
 const box=good('BoxVertexColors.glb',file('BoxVertexColors.glb')),A=[]
 let shared=null
 const n=facets(box,q=>{assert.ok(q instanceof Float32Array&&q.length===16);assert.ok(!shared||shared===q);shared=q;A.push([...q])},103)
 assert.equal(n,12);assert.equal(A.length,12)
 const X=(box.lo[0]+box.hi[0])/2,Z=(box.lo[2]+box.hi[2])/2,[a,b,c]=corners(box,0),q=A[0]
 nearly([q[0],q[1],q[2],q[4],q[5],q[6],q[8],q[12],q[13]],[a,b,c].flatMap(p=>[p[0]-X,p[1]-box.lo[1],p[2]-Z]),1e-7,'the corners of the first triangle')
 assert.deepEqual([q[3],q[7],q[10],q[11],q[14],q[15]],[21,0,303,0,0,0])
 const code=q[9]-1,back=[code>>16,code>>8&255,code&255].map(v=>(v/255)**2),mean=[0,1,2].map(k=>[0,1,2].reduce((s,j)=>s+box.colours[3*box.indices[j]+k],0)/3)
 nearly(back,mean,.005,'the mean colour')
 const all=k=>A.flatMap(q=>k.map(i=>q[i]));assert.equal(Math.min(...all([1,5,12])),0,'it stands on 0');assert.equal(Math.max(...all([1,5,12])),1)
 for(const k of [[0,4,8],[2,6,13]])assert.equal(Math.min(...all(k))+Math.max(...all(k)),0,'its middle is at 0')
 // White is the largest word that there is, and a float holds it.
 facets(good('Triangle.gltf',file('Triangle.gltf'),new Map([['Triangle.bin',file('Triangle.bin')]])),q=>assert.equal(q[9],2**24))
 // What glows is not black.
 const glow=good('g.obj',letters('mtllib t.mtl\nv 0 0 0\nv 1 0 0\nv 0 1 0\nusemtl a\nf 1 2 3'),new Map([['t.mtl',letters('newmtl a\nKd 0 0 0\nKe 1 1 0')]]))
 facets(glow,q=>assert.equal(q[9],1+0xffff00))

 // Smooth, type 26, read back as section 9 of the contract says.
 assert.equal(facets.smooth,false);facets.smooth=true
 const S=[];facets(box,q=>S.push([...q]),103)
 // A lone triangle has no normals in its file and takes its own.
 facets(good('Triangle.gltf',file('Triangle.gltf'),new Map([['Triangle.bin',file('Triangle.bin')]])),q=>S.push([...q]),0)
 facets.smooth=false
 const normal=w=>{const u=(w%4096-2047)/2047,v=(Math.floor(w/4096)-2047)/2047,y=1-Math.abs(u)-Math.abs(v);return unit(y<0?[(1-Math.abs(v))*(u<0?-1:1),y,(1-Math.abs(u))*(v<0?-1:1)]:[u,y,v])}
 const ink=w=>[(w>>11)/31,(w>>5&63)/63,(w&31)/31].map(v=>v*v)
 for(let t=0;t<12;t++){
  const w=S[t],i=[...box.indices.subarray(3*t,3*t+3)]
  assert.deepEqual([w[3],w[10]],[26,303]);assert.deepEqual([0,1,2,4,5,6,8,12,13].map(k=>w[k]),[0,1,2,4,5,6,8,12,13].map(k=>A[t][k]),'the corners are where they were')
  ;[w[7],w[14],w[15]].forEach((v,j)=>{assert.ok(Number.isInteger(v)&&v<2**24);assert.ok(dot(normal(v),at(box.normals,i[j]))>Math.cos(.06*Math.PI/180),'normal')})
  ;[w[9]%65536,w[11]%65536,Math.floor(w[9]/65536)*256+Math.floor(w[11]/65536)].forEach((v,j)=>nearly(ink(v),at(box.colours,i[j]),.034,'colour'))
 }
 nearly(normal(S[12][7]),[0,0,1],1e-3,'the normal of the triangle')
}

// --- pictures ------------------------------------------------------------
{
 const paint=(w,h,f)=>Uint8ClampedArray.from({length:4*w*h},(_,i)=>f((i>>2)%w,i/4/w|0)[i&3])
 const m=board(paint(4,2,x=>x<2?[255,0,0,255]:[0,0,255,255]),4,2)
 sound(m,'board');assert.equal(m.triangles,4);nearly(sub(m.hi,m.lo),[2,1,0],0,'2:1 and 1 m high');assert.equal(m.lo[1],0);nearly(at(m.normals,0),[0,0,1],0,'it looks north')
 for(let t=0;t<4;t++){const c=corners(m,t);assert.ok(faceOf(c)[2]>0);const x=(c[0][0]+c[1][0]+c[2][0])/3;nearly(at(m.colours,m.indices[3*t]),x>0?[1,0,0]:[0,0,1],0,'its left is at the left hand of who stands before it')}
 // The lower row is clear: half of it is left, and stands on the ground all the same.
 const half=board(paint(4,2,(x,y)=>[255,255,255,y?0:255]),4,2);assert.equal(half.triangles,2);nearly([half.lo[1],half.hi[1]],[.5,1],0,'the upper half');facets(half,q=>assert.ok(Math.min(q[1],q[5],q[12])===0))
 // Noise of 600 x 400 with a budget, and the same twice. 188 is half the light.
 const noise=paint(600,400,(x,y)=>[(x*7919+y*104729)%256,(x*31+y*17)%256,188,255]),a=board(noise,600,400,900),b=board(noise,600,400,900)
 sound(a,'noise');assert.ok(a.triangles<=900&&a.triangles>500,a.triangles+' triangles');assert.deepEqual(a,b);nearly(sub(a.hi,a.lo),[1.5,1,0],1e-6,'3:2');near(area(a),1.5,1e-4,'no holes and no overlaps');near(a.parts[0].colour[2],.5029,1e-3,'linear')
 assert.match(board(paint(3,3,()=>[0,0,0,0]),3,3).error,/clear all over/);assert.match(board(new Uint8Array(3),2,2).error,/empty or damaged/)
 assert.match(guess(a).why,/1 m high/)
}

// --- nothing leaves the browser ------------------------------------------
const source=readFileSync(new URL('../dist/bring.js',import.meta.url),'utf8')
for(const word of ['fetch(','XMLHttpRequest','sendBeacon','import(','document','WebSocket','EventSource','window','localStorage','Math.random','Date'])assert.ok(!source.includes(word),'bring.js says '+word)
assert.ok(!/^\s*import\b/m.test(source),'it needs nobody')
assert.ok(readdirSync(folder).reduce((s,n)=>s+statSync(new URL(n,folder)).size,0)<1.5*1024*1024,'the samples are small')
console.log('bring: ok')
