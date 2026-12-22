"""Attribute ray work and early stops on production packets.
node tests/reference/traversal.mjs 372 424 476 | python3 tests/reference/linked-profile.py
"""
from pathlib import Path
import os, subprocess, tempfile
src=Path('optics').resolve()
with tempfile.TemporaryDirectory() as tmp:
    folder=Path(tmp)
    def rewrite(path,replacements):
        body=path.read_text()
        for before,after in replacements:
            assert body.count(before)==1,before
            body=body.replace(before,after)
        (folder/path.name).write_text(body)

    rewrite(src/'render.c',[])
    rewrite(src/'subjects.h',[
        ('     SubjectLight lamp=subjectEmitter(','     profileLane=j<3?1+j:4;hits[profileDepth][profileLane]++;\n     SubjectLight lamp=subjectEmitter('),
        ('     V l=lamp.direction;', '     visible[profileDepth][profileLane]++;\n     V l=lamp.direction;'),
        ('       V gate=subjectVisibility(source,l,lamp.reach,limit-depth);','''       V gate=subjectVisibility(source,l,lamp.reach,limit-depth);
       if(vmax(gate)>0.)openBeam[profileDepth][profileLane]++;'''),
        ('   if(h.type<0)return finishPath(medium==-2?', '   hits[profileDepth][0]++;\n   if(h.type<0)return finishPath(medium==-2?'),
    ])
    rewrite(src/'transport.h',[('    Event e=segments==0','    profileDepth=depth>2?2:depth;profileLane=0;\n    Event e=segments==0')])
    rewrite(Path('tests/path-count.h'),[
      ('static Counts cost;', '''static int profileLane,profileDepth,hits[3][5],visible[3][5],openBeam[3][5];
static Counts regions[3][5];'''),
      ('++cost.which','++regions[profileDepth][profileLane].which'),
      ('"../optics/render.c"','"render.c"')])
    (folder/'linked.c').write_text(r"""
#include <time.h>
#include <stdlib.h>
#include <string.h>
#include "path-count.h"
int main(){
 READ(signs);READ(veinChart);READ(faceMap);
 uint32_t id=0;
 enum {w=128,h=72};
 double rays=w*h;
 int q=!!getenv("STILL");
 while(fread(&id,sizeof(id),1,stdin)==1){
   READ(in);READ(city);READ(moving);READ(fineNodes);READ(fineVertices);
   setup();memset(regions,0,sizeof regions);
   memset(hits,0,sizeof hits);memset(visible,0,sizeof visible);memset(openBeam,0,sizeof openBeam);
   clock_t start=clock();
   render(w,h,0,h,0,q);float *rgb=out;
   double ms=1.e3*(clock()-start)/CLOCKS_PER_SEC;
   double energy=0;
   for(int i=0;i<w*h*3;i++){assert(isfinite(rgb[i]));energy+=rgb[i];}
   printf("frame %u %.3f CPU ms, mean %.6f\n",id,ms,energy/(3*rays));
   const char *paths[]={"ray","sun","fill","edge","practical"};
   printf("bounce source    links clear  lit  roads actors mesh nodes  faces\n");
   for(int depth=0;depth<3;depth++)for(int lamp=0;lamp<5;lamp++){
      Counts a=regions[depth][lamp];
      printf("%d %-12s %4.2f %4.2f %4.2f %5.1f %5.1f %4.1f %5.1f %5.1f\n",
       depth,paths[lamp],hits[depth][lamp]/rays,visible[depth][lamp]/rays,openBeam[depth][lamp]/rays,
       a.fixedNodes/rays,a.actorNodes/rays,a.mesh/rays,a.meshNodes/rays,a.meshFaces/rays);
   }
   fflush(stdout);
 }
 return !feof(stdin);
}
""")
    binary=folder/'linked'
    subprocess.run([os.environ.get('CC','cc'),'-O3','-ffast-math','-I',src,folder/'linked.c','-lm','-o',binary],check=True)
    subprocess.run([binary],check=True)
