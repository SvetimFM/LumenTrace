// A civil day runs from 03:00 to the next 03:00. Shift workers, apartments
// and storefronts may remain lit across midnight. Their stable address picks
// the routine and tint, the date adds a small variation to arrival and sleep.
// use: 0 a sitting room, 1 a study, 2 a bedroom, 3 a kitchen, below 0 any.
fn lampSchedule(hour:f32,weekend:f32,tenant:f32,routine:f32,room:f32,shop:bool,use1:f32)->f32{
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
 // A bedroom has light for the last hour of a day, a kitchen while they cook and eat.
 var from1:f32=home;
 var till:f32=bed;
 if(use1==2.){from1=max(home,bed-.7-1.1*routine);till=bed+.45;}
 if(use1==3.){till=min(bed,home+2.1+2.6*room);}
 let evening:f32=smoothstep(from1,from1+.15,hour)*(1.-smoothstep(till,till+.13,hour));
 let indoors:f32=select(0.,.61,routine<.17+.32*weekend);
 let midday:f32=indoors*smoothstep(wake+.81,wake+1.02,hour)*(1.-smoothstep(home+.25,home+.46,hour));
 let presence:f32=max(midday,max(morning,evening));
 // A few unoccupied homes and secondary rooms stay dim even at peak hours.
 return .012+presence*select(.14,.65+.34*room,room>.18&&routine>.082);
}
// Each tenant owns an actual shared volume behind two apartment bays or
// four windows of a shop or an office. X is in bay pitches, Y in window heights, Z in
// 2.65 m units. A single set of rays handles both reflection and direct views. kind:
// 0 a flat, 1 a shop, 2 an office. look: one of the eight rooms below, less than 0
// if the tenant decides. tone: colour of its lamps, screen: light of a television.
fn bayRoom(x:f32,y:f32,du:f32,dv:f32,kind:f32,detail:f32,lit:f32,tone:vec3f,screen:f32,tenant:f32,bay:f32,inset:f32,look:f32)->vec3f{
 let shop:bool=kind==1.;
 let work:bool=kind==2.;
 let width:f32=select(4.,2.,kind==0.);
 // Most offices have no wall between them and the next.
 let open:bool=work&&fract(29.*tenant)<.7;
 let originX:f32=width*fract(bay/width)+inset+x*(1.-2.*inset);
 let vx:f32=du*(1.-2.*inset);
 // A ray straight ahead gets a tiny slope, whose sign tells the walls that it nears.
 let invX:f32=1./select(vx,.000001,abs(vx)<.000001);
 let invY:f32=1./select(dv,.000001,abs(dv)<.000001);
 let fit:f32=fract(17.*tenant);
 let scheme:f32=fract(53.*tenant);
 let style:f32=select(floor(fit*4.)+select(0.,4.,shop),look,look>=0.);
 let depth:f32=.98+.54*fract(7.*tenant)+select(0.,.55,shop)+select(0.,1.3,open);
 let current:f32=lit*(.2+night*select(1.34,1.92,shop))*(.84+.32*fract(83.*tenant));
 let coarse:f32=current*select(.33,.29,kind==0.);
 let flatR:f32=.014*day+coarse*tone.x+.035*screen;
 let flatG:f32=.018*day+coarse*tone.y+.075*screen;
 let flatB:f32=.02*day+coarse*tone.z+.17*screen;
 // Below the room's projected detail threshold avoid all intersections.
 if(detail<=.001){return vec3f(flatR,flatG,flatB);}
 let tx:f32=(select(0.,width,invX>0.)-originX)*invX;
 let ty:f32=(select(0.,1.,invY>0.)-y)*invY;
 var z:f32=max(0.,min(depth,min(select(tx,1000.,open),ty)));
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
     if(work){
       // Lamps in rows as long as the storey: panels, lines along the front or
       // lines that lead away from it.
       let sort:f32=fract(41.*tenant);
       let row:f32=.9*abs(fract(z/.9+.35)-.5);
       let col:f32=abs(fract(wallX)-.5);
       let strip:bool=select(select(col<.045,row<.038,sort<.66),col<.24&&row<.09,sort<.4);
       if(strip){lamp=1.9;}
       else if(fract(z*4.4)<.045||fract(wallX*2.)<.02){facet=.7;}
     }else if(shop){
       let strip:f32=abs(fract(wallX)-.5);
       if(abs(z-.66)<.047&&strip<.32){lamp=2.4;}
       if(abs(z-.66)<.061&&strip<.34&&lamp==0.){facet=.3;}
       if(abs(z-.66)<.016){facet=.32;}
     }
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
 var side:f32=select(-1.,1.,scheme>.5);
 // The desks of an office come back with every second window.
 var middle:f32=width*.5;
 if(work){
   let nth:f32=max(0.,min(1.,floor(.5*(originX+vx*.55))));
   middle=1.+2.*select(nth,floor(.5*(originX+vx*.55)),open);
   side*=1.-2.*fract(.5*floor(.5*middle))*2.;
 }
 let count:i32=select(6,12,detail>.28);
 for(var i:i32=0;i<count;i++){
   var cx:f32=middle;var cy:f32=.17;var cz:f32=select(depth*.67,.7,open);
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
 // A lamp on a cable, a lamp on a stand or a bowl under the ceiling. Shops have
 // one of the first before every window, a flat has one lamp in a room.
 let drop:f32=.54+.34*scheme;
 let fixture:f32=select(floor(3.*fract(29.*tenant)),0.,shop);
 let pendX:f32=originX+vx*drop;
 let pendY:f32=y+dv*drop;
 let hang:f32=select(select(.93,.5,fixture==1.),.656+.12*fract(tenant*8.),fixture==0.);
 let offset:f32=width*(.22+.56*scheme);
 let cable:f32=select(abs(pendX-offset),abs(fract(pendX-.3-.42*scheme+.5)-.5),shop);
 if(!work){
   if(z>drop&&select(hang-pendY,pendY-hang,fixture==0.)>0.&&cable<.006&&fixture<2.){z=drop;mat=5.;facet=.62;lamp=0.;}
   if(z>drop&&abs(pendY-hang)<select(.056,.02,fixture==2.)&&cable<.131-.91*(pendY-hang)){
     z=drop;mat=select(4.,11.,pendY<hang-.026||fixture>0.);facet=.74;lamp=.16;
   }
 }
 // A few have a large plant between the glass and the room, with paired leaves.
 let stemX:f32=width*.5+side*(width*.5-.205);
 let leafX:f32=originX+vx*.255-stemX;
 let leafY:f32=y+dv*.255;
 if(z>.255&&abs(leafX)<.18&&leafY<.587&&fract(11.3*tenant)<.22){
   let shoot:f32=fract(8.7*leafY+select(.36,0.,leafX<0.))-.5;
   let u:f32=abs(leafX)*6.;
   let mask:f32=sq(2.*u-1.)+sq(4.3*(shoot-.46*(u-.5)));
   if(leafY>.1&&(mask<1.||abs(leafX)<.007)){
     z=.255;mat=12.;facet=.76+.36*shoot;lamp=0.;
   }
   if(leafY<=.19&&abs(leafX)<.066+leafY*.24){z=.255;mat=8.;facet=.94-3.*leafX;lamp=0.;}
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
 // Inverse-square falloff softened by finite shade size. The rows of lamps
 // over an office give the same light everywhere.
 let distance2:f32=sq(select(px-offset,fract(px-.3-.42*scheme+.5)-.5,shop))+sq(py-hang)+sq(z-drop);
 let pool:f32=select(.145/(.087+distance2),.42,work);
 // What comes in from the sky is a few hundredths of the light outside, but close
 // to the window it is more.
 let skylight:f32=day*(.012+.16/(1.+6.*z*z));
 let indirect:f32=facet*contact*current*(.27+pool+.32*py)*(.77+.23*py);
 let bulbs:f32=current*lamp;
 let glow1:f32=screen*facet*(.12+.3/(1.+3.*distance2));
 let red:f32=color.x*(indirect*tone.x+.72*skylight+.3*glow1)+bulbs*select(tone.x,.31,mat==10.);
 let green:f32=color.y*(indirect*tone.y+.89*skylight+.62*glow1)+bulbs*select(tone.y,.76,mat==10.);
 let blue:f32=color.z*(indirect*tone.z+skylight+1.5*glow1)+bulbs*select(tone.z,1.32,mat==10.);
 return vec3f(mix(flatR,red,detail),mix(flatG,green,detail),mix(flatB,blue,detail));
}
// Two switches. paneLean 1: every pane has a face of its own. 0: all glass of a front
// is one mirror.
fn paneLean()->f32{return 1.;}
// glassLives 1: every window has a life of its own. 0: the rooms of
// optics/interior-before.wgsl, because closed curtains near the street look like
// painted boards and lit windows do not add up to their share.
fn glassLives()->f32{return 0.;}
// No two panes lie in one plane, and none is flat. That breaks the roof line that
// a glass front mirrors at every bar and bows it inside each pane. Slopes along u
// and v in radians: a lean of the pane in its frame, the pillow of a sealed unit
// and the ripples of the sheet. Every part has the mean zero and fades before a
// pixel is wider than what it draws, so a wall keeps its mean reflection.
// window: its number, pane: which of its panes, u w: metres from the middle, hu
// hv: half its size, fu fv: what a pixel spans there. wave: as in facade.py.
fn paneBend(window:u32,pane:f32,u:f32,w:f32,hu:f32,hv:f32,fu:f32,fv:f32,wave:f32)->vec3f{
 let near:f32=1.-smoothstep(.35,1.,.5*max(fu/hu,fv/hv));
 if(near<=0.||paneLean()<=0.){return vec3f(0.,0.,0.);}
 // A third of the old windows has new glass (assumed).
 let old:bool=wave>0.&&unit(window+4409u)<.67;
 let key:u32=window+u32(pane)*40503u;
 let a:f32=2.*unit(key+1187u)-1.;
 let b:f32=2.*unit(key+2521u)-1.;
 // Units of a glass front are set to 2 or 3 mm over their width (assumed: within
 // 3 mrad), sashes and putty are less exact.
 let lean:f32=select(.003,.0025+.6*wave,wave>0.);
 var su:f32=lean*a*(.4+.6*a*a);
 var sv:f32=lean*b*(.4+.6*b*b);
 let c:f32=2.*unit(key+3643u)-1.;
 if(!old){
   // The gas between two panes keeps its mass. 20 K or 40 hPa away from the day
   // when it was sealed, 16 mm of it move the middle of each pane by 1.7 mm
   // (ideal gas, a plate on four edges). Panes under 0.4 m are too stiff for that
   // (characteristic length of EN 16612).
   let rise:f32=.0017*c/(1.+sq(sq(.195/min(hu,hv))));
   let x:f32=1.5708*u/hu;
   let y:f32=1.5708*w/hv;
   su-=1.5708*rise/hu*sin(x)*cos(y);
   sv-=1.5708*rise/hv*cos(x)*sin(y);
 }
 // Sheet that was drawn from the melt has ripples across its way, most of 5 to 20
 // cm. Tempered float glass has the print of the rollers of its furnace, less than
 // a tenth of a millimetre every 27 cm.
 let deep:f32=select(.0007,wave,old);
 let turned:bool=old&&c>.4;
 let s:f32=select(w,u,turned);
 let t:f32=select(u,w,turned);
 let f:f32=select(fv,fu,turned);
 let g:f32=select(fu,fv,turned);
 let turn:f32=6.2832*unit(key+5689u);
 var along:f32=0.;
 var aside:f32=0.;
 if(old){
   along=deep*(.5*sin(31.4*s+turn+1.7*sin(2.3*t+turn))*(1.-smoothstep(.05,.13,f))
     +.36*sin(68.*s+2.*turn+1.1*sin(5.1*t))*(1.-smoothstep(.023,.06,f))
     +.18*sin(121.*s-turn+1.9*sin(3.7*t-turn))*(1.-smoothstep(.013,.034,f)));
   aside=.28*deep*sin(17.*t+3.*turn+sin(6.3*s))*(1.-smoothstep(.09,.24,g));
 }else{
   along=deep*sin(23.3*s+turn)*(1.-smoothstep(.068,.18,f));
 }
 su+=select(aside,along,turned);
 sv+=select(along,aside,turned);
 return vec3f(su*near,sv*near,0.);
}
// Light of a lamp of so many kelvin beside a white of 4200 K, which a picture of a
// street at night takes for white. Planck's law, fitted from 2000 to 6500 K.
fn lampTone(kelvin:f32)->vec3f{
 let m:f32=1000./kelvin;
 return vec3f(.149+3.372*m+.929*m*m,1.095-.106*m-1.287*m*m,max(.05,3.367-12.882*m+12.818*m*m));
}
// What the people behind a window have done, from a few numbers of its own. lamp:
// how bright their lamps are, tone: the colour of that light, screen: the light of
// a television. front: what hangs before the window, 0 nothing, 1 a net curtain,
// 2 a roller blind, 3 slats. drop: how far it is down. left right: how much of
// the width a curtain covers from either side. cloth: its colour, paint: that of
// the blind. still: what stands on the sill.
struct Life{lamp:f32,tone:vec3f,screen:f32,front:f32,drop:f32,left:f32,right:f32,cloth:vec3f,paint:vec3f,still:f32}
// kind: 0 a flat, 1 a shop, 2 an office. storey room window: their numbers. share:
// of the rooms that are lit in the evening. sunny: how much the sun falls on the
// front.
fn lifeOf(kind:f32,look:f32,hour:f32,weekend:f32,tenant:f32,routine:f32,storey:u32,room:u32,window:u32,share:f32,net:f32,cool:f32,sunny:f32)->Life{
 let own:f32=unit(window+571u);
 let mood:f32=unit(room+1297u);
 let tint:f32=unit(room+2963u);
 let cloth:f32=unit(room+4111u);
 let taste:f32=unit(room+7001u);
 var lamp:f32=0.;
 var kelvin:f32=2700.;
 var screen:f32=0.;
 var front:f32=0.;
 var drop:f32=0.;
 var left:f32=0.;
 var right:f32=0.;
 var still:f32=0.;
 var paint:vec3f=vec3f(.62,.6,.55);
 if(kind==1.){
   lamp=lampSchedule(hour,weekend,tenant,routine,fract(31.75*tenant),kind==1.,-1.)*select(.06,1.,unit(room+911u)<=share)*(.7+.7*mood);
   kelvin=2800.+1700.*tint+900.*cool;
 }else if(kind==2.){
   // One firm has a storey. Half of them are gone by seven, one in six still has
   // light at nine and one in ten at midnight. A few rooms stay on by themselves,
   // and one in eight is dark all day (assumed).
   let firm:f32=unit(storey+3331u);
   let start:f32=6.4+2.6*unit(storey+5227u);
   let close:f32=17.7+1.6*share*firm/(1.02-firm);
   let open:f32=select(1.,0.,weekend>.5&&firm<.88);
   var on:f32=open*smoothstep(start,start+.1,hour)*(1.-smoothstep(close,close+.1,hour))*select(1.,0.,mood<.12);
   on=max(on,select(0.,1.,firm>.97));
   on=max(on,select(0.,1.,tint<.09)*smoothstep(8.,8.1,hour)*(1.-smoothstep(19.+40.*tint,19.1+40.*tint,hour)));
   lamp=(.012+.988*on)*(.8+.45*unit(storey+811u));
   kelvin=3500.+1500.*unit(storey+811u)+900.*cool;
   // A house has one sort of blinds. People let them down when the sun is on them,
   // and many forget to pull them up again.
   let sort:f32=fract(7.*cool+13.*net+unit(storey%7u+433u));
   front=select(2.,3.,sort<.5);
   let level:f32=mix(mood,own,.35);
   drop=select(.05,.05+.9*fract(5.3*level),level>.62-.42*sunny);
   if(level>.9-.45*sunny){drop=1.;}
   paint=vec3f(.5+.2*sort,.5+.18*sort,.48+.16*sort);
   if(own>.42){still=5.+floor(3.*fract(own*9.7));}
 }else{
   let use1:f32=select(floor(4.*fract(17.*tenant)),look,look>=0.);
   lamp=lampSchedule(hour,weekend,tenant,routine,fract(31.75*tenant),kind==1.,use1)*select(.06,1.,unit(room+911u)<=share);
   // Most lamps of a home are as warm as a filament. Kitchens are whiter, and in
   // some countries every room is.
   kelvin=2150.+950.*tint+select(0.,700.,use1==3.)+select(0.,2300.,unit(room+77u)<cool);
   if(use1==0.&&taste<.24&&lamp>.2){screen=night;lamp*=.12;}
   lamp*=.22+1.5*mood*mood+.35*own;
   // Curtains are drawn when it gets dark, in a bedroom nearly always.
   let shut:f32=mix(.07+.2*sunny,select(.34,.72,use1==2.),night);
   let gather:f32=.05+.12*fract(cloth*7.);
   if(taste<.8){
     left=gather;
     right=gather*(.6+.8*own);
     if(own<shut){left=.5+.02*own;right=.5;}
     else if(own<shut+.16){left=.12+.36*fract(own*37.);right=.1+.38*fract(own*91.);}
   }
   if(unit(room+6133u)<net){front=1.;drop=1.;}
   else if(taste>.62){
     front=select(2.,3.,cloth<.4);
     drop=select(.04+.3*own,.15+.8*fract(own*23.),own<.3+.3*sunny+.2*night);
   }
   if(own>.5){still=1.+floor(4.*fract(own*11.3));}
   paint=vec3f(.74-.3*cloth,.7-.34*cloth,.62-.34*cloth);
 }
 // Linen and grey for most, a strong colour for some.
 var dye:vec3f=vec3f(.7-.25*tint,.66-.27*tint,.57-.27*tint);
 if(cloth>.62){dye=vec3f(.42,.27,.11);}
 if(cloth>.71){dye=vec3f(.36,.07,.05);}
 if(cloth>.8){dye=vec3f(.09,.15,.24);}
 if(cloth>.88){dye=vec3f(.14,.22,.13);}
 if(cloth>.95){dye=vec3f(.09,.085,.08);}
 return Life(lamp,lampTone(kelvin),screen,front,drop,left,right,dye,paint,still);
}
// The inner side of the glass as one layer. clear: how much of the room can still
// be seen, ink: what it sends back of the light from outside, back: what it lets
// through of the light of the room.
struct Screen{clear:f32,ink:vec3f,back:vec3f}
fn stepAt(x:f32,edge:f32,f:f32)->f32{return max(0.,min(1.,.5+(x-edge)/f));}
// x y: place in the window from its left lower corner in metres, wide high: its
// size, floor1: how high it begins above the floor. run rise: slope of the ray, fx
// fy: what a pixel spans.
fn hungAt(life:Life,x:f32,y:f32,wide:f32,high:f32,floor1:f32,run:f32,rise:f32,fx:f32,fy:f32)->Screen{
 var clear:f32=1.;
 var ink:vec3f=vec3f(0.,0.,0.);
 var back:vec3f=vec3f(0.,0.,0.);
 // What stands on the sill or close behind the glass, 15 cm away.
 if(life.still>0.){
   let sx:f32=x+.15*run;
   let sy:f32=y+.15*rise;
   let at:f32=wide*(.2+.6*fract(life.still*.37+life.left*5.+3.*life.cloth.x));
   let q:f32=sx-at;
   var share:f32=0.;
   var c:vec3f=vec3f(.05,.05,.05);
   if(life.still<3.){
     // A plant in its pot. Leaves hide half of what is behind them.
     let big:f32=select(.14,.27,life.still==2.);
     let pot:f32=stepAt(sx,at-.07,fx)*(1.-stepAt(sx,at+.07,fx))*stepAt(sy,0.,fy)*(1.-stepAt(sy,.13,fy));
     let r:f32=(sq(q/big)+sq((sy-.13-big)/(1.25*big)))*(1.+.35*sin(23.*q+31.*sy)*cos(41.*q-17.*sy));
     let leaf:f32=(1.-smoothstep(.6,1.25,r))*(.62+.38*sin(67.*q+29.*sy)*cos(53.*sy-31.*q)*(1.-smoothstep(.03,.1,fx)));
     share=max(pot,leaf);
     c=vec3f(mix(.05,.34,pot),mix(.11,.15,pot),mix(.03,.08,pot));
   }else if(life.still<4.){
     // Books and boxes.
     share=stepAt(q,-.2,fx)*(1.-stepAt(q,.2,fx))*stepAt(sy,0.,fy)*(1.-stepAt(sy,.17+.07*floor(6.*q),fy));
     c=vec3f(.3,.2+.1*sin(40.*q),.16);
   }else if(life.still<5.){
     // A table lamp: its shade glows with the others.
     let shade1:f32=stepAt(.14-.35*(sy-.3),abs(q),fx)*stepAt(sy,.24,fy)*(1.-stepAt(sy,.44,fy));
     let foot:f32=stepAt(.012+.05*(1.-stepAt(sy,.03,fy)),abs(q),fx)*stepAt(sy,0.,fy)*(1.-stepAt(sy,.24,fy));
     share=max(shade1,foot);
     c=vec3f(.5*shade1+.06,.46*shade1+.05,.38*shade1+.04);
     back=vec3f(6.*shade1,5.6*shade1,5.*shade1);
   }else{
     // The backs of screens on their desks, 75 cm above the floor.
     let h:f32=sy+floor1-.75;
     let nearest:f32=abs(sx-1.4*floor(sx/1.4)-.7);
     let screen1:f32=stepAt(.27,nearest,fx)*stepAt(h,.12,fy)*(1.-stepAt(h,.46,fy));
     let stand:f32=stepAt(.03,nearest,fx)*stepAt(h,0.,fy)*(1.-stepAt(h,.12,fy));
     let desk:f32=stepAt(h,-.03,fy)*(1.-stepAt(h,0.,fy));
     share=max(select(0.,max(screen1,stand),life.still<7.),desk);
     c=vec3f(.045,.047,.05);
   }
   ink=vec3f(c.x*share,c.y*share,c.z*share);
   clear-=share;
 }
 // Curtains hang in folds, a hand behind the glass.
 let cx:f32=(x+.11*run)/wide;
 let gone:f32=max(1.-stepAt(cx,life.left,fx/wide),stepAt(cx,1.-life.right,fx/wide))*select(0.,1.,life.left>0.);
 let folds:f32=(1.-smoothstep(.03,.1,fx))*sin(58.*cx*wide+1.3*sin(9.*cx*wide+20.*life.cloth.y));
 if(gone>0.){
   let lit:f32=gone*(1.+.34*folds);
   let thin:f32=gone*(.1+.16*life.cloth.y)*(1.-.4*folds);
   clear*=1.-gone;
   ink=vec3f(mix(ink.x,life.cloth.x*lit/max(.001,gone),gone),mix(ink.y,life.cloth.y*lit/max(.001,gone),gone),mix(ink.z,life.cloth.z*lit/max(.001,gone),gone));
   back=vec3f(back.x*(1.-gone)+thin*(.25+life.cloth.x),back.y*(1.-gone)+thin*(.25+life.cloth.y),back.z*(1.-gone)+thin*(.25+life.cloth.z));
 }
 // A net or a blind is the nearest to the glass.
 if(life.front>0.){
   let edge:f32=high*(1.-life.drop);
   let by:f32=y+.05*rise;
   let down:f32=stepAt(by,edge,fy);
   var dense:f32=.97;
   var thin:f32=.16;
   var c:vec3f=life.paint;
   var tone:f32=1.-.45*down*(1.-stepAt(by,edge+.03,fy));
   if(life.front==1.){
     dense=.6;thin=.33;
     c=vec3f(.8,.8,.78);
     tone=1.+.16*(1.-smoothstep(.03,.1,fx))*sin(71.*(x+.05*run)+2.*sin(5.*x));
   }
   if(life.front==3.){
     // Slats of 5 cm, half open. Seen from below, more of the room is hidden.
     dense=max(.35,min(.95,.62+.5*rise));
     let slat:f32=lineShare(by*20.,dense,20.*fy);
     tone*=1.1-.25*fract(by*20.)*(1.-smoothstep(.02,.05,fy));
     dense=slat;thin=.12;
   }
   let hides:f32=down*dense;
   let behind:f32=thin*(.2+.8*clear);
   clear*=1.-hides;
   ink=vec3f(mix(ink.x,c.x*tone,hides),mix(ink.y,c.y*tone,hides),mix(ink.z,c.z*tone,hides));
   back=vec3f(back.x*(1.-hides)+hides*behind*c.x,back.y*(1.-hides)+hides*behind*c.y,back.z*(1.-hides)+hides*behind*c.z);
 }
 return Screen(clear,ink,back);
}
// All that a pane shows from behind it. light: what comes out, ink: how much of the
// light from the street the things behind it send back, sun: share of the sunlight
// that falls on them.
struct Behind{light:vec3f,ink:vec3f,sun:f32}
// x y du dv inset bay look: as bayRoom() has them. half tall: half the width of the
// window and the height of the storey in metres, foot head: where the window begins
// and ends in the storey, floor1: how high above the floor. fx fy: metres that a
// pixel spans. house storey room window: numbers of the place. share net cool: see
// lifeOf(). deep: metres from the wall to the glass. sun: cosine of the sunlight,
// and how far a shadow falls to the right and down for every metre of depth.
fn lifeBehind(x:f32,y:f32,du:f32,dv:f32,kind:f32,look:f32,detail:f32,bay:f32,inset:f32,half:f32,tall:f32,foot:f32,head:f32,floor1:f32,fx:f32,fy:f32,house:u32,storey:u32,room:u32,window:u32,hour:f32,weekend:f32,date:u32,share:f32,net:f32,cool:f32,deep:f32,sun:vec3f)->Behind{
 let tenant:f32=unit(room+2387u);
 let routine:f32=unit(room+date*7877u);
 let sunny:f32=day*smoothstep(.05,.3,sun.x);
 // Some flats lie beside the stairs, whose lamps burn on every floor.
 let stairs:bool=kind==0.&&look<0.&&unit(house+8089u)<.6&&bay-8.*floor(.125*bay)==floor(8.*unit(house+6997u));
 var life:Life=lifeOf(kind,look,hour,weekend,tenant,routine,storey,room,window,share,net,cool,sunny);
 var close:f32=detail;
 if(stairs){
   life=Life(.75,lampTone(3000.+1800.*unit(house+331u)),0.,0.,0.,0.,0.,life.cloth,life.paint,0.);
   close=0.;
 }
 let wide:f32=2.*half;
 let run:f32=du*half/1.325;
 let rise:f32=dv*tall/2.65;
 let px:f32=x*wide;
 let py:f32=(y-foot)*tall;
 let high:f32=(head-foot)*tall;
 let screen:Screen=hungAt(life,px,py,wide,high,floor1,run,rise,fx,fy);
 var light:vec3f=vec3f(0.,0.,0.);
 if(screen.clear>.004){
   light=bayRoom(x,y,du,dv,kind,close,life.lamp,life.tone,life.screen,tenant,bay,inset,look);
 }
 // The light of the room on the back of what hangs there.
 let level:f32=life.lamp*(.2+1.34*night)*.5;
 let blue:f32=.12*life.screen;
 let shown:vec3f=vec3f(light.x*screen.clear+screen.back.x*(level*life.tone.x+.3*blue),
  light.y*screen.clear+screen.back.y*(level*life.tone.y+.6*blue),
  light.z*screen.clear+screen.back.z*(level*life.tone.z+1.5*blue));
 // The wall throws its shadow on them.
 let open:f32=stepAt(high-py,deep*sun.z,fy)*stepAt(select(wide-px,px,sun.y<0.),deep*abs(sun.y),fx);
 return Behind(shown,screen.ink,sun.x*open);
}
// Uncoated air / glass / air slab, incoherent internal reflections and an
// optional linear analyser. The emerging ray is parallel to the incident ray.
fn paneFresnel(c:f32,polar:f32)->f32{
 if(polar<0.){return paneReflect(c);}
 let w:Dielectric=dielectric(1.,spectralGlass(1.52),c);
 let s:f32=2.*w.rs/(1.+w.rs);
 let p:f32=2.*w.rp/(1.+w.rp);
 return mix(p,s,sq(cos(polar)));
}
