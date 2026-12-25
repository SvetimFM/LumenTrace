// Made by optics/bow.mjs: what falling drops send back of the sun, by the angle from the
// point opposite it, 0 to 64 degrees in 256 steps. Red, green, blue: bowTop*(byte/255)^2, where 1 is
// what drops would send that scatter evenly to all sides.
export const bowTop=2.2723,bowSize=256,bowTo=64
const text='JyYlLi4wNDY4NTY3NTU3NTY3NTY3NTU3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY3NTY4NTY4NTY4NTY4NTY4NjY4NjY4Njc5Njc5Njc5Njc5Njc6Njc6Nzg7Nzg7Nzg8Nzk8ODk8ODo9ODo+OTo+OTs/Ojs/OjxAOz1BOz1BPD5CPD5DPT9DPUBEPkBFP0FFP0JGQEJHQUNIQURIQkVJQ0VKREZLREdMRUhMRkhNR0lOR0pPSEtPSUtQSkxRSk1SS05TTE5TTU9UTlBVTlFWT1JWUFJXUVNYUVRZUlVaU1ZaVFZbVVdcVVhdVlleV1peWFpfWVtgWVxhWl1hW15iXF5jXV9kXWBlXmFmX2JmYGJnYWNoYmRpYmVqY2ZrZGdsZWhtZmluZ2pvaGtwaWxxam1ya25zbG91bXB2bnF3b3J5cHR6cnV8c3Z+dHiAdnqCeHuEeX2He3+KfYKOf4SSgoeXhIudiI6ljJOxkJfElp3elqzlkcjCneZx0+YA/7EA4V0Aih0LPhQYHRgZGBgZGBgZGBgZGBgZGBgZGBgZGBgZGBgZGBgZGBgZGBgZGBgZGBgZGBgZGBgZGBgZGBgZGBgZGBgZGBgZGBkZGBkZGBkZGBkZGBkZGBkZGBkZGhgZIBgZNBYYThgWXykQXz8AUU4AP1QGNVEdMUstM0RBND9KNTtMNjdRNDZKMzVDMjRAMTM9MDI6LzE5LjE3LTA2LS81LC4zKy0yKy0yKiwxKSswKSsvKCouJykuJyktJigsJigsJScrJCYqJCYqIyUpIyUoIiQoIiQnISMnISMmICImICIlHyElHyEkHyAkHiAjHh8jHR8iHR8iHR4hHB4hHB0gHB0gHB0f'
let kept
// Three bytes in a word, red lowest: a whole number that a 32-bit float holds exactly.
export function bowTable(){
 if(kept)return kept
 const b=atob(text)
 return kept=Float32Array.from({length:bowSize},(_,i)=>b.charCodeAt(3*i)+256*b.charCodeAt(3*i+1)+65536*b.charCodeAt(3*i+2))
}
