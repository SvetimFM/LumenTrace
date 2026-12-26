// Who somebody is: the seed that makes a body (people.js) and its clothes (wardrobe.js)
// also makes a name, a year of birth, work, a temper and two or three things she likes.
// Everybody here is made up. The shares are those of the country, so that a street is
// as old, as busy and as full of Smiths as it is there, but nothing is known of anyone:
// every fact says that it is assumed.
//
// Measured: names and ages (names.js has the sources). How many women and men of an age
// work, and in what: ILOSTAT, International Labour Organization, employment-to-population
// ratio by sex and age 2025 (EMP_DWAP_SEX_AGE_RT) and employment by sex and economic
// activity (EMP_TEMP_SEX_AGE_ECO_NB: France, the United Kingdom and the United States
// 2025, Italy 2024, Japan 2023), CC BY 4.0. Its activities are put together here to
// eight kinds, farms and mines left out: nobody in a street works there.
// Assumed: how work thins out from 65 to 89 (only the whole is counted), who studies, who
// stays at home, how many are on a visit, titles, shifts and holidays, tempers and likes.
import {rng} from './world.js?v=0e2865b371bb'
import {agesOf} from './wardrobe.js?v=0e2865b371bb'
import {given,family,pyramid} from './names.js?v=0e2865b371bb'
const {min,max,floor,round,imul}=Math

// The same person draws the same lot for the same question, whatever was asked before.
function lot(seed,question){
 let h=2166136261^floor(((+seed||0)%1+1)%1*4294967296)
 for(let i=0;i<question.length;i++)h=imul(h^question.charCodeAt(i),16777619)
 h=imul(h^h>>>16,2246822507)
 h=imul(h^h>>>13,3266489909)
 return ((h^h>>>16)>>>0)/4294967296
}
const oneOf=(list,u)=>list[floor(u*list.length)]
// 0 a woman, 1 a man: the fourth lot of the seed, as bodyOf draws it.
function sexOf(seed){
 const r=rng(floor(seed*4294967296)>>>0)
 for(let i=0;i<3;i++)r()
 return +(r()<.5)
}
// Tables are only taken apart when somebody asks for them, and then once.
const made=new Map()
const once=(key,make)=>{
 if(!made.has(key))made.set(key,make())
 return made.get(key)
}
// Rows of [what, share], and the row that a lot between 0 and 1 falls on.
function ladder(rows){
 let sum=0
 const to=Float64Array.from(rows,([,share])=>sum+=share)
 return u=>{
   let a=0,b=rows.length-1
   for(u*=sum;a<b;){const m=a+b>>1;to[m]>u?b=m:a=m+1}
   return rows[a][0]
 }
}
// Names with a share of their own, and the rest of 10,000 evenly for those without.
function shared(exact,others){
 const rest=max(0,10000-exact.reduce((sum,[,share])=>sum+share,0))/max(1,others.length)
 return ladder([...exact,...others.map(name=>[name,rest])])
}
// In names.js the way to write a Japanese name follows it: Akari明里/朱里.
const spelt=word=>{
 const at=word.search(/[\u3005\u4e00-\u9fff]/)
 return at<0?[word]:[word.slice(0,at),...word.slice(at).split('/')]
}
const numbered=word=>{const at=word.lastIndexOf(' ');return [word.slice(0,at),word.slice(at+1)]}
const familiesOf=land=>once(land,()=>{
 const [exact,others]=family[land]
 return shared(exact.split('|').map(numbered).map(([name,share])=>[name,+share]),others.split('|'))
})
// For each decade of birth the names of that sex, and how they are written.
const givenOf=(land,sex)=>once(land+sex,()=>{
 const [first,then]=given[land][sex],written=new Map(),exact=Array.from({length:9},()=>[]),others=Array.from({length:9},()=>[])
 const read=word=>{const [name,...ways]=spelt(word);if(ways.length)written.set(name,ways);return name}
 for(const row of first.split('|')){
   const [word,shares]=numbered(row),name=read(word)
   shares.split(',').forEach((share,i)=>{if(share)exact[i].push([name,+share])})
 }
 for(const line of then.split('\n'))for(const word of line.slice(3).split('|')){
   const name=read(word)
   for(let i=+line[0];i<=+line[1];i++)if(!exact[i].some(([other])=>other===name))others[i].push(name)
 }
 return {written,of:exact.map((list,i)=>shared(list,others[i]))}
})
// Names that everybody would take for somebody in particular. Nobody here is anybody
// real, so whoever draws such a pair gets another family name. The list is short and
// from general knowledge: a common name always belongs to somebody somewhere.
const taken=new Set(`Michael Jackson|Janet Jackson|Michael Jordan|George Washington|John Kennedy|Jacqueline Kennedy|George Bush|Barbara Bush|Laura Bush|James Brown
Chris Brown|Elizabeth Taylor|Jennifer Lopez|Betty White|Barry White|Jack White|Jimmy Carter|Diana Ross|Bruce Lee|Harper Lee|Stephen King|Martin King
Kevin Hart|Chris Evans|Tina Turner|Emma Watson|James Watson|Naomi Campbell|Richard Burton|Tim Burton|Alexander Hamilton|Margaret Hamilton|Oliver Reed
Andrew Murray|Jeremy Hunt|James Hunt|Helen Hunt|Keith Richards|Adam Smith|Margaret Smith|Harold Wilson|Brian Wilson|Owen Wilson|Miles Davis
Angela Davis|Jesse James|Henry James|Paul Allen|Peter Parker|Dorothy Parker|Naomi Watts|Ronnie Wood|Natalie Wood|Robert Burns|Morgan Freeman
Cameron Diaz|Penelope Cruz|Alex Ferguson|Jesse Owens|Grace Kelly|Thomas Martin|Robin Williams|Michelle Williams|Vanessa Williams|Matthew Perry
Tyler Perry|Ryan Reynolds|Debbie Reynolds|Julia Roberts|Emma Roberts|John Roberts|Gerald Ford|Henry Ford|Betty Ford|Doris Day|Lisa Simpson
Jessica Simpson|Sharon Stone|Emma Stone|Oliver Stone|Roger Stone|Steve Martin|Dean Martin|Ricky Martin|George Martin|Chris Martin|Steve Harvey
Elizabeth Warren|Paul Newman|John Adams|Bryan Adams|Amy Adams|Douglas Adams|Ryan Adams|Eric Adams|George Harrison|Benjamin Harrison|James Stewart
Martha Stewart|Kristen Stewart|Patrick Stewart|Benjamin Franklin|Andrew Jackson|Samuel Jackson|Jesse Jackson|Peter Jackson|Carrie Fisher|Alan Moore
Roger Moore|Michael Moore|Bobby Moore|Tim Cook|Thomas Cook|James Cook|Robin Cook|Daniel Craig|Larry Craig|Colin Powell|George Russell|Mary Berry
John Terry|Ashley Cole|Natalie Cole|Cheryl Cole|Alan Bennett|Tony Bennett|Ian Fleming|Alexander Fleming|Norman Foster|Samuel Johnson|Andrew Johnson
Amy Johnson|Jack Johnson|Robert Johnson|Bruce Willis|Amy Grant|Anthony Hopkins|Michael Howard|Catherine Howard|Leslie Howard|Joan Collins
Michael Collins|Lily Collins|Suzanne Collins|Rose West|Fred West|Adam West|Dominic West|Tracy Chapman|Mark Chapman|Howard Hughes|Robert Hughes
Billy Graham|Martha Graham|Arthur Miller|Henry Miller|Glenn Miller|Stephen Miller|Jonathan Edwards|Blake Edwards|John Edwards|Walter White
Jordan Peterson|Oscar Peterson|Elizabeth Holmes|Katie Holmes|Larry Holmes|Kelly Holmes|Richard Harris|Thomas Harris|Theresa May|Brian May|James May
Victoria Wood|David Davis|Robert Kennedy|Edward Kennedy|Charles Kennedy|Caroline Kennedy|Ian Wright|Frank Wright|Richard Wright|James Baker|Colin Baker
David Mitchell|Margaret Mitchell|Walter Scott|Andrew Scott|Robert Scott|Jimmy Carr|Alan Carr|James Taylor|Roger Taylor|Lawrence Taylor|Tony Robinson
Bobby Robinson|Edward Robinson|Mary Robinson|Kenneth Clark|Alan Clark|Helen Clark|Annie Hall|Jerry Hall|Rebecca Hall|Peter Hall|Shirley Jackson
Alan Jackson|Harry Hill|Jimmy Hill|Ruby Walsh|Louis Walsh|Gordon Brown|Harry Potter|Tom Jones|James Bond|Kate Middleton|Catherine Middleton
Lewis Hamilton|Sam Smith|Neil Young|Charlie Parker|Charlie Watts|Michael Owen|Clive Owen|Muhammad Ali|Mohammad Ali|Mohammed Ali|Katy Perry
Harrison Ford|Tom Ford|Nicola Adams|Mandy Moore|Demi Moore|Elliot Page|Thomas Hardy|Tom Hardy|Oliver Hardy|Donald Glover|Danny Glover|Isaac Newton
Jodie Foster|Ben Foster|Alan Davies|Geoffrey Howe|Frederick West|Graham Chapman|Sienna Miller|Shaun White|Mason Greenwood|Jack Nicholson|Tony Abbott
Diane Abbott|Edward Heath|George Osborne|John Osborne|Nigel Kennedy|Nigel Lawson|Stuart Pearce|Tom Baker|Josephine Baker|Graham Taylor|Lewis Carroll
Anne Robinson|Tommy Robinson|Kenneth Clarke|Arthur Clarke|Emilia Clarke|Charles Clarke|Stuart Hall|Freddie Jackson|Graham Hill|Kimberley Walsh
Kirsty Young|Lola Young|Gary Barlow
Paul Simon|Jean Moulin|Michel Blanc|Laurent Blanc|Louis Blanc|Gérard Philippe|Édouard Philippe|Claude François|Raymond Barre|Pierre Richard
Jacques Martin|Marine Martin|Albert Camus|Philippe Petit|Emmanuel Petit|Jean Colin|Henri Rousseau|Jean-Jacques Rousseau|Sandrine Rousseau|Michel Simon
Claude Simon|Didier Deschamps|Marie Laurent|Yves Laurent|Mélanie Laurent|Françoise Hardy|Charles Martel|Jeanne Moreau|Yolande Moreau|Jean Dujardin
Georges Boulanger|Nadia Boulanger|Antoine Dupont|Muriel Robin|Michel Roux|Albert Roux|Benoît Hamon|Maurice Chevalier|Alain Robert|Yves Robert
Hubert Robert|Denis Robert|Louis Renault|Jean Bertrand|Bernard Arnaud|Jean Lefebvre|Marcel Lefebvre|Georges Lefebvre|Henri Lefebvre|Pierre Laurent
Raymond Bernard|Claude Bernard|Tristan Bernard|Daniel Bernard|Sarah Bernard|Alain Bernard|Marie Dubois|Jean Rey|Pierre Rey|Alain Rey|Lucien Lévy
Bernard Lévy
Nina Simone|Sergio Leone|Paolo Rossi|Mario Monti|Giorgia Meloni|Giuseppe Conte|Paolo Conte|Antonio Conte|Giovanni Falcone|Aldo Moro|Enzo Ferrari
Roberto Mancini|Renato Russo|Marco Ferrari|Giovanni Bellini|Vincenzo Bellini|Giovanni Gentile|Giulio Romano|Francesco Greco|Carla Bruni|Nicola Bruni
Sergio Bruni|Emma Marrone|Alessandra Amoroso|Paolo Sorrentino|Carlo Conti|Bruno Conti|Andrea Conti|Leonardo Vinci|Roberta Vinci
Ichirō Suzuki|Haruki Murakami|Takashi Murakami|Keisuke Honda|Hideki Matsui|Takuya Kimura|Yōko Ono|Satoshi Ōno|Jun Matsumoto|Masahiro Tanaka
Yūko Takeuchi|Hideo Kojima|Daisuke Takahashi|Naoki Tanaka|Shunsuke Nakamura|Shinji Ono|Hiroshi Abe|Naoya Inoue|Seiko Matsuda|Ken Watanabe
Machiko Hasegawa|Miyuki Nakajima|Yumi Arai|Tōru Hashimoto|Hitoshi Matsumoto|Shō Sakurai|Masahiro Nakai|Jun'ichi Okada|Akio Morita|Sōichirō Honda
Shigeru Miyamoto|Misaki Itō|Keiko Kitagawa|Shō Hirano|Ryōsuke Yamada|Tarō Okamoto|Makiko Tanaka|Miki Andō|Fumiko Hayashi|Yōko Ogawa|Kei Inoue
Kei Tanaka|Yuriko Koike|Yuriko Ishida|Kyōko Koizumi|Ai Ōtsuka|Aya Matsuura|Aya Sugimoto|Maki Gotō|Yui Ichikawa|Mai Shiraishi|Jun Maeda|Jun Itō
Hiroshi Itō|Hiroshi Sugimoto|Hiroshi Fujiwara|Akira Ishida|Akira Kobayashi
Tony Blair|David Cameron|Kate Bush|Kate Moss|Emma Thompson|Hugh Grant|Hugh Laurie|Stephen Fry|George Michael|Lily Allen|Phil Collins
Julie Andrews|Julie Walters|Andy Murray|Robbie Williams|Christopher Nolan|Christopher Lee|Jimmy Page|Declan Rice|Kyle Walker|Matt Smith
Ian Smith|John Smith|Paul Smith|Will Smith|Patti Smith|Catherine Jones|Brian Jones|Steve Jones|Ann Jones|Alex Jones|Kenneth Williams
Vaughan Williams|Rhys Williams|Serena Williams|Shirley Williams|Dennis Taylor|Mick Taylor|Ray Davies|Russell Davies|Gavin Williamson
Ashley Young|Jimmy Young|Gordon Ramsay|Jamie Oliver|Sophie Marceau|Jean Gabin|Victor Hugo|Thierry Henry|Tony Parker|Michel Berger
Michel Legrand|Michel Bernard|Patrick Bernard|Patrick Dupont|Pierre Bernard|Yves Klein|Romain Gary|Robert Guérin|Gérard Blanc|Roger Martin
Guy Roux|Marc Lévy|Bernard Thomas|Olivier Martinez|Simon Bernard|Luc Besson`.split(/[|\n]/))

// The ages of a country between two of them, by five years of age as it counts them.
function aged(land,sex,u,from=5,to=90){
 const bands=(pyramid[land]??pyramid[''])[sex],part=i=>max(0,min(to,10+5*i)-max(from,5+5*i))/5
 let left=u*bands.reduce((sum,n,i)=>sum+n*part(i),0)
 for(let i=0;i<bands.length;i++){
   const n=bands[i]*part(i)
   if(left<n)return max(from,5+5*i)+left/bands[i]*5
   left-=n
 }
 return to-.01
}
// How old those are whose work or way needs an age, where wardrobe.js has none.
const able={waiter:[18,66],seller:[18,66],courier:[18,55],gondolier:[21,66],boatman:[21,66],driver:[21,66],chauffeur:[24,70],police:[21,60],firefighter:[20,58],medic:[21,62],worker:[18,64],carrier:[18,62],rider:[18,72],cyclist:[14,78]}
const landOf=country=>country==='gb'?'uk':given[country]?country:''
// The age of somebody on the pavement of that country, by its census from 5 years on.
export function ageFor(seed,country='',role=''){
 const [does,...ways]=(role??'').split(' '),worn=agesOf(role??'',seed)
 if(worn)return worn.age
 // Whoever pushes a pram or pulls a suitcase is no child.
 const [from,to]=able[does]??(ways.includes('free')?[18,82]:[5,90])
 return aged(landOf(country),sexOf(seed),lot(seed,'age'),from,to)
}

const trades=['office','shop','food','school','care','craft','transport','public']
// Per cent of the women and of the men who work: from 15, 25, 35, 45, 55, 60 and 65 on.
// Then what those who work do, per cent, in the order of `trades`.
const labour={
 us:[[[49.9,74.6,75.4,75,67.6,52.3,15.2],[21.4,14.4,7,13.1,25.3,8.5,4,6.2]],[[50.1,85.4,87.9,85.2,78.4,61.7,22.3],[24.4,15.4,5.5,5.3,6.6,28.6,9,5.3]]],
 uk:[[[46.7,80.4,80.9,80.6,71,54.7,10.3],[20.6,13.7,5.8,15.5,22.7,7.1,2.4,12.3]],[[45.8,87.5,90.2,87.1,78.5,61.1,15.6],[26.5,13.6,5.3,6.4,6.9,23.5,7.3,10.6]]],
 fr:[[[29.9,76,80.3,82.1,77.2,48.5,3.7],[19.5,16.6,4.5,11.2,24,10.3,2.7,11.3]],[[35.2,82.3,88.5,87.1,82.7,50.5,5.7],[21.4,15.7,5,5.1,5.7,30,7.3,9.6]]],
 jp:[[[50.9,85.7,81.7,82,76.9,65.8,19.6],[18.3,22.2,8.4,6.9,23,13.7,2.9,4.7]],[[48.3,91.6,93.3,93.4,91.2,84.1,34.5],[21.4,16.1,4.3,4,6.6,32.9,8.2,6.5]]],
 it:[[[14.4,60.3,65.9,67.5,59.6,41.6,3.9],[18.6,19.1,7.7,12.8,19.4,14.1,2.4,5.9]],[[21.2,76.3,87.7,88,82.6,59.7,8.8],[17.4,16.4,5.9,3,4.8,37.8,7.2,7.5]]],
}
// Assumed. From 65 on work thins out by five years of age, as much as this, with the
// rate of all who are 65 or more as it was counted.
const thins=[1.8,1.1,.6,.25,.08]
const beyondOf=(land,sex)=>once('beyond'+land+sex,()=>{
 const over=pyramid[land][sex].slice(12),people=over.reduce((sum,n)=>sum+n,0),still=over.reduce((sum,n,i)=>sum+n*thins[i],0)
 return thins.map(thin=>min(.9,labour[land][sex][0][6]/100*thin*people/still))
})
const rateOf=(land,sex,age)=>age>64?beyondOf(land,sex)[min(4,floor((age-65)/5))]:labour[land][sex][0][age<55?floor((age-15)/10):age<60?4:5]/100
// Assumed: how many of an age go to school or university. Of the others who are below
// 25 most work; the count of that age has the jobs of students in it.
const learns=age=>age<18?.95:age<20?.75:age<23?.55:.3

// Titles that take a or an, all assumed. After the title the shift, a + if nobody has it
// before 25 and a - if nobody has it from 67 on. Women and then men where the word differs.
const titles=Object.fromEntries(Object.entries({
 office:'office clerk d|receptionist d|graphic designer d|software developer d|accountant d+|architect d+|engineer d+|translator d+|editor d+|surveyor d|web designer d|project manager d+|journalist d+|illustrator d|call centre agent r-|secretary d|technical drafter d|travel agent d|librarian d|office cleaner e',
 shop:'shop assistant s|bookseller s|florist s|greengrocer s|cashier s|shopkeeper s+|clothes seller s|shelf stacker e-|hairdresser s|shoe seller s|toy seller s|bicycle mechanic s|record seller s|hardware seller s',
 food:'waitress/waiter k|cook k|baker e|barista e|kitchen helper k-|pastry cook e|canteen cook t|chef k+|sandwich maker e|ice cream maker s',
 school:'primary school teacher c+|teacher c+|nursery teacher c-|music teacher c+|teaching assistant c|school caretaker t|lecturer d+|swimming teacher c-|language teacher c+|school secretary c',
 care:'nurse r-|care worker r|midwife/nurse r+-|social worker d+|physiotherapist d+|childminder d|optician s+|veterinary nurse d|home helper e-|youth worker l-',
 craft:'factory worker r-|electrician t|carpenter t|lab technician d|tailor d|printer t|machinist r|mechanic t|painter and decorator t|plumber t|packer r-|upholsterer t|roofer t-|glazier t|instrument maker d+|quality inspector r',
 transport:'bus driver r+-|train driver r+-|parcel carrier t-|warehouse worker r-|train conductor r|tram driver r+-|dispatcher r|truck driver e+-|post sorter e|ticket inspector r',
 public:'town clerk d|park gardener t|museum guide s|street sweeper e-|archivist d+|musician n|stagehand n-|actor n|lifeguard r-|town planner d+|sound technician n|museum attendant s',
}).map(([kind,text])=>[kind,text.split('|')]))
// The titles of a kind that somebody of that age may have: 0 young, 1 grown, 2 old.
const titlesOf=(kind,time)=>once('titles'+kind+time,()=>titles[kind].map(row=>/^(.+) (\w)(\+?)(-?)$/.exec(row)).filter(([,,,grown,ends])=>time?time<2||!ends:!grown).map(([,words,shift])=>({words:words.split('/'),shift})))
const local={uk:{'truck driver':'lorry driver'},us:{'primary school teacher':'elementary school teacher','post sorter':'mail sorter','shop assistant':'store clerk','shopkeeper':'store owner','childminder':'child care worker'}}
// What somebody wears the clothes of (`uniforms` in wardrobe.js), and the title for it.
const duties={waiter:['food','waitress/waiter'],seller:['shop','shop assistant'],courier:['transport','bicycle courier'],gondolier:['transport','gondolier'],boatman:['transport','boat pilot'],driver:['transport','driver'],chauffeur:['transport','taxi driver'],police:['public','police officer'],firefighter:['public','firefighter'],medic:['care','paramedic'],worker:['craft','road worker'],carrier:['transport','parcel carrier']}
const subjects='geography biology history engineering music law design mathematics language architecture physics chemistry art nursing economics drama'.split(' ')
// From and to, on the clock of 24 hours. r: early or late, k: noon or evening.
const shifts={d:[9,17.5],e:[6,14],l:[14,22],s:[10,19],t:[7,16],c:[8,16],n:[15,23]}
const either={r:'el',k:'dl'}
const usual=[1,2,3,4,5]
// When the schools of a country are shut in summer, month and day. Assumed.
const summer={us:[615,825],uk:[722,902],fr:[705,831],jp:[721,831],it:[610,914]}
const lessons={us:[8,15],uk:[8.75,15.25],fr:[8.5,16.5],jp:[8.25,15.25],it:[8.25,16]}
const none=()=>({hours:null,days:null})
// Which days of the week, 0 is Sunday, and from when to when. Assumed.
function shiftOf(seed,land,code){
 const u=lot(seed,'shift'),v=lot(seed,'days'),[from,to]=shifts[either[code]?.[+(u>.55)]??code],by=round(lot(seed,'early')*4)/4-.5
 // Shops of France and Italy shut on Monday, those elsewhere have somebody else that day.
 const days=/[dct]/.test(code)?usual:code==='s'?/fr|it/.test(land)?[2,3,4,5,6]:[1,2,3,4,5,6].filter(day=>day!==1+floor(v*5)):
   Array.from({length:5},(_,i)=>(i+floor(v*7))%7).sort((a,b)=>a-b)
 return {hours:[from+by,to+by],days}
}
// Whoever is met at work has a shift around that hour, and works on that day.
function onDuty(seed,land,code,hour,day){
 const shift=shiftOf(seed,land,code)
 if(!Number.isFinite(hour))return shift
 const from=max(0,min(16,floor((hour-7.75*lot(seed,'shift'))*4)/4)),days=shift.days.includes(day)?shift.days:[...shift.days.slice(1),day].sort((a,b)=>a-b)
 return {hours:[from,from+8],days}
}
function trade(seed,land,sex,age){
 const kind=once('trades'+land+sex,()=>ladder(trades.map((kind,i)=>[kind,labour[land][sex][1][i]])))(lot(seed,'trade'))
 const {words,shift}=oneOf(titlesOf(kind,age<25?0:age<67?1:2),lot(seed,'title')),title=words[sex]??words[0]
 return {kind,title:local[land]?.[title]??title,shift}
}
function workOf(seed,land,sex,age,does,{hour,day,date,country}){
 const holiday=date>=1224||date<=102||date>=summer[land][0]&&date<=summer[land][1]
 const lesson=(hours,days=usual)=>({hours,days:holiday?[]:days})
 if(age<15||does==='child')return {kind:'child',title:age<6?'preschooler':'schoolchild',...lesson(lessons[land],land==='fr'&&age<11?[1,2,4,5]:usual)}
 if(duties[does]){
   const [kind,title]=duties[does]
   return {kind,title:title.split('/')[sex]??local[country]?.[title]??title,...onDuty(seed,land,does==='waiter'?'k':does==='seller'?'s':'r',hour,day)}
 }
 const works=lot(seed,'works')
 if(age<25&&lot(seed,'learns')<learns(age))return {kind:'study',title:age<18?'high school student':oneOf(subjects,lot(seed,'title'))+' student',...lesson(age<18?[8,15.75]:[9.5,15.5])}
 if(age>17&&lot(seed,'visit')<.06)return {kind:'visitor',title:'visitor',...none()}
 if(works<(age<25?.85:rateOf(land,sex,age))){
   const {kind,title,shift}=trade(seed,land,sex,age),when=shiftOf(seed,land,shift)
   return {kind,title,...kind==='school'&&holiday?{...when,days:[]}:when}
 }
 const why=lot(seed,'home')
 if(age>64||age>54&&why<(age-54)/12)return {kind:'retired',title:'retired '+trade(seed,land,sex,40).title,...none()}
 if(age<30&&why<.4)return {kind:'study',title:oneOf(subjects,lot(seed,'title'))+' student',...lesson([9.5,15.5])}
 return {kind:'home',title:age>24&&age<46&&why>.6?'parent at home':why>.3?'homemaker':'volunteer',...none()}
}

// Harmless things, in words that go after "I like". Of a row nobody has two.
const rows=text=>text.split('\n').map(row=>row.trim().split('|'))
const pleasures=rows(`coffee|tea|fresh bread|cakes|spicy food|picnics|soup|ripe fruit
 the river|long walks|old trees|quiet parks|birds|rainy days|gardens|early mornings|the smell of rain
 books|detective stories|old films|the cinema|comics|poetry|photography|museums|old maps|the theatre
 jazz|the piano|old records|singing|the radio|dancing|the guitar|brass bands
 cooking|knitting|baking|drawing|old clocks|woodwork|crosswords|chess|puzzles|pottery
 dogs|cats|cycling|swimming|table tennis|trains|bridges|kites|ice skating|flea markets`)
const there={
 us:'baseball|road trips|basketball|pancakes|hiking|blueberry pie|food trucks|country music',
 uk:'cricket|gardening|football|steam trains|quiz nights|biscuits|walks by the sea|allotments',
 fr:'pétanque|cheese|croissants|the market on Sunday|the accordion|rugby|picking mushrooms|cycle races',
 jp:'ramen|hot springs|stationery|rice balls|baseball|karaoke|cherry trees|green tea|paper folding',
 it:'gelato|rowing|fresh pasta|the opera|football|espresso|card games|the morning market',
}
const small='dogs|cats|dinosaurs|kites|football|drawing|swimming|trains|ice cream|puddles|comics|skateboards|space rockets|the playground|magic tricks|building bricks|roller skates|stickers|frogs|pancakes|snow|trees to climb'.split('|')
function likesOf(seed,land,age){
 const count=lot(seed,'likes')<.5?2:3
 // A step that shares nothing with the length of the list never meets the same row twice.
 if(age<12){const at=floor(lot(seed,'like')*22),step=oneOf([1,3,5,7,9],lot(seed,'step'));return Array.from({length:count},(_,i)=>small[(at+i*step)%22])}
 const at=floor(lot(seed,'like')*6),step=lot(seed,'step')<.5?1:5
 const likes=Array.from({length:count},(_,i)=>oneOf(pleasures[(at+i*step)%6],lot(seed,'like'+i)))
 if(lot(seed,'local')<.45)likes[0]=oneOf(there[land].split('|'),lot(seed,'like0'))
 return likes
}
const tempers=ladder([['brisk',20],['warm',24],['shy',16],['dry',16],['chatty',24]]),childish=ladder([['shy',40],['warm',35],['chatty',25]])

// What a stranger calls somebody. Children have no more than their given name.
function callsOf(land,sex,age,first,last){
 if(land==='jp')return age<13?first+(sex?'-kun':'-chan'):last+'-san'
 if(age<18||!land)return first
 return {us:['Ms','Mr'],uk:['Ms','Mr'],fr:['Madame','Monsieur'],it:['Signora','Signor']}[land][sex]+' '+last
}
// How each fact is known, in words that begin as those of gazetteer.js do.
const knownOf=land=>once('known'+land,()=>{
 const by=what=>`assumed, ${what} of ${land?'the country':'several countries'}`
 return Object.freeze({
   sex:'assumed, as the body is drawn',age:by('by the ages'),born:'assumed, from the age and the date',given:by('by the names of that year of birth'),family:by('by the family names'),
   name:'assumed, drawn by lot',script:'assumed, one of the usual ways to write it',calls:'assumed, as a stranger would say',work:by('by the labour statistics'),temper:'assumed, drawn by lot',likes:'assumed, drawn by lot',
 })
})
// date: 'YYYY-MM-DD' of the world. sex and age come from the body; without them they are
// those that bodyOf and ageFor give. hour: when somebody was met at work, so that the
// shift is around it.
export function whoIs(seed,{country='',date='2026-06-21',role='',sex=sexOf(seed),age=ageFor(seed,country,role),hour}={}){
 const [,y,m,d]=(/^(\d{4})-(\d\d)-(\d\d)/.exec(String(date??''))??[0,2026,6,21]).map(Number),does=(role??'').split(' ')[0]
 const here=landOf(country)
 // Where no table is, somebody comes from one of the places that have one.
 const land=here||oneOf(['us','uk','fr','it'],lot(seed,'land'))
 sex=+sex;age=floor(age)
 // One year of birth for the whole year, or her name would change on her birthday.
 const born=y-age,names=givenOf(land,sex),first=names.of[max(0,min(8,floor((born-1930)/10)))](lot(seed,'given'))
 let last,ways
 for(let i=0;!last||taken.has(first+' '+last);i++)[last,...ways]=spelt(familiesOf(land)(lot(seed,'family'+(i||''))))
 const written=names.written.get(first)
 return {
   seed,sex,age,born,given:first,family:last,
   name:land==='jp'?last+' '+first:first+' '+last,
   script:land==='jp'&&written?ways[0]+' '+oneOf(written,lot(seed,'script')):undefined,
   calls:callsOf(here,sex,age,first,last),
   work:workOf(seed,land,sex,age,does,{hour,day:new Date(Date.UTC(y,m-1,d)).getUTCDay(),date:m*100+d,country:here}),
   temper:(age<13?childish:tempers)(lot(seed,'temper')),
   likes:likesOf(seed,land,age),
   known:knownOf(here),
 }
}
