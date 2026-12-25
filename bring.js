// Somebody drops a file of their own into a street: a model (GLB, glTF, OBJ, STL, PLY)
// or a picture. Here its bytes become triangles in our metres, and those become solids.
// Nothing leaves the browser. This module only moves numbers, and it does so in the
// page, in a worker and in node alike.
//
//  read(name,bytes,others)      {mesh} or {error:'a sentence for a person'}
//  tint(mesh,i,pixels,w,h,room) the picture of part i becomes the colours of its corners
//  guess(mesh)                  {scale,why}: how large it is in truth
//  sized(mesh,scale)            the same mesh in metres
//  fit(mesh,most), levels(mesh) fewer triangles, for near, middle and far
//  facets(mesh,emit,substance)  its solids about its foot point
//  board(rgba,w,h,most)         a picture as an upright panel
//
// In this order: read, tint for each part with a texture, sized, levels, facets.
//
// A mesh: positions (three numbers for each vertex), normals (the same, or null. A
// normal of 0,0,0 means that of the triangle), colours (linear, three for each VERTEX,
// finished: the factor of the material is in them; null when each part has one colour),
// indices (three for each triangle), parts [{first,count,colour,emissive,texture?}]
// where first and count are places in indices, lo and hi, triangles, remarks (sentences
// for a person), name, format.
//
// Which way things face. Ours: x east, y up, z north, and what stands at yaw 0 looks
// north. Thumb east, next finger up, and the middle finger of the LEFT hand points
// north: our numbers are left-handed. Those of glTF are right-handed, y is up, and a
// model looks along its +z with its right side at -x. So x changes its sign:
//   glTF (x,y,z) is ours (-x,y,z)
// That mirrors the numbers and not the thing, writing on it stays readable. The corners
// of each triangle change their order with it, so that (b-a)x(c-a) of our numbers points
// out of the thing, as it did in the file. OBJ and PLY are taken in the same way. For
// printers z is up and -y the front (STL, and PLY from Blender): ours is (-x,z,-y).
const {abs,ceil,cos,floor,imul,max,min,round,sin,sqrt}=Math
// So much is read. More would take the memory that a phone does not have.
const LARGEST=64*1024*1024,MOST=4e6

// What a person is told. Everything else that goes wrong becomes a sentence in read.
class Sorry extends Error{}
const sorry=text=>{throw new Sorry(text)}
const works='Models as GLB, glTF, OBJ, STL or PLY work, and so do pictures.'
const cut=()=>sorry('This file ends too early. Perhaps its download was interrupted: please get it again and drop it once more.')
const outside=()=>sorry('Some triangles of this model point to corners that are not in the file. Please export it again, best as GLB.')
const crowded=()=>sorry('This model has more than 4 million triangles, which is too much for a street. Please reduce it first (Blender has "Decimate") and drop it again.')
const broken=()=>sorry('Something in this file is not as its format says. Please export it again, best as GLB.')

// The light behind the number of a screen. Rounded, because engines differ in the last
// digit of a power, and a thing should be the same in all of them.
const light=v=>v<=.04045?max(0,v)/12.92:round(1e9*((min(v,1)+.055)/1.055)**2.4)/1e9
const lights=Float64Array.from({length:256},(_,i)=>light(i/255))
const plain=[.6,.6,.6],dark=[0,0,0]
const latin=(bytes,from,to)=>{let s='';for(let i=from;i<min(to,bytes.length);i++)s+=String.fromCharCode(bytes[i]);return s}
const text=bytes=>new TextDecoder().decode(bytes)
const base=path=>String(path).split(/[\\/]/).pop()
const viewOf=bytes=>new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
const triple=(v,otherwise)=>Array.isArray(v)&&v.length>2&&v.slice(0,3).every(Number.isFinite)?v.slice(0,3).map(c=>max(0,c)):[...otherwise]

// --- a mesh grows --------------------------------------------------------
// A list that doubles its room. An ordinary array of ten million numbers is slow.
function bag(Type){
 return {n:0,a:new Type(3072),
  add(x,y,z){
   if(this.n+3>this.a.length){const b=new Type(2*this.a.length);b.set(this.a);this.a=b}
   this.a[this.n++]=x;this.a[this.n++]=y;this.a[this.n++]=z
  },
  all(){return this.a.slice(0,this.n)}}
}
// up: 'y' or 'z' as the file has it, or null for numbers that are ours already.
function builder(up){
 const P=bag(Float32Array),N=bag(Float32Array),C=bag(Float32Array),I=bag(Uint32Array),parts=[],remarks=new Set()
 let lit=false,inked=false,shift=up?null:dark
 return {parts,remarks,
  count:()=>P.n/3,
  open(look,colours){
   inked||=colours
   const part={first:I.n,count:0,colour:look.colour,emissive:look.emissive}
   parts.push(part)
   return part
  },
  // A normal need not have the length 1. Returns the number of the vertex.
  vertex(x,y,z,nx,ny,nz,r,g,b){
   // A model from a map may stand five million metres from its origin, where the
   // steps of a Float32 are half a metre.
   shift??=[x,y,z].map(v=>abs(v)>1e4?round(v):0)
   x-=shift[0];y-=shift[1];z-=shift[2]
   let l=nx*nx+ny*ny+nz*nz
   if(l>1e-30&&l<1e30){l=1/sqrt(l);nx*=l;ny*=l;nz*=l;lit=true}else nx=ny=nz=0
   if(up==='y'){P.add(0-x,y,z);N.add(0-nx,ny,nz)}
   else if(up==='z'){P.add(0-x,z,0-y);N.add(0-nx,nz,0-ny)}
   else{P.add(x,y,z);N.add(nx,ny,nz)}
   C.add(r,g,b)
   return P.n/3-1
  },
  // The corners in the order of the file.
  triangle(a,b,c){
   if(a===b||b===c||a===c)return
   if(I.n>=3*MOST)crowded()
   if(up)I.add(a,c,b);else I.add(a,b,c)
   parts[parts.length-1].count+=3
  },
  done(name,format){
   if(!I.n)sorry('There is nothing to see in this model: it has no triangles. Please check what was selected when it was exported.')
   const positions=P.all(),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
   for(let i=0;i<positions.length;i++){
    const v=positions[i],k=i%3
    // Not a number is not less than anything either.
    if(!(abs(v)<1e15))sorry('Some corners of this model have no place: there is something else where a number should be. Please export it again.')
    if(v<lo[k])lo[k]=v
    if(v>hi[k])hi[k]=v
   }
   if(max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])<=0)sorry('All corners of this model lie in one point, so there is nothing to see. Please check its scale and export it again.')
   return {positions,normals:lit?N.all():null,colours:inked?C.all():null,indices:I.all(),parts:parts.filter(p=>p.count),lo,hi,triangles:I.n/3,remarks:[...remarks],name,format}
  }}
}

// --- which format --------------------------------------------------------
const strangers=[[/^Kaydara FBX|^; FBX/,'an FBX file'],[/^BLENDER|^\x28\xb5\x2f\xfd/,'a Blender file'],[/^PK\x03\x04/,'a packed folder (ZIP, USDZ or 3MF)'],[/^ISO-10303/,'a STEP file'],
 [/<COLLADA/,'a COLLADA file'],[/^#usda|^PXR-USDC/,'a USD file'],[/^\s*newmtl\s/m,'the list of colours of an OBJ file']]
function formatOf(name,bytes){
 const head=latin(bytes,0,4096),ending=/\.(glb|gltf|obj|stl|ply)$/i.exec(name)?.[1].toLowerCase()
 if(head.startsWith('glTF'))return 'glb'
 if(/^ply\s/.test(head))return 'ply'
 // Its length says it best: many binary files begin with the word solid as well.
 if(bytes.length>=84&&bytes.length===84+50*viewOf(bytes).getUint32(80,true))return 'stl'
 for(const [sign,what] of strangers)if(sign.test(head))sorry('This is '+what+'. '+(what.includes('OBJ')?'Please drop it together with that file.':'Please export it as GLB. '+works))
 if(mimeOf(bytes))sorry('This is a picture and not a model. '+works)
 if(!/[\0-\x08\x0e-\x1a]/.test(head)){
  if(/^\s*solid\b/i.test(head)&&/\b(facet|endsolid)\b/i.test(head))return 'letters'
  if(/^(\xef\xbb\xbf)?\s*\{/.test(head))return 'gltf'
  if(ending==='obj'||/^[ \t]*(v|vn|vt|f)[ \t]+[-+.\d]/m.test(head))return 'obj'
 }
 if(ending==='stl'&&bytes.length>=84)return 'stl'
 if(ending)sorry('The name of this file ends in .'+ending+', but what is in it is something else. It may be damaged: please get it again.')
 sorry('We do not know this kind of file. '+works)
}
const mimes=[[/^\x89PNG/,'image/png'],[/^\xff\xd8\xff/,'image/jpeg'],[/^RIFF....WEBP/s,'image/webp'],[/^\xabKTX 20/,'image/ktx2'],[/^GIF8/,'image/gif'],[/^....ftypavif/s,'image/avif']]
const mimeOf=bytes=>{const head=latin(bytes,0,16);return mimes.find(m=>m[0].test(head))?.[1]}

export function read(name,bytes,others){
 try{
  if(!(bytes instanceof Uint8Array))bytes=new Uint8Array(bytes)
  if(!bytes.length)sorry('This file is empty.')
  if(bytes.length>LARGEST)sorry('This file is larger than 64 MB, which is too much for a street. Please reduce the model or its pictures and drop it again.')
  name=String(name??'')
  const format=formatOf(name,bytes),title=base(name).replace(/\.[^.]*$/,'')||'Model'
  // Files that were dropped together, found by their name without the folder.
  const beside=new Map([...others??[]].map(([k,v])=>[base(k).toLowerCase(),v instanceof Uint8Array?v:new Uint8Array(v)]))
  const side=path=>{
   let plain=String(path)
   try{plain=decodeURIComponent(plain)}catch{}
   return beside.get(base(plain).toLowerCase())??beside.get(base(path).toLowerCase())
  }
  const mesh=format==='glb'?fromGlb(title,bytes,side):format==='gltf'?fromGltf(title,text(bytes),null,side,'gltf'):format==='obj'?fromObj(title,text(bytes),side)
   :format==='letters'?fromLetters(title,text(bytes)):format==='stl'?fromStl(title,bytes):fromPly(title,bytes)
  return {mesh}
 }catch(error){
  return {error:error instanceof Sorry?error.message:error instanceof RangeError?'This model does not fit into the memory, or it is damaged. Please try a smaller one.':'Something in this file is not as its format says. Please export it again, best as GLB.'}
 }
}

// --- GLB and glTF 2 ------------------------------------------------------
function fromGlb(title,bytes,side){
 if(bytes.length<20)cut()
 const d=viewOf(bytes),whole=d.getUint32(8,true)
 if(d.getUint32(4,true)!==2)sorry('This model was saved as glTF 1, which is older than what we read. Please export it as glTF 2 (GLB).')
 if(whole>bytes.length)cut()
 let json=null,blob=null
 for(let at=12;at+8<=whole;){
  const size=d.getUint32(at,true),kind=d.getUint32(at+4,true),from=at+8
  if(from+size>whole)cut()
  if(kind===0x4e4f534a)json??=bytes.subarray(from,from+size)
  else if(kind===0x004e4942)blob??=bytes.subarray(from,from+size)
  // A chunk is filled up to four bytes. Some writers forget to count the filling.
  at=from+size+3&~3
 }
 if(!json)broken()
 return fromGltf(title,text(json),blob,side,'glb')
}
function fromData(uri){
 const comma=uri.indexOf(','),body=uri.slice(comma+1)
 if(comma<0)broken()
 const raw=/;base64$/i.test(uri.slice(0,comma))?atob(body):decodeURIComponent(body),out=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i)
 return out
}
const widths={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},steps={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4},wholes={5120:127,5121:255,5122:32767,5123:65535}
// Copies the numbers of an accessor, one by one: they may lie at any offset, and a
// Float32Array may only begin at a multiple of four.
function pour(out,bytes,offset,stride,code,n,count,normalized,put=i=>i){
 const size=steps[code]
 if(!size)broken()
 stride||=size*n
 if(count&&offset+stride*(count-1)+size*n>bytes.length)cut()
 const d=viewOf(bytes),whole=normalized?wholes[code]:0
 for(let i=0;i<count;i++)for(let j=0,at=offset+i*stride,to=n*put(i);j<n;j++,at+=size){
  const v=code===5126?d.getFloat32(at,true):code===5125?d.getUint32(at,true):code===5123?d.getUint16(at,true):code===5121?bytes[at]:code===5122?d.getInt16(at,true):d.getInt8(at)
  out[to+j]=whole?max(-1,v/whole):v
 }
}
// Matrices as glTF writes them: sixteen numbers, column by column.
const still=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
function times(a,b){
 const m=new Array(16)
 for(let c=0;c<4;c++)for(let r=0;r<4;r++)m[4*c+r]=a[r]*b[4*c]+a[4+r]*b[4*c+1]+a[8+r]*b[4*c+2]+a[12+r]*b[4*c+3]
 return m
}
function placeOf(n){
 if(n.matrix)return n.matrix.length===16?n.matrix.map(Number):broken()
 const [x,y,z,w]=n.rotation??[0,0,0,1],[a,b,c]=n.scale??[1,1,1],[u,v,t]=n.translation??[0,0,0],s=2/(x*x+y*y+z*z+w*w||1)
 return [a*(1-s*(y*y+z*z)),a*s*(x*y+z*w),a*s*(x*z-y*w),0,b*s*(x*y-z*w),b*(1-s*(x*x+z*z)),b*s*(y*z+x*w),0,c*s*(x*z+y*w),c*s*(y*z-x*w),c*(1-s*(x*x+y*y)),0,u,v,t,1]
}
const over=(a,i,j)=>[a[i+1]*a[j+2]-a[i+2]*a[j+1],a[i+2]*a[j]-a[i]*a[j+2],a[i]*a[j+1]-a[i+1]*a[j]]
const draco=()=>sorry('This model is packed with Draco, which we cannot unpack. Please export it once more without compression and drop that file.')
const meshopt=()=>sorry('This model is packed with meshopt, which we cannot unpack. Please export it once more without compression and drop that file.')
const wraps={10497:'repeat',33071:'clamp',33648:'mirror'}

function fromGltf(title,json,blob,side,format){
 let doc
 try{doc=JSON.parse(json)}catch{blob||format==='glb'?broken():cut()}
 if(!doc?.asset)sorry('This file is JSON and not a glTF model. '+works)
 if(!/^2/.test(doc.asset.version))sorry('This model was saved as glTF 1, which is older than what we read. Please export it as glTF 2 (GLB).')
 const needs=doc.extensionsRequired??[]
 if(needs.includes('KHR_draco_mesh_compression'))draco()
 if(needs.some(e=>/meshopt/.test(e)))meshopt()
 const out=builder('y'),{remarks}=out

 // Buffers are opened when somebody asks for them, and each of them once.
 const buffers=[],kept=new Map()
 function buffer(i){
  if(buffers[i])return buffers[i]
  const b=doc.buffers?.[i]
  if(!b)broken()
  const bytes=b.uri===undefined?i===0&&blob||(b.extensions&&JSON.stringify(b.extensions).includes('meshopt')?meshopt():broken()):/^data:/i.test(b.uri)?fromData(b.uri)
   :side(b.uri)??sorry('This model keeps its shape in a second file, "'+base(b.uri)+'". Please drop both files together.')
  if(bytes.length<b.byteLength)cut()
  if(bytes.length>LARGEST)sorry('This model is larger than 64 MB, which is too much for a street. Please reduce it and drop it again.')
  return buffers[i]=bytes
 }
 function piece(i){
  const v=doc.bufferViews?.[i]
  if(!v)broken()
  const bytes=buffer(v.buffer),from=v.byteOffset??0
  if(from+v.byteLength>bytes.length)cut()
  return bytes.subarray(from,from+v.byteLength)
 }
 function numbers(i,...types){
  if(kept.has(i))return kept.get(i)
  const a=doc.accessors?.[i]
  if(!a||!types.includes(a.type)||!Number.isInteger(a.count)||a.count<0)broken()
  if(a.count>3*MOST)crowded()
  const n=widths[a.type],all=new (a.type==='SCALAR'?Uint32Array:Float32Array)(n*a.count),s=a.sparse
  if(a.bufferView!==undefined)pour(all,piece(a.bufferView),a.byteOffset??0,doc.bufferViews[a.bufferView].byteStride,a.componentType,n,a.count,a.normalized)
  // A sparse accessor says only what differs from its view, or from zero.
  if(s){
   const at=new Uint32Array(s.count)
   pour(at,piece(s.indices.bufferView),s.indices.byteOffset??0,0,s.indices.componentType,1,s.count)
   if(at.some(k=>k>=a.count))outside()
   pour(all,piece(s.values.bufferView),s.values.byteOffset??0,0,a.componentType,n,s.count,a.normalized,k=>at[k])
  }
  kept.set(i,all)
  return all
 }

 // Every picture is handed out once: parts that share it share its bytes.
 const pictures=new Map()
 function picture(i){
  if(pictures.has(i))return pictures.get(i)
  const image=doc.images?.[i]
  let found=null
  if(image){
   const bytes=image.bufferView!==undefined?piece(image.bufferView):/^data:/i.test(image.uri)?fromData(image.uri):side(image.uri)
   const mime=bytes&&(mimeOf(bytes)??image.mimeType)
   if(!bytes)remarks.add('Its picture "'+base(image.uri)+'" is not here, so it comes in a plain colour. Drop both files together to see it.')
   else if(!mime||mime==='image/ktx2')packed()
   else found={bytes,mime}
  }
  pictures.set(i,found)
  return found
 }
 const packed=()=>{remarks.add('Its pictures are packed as KTX2, which we cannot unpack, so it comes in plain colours. An export with PNG or JPEG would bring them.')}
 function look(i){
  const m=doc.materials?.[i]
  if(!m)return {colour:[1,1,1],emissive:[...dark]}
  const p=m.pbrMetallicRoughness??{},old=m.extensions?.KHR_materials_pbrSpecularGlossiness
  const bare=old&&!p.baseColorFactor&&!p.baseColorTexture,factor=bare?old.diffuseFactor:p.baseColorFactor,t=bare?old.diffuseTexture:p.baseColorTexture
  // Where a picture says which spots glow, the factor alone would light all of it.
  const strength=m.emissiveTexture?0:m.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1
  const made={colour:triple(factor,[1,1,1]),emissive:triple(m.emissiveFactor,dark).map(v=>v*strength)}
  if(m.alphaMode==='BLEND'&&factor?.[3]<.9)remarks.add('What one can see through in this model is solid here.')
  if(!t)return made
  const texture=doc.textures?.[t.index],more=texture?.extensions??{},source=texture?.source??more.EXT_texture_webp?.source??more.EXT_texture_avif?.source
  if(source===undefined){if(more.KHR_texture_basisu)packed();return made}
  const found=picture(source)
  if(!found)return made
  const move=t.extensions?.KHR_texture_transform,sampler=doc.samplers?.[texture.sampler]??{}
  return {...made,texture:found,move,uv:'TEXCOORD_'+(move?.texCoord??t.texCoord??0),wrap:[wraps[sampler.wrapS]??'repeat',wraps[sampler.wrapT]??'repeat']}
 }

 // Where every node is. A node has one parent, so nothing is met twice in a good file,
 // and a loop in a bad one ends here.
 const nodes=doc.nodes??[],places=new Array(nodes.length),children=new Set(nodes.flatMap(n=>n.children??[]))
 function walk(roots,visit){
  const seen=new Set(),open=roots.map(i=>[i,still]).reverse()
  while(open.length){
   const [i,above]=open.pop(),n=nodes[i]
   if(!n||seen.has(i))continue
   seen.add(i)
   const here=times(above,placeOf(n))
   visit(n,i,here)
   for(const c of [...n.children??[]].reverse())open.push([c,here])
  }
 }
 const tops=nodes.map((_,i)=>i).filter(i=>!children.has(i))
 walk(tops,(n,i,m)=>{places[i]=m})
 const wanted=[]
 walk((doc.scenes?.[doc.scene??0])?.nodes??tops,(n,i,m)=>{if(n.mesh!==undefined)wanted.push([doc.meshes?.[n.mesh]??broken(),m,n.skin])})
 if(!nodes.length)for(const m of doc.meshes??[])wanted.push([m,still])

 let lines=0,slot=new Int32Array(0)
 for(const [mesh,place,skin] of wanted){
  // The bones of a figure place it, and its node does not. It stands as it was saved.
  const s=skin===undefined?null:doc.skins?.[skin]??broken()
  const inverse=s?.inverseBindMatrices===undefined?null:numbers(s.inverseBindMatrices,'MAT4')
  const bones=s?.joints.map((j,k)=>times(places[j]??broken(),inverse?inverse.subarray(16*k,16*k+16):still))
  for(const p of mesh.primitives??[]){
   const mode=p.mode??4,a=p.attributes??{}
   if(mode<4){lines++;continue}
   if(p.extensions?.KHR_draco_mesh_compression&&doc.accessors?.[a.POSITION]?.bufferView===undefined)draco()
   const at=numbers(a.POSITION,'VEC3'),count=at.length/3,order=p.indices===undefined?null:numbers(p.indices,'SCALAR'),corners=order?order.length:count
   const optional=(key,...types)=>{const v=a[key]===undefined?null:numbers(a[key],...types);return v&&v.length>=count*widths[doc.accessors[a[key]].type]?v:null}
   const across=optional('NORMAL','VEC3'),ink=optional('COLOR_0','VEC3','VEC4'),inks=ink&&widths[doc.accessors[a.COLOR_0].type]
   const joints=bones&&optional('JOINTS_0','VEC4'),weights=joints&&optional('WEIGHTS_0','VEC4')
   const {colour,emissive,texture,move,uv,wrap}=look(p.material),uvs=texture&&optional(uv,'VEC2')
   const part=out.open({colour,emissive},!!ink),spots=[],from=out.count()
   if(slot.length<count)slot=new Int32Array(count)
   let m=place,A,B,C,mirrored
   const settle=()=>{
    A=over(m,4,8);B=over(m,8,0);C=over(m,0,4)
    mirrored=m[0]*A[0]+m[1]*A[1]+m[2]*A[2]<0
   }
   settle()
   // A thing that was shrunk to nothing is hidden and should not count for the size.
   if(!weights&&![...A,...B,...C].some(v=>v))continue
   const [du,dv]=move?.offset??[0,0],[su,sv]=move?.scale??[1,1],turn=move?.rotation??0,c=round(1e9*cos(turn))/1e9,k=round(1e9*sin(turn))/1e9
   const add=v=>{
    const x=at[3*v],y=at[3*v+1],z=at[3*v+2]
    if(weights){
     let sum=0
     m=new Array(16).fill(0)
     for(let j=0;j<4;j++){
      const w=weights[4*v+j],bone=w&&bones[joints[4*v+j]]
      if(bone){sum+=w;for(let i=0;i<16;i++)m[i]+=w*bone[i]}
     }
     m=sum?m.map(q=>q/sum):place
     settle()
    }
    let nx=0,ny=0,nz=0
    if(across){
     // A normal keeps standing on its surface: it turns with the cofactors.
     const [X,Y,Z]=[across[3*v],across[3*v+1],across[3*v+2]],sign=mirrored?-1:1
     nx=sign*(A[0]*X+B[0]*Y+C[0]*Z);ny=sign*(A[1]*X+B[1]*Y+C[1]*Z);nz=sign*(A[2]*X+B[2]*Y+C[2]*Z)
     // The cofactors of a very small thing are smaller still.
     const l=max(abs(nx),abs(ny),abs(nz))||1
     nx/=l;ny/=l;nz/=l
    }
    if(uvs){
     const u=su*uvs[2*v],w=sv*uvs[2*v+1]
     spots.push(c*u+k*w+du,c*w-k*u+dv)
    }
    const r=ink?max(0,ink[inks*v]):1,g=ink?max(0,ink[inks*v+1]):1,b=ink?max(0,ink[inks*v+2]):1
    return out.vertex(m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14],nx,ny,nz,r*colour[0],g*colour[1],b*colour[2])
   }
   // Only the corners that a triangle uses: many parts may share one long list.
   const corner=i=>{
    const v=order?order[i]:i
    if(v>=count)outside()
    if(!slot[v])slot[v]=add(v)+1
    return slot[v]-1
   }
   const three=(i,j,l)=>{
    const q=corner(i),r=corner(j),t=corner(l)
    if(mirrored)out.triangle(q,t,r);else out.triangle(q,r,t)
   }
   if(mode===4)for(let i=0;i+2<corners;i+=3)three(i,i+1,i+2)
   else if(mode===5)for(let i=0;i+2<corners;i++)three(i,i+1+i%2,i+2-i%2)
   else for(let i=1;i+1<corners;i++)three(i,i+1,0)
   for(let i=0;i<corners;i++)slot[order?order[i]:i]=0
   if(uvs)part.texture={...texture,uvs:Float32Array.from(spots),from,wrap}
  }
 }
 if(lines){
  if(!out.parts.some(p=>p.count))sorry('This model is made of points and lines and has no surfaces, so there is nothing that light could fall on.')
  remarks.add('Points and lines in this model were left out.')
 }
 return out.done(title,format)
}

// --- OBJ -----------------------------------------------------------------
function* linesOf(all){
 // Files from an old Mac end their lines with a return only.
 const end=all.includes('\n')?'\n':'\r'
 for(let from=0;from<all.length;){
  let line='',more=true
  while(more&&from<all.length){
   let to=all.indexOf(end,from)
   if(to<0)to=all.length
   const piece=all.slice(from,to).trim()
   from=to+1
   more=piece.endsWith('\\')
   line+=more?piece.slice(0,-1)+' ':piece
  }
  if(line&&line[0]!=='#')yield line
 }
}
function coloursOf(all,to){
 let m=null
 for(const line of linesOf(all)){
  const [key,...rest]=line.split(/\s+/),v=rest.map(Number)
  if(key==='newmtl')to.set(line.slice(6).trim(),m={})
  else if(!m)continue
  // Programs show these numbers as the colours of a screen.
  else if(key==='Kd')m.colour=triple(v,plain).map(light)
  else if(key==='Ke')m.emissive=triple(v,dark).map(light)
  else if(key==='map_Kd')m.picture=line.slice(6).trim().replace(/^(-\w+(\s+(on|off|[-+.\d]+))+\s+)+/,'')
 }
}
function fromObj(title,all,side){
 const P=[],T=[],N=[],C=[],lists=new Map(),known=new Map(),out=builder('y')
 let list=null,strongest=0
 const use=name=>{if(!lists.has(name))lists.set(name,bag(Int32Array));list=lists.get(name)}
 // The corners of a face, three numbers for each: place, texture, normal. Counted from
 // 1, or backwards from the last with a minus. 0: there is none. Read letter by letter,
 // since a large file has a million of these lines.
 const ring=[]
 function face(line){
  ring.length=0
  const had=[P.length/3,T.length/2,N.length/3],end=line.length
  for(let i=1;i<end;){
   let c=line.charCodeAt(i)
   if(c<=32){i++;continue}
   const q=[0,0,0]
   for(let k=0;c>32;k++){
    let v=0,sign=1,digits=0
    if(c===45){sign=-1;c=line.charCodeAt(++i)}
    while(c>=48&&c<=57){v=10*v+c-48;digits++;c=line.charCodeAt(++i)}
    if(k<3)q[k]=sign<0?had[k]-v+1:v
    // Whatever else stands here is not a corner.
    if(c>32&&c!==47||k===0&&!digits)outside()
    if(c===47){c=line.charCodeAt(++i);if(!(c>32))break}
   }
   ring.push(q[0],q[1],q[2])
  }
 }
 for(const line of linesOf(all)){
  if(line[0]==='f'&&line.charCodeAt(1)<=32){
   if(!list)use('')
   face(line)
   for(let i=3;i+5<ring.length;i+=3){
    if(list.n>=9*MOST)crowded()
    list.add(ring[0],ring[1],ring[2]);list.add(ring[i],ring[i+1],ring[i+2]);list.add(ring[i+3],ring[i+4],ring[i+5])
   }
   continue
  }
  const w=line.split(/\s+/),key=w[0]
  if(key==='v'){
   P.push(+w[1],+w[2],+w[3])
   if(w.length>6){
    while(C.length<P.length-3)C.push(1)
    for(let i=4;i<7;i++){const v=+w[i];C.push(v);if(v>strongest)strongest=v}
   }
  }else if(key==='vn')N.push(+w[1],+w[2],+w[3])
  else if(key==='vt')T.push(+w[1],+(w[2]??0))
  else if(key==='usemtl')use(line.slice(6).trim())
  else if(key==='mtllib'){
   const all=line.slice(6).trim(),files=side(all)||!w.slice(1).every(f=>/\.mtl$/i.test(f))?[all]:w.slice(1)
   for(const f of files){
    const bytes=side(f)
    if(bytes)coloursOf(text(bytes),known)
    else out.remarks.add('Its colours are in "'+base(f)+'", which is not here. Drop both files together to see them.')
   }
  }
 }
 if(P.length&&![...lists.values()].some(l=>l.n))sorry('This file has '+P.length/3+' points and no surfaces between them, so there is nothing that light could fall on.')
 while(C.length&&C.length<P.length)C.push(1)
 const count=P.length/3,heads=new Int32Array(count),share=strongest>1?255:1,ink=C.length?C.map(v=>light(v/share)):null
 for(const [name,{a,n}] of lists){
  if(!n)continue
  const m=known.get(name)??{},bytes=m.picture&&side(m.picture),mime=bytes&&mimeOf(bytes)
  if(m.picture&&!mime)out.remarks.add('Its picture "'+base(m.picture)+'" is not here, so it comes in a plain colour. Drop all its files together to see it.')
  let colour=m.colour??[...plain]
  // Exporters write black beside a picture and mean the picture.
  if(mime&&!colour.some(v=>v))colour=[1,1,1]
  const tint=ink&&!m.colour?[1,1,1]:colour,part=out.open({colour:tint,emissive:m.emissive??[...dark]},!!ink),from=out.count(),spots=[]
  // Corners with the same three numbers are one vertex: a short chain for each point.
  const next=[],ts=[],ns=[]
  const corner=k=>{
   const v=a[k]-1,t=a[k+1],q=a[k+2]
   if(!(v>=0&&v<count))outside()
   for(let e=heads[v];e;e=next[e-1])if(ts[e-1]===t&&ns[e-1]===q)return from+e-1
   next.push(heads[v]);ts.push(t);ns.push(q);heads[v]=next.length
   if(mime)spots.push(T[2*t-2]??0,1-(T[2*t-1]??0))
   out.vertex(P[3*v],P[3*v+1],P[3*v+2],N[3*q-3]??0,N[3*q-2]??0,N[3*q-1]??0,ink?tint[0]*ink[3*v]:tint[0],ink?tint[1]*ink[3*v+1]:tint[1],ink?tint[2]*ink[3*v+2]:tint[2])
   return from+next.length-1
  }
  for(let k=0;k<n;k+=9)out.triangle(corner(k),corner(k+3),corner(k+6))
  for(let k=0;k<n;k+=3)heads[a[k]-1]=0
  if(mime)part.texture={bytes,mime,uvs:Float32Array.from(spots),from,wrap:['repeat','repeat']}
 }
 return out.done(title,'obj')
}

// --- STL -----------------------------------------------------------------
const upright='The file does not say which way is up. We took z, as printers do.'
function fromStl(title,bytes){
 const d=viewOf(bytes),n=d.getUint32(80,true),out=builder('z')
 if(84+50*n>bytes.length)cut()
 if(n>MOST)crowded()
 out.open({colour:[...plain],emissive:[...dark]},false)
 for(let i=0,at=96;i<n;i++,at+=50){
  // The normal in front of the corners is often wrong or zero. The corners know better.
  const v=k=>out.vertex(d.getFloat32(at+k,true),d.getFloat32(at+k+4,true),d.getFloat32(at+k+8,true),0,0,0,...plain)
  out.triangle(v(0),v(12),v(24))
 }
 out.remarks.add(upright)
 return out.done(title,'stl')
}
function fromLetters(title,all){
 const out=builder('z'),v=[]
 let ended=false
 out.open({colour:[...plain],emissive:[...dark]},false)
 for(const line of linesOf(all)){
  const w=line.split(/\s+/),key=w[0].toLowerCase()
  if(key==='vertex'){
   if(w.length<4)cut()
   v.push(out.vertex(+w[1],+w[2],+w[3],0,0,0,...plain))
  }else if(key==='endloop'){
   if(v.length<3)cut()
   for(let i=1;i+1<v.length;i++)out.triangle(v[0],v[i],v[i+1])
   v.length=0
  }else ended=key==='endsolid'
 }
 if(v.length||!ended)cut()
 out.remarks.add(upright)
 return out.done(title,'stl')
}

// --- PLY -----------------------------------------------------------------
const i8=['getInt8',1],u8=['getUint8',1],i16=['getInt16',2],u16=['getUint16',2],i32=['getInt32',4],u32=['getUint32',4],f32=['getFloat32',4],f64=['getFloat64',8]
const kinds={char:i8,int8:i8,uchar:u8,uint8:u8,short:i16,int16:i16,ushort:u16,uint16:u16,int:i32,int32:i32,uint:u32,uint32:u32,float:f32,float32:f32,double:f64,float64:f64}
function fromPly(title,bytes){
 const head=latin(bytes,0,65536),end=/\bend_header[ \t]*(\r\n|\n|\r)/.exec(head)
 if(!end)cut()
 const elements=[]
 let format=''
 for(const line of head.slice(0,end.index).split(/[\r\n]+/)){
  const w=line.trim().split(/\s+/)
  if(w[0]==='format')format=w[1]
  else if(w[0]==='element')elements.push({name:w[1],count:+w[2],has:[]})
  else if(w[0]==='property'){
   const list=w[1]==='list',p={name:w[w.length-1],kind:kinds[w[list?3:1]],long:list?kinds[w[2]]:null}
   if(!p.kind||list&&!p.long||!elements.length)broken()
   elements[elements.length-1].has.push(p)
  }
 }
 const letters=format==='ascii',little=format==='binary_little_endian',d=viewOf(bytes)
 if(!letters&&!little&&format!=='binary_big_endian')broken()
 let at=end.index+end[0].length
 const next=letters?()=>{
  while(at<bytes.length&&bytes[at]<=32)at++
  if(at>=bytes.length)cut()
  let word=''
  while(at<bytes.length&&bytes[at]>32)word+=String.fromCharCode(bytes[at++])
  return +word
 }:([get,size])=>{
  const from=at
  at+=size
  if(at>bytes.length)cut()
  return d[get](from,little)
 }
 const points=elements.find(e=>e.name==='vertex'),faces=elements.find(e=>e.name==='face')
 if(!points)broken()
 if(!faces?.count)sorry('This is a cloud of '+points.count+' points and has no surfaces between them. A program like MeshLab can make a surface of it: save that as PLY and drop it here.')
 // Blender writes z as up and says who it is.
 const out=builder(/^comment.*blender/im.test(head.slice(0,end.index))?'z':'y'),index=names=>points.has.findIndex(p=>names.includes(p.name)&&!p.long)
 const where=['x','y','z'].map(k=>index([k])),across=['nx','ny','nz'].map(k=>index([k])),inks=[['red','r','diffuse_red'],['green','g','diffuse_green'],['blue','b','diffuse_blue']].map(index)
 if(where.includes(-1))broken()
 const lit=!across.includes(-1),inked=!inks.includes(-1),part=inked?[1,1,1]:plain
 const columns=[...where,...lit?across:[],...inked?inks:[]],wide=columns.length
 const ink=inked&&points.has[inks[0]].kind,whole=ink===u8?255:ink===u16?65535:1
 let table=null,slot=null
 out.open({colour:[...part],emissive:[...dark]},inked)
 for(const e of elements){
  // A count that the rest of the file cannot hold is a cut file, or a joke.
  const least=letters?2*e.has.length:e.has.reduce((s,p)=>s+(p.long??p.kind)[1],0)
  if(!(e.count>=0)||e.count*least>bytes.length-at+1)cut()
  if(!least)continue
  if(e===points){
   table=new Float64Array(wide*e.count);slot=new Int32Array(e.count)
   const row=new Float64Array(e.has.length)
   for(let i=0;i<e.count;i++){
    for(let k=0;k<e.has.length;k++){
     const p=e.has[k]
     if(p.long)for(let n=next(p.long);n>0;n--)next(p.kind)
     else row[k]=next(p.kind)
    }
    for(let k=0;k<wide;k++)table[wide*i+k]=row[columns[k]]
   }
   continue
  }
  const lists=e===faces?e.has.filter(p=>p.long):[],ring=lists.find(p=>/^vertex_ind/.test(p.name))??lists[0]
  if(e===faces&&(!ring||!table))broken()
  const c=lit?6:3
  const corner=v=>{
   if(!(v>=0&&v<slot.length))outside()
   if(!slot[v]){
    const k=wide*v,n=lit?k+3:-1
    slot[v]=1+out.vertex(table[k],table[k+1],table[k+2],lit?table[n]:0,lit?table[n+1]:0,lit?table[n+2]:0,...inked?[light(table[k+c]/whole),light(table[k+c+1]/whole),light(table[k+c+2]/whole)]:part)
   }
   return slot[v]-1
  }
  for(let i=0;i<e.count;i++)for(const p of e.has){
   let n=p.long?next(p.long):1
   if(p!==ring){for(;n>0;n--)next(p.kind);continue}
   if(n<3){for(;n>0;n--)next(p.kind);continue}
   const first=corner(next(p.kind))
   let last=corner(next(p.kind))
   for(n-=2;n>0;n--){const v=corner(next(p.kind));out.triangle(first,last,v);last=v}
  }
 }
 return out.done(title,'ply')
}

// --- colours from a picture ----------------------------------------------
const wrapped={repeat:u=>u-floor(u),clamp:u=>max(0,min(.9999999,u)),mirror:u=>{u=abs(u)%2;return u<1?u:max(0,1.9999999-u)}}
// Every vertex gets a colour of its own, so that a picture can change it.
function painted(mesh){
 if(mesh.colours)return mesh.colours
 const C=new Float32Array(mesh.positions.length)
 for(const p of mesh.parts)for(let i=p.first;i<p.first+p.count;i++)C.set(p.colour,3*mesh.indices[i])
 return C
}
// pixels: red, green, blue and alpha of each pixel, 0 to 255, as a canvas gives them. The
// page decodes part.texture.bytes (parts with the same picture share the same bytes).
// A corner takes the mean of the picture on the triangles around it, near itself: one
// pixel at the corner may be the edge of a patch, or the colour of its neighbour.
// room: so many triangles may be added where the picture changes within one. A crate has
// twelve triangles and would lose the picture on it. Then the result is a new mesh.
export function tint(mesh,index,pixels,width,height,room=0){
 let part=mesh.parts[index]
 if(!part?.texture||part.texture.done||!(width>0&&height>0)||pixels.length<4*width*height)return mesh
 const [wrapS,wrapT]=part.texture.wrap.map(w=>wrapped[w]??wrapped.repeat)
 // Many points on the triangle (a,b,c) of the picture: emit(share of b, share of c, pixel).
 const samples=(U,a,b,c,emit)=>{
  const u=U[2*a],v=U[2*a+1],bu=U[2*b]-u,bv=U[2*b+1]-v,cu=U[2*c]-u,cv=U[2*c+1]-v
  const n=max(1,min(8,ceil(sqrt(abs(bu*cv-bv*cu)*width*height/2))||1))
  for(let i=0;i<n;i++)for(let j=0;j<2*(n-i)-1;j++){
   const s=(i+(j%2?2/3:1/3))/n,t=((j>>1)+(j%2?2/3:1/3))/n
   // Whatever is not a number becomes the first pixel.
   emit(s,t,4*(min(width-1,floor(wrapS(u+s*bu+t*cu)*width))+width*min(height-1,floor(wrapT(v+s*bv+t*cv)*height)))|0)
  }
 }
 if(room>0){mesh=split(mesh,index,samples,pixels,floor(room));part=mesh.parts[index]}
 const {uvs,from}=part.texture,I=mesh.indices,sum=new Float64Array(4*uvs.length/2)
 for(let i=part.first;i<part.first+part.count;i+=3){
  const a=I[i]-from,b=I[i+1]-from,c=I[i+2]-from
  samples(uvs,a,b,c,(s,t,k)=>{
   // What is clear has a colour too, but nobody has ever seen it.
   const w=pixels[k+3]/255+.001,r=lights[pixels[k]],g=lights[pixels[k+1]],l=lights[pixels[k+2]]
   for(const [v,q] of [[a,w*(1-s-t)],[b,w*s],[c,w*t]]){sum[4*v]+=q*r;sum[4*v+1]+=q*g;sum[4*v+2]+=q*l;sum[4*v+3]+=q}
  })
 }
 const colours=painted(mesh),mean=[0,0,0]
 for(let v=0;v<uvs.length/2;v++)if(sum[4*v+3])for(let k=0;k<3;k++)mean[k]+=2*(colours[3*(from+v)+k]*=sum[4*v+k]/sum[4*v+3])/uvs.length
 mesh.colours=colours;part.colour=mean;part.texture.done=true
 return mesh
}
// Splits the triangles of a part into four, those first on which the picture varies most.
function split(mesh,index,samples,pixels,room){
 const {positions:P,normals:N,indices:I}=mesh,part=mesh.parts[index],{uvs,from}=part.texture,C=painted(mesh)
 // Vertices of their own: x y z, normal, colour, uv.
 const rows=[],row=v=>[...P.subarray(3*v,3*v+3),...N?N.subarray(3*v,3*v+3):dark,...C.subarray(3*v,3*v+3),uvs[2*(v-from)],uvs[2*(v-from)+1]]
 for(let v=from;v<from+uvs.length/2;v++)rows.push(row(v))
 const between=(a,b)=>rows.push(rows[a].map((v,k)=>(v+rows[b][k])/2))-1
 const worth=t=>{
  const [a,b,c]=t.map(v=>rows[v]),U=[a[9],a[10],b[9],b[10],c[9],c[10]],m=[0,0,0]
  let n=0,square=0
  samples(U,0,1,2,(s,q,k)=>{n++;for(let j=0;j<3;j++){const v=pixels[k+j]/255;m[j]+=v;square+=v*v}})
  const spread=square/n-(m[0]*m[0]+m[1]*m[1]+m[2]*m[2])/n/n,e=over([b[0]-a[0],b[1]-a[1],b[2]-a[2],c[0]-a[0],c[1]-a[1],c[2]-a[2]],0,3)
  // Differences that nobody sees are not worth a triangle.
  return spread>.0004?spread*sqrt(e[0]*e[0]+e[1]*e[1]+e[2]*e[2]):0
 }
 let list=[]
 for(let i=part.first;i<part.first+part.count;i+=3){const t=[I[i]-from,I[i+1]-from,I[i+2]-from];list.push([worth(t),t])}
 for(let round=0;round<9&&room>=3;round++){
  // In each round only those that are much worse than what is left over in the end.
  const order=list.map((q,i)=>i).filter(i=>list[i][0]).sort((a,b)=>list[b][0]-list[a][0]||a-b)
  if(!order.length)break
  const least=list[order[0]][0]/16,chosen=new Set()
  for(const i of order)if(room>=3&&list[i][0]>=least){chosen.add(i);room-=3}
  list=list.flatMap((q,i)=>{
   if(!chosen.has(i))return [q]
   const [a,b,c]=q[1],d=between(a,b),e=between(b,c),f=between(c,a)
   return [[a,d,f],[d,b,e],[f,e,c],[d,e,f]].map(t=>[worth(t),t])
  })
 }
 // Every triangle keeps its corners for itself, or the picture would run into one again.
 const out=builder(null)
 mesh.parts.forEach((p,k)=>{
  const made=out.open(p,true),first=out.count(),spots=[]
  if(k===index){
   for(const [,t] of list)out.triangle(...t.map(v=>{const q=rows[v];spots.push(q[9],q[10]);return out.vertex(...q.slice(0,9))}))
   made.texture={...p.texture,uvs:Float32Array.from(spots),from:first}
   return
  }
  const seen=new Map(),T=p.texture&&!p.texture.done?p.texture:null
  const corner=v=>{
   if(!seen.has(v)){
    seen.set(v,out.vertex(P[3*v],P[3*v+1],P[3*v+2],N?N[3*v]:0,N?N[3*v+1]:0,N?N[3*v+2]:0,C[3*v],C[3*v+1],C[3*v+2]))
    if(T)spots.push(T.uvs[2*(v-T.from)],T.uvs[2*(v-T.from)+1])
   }
   return seen.get(v)
  }
  for(let i=p.first;i<p.first+p.count;i+=3)out.triangle(corner(I[i]),corner(I[i+1]),corner(I[i+2]))
  if(p.texture)made.texture=T?{...T,uvs:Float32Array.from(spots),from:first}:p.texture
 })
 return {...out.done(mesh.name,mesh.format),remarks:mesh.remarks}
}

// --- how large it is -----------------------------------------------------
const long=m=>m>=10?round(m)+' m':m>=1?+m.toFixed(1)+' m':m>=.01?round(100*m)+' cm':+(1000*m).toFixed(1)+' mm'
export function guess(mesh){
 const size=mesh.hi.map((v,i)=>v-mesh.lo[i]),side=max(...size),f=mesh.format
 const high=scale=>'so it is '+long(size[1]*scale)+' high.'
 if(f==='picture')return {scale:1,why:'A picture has no size of its own, '+high(1)}
 if(f==='glb'||f==='gltf')return {scale:1,why:'glTF files count in metres, '+high(1)}
 const start=(f==='ply'?'A ':'An ')+f.toUpperCase()+' file does not say its unit. This one is '+ +side.toPrecision(3)+' long, '
 // A printer thinks in millimetres, and nobody prints a house. A figure drawn in
 // centimetres is about 180 of them, a machine drawn in millimetres some thousands.
 const [scale,unit]=f==='stl'?side>5?[.001,'millimetres']:[1,'metres']:f==='obj'?side>1000?[.001,'millimetres']:side>20?[.01,'centimetres']:[1,'metres']:side>100?[.001,'millimetres']:[1,'metres']
 return {scale,why:start+'most likely '+unit+', '+high(scale)}
}
export function sized(mesh,scale){
 if(scale===1)return mesh
 return {...mesh,positions:mesh.positions.map(v=>v*scale),lo:mesh.lo.map(v=>Math.fround(v*scale)),hi:mesh.hi.map(v=>Math.fround(v*scale))}
}

// --- fewer triangles -----------------------------------------------------
const power=n=>{let p=16;while(p<n)p*=2;return p}
// At most so many triangles (never below 12). The corners in one cell of a grid become
// one, and the grid gets finer until the number is just met. The new corner lies where
// the planes of the old triangles meet best, so a roof keeps its ridge and a box its
// corners. Every part keeps its own colours. The same mesh gives the same again.
export function fit(mesh,most){
 most=max(12,floor(most)||0)
 if(mesh.triangles<=most)return mesh
 const {positions:P,indices:I,normals:N,colours:C,lo,hi}=mesh,n=P.length/3,size=hi.map((v,i)=>v-lo[i]),side=max(...size)
 const table=new Int32Array(power(2*n)),keys=new Int32Array(n),cell=new Int32Array(n),mask=table.length-1
 const seen=new Int32Array(power(4*most)),last=seen.length-1,kept=new Int32Array(4*most)
 let clusters=0,step=0,g=null
 // Says how many triangles a grid of so many cells leaves, or Infinity as soon as it is
 // too many. Two that lie on each other count once.
 function gather(cells){
  step=side/cells;g=size.map(s=>max(1,min(cells,ceil(s/step-1e-6))))
  table.fill(0);seen.fill(0);clusters=0
  for(let v=0;v<n;v++){
   const i=min(g[0]-1,floor((P[3*v]-lo[0])/step)),j=min(g[1]-1,floor((P[3*v+1]-lo[1])/step)),k=min(g[2]-1,floor((P[3*v+2]-lo[2])/step)),key=i+g[0]*(j+g[1]*k)
   let h=imul(key,0x9e3779b1);h=(h^h>>>15)&mask
   while(table[h]&&keys[table[h]-1]!==key)h=h+1&mask
   if(!table[h]){keys[clusters]=key;table[h]=++clusters}
   cell[v]=table[h]-1
  }
  let m=0
  for(let t=0;t<I.length;t+=3){
   const a=cell[I[t]],b=cell[I[t+1]],c=cell[I[t+2]]
   if(a===b||b===c||a===c)continue
   const x=min(a,b,c),z=max(a,b,c),y=a+b+c-x-z
   let h=imul(x,73856093)^imul(y,19349663)^imul(z,83492791),q=0
   h=(h^h>>>15)&last
   for(;seen[h];h=h+1&last){
    q=4*(seen[h]-1)
    const d=kept[q],e=kept[q+1],f=kept[q+2],r=min(d,e,f),s=max(d,e,f)
    if(r===x&&s===z&&d+e+f-r-s===y)break
   }
   if(seen[h])continue
   if(m===most)return Infinity
   q=4*m;kept[q]=a;kept[q+1]=b;kept[q+2]=c;kept[q+3]=t;seen[h]=++m
  }
  return m
 }
 let good=1,bad=4
 while(bad<=1024&&gather(bad)<=most){good=bad;bad*=2}
 bad=min(bad,1025)
 while(bad-good>1){const mid=good+bad>>1;if(gather(mid)<=most)good=mid;else bad=mid}
 const left=gather(good)

 const area=new Float64Array(I.length/3),flat=new Float64Array(I.length),middle=new Float64Array(4*clusters),tiny=side*side*1e-14
 for(let t=0;t<I.length;t+=3){
  const a=3*I[t],b=3*I[t+1],c=3*I[t+2],x=P[b]-P[a],y=P[b+1]-P[a+1],z=P[b+2]-P[a+2],u=P[c]-P[a],v=P[c+1]-P[a+1],w=P[c+2]-P[a+2]
  const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u,l=sqrt(nx*nx+ny*ny+nz*nz)
  area[t/3]=l+tiny
  if(l){flat[t]=nx/l;flat[t+1]=ny/l;flat[t+2]=nz/l}
  for(let j=0;j<3;j++){
   const v=I[t+j],q=4*cell[v]
   for(let k=0;k<3;k++)middle[q+k]+=(l+tiny)*P[3*v+k]
   middle[q+3]+=l+tiny
  }
 }
 for(let q=0;q<middle.length;q+=4)for(let k=0;k<3;k++)middle[q+k]/=middle[q+3]
 // The planes through each cell: the sums of n*n and of n times its distance from the middle.
 const planes=new Float64Array(9*clusters),across=new Float64Array(3*clusters)
 for(let t=0;t<I.length;t+=3){
  const w=area[t/3],x=flat[t],y=flat[t+1],z=flat[t+2],p=3*I[t],d=x*P[p]+y*P[p+1]+z*P[p+2]
  for(let j=0;j<3;j++){
   const v=I[t+j],c=cell[v],q=9*c,m=4*c,e=w*(d-x*middle[m]-y*middle[m+1]-z*middle[m+2])
   planes[q]+=w*x*x;planes[q+1]+=w*x*y;planes[q+2]+=w*x*z;planes[q+3]+=w*y*y;planes[q+4]+=w*y*z;planes[q+5]+=w*z*z
   planes[q+6]+=e*x;planes[q+7]+=e*y;planes[q+8]+=e*z
   for(let k=0;k<3;k++)across[3*c+k]+=w*(N&&(N[3*v]||N[3*v+1]||N[3*v+2])?N[3*v+k]:flat[t+k])
  }
 }
 const Q=new Float64Array(3*clusters)
 for(let c=0;c<clusters;c++){
  const q=9*c,e=.0002*(planes[q]+planes[q+3]+planes[q+5]),a=planes[q]+e,b=planes[q+1],d=planes[q+2],f=planes[q+3]+e,h=planes[q+4],i=planes[q+5]+e,x=planes[q+6],y=planes[q+7],z=planes[q+8]
  const A=f*i-h*h,B=d*h-b*i,D=b*h-d*f,det=a*A+b*B+d*D,E=a*i-d*d,F=b*d-a*h,G=a*f-b*b
  const move=det>0?[(A*x+B*y+D*z)/det,(B*x+E*y+F*z)/det,(D*x+F*y+G*z)/det]:dark,key=keys[c],at=[key%g[0],floor(key/g[0])%g[1],floor(key/g[0]/g[1])]
  // It stays in its cell, so nothing sticks out of the box of the whole.
  for(let k=0;k<3;k++)Q[3*c+k]=min(hi[k],lo[k]+(at[k]+1)*step,max(lo[k]+at[k]*step,middle[4*c+k]+move[k]))
  const l=sqrt(across[3*c]**2+across[3*c+1]**2+across[3*c+2]**2)||1
  for(let k=0;k<3;k++)across[3*c+k]/=l
 }
 // The far ends of a round thing lie a little inside its cells. The box stays as it was.
 const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity]
 for(let i=0;i<4*left;i++)if(i%4<3)for(let k=0;k<3;k++){const v=Q[3*kept[i]+k];if(v<low[k])low[k]=v;if(v>high[k])high[k]=v}
 for(let k=0;k<3;k++)if(high[k]-low[k]>.5*size[k]&&size[k])for(let c=0;c<clusters;c++)Q[3*c+k]=lo[k]+(Q[3*c+k]-low[k])*size[k]/(high[k]-low[k])

 const out=builder(null),slot=new Int32Array(clusters),ink=new Float64Array(4*clusters)
 let i=0
 for(const p of mesh.parts){
  const end=p.first+p.count
  if(i>=left||kept[4*i+3]>=end)continue
  out.open({colour:p.colour,emissive:p.emissive},!!C)
  slot.fill(0)
  if(C){
   ink.fill(0)
   for(let t=p.first;t<end;t++){const v=I[t],q=4*cell[v],w=area[floor(t/3)];for(let k=0;k<3;k++)ink[q+k]+=w*C[3*v+k];ink[q+3]+=w}
  }
  for(;i<left&&kept[4*i+3]<end;i++){
   let [a,b,c,t]=kept.subarray(4*i,4*i+4),f=over([Q[3*b]-Q[3*a],Q[3*b+1]-Q[3*a+1],Q[3*b+2]-Q[3*a+2],Q[3*c]-Q[3*a],Q[3*c+1]-Q[3*a+1],Q[3*c+2]-Q[3*a+2]],0,3)
   const l=sqrt(f[0]*f[0]+f[1]*f[1]+f[2]*f[2])
   if(l<=side*side*1e-12)continue
   // Moved corners can turn a small triangle over. It looks where it looked before.
   if(f[0]*flat[t]+f[1]*flat[t+1]+f[2]*flat[t+2]<0){[b,c]=[c,b];f=f.map(v=>-v)}
   f=f.map(v=>v/l)
   out.triangle(...[a,b,c].map(c=>{
    const colour=C?[ink[4*c]/ink[4*c+3],ink[4*c+1]/ink[4*c+3],ink[4*c+2]/ink[4*c+3]]:p.colour,u=across.subarray(3*c,3*c+3)
    // Around an edge the mean of the normals would make a ball of a box.
    if(u[0]*f[0]+u[1]*f[1]+u[2]*f[2]<.75)return out.vertex(Q[3*c],Q[3*c+1],Q[3*c+2],...f,...colour)
    if(!slot[c])slot[c]=1+out.vertex(Q[3*c],Q[3*c+1],Q[3*c+2],...u,...colour)
    return slot[c]-1
   }))
  }
 }
 // Leaves and confetti can vanish between the cells altogether.
 if(!out.parts.some(p=>p.count))return crate(mesh)
 return {...out.done(mesh.name,mesh.format),remarks:mesh.remarks}
}
// The box around a mesh, each side in the mean colour of what looks that way.
export function crate(mesh){
 const {positions:P,indices:I,colours:C,lo,hi}=mesh,sums=Array.from({length:7},()=>[0,0,0,0]),glow=[0,0,0]
 for(const p of mesh.parts)for(let i=p.first;i<p.first+p.count;i+=3){
  const [a,b,c]=[3*I[i],3*I[i+1],3*I[i+2]],f=over([P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2],P[c]-P[a],P[c+1]-P[a+1],P[c+2]-P[a+2]],0,3)
  const w=sqrt(f[0]*f[0]+f[1]*f[1]+f[2]*f[2]),size=f.map(abs),k=size[1]>=size[0]&&size[1]>=size[2]?1:size[0]>=size[2]?0:2
  for(const s of [sums[2*k+(f[k]>0?1:0)],sums[6]]){for(let j=0;j<3;j++)s[j]+=w*(C?(C[a+j]+C[b+j]+C[c+j])/3:p.colour[j]);s[3]+=w}
  for(let j=0;j<3;j++)glow[j]+=w*p.emissive[j]
 }
 const mean=q=>q[3]?q.slice(0,3).map(v=>v/q[3]):[...plain],out=builder(null)
 out.open({colour:mean(sums[6]),emissive:glow.map(v=>v/(sums[6][3]||1))},true)
 for(let k=0;k<3;k++)for(const up of [0,1]){
  const u=(k+1)%3,v=(k+2)%3,colour=mean(sums[2*k+up][3]?sums[2*k+up]:sums[6]),n=[0,0,0]
  n[k]=up?1:-1
  const q=[[0,0],[1,0],[1,1],[0,1]].map(([s,t])=>{const p=[0,0,0];p[k]=(up?hi:lo)[k];p[u]=(s?hi:lo)[u];p[v]=(t?hi:lo)[v];return out.vertex(...p,...n,...colour)})
  if(!up)q.reverse()
  out.triangle(q[0],q[1],q[2]);out.triangle(q[0],q[2],q[3])
 }
 return {...out.done(mesh.name,mesh.format),remarks:mesh.remarks}
}
// For near, middle and far. The mesh should be in metres by now: a ray does not find a
// triangle whose sides span less than a square millimetre (see det in optics/street.h),
// so a small thing gets no more triangles than its surface can carry.
export function levels(mesh){
 const {positions:P,indices:I}=mesh
 let area=0
 for(let i=0;i<I.length;i+=3){
  const [a,b,c]=[3*I[i],3*I[i+1],3*I[i+2]],f=over([P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2],P[c]-P[a],P[c+1]-P[a+1],P[c+2]-P[a+2]],0,3)
  area+=sqrt(f[0]*f[0]+f[1]*f[1]+f[2]*f[2])/2
 }
 const near=fit(mesh,min(4000,area/5e-6)),middle=fit(near,800),tenth=floor(near.triangles/10)
 // A few dozen triangles cut down to three would be rubble. A box says more.
 return [near,middle,near.triangles<=12?near:tenth<40?crate(near):fit(near,min(120,tenth))]
}

// --- solids --------------------------------------------------------------
// Emits one solid of 16 words for each triangle, always in the same Float32Array, about
// the foot point: the middle of the box in x and z, its lowest point at 0. Returns their
// number. What glows is as light as its glow, since a facet has no lamp in it.
export function facets(mesh,emit,substance=0){
 const {positions:P,normals:N,colours:C,indices:I,lo,hi}=mesh,X=(lo[0]+hi[0])/2,Y=lo[1],Z=(lo[2]+hi[2])/2,q=new Float32Array(16)
 let count=0
 for(const p of mesh.parts)for(let i=p.first;i<p.first+p.count;i+=3){
  const v=[I[i],I[i+1],I[i+2]],[a,b,c]=v.map(k=>[P[3*k]-X,P[3*k+1]-Y,P[3*k+2]-Z]),f=over([b[0]-a[0],b[1]-a[1],b[2]-a[2],c[0]-a[0],c[1]-a[1],c[2]-a[2]],0,3)
  if(!(f[0]||f[1]||f[2]))continue
  const inks=v.map(k=>[0,1,2].map(j=>min(1,(C?C[3*k+j]:p.colour[j])+p.emissive[j])))
  if(facets.smooth)smoothWords(q,a,b,c,...v.map(k=>N&&(N[3*k]||N[3*k+1]||N[3*k+2])?[N[3*k],N[3*k+1],N[3*k+2]]:f),...inks,substance)
  else{
   // Type 21: three corners, a colour from 1 on, and the words 7, 11, 14 and 15 are 0.
   q.fill(0)
   q[0]=a[0];q[1]=a[1];q[2]=a[2];q[3]=21;q[4]=b[0];q[5]=b[1];q[6]=b[2];q[8]=c[0];q[12]=c[1];q[13]=c[2]
   q[9]=[0,1,2].reduce((k,j)=>256*k+round(255*sqrt((inks[0][j]+inks[1][j]+inks[2][j])/3)),0)+1
   q[10]=200+substance
  }
  emit(q);count++
 }
 return count
}
// false: flat facets, type 21. true: smooth ones with a colour at each corner, type 26.
facets.smooth=false
// The words of type 26 as section 9 of the contract has them. skinWords of dist/skin.js
// (skin-words.js) replaces this function as soon as it is in the tree: same words, and
// there the array and a place in it come first.
function smoothWords(q,a,b,c,na,nb,nc,ca,cb,cc,substance){
 const normal=([x,y,z])=>{
  const s=2047/(abs(x)+abs(y)+abs(z)||1)
  let u=x*s,v=z*s
  if(y<0)[u,v]=[(2047-abs(v))*(u<0?-1:1),(2047-abs(u))*(v<0?-1:1)]
  return round(u)+2047+4096*(round(v)+2047)
 }
 const step=(v,n)=>round(n*sqrt(max(0,min(1,v)))),colour=([r,g,b])=>2048*step(r,31)+32*step(g,63)+step(b,31),third=colour(cc)
 q[0]=a[0];q[1]=a[1];q[2]=a[2];q[3]=26;q[4]=b[0];q[5]=b[1];q[6]=b[2];q[8]=c[0];q[12]=c[1];q[13]=c[2]
 q[7]=normal(na);q[14]=normal(nb);q[15]=normal(nc)
 q[9]=colour(ca)+65536*(third>>8);q[11]=colour(cb)+65536*(third&255);q[10]=200+substance
}

// --- a picture -----------------------------------------------------------
// Sums of light and cover on a coarser grid. from: four numbers for each cell.
function coarser(from,w,h,W,H){
 const out=new Float64Array(4*W*H),n=new Float64Array(W*H)
 for(let y=0,j=0;y<h;y++){
  while(floor((j+1)*h/H)<=y)j++
  for(let x=0,i=0;x<w;x++){
   while(floor((i+1)*w/W)<=x)i++
   const k=j*W+i,q=4*(y*w+x)
   out[4*k]+=from[q];out[4*k+1]+=from[q+1];out[4*k+2]+=from[q+2];out[4*k+3]+=from[q+3];n[k]++
  }
 }
 for(let k=0;k<n.length;k++)for(let j=0;j<4;j++)out[4*k+j]/=n[k]
 return out
}
// A picture as an upright panel of its own proportion, `tall` metres high, that looks
// north like everything at yaw 0. Who stands before it has east at the left hand, so
// the left edge of the picture lies at +x. It is made of rectangles of one colour, each
// with four vertices and two triangles, as fine as `most` triangles allow. What is
// clear stays open.
export function board(rgba,width,height,most=2000,tall=1){
 if(!(width>=1&&height>=1)||!(rgba?.length>=4*width*height))return {error:'This picture is empty or damaged. Please try another one.'}
 const edge=max(width,height),cells=g=>[max(1,min(width,round(width*g/edge))),max(1,min(height,round(height*g/edge)))],fine=min(edge,512),[w,h]=cells(fine)
 // The large picture is walked once, a row at a time, and all grids are made from the small one.
 const first=new Float64Array(4*w*h),n=new Float64Array(w*h)
 for(let y=0,j=0;y<height;y++){
  while(floor((j+1)*height/h)<=y)j++
  for(let x=0,i=0;x<width;x++){
   while(floor((i+1)*width/w)<=x)i++
   const k=j*w+i,q=4*(y*width+x),a=rgba[q+3]/255
   first[4*k]+=a*lights[rgba[q]];first[4*k+1]+=a*lights[rgba[q+1]];first[4*k+2]+=a*lights[rgba[q+2]];first[4*k+3]+=a;n[k]++
  }
 }
 for(let k=0;k<n.length;k++)for(let j=0;j<4;j++)first[4*k+j]/=n[k]
 const limit=max(1,floor(most/2))
 function rectangles(g){
  const W=min(w,max(1,round(w*g/fine))),H=min(h,max(1,round(h*g/fine))),grid=g===fine?first:coarser(first,w,h,W,H),keys=new Int32Array(W*H),list=[]
  // Colours that the eye takes for one are one: 32 steps for each.
  for(let k=0;k<keys.length;k++){const a=grid[4*k+3];keys[k]=a<.5?0:[0,1,2].reduce((s,j)=>32*s+round(31*sqrt(min(1,grid[4*k+j]/a))),1)}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const key=keys[y*W+x]
   if(!key)continue
   if(list.length===limit)return null
   let X=x+1,Y=y+1
   while(X<W&&keys[y*W+X]===key)X++
   for(let same=true;same&&Y<H;){for(let i=x;i<X&&same;i++)same=keys[Y*W+i]===key;if(same)Y++}
   const sum=[0,0,0,0]
   for(let j=y;j<Y;j++)for(let i=x;i<X;i++){keys[j*W+i]=0;for(let k=0;k<4;k++)sum[k]+=grid[4*(j*W+i)+k]}
   list.push([floor(x*w/W)/w,floor(y*h/H)/h,floor(X*w/W)/w,floor(Y*h/H)/h,sum.slice(0,3).map(v=>v/sum[3])])
  }
  return list
 }
 let list=rectangles(fine)
 if(!list){
  let good=1,bad=fine
  list=rectangles(1)
  while(bad-good>1){const mid=good+bad>>1,l=rectangles(mid);if(l){good=mid;list=l}else bad=mid}
 }
 if(!list.length)return {error:'This picture is clear all over, so there is nothing to see. Please try another one.'}
 const out=builder(null),wide=tall*width/height,mean=[0,0,0]
 let whole=0
 for(const [x,y,X,Y,c] of list){const a=(X-x)*(Y-y);whole+=a;for(let k=0;k<3;k++)mean[k]+=a*c[k]}
 out.open({colour:mean.map(v=>v/whole),emissive:[...dark]},true)
 for(const [x,y,X,Y,c] of list){
  const [a,b,d,e]=[[x,Y],[x,y],[X,y],[X,Y]].map(([u,v])=>out.vertex((.5-u)*wide,(1-v)*tall,0,0,0,1,...c))
  out.triangle(a,b,d);out.triangle(a,d,e)
 }
 return out.done('Picture','picture')
}
