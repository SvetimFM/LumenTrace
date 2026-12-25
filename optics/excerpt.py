"""Cut single functions, with everything they need, out of the WGSL kernels."""
import re

def declarations(text):
    """Top level WGSL declarations by name, without comments."""
    text=re.sub(r'//[^\n]*','',text)
    out,i={},0
    start=re.compile(r'\s*((?:@\w+(?:\([^)]*\))?\s*)*)(fn|struct|var(?:<[^>]*>)?|const|override|alias)\s+(\w+)')
    while text[i:].strip():
        m=start.match(text,i)
        if not m:raise ValueError('Unknown declaration: '+text[i:i+80])
        j=m.end()
        if m[2] in('fn','struct'):
            j=text.index('{',j);depth=1;j+=1
            while depth:
                depth+={'{':1,'}':-1}.get(text[j],0);j+=1
        else:j=text.index(';',j)+1
        if m[3] in out:raise ValueError('Declared twice: '+m[3])
        out[m[3]]=text[i:j].strip();i=j
        while text[i:i+1] in(';','\n',' '):i+=1
    return out

def reachable(names,*sources):
    """Only the declarations the given entry points use, in source order."""
    everything={}
    for s in sources:everything.update(s)
    keep,todo=set(),list(names)
    while todo:
        name=todo.pop()
        if name in keep:continue
        keep.add(name)
        body=everything[name]
        # A local variable may carry the name of a function. Only follow calls.
        called=set(re.findall(r'\b([A-Za-z_]\w*)\s*\(',body))
        todo+=[w for w in set(re.findall(r'\b[A-Za-z_]\w*',body)) if w in everything and w not in keep and
               (w in called or not re.match(r'(@\w+(\([^)]*\))?\s*)*fn\b',everything[w]))]
    return '\n'.join(re.sub(r'\n\s*\n+','\n',everything[k]) for k in everything if k in keep)

def cut(text,a,b):
    if text.count(a)!=1:raise ValueError(f'Expected one adapter boundary: {a}')
    return text.replace(a,b)
