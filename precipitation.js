// A regular live camera projects particles onto the same depth field
// as the lens. At rest, through a complex lens, or before this pass is
// ready, the optical kernel visits the same columns in the other order.
export function fallDomain(p,w,h,out){
 const scale=p[1061]/p[1106]
 const cone=.5*Math.hypot(w,h)/scale
 const c=1/Math.sqrt(1+cone*cone),s=c*cone
 const rate=Math.abs(p[60]),focus=Math.max(.001,p[35])
 const aperture=.0005*Math.min(p[33],950*p[35])/p[34]
 const blur=aperture*Math.max(1,10/focus-1)
 const speed=8.3+1.07*Math.abs(p[61])
 // Maximum radius from flakeArea and rainArea, pupil, pixel and
 // half the swept trajectory. A bigger footprint uses the general lens.
 const reach=.022*rate*Math.max(1,rate)+1.23*blur+7.1/scale+Math.min(.018,p[36]*.5)*speed
 if(!(reach>=0&&reach<=.60))return 0
 // A visible centre lies within reach of a 10 m segment of a
 // camera direction. A cone through the corners bounds every
 // pixel. The nearest lattice centre can differ by another .33 m.
 const length=n=>n>c?1:n< -s?0:n*c+Math.sqrt(Math.max(0,1-n*n))*s
 let count=1
 for(let k=0;k<3;k++){
   const factor=k===1?2.25:8/3,at=p[1040+k]
   const left=Math.floor((10*length(-at)+reach+.33)*factor)
   const right=Math.floor((10*length(at)+reach+.33)*factor)
   out[k]=-left;out[k+4]=1+left+right
   count*=1+left+right
 }
 return count
}

export function precipitationPass(device,module){
 const add={operation:'add',srcFactor:'one',dstFactor:'one'}
 return device.createRenderPipelineAsync({
   label:'Lumen · motion / fallingImage',layout:'auto',
   vertex:{module,entryPoint:'fallingVertex'},primitive:{topology:'triangle-strip'},
   fragment:{module,entryPoint:'fallingImage',targets:[{format:'rg16float',blend:{color:add,alpha:add}}]}
 })
}

export function precipitationFilm({d,compile,sheet,buffer,drop,attachment,group}){
 let field,compiling,pipeline
 const bounds=new Int32Array(8)
 const falling=p=>p[1]===6&&p[60]!==0&&p[47]<=.5
 function prepare(p){
   if(falling(p))compiling??=compile('motion').then(module=>precipitationPass(d,module))
      .then(pass=>pipeline=pass,error=>console.warn('Falling particles stay on the optical kernel',error))
 }
 function clear(){
   if(!field)return
   field.texture.destroy()
   drop(field.domain)
   field=null
 }
 function project(cmd,p,packet,depth){
   const w=p[1104],h=p[1105]
   const count=pipeline&&w>1&&falling(p)&&fallDomain(p,w,h,bounds)
   if(!count){clear();return null}
   if(field?.w!==w||field.h!==h||field.packet!==packet){
     clear()
     const texture=sheet({label:'Lumen · precipitation',size:[w,h],format:'rg16float',
       usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING})
     const domain=buffer(bounds.byteLength,GPUBufferUsage.UNIFORM)
     field={w,h,texture,view:texture.createView(),domain,packet,bindings:new WeakMap()}
   }
   let bindings=field.bindings.get(depth)
   if(!bindings){
     const slots=Array(13).fill({buffer:null})
     slots[0]={buffer:packet};slots[2]=depth;slots[12]={buffer:field.domain}
     bindings=group(pipeline,slots)
     field.bindings.set(depth,bindings)
   }
   d.queue.writeBuffer(field.domain,0,bounds)
   const pass=cmd.beginRenderPass({label:'Lumen · precipitation',colorAttachments:[attachment(field.view)]})
   pass.setPipeline(pipeline);pass.setBindGroup(0,bindings);pass.draw(4,count);pass.end()
   return field.view
 }
 return {prepare,project,clear}
}
