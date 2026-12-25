"""Photograph all six letters with the real offline renderer and load the exhibition."""
import functools
from http.server import ThreadingHTTPServer
import os
from pathlib import Path
import sys
import threading
from playwright.sync_api import expect, sync_playwright
import instrument  # noqa: F401  The camera is remembered: these tests are about the instrument.
from convergence import Quiet

def visit(page, origin):
    issues=[]
    page.on('pageerror', lambda exc: issues.append(str(exc)))
    page.on('console', lambda c: print(c.text[:180],flush=True) if c.type=='error' or 'Passage' in c.text else None)
    page.on('response', lambda r: issues.append(r.url) if r.status>=400 else None)
    page.set_default_timeout(90000)
    page.add_init_script("""localStorage.lumenEngine=JSON.stringify({backend:'cpu',raw:0,side:0,n:4,bounces:6,still:4,detail:'fast',fps:60})""")
    ui=page.locator
    click=page.click
    page.goto(origin+'?story=june')
    expect(ui('[data-letter]')).to_have_count(6,timeout=60000)
    # Orbit uses the Earth shutter, including its independent JPEG export.
    click('#visitLetter')
    with page.expect_download(timeout=120000) as result:
        click('.efPhoto:enabled')
    assert result.value.path().read_bytes()[:2]==b'\xff\xd8'
    ui('.efReview').wait_for()
    expect(ui('#orbitLetters span')).to_have_text('Story · 1/6')
    print('Orbit exposed',flush=True)
    click('#orbitLetters')
    def drag(dx,dy):
        screen=ui('#screen').bounding_box()
        x,y=screen['width']*.5,screen['y']+screen['height']*.5
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(x+dx,y+dy,steps=4)
        page.mouse.up()
    for count,name in enumerate(['eclipse','echo','tide','seat','rain'],start=2):
        click('[data-letter='+name+']')
        click('#visitLetter')
        page.wait_for_selector('body:not(.crossing) #letterHint:not([hidden])')
        print('Looking for',name,ui('#letterHint').inner_text(),flush=True)
        if name=='eclipse':
            click('[data-mode=Street]')
            drag(106,0)
            click('[data-mode=Camera]')
        if name=='echo':
            drag(0,-172)
        if name=='rain':
            click('#screen')
        if name=='tide':
            click('#vantage')
            click('[data-view="1"]')
        else:
            expect(ui('#letterHint')).to_have_attribute('data-ready','true',timeout=20000)
        if name=='eclipse':
            # The exposure can start while finer geometry still loads, and
            # cancel the ray that looks for the lamp.
            page.evaluate("""async()=>{
                const {Darkroom:{prototype:room}}=await import('./darkroom.js'),{pick}=room
                room.pick=function(x,y,deadline,...rest){
                    if(deadline!==1300)return pick.call(this,x,y,deadline,...rest)
                    room.pick=pick
                    return Promise.resolve(null)
                }
            }""")
        click('#shoot')
        ui('body:not(.saving) #shoot:enabled').wait_for()
        print('Photo',name,ui('#notice').text_content(),flush=True)
        expect(ui('#letters span')).to_have_text(f'Story · {count}/6',timeout=15000)
        click('#letters')
        expect(ui('[data-letter][aria-pressed=true]')).to_have_attribute('data-letter',name)
        expect(ui('#lettersBook .letterDone')).to_be_visible()
    # Verify IndexedDB restoration and change the lead print.
    page.goto(origin+'?continuum=1')
    page.wait_for_function("document.querySelector('#orbitLetters span')?.textContent.endsWith('6/6')")
    click('#orbitLetters')
    click('[data-letter=eclipse]')
    click('#hangLetters')
    ui('body:not(.crossing) #worldName').wait_for()
    expect(ui('#worldName')).to_contain_text('Pavilion',timeout=20000)
    if folder:=os.environ.get('PREVIEWS'):
        page.wait_for_timeout(2500)
        page.screenshot(path=folder+'/hall.jpg')
    click('#letters')
    expect(ui('#lettersBook h3')).to_have_text('A return ticket')
    click('#close')
    click('#screen')
    expect(ui('#worldName')).to_contain_text('Red Narrows',timeout=30000)
    click('#gallery')
    click('[data-shot="0"]')
    # Rebuilding the Pavilion atlas used to reopen Gallery over Explore
    # if images decoded slowly after leaving the hall.
    page.evaluate("""() => {
        const decode=Image.prototype.decode
        Image.prototype.decode=async function(){
            if(this.src.includes('/cards/'))await new Promise(r=>setTimeout(r,650))
            return decode.call(this)
        }
    }""")
    click('#removeShot')
    click('#removeShot')
    expect(ui('#letters span')).to_have_text('Story · 5/6',timeout=15000)
    click('#close')
    click('#world')
    page.wait_for_timeout(850)
    expect(ui('#pairLink')).to_be_visible()
    click('#pairLink')
    click('[data-city-pair=paris] [data-view-pair=air]')
    expect(ui('.efLevel output')).to_have_text('520 m')
    expect(ui('#earthFlight h1')).to_contain_text('Paris')
    click('.efPlaces')
    click('.efPairs')
    click('[data-city-pair=paris] [data-view-pair=street]')
    expect(ui('#worldName')).to_contain_text('Étoile',timeout=30000)
    assert not issues, issues
    print('Six real photos, out-of-order replies, saved progress, centre print, re-entry, deletion and the Paris pair route passed.')

if __name__=='__main__':
    root=Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
    handler=functools.partial(Quiet,directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server,sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
            args=['--disable-dev-shm-usage','--disable-webgpu'])
        visit(browser.new_page(viewport={'width':640,'height':618}),f'http://127.0.0.1:{server.server_port}/')
        browser.close()
        server.shutdown()
