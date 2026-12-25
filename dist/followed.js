// Whoever is followed leaves the round on which the solver walks everybody, and goes
// where their own day takes them (dist/somebody.js says where that is). This is the
// one place where the two meet: the cast of a street is the solver's, without the
// one who went their own way and with them where they are now.
let lead=null
// lead(s): {seed, x, z, ...} as dist/actors.js draws somebody, with `away` for
// whoever is indoors or beyond the map, or nothing.
export const leadBy=f=>{lead=f}
const kept={list:null,out:null,a:null,away:null}
export function castOf(s,list){
 const a=lead?.(s)
 if(!a)return list
 if(kept.list!==list||kept.a!==a||kept.away!==a.away){
   kept.list=list;kept.a=a;kept.away=a.away
   kept.out=list.filter(b=>b.seed!==a.seed||b.car)
   if(!a.away)kept.out.push(a)
 }
 return kept.out
}
// Whom the visitor has met, and what she does for them: until which second of the
// world she is spoken with, waves, and points at a place.
export const met={seed:NaN,talks:0,waves:0,until:0,points:null}
