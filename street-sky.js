// World-aligned columns for the directional sky integral. Only geometry
// and a wall reflectance belong in this array. A change in weather or
// the position of the sun never requires rebuilding a footprint.
import {edition} from './hidden.js?v=a24778a34563'
import {substances} from './substance.js?v=a24778a34563'
import {themeOf} from './solids.js?v=a24778a34563'
export const columns=128,spacing=2,inside=64,bands=12,directions=16
export const centre=x=>16*Math.floor(x/16+.5)
const {min,max,ceil,floor,abs}=Math
function paint(tree,k){
 const wall=tree[k+3]===1,t=tree[k+9],region=tree[k+11]
 const code=wall&&region===5?tree[k+14]:t
 if(code>=1){
   const q=code-1
   return [(q>>16&255)**2/65025,(q>>8&255)**2/65025,(q&255)**2/65025]
 }
 const material=themeOf(tree,k)
 if(material>=200)return substances[material-200]?.rgb??[.33,.33,.33]
 if(wall&&region===2)return [.66,.56,.45]
 if(wall&&t>.59)return [.08,.13,.17]
 return [.092+t*.518,.127+t*.363,.166+t*.214]
}
// The second half holds a summed area table of deviations from the
// district paving. Integer sums through 128² cells fit exactly in f32.
// Moving the origin therefore leaves an interior rectangle unchanged.
const floorAt=4*columns*columns
export const districtWords=2*floorAt
const bare=[.226,.197,.171]
function paving(tree,k){
 const material=themeOf(tree,k)-200
 // Match pavedGround in the surface shader. Exclude raised walkways,
 // roofs and reflective water. Tinted squares keep their local colour.
 if(material!==5&&(material<55||material>61))return null
 const colour=tree[k+3]!==3&&tree[k+9]>=1?paint(tree,k):substances[material]?.rgb
 return colour?.map((v,i)=>Math.round(1024*min(1,max(0,v)))-Math.round(1024*bare[i]))
}
function sumFloor(field){
 for(let j=0;j<columns;j++){
   let a=0,b=0,c=0
   for(let i=0;i<columns;i++){
     const k=floorAt+4*(i+j*columns),prev=k-4*columns
     a+=field[k];b+=field[k+1];c+=field[k+2]
     field[k]=a+(j?field[prev]:0)
     field[k+1]=b+(j?field[prev+1]:0)
     field[k+2]=c+(j?field[prev+2]:0)
     field[k+3]=0
   }
 }
}
// Roof triangles close the thin exterior walls. Distant lots have
// a single oriented box. Large opaque boxes can occlude the same sky.
// Keep a skylight or the gap between buildings open.
export function districts(tree,x,z,output){
 output.fill(0)
 const edges=[]
 const includeFloor=output.length>=districtWords
 let filled=0,areas=0
 const originX=x-columns*spacing/2,originZ=z-columns*spacing/2
 const firstX=originX+.5*spacing,firstZ=originZ+.5*spacing
 function stamp(i,j,h,rgb,ground){
   const k=4*(i+j*columns)
   if(ground){
     const q=floorAt+k
     if(output[q+3]<h+.25){
       output[q]=rgb[0];output[q+1]=rgb[1];output[q+2]=rgb[2];output[q+3]=h+.25
       areas++
     }
     return
   }
   if(h<=output[k])return
   if(!output[k])filled++
   output[k]=h
   // A window bay returns less diffuse light than a blank wall.
   output[k+1]=rgb[0]*.72;output[k+2]=rgb[1]*.72;output[k+3]=rgb[2]*.72
 }
 for(let n=0;n<tree[0];n++){
   const p=4+8*n,k=tree[p+7]
   if(!k)continue
   const t=tree[k+3],ground=tree[p+5]<2
   if(ground){
     if(!includeFloor||tree[p+5]<-.2||tree[p+5]>.45||t!==2&&t!==3&&t!==7&&t!==21)continue
   }else if(t!==1&&t!==2&&t!==21&&!(t===7&&tree[k+4]+tree[k+6]>1.4&&!tree[k+14]))continue
   // Cloth overhead shelters a table. The fabric has its own
   // light pass and does not fill the air from eaves to pavement.
   if(t===21&&tree[k+10]>=280&&tree[k+10]<=284)continue
   if(t===1&&tree[k+6]<=.3&&tree[k+4]>.5&&tree[k+1]+tree[k+5]>2&&
      tree[p+4]>=originX-3&&tree[p+6]>=originZ-3&&tree[p]<originX+columns*spacing+3&&tree[p+2]<originZ+columns*spacing+3)edges.push(k)
   const left=max(0,ceil((tree[p]-firstX)/spacing)),right=min(columns-1,floor((tree[p+4]-firstX)/spacing))
   const low=max(0,ceil((tree[p+2]-firstZ)/spacing)),high=min(columns-1,floor((tree[p+6]-firstZ)/spacing))
   if(left>right||low>high)continue
   const X=tree[k],Z=tree[k+2],rgb=ground?paving(tree,k):paint(tree,k)
   if(!rgb)continue
   if(t===2||t===21){
     const ax=tree[k+4]-X,az=tree[k+(t===21?6:5)]-Z,bx=tree[k+(t===21?8:6)]-X,bz=tree[k+(t===21?13:8)]-Z
     const y=tree[k+1],dy=t===21?tree[k+5]-y:0,ey=t===21?tree[k+12]-y:0
     const det=ax*bz-az*bx
     if(abs(det)<1.e-6)continue
     for(let j=low;j<=high;j++)for(let i=left;i<=right;i++){
       const dx=firstX+spacing*i-X,dz=firstZ+spacing*j-Z
       const u=(dx*bz-dz*bx)/det,v=(dz*ax-dx*az)/det
       if(min(u,v,1-u-v)>=-1.e-6)stamp(i,j,y+u*dy+v*ey,rgb,ground)
     }
   }else{
     const c=tree[k+7],d=tree[k+8],w=tree[k+4],l=tree[k+6],h=tree[k+1]+tree[k+5]
     for(let j=low;j<=high;j++)for(let i=left;i<=right;i++){
       const dx=firstX+spacing*i-X,dz=firstZ+spacing*j-Z
       if(abs(c*dx-d*dz)<=w&&abs(d*dx+c*dz)<=l)stamp(i,j,h,rgb,ground)
     }
   }
 }
 if(areas){sumFloor(output);output[floorAt+3]=1}
 // A pitched roof supplies height, but the face one sees from across
 // the street usually has the colour of the wall just below the eaves.
 // Colour nearby roof columns from the nearest vertical face without
 // expanding the footprint. A narrow canal remains open.
 if(!edges.length)return filled
 const best=new Float32Array(columns*columns).fill(Infinity)
 for(const k of edges){
   const X=tree[k],Z=tree[k+2],w=tree[k+4],h=tree[k+1]+tree[k+5]
   const c=tree[k+7],s=tree[k+8],dx=w*abs(c)+3,dz=w*abs(s)+3
   const left=max(0,ceil((X-dx-firstX)/spacing)),right=min(columns-1,floor((X+dx-firstX)/spacing))
   const low=max(0,ceil((Z-dz-firstZ)/spacing)),high=min(columns-1,floor((Z+dz-firstZ)/spacing))
   const rgb=paint(tree,k)
   for(let j=low;j<=high;j++)for(let i=left;i<=right;i++){
     const index=i+j*columns,r=4*index
     const rise=output[r]-h
     if(rise<-.5||rise>6||!output[r])continue
     const x=firstX+i*spacing-X,z=firstZ+j*spacing-Z
     const off=max(0,abs(x*c-z*s)-w),across=s*x+c*z
     const dist=off*off+across*across
     if(dist>9)continue
     const cost=dist+.2*rise*rise
     if(cost>=best[index])continue
     best[index]=cost
     output[r+1]=rgb[0]*.72;output[r+2]=rgb[1]*.72;output[r+3]=rgb[2]*.72
   }
 }
 return filled
}


// A changing sun can illuminate the far side of the street even if no
// part of that wall projects onto the sensor. Keep the same sky and sun
// used by streetLighting. Only the directional ratio is needed here.
const mix=(a,b,f)=>a+(b-a)*f
function step(a,b,v){
 const t=min(1,max(0,(v-a)/(b-a)))
 return t*t*(3-2*t)
}
export function daylight(p,out=new Float32Array(12)){
 const az=p[3],h=p[4],day=step(-.14,.23,h),warm=step(.02,.67,h)
 const intensity=step(-.035,.16,h)*2.55*p[6]*(1-.6*p[49])*(1-p[2306])
 const angle=(Math.PI/2-az)*8/Math.PI
 out[0]=Math.sin(az)*Math.cos(h);out[1]=Math.sin(h);out[2]=Math.cos(az)*Math.cos(h)
 out[3]=(angle+16)%16
 const over=[.63,.75,.94],low=[.084,.10,.172],sun=[1,mix(.285,.87,warm),mix(.075,.68,warm)]
 for(let i=0;i<3;i++){
   const diffuse=mix(low[i],over[i],day)*p[51]
   const beam=(p[1853]>0?p[1860+i]:sun[i])*intensity
   out[4+i]=min(9,beam/max(.07,.73*diffuse))
 }
 out[7]=max(0,h)*16/Math.PI
 // Use the pavement reflectance from sight.wgsl. A district mean
 // tracks wetting and the snow layer, without reacting to each drop.
 const cover=step(0,.023,p[2202]),dry=1-.49*min(1,max(0,p[48]))
 out[11]=Math.round(512*dry*(1-cover))/512
 const stone=bare,snow=[.81,.85,.89]
 for(let i=0;i<3;i++)out[8+i]=Math.round(512*mix(stone[i]*dry,snow[i],cover))/512
 return out
}

export function streetSky({d,compile,buffer,sheet,drop}){
 let blank,request,last=null,area=null
 const light=new Float32Array(12)
 function prepare(scene,p){
   if(p[1]!==6||scene.field==='alpine'||p[2168]||p[47]||p[54]<0||p[51]<=0||p[2206]||p[2314]||p[4]<-.14)return null
   return request??=compile('skyline').then(module=>Promise.all(['profile','exchange'].map(entryPoint=>
     d.createComputePipelineAsync({label:'Lumen · skyline / '+entryPoint,layout:'auto',compute:{module,entryPoint}}))))
 }
 function allocate(pipes,map){
   const caps=buffer(directions*columns*columns*32),city=buffer(map.byteLength),sun=buffer(48)
   const texture=sheet({dimension:'3d',size:[inside,inside,(7+directions)*bands],format:'rgba16float',
     usage:GPUTextureUsage.STORAGE_BINDING|GPUTextureUsage.TEXTURE_BINDING})
   const view=texture.createView()
   const entries=[city,caps,sun].map((buffer,binding)=>({binding,resource:{buffer}})).concat({binding:3,resource:view})
   const groups=pipes.map((pipe,i)=>d.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:entries.slice(0,i?4:2)}))
   return {groups,city,caps,sun,texture,view,map,day:new Float32Array(12)}
 }
 function clear(){
   if(area){
     drop(area.city);drop(area.caps);drop(area.sun);area.texture.destroy()
     area=null
   }
   last=null
 }
 function open(){
   return blank??=sheet({dimension:'3d',size:[1,1,1],format:'rgba16float',usage:GPUTextureUsage.TEXTURE_BINDING}).createView()
 }
 function paint(cmd,pipes,tree,p,eye,firstPass){
   if(!pipes){clear();return open()}
   const x=centre(eye[0]),z=centre(eye[2]),rev=edition(tree)
   const rebuild=!last||last.tree!==tree||rev!==last.rev||x!==last.x||z!==last.z
   if(rebuild){
     const map=area?.map??new Float32Array(districtWords)
     const filled=districts(tree,x,z,map)||map[floorAt+3]
     last={tree,x,z,rev,filled}
     if(filled){
       area??=allocate(pipes,map)
       d.queue.writeBuffer(area.city,0,map)
     }
   }
   if(!last.filled)return open()
   daylight(p,light)
   if(rebuild||light.some((v,i)=>area.day[i]!==v)){
     area.day.set(light)
     d.queue.writeBuffer(area.sun,0,light)
     for(let i=rebuild?0:1;i<2;i++){
       const pass=cmd.beginComputePass({timestampWrites:firstPass?.()})
       pass.setPipeline(pipes[i]);pass.setBindGroup(0,area.groups[i])
       if(i===0)pass.dispatchWorkgroups(2*columns-1,directions)
       else pass.dispatchWorkgroups(inside/8,inside,1)
       pass.end()
     }
   }
   return area.view
 }
 return {prepare,paint,clear,open}
}
