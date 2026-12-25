// The cuticle of a wing at one point of its unrolled chart: folds, veins and
// hairs. membrane.h includes this body twice, once for each rounding of the
// noise, so the arithmetic of the light path stays exactly what it was.
static inline MicroSite CUTICLE(float x,float y,float pitch,const float *chart,int pupal){
 if(x<0||x>=999||y<0||y>=351)return microSite(0,0,0,blank,0);
 int ix=(int)x;
 float edge=lo(y-mix(chart[ix],chart[ix+1],x-(float)ix),mix(chart[1000+ix],chart[1001+ix],x-(float)ix)-y);
 if(edge<0)return microSite(0,0,0,blank,0);
 if(pupal!=0)return pupalSite(x,y,pitch);
 float k=wingRand(7,2,0);
 float folds=NOISE(x*.046f,y*.049f,k)+.35f*NOISE(x*.15f,y*.12f,k)+.11f*NOISE(x*.77f,y*.64f,k);
 float curl=y+.12f*x+14*sinf(.009f*x)+8*folds;
 float ripple=.25f*cosf(curl*.57f)+.19f*sinf(3*curl)+.1f*cosf(x*2.8f+y*13+folds*.45f);
 float phase=TAU*k+3*NOISE(x*.006f,curl*.011f,k)+.023f*x+.03f*curl+folds*.34f;
 float fade=1-smooth(0,37,edge);
 float z=.21f+.91f*folds+.066f*ripple+.042f*cosf(phase);
 // Fine, corrugated relief stays fixed on the membrane as the objective
 // moves. Filter each octave before the relief grid undersamples it.
 if(pitch<.18f){
   float fold=NOISE(x*1.7f,y*1.6f,k)-.5f;
   float ridge=cosf(13.f*curl+5.f*fold+4.f*NOISE(.6f*x,3.4f*y,k));
   float grain=NOISE(4.6f*x,5.1f*y,k)-.5f;
   float coarse=1-smooth(.07f,.18f,pitch),fine=1-smooth(.025f,.08f,pitch);
   z+=coarse*(.058f*fold+.016f*ridge)+fine*.03f*grain;
   phase+=coarse*(1.3f*fold+.34f*ridge)+fine*.52f*grain;
 }
 // Each cylindrical vein follows a piecewise Bezier curve. Lookups are
 // local to the 16-unit bin containing this site.
 int cell=2000+(int)(x/16)+64*(int)(y/16);
 float rib=hi(0,.64f-edge*edge),radius=.8f;
 for(int j=(int)chart[cell];j<(int)chart[cell+1];j++){
   int q=(int)chart[j];
   float a=x-chart[q],b=y-chart[q+1],t=sat((a*chart[q+2]+b*chart[q+3])/(sq(chart[q+2])+sq(chart[q+3])+1e-8f));
   float d=sq(chart[q+4])-sq(a-t*chart[q+2])-sq(b-t*chart[q+3]);
   if(d>rib){radius=chart[q+4];rib=d;}
 }
 if(rib>0){
   float h=sqrtf(rib);
   return microSite((z+.76f*h+.014f*NOISE(17*x,17*y,k))/pitch,h/radius,.13f*folds,vein,NOISE(5*x,5*y,k));
 }
 // The jitter, root spacing and lateral inclination match hairs() in wing.js.
 if(pitch<2){
   int I=(int)(x/3.86f),J=(int)(y/3.86f);
   for(int j=J-1;j<=J+1;j++)for(int i=I-1;i<=I+1;i++){
     float xo=((float)i+.87f*wingRand(i,j,0)+.12f*cosf((float)j))*3.86f;
     float yo=((float)j+.83f*wingRand(j,i,7))*3.86f;
     float dx=x-xo,dy=y-yo;
     if(dx<-.35f||dx>4.4f||fabsf(dy)>4)continue;
     float f=wingRand(i,j,13);
     if(f>.44f&&xo<300)continue;
     float len=(2.15f+1.7f*f)*(.65f+.45f*smooth(150,850,xo));
     float dir=.003f*(yo-100)+.18f*sinf(xo*.011f+yo*.017f)+.59f*(wingRand(i,j,15)-.5f);
     float t=sat((dx*cosf(dir)+dy*sinf(dir))/len);
     float r=(.19f+f*.11f)*(1-.81f*t);
     float q=sq(r)-sq(dx-len*t*cosf(dir))-sq(dy-len*t*sinf(dir));
     if(q>0)return microSite((z+.33f*t+sqrtf(q))/pitch,t,f,bristle,0);
   }
 }
 return microSite(z/pitch,fract(phase/TAU),.48f+.6f*ripple+.21f*folds,cuticle,fade);
}
