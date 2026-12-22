"""Count work on real scene-frame packets with the production optical code.

python3 tests/reference/meadow-profile.py [case ...]
Instrumentation is inserted into a temporary copy of the generated C header.
"""
from pathlib import Path
import os
import subprocess
import sys
import tempfile

src=Path('optics')
code=(src/'meadow.h').read_text()
for marker,count in [
    (' TurfHit hit=', 'rays'), (' int full=', 'hits'),
    (' float axis=(float)(row)*pitch;', 'slabs'),
    ('     int i=row;', 'cells'), ('     uint32_t X=', 'occupied'),
    (' float twist=(float)(id>>24u)', 'tufts'),
    (' uint32_t rand=', 'blades'),
    (' float chord=', 'roots'), (' float rib=', 'visible'),
    (' float path=', 'trans'),
]:
    if marker not in code:raise ValueError(marker)
    code=code.replace(marker,'stats.'+count+'++;'+marker,1)
with tempfile.TemporaryDirectory() as tmp:
    local=Path(tmp)
    (local/'meadow.h').write_text(code)
    district=(src/'street.h').read_text()
    enter=' RAY_COUNT(queries);'
    finish=' *hit=(SurfaceHit){t,type,q,n,l};if(any==1)return 1;'
    prefix='   }else if(type==9&&q[10]==129){'
    suffix='     if(blade.t<0)continue;\n     t=blade.t;n=blade.n;l=blade.uv;'
    assert all(district.count(k)==1 for k in [enter,finish,prefix,suffix])
    (local/'street.h').write_text(district.replace(enter,enter+"""
 int kind=any!=1?0:lamp?2:1;
 int start=stats.tufts;
 if(B==city)kinds[kind].visits++;
""").replace(finish,"""
   if(any==1&&B==city){
     if(type==9&&q[10]==129)kinds[kind].occluded++;
     else {kinds[kind].opaque++;kinds[kind].waste+=stats.tufts-start;}
   }
"""+finish).replace(prefix,prefix+'\n     int before=stats.tufts;')
       .replace(suffix,'     kinds[kind].tufts+=stats.tufts-before;\n'+suffix))
    film=(src/'render.c').read_text()
    before='    V rgb=spectral?spectralPhoto('
    after='    if(extra&&primaryTag){'
    assert film.count(before)==film.count(after)==1
    (local/'render.c').write_text(film.replace(before,'    Stats previous=stats;\n'+before)
        .replace(after,'    effort(i,previous);\n'+after))
    (local/'profile.c').write_text(r"""
#include <stdio.h>
#include <stdlib.h>
#include <assert.h>
#include <time.h>
typedef struct {int rays,hits,slabs,cells,occupied,tufts,blades,roots,visible,trans;} Stats;
static Stats stats,pixelWork[224*126];
typedef struct {int visits,tufts,occluded,opaque,waste;} Paths;
static Paths kinds[3];
static void effort(int i,Stats old){
 pixelWork[i]=(Stats){.hits=stats.hits-old.hits,.slabs=stats.slabs-old.slabs,.cells=stats.cells-old.cells,
   .tufts=stats.tufts-old.tufts,.roots=stats.roots-old.roots};
}
// Estimate a lower bound on divergent work for 8x4 neighbouring pixels.
// This uses CPU pixels and one path per lane. The adapter timing remains
// the performance measurement.
static void packets(int w,int h){
 double s[5]={0},u[5]={0};
 int peak[5]={0};
 for(int y=0;y<h;y+=4)for(int x=0;x<w;x+=8){
   int m[5]={0},count=0;
   for(int row=y;row<y+4&&row<h;row++)for(int i=x;i<x+8&&i<w;i++){
     Stats v=pixelWork[row*w+i];
     const int a[]={v.hits,v.slabs,v.cells,v.tufts,v.roots};
     for(int k=0;k<5;k++){
       if(a[k]>m[k])m[k]=a[k];
       s[k]+=a[k];
     }
     count++;
   }
   for(int k=0;k<5;k++){
     u[k]+=count*m[k];
     if(m[k]>peak[k])peak[k]=m[k];
   }
 }
 const char *names[]={"hits","slabs","cells","tufts","roots"};
 printf("    8x4 grouped mean, peak and utilization");
 for(int i=0;i<5;i++)printf(" %s %.1f/%d/%.1f%%",names[i],u[i]/(w*h),peak[i],100*s[i]/(u[i]?u[i]:1));
 printf("\n");
}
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
 int failed=0;
 const int w=224,h=126;
 READ(signs);
 puts("name       q   CPU_ms    mean   query  hits  rows cells occ. tufts blades roots   hits  trans");
 char name[24];
 while(fread(name,1,sizeof name,stdin)==sizeof name){
   READ(in);READ(city);READ(moving);
   setup();
   for(int q=0;q<2;q++){
     stats=(Stats){0};
     for(int i=0;i<3;i++)kinds[i]=(Paths){0};
     clock_t start=clock();
     render(w,h,0,h,0,q);
     double ms=1000.*(clock()-start)/CLOCKS_PER_SEC;
     double sum=0,rays=w*h;
     for(int j=0;j<3*w*h;j++){assert(isfinite(out[j]));sum+=out[j];}
     printf("%-10s %d %8.2f %7.4f %6.2f %5.2f %5.1f %5.1f %4.1f %4.1f %6.1f %5.1f %6.2f %6.2f\n",
      name,q,ms,sum/(3*rays),stats.rays/rays,stats.hits/rays,stats.slabs/rays,stats.cells/rays,
      stats.occupied/rays,stats.tufts/rays,stats.blades/rays,stats.roots/rays,stats.visible/rays,stats.trans/rays);
     packets(w,h);
     // With late vegetation, no shadow ray should spend time building
     // grass, then be occluded by opaque static geometry.
     if(getenv("LATE_GRASS")&&(kinds[2].waste||kinds[1].waste))failed=1;
     const char *paths[]={"closest","solar","lamp"};
     for(int k=0;k<3;k++){
       Paths b=kinds[k];
       printf("    %-7s %.3f visits, %.1f tufts, %.3f in grass, %.3f opaque, %.1f wasted tufts per pixel\n",
         paths[k],b.visits/rays,b.tufts/rays,b.occluded/rays,b.opaque/rays,b.waste/rays);
     }
   }
 }
 assert(feof(stdin));
 return failed;
}
""")
    program=local/'profile'
    subprocess.run([os.environ.get('CC','cc'),'-I',src,'-O3','-ffast-math',
                    local/'profile.c','-lm','-o',program],check=True)
    poses=sys.argv[1:] or ['boardwalk','plaza','bank','flowerpath','grasses','ankle','meadow']
    cmd=['node','tests/reference/environment.mjs','dist',tmp,'224','1',*poses]
    data=subprocess.check_output(cmd,env=dict(os.environ,PACKETS='1'))
    subprocess.run([program],input=data,check=True)
