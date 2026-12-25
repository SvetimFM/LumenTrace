// More rows of the table in vehicles.js: what somebody stops for. Aircraft, trains and
// ferries, cars of other decades, and what works on a building site. It imports
// nothing, because vehicles.js reads it while it loads. What a field means stands there.
//
// Whatever moves by itself is a block of its own with a `name` and a `move`, and hangs
// `on` another one if that carries it. state.moves[name] says how it stands: radians, or
// metres for slide and lift. The names are fixed, since others animate them:
//   rotor, tail       helicopter             propeller    light-aircraft
//   gear              airliner; null: drawn in
const {atan2,asin,hypot,sqrt,sin,cos,PI}=Math
const each=(list,line)=>list.map(line).join('\n')
const black='plastic-matte #0b0c0e',dark='plastic-matte #17181b',glass='glass-tinted #14181c',grey='steel-painted #8f9498'
const R=n=>+n.toFixed(4)

// Wheels that no car has.
export const moreRims={
 rail:`bar 0 0 0 1 1 1 steel-painted #3a3d40
   bar .5 0 0 .8 .55 .8 galvanized-steel @2`,
 aircraft:`bar 0 0 0 1 1 1 rubber #1c1d1f o{r}
   bar 0 0 0 {r} .7 {r} aluminium #c9ccd0
   bar .75 0 0 .22 .1 .22 aluminium #8a8e92 @3`, whitewall:`bar 0 0 0 1 1 1 rubber #1c1d1f o{r}
   bar .9 0 0 .93 .14 .93 rubber #ecebe4 o.8 @1
   bar .3 0 0 {r} .6 {r} chrome
   bar .92 0 0 .24 .1 .24 paint @2`,
 wire:`bar 0 0 0 1 1 1 rubber #1c1d1f o{r}
   bar 0 0 0 {r} .7 {r} steel-painted #d9cfae o.92
   box 0 .48 0 .12 .36 .012 steel-painted #d9cfae x12 @1
   bar .3 0 0 .2 .7 .2 chrome @1`,
 slick:`bar 0 0 0 1 1 1 rubber #17181a o{r}
   bar .9 0 0 {r} .08 {r} carbon-fibre
   bar .985 0 0 .82 .02 .82 plastic-gloss #d8b23a o.94 @2
   bar .97 0 0 .2 .05 .2 aluminium #c33 @2`,
 driver:`bar 0 0 0 1 1 1 steel-painted #b9bec2 o.93
   bar 0 0 0 .94 .8 .94 steel-painted #16181a o.9
   box 0 .5 0 .45 .42 .03 steel-painted #16181a x12 @1
   box 0 .74 0 .5 .1 .3 steel-painted #16181a @1
   bar .1 0 0 .17 1.2 .17 steel-painted #16181a @1`,
 wagon:`bar 0 0 0 1 1 1 steel-painted #b9bec2 o.9
   bar 0 0 0 .92 .8 .92 steel-painted #16181a o.86
   box 0 .5 0 .4 .4 .05 steel-painted #16181a x9 @1
   bar .1 0 0 .22 1.1 .22 steel-painted #16181a @1`,
 tractor:`bar 0 0 0 .96 .9 .96 rubber #202124 o{r}
   box 0 .955 0 .92 .045 .06 rubber #202124 x16 @1
   bar .2 0 0 {r} .5 {r} steel-painted #a9abab
   bar .55 0 0 .25 .4 .25 steel-painted #8f9498 @1`,
}

// A pane that lies on an ellipsoid about y, z with half axes a, b, c: how far it is to
// the side, how high over the middle, and half its size.
const onNose=(y,z,a,b,c)=>(u,up,w,h)=>{
 const ahead=c*sqrt(1-u*u/a/a-up*up/b/b),n=[u/a/a,up/b/b,ahead/c/c],size=hypot(...n)
 return `box ${u} ${R(y+up)} ${R(z+ahead)} ${w} ${h} .03 ${glass} r${R(atan2(n[0],n[2])*180/PI)||'.001'} t${R(-asin(n[1]/size)*180/PI)||'.001'} |`
}
const windshield=onNose(3.88,13,2,1.98,5.785)

// A coach of a railway with its front at 0, doors that slide, and the wall between them.
const metroDoors=[-2.6,-6.9,-11.2,-15.5]
const metroCoach=front=>`
   hull 0 0 0 - - - paint =metro
   hull 0 0 0 - - - pane =metro-cabin
   hull 0 0 0 - - - paint =metro-roof
   hull 0 0 0 - - - paint =metro-quarter @1
   box 0 .84 -9.05 1.3 .2 8.6 ${dark}
   ${each([-2.25,-15.85],z=>`box 0 .5 ${z} 1.15 .22 1.5 ${black} @1`)}
   box .001 3.02 -9.05 8.9 .1 .012 paint +s | @1
   ${each(metroDoors,z=>`box .003 1.98 ${z} .66 .97 .012 paint +s | @2
   box .012 2.42 ${z+.31} .23 .42 .012 ${glass} +s | @2
   box .012 2.42 ${z-.31} .23 .42 .012 ${glass} +s | @2
   box .013 1.98 ${z} .008 .95 .012 ${black} +s | @2`)}
   ${each([-.75,-4.75,-9.05,-13.35,-17.35],(z,i)=>`box .002 2.42 ${z+(z===-.75?-.1:z===-17.35?.1:1.17)} ${z===-.75||z===-17.35?.2:.28} .56 .012 paint +s | @1
   ${z===-.75||z===-17.35?'':`box .002 2.42 ${z-1.17} .28 .56 .012 paint +s | @1`}`)}
   box .004 1.62 -9.05 8.9 .02 .006 galvanized-steel +s | @3
   box .004 1.3 -9.05 8.9 .02 .006 galvanized-steel +s | @3
   box 0 1.15 -9.05 1.44 .03 8.9 linoleum #4a4c4e @2
   ${each([-4.75,-9.05,-13.35],z=>`box 1.2 1.52 ${z} .24 .05 1.35 plastic-gloss #7f9db8 | @2
   box 1.44 1.86 ${z} .03 .3 1.35 plastic-gloss #7f9db8 | @2`)}
   ${each([-2.6,-6.9,-11.2,-15.5],z=>`rod 0 2.25 ${z} .02 1.1 .02 stainless-steel @3`)}
   led .55 3.24 -9.05 .07 .012 8.4 inside | @1
   box 0 3.7 -5 .7 .06 1.6 ${grey} @2
   box 0 3.7 -13 .7 .06 1.6 ${grey} @2
   ${front?`
   box 0 2.5 .008 1.2 .5 .02 ${glass} +f @1
   box 0 2.4 .012 .34 .85 .02 paint +f @1
   box 0 2.62 .03 .25 .42 .02 ${glass} +f @1
   log .82 3.26 -.06 .17 .1 .17 paint2
   led .95 1.62 .01 .16 .09 .02 ${front} +f |
   led .62 1.62 .01 .1 .06 .02 ${front} +f | @2
   led 0 3.12 .01 .5 .09 .02 inside +f @1
   box 0 1.05 .03 .3 .16 .16 ${black} +f @1
   arm .42 1.2 .05 .42 2.9 -.02 .016 stainless-steel | @3${front==='head'?`
   hull .75 1.57 -.9 .23 .09 .25 leather-black =seat @3
   hull .75 1.95 -1.2 .23 .35 .07 leather-black =backrest r180 @3`:''}
   box .9 1.02 .02 .5 .05 .04 ${black} +f | @2`:`
   box 0 2.3 .12 .9 1.05 .14 ${black} @1`}`
const metroAt=[36.7,18.35,-18.35,-36.7]

// A stretch of a fast train, its middle at 0.
const expressMiddle=(half,seats)=>`
   hull 0 1.175 0 1.68 .775 ${half} paint2 =express
   hull 0 2.75 0 1.68 .85 ${half} pane =express-cabin
   hull 0 3.16 0 1.625 .44 ${half} paint2 =express-roof
   box 0 .62 0 1.52 .3 ${half-.1} ${dark} @1
   box .002 1.66 0 ${half} .09 .012 paint +s |
   ${each(seats,z=>`box .001 2.3 ${z+.52} .2 .44 .012 paint2 +s | @1`)}
   box .004 1.98 ${half-1} .42 .86 .012 paint2 +s | @2
   box .014 2.3 ${half-1} .2 .3 .012 ${glass} +s | @2
   box 0 1.25 0 1.55 .03 ${half-.05} wool-carpet #3a4250 @2
   box .95 1.72 ${R((seats[0]+seats.at(-1))/2)} .56 .09 ${R((seats[0]-seats.at(-1))/2+.22)} velvet #35507a | @3
   ${each(seats,z=>`hull .95 2.08 ${z-.28} .56 .4 .07 velvet #35507a =backrest r180 | @3`)}
   led .5 3.2 0 .1 .012 ${half-1} inside | @1`
const expressEnd=lamps=>`
   hull 0 0 0 - - - paint2 =express-nose
   hull 0 0 0 - - - ${glass} =express-screen
   box .003 1.5 -5.4 3.2 .07 .012 paint +s | @1
   led .62 1.28 .01 .2 .06 .03 ${lamps} +f |
   log 0 .95 -.02 .28 .03 .28 paint2 @2
   box .003 2.0 -8.3 .4 .8 .012 paint2 +s | @2
   box .012 2.35 -8.3 .2 .28 .012 ${glass} +s | @2
   box 0 .5 -5 1.35 .2 3.6 ${black} @1`
const row=(from,to,step)=>{const list=[];for(let z=from;z>=to;z-=step)list.push(R(z));return list}
const expressAt=[25.175,0,-25.175]

// A row of flat pieces along a bend, u to the side and half as wide as r.
const bend=(u,r,points,substance,options='')=>points.slice(1).map((b,i)=>{
 const a=points[i],dy=(b[0]-a[0])*.05,dz=(b[1]-a[1])*.05
 return `beam ${u} ${R(a[0]-dy)} ${R(a[1]-dz)} ${u} ${R(b[0]+dy)} ${R(b[1]+dz)} ${r} ${substance} d.018 ${options}`
}).join('\n')
// Lamps, plates and bumpers of a car that stands by itself, seen from both ends.
const plateAt=(y,v,back)=>`led 0 ${y} ${v} .1 .1 .006 plate @${back?1:2}`

// A car with round lamps, chrome and a bonnet that one can see.
const classic=({shape:s,belt,cowl,brow,pillars=[],doors,handles,sill,shoulder,lamps,ring=.03,tail,rear,mirror,seats,dash,plates,bumper,two,long})=>[{text:`
   hull 0 0 0 - - - paint =${s}
   hull 0 0 0 - - - pane =${s}-cabin
   hull 0 0 0 - - - ${two?'paint2':'paint'} =${s}-roof
   hull 0 0 0 - - - ${two?'paint2':'paint'} =${s}-quarter @1
   arm 0 ${cowl[0]} ${cowl[1]-.03} 0 ${brow[0]-.008} ${brow[1]-.03} .022 ${two?'paint2':'paint'} +s | @1
   ${each(pillars,([z,w])=>`box .002 ${(belt+brow[0])/2} ${z} ${w} ${(brow[0]-belt)/2} .008 ${two?'paint2':'paint'} +s | @1`)}
   ${each(lamps,([u,y,r])=>`log ${u} ${y} .002 ${r} ${ring} ${r} chrome +f | @1
   ball ${u} ${y} ${ring} ${R(r*.86)} ${R(r*.86)} .03 head +f |`)}
   led ${lamps[0][0]} ${R(lamps[0][1]-lamps[0][2]*1.7)} .004 .05 .022 .012 turn +f | @1
   led ${tail[0]} ${tail[1]} .001 ${tail[2]} ${tail[3]} .014 tail +b |
   led ${tail[0]} ${R(tail[1]+tail[3]*1.3)} .001 ${tail[2]} ${R(tail[3]*.45)} .014 stop +b | @1
   led ${tail[0]} ${R(tail[1]-tail[3]*1.3)} .001 ${tail[2]} ${R(tail[3]*.35)} .014 turn +b | @1
   led ${R(tail[0]-tail[2]*1.9)} ${tail[1]} .001 ${R(tail[2]*.6)} ${R(tail[3]*.4)} .012 back +b | @2
   ${rear?`hull 0 ${rear[0]} .003 ${rear[1]} ${rear[2]} .006 glass-tinted =trapeze +b @1`:''}
   hull 0 ${bumper[0]} ${R(long/2-.03)} ${bumper[2]} ${bumper[3]??.05} .06 chrome =pillow @1
   hull 0 ${bumper[1]} ${R(.03-long/2)} ${bumper[2]} ${bumper[3]??.05} .06 chrome =pillow @1
   led 0 ${plates[0]} .03 .1 .1 .006 plate +f @2
   led 0 ${plates[1]} .02 .1 .1 .006 plate +b @1
   ball ${mirror[0]} ${mirror[1]} ${mirror[2]} .075 .05 .03 chrome | @1
   ${each(doors,z=>`box -.0015 ${(sill+shoulder)/2} ${z} .004 ${(shoulder-sill)/2} .004 plastic-matte #060607 +s | @3`)}
   ${each(handles,z=>`box .014 ${belt-.14} ${z} .06 .011 .012 chrome +s | @2`)}
   arm -.04 .012 ${cowl[1]-.03} -.34 .012 ${cowl[1]-.17} .006 chrome +t @3
   arm .36 .012 ${cowl[1]-.03} .06 .012 ${cowl[1]-.17} .006 chrome +t @3
   box 0 ${dash[0]} ${dash[1]} ${dash[2]} .05 .1 ${two?'paint':'paint2'} @3
   log ${seats[0][0]} ${R(dash[0]+.02)} ${R(dash[1]-.24)} .19 .011 .19 helm o.9 t${dash[3]??28} driver @3
   ${each(seats,([u,y,z,w])=>`hull ${u} ${y} ${z} ${w} .27 .09 leather-brown =backrest r180 t10 @3`)}`}]

// The unit that pulls a long trailer, as far as the plan of a lorry does not draw it.
const tractorUnit=`box 0 .82 5.2 .42 .15 2.9 ${dark} @1
   hull 0 3.18 7.05 1.12 .42 .92 paint =wedge r180
   box 1.2 1.9 6.05 .03 .85 .32 paint | @1
   box 1.05 .62 5.0 .18 .28 .75 aluminium #b9bcc0 |
   box 0 1.12 3.6 .5 .05 .6 ${dark} @1
   arm -.3 1.5 5.95 -.3 1.6 5.4 .03 rubber #2a5fb0 @3
   arm .1 1.5 5.95 .1 1.6 5.4 .03 rubber #b3202a @3`
const trailerWheels=`box 0 .92 -5.2 .5 .12 2.7 ${dark} @1
   box 1.12 .72 -.2 .04 .32 2.6 ${grey} | @1
   box .7 .55 2.6 .07 .45 .07 ${dark} | @1
   box 0 .62 -8.1 1.15 .07 .05 ${dark} @1
   led 1.0 .84 -8.2 .16 .06 .03 tail |
   led .74 .84 -8.2 .08 .05 .032 stop | @1
   led 1.18 .84 -8.2 .05 .05 .032 turn | @1
   led 0 .8 -8.24 .1 .1 .006 plate @1
   ${each([-3.9,-5.2,-6.5],z=>`${bend(1.05,.2,[[.9,z+.55],[1.1,z+.3],[1.13,z],[1.1,z-.3],[.9,z-.55]],dark,'| @2')}`)}`

export const morePlans={
 air:({body})=>[{text:body}],
 train:()=>[],
 // The same ferry seen from either end.
 craft:({body})=>[{text:body}],
 // What draws its own body, in the four ways the rest of the program tells apart: a car,
 // a lorry, something open, and a machine that is not on its way anywhere.
 'own-car':({body})=>[{text:body}],
 'classic-car':classic,
 tractor:({body})=>[{text:body}],
 forklift:({body})=>[{text:body}],
 'three-wheeler':({body})=>[{text:body}],
 cable:({body})=>[{text:body}],
 crawler:({body})=>[{text:body}],
 crane:({body})=>[{text:body}],
}

export const moreRows=[
 {id:46,name:'helicopter',label:'Helicopter',words:['chopper','rotorcraft','whirlybird'],colours:'b3202a+f1f1ee 1f3f6b+f1f1ee e0b81c+23262b 23262b+b9c0c6',long:10.93,wide:2.1,high:3.145,plan:'air',top:60,
  source:'Airbus H125: fuselage 10.93 m long, 3.145 m high, rotor of 10.69 m (Wikipedia). The width over its skids is assumed',
  turning:{rotor:41,tail:200},floor:.8,crew:[['sit',.42,1.18,3.2],['sit*',-.42,1.18,3.2],['sit*',.5,1.18,2.1],['sit*',-.5,1.18,2.1]],
  body:`hull 0 0 0 - - - paint =heli-body
   hull 0 0 0 - - - pane =heli-cabin
   hull 0 0 0 - - - paint =heli-rear
   hull 0 2.52 1.35 .5 .3 1.75 paint =launch
   hull 0 2.62 .0 .3 .24 .8 ${dark} =pillow @1
   arm 0 1.92 .1 0 2.12 -5.05 .36 paint >.62
   hull 0 2.62 -4.98 .045 .52 .5 paint2 =fin
   hull 0 1.62 -4.9 .04 .42 .36 paint2 =fin t180 @1
   box 0 2.08 -3.55 1.05 .025 .2 paint2
   arm 1.0 .045 1.0 1.0 .045 3.7 .045 ${dark} |
   arm 1.0 .05 3.7 1.0 .22 4.05 .04 ${dark} | @1
   arm 1.0 .08 1.7 .5 .6 1.7 .04 ${dark} |
   arm 1.0 .08 3.2 .5 .6 3.2 .04 ${dark} |
   box .003 1.72 2.55 .045 .55 .012 paint +s | @1
   box .003 1.72 1.55 .05 .55 .012 paint +s | @1
   arm 0 2.36 3.4 0 1.35 5.2 .03 paint @1
   box .004 1.1 2.95 .008 .28 .004 ${black} +s | @3
   box .004 1.1 2.05 .008 .28 .004 ${black} +s | @3
   box .006 1.34 2.65 .08 .015 .012 ${black} +s | @3
   box 0 .78 2.6 .7 .02 1.6 ${dark} @3
   hull 0 1.3 4.35 .5 .22 .22 ${black} =pillow @3
   ${each([[.42,2.86],[-.42,2.86],[.5,1.76],[-.5,1.76]],([u,z])=>`hull ${u} 1.45 ${z} .23 .4 .08 leather-black =backrest r180 @3
   hull ${u} 1.1 ${z+.3} .23 .09 .25 leather-black =seat @3`)}
   rod 0 2.82 2.45 .07 .22 .07 aluminium #6a6e72
   led 1.0 2.08 -3.55 .02 .03 .05 beacon2 @2
   led 0 .5 2.6 .05 .04 .05 beacon2 @2
   led 0 .56 4.6 .12 .04 .1 head`,
  blocks:[{name:'rotor',move:'turn',at:[0,2.99,2.45],text:`
   rod 0 .03 0 .16 .125 .16 aluminium #4a4d50 >.4
   ${each([0,120,240],a=>`box ${R(2.86*sin(a*PI/180))} 0 ${R(2.86*cos(a*PI/180))} .175 .018 2.48 ${dark} r${a||'360'}
   box ${R(.3*sin(a*PI/180))} 0 ${R(.3*cos(a*PI/180))} .06 .035 .3 aluminium #6a6e72 r${a||'360'} @2`)}`},
  {name:'tail',move:'pitch',at:[-.16,2.14,-4.92],text:`
   bar .05 0 0 .06 .12 .06 aluminium #4a4d50 @1
   box 0 .48 0 .012 .45 .09 ${dark}
   box 0 -.48 0 .012 .45 .09 ${dark}`}]},
 {id:47,name:'airliner',label:'Airliner',words:['plane','aeroplane','airplane','jet','passenger jet','aircraft','jetliner'],colours:'1f4e9b+f2f2ee b3202a+f2f2ee 1d6b4f+f2f2ee 5d666b+e6e8ea',long:37.57,wide:34.1,high:11.76,plan:'air',top:230,arch:false,retracts:true,
  source:'Airbus A320: 37.57 m long, span 34.10 m, 11.76 m high (Wikipedia). Nose wheel to main wheels 12.64 m, assumed',
  base:12.64,front:13.7,axles:[[13.7,1,1,0,.38,'aircraft',0,.22],[1.06,0,1,0,.585,'aircraft',3.795,.42]],tyre:1.17,rim:'aircraft',
  body:`log 0 3.9 2.5 2 10.5 2 paint2
   ball 0 3.88 13 2 1.98 5.785 paint2
   arm 0 3.9 -6 0 5.2 -18.785 2 paint2 >.82
   hull 0 2.35 1.2 1.75 .62 4.6 paint2 =pillow @1
   box 1.985 3.62 2.4 .012 .07 10.4 paint | @1
   box 1.968 4.24 2.3 .02 .11 9.6 ${dark} | @-2
   box 1.972 4.26 2.3 .02 .17 .115 ${glass} *37:0:0:.53 | @2
   ${windshield(.44,.98,.42,.36)}
   ${windshield(1.08,.9,.34,.33)} @1
   ${windshield(1.44,.82,.36,.27)} @1
   box 1.985 3.9 13.1 .012 .95 .42 paint2 | @2
   box 1.99 3.9 12.66 .006 .95 .012 ${grey} | @3
   box 1.99 3.9 13.54 .006 .95 .012 ${grey} | @3
   box 1.99 3.9 -7.4 .006 .9 .012 ${grey} | @3
   hull 8.95 3.25 -1.2 3.05 .3 8.3 aluminium #b9bec3 =wing r112.5 t-5 |
   hull 17.0 4.1 -4.85 .035 .62 .55 paint =fin r180 | @1
   ${each([5.2,8.4,11.6],u=>`limb-v ${u} ${R(2.62+.09*u-.18)} ${R(-1.6-.41*(u-5))} .16 1.3 .16 aluminium #b9bec3 | @2`)}
   hull 3.2 5.05 -16.3 1.65 .13 3.15 paint2 =wing r118 t-5 |
   hull 0 8.72 -14.85 .19 3.04 3.0 paint =fin
   hull 0 6.0 -12.2 .1 .5 1.6 paint =fin @1
   log 5.75 1.72 5.0 1.18 1.5 1.18 paint o.86 |
   log 5.75 1.72 4.6 1.04 .9 1.04 ${black} | @1
   log 5.75 1.72 6.42 1.1 .12 1.1 aluminium #d8dbde o.9 | @1
   log 5.75 1.72 5.7 .3 .25 .3 aluminium #6a6e72 >.7 r180 | @2
   limb-v 5.75 1.72 3.1 .8 1.2 .8 aluminium #8a8e92 |
   box 5.75 2.75 2.9 .16 .45 2.2 paint2 | t4 @1
   led 17.05 3.92 -4.6 .05 .05 .12 beacon2 | @2
   led 0 1.72 1.2 .1 .08 .16 beacon2 @2
   led 1.9 2.75 3.6 .16 .1 .06 head |`,
  blocks:[{name:'gear',move:'lift',at:[0,0,0],text:`
   arm 3.795 .585 1.06 3.6 3.0 1.06 .13 aluminium #a9adb2 |
   arm 3.7 1.5 1.06 2.3 2.7 1.06 .07 aluminium #a9adb2 | @2
   box 4.05 1.5 1.06 .03 .7 .4 paint2 | @2
   arm 0 .38 13.7 0 2.2 13.75 .09 aluminium #a9adb2
   arm 0 1.1 13.8 0 2.1 14.8 .05 aluminium #a9adb2 @2
   box .3 1.75 14.2 .02 .3 .8 paint2 | @2`}]},
 {id:48,name:'light-aircraft',label:'Light aircraft',words:['small plane','propeller plane','light plane','private plane'],colours:'b3202a+f2f2ee 1f4e9b+f2f2ee 1d6b3f+f2f2ee',long:8.28,wide:11,high:2.72,plan:'air',top:60,arch:false,
  source:'Cessna 172: 27 ft 2 in long, span 36 ft 1 in, 8 ft 11 in high (Wikipedia). Nose wheel to main wheels 1.65 m, assumed',
  base:1.65,front:2.72,axles:[[2.72,1,0,0,.19,'aircraft',0],[1.07,0,0,0,.215,'aircraft',1.2]],tyre:.43,tread:.15,rim:'aircraft',
  turning:{propeller:250},crew:[['drive',-.26,1.08,1.02],['sit*',.26,1.08,1.02],['sit*',-.24,1.08,.12],['sit*',.24,1.08,.12]],
  body:`hull 0 0 0 - - - paint2 =plane-body
   hull 0 0 0 - - - pane =plane-cabin
   hull 0 0 0 - - - paint2 =plane-tail
   hull 0 2.24 1.02 5.5 .12 .82 paint2 =wing-straight
   hull 0 1.42 -3.72 1.72 .05 .42 paint2 =wing-straight
   hull 0 2.12 -3.55 .05 .6 .59 paint =fin
   hull 0 1.6 -2.75 .035 .12 .7 paint2 =fin @1
   box .004 1.32 1.5 2.2 .05 .008 paint +s | @1
   box .004 1.24 1.5 2.2 .012 .008 paint +s | @2
   arm .5 .92 1.05 2.55 2.14 1.1 .03 paint2 |
   arm .4 .72 1.1 1.17 .24 1.07 .035 paint2 |
   hull 1.2 .24 1.02 .11 .13 .42 paint2 =launch | @1
   arm 0 .19 2.72 0 .8 2.62 .035 aluminium #a9adb2
   hull 0 .24 2.68 .1 .13 .36 paint2 =launch @1
   arm .53 1.5 1.98 .46 2.12 1.32 .025 paint2 | @1
   box .004 1.82 .42 .04 .32 .01 paint2 +s | @1
   box .004 1.82 -.62 .06 .32 .01 paint2 +s | @1
   box .004 1.1 1.32 .007 .34 .004 ${black} +s | @3
   box .004 1.1 .4 .007 .34 .004 ${black} +s | @3
   box .3 1.2 3.84 .1 .07 .012 ${black} | @1
   led .16 .95 3.84 .06 .05 .012 head |
   box 0 1.34 1.78 .46 .13 .04 ${black} @3
   log -.26 1.42 1.56 .14 .012 .14 helm o.8 @3
   box 0 .74 .6 .42 .02 1.3 wool-carpet #3a3c40 @3
   ${each([[.26,.68],[-.26,.68],[.24,-.22],[-.24,-.22]],([u,z])=>`hull ${u} 1.4 ${z} .2 .36 .07 leather-brown =backrest r180 @3
   hull ${u} .985 ${z+.3} .2 .09 .24 leather-brown =seat @3`)}
   led 5.42 2.26 1.1 .03 .03 .08 beacon2 @2
   led 0 2.72 -4.0 .03 .03 .03 beacon2 @2
   arm 0 2.3 .2 0 2.62 .0 .008 ${black} @3`,
  blocks:[{name:'propeller',move:'roll',at:[0,1.12,3.9],text:`
   log 0 0 .1 .15 .14 .15 paint >.75
   box 0 .5 0 .02 .46 .075 ${dark} r90
   box 0 -.5 0 .02 .46 .075 ${dark} r90`}]},
 {id:49,name:'metro-train',label:'Elevated train',words:['metro','subway','subway train','underground','tube','el train','train','commuter train'],halts:true,top:22,long:73.4,wide:2.98,high:3.66,base:13.57,front:34.5,plan:'train',arch:false,hide:1,cloth:'stainless-steel',
  source:'R160 subway car, four of them: 60 ft 2.52 in long, 9 ft 9.28 in wide, 12 ft 0.29 in high (Wikipedia). 4 x 18.35 m makes 73.4 m, and the wheelbase from bogie to bogie is assumed',
  colours:'c9ccd0 b9bdc2 d2d4d6',
  axles:metroAt.flatMap((z,k)=>[-1.2,-3.3,-14.8,-16.9].map(v=>[R(z+(k>1?18.1:0)+(k>1?-18.1-v-18.1+18.1:v)+(k>1?0:0)),0,0,k])),hinges:[18.35,0,-18.35],tyre:.864,tread:.13,rim:'rail',
  blocks:metroAt.map((z,k)=>({section:k,at:[0,0,z],by:k>1?[-1,1,-1]:[1,1,1],text:metroCoach(k===0?'head':k===3?'tail':'')})),
  crew:[['sit',.75,1.66,35.8],...metroAt.flatMap((z,k)=>[-4.2,-5.2,-8.6,-9.5,-13.1].map((v,i)=>['sit*',i%2?1.12:-1.12,1.57,R(z+(k>1?-v:v)),i%2?-90:90])),...metroAt.map((z,k)=>['ride*',.3,1.18,R(z+(k>1?6.6:-6.6))])]},
 {id:50,name:'high-speed-train',label:'High-speed train',words:['bullet train','fast train','express train','intercity train','train'],halts:true,top:80,long:100.7,wide:3.36,high:3.6,base:17.5,front:46.6,plan:'train',arch:false,hide:1,cloth:'plastic-gloss',
  source:'N700 train, two end cars and two between: 25.35 and 25 m long, 3.36 m wide, 3.6 m high (Wikipedia). 2 x 25.35 and 2 x 25 m makes 100.7 m, the wheelbase from bogie to bogie is assumed',
  colours:'1f4e9b 1f4e9b b3202a 1d6b4f',
  axles:[[46.6,0,0,0],[44.1,0,0,0],[30.3,0,0,0],[27.8,0,0,0],[22.5,0,0,1],[20,0,0,1],[5,0,0,1],[2.5,0,0,1],[-2.5,0,0,2],[-5,0,0,2],[-20,0,0,2],[-22.5,0,0,2],[-27.8,0,0,3],[-30.3,0,0,3],[-44.1,0,0,3],[-46.6,0,0,3]],
  hinges:[25.1,0,-25.1],tyre:.86,tread:.13,rim:'rail',
  blocks:[{at:[0,0,50.35],text:expressEnd('head')},{at:[0,0,33.3],text:expressMiddle(8.1,row(5.4,-6.6,1.04))},
   {section:1,at:[0,0,12.55],text:expressMiddle(12.4,row(9.7,-10.9,1.04))},{section:2,at:[0,0,-12.55],by:[-1,1,-1],text:expressMiddle(12.4,row(9.7,-10.9,1.04))},
   {section:3,at:[0,0,-33.3],by:[-1,1,-1],text:expressMiddle(8.1,row(5.4,-6.6,1.04))},{section:3,at:[0,0,-50.35],by:[-1,1,-1],text:expressEnd('tail')}],
  crew:[[1.04,33.4],[-1.04,31.32],[1.04,29.24],[1.04,20.17],[-1.04,14.97],[1.04,8.73],[-1.04,4.57]].map(([u,z])=>['sit*',u,1.8,z]),floor:1.28},
 {id:51,name:'ferry',wears:['boatman'],label:'Car ferry',words:['ferry boat','ferryboat','ship','vehicle ferry'],halts:true,top:9,long:110.41,wide:25.35,high:23,plan:'boat',floor:12.6,wake:1,
  source:'Olympic class ferry: 362 ft 3 in x 83 ft 2 in (Wikipedia). The height above the water is assumed',
  colours:'14532d 14532d 1f3f6b',
  crew:[['steer',0,16.1,38.2],['ride*',8,12.6,30],['ride*',-9,12.6,24],['ride*',10,12.6,5],['ride*',-10,12.6,-8],['ride*',9,12.6,-20],['ride*',2,8.98,48.5],['ride*',-3,8.98,47.5],['ride*',4.4,8.98,49],['ride*',0,8.98,-48]],
  body:`hull 0 .9 0 12.675 2.1 55.205 plastic-gloss #f2f2ee =ferry-hull
   hull 0 2.75 0 12.675 .35 55.205 paint =ferry-hull
   hull 0 3.12 0 12.3 .04 54.6 asphalt-worn =ferry-hull @1
   box 12.1 5.8 0 .4 2.7 35 plastic-gloss #f2f2ee |
   box 7.2 5.8 0 .5 2.7 30 plastic-gloss #f2f2ee | @1
   box .001 6.3 0 2.6 1.0 .02 ${dark} *7:0:0:9.4 +s |
   ${each([39,42.5,46],z=>`box 11.9 5.8 ${z} .35 2.7 .3 plastic-gloss #f2f2ee | @1
   box 11.9 5.8 ${-z} .35 2.7 .3 plastic-gloss #f2f2ee | @1`)}
   hull 0 8.65 0 12.675 .3 51.5 plastic-gloss #f2f2ee =ferry-hull
   hull 0 8.96 0 12.3 .02 50.8 decking #6f7a72 =ferry-hull @1
   hull 0 10.4 0 12.1 1.65 44.5 plastic-gloss #f2f2ee =ferry-hull
   hull 0 10.65 0 12.13 .6 44.0 ${glass} =ferry-hull
   box 12.1 10.65 0 .06 .62 .24 plastic-gloss #f2f2ee *22:0:0:2.6 | @1
   box 0 10.65 44.3 .22 .62 .2 plastic-gloss #f2f2ee *6:1.7 @1
   box 0 10.65 -44.3 .22 .62 .2 plastic-gloss #f2f2ee *6:1.7 @1
   hull 0 12.35 0 12.675 .25 47.5 plastic-gloss #f2f2ee =ferry-hull
   hull 0 12.35 0 12.7 .1 47.55 paint =ferry-hull @1
   hull 0 13.9 0 8.2 1.35 26 plastic-gloss #f2f2ee =ferry-hull
   box 8.2 14.1 0 .03 .5 .8 ${glass} *14:0:0:2.7 | @1
   hull 0 15.45 0 9 .2 41.5 plastic-gloss #f2f2ee =ferry-hull
   ${each([1,-1],s=>`hull 0 15.95 ${38*s} 3.8 .9 2.6 plastic-gloss #f2f2ee =octagon
   hull 0 17.45 ${38*s} 3.75 .65 2.55 pane =octagon
   hull 0 18.25 ${38*s} 4.2 .17 3.0 paint =octagon
   ${each([-2.4,-.8,.8,2.4],u=>`box ${u} 17.45 ${40.5*s} .07 .65 .07 plastic-gloss #f2f2ee @2`)}
   rod 0 19.6 ${37*s} .12 1.3 .12 plastic-gloss #f2f2ee @1
   rod 0 16.9 ${s*39.4} .3 .02 .3 ${dark} @4
   box 0 13.0 ${s*46.2} 8 .02 .03 ${grey} @2
   box 0 13.45 ${s*46.2} 8 .025 .03 ${grey} @2`)}
   log 0 17.15 38.55 .2 .02 .2 helm o.86 t25 @3
   box 0 16.9 0 2.2 1.4 4.6 plastic-gloss #f2f2ee
   ${each([1,-1],s=>`hull 0 19.5 ${3*s} 1.5 2.3 1.6 plastic-gloss #f2f2ee =octagon
   hull 0 21.2 ${3*s} 1.55 .7 1.65 paint =octagon
   hull 0 21.85 ${3*s} 1.2 .12 1.3 ${black} =octagon @1`)}
   rod 0 20.4 -8 .16 2.6 .16 plastic-gloss #f2f2ee
   box 0 21.4 -8 1.4 .06 .06 plastic-gloss #f2f2ee @1
   box 12.3 13.0 0 .03 .02 30 ${grey} | @2
   box 12.3 13.45 0 .03 .025 30 ${grey} | @2
   rod 12.3 13.05 0 .03 .42 .03 ${grey} *16:0:0:4 | @3
   ${each([-9.6,-4.6,4.6,9.6],u=>`limb-u ${u} 14.0 34 .5 1.1 .5 plastic-gloss #e2622b @2`)}
   hull 10.2 13.5 -31 .9 .5 2.6 plastic-gloss #e2622b =launch | @1
   ${each([[-9.6,47,'8d1f22','saloon'],[-3.8,49,'c9ccd0','crossover'],[.2,46,'23262b','saloon'],[4.2,49.5,'2d4a78','small-car'],[9.7,46.5,'f2f2ee','crossover'],[-3.6,-48,'d8b23a','small-car'],[3.4,-47,'5d666b','saloon'],[-9.8,-46.5,'2d4a78','crossover'],[9.6,-47,'8d1f22','small-car']],([u,z,c,s])=>`hull ${u} 3.3 ${z} - - - car-paint #${c} =${s} @2
   hull ${u} 3.3 ${z} - - - ${glass} =${s}-cabin @2`)}
   led 3 15.7 41.3 .2 .12 .1 head |
   led 0 18.5 -41 .1 .08 .06 tail
   word 0 14.0 26.05 5 .5 .04 paint =FERRY @3`},
 {id:52,name:'harbour-ferry',wears:['boatman'],label:'Harbour ferry',words:['passenger ferry','ferry','ferry boat','ferryboat','harbor ferry'],halts:true,top:6,long:33.76,wide:8.6,high:9.6,plan:'boat',floor:3.72,wake:1,
  source:'Star Ferry of 1964: 33.76 x 8.6 m (starferry.com.hk). The height above the water is assumed',
  colours:'1d5a3a 1d5a3a 1f3f6b 7a2430',
  crew:[['steer',0,6.66,9.99],...[[2.2,8.74],[-2.2,7.54],[2.6,5.14],[-1.6,3.94],[2.2,-4.06],[-2.6,-5.26],[1.8,-6.46]].map(([u,z])=>['sit*',u,4.155,z]),['ride*',3.4,3.745,12.4],['ride*',-1.2,3.745,13.2],['ride*',-3.5,3.745,-11.8]],
  body:`hull 0 .35 0 4.3 1.05 16.88 paint =ferry-hull
   hull 0 1.44 0 4.3 .06 16.88 plastic-gloss #f2f2ee =ferry-hull
   hull 0 2.5 0 4.0 1.05 14.6 plastic-gloss #f2f2ee =ferry-hull
   box 4.0 2.75 0 .02 .42 .62 ${glass} *13:0:0:1.75 | @1
   box 4.01 1.75 0 .02 .16 11.5 paint | @2
   hull 0 3.62 0 4.3 .1 16.4 paint =ferry-hull
   hull 0 3.73 0 4.1 .012 16 decking #7a6a50 =ferry-hull @1
   ${each([1,-1],s=>`box 4.15 4.15 0 .04 .42 10.4 paint | @1`).split('\n')[0]}
   ${each([1,-1],s=>`arm 4.1 4.55 ${10.4*s} 1.85 4.55 ${16.1*s} .05 plastic-gloss #f2f2ee | @1
   arm 4.1 4.15 ${10.4*s} 1.85 4.15 ${16.1*s} .03 plastic-gloss #f2f2ee | @2
   arm 1.85 4.55 ${16.1*s} -1.85 4.55 ${16.1*s} .05 plastic-gloss #f2f2ee @1
   rod 1.85 4.1 ${16.1*s} .05 .46 .05 plastic-gloss #f2f2ee | @2`)}
   rod 4.0 5.05 0 .07 1.35 .07 plastic-gloss #f2f2ee *9:0:0:2.5 | @1
   hull 0 6.5 0 4.25 .12 14.2 plastic-gloss #f2f2ee =ferry-hull
   hull 0 6.6 0 4.0 .06 13.6 paint =ferry-hull @1
   hull 0 4.95 0 1.1 1.4 2.2 plastic-gloss #f2f2ee =octagon @1
   ${each([10,8.8,7.6,6.4,5.2,4,-4,-5.2,-6.4,-7.6,-8.8,-10],z=>`box 2.2 4.12 ${z} 1.35 .04 .24 teak #9a6a3c | @2
   box 2.2 4.5 ${z-.24} 1.35 .2 .03 teak #9a6a3c | @2`)}
   ${each([1,-1],s=>`hull 0 7.05 ${9.6*s} 1.35 .42 1.3 plastic-gloss #f2f2ee =octagon
   hull 0 7.95 ${9.6*s} 1.32 .5 1.27 pane =octagon
   hull 0 8.55 ${9.6*s} 1.5 .1 1.5 paint =octagon
   ${each([-.55,.55],u=>`box ${u} 7.95 ${10.87*s} .05 .5 .04 plastic-gloss #f2f2ee @2`)}
   limb-u 0 6.95 ${12.6*s} .32 .32 .32 plastic-gloss #e2622b @2`)}
   log 0 7.75 10.35 .3 .02 .3 helm o.86 t20 @3
   rod 0 7.7 0 .75 1.1 .75 plastic-gloss #f2f2ee
   rod 0 8.55 0 .77 .3 .77 ${black}
   rod 0 8.0 -4 .05 1.6 .05 plastic-gloss #f2f2ee
   limb-v 3.1 6.95 0 .25 .8 .25 plastic-gloss #e2622b | @2
   hull 0 1.0 0 4.36 .1 16.92 rubber #1c1d1f =ferry-hull @1
   led .6 8.75 10.8 .08 .07 .06 head |
   led 0 6.9 -13.4 .06 .05 .05 tail
   led 1.8 6.3 0 .06 .02 12 inside | @1`},
 {id:53,name:'convertible',label:'Convertible',words:['roadster','cabriolet','cabrio','spider','open car','open top car','soft top'],long:3.915,wide:1.735,high:1.23,base:2.31,front:1.13,tyre:'195/50 R16',rim:'five',plan:'own-car',open:true,
  source:'Mazda MX-5 (ND): 3915 x 1735 x 1225 to 1235 mm, wheelbase 2310 mm (Wikipedia)',colours:'b3151b b3151b f2f2ee 23262b 2d4a78 8a8e92 1d5a3a',
  crew:[['drive',-.36,.37,-.24],['sit',.36,.37,-.265]],
  body:`hull 0 0 0 - - - paint =open-front
   hull 0 0 0 - - - paint =open-rear
   box .8 .555 -.14 .0675 .32 .56 paint |
   box 0 .27 -.14 .76 .05 .56 ${dark}
   box .74 .84 -.14 .05 .035 .54 ${black} | @1
   arm .70 .84 .62 .60 1.17 .12 .024 ${black} |
   arm -.60 1.19 .12 .60 1.19 .12 .024 ${black}
   hull 0 1.01 .37 .67 .29 .01 pane =trapeze t-56
   box 0 .81 .33 .74 .07 .16 ${dark} @1
   log -.36 .83 .12 .18 .013 .18 helm o.88 t24 driver @2
   ${each([-.36,.36],u=>`hull ${u} .29 -.18 .23 .09 .26 leather-brown =seat @1
   hull ${u} .72 -.49 .23 .33 .08 leather-brown =backrest r180 t12 @1
   hull ${u} 1.05 -.56 .13 .08 .05 leather-brown =pillow @2
   arm ${u-.14} .9 -.72 ${u-.14} 1.1 -.72 .02 aluminium @2
   arm ${u+.14} .9 -.72 ${u+.14} 1.1 -.72 .02 aluminium @2
   arm ${u-.14} 1.1 -.72 ${u+.14} 1.1 -.72 .02 aluminium @2`)}
   hull 0 .92 -.92 .64 .07 .2 cotton #17181b =pillow
   box 0 .5 -.1 .08 .1 .5 ${black} @3
   hull 0 .36 .002 .42 .1 .012 ${black} =pillow +f @1
   led .62 .60 .003 .15 .035 .014 head +f |
   led .66 .50 .003 .08 .02 .012 turn +f | @1
   led .60 .72 .001 .12 .045 .012 tail +b |
   led .60 .73 .004 .06 .03 .012 stop +b | @1
   led .44 .72 .001 .04 .03 .012 back +b | @2
   led .74 .72 .003 .04 .035 .012 turn +b | @1
   box 0 .34 .002 .5 .07 .012 ${black} +b @1
   log .42 .3 .02 .045 .05 .045 stainless-steel o.8 +b | @2
   ${plateAt(.42,1.965)}
   ${plateAt(.52,-1.972,1)}
   hull .955 .93 .42 .09 .06 .05 paint =pillow | @1
   box -.0015 .57 .43 .004 .3 .004 plastic-matte #060607 +s | @3
   box -.0015 .57 -.68 .004 .3 .004 plastic-matte #060607 +s | @3
   box .012 .74 -.5 .07 .014 .012 chrome +s | @2
   arm -.05 .012 .56 -.45 .012 .42 .007 rubber #0b0b0c +t @3`},
 {id:54,name:'vintage-car',label:'Vintage car',words:['old car','classic car','antique car','1930s car','oldtimer','veteran car','hot rod'],long:4.19,wide:1.7,high:1.82,base:2.63,front:1.5,axles:[[1.5,1,0,0,.38,'wire',.71],[-1.13,0,0,0,.38,'wire',.71]],tyre:.76,tread:.115,rim:'wire',plan:'own-car',arch:false,top:18,
  source:'Ford Model A saloon of 1930: 165 in long, 67 in wide, wheelbase 103.5 in (Wikipedia). The height is assumed',colours:'1c2c44 23262b 7a2430 1d3f2e 6a4a2e 23262b',
  crew:[['drive',-.31,.7,-.19],['sit*',.31,.74,-.2],['sit*',.28,.76,-.98]],
  body:`hull 0 0 0 - - - paint =vintage-car
   hull 0 0 0 - - - pane =vintage-car-cabin
   hull 0 0 0 - - - ${black} =vintage-car-roof
   hull 0 0 0 - - - paint =vintage-car-quarter
   hull 0 0 0 - - - paint =vintage-hood
   box 0 .92 1.58 .31 .33 .04 chrome
   box 0 .9 1.6 .25 .27 .035 #X#
   ball 0 1.29 1.58 .035 .05 .035 chrome @2
   ${each([.94,1.04,1.14,1.24],z=>`box .002 .92 ${z} .012 .17 .008 ${black} +s | @3`)}
   box .003 1.22 1.05 .5 .01 .01 chrome +s | @2
   ball .34 1.02 1.66 .115 .115 .1 chrome |
   ball .34 1.02 1.72 .1 .1 .05 head |
   bar 0 .88 1.64 .016 .52 .016 chrome @1
   led .5 .82 1.68 .03 .03 .03 turn | @2
   ${bend(.71,.14,[[.42,1.93],[.66,1.92],[.82,1.76],[.88,1.5],[.83,1.2],[.66,.92],[.47,.7],[.42,.5]],'paint','|')}
   box .71 .41 -.02 .14 .02 .58 ${dark} |
   ${bend(.71,.14,[[.42,-.55],[.62,-.64],[.82,-.86],[.88,-1.13],[.82,-1.4],[.62,-1.6],[.42,-1.68]],'paint','|')}
   box 0 .48 .1 .45 .08 1.75 ${dark}
   bar 0 .38 1.5 .04 .62 .04 ${dark} @1
   bar 0 .38 -1.13 .05 .62 .05 ${dark} @1
   ${each([.46,.56],y=>`bar 0 ${y} 2.06 .025 .72 .02 chrome ${y>.5?'@1':''}
   bar 0 ${y} -2.06 .025 .72 .02 chrome ${y>.5?'@1':''}`)}
   beam .4 .5 1.7 .4 .5 2.05 .02 chrome | @2
   beam .4 .5 -1.4 .4 .5 -2.05 .02 chrome | @2
   log 0 .86 -1.68 .36 .06 .36 rubber #1c1d1f o.78
   log 0 .86 -1.68 .29 .05 .29 steel-painted #d9cfae o.9 @1
   log 0 .86 -1.7 .1 .06 .1 chrome @1
   log 0 .86 -1.7 .28 .02 .28 paint @1
   led .55 .72 -1.72 .045 .045 .03 tail |
   led .55 .82 -1.72 .035 .03 .03 stop | @1
   led .55 .62 -1.72 .03 .025 .03 turn | @1
   ${plateAt(.62,2.07)}
   ${plateAt(.6,-1.78,1)}
   ${each([-.24,-.98],z=>`box .002 1.43 ${z} .045 .22 .01 paint +s | @1`)}
   box .002 1.23 -.45 .95 .016 .01 chrome +s | @2
   ${each([.52,-.24,-.98],z=>`box -.0015 .9 ${z} .004 .34 .004 plastic-matte #060607 +s | @3`)}
   box .012 1.12 -.12 .06 .012 .014 chrome +s | @2
   box .012 1.12 -.86 .06 .012 .014 chrome +s | @2
   arm .68 1.22 .61 .67 1.74 .56 .022 paint | @1
   box 0 1.8 .72 .64 .012 .14 ${black} t10 @1
   arm .7 1.3 .55 .84 1.42 .62 .01 chrome | @2
   log .86 1.44 .63 .06 .01 .06 chrome | @2
   box 0 1.14 .5 .64 .07 .06 paint2 @3
   log -.31 1.16 .22 .205 .012 .205 helm o.9 t38 driver @3
   hull .3 1.1 -.5 .28 .32 .09 leather-brown =backrest r180 t10 | @3
   hull 0 1.1 -1.24 .58 .32 .09 leather-brown =backrest r180 t8 @3`.replace('#X#','plastic-matte #22252a')},
 {id:55,name:'fifties-car',label:'Car with tail fins',words:['fifties car','1950s car','classic car','american classic','classic american car','car with fins','cruiser'],long:5.715,wide:2.037,high:1.427,base:3.302,front:1.9,tyre:'215/85 R15',rim:'whitewall',plan:'classic-car',shape:'fifties-car',top:22,
  source:'Cadillac Series 62 of 1959: 225.0 x 80.2 x 56.2 in, wheelbase 130.0 in (Wikipedia)',colours:'d98a94 7fb8b4 b3202a 23262b 9ec0dc e6d9a8',
  two:true,belt:.97,cowl:[.94,.86],brow:[1.33,.36],pillars:[[-.32,.02]],doors:[.66,-.32,-1.12],handles:[-.14,-.95],sill:.4,shoulder:.76,
  lamps:[[.80,.74,.082],[.60,.76,.082]],tail:[.72,.6,.12,.05],rear:[1.16,.5,.22],mirror:[1.0,1.02,.72],seats:[[-.38,.82,-.4,.3],[.38,.82,-.4,.3],[0,.82,-1.14,.62]],dash:[.96,.59,.7],
  plates:[.42,.5],bumper:[.46,.44,1.0,.075],crew:[['drive',-.38,.42,-.082],['sit*',.38,.42,-.1],['sit*',.3,.42,-.9]],
  extra:`hull .93 1.06 -2.12 .05 .24 .74 paint =fin |
   ball .93 1.0 -2.8 .042 .042 .1 tail |
   ball .93 .9 -2.8 .042 .042 .1 tail | @2
   box .004 .66 -.1 2.4 .014 .012 chrome +s | @1
   box .004 .6 -1.9 .85 .1 .008 paint2 +s | @1
   box .004 .42 -.1 1.05 .035 .008 chrome +s | @1
   box 0 .62 .002 .72 .075 .014 chrome +f @1
   ${each([.575,.62,.665],y=>`box 0 ${y} .012 .7 .008 .012 ${dark} +f @3`)}
   hull .42 .44 2.86 .1 .07 .08 chrome =pillow | @2
   box 0 .5 .003 .6 .1 .014 chrome +b @1
   arm 0 .985 1.4 0 .995 2.5 .012 chrome @2`},
 {id:56,name:'sixties-small-car',label:'Tiny sixties car',words:['tiny car','bubble car','sixties car','1960s car','small old car'],long:2.97,wide:1.32,high:1.32,base:1.84,front:.93,tyre:'125/90 R12',rim:'cover',plan:'classic-car',shape:'sixties-car',top:15,
  source:'Fiat 500 of 1957: 2970 x 1320 x 1320 mm, wheelbase 1840 mm (Wikipedia)',colours:'a8c4b8 e6e0cc b3302a 8fb0cc e6e0cc d8b84a',
  belt:.83,cowl:[.80,.68],brow:[1.2,.30],pillars:[],doors:[.52,-.32],handles:[-.18],sill:.3,shoulder:.62,
  lamps:[[.46,.62,.082]],tail:[.5,.56,.035,.06],rear:[1.02,.34,.12],mirror:[.68,.88,.5],seats:[[-.27,.68,-.36,.19],[.27,.68,-.36,.19]],dash:[.84,.5,.42,34],
  plates:[.33,.42],bumper:[.3,.32,.5,.03],crew:[['drive',-.27,.32,-.085],['sit*',.27,.32,-.07]],
  extra:`hull 0 1.31 -.1 .36 .02 .3 ${dark} =pillow @1
   box 0 .62 .004 .16 .012 .012 chrome +f @2
   ${each([.66,.61,.56],y=>`box 0 ${y} .002 .2 .009 .01 ${dark} +b @2`)}
   box .003 .3 0 .55 .014 .008 chrome +s | @2`},
 {id:57,name:'sports-car',label:'Sports car',words:['supercar','super car','fast car','racing coupe'],long:4.544,wide:1.93,high:1.196,base:2.67,front:1.27,axles:[[1.27,1],[-1.4,0,0,0,.348,'ten']],tyre:'245/35 R19',rim:'ten',plan:'car',shape:'sports-car',top:20,
  source:'McLaren 720S: 4544 mm long, 1196 mm high, wheelbase 2670 mm (Wikipedia). 1930 mm wide without mirrors, which is assumed',colours:'e2631b c81f1c d8b23a f2f2ee 23262b 5a8f3a 2d4a78',
  belt:.77,cowl:[.73,1.12],brow:[1.09,.38],pillars:[[-.6,.05]],doors:[.78,-.5],handles:[],sill:.3,shoulder:.52,
  lamp:[.70,.47,.16,.045],tail:[.70,.68,.16,.02],grille:[.25,.3,.03],intake:[.2,.72,.05],mirror:[.84,.62],
  seats:[[-.36,.5,-.46,.22],[.36,.5,-.46,.22]],dash:[.76,.52],plates:[.3,.42],crew:[['drive',-.36,.21,-.18],['sit*',.36,.21,-.18]],
  extra:`hull .002 .50 -.86 .26 .12 .012 ${black} =trapeze +s |
   box 0 .15 2.12 .7 .012 .14 carbon-fibre @1
   box .004 .2 0 .95 .05 .012 carbon-fibre +s | @1
   box 0 .5 .002 .66 .08 .01 ${black} +b @1
   log .2 .52 .02 .055 .06 .055 stainless-steel o.8 +b | @1
   box 0 .19 -2.2 .62 .06 .08 carbon-fibre @1
   ${each([-.4,-.2,0,.2,.4],u=>`box ${u} .17 -2.24 .008 .06 .06 carbon-fibre @3`)}
   box 0 .87 -2.12 .74 .01 .13 carbon-fibre t-6
   beam .5 .74 -2.0 .5 .87 -2.1 .012 carbon-fibre d.04 | @1
   ${each([-1.05,-1.25,-1.45],z=>`box 0 .012 ${z} .3 .008 .03 ${black} +t @2`)}`},
 {id:58,name:'campervan',label:'Campervan',words:['camper','camper van','hippie van','hippie bus','surf van','motorhome','rv'],long:4.28,wide:1.72,high:1.94,base:2.4,front:1.12,tyre:'165/90 R14',rim:'cover',plan:'classic-car',shape:'campervan',top:16,
  source:'Volkswagen Type 2 (T1): 4280 x 1720 x 1940 mm, wheelbase 2400 mm (Wikipedia)',colours:'2f8f8a b8452e 4f7fae 6d8f4a d8a23a',
  two:true,belt:1.09,cowl:[1.05,2.06],brow:[1.62,1.87],pillars:[[.98,.055],[.1,.05],[-.75,.05]],doors:[1.72,.98,.1,-.75],handles:[1.12,-.6],sill:.42,shoulder:.96,
  lamps:[[.56,.8,.1]],ring:.02,tail:[.6,.76,.035,.07],rear:[1.42,.42,.16],mirror:[1.0,1.35,1.72],seats:[[-.4,1.02,.92,.3],[.4,1.02,.92,.3],[0,1.02,-.5,.6]],dash:[1.1,1.8,.62,54],
  plates:[.42,.6],bumper:[.42,.42,.74,.055],crew:[['drive',-.4,.78,1.19],['sit*',.4,.78,1.18],['sit*',.3,.78,-.24]],
  extra:`arm 0 .62 .004 .3 .84 .004 .018 paint2 +f | @1
   arm .3 .84 .004 .66 1.09 .004 .018 paint2 +f | @1
   log 0 .86 .006 .13 .012 .13 paint2 o.84 +f @1
   box .004 1.09 0 1.95 .025 .01 paint2 +s | @1
   arm 0 1.1 .004 0 1.68 .004 .03 paint2 +f @1
   box .01 1.64 0 1.6 .012 .02 paint2 +s | @2
   box .004 .9 -1.55 .24 .012 .008 ${black} +s | @2
   box .004 .84 -1.55 .24 .012 .008 ${black} +s | @2
   box .004 .4 0 .72 .03 .01 paint2 +s | @2
   hull .5 1.4 -1.2 .02 .2 .3 cotton #d8a23a =pillow | @3`},
 {id:59,name:'limousine',wears:['chauffeur'],label:'Limousine',words:['limo','stretch limousine','stretch limo','state car'],long:6.499,wide:1.899,high:1.598,base:4.418,front:2.39,tyre:'255/45 R19',rim:'ten',plan:'car',shape:'limousine',top:14,
  source:'Mercedes-Benz Pullman: 6499 x 1899 x 1598 mm, wheelbase 4418 mm (Wikipedia)',colours:'0b0c0e 0b0c0e 17181b f2f2ee',
  belt:1.02,cowl:[.98,1.68],brow:[1.49,1.0],pillars:[[.24,.045],[-.62,.12],[-1.5,.045]],doors:[1.44,.24,-.5,-1.5],handles:[.42,-1.32],sill:.42,shoulder:.84,
  lamp:[.70,.72,.15,.06],tail:[.75,.9,.12,.06],rear:[1.24,.5,.24],grille:[.62,.3,.13],intake:[.31,.6,.05],mirror:[1.03,1.28],
  seats:[[-.38,.88,.32,.24],[.38,.88,.32,.24],[0,.88,-1.72,.62]],dash:[1.02,1.34],plates:[.42,.66],crew:[['drive',-.38,.52,.6],['sit*',.36,.52,-1.42],['sit*',-.36,.52,-1.42]],
  extra:`box 0 .62 .008 .28 .008 .012 chrome +f @2
   ${each([-.2,-.1,0,.1,.2],u=>`box ${u} .62 .01 .008 .12 .012 chrome +f @2`)}
   box .003 1.03 -.3 1.7 .012 .01 chrome +s | @1
   box .003 .42 -.1 1.55 .014 .01 chrome +s | @2`},
 {id:60,name:'racing-car',label:'Racing car',words:['race car','formula car','grand prix car','formula one car','f1 car','single seater'],long:5.45,wide:2,high:.95,base:3.6,front:1.75,axles:[[1.75,1,0,0,.36,'slick',.8475,.305],[-1.85,0,0,0,.36,'slick',.7975,.405]],tyre:.72,tread:.305,rim:'slick',plan:'own-car',arch:false,open:true,top:30,
  source:'Formula One rules of 2022: 2000 mm wide, wheelbase 3600 mm, 950 mm high, tyres of 720 mm (Wikipedia). The length of 5.45 m is assumed',colours:'c81f1c 1f4e9b e2631b 1d6b4f 23262b d8dadc',
  crew:[['drive',0,.12,-.205]],
  body:`hull 0 0 0 - - - paint =racing-tub
   hull 0 .5 -1.45 .26 .34 1.1 paint =launch r180
   hull 0 .74 -.75 .12 .18 .34 paint =launch r180
   ball 0 .82 -.44 .08 .07 .04 ${black} @1
   box 0 .7 -1.75 .008 .16 .6 paint2
   hull .55 .36 -.8 .27 .23 1.1 paint =launch r180 |
   box .56 .42 .28 .19 .1 .03 ${black} |
   box 0 .08 -.75 .76 .02 1.8 carbon-fibre
   box 0 .645 .06 .21 .012 .42 ${black}
   hull 0 .7 -.36 .16 .09 .08 ${dark} =pillow @1
   box 0 .13 2.62 .94 .01 .17 paint2
   box .5 .2 2.5 .43 .008 .09 paint t-22 |
   box .5 .26 2.4 .42 .008 .07 paint t-34 | @1
   box .965 .18 2.56 .01 .1 .24 paint |
   beam .1 .14 2.55 .08 .24 2.4 .01 carbon-fibre d.06 | @2
   box 0 .86 -2.42 .47 .01 .14 paint2 t-8
   box 0 .78 -2.32 .47 .008 .09 paint2 t-4 @1
   box .48 .66 -2.4 .01 .29 .22 paint |
   beam 0 .42 -2.3 0 .8 -2.38 .012 carbon-fibre d.07 @1
   box 0 .18 -2.5 .5 .07 .18 carbon-fibre @1
   led 0 .36 -2.62 .035 .08 .02 tail
   arm 0 .6 .78 0 .78 .58 .02 carbon-fibre
   arm 0 .79 .58 .23 .8 .2 .028 carbon-fibre |
   arm .23 .8 .2 .26 .7 -.4 .028 carbon-fibre |
   log 0 .58 .385 .14 .014 .09 helm o.75 t18 @1
   ${each([[1.9,.4],[1.6,.4],[1.75,.28]],([z,y])=>`arm .16 ${y} ${z} .72 ${R(y-.03)} 1.75 .012 carbon-fibre | @1`)}
   ${each([[-1.6,.42],[-2.05,.42],[-1.85,.28]],([z,y])=>`arm .16 ${y} ${z} .62 ${R(y-.03)} -1.85 .014 carbon-fibre | @1`)}
   arm .32 .6 .55 .58 .7 .6 .01 carbon-fibre | @2
   hull .62 .71 .6 .1 .045 .03 paint =pillow | @1
   word 0 .33 2.28 .05 .05 .004 plastic-gloss #f4f4f0 =7 @4
   box .62 .5 -.8 .008 .07 .3 paint2 | @2`},
 {id:61,name:'steam-engine',wears:['worker'],label:'Steam locomotive',words:['steam engine','steam train','locomotive','steam loco','railway engine','puffer','choo choo train','old train','train'],long:19.41,wide:2.64,high:3.86,base:4.572,front:4.6,plan:'train',arch:false,top:30,cloth:'plastic-gloss',
  source:'LMS class 5 with its tender: 63 ft 7.75 in long, driving wheels of 6 ft 0 in, coupled ones 7 ft and 8 ft apart, 15 ft together (Wikipedia). Width and height are assumed from the loading gauge',
  colours:'16181a 16181a 1d3f2e 6a1a20',
  axles:[[8.0,0,0,0,.5,'wagon',.75,.13],[6.1,0,0,0,.5,'wagon',.75,.13],[4.6,0,0,0,.9144,'driver',.75,.14],[2.466,0,0,0,.9144,'driver',.75,.14],[.028,0,0,0,.9144,'driver',.75,.14],...[-4,-6,-8].map(z=>[z,0,0,1,.65,'wagon',.75,.13])],
  hinges:[-2.75],tyre:1.8288,tread:.14,rim:'driver',crew:[['ride',.55,1.65,-1.7],['ride*',-.5,1.65,-1.9]],
  blocks:[{text:`log 0 2.62 4.4 .84 3.1 .84 paint
   log 0 2.62 8.15 .87 .78 .87 ${black}
   ball 0 2.62 8.93 .66 .66 .13 ${black} @1
   log 0 2.62 9.05 .06 .06 .06 steel-painted #b9bec2 @2
   box 0 2.62 9.08 .03 .18 .02 steel-painted #b9bec2 @2
   log 0 2.62 4.4 .853 .03 .853 brass *5:0:0:1.2 @1
   rod 0 3.62 8.2 .21 .24 .21 ${black} >-.12
   rod 0 3.42 8.2 .3 .05 .3 ${black} >.2 @1
   limb 0 3.42 4.9 .32 .33 .32 brass @1
   rod 0 3.6 1.7 .12 .16 .12 brass @1
   hull 0 2.5 .4 .98 1.03 1.3 paint =octagon-bar
   box 1.27 2.45 -1.7 .03 .8 .9 paint |
   box 0 2.6 -.82 1.28 .98 .05 paint @1
   box .82 3.0 -.76 .24 .22 .02 ${glass} | @1
   box 1.28 2.95 -1.3 .035 .27 .34 ${glass} | @1
   hull 0 3.55 -1.75 1.32 .13 1.12 ${black} =octagon-bar
   arm 1.26 3.2 -2.55 1.26 3.5 -2.75 .03 paint | @1
   arm 1.28 1.7 -2.65 1.28 3.1 -2.65 .02 brass | @1
   box 0 1.6 -1.75 1.28 .05 1.0 ${dark} @1
   box 1.08 1.88 3.9 .24 .025 5.0 ${black} |
   box 1.0 1.94 2.5 .05 .28 2.55 paint | @1
   box .52 .98 3.6 .04 .34 5.6 ${black} | @1
   box 0 1.12 9.12 1.28 .24 .05 plastic-gloss #a3201c
   log .88 1.06 9.38 .1 .22 .1 ${dark} | @1
   log .88 1.06 9.655 .23 .045 .23 ${dark} |
   box 0 1.02 9.25 .05 .06 .12 ${dark} @2
   log .98 1.05 7.05 .33 .5 .33 paint |
   box 1.02 1.55 7.05 .24 .2 .5 paint | @1
   box 1.1 1.2 5.95 .05 .025 .66 steel-painted #b9bec2 | @1
   box 1.1 .9 5.95 .05 .025 .66 steel-painted #b9bec2 | @1
   led .85 1.55 9.2 .1 .11 .06 head |
   led 0 3.62 8.62 .1 .11 .06 head @1
   arm .84 2.95 6.9 1.0 2.98 .2 .022 stainless-steel | @2
   box 1.15 1.0 -1.7 .1 .5 .2 ${dark} | @1
   word 1.3 2.2 -1.7 .3 .1 .006 brass =4472 r90 @3
   word -1.3 2.2 -1.7 .3 .1 .006 brass =4472 r-90 @3`},
  {section:1,text:`box 0 2.05 -5.95 1.28 .78 3.1 paint
   box 0 1.05 -5.95 1.1 .2 3.25 ${black}
   box 1.05 .75 -6 .05 .35 2.9 ${black} | @1
   hull 0 2.95 -4.9 1.05 .3 1.9 plastic-matte #0e0e0f =plinth
   ${each([[-.4,-4.2,.2],[.3,-4.7,.24],[-.2,-5.5,.22],[.5,-5.9,.18],[.1,-3.6,.18]],([u,z,r])=>`hull ${u} 3.2 ${z} ${r} ${r} ${r} plastic-matte #0e0e0f =octagon r${40+100*r|0} t20 @2`)}
   box 1.28 2.88 -5.95 .025 .1 3.1 paint | @1
   box 0 1.12 -9.12 1.28 .24 .05 plastic-gloss #a3201c
   log .88 1.06 -9.38 .1 .22 .1 ${dark} | @1
   log .88 1.06 -9.655 .23 .045 .23 ${dark} |
   led .9 1.6 -9.15 .08 .1 .05 tail
   box 1.285 2.05 -5.95 .004 .5 2.7 brass o.98 | @4`},
  ...[1,-1].flatMap(s=>[
   {name:'coupling',move:'crank',wheel:.9144,crank:.3556,phase:s>0?0:PI/2,at:[s*.9,.9144,2.466],text:`arm 0 0 -2.6 0 0 2.3 .07 steel-painted #c2c7ca
   bar 0 0 -2.438 .13 .07 .13 steel-painted #b9bec2 @1
   bar 0 0 2.134 .13 .07 .13 steel-painted #b9bec2 @1`},
   {name:'connecting',move:'rod',wheel:.9144,crank:.3556,long:3.3,up:.1356,phase:s>0?0:PI/2,at:[s*1.02,.9144,2.466],text:`arm 0 0 -.1 0 0 3.35 .06 steel-painted #c2c7ca
   bar 0 0 0 .15 .07 .15 steel-painted #b9bec2 @1`},
   {name:'crosshead',move:'cross',wheel:.9144,crank:.3556,long:3.3,up:.1356,phase:s>0?0:PI/2,at:[s*1.02,.9144,2.466],text:`box 0 .1356 0 .07 .13 .16 steel-painted #b9bec2 @1
   log 0 .1356 .65 .035 .6 .035 steel-painted #d2d5d8 @1`}])]},
 {id:62,name:'tractor',wears:['worker'],label:'Tractor',words:['farm tractor','old tractor'],long:2.92,wide:1.62,high:1.32,base:1.78,front:1.05,axles:[[1.05,1,0,0,.33,'steel',.6,.12],[-.73,0,0,0,.625,'tractor',.67,.28]],tyre:1.25,tread:.28,rim:'tractor',plan:'tractor',arch:false,open:true,top:6,
  source:'Ferguson TE20: 115 in long, 64 in wide, 52 in high, wheelbase 70 in (tractordata.com)',colours:'8a8f92 b3202a 2f6b3a 2d5a8d c8501e',
  crew:[['straddle',0,.98,-.62]],ride:{hands:[.188,1.21,-.17],feet:[.3,.54,-.2],trunk:[-.05,.4]},
  body:`hull 0 0 0 - - - paint =tractor-hood
   box 0 .93 1.415 .13 .2 .02 ${dark} @1
   ${each([-.08,0,.08],u=>`box ${u} .93 1.43 .012 .2 .01 paint @2`)}
   box 0 .58 .66 .13 .2 .62 ${grey}
   box 0 .6 -.4 .19 .17 .5 ${grey}
   box .3 .5 -.15 .13 .02 .28 ${dark} | @2
   bar 0 .625 -.73 .13 .55 .13 ${grey}
   bar 0 .42 1.05 .045 .5 .045 ${grey}
   beam 0 .42 1.05 0 .75 1.1 .06 ${grey} @1
   beam .54 .33 1.05 .54 .62 1.05 .025 ${grey} | @1
   ball .3 .98 1.2 .085 .085 .07 paint |
   ball .3 .98 1.25 .07 .07 .04 head |
   bar 0 .95 1.18 .015 .28 .015 ${grey} @1
   ${bend(.6,.13,[[.95,-.08],[1.12,-.24],[1.21,-.5],[1.22,-.8],[1.13,-1.1],[1.0,-1.26]],'paint','|')}
   box .5 1.0 -.62 .012 .3 .5 paint | @1
   box 0 .98 -.1 .2 .2 .05 ${dark}
   arm 0 1.02 .05 0 1.2 -.16 .02 ${dark} @1
   log 0 1.21 -.17 .2 .013 .2 helm o.88 t62
   hull 0 .92 -.7 .22 .05 .2 ${grey} =seat
   hull 0 1.05 -.88 .2 .13 .04 ${grey} =backrest r180
   arm 0 .7 -.55 0 .88 -.72 .03 ${dark} @1
   box .36 .5 -.05 .13 .02 .18 ${dark} | @1
   rod .2 .5 .35 .025 .14 .025 ${dark} @2
   arm .24 .42 .5 .26 .4 -.7 .022 ${dark} @2
   arm .28 .48 -.8 .3 .42 -1.42 .03 ${dark} |
   arm .24 .82 -.95 .29 .46 -1.25 .02 ${dark} | @1
   arm -.3 .43 -1.4 .3 .43 -1.4 .025 ${dark} @1
   led .3 1.12 1.18 .025 .025 .02 turn | @1
   led .62 .98 -1.3 .035 .035 .02 tail |
   led .62 .9 -1.28 .03 .025 .02 stop | @2
   led .62 1.06 -1.28 .03 .025 .02 turn | @2
   ${plateAt(.8,-1.27,1)}`},
 {id:63,name:'ladder-truck',wears:['firefighter','firefighter'],label:'Fire engine with ladder',words:['ladder truck','fire truck','fire engine','fire ladder','turntable ladder','aerial ladder','fire brigade'],long:10,wide:2.5,high:3.3,base:4.8,front:3.65,axles:[[3.65,1],[-1.15,0,1]],tyre:'295/80 R22.5',rim:'truck',plan:'truck',cab:[1.22,2.7,2.6],beacons:true,
  source:'Turntable ladder of 32 m on a two axle chassis: long 10 m, 2.5 m wide, 3.3 m high, wheelbase 4.8 m, all assumed after the rules for such vehicles in EN 14043',colours:'c81f1c',
  crew:[['drive',-.55,1.3,3.5],['sit',.55,1.3,3.5]],
  body:`box 0 1.02 -1.35 1.25 .38 3.6 paint
   box 0 .7 -1 .44 .14 4 ${dark} @1
   ${each([1.2,.1,-2.4,-3.6,-4.4],z=>`box .004 1.02 ${z} ${z<-4?.24:.48} .3 .012 corrugated-steel #c9cccd +s | @1`)}
   box .006 1.36 -1.35 3.55 .025 .008 plastic-gloss #f4f2ea +s | @1
   box 0 1.42 -1.3 1.2 .02 3.5 galvanized-steel @1
   box .95 1.72 1.2 .3 .3 .7 paint | @1
   box .95 1.62 -1.0 .3 .2 1.1 paint | @1
   beam .45 1.4 2.2 .45 2.92 2.2 .04 galvanized-steel |
   bar 0 2.9 2.2 .05 .6 .05 galvanized-steel @1
   box 1.15 .62 -2.7 .1 .18 .16 ${dark} | @1
   led 1.05 1.12 -4.96 .07 .16 .015 tail |
   led 1.05 1.33 -4.965 .065 .05 .015 stop | @1
   led 1.05 .9 -4.965 .065 .045 .015 turn | @1
   led 0 .95 -4.965 .1 .1 .006 plate @1
   box 0 1.2 -4.96 .7 .1 .01 plastic-gloss #e6d92e @2
   hull .8 2.8 4.1 .32 .09 .14 beacon =pillow |
   led 1.1 1.75 -4.9 .06 .1 .05 beacon |
   word 0 1.24 4.99 .5 .07 .006 plastic-gloss #f4f2ea ={fire} @3`,
  blocks:[{name:'turntable',move:'turn',at:[0,1.44,-3.3],text:`
   rod 0 .08 0 1.05 .09 1.05 ${dark}
   box 0 .3 0 .8 .16 .85 paint
   box .62 .95 -.55 .09 .6 .42 paint |
   hull -.98 .5 .45 .24 .3 .08 ${dark} =backrest r180 @1
   hull -.98 .24 .7 .24 .06 .22 ${dark} =seat @1
   box -.98 .6 1.05 .24 .16 .05 ${dark} @2`},
  {name:'ladder',on:'turntable',move:'pitch',at:[0,2.86,-3.85],text:`
   box .5 .16 4.0 .03 .035 4.35 aluminium #d6d9dc |
   box .5 -.03 4.0 .035 .05 4.35 aluminium #d6d9dc |
   bar 0 -.02 3.9 .018 .48 .018 aluminium #d6d9dc *22:0:0:.38 @2
   ${each([0,1,2,3,4,5,6,7,8,9],i=>`beam .5 ${i%2?.15:-.02} ${R(-.2+i*.85)} .5 ${i%2?-.02:.15} ${R(.65+i*.85)} .015 aluminium #d6d9dc | @2`)}
   beam 0 -.9 .9 0 -.05 2.3 .07 stainless-steel @1
   box 0 .0 -.25 .5 .14 .25 paint2 @1`},
  {name:'extension',on:'ladder',move:'slide',at:[0,2.92,-3.65],text:`
   box .38 .17 4.05 .025 .03 4.2 aluminium #e2e4e6 | @1
   box .38 .03 4.05 .03 .04 4.2 aluminium #e2e4e6 | @1
   bar 0 .05 4.1 .016 .37 .016 aluminium #e2e4e6 *20:0:0:.4 @3
   box 0 -.02 8.4 .62 .03 .42 paint2 @1
   arm -.62 .34 8.82 .62 .34 8.82 .022 stainless-steel
   arm .62 .34 8.0 .62 .34 8.82 .022 stainless-steel | @1
   arm .62 0 8.82 .62 .34 8.82 .022 stainless-steel | @1
   box 0 .16 8.83 .6 .1 .015 plastic-gloss #e6d92e`}]},
 {id:64,name:'tow-truck',wears:['worker'],label:'Tow truck',words:['wrecker','breakdown truck','recovery truck','breakdown lorry','tow lorry'],like:'pickup',long:6.45,wide:2.35,high:2.55,base:3.99,front:2.2,axles:[[2.2,1],[-1.79,0,1]],tyre:'245/75 R17',rim:'truck',lights:[2,2],beacons:true,
  source:'A wrecker body on a Ford Super Duty chassis: wheelbase 157 in, 254 in long, 92.5 in wide (Wikipedia gives 141 to 172 in, 227 to 262 in and 80 to 95.5 in). The height of its boom is assumed',
  by:[1,1,1],at:[0,0,.25],crew:[['drive',-.42,.84,.47],['sit*',.42,.84,.47]],colours:'f2f2ee+c81f1c d8b23a+d8b23a c81f1c+f2f2ee 2d4a78+2d4a78',
  extra:`box 0 .98 -1.9 1.17 .36 1.25 paint2
   box 1.172 1.05 -1.9 .01 .2 .5 aluminium #c9ccd0 | @1
   box 1.17 1.36 -1.9 .025 .025 1.27 ${dark} | @1
   box 0 1.36 -1.9 1.1 .02 1.2 galvanized-steel @1
   box 0 1.75 -.78 1.1 .04 .05 ${dark}
   beam 1.02 1.34 -.78 1.02 1.8 -.78 .05 ${dark} |
   ${each([.35,0],u=>`beam ${u||.001} 1.34 -.78 ${u||.001} 1.75 -.78 .02 ${dark} | @2`)}
   box .3 1.6 -1.3 .22 .22 .24 ${dark} | @1
   log 0 1.58 -1.3 .13 .02 .13 ${grey} @2
   led .98 1.02 -3.16 .1 .06 .015 tail |
   led .98 1.16 -3.165 .1 .035 .015 stop | @1
   led .98 .88 -3.165 .1 .03 .015 turn | @1
   led 0 .95 -3.165 .1 .1 .006 plate @1
   hull .42 2.02 .42 .36 .06 .12 beacon =pillow |
   box 0 1.96 .42 .8 .02 .1 ${black} @2
   beam .22 .5 -2.6 .22 .42 -3.2 .05 ${dark} |
   box 0 .42 -3.18 .8 .05 .05 ${dark}
   box .7 .46 -3.1 .06 .06 .14 plastic-gloss #d8b23a | @1`,
  blocks:[{name:'boom',move:'pitch',at:[0,1.42,-1.15],text:`
   beam .34 -.05 .1 .07 1.02 -1.75 .055 paint |
   beam .34 -.02 -.55 .09 .95 -1.7 .035 paint | @1
   bar 0 1.02 -1.78 .11 .12 .11 ${dark}
   bar 0 .4 -.72 .05 .28 .05 ${dark} @1
   rod 0 .62 -1.88 .012 .36 .012 ${dark} @1
   box 0 .2 -1.88 .04 .07 .05 plastic-gloss #c81f1c @1
   arm .1 .1 .1 .03 1.12 -1.72 .01 ${dark} | @2`}]},
 {id:65,name:'concrete-mixer',wears:['worker'],label:'Concrete mixer',words:['cement mixer','cement truck','concrete truck','mixer truck','mixer lorry'],long:9.3,wide:2.5,high:3.9,base:5.35,front:3.25,axles:[[3.25,1],[1.45,1],[-2.1,0,1],[-3.45,0,1]],tyre:'315/80 R22.5',rim:'truck',plan:'truck',cab:[1.2,2.9,1.9],
  source:'A mixer for 9 m3 on a chassis with four axles: long 9.3 m, 2.5 m wide, 3.9 m high, wheelbase 5.35 m, all assumed, since makers leave them to the chassis',colours:'e2631b f2f2ee 2d4a78 1d6b4f d8b23a',
  crew:[['drive',-.55,1.42,3.64],['sit*',.55,1.42,3.64]],turning:{drum:.9},
  body:`box 0 .98 -.9 .44 .16 3.7 ${dark}
   box 0 1.3 -.7 .5 .18 3.3 ${grey} @1
   box 0 1.75 2.35 .8 .7 .14 ${grey}
   box 0 1.95 -3.3 .75 .7 .12 ${grey}
   beam .72 1.2 -3.6 .5 3.2 -3.95 .05 ${grey} |
   ${bend(1.05,.2,[[.95,-.75],[1.18,-1.05],[1.22,-1.5],[1.2,-2.2],[1.22,-2.85],[1.18,-3.3],[.95,-3.6]],dark,'| @1')}
   rod -.95 1.75 2.0 .28 .5 .28 stainless-steel @1
   box .98 1.1 .1 .16 .3 .55 ${dark} | @1
   hull 0 3.55 -3.85 .55 .3 .4 ${grey} =tub
   hull 0 3.0 -4.05 .4 .3 .12 ${grey} =trapeze t180 @1
   beam 0 2.6 -4.05 0 1.5 -4.6 .22 ${grey} d.05
   beam .23 2.62 -4.03 .23 1.55 -4.58 .02 ${grey} d.09 | @1
   beam .5 1.1 -3.95 .5 3.3 -3.75 .022 ${dark} @2
   beam .9 1.1 -4.05 .9 3.3 -3.85 .022 ${dark} @2
   bar .7 2.2 -3.95 .015 .2 .015 ${dark} *7:0:.32:.03 @2
   box 0 .8 -4.4 1.15 .08 .06 ${dark}
   led .95 .82 -4.47 .16 .05 .02 tail |
   led .7 .82 -4.47 .07 .045 .022 stop | @1
   led 1.17 .82 -4.47 .05 .045 .022 turn | @1
   led 0 .8 -4.47 .1 .1 .006 plate @1
   led .8 3.0 3.85 .07 .07 .07 beacon2 | @1`,
  blocks:[{name:'lean',move:'pitch',rest:.2,at:[0,2.24,-.55],text:''},
  {name:'drum',on:'lean',move:'roll',at:[0,2.24,-.55],text:`
   log 0 0 .45 1.16 1.0 1.16 paint2
   log 0 0 2.05 1.16 .62 1.16 paint2 >.42
   log 0 0 -1.75 1.16 1.22 1.16 paint2 >.5 r180
   log 0 0 -3.0 .62 .06 .62 ${grey} o.8 @1
   log 0 0 -.42 1.175 .06 1.175 ${grey} @1
   ${[0,PI].map(p=>each(Array.from({length:12},(q,i)=>i),i=>{
     const at=k=>{const z=1.45-k*.3,a=p+k*.42,r=z<-.55?1.16-.58*(-.55-z)/2.44:1.16;return `${R(r*cos(a))} ${R(r*sin(a))} ${R(z)}`}
     return `arm ${at(i)} ${at(i+1)} .045 paint @1`})).join('\n')}
   ball 0 0 2.6 .3 .3 .2 ${grey} @1`}]},
 {id:66,name:'tipper',wears:['worker'],label:'Tipper truck',words:['dump truck','dumper','tipper lorry','dumper truck','gravel truck','tipper'],long:8,wide:2.55,high:2.95,base:4.95,front:2.65,axles:[[2.65,1],[-.95,0,1],[-2.3,0,1]],tyre:'315/80 R22.5',rim:'truck',plan:'truck',cab:[1.2,2.9,1.9],
  source:'A tipper with three axles: long 8 m, 2.55 m wide (EU 96/53), 2.95 m high, wheelbase 4.95 m to the last axle. All but the width assumed',colours:'d8a21a+d8a21a c8501e+8f9498 2d5a8d+8f9498 f2f2ee+c8501e 1d6b4f+1d6b4f',
  crew:[['drive',-.55,1.42,2.99],['sit*',.55,1.42,2.99]],
  body:`box 0 .95 -.9 .44 .17 3.0 ${dark}
   box 1.0 .75 .85 .18 .3 .5 aluminium #b9bcc0 |
   ${bend(1.05,.2,[[.95,-.2],[1.14,-.5],[1.17,-.95],[1.14,-1.62],[1.17,-2.3],[1.14,-2.75],[.95,-3.05]],dark,'| @1')}
   box 0 .75 -3.85 1.15 .07 .06 ${dark}
   led .95 .77 -3.92 .16 .05 .02 tail |
   led .7 .77 -3.92 .07 .045 .022 stop | @1
   led 1.17 .77 -3.92 .05 .045 .022 turn | @1
   led 0 .75 -3.92 .1 .1 .006 plate @1
   led .8 2.97 2.6 .07 .07 .07 beacon2 | @1`,
  blocks:[{name:'bed',move:'pitch',at:[0,1.22,-3.6],text:`
   box 0 .06 2.45 1.24 .06 2.75 paint2
   box 1.23 .75 2.45 .04 .68 2.75 paint2 |
   box 0 .8 5.2 1.24 .74 .04 paint2
   box 0 .72 -.28 1.2 .66 .04 paint2 t-6
   box 0 1.62 5.75 1.15 .035 .6 paint2 t-6
   ${each([-.1,.85,1.8,2.75,3.7,4.65],z=>`box 1.285 .72 ${z} .025 .66 .05 paint2 | @1`)}
   box 1.27 1.42 2.45 .05 .05 2.78 paint2 | @1
   hull 0 1.3 2.5 1.18 .36 2.6 gravel #8a7a62 =plinth
   log 0 -.12 2.3 .11 .9 .11 stainless-steel @1`}]},
 {id:67,name:'articulated-lorry',wears:['worker'],label:'Articulated lorry',words:['lorry','truck','18 wheeler','eighteen wheeler','semi','semi truck','semi trailer','artic','big rig','juggernaut','tractor trailer','hgv','trailer truck'],long:16.5,wide:2.55,high:4,base:3.7,front:6.88,axles:[[6.88,1],[3.18,0,1],[-3.9,0,0,1],[-5.2,0,0,1],[-6.5,0,0,1]],hinges:[3.75],tyre:'315/70 R22.5',rim:'truck',plan:'truck',cab:[1.24,3.0,2.2],top:22,
  source:'The longest lorry that EU directive 96/53 allows: 16.50 x 2.55 x 4.00 m. Its wheelbase of 3.7 m is assumed',colours:'f2f2ee c81f1c 2d4a78 23262b 1d6b4f e2631b',
  crew:[['drive',-.55,1.5,7.02],['sit*',.55,1.5,7.02]],
  body:tractorUnit,
  blocks:[{section:1,text:`box 0 2.62 -1.42 1.275 1.36 6.8 paint2
   box 0 1.16 -1.4 1.2 .1 6.75 ${dark}
   box 1.28 1.3 -1.42 .012 .04 6.8 aluminium | @1
   box 1.28 3.95 -1.42 .012 .04 6.8 aluminium | @1
   box 1.28 2.62 -8.2 .012 1.34 .03 aluminium | @1
   box 1.28 2.62 5.36 .012 1.34 .03 aluminium | @1
   box 0 2.62 -8.225 .012 1.3 .01 ${dark} @1
   ${each([.3,.7],u=>`rod ${u} 2.6 -8.235 .022 1.28 .022 galvanized-steel | @2`)}
   box 0 2.7 5.45 1.0 .9 .1 ${grey} @1
   box .02 2.75 -1.42 .012 0.001 .01 paint @4
   box 1.279 2.2 -1.4 .006 .16 5.4 paint | @1
   ${trailerWheels}`}]},
 {id:68,name:'tanker',wears:['worker'],label:'Tanker lorry',words:['tanker','tank truck','fuel truck','petrol tanker','milk tanker','tanker truck','gas truck'],long:15,wide:2.55,high:3.5,base:3.7,front:6.13,axles:[[6.13,1],[2.43,0,1],[-3.15,0,0,1],[-4.45,0,0,1],[-5.75,0,0,1]],hinges:[3.0],tyre:'315/70 R22.5',rim:'truck',plan:'truck',cab:[1.24,2.95,2.0],top:22,
  source:'A tank trailer behind a tractor unit: 2.55 m wide (EU 96/53). Its length of 15 m, its height of 3.5 m and the wheelbase of 3.7 m are assumed',colours:'c81f1c f2f2ee 2d4a78 1d6b4f 23262b',
  crew:[['drive',-.55,1.48,6.3],['sit*',.55,1.48,6.3]],
  body:`box 0 .82 4.45 .42 .15 2.9 ${dark} @1
   box 1.05 .62 4.25 .18 .28 .75 aluminium #b9bcc0 |
   box 0 1.12 2.85 .5 .05 .6 ${dark} @1
   rod .9 2.2 5.35 .07 1.1 .07 stainless-steel | @1
   arm -.3 1.5 5.4 -.3 1.6 4.9 .03 rubber #2a5fb0 @3`,
  blocks:[{section:1,text:`log 0 2.28 -1.55 1.2 5.3 1.2 stainless-steel
   ball 0 2.28 3.75 1.2 1.2 .5 stainless-steel
   ball 0 2.28 -6.85 1.2 1.2 .5 stainless-steel
   log 0 2.28 -1.55 1.215 .035 1.215 aluminium #a9adb2 *6:0:0:1.9 @1
   box 0 3.47 -1.5 .3 .04 4.4 galvanized-steel @1
   ${each([1.8,-.2,-2.2,-4.2],z=>`rod 0 3.53 ${z} .24 .06 .24 aluminium @2`)}
   box 1.2 2.2 -1.55 .02 .14 4.6 paint | @1
   box 0 1.08 -1.5 .5 .1 5.4 ${dark}
   box 1.1 .95 .7 .14 .3 1.0 stainless-steel | @1
   ${each([.3,.6,.9,1.2],z=>`log 1.24 .9 ${z} .07 .02 .07 brass r90 | @3`)}
   box .7 .55 2.6 .07 .45 .07 ${dark} | @1
   beam .4 1.1 -7.38 .4 3.4 -7.2 .02 galvanized-steel | @2
   bar 0 2.2 -7.29 .015 .4 .015 galvanized-steel *8:0:.28 @2
   box 0 .68 -7.35 1.15 .1 .06 ${dark}
   box .5 1.35 -7.34 .2 .14 .01 plastic-gloss #e2631b @1
   led .95 .7 -7.42 .16 .06 .03 tail |
   led .7 .7 -7.42 .07 .05 .032 stop | @1
   led 1.17 .7 -7.42 .05 .05 .032 turn | @1
   led 0 .68 -7.42 .1 .1 .006 plate @1
   ${each([-3.15,-4.45,-5.75],z=>bend(1.05,.2,[[.9,z+.55],[1.1,z+.3],[1.13,z],[1.1,z-.3],[.9,z-.55]],'stainless-steel','| @2'))}`}]},
 {id:69,name:'excavator',wears:['worker'],label:'Excavator',words:['digger','backhoe','bulldozer','earth mover','steam shovel'],long:9.53,wide:2.98,high:4.4,plan:'crawler',open:false,top:1.2,
  source:'Caterpillar 320: 9530 mm long, tracks 4450 mm long, tail swing 2830 mm (cat.com), 9.8 ft wide for transport. The height with its boom up is assumed',colours:'e0a81c e0a81c d8701c',
  levers:[.2,2.1,1.13,-.88],crew:[['drive',-.88,1.9,.68]],
  body:`bar 1.19 .48 1.74 .48 .3 .48 ${dark} |
   bar 1.19 .48 -1.74 .48 .3 .48 ${dark} |
   box 1.19 .48 0 .3 .48 1.76 ${dark} |
   box 1.19 .965 0 .3 .012 .05 #S# *17:0:0:.2 | @2
   box 1.19 .012 0 .3 .012 .05 #S# *17:0:0:.2 | @3
   bar 1.46 .48 1.74 .3 .04 .3 paint | @1
   bar 1.46 .48 -1.74 .3 .04 .3 paint | @1
   box 1.46 .5 0 .03 .16 1.4 paint | @1
   bar 1.47 .22 0 .1 .04 .1 ${grey} *6:0:0:.45 | @2
   box 0 .62 0 .95 .2 .7 ${dark}
   rod 0 .95 0 .62 .16 .62 ${dark}`.replaceAll('#S#','steel-painted #4a4c4e'),
  blocks:[{name:'slew',move:'turn',at:[0,1.1,0],text:`
   box 0 .16 -.55 1.36 .12 1.75 ${dark}
   box .7 .75 -.7 .68 .5 1.3 paint
   box -.78 .7 -1.35 .6 .45 .75 paint
   hull 0 .72 -2.3 1.36 .55 .52 paint =octagon
   box 0 1.02 -1.4 1.3 .3 .85 paint @1
   box 1.39 .85 -.7 .01 .2 .5 ${black} @1
   rod .6 1.5 -1.6 .07 .24 .07 ${dark} @1
   box -.88 .3 .75 .5 .05 .92 paint
   hull -.88 1.1 .75 .49 .75 .91 pane =cabin
   hull -.88 1.86 .7 .5 .06 .82 paint =pillow
   ${each([[-1.35,1.5],[-.41,1.5],[-1.35,-.12],[-.41,-.12],[-1.35,.55]],([u,z])=>`arm ${u} .75 ${z>1?1.62:z} ${u+(u<-1?.04:-.04)} 1.83 ${z>1?1.36:z} .035 ${dark} @1`)}
   hull -.88 1.12 .36 .24 .38 .08 ${dark} =backrest r180 @3
   hull -.88 .75 .7 .24 .06 .24 ${dark} =seat @3
   rod -1.08 .92 1.13 .016 .08 .016 ${dark} @3
   rod -.68 .92 1.13 .016 .08 .016 ${dark} @3
   box -1.08 .82 1.0 .06 .05 .3 ${dark} @3
   box -.68 .82 1.0 .06 .05 .3 ${dark} @3
   led .6 1.32 .55 .09 .06 .03 head @1
   led -.88 1.98 1.4 .3 .04 .03 head @1
   led .4 1.35 -2.0 .06 .06 .06 beacon2 @1
   box 1.28 1.45 -1.1 .02 .02 1.3 ${dark} @2`},
  {name:'boom',on:'slew',move:'pitch',at:[.12,1.85,.45],text:`
   beam 0 0 0 0 2.0 1.9 .19 paint d.3
   beam 0 1.9 1.8 0 1.95 4.8 .18 paint d.26
   bar 0 1.95 1.85 .3 .19 .3 paint @1
   bar 0 0 0 .22 .26 .22 ${dark} @1
   beam .3 -.35 .75 .3 1.35 1.65 .075 stainless-steel |
   beam .3 -.4 .72 .3 .55 1.25 .1 ${dark} | @1
   beam 0 2.35 2.1 0 2.5 3.8 .07 ${dark} @1
   beam 0 2.45 3.3 0 2.57 4.5 .045 stainless-steel @1`},
  {name:'stick',on:'boom',move:'pitch',at:[.12,3.8,5.2],text:`
   beam 0 .62 -.25 0 -2.15 .95 .14 paint d.22
   bar 0 0 0 .13 .22 .13 ${dark} @1
   beam 0 .35 .1 0 -1.3 .85 .06 ${dark} @1
   beam 0 -1.1 .78 0 -1.7 1.12 .04 stainless-steel @1`},
  {name:'bucket',on:'stick',move:'pitch',at:[.12,1.65,6.15],text:`
   hull 0 -.55 .05 .5 .52 .6 steel-painted #3a3c3e =bucket r180
   bar 0 0 0 .1 .2 .1 ${dark}
   ${each([-.4,-.2,0,.2,.4],u=>`box ${u} -1.05 -.5 .045 .05 .14 steel-painted #a9adb2 t30 @1`)}`}]},
 {id:70,name:'mobile-crane',wears:['worker'],label:'Mobile crane',words:['crane truck','truck crane','crane lorry','crane'],long:11.55,wide:2.55,high:3.81,base:4.4,front:2.6,axles:[[2.6,1],[-.15,1],[-1.8,0]],tyre:'445/80 R25',rim:'truck',plan:'truck',cab:[1.25,2.62,1.7],
  source:'Liebherr LTM 1050-3.1: 11.55 m long with its boom, 3.81 m high on the road (constructionequipmentguide.com). Wheelbase 4.4 m and width 2.55 m are assumed',colours:'e0a81c e0a81c c81f1c f2f2ee',
  nose:3.675,crew:[['drive',-.6,1.3,2.72],['sit*',.6,1.3,2.72]],
  body:`box 0 1.15 -1.5 1.25 .3 4.15 paint
   box 0 .8 -1.35 .7 .2 4.0 ${dark}
   box 1.05 1.15 1.9 .2 .32 .55 paint2 | @1
   ${each([2.0,-4.9],z=>`box 0 .82 ${z} 1.25 .14 .14 ${dark}
   rod 1.14 .62 ${z} .07 .3 .07 stainless-steel | @1
   rod 1.14 .33 ${z} .2 .04 .2 ${dark} | @1`)}
   box .003 1.15 -1.35 3.9 .05 .01 ${black} +s | @1
   box 0 1.47 -1.35 1.2 .015 3.9 galvanized-steel @1
   led 1.0 1.05 -5.66 .14 .06 .02 tail |
   led .78 1.05 -5.66 .07 .055 .022 stop | @1
   led 1.18 1.05 -5.66 .05 .055 .022 turn | @1
   led 0 1.05 -5.66 .1 .1 .006 plate @1`,
  blocks:[{name:'slew',move:'turn',at:[0,1.5,-2.2],text:`
   rod 0 .08 0 .75 .1 .75 ${dark}
   box .1 .6 -1.1 1.0 .45 1.5 paint
   box 0 .68 -2.45 1.22 .5 .5 ${dark}
   hull -.85 .78 .75 .4 .72 .8 pane =cabin
   box -.85 .2 .75 .41 .16 .81 paint
   hull -.85 1.52 .7 .42 .05 .72 paint =pillow @1
   arm -1.22 .3 -.02 -1.22 1.5 -.02 .035 ${dark} @1
   arm -.48 .3 -.02 -.48 1.5 -.02 .035 ${dark} @1
   led 0 1.12 -2.7 .06 .06 .06 beacon2 @1
   bar 0 1.15 -1.6 .28 .4 .28 ${grey} @1`},
  {name:'boom',on:'slew',move:'pitch',at:[.12,3.2,-3.7],text:`
   box 0 .2 4.4 .3 .36 4.6 paint
   box 0 .2 9.05 .26 .32 .14 ${dark}
   beam 0 -1.05 1.6 0 -.12 3.1 .13 stainless-steel
   beam 0 -1.1 1.5 0 -.55 2.4 .17 ${dark} @1
   box .305 .3 4.4 .006 .1 3.2 ${black} | @1`},
  {name:'extension',on:'boom',move:'slide',at:[.12,3.2,-3.7],text:`
   box 0 .2 4.85 .24 .29 4.5 paint2
   box 0 .16 9.36 .22 .26 .12 ${dark}
   bar .001 -.02 9.4 .16 .12 .16 ${grey} @1
   rod 0 -.28 9.5 .015 .3 .015 ${dark} @1
   box 0 -.62 9.5 .1 .14 .07 plastic-gloss #d8b23a @1`}]},
 {id:71,name:'tower-crane',label:'Tower crane',words:['construction crane','building crane','crane','building site crane'],long:63,wide:4,high:46,plan:'crane',tower:true,
  source:'Its length and width and height are all assumed, for a jib of 50 m and 40 m under its hook',colours:'e0a81c e0a81c c8501e f2f2ee',turning:{jib:[1.1,.035]},
  body:`box 0 .35 0 2 .35 2 concrete-cast
   ${each([[1,1],[1,-1],[-1,1],[-1,-1]],([u,z])=>`beam ${u*.95} .7 ${z*.95} ${u*.95} 40 ${z*.95} .09 paint`)}
   ${each([-1,1],s=>`beam -.95 1.4 ${.95*s} .95 3.6 ${.95*s} .045 paint *16:0:2.4 @1
   beam ${.95*s} 1.4 -.95 ${.95*s} 3.6 .95 .045 paint *16:0:2.4 @1
   beam -.95 1.3 ${.95*s} .95 1.3 ${.95*s} .045 paint *17:0:2.4 @2
   beam ${.95*s} 1.3 -.95 ${.95*s} 1.3 .95 .045 paint *17:0:2.4 @2`)}`
   .replace(/beam (\S+) 1\.4 (\S+) (\S+) 3\.6 (\S+)/g,'beam $1 19.4 $2 $3 21.6 $4').replace(/beam (\S+) 1\.3 (\S+) (\S+) 1\.3 (\S+)/g,'beam $1 20.3 $2 $3 20.3 $4'),
  blocks:[{name:'jib',move:'turn',at:[0,40,0],text:`
   box 0 .4 0 1.15 .4 1.15 ${dark}
   ${each([[.8,.8],[-.8,.8],[.8,-.8],[-.8,-.8]],([u,z])=>`beam ${u} .8 ${z} ${u*.2} 6 ${z*.2} .08 paint`)}
   box .75 1.0 25 .07 .07 24.2 paint |
   beam 0 2.35 1 0 2.35 45 .08 paint
   ${each([0,1],i=>`beam ${i?-.75:.75} 1.0 ${i?25.6:24.4} 0 2.35 ${i?24.4:25.6} .035 paint *20:0:0:2.4 @1
   beam ${i?.75:-.75} 1.0 ${i?25.6:24.4} 0 2.35 ${i?24.4:25.6} .035 paint *20:0:0:2.4 @1`)}
   bar 0 1.0 25 .035 .75 .035 paint *20:0:0:2.4 @2
   box 0 1.0 -6.7 .75 .07 6.4 paint
   box .75 1.5 -6.7 .03 .03 6.2 paint | @1
   ${each([-9.6,-10.6,-11.6],z=>`box 0 .4 ${z} .7 1.2 .42 concrete-cast`)}
   box 0 1.5 -7.5 .55 .45 .8 ${grey} @1
   arm 0 6 0 0 2.4 24 .05 ${dark}
   arm 0 6 0 0 2.4 41 .05 ${dark} @1
   arm 0 6 0 .7 1.1 -11.5 .05 ${dark} |
   box 1.33 .1 .9 .62 .3 .9 paint
   hull 1.33 .95 .9 .6 .62 .88 pane =cabin
   hull 1.33 1.6 .85 .64 .06 .85 paint =pillow @1`},
  {name:'trolley',on:'jib',move:'slide',at:[0,40,24],text:`
   box 0 .82 0 .8 .1 .7 ${dark}
   rod .25 -8 0 .025 8.8 .025 ${dark} |`},
  {name:'hook',on:'trolley',move:'lift',at:[0,24,24],text:`
   box 0 .3 0 .35 .45 .14 plastic-gloss #c81f1c
   rod 0 -.4 0 .04 .3 .04 ${dark}
   limb 0 -.8 .06 .1 .16 .05 ${dark}`}]},
 {id:72,name:'forklift',wears:['worker'],label:'Forklift',words:['fork lift','forklift truck','lift truck','fork truck','stacker'],long:3.69,wide:1.15,high:2.11,base:1.6,front:.28,axles:[[-1.32,1,0,0,.27,'steel',.46,.15],[.28,0,0,0,.335,'steel',.475,.2]],tyre:.67,tread:.2,rim:'steel',plan:'forklift',arch:false,open:true,top:3,
  source:'Toyota 8FG25: 2620 mm to the face of its forks, 1150 mm wide, 2110 mm high (toyotamaterialhandling.com.au). With forks of 1070 mm that is 3.69 m long; these and the wheelbase of 1.6 m are assumed',colours:'e2631b e2631b d8b23a c81f1c',
  floor:.5,crew:[['drive',0,1.07,-.68]],
  body:`hull 0 .62 -1.45 .55 .42 .36 paint =octagon
   box 0 .62 -.65 .52 .28 .75 paint
   box 0 .3 -.4 .4 .1 .95 ${dark}
   box .42 .55 .1 .12 .22 .34 paint |
   box 0 .48 -.1 .44 .02 .3 ${dark} @1
   box 0 .82 .3 .42 .24 .06 paint
   hull 0 .98 -.7 .24 .09 .25 ${dark} =seat
   hull 0 1.28 -.97 .23 .28 .07 ${dark} =backrest r180
   arm 0 .95 .24 0 1.22 -.03 .02 ${dark} @1
   log 0 1.24 -.05 .16 .012 .16 helm o.86 t35 driver
   limb-u 0 1.02 -1.5 .16 .36 .16 plastic-gloss #d8dadc
   arm .46 1.05 .3 .42 2.06 -.05 .035 ${dark} |
   arm .46 .95 -1.2 .42 2.06 -1.05 .035 ${dark} |
   box .42 2.07 -.55 .035 .035 .52 ${dark} |
   box 0 2.075 -.55 .4 .02 .025 ${dark} *7:0:0:.16 @1
   box .3 1.1 .55 .05 .97 .05 ${dark} |
   box 0 2.05 .55 .32 .04 .04 ${dark} @1
   log .1 1.1 .55 .03 .02 .03 stainless-steel t90 |
   rod .14 1.0 .56 .03 .8 .03 stainless-steel | @1
   led .4 1.9 .02 .06 .06 .04 head |
   led .42 .95 -1.8 .05 .04 .02 tail |
   led 0 2.13 -.9 .05 .02 .05 beacon2 @1`,
  blocks:[{name:'fork',move:'lift',rest:.05,at:[0,.0,.66],text:`
   box 0 .42 .02 .5 .05 .03 ${dark}
   box 0 .14 .02 .5 .05 .03 ${dark}
   box .24 .3 .055 .05 .28 .02 steel-painted #3a3c3e |
   box .24 .04 .6 .055 .02 .535 steel-painted #3a3c3e |
   ${each([-.45,-.15,.15,.45],u=>`box ${u} .82 .02 .015 .38 .015 ${dark} @1`)}
   box 0 1.2 .02 .47 .02 .015 ${dark} @1`}]},
 {id:73,name:'auto-rickshaw',wears:['driver'],label:'Auto rickshaw',words:['tuk tuk','tuk-tuk','tuktuk','rickshaw','three wheeler','trishaw'],long:2.635,wide:1.3,high:1.7,base:2,front:1.02,axles:[[1.02,1,0,0,.2,'steel',0],[-.98,0,0,0,.2,'steel',.55]],tyre:.4,tread:.1,rim:'steel',plan:'three-wheeler',arch:false,open:true,top:11,
  source:'Bajaj RE: 2635 x 1300 x 1700 mm, wheelbase 2000 mm (bajajauto.com)',colours:'1d6b3f+e0b81c 1d6b3f+e0b81c d8b23a+23262b 23262b+e0b81c',
  floor:.35,crew:[['drive',0,.73,.02],['sit*',.28,.745,-.72],['sit*',-.28,.745,-.72]],
  body:`hull 0 0 0 - - - paint =rickshaw-front
   box 0 .3 -.1 .5 .05 1.0 paint
   hull 0 .62 -.98 .62 .36 .32 paint =octagon
   box .6 .42 -.55 .03 .16 .3 paint |
   hull .56 .5 -.98 .09 .24 .3 paint =pillow | @1
   hull 0 .32 1.02 .11 .16 .26 paint =pillow
   box 0 .55 -.62 .54 .02 .3 ${dark} @1
   hull 0 .64 -.72 .56 .05 .27 leather-black =seat
   hull 0 .95 -.98 .54 .3 .07 leather-black =backrest r180
   hull 0 .62 .0 .28 .06 .18 leather-black =seat
   box 0 .45 -.08 .24 .14 .1 paint @1
   hull 0 .95 -.22 .26 .18 .03 leather-black =backrest r180 @1
   box 0 1.63 -.28 .56 .03 .92 paint2
   hull 0 1.6 -.3 .645 .1 1.0 paint2 =launch r180
   box 0 1.24 -1.2 .55 .4 .03 paint2
   box .6 1.3 -.95 .015 .34 .26 paint2 |
   hull 0 1.28 -1.235 .24 .13 .01 glass-tinted =pillow @1
   arm .5 .95 .98 .52 1.55 .62 .024 ${dark} |
   arm .6 .45 -.22 .6 1.55 -.28 .02 ${dark} |
   hull 0 1.26 .81 .48 .32 .01 pane =trapeze t-31
   arm -.5 1.56 .62 .5 1.56 .62 .024 ${dark} @1
   arm 0 1.0 .8 .12 1.42 .68 .008 rubber #0b0b0c @3
   arm 0 .72 .75 0 1.02 .5 .025 ${dark} @1
   log 0 1.04 .47 .19 .013 .19 helm o.88 t30
   ball 0 .74 1.24 .085 .085 .06 chrome
   ball 0 .74 1.27 .07 .07 .045 head
   led .33 .66 1.12 .04 .035 .03 turn | @1
   led .48 .56 -1.31 .05 .07 .02 tail |
   led .48 .68 -1.31 .05 .035 .02 stop | @1
   led .48 .45 -1.31 .05 .03 .02 turn | @1
   led 0 .5 -1.31 .1 .1 .006 plate @1
   box .004 .62 .9 .18 .02 .008 paint2 +s | @2
   arm .5 1.1 .92 .62 1.16 .9 .01 ${dark} | @2
   hull .6 1.2 .9 .02 .07 .05 ${dark} =pillow | @1`},
 {id:74,name:'penny-farthing',wears:['cyclist'],label:'Penny farthing',words:['high wheeler','old bicycle','ordinary bicycle','big wheel bicycle','penny-farthing'],top:4,long:1.76,wide:.62,high:1.52,base:.86,front:.207,axles:[[.207,1,0,0,.673,'spokes'],[-.653,0,0,0,.2286,'spokes']],tyre:1.346,tread:.03,rim:'spokes',lean:true,plan:'cycle',
  source:'A penny farthing with a front wheel of 53 in and a rear one of 18 in (Wikipedia). Wheelbase and long follow from these, its height and width are assumed',colours:'16181a 16181a 5a1a1a 1d3f2e',
  crew:[['pedal',0,1.4,-.02]],ride:{hands:[.27,1.38,.33],feet:[.12,.673,.207],crank:.13,gear:4.23,trunk:[.05,.6]},
  fork:`arm .05 .673 0 .035 1.4 -.03 .014 paint |
   arm 0 1.38 -.03 0 1.5 -.03 .018 paint
   arm .02 1.48 -.03 .22 1.43 .04 .012 paint |
   arm .22 1.43 .04 .3 1.38 .12 .018 ${black} |
   led 0 1.28 .05 .035 .045 .03 head`,
  body:`${[[1.44,.18],[1.40,-.06],[1.26,-.28],[1.02,-.44],[.76,-.54],[.5,-.6],[.32,-.63]].map((a,i,l)=>i?`arm 0 ${l[i-1][0]} ${l[i-1][1]} 0 ${a[0]} ${a[1]} ${R(.022-.001*i)} paint`:'').join('\n')}
   arm .035 .42 -.61 .035 .2286 -.653 .01 paint |
   led 0 .56 -.63 .025 .03 .02 tail
   arm 0 .62 -.62 .08 .62 -.62 .008 paint @2`,
  saddle:`hull 0 1.37 .0 .1 .03 .15 leather-brown =launch
   arm 0 1.345 .12 0 1.345 -.12 .009 paint @2`,
  crank:`beam .06 0 0 .06 -.13 0 .009 paint d.014 @1
   beam -.06 0 0 -.06 .13 0 .009 paint d.014 @1
   box .115 -.13 0 .05 .012 .045 ${black} @1
   box -.115 .13 0 .05 .012 .045 ${black} @1`},
 {id:75,name:'sailing-boat',wears:['boatman'],label:'Sailing boat',words:['sailboat','yacht','sail boat','sailing yacht','sailing ship'],long:11.5,wide:3.99,high:16.6,plan:'boat',floor:1.24,wake:.3,top:3,
  source:'A cruising yacht of 38 ft: 11.5 m long, 3.99 m wide, its mast 16.6 m over the water, all assumed',colours:'f2f2ee f2f2ee 1c2c44 7a2430',
  crew:[['steer',0,1.24,-4.95],['sit*',1.15,1.66,-2.4,-90],['sit*',-1.15,1.66,-3.0,90]],
  body:`hull 0 .4 0 1.995 .8 5.75 paint =yacht
   hull 0 .5 0 2.0 .06 5.76 paint2 =yacht @1
   hull 0 1.19 0 1.96 .02 5.7 teak #b08a5a =yacht
   hull 0 1.42 .9 1.05 .26 2.5 plastic-gloss #f2f2ee =launch
   box .98 1.46 .4 .06 .09 1.3 ${glass} | @1
   box 0 1.0 -3.6 1.0 .24 1.6 teak #9a7748 @1
   box 1.2 1.45 -3.0 .3 .21 1.3 plastic-gloss #f2f2ee | @1
   rod 0 9 1.0 .09 7.6 .07 aluminium #d6d9dc
   ${each([7,11],y=>`bar 0 ${y} 1.0 .03 .9 .03 aluminium #d6d9dc @1`)}
   arm 0 16.4 1.0 0 1.25 5.6 .012 stainless-steel @1
   arm 0 16.5 1.0 0 1.3 -5.5 .012 stainless-steel @1
   arm .05 16.2 1.0 .9 7 1.0 .01 stainless-steel | @2
   arm .9 7 1.0 1.85 1.2 .8 .01 stainless-steel | @2
   hull 0 7.9 3.05 .015 6.2 2.1 cotton #f2f0e6 =wedge
   log 0 2.15 -4.6 .42 .015 .42 helm o.93 t-10
   rod 0 1.7 -4.45 .08 .5 .08 plastic-gloss #f2f2ee @1
   ${each([4.8,2.8,.6,-1.6,-3.8,-5.2],z=>`rod ${R(z>4?.55:z>2?1.35:z<-5?1.5:1.8)} 1.5 ${z} .012 .32 .012 stainless-steel | @2`)}
   ${[[.55,4.8],[1.35,2.8],[1.8,.6],[1.8,-1.6],[1.8,-3.8],[1.5,-5.2]].map((a,i,l)=>i?`arm ${l[i-1][0]} 1.8 ${l[i-1][1]} ${a[0]} 1.8 ${a[1]} .008 stainless-steel | @2`:'').join('\n')}
   led 0 1.5 5.4 .05 .05 .05 head
   led 0 1.5 -5.6 .05 .05 .04 tail`,
  blocks:[{name:'sail',move:'turn',rest:-.2,at:[0,0,1.0],text:`
   hull 0 9.6 -2.35 .015 6.2 2.2 cotton #f6f4ec =wedge r180
   limb-v 0 3.3 -2.3 .08 2.35 .08 aluminium #d6d9dc
   box 0 5.5 -1.7 .02 .012 1.4 cotton #d8d4c4 @2
   box 0 9 -1.2 .02 .012 .95 cotton #d8d4c4 @2`}]},
 {id:76,name:'tugboat',wears:['boatman'],label:'Tugboat',words:['tug','tug boat','harbour tug'],long:24.47,wide:11.33,high:14,plan:'boat',floor:2.1,wake:1,top:6,
  source:'A harbour tug, class ASD 2411: 24.47 x 11.33 m (damen.com). The height above the water is assumed',colours:'1c2c44 a3201c 1d3f2e 17181b',
  crew:[['steer',0,7.0,2.6],['ride*',3.2,2.0,-6],['ride*',-2.6,2.0,-7.2]],
  body:`hull 0 .6 0 5.665 1.4 12.2 paint =launch
   hull 0 1.6 0 5.6 .32 12.235 rubber #1c1d1f =launch
   hull 0 1.93 0 5.3 .04 11.8 steel-painted #7a3a2a =launch @1
   ${each([8,5.5,3,.5,-2,-4.5,-7,-9.5],z=>`bar ${R(z>7?4.7:z>4?5.4:z<-9?5.1:5.62)} 1.1 ${z} .5 .16 .5 rubber #141517 o.5 | @1`)}
   hull 0 3.2 1.2 3.3 1.3 5.4 plastic-gloss #f2f2ee =launch
   box 3.0 3.4 .2 .32 .3 .3 ${glass} *4:0:0:1.6 | @1
   hull 0 5.5 1.6 2.4 1.05 3.0 plastic-gloss #f2f2ee =octagon
   hull 0 6.6 1.7 2.9 .1 3.5 paint2 =octagon @1
   hull 0 7.25 2.0 1.95 .5 2.0 plastic-gloss #f2f2ee =octagon
   hull 0 8.35 2.0 2.05 .65 2.1 pane =octagon
   hull 0 9.12 2.0 2.3 .14 2.4 plastic-gloss #f2f2ee =octagon
   ${each([[.85,4.05],[1.95,2.85],[1.95,1.15]],([u,z])=>`box ${u} 8.35 ${z} .06 .65 .06 plastic-gloss #f2f2ee | @1`)}
   log 0 8.0 2.95 .3 .02 .3 helm o.86 t25 @3
   rod 2.0 5.2 -2.9 .5 2.0 .55 paint |
   rod 2.0 7.0 -2.9 .52 .3 .57 ${black} |
   rod 0 11.2 .8 .12 2.7 .12 plastic-gloss #f2f2ee
   box 0 11.8 .8 1.3 .06 .06 plastic-gloss #f2f2ee @1
   box 0 12.6 .9 .7 .08 .1 ${dark} @1
   bar 0 2.7 9.0 .55 1.0 .55 ${grey}
   bar 0 2.7 -5.6 .6 .9 .6 ${grey}
   beam 1.2 1.9 -7.6 1.0 3.7 -7.6 .16 ${dark} |
   box 0 3.7 -7.6 1.15 .16 .16 ${dark}
   ${[[1.4,10.9],[3.4,8.2],[4.9,4.5]].map((a,i,l)=>i?`arm ${l[i-1][0]} 2.8 ${l[i-1][1]} ${a[0]} 2.8 ${a[1]} .06 plastic-gloss #f2f2ee | @1`:'').join('\n')}
   limb-u 0 5.6 -1.75 .4 .8 .4 plastic-gloss #e2622b @1
   log 3.32 5.1 1.6 .38 .06 .38 plastic-gloss #e2622b o.6 r90 | @1
   led .9 9.45 4.0 .16 .13 .1 head |
   led 0 6.9 -1.5 .08 .08 .05 tail`},
 {id:77,name:'cable-car',wears:['driver','driver'],label:'Cable car',words:['street cable car','cablecar','trolley','old tram','heritage tram','san francisco cable car'],halts:true,top:4.2,long:9.22,wide:2.44,high:3.15,base:4.8,front:2.3,axles:[[2.9,0],[1.9,0],[-1.9,0],[-2.9,0]],tyre:.56,tread:.1,rim:'rail',plan:'cable',arch:false,hide:1,cloth:'plastic-gloss',open:true,
  source:'California Street car, open at both ends: 30 ft 3 in long, 8 ft wide (Wikipedia). The height and the distance of its bogies are assumed',colours:'6a1a20+e6dcc0 6a1a20+e6dcc0 1d3f2e+e6dcc0',
  crew:[['ride',0,.72,1.75],['sit*',.5,1.17,2.6,90],['sit*',-.5,1.17,3.3,-90],['sit*',.5,1.17,-2.7,90],['sit*',-.5,1.17,-3.4,-90],['sit*',.85,1.17,.6,-90],['sit*',-.85,1.17,-.5,90],['ride*',.4,.72,-1.8]],
  body:`box 0 .62 0 1.12 .07 4.45 ${dark}
   box 0 .4 0 .8 .2 3.4 ${dark} @1
   box 0 .7 0 1.16 .02 4.4 oak #8a6a44 @1
   box 1.14 1.06 0 .04 .36 1.45 paint |
   box 0 1.9 0 1.12 .5 1.42 pane
   box 1.14 2.5 0 .04 .16 1.48 paint |
   ${each([1.45,-1.45],z=>`box .75 1.7 ${z} .4 1.0 .03 oak #7a4f2a |
   box .75 1.95 ${z} .28 .42 .035 ${glass} | @1`)}
   ${each([-.95,-.48,0,.48,.95],z=>`box 1.15 1.9 ${z} .03 .5 .04 oak #7a4f2a | @1`)}
   box .85 1.12 0 .24 .05 1.4 oak #9a6a3c | @2
   ${each([1,-1],s=>`box .5 1.13 ${3.0*s} .22 .04 1.35 oak #9a6a3c |
   box .28 1.4 ${3.0*s} .03 .32 1.35 oak #9a6a3c | @1
   box 0 1.12 ${4.42*s} 1.05 .4 .05 paint
   box 0 1.5 ${4.45*s} 1.08 .03 .05 brass @1
   led 0 1.25 ${4.5*s} .13 .13 .05 ${s>0?'head':'tail'}
   box .0 .9 ${4.5*s} .8 .05 .06 ${dark} @1
   ${each([4.35,2.9],z=>`rod 1.1 1.85 ${z*s} .025 1.0 .025 brass |`)}
   rod .5 1.85 ${4.35*s} .02 1.0 .02 brass | @1
   box 1.13 .55 ${3.0*s} .09 .025 1.4 oak #6a5030 |`)}
   rod 0 1.35 1.75 .02 .62 .02 steel-painted #b9bec2 @1
   rod .15 1.35 1.75 .02 .62 .02 steel-painted #b9bec2 @1
   hull 0 2.78 0 1.22 .1 4.6 paint2 =octagon-bar
   box 0 2.98 0 .62 .1 4.1 paint
   box .63 2.98 0 .02 .06 .3 ${glass} *8:0:0:.95 | @1
   hull 0 3.12 0 .74 .04 4.3 paint2 =octagon-bar
   ball 0 3.2 3.2 .001 .001 .001 brass @4
   box .003 2.52 0 1.3 .08 .01 brass +s | @3
   led 0 2.64 0 .05 .02 3.9 inside @1`},
 {id:78,name:'school-bus',wears:['driver'],label:'School bus',words:['yellow bus','american school bus'],halts:true,top:12,long:10.9,wide:2.44,high:3.1,base:6.5,front:4.15,axles:[[4.15,1],[-2.35,0,1]],tyre:'255/70 R22.5',rim:'truck',plan:'bus',
  source:'A North American school bus: 96 in wide (Wikipedia). Its length of 10.9 m, wheelbase of 6.5 m and height of 3.1 m are assumed',colours:'e39b10',
  coaches:[{long:9.2,at:[0,0,-.85],high:3.1,by:[.957,1,1],back:true,pillars:[3.0,2.1,1.2,.3,-.6,-1.5,-2.4,-3.3],doors:[[3.75,.45]],benches:[[2.0],[1.1],[.2],[-.7],[-1.6],[-2.5],[-3.4]]}],
  crew:[['drive',-.55,1.02,2.35],...[1.1,.2,-.7,-1.6,-2.5,-3.4].map((z,i)=>['sit*',i%2?-.78:.78,.96,R(z-.85-.06)])],
  extra:`hull 0 1.05 4.55 1.0 .48 .9 paint =launch
   hull 0 1.3 4.4 .8 .32 1.0 paint =launch @1
   box 0 1.05 5.42 .52 .3 .02 ${black}
   box 0 .55 5.4 1.1 .12 .05 ${black}
   led .72 1.02 5.32 .12 .1 .05 head |
   led .92 1.02 5.2 .05 .06 .05 turn | @1
   led 0 .56 5.46 .1 .1 .006 plate @2
   ${each([.62,.92,1.32],y=>`box .003 ${y} -.85 4.4 .02 .01 ${black} +s | @1`)}
   box 0 2.92 3.72 .8 .1 .02 paint @1
   word 0 2.92 3.75 .7 .075 .01 ${black} =SCHOOL_BUS @2
   led .95 2.95 3.7 .08 .08 .05 beacon2 |
   led .95 2.95 -5.44 .08 .08 .05 beacon2 |
   log -.55 1.32 2.9 .22 .015 .22 helm o.88 t48 driver @3
   box 0 .48 -.6 1.05 .02 4.2 ${dark} @3
   box -.55 .54 2.6 .4 .02 .7 ${dark} driver @3
   hull -.55 1.4 2.1 .24 .42 .08 leather-black =backrest r180 driver @3
   box 0 1.12 3.15 .95 .08 .2 ${dark} @3
   log -1.24 1.1 1.6 .32 .02 .32 plastic-gloss #c81f1c r90 @1
   word -1.265 1.1 1.6 .22 .09 .006 plastic-gloss #f4f2ea =STOP r-90 @3
   arm 1.05 1.6 5.2 1.05 1.9 4.9 .02 ${black} | @1
   hull 1.08 1.98 4.9 .11 .15 .05 ${black} =pillow | @1`},
]