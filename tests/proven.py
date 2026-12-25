"""A kernel that no driver has compiled does not get into a release (optics/proven.py)."""
from pathlib import Path
import json,shutil,sys,tempfile
sys.path.insert(0,'optics')
from proven import PARTS,stamp,unproven
with tempfile.TemporaryDirectory() as place:
    here=Path(place)
    for src in Path('dist').glob('*.wgsl'):
        shutil.copyfile(src,here/src.name)
    names=sorted(p.stem for p in here.glob('*.wgsl') if p.stem not in PARTS)
    assert len(names)>18,names
    record={'metal':{name:stamp(here,name) for name in names}}
    assert unproven(here,record)==[]
    assert unproven(here,{})==names and unproven(here,{'null':record['metal']})==names,'only a real driver counts'
    def edit(name):
        path=here/(name+'.wgsl')
        path.write_text(path.read_text()+'\n// Changed\n')
    edit('viewfinder')
    assert unproven(here,record)==['viewfinder'],'a changed street needs another run'
    (here/'dream.wgsl').write_text('fn dream(){}\n')
    assert unproven(here,record)==['dream','viewfinder'],'a new kernel needs its first one'
    edit('rays')
    assert unproven(here,record)==sorted([*names,'dream']),'what all kernels share changes all of them'
print('Only kernels that a driver has compiled get into a release passed')
