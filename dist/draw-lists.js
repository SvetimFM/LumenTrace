// What the rasterizer draws of a street, sorted by the pass that draws it
// (optics/sight.wgsl): 0 boxes, 1 flat triangles, 2 any other solid, 3 what is
// finer than a pixel. Without these lists every pass would run its vertex stage
// for every node of a tree, and nearly all of them would draw nothing.
const none=4,known=new WeakMap()
// The twin of shapeOf in optics/sight.wgsl.
export function shapeOf(type,detail){
  if(type===2||type===4||type===5||type===20||type===21||type===26)return 1
  if(type===9)return detail===129?3:2
  return type>=10&&type<=12||type===14||type===15||type===18||type>=22||type===7&&(detail===93||detail===95)?2:0
}
// The shape at every node of a tree whose solids lie in the packet `solids`.
function shapes(tree,solids){
  let all=known.get(tree)
  if(!all){
    all=new Uint8Array(tree[0])
    for(let j=0;j<all.length;j++){const leaf=tree[11+8*j];all[j]=leaf?shapeOf(solids[leaf+3],solids[leaf+10]):none}
    known.set(tree,all)
  }
  return all
}
// Writes the first n of `nodes`, or the whole tree, into `out` from `at` on:
// one shape after the other, each in the order of the tree. Returns where every
// shape starts, and the end of the last one.
export function sorted(tree,out,{solids=tree,nodes=null,n=tree[0],at=0}={}){
  const shape=shapes(tree,solids),count=[0,0,0,0,0]
  for(let i=0;i<n;i++)count[shape[nodes?nodes[i]:i]]++
  const starts=[at];for(let k=0;k<none;k++)starts.push(starts[k]+count[k])
  const next=starts.slice()
  for(let i=0;i<n;i++){const j=nodes?nodes[i]:i,k=shape[j];if(k<none)out[next[k]++]=j}
  return starts
}
// The nodes whose solids can touch a square, seen along the axis across `right`
// and `up`. x, y: its middle, half: half its width.
export function within(tree,[right,up],[x,y],half,out){
  const [a,b,c]=right,[d,e,f]=up,[A,B,C]=right.map(Math.abs),[D,E,F]=up.map(Math.abs)
  let n=0
  for(let j=0;j<tree[0];){
    const k=4+8*j,mx=(tree[k]+tree[k+4])/2,my=(tree[k+1]+tree[k+5])/2,mz=(tree[k+2]+tree[k+6])/2
    const hx=(tree[k+4]-tree[k])/2,hy=(tree[k+5]-tree[k+1])/2,hz=(tree[k+6]-tree[k+2])/2
    if(Math.abs(a*mx+b*my+c*mz-x)>half+A*hx+B*hy+C*hz||Math.abs(d*mx+e*my+f*mz-y)>half+D*hx+E*hy+F*hz){j=tree[k+3];continue}
    if(tree[k+7])out[n++]=j
    j++
  }
  return n
}
