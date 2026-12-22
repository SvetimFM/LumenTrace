// cc -O2 tests/reference/traversal.c -lm -o /tmp/lumen-traversal
// node tests/reference/traversal.mjs | /tmp/lumen-traversal
// Optional output filename captures all unfiltered scene-linear values.
#include <time.h>
#include <string.h>
#include "../path-count.h"

int main(int argc,char **argv){
 int check=argc>1&&!strcmp(argv[1],"--check");
 FILE *capture=argc>1&&!check?fopen(argv[1],"wb"):NULL;
 if(argc>1&&!check)assert(capture);
 READ(signs);READ(veinChart);READ(faceMap);
 uint32_t id=0;int frames=0;
 enum {w=128,h=72,n=2};
 puts("frame  cpu_ms    mean    street   fixed   actors  shadow    prim    mesh    nodes   shadow   faces   records");
 while(fread(&id,sizeof(id),1,stdin)==1){
   READ(in);READ(city);READ(moving);READ(fineNodes);READ(fineVertices);
   setup();
   cost=(Counts){0};
   double rays=w*h*n;
   clock_t start=clock();
   float *rgb=renderBatch(w,h,0,h,0,n);
   double ms=1.e3*(clock()-start)/CLOCKS_PER_SEC;
   double energy=0;
   for(int i=0;i<w*h*3;i++){assert(isfinite(rgb[i]));energy+=rgb[i];}
   assert(energy>0&&cost.nodes==cost.fixedNodes+cost.actorNodes);
   if(capture)assert(fwrite(rgb,4,w*h*3,capture)==w*h*3);
   printf("%5u %7.1f %8.5f %7.2f %7.1f %7.1f %7.1f %7.1f %7.2f %8.1f %7.1f %7.1f %7.1f\n",
     id,ms,energy/(3*rays),cost.queries/rays,cost.fixedNodes/rays,cost.actorNodes/rays,
     cost.shadowNodes/rays,cost.leaves/rays,cost.mesh/rays,cost.meshNodes/rays,
     cost.meshShadow/rays,cost.meshFaces/rays,cost.meshRecords/rays);
   fflush(stdout);
   if(check){
     // Same traversal budget for every machine. The earlier tree visited
     // 4142, 4852, 6984 plant and 1163, 1497, 1739 moving boxes per path.
     const int frame[]={383,432,475},plant[]={1930,2120,2940},faces[]={330,500,650};
     assert(frames<3&&id==frame[frames]);
     assert(cost.actorNodes<350*rays&&cost.meshNodes<plant[frames]*rays);
     assert(cost.meshFaces<faces[frames]*rays&&cost.meshFaces>50*rays);
     // In dense leaves only analytic primitives and accepted triangle
     // contacts need a material record. A miss needs positions only.
     assert(cost.meshRecords*4<cost.meshFaces&&cost.meshRecords>5*rays);
     // A full fixed traversal tested 2384, 2455 and 2826 boxes.
     assert(in[558]>0&&cost.fixedNodes<1700*rays);
     const int tightFaces[]={244,295,385};
     assert(cost.meshFaces<tightFaces[frames]*rays);
     float paired[w*h*3];
     memcpy(paired,rgb,sizeof paired);
     // Compare the acceleration hints to a traversal of the original
     // bounds. Keep every triangle, lamp, sample and optical event fixed.
     int rows=4+8*(int)fineNodes[0];
     assert(fineNodes[2]>rows+12&&fineNodes[rows+3]>0);
     fineNodes[rows+3]=0;
     in[558]=0;setup();
     assert(!memcmp(paired,renderBatch(w,h,0,h,0,n),sizeof paired));
   }
   frames++;
 }
 assert(feof(stdin)&&frames>0);
 if(check)assert(frames==3);
 if(capture)assert(!fclose(capture));
}
