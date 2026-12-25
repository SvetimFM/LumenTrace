// What a sea with waves mirrors (seaRay in optics/material.h) against light that was
// followed over real waves (tests/reference/sea.c): from a smooth sea to a rough one,
// from the horizon to almost straight down. Every row has a sky that is blue and bright
// at the horizon, a clearer one, and one without any difference.
//   cc -std=c11 -O2 tests/sea-mirror.c -lm -o sea-mirror && ./sea-mirror [--show]
#define main renderer_main
#include "../optics/render.c"
#undef main
#include <stdio.h>
#include <string.h>
static double skyAt(double z,double tau){
 if(z<.003)z=.003;
 return 1-exp(-tau/(z+.15*pow(asin(z)*57.29578+3.885,-1.253)));
}
int main(int argc,char **argv){
 int show=argc>1&&!strcmp(argv[1],"--show"),rows=0,bad=0;
 FILE *file=fopen("tests/reference/sea.txt","r");
 double variance,degrees,want[3],squares=0,worst=0,noise=0,spark=0,few=0,fewest=0;
 if(!file){puts("Run from the root of the repository");return 1;}
 rng=12345;
 while(fscanf(file,"%lf %lf %lf %lf %lf",&variance,&degrees,want,want+1,want+2)==5){
   const int rays=40000;
   double angle=degrees/57.29578,turn=1+2*rows,got[3]={0},square=0,most=0,mirrored=0;
   // The level of the water leans in no direction that matters.
   V n=norm(v(.3f*(rows%3-1),1,.2f*(rows%2))),side=norm(crossPath(n,v(sin(turn),0,cos(turn)))),ahead=crossPath(side,n);
   V d=mad(mul(ahead,cos(angle)),n,-sin(angle));
   int under=0;
   for(int i=0;i<rays;i++){
     float weight,share;
     V r=seaRay(n,d,variance,&weight,&share);
     double up=dot(r,n),blue=weight*skyAt(up,.25);
     under+=!(up>0)||!(weight>=0);
     got[0]+=blue/rays;got[1]+=weight*skyAt(up,.05)/rays;got[2]+=weight/rays;mirrored+=share/rays;
     square+=blue*blue/rays;most=fmax(most,blue);
   }
   if(show)printf("%6g %4g |",variance,degrees);
   for(int c=0;c<3;c++){
     double off=got[c]/want[c]-1;
     squares+=off*off;worst=fmax(worst,fabs(off));
     if(show)printf(" %.4f of %.4f",got[c],want[c]);
     if(!(fabs(off)<.12)){bad++;printf("Slopes %g at %g degrees, column %d: %g instead of %g\n",variance,degrees,c,got[c],want[c]);}
   }
   // What the water keeps for itself is what does not come back.
   if(!(fabs(mirrored/got[2]-1)<.02)){bad++;printf("Slopes %g at %g degrees: %g is mirrored, and %g comes back\n",variance,degrees,mirrored,got[2]);}
   if(under){bad++;printf("Slopes %g at %g degrees: %d rays go down\n",variance,degrees,under);}
   // A moving picture takes eight fixed faces (seaFaces in optics/planet-path.h).
   SeaWaves waves=wavesFrom(n,d,variance);double fixed[4]={0};
   for(int k=0;k<8;k++){
     float part,up;waveFace(&waves,d,seaFaces[k][0],seaFaces[k][1],&part,&up);part*=seaFaces[k][2];
     fixed[0]+=part*skyAt(up,.25);fixed[1]+=part*skyAt(up,.05);fixed[2]+=part;
   }
   for(int c=0;c<3;c++){double off=fixed[c]/got[c]-1;few+=off*off;fewest=fmax(fewest,fabs(off));}
   if(show)printf(" | eight faces %.4f %.4f %.4f\n               ",fixed[0]/got[0],fixed[1]/got[1],fixed[2]/got[2]);
   double grain=sqrt(fmax(0,square/(got[0]*got[0])-1));
   noise+=grain;spark=fmax(spark,most/got[0]);
   if(show)printf(" | %.4f mirrored | noise of a ray %.3f, brightest %.2f\n",mirrored,grain,most/got[0]);
   rows++;
 }
 fclose(file);
 double rms=sqrt(squares/(3*rows));noise/=rows;
 if(rows!=32){bad++;printf("%d rows instead of 32\n",rows);}
 if(!(rms<.055)){bad++;printf("The mirror is off by %.1f %% on average\n",100*rms);}
 few=sqrt(few/(3*rows));
 if(!(few<.016&&fewest<.1)){bad++;printf("Eight fixed faces are off by %.2f %% on average and %.1f %% at most\n",100*few,100*fewest);}
 // One wave face per ray would leave .47 of noise and sparks of six times the mean.
 if(!(noise<.16&&spark<2.5)){bad++;printf("A ray is off by %.2f on average, and the brightest is %.1f times the mean\n",noise,spark);}
 // Still water is a mirror.
 float weight,share;V d=norm(v(.6f,-.3f,.2f)),r=seaRay(v(0,1,0),d,1e-9f,&weight,&share);
 if(!(fabsf(r.x-d.x)+fabsf(r.y+d.y)+fabsf(r.z-d.z)<.001f&&fabsf(weight/waterReflectance(-d.y)-1)<.01f&&fabsf(share/weight-1)<.01f)){
   bad++;printf("Still water: %g %g %g with %g\n",r.x,r.y,r.z,weight);
 }
 // The ray that comes back starts in the town where the globe has it, in both frames
 // of the planet and at whatever level the water lies.
 for(int tilted=0;tilted<2;tilted++)for(int level=0;level<2;level++){
   V east=norm(v(.8f,.1f,-.3f)),up=norm(crossPath(east,v(.2f,.9f,.4f))),north=crossPath(up,east),q=v(310,-1.2f,-95);
   in[1803]=tilted;in[1156]=60;deeper=434*level;orbit[20]=.31f;orbit[21]=-.12f;
   for(int k=0;k<3;k++){in[1837+k]=(&east.x)[k];in[1840+k]=(&up.x)[k];in[1843+k]=(&north.x)[k];in[1846+k]=20.f*k;in[1849+k]=.02f-.01f*k;}
   V back=sub(sitePoint(orbitPoint(q)),q);float high=1000*orbitPoint(v(0,0,0)).z,off=sqrtf(dot(back,back));
   if(!(off<.01f)||(!tilted&&!(fabsf(high-60-434*level)<.01f))){bad++;printf("A point comes back %g m away, and the street lies at %g m\n",off,high);}
 }
 printf("sea mirror: %.1f %% off on average and %.1f %% at most, noise of one ray %.3f\n",100*rms,100*worst,noise);
 return bad!=0;
}
