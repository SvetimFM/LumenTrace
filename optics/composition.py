"""A single material index for saved sites, lattice coordinates and both ray kernels.

IDs are append-only. Lengths are nm, except the illustrative nucleus in fm.
The light response is a display palette, not a measured metal spectrum.
"""
from math import sqrt
from pathlib import Path
import json
import crystal
import probe

# name, element, Z, A, nucleus field/radius (fm), projected cell periods (nm)
data = [
    ('Cellulose','Carbon',6,12,13,2.75,.518*12,.65*8),
    ('Protein','Carbon',6,12,13,2.75,.37*16,.49*12),
    ('Silica','Silicon',14,28,16,3.65,.356*16,.356*16),
    ('Water','Oxygen',8,16,14,3.05,.335*18,.335*18),
    ('Chitin','Carbon',6,12,13,2.75,.518*12,.79*8),
]
# What a material is, in words. The kernels ask for one of these and never
# compare an id with another.
kinds = ['chain','chain','glass','ice','chain']
# The drawing that stands for it behind the Model switch, by the first
# material that had it: fibres, silk, rock, vesicles, cuticle, metal.
drawings = [0,1,2,3,4]
# The micrometre relief that light sees on it, and the plate of its atoms.
reliefs = [0,1,2,3,4]
plates = [0,1,2,3,4]
metals, cations, tints = {}, {}, {}

def metal(name,z,a,field,radius,structure,steps,size,tint):
    x,y,_ = steps
    metals[len(data)] = (structure,steps,size,tint)
    data.append((name,name,z,a,field,radius,20*x,22*y))
    kinds.append('metal')
    for row in (drawings,reliefs,plates):
        row.append(5)

def mineral(name,element,z,a,field,radius,kind='crystal',drawing=2,relief=2,tint=(1,1,1),cation=None,period=None):
    data.append((name,element,z,a,field,radius,*(period or crystal.plate(name))))
    kinds.append(kind)
    drawings.append(drawing)
    reliefs.append(relief)
    plates.append(7 if kind=='flake' else 6)
    tints[len(data)-1] = tint
    if cation:
        cations[len(data)-1] = cation

# False colours of the atom drawing, where atom.h has none of its own.
hues = {24:(.43,.48,.98),26:(.342,.636,.89),29:(1.,.347,.103),13:(.50,.74,.92),16:(.98,.78,.14),20:(.42,.88,.47),
        22:(.58,.60,.90),28:(.46,.88,.62),30:(.52,.62,.98),47:(.80,.87,.97),82:(.50,.56,.80)}
fcc = lambda a: (a/sqrt(2),a*sqrt(3/8),a/sqrt(3))
hcp = lambda a,c: (a,a*sqrt(.75),c/2)
# Preserve the orientation, metric and radii of pre-existing gold sites.
# FCC (111) and HCP (0001) are triangular nets, stacked in threes and in
# twos. BCC (100) alternates two square nets with a half-pitch shift on both
# axes. Sources in docs/materials.md.
metal('Gold',79,197,29,7.,'fcc',(.2884,.24976,.2355),.143,(.94,.48,.087))
metal('Chromium',24,52,19,4.48,'bcc',(.291,.291,.1455),.125,(.55,.66,.83))
metal('Iron',26,56,20,4.59,'bcc',(.28665,.28665,.143325),.123,(.44,.54,.61))
metal('Copper',29,63,21,4.77,'fcc',(.36149/sqrt(2),.36149*sqrt(3/8),.36149/sqrt(3)),.127,(.92,.356,.18))
mineral('Calcite','Calcium',20,40,18,4.10,tint=(1.1,1.05,.95),cation=(.092,(.50,.66,.42)))
mineral('Gypsum','Sulphur',16,32,17,3.81,tint=(1.12,1.1,1.05),cation=(.092,(.50,.66,.42)))
metal('Aluminium',13,27,16,3.60,'fcc',fcc(.404958),.143,(.74,.77,.80))
metal('Zinc',30,64,21,4.80,'hcp',hcp(.26648,.49467),.133,(.52,.60,.69))
metal('Titanium',22,48,19,4.36,'hcp',hcp(.2950,.4686),.146,(.55,.53,.51))
mineral('Hematite','Iron',26,56,20,4.59,tint=(1.05,.52,.38),cation=(.078,(.74,.24,.10)))
mineral('Rutile','Titanium',22,48,19,4.36,tint=(1.1,1.12,1.15),cation=(.078,(.55,.60,.72)))
mineral('Silicon','Silicon',14,28,16,3.65,tint=(.62,.72,.90))
mineral('Polyethylene','Carbon',6,12,13,2.75,kind='polymer',drawing=1,relief=4,tint=(.95,1.02,1.1))
mineral('Bitumen','Carbon',6,12,13,2.75,kind='flake',relief=4,tint=(.30,.24,.20),period=(6.,6.))
metal('Nickel',28,58,20,4.65,'fcc',fcc(.352387),.124,(.70,.64,.52))
metal('Silver',47,107,25,5.70,'fcc',fcc(.40862),.144,(.90,.90,.87))
metal('Lead',82,208,30,7.11,'fcc',fcc(.49505),.175,(.33,.37,.45))

def emit(root: Path):
    catalog = [dict(name=name,element=atom,Z=z,A=a,widthFm=field,period=[x,y],kind=kind)
               for (name,atom,z,a,field,r,x,y),kind in zip(data,kinds)]
    shader = []
    def scalar(name, variable, kind, table):
        def literal(v):
            if kind=='i32':
                return str(v)
            if kind=='vec3f':
                return 'vec3f('+','.join(str(c) for c in v)+')'
            return str(float(v))
        rows = list(table.items())
        rest = literal(rows[0][1])
        shader.append(f'fn {name}({variable}:i32)->{kind}'+'{')
        if kind=='i32' and variable=='material' and all(0<=v<16 for v in table.values()):
            # Eight small numbers fit in a word. A chain of comparisons in the
            # relief alone makes the largest pipeline 1.5% dearer to compile.
            digits = [table.get(i,rows[0][1]) for i in range(-(-len(data)//8)*8)]
            words = [sum(d<<4*i for i,d in enumerate(digits[j:j+8])) for j in range(0,len(digits),8)]
            assert digits==[words[i>>3]>>4*(i&7)&15 for i in range(len(digits))]
            shader.append(f' let k:u32=u32(material);\n var row:u32=0x{words[-1]:08x}u;')
            for i in reversed(range(len(words)-1)):
                if words[i]!=words[i+1]:
                    shader.append(f' if(k<{8*(i+1)}u)'+'{'+f'row=0x{words[i]:08x}u;'+'}')
            shader.append(' return i32((row>>((k&7u)*4u))&15u);\n}')
            return
        for k,v in rows[1:]:
            if literal(v)!=rest:
                shader.append(' if('+variable+'=='+str(k)+'){return '+literal(v)+';}')
        shader.append(' return '+rest+';\n}')
    scalar('elementNumber','material','i32',{i:r[2] for i,r in enumerate(data)})
    scalar('isotopeNumber','charge','i32',{r[2]:r[3] for r in data})
    scalar('nuRadius','charge','f32',{r[2]:r[5] for r in data})
    scalar('elementHue','charge','vec3f',hues)
    for i,(structure,steps,_,_) in metals.items():
        catalog[i].update(structure=structure,step=steps)
    for entry in catalog:
        formula,density,escape=probe.matter[entry['name']]
        entry.update(formula=formula,density=density,escapeNm=escape)
    scalar('metalStep','material','vec3f',{i:r[1] for i,r in metals.items()})
    # A crystal has one kind of heavy atom, drawn like a metal of its own.
    scalar('metalSize','material','f32',{i:r[2] for i,r in metals.items()}|{i:r[0] for i,r in cations.items()})
    scalar('metalColour','material','vec3f',{i:r[3] for i,r in metals.items()}|{i:r[1] for i,r in cations.items()})
    scalar('bodyCentred','material','i32',{i:int(r[0]=='bcc') for i,r in metals.items()})
    scalar('drawingOf','material','i32',dict(enumerate(drawings)))
    scalar('plateOf','material','i32',dict(enumerate(plates)))
    scalar('mineralTint','material','vec3f',{0:(1,1,1)}|tints)
    # What the scanned image needs, kept apart from the drawings.
    drawing,shader=shader,[]
    forms=probe.emit(root,data)
    scalar('probeProgram','material','i32',{i:r[0] for i,r in forms.items()})
    scalar('probeForm','material','vec3f',{i:tuple(map(float,r[1:4])) for i,r in forms.items()})
    scalar('probeRelief','material','f32',{i:r[4] for i,r in forms.items()})
    def levels(name, kind, table, other):
        shader.append(f'fn {name}(material:i32,level:i32)->{kind}'+'{\n switch(material*4+level){')
        for k,v in table.items():
            shader.append(f'  case {k}:'+'{return '+v+';}')
        shader.append('  default:{return '+other+';}\n }\n}')
    # The share of each generation of grains, large to small, and what the
    # generations leave behind when the film cannot hold them.
    levels('probeLevel','f32',{4*i+j:str(float(v)) for i,r in forms.items() if len(r)>5 for j,v in enumerate(r[5]) if v},'0.')
    levels('probeRest','vec3f',{4*i+j:f'vec3f({a:.4f},{b:.4f},0.)' for i,r in enumerate(data)
        for j,(a,b) in enumerate(probe.rest(r[0])) if a},'vec3f(0.,1.,0.)')
    scalar('metalAtoms','material','i32',{i:int(k=='metal') for i,k in enumerate(kinds)})
    # Close packing repeats after three layers, the other two after two.
    scalar('metalLayers','material','i32',{i:3 if r[0]=='fcc' else 2 for i,r in metals.items()})
    # A foil keeps its columns through the whole thickness.
    scalar('foilAtoms','material','i32',{i:int(k in ('metal','glass','crystal','polymer')) for i,k in enumerate(kinds)})
    # The relief that light sees, one for all metals. detail.wgsl uses it.
    probes,shader=shader,[]
    scalar('reliefOf','material','i32',dict(enumerate(reliefs)))
    crystal.emit(root,[r[0] for r in data])
    js='// Generated by optics/composition.py. Indices belong to the saved-site format.\n'
    js+='export const compositions=[\n'
    for entry in catalog:
        js+=' '+json.dumps(entry,separators=(',',':'))+',\n'
    js+=']\n'
    js+='for(const model of compositions){Object.freeze(model.period);Object.freeze(model.formula);if(model.step)Object.freeze(model.step);Object.freeze(model)}\n'
    js+='Object.freeze(compositions)\n'
    (root.parent/'dist/composition.js').write_text(js)
    return tuple('\n'.join(part)+'\n' for part in (drawing,probes,shader))
