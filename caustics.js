// A lake seen on a sparse grid can be dominated by its reflections.
// Use the same density as the surface until there are enough samples
// of the reflection. Then keep that many until half resolution gives
// at least as many. The viewport and shader use the same f32 factor.
export function waterScale(tier,w,h){
 const area=tier==='compact'?55296:98304
 return Math.fround(Math.min(2,Math.max(1,Math.sqrt(w*h/area))))
}

// The bed and fins are projected onto their own plane, then seen
// through the current ripple. Measure that plane more finely than
// the light, up to the size of the picture. Follow the moving
// camera's reflection limit when it is close to its frame budget.
export function bottomGrid(tier,w,h,params,spacing){
 const ratio=params[1106]
 if(params[1]!==6||(params[1019]&1056)!==1056||!params[1083]||!(ratio>0&&ratio<.92)||spacing>=2)return [w,h]
 const pixels=tier==='compact'?288000:tier==='desktop'?1048576:640000
 const scale=Math.min(spacing>1?1.5:2,1/ratio,Math.sqrt(pixels/(w*h)))
 if(scale<1.08)return [w,h]
 return [Math.min(params[1104],Math.round(w*scale)),Math.min(params[1105],Math.round(h*scale))]
}

// The light map stores two quantities with different combination laws.
// Incident flux adds even on a folded patch. Of two overlapping opaque
// skins only the one closest to the sky occludes a shallow receiver.
export const basinGrid=tier=>tier==='compact'?[160,384]:[288,768]
// 2048 units per incident texel. Keep the bound in focusArea true
// if the patch count changes. Each receiving plane owns one u32 grid.
export const fluxBytes=side=>3*4*side*side
export function basinPasses(device,module,layout='auto',area=true){
 const pass=(vertex,fragment,topology,writeMask,operation)=>device.createRenderPipelineAsync({
   label:'Lumen · sight / '+fragment,layout:vertex==='focusSun'?'auto':layout,vertex:{module,entryPoint:vertex},primitive:{topology},
   fragment:{module,entryPoint:fragment,targets:[{format:'rgba16float',writeMask,
     blend:{color:{operation,srcFactor:'one',dstFactor:'one'},alpha:{operation,srcFactor:'one',dstFactor:'one'}}}]}})
 return [
   device.createComputePipelineAsync({label:'Lumen · sight / sunPatch',layout:'auto',compute:{module,entryPoint:'sunPatch'}}),
   area?device.createRenderPipelineAsync({label:'Lumen · sight / receiverLight',layout:'auto',
     vertex:{module,entryPoint:'screen'},fragment:{module,entryPoint:'receiverLight',targets:[{format:'rgba16float'}]}}):
     pass('focusSun','sunlightDensity','triangle-strip',GPUColorWrite.RED|GPUColorWrite.GREEN|GPUColorWrite.BLUE,'add'),
   pass('shadeBed','submergedShadow','triangle-list',GPUColorWrite.ALPHA,'max'),
   area?device.createComputePipelineAsync({label:'Lumen · sight / focusArea',layout:'auto',compute:{module,entryPoint:'focusArea'}}):null
 ]
}

// The buffer contains only this frame's wave data and is shared by
// all three receiver depths. Each row carries four extra cells per side.
export const sunBytes=cells=>16*(cells+9)**2
export function lightGroups(device,{shape,shine,focus},packet,uniform,view,waves,units){
 const bind=(pipe,slots)=>device.createBindGroup({layout:pipe.getBindGroupLayout(0),
   entries:slots.map(([binding,resource])=>({binding,resource}))})
 const surface={buffer:waves},glass={buffer:view}
 return {
   shape:bind(shape,[[2,{buffer:packet}],[8,uniform],[14,glass],[26,surface]]),
   focus:units&&bind(focus,[[14,glass],[27,surface],[30,{buffer:units}]]),
   shine:units?bind(shine,[[14,glass],[31,{buffer:units}]]):!focus&&bind(shine,[[14,glass],[27,surface]])
 }
}
export function shapeSun(pass,cells,pipe,group){
 const n=Math.ceil((cells+9)/8)
 pass.setPipeline(pipe);pass.setBindGroup(0,group);pass.dispatchWorkgroups(n,n)
}
export function depositSun(cmd,cells,units,pipe,group){
 cmd.clearBuffer(units)
 const pass=cmd.beginComputePass({label:'Lumen · sunlight footprints'})
 const n=Math.ceil((cells+8)/8)
 pass.setPipeline(pipe);pass.setBindGroup(0,group);pass.dispatchWorkgroups(n,n,3);pass.end()
}
export function illuminate(pass,cells,{from,count},{shine,block,focus},light,shadow){
 pass.setPipeline(shine);pass.setBindGroup(0,light)
 if(focus)pass.draw(3)
 else pass.draw(2*(cells+9),3*(cells+8))
 if(count){pass.setPipeline(block);pass.setBindGroup(0,shadow);pass.draw(3,count,0,from)}
}

// Water depth for the refraction and focus passes is carried in alpha
// as green transmission. Blend the fin colour independently of that
// depth. The nearer layer has the larger transmission. Use one face of
// the closed membrane so the two sides do not darken the same pixel.
export function submergedPasses(device,module,layout='auto'){
 const color={operation:'add',srcFactor:'constant',dstFactor:'one-minus-constant'}
 const blend={color,alpha:{operation:'max',srcFactor:'one',dstFactor:'one'}}
 return [false,true].map(thin=>device.createRenderPipelineAsync({
   label:'Lumen · sight / '+(thin?'fins':'flank'),layout,
   vertex:{module,entryPoint:'submerged',constants:{membranes:+thin}},
   primitive:{cullMode:thin?'front':'none'},
   fragment:{module,entryPoint:'flank',targets:[{format:'rgba16float',...thin&&{blend}}]},
   depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:'greater'}}))
}
export const finCover=[.58,.63,.70,1]
export function immerse(pass,{from,count,thin:fins},opaque,thin,group){
 if(!count)return
 pass.setPipeline(opaque);pass.setBindGroup(0,group);pass.draw(3,count,0,from)
 if(!fins)return
 pass.setBlendConstant(finCover)
 pass.setPipeline(thin);pass.draw(3,fins,0,from+count)
}
