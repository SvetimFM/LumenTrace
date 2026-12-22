// A synthetic receiver replaces the whole district, including its
// plantings. Preserve just the actual wet attachment and its optics.
export function benchPane(frame){
 const {geometry,params}=frame
 if(!params[1084])return frame
 const detail=geometry.detail.subarray(params[342])
 params[342]=0
 params.fill(0,1084,1092)
 return {...frame,geometry:{source:geometry.source,window:geometry.window,
   planet:geometry.planet,detail,vertices:new Float32Array(4)}}
}
// Fixed two-leaf district. A reflective fixture in front of the pane
// sends light back toward a red emitter behind the entrance pupil.
export function returnFixture(frame,bounces){
 const {geometry,params}=benchPane(frame)
 const source=new Float32Array([
   2,0,0,0,
   -1,1,.12,1, 1,3,.22,20,
   -1,1,-.5,2, 1,3,-.4,36,
   0,2,.17,7, 1,1,.05,1, 0,0,95,0, 0,0,0,0,
   0,2,-.45,13, 1,1,.05,1, 0,0,1,0, 0,0,0,0
 ])
 params.set([0,2,0,1,0,1,0],334)
 params[53]=0
 params[1032]=bounces
 return {geometry:{...geometry,source},dynamic:new Float32Array(4),params}
}

// Two outbound interfaces, one fixture reflection, two inbound interfaces.
// At three bounces, only shorter paths (including front reflection) fit.
export function redMean(film){
 return film.reduce((a,x,i)=>a+(i%3?0:x),0)*3/(film.length*4)
}
