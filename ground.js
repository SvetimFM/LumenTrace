export const half=20,n=half*2+1,step=16
// East/up/north metres. Use the *same diagonal* as the ray mesh. Bilinear
// interpolation leaves the camera hovering over (or below) saddle cells.
export function heightAt(grid,x,z){
 if(!grid?.y)return 0
 const {n,step,y}=grid,m=(n-1)/2
 const u=Math.max(0,Math.min(n-1,m+x/step)),v=Math.max(0,Math.min(n-1,m+z/step))
 const i=Math.min(n-2,Math.floor(u)),j=Math.min(n-2,Math.floor(v))
 const a=u-i,b=v-j,k=i+n*j
 return a>=b?(1-a)*y[k]+(a-b)*y[k+1]+b*y[k+n+1]:
              (1-b)*y[k]+(b-a)*y[k+n]+a*y[k+n+1]
}
