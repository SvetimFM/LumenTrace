// What people wore in other years. The same rows as in wardrobe.js, each with the
// years that it was worn in (`on`), and in front of them what was counted: how high
// a hem hung, how many had a hat, a beard, a kimono. outfitOf() draws from these rows
// in place of its own when the climate carries a year, as in `mild@1925jp`.
//
//   on     first and last year, a row comes and goes over four years
//   who    whose it is: formal, suit, work, young for men; lady, plain, work, young
//          for women; child; jp for Japanese dress. Everybody if it says nothing
//   coat   how far a coat of a woman goes down her skirt
//   suit   how many wear the rest in the same cloth
//   tie    colours of what is around the neck: `dark` in the words of the row
//   cone   metres from the middle to the hem of a skirt that stands out from the waist
//   back   what a skirt has behind the hips, hose: colours of stockings
// Rows without a source of their own are assumed, after dated photographs of streets.
import {rng} from './world.js?v=21db25e10399'
import {finish} from './parts.js?v=21db25e10399'
import {substanceId} from './substance.js?v=21db25e10399'
import {cultureAt} from './cultures.js?v=21db25e10399'
const {floor,min,max,abs}=Math

// --- what was counted ---------------------------------------------------
// Rows of [year, value]. Between them it goes straight.
export const counted={
 // How high a hem hangs, as a share of the height of who wears it. To 1929 from the
 // moving averages of table 8, column 2: from the mouth to the hem against from the
 // mouth to the toes, which is .9 of somebody. They measured formal dress; what was
 // worn in the street cleared the ground by .02. From 1930 on from an index of five
 // lengths, whose heights here (floor .05, ankle .2, knee .255, above it .31, mini .4)
 // are assumed.
 hem:{source:'Richardson and Kroeber 1940, Anthropological Records 5:2, table 8; van Baardwijk and Franses 2010, EI 2010-40, figure 3',rows:[
  [1850,.02],[1870,.02],[1886,.035],[1890,.028],[1900,.02],[1909,.02],[1911,.021],[1912,.035],[1913,.05],[1914,.076],[1916,.107],[1918,.137],[1920,.142],[1922,.131],[1923,.14],[1924,.159],[1925,.189],[1926,.226],[1927,.252],[1928,.23],[1929,.21],
  [1930,.2],[1932,.19],[1934,.15],[1936,.14],[1938,.17],[1940,.25],[1945,.255],[1947,.2],[1957,.2],[1959,.225],[1961,.25],[1965,.255],[1967,.29],[1968,.306],[1969,.295],[1970,.225],[1972,.28],[1974,.235],[1976,.21],[1979,.25],[1981,.24],[1983,.265],[1985,.22],[1988,.3],[1989,.265],[1991,.37],[1993,.23],[1995,.27],[1999,.235],[2005,.26],[2009,.32]]},
 // Men in the pictures of a weekly paper, five-year averages read off its figures 1
 // and 2. They end in 1972; what follows is assumed.
 beard:{source:'Robinson 1976, American Journal of Sociology 81:1133, figure 1',rows:[[1850,.17],[1859,.33],[1870,.35],[1880,.44],[1893,.46],[1896,.42],[1899,.28],[1901,.25],[1905,.31],[1908,.3],[1911,.25],[1914,.15],[1917,.03],[1920,.08],[1925,.12],[1928,.1],[1932,.07],[1935,.02],[1960,.01],[1968,.04],[1975,.1],[1985,.07],[2000,.12],[2009,.2]]},
 moustache:{source:'Robinson 1976, American Journal of Sociology 81:1133, figure 1',rows:[[1850,.05],[1857,.09],[1870,.05],[1877,.12],[1883,.22],[1893,.2],[1896,.35],[1898,.46],[1902,.47],[1904,.38],[1912,.41],[1915,.52],[1917,.6],[1919,.6],[1921,.36],[1930,.36],[1935,.4],[1940,.36],[1945,.27],[1950,.22],[1955,.19],[1960,.18],[1965,.15],[1970,.07],[1978,.14],[1985,.12],[1995,.05],[2009,.04]]},
 whiskers:{source:'Robinson 1976, American Journal of Sociology 81:1133, figure 1',rows:[[1850,.5],[1860,.35],[1870,.33],[1880,.25],[1890,.14],[1900,.06],[1910,.02],[1916,0],[1965,0],[1972,.05],[1980,.02],[1990,0]]},
 // Who has something on the head out of doors.
 hatted:{source:'assumed, after dated photographs of streets',rows:[[1850,.99],[1910,.98],[1925,.95],[1935,.88],[1940,.8],[1948,.65],[1955,.47],[1960,.32],[1965,.18],[1970,.09],[1980,.06],[1990,.09],[2009,.12]]},
 hattedWomen:{source:'assumed, after dated photographs of streets',rows:[[1850,.97],[1910,.93],[1925,.94],[1935,.88],[1942,.66],[1950,.52],[1955,.44],[1960,.34],[1965,.24],[1970,.12],[1980,.05],[2009,.07]]},
 // Of 100 who walk in Tokyo so many are in western dress. Of 1,180 people on the
 // Ginza in the early summer of 1925 it was 67 men and one woman. The rest is assumed.
 western:{source:'Kon 1925, after the report in Modernologio 1930: 1925 only',rows:[[1870,.02],[1890,.12],[1900,.2],[1912,.36],[1925,.67],[1935,.8],[1945,.96],[1955,.97],[1970,.995],[2009,.998]]},
 westernWomen:{source:'Kon 1925, after the report in Modernologio 1930: 1925 only',rows:[[1870,0],[1900,.004],[1925,.01],[1933,.12],[1940,.35],[1946,.62],[1955,.75],[1965,.9],[1975,.96],[1985,.98],[2009,.985]]},
 // Of 100 women in western dress so many are in trousers.
 trousers:{source:'assumed',rows:[[1925,0],[1935,.01],[1943,.12],[1950,.06],[1960,.13],[1968,.24],[1975,.5],[1985,.52],[1995,.68],[2009,.78]]},
}
// Moustaches of 1925 in Tokyo: 69 of 100 men had nothing on their face (Kon 1925).
const shaven={jp:{from:1910,to:1945,share:.31}}
export function countedIn(name,year){
 const {rows}=counted[name]
 let i=1
 while(i<rows.length-1&&rows[i][0]<year)i++
 const [a,p]=rows[i-1],[b,q]=rows[i],f=max(0,min(1,(year-a)/(b-a)))
 return p+(q-p)*f
}

// --- what lies on a trunk ------------------------------------------------
const collar='rod 0 .405 -.012 .068 .02 .066 cloth o.8 >.1 @3\nbeam .01 .352 .008 .048 .394 .008 .0015 cloth +f drape d.013 | @3'
const stiff='rod 0 .42 -.008 .064 .032 .062 inner o.8 >.05 @2'
const buttons='beam 0 -.012 .001 0 .375 .001 .0015 cloth2 +f drape d.0035 @3'
const lapels='hull 0 0 0 .078 - - cloth2 =open @2\nhull 0 0 .003 .048 - - inner =open @2'
const high='hull 0 0 0 .07 - - cloth2 =open-high @2\nhull 0 0 .003 .042 - - inner =open-high @2'
// Inside the lapels a waistcoat of the same cloth, and inside that a little shirt.
const three='hull 0 0 0 .08 - - cloth2 =open @2\nhull 0 0 .002 .052 - - cloth =open @2\nhull 0 0 .005 .036 - - inner =open-high @2'
const tie='beam 0 .29 .008 0 .385 .008 .003 dark +f drape d.014 @2',longTie='beam 0 .17 .008 0 .385 .008 .003 dark +f drape d.017 @2',slim='beam 0 .17 .008 0 .385 .008 .003 dark +f drape d.009 @2',wideTie='beam 0 .17 .008 0 .385 .008 .003 dark +f drape d.028 @2'
const bow='hull 0 .392 .012 .034 .013 .008 dark =pillow +f @3'
const nape='rod 0 .4 -.02 .074 .02 .07 cloth o.8 >.1 @3'
const double='ball .05 .13 .0 .007 .007 .004 dark +f | @3\nball .05 .06 .0 .007 .007 .004 dark +f | @3'
const scarf='rod 0 .405 -.008 .072 .022 .07 dark o.7 >.1 @2\nhull 0 .35 .008 .04 .04 .01 dark =pillow +f @3'
const braces='beam .085 .02 .003 .085 .374 .003 .002 dark +f drape d.014 | @2\nbeam .06 .02 .003 .085 .374 .003 .002 dark +b drape d.014 | @2'
// The front of a waistcoat ends in two points and shows a V of shirt.
const vest='hull 0 0 0 .05 - - inner =open-high @2\n'+buttons
// Sleeves that are gathered at the shoulder, and shoulders that are squared with pads.
const puff=(r,y=.35)=>`ball .182 ${(y-.45*r).toFixed(3)} -.012 ${(.92*r).toFixed(3)} ${(r*1.5).toFixed(3)} ${r} cloth | @1`
const pads=(w,h=.034)=>`limb-u .13 .386 -.014 ${w} ${h} .062 cloth | @1`
// The full front of a blouse of 1900 over a narrow waist.
const pouter='ball 0 .15 -.085 .15 .1 .115 cloth +f @1'
const jabot='hull 0 .33 .004 .028 .06 .014 inner =pillow +f @2'
const yoke='rod 0 .425 -.006 .061 .04 .059 inner o.85 >.03 @2'
const fur='limb 0 .395 -.008 .112 .048 .104 dark @2\nlimb .045 .29 -.01 .03 .1 .03 dark +f | @2'
const sailor='hull 0 .3 -.012 .125 .1 .012 cloth2 =block +b @2\nbeam .012 .26 .006 .07 .39 .006 .003 cloth2 +f drape d.02 | @2\nhull 0 .235 .012 .03 .035 .01 dark =pillow +f @3'
const crossed='beam -.03 .13 .006 .062 .39 .006 .004 cloth2 +f drape d.012 | @2\nhull 0 0 .001 .03 - - skin =open-high @3'
const knot='hull 0 .13 -.05 .1 .085 .045 dark =pillow +b @1\nhull 0 .06 -.055 .07 .06 .03 dark =pillow +b @2'
const shoulders='limb-u 0 .33 -.012 .1 .215 .125 cloth @1\nball 0 .19 -.075 .16 .18 .1 cloth +f @1\nball 0 .16 -.075 .185 .21 .1 cloth +b @1'
// A sleeve that hangs like a bag from the forearm: seen from the elbow.
const bag='hull 0 -.13 -.065 .014 .125 .075 cloth =pillow @1'

const sober='17181b 1c1d21 23262b 2b2d33 2f3036 3a3630 2a2420 4a4740',tweed='5b5147 6e6350 4a4438 6b5a42 57564e 3a3f45 454a4c',white='f4f2ec f1eee4 ece7da',summer='d8cdb4 cfc3a4 e4dcc8 bdb294'
const grey='4a4d52 5c6066 3a3d44 6b6e72 2b2f3a 23262b 57544e',faint='f4f2ec e9e4d8 dfe6ea cfd9e2 e6d9c8',deep='23262b 2a2f45 3a2430 2f3a34 4a2c2a 3b3226 17181b 45394a'
const rayon='7a2f38 2f4a63 3f5a4a 6a4a6a b88a5a c9b79a 23262b 8c5a4a',prints='8f3f4f b08a94 7f97a8 a8945a 5f7a64 cbbfa8 7a2f2c 3f5f86 2b2d33 4a4d52 6a5a72',spring='d8bdb4 b9c6c8 cfc29a b5c0ad e6dfcf b98f78 7f97a2 23262b 4a4d52 8a3a34'
const bold='b3312c d9772b e3b23a 3e8f5a 2e6fb0 6a4c93 d6457a 2aa0a4',earth='8a5a2f b0742f 6e4a2c a8863f 7a6a3a 5b4632 c79a52 4a5a3a',neon='e0457b f2d43a 3ab0c8 f4f2ec 7a4fb0 e8552e 2b3f8f'
const ties='1c1d21 2a2f45 5a2028 2f3a34 4a3a2a 6b6e72',silks='7a2028 1c2c55 8a6a2a 2f5a4a 4a4d52 6a3a5a'
const indigo='1f2a40 27344f 2f3036 3a3f45 1c1d21 4a4438',kimono='5a4a6a 7a5a6a 6a7a8a 4a5a4a 8a6a5a 3f4a63 a87a7a 8a8a72 5a2f35',obis='b3863a 8a2f35 d8c9a0 3f5a4a 2b2d33 c2745a'

const row=(name,on,who,share,q)=>({name,on,...(who&&{who}),share,...q})
const men={wearer:1},women={wearer:0}
export const tops=[
 // Men: a shirt is all that is seen of it.
 row('shirt with a stiff collar',[1850,1932],'formal suit',10,{...men,tuck:1,loose:.012,sleeve:1,sleeves:.012,long:.0,cloth:'cotton',colours:white,text:stiff+'\n'+buttons+'\n'+tie,shows:stiff,tie:ties}),
 row('shirt and tie',[1922,1985],'formal suit',10,{...men,tuck:1,loose:.013,sleeve:1,sleeves:.014,long:.0,cloth:'cotton',colours:'f4f2ec f4f2ec e9e4d8 dfe6ea cfd9e2',text:collar+'\n'+buttons+'\n'+longTie,shows:collar,tie:silks}),
 row('waistcoat and shirt sleeves',[1850,1938],'work',9,{...men,tuck:0,fit:.4,loose:.02,sleeve:1,sleeves:.02,long:.03,cloth:'felt',colours:sober+' '+tweed,arms:'e9e4d8 d8d2c4 c8c4b8 b8c0c8',text:vest+'\n'+scarf,shows:scarf,tie:'7a2028 2f4a63 e9e4d8 3a3f45'}),
 row('work shirt with braces',[1850,1955],'work',6,{...men,tuck:1,loose:.02,sleeve:.6,sleeves:.024,long:.0,cloth:'cotton',colours:'d8d2c4 b8c0c8 8f9cab c8c4b8 e9e4d8',text:nape+'\n'+buttons+'\n'+braces,shows:nape,tie:'3a2a20 23262b'}),
 row('open shirt',[1936,1966],'work young',7,{...men,tuck:.8,loose:.02,sleeve:.45,sleeves:.026,long:.03,cloth:'cotton',colours:faint+' 9fb3a6 c9b79a',text:collar+'\n'+buttons,shows:collar}),
 row('pullover over a shirt',[1922,1965],'young work',4,{...men,tuck:0,loose:.02,sleeve:1,sleeves:.02,long:.04,cloth:'wool-carpet',colours:tweed+' 5a2f35 2f4a63',text:'hull 0 0 .001 .034 - - inner =open-high @2\n'+nape,shows:collar}),
 row('white t-shirt',[1950,1979],'young',3,{...men,tuck:.9,loose:.008,sleeve:.3,sleeves:.012,long:.03,cloth:'cotton',colours:'f4f2ec'}),
 row('roll-neck',[1958,1979],'young suit',5,{...men,tuck:.4,loose:.012,sleeve:1,sleeves:.01,long:.03,cloth:'felt',colours:'17181b 23262b 5a2f35 b0742f f1eee4 2f4a63',text:'rod 0 .43 -.004 .066 .046 .066 cloth o.8 >.04 @2',shows:'rod 0 .43 -.004 .066 .046 .066 cloth o.8 >.04 @2'}),
 row('knitted polo',[1956,1980],'young work',6,{...men,tuck:.7,loose:.01,sleeve:.34,sleeves:.012,long:.03,cloth:'felt',colours:earth+' '+faint+' 2f4a63',text:collar,shows:collar}),
 row('shirt with a wide collar',[1967,1980],'young work',12,{...men,tuck:.75,fit:1,loose:.008,sleeve:1,sleeves:.012,long:.02,cloth:'cotton',colours:earth+' '+faint+' b3312c 7a4fb0',text:collar+'\n'+buttons+'\nbeam .02 .33 .009 .085 .385 .009 .002 cloth +f drape d.02 | @2',shows:collar}),
 row('loud shirt',[1980,1996],'young work',8,{...men,tuck:.5,loose:.032,sleeve:.5,sleeves:.04,long:.05,cloth:'cotton',colours:neon+' '+faint,text:collar+'\n'+buttons,shows:collar}),
 row('sweatshirt',[1974,1999],'young work',7,{loose:.03,sleeve:1,sleeves:.034,long:.04,cloth:'cotton',colours:'8a8d90 8a8d90 '+neon+' 2b3f8f',text:'rod 0 .402 -.01 .068 .014 .066 cloth o.8 >.06 @3'}),
 // Women, to 1918: a blouse and a skirt, or both in one cloth.
 row('bodice',[1850,1893],'lady plain',12,{...women,tuck:1,fit:1,loose:.008,sleeve:1,sleeves:.012,long:.0,cloth:'silk',colours:deep,match:1,text:yoke+'\n'+buttons,shows:yoke}),
 row('bodice with leg-of-mutton sleeves',[1892,1899],'lady plain',14,{...women,tuck:1,fit:1,loose:.012,sleeve:1,sleeves:.012,long:.0,cloth:'silk',colours:deep+' '+rayon,match:.6,text:yoke+'\n'+puff(.105,.33)+'\n'+pouter,shows:yoke}),
 row('shirtwaist',[1890,1917],'lady plain work',16,{...women,tuck:1,fit:1,loose:.014,sleeve:1,sleeves:.022,long:.0,cloth:'cotton',colours:'f4f2ec f4f2ec f1eee4 e9e4d8 dfe6ea',text:yoke+'\n'+pouter+'\n'+puff(.062)+'\n'+buttons,shows:yoke+'\n'+jabot}),
 row('house dress and apron',[1850,1919],'work',10,{...women,tuck:1,fit:1,loose:.014,sleeve:.75,sleeves:.026,long:.0,cloth:'cotton',colours:'4a5568 5b5147 6a4a4a 3f4a44 6e6e78 2a2f45',match:1,text:nape+'\n'+buttons,shows:nape}),
 row('lingerie dress',[1899,1916],'lady',6,{...women,warmth:[0,2],tuck:1,fit:1,loose:.012,sleeve:.8,sleeves:.026,long:.0,cloth:'cotton',colours:'f4f2ec f4f2ec f0e6da e6e2ec',match:1,text:yoke+'\n'+pouter+'\n'+puff(.055),shows:yoke}),
 row('narrow dress with a high waist',[1909,1919],'lady plain',9,{...women,tuck:0,fit:.4,loose:.016,sleeve:.85,sleeves:.018,long:.06,cloth:'silk',colours:deep+' '+rayon,match:1,text:'hull 0 0 .002 .05 - - inner =open-high @2\n'+nape,shows:nape,bands:[[.09,.018,.004,2]]}),
 // The straight line of the twenties, with its waist on the hips.
 row('straight dress',[1920,1930],'lady plain young',26,{...women,tuck:0,fit:0,loose:.026,sleeve:.9,sleeves:.014,long:.2,cloth:'silk',colours:rayon+' '+spring+' 23262b',match:1,text:'hull 0 0 .002 .05 - - inner =open-high @2\n'+nape,shows:nape,bands:[[-.12,.022,.005,2]]}),
 row('straight summer dress',[1921,1930],'lady young',12,{...women,warmth:[0,2],tuck:0,fit:0,loose:.024,sleeve:.12,sleeves:.012,long:.2,cloth:'silk',colours:spring+' '+faint,match:1,bands:[[-.12,.018,.006,2]]}),
 row('jumper',[1919,1934],'plain young work',10,{...women,tuck:0,fit:.1,loose:.022,sleeve:1,sleeves:.014,long:.16,cloth:'felt',colours:rayon+' b5ab9b d8d2c4',text:'hull 0 0 .002 .045 - - inner =open-high @2',bands:[[-.1,.014,.004,3]]}),
 row('day dress',[1929,1949],'lady plain work',26,{...women,tuck:1,fit:1,loose:.01,sleeve:.6,sleeves:.018,long:.0,cloth:'silk',colours:rayon+' '+prints,match:1,text:collar+'\n'+buttons+'\n'+puff(.045,.36),shows:collar}),
 row('dress with square shoulders',[1937,1948],'lady plain young',24,{...women,tuck:1,fit:1,loose:.01,sleeve:.42,sleeves:.026,long:.0,cloth:'silk',colours:prints+' '+rayon,match:1,text:collar+'\n'+buttons+'\n'+pads(.034,.03),shows:collar}),
 row('blouse',[1919,1979],'plain work young lady',14,{...women,tuck:1,fit:1,loose:.013,sleeve:.7,sleeves:.018,long:.0,cloth:'silk',colours:faint+' e8c4c0 9fc0d4 e3c96a',text:collar+'\n'+buttons,shows:collar}),
 row('sweater set',[1938,1967],'young plain',9,{...women,warmth:[1,4],tuck:.6,fit:1,loose:.01,sleeve:1,sleeves:.01,long:.03,cloth:'felt',colours:spring+' 5a2f35 2f4a63',text:'rod 0 .402 -.01 .064 .012 .062 cloth o.8 >.06 @3\n'+buttons,shows:'rod 0 .402 -.01 .064 .012 .062 cloth o.8 >.06 @3'}),
 row('dress with a full skirt',[1947,1963],'lady young plain',30,{...women,tuck:1,fit:1,loose:.007,sleeve:.3,sleeves:.012,long:.0,cloth:'cotton',colours:prints+' '+spring,match:1,cone:.32,text:collar+'\n'+buttons,shows:collar}),
 row('shift dress',[1960,1973],'lady plain young',30,{...women,tuck:0,fit:.15,loose:.014,sleeve:.3,sleeves:.012,long:.1,cloth:'felt',colours:'e8552e f2c43a f4f2ec 2b3f8f d6457a 7fae8a 23262b e8c4c0 9fc0d4',match:1,text:'rod 0 .4 -.01 .068 .01 .066 cloth2 o.8 >.06 @3'}),
 row('housecoat',[1950,1978],'work plain',8,{...women,tuck:0,fit:.4,loose:.02,sleeve:.4,sleeves:.02,long:.1,cloth:'cotton',colours:prints+' 9fb3a6',match:1,text:collar+'\n'+buttons,shows:collar}),
 row('tight sweater',[1967,1981],'young plain',12,{...women,tuck:.7,fit:1,loose:.004,sleeve:1,sleeves:.004,long:.03,cloth:'felt',colours:earth+' b3312c 17181b f1eee4 7a4fb0',text:'rod 0 .402 -.01 .062 .012 .06 cloth o.8 >.06 @3',shows:'rod 0 .402 -.01 .062 .012 .06 cloth o.8 >.06 @3'}),
 row('peasant blouse',[1968,1980],'young plain',8,{...women,tuck:.3,fit:.5,loose:.022,sleeve:.95,sleeves:.034,long:.06,cloth:'cotton',colours:'f4f2ec e9dcc0 '+earth,shows:nape}),
 row('wrap dress',[1972,1984],'lady plain',10,{...women,tuck:1,fit:1,loose:.008,sleeve:.9,sleeves:.014,long:.0,cloth:'silk',colours:earth+' 5a2f35 2f5a4a 23262b',match:1,text:'hull 0 0 .002 .045 - - skin =open-high @2\n'+collar}),
 row('blouse with wide shoulders',[1980,1992],'lady plain young',24,{...women,tuck:.8,fit:.8,loose:.022,sleeve:1,sleeves:.034,long:.02,cloth:'silk',colours:neon+' '+faint+' 23262b',text:collar+'\n'+pads(.05,.036)+'\n'+buttons,shows:collar}),
 row('dress with wide shoulders',[1981,1991],'lady plain',12,{...women,tuck:1,fit:1,loose:.012,sleeve:.6,sleeves:.034,long:.0,cloth:'silk',colours:'b3312c 2b3f8f 23262b d6457a 2f5a4a f4f2ec',match:1,text:pads(.05,.036)+'\n'+nape}),
 row('long pullover',[1981,1994],'young',12,{tuck:0,fit:0,loose:.04,sleeve:1,sleeves:.044,long:.12,cloth:'wool-carpet',colours:neon+' '+earth+' 23262b f4f2ec',text:'rod 0 .402 -.01 .074 .016 .072 cloth o.8 >.06 @3'}),
 // Children.
 row('sailor blouse',[1870,1939],'child',14,{tuck:.3,loose:.02,sleeve:1,sleeves:.02,long:.04,cloth:'cotton',colours:'f4f2ec f4f2ec 1c2c44 2a2f45',second:'1c2c44 1c2c44 2f4a63',text:sailor,tie:'7a2028 1c1d21'}),
 row('smock',[1850,1962],'child',9,{tuck:0,fit:0,loose:.026,sleeve:1,sleeves:.022,long:.24,flare:.05,cloth:'cotton',colours:'1c1d21 23262b 2f3a4a 4a4d50 5b6470',text:buttons+'\nrod 0 .405 -.012 .07 .014 .068 inner o.8 >.1 @2'}),
 row('knitted jersey',[1890,1979],'child',9,{tuck:.2,loose:.014,sleeve:1,sleeves:.014,long:.04,cloth:'wool-carpet',colours:tweed+' 5a2f35 2f4a63 b3312c',text:'rod 0 .402 -.01 .064 .014 .062 cloth o.8 >.06 @3'}),
 row('shirt of a child',[1920,2009],'child',8,{tuck:.7,loose:.014,sleeve:.4,sleeves:.018,long:.03,cloth:'cotton',colours:faint+' 9fc0d4 e3c96a',text:collar+'\n'+buttons,shows:collar}),
 row('frock of a girl',[1850,1975],'child',16,{...women,tuck:0,fit:.3,loose:.016,sleeve:.4,sleeves:.03,long:.1,cloth:'cotton',colours:'f4f2ec e8c4c0 9fc0d4 e9dcae 7a5a6a b3312c',match:1,text:puff(.04,.35)+'\nrod 0 .4 -.012 .072 .012 .07 inner o.8 >.1 @2'}),
 // Japanese dress.
 row('kimono of a woman',[1850,2009],'jp',20,{...women,tuck:0,fit:.1,loose:.014,sleeve:.86,sleeves:.03,long:.1,cloth:'silk',colours:kimono,second:'f4f2ec f1eee4 e8c4c0',match:1,text:crossed+'\n'+knot,shows:crossed,cuff:bag,bands:[[.105,.075,.012,1,'dark']],tie:obis}),
 row('kimono of a man',[1850,2009],'jp',20,{...men,tuck:0,fit:0,loose:.02,sleeve:.9,sleeves:.034,long:.1,cloth:'cotton',colours:indigo,second:'f4f2ec 3a3f45 5b5147',match:1,text:crossed,shows:crossed,cuff:bag,bands:[[-.01,.024,.006,2,'dark']],tie:'2b2d33 4a4438 6b6e72'}),
 row('kimono of a child',[1850,2009],'jpchild',20,{tuck:0,fit:0,loose:.02,sleeve:.8,sleeves:.034,long:.1,cloth:'cotton',colours:'4a5a7a 7a4a5a 6a7a5a a85a5a 27344f',second:'f4f2ec',match:1,text:crossed,shows:crossed,cuff:bag,bands:[[.05,.045,.008,1,'dark']],tie:obis}),
 row('school tunic with a stand-up collar',[1886,2009],'pupil',20,{...men,tuck:0,fit:.3,loose:.018,sleeve:1,sleeves:.018,long:.08,cloth:'felt',colours:'17181b 17181b 1c1d28',second:'b39a5a',text:'rod 0 .418 -.008 .066 .03 .064 cloth o.8 >.05 @2\nball 0 .34 .002 .006 .006 .003 cloth2 +f @3\nball 0 .24 .002 .006 .006 .003 cloth2 +f @3\nball 0 .14 .002 .006 .006 .003 cloth2 +f @3'}),
 row('sailor suit of a pupil',[1921,2009],'pupil',20,{...women,tuck:0,fit:.4,loose:.016,sleeve:1,sleeves:.018,long:.05,cloth:'cotton',colours:'1c2c44 1c2c44 f4f2ec',second:'1c2c44 f4f2ec 2f4a63',text:sailor,tie:'7a2028 b3312c 1c1d21'}),
]
export const overs=[
 row('frock coat',[1850,1912],'formal',14,{...men,fit:.9,loose:.026,sleeve:.98,sleeves:.018,long:.5,flare:.05,cloth:'felt',colours:'17181b 17181b 1c1d21 23262b',text:high+'\n'+tie+'\n'+double,tie:ties}),
 row('morning coat',[1880,1925],'formal',9,{...men,fit:.9,loose:.024,sleeve:.98,sleeves:.016,long:.4,flare:.03,cloth:'felt',colours:'17181b 1c1d21 3a3d44',text:three+'\n'+tie,tie:ties+' 8a8d90'}),
 row('sack suit with a waistcoat',[1860,1927],'suit',20,{...men,suit:.8,fit:.35,loose:.026,sleeve:.98,sleeves:.018,long:.17,flare:.012,cloth:'felt',colours:sober+' '+tweed,text:three+'\n'+tie,tie:ties}),
 row('linen suit',[1880,1955],'formal suit',5,{...men,warmth:[0,1],suit:1,fit:.4,loose:.026,sleeve:.98,sleeves:.02,long:.17,flare:.012,cloth:'linen',colours:summer,text:lapels+'\n'+longTie,tie:silks}),
 row('worn jacket',[1850,1955],'work',18,{...men,suit:.25,fit:.15,loose:.032,sleeve:.96,sleeves:.026,long:.15,flare:.02,cloth:'felt',colours:tweed+' '+sober,text:lapels+'\n'+scarf,tie:'7a2028 2f4a63 e9e4d8 4a4740'}),
 row('blue jacket of a worker',[1880,1985],'work',8,{...men,suit:.8,fit:.1,loose:.03,sleeve:.98,sleeves:.026,long:.14,flare:.01,cloth:'denim',colours:'3a4f78 4a628c 2f4066 5b7090',text:collar+'\n'+buttons}),
 row('three-piece suit',[1921,1942],'formal suit',20,{...men,suit:.92,fit:.6,loose:.028,sleeve:.98,sleeves:.022,long:.16,flare:.012,cloth:'felt',colours:grey+' '+tweed,text:three+'\n'+tie,tie:silks}),
 row('double-breasted suit',[1930,1958],'formal suit',18,{...men,suit:.95,fit:.45,loose:.034,sleeve:.98,sleeves:.026,long:.18,flare:.012,cloth:'felt',colours:grey,text:lapels+'\n'+longTie+'\n'+double+'\n'+pads(.034,.026),tie:silks}),
 row('loose suit',[1946,1961],'formal suit',18,{...men,suit:.85,fit:.15,loose:.036,sleeve:.98,sleeves:.026,long:.18,flare:.01,cloth:'felt',colours:grey+' 8a8478 6e6350',text:lapels+'\n'+longTie,tie:silks}),
 row('narrow suit',[1958,1970],'formal suit young',22,{...men,suit:.9,fit:.5,loose:.018,sleeve:.97,sleeves:.012,long:.13,flare:.004,cloth:'felt',colours:grey+' 17181b',text:high+'\n'+slim,tie:'17181b 23262b 5a2f35 2f4a63'}),
 row('suit with wide lapels',[1968,1980],'formal suit',22,{...men,suit:.8,fit:.9,loose:.02,sleeve:.98,sleeves:.014,long:.18,flare:.03,cloth:'felt',colours:'5b4632 8a6a42 4a4d52 2b2f3a a8906a 6e6350',text:'hull 0 0 0 .098 - - cloth2 =open @2\nhull 0 0 .003 .05 - - inner =open @2\n'+wideTie,tie:earth+' 7a2028'}),
 row('suit with wide shoulders',[1980,1993],'formal suit',24,{...men,suit:.9,fit:.1,loose:.04,sleeve:.98,sleeves:.034,long:.19,flare:.006,cloth:'felt',colours:'5c6066 3a3d44 2b2f3a 8a8d90 b5ab9b 23262b',text:lapels+'\n'+longTie+'\n'+pads(.044,.034),tie:'7a2028 2b3f8f 23262b e3b23a'}),
 row('gabardine blouson',[1936,1968],'work young',10,{...men,warmth:[0,3],fit:0,loose:.036,sleeve:.98,sleeves:.034,long:.0,cloth:'cotton',colours:'b39a72 8a7a5a 6b6e72 7a8a86 5a4a3a',text:collar+'\nbeam 0 -.012 .001 0 .38 .001 .002 dark +f drape d.0035 @3'}),
 row('leather jacket',[1928,2009],'young work',4,{...men,warmth:[1,3],fit:.2,loose:.026,sleeve:1,sleeves:.02,long:.0,cloth:'leather-black',colours:'1a1a1c 1a1a1c 3a2a22 4a3020',text:lapels}),
 row('leather jacket with wide lapels',[1968,1981],'young',8,{warmth:[1,3],fit:.9,loose:.018,sleeve:1,sleeves:.014,long:.13,flare:.02,cloth:'leather-brown',colours:'5a3420 7a4a28 3a2418 1a1a1c',text:lapels+'\n'+collar}),
 row('denim jacket',[1957,2009],'young work',8,{warmth:[1,3],loose:.022,sleeve:.98,sleeves:.02,long:.0,cloth:'denim',colours:'3d5a80 5b7896 7f9ab4 2b3f5c',text:collar+'\n'+buttons}),
 row('anorak',[1965,1990],'young work child',8,{warmth:[2,4],loose:.036,sleeve:1,sleeves:.03,long:.1,cloth:'silk',colours:'1c2c55 b3312c 4a5a3a d9772b 23262b',text:'limb-u 0 .365 -.118 .048 .1 .05 cloth b.12 @1\n'+buttons}),
 row('tracksuit top',[1975,1998],'young',9,{warmth:[0,3],suit:.6,loose:.026,sleeve:1,sleeves:.026,long:.05,cloth:'silk',colours:'2b3f8f b3312c 23262b 3e8f5a 2aa0a4 7a4fb0',second:'f4f2ec',text:'rod 0 .41 -.012 .068 .024 .066 cloth o.8 >.06 @3\nbeam 0 -.012 .001 0 .385 .001 .002 cloth2 +f drape d.004 @3\nbeam .02 .3 .004 .15 .32 .004 .002 cloth2 +f drape d.016 | @2'}),
 row('padded jacket with wide shoulders',[1981,1996],'young work child',10,{warmth:[2,4],loose:.056,sleeve:1,sleeves:.05,long:.06,cloth:'silk',colours:neon+' 1c2c55 23262b',text:'rod 0 .418 -.012 .084 .042 .08 cloth o.7 >.08 @2\n'+pads(.05,.04),bands:[-.03,.05,.13,.21].map(y=>[y,.028,.008,2])}),
 // Coats of men.
 row('long overcoat',[1850,1921],'formal suit',26,{...men,warmth:[2,4],fit:.3,loose:.044,sleeve:1,sleeves:.03,long:.72,flare:.06,cloth:'felt',colours:sober+' 4a4438',text:high+'\n'+scarf+'\n'+double,tie:'f1eee4 4a4d52 17181b'}),
 row('overcoat',[1919,1961],'formal suit work',26,{...men,warmth:[2,4],fit:.15,loose:.05,sleeve:1,sleeves:.036,long:.6,flare:.04,cloth:'felt',colours:grey+' 6e6350 8a7a66 5b5147',text:lapels+'\n'+scarf+'\n'+double,tie:'f1eee4 5a2028 4a4d52 2a2f45'}),
 row('trench coat',[1916,1990],'formal suit',12,{warmth:[1,3],fit:1,loose:.036,sleeve:1,sleeves:.028,long:.55,coat:.96,flare:.05,cloth:'cotton',colours:'c2a878 b39a72 a08a62 8a7a5a',text:lapels,bands:[[-.02,.022,.005,2]]}),
 row('short overcoat',[1958,1979],'formal suit young',18,{...men,warmth:[2,4],fit:.2,loose:.036,sleeve:1,sleeves:.026,long:.4,flare:.02,cloth:'felt',colours:grey+' 8a7a66 b39a72',text:lapels+'\n'+scarf,tie:'5a2028 4a4d52 c79a52'}),
 row('duffel coat',[1948,1982],'young',9,{warmth:[3,4],fit:0,loose:.05,sleeve:1,sleeves:.036,long:.42,coat:.95,flare:.03,cloth:'felt',colours:'a8885a a8885a 1c2c44 3a3d44',text:'limb-u 0 .365 -.118 .05 .11 .055 cloth b.12 @1\nlimb-u 0 .27 .006 .008 .04 .008 dark +f @3\nlimb-u 0 .15 .006 .008 .04 .008 dark +f @3'}),
 row('long loose overcoat',[1980,1994],'formal suit lady plain',20,{warmth:[2,4],fit:0,loose:.056,sleeve:1,sleeves:.044,long:.62,coat:1.04,flare:.03,cloth:'felt',colours:'4a4d52 23262b 8a8478 b39a72 5a2f35 2b3f6a',text:lapels+'\n'+pads(.052,.036)}),
 // Coats and jackets of women.
 row('mantle',[1850,1892],'lady plain',22,{...women,warmth:[1,4],fit:.8,loose:.03,sleeve:.9,sleeves:.04,long:.4,coat:.55,flare:.14,cloth:'felt',colours:sober+' 4a2c2a 2f3a34',text:shoulders+'\n'+fur,tie:'17181b 3a2a20'}),
 row('tailored jacket',[1888,1909],'lady plain',26,{...women,suit:.85,fit:1,loose:.02,sleeve:1,sleeves:.018,long:.1,coat:.16,flare:.05,cloth:'felt',colours:deep+' 5b5147 6b6350 4a4d52',text:high+'\n'+jabot+'\n'+puff(.058)}),
 row('long tailored jacket',[1907,1920],'lady plain',26,{...women,suit:.9,fit:.5,loose:.024,sleeve:1,sleeves:.018,long:.3,coat:.42,flare:.03,cloth:'felt',colours:deep+' 5b5147 6b6350 8a7a66 4a4d52',text:lapels+'\n'+jabot,bands:[[-.03,.016,.004,3]]}),
 row('long coat',[1896,1921],'lady plain work',18,{...women,warmth:[2,4],fit:.4,loose:.04,sleeve:1,sleeves:.03,long:.5,coat:.9,flare:.06,cloth:'felt',colours:deep+' 5b5147 4a4d52',text:fur,tie:'17181b 3a2a20 6e5a44'}),
 row('shawl',[1850,1932],'work',24,{...women,fit:.6,loose:.02,sleeve:.45,sleeves:.05,long:.1,cloth:'wool-carpet',colours:'3a3630 4a4740 5b5147 6a4a4a 2b2d33 7a6a5a',text:shoulders}),
 row('wrapped coat with a fur collar',[1919,1933],'lady plain young',30,{...women,warmth:[1,4],fit:0,loose:.044,sleeve:1,sleeves:.03,long:.5,coat:.97,flare:.0,cloth:'felt',colours:rayon+' 5b5147 8a7a66 23262b',text:fur,tie:'3a2a20 6e5a44 17181b a89070'}),
 row('cardigan',[1919,2005],'plain young work',9,{...women,warmth:[1,3],fit:.4,loose:.02,sleeve:1,sleeves:.018,long:.12,coat:.24,flare:.0,cloth:'wool-carpet',colours:rayon+' b5ab9b e8c4c0',text:buttons+'\nhull 0 0 .002 .045 - - inner =open @2'}),
 row('belted coat',[1931,1941],'lady plain work',26,{...women,warmth:[2,4],fit:1,loose:.03,sleeve:1,sleeves:.022,long:.5,coat:.98,flare:.05,cloth:'felt',colours:rayon+' 5b5147 4a4d52',text:lapels,bands:[[-.0,.018,.005,2]]}),
 row('costume with square shoulders',[1936,1949],'lady plain young',26,{...women,suit:.75,fit:1,loose:.02,sleeve:1,sleeves:.018,long:.16,coat:.3,flare:.02,cloth:'felt',colours:grey+' 6e6350 5a2f35 2f4a63 8a7a5a',text:lapels+'\n'+pads(.042,.034)}),
 row('coat with square shoulders',[1938,1948],'lady plain work',22,{...women,warmth:[2,4],fit:.6,loose:.036,sleeve:1,sleeves:.026,long:.5,coat:1.0,flare:.04,cloth:'felt',colours:grey+' 8a7a66 5a2f35 6e6350',text:lapels+'\n'+pads(.046,.036)}),
 row('fitted costume',[1947,1963],'lady plain',22,{...women,suit:.8,fit:1,loose:.016,sleeve:.85,sleeves:.014,long:.1,coat:.2,flare:.035,cloth:'felt',colours:grey+' b5ab9b 86a8b8 d9a88f 5a2f35',text:high}),
 row('swing coat',[1947,1964],'lady plain young',26,{...women,warmth:[2,4],fit:0,loose:.05,sleeve:.92,sleeves:.044,long:.5,coat:1.0,flare:.12,cloth:'felt',colours:'b3312c c2a878 86a8b8 4a4d52 e9dcae 3f5a4a 23262b d9a88f',text:'rod 0 .41 -.012 .088 .026 .084 cloth o.7 >.2 @2\n'+buttons}),
 row('short coat',[1960,1975],'lady plain young',28,{...women,warmth:[2,4],fit:.1,loose:.03,sleeve:.96,sleeves:.022,long:.45,coat:1.0,flare:.05,cloth:'felt',colours:'f4f2ec b3312c f2c43a 2b3f8f 7fae8a c2a878 23262b d6457a',text:'rod 0 .41 -.012 .078 .022 .076 cloth o.7 >.1 @2\n'+double}),
 row('long coat of the seventies',[1968,1981],'lady plain young',22,{...women,warmth:[2,4],fit:1,loose:.026,sleeve:1,sleeves:.02,long:.5,coat:1.12,flare:.07,cloth:'felt',colours:earth+' 5a2f35 23262b',text:lapels+'\n'+fur,tie:'6e5a44 a89070 3a2a20'}),
 row('jacket with wide shoulders',[1980,1993],'lady plain young',28,{...women,suit:.4,fit:.2,loose:.034,sleeve:.95,sleeves:.032,long:.18,coat:.34,flare:.004,cloth:'felt',colours:'b3312c 2b3f8f 23262b f4f2ec 8a8d90 d6457a e3b23a',text:lapels+'\n'+pads(.054,.04)}),
 // Children and Japan.
 row('short jacket of a boy',[1850,1965],'child',16,{...men,suit:.6,fit:.2,loose:.024,sleeve:.98,sleeves:.018,long:.1,cloth:'felt',colours:tweed+' '+sober+' 1c2c44',text:high+'\nrod 0 .405 -.01 .082 .012 .08 inner o.8 >.3 @2'}),
 row('coat of a child',[1850,1980],'child',14,{warmth:[2,4],fit:.3,loose:.034,sleeve:1,sleeves:.026,long:.42,coat:.98,flare:.05,cloth:'felt',colours:'1c2c44 5a2f35 8a7a66 4a4d52 b3312c 3f5a4a',text:nape+'\n'+double}),
 row('haori',[1850,2009],'jp',24,{fit:0,loose:.03,sleeve:.94,sleeves:.042,long:.42,coat:.55,flare:.01,cloth:'silk',colours:indigo+' 3a2f3a',text:'hull 0 0 0 .05 - - inner =open @2\n'+nape,cuff:bag}),
 row('cloak over a kimono',[1880,1950],'jp',18,{warmth:[3,4],fit:0,loose:.044,sleeve:.7,sleeves:.06,long:.5,coat:.86,flare:.05,cloth:'felt',colours:'23262b 3a3630 2b2d33 5b5147',text:shoulders}),
 row('padded jacket of a child',[1850,1960],'jpchild',14,{warmth:[2,4],fit:0,loose:.044,sleeve:.94,sleeves:.05,long:.2,coat:.3,flare:.0,cloth:'cotton',colours:'4a5a7a 7a4a5a 5b5147 a85a5a',text:nape}),
]
const divided={belt:false,loose:.018,leg:.92,wide:.09,cloth:'felt'}
export const bottoms=[
 row('dark trousers',[1850,1924],'formal suit',12,{...men,loose:.012,leg:1,wide:.022,cloth:'felt',colours:sober+' 4a4d52'}),
 row('striped trousers',[1850,1930],'formal',9,{...men,loose:.012,leg:1,wide:.022,cloth:'felt',colours:'5c6066 4a4d52 6b6e72'}),
 row('corduroys',[1850,1955],'work',14,{...men,loose:.018,leg:.98,wide:.034,cloth:'wool-carpet',colours:'6b5a42 5b4a36 4a4438 3a3630 57564e 7a6a50'}),
 row('wide flannels',[1922,1960],'formal suit work young',16,{...men,loose:.022,leg:1.01,wide:.056,cloth:'felt',colours:grey+' 8a8478 6e6350'}),
 row('narrow trousers',[1957,1971],'formal suit young work',18,{...men,loose:.008,leg:.98,wide:.012,cloth:'felt',colours:grey+' 17181b 8a7a5a'}),
 row('jeans with turned-up hems',[1950,1967],'young work',9,{...men,loose:.012,leg:.96,wide:.028,cloth:'denim',colours:'22304a 2b3a55 3d5a80'}),
 row('bell-bottoms',[1967,1980],'young plain work',26,{loose:.003,leg:1.03,wide:.095,cloth:'denim',colours:'3d5a80 5b7896 2b3a55 8a5a2f 6e4a2c 7a2028'}),
 row('flared trousers',[1967,1981],'formal suit work lady plain',18,{loose:.006,leg:1.02,wide:.07,cloth:'felt',colours:'5b4632 8a6a42 4a4d52 2b2f3a a8906a 23262b'}),
 row('straight jeans',[1965,2009],'young work plain',20,{loose:.008,leg:.99,wide:.024,cloth:'denim',colours:'2b3a55 3d5a80 5b7896'}),
 row('faded jeans',[1979,1999],'young work plain',26,{loose:.02,leg:.97,wide:.012,cloth:'denim',colours:'8fa9c2 a9bccd 7f9ab4 5b7896'}),
 row('pleated trousers',[1978,1996],'formal suit lady plain young',18,{loose:.034,leg:.99,wide:.02,cloth:'felt',colours:'8a8d90 5c6066 b5ab9b 2b2f3a 23262b d8d2c4'}),
 row('stirrup leggings',[1983,1994],'young',12,{...women,belt:false,loose:.002,leg:1,wide:.003,cloth:'silk',colours:'17181b 17181b 2b3f8f d6457a'}),
 row('slacks',[1931,1966],'young work plain lady',12,{...women,loose:.018,leg:.99,wide:.045,cloth:'felt',colours:grey+' 6e6350 1c2c44'}),
 row('capri trousers',[1952,1967],'young plain',9,{...women,warmth:[0,2],loose:.006,leg:.8,wide:.014,cloth:'cotton',colours:'23262b b3312c 9fc0d4 e9dcae 3f5a4a'}),
 // Skirts. How long they are follows the count above.
 row('crinoline',[1850,1868],'lady plain',20,{...women,belt:false,loose:.006,leg:0,skirt:{long:.5,flare:.14},cone:.62,cloth:'silk',colours:deep+' '+rayon}),
 row('gathered skirt',[1850,1892],'work plain',12,{...women,belt:false,loose:.006,leg:0,skirt:{long:.5,flare:.14},cone:.34,cloth:'cotton',colours:'4a4740 3a3630 5b5147 4a5568 2b2d33 6a4a4a'}),
 row('skirt with a bustle',[1869,1890],'lady plain',24,{...women,belt:false,loose:.006,leg:0,skirt:{long:.5,flare:.11},cloth:'silk',colours:deep,back:'ball 0 .04 -.15 .13 .1 .12 cloth @1\nlimb 0 -.22 -.17 .15 .2 .1 cloth >-.2 @1'}),
 row('gored skirt',[1890,1910],'lady plain work',26,{...women,belt:false,loose:.006,leg:0,skirt:{long:.5,flare:.15},trail:.36,cloth:'felt',colours:sober+' '+deep+' 5b5147 4a4d52',back:'ball 0 .0 -.075 .155 .11 .085 cloth @1'}),
 row('narrow skirt',[1909,1920],'lady plain work',26,{...women,belt:false,loose:.006,leg:0,skirt:{long:.5,flare:.02},cloth:'felt',colours:deep+' 5b5147 4a4d52 6b6350'}),
 row('wide wartime skirt',[1915,1920],'lady plain young',14,{...women,belt:false,loose:.006,leg:0,skirt:{long:.5,flare:.12},cloth:'felt',colours:deep+' 5b5147 8a7a66'}),
 row('straight skirt',[1919,1931],'lady plain work young',26,{...women,belt:false,loose:.006,leg:0,skirt:{long:.5,flare:.025},cloth:'felt',colours:rayon+' 5b5147 4a4d52'}),
 row('gored skirt of the thirties',[1929,1949],'lady plain work young',26,{...women,belt:false,loose:.006,leg:0,skirt:{long:.5,flare:.075},cloth:'felt',colours:grey+' 6e6350 5a2f35 2f4a63'}),
 row('circle skirt',[1947,1963],'young lady plain',22,{...women,belt:false,loose:.006,leg:0,skirt:{long:.5,flare:.12},cone:.37,cloth:'cotton',colours:prints+' 23262b 1c2c44'}),
 row('pencil skirt',[1947,1964],'lady plain work',15,{...women,belt:false,loose:.006,leg:0,skirt:{long:.5,flare:-.012},cloth:'felt',colours:grey+' 17181b 6e6350'}),
 row('plain skirt',[1960,1996],'lady plain work young',16,{...women,belt:false,loose:.006,leg:0,skirt:{long:.5,flare:.04},cloth:'felt',colours:grey+' 8a7a5a 5a2f35 2f4a63'}),
 row('gathered skirt of the seventies',[1969,1982],'young plain',14,{...women,belt:false,loose:.006,leg:0,skirt:{long:.5,flare:.12},cloth:'cotton',colours:earth+' 7a2028 2b3a55'}),
 row('divided skirt',[1850,1935],'lady plain work young',.001,{...women,...divided,colours:sober+' 5b5147'}),
 // Children.
 row('short trousers',[1850,1972],'child',20,{...men,loose:.014,leg:.44,wide:.02,cloth:'felt',colours:tweed+' 23262b 1c2c44'}),
 row('trousers of a child',[1955,2009],'child',14,{loose:.012,leg:.97,wide:.022,cloth:'denim',colours:'2b3a55 3d5a80 5b7896 6b5a42 5a2f35'}),
 row('skirt of a girl',[1850,2005],'child',16,{...women,belt:false,loose:.006,leg:0,skirt:{long:.4,flare:.08},cloth:'felt',colours:'1c2c44 5a2f35 4a4d52 3f5a4a f4f2ec'}),
 row('leggings under a frock',[1850,1960],'child jpchild',.001,{...women,belt:false,loose:.01,leg:.9,wide:.03,cloth:'cotton',colours:'23262b 4a4740'}),
 // Japan.
 row('hem of a kimono',[1850,2009],'jp jpchild',14,{belt:false,loose:.006,leg:0,skirt:{long:.5,flare:.012},cloth:'silk',colours:kimono}),
 row('hakama',[1850,1945],'jp',5,{...men,belt:false,loose:.006,leg:0,skirt:{long:.5,flare:.09},cloth:'silk',colours:'3a3d44 4a4d52 2b2d33',plain:true}),
 row('hakama to ride in',[1850,2009],'jp jpchild',.001,{belt:false,loose:.02,leg:.9,wide:.08,cloth:'silk',colours:'3a3d44 4a4d52'}),
 row('trousers of a pupil',[1886,2009],'pupil',20,{...men,loose:.012,leg:.99,wide:.026,cloth:'felt',colours:'17181b 1c1d28'}),
 row('pleated skirt of a pupil',[1921,2009],'pupil',20,{...women,belt:false,loose:.006,leg:0,skirt:{long:.5,flare:.07},cloth:'felt',colours:'1c2c44 1c2c44 23262b'}),
 row('trousers of a girl',[1921,2009],'pupil',.001,{...women,loose:.014,leg:.98,wide:.03,cloth:'felt',colours:'1c2c44'}),
]
const sole=(h,c='dark')=>`hull 0 -${(.098-h/2).toFixed(4)} .067 .0475 ${(h/2).toFixed(4)} .1395 ${c} =shoe @2`
const upper=(h,cut=.142)=>`limb-v 0 -${(.098-h).toFixed(3)} .066 .046 ${cut} .037 cloth >.12 b.03\n limb 0 -.045 -.004 .04 .06 .046 cloth @2`
// A shoe with a heel: the foot goes down to its toes.
const heeled=(h,wide=.018)=>`hull 0 -.092 .092 .043 .006 .108 dark =shoe @2\nlimb-v 0 -${(.07-h/4).toFixed(3)} .06 .041 .138 .026 cloth >.16 t${floor(h*220)}\nrod 0 -${(.098-h/2).toFixed(3)} -.03 ${wide} ${(h/2).toFixed(3)} ${wide} dark @2`
export const shoes=[
 row('laced boots',[1850,1925],'formal suit work child pupil',22,{sole:.022,shaft:.16,made:'leather-black',colours:'17181b 17181b 2a1c14 3a2418',text:sole(.022)+'\n'+upper(.042)}),
 row('heavy boots',[1850,1960],'work',18,{...men,sole:.03,shaft:.24,made:'leather-black',colours:'2a1c14 3a2a20 17181b 4a3a2a',text:sole(.03)+'\n'+upper(.048)}),
 row('button boots',[1850,1921],'lady plain work',22,{...women,sole:.034,shaft:.24,made:'leather-black',colours:'17181b 17181b 3a2418',text:heeled(.034)+'\nlimb 0 -.03 0 .036 .06 .042 cloth @2'}),
 row('laced shoes',[1912,2009],'formal suit work child pupil',22,{sole:.02,made:'leather-black',colours:'17181b 17181b 3a2418 5a3420',text:sole(.02)+'\n'+upper(.04)+'\nbox 0 -.09 -.035 .036 .012 .032 dark @3'}),
 row('shoes with a strap',[1916,1938],'lady plain work young child',22,{...women,sole:.036,made:'leather-black',colours:'17181b 3a2418 8a6a4a d8d2c4',text:heeled(.036)+'\nlimb-u 0 -.035 .02 .01 .04 .012 cloth @3'}),
 row('court shoes',[1930,2009],'lady plain young',20,{...women,sole:.045,made:'leather-black',colours:'17181b 3a2418 5a2f35 1c2c44',text:heeled(.045,.013)}),
 row('sturdy shoes of the forties',[1937,1952],'lady plain work young',18,{...women,sole:.036,made:'leather-brown',colours:'3a2418 5a3420 17181b',text:heeled(.036,.024)+'\nlimb 0 -.05 .02 .038 .05 .05 cloth @2'}),
 row('stilettos',[1953,1966],'lady young',12,{...women,sole:.058,made:'leather-black',colours:'17181b b3312c d8d2c4 1c2c44',text:heeled(.058,.007)}),
 row('flat shoes',[1950,2009],'plain work young child pupil',12,{...women,sole:.012,made:'leather-black',colours:'17181b 3a2418 b3312c d8d2c4',text:sole(.012)+'\nlimb-v 0 -.068 .068 .041 .137 .026 cloth >.15\nlimb-v 0 -.055 .03 .035 .1 .028 skin @2'}),
 row('canvas shoes',[1920,1979],'young child',5,{sole:.02,made:'cotton',colours:'f1efe8 23262b 1c2c44',second:'f4f2ec',text:sole(.022,'cloth2')+'\n'+upper(.04)}),
 row('boots to the knee',[1965,1981],'young plain lady',18,{...women,warmth:[1,4],sole:.036,shaft:.86,made:'leather-black',colours:'17181b 3a2418 f4f2ec 7a4a28',text:heeled(.036,.024)+'\nlimb 0 -.03 0 .036 .06 .042 cloth @2'}),
 row('platform shoes',[1970,1979],'young',12,{sole:.06,made:'leather-brown',colours:'5a3420 7a2028 17181b b0742f',text:sole(.05)+'\nlimb-v 0 -.03 .066 .046 .142 .034 cloth >.12\nlimb 0 -.02 -.004 .04 .05 .046 cloth @2'}),
 row('trainers of the eighties',[1977,1999],'young child work',26,{sole:.032,made:'leather-brown',colours:'f4f2ec f4f2ec f1efe8 2b3f8f b3312c 8a8d90',second:'f4f2ec b3312c 2b3f8f',text:sole(.034,'cloth')+'\n'+upper(.05)+'\nhull 0 -.03 .07 .02 .012 .05 cloth2 =pillow t24 @3'}),
 row('slouched boots',[1980,1989],'young lady',10,{...women,warmth:[2,4],sole:.02,shaft:.45,made:'leather-brown',colours:'17181b 8a5a34 d8d2c4',text:sole(.02)+'\n'+upper(.042)}),
 row('geta',[1850,1960],'jp jpchild',20,{sole:.052,made:'pine',colours:'b08a5a 8a6a42 5a4030',second:'f4f2ec f4f2ec 23262b',text:'box 0 -.058 .062 .044 .008 .118 cloth @1\nbox 0 -.08 .115 .042 .016 .01 cloth @2\nbox 0 -.08 .005 .042 .016 .01 cloth @2\nlimb-v 0 -.03 .062 .038 .125 .026 cloth2\nlimb 0 -.015 -.002 .036 .045 .042 cloth2 @2'}),
 row('zori',[1850,2009],'jp jpchild',12,{sole:.024,made:'rattan',colours:'8a7a5a 5a2f35 b39a72',second:'f4f2ec f4f2ec 23262b',text:'hull 0 -.086 .064 .046 .01 .132 cloth =shoe @1\nlimb-v 0 -.055 .062 .038 .126 .027 cloth2\nlimb 0 -.04 -.002 .036 .05 .042 cloth2 @2'}),
]
// Hair. under: what of it is seen below a hat.
const cap=(up=.036,back=-.014,w=.0815,h=.092,l=.1005)=>`ball 0 ${up} ${back} ${w} ${h} ${l} hair`
const fall=(y,w=.09,l=.07,back=-.046)=>`limb 0 ${((.115+y)/2).toFixed(3)} ${back} ${w} ${((.115-y)/2).toFixed(3)} ${l} hair b.04 @1`
const temples='ball 0 .02 -.026 .0795 .062 .0835 hair'
const curls=(y,r,n=7)=>Array.from({length:n},(_,i)=>{const a=(i/(n-1)-.5)*3.9;return `ball ${(-.083*Math.sin(a)).toFixed(3)} ${y} ${(-.02-.078*Math.cos(a)).toFixed(3)} ${r} ${(r*1.1).toFixed(3)} ${r} hair @2`}).join('\n')
export const cuts=[
 row('short with a parting',[1850,1968],null,30,{...men,text:cap(.034,-.0125,.0795,.091,.1)+'\nball -.015 .07 .002 .068 .056 .0955 hair @2\nball .044 .064 -.004 .04 .054 .087 hair @3',under:temples}),
 row('combed back',[1912,1962],null,18,{...men,text:cap(.034,-.014,.079,.09,.1)+'\nball 0 .076 -.004 .068 .05 .097 hair @2',under:temples}),
 row('cropped',[1850,2009],null,7,{...men,text:cap(.033,-.0085,.0785,.0905,.0985),under:temples}),
 row('crew cut',[1942,1966],null,8,{...men,text:cap(.033,-.0085,.0785,.0905,.0985)+'\nrod 0 .108 .008 .06 .02 .078 hair >.1 @2',under:temples}),
 row('receding',[1850,2009],null,9,{...men,from:38,text:'ball 0 .024 -.024 .0805 .08 .0935 hair',under:temples}),
 row('bald with a rim',[1850,2009],null,7,{...men,from:45,text:'ball 0 -.004 -.022 .0805 .062 .086 hair',under:temples}),
 row('quiff',[1953,1964],null,9,{...men,text:cap(.034,-.014,.0805,.091,.101)+'\nball 0 .096 .03 .056 .046 .07 hair @2\nball 0 .1 -.018 .066 .036 .088 hair @3',under:temples}),
 row('mop',[1963,1975],null,20,{...men,text:cap(.038,-.01,.086,.097,.106)+'\nlimb-u 0 .052 .083 .022 .055 .018 hair @2',under:fall(-.03,.086,.07,-.03)}),
 row('over the ears',[1967,1984],null,30,{...men,text:cap(.038,-.013,.087,.096,.104)+'\n'+fall(-.075,.09,.072,-.036)+'\nball -.02 .066 .001 .072 .064 .098 hair @2',under:fall(-.075,.088,.07,-.036)}),
 row('to the shoulders',[1967,1982],null,12,{...men,text:cap(.036,-.016,.0845,.094,.101)+'\n'+fall(-.17,.09,.07),under:fall(-.17,.086,.066)}),
 row('afro',[1967,1983],null,5,{text:'ball 0 .072 -.034 .13 .12 .122 hair\nball 0 .082 -.006 .112 .086 .11 hair @3',under:'ball 0 .02 -.04 .115 .08 .1 hair'}),
 row('short in front and long behind',[1981,1993],null,14,{...men,text:cap(.04,-.012,.085,.096,.104)+'\n'+fall(-.15,.066,.056,-.05)+'\nball 0 .09 .012 .066 .052 .086 hair @2',under:fall(-.15,.066,.056,-.05)}),
 row('high top',[1984,1995],null,5,{...men,text:cap(.033,-.0085,.0785,.0905,.0985)+'\nrod 0 .13 -.01 .076 .052 .088 hair >-.05 @1',under:temples}),
 row('blow-dried',[1977,1992],null,16,{...men,text:cap(.042,-.012,.09,.1,.107)+'\nball -.012 .08 .012 .074 .062 .092 hair @2',under:temples}),
 row('centre parting with a low knot',[1850,1892],null,24,{...women,text:cap(.032,-.014,.081,.09,.1)+'\nball .042 .044 -.01 .046 .074 .094 hair | @2\nball 0 -.012 -.112 .048 .042 .036 hair @1',under:'ball 0 -.0 -.03 .083 .06 .08 hair\nball 0 -.03 -.1 .045 .04 .036 hair @1'}),
 row('swept up',[1889,1914],null,34,{...women,text:cap(.046,-.01,.097,.094,.112)+'\nlimb-u 0 .108 .044 .034 .058 .034 hair @1\nball 0 .15 -.024 .044 .034 .046 hair @1',under:'ball 0 .032 -.012 .101 .062 .114 hair'}),
 row('low knot',[1908,1948],null,14,{...women,text:cap(.036,-.013,.0835,.092,.101)+'\nball 0 -.004 -.112 .042 .038 .034 hair @1\nball -.016 .06 .003 .07 .064 .096 hair @2',under:'ball 0 .004 -.024 .086 .062 .086 hair\nball 0 -.03 -.1 .042 .036 .034 hair @1'}),
 row('shingled bob',[1921,1933],null,40,{...women,till:58,text:cap(.034,-.012,.083,.092,.1)+'\n'+fall(-.05,.089,.074,-.026)+'\nlimb-u 0 .046 .083 .02 .05 .014 hair @2',under:fall(-.052,.087,.072,-.024)}),
 row('waved',[1928,1942],null,34,{...women,text:cap(.034,-.012,.083,.092,.1)+'\n'+fall(-.06,.088,.074,-.034)+'\n'+curls(-.05,.022),under:fall(-.055,.086,.07,-.034)+'\n'+curls(-.05,.022)}),
 row('rolled',[1938,1950],null,30,{...women,text:cap(.034,-.014,.083,.092,.1)+'\nlimb-v .042 .118 .012 .03 .06 .03 hair | @1\n'+fall(-.12,.088,.07,-.044)+'\nlimb-u 0 -.115 -.082 .03 .075 .03 hair @2',under:fall(-.12,.086,.068,-.044)}),
 row('short and set',[1946,1967],null,34,{...women,text:cap(.038,-.012,.088,.096,.104)+'\n'+curls(-.022,.034)+'\nlimb-u -.01 .078 .07 .026 .05 .026 hair @2',under:curls(-.022,.033)}),
 row('ponytail',[1952,2009],null,8,{...women,till:32,text:cap(.034,-.0115,.0795,.0915,.1)+'\nball 0 .055 -.112 .02 .02 .02 hair @2\nlimb 0 -.035 -.135 .026 .1 .03 hair >.3 t8 @1',under:'limb 0 -.06 -.125 .026 .09 .03 hair >.3 t8 @1'}),
 row('backcombed',[1959,1969],null,24,{...women,text:cap(.052,-.02,.092,.108,.108)+'\nball 0 .118 -.034 .078 .07 .084 hair @1\n'+curls(-.03,.028),under:fall(-.06,.092,.076,-.034)}),
 row('sharp bob',[1964,1974],null,22,{...women,text:cap(.038,-.012,.088,.096,.104)+'\n'+fall(-.085,.094,.082,-.026)+'\nlimb-u 0 .042 .083 .024 .054 .015 hair @2',under:fall(-.085,.092,.08,-.028)}),
 row('long and straight',[1966,2009],null,20,{...women,till:48,text:cap(.032,-.018,.082,.093,.1)+'\n'+fall(-.26)+'\nball .043 .042 -.01 .047 .088 .097 hair | @2\nlimb .072 -.09 -.012 .015 .13 .034 hair | @3',under:fall(-.26,.086,.066,-.048)}),
 row('feathered',[1975,1986],null,24,{...women,text:cap(.038,-.012,.09,.098,.104)+'\n'+fall(-.15,.098,.074,-.04)+'\nlimb-v .082 .012 .01 .022 .06 .03 hair | @2',under:fall(-.15,.094,.072,-.04)}),
 row('permed',[1979,1993],null,34,{...women,text:'ball 0 .05 -.03 .122 .108 .118 hair\n'+fall(-.14,.118,.084,-.044)+'\n'+curls(-.09,.042)+'\nlimb-u 0 .088 .062 .03 .064 .03 hair @2',under:fall(-.14,.114,.08,-.044)}),
 row('short',[1968,2009],null,14,{...women,text:cap(.036,-.012,.0835,.094,.102)+'\nball -.014 .064 .003 .07 .064 .0955 hair @2',under:temples}),
 row('bob',[1985,2009],null,16,{...women,text:cap(.036,-.014,.0845,.095,.101)+'\n'+fall(-.1,.094,.082,-.036),under:fall(-.1,.09,.078,-.038)}),
 row('put up in the Japanese way',[1850,1938],'jp',44,{...women,text:cap(.046,-.012,.094,.094,.11)+'\nball .07 .008 -.028 .034 .058 .056 hair | @2\nball 0 .135 -.05 .046 .036 .05 hair @1\nlimb-u 0 .105 .046 .03 .052 .03 hair @2',under:'ball 0 .02 -.02 .1 .07 .1 hair'}),
]
export const beards=[
 row('full beard',[1850,2009],'beard',10,{text:'limb 0 -.084 .036 .061 .062 .058 hair b.05 @2\nlimb-u 0 -.043 .0885 .0075 .03 .009 hair @3'}),
 row('pointed beard',[1850,1935],'beard',7,{text:'limb 0 -.098 .054 .036 .05 .036 hair >-.3 @2\nlimb-u 0 -.043 .0895 .007 .031 .009 hair @3'}),
 row('trimmed beard',[1880,2009],'beard',6,{text:'limb 0 -.07 .038 .0605 .046 .058 hair b.05 @2\nlimb-u 0 -.043 .0885 .006 .028 .008 hair @3'}),
 row('full moustache',[1850,1925],'moustache',12,{text:'limb-u 0 -.044 .091 .0085 .034 .0105 hair @2'}),
 row('trimmed moustache',[1908,2009],'moustache',12,{text:'limb-u 0 -.044 .09 .0055 .025 .0075 hair @3'}),
 row('drooping moustache',[1968,1986],'moustache',12,{text:'limb-u 0 -.044 .09 .008 .03 .01 hair @2\nlimb .029 -.064 .082 .006 .02 .007 hair | @3'}),
 row('side whiskers',[1850,1915],'whiskers',10,{text:'limb .064 -.04 .022 .014 .05 .026 hair | @2\nlimb-u 0 -.044 .09 .007 .03 .009 hair @3'}),
 row('sideburns',[1966,1981],'whiskers',10,{text:'limb .0705 -.03 .018 .008 .036 .016 hair | @2'}),
]
const crown=(y,w,h,l,more='')=>`rod 0 ${y} -.008 ${w} ${h} ${l} hat${more}`,brim=(y,w,l,h=.005,more='')=>`rod 0 ${y} -.004 ${w} ${h} ${l} hat${more}`,ribbon=(y,w,l,h=.012)=>`rod 0 ${y} -.008 ${w} ${h} ${l} hat2 @2`
export const hats=[
 row('top hat',[1850,1914],'formal',18,{...men,made:'silk',colours:'17181b 17181b 1c1d21',second:'1c1d21',text:crown(.162,.087,.078,.105,' >-.05')+'\n'+brim(.086,.124,.146)+'\n'+ribbon(.102,.0885,.1065)}),
 row('top hat',[1850,1882],'suit',12,{...men,made:'silk',colours:'17181b 1c1d21 3a3630',second:'1c1d21',text:crown(.162,.087,.078,.105,' >-.05')+'\n'+brim(.086,.124,.146)+'\n'+ribbon(.102,.0885,.1065)}),
 // What working men had before the flat cap and the bowler.
 row('soft cap with a peak',[1850,1892],'work young child',26,{...men,made:'felt',colours:'23262b 3a3630 4a4438 1c2338',text:'ball 0 .07 -.012 .092 .058 .108 hat\nrod 0 .05 -.006 .0885 .016 .107 hat\nlimb-v 0 .05 .112 .056 .036 .006 hat t18 @1'}),
 row('wide soft felt hat',[1850,1906],'work suit young',13,{...men,made:'felt',colours:'3a3630 4a4438 5b5147 23262b',second:'17181b',text:crown(.108,.088,.046,.106,' >.12')+'\n'+brim(.066,.158,.172)+'\n'+ribbon(.08,.0895,.1085)}),
 row('bowler',[1860,1938],'suit formal work',22,{...men,made:'felt',colours:'17181b 17181b 23262b 3a2a20',second:'17181b',text:'ball 0 .082 -.008 .0875 .076 .106 hat\n'+brim(.07,.118,.138,.006)+'\n'+ribbon(.084,.0885,.107)}),
 row('homburg',[1885,1955],'formal suit',10,{...men,made:'felt',colours:'3a3d44 23262b 4a4438 17181b',second:'17181b',text:crown(.116,.087,.05,.106,' >.1')+'\n'+brim(.069,.13,.15,.006)+'\n'+ribbon(.082,.0895,.108,.014)}),
 row('flat cap',[1880,2009],'work child',30,{...men,made:'felt',colours:tweed+' 23262b 3a3630',text:'ball 0 .06 -.01 .085 .062 .103 hat\nrod 0 .102 .0 .108 .017 .128 hat >.24 t6\nlimb-v 0 .072 .1 .056 .042 .007 hat t16 @1'}),
 row('straw boater',[1880,1930],'suit formal young plain lady child',26,{warmth:[0,1],made:'rattan',colours:'d9c08a e3cf9c',second:'1c1d21 1c2c44 7a2028',text:crown(.105,.088,.036,.106)+'\n'+brim(.072,.148,.162)+'\n'+ribbon(.084,.0895,.1075)}),
 row('soft felt hat',[1908,1968],'formal suit work',34,{...men,made:'felt',colours:'5b5147 4a4d52 3a3d44 6e6350 23262b 8a7a66',second:'17181b 3a2a20',text:crown(.117,.087,.054,.106,' >.16')+'\n'+brim(.066,.142,.16,.005,' t3')+'\n'+ribbon(.08,.0895,.1085,.015)+'\nball .034 .142 .058 .03 .03 .05 hat | @3'}),
 row('straw hat with a soft brim',[1900,1965],'formal suit work',14,{...men,warmth:[0,1],made:'rattan',colours:'e6d9b8 e3cf9c d8cdb4',second:'17181b 3a2a20',text:crown(.115,.087,.05,.106,' >.12')+'\n'+brim(.068,.142,.16)+'\n'+ribbon(.08,.0895,.1085,.014)}),
 row('beret',[1920,2009],'work young child',5,{made:'felt',colours:'17181b 1c2c44 23262b 5a2f35',text:'rod 0 .095 -.012 .118 .018 .128 hat >.3 t-6\nlog 0 .066 -.01 .085 .02 .104 hat o.8 t86 @3'}),
 row('small hat with a narrow brim',[1955,1984],'formal suit young',18,{...men,made:'felt',colours:'4a4d52 5b5147 3a4a3a 23262b',second:'17181b 5a2f35',text:crown(.108,.086,.046,.105,' >.18')+'\n'+brim(.068,.114,.134)+'\n'+ribbon(.08,.0885,.1075,.013)}),
 row('cap with a visor',[1968,2009],'young work child',16,{made:'cotton',colours:bold+' 1c2c55 23262b',text:'ball 0 .06 -.008 .087 .078 .106 hat\nlimb-v 0 .058 .12 .06 .055 .007 hat t9 @1'}),
 row('knitted cap',[1890,2009],'work young child',7,{warmth:[3,4],made:'felt',colours:deep+' '+rayon,text:'ball 0 .062 -.012 .0905 .092 .11 hat\nlog 0 .044 -.01 .09 .02 .108 hat o.8 t86 @3'}),
 // Women.
 row('bonnet',[1850,1903],'plain work lady',18,{...women,from:34,made:'silk',colours:deep,second:'17181b 5a2028 4a4d52',text:'ball 0 .05 -.034 .093 .1 .1 hat\nrod 0 .102 .036 .092 .012 .066 hat >.3 t-40 @2\nball .03 .14 .02 .028 .02 .024 hat2 @2\narm .078 .02 .03 .012 -.118 .062 .006 hat2 | @3'}),
 row('light bonnet',[1850,1868],'lady plain work',10,{...women,till:46,made:'silk',colours:spring+' '+deep,second:'17181b 5a2028 4a4d52',text:'ball 0 .05 -.034 .093 .1 .1 hat\nrod 0 .102 .036 .092 .012 .066 hat >.3 t-40 @2\nball .03 .14 .02 .028 .02 .024 hat2 @2\narm .078 .02 .03 .012 -.118 .062 .006 hat2 | @3'}),
 row('small hat worn high',[1866,1898],'lady plain young',20,{...women,made:'felt',colours:deep,second:'7a2028 4a4d52 8a6a2a 2f5a4a',text:crown(.15,.066,.034,.076,' >.1')+'\n'+brim(.118,.1,.112)+'\nball .03 .17 -.02 .024 .04 .024 hat2 @2'}),
 row('wide hat with a trimmed crown',[1896,1916],'lady plain',30,{...women,made:'rattan',colours:'23262b 17181b d9c08a 5a4030 e6d3a8 4a2c2a',second:'f1eee4 c98a96 7a2028 6a7a5a 8a6a8a 23262b',text:brim(.108,.215,.225,.006,' t4')+'\n'+crown(.136,.115,.03,.125,' >.1')+'\n'+[[.05,.15,.075,.05],[-.045,.152,.07,.046],[.1,.146,0,.048],[-.09,.15,-.03,.05],[.01,.168,.02,.055]].map(([u,y,v,r],i)=>`ball ${u} ${y} ${v} ${r} ${(.7*r).toFixed(3)} ${r} hat2 @${i<3?1:2}`).join('\n')}),
 row('tall narrow hat',[1911,1921],'lady plain young',20,{...women,made:'felt',colours:deep+' 23262b',second:'7a2028 6b6e72 8a6a2a',text:crown(.122,.09,.056,.106,' >.1')+'\n'+brim(.07,.128,.144)+'\n'+ribbon(.084,.0925,.1085,.014)+'\nlimb .07 .17 -.02 .012 .06 .02 hat2 @2'}),
 row('cloche',[1920,1933],'lady plain young work',60,{...women,made:'felt',colours:rayon+' 5b5147 8a7a66 23262b d8d2c4',second:'23262b d8d2c4 7a2028',text:'ball 0 .054 -.012 .0965 .098 .114 hat\nrod 0 .026 .002 .105 .012 .124 hat >.16 t5\nrod 0 .05 -.01 .0985 .013 .1155 hat2 @2'}),
 row('small tilted hat',[1931,1948],'lady plain young',34,{...women,made:'felt',colours:rayon+' 23262b 4a4d52 6e6350',second:'23262b 7a2028 d8d2c4',text:'rod .02 .116 .014 .084 .024 .096 hat >.2 r8 t10\nrod .02 .096 .014 .112 .005 .126 hat r8 t10\nlimb .07 .15 -.03 .008 .045 .018 hat2 t-20 @2'}),
 row('scarf wound around the head',[1938,1949],'work young plain',16,{...women,made:'cotton',colours:prints,text:'ball 0 .06 -.014 .091 .088 .11 hat\nball 0 .128 .062 .036 .026 .026 hat @2\nlimb-u 0 .098 .07 .028 .066 .03 hat @2'}),
 row('scarf tied under the chin',[1850,1979],'work plain',18,{...women,made:'cotton',colours:'23262b 3a3630 d8cdb4 5b5147 4a2c2a 2a2f45 1c1d21 8a7a66 4a4d52',text:'ball 0 .038 -.02 .0885 .097 .102 hat\nlimb 0 -.055 -.034 .07 .062 .058 hat @1\narm .068 -.03 .018 .014 -.112 .05 .012 hat | @2\nball 0 -.124 .052 .018 .013 .013 hat @3',shows:'limb-u 0 .078 .074 .022 .05 .02 hair @2'}),
 row('small hat',[1947,1964],'lady plain',34,{...women,made:'felt',colours:'23262b f4f2ec b3312c 86a8b8 5a2f35 e8c4c0 1c2c44',second:'23262b f4f2ec',text:'rod 0 .112 -.02 .088 .018 .094 hat >.16\nlimb-u 0 .11 .05 .012 .06 .02 hat2 @2'}),
 row('pillbox',[1958,1968],'lady young',26,{...women,made:'felt',colours:'f4f2ec e8c4c0 b3312c 9fc0d4 23262b e3c96a',text:'rod 0 .14 -.038 .07 .026 .074 hat'}),
 row('big soft cap',[1963,1976],'young',14,{...women,made:'felt',colours:earth+' 23262b b3312c 2b3f8f',text:'rod 0 .11 -.012 .124 .032 .134 hat >.3\nlimb-v 0 .072 .1 .06 .046 .008 hat t14 @1'}),
 row('wide-brimmed hat of the seventies',[1967,1980],'young lady',14,{...women,made:'felt',colours:earth+' 23262b',second:'17181b',text:crown(.108,.09,.046,.108,' >.14')+'\n'+brim(.07,.19,.205,.005)+'\n'+ribbon(.082,.0915,.1095)}),
 row('sun hat',[1905,2009],'lady plain young child',10,{...women,warmth:[0,1],made:'rattan',colours:'d9c08a e6d3a8 f1e9d2',second:'23262b 7a2028 f4f2ec',text:'ball 0 .075 -.008 .093 .078 .108 hat\nrod 0 .06 -.006 .17 .006 .18 hat\n'+ribbon(.078,.096,.112)}),
 row('sailor hat of a child',[1870,1935],'child',18,{made:'rattan',colours:'d9c08a 1c2c44 f4f2ec',second:'1c2c44 17181b',text:'rod 0 .1 -.016 .1 .024 .112 hat\nrod 0 .076 -.02 .14 .006 .15 hat t-10\n'+ribbon(.082,.103,.116)}),
 // Japan.
 row('hat with Japanese dress',[1872,1955],'jp',30,{...men,made:'felt',colours:'5b5147 23262b 4a4438 6e6350',second:'17181b',text:crown(.114,.087,.05,.106,' >.14')+'\n'+brim(.067,.134,.152)+'\n'+ribbon(.08,.0895,.1085,.014)}),
 row('straw hat with Japanese dress',[1890,1950],'jp',40,{...men,warmth:[0,1],made:'rattan',colours:'d9c08a e3cf9c',second:'1c1d21',text:crown(.105,.088,.036,.106)+'\n'+brim(.072,.148,.162)+'\n'+ribbon(.084,.0895,.1075)}),
 row('cap of a pupil',[1886,1985],'pupil jpchild',30,{...men,made:'felt',colours:'17181b 1c1d28',second:'b39a5a',text:'rod 0 .086 -.01 .087 .022 .105 hat\nrod 0 .114 -.004 .108 .012 .122 hat >.1\nlimb-v 0 .062 .108 .052 .034 .006 dark t20 @1\nball 0 .1 .112 .01 .01 .004 hat2 @3'}),
 row('round straw hat of a pupil',[1905,1965],'pupil jpchild',12,{...women,warmth:[0,2],made:'rattan',colours:'d9c08a 1c2c44',second:'1c2c44',text:'ball 0 .072 -.01 .09 .07 .106 hat\nrod 0 .066 -.01 .13 .005 .145 hat\n'+ribbon(.078,.092,.11)}),
].map(q=>({hides:true,...q}))
const rims=(w,h,r)=>`log .032 .005 .099 ${w} .0014 ${h} frame o.${r} | @3\nbar 0 .011 .1 .0014 .0105 .0014 frame @4\narm .053 .01 .096 .078 .012 .0 .0012 frame | @4`
export const glasses=[
 row('round spectacles',[1850,1945],null,1,{text:rims(.0195,.0195,92),frames:'8a7a4a 6b6e72 b39a5a 3a2418'}),
 row('horn-rimmed spectacles',[1925,2009],null,1,{text:rims(.024,.0195,80),frames:'17181b 3a2418 5a3420'}),
 row('large spectacles',[1970,1992],null,1,{text:rims(.028,.026,88),frames:'8a7a4a 3a2418 8a8d90 7a2028'}),
]
export const bags=[
 row('basket',[1850,1965],'plain work jp',18,{...women,at:'hand',made:'rattan',colours:'a8834e 8a6a3a c09a5e',text:'hull 0 -.29 0 .095 .085 .15 cloth =tub @1\narm 0 -.2 .13 0 -.095 .02 .007 cloth @3\narm 0 -.2 -.13 0 -.095 -.02 .007 cloth @3'}),
 row('small handbag',[1895,2009],'lady plain young',20,{...women,at:'hand',made:'leather-black',colours:'17181b 3a2418 5a2f35 1c2c44',text:'hull 0 -.24 0 .032 .07 .1 cloth =pillow @1\narm 0 -.18 .05 0 -.095 .015 .005 cloth @3\narm 0 -.18 -.05 0 -.095 -.015 .005 cloth @3'}),
 row('leather bag',[1860,1950],'formal suit',8,{...men,at:'hand',made:'leather-brown',colours:'5a3420 3a2418 17181b',text:'hull 0 -.27 0 .08 .11 .17 cloth =wedge @1\nlimb-v 0 -.115 0 .011 .05 .011 cloth @3'}),
 row('briefcase',[1905,2009],'formal suit',12,{...men,at:'hand',made:'leather-brown',colours:'3a2418 5a3420 17181b',text:'hull 0 -.27 0 .045 .135 .195 cloth =block @1\nlimb-v 0 -.115 0 .01 .055 .01 cloth @3'}),
 row('parcel in brown paper',[1860,1975],'plain work suit lady',9,{at:'hand',made:'paper',colours:'a8885a b39a6a 9a7a50',second:'e9e4d8',text:'hull 0 -.24 0 .06 .08 .12 cloth =block @1\nbox 0 -.24 0 .0615 .0815 .003 cloth2 @3\nbox 0 -.24 0 .0615 .003 .1215 cloth2 @3'}),
 row('sack',[1850,1935],'work',8,{...men,at:'hand',made:'cotton',colours:'a89a7a 8a7a5a 6e6350',text:'limb 0 -.29 0 .09 .17 .1 cloth >.35 @1'}),
 row('tool bag',[1870,1985],'work',9,{...men,at:'hand',made:'cotton',colours:'6e6350 5b5147 3a3630',text:'hull 0 -.25 0 .07 .085 .19 cloth =pillow @1\narm 0 -.19 .09 0 -.095 .02 .007 cloth @3\narm 0 -.19 -.09 0 -.095 -.02 .007 cloth @3'}),
 row('school satchel',[1870,1998],'child pupil jpchild',22,{at:'chest',made:'leather-brown',colours:'5a3420 3a2418 17181b 7a2028',text:'hull 0 .16 -.13 .12 .1 .045 cloth =block @1\nhull 0 .2 -.178 .118 .06 .008 cloth2 =block @3\nbeam .1 .16 .003 .1 .374 .003 .003 cloth +f drape d.012 | @2'}),
 row('string bag',[1925,1985],'plain work lady',9,{...women,at:'hand',made:'cotton',colours:'8a7a5a b3312c 3f5a4a',text:'limb 0 -.32 0 .09 .16 .09 cloth >.45 @1'}),
 row('plastic bag',[1968,2009],'plain work young lady',14,{at:'hand',made:'plastic-matte',colours:'f4f2ec e9e4d8 f2d43a 9fc0d4',second:'b3312c 2b3f8f',text:'hull 0 -.33 0 .06 .16 .12 cloth =pillow @1\nbox .061 -.33 0 .001 .05 .06 cloth2 @3'}),
 row('shoulder bag',[1966,2009],'young plain lady',16,{...women,at:'hand',made:'leather-brown',colours:'8a5a34 5a3420 17181b a8863f',text:'hull 0 -.27 0 .05 .1 .13 cloth =pillow @1\narm 0 -.18 .06 0 -.095 .015 .006 cloth @3'}),
 row('sports bag',[1970,1999],'young',10,{at:'hand',made:'plastic-matte',colours:'2b3f8f b3312c 23262b 3e8f5a',second:'f4f2ec',text:'limb-v 0 -.28 0 .1 .22 .1 cloth @1\narm 0 -.19 .09 0 -.095 .02 .008 cloth2 @3\narm 0 -.19 -.09 0 -.095 -.02 .008 cloth2 @3'}),
 row('backpack',[1986,2009],'young child',16,{at:'chest',made:'cotton',colours:bold+' 23262b 1c2c55',text:'hull 0 .16 -.21 .14 .18 .07 cloth =pillow @1\nhull 0 .09 -.28 .1 .09 .022 cloth =pillow @2\nbeam .1 .16 .003 .1 .374 .003 .003 cloth +f drape d.019 | @2'}),
 row('bundle in a cloth',[1850,1965],'jp work plain',16,{only:'jp',at:'hand',made:'silk',colours:'5a4a6a 7a2f38 3f5a4a 27344f 8a6a42',text:'hull 0 -.26 0 .1 .09 .13 cloth =pillow @1\nball 0 -.15 0 .035 .03 .035 cloth @2'}),
]
// What a hand holds, and since when: before that people do something else with it.
export const things={
 cup:{made:'ceramic-tile',colours:'f4f2ec f1eee4',second:'f4f2ec',text:'log -.045 -.085 .012 .036 .036 .034 cloth >-.2\nlog -.045 -.085 -.026 .058 .058 .004 cloth2 @2'},
 book:{made:'paper',colours:'e9e4d2 ddd6c0',second:'e9e4d2',text:'box -.17 -.11 .06 .1 .0015 .15 cloth r9 t20\nbox .03 -.11 .06 .1 .0015 .15 cloth r-9 t20\nbox -.07 -.114 .06 .19 .0015 .148 cloth2 t20'},
}
const instead=[
 [/^(phone|typing)$/,1996,['reading','pockets','folded','rests']],
 [/^call$/,1992,['folded','behind']],
 [/^snap$/,2003,['photo']],
 [/^photo$/,1925,['point','behind']],
 [/^flag$/,1960,['point']],
]
// What somebody does with their hands in that year: nobody looks at a telephone
// before there are any.
export function doneIn(climate,does,seed){
 const {year}=whenOf(climate)??{}
 for(let n=0;year&&n<3;n++){
   const [,,list]=instead.find(([what,since])=>what.test(does)&&year<since)??[]
   if(!list)break
   does=list[floor(seed*3571%1*list.length)]
 }
 return does
}

// What somebody wears for what they do. Rows as in `uniforms` of wardrobe.js, by the
// years and the country that they belong to. The first that fits is taken.
const brass='b39a5a',tunic='tunic',cloak='17181b'
const uniformRows=[
 ['police',[1850,1939],'uk',{over:tunic+' 1c2338',bottom:'dark trousers 1c2338',hat:'custodian helmet 1c2338',feet:'heavy boots 17181b',bag:'-'}],
 ['police',[1850,1984],'fr',{over:tunic+' 1c2338',bottom:'dark trousers 1c2338',hat:'kepi 1c2338',feet:'heavy boots 17181b',bag:'-'}],
 ['police',[1850,1908],'us',{over:'long tunic 1c2338',bottom:'dark trousers 1c2338',hat:'custodian helmet 6b6e72 1c2338',feet:'heavy boots 17181b',bag:'-'}],
 ['police',[1850,1969],'',{over:tunic+' 1c2338 17181b',bottom:'dark trousers 1c2338',hat:'cap of office 1c2338',feet:'heavy boots 17181b',bag:'-'}],
 ['driver',[1850,1965],'',{over:'long tunic 23262b 1c2338 2f3a34',bottom:'dark trousers 23262b 1c2338',hat:'cap of office 23262b 1c2338',feet:'laced boots 17181b',bag:'-'}],
 ['coachman',[1850,1935],'',{over:'long overcoat 3a3630 2b2d33 4a3a2a',bottom:'dark trousers 23262b',hat:'bowler 17181b 23262b',feet:'laced boots 17181b',bag:'-'}],
 ['chauffeur',[1850,1975],'',{over:'long tunic 23262b 4a4d52 3a2a20',bottom:'dark trousers 23262b',hat:'cap of office 23262b 4a4d52',feet:'laced boots 17181b',bag:'-'}],
 ['firefighter',[1850,1975],'',{over:'long tunic 1c2338 17181b',bottom:'dark trousers 1c2338',hat:'brass helmet b39a4a',feet:'heavy boots 17181b',bag:'-'}],
 ['medic',[1850,1979],'',{over:'long tunic 23262b f1eee4',bottom:'dark trousers 23262b',hat:'cap of office 23262b',bag:'-'}],
 ['worker',[1850,1965],'',{who:'work',bag:'-'}],
 ['carrier',[1850,1975],'',{over:tunic+' 23262b 3a3630 2f3a4a',bottom:'dark trousers 23262b',hat:'cap of office 23262b 2f3a4a',bag:'-'}],
 ['courier',[1850,1984],'',{over:tunic+' 1c2338 3a3630',bottom:'dark trousers 1c2338',hat:'cap of office 1c2338 23262b',bag:'-'}],
 ['cyclist',[1850,1984],'',{who:'suit work',bag:'-'}],
 ['rider',[1850,1972],'',{over:'leather jacket 1a1a1c 3a2a22',bottom:'corduroys 4a4438 3a3630',hat:'leather helmet 3a2418 17181b',bag:'-'}],
 ['waiter',[1850,1960],'',{top:'waistcoat of a waiter 17181b',over:'-',bottom:'dark trousers 17181b',hat:'-',feet:'laced shoes 17181b',bag:'-',apron:{long:.8,made:'cotton',colours:'f4f2ec f4f2ec f1eee4'}}],
 ['seller',[1850,1969],'',{over:'-',hat:'-',bag:'-',apron:{long:.6,made:'cotton',colours:'f4f2ec e9e4d8 3a4f6a 4a5a4a',text:'beam 0 .02 .003 0 .27 .003 .004 cloth +f drape d.034 @2\nbeam .066 .02 .003 .066 .27 .003 .004 cloth +f drape d.034 | @2\nbeam .088 .268 .003 .052 .4 .003 .003 cloth +f drape d.008 | @3'}}],
 ['jogger',[1850,1967],'',{age:[18,40],top:'white t-shirt f4f2ec',over:'-',bottom:'short trousers f4f2ec 23262b',feet:'canvas shoes f1efe8 23262b',hat:'-',bag:'-'}],
 ['boatman',[1850,1960],'',{who:'work',bag:'-'}],
]
// Women who serve or nurse wear the blouse and skirt of their year under a white apron.
const aproned={who:'work',over:'-',hat:'-',bag:'-',apron:{long:.8,made:'cotton',colours:'f4f2ec f4f2ec f1eee4'}}
// Pieces that nobody wears who is not on duty.
const offered=[
 {name:'tunic',on:[1850,1985],fit:.6,loose:.026,sleeve:.99,sleeves:.02,long:.16,flare:.012,cloth:'felt',colours:'1c2338',second:brass,text:'rod 0 .418 -.008 .068 .03 .066 cloth o.8 >.05 @2\n'+[.02,.11,.2,.29].map(y=>`ball 0 ${y} .002 .007 .007 .004 cloth2 +f @3`).join('\n'),bands:[[-.0,.017,.004,2,'dark']]},
 {name:'long tunic',on:[1850,1985],fit:.6,loose:.03,sleeve:.99,sleeves:.022,long:.45,flare:.04,cloth:'felt',colours:'1c2338',second:brass,text:'rod 0 .41 -.012 .072 .024 .07 cloth o.8 >.08 @2\n'+[.02,.13,.24].map(y=>`ball .045 ${y} .002 .007 .007 .004 cloth2 +f | @3`).join('\n')},
 {name:'waistcoat of a waiter',on:[1850,1985],tuck:0,fit:.6,loose:.016,sleeve:1,sleeves:.016,long:.02,cloth:'felt',colours:'17181b',arms:'f4f2ec',text:vest+'\n'+bow,tie:'17181b f4f2ec'},
 {name:'custodian helmet',on:[1850,2009],made:'felt',colours:'1c2338',second:'8a8d90',text:'ball 0 .09 -.008 .093 .112 .112 hat\nrod 0 .062 .002 .108 .008 .132 hat t4\nball 0 .1 .1 .02 .026 .012 hat2 @2\nball 0 .204 -.008 .012 .012 .012 hat2 @3'},
 {name:'kepi',on:[1850,1984],made:'felt',colours:'1c2338',second:brass,text:'rod 0 .108 -.004 .09 .042 .108 hat >.08\nrod 0 .078 -.006 .0915 .008 .1095 hat2 @2\nlimb-v 0 .064 .11 .054 .036 .006 dark t18 @1'},
 {name:'cap of office',on:[1850,2009],made:'felt',colours:'1c2338',second:brass,text:'rod 0 .088 -.01 .088 .022 .106 hat\nrod 0 .118 -.004 .112 .013 .126 hat >.1\nlimb-v 0 .064 .11 .056 .038 .007 dark t22 @1\nball 0 .098 .108 .012 .012 .005 hat2 @3'},
 {name:'brass helmet',on:[1850,1975],made:'brass',colours:'c2a24a',second:'c2a24a',text:'ball 0 .072 -.008 .094 .094 .118 hat\nrod 0 .056 .002 .108 .006 .14 hat t5\nlog 0 .12 -.012 .01 .08 .1 hat @1'},
 {name:'leather helmet',on:[1850,1975],made:'leather-brown',colours:'3a2418',text:'ball 0 .034 -.012 .089 .1 .105 hat\nlog .034 .07 .092 .022 .008 .018 dark | @3'},
].map(q=>({hides:true,share:0,...q}))

// --- who wears it -------------------------------------------------------
// From when on the rows of today may be drawn as well, whose own years nobody has
// written down. All others belong to today alone.
export const since={'felt hat':1971,headscarf:1974,cap:1980,beanie:1984,'bucket hat':1988,'t-shirt':1972,'printed t-shirt':1974,'polo shirt':1972,shirt:1980,'striped shirt':1975,sweater:1980,blazer:1992,cardigan:1995,hoodie:1992,'bomber jacket':1988,'wool coat':1992,'puffer jacket':1990,parka:1990,'rain jacket':1972,raincoat:1955,'high-visibility jacket':1976,jeans:1992,chinos:1990,'suit trousers':1992,leggings:1994,'tracksuit trousers':1978,shorts:1975,skirt:1994,'long skirt':1994,'short skirt':1994,dress:1992,'long dress':1994,'running tights':1984,sneakers:1994,'leather shoes':1990,loafers:1955,boots:1985,sandals:1965,'ballet flats':1955,helmet:1960,'peaked cap':1970,'cycle helmet':1985,'full helmet':1973,'delivery bag':1990,'messenger bag':1990,handbag:1990,camisole:1994}
export const REGIONS='jp fr uk us it'.split(' ')
const places=new Map()
const regionAt=(lat,lon)=>{
 const key=lat.toFixed(1)+','+lon.toFixed(1)
 let r=places.get(key)
 if(r===undefined){
   const {name}=cultureAt(lat,lon)
   r=/Tokyo|Japan/.test(name)?'jp':/Paris|France/.test(name)?'fr':/London|British/.test(name)?'uk':/New York|Seattle|San Francisco|North America|United States/.test(name)?'us':/Venice|Italy/.test(name)?'it':''
   if(places.size>200)places.clear()
   places.set(key,r)
 }
 return r
}
// From this year on people dress as they do today.
export const TODAY=2010,EARLIEST=1850
// What a scene adds to the climate that people dress for: nothing today.
export function dressYear({date,lat=45,lon=0}){
 const year=+String(date??'').slice(0,4)
 return year&&year<TODAY?`@${max(EARLIEST,year)}${regionAt(lat,lon)}`:''
}
export function whenOf(climate){
 const m=/@(\d+)([a-z]*)/.exec(climate)
 return m&&{year:+m[1],region:m[2]}
}
// A row comes and goes over four years.
const worn=({on:[a,b]},year)=>year<a||year>b?0:min(1,a===EARLIEST?1:(year-a+1)/4,b>=TODAY-1?1:(b-year+1)/4)
const bag3=(seed,k)=>(seed*k)%1
// Whom somebody dresses as. Shares are assumed.
const ranks={men:[[1850,{formal:.24,suit:.34,work:.42}],[1910,{formal:.12,suit:.5,work:.38}],[1930,{formal:.08,suit:.56,work:.36}],[1950,{formal:.1,suit:.5,work:.25,young:.15}],[1965,{formal:.1,suit:.38,work:.22,young:.3}],[1980,{formal:.1,suit:.26,work:.24,young:.4}],[2009,{formal:.08,suit:.14,work:.28,young:.5}]],
 women:[[1850,{lady:.28,plain:.4,work:.32}],[1920,{lady:.27,plain:.38,work:.17,young:.18}],[1950,{lady:.28,plain:.36,work:.12,young:.24}],[1970,{lady:.18,plain:.36,work:.08,young:.38}],[2009,{lady:.14,plain:.4,work:.04,young:.42}]]}
function rankOf(list,year,lot){
 let i=0
 while(i<list.length-2&&list[i+1][0]<=year)i++
 const [a,p]=list[i],[b,q]=list[i+1],f=max(0,min(1,(year-a)/(b-a))),names=[...new Set([...Object.keys(p),...Object.keys(q)])]
 return names.find(n=>(lot-=(p[n]??0)*(1-f)+(q[n]??0)*f)<0)??names[0]
}
export function whoIs(seed,b,{year,region},role=''){
 const woman=!b.sex,lot=bag3(seed,71.13)
 const job=uniformRows.find(([name,[p,q],where])=>name===role.split(' ')[0]&&year>=p&&year<=q&&(!where||where===region))?.[3]
 const western=region!=='jp'||!!job&&!job.apron||bag3(seed,37.77)<countedIn(woman?'westernWomen':'western',year)
 if(b.age<13)return western?'child':'jpchild'
 // Pupils of Japanese schools, and boys in their uniform before their fathers wore any.
 if(region==='jp'&&b.age<18.5&&year>=(woman?1928:1890)&&lot<.8)return 'pupil'
 if(!western)return 'jp'
 // Before the twenties the young dressed as their elders did.
 const rank=rankOf(ranks[woman?'women':'men'],year,lot)
 return rank==='young'&&(year<1923||b.age>62)?woman?'plain':'suit':rank
}
const shelves=new Map(),own={tops,overs,bottoms,shoes,cuts,beards,hats,bags}
const every=[...tops,...overs,...bottoms,...shoes,...hats,...bags,...offered]
const need={men:[[1850,[.72,.92,.98,1,1]],[1935,[.6,.88,.96,1,1]],[1960,[.35,.7,.9,.99,1]],[1980,[.15,.42,.78,.97,1]],[2009,[0,.2,.64,.95,1]]],women:[[1850,[.3,.6,.88,1,1]],[1930,[.2,.5,.85,1,1]],[1970,[.06,.3,.72,.97,1]],[2009,[0,.18,.62,.95,1]]]}
const between=(list,year)=>{
 let i=1
 while(i<list.length-1&&list[i][0]<year)i++
 const [a,p]=list[i-1],[b,q]=list[i],f=max(0,min(1,(year-a)/(b-a)))
 return p.map((v,k)=>v+(q[k]-v)*f)
}
// Who does that work is a man of a working age in the years before women were let in.
export function servesAs(climate,role){
 const {year}=whenOf(climate)??{},does=role.split(' ')[0]
 return year<1970&&/^(police|driver|coachman|chauffeur|firefighter|carrier|worker|rider)$/.test(does)?{sex:1}:undefined
}
// The rows that somebody can draw from in that year, in place of those of today, and
// what to do with what they have drawn. Nothing for today.
export function eraOf(climate,seed,b,role,today){
 const when=whenOf(climate)
 if(!when)return
 const {year,region}=when,woman=!b.sex,child=b.age<13,[does,...ways]=role.split(' '),given=uniformRows.find(([name,[p,q],where])=>name===does&&year>=p&&year<=q&&(!where||where===region))?.[3]
 const job=given&&woman&&/^(waiter|medic)$/.test(does)?aproned:given
 let who=whoIs(seed,b,when,role)
 if(job?.who)who=who.startsWith('jp')||child?who:woman?'work':job.who.split(' ')[floor(bag3(seed,91.7)*job.who.split(' ').length)]
 const sits=ways.includes('sits'),legs=ways.includes('legs'),trousers=woman&&!child&&!/^(jp|pupil)/.test(who)&&(bag3(seed,53.31)<countedIn('trousers',year)||legs&&year>1935)
 // What is on the face.
 const jp=region==='jp'&&year>=shaven.jp.from&&year<=shaven.jp.to?shaven.jp.share:0
 const faces=jp?{beard:.02,moustache:jp-.02,whiskers:0}:{beard:countedIn('beard',year),moustache:countedIn('moustache',year),whiskers:countedIn('whiskers',year)}
 const key=[year,region,who,+woman,+trousers,jp].join()
 let set=shelves.get(key)
 if(!set){
   if(shelves.size>600)shelves.clear()
   const grown=!/^(jp|pupil|child)/.test(who)
   const fits=(q,name)=>(!q.who||q.who.split(' ').includes(who))&&(!q.only||q.only===region)&&(q.wearer===undefined||q.wearer===+!woman)&&!(name==='bottoms'&&woman&&grown&&!!q.skirt===trousers&&q.share>.1)&&!(name==='tops'&&woman&&trousers&&q.match)
   set={}
   for(const [name,list] of Object.entries(own))set[name]=[
     ...list.filter(q=>name==='beards'||fits(q,name)).map(q=>({...q,share:q.share*worn(q,year)})),
     ...(grown||who==='child'||name==='shoes'||name==='bags'?today[name].filter(q=>since[q.name]<=year&&!(woman&&grown&&(name==='bottoms'&&!!q.skirt===trousers||name==='tops'&&trousers&&q.whole))):[]).map(q=>({...q,share:q.share*min(1,(year-since[q.name]+1)/12)})),
   ].filter(q=>q.share>0)
   const sum=set.beards.reduce((n,q)=>(n[q.who]=(n[q.who]??0)+q.share,n),{})
   set.beards=set.beards.map(q=>({...q,share:q.share/sum[q.who]*faces[q.who]})).filter(q=>q.share>0)
   // Before anybody had trousers a rider has a skirt in two halves.
   shelves.set(key,set)
 }
 const pupil=who==='pupil',native=who.startsWith('jp')
 const hat=native?woman?.03:.8*countedIn('hatted',year):pupil?woman?.2:.85*(year<1970):child?.8*countedIn('hatted',year):countedIn(woman?'hattedWomen':'hatted',year)
 const seen=glasses.filter(q=>worn(q,year)),spec=seen[floor(bag3(seed,17.9)*seen.length)]
 return {year,region,who,...today,...set,glasses:[{...spec,share:1},today.glasses[1]],things:year<1985?{...today.things,...things}:today.things,
   uniforms:job?{...today.uniforms,[does]:{...today.uniforms[does]?.age&&{age:today.uniforms[does].age},...job}}:year<1985&&today.uniforms[does]?.hat==='cycle helmet'?{...today.uniforms,[does]:{}}:today.uniforms,
   everything:[...every,...today.everything],
   need:between(need[woman?'women':'men'],year),hat,beard:faces.beard+faces.moustache+faces.whiskers,spec:year<1900?.5:.8,shades:year>=1936,dyed:year>=1980,
   finish:look=>finished(look,{seed,b,year,region,who,sits,legs,does,ways,job,child,woman,spec,wet:climate.includes('+'),heat:'hot warm mild cool cold'.split(' ').indexOf(climate.split(/[@+]/)[0])})}
}
// Dyes of the time were duller than a screen can show, and a picture in the sun makes
// them stronger again. Whites and blacks stay as they are.
const dull=list=>list.split(' ').map(h=>{
 const c=parseInt(h,16),v=[c>>16,c>>8&255,c&255],y=.3*v[0]+.59*v[1]+.11*v[2]
 return v.map(k=>floor(k+(y-k)*.42).toString(16).padStart(2,'0')).join('')
}).join(' ')
for(const q of [...tops,...overs,...bottoms,...hats])if(q.on[0]<1958&&q.cloth!=='denim')for(const k of ['colours','second','tie','arms'])if(q[k])q[k]=dull(q[k])
const paint=(name,list,lot)=>{const c=list.split(' ');return finish(substanceId(name),parseInt(c[floor(lot*c.length)],16))}
// How far a hem is above the ground for somebody, in metres.
export function hemOf(b,year,lot){
 // Around the count people differ by a hand where the knee may be seen, and hardly at
 // all where it may not.
 const mean=countedIn('hem',year),wide=year<1914?.006:year<1946?.016:year<1962?.018:.036,old=b.age>50&&year>1920?-.018:b.age<28&&year>1920?.014:.0
 return max(.015,mean+old+(lot*2-1)*wide)*b.stature
}
// Lengths, cloths that go together and small things, after everything is drawn.
function finished(look,{seed,b,year,region,who,sits,legs,does,ways,job,child,woman,spec,wet,heat}){
 const r=rng(floor(seed*1664525099)>>>0)
 for(let i=0;i<3;i++)r()
 const {top,over,bottom,feet,extra}=look,k=b.stature/1.75,native=who.startsWith('jp')
 for(const q of [top,over])if(q){
   if(q.tie){const c=paint('silk',q.tie,r());q.dark=c}
   if(q.bands)q.bands=q.bands.map(([y,h,out,lo,c])=>c==='dark'?[y,h,out,lo,q.dark]:[y,h,out,...(lo===undefined?[]:[lo]),...(c?[c]:[])])
   if(q.arms)q.arms=paint('cotton',q.arms,r())
   q.inner=q.arms??paint('cotton','f4f2ec f4f2ec e9e4d8',r())
 }
 // What is seen between the lapels of a coat over working clothes is a shirt.
 if(over&&top.arms){top.cover=top.arms;top.arms=undefined}
 // A dress is a bodice and a skirt of one cloth.
 const one=top.match&&!job?.bottom&&r()<top.match
 if(one&&!bottom.plain){
   bottom.cover=top.cover
   if(bottom.skirt)bottom.cone=top.cone??(year>1890&&year<1947||year>1963?undefined:bottom.cone)
   bottom.belt=year>1928&&year<1964&&r()<.6?top.cover2:top.cover
 }else if(woman&&bottom.belt===false)bottom.belt=year>1889?paint('leather-black','17181b 17181b 3a2418',r()):bottom.cover
 if(over?.suit&&!job?.bottom&&r()<over.suit)bottom.cover=over.cover
 if(bottom.skirt){
   const hip=b.hip-.012*k,long=hip-b.ankle,lot=r()
   const hem=native?(b.sex?.075:.045)*b.stature:who==='pupil'?(year<1960?.2:.26)*b.stature:child?(woman?.27:.24)*b.stature:hemOf(b,year,lot)
   bottom.hem=hem
   // The foot of a skirt is so far below the hips, in lengths of a leg.
   const reach=max(.12,(hip+(feet.sole??.012)-hem)/long)
   bottom.skirt={...bottom.skirt,long:reach}
   if(over?.long!=null&&woman)over.long=over.coat?over.coat*(over.coat>.9?reach-.004:reach):min(over.long,reach)
   else if(over?.long>reach)over.long=reach
   if(top.long>.35)top.long=.1
   // On a seat it lies on the thighs and falls over the shins, a leg in each half.
   if(sits){
     bottom.cone=bottom.trail=undefined
     if(reach>.56){bottom.leg=min(1.02,reach);bottom.wide=native?.03:.075;bottom.skirt={...bottom.skirt,long:.5,flare:min(bottom.skirt.flare,.05)}}
     if(over?.long>.5)over.long=.5
   }
   // What goes over it is as wide.
   if(bottom.cone&&over?.long>=.14&&over.coat>.5)over.cone=bottom.cone+.03
   if(bottom.back&&!sits)extra.worn.push({text:'',hip:bottom.back,cover:over?.coat>.5?over.cover:bottom.cover})
   if(year<1922||child&&year<1945)bottom.hose=paint('cotton',year<1914?'17181b 17181b 23262b':'17181b 3a2a20 8a7a66',r())
   else if(year>1962&&heat>1&&r()<.45)bottom.hose=paint('silk',year<1972?'f4f2ec 17181b b3312c 2b3f8f c79a52':'17181b 17181b 23262b 5a4a44',r())
 }else if(sits&&over?.long>.5)over.long=.5
 else if(woman&&over?.coat>.5)over.long=min(1,over.coat*.62)
 if((bottom.leg??1)<.9&&!bottom.skirt&&year<1965)bottom.hose=paint('cotton','23262b 3a3630 4a4d50 8a8478',r())
 // A hat leaves something of the hair to be seen, and a scarf what is over the forehead.
 if(look.hat?.shows)look.hair={...look.hair,under:(look.hair.under??'')+'\n'+look.hat.shows}
 if(extra.glasses&&spec&&extra.glasses===spec.text)extra.frame=paint('steel-painted',spec.frames,r())
 // An apron over the skirt of whoever works.
 if(woman&&!native&&!does&&who==='work'&&!over&&bottom.skirt&&!sits&&year<1950&&r()<.75&&bottom.skirt.long>.4)
   extra.apron={long:.86*bottom.skirt.long,flare:bottom.skirt.flare,cover:paint('cotton','f1eee4 e9e4d8 3a4f6a 5b6470 d8d2c4',r())}
 if(extra.apron&&bottom.skirt&&!extra.apron.flare)extra.apron.flare=bottom.skirt.flare
 const held=extra.held.some(q=>q.side===1),busy=ways.length>0&&ways.some(w=>w&&w!=='bare')
 const fine=/^(formal|lady)$/.test(who),dressy=fine||who==='suit'||who==='plain'
 delete extra.gloves
 if(!does&&!native&&!child&&!ways.includes('bare')&&r()<(fine?year<1960?.75:.12:dressy?year<1955?.3:.08:.06)*(heat<2?woman?.55:.3:1)+(heat>3?.3:0))extra.gloves=paint('leather-brown',year<1915?'17181b 3a2418 8a6a42 d8d2c4':'17181b 3a2418 b39a72 f1eee4',r())
 // A walking stick, or a parasol that is shut, swings along in a hand that is free.
 const stick=!woman&&dressy&&year<1936?(fine?.6:.24)*(year<1920?1:(1936-year)/16):0,shade=woman&&fine&&heat<2&&year<1922?.45:0,umbrella=dressy&&heat>1&&year<1960?.12:0,lot=r()
 if(!does&&!busy&&!wet&&!held&&!child&&lot<stick+shade+umbrella){
   const long=.43*b.stature,rolled=lot>=stick,mid=-.075-long/2
   extra.held.push({name:rolled?'closed umbrella':'walking stick',side:1,at:'hand',cover:rolled?shade&&lot<stick+shade?paint('silk','f1eee4 e8c4c0 d8c9a0 23262b',r()):paint('silk','17181b',r()):paint('walnut','3a2418 5a3420 23180f',r()),cover2:paint('steel-painted','b39a5a 8a8d90',r()),
     text:(rolled?`limb 0 ${(mid-.04).toFixed(3)} .0 .02 ${(.36*long).toFixed(3)} .02 cloth >-.5 @1\n`:'')+`rod 0 ${mid.toFixed(3)} 0 .008 ${(long/2).toFixed(3)} .008 cloth\nball 0 -.075 0 .015 .015 .02 cloth2 @3`})
 }
 // Umbrellas were black. The tone of that solid counts through the fourteen cloths of
 // street.h: the first of them is nearly black, the thirteenth a dark grey.
 if(look.umbrella!=null&&year<1965){const lot=r();if(!(woman&&year>1945&&lot<.6))look.umbrella=1-(14*floor(r()*27)+(lot>.85?12.5:.5))/379}
 return look
}
