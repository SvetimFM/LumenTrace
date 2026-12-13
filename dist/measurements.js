const runs=[
 ['Street level, 28 mm Ideal zoom.',[306.44,290.79],[258.99,232.54],[151.34,140.07]],
 ['Elevated, 85 mm Ideal zoom with very close focus. The pupil requires a broader cone.',[304.56,250.28],[372.73,130.30],[395.68,358.08]],
 ['Elevated, 135 mm Ideal zoom focused at 295 m. The narrow field allows more pruning.',[137.24,80.92],[207.75,85.10],[168.49,128.72]],
 ['Elevated, 250 mm multi-element telephoto. Only traversal order changes.',[136.1,88.53],[214.03,110.37],[154.71,146.33]]
];
const names=['Shibuya','Times Square','Rialto'],buttons=[...document.querySelectorAll('button:not([data-photo])')];
function show(i){
 const [caption,...pairs]=runs[i],max=Math.max(...pairs.flat());
 buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
 document.getElementById('chart').innerHTML=pairs.map(([a,b],j)=>'<strong>'+names[j]+'<em>'+Math.round(100*(1-b/a))+'% less time</em></strong>'+[a,b].map((v,k)=>'<div class="bar '+(k?'new':'')+'"><i style="width:calc((100% - 80px) * '+(v/max)+')"></i><span>'+v.toFixed(2)+' ms</span></div>').join('')).join('');
 document.getElementById('caption').textContent=caption
}
buttons.forEach((b,i)=>b.onclick=()=>show(i));show(2)

const slider=document.getElementById('split'),pair=document.getElementById('pair');
slider.oninput=()=>pair.style.setProperty('--split',slider.value+'%');
const comparison=document.getElementById('comparison'),label=document.getElementById('leftLabel');
const frames=document.querySelectorAll('[data-photo]');
for(const button of frames)button.onclick=()=>{
 for(const b of frames)b.setAttribute('aria-pressed',String(b===button));
 comparison.src='motion/'+button.dataset.photo+'.webp';
 label.textContent=button.textContent;
 comparison.alt='Shibuya crossing, '+button.textContent
}
