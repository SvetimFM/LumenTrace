// What somebody wants who writes that they would like to get in, drive or fly.
//   wished('take me to Rialto')   {to:'Rialto'}
//   wished('drive a taxi')        {tile:'taxi',drive:true}
//   wished('fly like a bird')     {craft:'gull'}
//   wished('walk me to Rialto')   {to:'Rialto',foot:true}
//   wished('get out')             {out:true}
// null if it is about something else: then nobody here answers.
const crafts={
 drone:/\b(drone|quadcopter)\b/,
 stratos:/\b(edge of space|stratosphere|near space)\b/,
 balloon:/\bballoon\b/,
 glider:/\b(glider|sail ?plane|gliding)\b/,
 plane:/\b((aero|air|small )?plane|cessna|aircraft)\b/,
 gull:/\b(gull|seagull|like a bird|as a bird)\b/
}
const tiles={
 taxi:/\b(taxi|cab)\b/,
 tram:/\b(tram|streetcar|trolley)\b/,
 bus:/\b(bus|coach)\b/,
 gondola:/\bgondola\b/,
 boat:/\b(boat|vaporetto|ferry)\b/,
 bicycle:/\b(bicycle|bike|cycle|cycling)\b/,
 scooter:/\b(scooter|motorbike|motorcycle|moped)\b/,
 truck:/\b(truck|lorry|van)\b/,
 car:/\b(car|auto|automobile)\b/
}
const first=(table,text)=>Object.keys(table).find(k=>table[k].test(text))
export function wished(text){
 const said=String(text??'').replace(/[.!?\s]+$/,'').replace(/^\s*(please|can you|could you|i want to|i would like to|i'd like to|let me|let us|let's)\s+/i,'').replace(/\s+please$/i,'').trim(),t=said.toLowerCase()
 if(/^(get|let me|climb|step) (out|off|down)\b|^(stop|leave) (the )?(ride|car|taxi|cab|bus|tram|boat|gondola|flight|driving|flying)\b|^land$/.test(t))return {out:true}
 const goes=/\b(drive|driving|ride|riding|get in|get into|get on|hop|board|sit in|take|taxi|cab|sail|steer|pedal)\b/.test(t),flies=/\b(fly|flying|flight|soar|glide|take off|pilot|float|go up|rise|ride|take|get in|go)\b/.test(t)
 const craft=flies?first(crafts,t):null
 // A gondola is no aircraft, and a plane tree is no plane.
 if(craft&&!/\bplane tree/.test(t))return {craft}
 if(/^(fly|take off|i can fly|fly away)$/.test(t))return {craft:'gull'}
 if(/^(sail|sail away|go sailing|go for a sail)$/.test(t))return {tile:'boat',drive:false}
 // The place keeps its capitals. A means of transport may stand before or after it.
 const to=said.match(/^(?:take|bring|drive|ride|get|carry) (?:me|us) (?:by \S+ )?to (.+)$/i)??said.match(/^(?:take |get |call |hail )?(?:a |the )?(?:taxi|cab) to (.+)$/i)??said.match(/^(?:drive|ride) (?:by \S+ )?to (.+)$/i)
 const foot=said.match(/^(?:walk|guide|lead) (?:me|us) to (.+)$/i)??said.match(/^show (?:me|us) the way to (.+)$/i)
 // In a town of canals the taxi is a boat.
 const water=said.match(/^(?:take |get |call |hail )?(?:a |the )?(water taxi|boat|gondola) to (.+)$/i)??said.match(/^(?:take|bring|carry) (?:me|us) by (water taxi|boat|gondola) to (.+)$/i)
 const by=said.match(/^(?:take|bring|carry|sail|row) (?:me |us )?to (.+) (?:by|in|on) (?:a |the )?(water taxi|boat|gondola)$/i)??(/^(sail|row) /i.test(said)&&said.match(/^(?:sail|row) (?:me |us )?to (.+)$/i))
 if(water||by)return {to:(water?.[2]??by[1]).replace(/^the (?=[a-z])/i,''),tile:/gondola/i.test(water?.[1]??by[2]??'')||/^row /i.test(said)?'gondola':'boat'}
 if(foot)return {to:foot[1].replace(/^the (?=[a-z])/i,''),foot:true}
 const cab=/^(?:take |get |call |hail )?(?:a |the )?(?:taxi|cab) to /i.test(said)
 if(to)return {...cab&&{tile:'taxi'},to:to[1].replace(/ (?:by|in|with) (?:a |the )?(?:taxi|cab|car)$/i,'').replace(/^the (?=[a-z])/i,'')}
 if(!goes)return null
 const tile=first(tiles,t),drive=/\b(drive|driving|steer|pedal|take the wheel)\b|^(ride|cycle) (a |the )?(bike|bicycle|scooter|motorbike)/.test(t)
 if(tile)return {tile,drive}
 return /^(drive|get in|ride along|ride|drive around|go for a (drive|ride))$/.test(t)?{drive:/drive/.test(t)}:null
}
