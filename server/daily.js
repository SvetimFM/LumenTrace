// One committed exposure per account/day. Never return a user identifier.
// Removing a photograph clears both binaries while retaining its unique slot.
const headers={'cache-control':'private, no-store','x-content-type-options':'nosniff'}
const json=(o,status=200)=>Response.json(o,{headers,status})
const fail=(message,status)=>json({message},status)
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
const toDay=t=>new Date(t).toISOString().slice(0,10)
async function dailyID(day,user){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('lumen-daily/'+day+'/'+user))
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
}
// Accept only a bounded baseline JPEG like those produced by a canvas.
// Skip ancillary metadata, require one frame, one scan and an exact end marker.
export function cleanJPEG(b,longEdge){
 const len=b.length
 if(len<100||b[0]!==255||b[1]!==216||b[len-2]!==255||b[len-1]!==217)throw Error('JPEG required')
 let i=2,size=0,scan=false
 const chunks=[b.subarray(0,2)]
 while(i<len-2){
   if(b[i]!==255)throw Error('Invalid marker')
   const tag=b[i+1],end=i+2+b[i+2]*256+b[i+3]
   if(!Number.isInteger(end)||end<=i+3||end>len-2)throw Error('Invalid segment')
   if(tag===192){
     const w=b[i+7]*256+b[i+8],h=b[i+5]*256+b[i+6]
     if(size||b[i+4]!==8||end-i!==19||b[i+9]!==3||Math.min(w,h)<8||Math.max(w,h)>longEdge)throw Error('Invalid frame')
     size=w*h
   }
   if(tag===218){
     if(!size)throw Error('No frame')
     for(let p=end;p<len-2;p++)if(b[p]===255&&b[p+1]!==0&&(b[p+1]<208||b[p+1]>215))throw Error('Invalid scan')
     chunks.push(b.subarray(i));scan=true;break
   }
   if([192,196,219,221].includes(tag))chunks.push(b.subarray(i,end))
   else if((tag<224||tag>239)&&tag!==254)throw Error('Unsupported segment')
   i=end
 }
 if(!scan)throw Error('No pixels')
 const result=new Uint8Array(chunks.reduce((a,b)=>a+b.length,0));i=0
 for(const chunk of chunks){result.set(chunk,i);i+=chunk.length}
 return result.buffer
}
async function readBody(request){
 const reader=request.body.getReader(),cap=747520
 let n=0;const buf=new Uint8Array(cap)
 for(;;){
   const {value,done}=await reader.read()
   if(done)break
   if(n+value.length>cap){await reader.cancel();throw Error('Too large')}
   buf.set(value,n);n+=value.length
 }
 const head=new DataView(buf.buffer),cut=head.getUint32(0)
 if(cut<100||cut>675840||n-4-cut>71680)throw Error('Invalid sizes')
 return [cleanJPEG(buf.subarray(4,4+cut),1440),cleanJPEG(buf.subarray(4+cut,n),360)]
}
export async function handleDaily(request,db,user,signIn,now=Date.now()){
 const {searchParams:q,origin}=new URL(request.url),method=request.method,id=q.get('id')
 const day=toDay(now),author=user?await dailyID(day,user):null
 if(!db)return fail('The contact sheet is offline.',503)
 if(method==='GET'){
   if(id){
     if(!uuid.test(id))return fail('Unknown frame.',404)
     const col=q.has('small')?'thumb':'frame'
     const row=await db.prepare('SELECT '+col+' AS data FROM exposures WHERE id=?').bind(id).first()
     if(!row?.data)return fail('This photograph is no longer available.',404)
     return new Response(new Uint8Array(row.data),{headers:{...headers,'content-type':'image/jpeg','content-security-policy':"default-src 'none'; sandbox"}})
   }
   const entry=await db.prepare('SELECT id, frame IS NULL AS removed FROM exposures WHERE day=? AND author=?').bind(day,author||'').first()
   const offset=Math.min(100000,Math.max(0,parseInt(q.get('offset'),10)||0))
   const result=await db.prepare('SELECT id,settings FROM exposures WHERE day=? AND thumb IS NOT NULL ORDER BY time DESC,id LIMIT 25 OFFSET ?').bind(day,offset).all()
   return json({day,entry,signIn:user?null:signIn,more:result.results.length>24,frames:result.results.slice(0,24)})
 }
 if(!user)return fail('Sign in to submit.',401)
 if(request.headers.get('origin')!==origin||request.headers.get('x-lumen-day')!==day)return fail('Today’s session changed. Open today’s assignment again.',403)
 if(method==='DELETE'){
   if(!uuid.test(id||''))return fail('Unknown frame.',404)
   const r=await db.prepare('UPDATE exposures SET frame=NULL,thumb=NULL,settings=? WHERE id=? AND author=? AND day=?').bind('[]',id,author,day).run()
   return r.meta.changes?json({removed:true}):fail('Unknown frame.',404)
 }
 if(method!=='POST')return fail('Unsupported method.',405)
 if(request.headers.get('content-type')!=='application/octet-stream')return fail('Expected camera images.',415)
 const settings=(q.get('settings')||'').split(',').map(Number)
 if(settings.length!==4||!settings.every((n,i)=>Number.isFinite(n)&&n>0&&n<=[650,64,60,102400][i]))return fail('Invalid exposure settings.',400)
 let frame,thumb
 try{[frame,thumb]=await readBody(request)}catch{return fail('This image could not be processed. Try a smaller exposure.',400)}
 const key=crypto.randomUUID()
 const res=await db.prepare('INSERT INTO exposures (id,day,author,time,settings,frame,thumb) VALUES (?,?,?,?,?,?,?) ON CONFLICT(day,author) DO NOTHING').bind(key,day,author,now,JSON.stringify(settings),frame,thumb).run()
 return res.meta.changes?json({id:key},201):fail('Your exposure for today is already final.',409)
}
