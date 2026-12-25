// What a passer-by says when a visitor asks her something: a sentence or two
// out of her true state, in the words of her temper. No model writes it. It is
// a small grammar over facts: every clause names the facts that it states, and
// say() hands them back in `facts`, so that tests/talk.mjs can hold each one,
// and every number, clock, name and word of weather in the text, against the
// world. Character lives in the choice of words and never in the facts.
// The same person asked the same thing in the same state answers in the same
// words: the choice is a hash of her seed, the question and nothing else.
// Metres, hours of the clock of the world, radians. Her heading is 0 to the
// north (+z) and grows to the east (+x).
import {openAt,weekFrom} from './hours.js?v=21db25e10399'
const {sin,cos,atan2,hypot,round,floor,abs,max,PI}=Math

export const topics=[
 {id:'hello',ask:'Hello!'},
 {id:'going',ask:'Where are you going?'},
 {id:'arrive',ask:'When will you be there?'},
 {id:'from',ask:'Where have you come from?'},
 {id:'work',ask:'What do you do?'},
 {id:'name',ask:'What is your name?'},
 {id:'weather',ask:'How is the weather?'},
 {id:'near',ask:'What is that place?'},
 {id:'way',ask:'Can you show me the way?'},
 {id:'seen',ask:'What happened over there?'},
 {id:'carries',ask:'What have you got with you?'},
 {id:'time',ask:'What time is it?'},
 {id:'open',ask:'Is it open now?'},
 {id:'likes',ask:'What do you like around here?'},
 {id:'bye',ask:'Goodbye!'},
]

export const tempers=['brisk','warm','shy','dry','chatty']
// What she says by temper. {slots} are filled from the state, and a slot brings
// its facts with it. A capital in a slot asks for a capital in the words. A row
// that is a list is said by everybody. Kid: somebody below 13, who says little.
const lines={
 hello:{brisk:['{g}.','{g}. Yes?'],warm:['{g}! How can I help?','Hello there, {g}!'],shy:['Oh. {g}.','Um, {g}.'],dry:['{g}. Ask away.','{g}, stranger.'],chatty:['{g}! Ask me anything.','Oh, hello! {g} to you!']},
 helloRain:{brisk:['{g}. Wet out.'],warm:['{g}! Mind the rain.'],shy:["Oh, {g}. It's raining."],dry:['{g}. Rain again, as ordered.'],chatty:['{g}! What rain we have!']},
 helloSnow:{brisk:['{g}. Snow.'],warm:['{g}! Mind the snow.'],shy:["Oh, {g}. It's snowing."],dry:['{g}. Snow, how quaint.'],chatty:['{g}! Look at this snow!']},
 helloRush:['{g}, I must dash.','{g}. Sorry, no time.'],
 helloRushRain:['{g}. Rain, and I must dash.'],
 helloRushSnow:['{g}. Snow, and I must dash.'],
 helloKid:['Hello.','Hi.'],
 helloKidRain:["Hi. It's raining."],
 helloKidSnow:["Hi. It's snowing!"],
 go:{brisk:['{c}.','{c}, {min} from here.'],warm:['{s}. About {min} to go.','{s}.'],shy:['Um, {s}.','Oh, {s}. {Min} more.'],dry:['{s}. {Min} of pavement to go.','{c}. Where else?'],chatty:['{s}, and I should be there at {clock}.','{s}! {Min} more and I am there.']},
 goPlain:{brisk:['{c}.'],warm:['{s}.'],shy:['Um, {s}.'],dry:['{c}. Nothing grand.'],chatty:['Oh, {s}!']},
 goHome:{brisk:['Home.'],warm:["I'm on my way home. {close}."],shy:['Um, home.'],dry:['Home. Shoes off, feet up.'],chatty:['Home at last! {close}.']},
 goFar:['{s}. A walk of {min}, then {far} {by}.'],
 goStay:{brisk:['Nowhere. {st}.'],warm:['Nowhere just now. {st}.'],shy:['Um, nowhere. {st}.'],dry:['Nowhere at all. {st}.'],chatty:['Nowhere for the moment! {st}.']},
 goRush:['{c}. Must dash.','{c}, and I must run.'],
 goKid:['{c}.'],
 arrive:{brisk:['At {clock}.','{clock}.'],warm:['At about {clock}, {min} from now.','Around {clock}.'],shy:['Um, {clock}.','At {clock}, I hope.'],dry:['{clock}, if nobody stops me.','At {clock}. Not that I am counting.'],chatty:['I should be there by {clock}, {min} from now.','{clock}! Just {min} more.']},
 arriveHome:{brisk:['Soon enough.'],warm:['Soon enough, thank you.'],shy:['Um, soon.'],dry:['When I get there.'],chatty:['Soon! {close}.']},
 arriveFar:['After a walk of {min} and {far} {by}.'],
 arriveStay:["I'm not on my way anywhere just now."],
 arriveRush:['At {clock}. Must dash.'],
 arriveKid:['Soon.'],
 from:{brisk:['{c}.'],warm:['{s}.','I have come {s}.'],shy:['Um, {s}.'],dry:['{s}. It was still there when I went.','{c}, where else.'],chatty:['{s}, and now I am off again!','Oh, {s}!']},
 fromKid:['{c}.'],
 job:{brisk:["I'm {job}."],warm:["I'm {job}.",'I work as {job}.'],shy:["Um, I'm {job}."],dry:["I'm {job}. Somebody has to."],chatty:["I'm {job}, {from} to {to}.","Oh, I'm {job}!"]},
 trade:{brisk:['{t}.'],warm:['{t}.'],shy:['Um, {t}.'],dry:['{t}. It fills the hours.'],chatty:['Oh, {t}!']},
 tradeKid:['{t}.'],
 name:{brisk:['{name}.'],warm:["I'm {name}. Good to meet you."],shy:['Um, {name}.'],dry:['{name}. Since you ask.'],chatty:["I'm {name}! Glad you asked."]},
 nameKid:["I'm {name}."],
 wxRain:{brisk:['Raining.'],warm:["It's raining, I'm afraid."],shy:["It's raining."],dry:['Rain, as you may have noticed.'],chatty:['Rain, rain and more rain!']},
 wxSnow:{brisk:['Snowing.'],warm:["It's snowing, look!"],shy:["It's snowing."],dry:['Snow, so mind your step.'],chatty:["It's snowing, how about that!"]},
 wxWet:{brisk:['Wet ground, no rain.'],warm:['No rain now, but the ground is wet.'],shy:['It is wet underfoot.'],dry:['Wet underfoot, no rain overhead.'],chatty:['No rain just now, but mind the wet ground!']},
 wxClear:{brisk:['No rain.'],warm:["No rain, I'm glad to say."],shy:['No rain.'],dry:['No rain, for now.'],chatty:['Not a drop of rain!']},
 wxAir:{brisk:['{Feel}, {deg} degrees.'],warm:['{Feel}, about {deg} degrees.'],shy:['About {deg} degrees.'],dry:['{deg} degrees, {feel} enough.'],chatty:['It feels {feel}, {deg} degrees or so.']},
 wxRainKid:["It's raining."],
 wxSnowKid:["It's snowing!"],
 wxWetKid:['The ground is wet.'],
 wxClearKid:['No rain.'],
 near:{brisk:['{place}, {kind}, {dir}.'],warm:["That's {place}, {kind}, {dir}."],shy:['Um, that is {place}. {Kind}.'],dry:['{place}. {Kind}, last I looked.'],chatty:["Oh, that's {place}, {kind}, {dir}, {dist} from here."]},
 nearBare:{brisk:['{Kind}, {dir}. No name that I know.'],warm:["That's {kind}, {dir}. I don't know its name."],shy:['Um, {kind}. I do not know the name.'],dry:['{Kind}, {dir}. Nameless, as far as I know.'],chatty:["That's {kind}, {dir}, {dist} from here, but I never learnt a name for it."]},
 nearGuess:['I think that is {kind}, {dir}.'],
 nearKid:["That's {kind}."],
 way:{brisk:['{Dir}, {dist}.'],warm:["It's {dir}, {dist} from here."],shy:['Um, {dir}. {Dist}.'],dry:['{Dir}, {dist}. Just where I am pointing.'],chatty:['{Place}? {Dir}, look, {dist} from here.']},
 wayMine:{brisk:['{Dir}, {min}. I am going there.'],warm:["It's {dir}, {min} from here. I'm going there myself."],shy:['Um, {dir}. I am going there too.'],dry:['{Dir}, {min}. Walk along, if you like.'],chatty:['{Place}? {Dir}, {min}, and I am going there myself!']},
 wayFar:['{Dir} to begin with, then {far} {by}.'],
 wayHere:['It is just here.','You are standing at it.'],
 wayRush:['{Dir}, {dist}. Must dash.'],
 wayKid:['That way.','Over there.'],
 keep:{brisk:['Not for me to say.'],warm:["That's not for me to say, sorry."],shy:['Um, I would not say.'],dry:['That stays with me.'],chatty:['Oh, that I keep to myself!']},
 keepKid:['Not telling.'],
 seen:{brisk:['{What} {did} {dir}, {ago}.'],warm:['{What} {did} {dir}, {ago}. Mind how you go.'],shy:['Um, {what} {did}, {dir}.'],dry:['{What} {did} {dir}, {ago}. It was not me.'],chatty:['Did you see? {What} {did} {dir}, {ago}, {dist} from here!']},
 seenNone:{brisk:['Nothing I saw.'],warm:['Nothing that I noticed, sorry.'],shy:['I did not see anything.'],dry:['Nothing. All quiet.'],chatty:['Nothing at all, and I do look about!']},
 seenKid:['{What} {did}!'],
 seenNoneKid:['Nothing.'],
 have:{brisk:['{things}.'],warm:['I have {things} with me.'],shy:['Um, just {things}.'],dry:['{things}. That is the lot.'],chatty:["I've got {things}, all I need!"]},
 haveWet:{brisk:['{things}. Umbrella weather.'],warm:['I have {things}. Glad of the umbrella in this rain!'],shy:['Um, {things}. For the rain.'],dry:['{things}. The umbrella earns its keep.'],chatty:['{things}! Lucky I took the umbrella in this rain.']},
 haveNone:{brisk:['Nothing.'],warm:['Nothing at all, just me.'],shy:['Um, nothing.'],dry:['Nothing. I travel light.'],chatty:['Not a thing, just myself!']},
 haveRun:["Nothing. I'm out for a run."],
 haveKid:['{things}.'],
 haveNoneKid:['Nothing.'],
 time:{brisk:['{clock}.'],warm:["It's {clock}."],shy:['Um, {clock}.'],dry:['{clock}. It only goes one way.'],chatty:["It's {clock} already!"]},
 timeKid:["It's {clock}."],
 openYes:{brisk:['Open till {clock}.'],warm:['Yes, {the} is open till {clock}.'],shy:['Um, yes. Till {clock}.'],dry:['Open till {clock}. No need to run.'],chatty:['Yes! {The} stays open till {clock}.']},
 openAll:['Yes, {the} is open round the clock.'],
 openNo:{brisk:['Shut. Opens at {clock}.'],warm:['No, sorry. {The} opens at {clock}.'],shy:['Um, no. It opens at {clock}.'],dry:['Shut till {clock}. Patience.'],chatty:['Oh no, it is shut! {The} opens again at {clock}.']},
 openShut:{brisk:['Shut for now.'],warm:['No, sorry, {the} is shut for now.'],shy:['Um, no. It is shut.'],dry:['Shut. Come back another time.'],chatty:['Oh no, {the} is shut for now!']},
 openBlank:["I don't know the hours of {the}, sorry."],
 openYesGuess:['I think so. Till {clock}, as a rule.'],
 openAllGuess:['I think it never shuts.'],
 openNoGuess:['I think not. It should open at {clock}.'],
 openShutGuess:['I think it is shut.'],
 openYesKid:['Yes.'],
 openNoKid:['No.'],
 like:{brisk:['{likes}.'],warm:['I like {likes}.'],shy:['Um, {likes}, I suppose.'],dry:['{likes}. In that order.'],chatty:['Oh, {likes}! I could go on.']},
 likeFit:{brisk:['{like}. So {the}, {dir}.'],warm:['I like {like}, so {the}, {dir}, suits me well.'],shy:['Um, {like}. So {the}, {dir}.'],dry:['{like}. Hence {the}, {dir}.'],chatty:['{like}! So {the}, {dir}, is the place for me.']},
 likeKid:['I like {like}.'],
 bye:{brisk:['Bye.','Goodbye.'],warm:['Goodbye, take care!','Bye, and mind how you go!'],shy:['Bye, then.','Um, bye.'],dry:['Goodbye. Do not get lost.','Bye. Mind the kerb.'],chatty:['Bye now! Come and ask me again.','Goodbye, goodbye!']},
 byeRain:{brisk:['Bye. Mind the rain.'],warm:['Goodbye, and keep out of the rain!'],shy:['Bye. Um, mind the rain.'],dry:['Goodbye. Enjoy the rain.'],chatty:['Bye now! Get out of this rain!']},
 byeRush:['Bye, must dash!'],
 byeKid:['Bye!'],
 none:{brisk:['No idea, sorry.'],warm:["I don't know that one, sorry."],shy:["Sorry, I don't know."],dry:['That one is beyond me, sorry.'],chatty:["Oh, I don't know that one, sorry!"]},
 noneKid:["I don't know."],
}
// Why she walks, in full and clipped, and what is added when the place may be named.
const plain={work:["I'm on my way to work",'to work'],meal:["I'm going to get a bite",'to eat'],errand:["I've an errand to run",'an errand'],rest:["I'm going to sit down a while",'a sit down'],walk:["I'm just out walking",'just walking'],home:["I'm on my way home",'home'],school:["I'm on my way to school",'to school'],class:["I'm on my way to class",'to class']}
const toPlace=["I'm walking to {place}",'to {place}']
// Where she was before this walk.
const back={work:['from work','work'],meal:['from a bite to eat','from eating'],errand:['from an errand','an errand'],rest:['from a sit down','a sit down'],home:['from home','home'],walk:['from a walk','a walk'],school:['from school','school'],class:['from class','class']}
const stay={work:"I'm at work",meal:"I'm having a bite",errand:"I'm on an errand",rest:"I'm having a rest",home:"I'm staying put",walk:"I'm out for a walk",school:"I'm at school",class:"I'm in class"}
// What somebody does who has no title, by the kind of work (dist/lives.js).
const trades={office:'I work in an office',shop:'I work in a shop',food:'I work with food',school:'I work at a school',study:"I'm a student",care:'I look after people',craft:'I work with my hands',transport:'I work in transport',public:'I work for the town',home:'I keep the house going',retired:"I'm retired",child:'I go to school',visitor:"I'm here on a visit",play:'I play'}
const close={true:'it is not far',false:'it is a fair walk yet'}
const hello={morning:'good morning',afternoon:'good afternoon',evening:'good evening'}
const dirs={ahead:'straight on',left:'to my left',right:'to my right',behind:'back behind me',you:'just behind you',here:'just here',there:'over there'}
// How warm the air feels, up to so many degrees Celsius.
const feels=[[0,'freezing'],[8,'cold'],[15,'cool'],[22,'mild'],[28,'warm'],[99,'hot']]
// What became of a thing that she saw.
const dids={fell:'fell',dropped:'fell',broke:'broke',placed:'was put down',put:'was put down',thrown:'was thrown',made:'turned up','':'turned up'}
// What she has along (dist/wardrobe.js bags, dist/company.js outings).
const stuff={umbrella:'an umbrella',backpack:'my backpack','delivery bag':'a delivery bag','shoulder bag':'my bag','messenger bag':'my bag',handbag:'my bag',bag:'my bag','shopping bag':'the shopping',briefcase:'my briefcase','cup of coffee':'a coffee',dog:'my dog',pram:'the pram',suitcase:'my suitcase'}
// The word for a kind of place. The map writes it in its own words.
const kinds={cafe:'café',coffee_shop:'café',restaurant:'restaurant',fast_food:'snack bar',ramen:'ramen shop',izakaya:'izakaya',bar:'bar',pub:'pub',bakery:'bakery',pastry:'pastry shop',supermarket:'supermarket',convenience:'corner shop',pharmacy:'pharmacy',chemist:'chemist',station:'station',subway:'metro station',bus_stop:'bus stop',park:'park',garden:'garden',playground:'playground',school:'school',university:'university',library:'library',museum:'museum',gallery:'gallery',hotel:'hotel',bank:'bank',post_office:'post office',office:'office',shop:'shop',market:'market',marketplace:'market',cinema:'cinema',theatre:'theatre',books:'bookshop',florist:'flower shop',butcher:'butcher',greengrocer:'greengrocer',hairdresser:'hairdresser',clothes:'clothes shop',kiosk:'kiosk',square:'square',place_of_worship:'place of worship'}
// The word of the country for it.
const local={us:{pharmacy:'drugstore',chemist:'drugstore',subway:'subway station',cinema:'movie theater',theatre:'theater',convenience:'convenience store',books:'bookstore',fast_food:'diner'},uk:{pharmacy:'chemist',subway:'tube station',fast_food:'takeaway'},fr:{subway:'métro station',bakery:'boulangerie',pastry:'pâtisserie'},jp:{convenience:'konbini',subway:'subway station'},it:{pastry:'pasticceria'}}
// What a visitor may call a kind of place.
const alike={coffee:'cafe',coffee_shop:'cafe',drugstore:'pharmacy',chemist:'pharmacy',metro:'station',subway:'station',tube:'station',train:'station',underground:'station',bookshop:'books',bookstore:'books',food:'restaurant',grocery:'supermarket',groceries:'supermarket',bread:'bakery',boulangerie:'bakery',konbini:'convenience'}
// What she likes, and the kinds of place that fit it.
const suits=[[/ramen|noodle|sushi|pizza|pasta|curry|food|eating|dinner|lunch/,/restaurant|ramen|fast_food|izakaya|food/],[/coffee|espresso|tea\b|cake|pastr|croissant/,/cafe|coffee|pastry|tea/],[/bread|baguette/,/bakery/],[/book|read|novel|comic|manga|poetry|poem/,/books|library/],[/river|tree|garden|park|bird|flower|bench|green|fresh air|walk/,/park|garden/],[/film|cinema|movie/,/cinema/],[/theatre|theater|play\b|opera/,/theatre/],[/art|paint|museum|photo|picture/,/museum|gallery/],[/market|fruit|vegetable/,/^market|marketplace|greengrocer/],[/train|railway/,/station/]]
// Where nobody is sent, and what nobody names as her own errand: homes, and places
// that would tell of faith, health, money or politics.
const homes=/^(home|dwelling|house|apartments?|residential|flat|detached|terrace)$/
// Kinds that say why somebody goes there and not what stands there: no word for such a place.
const vague=/^(work|away|errand|meal|rest|walk|friends|place|)$/
const quiet=/worship|church|chapel|cathedral|temple|shrine|mosque|synagogue|clinic|hospital|doctor|dentist|pharmacy|chemist|optician|bank|atm|pawn|casino|betting|lottery|party|political|embassy|funeral|cemetery|police|court|adult|love/
// The greeting or the turn of phrase of the country and what it means. A greeting
// follows the hour: `turns` says when the day begins after the morning, and the evening.
// ~ is the e of a woman who speaks French.
const tongues={
 fr:{turns:[5,18],morning:['Bonjour','Good day'],day:['Bonjour','Good day'],evening:['Bonsoir','Good evening'],bye:['Bonne journée','Have a good day'],byeLate:['Bonne soirée','Have a good evening'],sorry:['Désolé~','Sorry'],way:["C'est par là",'It is that way'],rain:['Il pleut','It is raining'],snow:['Il neige','It is snowing'],yes:['Oui','Yes'],no:['Non','No'],met:['Enchanté~','Pleased to meet you'],rush:['Je suis pressé~','I am in a hurry'],well:['Voyons','Let me see']},
 jp:{turns:[10.5,18],morning:['おはようございます (ohayō gozaimasu)','Good morning'],day:['こんにちは (konnichiwa)','Hello'],evening:['こんばんは (konbanwa)','Good evening'],bye:['お気をつけて (oki o tsukete)','Take care'],byeLate:['お気をつけて (oki o tsukete)','Take care'],sorry:['すみません (sumimasen)','I am sorry'],way:['あちらです (achira desu)','It is over there'],rain:['雨ですね (ame desu ne)','It is raining, is it not'],snow:['雪ですね (yuki desu ne)','It is snowing, is it not'],yes:['はい (hai)','Yes'],no:['いいえ (iie)','No'],met:['はじめまして (hajimemashite)','Pleased to meet you'],rush:['急いでいます (isoide imasu)','I am in a hurry'],well:['ええと (ēto)','Let me see']},
 it:{turns:[5,17],morning:['Buongiorno','Good day'],day:['Buongiorno','Good day'],evening:['Buonasera','Good evening'],bye:['Buona giornata','Have a good day'],byeLate:['Buona serata','Have a good evening'],sorry:['Mi dispiace','I am sorry'],way:['Di là','That way'],rain:['Piove','It is raining'],snow:['Nevica','It is snowing'],yes:['Sì','Yes'],no:['No','No'],met:['Piacere','Pleased to meet you'],rush:['Ho fretta','I am in a hurry'],well:['Vediamo','Let me see']},
 us:{turns:[12,18],morning:['Morning','Good morning'],day:['Hey there','Hello'],evening:['Evening','Good evening'],bye:['Have a good one','Goodbye, and a good day to you'],byeLate:['Have a good night','Goodbye, and a good night to you'],sorry:['My bad','Sorry'],way:['Over that way','In that direction'],rain:["It's coming down",'It is raining'],snow:['Here comes the snow','It is snowing'],yes:['Yep','Yes'],no:['Nope','No'],met:['Nice to meet you','Pleased to meet you'],rush:['Gotta run','I am in a hurry'],well:["Let's see",'Let me think']},
 uk:{turns:[12,18],morning:['Morning','Good morning'],day:['Afternoon','Good afternoon'],evening:['Evening','Good evening'],bye:['Cheerio','Goodbye'],byeLate:['Mind how you go','Take care'],sorry:['Sorry about that','I am sorry'],way:['Just over there','It is that way'],rain:['Bit wet out','It is raining'],snow:['Proper snow, that','It is snowing'],yes:['Yes, it is','Yes'],no:['Afraid not','No'],met:['How do you do','Pleased to meet you'],rush:['Must dash','I am in a hurry'],well:['Now then','Let me see']},
}
// Every word that anybody can say is in here: the forbidden topics are held against it.
export const grammar={lines,plain,toPlace,back,stay,trades,close,hello,dirs,feels,dids,stuff,kinds,local,tongues}

// The same person draws the same lot for the same question.
function lot(seed,salt){
 let h=2166136261^floor(((+seed||0)%1+1)%1*4294967296)
 for(let i=0;i<salt.length;i++)h=Math.imul(h^salt.charCodeAt(i),16777619)
 h=Math.imul(h^h>>>15,2246822507)
 h=Math.imul(h^h>>>13,3266489909)
 return ((h^h>>>16)>>>0)/4294967296
}
const cap=w=>w[0].toUpperCase()+w.slice(1)
const an=w=>(/^[aeiouéAEIOU]/.test(w)&&!/^(uni|eu|one)/i.test(w)?'an ':'a ')+w
// A name or a word of the world is said only if it is a few plain words.
const clean=w=>typeof w==='string'&&/^[\p{L}\p{M}\p{N} '’.&-]{1,40}$/u.test(w.trim())?w.trim():''
// 'home' and 'the office' are words, not names.
const named=w=>/[^a-z ]/.test(clean(w))?clean(w):''
const plainly=w=>w.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
const sure=p=>!p.known||/^(mapped|measured|from published)/.test(p.known)
const spot=p=>p.door??[p.x,p.z]
const kindOf=p=>alike[plainly(String(p.kind??'')).replace(/ /g,'_')]??plainly(String(p.kind??'')).replace(/ /g,'_')
function wordOf(kind,country){
 const k=String(kind??'').toLowerCase()
 return local[country]?.[k]??kinds[k]??(/^[a-z_ ]{2,24}$/.test(k)&&!vague.test(k)?k.replace(/_/g,' '):'place')
}
function clockOf(hour,country){
 const m=round(hour*60),h=floor(m/60)%24,mm=String(m%60).padStart(2,'0')
 return country==='us'||country==='uk'?(h%12||12)+':'+mm+(h<12?' am':' pm'):h+':'+mm
}
const minutes=n=>n<=1?'a minute':n+' minutes'
// The hours of a door: a week of spans (dist/hours.js), the map's own text, or one span for every day.
const weeks=new Map()
function weekOf(hours){
 if(Array.isArray(hours))return hours.length===7&&hours.every(Array.isArray)?hours:hours.length===2&&hours.every(Number.isFinite)?Array(7).fill([hours]):null
 if(typeof hours!=='string')return null
 if(!weeks.has(hours)){
  if(weeks.size>400)weeks.clear()
  weeks.set(hours,weekFrom(hours))
 }
 return weeks.get(hours)
}
// A walk that ends within so many hours of a shift, an opening or a closing is a hurry.
const SLACK=5/60
// Falling water or snow, and wet ground, count from here on.
const SOME=.1
// Nearer than this she stands at it; up to FOOT metres she gives metres, beyond it minutes at PACE m/s.
const HERE=12,FOOT=200,PACE=1.3

// What is true of her now, read once for a question.
function read(state){
 const {who={},plan=[],now={},at={},sky={},near=[],seen=[],country=''}=state,hour=now.hour,day=Number.isInteger(now.weekday)?(now.weekday%7+7)%7:undefined
 const i=plan.findIndex(l=>hour>=l.from&&hour<l.to),leg=plan[i],walks=leg?.what==='walk',next=walks?plan[i+1]:undefined
 const dest=walks?leg.place??next?.place:undefined
 let j=i-1
 while(j>=0&&plan[j].what==='walk')j--
 const why=walks?next&&next.what!=='walk'?next.what:'walk':leg?.what
 // Whoever learns goes to school or to class, not to work.
 const job=who.work?.kind,work=job==='study'?'class':job==='child'||who.age<13?'school':'work'
 const home=plan.filter(l=>l.what==='home'&&l.place).map(l=>l.place)
 const same=(a,b)=>a===b||a.x===b.x&&a.z===b.z&&a.name===b.name
 // A home is never shown or named. An errand at a quiet place is her own business,
 // though anybody may be shown the way there.
 const homely=p=>p.private||homes.test(p.kind??'')||home.some(h=>same(h,p)),veiled=p=>homely(p)||quiet.test(p.kind??'')
 const rain=+sky.rain>SOME,snow=+sky.snow>SOME
 const c={state,who,plan,hour,day,at,sky,seen,country:tongues[country]?country:'',leg,walks,next,dest,why,was:i>0?plan[j]:undefined,
  kid:who.age<13,temper:tempers.includes(who.temper)?who.temper:'warm',rain:rain&&!snow,snow,wet:+sky.wet>SOME,
  part:hour<5||hour>=18?'evening':hour<12?'morning':'afternoon',homely,veiled,rush:false,word:what=>what==='work'?work:what,
  left:walks?max(1,round((leg.to-hour)*60)):0}
 // The places that she may point out, the nearest first.
 c.shown=near.filter(p=>p&&!homely(p)).map(p=>[p,hypot(spot(p)[0]-at.x,spot(p)[1]-at.z)]).sort((a,b)=>a[1]-b[1]).map(([p])=>p)
 c.known=[...near,...plan.map(l=>l.place)].filter(Boolean)
 if(walks){
  const end=leg.to,shift=who.work?.hours,week=dest&&Number.isInteger(day)?weekOf(dest.hours):null
  c.rush=!!(next?.what==='work'&&shift&&abs(end-shift[0])<=SLACK)||!!week?.[day].some(([a,b])=>abs(end-a)<=SLACK||abs(end-b)<=SLACK)
 }
 return c
}
// Where something lies from her: how far, and on which side of her heading.
function toward(at,[x,z]){
 const dx=x-at.x,dz=z-at.z,far=hypot(dx,dz),a=at.angle
 if(far<HERE)return {far,side:'here'}
 if(!Number.isFinite(a))return {far,side:'there'}
 // What lies east of somebody who walks north is on her right.
 const turn=atan2(dx*cos(a)-dz*sin(a),dx*sin(a)+dz*cos(a))
 return {far,side:abs(turn)<=PI/6?'ahead':abs(turn)>=5*PI/6?'behind':turn>0?'right':'left'}
}
// Behind the visitor, as she sees it: beyond them and nearly in a line with them.
function beyond(at,you,[x,z]){
 const vx=you[0]-at.x,vz=you[1]-at.z,dx=x-at.x,dz=z-at.z,v=hypot(vx,vz),d=hypot(dx,dz)
 return v>.3&&d>v&&(vx*dx+vz*dz)/(v*d)>.9
}
// The slots that say where a place is.
function whereOf(c,p,you){
 const to=p.far?p.far.toward:spot(p),{far,side}=toward(c.at,to),m=round(far)
 const behind=you&&!p.far&&beyond(c.at,you,to)
 const said=c.country==='us'?'about '+max(50,round(m*3.28084/50)*50)+' feet':'about '+max(10,round(m/10)*10)+' metres'
 const walk=max(1,round(far/PACE/60))
 return {points:to,side,far,
  dir:[dirs[behind?'you':side],...behind?[['you',true]]:side==='there'?[]:side==='here'?[['metres',m]]:[['bearing',side]]],
  dist:side==='here'?undefined:[far<FOOT?said:(walk<=1?'a minute':'about '+walk+' minutes')+' on foot',['metres',m]]}
}
// Her name for a place, as a slot: its name if the map has one, else its kind.
function label(c,p,head,...tail){
 const name=sure(p)?named(p.en)||named(p.name):'',word=wordOf(p.kind,c.country),fact=[head,name||null,p.kind??null,...tail],kind=[head,null,p.kind??null,...tail]
 return {has:!!name,can:!!name||!vague.test(p.kind??''),place:[name||an(word),fact],the:[name||'the '+word,fact],kind:[an(word),kind],bare:[word==='school'?'school':'the '+word,kind]}
}
// The place that a question is about.
function aim(c,extra){
 if(extra.place)return extra.place
 if(extra.to){
  const want=plainly(String(extra.to))
  return c.known.find(p=>plainly(p.name??'')===want||plainly(p.en??'')===want)??c.known.find(p=>want.length>2&&(plainly(p.name??'').includes(want)||plainly(p.en??'').includes(want)))
 }
 if(extra.kind){
  const want=kindOf({kind:extra.kind})
  return c.shown.find(p=>kindOf(p)===want||plainly(wordOf(p.kind,c.country))===plainly(String(extra.kind)))
 }
 const you=extra.you??c.state.you
 if(you&&extra.behind)return c.shown.find(p=>beyond(c.at,you,spot(p)))
 // What lies beyond the map is not what stands here.
 return c.shown.find(p=>!p.far)
}
const hoursOf=(c,p)=>Number.isInteger(c.day)?weekOf(p.hours):null

// The ride to a place beyond the map, after she has left it.
const ride=({minutes:n,by})=>({far:[minutes(n),['far',n,by]],by:[by==='foot'?'more on foot':'by '+(clean(by)||'train')]})
const one=(key,vals={},facts=[])=>({key,vals,facts})
const none=(c,id)=>({parts:[one(c.kid?'noneKid':'none',{},[['unknown',id]])],tongue:'sorry'})
// One function for each thing to ask: the clauses of her answer.
const asks={
 hello(c){
  const sky=c.snow?'Snow':c.rain?'Rain':''
  return {parts:[one(c.kid?'helloKid'+sky:c.rush?'helloRush'+sky:'hello'+sky,{g:[hello[c.part],['greet',c.part]]},[...sky?[[sky.toLowerCase(),true]]:[],...c.rush&&!c.kid?[['hurry',true]]:[]])],tongue:'greet'}
 },
 going(c){
  if(!c.leg)return none(c,'going')
  if(!c.walks)return c.kid?{parts:[one('goKid',{c:['nowhere',['stays',c.leg.what]]})]}:{parts:[one('goStay',{st:[stay[c.word(c.leg.what)]??stay.walk,['stays',c.leg.what]]})]}
  const {dest,why}=c,words=plain[c.word(why)]??plain.walk,goal=['for',plain[why]?why:'walk']
  const l=dest&&!c.veiled(dest)&&why!=='home'&&label(c,dest,'goes'),named=l&&l.can
  if(c.kid){
   return {parts:[one('goKid',{c:named?['to '+l.bare[0],l.bare[1]]:[words[1],goal]})]}
  }
  if(why==='home')return {parts:[one('goHome',{close:[close[c.left<=10],['close',c.left<=10]]},[['for','home']])]}
  const at=why==='walk'?toPlace:[words[0]+' at {place}',words[1]+', at {place}']
  const vals={s:[named?at[0]:words[0],goal],c:[named?at[1]:words[1],goal],place:l?.place,min:[minutes(c.left),['minutes',c.left]]}
  if(c.rush)return {parts:[one('goRush',vals,[['hurry',true]])],tongue:'rush'}
  if(l&&dest.far)return {parts:[one('goFar',{...vals,...ride(dest.far)})]}
  if(!named)return {parts:[one('goPlain',vals)]}
  return {parts:[one('go',{...vals,clock:[clockOf(c.leg.to,c.country),['arrives',c.leg.to]]})]}
 },
 arrive(c){
  if(!c.leg)return none(c,'arrive')
  if(!c.walks||!c.dest)return {parts:[one(c.kid?'noneKid':'arriveStay',{},[c.walks?['for','walk']:['stays',c.leg.what]])]}
  if(c.kid)return {parts:[one('arriveKid')]}
  if(c.why==='home')return {parts:[one('arriveHome',{close:[close[c.left<=10],['close',c.left<=10]]},[['for','home']])]}
  const min=[minutes(c.left),['minutes',c.left]]
  if(c.dest?.far&&!c.veiled(c.dest))return {parts:[one('arriveFar',{min,...ride(c.dest.far)})]}
  return {parts:[one(c.rush?'arriveRush':'arrive',{min,clock:[clockOf(c.leg.to,c.country),['arrives',c.leg.to]]},c.rush?[['hurry',true]]:[])],tongue:c.rush?'rush':'well'}
 },
 from(c){
  const {was}=c
  if(!was)return none(c,'from')
  const words=back[c.word(was.what)]??back.walk,l=was.place&&!c.veiled(was.place)&&was.what!=='home'&&label(c,was.place,'from',was.what)
  const named=l&&l.can,fact=['from',null,null,was.what]
  if(c.kid)return {parts:[one('fromKid',{c:named?['from '+l.bare[0],l.bare[1]]:[words[0],fact]})]}
  return {parts:[one('from',named?{s:[words[0]+' at {place}'],c:[words[1]+', at {place}'],place:l.place}:{s:[words[0],fact],c:[words[1],fact]})]}
 },
 work(c){
  const {kind,title,hours}=c.who.work??{}
  if(c.kid)return {parts:[one('tradeKid',{t:[c.who.age<6?trades.play:trades.child,['work','child',null]]})]}
  const job=clean(title)
  if(job&&!/^(retired|child|visitor|home|study)$/.test(kind))return {parts:[one('job',{job:[an(job),['work',kind??null,job]],
   from:hours&&[clockOf(hours[0],c.country),['shift',hours[0],hours[1]]],to:hours&&[clockOf(hours[1],c.country)]})]}
  return trades[kind]?{parts:[one('trade',{t:[trades[kind],['work',kind,null]]})]}:none(c,'work')
 },
 name(c){
  const {given,calls}=c.who,name=clean(c.kid||c.temper==='warm'||c.temper==='chatty'?given:calls)||clean(given)||clean(calls)
  return name?{parts:[one(c.kid?'nameKid':'name',{name:[name,['name',name]]})],tongue:'met'}:none(c,'name')
 },
 weather(c){
  const sky=c.snow?'Snow':c.rain?'Rain':c.wet?'Wet':'Clear',air=c.sky.air
  const facts=[['rain',c.rain],['snow',c.snow],...c.rain||c.snow?[]:[['wet',c.wet]]]
  if(c.kid||!Number.isFinite(air))return {parts:[one('wx'+sky+(c.kid?'Kid':''),{},facts)],tongue:c.snow?'snow':c.rain?'rain':'well'}
  const feel=(feels.find(([top])=>air<top)??feels.at(-1))[1]
  return {parts:[one('wx'+sky,{},facts),one('wxAir',{feel:[feel,['feel',feel]],deg:[String(round(c.country==='us'?air*1.8+32:air)),['air',air]]})],tongue:c.snow?'snow':c.rain?'rain':'well'}
 },
 near(c,extra){
  const p=aim(c,extra)
  if(!p)return none(c,'near')
  if(c.homely(p))return {parts:[one(c.kid?'keepKid':'keep',{},[['keeps',true]])],tongue:'sorry'}
  if(p.far)return asks.way(c,{place:p})
  const l=label(c,p,'place'),w=whereOf(c,p,extra.you??c.state.you)
  if(c.kid)return {parts:[one('nearKid',l)]}
  return {parts:[one(!sure(p)?'nearGuess':l.has?'near':'nearBare',{...l,dir:w.dir,dist:w.dist})],points:w.points,tongue:'way'}
 },
 way(c,extra){
  const p=aim(c,extra)
  if(!p)return none(c,'way')
  if(c.homely(p))return {parts:[one(c.kid?'keepKid':'keep',{},[['keeps',true]])],tongue:'sorry'}
  const l=label(c,p,'place'),w=whereOf(c,p,extra.you??c.state.you)
  if(c.kid)return {parts:[one('wayKid',{},[l.bare[1]])],points:w.points,tongue:'way'}
  const vals={...l,dir:w.dir,dist:w.dist},mine=c.walks&&p===c.dest&&!c.veiled(p)
  if(p.far)return {parts:[one('wayFar',{...vals,...ride(p.far)},[l.bare[1]])],points:w.points,tongue:'way'}
  if(w.side==='here')return {parts:[one('wayHere',{},[l.bare[1],['metres',round(w.far)]])],points:w.points,tongue:'way'}
  // To where she goes herself it is as long as her own walk, not as the crow flies.
  if(mine)return {parts:[one('wayMine',{...vals,min:[minutes(c.left),['minutes',c.left]]},[l.bare[1]])],points:w.points,tongue:'way'}
  return {parts:[one(c.rush?'wayRush':'way',vals,[l.bare[1],...c.rush?[['hurry',true]]:[]])],points:w.points,tongue:'way'}
 },
 seen(c){
  const thing=[...c.seen].filter(t=>t&&Number.isFinite(t.ago)).sort((a,b)=>a.ago-b.ago)[0]
  if(!thing)return {parts:[one(c.kid?'seenNoneKid':'seenNone',{},[['seen',null]])]}
  const what=clean(thing.what)||'something',did=dids[thing.did]?thing.did:'',w=whereOf(c,{x:thing.x,z:thing.z})
  const ago=thing.ago<90?'just now':thing.ago<3600?minutes(round(thing.ago/60))+' ago':'a while ago'
  return {parts:[one(c.kid?'seenKid':'seen',{what:[what==='something'?what:an(what),['seen',what,did]],did:[dids[did]],dir:w.dir,dist:w.dist,ago:[ago,['ago',thing.ago]]})],points:w.points,tongue:'way'}
 },
 carries(c){
  const company=typeof c.state.with==='string'?c.state.with:c.state.with?.name
  const names=[...c.state.carries??[],...stuff[company]?[company]:[]].filter((n,i,all)=>all.indexOf(n)===i&&(stuff[n]||clean(n)))
  const said=names.map(n=>stuff[n]??an(clean(n))),facts=names.map(n=>[n===company?'with':'carries',n])
  const kid=c.kid?'Kid':''
  if(!said.length)return {parts:[company==='jogger'&&!c.kid?one('haveRun',{},[['with','jogger']]):one('haveNone'+kid,{},[['carries',null]])]}
  const things=[[...new Set(said)].join(', ').replace(/, ([^,]*)$/,' and $1'),...facts],wet=c.rain&&names.includes('umbrella')&&!c.kid
  return {parts:[one(wet?'haveWet':'have'+kid,{things},wet?[['rain',true]]:[])],tongue:wet?'rain':'well'}
 },
 time(c){
  return Number.isFinite(c.hour)?{parts:[one(c.kid?'timeKid':'time',{clock:[clockOf(c.hour,c.country),['time',c.hour]]})]}:none(c,'time')
 },
 open(c,extra){
  const p=aim(c,extra)
  if(!p)return none(c,'open')
  if(c.homely(p))return {parts:[one(c.kid?'keepKid':'keep',{},[['keeps',true]])],tongue:'sorry'}
  const l=label(c,p,'place'),week=hoursOf(c,p),kid=c.kid?'Kid':'',guess=/^assumed/.test(p.hoursKnown??'')
  // Hours that nobody has mapped are what is usual: she thinks so, and a child does not know.
  if(guess&&c.kid)return none(c,'open')
  const sure=guess?[['guess',true]]:[],so=guess?'Guess':''
  if(!week)return {parts:[one(c.kid?'noneKid':'openBlank',l,[['open',null],l.bare[1]])],tongue:'sorry'}
  const {hour,day}=c,today=week[day],on=openAt(week,hour,day)
  if(on){
   const span=today.find(([a,b])=>hour>=a&&hour<b),till=span?span[1]:week[(day+6)%7].find(([,b])=>hour+24<b)[1]-24
   if(span&&span[1]-span[0]>=24)return {parts:[one(c.kid?'openYesKid':'openAll'+so,l,[['open',true],['always',true],l.bare[1],...sure])],tongue:'yes'}
   return {parts:[one('openYes'+kid+so,{...l,clock:[clockOf(till,c.country),['until',till%24]]},[['open',true],l.bare[1],...sure])],tongue:'yes'}
  }
  const then=today.map(([a])=>a).filter(a=>a>hour&&a<24)[0]
  return {parts:[one(c.kid?'openNoKid':(then===undefined?'openShut':'openNo')+so,{...l,clock:then===undefined?undefined:[clockOf(then,c.country),['opens',then]]},[['open',false],l.bare[1],...sure])],tongue:'no'}
 },
 likes(c){
  const likes=(c.who.likes??[]).map(clean).filter(Boolean)
  if(!likes.length)return none(c,'likes')
  if(c.kid)return {parts:[one('likeKid',{like:[likes[0],['likes',likes[0]]]})]}
  // The first thing that she likes with a place for it close by.
  for(const like of likes){
   const word=plainly(like).replace(/^the /,''),kindsFor=suits.find(([w])=>w.test(word))?.[1]
   const p=c.shown.find(p=>!p.far&&(kindsFor?.test(kindOf(p))||word.length>3&&(plainly(p.name??'')+' '+plainly(p.en??'')+' '+kindOf(p)).includes(word)))
   if(!p)continue
   const l=label(c,p,'fits',like),w=whereOf(c,p)
   return {parts:[one('likeFit',{like:[like,['likes',like]],the:l.the,dir:w.dir})],points:w.points}
  }
  const two=likes.slice(0,2)
  return {parts:[one('like',{likes:[two.join(' and '),...two.map(l=>['likes',l])]})]}
 },
 bye(c){
  const key=c.kid?'byeKid':c.rush?'byeRush':c.rain?'byeRain':'bye'
  return {parts:[one(key,{},[...key==='byeRain'?[['rain',true]]:[],...key==='byeRush'?[['hurry',true]]:[]])],tongue:'bye'}
 },
}

// The words of a clause: the line of her temper that her lot falls on, with its slots filled.
function words(c,id,{key,vals,facts},n,out){
 const fits=t=>(t.match(/\{\w+\}/g)??[]).every(k=>vals[k[1].toLowerCase()+k.slice(2,-1)])
 const row=lines[key],own=(Array.isArray(row)?row:row[c.rush?'brisk':c.temper]).filter(fits)
 // A line that needs what is not known gives way to the plain one.
 const list=own.length||Array.isArray(row)?own:row.brisk.filter(fits)
 let text=list[floor(lot(c.who.seed,id+n)*list.length)]??''
 out.push(...facts)
 for(let i=0;i<3&&text.includes('{');i++)text=text.replace(/\{(\w+)\}/g,(all,k)=>{
  const v=vals[k[0].toLowerCase()+k.slice(1)]
  if(!v)return ''
  out.push(...v.slice(1))
  return k[0]===k[0].toLowerCase()?v[0]:cap(v[0])
 })
 return text
}
// What she says in the tongue of the place, and what it means.
function tongue(c,which){
 const t=tongues[c.country||'us'],[noon,eve]=t.turns,late=c.hour<5||c.hour>=eve
 const key=which==='greet'?late?'evening':c.hour<noon?'morning':'day':which==='bye'?late?'byeLate':'bye':t[which]?which:'well'
 return [t[key][0].replace(/~/g,c.who.sex===0?'e':''),t[key][1]]
}
// The answer to one question: {text, said, means, points, facts}.
// extra: {place} one of state.near, {to} the name of a place, {kind} the nearest of that
// kind, {you:[x,z], behind:true} what stands behind the visitor.
export function say(id,state,extra={}){
 const c=read(state),a=(Object.hasOwn(asks,id)?asks[id](c,extra??{}):null)??none(c,String(id)),facts=[]
 const text=a.parts.map((part,n)=>words(c,id,part,n,facts)).join(' ').replace(/(^|[.!?] )(\p{Ll})/gu,(all,gap,w)=>gap+w.toUpperCase())
 const [said,means]=tongue(c,a.tongue??'well'),had=new Set()
 return {text,said,means,points:a.points&&[a.points[0],a.points[1]],facts:facts.filter(f=>!had.has(f.join('|'))&&had.add(f.join('|')))}
}

// The question that somebody typed, as one of the topics: {id, extra}, or nothing.
const typed=[
 ['bye',/\b(bye|goodbye|see you|farewell|thanks|thank you)\b/],
 ['arrive',/\b(when|what time)\b.*\b(there|arrive|get)\b|how long/],
 ['time',/\bwhat time\b|\bthe time\b|o'?clock/],
 ['open',/\b(open|closed?|shut|hours)\b/],
 ['weather',/\b(weather|rain|raining|snow|snowing|cold|warm|hot|temperature|degrees)\b/],
 ['from',/\b(come|coming|came|been)\b.*\bfrom\b|\bfrom where\b|where.*\bfrom\b/],
 ['way',/\b(the way|way to|how do i get|where is|where's|where can i|nearest|closest|directions?|find an?)\b/],
 ['going',/\b(going|headed|heading|off to|where to|where are you)\b/],
 ['likes',/\b(like|favou?rite|recommend|enjoy)\b/],
 ['work',/\b(work|job|do you do|for a living|profession)\b/],
 ['name',/\b(name|who are you|called)\b/],
 ['seen',/\b(happened|what was that|fell|broke|crash|noise|over there)\b/],
 ['carries',/\b(carry|carrying|holding|got with|with you|dog|pram|suitcase|umbrella)\b/],
 ['near',/\b(what is|what's|that place|this place|that building|that shop|this shop|behind me)\b/],
 ['hello',/\b(hello|hi|hey|good (morning|afternoon|evening|day)|bonjour|bonsoir|buongiorno|buonasera|konnichiwa|ciao|salut)\b|こんにちは|こんばんは|おはよう/],
]
export function topicOf(text){
 const said=plainly(String(text??'')),id=typed.find(([,words])=>words.test(said))?.[0]
 if(!id)return null
 const extra={}
 if(/\bbehind me\b/.test(said))extra.behind=true
 // A kind of place in the question is the place that is meant.
 if(id==='way'||id==='open'||id==='near'){
  const names=[...Object.entries(kinds),...Object.values(local).flatMap(Object.entries)].map(([kind,word])=>[plainly(word),kind])
  const hit=names.sort((a,b)=>b[0].length-a[0].length).find(([word])=>said.includes(word))??Object.keys(alike).map(w=>[w,alike[w]]).find(([word])=>new RegExp('\\b'+word+'\\b').test(said))
  if(hit)extra.kind=hit[1]
 }
 return {id,extra}
}
