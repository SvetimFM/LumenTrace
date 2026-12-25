// Cristo Redentor on Corcovado: 30 m of concrete under a skin of small soapstone triangles,
// on a pedestal of 8 m that is a chapel. Heights of the body are counted from his feet.
const soap='limestone #d2cfc1',fold='limestone #bebbac',low='limestone #a9a698',stone='granite-grey #6f6a64|77716a|68635d',trim='granite-grey #8a847c',pave='granite-sett #b7ab9a',dark='granite-grey #26231f'
const {sin,cos,min,max,PI}=Math,rad=PI/180,foot=8
// [height, half width, half depth, middle ahead, depth of the folds]
const robe=[[0,3.25,2.65,-.1,.09],[2.5,3.1,2.5,-.1,.09],[7,2.95,2.35,0,.075],[12,2.85,2.2,.1,.06],[16,2.85,2.1,.15,.045],[19.5,3.05,2.05,.1,.035],[23,3.4,1.95,0,.025],[25,3.1,1.75,-.05,.02],[26.1,1.7,1.35,0,.01],[26.7,1,1,.1,0]]
const at=y=>{let i=1;while(i<robe.length-1&&robe[i][0]<y)i++;const a=robe[i-1],b=robe[i],t=min(1,max(0,(y-a[0])/(b[0]-a[0])));return a.map((v,j)=>v+(b[j]-v)*t)}
const on=(q,y,out=0,f=0)=>{const [,a,b,v,d]=at(y),m=1+f*d;return [(a*m+out)*sin(q*rad),y,v+(b*m+out)*cos(q*rad)]}
export default {
 id:'christ-the-redeemer',name:'Christ the Redeemer',words:'cristo redentor corcovado rio de janeiro jesus statue',city:'Rio de Janeiro',country:'Brazil',
 at:[-22.951917,-43.210459],heading:88,year:1931,foot:{w:12,l:12},sea:704,
 source:'Encyclopaedia Britannica (30 m high on a pedestal of 8 m, arms 28 m from hand to hand); IPHAN, Estatua do Cristo Redentor',
 dims:[{what:'height with its pedestal',m:38,along:'y'},{what:'from hand to hand',m:28,along:'u'},{what:'height of the pedestal',m:8,along:'y',from:0,to:8.05}],
 view:{eye:[4,1.7,31],look:[0,22,0],lens:26,hour:8.5,near:[2,1.7,9]},
 build(k){
   const near=k.level>0
   // The pedestal: black granite, with the door of the chapel behind.
   k.box(0,0,0,.45,11.6,11.6,trim);k.box(0,0,.45,.9,10.4,10.4,trim)
   if(near){
     for(let i=0;i<8;i++)k.box(0,0,.9+i*.78,.9+(i+1)*.78,8.6-.09*i-(i%2)*.05,8.6-.09*i-(i%2)*.05,stone)
     for(const s of [-1,1])for(const t of [-1,1])k.box(s*3.95,t*3.95,.9,7.1,1.1,1.1,stone)
     k.box(0,0,7.1,7.5,8.7,8.7,trim);k.box(0,0,7.5,foot,7.6,7.2,stone)
     k.box(0,-4.35,.9,3.5,1.9,.2,'bronze #57442c');k.box(0,-4.4,3.5,3.9,2.5,.4,trim);k.box(0,4.32,2.6,4.4,2.6,.08,'bronze #6b5636')
     for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>k.box(0,5.5,.45,.5,10.6,.1,trim))
   }else k.box(0,0,.9,foot,8.4,8.4,stone.split('|')[0])
   k.at(0,foot,0,0,()=>{
     if(!near)for(const [a,b] of [[0,3],[3,5],[5,7],[7,9]]){const p=robe[a],q=robe[b];k.cyl(0,p[3],p[0],q[0],p[1],soap,{top:q[1],deep:p[2]/p[1]})}
     else{
       // Long straight folds from the girdle down, shallow ones over the breast.
       const n=44,ring=y=>Array.from({length:n},(_,i)=>on(i*360/n,y,0,(i%2?1:-1)*(.6+.4*sin(i*1.9))+.45*sin(i*.8+.4)))
       k.loft(robe.map(r=>ring(r[0])),soap)
       // The mantle: over the left shoulder, across the breast, and down at the right side.
       for(let j=0;j<8;j++){const p=t=>on(-38+j*4+t*(100-j*3),24.6-j*.7-t*(8.5+j*.55)-1.1*sin(t*PI),.12);for(let i=0;i<6;i++)k.limb(p(i/6),p((i+1)/6),.2+.07*(j%2),j%2?soap:fold)}
       for(let j=0;j<6;j++){const q=48+j*9;k.limb(on(q,16-j*.3,.1),on(q-3,2.4+j*.9,.1),.26,j%2?soap:fold,{top:.38})}
       for(let j=0;j<5;j++){const p=t=>on(56-t*(92-j*3),15.4-j*1.15-t*(7.5-j*.3)-.9*sin(t*PI),.1);for(let i=0;i<5;i++)k.limb(p(i/5),p((i+1)/5),.2,j%2?fold:soap)}
       // The feet, half under the hem, on a small globe of rock.
       k.box(0,0,-.02,.35,6.9,5.9,low);for(const s of [-1,1])k.ball(s*.85,.42,2.75,.55,.36,1.05,soap)
       k.ball(.35,20.6,2.1,.5,.62,.28,fold)
     }
     for(const s of [-1,1]){
       // An arm and the wide sleeve that hangs from it: rings from the breast to the wrist.
       const cut=[[1.6,25.9,16.8,1.75],[3.4,25.75,18.2,1.6],[5.2,25.5,20.1,1.42],[7.2,25.25,21.2,1.3],[9.2,25,21.8,1.2],[10.9,24.8,22,1.12]].filter((_,i)=>near||i%2===0||i===5)
       const m=near?12:6
       const ring=([u,hi,lo,w],i)=>Array.from({length:m},(_,j)=>{
         const q=2*PI*j/m,c=cos(q),x=sin(q),h=(hi+lo)/2+(hi-lo)/2*c,thin=w*(c>0?1:1-.55*c*c)*(near&&j%2?.86:1)
         return [s*(u+(near?.12*sin(j*2.2+i):0)),h,x*thin]
       })
       k.loft(cut.map(ring),soap,{cap:true})
       if(near){
         for(let i=0;i<5;i++){const a=cut[i],b=cut[Math.min(5,i+1)];for(const f of [-1,1])k.limb([s*(a[0]+.6),a[1]-1.3,f*a[3]*.93],[s*(b[0]-.1),b[2]+.5,f*b[3]*.62],.17,fold,{top:.3})}
         k.limb([s*10.4,23.95,0],[s*12.05,24,.05],.72,soap,{top:.5})
         // The open hand, palm ahead and a little up.
         k.ball(s*12.45,24,.08,.72,.52,.3,soap)
         for(let f=0;f<4;f++)k.limb([s*12.75,24.33-f*.2,.1],[s*(13.86-(f===3?.25:f===0?.12:0)),24.4-f*.25,.2],.14,soap,{top:.09})
         k.limb([s*12.1,24.35,.15],[s*12.65,24.95,.42],.15,soap,{top:.1})
       }else k.limb([s*10.4,23.9,0],[s*13.6,24,0],.6,soap,{top:.4})
     }
     // The head, 3.75 m, bent a little forward.
     k.limb([0,25.4,0],[0,27.2,.25],.85,soap,{top:.8})
     k.ball(0,28.15,.5,1.12,1.85,1.38,soap,{tilt:8})
     if(!near){k.ball(0,27.7,-.1,1.35,1.95,1.2,soap);return}
     k.ball(0,28.4,.05,1.24,1.58,1.35,fold,{tilt:8})
     for(const s of [-1,1]){
       // Long hair, parted in the middle, down to the shoulders.
       for(let i=0;i<4;i++)k.limb([s*(.18+.2*i),29.8-.14*i,.75-.35*i],[s*(1.08+.05*i),28.2,.72-.42*i],.3,i%2?soap:fold);for(let i=0;i<4;i++)k.limb([s*1.1,28.3,.65-.42*i],[s*(1.22-.03*i),26,.1-.3*i],.32,i%2?soap:fold,{top:.24})
       k.ball(s*.46,28.62,1.72,.26,.1,.14,low);k.limb([s*.2,28.85,1.86],[s*.78,28.82,1.58],.1,soap);k.ball(s*.55,28.1,1.6,.36,.42,.3,soap)
       k.limb([s*.08,27.72,1.96],[s*.5,27.45,1.75],.09,fold);k.limb([s*.5,27.7,1.5],[s*.25,26.95,1.75],.28,fold)
     }
     k.limb([0,28.8,1.85],[0,28.05,2.12],.1,soap,{top:.17});k.ball(0,27.6,1.95,.3,.07,.1,low);k.limb([0,27.35,1.75],[0,26.7,1.85],.4,fold,{top:.24})
   })
   // The joints of the granite, near by.
   if(near)for(let t=0;t<4;t++)k.at(0,0,0,90*t,()=>k.close(0,3,4.3,()=>{for(let j=0;j<8;j++)for(let i=0;i<7;i++)k.box((i-3)*1.15+(j%2)*.55,4.3-.045*j,.93+j*.78,1.66+j*.78,.03,.06,dark)},20))
 }
}
