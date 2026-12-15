// Re-scan the seven rows crossed by the antimeridian edges of Wrangel
// Island. Run with world-atlas@2.0.2 and topojson-client installed.
const atlas=require('world-atlas/land-10m.json'),{feature}=require('topojson-client')
const polygons=feature(atlas,atlas.objects.land).features[0].geometry.coordinates
function scan(row,unroll){
 const y=90-(row+.5)*180/2048,mask=new Uint8Array(4096)
 for(const polygon of polygons){
   const crossing=unroll&&polygon[0].every(([x,y])=>Math.abs(x)>172&&y>70&&y<72)
   const intersections=[]
   for(const ring of polygon){
     for(let i=1;i<ring.length;i++){
       let [a,b]=ring[i-1],[c,d]=ring[i]
       if((b>y)===(d>y))continue
       if(crossing){if(a<0)a+=360;if(c<0)c+=360}
       const lon=a+(c-a)*(y-b)/(d-b)
       intersections.push(Math.round((lon+180)*4096/360))
     }
   }
   intersections.sort((a,b)=>a-b)
   for(let i=0;i<intersections.length;i+=2)
     for(let x=intersections[i];x<intersections[i+1];x++)mask[x%4096]=1
 }
 return mask
}
const rows=[]
for(let y=208;y<=219;y++){
 const before=scan(y,false),after=scan(y,true)
 const runs=[]
 for(let x=0;x<4096;x++)if(after[x]!== (after[x-1]||0))runs.push(x)
 if(after[4095])runs.push(4096)
 console.error(y,before.reduce((a,b)=>a+b),after.reduce((a,b)=>a+b),runs.length)
 if(y>=210&&y<=216)rows.push(runs)
}
// Regenerate the numerical scanlines or verify the checked-in values.
if(process.argv.includes('--check'))import('../dist/earth-coast.js').then(({arcticRows})=>{
 require('node:assert/strict').deepEqual(rows,arcticRows)
})
else console.log(rows.map(r=>JSON.stringify(r)).join(',\n '))
