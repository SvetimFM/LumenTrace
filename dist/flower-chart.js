// Each static stem piece retains its material seed in words 12 and 13.
// Store the blade roll and twist in the spare bits of its profile word.
// The integer part is 2 (leaf) or 3 (petal). Eleven fractional bits
// select the projected normal and the remaining bits the twist.
export function sheetCode(kind,roll,twist){
 const index=1024+Math.max(-1023,Math.min(1023,Math.round(roll*1024)))
 return Math.fround(kind+(index+.002+.996*twist)/2048)
}
export const sheetRoll=code=>(Math.floor((code%1)*2048)-1024)/1024
