// The Brooklyn Bridge. Two towers of granite with pointed gates, four cables, and stays that
// fan out from the towers across the hangers. u runs along it to Brooklyn, v looks upstream.
const granite='granite-grey #a89a86|a19380|b0a28e',lime='limestone #b5a994|ada18c',trim='granite-grey #948773',steel='steel-painted #b39c7c',brown='steel-painted #8c7a62',rope='galvanized-steel #a8a49a',wood='oak #8f8170',road='asphalt-worn #565450'
const half=243.15,end=half+283.4,top=80.5
const deck=u=>{const a=Math.abs(u);return a<half?44.6-7.4*(a/half)**2:37.2-(a-half)*.035}
const cable=u=>{const a=Math.abs(u);return a<half?46.2+(top-46.2)*(a/half)**2:(t=>top+(29.5-top)*t-4*8.5*t*(1-t))((a-half)/(end-half))}
export default {
 id:'brooklyn-bridge',name:'Brooklyn Bridge',words:'brooklyn bridge east river dumbo',city:'New York',country:'USA',
 at:[40.705691,-73.996359],heading:46.3,year:1883,afloat:true,foot:{w:1054,l:44},sea:0,
 source:'Historic American Engineering Record, HAER NY-18 (main span 1,595 feet 6 inches, side spans 930 feet, towers 276 feet 6 inches above high water, 85 feet wide)',
 dims:[{what:'height of the towers above high water',m:84.3,along:'y'},{what:'length between the anchorages',m:1053.1,along:'u',from:20,to:45},{what:'width of the deck',m:25.9,along:'v',in:{u:[-200,200]},from:37.6,to:46}],
 view:{eye:[330,2.5,240],look:[60,42,0],lens:24,hour:8,near:[-224,45.5,0]},
 build(k){
   const near=k.level>0,planes=[-12.3,-3.4,3.4,12.3]
   const cuts=near?Array.from({length:31},(_,i)=>-526.5+i*35.1):[-526.5,-243,-80,80,243,526.5]
   for(let i=1;i<cuts.length;i++){
     const a=cuts[i-1],b=cuts[i],y=deck(a),Y=deck(b)
     if(!near){k.beam([a,y-1.5,0],[b,Y-1.5,0],25.9,steel,4);continue}
     k.beam([a,y-.7,0],[b,Y-.7,0],25.6,brown,1)
     for(const s of [-1,1]){k.beam([a,y-.08,s*7.8],[b,Y-.08,s*7.8],8.4,road,.3)
       // The girders at the edges and between road and walk.
       for(const [v,h] of [[12.8,3.2],[3.3,4.9]])for(const o of [-1.3,h/2,h])k.beam([a,y+o,s*v],[b,Y+o,s*v],.3,steel,o===h/2?.16:.38)}
     // People walk over the middle of the road, on planks.
     k.beam([a,y+4.2,0],[b,Y+4.2,0],4.9,wood,.22);for(const s of [-1,1])for(const o of [4.75,5.35])k.beam([a,y+o,s*2.45],[b,Y+o,s*2.45],.07,steel,.07)
   }
   if(near)for(let i=0;i<120;i++){
     const a=-526.5+i*8.775,b=a+8.775
     if(Math.abs(Math.abs((a+b)/2)-half)<8)continue
     for(const s of [-1,1]){k.beam([a,deck(a)-1.2,s*12.8],[b,deck(b)+3.1,s*12.8],.24,steel,.18);k.beam([a,deck(a)+3.1,s*12.8],[b,deck(b)-1.2,s*12.8],.24,steel,.18);k.beam([a,deck(a),s*3.3],[b,deck(b)+4.8,s*3.3],.2,steel,.16)}
   }
   for(const v of near?planes:[-12.3,12.3]){
     const n=near?36:12,at=i=>-end+i*2*end/n,u=i=>Math.abs(Math.abs(at(i))-half)<end/n?Math.sign(at(i))*half:at(i)
     for(let i=0;i<n;i++)k.bar([u(i),cable(u(i)),v],[u(i+1),cable(u(i+1)),v],near?.24:.8,rope)
     if(!near)continue
     const step=Math.abs(v)>5?7:10.5
     for(let x=-end+step*3;x<end-step*2;x+=step)if(Math.abs(Math.abs(x)-half)>9&&cable(x)>deck(x)+1.5)k.box(x,v,deck(x),cable(x),.08,.08,rope)
     // The stays run straight from the top of the towers, so they cross the hangers.
     for(const m of [-1,1])for(const s of [-1,1])for(let i=1;i<=13;i++){const x=m*half+s*(i*9.4+5);k.bar([m*half+s*4,top-1,v],[x,deck(x)+1,v],.05,rope)}
   }
   for(const m of [-1,1])k.at(m*half,0,0,90,()=>{
     // A tower looks along the bridge. It grows narrower in steps.
     k.box(0,0,-3,4,45,20,near?lime:granite);k.box(0,0,4,35,42.6,17.8,near?lime:granite)
     if(!near){for(const u of [-17.4,0,17.4])k.box(u,0,35,63,u?6.8:9,16,granite);k.box(0,0,62,84.3,41.5,16,granite);for(const s of [-1,1]){k.box(s*8.9,0,62,67,10,16.06,granite)}return}
     k.box(0,0,34.6,36,44,19,trim)
     for(const s of [-1,1])k.arch(s*9.1,7.6,36,62.5,76.6,18.2,10.3,15.2,granite,{kind:'pointed',rise:9.4,n:7,trim,out:.35})
     k.box(0,0,36,79.4,3.4,17.4,granite);for(const s of [-1,1]){k.box(s*18.9,0,36,78.4,3.4,17.2,granite);k.box(s*19.4,0,36,77.6,2.6,12,granite)}
     // Cornices, and the plates on which the cables lie.
     k.box(0,0,76.6,78.4,40.2,16.2,granite);k.box(0,0,78.4,79.6,42.4,18.2,trim);k.box(0,0,79.6,80.8,43.2,19,trim);k.box(0,0,80.8,83.2,41,16.8,granite);k.box(0,0,83.2,84.3,41.6,17.4,trim)
     for(let i=0;i<23;i++)for(const s of [-1,1])k.box((i-11)*1.85,s*8.75,77.3,78.4,.75,.9,trim)
     // Courses of the stone.
     for(const [y,Y,w,l,h] of [[5.5,34,42.66,17.86,1.9]])for(let q=y;q<Y;q+=h)k.box(0,0,q,q+.12,w,l,'limestone #857b69')
     k.close(0,45,0,()=>{for(let i=0;i<28;i++)for(const u of [-18.9,0,18.9])k.box(u,0,36.9+i*.95,36.93+i*.95,3.43,17.44,'granite-grey #7d725f')},45)
     k.box(0,0,36,38,3.8,18,trim);for(const s of [-1,1])k.box(s*18.9,0,36,38,3.8,17.8,trim)
   })
   // The anchorages: blocks of stone as large as churches.
   for(const m of [-1,1]){k.box(m*(end-.0)-m*18,0,0,28.6,36,36,near?granite:lime);k.box(m*end-m*18,0,16,17,near?36.02:36,36.6,trim);if(near)for(const s of [-1,1])for(let i=0;i<3;i++)k.at(m*end-m*(8+i*10),0,s*18.05,s>0?0:180,()=>k.filled(0,0,0,9,5.4,'granite-grey #4a443c',{deep:.1}))}
   // Lamps along the walk.
   if(near)for(let i=-12;i<=12;i++)for(const s of [-1,1]){const u=i*40+10;if(Math.abs(Math.abs(u)-half)<9)continue;k.cyl(u,s*2.5,deck(u)+4.2,deck(u)+7.6,.06,brown);k.lamp(u,deck(u)+7.7,s*2.5,.17)}
 }
}
