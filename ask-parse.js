// A sentence becomes a plan: a short list of small acts and the words that were not
// understood (docs/ask.md). Nothing here knows the page or the world: the words come in
// with the lexicon (dist/ask-words.js), what was said before with `memory`, and the plan
// goes to dist/ask-do.js. So a test reads four hundred sentences in a blink.
// The way: words → terms (numbers with units, names of the tables, small words) →
// chunks (a thing with its number, colour and size; a place; a time; a weather) →
// clauses → acts. Whatever no chunk and no clause has taken is named as unknown.
import {fold,single,nearest,distance} from './ask-words.js?v=21db25e10399'

// A word may be several things: "in" is a place word and a direction, "back" a direction and a time.
const table=rows=>{const m=new Map();for(const [canon,words] of Object.entries(rows))for(const w of words.split('|'))m.set(w,[...m.get(w)??[],canon]);return m}
// The small words of English. Left: what they mean here.
const G=table({
 f:'please|pls|plz|kindly|a ring of|in a ring|in a circle|a circle of|in a grid|a grid of|scattered|scattered about|dear|oh dear|mount|mt|solar|nearest|closest|roughly|approximately|slowly|slow|instead|i did not mean that|i did not mean it|i didnt mean that|if it is not too much trouble|hey|hi|hello|ok|okay|oh|um|uh|erm|er|hmm|hm|well|so|just|like|lol|haha|thanks|thank you|thank you very much|cheers|sorry|maybe|perhaps|actually|really|very|quite|rather|exactly|right now|for me|if you please|if you would|if possible|would you be so kind as to|could you|can you|could u|can u|would you|will you|can we|could we|might we|shall we|may we|i want to|i want|i would like to|i would like|i would love to|i would love|i wish to|i wish|i need|i think|i wonder|i guess|i suppose|let us|let me|we want|computer|good morning|good evening|good afternoon|good day|perfect|great|nice|cool|lovely|yes|yeah|yep|alright|now|also|too|as well|there is|there are|there should be|let there be|a moment|for a moment|go ahead and|would|should|will|be|is|are|was|am|do|does|did|it is|that is|which is|some more of|sort of|kind of|a bit of|a little bit of|simply|quickly|way|much|far|even|still|only|i|we|you|to|of|a|an|the|my|your|our|its|then|here is|give it|around here|over there|in total|altogether|please do|if you can|for a second|exactly like that|right|oh no|ah|hmm|erm|aha|wow|look better|look good|looks better|could|could it|can it|could there be|can there be|feature|the feature|say|let us say|i mean|yo|bro|dude|omg|is it possible to|is possible to|it is possible to|is it possible|possible|next stop|a row of|rows of|a line of|i search|i am looking for|does anybody know|do you know|i wonder|you know|i need to|must|must be|has to be|should be|needs to be',
 neg:'no|nah|nope|not|no no|wrong',
 'v:add':'add|put|place|create|spawn|insert|drop|plant|park|summon|generate|build|give me|bring|bring me|make me|can i have|could i have|may i have|could we have|can we have|set down|put down|throw in|release|let loose|install|erect|conjure|get me|lets have|let us have|pop|stick|bring in|gimme|i want put',
 'v:make':'make|let',
 'v:into':'turn it into|turn that into|turn this into|turn them into|make it into|change it into|change it to a|change it to an',
 'v:size':'scale|resize|rescale|scale up|scale down|enlarge|shrink|grow|magnify',
 'v:show':'show me|show us|show|see|let me see|i want see|display|let us see|bring up',
 'v:go':'go to|goto|take me to|take us to|bring me to|fly to|fly me to|travel to|visit|open|jump to|teleport to|teleport me to|head to|go|walk|walk to|run to|go in|travel|take me|warp to|beam me to|drive to|get to|go see|lets go to|let us go to|lets go|let us go|let us visit|i want go|go into|enter|land on|land in|move to|switch to|load|fly|cut to|fly over to|teleport|teleport me|beam me|transport me',
 'v:stand':'stand|go stand|stand me|climb|climb onto|climb on|get on top of|go up to|go on',
 'v:remove':'remove|delete|erase|destroy|clear away|take away|get rid of|rid of|lose|kill|trash|wipe|eliminate|wipe out|clear out|throw away|take out|no more|dismiss|ditch|delete all|remove all|cut down|chop down|fell',
 'v:look':'look|look at|face|gaze at|stare at|aim at|point at|point the camera at|focus on|looking|facing|shoot|see|view|point|point the camera|aim|aim the camera|turn the camera|face the camera',
 'v:turn':'turn|rotate|spin|pan|swivel|twist',
 'v:tilt':'tilt|pitch',
 'v:zoom':'zoom|zoom in|zoom out',
 'v:set':'set|set the',
 'v:change':'change|swap|replace|switch|convert|transform|turn into',
 'v:paint':'paint|colour|color|recolor|recolour|dye|tint|clad|coat',
 'v:move':'move|shift|slide|push|drag|nudge|relocate|step|truck|dolly|crane|carry|scoot',
 'v:follow':'follow|chase|track|go after|stay with|tail|pursue|keep up with|run after|walk with|stick with',
 'v:photo':'snap|photograph|capture|picture|photo|pic|snapshot|screenshot|take the shot|take a shot|shot|click|cheese',
 'v:film':'film|record|video|roll camera|movie|clip|footage|roll',
 'v:pause':'pause|freeze|freeze time|stop time|stop the clock|halt|hold|hold it|stop everything|freeze everything|stop|cut|stop the world|freeze frame|stand still',
 'v:play':'play|resume|unpause|go on|continue|carry on|start time|unfreeze|action|let time run|start the clock|run time|go ahead|let it run|let it run again|run again|let it go on',
 'v:undo':'undo|undo that|undo it|revert|oops|whoops|nvm|take that back|take it back|put it back|cancel that|never mind|nevermind|scratch that|go back|step back in time|ctrl z|i preferred it the way it was before|the way it was before|as it was before|as it was',
 'v:redo':'redo|redo that|redo it',
 'v:again':'again|once more|repeat|same again|do it again|do that again',
 'v:help':'help|what can i say|what can i type|what can i do|what can you do|how does this work|commands|examples|instructions|what can i ask|what do i do|how do i use this',
 'v:on':'turn on|switch on|enable|activate|start|unmute|open the|show the',
 'v:off':'turn off|switch off|disable|deactivate|mute|silence|close|close the|hide|hide the|shut off|kill the',
 'v:stop':'stop the|stop',
 'v:get':'get|take|grab|have|use',
 on:'on',off:'off',
 // Pointing words.
 it:'it|that|this|them|em|these|those|him|her|she|he|they|that one|this one|that thing|this thing|the thing|them all|all of them|it all|the same|that there|this here',
 me:'me|myself|us|the camera|camera|my position|where i am|where i stand|i am|me here',
 here:'here|right here|over here|this spot|this place|this site|where i am standing',
 there:'there|over there|right there|that spot|that place',
 one:'one|ones',
 other:'other|the other|another',
 all:'all|all the|all of the|every|each|everything|all of|any|both',
 that:'that|this|these|those',
 their:'her|his|their',
 // Where.
 'p:on':'on|onto|on top of|atop|upon|on to',
 'p:in':'in|inside|into|within|in the middle of|in the centre of|in the center of|in middle of|amid|in the',
 'p:at':'at|at the',
 'p:near':'near|next to|beside|besides|close to|by|nearby|near to|near of|at the side of|next|alongside of|by the side of|nxt to',
 'p:around':'around|round|surrounding|circling|all around|all round|in a circle around|in a ring around',
 'p:along':'along|alongside|lining|all along|down the|up the',
 'p:between':'between|in between|inbetween',
 'p:front':'in front of|before|ahead of|in front|in the foreground|in foreground|up front',
 'p:behind':'behind|in back of|at the back of|back of',
 'p:left':'to the left of|left of|on the left of|on the left side of',
 'p:right':'to the right of|right of|on the right of|on the right side of',
 'p:above':'above|over|up above|high above|hovering over|floating above|floating over',
 'p:under':'under|underneath|beneath|below',
 'p:across':'across|across from|on the other side of|opposite',
 'p:from':'from|out of|off',
 'p:to':'towards|toward|to the',
 with:'with|plus|including|holding|carrying|wearing',
 without:'without|without any|minus|but no|but without|but without any|with no',
 // Directions. The number is degrees of the compass, or a sign.
 'd:n':'north|northward|northwards','d:e':'east|eastward','d:s':'south|southward','d:w':'west|westward','d:ne':'northeast|north east','d:se':'southeast|south east','d:sw':'southwest|south west','d:nw':'northwest|north west',
 'd:left':'left|leftward|to the left|leftwards|anticlockwise|counterclockwise|counter clockwise|anti clockwise','d:right':'right|to the right|rightward|rightwards|clockwise',
 'd:up':'up|upward|upwards|higher|straight up|skyward','d:down':'down|downward|downwards|lower|straight down',
 'd:fwd':'forward|forwards|ahead|onward|straight|straight on|straight ahead|in|closer|nearer','d:back':'back|backward|backwards|away|out|further back|farther back',
 'd:round':'around|round|all the way around|the other way',
 // Sizes that are said without a number. They are compared by their direction.
 'a:2':'big|large|bigger|larger|grand','a:4':'huge|giant|massive|enormous|gigantic|humongous|ginormous|colossal|mega|jumbo|supersized|oversized|monster|king size','a:1.5':'tall|taller|biggish|a bit bigger|slightly bigger|a little bigger|a touch bigger|higher',
 'a:.5':'small|little|smaller|short|shorter|lower|a bit smaller|slightly smaller|a little smaller','a:.25':'tiny|mini|miniature|teeny|wee|minuscule|micro|baby|pocket size|toy sized',
 'a:x':'twice|double|doubled','a:x3':'triple|thrice|tripled','a:/':'half|halved|half the size|half as big|half as large|half size',
 big:'as big|as large|as tall|as high|bigger|larger|taller|the size|in size|as wide|as long|its size',
 tall:'tall|high|in height|height|long|wide|big|large|across',
 // Counts that are said without a number.
 'n:2':'a couple of|couple of|a couple|a pair of|pair of|two of','n:3':'some|a few|few|a handful of|several|a number of','n:12':'a dozen|dozen|many|a bunch of|bunch of','n:20':'lots of|a lot of|loads of|tons of|plenty of|a crowd of|a herd of|a flock of|a swarm of|loads|lots','n:6':'half a dozen','n:36':'dozens of','n:300':'hundreds of','n:3000':'thousands of',
 // Hours and days.
 't:22':'night|nite|tonight|night time|nighttime|at night|by night|late night|late at night|dark|darkness|after dark','t:0':'midnight','t:12':'noon|midday|mid day|lunchtime|high noon|day|daytime|daylight|by day','t:9':'morning|mornin|this morning','t:6':'early morning|early in the morning|first light',
 't:15':'afternoon|this afternoon','t:17':'late afternoon','t:19':'evening|this evening|eve','t:21':'late evening',
 's:rise':'sunrise|dawn|daybreak|sun up|sunup|sun rise|break of day','s:set':'sunset|dusk|sundown|sun down|sun set|nightfall|twilight','s:golden':'golden hour|magic hour','s:blue':'blue hour',
 'm:1':'january|jan','m:2':'february|feb','m:3':'march|mar','m:4':'april|apr','m:5':'may','m:6':'june|jun','m:7':'july|jul','m:8':'august|aug','m:9':'september|sept|sep','m:10':'october|oct','m:11':'november|nov','m:12':'december|dec',
 'z:winter':'winter|wintertime','z:spring':'spring|springtime','z:summer':'summer|summertime','z:autumn':'autumn|fall',
 'day:1':'tomorrow','day:-1':'yesterday','day:0':'today',
 later:'later|ahead|forward|forwards|from now|on|after',earlier:'earlier|ago|before|back|backwards',
 past:'past|after',til:'til|till',half:'half',quarter:'quarter|a quarter',
 // Units. Lengths become metres, times seconds.
 'u:m':'m|meter|meters|metre|metres|mtr|mtrs','u:km':'km|kilometer|kilometers|kilometre|kilometres|kms','u:cm':'cm|centimeter|centimeters|centimetre|centimetres','u:mm':'mm|millimeter|millimeters|millimetre|millimetres|mil',
 'u:ft':'ft|foot|feet','u:in':'inch|inches','u:yd':'yard|yards|yd|yds','u:mi':'mile|miles',
 'u:s':'s|sec|secs|second|seconds','u:min':'min|mins|minute|minutes','u:h':'h|hr|hrs|hour|hours',
 'u:deg':'deg|degs|degree|degrees','u:x':'x|times|fold','u:pct':'percent|pct','u:am':'am|a m','u:pm':'pm|p m','u:oclock':"o'clock|oclock|o clock",
 'u:kmh':'kmh|kph|km h|km per hour|kilometers per hour|kilometres per hour|kilometers an hour|kilometres an hour','u:mph':'mph|miles per hour|miles an hour','u:mps':'mps|m s|meters per second|metres per second|m per second','u:kn':'knots|knot|kn',
 'u:st':'st|nd|rd|th','u:years':'years|year|yrs|yr','u:cent':'century|centuries','u:days':'days|day','u:lens':'lens|prime|focal length|glass|millimeter lens|macro',
 // What people ask.
 'q:what':'what|what is|what are|what was|whats|tell me about|tell me what|tell me|describe|identify|which|what kind of|what sort of|name','q:who':'who|who is|whos|who are|whose|who was','q:where':'where|where is|where are|wheres|where am|whereabouts','q:when':'when|when was|when is|when were|when did|what year|since when',
 'q:how':'how','q:many':'how many|count the|count|number of|how much','q:tall':'how tall|how high|height of|the height of|how tall is|how high is','q:big':'how big|how large|how wide|how long|size of|the size of|how big is|how wide is|how long is|dimensions of|the dimensions of|dimensions|measurements|measurements of|the measurements of','q:far':'how far|how far away|how far is|distance to|the distance to|how far is it to|how far to|how far away is|how close',
 'q:old':'how old|how old is|age of|the age of|when was it built','q:why':'why','q:is':'is it|is there|are there|is this|is that|are they|does it|is the|are the',
 built:'built|made|constructed|erected|finished|completed|opened|from when|planted|born',
 madeof:'made of|made from|made out of|clad in|built of|built from|built with|made with|out of|consist of|consists of|of what|material|materials|substance|covered in|covered with|fabric',
 // Who and what is counted in the street.
 people:'people|ppl|persons|pedestrians|crowd|crowds|folks|humans|passers by|passersby|everyone|everybody',traffic:'cars|traffic|vehicles|car traffic',
 nobody:'nobody|no one|noone|nobody around|empty|deserted|empty streets|empty street|nobody about|no one around|no one about',
 busy:'crowded|busy|packed|bustling|full of people|rush hour|lively',quiet:'quiet|calm streets|sleepy',
 more:'more|extra|additional|increase|increase the|raise|raise the|stronger|harder|heavier',less:'less|fewer|reduce|reduce the|decrease|lighter|weaker|not so many|not so much|less of',
 light:'light|lite|a little|slight|gentle|soft|faint|a bit of|a touch of|a bit|thin|slightly|lightly|gently|a little bit',heavy:'heavy|thick|dense|strong|hard|lots of|loads of|loads and loads|loads|pouring|torrential|a lot of|tons of|heavily',
 wind:'wind|breeze|gusts',windy:'windy|breezy|gusty|blustery',calm:'no wind|calm|still air|windless|without wind',storm:'storm|stormy|thunderstorm|tempest|gale',
 wet:'wet|wet street|wet streets|wet road|wet roads|wet pavement|wet ground|puddles|wet down|slick streets|glistening',
 time:'time|the time|clock|hour|the hour|time of day',date:'date|the date|day|the day',weather:'weather|the weather|forecast',
 // What a thing can do by itself.
 'does:walk':'walk|walks|walking|stroll|strolls|strolling|wander|wanders|wandering|cross|crosses|crossing|walk to|walks to|walk over to','does:run':'run|runs|running|jog|jogs|jogging|sprint|sprints|sprinting|run to|runs to','does:stand':'stands|standing|waiting|waits|wait','does:sit':'sit|sits|sitting|seated',
 'does:spin':'spins|spinning|rotates|rotating|twirl|twirls','does:float':'float|floats|floating|hover|hovers|hovering','does:fall':'fall|falls|falling','does:jump':'jump|jumps|jumping|hop|hops|hopping|bounce|bounces|bouncing',
 'does:flee':'run away|runs away|flee|flees|fly off|flies off|fly away|flies away|run off|runs off|scatter|scatters|escape|escapes','does:gone':'disappear|disappears|vanish|vanishes','does:glow':'glow|glows|glowing|light up|lights up|shine|shines|shining|lit',
 tap:'i tap|i click|i touch|i poke|i press|i hit|i tap on|i click on|tapped|clicked|i pet|i tap at|you tap|somebody taps',near:'i get near|i come near|i am near|i get close to|i come close to|i walk up to|i approach|i go near|i am close to|i get next to|i am next to|i reach|i am at|i come up to|i walk near',
 when:'when|whenever|if|once|as soon as|each time|every time|everytime',every:'every|each',until:'until|till|til',strikes:'the clock strikes|the clock hits|the clock shows|it strikes|the time is|it turns|it gets to|its',
 and:'and|n|&|plus|then|and then|but|while|after that|afterwards|next|as well as|+',
 by:'by|x',fire:'on fire|alight|ablaze|burning',
 view:'view|angle|shot|perspective|a view',wider:'wider|a touch wider|a bit wider|wide|zoom out a bit|looser',tighter:'tighter|a touch tighter|a bit tighter|closer in|tight',
 wide:'wide angle|wideangle|ultra wide','tele':'telephoto|tele|long lens',birdseye:"bird's eye|birds eye|bird's eye view|birds eye view|aerial view|aerial|from above|top down|top view|overhead|from the air|from the sky",
 everything:'everything|the world|all',
})
const numbers={zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90}
const scales={hundred:100,thousand:1000,million:1e6,k:1000,dozen:12}
const ordinals={first:1,second:2,third:3,fourth:4,fifth:5,last:-1}
// What thumbs write.
const short={nite:'night',pls:'please',plz:'please',ppl:'people',u:'you',ur:'your',r:'are',rite:'right',lite:'light',nxt:'next',thru:'through',w:'with',tmrw:'tomorrow',tomoz:'tomorrow',bldg:'building',gimme:'give me',wanna:'want to',gonna:'going to',lemme:'let me',cuz:'because',thx:'thanks',ty:'thanks',pic:'pic',pics:'pic',vid:'video',rn:'right now',abt:'about',b4:'before',thats:'that is',whats:'what is',wheres:'where is',whos:'who is',hows:'how is',dont:'do not',cant:'can not',im:'i am',id:'i would',ive:'i have',lets:'let us',itll:'it will',meter:'meter',meters:'meters'}
const lengths={m:1,km:1000,cm:.01,mm:.001,ft:.3048,in:.0254,yd:.9144,mi:1609.344},spans={s:1,min:60,h:3600},speeds={kmh:1/3.6,mph:.44704,mps:1,kn:.514444}
const compass={n:0,ne:45,e:90,se:135,s:180,sw:225,w:270,nw:315}

// The words of a sentence with their place in it.
function words(text){
 const out=[],clean=text.normalize('NFC').replace(/[’‘`´]/g,"'").replace(/[“”]/g,'"').replace(/°/g,' deg ').replace(/½/g,' half ').replace(/(\d)\s*(?:'|′)(?=\s|$|\d)/g,'$1 ft ').replace(/(\d)\s*(?:"|″)/g,'$1 inch ').replace(/km\/h/gi,'kmh').replace(/m\/s/gi,'mps')
 const find=/\d{4}-\d\d-\d\d|\d{1,2}:\d\d|\d{1,3}(?:,\d{3})+(?:\.\d+)?|(?<![\p{L}\d.])-\d+(?:\.\d+)?|\d+(?:\.\d+)?|#[0-9a-fA-F]{6}\b|[\p{L}]+(?:'[\p{L}]+)*|[,.;:!?&+]/gu
 for(let m;m=find.exec(clean);){
   // A number keeps its point, its colon and its sign: "2.5", "15:30", "2026-12-31", "-30".
   let raw=m[0],w=/^[\d#-]/.test(raw)?raw.toLowerCase():fold(raw)||raw
   if(/^\p{L}/u.test(raw)){
     // "what's" is two words, "the woman's" a word and a mark of owning.
     const cut=/^(.+?)'(s|re|ll|ve|d|m|t)$/.exec(w)
     if(cut&&cut[2]==='s'&&!/^(what|where|who|how|it|that|there|here|he|she|let|when)$/.test(cut[1])){out.push({w:cut[1],raw:raw.slice(0,-2),from:m.index,to:m.index+raw.length-2},{w:"'s",raw:"'s",from:m.index+raw.length-2,to:m.index+raw.length});continue}
     if(cut){
       const more={s:cut[1]==='let'?'us':'is',re:'are',ll:'will',ve:'have',d:'would',m:'am',t:'not'}[cut[2]],first=cut[2]==='t'?cut[1].replace(/n$/,'')||'do':cut[1]
       out.push({w:first,raw,from:m.index,to:m.index+raw.length},{w:more,raw:'',from:m.index+raw.length,to:m.index+raw.length});continue
     }
     w=w.replace(/'/g,'')
   }
   out.push({w,raw,from:m.index,to:m.index+raw.length})
 }
 // "10m" and "8pm" are a number and a unit, "3x" as well.
 return out.flatMap(t=>{
   const glued=/^(\d+(?:\.\d+)?)([a-z]+)$/.exec(t.w)
   return glued?[{...t,w:glued[1]},{...t,w:glued[2],raw:''}]:[t]
 })
}

// Terms: every word or run of words that a table or the grammar knows, the longest first.
function terms(text,lex,plan){
 const list=words(text),known=w=>G.has(w)||lex.has(w)||w in numbers||w in scales||w in ordinals||/^[\d#,.;:!?&+-]/.test(w)||w==="'s"
 if(!lex.vocabulary){
   lex.vocabulary=new Set();lex.names=new Set()
   for(const key of lex.phrases.keys())for(const w of key.split(' '))if(w.length>3)lex.names.add(w)
   for(const key of G.keys())for(const w of key.split(' '))if(w.length>6)lex.names.add(w)
   for(const w of [...Object.keys(numbers),...Object.keys(scales)])if(w.length>5)lex.names.add(w)
   for(const key of [...lex.phrases.keys(),...G.keys(),...Object.keys(numbers),...Object.keys(scales)])for(const w of key.split(' '))if(w.length>2)lex.vocabulary.add(w)
 }
 const within=w=>lex.vocabulary.has(w)||known(w)
 // Words that nobody knows: what thumbs write, then a slip of one letter.
 const fixed=[]
 for(const t of list){
   if(within(t.w)){fixed.push(t);continue}
   if(short[t.w]){for(const [k,w] of short[t.w].split(' ').entries())fixed.push(k?{...t,w,raw:''}:{...t,w});continue}
   // A plain word of English that no table has is not a slip of the pen: "stood" is not a stool.
   if(within(single(t.w))||within(stem(t.w))||plain.test(t.w)){fixed.push(t);continue}
   const plural=single(t.w)!==t.w,word=plural?single(t.w):t.w,reach=word.length>=8?2:word.length>=5?1:0
   // Two letters that changed places in a short verb: "trun left".
   if(word.length===4&&!plural){
     const letters=[...word].sort().join(''),swaps=[...G.keys()].filter(w=>w.length===4&&G.get(w).some(g=>g.startsWith('v:'))&&[...w].sort().join('')===letters&&distance(word,w,1)===1)
     if(swaps.length===1){plan.fixed.push([t.w,swaps[0]]);fixed.push({...t,w:swaps[0],was:t.w});continue}
   }
   if(reach){
     const [best,second]=nearestWithin(word,lex.names,reach)
     if(best&&best[1][0]===word[0]&&(!second||second[0]>best[0])){plan.fixed.push([t.w,best[1]]);fixed.push({...t,w:best[1],was:t.w,plural});continue}
   }
   // A key held too long: "pleeease".
   const held=[word.replace(/(.)\1{2,}/g,'$1'),word.replace(/(.)\1{2,}/g,'$1$1')].find(w=>w!==word&&within(w))
   if(held){fixed.push({...t,w:held});continue}
   // Two neighbours that changed places: "teh", "taht", "nigth".
   if(word.length>=3&&!plural){
     const swaps=new Set()
     for(let k=0;k<word.length-1;k++){const w=word.slice(0,k)+word[k+1]+word[k]+word.slice(k+2);if(w!==word&&within(w))swaps.add(w)}
     if(swaps.size===1){const [w]=swaps;plan.fixed.push([t.w,w]);fixed.push({...t,w,was:t.w});continue}
   }
   // One letter lost or one too many in a word of the grammar: "biger", "delte". The first letter is rarely the wrong one.
   if(word.length>=5&&!plural){
     const close=[...lex.vocabulary].filter(w=>w.length>=5&&w[0]===word[0]&&Math.abs(w.length-word.length)===1&&distance(word,w,1)===1)
     if(close.length===1){plan.fixed.push([t.w,close[0]]);fixed.push({...t,w:close[0],was:t.w});continue}
   }
   fixed.push(t)
 }
 const out=[]
 for(let i=0;i<fixed.length;){
   const t=fixed[i]
   let found=null
   // "the second lamp" is the lamp after the first, "a second" a time.
   if(t.w==='second'&&/^(the|that|this|my|your|his|her)$/.test(fixed[i-1]?.w)&&fixed[i+1]&&!/^\d/.test(fixed[i+1].w)){out.push({...t,ord:2});i++;continue}
   for(let n=Math.min(Math.max(lex.longest,7),fixed.length-i);n>=1&&!found;n--){
     const run=fixed.slice(i,i+n).map(t=>t.w),key=run.join(' ')
     const tries=[key]
     const last=run[n-1],head=run.slice(0,-1)
     if(single(last)!==last)tries.push([...head,single(last)].join(' '))
     if(stem(last)!==last)tries.push([...head,stem(last)].join(' '))
     if(n>1&&stem(run[0])!==run[0])tries.push([stem(run[0]),...run.slice(1,-1),single(last)].join(' '))
     for(const [k,phrase] of tries.entries()){
       const g=G.get(phrase),e=lex.get(phrase)
       if(g||e){found={w:phrase,e,n,plural:k>0&&single(last)!==last||fixed[i+n-1].plural,said:key};if(g&&(!k||!e)){found.gs=g;found.g=g.at(-1)}break}
     }
   }
   if(found){out.push({...found,raw:text.slice(t.from,fixed[i+found.n-1].to),from:t.from,to:fixed[i+found.n-1].to,was:t.was});i+=found.n;continue}
   if(/^\d{4}-\d\d-\d\d$/.test(t.w))out.push({...t,date:t.w})
   else if(/^\d{1,2}:\d\d$/.test(t.w)){const [h,m]=t.w.split(':').map(Number);out.push({...t,clock:h+m/60})}
   else if(/^-?\d/.test(t.w))out.push({...t,num:+t.w.replace(/,/g,'')})
   else if(/^#[0-9a-f]{6}$/.test(t.w))out.push({...t,e:[{t:'colour',colour:t.w}]})
   else if(t.w in numbers)out.push({...t,num:numbers[t.w],word:true})
   else if(t.w in scales)out.push({...t,scale:scales[t.w]})
   else if(t.w in ordinals)out.push({...t,ord:ordinals[t.w]})
   else if(/^[,.;:!?]$/.test(t.w))out.push({...t,sep:t.w})
   else out.push(t)
   i++
 }
 return numbered(out)
}
// "running" and "arched" as the tables write them.
function stem(w){
 if(w.length>5&&w.endsWith('ing'))return w.slice(0,-3)
 if(w.length>4&&w.endsWith('ed'))return w.slice(0,-2)
 return w
}
function nearestWithin(word,vocabulary,reach){
 const found=[]
 for(const w of vocabulary){
   if(Math.abs(w.length-word.length)>reach)continue
   const d=distance(word,w,reach)
   if(d<=reach)found.push([d+(w[0]===word[0]?0:.4),w])
 }
 return found.sort((a,b)=>a[0]-b[0])
}
// "twenty five", "two hundred", "a dozen", "3 m", "8 pm", "2 nd": one term each.
function numbered(list){
 const out=[]
 for(let i=0;i<list.length;i++){
   let t=list[i]
   // "half a minute", "half an hour".
   if(t.w==='half'){
     const j=/^(a|an)$/.test(list[i+1]?.w)?i+2:i+1,unit=fam(list[j],'u:')
     if(unit&&unit in spans){out.push({w:'0.5',raw:t.raw,from:t.from,to:list[j].to,num:.5,unit,sec:.5*spans[unit]});i=j;continue}
   }
   if(t.num!=null||t.scale){
     let value=t.num??t.scale,to=t.to,word=!!t.word
     // "a hundred" has taken its article with it already: the article is a filler.
     for(let next=list[i+1];next&&(next.scale||next.num!=null&&next.word&&word&&value>=20&&next.num<10&&value%10===0);next=list[++i+1]){
       value=next.scale?value*next.scale:value+next.num;to=next.to;word=true
     }
     t={w:String(value),raw:t.raw,from:t.from,to,num:value,word}
     const unit=fam(list[i+1],'u:')??null
     if(unit&&unit!=='lens'&&!(unit==='in'&&!list[i+1].w.startsWith('inch'))){
       i++;t.to=list[i].to;t.unit=unit
       if(unit in lengths)t.len=value*lengths[unit]
       if(unit in spans)t.sec=value*spans[unit]
       if(unit in speeds)t.speed=value*speeds[unit]
       if(unit==='st'){t.ord=value;delete t.unit}
     }
   }
   out.push(t)
 }
 return out
}

// Plain words of English that mean nothing here. They are neither unknown nor slips of the pen.
const plain=/^(n|s|o|t|d|ll|re|ve|m|i|im|id|its|they|we|he|she|him|them|their|his|as|if|or|for|than|about|can|could|might|may|shall|must|been|being|were|had|has|having|got|what|who|how|which|there|here|so|such|more|most|some|any|each|every|all|both|either|neither|own|same|few|lots|while|during|through|per|via|into|onto|upon|out|off|up|down|over|again|further|once|with|at|by|from|in|on|to|of|and|but|it|this|that|these|those|me|my|mine|ours|yours|far|too|lol|omg|pls|ya|yo|eh|huh|hm|ok|k|x|side|middle|way|bit|lot|kind|sort|type|thing|things|stuff|one|ones|time|times|around|away|please|thank|thanks|think|believe|feel|want|wants|wanted|need|needs|wish|like|likes|love|see|make|makes|made|making|get|gets|let|lets|put|puts|give|go|goes|going|come|comes|coming|take|takes|taking|look|looks|looking|have|use|using|try|say|tell|know|new|old|just|right|left|whole|entire|little|big|good|better|best|nice|pretty|sure|kind|exactly|moment|second|minute|noisy|loud|preferred|prefer|instead|rather|same|nearby|somewhere|anywhere|everywhere|above|below|under|behind|beside|between|along|across|near|next|front|back|top|bottom|inside|outside|called|named|exist|exists|existing|wonder|guess|suppose|hope|ask|asking|dear|sir|madam|mate|buddy|friend|folks|guys|man|bro|dude|computer|lumen|machine|assistant|ai|page|screen|scene|world|place|spot|area|site|picture|image|frame|was|were|did|done|doing|does|do|not|no|yes|now|then|today|soon|always|never|ever|already|yet|also|only|even|still|well|very|really|quite|rather|pretty|much|many|enough|almost|nearly|about|roughly|approximately|around|exactly|precisely|at least|at most|stood|standing|stand|stands|sat|sitting|lying|placed|located|situated|positioned|facing|pointing|there's|theres|im|ive|youre|were|thats|its|lets|whats|hows|whos|wheres|prefer|stood|would|should)$/
// A missing name in the list stands for no word at all, or a word that the grammar does not know.
const is=(t,...g)=>t?g.some(k=>k===undefined?!t.g:t.gs?.some(x=>x===k||k.endsWith(':')&&x.startsWith(k))):g.includes(undefined)
// What a word is within one family: fam("north",'d:') is n.
const fam=(t,family)=>t?.gs?.findLast(g=>g.startsWith(family))?.slice(family.length)
const entry=(t,kind)=>t?.e?.filter(e=>e.t===kind).sort((a,b)=>(b.rank??0)-(a.rank??0))[0]
const strong=new Set(['tokyo','paris','london','venice','seattle','nyc','earth'])

// Chunks. A chunk is a thing with all that is said of it, a place, a time, a weather, a
// measure, or a single word that the clause will read.
function chunks(T,lex,plan,memory){
 const out=[]
 // "take a nice picture", "shoot a video": what is taken is no thing.
 T=T.map((t,k)=>{
   if(!(is(t,'v:photo','v:film')&&t.e))return t
   for(let j=k-1;j>=0&&!T[j].sep&&!is(T[j],'and');j--)if(is(T[j],'v:get','v:film','v:photo','v:look','v:make'))return {...t,e:undefined}
   return t
 })
 let i=0
 const at=k=>T[i+k]
 const push=(c,from,to)=>{out.push({...c,from:T[from].from,to:T[to-1].to,terms:[from,to]})}
 // An hour of the day, a date, a season or a year. Returns how many terms it has taken.
 function time(){
   const start=i;let k=0
   while(is(at(k),'p:at','p:in','p:around','p:near','p:on','f','d:round')&&k<3)k++
   const a=at(k),b=at(k+1),set={}
   const daypart=t=>is(t,'t:')?+fam(t,'t:'):null
   const pm=(h,part)=>part!=null&&part>=12&&part!==0&&h<12?h+12:part===22&&h<5?h:h
   if(!a)return 0
   let n=0
   if(/^(hour|time)$/.test(a.w)&&b&&(b.clock!=null||b.num!=null&&b.num>=0&&b.num<=24&&!b.unit)){set.hour=b.clock??b.num;n=k+2}
   else if(a.w==='month'&&b?.num>=1&&b.num<=12&&!b.unit){set.month=b.num;n=k+2}
   else if(a.w==='year'&&b?.num>=1000&&b.num<=2400){set.year=b.num;n=k+2}
   else if(a.w==='date'&&b?.date){set.date=b.date;n=k+2}
   else if(a.clock!=null){set.hour=a.clock;n=k+1;if(is(at(n),'u:pm')&&set.hour<12)set.hour+=12;if(is(at(n),'u:am','u:pm'))n++}
   else if(a.num!=null&&(a.unit==='am'||a.unit==='pm')&&a.num<=12){set.hour=(a.num%12)+(a.unit==='pm'?12:0);n=k+1}
   else if(a.num!=null&&a.unit==='oclock'&&a.num<=24){set.hour=a.num;n=k+1}
   else if(a.num!=null&&a.unit==='h'&&a.num<=24&&k>0&&is(at(k-1),'p:at')){set.hour=a.num;n=k+1}
   else if(is(a,'half','quarter')&&is(b,'past','til','f','p:to')&&at(k+2)?.num<=24){const h=at(k+2).num,q=is(a,'half')?.5:.25;set.hour=is(b,'past')?h+q:h-q;n=k+3}
   else if(is(a,'half')&&b?.num<=12&&!b.unit){set.hour=b.num+.5;n=k+2}
   else if(a.num!=null&&!a.unit&&a.num<=12&&a.num>=1&&is(b,'p:in','p:at','f')&&daypart(at(k+2)??b)!=null){
     const part=daypart(at(k+2))!=null?at(k+2):b;set.hour=pm(a.num,daypart(part));n=k+(part===b?2:3)
   }
   else if(a.num!=null&&!a.unit&&a.num<=12&&a.num>=1&&daypart(b)!=null&&!is(b,'t:12')){set.hour=pm(a.num,daypart(b));n=k+2}
   else if(a.num!=null&&!a.unit&&a.num<=24&&Number.isInteger(a.num*4)&&k>0&&is(at(k-1),'p:at','p:around')&&!T[i+k+1]?.e&&!is(T[i+k+1],'u:','a:','tall')){set.hour=a.num;n=k+1}
   else if(daypart(a)!=null&&!(is(a,'t:12')&&a.w==='day'&&k===0)){set.hour=daypart(a);n=k+1}
   else if(is(a,'s:')){
     const sun=fam(a,'s:');Object.assign(set,sun==='golden'?{sun:'set',offset:-.6}:sun==='blue'?{sun:'set',offset:.4}:{sun});n=k+1
   }
   else if(a.date){set.date=a.date;n=k+1}
   else if(is(a,'m:')&&!(a.w==='may'&&!(b?.num<=31)&&k===0)&&!(a.w==='mar'||a.w==='march'&&is(b,'d:','p:'))){
     set.month=+fam(a,'m:');n=k+1
     if(b?.num<=31&&!b.unit&&Number.isInteger(b.num)){set.day=b.num;n++}
   }
   else if(a.num!=null&&a.num<=31&&Number.isInteger(a.num)&&(!a.unit)&&(is(b,'m:')||is(b,'f')&&is(at(k+2),'m:'))){
     const m=is(b,'m:')?b:at(k+2);set.day=a.num;set.month=+fam(m,'m:');n=k+(m===b?2:3)
   }
   else if(is(a,'z:')&&!(a.w==='fall'&&k===0)&&!(a.w==='spring'&&k===0&&T.length>i+1&&!T[i+1].sep)){set.season=fam(a,'z:');n=k+1}
   else if(is(a,'day:')){set.days=+fam(a,'day:');n=k+1}
   else if(a.num>=1000&&a.num<=2400&&!a.unit&&Number.isInteger(a.num)&&(k>0||(start===0||T[start-1].sep)&&(!at(1)||at(1).sep))){set.year=a.num;n=k+1;if(at(n)?.w==='s')n++}
   else if(a.num!=null&&(a.unit==='h'||a.unit==='min')&&is(b,'later','earlier')){set.later=(is(b,'later')?1:-1)*a.sec/3600;n=k+2}
   else if(a.num!=null&&(a.unit==='years'||a.unit==='cent')&&is(b,'earlier')){set.ago=a.num*(a.unit==='cent'?100:1);n=k+2}
   else if(a.unit==='years'&&a.num>=1000&&a.num<=2400){set.year=a.num;n=k+1}
   else if(is(a,'later','earlier')&&k===0&&(a.w==='later'||a.w==='earlier')){set.later=a.w==='later'?1:-1;n=1}
   if(!n)return 0
   // "24 December 2026", "December 24th, 2026": a year after a day belongs to it.
   let more=at(n)
   if(more?.sep===','&&at(n+1)?.num>=1000)more=at(++n)
   if(set.month&&more?.num>=1000&&more.num<=2400&&!more.unit){set.year=more.num;n++}
   if(set.month&&set.day&&set.year){set.date=[set.year,String(set.month).padStart(2,'0'),String(set.day).padStart(2,'0')].join('-');delete set.month;delete set.day;delete set.year}
   // "6 in the morning" has said its part of the day. "at night" after an hour says the same again.
   if(set.hour!=null){
     let j=n
     while(j<n+3&&(is(at(j),'p:in','p:at','f')||/^(the|of)$/.test(at(j)?.w)))j++
     if(daypart(at(j))!=null&&is(at(j),'t:22','t:9','t:19','t:15','t:6','t:17','t:21')){if(set.hour<12&&daypart(at(j))>=15&&set.hour>=1)set.hour+=12;n=j+1}
   }
   push({c:'time',set},start,start+n);i=start+n
   return n
 }
 // Rain, snow, mist, with how much of it.
 function weather(){
   const start=i;let k=0,amount,off=false
   for(;k<4;k++){
     const t=at(k)
     if((is(t,'light')||t?.w==='little')&&at(k+1)&&(entry(at(k+1),'weather')||is(at(k+1),'light','heavy','f')))amount=.3
     else if(is(t,'heavy')&&at(k+1)&&(entry(at(k+1),'weather')||is(at(k+1),'f','heavy')))amount=1
     else if(is(t,'neg')&&/^(a|an|the)$/.test(at(k+1)?.w)){/* "no, a blizzard": a correction, not a weather that ends */}
     else if(is(t,'neg','without','v:stop')||t?.w==='no')off=true
     else if(!is(t,'f','with','p:in','more','less','n:3','it')&&t?.w!=='little')break
     if(is(t,'more'))amount='more'
     if(is(t,'less'))amount='less'
   }
   const t=at(k),w=entry(t,'weather')
   if(!w||t.w==='off'||t.w==='on'||entry(t,'noun')&&is(at(k-1)??T[i-1],'v:add')&&!off)return 0
   // "snow white" is a colour, "a glass of rain" nothing at all: only where weather is meant.
   if(t.w==='sun'||t.w==='dry'&&!off)if(!(k===0&&(T.length===1||at(1)?.sep||i>0&&T[i-1].sep)))return 0
   let n=k+1
   // "rain, lots of people": the much belongs to what comes after it.
   const bound=k=>is(at(k),'heavy')&&at(k+1)&&!at(k+1).sep&&(entry(at(k+1),'noun')||entry(at(k+1),'kind')||is(at(k+1),'people','traffic'))
   if(is(at(n),'heavy')&&!bound(n)){amount=1;n++}
   else if(is(at(n),'light')&&(!at(n+1)||at(n+1).sep)){amount=.3;n++}
   while(is(at(n),'heavy','f')&&at(n)?.w!=='please'&&!bound(n))n++
   const set={weather:off&&w.weather!=='off'?'off':w.weather}
   if(amount!=null&&!off)set.amount=amount
   if(/drizzl|spitting/.test(t.w)){set.weather='rain';set.amount??=.3}
   if(/pouring|blizzard|snowstorm/.test(t.w))set.amount??=1
   push({c:'weather',set},start,start+n);i=start+n
   return n
 }
 // "no cars", "more people", "nobody around", "windy", "wind 36 km/h", "wet streets".
 function street(){
   const start=i,a=at(0),b=at(1),c=at(2)
   const who=t=>is(t,'people')||entry(t,'kind')?.kind==='person'&&t.plural!==false&&/people|pedestrians|crowd|persons/.test(t.w)?'people':is(t,'traffic')||t?.w==='cars'||t?.said==='cars'||entry(t,'kind')?.kind==='vehicle'?'traffic':null
   const take=(set,n)=>{push({c:'street',set},start,start+n);i=start+n;return n}
   const none=is(a,'neg','without','v:remove')||a?.w==='no'||a?.w==='zero'
   // "no cars", "half of the people", "none of all the cars": the small words between do not count.
   const skip=k=>{while(k<5&&is(at(k),'f','all','everything')&&!who(at(k)))k++;return k}
   if(none){const k=skip(1);if(who(at(k)))return take({[who(at(k))]:0},k+1)}
   if(a?.speed!=null&&is(b,'wind'))return take({wind:+a.speed.toFixed(3)},2)
   if(is(a,'more','less')&&who(b))return take({[who(b)]:is(a,'more')?'more':'less'},2)
   // "max traffic", "hardly any wind": the ends of the scale.
   if(/^(max|maximum|full|most)$/.test(a?.w??'')&&who(b))return take({[who(b)]:1.5},2)
   if(/^(hardly|barely|scarcely|almost)$/.test(a?.w??'')){const k=is(b,'all','neg')||/^(any|no)$/.test(b?.w??'')?2:1;if(who(at(k)))return take({[who(at(k))]:'less'},k+1);if(is(at(k),'wind'))return take({wind:1},k+1)}
   if(is(a,'n:20','n:12')&&who(b))return take({[who(b)]:'more'},2)
   if(is(a,'n:3')&&a.w!=='some'&&who(b))return take({[who(b)]:'less'},2)
   if(is(a,'a:/','half')){const k=skip(1);if(who(at(k)))return take({[who(at(k))]:.5},k+1)}
   if(is(a,'a:x')){const k=skip(1);if(who(at(k)))return take({[who(at(k))]:'more'},k+1)}
   if(is(a,'nobody')){
     // "nobody in the street": the street is where, not what.
     let n=1+(is(b,'d:round','here')?1:0)
     if(is(at(n),'p:in','p:on')){let j=n+1;while(is(at(j),'f'))j++;if(entry(at(j),'kind')?.kind==='street')n=j+1}
     return take(/street/.test(a.w)?{people:0,traffic:0}:{people:0},n)
   }
   if(is(a,'busy'))return take({people:'more'},1)
   if(is(a,'quiet'))return take({people:'less'},1)
   if(is(a,'calm'))return take({wind:0},1)
   if(is(a,'windy'))return take({wind:8},1)
   if(is(a,'storm'))return take({weather:'rain',amount:1,wind:15},1)
   if(is(a,'wet'))return take({wet:1},1)
   if(is(a,'wind')){
     let k=1;while(is(at(k),'f','p:at','p:to','v:set')||at(k)?.w==='speed')k++
     if(at(k)?.num!=null)return take({wind:+(at(k).speed??at(k).num).toFixed(3)},k+1)
     return 0
   }
   if(is(a,'more','less')&&is(b,'wind'))return take({wind:is(a,'more')?'more':'less'},2)
   return 0
 }
 // A thing with its number, size, colour and what it is made of, or a pointing word.
 // `known`: the thing is one that is there already, as after "under" or "next to".
 function thing(known=false){
   const start=i,np={c:'np'}
   let k=0,head=null,seen=false,def=known
   for(;k<12;k++){
     const t=at(k),next=at(k+1)
     if(!t||t.sep)break
     if(t.w==='a'||t.w==='an'||t.w==='some'&&!next?.num){if(t.w==='some'&&next&&(entry(next,'noun')||entry(next,'colour')||is(next,'a:'))&&next.plural)np.count=3,np.vague=true;seen=true;continue}
     if(t.w==='the'||is(t,'that')&&next&&!next.sep&&(next.e||is(next,'a:','other','one')||next.ord)||t.w==='my'||t.w==='your'){def=true;seen=true;if(is(t,'that'))np.that=true;continue}
     if(is(t,'their')&&next&&(entry(next,'noun')||entry(next,'kind')||entry(next,'colour'))){np.owner={it:true};def=true;seen=true;continue}
     if(is(t,'all')&&next&&!next.sep&&t.w!=='everything'){np.all=true;def=true;seen=true;continue}
     if(is(t,'other')){if(t.w==='another'){np.another=true}else np.which='other';seen=true;if(t.w!=='another')def=true;continue}
     if(t.ord&&t.num==null||t.ord&&t.unit==null&&t.num!=null&&def){np.n=t.ord;def=true;seen=true;continue}
     if(is(t,'n:')&&next&&!next.sep){np.count=+fam(t,'n:');np.vague=!/dozen|couple|pair/.test(t.w);seen=true;continue}
     if(t.num!=null&&t.len!=null&&next&&!next.sep&&(next.e||is(next,'tall','a:'))){
       np.high=t.len;seen=true;if(is(next,'tall')||next.w==='tall'||next.w==='high'||next.w==='long'||next.w==='wide')k++;continue
     }
     if(t.num!=null&&!t.unit&&next&&!next.sep&&(next.e||is(next,'a:','other','f'))&&!is(next,'u:')&&t.num>=1&&Number.isInteger(t.num)){np.count=t.num;seen=true;continue}
     if(is(t,'a:')&&next&&!next.sep&&!is(t,'a:x','a:x3','a:/')&&(next.e||is(next,'a:','one'))){np.size=+fam(t,'a:');np.loose=true;seen=true;continue}
     if(is(t,'one')&&seen){head={one:true};k++;break}
     if(t.w==='new'||t.w==='old'||t.w==='nice'||t.w==='single'||t.w==='lone'||t.w==='round'||t.w==='plain'||t.w==='simple'||t.w==='big'&&false){seen=true;continue}
     // The longest name wins. "red brick wall": red brick is what the wall is made of.
     const noun=entry(t,'noun'),kind=entry(t,'kind'),colour=entry(t,'colour'),matter=entry(t,'matter'),place=entry(t,'place')
     const follows=next&&!next.sep&&(entry(next,'noun')||entry(next,'kind')||entry(next,'matter')&&at(k+2)&&(entry(at(k+2),'noun')||entry(at(k+2),'kind'))||entry(next,'colour')&&at(k+2)&&entry(at(k+2),'noun'))
     if((colour||matter)&&(follows||!noun&&!kind)){
       if(!follows&&!seen&&!is(at(k-1)??T[i-1],'f','v:','p:','with','madeof',undefined))break
       if(matter&&(!colour||next&&(entry(next,'noun')||entry(next,'kind'))&&matter&&!colour))np.matter=matter.matter
       else if(colour&&matter&&np.colour)np.matter=matter.matter
       else if(colour)np.colour=colour.colour
       else np.matter=matter.matter
       seen=true
       if(!follows){k++;break}
       continue
     }
     if(noun&&!(kind&&def)&&!(place&&strong.has(place.place))){head={what:noun.what,label:noun.label,plural:t.plural};k++;break}
     if(kind){head={kind:kind.kind,plural:t.plural,word:t.w};k++;break}
     if(noun&&!place){head={what:noun.what,label:noun.label,plural:t.plural};k++;break}
     break
   }
   if(!head){
     // Only what describes: "red", "oak", "a big one", "3 m tall". The clause decides whose it is.
     if(!seen||k===0)return 0
     const mod={c:'mod'}
     for(const key of ['colour','matter','size','high','count','another','which','n','all','loose','vague'])if(np[key]!=null)mod[key]=np[key]
     if(Object.keys(mod).length<2)return 0
     if(def)mod.def=true
     push(mod,start,start+k);i=start+k
     return k
   }
   Object.assign(np,head)
   if(def)np.def=true
   // What follows the name: "10 feet tall", "made of gold", "of brown leather", "in bronze", "from oak".
   // Of a thing that is there already it is said anew: "the statue 6 m tall" is a wish, not a name.
   for(let more=!def||known;more;){
     more=false
     let j=k
     while(is(at(j),'f')&&at(j)?.w!=='to'&&!at(j).sep)j++
     const t=at(j),next=at(j+1)
     if(t?.num!=null&&t.len!=null&&(is(next,'tall')||!next||next.sep||is(next,'p:','and','with'))&&!(is(next,'p:front','p:behind','p:left','p:right','d:')||next?.w==='away'||next?.w==='apart'||is(next,'u:'))){np.high=t.len;k=j+(is(next,'tall')?2:1);more=true;continue}
     if(is(t,'madeof')&&next&&entry(next,'matter')){np.matter=entry(next,'matter').matter;k=j+2;more=true;continue}
     if((is(t,'p:from','p:in')||t?.w==='of')&&next&&entry(next,'matter')&&!entry(next,'kind')&&!(entry(next,'noun')&&entry(next,'noun').rank>3&&!entry(next,'noun').what.startsWith('tree:'))&&!entry(next,'weather')){np.matter=entry(next,'matter').matter;k=j+2;more=true;continue}
     if(is(t,'p:in')&&next&&entry(next,'colour')&&!entry(next,'noun')){np.colour=entry(next,'colour').colour;k=j+2;more=true;continue}
     if(is(t,'madeof')&&next&&!next.sep&&next.num==null&&!entry(next,'matter')&&!is(next,'f')){plan.unknown.push(next.w);next.used=true;k=j+2;more=true;continue}
   }
   push(np,start,start+k);i=start+k
   return k
 }
 // Where: "on the roof", "next to it", "between the two trees", "5 m in front of me", "here".
 function where(){
   const start=i;let k=0,dist
   const a=at(0)
   if(a?.len!=null&&(is(at(1),'p:front','p:behind','p:left','p:right','p:above','p:from','p:near','d:back','d:fwd')||at(1)?.w==='away')){dist=a.len;k=1}
   const p=at(k)
   if(is(p,'here','there')&&!(is(p,'there')&&is(at(k+1),'f')&&k===0&&i===0)){push({c:'pp',rel:is(p,'here')?'here':'there',...dist&&{dist}},start,start+k+1);i=start+k+1;return k+1}
   if(dist!=null&&(p?.w==='away'||is(p,'d:fwd'))){push({c:'pp',rel:'front',of:{me:true},dist},start,start+k+1);i=start+k+1;return k+1}
   if(!is(p,'p:'))return 0
   let rel=fam(p,'p:'),rel2
   i=start+k+1
   // "from across the street", "from under the bridge": from where, and how it lies to the thing.
   if(rel==='from'&&is(at(0),'p:')&&!is(at(0),'p:from')){rel2=fam(at(0),'p:');i++}
   while(is(at(0),'f')&&!at(0).sep&&at(0).w!=='to')i++
   const one=()=>{
     const t=at(0)
     if(is(t,'me')){i++;return {me:true}}
     if(is(t,'here')){i++;return {me:true}}
     if(is(t,'it')&&!(at(1)&&(entry(at(1),'noun')||entry(at(1),'kind')))){i++;return {it:true}}
     const before=out.length
     if(thing(true)&&out[before]?.c==='np'){const np=out.pop();return refOf(np)}
     while(out.length>before)out.pop()
     return null
   }
   let of=one()
   if(!of){
     // "to the left", "above": a side of where I am.
     if(['left','right','front','behind','above'].includes(rel)&&(dist!=null||rel!=='above')){push({c:'pp',rel,of:{me:true},...dist&&{dist}},start,i);return i-start}
     i=start;return 0
   }
   if(rel==='between'){
     if(is(at(0),'and')){i++;while(is(at(0),'f'))i++;const second=one();if(second)of=[of,second]}
   }
   push({c:'pp',rel,of,...dist!=null&&{dist},...rel2&&{rel2}},start,i)
   return i-start
 }
 while(i<T.length){
   const t=T[i]
   if(t.sep){push({c:'sep',sep:t.sep},i,i+1);i++;continue}
   if(street()||time()||weather())continue
   // "on the 85", "through a 135", "swap to a 35", "85 mm lens": a focal length.
   if(t.num!=null&&(t.unit==='mm'||!t.unit&&is(T[i+1],'u:lens'))&&t.num>=6&&t.num<=2400){const n=is(T[i+1],'u:lens')?2:1;push({c:'lens',lens:t.num},i,i+n);i+=n;continue}
   // "yaw 310", "pitch -30", "heading 90": where the camera points, in degrees.
   if(/^(yaw|heading|bearing|azimuth|pitch|elevation)$/.test(t.w)&&T[i+1]?.num!=null&&(!T[i+1].unit||T[i+1].unit==='deg')){push({c:'aim',[/pitch|elevation/.test(t.w)?'pitch':'yaw']:T[i+1].num},i,i+2);i+=2;continue}
   // "made of chocolate": a word that is no substance of the page is said, not painted.
   if(i>0&&is(T[i-1],'madeof')&&!entry(t,'matter')&&!t.g&&t.num==null&&!entry(t,'noun')&&!entry(t,'kind')){plan.unknown.push(t.was??t.w);push({c:'w',t:{...t,e:undefined,used:true}},i,i+1);i++;continue}
   if((is(t,'p:on','p:across','p:to')||t.w==='through'||t.w==='a'||t.w==='to')&&is(T[i+1],'f',undefined)&&T[i+2]?.num>=8&&!T[i+2].unit&&T[i+1]?.w&&/^(a|an|the)$/.test(T[i+1].w)&&(!T[i+3]||T[i+3].sep||is(T[i+3],'and','p:','u:lens'))&&[14,16,18,20,24,28,35,40,50,55,85,100,105,135,200,300,400,500,600].includes(T[i+2].num)){push({c:'lens',lens:T[i+2].num},i,i+3);i+=3;continue}
   if(is(t,'fire')){push({c:'fire'},i,i+1);i++;continue}
   {
     let b=i-1
     while(b>=0&&is(T[b],'f','neg')&&!T[b].sep)b--
     const begins=b<0||T[b].sep||is(T[b],'and'),next=T[i+1]
     if(is(t,'v:')&&t.e&&begins&&next&&!next.sep&&(is(next,'d:','it','that','all','their','n:')||next.num!=null||/^(a|an|the|my|some|me)$/.test(next.w)||entry(next,'noun')||entry(next,'colour')||is(t,'v:stand','v:go','v:look','v:turn','v:move')&&is(next,'p:'))&&!is(t,'p:')){push({c:'w',t:{...t,e:undefined}},i,i+1);i++;continue}
     // "take a picture", "shoot a video", "record a clip": what is taken is no thing.
     if(is(t,'v:photo','v:film')&&t.e){
       let j=i-1
       while(j>=0&&!T[j].sep&&!is(T[j],'v:get','v:film','v:photo','v:look','v:make'))j--
       if(j>=0&&!T[j].sep){push({c:'w',t:{...t,e:undefined}},i,i+1);i++;continue}
     }
   }
   if(where())continue
   if(is(t,'it')&&!(T[i+1]&&!T[i+1].sep&&(entry(T[i+1],'noun')||entry(T[i+1],'kind'))&&is(t,'that','their'))){
     const owner=T[i+1]?.w==="'s"
     push({c:'ref',of:{it:true}},i,i+1);i++
     if(owner)i++
     continue
   }
   if(thing()){
     // "the woman's umbrella": the thing before owns the thing after.
     if(T[i]?.w==="'s"){const owner=out.pop();i++;const before=out.length;if(thing()&&out[before].c==='np'){out[before].owner=refOf(owner);out[before].def=true}else out.push(owner)}
     continue
   }
   push({c:'w',t},i,i+1);i++
 }
 return out
}
// A thing that is pointed at: one that somebody made, or one that the map has.
function refOf(np){
 if(np.of)return np.of
 const ref=np.kind?{kind:np.kind}:np.what?{what:np.what}:{it:true}
 for(const key of ['all','colour','n','which','owner','matter'])if(np[key]!=null&&!(key==='matter'&&!np.def))ref[key]=np[key]
 return ref
}
const addOf=np=>{
 const act={do:'add',what:np.what}
 for(const key of ['count','colour','matter','size','high'])if(np[key]!=null)act[key]=np[key]
 return act
}

// What is the same when it is done twice. "undo, undo" is two steps back.
const once=new Set(['play','help','set','feature','open','follow','tell'])
// The plan of a sentence. memory: {acts} of the sentence before, for "bigger", "another one", "no, blue".
export function understand(text,lex,memory={}){
 const plan={text,acts:[],unknown:[],fixed:[],near:{}}
 if(!text?.trim())return plan
 const T=terms(text,lex,plan)
 if(!rule(T,text,lex,plan,memory)){
   const C=chunks(T,lex,plan,memory)
   const clauses=[[]]
   const strong=c=>c?.c==='w'&&/^(too|rather)$/.test(c.t.w)
   for(const [n,c] of C.entries()){
     const split=c.c==='sep'||c.c==='w'&&is(c.t,'and','with')&&c.t.w!=='with a'
     // "take the cars away its too loud": what is said about it begins anew.
     if(c.c==='w'&&/^(its|it is|that is)$/.test(c.t.w)&&strong(C[n+1])&&clauses.at(-1).length){clauses.push([c]);continue}
     if(split){clauses.push([]);if(c.c==='sep'&&c.sep==='?')clauses.at(-2).asked=true;if(c.c==='w'&&is(c.t,'with'))clauses.at(-1).withal=true;if(c.c==='w'&&is(c.t,'and'))clauses.at(-1).joined=true}
     else clauses.at(-1).push(c)
   }
   // "The table, he must be blue": the thing is named first and pointed at after the comma.
   for(const [k,clause] of clauses.entries()){
     const next=clauses[k+1]
     if(clause.length===1&&clause[0].c==='np'&&clause[0].def&&!clause.asked&&next?.[0]?.c==='ref'&&!next.joined&&!next.withal){next[0]=clause[0];clause.length=0}
   }
   // "Could it rain a little?" is a wish and not a question.
   // A greeting may come first: "Good evening. Would you take me to Venice?"
   const polite=text.split(/[.!?;,]+/).some(part=>/^\W*((ok|okay|hi|hello|hey|so|now|well|and|then|oh)\W+)?(could|can|would|may|might|shall|please|pls|kindly|let)\b/i.test(part))
   const state={verb:null,last:null,memory,plan,lex,text,T,polite,several:clauses.filter(clause=>clause.some(c=>c.c==='w'&&is(c.t,'q:'))).length>1}
   let before=[0,0]
   const talk=c=>c.c==='w'&&c.t.num==null&&(!c.t.g&&!c.t.e||is(c.t,'f','me'))
   // A remark says how it is, not what should be: "it is rather gloomy", "the light's too hard", "is very empty".
   const remark=clause=>{
     const very=clause[0]?.c==='w'&&clause[0].t.w==='is'&&clause[1]?.c==='w'&&clause[1].t.w==='very',at=very?1:clause.findIndex(strong)
     if(at<0||clause.length-at-1<1||clause.length-at-1>3)return false
     const head=clause.slice(0,at)
     return head.every(c=>c.c==='w'&&!is(c.t,'v:')||c.c==='np'||c.c==='ref')&&head.filter(c=>c.c!=='w'||!is(c.t,'f')).length<=1
   }
   const several=clauses.filter(clause=>clause.length).length>1
   for(const clause of clauses){
     if(!clause.length)continue
     const from=plan.acts.length
     if(several&&remark(clause)||from&&clause.length>1&&clause[0].c==='ref'&&clause.slice(1).every(talk)&&clause.some(c=>c.c==='w'&&!c.t.g&&!c.t.e)){
       (plan.aside??=[]).push(text.slice(clause[0].from,clause.at(-1).to));continue
     }
     // Talk beside the wish says nothing about the world: "..., I want to sketch", "..., just for fun".
     if(from&&clause.every(c=>c.c==='w'&&c.t.num==null&&(!c.t.g&&!c.t.e||is(c.t,'f')))&&/^(i want to|i would like to|i would love to|i wish to|i need to|i need|just|i think|i guess|i suppose|if|because)$/.test(clause[0].t.w)&&!clause.some(c=>/^(a|an|some|more|my|another)$/.test(c.t.w))){
       (plan.aside??=[]).push(text.slice(clause[0].from,clause.at(-1).to));continue
     }
     // A tree without its sort is a common one, once it is said that there should be one more.
     const tree=clause.asked||clause.some(c=>c.c==='w'&&is(c.t,'neg','q:'))?null:clause.find(c=>c.c==='np'&&c.kind==='tree'&&!c.def)
     if(tree&&lex.labels.has('tree:oak')&&(tree.count||clause.some(c=>c.c==='w'&&(is(c.t,'v:add','more')||/^a .* of$/.test(c.t.w)))||clause[0]===tree&&/^an? /i.test(text.slice(tree.from,tree.to)))){tree.what='tree:oak';delete tree.kind}
     // No more than the own words of a feature: "metro" leads down to it, "a metro" is a train to put here.
     // "Drop" is also how somebody says "put here", but what is dropped from the sky or a roof falls.
     const heard=clause.filter(c=>c.c!=='w'||!is(c.t,'f')),wish=heard.length?text.slice(heard[0].from,heard.at(-1).to).trim():''
     const falls=heard[0]?.t?.w==='drop'&&heard.some(c=>c.c==='pp'&&c.rel==='from'||c.c==='w'&&is(c.t,'birdseye'))
     const owner=!clause.asked&&lex.get(falls?'drop':wish.toLowerCase())?.find(e=>e.t==='feature'&&e.said)
     if(owner){plan.acts.push(state.last={do:'say',id:owner.id,wish});continue}
     read(clause,state)
     // "two chairs and a table near the water": the place that is said last holds for both.
     const made=plan.acts.slice(from),place=made[0]?.do==='add'&&made.length===1?made[0].where:null
     if(clause.joined&&place&&!place.of?.it&&!(Array.isArray(place.of)&&place.of.some(o=>o.it)))for(const act of plan.acts.slice(before[0],before[1]))if(act.do==='add'&&!act.where&&before[1]===from)act.where=structuredClone(place)
     before=[from,plan.acts.length]
   }
 }
 // Said twice, done once: "cut! freeze everything".
 plan.acts=plan.acts.filter((act,k)=>!k||!once.has(act.do)||JSON.stringify(act)!==JSON.stringify(plan.acts[k-1]))
 // "no people, no cars, just quiet": less of what was just set to a number says nothing new.
 plan.acts=plan.acts.filter((act,k)=>{
   if(act.do!=='set')return true
   const keys=Object.keys(act).filter(key=>key!=='do')
   return !(keys.length===1&&(act[keys[0]]==='more'||act[keys[0]]==='less')&&plan.acts.slice(0,k).some(a=>a.do==='set'&&typeof a[keys[0]]==='number'))
 })
 // "It disappears" is a taking away, said from the side of the thing.
 plan.acts=plan.acts.map(act=>act.do==='change'&&act.does==='gone'&&act.of?{do:'remove',of:act.of}:act)
 // "take all the cars away": what the map sends through the streets goes by its number.
 plan.acts=plan.acts.map(act=>act.do==='remove'&&act.of?.all&&(act.of.kind==='vehicle'||act.of.kind==='person')?{do:'set',[act.of.kind==='vehicle'?'traffic':'people']:0}:act)
 // "a ring of twelve chairs": how several stand.
 const lay=/\b(ring|circle)\b/i.test(text)?'ring':/\bgrid\b/i.test(text)?'grid':/\bscattered\b/i.test(text)?'scatter':null
 if(lay)for(const act of plan.acts)if(act.do==='add'&&act.count>1)act.layout=lay
 plan.unknown=[...new Set(plan.unknown)]
 for(const word of plan.unknown){
   // Names of the tables first ("drangon" is not "drag"); a small word only when one letter is wrong.
   let three=nearest(word,lex.names??[],3)
   if(!three.length)three=nearest(word,lex.vocabulary??[],3).filter(w=>distance(word,w,1)<=1)
   if(three.length)plan.near[word]=three
 }
 if(!plan.fixed.length)delete plan.fixed
 if(!Object.keys(plan.near).length)delete plan.near
 return plan
}

// "when I tap the cat, it runs away", "every 5 seconds add a ball", "at 7 pm turn the lamps on".
function rule(T,text,lex,plan,memory){
 let i=0
 while(is(T[i],'f','neg')||T[i]?.sep)i++
 const rest=from=>{
   let k=from
   while(T[k]?.sep||is(T[k],'f')&&/^(then|please|now|so)$/.test(T[k].w))k++
   return T[k]?text.slice(T[k].from).replace(/[\s.!]+$/,''):''
 }
 const head=to=>text.slice(T[i].from,T[to-1].to).replace(/[\s,.!]+$/,'').replace(/^\s*(please|then|and)\s+/i,'')
 const done=(when,of,then)=>{
   if(!then)return false
   const inner=understand(then,lex,{})
   plan.acts.push({do:'rule',when,...of&&{of},then})
   plan.unknown.push(...inner.unknown.filter(w=>!/^(it|they)$/.test(w)))
   return true
 }
 // "every ten seconds …" in front, or "… every ten seconds" behind.
 for(let k=i;k<T.length;k++){
   if(!is(T[k],'every')||T[k].w==='each'&&false)continue
   const n=T[k+1]
   const span=n?.sec!=null?n.sec:is(n,'u:s','u:min','u:h')?spans[fam(n,'u:')]:null
   if(span==null)continue
   const when='every '+span+' s'
   if(k===i)return done(when,null,rest(k+2))
   if(k+2>=T.length||T.slice(k+2).every(t=>t.sep||is(t,'f')))return done(when,null,head(k))
 }
 const t=T[i]
 // "at 9 pm, turn the lamps on" is a rule. "at 9 pm look north" is an hour and a look.
 let timed=false
 if(is(t,'p:at')&&T[i+1]&&(T[i+1].unit==='pm'||T[i+1].unit==='am'||T[i+1].clock!=null)){
   let k=i+2
   while(T[k]&&(T[k].sep===','||is(T[k],'u:am','u:pm')&&!is(T[k],'v:')))k++
   timed=is(T[k],'v:add','v:remove','v:turn','v:on','v:off','v:make','v:change','v:paint','v:set')
 }
 if(!is(t,'when')&&!timed)return false
 if(is(t,'when')&&t.w==='once'&&!is(T[i+1],'tap','near'))return false
 const C=chunks(T.slice(i+1),lex,{unknown:[],fixed:[]},memory)
 const offset=i+1,endOf=c=>offset+c.terms[1]
 // The condition: a tap, a nearness, or an hour.
 const first=C[0],second=C[1]
 if(first?.c==='w'&&is(first.t,'tap','near')&&(second?.c==='np'||second?.c==='ref'))return done(is(first.t,'tap')?'tap':'near',refOf(second),rest(endOf(second)))
 if(first?.c==='w'&&is(first.t,'tap','near')&&second?.c==='pp')return done(is(first.t,'tap')?'tap':'near',second.of,rest(endOf(second)))
 if(first?.c==='pp'&&first.rel==='near'&&T[i+1]?.w==='i'){return done('near',first.of,rest(endOf(first)))}
 let k=0
 while(C[k]?.c==='w'&&is(C[k].t,'strikes','f','it'))k++
 if(C[k]?.c==='ref')k++
 while(C[k]?.c==='w'&&is(C[k].t,'strikes','f'))k++
 if(C[k]?.c==='time'&&C[k].set.hour!=null)return done('hour '+C[k].set.hour,null,rest(endOf(C[k])))
 if(C[k]?.c==='time'&&C[k].set.sun)return done('sun '+C[k].set.sun,null,rest(endOf(C[k])))
 if(C[k]?.c==='w'&&C[k].t.num!=null&&C[k].t.num<=24&&k>0)return done('hour '+C[k].t.num,null,rest(endOf(C[k])))
 if(C[k]?.c==='weather')return done(C[k].set.weather,null,rest(endOf(C[k])))
 return false
}

// One clause: what is wanted, and of what.
function read(C,state){
 const {plan,memory}=state,acts=plan.acts
 const used=new Set()
 const W=k=>C[k]?.c==='w'?C[k].t:null
 const find=(test,from=0)=>{for(let k=from;k<C.length;k++)if(!used.has(k)&&test(C[k],k))return k;return -1}
 const take=(test,from=0)=>{const k=find(test,from);if(k<0)return null;used.add(k);return C[k]}
 const word=(...g)=>find(c=>c.c==='w'&&is(c.t,...g))
 const has=(...g)=>word(...g)>=0
 const takeWord=(...g)=>{const k=word(...g);if(k<0)return null;used.add(k);return C[k].t}
 const kind=c=>find(x=>x.c===c)
 const lastAdd=()=>[...acts].reverse().find(a=>a.do==='add')??[...memory.acts??[]].reverse().find(a=>a.do==='add')
 const before=()=>acts.at(-1)??(memory.acts??[]).at(-1)
 const push=act=>{acts.push(act);state.last=act;return act}
 // "right" is a small word and a side: a side is left for whoever turns.
 const fillers=()=>{for(const [k,c] of C.entries())if(c.c==='w'&&(is(c.t,'f','neg')&&!is(c.t,'d:')||c.t.w==="'s"))used.add(k)}
 const strange=()=>C.some((c,k)=>!used.has(k)&&c.c==='w'&&!c.t.g&&!c.t.e&&c.t.num==null&&!c.t.sep&&!c.t.used&&!plain.test(c.t.w))
 // What is left when a clause has been read is not understood. Small words do not count.
 const finish=()=>{
   fillers()
   for(const [k,c] of C.entries()){
     if(used.has(k))continue
     if(c.c==='w'){
       const t=c.t
       if(t.used||t.g&&!t.e&&!is(t,'v:','q:','does:')&&!is(t,'wind','storm','tap','near','view','fire','birdseye','wide','tele')||t.num!=null&&false)continue
       if(plain.test(t.w))continue
       if(t.num!=null)plan.unknown.push(t.raw||t.w)
       else plan.unknown.push(t.was??t.w)
     }else if(c.c==='np'&&c.what&&!c.def&&state.verb!=='tell'){push(addOf(c))}
     else if(c.c==='np'||c.c==='ref'||c.c==='pp'||c.c==='mod'||c.c==='lens'||c.c==='fire'){/* a second mention that changes nothing */}
   }
 }
 fillers()
 if(!C.some((c,k)=>!used.has(k)))return
 // A feature by its name with on or off, also where the name is a word of the grammar: "sky on", "turn off the people".
 if(C[0].terms&&C.at(-1).terms){
   const feat=t=>t.e?.find(e=>e.t==='feature')
   const span=state.T.slice(C[0].terms[0],C.at(-1).terms[1]).filter(t=>!t.sep&&(feat(t)||!is(t,'f')))
   const named=span.filter(feat),turn=span.filter(t=>!feat(t)&&is(t,'on','off','v:on','v:off'))
   if(span.length===2&&named.length===1&&turn.length===1){
     C.forEach((_,k)=>used.add(k))
     return push({do:'feature',id:feat(named[0]).id,on:is(turn[0],'on','v:on')})
   }
 }
 const neg=C.some(c=>c.c==='w'&&is(c.t,'neg'))
 const lead=C[find(()=>true)],after=C[C.indexOf(lead)+1]
 // "from the roof look straight down": the place comes first, the verb after it.
 const first=lead?.c==='pp'&&lead.rel==='from'&&after?.c==='w'&&is(after.t,'v:look','v:photo','v:film')?after:lead
 let v=first?.c==='w'?fam(first.t,'v:')??null:null
 const vt=v?first.t:null
 // A word with two verbs in it: "go on the bridge" is a way, "go on" alone lets the world run.
 if(v){const vs=first.t.gs.filter(g=>g.startsWith('v:'));if(vs.length>1&&C.some(c=>c.c==='np'||c.c==='pp'))v=vs[0].slice(2)}
 // "and the Eiffel Tower next to the river": a landmark has its "the" by name. With a place
 // and no word that changes it, it is one more to be made, not the one that is there.
 if((!v&&(state.verb==='add'||state.verb==null)||v==='add')&&C.some(c=>c.c==='pp')&&!C.some(c=>c.c==='mod'||c.c==='ref'))for(const c of C)if(c.c==='np'&&c.def&&!c.that&&!c.all&&/^landmark:/.test(c.what??''))c.def=false
 // "raise the camera to 30 feet": the camera of the page, not one from the catalogue.
 {
   const cam=find(c=>c.c==='np'&&/^thing:camera/.test(c.what??'')&&c.count==null&&!c.colour&&!c.matter),way=cam>=0&&!has('v:add')?word('more','less','d:up','d:down'):-1
   if(way>=0&&!C.some(c=>c.c==='mod'||c.c==='pp')){
     const up=is(C[way].t,'more','d:up'),high=C[cam].high,len=take(c=>c.c==='w'&&c.t.len!=null)
     used.add(cam);used.add(way);if(v)used.add(C.indexOf(first));takeWord('d:up','d:down');takeWord('p:to');takeWord('p:at')
     push({do:'move',lift:(up?1:-1)*(high??len?.t.len??2)});state.verb='move'
     return finish()
   }
 }
 // "take this away".
 if(v==='get'){const away=find(c=>c.c==='w'&&c.t.w==='away');if(away>=0){used.add(away);v='remove'}}
 // "not there, on the bridge", "not him, a waiter": what is wrong is said first, what is right after it.
 if(neg&&C.some(c=>c.c==='ref'||c.c==='pp')&&C.every(c=>c.c==='ref'||c.c==='pp'&&!c.of&&(c.rel==='there'||c.rel==='here')||c.c==='w'&&is(c.t,'neg','f','it'))){
   state.correct=C.some(c=>c.c==='ref')?'what':'where';return
 }
 // "roll camera, 12 seconds": how long belongs to the film before it.
 if(state.last?.do==='film'&&state.last.seconds==null&&C.length===1&&C[0].c==='w'&&C[0].t.sec!=null){state.last.seconds=C[0].t.sec;return}
 // "yaw 310 pitch 5": the camera by its numbers.
 const aims=C.filter(c=>c.c==='aim')
 if(aims.length&&(!v||['look','set','tilt','turn','make','change'].includes(v))){
   if(v)used.add(C.indexOf(first))
   const act={do:'look'}
   for(const c of aims){used.add(C.indexOf(c));if(c.pitch!=null)act.pitch=c.pitch;else act.yaw=((c.yaw%360)+360)%360}
   const lens=take(c=>c.c==='lens');if(lens)act.lens=lens.lens
   push(act);return finish()
 }
 const mods=()=>{
   const patch={}
   for(const [k,c] of C.entries()){
     if(used.has(k))continue
     if(c.c==='mod'){for(const key of ['colour','matter','size','high'])if(c[key]!=null)patch[key]=c[key];if(c.loose)patch.loose=true;used.add(k)}
     if(c.c==='w'&&!c.t.sep){
       const t=c.t,colour=entry(t,'colour'),matter=entry(t,'matter')
       if(matter&&!(colour&&patch.matter)){patch.matter=matter.matter;used.add(k)}
       else if(colour){patch.colour=colour.colour;used.add(k)}
       else if(is(t,'a:x','a:x3','a:/')){patch.size=is(t,'a:x')&&!is(t,'a:x3')?2:is(t,'a:x3')?3:.5;used.add(k);const big=word('big','tall');if(big>=0)used.add(big)}
       else if(is(t,'a:')){patch.size=+fam(t,'a:');patch.size=patch.size>1?(/er$|bit|slightly|touch/.test(t.w)?1.5:patch.size):(/er$|bit|slightly/.test(t.w)?.67:patch.size);patch.loose=true;used.add(k)}
       else if(t.num!=null&&(t.unit==='x'||t.unit==='pct')){patch.size=t.unit==='x'?t.num:t.num/100;delete patch.loose;used.add(k);const big=word('big','tall','a:');if(big>=0)used.add(big)}
       else if(t.len!=null&&C[k-1]?.c==='w'&&is(C[k-1].t,'p:at')){used.add(k)}
       else if(t.len!=null&&!patch.high){patch.high=t.len;used.add(k);const tall=word('tall');if(tall>=0)used.add(tall)}
       else if(t.unit==='deg'){patch.turn=t.num*(has('d:left')?-1:1);used.add(k);for(const d of ['d:left','d:right'])takeWord(d)}
     }
   }
   // "way bigger, like 3 times": the number is what counts.
   if(patch.size!=null&&!patch.loose)for(const [k,c] of C.entries())if(c.c==='w'&&is(c.t,'a:','big'))used.add(k)
   return patch
 }
 const place=()=>{const c=take(c=>c.c==='pp'&&c.rel!=='from'&&c.rel!=='to')??take(c=>c.c==='pp'&&c.rel==='to');if(!c)return null;const {rel,of,dist}=c;return {rel:rel==='to'?'at':rel,...of&&{of},...dist!=null&&{dist}}}
 const does=()=>{const t=takeWord('does:');return t?fam(t,'does:'):null}
 const refChunk=()=>take(c=>c.c==='ref'||c.c==='np'&&(c.def||c.kind||c.one))
 const seconds=()=>{const k=find(c=>c.c==='w'&&c.t.sec!=null);if(k<0){const n=find(c=>c.c==='w'&&c.t.num!=null&&!c.t.unit);if(n<0)return null;used.add(n);return C[n].t.num}used.add(k);return C[k].t.sec}

 // A feature that has words of its own hears the whole wish.
 const own=C.find((c,k)=>!used.has(k)&&c.c==='w'&&c.t.e?.some(e=>e.t==='feature'&&e.said))
 if(own&&(!v||first===own||['get','go','stand','move','show','look'].includes(v))&&!C.some(c=>c.c==='time'||c.c==='weather')){
   const from=C[find(()=>true)].from,to=C.at(-1).to
   push({do:'say',id:own.t.e.find(e=>e.t==='feature'&&e.said).id,wish:state.text.slice(from,to).trim()})
   return
 }
 // Questions.
 const q=find(c=>c.c==='w'&&is(c.t,'q:'))
 if(q>=0&&(q<=find(()=>true)+1||C.asked)||C.asked&&!state.polite&&!v&&!C.some(c=>c.c==='time'&&c.set.month!=null)&&C.some(c=>c.c==='np'||c.c==='ref'||c.c==='time'||c.c==='weather'||c.c==='pp')){
   // "what is the height of that": the word that says most is the question.
   const t=W(q)??{},sharp=C.find(c=>c.c==='w'&&is(c.t,'q:')&&!is(c.t,'q:what','q:is','q:how')),kindOf=sharp?fam(sharp.t,'q:'):fam(t,'q:')
   used.add(q)
   if(has('v:help')||/what can|how does this/.test(state.text.toLowerCase())&&!has('q:tall')){C.forEach((_,k)=>used.add(k));return push({do:'help'})}
   const when=take(c=>c.c==='time'&&(c.set.year!=null||c.set.ago!=null))
   const builtAt=word('built')
   let about=null
   // Two questions in one breath: each is read from its own words.
   const span=C.length&&C.every(c=>c.terms)?state.T.slice(Math.min(...C.map(c=>c.terms[0])),Math.max(...C.map(c=>c.terms[1]))):state.T
   const lower=' '+(state.several?span:state.T).map(t=>t.w).join(' ')+' '
   if(when||/ (stood|was|were|used to be|look like|looked like|did .* look) .*(here|this|site|place|before)/.test(lower)&&/ (ago|before|in the past|back then|\d{4}|used to|stood|was here|were here)/.test(lower))about='before'
   else if(kindOf==='tall'||has('tall')&&/\b(tall|high|height)\b/.test(lower))about='height'
   else if(kindOf==='big')about='size'
   else if(kindOf==='far'||/ (distance|far) /.test(lower))about='far'
   else if(kindOf==='old'||kindOf==='when'&&builtAt>=0||/ (how old|what year|age) /.test(lower))about='age'
   else if(has('madeof')||/ made of | clad | material| (from|of) what .*made | what .* made (of|from|out of) /.test(lower))about='matter'
   else if(kindOf==='who'||/ (name|called) /.test(lower)&&/ (her|his|she|he|man|woman|lady|person|guy|girl|boy|their) /.test(lower))about='who'
   else if(kindOf==='many')about='count'
   else if(has('weather')||C.some(c=>c.c==='weather')||/ (raining|snowing|rain|snow|cold|warm|hot|temperature|degrees|foggy|windy) /.test(lower)&&kindOf!=='what')about='weather'
   else if(has('time','date')&&!C.some(c=>c.c==='np')||/ what (time|day|date|hour|month|year|season) /.test(lower)||kindOf==='when')about='time'
   else if(kindOf==='where')about='where'
   else if(/ (doing|going|headed|heading|up to) /.test(lower)&&/ (she|he|they|her|him|man|woman|lady|person) /.test(lower))about='who'
   else if(/ what (street|road|city|town|country|place|square|district|neighbourhood|neighborhood) (is|am|are) /.test(lower)||/ where (am|are) (i|we) /.test(lower))about='where'
   else about='what'
   for(const g of ['madeof','built','tall','weather','time','date','big','here','there','me','v:look','view'])while(takeWord(g));
   for(const [k,c] of C.entries())if(c.c==='time'||c.c==='weather'||c.c==='pp'&&(c.rel==='here'||c.rel==='there'||c.of?.me)||c.c==='w'&&(is(c.t,'q:')||is(c.t,'it','d:','p:','later','earlier','u:','built','does:','v:get','v:go','v:stand')))if(!(c.c==='w'&&is(c.t,'it')))used.add(k)
   const act={do:'tell',about}
   if(about==='before'){if(when)Object.assign(act,when.set);const on=C.find(c=>c.c==='pp'&&c.of?.kind);if(on)act.of=on.of;C.forEach((c,k)=>{if(c.c!=='w'||!c.t.e)used.add(k)});for(const [k,c] of C.entries())if(c.c==='w'&&(c.t.num==null))used.add(k)}
   else{
     const r=take(c=>c.c==='np')??take(c=>c.c==='ref')??take(c=>c.c==='pp'&&c.of&&!c.of.me&&!['here','there'].includes(c.rel))
     if(r&&!(about==='where'&&/ where (am|are) (i|we) /.test(lower)))act.of=r.c==='pp'?r.of:refOf(r)
     else if(['what','height','size','matter','who','age','far'].includes(about)&&!/ where (am|are) | (am i|are we) (on|in|at|standing) /.test(lower)&&about!=='where')act.of={it:true}
     if(['time','weather'].includes(about)||about==='where'&&!r)delete act.of
     for(const [k,c] of C.entries())if(c.c==='ref'||c.c==='w'&&is(c.t,'it'))used.add(k)
     // "how far is the lighthouse?": a thing that nobody knows has no answer.
     if(!r&&strange()&&['what','height','size','matter','age','far','who'].includes(about)){state.verb='tell';return finish()}
   }
   push(act);state.verb='tell'
   return finish()
 }
 if(v==='help'&&C.length<=3){C.forEach((_,k)=>used.add(k));return push({do:'help'})}
 // Undo, play, pause, photo, film.
 // "oops, undo that" is one step back: the sigh and the wish are the same.
 if(v==='undo'||v==='redo'){used.add(C.indexOf(first));for(const k of [word('it')])if(k>=0)used.add(k);for(const [k,c] of C.entries())if(c.c==='ref'||c.c==='w'&&is(c.t,'v:undo','v:redo'))used.add(k);push({do:v});state.verb=v;return finish()}
 if(v==='again'){used.add(C.indexOf(first));const copies=[];for(const a of memory.acts??[])if(['add','set','look','move','change'].includes(a.do))copies.push(push(structuredClone(a)));if(!memory.acts?.length)plan.unknown.push(vt.w)
   // "same again in travertine": what is said after it is new about the copy.
   for(const [k,c] of C.entries())if(c.c==='mod'&&copies.some(a=>a.do==='add')){used.add(k);takeWord('p:in');for(const a of copies)if(a.do==='add')for(const key of ['colour','matter','size','high','count'])if(c[key]!=null)a[key]=c[key]}
   return finish()}
 const photoAt=find(c=>c.c==='w'&&(is(c.t,'v:photo')||is(c.t,'v:get')&&C.some(x=>x.c==='w'&&is(x.t,'v:photo'))))
 const filmAt=word('v:film')
 if(filmAt>=0&&(v==='film'||v==='add'||v==='make'||v==='get'||!v&&first.c==='w'&&first.t.num!=null||C.some(c=>c.c==='w'&&c.t.sec!=null))&&!(v==='add'&&C.some(c=>c.c==='np'))){
   while(takeWord('v:film'));while(takeWord('v:get','v:add','v:make','me'));
   const s=seconds();push({do:'film',...s!=null&&{seconds:s}});state.verb='film'
   for(const [k,c] of C.entries())if(c.c==='w'&&is(c.t,'u:','tall'))used.add(k)
   return finish()
 }
 if(photoAt>=0&&(v==='photo'||v==='get'||v==='look'&&has('v:photo')||!v)&&!(v==='look'&&!has('v:photo'))){
   while(takeWord('v:photo'));while(takeWord('v:get','it','view'));
   const of=take(c=>c.c==='np')??take(c=>c.c==='pp'&&c.rel!=='from'&&c.of)
   if(of)push({do:'look',at:of.c==='pp'?of.of:refOf(of)})
   push({do:'photo'});state.verb='photo'
   return finish()
 }
 if(v==='pause'||v==='play'||v==='stop'){
   const w=C.find(c=>c.c==='weather'),following=has('v:follow')
   if(following){C.forEach((_,k)=>used.add(k));return push({do:'follow',stop:true})}
   if(w){used.add(C.indexOf(first));used.add(C.indexOf(w));push({do:'set',weather:'off'});return finish()}
   if(!(v==='play'&&C.some(c=>c.c==='np'))&&!(vt.w==='cut'&&C.length>1&&C.some(c=>c.c==='np'))){
     used.add(C.indexOf(first));takeWord('everything','time','all');for(const [k,c] of C.entries())if(c.c==='ref'||c.c==='mod'&&c.all)used.add(k)
     push({do:'play',on:v==='play'});return finish()
   }
 }
 // Follow.
 if(v==='follow'){
   used.add(C.indexOf(first))
   const r=refChunk()??take(c=>c.c==='np')??take(c=>c.c==='pp')
   if(!r&&strange()){state.verb='follow';return finish()}
   push({do:'follow',of:r?(r.c==='pp'?r.of:refOf(r)):{it:true}});state.verb='follow'
   return finish()
 }
 // A feature by its name: "sound", "sound on", "turn off the sound".
 const feature=find(c=>c.c==='w'&&c.t.e?.some(e=>e.t==='feature')&&!entry(c.t,'weather')&&!(is(c.t,'v:')&&C.length>1&&!has('on','off','v:on','v:off'))&&!(entry(c.t,'noun')&&C.length>1&&!has('on','off','v:on','v:off')))
 if(feature>=0&&(C.length<=2||has('on','off','v:on','v:off')||v==='on'||v==='off')&&!C.some(c=>c.c==='np'&&!c.def||c.c==='weather'||c.c==='time'||c.c==='street')){
   const f=C[feature].t.e.find(e=>e.t==='feature')
   const off=has('off','v:off','v:stop','v:pause')||neg
   C.forEach((c,k)=>{if(c.c==='w'&&(is(c.t,'on','off','v:on','v:off','v:stop','v:pause','p:on','v:make','v:set','v:play','v:turn','v:change','v:get','v:show','v:add','it')||k===feature))used.add(k)})
   push({do:'feature',id:f.id,on:!off})
   return finish()
 }
 // "stop the rain", "no rain": weather and times and the life of the street.
 const sets=C.filter(c=>c.c==='time'||c.c==='weather'||c.c==='street')
 // A famous building by its name, with or without "the", is a place to go to. "An Eiffel Tower" is one to put here.
 const goal=np=>{
   const id=/^landmark:(.+)/.exec(np.what??'')?.[1]
   return id&&state.lex.places.has(id)&&(!v||v==='go'||v==='show')&&!np.count&&!np.plural&&!np.colour&&!np.matter&&!C.some(c=>c.c==='pp'||c.c==='mod'||c.c==='ref')&&!/^(an?|some|one|my|another)$/.test(state.T[np.terms[0]]?.w)?id:null
 }
 const openPlace=()=>{
   const own=find(c=>c.c==='np'&&goal(c))
   if(own>=0){used.add(own);push({do:'open',place:goal(C[own])});return true}
   const k=find(c=>c.c==='w'&&entry(c.t,'place')&&(strong.has(entry(c.t,'place').place)||c.t.n>1||C.length===1||['go','show'].includes(v)&&!entry(c.t,'noun')||['go'].includes(v)||sets.length&&c===lead&&!entry(c.t,'noun')&&!entry(c.t,'kind')))
   if(k<0)return false
   used.add(k);push({do:'open',place:entry(C[k].t,'place').place});return true
 }
 // The camera: where it looks.
 // how: 'verb' takes a thing to look at only where a word says look ("go to the roof of that
 // building" looks at nothing); 'far' does not take the ground, the street or the water, which
 // are where something is and not what one looks at ("mist over the water").
 const look=how=>{
   const act={do:'look'}
   const sight=c=>how==='none'?false:how==='verb'?has('v:look'):how==='far'?has('v:look')||!['ground','street','water','sky'].includes((c.c==='pp'?c.of:c)?.kind):true
   const dir=takeWord('d:'),deg=take(c=>c.c==='w'&&c.t.unit==='deg')??(dir&&!has('u:')?take(c=>c.c==='w'&&c.t.num!=null&&!c.t.unit&&c.t.num<=360):null)
   const lens=take(c=>c.c==='lens')
   const from=take(c=>c.c==='pp'&&c.rel==='from')??(has('birdseye')?{of:{it:true},rel:'above',bird:true}:null)
   // "turn camera to left": the camera that turns is the one that looks, not a thing to look at.
   if(v==='turn'||v==='tilt')take(c=>c.c==='np'&&/^thing:camera/.test(c.what??'')&&c.count==null)
   const at=take(c=>c.c==='pp'&&['at','on','to','in','near','across','above','under'].includes(c.rel)&&c.of&&sight(c))??take(c=>(c.c==='np'||c.c==='ref')&&sight(c))
   if(dir){
     const d=fam(dir,'d:'),n=deg?.t.num
     if(d in compass)act.yaw=compass[d]
     else if(d==='left'||d==='right')act.pan=(d==='left'?-1:1)*(n??45)
     else if(d==='up'||d==='down'){if(/straight/.test(dir.w)&&n==null)act.pitch=d==='up'?90:-90;else act.tilt=(d==='up'?1:-1)*(n??30)}
     else if(d==='round'||d==='back')act.pan=n??180
     else if(d==='fwd'&&n==null&&!from&&!at&&!lens)act.pitch=0
   }else if(deg&&(v==='turn'||v==='tilt'))act[v==='tilt'?'tilt':'pan']=deg.t.num
   if(lens)act.lens=lens.lens
   if(at)act.at=at.c==='pp'?at.of:refOf(at)
   // "look up at the tower": the tower says where to look.
   if(at&&!deg)delete act.tilt
   if(from){
     const r=from.of
     act.from=from.bird?{rel:'above',of:act.at??{it:true}}:{rel:r?.kind==='roof'||r?.kind==='bridge'||r?.kind==='square'||r?.kind==='street'||r?.kind==='ground'?'on':r?.kind==='water'||r?.kind==='shop'?'at':'at',of:r}
     if(from.rel2)act.from.rel=from.rel2
     takeWord('birdseye')
   }
   takeWord('view');takeWord('me')
   return Object.keys(act).length>1?act:null
 }
 const zoomed=()=>{
   const t=takeWord('v:zoom')??takeWord('wider','tighter','wide','tele')
   if(!t)return null
   const x=take(c=>c.c==='w'&&(c.t.unit==='x'||c.t.unit==='pct'||c.t.num!=null&&!c.t.unit&&c.t.num<=50))
   const out=/out|wider|looser/.test(t.w)||has('d:back')
   takeWord('d:fwd');takeWord('d:back');takeWord('p:in');takeWord('p:on')
   if(is(t,'wide'))return {do:'look',lens:24}
   if(is(t,'tele'))return {do:'look',lens:200}
   const at=take(c=>c.c==='pp'&&c.of)??take(c=>c.c==='np'||c.c==='ref')
   const factor=x?(x.t.unit==='pct'?x.t.num/100:x.t.num):/touch|bit/.test(t.w)?1.25:is(t,'wider','tighter')?1.4:2
   return {do:'look',zoom:+(out?1/factor:factor).toFixed(4),...at&&{at:at.c==='pp'?at.of:refOf(at)}}
 }
 // The camera: where it stands.
 const travel=()=>{
   const dir=takeWord('d:'),len=take(c=>c.c==='w'&&c.t.len!=null)??(dir?take(c=>c.c==='w'&&c.t.num!=null&&!c.t.unit):null)
   if(!dir&&!len)return null
   const d=fam(dir,'d:')??'fwd',n=len?(len.t.len??len.t.num):d==='up'||d==='down'?5:2
   takeWord('p:in');takeWord('p:from')
   if(d==='up'||d==='down')return {do:'move',lift:d==='up'?n:-n}
   if(d==='left'||d==='right')return {do:'move',truck:d==='left'?-n:n}
   if(d==='fwd'||d==='back')return {do:'move',dolly:d==='fwd'?n:-n}
   return null
 }
 const round=x=>+x.toFixed(4)

 if(v==='zoom'||!v&&has('wider','tighter','wide','tele')&&!C.some(c=>c.c==='np')){const z=zoomed();if(z){push(z);return finish()}}
 if(v==='look'||v==='turn'&&!C.some(c=>c.c==='ref'||c.c==='np'&&c.def&&!c.kind)&&!C.some(c=>c.c==='mod'||c.c==='w'&&(entry(c.t,'colour')||entry(c.t,'matter')&&!entry(c.t,'place')))||v==='tilt'){
   used.add(C.indexOf(first))
   if(v==='turn'&&has('on','off')){/* "turn the lamps on" is no camera move */}
   else{
     if(openPlace()){state.verb='open'}
     const act=look()
     if(act){push(act);for(const c of sets){used.add(C.indexOf(c));push({do:'set',...c.set})}takeWord('u:');return finish()}
     if(state.verb==='open'){for(const c of sets){used.add(C.indexOf(c));push({do:'set',...c.set})}return finish()}
     used.delete(C.indexOf(first))
   }
 }
 // Go: to a place of the atlas, to any place on Earth, or to a spot of this street.
 // "Can we see Reykjavik in winter?": a "see" that found nothing to look at wants to be shown.
 if(v==='go'||v==='show'||v==='stand'||v==='look'&&is(vt,'v:show')){
   used.add(C.indexOf(first))
   if(openPlace()){state.verb='open'}
   else{
     const to=v!=='show'?take(c=>c.c==='pp'&&c.of&&c.rel!=='from'):null
     const thing=!to?take(c=>c.c==='np'&&(c.def||c.kind||v==='go'||v==='stand')):null
     if(to)push({do:'move',to:{rel:to.rel==='to'?'at':to.rel,of:to.of}})
     else if(thing&&v==='show'&&thing.what&&!thing.def)push(addOf(thing))
     else if(thing&&v==='show')push({do:'look',at:refOf(thing)})
     else if(thing)push({do:'move',to:{rel:v==='stand'?'on':thing.kind==='shop'||thing.kind==='building'?'in':'at',of:refOf(thing)}})
     else{
       const moved=v!=='show'?travel():null
       if(moved)push(moved)
       else{
         // A name that no table has: a place somewhere on Earth.
         const name=[]
         for(const [k,c] of C.entries()){
           if(used.has(k)||c.c!=='w')continue
           const t=c.t
           if(!t.g&&!t.e&&t.num==null||t.was){name.push(t.was?state.text.slice(t.from,t.to):t.raw);used.add(k)}
           else if(name.length)break
         }
         if(name.length)push({do:'go',name:name.join(' ')})
         else if(v==='stand'||v==='go'&&vt.w==='go on'){used.delete(C.indexOf(first))}
       }
     }
   }
   // "see this two hours later" shows the same at another hour; "stand on the roof of that building" looks nowhere.
   const act=look(v==='show'?(sets.length?'none':undefined):'verb')
   if(act)push(act)
   for(const c of sets){used.add(C.indexOf(c));push({do:'set',...c.set})}
   state.verb=state.verb??'go'
   if(used.has(C.indexOf(first)))return finish()
 }
 // The camera moves: "go forward 10 m", "crane up 12 metres", "back up", "push in 5".
 if((v==='move'||v==='go'||v==='turn'&&false)&&!C.some(c=>c.c==='ref'||c.c==='np')||!v&&first.c==='w'&&is(first.t,'d:')&&C.some(c=>c.c==='w'&&c.t.len!=null)){
   if(v)used.add(C.indexOf(first))
   const moved=travel()
   if(moved){push(moved);const act=look();if(act)push(act);return finish()}
   if(v)used.delete(C.indexOf(first))
 }
 // Remove.
 if(v==='remove'||neg&&has('v:remove')){
   used.add(C.indexOf(first));takeWord('v:remove')
   let any=false
   for(const c of sets.filter(c=>c.c==='street'||c.c==='weather')){used.add(C.indexOf(c));push({do:'set',...c.set,...c.c==='weather'&&{weather:'off'}});any=true}
   for(let r;r=take(c=>c.c==='ref'||c.c==='np'||c.c==='mod'&&c.all);){
     const of=r.c==='mod'?{it:true}:refOf(r)
     if(r.c==='np'&&(r.plural||r.all)&&!r.n)of.all=true
     push({do:'remove',of});any=true
   }
   if(has('everything')){takeWord('everything');push({do:'remove',of:{all:true}});any=true}
   if(!any&&!C.some((c,k)=>!used.has(k)&&c.c==='w'&&!c.t.g))push({do:'remove',of:{it:true}})
   state.verb='remove'
   return finish()
 }
 // "100mm macro on the tulips", "swap to a 35": a lens, and what it looks at.
 if(kind('lens')>=0&&!C.some(c=>c.c==='np'&&c.what&&!c.def)&&(!v||['change','get','set','add','make'].includes(v))&&!sets.length){
   if(v)used.add(C.indexOf(first))
   const act=look()
   if(act){push(act);for(const g of ['v:change','v:get','p:on','p:to','p:in','with'])while(takeWord(g));return finish()}
   if(v)used.delete(C.indexOf(first))
 }
 // "set that taxi on fire": a fire where the thing is.
 const fire=kind('fire')
 if(fire>=0){
   used.add(fire);if(v)used.add(C.indexOf(first))
   const r=refChunk()??take(c=>c.c==='np')
   push({do:'add',what:'fire',...r&&{where:{rel:'on',of:refOf(r)}}})
   return finish()
 }
 // Change what is there: "make it red", "make her umbrella red", "move it onto the roof", "rotate it 45 degrees".
 const pointed=find(c=>c.c==='ref'||c.c==='np'&&(c.def||c.one&&!c.another)&&!(c.kind&&!['make','paint','change','turn','move','set'].includes(v)&&!C.some(x=>x.c==='mod'||x.c==='w'&&(entry(x.t,'colour')||entry(x.t,'matter')))))
 const changing=['make','paint','change','turn','move','set','add','get','into','size'].includes(v)
 if(pointed>=0&&(changing||!v)&&!sets.length||v&&['change','paint','size'].includes(v)&&!C.some(c=>c.c==='np'&&!c.def)&&!sets.length||v==='into'&&!sets.length){
   const save=new Set(used)
   if(v)used.add(C.indexOf(first))
   const target=pointed>=0?C[pointed]:null
   if(target)used.add(pointed)
   const act={do:'change',of:target?refOf(target):{it:true}}
   if(target?.c==='np'&&(target.plural&&!target.n||target.all))act.of.all=true
   if(target?.one)act.of={it:true,...target.which&&{which:target.which}}
   const into=take(c=>c.c==='np'&&c.what&&!c.def)
   if(into){act.what=into.what;for(const key of ['colour','matter','size','high'])if(into[key]!=null)act[key]=into[key]}
   const patch=mods();state.loose=!!patch.loose;delete patch.loose
   // "make it a little bit warmer": how much, of a word that nobody knows, is no size.
   if(state.loose&&patch.size!=null&&strange())delete patch.size
   Object.assign(act,patch)
   // "scale it by 3", "shrink it".
   if(v==='size'&&act.size==null){
     const n=take(c=>c.c==='w'&&c.t.num!=null&&!c.t.unit&&c.t.num>0),down=/shrink|down/.test(vt.w)
     act.size=n?(down?+(1/n.t.num).toFixed(4):n.t.num):down?.67:1.5
   }
   const d=does();if(d)act.does=d
   // "have him walk to the bridge": where he walks to.
   if(d&&!C.some((c,k)=>!used.has(k)&&c.c==='pp')){const goal=take(c=>c.c==='np'&&(c.kind||c.def));if(goal)act.where={rel:'at',of:refOf(goal)}}
   const dir=v==='move'?takeWord('d:'):null
   if(dir&&act.high!=null){act.where={rel:{left:'left',right:'right',fwd:'front',back:'behind',up:'above',down:'under'}[fam(dir,'d:')]??'near',of:{...act.of},dist:act.high};delete act.high}
   const to=place();if(to&&!act.where)act.where=to
   for(const g of ['p:to','p:in','p:from','p:near','madeof','v:make','v:change','v:turn','v:get','v:paint','v:go','u:','d:','tall','big','view','it','v:look'])while(takeWord(g));
   if(Object.keys(act).length>2){push(act);state.verb='change';return finish()}
   if(v==='change'||v==='paint'){plan.unknown.push(...C.filter((c,k)=>!used.has(k)&&c.c==='w'&&!c.t.g).map(c=>c.t.w));if(!plan.unknown.length)plan.unknown.push(vt.w);C.forEach((_,k)=>used.add(k));return}
   used.clear();for(const k of save)used.add(k)
 }
 // What is set: an hour, a weather, the life of the street. "make it snow", "8 pm no cars".
 if(sets.length&&(!v||['make','set','add','get','stop','change','on','off','go','show'].includes(v))&&!C.some(c=>c.c==='np'&&c.what&&!c.def&&v!=='make')){
   if(v)used.add(C.indexOf(first))
   // "Kyoto in the snow": a name that no table has, before an hour or a weather, is a place on Earth.
   if(!openPlace()&&(!v||v==='go'||v==='show')&&state.last?.do!=='set'){
     const name=[]
     for(const [k,c] of C.entries()){
       if(used.has(k))continue
       if(c.c==='w'&&!c.t.g&&!c.t.e&&c.t.num==null&&!plain.test(c.t.w)&&!/^(a|an|some|the|my|no)$/.test(state.T[c.terms[0]-1]?.w)){name.push(c.t.raw);used.add(k)}
       else break
     }
     if(name.length)push({do:'go',name:name.join(' ')})
   }
   // "turn off the rain": the weather that is named ends.
   const ends=v==='off'||has('off')
   for(const c of sets){used.add(C.indexOf(c));push({do:'set',...c.set,...ends&&c.c==='weather'&&{weather:'off',amount:undefined}})}
   for(const g of ['it','time','date','weather','wind','p:in','p:at','p:to','p:on','view','off'])while(takeWord(g));
   for(const [k,c] of C.entries())if(c.c==='ref')used.add(k)
   const lens=take(c=>c.c==='lens');if(lens)push({do:'look',lens:lens.lens})
   const act=look('far');if(act)push(act)
   state.verb='set'
   return finish()
 }
 if(v==='set'&&has('time')){
   const n=take(c=>c.c==='w'&&c.t.num!=null&&c.t.num<=24&&!c.t.unit)
   if(n){used.add(C.indexOf(first));takeWord('time');push({do:'set',hour:n.t.num});return finish()}
 }
 // Add: "a chair", "ten elephants on the bridge", "put a red oak table here".
 const things=C.filter((c,k)=>!used.has(k)&&c.c==='np'&&c.what&&(!c.def||v==='add'))
 if(things.length&&(!v||['add','make','get','show','set','move','go','stand','look','again'].includes(v)||C.withal)){
   // "rack focus": a bare noun before a word that nobody knows is half of something else.
   const next=C[C.indexOf(lead)+1]
   if(!v&&things.length===1&&things[0]===lead&&!lead.count&&!lead.plural&&next?.c==='w'&&!next.t.g&&!next.t.e&&next.t.num==null&&!plain.test(next.t.w)&&!/^(a|an|some|the|one|my)$/.test(state.T[lead.terms[0]]?.w)){
     plan.unknown.push(state.text.slice(lead.from,next.t.to).toLowerCase());C.forEach((_,k)=>used.add(k));return
   }
   if(v)used.add(C.indexOf(first))
   const patch=mods(),to=place()??(takeWord('birdseye')?{rel:'above',of:{me:true}}:null),d=does()
   // "a woman with an umbrella walks across the street": she walks, the umbrella is with her.
   const owner=C.withal&&state.last?.do==='add'&&state.verb==='add'?state.last:null
   for(const np of things){
     used.add(C.indexOf(np))
     const act={...addOf(np)}
     for(const key of ['colour','matter','size','high'])if(act[key]==null&&patch[key]!=null)act[key]=patch[key]
     if(d&&!owner)act.does=d
     if(to&&np===things.at(-1)&&!owner&&!(C.withal&&to.of?.it))act.where=to
     // "not him, a waiter": the one that was meant becomes this.
     if(state.correct==='what'&&!v&&things.length===1){const {do:_,count,...rest}=act;push({do:'change',of:{it:true},...rest});state.correct=null;continue}
     if(things.length===1&&Object.keys(act).length===2&&goal(np)){push({do:'open',place:goal(np)});continue}
     push(act)
   }
   if(owner){if(d&&!owner.does)owner.does=d;if(to&&!owner.where)owner.where=to}
   // "… in the rain": what is set in the same breath is set as well.
   for(const c of sets){used.add(C.indexOf(c));push({do:'set',...c.set})}
   // "three benches near the tree and two by the door": a second place is a second lot, not read yet.
   for(const g of ['p:to','madeof','tall','big','me','view','v:get'])while(takeWord(g));
   state.verb='add'
   return finish()
 }
 // "another one", "one more", "more": the same again.
 const again=find(c=>c.c==='mod'&&c.another||c.c==='np'&&c.one&&c.another||c.c==='w'&&(is(c.t,'other')&&c.t.w==='another'||is(c.t,'more')))
 if(again>=0&&!sets.length){
   const last=lastAdd(),w=C[again]
   const numberAt=find(c=>c.c==='w'&&c.t.num!=null&&!c.t.unit)
   if(last&&!(w.c==='w'&&is(w.t,'more')&&before()?.do!=='add')){
     used.add(again);takeWord('one');for(const [k,c] of C.entries())if(c.c==='np'&&c.one||c.c==='mod'&&c.another)used.add(k)
     const act={do:'add',what:last.what}
     for(const key of ['colour','matter','size','high'])if(last[key]!=null)act[key]=last[key]
     if(numberAt>=0){act.count=C[numberAt].t.num;used.add(numberAt)}else if(w.count)act.count=w.count
     const to=place();if(to)act.where=to
     push(act);return finish()
   }
   const prev=before()
   if(w.c==='w'&&is(w.t,'more')&&prev?.do==='set'){used.add(again);const key=prev.weather?'amount':Object.keys(prev).find(k=>['people','traffic','wind'].includes(k));if(key){push({do:'set',...prev.weather&&{weather:prev.weather},[key]:'more'});return finish()}}
   if(w.c==='w'&&is(w.t,'more')&&prev?.do==='change'&&prev.size){used.add(again);push({...prev});return finish()}
   if(w.c==='w'&&is(w.t,'more')&&prev?.do==='look'&&(prev.zoom||prev.pan||prev.tilt)){used.add(again);push({...prev});return finish()}
   if(w.c==='w'&&is(w.t,'more')&&prev?.do==='move'){used.add(again);push({...prev});return finish()}
 }
 // Only what describes: "bigger", "no, blue", "not there, on the roof", "oak", "3 times".
 {
   const save=new Set(used),odd=strange()
   if(v&&['make','set','get','change','add','move','turn','paint'].includes(v))used.add(C.indexOf(first))
   const which=take(c=>c.c==='mod'&&c.which)
   const patch=mods(),to=place(),loose=patch.loose;delete patch.loose
   if(loose&&odd&&patch.size!=null)delete patch.size
   const d=does()
   // "a dragon above the bridge": the place belongs to the word that nobody knows, not to "it".
   if((Object.keys(patch).length||to||d&&(v==='make'||v==='get')||which)&&!(odd&&to&&!Object.keys(patch).length&&!which&&!(state.last?.do==='add'&&state.verb==='add'&&!state.last.where&&!v&&!neg))){
     // After an add in the same breath it describes that thing: "a lamp, a tall one, next to the door".
     const prev=state.last
     if(prev?.do==='add'&&!neg&&!v&&state.verb==='add'){
       for(const [key,value] of Object.entries(patch))if(prev[key]==null)prev[key]=value
       if(to&&!prev.where)prev.where=to
       // "…, 2 m away": how far, of the place that was said.
       else if(to?.dist!=null&&to.of?.me&&prev.where&&prev.where.dist==null)prev.where.dist=to.dist
       for(const g of ['one','tall','big','p:in','madeof'])while(takeWord(g));
       for(const [k,c] of C.entries())if(c.c==='np'&&c.one)used.add(k)
       return finish()
     }
     if(prev?.do==='change'&&!neg&&!v&&state.verb==='change'){
       // "way bigger, like 3 times": the number is what counts.
       for(const [key,value] of Object.entries(patch))if(prev[key]==null||key==='size'&&state.loose&&!loose)prev[key]=value
       if(to&&!prev.where)prev.where=to
       return finish()
     }
     if(which&&!Object.keys(patch).length&&!to){
       const prev=before()
       if(prev&&(prev.of||prev.at)){const key=prev.of?'of':'at';push({...prev,[key]:{...prev[key],which:'other'}})}
       else push({do:'look',at:{it:true,which:'other'}})
       takeWord('one');return finish()
     }
     const act={do:'change',of:{it:true},...patch}
     if(d)act.does=d
     if(to)act.where=to
     for(const g of ['one','tall','big','p:in','p:to','p:from','madeof','it','v:make','u:','d:'])while(takeWord(g));
     for(const [k,c] of C.entries())if(c.c==='np'&&c.one||c.c==='ref')used.add(k)
     push(act);state.verb='change';state.loose=!!loose
     return finish()
   }
   used.clear();for(const k of save)used.add(k)
 }
 // A lens alone, a look alone, a place alone.
 const lens=take(c=>c.c==='lens')
 if(lens){push({do:'look',lens:lens.lens});const act=look();if(act)Object.assign(acts.at(-1),act);takeWord('v:change');takeWord('v:get');takeWord('p:on');return finish()}
 if(openPlace()){state.verb='open';const act=look();if(act)push(act);return finish()}
 if(!v&&first.c==='w'&&is(first.t,'d:')){const act=look();if(act&&(act.yaw!=null||act.at||act.from)){push(act);return finish()}}
 if(has('birdseye')){const act=look();if(act){push(act);return finish()}}
 // "cherry trees along the street, say a dozen": how many, said after the thing in the same breath.
 {
   const rest=C.filter((c,k)=>!used.has(k)),t=rest[0]?.c==='w'?rest[0].t:null,n=t?(t.num!=null&&!t.unit?t.num:is(t,'n:')&&+fam(t,'n:')>0?+fam(t,'n:'):null):null
   const prev=plan.acts.at(-1)
   if(rest.length===1&&n!=null&&Number.isInteger(n)&&n>=1&&n<=500&&prev?.do==='add'&&prev.count==null&&state.last===prev){used.add(C.indexOf(rest[0]));prev.count=n;return finish()}
 }
 // A number alone corrects the number that was said last: "no, 50" after a lens, "no, 7" after an hour.
 if(C.filter((c,k)=>!used.has(k)).length===1&&lead.c==='w'&&lead.t.num!=null&&!lead.t.unit&&!used.has(C.indexOf(lead))){
   const prev=before(),n=lead.t.num
   if(prev?.do==='look'&&prev.lens&&n>=6&&n<=2400){used.add(C.indexOf(lead));push({do:'look',lens:n});return finish()}
   if(prev?.do==='set'&&prev.hour!=null&&n>=0&&n<=24){used.add(C.indexOf(lead));push({do:'set',hour:n});return finish()}
 }
 // "take away the chair and all the crows": the verb of the clause before still holds.
 if(!v&&state.verb==='remove'&&C.some((c,k)=>!used.has(k)&&(c.c==='np'||c.c==='ref'))&&C.every((c,k)=>used.has(k)||c.c==='np'||c.c==='ref')){
   for(let r;r=take(c=>c.c==='ref'||c.c==='np');){const of=refOf(r);if(r.c==='np'&&(r.plural||r.all)&&!r.n)of.all=true;push({do:'remove',of})}
   return finish()
 }
 // A thing that somebody points at and says nothing else of: look at it.
 if(C.length===1&&first.c==='np'&&(first.kind||first.def)){used.add(0);push({do:'look',at:refOf(first)});return finish()}
 // A does word after a thing: "have him walk to the bridge" is read above. A name alone: a place on Earth.
 const names=C.filter((c,k)=>!used.has(k)&&c.c==='w'&&!c.t.g&&!c.t.e&&c.t.num==null&&/^\p{Lu}/u.test(c.t.raw))
 if(names.length&&names.length===C.filter((c,k)=>!used.has(k)).length&&!v){
   for(const c of names)used.add(C.indexOf(c))
   push({do:'go',name:names.map(c=>c.t.raw).join(' ')});state.verb='open'
   return finish()
 }
 if(v==='make'||v==='get'||v==='set'||v==='add'||v==='on'||v==='off'||v==='change'||v==='move'||v==='turn'){
   // A verb that found nothing to work on says so with its words.
   used.add(C.indexOf(first))
   const rest=C.filter((c,k)=>!used.has(k)&&c.c==='w'&&!is(c.t,'f','it')&&!c.t.sep)
   if(!rest.length&&!C.some((c,k)=>!used.has(k)&&c.c!=='w'&&c.c!=='ref'))plan.unknown.push(vt.w)
 }
 finish()
}

// For whoever wants to see how a sentence was read: its terms and its chunks.
export const reading=(text,lex)=>{const plan={acts:[],unknown:[],fixed:[]},T=terms(text,lex,plan);return {terms:T,chunks:chunks(T,lex,plan,{})}}
// What a plan says in a few words, for the chips under the field and for agents.
const title=s=>s?s[0].toUpperCase()+s.slice(1):s
const hourText=h=>{const m=Math.round(h*60);return String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
export function refText(ref,lex){
 if(!ref)return 'it'
 if(Array.isArray(ref))return ref.map(r=>refText(r,lex)).join(' and ')
 if(ref.me)return 'me'
 const name=ref.kind??(ref.what?labelOf(ref.what,lex):ref.all?'everything':'it')
 return (ref.all&&name!=='everything'?'all: ':'')+(ref.which==='other'?'the other ':'')+name.toLowerCase()
}
export function labelOf(what,lex){
 if(lex?.labels?.has(what))return lex.labels.get(what)
 const name=what.includes(':')?what.slice(what.indexOf(':')+1):what
 return title(name.split('.').reverse().join(' ').replace(/-/g,' '))
}
const relText={on:'on',in:'in',at:'at',under:'under',near:'near',around:'around',along:'along',between:'between',front:'in front of',behind:'behind',left:'left of',right:'right of',above:'above',across:'across',here:'here',there:'there'}
export const whereText=(w,lex)=>w?(relText[w.rel]??w.rel)+(w.of?' '+refText(w.of,lex):'')+(w.dist!=null?' · '+(+w.dist.toFixed(2))+' m':''):''
export function describe(act,lex){
 const n=x=>+(+x).toFixed(2)
 switch(act.do){
   case 'open':return title(lex?.places?.get(act.place)??act.place)
   case 'go':return act.name
   case 'set':{
     const out=[]
     if(act.hour!=null)out.push(hourText(act.hour))
     if(act.sun)out.push({rise:'Sunrise',set:act.offset>0?'Blue hour':act.offset<0?'Golden hour':'Sunset',noon:'Noon'}[act.sun])
     if(act.date)out.push(act.date)
     if(act.month)out.push(['January','February','March','April','May','June','July','August','September','October','November','December'][act.month-1]+(act.day?' '+act.day:''))
     if(act.year)out.push('Year '+act.year)
     if(act.season)out.push(title(act.season))
     if(act.days!=null)out.push(act.days>0?'Tomorrow':act.days<0?'Yesterday':'Today')
     if(act.later)out.push(n(Math.abs(act.later))+' h '+(act.later>0?'later':'earlier'))
     if(act.weather)out.push((act.amount==='more'?'More ':act.amount==='less'?'Less ':act.amount>=1?'Heavy ':act.amount<=.35?'Light ':'')+(act.weather==='off'?'clear sky':act.weather))
     if(act.wet!=null)out.push(act.wet?'Wet streets':'Dry streets')
     if(act.wind!=null)out.push(typeof act.wind==='string'?title(act.wind)+' wind':act.wind?'Wind '+n(act.wind)+' m/s':'No wind')
     for(const key of ['people','traffic'])if(act[key]!=null)out.push(act[key]===0?'No '+key:typeof act[key]==='string'?title(act[key])+' '+key:title(key)+' '+n(act[key]))
     return title(out.join(' · '))
   }
   case 'look':return ['Look',act.yaw!=null&&['north','north east','east','south east','south','south west','west','north west'][Math.round(act.yaw/45)%8],act.pitch!=null&&(act.pitch>0?'straight up':act.pitch<0?'straight down':'level'),
     act.pan&&n(Math.abs(act.pan))+'° '+(act.pan<0?'left':'right'),act.tilt&&n(Math.abs(act.tilt))+'° '+(act.tilt<0?'down':'up'),act.at&&'at '+refText(act.at,lex),act.from&&'from '+whereText(act.from,lex),
     act.lens&&act.lens+' mm',act.zoom&&(act.zoom>1?'closer':'wider')+' × '+n(act.zoom>1?act.zoom:1/act.zoom)].filter(Boolean).join(' ')
   case 'move':return act.to?'Go '+whereText(act.to,lex):[act.dolly&&n(Math.abs(act.dolly))+' m '+(act.dolly>0?'forward':'back'),act.truck&&n(Math.abs(act.truck))+' m '+(act.truck>0?'right':'left'),act.lift&&n(Math.abs(act.lift))+' m '+(act.lift>0?'up':'down')].filter(Boolean).join(' · ')
   case 'add':return (act.count>1?act.count.toLocaleString('en')+' × ':'')+labelOf(act.what,lex)+(act.high?' · '+n(act.high)+' m':'')+(act.size?' × '+n(act.size):'')+(act.matter?' · '+act.matter.replace(/-/g,' '):'')+(act.does?' · '+act.does+'s':'')+(act.where?' '+whereText(act.where,lex):'')
   case 'change':return title(refText(act.of,lex))+': '+[act.what&&'now '+labelOf(act.what,lex).toLowerCase(),act.colour&&'colour',act.matter&&act.matter.replace(/-/g,' '),act.size&&'× '+n(act.size),act.high&&n(act.high)+' m',act.turn&&n(act.turn)+'°',act.does,act.where&&whereText(act.where,lex)].filter(Boolean).join(' · ')
   case 'remove':return 'Remove '+refText(act.of,lex)
   case 'undo':return 'Undo'
   case 'redo':return 'Redo'
   case 'tell':return {what:'What is',height:'How tall is',size:'How big is',matter:'What is it made of:',who:'Who is',where:'Where is',far:'How far is',age:'How old is',time:'What time is it',weather:'The weather',count:'How many:',before:'What was here'+(act.year?' in '+act.year:act.ago?' '+act.ago+' years ago':'')}[act.about]+(act.of?' '+refText(act.of,lex):act.about==='where'?' this':'')+'?'
   case 'follow':return act.stop?'Stop following':'Follow '+refText(act.of,lex)
   case 'photo':return 'Photograph'
   case 'film':return 'Film'+(act.seconds?' '+n(act.seconds)+' s':'')
   case 'play':return act.on?'Play':'Pause'
   case 'feature':return title(lex?.features?.get(act.id)??act.id)+(act.on?' on':' off')
   case 'say':return title(lex?.features?.get(act.id)??act.id)+': '+act.wish
   case 'rule':return title(act.when)+(act.of?' '+refText(act.of,lex):'')+' → '+act.then
   case 'help':return 'What can I say?'
 }
 return act.do
}
