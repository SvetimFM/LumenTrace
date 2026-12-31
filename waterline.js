// The same waterplane supports a disturbance from below and a
// passenger from above. Breadth at v along the keel is B·b(v/L).
export const taper=.68
// Integrals of b(v), v² b(v) and b(v)³ on [0,1], for b=1-taper v⁴.
export const area=1-taper/5,forward=1/3-taper/7,side=1-3*taper/5+taper*taper/3-taper**3/13

// Integrate u over one side of the waterplane for the volume
// transferred per radian of roll. Keep its lateral centroid and
// longitudinal variance for the pair of wave sources on each side.
const forms=new WeakMap()
export function waterline(row){
 let f=forms.get(row)
 if(f)return f
 const L=.46*row.long,B=.35*row.wide,A=4*B*L
 const xx=A*B*B*side/3,zz=A*L*L*forward
 const q=1-2*taper/5+taper*taper/9,transfer=L*B*B*q
 const u=xx/(2*transfer),v=L*Math.sqrt((1/3-2*taper/7+taper*taper/11)/q)
 forms.set(row,f={L,B,area:A*area,xx,zz,transfer,u,v})
 return f
}
