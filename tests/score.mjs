// The composer in node: the samples that a visitor hears. What can be measured of music is
// measured: time, level, clicks, silence, and which notes sound together.
import assert from 'node:assert/strict'
import {compose,pulse,mix,loudness} from '../dist/score.js'
const RATE=48000,seconds=10
const moods=[
 {hour:22,rain:.8,people:.3,traffic:.3,altitude:3,lat:35.66,lon:139.70,season:'autumn'},
 {hour:10,people:.5,traffic:.4,water:0,altitude:2,lat:48.86,lon:2.34,season:'spring'},
 {hour:17,people:1,traffic:.8,water:1,altitude:90,lat:45.43,lon:12.33,season:'summer'}]
const shots=(p,parts=[.2,.4,.6,.75])=>parts.map(f=>p.beats[Math.round(f*p.beats.length)])
const peak=c=>c.reduce((m,x)=>{for(const v of x)m=Math.max(m,Math.abs(v));return m},0)
function judge(s,name,cuts){
 const [L,R]=s.channels
 assert.equal(L.length,Math.round(seconds*RATE))
 assert(s.channels.every(c=>c.every(Number.isFinite)),name)
 for(const cut of cuts)assert(s.beats.some(b=>Math.abs(b-cut)<.02),name+': no beat on the cut at '+cut)
 for(const cut of cuts)assert(s.chords.some(c=>Math.abs(c.time-cut)<.02),name+': no new chord on the cut at '+cut)
 assert(Math.abs(s.end-cuts.at(-1))<.02,name+': the last cut brings the last harmony')
 assert(peak(s.channels)<=10**(-2/20),name+' peak '+peak(s.channels))
 const level=loudness(s.channels);assert(level>-21.5&&level<-18.5,name+' '+level+' LUFS')
 // A click is a jump that its surroundings do not explain: compared with the slope of 5 ms.
 for(const c of s.channels)for(let k=240;k<c.length-480;k+=240){
  let e=0,top=0
  for(let i=k-240;i<k+480;i++){const d=c[i]-2*c[i-1]+(c[i-2]??0)||0;e+=d*d;if(i>=k&&i<k+240)top=Math.max(top,Math.abs(d))}
  assert(top<.012||top<13*Math.sqrt(e/720),name+' click at '+(k/RATE).toFixed(3)+': '+top)
 }
 for(const c of s.channels){
  assert(Math.abs(c[0])<1e-3&&c.subarray(-1400).every(v=>Math.abs(v)<1e-5),name+' begins and ends in silence')
  assert(c.subarray(0,RATE).some(v=>Math.abs(v)>.002),name+' is heard in the first second')
 }
 // Together on a beat: no semitones in one register, and nothing foreign in the last chord.
 const pitched=s.notes.filter(n=>n.voice!=='drum')
 for(const beat of s.chords.map(c=>c.time+.05)){
  const now=pitched.filter(n=>n.time<=beat&&n.time+n.length>beat+.3).map(n=>n.midi)
  for(const a of now)for(const b of now)assert(![1,13].includes(b-a),name+' semitone '+[a,b]+' at '+beat)
 }
 const last=pitched.filter(n=>n.time>=cuts.at(-1)-.13&&n.pan===.12).at(-1)
 assert(s.chords.at(-1).notes.some(m=>(m-last.midi)%12===0),name+' ends at home')
}
const t=process.cpuUsage().user
const made=moods.map((mood,i)=>{const p=pulse({seconds,seed:i,mood}),cuts=shots(p),s=compose({seconds,seed:i,mood,cuts});judge(s,'mood '+i,cuts);return s})
const spent=(process.cpuUsage().user-t)/1e6
// The same seed gives the same music, another seed another.
{const mood=moods[0],p=pulse({seconds,seed:0,mood}),cuts=shots(p),a=compose({seconds,seed:0,mood,cuts}),b=compose({seconds,seed:9,mood,cuts})
 for(const k of [0,1])assert(Buffer.from(a.channels[k].buffer).equals(Buffer.from(made[0].channels[k].buffer)))
 assert(!b.channels[0].every((v,i)=>v===a.channels[0][i]))
 assert.notDeepEqual(a.notes.map(n=>n.midi),b.notes.map(n=>n.midi))}
// The world decides: a bright crowd is faster than a night in the rain, by the notes as well.
assert(made[2].bpm>made[0].bpm+12&&made[2].notes.length>1.5*made[0].notes.length)
assert(made[2].notes.some(n=>n.voice==='drum')&&!made[0].notes.some(n=>n.voice==='drum'))
// Many films, composed only as far as the grid: every cut on the pulse has its beat, also
// after cuts that somebody placed by hand.
{const cuts=[1.93,4.41,7.77],s=compose({seconds,seed:4,mood:moods[1],cuts});judge(s,'free cuts',cuts)}
// Together with the world: music gives way to what is loud, and nothing is cut off.
{const music=made[1],bang=new Float32Array(RATE*2);let seed=1
 for(let i=0;i<bang.length;i++){seed=Math.imul(seed,48271)%2147483647;bang[i]=.6*seed/2147483647*Math.sin(Math.PI*i/bang.length)}
 const both=mix({seconds,parts:[{channels:music.channels,under:true},{channels:[bang,bang],at:4}]})
 const alone=mix({seconds,parts:[{channels:[bang,bang],at:4}]}),part=(a,from,to)=>{let e=0;for(let i=Math.round(from*RATE);i<to*RATE;i++)e+=a(i)**2;return Math.sqrt(e/(to-from)/RATE)}
 assert(peak(both.channels)<=10**(-2/20));assert.equal(both.channels[0].length,seconds*RATE)
 const quiet=20*Math.log10(part(i=>both.channels[0][i]-alone.channels[0][i],4.6,5.4)/part(i=>music.channels[0][i],4.6,5.4))
 const before=20*Math.log10(part(i=>both.channels[0][i],1,3)/part(i=>music.channels[0][i],1,3))
 assert(quiet<-3.5&&quiet>-8,'ducked by '+quiet);assert(Math.abs(before)<.1,'untouched before: '+before)}
console.log(`Score: three moods of ${seconds} s in ${spent.toFixed(2)} s of one core, on the cuts, without clicks, resolved.`)
