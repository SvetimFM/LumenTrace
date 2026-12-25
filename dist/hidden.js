// Solids of a standing city that are not there any more. Whoever takes a chair away
// overwrites its sixteen words in place: the tree over them stays as it is, so nothing
// has to be built, sorted or compiled again. Everybody who keeps a copy of the city (the
// card, the workers, the shadows, the walls for whoever walks) asks here what has changed
// since they made it.
const logs=new WeakMap(),none=[]
// How often this buffer has been written since it was built.
export const edition=buffer=>logs.get(buffer)?.length??0
// The solids that have changed since then, as places in the buffer.
export const changedSince=(buffer,n=0)=>n<edition(buffer)?[...new Set(logs.get(buffer).slice(n))]:none
export function rewrite(buffer,at,words){
 buffer.set(words,at)
 if(!logs.has(buffer))logs.set(buffer,[])
 logs.get(buffer).push(at)
}
// A speck a thousand kilometres under the ground. No ray meets it: the box of the tree
// that it hangs in is still where the chair was. It is a box and not nothing, because a
// size of zero is a division by zero in the kernels.
export const speck=Float32Array.of(0,-1e6,0,7,.001,.001,.001,1,0,0,0,0,0,0,0,1)
export const gone=(buffer,at)=>buffer[at+1]<-9e5
