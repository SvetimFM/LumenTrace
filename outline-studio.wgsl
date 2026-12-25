// The outlines and the coat of a studio. This file goes behind studio.wgsl and
// outline.wgsl, and asks the same functions as the rays do.
@fragment fn backdrop(@builtin(position) at:vec4f)->@location(0) vec2f{
 openEye(at.xy,placeOf(at.xy));let d=screenRay(placeOf(at.xy));let p=screenEye();
 let h=bodies(p,d,-1);let panel=panelDistance(p,d,h.t);
 if(panel>0.){return vec2f(panel,studioName(-5));}
 // The waves are low: seen from above, the calm level will do.
 let t=select(-1.,(u[8]-p.y)/d.y,d.y<-1.e-5&&p.y>u[8]);
 if(t>.00008&&t<h.t){return vec2f(t,studioName(-1));}
 return vec2f(select(h.t,0.,h.id== -2),studioName(h.id));
}
@fragment fn paintPoint(@builtin(position) at:vec4f)->Coat{
 let place=coatPlace(at.xy);openEye(at.xy,place);let d=screenRay(place);let p=screenEye();
 let q=paint(p,d,firstHit(p,d));
 return coated(q.light,q.state,place,q.name);
}
