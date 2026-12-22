// A lamp behind a transparent worker wing must be visible in motion
// and on the negative. Use the linked street and plant tables. The
// emitter changes colour while geometry, materials and seeds stay fixed.
import {tree} from '../dist/streets.js'
import {beeWing,garden,universe} from '../dist/continuum.js'
export function membrane({params},theme=1,limit=1){
 const seed=beeWing(garden(universe(8322)),1).seed
 const source=tree([[0,2,.18,13,.12,.12,.01,1,0,0,theme,0,0,0,0,0]])
 const detail=tree([[-.1,-.1,0,38,.1,.1,0,0,0,1,2,seed,.34,.38,.42,0]],0,true)
 const vertices=new Float32Array([[-.1,-.1],[0,.1],[.1,-.1]].flatMap(([x,y])=>[x,y,0,.43,0,0,-1,.13-2]))
 params.set([0,0,0,0,0,-.04,160,1e10,.04,0],27)
 params.set([0,2,0,0],552)
 params.set([1,0,2,.04,1,0,0,0],1084)
 params.fill(0,1800,1912)
 for(let k=1888;k<1912;k+=8)params.set([.24,1,-.2],k)
 // A unit-power source, no ambient, solar or weather contribution.
 params[6]=params[49]=params[51]=params[53]=0
 params[52]=1
 params[1032]=limit
 return {geometry:{source,detail,vertices},dynamic:tree([]),params}
}
