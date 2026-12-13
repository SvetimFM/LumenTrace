// Helios-44 family. GOI optical data via Amarthgul/ZemaxSims. See credits.txt.
export const helios={name:'Helios-44M',focal:58,fStop:2,minFocus:.5,blades:8,surfaces:[
 [38.070,4.81,1.613002,29.5],[136.365,2.26,1,29.5],[25.330,9.07,1.613002,26.4],[-124.225,1.31,1.578297,23.2],
 [15.995,4.70,1,19.5],[0,4.63,0,19.15],[-16.620,1.32,1.578297,18.7],[66.085,6.25,1.613002,20.4],
 [-22.210,.50,1,21.2],[191.540,4.94,1.670899,24.7],[-52.725,0,1,24.7]
]};
export const profileSpec=p=>[p.name,p.focal,p.fStop,p.minFocus,p.surfaces.length+' surfaces · custom'];
function check(ok,msg){if(!ok)throw Error(msg)}
export function parseProfile(text,name='Imported'){
 check(typeof text==='string'&&text.length<=32768,'Profiles must be under 32 KB.');
 text=text.trim();let p;
 if(/^[{[]/.test(text)){
   try{p=JSON.parse(text)}catch{throw Error('Invalid JSON. Try the sample file.')}
   if(Array.isArray(p))p={surfaces:p}
 }else{
   const values=text.replace(/#[^\n]*/g,' ').trim().split(/[\s,]+/).map(Number);
   check(values.length%4===0,'Use four numbers per surface.');
   p={surfaces:Array.from({length:values.length/4},(_,i)=>values.slice(4*i,4*i+4))}
 }
 const rows=p?.surfaces;
 check(Array.isArray(rows)&&rows.length>=3&&rows.length<=16,'Use 3–16 surfaces including the iris.');
 let stops=0,n=1,x=1,slope=0,diam=0,total=0;
 const surfaces=rows.map((row,i)=>{
   check(Array.isArray(row)&&row.length===4&&row.every(Number.isFinite),'Surface '+(i+1)+' needs four finite numbers.');
   let [r,gap,eta,d]=row;
   check(gap>=0&&gap<=500&&d>=.1&&d<=250&&Math.abs(r)<=5000,'Check dimensions on surface '+(i+1)+'.');
   if(!r){
     check(eta===0&&n===1&&i>0&&i+1<rows.length,'The stop must be in air between elements.');
     stops++;diam=d/Math.abs(x)
   }else{
     check(Math.abs(r)>=d*.5&&eta>=1&&eta<=2.6,'Check index or radius on surface '+(i+1)+'.');
     slope=(n*slope-(eta-n)*x/r)/eta;n=eta
   }
   // Film spacing is solved from focus. Ignore the DAT nominal rear distance.
   if(i===rows.length-1)gap=0;
   x+=gap*slope;total+=gap;
   return [r,gap,eta,d]
 });
 check(stops===1&&n===1,'Use one iris and finish in air.');
 const f=-1/slope;
 check(f>=7&&f<=600&&x*f>1&&x*f<=700&&total<600,'A positive lens and accessible image plane are required.');
 const focal=p.focal??Math.round(f*10)/10,fStop=p.fStop??Math.round(10*f/diam)/10;
 const minFocus=p.minFocus??Math.max(.2,Math.ceil((f*3+total)/10)/100),blades=p.blades??0;
 check([focal,minFocus,fStop].every(Number.isFinite)&&Math.abs(focal-f)<.15*f&&fStop>=1&&fStop<=16&&minFocus>=.08&&minFocus*1000>f*1.5&&minFocus<=20,'Check focal length, f-stop or minimum focus.');
 check(blades===0||Number.isInteger(blades)&&blades>=3&&blades<=24,'Choose 3–24 iris blades or 0 for round.');
 return {name:String(p.name||name).replace(/[^\p{L}\p{N} ._+()-]/gu,'').trim().slice(0,30)||'Imported',focal,fStop,minFocus,blades,surfaces}
}

// Axial section through the actual spherical surfaces. The light travels left to right.
export function section(profile,stop){
 const rows=profile.surfaces;
 let x=0,shapes='',n=0;
 const extent=Math.max(...rows.map(t=>t[3]/2));
 const total=rows.reduce((a,r)=>a+r[1],0);
 const pad=extent*.38,axis=extent*1.12;
 function curve(at,row,dir){
   const [r,,,diam]=row;
   return Array.from({length:29},(_,j)=>{
     const y=dir*(j/14-1)*diam*.5;
     const sag=r?Math.sign(r)*(Math.abs(r)-Math.sqrt(Math.max(0,r*r-y*y))):0;
     return (at+sag).toFixed(3)+','+y.toFixed(3)
   }).join(' ')
 }
 for(let [i,row] of rows.entries()){
   const [r,gap,eta,diam]=row;
   if(r===0){
     const a=.5*diam*Math.min(1,profile.fStop/stop);
     shapes+='<path stroke="#ff955a" stroke-width="2.4" vector-effect="non-scaling-stroke" d="M '+x+' '+(-axis)+' V '+(-a)+' M '+x+' '+a+' V '+axis+'"/>'
   }else if(eta>1&&rows[i+1]){
     shapes+='<polygon points="'+curve(x,row,1)+' '+curve(x+gap,rows[i+1],-1)+'" fill="'+(n%2?'#6ebfe244':'#9aece334')+'" stroke="#bbebed" stroke-width="1.2" vector-effect="non-scaling-stroke"/>';n++
   }
   x+=gap
 }
 const caption=n+' elements · '+(profile.blades?profile.blades+' blades':'round iris');
 return '<div class="cutaway"><svg role="img" aria-label="Lens cross section from subject to film" viewBox="'+[-pad,-axis,total+2*pad,2*axis].join(' ')+'"><path stroke="#ffffff5e" stroke-dasharray="3 3" vector-effect="non-scaling-stroke" d="M '+(-pad)+' 0 H '+(total+pad)+'"/>'+shapes+'</svg><div><strong>'+profile.name+'</strong><small>'+profile.focal+' mm · ƒ/'+stop+'<br>'+caption+'<br>Near focus '+profile.minFocus+' m</small></div></div>'
}
