export const lowAir=`// The district's cumulus field in local metres, matched to street.h.
float value(uint v){
  v^=v>>16;v*=0x7feb352du;v^=v>>15;v*=0x846ca68bu;v^=v>>16;
  return float(v>>8)*(1./16777216.);
}
float gust(vec2 v){
  ivec2 i=ivec2(floor(v));
  vec2 t=smoothstep(vec2(0.),vec2(1.),fract(v));
  uint base=uint(i.y)*83839u+groundSeed;
  uint left=base+(uint(i.x)&2047u),right=base+(uint(i.x+1)&2047u);
  return mix(mix(value(left),value(right),t.x),mix(value(left+83839u),value(right+83839u),t.x),t.y);
}
float coverAt(vec2 q){
  return .68*gust(q*vec2(2.1,2.86))+.32*gust(q*vec2(5.8,6.1))+.17*deck.y;
}
vec3 troposphere(vec3 rgb,vec2 ground,vec3 ray,float h,float light){
  float height=1370.-640.*deck.y;
  float extent=458.+170.*deck.y;
  vec2 drift=vec2(1.,-.36)*deck.x;
  vec3 dir=transpose(basis)*sun;
  float day=smoothstep(-.14,.23,light);
  vec2 offset=dir.xy/max(.026,dir.z);
  float shade=smoothstep(.49,.77,coverAt((ground*1000.+drift+offset*(height+184.))/1800.));
  rgb*=1.-.27*day*shade*smoothstep(.026,.08,light);
  float end=min(1.,(h*1000.-height)/extent);
  if(day<.008||end<=0.)return rgb;
  float stepM=extent*end/(3.*abs(ray.z));
  for(int i=0;i<3;i++){
    float y=(float(i)+.5)*end/3.;
    vec2 q=(ground*1000.+drift+ray.xy*((height+extent*y)/ray.z))/1800.+vec2(.043,-.017)*y;
    float mid=gust(q*vec2(14.,18.)+y*vec2(.73,.89))-.5;
    float density=smoothstep(-.064,.21,coverAt(q)-.43-.28*y*y+.24*mid)*smoothstep(0.,.19,y);
    float beam=smoothstep(.43,.79,coverAt(q+offset*.062));
    float silver=exp(-2.74*(1.-y)*beam-.73*density);
    vec3 tint=mix(vec3(.98,.48,.21),vec3(.98),smoothstep(.02,.56,light));
    rgb=mix(rgb,vec3(.51,.57,.63)+.56*tint*silver,day*(1.-exp(-stepM*.0059*density)));
  }
  return rgb;
}
`
// Coordinates on the globe are Earth-centred in km, viewed from an east,
// north, up tangent frame. Keep the last few metres in the tangent frame.
export const fragment=`#version 300 es
precision highp float;
uniform sampler2D globe,region,sound,chart,noiseMap,cities;
uniform vec4 camera; // centre and focal in framebuffer pixels, height in km
uniform mat3 basis;
uniform vec3 sun;
uniform vec2 centre,heading;
uniform float weather,phase,phaseKey,chartState;
uniform highp uint groundSeed;
uniform vec2 deck;
out vec4 pixel;
const float R=6371.;
const mat2 turn=mat2(.8,.6,-.6,.8);
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
vec2 field(vec2 v){return texture(noiseMap,v/512.).rg;}
float noise(vec2 v){return field(v).r;}
float fbm(vec2 v){
  return texture(noiseMap,v/16.).b*.74+texture(noiseMap,turn*v*.117).b*.26;
}
// Integer frequencies keep the fine noise continuous on 16 km boundaries.
float detailMap(vec2 v){return texture(noiseMap,v/16.).b;}
 // Approximate storm systems stretched by latitude-dependent shear.
float cloud(vec2 p){
  vec2 flow=field(p*.27+phase)-.5;
  vec2 a=p+.82*flow;
  float f=fbm(a*.68+phase);
  vec2 q=p*1.6+vec2(-2.,2.6)*f+.48*field(a*5.);
  float detail=fbm(q*4.);
  float front=.48*f+.30*detail+.22*noise(q*.47);
  return smoothstep(.47-.09*weather,.69-.05*weather,front+.105*(noise(q*76.)-.5));
}
float cloudVolume(vec3 u){
  vec2 a=u.xy+vec2(59.,127.)*mod(floor(u.z),512.);
  return mix(noise(a),noise(a+vec2(59.,127.)),smoothstep(0.,1.,fract(u.z)));
}
${lowAir}
float inset(vec2 uv){
  vec2 b=.5-abs(uv-.5);
  return smoothstep(0.,.08,min(b.x,b.y));
}
vec3 terrain(vec2 loc,vec2 p,float h,float light,vec2 scale,float sparkle){
  // loc is lon/lat. The small-scale chart is aligned to the same origin as
  // the walkable OSM extract. All other relief and city lights are artistic.
  float near=smoothstep(0.,1.,1.-h/600.);
  vec2 delta=(loc-vec2(-122.34,47.6))*vec2(75.,111.);
  float d=length(delta);
  vec2 st=vec2(loc.x+180.,90.-loc.y)/vec2(360.,180.);
  vec2 v=vec2(loc.x+132.,54.-loc.y)/vec2(16.,12.);
  vec2 w=vec2(loc.x+123.,48.-loc.y);
  float land=texture(globe,st).r;
  land=mix(land,texture(region,v).r,inset(v));
  vec2 coast=(field(p*.92)-.5)*.004+(field(p*4.)-.5)*.0015;
  land=mix(land,smoothstep(.19,.81,texture(sound,w+coast*smoothstep(5.,25.,h)).r),inset(w));
  land=mix(smoothstep(.47,.53,land),land,smoothstep(7.,160.,h));
  vec2 warp=(field(p*.005)-.5)*11.+(field(p*.071)-.5)*3.;
  vec2 b=p+warp;
  float ridges=1.-abs(fbm(b*.038)*2.-1.);
  float peak=fbm(b*.006+33.)*.5+ridges*.5;
  float lat=abs(loc.y);
  float nw=1.-smoothstep(400.,1250.,d);
  float cascades=exp(-sq((delta.x-72.+(peak-.6)*130.)/49.));
  float olympic=exp(-dot(delta+vec2(95.,-14.),delta+vec2(95.,-14.))/1750.);
  float rockies=exp(-sq((loc.x+103.+loc.y*.22+(peak-.6)*11.)/5.));
  float relief=mix(peak,peak*.64+.27*rockies+.32*max(cascades,olympic),nw);
  float snow=smoothstep(.80,.92,relief+(lat-44.)*.006);
  snow=max(snow,smoothstep(61.,77.,lat+5.*(peak-.5)));
  float desert=(1.-smoothstep(3.,15.,abs(lat-28.)))*.83+.36*fbm(b*.001);
  desert+=nw*.55*smoothstep(-8.,218.,delta.x+310.*(peak-.64)+53.*sin(delta.y*.010));
  // Match the same broad climate rules used by the offline walk.
  bool arid=lat>17.&&lat<35.&&((loc.x> -17.&&loc.x<62.)||(loc.x>117.&&loc.x<144.&&loc.y<0.));
  float approach=1.-smoothstep(4.,86.,h);
  desert=mix(desert,arid?.76:.26,approach);
  snow=mix(snow,lat>65.?.87:0.,approach);
  vec3 rock=mix(vec3(.105,.235,.157),vec3(.62,.43,.27),smoothstep(.29,.94,desert));
  rock=mix(rock,vec3(.69,.79,.85),snow);
  float detail=fbm(b*.52);
  rock*=.58+detail*.60+ridges*.21+.40*(noise(p*.17)-.5);
  vec3 sea=mix(vec3(.019,.087,.188),vec3(.038,.185,.247),fbm(b*.004));
  sea+=vec3(.1,.21,.17)*land*(1.-land);
  sea+=vec3(.88,.73,.56)*sparkle*(.50+.50*detail);
  float urban=texture(cities,st).r;
  bool isCity=chartState>0.&&chartState<2.5;
  float districtCore=isCity?exp(-length(scale*vec2(.12,.047))):0.;
  urban=mix(max(urban*.53,districtCore),urban,smoothstep(29.,400.,h));
  float regional=isCity?1.-smoothstep(13.,41.,length(scale)):0.;
  vec2 gridPoint=isCity?scale:p;
  vec2 grid=turn*gridPoint*vec2(7.1,10.);
  grid+=.28*(field(gridPoint*.8)-.5);
  vec2 edge=abs(fract(grid)-.5)/max(fwidth(grid),vec2(.01));
  float street=(1.-smoothstep(.2,1.,min(edge.x,edge.y)))*(1.-smoothstep(17.,93.,h));
  vec2 q=field(floor(grid)+.5);
  float patio=noise(floor(grid*vec2(5.,3.))+.5);
  vec2 env=abs(fract(grid*vec2(5.,3.))-.5);
  float room=smoothstep(.11,.41,max(env.x,env.y));
  room=mix(room,.62,smoothstep(12.,36.,h));
  float roof=q.r*.22+detail*.29+.28*patio+.21*(1.-room);
  vec3 city=mix(vec3(.19,.22,.24),vec3(.48,.45,.42),roof)*(.42+.39*patio+.22*q.g+.42*(1.-room));
  float built=regional*smoothstep(.05,.44,urban)*smoothstep(.22,.58,roof+urban*.35);
  rock=mix(rock,city*(1.-.29*street),built);
  float lamps=smoothstep(.31,.83,detail+q.g*.25)*urban*(.42+q.r*1.25+street)*(.52+.48*regional);
  float lights=urban*(.47+1.74*smoothstep(.43,.75,noise(p*.075)));
  lamps=mix(lamps,lights,smoothstep(36.,380.,h));
  vec3 result=mix(sea,rock,land);
  vec2 map=vec2(.5)+vec2(1.,-1.)*scale/.96;
  float show=step(1.5,chartState)*inset(map)*(1.-smoothstep(1.8,3.5,h));
  vec3 district=texture(chart,map).rgb;
  float closeNoise=fbm(scale*410.);
  float leaf=smoothstep(.023,.084,district.g-district.r);
  float grass=fbm(scale*1700.);
  district*=mix(1.,.72+.56*grass,leaf);
  if(chartState>2.5&&district.r>.60&&district.g<.61){
    float drift=fbm(scale*6.)+fbm(scale*2.);
    float dune=sin(dot(scale,vec2(58.,-93.))+drift*5.);
    district*=.95+.11*dune-.21*smoothstep(.85,1.,dune);
  }
  result=mix(result,district*(.73+.51*closeNoise),show);
  float roadway=district.b-district.r;
  float streetGlow=smoothstep(.022,.045,roadway)*(1.-smoothstep(.054,.086,roadway));
  float windows=smoothstep(.47,.72,closeNoise)*district.r;
  lamps=mix(lamps*land,isCity?.29*windows+.54*streetGlow+.08*district.r:0.,show);
  vec3 direct=mix(vec3(1.24,.56,.34),vec3(1.19,1.19,1.18),smoothstep(.0,.30,light));
  vec3 ambient=vec3(.16,.23,.34)+vec3(.07,.10,.15)*near;
  vec3 day=result*(ambient+direct*sqrt(sat(light)));
  vec3 night=result*vec3(.17,.22,.33)+vec3(.89,.51,.18)*lamps*1.55;
  return mix(night,day,smoothstep(-.14,.16,light));
}
void main(){
  vec2 image=(gl_FragCoord.xy-camera.xy)/camera.z;
  vec3 ray=normalize(vec3(mat2(heading.y,-heading.x,heading.x,heading.y)*image,-1.));
  float h=camera.w;
  float r=R+h;
  float tangent=r*length(ray.xy);
  float disc=(R-tangent)*(R+tangent);
  float t=h*(2.*R+h)/(-r*ray.z+sqrt(max(0.,disc)));
  vec3 normal=basis*normalize(vec3(t*ray.xy,max(0.,r+t*ray.z)));
  vec3 view=basis*(-ray);
  float light=dot(normal,sun);
  float exposure=smoothstep(-.22,.25,light);
  float sunset=exp(-sq(light/.13));
  float limb=max(0.,tangent-R);
  vec3 scattering=mix(vec3(.013,.040,.102),vec3(.13,.43,.94),exposure);
  scattering+=vec3(.81,.31,.085)*sunset;
  if(disc<0.){
    vec2 stars=field(floor(gl_FragCoord.xy)+.5);
    vec3 c=vec3(.009,.016,.033)+.007*noise(gl_FragCoord.xy*.009);
    c+=vec3(.85,.93,1.)*step(.996,stars.x)*pow(stars.y,4.)*.89;
    c+=scattering*(.25*exp(-limb/260.)+.92*exp(-limb/43.));
    pixel=vec4(c,1.);return;
  }
  float mu=sat(dot(normal,view));
  vec2 loc=degrees(vec2(atan(normal.z,normal.x),asin(clamp(normal.y,-1.,1.))));
  // The Earth-centred vector loses millimetres to metres at city scales.
  // Recover local positions before adding the planetary radius.
  vec2 local=centre+t*ray.xy;
  // Blend Earth-fixed projections, so clouds and ground detail retain
  // their shape when crossing the equator, date line or a pole.
  vec3 weight=pow(abs(normal),vec3(5.));
  weight/=dot(weight,vec3(1.));
  vec2 p=vec2(loc.x*77.,loc.y*111.)+phaseKey;
  float spec=pow(sat(dot(reflect(-sun,normal),view)),55.);
  vec3 rgb=terrain(loc,p,h,light,local,spec);
  // Fine structure follows the same world coordinates when panning.
  if(h<190.){
    vec3 tile=mod(basis[2]*R+phaseKey,16.);
    vec3 offset=basis*vec3(t*ray.xy,-.5*dot(t*ray.xy,t*ray.xy)/R);
    vec3 f=tile+offset;
    vec3 ridges=vec3(detailMap(f.zy*2.),detailMap(f.xz*2.),detailMap(f.xy*2.));
    vec3 meso=vec3(detailMap(f.zy*17.),detailMap(f.xz*17.),detailMap(f.xy*17.));
    vec3 detail=vec3(detailMap(f.zy*124.),detailMap(f.xz*124.),detailMap(f.xy*124.));
    float micro=dot(weight,.48*ridges+.34*meso+.18*detail);
    float variation=1.-smoothstep(16.,190.,h);
    rgb*=1.+variation*(micro-.54)*.97;
  }
  if(groundSeed!=0u)rgb=mix(rgb,troposphere(rgb,local,ray,h,light),1.-smoothstep(5.,16.,h));
  if(h>1.2){
    // A bounded quadrature for the moving camera. The settled path tracer
    // resolves a new weather sample at every step along the curved chord.
    float top=7.5,base=3.3;
    float enter=max(0.,(h-top)*(2.*R+h+top)/(-r*ray.z+sqrt(max(0.,disc+top*(2.*R+top)))));
    float leave=max(0.,(h-base)*(2.*R+h+base)/(-r*ray.z+sqrt(max(0.,disc+base*(2.*R+base)))));
    float hit=.5*(enter+leave);
    vec3 cn=basis*normalize(vec3(hit*ray.xy,r+hit*ray.z));
    vec3 cw=pow(abs(cn),vec3(5.));
    cw/=dot(cw,vec3(1.));
    vec3 coord=cn*24.;
    vec3 banks=vec3(cloud(coord.zy*1.01),cloud(coord.xz),cloud(coord.xy*1.09));
    float footprint=hit/camera.z;
    int taps=footprint>=4.?1:3;
    float depthKm=(leave-enter)/float(taps);
    float tau=0.;
    for(int j=0;j<taps;j++){
      float tCloud=enter+depthKm*(float(j)+.5);
      vec3 fieldPoint=basis*vec3(tCloud*ray.xy,r+tCloud*ray.z);
      float y=(length(fieldPoint)-R-base)/(top-base);
      fieldPoint+=vec3(4.,3.,0.)*phase;
      float core=mix(cloudVolume(.117*fieldPoint),.5,smoothstep(6.,26.,footprint));
      float fine=mix(cloudVolume(.96*fieldPoint.yzx+vec3(3.*core,-core,0.)),.5,smoothstep(.7,3.,footprint));
      float fibre=mix(cloudVolume(4.7*fieldPoint.zxy+vec3(fine,-fine,0.)),.5,smoothstep(.15,.63,footprint));
      float density=.45*dot(banks,cw)+.25*core+.18*fine+.12*fibre;
      float cover=smoothstep(.57-.185*weather,.82-.16*weather,density);
      tau+=depthKm*cover*smoothstep(0.,.17,y)*(1.-smoothstep(.65,1.,y));
    }
    float opacity=1.-exp(-tau*(taps==1?.755:.979));
    rgb*=1.-.32*opacity*exposure;
    vec3 white=mix(vec3(.07,.102,.165),vec3(.94,.955,1.),smoothstep(-.16,.37,light));
    white+=vec3(.46,.12,.02)*exp(-sq((light-.06)/.12));
    white*=clamp(.82+.25*opacity+.14*(noise(p*.63)-.5),.60,1.1)*(.74+.26*smoothstep(base,top,h));
    rgb=mix(rgb,white,opacity);
    // Shorter wavelengths dominate the grazing path through clear air.
    float depth=(1.-exp(-h/8.));
    float haze=depth*min(1.,.077+.7*pow(1.-mu,3.));
    rgb=mix(rgb,scattering,haze);
    rgb+=depth*(scattering+.67*vec3(.64,.77,1.)*exposure)*exp(-mu*11.);
  }
  pixel=vec4(rgb,1.);
}`
