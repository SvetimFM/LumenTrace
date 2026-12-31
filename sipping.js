// The arm and the voice share one drink cycle. Keep a margin on
// either side of rim contact, including consonants before the vowel.
export const every=11,busy=.35
export function afterSip(a,start,end){
 if(a.act!=='drinking')return start
 const n=Math.floor(start/every+a.seed*7.3)
 const raise=(n-a.seed*7.3)*every
 for(const t of [raise,raise+every]){
   const low=t+.25*every*busy,high=t+.75*every*busy
   if(start<high&&end>low)return high
 }
 return start
}
