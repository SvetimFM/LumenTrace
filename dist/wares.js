// What stands in rooms and what a hand can place: chairs, tables, shelves,
// lamps, tools, toys. These rows join the table of dist/things.js and are read
// by the same program, so a thing of a room can stand in a street as well.
//   title, group  its name in the list for the hand
//   id      its number in shared links. Numbers are never used twice.
//   size    width, height and depth in metres as published, 0 where nobody says,
//           [least, most] where a standard leaves a choice
//   source  who published it. Without one the size is only a usual one.
//   seats   [u, y, v, turn]: a place to sit, how high, and where one looks
//   stands  [u, v, turn, act]: a place to stand, act: serve, queue, look, wait
//   light   [u, y, v, radius, lumens, kelvin] of its lamp
//   cord    it hangs, this far under its hook, when a hand places it
//   wall    it hangs flat on a wall, its back is at -v
// ?name takes the substance and $rrggbb the colour that somebody has chosen.
export const wares={
 chair:{id:1,title:'Bentwood chair',group:'Seats',size:[.43,.84,.52],source:'Thonet 214: 43 x 84 x 52 cm, seat at 46',high:.84,seats:[[0,.46,.03,0]],parts:`
   rod 0 .447 .035 .211 .013 .211 ?beech $4a2a1c o.82
   rod 0 .455 .035 .176 .005 .176 rattan
   strut .15 .44 .17 .165 0 .242 .014 ?beech $4a2a1c
   strut -.15 .44 .17 -.165 0 .242 .014 ?beech $4a2a1c
   strut .15 .45 -.11 .165 0 -.242 .015 ?beech $4a2a1c
   strut -.15 .45 -.11 -.165 0 -.242 .015 ?beech $4a2a1c
   strut .155 .44 -.12 .19 .64 -.185 .014 ?beech $4a2a1c
   strut -.155 .44 -.12 -.19 .64 -.185 .014 ?beech $4a2a1c
   strut .19 .64 -.185 .165 .765 -.221 .014 ?beech $4a2a1c
   strut -.19 .64 -.185 -.165 .765 -.221 .014 ?beech $4a2a1c
   strut .165 .765 -.221 .085 .822 -.236 .014 ?beech $4a2a1c
   strut -.165 .765 -.221 -.085 .822 -.236 .014 ?beech $4a2a1c
   bar 0 .823 -.237 .014 .092 .014 ?beech $4a2a1c
   strut .09 .45 -.13 .115 .62 -.18 .011 ?beech $4a2a1c @1
   strut -.09 .45 -.13 -.115 .62 -.18 .011 ?beech $4a2a1c @1
   strut .115 .62 -.18 .065 .72 -.208 .011 ?beech $4a2a1c @1
   strut -.115 .62 -.18 -.065 .72 -.208 .011 ?beech $4a2a1c @1
   bar 0 .722 -.209 .011 .07 .011 ?beech $4a2a1c @1
   rod 0 .38 .0247 .205 .009 .205 ?beech $4a2a1c o.92 @1`},
 'chair.steel':{id:2,title:'Steel café chair',group:'Seats',size:[.44,.85,.515],source:'Tolix Chaise A: 44 x 85 x 51.5 cm, seat at 43',high:.85,seats:[[0,.43,.02,0]],parts:`
   box 0 .424 .02 .165 .006 .175 ?steel-painted $a8402c
   box 0 .398 .19 .16 .026 .004 ?steel-painted $a8402c
   box 0 .398 .02 .004 .026 .17 ?steel-painted $a8402c *2:.326
   beam .16 .42 .18 .205 0 .241 .013 ?steel-painted $a8402c
   beam -.16 .42 .18 -.205 0 .241 .013 ?steel-painted $a8402c
   beam .16 .42 -.14 .203 0 -.243 .013 ?steel-painted $a8402c
   beam -.16 .42 -.14 -.203 0 -.243 .013 ?steel-painted $a8402c
   strut .16 .42 -.15 .18 .74 -.205 .011 ?steel-painted $a8402c
   strut -.16 .42 -.15 -.18 .74 -.205 .011 ?steel-painted $a8402c
   strut .18 .74 -.205 .13 .832 -.222 .011 ?steel-painted $a8402c
   strut -.18 .74 -.205 -.13 .832 -.222 .011 ?steel-painted $a8402c
   bar 0 .838 -.223 .011 .135 .011 ?steel-painted $a8402c
   box 0 .628 -.186 .046 .205 .003 ?steel-painted $a8402c t-9.5
   rod 0 .43 .02 .011 .001 .011 rubber #2a1512 @2
   rod 0 .008 0 .017 .008 .017 rubber *2:.408 *2:0:0:.484 @2`},
 'chair.bistro':{id:3,title:'Folding bistro chair',group:'Seats',size:[.38,.82,.42],source:'Fermob Bistro: 38 x 82 x 42 cm, seat at 44.5',high:.82,seats:[[0,.445,.01,0]],parts:`
   box 0 .441 .01 .187 .004 .019 ?steel-painted $2f6a52 *7:0:0:.05
   strut .165 0 .195 .165 .812 -.193 .0085 ?steel-painted $2f6a52
   strut -.165 0 .195 -.165 .812 -.193 .0085 ?steel-painted $2f6a52
   strut .148 0 -.2 .148 .434 .16 .0085 ?steel-painted $2f6a52
   strut -.148 0 -.2 -.148 .434 .16 .0085 ?steel-painted $2f6a52
   box 0 .765 -.166 .187 .028 .0035 ?steel-painted $2f6a52 t-22
   box 0 .655 -.114 .187 .021 .0035 ?steel-painted $2f6a52 t-22
   bar 0 .432 .15 .0065 .15 .0065 ?steel-painted $2f6a52 @1
   bar 0 .432 -.125 .0065 .15 .0065 ?steel-painted $2f6a52 @1
   bar 0 .13 .13 .006 .162 .006 ?steel-painted $2f6a52 @1
   bar 0 .1 -.118 .006 .146 .006 ?steel-painted $2f6a52 @1
   bar 0 .217 -.02 .008 .172 .008 galvanized-steel @2
   rod 0 .006 .195 .012 .006 .012 rubber *2:.33 @2
   rod 0 .006 -.2 .012 .006 .012 rubber *2:.296 @2
   box 0 .433 .01 .006 .006 .165 ?steel-painted $2f6a52 *2:.3 @1`},
 'chair.shell':{id:4,title:'Shell chair',group:'Seats',size:[.465,.835,.55],source:'Vitra Eames DSW: 46.5 x 83.5 x 55 cm, seat at 43',high:.835,seats:[[0,.43,.03,0]],parts:`
   limb-v 0 .425 .03 .205 .215 .017 plastic-matte $dcdfd6
   limb 0 .625 -.2 .198 .215 .015 plastic-matte $dcdfd6 t-12
   limb-u 0 .44 -.135 .034 .19 .05 plastic-matte $dcdfd6
   limb-v .196 .452 .02 .014 .18 .036 plastic-matte $dcdfd6
   limb-v -.196 .452 .02 .014 .18 .036 plastic-matte $dcdfd6
   limb .19 .555 -.15 .013 .125 .04 plastic-matte $dcdfd6 t-24
   limb -.19 .555 -.15 .013 .125 .04 plastic-matte $dcdfd6 t-24
   strut .1 .4 .13 .21 0 .245 .014 ?beech
   strut -.1 .4 .13 -.21 0 .245 .014 ?beech
   strut .1 .4 -.1 .21 0 -.255 .014 ?beech
   strut -.1 .4 -.1 -.21 0 -.255 .014 ?beech
   strut .175 .13 .21 -.115 .35 .145 .004 steel-painted #1c1d1f @1
   strut -.175 .13 .21 .115 .35 .145 .004 steel-painted #1c1d1f @1
   strut .175 .13 -.2 -.115 .35 -.12 .004 steel-painted #1c1d1f @1
   strut -.175 .13 -.2 .115 .35 -.12 .004 steel-painted #1c1d1f @1
   strut .175 .13 .21 .115 .35 -.12 .004 steel-painted #1c1d1f @2
   strut -.175 .13 .21 -.115 .35 -.12 .004 steel-painted #1c1d1f @2
   box 0 .398 .015 .1 .006 .115 steel-painted #1c1d1f @1`},
 'chair.office':{id:5,title:'Office chair',group:'Seats',size:[.62,[1.29,1.4],.6],source:'IKEA Markus: 62 x 129 to 140 x 60 cm, seat 46 to 57 (EN 1335-1)',high:1.32,seats:[[0,.5,.03,0]],parts:`
   strut 0 .1 0 0 .07 .27 .017 plastic-matte #1c1d1f
   strut 0 .1 0 .257 .07 .083 .017 plastic-matte #1c1d1f
   strut 0 .1 0 -.257 .07 .083 .017 plastic-matte #1c1d1f
   strut 0 .1 0 .159 .07 -.218 .017 plastic-matte #1c1d1f
   strut 0 .1 0 -.159 .07 -.218 .017 plastic-matte #1c1d1f
   bar 0 .028 .27 .028 .02 .028 rubber
   bar .257 .028 .083 .028 .02 .028 rubber
   bar -.257 .028 .083 .028 .02 .028 rubber
   bar .159 .028 -.218 .028 .02 .028 rubber
   bar -.159 .028 -.218 .028 .02 .028 rubber
   rod 0 .25 0 .025 .15 .025 chrome
   rod 0 .15 0 .034 .07 .034 plastic-matte #1c1d1f
   box 0 .415 0 .12 .015 .14 plastic-matte #1c1d1f
   box 0 .462 .03 .26 .035 .23 ?cotton $24282c
   ball 0 .49 .03 .245 .02 .215 ?cotton $24282c
   hull 0 .86 -.232 .235 .34 .028 ?cotton $24282c =pillow t-7
   hull 0 1.245 -.278 .15 .07 .038 leather-black =pillow t-7
   strut 0 .42 -.12 0 .62 -.232 .025 plastic-matte #1c1d1f
   strut .245 .55 -.2 .235 1.17 -.278 .013 chrome @1
   strut -.245 .55 -.2 -.235 1.17 -.278 .013 chrome @1
   strut .26 .44 .03 .292 .66 .02 .012 chrome
   strut -.26 .44 .03 -.292 .66 .02 .012 chrome
   box .285 .675 0 .025 .014 .13 plastic-matte #1c1d1f
   box -.285 .675 0 .025 .014 .13 plastic-matte #1c1d1f`},
 stool:{id:6,title:'Three-legged stool',group:'Seats',size:[.38,.44,.38],source:'Artek Stool 60: 38 cm wide, 44 cm high',high:.44,seats:[[0,.44,0,0]],parts:`
   rod 0 .421 0 .19 .017 .19 ?beech $cfa878
   rod 0 .439 0 .179 .0012 .179 linoleum #23282b
   box 0 .2 .166 .026 .2 .0115 ?beech $cfa878
   box .144 .2 -.083 .026 .2 .0115 ?beech $cfa878 r120
   box -.144 .2 -.083 .026 .2 .0115 ?beech $cfa878 r-120
   box 0 .397 .115 .026 .0085 .055 ?beech $cfa878 @1
   box .1 .397 -.058 .026 .0085 .055 ?beech $cfa878 r120 @1
   box -.1 .397 -.058 .026 .0085 .055 ?beech $cfa878 r-120 @1`},
 'stool.bar':{id:7,title:'Bar stool',group:'Seats',size:[0,[.75,.8],0],source:'Neufert: 75 to 80 cm, before a counter of 110 to 115',high:.785,seats:[[0,.785,0,0]],parts:`
   rod 0 .014 0 .2 .014 .2 cast-iron #232425 >.35
   rod 0 .37 0 .021 .34 .021 chrome
   rod 0 .27 0 .152 .0075 .152 chrome o.9
   bar 0 .27 0 .006 .145 .006 chrome @1
   log 0 .27 0 .006 .145 .006 chrome @1
   rod 0 .7 0 .178 .009 .178 chrome
   rod 0 .738 0 .176 .03 .176 ?leather-brown $7c2c22
   rod 0 .776 0 .176 .009 .176 ?leather-brown $7c2c22 >.16
   ball 0 .783 0 .007 .004 .007 brass @2`},
 armchair:{id:8,title:'Cube armchair',group:'Seats',size:[.76,.67,.7],source:'Cassina LC2: 76 x 67 x 70 cm',high:.67,seats:[[0,.43,.05,0]],parts:`
   rod 0 .3 0 .0125 .3 .0125 chrome *2:.732 *2:0:0:.672
   bar 0 .597 -.336 .0125 .366 .0125 chrome
   log 0 .597 0 .0125 .336 .0125 chrome *2:.732
   bar 0 .15 0 .009 .366 .009 chrome *2:0:0:.672
   log 0 .15 0 .009 .336 .009 chrome *2:.732
   hull 0 .23 .045 .233 .064 .275 ?leather-black =pillow
   hull 0 .362 .045 .233 .069 .278 ?leather-black =pillow
   hull 0 .41 -.005 .062 .25 .318 ?leather-black =pillow *2:.6
   log 0 .632 -.005 .045 .29 .045 ?leather-black *2:.6 @1
   hull 0 .5 -.265 .233 .165 .058 ?leather-black =pillow
   bar 0 .634 -.265 .042 .22 .042 ?leather-black @1`},
 'armchair.steel':{id:9,title:'Pavilion chair',group:'Seats',size:[.75,.768,.762],source:'Knoll Barcelona chair: 29 1/2 x 30 1/4 x 30 in, seat at 17',high:.768,seats:[[0,.43,.06,0]],parts:`
   beam .3 0 .33 .3 .15 .235 .011 chrome
   beam .3 .15 .235 .3 .33 .02 .011 chrome
   beam .3 .33 .02 .3 .55 -.235 .011 chrome
   beam .3 .55 -.235 .3 .757 -.365 .011 chrome
   beam -.3 0 .33 -.3 .15 .235 .011 chrome
   beam -.3 .15 .235 -.3 .33 .02 .011 chrome
   beam -.3 .33 .02 -.3 .55 -.235 .011 chrome
   beam -.3 .55 -.235 -.3 .757 -.365 .011 chrome
   beam .3 0 -.33 .3 .17 -.2 .011 chrome
   beam .3 .17 -.2 .3 .3 .06 .011 chrome
   beam .3 .3 .06 .3 .345 .33 .011 chrome
   beam -.3 0 -.33 -.3 .17 -.2 .011 chrome
   beam -.3 .17 -.2 -.3 .3 .06 .011 chrome
   beam -.3 .3 .06 -.3 .345 .33 .011 chrome
   bar 0 .345 .32 .01 .3 .01 chrome
   bar 0 .29 -.03 .01 .3 .01 chrome
   hull 0 .385 .055 .372 .048 .3 ?leather-brown $8a4b26 t-7 =pillow
   hull 0 .583 -.262 .372 .18 .048 ?leather-brown $8a4b26 t-32 =pillow
   ball 0 .43 .055 .005 .004 .005 ?leather-brown $5c2f17 *5:.145 *4:0:0:.14 @2
   box 0 .4275 .055 .37 .0012 .003 ?leather-brown $5c2f17 *5:0:0:.112 t-7 @2`},
 sofa:{id:10,title:'Sofa for three',group:'Seats',size:[1.8,.67,.7],source:'Cassina LC2 for three: 180 x 67 x 70 cm',high:.67,seats:[[-.52,.43,.05,0],[0,.43,.05,0],[.52,.43,.05,0]],parts:`
   rod 0 .3 0 .0125 .3 .0125 chrome *2:1.772 *2:0:0:.672
   bar 0 .597 -.336 .0125 .886 .0125 chrome
   log 0 .597 0 .0125 .336 .0125 chrome *2:1.772
   bar 0 .15 0 .009 .886 .009 chrome *2:0:0:.672
   log 0 .15 0 .009 .336 .009 chrome *3:.886
   hull 0 .23 .045 .249 .064 .275 ?leather-black =pillow *3:.502
   hull 0 .362 .045 .249 .069 .278 ?leather-black =pillow *3:.502
   hull 0 .41 -.005 .062 .25 .318 ?leather-black =pillow *2:1.64
   log 0 .632 -.005 .045 .29 .045 ?leather-black *2:1.64 @1
   hull 0 .5 -.265 .249 .165 .058 ?leather-black =pillow *3:.502
   bar 0 .634 -.265 .042 .235 .042 ?leather-black *3:.502 @1`},
 'chair.barber':{id:11,title:'Barber chair',group:'Seats',size:[.64,1.055,.94],source:'Takara Belmont Apollo 2 Elite: 64 x 105.5 x 94 cm, seat from 58.5',high:1.055,seats:[[0,.585,-.05,0]],stands:[[0,-.75,0,'serve']],parts:`
   rod 0 .02 -.08 .3 .02 .3 chrome >.12
   rod 0 .16 -.08 .085 .13 .085 enamel #e8e4da
   rod 0 .33 -.08 .06 .06 .06 chrome
   box 0 .42 -.06 .23 .035 .22 enamel #e8e4da
   hull 0 .528 -.05 .245 .07 .245 ?leather-black $3a1714 =seat
   hull 0 .79 -.318 .225 .215 .062 ?leather-black $3a1714 t-11 =pillow
   hull 0 .985 -.375 .12 .066 .045 ?leather-black $3a1714 t-11 =pillow
   rod 0 .94 -.375 .008 .05 .008 chrome *2:.12 @1
   box 0 .59 -.05 .03 .115 .2 enamel #e8e4da *2:.55
   hull 0 .727 -.03 .042 .026 .22 ?leather-black $3a1714 *2:.55 =armrest
   bar 0 .71 .19 .012 .045 .012 chrome *2:.55 @1
   beam 0 .4 .14 0 .17 .4 .026 chrome
   box 0 .16 .455 .17 .012 .075 chrome t-18
   hull 0 .4 .19 .19 .045 .024 ?leather-black $3a1714 t30 =pillow
   strut .34 .46 -.2 .22 .4 -.2 .01 chrome @1`},
 zabuton:{id:12,title:'Floor cushion',group:'Seats',size:[.55,0,.59],source:'Zabuton of the meisen size: 55 x 59 cm',high:.075,seats:[[0,.075,0,0]],parts:`
   hull 0 .036 0 .272 .036 .292 ?cotton $6a2f43 =pillow
   ball 0 .06 0 .2 .016 .22 ?cotton $6a2f43 @1
   ball 0 .074 0 .008 .004 .008 silk #e6d9b4 @1
   ball 0 .03 0 .014 .01 .014 silk #e6d9b4 *2:.53 *2:0:0:.57 @2`},

 'table.cafe':{id:20,title:'Café table',group:'Tables',size:[.6,.74,.6],source:'Fermob Bistro: 60 cm wide, 74 cm high (EN 15372)',high:.74,parts:`
   rod 0 .728 0 .291 .012 .291 ?marble-white
   rod 0 .727 0 .3 .0115 .3 brass o.96
   rod 0 .706 0 .12 .008 .12 cast-iron #1e2022 @1
   rod 0 .38 0 .02 .325 .02 cast-iron #1e2022
   rod 0 .62 0 .034 .02 .034 cast-iron #1e2022 @1
   rod 0 .15 0 .036 .045 .036 cast-iron #1e2022
   strut 0 .15 0 0 .028 .225 .016 cast-iron #1e2022
   strut 0 .15 0 .195 .028 -.1125 .016 cast-iron #1e2022
   strut 0 .15 0 -.195 .028 -.1125 .016 cast-iron #1e2022
   ball 0 .018 .228 .03 .018 .03 cast-iron #1e2022
   ball .197 .018 -.114 .03 .018 .03 cast-iron #1e2022
   ball -.197 .018 -.114 .03 .018 .03 cast-iron #1e2022`},
 'table.tulip':{id:21,title:'Pedestal table',group:'Tables',size:[1.2,.72,1.2],source:'Knoll Saarinen dining table: 120 cm wide, 72 cm high',high:.72,parts:`
   rod 0 .711 0 .6 .009 .6 ?marble-white
   rod 0 .698 0 .585 .005 .585 ?marble-white >-.025
   rod 0 .675 0 .12 .018 .12 enamel #efece4 >-1.2
   rod 0 .56 0 .042 .1 .042 enamel #efece4 >-.4
   rod 0 .4 0 .042 .07 .042 enamel #efece4
   rod 0 .24 0 .062 .095 .062 enamel #efece4 >.32
   rod 0 .105 0 .11 .042 .11 enamel #efece4 >.44
   rod 0 .045 0 .21 .02 .21 enamel #efece4 >.48
   rod 0 .013 0 .27 .013 .27 enamel #efece4 >.22`},
 'table.dining':{id:22,title:'Dining table',group:'Tables',size:[1.8,.75,.9],source:'Neufert: a place is 60 x 40 cm, so 180 x 90 for six, 72 to 76 high',high:.75,parts:`
   box 0 .7325 0 .9 .0175 .15 ?oak ~.3/.7 *3:0:0:.3
   box 0 .675 .4 .8 .04 .011 ?oak ~.4
   box 0 .675 -.4 .8 .04 .011 ?oak ~.4
   box 0 .675 0 .011 .04 .38 ?oak ~.4 *2:1.62
   beam .82 .715 .375 .85 0 .4 .032 ?oak ~.5
   beam -.82 .715 .375 -.85 0 .4 .032 ?oak ~.5
   beam .82 .715 -.375 .85 0 -.4 .032 ?oak ~.5
   beam -.82 .715 -.375 -.85 0 -.4 .032 ?oak ~.5
   box 0 .7512 0 .62 .0012 .17 linen #d9cfb8 @1`},
 desk:{id:23,title:'Desk',group:'Tables',size:[1.6,.74,.8],source:'EN 527-1: 74 cm high, 160 x 80 cm',high:.74,parts:`
   box 0 .7275 0 .8 .0125 .4 ?oak
   box 0 .741 .08 .36 .0012 .23 leather-black #2c3a33 @1
   box .56 .4 -.02 .2 .29 .36 painted-wood #d8d6cd
   box .56 .4 .345 .195 .088 .009 painted-wood #e4e2d9 *3:0:.19
   bar .56 .43 .36 .005 .05 .005 chrome *3:0:.19 @1
   box .56 .055 -.02 .19 .055 .34 plastic-matte #26282a
   box -.76 .36 0 .02 .355 .02 steel-painted #26282a *2:0:0:.7
   box -.76 .69 0 .02 .02 .37 steel-painted #26282a
   box -.76 .02 0 .02 .02 .37 steel-painted #26282a
   box -.2 .55 -.36 .56 .15 .008 steel-painted #26282a @1`},
 'table.glass':{id:24,title:'Glass coffee table',group:'Tables',size:[1.016,.47,1.016],source:'Knoll Barcelona table: 40 x 40 x 18 1/2 in',high:.47,parts:`
   pane 0 .4605 0 .508 .0095 .508 -
   box 0 .4605 0 .508 .0095 .0015 glass-tinted #2f5a4c *2:0:0:1.0125 @1
   box 0 .4605 0 .0015 .0095 .508 glass-tinted #2f5a4c *2:1.0125 @1
   box 0 .44 0 .009 .01 .6 chrome r45
   box 0 .44 0 .009 .01 .6 chrome r-45
   box 0 .22 0 .009 .22 .02 chrome r45
   box 0 .22 0 .009 .22 .02 chrome r-45
   box .417 .22 .417 .009 .22 .018 chrome r45
   box -.417 .22 -.417 .009 .22 .018 chrome r45
   box .417 .22 -.417 .009 .22 .018 chrome r-45
   box -.417 .22 .417 .009 .22 .018 chrome r-45
   box 0 .012 0 .009 .01 .6 chrome r45
   box 0 .012 0 .009 .01 .6 chrome r-45`},
 'table.tennis':{id:25,title:'Table tennis table',group:'Games',size:[1.83,.9125,2.74],source:'ITTF: 274 x 152.5 cm at 76, net 15.25 cm, 183 long',high:.9125,parts:`
   box 0 .75 .686 .7625 .01 .683 painted-wood $1f4f74
   box 0 .75 -.686 .7625 .01 .683 painted-wood $1f4f74
   box 0 .7603 0 .01 .0006 1.369 enamel #f1efe8 *2:1.505
   box 0 .7603 0 .7625 .0006 .01 enamel #f1efe8 *2:0:0:2.718
   box 0 .7603 0 .0015 .0006 1.369 enamel #f1efe8 @1
   box 0 .828 0 .915 .067 .001 cotton #1e2a33
   box 0 .9045 0 .915 .008 .002 cotton #f1efe8
   box 0 .83 0 .008 .082 .012 steel-painted #1d2022 *2:1.814
   box 0 .73 0 .73 .016 .012 steel-painted #2a2d30 *4:0:0:.84
   box 0 .4 0 .016 .34 .016 steel-painted #2a2d30 *2:1.3 *2:0:0:1.9
   box 0 .4 0 .016 .34 .016 steel-painted #2a2d30 *2:1.3 *2:0:0:.3
   bar 0 .045 0 .045 .014 .045 rubber *2:1.3 *2:0:0:1.9
   bar 0 .045 0 .045 .014 .045 rubber *2:1.3 *2:0:0:.3
   box .3 .767 .9 .075 .006 .08 rubber #a62a22 r25 @1
   box .37 .767 1.03 .014 .008 .05 beech r25 @1
   ball .05 .781 .6 .02 .02 .02 plastic-matte #f4f2ea @1`},

 bed:{id:30,title:'Double bed',group:'Beds',size:[1.6,0,2],source:'EN 1334: a mattress of 160 x 200 cm',high:1,seats:[[.8,.52,.3,90]],parts:`
   box 0 .5 -1.02 .83 .5 .02 ?oak
   box .815 .2 0 .015 .09 1.02 ?oak
   box -.815 .2 0 .015 .09 1.02 ?oak
   box 0 .2 1.022 .83 .09 .015 ?oak
   box 0 .06 0 .03 .06 .03 ?oak *2:1.5 *2:0:0:1.9
   box 0 .36 0 .79 .11 .995 cotton #efece4
   box 0 .475 .23 .81 .025 .77 ?linen $dfe3e2
   box .815 .39 .23 .012 .1 .76 ?linen $dfe3e2
   box -.815 .39 .23 .012 .1 .76 ?linen $dfe3e2
   box 0 .507 -.44 .81 .014 .13 cotton #f6f4ee
   ball .38 .55 -.76 .33 .075 .2 cotton #f6f4ee t-8
   ball -.38 .55 -.76 .33 .075 .2 cotton #f6f4ee t-8
   box 0 .507 .72 .825 .012 .24 wool-carpet $8f4a34 @1`},
 'bed.futon':{id:31,title:'Futon',group:'Beds',size:[1,0,2.1],source:'A single shikibuton: 100 x 210 cm',high:.24,seats:[[0,.155,.6,0]],parts:`
   box 0 .045 0 .5 .045 1.05 cotton #eceae2
   box 0 .12 .28 .49 .035 .74 ?cotton $51688a
   box 0 .165 -.41 .47 .014 .12 cotton #f5f3ec
   bar 0 .16 -.78 .075 .26 .11 linen #d9d2bf`},

 'shelf.books':{id:40,title:'Bookcase',group:'Shelves',size:[.8,2.02,.28],source:'IKEA Billy: 80 x 202 x 28 cm',high:2.02,stands:[[0,.7,180,'look']],parts:`
   box 0 1.01 0 .009 1.01 .14 ?oak *2:.782
   box 0 1.01 -.137 .385 1 .003 ?oak ~.3
   box 0 1.045 0 .386 .009 .135 ?oak *2:0:1.93
   box 0 1.01 0 .386 .009 .135 ?oak *5:0:.322
   box 0 .035 .1 .386 .035 .006 ?oak ~.3
   box 0 1.0065 .015 .36 .115 .09 linen #6d4b3d @-2 *6:0:.322
   box 0 .2 .01 .0155 .112 .085 linen #7a2f2a|25384f|c7b48a|39543f|8a6a3c|e2dcc8|1e1f22 *21:.035 ^.3 &.002 @2 %.94
   box 0 .488 .01 .0155 .112 .085 paper #b8472f|e8e2d2|2d4a5c|d0a640|5b6b4f|8f2d38 *21:.035 ^.35 &.002 @2 %.9
   box 0 .81 .01 .0155 .112 .085 linen #33465e|a9947a|6b2a24|d8cfb9|46603f|c4793a *21:.035 ^.3 &.002 @2 %.94
   box 0 1.132 .01 .0155 .112 .085 paper #e6dfcd|a63d2c|40586c|c9a227|3a3b40|7d8f63 *21:.035 ^.35 &.002 @2 %.86
   box 0 1.454 .01 .0155 .112 .085 linen #5a2b28|d6cbb0|274059|8d7746|324b3b|b9553a *21:.035 ^.3 &.002 @2 %.92
   box 0 1.764 .01 .0155 .1 .085 cardboard #a98f68|6f7f8c|c9b99a|84503a *16:.045 ^.4 &.003 @2 %.8`},
 'cabinet.glass':{id:41,title:'Glass cabinet',group:'Shelves',size:[.425,1.635,.365],source:'IKEA Detolf: 42.5 x 163.5 x 36.5 cm',high:1.635,stands:[[0,.8,180,'look']],parts:`
   box 0 .03 0 .2125 .03 .1825 ?walnut
   box 0 1.623 0 .2125 .012 .1825 ?walnut
   rod 0 .83 0 .005 .78 .005 aluminium *2:.405 *2:0:0:.345
   pane 0 .83 -.178 .2 .78 .002 -
   pane .208 .83 0 .002 .78 .17 -
   pane -.208 .83 0 .002 .78 .17 -
   pane 0 .83 .18 .2 .78 .002 -
   pane 0 .83 0 .2 .003 .17 - *3:0:.39
   rod 0 .1 0 .055 .04 .055 marble-dark
   rod 0 .19 0 .02 .05 .02 gold
   ball 0 .28 0 .055 .06 .055 gold
   rod -.07 .53 .03 .035 .085 .035 porcelain #3d6a8c >.3
   ball -.07 .53 .03 .05 .06 .05 porcelain #3d6a8c
   ball .08 .5 -.03 .055 .055 .055 bronze
   box .02 .9 0 .07 .06 .05 marble-dark #2f6b52
   rod -.08 .93 .02 .025 .1 .025 terracotta >-.4
   rod .07 .9 -.03 .045 .05 .045 copper >-.3
   ball 0 1.3 0 .07 .08 .06 marble-white
   rod 0 1.24 0 .035 .04 .035 marble-dark`},
 chest:{id:42,title:'Chest of drawers',group:'Shelves',size:[1.6,.78,.48],source:'IKEA Malm, six drawers: 160 x 78 x 48 cm',high:.78,parts:`
   box 0 .765 0 .8 .015 .24 ?oak
   box 0 .375 -.01 .785 .375 .225 ?oak ~.35
   box 0 .375 .222 .388 .118 .016 ?oak ~.4/.65 *2:.788 *3:0:.246
   box 0 .4 .239 .055 .004 .009 brass *2:.788 *3:0:.246 @1`},
 'rail.clothes':{id:43,title:'Clothes rail',group:'Shelves',size:[.99,1.51,.46],source:'IKEA Mulig: 99 x 151 x 46 cm',high:1.51,stands:[[0,.75,180,'look']],parts:`
   rod 0 .755 0 .011 .755 .011 ?steel-painted $e8e6e0 *2:.96
   bar 0 1.498 0 .012 .48 .012 ?steel-painted $e8e6e0
   log 0 .012 0 .012 .23 .012 ?steel-painted $e8e6e0 *2:.96
   bar 0 .2 0 .009 .48 .009 ?steel-painted $e8e6e0
   box 0 1.05 0 .4 .37 .19 cotton #6b6a68 @-1
   hull 0 1.07 0 .024 .38 .2 cotton #22262b|d9d4c8|6d2d2f|35506b|b58b52|7e8c74|e7e3da =garment *15:.058 ^-.32 &.008 @1 %.92
   beam 0 1.43 .17 0 1.475 0 .004 beech *15:.058 @2
   beam 0 1.43 -.17 0 1.475 0 .004 beech *15:.058 @2
   box .1 .235 0 .13 .055 .16 cardboard #a5825a *2:.32 @1`},
 crate:{id:44,title:'Crate of fruit',group:'Food',size:[.6,0,.4],source:'EN 13199-1: a crate of 60 x 40 cm',high:.27,parts:`
   box 0 .008 0 .295 .008 .195 ?pine
   box 0 .1 .193 .3 .035 .006 ?pine *2:0:.09
   box 0 .1 -.193 .3 .035 .006 ?pine *2:0:.09
   box 0 .1 0 .006 .035 .19 ?pine *2:.588 *2:0:.09
   box 0 .1 0 .014 .1 .014 ?pine *2:.56 *2:0:0:.36
   box 0 .1 0 .28 .085 .18 wax $b8372a @-2
   ball 0 .12 0 .041 .037 .041 wax $b8372a *7:.079 *5:0:0:.074 &.006 @2
   ball 0 .18 0 .041 .037 .041 wax $b8372a *6:.082 *4:0:0:.078 &.008 @2
   ball 0 .235 0 .041 .037 .041 wax $b8372a *3:.09 *2:0:0:.085 &.01 @2
   box 0 .145 .2 .06 .028 .001 paper #f0ead8 @1`},
 pallet:{id:45,title:'Pallet',group:'Transport',size:[1.2,.144,.8],source:'EPAL, EN 13698-1: 120 x 80 x 14.4 cm',high:.144,parts:`
   box 0 .133 0 .6 .011 .0725 ?pine ~.3/.7 *3:0:0:.3275
   box 0 .133 0 .6 .011 .05 ?pine ~.4 *2:0:0:.3275
   box 0 .111 0 .0725 .011 .4 ?pine ~.5 *3:.5275
   box 0 .061 0 .0725 .039 .05 ?pine ~.3 *3:.5275 *2:0:0:.7
   box 0 .061 0 .0725 .039 .0725 ?pine ~.6 *3:.5275
   box 0 .011 0 .6 .011 .05 ?pine ~.35 *2:0:0:.7
   box 0 .011 0 .6 .011 .0725 ?pine ~.55
   rod 0 .1445 0 .004 .0008 .004 galvanized-steel *6:.2 *3:0:0:.3275 @2`},
 barrel:{id:46,title:'Wine barrel',group:'Transport',size:[.7,.95,.7],source:'Barrique bordelaise of 225 l: 95 cm long, 70 across the bilge',high:.95,parts:`
   rod 0 .12 0 .278 .12 .278 ?oak >-.2
   rod 0 .3575 0 .3336 .1175 .3336 ?oak >-.044
   rod 0 .5925 0 .348 .1175 .348 ?oak >.042
   rod 0 .83 0 .3336 .12 .3336 ?oak >.167
   rod 0 .925 0 .262 .006 .262 ?oak ~.7
   rod 0 .03 0 .29 .025 .29 galvanized-steel >-.03
   rod 0 .17 0 .322 .02 .322 galvanized-steel >-.03
   rod 0 .32 0 .345 .018 .345 galvanized-steel
   rod 0 .63 0 .345 .018 .345 galvanized-steel
   rod 0 .78 0 .331 .02 .331 galvanized-steel >.03
   rod 0 .92 0 .298 .025 .298 galvanized-steel >.03 o.92
   log 0 .475 .345 .024 .012 .024 cork @1`},
 drum:{id:47,title:'Oil drum',group:'Transport',size:[.585,.88,.585],source:'ISO 15750-1, 200 l: 58.5 cm wide, 88 cm high',high:.88,parts:`
   rod 0 .44 0 .284 .43 .284 ?steel-painted $27547c
   rod 0 .44 0 .2925 .012 .2925 ?steel-painted $27547c *2:0:.29
   rod 0 .865 0 .2925 .015 .2925 ?steel-painted $27547c o.95
   rod 0 .015 0 .2925 .015 .2925 ?steel-painted $27547c
   rod .15 .872 .1 .035 .006 .035 galvanized-steel @1
   rod -.17 .872 -.11 .018 .006 .018 galvanized-steel @1
   box 0 .45 .286 .11 .09 .002 paper #e8d23a @1`},
 container:{id:48,title:'Shipping container',group:'Transport',size:[2.438,2.591,6.058],source:'ISO 668, 1CC: 6.058 x 2.438 x 2.591 m',high:2.591,parts:`
   box 0 1.31 0 1.195 1.16 2.99 corrugated-steel $a4412c
   box 0 .08 0 1.2 .08 3 steel-painted $8a3524
   box 0 1.295 0 .06 1.295 .06 steel-painted $8a3524 *2:2.318 *2:0:0:5.938
   box 0 2.53 0 1.219 .045 .05 steel-painted $8a3524 *2:0:0:5.95
   box 0 2.53 0 .04 .045 3 steel-painted $8a3524 *2:2.35
   box 0 .06 0 .089 .06 .081 cast-iron *2:2.26 *2:0:0:5.896
   box 0 2.531 0 .089 .06 .081 cast-iron *2:2.26 *2:0:0:5.896
   box 0 1.31 3 1.13 1.13 .02 steel-painted $a4412c
   box 0 1.31 3.022 .006 1.13 .003 rubber @1
   rod 0 1.31 3.035 .017 1.12 .017 galvanized-steel *2:.44 @1
   rod 0 1.31 3.035 .017 1.12 .017 galvanized-steel *2:1.6 @1
   box 0 1.05 3.04 .1 .014 .012 galvanized-steel *2:.62 @1
   box .62 2 3.022 .36 .14 .002 enamel #efece4 @1`},
 washer:{id:49,title:'Washing machine',group:'Home',size:[.6,.85,.6],source:'The niche of EN 1116: 60 x 85 x 60 cm',high:.85,stands:[[0,.65,180,'serve']],parts:`
   box 0 .425 -.012 .3 .425 .288 enamel $eeece6
   box 0 .775 .277 .3 .06 .004 plastic-gloss #dfddd6 @1
   log 0 .43 .283 .185 .014 .185 chrome o.72
   log 0 .43 .28 .14 .012 .14 glass-tinted #20262c
   log .19 .775 .287 .03 .012 .03 chrome @1
   box -.19 .775 .283 .075 .028 .003 plastic-gloss #cfcdc6 @1
   tube .03 .775 .2825 .04 .014 .001 - @2
   box .2 .43 .295 .01 .035 .008 chrome @1
   box 0 .07 .28 .29 .045 .003 plastic-gloss #dfddd6 @1`},

 'lamp.arc':{id:60,title:'Arc lamp',group:'Lamps',size:[[2.15,2.2],2.4,.32],source:'Flos Arco: 240 cm high, 215 to 220 across, shade 32',high:2.4,light:[.93,1.77,0,.06,1400,2700],parts:`
   box -.97 .275 0 .12 .275 .0875 ?marble-white
   box -1 1 0 .014 .45 .01 stainless-steel
   strut -1 1.4 0 -.95 1.72 0 .011 stainless-steel
   strut -.95 1.72 0 -.82 2 0 .011 stainless-steel
   strut -.82 2 0 -.6 2.23 0 .011 stainless-steel
   strut -.6 2.23 0 -.3 2.36 0 .011 stainless-steel
   strut -.3 2.36 0 .05 2.388 0 .011 stainless-steel
   strut .05 2.388 0 .4 2.3 0 .011 stainless-steel
   strut .4 2.3 0 .68 2.14 0 .011 stainless-steel
   strut .68 2.14 0 .93 1.93 0 .011 stainless-steel
   rod .93 1.91 0 .1 .03 .1 stainless-steel >.7
   rod .93 1.83 0 .16 .05 .16 aluminium >.38
   rod .93 1.775 0 .16 .006 .16 aluminium o.9
   glow .93 1.785 0 .05 .02 .05 -
   glow .93 1.785 0 .05 .02 .05 - r45`},
 'lamp.bauhaus':{id:61,title:'Glass table lamp',group:'Lamps',size:[.18,.36,.18],source:'Tecnolumen WG 24: 36 cm high, shade 18',high:.36,light:[0,.29,0,.05,450,2700],parts:`
   rod 0 .012 0 .08 .012 .08 glass-clear #a9c0b8
   rod 0 .028 0 .03 .005 .03 chrome
   rod 0 .13 0 .009 .1 .009 glass-clear #c3d2cb
   rod 0 .225 0 .09 .005 .09 chrome
   glow 0 .262 0 .087 .032 .036 -
   glow 0 .262 0 .087 .032 .036 - r60
   glow 0 .262 0 .087 .032 .036 - r120
   glow 0 .31 0 .073 .017 .03 -
   glow 0 .31 0 .073 .017 .03 - r60
   glow 0 .31 0 .073 .017 .03 - r120
   glow 0 .338 0 .044 .013 .02 -
   glow 0 .338 0 .044 .013 .02 - r60
   glow 0 .338 0 .044 .013 .02 - r120
   rod 0 .354 0 .008 .006 .008 chrome
   strut .06 .22 .02 .06 .13 .02 .0012 chrome @2`},
 'lamp.pendant':{id:62,title:'Pendant lamp',group:'Lamps',size:[.5,.267,.5],source:'Louis Poulsen PH 5: 50 cm wide, 26.7 cm high',high:.267,cord:.9,light:[0,.07,0,.09,1400,2700],parts:`
   rod 0 .255 0 .03 .012 .03 enamel $eeece4
   rod 0 .225 0 .115 .022 .115 enamel $eeece4 >.7
   rod 0 .165 0 .165 .022 .165 enamel $eeece4 >.32
   rod 0 .115 0 .25 .028 .25 enamel $eeece4 >.36
   rod 0 .092 0 .25 .004 .25 enamel $eeece4 o.93
   rod 0 .055 0 .13 .02 .13 enamel #7c3b34 >.3
   rod 0 .012 0 .072 .012 .072 enamel $eeece4 >-.2
   glow 0 .078 0 .13 .006 .05 -
   glow 0 .078 0 .13 .006 .05 - r60
   glow 0 .078 0 .13 .006 .05 - r120
   glow 0 .031 0 .066 .005 .03 -
   glow 0 .031 0 .066 .005 .03 - r60
   glow 0 .031 0 .066 .005 .03 - r120
   strut .1 .11 0 .066 .02 0 .003 brass @2
   strut -.05 .11 .087 -.033 .02 .057 .003 brass @2
   strut -.05 .11 -.087 -.033 .02 -.057 .003 brass @2`},
 'lamp.desk':{id:63,title:'Desk lamp',group:'Lamps',size:[.44,.49,.15],source:'Anglepoise 1227: 49 x 44 x 15 cm',high:.49,light:[.14,.36,0,.05,700,2700],parts:`
   box -.145 .008 0 .075 .008 .075 cast-iron $2d3a40
   box -.145 .024 0 .052 .008 .052 cast-iron $2d3a40
   rod -.145 .045 0 .016 .016 .016 steel-painted $2d3a40
   strut -.145 .06 .012 -.2 .275 .012 .0045 steel-painted $2d3a40
   strut -.145 .06 -.012 -.2 .275 -.012 .0045 steel-painted $2d3a40
   strut -.12 .06 0 -.175 .25 0 .006 chrome @1
   strut -.2 .275 .012 .07 .47 .012 .0045 steel-painted $2d3a40
   strut -.2 .275 -.012 .07 .47 -.012 .0045 steel-painted $2d3a40
   log -.2 .275 0 .012 .02 .012 chrome @1
   log .07 .468 0 .012 .02 .012 chrome @1
   rod .1 .455 0 .034 .035 .034 steel-painted $2d3a40 >.2
   rod .125 .395 0 .073 .04 .073 steel-painted $2d3a40 >.5
   rod .133 .353 0 .075 .004 .075 steel-painted $2d3a40 o.92
   glow .133 .358 0 .028 .012 .028 -
   glow .133 .358 0 .028 .012 .028 - r45`},
 'lamp.tube':{id:64,title:'Fluorescent light',group:'Lamps',size:[1.2,0,0],source:'IEC 60081, T8 of 36 W: 1199.4 mm long, 26 mm thick',high:.09,cord:.5,light:[0,.01,0,.12,3350,4000],parts:`
   box 0 .066 0 .61 .024 .03 enamel #eeeeea
   tube 0 .014 0 .59 .013 .013 -
   box 0 .026 0 .008 .026 .016 plastic-gloss #e8e8e4 *2:1.212
   box 0 .04 0 .6 .002 .05 enamel #f4f4f0 @1`},

 mug:{id:80,title:'Mug',group:'Table',size:[0,.095,0],source:'A mug of 11 oz: 9.5 cm high, 8.2 wide',high:.095,parts:`
   rod 0 .0475 0 .041 .0475 .041 porcelain $c65a3a o.9
   rod 0 .083 0 .0372 .001 .0372 leather-black #2a150c
   strut .04 .075 0 .064 .07 0 .0045 porcelain $c65a3a
   strut .064 .07 0 .066 .035 0 .0045 porcelain $c65a3a
   strut .066 .035 0 .04 .022 0 .0045 porcelain $c65a3a`},
 'glass.wine':{id:81,title:'Wine glass',group:'Table',size:[.065,.155,.065],source:'ISO 3591: 15.5 cm high, bowl and foot 6.5 cm',high:.155,parts:`
   rod 0 .002 0 .0325 .002 .0325 glass-clear #c9d6d2
   rod 0 .029 0 .0045 .026 .0045 glass-clear #c9d6d2
   rod 0 .066 0 .012 .012 .012 glass-clear #c9d6d2 >-1.5
   rod 0 .087 0 .0305 .01 .0305 wax #4c0b16 >-.06
   rod 0 .0985 0 .0323 .0015 .0323 wax #6a1220
   rod 0 .126 0 .0325 .029 .0325 glass-clear #dfe8e4 >.28 o.96`},
 'bottle.wine':{id:82,title:'Bottle of wine',group:'Table',size:[.075,.3,.075],source:'The Bordeaux bottle of 75 cl: 30 cm high, 7.5 wide',high:.3,parts:`
   rod 0 .096 0 .0375 .096 .0375 glass-tinted #16240f
   rod 0 .203 0 .0375 .012 .0375 glass-tinted #16240f >.55
   rod 0 .24 0 .0155 .03 .0155 glass-tinted #16240f >.1
   rod 0 .272 0 .0152 .026 .0152 lead $6a1c22
   rod 0 .298 0 .0145 .002 .0145 lead $6a1c22
   rod 0 .1 0 .0378 .042 .0378 paper #ece5d2
   box 0 .11 .0375 .018 .012 .0012 paper #8c2a2a @1`},
 'bottle.champagne':{id:83,title:'Bottle of champagne',group:'Table',size:[.088,.3,.088],source:'The Champagne bottle of 75 cl: 30 cm high, 8.8 wide',high:.3,parts:`
   rod 0 .075 0 .044 .075 .044 glass-tinted #1c2a12
   rod 0 .18 0 .044 .03 .044 glass-tinted #1c2a12 >.42
   rod 0 .225 0 .0255 .016 .0255 gold >.3
   rod 0 .262 0 .0172 .024 .0172 gold
   ball 0 .287 0 .0165 .013 .0165 gold
   rod 0 .085 0 .0444 .03 .0444 paper #efe6cc
   box 0 .09 .044 .02 .008 .0012 gold @1`},
 plate:{id:84,title:'Place setting',group:'Table',size:[[.4,.45],0,[.26,.3]],source:'Neufert: a cover of 40 x 30 cm round a plate of 27',high:.03,parts:`
   rod 0 .004 0 .085 .004 .085 porcelain #f4f2ec
   rod 0 .012 0 .1 .007 .1 porcelain #f4f2ec >-.35 o.82
   rod 0 .0085 0 .1 .001 .1 porcelain #f4f2ec
   box .165 .002 0 .0085 .0012 .1 stainless-steel
   box .165 .002 -.06 .006 .002 .045 stainless-steel @1
   box .195 .002 0 .005 .0012 .095 stainless-steel
   ball .195 .0025 .07 .018 .002 .028 stainless-steel
   box -.17 .003 0 .035 .003 .1 linen $e3dccb
   box -.17 .0075 0 .004 .0012 .09 stainless-steel
   box -.17 .0075 .072 .011 .0012 .02 stainless-steel @1`},
 'bowl.ramen':{id:85,title:'Bowl of ramen',group:'Food',size:[.206,0,.206],source:'A bowl of 6.8 sun: 20.6 cm wide',high:.15,parts:`
   rod 0 .009 0 .04 .009 .04 porcelain $a8281e
   rod 0 .034 0 .05 .018 .05 porcelain $a8281e >-.5
   rod 0 .066 0 .075 .016 .075 porcelain $a8281e >-.28
   rod 0 .078 0 .101 .007 .101 porcelain $a8281e o.92
   rod 0 .076 0 .094 .001 .094 wax #8a4a1c
   ball 0 .072 0 .07 .012 .06 bread #e8cf8a
   log 0 .082 0 .0025 .05 .0025 bread #edd793 *9:.009 &.004 @1
   rod .045 .083 .035 .027 .004 .027 skin #b98263
   rod .02 .085 .05 .027 .004 .027 skin #b98263 t10
   ball -.045 .085 .035 .021 .015 .026 porcelain #f3ead2
   ball -.043 .092 .037 .011 .01 .013 wax #d9822b
   box -.03 .092 -.055 .03 .03 .0015 leaf #1f2a18 t-20
   box .012 .092 -.06 .03 .03 .0015 leaf #1f2a18 t-24
   rod .05 .084 -.02 .003 .002 .003 leaf #5d8f3a *5:.012 *3:0:0:.012 &.005 @2
   strut -.055 .078 -.02 .1 .15 .02 .0027 ?beech
   strut -.06 .078 -.005 .098 .148 .034 .0027 ?beech`},
 moka:{id:86,title:'Moka pot',group:'Table',size:[0,.16,.09],source:'Bialetti Moka Express for three: 16 cm high, 9 wide',high:.16,parts:`
   rod 0 .03 0 .045 .03 .045 aluminium >.24
   rod 0 .063 0 .036 .005 .036 aluminium
   rod 0 .1 0 .032 .032 .032 aluminium >-.32
   rod 0 .138 0 .043 .006 .043 aluminium >.35
   rod 0 .15 0 .008 .01 .008 plastic-matte #17181a >-.3
   beam -.04 .12 0 -.072 .124 0 .007 plastic-matte #17181a
   beam -.072 .124 0 -.082 .06 0 .008 plastic-matte #17181a
   beam .036 .115 0 .054 .134 0 .008 aluminium
   ball .034 .035 .018 .005 .005 .005 brass @1`},
 'machine.espresso':{id:87,title:'Espresso machine',group:'Shop',size:[.69,.445,.58],source:'La Marzocco Linea Classic S, two groups: 69 x 44.5 x 58 cm',high:.445,stands:[[0,-.65,0,'serve']],parts:`
   box 0 .335 .03 .345 .075 .25 stainless-steel
   box 0 .175 .15 .335 .1 .13 stainless-steel
   box 0 .055 -.0 .345 .025 .28 stainless-steel
   box 0 .082 -.14 .3 .003 .13 aluminium
   box 0 .0865 -.14 .004 .002 .13 stainless-steel *24:.0245 @2
   rod 0 .015 0 .02 .015 .02 rubber *2:.6 *2:0:0:.44
   rod 0 .24 -.14 .036 .03 .036 chrome *2:.3
   rod 0 .205 -.14 .034 .014 .034 chrome *2:.3
   log 0 .203 -.215 .011 .06 .011 plastic-matte #17181a *2:.3
   strut -.31 .29 -.19 -.32 .13 -.24 .005 chrome
   strut .31 .29 -.19 .32 .13 -.24 .005 chrome
   log 0 .3 -.225 .022 .014 .022 plastic-matte #17181a *2:.6
   box 0 .355 -.223 .1 .03 .004 plastic-matte #17181a
   tube 0 .355 -.2275 .03 .01 .001 - @1
   log 0 .355 -.224 .024 .005 .024 enamel #f1efe8 *2:.3 @1
   box 0 .33 .283 .3 .05 .003 enamel $a5281e
   word 0 .33 .287 .2 .024 .003 enamel #f3efe4 =ESPRESSO @1
   box 0 .418 .03 .34 .008 .245 aluminium
   rod 0 .43 .05 .031 .024 .031 porcelain #f3f1ea *7:.085 *4:0:0:.09 &.006 o.88 @1
   bar 0 .435 .265 .005 .33 .005 chrome @1`},
 plinth:{title:'Plinth',group:'Art',high:1.05,parts:`
   box 0 .02 0 .2 .02 .2 plastic-matte #26282a
   box 0 .545 0 .22 .505 .22 ?painted-wood $efece5`},

 baguettes:{id:100,title:'Basket of baguettes',group:'Food',size:[0,[.62,.72],0],source:'A baguette is 55 to 65 cm long and 5 to 6 thick (Décret pain, CNBPF)',high:.68,parts:`
   rod 0 .16 0 .15 .16 .13 rattan >-.12
   rod 0 .32 0 .172 .012 .15 rattan o.88
   rod 0 .02 0 .155 .02 .135 rattan
   rod 0 .16 0 .16 .012 .14 rattan $7a5a34 @1
   strut -.06 .06 .02 -.1 .64 .04 .027 bread
   strut 0 .06 .03 -.02 .67 .07 .028 bread
   strut .06 .06 .02 .09 .65 .03 .027 bread
   strut -.03 .06 -.03 -.05 .66 -.07 .028 bread
   strut .04 .06 -.04 .04 .63 -.08 .027 bread
   strut .02 .06 .0 .03 .68 .0 .027 bread
   strut -.07 .06 -.01 -.13 .6 -.03 .027 bread`},
 cheese:{id:101,title:'Wheel of cheese',group:'Food',size:[[.35,.45],[.2,.26],[.35,.45]],source:'Consorzio del Parmigiano Reggiano: 35 to 45 cm wide, 20 to 26 high',high:.23,parts:`
   rod 0 .115 0 .195 .115 .195 wax $c99a45
   rod 0 .115 0 .203 .07 .203 wax $c99a45
   rod 0 .115 0 .2045 .012 .2045 wax #9a6f2c *3:0:.045 o.98 @1
   box 0 .2305 .02 .06 .0008 .04 paper #f0ead8 @1`},

 till:{id:110,title:'Till',group:'Shop',size:[.41,0,.415],source:'APG Vasario 1616 cash drawer: 41 x 41.5 x 11 cm',high:.42,stands:[[0,-.6,0,'serve'],[0,.9,180,'queue']],parts:`
   box 0 .055 0 .205 .055 .2075 steel-painted #2b2e31
   box 0 .055 -.2085 .19 .042 .002 steel-painted #202224 @1
   log 0 .06 -.212 .012 .003 .012 chrome @1
   box 0 .125 0 .05 .015 .05 plastic-matte #1c1d1f
   box 0 .2 .02 .018 .075 .014 plastic-matte #1c1d1f
   box 0 .29 -.01 .165 .11 .012 plastic-matte #1c1d1f t-14
   tube 0 .29 -.0245 .15 .096 .001 - t-14
   box 0 .33 .06 .07 .04 .008 plastic-matte #1c1d1f @1
   box .15 .16 .1 .045 .05 .06 plastic-matte #2e3134 @1
   box .15 .215 .1 .028 .02 .001 paper #f6f4ee t-20 @2
   strut 0 .26 .02 0 .31 .056 .008 plastic-matte #1c1d1f @1`},

 piano:{id:120,title:'Upright piano',group:'Music',size:[1.53,1.21,.62],source:'Yamaha U1: 153 x 121 x 62 cm',high:1.21,parts:`
   box 0 .6 -.19 .75 .59 .12 ?plastic-gloss $17120f
   box 0 1.197 -.18 .765 .013 .14 ?plastic-gloss $17120f
   box 0 .6 0 .018 .59 .3 ?plastic-gloss $17120f *2:1.49
   box 0 .64 .11 .735 .035 .2 ?plastic-gloss $17120f
   box 0 .715 -.03 .735 .012 .06 ?plastic-gloss $17120f
   box 0 .92 -.055 .72 .2 .014 ?plastic-gloss $17120f t-6
   box 0 .694 .2 .615 .0185 .075 porcelain #f3f0e6
   box 0 .7125 .2 .0006 .0006 .075 plastic-matte #3a3a38 *51:.02365 @2
   box .5914 .717 .175 .0055 .0065 .048 plastic-gloss #141414 @1
   box .0474 .717 .175 .0055 .0065 .048 plastic-gloss #141414 *7:.16555 @1
   box .0237 .717 .175 .0055 .0065 .048 plastic-gloss #141414 *7:.16555 @1
   box -.0236 .717 .175 .0055 .0065 .048 plastic-gloss #141414 *7:.16555 @1
   box -.0472 .717 .175 .0055 .0065 .048 plastic-gloss #141414 *7:.16555 @1
   box -.0709 .717 .175 .0055 .0065 .048 plastic-gloss #141414 *7:.16555 @1
   box 0 .3 .05 .7 .27 .012 ?plastic-gloss $17120f
   box 0 .06 .12 .09 .05 .03 brass @1
   box 0 .055 .19 .014 .008 .05 brass *3:.075 @1
   box 0 .94 .02 .22 .13 .002 paper #f2eddd t-14 @1
   box 0 .03 -.02 .06 .03 .28 ?plastic-gloss $17120f *2:1.4
   word 0 .8 -.02 .12 .012 .002 brass =LUMEN @2`},
 'piano.grand':{id:121,title:'Grand piano',group:'Music',size:[1.57,0,2.74],source:'Steinway D: 157 x 274 cm',high:1.75,parts:`
   box 0 .83 .825 .775 .16 .295 ?plastic-gloss $17120f
   box .17 .83 .2 .61 .16 .34 ?plastic-gloss $17120f
   box .33 .83 -.5 .45 .16 .4 ?plastic-gloss $17120f
   box .44 .83 -1.1 .33 .16 .24 ?plastic-gloss $17120f
   beam -.44 .83 .53 -.285 .83 -.13 .155 ?plastic-gloss $17120f
   beam -.28 .83 -.14 -.11 .83 -.88 .155 ?plastic-gloss $17120f
   beam -.1 .83 -.88 .12 .83 -1.24 .1 ?plastic-gloss $17120f
   box .2 .985 .1 .54 .004 .6 gold
   box .4 .985 -.85 .33 .004 .4 gold
   log .2 .992 -.1 .0012 .85 .0012 stainless-steel *22:.035 @2
   box 0 .74 1.21 .775 .06 .16 ?plastic-gloss $17120f
   box 0 .795 1.24 .615 .012 .075 porcelain #f3f0e6
   box 0 .8075 1.24 .0006 .0006 .075 plastic-matte #3a3a38 *51:.02365 @2
   box .5914 .812 1.215 .0055 .0065 .048 plastic-gloss #141414 @1
   box .0474 .812 1.215 .0055 .0065 .048 plastic-gloss #141414 *7:.16555 @1
   box .0237 .812 1.215 .0055 .0065 .048 plastic-gloss #141414 *7:.16555 @1
   box -.0236 .812 1.215 .0055 .0065 .048 plastic-gloss #141414 *7:.16555 @1
   box -.0472 .812 1.215 .0055 .0065 .048 plastic-gloss #141414 *7:.16555 @1
   box -.0709 .812 1.215 .0055 .0065 .048 plastic-gloss #141414 *7:.16555 @1
   box 0 .8 1.24 .06 .055 .14 ?plastic-gloss $17120f *2:1.43
   box .13 1.403 .81 .21 .012 .76 ?plastic-gloss $17120f r-90 t-32
   box .173 1.376 .45 .15 .012 .71 ?plastic-gloss $17120f r-90 t-32
   box .224 1.344 .15 .15 .012 .65 ?plastic-gloss $17120f r-90 t-32
   box .258 1.323 -.15 .15 .012 .61 ?plastic-gloss $17120f r-90 t-32
   box .287 1.305 -.45 .15 .012 .575 ?plastic-gloss $17120f r-90 t-32
   box .321 1.284 -.75 .15 .012 .535 ?plastic-gloss $17120f r-90 t-32
   box .364 1.257 -1.02 .12 .012 .485 ?plastic-gloss $17120f r-90 t-32
   box .436 1.212 -1.22 .08 .012 .4 ?plastic-gloss $17120f r-90 t-32
   beam -.68 .97 .35 -.2 1.6 .35 .012 ?plastic-gloss $17120f
   box .05 1.05 .92 .32 .13 .008 ?plastic-gloss $17120f t-18
   box .05 1.07 .945 .22 .13 .002 paper #f2eddd t-18 @1
   rod -.6 .34 .95 .05 .34 .05 ?plastic-gloss $17120f >-.5
   rod .6 .34 .95 .05 .34 .05 ?plastic-gloss $17120f >-.5
   rod .42 .34 -.95 .05 .34 .05 ?plastic-gloss $17120f >-.5
   ball -.6 .03 .95 .03 .03 .03 brass
   ball .6 .03 .95 .03 .03 .03 brass
   ball .42 .03 -.95 .03 .03 .03 brass
   box 0 .4 .85 .012 .27 .02 ?plastic-gloss $17120f *2:.18
   box 0 .13 .88 .12 .03 .05 ?plastic-gloss $17120f
   box 0 .12 .97 .014 .006 .055 brass *3:.075 @1`},
 guitar:{id:122,title:'Classical guitar',group:'Music',size:[.37,1,0],source:'Torres: 100 cm long, body 49 x 37 cm, strings 65',high:1,parts:`
   log 0 .185 0 .185 .047 .185 ?walnut $6a3219
   log 0 .37 0 .14 .046 .14 ?walnut $6a3219
   box 0 .285 0 .12 .06 .046 ?walnut $6a3219
   log 0 .185 .048 .183 .002 .183 pine #d9a35f
   log 0 .37 .048 .138 .002 .138 pine #d9a35f
   box 0 .285 .048 .118 .06 .002 pine #d9a35f
   log 0 .33 .0505 .056 .001 .056 walnut
   log 0 .33 .051 .042 .001 .042 plastic-matte #0d0a08
   box 0 .16 .054 .09 .012 .005 walnut
   box 0 .16 .06 .038 .003 .003 porcelain #efe8d6
   box 0 .63 .046 .029 .235 .012 oak ~.3
   box 0 .615 .0595 .028 .22 .0025 walnut #2a1a12
   box 0 .62 .0625 .028 .0008 .0006 brass *14:0:.026 @1
   box 0 .92 .032 .037 .08 .01 walnut t-13
   bar 0 .92 .03 .006 .058 .006 porcelain #efe8d6 *3:0:.045 @1
   box 0 .5 .0655 .0006 .345 .0006 brass *6:.0085 @2`},
 violin:{id:123,title:'Violin',group:'Music',size:[.208,.595,0],source:'4/4: body 35.6 cm, 20.8 wide, 59.5 in all',high:.595,parts:`
   log 0 .1 0 .1 .017 .1 ?walnut $6a3219
   log 0 .275 0 .083 .017 .08 ?walnut $6a3219
   box 0 .19 0 .055 .055 .016 ?walnut $6a3219
   ball 0 .1 .015 .098 .098 .014 ?walnut $6a3219
   ball 0 .275 .015 .081 .078 .014 ?walnut $6a3219
   box 0 .45 .008 .012 .11 .008 beech
   box 0 .4 .024 .0135 .135 .004 walnut #17110d
   box 0 .185 .033 .021 .002 .017 beech
   beam 0 .02 .022 0 .13 .034 .011 walnut #17110d
   ball 0 .578 .008 .014 .017 .017 beech
   bar 0 .545 .006 .004 .034 .004 walnut #17110d *2:0:.02
   box .045 .18 .027 .0018 .032 .002 plastic-matte #17110d r8
   box -.045 .18 .027 .0018 .032 .002 plastic-matte #17110d r-8
   box 0 .33 .034 .0005 .2 .0005 stainless-steel *4:.0062 @2
   box .11 .29 .03 .004 .29 .004 walnut @1
   box .104 .29 .03 .0015 .27 .003 hair #e8e2d2 @1`},
 cello:{id:124,title:'Cello',group:'Music',size:[.44,1.24,0],source:'4/4 after Stradivari: body 75.5 cm, 44 wide, 124 in all',high:1.24,parts:`
   log 0 .22 0 .22 .058 .22 ?walnut $6a3219
   log 0 .585 0 .172 .058 .17 ?walnut $6a3219
   box 0 .4 0 .125 .12 .057 ?walnut $6a3219
   ball 0 .22 .045 .212 .212 .035 ?walnut $6a3219
   ball 0 .585 .045 .165 .163 .035 ?walnut $6a3219
   box 0 .94 .03 .018 .22 .016 beech
   box 0 .83 .072 .021 .29 .006 walnut #17110d
   box 0 .38 .115 .043 .004 .045 beech t60
   beam 0 .06 .075 0 .27 .1 .022 walnut #17110d
   ball 0 1.2 .03 .026 .036 .03 beech
   bar 0 1.13 .025 .007 .07 .007 walnut #17110d *2:0:.05
   box .09 .37 .082 .003 .065 .004 plastic-matte #17110d r8
   box -.09 .37 .082 .003 .065 .004 plastic-matte #17110d r-8
   box 0 .66 .098 .0009 .42 .0009 stainless-steel *4:.012 @2`},
 turntable:{id:125,title:'Turntable',group:'Music',size:[.453,.162,.353],source:'Technics SL-1200: 45.3 x 16.2 x 35.3 cm',high:.162,parts:`
   box 0 .06 0 .2265 .03 .1765 aluminium
   box 0 .025 0 .22 .012 .17 rubber
   rod 0 .012 0 .024 .012 .024 rubber *2:.36 *2:0:0:.27
   rod -.05 .1 0 .166 .009 .166 aluminium
   rod -.05 .111 0 .151 .0018 .151 plastic-gloss #131313
   rod -.05 .1135 0 .05 .0007 .05 paper $b8472f
   rod -.05 .117 0 .0035 .006 .0035 chrome
   rod .165 .11 -.1 .028 .022 .028 aluminium
   strut .165 .134 -.13 .165 .131 .04 .005 chrome
   strut .165 .131 .04 .09 .121 .1 .005 chrome
   box .083 .119 .105 .011 .005 .016 plastic-matte #17181a r35
   box .195 .0905 .05 .006 .001 .07 plastic-matte #17181a @1
   box .195 .095 .05 .01 .004 .007 aluminium @1
   rod -.195 .1 .14 .012 .01 .012 aluminium @1
   pane 0 .159 -.02 .2 .0015 .15 - @2
   pane 0 .125 .13 .2 .034 .0015 - @2
   pane 0 .125 -.17 .2 .034 .0015 - @2
   pane .2 .125 -.02 .0015 .034 .15 - @2
   pane -.2 .125 -.02 .0015 .034 .15 - @2`},
 'crate.records':{id:126,title:'Crate of records',group:'Music',size:[0,0,[.31,.33]],source:'A sleeve for a 30 cm record (IEC 60098) is 31.5 cm square',high:.36,stands:[[0,.75,180,'look']],parts:`
   box 0 .012 0 .24 .012 .163 ?pine
   box 0 .1 .157 .24 .085 .006 ?pine
   box 0 .1 -.157 .24 .085 .006 ?pine
   box 0 .16 0 .007 .16 .163 ?pine *2:.466
   box 0 .19 0 .22 .155 .15 cardboard #7c6a58 @-2
   box 0 .182 0 .0032 .157 .155 cardboard #20242a|c8b48c|a03a2c|33566d|e4dfd2|6a7a4a|c98a2e|54344f *30:.0145 &.002 ^.03 @2`},

 'books.stack':{id:140,title:'Stack of paperbacks',group:'Study',size:[[.111,.13],0,[.181,.2]],source:'The Penguin paperback of 1935: 11.1 x 18.1 cm',high:.128,parts:`
   box 0 .011 0 .0555 .0105 .0905 paper #ded5bd
   box 0 .011 0 .057 .0085 .091 paper #ded5bd
   box 0 .0225 0 .0555 .0012 .0905 cardboard #d8672a
   box -.0555 .0115 0 .0012 .0118 .0905 cardboard #d8672a
   box .003 .036 .002 .0545 .0115 .0895 paper #ded5bd r2
   box .003 .0487 .002 .0555 .0012 .0905 cardboard #2f6d7a r2
   box -.052 .0365 .009 .0012 .0125 .0905 cardboard #2f6d7a r2
   box -.004 .06 -.002 .0545 .0095 .0895 paper #e4dcc6 r-2
   box -.004 .0707 -.002 .0555 .0012 .0905 cardboard #3d7a4a r-2
   box -.059 .0605 -.008 .0012 .0105 .0905 cardboard #3d7a4a r-2
   box .002 .087 .003 .0545 .015 .0895 paper #ded5bd r3
   box .002 .1032 .003 .0555 .0012 .0905 cardboard #b53a36 r3
   box -.052 .0875 .0145 .0012 .016 .0905 cardboard #b53a36 r3
   box 0 .115 0 .0545 .0105 .0895 paper #ded5bd r-1
   box 0 .1267 0 .0555 .0012 .0905 cardboard #e6b32e r-1
   box -.0555 .1155 -.003 .0012 .0118 .0905 cardboard #e6b32e r-1
   box 0 .1283 0 .04 .0005 .028 paper #f4efe0 r-1 @1`},
 globe:{id:141,title:'Globe',group:'Study',size:[[.3,.34],0,0],source:'The globe of 30 cm: 1 : 42.5 million',high:.42,parts:`
   rod 0 .012 0 .1 .012 .1 ?walnut >.15
   rod 0 .045 0 .018 .025 .018 brass
   ball 0 .245 0 .15 .15 .15 paper $4b86a5
   ball .06 .29 .1 .062 .06 .035 paper #c9b272 r25 t-25
   ball -.02 .19 .125 .038 .06 .022 paper #b7a45f t14
   ball -.12 .27 .03 .025 .055 .062 paper #a8b070 r-20
   ball .11 .2 -.03 .034 .05 .06 paper #c2a45e r15
   ball -.02 .28 -.115 .07 .055 .034 paper #b9ad6d t20
   ball 0 .39 0 .045 .008 .045 paper #eef1f0
   strut .062 .1 0 .15 .16 0 .005 brass
   strut .15 .16 0 .166 .25 0 .005 brass
   strut .166 .25 0 .125 .355 0 .005 brass
   strut .125 .355 0 .06 .4 0 .005 brass
   strut .062 .1 0 0 .07 0 .005 brass
   ball .062 .397 0 .009 .009 .009 brass
   ball -.062 .098 0 .007 .007 .007 brass`},
 telescope:{id:142,title:'Telescope',group:'Study',size:[0,0,0],source:'',high:1.4,parts:`
   box 0 .02 0 .29 .02 .29 ?plywood
   rod 0 .05 0 .26 .012 .26 ?plywood
   box 0 .4 0 .012 .34 .2 ?plywood *2:.34
   box 0 .22 -.19 .17 .15 .01 ?plywood
   strut 0 .32 -.24 0 1.32 .36 .117 ?steel-painted $26466b
   strut 0 1.29 .342 0 1.335 .369 .12 plastic-matte #17181a
   strut 0 .3 -.252 0 .345 -.225 .12 plastic-matte #17181a
   bar 0 .72 0 .05 .185 .05 plastic-matte #17181a
   strut .1 1.2 .21 .2 1.24 .16 .027 chrome
   strut .2 1.24 .16 .26 1.262 .13 .017 plastic-matte #17181a
   strut -.09 1.02 .07 -.09 1.17 .16 .018 plastic-matte #17181a @1`},
 'camera.tripod':{id:143,title:'Camera on a tripod',group:'Study',size:[0,0,0],source:'',high:1.52,stands:[[0,-.45,0,'look']],parts:`
   strut 0 1.32 0 0 0 .5 .013 ?beech
   strut 0 1.32 0 .433 0 -.25 .013 ?beech
   strut 0 1.32 0 -.433 0 -.25 .013 ?beech
   rod 0 1.28 0 .035 .035 .035 aluminium
   rod 0 1.36 0 .014 .06 .014 chrome
   log 0 1.41 -.1 .008 .13 .008 chrome
   log 0 1.41 -.25 .012 .035 .012 rubber
   box 0 1.425 0 .035 .008 .03 aluminium
   box 0 1.471 0 .069 .038 .017 leather-black
   box 0 1.498 0 .069 .007 .017 chrome
   box 0 1.437 0 .069 .004 .017 chrome
   log 0 1.468 .035 .026 .022 .026 chrome
   log 0 1.468 .06 .0235 .008 .0235 plastic-matte #17181a
   log 0 1.468 .0685 .018 .001 .018 glass-tinted #1c2430
   rod .045 1.509 0 .008 .004 .008 chrome
   rod -.045 1.509 0 .01 .004 .01 chrome
   box .035 1.497 .0175 .01 .005 .001 glass-tinted @1
   box -.03 1.497 .0175 .008 .005 .001 glass-tinted @1`},
 typewriter:{id:144,title:'Typewriter',group:'Study',size:[.298,.083,.324],source:'Olivetti Lettera 22 (MoMA): 29.8 x 8.3 x 32.4 cm',high:.083,parts:`
   box 0 .017 0 .149 .013 .162 ?enamel $7f9b98
   box 0 .045 -.075 .149 .028 .086 ?enamel $7f9b98
   box 0 .038 .07 .149 .008 .06 ?enamel $7f9b98 t12
   bar 0 .066 -.115 .0165 .149 .0165 rubber
   box 0 .073 -.07 .1 .001 .02 paper #f4f1e6 @1
   rod 0 .046 .055 .0065 .005 .0065 plastic-gloss #20221f *11:.0215 @1
   rod .005 .041 .0765 .0065 .005 .0065 plastic-gloss #20221f *11:.0215 @1
   rod .01 .036 .098 .0065 .005 .0065 plastic-gloss #20221f *10:.0215 @1
   rod .13 .046 .055 .0065 .005 .0065 plastic-gloss #b3372a @1
   box 0 .031 .121 .07 .004 .0055 plastic-gloss #20221f @1
   strut -.14 .068 -.1 -.145 .08 -.05 .003 chrome`},
 chess:{id:145,title:'Chess set',group:'Games',size:[[.44,.52],.115,[.44,.52]],source:'FIDE: squares of 5 to 6 cm, a king of 9.5',high:.115,parts:`
   box 0 .01 0 .25 .01 .25 ?walnut
   box 0 .0205 0 .22 .0006 .22 beech #dcc193
   box .0275 .0212 0 .0275 .0004 .0275 walnut #5a3a22 *4:.11 *4:0:0:.11
   box -.0275 .0212 .055 .0275 .0004 .0275 walnut #5a3a22 *4:.11 *4:0:0:.11
   rod 0 .0315 .1375 .013 .01 .013 beech #e6d2a6 *8:.055 >.35
   ball 0 .0575 .1375 .0095 .011 .0095 beech #e6d2a6 *8:.055
   rod 0 .046 .1375 .0065 .008 .0065 beech #e6d2a6 *8:.055 @1
   rod 0 .0315 -.1375 .013 .01 .013 walnut #2c1a10 *8:.055 >.35
   ball 0 .0575 -.1375 .0095 .011 .0095 walnut #2c1a10 *8:.055
   rod 0 .046 -.1375 .0065 .008 .0065 walnut #2c1a10 *8:.055 @1
   rod 0 .042 .1925 .0145 .0205 .0145 beech #e6d2a6 *2:.385 >.25
   rod 0 .0685 .1925 .013 .0075 .013 beech #e6d2a6 *2:.385 o.6
   rod 0 .042 -.1925 .0145 .0205 .0145 walnut #2c1a10 *2:.385 >.25
   rod 0 .0685 -.1925 .013 .0075 .013 walnut #2c1a10 *2:.385 o.6
   rod 0 .037 .1925 .0145 .0155 .0145 beech #e6d2a6 *2:.275 >.35
   box 0 .067 .1925 .0065 .016 .012 beech #e6d2a6 *2:.275 t18
   rod 0 .037 -.1925 .0145 .0155 .0145 walnut #2c1a10 *2:.275 >.35
   box 0 .067 -.1925 .0065 .016 .012 walnut #2c1a10 *2:.275 t18
   rod 0 .049 .1925 .014 .0275 .014 beech #e6d2a6 *2:.165 >.55
   ball 0 .081 .1925 .0085 .013 .0085 beech #e6d2a6 *2:.165
   rod 0 .049 -.1925 .014 .0275 .014 walnut #2c1a10 *2:.165 >.55
   ball 0 .081 -.1925 .0085 .013 .0085 walnut #2c1a10 *2:.165
   rod .0275 .0575 .1925 .0165 .036 .0165 beech #e6d2a6 >.45
   rod .0275 .099 .1925 .011 .0065 .011 beech #e6d2a6 >-.3
   box .0275 .1105 .1925 .0015 .0055 .0015 beech #e6d2a6
   box .0275 .1105 .1925 .004 .0015 .0015 beech #e6d2a6
   rod -.0275 .0535 .1925 .0155 .032 .0155 beech #e6d2a6 >.45
   ball -.0275 .094 .1925 .0105 .011 .0105 beech #e6d2a6
   rod .0275 .0575 -.1925 .0165 .036 .0165 walnut #2c1a10 >.45
   rod .0275 .099 -.1925 .011 .0065 .011 walnut #2c1a10 >-.3
   box .0275 .1105 -.1925 .0015 .0055 .0015 walnut #2c1a10
   box .0275 .1105 -.1925 .004 .0015 .0015 walnut #2c1a10
   rod -.0275 .0535 -.1925 .0155 .032 .0155 walnut #2c1a10 >.45
   ball -.0275 .094 -.1925 .0105 .011 .0105 walnut #2c1a10`},
 'clock.ball':{id:146,title:'Ball clock',group:'Study',size:[.33,.33,0],source:'Vitra Nelson Ball Clock: 33 cm wide',high:.33,wall:true,parts:`
   log 0 .165 0 .036 .018 .036 brass
   bar 0 .165 0 .0025 .15 .0025 brass
   rod 0 .165 0 .0025 .15 .0025 brass
   strut .075 .035 0 -.075 .295 0 .0025 brass
   strut -.075 .035 0 .075 .295 0 .0025 brass
   strut .13 .09 0 -.13 .24 0 .0025 brass
   strut -.13 .09 0 .13 .24 0 .0025 brass
   ball 0 .3145 0 .0155 .0155 .0155 ?painted-wood $c5402c
   ball 0 .0155 0 .0155 .0155 .0155 ?painted-wood $c5402c
   ball .1495 .165 0 .0155 .0155 .0155 ?painted-wood $e0a52c
   ball -.1495 .165 0 .0155 .0155 .0155 ?painted-wood $e0a52c
   ball .0748 .2945 0 .0155 .0155 .0155 ?painted-wood $e0a52c
   ball -.0748 .2945 0 .0155 .0155 .0155 ?painted-wood $3c6e8f
   ball .0748 .0355 0 .0155 .0155 .0155 ?painted-wood $3c6e8f
   ball -.0748 .0355 0 .0155 .0155 .0155 ?painted-wood $e0a52c
   ball .1295 .24 0 .0155 .0155 .0155 ?painted-wood $3c6e8f
   ball -.1295 .24 0 .0155 .0155 .0155 ?painted-wood $c5402c
   ball .1295 .09 0 .0155 .0155 .0155 ?painted-wood $c5402c
   ball -.1295 .09 0 .0155 .0155 .0155 ?painted-wood $3c6e8f
   beam 0 .165 .022 -.05 .215 .022 .0035 steel-painted #17181a
   beam 0 .165 .025 .085 .205 .025 .0025 steel-painted #17181a
   ball -.045 .21 .022 .012 .012 .002 steel-painted #17181a`},

 bicycle:{id:160,title:'Bicycle',group:'Transport',size:[0,0,[1.75,1.9]],source:'Wheels of 37-622 (ISO 5775) are 69.6 cm; 180 cm in all (CROW)',high:1.08,parts:`
   log 0 .348 .56 .348 .0185 .348 rubber r90 o.92
   log 0 .348 -.52 .348 .0185 .348 rubber r90 o.92
   log 0 .348 .56 .318 .009 .318 aluminium r90 o.95
   log 0 .348 -.52 .318 .009 .318 aluminium r90 o.95
   log 0 .348 .56 .03 .025 .03 chrome r90
   log 0 .348 -.52 .035 .03 .035 chrome r90
   box 0 .348 .56 .0008 .31 .0008 stainless-steel @1
   box 0 .348 .56 .0008 .0008 .31 stainless-steel @1
   box 0 .348 .56 .0008 .31 .0008 stainless-steel t30 @1
   box 0 .348 .56 .0008 .31 .0008 stainless-steel t60 @1
   box 0 .348 .56 .0008 .31 .0008 stainless-steel t-30 @1
   box 0 .348 .56 .0008 .31 .0008 stainless-steel t-60 @1
   box 0 .348 -.52 .0008 .31 .0008 stainless-steel @1
   box 0 .348 -.52 .0008 .0008 .31 stainless-steel @1
   box 0 .348 -.52 .0008 .31 .0008 stainless-steel t30 @1
   box 0 .348 -.52 .0008 .31 .0008 stainless-steel t60 @1
   box 0 .348 -.52 .0008 .31 .0008 stainless-steel t-30 @1
   box 0 .348 -.52 .0008 .31 .0008 stainless-steel t-60 @1
   strut 0 .29 -.07 0 .82 -.23 .016 ?car-paint $25504a
   strut 0 .8 -.22 0 .85 .33 .014 ?car-paint $25504a
   strut 0 .29 -.07 0 .75 .36 .017 ?car-paint $25504a
   strut 0 .72 .37 0 .93 .315 .018 ?car-paint $25504a
   strut .03 .348 .56 .03 .72 .39 .01 ?car-paint $25504a
   strut -.03 .348 .56 -.03 .72 .39 .01 ?car-paint $25504a
   strut .04 .348 -.52 .025 .29 -.07 .009 ?car-paint $25504a
   strut -.04 .348 -.52 -.025 .29 -.07 .009 ?car-paint $25504a
   strut .04 .348 -.52 .018 .79 -.22 .008 ?car-paint $25504a
   strut -.04 .348 -.52 -.018 .79 -.22 .008 ?car-paint $25504a
   strut 0 .8 -.225 0 .93 -.262 .012 chrome
   box 0 .955 -.27 .065 .022 .1 leather-brown
   ball 0 .955 -.16 .02 .018 .06 leather-brown
   strut 0 .93 .315 0 1.03 .3 .011 chrome
   bar 0 1.045 .3 .011 .2 .011 chrome
   log .22 1.045 .235 .012 .075 .012 chrome
   log -.22 1.045 .235 .012 .075 .012 chrome
   log .22 1.045 .15 .016 .055 .016 leather-brown
   log -.22 1.045 .15 .016 .055 .016 leather-brown
   log .05 .29 -.07 .088 .003 .088 chrome r90 o.75
   strut .075 .29 -.07 .075 .15 -.14 .008 chrome
   strut -.075 .29 -.07 -.075 .43 0 .008 chrome
   box .12 .145 -.14 .045 .01 .03 rubber
   box -.12 .435 0 .045 .01 .03 rubber
   box .05 .36 -.29 .012 .035 .24 plastic-matte #17181a t-7 @1
   log 0 .84 .4 .038 .04 .038 chrome @1
   log 0 .84 .441 .034 .002 .034 glass-clear #dfe6e2 @1
   bar 0 .29 -.07 .012 .08 .012 chrome @1`},
 suitcase:{id:161,title:'Suitcase',group:'Transport',size:[.45,.56,.25],source:'IATA cabin bag: 56 x 45 x 25 cm at most',high:.56,parts:`
   box 0 .295 0 .215 .235 .1 ?plastic-matte $b9c2c6
   box 0 .3 0 .19 .255 .115 ?plastic-matte $b9c2c6
   box 0 .3 0 .225 .205 .095 ?plastic-matte $b9c2c6
   box 0 .3 .115 .012 .22 .008 ?plastic-matte $b9c2c6 *7:.052 @1
   box 0 .3 -.115 .012 .22 .008 ?plastic-matte $b9c2c6 *7:.052 @1
   box 0 .3 0 .2275 .24 .006 aluminium
   bar 0 .55 0 .007 .06 .009 plastic-matte #17181a
   rod 0 .54 0 .007 .012 .009 plastic-matte #17181a *2:.12
   bar 0 .024 0 .024 .014 .024 rubber *2:.37 *2:0:0:.17
   box .226 .3 0 .003 .06 .012 plastic-matte #17181a @1
   box -.13 .42 .1255 .035 .02 .0006 paper #e6b32e r0 @2`},
 umbrella:{id:162,title:'Open umbrella',group:'Home',size:[[.98,1.06],0,[.98,1.06]],source:'Eight ribs of 60 cm open to about 1 m (JUPA)',high:.88,parts:`
   rod 0 .8 0 .19 .035 .19 cotton $2d4f74 >.93
   rod 0 .725 0 .355 .042 .355 cotton $2d4f74 >.465 o.97
   rod 0 .63 0 .515 .055 .515 cotton $2d4f74 >.31 o.97
   rod 0 .46 0 .005 .42 .005 chrome
   rod 0 .855 0 .006 .025 .006 chrome
   strut 0 .82 0 .5 .585 0 .002 stainless-steel @1
   strut 0 .82 0 -.5 .585 0 .002 stainless-steel @1
   strut 0 .82 0 0 .585 .5 .002 stainless-steel @1
   strut 0 .82 0 0 .585 -.5 .002 stainless-steel @1
   strut 0 .82 0 .354 .585 .354 .002 stainless-steel @1
   strut 0 .82 0 -.354 .585 .354 .002 stainless-steel @1
   strut 0 .82 0 .354 .585 -.354 .002 stainless-steel @1
   strut 0 .82 0 -.354 .585 -.354 .002 stainless-steel @1
   rod 0 .06 0 .011 .05 .011 ?walnut
   strut 0 .02 0 .025 .006 0 .011 ?walnut
   strut .025 .011 0 .055 .012 0 .011 ?walnut
   strut .055 .012 0 .068 .05 0 .011 ?walnut`},
 steps:{id:163,title:'Step stool',group:'Tools',size:[.43,.5,.39],source:'IKEA Bekväm: 43 x 50 x 39 cm',high:.5,parts:`
   box 0 .488 -.04 .215 .012 .11 ?beech
   box 0 .25 .1 .19 .012 .085 ?beech
   beam .175 .476 .03 .195 0 .17 .015 ?beech
   beam -.175 .476 .03 -.195 0 .17 .015 ?beech
   beam .175 .476 -.12 .195 0 -.175 .015 ?beech
   beam -.175 .476 -.12 -.195 0 -.175 .015 ?beech
   box 0 .45 .035 .17 .02 .01 ?beech
   box 0 .45 -.12 .17 .02 .01 ?beech
   box 0 .225 .185 .19 .015 .008 ?beech
   rod 0 .5005 -.04 .005 .0006 .005 galvanized-steel *2:.35 *2:0:0:.15 @2`},
 hammer:{id:164,title:'Claw hammer',group:'Tools',size:[0,0,.33],source:'Estwing E3-16C: 33 cm long',high:.045,parts:`
   box 0 .016 .015 .009 .0045 .145 stainless-steel
   box 0 .016 -.1 .017 .012 .062 rubber #2c4a78
   ball 0 .016 -.16 .018 .013 .008 rubber #2c4a78
   box 0 .016 .146 .022 .013 .013 stainless-steel
   bar .045 .016 .146 .013 .016 .013 stainless-steel
   bar .063 .016 .146 .0155 .008 .0155 stainless-steel
   strut -.02 .021 .146 -.058 .021 .128 .0055 stainless-steel
   strut -.02 .011 .146 -.058 .011 .128 .0055 stainless-steel`},

 teddy:{id:180,title:'Teddy bear',group:'Toys',size:[0,.55,0],source:'Steiff 55 PB of 1902: 55 cm',high:.55,parts:`
   ball 0 .1907 0 .1157 .1433 .1048 ?wool-carpet $a9773c
   ball 0 .4167 .0111 .1048 .097 .097 ?wool-carpet $a9773c
   ball .086 .5104 0 .0375 .0396 .0176 ?wool-carpet $a9773c
   ball -.086 .5104 0 .0375 .0396 .0176 ?wool-carpet $a9773c
   ball 0 .3891 .0992 .0463 .0375 .0419 ?wool-carpet $c79a5c
   ball 0 .4089 .1377 .0143 .0099 .0099 silk #17110d
   ball .0408 .4442 .0914 .0099 .0099 .0067 glass-tinted #17110d
   ball -.0408 .4442 .0914 .0099 .0099 .0067 glass-tinted #17110d
   ball .1488 .2624 .0496 .0396 .1157 .0419 ?wool-carpet $a9773c r55 t42
   ball -.1488 .2624 .0496 .0396 .1157 .0419 ?wool-carpet $a9773c r-55 t42
   ball .0826 .0529 .1433 .0496 .0529 .1323 ?wool-carpet $a9773c r18
   ball -.0826 .0529 .1433 .0496 .0529 .1323 ?wool-carpet $a9773c r-18
   ball .1234 .0694 .2645 .0419 .0551 .0199 felt #c9a878 r18
   ball -.1234 .0694 .2645 .0419 .0551 .0199 felt #c9a878 r-18
   box .0331 .3207 .086 .0331 .022 .0067 silk $a5281e r15 @1
   box -.0331 .3207 .086 .0331 .022 .0067 silk $a5281e r-15 @1`},
 'cube.puzzle':{id:181,title:'Puzzle cube',group:'Toys',size:[.057,.057,.057],source:"Rubik's Cube: 57 mm",high:.057,parts:`
   box 0 .0285 0 .0281 .0281 .0281 plastic-matte #131313
   box 0 .0572 0 .0084 .0002 .0084 plastic-gloss #f1efe8|d8b72a|f1efe8|1f5fa8 *3:.019 *3:0:0:.019
   box 0 .0285 .0283 .0084 .0084 .0002 plastic-gloss #b3261e|b3261e|2a8a4a|d8b72a *3:.019 *3:0:.019
   box 0 .0285 -.0283 .0084 .0084 .0002 plastic-gloss #dd6a1f|dd6a1f|1f5fa8|f1efe8 *3:.019 *3:0:.019
   box .0283 .0285 0 .0002 .0084 .0084 plastic-gloss #1f5fa8|1f5fa8|b3261e|dd6a1f *3:0:.019 *3:0:0:.019
   box -.0283 .0285 0 .0002 .0084 .0084 plastic-gloss #2a8a4a|2a8a4a|d8b72a|b3261e *3:0:.019 *3:0:0:.019`},
 football:{id:182,title:'Football',group:'Toys',size:[.22,.22,.22],source:'Laws of the Game: 68 to 70 cm round, 22 cm wide',high:.22,parts:`
   ball 0 .11 0 .11 .11 .11 leather-brown #efece4
   ball 0 .2165 0 .038 .004 .038 leather-black
   ball 0 .0035 0 .038 .004 .038 leather-black
   ball 0 .159 .0955 .038 .004 .038 leather-black t63.4
   ball .0908 .159 .0295 .038 .004 .038 leather-black r72 t63.4
   ball .0561 .159 -.0773 .038 .004 .038 leather-black r144 t63.4
   ball -.0561 .159 -.0773 .038 .004 .038 leather-black r-144 t63.4
   ball -.0908 .159 .0295 .038 .004 .038 leather-black r-72 t63.4
   ball 0 .061 -.0955 .038 .004 .038 leather-black t63.4
   ball .0908 .061 -.0295 .038 .004 .038 leather-black r-72 t63.4
   ball .0561 .061 .0773 .038 .004 .038 leather-black r-144 t63.4
   ball -.0561 .061 .0773 .038 .004 .038 leather-black r144 t63.4
   ball -.0908 .061 -.0295 .038 .004 .038 leather-black r72 t63.4`},
 'blocks.wood':{id:183,title:'Building blocks',group:'Toys',size:[0,0,0],source:'',high:.127,parts:`
   box 0 .0127 0 .0127 .0127 .0127 beech *3:.0262 &.001
   box -.013 .0381 0 .0127 .0127 .0127 painted-wood #b8372a &.001 *1
   box .013 .0381 0 .0127 .0127 .0127 painted-wood #2f6d8a &.001 *1
   box 0 .0635 0 .0254 .0127 .0127 beech
   rod 0 .0889 0 .0127 .0127 .0127 painted-wood #e0a52c
   rod 0 .1143 0 .0145 .0127 .0145 painted-wood #3d7a4a >.95
   box .06 .0127 .03 .0127 .0127 .0127 painted-wood #e0a52c r30
   box -.065 .0064 .035 .0254 .0064 .0127 beech r-20`},

 'statue.venus':{id:200,title:'Venus of Milo',group:'Art',size:[0,2.04,0],source:'Louvre, LL 299: 2.04 m',high:2.04,parts:`
   box 0 .035 0 .31 .035 .28 ?marble-white
   rod 0 .54 -.01 .19 .48 .16 ?marble-white >.05
   limb -.01 1.07 -.005 .2 .15 .16 ?marble-white
   limb .085 .85 .09 .09 .27 .09 ?marble-white t-12
   ball .092 .615 .16 .078 .085 .075 ?marble-white
   limb .11 .35 .11 .068 .26 .072 ?marble-white t13
   limb -.085 .6 .035 .1 .5 .105 ?marble-white
   strut -.195 1.15 .04 -.02 1.06 .165 .03 ?marble-white
   strut -.02 1.06 .165 .185 1.02 .08 .032 ?marble-white
   strut .185 1.02 .08 .16 1.1 -.11 .028 ?marble-white @1
   strut -.195 1.15 .04 -.12 1.16 -.13 .028 ?marble-white @1
   strut -.17 1.1 .08 -.16 .08 .1 .017 ?marble-white @1
   strut -.11 1.08 .13 -.075 .08 .165 .019 ?marble-white @1
   strut -.045 1.05 .155 -.01 .08 .18 .017 ?marble-white @1
   strut .015 1.04 .16 .035 .6 .185 .014 ?marble-white @1
   strut .035 .6 .185 .03 .08 .18 .015 ?marble-white @1
   strut .085 .57 .225 .07 .08 .175 .017 ?marble-white @1
   strut .14 .57 .19 .15 .08 .13 .017 ?marble-white @1
   strut .185 1 .05 .19 .08 .05 .02 ?marble-white @1
   strut -.19 1.1 -.01 -.19 .08 0 .02 ?marble-white @1
   strut -.1 1.06 -.135 -.11 .08 -.15 .02 ?marble-white @1
   strut 0 1.06 -.15 .01 .08 -.165 .02 ?marble-white @1
   strut .1 1.06 -.135 .11 .08 -.145 .02 ?marble-white @1
   limb -.01 1.27 .012 .148 .16 .113 ?marble-white
   limb 0 1.47 .004 .152 .19 .108 ?marble-white
   ball 0 1.6 0 .172 .115 .104 ?marble-white
   ball .07 1.55 .083 .055 .055 .046 ?marble-white
   ball -.07 1.55 .083 .055 .055 .046 ?marble-white
   limb-u 0 1.66 -.006 .06 .215 .064 ?marble-white
   limb -.222 1.55 .012 .052 .16 .056 ?marble-white
   ball .212 1.63 0 .058 .072 .06 ?marble-white
   limb .005 1.77 .004 .052 .1 .056 ?marble-white
   ball .016 1.905 .022 .076 .11 .092 ?marble-white r15
   ball .008 1.95 -.008 .088 .09 .102 ?marble-white r15
   ball -.022 1.905 -.122 .05 .046 .05 ?marble-white
   box .046 1.9 .112 .009 .03 .011 ?marble-white r15 t-10 @1
   ball .038 1.865 .1 .022 .008 .012 ?marble-white r15 @2
   ball -.09 .1 .19 .042 .03 .075 ?marble-white @1
   ball .125 .1 .17 .04 .03 .07 ?marble-white @1`},
 'bust.nefertiti':{id:201,title:'Bust of Nefertiti',group:'Art',size:[0,.49,0],source:'Neues Museum, AM 21300: 49 cm',high:.49,parts:`
   box 0 .02 0 .1 .02 .06 ?limestone
   ball 0 .062 0 .118 .05 .068 limestone #c08a5e
   rod 0 .088 .008 .1 .008 .062 gold o.62
   rod 0 .083 .008 .108 .006 .068 ceramic-tile #2e6d86 o.7
   strut 0 .09 -.01 0 .215 .035 .035 limestone #c08a5e
   ball 0 .25 .055 .055 .078 .066 limestone #c08a5e
   ball 0 .202 .085 .028 .022 .028 limestone #c08a5e
   box 0 .247 .118 .007 .02 .008 limestone #c08a5e t-14
   box 0 .218 .113 .017 .0045 .005 limestone #8f3a2c
   ball .024 .262 .108 .013 .0055 .006 porcelain #f3eee0
   ball -.024 .262 .108 .013 .0055 .006 porcelain #f3eee0
   ball -.024 .262 .1125 .0055 .0055 .003 glass-tinted #17110d @1
   box .024 .275 .108 .017 .0025 .003 plastic-matte #17110d @1
   box -.024 .275 .108 .017 .0025 .003 plastic-matte #17110d @1
   strut 0 .28 .02 0 .446 -.07 .068 ?enamel $27506e
   strut 0 .385 -.036 0 .402 -.045 .083 gold
   strut 0 .285 .03 0 .3 .022 .0685 gold
   strut 0 .443 -.0695 0 .45 -.073 .088 ?enamel $27506e
   box .056 .25 .035 .006 .022 .012 limestone #c08a5e @1
   box -.056 .25 .035 .006 .022 .012 limestone #c08a5e @1`},
 'painting.square':{id:202,title:'Black square',group:'Art',size:[.795,.795,0],source:'Malevich, 1915, Tretyakov Gallery: 79.5 x 79.5 cm',high:.795,wall:true,stands:[[0,1.6,180,'look']],parts:`
   box 0 .3975 0 .3975 .3975 .012 linen #ddd6c4
   box 0 .3975 .0125 .285 .283 .001 felt #15140f
   box 0 .3975 -.016 .37 .37 .006 pine @1`},
 'painting.lines':{id:203,title:'Red, blue and yellow',group:'Art',size:[.455,.455,0],source:'Mondrian, 1930, Kunsthaus Zürich: 45.5 x 45.5 cm',high:.455,wall:true,stands:[[0,1.4,180,'look']],parts:`
   box 0 .2275 0 .2275 .2275 .01 linen #e9e6dc
   box -.055 .285 .0108 .1725 .1705 .0008 cotton #b8261c
   box .185 .063 .0108 .0425 .063 .0008 cotton #1e4a8f
   box .2 .02 .0112 .0275 .02 .0008 cotton #1e4a8f @2
   box -.2 .035 .0109 .0275 .035 .0008 cotton #1e4a8f
   box .203 .028 .0113 .0245 .028 .0008 cotton #e3bb2e
   box .121 .2275 .012 .0055 .2275 .0012 felt #15140f
   box 0 .112 .012 .2275 .0055 .0012 felt #15140f
   box .174 .33 .012 .0535 .008 .0012 felt #15140f
   box -.166 .056 .012 .0045 .056 .0012 felt #15140f
   box .174 .058 .012 .0535 .0045 .0012 felt #15140f
   box 0 .2275 -.014 .2 .2 .006 pine @1`},

 bonsai:{id:220,title:'Bonsai pine',group:'Plants',size:[0,[.35,.45],0],source:'Nippon Bonsai Association: kifu, 20 to 40 cm above the pot',high:.42,parts:`
   box 0 .03 0 .13 .025 .085 terracotta $6b3f30
   box 0 .055 0 .14 .006 .095 terracotta $6b3f30
   box 0 .008 0 .015 .008 .015 terracotta $6b3f30 *2:.2 *2:0:0:.12
   box 0 .061 0 .125 .004 .08 soil
   ball .03 .062 .01 .08 .012 .055 leaf #4f6a2c
   strut .02 .06 0 -.04 .15 .01 .018 bark
   strut -.04 .15 .01 .035 .24 -.005 .014 bark
   strut .035 .24 -.005 0 .33 0 .009 bark
   strut -.03 .16 .01 -.13 .19 .02 .007 bark
   strut .03 .23 0 .12 .26 .015 .006 bark
   strut 0 .2 0 .01 .23 -.08 .006 bark
   ball -.14 .205 .02 .07 .026 .055 leaf #39561f
   ball -.09 .22 .035 .05 .022 .042 leaf #456628
   ball .13 .275 .015 .065 .025 .052 leaf #39561f
   ball .08 .29 -.01 .05 .022 .045 leaf #456628
   ball .01 .25 -.09 .055 .024 .045 leaf #39561f
   ball 0 .36 0 .07 .035 .06 leaf #39561f
   ball -.02 .39 .01 .045 .028 .04 leaf #456628
   ball .035 .375 -.01 .042 .026 .04 leaf #4d6f2d`},
 'flowers.tulips':{id:221,title:'Vase of tulips',group:'Plants',size:[0,[.4,.6],0],source:'Triumph tulips: 40 to 60 cm (KAVB)',high:.52,parts:`
   rod 0 .1 0 .045 .1 .045 ?porcelain $2f5f86 >-.3
   rod 0 .197 0 .061 .006 .061 ?porcelain $2f5f86 o.88
   rod 0 .19 0 .055 .001 .055 soil @1
   strut 0 .19 0 0 .46 .01 .003 leaf #5f8a3c
   strut .02 .19 0 .09 .44 .03 .003 leaf #5f8a3c
   strut -.02 .19 0 -.1 .43 .02 .003 leaf #5f8a3c
   strut 0 .19 .02 .03 .41 .11 .003 leaf #5f8a3c
   strut 0 .19 -.02 -.03 .42 -.1 .003 leaf #5f8a3c
   strut .02 .19 -.02 .08 .4 -.07 .003 leaf #5f8a3c
   strut -.02 .19 .02 -.07 .39 .08 .003 leaf #5f8a3c
   ball 0 .49 .01 .02 .033 .02 silk $d2432f
   ball .095 .47 .032 .02 .033 .02 silk $d2432f r60 t18
   ball -.105 .46 .022 .02 .033 .02 silk $d2432f r-70 t18
   ball .032 .44 .118 .02 .033 .02 silk $d2432f t20
   ball -.033 .45 -.108 .02 .033 .02 silk $d2432f t-20
   ball .085 .43 -.075 .02 .033 .02 silk $d2432f r130 t18
   ball -.075 .42 .086 .02 .033 .02 silk $d2432f r-45 t18
   ball .06 .3 .03 .012 .11 .003 leaf #55803a r60 t22
   ball -.06 .29 .02 .012 .11 .003 leaf #55803a r-65 t24
   ball .01 .29 .07 .012 .11 .003 leaf #55803a t24
   ball -.01 .3 -.06 .012 .11 .003 leaf #55803a r180 t22
   ball .05 .28 -.05 .012 .1 .003 leaf #55803a r135 t26
   ball 0 .51 .01 .012 .014 .012 silk $d2432f @2`},
 'plant.snake':{id:222,title:'Snake plant',group:'Plants',size:[0,[.6,1.2],0],source:'RHS, Dracaena trifasciata: 0.5 to 1 m, in a pot of 25 cm',high:1.05,parts:`
   rod 0 .13 0 .115 .13 .115 ?terracotta >-.26
   rod 0 .245 0 .15 .02 .15 ?terracotta o.86
   rod 0 .235 0 .13 .004 .13 soil
   ball .03 .62 .02 .032 .42 .006 leaf #3f5f34 r20 t4
   ball -.05 .57 .03 .03 .36 .006 leaf #4d6d3c r-35 t8
   ball .0 .56 -.05 .031 .34 .006 leaf #3f5f34 r170 t8
   ball .075 .5 -.01 .028 .28 .006 leaf #4d6d3c r80 t11
   ball -.075 .48 -.03 .028 .26 .006 leaf #3f5f34 r-100 t12
   ball .04 .45 .075 .027 .23 .006 leaf #4d6d3c r15 t13
   ball -.03 .42 .08 .025 .2 .006 leaf #587a44 r-25 t15
   ball .05 .42 -.07 .025 .2 .006 leaf #587a44 r150 t14
   ball .03 .62 .021 .027 .41 .0065 leaf #6f8f55 r20 t4 @2`},

 scooter:{id:613,title:'Scooter',group:'Transport',size:[.7,1.14,2.02],source:'Honda SH150i: 2020 x 700 x 1140 mm, wheelbase 1356 mm, seat 790 mm',high:1.14,parts:`
   log 0 .283 .7 .283 .05 .283 rubber r90 o.74
   log 0 .283 -.656 .283 .06 .283 rubber r90 o.74
   log 0 .283 .7 .212 .03 .212 aluminium r90 o.9
   log 0 .283 -.656 .212 .04 .212 aluminium r90 o.9
   box 0 .283 .7 .014 .2 .022 aluminium @1
   box 0 .283 .7 .014 .2 .022 aluminium t60 @1
   box 0 .283 .7 .014 .2 .022 aluminium t-60 @1
   box 0 .283 -.656 .02 .2 .026 aluminium @1
   box 0 .283 -.656 .02 .2 .026 aluminium t60 @1
   box 0 .283 -.656 .02 .2 .026 aluminium t-60 @1
   log .035 .283 .7 .12 .003 .12 stainless-steel r90 o.5 @1
   log 0 .283 .7 .035 .075 .035 aluminium r90
   ball 0 .5 .68 .075 .1 .26 ?car-paint $8f2a26
   strut -.075 .283 .7 -.06 .78 .5 .017 steel-painted #26282b
   strut .075 .283 .7 .06 .78 .5 .017 steel-painted #26282b
   hull 0 .68 .46 .19 .32 .06 ?car-paint $8f2a26 =pillow t-17
   hull 0 .62 .4 .16 .24 .05 plastic-matte #2a2c2f =pillow t-17
   hull 0 1 .4 .15 .085 .11 ?car-paint $8f2a26 =pillow
   log 0 .985 .505 .068 .012 .068 chrome
   log 0 .985 .515 .056 .006 .056 plastic-gloss #f2f2ea
   ball -.12 .74 .55 .03 .018 .012 plastic-gloss #d98a24 @1
   ball .12 .74 .55 .03 .018 .012 plastic-gloss #d98a24 @1
   box 0 1.075 .37 .06 .012 .04 plastic-gloss #1a1c1e t-24 @1
   bar 0 1.01 .33 .013 .2 .013 steel-painted #26282b
   strut -.2 1.01 .33 -.32 1.0 .25 .017 rubber
   strut .2 1.01 .33 .32 1.0 .25 .017 rubber
   strut -.21 1.02 .35 -.28 1.1 .33 .006 steel-painted #26282b @1
   strut .21 1.02 .35 .28 1.1 .33 .006 steel-painted #26282b @1
   ball -.285 1.1 .33 .06 .04 .012 plastic-matte #26282b @1
   ball .285 1.1 .33 .06 .04 .012 plastic-matte #26282b @1
   ball -.285 1.1 .322 .052 .033 .006 mirror @1
   ball .285 1.1 .322 .052 .033 .006 mirror @1
   hull 0 .3 .1 .17 .055 .33 plastic-matte #2a2c2f =block
   bar 0 .357 .1 .003 .15 .008 rubber *9:0:0:.045 @2
   hull 0 .54 -.4 .17 .21 .44 ?car-paint $8f2a26 =pillow
   hull 0 .765 -.33 .14 .045 .4 leather-black =seat
   hull 0 .83 -.8 .085 .012 .13 aluminium =block
   box 0 .66 -.84 .08 .035 .02 plastic-gloss #a01c1c
   hull 0 .47 -.86 .06 .16 .06 plastic-matte #2a2c2f =pillow t30
   box 0 .5 -1.0 .09 .07 .004 enamel #f2f2ec t-14
   hull -.13 .3 -.42 .065 .09 .26 aluminium =pillow
   limb-v .15 .3 -.66 .055 .27 .06 stainless-steel b.1
   box .208 .32 -.62 .004 .045 .15 plastic-matte #2a2c2f @1
   strut -.13 .012 -.14 -.09 .26 -.1 .012 steel-painted #26282b
   strut .13 .012 -.14 .09 .26 -.1 .012 steel-painted #26282b
   bar 0 .012 -.14 .012 .15 .012 steel-painted #26282b`},
 motorcycle:{id:614,title:'Motorcycle',group:'Transport',size:[.74,1.1,2.23],source:'Triumph Bonneville T100: 87.8 x 29.1 x 43.3 in, wheelbase 59.1 in, seat 30.5 in',high:1.1,parts:`
   log 0 .319 .77 .319 .05 .319 rubber r90 o.82
   log 0 .321 -.731 .321 .072 .321 rubber r90 o.76
   log 0 .319 .77 .264 .032 .264 chrome r90 o.93
   log 0 .321 -.731 .246 .048 .246 chrome r90 o.92
   box 0 .319 .77 .0015 .25 .0015 stainless-steel @1
   box 0 .319 .77 .0015 .25 .0015 stainless-steel t30 @1
   box 0 .319 .77 .0015 .25 .0015 stainless-steel t60 @1
   box 0 .319 .77 .0015 .25 .0015 stainless-steel t-30 @1
   box 0 .319 .77 .0015 .25 .0015 stainless-steel t-60 @1
   box 0 .319 .77 .0015 .0015 .25 stainless-steel @1
   box 0 .321 -.731 .0015 .235 .0015 stainless-steel @1
   box 0 .321 -.731 .0015 .235 .0015 stainless-steel t30 @1
   box 0 .321 -.731 .0015 .235 .0015 stainless-steel t60 @1
   box 0 .321 -.731 .0015 .235 .0015 stainless-steel t-30 @1
   box 0 .321 -.731 .0015 .235 .0015 stainless-steel t-60 @1
   box 0 .321 -.731 .0015 .0015 .235 stainless-steel @1
   log 0 .319 .77 .045 .07 .045 aluminium r90
   log 0 .321 -.731 .06 .09 .06 aluminium r90
   log .055 .319 .77 .155 .003 .155 stainless-steel r90 o.55
   ball 0 .575 .75 .065 .075 .25 ?car-paint $1f3f5c
   strut -.1 .319 .77 -.1 .98 .47 .02 chrome
   strut .1 .319 .77 .1 .98 .47 .02 chrome
   strut -.1 .319 .77 -.1 .59 .647 .029 aluminium
   strut .1 .319 .77 .1 .59 .647 .029 aluminium
   box 0 .985 .455 .12 .014 .035 aluminium t-24
   box 0 .8 .55 .12 .014 .035 aluminium t-24 @1
   log 0 .9 .63 .092 .07 .092 chrome
   log 0 .9 .702 .08 .006 .08 plastic-gloss #f2f2ea
   log -.045 1.03 .47 .038 .022 .038 chrome t-35 @1
   log .045 1.03 .47 .038 .022 .038 chrome t-35 @1
   strut -.045 .985 .45 -.045 1.03 .4 .013 chrome
   strut .045 .985 .45 .045 1.03 .4 .013 chrome
   bar 0 1.03 .4 .011 .16 .011 chrome
   strut -.15 1.03 .4 -.36 1.03 .27 .011 chrome
   strut .15 1.03 .4 .36 1.03 .27 .011 chrome
   strut -.25 1.03 .338 -.365 1.03 .267 .017 rubber
   strut .25 1.03 .338 .365 1.03 .267 .017 rubber
   strut -.22 1.035 .36 -.3 1.075 .33 .005 chrome @1
   strut .22 1.035 .36 .3 1.075 .33 .005 chrome @1
   ball -.3 1.06 .33 .048 .038 .011 chrome
   ball .3 1.06 .33 .048 .038 .011 chrome
   ball 0 .83 .14 .145 .115 .31 ?car-paint $1f3f5c
   ball 0 .82 .13 .148 .05 .24 enamel #e9e4d6 @1
   rod 0 .945 .16 .032 .012 .032 chrome @1
   hull 0 .735 -.38 .125 .045 .34 leather-black =seat
   bar 0 .737 -.4 .003 .128 .004 leather-brown *7:0:0:.07 @2
   strut 0 .92 .44 0 .74 -.05 .022 steel-painted #17181a
   strut -.09 .74 -.05 -.1 .7 -.72 .014 steel-painted #17181a
   strut .09 .74 -.05 .1 .7 -.72 .014 steel-painted #17181a
   strut -.04 .86 .43 -.11 .2 .27 .016 steel-painted #17181a
   strut .04 .86 .43 .11 .2 .27 .016 steel-painted #17181a
   strut -.11 .2 .27 -.12 .2 -.28 .016 steel-painted #17181a
   strut .11 .2 .27 .12 .2 -.28 .016 steel-painted #17181a
   strut -.12 .2 -.28 -.1 .7 -.2 .016 steel-painted #17181a
   strut .12 .2 -.28 .1 .7 -.2 .016 steel-painted #17181a
   strut -.12 .3 -.2 -.12 .321 -.731 .018 steel-painted #17181a
   strut .12 .3 -.2 .12 .321 -.731 .018 steel-painted #17181a
   hull 0 .32 -.02 .17 .115 .25 aluminium =pillow
   log -.175 .33 .1 .085 .016 .085 chrome r90
   log .175 .33 .1 .085 .016 .085 chrome r90
   box 0 .52 .09 .15 .085 .085 aluminium
   box 0 .52 .09 .17 .005 .105 aluminium *5:0:.034 @1
   hull 0 .635 .09 .165 .04 .1 chrome =pillow
   ball -.13 .57 -.08 .045 .05 .06 chrome @1
   ball .13 .57 -.08 .045 .05 .06 chrome @1
   hull -.12 .56 -.24 .03 .1 .1 ?car-paint $1f3f5c =pillow
   hull .12 .56 -.24 .03 .1 .1 ?car-paint $1f3f5c =pillow
   strut -.08 .59 .17 -.15 .5 .3 .02 chrome
   strut .08 .59 .17 .15 .5 .3 .02 chrome
   strut -.15 .5 .3 -.18 .27 .2 .02 chrome
   strut .15 .5 .3 .18 .27 .2 .02 chrome
   strut -.18 .27 .2 -.18 .28 -.3 .02 chrome
   strut .18 .27 .2 .18 .28 -.3 .02 chrome
   limb-v -.18 .29 -.62 .044 .36 .044 chrome >-.2
   limb-v .18 .29 -.62 .044 .36 .044 chrome >-.2
   strut -.14 .34 -.68 -.12 .68 -.55 .024 chrome
   strut .14 .34 -.68 .12 .68 -.55 .024 chrome
   ball 0 .61 -.79 .085 .085 .27 ?car-paint $1f3f5c
   box 0 .655 -1.05 .045 .032 .035 plastic-gloss #a01c1c
   bar 0 .64 -1 .007 .12 .007 chrome @1
   strut 0 .64 -.99 0 .56 -1.075 .012 steel-painted #17181a
   ball -.13 .64 -1 .026 .026 .03 plastic-gloss #d98a24 @1
   ball .13 .64 -1 .026 .026 .03 plastic-gloss #d98a24 @1
   box 0 .54 -1.09 .09 .07 .004 enamel #f2f2ec t-16
   strut -.12 .22 -.1 -.23 .012 -.04 .011 steel-painted #17181a
   strut -.12 .24 .02 -.24 .25 0 .013 rubber
   strut .12 .24 .02 .24 .25 0 .013 rubber`},

 'sample.sphere':{id:240,title:'Substance on a stand',group:'Samples',size:[.4,0,.4],source:'',high:.48,parts:`
   box 0 .02 0 .2 .02 .2 ?walnut
   rod 0 .06 0 .06 .02 .06 walnut
   ball 0 .28 0 .2 .2 .2 ?marble-white`}
}
