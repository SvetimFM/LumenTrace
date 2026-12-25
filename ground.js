export const half=20,n=half*2+1,step=16
// East/up/north metres. Use the *same diagonal* as the ray mesh. Bilinear
// interpolation leaves the camera hovering over (or below) saddle cells.
// A bridge over a valley is the ground of whoever stands on it, but not of those below.
// eye: how high somebody is who looks down.
export function heightAt(grid,x,z,eye){
 if(!grid?.y)return 0
 const land=landUnder(grid,x,z)
 return eye===undefined||!grid.decks?land:Math.max(land,deckUnder(grid.decks,x,z,eye))
}
// How high the ground lies under somebody, and under the same place in another map. Who
// stands on a bridge stands on it there as well.
export function groundsAt(from,x,y,z,to,X,Z){
 const old=heightAt(from,x,z,y)
 return [old,heightAt(to,X,Z,old>heightAt(from,x,z)?Infinity:undefined)]
}
// grid.decks has eight numbers for each straight piece of a bridge: where it begins,
// where it leads, its length, half its width and the heights of both ends.
function deckUnder(decks,x,z,eye){
 let y=-Infinity
 for(let i=0;i<decks.length;i+=8){
   const u=x-decks[i],v=z-decks[i+1],along=u*decks[i+2]+v*decks[i+3],l=decks[i+4]
   if(along<-.3||along>l+.3||Math.abs(u*decks[i+3]-v*decks[i+2])>decks[i+5])continue
   const h=decks[i+6]+(decks[i+7]-decks[i+6])*Math.max(0,Math.min(1,along/l))
   if(h>y&&h<eye-.2)y=h
 }
 return y
}
function landUnder(grid,x,z){
 const {n,step,y}=grid,m=(n-1)/2
 const u=Math.max(0,Math.min(n-1,m+x/step)),v=Math.max(0,Math.min(n-1,m+z/step))
 const i=Math.min(n-2,Math.floor(u)),j=Math.min(n-2,Math.floor(v))
 const a=u-i,b=v-j,k=i+n*j
 return a>=b?(1-a)*y[k]+(a-b)*y[k+1]+b*y[k+n+1]:
              (1-b)*y[k]+(b-a)*y[k+n]+a*y[k+n+1]
}
