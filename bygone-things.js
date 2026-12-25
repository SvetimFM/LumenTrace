// What stood in the street in another year: since when each kind of thing on the map of
// today is there, what stood at its place before, and what burned in the lamps.
//
// lives: a row per kind, or kind.is.
//   at      by country, or by the name of a place (cultures.js): [first year, name], in
//           order. The name is a row of dist/things.js, or = for what it is today.
//   before  the kind that stood there earlier, with a life of its own. Without it: nothing.
//   source  who says so. "assumed" is a year that nobody was asked for.
// No kind has a life if it is as old as the oldest year, like a bench or a statue.
import {glowOf} from './practical.js?v=21db25e10399'
const {sqrt,min}=Math

export const lives={
 bikeshare:{before:'bicycles',at:{fr:[[2007,'=']],uk:[[2010,'=']],us:[[2013,'=']],jp:[[2011,'=']],it:[[2008,'=']],'':[[2010,'=']]},
   source:'Paris July 2007, London July 2010, New York May 2013, Milan December 2008; the others assumed'},
 bicycles:{before:'hitching',at:{us:[[1972,'=']],'':[[1950,'=']]},source:'assumed: racks of steel follow the crowd of bicycles after the war'},
 hitching:{at:{us:[[1800,'hitching'],[1916,null]],'':[[1800,null]]},source:'towns of North Dakota took them away from 1905 to 1915 (Prairie Public); the others assumed'},
 charger:{before:'meter',at:{'':[[2010,'=']]},source:'assumed: public posts come with the first electric cars that were made in numbers, 2010'},
 meter:{before:'hitching',at:{us:[[1935,'=']],'New York':[[1951,'=']],uk:[[1958,'=']],jp:[[1959,'=']],fr:[[1971,'=']],'':[[1960,'=']]},
   source:'Oklahoma City 16 July 1935 (Oklahoma Historical Society), New York 1951, London 10 July 1958 (Hansard), Tokyo 26 January 1959, Paris 6 October 1971 (L\'argus); the others assumed'},
 taxi:{before:'trough',at:{'':[[1912,'=']]},source:'assumed: a rank for cabs with a meter once most of them have a motor'},
 trough:{at:{uk:[[1867,'trough'],[1930,null]],us:[[1867,'trough'],[1930,null]],'':[[1800,null]]},
   source:'Metropolitan Drinking Fountain and Cattle Trough Association, of that name since 1867; the end assumed'},
 subway:{at:{uk:[[1863,'=']],fr:[[1900,'=']],us:[[1904,'=']],jp:[[1927,'=']],it:[[1955,'=']],Seattle:[[2009,'=']],'':[[1960,'=']]},
   source:'Metropolitan Railway 10 January 1863, Paris 19 July 1900, New York 27 October 1904, Tokyo 30 December 1927, Rome 9 February 1955, Seattle Link 18 July 2009; the others assumed'},
 signal:{at:{us:[[1920,'=']],fr:[[1923,'=']],uk:[[1926,'=']],jp:[[1930,'=']],it:[[1925,'=']],'':[[1930,'=']]},
   source:'Cleveland August 1914, New York 1920, Paris 1923, London Piccadilly 3 August 1926, Tokyo Hibiya 1930, Milan 1 April 1925; the others assumed'},
 stop:{at:{us:[[1924,'stop.yellow'],[1954,'=']],jp:[[1963,'=']],fr:[[1971,'=']],uk:[[1975,'=']],'':[[1955,'=']]},
   source:'United States yellow 1924, red 1954; Japan 1963; France 30 July 1971, round before; United Kingdom 1975, another sign from 1965 and Halt before (Wikipedia); the others assumed'},
 giveway:{at:{uk:[[1965,'=']],us:[[1954,'giveway.yellow'],[1971,'=']],'':[[1955,'=']]},source:'United Kingdom 1 January 1965; United States yellow 1954, red 1971 (Wikipedia); the others assumed'},
 phone:{at:{uk:[[1936,'phone.K6'],[1985,'=']],us:[[1954,'=']],jp:[[1954,'=']],fr:[[1975,'=']],it:[[1952,'=']],'':[[1960,'=']]},
   source:'the K6 is of 1936, for the jubilee of the year before, the KX100 of 1985; the Airlight booth of AT&T 1954, Milan 10 February 1952 (Il Post), Japan 1954 of steel; the others assumed'},
 'phone.K2':{at:{'':[[1926,'=']]},source:'the K2 is of 1926'},
 'phone.K6':{at:{'':[[1936,'=']]},source:'the K6 is of 1936'},
 vending:{at:{jp:[[1967,'=']],'':[[1980,'=']]},source:'Japan: with the new coins of 1967 (Wikipedia); the others assumed'},
 bin:{at:{fr:[[1908,'bin'],[2013,'=']],us:[[1910,'=']],'':[[1935,'=']]},source:'Paris, place de l\'Opéra 1908 (Zero Waste France), the Bagatelle bin 2013 (Wilmotte); the others assumed'},
 recycling:{at:{uk:[[1977,'=']],us:[[1988,'=']],jp:[[1995,'=']],'':[[1976,'=']]},source:'the first bank for glass in Barnsley 1977, Seattle 1988; the others assumed'},
 busstop:{at:{uk:[[1920,'busstop.flag'],[1970,'=']],us:[[1912,'busstop.flag'],[1970,'=']],'San Francisco':[[1943,'busstop.flag'],[1970,'=']],jp:[[1924,'busstop.flag'],[1970,'=']],'':[[1922,'busstop.flag'],[1970,'=']]},
   source:'fixed stops in London 1920 (Hansard), poles new in San Francisco in 1943 (FoundSF); the others assumed: before, one waved to the driver'},
 'busstop.shelter':{before:'busstop',at:{fr:[[1964,'=']],Paris:[[1972,'=']],us:[[1976,'=']],'San Francisco':[[1987,'=']],uk:[[1970,'=']],'':[[1978,'=']]},
   source:'shelters of glass with posters on them: Lyon 1964, Paris 1972 (JCDecaux), Leeds in the early seventies, San Francisco 16 October 1987 (FoundSF); the others assumed'},
 poster:{at:{'':[[1972,'=']]},source:'lit panels in place of sheet metal 1972 (JCDecaux)'},
 billboard:{at:{us:[[1900,'=']],'':[[1890,'=']]},source:'United States: one standard structure since 1900 (Out of Home Advertising Association of America); the others assumed'},
 column:{at:{'':[[1868,'=']]},source:'Paris: the columns of Gabriel Morris, 1868'},
 kiosk:{at:{'':[[1857,'=']]},source:'Paris: the first kiosk for newspapers 1857 (Ville de Paris); the others assumed'},
 postbox:{at:{fr:[[1890,'postbox.blue'],[1962,'=']],us:[[1858,'postbox.green/us'],[1955,'postbox.flag/us'],[1970,'=']],jp:[[1901,'=']],uk:[[1855,'postbox.green/uk'],[1874,'=']],'':[[1870,'=']]},
   source:'USPS, Mail Collection Boxes: 4 July 1955 red, white and blue, 1970 dark blue, green the rule from 1905 (red for ten weeks of 1913, silvery white 1897-1905); La Poste: yellow 1962, blue before, its first year assumed; Japan Post: red and of iron 1901; London 11 April 1855, green until 1874, which green is assumed; the others assumed'},
 subway:{at:{'New York':[[1904,'=']],Paris:[[1900,'=']],London:[[1863,'=']],Tokyo:[[1927,'=']],Seattle:[[1990,'=']],'San Francisco':[[1973,'=']],'':[[1970,'=']]},
   source:'the first line below the streets: New York October 1904, Paris July 1900, London January 1863, Tokyo December 1927, Seattle 1990 (the tunnel for buses), San Francisco November 1973; the others assumed'},
 camera:{at:{uk:[[1994,'=']],'':[[2000,'=']]},source:'assumed; the first town with cameras in its streets was Bournemouth, 1985 (Wikipedia)'},
 lift:{at:{'':[[1990,'=']]},source:'lifts to the platforms come with the laws on access: in the United States of 26 July 1990; the others assumed'},
 help:{at:{'':[[1990,'=']]},source:'assumed'},
 mast:{at:{'':[[1990,'=']]},source:'assumed: masts for telephones without a wire'},
 cabinet:{at:{'':[[1950,'=']]},source:'assumed'},
 boom:{at:{'':[[1955,'=']]},source:'assumed'},
 block:{at:{'':[[1985,'=']]},source:'assumed'},
 bollard:{at:{uk:[[1800,'=']],fr:[[1975,'=']],us:[[1993,'=']],'':[[1978,'=']]},source:'Paris in the seventies (Ville de Paris), the year among them assumed; the others assumed: posts of steel that keep cars off the pavement; in London of cast iron, and old'},
 skip:{at:{'':[[1968,'=']]},source:'assumed'},
 planter:{at:{'':[[1965,'=']]},source:'assumed'},
 lifering:{at:{'':[[1930,'=']]},source:'assumed'},
 'board.map':{at:{'':[[1970,'=']]},source:'assumed'},
 'board.terminal':{at:{'':[[1998,'=']]},source:'assumed'},
 'bench.plain':{before:'bench',at:{'':[[1955,'=']]},source:'assumed'},
 'artwork.installation':{at:{'':[[1968,'=']]},source:'assumed'},
 'artwork.sculpture':{at:{'':[[1955,'=']]},source:'assumed: a sculpture without a year is a modern one'},
 'memorial.war_memorial':{at:{'':[[1921,'=']]},source:'assumed: most are of the years after the first war'},
 'memorial.eternal_flame':{at:{'':[[1923,'=']]},source:'Paris, 11 November 1923'},
 seating:{at:{fr:[[1850,'=']],it:[[1850,'=']],us:[[1980,'=']],uk:[[1985,'=']],jp:[[1990,'=']],'':[[1950,'=']]},source:'assumed: a café in the street is old in Paris and Italy and young elsewhere'},
}

// What burned in a lamp: lumens and kelvin.
export const burners={
 gas:{lumens:160,kelvin:1900,source:'a flat flame: 12.5 candles from five cubic feet of gas an hour (Artificial Lighting for Public Institutions), 4 pi lumens each; kelvin assumed'},
 mantle:{lumens:720,kelvin:2700,source:'a mantle: 55 to 60 candles (the same); perfected in 1891; kelvin assumed'},
 arc:{lumens:5000,kelvin:5000,source:'assumed: an enclosed arc of 400 candles all round'},
 bulb:{lumens:2700,kelvin:2700,source:'filament lamps of streets: 210 to 2,700 lm (hypertextbook.com, Power of a Streetlight); kelvin assumed'},
 shade:{lumens:800,kelvin:2600,source:'assumed: a bulb of 60 W under a shade of enamel'},
 tube:{lumens:1200,kelvin:4500,source:'assumed: one fluorescent tube of 20 W'},
 mercury:{lumens:10000,kelvin:5700,source:'250 W at 40 lm/W (History of street lighting in the United States); kelvin assumed'},
 orange:{lumens:10000,kelvin:1900,source:'low pressure sodium: 1,800 to 33,000 lm (hypertextbook.com), sold since 1932; its one colour is drawn as the reddest that there is'},
 sodium:{lumens:16000,kelvin:2050,source:'high pressure sodium: 3,600 to 46,000 lm (hypertextbook.com), sold since 1965; kelvin assumed'},
}
// Which lamp a street had: on avenues, on a post in a lane, on a wall. The years of the
// first entry of a source are the ones that somebody gave, the others lie between them.
// = is the lamp of today.
export const lamps={
 fr:{high:[[1839,'post@gas'],[1895,'post@mantle'],[1925,'globe@bulb'],[1958,'mast@mercury'],[1978,'mast@sodium'],[2014,'=']],
   low:[[1839,'post@gas'],[1895,'post@mantle'],[1950,'lantern@bulb'],[1978,'lantern@sodium'],[2014,'=']],
   wall:[[1839,'wall@gas'],[1895,'wall@mantle'],[1950,'wall@bulb'],[1978,'wall@sodium'],[2014,'=']],
   source:'gas since 1839 (Ville de Paris), more than 50,000 of them about 1900, mantles since the nineties (Williot 1989), gas beside electricity until the middle of the century (Light Zoom Lumière), the last gas lamps gone in 1962 (Ville de Paris); the later years assumed'},
 us:{high:[[1830,'post@gas'],[1896,'crook@arc'],[1914,'crook@bulb'],[1960,'mast@mercury'],[1972,'mast@sodium'],[2016,'=']],
   low:[[1830,'post@gas'],[1895,'post@mantle'],[1914,'lantern@bulb'],[1972,'lantern@sodium'],[2016,'=']],
   wall:[[1830,'wall@gas'],[1895,'wall@mantle'],[1914,'wall@bulb'],[1972,'wall@sodium'],[2016,'=']],
   source:'New York (forgotten-ny.com): iron posts 1895-1950, the crook 1896, mercury 1960-1972, then sodium, LED from 2015 and most of them by September 2017 (amNewYork); the end of the arcs assumed'},
 uk:{high:[[1814,'post@gas'],[1895,'post@mantle'],[1928,'crook@bulb'],[1955,'mast@orange'],[1985,'mast@sodium'],[2014,'=']],
   low:[[1814,'post@gas'],[1895,'post@mantle'],[1955,'lantern@bulb'],[1980,'lantern@sodium'],[2014,'=']],
   wall:[[1814,'wall@gas'],[1895,'wall@mantle'],[1955,'wall@bulb'],[1980,'wall@sodium'],[2014,'=']],
   source:'assumed; 1,500 lamps in London burn gas to this day (Gas lighting, Wikipedia)'},
 jp:{high:[[1874,'post@gas'],[1910,'pole@shade'],[1956,'mast@mercury'],[2012,'=']],
   low:[[1874,'post@gas'],[1905,'pole@shade'],[1962,'stake@tube'],[2012,'=']],
   wall:[[1874,'wall@gas'],[1905,'wall@shade'],[1962,'wall@tube'],[2012,'=']],
   source:'gas on Ginza 1874 (Tokyo Metropolitan Government), bulbs in streets after 1887 (Highlighting Japan, July 2022), mercury on Ginza before 1968; the other years assumed'},
 it:{high:[[1845,'post@gas'],[1895,'post@mantle'],[1927,'globe@bulb'],[1960,'mast@mercury'],[1980,'mast@sodium'],[2014,'=']],
   low:[[1845,'post@gas'],[1895,'post@mantle'],[1927,'lantern@bulb'],[1980,'lantern@sodium'],[2014,'=']],
   wall:[[1845,'wall@gas'],[1895,'wall@mantle'],[1927,'wall@bulb'],[1980,'wall@sodium'],[2014,'=']],source:'gas in Venice 1844; the other years assumed'},
}
lamps['']={...lamps.fr,source:'assumed: as in France'}

const iron='cast-iron #1f2622'
// The posts of before. The arm of a crook reaches over the kerb.
const posts={
 post:{high:3.55,face:'road',parts:`
   rod 0 .08 0 .19 .08 .19 ${iron}
   rod 0 .4 0 .14 .26 .14 ${iron} >.4
   ball 0 .69 0 .105 .05 .105 ${iron} @1
   rod 0 1.6 0 .062 .9 .062 ${iron} >.3
   bar 0 2.42 0 .017 .27 .017 ${iron} @1
   rod 0 2.6 0 .05 .12 .05 ${iron} >-.9
   rod 0 2.74 0 .13 .025 .13 ${iron} @1
   street 0 2.98 0 .115 .21 .115 -
   strut .1 2.75 .1 .165 3.21 .165 .011 ${iron} @1
   strut -.1 2.75 .1 -.165 3.21 .165 .011 ${iron} @1
   strut .1 2.75 -.1 .165 3.21 -.165 .011 ${iron} @1
   strut -.1 2.75 -.1 -.165 3.21 -.165 .011 ${iron} @1
   rod 0 3.28 0 .24 .07 .24 ${iron} >.6
   rod 0 3.41 0 .075 .06 .075 ${iron} >-.3
   ball 0 3.5 0 .05 .06 .05 ${iron} @1`},
 globe:{high:4.6,face:'road',parts:`
   rod 0 .1 0 .25 .1 .25 ${iron}
   rod 0 .55 0 .17 .36 .17 ${iron} >.4
   ball 0 .94 0 .13 .06 .13 ${iron} @1
   rod 0 2.35 0 .075 1.4 .075 ${iron} >.3
   ball 0 3.78 0 .09 .06 .09 ${iron} @1
   rod 0 3.88 0 .06 .07 .06 ${iron} >-1
   street 0 4.17 0 .16 .2 .16 -
   rod 0 4.44 0 .22 .06 .22 ${iron} >.6
   ball 0 4.54 0 .045 .06 .045 ${iron} @1`},
 crook:{high:6.2,face:'road',parts:`
   rod 0 .12 0 .24 .12 .24 ${iron}
   rod 0 .6 0 .17 .38 .17 ${iron} >.45
   ball 0 1.02 0 .125 .06 .125 ${iron} @1
   rod 0 3.05 0 .08 2.05 .08 ${iron} >.4
   ball 0 5.1 0 .075 .06 .075 ${iron} @1
   arm 0 5.08 0 0 5.62 .06 .042 ${iron}
   arm 0 5.62 .06 0 5.98 .3 .04 ${iron}
   arm 0 5.98 .3 0 6.08 .62 .038 ${iron}
   arm 0 6.08 .62 0 5.94 .93 .036 ${iron}
   arm 0 5.94 .93 0 5.7 1.06 .034 ${iron}
   arm 0 5.3 .02 0 5.62 .36 .016 ${iron} @1
   arm 0 5.62 .36 0 5.72 .6 .016 ${iron} @1
   arm 0 5.72 .6 0 5.58 .68 .016 ${iron} @1
   rod 0 5.6 1.06 .06 .1 .06 ${iron}
   rod 0 5.45 1.06 .2 .05 .2 ${iron} >.7
   street 0 5.29 1.06 .1 .11 .1 -`},
 // A pole for wires with a lamp on it.
 pole:{high:7.4,face:'road',parts:`
   rod 0 3.7 0 .125 3.7 .125 pine #5a4735 >.3
   box 0 6.85 .1 .75 .05 .045 pine #5a4735
   box 0 6.4 .1 .6 .05 .045 pine #5a4735 @1
   rod -.62 6.95 .1 .035 .06 .035 porcelain @1
   rod -.3 6.95 .1 .035 .06 .035 porcelain @1
   rod .3 6.95 .1 .035 .06 .035 porcelain @1
   rod .62 6.95 .1 .035 .06 .035 porcelain @1
   strut 0 4.3 .1 0 4.62 .62 .014 ${iron}
   rod 0 4.53 .62 .17 .035 .17 enamel #46584d >.75
   street 0 4.46 .62 .045 .05 .045 -`},
 stake:{high:8.2,face:'road',parts:`
   rod 0 4.1 0 .16 4.1 .16 concrete-cast #a09d95 >.35
   box 0 7.7 .12 .8 .04 .04 galvanized-steel
   box 0 7.1 .12 .7 .04 .04 galvanized-steel @1
   rod .32 6.3 .16 .17 .32 .17 steel-painted #8b8f8e
   rod -.65 7.79 .12 .04 .06 .04 porcelain @1
   rod 0 7.79 .12 .04 .06 .04 porcelain @1
   rod .65 7.79 .12 .04 .06 .04 porcelain @1
   strut 0 4.45 .12 0 4.6 .5 .016 galvanized-steel
   box 0 4.62 .72 .06 .035 .32 galvanized-steel
   street 0 4.57 .72 .045 .02 .29 -`},
}
const own={
 hitching:{high:1.15,face:'road',source:'assumed',parts:`
   rod 0 .05 0 .13 .05 .13 ${iron}
   rod 0 .5 0 .055 .45 .055 ${iron} >.2
   ball 0 1.02 0 .075 .09 .075 ${iron}
   bar 0 .88 0 .022 .13 .022 ${iron} @1`},
 trough:{high:.85,face:'along',source:'assumed',parts:`
   box -.8 .19 0 .13 .19 .26 granite-grey #9d9a95
   box .8 .19 0 .13 .19 .26 granite-grey #9d9a95
   box 0 .45 0 1.2 .08 .32 granite-grey #9d9a95
   box 0 .69 .28 1.2 .16 .045 granite-grey #9d9a95
   box 0 .69 -.28 1.2 .16 .045 granite-grey #9d9a95
   box -1.15 .69 0 .05 .16 .24 granite-grey #9d9a95
   box 1.15 .69 0 .05 .16 .24 granite-grey #9d9a95
   box 0 .66 0 1.1 .11 .235 glass-tinted #1d2624`},
 'busstop.flag':{high:2.75,face:'road',stands:[[.75,-.3,5,'wait'],[1.45,-.22,-10,'wait']],source:'assumed',parts:`
   rod 0 .06 0 .15 .06 .15 ${iron}
   rod 0 1.35 0 .034 1.3 .034 ${iron}
   ball 0 2.7 0 .05 .05 .05 ${iron} @1
   box 0 2.36 .035 .27 .2 .012 enamel #ece6d4
   box 0 2.42 .05 .22 .06 .003 enamel #27406b @1`},
}
// Rows of today in the paint of another time.
const repaint=[['postbox','postbox.blue',{e8b80c:'22365c'}],['postbox/us','postbox.green/us',{'1d3a75':'3d4a2c','12264f':'2a331f'}],['postbox/uk','postbox.green/uk',{b0120f:'2f3d2c'}],['stop','stop.yellow',{b3201a:'e0b21c',f0f0ea:'1d1c1a'}],['giveway','giveway.yellow',{b3201a:'1d1c1a',f0f0ea:'e0b21c'}]]

// The rows for the table of dist/things.js, made of its own and of these.
export function bygoneRows(kinds){
 const out={...own},shapes={...posts,mast:kinds.lamp,lantern:kinds['lamp.lantern'],wall:kinds['lamp.wall']}
 for(const [from,to,paint] of repaint)out[to]={...kinds[from],parts:Object.entries(paint).reduce((s,[a,b])=>s.replaceAll(a,b),kinds[from].parts)}
 // Red doors in a blue box, for fifteen years.
 out['postbox.flag/us']={...kinds['postbox/us'],parts:kinds['postbox/us'].parts.replace(/bar 0 .98.*/,m=>m.replace('1d3a75','a8241c'))}
 for(const country of Object.values(lamps))for(const slot of ['high','low','wall'])for(const [,name] of country[slot])if(name!=='='){
   const [shape,burner]=name.split('@')
   out['lamp.'+name]??={high:shapes[shape].high,face:shapes[shape].face,parts:shapes[shape].parts,burner}
 }
 for(const row of Object.values(out))for(const k of ['id','title','group','solids','cost','half','foot'])delete row[k]
 return out
}

// The light of a burner beside that of a lamp of today, which is 14 7.7 3.52 at its full
// power for about 8,000 lumens. An eye in a dark street opens, so a tenth of the lumens
// looks like a third of them: the root of the share.
const TODAY=8000,bright=.2126*14+.7152*7.7+.0722*3.52
export const lightOf=burner=>{
 const {lumens,kelvin}=burners[burner],k=bright*min(1.4,sqrt(lumens/TODAY))
 return [.31,...glowOf(kelvin).map(v=>v*k)]
}

// Stalls and small shops: a flame of acetylene or petrol, then a bulb on a wire. Assumed.
export const stallLight=year=>year&&year<2010?lightOf(year<1925?'gas':'bulb'):undefined

const last=(eras,year)=>{let now;for(const [from,name] of eras)if(year>=from)now=name;return now}
// What stands in a year where the map has this today: undefined for the same as today,
// null for nothing, or the name of another row.
export function thingIn(kind,f,country,year,place){
 if(!year)return undefined
 const is=f?.shelter&&kind==='busstop'?'shelter':f?.is
 if(kind==='lamp'){
   const now=last((lamps[country]??lamps[''])[is==='lantern'||is==='wall'?is==='wall'?'wall':'low':'high'],year)
   return now==='='?undefined:now?'lamp.'+now:null
 }
 const life=lives[kind+'.'+is]??lives[kind]
 if(!life)return undefined
 const now=last(life.at[place]??life.at[country]??life.at['']??[],year)
 if(now==='=')return undefined
 if(now!==undefined)return now
 if(!life.before)return null
 const then=thingIn(life.before,{},country,year,place)
 return then===undefined?life.before:then
}
