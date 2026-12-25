import {complete} from './facts.js?v=e4181a4310c5'
export const places=new Map();
export function attach(key,data){
 // Gaps of a mapped record are filled here once, before anyone reads it.
 complete(data)
 places.delete(key);places.set(key,data)
 // Bundled starts stay local. Undo entries and saved photos retain their own references.
 if(places.size>18)for(const k of places.keys())if(k.startsWith('pin-')||k.includes('/')){places.delete(k);break}
 return data
}
