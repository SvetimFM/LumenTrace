// One set of land masks for the view from orbit and the walkable fallback.
import {planet,region,sound} from './earth-atlas.js?v=0528f819f64b'
export function make(w,h=w){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 return canvas.getContext('2d',{willReadFrequently:true})
}
function image(src){
 const i=new Image()
 i.src=src
 return i.decode().then(()=>i)
}
export function path(c,p,fill,width=0){
 c.beginPath();c.moveTo(p[0],p[1])
 for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
 if(width){c.strokeStyle=fill;c.lineWidth=width;c.stroke()}
 else{c.fillStyle=fill;c.fill()}
}
function soundMask(img){
 const c=make(img.width,img.height)
 c.drawImage(img,0,0)
 // Approximate the two lakes absent from the small-scale land polygons.
 c.setTransform(1024,0,0,-1536,123*1024,48*1536)
 path(c,[-122.27,47.75,-122.26,47.72,-122.285,47.69,-122.26,47.68,-122.28,47.64,-122.29,47.63,-122.285,47.58,-122.265,47.56,-122.25,47.53,-122.25,47.51,-122.23,47.53,-122.20,47.57,-122.20,47.59,-122.23,47.59,-122.25,47.62,-122.215,47.665,-122.23,47.696,-122.245,47.73,-122.26,47.76],'black')
 path(c,[-122.225,47.59,-122.24,47.58,-122.25,47.54,-122.225,47.55,-122.219,47.58],'white')
 path(c,[-122.347,47.65,-122.342,47.635,-122.335,47.626,-122.33,47.627,-122.328,47.638,-122.32,47.647,-122.325,47.65],'black')
 return c.canvas
}

// Wrangel Island straddles ±180°. Its unwrapped polygon otherwise fills
// almost an entire latitude band. Half-open land intervals from the same
// Natural Earth geometry, rescanned by optics/arctic.cjs at cell centres.
export const arcticRows=[
 [0,19,641,676,702,710,711,726,734,736,738,860,918,932,960,986,1024,1076,1086,1193,1194,1197,1198,1206,1207,1210,1213,1216,1217,1218,1219,1234,1416,1435,1448,1459,1463,1738,1739,1744,1747,1748,1749,1750,1752,1753,1757,1792,2637,2642,2643,2644,2647,2651,2652,2653,2655,2683,2820,2865,2881,2906,2920,2992,2999,3518,3551,3566,3583,3605,3608,3631,3641,3753,3755,3758,3759,3762,4094,4096],
 [0,22,642,662,665,669,702,711,712,715,728,861,918,931,954,956,961,988,1025,1082,1084,1198,1199,1205,1206,1210,1212,1213,1214,1217,1218,1236,1418,1421,1423,1432,1446,1454,1456,1757,1760,1792,1794,1801,2649,2651,2654,2685,2817,2866,2879,2904,2926,2992,2997,3520,3550,3571,3581,3609,3617,3761,4090,4096],
 [0,26,264,267,643,660,722,859,923,928,952,959,961,990,1027,1082,1083,1204,1206,1211,1213,1215,1217,1238,1443,1452,1453,1458,1461,1759,1762,1766,1768,1792,1794,1802,2642,2649,2650,2651,2655,2657,2658,2686,2812,2868,2883,2906,2930,2933,2935,2986,2996,3521,3550,3612,3619,3620,3622,3759,3761,3762,3763,3772,4087,4096],
 [0,29,262,272,644,656,715,860,951,991,1043,1046,1049,1076,1084,1195,1196,1215,1217,1238,1436,1439,1443,1449,1452,1455,1457,1755,1757,1758,1768,1801,2647,2653,2657,2687,2809,2871,2885,2913,2939,2984,2994,3524,3551,3617,3619,3756,3757,3774,4084,4096],
 [0,28,261,278,283,284,645,652,707,858,950,991,1049,1069,1072,1209,1210,1236,1434,1441,1454,1731,1732,1756,1770,1800,1953,1958,2339,2340,2341,2342,2648,2653,2663,2689,2808,2874,2886,2933,2938,2985,2995,3524,3548,3615,3619,3776,4082,4096],
 [0,24,259,277,282,288,703,858,951,991,1030,1033,1053,1066,1068,1081,1083,1207,1208,1228,1229,1231,1240,1245,1436,1440,1458,1459,1463,1731,1733,1752,1754,1756,1772,1794,1797,1801,1952,1957,2328,2330,2336,2343,2361,2363,2366,2367,2368,2370,2650,2652,2657,2661,2662,2692,2806,2874,2887,2934,2940,2941,2942,2985,2996,3529,3547,3778,3818,3843,4080,4096],
 [3,12,256,272,279,289,701,861,950,991,1033,1043,1054,1082,1084,1227,1228,1236,1238,1245,1455,1457,1460,1465,1468,1725,1731,1734,1735,1747,1749,1757,1773,1798,1799,1801,1949,1951,1952,1953,2321,2322,2328,2329,2338,2343,2359,2361,2362,2373,2651,2652,2659,2694,2805,2806,2808,2875,2889,2935,2941,2946,2947,2984,2997,3529,3546,3774,3804,3851,4081,4095]
]
function globeMask(source){
 // Prepare the same binary coverage for the atlas sampler, WebGL texture
 // and WASM film worker. Rows outside the seven bad scanlines are untouched.
 const c=make(source.width,source.height)
 c.drawImage(source,0,0)
 c.fillStyle='#000';c.fillRect(0,210,4096,arcticRows.length)
 c.fillStyle='#fff'
 arcticRows.forEach((runs,row)=>{
   for(let i=0;i<runs.length;i+=2)c.fillRect(runs[i],210+row,runs[i+1]-runs[i],1)
 })
 return c.canvas
}
let masks
export function coasts(){
 return masks??=Promise.all([image(planet),image(region),image(sound)]).then(([globe,nw,puget])=>({
   globe:globeMask(globe),region:nw,sound:soundMask(puget)
 })).catch(e=>{masks=null;throw e})
}
const clamp=x=>Math.max(0,Math.min(1,x))
function smooth(q){
 const x=clamp(q)
 return x*x*(3-2*x)
}
function inset(x,y){return smooth(Math.min(x,y,1-x,1-y)/.08)}
export function coverage(lat,lon,sample){
 const value=sample('globe',(180+lon)/360,(90-lat)/180)
 const a=(lon+132)/16,b=(54-lat)/12,t=inset(a,b)
 if(!t)return value
 const regional=(1-t)*value+t*sample('region',a,b)
 const x=lon+123,y=48-lat,k=inset(x,y)
 if(!k)return regional
 return (1-k)*regional+k*smooth((sample('sound',x,y)-.19)/.62)
}
export async function coastalLand(lat,lon){
 const atlas=await coasts(),c=make(1)
 const amount=coverage(lat,lon,(key,u,v)=>{
   const img=atlas[key]
   // Sample the same linearly filtered mask as the globe without keeping
   // a second copy of the atlas when travelling between scenes.
   c.drawImage(img,.5-u*img.width,.5-v*img.height)
   return c.getImageData(0,0,1,1).data[0]/255
 })
 return amount>.5
}
