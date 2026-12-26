// Music in cafés, restaurants and bars, and behind a lit window at the weekend. Nothing of it is
// recorded: a place has a seed, and out of the seed and the time of the world comes a piece with
// a form, harmonies that lead somewhere, a bass that walks and a melody that breathes.
import {pascals} from './acoustics.js?v=1f299a82ae99'
import {within,outOf} from './premises.js?v=1f299a82ae99'
import {interiors,kindOf} from './interiors.js?v=1f299a82ae99'
import {weekFrom,openAt} from './hours.js?v=1f299a82ae99'
import {cultureAt} from './cultures.js?v=1f299a82ae99'
import {countryOf} from './things.js?v=1f299a82ae99'
const {PI,min,max,abs,sqrt,pow,log10,log2,exp,floor,round,hypot,sin}=Math
export const words={jazz:'Jazz from a café',solo:'A piano in a restaurant',dance:'Music through a wall',party:'A party upstairs','jazz here':'A trio plays softly','solo here':'Somebody plays the piano','dance here':'Music with a beat',radio:'Music from a radio'}

const mix=(a,b)=>{let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul(b+77|0,0xc2b2ae35);h^=h>>>15;h=Math.imul(h,0x27d4eb2d);return (h^h>>>13)>>>0}
const dice=seed=>{let a=seed|0;return ()=>{a=a+0x6d2b79f5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const mod=(a,n)=>(a%n+n)%n

// --- harmony ----------------------------------------------------------------
// tones: the chord. voice: what the middle of the piano plays, without the root, always with third
// and seventh. rest: on what a melody may stay. scale: what it may pass through on the way.
const kinds={
 M:{tones:[0,4,7,11],voice:[4,7,11,14],rest:[0,2,4,7,9,11],scale:[0,2,4,5,7,9,11]},
 S:{tones:[0,4,7,9],voice:[4,7,9,14],rest:[0,2,4,7,9],scale:[0,2,4,5,7,9,11]},
 m:{tones:[0,3,7,10],voice:[3,7,10,14],rest:[0,2,3,5,7,10],scale:[0,2,3,5,7,9,10]},
 i:{tones:[0,3,7,10],voice:[3,7,10,12],rest:[0,3,7,10],scale:[0,1,3,5,7,8,10]},
 n:{tones:[0,3,7,9],voice:[3,7,9,14],rest:[0,2,3,7,9],scale:[0,2,3,5,7,9,11]},
 d:{tones:[0,4,7,10],voice:[4,9,10,14],rest:[0,2,4,7,9,10],scale:[0,2,4,5,7,9,10]},
 b:{tones:[0,4,7,10],voice:[4,8,10,13],rest:[1,4,7,8,10],scale:[0,1,4,5,7,8,10]},
 x:{tones:[0,4,7,10],voice:[4,7,10,14],rest:[0,2,4,6,7,10],scale:[0,2,4,6,7,9,10]},
 h:{tones:[0,3,6,10],voice:[3,6,10,12],rest:[0,3,5,6,10],scale:[0,1,3,5,6,8,10]},
 o:{tones:[0,3,6,9],voice:[3,6,9,12],rest:[0,3,6,9],scale:[0,2,3,5,6,8,9,11]}
}
// Four bars and what may answer them, once leaning on the dominant and once home. The number is the
// step above the key in semitones: 2m 7d 0M is ii V I, 9b the VI7 that leads to ii, 1x the
// tritone substitute of V, 3x that of VI, 1o and 3o passing diminished chords, 11h 4b 9m a ii V to vi.
const openings=[
 ['0M,9b 2m,7d 4i,9b 2m,7d','0M,0d 5M,6o 4i,9b 2m,7d','0M,0d 5M,10x 2m,7d 0S'],
 ['0M 1o 2m 3o','4i 9b 2m 7d','4i,3x 2m,1x 0S 0S'],
 ['2m 7d 0M 9b','2m 7d 0M 4i,9b','2m 1x 0S 0S'],
 ['0M 11h,4b 9m,2d 7m,0d','5M 5n,10x 4i,9b 2m,7d','5M,5n 4i,9b 2m,7d 0S'],
 ['0M 0M 4b 4b','9b 9b 2m 2m,7d','9b 2m 2m,7d 0S'],
 ['0M,5M 4i,9b 2m 7d','4i,9b 2m,7d 4i,3x 2m,7d','4i,9b 2m,7d 0S 0S']]
const bridges=['7m 0d 5M 5M 5n 10x 4i,9b 2m,7d','4d 4d 9d 9d 2d 2d 2m 7d','6h 11b 4m 9b 2m 2d 2m 7d','5M 6o 0M 9b 2d 2d 2m 7d']
const minors=[
 ['0n 0n 2h 7b','0n 8x 2h 7b','2h 7b 0n 0n'],
 ['5m 10d 3M 8M','2h 7b 0n 0b','2h 7b 0n 0n'],
 ['0n 5m 2h,7b 0n','8M 5m 2h 7b','8x 7b 0n 0n']]
const shadows=['5m 10d 3M 8M 2h 2h 7b 7b','3M 0b 5m 10d 3M 8M 2h 7b','0b 0b 5m 5m 10d 3M 2h 7b']
const loops=['0m 8M 3M 10d','5M 7d 4m 9m','0m 5m 8M 7m','0m 10d 8M 10d','8M 10d 0m 3M']
const LENGTH={jazz:100,solo:68,dance:64}

// The chords of a whole piece: [{at, len, root, q}], at in beats.
function harmony(r,mood,beats){
 const pick=list=>list[floor(r()*list.length)],text=[],minor=r()<(mood==='solo'?.45:.3),key=floor(r()*12)
 if(mood==='dance'){
   const a=pick(loops),b=pick(loops.filter(v=>v!==a))
   for(let i=0;i<16;i++)text.push(...(i%8>5?b:a).split(' '))
 }else{
   const A=pick(minor?minors:openings),B=pick(minor?shadows:bridges),C=pick((minor?minors:openings).filter(v=>v!==A)),form=r()<.65?'ahaebbae':'ahbbahce'
   for(let c=0;c<(mood==='jazz'?3:2);c++){
     const bars=[]
     for(let i=0;i<8;i++){
       const f=form[i],part=f==='a'?A[0]:f==='c'?C[0]:f==='h'?A[1]:f==='e'?(form[i-1]==='c'?C:A)[2]:null
       if(part)bars.push(...part.split(' '))
       else{bars.push(...B.split(' '));i++}
     }
     // Another way over the same ground in each chorus: V7 or its substitute a tritone away.
     for(const [i,b] of bars.entries())if(c&&/^2m,7d$/.test(b)&&/^0/.test(bars[i+1]??'0')&&r()<.3)bars[i]='2m,1x'
     // The last bar of a chorus leads back to its first.
     const first=bars[0].match(/^\d+/)[0]
     bars[31]=minor?first==='5'?'0b':'2h,7b':first==='2'?'0S,9b':'2m,7d'
     if(!minor&&first!=='2'&&/^0S/.test(bars[30]))bars[30]=r()<.5?'0S,9b':'4i,9b'
     // And the last one of all home.
     if(c===(mood==='jazz'?2:1)){bars[30]=minor?'8x':'4i,9b';bars[31]=minor?'2h,7b':'2m,7d'}
     text.push(...bars)
   }
   text.push(minor?'0n':'0S',minor?'0n':'0S')
 }
 const chords=[]
 for(const [i,bar] of text.entries()){
   const list=bar.split(','),split=2
   for(const [j,c] of list.entries()){
     const root=mod(key+parseInt(c),12),q=c.at(-1),at=i*beats+(j?split:0),len=list.length>1?(j?beats-split:split):beats,k=kinds[q]
     chords.push({at,len,root,q,bar:i,name:c,tones:k.tones.map(v=>(root+v)%12),scale:k.scale.map(v=>(root+v)%12),rest:k.rest.map(v=>(root+v)%12)})
   }
 }
 return {chords,key,minor,bars:text.length}
}

// Which octave each voice lies in: of all positions of a chord the row that moves least, no voice
// by more than a major third. Found for the whole piece at once.
function voicings(chords,low,high,count){
 const steps=chords.map(({root,q})=>{
   let pcs=kinds[q].voice.map(v=>(root+v)%12)
   // Three voices: of a dominant the third, the seventh and the ninth.
   if(count===3)pcs=/[db]/.test(q)?[pcs[0],pcs[2],pcs[3]]:pcs.slice(0,3)
   const out=[]
   const rec=(i,list)=>{
     if(i===pcs.length){
       const v=[...list].sort((a,b)=>a-b)
       if(v.at(-1)-v[0]>17)return
       let bad=0
       for(let a=0;a<v.length;a++)for(let b=a+1;b<v.length;b++){const w=v[b]-v[a];if(w===13)return;if(w===1){if(b===v.length-1||v[a]<54)bad+=12;bad+=2}}
       // Narrow steps low down growl.
       if(v[1]-v[0]<3&&v[0]<55)bad+=3
       out.push([v,bad+abs(v.reduce((n,m)=>n+m,0)/v.length-(low+high)/2)*.22]);return
     }
     for(let m=low+mod(pcs[i]-low,12);m<=high;m+=12)rec(i+1,[...list,m])
   }
   rec(0,[]);return out
 })
 let row=steps[0].map(([,c])=>[c,null])
 const rows=[row]
 for(let i=1;i<steps.length;i++){
   const next=steps[i].map(([v,c])=>{
     let best=null
     for(const [j,[u]] of steps[i-1].entries()){
       let far=0,cost=rows[i-1][j][0]+c
       for(let k=0;k<v.length;k++){const m=abs(v[k]-u[k]);far=max(far,m);cost+=m+.25*m*m}
       if(far>4)cost+=400*(far-4)
       if(!best||cost<best[0])best=[cost,j]
     }
     return best
   })
   rows.push(next)
 }
 let j=0;for(const [i,[c]] of rows.at(-1).entries())if(c<rows.at(-1)[j][0])j=i
 for(let i=steps.length-1;i>=0;i--){chords[i].voicing=steps[i][j][0];j=rows[i][j][1]}
}

// --- the melody ---------------------------------------------------------------
// Two bars of rhythm in eighths, [when, how long]. The gaps are where one breathes.
const phrases={
 calm:[[[0,3],[3,1],[4,2],[7,5]],[[1,1],[2,2],[4,3],[7,1],[8,5]],[[2,2],[4,1],[5,1],[6,2],[8,6]],[[0,6],[7,1],[8,5]],[[3,1],[4,2],[6,1],[7,4],[12,2]],[[0,2],[2,1],[3,4],[8,2],[11,4]]],
 busy:[[[1,1],[2,1],[3,1],[4,1],[5,1],[6,1],[7,4],[12,1],[13,1]],[[2,1],[3,1],[4,1],[5,1],[6,2],[9,1],[10,1],[11,4]],[[0,1],[1,1],[2,1],[3,2],[6,1],[7,1],[8,1],[9,1],[10,3]],[[3,1],[4,1],[5,1],[6,1],[7,1],[8,1],[9,1],[10,1],[11,3]],[[0,2],[3,2],[6,1],[7,2],[10,1],[11,3]],[[5,1],[6,1],[7,3],[11,1],[12,1],[13,2]]],
 end:[[[0,1],[1,1],[2,1],[3,3],[7,6]],[[1,1],[2,1],[3,1],[4,3],[8,6]],[[0,3],[3,1],[4,3],[8,7]],[[2,1],[3,1],[4,1],[5,1],[6,2],[8,6]]],
 slow:[[[0,4],[4,2],[6,2],[8,6]],[[2,2],[4,3],[7,1],[8,6]],[[0,3],[3,1],[4,4],[10,2],[12,3]],[[0,6],[6,1],[7,1],[8,6]]],
 'slow end':[[[0,3],[3,1],[4,4],[8,8]],[[0,2],[2,2],[4,4],[8,8]]],
 waltz:[[[0,4],[4,2],[6,5]],[[0,2],[2,2],[4,2],[6,5]],[[0,5],[5,1],[6,4]],[[2,2],[4,2],[6,3],[9,1],[10,2]],[[0,3],[3,1],[4,2],[6,4]]],
 'waltz end':[[[0,2],[2,2],[4,2],[6,6]],[[0,4],[4,2],[6,6]]]
}
function melody(r,chords,mood,beats,low,high){
 const out=[],bars=mood==='jazz'?96:64,wave=beats*4,pick=list=>list[floor(r()*list.length)]
 let ahead=0
 const chordAt=beat=>{while(ahead&&chords[ahead].at>beat)ahead--;while(chords[ahead+1]&&chords[ahead+1].at<=beat+1e-6)ahead++;return chords[ahead]}
 const fits=(c,m)=>c.rest.includes(m%12)&&!c.voicing.some(v=>m-v===1||v-m===1||m-v===13)
 // The nearest note to a wish that rests well on a chord. Third, seventh and colour before the root.
 const settle=(c,wish,last)=>{
   let best=null
   for(let m=low;m<=high;m++)if(fits(c,m)){
     const pc=mod(m-c.root,12),cost=abs(m-wish)+(pc===0?1.2:pc===7?.6:0)+(m===last?1.6:0)+(last&&abs(m-last)>9?4:0)
     if(!best||cost<best[0])best=[cost,m]
   }
   return best?.[1]??low+mod(c.tones[1]-low,12)
 }
 const walk=(c,m,way)=>{let n=m+way;while(!c.scale.includes(mod(n,12)))n+=way;return n}
 let last=null,motif=null
 const middle=(low+high)/2
 for(let b=0;b<bars;b+=2){
   const chorus=floor(b/32),place=b%8/2,theme=mood!=='jazz'||chorus!==1,set=beats===3?'waltz':mood==='solo'?'slow':theme?'calm':'busy'
   // Idea, its answer a step away, something new, and home.
   let shape
   if(place===3)shape={cells:pick(phrases[set==='waltz'?'waltz end':set==='slow'?'slow end':'end']),line:null}
   else if(place===1&&motif&&r()<.8)shape={...motif,shift:r()<.5?-2:2}
   else{
     const cells=pick(phrases[set]),arch=2+4*r(),turn=r()<.5?1:-1
     shape={cells,line:cells.map(([at])=>turn*arch*sin(PI*at/(beats*4)*1.15)),shift:0}
     if(place!==1)motif=shape
   }
   // Now and then the others are left alone for two bars.
   if(mood==='solo'?r()<.1:place===2&&r()<.25)continue
   const tide=middle+(chorus===1?2.5:0)+3*sin(2*PI*(b%32)/32-1),home=place===3
   const notes=shape.cells.map(([e,len],i)=>{
     const beat=b*beats+e/2,strong=(beats===3?e%6===0:e%4===0)||len>=3||i===shape.cells.length-1
     // A note before the beat belongs to the chord that it runs into.
     const early=e%2===1&&len>=2,c=chordAt(beat+(early?.5:0))
     return {beat,len:len/2,c,strong,early,wish:tide+(shape.line?shape.line[i]:-4*i/shape.cells.length+1)+(shape.shift??0)}
   })
   for(const [i,n] of notes.entries())if(n.strong){
     n.midi=settle(n.c,n.wish,last)
     if(home&&i===notes.length-1){
       // The end of a phrase: first, third, fifth or ninth of the chord, the nearest.
       const near=[];for(let m=low;m<=high;m++)if([0,2,3,4,7].includes(mod(m-n.c.root,12))&&fits(n.c,m))near.push(m)
       if(near.length)n.midi=near.reduce((a,m)=>abs(m-(last??n.wish))<abs(a-(last??n.wish))?m:a)
     }
     last=n.midi
   }
   // Between two resting notes one steps, and comes into the next from beside it.
   for(let i=notes.length-2;i>=0;i--)if(!notes[i].strong){
     const to=notes[i+1].midi,from=notes.slice(0,i).findLast(n=>n.strong)?.midi??to+(shape.line?.[i]>0?-5:4)
     let way=from<to?-1:from>to?1:i%2?1:-1
     if(to+way*2>high)way=-1;if(to+way*2<low)way=1
     notes[i].midi=walk(notes[i].c,to,way)
   }
   for(const [i,n] of notes.entries()){
     let {len}=n
     // What would rub against the next chord ends with this one.
     const end=n.c.at+n.c.len,next=chordAt(end+.01)
     if(n.beat+len>end+.01&&next!==n.c&&!fits(next,n.midi))len=max(.5,end-n.beat)
     const top=notes.reduce((m,q)=>max(m,q.midi),0)
     out.push({beat:n.beat,len,midi:n.midi,part:'lead',vel:min(1,.62+.14*(n.midi===top)+.08*(n.beat%1===0)+.1*(chorus===1)-.1*(i===notes.length-1)+.08*r())})
   }
   last=notes.at(-1).midi
 }
 // The last note of all, third or fifth or ninth, and it stays.
 const end=chords.at(-2),near=[];for(let m=low;m<=high;m++)if([2,3,4,7].includes(mod(m-end.root,12))&&fits(end,m))near.push(m)
 out.push({beat:end.at,len:beats*1.5,midi:near.reduce((a,m)=>abs(m-last)<abs(a-last)?m:a),part:'lead',vel:.6})
 return out
}

// --- bass, chords, brushes -----------------------------------------------------
function bassLine(r,chords,mood,beats){
 const out=[],near=(pc,to,low=28,high=48)=>{let best=0;for(let m=low+mod(pc-low,12);m<=high;m+=12)if(!best||abs(m-to)<abs(best-to))best=m;return best}
 let at=36
 for(const [i,c] of chords.entries()){
   const next=chords[i+1],walks=mood==='jazz'&&c.bar>=32&&c.bar<96,put=(k,midi,len,vel=.8)=>out.push({beat:c.at+k,len,midi,vel:vel+.08*r(),part:'bass'})
   const same=chords[i-1]?.root===c.root&&chords[i-1].q===c.q,root=near(same&&r()<.6?c.tones[2]:c.root,at+(at>42?-3:at<32?3:0))
   if(!next){put(0,near(c.root,at),min(8,c.len*2));break}
   const goal=near(next.root,root)
   if(!walks){
     put(0,root,c.len>2?1.9:c.len*.95,.85)
     if(c.len>2){
       const low=near(c.tones[2],root),fifth=low===root?near(c.root,root+5):low
       put(2,fifth,r()<.3&&beats===4?1.4:1.9,.72)
       // A skip into the next bar.
       if(r()<.3&&beats===4)put(3.5,abs(goal-fifth)<3?goal:goal+(fifth>goal?1:-1),.45,.55)
     }
     at=root;continue
   }
   // Four in a bar: root, two on the way, and a half step or a fifth before the next root.
   put(0,root,.95,.88)
   const doors=[goal-1,goal+1,goal+2,goal+7,goal-5].filter(m=>m>=28&&m<=50&&(abs(m-goal)===1||c.scale.includes(m%12)))
   let last=doors[floor(r()*min(doors.length,3))]??goal-1
   if(last===root)last=doors.find(m=>m!==root)??last
   if(c.len===4){
     let best=null
     for(let a=root-7;a<=root+7;a++)if(a>=28&&a<=50&&a!==root&&c.scale.includes(mod(a,12)))for(const t of c.tones)for(const o of [24,36,48]){
       const m=t+o
       if(m<28||m>50||m===a||m===last||m===root)continue
       const leap=v=>{const w=abs(v);return w<1?9:w<3?0:w<5?.5:w<8?1.6:6},cost=leap(a-root)+leap(m-a)+leap(last-m)+((a-root)*(m-a)>0?0:.6)+(c.tones.includes(mod(a,12))?0:.5)+r()*1.6
       if(!best||cost<best[0])best=[cost,a,m]
     }
     const [,a,m]=best;put(1,a,.95,.76);put(2,m,.95,.82)
     if(r()<.12)put(2.5,m,.4,.5)
   }
   put(c.len-1,last,.95,.76);at=last
 }
 return out
}
const strums=[[[0,3],[3,2]],[[3,3]],[[2,1],[5,2]],[[0,6]],[[1,2],[4,1]],[[3,1],[7,3]],[[0,1],[3,4]],[[2,3],[7,2]],[[4,3]]]
function comping(r,chords,beats){
 const out=[],bars=new Map();for(const c of chords)bars.set(c.bar,[...bars.get(c.bar)??[],c])
 const at=beat=>chords.findLast(c=>c.at<=beat+1e-6)
 let old=-1,taken=-1
 for(let b=0;b<96;b++){
   let k=floor(r()*strums.length);if(k===old)k=(k+1)%strums.length;old=k
   const list=bars.get(b).length>1?[[0,2+floor(r()*2)],[r()<.5?3:4,3]]:strums[k]
   for(const [e,len] of list){
     const beat=b*beats+e/2,c=at(beat+(e%2?.5:0))
     if(beat<taken)continue
     out.push({beat,len:len/2,chord:c.voicing,vel:.5+.16*r()+(b>=32&&b<64?.06:0),part:'comp'});taken=beat+.5
   }
 }
 const end=chords.at(-2);out.push({beat:end.at,len:beats*2,chord:end.voicing,vel:.6,part:'comp'})
 return out
}
function brushes(r,bars,beats){
 const out=[]
 for(let b=0;b<bars;b++)for(let k=0;k<beats;k++){
   out.push({beat:b*beats+k,len:.9,part:'sweep',vel:.5+.12*(k%2)+.08*r()})
   if(k%2){out.push({beat:b*beats+k,len:.1,part:'tap',vel:.6+.15*r()});if(r()<.55)out.push({beat:b*beats+k+.5,len:.1,part:'tap',vel:.25+.15*r()})}
 }
 return out
}
// A piano alone: the left hand opens the chord from below, the right one sings.
function leftHand(r,chords,beats){
 const out=[]
 for(const [i,c] of chords.entries()){
   const root=36+mod(c.root-36,12)+(mod(c.root-36,12)<4&&r()<.4?12:0),v=c.voicing,put=(k,midi,len,vel)=>out.push({beat:c.at+k,len,midi,vel:vel+.05*r(),part:'left'})
   if(i>=chords.length-2){if(i===chords.length-2){put(0,root,beats*2,.5);v.forEach((m,j)=>put(.12*(j+1),m,beats*2,.42))}continue}
   put(0,root,c.len,.55)
   if(beats===3){if(c.len>2){out.push({beat:c.at+1,len:.9,chord:v,vel:.34+.05*r(),part:'left'});if(r()<.75)out.push({beat:c.at+2,len:.9,chord:v.slice(0,2),vel:.28+.05*r(),part:'left'})}}
   else if(c.len>2){
     const way=r()<.6?[v[0],v[1],v[2],v[1]]:[v[1],v[0],v[2],v[0]]
     put(.5,root+7<v[0]&&c.tones.includes((root+7)%12)?root+7:way[0],1.4,.36);put(1,way[0],1.4,.36);put(1.5,way[1],1.4,.34);put(2,way[2],1.8,.4);if(r()<.6)put(3,way[3],.95,.32)
   }else{put(.5,v[0],1,.36);put(1,v[1],.9,.36);if(r()<.5)put(1.5,v[2],.5,.32)}
 }
 return out
}
function floorFour(r,chords,bars,beats){
 const out=[],hook=Array.from({length:8},()=>r()),off=[.5,1.5,2.5,3.5]
 for(let b=0;b<bars;b++){
   const c=chords[b],part=floor(b/16),root=28+mod(c.root-28,12),fill=b%8===7
   for(let k=0;k<4;k++){
     if(!(fill&&k===3&&part%2))out.push({beat:b*4+k,len:.3,part:'kick',vel:.95})
     if(k%2)out.push({beat:b*4+k,len:.2,part:'clap',vel:.6})
     out.push({beat:b*4+k+.5,len:.1,part:'hat',vel:.5+.1*r()})
   }
   for(const [k,e] of off.entries())out.push({beat:b*4+e,len:.42,midi:root+(k===3&&hook[b%4]<.5?12:k===2&&hook[4+b%4]<.4?7:0),vel:.8,part:'low'})
   if(hook[b%8]<.4)out.push({beat:b*4+1.75,len:.2,midi:root,vel:.6,part:'low'})
   // The chords come and go, sixteen bars at a time.
   if(part!==2)for(const e of [[0,1.5,3],[.5,2,3.5],[1.5,2.5],[0,.75,1.5,3]][(part+(fill?1:0))%4])out.push({beat:b*4+e,len:.35,chord:c.voicing,vel:.5+.1*r(),part:'stab'})
 }
 return out
}

const pieces=new Map()
export function pieceOf(seed,number,mood){
 const key=mood+seed+'/'+number,known=pieces.get(key)
 if(known)return known
 const character=dice(mix(seed,mood.length*31)),beats=mood==='solo'&&character()<.5?3:4
 const bpm=mood==='jazz'?104+26*character():mood==='dance'?118+8*character():beats===3?84+14*character():60+10*character()
 const r=dice(mix(seed,1000+number)),{chords,key:tonic,minor,bars}=harmony(r,mood,beats)
 const leads=['vibes','guitar','piano'],lead=mood==='solo'?'piano':leads[floor(r()*3)],pitches=mood==='solo'?[64,84]:lead==='vibes'?[65,84]:lead==='guitar'?[62,79]:[66,86]
 voicings(chords,mood==='solo'?52:50,mood==='solo'?67:70,mood==='solo'?3:4)
 const notes=mood==='dance'?floorFour(r,chords,bars,beats):[...melody(r,chords,mood,beats,...pitches),...(mood==='solo'?leftHand(r,chords,beats):[...bassLine(r,chords,mood,beats),...comping(r,chords,beats),...brushes(r,96,beats)])]
 // Eighths of jazz are long and short, by less the faster it is. Nobody plays exactly on time.
 const swing=mood==='jazz'?.66-.0012*(bpm-104):.5,beat=60/bpm,list=Array.from({length:LENGTH[mood]},()=>[])
 const sway=b=>{const k=floor(b+1e-6),f=b-k;return k+(f<.5?f*2*swing:swing+(f-.5)*2*(1-swing))}
 for(const n of notes){
   const bar=floor(n.beat/beats+1e-6),from=n.beat-bar*beats,late=n.part==='lead'?.012+.014*r():mood==='dance'?0:.008*r()
   if(list[bar])list[bar].push({...n,beat:from,t:sway(from)*beat+late,secs:(mood==='jazz'&&n.len===.5?(from%1?1-swing:swing):n.len)*beat})
 }
 for(const l of list)l.sort((a,b)=>a.t-b.t)
 const piece={mood,beats,bpm,swing,beat,key:tonic,minor,lead,chords,bars:list,length:LENGTH[mood]}
 if(pieces.size>12)pieces.delete(pieces.keys().next().value)
 pieces.set(key,piece)
 return piece
}
// The notes of one bar: {beat, len, midi or chord, vel, part, t and secs in seconds}, and its chords.
export function compose({seed=1,bar=0,mood='jazz'}){
 const n=LENGTH[mood],number=floor(bar/n),k=mod(bar,n),p=pieceOf(seed,number,mood)
 return {mood,beats:p.beats,bpm:p.bpm,swing:p.swing,key:p.key,minor:p.minor,lead:p.lead,seconds:p.beats*p.beat,chords:p.chords.filter(c=>c.bar===k),notes:p.bars[k]}
}

// --- the instruments --------------------------------------------------------------
const hertz=m=>440*pow(2,(m-69)/12)
// Strings of a piano are stiff: the n-th partial lies at n sqrt(1 + B n²). B from some 1e-4 in the bass to
// .024 at the top (Fletcher 1964). A soft hammer leaves the high ones out. How fast they die is assumed: 2.4 s for
// a middle c, half of it for each octave and a half above.
function piano(m,vel,p,secs,count=4){
 const f=hertz(m),B=max(1.5e-4,4e-4*pow(2,(m-60)/8)),long=min(2.4*pow(2,(60-m)/18),secs*.62+.12),out=[]
 for(let k=1;k<=count;k++){const hz=f*k*sqrt(1+B*k*k);if(hz<6000)out.push([hz,hz,p*pow(k,-1.1)*exp(-(k-1)*f/(700+2600*vel)),long/(1+.3*(k-1)),0])}
 return out
}
// Bars of a vibraphone are cut so that the second partial is two octaves up; the turning discs let it breathe.
const vibes=(m,vel,p,secs)=>{const f=hertz(m),t=min(1.7*pow(2,(65-m)/20),secs*.8+.25);return [[f,f,p,t,0],[f+5.2,f+5.2,p*.16,t,0],[f-5.2,f-5.2,p*.16,t,0],[4*f,4*f,p*.22*vel,.16,0]].filter(q=>q[0]<6000)}
const guitar=(m,vel,p,secs)=>{const f=hertz(m);return [1,2,3,4].map(k=>[f*k,f*k,p*pow(k,-1.25)*(k>1?.4+.5*vel:1)*abs(sin(k*PI*.23))/.66,min(.75,secs*.6+.1)/sqrt(k),0])}
const bass=(m,vel,p,secs)=>{const f=hertz(m);return [1,.75,.42,.2,.1].map((a,i)=>[f*(i+1),f*(i+1),p*a,min(.75,secs*.7+.08)/(1+.35*i),0])}
const noise=(from,p)=>from.map(v=>v*p)
// One note as a shot: tones, noise, attack. Pressures as parts of the level of the whole.
function sound(n,piece,p){
 const v=n.vel*n.vel*p,{mood}=piece
 switch(n.part){
   case 'lead':return {attack:.01,tones:(piece.lead==='vibes'?vibes:piece.lead==='guitar'?guitar:piano)(n.midi,n.vel,v*(mood==='solo'?1.15:1.05),n.secs,5)}
   case 'left':return {attack:.012,tones:n.chord?n.chord.flatMap(m=>piano(m,n.vel,v*.8,n.secs,2)):piano(n.midi,n.vel,v*1.3,n.secs*1.3,4)}
   case 'comp':return {attack:.012,tones:n.chord.flatMap(m=>piano(m,n.vel*.8,v*.62,n.secs,3))}
   case 'bass':return {attack:.014,tones:bass(n.midi,n.vel,v*1.15,n.secs),bands:noise([0,0,.02,.03,.02,.008,0,0],v),decay:.02}
   case 'sweep':return {attack:.09,bands:noise([0,0,0,.05,.15,.26,.28,.12],v),decay:.11}
   case 'tap':return {attack:.004,bands:noise([0,0,.08,.16,.28,.34,.26,.1],v),decay:[.04,.04,.05,.05,.05,.045,.04,.03]}
   // The skin falls in pitch while it swings out.
   case 'kick':return {attack:.004,tones:[[118,47,v*2.6,.1,.07],[62,46,v*1.2,.13,.05]],bands:noise([0,.1,.1,.08,.05,.03,.01,0],v),decay:.015}
   case 'low':return {attack:.012,tones:[1,.5,.3,.15].map((a,i)=>[hertz(n.midi)*(i+1),hertz(n.midi)*(i+1),v*1.7*a,.16,0])}
   case 'clap':return {attack:.004,bands:noise([0,0,.15,.5,1,1,.5,.15],v),decay:.06}
   case 'hat':return {attack:.003,bands:noise([0,0,0,0,.06,.18,.45,.35],v),decay:.025}
   case 'stab':return {attack:.01,tones:n.chord.flatMap(m=>[1,2,3].map(k=>[hertz(m)*k,hertz(m)*k,v*1.1/k,.11,0]))}
 }
}
// By how much a mix of these parts is louder than p, in dB(A). Measured with the sounds of this module.
const trim={jazz:-12.5,solo:-13.1,dance:-17}

// --- where it plays -------------------------------------------------------------------
// How loud it is inside, dB(A). Restaurants have 58 to 97 (survey of 30 casual ones), and 60 leave one the voice one has.
// Bars and clubs of a pilot study in New York had 92 on average, with everybody in them. The music alone: assumed.
const inside={jazz:62,solo:58,dance:78,party:86}
// What a wall takes away, for each octave from 63 Hz. Glass of 6 mm: Rw 32 by the sheet of its maker, the octaves
// about as in EN 12758 (from memory, 63 Hz and 8 kHz assumed). Double glazing in a flat is weak where a drum is.
const glass=[14,18,23,30,35,27,32,38],double=[16,20,18,26,36,38,33,38]
// Slits around a door let some of it by: 2 parts in 1000 of the area (assumed).
const LEAK=.002
// From the pressure in a room to that at 1 m before its front: Lw = Lp - 6 + 10 lg S - R (ISO 12354-4),
// and 8 dB less for half a sphere of 1 m.
export const facade=(area,R,leak=LEAK)=>R.map(r=>sqrt(area*(pow(10,-r/10)*(1-leak)+leak))*pow(10,-14/20))
const jazzy=/^(coffee|kissaten|bistro|bacaro|bar\.it)$/,quiet=/^(trattoria|brasserie|restaurant|sushi)$/,loudOnes=/^(bar|tavern|snack\.jp|pub)$/
// Which of them have music, by the seed of the place (assumed).
const moodOf=(kind,seed)=>{const u=mix(seed,5)/4294967296,w=mix(seed,6)/4294967296;return jazzy.test(kind)?u<.7?'jazz':null:quiet.test(kind)?u<.55?w<.75?'solo':'jazz':null:loudOnes.test(kind)?u<.8?w<(kind==='pub'?.35:.65)?'dance':'jazz':null:null}
// In another year (dist/years.js) nobody dances to machines, and before jazz came over there
// is a piano. The years are about right and assumed.
const inTime=(mood,year)=>!mood||!year?mood:year<1920?'solo':year<1978&&mood==='dance'?'jazz':mood
const hours=(q,kind)=>{const row=interiors[kind];return weekFrom(q.facts?.hours)??Array.from({length:7},(_,d)=>row.closed?.includes(d)?[]:[row.hours])}
const atlas=new WeakMap()
export function placesOf(map){
 const known=atlas.get(map)
 if(known)return known
 const country=countryOf(cultureAt(map.lat,map.lon)),list=[]
 for(const [i,[kind,x,z,name,facts]] of (map.shops??[]).entries()){
   if(!/cafe|coffee|bar|pub|restaurant|bistro|wine/.test(kind)||facts?.level)continue
   const room=kindOf({kind,name,facts,en:facts?.en},country),mood=interiors[room]&&inTime(moodOf(room,i*7+3),map.year)
   if(mood)list.push({i,x,z,kind:room,mood,week:hours({facts},room)})
 }
 atlas.set(map,list);return list
}
// The front of a shop that has no drawn room: the nearest wall, and the side of it on which the map has the shop.
function frontOf(q,field){
 if(q.front!==undefined)return q.front
 let best=null
 const a=floor(q.x/16),b=floor(q.z/16)
 for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const e of field?.cells.get((a+i)*8192+b+j)??[]){
   const t=max(.6,min(e.l-.6,(q.x-e.x)*e.dx+(q.z-e.z)*e.dz)),x=e.x+e.dx*t,z=e.z+e.dz*t,d=hypot(x-q.x,z-q.z)
   if(d<12&&(!best||d<best.d))best={d,x,z,e}
 }
 if(!best)return q.front=null
 // Outwards is away from the middle of the house.
 const {e,x,z}=best,p=e.house.p;let mx=0,mz=0;for(let i=0;i<p.length;i+=2){mx+=p[i];mz+=p[i+1]}
 const n=p.length/2,s=(mx/n-x)*-e.dz+(mz/n-z)*e.dx>0?-1:1
 return q.front={x,z,nx:-e.dz*s,nz:e.dx*s}
}
const FAR=60
let gathering=null
// A flat with a party, on Friday and Saturday from nine to two: at most one in a cell of 150 m, and not in each.
function partyNear(h,map,day,hour){
 const night=hour<2?day-1:day,week=mod(night+4,7)
 if(week!==5&&week!==6||hour>=2&&hour<21)return null
 const {at}=h,cx=floor(at[0]/150),cz=floor(at[2]/150),key=night+':'+cx+':'+cz,known=gathering
 if(known?.key===key&&known.map===map)return known.list
 const list=[]
 for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){
   const seed=mix(mix((cx+i)*911+cz+j,night),7)
   if(seed/4294967296>.45)continue
   let best=null
   for(const [k,b] of map.buildings.entries()){
     const [high,p,base]=b,f=b[5]
     if(high-(base||0)<9||high>45||base>2||!(p?.length>5)||floor(p[0]/150)!==cx+i||floor(p[1]/150)!==cz+j||f?.use&&!/house|residential|apartments|yes|flat/.test(f.use))continue
     const u=mix(seed,k);if(!best||u<best[0])best=[u,p,high]
   }
   if(!best)continue
   const [u,p,high]=best,n=p.length/2;let e=0,l=0,mx=0,mz=0
   for(let k=0;k<n;k++){const w=hypot(p[(2*k+2)%(2*n)]-p[2*k],p[(2*k+3)%(2*n)]-p[2*k+1]);mx+=p[2*k]/n;mz+=p[2*k+1]/n;if(w>l){l=w;e=k}}
   const t=.25+.5*(u%997)/997,x=p[2*e]+(p[(2*e+2)%(2*n)]-p[2*e])*t,z=p[2*e+1]+(p[(2*e+3)%(2*n)]-p[2*e+1])*t,dx=(p[(2*e+2)%(2*n)]-p[2*e])/l,dz=(p[(2*e+3)%(2*n)]-p[2*e+1])/l,s=(mx-x)*-dz+(mz-z)*dx>0?-1:1
   const floors=floor(high/3.1),up=3.1*(1+floor((u%89)/89*(min(5,floors)-1)))+1.4
   list.push({seed:u,mood:inTime('dance',map.year),party:true,x:x-dz*s*.4,y:up,z:z+dx*s*.4,gain:facade(3,map.year<1975?glass:double,u%5?.001:.06),loud:inside.party})
 }
 gathering={key,map,list};return list
}
// Everything that plays near the ear: [{seed, mood, x, y above the ground, z, gain, loud, room}].
function playing(h,s,{city,map},hour,day){
 const {at}=h,list=[],rooms=city?.rooms??[],shops=placesOf(map),drawn=new Set(rooms.map(q=>q.i)),weekday=mod(day+4,7)
 const warm=s.leaves!==0&&!(s.rain>.2)
 for(const q of shops){
   const d=hypot(q.x-at[0],q.z-at[2])
   if(d>FAR||!openAt(q.week,hour,weekday))continue
   const room=drawn.has(q.i)?rooms.find(r=>r.i===q.i):null,seed=mix(q.i,map.shops.length),loud=inside[q.mood]
   if(room){
     if(!room.open)continue
     const [u,v]=within(room,at[0],at[2]),up=at[1]-(room.y??h.ground)
     if(u>room.a&&u<room.b&&v>.1&&v<room.d&&up<(room.top??3)+.3&&up>-.5){list.push({seed,mood:q.mood,room,loud,d:0});continue}
     const {u:door,half,tall}=room.door,[x,z]=outOf(room,door,-.4),wide=warm&&mix(seed,9)%3===0
     list.push({seed,mood:q.mood,x,z,y:min(1.7,tall*.7),gain:wide?facade(2*half*tall,Array(8).fill(3),0):facade(max(4,room.w*2.5),glass),loud,d})
   }else{
     const f=frontOf(q,h.field)
     if(!f)continue
     const wide=warm&&mix(seed,9)%3===0
     list.push({seed,mood:q.mood,x:f.x+f.nx*.4,z:f.z+f.nz*.4,y:1.6,gain:wide?facade(1.9,Array(8).fill(3),0):facade(9,glass),loud,d})
   }
 }
 list.sort((a,b)=>a.d-b.d)
 return [...list.slice(0,4),...(partyNear(h,map,day,hour)??[])]
}

const near=new WeakMap()
const octave=hz=>max(0,min(7,round(log2(hz/62.5))))
const one=Array(8).fill(102)
export function music(h,s,{city,map}={}){
 // Nobody dances to a clock that runs away.
 if(!map?.shops&&!map?.buildings||!(h.pace>0)||h.pace>2.5)return
 const start=(s.hour??12)*3600,clock=start+h.time,day0=floor((Date.parse(s.date??'2026-06-16')||0)/864e5),day=day0+floor(clock/86400),hour=mod(clock/3600,24)
 let kept=near.get(h)
 if(!kept||kept.here!==h.here||kept.map!==map||kept.rooms!==city?.rooms||abs(kept.clock-clock)>30||kept.day!==day){
   kept={here:h.here,map,rooms:city?.rooms,clock,day,list:playing(h,s,{city,map},hour,day)};near.set(h,kept)
 }
 if(!kept.list.length)return
 const {at,ground}=h,heard=[]
 for(const [i,q] of kept.list.entries()){
   if(q.room){heard.push({q,loud:q.loud+20});continue}
   const y=ground+q.y,d=hypot(q.x-at[0],y-at[1],q.z-at[2])
   if(d>FAR*1.4)continue
   const more=h.way(9e6+q.seed%1e6+i,q.x,q.y,q.z),gain=h.press(one,d,more).map((v,b)=>v/1.0024*q.gain[b])
   // What is left of a mix like that: bass, middle and top by the octaves in which it has them.
   const has=q.mood==='dance'?[2,-6,-10,-12,-13,-15,-19,-24]:[-14,-4,-3,-4,-9,-15,-22,-28]
   heard.push({q,d,more,gain,from:[q.x,y,q.z],loud:q.loud-(h.kept?.()??0)+10*log10(gain.reduce((n,g,b)=>n+g*g*pow(10,has[b]/10),1e-12))})
 }
 // In a room one hears its own music. Outside the nearest one or two, and no more than one party.
 heard.sort((a,b)=>b.loud-a.loud)
 const best=heard[0],quiet=max(12,(h.used??30)-18)
 if(!best)return
 let party=0,plays=0
 for(const e of heard){
   const {q}=e
   if(plays>=(best.q.room?1:2)||e.loud<quiet||plays&&e.loud<best.loud-14||q.party&&party++)continue
   plays++
   play(h,s,q,e,plays>1)
 }
}
// The notes of a piece that begin in this picture, each with the engine's time and a seed of its own.
function due(h,s,seed,mood,each){
 const day=floor((Date.parse(s.date??'2026-06-16')||0)/864e5),first=pieceOf(seed,0,mood),long=first.beats*first.beat
 // The bars are counted from a day long ago, so the same second has the same note for everybody.
 const base=(day-20000)*86400+(s.hour??12)*3600+seed%977
 for(let bar=floor((base+h.from)/long)-1;bar<=floor((base+h.until)/long);bar++){
   const piece=compose({seed,bar,mood}),t0=bar*long-base
   for(const [i,n] of piece.notes.entries()){const when=h.due(t0+n.t);if(when!==null)each(n,piece,when,mix(bar,i))}
 }
}
const leastOf=h=>1.2e-5*pow(10,max(0,(h.used??30)-40)/40)
function play(h,s,q,e,second){
 const {mood,seed,room}=q,p=pascals(q.loud-trim[mood]),least=leastOf(h)
 due(h,s,seed,mood,(n,piece,when,id)=>{
   if(second&&/sweep|tap|hat/.test(n.part))return
   const {attack,tones=[],bands,decay}=sound(n,piece,p)
   if(room){
     // Players have their places in the room. It is as loud at each table: walls and ceiling see to that.
     const side={lead:.25,comp:-.3,left:-.1,bass:.05,sweep:.4,tap:.4,kick:0,low:0,clap:.1,hat:-.2,stab:-.25}[n.part]??0
     const [x,z]=outOf(room,(room.a+room.b)/2+side*(room.b-room.a)*.7,room.d*.8),from=[x,(room.y??h.ground)+1.2,z],way=max(1,hypot(x-h.at[0],from[1]-h.at[1],z-h.at[2])),d=way/sqrt(1+2*min(8,h.back(way))**2)
     h.shoot(from,{when,attack,decay,seed:id,bands:bands?.map(v=>v*d),tones:tones.map(([a,b,v,t,g])=>[a,b,v*d,t,g])})
     return
   }
   const {gain,from,more}=e,left=tones.filter(([a,,v])=>v*gain[octave(a)]>least),any=bands?.some((v,b)=>v*gain[b]>least)
   if(left.length||any)h.shoot(from,{when,attack,decay,more,seed:id,bands:any?bands.map((v,b)=>v*q.gain[b]):undefined,tones:left.map(([a,b,v,t,g])=>[a,b,v*q.gain[octave(a)],t,g])})
 })
 h.say(q.party?'party':room?mood+' here':mood,e.loud-(room?20:0),room?null:e.from)
}
// The trims hold in a room, where the walls give 6 dB back.
// The same music out of a thing that stands somewhere: loud is dB(A) at 1 m in the open. Below 70 it is a
// small radio, whose loudspeaker of a hand's width has no bass and little treble (assumed).
const small=[0,.12,.55,1,1.1,1.1,.6,.15],full=[.6,1,1,1,1,1,1,.8]
export function playAt(h,s,{at,seed=1,mood='jazz',loud=65}){
 if(!(h.pace>0)||h.pace>2.5)return
 const thin=loud<70,through=thin?small:full,p=pascals(loud-trim[mood]-(thin?4:6)),d=hypot(at[0]-h.at[0],at[1]-h.at[1],at[2]-h.at[2])
 // Too far to be heard at all.
 if(loud-20*log10(max(1,d))<max(8,(h.used??30)-22))return
 const id=mix(floor(at[0]*8),floor(at[2]*8)),more=h.way(12e6+id%1e6,at[0],max(.3,at[1]-h.ground),at[2]),gain=h.press(one,d,more).map((v,b)=>v/1.0024*through[b]),least=leastOf(h)
 due(h,s,abs(round(seed)),mood,(n,piece,when,k)=>{
   if(thin&&/sweep|hat/.test(n.part))return
   const {attack,tones=[],bands,decay}=sound(n,piece,p),left=tones.filter(([a,,v])=>v*gain[octave(a)]>least),any=bands?.some((v,b)=>v*gain[b]>least)
   if(left.length||any)h.shoot(at,{when,attack,decay,more,seed:k^id,bands:any?bands.map((v,b)=>v*through[b]):undefined,tones:left.map(([a,b,v,t,g])=>[a,b,v*through[octave(a)],t,g])})
 })
 h.say('radio',loud+20*log10(max(1e-6,gain[4]))-(h.kept?.()??0),at)
}
