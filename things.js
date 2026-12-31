// What stands in the street, from the map's own list of things.
//
// One table: a row per kind of thing. A row is data, no code:
//   high    its height in metres. A mapped height scales the whole thing.
//   face    where it looks if the map does not say: 'road' the nearest street,
//           'along' its long side lies along that street, 'over' the way of the
//           street leads through it, 'wall' away from the nearest wall.
//   road    true: it may stand on a carriageway, like a gate, a row of bicycles
//           or a monument on its island, but in no lane. Everything else goes to
//           the kerb.
//   fit     true: a mapped width and length stretch it to its outline.
//   repeat  [step, places in each, most]: copies side by side, by mapped number.
//   across  how wide it is: on a carriageway as many as close it, side by side.
//   seats   where one can sit on it: [u, height, v, where one looks in degrees].
//   stands  where people stand at it: [u, v, turn, what they do there].
//   parts   its solids, one on a line, in the words of dist/parts.js.
// The name of a row is the kind on the map, or kind.is, or either of them with
// /country. The most special row wins. A new thing is a new row. What stands in
// rooms and what a hand can place has its rows in dist/wares.js, with the words
// that only they need. It is one table.
import {canvas} from './awning.js?v=a24778a34563'
import {wares} from './wares.js?v=a24778a34563'
import {fittings} from './fittings.js?v=a24778a34563'
import {household} from './household.js?v=a24778a34563'
import {bygoneRows,thingIn,lightOf,stallLight} from './bygone-things.js?v=a24778a34563'
import {wallAhead,indoorsAt} from './fabric.js?v=a24778a34563'
import {stalls,setPosts} from './markets.js?v=a24778a34563'
import {terraces} from './terraces.js?v=a24778a34563'
import {drawnAt,finish,solidsOf,setPart} from './parts.js?v=a24778a34563'
import {cultureAt,keepsLeft} from './cultures.js?v=a24778a34563'
import {substanceId} from './substance.js?v=a24778a34563'
import {lotSeed,placeSeed,perWorld} from './architecture.js?v=a24778a34563'
import {settlement} from './land-cover.js?v=a24778a34563'
import {heightAt} from './ground.js?v=a24778a34563'
import {inside,zone} from './mapdata.js?v=a24778a34563'
import {coversPoint} from './famous.js?v=a24778a34563'
import {rng} from './world.js?v=a24778a34563'
import {formNamed} from './named-forms.js?v=a24778a34563'
import {around} from './cells.js?v=a24778a34563'
import {standsAt,onCarriageway,carriageways} from './pavement.js?v=a24778a34563'
import {waterWords} from './waters.js?v=a24778a34563'
import {openFront,doorIn,outOf} from './premises.js?v=a24778a34563'
import {lanesOf} from './lanes.js?v=a24778a34563'
import {mouthAt,stretchOf,painted} from './platforms.js?v=a24778a34563'
const {abs,min,max,sin,cos,hypot,atan2,floor,round,ceil,PI}=Math
const RAD=PI/180

export const kinds={
 lamp:{high:8,face:'road',parts:`
   rod 0 .3 0 .11 .3 .11 galvanized-steel @1
   rod 0 3.95 0 .075 3.95 .075 galvanized-steel >.45
   box 0 7.93 .72 .03 .03 .74 galvanized-steel
   box 0 7.93 1.62 .13 .05 .3 galvanized-steel @1
   street 0 7.86 1.62 .1 .02 .25 -`},
 'lamp.lantern':{high:4.1,face:'road',parts:`
   rod 0 .32 0 .13 .32 .13 cast-iron #20261f >.35
   rod 0 1.75 0 .05 1.75 .05 cast-iron #20261f >.3
   bar 0 3.02 0 .022 .3 .022 cast-iron #20261f @2
   rod 0 3.5 0 .1 .05 .1 cast-iron #20261f >-.6 @1
   street 0 3.74 0 .13 .19 .13 -
   rod 0 4 0 .2 .09 .2 cast-iron #20261f >.75`},
 'lamp.lantern/it':{high:3.4,face:'road',parts:`
   rod 0 .25 0 .11 .25 .11 cast-iron #2c3330 >.3
   rod 0 1.4 0 .045 1.4 .045 cast-iron #2c3330 >.25
   rod 0 2.84 0 .07 .05 .07 cast-iron #2c3330 >-.7 @1
   street 0 3.04 0 .11 .15 .11 -
   rod 0 3.26 0 .15 .07 .15 cast-iron #2c3330 >.7`},
 'lamp.wall':{high:4.2,face:'wall',parts:`
   box 0 3.6 .3 .02 .02 .3 cast-iron #20261f
   street 0 3.72 .6 .11 .16 .11 -
   rod 0 3.93 .6 .16 .06 .16 cast-iron #20261f >.7`},
 bench:{high:.86,face:'road',fit:true,seats:[[-.54,.462,-.06,0],[0,.462,-.06,0],[.54,.462,-.06,0]],parts:`
   box 0 .44 .05 .86 .022 .07 ?oak $8a6a48
   box 0 .44 -.12 .86 .022 .07 ?oak $8a6a48
   box 0 .44 .21 .86 .022 .07 ?oak $8a6a48 @1
   box 0 .74 -.25 .86 .12 .018 ?oak $8a6a48 t-10
   box -.7 .22 .02 .025 .22 .22 cast-iron #1f2422
   box .7 .22 .02 .025 .22 .22 cast-iron #1f2422
   box -.7 .64 -.25 .022 .22 .02 cast-iron #1f2422 t-10 @1
   box .7 .64 -.25 .022 .22 .02 cast-iron #1f2422 t-10 @1`},
 'bench.plain':{high:.46,face:'road',fit:true,seats:[[-.55,.46,.03,0],[0,.46,.03,0],[.55,.46,.03,0]],parts:`
   box 0 .42 0 .9 .04 .24 ?limestone $b0a797
   box -.6 .19 0 .1 .19 .19 ?limestone $b0a797
   box .6 .19 0 .1 .19 .19 ?limestone $b0a797`},
 bin:{high:1,face:'road',parts:`
   rod 0 .46 0 .24 .46 .24 ?steel-painted $2f3a36 >-.08
   rod 0 .95 0 .27 .035 .27 ?steel-painted $2f3a36 o.6
   rod 0 .03 0 .2 .03 .2 rubber @2`},
 'bin/fr':{high:1.05,face:'road',parts:`
   rod 0 .52 -.2 .025 .52 .025 steel-painted #7d8a80
   rod 0 .94 .02 .23 .025 .23 steel-painted #7d8a80 o.86
   rod 0 .56 .02 .19 .34 .19 plastic-gloss #a9b8a4 >-.12`},
 'bin/it':{high:1.05,face:'wall',parts:`
   box 0 .62 0 .19 .3 .15 steel-painted $3b5a49
   box 0 .95 0 .21 .03 .17 steel-painted $3b5a49
   rod 0 .18 0 .03 .18 .03 cast-iron`},
 bollard:{high:.95,road:true,face:'along',parts:`
   rod 0 .45 0 .075 .45 .075 ?steel-painted $33383a
   ball 0 .9 0 .078 .05 .078 ?steel-painted $33383a
   rod 0 .74 0 .079 .035 .079 plastic-gloss #dadad4 @2`},
 'bollard/fr':{high:1.1,face:'along',parts:`
   rod 0 .52 0 .038 .52 .038 ?steel-painted $4c443c
   ball 0 1.07 0 .052 .052 .052 ?steel-painted $4c443c
   rod 0 .05 0 .062 .05 .062 ?steel-painted $4c443c @2`},
 'bollard/uk':{high:1,face:'along',parts:`
   rod 0 .42 0 .1 .42 .1 ?cast-iron $1d1f20 >.25
   rod 0 .88 0 .09 .05 .09 ?cast-iron $1d1f20 >-.2
   ball 0 .95 0 .085 .06 .085 ?cast-iron $1d1f20
   rod 0 .7 0 .086 .03 .086 plastic-gloss #e4e4de @2`},
 'bollard.stone':{high:.75,face:'along',parts:`
   rod 0 .33 0 .19 .33 .19 ?limestone $b9b1a2 >.25
   ball 0 .66 0 .145 .09 .145 ?limestone $b9b1a2`},
 hydrant:{high:.8,face:'road',parts:`
   rod 0 .3 0 .1 .3 .1 cast-iron $a9281e
   rod 0 .03 0 .16 .03 .16 cast-iron $a9281e @1
   ball 0 .62 0 .115 .12 .115 cast-iron $a9281e
   bar 0 .47 0 .055 .19 .055 cast-iron $a9281e @1
   log 0 .45 .12 .07 .06 .07 cast-iron $a9281e @1
   rod 0 .76 0 .03 .035 .03 cast-iron #6d6d68 @2`},
 'hydrant/us':{high:.85,face:'road',parts:`
   rod 0 .3 0 .11 .3 .11 cast-iron $232424
   rod 0 .04 0 .17 .03 .17 cast-iron $232424 @1
   ball 0 .66 0 .125 .13 .125 aluminium #b9bab6
   bar 0 .5 0 .06 .2 .06 aluminium #b9bab6 @1
   log 0 .46 .13 .08 .07 .08 aluminium #b9bab6 @1
   rod 0 .81 0 .035 .04 .035 aluminium #b9bab6 @2`},
 'hydrant/fr':{high:1,face:'road',parts:`
   box 0 .5 0 .13 .5 .13 steel-painted $b3261c
   box 0 1.02 0 .145 .03 .145 steel-painted $b3261c
   log 0 .56 .15 .05 .04 .05 brass @1`},
 'hydrant/it':{high:.62,face:'wall',parts:`
   rod 0 .24 0 .075 .24 .075 cast-iron $8f2a20
   ball 0 .5 0 .09 .1 .09 cast-iron $8f2a20
   bar 0 .38 0 .04 .13 .04 brass @1`},
 'hydrant.underground':{high:.05,face:'along',parts:`
   box 0 .012 0 .3 .012 .22 cast-iron
   box 0 .014 0 .24 .014 .16 cast-iron #6f6a4c @2`},
 'hydrant.wall':{high:.7,face:'wall',parts:`
   box 0 .5 .05 .2 .2 .05 steel-painted $a9281e`},
 postbox:{high:1.35,face:'road',parts:`
   rod 0 .42 0 .03 .42 .03 steel-painted #55585a
   box 0 1.08 0 .2 .27 .16 enamel $e8b80c
   box 0 1.37 .01 .21 .02 .18 enamel $e8b80c
   box 0 1.22 .165 .13 .012 .004 rubber @1`},
 'postbox/us':{high:1.27,face:'road',parts:`
   box -.2 .12 -.2 .035 .12 .035 enamel $1d3a75
   box .2 .12 -.2 .035 .12 .035 enamel $1d3a75
   box -.2 .12 .2 .035 .12 .035 enamel $1d3a75
   box .2 .12 .2 .035 .12 .035 enamel $1d3a75
   box 0 .6 0 .26 .38 .27 enamel $1d3a75
   bar 0 .98 0 .27 .26 .27 enamel $1d3a75
   box 0 1 .268 .17 .035 .01 enamel #12264f @1
   box 0 .7 .272 .12 .07 .004 paper @2`},
 'postbox/uk':{high:1.62,face:'road',parts:`
   rod 0 .11 0 .25 .11 .25 cast-iron #171717
   rod 0 .8 0 .23 .62 .23 enamel $b0120f
   rod 0 1.46 0 .27 .05 .27 enamel $b0120f
   rod 0 1.56 0 .25 .055 .25 enamel $b0120f >.55
   box 0 1.26 .222 .13 .022 .014 rubber @1
   box 0 1.02 .226 .09 .12 .008 enamel #e6e2d6 @2`},
 'postbox/jp':{high:1.36,face:'road',parts:`
   rod 0 .36 0 .06 .36 .06 enamel $c4221a
   box 0 1.02 0 .23 .32 .19 enamel $c4221a
   box 0 1.35 0 .24 .015 .21 enamel $c4221a
   box -.09 1.2 .192 .08 .014 .004 rubber @1
   box .1 1.2 .192 .08 .014 .004 rubber @1
   box 0 .92 .192 .15 .1 .003 enamel #e8e4da @2`},
 'postbox/it':{high:1.5,face:'wall',parts:`
   box 0 1.2 .1 .2 .3 .11 enamel $b8181a
   box 0 1.36 .212 .13 .012 .004 rubber @1`},
 bicycles:{high:.95,road:true,face:'along',repeat:[.85,2,12],parts:`
   log 0 .82 0 .025 .32 .025 stainless-steel
   rod 0 .41 -.32 .025 .41 .025 stainless-steel
   rod 0 .41 .32 .025 .41 .025 stainless-steel
   log .2 .34 -.52 .34 .016 .34 rubber r90 o.9 %.62
   log .2 .34 .5 .34 .016 .34 rubber r90 o.9 %.62
   log .2 .62 .02 .018 .48 .018 car-paint ~.5 t-9 @1 %.62
   log .2 .42 .2 .018 .34 .018 car-paint ~.5 t-24 @1 %.62
   rod .2 .6 -.2 .016 .3 .016 car-paint ~.5 @1 %.62
   box .2 .93 -.24 .07 .025 .13 leather-black @1 %.62
   bar .2 .98 .4 .012 .24 .012 aluminium @1 %.62`},
 bikeshare:{high:1.1,road:true,face:'along',repeat:[.72,1,20],parts:`
   box 0 .35 .55 .09 .35 .07 steel-painted #3c4a55
   box 0 .02 .3 .34 .02 .75 steel-painted #7c8084
   log 0 .33 -.72 .33 .018 .33 rubber r90 o.88 %.66
   log 0 .33 .3 .33 .018 .33 rubber r90 o.88 %.66
   log 0 .5 -.2 .035 .46 .035 car-paint $2b6fae t-14 %.66
   rod 0 .66 -.42 .02 .3 .02 car-paint $2b6fae @1 %.66
   box 0 .98 -.42 .08 .03 .14 leather-black @1 %.66
   bar 0 1.04 .22 .015 .27 .015 aluminium @1 %.66
   box 0 .87 .36 .15 .09 .11 plastic-matte #22262a @2 %.66`},
 busstop:{high:2.8,face:'road',stands:[[.75,-.3,5,'wait'],[1.45,-.22,-10,'wait'],[2.2,-.36,15,'wait'],[-.75,-.26,-5,'wait']],parts:`
   rod 0 1.35 0 .032 1.35 .032 steel-painted #55595c
   box 0 2.45 .03 .24 .3 .012 enamel $2c5fa3
   box 0 2.55 .044 .14 .1 .003 enamel #f2f2ec @1
   box 0 1.45 .04 .15 .24 .012 enamel #e9e9e2 @1`},
 'busstop/uk':{high:2.95,face:'road',stands:[[.75,-.3,60,'wait'],[1.45,-.3,75,'wait'],[2.15,-.3,55,'wait'],[2.9,-.3,65,'wait']],parts:`
   rod 0 1.45 0 .038 1.45 .038 steel-painted #3c3f41
   box 0 2.6 .04 .2 .24 .015 enamel #f3f2ec
   log 0 2.62 .058 .15 .004 .15 enamel #c3201b o.66
   box 0 2.62 .064 .18 .035 .004 enamel #c3201b @1
   box 0 1.4 .05 .17 .3 .014 enamel #ece9df @1`},
 'busstop/jp':{high:2.4,face:'road',stands:[[.8,-.24,8,'wait'],[1.5,-.24,-6,'wait'],[2.2,-.24,4,'wait'],[2.9,-.24,-8,'wait']],parts:`
   rod 0 .06 0 .24 .06 .24 concrete-cast
   rod 0 1.1 0 .025 1.1 .025 steel-painted #d8d8d2
   log 0 2.2 .02 .21 .012 .21 enamel $2f6bb0
   box 0 1.35 .03 .2 .36 .014 enamel #f1f0ea
   box 0 1.4 .046 .15 .22 .003 paper @2`},
 'busstop.shelter':{high:2.8,face:'road',fit:true,seats:[[-1,.485,-.4,0],[-.4,.485,-.4,0],[.2,.485,-.4,0]],stands:[[1.2,-.1,8,'wait'],[.75,.42,-25,'wait'],[-1.2,.45,20,'wait']],parts:`
   box 0 2.48 0 1.95 .05 .75 steel-painted #4a5053
   box 0 1.3 -.68 1.85 1 .012 glass-clear
   box -1.85 1.3 -.3 .012 1 .4 glass-clear @1
   box -1.87 1.22 -.68 .03 1.22 .03 steel-painted #4a5053
   box 1.87 1.22 -.68 .03 1.22 .03 steel-painted #4a5053
   box 0 1.22 -.68 .025 1.22 .025 steel-painted #4a5053 @1
   box 1.87 1.25 0 .08 .98 .62 steel-painted #4a5053
   glow 1.77 1.3 0 .02 .85 .54 - @1
   box -.4 .46 -.42 .9 .025 .17 ?oak @1
   box -.4 .22 -.42 .05 .22 .12 steel-painted #4a5053 @1
   rod -1.6 1.4 .62 .03 1.4 .03 steel-painted #55595c
   box -1.6 2.62 .66 .22 .16 .012 enamel $2c5fa3`},
 phone:{high:2.3,face:'road',parts:`
   box 0 2.24 0 .45 .06 .45 aluminium
   box 0 1.12 -.43 .43 1.06 .012 glass-clear
   box -.43 1.12 0 .012 1.06 .43 glass-clear
   box .43 1.12 0 .012 1.06 .43 glass-clear
   box 0 .05 0 .45 .05 .45 aluminium
   box -.43 1.12 -.43 .025 1.12 .025 aluminium
   box .43 1.12 -.43 .025 1.12 .025 aluminium
   box -.43 1.12 .43 .025 1.12 .025 aluminium
   box .43 1.12 .43 .025 1.12 .025 aluminium
   box 0 1.25 -.3 .16 .22 .08 plastic-gloss $3d7a55 @1`},
 'phone/it':{high:2.1,face:'wall',parts:`
   rod 0 1 -.12 .04 1 .04 steel-painted #a43026
   ball 0 1.72 .05 .36 .34 .3 plastic-gloss #c9c9c4
   box 0 1.36 .04 .13 .2 .08 plastic-gloss #a43026 @1`},
 'phone.K6':{high:2.44,face:'road',parts:`
   box 0 .06 0 .45 .06 .45 cast-iron #1c1c1c
   box 0 2.17 0 .45 .13 .45 cast-iron #a5150f
   ball 0 2.3 0 .43 .15 .43 cast-iron #a5150f
   box -.41 1.1 -.41 .04 1.02 .04 cast-iron #a5150f
   box .41 1.1 -.41 .04 1.02 .04 cast-iron #a5150f
   box -.41 1.1 .41 .04 1.02 .04 cast-iron #a5150f
   box .41 1.1 .41 .04 1.02 .04 cast-iron #a5150f
   box 0 1.15 .42 .36 .94 .006 glass-clear
   box -.42 1.15 0 .006 .94 .36 glass-clear
   box .42 1.15 0 .006 .94 .36 glass-clear
   box 0 1.1 -.42 .4 1 .02 cast-iron #a5150f
   box 0 .32 .42 .36 .13 .02 cast-iron #a5150f @1
   box -.24 1.25 .43 .012 .84 .012 cast-iron #a5150f @1
   box .24 1.25 .43 .012 .84 .012 cast-iron #a5150f @1
   box 0 .8 .43 .36 .012 .012 cast-iron #a5150f @1
   box 0 1.1 .43 .36 .012 .012 cast-iron #a5150f @1
   box 0 1.4 .43 .36 .012 .012 cast-iron #a5150f @1
   box 0 1.7 .43 .36 .012 .012 cast-iron #a5150f @1
   box .43 1.1 0 .012 .012 .36 cast-iron #a5150f @2
   box -.43 1.1 0 .012 .012 .36 cast-iron #a5150f @2
   box .43 1.55 0 .012 .012 .36 cast-iron #a5150f @2
   box -.43 1.55 0 .012 .012 .36 cast-iron #a5150f @2
   glow 0 2.17 .452 .32 .07 .006 -`},
 fountain:{high:1.3,road:true,face:'road',stands:[[.4,1.7,180,'look']],basin:[.42,.3,.32],parts:`
   rod 0 .55 0 .22 .5 .22 ?limestone >.3
   rod 0 1.02 0 .5 .06 .5 ?limestone >-.3
   ball 0 1.1 0 .1 .22 .1 glass-clear @1`},
 statue:{high:4.4,road:true,face:'road',stands:[[-.7,3.1,167,'look'],[.9,2.8,-162,'look']],parts:`
   box 0 .14 0 1 .14 1 granite-grey
   box 0 1.15 0 .66 .9 .66 ?granite-grey
   box 0 2.1 0 .75 .08 .75 granite-grey @1
   ball -.11 2.62 0 .1 .46 .12 bronze-old
   ball .13 2.62 .08 .1 .46 .12 bronze-old
   ball 0 3.02 -.02 .27 .5 .2 bronze-old
   ball 0 3.5 0 .25 .32 .17 bronze-old
   ball 0 4.04 .02 .12 .15 .13 bronze-old
   ball -.3 3.4 .05 .08 .33 .09 bronze-old @1
   ball .32 3.55 .2 .08 .3 .09 bronze-old t50 @1`},
 'artwork.equestrian_statue':{high:5.6,face:'road',parts:`
   box 0 .15 0 1.1 .15 1.9 granite-grey
   box 0 1.4 0 .72 1.1 1.5 ?granite-grey
   ball 0 3.75 -.05 .34 .42 .95 bronze-old
   ball 0 4.35 .95 .17 .5 .28 bronze-old t35
   ball 0 4.72 1.32 .13 .16 .34 bronze-old t25
   ball -.2 2.98 .6 .08 .55 .1 bronze-old
   ball .2 3.05 .72 .08 .5 .1 bronze-old t-30
   ball -.2 2.98 -.65 .1 .55 .12 bronze-old
   ball .2 2.98 -.6 .1 .55 .12 bronze-old
   ball 0 4.55 -.1 .24 .45 .18 bronze-old
   ball 0 5.12 -.08 .12 .15 .13 bronze-old`},
 'artwork.bust':{high:2.1,face:'road',parts:`
   box 0 .75 0 .26 .75 .26 ?granite-grey
   ball 0 1.64 0 .25 .16 .15 bronze-old
   ball 0 1.92 .02 .12 .16 .14 bronze-old`},
 artwork:{high:3,road:true,face:'road',parts:`
   box 0 .15 0 .75 .15 .75 concrete-polished
   box 0 1 0 .3 .75 .12 ?bronze-old r25
   box .16 2 .05 .34 .6 .12 ?bronze-old r65 t8
   log -.1 2.3 0 .55 .09 .55 ?bronze-old o.7 r20`},
 'artwork.installation':{high:2.8,face:'road',parts:`
   rod -.7 1.3 0 .05 1.3 .05 ?stainless-steel
   rod .1 1.1 .3 .05 1.1 .05 ?stainless-steel
   rod .7 1.25 -.2 .05 1.25 .05 ?stainless-steel
   ball -.7 2.6 0 .22 .22 .22 ?stainless-steel
   ball .1 2.2 .3 .17 .17 .17 ?stainless-steel
   ball .7 2.5 -.2 .2 .2 .2 ?stainless-steel`},
 memorial:{high:2.2,road:true,face:'road',fit:true,parts:`
   box 0 .1 0 .8 .1 .6 granite-grey
   box 0 1.05 0 .5 .85 .25 ?limestone
   box 0 1.98 0 .56 .08 .31 ?limestone
   box 0 1.2 .255 .32 .35 .01 bronze @1`},
 'memorial.war_memorial':{high:5,face:'road',fit:true,stands:[[.2,3.3,180,'look']],parts:`
   box 0 .15 0 1.7 .15 1.7 ?limestone
   box 0 .45 0 1.2 .15 1.2 ?limestone
   box 0 1.3 0 .7 .7 .7 ?limestone
   rod 0 3.4 0 .55 1.45 .55 ?limestone >.45
   box 0 1.35 .71 .4 .3 .01 bronze @1`},
 'memorial.obelisk':{high:9.2,road:true,face:'road',parts:`
   box 0 .2 0 1.1 .2 1.1 granite-grey
   box 0 .95 0 .72 .55 .72 ?granite-grey
   box 0 2.35 0 .47 .85 .47 ?granite-grey
   box 0 4.05 0 .43 .85 .43 ?granite-grey
   box 0 5.75 0 .39 .85 .39 ?granite-grey
   box 0 7.45 0 .35 .85 .35 ?granite-grey
   hull 0 8.75 0 .35 .45 .35 ?granite-grey =pyramid`},
 'memorial.column':{high:11,road:true,face:'road',parts:`
   box 0 .2 0 1.3 .2 1.3 granite-grey
   box 0 1.15 0 .8 .75 .8 ?limestone
   rod 0 5.1 0 .45 3.2 .45 ?limestone >.86
   box 0 8.45 0 .62 .15 .62 ?limestone
   ball -.09 9.02 0 .09 .43 .11 bronze-old
   ball .11 9.02 .06 .09 .43 .11 bronze-old
   ball 0 9.45 0 .24 .5 .18 bronze-old
   ball 0 9.95 0 .23 .3 .16 bronze-old
   ball 0 10.6 .02 .13 .17 .14 bronze-old`},
 'memorial.cross':{high:3.7,road:true,face:'road',parts:`
   box 0 .15 0 .95 .15 .95 ?granite-grey
   box 0 .45 0 .6 .15 .6 ?granite-grey
   box 0 2.15 0 .16 1.55 .16 ?limestone
   box 0 2.8 0 .66 .15 .15 ?limestone`},
 'memorial.stele':{high:2,face:'road',parts:`
   box 0 .1 0 .55 .1 .4 granite-grey
   box 0 1.05 0 .4 .9 .12 ?granite-grey`},
 subway:{high:2.9,face:'along',parts:`
   box 0 .008 0 .85 .008 1.75 granite-grey ~.1
   box 0 .014 1.5 .85 .012 .14 granite-grey ~.6
   box 0 .014 1.1 .85 .012 .14 granite-grey ~.45 @1
   box 0 .014 .7 .85 .012 .14 granite-grey ~.3 @1
   box -.95 .5 0 .08 .5 1.9 steel-painted $4a5053
   box .95 .5 0 .08 .5 1.9 steel-painted $4a5053
   box 0 .5 -1.85 .95 .5 .08 steel-painted $4a5053
   rod -.95 1.4 1.85 .04 1.4 .04 steel-painted $4a5053
   log -.95 2.6 1.85 .3 .04 .3 enamel $2456a4`},
 'subway/us':{high:2.55,face:'along',parts:`
   box 0 .008 0 .85 .008 1.9 granite-grey ~.1
   box 0 .014 1.6 .85 .012 .14 concrete-cast ~.6
   box 0 .014 1.2 .85 .012 .14 concrete-cast ~.45 @1
   box 0 .014 .8 .85 .012 .14 concrete-cast ~.3 @1
   box -.95 .12 0 .09 .12 2 concrete-cast
   box .95 .12 0 .09 .12 2 concrete-cast
   box 0 .12 -1.95 .95 .12 .09 concrete-cast
   box -.95 1.08 0 .025 .025 2 steel-painted $25503a
   box .95 1.08 0 .025 .025 2 steel-painted $25503a
   box 0 1.08 -1.95 .95 .025 .025 steel-painted $25503a
   box -.95 .66 0 .008 .4 2 steel-painted $25503a o0
   box .95 .66 0 .008 .4 2 steel-painted $25503a o0
   box 0 .66 -1.95 .95 .4 .008 steel-painted $25503a
   rod -.95 1.1 2 .05 1.1 .05 steel-painted $25503a
   rod .95 1.1 2 .05 1.1 .05 steel-painted $25503a
   ball -.95 2.36 2 .18 .18 .18 plastic-gloss #2f8f58
   ball .95 2.36 2 .18 .18 .18 plastic-gloss #2f8f58
   box 0 1.35 -1.95 .75 .2 .03 enamel #15181b
   box 0 1.35 -1.985 .6 .06 .006 enamel #f0f0ea @1`},
 'subway/fr':{high:3.7,face:'along',parts:`
   box 0 .008 0 1 .008 2.1 granite-grey ~.1
   box 0 .014 1.8 1 .012 .15 granite-grey ~.6
   box 0 .014 1.35 1 .012 .15 granite-grey ~.45 @1
   box 0 .014 .9 1 .012 .15 granite-grey ~.3 @1
   box -1.12 .5 0 .1 .5 2.2 limestone
   box 1.12 .5 0 .1 .5 2.2 limestone
   box 0 .5 -2.1 1.12 .5 .1 limestone
   rod -1.12 1.7 2.2 .05 1.7 .05 cast-iron #2d4a39
   rod 1.12 1.7 2.2 .05 1.7 .05 cast-iron #2d4a39 @1
   box 0 3.1 2.2 1.05 .2 .05 enamel #1d4a7a
   box 0 3.1 2.255 .8 .07 .005 enamel #f2efe2 @1
   glow -1.12 3.55 2.2 .13 .16 .13 -`},
 'subway/uk':{high:3.7,face:'along',parts:`
   box 0 .008 0 1 .008 2 granite-grey ~.1
   box 0 .014 1.7 1 .012 .15 granite-grey ~.6
   box -1.1 .5 0 .1 .5 2.1 limestone
   box 1.1 .5 0 .1 .5 2.1 limestone
   box 0 .5 -2 1.1 .5 .1 limestone
   rod -1.1 1.7 2.1 .05 1.7 .05 steel-painted #1c2f63
   log -1.1 3.3 2.1 .42 .03 .42 enamel #d6251f o.66
   box -1.1 3.3 2.1 .52 .1 .035 enamel #1c2f7e`},
 'subway/jp':{high:3,face:'along',parts:`
   box 0 .008 0 1.1 .008 2.2 granite-grey ~.1
   box -1.2 .55 0 .1 .55 2.3 granite-grey
   box 1.2 .55 0 .1 .55 2.3 granite-grey
   box 0 .55 -2.2 1.2 .55 .1 granite-grey
   box 0 2.85 0 1.35 .07 2.4 aluminium
   box -1.2 1.9 -2.1 .04 .9 .04 stainless-steel
   box 1.2 1.9 -2.1 .04 .9 .04 stainless-steel
   box -1.2 1.9 2.1 .04 .9 .04 stainless-steel
   box 1.2 1.9 2.1 .04 .9 .04 stainless-steel
   box -1.2 1.8 0 .01 .65 2 glass-clear
   box 1.2 1.8 0 .01 .65 2 glass-clear
   box 0 2.6 2.42 1.25 .2 .03 enamel #17479d
   box 0 2.6 2.455 .9 .08 .006 enamel #f4f4f0 @1`},
 kiosk:{high:2.9,face:'road',fit:true,stands:[[.1,1.75,180,'queue'],[.35,2.5,175,'queue'],[-1.1,1.6,170,'look']],parts:`
   box 0 .5 0 1.35 .5 1 ?steel-painted $37564a
   box 0 1.75 -.4 1.35 .8 .6 ?steel-painted $37564a
   box 0 2.65 0 1.6 .1 1.35 ?steel-painted $37564a
   box 0 1.06 .85 1.35 .04 .3 pine
   box 0 2.35 1.2 1.4 .02 .4 cotton #b9493a t18
   box -.7 1.7 .22 .5 .45 .02 paper ~.8 @1
   box .7 1.7 .22 .5 .45 .02 paper ~.3 @1
   glow 0 2.5 .5 1 .02 .06 - @1`},
 'kiosk/fr':{high:3.5,face:'road',stands:[[.2,1.75,180,'queue'],[-1.35,1.45,150,'look']],parts:`
   rod 0 1.2 -.2 1.25 1.2 1.05 steel-painted $2c4638
   rod 0 2.5 -.1 1.55 .12 1.35 steel-painted $2c4638 >-.05
   ball 0 2.62 -.1 1.2 .7 1.05 zinc
   rod 0 3.4 -.1 .06 .16 .06 zinc >.8
   box 0 1.05 .95 1.1 .04 .25 pine
   box 0 1.6 .84 .95 .5 .04 paper ~.7 @1
   glow 0 2.3 .85 .9 .02 .05 - @1`},
 column:{high:5.2,road:true,face:'road',parts:`
   rod 0 .25 0 .76 .25 .76 cast-iron $2c4a38
   rod 0 2.05 0 .66 1.55 .66 paper #cbb893
   box 0 2 .62 .4 .75 .05 paper #b5382c @1
   box .58 2.1 -.25 .05 .7 .38 paper #2f5f86 @1
   box -.55 1.9 -.3 .05 .75 .4 paper #d9a62e @1
   rod 0 3.72 0 .86 .12 .86 cast-iron $2c4a38
   ball 0 3.85 0 .7 .7 .7 cast-iron $2c4a38
   rod 0 4.75 0 .08 .35 .08 cast-iron $2c4a38 >.7`},
 poster:{high:2.6,face:'road',parts:`
   box 0 .3 0 .2 .3 .1 steel-painted #3f4649
   box 0 1.6 0 .66 1 .1 steel-painted #3f4649
   glow 0 1.6 .1 .57 .85 .006 -
   glow 0 1.6 -.1 .57 .85 .006 -`},
 billboard:{high:5,face:'road',fit:true,parts:`
   box -1.4 1.2 0 .08 1.2 .08 steel-painted #4a4d50
   box 1.4 1.2 0 .08 1.2 .08 steel-painted #4a4d50
   box 0 3.6 0 2 1.4 .1 steel-painted #4a4d50
   box 0 3.6 .11 1.9 1.3 .01 paper ~.7`},
 well:{high:1.05,face:'along',fit:true,parts:`
   rod 0 .08 0 .85 .08 .85 limestone >.06
   rod 0 .55 0 .52 .42 .52 limestone >-.14 o.74
   box 0 .95 0 .6 .07 .6 limestone @1
   rod 0 1.03 0 .42 .02 .42 cast-iron #4d5a50`},
 flagpole:{high:9,road:true,face:'road',flag:true,parts:`
   rod 0 4.5 0 .06 4.5 .06 aluminium >.5
   ball 0 9.02 0 .08 .08 .08 gold`},
 board:{high:2,face:'road',parts:`
   box -.5 .95 0 .03 .95 .03 steel-painted #3d4245
   box .5 .95 0 .03 .95 .03 steel-painted #3d4245
   box 0 1.4 0 .55 .48 .03 steel-painted #3d4245
   box 0 1.4 .034 .5 .43 .004 paper ~.8`},
 'board.guidepost':{high:2.7,face:'road',parts:`
   rod 0 1.35 0 .035 1.35 .035 ?steel-painted #3d4245
   box .42 2.5 0 .4 .07 .012 enamel #26496b r12
   box -.38 2.32 0 .36 .07 .012 enamel #26496b r-28
   box .3 2.14 0 .34 .07 .012 enamel #26496b r70 @1`},
 shrine:{high:2.6,face:'wall',parts:`
   box 0 2 .08 .32 .46 .1 ?limestone
   box 0 2.02 .19 .22 .33 .01 glass-clear @1
   box 0 1.5 .12 .38 .05 .15 ?limestone
   rod 0 2.58 .08 .36 .13 .14 ?limestone >.9
   glow 0 1.66 .26 .025 .04 .025 - @1`},
 tap:{high:1,face:'road',parts:`
   rod 0 .42 0 .12 .42 .12 ?cast-iron $31463b
   rod 0 .88 0 .2 .06 .2 ?cast-iron $31463b >-.25
   bar 0 .96 .06 .014 .06 .014 brass @1`},
 'tap/it':{high:1.05,face:'wall',parts:`
   rod 0 .5 0 .13 .5 .13 cast-iron $3b4a41
   ball 0 1 0 .14 .1 .14 cast-iron $3b4a41
   log 0 .66 .17 .016 .06 .016 brass @1
   rod 0 .05 .3 .16 .05 .16 cast-iron $3b4a41 o.8 @1`},
 gate:{high:1.3,road:true,across:1.1,face:'fence',fit:true,parts:`
   box -.55 .65 0 .05 .65 .05 ?steel-painted $2a2f31
   box .55 .65 0 .05 .65 .05 ?steel-painted $2a2f31
   box 0 1.15 0 .5 .02 .015 ?steel-painted $2a2f31
   box 0 .2 0 .5 .02 .015 ?steel-painted $2a2f31
   box -.3 .68 0 .012 .48 .012 ?steel-painted $2a2f31 @1
   box -.1 .68 0 .012 .48 .012 ?steel-painted $2a2f31 @1
   box .1 .68 0 .012 .48 .012 ?steel-painted $2a2f31 @1
   box .3 .68 0 .012 .48 .012 ?steel-painted $2a2f31 @1`},
 // The gate of a shrine: two posts, a tie beam through them, the tablet, and
 // two beams on top. A line on the map is as long as the upper one.
 torii:{high:3.3,road:true,face:'over',fit:true,parts:`
   rod -1.12 1.5 0 .14 1.5 .14 ?granite-grey $a6a49c >.12
   rod 1.12 1.5 0 .14 1.5 .14 ?granite-grey $a6a49c >.12
   rod -1.12 .09 0 .22 .09 .22 ?granite-grey $a6a49c @1
   rod 1.12 .09 0 .22 .09 .22 ?granite-grey $a6a49c @1
   box 0 2.42 0 1.45 .1 .07 ?granite-grey $a6a49c
   box 0 2.74 0 .13 .22 .05 ?granite-grey $a6a49c @1
   box 0 3.04 0 1.62 .08 .13 ?granite-grey $a6a49c
   box 0 3.2 0 1.8 .09 .18 ?granite-grey $a6a49c`},
 boom:{high:1,road:true,face:'over',parts:`
   box -1.9 .5 0 .16 .5 .16 steel-painted #d5b21f
   box -.1 .95 0 1.75 .045 .03 steel-painted #e8e6df
   box -.8 .95 0 .25 .047 .032 steel-painted #b5281f @1
   box .4 .95 0 .25 .047 .032 steel-painted #b5281f @1`},
 block:{high:.85,road:true,face:'along',fit:true,parts:`
   box 0 .4 0 .6 .4 .3 ?concrete-cast`},
 cabinet:{high:1.3,face:'wall',fit:true,parts:`
   box 0 .05 0 .47 .05 .22 concrete-cast
   box 0 .68 0 .45 .6 .2 ?steel-painted $6b776f
   box 0 1.3 0 .48 .025 .23 ?steel-painted $6b776f
   box 0 .68 .202 .006 .55 .003 rubber @2`},
 recycling:{high:1.6,face:'road',fit:true,parts:`
   box 0 .72 0 .75 .66 .6 plastic-matte $3f7a4c
   box 0 1.45 0 .72 .09 .57 plastic-matte #2b2f30
   log 0 1.15 .6 .14 .012 .14 rubber @1
   box 0 .7 .605 .3 .2 .004 paper @2`},
 clock:{high:4.3,face:'road',parts:`
   rod 0 .3 0 .14 .3 .14 cast-iron #20302a
   rod 0 1.8 0 .06 1.8 .06 cast-iron #20302a
   log 0 3.95 0 .42 .13 .42 cast-iron #20302a
   log 0 3.95 0 .37 .136 .37 enamel #f3efe2
   box 0 4.08 .14 .014 .13 .004 rubber @1
   box .08 3.95 .14 .09 .016 .004 rubber @1`},
 'clock.wall':{high:4.5,face:'wall',parts:`
   log 0 4 .1 .45 .1 .45 cast-iron #2b2b28
   log 0 4 .11 .4 .1 .4 enamel #f3efe2
   box 0 4.14 .215 .014 .14 .004 rubber @1
   box .09 4 .215 .1 .016 .004 rubber @1`},
 table:{high:.76,road:true,face:'along',seats:[[-.45,.462,.66,180],[.45,.462,.66,180],[-.45,.462,-.66,0],[.45,.462,-.66,0]],parts:`
   box 0 .73 0 .9 .025 .36 pine
   box 0 .44 .62 .9 .022 .13 pine
   box 0 .44 -.62 .9 .022 .13 pine
   box -.65 .36 0 .04 .36 .6 pine
   box .65 .36 0 .04 .36 .6 pine`},
 vending:{high:1.83,face:'wall',stands:[[.05,.95,180,'look']],parts:`
   box 0 .93 0 .5 .9 .34 enamel $d9dadb
   box 0 .06 0 .48 .06 .32 rubber
   glow 0 1.32 .345 .42 .4 .006 -
   box 0 .5 .345 .36 .1 .004 rubber @1
   box -.28 1.45 .352 .04 .1 .004 plastic-gloss #b5261d @2
   box -.14 1.45 .352 .04 .1 .004 plastic-gloss #2f7d46 @2
   box 0 1.45 .352 .04 .1 .004 plastic-gloss #d9a51f @2
   box .14 1.45 .352 .04 .1 .004 plastic-gloss #24518c @2
   box .28 1.45 .352 .04 .1 .004 plastic-gloss #70401f @2
   box -.28 1.14 .352 .04 .1 .004 plastic-gloss #24518c @2
   box -.14 1.14 .352 .04 .1 .004 plastic-gloss #d9a51f @2
   box 0 1.14 .352 .04 .1 .004 plastic-gloss #b5261d @2
   box .14 1.14 .352 .04 .1 .004 plastic-gloss #70401f @2
   box .28 1.14 .352 .04 .1 .004 plastic-gloss #2f7d46 @2`},
 charger:{high:1.5,face:'road',parts:`
   box 0 .75 0 .2 .75 .13 plastic-gloss $e4e6e6
   box 0 1.2 .132 .12 .12 .004 glass-tinted
   log 0 .8 .15 .05 .03 .05 rubber @1`},
 lifering:{high:1.6,face:'road',parts:`
   rod 0 .7 0 .04 .7 .04 steel-painted #e6e6e0
   log 0 1.2 .06 .36 .05 .36 plastic-gloss #e2571c o.62
   box 0 1.2 0 .4 .42 .03 steel-painted #e6e6e0 @1`},
 skip:{high:1.4,road:true,face:'along',parts:`
   box 0 .7 0 1.75 .55 .85 steel-painted $d6a51d
   box 0 1.26 0 1.85 .05 .92 steel-painted $d6a51d
   box 0 1.28 0 1.65 .05 .76 soil`},
 taxi:{high:2.6,face:'road',stands:[[.8,-.2,10,'wait'],[1.5,-.25,-5,'wait']],parts:`
   rod 0 1.2 0 .03 1.2 .03 steel-painted #54585b
   box 0 2.3 0 .26 .26 .03 enamel #24262b
   box 0 2.32 .034 .2 .07 .004 enamel #f0c21d`},
 lift:{high:3.1,face:'road',fit:true,parts:`
   box 0 .06 0 1 .06 1.1 concrete-cast
   box 0 3 0 1.05 .08 1.15 stainless-steel
   box -.97 1.5 -1.06 .05 1.45 .05 stainless-steel
   box .97 1.5 -1.06 .05 1.45 .05 stainless-steel
   box -.97 1.5 1.06 .05 1.45 .05 stainless-steel
   box .97 1.5 1.06 .05 1.45 .05 stainless-steel
   box -.98 1.5 0 .012 1.4 1 glass-clear
   box .98 1.5 0 .012 1.4 1 glass-clear
   box 0 1.5 -1.07 .92 1.4 .012 glass-clear
   box -.5 1.15 1.07 .44 1.05 .02 stainless-steel
   box .5 1.15 1.07 .44 1.05 .02 stainless-steel`},
 mast:{high:15,face:'road',parts:`
   rod 0 7.5 0 .16 7.5 .16 galvanized-steel >.55`},
 meter:{high:1.45,face:'road',parts:`
   rod 0 .5 0 .03 .5 .03 galvanized-steel
   box 0 1.2 0 .1 .2 .08 steel-painted $4a4f52
   ball 0 1.4 0 .1 .08 .08 glass-clear @1`},
 help:{high:1.5,face:'road',parts:`
   box 0 .75 0 .14 .75 .1 steel-painted $b3261c
   box 0 1.2 .102 .09 .13 .004 stainless-steel @1`},
 camera:{high:4.2,face:'road',parts:`
   rod 0 2.05 0 .05 2.05 .05 galvanized-steel
   box 0 4.05 .16 .02 .02 .16 galvanized-steel
   box 0 4 .38 .06 .06 .15 plastic-gloss #d9dad6
   log 0 4 .54 .04 .015 .04 rubber @2`},
 'camera.wall':{high:4,face:'wall',parts:`
   box 0 3.75 .12 .02 .02 .12 aluminium
   box 0 3.7 .28 .055 .055 .14 plastic-gloss #d9dad6
   log 0 3.7 .43 .04 .015 .04 rubber @2`},
 shelter:{high:2.7,face:'road',fit:true,stands:[[-.8,-.3,10,'wait'],[.7,.1,-15,'wait']],parts:`
   box 0 2.6 0 1.6 .07 1.1 steel-painted $4a5558
   box -1.5 1.28 -1 .05 1.28 .05 steel-painted $4a5558
   box 1.5 1.28 -1 .05 1.28 .05 steel-painted $4a5558
   box -1.5 1.28 1 .05 1.28 .05 steel-painted $4a5558
   box 1.5 1.28 1 .05 1.28 .05 steel-painted $4a5558`},
 seating:{high:.9,road:true,face:'along',repeat:[1.7,4,7],seats:[[.57,.47,0,-90],[-.57,.47,0,90]],parts:`
   rod 0 .73 0 .34 .015 .34 marble-white
   rod 0 .714 0 .342 .009 .342 brass @1
   rod 0 .36 0 .031 .36 .031 cast-iron
   rod 0 .034 0 .17 .034 .17 cast-iron >.53 @1
   rod 0 .68 0 .082 .035 .082 cast-iron >-.6 @2
   box .55 .45 0 .2 .02 .2 rattan #886643|c39767|806043 |
   box .739 .736 0 .015 .133 .187 rattan #835834|b38554|806043 |
   rod .55 .219 0 .068 .219 .068 oak @-1 |
   rod .739 .53 0 .015 .095 .015 oak @-1 |
   strut .356 .009 .19 .394 .443 .158 .016 oak #674124 @1 |
   strut .356 .009 -.19 .394 .443 -.158 .016 oak #674124 @1 |
   strut .739 .008 .186 .699 .454 .169 .016 oak #674124 @1 |
   strut .739 .008 -.186 .699 .454 -.169 .016 oak #674124 @1 |
   strut .699 .43 .177 .742 .87 .177 .014 oak #674124 @1 |
   strut .699 .43 -.177 .742 .87 -.177 .014 oak #674124 @1 |
   log .744 .873 0 .017 .188 .017 oak #674124 @1 |
   log .722 .6 0 .012 .187 .012 oak #674124 @2 |
   bar .55 .192 .178 .012 .16 .012 oak #674124 @2 |
   bar .55 .192 -.178 .012 .16 .012 oak #674124 @2 |
   rod .185 .753 .034 .074 .008 .074 porcelain #efe7d8 %.71 @2 |
   rod .185 .793 .034 .033 .035 .033 porcelain #f7f3ec >-.23 %.71 @2 |
   bar .185 .795 .072 .017 .006 .017 porcelain #f7f3ec o.61 %.71 @2 |
   rod .185 .827 .034 .036 .002 .036 porcelain #41251e %.71 @2 |
   rod -.041 .81 -.147 .035 .065 .035 porcelain #496054 %.4 @2
   rod -.041 .889 -.147 .017 .025 .017 porcelain #496054 %.4 @2`},
 signal:{high:3.6,face:'traffic',parts:`
   rod 0 1.75 0 .055 1.75 .055 steel-painted #2c2f31
   box 0 3.15 .1 .15 .46 .12 steel-painted #1b1d1f
   lights 0 3.15 .225 .12 .4 .012 -`},
 'signal/us':{high:4.6,face:'traffic',parts:`
   rod 0 2.3 0 .08 2.3 .08 steel-painted #55605a >.2
   rod 0 .25 0 .16 .25 .16 steel-painted #55605a >.3 @1
   box 0 3.6 .16 .17 .5 .13 steel-painted #c99a16
   lights 0 3.6 .295 .12 .4 .012 -`},
 'signal/uk':{high:3.7,face:'traffic',parts:`
   rod 0 1.75 0 .06 1.75 .06 steel-painted #1c1d1e
   box 0 3 .06 .24 .56 .012 steel-painted #1c1d1e
   box 0 3 .13 .15 .46 .08 steel-painted #1c1d1e
   lights 0 3 .215 .12 .4 .012 -`},
 'signal/jp':{high:5.6,face:'traffic',parts:`
   rod 0 2.8 0 .09 2.8 .09 galvanized-steel >.3
   bar -1.6 5.3 0 .035 1.6 .035 galvanized-steel
   box -2.7 5.3 .12 .6 .19 .1 steel-painted #d5d7d3
   lens -2.32 5.3 .225 .13 .13 .012 -
   box -2.7 5.3 .225 .13 .13 .012 rubber
   box -3.08 5.3 .225 .13 .13 .012 rubber`},
 stop:{high:2.5,face:'traffic',parts:`
   rod 0 1.1 0 .03 1.1 .03 galvanized-steel
   log 0 2.25 .03 .38 .01 .38 enamel #f0f0ea
   log 0 2.25 .036 .35 .01 .35 enamel #b3201a`},
 'stop/jp':{high:2.6,face:'traffic',parts:`
   rod 0 1.2 0 .03 1.2 .03 steel-painted #e2e2dc
   log 0 2.3 .03 .3 .01 .3 enamel #b3201a
   box 0 2.33 .042 .2 .045 .003 enamel #f0f0ea @1`},
 giveway:{high:2.5,face:'traffic',parts:`
   rod 0 1.1 0 .03 1.1 .03 galvanized-steel
   log 0 2.3 .03 .36 .01 .36 enamel #b3201a
   log 0 2.3 .036 .26 .01 .26 enamel #f0f0ea`},
 planter:{high:.9,road:true,face:'along',fit:true,parts:`
   box 0 .28 0 .6 .28 .6 ?concrete-cast
   box 0 .56 0 .54 .02 .54 soil
   ball 0 .68 0 .5 .22 .5 leaf`}
}
// What a mapped word calls the same thing.
const same={'artwork.statue':'statue','memorial.statue':'statue','artwork.fountain':'fountain','memorial.fountain':'fountain','artwork.obelisk':'memorial.obelisk',
 'artwork.column':'memorial.column','artwork.cross':'memorial.cross','memorial.equestrian_statue':'artwork.equestrian_statue','memorial.bust':'artwork.bust','artwork.war_memorial':'memorial.war_memorial',
 'memorial.stone':'memorial.stele','clock.wall_mounted':'clock.wall','clock.tower':'clock.wall','phone.K2':'phone.K6','lamp.wall_mounted':'lamp.wall',
 'hydrant.pillar':'hydrant','bicycles.building':'','bicycles.shed':''}
export const countries={us:/New York|Seattle|San Francisco|North America|United States/,uk:/London|British/,fr:/Paris|France/,jp:/Tokyo|Japan/,it:/Venice|Italy/}
export const countryOf=culture=>Object.keys(countries).find(k=>countries[k].test(culture.name))??''
// The flag of a pole: stripes from the staff or from the top, then a field.
const flags={us:{down:'b22234 ffffff b22234 ffffff b22234 ffffff b22234',field:'3c3b6e'},fr:{across:'0055a4 ffffff ef4135'},it:{across:'008c45 f4f5f0 cd212a'},
 uk:{down:'012169 012169 c8102e 012169 012169',staff:'c8102e'},jp:{down:'ffffff ffffff ffffff',disc:'bc002d'}}
const bySaid=[[/united states|\busa?\b/i,'us'],[/union jack|united kingdom/i,'uk'],[/ital/i,'it'],[/franc/i,'fr'],[/jap/i,'jp']]

Object.assign(kinds,wares,fittings,household)
// The things of the street that a hand can place as well, under numbers that
// links keep.
for(const [id,name,title,source] of [
 [301,'lamp','Street lamp'],[302,'lamp.lantern','Lantern on a post'],[303,'lamp.lantern/it','Venetian lantern'],[304,'bench','Park bench'],[305,'bench.plain','Plain bench'],
 [306,'bin','Litter bin'],[307,'bin/fr','Paris bin'],[308,'bollard','Bollard'],[309,'bollard/fr','Paris bollard'],[310,'bollard/uk','London bollard'],[311,'hydrant','Hydrant'],
 [312,'hydrant/us','American hydrant'],[313,'postbox','Letter box'],[314,'postbox/us','American mailbox'],[315,'postbox/uk','Pillar box'],[316,'postbox/jp','Japanese post box'],
 [317,'phone','Telephone'],[318,'phone.K6','Telephone kiosk','Historic England, kiosk K6: about 2.4 m high'],[319,'fountain','Fountain'],[320,'statue','Statue on a plinth'],[321,'artwork.equestrian_statue','Rider on a horse'],
 [322,'artwork.bust','Bust on a pillar'],[323,'kiosk','Kiosk'],[324,'kiosk/fr','Newspaper kiosk'],[325,'column','Advertising column'],[326,'well','Well head'],
 [327,'board','Notice board'],[328,'board.guidepost','Guidepost'],[329,'shrine','Street shrine'],[330,'tap','Drinking tap'],[331,'table','Picnic table'],
 [332,'vending','Vending machine'],[333,'charger','Charging post'],[334,'lifering','Life ring'],[335,'signal','Traffic light'],[336,'clock','Street clock'],
 [337,'planter','Planter'],[338,'meter','Parking meter']
])Object.assign(kinds[name],{id,title,group:'Street'},source&&{source,size:[0,kinds[name].high,0]})
// What stood there in another year (dist/bygone-things.js).
const bygone=bygoneRows(kinds)
export function parse(row){
 if(row.solids)return row
 row.solids=solidsOf(row.parts)
 if(row.burner)for(const q of row.solids)if(q.shape==='street')q.light=lightOf(row.burner)
 row.cost=[0,1,2].map(level=>row.solids.reduce((n,q)=>n+(drawnAt(q,level)?q.times:0),0))
 // Half its outline, and half of what is in the way of people.
 const half=list=>list.reduce(([u,v],q)=>[max(u,abs(q.u)+(q.shape==='bar'?q.h:q.w)),max(v,abs(q.v)+(q.shape==='log'?q.h:q.l))],[0,0])
 row.half=half(row.solids)
 row.foot=row.high>.3?half(row.solids.filter(q=>q.y-(q.shape==='bar'||q.shape==='log'?q.w:q.h)<1.9&&q.level<2)):null
 return row
}
// By what name a row is in the table.
let names
export const nameOf=row=>(names??=new Map(Object.entries(kinds).map(([name,row])=>[row,name]))).get(row)
export function rowOf(kind,f,country,year,place){
 const then=thingIn(kind,f,country,year,place)
 if(then===null)return null
 if(then!==undefined){kind=then;f=null}
 const is=f?.shelter&&kind==='busstop'?'shelter':f?.is??(kind==='artwork'||kind==='memorial'?formNamed(f?.name):undefined),special=is?same[kind+'.'+is]??kind+'.'+is:''
 for(const name of special?[special+'/'+country,special,kind+'/'+country,kind]:[kind+'/'+country,kind]){
   const row=kinds[name]??bygone[name]
   if(row)return parse(row)
 }
 return null
}

// Where the traffic is that a thing beside a street belongs to: the nearest
// carriageway, as its direction and the way there.
function nearest(roads,x,z,reach){
 let best=null
 for(const q of around(roads.cells,x,z,roads.size,ceil(reach/roads.size))){
   const dx=x-q.x,dz=z-q.z,v=min(q.l,max(0,dx*q.dx+dz*q.dz)),X=q.x+q.dx*v-x,Z=q.z+q.dz*v-z,d=hypot(X,Z)
   if(d-q.h<reach&&(!best||d-q.h<best.d-1e-9))best={d:d-q.h,away:d,q,X,Z,at:q.t.d+v}
 }
 return best
}
function backwall(map,x,z,reach){
 let best=null
 for(const e of around(map.cells,x,z,map.cell,ceil(reach/map.cell))){
   if(e.low>2.2||e.lot.f.open)continue
   // Behind a neighbour nothing hangs on a wall.
   for(const [a,b,low] of e.runs)if(low<=2.2){
     const v=min(b,max(a,(x-e.x)*e.dx+(z-e.z)*e.dz)),X=e.x+e.dx*v-x,Z=e.z+e.dz*v-z,d=hypot(X,Z)
     if(d<reach&&(!best||d<best.d))best={d,X,Z,e}
   }
 }
 return best
}

// Where every mapped thing stands and which way it looks. It does not depend
// on the camera, so it is worked out once for a map and a world. How high the
// floor lies there is a matter of the view that lays it: placeThings() asks.
export const settle=perWorld((g,world,map,ground,shops)=>{
 const {list,take,country,roads}=mapped(g,world,map,ground,shops)
 // The map says which places serve outside. The tables go before their front,
 // beside the way to the door.
 for(const q of shops?.list??[])if(q.facts.outside&&q.wall&&!q.level&&q.open>4.4)for(const [u,n] of terrace(q,q=>doorIn(openFront(q,g,world,map,country),world),shops.list)){
   const [x,z]=outOf(q,u,-1.75),w=TABLES*n/2
   if([-.8,0,.8].some(k=>onCarriageway(roads,...outOf(q,u+w*k,-2.85),.1))||g.water.some(([,p])=>inside(x+q.nx,z+q.nz,p)))continue
   take('seating',x,z,{to:q.yaw/RAD,n:4*n,canopy:canvas(q)},true)
 }
 // What stands on a roof that one can walk on, beside what the map has there.
 const aloft=list.filter(q=>q.f.over)
 for(const t of terraces(g,map))for(const {kind,x,z,yaw,r} of t.seats)if(!aloft.some(q=>hypot(q.x-x,q.z-z)<r+1.2)){
   take(kind,x,z,{to:yaw/RAD,over:t.y,...(kind==='lamp'&&{is:'lantern'})},true)
   aloft.push(list.at(-1))
 }
 for(const {kind,x,z,yaw,colour,name} of stalls(g,world,{map,shops,roads,country,list}))take(kind,x,z,{to:yaw/RAD,colour,...(name&&{name})},true)
 return list
})
// What stood there before anybody put a table out. Doors open where it leaves
// room for them.
export const mapped=perWorld((g,world,map,ground,shops)=>{
 const culture=cultureAt(g.lat,g.lon),country=countryOf(culture),then=[country,g.year,culture.name],{roads,routes=[]}=ground,left=keepsLeft(zone(g.lat,g.lon),culture),list=[],driven=drivenGround(g,routes,left)
 setPosts(g,map,roads)
 const take=(kind,x,z,f,assumed)=>{
   const q={kind,x,z,f,row:rowOf(kind,f,...then),seed:f.id??placeSeed(world,g,x,z,978),...(assumed&&{assumed})}
   list.push(q)
   // The sculptures of a famous building are drawn with it.
   if(/^(?:statue|memorial|artwork|mast)$/.test(kind)&&coversPoint(g,x,z))q.row=null
   // An obelisk that the map also has as a building is drawn as that.
   if(q.row===kinds['memorial.obelisk']&&map.lots.some(p=>p.needle&&hypot(p.X-x,p.Z-z)<6))q.row=null
   if(!q.row)return
   // Where a stair leads down to a station it stands around it (dist/platforms.js).
   const mouth=kind==='subway'?mouthAt(g,map,x,z):null
   if(mouth){
     Object.assign(q,{x:mouth.x,z:mouth.z,yaw:mouth.yaw,su:1,sv:stretchOf(q.row,mouth),copies:1,high:q.row.high,moved:true,mouth})
     return
   }
   const random=rng(lotSeed(q.seed,0,0,977))
   let yaw=f.to==null?null:f.to*RAD,road=nearest(roads,x,z,18)
   // To the side of the road where the drivers it is meant for can read it. The
   // map often has one for a whole junction, in its middle: then back to the
   // corner before it.
   const aside=(drive,far)=>{
     const r=road.q,along=(x-r.x)*r.dx+(z-r.z)*r.dz,back=sin(drive)*r.dx+cos(drive)*r.dz>0?-1:1
     q.moved=true
     for(const side of left?[-1,1]:[1,-1])for(let n=0;n<=18;n++){
       const at=along+back*n
       q.x=r.x+r.dx*at+side*cos(drive)*(r.h+far);q.z=r.z+r.dz*at-side*sin(drive)*(r.h+far)
       if(!onCarriageway(roads,q.x,q.z,.12))return true
     }
     q.row=null
   }
   const onward=road&&atan2(road.q.dx,road.q.dz)+(road.q.path.one<0?PI:0)
   // Straight to the kerb beside it.
   const across=()=>{
     const n=1-(road.q.h+.45)/road.away,X=x+road.X*n,Z=z+road.Z*n
     return !onCarriageway(roads,X,Z,.12)&&(q.moved=true,q.x=X,q.z=Z,true)
   }
   if(kind==='signal'||kind==='stop'||kind==='giveway'){
     // The map has them where the drivers stop, in the middle of the road.
     if(road&&road.away<road.q.h+.4){yaw??=onward;aside(yaw,.45)}
     if(yaw!==null)yaw+=PI
   }else if(road&&onCarriageway(roads,x,z)&&q.row.high>.3&&!kinds[kind].road&&f.l==null){
     if(road.away<.6*road.q.h||!across())aside(onward,.6)
     road=nearest(roads,q.x,q.z,18)
   }
   // Mapped a hand's breadth inside a wall: it hangs or leans on it.
   let wall=backwall(map,q.x,q.z,3)
   const inWall=wall&&f.over==null&&indoorsAt(map,q.x,q.z)
   if(inWall){
     if(wall.d>1.3){q.row=null;return}
     const sign=q.moved
     q.x+=wall.X+wall.e.nx*.16;q.z+=wall.Z+wall.e.nz*.16;q.moved=true
     // Neither the corner nor the wall has room for it. A lamp hangs there.
     if(onCarriageway(roads,q.x,q.z,-.25)){
       if(kind!=='lamp'||sign){q.row=null;return}
       q.row=rowOf(kind,{is:'wall'},...then)
     }
     wall=backwall(map,q.x,q.z,3)
   }
   if(kind==='camera'&&wall&&wall.d<2.2)q.row=rowOf(kind,{is:'wall'},...then)
   // Old towns and small streets have lanterns, avenues have masts.
   if(kind==='lamp'&&!f.is&&((country==='it'||country==='fr')&&!(road&&road.q.h>6&&road.d<4)||country==='uk'&&!(road&&road.q.h>7&&road.d<4)))
     q.row=rowOf(kind,{is:'lantern'},...then)
   if(kind==='bollard'&&country==='fr'&&!f.colour&&nearChain(g,x,z))q.row=rowOf(kind,{is:'stone'},...then)
   const {row}=q
   if(!row)return
   q.high=f.h&&row.high>.3?min(3*row.high,max(.4*row.high,f.h)):row.high
   const closed=row.across?onCarriageway(roads,x,z):null
   q.copies=closed?max(1,round(2*closed.h/row.across)):row.repeat?min(row.repeat[2],max(1,ceil((f.n??row.repeat[1]*4)/row.repeat[1]))):1
   q.su=q.sv=1
   const [u,v]=row.half,wide=max(u,q.copies*stepOf(row)/2)>=v
   if(yaw===null){
     const {face}=row,fenced=face==='fence'?fence(g,x,z,closed?closed.h+1:1.7):null
     if(fenced!==null)yaw=fenced
     else if(face==='wall'&&wall)yaw=atan2(-wall.X,-wall.Z)
     else if(road&&face==='along'&&wide)yaw=atan2(road.q.dx,road.q.dz)+(road.X*road.q.dz-road.Z*road.q.dx>0?-1:1)*PI/2
     else if(road&&(face==='along'||face==='over'||face==='fence'))yaw=atan2(road.q.dx,road.q.dz)
     else if(road&&road.away>.3)yaw=atan2(road.X,road.Z)
     else if(wall)yaw=atan2(-wall.X,-wall.Z)
     else yaw=floor(random()*4)*PI/2
   }
   // An outline or a line on the map: the long side of a bench, a shelter or a
   // row of bicycles lies along it. It looks the way that it would without one,
   // as far as that leaves a choice.
   if(f.along!=null){
     const lie=f.along*RAD+(wide?PI/2:0)
     yaw=cos(lie-yaw)<0?lie+PI:lie
   }
   if(row.fit&&f.l){
     const long=max(f.w??0,f.l),thin=min(f.w??0,f.l),[a,b]=wide?[long,thin]:[thin,long]
     if(a)q.su=min(4,max(.4,a/2/u))
     if(b)q.sv=min(4,max(.4,b/2/v))
   }
   q.yaw=yaw
   if(inWall)beforeWall(q,map,roads)
   else if(row.foot&&f.over==null&&!closed)besideLanes(q,g,map,roads,driven)
 }
 // The map does not say what stands on a roof and what below it. A closed house
 // has things only on its roof, and seats are where the garden is.
 const over=(kind,x,z)=>{const t=terraces(g,map).find(({b,on})=>x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]&&on(x,z));return t&&(!t.lot.f.open||/^(?:bench|table|artwork|planter|tap)$/.test(kind))?t.y:null}
 // The saints of a colonnade stand on it, a step behind its edge.
 const roofs=map.lots.filter(q=>q.base>2.2&&!q.f.open),aloft=(kind,x,z)=>{
   if(!/^(?:statue|artwork|memorial)$/.test(kind))return null
   const on=roofs.filter(q=>hypot(q.X-x,q.Z-z)<q.reach+1&&[[0,0],[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>inside(x+a,z+b,q.p)))
   return on.length?max(...on.map(q=>q.eave)):null
 }
 for(const kind in g.things)if(!['tree','crossing','entrance','tactile'].includes(kind))for(const [n,[x,z,f]] of g.things[kind].entries())if(kind!=='subway'||!shops?.down.has(n)){
   const top=over(kind,x,z)??aloft(kind,x,z)
   take(kind,x,z,top===null?f??{}:{...f,over:top})
 }
 for(const [x,z] of assumedLamps(g,roads,map,left))take('lamp',x,z,{},true)
 return {list,take,country,roads}
})
// Where somebody drives nothing stands, also if the map has it there. It is moved beside
// the lanes, where a wide street has room for it, or else over the kerb, and along the
// street until nothing else is there. Trams have their rails.
const WIDEST=1.42
function drivenGround(g,routes,left){
 const list=routes.flatMap(r=>r.tx.map(t=>({w:t.w??r.w,tx:[t],to:min(.56*(t.w??r.w),max(...lanesOf(r,left).map(abs))+WIDEST)})))
 for(const [kind,p,f] of g.rails??[])if(kind==='tram'&&!(f?.top>0)&&!f?.service)for(let i=2;i<p.length;i+=2){
   const x=p[i]-p[i-2],z=p[i+1]-p[i-1]
   list.push({w:WIDEST/.56,tx:[{x:p[i-2],z:p[i-1],l:hypot(x,z),a:atan2(x,z)}],to:WIDEST,rail:true})
 }
 return carriageways(list)
}
function besideLanes(q,g,map,roads,driven){
 const {row,su,sv,copies}=q,w=row.foot[0]*su+stepOf(row)*(copies-1)/2,l=row.foot[1]*sv,c=cos(q.yaw),d=sin(q.yaw)
 let most=.02,own=null
 for(const {x,z,dx,dz,h,l:far,path} of around(driven.cells,q.x,q.z,driven.size,ceil(hypot(w,l)/driven.size))){
   // Half of what it takes across the street, and along it.
   const at=(q.x-x)*dz-(q.z-z)*dx,along=(q.x-x)*dx+(q.z-z)*dz,deep=w*abs(c*dz+d*dx)+l*abs(d*dz-c*dx),long=w*abs(c*dx-d*dz)+l*abs(d*dx+c*dz),into=path.to+deep-abs(at)
   if(along>-long&&along<far+long&&into>most){most=into;own={x,z,dx,dz,h,at,along,deep,long,...path}}
 }
 if(!own)return
 const {x,z,dx,dz,h,at,along,deep,long,to,rail}=own,m=at<0?-1:1
 const beside=!rail&&abs(at)<h&&h-to>2*deep+.1,far=beside?h-.05-deep:h+.15+deep,others=Object.values(g.things).flat().filter(p=>hypot(p[0]-q.x,p[1]-q.z)<long+22&&hypot(p[0]-q.x,p[1]-q.z)>.01)
 for(const more of [.2,-Infinity])for(let n=0;n<=36;n++){
   const v=along+(n%2?1:-1)*ceil(n/2),X=x+dx*v+m*far*dz,Z=z+dz*v-m*far*dx
   if([-1,-.5,0,.5,1].some(i=>[-1,1].some(j=>{
     const px=X+dx*long*i+m*dz*deep*j,pz=Z+dz*long*i-m*dx*deep*j,on=onCarriageway(roads,px,pz,beside?-.02:.05)
     return on&&!(beside&&abs(on.dx*dx+on.dz*dz)>.9)||indoorsAt(map,px,pz)||g.water.some(([,p])=>inside(px,pz,p))
   }))||others.some(p=>abs((p[0]-X)*dx+(p[1]-Z)*dz)<long+more&&abs((p[0]-X)*dz-(p[1]-Z)*dx)<deep+more))continue
   q.x=X;q.z=Z;q.moved=true
   return
 }
 q.row=null
}
// What the map has in a wall stands before it with all of its depth, unless a
// street is there.
function beforeWall(q,map,roads){
 const {row,su,sv}=q,wide=row.half[0]*su,l=row.half[1]*sv,c=cos(q.yaw),d=sin(q.yaw),wall=backwall(map,q.x,q.z,hypot(wide,l)+.2)
 if(!wall)return
 const {nx,nz,x,z,dx,dz,l:long}=wall.e
 let deep=0
 for(const [a,b] of [[-wide,-l],[wide,-l],[wide,l],[-wide,l]]){
   const X=q.x+c*a+d*b-x,Z=q.z-d*a+c*b-z,at=X*dx+Z*dz
   if(at>-.2&&at<long+.2)deep=max(deep,-(X*nx+Z*nz))
 }
 const X=q.x+nx*(deep+.02),Z=q.z+nz*(deep+.02)
 if(deep>.03&&!onCarriageway(roads,X,Z,.1)&&!indoorsAt(map,X,Z)){q.x=X;q.z=Z}
}
// Where the tables of a place stand along its front, and how many of them: on
// both sides of a way of one metre to the door. A narrow front has no room for
// them. Then one stands beside it, where no neighbour has a door.
const TABLES=1.7,WAY=.5
function terrace(q,door,all){
 const glazed=q=>q.over==='fascia'||q.over==='canopy',fit=(a,b)=>{const n=min(4,floor((b-a+.2)/TABLES));return n>0?[[(a+b)/2,n]]:[]}
 if(!glazed(q))return fit(-max(q.w,TABLES),max(q.w,TABLES))
 const {u}=door(q),e=q.wall,to=e.dz*q.nx-e.dx*q.nz>0?1:-1,out=[]
 let near
 for(const side of [-1,1]){
   const own=side<0?fit(-q.w,u-WAY):fit(u+WAY,q.w)
   if(own.length){out.push(...own);continue}
   const at=u+side*(WAY+TABLES/2),m=q.m+to*at
   if(m<TABLES/2||m>e.l-TABLES/2)continue
   near??=all.filter(p=>p!==q&&p.wall===e&&!p.level&&glazed(p)&&abs(p.m-q.m)<p.w+q.w+2*TABLES).map(p=>p.m+to*door(p).u)
   if(near.every(d=>abs(d-m)>WAY+TABLES/2))out.push([at,1])
 }
 return out
}
// What people walk around: the lower part of everything that stands there.
export function footprints(list){
 const out=[]
 for(const {row,x,z,yaw,su,sv,copies} of list)if(row?.foot){
   const [u,v]=row.foot,step=stepOf(row)
   out.push(x,z,u*su+step*(copies-1)/2,v*sv,cos(yaw),sin(yaw))
 }
 return out
}

// Draw them into A, the nearest and largest first. `served` tells signals that
// stand already. Lamps join `lamps`, the list of lights to sample. A stall full
// of goods has hundreds of small solids: it gets them only close to the eye,
// and where that is the cell of the rooms knows better than the view. What such
// stalls take comes on top of `room`, up to `spare`: they push nothing aside.
const LADEN=12,SEEN=34
export function placeThings(A,box,s,g,view,list,floor,room,lamps,stats,served=()=>false,spare=0,station=null){
 const start=A.length+room,country=countryOf(cultureAt(g.lat,g.lon)),reach=view.altitude?420:260
 const said=stats.things={mapped:0,shown:0,hidden:0,moved:0,assumed:0,kinds:{}},seen=[],small=stallLight(g.year)
 for(const q of list){
   const d=hypot(q.x-view.x,q.z-view.z,view.altitude||0)
   if(d>reach||q.kind==='signal'&&served(q.x,q.z))continue
   if(!q.assumed)said.mapped++
   const laden=q.row?.group==='Market',near=laden&&view.rooms?hypot(q.x-view.rooms.x,q.z-view.rooms.z):d
   const px=q.row?view.pixels*max(.35,q.high)/max(1.5,near):0
   if(px<5)said.hidden++;else seen.push({...q,d,px,laden,most:!laden||near<LADEN?2:near<SEEN?1:0})
 }
 seen.sort((a,b)=>b.px-a.px||a.x-b.x||a.z-b.z)
 let extra=0
 for(const q of seen){
   const {kind,f,row,x,z,yaw,px,high,su,sv,copies,seed,most,laden}=q,open=q.mouth&&station?.mouths.includes(q.mouth),end=start+(laden?spare:extra),random=rng(seed),y=standsAt(g.ground,floor,x,z,f.over)
   let level=min(most,px>110?2:px>34?1:0)
   while(level>0&&A.length+row.cost[level]*copies+8>end)level--
   if(A.length+row.cost[level]>end){said.hidden++;continue}
   const tall=high/row.high,first=A.length
   for(let n=0;n<copies;n++){
     const shift=(n-(copies-1)/2)*stepOf(row),here=random(),tint=random()
     for(const p of row.solids){
       if(!drawnAt(p,level)||!p.rows&&p.share<=here||A.length>=end||open&&painted(p))continue
       setPart(A,box,small&&p.shape==='street'&&!p.light?{...p,light:small}:p,{x,y,z,yaw,su,sv,tall,shift,tint,seed},f,lamps)
     }
   }
   if(row.flag)raiseFlag(A,box,x,y+high-1,z,yaw,bySaid.find(([word])=>word.test(f.is??''))?.[1]??(f.is?null:country),level,end)
   if(row.basin&&f.ring&&A.length+f.ring.length<end)basin(A,box,f,row.basin,y,x,z)
   for(let i=first;i<A.length;i++)A[i].instance=seed
   // What dist/loosen.js needs to draw it again.
   if(A.length>first)A.loose?.push({id:seed,row:nameOf(row),x,y,z,yaw,level,seed,copies,su,sv,tall,colour:f.colour,material:f.material})
   if(laden)extra+=A.length-first
   said.shown++
   if(q.moved)said.moved++
   if(q.assumed)said.assumed++
   said.kinds[kind]=(said.kinds[kind]??0)+1
 }
 return said
}
// Streets are lit even where nobody has mapped a lamp. Only where a street is
// tagged as lit, or wide enough, and none is mapped nearby.
// Live tiles do not say whether a street is lit: then all but the smallest are.
function assumedLamps(g,roads,map,left){
 const out=[],mapped=g.things.lamp??[],least=g.roads.some(r=>r[4]?.lit!==undefined)?4.4:2.8
 for(const q of roads.list){
   const f=q.path.facts??{}
   if(q.t.bridge||q.l<12||f.lit===0||!f.lit&&q.h<least||q.t.near>420)continue
   for(let at=(27-q.t.d%27)%27;at<q.l-3;at+=27){
     // Around an island the masts stand on the outer side.
     const side=f.ring?left?-1:1:round((q.t.d+at)/27)%2?1:-1,x=q.x+q.dx*at+side*q.dz*(q.h+.55),z=q.z+q.dz*at-side*q.dx*(q.h+.55)
     if(g.ground&&settlement(g,x,z)<.065||mapped.some(p=>abs(p[0]-x)<26&&abs(p[1]-z)<26)||out.some(p=>abs(p[0]-x)<14&&abs(p[1]-z)<14))continue
     if(g.water.some(([,p])=>inside(x,z,p))||wallAhead(map,x-side*q.dz,z+side*q.dx,side*q.dz,-side*q.dx,1.5)<1.4)continue
     let free=true
     for(const o of around(roads.cells,x,z,roads.size,0)){
       const dx=x-o.x,dz=z-o.z,v=dx*o.dx+dz*o.dz
       if(v>-.3&&v<o.l+.3&&abs(dx*o.dz-dz*o.dx)<o.h+.3)free=false
     }
     if(free)out.push([x,z])
   }
 }
 return out
}
function along(line,x,z,reach){
 for(let i=2;i<line.length;i+=2){
   const X=line[i-2],Z=line[i-1],dx=line[i]-X,dz=line[i+1]-Z,l=hypot(dx,dz)
   if(l<.01)continue
   const v=min(l,max(0,((x-X)*dx+(z-Z)*dz)/l))
   if(hypot(X+dx*v/l-x,Z+dz*v/l-z)<reach)return atan2(dx,dz)
 }
 return null
}
const nearChain=(g,x,z)=>g.edges.some(([kind,,line])=>kind==='chain'&&along(line,x,z,.5)!==null)
// A gate closes the nearest fence, which is open at that place.
function fence(g,x,z,reach){
 let best=reach,yaw=null
 for(const [kind,,line] of g.edges??[])if(!['kerb','tree_row','platform','pier'].includes(kind))for(let i=2;i<line.length;i+=2){
   const X=line[i-2],Z=line[i-1],dx=line[i]-X,dz=line[i+1]-Z,l=dx*dx+dz*dz,v=min(1,max(0,((x-X)*dx+(z-Z)*dz)/l)),d=hypot(X+dx*v-x,Z+dz*v-z)
   if(d<best){best=d;yaw=atan2(dx,dz)+PI/2}
 }
 return yaw
}
const stepOf=row=>row.repeat?.[0]??row.across??0
function raiseFlag(A,box,x,y,z,yaw,country,level,end){
 const c=cos(yaw),d=sin(yaw),flag=flags[country]??{down:'e9e7df'},cloth=substanceId('cotton')
 const put=(u,v,w,h,l,colour)=>{if(A.length<end)box(A,x+c*u,y+v,z-d*u,7,w,h,l,yaw,...finish(cloth,parseInt(colour,16)))}
 const w=.75,h=.5
 if(!level){put(.07+w,0,w,h,.008,(flag.across??flag.down).split(' ')[0]);return}
 if(flag.across)flag.across.split(' ').forEach((k,i,a)=>put(.07+w*(2*i+1)/a.length,0,w/a.length,h,.008,k))
 else flag.down.split(' ').forEach((k,i,a)=>put(.07+w,h-h*(2*i+1)/a.length,w,h/a.length,.008,k))
 if(flag.field)put(.07+.42*w,h*.46,.42*w,h*.54,.011,flag.field)
 if(flag.staff){put(.07+w,0,.13,h,.011,flag.staff);put(.07+w,0,w,.16,.0095,'ffffff');put(.07+w,0,.2,h,.0095,'ffffff')}
 if(flag.disc)box(A,x+c*(.07+w),y,z-d*(.07+w),22,.29,.012,.29,yaw,...finish(cloth,parseInt(flag.disc,16)),2)
}
// A pool of water within a rim, as the map draws it.
function basin(A,box,f,[high,wide,level],y,x,z){
 const p=f.ring,cover=finish(f.material??substanceId('limestone'),f.colour,.5),[ink,loss]=waterWords('fountain')
 for(let i=0;i<p.length;i+=2){
   const j=(i+2)%p.length,dx=p[j]-p[i],dz=p[j+1]-p[i+1],l=hypot(dx,dz)
   if(l>.05)box(A,(p[i]+p[j])/2,y+high/2,(p[i+1]+p[j+1])/2,7,wide/2,high/2,l/2+wide*.4,atan2(dx,dz),...cover)
   A.push([p[i],y+level,p[i+1],4,p[j],p[j+1],x,0,z,ink,0,loss,0,0,0,0])
 }
}
