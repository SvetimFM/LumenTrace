"""Generate Nocturne WGSL from the scalar C source used by WASM. No runtime translation."""
from pathlib import Path
import re
file=Path('dist/subject.wgsl')
marker='// BEGIN GENERATED NOCTURNE'
prefix=file.read_text().split(marker)[0].rstrip()
prolog="""
var<private> offsetA:u32;
var<private> offsetB:u32;
var<private> poseLerp:f32;
var<private> nodeA:u32;
var<private> nodeStep:u32;
fn exposurePose(age:f32){
 let header=mesh[0];let count=u32(header.w);let stride=u32(header.z);
 let frame=saturate(age)*(header.w-1.);let j=u32(frame);
 offsetA=j*stride;offsetB=min(j+1u,count-1u)*stride;poseLerp=fract(frame);
 nodeA=j*2u*u32(header.x);nodeStep=select(0u,2u*u32(header.x),poseLerp>0.);
}
fn animated(k:u32)->vec4f{
 if(u[1]!=10.){return verts[k];}
 if(nodeStep==0u){return verts[k+offsetA];}
 return mix(verts[k+offsetA],verts[k+offsetB],poseLerp);
}
fn uni(x:f32)->vec3f{return vec3f(x);}
fn v(x:f32,y:f32,z:f32)->vec3f{return vec3f(x,y,z);}
fn add(a:vec3f,b:vec3f)->vec3f{return a+b;}
fn sub(a:vec3f,b:vec3f)->vec3f{return a-b;}
fn prod(a:vec3f,b:vec3f)->vec3f{return a*b;}
fn mul(a:vec3f,t:f32)->vec3f{return a*t;}
fn mad(a:vec3f,b:vec3f,t:f32)->vec3f{return a+b*t;}
fn lerp(a:vec3f,b:vec3f,t:f32)->vec3f{return mix(a,b,t);}
fn wrap(x:f32)->f32{return fract(x+.5)-.5;}
"""
types=dict(float='f32',int='i32',V='vec3f',SurfaceHit='Contact',Event='Event',Relief='Relief')
def function(m):
    ret,name,args=m.groups()
    args=','.join(key+':'+types[t] for t,key in (i.split() for i in args.split(',')))
    return 'fn '+name+'('+args+')->'+types[ret]+'{'
def braces(line):
    p=line.find('if(')
    if p<0 or '{' in line:return line
    level=0
    for i in range(p+2,len(line)):
        level+=int(line[i]=='(')-int(line[i]==')')
        if level==0:return line[:i+1]+'{'+line[i+1:]+'}'
    raise ValueError(line)
s=Path('optics/nocturne.h').read_text()
s=re.sub(r'static inline (\w+) (\w+)\((.*?)\){',function,s)
s=re.sub(r'\b(float|int|V|SurfaceHit|Relief) (\w+)=',lambda m:'var '+m[2]+':'+types[m[1]]+'=',s)
s=re.sub(r'(?<!vec3)(?<=[\d.])f\b','',s)
s=s.replace('in[','u[').replace('(float)k','f32(k)').replace('if(!quality)','if(quick)').replace('!quality','quick').replace('quality','(!quick)')
s=re.sub(r'\(int\)(u\[\d+\]|floorf\(\w+\))',r'i32(\1)',s)
s=re.sub(r'noise\(([^,]+),([^,]+),(\d+)\)',r'noise(vec2f(\1,\2),\3u)',s)
s=re.sub(r'texel\(([^)]+)\)',r'texel(u32(\1))',s)
s=re.sub(r'IN\(([^)]+)\)',r'rgb(u32(\1))',s)
s=re.sub(r'subjectHit\((.*),([01])\);',lambda m:'intersect('+m[1]+','+['false','true'][int(m[2])]+');',s)
s=s.replace('.type','.kind').replace('.normal','.n').replace('<-','< -')
for k,val in dict(hi='max',lo='min',rnd='random',norm='normalize',sat='saturate',wedge='cross',smooth='smoothstep',TAU='tau',vmax='largest',atan2f='atan2',fabsf='abs',expf='exp',sqrtf='sqrt',cosf='cos',sinf='sin',powf='pow',floorf='floor').items():
    s=re.sub(r'\b'+k+r'\b',val,s)
s=s.replace("var hit:Contact=silkHit(p,d);","""var hit:Contact=silkHit(p,d);
   if(depth==0&&quick&&u[1033]>.5){
     motionGuide=vec4f(hit.t,subjectName(hit.kind,hit.primitive),0.,0.);
   }""")
# A moving view meets the lake as a formula, and only traces what covers it.
s=s.replace('static V silkColor,silkNormal;\n','var<private> silkColor:vec3f;\nvar<private> silkNormal:vec3f;\n')
s=s.replace('if((!quick))','if(!quick||watched)')
head=re.search(r'fn silkStep\([^{]*\{\n',s)[0]
s=s.replace(head,Path('optics/lake.wgsl').read_text()+head+'   if(watched){return watchedSilk(origin,dir);}\n')
file.write_text(prefix+'\n\n'+marker+' • run optics/nocturne.py to update\n'+prolog+'\n'.join(map(braces,s.splitlines()))+'\n')
