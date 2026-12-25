"""Which kernels no graphics driver has compiled as they are now?

A validator accepts a kernel that a driver fails on: Apple's compiler once ran out of memory
on a loop of four calls, and a street then fell back to the processor. So
`DAWN_BACKEND=metal node tests/dawn.mjs` notes in optics/compiled.json what a real driver
got through, and optics/release.py stages nothing that is not in there.
"""
from hashlib import sha256
# These are never compiled on their own. A change to one of them changes every kernel.
PARTS=('rays','drawing','micro','outline')
def stamp(folder,name):
    digest=sha256()
    for part in (name,*PARTS):
        digest.update((folder/(part+'.wgsl')).read_bytes())
    return digest.hexdigest()
def unproven(folder,record,driver='metal'):
    done=record.get(driver,{})
    names=sorted(p.stem for p in folder.glob('*.wgsl') if p.stem not in PARTS)
    return [name for name in names if done.get(name)!=stamp(folder,name)]
