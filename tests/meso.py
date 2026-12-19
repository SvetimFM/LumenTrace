"""Check reversible motion through relief, field overlap and lab registration."""
import os
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright


def run(page, root):
    source = (root / "meso.js").read_text()
    return page.evaluate("""async source=>{
      const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
      const {mesoBridge}=await import(url)
      URL.revokeObjectURL(url)
      function expect(ok,text){if(!ok)throw Error(text)}
      for(const [w,h] of [[177,96],[82,129]]){
        const frame=(color)=>{
          const c=document.createElement('canvas')
          c.width=w;c.height=h
          const x=c.getContext('2d',{alpha:false,willReadFrequently:true})
          x.fillStyle=color;x.fillRect(0,0,w,h)
          x.fillStyle='#904628';x.fillRect(w*.32,h*.2,w*.25,h*.51)
          return x
        }
        const macro=frame('#557248'),slide=frame('#386788'),output=frame('#ffffff')
        const wide=frame('#323946').canvas
        const pixels=ctx=>ctx.getImageData(0,0,w,h).data
        const same=(a,b)=>a.every((v,i)=>v===b[i])
        const origin=pixels(macro),end=pixels(slide)
        const draw=opts=>mesoBridge(macro.canvas,slide.canvas,
          {material:0,seed:332,startNm:4e6,endNm:96e3,angle:97,...opts})
        function image(bridge,t){
          bridge(output,t)
          return pixels(output)
        }
        for(const opts of [{},{wide},{startNm:5e5},{startNm:96e3},{startNm:12e3}]){
          const bridge=draw(opts)
          const times=[0,.03,.175,.45,.67,.81,.93,.99,1]
          const samples=times.map(t=>image(bridge,t))
          expect(same(samples[0],origin)&&same(samples.at(-1),end),'wrong endpoint')
          for(let i=times.length-1;i>=0;i--)
            expect(same(image(bridge,times[i]),samples[i]),'scrub changed pixels at '+times[i])
          expect(!same(samples[4],origin)&&!same(samples[4],end),'missing transition')
        }
        const frames=Array.from({length:8},(_,i)=>image(draw({material:i}),.38))
        for(let i=0;i<frames.length;i++)for(let j=0;j<i;j++)
          expect(!same(frames[i],frames[j]),'material alias')
        expect(same(frames[0],image(draw({wide}),.38)),'live and film disagree before overlap')
        expect(!same(frames[0],image(draw({seed:333}),.38)),'missing site variation')
        expect(!same(frames[0],image(draw({angle:255}),.38)),'missing lamp')
        expect(same(pixels(macro),origin)&&same(pixels(slide),end),'modified input')
        expect(output.globalAlpha===1&&output.globalCompositeOperation==='source-over','state leaked')
      }
      return 'Reversible surface bridge, both orientations, eight materials, matched and overlapping fields'
    }""", source)


if __name__ == "__main__":
    root = Path(sys.argv[1] if len(sys.argv)>1 else "dist")
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"),
                                     args=["--disable-dev-shm-usage", "--disable-gpu"])
        print(run(browser.new_page(), root))
        browser.close()
