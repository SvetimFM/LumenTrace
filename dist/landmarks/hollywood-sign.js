// The Hollywood Sign. Nine letters of white steel, 45 feet high, on a slope below the top of
// Mount Lee. They follow the hill, so no two stand on the same height.
const white='corrugated-steel #eeece6|e9e7e0',back='galvanized-steel #a3a29c',earth='soil #8f7d5f|86745a|97866a',bush='leaf #59623a|66693f|4c5834',cement='concrete-cast #aaa496'
const H=13.7,t=2.9
// Strokes of a letter in shares of its width and height: a line, or a ring for the O.
const letters={H:[[0,0,0,1],[1,0,1,1],[0,.5,1,.5]],L:[[0,0,0,1],[0,0,1,0]],Y:[[.5,0,.5,.5],[.5,.45,0,1],[.5,.45,1,1]],W:[[0,1,.24,0],[.24,0,.5,.72],[.5,.72,.76,0],[.76,0,1,1]],
 O:[[.3,0,.7,0],[.7,0,1,.26],[1,.26,1,.74],[1,.74,.7,1],[.7,1,.3,1],[.3,1,0,.74],[0,.74,0,.26],[0,.26,.3,0]],D:[[0,0,0,1],[0,1,.66,1],[.66,1,1,.74],[1,.74,1,.26],[1,.26,.66,0],[.66,0,0,0]]}
// Letter, place along the slope, width, height of its foot, distance ahead. Seen from in front the H is on the left.
const word=[['H',49,8.6,4.2,-1.5],['O',36.2,10,2.6,.6],['L',24.7,8.2,1.4,1.4],['L',14,8.2,.4,1.6],['Y',2.9,9.6,0,1],['W',-10.1,12.4,.5,-.2],['O',-23.8,10,1.2,-1.6],['O',-35.8,10,2.2,-2.8],['D',-48.4,9.6,3.8,-4.4]]
export default {
 id:'hollywood-sign',name:'Hollywood Sign',words:'hollywood sign hollywoodland mount lee los angeles',city:'Los Angeles',country:'USA',
 at:[34.134099,-118.321652],heading:195,year:1978,foot:{w:110,l:20},sea:470,
 source:'Hollywood Sign Trust (letters of 45 feet, 1978, in steel; the word is about 350 feet long)',
 dims:[{what:'height of a letter, the Y',m:13.7,along:'y',in:{u:[-1.9,7.9],v:[.7,1.3]},from:0,to:40},{what:'length of the word',m:106.7,along:'u',from:12.7,to:17.8}],
 view:{eye:[30,-95,560],look:[0,8,0],lens:85,hour:9,near:[4,1.7,8]},deep:true,
 build(k){
   const near=k.level>0
   for(const [c,u,w,y,v] of word)k.at(u,y,v,0,()=>{
     // A letter reads from the front, where its left is on the right of the building.
     const p=(a,b)=>[(.5-a)*(w-t),t/2+b*(H-t)]
     for(const [a,b,A,B] of letters[c]){
       const [x,h]=p(a,b),[X,Y]=p(A,B),l=Math.hypot(X-x,Y-h),more=t/2
       // Every stroke is a flat box of sheets, longer by half its width at both ends.
       const d=[(X-x)/l*more*.96,(Y-h)/l*more*.96],slant=x!==X&&h!==Y
       if(slant)k.beam([x-d[0]*.4,h-d[1]*.4,0],[X+d[0]*.4,Y+d[1]*.4,0],near?.45:.6,white,t);else k.box((x+X)/2,0,Math.min(h,Y)-(h===Y?more:c==='O'||c==='D'&&a?0:more),Math.max(h,Y)+(h===Y?more:c==='O'||c==='D'&&a?0:more),h===Y?Math.abs(X-x)+(c==='O'||c==='D'?0:t):t,near?.45:.6,white)
     }
     if(!near)return
     // The frame behind: posts, struts to the slope, rails.
     for(const s of [-1,0,1]){const x=s*(w/2-1.2);k.bar([x,-1.5,-.6],[x,H-.6,-.6],.13,back);k.bar([x,H-2.4,-.6],[x,3.5,-7.5],.12,back);k.bar([x,H*.5,-.6],[x,1.6,-5],.1,back);k.cyl(x,-7.5,1.5,3.8,.45,cement);k.cyl(x,-.6,-2,0,.5,cement)}
     for(let i=0;i<5;i++)k.bar([-w/2+.6,1.4+i*2.7,-.45],[w/2-.6,1.4+i*2.7,-.45],.08,back)
   })
   // The slope that they stand on: it falls 38 degrees and is drier than green.
   const ground=(u,v)=>{const y=u>3?(u-3)**2*.0021:(u-3)**2*.0014;return y-.3-v*.62+Math.sin(u*.31+v*.2)*.35+Math.sin(u*.13-v*.37)*.4}
   const nu=near?22:4,nv=near?6:2,g=(i,j)=>{const u=-55+110*i/nu,v=-10+20*j/nv;return [u,ground(u,v),v]}
   for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)k.quad(g(i,j),g(i,j+1),g(i+1,j+1),g(i+1,j),earth)
   if(near)for(let i=0;i<120;i++){const u=-53+106*k.random(),v=-9+18*k.random(),r=.4+.9*k.random();if(Math.abs(v)<1.6)continue;k.ball(u,ground(u,v)+r*.3,v,r*1.2,r*.75,r,bush)}
   k.close(3,2,2,()=>{for(let i=0;i<9;i++)k.bar([3-1.4+i*.35,.05,1.24],[3-1.4+i*.35,5.4,1.24],.02,'corrugated-steel #d8d6cf')},30)
 }
}
