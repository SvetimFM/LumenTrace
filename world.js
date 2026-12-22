import {lensCentre} from './spatial.js?v=2dd5bd0e76d4'
import {packWater} from './water.js?v=2dd5bd0e76d4'
import {packetSize} from './practical.js?v=2dd5bd0e76d4'
import {authored,environment} from './environments.js?v=2dd5bd0e76d4'
import {projectObjective} from './objective.js?v=2dd5bd0e76d4'
import {here} from './continuum.js?v=2dd5bd0e76d4'
import {intrinsicSite,packDistrictCoats} from './surface-material.js?v=2dd5bd0e76d4'
import {packSite,surfaceGate} from './surface-frame.js?v=2dd5bd0e76d4'
import {imageScale,zoomSpec} from './zoom.js?v=2dd5bd0e76d4';
import {packStreet} from './stage.js?v=2dd5bd0e76d4';
import {stripDirections} from './sampling.js?v=2dd5bd0e76d4';
import {helios} from './profiles.js?v=2dd5bd0e76d4';
import {subjectSettings,packLights} from './lighting.js?v=2dd5bd0e76d4';
export const formats=[
  ['Full frame',36,24,24,2.1],['APS-C',23.5,15.6,26,2.3],['Micro 4/3',17.3,13,20,2.6],['1-inch',13.2,8.8,20,3.2],['Medium format',43.8,32.9,50,2.0],['Monochrome',36,24,40,1.4]
];
export const glass=[
 ['Ideal zoom',0,1,.2,zoomSpec+' · ideal optics'],
 ['Double Gauss',50,2,.45,'Tronnier · 6 elements'],
 ['Wide angle',22,4,.25,'Nakamura · 7 elements'],
 ['Telephoto',250,5.6,1.7,'Sigler · 4 elements'],
 ['Fisheye',10,4,.2,'Müller · 6 elements'],
 ['Helios-44M',58,2,.5,'6 elements · 8 blades']
];
export function filmScale(s,w,h){
 const d=s.inspect
 if(d?.distance&&d.field)return Math.max(w,h)*d.distance/d.field
 const [,a,b]=formats[s.sensor||0];return Math.max(Math.max(w,h)/a,Math.min(w,h)/b)*s.lens*imageScale(s)*(s.inspect?.ratio||1)
}
export const palettes=[
  // zenith, clouds, horizon, key, underwater scatter
  [[.008,.065,.205],[1.15,.245,.196],[2.12,.71,.203],[1,.475,.12],[.004,.035,.06]],
  [[.006,.014,.062],[.255,.025,.152],[.115,.103,.293],[.23,.76,1],[.002,.008,.023]],
  [[.019,.072,.12],[.15,.67,1.32],[.092,.126,.237],[1,.23,.095],[.008,.028,.035]],
  [[.012,.105,.197],[.198,.377,.615],[1.28,.89,.645],[1,.832,.58],[.014,.114,.135]],
  [[.045,.02,.17],[.4,.17,.72],[.95,.42,.49],[1,.47,.208],[.033,.023,.119]],
  [[.014,.014,.036],[.02,.235,.295],[.122,.14,.3],[1,.255,.07],[.004,.012,.019]],
  [[.048,.024,.055],[1.38,.261,.15],[.154,.073,.17],[.105,.83,1.32],[.029,.012,.061]],
  [[.006,.018,.055],[.05,.245,.264],[.714,.665,.432],[1,.63,.292],[.008,.065,.06]],
  [[.048,.21,.42],[.31,.57,.81],[.94,1.11,1.14],[1,.96,.84],[.002,.038,.055]],
  [[.052,.08,.29],[.9,.5,.41],[1,.74,.41],[1,.72,.52],[.047,.012,.013]],
  [[.002,.003,.008],[.016,.33,1.3],[.15,.18,.42],[1,.12,.028],[.001,.002,.007]],
  [[.012,.003,.023],[.49,.045,1.22],[.08,.17,.42],[.016,1,.75],[.004,.002,.009]]
];
export const worlds=['Glass tide','Neon rain','Light studio','Blue hour','Sun pool','Afterglow'];
export const forms=['Sphere','Prism','Cube','Gem'];
export const materials={
 'Crystal':[0,1.52,0,[.092,.047,.036],.013],
 'Lagoon':[0,1.54,0,[3.7,.62,.32],.018],
 'Rose':[0,1.52,0,[.14,3.3,1.58],.014],
 'Amber':[0,1.58,0,[.11,1.9,5],.021],
 'Violet':[0,1.63,0,[1.4,3.1,.21],.027],
 'Frost':[0,1.51,.17,[.32,.17,.048],.017],
 'Chrome':[1,0,.003,[.92,.95,.985],0],
 'Gold':[1,0,.013,[1,.62,.22],0],
 'Porcelain':[2,0,.076,[.73,.78,.87],0],
 'Obsidian':[1,0,.08,[.052,.068,.11],0]
};
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const rng=s=>()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296};
export const startSeed=48713;
export function object(x,y,z,r,form=0,material='Crystal',angle=.3){
  let m=materials[material];return {x,y,z,r,form,material,angle,ior:m[1],rough:m[2]}
}
export function changeMaterial(o,m){
  o.material=m;o.ior=materials[m][1];o.rough=materials[m][2]
}
export function generate(type=0,seed=startSeed){
  if(environment(type)?.initial)return authored(type,seed)
  if(type>=7)return {...generate(0,seed),...subjectSettings(type,seed)};
  const random=rng(seed),pick=a=>a[Math.floor(random()*a.length)],rand=(a,b)=>a+(b-a)*random();
  const first=type===0&&seed===startSeed;
  const s={type,seed,style:first?0:type+(random()<.36?4:0),az:first?-.16:rand(-.29,.29),alt:first?.051:rand(.027,.15),sunR:type===1?.009:rand(.011,.025),power:1,
     wind:[.42,.33,.014,.17,.57,.092][type],poolDepth:.27,water:0,liquid:1.333,polar:-1,disp:0,blades:0,
     yaw:0,pitch:.048,distance:2.53,target:[-.044,.245,0],
     lens:55,stop:4,focus:2.278,shutter:1/250,iso:100,wb:5400,time:0,ev:0,auto:true,objects:[],film:0};
  const add=(...a)=>s.objects.push(object(...a));
  if(type===4){
    s.poolDepth=rand(.09,.29);s.style=random()<.78?8:9;s.pitch=rand(.61,1.14);s.az=rand(-2.6,2.6);s.alt=rand(.75,1.34);
    s.target=[0,.12,0];s.focus=2.35;s.stop=5.6;s.sunR=.006;
    if(seed===1558){
      s.style=8;s.pitch=.84;s.az=-1.53;s.alt=.843;s.wind=1.15;s.power=1.39;s.poolDepth=.09;s.target=[.055,.072,.02];
      add(-.158,.214,.11,.178,0,'Crystal');add(.283,.062,-.09,.117,0,'Amber');
      add(-.409,.032,-.124,.088,0,'Chrome');add(.411,.143,.241,.077,3,'Lagoon');
      add(.385,.017,.081,.046,0,'Crystal');add(-.291,.045,.345,.053,0,'Rose');
      return s
    }
  }
  if(type===5){
    s.style=random()<.5?10:11;s.alt=rand(.06,.39);s.az=rand(-1,1);
    if(seed===7107){
      s.style=10;s.pitch=.091;s.alt=.25;
      add(0,.284,0,.235,3,'Crystal',.39);
      for(let j=-4;j<=4;j++)if(j) add(j*.128,.06+.067*Math.cos(1.3*j),.27*Math.sin(j*1.8),.069,0,j%2?'Chrome':'Crystal');
      return s
    }
  }
  if(first){
    s.sunR=.014;s.alt=.071;s.pitch=.024;s.wind=.59;s.az=-.172;s.target=[-.023,.255,0];
    add(.05,.281,0,.25);
    add(-.347,.087,.064,.101,0,'Chrome');
    add(.412,.055,-.28,.093,0,'Rose');
    add(.352,.389,.03,.042,0,'Lagoon');
    add(-.26,.36,-.25,.039);
    add(-.46,.08,-.37,.039);
    add(.535,.186,.13,.025,0,'Chrome');
    add(.291,.128,-.344,.019);
    add(-.281,.163,-.011,.018);
    add(-.341,.406,-.24,.012);
    add(.448,.312,.114,.013);
    return s
  }
  if(type!==4&&seed%9>=5&&![2919,4200,7878].includes(seed)){
    // Additional arrangements with space between the subjects and distinct silhouettes.
    let variant=seed%9;
    const tone=pick(['Amber','Lagoon','Violet','Rose','Crystal']);
    const metal=pick(['Chrome','Gold','Obsidian']);
    if(variant===5){
      // Arcade of glass and metal beads
      let steps=pick([11,13,15]),rad=rand(.35,.48),angle=rand(-.62,.62);
      for(let j=0;j<steps;j++){
        const a=Math.PI*j/(steps-1),x=Math.cos(a)*rad;
        add(x*Math.cos(angle),Math.sin(a)*rad+.034,x*Math.sin(angle),rad*1.45/(steps-1),0,j%3===0?metal:j%3===1?tone:'Crystal')
      }
      add(0,.107,0,.113,pick([0,3]),'Crystal')
    }else if(variant===6){
      // Corridor with a vanishing point
      let step=rand(.24,.34),shape=pick([1,2,3]);
      for(let j=0;j<9;j++){
        for(let sign of [-1,1]){
          let r=rand(.077,.108);
          add(.29*sign,r*1.12+Math.pow(j/8,1.8)*.45,j*step-1,r,shape,j%2===0?tone:metal,sign*j*.32)
        }
      }
      add(0,.23,0,.131,0,'Crystal');
      s.pitch=.025;s.lens=pick([40,50,65]);s.focus=2.40
    }else if(variant===7){
      // Suspended cut stones
      let n=pick([4,5]),phase=rand(0,Math.PI);
      for(let x=0;x<n;x++)for(let z=0;z<n;z++){
        let h=.263+.206*Math.sin((x*.55+z*.88)+phase);
        add((x-(n-1)*.5)*.217,h,(z-(n-1)*.5)*.33,.079,z%2?0:3,pick(['Crystal',tone,metal,'Crystal']),x*.55-z*.36)
      }
      s.yaw=.44;s.pitch=rand(.11,.45);s.stop=2.8;
    }else{
      // A close, oblique portrait of a faceted object
      add(.015,.202,0,.229,pick([1,3]),tone,rand(.1,1.38));
      for(let i=0;i<10;i++)add((i-5)*.143,.11+.074*Math.sin(i*1.7),.46+rand(.1,.47),rand(.025,.068),0,i%2?'Crystal':metal);
      add(-.24,.029,-.233,.041,0,metal);
      s.distance=1.37;s.focus=1.19;s.pitch=.12;s.target=[0,.17,0];s.lens=pick([42,47,50])
    }
    return s
  }
  let shape=pick(type===2?[0,1,1,2,3]:[0,0,0,1,2,3]),r=rand(.195,.292);
  let dominant=pick(['Crystal','Crystal','Lagoon','Amber','Rose','Violet','Chrome']);
  if(type===1){s.pitch=.029;s.power=1.5}
  if(type===2){s.pitch=rand(.03,.16);s.disp=1;}
  if(type===3){s.wind=.09;s.pitch=.066}
  let motif=Math.floor(random()*4);
  let x=rand(-.127,.128),y=r*rand(.83,1.46);
  if(motif===2){
    r=rand(.13,.19);let gap=r*1.26;
    for(let j=-1;j<=1;j++)
      add(j*gap*1.67,j===0?r*1.4:r*.92,j*.17,r*(j===0?1:.75),j===0?shape:pick([0,0,2]),j===0?'Crystal':pick([dominant,'Chrome','Gold']),rand(-2,2));
  }else if(motif===3){
    r=.148;let n=7+Math.floor(random()*4);
    for(let j=0;j<n;j++){
      let a=j*2.4+rand(-.08,.08),k=1-j/(n+2);
      add(.235*Math.cos(a)*k,.084+j*.055,.28*Math.sin(a)*k,r*k*.82,j%2===0?0:shape,pick(['Crystal',dominant,'Chrome','Gold']),a)
    }
  }else{
    add(x,y,0,r,shape,dominant,rand(-2,2));
    if(motif===1)add(x<0?.395:-.395,.145,.13,.159,pick([0,1,2]),pick(['Crystal','Gold','Chrome']),random()*2);
  }
  let n=3+Math.floor(random()*13);
  for(let j=0;j<n;j++){
    let radius=rand(.012,j<3?.142:.058);
    for(let k=0;k<15;k++){
      let x=rand(-.67,.67),z=rand(-.5,.36),y=random()<.48?radius*.86:rand(.07,.54);
      if(s.objects.every(o=>Math.hypot(o.x-x,o.y-y,o.z-z)>(radius+o.r)*1.13)){
        add(x,y,z,radius,j<2?pick([0,0,2,3]):0,pick(['Crystal','Crystal','Lagoon',dominant,'Chrome','Gold']),rand(0,3));break
      }
    }
  }
  return s
}
export function pack(s){
  let a=new Float32Array(packetSize(s.type===6?s.objects.length+4:0));
  a.set([s.seed,s.type===3?0:s.type,s.style,s.az,s.alt,s.sunR,s.power,s.wind,s.water,s.liquid,s.disp,s.blades,...palettes[s.style].flat(),
  s.yaw,s.pitch,s.distance,...s.target,s.lens,s.stop,s.focus,s.shutter,s.objects.length,s.time]);
  if(s.type===6&&s.distance)a.set([0,...lensCentre(s)],29)
  // The final focus detent represents infinity. At 2,400 mm even
  // 1 km leaves a visible circle of confusion when aiming at the sky.
  if(!s.optic&&s.focus>=999)a[35]=1e7;
  a[43]=!(s.polar>=0)?-1:s.polar*Math.PI/180;
  a[44]=s.poolDepth??.27;
  a.set([...formats[s.sensor||0].slice(1,3),s.optic||0],45);
  if(s.inspect){
    // Use one projection for picks, previews, motion reprojection and film.
    const {distance,field,ratio}=s.inspect
    if(distance&&field){
      // Inspection is a physical window at the selected depth. The short
      // side crops that window, even at a square or portrait output. Undo
      // the close-focus magnification already applied by the ray generator.
      a[45]=a[46]=s.lens*field*imageScale(s)/distance/(s.inspect.base?.through?.[13]??1)
    }else{a[45]/=ratio;a[46]/=ratio}
    const d=s.inspect,t=d.deep?d.relay??1:0
    if(s.optic&&d.base&&distance&&field){
      // Retain the physical glass and mechanical stop. The relay can
      // sample a smaller virtual pupil behind it. The WASM prescription
      // solver supplies the same chief-ray correction to both backends.
      a[1328]=t
      if(d.amount||d.panX||d.panY||s.focus!==d.base.focus){
        const [x,y]=surfaceGate(s)
        const residual=d.base.offset?(1-d.relay)*field/d.base.field:0
        a[1329]=distance
        a.set([x,y,x*field+residual*(d.base.offset?.[0]||0),y*field+residual*(d.base.offset?.[1]||0)],1336)
      }
    }else if(t)a[34]=t===1?1e9:s.stop/(1-t)
  }
  packSite(s,a)
  packWater(s,a)
  a.set(stripDirections,1164);
  a[1032]=s.bounces??10;
  // Projected radius of the district sun, matching the sky disc.
  // A zero radius retains a collimated source for optical checks.
  if(s.type===6||s.type===7||s.type===13)a[1098]=Math.sin(.00465);
  if(s.optic>=5){
    const p=s.optic===5?helios:s.profile;
    a[47]=5;a[1080]=p.surfaces.length;a[1081]=p.fStop;
    a.set(p.surfaces.flat(),1100)
  }
  if(s.type>=7)packLights(s,a);
  if(s.type===8)a.set(intrinsicSite(s,-4,30),1402)
  if(s.type===6){packStreet(s,a);packDistrictCoats(s,a);return a}
  if(s.type<6){
    const world=here(s),coat=id=>intrinsicSite(s,id,id,0,null,world)
    a.set([...coat(-1),...coat(-3),...coat(-5)],1402)
    s.objects.forEach((o,i)=>{
      const [mat,,,tint,spread]=materials[o.material]
      a.set([o.x,o.y,o.z,o.r,o.form,mat,o.ior,o.rough,...tint,o.angle,spread,...coat(i)],48+i*16)
    })
  }
  return a
}
export {engine} from './lens-module.js?v=2dd5bd0e76d4'
export function exposure(s){
  const bias=Math.log2(s.shutter*250*s.iso/100*16/(s.stop*s.stop));
  return (s.auto?(s.inspect?.meter||0):bias-(s.polar>=0?1:0))+s.ev
}
const lut=Uint8Array.from({length:8192},(_,i)=>{
  const v=i/1024,y=v*(2.51*v+.03)/(v*(2.43*v+.59)+.14);
  return Math.round(255*Math.pow(Math.min(y,1),.455))
});
export function reconstruct(sums,w,h,n,s,scratch=null){
  if(s.specimen)return sums
  // A small sensor filter softens high-variance highlights without clipping them first.
  if(n>1&&n<32){
    let amount=(s.type===1?.78:s.disp>0?.43:.34)*Math.min(1,8/n);
    const filtered=scratch?.length===sums.length&&scratch!==sums?scratch:new Float32Array(sums.length),stride=w*3;
    filtered.set(sums);
    for(let row=1;row<h-1;row++)for(let i=row*stride+3;i<(row+1)*stride-3;i++){
      let sides=sums[i-3]+sums[i+3]+sums[i-stride]+sums[i+stride];
      let diag=sums[i-stride-3]+sums[i-stride+3]+sums[i+stride-3]+sums[i+stride+3];
      filtered[i]=sums[i]*(1-amount*.75)+amount*(2*sides+diag)/16
    }
    sums=filtered
  }
  return sums
}
// A defocused light can hit just one pupil sample. An isolated estimate
// has less credibility than a supported contour. Reduce its influence in
// the viewfinder only. The shutter and negative still see the original sum.
export function windowPreview(sums,w,h,n,s,scratch=null){
  if(s.type!==13||!(s.lightField>=3)||n<2||n>=48||w<3||h<3)return null
  // Approximate infinity blur radius in pixels. Return to the normal
  // sensor reconstruction as focus moves away from the pane.
  const [,a,b]=formats[s.sensor||0]
  const scale=Math.max(Math.max(w,h)/a,Math.min(w,h)/b)
  const radius=scale*s.lens*s.lens/(2*s.stop*Math.max(1,1000*s.focus-s.lens))
  const blend=clamp((radius-2)/3,0,1)*clamp((48-n)/32,0,1)
  if(!(blend>0))return null
  const out=scratch?.length===sums.length&&scratch!==sums?scratch:new Float32Array(sums.length)
  const stride=w*3,offsets=[-stride-3,-stride,-stride+3,-3,3,stride-3,stride,stride+3]
  const sharp=3+.4*n
  out.set(sums)
  for(let y=1;y<h-1;y++)for(let i=y*stride+3;i<(y+1)*stride-3;i+=3){
    const r=sums[i],g=sums[i+1],b=sums[i+2],l=.25*(r+2*g+b)+.06*n
    let R=0,G=0,B=0,support=0
    for(let j=0;j<8;j++){
      const q=i+offsets[j],u=sums[q],v=sums[q+1],t=sums[q+2]
      const dr=r-u,dg=g-v,db=b-t,total=l+.25*(u+2*v+t)
      const range=1+sharp*.25*(dr*dr+2*dg*dg+db*db)/(total*total)
      const weight=(j===0||j===2||j===5||j===7?Math.SQRT1_2:1)/(range*range)
      R+=weight*u;G+=weight*v;B+=weight*t;support+=weight
    }
    const center=clamp(.7*(support-1),0,2)
    const gain=blend/Math.max(1e-12,support+center)
    out[i]=r+gain*(R-support*r)
    out[i+1]=g+gain*(G-support*g)
    out[i+2]=b+gain*(B-support*b)
  }
  return out
}
export function develop(image,sums,w,h,n,s,top=0,fullHeight=h,band=false,fast=false,scratch=null,sampled=false){
  if(s.specimen&&!band&&!sampled)sums=projectObjective(sums,w,h,s.specimen)
  const preview=!band&&!sampled&&!fast?windowPreview(sums,w,h,n,s,scratch):null
  sums=preview??reconstruct(sums,w,h,n,s,scratch)
  const [,width,height,mp,read]=formats[s.sensor||0];
  const pitch=Math.sqrt(width*height/mp),mono=s.sensor===5;
  // Model a representative photosite in linear light. One unit at ISO 100
  // corresponds to 880 electrons per square micron in the illustrative profiles.
  const electrons=880*pitch*pitch*(mono?1.55:1)*100/s.iso;
  const adu=sampled?0:798/electrons,variance=read*read*adu*adu;
  const grain=s.film===1?7:0;
  let ev=2**(sampled?s.ev:exposure(s))/n,wb=(s.wb-5400)/3400;
  const gains=sampled&&mono?[ev,ev,ev]:[ev*(1+.34*wb),ev,ev*(1-.47*wb)];
  for(let y=0,p=0,o=0;y<h;y++){
    let dy=(y+top-fullHeight*.5)/fullHeight;
    for(let x=0;x<w;x++,p+=3,o+=4){
      let dx=(x-w*.5)/w,f=sampled?798:798*(1-1.06*(dx*dx+dy*dy));
      let r=sums[p]*gains[0]*f,g=sums[p+1]*gains[1]*f,b=sums[p+2]*gains[2]*f;
      if(s.film===1){r*=1.1;g*=.98;b=b*.9+6}
      if(s.film===2||mono){let v=r*.24+g*.68+b*.08;r=g=b=v}
      if(s.film===3&&!mono){r=r*1.1+4;g*=.94;b=b*.79+23}
      if(fast||sampled&&!grain){
        image[o]=lut[Math.min(8191,r|0)];image[o+1]=lut[Math.min(8191,g|0)];
        image[o+2]=lut[Math.min(8191,b|0)];image[o+3]=255;continue
      }
      // Repeatable, approximately normal noise with shared luminance and a color component.
      let seed=Math.imul((p+top*w*3+455)^s.seed,0x9E3779B1);
      seed=Math.imul(seed^(seed>>>16),0x7feb352d);
      const z=(seed^(seed>>>15))>>>0;
      const lum=((z&255)+((z>>>8)&255)+((z>>>16)&255)+(z>>>24)-510)*.006766;
      const common=lum*(mono?1:.89);
      const nr=common+(mono?0:((z&255)-(z>>>24))*.00435);
      const ng=common+(mono?0:(((z>>>8)&255)-((z>>>16)&255))*.00435);
      const nb=common+(mono?0:((z>>>24)-(z&255))*.00435);
      r+=nr*Math.sqrt(Math.max(0,r)*adu+variance);
      g+=ng*Math.sqrt(Math.max(0,g)*adu+variance);
      b+=nb*Math.sqrt(Math.max(0,b)*adu+variance);
      image[o]=lut[Math.max(0,Math.min(8191,r|0))]+grain*lum;
      image[o+1]=lut[Math.max(0,Math.min(8191,g|0))]+grain*lum;
      image[o+2]=lut[Math.max(0,Math.min(8191,b|0))]+grain*lum;
      image[o+3]=255
    }
  }
  if(!band&&!fast&&s.type===6&&s.alt<.16)halation(image,w,h);
}

// Small separable glow buffer, computed at one sixth the image dimensions.
export function halation(img,w,h){
 let W=Math.ceil(w/6),H=Math.ceil(h/6),A=new Float32Array(W*H*3),B=new Float32Array(A.length);
 for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){
   let o=4*(x+w*y),e=Math.max(img[o],img[o+1],img[o+2]);
   if(e<160)continue;
   let j=(Math.floor(x/6)+W*Math.floor(y/6))*3,k=(e-160)/1400;
   for(let c=0;c<3;c++)A[j+c]+=k*img[o+c]
 }
 for(let step of [3,W*3,3,W*3]){
   for(let j=0;j<A.length;j++)B[j]=.34*A[j]+.23*((A[j-step]||0)+(A[j+step]||0))+.10*((A[j-2*step]||0)+(A[j+2*step]||0));
   [A,B]=[B,A]
 }
 for(let y=0,o=0;y<h;y++){
   let iy=Math.floor(y/6),b=y/6-iy;
   for(let x=0;x<w;x++,o+=4){
     let ix=Math.floor(x/6),a=x/6-ix,j=3*(ix+iy*W),l=ix+1<W?3:0,t=iy+1<H?3*W:0;
     for(let c=0;c<3;c++,j++)img[o+c]+=((1-a)*A[j]+a*A[j+l])*(1-b)+b*((1-a)*A[j+t]+a*A[j+t+l])
   }
 }
}
