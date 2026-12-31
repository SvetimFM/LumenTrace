// Every kind of vehicle in the streets and on the canals. One table: a row is
// data, no code. Sizes are published ones in metres, and `source` says whose:
// tests/vehicles.mjs measures the solids against them. No maker's name is shown
// and nothing carries a mark.
//   long wide high   without mirrors, a boat from the water up
//   base             from the front axle to the last one that carries
//   front            how far ahead of the middle the front axle is
//   tyre             as it is written on one, or its diameter
//   axles            [how far ahead, 1 if it steers, 1 for twin tyres] of each,
//                    where there are not simply two
//   plan             which of the drawings below puts it together, from the
//                    numbers of the row. body: a drawing of its own
//   like             the same as another row, in the size of this one
//   extra            what this one has besides, dress: the same by country
//   ride             of a cycle: where its grips are and the pegs, or the middle of
//                    its cranks, how long these are, how far it goes in one turn
//                    of them, and between what its rider leans. oar: where that
//                    of a boat lies, floor: how high the one of a boat is
//   crew             who is on it: what they do, and where: to the right, how
//                    high the seat or the floor is, how far ahead the hips are,
//                    and how they are turned, in degrees. A star after what they
//                    do: not on every one
//   top              the most that it goes at in a city, metres a second
//   halts            stops where people wait for it
//   hold             where the hands of whoever pushes it are, the left and the right one,
//                    rims: the hoop that hands turn it by, seat and step: how high
//                    whoever sits in it has the hips and the feet
//   cloth, colours   the surface of its paint and the colours that it comes in, if
//                    these are not the ones of cars (fleets.js)
//   blocks           what moves by itself, next to its plan: a text, where its joint
//                    stands, and which way that goes (joints, below). turning: how
//                    fast each of them goes by itself, or how far and how often
//   arch, hide       false: its wheels stand free. From which level on they are drawn
//   open             nothing is over the heads of whoever is in it
//   words            what else people call it
//   wears            what the one who drives has on, and what the others have:
//                    rows of `uniforms` in wardrobe.js
// A new kind is a new row. Ids belong to saved scenes and are append-only.
import {solidsOf,setPart,pulled,isBar,drawnAt} from './parts.js?v=a24778a34563'
import {finishTone} from './facts.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
import {tip,pitched} from './solids.js?v=a24778a34563'
import {bodyFrames,onSprings} from './sway.js?v=a24778a34563'
import {driveOf,onLoop} from './chain.js?v=a24778a34563'
import {hulls} from './hull.js?v=a24778a34563'
import {waterBus,waterTaxi} from './venice-boats.js?v=a24778a34563'
import {moreRows,moreRims,morePlans} from './vehicles-more.js?v=a24778a34563'
const {abs,asin,atan2,cos,sin,hypot,max,min,sqrt,PI}=Math

// What stands in a row in place of a substance: its two colours, its glass, its
// lamps and its plates. All of them follow the vehicle, not the kind. inside: a
// lamp of the cabin or a lit sign. beacon and beacon2: they flash. helm: what one
// steers with, a wheel that hands hold. paint3: one more colour of a dog (dogs.js).
const roles=['paint','paint2','pane','head','tail','stop','turn','back','beacon','plate','inside','beacon2','helm','paint3']
const job=Object.fromEntries(roles.map((r,i)=>[r,i+1]))
export const roleOf=name=>job[name]??0
const black='plastic-matte #0b0c0e',dark='plastic-matte #17181b'

// Wheels, in shares of their radius (y, v) and of half their width (u).
export const rims={
 five:`bar 0 0 0 1 1 1 rubber #26272a o{r} @-3
   bar 0 0 0 1 .78 1 rubber #26272a o{r} @3
   bar 0 0 0 .955 1 .955 rubber #26272a o{r} @3
   bar -.2 0 0 {r} .6 {r} plastic-matte #0c0d0e @1
   bar .45 0 0 .6 .05 .6 stainless-steel #8d9094 o.4 @3
   bar .62 0 0 {r} .36 {r} aluminium #c9ccd0 o.91 @2
   box .86 .36 0 .1 {s} .1 aluminium #c9ccd0 x5 @2
   bar .9 0 0 .17 .14 .17 aluminium #b9bcc0 @2`,
 ten:`bar 0 0 0 1 1 1 rubber #26272a o{r} @-3
   bar 0 0 0 1 .78 1 rubber #26272a o{r} @3
   bar 0 0 0 .955 1 .955 rubber #26272a o{r} @3
   bar -.2 0 0 {r} .6 {r} plastic-matte #0c0d0e @1
   bar .45 0 0 .6 .05 .6 stainless-steel #8d9094 o.4 @3
   bar .62 0 0 {r} .36 {r} aluminium #d4d6d9 o.92 @2
   box .86 .36 0 .08 {s} .045 aluminium #d4d6d9 x10 @2
   bar .9 0 0 .16 .12 .16 aluminium #a9adb2 @2`,
 steel:`bar 0 0 0 1 1 1 rubber #26272a o{r} @-3
   bar 0 0 0 1 .78 1 rubber #26272a o{r} @3
   bar 0 0 0 .955 1 .955 rubber #26272a o{r} @3
   bar .3 0 0 {r} .6 {r} steel-painted #8f9498 @1
   bar .93 .38 0 .055 .04 .055 plastic-matte #101112 x8 @2
   bar .95 0 0 .2 .05 .2 steel-painted #a9aeb2 @2`,
 cover:`bar 0 0 0 1 1 1 rubber #26272a o{r} @-3
   bar 0 0 0 1 .78 1 rubber #26272a o{r} @3
   bar 0 0 0 .955 1 .955 rubber #26272a o{r} @3
   bar .5 0 0 {r} .42 {r} aluminium #b7bbbf @1
   bar .93 0 0 .5 .05 .5 plastic-matte #2b2d30 o.86 @2
   bar .95 0 0 .13 .05 .13 plastic-matte #2b2d30 @2`,
 truck:`bar 0 0 0 1 1 1 rubber #232427 o{r}
   bar .1 0 0 {r} .5 {r} steel-painted #7d8286 @1
   bar .62 0 0 .3 .3 .3 steel-painted #8c9195 >.6 @1
   bar .93 .24 0 .035 .1 .035 chrome x10 @3`,
 cast:`bar 0 0 0 1 1 1 rubber #1b1c1e o{r}
   bar 0 0 0 {r} .6 {r} aluminium #2a2c2f o.86
   box 0 .4 0 .12 {s} .06 aluminium #2a2c2f x5 @1
   bar 0 0 0 .2 .9 .2 aluminium #55585c @1
   bar .8 0 0 .42 .06 .42 stainless-steel o.72 @2`,
 spokes:`bar 0 0 0 1 1 1 rubber #1b1c1e o{r}
   bar 0 0 0 {r} .8 {r} aluminium o.95
   box 0 .48 0 .05 .48 .004 stainless-steel x12 @3
   bar 0 0 0 .055 1.4 .055 aluminium @1`,
}
const tyreOf=t=>{
 if(typeof t==='number')return {r:t/2,w:.055*t,rim:.92}
 const [,w,share,inch]=t.match(/^(\d+)\/(\d+) R([\d.]+)$/).map(Number),r=inch*.0127+w*share/1e5
 return {r,w:w/1000,rim:inch*.0127/r}
}

// Drawings: each turns the numbers of a row into the words of dist/parts.js.
// They hand out blocks: a text, where it stands and how far it is stretched, and
// for whatever moves by itself the axle it turns with or the section it is in.
const each=(list,line)=>list.map(line).join('\n')
// Plan of hull 101 at the gunwale. Taper the timber and the painted
// strake together instead of running straight rails past the bow.
const sandoloEdge=[[.579,-3.1],[.657,-1.60],[.661,.48],[.515,1.92],[.276,2.78],[.033,3.16]]
const sandoloTrim=each(sandoloEdge.slice(1),([x,z],i)=>{
 const [u,v]=sandoloEdge[i]
 return `strut ${u} .478 ${v} ${x} .478 ${z} .028 walnut #673924 | @1
   strut ${u*.984} .415 ${v} ${x*.984} .415 ${z} .013 paint #2d514e | @2`
})
// Shared by road and canal deliveries. Sizes are half extents, the
// elevation is the surface underneath. Tape wraps over both short ends.
function parcel(x,floor,z,w,h,l,tone=.5){
 const y=floor+h,top=y+h
 return `box ${x} ${y} ${z} ${w} ${h} ${l} cardboard ~${tone}
   box ${x} ${top} ${z} .029 .002 ${l} plastic-gloss #ba854e @2
   ${each([-1,1],s=>`box ${x} ${top-.052} ${z+s*l} .029 .054 .002 plastic-gloss #ba854e @3`)}
   box ${x+w*.5} ${top} ${z-.05} .078 .002 .1 paint #ebebe2 @2
   ${each([-.05,-.027,0],u=>`box ${x+w*.5+u} ${top+.002} ${z-.057} .006 .001 .068 paint #3e4241 @4`)}`
}
function tote(x,floor,z,w,h,l,colour){
 const y=floor+h,top=y+h,plastic='plastic-matte #'+colour
 return `box ${x} ${y} ${z} ${w} ${h} ${l} ${plastic}
   box ${x} ${top-.02} ${z} ${w+.015} .022 ${l+.015} ${plastic} @1
   box ${x} ${top+.002} ${z} ${w-.04} .004 ${l-.04} ${plastic} @2
   ${each([-1,1],s=>`box ${x} ${top-.09} ${z+s*l} .084 .023 .003 ${dark} @2
   ${each([-.75,0,.75],u=>`box ${x+s*w} ${y} ${z+u*l} .009 ${h*.85} .016 ${plastic} @3`)}`)}`
}
// A single seat ahead is the one of whoever drives.
const alone=(seats,u)=>u<0&&!seats.some(o=>o[0]===-u)?' driver':''
const plans={
 // Body, glass, roof and what is behind the last window are hulls named after
 // the row (optics/hull.py). Everything else lies on them.
 car:({shape:s,wide,belt,cowl,brow,pillars=[],doors,handles,sill,shoulder,lamp,tail,rear,shutter,grille,intake,mirror,seats,dash,plates,rail})=>[{text:`
   hull 0 0 0 - - - paint =${s}
   hull 0 0 0 - - - pane =${s}-cabin
   hull 0 0 0 - - - paint =${s}-roof
   hull 0 0 0 - - - paint =${s}-quarter @1
   arm 0 ${cowl[0]} ${cowl[1]-.03} 0 ${brow[0]-.008} ${brow[1]-.03} .026 paint +s | @1
   ${each(pillars,([z,w])=>`box .002 ${(belt+brow[0])/2} ${z} ${w} ${(brow[0]-belt)/2} .008 ${black} +s | @1`)}
   hull ${lamp[0]} ${lamp[1]} .001 ${lamp[2]} ${lamp[3]} .016 glass-tinted =pillow +f | @1
   led ${lamp[0]-lamp[2]*.36} ${lamp[1]+lamp[3]*.12} .007 ${lamp[2]*.42} ${lamp[3]*.56} .012 head +f |
   ball ${lamp[0]+lamp[2]*.46} ${lamp[1]+lamp[3]*.12} .006 ${min(lamp[2]*.34,lamp[3]*.8)} ${lamp[3]*.6} .014 chrome +f | @2
   box ${lamp[0]} ${lamp[1]-lamp[3]*.76} .01 ${lamp[2]*.86} ${lamp[3]*.1} .008 plastic-gloss #e4e8ea +f | @2
   led ${tail[0]} ${tail[1]} .001 ${tail[2]} ${tail[3]} .01 tail +b |
   led ${tail[0]-tail[2]*1.75} ${tail[1]+tail[3]*.1} .001 ${tail[2]*.7} ${tail[3]*.8} .01 tail +b | @1
   led ${tail[0]} ${tail[1]+tail[3]*.45} .003 ${tail[2]*.86} ${tail[3]*.34} .01 stop +b | @1
   led ${tail[0]} ${tail[1]-tail[3]*.62} .003 ${tail[2]*.8} ${tail[3]*.22} .01 turn +b | @1
   led ${tail[0]-tail[2]*.2} ${tail[1]-tail[3]*.2} .003 ${tail[2]*.3} ${tail[3]*.16} .01 back +b | @2
   led 0 ${brow[0]+.012} .002 .14 .008 .008 stop +b @2
   led ${lamp[0]+lamp[2]*.5} ${lamp[1]-lamp[3]*1.5} .002 ${lamp[2]*.4} ${lamp[3]*.3} .01 turn +f | @1
   ${rear?`hull 0 ${rear[0]} .003 ${rear[1]} ${rear[2]} .006 glass-tinted =trapeze +b @1`:''}
   ${shutter?`box 0 ${shutter[0]} .003 ${shutter[1]} ${shutter[2]} .008 corrugated-steel #c4c7c8 +b @1`:''}
   ${!rear&&!shutter?`box 0 ${(belt+brow[0])/2-.2} .001 .006 ${(belt+brow[0])/2-.2-sill} .004 ${black} +b @2`:''}
   box 0 ${grille[0]} .002 ${grille[1]} ${grille[2]} .008 ${black} +f @1
   box 0 ${intake[0]} .002 ${intake[1]} ${intake[2]} .008 ${black} +f @1
   ${grille[2]>.03?`box 0 ${grille[0]} .012 ${grille[1]*.97} .0035 .006 chrome #8d9296 +f *3:0:${(grille[2]*.55).toFixed(3)} @3`:''}
   box 0 ${plates[1]-.14} .002 ${wide*.36} .05 .01 ${black} +b @1
   led 0 ${plates[0]} .012 .1 .1 .006 plate +f @2
   led 0 ${plates[1]} .012 .1 .1 .006 plate +b @1
   hull ${wide/2+.105} ${mirror[0]+.05} ${mirror[1]} .1 .068 .055 paint =pillow | @1
   box ${wide/2+.105} ${mirror[0]+.052} ${mirror[1]-.052} .08 .05 .006 mirror | @2
   arm ${wide/2-.12} ${mirror[0]-.03} ${mirror[1]} ${wide/2+.06} ${mirror[0]+.02} ${mirror[1]} .018 ${black} | @2
   ${each(handles,z=>`box .012 ${belt-.13} ${z} .085 .014 .012 paint +s | @3`)}
   ${rail?`box .008 ${rail[0]} ${rail[1]} ${rail[2]} .012 .01 ${black} +s | @2`:''}
   box -.002 ${sill-.05} ${(doors[0]+doors.at(-1))/2} ${abs(doors[0]-doors.at(-1))/2+.1} .035 .012 ${black} +s | @2
   arm -.05 .012 ${cowl[1]-.02} -.5 .012 ${cowl[1]-.27} .007 rubber #0b0b0c +t @3
   arm .48 .012 ${cowl[1]-.02} .03 .012 ${cowl[1]-.25} .007 rubber #0b0b0c +t @3
   box 0 ${belt+.004} ${(cowl[1]+brow[1])/2-.5} ${wide*.39} .008 ${(cowl[1]-brow[1])/2+.6} ${black} @3
   box 0 ${dash[0]} ${dash[1]} ${wide*.38} .05 .2 plastic-matte #131417 @3
   log ${seats[0][0]} ${dash[0]+.03} ${dash[1]-.32} .185 .013 .185 helm o.88 t24 driver @3
   ${each(seats,([u,y,z,w])=>`hull ${u} ${y} ${z} ${w} .33 .09 leather-black =backrest r180 t12${alone(seats,u)} @3
   hull ${u} ${y+.4} ${z-.07} ${min(w,.13)} .085 .05 leather-black =pillow${alone(seats,u)} @3`)}`}],

 // A cab over its axle, drawn 2 m wide with its front at 0, and what it carries. Where
 // somebody sits in it says where the wheel, the dashboard and the backrests are.
 // `nose`: where its front is, if something reaches beyond it.
 truck:({long,nose=long/2,cab,column=.435,body,crew:[[,,,seat]]},at=(v,most=0)=>(min(seat+v,nose-most)-nose)*1.6/cab[2])=>[{by:[cab[0],cab[1]/2.28,cab[2]/1.6],at:[0,0,nose],text:`
   hull 0 0 0 - - - paint =truck-cab
   hull 0 0 0 - - - pane =truck-cab-cabin
   hull 0 0 0 - - - paint =truck-cab-roof
   hull 0 0 0 - - - paint =truck-cab-quarter @1
   arm .78 1.3 .004 .74 2.05 .004 .036 paint +f | @1
   box 0 1.13 .002 .7 .1 .008 ${black} +f @1
   box 0 .62 .004 .74 .13 .02 ${dark} +f @1
   box .6 .84 .002 .13 .07 .012 glass-tinted +f | @1
   led .6 .85 .006 .1 .04 .012 head +f |
   led .68 .74 .004 .05 .022 .01 turn +f | @1
   led 0 .56 .026 .1 .1 .006 plate +f @2
   box -.0015 1.0 -.24 .004 .34 .004 plastic-matte #060607 +s | @2
   box -.0015 1.0 -1.14 .004 .34 .004 plastic-matte #060607 +s | @2
   box .014 1.2 -1.02 .07 .014 .012 ${black} +s | @3
   box .9 .46 -.62 .1 .02 .2 ${dark} | @2
   box 1.14 1.72 -.1 .07 .2 .035 ${black} | @1
   box 1.14 1.72 -.138 .055 .18 .004 mirror | @2
   arm .95 1.98 -.22 1.14 1.93 -.1 .014 ${black} | @2
   arm .95 1.42 -.2 1.14 1.5 -.1 .014 ${black} | @2
   arm -.08 1.36 .012 -.6 1.48 .012 .008 rubber #0b0b0c +f @3
   arm .64 1.36 .012 .12 1.48 .012 .008 rubber #0b0b0c +f @3
   box 0 1.3 -.75 .9 .01 .7 ${dark} @3
   box 0 1.33 ${at(.62,.24)} .9 .08 .17 ${dark} @3
   log -.45 1.45 ${at(column)} ${.22/cab[0]} .014 ${.22/cab[0]} helm o.88 t45 driver @3
   hull .45 1.42 ${at(-.28)} .24 .36 ${.144/cab[2]} leather-black =backrest r180 t9 | @3`},{text:body}],

 // Buses. A coach is one stiff piece of one, from where it begins to where it
 // ends, with glass all around over a skirt and under a roof.
 bus:({coaches})=>coaches.map(({by,at,section,...coach})=>({by,at,section,text:coachText(coach)})),
 tram:({long})=>[{at:[0,0,long/2],text:tramEnd('head')},{section:1,text:tramMiddle},{by:[-1,1,-1],at:[0,0,-long/2],section:2,text:tramEnd('tail')}],
 // The fork and all that is on it turns with the front wheel, the crank with
 // the way: `gear` metres for one round.
 // The fork turns with the steering, the cranks with the way, and the saddle is as
 // high as the legs of whoever sits on it want it.
 cycle:({body,fork,bars,crank,saddle,front,ride})=>[{text:body},{text:fork,at:[0,0,front],steer:1},...(bars?[{text:bars,at:[0,0,ride.pivot],steer:1}]:[]),
   ...(crank?[{text:crank,at:[0,ride.feet[1],ride.feet[2]],r:ride.gear/2/PI}]:[]),...(saddle?[{text:saddle,rise:1}]:[])],
 boat:({body})=>[{text:body}],
 cart:({body})=>[{text:body}],
 ...morePlans,
}
Object.assign(rims,moreRims)
// What the chain runs around, with five arms that show how it turns.
const ring=`bar .045 0 0 .089 .003 .089 stainless-steel o.82 @2
   box .045 .043 0 .003 .034 .007 stainless-steel x5 @3`
const coachText=({long,high=3.095,decks,pillars,doors=[],benches=[],face,back})=>{
 // Heights: over the skirt, under the roof, of the sign ahead.
 const L=long/2,up=high-3.095,top=2.72+up,g=[2.0475+up/2,2.9105+up],plate=decks?2.31:2.86+up
 return `${decks?`
   hull 0 0 0 - - - paint =two-decks
   hull 0 0 0 - - - pane =two-decks-cabin
   hull 0 0 0 - - - paint =two-decks-roof
   hull 0 0 0 - - - paint =two-decks-quarter
   hull 0 0 0 - - - paint =two-decks-band
   ${each(pillars,z=>`box .001 1.48 ${z} .05 .53 .008 ${black} +s | @1
   box .001 3.27 ${z} .05 .64 .008 ${black} +s | @1`)}
   box 0 2.24 -.1 1.2 .03 5.3 rubber #3a3d40 @1`:`
   hull 0 .675 0 1.275 .375 ${L} paint =bus
   hull 0 ${g[0]} 0 1.265 ${1.0475+up/2} ${L-.007} pane =bus-cabin
   hull 0 ${g[1]} ${-L*.0074} 1.2415 .1905 ${L*.9806} paint =bus-roof
   hull 0 ${g[0]} ${.4329-L} 1.271 ${1.0535+up/2} .4329 paint =bus-quarter
   ${each(pillars,z=>`box .001 ${(1.05+top)/2} ${z} .05 ${(top-1.05)/2} .008 ${black} +s | @1`)}
   box .001 ${top-.1} 0 ${L*.9} .075 .008 ${black} +s | @1`}
   ${each(doors,([z,w])=>`box .004 .7 ${z} ${w} .3 .008 glass-tinted +s driver @1
   ${each([0,-w,w],d=>`box .008 ${decks?1.2:(.42+top-.12)/2} ${z+d} .032 ${decks?.8:(top-.54)/2} .012 ${black} +s driver @1`)}`)}
   box .003 .42 0 ${L*.9} .05 .01 ${dark} +s | @2
   box 0 .36 0 1.2 .02 ${L-.1} rubber #3a3d40 @2
   ${decks?'':`log .45 ${top-.32} 0 .016 ${L*.8} .016 plastic-gloss #e8b51f | @3`}
   ${each(benches,([z,y=.36])=>`hull .82 ${y+.5} ${z} .4 .1 .22 velvet #26407a =seat | @2
   hull .82 ${y+.86} ${z-.24} .4 .34 .06 velvet #26407a =backrest r180 | @2
   rod .38 ${y+1.1} ${z-.22} .016 ${y>2?.72:1.1} .016 plastic-gloss #e8b51f | @3`)}
   led .55 ${decks?2.19:top-.02} 0 .05 .012 ${L*.8} inside | @1
   ${decks?`led .55 3.98 -.3 .05 .012 ${L*.8} inside | @1`:''}
   ${face?`box 0 ${plate} .004 .84 .13 .02 ${black} +f @1
   word 0 ${plate} ${decks?5.6:L-.02} .5 .075 .012 plastic-gloss #ffb52a =${face} @3
   box 0 .62 .004 .9 .16 .012 ${dark} +f @2
   box ${decks?.93:1.0} .74 .001 .16 .085 .012 glass-tinted +f | @1
   led ${decks?.93:1.0} .75 .006 .12 .05 .012 head +f |
   led ${decks?.98:1.06} .6 .006 .06 .025 .01 turn +f | @1
   led 0 .6 .02 .1 .1 .006 plate +f @2
   arm 1.12 2.85 ${L-.3} 1.42 2.72 ${L+.02} .02 ${black} | @2
   box 1.42 2.46 ${L+.02} .09 .19 .045 ${black} | @1
   box 1.42 2.46 ${L-.028} .075 .17 .004 mirror | @2
   arm -.06 1.2 .014 -.72 1.42 .014 .01 rubber #0b0b0c +f @3
   arm .76 1.2 .014 .1 1.42 .014 .01 rubber #0b0b0c +f @3
   box 0 1.05 ${L-.55} 1.05 .1 .2 ${dark} @3
   log -.62 1.23 ${L-.69} .23 .015 .23 helm o.88 t52 driver @3
   hull -.62 1.28 ${L-1.42} .24 .4 .08 leather-black =backrest r180 driver @3`:''}
   ${back?`box 0 ${decks?3.2:1.95+up/2} .003 ${decks?.6:.82} .42 .008 glass-tinted +b @1
   box 0 .72 .003 .8 .2 .008 ${black} +b @2
   led ${decks?.9:1.0} 1.18 .004 .075 .2 .012 tail +b |
   led ${decks?.9:1.0} 1.5 .004 .075 .08 .012 stop +b | @1
   led ${decks?.9:1.0} .92 .004 .075 .05 .012 turn +b | @1
   led 0 1.16 .012 .1 .1 .006 plate +b @1`:''}`
}

// A streetcar has a cab at both ends, and what is between them is a box.
const tramEnd=lamps=>`
   hull 0 0 0 - - - paint =tram
   hull 0 0 0 - - - pane =tram-cabin
   hull 0 0 0 - - - paint2 =tram-roof
   box 0 2.92 .004 .6 .13 .02 ${black} +f @1
   box .62 .82 .002 .15 .07 .012 glass-tinted +f | @1
   led .62 .82 .006 .11 .045 .012 ${lamps} +f |
   led .84 .82 .006 .04 .045 .012 turn +f | @1${lamps==='tail'?`
   led .62 .7 .006 .11 .03 .012 stop +f | @1`:''}
   arm .92 1.1 .004 .88 2.6 .004 .05 ${black} +f | @1
   ${each([-1.75,-4.1],z=>`box .001 1.9 ${z} .05 .85 .008 ${black} +s | @1`)}
   ${each([-2.9,-5.3],z=>`${each([0,-.62,.62],d=>`box .008 1.6 ${z+d} .035 1.15 .012 ${black} +s | @1`)}
   box .004 .72 ${z} .6 .3 .01 glass-tinted +s | @1`)}
   arm -.06 1.2 .014 -.55 1.6 .014 .01 rubber #0b0b0c +f @3
   box 0 1.05 -1.1 .85 .1 .26 ${dark} @3
   rod .2 1.2 -1.3 .011 .06 .011 chrome | @3
   bar .2 1.27 -1.3 .015 .055 .015 plastic-matte #17181a | @3
   hull 0 1.3 -1.95 .26 .42 .08 leather-black =backrest r180 @3
   ${each([-3.6,-4.4],z=>`hull .8 .9 ${z} .36 .1 .22 plastic-gloss #7d8a94 =seat | @2
   hull .8 1.24 ${z-.24} .36 .34 .05 plastic-gloss #7d8a94 =backrest r180 | @2`)}
   led .5 2.72 -3.6 .05 .012 2.6 inside | @1
   box 0 .34 -3.3 1.1 .1 3.1 ${black} @1`
const tramMiddle=`
   hull 0 .65 0 1.23 .4 3.1 paint =block
   hull 0 1.9 0 1.22 .9 3.1 pane =block
   hull 0 3.1 0 1.2 .36 3.1 paint2 =block
   box 0 1.75 3.28 1.12 1.35 .16 ${black}
   box 0 1.75 -3.28 1.12 1.35 .16 ${black}
   ${each([-2.3,-.75,.75,2.3],z=>`box .001 1.9 ${z} .05 .85 .008 ${black} +s | @1`)}
   ${each([-2,-1.1,1.1,2],z=>`hull .8 .9 ${z} .36 .1 .22 plastic-gloss #7d8a94 =seat | @2
   hull .8 1.24 ${z-.24} .36 .34 .05 plastic-gloss #7d8a94 =backrest r180 | @2`)}
   led .5 2.72 0 .05 .012 2.6 inside | @1
   box 0 .42 0 1.1 .02 3 rubber #3a3d40 @2
   arm 0 3.5 -.6 0 4.1 .5 .02 ${black} @1
   arm 0 4.1 .5 0 4.7 -.5 .02 ${black} @1
   beam -.6 4.72 -.5 .6 4.72 -.5 .03 ${black} d.015 @1`

// What a drawing can say in another word in each country.
const words={
 us:{taxi:'TAXI',police:'POLICE',ambulance:'AMBULANCE',fire:'FIRE',bus:'CENTER'},
 uk:{taxi:'TAXI',police:'POLICE',ambulance:'AMBULANCE',fire:'FIRE',bus:'CENTRE'},
 fr:{taxi:'TAXI',police:'POLICE',ambulance:'AMBULANCE',fire:'POMPIERS',bus:'CENTRE'},
 it:{taxi:'TAXI',police:'POLIZIA',ambulance:'AMBULANZA',fire:'POMPIERI',bus:'CENTRO'},
 jp:{taxi:'TAXI',police:'POLICE',ambulance:'AMBULANCE',fire:'119',bus:'STATION'},
}
const sign=(y,z)=>`hull 0 ${y} ${z} .27 .065 .1 inside =plinth
   word 0 ${y-.004} ${z+.1} .17 .036 .008 plastic-matte #101113 ={taxi} @3`
const bar=(y,z,w)=>`hull ${w*.55} ${y} ${z} ${w*.42} .055 .13 beacon =pillow
   hull ${-w*.55} ${y} ${z} ${w*.42} .055 .13 beacon2 =pillow
   box 0 ${y-.055} ${z} ${w} .012 .1 ${black} @2`
const checks=(y,z0,z1,h,a,b)=>each([0,1,2,3,4,5,6,7],i=>`box .003 ${y+(i%2?h:-h)/2} ${z0+(z1-z0)*(i+.5)/8} ${abs(z1-z0)/16} ${h/2} .005 plastic-gloss ${i%3?a:b} +s | @1`)

const rows=[
 {id:1,name:'cab',wears:['driver'],label:'Taxi',like:'saloon',long:4.879,wide:1.839,high:1.445,base:2.824,front:1.48,tyre:'205/65 R16',
  source:'Toyota Camry (XV70): 4879 x 1839 x 1445 mm, wheelbase 2824 mm (Wikipedia)',extra:sign(1.535,-.15)},
 {id:2,name:'small-car',label:'Small car',long:4.05,wide:1.798,high:1.44,base:2.585,front:1.195,tyre:'195/55 R16',rim:'five',plan:'car',shape:'small-car',
  source:'Renault Clio V: 4050 x 1798 x 1440 mm, wheelbase 2585 mm (Wikipedia)',
  belt:.97,cowl:[.95,1.05],brow:[1.34,.34],pillars:[[-.34,.045]],doors:[.82,-.34,-1.16],handles:[-.16,-.98],sill:.4,shoulder:.8,
  lamp:[.66,.68,.155,.055],tail:[.73,.84,.13,.075],rear:[1.16,.5,.22],grille:[.52,.4,.05],intake:[.29,.5,.05],mirror:[.97,.66],
  seats:[[-.36,.78,-.28,.23],[.36,.78,-.28,.23],[0,.78,-1.12,.55]],dash:[.97,.72],plates:[.41,.58],crew:[['drive',-.36,.44,-.01],['sit*',.36,.44,-.01]]},
 {id:3,name:'saloon',label:'Saloon',long:4.63,wide:1.78,high:1.435,base:2.7,front:1.385,tyre:'205/55 R16',rim:'five',plan:'car',shape:'saloon',
  source:'Toyota Corolla saloon (E210): 4630 x 1780 x 1435 mm, wheelbase 2700 mm (Wikipedia)',
  belt:.98,cowl:[.95,.93],brow:[1.345,.27],pillars:[[-.36,.045],[-1.05,.03]],doors:[.78,-.36,-1.22],handles:[-.18,-1.05],sill:.4,shoulder:.8,
  lamp:[.645,.68,.165,.05],tail:[.71,.86,.135,.06],rear:[1.16,.5,.31],grille:[.5,.4,.05],intake:[.28,.5,.045],mirror:[.98,.62],
  seats:[[-.36,.8,-.32,.23],[.36,.8,-.32,.23],[0,.8,-1.2,.6]],dash:[.98,.66],plates:[.4,.62],crew:[['drive',-.36,.44,-.04],['sit*',.36,.44,-.04]]},
 {id:4,name:'estate',label:'Estate car',long:4.689,wide:1.829,high:1.47,base:2.669,front:1.445,tyre:'205/60 R16',rim:'ten',plan:'car',shape:'estate',
  source:'Skoda Octavia IV estate: 4689 x 1829 x 1470 mm, wheelbase 2669 mm (Wikipedia)',
  belt:.98,cowl:[.94,1.14],brow:[1.36,.36],pillars:[[-.36,.045],[-1.2,.035]],doors:[.84,-.36,-1.24],handles:[-.18,-1.06],sill:.4,shoulder:.8,
  lamp:[.65,.68,.17,.05],tail:[.735,.86,.14,.065],rear:[1.17,.54,.2],grille:[.54,.42,.06],intake:[.29,.55,.05],mirror:[.98,.72],
  seats:[[-.36,.8,-.3,.23],[.36,.8,-.3,.23],[0,.8,-1.18,.6]],dash:[.97,.74],plates:[.42,.6],crew:[['drive',-.36,.44,-.02],['sit*',.36,.44,-.02],['sit*',.36,.46,-.91]],
  extra:'beam .6 1.468 .2 .58 1.468 -1.75 .016 aluminium | @2'},
 {id:5,name:'crossover',label:'SUV',long:4.6,wide:1.855,high:1.685,base:2.69,front:1.38,tyre:'225/65 R17',rim:'five',plan:'car',shape:'crossover',
  source:'Toyota RAV4 (XA50): 4600 x 1855 x 1685 mm, wheelbase 2690 mm (Wikipedia)',
  belt:1.12,cowl:[1.08,1.14],brow:[1.545,.42],pillars:[[-.34,.045],[-1.12,.035]],doors:[.84,-.34,-1.2],handles:[-.16,-1.02],sill:.46,shoulder:.94,
  lamp:[.685,.86,.155,.05],tail:[.75,1.0,.135,.075],rear:[1.34,.54,.22],grille:[.66,.45,.07],intake:[.38,.55,.05],mirror:[1.13,.72],
  seats:[[-.37,.95,-.28,.23],[.37,.95,-.28,.23],[0,.95,-1.14,.62]],dash:[1.1,.72],plates:[.5,.78],crew:[['drive',-.37,.6,0],['sit*',.37,.6,0],['sit*',.37,.62,-.87]],
  extra:'beam .62 1.672 .15 .6 1.672 -1.6 .018 plastic-matte #0f1012 | @1'},
 {id:6,name:'coupe',label:'Coupe',long:4.265,wide:1.775,high:1.31,base:2.575,front:1.27,tyre:'215/40 R18',rim:'ten',plan:'car',shape:'coupe',
  source:'Toyota GR86: 4265 x 1775 x 1310 mm, wheelbase 2575 mm (Wikipedia)',
  belt:.88,cowl:[.84,.94],brow:[1.235,.16],pillars:[[-.62,.05]],doors:[.72,-.62],handles:[-.44],sill:.36,shoulder:.7,
  lamp:[.63,.58,.165,.04],tail:[.7,.78,.135,.05],rear:[1.06,.44,.26],grille:[.42,.4,.035],intake:[.24,.5,.05],mirror:[.9,.56],
  seats:[[-.36,.68,-.42,.23],[.36,.68,-.42,.23]],dash:[.86,.56],plates:[.34,.5],crew:[['drive',-.36,.34,-.15],['sit*',.36,.34,-.15]]},
 {id:7,name:'van',label:'Delivery van',long:5.531,wide:2.059,high:2.55,base:3.3,front:1.745,tyre:'235/65 R16',rim:'steel',plan:'car',shape:'van',
  source:'Ford Transit, medium length and roof: 5531 x 2059 x 2550 mm, wheelbase 3300 mm (Wikipedia gives 5.53 to 6.76 m, 2.05 to 2.13 m, 2.09 to 3.05 m)',
  belt:1.28,cowl:[1.22,2.04],brow:[2.28,.98],doors:[1.5,.66],handles:[.8],sill:.5,shoulder:1.1,
  lamp:[.79,.98,.15,.11],tail:[.93,1.1,.035,.2],grille:[.8,.5,.09],intake:[.44,.55,.06],mirror:[1.42,1.65],rail:[1.42,-1.1,1.2],
  seats:[[-.5,1.15,.65,.26],[.5,1.15,.65,.26]],dash:[1.2,1.65],plates:[.56,.62],crew:[['drive',-.5,.82,.92]],
  extra:`box .001 1.35 -.62 .004 .8 .004 plastic-matte #060607 +s | @2
   box .001 .66 0 1.9 .05 .012 plastic-matte #17181b +s | @1`},
 {id:8,name:'city-car',label:'City car',long:3.546,wide:1.627,high:1.488,base:2.3,front:1.05,tyre:'175/65 R14',rim:'cover',plan:'car',shape:'city-car',
  source:'Fiat 500 (2007): 3546 x 1627 x 1488 mm, wheelbase 2300 mm (Wikipedia)',
  belt:.98,cowl:[.96,.99],brow:[1.385,.42],pillars:[[-.3,.045]],doors:[.8,-.42],handles:[-.24],sill:.42,shoulder:.8,
  lamp:[.58,.67,.1,.085],tail:[.62,.82,.1,.08],rear:[1.18,.44,.22],grille:[.44,.3,.035],intake:[.29,.42,.045],mirror:[.99,.62],
  seats:[[-.34,.8,-.25,.21],[.34,.8,-.25,.21],[0,.8,-.95,.48]],dash:[.98,.66],plates:[.4,.6],crew:[['drive',-.34,.48,.02],['sit*',.34,.48,.02]]},
 {id:9,name:'hatchback',label:'Hatchback',like:'small-car',long:4.284,wide:1.789,high:1.456,base:2.636,front:1.27,tyre:'205/55 R16',rim:'ten',
  source:'Volkswagen Golf 8: 4284 x 1789 x 1456 mm, wheelbase 2636 mm (Wikipedia)'},
 {id:10,name:'kei-car',label:'Kei car',long:3.395,wide:1.475,high:1.79,base:2.52,front:1.228,tyre:'155/65 R14',rim:'cover',plan:'car',shape:'kei-car',
  source:'Honda N-Box: 3395 x 1475 x 1790 mm, wheelbase 2520 mm (Wikipedia). Length and width are the most a kei car may have',
  belt:1.0,cowl:[.97,1.25],brow:[1.69,.7],pillars:[[-.1,.04],[-1.0,.03]],doors:[.86,-.12,-1.06],handles:[.02,-.3],sill:.36,shoulder:.86,
  lamp:[.58,.78,.1,.075],tail:[.6,.92,.05,.16],rear:[1.36,.5,.26],grille:[.62,.3,.03],intake:[.3,.42,.045],mirror:[1.05,.95],
  seats:[[-.32,.88,-.05,.21],[.32,.88,-.05,.21],[0,.88,-.95,.5]],dash:[1.0,.95],plates:[.42,.6],crew:[['drive',-.32,.58,.21],['sit*',.32,.58,.21]]},
 {id:11,name:'large-suv',label:'Large SUV',long:5.049,wide:2.004,high:1.775,base:3.025,front:1.64,tyre:'255/65 R18',rim:'five',plan:'car',shape:'large-suv',
  source:'Ford Explorer (2020): 198.8 x 78.9 x 69.9 in, wheelbase 119.1 in (Wikipedia)',
  belt:1.16,cowl:[1.1,1.34],brow:[1.62,.55],pillars:[[-.28,.05],[-1.16,.045]],doors:[1.0,-.28,-1.24],handles:[-.1,-1.05],sill:.5,shoulder:.95,
  lamp:[.73,.92,.17,.06],tail:[.815,1.02,.14,.08],rear:[1.39,.6,.22],grille:[.74,.5,.1],intake:[.42,.6,.05],mirror:[1.16,.9],
  seats:[[-.4,.98,-.22,.25],[.4,.98,-.22,.25],[0,.98,-1.14,.65]],dash:[1.12,.82],plates:[.56,.84],crew:[['drive',-.4,.64,.05],['sit*',.4,.64,.05],['sit*',.4,.66,-.87]],
  extra:'beam .7 1.765 .25 .68 1.765 -1.85 .02 aluminium | @1'},
 {id:12,name:'pickup',label:'Pickup',long:5.885,wide:2.029,high:1.95,base:3.693,front:2.0,tyre:'275/65 R18',rim:'five',plan:'car',shape:'pickup',
  source:'Ford F-150 SuperCrew: 231.7 x 79.9 x 75.6 to 77.6 in, wheelbase 145.4 in (Wikipedia)',
  belt:1.32,cowl:[1.27,1.36],brow:[1.82,.78],pillars:[[-.05,.045]],doors:[1.05,-.05,-.86],handles:[.12,-.7],sill:.62,shoulder:1.18,
  lamp:[.81,1.06,.125,.09],tail:[.88,1.05,.055,.17],rear:[1.58,.66,.18],grille:[.98,.56,.16],intake:[.55,.62,.06],mirror:[1.38,.94],
  seats:[[-.42,1.16,-.05,.26],[.42,1.16,-.05,.26],[0,1.16,-.78,.68]],dash:[1.28,.98],plates:[.62,.74],crew:[['drive',-.42,.84,.22],['sit*',.42,.84,.22]],
  extra:`box 0 1.343 -1.94 .83 .008 .9 plastic-matte #101113 @1
   box .89 1.36 -1.94 .05 .02 .93 plastic-matte #17181b | @2`},
 {id:13,name:'small-van',label:'Small van',long:4.403,wide:1.848,high:1.844,base:2.785,front:1.33,tyre:'205/60 R16',rim:'steel',plan:'car',shape:'small-van',
  source:'Citroen Berlingo III: 4403 x 1848 x 1796 to 1860 mm, wheelbase 2785 mm (Wikipedia)',
  belt:1.1,cowl:[1.06,1.4],brow:[1.65,.7],doors:[.98,-.12],handles:[.06],sill:.42,shoulder:.92,
  lamp:[.68,.8,.15,.08],tail:[.81,1.0,.045,.17],rear:[1.42,.6,.2],grille:[.66,.45,.06],intake:[.36,.5,.05],mirror:[1.14,1.02],rail:[1.16,-1.1,.85],
  seats:[[-.42,.97,.2,.24],[.42,.97,.2,.24]],dash:[1.04,1.16],plates:[.48,.62],crew:[['drive',-.42,.66,.47]],
  extra:'box .001 .5 0 1.7 .045 .012 plastic-matte #17181b +s | @1'},
 {id:14,name:'minibus',label:'One-box van',long:4.695,wide:1.695,high:1.98,base:2.57,front:1.42,tyre:'195/80 R15',rim:'steel',plan:'car',shape:'minibus',
  source:'Toyota HiAce (H200): 4695 x 1695 x 1980 mm, wheelbase 2570 mm (Wikipedia)',
  belt:1.07,cowl:[1.04,2.17],brow:[1.79,1.54],pillars:[[.62,.05],[-.62,.04]],doors:[1.62,.62,-.6],handles:[.78,-.5],sill:.4,shoulder:.9,
  lamp:[.66,.86,.12,.09],tail:[.73,1.0,.05,.18],rear:[1.5,.56,.22],grille:[.72,.4,.04],intake:[.34,.5,.06],mirror:[1.15,1.9],
  seats:[[-.36,1.0,1.0,.22],[.36,1.0,1.0,.22],[0,1.0,.1,.6],[0,1.0,-.9,.6]],dash:[1.06,1.94],plates:[.5,.62],crew:[['drive',-.36,.76,1.24],['sit*',.36,.76,1.24],['sit*',.3,.76,.34]]},
 {id:15,name:'london-cab',wears:['driver'],label:'London taxi',long:4.857,wide:1.874,high:1.888,base:2.986,front:1.57,tyre:'215/65 R17',rim:'cover',plan:'car',shape:'london-cab',
  source:'LEVC TX: 4857 x 1874 x 1888 mm, wheelbase 2986 mm (Wikipedia)',
  belt:1.08,cowl:[1.04,1.44],brow:[1.7,.85],pillars:[[.1,.05],[-1.1,.045]],doors:[1.0,.1,-1.14],handles:[.26,-.06],sill:.38,shoulder:.92,
  lamp:[.73,.84,.105,.1],tail:[.79,1.0,.1,.13],rear:[1.42,.6,.24],grille:[.76,.27,.14],intake:[.4,.5,.05],mirror:[1.1,1.15],
  seats:[[-.4,.95,.1,.24],[0,.95,-1.5,.68]],dash:[1.08,1.15],plates:[.52,.66],crew:[['drive',-.4,.62,.37],['sit*',.36,.62,-1.23],['sit*',-.3,.62,-1.23]],
  extra:`hull 0 1.93 .72 .2 .045 .06 inside =pillow
   word 0 1.93 .785 .13 .028 .006 plastic-matte #101113 ={taxi} @3`},
 {id:16,name:'tokyo-cab',wears:['chauffeur'],label:'Tokyo taxi',long:4.4,wide:1.695,high:1.75,base:2.75,front:1.42,tyre:'185/60 R15',rim:'cover',plan:'car',shape:'tokyo-cab',
  source:'Toyota JPN Taxi: 4400 x 1695 x 1750 mm, wheelbase 2750 mm (Wikipedia)',
  belt:1.0,cowl:[.96,1.32],brow:[1.6,.6],pillars:[[-.06,.045],[-1.0,.04]],doors:[.9,-.06,-1.04],handles:[.08,-.22],sill:.34,shoulder:.84,
  lamp:[.63,.74,.145,.06],tail:[.7,.95,.085,.13],rear:[1.31,.52,.24],grille:[.58,.42,.06],intake:[.3,.5,.05],mirror:[1.02,1.05],
  seats:[[-.36,.92,-.02,.22],[.36,.92,-.02,.22],[0,.92,-1.2,.58]],dash:[1.0,1.02],plates:[.42,.6],crew:[['drive',-.36,.6,.25],['sit*',.32,.6,-.93]],
  extra:sign(1.83,.1)},
 {id:17,name:'mail-truck',wears:['carrier'],label:'Mail truck',long:4.458,wide:1.905,high:2.159,base:2.553,front:1.42,tyre:'195/75 R15',rim:'steel',plan:'car',shape:'mail-truck',
  source:'Grumman LLV: 175.5 x 75 x 85 in, wheelbase 100.5 in (Wikipedia)',
  belt:1.16,cowl:[1.12,1.54],brow:[2.0,1.08],doors:[1.3,.35],handles:[.45],sill:.46,shoulder:1.08,
  lamp:[.76,.84,.1,.085],tail:[.86,1.0,.04,.12],shutter:[1.4,.72,.6],grille:[.72,.5,.07],intake:[.5,.5,.03],mirror:[1.45,1.42],
  seats:[[.45,1.02,.29,.24]],dash:[1.1,1.31],plates:[.5,.58],crew:[['drive',.45,.72,.55]],right:true,
  extra:'box .002 1.32 -.75 1.3 .05 .006 plastic-gloss #2a4b8d +s | @1'},
 {id:18,name:'step-van',wears:['carrier'],label:'Parcel van',long:8.458,wide:2.438,high:3.048,base:4.521,front:3.13,tyre:'225/70 R19.5',rim:'truck',plan:'car',shape:'step-van',
  source:'Freightliner MT45 with a walk-in body: 333 x 96 x 120 to 124 in, wheelbase 178 in (Morgan Olson)',
  belt:1.46,cowl:[1.42,3.7],brow:[2.8,3.32],doors:[3.0,2.35],handles:[2.45],sill:.7,shoulder:1.35,
  lamp:[.95,1.02,.1,.1],tail:[1.1,1.3,.05,.13],shutter:[1.85,.95,.92],grille:[1.0,.62,.17],intake:[.62,.7,.06],mirror:[2.0,3.5],
  seats:[[-.6,1.46,2.43,.26]],dash:[1.5,3.46],plates:[.72,.72],crew:[['drive',-.6,1.14,2.7]],
  extra:`box .002 .66 -.9 3.2 .05 .02 aluminium +s | @1
   box .002 2.86 -.9 3.2 .03 .012 aluminium +s | @2`},
 {id:19,name:'box-truck',label:'Box truck',long:6.7,wide:2.25,high:3.3,base:4.0,front:2.32,axles:[[2.32,1],[-1.68,0,1]],tyre:'205/75 R16',rim:'truck',plan:'truck',cab:[1.0,2.28,1.7],column:.415,
  source:'A 3.5 tonne Luton box: 6700 x 2250 x 3300 mm, wheelbase 4000 mm (vandimensions.com)',crew:[['drive',-.45,1.1,2.45],['sit*',.45,1.1,2.45]],
  body:`box 0 2.09 -.9 1.125 1.21 2.45 paint2
   box 0 2.87 2.12 1.115 .43 .6 paint2 @1
   box 0 .74 -.7 .42 .13 2.62 ${dark} @1
   box 1.119 .91 -.9 .012 .035 2.45 aluminium | @2
   box 1.119 3.27 -.9 .012 .03 2.45 aluminium | @2
   box 1.119 2.09 -3.33 .012 1.2 .025 aluminium | @2
   box 1.119 2.09 1.53 .012 1.2 .025 aluminium | @2
   box 0 2.06 -3.352 1.0 1.06 .006 corrugated-steel #d3d5d6 @1
   box 0 .74 -3.33 1.0 .05 .02 ${dark} @1
   led .86 .76 -3.355 .14 .045 .012 tail |
   led .72 .76 -3.36 .05 .04 .012 stop | @1
   led 1.02 .76 -3.36 .05 .04 .012 turn | @1
   led 0 .74 -3.36 .1 .1 .006 plate @1
   box 1.02 .62 -.1 .02 .13 .9 ${dark} | @2`},
 {id:20,name:'refuse-truck',wears:['worker','worker'],label:'Refuse truck',long:9.09,wide:2.53,high:3.45,base:5.25,front:2.88,axles:[[2.88,1],[-2.37,0,1],[-3.72,0]],tyre:'315/80 R22.5',rim:'truck',plan:'truck',cab:[1.2,2.9,1.9],
  source:'A three axle refuse truck: 9090 mm, wheelbase 5250 mm (Medway Council), 2530 x 3450 mm (Buckinghamshire Council)',crew:[['drive',-.55,1.42,3.53],['sit*',.55,1.42,3.53]],
  body:`hull 0 2.1 -.35 1.26 1.33 2.75 paint2 =octagon-bar
   hull 0 2.02 -3.78 1.24 1.32 .765 paint2 =tailgate
   box 0 1.12 -4.44 1.02 .36 .1 ${black} @1
   box 0 .82 -.6 .44 .16 3.6 ${dark} @1
   ${each([1.4,.2,-1.0,-2.2],z=>`box 1.255 2.1 ${z} .02 1.2 .045 paint2 | @2`)}
   box 1.26 1.04 -.4 .012 .06 2.7 plastic-gloss #e8b51f | @2
   box 1.0 .62 .4 .03 .14 1.2 ${dark} | @2
   arm .98 2.9 -3.2 .98 1.5 -4.35 .045 stainless-steel | @2
   led 1.1 1.0 -4.55 .06 .16 .015 tail |
   led 1.1 1.2 -4.555 .055 .05 .015 stop | @1
   led 1.1 .8 -4.555 .055 .05 .015 turn | @1
   led 0 .74 -4.55 .1 .1 .006 plate @1
   led .9 3.4 -3.9 .07 .06 .07 beacon2 |`},
 {id:21,name:'fire-engine',wears:['firefighter','firefighter'],label:'Fire engine',long:8.6,wide:2.5,high:3.3,base:4.16,front:2.95,axles:[[2.95,1],[-1.21,0,1]],tyre:'295/80 R22.5',rim:'truck',plan:'truck',cab:[1.22,2.86,3.0],
  source:'Magirus HLF 20 fire engine: 8600 x 2500 x 3300 mm, wheelbase 4160 mm (magirusgroup.com)',crew:[['drive',-.55,1.4,2.66],['sit',.55,1.4,2.66]],
  body:`box 0 1.93 -1.55 1.25 1.17 2.75 paint
   box 0 .82 -.5 .44 .16 3.4 ${dark} @1
   ${each([.45,-2.35,-3.6],z=>`box .004 1.92 ${z} .55 .86 .012 corrugated-steel #c9cccd +s | @1`)}
   box .004 2.25 -1.2 .6 .5 .012 corrugated-steel #c9cccd +s | @1
   box .014 .98 -1.55 2.6 .06 .006 plastic-gloss #f4f2ea +s | @1
   box 0 1.9 -4.305 .9 .85 .01 corrugated-steel #c9cccd @1
   beam .5 3.22 .9 .5 3.22 -4.0 .035 aluminium d.05
   beam -.1 3.22 .9 -.1 3.22 -4.0 .035 aluminium d.05
   ${each([.5,-.1,-.7,-1.3,-1.9,-2.5,-3.1,-3.7],z=>`bar .2 3.22 ${z} .018 .3 .018 aluminium @2`)}
   box -.75 3.18 -1.6 .3 .08 1.9 aluminium #b9bdc0 @2
   box 1.2 2.16 1.74 .008 .36 .3 glass-tinted | @1
   led 1.05 1.25 -4.31 .07 .2 .015 tail |
   led 1.05 1.55 -4.315 .065 .07 .015 stop | @1
   led 1.05 .95 -4.315 .065 .05 .015 turn | @1
   led 0 .8 -4.32 .1 .1 .006 plate @1
   hull .82 2.98 3.4 .32 .09 .14 beacon =pillow |
   led 1.15 2.85 -4.31 .06 .06 .02 beacon |
   word 0 2.44 -4.32 .6 .1 .008 plastic-gloss #f4f2ea ={fire} r180 @3`,
  dress:{uk:checks(1.18,1.2,-4.2,.36,'#e6d92e','#c81f1c')}},
 {id:22,name:'ambulance',wears:['medic','medic'],label:'Ambulance',like:'minibus',long:5.6,wide:1.895,high:2.49,base:3.11,front:1.72,tyre:'195/80 R15',
  source:'Toyota Himedic ambulance: 5600 x 1895 x 2490 mm (dg-edge.com), wheelbase of the super long HiAce 3110 mm (Wikipedia)',
  extra:`hull 0 2.52 1.35 .72 .07 .16 beacon =pillow
   hull 0 2.52 -2.5 .5 .06 .1 beacon =pillow
   box .003 2.0 -1.6 1.0 .27 .006 plastic-gloss #f4f4f0 +s | @1
   word 0 2.24 -2.81 .62 .09 .008 plastic-gloss #b3151b ={ambulance} r180 @3`,
  dress:{jp:'box .004 1.02 -.2 2.3 .06 .006 plastic-gloss #c81f26 +s | @1',uk:checks(1.1,2.0,-2.6,.42,'#e6e02e','#1f7a46'),
   fr:'box .004 1.1 -.2 2.3 .09 .006 plastic-gloss #2a5fb0 +s | @1',it:'box .004 1.1 -.2 2.3 .11 .006 plastic-gloss #e2601f +s | @1',us:'box .004 1.1 -.2 2.3 .1 .006 plastic-gloss #d2521e +s | @1'}},
 {id:23,name:'police-car',wears:['police','police'],label:'Police car',like:'saloon',long:4.63,wide:1.78,high:1.435,base:2.7,front:1.385,tyre:'205/55 R16',rim:'steel',
  source:'The size of the saloon',extra:bar(1.52,-.2,.55),
  dress:{jp:`box .002 .6 0 2.0 .2 .004 plastic-gloss #0e0f11 +s | @1
   word .008 .6 -.1 .5 .06 .004 plastic-gloss #f4f4f0 ={police} +s | @4`,
   uk:checks(.68,1.0,-1.9,.3,'#e6e02e','#1f3f94'),fr:'box .003 .72 -.3 1.6 .06 .005 plastic-gloss #20409a +s | @1\n box .003 .6 -.3 1.6 .03 .005 plastic-gloss #c3202a +s | @1',
   us:'box .003 .66 -.3 .62 .24 .005 plastic-gloss #f4f4f0 +s | @1',it:'box .003 .72 -.3 1.7 .07 .005 plastic-gloss #f4f4f0 +s | @1'}},
 {id:24,name:'city-bus',wears:['driver'],label:'City bus',halts:true,top:12,long:12.135,wide:2.55,high:3.095,base:5.9,front:3.35,axles:[[3.35,1],[-2.55,0,1]],tyre:'275/70 R22.5',rim:'truck',plan:'bus',
  source:'Mercedes-Benz Citaro: 12135 x 2550 x 3095 mm, wheelbase 5900 mm (mercedes-benz-bus.com)',
  coaches:[{long:12.135,face:'{bus}',back:true,pillars:[4.3,2.5,1.85,-.45,-1.9,-3.4,-4.8],doors:[[5.05,.62],[.72,.64]],benches:[[2.6],[1.7],[-.6],[-1.5],[-2.4,.66],[-3.3,.66],[-4.2,.66],[-4.98,.66]]}],
  crew:[['drive',-.62,.98,4.84],['sit*',.86,.96,2.54],['sit*',-.86,.96,1.64],['sit*',-.62,.96,-.66],['sit*',.86,.96,-1.56],['sit*',-.86,1.26,-2.46],['sit*',.62,1.26,-3.36],['sit*',-.86,1.26,-4.26],['sit*',.86,1.26,-5.04],['ride*',.45,.38,.6],['ride*',-.4,.38,1.1],['ride*',.4,.38,3.6]]},
 {id:25,name:'articulated-bus',wears:['driver'],label:'Articulated bus',halts:true,top:11,long:18.125,wide:2.55,high:3.12,base:5.9,front:6.34,axles:[[6.34,1],[.44,0,1],[-5.55,0,1,1]],hinges:[-1.25],tyre:'275/70 R22.5',rim:'truck',plan:'bus',
  source:'Mercedes-Benz Citaro G: 18125 x 2550 x 3120 mm, wheelbases 5900 and 5990 mm (mercedes-benz-bus.com)',
  coaches:[{long:9.86,at:[0,0,4.1325],high:3.12,face:'{bus}',pillars:[3.1,1.3,-.25,-1.9,-3.5],doors:[[3.92,.62],[-.95,.64]],benches:[[1.5],[.6],[-2.4],[-3.3],[-4.2]]},
   {long:7.36,at:[0,0,-5.3825],section:1,high:3.12,back:true,pillars:[2.4,.9,-.4,-2.0],doors:[],benches:[[1.6],[.6],[-.6],[-1.6]]}],
  crew:[['drive',-.62,.98,7.84],['sit*',.86,.96,5.57],['sit*',-.86,.96,4.67],['sit*',.62,.96,1.67],['sit*',-.86,.96,.77],['ride*',.45,.38,3.2],['ride*',-.4,.38,3.6]],
  extra:`${each([0,1,2,3,4],i=>`box 0 1.78 ${-.92-i*.165} 1.2 1.3 .05 ${dark}`)}`},
 {id:26,name:'double-decker',wears:['driver'],label:'Double decker',halts:true,top:11,long:11.232,wide:2.52,high:4.39,base:6.0,front:3.0,axles:[[3.0,1],[-3.0,0,1]],tyre:'275/70 R22.5',rim:'truck',plan:'bus',
  source:'New Routemaster: 11232 x 2520 mm, wheelbase 6000 mm (Transport for London), 4390 mm high (Wikipedia)',
  coaches:[{long:11.232,decks:true,face:'{bus}',back:true,pillars:[3.9,2.5,1.1,-.3,-1.7,-3.1,-4.5],doors:[[4.55,.55],[.3,.6]],benches:[[2.2],[1.4],[-1.0],[-1.8],[-3.6,.6],[-4.3,.6],...[4.2,3.4,2.6,1.8,1,.2,-.6,-1.4,-2.2,-3,-3.8,-4.6].map(z=>[z,2.27])]}],
  crew:[['drive',-.62,.94,4.39],['sit*',.82,.96,1.35],['sit*',-.82,.96,2.15],['sit*',-.82,.96,-1.05],['sit*',.82,2.87,4.15],['sit*',-.82,2.87,3.35],['sit*',.62,2.87,2.55],['sit*',-.82,2.87,.95],['sit*',.82,2.87,.15],['sit*',-.82,2.87,-.65],['sit*',.62,2.87,-1.45]]},
 {id:27,name:'streetcar',wears:['driver'],label:'Streetcar',halts:true,top:9,long:20.13,wide:2.46,high:3.46,base:12.4,front:6.2,axles:[[7.1,0,0,0],[5.3,0,0,0],[-5.3,0,0,2],[-7.1,0,0,2]],hinges:[3.35,-3.35],tyre:.61,rim:'steel',plan:'tram',
  source:'Inekon Trio streetcar: 20.13 x 2.46 x 3.46 m (Wikipedia). The distance of its bogies is assumed',
  levers:[.2,1.27,8.765],crew:[['drive',0,1.0,8.31],['sit*',.8,1,6.41],['sit*',-.8,1,5.6],['sit*',.8,1,1.04],['sit*',-.8,1,-1.16],['sit*',.8,1,-5.6,180],['sit*',-.8,1,-6.41,180],['ride*',.4,.44,7.1],['ride*',-.3,.44,-4.6]]},
 {id:28,name:'motorcycle',wears:['rider'],label:'Motorcycle',long:2.17,wide:.72,high:1.05,base:1.43,front:.785,tyre:'120/70 R17',rim:'cast',lean:true,plan:'cycle',
  source:'Honda CB500 twin: 2170 x 720 x 1050 mm, wheelbase 1430 mm (Wikipedia)',
  crew:[['straddle',0,.82,-.24]],ride:{hands:[.3,.996,.396],feet:[.2,.38,-.1],trunk:[.05,.6]},
  fork:`arm .085 .3 0 .085 .9 -.27 .026 aluminium #35373a |
   arm .0 .97 -.3 .32 1.0 -.39 .013 ${black} |
   bar .3 1.015 -.385 .02 .06 .02 rubber #0b0b0c |
   hull 0 .82 -.1 .1 .1 .08 ${black} =pillow
   led 0 .82 -.02 .075 .07 .012 head
   arm .2 1.0 -.36 .3 1.12 -.34 .007 ${black} | @2
   hull .31 1.13 -.34 .055 .035 .015 ${black} =pillow | @1
   led .16 .8 -.12 .03 .018 .02 turn | @1
   hull 0 .55 .02 .055 .1 .2 ${black} =pillow t-24 @1`,
  body:`hull 0 .82 .16 .14 .125 .27 paint =pillow t-6
   hull 0 .77 -.3 .13 .055 .36 leather-black =pillow
   hull 0 .74 -.72 .07 .07 .26 paint =pillow t-14
   hull 0 .45 .06 .16 .19 .23 aluminium #2f3235 =octagon
   hull 0 .66 .1 .11 .13 .2 ${black} =pillow @1
   arm .1 .38 -.18 .1 .3 -.645 .028 aluminium #3a3c40 |
   arm .1 .78 .28 .1 .4 -.16 .02 steel-painted #1c1e20 | @1
   limb-v .15 .3 -.42 .055 .26 .055 stainless-steel t-8
   box 0 .5 .3 .13 .13 .02 ${black} @2
   led 0 .8 -.96 .06 .03 .02 tail
   led 0 .83 -.965 .05 .015 .02 stop @1
   led .11 .76 -.95 .025 .016 .016 turn | @1
   beam 0 .74 -.95 0 .52 -1.05 .06 ${black} d.008
   led 0 .58 -1.055 .09 .09 .006 plate @1
   bar .19 .36 -.14 .014 .05 .014 rubber | @2`},
 {id:29,name:'scooter',wears:['rider'],label:'Scooter',long:1.915,wide:.74,high:1.09,base:1.315,front:.7,tyre:'100/80 R14',rim:'cast',lean:true,plan:'cycle',
  source:'Honda PCX: 1915 x 740 x 1090 mm, wheelbase 1315 mm (Wikipedia)',
  crew:[['straddle',0,.79,-.3]],ride:{hands:[.31,.997,.31],feet:[.13,.32,.3],trunk:[-.05,.55]},
  fork:`arm .07 .26 0 .06 .6 -.14 .024 aluminium #35373a |
   arm 0 .98 -.34 .37 1.0 -.4 .014 ${black} |
   hull 0 .94 -.3 .16 .08 .1 paint =pillow
   hull .33 1.07 -.34 .055 .035 .015 ${black} =pillow | @1
   arm .2 .98 -.34 .32 1.06 -.34 .007 ${black} | @2
   hull 0 .42 .02 .06 .09 .2 paint =pillow t-20 @1`,
  body:`hull 0 .66 .42 .2 .3 .1 paint =pillow t-20
   hull 0 1.0 .4 .15 .1 .015 glass-tinted =pillow t-30
   led .1 .72 .545 .06 .035 .02 head | t-20
   led .17 .62 .5 .03 .02 .02 turn | @1
   hull 0 .27 .05 .17 .05 .36 ${dark} =block
   hull 0 .52 -.42 .17 .2 .38 paint =pillow
   hull 0 .74 -.36 .15 .055 .4 leather-black =pillow
   limb-v .17 .32 -.62 .05 .2 .05 stainless-steel @1
   led 0 .62 -.83 .1 .035 .02 tail
   led 0 .67 -.825 .08 .015 .02 stop @1
   led .14 .6 -.81 .03 .02 .02 turn | @1
   beam 0 .56 -.8 0 .4 -.94 .07 ${black} d.008
   led 0 .46 -.945 .09 .09 .006 plate @1`},
 {id:30,name:'bicycle',wears:['cyclist'],label:'Bicycle',top:4.8,long:1.786,wide:.56,high:1.04,base:1.073,front:.55,tyre:.686,rim:'spokes',lean:true,plan:'cycle',
  source:'A city bicycle: 1786 mm long, 700C wheels with 32 mm tyres (bikeinsights.com), wheelbase 1073 mm and bars of 560 mm (State Bicycle Co.). The height is assumed',
  crew:[['pedal',0,.98,-.34]],ride:{hands:[.24,1.02,.31],feet:[.115,.28,-.08],crank:.17,gear:5.2,chain:true,trunk:[.05,.7]},
  fork:`arm .045 .343 0 .03 .72 -.1 .011 paint |
   arm 0 .72 -.1 0 .98 -.17 .016 paint
   arm 0 .99 -.17 .2 1.02 -.2 .012 aluminium |
   arm .2 1.02 -.2 .278 1.02 -.28 .016 rubber #17181a |
   led 0 .86 -.06 .028 .028 .02 head`,
  body:`arm 0 .28 -.08 0 .74 .4 .019 paint
   arm 0 .28 -.08 0 .84 -.24 .016 paint
   arm 0 .8 -.23 0 .84 .38 .015 paint
   arm .03 .28 -.1 .055 .343 -.523 .009 paint | @1
   arm .02 .78 -.225 .055 .343 -.523 .008 paint | @1
   led 0 .74 -.31 .02 .03 .02 tail`,
  saddle:`arm 0 .7 -.2 0 .935 -.268 .013 aluminium
   hull 0 .95 -.3 .08 .03 .14 leather-brown =launch
   arm 0 .925 -.34 0 .925 -.2 .008 ${dark} @3`,
  crank:`${ring}
   beam .07 0 0 .07 -.17 0 .008 aluminium d.012 @2
   beam -.07 0 0 -.07 .17 0 .008 aluminium d.012 @2
   box .115 -.17 0 .045 .01 .04 ${black} @2
   box -.115 .17 0 .045 .01 .04 ${black} @2`},
 {id:31,name:'cargo-bicycle',wears:['courier'],label:'Cargo bicycle',top:4.4,long:2.43,wide:.46,high:1.05,base:1.85,front:.965,axles:[[.965,1,0,0,.25],[-.885,0,0,0,.33]],tyre:.66,rim:'spokes',lean:true,plan:'cycle',
  source:'Bullitt cargo bicycle: 2430 x 460 mm, wheels of 20 and 26 inches (retail listing). Wheelbase follows from length and wheels, the height is assumed',
  crew:[['pedal',0,.98,-.71]],ride:{hands:[.17,1.014,-.134],pivot:-.1,feet:[.115,.28,-.44],crank:.17,gear:5,chain:true,trunk:[.05,.7]},
  fork:`arm .04 .25 0 .03 .52 -.06 .012 paint |
   arm 0 .52 -.06 0 .6 -.08 .016 paint`,
  body:`arm 0 .28 -.44 0 .3 .9 .022 paint
   arm 0 .28 -.44 0 .84 -.61 .017 paint
   arm 0 .8 -.6 0 .66 -.14 .016 paint
   arm 0 .3 -.22 0 .98 -.1 .018 paint
   arm .03 .28 -.46 .055 .33 -.885 .01 paint | @1
   arm .02 .78 -.6 .055 .33 -.885 .009 paint | @1
   arm 0 .3 .84 0 .58 .9 .018 paint
   box 0 .56 .38 .225 .23 .38 paint2
   box 0 .8 .38 .23 .012 .385 ${dark} @1
   led 0 .62 -.9 .02 .03 .02 tail
   arm 0 .62 -.89 .055 .34 -.89 .004 aluminium | @3
   led 0 .62 .98 .025 .025 .02 head`,
  bars:`arm 0 .98 0 .14 1.008 -.028 .012 aluminium |
   arm .14 1.008 -.028 .205 1.021 -.041 .016 rubber #17181a |`,
  saddle:`arm 0 .7 -.55 0 .935 -.64 .013 aluminium
   hull 0 .95 -.67 .08 .03 .14 leather-brown =launch
   arm 0 .925 -.71 0 .925 -.57 .008 ${dark} @3`,
  crank:`${ring}
   beam .07 0 0 .07 -.17 0 .008 aluminium d.012 @2
   beam -.07 0 0 -.07 .17 0 .008 aluminium d.012 @2
   box .115 -.17 0 .045 .01 .04 ${black} @2
   box -.115 .17 0 .045 .01 .04 ${black} @2`},
 {id:32,name:'e-scooter',wears:['cyclist'],label:'Electric scooter',top:5.5,long:1.167,wide:.472,high:1.203,base:.913,front:.4565,tyre:.254,rim:'cast',lean:true,plan:'cycle',
  source:'Segway-Ninebot Max G30: 1167 x 472 x 1203 mm, 10 inch tyres (segway.com). The wheelbase follows from length and tyres',
  crew:[['scoot',0,.165,-.12]],ride:{hands:[.2,1.167,.244]},
  fork:`arm 0 .2 -.02 0 1.14 -.2 .024 ${dark}
   arm 0 1.15 -.2 .23 1.17 -.215 .014 ${black} |
   led 0 1.05 -.155 .025 .02 .02 head
   arm .035 .127 0 0 .24 -.03 .014 ${dark} | @1`,
  body:`hull 0 .13 -.06 .09 .03 .32 ${dark} =block
   beam 0 .15 .22 0 .24 .4 .05 ${dark} d.03
   hull 0 .27 -.47 .045 .012 .13 ${black} =pillow t14 @1
   led 0 .23 -.575 .03 .014 .01 tail`},
 waterBus,
 {id:34,name:'gondola',wears:['gondolier'],label:'Gondola',top:1.1,long:11.03,wide:1.4375,high:1.7,plan:'boat',oar:[.7,1.28,-2.8],floor:.535,wake:.15,
  source:'A gondola: 11.03 m overall, 1.4375 m wide (veniceboats.com). The height of the iron is assumed',
  crew:[['row',-.14,.75,-3.55],['sit*',.26,.68,-.57],['sit*',-.26,.68,-.57],['sit*',.4,.72,.6]],
  body:`hull 0 0 0 - - - plastic-gloss #0c0c0e =gondola
   hull 0 0 0 - - - plastic-gloss #0c0c0e =gondola-bow
   hull 0 0 -.1 - - - plastic-gloss #0c0c0e =gondola-beak
   hull 0 .42 -3.65 .47 .42 1.05 plastic-gloss #0c0c0e =gondola-bow r180
   hull 0 .86 -5.01 .078 .36 .39 plastic-gloss #0c0c0e =gondola-beak r180
   hull 0 .73 -3.55 .38 .02 .66 walnut #3a2015 =octagon @1
   box 0 .66 -3.5 .2 .07 .48 plastic-gloss #0c0c0e @1
   hull 0 .505 .2 .56 .008 2.2 walnut #3a2015 =octagon @1
   ${each([[-.78,.5,.24]],([z,y,h])=>`hull 0 ${y+h} ${z} .5 ${h+.06} .07 velvet #7a1220 =backrest r180
   hull 0 ${y+.08} ${z+.28} .5 .1 .26 velvet #7a1220 =seat`)}
   hull .4 .62 .62 .18 .1 .18 velvet #7a1220 =seat @1
   hull .4 .8 .42 .18 .17 .04 plastic-gloss #0c0c0e =backrest r180 @1
   box 0 .52 .1 .44 .012 1.0 wool-carpet #6b1420 @2
   box .58 .55 0 .035 .03 2.4 plastic-gloss #0c0c0e | @1
   ball .52 .68 -.3 .03 .06 .05 brass | @3
   beam 0 .47 4.55 0 1.04 5.33 .013 aluminium #d3d7da d.035 @1
   box 0 1.12 5.35 .013 .3 .055 aluminium #d3d7da
   hull 0 1.5 5.36 .013 .2 .15 aluminium #d3d7da =pillow t14
   ${each([0,1,2,3,4,5],i=>`box 0 ${(.87+i*.088).toFixed(3)} 5.45 .012 .027 .065 aluminium #d3d7da @2`)}
   box 0 1.31 5.25 .012 .027 .07 aluminium #d3d7da @2
   arm .62 .5 -2.9 .7 1.25 -2.8 .035 walnut #5a3420 @1
   arm .7 1.22 -2.8 .705 1.37 -2.72 .023 walnut #70492c @2
   arm .7 1.22 -2.8 .69 1.32 -2.88 .022 walnut #70492c @2`},
 waterTaxi,
 {id:36,name:'cargo-boat',wears:['boatman'],label:'Cargo boat',top:2.2,long:7.4,wide:1.85,high:1.51,plan:'boat',floor:.718,wake:.7,
  source:'Mototopo: 7.40 x 1.85 m (Padiglione delle Navi, Venice). The height above the water is assumed',
  crew:[['steer',.05,.718,-2.72]],
  body:`hull 0 .2 0 .9 .5 3.7 paint =launch
   hull 0 .67 0 .925 .04 3.69 pine #8a5a33 =launch
   hull 0 .51 0 .913 .055 3.705 rubber #262724 =launch @1
   beam .75 .752 -3.57 .875 .752 .51 .042 teak #814320 | @1
   beam .875 .752 .51 .685 .752 2.14 .042 teak #814320 | @1
   beam .685 .752 2.14 .355 .752 3.12 .042 teak #814320 | @1
   beam .355 .752 3.12 0 .752 3.64 .042 teak #814320 | @1
   box 0 .751 -3.58 .77 .04 .044 teak #814320 @1
   ${each([.095,.285,.475,.665],x=>`box ${x} .71 -.79 .003 .001 2.67 paint #352d26 | @3`)}
   ${parcel(-.33,.71,1.5,.33,.24,.4)}
   ${parcel(.35,.71,1.35,.31,.24,.34,.7)}
   ${parcel(.06,1.19,1.45,.34,.16,.32,.3)}
   ${tote(-.34,.71,.5,.32,.2,.4,'3f6b4a')}
   ${parcel(.38,.71,.45,.3,.3,.38,.64)}
   ${tote(-.08,.71,-.58,.54,.16,.4,'2f5f8d')}
   ${parcel(.15,1.038,-.62,.26,.14,.3)}
   ${each([-1,1],s=>`beam ${s*.78} .746 -.62 ${s*.54-.08} 1.054 -.62 .011 cotton #ce8124 d.023 @2`)}
   box -.36 1.057 -.62 .29 .009 .023 cotton #ce8124 @2
   beam -.07 1.056 -.62 -.08 1.335 -.62 .011 cotton #ce8124 d.023 @2
   box .15 1.335 -.62 .23 .009 .023 cotton #ce8124 @2
   beam .38 1.336 -.62 .46 1.054 -.62 .011 cotton #ce8124 d.023 @2
   box 0 1.08 -2.1 .46 .37 .16 paint2
   box 0 1.45 -2.1 .49 .025 .18 teak #84563d @1
   box .23 1.49 -2.14 .12 .03 .1 ${dark} t-23 @2
   strut .05 1.39 -2.1 .05 1.618 -2.32 .034 stainless-steel @2
   log .05 1.618 -2.32 .16 .012 .16 helm o.86 t40 @2
   bar .05 1.618 -2.32 .154 .009 .009 stainless-steel @3
   box 0 .712 -2.72 .5 .006 .4 plastic-matte #050506 @1
   rod .69 1.014 -3.36 .016 .304 .016 stainless-steel | @2
   bar 0 1.318 -3.36 .016 .69 .016 stainless-steel @2
   bar 0 1.05 -3.36 .012 .69 .012 stainless-steel @2
   ${each([3.02,-3.25],z=>`rod 0 .769 ${z} .032 .063 .032 bronze @2
   bar 0 .826 ${z} .018 .116 .018 bronze @2`)}
   led .4 .62 3.0 .03 .03 .03 head |
   led 0 .8 -3.68 .04 .03 .02 tail
   ${each([[.85,1.6],[.961,-.4],[.917,-2.4]],([x,z])=>`bar ${x} .4 ${z} .16 .05 .16 rubber #141517 o.52 | @1
   strut ${x+.022} .495 ${z} ${x-.095} .789 ${z+.04} .016 cotton #ddcaa3 | @2
   strut ${x-.095} .789 ${z+.04} ${x-.155} .725 ${z+.055} .013 cotton #ddcaa3 | @3`)}`},
 {id:37,name:'kei-truck',label:'Kei truck',long:3.395,wide:1.475,high:1.765,base:1.905,front:1.03,tyre:'145/80 R12',rim:'steel',plan:'truck',cab:[.735,1.76,1.36],
  source:'Suzuki Carry: 3395 x 1475 x 1765 to 1885 mm, wheelbase 1905 mm (Wikipedia)',crew:[['drive',-.34,.72,.88]],
  body:`box 0 .67 -.7 .73 .03 1.0 paint
   box .715 .82 -.7 .015 .14 1.0 paint |
   box 0 .82 .29 .73 .14 .015 paint @1
   box 0 .82 -1.682 .73 .14 .015 paint
   box 0 .5 -.4 .3 .08 1.2 ${dark} @1
   led .6 .56 -1.69 .1 .04 .012 tail |
   led .5 .56 -1.695 .035 .035 .012 stop | @1
   led .7 .56 -1.695 .03 .035 .012 turn | @1
   led 0 .5 -1.69 .1 .1 .006 plate @1
   ${parcel(-.3,.7,-.3,.3,.2,.3)}
   ${tote(.32,.7,-.35,.28,.16,.4,'3a6ea5')}
   ${parcel(-.25,.7,-1.1,.34,.14,.35,.7)}`},
 {id:38,name:'ambulance-box',wears:['medic','medic'],label:'Ambulance',like:'pickup',long:6.96,wide:2.413,high:2.692,base:4.01,front:2.55,tyre:'225/75 R16',rim:'steel',
  source:'Type III ambulance on a Ford E-450: 271 to 278 x 95 x 106 in, wheelbase 158 in (Demers MX 164, penncare.net)',
  by:[1,1,1],at:[0,0,.54],crew:[['drive',-.42,.84,.76],['sit*',.42,.84,.76]],
  extra:`box 0 1.68 -1.96 1.2 1.0 1.52 paint
   box .003 1.42 -1.96 1.5 .09 .006 plastic-gloss #d2521e +s | @1
   box .003 2.0 -1.9 .5 .24 .006 glass-tinted +s | @1
   box 0 1.6 -3.475 .02 .85 .004 ${black} @2
   box .5 2.05 -3.475 .3 .2 .006 glass-tinted | @1
   led 1.05 1.0 -3.48 .06 .14 .012 tail |
   led 1.05 1.25 -3.485 .055 .05 .012 stop | @1
   led 1.05 2.55 -3.48 .08 .05 .012 beacon |
   led 1.05 2.55 -.43 .08 .05 .012 beacon2 |
   hull .45 2.0 .55 .3 .05 .12 beacon =pillow |
   word 0 2.52 -3.48 .75 .08 .008 plastic-gloss #b3151b ={ambulance} r180 @3`},
 {id:39,name:'police-suv',wears:['police','police'],label:'Police car',like:'large-suv',long:5.049,wide:2.004,high:1.775,base:3.025,front:1.64,tyre:'255/65 R18',rim:'steel',
  source:'Ford Police Interceptor Utility: 198.8 x 78.9 x 69.9 in, wheelbase 119.1 in (Wikipedia)',extra:`${bar(1.85,-.3,.62)}
   box .003 .78 -.3 .72 .24 .005 plastic-gloss #f4f4f0 +s | @1`},
 {id:40,name:'transit-bus',wears:['driver'],label:'City bus',halts:true,top:12,long:12.5,wide:2.591,high:3.2,base:7.207,front:3.75,axles:[[3.75,1],[-3.457,0,1]],tyre:'305/70 R22.5',rim:'truck',plan:'bus',
  source:'New Flyer Xcelsior, 40 foot: 41 ft x 102 in x 10 ft 6 in, wheelbase 283.75 in (Wikipedia)',
  coaches:[{long:12.5,high:3.2,by:[1.016,1,1],face:'{bus}',back:true,pillars:[4.5,2.9,1.6,.9,-.6,-2.1,-3.6,-5.0],doors:[[5.25,.6],[.2,.62]],benches:[[2.6],[1.7],[-1.0],[-1.9],[-2.8,.7],[-3.7,.7],[-4.6,.7],[-5.3,.7]]}],
  crew:[['drive',-.62,.98,5.03],['sit*',.86,.96,2.54],['sit*',-.86,.96,1.64],['sit*',-.62,.96,-1.06],['sit*',.86,.96,-1.96],['sit*',-.86,1.3,-2.86],['sit*',.62,1.3,-3.76],['sit*',-.86,1.3,-4.66],['ride*',.45,.38,.1],['ride*',-.4,.38,.7]]},
 {id:41,name:'sandolo',label:'Rowing boat',top:1.3,long:6.47,wide:1.35,high:.47,plan:'boat',oar:[.62,1.08,-1.75],floor:.466,wake:.1,
  source:'Sandolo: 6.47 x 1.35 m (Padiglione delle Navi, Venice). The height above the water is assumed',
  crew:[['row',-.14,.47,-2.35],['sit*',0,.848,.56]],
  body:`hull 0 .14 0 .655 .32 3.235 paint =launch
   hull 0 .44 0 .675 .025 3.2 paint2 =launch
   ${sandoloTrim}
   hull 0 .455 -.2 .52 .012 2.2 pine #8a6a48 =octagon @1
   ${each([.085,.258,.431],x=>`box ${x} .467 -.3 .083 .003 1.48 pine ${x===.258?'#ad8256':'#b48a60'} | @2`)}
   box 0 .476 1.34 .52 .016 .051 walnut #694228 @2
   box 0 .477 1.92 .45 .013 .083 walnut #785533 @2
   hull 0 .474 2.31 .345 .012 .285 pine #996f48 =octagon @2
   rod 0 .536 2.58 .033 .071 .033 brass @2
   strut -.094 .589 2.58 .094 .589 2.58 .022 brass @3
   strut .066 .49 2.36 .028 .515 2.58 .013 cotton #e0c78d @3
   ${each(Array.from({length:12},(_,i)=>i),i=>{
      const at=t=>[.093*Math.cos(t*Math.PI/6),.501+.002*t,2.237+.139*Math.sin(t*Math.PI/6)].map(v=>v.toFixed(4)).join(' ')
      return `strut ${at(i)} ${at(i+1)} .014 cotton #d8bd8b @3`
   })}
   box 0 .826 .56 .5 .022 .136 pine #a47c50 @1
   box 0 .824 .425 .493 .019 .006 walnut #593923 @2
   rod .368 .848 .56 .012 .003 .012 brass | @3
   box .37 .64 .56 .024 .174 .105 pine #7d5630 | @1
   box 0 .52 .56 .44 .035 .076 pine #865b35 @2
   box 0 .47 -.7 .56 .02 .1 pine #a47c50 @1
   hull 0 .455 -2.4 .4 .015 .62 pine #a47c50 =octagon @1
   hull .607 .748 -1.75 .035 .305 .072 walnut #5a3420 =cab-glass @1
   arm .615 1.02 -1.75 .624 1.17 -1.67 .021 walnut #70492c @2
   arm .615 1.02 -1.75 .62 1.12 -1.83 .021 walnut #70492c @2
   arm -.35 .52 1.6 -.3 .5 -2.0 .022 pine #b98c55 @2
   strut -.565 .478 -3.1 .565 .478 -3.1 .033 walnut #64381b @1
   hull 0 .482 -2.99 .50 .018 .155 walnut #86502c =octagon @1
   box 0 .508 -2.97 .14 .011 .061 brass #a2763e @2
   rod .062 .551 -2.97 .021 .038 .021 brass | @2
   strut -.154 .586 -2.97 .154 .586 -2.97 .022 brass @2
   strut -.44 .49 -2.91 -.5 .49 -2.48 .025 walnut #845235 | @2
   box .25 .28 -3.224 .21 .025 .012 paint2 | @3
   rod .34 .507 -3.03 .014 .008 .014 stainless-steel | @3
   ${each([0,1],i=>`strut -.107 ${.537+i*.023} -3 .107 ${.557+i*.023} -2.945 .012 cotton #ecdbac @3`)}
   strut .082 .523 -2.974 .456 .476 -2.746 .012 cotton #ecdbac @3`},
 // What people push and pull on the pavement. The origin is where company.js puts it:
 // below its middle, and below the hips of whoever sits in a wheelchair. hold: where
 // the wrists of the left and the right hand are. pull: the middle of a handle that
 // hangs from the right hand, however high that is: everything turns about the wheels.
 {id:42,name:'pram',label:'Pram',long:.93,wide:.6,high:1.05,base:.54,front:.32,axles:[[.32,0,0,0,.11],[-.22,0,0,0,.15]],tyre:.3,tread:.045,rim:'cast',plan:'cart',cloth:'cotton',
  source:'Bugaboo Fox 5: 93 x 60 x 105 cm, wheels of 22 and 30 cm (bugaboo.com). Wheelbase follows from length and wheels',
  colours:'23262b 23262b 4a4d50 1c2c44 6e6a4a 8a8478 7a3038',hold:[[-.2,1.03,-.528],[.2,1.03,-.528]],
  body:`arm .235 1.0 -.44 .235 .13 .31 .012 aluminium #3a3d41 |
   arm .235 .16 -.21 .235 .66 -.14 .011 aluminium #3a3d41 | @1
   arm -.235 1.02 -.46 .235 1.02 -.46 .017 rubber #17181a
   arm -.24 .15 -.22 .24 .15 -.22 .009 aluminium #3a3d41 @2
   hull 0 .68 .05 .17 .115 .37 paint =launch
   hull 0 .79 .05 .176 .02 .376 cotton #17181b =launch @1
   box 0 .795 -.03 .13 .016 .24 cotton #d8d2c4 @2
   ball 0 .79 .26 .173 .2 .17 paint
   ball 0 .785 .235 .15 .17 .16 cotton #101113 @2
   box 0 .3 .02 .17 .055 .19 cotton #1d1e21 @1
   arm .235 .5 .0 .17 .62 .05 .01 aluminium #3a3d41 | @2`},
 {id:43,name:'wheelchair',label:'Wheelchair',long:1.05,wide:.64,high:.94,base:.45,front:.36,axles:[[.36,0,0,0,.09,'cast',.21],[-.09,0,0,0,.3]],tyre:.6,tread:.034,rim:'spokes',plan:'cart',cloth:'steel-painted',
  source:'Manual wheelchair, Action 3 NG: 962 to 1185 mm long, 570 to 710 mm wide, 795 to 1510 mm high, seat at 345 to 550 mm (its user manual). Rear wheels of 24 inches and the wheelbase are assumed',
  colours:'1c2c44 17181b 7a2430 8a8e92 2e5a4a',seat:.5,step:.13,rims:[.32,.3,-.09,.27],
  body:`box 0 .47 .14 .21 .018 .21 cotton #17181b
   box 0 .7 -.1 .2 .2 .012 cotton #17181b t-7
   arm .22 .93 -.14 .22 .47 -.08 .012 paint |
   arm .22 .92 -.13 .22 .91 -.25 .015 rubber #17181a | @1
   arm .22 .47 -.08 .22 .47 .33 .013 paint |
   arm .22 .47 .33 .19 .15 .5 .012 paint |
   arm .22 .47 -.08 .22 .22 -.08 .012 paint | @1
   arm .22 .2 -.1 .22 .2 .34 .011 paint | @1
   arm .22 .2 .34 .21 .1 .36 .011 paint | @1
   box .1 .115 .57 .075 .007 .08 plastic-matte #17181b |
   box .235 .7 .1 .024 .015 .15 plastic-matte #17181b | @1
   box .238 .58 .06 .006 .1 .17 plastic-matte #22252a | @1
   bar .3 .3 -.09 .27 .009 .27 aluminium #c9ccd0 o.95 | @2`},
 {id:44,name:'suitcase',label:'Suitcase',long:.63,wide:.45,high:.92,front:-.09,axles:[[-.09,0,0,0,.035,'cast',.15]],tyre:.07,tread:.03,plan:'cart',cloth:'plastic-gloss',
  source:'Cabin luggage as large as many airlines let it be: 56 x 45 x 25 cm with its wheels and handles (iata.org). As long and as high as follows from a slant of 42 degrees',
  colours:'17181b 23262b 8a8e92 1c2c44 7a2430 c9b48a 3f6a5a d8d8d2',pull:[0,.815,.585],
  body:`hull 0 .295 -.01 .18 .245 .11 paint =block t42
   hull 0 .295 -.01 .184 .008 .114 rubber #17181a =block t42 @2
   arm .06 .41 .22 .06 .81 .58 .006 aluminium | @1
   arm -.07 .815 .585 .07 .815 .585 .014 rubber #17181a`},
 {id:45,name:'rollator',label:'Rollator',long:.65,wide:.6,high:.92,base:.45,front:.23,axles:[[.23,0,0,0,.1],[-.22,0,0,0,.1]],tyre:.2,tread:.036,rim:'cast',plan:'cart',cloth:'steel-painted',
  source:'Topro Troja 2G: 650 x 600 mm, handles 780 to 1000 mm high, seat at 620 mm, wheels of 200 mm (its user manual). Wheelbase follows from length and wheels',
  colours:'7a2430 1c2c44 8a8e92 23262b',hold:[[-.25,.92,-.28],[.25,.92,-.28]],
  body:`arm .25 .9 -.2 .25 .12 .22 .014 paint |
   arm .25 .62 -.05 .25 .12 -.21 .013 paint |
   arm .25 .91 -.3 .25 .91 -.16 .018 rubber #17181a |
   arm -.25 .7 -.1 .25 .7 -.1 .011 paint @1
   box 0 .6 .02 .19 .014 .1 cotton #17181b @1
   box 0 .42 .1 .17 .1 .1 cotton #22252a
   arm .25 .86 -.17 .25 .8 -.27 .005 steel-painted #17181a | @3
   arm -.25 .2 .18 .25 .2 .18 .009 paint @2`},
]
// The measures of a row and its parts, ready to be set anywhere. Level 0 is for
// a body of a few pixels, 4 for one that fills the picture.
export const vehicles=[]
export function asVehicle(r){
 const model=r.like&&(rows.find(b=>b.name===r.like)??vehicles.find(b=>b?.name===r.like))
 return Object.freeze({...model,...(model&&{axles:undefined,extra:undefined,dress:undefined}),...r,model,wheel:r.tyre&&{...tyreOf(r.tyre),...(r.tread&&{w:r.tread})}})
}
for(const r of [...rows,...moreRows])vehicles[r.id]=asVehicle(r)
export const vehicleId=name=>vehicles.findIndex(r=>r?.name===name)
// The contact patch and the model share an axle. Steering, twin tyres,
// open wheels and single-track vehicles all use the same dimensions here.
export function tyrePatch(r,axle){
 const [z,steer,twin,,,,apart,broad=r.wheel.w]=axle
 const single=r.plan==='cycle',half=broad/2*(twin?2.1:1)
 const arch=r.arch!==false&&r.bare!==true&&!(z>r.bare)&&r.plan!=='hitch'&&!single&&r.plan!=='tram'&&r.plan!=='cart'&&(r.plan!=='truck'||steer)
 return {half,arch,out:single?0:apart??r.wide/2-half-(arch?-.014:r.plan==='tram'?.12:r.plan==='cart'?0:.02)}
}
// The same solids in another size, somewhere else, or turned round with two
// numbers below zero. What lay on a slope lies on it still.
function placed(parts,[a,b,c]=[1,1,1],[x,y,z]=[0,0,0]){
 return parts.map(p=>{
   const C=cos(p.turn),S=sin(p.turn),co=cos(p.tilt),si=sin(p.tilt),{shape}=p
   // How long its own axes get. A bar still leads from one end to the other, a
   // board still lies on what it lay on.
   const across=hypot(a*C,c*S),high=hypot(a*si*S,b*co,c*si*C),long=hypot(a*co*S,b*si,c*co*C),q={...p,u:p.u*a+x,y:p.y*b+y,v:p.v*c+z}
   if(isBar(p))return {...q,...pulled(p,[a,b,c]),w:p.w*across,l:p.l*(shape==='beam'?long:1)}
   const [w,h,l]=shape==='bar'||shape==='limb-u'?[high,across,long]:shape==='log'||shape==='limb-v'?[across,long,high]:[across,high,long]
   const n=[co*S/a,-si/b,co*C/c],flat=hypot(n[0],n[2])
   return {...q,turn:flat<1e-6?p.turn:atan2(n[0],n[2]),tilt:-atan2(n[1],flat),w:p.w*w,h:p.h*h,l:p.l*l}
 })
}
const put=(A,x,y,z,t,w,h,l,angle=0,k=0,hue=0,code=0)=>A.push([x,y,z,t,w,h,l,cos(angle),sin(angle),k,hue,code,0,0,0,1])
// The plates of a country: half their width and height, the colour in front and
// behind, and of the letters. text: how a number is put together, A for a letter
// and 0 for a digit. No number is anybody's: each holds a letter that its country
// does not give out, and those of Japan a digit in place of the kana.
export const plates={
 us:{half:[.1524,.0762],small:[.089,.051],front:0xf2f1ea,rear:0xf2f1ea,ink:0x1c2f6b,text:'XAA 0000',never:'IOQ'},
 fr:{half:[.26,.055],small:[.105,.065],front:0xf4f4f0,rear:0xf4f4f0,ink:0x111111,band:0x1f3f9b,text:'XA 000 AA',never:'IOU'},
 it:{half:[.26,.055],small:[.09,.09],front:0xf4f4f0,rear:0xf4f4f0,ink:0x111111,band:0x1f3f9b,text:'XA 000 AA',never:'IOQU'},
 uk:{half:[.26,.0555],small:[.114,.089],front:0xf4f4f0,rear:0xf2c21a,ink:0x111111,text:'XA00 AAA',never:'IQ'},
 jp:{half:[.165,.0825],small:[.115,.0625],front:0xf2f3ee,rear:0xf2f3ee,ink:0x14532d,text:'0 00 00',never:''},
}
export function plateText(country,seed,plate=plates[country]??plates.us){
 const {text,never}=plate
 let k=seed*971.137%1
 const pick=list=>{k=(k*9301+.49297)%1;return list[min(list.length-1,k*list.length|0)]}
 return text.replace(/[XA0]/g,c=>pick(c==='0'?'0123456789':c==='X'?never:'ABCDEFGHJKLMNPRSTVWXYZ'))
}
// What a lamp looks like while it is off, and the colour of its light.
const [gloss,chrome]=['plastic-gloss','chrome'].map(substanceId)
const off={head:[chrome,0xdfe4e8],tail:[gloss,0x7a0b0f],stop:[gloss,0x8c0f12],turn:[gloss,0xb5651d],back:[chrome,0xdfe4e8],beacon:[gloss,0x2a55c8],beacon2:[gloss,0x2a55c8],inside:[gloss,0xe9e7de]}
const flash={us:[1,3],jp:[1,1]},hues=[0xe9e7de,0xa31218,0xc97a16,0x2a55c8]
// How high the underside of a block or a hull is over a place, or no matter how
// high if it is not there.
const cutsOf=new Map(hulls.map(h=>[h.id,h.cuts]))
function underside([x,y,z,type,w,h,l,C,S,,,code],u,v){
 if(type!==7&&type!==25)return Infinity
 const du=u-x,dv=v-z,U=abs(du*C-dv*S)/w,V=(du*S+dv*C)/l
 let low=-1,high=1
 if(U>1||abs(V)>1)return Infinity
 if(type===25)for(const [a,b,c,k] of cutsOf.get(code)){
   const room=k-abs(a)*U-c*V
   if(b>1e-6)high=min(high,room/b);else if(b<-1e-6)low=max(low,room/b);else if(room<0)return Infinity
 }
 return low>high?Infinity:y+low*h
}
// How far ahead one reaches at a height, or infinitely far back if it is not there.
function front([x,y,z,type,w,h,l,C,,,,code],u,Y){
 const U=abs(u-x)/w,H=(Y-y)/h
 if(type!==7&&type!==25||abs(C)<.9||U>1||abs(H)>1)return -Infinity
 let low=-1,high=1
 if(type===25)for(const [a,b,c,k] of cutsOf.get(code)){
   const room=k-abs(a)*U-b*H
   if(c>1e-6)high=min(high,room/c);else if(c<-1e-6)low=max(low,room/c);else if(room<0)return -Infinity
 }
 return low>high?-Infinity:z+l*max(C*low,C*high)
}
// The parts of a drawing as setVehicle() reads them. Neighbours stay together, so that
// the hierarchy can halve the list.
export function packed(list,axles){
 const sort=part=>{
   if(part.length<3)return part
   const at=(q,i)=>q.q[i]+(q.axle<0?0:axles[q.axle].at[i])
   const span=[0,1,2].map(i=>max(...part.map(q=>at(q,i)))-min(...part.map(q=>at(q,i)))),axis=span.indexOf(max(...span))
   part.sort((a,b)=>at(a,axis)-at(b,axis))
   const mid=part.length>>1
   return [...sort(part.slice(0,mid)),...sort(part.slice(mid))]
 }
 const parts=sort(list)
 return {n:parts.length,q:Float32Array.from(parts.flatMap(p=>p.q)),
   // Which way what is long lies, 0 up and 2 along, for a cycle that leans.
   rod:Int8Array.from(parts,({q})=>q[3]===22||q[3]===24?q[11]&3:q[3]===7&&q[5]>3*max(q[4],q[6])?0:q[3]===7&&q[6]>3*max(q[4],q[5])?2:-1),
   level:Int8Array.from(parts,p=>p.level),job:Uint8Array.from(parts,p=>p.job),axle:Int8Array.from(parts,p=>p.axle),side:Int8Array.from(parts,p=>p.side),section:Uint8Array.from(parts,p=>p.section),
   counts:[0,1,2,3,4].map(l=>parts.filter(p=>drawnAt(p,l)).length)}
}
const templates=new Map()
// hand: -1 where people drive on the right, 1 where they drive on the left.
export function templateOf(id,country='us',hand=-1,make=true){
 const key=id+country+hand
 let t=templates.get(key)
 if(t||!make)return t
 const r=vehicles[id],m=r.model,said=words[country]??words.us,plate=r.tag?.[country]??plates[country]??plates.us,lights=/^(refuse|tow)-truck$/.test(r.name)?[2,2]:flash[country]??[3,3]
 const say=text=>text.replace(/\{(\w+)\}/g,(all,w)=>said[w]??all)
 const list=[],axles=[],body=[],signs=[]
 let helm=null
 const take=(solids,{axle=-1,section=0}={})=>{
   for(const p of solids){
     const extra={level:p.level,job:job[p.role]??0,axle,section,side:p.u<0?-1:p.u>0?1:0},A=[]
     if(p.hand&&!r.right&&hand>0){p.u=-p.u;p.turn=-p.turn;extra.side=-extra.side}
     // One behind faces back.
     if(p.role==='plate'&&p.v<0&&abs(p.turn)<.1)p.turn=PI
     if(p.role==='plate'){[p.w,p.h]=r.plan==='cycle'?plate.small:plate.half;p.type=7;p.shape='box';p.id=substanceId('enamel');p.colour=p.v>0?plate.front:plate.rear;extra.job=0;if(p.v<0&&cos(p.turn)>.5)p.turn+=PI;signs.push({...p,section})}
     else if(p.role==='pane')p.id=substanceId('glass-tinted')
     else if(p.role?.startsWith('paint'))p.id=substanceId(p.role==='paint3'?'felt':r.cloth??'car-paint')
     else if(p.role==='helm'){p.id=substanceId('plastic-matte');p.colour=0x0c0d0f;helm={u:p.u,y:p.y,v:p.v,r:p.w,tilt:p.tilt}}
     else if(p.role){
       [p.id,p.colour]=off[p.role]
       if(p.role.startsWith('beacon'))p.colour=hues[lights[+(p.role==='beacon2')]]
       if(p.shape==='led'){p.type=7;p.shape='box'}
     }
     // A word on a side runs along it.
     if(p.shape==='word'&&p.turn)setPart(A,put,{...p,u:0,v:0},{x:p.u,y:0,z:p.v,yaw:p.turn},{},[])
     else setPart(A,put,p,{x:0,y:0,z:0,yaw:0},{},[])
     for(const q of A)list.push({q,...extra})
     // A dark frame around the plate: a white one on white paint is lost.
     if(p.role==='plate'){
       A.length=0
       setPart(A,put,{...p,role:null,w:p.w+.008,h:p.h+.008,l:p.l*.7,id:substanceId('plastic-matte'),colour:0x0c0d0f},{x:0,y:0,z:0,yaw:0},{},[])
       for(const q of A)list.push({q,...extra,level:max(2,p.level),job:0})
     }
   }
 }
 // A row like another one is that one in its own size.
 const grow=r.by??(m?[r.wide/m.wide,r.high/m.high,r.long/m.long]:[1,1,1])
  // A row of another time brings its own drawing, and the legs of a horse hang on bones.
  for(const {text,by=[1,1,1],at=r.at??[0,0,0],r:round,steer=0,rise=0,section=0,move,bone,...joint} of [...((m??r).draw??plans[r.plan])(m??r),...(r.blocks??[])]){
    const solids=placed(solidsOf(say(text),roles),by.map((v,i)=>v*grow[i]),at.map((v,i)=>v*grow[i]))
    if(move){
      // A bar that turns out of the level is drawn as one along v: only that can lean.
      for(const p of solids){
        p.u-=at[0];p.y-=at[1];p.v-=at[2]
        if(move!=='turn'&&(p.shape==='bar'||p.shape==='limb-u')){p.shape=p.shape==='bar'?'log':'limb-v';p.turn+=PI/2}
      }
      const on=axles.find(o=>o.name&&o.name===joint.on)
      axles.push({rest:0,phase:0,...joint,at,step:at.map((v,i)=>v-(on?.at[i]??0)),r:Infinity,steer:0,rise:0,section,move,on})
      take(solids,{axle:axles.length-1,section})
    }else if(round||steer||rise||bone!==undefined){
      for(const p of solids){if(bone===undefined)p.u-=at[0];p.y-=at[1];p.v-=at[2]}
      axles.push({at,r:round??Infinity,steer,rise,section,...(bone!==undefined&&{bone,r:1})})
     take(solids,{axle:axles.length-1,section})
   }else{take(solids,{section});if(!section)body.push(...solids)}
 }
 for(const text of [r.extra,r.dress?.[country]??r.dress?.us])if(text)take(solidsOf(say(text),roles,body))
 // Wheels: the arch in the body, the tyre and its rim. A cycle has one on each
 // axle, everything else two, or four of them close together.
 const {r:R0,rim}=r.wheel??{},single=r.plan==='cycle',wide=r.wide/2
 for(const axle of !r.wheel?[]:r.axles??[[r.front,1],[r.front-r.base,0]]){
   // The arch lies in the skirt of the body. Behind the cab of a lorry there is
   // none, and a streetcar keeps its wheels to itself.
   const [z,steer,,section=0,own,rimOf=r.rim,apart]=axle,R=own??R0,{half,arch,out}=tyrePatch(r,axle)
   if(arch)for(const s of [-1,1])take(solidsOf(`hull ${s*(wide-.053)} ${(2*R+.235)/2} ${z} .054 ${(2*R-.165)/2} ${R+.045+.02*R} plastic-matte #050506 =arch @1`),{section})
   for(const s of single||apart===0?[1]:[-1,1]){
     axles.push({at:[single?0:s*out,R,z],steer,rise:0,r:R,section,...(r.retracts&&{folds:true})})
     const parts=solidsOf(rims[rimOf].replaceAll('{r}',rim.toFixed(3)).replaceAll('{s}',((rim-.12)/2).toFixed(3)),roles)
     for(const p of parts){
       if(r.hide)p.level=max(p.level,r.hide)
       p.u*=s*half;p.y*=R;p.v*=R
       if(p.type===7){p.w*=half;p.h*=R;p.l*=R}else{p.w*=R;p.h*=half;p.l*=R}
     }
     take(parts,{axle:axles.length-1,section})
   }
 }
 // The chain, on the wheel behind that is there by now: two dark runs from the middle
 // distance, and near by plates that go along them.
 if(r.ride?.chain){
   const drive=driveOf(r.ride,axles.at(-1)),{loop,side,plates}=drive,P=[0,0,0,0],dark='steel-painted #2b2a28'
   const text=[['a','down'],['b','up']].map(([from,way])=>{
     const w=loop[from],m=loop[way],h=w.at[0]+w.r*m[0],v=w.at[1]+w.r*m[1]
     return `beam ${side} ${h} ${v} ${side} ${h-m[1]*loop.run} ${v+m[0]*loop.run} .0035 ${dark} d.0015 @3`
   }).join('\n')
   take(solidsOf(`${text}
     bar ${side} ${loop.b.at[0]} ${loop.b.at[1]} ${loop.b.r} .003 ${loop.b.r} ${dark} @3`))
   axles.push({at:[side,0,0],r:Infinity,steer:0,rise:0,section:0,drive})
   for(let i=0;i<plates;i++){
     const n=list.length,s=i*loop.length/plates;onLoop(loop,s,P)
     take(solidsOf(`box 0 ${P[0]} ${P[1]} .0035 .0042 .0135 stainless-steel #8d8a84 @4`),{axle:axles.length-1})
     // Where along the loop it is: nothing else in a drawing has a use for this number.
     for(const p of list.slice(n))p.q[12]=s
   }
 }
 if(r.pull){
   const [[z,,,,R]]=r.axles
   axles.push({at:[0,R,z],bone:0,r:1,steer:0,rise:0,section:0})
   for(const p of list)if(p.axle<0){p.axle=axles.length-1;p.q[1]-=R;p.q[2]-=z}
 }
 // The wheels of a cycle lean with it, and only what lies along v can do that.
 if(single)for(const {q} of list)if(q[3]===22&&(q[11]&3)===1){q[11]++;[q[7],q[8]]=[-q[8],q[7]]}
 // Whoever is on it sits where the drawing of this size has the seats.
 const [a,b,c]=!m||r.crew!==m.crew?[1,1,1]:grow,mirror=hand>0&&!r.right&&/car|truck|bus/.test(r.plan)?-1:1
 const crew=(r.crew??[]).map(([act,u,y,v,turn=0])=>({act:act.replace('*',''),maybe:act.endsWith('*'),u:mirror*u*a,y:y*b,v:v*c,turn:turn*PI/180}))
 // What is over their heads: nobody sits higher than that lets them.
 // What is behind them, a headrest or the wall of a cab, keeps them from leaning back.
 for(const c of crew){
   // A pole in front of a standing place, at the width of a shoulder.
   // Read it directly from the drawing so the hand follows any resize.
   if(c.act==='ride'&&!c.turn){
     let best=.15
     for(const {q} of list){
       if(q[3]!==22||(q[11]&3)||q[15]<.9999||q[4]>.035||q[1]-q[5]>c.y+1||q[1]+q[5]<c.y+1.72)continue
       const u=q[0]-c.u,v=q[2]-c.v,d=hypot(abs(u)-.32,v-.29)
       if(d<best){best=d;c.post=[u,v]}
     }
   }
   const all=r.plan==='cycle'||r.plan==='boat'&&!/ride|steer/.test(c.act)?[]:list.filter(p=>p.job!==3)
   // The helmsman stands ahead of the saloon and leans into the wheel.
   const above=c.act==='steer'?[0,.16]:c.act==='ride'?[-.1,.1]:[-.3,-.1]
   c.roof=min(Infinity,...all.flatMap(({q})=>[-.09,.09].flatMap(u=>above.map(v=>underside(q,c.u+u,c.v+(c.turn?-v:v))))).filter(y=>y>c.y+.7))
   c.wall=c.turn?-Infinity:max(-Infinity,...all.flatMap(({q})=>[-.05,.05].flatMap(u=>[.7,.78,.86].map(y=>front(q,c.u+u,min(c.y+y,c.roof-.03))))).filter(v=>v<c.v-.1))
 }
 t={row:r,flaked:r.plan==='car'||r.plan==='cycle',crew,ride:r.ride,hand,axles,hinges:r.hinges??[],lights,helm,...packed(list,axles),signs,country,plate,written:new Map(),bones:r.standing?.(r),coat:r.coat}
 templates.set(key,t)
 return t
}
// The letters on its plates, as one more list of parts. They last while somebody
// is near enough to read them.
export function lettersOf(t,seed){
 let list=t.written.get(seed)
 if(list)return list
 const A=[],sections=[],text=plateText(t.country,seed,t.plate)
 for(const p of t.signs){
   const n=A.length,narrow=p.w<.2&&p.h>.045
   setPart(A,put,{...p,type:7,shape:'word',text,w:p.w*(narrow?.86:.8),h:p.h*.62,l:.002,id:substanceId('paint'),colour:t.plate.ink,
     u:p.u+sin(p.turn)*cos(p.tilt)*(p.l+.001),y:p.y-sin(p.tilt)*(p.l+.001),v:p.v+cos(p.turn)*cos(p.tilt)*(p.l+.001)},{x:0,y:0,z:0,yaw:0},{},[])
   for(let i=n;i<A.length;i++)sections.push(p.section)
 }
 const n=A.length,none=new Uint8Array(n)
 list={...t,n,q:Float32Array.from(A.flat()),level:none,job:none,side:none,axle:new Int8Array(n).fill(-1),rod:new Int8Array(n).fill(-1),section:Uint8Array.from(sections)}
 if(t.written.size>24)t.written.delete(t.written.keys().next().value)
 t.written.set(seed,list)
 return list
}
const link=[0,0,0,0]
const clear=296-200,tinted=200+substanceId('glass-tinted'),solid=200+substanceId('car-paint'),flaked=200+substanceId('metallic-paint')
// White and the loud colours of taxis are solid paints. Silver, the greys, blues
// and dark colours of a street have flakes in them. k: a colour as paintTone() writes it.
export function hasFlakes(k){
 const r=(k-1>>16)&255,g=(k-1>>8)&255,b=(k-1)&255,most=max(r,g,b),spread=most-min(r,g,b)
 return k>=1&&!(most>198&&spread<26)&&!(most>150&&spread>80&&b<most)
}
// How far it is to the side of a vehicle that is nearest. (x, z) is the way to its
// middle, c and d are the cosine and sine of where it points.
export const nearSide=({wide,long},x,z,c,d)=>hypot(max(0,abs(x*c-z*d)-wide/2),max(0,abs(x*d+z*c)-long/2))
// How much of it is worth drawing, from how many pixels a metre takes there.
export const levelOf=m=>m<8?0:m<35?1:m<90?2:m<200?3:4
// Is a part there at this level? Small lamps that are off are not seen from afar.
// The same as drawnAt() of parts.js for a number.
const shown=(own,level)=>own<0?level<-own:own<=level
const litNow=(role,side,state)=>role===4?state.night||state.running:role===5||role===11?state.night:role===6?state.brake:role===7?state.turn!==0&&state.turn===side:
 role===8?state.back:role===9?state.beacon&1:role===12?state.beacon&2:false
// What hangs on a joint. `move` says which way that goes: turn, about what stands
// upright (a rotor, a jib), pitch, about what lies across (a boom, a ladder), roll,
// about what lies along (a drum, a propeller), slide, ahead, and lift, up. crank, rod
// and cross go with the wheels of a locomotive: a rod between its wheels, the one to
// its piston and what slides there. Its angle is state.moves[name], or how it rests.
// One joint can hang on another.
const J=new Float64Array(7)
function aimed(X,Y,Z,long){
 // A solid turns and leans, but it does not roll. One whose own axis across stays
 // level is exact, and of a round one only counts where its length points.
 if(abs(X[1])<1e-6){J[3]=X[0];J[4]=-X[2];J[5]=-Z[1];J[6]=Y[1];return}
 const L=long===0?Y:Z,flat=hypot(L[0],L[2])
 if(flat>1e-6){J[3]=L[2]/flat;J[4]=L[0]/flat}
 if(long===0){J[5]=flat;J[6]=L[1]}else{J[5]=-L[1];J[6]=flat}
}
function jointed(o,state,long){
 for(;o;o=o.on){
   const a=o.wheel?(state.drawn??state.way)/o.wheel+o.phase:state.moves?.[o.name]??o.rest,c=cos(a),s=sin(a)
   const [u,h,v,C,S,sa,ca]=J,{move}=o
   if(move==='turn'){
     J[0]=u*c+v*s;J[2]=v*c-u*s
     J[3]=C*c-S*s;J[4]=S*c+C*s
   }else if(move==='slide')J[2]+=a
   else if(move==='lift')J[1]+=a
   else if(move==='pitch'||move==='roll'){
     const by=move==='pitch'?([x,y,z])=>[x,y*c-z*s,y*s+z*c]:([x,y,z])=>[x*c+y*s,y*c-x*s,z]
     ;[J[0],J[1],J[2]]=by([u,h,v])
     aimed(by([C,0,-S]),by([sa*S,ca,sa*C]),by([ca*S,-sa,ca*C]),long)
   }else{
     const H=-o.crank*c,V=-o.crank*s,rise=(o.up??0)-H,far=sqrt(o.long*o.long-rise*rise)
     if(move==='crank'){J[1]+=H;J[2]+=V}
     else if(move==='cross')J[2]+=V+far
     else{
       const f=far/o.long,g=rise/o.long
       J[1]=H+h*f+v*g;J[2]=V+v*f-h*g
       J[5]=sa*f-ca*g;J[6]=ca*f+sa*g
     }
   }
   for(let i=0;i<3;i++)J[i]+=o.step[i]
 }
}
// How the joints of a kind stand after so many seconds, if nobody says more.
export function movesOf({turning},time,seed=0){
 if(!turning)return null
 const moves={}
 for(const name in turning){
   const v=turning[name]
   moves[name]=typeof v==='number'?v*time+seed*6.28:v[0]*sin(v[1]*time+seed*6.28)
 }
 return moves
}
// Writes the parts of one vehicle into `out` from the solid number `at`, and
// returns the number behind them. state: paint, paint2, way (metres that the wheels
// in front have rolled), drawn (those behind),
// steer (radians), bones (of a dog, dogs.js, or of what is pulled: they take the place
// of axles), night, brake, turn (-1, 0, 1), back, beacon (0 to 3: which of
// the two), folds (how far the sections behind have turned), lean (to the right,
// radians), saddle (metres higher than drawn), climb (how far its front points up) and
// nods (how far each section behind a hinge does so more), moves (how its joints stand;
// gear null: its wheels are drawn in), dive and heel (how its body stands on its springs,
// front up and leaning to the right, sway.js), shutter (seconds, for what spins). `note` hears of every part where it is in the drawing,
// and which one it is if it does not just stand upright on the body.
export function setVehicle(out,at,t,level,frame,state,note,only=-1){
 const {x,y=0,z,c,d,vx=0,vz=0}=frame,{q,n,hinges}=t,{folds,lean=0,saddle=0,climb=0,nods}=state,B=state.bones??t.bones,cl=cos(lean),sl=sin(lean),cc=cos(climb),sc=sin(climb),sprung=bodyFrames(t.row,state,frame)
 for(let i=only<0?0:only,end=only<0?n:only+1;i<end;i++){
   if(!shown(t.level[i],level))continue
   const j=16*i,role=t.job[i],lit=role>3&&litNow(role,t.side[i],state)
   if(level<2&&role>5&&role<9&&!lit)continue
   const w=t.axle[i]
   let goX=vx,goZ=vz
   let u=q[j],h=q[j+1],v=q[j+2],C=q[j+7],S=q[j+8],sa=q[j+14],ca=q[j+15],type=q[j+3]
   note?.(at,u,h,v,w>=0||S!==0||C<0||t.section[i]>0||lean!==0||climb!==0?i+1:0)
   if(w>=0&&(t.axles[w].move||t.axles[w].folds)&&state.moves?.gear===null&&(t.axles[w].folds||t.axles[w].name==='gear'))continue
   if(w>=0&&t.axles[w].drive){
     const {loop,per,side}=t.axles[w].drive
     onLoop(loop,q[j+12]+(state.drawn??state.way)*per,link)
     u=side;h=link[0];v=link[1];sa=-link[2];ca=link[3]
   }else if(w>=0&&t.axles[w].move){
     J[0]=u;J[1]=h;J[2]=v;J[3]=C;J[4]=S;J[5]=sa;J[6]=ca
     jointed(t.axles[w],state,t.rod[i])
     ;[u,h,v,C,S,sa,ca]=J
     // Blades smear in a picture, each along its own way. One word of speed knows no
     // circle, so in a long exposure it goes only as far as that is nearly straight.
     const o=t.axles[w],spin=o.move==='turn'?t.row.turning?.[o.name]:0
     if(spin>0){
       const by=min(spin,.9/(state.shutter||.02)),U=by*(v-o.at[2]),V=-by*(u-o.at[0])
       goX+=U*c+V*d;goZ+=V*c-U*d
     }
   }else if(w>=0){
     const o=t.axles[w],e=o.bone===undefined?-1:5*o.bone,a=e<0?(o.steer?state.way:state.drawn??state.way)/o.r:B[e+2],cr=cos(a),sr=sin(a),b=e<0?state.steer*o.steer:B[e+3],cs=cos(b),ss=sin(b)
     const H=h*cr-v*sr,V=h*sr+v*cr
     // Spokes turn with the way, and round parts look the same at any angle.
     if(e>=0||type===7&&o.r<9){const r=C<0?-sr:sr,s=sa*cr+ca*r;ca=ca*cr-sa*r;sa=s}
     if(e<0){h=o.at[1]+H+o.rise*saddle;v=o.at[2]+V*cs-u*ss;u=o.at[0]+u*cs+V*ss}
     else{h=B[e]+H;v=B[e+1]+V*cs-u*ss;u=B[e+4]+u*cs+V*ss}
     const s=S*cs+C*ss;C=C*cs-S*ss;S=s
   }
   for(let f=t.section[i];f>0;f--){
     const a=folds?.[f-1]??0,cf=cos(a),sf=sin(a),b=nods?.[f-1]
     let dv=v-hinges[f-1]
     if(b){
       const cb=cos(b),sb=sin(b),V=dv*cb-h*sb,n=sb*C,m=sqrt(1-n*n),s=sa*m-ca*n
       h=h*cb+dv*sb;dv=V;ca=ca*m+sa*n;sa=s
     }
     v=hinges[f-1]+dv*cf-u*sf;u=u*cf+dv*sf
     const s=S*cf+C*sf;C=C*cf-S*sf;S=s
   }
   if(lean){const U=u*cl+h*sl;h=h*cl-u*sl;u=U}
   const k=16*at++
   out[k]=x+u*c+v*d;out[k+1]=y+h;out[k+2]=z-u*d+v*c
   let tone=q[j+9],theme=q[j+10]
   out[k+4]=q[j+4];out[k+5]=q[j+5];out[k+6]=q[j+6]
   out[k+7]=C*c-S*d;out[k+8]=S*c+C*d
   if(role===1)tone=state.paint
   else if(role===2)tone=state.paint2
   else if(role===14)tone=state.paint3??t.coat
   else if(role===3){if(level>2){theme=clear;tone=.34}else{theme=tinted;tone=.5}}
   else if(lit){type=13;theme=role===5||role===6?1:role===7?2:role===9?t.lights[0]:role===12?t.lights[1]:role===4&&!(t.row.plan==='cycle'&&t.row.top)?state.night?t.hand>0?5:4:6:0;tone=role===4?state.warm??.3:.5}
   if(theme===solid&&t.flaked&&hasFlakes(tone))theme=flaked
   out[k+3]=type;out[k+9]=tone;out[k+10]=theme;out[k+11]=q[j+11];out[k+12]=goX;out[k+13]=goZ;out[k+14]=sa;out[k+15]=ca
   if(lean&&t.rod[i]>=0&&t.rod[i]!==1)tip(out,k,cl,sl,c,d,t.rod[i])
   if(climb)pitched(out,k,cc,sc,x,y,z,c,d)
   // The wheels stay on the road, a ladder or a drum goes with the body.
   if(sprung&&(w<0||t.axles[w].move))onSprings(out,k,sprung[t.section[i]])
 }
 return at
}
export const paintTone=(c,cloth='car-paint')=>finishTone(c,substanceId(cloth))
