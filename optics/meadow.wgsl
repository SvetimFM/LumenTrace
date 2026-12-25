// A 4 m footprint takes 64 occupancy bits. Inside it a signed 62.5 mm
// address denotes one tuft. The search visits slabs along the major ray
// direction and expands them by the maximum blade radius. A blade may
// cross a cell or patch boundary. Only its root cell owns it.
struct TurfHit{t:f32,n:vec3f,uv:vec3f,through:vec3f,token:u32}
fn grassShear(t:f32,speed:f32)->f32{
 return .12*min(2.5,max(0.,speed))*(.43+.55*sin(2.1*t)+.22*sin(4.639*t));
}
// Two-metre moisture cells share their four boundary samples. Masking
// the coarse index gives the same neighbours across signed origin zero.
fn grassVigor(x:u32,z:u32,key:u32)->f32{
 let i:u32=x>>5u;
 let j:u32=z>>5u;
 let u:u32=(i+1u)&134217727u;
 let v:u32=(j+1u)&134217727u;
 let s:u32=key^(i*0x4c2688fbu);
 let t:u32=key^(u*0x4c2688fbu);
 let a:u32=j*0x8262a14bu;
 let b:u32=v*0x8262a14bu;
 let dx:f32=f32(x&31u)*.03125;
 let dz:f32=f32(z&31u)*.03125;
 let A:f32=f32(hash32(s^a)&65535u);
 let B:f32=f32(hash32(t^a)&65535u);
 let C:f32=f32(hash32(s^b)&65535u);
 let D:f32=f32(hash32(t^b)&65535u);
 let value:f32=((A+(B-A)*dx)*(1.-dz)+(C+(D-C)*dx)*dz)*.0000152587890625;
 return smoothstep(.193,.806,value);
}
// One number says how a lawn stands: below two how green it is, and in the
// steps above how short it is cut (3 bits), how many daisies and how many
// dandelions there are (3 bits each). What nobody mows has no step.
fn grassCut(state:f32)->f32{
 let cut:u32=u32(state*.5)&7u;
 return select(.26+.1*f32(cut),1.,cut==0u);
}
fn grassQuery(o:vec3f,d:vec3f,mx:f32,mz:f32,surveyX:f32,surveyZ:f32,hw:f32,hl:f32,first:f32,columns:f32,level:f32,key:f32,state:f32,lean:f32,limit:f32,shadow:bool)->TurfHit{
 var hit:TurfHit=TurfHit(-1.,vec3f(0.,1.,0.),vec3f(0.,0.,0.),vec3f(1.,1.,1.),0u);
 let shiftX:f32=-lean*o.y;
 let shiftZ:f32=.39*lean*o.y;
 let ox:f32=o.x-mx+shiftX;
 let oz:f32=o.z-mz+shiftZ;
 let dx:f32=d.x-lean*d.y;
 let dz:f32=d.z+.39*lean*d.y;
 let major:bool=abs(dx)>=abs(dz);
 let lengthA:f32=select(2.*hl,2.*hw,major);
 let lengthB:f32=select(2.*hw,2.*hl,major);
 let a0:f32=select(oz,ox,major);
 let b0:f32=select(ox,oz,major);
 let da:f32=select(dz,dx,major);
 let db:f32=select(dx,dz,major);
 let ia:f32=1./(da+1e-16);
 let ib:f32=1./(db+1e-16);
 let iy:f32=1./(d.y+1e-16);
 let pitch:f32=.0625;
 let radius:f32=.043;
 let ax:f32=(-radius-a0)*ia;
 let bx:f32=(lengthA+radius-a0)*ia;
 let az:f32=(-radius-b0)*ib;
 let bz:f32=(lengthB+radius-b0)*ib;
 let ay:f32=(-o.y)*iy;
 let code:u32=u32(state*.5);
 let green:f32=state-2.*f32(code);
 let cut:f32=grassCut(state);
 let by:f32=(.154*cut-o.y)*iy;
 let entry:f32=max(.001,max(min(ax,bx),max(min(az,bz),min(ay,by))));
 var bound:f32=min(limit,min(max(ax,bx),min(max(az,bz),max(ay,by))));
 if(entry>=bound){return hit;}
 let rootX:u32=u32(i32(floor((mx+surveyX)*.25+.5)))*64u;
 let rootZ:u32=u32(i32(floor((mz+surveyZ)*.25+.5)))*64u;
 let full:bool=first>=0.;
 let grow:f32=cut*(.62+.38*green);
 let even:f32=select(0.,.36,code>0u);
 let daisies:f32=f32((code>>3u)&7u)*.0086;
 let flowers:f32=daisies+f32((code>>6u)&7u)*.0043;
 let along:f32=select(-1.,1.,da>=0.);
 let nA:f32=lengthA*16.-1.;
 let nB:f32=lengthB*16.-1.;
 let head:f32=a0+da*entry;
 let tail:f32=a0+da*bound;
 let beginA:i32=i32(max(0.,min(nA,floor((head-along*radius)*16.))));
 let endA:i32=i32(max(0.,min(nA,floor((tail+along*radius)*16.))));
 let invL:f32=1./max(1e-18,dx*dx+dz*dz);
 for(var row:i32=beginA;row>=0&&row<=i32(nA);row+=i32(along)){
   let axis:f32=f32(row)*pitch;
   // Measure from the cell, never from the volume centre. The rounded
   // coordinate system must not depend on which neighbours were packed.
   let localA:f32=select(o.z-(mz+axis)+shiftZ,o.x-(mx+axis)+shiftX,major);
   let l0:f32=(-radius-localA)*ia;
   let l1:f32=(pitch+radius-localA)*ia;
   let nearT:f32=max(.001,max(min(ay,by),min(l0,l1)));
   let farT:f32=min(bound,max(l0,l1));
   if(nearT>=bound){break;}
   let x0:f32=b0+db*nearT;
   let x1:f32=b0+db*farT;
   let beginB:i32=i32(max(0.,floor((min(x0,x1)-radius)*16.)));
   let endB:i32=i32(min(nB,floor((max(x0,x1)+radius)*16.)));
   let y:f32=o.y+d.y*nearT;
   let minY:f32=min(y,o.y+d.y*farT);
   let baseX:f32=shiftX+dx*nearT;
   let baseZ:f32=shiftZ+dz*nearT;
   for(var col:i32=beginB;col<=endB;col++){
     var i:i32=row;
     var j:i32=col;
     if(!major){i=col;j=row;}
     if(!full){
       let ui:u32=u32(i)>>u32(level);
       let uj:u32=u32(j)>>u32(level);
       let tile:u32=(ui>>3u)+(uj>>3u)*u32(columns);
       let mask:u32=grassWord(u32(-1.-first)+tile,(uj>>1u)&3u);
       let bit:u32=(ui&7u)+8u*(uj&1u);
       if(((mask>>bit)&1u)==0u){continue;}
     }
     let X:u32=rootX+u32(i);
     let Z:u32=rootZ+u32(j);
     let id:u32=hash32(u32(key)^((Z>>31u)*0x3f8ec311u)^(X*0x9e3779b1u)^(Z*0x85ebca77u));
     let vigor:f32=f32(id&255u)*.00390625;
     let potential:f32=grow*(.064+.089*vigor);
     if(vigor<.024||minY>=potential){continue;}
     let u:f32=o.x-(mx+f32(i)*pitch)+baseX-f32((id>>8u)&255u)*.000244140625;
     let v0:f32=o.z-(mz+f32(j)*pitch)+baseZ-f32((id>>16u)&255u)*.000244140625;
     // Distance to the finite chord in the undeformed horizontal plane.
     let alongT:f32=max(0.,min(farT-nearT,-(u*dx+v0*dz)*invL));
     let vx:f32=u+dx*alongT;
     let vz:f32=v0+dz*alongT;
     if(vx*vx+vz*vz>radius*radius){continue;}
     let lush:f32=grassVigor(X,Z,u32(key));
     let height:f32=potential*(.668+.332*lush);
     if(flowers>0.&&!shadow){
       // Weeds of a lawn stand together where it is moist. A head is a low dome.
       let bud:u32=hash32(id+30011u);
       let draw:f32=f32(bud&65535u)*.0000152587890625;
       let many:f32=lush*lush*(1.+lush);
       if(draw<flowers*many){
         let gold:f32=select(0.,1.,draw>=daisies*many);
         let wideness:f32=(.0088+.0062*gold)*(.8+.4*f32((bud>>16u)&255u)*.00390625);
         let squash:f32=2.6-1.1*gold;
         let up:f32=(y-.92*potential)*squash;
         let climb:f32=d.y*squash;
         let a2:f32=dx*dx+climb*climb+dz*dz;
         let b2:f32=u*dx+up*climb+v0*dz;
         let c2:f32=u*u+up*up+v0*v0-wideness*wideness;
         let root:f32=b2*b2-a2*c2;
         if(root>0.){
           let l:f32=(-b2-sqrt(root))/a2;
           let t:f32=nearT+l;
           if(t>.001&&t<bound){
             let X1:f32=(u+dx*l)/wideness;
             let Z1:f32=(v0+dz*l)/wideness;
             let n1:vec3f=normalize(vec3f(.6*X1,.8,.6*Z1));
             bound=t;
             hit=TurfHit(t,n1,vec3f(X1*X1+Z1*Z1,2.+gold,f32(bud>>24u)*.00390625),hit.through,bud);
           }
         }
       }
     }
     if(minY>=height){continue;}
     let twist:f32=f32(id>>24u)*.0245436926;
     let distance:f32=dx*v0-dz*u;
     var startX:f32=cos(twist);
     var startZ:f32=sin(twist);
     for(var line:i32=0;line<7;line++){
       let cs:f32=startX;
       let sn:f32=startZ;
       startX= -.737368879*cs-.675490294*sn;
       startZ=.675490294*cs-.737368879*sn;
       let rand:u32=hash32(id+u32(line)*45889u);
       let tip:f32=height*(.46+even+(.54-even)*f32(rand&255u)*.00390625);
       let spread:f32=.011+.031*f32((rand>>8u)&255u)*.00390625;
       let wide:f32=.00267+.0039*f32((rand>>16u)&255u)*.00390625;
       // Project the tapered strip and the incoming ray onto the
       // transverse axis. A separated pair has no quadratic roots in
       // the physical ribbon. Include a conservative rounding margin.
       let reach:f32=(dx*sn-dz*cs)*spread;
       let across:f32=abs(dx*cs+dz*sn)*wide+.000003;
       if(minY>=tip||distance<min(0.,reach)-across||distance>max(0.,reach)+across){continue;}
       let rise:f32=y/tip;
       let slope:f32=d.y/tip;
       let A:f32=.75*spread*slope*slope;
       let B:f32=.5*(spread*slope*(.25+1.5*rise)-cs*dx-sn*dz);
       let C:f32=spread*rise*(.25+.75*rise)-cs*u-sn*v0;
       let disc:f32=B*B-A*C;
       if(disc>0.){
         let chord:f32=sqrt(disc);
         let q:f32=select(chord-B,-chord-B,B>=0.);
         for(var side:i32=0;side<2;side++){
           let l:f32=select(C/q,q/(A+1e-24),side>0);
           let fraction:f32=rise+l*slope;
           let t:f32=nearT+l;
           if(l<0.||t>=bound||fraction<0.||fraction>=1.){continue;}
           let width:f32=wide*(1.-fraction*fraction);
           let offset:f32=cs*(v0+dz*l)-sn*(u+dx*l);
           if(abs(offset)>=width){continue;}
           let rib:f32=offset/width;
           let tilt:f32=spread*(.25+1.5*fraction)/tip+lean*(cs-.39*sn);
           let signN:f32=select(1.,-1.,cs*d.x+sn*d.z>tilt*d.y)/sqrt(1.+tilt*tilt);
           let tint:f32=.23*(1.-lush)+.32*vigor+.45*f32(rand>>24u)*.00390625;
           let n:vec3f=vec3f(cs*signN,-tilt*signN,sn*signN);
           if(shadow){
             // Continue the entire finite segment. Each lamina contributes
             // once at its physical crossing, independent of the tiling.
             let path:f32=laminaDepth(rib,fraction,tint)/max(.43,abs(dot(n,d)));
             let tr:f32=exp(.69*(1.-path));
             let thru:vec3f=hit.through;
             hit.through=vec3f(thru.x*.132*tr,thru.y*.313*tr,thru.z*.067*tr);
             hit.t=t;
             if(hit.through.y<=.05){return hit;}
           }else{
             // Two crossing blades can round to adjacent floats along
             // the same advected ray. Within 0.5 micrometre, break a
             // geometry tie by the stable strip key. Keep the finite
             // segment and the current cell bounds exclusive.
             if(hit.t>=0.&&t>=hit.t-.0000005&&(rand>hit.token||(rand==hit.token&&t>=hit.t))){continue;}
             bound=min(bound,t+.0000005);
             hit=TurfHit(t,n,vec3f(rib,fraction,tint),hit.through,rand);
           }
         }
       }
     }
   }
   if(row==endA){break;}
 }
 return hit;
}
fn grassTint(x:f32,y:f32,tint:f32,state:f32,px:f32)->vec3f{
 if(y>=2.){
   // A daisy is a yellow button in a white frill, a dandelion is all yellow.
   let heart:f32=max(1.-smoothstep(.13,.21,x),y-2.);
   let shade:f32=.8+.2*tint;
   return vec3f(shade*(.71+.05*heart),shade*(.71-.23*heart),shade*(.67-.64*heart));
 }
 let green:f32=state-2.*floor(state*.5);
 let rim:f32=smoothstep(.76,1.,abs(x));
 let vein:f32=1.-smoothstep(.03,.18,abs(x));
 let detail:f32=1.-smoothstep(.00025,.004,px);
 let stripe:f32=detail*(.078*sin(19.*x)+.15*rim+.22*vein);
 let light:f32=(.42+.81*y)*(.75+.47*tint)*(1.+stripe);
 let senescence:f32=smoothstep(.72,.854,tint);
 let dry:f32=min(1.,(1.-green)+.89*senescence*smoothstep(.25,.82,y)+.36*smoothstep(.78,.96,y)*smoothstep(.49,.82,tint));
 let r:f32=.042+.119*tint*tint;
 let g:f32=.092+.188*tint;
 return vec3f(light*(r+(.335-r)*dry),light*(g+(.22-g)*dry),light*(.016+.032*tint+.016*dry));
}
