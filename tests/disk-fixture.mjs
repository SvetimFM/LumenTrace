import {benchPane} from './return-fixture.mjs'
import {tree} from '../dist/streets.js'
import {indexCaps} from '../dist/rain-glass.js'

export const diskSetup={lightField:5,density:0,sheet:0,glassMM:2.4}
export function diskFixture(frame,budget=5,collimated=false){
 const {geometry,params}=benchPane(frame)
 // Shine through the centre of the pane onto a white district wall.
 // Synthetic pinhole. Orient the pane so that the sun is 36.87 degrees above the horizon.
 const source=tree([[0,1.4,.81192,17,.2,.2,.01,1,0,0,95,0,0,0,0,0]])
 const detail=indexCaps([{x:0,y:0,rx:2,ry:2,h:1,sx:0,sy:0,vx:0,vy:0}],0)
 detail[detail[4+detail[0]**2]+10]=0 // spherical control
 params.set([0,2,0,1,0,.8,.6],334)
 params.set([0,0,.004,0,0,0,1,1e7,.004],27)
 params[45]=.06;params[46]=.05
 params[6]=1;params[49]=0;params[52]=1;params[53]=0;params[54]=1
 params[3]=Math.PI;params[4]=Math.asin(.6)
 params[1032]=budget
 if(collimated)params[1098]=0
 return {geometry:{...geometry,source,detail},dynamic:tree([]),params}
}
