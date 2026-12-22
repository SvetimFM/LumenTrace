// Verification in part coordinates. Different cuts cannot be copies.
// Mean exposure must be stable after a 40x change of ray footprint.
#include <assert.h>
#include <stdio.h>
#define main render_main
#include "../optics/render.c"
#undef main
int main(void){
  double fine=0,coarse=0,distinct=0,along=0,across=0;
  int n=0;
  for(int i=0;i<32;i++)for(int j=0;j<16384;j++){
    float seed=1+hash(i)%16000000;
    float a=2*hsh(j*311u)-1,b=.194f*(hsh(j*1327u)-.5f);
    V value=sawnBoard(a,b,.012f,seed,.00017f);
    assert(value.x>0&&value.x<1.65f&&fabsf(value.y)<.22f&&fabsf(value.z)<.26f);
    fine+=value.x;
    coarse+=sawnBoard(a,b,.012f,seed,.0068f).x;
    distinct+=fabsf(value.x-sawnBoard(a,b,.012f,seed+1531,.00017f).x);
    along+=fabsf(value.x-sawnBoard(a+.0015f,b,.012f,seed,.00017f).x);
    across+=fabsf(value.x-sawnBoard(a,b+.0015f,.012f,seed,.00017f).x);
    n++;
  }
  printf("%d wood points, fine %.5f coarse %.5f, between boards %.5f, along %.5f across %.5f\n",n,fine/n,coarse/n,distinct/n,along/n,across/n);
  assert(fabs(fine/coarse-1)<.035&&distinct/n>.08&&across>1.5*along);
}
