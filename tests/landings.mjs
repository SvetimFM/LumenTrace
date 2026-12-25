// Stairs with landings: a map gives them layers, so that everybody knows which lies above which.
// They are as high as the bridge that they lead to, not a storey for every layer.
import assert from 'node:assert/strict'
import {raise} from '../dist/decks.js'
const near=(a,b,by,what)=>assert(Math.abs(a-b)<=by,`${what}: ${a} is not ${b}`)
// The stairs at the end of London Bridge: the footway of the bridge above a street, a link from its
// middle, two landings and three flights down to the quay.
const deck=(layer,...line)=>({line,foot:true,bridge:true,layer}),flight=(...line)=>({line,foot:true,steps:true})
const stairs=()=>({bridge:deck(1,0,-90,0,90),street:{line:[-50,50,50,50],wheels:true,layer:0},quay:{line:[14,-6,40,-30],foot:true,layer:0},
 link:deck(4,0,0,12,2),upper:deck(3,8,7,10,9),lower:deck(2,14,8,15,6),a:flight(12,2,10,9),b:flight(8,7,14,8),c:flight(15,6,14,-6)})
{
 const w=stairs();raise(Object.values(w))
 near(w.bridge.top,5.4,1e-9,'the bridge');near(w.link.top,5.4,.05,'the link lies on the bridge')
 assert(w.upper.top<w.link.top-.5&&w.lower.top<w.upper.top-.5&&w.lower.top>.5,`landings at ${w.lower.top} and ${w.upper.top}`)
 // Every flight begins and ends where its landings are.
 near(w.a.up[0],w.link.up[1],1e-6,'top of the first flight');near(w.a.up[1],w.upper.up[1],1e-6,'its foot')
 near(w.c.up[0],w.lower.up[1],1e-6,'top of the last flight');assert.equal(w.c.up[1],0)
 // As steep as each other: the height goes by the length of the steps.
 const rise=(f,l)=>Math.abs(f.up[0]-f.up[1])/l;near(rise(w.a,Math.hypot(2,7)),rise(w.c,Math.hypot(1,12)),.02,'the slope of the flights')
}
// Stairs to a platform that nobody has mapped: half a storey for each landing.
{
 const w=stairs();delete w.bridge;delete w.link;delete w.a;raise(Object.values(w))
 near(w.lower.top,2.7,1e-9,'the first landing');near(w.upper.top,5.4,1e-9,'the second')
}
// Flights that end in the middle of a bridge reach it, and a bridge over a street stays one.
{
 const w={bridge:deck(1,0,-90,0,90),street:{line:[-50,50,50,50],wheels:true,layer:0},quay:{line:[14,0,40,0],foot:true,layer:0},up:flight(14,0,0,0),
  high:deck(2,-60,-20,60,-20),low:{line:[-20,-60,-20,60],wheels:true,layer:0}}
 raise(Object.values(w));assert.deepEqual(w.up.up,[0,5.4]);near(w.high.top,10.8,1e-9,'a bridge over a bridge')
}
console.log('landings: stairs with landings end at their bridge')
