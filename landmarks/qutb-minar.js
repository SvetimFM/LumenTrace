// The Qutb Minar: five storeys of ribbed red stone and marble, each narrower than the one
// below, with balconies on honeycombs of small brackets and bands of writing.
const red='sandstone #b06a4a|a86245|b87352|9f5b41',plain='sandstone #ab6648',light='sandstone #c58a66|bd8160',band='sandstone #cf9d78',marble='marble-white #e2dbcc',dark='sandstone #3a2119',foot='sandstone #a7775b'
const {PI,sin,cos}=Math
export default {
 id:'qutb-minar',name:'Qutb Minar',words:'qutub minar qutab minar kutub minaret tower delhi mehrauli',city:'New Delhi',country:'India',
 at:[28.524417,77.18545],heading:0,year:1368,foot:{r:7.2},sea:235,
 source:'Archaeological Survey of India (72.5 m high, 14.3 m across at the foot, 2.7 m at the top); storeys after Cunningham, 1871 (94 feet 11 inches, 50-8, 40-9, 25-4 and 22-4); widths of the storeys between are assumed',
 dims:[{what:'height',m:72.5,along:'y'},{what:'width at the foot',m:14.3,along:'u',from:0,to:.6},{what:'width at the top',m:2.7,along:'u',from:71.95,to:72.5}],
 view:{eye:[-30,1.7,74],look:[0,33,0],lens:24,hour:16.6,near:[4,1.7,15]},
 build(k){
   const near=k.level>0
   k.cyl(0,0,0,.6,7.15,near?foot:plain)
   // [foot, top, radius at the foot, radius at the top, kind of its ribs]
   const S=[[.6,28.4,6.95,4.75,'both'],[29.5,44,4.35,3.45,'round'],[45,56.5,3.2,2.55,'edge'],[57.4,64.3,2.35,2,'marble'],[65.1,71.3,1.85,1.4,'marble']]
   S.forEach(([y0,y1,a,b,kind],j)=>{
     const r=y=>a+(b-a)*(y-y0)/(y1-y0),rib=kind==='both'?.62:kind==='marble'?.14:.42
     k.cyl(0,0,y0,y1,near?a-rib:a,near?j>2?marble:red:j>2?marble:plain,{top:near?b-rib*.8:b})
     // ---- ribs: round ones and sharp ones in turn below, round ones above, then sharp ones
     const ribs=(from,to,out,look)=>k.ring(24,0,i=>{
       const w=PI*r(from)/24*.98,W=PI*r(to)/24*.98,z=r(from)-rib,Z=r(to)-rib*.8,sharp=kind==='edge'||kind==='both'&&i%2===0
       if(sharp){k.quad([w,from,z-.05],[0,from,z+rib+out],[0,to,Z+rib*.8+out],[W,to,Z-.05],look);k.quad([0,from,z+rib+out],[-w,from,z-.05],[-W,to,Z-.05],[0,to,Z+rib*.8+out],look)}
       else k.bar([0,from,z+rib-w*.92+out],[0,to,Z+rib*.8-W*.92+out],w*.92,look,{top:W*.92})
     })
     if(near&&kind!=='marble')ribs(y0,y1,0,red)
     // ---- bands of writing that follow the ribs
     const at=[[.02,.07],[.2,.255],[.38,.43],[.56,.61],[.73,.78],[.9,.95]].filter((q,i)=>j===0||j<3&&(i===2||i===5))
     if(near)for(const [p,q] of at){ribs(y0+p*(y1-y0),y0+q*(y1-y0),.09,band)}
     if(near&&j===3){k.cyl(0,0,59,59.5,r(59)+.06,plain);k.cyl(0,0,61.6,62.6,r(62)+.08,light);k.cyl(0,0,63.7,64.3,2.06,plain)}
     if(near&&j===4){k.cyl(0,0,66.6,68.6,r(67)+.02,red);k.ring(16,0,()=>k.bar([0,65.1,1.78],[0,71.2,1.36],.15,plain));k.cyl(0,0,68.6,69.1,r(68.6)+.12,marble);k.cyl(0,0,70.4,71.3,1.5,light)}
     // ---- a balcony on three rows of small brackets
     if(j<4){const y=S[j+1][0],o=[1.35,1.05,.85,.6][j],h=[2.5,1.9,1.5,1.1][j]
       if(!near){k.cyl(0,0,y-h*.8,y,b,plain,{top:b+o});return}
       for(let i=0;i<3;i++){const f=y-h+h*.3*i;k.cyl(0,0,f,f+h*.3,b-.1+o*.27*i,red,{top:b-.05+o*.27*(i+1)});k.ring(24-0,b+o*.27*(i+.55),()=>k.box(0,0,f+h*.02,f+h*.24,PI*b/24*.95,o*.42,light),{from:i%2?7.5:0,to:(i%2?7.5:0)+360})}
       k.cyl(0,0,y-h*.1,y+.12,b+o,light);k.ring(30,b+o-.12,()=>k.box(0,0,y+.1,y+.85,.13,.13,plain));k.cyl(0,0,y+.8,y+1,b+o,plain,{hole:.9});k.cyl(0,0,y+.1,y+.8,b+o-.1,red,{hole:.965})
     }
     // ---- slits for light, and doors onto the balconies
     if(near)for(let i=0;i<(j?2:3);i++)k.at(0,0,0,i*120+(j?0:180)*(i===0),()=>{const y=j?y0+.1:8+i*7;if(j)k.filled(0,r(y)-.02,y,y+1.5,.75,dark,{kind:'pointed',n:2});else k.box(0,r(y)-.05,y,y+1.1,.4,.2,dark)})
   })
   k.cyl(0,0,71.3,72.5,1.35,marble)
   // ---- the door on the north side in its frame of writing
   if(near){k.box(0,6.55,.6,5.6,3.6,1.1,light);k.box(0,6.62,5.6,6.1,4,1.1,band);k.filled(0,7.12,.7,2.6,1.5,dark,{kind:'pointed',n:4});k.outline(0,7.12,.7,2.6,1.9,.12,band,{kind:'pointed',n:4});for(const s of [-1,1])k.box(s*1.55,7.1,.8,5.4,.3,.1,band)}
 }
}
