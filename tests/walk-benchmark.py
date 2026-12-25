"""Run the actual quality controls, timed walk, local JSON export, and GPU
timestamp API on an adapter if available. Run from the project root."""
from functools import partial
from http.server import ThreadingHTTPServer
import json
import os
from pathlib import Path
import sys
import threading
from playwright.sync_api import sync_playwright, expect
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.
from convergence import Quiet

def run(page, origin):
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.add_init_script("""localStorage.lumenEngine=JSON.stringify({
       backend:'cpu',detail:'fast',side:0,n:0,fps:30,still:4
    })""")
    page.goto(origin+'?city=tokyo')
    page.locator('#load').wait_for(state='hidden',timeout=30000)
    ui = page.locator
    ui('#quality').click()
    ui('#tune3070').click()
    expect(ui('#tune3070')).to_have_text('Applied')
    options = page.evaluate('JSON.parse(localStorage.lumenEngine)')
    assert [options[k] for k in ['backend','fps','detail','temporal','side','n','bounces','gardenMB']] == ['auto',60,'detail',1,2560,32,10,24]
    ui('[data-option=spectral][data-v="1"]').click()
    assert page.evaluate('JSON.parse(localStorage.lumenEngine).spectral')==1
    ui('[data-option=backend][data-v=cpu]').click()
    ui('[data-option=detail][data-v=fast]').click()
    ui('#walkBench').click()
    ui('#walkBench').click()
    expect(ui('#saveWalk')).to_be_hidden()
    expect(ui('#walkBench')).to_have_text('Test walk',timeout=15000)
    ui('#walkBench').click()
    expect(ui('#saveWalk')).to_be_visible(timeout=40000)
    with page.expect_download() as download:
        ui('#saveWalk').click()
    report=json.loads(download.value.path().read_text())
    assert report['backend']=='WASM' and report['adapter']['classification']=='CPU'
    assert report['durationMs']>=5000 and report['completedFrames']==len(report['frames'])>=3
    assert abs(report['fps']-1000*(report['completedFrames']-1)/report['durationMs'])<.0001
    assert report['gpu'] is None and report['memory']['webgpuPersistent'] is None
    assert report['replay'] and 'tokyo' in report['replay']
    assert report['p99']>=report['p95']>=report['medianMs']
    print('Timed walk and report:',ui('#walkResult').inner_text(),flush=True)
    assert not errors,errors
    page.close()

def test_timestamps(page, origin):
    page.goto(origin+'credits.txt')
    result=page.evaluate("""async()=>{
      const a=await navigator.gpu?.requestAdapter()
      if(!a?.features.has('timestamp-query'))return 'No driver timestamps available'
      const d=await a.requestDevice({requiredFeatures:['timestamp-query']})
      try{
        const {gpuTiming}=await import('./gpu-timing.js')
        const monitor=gpuTiming(d)
        const module=d.createShaderModule({code:'@compute @workgroup_size(64) fn main(){}'})
        const pipe=await d.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'main'}})
        const tex=d.createTexture({format:'rgba8unorm',size:[512,512],usage:GPUTextureUsage.RENDER_ATTACHMENT})
        d.pushErrorScope('validation')
        for(let i=0;i<4;i++){
          const t=monitor.reserve(),cmd=d.createCommandEncoder()
          const p=cmd.beginComputePass({timestampWrites:t.trace})
          p.setPipeline(pipe);p.dispatchWorkgroups(4096);p.end()
          const q=cmd.beginRenderPass({timestampWrites:t.display,colorAttachments:[{
            view:tex.createView(),loadOp:'clear',storeOp:'store',clearValue:[.1,.2,.3,1]}]})
          q.end();t.resolve(cmd);d.queue.submit([cmd.finish()]);t.read(i)
        }
        const timing=await monitor.finish()
        const err=await d.popErrorScope()
        if(err)throw Error(err.message)
        return {...timing,adapter:a.info.description||a.info.architecture}
      }finally{d.destroy()}
    }""")
    if isinstance(result,dict):
        assert len(result['readings'])+result['skipped']==4
        assert all(r['frameMs']>=r['traceMs']>=0 for r in result['readings'])
    print('Driver timestamp API:',result,flush=True)

if __name__=='__main__':
    root=Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root))) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
                                   args=['--disable-dev-shm-usage','--enable-unsafe-swiftshader','--enable-unsafe-webgpu'])
        origin=f'http://127.0.0.1:{server.server_port}/'
        test_timestamps(browser.new_page(),origin)
        run(browser.new_page(viewport=dict(width=390,height=844)),origin)
        browser.close()
        server.shutdown()
