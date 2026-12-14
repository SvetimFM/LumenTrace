import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import {brief} from '../dist/daily.js'
import {handleDaily} from '../server/daily.js'
const sqlite=new DatabaseSync(':memory:')
sqlite.exec(readFileSync('server/initial.sql','utf8'))
const db={prepare(q){return {bind(...args){
 const p=sqlite.prepare(q),v=args.map(x=>x instanceof ArrayBuffer?new Uint8Array(x):x)
 return {async run(){return {meta:p.run(...v)}},async first(){return p.get(...v)||null},async all(){return {results:p.all(...v)}}}
}}}}
const origin='https://example.org',day='2026-12-13',time=Date.parse(day+'T23:59Z')
const a=readFileSync('dist/cards/orbit.jpg'),b=readFileSync('tests/thumbnail.jpg')
const head=Buffer.alloc(4);head.writeUInt32BE(a.length)
const body=Buffer.concat([head,a,b])
const settings='?settings=58,2,0.008,100'
function run(method='GET',path='',user=null,data=null,now=time,site=origin){
 return handleDaily(new Request(origin+'/api/daily'+path,{method,headers:{origin:site,'x-lumen-day':day,'content-type':'application/octet-stream'},body:data}),db,user,'/signin',now)
}
const prompts=new Set()
for(let i=0;i<120;i++){
 const date=new Date(time+i*86400000).toISOString().slice(0,10),rule=brief(date)
 assert.deepEqual(rule,brief(date))
 prompts.add(rule.field??rule.city)
 assert.ok(rule.seed&&rule.seed<15000000)
}
assert.equal(prompts.size,11)
const author='private-test'
assert.equal((await run('POST',settings,null,body)).status,401)
assert.equal((await run('POST',settings,author,body,time,'https://elsewhere.test')).status,403)
assert.equal((await run('POST',settings,author,body,time+90000)).status,403)
assert.equal((await run('POST',settings,author,new Uint8Array([4,3]))).status,400)
const res=await Promise.all([run('POST',settings,author,body),run('POST',settings,author,body)])
assert.deepEqual(res.map(r=>r.status).sort(),[201,409])
const meta=await (await run('GET','',author)).json(),id=meta.entry.id
assert.equal(meta.frames.length,1)
assert(!JSON.stringify(meta).includes(author))
assert.equal((await (await run()).json()).entry,null)
assert.equal((await run('GET','?id='+id)).headers.get('content-type'),'image/jpeg')
assert.equal((await run('DELETE','?id='+id,'else')).status,404)
assert.equal((await run('DELETE','?id='+id,author)).status,200)
assert.equal((await run('POST',settings,author,body)).status,409)
assert.equal((await run('GET','?id='+id)).status,404)
assert.equal((await (await run()).json()).frames.length,0)
sqlite.close()
console.log('Daily rotation, origin, midnight, anonymous access, duplicate race, removal and re-entry checks passed.')
