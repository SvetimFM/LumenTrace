// Which way of seeing the packet asks for: word 2168, 0 for the light of day. dist/heat.js
// lists the words that follow it.
static inline int byHeat(void){return in[2168]==1;}
static inline int byBand(void){return in[2168]==2||in[2168]==3;}
// Whether the path has just gone on in a gloss (polar.h).
static int shiny;
static inline int byRay(void){return in[2168]==5;}
static inline int byFlash(void){return in[2168]==4;}
// What the clear sky sends down as warmth, and a temperature as a number of the film.
static inline float warmSky(float y){return hi(.02f,in[2176]-in[2177]*expf(-in[2178]/hi(y,.02f)));}
static inline float warmKelvin(float t){return (t-in[2195]+45)/50;}
