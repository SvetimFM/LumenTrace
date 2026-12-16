// Dimensions are half extents in metres. Physical details share the ray
// shader's world-space window grid, including when a patch changes origin.
const {sin,cos,hypot,atan2,abs,min,max,ceil,floor,PI}=Math
export function outward(p){
 let area=0
 for(let j=0;j<p.length;j+=2){
   const b=(j+2)%p.length
   area+=p[j]*p[b+1]-p[b]*p[j+1]
 }
 return area<0?1:-1
}

// In the Étoile extract, the arch spans are flat lintels on four solid
// piers. Infer a barrel vault below each lintel. The short edges face out,
// the long edges are shared with the piers. Two half barrels meet inside.
function monument(add,beam,W,base,h,left){
 if((base===29&&W<7||base===18&&W>3&&W<4.1)&&left()>=13){
   const N=left()>=37?12:4,R=W-.04,spring=base-R
   const depth=base===29?5.89:4.56
   for(let i=0;i<N;i++){
     const theta=PI*i/N,end=PI*(i+1)/N
     const u=cos(theta)*R,v=cos(end)*R,y=spring+sin(theta)*R,Y=spring+sin(end)*R
     const tall=(base-max(y,Y))*.5
     add((u+v)/2,base-tall+.27,.102-depth,(u-v)*.5+.01,tall+.28,depth,99)
     // The full-depth intrados and shallower moulding share stone joints.
     beam(u,y,v,Y,.103-depth,.22,99,depth)
     beam(u,y+.291,v,Y+.291,.172,.321,99,.225)
   }
   add(0,base+.14,.382,.369,.84,.227,99)
 }else if(base===32){
   for(const [y,v,r] of [[32.61,.34,.56],[37.89,.76,.24],[41.23,1.15,.19],[46.86,.54,.19]])
     add(0,y,v,W+r,r,v,99)
   const n=max(3,min(left(),floor(2*W/1.13)))
   for(let i=0;i<n;i++)add(W*((i+.5)*2/n-1),44.1,.168,.117,1.61,.22,99)
 }else if(base===0){
   for(const [y,v,r] of [[1.02,.36,.25],[5.89,.264,.204],[22.9,.34,.35],[23.68,.25,.102]])
     if(y<h)add(0,y,v,W+.079,r,v,99)
   if(h===32&&W>5){
     for(const side of [-1,1]){
       add(side*(W-.796),14.491,.137,.59,8.4,.174,99)
       add(side*(W-.796),22.45,.241,.765,.35,.259,99)
     }
     // Relief panels set into the stonework above the plinth.
     const w=W*.46
     for(const side of [-1,1]){
       add(side*w,13.4,.177,.144,6.26,.182,99)
       add(0,13.4+side*6.26,.177,w,.144,.182,99)
     }
   }
 }
}

export function facade(A,box,{mx,mz,a,l,h,base,dir,k,key,region,ppm,d,limit,ox=0,oz=0,shop=false}){
 const co=cos(a),si=sin(a),W=l*.5,modern=k>.59&&region!==2
 const bay=modern?1.38+.38*k:1.92+.78*k,step=modern?3.78:3.18+.55*k
 const style=key%8,trim=style===3||style===6?90:style===1?95:0
 const stone=region===2||k>.32?99:91,near=ppm>19&&d<50,ground=base<.01&&h>5
 const left=()=>limit-A.length
 function add(u,y,v,w,H,z,mat=0,type=7,yaw=a,pitch=0){
   if(left()<1||min(w,H,z)<=.001)return
   box(A,mx+u*co+dir*v*si,y,mz-u*si+dir*v*co,type,w,H,z,yaw,k,mat)
   if(pitch){
     const b=A[A.length-1];b[14]=sin(pitch);b[15]=cos(pitch)
   }
 }
 function beam(u,y,U,Y,v,r,mat,breadth=r){
   add((u+U)*.5,(y+Y)*.5,v,breadth,r,.5*hypot(U-u,Y-y)+.01,mat,7,a+PI/2,-atan2(Y-y,U-u))
 }
 if(region===4){monument(add,beam,W,base,h,left);return}

 // For a normal n, the wall shader samples x*n.z - z*n.x. Its slope
 // along this edge is dir, even for clockwise or diagonal footprints.
 const phase=dir*((mx+ox)*co-(mz+oz)*si)/bay+7*k
 function grid(offset,margin){
   const centers=[],start=phase-offset,R=(W-margin)/bay
   for(let i=ceil(start-R);i<=floor(start+R);i++)centers.push(dir*(i-start)*bay)
   return centers
 }
 const joints=grid(0,.079),windows=grid(.5,.5*bay)
 const minY=shop?3.57:ground?step:base
 add(0,h-.119,.132,W+.048,.115,.156,modern?trim:stone)
 if(!modern&&d<66&&h-base>2){
   add(0,h-.344,.189,W+.113,.084,.252,stone)
   add(0,h-.465,.117,W+.058,.048,.146,trim)
 }
 if(ground){
   // Give each tenant an entrance, drip edge, and suspended canopy or
   // folding awning. Keep the opening of walkable shops entirely clear.
   const clear=shop?4.04:1.17
   if(!shop){
     add(0,step-.187,.144,W,.098,.151,modern?trim:stone)
     if(l>5&&ppm>14){
       const cloth=!modern&&(region===2||style%2===0),width=min(W-.23,style===1||style===4?5.92:2.28)
       if(cloth){
         const cover=[98,100,0,98][(key>>>5)%4],tilt=atan2(.53,1.36)
         add(0,step-.478,.765,width,.033,.738,cover,7,a,dir*tilt)
         add(0,step-.823,1.445,width,.105,.025,cover)
         if(near&&left()>=11){
           add(0,step-.903,1.462,width,.013,.013,99)
           for(let j=-4;j<=4;j++)
             add(j*width*.219,step-.44,.78,.046,.01,.73,99,7,a,dir*tilt)
         }
       }else{
         add(0,step-.476,.844,width,.088,.774,style===5?90:0)
         add(0,step-.456,1.61,width,.051,.04,trim||91)
         for(const sign of [-1,1]){
           // Tie rods slope from the outer edge up towards the wall.
           add(sign*(width-.26),step+.064,.816,.021,.021,.844,91,7,a,dir*atan2(.981,1.377))
           add(sign*(width-.26),step-.575,.92,.288,.02,.036,2,13)
         }
       }
       if(near){
         for(const sign of [-1,1]){
           add(sign*.96,1.25,.15,.053,1.25,.083,trim)
           add(sign*.116,1.17,.245,.022,.345,.023,trim||95)
           for(const y of [.846,1.494])add(sign*.116,y,.188,.023,.022,.056,trim||95)
         }
         add(0,1.24,.129,.032,1.24,.052,0)
         add(0,2.53,.13,1.051,.065,.083,trim)
       }
     }
   }
   if(d<70){
     const wall=modern?trim:stone
     for(const sign of [-1,1]){
       add(sign*(W+clear)*.5,.127,.116,(W-clear)*.5,.123,.127,91)
       if(shop)add(sign*(W+clear)*.5,step-.167,.14,(W-clear)*.5,.086,.135,wall)
     }
     const columns=joints.filter((u,i)=>abs(u)>clear+.19&&i%(modern?3:2)===0)
     for(const u of columns){
       if(left()<7)break
       add(u,step*.47,.116,.115,step*.47,.181,wall)
       if(near&&!modern){
         add(u,.244,.187,.187,.238,.183,91)
         add(u,step-.364,.166,.224,.119,.187,stone)
       }
     }
   }
 }
 if(ppm<10||l<4||h-minY<1.58||left()<2)return

 const start=ceil((minY-.02)/step),end=floor((h-.45)/step)
 if(modern){
   const truss=(style===1||style===5)&&l>9.2&&h-minY>9
   const ribs=joints.filter((_,i)=>i%(style===2||truss?2:1)===0)
   const stride=max(1,ceil(ribs.length/max(1,floor(left()*.48))))
   for(let i=0;i<ribs.length;i+=stride){
     const u=ribs[i],thick=style===2||style===7
     add(u,(minY+h)/2,.116,thick?.117:.038,(h-minY)*.5,style===6?.417:thick?.264:.094,trim)
   }
   const gap=max(1,ceil((end-start+1)/max(1,floor(left()*(truss?.36:.68)))))
   for(let row=start;row<=end;row+=gap){
     add(0,row*step-.081,.158,W+.016,.067,style===4?.539:.137,trim)
   }
   if(truss){
     const bays=min(7,max(1,Math.round(l/9)))
     const tiers=max(1,min(floor(left()/(2*bays)),ceil((h-minY)/(3*step))))
     const lift=(h-minY-.32)/tiers
     if(left()>=2*bays)for(let j=0;j<tiers;j++){
       const y=minY+j*lift,Y=minY+(j+1)*lift
       for(let i=0;i<bays;i++){
         const u=l*(i/bays-.5),v=u+l/(2*bays)
         beam(u,y,v,Y,.328,.123,trim||91)
         beam(v,Y,u+l/bays,y,.328,.123,trim||91)
       }
     }
   }else if((style===4||style===6)&&near){
     // Angled external sun-breakers project beyond the spandrel.
     for(let row=start;row<end&&left()>=3;row++){
       for(let j=0;j<3;j++)add(0,row*step+2.93+.215*j,.397,W-.084,.028,.29,95,7,a,dir*.29)
     }
   }else if(style===7&&near){
     // A narrow secondary cap catches a separate highlight from each fin.
     for(const u of ribs){
       if(!left())break
       add(u,(minY+h)/2,.393,.048,(h-minY)*.5,.022,95)
     }
   }
   return
 }

 // Stone courses and returns are independent of individual window dressings.
 const gap=max(1,ceil((end-start+1)/max(1,floor(left()*.24))))
 for(let row=start;row<=end;row+=gap)add(0,row*step+.022,.123,W,.079,.152,stone)
 if(!near||!windows.length)return
 const balcony=style===0||style===2||style===7||region===2
 const span=region===2?.316:.385
 for(let row=start;row<=end&&left()>=2;row++){
   const y=row*step
   if(y+.892*step>h-.25)break
   if(balcony&&row%3===1){
     // Repeated short bays rather than one long slab. Never truncate a
     // balcony at an arbitrary post when another building uses the budget.
     for(let i=style%2;i<windows.length&&left()>=10;i+=3){
       const u=windows[i],w=.49*bay,v=.943
       add(u,y+.45,.512,w,.09,.49,stone)
       add(u,y+1.51,v,w,.035,.04,0)
       add(u,y+1.00,v,w,.015,.023,0)
       for(let j=-2;j<=2;j++)add(u+w*j*.5,y+1.02,v,.022,.482,.02,0)
       for(const sign of [-1,1])add(u+sign*w,y+1.51,.522,.04,.035,.441,0)
     }
   }
   for(const u of windows){
     if(left()<2)break
     add(u,y+.158*step,.181,bay*(span+.05),.063,.166,stone)
     add(u,y+.89*step,.138,bay*(span+.056),.091,.121,stone)
     if(d<34&&row<=4&&left()>=2){
       const shutters=region===2&&style%2===0
       for(const sign of [-1,1])add(u+sign*bay*(span+(shutters?.09:.029)),y+.516*step,.141,
         bay*(shutters?.084:.026),step*.344,.081,shutters?98:stone)
     }
   }
 }
}
