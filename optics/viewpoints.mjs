import {execFileSync} from 'node:child_process'
import {viewpoints,frameAt} from '../dist/viewpoints.js'
for(const [field,list] of Object.entries(viewpoints))for(let i=1;i<list.length;i++){
 const scene={field,type:6}
 frameAt(scene,i)
 execFileSync(process.execPath,['optics/expedition.mjs',field,'0','528','304','4'],{env:{...process.env,TUNE:JSON.stringify(scene)}})
 execFileSync('convert',['-size','528x304','-depth','8','rgba:/tmp/'+field+'.rgba','-strip','-quality','92','dist/'+field+'-view'+i+'.jpg'])
}
