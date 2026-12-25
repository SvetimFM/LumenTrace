// The sky of a small world is a table of 2048 directions times 281 heights, which
// lie closer together near the horizon (sky() in studio.wgsl). Rough water mirrors
// a whole range of heights at once. With the running sum from the lowest row
// upwards, the mean over any range costs two looks into a table.
export const skyWide=2048,skyHigh=281
export const skyHeight=row=>.94*(row/(skyHigh-1))**2-.1
export function skySums(sky){
  const sums=new Float32Array(sky.length),row=3*skyWide,running=new Float64Array(row)
  for(let y=1;y<skyHigh;y++){
    const step=.5*(skyHeight(y)-skyHeight(y-1)),at=y*row
    for(let i=0;i<row;i++)sums[at+i]=running[i]+=step*(sky[at-row+i]+sky[at+i])
  }
  return sums
}
