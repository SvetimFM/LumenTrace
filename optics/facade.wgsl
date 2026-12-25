// A mapped wall: type 1 with the code 5. Its style is a row of numbers, see
// optics/facade.py. One text for both ray kernels: a new style is a new row
// there and never a new line here.
//
// Every part is a rectangle that comes back with each bay and each storey, and
// a pixel sees the share that a box filter finds, once across and once up. So
// bars and joints never break into dots, and a wall keeps its colour from any
// distance. What stands out or lies deep is a shift: metres of depth times the
// slope of the ray that looks past it, or of the sunlight that falls past it.

// What the wall shows where a ray met it. id: the substance that is drawn with
// its pattern, ink: its colour (finishInk), main: how much of it there is, times
// its brightness. other: the light of all the rest. n: where the parts face, on
// average. lit: how much of them faces forward and has the sun, aside: sunlight
// on those that face elsewhere. glass: share of the pixel, coat: what it mirrors
// more than plain glass. x y dx dy inset: place and ray in the window, as
// bayRoom() has them. soil: what years of weather have left of the colour of all
// that is not glass. row: the row of the window. half: half its width, tall: height
// of the storey, foot head: where the window begins and ends in it. pane: number of
// the pane, u v: metres from its middle, hu hv: half its size.
struct Front{id:i32,ink:f32,main:f32,other:vec3f,n:vec3f,lit:f32,aside:f32,glass:f32,coat:f32,x:f32,y:f32,dx:f32,dy:f32,inset:f32,bay:f32,level:f32,soil:f32,row:i32,half:f32,tall:f32,foot:f32,head:f32,pane:f32,u:f32,v:f32,hu:f32,hv:f32,at:Place}

// Share of a pixel between a and b, which come back with every period.
fn between(x:f32,a:f32,b:f32,period:f32,f:f32)->f32{
 let width:f32=(b-a)/period;
 if(width<=0.){return 0.;}
 return lineShare((x-b)/period,min(1.,width),f/period);
}
// The same for what is there once.
fn once(x:f32,a:f32,b:f32,f:f32)->f32{
 if(b<=a){return 0.;}
 return stripeShare(x-.5*(a+b),b-a,f);
}
// Shelves differ from storey to storey. From a to b at the floor of this one,
// from c to d at the next. A pixel higher than a storey sees the mean.
fn shelves(y:f32,a:f32,b:f32,c:f32,d:f32,tall:f32,f:f32)->f32{
 if(f>=tall){return between(y,a,b,tall,f);}
 return once(y,a,b,f)+once(y,tall+c,tall+d,f);
}
// What a railing leaves of the heights from low to high. It stands from a to b
// in this storey and from c to e before the next, dense: how much it covers.
fn past(y:f32,low:f32,high:f32,a:f32,b:f32,c:f32,e:f32,dense:f32,tall:f32,f:f32)->f32{
 let all:f32=between(y,low,high,tall,f);
 if(dense==0.){return all;}
 return max(0.,all-dense*(shelves(y,max(a,low),min(b,high),0.,0.,tall,f)+shelves(y,0.,0.,max(c,low-tall),min(e,high-tall),tall,f)));
}
// Parts share a pixel in the order of their depth.
fn taken(rest:f32,share:f32)->f32{return max(0.,min(rest,share));}
fn besides(a:vec3f,b:vec3f,s:f32)->vec3f{return vec3f(a.x+b.x*s,a.y+b.y*s,a.z+b.z*s);}
// How far the head of an arch lies below its top, x from the middle. A pixel
// wider than the arch sees its mean height.
fn headDrop(row:u32,x:f32,half:f32,f:f32)->f32{
 let r:f32=aspect(row,@f.radius);
 if(r==0.){return 0.;}
 let c:f32=aspect(row,@f.centre);
 let t:f32=min(1.,abs(x)/half);
 let here:f32=sqrt(max(0.,r-sq(c+t)));
 return half*(sqrt(r-c*c)-here-(aspect(row,@f.arched)-here)*smoothstep(.3,1.2,f/half));
}
// A part has the colour of a substance, or one of its own (tint() in solids.js).
fn partInk(code:f32)->vec3f{
 if(code<256.){return rowInk(u32(code));}
 return ownInk(code);
}
fn glow(c:vec3f)->f32{return .25*c.x+.65*c.y+.1*c.z;}
// Mean colour of a substance with its joints.
fn plainInk(id:u32,k:f32)->vec3f{
 let pu:f32=aspect(id,@pu);
 var joints:f32=0.;
 if(pu>0.&&aspect(id,@weave)==0.&&aspect(id,@stone)==0.){
   joints=1.-(1.-aspect(id,@ju)/pu*select(1.,2.,aspect(id,@split)>0.))*(1.-aspect(id,@jv)/aspect(id,@pv));
 }
 return finishInk(id,k,Finish(1.,joints,0.,0.,0.,1.));
}
// What runs along the wall at the floor of a storey, the slab of a balcony or a
// string course. x: its height, y: how far it stands out, z: 1 for a balcony.
// level counts from the street, left from the roof.
fn shelfAt(row:u32,level:f32,left:f32)->vec3f{
 if(level<1.){return vec3f(0.,0.,0.);}
 let first:f32=aspect(row,@f.first);
 if(first<0.||first==level||aspect(row,@f.last)==left){return vec3f(aspect(row,@f.slab),aspect(row,@f.out),1.);}
 if(level==1.||aspect(row,@f.each)>0.){return vec3f(aspect(row,@f.course),aspect(row,@f.proud),0.);}
 return vec3f(0.,0.,0.);
}
// The rooms behind a wall, four programs in a row of the table.
fn roomOf(program:f32,slot:i32)->f32{
 let row:f32=floor(.25*program);
 return aspect(176u+u32(row),16*i32(program-4.*row)+slot);
}
fn roomLook(program:f32)->f32{return roomOf(program,@room.look);}
// 0 a flat, 1 a shop, 2 an office.
fn roomKind(program:f32)->f32{return roomOf(program,@room.shop)+2.*roomOf(program,@room.work);}
// The glass of a window and the habits of its country: ripples, net curtains, cool
// lamps. And how deep the glass lies.
fn paneRow(row:i32)->vec3f{return vec3f(aspect(u32(row),@f.wave),aspect(u32(row),@f.net),aspect(u32(row),@f.cool));}
fn paneDeep(row:i32)->f32{return aspect(u32(row),@f.reveal);}
// What somebody points at: a pane, one of the wall's own two substances, or the
// paint on frames, doors and railings.
fn facedWith(word:f32,front:Front)->f32{
 let row:u32=224u+u32(floor(word/128.)-32.*floor(word/4096.));
 if(front.glass>.5){return aspect(row,@f.pane);}
 return select(0.,f32(front.id),front.main>.5);
}
// word: substance, style, height of a storey, width of a bay. k: a number of the
// house. foot: height above the street. p n d s: place, normal, ray and sun in
// the frame of the solid.
fn frontAt(word:f32,k:f32,ink:f32,size:vec3f,foot:f32,p:vec3f,n:vec3f,d:vec3f,s:vec3f,px:f32)->Front{
 // The wall as a drawing: X from its left end, Y from its foot.
 let along:bool=abs(n.z)>abs(n.x);
 let side:f32=select(-1.,1.,n.x+n.z>0.);
 let right:vec3f=vec3f(select(0.,side,along),0.,select(-side,0.,along));
 let half:f32=select(size.z,size.x,along);
 let X:f32=half+dot(p,right);
 let Y:f32=p.y+size.y;
 let cosine:f32=max(.02,abs(dot(n,d)));
 let f:vec3f=fieldFootprint(dot(d,right),d.y,cosine,px);
 let fu:f32=max(px,f.x);
 let fv:f32=max(px,f.y);
 let run:f32=dot(d,right)/cosine;
 let rise:f32=d.y/cosine;
 let facing:f32=dot(n,s);
 let sunny:f32=select(0.,1.,facing>0.);
 let sx:f32=dot(s,right)/max(.05,facing);
 let sy:f32=max(0.,s.y)/max(.05,facing);
 let style:f32=floor(word/128.);
 let high:f32=floor(word/4096.);
 let wide:f32=floor(word/524288.);
 let front:u32=224u+u32(style-32.*high);
 // Whole storeys fill the wall and whole bays every storey.
 let want:f32=max(1.,.0625*(high-128.*wide));
 let storeys:f32=max(1.,floor(2.*size.y/want+.5));
 let tall:f32=2.*size.y/storeys;
 let j:f32=max(0.,min(storeys-1.,floor(Y/tall)));
 let y:f32=Y-j*tall;
 let level:f32=floor(foot/tall+j+.5);
 let left:f32=storeys-j;
 var row:u32=front;
 if(level<1.&&aspect(front,@f.ground)>0.){row=u32(aspect(front,@f.ground));}
 let corner:f32=aspect(row,@f.corner);
 let room:f32=2.*half-2.*corner;
 var pitch:f32=select(aspect(front,@f.pitch),.125*wide,wide>0.)/aspect(row,@f.split);
 let bays:f32=select(0.,floor(room/pitch+.5),room>.7*pitch&&tall>.6*want);
 if(bays>0.){pitch=room/bays;}
 let bay:f32=floor((X-corner)/pitch);
 let inside:bool=bay>=0.&&bay<bays;
 let x:f32=X-corner-(bay+.5)*pitch;
 let house:f32=floor(997.*k);
 // row: the wall of this storey, part: what stands in this bay of it.
 var part:u32=row;
 let door:f32=aspect(row,@f.door);
 if(door>0.&&level<1.&&inside){
   let every:f32=min(bays,aspect(row,@f.every));
   if(bay-every*floor(bay/every)==floor(every*cellSeed(house,floor(16.*half)))){part=u32(door);}
 }
 let hw:f32=.5*min(aspect(part,@f.wide),pitch-aspect(part,@f.pier));
 let sill:f32=aspect(part,@f.sill);
 let head:f32=min(tall-aspect(part,@f.drop)-aspect(part,@f.fall)*max(0.,level-1.),sill+aspect(part,@f.tall));
 // Windows stand close in the middle. Beside them every second place is wall.
 let middle:f32=aspect(row,@f.middle);
 let beside:f32=abs(bay+.5-.5*bays)-.5*middle;
 let filled:bool=middle==0.||bays<=middle||beside<0.||fract(.5*floor(beside))>.25;
 let open:bool=inside&&filled&&hw>.12&&head-sill>.25;

 // Two substances share the wall. Light weighs a part by its brightness.
 let base:f32=aspect(row,@f.base);
 var dress:f32=aspect(part,@f.trim);
 if(dress<0.){dress=aspect(row,@f.trim);}
 var id:i32=i32(word-128.*style);
 var own:f32=ink;
 if(base>=0.){id=i32(base);own=0.;}
 let fieldInk:vec3f=plainInk(u32(id),own);
 var trimInk:vec3f=fieldInk;
 if(dress>=0.){trimInk=plainInk(u32(dress),0.);}
 let wf:f32=glow(fieldInk);
 let wt:f32=glow(trimInk);
 // Shares of the wall and of its trim, and the light of what faces forward, of
 // that in the sun, of what faces up, down and to the right.
 var field:f32=0.;
 var trim:f32=0.;
 var other:vec3f=vec3f(0.,0.,0.);
 var ahead:f32=0.;
 var sun:f32=0.;
 var over:f32=0.;
 var under:f32=0.;
 var flank:f32=0.;
 // Share of the pixel that is still free, and share of the wall in shadow.
 var rest:f32=1.;
 var shade:f32=0.;
 let across:f32=select(0.,between(x,-hw,hw,pitch,fu),open);

 // A railing stands before everything else: on the balcony of this storey or in
 // the window, and on the balcony of the next one, which hangs before this one
 // when somebody looks down on it.
 let here:vec3f=shelfAt(front,level,left);
 let next:vec3f=shelfAt(front,select(0.,level+1.,left>1.),left-1.);
 let balcony:bool=here.z>0.;
 var owner:u32=part;
 if(next.z>0.&&aspect(part,@f.rail)==0.){owner=front;}
 let rail:f32=aspect(owner,@f.rail);
 // It stands from a to b in this storey and from c to e before the next.
 var a:f32=0.;
 var b:f32=0.;
 var c:f32=0.;
 var e:f32=0.;
 var dense:f32=0.;
 let guard:bool=balcony||(open&&aspect(part,@f.guard)>0.);
 if(rail>0.&&(guard||next.z>0.)){
   var o:f32=.06;
   var broad:f32=1.;
   if(guard){
     if(balcony){o=here.y;}else{broad=between(x-o*run,-hw-.05,hw+.05,pitch,fu);}
     a=o*rise+select(sill,here.x,balcony);
     b=a+select(min(rail,head-sill),rail,balcony);
   }
   var over1:f32=1.;
   if(next.z>0.){
     c=next.x+next.y*rise;
     e=c+rail;
     if(y>tall+c-.5*fv){o=next.y;}
   }else if(guard&&!balcony&&left>1.){c=a;e=b;over1=broad;}
   let near:f32=shelves(y,a,b,0.,0.,tall,fv)*broad;
   let above:f32=shelves(y,0.,0.,c,e,tall,fv)*over1;
   let gap:f32=aspect(owner,@f.gap);
   dense=1.;
   if(gap>0.){
     let bars:f32=between(X-o*run,0.,aspect(owner,@f.baluster),gap,fu);
     let rims:f32=broad*(shelves(y,b-.045,b,0.,0.,tall,fv)+shelves(y,a+.05,a+.075,0.,0.,tall,fv))+over1*(shelves(y,0.,0.,e-.045,e,tall,fv)+shelves(y,0.,0.,c+.05,c+.075,tall,fv));
     dense=bars+(1.-bars)*min(1.,rims/max(.0001,near+above));
   }
   let r:f32=(near+above)*dense;
   let iron:f32=aspect(owner,@f.iron);
   var weight:f32=wf;
   if(iron<0.){field+=r;}else{
     let metal:vec3f=partInk(iron);
     other=besides(other,metal,r);
     weight=glow(metal);
   }
   ahead+=r*weight;
   sun+=r*weight;
   rest-=r;
 }
 // Between bottom and lid no shelf and no cornice hides the wall.
 var bottom:f32=-1.;
 var lid:f32=tall+1.;
 // The cornice, with its teeth.
 let crown:f32=aspect(front,@f.cornice);
 if(crown>0.){
   let eaves:f32=aspect(front,@f.eaves);
   let tooth:f32=aspect(front,@f.dentil);
   let from1:f32=2.*size.y-crown;
   let o:f32=max(0.,min(.55*crown,eaves*rise));
   // The wall ends here. Mirrored there, it keeps its share of a wide pixel.
   lid=min(lid,from1-j*tall);
   let face:f32=taken(rest,once(Y,from1+o,from1+2.*crown-o,fv));
   rest-=face;
   let below:f32=taken(rest,once(Y,from1,from1+o,fv));
   rest-=below;
   var tone:f32=face;
   if(tooth>0.){tone-=.55*between(X,0.,.45*tooth,tooth,fu)*taken(face,once(Y,from1+o,from1+o+.3*crown,fv));}
   trim+=tone+.6*below;
   ahead+=tone*wt;
   sun+=tone*wt;
   under+=.6*below*wt;
   shade=min(1.,once(Y,from1-eaves*sy,from1,fv)/max(.01,rest));
 }
 // What runs along the floor of this storey and of the next, and its shadow.
 if(here.x+next.x>0.){
   let o:f32=here.y*rise;
   let o2:f32=next.y*rise;
   if(here.x>0.){bottom=here.x+max(0.,o);}
   if(next.x>0.){lid=min(lid,tall+min(0.,o2));}
   let face:f32=taken(rest,shelves(y,o,here.x+o,o2,next.x+o2,tall,fv));
   rest-=face;
   let edge:f32=taken(rest,select(shelves(y,here.x+o,here.x,next.x+o2,next.x,tall,fv),shelves(y,0.,o,0.,o2,tall,fv),rise>0.));
   rest-=edge;
   trim+=face+edge*select(1.,.6,rise>0.);
   ahead+=face*wt;
   sun+=face*wt*(1.-shade);
   if(rise>0.){under+=.6*edge*wt;}else{over+=edge*wt;}
   shade=1.-(1.-shade)*(1.-min(1.,shelves(y,-here.y*sy,0.,-next.y*sy,0.,tall,fv)/max(.01,rest)));
 }
 // Posts between the bays.
 let post:f32=.5*aspect(row,@f.pilaster);
 if(post>0.&&bays>0.){
   let depth:f32=aspect(row,@f.depth);
   let q:f32=x+.5*pitch;
   let o:f32=max(-.4*pitch,min(.4*pitch,depth*run));
   // They pass behind what runs along the wall.
   let face:f32=rest*between(q,o-post,o+post,pitch,fu);
   let edge:f32=rest*select(between(q,post+o,post,pitch,fu),between(q,-post,o-post,pitch,fu),o>0.);
   rest-=face+edge;
   field+=face+.8*edge;
   ahead+=face*wf;
   sun+=face*wf*(1.-shade);
   flank+=edge*wf*select(.8,-.8,o>0.);
   shade=1.-(1.-shade)*(1.-select(between(q,post,post-depth*sx,pitch,fu),between(q,-post-depth*sx,-post,pitch,fu),sx>0.)/max(.01,1.-between(q,-post,post,pitch,fu)));
 }
 // A pipe brings the rain down from the gutter, at one end of most houses that
 // stand on the street: 9 cm of zinc, 7 cm before the wall, held by a clasp
 // every two metres. It throws its shadow beside itself.
 let drain:f32=min(.5*corner,.4);
 if(corner>.24&&foot<.5&&storeys>1.&&aspect(u32(id),@age)>.05&&cellSeed(house,11.)<.7){
   let pipeAt:f32=select(drain,2.*half-drain,cellSeed(house,13.)<.5)+.07*run;
   let clasp:f32=between(Y,0.,.05,2.,fv);
   let tube:f32=rest*(once(X,pipeAt-.045,pipeAt+.045,fu)*(1.-clasp)+once(X,pipeAt-.07,pipeAt+.07,fu)*clasp);
   let zinc:vec3f=vec3f(.2,.21,.22);
   rest-=tube;
   other=besides(other,zinc,tube);
   ahead+=tube*glow(zinc);
   sun+=tube*glow(zinc)*(1.-shade);
   let fallen:f32=pipeAt-.07*(run+sx);
   shade=1.-(1.-shade)*(1.-min(1.,once(X,fallen-.045,fallen+.045,fu)/max(.01,rest)));
 }
 var glass:f32=0.;
 var pane1:f32=0.;
 var paneU:f32=0.;
 var paneV:f32=0.;
 var paneW:f32=1.;
 var paneH:f32=1.;
 let reveal:f32=aspect(part,@f.reveal);
 let gx:f32=x+reveal*run;
 let gy:f32=y+reveal*rise;
 if(open){
   let jamb:f32=aspect(part,@f.jamb);
   let ledge:f32=aspect(part,@f.ledge);
   let stand:f32=aspect(part,@f.stand);
   let top:f32=min(lid,head-headDrop(part,x,hw,fu));
   let foot1:f32=max(sill,bottom);
   // The sill. inner: what is taken inside the border.
   let whole1:f32=across*between(y,foot1,top,tall,fv);
   var inner:f32=whole1;
   let high1:f32=past(y,foot1,top,a,b,c,e,dense,tall,fv);
   var hole:f32=across*high1;
   if(ledge>0.){
     let o:f32=max(-.6*ledge,stand*rise);
     let w:f32=between(x,-hw-jamb-.03,hw+jamb+.03,pitch,fu);
     let face:f32=taken(rest,w*between(y,sill-ledge+o,sill+o,tall,fv));
     rest-=face;
     let edge:f32=taken(rest,w*select(between(y,sill+o,sill,tall,fv),between(y,sill-ledge,sill-ledge+o,tall,fv),o>0.));
     rest-=edge;
     inner+=face+edge;
     trim+=face+edge*select(1.,.6,o>0.);
     ahead+=face*wt;
     sun+=face*wt*(1.-shade);
     if(o>0.){under+=.6*edge*wt;}else{over+=edge*wt;}
   }
   // Shutters lie beside the window or close it.
   let shut:f32=aspect(part,@f.shut);
   if(shut>0.){
     let leaf:f32=min(hw,.5*pitch-hw-.02);
     let closed:bool=cellSeed(bay+57.*level,house+floor(16.*half))<shut;
     var s1:f32=(between(x,-hw-leaf,hw+leaf,pitch,fu)-across)*between(y,sill,head,tall,fv);
     if(closed){s1=hole;hole=0.;}else{inner+=s1*min(1.,jamb/leaf);}
     s1=taken(rest,s1);
     rest-=s1;
     // Slats, and the gap between two leaves.
     let slats:f32=1.-.35*between(y,0.,.02,.055,fv)-.5*between(x,-.008,.008,pitch,fu);
     let paint:f32=select(aspect(part,@f.shutter),aspect(part,@f.shutter2),cellSeed(house,5.)<.35);
     let wood:vec3f=partInk(paint);
     other=besides(other,wood,s1*slats);
     ahead+=s1*slats*glow(wood);
     sun+=s1*slats*glow(wood)*(1.-shade);
   }
   if(hole>0.){
     let keep:f32=min(1.,rest/hole);
     // The frame lies deep. Around it the ray sees the sides of the hole.
     let x0:f32=max(-hw,-hw-reveal*run);
     let x1:f32=min(hw,hw-reveal*run);
     let y0:f32=max(foot1,sill-reveal*rise);
     let y1:f32=min(top,head-headDrop(part,gx,hw,fu)-reveal*rise);
     let w:f32=between(x,x0,x1,pitch,fu);
     let h:f32=past(y,y0,y1,a,b,c,e,dense,tall,fv);
     let border:f32=aspect(part,@f.frame);
     let panel:f32=aspect(part,@f.panel);
     let low:f32=sill+border+panel;
     let up:f32=head-border-headDrop(part,gx,hw-border,fu);
     let w1:f32=between(x,max(x0,border-hw-reveal*run),min(x1,hw-border-reveal*run),pitch,fu);
     let pane:f32=w1*past(y,max(y0,low-reveal*rise),min(y1,up-reveal*rise),a,b,c,e,dense,tall,fv);
     var solid:f32=0.;
     if(panel>0.){solid=w1*past(y,max(y0,sill+border-reveal*rise),min(y1,min(up,low)-reveal*rise),a,b,c,e,dense,tall,fv);}
     // Posts between lights, then the bars of each.
     let lights:f32=aspect(part,@f.lights);
     let mull:f32=aspect(part,@f.mull);
     let bar:f32=aspect(part,@f.bar);
     let light:f32=(2.*(hw-border)-(lights-1.)*mull)/lights;
     let across1:f32=gx+hw-border;
     var mulls:f32=0.;
     if(lights>1.){
       let nth:f32=max(0.,min(lights-2.,floor((across1-.5*light)/(light+mull))));
       let from2:f32=light+nth*(light+mull);
       mulls=mix(once(across1,from2,from2+mull,fu),.5*(lights-1.)*mull/(hw-border),smoothstep(.3,1.2,fu/light));
     }
     let across2:f32=across1-(light+mull)*floor(across1/(light+mull));
     let cols:f32=aspect(part,@f.cols);
     let rows:f32=aspect(part,@f.rows);
     let meet:f32=aspect(part,@f.meet);
     let panes:f32=max(.1,head-border-low);
     // Bars cut a window into panes, and every one was set by itself.
     paneW=.5*light/cols;
     paneH=.5*panes/rows;
     let nthU:f32=max(0.,min(cols-1.,floor(.5*across2/paneW)));
     let nthV:f32=max(0.,min(rows-1.,floor(.5*(gy-low)/paneH)));
     paneU=max(-paneW,min(paneW,across2-(2.*nthU+1.)*paneW));
     paneV=max(-paneH,min(paneH,gy-low-(2.*nthV+1.)*paneH));
     pane1=nthU+cols*max(0.,min(lights-1.,floor(across1/(light+mull))))+32.*nthV;
     var clear:f32=1.;
     if(cols>1.){clear*=1.-between(across2,-.5*bar,.5*bar,light/cols,fu);}
     let leaves:f32=1.-clear;
     if(rows>1.){clear*=1.-between(gy-low,-.5*bar,.5*bar,panes/rows,fv);}
     if(meet>0.){clear*=1.-between(gy-low,meet*panes-.024,meet*panes+.024,panes,fv);}
     glass=keep*pane*(1.-mulls)*clear;
     let posts:f32=keep*w*h*mulls;
     // A door has sunk panels.
     let doors:f32=keep*solid*(1.-.5*leaves)*(1.-.3*between(gy-low,.05,.075,.66,fv))*(1.-.3*between(across2,.11,.135,.5*light,fu));
     let frame:f32=max(0.,keep*(1.-mulls)*(w*h-solid-pane*clear));
     // The sun comes in past the head and the sides.
     let past1:f32=reveal*(run+sx);
     let deep:f32=(1.-shade)*min(1.,between(x,max(x0,-hw-past1),min(x1,hw-past1),pitch,fu)*past(y,y0,min(y1,up-reveal*(rise+sy)),a,b,c,e,dense,tall,fv)/max(.0001,w*h));
     let paint:f32=select(aspect(part,@f.paint),aspect(part,@f.paint2),cellSeed(house,3.)<.4);
     var bright:f32=posts*wt;
     if(paint<0.){field+=frame;bright+=frame*wf;}else{
       let wood:vec3f=partInk(paint);
       other=besides(other,wood,frame);
       bright+=frame*glow(wood);
     }
     if(solid>0.){
       let leaf:vec3f=partInk(aspect(part,@f.leaf));
       other=besides(other,leaf,doors);
       bright+=doors*glow(leaf);
     }
     // Its sides and its head get less light than the front, the sill more.
     let jambs:f32=.8*keep*max(0.,hole-w*high1);
     let ends:f32=keep*max(0.,w*(high1-h))*select(1.,.7,rise>0.);
     trim+=jambs+ends+posts;
     ahead+=bright;
     sun+=bright*deep;
     flank+=jambs*wt*select(1.,-1.,run>0.);
     if(rise>0.){under+=ends*wt;}else{over+=ends*wt;}
     rest-=keep*hole;
   }
   // Its border of stone.
   let lintel:f32=aspect(part,@f.lintel);
   let low2:f32=max(bottom,sill-ledge);
   let high2:f32=min(lid,head+lintel-headDrop(part,x,hw+jamb,fu));
   if(jamb+lintel>0.){
     let ring:f32=taken(rest,between(x,-hw-jamb,hw+jamb,pitch,fu)*between(y,low2,high2,tall,fv)-inner);
     rest-=ring;
     trim+=ring;
     ahead+=ring*wt;
     sun+=ring*wt*(1.-shade);
   }
   // It throws a shadow on the wall beside and below it, but not on itself.
   if(jamb+lintel+ledge>0.){
     let mx:f32=stand*sx;
     let my:f32=stand*sy;
     let high3:f32=head+lintel-headDrop(part,x+mx,hw+jamb,fu)-my;
     let gloom:f32=between(x,-hw-jamb-mx,hw+jamb-mx,pitch,fu)*between(y,max(0.,low2-my),high3,tall,fv)
       -between(x,max(-hw-jamb,-hw-jamb-mx),min(hw+jamb,hw+jamb-mx),pitch,fu)*between(y,low2,min(high2,high3),tall,fv);
     shade=1.-(1.-shade)*(1.-min(1.,max(0.,gloom)/max(.01,rest)));
   }
   let apron:f32=aspect(row,@f.apron);
   if(apron>=0.){
     let filled1:f32=taken(rest,across-whole1);
     let plate:vec3f=partInk(apron);
     rest-=filled1;
     other=besides(other,plate,filled1);
     ahead+=filled1*glow(plate);
     sun+=filled1*glow(plate)*(1.-shade);
   }
 }
 // The wall itself, with the joints of its panels or courses.
 var tone:f32=rest;
 let seam:f32=aspect(row,@f.seam);
 if(seam>0.){tone*=1.-.62*(1.-(1.-select(0.,between(x+.5*pitch,-.5*seam,.5*seam,pitch,fu),bays>0.))*(1.-between(y,0.,seam,tall,fv)));}
 let groove:f32=aspect(row,@f.groove);
 if(groove>0.){tone*=1.-.5*between(y,0.,.03,tall/max(1.,floor(tall/groove+.5)),fv);}
 let quoin:f32=aspect(front,@f.quoin);
 if(quoin>0.){
   let long1:bool=fract(.5*floor(Y/.34))<.25;
   let w:f32=min(half,quoin*select(.62,1.,long1));
   // Mirrored at both ends, as the cornice at the top.
   let stones:f32=taken(tone,once(X,-w,w,fu)+once(X,2.*half-w,2.*half+w,fu));
   trim+=stones;
   tone-=stones;
   ahead+=stones*wt;
   sun+=stones*wt*(1.-shade);
 }
 field+=tone;
 ahead+=tone*wf;
 sun+=tone*wf*(1.-shade);

 // One of the two substances is drawn with its pattern, the larger one.
 if(dress<0.){field+=trim;trim=0.;}
 var whole:f32=1.;
 var main:f32=field;
 if(trim>field){
   other=besides(other,fieldInk,field);
   id=i32(dress);own=0.;main=trim;
   // A lintel or a post is one stone.
   whole=0.;
 }else{other=besides(other,trimInk,trim);}
 // Courses fill a storey and slabs a bay, so that joints meet the windows.
 let pu:f32=aspect(u32(id),@pu);
 let pv:f32=aspect(u32(id),@pv);
 var U:f32=X;
 var W:f32=Y;
 if(pu>0.&&bays>0.){U=(X-corner)*max(1.,floor(pitch/pu+.5))*pu/pitch-.5*pu;}
 if(pv>0.){W=Y*max(1.,floor(tall/pv+.5))*pv/tall-.5*pv;}
 let at:Place=Place(U,W,fu,fv,whole,whole,U,W,0.,0,right.x,right.y,right.z,0.,1.,0.);
 // Glass has a face as well, but hardly any light of its own.
 let dark:f32=.002*glass+.000001;
 let total:f32=ahead+over+under+abs(flank)+dark;
 let up:f32=(over-under)/total;
 let out:f32=(ahead+dark)/total;
 let turn:f32=flank/total;
 let mean:vec3f=vec3f(n.x*out+right.x*turn,up,n.z*out+right.z*turn);
 // Years of weather, each mark with its cause. Rain splashes dirt up the foot of
 // a wall that stands on the street, and dust gathers in the corner. Water runs
 // off the two ends of a sill and leaves a streak below each. Under a ledge the
 // rain does not wash, so soot stays there, and what it washes elsewhere runs
 // down in stripes. How dark each mark is, is assumed: about a fifth, as on
 // rendered and stone fronts some decades after their last cleaning. A
 // substance that ages little (glass, metal, glazed tiles) shows little of it.
 let years:f32=min(1.5,aspect(u32(id),@age)/.12);
 let above:f32=foot+Y;
 var marks:f32=0.;
 if(above<1.2){
   let splash:f32=.25+.6*fieldRelief(.8*X+house,3.,.8*fu).x;
   marks-=.24*(1.-smoothstep(0.,splash+fv,above))+.22*(1.-smoothstep(0.,.05+fv,above));
 }
 if(open&&y<sill){
   let down:f32=sill-y;
   let seed:f32=cellSeed(bay+57.*level,house+3.);
   let end:f32=abs(x)-hw-aspect(part,@f.jamb);
   marks-=(.1+.3*seed)*stripeShare(end+.02,.09,fu)*smoothstep(0.,.04+fv,down)*(1.-smoothstep(.1,.5+1.3*fract(7.*seed),down));
 }
 let ledge1:f32=select(0.,1.,next.x>0.||(left==1.&&crown>0.));
 let sooty:f32=ledge1*(1.-smoothstep(.05,.5,lid-y));
 let wash:f32=fieldRelief(6.*X+house,.27*above,max(6.*fu,.27*fv)).x-.5;
 let patch1:f32=fieldRelief(.19*X+3.*house,.13*above+house,max(.19*fu,.13*fv)).x-.5;
 marks+=wash*(.1+.25*ledge1*(1.-smoothstep(.2,2.2,lid-y)))+.2*patch1-.16*sooty;
 let soil:f32=max(.3,1.+years*marks);
 let aside:f32=sunny*(over*max(0.,s.y)+max(0.,flank*dot(s,right)))/total;
 return Front(id,own,main,other,mean,sunny*sun/total,aside,glass,aspect(part,@f.coat),.5+.5*gx/max(.01,hw),gy/tall,1.325*run/max(.01,hw),2.65*rise/tall,.5-hw/pitch,bay,level,soil,i32(part),max(.01,hw),tall,sill/tall,head/tall,pane1,paneU,paneV,paneW,paneH,at);
}
