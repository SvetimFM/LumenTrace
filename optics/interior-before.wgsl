// The rooms as they were before every window had a life of its own. Only drawn while
// glassLives() in optics/interior.wgsl is 0. This file goes when that stays 1.
// A civil day runs from 03:00 to the next 03:00. Shift workers, apartments
// and storefronts may remain lit across midnight. Their stable address picks
// the routine and tint, the date adds a small variation to arrival and sleep.
fn lampBefore(hour:f32,weekend:f32,tenant:f32,routine:f32,room:f32,shop:bool)->f32{
 if(shop){
   // Some businesses trade all night. Others are cafes or late restaurants.
   if(tenant<.071){return .86;}
   let late:f32=select(0.,1.,tenant>.74);
   let opens:f32=5.5+4.6*tenant+5.8*late+weekend+.72*routine;
   let closes:f32=17.3+5.4*tenant+2.1*late-.68*weekend+.55*routine;
   let trade:f32=smoothstep(opens-.16,opens,hour)*(1.-smoothstep(closes,closes+.22,hour));
   return .063+.937*trade;
 }
 if(tenant<.043){return .25;}
 let wake:f32=5.2+2.71*tenant+1.18*weekend+.54*routine;
 let home:f32=15.7+3.8*tenant+1.34*routine-1.45*weekend;
 let bed:f32=20.3+4.42*tenant+.89*routine+.33*weekend;
 let morning:f32=smoothstep(wake,wake+.11,hour)*(1.-smoothstep(wake+1.18,wake+1.37,hour));
 let evening:f32=smoothstep(home,home+.15,hour)*(1.-smoothstep(bed,bed+.13,hour));
 let indoors:f32=select(0.,.61,routine<.17+.32*weekend);
 let midday:f32=indoors*smoothstep(wake+.81,wake+1.02,hour)*(1.-smoothstep(home+.25,home+.46,hour));
 let presence:f32=max(midday,max(morning,evening));
 // A few unoccupied homes and secondary rooms stay dim even at peak hours.
 return .012+presence*select(.14,.65+.34*room,room>.18&&routine>.082);
}
// Each tenant owns an actual shared volume behind two apartment bays or
// four shop windows. X is in bay pitches, Y in window heights, Z in 2.65 m
// units. A single set of rays handles both reflection and direct views. look: one
// of the eight rooms below, less than 0 if the tenant decides.
fn roomBefore(x:f32,y:f32,du:f32,dv:f32,f:f32,shop:bool,detail:f32,lit:f32,tenant:f32,bay:f32,inset:f32,look:f32)->vec3f{
 let width:f32=select(2.,4.,shop);
 let originX:f32=width*fract(bay/width)+inset+x*(1.-2.*inset);
 let vx:f32=du*(1.-2.*inset);
 // A ray straight ahead gets a tiny slope, whose sign tells the walls that it nears.
 let invX:f32=1./select(vx,.000001,abs(vx)<.000001);
 let invY:f32=1./select(dv,.000001,abs(dv)<.000001);
 let fit:f32=fract(17.*tenant);
 let scheme:f32=fract(53.*tenant);
 let style:f32=select(floor(fit*4.)+select(0.,4.,shop),look,look>=0.);
 let depth:f32=.98+.54*fract(7.*tenant)+select(0.,.55,shop);
 let warmth:f32=.21+.74*scheme;
 let current:f32=lit*(.2+night*select(1.34,1.92,shop))*(.84+.32*fract(83.*tenant));
 let coarse:f32=.032*day+current*select(.29,.37,shop);
 let flatR:f32=coarse*(.57+.58*warmth);
 let flatG:f32=coarse*(.85-.18*warmth);
 let flatB:f32=coarse*(1.14-.85*warmth);
 // Below the room's projected detail threshold avoid all intersections.
 if(detail<=.001){return vec3f(flatR,flatG,flatB);}
 let tx:f32=(select(0.,width,invX>0.)-originX)*invX;
 let ty:f32=(select(0.,1.,invY>0.)-y)*invY;
 var z:f32=max(0.,min(depth,min(tx,ty)));
 var mat:f32=0.;
 var facet:f32=1.;
 var contact:f32=1.;
 var localX:f32=0.;
 var localY:f32=0.;
 var lamp:f32=0.;
 var printKey:f32=0.;
 let wallX:f32=originX+vx*z;
 let wallY:f32=y+dv*z;
 // Plaster, a shallow coffered ceiling and wood or tiled floor.
 if(z==ty){
   if(invY>0.){
     mat=1.;facet=.89;
     let strip:f32=abs(fract(wallX)-.5);
     if(abs(z-.66)<.047&&strip<.32){lamp=select(.74,2.4,shop);}
     if(abs(z-.66)<.061&&strip<.34&&lamp==0.){facet=.3;}
     if(shop&&abs(z-.66)<.016){facet=.32;}
   }else{
     mat=2.;
     if(style==0.||style==2.||style==6.){
       if(abs(wallX-.5*width)<.32*width&&abs(z-.5*depth)<.31*depth){mat=3.;}
     }
   }
 }else{
   let tangent:f32=select(z,wallX,z==depth);
   let span:f32=select(depth,width,z==depth);
   facet=select(.74,1.,z==depth)*(.44+.56*smoothstep(0.,.21,min(tangent,span-tangent)));
   if(wallY<.063||wallY>.959){facet*=.42;}
   if(style==4.&&wallY<.42){mat=4.;}
   // Framed geometric prints on the back wall, with a dark timber reveal.
   printKey=fract(tenant*23.+.387*floor(tangent)+select(.24,0.,z==depth));
   let printX:f32=fract(tangent)-.5;
   let printY:f32=wallY-.595;
   let wide:f32=.208+.132*printKey;
   if(style!=3.&&abs(printX)<wide&&abs(printY)<.176){
     mat=5.;
     if(abs(printX)<wide-.018&&abs(printY)<.163){
       mat=6.;localX=printX/wide;localY=printY/.176;
       if(abs(localX)>.882||abs(localY)>.857){mat=1.;}
     }
   }
 }
 // Ray/box slabs. All objects compete for the same nearest depth and hence
 // can cross the visible mullion. Small fittings are optional at distance.
 let side:f32=select(-1.,1.,scheme>.5);
 let count:i32=select(6,12,detail>.28);
 for(var i:i32=0;i<count;i++){
   var cx:f32=width*.5;var cy:f32=.17;var cz:f32=depth*.67;
   var rx:f32=.22;var ry:f32=.17;var rz:f32=.18;
   var finish:f32=4.;
   if(style==0.){
     // Sitting room. Low settee, cushions, sideboard, books, coffee table.
     if(i==0){cx+=.23*side;cy=.096;rx=.54;ry=.068;rz=.235;finish=3.;}
     if(i==1){cx+=.23*side;cy=.23;cz+=.19;rx=.54;ry=.113;rz=.057;finish=3.;}
     if(i==2){cx-=.705*side;cy=.352;cz=depth-.12;rx=.217;ry=.352;rz=.12;finish=7.;}
     if(i==3){cx+=.19*side;cz=.293;cy=.139;rx=.37;ry=.017;rz=.154;}
     if(i==4||i==5){cx+=.19*side+select(-.295,.295,i==4);cz=.293;cy=.069;rx=.022;ry=.069;rz=.137;finish=5.;}
     if(i==6||i==7){cx+=.23*side+select(-.48,.48,i==6);cy=.179;rx=.062;ry=.078;rz=.224;finish=3.;}
     if(i==8||i==9){cx+=.23*side+select(-.315,.283,i==8);cy=.231;cz+=.075;rx=.106;ry=.079;rz=.063;finish=select(1.,8.,i==8);}
     if(i==10){cz=.262;cy=.171;rx=.118;ry=.014;rz=.074;finish=8.;}
     if(i==11){cz=.262;cy=.188;rx=.09;ry=.006;rz=.067;finish=1.;}
   }else if(style==1.){
     // Workspace. Desk, drawers, monitor, steel armature and high-backed chair.
     if(i==0){cy=.295;rx=.67;ry=.022;rz=.235;}
     if(i==1){cx+=.442*side;cy=.136;rx=.185;ry=.136;rz=.21;finish=9.;}
     if(i==2){cx-=.59*side;cy=.136;rx=.02;ry=.136;rz=.213;finish=5.;}
     if(i==3){cx-=.177*side;cy=.48;cz+=.102;rx=.231;ry=.116;rz=.022;finish=10.;}
     if(i==4){cx-=.177*side;cy=.341;cz+=.102;rx=.026;ry=.026;rz=.015;finish=5.;}
     if(i==5){cx-=.119*side;cy=.293;cz-=.42;rx=.181;ry=.155;rz=.035;finish=3.;}
     if(i==6){cx-=.119*side;cy=.141;cz-=.31;rx=.18;ry=.03;rz=.154;finish=3.;}
     if(i==7){cx-=.119*side;cy=.069;cz-=.31;rx=.033;ry=.07;rz=.034;finish=5.;}
     if(i==8){cx+=.46*side;cy=.375;rx=.128;ry=.06;rz=.082;finish=7.;}
     if(i==9){cx-=.17*side;cy=.324;cz-=.093;rx=.16;ry=.008;rz=.043;finish=5.;}
     if(i>=10){cx+=select(-.944,.944,i==10);cy=.42;rx=.056;ry=.42;rz=.251;finish=7.;}
   }else if(style==2.){
     // Bedroom. Bed frame, linen, pillows, headboard, two reading lamps.
     if(i==0){cy=.102;cz=depth-.52;ry=.066;rx=.496;rz=.495;}
     if(i==1){cy=.2;cz=depth-.52;ry=.056;rx=.505;rz=.49;finish=1.;}
     if(i==2){cy=.33;cz=depth-.031;ry=.127;rx=.56;rz=.031;finish=3.;}
     if(i==3){cy=.255;cz=depth-.79;ry=.02;rx=.516;rz=.16;finish=3.;}
     if(i==4||i==5){cx+=select(-.744,.744,i==4);cy=.1;cz=depth-.177;rx=.134;ry=.1;rz=.123;finish=9.;}
     if(i==6||i==7){cx+=select(-.234,.234,i==6);cy=.285;cz=depth-.234;rx=.204;ry=.043;rz=.108;finish=1.;}
     if(i==8||i==9){cx+=select(-.744,.744,i==8);cy=.259;cz=depth-.17;rx=.009;ry=.064;rz=.009;finish=5.;}
     if(i>=10){cx+=select(-.744,.744,i==10);cy=.357;cz=depth-.17;rx=.083;ry=.039;rz=.076;finish=11.;}
   }else if(style==3.){
     // Galley. Porcelain counters, cupboards, lit splashback and island.
     if(i==0){cy=.16;cz=depth-.146;rx=.98;ry=.16;rz=.144;finish=9.;}
     if(i==1){cy=.33;cz=depth-.152;rx=.98;ry=.018;rz=.152;finish=1.;}
     if(i==2){cy=.731;cz=depth-.09;rx=.97;ry=.183;rz=.088;finish=9.;}
     if(i==3){cy=.543;cz=depth-.147;rx=.91;ry=.006;rz=.018;finish=11.;}
     if(i==4){cy=.159;cz=.446;rx=.573;ry=.159;rz=.142;}
     if(i==5){cy=.33;cz=.446;rx=.624;ry=.014;rz=.162;finish=1.;}
     if(i>=6){
       let seat:f32=select(-.291,.291,(i%2)==0);
       cx+=seat;cz=.18;cy=.11;rx=.018;ry=.11;rz=.022;finish=5.;
       if(i>=8){cy=.226;rx=.113;ry=.015;rz=.082;finish=3.;}
       if(i>=10){cy=.294;cz=.1;rx=.113;ry=.065;rz=.015;}
     }
   }else if(style==4.){
     // Cafe with built-in banquette, paired tables and three stools.
     if(i==0){cy=.182;rx=1.85;ry=.16;rz=.152;finish=3.;}
     if(i==1){cy=.184;cz=.48;rx=1.73;ry=.184;rz=.182;finish=4.;}
     if(i==2){cy=.376;cz=.48;rx=1.79;ry=.018;rz=.211;finish=1.;}
     if(i==3){cx+=.98*side;cy=.51;cz=.48;rx=.233;ry=.116;rz=.132;finish=5.;}
     if(i>=4&&i<=9){
       cx+=f32((i-4)/2)-1.;cz=.172;cy=.106;rx=.024;ry=.106;rz=.028;finish=5.;
       if((i%2)==1){cy=.219;rx=.131;ry=.022;rz=.103;finish=3.;}
     }
     if(i>=10){cx+=select(-.484,.484,i==10);cy=.427;cz=.4;rx=.04;ry=.033;rz=.046;finish=1.;}
   }else if(style==5.){
     // Bookseller with wall shelves and low freestanding display tables.
     if(i==0){cy=.423;cz=depth-.069;rx=1.98;ry=.423;rz=.069;finish=7.;}
     if(i==1||i==2){cx+=select(-1.73,1.73,i==1);cy=.375;cz=.87;rx=.23;ry=.375;rz=.437;finish=7.;}
     if(i==3){cy=.156;cz=.57;rx=1.09;ry=.156;rz=.211;finish=9.;}
     if(i==4){cy=.318;cz=.57;rx=1.124;ry=.017;rz=.218;finish=1.;}
     if(i>=5){cx+=(f32(i)-8.)*.294;cz=.52;rx=.126;ry=.017+.053*fract(f32(i)*.39);rz=.141;cy=.335+ry;finish=select(8.,3.,(i%2)==0);}
   }else if(style==6.){
     // Ceramic gallery. Plinths and stacked turned forms.
     cx+=f32(i%3)-1.;cz=.54+.28*fract(cx*.51);
     let baseY:f32=.265+.199*fract(cx*.43+scheme);
     cy=baseY*.5;ry=cy;rx=.209;rz=.186;finish=1.;
     if(i>=3){cy=baseY+.062;rx=.115;ry=.062;rz=.096;finish=select(3.,8.,i%3==0);}
     if(i>=6){cy=baseY+.171;rx=.07;ry=.047;rz=.059;}
     if(i>=9){cy=baseY+.234;rx=.096;ry=.016;rz=.082;}
   }else{
     // Restaurant. Booths, table linens and rear bar.
     if(i==0){cy=.324;cz=depth-.108;rx=1.84;ry=.324;rz=.108;finish=7.;}
     if(i==1){cy=.651;cz=depth-.122;rx=1.84;ry=.008;rz=.108;finish=11.;}
     if(i>=2){
       cx+=select(-.968,.968,(i%2)==0);cz=.58;cy=.137;rx=.342;ry=.137;rz=.221;finish=1.;
       if(i>=4&&i<8){cx+=select(-.481,.481,i<6);cy=.196;rx=.082;ry=.196;rz=.253;finish=3.;}
       if(i>=8){cx+=.081;cy=.304;rx=.015;ry=.031;rz=.015;finish=11.;}
       if(i>=10){cx-=.235;cy=.365;rx=.049;ry=.096;rz=.044;finish=5.;}
     }
   }
   // A soft contact shadow around furniture that meets the floor.
   if((mat==2.||mat==3.)&&z==ty){
     let edge:f32=max(abs(wallX-cx)-rx,abs(z-cz)-rz);
     contact=min(contact,.52+.48*smoothstep(-.02,.122,edge+cy-ry));
   }
   let ax:f32=(cx-originX)*invX;
   let ay:f32=(cy-y)*invY;
   let wx:f32=abs(invX)*rx;
   let wy:f32=abs(invY)*ry;
   var hit:f32=max(cz-rz,max(ax-wx,ay-wy));
   if(style==6.&&i>=3&&hit<z){
     // Intersect the elliptical cylinder inside a ceramic's bounding box.
     let ox:f32=(originX-cx)/rx;
     let dx:f32=vx/rx;
     let a:f32=dx*dx+1./(rz*rz);
     let b:f32=ox*dx-cz/(rz*rz);
     let det:f32=b*b-a*(ox*ox+sq(cz/rz)-1.);
     if(det<0.){continue;}
     let span:f32=sqrt(det);
     hit=max(ay-wy,(-b-span)/a);
     if(hit>(span-b)/a){continue;}
   }
   if(hit>0.&&hit<z&&hit<=min(cz+rz,min(ax+wx,ay+wy))){
     z=hit;mat=finish;lamp=0.;contact=1.;
     localX=(originX+vx*z-cx)/rx;
     localY=(y+dv*z-cy)/ry;
     facet=select(.68,1.,hit==cz-rz);
     if(hit==ay-wy){facet=select(1.28,.29,invY>0.);}
     if(style==6.&&i>=3){
       facet*=1.52-.74*localX*localX+1.84*sq(max(0.,1.-abs(localX+.49)*8.));
       if(abs(localY)>.77){facet*=.66;}
     }
   }
 }
 // Clusters of pendant shades hang over the shared space.
 let drop:f32=.54+.34*scheme;
 let pendX:f32=originX+vx*drop;
 let pendY:f32=y+dv*drop;
 let hang:f32=.656+.12*fract(tenant*8.);
 let offset:f32=select(.5,.3+.42*scheme,shop);
 let cable:f32=abs(fract(pendX-offset+.5)-.5);
 if(z>drop&&pendY>hang&&cable<.006){z=drop;mat=5.;facet=.62;lamp=0.;}
 if(z>drop&&abs(pendY-hang)<.056&&cable<.131-.91*(pendY-hang)){
   z=drop;mat=select(4.,11.,pendY<hang-.026);facet=.74;lamp=.16;
 }
 // A potted plant between the glass and the room, with paired leaf blades.
 let stemX:f32=width*.5+side*(width*.5-.205);
 let leafX:f32=originX+vx*.255-stemX;
 let leafY:f32=y+dv*.255;
 if(z>.255&&abs(leafX)<.18&&leafY<.587&&style!=3.){
   let shoot:f32=fract(8.7*leafY+select(.36,0.,leafX<0.))-.5;
   let u:f32=abs(leafX)*6.;
   let mask:f32=sq(2.*u-1.)+sq(4.3*(shoot-.46*(u-.5)));
   if(leafY>.1&&(mask<1.||abs(leafX)<.007)){
     z=.255;mat=12.;facet=.76+.36*shoot;lamp=0.;
   }
   if(leafY<=.19&&abs(leafX)<.066+leafY*.24){z=.255;mat=8.;facet=.94-3.*leafX;lamp=0.;}
 }
 // Folded curtain panels and venetian blinds sit just behind the glass.
 if(!shop&&z>.036){
   let edge:f32=abs(x+du*.036-.5);
   if(f<.47&&edge>.246+.32*f){
     z=.036;mat=1.;facet=.38+.18*cos(edge*141.);lamp=0.;
   }
   if(f>.75&&y+dv*.036>.48*scheme+.4){
     let slat:f32=fract((y+dv*.036)*26.);
     facet*=.17+.78*smoothstep(.08,.35,slat);lamp*=.19;
   }
 }
 let px:f32=originX+vx*z;
 let py:f32=y+dv*z;
 var color:vec3f=vec3f(.66,.618,.53);
 let accent:vec3f=vec3f(.064+.58*scheme,.155+.22*fract(tenant*71.),.515-.452*scheme);
 if(mat==1.){color=vec3f(.86,.812,.717);}
 if(mat==2.||mat==4.){
   let grain:f32=.85+.1*cos(72.*px+2.*cos(py*37.+z*15.))+.13*fract(px*6.);
   color=vec3f(.311,.151,.061);facet*=grain;
   if(mat==2.&&fract(px*5.)<.033){facet*=.51;}
 }
 if(mat==3.){
   color=accent;
   facet*=.93+.13*cos(54.*px)+.07*cos(py*141.);
   if(style==0.&&abs(localY)>.89){facet*=.58;}
 }
 if(mat==5.){color=vec3f(.026,.024,.021);}
 if(mat==6.){
   color=accent;
   let sun:vec3f=vec3f(.93,.571,.137);
   let ink:vec3f=vec3f(.035,.067,.105);
   let paper:vec3f=vec3f(.811,.719,.571);
   if(printKey<.33){
     if(sq(localX-.4+2.*printKey)+sq(localY-.27)<.127){color=sun;}
     if(localY<.24*cos(5.*localX+fit*4.)-.31){color=ink;}
   }else if(printKey<.66){
     color=paper;
     if(sq(localX+.23)+sq(localY-.21)<.247){color=accent;}
     if(abs(localY+localX*.64)<.126){color=ink;}
     if(sq(localX-.39)+sq(localY+.35)<.118){color=sun;}
   }else{
     color=ink;
     if(localY<.47-1.42*abs(localX+.19)){color=paper;}
     if(localY<.19-1.22*abs(localX-.37)){color=accent;}
     if(localY<-.44){color=vec3f(.05,.27,.296);}
   }
 }
 if(mat==7.){
   let index:f32=floor(34.*px)+17.*floor(7.*py);
   let hue:f32=fract(index*.437+scheme);
   color=vec3f(.044+.45*hue,.088+.297*fract(37.*hue),.36-.326*hue);
   if(fract(7.*py)>.65+.23*hue){color=vec3f(.033,.027,.019);}
   if(fract(7.*py)<.066||fract(2.7*px)<.055){color=vec3f(.43,.254,.107);}
   if(fract(7.*py)>.225&&fract(7.*py)<.31){facet*=2.;}
 }
 if(mat==8.){color=vec3f(.78,.246,.073);}
 if(mat==9.){
   color=accent;
   if(fract(px*3.9)<.027||fract(py*7.8)<.045){facet*=.35;}
   if(fract(py*7.8)>.84&&abs(fract(px*3.9)-.5)<.22){color=vec3f(.73,.48,.19);}
 }
 if(mat==10.){
   color=vec3f(.015,.032,.052);
   if(abs(localX)<.93&&abs(localY)<.87){lamp=.52+.227*cos(4.*localX+1.3*localY);}
 }
 if(mat==11.){color=vec3f(.921,.635,.374);lamp=2.72;}
 if(mat==12.){color=vec3f(.046,.241,.058);}
 // Inverse-square falloff softened by finite shade size. The overhead
 // fixture and spill from the facade light surfaces independently.
 let distance2:f32=sq(fract(px-offset+.5)-.5)+sq(py-hang)+sq(z-drop);
 let pool:f32=.145/(.087+distance2);
 let skylight:f32=day*(.056+.31*sq(1.-z/depth));
 let indirect:f32=facet*contact*current*(.27+pool+.32*py)*(.77+.23*py);
 let bulbs:f32=current*lamp;
 let red:f32=color.x*(indirect*(.66+.53*warmth)+.72*skylight)+bulbs*select(1.,.31,mat==10.);
 let green:f32=color.y*(indirect*(.98-.32*warmth)+.89*skylight)+bulbs*.76;
 let blue:f32=color.z*(indirect*(1.12-.81*warmth)+skylight)+bulbs*select(.49,1.32,mat==10.);
 return vec3f(mix(flatR,red,detail),mix(flatG,green,detail),mix(flatB,blue,detail));
}
// What a pane showed from behind it, with the numbers that lifeBehind() gets.
fn lifeBefore(x:f32,y:f32,du:f32,dv:f32,kind:f32,look:f32,detail:f32,bay:f32,inset:f32,storey:u32,hour:f32,weekend:f32,date:u32,share:f32)->vec3f{
 let shop:bool=kind==1.;
 let household:u32=storey+u32(i32(floor(bay/select(2.,4.,shop))))*6197u;
 let tenant:f32=unit(household+2387u);
 let routine:f32=unit(household+date*7877u);
 var lamps:f32=select(1.,.06,unit(household+911u)>share);
 var close:f32=detail;
 if(look<-1.){lamps=0.;close=0.;}
 let lit:f32=lamps*lampBefore(hour,weekend,tenant,routine,fract(31.75*tenant),shop);
 return roomBefore(x,y,du,dv,unit(u32(i32(bay))*139u+storey),shop,close,lit,tenant,bay,inset,look);
}
