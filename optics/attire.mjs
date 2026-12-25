// Writes the colours of dist/leaves.js where the two kernels read them. usage: node optics/attire.mjs
import {readFileSync,writeFileSync} from 'node:fs'
import {wardrobe} from '../dist/leaves.js'
const row=(open,close,unit)=>wardrobe.map(r=>open+r.map(v=>v+unit).join(',')+close).join(',')
export const tableC=`// Written by optics/attire.mjs from dist/leaves.js: green, turned, blossom and bark of each genus.
static const int attire[128][4]={${row('{','}','')}};
`
export const tableWGSL=`// Start attire
// Written by optics/attire.mjs from dist/leaves.js: green, turned, blossom and bark of each genus.
const attire=array<vec4u,${wardrobe.length}>(${row('vec4u(',')','u')});
// End attire`
export const block=/\/\/ Start attire\n[^]*?\/\/ End attire/
if(process.argv[1]?.endsWith('attire.mjs')){
 writeFileSync('optics/attire.h',tableC)
 writeFileSync('dist/viewfinder.wgsl',readFileSync('dist/viewfinder.wgsl','utf8').replace(block,tableWGSL))
}
