// A still life in a moving city. All elements are editable street props.
import {appendEntity,maxDistrictProps} from './entity.js?v=1f299a82ae99'
import {edited,installEdits} from './world-edits.js?v=1f299a82ae99'
import {frameBasis,place} from './stage.js?v=1f299a82ae99';
export function afterRain(s,prior){
 if(s.key!=='tokyo')return s;
 if(prior){
   s.time=prior.time
   installEdits(s,prior)
 }
 const before=prior&&structuredClone(s)
 Object.assign(s,{preset:'after-rain',lens:52,stop:2.4,blades:8,focus:1.24,pitch:.024,shutter:1/160,
   ev:-.06});
 if(s.rainSetup||s.objects.some(o=>o.rainPart))return s
 if(s.objects.length+10>maxDistrictProps)throw RangeError('Too many district props')
 s.rainSetup=true
 if(!prior)s.time=3.64
 Object.assign(s,{rain:.95,neon:1.17,fill:.76})
 const [f,r,u]=frameBasis(s);
 const still={...s,inspect:null,objects:[]}
 function put(material,x,y,d,radius,gel=0,energy=0){
   const o=place(still,1200,630,600,315,null,material);
   ;[o.x,o.y,o.z]=s.target.map((a,j)=>a+d*(f[j]+x*r[j]+y*u[j]));
   Object.assign(o,{gel,energy,r:radius,rainPart:true})
   appendEntity(s,o)
 }
 put('Crystal',-.035,.012,1.42,.184);
 put('Chrome',.132,-.055,1.83,.062);
 put('Crystal',.215,.104,2.45,.055);
 put('Crystal',-.225,-.065,1.61,.046);
 put('Chrome',-.16,.126,1.96,.043);
 put('Crystal',-.19,.082,1.47,.015);
 put('Crystal',.104,.089,1.53,.022);
 put('Light',-.305,.062,1.36,.038,4,4.5);
 put('Light',.273,-.047,1.37,.048,5,4.6);
 put('Light',.138,.137,2.9,.024,2,3);
 if(before)edited(before,s)
 return s
}
