import {paintWing} from './wing.js?v=3f580377ebbd'

const canvas=new OffscreenCanvas(1,1)
const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
onmessage=({data:{w,h,snapshot,quality}})=>{
 canvas.width=w;canvas.height=h
 paintWing(ctx,snapshot,w,h,quality)
 const bitmap=canvas.transferToImageBitmap()
 postMessage({bitmap},[bitmap])
}
