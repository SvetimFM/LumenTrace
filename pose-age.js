// M4 pilot. Entry k is the number of milliseconds for which the
// newest completed pose was older than k ms. The clock advances
// continuously between callbacks. Rebuild from docs/evidence/frame-age.json
// and check the area under each curve with tests/pose-age.mjs.
export const above={
 overlap:[3680,3680,3680,3680,3680,3680,3680,3680,3680,3680,3680,3680,3680,3680,3680,3680,3680,3680,3680,3680,3680,3680,3680,3680,3680,3680,3680,3680,3680,3680,3680,3679,3678,3677,3676,3675,3674,3673,3672,3671,3670,3669,3668,3666,3664,3661,3658,3655,3652,3646,3633,3583,3463,3330,3194,3058,2921,2785,2648,2509,2370,2231,2091,1951,1811,1670,1529,1388,1247,1107,968,829,690,551,412,278,162,94,69,58,50,42,35,28,22,19,17,15,13,11,9,8,7,6,5,4,3,2,1,0,0],
 late:[3718,3718,3718,3718,3718,3718,3718,3718,3718,3718,3718,3718,3718,3718,3718,3718,3718,3718,3718,3718,3718,3718,3718,3718,3718,3718,3718,3718,3718,3718,3715,3710,3695,3650,3573,3460,3334,3200,3065,2929,2793,2656,2518,2380,2242,2103,1964,1825,1685,1545,1405,1263,1121,979,836,695,555,421,305,221,168,144,126,111,97,84,73,64,56,48,40,33,26,20,15,10,7,4,2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
 single:[4483,4483,4483,4483,4483,4483,4483,4483,4483,4483,4483,4483,4483,4483,4483,4483,4483,4483,4483,4483,4483,4483,4483,4483,4483,4483,4483,4483,4483,4481,4452,4366,4257,4128,3992,3854,3715,3575,3435,3295,3155,3015,2875,2735,2595,2455,2315,2175,2035,1894,1752,1610,1468,1325,1182,1039,896,753,610,470,348,268,208,158,125,101,86,77,70,64,58,52,46,40,34,28,22,16,10,6,3,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
}
export function recency(fold){
 const limit=fold.querySelector('input'),out=fold.querySelector('output')
 const cursor=fold.querySelector('line')
 const series=Object.entries(above).map(([mode,bins])=>{
   const y=k=>100*(1-bins[k]/bins[0])
   const line=fold.querySelector('path.'+mode)
   line.setAttribute('d','M'+bins.map((_,i)=>i+','+y(i).toFixed(4)).join(' L'))
   const dot=fold.querySelector('i.'+mode),value=fold.querySelector('td.'+mode)
   return k=>{
     dot.style.top=y(k)+'%'
     dot.style.left=k+'%'
     value.textContent=(100-y(k)).toFixed(1)+'%'
   }
 })
 function change(){
   const k=+limit.value
   out.textContent=k+' ms'
   limit.setAttribute('aria-valuetext',k+' milliseconds')
   cursor.setAttribute('x1',k);cursor.setAttribute('x2',k)
   for(const f of series)f(k)
 }
 limit.oninput=change
 change()
 limit.disabled=false
}
