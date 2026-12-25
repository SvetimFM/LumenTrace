// The heat view: what a surface sends out by being warm, instead of the light that falls
// on it. dist/heat.js works out the numbers from word 2168 on and says what they mean.
// Light is power here, so sun, shadow and sky go the same way as ever. Only the words of
// the answer differ: 0 is 45 degrees below the air, .9 the air, and 1 is 50 degrees.
// Light that eyes do not see: how much of it a colour gives back. At 850 nm leaves are
// white, most dyes are clear and show the cloth, water is black. At 360 nm nearly all is
// dark but snow, metal and what a flower keeps for bees. Measured for all that names a
// substance (optics/measured/beyond.csv), and a rule by its colour for the rest.
// What the camera sees moves by one band: red takes the place of green, the unseen that of red.
static V beyondInk(int made,V ink,int grows){
 V eye=v(.3f,.59f,.11f);float grey=dot(ink,eye),far=-1;
 uint32_t word=made>=0?(uint32_t)aspect(made,63):0;
 float shade=word?lo(1.8f,hi(.35f,grey/hi(.002f,dot(rowInk(made),eye)))):1;
 if(in[2168]==3){
   far=word?lo(.95f,sq((float)((word>>7)&63)/63)*shade):lo(.3f,.03f+.16f*lo(ink.x,lo(ink.y,ink.z)));
   return in[2171]?uni(far):v(ink.y,ink.z,far);
 }
 if(word)far=lo(.95f,sq((float)(word&127)/127)*shade);
 else{
   float leaf=grows?1:sat(6*(ink.y/hi(.001f,hi(ink.x,ink.z))-1.03f));
   far=mix(lo(.9f,grey+.08f),lo(.75f,.34f+1.4f*grey),leaf);
 }
 return in[2171]?v(far,ink.x,ink.y):uni(far);
}
// How much of a lamp made for eyes is left there.
static inline float lampBand(void){return in[2168]==3?.02f:.3f;}
// The flash: a lamp that burns for a nanosecond, and a clock that stands still. A surface
// shows the light that is on it now. What comes by way of another surface has the longer
// way, so it arrives later. All lengths are metres of light, .2998 of them a nanosecond.
static float flashFrom;
static float pulse(float late){return expf(-.5f*sq(late/in[2176]));}
typedef struct {float gain,own;} Warm;
// gain: how much a kilowatt of light warms it. own: how warm it is without the sun of the
// last hour. outside: how open it lies. glass: its share of window. moves: a body or a car.
static Warm warmth(int made,V ink,V glow,V face,V d,float outside,int leafy,float glass,int walled,int moves){
 V n=norm(face);
 float grey=dot(ink,v(.3f,.59f,.11f)),deep=lo(.9f,grey+.1f),eps=.93f,store=900,polish=glass;
 if(made>=0){
   uint32_t word=(uint32_t)aspect(made,63);
   if(word){deep=sq((float)(word&127)/127);eps=(float)((word>>13)&63)/63;store=100*(float)(word>>19);}
   leafy|=made==66||made==100;
 }
 if(eps<.5f)polish=1;
 float taken=1-.5f*(grey+deep),wet=in[2175]*outside;
 // A leaf sweats, and stays near the air in full sun.
 if(leafy){taken=.24f;store=200;eps=.97f;}
 // Skin and hair belong to a body, also to one that stands still.
 moves|=made==97||made==98;
 if(moves&&made!=91)store=0;
 taken=mix(taken,.14f,glass)*(1-.5f*wet);eps=mix(eps,.84f,glass);store*=1-glass;
 float gain=20/(in[2172]+in[2173]*store);
 float thin=lo(1,store/600),thick=sat(store/1200-.5f);
 float early=hi(0,in[2182]+in[2183]*n.x+in[2184]*n.y+in[2185]*n.z),late=hi(0,in[2186]+in[2187]*n.x+in[2188]*n.y+in[2189]*n.z);
 float own=.9f+thin*(taken*outside*mix(early,late,thick)+mix(in[2190],in[2191],thick));
 own-=eps*(.5f+.5f*n.y)*outside*mix(mix(in[2192],in[2193],thin),in[2194],thick)+.05f*wet;
 float room=in[2197];
 own=mix(room,own,outside);
 if(walled)own+=(room-.9f)*mix(.04f,.15f,glass);
 own+=lo(.25f,.03f*vmax(glow));
 if(moves){
   // Skin is kept warm from inside, less so in the cold. Cloth lies between it and the air.
   float skin=warmKelvin(33-.25f*hi(0,22-in[2195]));
   if(made==97){own=skin;gain*=.3f;}
   else if(made==98)own=mix(own,skin,.45f);
   else if(made>=79&&made<=86)own=mix(own,skin,.42f);
   else if(made==91)own+=.2f;
   else if(made==96)own+=.05f;
 }
 // What is not black mirrors the rest: a window and polished metal show the cold sky.
 float facing=sat(-dot(d,n)),mirrored=1-eps+eps*polish*powf(1-facing,5),up=d.y-2*dot(d,n)*n.y;
 float around=mix(room,up>0?warmSky(up):.9f,outside);
 return (Warm){taken*gain*(1-mirrored),mix(own,around,mirrored)};
}
