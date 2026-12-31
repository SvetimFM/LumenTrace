// An ideal fountain on a level plane. The pressure head H sets the
// launch speed sqrt(2gH) and the round trip sqrt(8H/g). The valve
// interval is measured backwards from now, in the source clock.
// When the valve closes both ends of the interval keep moving.
const {min,max,PI,sqrt,round}=Math
export const gravity=9.81,flightTime=rise=>sqrt(8*rise/gravity)
export const slotRadius=.565,spoutReach=3.2
export function discharge(rise,time,ago){
 const flight=flightTime(rise)
 const young=min(flight,ago),old=min(flight,time+ago)
 const fallen=min(time,max(0,time+ago-flight)),drained=max(0,ago-flight)
 return {flight,young,old,fallen,drained}
}
// Eight floating point words per plume. The other plumes put opacity
// here. A jet stores the two endpoints as a pair of 12-bit fractions
// (about 0.30 ms for a 1.8 m fountain). See jetDepth.
export function valveWord(p){
 return round(p.young/p.flight*4095)+4096*round(p.old/p.flight*4095)
}
export function jetKey(r){
 if(r.does?.spout)return 192+((r.turn[0]%(2*PI))+2*PI)%(2*PI)
 return (r.what==='fountain:jet'?64:r.what==='fountain:geyser'?128:0)+r.id*7.31%64
}
