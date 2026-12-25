// The people of dist/lives.js against what offices of statistics count. The numbers
// below were copied from the published tables on 24 December 2026 and not from
// dist/names.js: what the page draws from is held against what it should come to.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {whoIs,ageFor} from '../dist/lives.js'
import {bodyOf} from '../dist/people.js'
import {uniforms} from '../dist/wardrobe.js'
import {basisOf} from '../dist/gazetteer.js'

const {abs,sqrt,floor}=Math,golden=i=>i*.6180339887%1,N=8000,countries=['us','uk','fr','jp','it']
const cpu=()=>{const {user,system}=process.cpuUsage();return (user+system)/1000}
// No chance, no clock of this machine and no network while people are made.
const clock=Date,shut=what=>()=>{throw Error('asked for '+what)}
Math.random=shut('chance')
globalThis.fetch=shut('the network')
globalThis.Date=class extends clock{constructor(...a){a.length?super(...a):shut('the clock')()}static now(){shut('the clock')()}}

const began=cpu(),crowd={}
for(const country of [...countries,''])crowd[country]=Array.from({length:N},(_,i)=>whoIs(golden(i),{country}))
const each=(cpu()-began)/N/6
assert.ok(each<.2,`one person takes ${each.toFixed(3)} ms`)
const share=(list,is)=>list.filter(is).length/list.length
// As far from the published share as a draw of so many may be: four spreads.
const near=(got,published,n,what,loose=0)=>{const off=4*sqrt(published*(1-published)/n)+loose;assert.ok(abs(got-published)<off,`${what}: ${(got*100).toFixed(2)} % here, ${(published*100).toFixed(2)} % published, ${(off*100).toFixed(2)} allowed`)}
const count=list=>{const n=new Map();for(const w of list)n.set(w,(n.get(w)??0)+1);return n}
const first=n=>[...n].reduce((a,b)=>b[1]>a[1]?b:a)[0]

// 1. Ages. United Nations, World Population Prospects 2024, medium variant, 2026, of all
// who are 5 to 89 years old: the median, the share from 65 on and the share below 15.
const ages={us:[41.4,.1927,.1231],uk:[42.8,.2017,.1243],fr:[44.8,.2287,.118],jp:[51.3,.2933,.0838],it:[50.2,.2525,.0851]}
for(const [country,[median,old,young]] of Object.entries(ages)){
 const years=Float64Array.from({length:N},(_,i)=>ageFor(golden(i),country)).sort()
 assert.ok(abs(years[N/2]-median)<1,`${country}: median age ${years[N/2].toFixed(1)}, published ${median}`)
 near(share(crowd[country],w=>w.age>64),old,N,country+' from 65 on')
 near(share(crowd[country],w=>w.age<15),young,N,country+' below 15')
 assert.ok(years[0]>=5&&years[N-1]<90)
}

// 2. Family names, bearers of 10,000. us: Census Bureau, Surnames in the 2010 Census.
// it: residents of the towns that names.js lists. jp: people of Japan in Wikidata.
const families={us:'Smith 82.8 Johnson 65.5 Williams 55.1 Brown 48.7 Jones 48.3 Garcia 39.5 Miller 39.4 Davis 37.8',jp:'Tanaka 152.1 Satō 139.7 Takahashi 131.7 Suzuki 118.2 Kobayashi 110.9 Nakamura 110.8',it:'Rossi 26.7 Russo 24.5 Ferrari 18.6'}
for(const [country,text] of Object.entries(families)){
 const n=count(crowd[country].map(w=>w.family))
 for(const [,name,published] of text.matchAll(/(\S+) ([\d.]+)/g))near((n.get(name)??0)/N,published/1e4,N,`${country} ${name}`,.0004)
 assert.ok(n.size>180,`${country}: ${n.size} family names`)
}
assert.equal(first(count(crowd.us.map(w=>w.family))),'Smith')
// The tables of the United Kingdom and France come from people of note in Wikidata. Held
// against them from outside, without their numbers: names that the statistical offices
// (ONS for England and Wales, INSEE for France) report among the very most common ones.
const leading=(list,most)=>[...count(list)].sort((a,b)=>b[1]-a[1]).slice(0,most).map(([name])=>name)
// People of note are not a census: a name may be missing here that an office has near
// its head. Every such name is counted and printed, and one in five is the most.
const missed=[];let asked=0
const known={uk:'Smith Jones Williams Taylor Brown',fr:'Martin Bernard Thomas Petit Robert'}
for(const [country,names] of Object.entries(known)){
 const list=crowd[country].map(w=>w.family),top=leading(list,40)
 for(const name of names.split(' ')){asked++;if(!top.includes(name))missed.push(`${country} ${name}`)}
 assert.ok(new Set(list).size>180,country+' has many family names')
}
assert.equal(first(count(crowd.uk.map(w=>w.family))),'Smith')
assert.equal(first(count(crowd.fr.map(w=>w.family))),'Martin')

// 3. Given names of a sex and a decade of birth, births of 10,000; ! after it is the
// most common one by far. us: Social Security Administration. it, jp: as above.
// 0 women, 1 men.
const births=`us 0 1930 Mary 519 !|us 0 1950 Mary 319 !|us 0 1970 Jennifer 356 !|us 0 1980 Jessica 254|us 0 2010 Emma 103|us 1 1930 Robert 544|us 1 1960 Michael 427|us 1 1990 Michael 224 !|us 1 2010 Noah 90
it 0 1930 Maria 1164 !|it 0 1960 Maria 587 !|it 0 1990 Giulia 328|it 0 2010 Sofia 352|it 1 1930 Giuseppe 559 !|it 1 1960 Giuseppe 385 !|it 1 1990 Francesco 384|it 1 2010 Leonardo 322
jp 0 1950 Keiko 304|jp 0 1950 Yōko 285|jp 1 1930 Hiroshi 360 !|jp 1 1950 Hiroshi 254 !|jp 1 1970 Daisuke 185`
const M=1500
for(const row of births.split(/[|\n]/)){
 const [country,sex,decade,name,published,top]=row.split(' ')
 const n=count(Array.from({length:M},(_,i)=>whoIs(golden(i),{country,sex:+sex,age:2026-decade-i%10,date:'2026-12-24'}).given)),got=(n.get(name)??0)/M
 near(got,published/1e4,M,`${row}, births`)
 if(top)assert.equal(first(n),name,row)
}
// uk and fr, from outside as the family names: two or three names that ONS (Baby names in
// England and Wales, historical data) and INSEE (Fichier des prénoms) have near the head
// of that decade are among the 15 most common ones here.
const heads=`uk 0 1930 Margaret Jean Mary|uk 0 1950 Susan Linda Margaret|uk 0 1970 Sarah Claire Emma|uk 0 1990 Sophie Jessica Charlotte
uk 1 1930 John Peter William|uk 1 1950 David John Stephen|uk 1 1970 Paul Mark David|uk 1 1990 Jack Thomas James
fr 0 1930 Marie Monique Jacqueline|fr 0 1950 Martine Françoise Monique|fr 0 1970 Sandrine Stéphanie Nathalie|fr 0 1990 Marine Laura Camille
fr 1 1930 Jean Pierre Jacques|fr 1 1950 Michel Alain Patrick|fr 1 1970 Christophe Stéphane David|fr 1 1990 Thomas Alexandre Maxime`
for(const row of heads.split(/[|\n]/)){
 const [country,sex,decade,...names]=row.split(' ')
 const top=leading(Array.from({length:M},(_,i)=>whoIs(golden(i),{country,sex:+sex,age:2026-decade-i%10,date:'2026-12-24'}).given),15)
 for(const name of names){asked++;if(!top.includes(name))missed.push(`${country} ${sex} ${decade} ${name}`)}
}
assert.ok(missed.length<=asked/5,`uk and fr: ${missed.length} of ${asked} names of the offices are not among the most common here: ${missed.join(', ')}`)
console.log(`  uk and fr (Wikidata) against the most common names of ONS and INSEE: ${asked-missed.length} of ${asked} are among the most common here${missed.length?'; not: '+missed.join(', '):''}`)
// What was in fashion then is not in fashion now, whatever else the tables do.
const bornIn=(country,from,to,sex)=>count(crowd[country].filter(w=>w.sex===sex&&w.born>=from&&w.born<to).map(w=>w.given))
for(const [country,sex,old,young] of [['us',0,'Betty','Madison'],['uk',0,'Joan','Chloe'],['fr',0,'Monique','Emma'],['it',1,'Aldo','Mattia'],['jp',0,'Yoshiko','Hina']]){
 const then=bornIn(country,1930,1950,sex),now=bornIn(country,2000,2022,sex)
 assert.ok(then.get(old)&&!now.get(old)&&now.get(young)&&!then.get(young),`${country}: ${old} is of the old and ${young} of the young`)
}

// 4. Work. ILOSTAT, employment-to-population ratio by sex and age 2025 (women and men
// from 25, 35 and 45 on), and of those who work the share in health and care of women,
// in crafts of men (employment by sex and economic activity; Italy 2024, Japan 2023).
const labour={us:[[74.6,75.4,75],[85.4,87.9,85.2],25.3,28.6],uk:[[80.4,80.9,80.6],[87.5,90.2,87.1],22.7,23.5],fr:[[76,80.3,82.1],[82.3,88.5,87.1],24,30],jp:[[85.7,81.7,82],[91.6,93.3,93.4],23,32.9],it:[[60.3,65.9,67.5],[76.3,87.7,88],19.4,37.8]}
const trades=/^(office|shop|food|school|care|craft|transport|public)$/,kinds=/^(office|shop|food|school|study|care|craft|transport|public|home|retired|child|visitor)$/
for(const [country,[women,men,care,craft]] of Object.entries(labour)){
 const locals=crowd[country].filter(w=>w.work.kind!=='visitor'),grown=[0,1].map(sex=>locals.filter(w=>w.sex===sex&&w.age>24&&w.age<65))
 for(const sex of [0,1]){
   for(const [i,published] of [women,men][sex].entries()){
     const list=grown[sex].filter(w=>floor((w.age-25)/10)===i)
     near(share(list,w=>trades.test(w.work.kind)),published/100,list.length,`${country}, ${sex?'men':'women'} from ${25+10*i} who work`)
   }
   const busy=grown[sex].filter(w=>trades.test(w.work.kind)),[kind,published]=[['care',care],['craft',craft]][sex]
   near(share(busy,w=>w.work.kind===kind),published/100,busy.length,`${country}: ${kind}`)
 }
 const of=(from,to)=>crowd[country].filter(w=>w.age>=from&&w.age<=to)
 assert.ok(of(0,14).every(w=>w.work.kind==='child'))
 assert.ok(share(of(15,22),w=>w.work.kind==='study')>.5,country+': most learn')
 assert.ok(share(of(67,90),w=>w.work.kind==='retired')>.55,country+': most are retired')
}

// 5. Everything has its shape, says that it is assumed in a word of gazetteer.js, and
// is kind: none of these topics, in names neither.
const facts='age,born,calls,family,given,likes,name,script,sex,temper,work'.split(',')
const forbidden=/\b(gods?|pray\w*|religio\w*|faith|church|mosque|temple|synagogue|bible|heaven|hell|holy|bless\w*|christmas|sick|ill|illness|disease|doctor|hospital|medicine|pills?|pain|ache|diet|fat|thin|weight|pregnant|die|dead|death|drunk|beer|wine|vote\w*|election|government|president|minister|politic\w*|protest|war|army|soldier|foreign\w*|immigra\w*|race|accent|native|tourist|unemployed|jobless|money|salary|wages?|pay|paid|rich|poor|cheap|expensive|price|cost|debt|rent|bank|tax|insurance|lover?|boyfriend|girlfriend|husband|wife|widow\w*|married|single|dating|sexy?|handsome|pretty|beautiful|darling|dear|honey|babe|stupid|idiot|fool|dumb|ugly|hate|damn|bloody|crap|moron|lazy|loser|alone|address|gun|shoot\w*)\b/i
const titles=new Set(),likes=new Set(),fine=new Set()
// The same words come again and again: each is read once.
const kindly=text=>fine.has(text)||!forbidden.test(text)&&!!fine.add(text)
for(const [country,list] of Object.entries(crowd))for(const w of list){
 const {hours,days,kind,title}=w.work,say=`${country} ${w.seed}: ${w.name}`
 for(const text of [w.given,w.family,title,w.temper,...w.likes])if(!kindly(text))assert.fail(`${say}: ${text}`)
 if(!kinds.test(kind)||!/^\p{Ll}[\p{L} ]{2,39}$/u.test(title))assert.fail(`${say}: ${kind}, ${title}`)
 if(!/^(brisk|warm|shy|dry|chatty)$/.test(w.temper)||w.age<13&&/brisk|dry/.test(w.temper))assert.fail(`${say}: ${w.temper}`)
 if(w.likes.length<2||w.likes.length>3||new Set(w.likes).size<w.likes.length)assert.fail(`${say}: ${w.likes}`)
 if(hours===null?days!==null:!(hours[0]>=0&&hours[0]<hours[1]&&hours[1]<=24&&days.every((d,i)=>d>=0&&d<7&&(!i||d>days[i-1]))))assert.fail(`${say}: ${hours}, ${days}`)
 if(w.name!==(country==='jp'?w.family+' '+w.given:w.given+' '+w.family)||w.born!==2026-w.age)assert.fail(say)
 if(country==='jp'?!/^[\u3005\u4e00-\u9fff]+ [\u3005\u3040-\u9fff]+$/.test(w.script):w.script!==undefined)assert.fail(`${say}: ${w.script}`)
 titles.add(title);w.likes.forEach(l=>likes.add(l))
}
for(const country of [...countries,'']){
 const {known,...w}=crowd[country][7]
 assert.deepEqual(Object.keys(known).sort(),facts)
 for(const key of Object.keys(w))assert.ok(key==='seed'||known[key],key+' says how it is known')
 for(const [key,said] of Object.entries(known))assert.ok(said.startsWith('assumed')&&basisOf(said)[1]==='assumed'&&!forbidden.test(said),`${key}: ${said}`)
 const {kind,title,hours,days,...more}=w.work
 assert.deepEqual(more,{})
}
const grown=(country,sex,age)=>whoIs(.3,{country,sex,age})
assert.match(grown('jp',0,40).calls,/^\S+-san$/)
assert.match(grown('fr',0,40).calls,/^Madame /)
assert.match(grown('it',1,40).calls,/^Signor /)
assert.match(grown('uk',0,40).calls,/^Ms /)
for(const country of ['us','uk','fr','it'])assert.equal(grown(country,1,9).calls,grown(country,1,9).given,'children have no more than their given name')
// Nobody is somebody real: these two halves of a name are common, and never meet.
for(const [country,sex,age,given,family] of [['us',1,61,'Michael','Jackson'],['us',1,91,'James','Brown'],['uk',0,56,'Naomi','Campbell'],['uk',1,88,'John','Smith'],['fr',1,78,'Michel','Simon'],['jp',1,54,'Takuya','Kimura'],['jp',0,86,'Yōko','Ono'],['it',1,66,'Paolo','Rossi']]){
 for(let i=0;i<5000;i++){const w=whoIs(golden(i),{country,sex,age});if(w.given===given&&w.family===family)assert.fail(w.name)}
}

// 6. What somebody wears for work is what they do, and they are of an age for it.
const does={waiter:'food',seller:'shop',courier:'transport',gondolier:'transport',boatman:'transport',driver:'transport',chauffeur:'transport',police:'public',firefighter:'public',medic:'care',worker:'craft',carrier:'transport',child:'child'}
for(const role of Object.keys(uniforms))for(const country of countries)for(let i=0;i<60;i++){
 const seed=golden(i),hour=i*.41%24,date='2026-10-'+String(5+i%7).padStart(2,'0'),age=ageFor(seed,country,role),w=whoIs(seed,{country,date,role,age,hour})
 if(does[role])assert.equal(w.work.kind,does[role],role)
 if(role==='child')assert.ok(age>=5&&age<=12)
 else if(role==='old')assert.ok(age>=68&&age<=88)
 else assert.ok(age>=14,`${role} of ${age}`)
 if(does[role]&&role!=='child'){
   assert.ok(age>=18&&age<71)
   assert.ok(w.work.hours[0]<=hour&&hour<=w.work.hours[1]&&w.work.days.includes((1+i%7)%7),`${role} at ${hour}: ${w.work.hours}, ${w.work.days}`)
 }
}
assert.equal(whoIs(.2,{country:'fr',role:'waiter',sex:0,age:30}).work.title,'waitress')
assert.equal(whoIs(.2,{country:'fr',role:'waiter',sex:1,age:30}).work.title,'waiter')
// No school in August, and some in October.
for(const [date,open] of [['2026-08-05',0],['2026-10-07',1]])for(const country of countries)assert.equal(+(whoIs(.4,{country,date,role:'child',age:9}).work.days.length>0),open,country+' '+date)

// 7. The same seed is the same person: the sex is that of the body, whoever was asked
// for before, in this copy of the module and in a new one that starts elsewhere.
const again=await import('../dist/lives.js?again')
for(let i=2999;i>=0;i-=7)for(const country of [...countries,'']){
 assert.deepEqual(again.whoIs(golden(i),{country}),crowd[country][i])
 assert.deepEqual(whoIs(golden(i),{country}),crowd[country][i])
}
for(let i=0;i<1500;i++){
 const seed=golden(i),b=bodyOf(seed)
 assert.equal(whoIs(seed).sex,b.sex)
 // As the page asks: with the measures of the body, whose age has a fraction.
 const w=whoIs(seed,{country:'uk',sex:b.sex,age:b.age})
 assert.equal(w.age,floor(b.age))
 assert.deepEqual(whoIs(seed,{country:'uk',sex:w.sex,age:w.age}),w)
}
// Weather and hour change nothing about her, nor does another day of the same year.
for(let i=0;i<300;i++){
 const {work:_,...spring}=whoIs(golden(i),{country:'it',date:'2026-03-01'}),{work:__,...autumn}=whoIs(golden(i),{country:'it',date:'2026-11-30'})
 assert.deepEqual(spring,autumn)
}

// 8. Small, and with nothing to fetch.
for(const [file,most] of [['names',60],['lives',40]]){
 const text=readFileSync(new URL(`../dist/${file}.js`,import.meta.url))
 assert.ok(text.length<most*1000,`${file}.js has ${text.length} bytes`)
 assert.doesNotMatch(String(text),/Math\.random|Date\.now|new Date\(\)|fetch\(|https?:|\u2013|\u2014|;$/m)
}
console.log(`lives: ${6*N} people of ${countries.length} countries and of nowhere are as old and named as published (${Object.keys(ages).length*3} ages, ${Object.values(families).join(' ').split(/ (?=\p{L})/u).length} family names, ${births.split(/[|\n]/).length} given names of a decade), those of uk and fr lead where they should (${heads.split(/[|\n]/).length} decades), and at work as published (${countries.length*8} shares of work), ${titles.size} titles and ${likes.size} likes are kind, the same seed is the same person; ${each.toFixed(4)} ms each, ${((cpu()-began)/1000).toFixed(1)} s`)
