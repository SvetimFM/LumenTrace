"""WebCodecs → browser seek → ffprobe timestamps → independent frame decode.
Run CHROMIUM=/path/to/chromium python tests/agent-video.py [staged-directory].
"""
import base64
from functools import partial
from http.server import ThreadingHTTPServer
import json
import os
from pathlib import Path
import struct
import subprocess
import sys
from tempfile import TemporaryDirectory
from threading import Thread



ENCODE = """
async ({format,frames,fps,forceVP8,sound})=>{
  const {createVideo,audioFormats}=await import('./agent-video.js')
  const support=VideoEncoder.isConfigSupported
  if(forceVP8)VideoEncoder.isConfigSupported=config=>config.codec.startsWith('vp09')
    ?Promise.resolve({supported:false}):support.call(VideoEncoder,config)
  const width=160,height=96
  const canvas=new OffscreenCanvas(width,height)
  const ctx=canvas.getContext('2d')
  let out
  try{
    // A click at one second, and sound beyond the end that does not belong into the file.
    const pcm=new Float32Array(48000*4)
    for(let i=0;i<48;i++)pcm[47976+i]=.8*Math.sin(i/48*Math.PI)**2*(i&4?-1:1)
    const audio=sound?async()=>({sampleRate:48000,channels:[pcm,pcm]}):undefined
    out=await createVideo({width,height,frames,fps,format,audio})
    for(let i=0;i<frames;i++){
      ctx.fillStyle=i<frames/2?'#dd2211':'#1144cc';ctx.fillRect(0,0,width,height)
      ctx.fillStyle='white';ctx.fillRect(i%width,0,2,16)
      if(i%7===0)await new Promise(r=>setTimeout(r,9))
      await out.add(canvas,{id:'opaque-site',material:4,atom:'Carbon-12',title:'Quarks and gluons',
        level:'quarks',field:6.5e-16*(i+1),science:true,...(i<frames/2?{probe:'Deep inelastic scattering'}:{model:true}),
        latitude:47.60778,privateLabel:'forbidden'})
    }
    const blob=await out.finish()
    if(blob.type!=='video/'+format)throw Error('Wrong MIME type')
    if(sound&&(!out.sound.codec||out.sound.codec!==(await audioFormats())[format]))throw Error('No sound: '+out.sound.error)
    const video=document.createElement('video')
    video.muted=true
    const url=URL.createObjectURL(blob)
    try{
      await new Promise((resolve,reject)=>{
        video.onloadeddata=resolve
        video.onerror=()=>reject(Error(video.error.message))
        video.src=url
      })
      if(video.videoWidth!==width||video.videoHeight!==height||
         Math.abs(video.duration-frames/fps)>.002)throw Error('Bad duration or size '+video.duration)
      for(const t of [.85,.17]){
        await new Promise((resolve,reject)=>{
          video.onseeked=resolve
          video.onerror=()=>reject(Error(video.error.message))
          video.currentTime=video.duration*t
        })
        // Chromium can deliver seeked before its compositor replaces the
        // previous AVC frame. Allow a paint before sampling the seek result.
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
        ctx.drawImage(video,0,0)
        const [r,,b]=ctx.getImageData(35,50,1,1).data
        if((t<.5)!==(r>b))throw Error('Wrong sought frame '+format+' at '+t+' RGB endpoints '+r+', '+b)
      }
    }finally{URL.revokeObjectURL(url)}
    const data=new Uint8Array(await blob.arrayBuffer())
    return btoa(Array.from(data,b=>String.fromCharCode(b)).join(''))
  }finally{
    out?.close()
    if(forceVP8)VideoEncoder.isConfigSupported=support
  }
}
"""

CHECK = """
async ()=>{
  const {createVideo,videoFormats}=await import('./agent-video.js')
  const formats=await videoFormats()
  if(!formats.length)throw Error('No video formats')
  const opts={width:160,height:96,frames:2,fps:24,format:formats[0]}
  const good=new OffscreenCanvas(160,96)
  good.getContext('2d').fillRect(0,0,160,96)
  const rejects=async(operation,pattern)=>{
    try{await operation()}catch(e){if(pattern.test(e.message)||pattern.test(e.name))return;throw e}
    throw Error('Expected rejection '+pattern)
  }
  await rejects(()=>createVideo({...opts,width:159}),/even/)
  await rejects(()=>createVideo({...opts,frames:0}),/fps/)
  const ctrl=new AbortController()
  const shot=await createVideo({...opts,signal:ctrl.signal})
  await rejects(()=>shot.add(new OffscreenCanvas(150,96)),/size/)
  await shot.add(good)
  ctrl.abort()
  await rejects(()=>shot.add(good),/AbortError/)
  await rejects(()=>shot.finish(),/AbortError/)
  await rejects(()=>createVideo({...opts,signal:ctrl.signal}),/AbortError/)
  shot.close()
  const incomplete=await createVideo(opts)
  await rejects(()=>incomplete.finish(),/Incomplete/)
  await rejects(()=>incomplete.add(good),/closed/)
  return formats
}
"""


def verify(path, frames, fps, codecs, sound=False):
    data = json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_streams', '-show_packets', '-show_format',
        '-of', 'json', str(path)]))
    stream, *others = data['streams']
    assert len(others) == int(sound)
    tags = {k.lower(): v for k,v in data['format']['tags'].items()}
    comment = tags['comment']
    assert 'Illustrative model' in comment and 'opaque-site' in comment
    assert not any(word in comment for word in ['latitude','47.60778','forbidden'])
    model = json.loads(comment[comment.index('{'):])
    # The probe forms the first half, a drawing the second.
    assert model['samples'] == [[i,int(i >= frames/2),6.5e-16*(i+1)] for i in range(frames)]
    assert model['models'][0]['atom'] == 'Carbon-12'
    assert model['models'][0]['probe'] == 'Deep inelastic scattering' and model['models'][1]['model']
    assert stream['codec_name'] in codecs, stream
    assert abs(float(data['format']['duration']) - frames/fps) < (.021 if sound else .002)
    packets = [p for p in data['packets'] if p['stream_index'] == 0]
    assert len(packets) == frames
    assert sum('K' in p['flags'] for p in packets) >= 2
    for i, packet in enumerate(packets):
        assert abs(float(packet['pts_time']) - i/fps) < .00051, (i, packet)
    raw = subprocess.check_output([
        'ffmpeg', '-v', 'error', '-xerror', '-i', str(path), '-map', '0:v', '-vsync', '0',
        '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
    assert len(raw) == frames * 160 * 96 * 3
    for i in range(frames):
        j = (i*160*96 + 160*50 + 35)*3
        r, _, b = raw[j:j+3]
        assert (r > b) == (i < frames/2), (i, r, b)
    if sound:
        raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(path), '-map', '0:a',
                                       '-ac', '1', '-f', 'f32le', '-'])
        pcm = [abs(x) for x, in struct.iter_unpack('<f', raw)]
        assert abs(len(pcm) - frames/fps*48000) < 2, len(pcm)
        # The middle of the loudest millisecond.
        at = max(range(40000, 60000), key=lambda i: sum(pcm[i-24:i+24]))/48000
        assert abs(at - 1) < .005, at
        print('  sound', others[0]['codec_name'], len(pcm), 'samples, the click of 1 s at', round(at, 4))
    print(path.suffix, stream['codec_name'], frames, 'frames at', fps,
          'fps, seek, PTS, duration and complete decode passed.')


if __name__ == '__main__':
    from playwright.sync_api import sync_playwright
    from convergence import Quiet
    root = Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
    handler = partial(Quiet, directory=str(root))
    with TemporaryDirectory() as tmp, ThreadingHTTPServer(('127.0.0.1',0),handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),
                                     args=['--disable-dev-shm-usage'])
        page = browser.new_page()
        page.goto(f'http://127.0.0.1:{server.server_port}/credits.txt')
        formats = page.evaluate(CHECK)
        for name in formats + (['vp8'] if 'webm' in formats else []):
            format = 'webm' if name=='vp8' else name
            count, fps = 65, 24000/1001
            args = dict(format=format, frames=count, fps=fps, forceVP8=name=='vp8')
            path = Path(tmp)/('video.'+format)
            path.write_bytes(base64.b64decode(page.evaluate(ENCODE,args)))
            codecs = {'vp8':['vp8'],'webm':['vp8','vp9'],'mp4':['h264']}[name]
            verify(path, count, fps, codecs)
            if name != 'vp8':
                path.write_bytes(base64.b64decode(page.evaluate(ENCODE,{**args,'sound':True})))
                verify(path, count, fps, codecs, True)
        browser.close()
        server.shutdown()
