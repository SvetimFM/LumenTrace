// A frame paints fewer points than the screen shows and moves them every time.
// Whatever the speed of a pan, the points of a few frames must cover every
// surface evenly. A fixed order of shifts runs in step with some speeds, and
// then half of a wall is never looked at.
import assert from 'node:assert/strict'
import {Shifts} from '../dist/sampling.js'
import {shares} from '../dist/transport.js'
const W=1026,H=684,g=10,places=[]
for(let i=0;i<7;i++)for(let j=0;j<5;j++)places.push([(i+.5)/7-.5,(j+.5)/5-.5])
// Evidence over the cell of a surface point, at 35 places of the picture,
// after a pan of v shown pixels a frame. Returned is its scatter over its mean.
function uneven(share,v,choose,frames=24){
  const w=Math.round(W*share),h=Math.round(H*share),focal=890*share,u=new Float32Array(1200)
  const axes=a=>[Math.sin(a),0,Math.cos(a),Math.cos(a),0,-Math.sin(a),0,1,0],turn=v*share/focal
  const moved=places.map(()=>[0,0]),sum=places.map(()=>new Float64Array(g*g))
  for(let f=0;f<frames;f++){
    u.set(axes(f*turn),1040);u.set(axes((f-1)*turn),1049);u[1039]=+(f>0);u[35]=1e4;u[1061]=u[1112]=focal
    const shift=choose(u,w,h,share,f)
    assert(shift.every(s=>s>=-.5&&s<.5),`A shift leaves its cell: ${shift}`)
    places.forEach(([px,py],k)=>{
      const x=px*w,y=py*h,d=[0,1,2].map(c=>u[1040+c]*focal+u[1043+c]*x-u[1046+c]*y),along=i=>d[0]*u[i]+d[1]*u[i+1]+d[2]*u[i+2]
      if(f){moved[k][0]+=x-focal*along(1052)/along(1049);moved[k][1]+=y+focal*along(1055)/along(1049)}
      for(let q=0;q<g*g;q++){
        let dx=shift[0]-moved[k][0]-(q%g+.5)/g,dy=shift[1]-moved[k][1]-(Math.floor(q/g)+.5)/g
        dx-=Math.round(dx);dy-=Math.round(dy)
        for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)sum[k][q]+=2**(-6.4*((dx+a)**2+(dy+b)**2)/share**2)
      }
    })
  }
  const each=sum.map(e=>{const m=e.reduce((a,b)=>a+b)/e.length;return Math.sqrt(e.reduce((a,b)=>a+(b-m)**2,0)/e.length)/m})
  return each.reduce((a,b)=>a+b)/each.length
}
const speeds=[0,.2,1,2.3,3,5,5.33,7.1,12]
const place=(i,base)=>{let sum=0;for(let part=1/base;i>0;i=Math.floor(i/base),part/=base)sum+=part*(i%base);return sum-.5}
for(const share of [shares[5],shares[3],1]){
  const chosen=speeds.map(v=>{const s=new Shifts();return uneven(share,v,(u,w,h,k)=>s.next(u,w,h,k))})
  const fixed=speeds.map(v=>uneven(share,v,(u,w,h,k,f)=>{const i=1+f%Math.ceil(8/share**2);return [place(i,2),place(i,3)]}))
  const most={[shares[5]]:.36,[shares[3]]:.22,1:.07}[share],mean=a=>a.reduce((s,v)=>s+v)/a.length
  assert(Math.max(...chosen)<most,`${share}: ${chosen.map(v=>v.toFixed(2))}`)
  assert(mean(chosen)<.8*mean(fixed),`${share}: no better than a fixed order, ${mean(chosen)} against ${mean(fixed)}`)
}
// A new view, another size: nothing of the old frames counts any more.
const s=new Shifts(),u=new Float32Array(1200);u.set([0,0,1,1,0,0,0,1,0],1040);u.set([0,0,1,1,0,0,0,1,0],1049)
u[35]=20;u[1061]=u[1112]=400;u[1039]=1
for(let i=0;i<30;i++)s.next(u,513,342,.5)
assert(s.past.length>4&&s.past.length<=16);s.next(u,600,400,.58);assert.equal(s.past.length,1)
s.next(u,600,400,.58);u[1039]=0;s.next(u,600,400,.58);assert.equal(s.past.length,1)
console.log('Shifted points cover moving surfaces evenly at every speed.')
