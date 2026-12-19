// Surface wetness and haze remain independent base values. Evaluate the
// weather at absolute scene time so scrubbing, Play and exposures agree.
export const skies=['Off','Mist','Rain','Snow','Showers']
export function conditions(s){
 const mode=s.forecast??0,level=s.weatherStrength??.8
 const base={wet:s.rain,haze:s.weather,fall:0,drift:0,offset:0}
 if(!mode||!level||s.type!==6||s.overlook||s.field&&!['quay','estuary'].includes(s.field))return base
 const t=s.time||0,phase=(s.seed%997)*.0063
 const front=time=>.5+.32*Math.sin(time*.21+phase)+.18*Math.sin(time*.59+2*phase)
 const amount=level*(mode===4?front(t):1)
 const snow=mode===3
 const wet=mode===1||snow?0:mode===4?level*(.31+.39*front(t)+.3*front(t-6)):amount
 const speed=(s.wind||0)*(snow?.42:1.25)
 // Integrate the gust instead of multiplying instantaneous speed by time.
 const drift=speed*(1+.23*Math.sin(.81*t+phase))
 const offset=speed*(t+.23*(Math.cos(phase)-Math.cos(.81*t+phase))/.81)
 return {wet:Math.max(s.rain,wet),haze:s.weather+(1-s.weather)*amount*(mode===1?1:snow?.72:.57),
   fall:mode===1?0:snow?-amount:amount,drift,offset}
}
