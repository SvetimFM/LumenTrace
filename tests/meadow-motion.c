// A ray and its target deform together. A change of wind phase must not
// select another strip. Compare position, rest chart and motion at contact.
#include <assert.h>
#include <stdio.h>
#define main render_main
#include "../optics/render.c"
#undef main
int main(void){
 int count=0,mismatch=0,matched=0,occupied[1024]={0};
 float peak=0;
 for(int i=1;i<=24576;i++){
   float phase=hsh(i*59u)*6.28f;
   float w=2.45f*hsh(i*937u),t=i*.000217f,dt=(i&1?-1:1)*(.001f+hsh(i*3491u)*.23f);
   V p=v(2*hsh(i*31u)-1,.158f,2*hsh(i*67u)-1);
   V d=norm(v(cosf(phase),-.1f-hsh(i*73u),sinf(phase)));
   float a=grassShear(t,w),b=grassShear(t-dt,w);
   V shear=v(a-b,0,-.39f*(a-b));
   TurfHit h=grassQuery(p,d,-4,-4,0,0,4,4,65535,0,0,15671,.87f,a,2,0);
   if(h.t<0)continue;
   count++;
   V q=mad(p,shear,-p.y),r=mad(d,shear,-d.y);
   TurfHit f=grassQuery(q,r,-4,-4,0,0,4,4,65535,0,0,15671,.87f,b,2,0);
   occupied[h.token&1023u]++;
   if(f.t<0||h.token!=f.token){mismatch++;continue;}
   V point=mad(p,d,h.t);
   V previous=mad(point,shear,-point.y);
   V delta=sub(previous,mad(q,r,f.t));
   float error=sqrtf(dot(delta,delta));
   peak=hi(peak,error);
   if(error<=.000005&&fabsf(f.uv.x-h.uv.x)<.002)matched++;
 }
 int tags=0;
 for(int i=0;i<1024;i++)tags+=occupied[i]>0;
 printf("%d contacts, %d mismatched blades, %d valid chart samples, peak %.5f um, %d active tags\n",count,mismatch,matched,peak*1e6,tags);
 assert(count>5000&&mismatch==0&&matched>count*.999&&tags>850&&peak<.000035);
}
