// What is known of a few famous buildings and is not on the map.
//
// The map has their outline, their heights and many of their parts, and all of
// that is drawn as it is mapped. What it lacks is written here at real sizes,
// from published descriptions, a row for each building. A selection says so:
// nobody takes these solids for facts of the map. The most famous ones have files of
// their own instead, dist/landmarks/ (dist/famous.js). A new building is a new row:
//   name     as the map writes it
//   place    latitude and longitude of the middle of its parts
//   given    what the map gives
//   missing  what it does not
//   known    facts of its parts where the map is silent, as in a record
//            and `front`: a kind of wall from dist/cultures.js and how wide its
//            bays are, where age and use would lead to another one
//   to       the way its front looks, in degrees from north
//   parts    solids in the words of dist/parts.js, from the middle of its foot.
//            Here @.5 is for what is lost from half a mile away
//   copies   the same again: [to the right, ahead, turned by degrees]
//   also     more parts with copies of their own
//   far      it stands in the wider city, where buildings have no names. The
//            boxes within so many metres of its place are parts of it
//   whole    the map has its place and no building there. The row draws all of
//            it, so many metres around, and from far away as well
//   instead  the map has its slopes and curves in steps. Those within so many
//            metres of a round bar of the row, and without windows, give way.
//            In the wider city: its boxes higher than so many metres do

import {standing} from './stood.js?v=21db25e10399'
import {substanceId} from './substance.js?v=21db25e10399'

// A round bar between two points, in the words of dist/parts.js.
const bar=([u,y,v],[U,Y,V],r,options='#dddddd')=>{
 const run=Math.hypot(U-u,V-v),deg=180/Math.PI,q=n=>+n.toFixed(2)
 return `log ${q((u+U)/2)} ${q((y+Y)/2)} ${q((v+V)/2)} ${r} ${q(Math.hypot(run,Y-y)/2)} ${r} steel-painted r${q(Math.atan2(U-u,V-v)*deg)} t${q(-Math.atan2(Y-y,run)*deg)} ${options}`
}
// The Seattle Great Wheel: two rims with the cabins between them, arms that are
// ladders from one rim to the other, a round shield at each end of the hub, and
// legs that spread along the wheel and away from it.
function pierWheel(){
 const n=42,high=28.4,rim=24.7,white='#eef0ef',at=(i,r,v)=>[r*Math.cos(i*2*Math.PI/n),high+r*Math.sin(i*2*Math.PI/n),v],out=[]
 for(let i=0;i<n;i++){
   // Every second place has an arm, the others a pair of cables.
   for(const v of [-1.6,1.6])out.push(bar(at(i,rim,v),at(i+1,rim,v),.22,white),bar(at(i,1.2,v*1.6),at(i,rim,v),i%2?.03:.14,white+(i%2?' @1':'')))
   if(!(i%2))for(let k=0;k<6;k++)out.push(bar(at(i,3.6+3.5*k,k%2?1.6:-1.6),at(i,7.1+3.5*k,k%2?-1.6:1.6),.06,white+' @1'))
   const [u,y]=at(i+.5,23.3,0).map(v=>v.toFixed(2))
   out.push(`box ${u} ${y} 0 .92 .85 1 glass-tinted`,...[-.95,.95].map(m=>`box ${u} ${(+y+m).toFixed(2)} 0 .98 .1 1.06 steel-painted ${white} @.5`))
 }
 out.push(bar([0,high,-3.4],[0,high,3.4],1.1,white))
 for(const m of [-1,1]){
   out.push(bar([0,high,m*3.4],[0,high,m*3.9],2.1,white),bar([0,high-.4,m*3.1],[0,0,m*10.5],.42,white))
   for(const s of [-1,1])out.push(bar([s*.7,high-.4,m*3],[s*8.6,0,m*6.2],.42,white))
 }
 return out.join('\n')
}
// The sign of 1937 over the way into Pike Place Market, from the middle of its
// clock: three rows of letters on an open frame that stands on the roof.
function marketSign(){
 const post=[-.9,2.3,5.5,8.7,11.9],iron='#23282a',out=[]
 for(const u of post)out.push(bar([u,3.9,0],[u,14.1,0],.08,iron),bar([u,3.9,-2.7],[u,13,0],.06,iron+' @1'))
 for(const y of [14,11.7,11.1,8.8,8.3,6])out.push(bar([-.9,y,.06],[11.9,y,.06],.06,iron))
 for(let i=1;i<post.length;i++)out.push(bar([post[i-1],4.2,-.1],[post[i],13.8,-.1],.035,iron+' @1'),bar([post[i],4.2,-.1],[post[i-1],13.8,-.1],.035,iron+' @1'))
 for(const [u,y,w,text] of [[4.5,12.8,4.2,'PUBLIC'],[6.6,9.95,4.7,'MARKET'],[4.8,7.15,4.6,'CENTER']])out.push(`word ${u} ${y} .3 ${w} .98 .13 enamel #d1202c =${text}`)
 // The dial, with dots between its four numbers and hands at ten past ten.
 out.push('log 0 9.95 .3 1.78 .16 1.78 enamel #f1ece0','log 0 9.95 .32 1.68 .16 1.68 enamel #b5242c')
 for(let i=0;i<12;i++){
   const a=i*Math.PI/6,u=(-1.36*Math.sin(a)).toFixed(3),y=(9.95+1.36*Math.cos(a)).toFixed(3)
   out.push(i%3?`log ${u} ${y} .49 .07 .02 .07 enamel #f1ece0 @1`:`word ${u} ${y} .5 .24 .2 .02 enamel #f1ece0 @1 =${i||12}`)
 }
 out.push(bar([0,9.95,.53],[-1.04,10.55,.53],.035,'#f1ece0'),bar([0,9.95,.53],[.69,10.35,.53],.05,'#f1ece0'))
 return out.join('\n')
}
// Bays side by side along straight fronts that start at the same corner:
// [length, bays, 1 to the right of who looks out or -1, turned by degrees, so
// far before the line].
const along=fronts=>fronts.flatMap(([l,n,side,turn,out=0])=>Array.from({length:n},(_,i)=>{
 const d=side*(i+.5)*l/n,a=turn*Math.PI/180,c=Math.cos(a),e=Math.sin(a)
 return [d*c+out*e,out*c-d*e,turn]
}))
// The fronts of the Doge's palace towards the water and the small square. The
// second one has a bend of two degrees, a foot before the straight line. A wall
// is drawn up to 12 cm before its outline.
const ducal=([south,west])=>[[73.7,south,-1,0,.14],[77.3,west,1,90.2,.47]]
export const landmarks=[
 {name:'Arc de Triomphe',place:[48.873778,2.295038],to:115,
  given:'fourteen parts with heights, the passages as flat lintels at 18 and 29 m, white walls, the places and names of the four groups',
  missing:'the stone',
  known:{material:'limestone'}},
 {name:'Elizabeth Tower',place:[51.500701,-.124573],
  given:'more than sixty parts: shaft, clock stage with its round dials and hands, belfry, both roofs, pinnacles and finial, sand colour',
  missing:'the stone it is built of, the openings of the belfry',known:{material:'limestone',roofMaterial:'cast-iron'}},
 {name:'Palace of Westminster',place:[51.4994,-.1247],given:'its towers, turrets, wings and courts with heights and colours',
  missing:'the stone, the tracery of the fronts',known:{material:'limestone'}},
 {name:'Victoria Tower',place:[51.4977,-.1254],given:'parts with heights and colours',missing:'the stone',known:{material:'limestone'}},
 {name:'Westminster Abbey',place:[51.4993,-.1273],given:'nave, transepts, west towers, buttresses and chapels with heights and roofs',
  missing:'the stone, the windows and the flying arches',known:{material:'limestone',roofMaterial:'lead'}},
 {name:'County Hall',place:[51.5019,-.1189],given:'the outline with its courts, 45 m, six floors, the hipped roof, the years 1911 to 1939',
  missing:'the Portland stone of its walls, the red tiles of its roof',known:{material:'limestone',roofMaterial:'plain-tile',roofColour:0x9a5a46}},
 {name:'Basilica di San Marco',place:[45.4346,12.3397],given:'the plan, the gables, the drums and domes with heights',
  missing:'the marble of the walls, the lead of the domes',known:{material:'marble-white',colour:0xe6dccb,roofMaterial:'lead'}},
 {name:'Palazzo Ducale',place:[45.4335016,12.3400161],to:164.2,given:'its wings and the court between them, 24 to 29 m high, white walls, the kind of roof of three wings',
  missing:'the two arcades towards the water and the small square, the rose wall above them with its fourteen windows, the merlons',known:{year:1424,windows:0},
  copies:along(ducal([17,18])),parts:`
   box 0 2.6 .03 1.65 2.6 .02 lime-render #1d1a17
   ball 0 5.2 .03 1.65 1.75 .03 lime-render #1d1a17
   rod -2.15 1.8 .25 .42 1.8 .42 limestone #f4f1ea @.5
   box -2.15 3.95 .25 .56 .35 .5 limestone #f4f1ea @1
   ball -1.075 11.9 .03 .8 .95 .03 lime-render #1d1a17 @.5
   ball 1.075 11.9 .03 .8 .95 .03 lime-render #1d1a17 @.5
   rod -2.15 10.2 .12 .2 1.8 .2 limestone #f4f1ea @.5
   rod 0 10.2 .12 .2 1.8 .2 limestone #f4f1ea @.5
   log -2.15 13.3 .03 .55 .03 .55 lime-render #1d1a17 @1
   log 0 13.3 .03 .55 .03 .55 lime-render #1d1a17 @1
   box 0 8.7 .12 2.17 .38 .05 limestone #f4f1ea @1`,
  also:[...[[36.85,[1,0]],[38.65,[0,1]]].map(([w,side])=>({copies:along(ducal(side)),parts:`
   box 0 7.25 -.3 ${w} 7.25 .32 limestone #f4f1ea
   box 0 19.2 -.3 ${w} 4.7 .33 limestone #e4c9b8
   box 0 10.15 .03 ${w} 1.8 .02 lime-render #1d1a17
   box 0 7.5 .16 ${w} .2 .2 limestone #f4f1ea
   box 0 14.5 .18 ${w} .22 .24 limestone #f4f1ea`})),
   {copies:along(ducal([7,7])),parts:`
   box 0 17.4 .09 1.35 2.4 .02 lime-render #1d1a17
   ball 0 19.8 .09 1.35 1.25 .025 lime-render #1d1a17
   box 0 17.5 .05 1.75 2.6 .03 limestone #f4f1ea @.5
   ball 0 20.1 .05 1.75 1.5 .035 limestone #f4f1ea @.5
   box 0 17.4 .13 .08 2.4 .03 limestone #f4f1ea @1
   log 0 22.7 .05 .7 .03 .7 limestone #f4f1ea @1
   log 0 22.7 .09 .45 .02 .45 lime-render #1d1a17 @.5
   box 0 15.1 .3 1.75 .4 .28 limestone #f4f1ea @1`},
   {copies:along(ducal([34,0])),parts:`
   box 0 24.5 -.2 .34 .5 .12 limestone #f4f1ea @.5
   rod 0 25.4 -.2 .24 .4 .12 limestone #f4f1ea >.9 @1`},
   {copies:along(ducal([0,36])),parts:`
   box 0 25.5 -.2 .34 .5 .12 limestone #f4f1ea @.5
   rod 0 26.4 -.2 .24 .4 .12 limestone #f4f1ea >.9 @1`}]},
 {name:'Colonne di San Marco e San Todaro',place:[45.433317,12.339786],to:159.4,far:14,given:'two columns of 14 m with their capitals as blocks, in the vector tiles of the wider city',
  missing:'the round shafts of granite, the steps, the bronze lion and the saint',instead:2,copies:[[-10.7,0,0],[10.7,0,0]],parts:`
   rod 0 .2 0 2.6 .2 2.6 trachyte
   rod 0 .6 0 2 .2 2 trachyte
   rod 0 1.2 0 1.3 .4 1.3 limestone
   rod 0 7 0 .88 5.4 .88 granite-grey >.14
   rod 0 12.9 0 1.3 .5 1.3 limestone >-.4
   box 0 13.7 0 1.45 .3 1.45 limestone
   ball 0 15.1 0 1.4 .42 .4 bronze-old
   ball 1.25 15.7 0 .42 .48 .36 bronze-old
   rod 1 14.5 0 .14 .5 .14 bronze-old
   rod -1 14.5 0 .14 .5 .14 bronze-old
   ball -.35 15.75 .2 .8 .42 .07 bronze-old`},
 {name:'Procuratie Vecchie',place:[45.43452,12.33835],given:'the outline, 20 m, three floors, the roof, and 2022: the year when it was opened to visitors',
  missing:'the arches of 1538, fifty at the square',known:{use:'palace',material:'limestone',front:['station',3]}},
 {name:'Procuratie Nuove',place:[45.4336,12.33829],far:45,given:'the outline, 25 m, in the wider city',
  missing:'the white stone of 1640',known:{use:'palace',material:'limestone',year:1640,floors:3,roof:'hipped',roofMaterial:'pantile'}},
 {name:'Biblioteca Marciana',place:[45.43355,12.33931],far:30,given:'the outline, 12 to 18 m, in the wider city',
  missing:'the white stone of 1588',known:{use:'palace',material:'limestone',year:1588,floors:2,roof:'flat',roofMaterial:'lead'}},
 {name:'One Times Square',place:[40.756406,-73.986427],to:29.5,
  given:'two parts of 80 and 110.6 m',missing:'the screens before its north face, the mast and the ball of New Year',parts:`
   box 0 48 .35 5.6 34 .3 steel-painted #2a2c30
   sign 0 19.5 .8 5.4 4.6 .1 LUX ~.9 !4
   sign 0 30.2 .8 5.4 5.2 .1 LUMEN ~.8 !1
   sign 0 43.2 .8 5.4 6.6 .1 MUSIC ~.95 !5
   sign 0 56 .8 5.4 5.2 .1 FILM ~.85 !3
   sign 0 69.6 .8 5.4 7.4 .1 ART ~.9 !0
   rod 3 122.6 -34 .3 12 .3 steel-painted #c8ccd0 >.4
   ball 3 134.4 -34 1.83 1.83 1.83 chrome`},
 {name:'Shibuya 109',place:[35.659558,139.699045],to:92,
  given:'the outline with its round corner, 33.6 m, eight floors, metal walls',missing:'the big name on the corner',known:{colour:0xd3d6d8},parts:`
   word 0 28.8 6.05 3 2 .35 plastic-gloss #c4182a =109
   word 0 25.6 6.05 3.4 .55 .3 plastic-gloss #2a2c30 =SHIBUYA`},
 {name:'渋谷スクランブルスクエア',place:[35.658367,139.702224],given:'the outline, 229.7 m, 47 floors, glass, the name',missing:'the terrace on its roof'},
 {name:'Main Arcade',place:[47.608538,-122.340659],to:57.6,given:'the outline of the market and of the roof over its entrance, and one point: the place of the clock',
  missing:'that it has one floor above Pike Place, the sign with that clock, the board over the entrance, and their neon, which stays dark here',known:{floors:1},parts:marketSign(),
  also:[{copies:[[-10.7,7.3,-16.2]],parts:`
   box 0 5.05 0 6.35 1.02 .12 steel-painted #23423a
   word 0 5.05 .16 5.9 .6 .05 enamel #d1202c =FARMERS_MARKET`}]},
 {name:'Seattle Great Wheel',place:[47.606141,-122.342584],to:337.5,whole:27,given:'its place on Pier 57, the strip of 53.6 by 3.4 m that it turns in, its height of 53 m, the year 2012',
  missing:'the two rims, the arms, the 42 cabins, the hub and the legs, and its lights, which stay dark here',parts:pierWheel()}
]

// The facts of a row as they stand in a record, with the numbers of substances.
export const factsOf=({known={}})=>Object.fromEntries(Object.entries(known).map(([k,v])=>[k,/material$/i.test(k)?substanceId(v):v]))
// The rows that lie within a map, with their place in its metres. In another year
// (dist/years.js) only those that stood then.
export function landmarksIn({lat,lon,year},reach=3000){
 const ky=111320,kx=ky*Math.cos(lat*Math.PI/180)
 return landmarks.map(row=>({...row,x:(row.place[1]-lon)*kx,z:(row.place[0]-lat)*ky})).filter(q=>Math.hypot(q.x,q.z)<reach&&(!year||standing(q.name,year)))
}
