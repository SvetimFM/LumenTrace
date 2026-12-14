const runs=[
 ['Street level, 28 mm Ideal zoom.',[1007.48,1029.18],[472.08,424.96],[614.45,702.01]],
 ['Elevated, 85 mm Ideal zoom with very close focus. The pupil requires a broader cone.',[645.13,466.33],[656.28,538.58],[863.68,698.04]],
 ['Elevated, 135 mm Ideal zoom focused at 295 m. The narrow field allows more pruning.',[731.78,363.09],[564.71,216.02],[360.46,245.81]],
 ['Elevated, 250 mm multi-element telephoto. Only traversal order changes.',[771.28,567.46],[446.07,410.52],[799.04,496.31]]
];
const names=['Shibuya','Times Square','Rialto'],buttons=[...document.querySelectorAll('button:not([data-photo])')];
function show(i){
 const [caption,...pairs]=runs[i],max=Math.max(...pairs.flat());
 buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
 document.getElementById('chart').innerHTML=pairs.map(([a,b],j)=>'<strong>'+names[j]+'<em>'+Math.round(100*Math.abs(1-b/a))+(b<=a?'% less time':'% more time')+'</em></strong>'+[a,b].map((v,k)=>'<div class="bar '+(k?'new':'')+'"><i style="width:calc((100% - 80px) * '+(v/max)+')"></i><span>'+v.toFixed(2)+' ms</span></div>').join('')).join('');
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
