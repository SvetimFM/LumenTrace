// The Pavilion is an optical contact sheet. Each print is also a portal.
// Twelve public slots and up to six local photographs share one atlas.
export const catalog=[
 ['orbit','Far Meridian'],['estuary','Tidal City'],['after-rain','After Rain'],
 ['portrait','Portrait'],['canyon','Red Narrows'],['quay','Glass Quay'],
 ['streets','Shibuya'],['glass','Glass tide'],['alpine','Mirror Lake'],
 ['macro','Macro'],['flowers','Flowers'],['nocturne','Nocturne']
]
export const PHOTO=101,WIDTH=320,HEIGHT=180
export function gateways(){
 const array=[]
 for(let i=0;i<18;i++){
   const theta=(i<6?i:i<12?i+6:i-6)*Math.PI/9
   const d=11.9+.32*Math.cos(3*theta)
   array.push({i,theta,x:d*Math.sin(theta),z:d*Math.cos(theta)})
 }
 return array
}
export function nearGate(x,z,g){
 for(const a of g.gates){
   const c=Math.cos(a.theta),s=Math.sin(a.theta)
   const X=x-a.x,Z=z-a.z
   if(Math.abs(s*X+c*Z)<.67&&Math.abs(c*X-s*Z)<1.87)return a.i
 }
 return -1
}
export function pavilionMap(count=0){
 return {lat:47.61,lon:-122.34,field:'pavilion',gates:gateways().slice(0,12+Math.min(6,count)),roads:[],buildings:[],green:[],trees:[],
   water:[['lake',[-304,-304,304,-304,304,304,-304,304]]]}
}
export function hang(A,box,g){
 // Reflecting pool, broken arc of basalt piers, brass reveals and luminous prints.
 for(const {i,theta:t,x,z} of g.gates){
   const c=Math.cos(t),s=Math.sin(t)
   function put(u,v,y,w,l,h,mat=93,type=7){
     box(A,x+u*c+v*s,y,z-u*s+v*c,type,w,h,l,t,.26,mat)
   }
   put(0,0,1.91,1.995,.037,1.1222,PHOTO+i)
   put(0,.209,1.9,2.059,.109,1.19,91)
   for(const dir of [-1,1]){
     put(dir*2.032,0,1.91,.037,.086,1.189)
     put(0,0,1.91+dir*1.156,2.032,.086,.034)
     put(dir*1.52,.12,.405,.06,.06,.405,91)
   }
   put(0,-.02,.167,2.125,.47,.16,91)
   put(0,-.5,.217,1.98,.016,.015,0,8)
   if(i%3===0){
     for(let j=0;j<6;j++){
       const h=4.8+2.4*Math.sin(1+j*.87)
       put(-2.13-j*.13,.81+j*.82,h/2,.071,.23,h/2,91)
     }
   }
 }
 for(let i=0;i<144;i++){
   const t=i*Math.PI/72,c=Math.cos(t),s=Math.sin(t)
   box(A,s*9.44,.027,c*9.44,7,.206,.019,.044,t,.4,91)
   if(!(i%2))box(A,s*9.32,.026,c*9.32,8,.056,.014,.014,t,.2,0)
   const r=42+7*Math.sin(13*t),h=1+12*(.5+.5*Math.sin(8*t))**5
   box(A,r*s,h/2,r*c,7,.29,h/2,.57,t,.21)
 }
}
export function pavilion(s){
 Object.assign(s,{name:'The Pavilion',field:'pavilion',target:[0,1.66,1.68],yaw:-.119,pitch:-.103,lens:19,stop:5.6,
   focus:10,people:0,traffic:0,wildlife:0,stream:false,signs:0,weather:.018,rain:.58,fill:.53,neon:.85,ev:-.35,time:0})
 s.start=[...s.target,s.yaw,s.pitch,s.lens,s.focus]
 return s
}
export async function exposePrints(roll){
 const recent=roll.slice(0,6)
 const canvas=document.createElement('canvas')
 canvas.width=WIDTH;canvas.height=HEIGHT
 const ctx=canvas.getContext('2d',{willReadFrequently:true}),bytes=new Uint8Array(18*WIDTH*HEIGHT*4)
 const urls=catalog.map(([slug])=>'./cards/'+slug+'.jpg').concat(recent.map(r=>r.url))
 await Promise.all(urls.map(async(url,i)=>{
   const img=new Image()
   img.src=url;
   try{await img.decode()}catch{
     // One unavailable preview should never strand the visitor at startup.
     ctx.fillStyle='#181624';ctx.fillRect(0,0,WIDTH,HEIGHT);ctx.fillStyle='#ffbd84';
     ctx.font='18px system-ui';ctx.textAlign='center';
     ctx.fillText(catalog[i]?.[1]||'Saved exposure',WIDTH/2,HEIGHT/2);
     bytes.set(ctx.getImageData(0,0,WIDTH,HEIGHT).data,i*WIDTH*HEIGHT*4);return
   }
   const scale=Math.min(WIDTH/img.width,HEIGHT/img.height),w=img.width*scale,h=img.height*scale
   ctx.fillStyle='#08080b';ctx.fillRect(0,0,WIDTH,HEIGHT);ctx.drawImage(img,(WIDTH-w)/2,(HEIGHT-h)/2,w,h)
   bytes.set(ctx.getImageData(0,0,WIDTH,HEIGHT).data,i*WIDTH*HEIGHT*4)
 }))
 return {bytes,recent}
}
