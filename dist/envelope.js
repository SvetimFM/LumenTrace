// Window centres match the repeat in the ray shader. Attachments are full
// 3D pieces, so looking down a street or along a reflection reveals depth.
const {sin,cos,hypot,atan2,abs,min,max,ceil,floor,PI}=Math
export function outward(p){
 let area=0
 for(let j=0;j<p.length;j+=2){
   const b=(j+2)%p.length
   area+=p[j]*p[b+1]-p[b]*p[j+1]
 }
 return area<0?1:-1
}
export function facade(A,box,{mx,mz,a,l,h,base,dir,k,key,region,ppm,d,limit}){
 const co=cos(a),si=sin(a),W=l*.5,modern=k>.59&&region!==2
 const bay=modern?1.38+.38*k:1.92+.78*k,step=modern?3.78:3.18+.55*k
 const style=key%7,bronze=style===3||style===6,trim=bronze?90:style===1?95:0
 const near=ppm>19&&d<50,ground=base<.01&&h>5,top=base+min(h-base,50)
 function add(u,y,v,w,H,z,mat=0,type=7,yaw=a,pitch=0){
   if(A.length>=limit||min(w,H,z)<=.001)return
   box(A,mx+u*co+dir*v*si,y,mz-u*si+dir*v*co,type,w,H,z,yaw,k,mat)
   if(pitch){
     const b=A[A.length-1];b[14]=sin(pitch);b[15]=cos(pitch)
   }
 }
 function beam(u,y,U,Y,v,r,mat){
   add((u+U)*.5,(y+Y)*.5,v,r,r,.5*hypot(U-u,Y-y)+.021,mat,7,a+PI/2,-atan2(Y-y,U-u))
 }
 add(0,h-.135,.118,W+.047,.131,.178,trim)
 if(ground){
   // Arcade transom, doors, brass pulls, skirting and cantilevered canopy.
   const port=min(2.41,W-.12)
   add(0,step-.21,.155,W,.109,.198,trim)
   if(l>5&&ppm>14){
     const width=style===1||style===4?W-.1:port
     add(0,step-.36,.756,width,.091,.711,style===5?90:0)
     add(0,step-.408,1.489,width,.044,.044,trim)
     if(near){
       for(const s of [-1,1]){
         add(s*(width-.24),step-.457,.87,.352,.017,.028,style===3?2:0,13)
         add(s*.98,1.29,.161,.054,1.29,.107,trim)
         add(s*.115,1.13,.21,.019,.38,.04,trim||91)
         add(s*(W+1)*.5,.14,.134,(W-1)*.5,.115,.14,91)
       }
       add(0,1.24,.123,.032,1.24,.054,0)
       add(0,2.53,.126,1.058,.065,.083,trim)
     }
   }
   if(d<70){
     const bays=min(11,ceil(l/(modern?5.2:4.3)))
     for(let i=0;i<=bays;i++){
       const u=(i/bays-.5)*l
       if(abs(u)<1.21)continue
       add(u,step*.47,.154,.125,step*.47,.148,trim)
       if(near&&!modern){
         add(u,.27,.205,.199,.26,.172,91)
         add(u,step-.42,.195,.219,.16,.158,91)
       }
     }
   }
 }
 if(ppm<12||l<4||h-base<4.4||A.length>=limit)return
 const start=max(1,ceil((base+.15)/step)),end=floor((top-.34)/step)
 if(modern&&(style===1||style===5)&&l>9.2&&h-base>9){
   // Braced frame on the floor grid. Neighbouring bays share their nodes.
   const count=min(7,max(1,Math.round(l/9))),height=3*step
   for(let y=start*step;y<top-2&&A.length<limit;y+=height){
     const Y=min(h-.31,y+height)
     for(let i=0;i<count;i++){
       const u=l*(i/count-.5),v=u+l/(2*count)
       beam(u,y,v,Y,.33,.144,trim||91)
       beam(v,Y,u+l/count,y,.33,.144,trim||91)
     }
   }
 }else if(modern&&d<80){
   // Sun fins align with glazing joints even across a floating-origin shift.
   const stride=style===2?2:1
   for(let i=ceil(-W/bay+k*7);i<=floor(W/bay+k*7)&&A.length<limit;i+=stride){
     const u=(i-k*7)*bay
     add(u,(base+h)/2,.166,style===2?.159:.045,(h-base)*.5,style===6?.415:.137,trim)
   }
 }
 for(let row=start;row<=end&&A.length<limit;row++){
   const y=row*step
   if(modern){
     add(0,y-.085,.164,W+.016,.058,style===4?.552:.149,trim)
   }else if(style===0||style===2||region===2){
     if(row%3!==2||!near||y+1.24>h)continue
     // Outboard balconies with returns keep the building line visible.
     add(0,y+.064,.519,W*.93,.095,.477,91)
     add(0,y+1.12,.945,W*.93,.041,.045,0)
     add(0,y+.56,.945,W*.93,.022,.027,0)
     const posts=min(18,ceil(W*1.4))
     for(let i=0;i<=posts;i++)add(W*1.86*(i/posts-.5),y+.614,.945,.024,.51,.026,0)
     for(const sign of [-1,1])add(sign*W*.93,y+1.12,.525,.041,.041,.46,0)
   }else {
     add(0,y+.029,.155,W,.089,.167,91)
     if(near&&d<28&&y+step<h+.13&&row<=4){
       for(let n=ceil((-W+.84)/bay+k*7-.5);n<=floor((W-.84)/bay+k*7-.5)&&A.length<limit;n++){
         const u=(n+.5-k*7)*bay
         add(u,y+.151*step,.199,bay*.398,.067,.155,91)
         add(u,y+.886*step,.167,bay*.409,.096,.111,trim||91)
       }
     }
   }
 }
}
