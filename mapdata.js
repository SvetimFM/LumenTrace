import {VectorTile,PbfReader,tz} from './geo.js?v=1f299a82ae99'
export {spots} from './cities.js?v=1f299a82ae99'
export const rad=Math.PI/180,wrap=x=>((x+180)%360+360)%360-180;
export function project(lat,lon,z=14){return [(lon+180)/360*2**z,(1-Math.asinh(Math.tan(lat*rad))/Math.PI)*2**(z-1)]}
export function unproject(x,y,z=14){let n=2**z;return [Math.atan(Math.sinh(Math.PI*(1-2*y/n)))/rad,wrap(x/n*360-180)]}
export const meters=(lat,z=14)=>40075016.69*Math.cos(lat*rad)/2**z;
export function zone(lat,lon){try{return tz(lat,lon)}catch{return 'UTC'}}
export const timeLabel=h=>[Math.floor(h)%24,Math.floor(h*60+.001)%60].map(x=>('0'+x).slice(-2)).join(':');
let solarFormat,solarZone;
export function sunlight(s){
 let {lat,lon,date,hour}=s;
 s.zone=zone(lat,lon);
 if(solarZone!==s.zone){solarZone=s.zone;solarFormat=new Intl.DateTimeFormat('en-GB',{timeZone:s.zone,timeZoneName:'longOffset'})}
 const base=Date.parse(date+'T00:00:00Z')+hour*36e5,fmt=solarFormat;
 let instant=base;
 for(let i=0;i<2;i++){
    const parts=fmt.formatToParts(instant).find(p=>p.type==='timeZoneName').value.match(/([+-])(\d+):(\d+)/);
    s.offset=parts?(parts[1]==='-'?-1:1)*(+parts[2]+parts[3]/60):0;instant=base-s.offset*36e5
 }
 const d=instant/864e5-10957.5,g=(357.529+.98560028*d)*rad,L=(280.459+.98564736*d+1.915*Math.sin(g)+.02*Math.sin(g*2))*rad;
 let e=(23.439-.00000036*d)*rad,ra=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L)),dec=Math.asin(Math.sin(e)*Math.sin(L));
 let H=(280.4606+360.9856473663*d+lon)*rad-ra,phi=lat*rad;
 s.az=Math.atan2(-Math.sin(H),Math.tan(dec)*Math.cos(phi)-Math.sin(phi)*Math.cos(H));
 s.alt=Math.asin(Math.sin(phi)*Math.sin(dec)+Math.cos(phi)*Math.cos(dec)*Math.cos(H))
}
let template,cache=new Map();
export async function vector(x,y,z){
 let n=2**z;x=(x%n+n)%n;if(y<0||y>=n)return null;
 const k=z+'/'+x+'/'+y;if(cache.has(k))return cache.get(k);
 const request=(async()=>{
   if(!template)template=fetch('https://tiles.openfreemap.org/planet',{signal:AbortSignal.timeout(9000)}).then(r=>r.json()).then(data=>{
    const t=data.tiles[0];if(!t.startsWith('https://tiles.openfreemap.org/'))throw Error('Tile service unavailable');return t
   }).catch(e=>{template=null;throw e});
   const path=(await template).replace('{x}',x).replace('{y}',y).replace('{z}',z);
   const r=await fetch(path,{signal:AbortSignal.timeout(14000)});
   if(r.status===204)return null;
   if(!r.ok)throw Error('Could not load map tiles');
   return new VectorTile(new PbfReader(new Uint8Array(await r.arrayBuffer())))
 })();
 cache.set(k,request);if(cache.size>62)cache.delete(cache.keys().next().value);
 try{return await request}catch(e){cache.delete(k);throw e}
}
const widths={motorway:12,trunk:12,primary:11,secondary:9,tertiary:8,minor:5.8,service:3.6,residential:6,living_street:4.8,unclassified:5,track:3};
export const roadWidth=o=>o.brunnel==='tunnel'||o.access==='no'?0:(widths[o.class]||0)*(o.oneway?.72:1);
export function* features(tile,layer){
 let l=tile?.layers[layer];if(!l)return;
 for(let j=0;j<l.length;j++)yield l.feature(j)
}
export function inside(x,z,p){
 let yes=false;
 for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>z)!==(p[j+1]>z)&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])yes=!yes;
 return yes
}
