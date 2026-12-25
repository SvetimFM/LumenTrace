"""Compile the relief of the slides for the GPU.

The surfaces under the microscope are functions in C: matter.h holds the eight
teaching slides, membrane.h and cuticle.h the wing. The same text makes
dist/relief.wgsl, so that a frame of a slide costs a GPU a few milliseconds
instead of half a second on one processor core. The C subset is small. All
that differs is spelled out below, and anything unknown stops the build.
"""
from pathlib import Path
import re
root=Path(__file__).resolve().parent
types={'float':'f32','int':'i32','uint32_t':'u32','V':'vec3f','MicroSite':'vec2u'}
names={'floorf':'floor','sinf':'sin','cosf':'cos','expf':'exp','sqrtf':'sqrt','fabsf':'abs','powf':'pow','atan2f':'atan2',
  'lo':'min','hi':'max','sat':'saturate','smooth':'smoothstep','v':'vec3f','TAU':'tau',
  # Every device has to round the noise in the same steps.
  'kept':'wingHashStep','NOISE':'wingNoise'}

def closing(s,i):
    """Index of the bracket that closes the one at i."""
    depth=0
    for j in range(i,len(s)):
        depth+=(s[j] in '([{')-(s[j] in ')]}')
        if not depth:return j
    raise ValueError('Unbalanced: '+s[i:i+60])
def split(s,mark):
    """Split at a mark outside of all brackets."""
    out,depth,last=[],0,0
    for j,c in enumerate(s):
        depth+=(c in '([{')-(c in ')]}')
        if c==mark and not depth:out.append(s[last:j]);last=j+1
    return out+[s[last:]]

def primary(s,i):
    """End of the operand that begins at i: brackets, or a name with calls."""
    if s[i]=='(':return closing(s,i)+1
    j=re.compile(r'\w+').match(s,i).end()
    while j<len(s) and s[j] in '([':j=closing(s,j)+1
    return j
def expression(s):
    # (int)f(x) binds to the operand behind it.
    while m:=re.search(r'\((float|int|uint32_t)\)',s):
        end=primary(s,m.end());inner=s[m.end():end]
        s=s[:m.start()]+types[m[1]]+'('+(inner[1:-1] if inner[0]=='(' else inner)+')'+s[end:]
    # c?a:b, only within brackets of its own.
    while '?' in s:
        q=s.index('?');depth,a=0,q
        while depth>=0:
            a-=1
            if a<0:raise ValueError('Put brackets around: '+s)
            depth+=(s[a] in ')]')-(s[a] in '([')
        end=closing(s,a);yes,no=split(s[q+1:end],':')
        s=s[:a]+'select('+no+','+yes+','+s[a+1:q]+')'+s[end+1:]
    s=re.sub(r'(?<![\w.])(\d+\.?\d*|\.\d+)(e[-+]?\d+)?f\b',lambda m:(m[1] if '.' in m[1] else m[1]+'.')+(m[2] or ''),s)
    s=re.sub(r'\bslideData\[',r'packet(',s)
    while (k:=s.find('packet('))>=0:
        end=closing(s[:k]+s[k:].replace('packet(','packet[',1),k+6)
        index=s[k+7:end];s=s[:k]+(f'u[{1344+int(index)}]' if index.isdigit() else f'u[1344+{index}]')+s[end+1:]
    return re.sub(r'\b(\w+)\b(?!\s*:)',lambda m:names.get(m[1],m[1]),s)

def declaration(s):
    kind,rest=re.match(r'(float|int|uint32_t|V|MicroSite)\s+(.*)',s,re.S).groups()
    out=[]
    for part in split(rest,','):
        name,_,value=part.partition('=')
        out.append(f'var {name.strip()}:{types[kind]}'+('='+expression(value) if value else ''))
    return ';'.join(out)
def statement(s,i,out):
    """Translate the statement at i, return where the next one begins."""
    while True:
        i+=re.compile(r'\s*').match(s,i).end()-i
        if not s.startswith('//',i):break
        end=s.index('\n',i);out.append(s[i:end]+'\n');i=end
    if s[i]=='{':
        end=closing(s,i);out.append('{\n'+block(s[i+1:end])+'}\n');return end+1
    if m:=re.compile(r'(if|for)\s*\(').match(s,i):
        end=closing(s,m.end()-1);head=s[m.end():end]
        if m[1]=='for':
            first,test,step=split(head,';')
            head=declaration(first)+';'+expression(test)+';'+expression(step)
        else:head=expression(head)
        body=[];i=statement(s,end+1,body)
        out.append(m[1]+'('+head+')'+braced(body))
        if m[1]=='if' and (e:=re.compile(r'\s*else\b').match(s,i)):
            other=[];i=statement(s,e.end(),other);out[-1]=out[-1].rstrip('\n')+'else'+braced(other)
        return i
    end=i+len(split(s[i:],';')[0]);code=s[i:end]
    out.append((declaration(code) if re.match(r'(float|int|uint32_t|V|MicroSite)\s+\w+\s*(=|,|$)',code) else expression(code))+';\n')
    return end+1
def braced(parts):
    text=''.join(parts)
    return text if text.startswith('{') else '{'+text.rstrip('\n')+'}\n'
def block(s):
    out,i=[],0
    while re.compile(r'\s*\S').match(s,i):i=statement(s,i,out)
    return ''.join(out)

def function(src,name,rename=None,drop=()):
    m=re.search(r'static inline (\w+) '+name+r'\(([^)]*)\)\s*\{',src)
    end=closing(src,m.end()-1)
    args=[a.split() for a in m[2].split(',')]
    args=[(a[-1],types[a[-2]]) for a in args if a[-1] not in drop]
    return f"fn {rename or name}({','.join(n+':'+t for n,t in args)})->{types[m[1]]}{{\n{block(src[m.end():end])}}}\n"

matter,wing,cuticle=[(root/n).read_text() for n in ('matter.h','membrane.h','cuticle.h')]
shared=(root.parent/'dist/rays.wgsl').read_text()
hash32=re.search(r'^fn hash32\([^]*?^}\n'.replace('[^]','[\\s\\S]'),shared,re.M)[0]
noise=(root/'membrane.wgsl').read_text()
noise=noise[noise.index('fn wingRand('):noise.index('// Height in unrolled chart units.')]
code=''.join([function(matter,n) for n in ('mproduct','mhash','mn','mrelief','mlayer','mfield','mperiod','mspot','specimen','slide')]+
  [function(wing,'pupalSite'),function(cuticle,'CUTICLE','cuticleSite',('*chart',))])
for word in re.findall(r'\b(static|const|inline|unsigned|fabsf|NULL)\b|->\w+\s*;|\*\w+\s*=',code):raise ValueError('Not translated: '+str(word))
driver=(root/'relief.wgsl').read_text()
(root.parent/'dist/relief.wgsl').write_text('// Generated by optics/relief.py from matter.h, membrane.h and cuticle.h.\n'+driver+hash32+noise+code)
