// The illustrative sections behind the Model switch. No other pipeline
// loads them: gpu.js puts this file in place of the stub in rays.wgsl.
// Treat the detector's thin section as a transfer at the current
// wavelength. Multiplying RGB before spectral reduction mixes bands.
fn probeResponse(p:vec3f,d:vec3f,medium:i32)->Event{
 let nm=u[1280]*1.e9;
 let nano=nanoBulk(nanoSurface(nm),i32(u[1283]));
 let entry=u[1327];
 let mounted=u[1324]==11.||u[1324]==1.;
 let band=1.-smoothstep(select(.6,.29,mounted)*entry,entry,nm);
 let structure=max(vec3f(.07),1.+(nano-vec3f(.28,.21,.13))*(band*1.42));
 let responseGain=max(0.,entry*select(1.,.25,mounted)/nm-1.);
 let density=.22+.59*nano.y+.28*nano.z;
 let path=max(1e-6,1.-450./nm);
 let trans=exp(-responseGain*density/(path*path));
 let extinction=structure*trans;
 return passSegment(nano*(u[1311]*.56*(1.-trans)),extinction,p,d,medium);
}
