"""Compile the shared scalar surface program into a WebGL2 shader."""
from pathlib import Path
import re
code=Path('optics/matter.h').read_text().split('// End shared program')[0]
code=code.replace('static inline ','').replace('(float)(','float(')
code=re.sub(r'(?<=\d)f\b|(?<=\.)f\b','',code)
for k,v in {'V':'vec3','v':'vec3','in':'params','cosf':'cos','sinf':'sin','expf':'exp','sqrtf':'sqrt','powf':'pow','floorf':'floor','atan2':'atan','fabsf':'abs','hi':'max','lo':'min','smooth':'smoothstep'}.items():
 code=re.sub(r'\b'+k+r'\b',v,code)
Path('dist/matter.frag').write_text('''#version 300 es
precision highp float;
uniform float params[20];
uniform vec2 frame;
out vec4 color;
float sat(float x){return clamp(x,0.,1.);}
'''+code+'''
void main(){
 float dx=1./max(frame.x,frame.y);
 vec2 p=(gl_FragCoord.xy-frame*.5)*dx;
 color=vec4(microLight(p.x,-p.y,dx),1.);
}
''')
