"""Count work on real scene-frame packets with the production optical code.

python3 tests/reference/water-profile.py [case ...]
Instrumentation is inserted into a temporary copy of the generated C header.
"""
from pathlib import Path
import os
import subprocess
import sys
import tempfile

src=Path('optics')
code=(src/'water.h').read_text()
for marker,count in [
    (' for(int j=first;j<groups;j++){','++stats.quads;'),
    (' float envelope=in[waterIndex+1914u];','++stats.rays;'),
    (' if(simple){','++stats.simple;'),
    (' for(int i=0;i<512;i++){','++stats.steps;stats.max=i+1>stats.max?i+1:stats.max;'),
    ('     if(strideT>0.f){','++stats.stride;'),
    (' if(fabsf(x)+fabsf(z)>8.f){','++stats.remote;'),
    (' if(fabsf(ix)+fabsf(iz)>255.f){','++stats.far;'),
]:
    if code.count(marker)!=1:raise ValueError(marker)
    code=code.replace(marker,marker+count)
with tempfile.TemporaryDirectory() as tmp:
    local=Path(tmp)
    (local/'water.h').write_text(code)
    (local/'render.c').write_bytes((src/'render.c').read_bytes())
    (local/'profile.c').write_text(r"""
#include <stdio.h>
#include <stdlib.h>
#include <assert.h>
#include <time.h>
typedef struct {int quads,rays,simple,steps,max,stride,remote,far;} Stats;
static Stats stats;
#define main render_main
#include "render.c"
#undef main
static void readPart(void *p,size_t length){
 unsigned int count;
 assert(fread(&count,4,1,stdin)==1&&count<=length);
 assert(fread(p,1,count,stdin)==count);
}
#define READ(x) readPart(x,sizeof(x))
int main(void){
 const int w=224,h=126;
 READ(signs);
 puts("name       q    CPU_ms    mean    rays  simple   steps    max stride  quads  >8m%  >255m%");
 char name[24];
 while(fread(name,1,sizeof name,stdin)==sizeof name){
   READ(in);READ(city);READ(moving);
   setup();
   for(int q=0;q<2;q++){
     stats=(Stats){0};
     clock_t start=clock();
     render(w,h,0,h,0,q);
     double ms=1000.*(clock()-start)/CLOCKS_PER_SEC;
     double sum=0,rays=w*h;
     for(int j=0;j<3*w*h;j++){assert(isfinite(out[j]));sum+=out[j];}
     printf("%-10s %d %9.2f %7.4f %7.2f %7.1f %7.2f %6d %6.2f %6.1f %5.1f %6.1f\n",
      name,q,ms,sum/(3*rays),stats.rays/rays,stats.simple*100./(stats.rays+1),stats.steps/rays,stats.max,
      stats.stride/rays,stats.quads/rays,100.*stats.remote/(stats.quads+1),100.*stats.far/(stats.quads+1));
   }
 }
 assert(feof(stdin));
}
""")
    program=local/'profile'
    subprocess.run([os.environ.get('CC','cc'),'-I',src,'-O3','-ffast-math',
                    local/'profile.c','-lm','-o',program],check=True)
    poses=sys.argv[1:] or ['sun','pool','droplet','lagoon','glass','silk','rings','sea','estuary','alpine','seattle','boardwalk','pier']
    cmd=['node','tests/reference/environment.mjs','dist',tmp,'224','1',*poses]
    data=subprocess.check_output(cmd,env=dict(os.environ,PACKETS='1'))
    subprocess.run([program],input=data,check=True)
