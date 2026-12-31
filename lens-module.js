import {imageRef,imageBytes} from './print-asset.js?v=a24778a34563'
import {tagActor,tagInstance,tagBed} from './actor-id.js?v=a24778a34563'
import {maxPacket,packetSize as packetWords} from './practical.js?v=a24778a34563'
import {sectionOnly} from './transport.js?v=a24778a34563'
import {wingCharts,wingWords} from './wing.js?v=a24778a34563'
import {installPlanet} from './earth-film.js?v=a24778a34563'
// Feature detection uses an empty module returning i8x16.splat(0).
// Old engines download just the scalar binary. Both have the same ABI.
const probe=new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,
 10,8,1,6,0,65,0,253,15,11])
const accelerated=new WeakSet()
export const lensKernel=module=>accelerated.has(module)?'SIMD128':'Scalar'
async function load(path){
 const response=await fetch(path)
 if(!response.ok)throw Error('Camera module unavailable ('+response.status+')')
 return WebAssembly.compile(await response.arrayBuffer())
}
export async function loadLens(){
 if(WebAssembly.validate(probe)){
   try{
     const module=await load('./lens.wasm?v=a24778a34563')
     accelerated.add(module)
     return module
   }catch(error){
     if(!(error instanceof WebAssembly.CompileError))throw error
   }
 }
 return load('./lens-scalar.wasm?v=a24778a34563')
}

// Keep this binding dependency-free. Trace workers need the compiled lens
// and packed scene buffers, without loading the scene editors and generators.
export function engine(wasm){
  // The portrait, a local textile and the Earth atlas are mutually
  // exclusive users of one WASM allocation. Replacing a resident image
  // does not change the bound portrait or expose private fabric pixels.
  let coast,portrait,art,resident,chartImage,chartValid,surveyWords,groundWords
  const instance=new WebAssembly.Instance(wasm,{wasi_snapshot_preview1:{proc_exit(){},random_get(){return 1}}});
  const api=instance.exports;
  let data,pixels,albedo
  // Growing the memory detaches every view, see earthSurvey().
  function bind(){
    data=new Float32Array(api.memory.buffer,api.input(),maxPacket)
    pixels=new Float32Array(api.memory.buffer,api.output(),512*512*3)
    albedo=new Uint8Array(api.memory.buffer,api.portrait(),4194304)
  }
  bind()
  // The table of what stands or moves. A scene with more than a full street makes it larger.
  function room(table,words){
    const at=api[table](words)
    if(!at)throw new RangeError('This scene holds more than there is room for.')
    if(data.buffer!==api.memory.buffer)bind()
    return new Float32Array(api.memory.buffer,at,Math.max(words,4))
  }
  function bindImage(image){
    if(!coast&&resident===image)return
    if(image)albedo.set(imageBytes(image))
    else albedo.fill(0)
    resident=image
    coast=null
  }
  const counters=()=>new Uint32Array(api.memory.buffer,api.getFlux(),384*384*3)
  let instances,patches,actorBuffer,loadedVeins,packetSize=1408
  return {
   photons(first,length){
     if(data[1]!==4||!Number.isInteger(first)||!Number.isInteger(length)||first<0||length<0||first+length>384*384*4)
       throw RangeError('Invalid light sample range')
     api.photonSlice(first,length)
     return counters().slice()
   },
   installFlux(bins){
     const target=counters()
     if(data[1]!==4||!(bins instanceof Uint32Array)||bins.length!==target.length)
       throw RangeError('Invalid light sample counters')
     target.set(bins)
     api.installFlux()
   },
   prepare(shared=false,w=0,h=0,deviceLight=false,reuseSky=false){
     // Preparation can omit the reference photon pass without changing
     // the camera's quick/quality flag or keeping a mutable pose override.
     const gpuLight=deviceLight&&data[1]===4,quick=data[1026]
     if(gpuLight)data[1026]=1
     const planes=api.prepare()
     data[1026]=quick
     const copy=(addr,n)=>{const a=new Float32Array(api.memory.buffer,addr,n);return shared?a:a.slice()};
     const obj={params:data.slice(0,packetSize)};
     // The beam finds the hairs and veins of a wing in its rest chart.
     if(data[1324]!==11&&data[1366]>0&&data[1372]>0&&data[1373]<1)obj.sites=new Uint32Array(wingCharts().slice().buffer)
     if(sectionOnly(data)&&w&&h){
       // The packed motion grid has fewer pixels at the edges. Load
       // every model resolvable at the highest (tracked) ray density.
       const grid=data[1033]===1&&data[1092]>0
       const n=grid?api.sectionData(Math.max(w,data[1092]),Math.max(h,data[1093])):api.sectionData(w,h)
       if(n<16||n>pixels.length)throw Error('Invalid scientific model')
       // A GPU carves the relief of a slide by itself (carve in dist/gpu.js).
       obj.model=copy(api.output(),n)
       return obj
     }
     if(data[1]<6){
       obj.planes=copy(planes,32*76);
       if(!reuseSky)obj.sky=copy(api.getSky(),2048*281*3);
       if(gpuLight)obj.gpuLight=true
       else obj.flux=copy(api.getFlux(),data[1]===4?384*384*3:4)
     }
     return obj
   },
   batch(w,h,y,rows,first,n){
     if(w*rows>65536)throw RangeError('Strip too large');
     const addr=api.renderBatch(w,h,y,rows,first,n);
     return new Float32Array(api.memory.buffer,addr,w*rows*3).slice()
   },
   setPrints(bytes){
     const size=18*320*180
     if(bytes.byteLength>size*4||bytes.byteLength%4)throw RangeError('Invalid gallery atlas')
     const src=new Uint8Array(bytes.buffer,bytes.byteOffset,bytes.byteLength)
     const rgb=new Uint8Array(api.memory.buffer,api.letters()+98304,size*3)
     let j=0
     for(let i=0;i<src.length;i+=4){
       rgb[j++]=src[i];rgb[j++]=src[i+1];rgb[j++]=src[i+2]
     }
     rgb.fill(0,j)
   },
   setTraversal(offset,nodes){
    const city=room('blocks',nodes&&offset?offset+nodes.length:0)
    if(offset)city.set(nodes,offset);
    city[2]=offset
   },
   instance(nodes,vertices,offset=0){
    if(nodes)new Float32Array(api.memory.buffer,api.detailBlocks(),5242880).set(nodes)
    if(vertices)new Float32Array(api.memory.buffer,api.detailVerts(),1048576).set(vertices,offset)
   },
   planet({atlas,chart,survey,ground}){
    // A worker receives the packed words, a direct caller both levels.
    const words=survey?.base??survey
    if(words&&words!==surveyWords){
      const at=api.earthSurvey()
      if(data.buffer!==api.memory.buffer)bind()
      if(at)new Uint32Array(api.memory.buffer,at,words.length).set(words)
      surveyWords=words
    }
    const around=ground?.words??ground
    if(around&&around!==groundWords){
      const at=api.earthGround(around.length)
      if(data.buffer!==api.memory.buffer)bind()
      if(at)new Uint32Array(api.memory.buffer,at,around.length).set(around)
      groundWords=around
    }
    if(atlas&&atlas!==coast){installPlanet(api,atlas);coast=atlas;resident=art=undefined}
    if(chart&&chart!==chartImage){chartImage=chart;chartValid=false}
   },
   // Single solids of the resident tree, each with its place and its words.
   rewrite(list){
    const memory=room('blocks',instances?.length??0)
    for(const [k,words] of list){memory.set(words,k);if(instances)(instances.source??instances).set(words,k)}
   },
   upload(blocks,actors,letters,texture){
    const traversal=blocks?.traversal
    if(blocks?.planet)this.planet(blocks.planet)
    if(blocks?.detail)this.instance(blocks.detail,blocks.vertices)
    if(blocks)patches=blocks.patches
    blocks=blocks?.source||blocks
    if(blocks)instances=blocks
    if(!blocks&&texture)portrait=texture
    if(blocks)art=texture??imageRef(blocks)
    if(blocks)room('blocks',blocks.length).set(blocks)
    if(traversal)this.setTraversal(blocks.length,traversal)
    if(actors?.updates){
      const cells=new Uint32Array(api.memory.buffer,api.detailBlocks(),5242880)
      const delta=actors.updates
      for(let i=0;i<delta.length;i+=2)cells[delta[i]]=delta[i+1]
    }else if(actors?.display){
      new Uint32Array(api.memory.buffer,api.detailBlocks(),5242880).set(actors.display)
    }else if(actors===null){
      // Omitted data reuses the current hierarchy. An explicitly empty
      // actor packet must never expose leaves from the preceding pose.
      actorBuffer=null
      room('actors',4).fill(0)
    }else if(actors){
      actorBuffer=actors
      room('actors',actors.length).set(actors)
    }
    if(letters)new Uint8Array(api.memory.buffer,api.letters(),98304).set(letters)
  },set(p,image=art){
    packetSize=Math.max(1408,p.length)
    if(p.length<packetWords(0))data.fill(0,Math.max(1280,p.length),packetWords(0))
    data.set(p)
    // Studio sky generation and survey chart data share storage.
    // The immutable chart survives a detour through a different setup.
    if(p[1]<6)chartValid=false
    if(p[1800]&&p[1823]>=2&&chartImage&&!chartValid){
      new Uint8Array(api.memory.buffer,api.surveyChart(),4194304).set(chartImage)
      chartValid=true
    }
    if(p[1]===8){
      if(image)portrait=image
      bindImage(portrait)
    }else if(p[1]===10&&p[93])bindImage(image)
    if((p[1]===7||p[1084]>0)&&!loadedVeins){
      new Float32Array(api.memory.buffer,api.venation(),wingWords).set(wingCharts())
      loadedVeins=true
    }
    api.setup()},get pixels(){return pixels},render:api.render,pick(x,y,w,h,surface=false){api.pick(x,y,w,h,+surface)
    const hit=pixels.slice(0,12)
    if(pixels[43]>0)hit.panes=[pixels[42],pixels[43]]
    hit.ray=Array.from(pixels.subarray(44,50))
    if(pixels[16]<0){
      hit.local=Array.from(pixels.subarray(13,20))
      if(pixels[16]===-3)hit.local.push(...pixels.subarray(28,38))
    }else if(pixels[16])hit.local=Array.from(pixels.subarray(13,17))
    tagBed(patches,hit,pixels[12])
    if(pixels[27]>=0)tagInstance(instances,hit,pixels[27])
    if(pixels[41])hit.actorRest=Array.from(pixels.subarray(38,41))
    if(pixels[26]>=0)tagActor(actorBuffer,hit,pixels[26])
    if(pixels[21]>0)hit.part=Array.from(pixels.subarray(20,26))
    return hit}}
}
