// Generated from micro.wgsl by detail.py
static inline float nSelect(float a,float b,int p){return p?b:a;}
// What a substance is made of, one level inside the other. dist/ladder.js says
// what the levels are and dist/micro.js sends those within reach of the film.
// Light and electrons draw them with the same code, so nothing changes its
// shape where one hands over to the other. in[1314] is where the records
// begin, in[1315] their number. One record, 28 words:
//  0 form  1 pitch, um  2 height of a cell over its width  3,4 turn
//  5,6 the picked place in its cell  7,8 that cell  9 key
//  10..13 numbers of the form  14 relief  15 weight of slopes  16 of colour
//  17..19 colour of the body  20..22 colour of the rest  23 lies over what is below
//  24 inside the body of this record, or outside if negative  25 spread of colour  26 echo of electrons  27 mass
typedef struct { float gx; float gy; float r; float g; float b; float open; float mass; float rough; } Matter;
typedef struct { float part; float gx; float gy; float inner; float shade; uint32_t code; } Rung;
typedef struct { float edge; float ex; float ey; float cx; float cy; uint32_t code; } Cleft;
// Value noise and its slope on whole cells. The next cell continues the same
// field, so there is no seam to hide.
static inline V groundNoise(float x, float y, uint32_t ox, uint32_t oy, uint32_t key){
 float i=floorf(x);
 float j=floorf(y);
 float a=x-i;
 float b=y-j;
 uint32_t h=key+(ox+(uint32_t)((int32_t)(i)))*0x68753931u+(oy+(uint32_t)((int32_t)(j)))*0xbc1aa2d7u;
 float p=hsh(h);
 float q=hsh(h+0x68753931u)-p;
 float r=hsh(h+0xbc1aa2d7u)-p;
 float k=hsh(h+0x248fdc08u)-p-q-r;
 float s=a*a*(3.f-2.f*a);
 float t=b*b*(3.f-2.f*b);
 return v(p+q*s+r*t+k*s*t-.5f,6.f*a*(1.f-a)*(q+k*t),6.f*b*(1.f-b)*(r+k*s));
}
// The nearest grain, the distance to its boundary and the way into it.
static inline Cleft facetCell(float x, float y, uint32_t ox, uint32_t oy, uint32_t key, float jitter){
 float ix=floorf(x+.5f);
 float iy=floorf(y+.5f);
 float a=9.f;
 float b=9.f;
 float ax=0.f;
 float ay=0.f;
 float bx=0.f;
 float by=0.f;
 uint32_t code=0u;
 for(int32_t j=-1;j<=1;j++){
   for(int32_t i=-1;i<=1;i++){
     uint32_t h=hash(key+(ox+(uint32_t)((int32_t)(ix)+i))*0x2ab2643bu+(oy+(uint32_t)((int32_t)(iy)+j))*0xc2b2ae35u);
     float dx=x-ix-(float)(i)-jitter*((float)(h&2047u)*.00048828125f-.5f);
     float dy=y-iy-(float)(j)-jitter*((float)((h>>11u)&2047u)*.00048828125f-.5f);
     float d=dx*dx+dy*dy;
     if(d<a){
       b=a;bx=ax;by=ay;a=d;ax=dx;ay=dy;code=h;
     }else if(d<b){b=d;bx=dx;by=dy;}
   }
 }
 float r=1.f/sqrtf(sq(ax-bx)+sq(ay-by)+.0000001f);
 return (Cleft){.5f*r*(b-a),(bx-ax)*r,(by-ay)*r,ax,ay,hash(code)};
}
static inline float dice(uint32_t code, uint32_t k){return (float)((code>>k)&255u)/255.f;}
// Grains, plates and cells: a wall between neighbours, a round or tilted face.
static inline Rung rungCells(uint32_t r, float x, float y, uint32_t ox, uint32_t oy, uint32_t key, float s){
 Cleft c=facetCell(x,y,ox,oy,key,in[r+13u]);
 float wall=in[r+10u];
 float soft=hi(s,.25f*wall);
 float part=1.f-smooth(.5f*wall-.5f*soft,.5f*wall+soft,c.edge);
 float groove=expf(-c.edge/(wall+.03f+.5f*s));
 float tilt=in[r+12u];
 return (Rung){part,groove*c.ex-in[r+11u]*c.cx+tilt*(dice(c.code,0u)-.5f),groove*c.ey-in[r+11u]*c.cy+tilt*(dice(c.code,8u)-.5f),1.f-part,1.f-.55f*part,c.code};
}
// One round body in a cell of its parent, or in some cells of its own.
static inline Rung rungCore(uint32_t r, float x, float y, uint32_t ox, uint32_t oy, uint32_t key, float s){
 Cleft c=facetCell(x,y,ox,oy,key,in[r+13u]);
 if(dice(c.code,16u)>in[r+11u]){return (Rung){1.f,0.f,0.f,0.f,1.f,c.code};}
 float size=in[r+10u]*(.82f+.36f*dice(c.code,24u));
 float d=sqrtf(c.cx*c.cx+c.cy*c.cy);
 // No body reaches over the border of its cell.
 float edge=lo(size-d,c.edge);
 float soft=.5f*hi(s,.06f*size);
 float inside=smooth(-soft,soft,edge);
 float dome=in[r+12u]*inside/sqrtf(hi(.12f*size*size,1.1f*size*size-d*d));
 // Less of a round body lies in the way of a ray near its rim.
 float rim=lo(1.f,sq(d/size));
 return (Rung){1.f-inside,-dome*c.cx,-dome*c.cy,inside,(1.f-.18f*inside*rim)*(1.f-.35f*(1.f-inside)*expf(lo(0.f,edge)/(.25f*size))),c.code};
}
// Strands side by side, each on its own winding way. Beds of them lie crosswise.
static inline Rung rungStrand(uint32_t r, float x, float y, uint32_t ox, uint32_t oy, uint32_t key, float s){
 float i=floorf(x);
 uint32_t line=ox+(uint32_t)((int32_t)(i));
 uint32_t code=hash(key+line*0x9e3779b1u);
 if(dice(code,0u)>in[r+11u]){return (Rung){1.f,0.f,0.f,0.f,1.f,code};}
 V way=groundNoise(y,.5f,oy,line,key+417u);
 float wide=in[r+10u]*(.7f+.6f*dice(code,8u));
 float room=hi(0.f,1.f-2.f*wide);
 float d=x-i-.5f-room*(.3f*(dice(code,16u)-.5f)+.7f*way.x);
 float soft=.5f*hi(s,.05f*wide);
 float inside=1.f-smooth(wide-soft,wide+soft,fabsf(d));
 float q=hi(.06f,1.f-sq(d/wide));
 float gx=-inside*d/(wide*sqrtf(q));
 float gy=0.f;
 float part=1.f-inside;
 // Rings along a fibril, as collagen has them.
 if(in[r+12u]>0.f){
   float bands=in[r+12u];
   float turn=6.2831853f*fract(y*bands);
   float fade=1.f-smooth(.15f,.5f,s*bands/hi(.05f,in[r+2u]));
   gy=.35f*fade*inside*sinf(turn);
   gx=gx*(1.f+.2f*fade*cosf(turn));
 }
 float shade=1.f-.5f*(1.f-inside)*expf(-hi(0.f,fabsf(d)-wide)/(.45f*wide));
 return (Rung){part,gx,gy,inside,shade*(1.f-.4f*inside*sq(d/wide)),code};
}
// Rows and columns: wood in its long cells, dots of a screen, lines of a chip.
static inline Rung rungGrid(uint32_t r, float x, float y, uint32_t ox, uint32_t oy, uint32_t key, float s){
 float i=floorf(x);
 uint32_t column=ox+(uint32_t)((int32_t)(i));
 float shift=in[r+11u]*hsh(key+column*0x68753931u);
 float j=floorf(y+shift);
 float a=x-i-.5f;
 float b=y+shift-j-.5f;
 uint32_t code=hash(key+column*0x2ab2643bu+(oy+(uint32_t)((int32_t)(j)))*0xc2b2ae35u);
 float tall=in[r+2u];
 // Rounded corners, measured in widths of a cell.
 float corner=in[r+13u];
 float wall=.5f*in[r+10u];
 float ex=fabsf(a)-(.5f-wall-corner);
 float ey=(fabsf(b)-.5f)*tall+wall+corner;
 float far=sqrtf(sq(hi(0.f,ex))+sq(hi(0.f,ey)))+lo(0.f,hi(ex,ey))-corner;
 float soft=.5f*hi(s,.15f*wall);
 float inside=1.f-smooth(-soft,soft,far);
 uint32_t tag=code;
 if(in[r+12u]>0.f){tag=(column%3u)*0x01010101u;}
 float lip=expf(-fabsf(far)/(.6f*wall+.5f*s+.01f));
 float gx=lip*nSelect(-1.f,1.f,a<0.f);
 float gy=lip*nSelect(-1.f,1.f,b<0.f);
 if(ex>ey){gy=0.f;}else{gx=0.f;}
 return (Rung){1.f-inside,gx,gy,inside,1.f-.35f*lip,tag};
}
// Lumps and hollows. Every octave leaves when the film cannot hold it.
static inline Rung rungWave(uint32_t r, float x, float y, uint32_t ox, uint32_t oy, uint32_t key, float s){
 V sum=v(0.f,0.f,0.f);
 float size=1.f;
 uint32_t stride=1u;
 for(int32_t i=0;i<(int32_t)(in[r+12u]);i++){
   float seen=1.f-smooth(.25f,.9f,s*size);
   if(seen>0.f){
     V n=groundNoise(x*size,y*size,ox*stride,oy*stride,key+(uint32_t)(i)*977u);
     sum.x+=seen*n.x/size;
     sum.y+=seen*n.y;
     sum.z+=seen*n.z;
   }
   size=size*2.f;
   stride=stride*2u;
 }
 float part=sat(.5f+in[r+11u]*(sum.x-in[r+10u]));
 return (Rung){part,sum.y,sum.z,1.f-part,1.f,hash(key)};
}
// Sheets seen from the side: lamellae, membranes, growth rings and terraces.
static inline Rung rungLayer(uint32_t r, float x, float y, uint32_t ox, uint32_t oy, uint32_t key, float s){
 V bend=groundNoise(.125f*x+.125f*(float)(ox&7u),y,ox>>3u,oy,key+59u);
 float t=x+in[r+11u]*bend.x;
 float i=floorf(t);
 uint32_t code=hash(key+(ox+(uint32_t)((int32_t)(i)))*0x9e3779b1u);
 float a=t-i;
 float duty=in[r+10u];
 float soft=.5f*hi(s,.04f);
 // The second sheet lies in the middle of its period.
 float d=fabsf(a-.5f)-.5f*duty;
 float part=1.f-smooth(-soft,soft,d);
 float rim=expf(-fabsf(d)/(.06f+.5f*s))*nSelect(-1.f,1.f,a<.5f);
 return (Rung){part,rim,rim*in[r+11u]*bend.z,1.f-part,1.f-.25f*expf(-fabsf(d)/(.05f+.5f*s)),code};
}
static inline float rungBetween(float a, float p, float q){return nSelect(0.f,1.f,(a-p)*(a-q)<0.f);}
// Two strands that wind around each other, with rungs between them.
static inline Rung rungHelix(uint32_t r, float x, float y, uint32_t ox, uint32_t oy, uint32_t key, float s){
 float i=floorf(x);
 uint32_t line=ox+(uint32_t)((int32_t)(i));
 V way=groundNoise(.125f*y+.125f*(float)(oy&7u),.5f,oy>>3u,line,key+83u);
 float a=x-i-.5f-.25f*way.x;
 float turn=6.2831853f*(y-floorf(y))+6.2831853f*hsh(key+line*0x9e3779b1u);
 float reach=in[r+10u];
 float p=reach*cosf(turn);
 float q=reach*cosf(turn+2.4f);
 float thick=.2f*reach;
 float soft=.5f*hi(s,.3f*thick);
 float one=1.f-smooth(thick-soft,thick+soft,fabsf(a-p));
 float two=1.f-smooth(thick-soft,thick+soft,fabsf(a-q));
 float rib=fabsf(fract((y-floorf(y))*10.5f)-.5f);
 float bar=.7f*(1.f-smooth(.16f,.3f,rib))*rungBetween(a,p,q)*(1.f-smooth(.02f,.09f,s/hi(.1f,in[r+2u])));
 float inside=hi(hi(one,two),bar);
 float d=a-p;
 if(two>one){d=a-q;}
 return (Rung){1.f-inside,-inside*d/thick,0.f,inside,1.f-.3f*(1.f-inside)*expf(-fabsf(d)/thick),hash(key)};
}
static inline Rung ladderRung(uint32_t r, float x, float y, uint32_t ox, uint32_t oy, uint32_t key, float s){
 int32_t form=(int32_t)(in[r]);
 if(form==1){return rungCells(r,x,y,ox,oy,key,s);}
 if(form==2){return rungCore(r,x,y,ox,oy,key,s);}
 if(form==3){return rungStrand(r,x,y,ox,oy,key,s);}
 if(form==4){return rungGrid(r,x,y,ox,oy,key,s);}
 if(form==5){return rungWave(r,x,y,ox,oy,key,s);}
 if(form==6){return rungLayer(r,x,y,ox,oy,key,s);}
 return rungHelix(r,x,y,ox,oy,key,s);
}
// The substance at dx, dy um from the picked place, on a film with px um a pixel.
static inline Matter ladderForm(float dx, float dy, float px){
 Matter o=(Matter){0.f,0.f,1.f,1.f,1.f,1.f,1.f,0.f};
 V bodies[20];
 uint32_t first=(uint32_t)(in[1314]);
 int32_t count=(int32_t)(in[1315]);
 for(int32_t i=0;i<count;i++){
   uint32_t r=first+28u*(uint32_t)(i);
   float pitch=in[r+1u];
   float s=px/pitch;
   float seen=1.f-smooth(.22f,.8f,s);
   float held=1.f;
   if(in[r+24u]>0.f){held=bodies[(int32_t)(in[r+24u])-1].x;}
   if(in[r+24u]<0.f){held=1.f-bodies[(int32_t)(-in[r+24u])-1].x;}
   bodies[i]=v(0.f,0.f,0.f);
   float slopes=in[r+15u]*held;
   if(seen<1.f){o.rough+=slopes*(1.f-seen*seen)*.25f*sq(in[r+14u]);}
   if(seen>0.f&&held>0.f){
     float co=in[r+3u];
     float si=in[r+4u];
     float x=in[r+5u]+(co*dx+si*dy)/pitch;
     float y=in[r+6u]+(co*dy-si*dx)/(pitch*in[r+2u]);
     Rung f=ladderRung(r,x,y,(uint32_t)(in[r+7u]),(uint32_t)(in[r+8u]),(uint32_t)(in[r+9u]),s);
     bodies[i]=v(f.inner*held,0.f,0.f);
     float steep=in[r+14u]*slopes*seen;
     float sx=steep*f.gx;
     float sy=steep*f.gy/in[r+2u];
     float tone=in[r+16u]*seen*held;
     float own=1.f+in[r+25u]*(dice(f.code,8u)-.5f);
     float red=mix(in[r+17u]*own,in[r+20u],f.part);
     float green=mix(in[r+18u]*own,in[r+21u],f.part);
     float blue=mix(in[r+19u]*own,in[r+22u],f.part);
     if(in[r+12u]>0.f&&in[r]==4.f){
       // The three colours of a screen, side by side.
       uint32_t k=f.code&3u;
       float lit=1.f-f.part;
       red=mix(red,nSelect(.06f,2.7f,k==0u),lit);
       green=mix(green,nSelect(.06f,2.7f,k==1u),lit);
       blue=mix(blue,nSelect(.06f,2.7f,k==2u),lit);
     }
     float echo=in[r+26u];
     float mass=in[r+27u];
     if(in[r+23u]>0.f){
       // A body on top hides the slopes and the colour of what is below.
       float cover=f.inner*tone;
       o.gx=mix(o.gx,0.f,cover);
       o.gy=mix(o.gy,0.f,cover);
       o.r=mix(o.r*mix(1.f,f.shade,tone),red*f.shade,cover);
       o.g=mix(o.g*mix(1.f,f.shade,tone),green*f.shade,cover);
       o.b=mix(o.b*mix(1.f,f.shade,tone),blue*f.shade,cover);
       o.open=mix(o.open*mix(1.f,f.shade,tone),f.shade*(1.f+echo),cover);
       o.mass+=mass*cover*hi(.1f,1.f-2.2f*(1.f-f.shade));
     }else{
       o.r=o.r*mix(1.f,red*f.shade,tone);
       o.g=o.g*mix(1.f,green*f.shade,tone);
       o.b=o.b*mix(1.f,blue*f.shade,tone);
       o.open=o.open*mix(1.f,f.shade*(1.f+echo*f.part)*(1.f+.35f*(own-1.f)),tone);
       o.mass+=tone*mass*(.5f-f.part);
     }
     o.gx+=co*sx-si*sy;
     o.gy+=si*sx+co*sy;
   }
 }
 o.mass=hi(.05f,o.mass);
 return o;
}
