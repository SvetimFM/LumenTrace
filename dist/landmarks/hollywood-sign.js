// The Hollywood Sign. Nine letters of white steel, 45 feet high, on a slope below the top of
// Mount Lee. They follow the hill, so no two stand on the same height.
const white='painted-wood #f7f5ee|f3f0e8',back='galvanized-steel #a3a29c',cement='concrete-cast #aaa496'
const H=13.7,t=2.9
// Strokes of a letter in shares of its width and height: a line, or a ring for the O.
const letters={H:[[0,0,0,1],[1,0,1,1],[0,.5,1,.5]],L:[[0,0,0,1],[0,0,1,0]],Y:[[.5,0,.5,.5],[.5,.45,0,1],[.5,.45,1,1]],W:[[0,1,.24,0],[.24,0,.5,.72],[.5,.72,.76,0],[.76,0,1,1]],
 O:[[.3,0,.7,0],[.7,0,1,.26],[1,.26,1,.74],[1,.74,.7,1],[.7,1,.3,1],[.3,1,0,.74],[0,.74,0,.26],[0,.26,.3,0]],D:[[0,0,0,1],[0,1,.66,1],[.66,1,1,.74],[1,.74,1,.26],[1,.26,.66,0],[.66,0,0,0]]}
// Letter, place along the slope, width, height of its foot, distance ahead, turn: their outlines on
// the map, and the land below them. Seen from in front the H is on the left.
const word=[['H',47.8,8.6,-5,3.55,5],['O',35.2,10,-2.7,7.96,9],['L',22.6,8.2,1,6.66,-2],['L',13.3,8.2,1.3,5.87,-4],['Y',3.8,9.6,.7,5.39,-4],['W',-8.8,12.4,.5,1.57,-4],['O',-21.5,10,-1.5,1.18,2],['O',-34.2,10,-.9,.18,0],['D',-48.6,9.6,-4.8,5.95,7]]
export default {
 id:'hollywood-sign',name:'Hollywood Sign',words:'hollywood sign hollywoodland mount lee los angeles',city:'Los Angeles',country:'USA',
 at:[34.134099,-118.321652],heading:175,year:1978,foot:{w:112,l:24},stand:[3.8,5.4],sea:482,
 source:'Hollywood Sign Trust (letters of 45 feet, 1978, in steel; the word is about 350 feet long); OpenStreetMap (every letter); heights of the ground from public elevation tiles',
 dims:[{what:'height of a letter, the Y',m:13.7,along:'y',in:{u:[-1.3,8.9],v:[4.6,6.2]},from:.7,to:40},{what:'length of the word',m:106.7,along:'u',from:0,to:8}],
 view:{eye:[202,1.7,501],look:[0,6,0],lens:115,hour:12.5,near:[4,1.7,14]},deep:true,
 build(k){
   const near=k.level>0
   for(const [c,u,w,y,v,turn] of word)k.at(u,y,v,turn,()=>{
     // A letter reads from the front, where its left is on the right of the building.
     const p=(a,b)=>[(.5-a)*(w-t),t/2+b*(H-t)]
     for(const [a,b,A,B] of letters[c]){
       const [x,h]=p(a,b),[X,Y]=p(A,B),l=Math.hypot(X-x,Y-h),more=t/2
       // Every stroke is a flat box of sheets, longer by half its width at both ends.
       const d=[(X-x)/l*more*.96,(Y-h)/l*more*.96],slant=x!==X&&h!==Y
       if(slant)k.beam([x-d[0]*.4,h-d[1]*.4,0],[X+d[0]*.4,Y+d[1]*.4,0],near?.45:.6,white,t);else k.box((x+X)/2,0,Math.min(h,Y)-(h===Y?more:c==='O'||c==='D'&&a?0:more),Math.max(h,Y)+(h===Y?more:c==='O'||c==='D'&&a?0:more),h===Y?Math.abs(X-x)+(c==='O'||c==='D'?0:t):t,near?.45:.6,white)
     }
     if(!near){k.bar([0,H-2.4,-.6],[0,3.5,-7.5],.12,back);return}
     // The frame behind: posts, struts to the slope, rails.
     for(const s of [-1,0,1]){const x=s*(w/2-1.2);k.bar([x,-6,-.6],[x,H-.6,-.6],.13,back);k.bar([x,H-2.4,-.6],[x,3.5,-7.5],.12,back);k.bar([x,H*.5,-.6],[x,1.6,-5],.1,back);k.cyl(x,-7.5,1.5,6.2,.45,cement);k.cyl(x,-.6,-6,-.8,.5,cement)}
     for(let i=0;i<5;i++)k.bar([-w/2+.6,1.4+i*2.7,-.45],[w/2-.6,1.4+i*2.7,-.45],.08,back)
   })
   k.close(3.8,2,6,()=>k.at(3.8,.7,5.39,-4,()=>{for(let i=0;i<9;i++)k.bar([-1.4+i*.35,.05,.24],[-1.4+i*.35,5.4,.24],.02,'corrugated-steel #d8d6cf')}),30)
 }
}
