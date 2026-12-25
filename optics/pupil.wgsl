// The point image of a real objective, in every optical pipeline and in C.
// Light from one point adds in intensity, so a film sample may stand at a
// random place of the Airy pattern instead of a blur pass afterwards.
// The pattern of a round pupil, first zero at x = 3.8317. Its core follows
// the Bessel fit 9.4.4 of Abramowitz and Stegun. The rings share one smooth
// tail with their mean energy, 2/(pi x) outside x, as in the light of a
// whole colour band. Dark rings would cost every picture a lot of noise.
fn airyPattern(x:f32)->f32{
 if(x<3.175){
   let t:f32=x*x/9.;
   let j:f32=1.+t*(-1.12499970+t*(.42187146+t*(-.07908578+t*(.00886638+t*(-.00063522+t*.00002218)))));
   return j*j;
 }
 return 1.27323954/(x*sq(x+.5277029));
}
// The direction of a turn from 0 to 1, within 4e-7 of cosine and sine. Every
// sample of a lens needs two of them.
fn unitTurn(turn:f32)->vec3f{
 let q:f32=floor(4.*turn+.5);
 let r:f32=6.2831853*(turn-.25*q);
 let z:f32=r*r;
 let s:f32=r*(1.-z*(.16666667-z*(.0083333333-z*.00019841270)));
 let c:f32=1.-z*(.5-z*(.041666667-z*(.0013888889-z*.000024801587)));
 let side:bool=q==1.||q==3.;
 let x:f32=select(c,s,side);
 let y:f32=select(s,c,side);
 return vec3f(select(x,-x,q==1.||q==2.),select(y,-y,q==2.||q==3.),0.);
}
// Green is drawn straight from the pattern: the inverse of its encircled
// energy, a rational fit in the core. Red and blue take the same place with
// the ratio of their own pattern as a weight, one on average. The weights
// stay at one while the blur is below a thousandth of the frame. Both e and
// turn run from 0 to 1.
struct Spot{x:f32,y:f32,band:vec3f}
fn airySpot(e:f32,turn:f32)->Spot{
 let t:f32=.99*e;
 var x:f32=.63661977/(1.-t)-.5277029;
 if(t<.8280662){x=sqrt(4.*t*(1.+t*(-1.5778273+t*(.3335537+t*.1804174)))/(1.+t*(-2.0881281+t*1.0751237)));}
 let k:f32=smoothstep(.0009,.002,u[1378]);
 let p:f32=1./airyPattern(x);
 let red:f32=.7632598*airyPattern(x*.8730159)*p;
 let blue:f32=1.4272525*airyPattern(x*1.1956522)*p;
 let way:vec3f=unitTurn(turn);
 return Spot(x*.26098036*way.x,x*.26098036*way.y,vec3f(1.+k*(red-1.),1.,1.+k*(blue-1.)));
}
