// The rower's hands, the oarlock and the disturbed water all use one
// rigid lever. Local coordinates are metres to starboard, up, forward.
// Distance along the route sets the phase even while seeking or filming.
const {PI,cos,min,max,sqrt,floor}=Math
const length=4.1,inboard=.99,outboard=length-inboard
// From the tip towards the grip, a broad leaf then a linear taper.
// The silhouette, the loaded area and its first three moments use
// these same dimensions. Neglect the rounding of the tip.
const span=1.5,leaf=.64,breadth=.17,neck=.041
export const oarWood=`limb 0 -1.45 0 .025 1.55 .025 cloth >.32
 limb 0 -.001 0 .019 .087 .019 cloth2 @2
 rod 0 -.542 0 .0218 .007 .0218 cloth2 @2
 rod 0 -.569 0 .022 .007 .022 cloth2 @2
 rod 0 -1.02 0 .026 .152 .026 cloth2 @2
 rod 0 ${(span+leaf)/2-length} 0 .012 ${(span-leaf)/2} ${breadth/2} cloth2 >${1-neck/breadth}
 limb 0 ${leaf/2-length} 0 .011 ${leaf/2} ${breadth/2} cloth2
 limb 0 -2.982 0 .017 .307 .029 cloth >-.47 @2`

export function bladeArea(d,out={}){
 const e=max(0,d-leaf),a=breadth*d,r=(breadth-neck)/(span-leaf)*e*e
 // A rectangle minus the two triangular shoulders. All powers are
 // measured from the tip, so small immersions keep their precision.
 out.area=a-r/2
 out.first=a*d/2-r*(leaf/2+e/3)
 out.second=a*d*d/3-r*(leaf*leaf/2+2*leaf*e/3+e*e/4)
 out.third=a*d*d*d/4-r*(leaf**3/2+leaf*leaf*e+.75*leaf*e*e+e**3/5)
 return out
}
const ease=x=>.5-.5*cos(PI*min(1,max(0,x)))
export function stroke(row,way,out={}){
 const [u,y,v]=row.oar,t=way/2-floor(way/2)
 // A short drive followed by a longer recovery. The blade enters
 // before the push, then clears the surface for the return.
 const sweep=t<.42?-cos(PI*t/.42):cos(PI*(t-.42)/.58)
 const dipped=1-ease((t-.34)/.18)+ease((t-.86)/.14)
 const tip=.135-.68*dipped
 const dy=(tip-y)/outboard
 const dv=(v-row.crew[0][3]-.40-.255*sweep)/inboard
 const du=sqrt(max(0,1-dy*dy-dv*dv))
 out.du=du;out.dy=dy;out.dv=dv;out.sweep=sweep
 out.u=u-inboard*du;out.y=y-inboard*dy;out.v=v-inboard*dv
 out.tipU=u+outboard*du;out.tipV=v+outboard*dv;out.tipY=tip
 out.wet=min(span,max(0,tip/dy))
 bladeArea(out.wet,out)
 const centre=out.area?out.first/out.area:0
 out.centreU=out.tipU-centre*du
 out.centreV=out.tipV-centre*dv
 return out
}

// Endpoints carry the tip (x, tipY, z) and the unit shaft vector
// (axisX, dy, axisZ) transformed into the horizontal world frame.
// At distance s inboard from the tip, a material point moves by
// Δtip - s Δdirection. Project it across the face. A small share of
// the edgewise and entry speeds accounts for the finite thickness.
// The assumed pressure is quadratic in s. Four geometric moments
// then give its total and centre without slicing the blade into strips.
export function bladeLoad(a,b,dt,out={}){
 const area=(a.area+b.area)*.5
 out.work=out.centre=0
 if(!area||dt<=0)return out
 const u=a.axisX+b.axisX,v=a.axisZ+b.axisZ,n=1/max(.001,Math.hypot(u,v))
 const x=b.x-a.x,y=b.tipY-a.tipY,z=b.z-a.z
 const dx=a.axisX-b.axisX,dy=a.dy-b.dy,dz=a.axisZ-b.axisZ
 const m=(x*v-z*u)*n,k=(dx*v-dz*u)*n
 const p=.94*m*m+.06*(x*x+z*z)+.12*y*y
 const q=2*(.94*m*k+.06*(x*dx+z*dz)+.12*y*dy)
 const r=.94*k*k+.06*(dx*dx+dz*dz)+.12*dy*dy
 const first=(a.first+b.first)*.5,second=(a.second+b.second)*.5,third=(a.third+b.third)*.5
 const pressure=p*area+q*first+r*second
 if(pressure>0){
   out.centre=(p*first+q*second+r*third)/pressure
   // Use the RMS speed for the cubic work law. As on the hull,
   // ignore large speeds due to the quantisation of old positions.
   const speed=min(4,sqrt(pressure/area)/dt)
   out.work=area*speed**3*dt
 }
 return out
}
