import {rainSettings,packRain} from './rain-glass.js?v=0e2865b371bb'
import {stageSettings,packStage} from './drape.js?v=0e2865b371bb';
export const gels=['Daylight','Tungsten','Straw','Ice','Cyan','Rose','Violet'];
const filters=[[1,.958,.915],[1,.50,.22],[1,.73,.36],[.42,.65,1],[.035,.73,1],[1,.075,.19],[.52,.16,1]];
export const papers=['Slate','Ink','Linen','Oxblood','Marine','Orchid'];
const paper=[[.058,.075,.094],[.002,.003,.007],[.47,.39,.285],[.159,.024,.032],[.014,.114,.16],[.134,.046,.142]];
export const rigs=['Rembrandt','Butterfly','Split','Gel study','High key'];
export function rig(index){
 const setup=[
 [[-52,35,1.5,48,0],[34,14,.18,70,3],[138,32,1.7,25,2]],
 [[0,46,1.45,48,0],[0,-31,.3,60,2],[-148,31,1.85,24,3]],
 [[-88,8,1.9,23,1],[42,-10,.04,62,3],[147,28,1.35,19,3]],
 [[-61,18,2.15,25,4],[54,8,1.35,34,5],[172,0,2.4,20,6]],
 [[-31,25,1.45,65,0],[29,9,.77,60,0],[155,36,2.1,60,0]]
 ][index];
 return {rig:index,backdrop:[0,3,1,5,2][index],lights:setup.map(([direction,elevation,intensity,size,gel])=>({direction,elevation,intensity,size,gel,range:1}))}
}
export function subjectSettings(type,seed){
 if(type===13)return rainSettings(seed)
 if(type===10)return stageSettings(seed);
 const face=type===8,macro=type===9;
 const settings=face?rig(seed===8808?0:seed%rigs.length):rig(0);
 if(!face)settings.rig=-1;
 if(!face){
   const [a,b,c]=settings.lights;
   Object.assign(a,{gel:2,intensity:1.25,size:32});Object.assign(b,{intensity:.42});
   Object.assign(c,{direction:127,elevation:45,intensity:2.25,size:18,gel:0})
 }
 return {type,seed,style:0,objects:[],...settings,lamp:0,wind:type===7?.5:0,...(type===7?{stiffness:1,damping:3.6,speed:1}:{}),
   target:face?[0,.045,0]:[0,0,0],yaw:face?-.13:0,pitch:macro?.38:0,
   distance:face?1.14:macro?.159:.56,lens:face?72:macro?95:58,stop:face?4:macro?11:2,
   optic:type===7?5:0,blades:type===7?8:0,focus:face?1.045:macro?.1568:.546}
}
export function packLights(s,a){
 if(s.type===13)return packRain(s,a)
 a.set(paper[s.backdrop],48);
 for(let [j,l] of s.lights.entries()){
   const az=l.direction*Math.PI/180,el=l.elevation*Math.PI/180,d=l.range;
   a.set([Math.sin(az)*Math.cos(el)*d,Math.sin(el)*d+(s.type===8?.045:0),-Math.cos(az)*Math.cos(el)*d,l.size*.005,
     ...filters[l.gel].map(x=>x*l.intensity),0],64+8*j)
 }
 if(s.type===10)packStage(s,a)
}
