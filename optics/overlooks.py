"""Download the public source tiles for the three reference pins. Requires Pillow and NumPy."""
import io,json,subprocess,sys,tempfile,time,urllib.request
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
import numpy as np
command=['node','optics/overlooks.mjs']
def fetch(url):
    for attempt in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers={'Origin':'https://svetimfm.github.io'}),timeout=22) as r:
                print(r.status, r.headers.get('Access-Control-Allow-Origin'), url,flush=True)
                return r.read()
        except OSError as e:
            print(str(e),url,flush=True)
            if attempt==2: raise
            time.sleep(attempt+1)
def tile(key):
    path=out/(key+'.f32')
    if not path.exists():
        data=fetch('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'+key.replace('-','/')+'.png')
        rgb=np.asarray(Image.open(io.BytesIO(data)),dtype='f')
        if rgb.shape!=(256,256,3):raise ValueError('Unexpected elevation tile')
        (rgb[:,:,0]*256+rgb[:,:,1]+rgb[:,:,2]/256-32768).astype('<f4').tofile(path)
with tempfile.TemporaryDirectory() as tmp:
    out=Path(sys.argv[1] if len(sys.argv)>1 else tmp)
    out.mkdir(exist_ok=True)
    jobs=json.loads(subprocess.check_output(command))
    with ThreadPoolExecutor(max_workers=6) as pool:
        list(pool.map(tile,jobs))
    subprocess.run(command+[str(out)],check=True)
