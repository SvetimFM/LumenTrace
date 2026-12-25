// The calm view (dist/front.js): what a sentence means when nobody better reads it, a shuffle that does not repeat,
// and the promises of the page: decided before the first paint, every calm button stands for one of the instrument,
// and the instrument is still all there.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {understand,clockWords,moments,nextMoment,stampOf,postcard,SAY} from '../dist/front.js'
import {shelf} from '../dist/features.js'
import {destinations} from '../dist/agent-camera.js'
import {skies} from '../dist/weather.js'
const read=name=>readFileSync(new URL('../dist/'+name,import.meta.url),'utf8')
const places=[['tokyo','tokyo'],['york','wrong'],['new york','nyc'],['venice','venice'],['Étoile','paris']]
// 1. Sentences. Every word is used or named.
assert.deepEqual(understand('Tokyo, rain, at night',places),{place:'tokyo',hour:22,weather:'rain',unknown:[]})
assert.deepEqual(understand('go to Venice',places),{place:'venice',unknown:[]})
assert.deepEqual(understand('Make it night.',places),{hour:22,unknown:[]})
assert.deepEqual(understand('take me to New York at 7:30 pm with snow',places),{place:'nyc',hour:19.5,weather:'snow',unknown:[]})
assert.deepEqual(understand('etoile at 6 am',places),{place:'paris',hour:6,unknown:[]})
assert.deepEqual(understand('12 am'),{hour:0,unknown:[]})
assert.deepEqual(understand('ten elephants on the bridge').unknown,['ten','elephants','on','bridge'])
assert.equal(understand('7 dwarfs').hour,undefined,'a bare number is not an hour')
assert.equal(understand('go back').back,true)
assert.equal(understand('surprise me').surprise,true)
assert.equal(understand('take a photograph and keep it').photo,true)
assert.equal(clockWords(19.5),'19:30');assert.equal(clockWords(0),'00:00')
// Every panel that a feature puts at the foot of the picture stands over the dock of the calm view. Those of the
// sky and the weather measure it themselves, and a film has the whole picture.
{
 const mine=read('front.css'),free=/^(#film|#finds|\.wx|#descent|#earthFlight)/
 let panels=0
 for(const [file] of ['eyes.js','hands.js','make.js','somebody.js','any-year.css','riding.css','indoors.js','descent.js','sky-panel.css','weather-panel.css'].map(n=>[n]))
   for(const [,rule,body] of read(file).matchAll(/(?:^|[}\n`])([.#][^{}`\n]*)\{([^{}]*)\}/g)){
     if(!/position:absolute/.test(body)&&!/^\.ride(Bar|Sheet)$/.test(rule)||!/(^|;)bottom:(\d|calc\(env)/.test(body)||/bottom:0|bottom:100%|top:/.test(body)||free.test(rule))continue
     panels++;assert(mine.includes(rule.trim()),`${file}: ${rule} would lie behind the dock of the calm view`)
   }
 assert(panels>=7,'only '+panels+' panels were found')
}
// 2. The moments name places that the page can open and skies that it has, and none comes twice in a row.
const sky=skies.map(s=>s.toLowerCase())
for(const m of moments){
 assert(destinations.has(m.place),m.place+' is not a destination')
 assert(sky.includes(m.weather),m.weather+' is not a sky')
 assert(m.hour>=0&&m.hour<24&&m.say.length<40)
 assert.equal(understand(m.say,[[m.place==='nyc'?'new york':m.place,m.place]]).place,m.place,'the words name the place: '+m.say)
}
let seen=[],seed=7
const lot=()=>(seed=seed*16807%2147483647)/2147483647
for(let i=0;i<50;i++){
 const n=nextMoment(seen,lot)
 assert(n>=0&&n<moments.length);assert.notEqual(n,seen.at(-1),'the same moment twice')
 if(seen.length<moments.length)assert(!seen.includes(n),'a moment came again before all were seen')
 seen=[...seen,n].slice(-(moments.length-1))
}
// 3. The page. The view is decided by a script before the first element that paints, so nothing moves afterwards.
const page=read('index.html'),css=read('front.css'),code=read('front.js')
const decide=page.indexOf("classList.add('calm')"),first=page.indexOf('<header>')
assert(decide>0&&decide<first,'the calm view is decided after the page has begun to paint')
assert(/kept!=='camera'/.test(page),'whoever opened the instrument does not get it back')
assert(/const first=(true|false),/.test(page)&&/classList\.contains\('front'\)\?build\(\)/.test(read('front.js')),'the calm view has one switch')
assert(/daily/.test(page.slice(page.indexOf('<body'),first)),'the daily challenge keeps its instrument')
// The decision itself, run as the page runs it: who gets which view.
{
 const body=/<body[^>]*>\s*<script>([\s\S]*?)<\/script>/.exec(page)[1]
 const view=(search,kept,on)=>{
  const classes=new Set(),document={documentElement:{classList:{add:c=>classes.add(c)}},body:{dataset:{scene:'streets'}}}
  new Function('document','location','localStorage',on===undefined?body:body.replace(/const first=(true|false)/,'const first='+on))(document,{search},kept?{lumenFront:kept}:{})
  return [...classes].join(' ')
 }
 assert.equal(view('',''),'front calm','a new visitor does not meet the calm view')
 assert.equal(view('?city=paris','camera'),'front','whoever chose the instrument does not keep it')
 assert.equal(view('?instrument',''),'','?instrument does not give the old page')
 assert.equal(view('?daily=1',''),'','the daily challenge lost its instrument')
 assert.equal(view('','',false),'','with the switch off the page is not the old one')
 assert.equal(view('?front','',false),'front calm','with the switch off ?front does not show the calm view')
}
for(const id of ['front','frontField','frontShoot','frontCamera','calmBtn','frontPlace','frontHour','frontBack','frontShuffle','frontShelf','frontHint'])
 assert(page.includes('id="'+id+'"'),'#'+id+' is missing')
// Every control without words has a name for a screen reader.
for(const [,tag] of page.slice(page.indexOf('<div id="front"'),page.indexOf('<footer')).matchAll(/<(button[^>]*|input[^>]*)>/g))
 assert(/aria-label=|title=/.test(tag),'no name: '+tag)
// What a calm button presses is in the page: no second control.
for(const [,id] of code.matchAll(/\$\('([a-zA-Z]+)'\)\??\.click\(\)/g))
 assert(page.includes('id="'+id+'"')||read('camera.js').includes('id="'+id+'"'),'#'+id+' does not exist')
for(const id of ['motion','walk','aerial'])assert(page.includes('id="'+id+'"'))
// The instrument is hidden, not removed, and only in the calm view.
assert(/\.calm body>header,\.calm #deck\{display:none\}/.test(css))
assert(!/(^|\})\s*(header|#deck|footer)[^{]*\{[^}]*display:none/.test(css.replace(/\.calm[^{]*\{[^}]*\}/g,'')),'the instrument is hidden outside the calm view')
assert(/font-size:16px/.test(css.match(/#frontField\{[^}]*\}/)[0]),'a phone zooms the page into a field with smaller letters')
assert(/prefers-reduced-motion/.test(css))
// 4. The shelf knows it, and the finder fills the window when it is calm.
assert(shelf.some(f=>f.id==='front'&&f.always))
assert(/fill\(\)\|\|calm\(\)/.test(read('viewfinder.js')))
assert(/contains\('calm'\)&&!root\.contains\('framing'\)/.test(read('viewfinder.js')),'a photograph shows the frame of the sensor')
assert(!read('camera.js').includes('front.js'),'the camera knows nothing of the calm view')
// Three hints at most.
assert(Object.keys(eval('('+/const hints=(\{[^}]*\})/.exec(code)[1]+')')).length<=3)
// Words on glass over a picture: the picture may be snow or night. Each must keep 4.5 to 1 over both.
{
 const rgba=h=>{h=h.slice(1);if(h.length<6)h=[...h].map(c=>c+c).join('');return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)).concat(h.length>6?parseInt(h.slice(6,8),16)/255:1)}
 const mix=(top,under)=>{const [r,g,b,a]=rgba(top);return [r,g,b].map((v,i)=>v*a+under[i]*(1-a))}
 const light=c=>{const [r,g,b]=c.map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b}
 const ratio=(a,b)=>{const [hi,lo]=[light(a),light(b)].sort((x,y)=>y-x);return (hi+.05)/(lo+.05)}
 const rule=name=>css.match(new RegExp(name.replace(/[#.:]/g,'\\$&')+'\\{[^}]*\\}'))?.[0]??assert.fail('no rule '+name)
 const glass=/--glass:(#[0-9a-f]+)/.exec(css)[1]
 const pairs=[['the field',"#fff",glass],['the place',"#fff",glass],
  ['the hour',/color:(#[0-9a-f]+)/.exec(rule('#frontHour'))[1],glass],
  ['words to press',/color:(#[0-9a-f]+)/.exec(rule('#frontTry button'))[1],glass],
  ['the hint in the field',/color:(#[0-9a-f]+)/.exec(rule('#frontField::placeholder'))[1],glass],
  ['a hint',"#fff",/background:(#[0-9a-f]+)/.exec(rule('#frontHint'))[1]],
  ['the state of the start',/[;{]color:(#[0-9a-f]+)/.exec(rule('.calm #load #bootState'))[1],/background:(#[0-9a-f]+)/.exec(rule('.calm #load #bootState'))[1]],
  ['the words of a postcard',/[;{ ]color:(#[0-9a-f]+)/.exec(rule('#cardSaid'))[1],/background:(#[0-9a-f]+)/.exec(rule('#cardSaid'))[1]]]
 for(const [name,ink,ground] of pairs)for(const picture of [[255,255,255],[0,0,0],[128,128,128]]){
   const under=mix(ground,picture),over=mix(ink,under),is=ratio(over,under)
   assert(is>=4.5,name+' has '+is.toFixed(2)+' to 1 over a picture of '+picture[0])
 }
}
// 5. A postcard. The page reads the stamp before the first paint with its own few lines, which must agree with
// what front.js wrote; a stamp that is not one is refused; the words are text of bounded length.
const unstamp=eval(/\/\*stamp\*\/const unstamp=([^]*?)\/\*end\*\//.exec(page)[1])
{
 const w=14,h=8,rgba=new Uint8ClampedArray(4*w*h)
 for(let i=0;i<rgba.length;i++)rgba[i]=i%4===3?255:(i*37+11)%256
 const text=stampOf(rgba,w,h),back=unstamp(text)
 assert.equal(text.length,2+2*w*h)
 assert(/^[\w-]+$/.test(text),'a stamp needs no escaping in a link')
 assert.equal(back.w,w);assert.equal(back.h,h)
 let worst=0
 for(let i=0;i<rgba.length;i++)worst=Math.max(worst,Math.abs(back.d[i]-rgba[i]))
 assert(worst<=17,'a stamp is off by '+worst)
 // Dark tones keep their steps: 0, 1 and 5 of 255 are not all the same.
 assert.equal(unstamp(stampOf(new Uint8ClampedArray(4*4).fill(0),2,2)).d[0],0)
 for(const bad of ['',text.slice(1),text+'A','!'+text.slice(1),text.slice(0,-1)+'*','BB'+'AA','hh'+'A'.repeat(2*33*33)])assert.equal(unstamp(bad),null,bad.slice(0,9))
 const link=postcard('https://example.org/?city=tokyo#v=abc','  wish you\n were   here  ',text),url=new URL(link)
 assert.equal(url.searchParams.get('say'),'wish you were here')
 assert.equal(url.searchParams.get('stamp'),text)
 assert.equal(url.hash,'#v=abc');assert.equal(url.searchParams.get('city'),'tokyo')
 assert.equal(new URL(postcard(link,'x'.repeat(999),'')).searchParams.get('say').length,SAY)
 assert(!new URL(postcard(link,'','')).search.includes('say'),'a card without words keeps the plain link')
 assert(/textContent=/.test(/id='cardSaid'[^\n]*/.exec(page)[0])&&!/innerHTML/.test(page.slice(page.indexOf('/*stamp*/'),page.indexOf('window.startup'))),'the words of a stranger are text, never markup')
}

// A page that is leaving stores words only. Reading a picture back there made the next address wait for ever.
{
 const from=code.indexOf("addEventListener('pagehide'"),leaving=code.slice(from,code.indexOf('\n })',from))
 assert(from>0&&leaving.includes('sessionStorage.lumenPoster'),'a reload has lost the view that it left')
 assert(!/toDataURL|getImageData|toBlob|drawImage|develop\(|grab\(/.test(leaving),'a page that leaves waits for the graphics card')
}
// A narrow window keeps the name of the place whole, and the field still says what it is for.
assert(css.includes('#frontHour span{display:none}')&&code.includes("'Ask or go anywhere'"),'a phone cuts the place or the words of the field')
// While the card prepares, the calm view says that the picture gets sharper, and stops saying it when it has.
assert(page.includes('id="frontWarm" role="status" hidden')&&/room\.warming\|\|room\.probing/.test(code)&&/\n warming\(\)\n let shown=0/.test(code)&&/if\(on\)warmer=setTimeout/.test(code),'a coarse first minute goes without a word')
// Before the module is there the page's own words stand in the field: they must fit a phone.
assert(/id="frontField"[^>]* placeholder="Ask or go anywhere"/.test(page),'the first words in the field are cut on a phone')
console.log('front: '+moments.length+' moments, sentences read, the page is calm before it paints')
