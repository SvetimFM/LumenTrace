// The topmost surface owns commands. A sheet can cover any instrument.
export function surfaceOf({busy,sheet,scope,orbit,ready}){
 if(busy||!ready)return 'locked'
 if(sheet)return 'sheet'
 if(scope)return 'scope'
 if(orbit)return 'orbit'
 return 'camera'
}
export function escapeAction({probe,subject,walk,pan,clean}){
 return probe?'probe':subject?'subject':walk?'walk':pan?'pan':clean?'clean':null
}
export function recordStep(trail,source,back){
 if(back===true)trail.pop()
 else if(Number.isInteger(back))trail.splice(back)
 else{
   if(trail.length>=8)trail.shift()
   trail.push(source)
 }
}
