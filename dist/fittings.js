// What rooms are fitted out with: counters, shelves full of goods, benches,
// altars, turnstiles. The rows join the table of dist/things.js like those of
// dist/wares.js and are read the same way. Two words more:
//   tops   [u, y, v, w, l]: the middle and the half sizes of a surface that
//          carries smaller things
//   joins  it is a piece of something longer, side by side with others, and may
//          be stretched a little to fill a wall
// What stands on a shelf is one line for a whole row of goods. From a distance
// a shelf shows its colours, near by every bottle.
export const fittings={
 // Counters. Customers stand ahead, those who serve behind.
 'counter.bar':{id:400,title:'Bar counter',group:'Shop',size:[0,[1.1,1.15],0],source:'Neufert: a stool of 75 to 80 cm stands before a counter of 110 to 115',high:1.12,joins:true,tops:[[0,1.12,-.03,.55,.24]],stands:[[-.3,-.7,0,'serve'],[.3,.72,180,'queue']],parts:`
   box 0 1.095 0 .6 .025 .325 ?walnut $5a3a24
   box 0 .53 .03 .6 .53 .2 painted-wood $33261d
   box 0 .58 .236 .165 .36 .008 painted-wood $4a3527 *3:.4
   box 0 .06 .235 .6 .06 .012 painted-wood #1e1712
   bar 0 .2 .36 .018 .6 .018 brass @1
   strut 0 .2 .36 0 .2 .23 .01 brass *2:.8 @2
   box 0 .5 -.19 .58 .012 .11 plastic-matte #3a3a38 @2`},
 'counter.zinc':{id:401,title:'Zinc bar',group:'Shop',size:[0,[1.1,1.15],0],source:'Neufert: a stool of 75 to 80 cm stands before a counter of 110 to 115',high:1.12,joins:true,tops:[[0,1.12,-.03,.55,.24]],stands:[[-.3,-.7,0,'serve'],[.3,.72,180,'queue']],parts:`
   box 0 1.1 0 .6 .02 .32 zinc
   bar 0 1.1 .32 .026 .6 .026 zinc
   box 0 .55 .03 .6 .53 .2 ?walnut $4a2c1a
   box 0 .62 .238 .52 .3 .01 ?oak $7a4e2c
   box 0 .62 .25 .44 .22 .006 brass o.9 @1
   box 0 .62 .252 .4 .2 .004 ?walnut $5a3620 @1
   box 0 .07 .24 .6 .07 .012 marble-dark
   bar 0 .19 .36 .02 .6 .02 brass @1
   strut 0 .19 .23 0 .19 .36 .01 brass *2:.9 @1`},
 'counter.stone':{id:402,title:'Marble counter',group:'Shop',size:[0,[1.1,1.15],0],source:'Neufert: a stool of 75 to 80 cm stands before a counter of 110 to 115',high:1.1,joins:true,tops:[[0,1.1,-.03,.55,.26]],stands:[[-.3,-.72,0,'serve'],[.3,.74,180,'queue']],parts:`
   box 0 1.08 0 .6 .02 .35 ?marble-white
   box 0 .53 .03 .6 .53 .24 ceramic-tile $d8e0d6
   box 0 1.03 .28 .6 .03 .012 brass
   box 0 .06 .275 .6 .06 .012 marble-dark
   bar 0 .19 .38 .018 .6 .018 stainless-steel @1
   strut 0 .19 .27 0 .19 .38 .009 stainless-steel *2:.9 @1`},
 'counter.shop':{id:403,title:'Shop counter',group:'Shop',size:[0,.915,0],source:'ADA 904.4.1: a counter for everybody is at most 91.5 cm high',high:.915,joins:true,tops:[[0,.915,0,.55,.24]],stands:[[0,-.65,0,'serve'],[0,.75,180,'queue']],parts:`
   box 0 .895 0 .6 .02 .31 ?oak
   box 0 .4475 .02 .6 .4275 .24 painted-wood $e4e0d6
   box 0 .05 .02 .58 .05 .25 plastic-matte #26282a
   box 0 .47 .262 .56 .35 .004 ?oak ~.3 @1
   box 0 .3 .02 .0015 .3 .262 plastic-matte #3a3a38 @2`},
 'counter.sushi':{title:'Counter of cypress wood',group:'Shop',high:1.15,joins:true,tops:[[0,.78,.2,.55,.14]],stands:[[0,-.62,0,'serve']],parts:`
   box 0 .76 .2 .6 .02 .22 ?pine $e6cfa0
   box 0 .4 .02 .6 .4 .05 pine $c9a878
   box 0 .93 -.1 .6 .02 .12 pine $e6cfa0
   box 0 .84 -.1 .6 .09 .1 painted-wood #2a211a
   box 0 1.12 -.12 .58 .004 .17 glass-tinted #5a6a66 @1
   pane 0 1.05 .02 .58 .1 .002 -
   box 0 .97 -.1 .56 .012 .1 ice #e6eef0
   ball 0 .995 -.1 .035 .016 .05 wax #c9482f|e8a07a|f0e6dc|b8372a|e9c46a|8a1f1c *13:.085 &.004 @1
   box 0 .985 -.02 .03 .002 .008 leaf #2f6a34 *13:.085 @2`},
 'counter.ramen':{title:'Ramen counter',group:'Shop',high:1.1,joins:true,tops:[[0,.77,.2,.55,.16]],stands:[[0,-.62,0,'serve']],parts:`
   box 0 .75 .2 .6 .02 .23 ?oak $a5744a
   box 0 .38 0 .6 .37 .05 ceramic-tile $8e2a1f
   box 0 .95 -.12 .6 .15 .1 ceramic-tile $8e2a1f
   box 0 1.085 -.12 .6 .015 .14 stainless-steel
   box 0 .06 .06 .6 .06 .012 concrete-cast
   rod -.42 .83 .06 .03 .06 .03 pine #c9a46a
   strut -.43 .86 .06 -.44 .99 .07 .0025 pine #e2c48e @1
   strut -.41 .86 .05 -.4 .99 .05 .0025 pine #e2c48e @1
   strut -.42 .86 .07 -.41 .985 .09 .0025 pine #e2c48e @1
   rod -.33 .82 .06 .022 .05 .022 glass-tinted #1c0f08
   rod -.33 .875 .06 .012 .008 .012 plastic-gloss #a8281e
   rod -.27 .81 .06 .022 .04 .022 porcelain #a8281e
   box .42 .815 .05 .06 .045 .04 plastic-matte #26282a @1
   box .42 .862 .05 .05 .004 .03 paper #f6f4ee @1`},
 // Glass cases. The goods lie behind the pane that customers look into.
 'case.pastry':{id:404,title:'Pastry case',group:'Shop',size:[0,[1.2,1.35],0],source:'',high:1.3,joins:true,tops:[[0,1.3,-.12,.55,.16]],stands:[[-.3,-.75,0,'serve'],[.3,.85,180,'queue']],parts:`
   box 0 .3 0 .6 .3 .36 ?painted-wood $2e2a26
   box 0 .06 .37 .58 .05 .006 plastic-matte #17181a
   box 0 .62 0 .6 .02 .37 marble-white
   box 0 1.285 -.12 .6 .012 .24 stainless-steel
   pane 0 .96 .3 .59 .33 .003 - t-14
   pane .597 .96 0 .003 .32 .3 -
   pane -.597 .96 0 .003 .32 .3 -
   box 0 .95 -.34 .59 .32 .008 mirror
   box 0 .95 -.045 .594 .006 .285 glass-clear #c9d6d2
   tube 0 1.262 .06 .55 .008 .012 -
   rod 0 .665 .12 .036 .025 .036 bread #e0a860|6a3a1c|f0e2c0|b8372a|d9a03a|efe6d8 *12:.092 *3:0:0:.12 &.005 %.95 @2
   ball 0 .695 .12 .014 .012 .014 wax #a8281e|f4efe4|3a1c10|6a8f3a *12:.092 *3:0:0:.12 @2 %.95
   ball 0 .985 .02 .05 .03 .036 bread #d99a4a|c98236|e9c27a *9:.12 *3:0:0:.13 &.006 %.92 @2
   box 0 .665 .12 .07 .025 .17 bread #e0a860|6a3a1c|f0e2c0|b8372a|d9a03a *7:.16 @-2
   ball 0 .985 .02 .075 .035 .18 bread #d99a4a|c98236|e9c27a *7:.16 @-2`},
 'case.deli':{id:405,title:'Counter for cheese and ham',group:'Shop',size:[0,[1.2,1.35],0],source:'',high:1.28,joins:true,tops:[[0,1.28,-.16,.55,.14]],stands:[[-.3,-.75,0,'serve'],[.3,.9,180,'queue']],parts:`
   box 0 .35 0 .6 .35 .4 ?stainless-steel
   box 0 .4 .405 .56 .2 .005 enamel $8f2a22
   box 0 .74 0 .6 .04 .4 stainless-steel
   box 0 1.265 -.16 .6 .012 .22 stainless-steel
   pane 0 1.02 .26 .59 .25 .003 - t-24
   tube 0 1.24 .04 .55 .008 .012 -
   rod 0 .83 .2 .11 .045 .11 wax #e2b85a|efe0b0|d99a3a|f2ead2|c98a34 *5:.235 &.01 @1
   box 0 .82 -.04 .1 .035 .07 wax #efdca0|e6c878|f4ecd6 *5:.235 &.012 @1
   log 0 .84 -.04 .045 .11 .045 skin #a8483a|8a2f28|c98a74 *5:.235 &.01 %.7 @1
   box 0 .905 .2 .035 .02 .002 paper #f4efe0 *5:.235 @2
   box 0 .83 .06 .55 .05 .24 wax #dcae62 @-1`},
 'case.gelato':{title:'Counter of ice cream',group:'Shop',high:1.25,joins:true,tops:[[0,1.25,-.2,.55,.12]],stands:[[-.3,-.78,0,'serve'],[.3,.92,180,'queue']],parts:`
   box 0 .45 0 .6 .45 .42 ?enamel $f1ece2
   box 0 .5 .425 .5 .26 .004 enamel $d97a8a
   box 0 .93 0 .6 .03 .42 stainless-steel
   box 0 1.235 -.2 .6 .012 .18 stainless-steel
   pane 0 1.1 .3 .59 .17 .003 - t-20
   box 0 .955 .06 .088 .012 .15 stainless-steel *6:.196 *2:0:0:.32 @2
   ball 0 .975 .06 .08 .055 .14 foam #f0a6b4|f4ead0|7a4a2c|c9dca0|e8d27a|b8372a|f4f0e8|a9cfe0|5a3626 *6:.196 *2:0:0:.32 &.004
   box 0 1.05 .19 .03 .03 .002 paper #f4efe0 *6:.196 @2
   pane .597 1.09 -.04 .003 .145 .34 -
   pane -.597 1.09 -.04 .003 .145 .34 -
   strut 0 .95 -.36 0 1.23 -.36 .012 stainless-steel *2:1.12 @1`},
 'case.sushi':{title:'Case of fish',group:'Shop',high:1.2,joins:true,parts:`
   box 0 .4 0 .6 .4 .35 pine $d9bc8a
   box 0 .84 0 .6 .04 .35 ice #e6eef0
   pane 0 1.02 .28 .59 .16 .003 -
   box 0 1.19 0 .6 .01 .3 glass-clear #c9d6d2
   box 0 .905 .05 .05 .025 .1 wax #c9482f|e8a07a|f0e6dc|8a1f1c *10:.115 &.006`},
 // Along the wall behind a counter.
 'shelf.bottles':{id:410,title:'Shelf of bottles',group:'Shelves',size:[0,0,0],source:'',high:2.2,joins:true,stands:[[0,.6,0,'serve']],parts:`
   box 0 .45 .05 .5 .45 .2 ?walnut $4a3222
   box 0 .92 .06 .5 .02 .22 ?walnut $5a3c28
   box 0 1.56 -.14 .49 .6 .006 mirror
   box 0 1.56 0 .012 .62 .14 ?walnut $4a3222 *2:.976
   box 0 1.435 -.02 .48 .008 .11 glass-clear #a9bdb6 *2:0:.4
   box 0 2.19 0 .5 .02 .16 ?walnut $4a3222
   tube 0 2.155 .08 .46 .006 .008 -
   box 0 1.06 -.03 .45 .11 .04 glass-tinted #3a4a24 @-1
   box 0 1.36 -.03 .45 .1 .04 glass-tinted #6a3a14 @-1
   box 0 1.75 -.03 .45 .1 .04 glass-tinted #c9b88a @-1
   rod 0 1.035 -.02 .036 .095 .036 glass-tinted #16240f|3a1c10|101214|5a4a1c|16240f *10:.092 &.006 %.95 @1
   rod 0 1.17 -.02 .028 .04 .028 glass-tinted #16240f|3a1c10|101214|5a4a1c|16240f *10:.092 &.006 %.95 >.55 @2
   rod 0 1.02 -.02 .0368 .035 .0368 paper #ece5d2|8a1f1c|e8d6a0|1c2a44 *10:.092 &.006 %.95 @2
   rod 0 1.325 -.02 .035 .082 .035 glass-clear #c98a3a|b5541c|dfe6e2|8a4a14|cfe0d8 *10:.092 &.006 %.93 @1
   rod 0 1.44 -.02 .02 .035 .02 glass-clear #c98a3a|b5541c|dfe6e2|8a4a14|cfe0d8 *10:.092 &.006 %.93 >.4 @2
   rod 0 1.315 -.02 .0358 .03 .0358 paper #f0ead8|1c1d1f|b88a2a *10:.092 &.006 %.93 @2
   rod 0 1.72 -.02 .033 .075 .033 glass-tinted #2a4a34|8a1f2a|1c2c4a|c9a23a|e9e2d0 *10:.092 &.006 %.9 @1
   rod 0 1.83 -.02 .02 .035 .02 glass-tinted #2a4a34|8a1f2a|1c2c4a|c9a23a|e9e2d0 *10:.092 &.006 %.9 >.4 @2
   box 0 .45 .252 .235 .38 .004 ?walnut $5a3c28 *2:.5
   ball 0 .5 .262 .012 .012 .012 brass *2:.09 @1`},
 'shelf.glasses':{title:'Shelf of cups and glasses',group:'Shelves',high:2.1,joins:true,stands:[[0,.6,0,'serve']],parts:`
   box 0 .45 .05 .5 .45 .2 ?painted-wood $e6e2d8
   box 0 .92 .06 .5 .02 .22 marble-white
   box 0 .45 .252 .235 .38 .004 ?painted-wood $d8d4ca *2:.5
   box 0 1.68 0 .5 .012 .15 ?oak *3:0:.33
   strut 0 1.35 .13 0 1.2 -.14 .008 steel-painted #1c1d1f *2:.8 @1
   rod 0 .976 .02 .034 .036 .034 porcelain #f3f1ea|f3f1ea|c9d6d2 *9:.1 *2:0:0:.09 &.006 %.92 @1
   rod 0 2.05 0 .055 .028 .055 porcelain #e9dcc0|8fa39a|f3f1ea *7:.13 >-.35 &.008 %.85 @1
   rod 0 1.4 .02 .034 .045 .034 glass-clear #dfe8e4 *9:.1 *2:0:0:.09 &.006 %.9 @1
   rod 0 1.74 .02 .045 .05 .045 porcelain #e9dcc0|8fa39a|c46a3a|f3f1ea *8:.115 &.008 %.88 @1
   box 0 .976 .02 .46 .035 .09 porcelain #f3f1ea @-1
   box 0 1.4 .02 .46 .04 .09 porcelain #d9dedb @-1`},
 'shelf.sake':{title:'Shelf of sake bottles',group:'Shelves',high:2,joins:true,parts:`
   box 0 1 -.13 .5 1 .01 ?pine $6a4a30
   box 0 1 .02 .015 1 .16 ?pine $5a3c26 *2:.97
   box 0 1 .02 .485 .012 .16 ?pine $5a3c26 *5:0:.49
   rod 0 .67 .03 .052 .15 .052 glass-tinted #2a4a24|3a2414|1c3a44|2a4a24 *8:.115 *3:0:.49 &.004 %.95 @1
   rod 0 .865 .03 .02 .045 .02 glass-tinted #2a4a24|3a2414|1c3a44|2a4a24 *8:.115 *3:0:.49 &.004 %.95 @2
   box 0 .66 .083 .032 .08 .002 paper #f4efe0|e9dcc0|c81a24|f4efe0 *8:.115 *3:0:.49 &.004 %.95 @1
   box 0 .69 .03 .45 .16 .05 glass-tinted #2a3a20 *3:0:.49 @-1`},
 'shelf.goods':{id:411,title:'Shelf of groceries',group:'Shelves',size:[1,0,0],source:'',high:2,joins:true,stands:[[0,.75,180,'look']],parts:`
   box 0 1 -.2 .5 1 .012 steel-painted $e6e4de
   box 0 .08 0 .5 .08 .22 steel-painted $d0cec8
   box 0 .17 0 .49 .012 .22 steel-painted $f0eee8
   box 0 1.085 -.02 .49 .01 .19 steel-painted $f0eee8 *4:0:.357
   box 0 .2 .222 .49 .018 .002 plastic-gloss #e9d24a @1
   box 0 1.095 .172 .49 .018 .002 plastic-gloss #f4f2ea *4:0:.357 @1
   box 0 .34 .03 .47 .15 .15 cardboard #c9803a|3a5a8a|b8372a @-2
   box 0 .7 .01 .47 .11 .13 cardboard #a83a30|c9a03a|3a7a5a @-2
   box 0 1.05 .01 .47 .1 .13 cardboard #3a6a8a|b8433a @-2
   box 0 1.41 .01 .47 .11 .13 cardboard #d9c07a|7a5a9a @-2
   box 0 1.75 .01 .47 .1 .13 cardboard #4a7a4a|c9803a @-2
   box 0 .31 .05 .055 .125 .13 cardboard #d98a2a|2f5f9a|e9e2d0|b8372a|4a7a3a *8:.118 &.004 ^.3 @2 %.94
   box 0 .265 .1815 .04 .03 .001 paper #f4f2ea|e9d24a|1c2a44|c8281e *8:.118 @2 %.8
   hull 0 .665 .03 .061 .1 .075 plastic-gloss #b8372a|e9d24a|2f8a5a|e98a2a|3a5a9a|f0ece0 =pillow *7:.135 &.01 t-6 @2 %.95
   rod 0 .972 .04 .037 .055 .037 aluminium #c84a3a|3a7a4a|e2c04a|d8d6cd|3a5a8a *12:.08 *2:0:0:.085 @2 %.95
   rod 0 .972 .0825 .0374 .026 .0374 paper #f4f2ea|1c2a44|e2c04a|a8242a *12:.08 @2 %.9
   box 0 1.384 .02 .035 .11 .12 cardboard #f0ece0|d95a3a|3a8a7a|e9b84a|5a4a8a *12:.079 &.003 ^.35 @2 %.93
   rod 0 1.715 .04 .036 .078 .036 plastic-gloss #e8e4da|d9a03a|b8372a|4a8ab0 *11:.086 *2:0:0:.09 @2 %.9
   rod 0 1.815 .085 .015 .022 .015 plastic-gloss #f4f2ea|b8372a|2f5f9a *11:.086 @2 %.9`},
 gondola:{id:412,title:'Supermarket shelves',group:'Shelves',size:[1,0,0],source:'',high:1.5,joins:true,stands:[[0,.95,180,'look'],[0,-.95,0,'look']],parts:`
   box 0 .75 0 .5 .75 .015 steel-painted $e6e4de
   box 0 .08 0 .5 .08 .42 steel-painted $c9c7c0
   box 0 .17 0 .49 .012 .42 steel-painted $f0eee8
   box 0 .55 0 .49 .01 .36 steel-painted $f0eee8
   box 0 .88 0 .49 .01 .33 steel-painted $f0eee8
   box 0 1.2 0 .49 .01 .3 steel-painted $f0eee8
   box 0 .56 0 .49 .018 .362 plastic-gloss #f4f2ea @1
   box 0 .32 0 .47 .13 .38 cardboard #c9803a|3a5a8a|d9c49a @-2
   box 0 .68 0 .47 .1 .32 cardboard #3f7a5a|c9a03a|a83a30 @-2
   box 0 .96 0 .47 .06 .29 cardboard #b8433a|3a6a8a @-2
   box 0 1.3 0 .47 .08 .26 cardboard #e2c56a|7a5a9a @-2
   box 0 .3 0 .056 .12 .1 cardboard #d98a2a|2f5f9a|e9e2d0|b8372a|4a7a3a *8:.118 *2:0:0:.56 &.004 ^.3 @2 %.94
   hull 0 .665 0 .052 .1 .06 plastic-gloss #e9d24a|f4f0e4|2f6a8a|b8372a|7a5a9a =pillow *9:.106 *2:0:0:.5 &.008 @2 %.94
   rod 0 .945 0 .036 .055 .036 aluminium #c84a3a|3a7a4a|e2c04a|d8d6cd|3a5a8a *12:.08 *2:0:0:.46 @2 %.95
   rod 0 .945 0 .036 .055 .036 aluminium #c84a3a|3a7a4a|e2c04a|d8d6cd|3a5a8a *12:.08 *2:0:0:.3 @2 %.95
   rod 0 .945 0 .0364 .026 .0364 paper #f4f2ea|1c2a44|e2c04a|a8242a *12:.08 *2:0:0:.46 @2 %.9
   box 0 1.31 0 .05 .095 .07 plastic-gloss #f0ece0|d95a3a|3a8a7a|e9b84a|5a4a8a *9:.106 *2:0:0:.4 &.004 ^.4 @2 %.93`},
 'gondola.low':{title:'Low shelves of a konbini',group:'Shelves',high:1.35,joins:true,stands:[[0,.95,180,'look'],[0,-.95,0,'look']],parts:`
   box 0 .68 0 .5 .67 .012 steel-painted $f0eee8
   box 0 .06 0 .5 .06 .4 steel-painted $dcdad4
   box 0 .15 0 .49 .01 .4 steel-painted $f6f4ee
   box 0 .5 0 .49 .008 .34 steel-painted $f6f4ee
   box 0 .8 0 .49 .008 .31 steel-painted $f6f4ee
   box 0 1.08 0 .49 .008 .28 steel-painted $f6f4ee
   box 0 .3 0 .47 .12 .36 plastic-gloss #e0a23a|b8372a|2a5a9a @-2
   box 0 .6 0 .47 .08 .3 plastic-gloss #c84a3a|f4d84a|3a9a6a @-2
   box 0 .89 0 .47 .07 .27 plastic-gloss #3a8a9a|e9622a @-2
   box 0 1.15 0 .47 .055 .24 plastic-gloss #e9d86a|b83a5a @-2
   rod 0 .27 0 .055 .1 .055 paper #e0a23a|b8372a|f0ece0|3a7a4a|2a5a9a >-.18 *8:.118 *2:0:0:.6 &.005 @2 %.95
   rod 0 .27 0 .055 .1 .055 paper #e0a23a|b8372a|f0ece0|3a7a4a|2a5a9a >-.18 *8:.118 *2:0:0:.36 &.005 @2 %.95
   hull 0 .61 0 .056 .095 .055 plastic-gloss #c84a3a|f4d84a|3a9a6a|e98ab0|f4f2ea|2a5a9a =pillow *8:.118 *2:0:0:.48 &.008 t-4 @2 %.95
   box 0 .895 0 .038 .08 .05 plastic-gloss #3a8aba|f4f2ea|e9622a|8ac04a|e9c84a *12:.08 *2:0:0:.44 &.004 ^.3 @2 %.95
   box 0 1.12 0 .044 .03 .07 plastic-gloss #e9d86a|b83a5a|f4f2ea|4a6ab0|d98a3a|7a3a1c *10:.096 *2:0:0:.32 &.006 @2 %.93`},
 'shelf.pharmacy':{id:413,title:'Pharmacy shelf',group:'Shelves',size:[1,0,0],source:'',high:2.2,joins:true,stands:[[0,.75,180,'look']],parts:`
   box 0 1.1 -.16 .5 1.1 .01 ?painted-wood $f2f1ec
   box 0 1.1 0 .012 1.1 .17 ?painted-wood $f2f1ec *2:.976
   box 0 .22 .01 .488 .22 .16 ?painted-wood $e6e6e0
   box 0 .22 .172 .235 .2 .004 ?painted-wood $f6f5f0 *2:.48 @1
   box 0 1.205 0 .488 .008 .16 glass-clear #c9d9d4 *6:0:.3
   box 0 2.17 0 .5 .03 .18 plastic-gloss $3f9a5a
   tube 0 2.125 .1 .46 .006 .008 -
   box 0 1.32 0 .46 .8 .1 paper #dfe6e4 @-2
   box 0 .55 .02 .03 .08 .09 paper #f4f4f0|bcd6ea|f0e2c0|9ac9a4|e6b4b0 *14:.067 &.003 ^.4 @2 %.93
   box 0 .84 .02 .04 .075 .09 paper #f4f4f0|e0a0a0|a4c4e4|f4e4a0 *11:.086 &.003 ^.4 @2 %.93
   rod 0 1.13 .03 .027 .07 .027 plastic-gloss #f4f4f0|e8c46a|7ab0c9|f4f4f0 *13:.072 &.003 ^.3 @2 %.92
   box 0 1.43 .02 .035 .07 .08 paper #c9e0d0|f4f4f0|e4c0d4|f4f4f0 *12:.079 &.003 ^.4 @2 %.92
   box 0 1.73 .02 .05 .065 .09 paper #f4f4f0|9ab8dc|f0dcb0 *9:.105 &.003 ^.3 @2 %.9
   rod 0 2.02 .02 .035 .06 .035 porcelain #f4f2ea|e4e8ea *11:.087 &.003 @2 %.85`},
 'fridge.drinks':{id:414,title:'Drinks fridge',group:'Shop',size:[0,2,0],source:'',high:2,joins:true,stands:[[0,.85,180,'look']],parts:`
   box 0 1 -.34 .4 1 .02 enamel $e9e9e4
   box 0 1 -.02 .02 1 .34 enamel $e9e9e4 *2:.76
   box 0 .1 0 .4 .1 .34 plastic-matte $2a2c2e
   box 0 1.93 0 .4 .07 .34 enamel $e9e9e4
   pane 0 1.03 .335 .35 .8 .003 -
   box 0 1.03 .345 .025 .83 .012 aluminium *2:.73
   box .33 1.05 .37 .01 .22 .012 aluminium @1
   tube -.345 1.03 .3 .008 .78 .01 -
   box 0 1.09 0 .37 .006 .28 aluminium *4:0:.36 @1
   rod 0 .311 .165 .033 .11 .033 plastic-gloss #e8743a|3a9a4a|f4f2ea|2a5ab0|c8281e *9:.08 &.003 @1 %.96
   rod 0 .67 .165 .033 .105 .033 plastic-gloss #f4e04a|7a3a1c|3aa0c0|f4f2ea|4a8a3a *9:.08 &.003 @1 %.96
   rod 0 1.02 .165 .033 .1 .033 glass-tinted #2a5a2a|6a3a14|c9b88a|1c4a3a *9:.08 &.003 @1 %.95
   rod 0 1.339 .16 .032 .062 .032 aluminium #c8281e|e8e4da|2a5ab0|4a8a3a|e8b43a *10:.073 &.002 @1 %.96
   rod 0 .311 .075 .033 .11 .033 plastic-gloss #e8743a|3a9a4a|f4f2ea|2a5ab0|c8281e *9:.08 &.003 @2 %.96
   rod 0 .67 .075 .033 .105 .033 plastic-gloss #f4e04a|7a3a1c|3aa0c0|f4f2ea|4a8a3a *9:.08 &.003 @2 %.96
   rod 0 1.02 .075 .033 .1 .033 glass-tinted #2a5a2a|6a3a14|c9b88a|1c4a3a *9:.08 &.003 @2 %.95
   rod 0 1.339 .08 .032 .062 .032 aluminium #c8281e|e8e4da|2a5ab0|4a8a3a|e8b43a *10:.073 &.002 @2 %.96
   rod 0 1.459 .16 .032 .058 .032 aluminium #e8e4da|2a5ab0|c8281e|e8b43a|4a8a3a *10:.073 @2 %.8
   rod 0 1.72 .16 .031 .082 .031 plastic-gloss #f4f2ea|e8b43a|c8281e|3aa0c0 *10:.074 &.003 @1 %.93
   box 0 .67 .1 .34 .1 .14 plastic-gloss #c9603a|3a7ab0|4a8a3a|c8b04a *4:0:.35 @-1`},
 'fridge.open':{id:415,title:'Open cooler',group:'Shop',size:[0,2,0],source:'',high:2,joins:true,stands:[[0,1,180,'look']],parts:`
   box 0 .2 .05 .5 .2 .42 enamel $f0efea
   box 0 1 -.38 .5 1 .03 enamel $f0efea
   box 0 1.93 -.08 .5 .07 .32 enamel $f0efea
   tube 0 1.855 .18 .47 .008 .012 -
   box 0 .41 .06 .49 .01 .38 stainless-steel
   box 0 .8 -.08 .49 .008 .26 stainless-steel
   box 0 1.14 -.1 .49 .008 .24 stainless-steel
   box 0 1.48 -.12 .49 .008 .22 stainless-steel
   box 0 .4825 .1 .065 .03 .1 plastic-gloss #f4f2ea|e9d24a|4a8a3a|c84a3a *7:.14 *2:0:0:.24 *2:0:.065 &.004 @2 %.95
   box 0 .867 -.02 .055 .028 .08 plastic-gloss #e98a4a|f4f2ea|8ab04a|b83a3a *8:.12 *2:0:.062 *2:0:0:.18 &.004 @2 %.95
   box 0 1.199 -.04 .06 .05 .07 plastic-gloss #f4f2ea|3a7ab0|e9c84a *8:.122 *2:0:0:.17 &.004 ^.3 @2 %.94
   rod 0 1.57 -.02 .032 .075 .032 plastic-gloss #f4f2ea|e9a04a|c8504a|6aa84a *12:.08 *2:0:0:.08 @2 %.94
   box 0 .49 .08 .47 .07 .3 plastic-gloss #c9b04a @-2
   box 0 .867 -.06 .47 .06 .2 plastic-gloss #c8704a @-2
   box 0 1.198 -.06 .47 .05 .18 plastic-gloss #e4e2d8 @-2
   box 0 1.57 -.04 .47 .07 .16 plastic-gloss #7aa04a @-2`},
 'rack.magazines':{id:416,title:'Rack of magazines',group:'Shelves',size:[1,0,0],source:'',high:1.45,joins:true,stands:[[0,.65,180,'look']],parts:`
   box 0 .7 -.16 .5 .7 .012 steel-painted $dcdad4
   box -.24 .86 -.1735 .2 .3 .0015 paper #d8323a|f4d84a|3a7ab0|f7f4ea|e98ab0
   box .24 .86 -.1735 .2 .3 .0015 paper #3a9a7a|f7f4ea|e9622a|2a5ab0|f4d84a
   box 0 1.04 -.176 .15 .05 .001 paper #ffffff|1c1d1f|c8281e *2:.48 @1
   ball 0 .82 -.176 .11 .11 .001 paper #f0b040|e8e2d0|6ab0c9|c8281e *2:.48 @1
   box 0 .62 -.176 .15 .008 .001 paper #2a2c30|ffffff *2:.48 *2:0:.03 @1
   box 0 .7 0 .008 .7 .18 steel-painted $dcdad4 *2:.98
   box 0 .06 0 .5 .06 .18 steel-painted $c9c7c0
   box 0 .75 .05 .49 .008 .14 steel-painted $e6e4de t22 *3:0:.33
   box 0 .28 .08 .1 .14 .006 paper #d8323a|f4d84a|3a7ab0|f0ece0|e98ab0|2a2c30 *4:.24 &.006 t-20 %.95
   box 0 .62 .06 .1 .14 .006 paper #f0ece0|3a9a7a|e9622a|1c1d1f|c9a0d0 *4:.24 &.006 t-20 %.95
   box 0 .96 .04 .1 .14 .006 paper #2a5ab0|f4f2ea|b8372a|e9c04a *4:.24 &.006 t-20 %.95
   box 0 1.262 .045 .1 .13 .006 paper #e4e0d4|d8323a|6ab0c9|f4d84a *4:.24 &.006 t-20 %.95`},
 'shelf.bread':{id:417,title:'Shelf of bread',group:'Shelves',size:[0,0,0],source:'',high:2,joins:true,stands:[[0,.65,0,'serve']],parts:`
   box 0 .4 .02 .5 .4 .2 ?painted-wood $5a4634
   box 0 1.4 -.17 .5 .6 .012 ?oak ~.3
   box 0 1.4 0 .014 .6 .18 ?oak *2:.972
   box 0 .84 .03 .49 .014 .2 ?oak
   box 0 1.22 .03 .48 .012 .18 ?oak t10
   box 0 1.6 .03 .48 .012 .18 ?oak t10
   box 0 1.99 0 .5 .014 .19 ?oak
   ball 0 .915 .05 .11 .065 .1 bread *4:.235 &.01 @1
   ball 0 1.29 .05 .075 .05 .13 bread #c98236|a8662a|dca45a *6:.158 &.01 @1 %.94
   ball 0 1.665 .05 .07 .042 .07 bread #d99a4a|b8762e|e0b878 *6:.155 *2:0:0:.13 &.01 @1 %.92
   box 0 .915 .05 .46 .06 .1 bread @-1
   box 0 1.29 .05 .45 .045 .13 bread @-1
   strut 0 1.31 .1 0 1.335 .16 .0015 paper #f0e6d0 *6:.158 @2`},
 'shelf.wine':{id:418,title:'Wine rack',group:'Shelves',size:[0,0,0],source:'',high:2.1,joins:true,stands:[[0,.7,180,'look']],parts:`
   box 0 1.05 -.15 .5 1.05 .008 ?oak ~.3
   box 0 1.05 0 .014 1.05 .16 ?oak *3:.486
   box 0 1.05 0 .49 .012 .16 ?oak *6:0:.41
   log 0 .69 .03 .037 .12 .037 glass-tinted #16240f|2a3d1c|101214 *10:.0965 *4:0:.41 &.002 @2 %.93
   log 0 .748 .03 .037 .12 .037 glass-tinted #16240f|2a3d1c|101214 *9:.0965 *4:0:.41 &.002 @2 %.8
   log 0 .69 .152 .0145 .012 .0145 lead #6a1c22|1c2a44|b88a2a|6a1c22 *10:.0965 *4:0:.41 &.002 @2 %.93
   log 0 .748 .152 .0145 .012 .0145 lead #6a1c22|1c2a44|b88a2a|6a1c22 *9:.0965 *4:0:.41 &.002 @2 %.8
   log 0 .715 .06 .05 .1 .06 glass-tinted #1c2814|3a2014|101214 *6:.16 *4:0:.41 @-2
   rod 0 1.76 .02 .036 .11 .036 glass-tinted #16240f|2a3d1c|4a1218 *10:.0965 @2 %.9
   rod 0 1.9 .02 .024 .03 .024 glass-tinted #16240f|2a3d1c|4a1218 *10:.0965 >.4 @2 %.9
   rod 0 1.75 .02 .0365 .045 .0365 paper #ece5d2 *10:.0965 @2 %.9
   rod 0 1.78 .02 .045 .13 .045 glass-tinted #1c2814|2a3d1c|4a1218 *7:.13 >.45 @-2`},
 'shelf.books.shop':{title:'Bookshop shelf',group:'Shelves',high:2.2,joins:true,stands:[[0,.75,180,'look']],parts:`
   box 0 1.1 -.15 .5 1.1 .01 ?oak ~.3
   box 0 1.1 0 .013 1.1 .16 ?oak *2:.974
   box 0 .05 .02 .487 .05 .15 ?oak ~.3
   box 0 1.145 0 .487 .012 .16 ?oak *7:0:.345
   box 0 1.1225 -.01 .46 .12 .1 linen #7a5a48 *6:0:.345 @-2
   box 0 .245 0 .0155 .122 .095 linen #7a2f2a|25384f|c7b48a|39543f|8a6a3c|e2dcc8|1e1f22 *29:.0335 ^.3 &.002 @2 %.96
   box 0 .59 0 .0155 .122 .095 paper #b8472f|e8e2d2|2d4a5c|d0a640|5b6b4f|8f2d38 *29:.0335 ^.35 &.002 @2 %.94
   box 0 .935 0 .0155 .122 .095 linen #33465e|a9947a|6b2a24|d8cfb9|46603f|c4793a *29:.0335 ^.3 &.002 @2 %.96
   box 0 1.28 0 .0155 .122 .095 paper #e6dfcd|a63d2c|40586c|c9a227|3a3b40|7d8f63 *29:.0335 ^.35 &.002 @2 %.93
   box 0 1.625 .06 .075 .115 .012 paper #d95a3a|f0e6cc|3a6a8a|e9c04a|2a2c30|8ab09a *5:.185 &.006 t-10 @2
   box 0 1.965 0 .0155 .115 .095 linen #5a2b28|d6cbb0|274059|8d7746|324b3b|b9553a *29:.0335 ^.3 &.002 @2 %.9`},
 'table.books':{id:419,title:'Table of new books',group:'Shelves',size:[0,0,0],source:'',high:.98,stands:[[0,.85,180,'look'],[0,-.85,0,'look']],parts:`
   box 0 .74 0 .75 .02 .45 ?oak
   box 0 .66 0 .7 .06 .4 ?oak ~.35
   box 0 .32 0 .035 .32 .035 ?oak *2:1.38 *2:0:0:.78
   box 0 .2 0 .68 .012 .38 ?oak ~.4 @1
   box 0 .8 0 .078 .045 .11 paper #d95a3a|f0e6cc|3a6a8a|e9c04a|2a2c30|8ab09a|b83a5a|f4f0e4 *8:.18 *3:0:0:.27 &.01 ^.75 @1 %.95
   box 0 .8 0 .7 .035 .4 paper #c9a88a @-1
   box 0 .92 0 .075 .11 .006 paper #2f6d7a|e9c04a *2:.7 t-12 @1`},
 'shelf.clothes':{id:420,title:'Wall of clothes',group:'Shelves',size:[0,0,0],source:'',high:2.2,joins:true,stands:[[0,.75,180,'look']],parts:`
   box 0 1.1 -.2 .5 1.1 .012 ?oak ~.3
   box 0 1.1 0 .014 1.1 .21 ?oak *2:.972
   box 0 .22 0 .488 .012 .2 ?oak *2:0:.36
   box 0 1.86 0 .488 .012 .2 ?oak
   box 0 .22 0 .488 .012 .2 ?oak
   bar 0 1.72 .02 .012 .488 .012 chrome
   box 0 1.22 .02 .44 .42 .17 cotton #5a5a58 @-1
   hull 0 1.25 .02 .026 .42 .2 cotton #22262b|d9d4c8|6d2d2f|35506b|b58b52|7e8c74|e7e3da|1c1d1f =garment *14:.064 ^-.4 &.006 @1 %.94
   beam 0 1.64 .15 0 1.7 .02 .004 beech *14:.064 @1 %.94
   beam 0 1.64 -.11 0 1.7 .02 .004 beech *14:.064 @2 %.94
   hull 0 1.925 .02 .13 .055 .15 cotton #c9c4b8|35506b|7a2f2a|e7e3da =pillow *3:.3 &.01 ^.3 @1
   hull 0 .3 .02 .13 .065 .15 denim =pillow *3:.3 &.01 ^.4 @1
   hull 0 .47 .02 .13 .055 .15 wool-carpet #7e8c74|b58b52|d9d4c8 =pillow *3:.3 &.01 ^.3 @1`},
 'table.clothes':{id:421,title:'Table of folded clothes',group:'Shelves',size:[0,0,0],source:'',high:.95,stands:[[0,.8,180,'look'],[0,-.8,0,'look']],parts:`
   box 0 .76 0 .7 .02 .4 ?oak
   box 0 .37 0 .025 .37 .025 steel-painted #1c1d1f *2:1.32 *2:0:0:.72
   box 0 .28 0 .66 .012 .36 ?oak ~.35
   hull 0 .81 0 .125 .032 .155 cotton #e7e3da|35506b|7a2f2a|1c1d1f|b58b52|7e8c74|c9c4b8 =pillow *5:.27 *2:0:0:.36 &.012 @1
   hull 0 .87 0 .122 .03 .15 cotton #e7e3da|35506b|7a2f2a|1c1d1f|b58b52|7e8c74|c9c4b8 =pillow *5:.27 *2:0:0:.36 &.014 @1 %.7
   box 0 .84 0 .64 .05 .34 cotton #a8a090 @-1
   box 0 .36 0 .13 .07 .16 denim *4:.31 *2:0:0:.35 &.012 ^.4 @1`},
 mannequin:{id:422,title:'Shop mannequin',group:'Shop',size:[0,[1.75,1.9],0],source:'',high:1.84,parts:`
   rod 0 .008 0 .17 .008 .17 stainless-steel
   limb .092 .3 .03 .05 .29 .058 enamel $e9e4da >.3 b.12
   limb -.092 .3 -.02 .05 .29 .058 enamel $e9e4da >.3 b.12
   limb .088 .74 .014 .084 .29 .094 ?cotton $2f3c52 >-.3
   limb -.088 .74 -.006 .084 .29 .094 ?cotton $2f3c52 >-.3
   limb 0 1.0 0 .17 .16 .112 ?cotton $2f3c52 >.2
   limb 0 1.28 0 .158 .25 .108 cotton $c9b88a >-.18
   limb-u 0 1.44 -.004 .205 .056 .062 cotton $c9b88a
   limb .222 1.27 -.004 .046 .2 .05 cotton $c9b88a >.22 r90 t-5
   limb -.222 1.27 -.004 .046 .2 .05 cotton $c9b88a >.22 r90 t5
   limb .245 .97 .045 .033 .155 .034 enamel $e9e4da >.25 t-16
   limb -.245 .97 .02 .033 .155 .034 enamel $e9e4da >.25 t-6
   limb 0 1.55 0 .048 .075 .052 enamel $e9e4da
   limb 0 1.7 .014 .076 .122 .094 enamel $e9e4da >-.15`},
 'mirror.tall':{id:423,title:'Standing mirror',group:'Shelves',size:[.4,1.75,0],source:'',high:1.75,parts:`
   box 0 .847 0 .21 .85 .014 ?oak t-6
   box 0 .848 .012 .185 .82 .006 mirror t-6
   strut .17 1.4 -.08 .17 0 -.42 .014 ?oak
   strut -.17 1.4 -.08 -.17 0 -.42 .014 ?oak`},
 cabin:{title:'Fitting room',group:'Shop',high:2.1,joins:true,parts:`
   box 0 1.05 -.48 .5 1.05 .012 ?painted-wood $e6e0d4
   box 0 1.05 0 .018 1.05 .49 ?painted-wood $e6e0d4 *2:.98
   bar 0 2.02 .46 .014 .49 .014 brass
   box -.32 1.08 .46 .03 .932 .035 velvet $7a2a34 *5:.085
   box 0 .45 -.35 .4 .02 .12 ?oak
   box 0 1.2 -.465 .25 .6 .004 mirror @1`},
 'shelf.shoes':{id:424,title:'Wall of shoes',group:'Shelves',size:[0,0,0],source:'',high:2.1,joins:true,stands:[[0,.75,180,'look']],parts:`
   box 0 1.05 -.14 .5 1.05 .012 ?painted-wood $e8e3d8
   box 0 .2 0 .5 .2 .15 ?painted-wood $d8d2c6
   box 0 1.22 .02 .48 .01 .14 ?oak t8 *5:0:.32
   limb-v 0 1.268 .035 .033 .026 .108 leather-brown #1c1d1f|7a4a2a|c9c4b4|2f3c52|8a2f2a|e4e0d6 *2:.08 *3:.31 *5:0:.32 &.003 t6 @1
   limb 0 1.3 -.032 .031 .046 .038 leather-brown #1c1d1f|7a4a2a|a8a298|2f3c52|5a3420|e4e0d6 *2:.08 *3:.31 *5:0:.32 &.003 @2
   box 0 1.24 .035 .031 .007 .108 rubber #e4e0d6|2a2420 *2:.08 *3:.31 *5:0:.32 t6 @2
   box 0 1.27 .03 .43 .03 .1 leather-brown *5:0:.32 @-1`},
 'bench.shop':{id:425,title:'Upholstered bench',group:'Seats',size:[0,[.43,.485],0],source:'ADA 903.5: the seat of a bench lies 43 to 48.5 cm high',high:.45,seats:[[-.3,.45,0,0],[.3,.45,0,0]],parts:`
   hull 0 .39 0 .6 .06 .225 ?leather-brown $a8764a =pillow
   box 0 .31 0 .57 .02 .2 ?oak
   box 0 .15 0 .02 .15 .02 ?oak *2:1.06 *2:0:0:.34`},
 vitrine:{id:426,title:'Jewellery case',group:'Shop',size:[0,[.9,1],0],source:'',high:.95,joins:true,tops:[[0,.95,-.12,.5,.1]],stands:[[-.3,-.7,0,'serve'],[.3,.75,180,'look']],parts:`
   box 0 .33 0 .6 .33 .28 ?walnut $e9e4d8
   box 0 .68 0 .58 .012 .26 velvet $24304a
   pane 0 .94 0 .59 .005 .27 -
   pane 0 .81 .272 .59 .13 .003 -
   box 0 .81 0 .006 .135 .006 brass *2:1.18 *2:0:0:.54
   box 0 .81 -.27 .59 .13 .006 ?walnut $e9e4d8
   tube 0 .925 .255 .55 .004 .006 -
   box 0 .705 .06 .05 .012 .035 velvet #f0ece2 *9:.125 *2:0:0:.16 @1
   rod 0 .724 .06 .012 .004 .012 gold *9:.125 *2:0:0:.16 o.75 &.004 @1
   ball 0 .732 .06 .004 .004 .004 glass-clear #e8f0ff|c81a3a|2a6ad0 *9:.125 *2:0:0:.16 &.004 @2
   box 0 .72 .02 .54 .02 .2 gold @-1`},
 'rack.cards':{id:427,title:'Stand of postcards',group:'Shop',size:[0,0,0],source:'',high:1.75,stands:[[0,.75,180,'look']],parts:`
   rod 0 .02 0 .24 .02 .24 steel-painted #1c1d1f
   rod 0 .88 0 .016 .87 .016 steel-painted #1c1d1f
   box 0 1.01 .17 .07 .05 .003 paper #3a8ac0|e98a3a|f4e4b0|6ab07a|d85a5a *2:.15 *7:0:.17 &.004 t-10
   box 0 1.01 -.17 .07 .05 .003 paper #e98a3a|3a8ac0|f4e4b0|d85a5a|6ab07a *2:.15 *7:0:.17 &.004 t10
   box .154 1.01 0 .003 .05 .07 paper #6ab07a|f4e4b0|3a8ac0|d85a5a *2:0:0:.15 *7:0:.17 &.002 @1
   box -.154 1.01 0 .003 .05 .07 paper #d85a5a|6ab07a|e98a3a|3a8ac0 *2:0:0:.15 *7:0:.17 &.002 @1
   box 0 .95 0 .15 .58 .15 steel-painted #3a3c3e ~.4`},
 'shelf.gifts':{id:428,title:'Shelf of souvenirs',group:'Shelves',size:[0,0,0],source:'',high:2,joins:true,stands:[[0,.75,180,'look']],parts:`
   box 0 1 -.17 .5 1 .012 ?painted-wood $e8dfcc
   box 0 1 0 .014 1 .18 ?painted-wood $e8dfcc *2:.972
   box 0 1.06 0 .486 .012 .18 ?painted-wood $e8dfcc *5:0:.38
   box 0 .15 0 .486 .14 .17 ?painted-wood $d8ceb8
   rod 0 .37 .03 .04 .055 .04 porcelain #c84a3a|f4f0e4|3a6ab0|e9c04a|2a2c30 *9:.105 *2:0:0:.12 o.9 &.005 @2 %.92
   rod 0 .74 .02 .032 .05 .032 porcelain #f4f0e4|c84a3a|3a8a7a >.5 *9:.105 &.005 @1 %.92
   rod 0 .37 .07 .045 .055 .05 porcelain #c84a3a|f4f0e4|3a6ab0|e9c04a *8:.118 @-2
   ball 0 .82 .02 .024 .026 .024 porcelain #f4f0e4|c84a3a|3a8a7a *9:.105 &.005 @2 %.92
   ball 0 1.13 .02 .045 .05 .045 glass-clear #a9d6e4 *8:.118 &.005 @1 %.94
   rod 0 1.09 .02 .034 .012 .034 plastic-gloss #1c2a44 *8:.118 &.005 @2 %.94
   box 0 1.5 .02 .035 .05 .05 plastic-gloss #c84a3a|2a5ab0|f4d04a|3a9a5a|f4f0e4 *11:.086 &.005 ^.4 @1 %.92
   box 0 1.88 .02 .06 .06 .05 cotton #c84a3a|2a5ab0|f4f0e4|3a3c40 *7:.135 &.006 ^.3 @1 %.9`},
 'wall.masks':{id:429,title:'Wall of Venetian masks',group:'Art',size:[0,0,0],source:'',high:1.6,wall:true,joins:true,parts:`
   box 0 .8 0 .5 .8 .01 velvet $4a1420
   ball 0 .8 .03 .068 .09 .045 plastic-gloss #f0e6cc|c9a23a|e8e2d8|7a1c2a|1c2a4a|d8b04a *5:.19 *4:0:.4 &.008
   ball .027 .82 .068 .016 .008 .01 plastic-matte #120c0a *5:.19 *4:0:.4 &.008 @2
   ball -.027 .82 .068 .016 .008 .01 plastic-matte #120c0a *5:.19 *4:0:.4 &.008 @2
   ball 0 .755 .07 .02 .007 .008 wax #a8202a *5:.19 *4:0:.4 &.008 @2
   ball 0 .9 .02 .06 .035 .02 silk #c9a23a|7a1c2a|2a4a8a|1c1d1f|c9a23a *5:.19 *4:0:.4 &.008 @1`},
 'shelf.glassware':{id:430,title:'Shelf of blown glass',group:'Shelves',size:[0,0,0],source:'',high:2,joins:true,stands:[[0,.75,180,'look']],parts:`
   box 0 .35 0 .5 .35 .17 ?walnut $e9e2d2
   box 0 1.35 -.165 .5 .65 .005 mirror
   box 0 1.475 0 .49 .006 .16 glass-clear #a9c4c0 *4:0:.35
   rod 0 .8 .0 .032 .09 .032 glass-clear #c8202a|2a5ac0|e8a02a|2a9a6a|8a3ab0 *6:.16 >-.7 &.006 @1
   ball 0 .75 .0 .04 .045 .04 glass-clear #c8202a|2a5ac0|e8a02a|2a9a6a|8a3ab0 *6:.16 &.006 @1
   ball 0 1.02 .0 .055 .055 .055 glass-clear #e8a02a|2a9a6a|c8202a|3ab0c0 *6:.16 &.006 @1
   rod 0 1.12 .0 .018 .045 .018 glass-clear #e8a02a|2a9a6a|c8202a|3ab0c0 *6:.16 >-.6 &.006 @1
   rod 0 1.35 .0 .055 .035 .055 glass-clear #2a5ac0|c8202a|e8e0d0|8a3ab0 *6:.16 >-.5 &.006 @1
   ball 0 1.72 .0 .03 .06 .03 glass-clear #3ab0c0|e8a02a|c8202a *7:.135 &.006 @1
   tube 0 1.975 .1 .46 .006 .008 -
   box 0 1.99 0 .5 .01 .17 ?walnut $e9e2d2`},
 'table.devices':{id:431,title:'Table of telephones',group:'Shop',size:[0,.9,0],source:'',high:1.1,stands:[[0,.95,180,'look'],[0,-.95,0,'look']],parts:`
   box 0 .87 0 .9 .03 .45 ?oak $d9bc8a
   box 0 .42 0 .82 .42 .06 ?oak $d9bc8a ~.4
   box 0 .42 0 .03 .42 .36 ?oak $d9bc8a *2:1.6
   box 0 .945 0 .036 .074 .0045 plastic-gloss #101214 *6:.27 *2:0:0:.5 t-62
   box 0 .945 .0048 .032 .069 .0006 paper #4a7ad0|e8786a|f0c04a|58b08a|8a6ac8|e4ecf4 *6:.27 *2:0:0:.5 t-62 @1
   box 0 .908 0 .15 .008 .105 aluminium *2:.8
   box 0 .9175 .02 .132 .0015 .045 plastic-matte #26282a *2:.8 @2
   box 0 1.01 -.13 .15 .095 .005 aluminium t-14 *2:.8
   box 0 1.012 -.1235 .139 .086 .0008 paper #3a62b8|d86a9a|2f8a8a t-14 *2:.8`},
 'screen.wall':{id:432,title:'Television on the wall',group:'Shop',size:[1.218,.685,0],source:'A picture of 55 inches is 121.8 x 68.5 cm',high:.69,wall:true,joins:true,parts:`
   box 0 .3425 0 .612 .345 .022 plastic-gloss #101214
   box 0 .3425 .0225 .6 .33 .0006 plastic-gloss #123a63|0f4a34|4a1430
   box 0 .6 .0232 .6 .055 .0004 paper #e9eef2 @1
   word -.3 .6 .0242 .24 .03 .0006 plastic-gloss #14161a =TODAY @2
   tube .43 .6 .0242 .11 .008 .0006 - @1
   tube -.4 .47 .0232 .14 .012 .0006 - *4:0:-.09 @-2
   tube -.4 .3425 .0232 .14 .01 .0006 - *4:0:-.1 @2
   tube .06 .3425 .0232 .17 .01 .0006 - *4:0:-.1 @1
   glow .43 .3425 .0232 .045 .018 .0006 - *4:0:-.1 @1`},
 'machine.game':{id:433,title:'Arcade machine',group:'Games',size:[0,0,0],source:'',high:1.75,stands:[[0,.65,180,'look']],seats:[],parts:`
   box 0 .42 -.05 .33 .42 .35 ?plastic-gloss $1c2a5a
   box 0 1.3 -.2 .33 .44 .2 ?plastic-gloss $1c2a5a
   box 0 .85 -.05 .012 .85 .38 plastic-gloss $c8281e *2:.67
   box 0 1.12 -.12 .0125 .1 .2 plastic-gloss #f4d84a|3ab0d0|f4f0e6 *2:.67 t24 @1
   box 0 .62 -.02 .0125 .06 .26 plastic-gloss #f4f0e6|f4d84a|e8642a *2:.67 t24 @1
   box 0 .86 -.404 .3 .8 .004 plastic-matte #d8dae0
   box 0 .3 -.41 .2 .16 .003 plastic-matte #8a8d94 @1
   box 0 1.2 -.41 .24 .012 .003 plastic-matte #8a8d94 *5:0:.05 @1
   box 0 1.22 .045 .3 .24 .01 plastic-gloss #101214 t-22
   box 0 1.22 .058 .26 .2 .003 plastic-gloss #141c4a|2a1040|0c2c34 t-22
   tube 0 1.285 .035 .013 .009 .003 - *7:.06 *2:0:.045:-.018 t-22 %.8 @1
   glow 0 1.2 .069 .013 .009 .003 - *6:.07 t-22 %.7 @1
   tube 0 1.075 .12 .035 .008 .003 - t-22
   box 0 .93 .2 .323 .012 .16 plastic-gloss #17181a t-10
   box 0 1.62 .01 .323 .075 .012 plastic-gloss #f4e2a8
   word 0 1.62 .024 .23 .045 .002 plastic-gloss #b8201c =LUNA_PARK @1
   tube 0 1.7 .026 .29 .004 .004 -
   tube 0 1.54 .026 .29 .004 .004 -
   rod -.16 .97 .24 .008 .04 .008 chrome @1
   ball -.16 1.02 .24 .018 .018 .018 plastic-gloss #c8281e @1
   rod .1 .95 .24 .014 .006 .014 plastic-gloss #f4d84a|3a9ad0|c8281e|3ab05a *4:.05 @1
   box 0 .5 .305 .08 .09 .004 plastic-matte #2a2c30 @1`},
 'machine.claw':{id:434,title:'Claw machine',group:'Games',size:[0,0,0],source:'',high:1.95,stands:[[0,.8,180,'look']],parts:`
   box 0 .4 0 .42 .4 .42 ?plastic-gloss $e04a8a
   box 0 1.86 0 .42 .09 .42 ?plastic-gloss $e04a8a
   box 0 1.29 0 .018 .48 .018 aluminium *2:.8 *2:0:0:.8
   pane 0 1.29 .41 .39 .48 .003 -
   pane .41 1.29 0 .003 .48 .39 -
   pane -.41 1.29 0 .003 .48 .39 -
   box 0 1.29 -.4 .4 .48 .01 plastic-gloss #f4f0f4
   box 0 1.86 .423 .37 .07 .003 plastic-gloss #f8f4ea
   word 0 1.86 .428 .3 .045 .002 plastic-gloss #c81e6a =LUCKY_CATCH @1
   tube 0 1.94 .43 .37 .004 .004 -
   tube 0 1.765 0 .36 .006 .03 - *2:0:0:.56
   ball 0 .88 0 .085 .075 .085 felt #f4d04a|e88ab0|7ac0e0|f4f0e4|8a5a3a|a0d07a *4:.19 *4:0:0:.19 &.02 @1
   ball 0 .98 0 .05 .048 .05 felt #f4d04a|e88ab0|7ac0e0|f4f0e4|8a5a3a|a0d07a *4:.19 *4:0:0:.19 &.02 @1
   box 0 .87 0 .38 .08 .38 felt #e8b0b8 @-1
   rod .05 1.62 .05 .012 .15 .012 chrome
   bar 0 1.75 .05 .012 .4 .012 chrome @1
   strut .05 1.46 .05 .12 1.33 .05 .006 chrome @1
   strut .05 1.46 .05 -.02 1.33 .05 .006 chrome @1
   box 0 .78 .45 .3 .02 .05 plastic-gloss #f4f0f4
   ball -.1 .83 .46 .02 .02 .02 plastic-gloss #c8281e @1`},
 'monitor':{id:435,title:'Computer screen and keyboard',group:'Study',size:[0,0,0],source:'',high:.47,parts:`
   box 0 .008 -.05 .11 .008 .09 plastic-matte #1c1d1f
   box 0 .12 -.09 .02 .11 .01 plastic-matte #1c1d1f
   box 0 .31 -.06 .272 .162 .012 plastic-matte #17181a
   box 0 .312 -.0475 .262 .148 .0006 paper #e4ecf4
   box -.19 .312 -.0467 .066 .14 .0004 paper #3c5a86 @1
   box .06 .43 -.0467 .17 .014 .0004 paper #c9562f|2f7a5a|7a4a8a @1
   box .06 .335 -.0467 .16 .004 .0004 paper #7a8490 *5:0:.03 @2
   box 0 .012 .19 .22 .008 .065 plastic-matte #26282a
   box 0 .021 .19 .205 .002 .052 plastic-matte #3a3c40 @1
   ball .3 .012 .2 .03 .016 .05 plastic-matte #26282a @1`},
 atm:{id:436,title:'Cash machine',group:'Shop',size:[0,0,0],source:'',high:1.5,joins:true,stands:[[0,.65,180,'queue']],parts:`
   box 0 .5 0 .28 .5 .32 enamel $dfe3e4
   box 0 1.2 -.1 .28 .3 .22 enamel $dfe3e4
   box 0 1.02 .14 .27 .02 .18 stainless-steel t-20
   box 0 1.21 .1215 .17 .115 .0015 plastic-gloss #14407e
   box 0 1.285 .1235 .15 .014 .0005 paper #f4f6f8 @1
   box 0 1.205 .1235 .062 .013 .0005 paper #f0c23a|f4f6f8 *2:.16 *3:0:.042 @1
   tube 0 1.375 .122 .25 .005 .003 -
   box 0 1.44 .125 .28 .05 .012 plastic-gloss $1f5fa8
   box .1 1.05 .16 .06 .006 .05 chrome t-20 @1
   box .1 1.06 .16 .012 .004 .009 plastic-matte #3a3c40 *3:.034 *4:0:0:.024 t-20 @2
   box -.13 1.05 .17 .05 .006 .012 plastic-matte #17181a t-20 @1`},
 'post.rope':{id:437,title:'Barrier post',group:'Shop',size:[0,[.95,1.05],0],source:'',high:1,parts:`
   rod 0 .012 0 .16 .012 .16 brass >.1
   rod 0 .5 0 .022 .48 .022 brass
   ball 0 1 0 .032 .032 .032 brass`},
 // Food as it lies in a market or a kitchen.
 'stand.fruit':{id:440,title:'Stand of fruit and vegetables',group:'Food',size:[1.2,0,0],source:'EN 13199-1: crates of 60 x 40 cm, here two side by side',high:.97,joins:true,stands:[[0,1,180,'look']],parts:`
   box 0 .3 -.12 .6 .3 .42 ?pine $8a6a44
   box 0 .47 .08 .295 .05 .195 pine t24 *2:.6
   box 0 .66 -.24 .295 .05 .195 pine t24 *2:.6
   box 0 .84 -.55 .295 .05 .195 pine t24 *2:.6
   ball -.3 0.5577 .07 .04 .037 .04 wax #c8281e|d9482a|b81e22 *7:.079 *4:0:-0.0317:0.0713 &.008 @2
   ball .3 0.561 .07 .042 .04 .042 wax #e88a1c|f0a02a|e07a14 *6:.085 *4:0:-0.0325:0.0731 &.008 @2
   ball -.3 0.7398 -.25 .03 .028 .06 leaf #5a8a2a|7aa03a t24 *8:.066 *3:0:-0.0488:0.1096 &.01 @2
   ball .3 0.7475 -.25 .036 .035 .036 wax #c8281e|b8202a *7:.075 *4:0:-0.0305:0.0685 &.006 @2
   ball -.3 0.9399 -.56 .055 .05 .055 leaf #8ab04a|6a9a3a *5:.11 *3:0:-0.0447:0.1005 &.01 @2
   ball .3 0.9218 -.56 .028 .028 .085 wax #f0d04a t24 *8:.065 *2:0:-0.0691:0.1553 &.008 @2
   ball -.3 0.5539 .07 .075 .05 .09 wax #c8281e|d9482a t24 *4:.14 *2:0:-0.0651:0.1462 @-2
   ball .3 0.5539 .07 .075 .05 .09 wax #e88a1c|f0a02a t24 *4:.14 *2:0:-0.0651:0.1462 @-2
   box -.3 .74 -.22 .26 .03 .16 leaf #6a9a3a t24 @-2
   box .3 .74 -.22 .26 .03 .16 wax #c04a2a t24 @-2
   ball -.3 0.9294 -.56 .1 .055 .08 leaf #8ab04a|6a9a3a t24 *3:.18 *2:0:-0.0691:0.1553 @-2
   box .3 .92 -.53 .26 .025 .16 wax #f0d04a t24 @-2
   box 0 .62 .3 .07 .05 .002 paper #f4efe0 *2:.6 @1
   rod 0 .54 .297 .003 .06 .003 stainless-steel *2:.6 @2
   box 0 0.4552 0.2803 .295 .02 .006 pine t24 *2:.6 @1
   box 0 0.6452 -0.0397 .295 .02 .006 pine t24 *2:.6 @1
   box 0 0.8252 -0.3497 .295 .02 .006 pine t24 *2:.6 @1`},
 'slab.ice':{id:441,title:'Fish on ice',group:'Food',size:[0,0,0],source:'',high:1,joins:true,stands:[[0,1,180,'look'],[0,-.85,0,'serve']],parts:`
   box 0 .36 0 .6 .36 .42 ceramic-tile $dfe6e6
   box 0 .8 .02 .6 .03 .47 stainless-steel t9
   box 0 .84 .02 .57 .02 .43 ice t9
   ball 0 .885 .2 .035 .022 .15 aluminium #8a9aa4|a8b4b8|c98a7a *7:.155 &.008 t9 r12 @1
   ball 0 .93 -.12 .05 .03 .19 aluminium #a8a49a|7a8a94|d99a8a *5:.21 &.01 t9 r-10 @1
   box 0 .955 -.34 .08 .02 .06 wax #e8825a|d9604a|f0c0a0 *6:.18 &.008 t9 @1
   box 0 .95 .4 .05 .035 .002 paper #f4efe0 *5:.22 @1
   ball .45 .9 .3 .035 .025 .035 wax #f0d83a *2:.1 @1
   rod 0 .855 .397 .003 .065 .003 stainless-steel *5:.22 @2`},
 hams:{id:442,title:'Hams on a rail',group:'Food',size:[0,0,0],source:'',high:.8,wall:true,joins:true,parts:`
   bar 0 .78 .1 .012 .5 .012 cast-iron
   strut 0 .78 -.02 0 .78 .1 .01 cast-iron *2:.9
   limb 0 .42 .1 .085 .26 .07 skin #8a3a2a|a8563a|7a2c22 *4:.24 >.55 &.012
   strut 0 .64 .1 0 .78 .1 .003 linen *4:.24 @1
   limb 0 .5 .1 .028 .16 .028 skin #6a2a20|a04a3a *4:.24 r90`},
 'stove':{title:'Kitchen range with pots',group:'Shop',high:1.35,joins:true,stands:[[0,.65,180,'serve']],parts:`
   box 0 .42 0 .6 .42 .36 stainless-steel
   box 0 .86 0 .6 .02 .38 stainless-steel
   box 0 1.1 -.36 .6 .25 .012 stainless-steel
   rod .28 1.05 0 .2 .17 .2 aluminium o.94
   rod .28 1.18 0 .186 .004 .186 wax #c9a86a
   rod .28 1.235 .02 .06 .01 .06 aluminium >.6 @1
   rod -.3 .98 .02 .17 .1 .17 stainless-steel o.93
   rod -.3 1.05 .02 .155 .004 .155 wax #e6d8b0
   strut -.26 1.05 .02 -.05 1.28 -.1 .008 stainless-steel @1
   log 0 .5 .37 .02 .012 .02 plastic-matte #17181a *6:.18 @1
   box 0 .38 .365 .28 .2 .006 enamel #2a2c2e @1`},
 hood:{title:'Kitchen hood',group:'Shop',high:.53,joins:true,parts:`
   box 0 .06 0 .6 .034 .4 stainless-steel
   hull 0 .2 0 .59 .106 .39 stainless-steel =plinth
   box 0 .418 0 .17 .112 .17 stainless-steel
   box 0 .019 0 .58 .012 .38 plastic-matte #3a3c3e
   tube 0 .006 .1 .4 .006 .02 -`},
 'shelf.dishes':{title:'Shelf of bowls',group:'Shelves',high:1.68,joins:true,stands:[[0,.65,0,'serve']],parts:`
   box 0 .43 0 .5 .43 .22 stainless-steel
   box 0 .88 0 .5 .015 .23 stainless-steel
   box 0 1.4025 -.06 .5 .01 .16 stainless-steel *2:0:.365
   rod 0 .96 0 .095 .07 .095 porcelain #f0ece0|a8281e|2a3a5a *4:.23 &.006 >-.25 @1
   rod 0 1.28 -.05 .08 .05 .08 porcelain #f0ece0|e4d8c0 *5:.19 &.006 >-.2 @1
   rod 0 1.64 -.05 .055 .045 .055 porcelain #2a3a5a|f0ece0 *7:.135 &.006 >-.2 @1
   box 0 1.05 .0 .44 .1 .08 porcelain #d8d0c0 @-1`},
 'taps':{id:443,title:'Beer taps',group:'Shop',size:[0,0,0],source:'',high:.4,parts:`
   box 0 .01 0 .2 .01 .09 stainless-steel
   rod 0 .14 0 .022 .13 .022 brass *2:.24
   bar 0 .28 0 .024 .16 .024 brass
   strut 0 .28 .02 0 .27 .09 .009 chrome *4:.09
   rod 0 .335 .03 .013 .055 .013 ?painted-wood #8a1f1c|17181a|e4d8b0|1f3f2a *4:.09 >-.3`},
 'pumps':{id:444,title:'Beer engine',group:'Shop',size:[0,0,0],source:'',high:.42,parts:`
   box 0 .08 0 .26 .08 .07 ?walnut $4a2a18
   box 0 .165 0 .27 .01 .08 brass
   strut 0 .17 0 0 .38 -.05 .011 brass *4:.13
   limb 0 .34 -.035 .02 .075 .02 porcelain #f0ece0|2a3a5a|f0ece0 *4:.13 t-13
   box 0 .2 .06 .035 .045 .004 enamel #8a1f1c|e4c86a|1f3f5a|2a4a2a *4:.13`},
 // Seats that are built in, and the tables before them.
 banquette:{id:450,title:'Upholstered wall bench',group:'Seats',size:[0,0,[.6,.65]],source:'',high:1.05,joins:true,seats:[[-.3,.46,.06,0],[.3,.46,.06,0]],parts:`
   box 0 .17 0 .6 .17 .27 ?walnut $4a2c1a
   hull 0 .4 .02 .6 .075 .3 ?leather-brown $7c2c22 =seat
   box 0 .74 -.24 .6 .27 .06 ?leather-brown $7c2c22
   box 0 .74 -.175 .0035 .25 .008 leather-brown $5a1e18 *5:.24 @1
   box 0 1.03 -.24 .6 .022 .07 ?walnut $4a2c1a
   bar 0 1.06 -.24 .01 .6 .01 brass @1`},
 booth:{id:451,title:'Diner booth',group:'Seats',size:[0,[.9,1.2],0],source:'',high:1.1,seats:[[-.3,.46,.1,0],[.3,.46,.1,0]],parts:`
   box 0 .17 -.02 .6 .17 .26 plastic-gloss $e8e4da
   hull 0 .4 .02 .6 .075 .28 ?leather-brown $b8242a =seat
   box 0 .78 -.24 .6 .32 .06 ?leather-brown $b8242a t-5
   box 0 .78 -.17 .055 .3 .012 ?leather-brown $c8323a *9:.13 t-5 @1
   box 0 .7 -.3 .61 .4 .012 plastic-gloss $e8e4da
   box 0 1.1 -.29 .61 .012 .04 chrome
   box 0 .06 .245 .6 .03 .006 chrome @1`},
 'table.square':{id:452,title:'Table for two',group:'Tables',size:[0,[.71,.865],0],source:'ADA 902.3: table tops lie 71 to 86.5 cm high',high:.75,tops:[[0,.752,0,.3,.3]],parts:`
   box 0 .735 0 .35 .015 .35 ?oak
   rod 0 .37 0 .032 .35 .032 cast-iron #1e2022
   box 0 .015 0 .24 .012 .035 cast-iron #1e2022 r45
   box 0 .015 0 .24 .012 .035 cast-iron #1e2022 r-45
   box 0 .71 0 .18 .01 .18 cast-iron #1e2022 @1`},
 'table.cloth':{id:453,title:'Table with a cloth',group:'Tables',size:[0,[.71,.865],0],source:'ADA 902.3: table tops lie 71 to 86.5 cm high',high:.76,tops:[[0,.765,0,.34,.34]],parts:`
   box 0 .757 0 .405 .006 .405 ?linen $f4f1e8
   box 0 .62 0 .405 .135 .004 ?linen $eeeae0 *2:0:0:.81
   box 0 .62 0 .004 .135 .405 ?linen $eeeae0 *2:.81
   box 0 .73 0 .39 .02 .39 oak
   box 0 .35 0 .025 .35 .025 oak ~.4 *2:.66 *2:0:0:.66`},
 'table.cloth.check':{title:'Table with a checked cloth',group:'Tables',high:.76,tops:[[0,.765,0,.34,.34]],parts:`
   box 0 .757 0 .405 .006 .405 linen #f4efe4
   box 0 .7634 0 .034 .0007 .405 linen #d06a66 *6:.135 @1
   box 0 .764 0 .405 .0007 .034 linen #b8262c *6:0:0:.135 @1
   box 0 .7625 0 .4 .001 .4 linen #d68a84 @-1
   box 0 .62 0 .405 .135 .004 linen #ecd2ca *2:0:0:.81
   box 0 .62 0 .004 .135 .405 linen #ecd2ca *2:.81
   box 0 .62 0 .034 .135 .0048 linen #b8262c *6:.135 *2:0:0:.81 @2
   box 0 .62 0 .0048 .135 .034 linen #b8262c *2:.81 *6:0:0:.135 @2
   box 0 .35 0 .025 .35 .025 oak ~.4 *2:.66 *2:0:0:.66
   box 0 .73 0 .39 .02 .39 oak`},
 'table.long':{id:454,title:'Long wooden table',group:'Tables',size:[0,[.71,.865],0],source:'ADA 902.3: table tops lie 71 to 86.5 cm high',high:.75,tops:[[0,.752,0,1,.32]],parts:`
   box 0 .725 0 1.1 .025 .1 ?oak ~.3/.7 *4:0:0:.2
   box 0 .35 0 .04 .35 .34 ?oak ~.4 *2:1.7
   box 0 .32 0 .82 .035 .02 ?oak ~.4`},
 'table.low':{id:455,title:'Low table',group:'Tables',size:[1.2,[.3,.36],.75],source:'',high:.34,tops:[[0,.342,0,.5,.3]],parts:`
   box 0 .32 0 .6 .02 .375 ?walnut $6a4228
   box 0 .15 0 .035 .15 .035 ?walnut $5a3822 *2:1.06 *2:0:0:.62
   box 0 .285 0 .55 .02 .012 ?walnut $5a3822 *2:0:0:.68 @1`},
 'table.high':{id:456,title:'High table',group:'Tables',size:[.6,[1.05,1.15],.6],source:'',high:1.1,tops:[[0,1.102,0,.24,.24]],stands:[[0,.6,180,'wait'],[0,-.6,0,'wait']],parts:`
   rod 0 1.085 0 .3 .015 .3 ?oak
   rod 0 .55 0 .035 .53 .035 cast-iron #1e2022
   rod 0 .015 0 .24 .015 .24 cast-iron #1e2022 >.2`},
 'shelf.window':{title:'Shelf along the window',group:'Tables',high:1.06,joins:true,tops:[[0,1.062,0,.5,.14]],parts:`
   box 0 1.04 0 .6 .02 .18 ?oak
   strut 0 1.02 0 0 .7 -.16 .014 steel-painted #1c1d1f *2:.9`},
 'chair.wood':{id:457,title:'Wooden chair',group:'Seats',size:[.44,.85,.48],source:'',high:.85,seats:[[0,.45,.02,0]],parts:`
   hull 0 .44 .02 .21 .016 .205 ?beech $a8764a =block
   box .185 .215 .19 .018 .215 .018 ?beech $a8764a
   box -.185 .215 .19 .018 .215 .018 ?beech $a8764a
   beam .185 0 -.21 .18 .85 -.225 .018 ?beech $a8764a
   beam -.185 0 -.21 -.18 .85 -.225 .018 ?beech $a8764a
   box 0 .8 -.224 .165 .045 .01 ?beech $a8764a
   box 0 .63 -.219 .165 .03 .009 ?beech $a8764a
   box 0 .39 .19 .17 .025 .009 ?beech $a8764a @1
   box 0 .39 0 .009 .025 .19 ?beech $a8764a *2:.37 @1
   box 0 .19 0 .009 .014 .19 ?beech $a8764a *2:.37 @1`},
 'chair.velvet':{id:458,title:'Upholstered chair',group:'Seats',size:[.52,.82,.55],source:'',high:.82,seats:[[0,.46,.03,0]],parts:`
   hull 0 .41 .04 .245 .06 .23 ?velvet $2f5a4a =seat
   hull 0 .64 -.2 .24 .19 .055 ?velvet $2f5a4a =backrest
   strut .19 .36 .2 .215 0 .235 .013 ?walnut
   strut -.19 .36 .2 -.215 0 .235 .013 ?walnut
   strut .19 .36 -.16 .215 0 -.235 .013 ?walnut
   strut -.19 .36 -.16 -.215 0 -.235 .013 ?walnut`},
 'pouf':{id:459,title:'Pouffe',group:'Seats',size:[.45,.45,.45],source:'',high:.45,seats:[[0,.45,0,0]],parts:`
   rod 0 .19 0 .222 .17 .222 ?velvet $b8863a
   ball 0 .36 0 .222 .09 .222 ?velvet $b8863a
   ball 0 .035 0 .222 .035 .222 ?velvet $b8863a
   rod 0 .355 0 .226 .006 .226 brass @1
   rod 0 .447 0 .016 .005 .016 brass @2`},
 platform:{title:'Raised floor of straw mats',group:'Seats',high:.38,joins:true,parts:`
   box 0 .175 0 .91 .175 .91 ?pine $8a6238
   box 0 .365 0 .9 .014 .44 rattan #c9c08a *2:0:0:.91
   box 0 .3785 0 .012 .001 .44 cotton #2f3f34 *3:.9 *2:0:0:.91 @1`},
 // Bars, kitchens and dining rooms.
 noren:{id:460,title:'Shop curtain',group:'Home',size:[0,0,0],source:'',high:.62,parts:`
   bar 0 .6 0 .014 .66 .014 pine #8a6238
   box 0 .3 .0 .155 .29 .004 ?linen $25365c t6 *4:.32 &.004`},
 'lantern.red':{id:461,title:'Paper lantern',group:'Lamps',size:[0,0,0],source:'',high:.52,cord:.4,light:[0,.04,0,.05,300,2400],parts:`
   rod 0 .1165 0 .1273 .0415 .1273 paper $c8281e >-.233 @-2
   tube 0 .1675 0 .108 .0095 .108 - !1 @-2
   rod 0 .2137 0 .1603 .0367 .1603 paper $c8281e >-.029 @-2
   tube 0 .26 0 .1124 .0095 .1124 - !2 @-2
   rod 0 .3063 0 .165 .0367 .165 paper $c8281e >.028 @-2
   tube 0 .3525 0 .108 .0095 .108 - !1 @-2
   rod 0 .4035 0 .157 .0415 .157 paper $c8281e >.189 @-2
   rod 0 .0935 0 .1273 .0185 .1273 paper $c8281e >-.131 @2
   tube 0 0.1161 0 0.1287 .0041 0.0534 - !1 @2
   tube 0 0.1161 0 0.0534 .0041 0.1287 - !1 @2
   tube 0 0.1161 0 0.1287 .0041 0.0534 - !1 r45 @2
   tube 0 0.1161 0 0.0534 .0041 0.1287 - !1 r45 @2
   rod 0 .1367 0 .1468 .0165 .1468 paper $c8281e >-.062 @2
   tube 0 0.1572 0 0.1393 .0041 0.0577 - !2 @2
   tube 0 0.1572 0 0.0577 .0041 0.1393 - !2 @2
   tube 0 0.1572 0 0.1393 .0041 0.0577 - !2 r45 @2
   tube 0 0.1572 0 0.0577 .0041 0.1393 - !2 r45 @2
   rod 0 .1778 0 .1576 .0165 .1576 paper $c8281e >-.03 @2
   tube 0 0.1983 0 0.1449 .0041 0.0601 - !1 @2
   tube 0 0.1983 0 0.0601 .0041 0.1449 - !1 @2
   tube 0 0.1983 0 0.1449 .0041 0.0601 - !1 r45 @2
   tube 0 0.1983 0 0.0601 .0041 0.1449 - !1 r45 @2
   rod 0 .2189 0 .1632 .0165 .1632 paper $c8281e >-.01 @2
   tube 0 0.2394 0 0.1467 .0041 0.0608 - !1 @2
   tube 0 0.2394 0 0.0608 .0041 0.1467 - !1 @2
   tube 0 0.2394 0 0.1467 .0041 0.0608 - !1 r45 @2
   tube 0 0.2394 0 0.0608 .0041 0.1467 - !1 r45 @2
   rod 0 .26 0 .1649 .0165 .1649 paper $c8281e @2
   tube 0 0.2806 0 0.1467 .0041 0.0608 - !2 @2
   tube 0 0.2806 0 0.0608 .0041 0.1467 - !2 @2
   tube 0 0.2806 0 0.1467 .0041 0.0608 - !2 r45 @2
   tube 0 0.2806 0 0.0608 .0041 0.1467 - !2 r45 @2
   rod 0 .3011 0 .1648 .0165 .1648 paper $c8281e >.01 @2
   tube 0 0.3217 0 0.1449 .0041 0.0601 - !1 @2
   tube 0 0.3217 0 0.0601 .0041 0.1449 - !1 @2
   tube 0 0.3217 0 0.1449 .0041 0.0601 - !1 r45 @2
   tube 0 0.3217 0 0.0601 .0041 0.1449 - !1 r45 @2
   rod 0 .3422 0 .1624 .0165 .1624 paper $c8281e >.03 @2
   tube 0 0.3628 0 0.1393 .0041 0.0577 - !1 @2
   tube 0 0.3628 0 0.0577 .0041 0.1393 - !1 @2
   tube 0 0.3628 0 0.1393 .0041 0.0577 - !1 r45 @2
   tube 0 0.3628 0 0.0577 .0041 0.1393 - !1 r45 @2
   rod 0 .3833 0 .1559 .0165 .1559 paper $c8281e >.059 @2
   tube 0 0.4039 0 0.1287 .0041 0.0534 - !2 @2
   tube 0 0.4039 0 0.0534 .0041 0.1287 - !2 @2
   tube 0 0.4039 0 0.1287 .0041 0.0534 - !2 r45 @2
   tube 0 0.4039 0 0.0534 .0041 0.1287 - !2 r45 @2
   rod 0 .4265 0 .1439 .0185 .1439 paper $c8281e >.115 @2
   rod 0 .47 0 .085 .025 .085 plastic-matte #17120e
   rod 0 .05 0 .085 .025 .085 plastic-matte #17120e o.7
   glow 0 .06 0 .05 .006 .05 -`},
 'lantern.round':{id:462,title:'Round paper lamp',group:'Lamps',size:[.45,.45,.45],source:'Akari 45A: 45 cm wide and high',high:.45,cord:.6,bare:true,light:[0,.225,0,.24,1100,2700],parts:`
   glow 0 0.025 0 0.0892 0.025 0.0369 - @2
   glow 0 0.025 0 0.0892 0.025 0.0369 - r90 @2
   glow 0 0.075 0 0.1451 0.025 0.0601 - @2
   glow 0 0.075 0 0.1451 0.025 0.0601 - r90 @2
   glow 0 0.125 0 0.1744 0.025 0.0722 - @2
   glow 0 0.125 0 0.1744 0.025 0.0722 - r90 @2
   glow 0 0.175 0 0.1898 0.025 0.0786 - @2
   glow 0 0.175 0 0.1898 0.025 0.0786 - r90 @2
   glow 0 0.225 0 0.1947 0.025 0.0806 - @2
   glow 0 0.225 0 0.1947 0.025 0.0806 - r90 @2
   glow 0 0.275 0 0.1898 0.025 0.0786 - @2
   glow 0 0.275 0 0.1898 0.025 0.0786 - r90 @2
   glow 0 0.325 0 0.1744 0.025 0.0722 - @2
   glow 0 0.325 0 0.1744 0.025 0.0722 - r90 @2
   glow 0 0.375 0 0.1451 0.025 0.0601 - @2
   glow 0 0.375 0 0.1451 0.025 0.0601 - r90 @2
   glow 0 0.425 0 0.0892 0.025 0.0369 - @2
   glow 0 0.425 0 0.0892 0.025 0.0369 - r90 @2
   glow 0 0.045 0 0.1168 0.045 0.0484 - @-2
   glow 0 0.045 0 0.1168 0.045 0.0484 - r90 @-2
   glow 0 0.135 0 0.1785 0.045 0.0739 - @-2
   glow 0 0.135 0 0.1785 0.045 0.0739 - r90 @-2
   glow 0 0.225 0 0.1947 0.045 0.0806 - @-2
   glow 0 0.225 0 0.1947 0.045 0.0806 - r90 @-2
   glow 0 0.315 0 0.1785 0.045 0.0739 - @-2
   glow 0 0.315 0 0.1785 0.045 0.0739 - r90 @-2
   glow 0 0.405 0 0.1168 0.045 0.0484 - @-2
   glow 0 0.405 0 0.1168 0.045 0.0484 - r90 @-2
   rod 0 0.225 0 0.2262 .0015 0.2262 paper #f4e6c4 @2
   rod 0 0.285 0 0.2185 .0015 0.2185 paper #f4e6c4 @2
   rod 0 0.165 0 0.2185 .0015 0.2185 paper #f4e6c4 @2
   rod 0 0.345 0 0.192 .0015 0.192 paper #f4e6c4 @2
   rod 0 0.105 0 0.192 .0015 0.192 paper #f4e6c4 @2
   rod 0 0.395 0 0.149 .0015 0.149 paper #f4e6c4 @2
   rod 0 0.055 0 0.149 .0015 0.149 paper #f4e6c4 @2
   rod 0 .445 0 .05 .004 .05 plastic-matte #17120e`},
 'menu.strips':{id:463,title:'Menu on paper strips',group:'Art',size:[0,0,0],source:'',high:.36,wall:true,joins:true,parts:`
   box 0 .18 .003 .048 .17 .002 paper #f2e6c4|f6f0dc|eed9a0|f2e6c4|e8b0a0 *9:.115 &.004
   box 0 .22 .0055 .009 .085 .0008 plastic-matte #1a1512 *9:.115 &.004 ^.3 @1
   box 0 .06 .0055 .012 .02 .0008 plastic-matte #a8201a *9:.115 &.004 @1
   box 0 .345 .0075 .5 .009 .0075 pine #b08a58`},
 'table.jp':{id:464,title:'Table of an eating house',group:'Tables',size:[0,[.71,.865],0],source:'ADA 902.3: table tops lie 71 to 86.5 cm high',high:.72,tops:[[0,.722,0,.5,.28]],parts:`
   box 0 .7 0 .6 .02 .35 ?pine $b98a56
   box 0 .33 0 .03 .33 .03 ?pine $8a6038 *2:1.08 *2:0:0:.58
   box 0 .64 0 .54 .035 .012 ?pine $8a6038 *2:0:0:.58 @1`},
 condiments:{title:'Chopsticks, soy sauce and menu',group:'Table',high:.21,parts:`
   box 0 .006 0 .11 .006 .05 ?pine $6a4a2c
   rod -.075 .06 0 .03 .055 .03 pine #a8794a
   strut -.08 .06 .005 -.09 .205 .012 .003 pine #e2c48e @1
   strut -.07 .06 -.008 -.06 .2 -.016 .003 pine #e2c48e @1
   strut -.075 .06 .01 -.07 .21 .02 .003 pine #c9a06a @1
   rod 0 .055 0 .023 .045 .023 glass-tinted #1c0f08
   rod 0 .108 0 .013 .009 .013 plastic-gloss #a8281e
   rod .055 .045 .01 .018 .035 .018 porcelain #f0ece0 @1
   box .09 .09 -.01 .055 .08 .004 paper #f0e6d0 r60 t8`},
 'crate.beer':{id:465,title:'Beer crate',group:'Transport',size:[0,0,0],source:'',high:.31,parts:`
   box 0 .155 .178 .22 .15 .008 ?plastic-gloss $d8b02a
   box 0 .155 -.178 .22 .15 .008 ?plastic-gloss $d8b02a
   box .222 .155 0 .008 .15 .186 ?plastic-gloss $d8b02a
   box -.222 .155 0 .008 .15 .186 ?plastic-gloss $d8b02a
   box 0 .02 0 .22 .015 .18 ?plastic-gloss $c49c20
   rod 0 .15 0 .031 .13 .031 glass-tinted #3a1f0c *6:.072 *4:0:0:.085 @1 %.95
   box 0 .15 0 .2 .12 .16 glass-tinted #2a160a @-1`},
 keg:{id:466,title:'Beer keg',group:'Transport',size:[.395,.532,.395],source:'The Euro keg of 50 l: 39.5 cm wide, 53.2 high',high:.532,parts:`
   rod 0 .266 0 .1905 .2 .1905 stainless-steel
   rod 0 .5 0 .175 .032 .175 stainless-steel o.92
   rod 0 .03 0 .175 .03 .175 stainless-steel o.92
   rod 0 .265 0 .1975 .008 .1975 stainless-steel *2:0:.19
   rod 0 .475 0 .03 .012 .03 chrome @1`},
 'shelf.pots':{title:'Copper pots on a rail',group:'Shop',high:.78,wall:true,joins:true,parts:`
   box 0 .66 .1 .55 .015 .1 ?oak $6a4a30
   bar 0 .58 .12 .008 .52 .008 brass
   rod 0 .34 .13 .1 .05 .1 copper *5:.21 &.012 o.9
   strut 0 .39 .13 0 .58 .13 .006 brass *5:.21
   rod 0 .73 .1 .075 .05 .075 copper *6:.18 &.01 %.8 @1
   strut 0 .65 .12 0 .58 .12 .005 brass *3:.5 @1`},
 fireplace:{id:467,title:'Fireplace',group:'Home',size:[0,0,0],source:'',high:1.25,tops:[[0,1.25,.02,.65,.1]],parts:`
   box .55 .56 0 .16 .56 .17 ?marble-dark $33302c
   box -.55 .56 0 .16 .56 .17 ?marble-dark $33302c
   box 0 1.01 0 .71 .17 .17 ?marble-dark $33302c
   box 0 1.215 .02 .8 .035 .22 ?marble-dark $33302c
   box 0 .42 -.13 .4 .42 .02 brick-stock #2a1c16
   box 0 .06 .02 .4 .06 .15 cast-iron #141414
   box 0 .255 .03 .3 .015 .012 cast-iron #141414 *4:0:.05
   log .1 .16 -.02 .035 .1 .035 bark #2a1a12 r50
   log -.08 .2 -.02 .035 .12 .035 bark #2a1a12 r-60
   glow 0 .13 -.03 .2 .02 .05 -
   glow .06 .22 -.03 .05 .05 .02 - r20 @1
   box 0 .21 .03 .012 .15 .012 cast-iron #141414 *2:.5 @1`},
 'frame.print':{id:468,title:'Framed print',group:'Art',size:[.5,.707,0],source:'ISO 216: a print of size B2 is 50 x 70.7 cm',high:.7,wall:true,parts:`
   box 0 .35 .008 .25 .35 .008 ?oak $2a221a
   box 0 .35 .0165 .235 .335 .001 paper #f4f0e4|ece4d0|f8f7f2
   box 0 .37 .018 .17 .23 .001 paper #7a8f8a|b8643a|33506a|c9a24a|6a2f33|e4d8bc|2a3a34
   box .03 .42 .0195 .09 .07 .0008 paper #e8dcc0|1f2a33|c9482a|e0a83a @1 %.6
   log -.02 .4 .0198 .075 .0008 .075 paper #c9482a|e9c46a|f0e8d4|1f2a33 @1 %.5
   box -.05 .27 .0195 .1 .035 .0008 paper #20262a|e8dcc0|a8743a|3a6a6a @1 %.8
   box .05 .22 .0197 .06 .012 .0008 paper #20262a|e8dcc0|c9482a @2 %.6`},
 'frame.wide':{id:469,title:'Framed landscape',group:'Art',size:[1.02,.72,0],source:'',high:.72,wall:true,parts:`
   box 0 .36 .015 .51 .36 .015 ?gold $b8903a
   box 0 .36 .031 .43 .28 .002 paper #a8bcc4|d9c49a|8a9ab0|c4b0a0
   box 0 .22 .0335 .43 .14 .0008 paper #5a6a3a|7a6a44|3f5a5c|6a4a34
   box -.12 .32 .0345 .2 .06 .0008 paper #3f4f34|8a5a3a|6a7a80 @1
   box .22 .3 .0345 .05 .11 .0008 paper #33402c|c9a46a|2f4a54 @1 %.7
   log .1 .5 .0342 .035 .0006 .035 paper #f0e4c0|e8a05a @1 %.5
   box -.25 .36 .035 .03 .1 .0006 paper #e4dcc8|7a3a2a @2 %.6`},
 'mirror.wide':{id:470,title:'Wall mirror',group:'Home',size:[1.1,1,0],source:'',high:1,wall:true,joins:true,parts:`
   box 0 .5 .012 .55 .5 .012 ?walnut $4a2c1a
   box 0 .5 .0255 .5 .45 .002 mirror`},
 'menu.board':{id:471,title:'Blackboard with the menu',group:'Shop',size:[0,0,0],source:'',high:.9,wall:true,parts:`
   box 0 .45 .012 .4 .45 .012 ?oak $6a4a30
   box 0 .45 .025 .37 .42 .002 chalkboard
   box -.02 .77 .0275 .2 .025 .0008 paper #f0ece0
   box -.08 .4 .0275 .2 .008 .0008 paper #e8e4d8 *7:0:.085 &.03
   box .26 .4 .0275 .04 .009 .0008 paper #e8d8a0 *7:0:.085`},
 'board.lit':{id:624,title:'Lit panel above a counter',group:'Shop',size:[0,0,0],source:'',high:.6,wall:true,joins:true,parts:`
   box 0 .3 .05 .5 .3 .05 plastic-matte #1c1d1f
   tube 0 .558 .102 .47 .014 .002 -
   box 0 .29 .102 .485 .235 .002 plastic-gloss $1f4a7a
   box -.32 .3 .105 .075 .1 .0008 paper #f4f2ea
   ball -.32 .3 .1058 .05 .05 .0006 plastic-gloss $c8a83a @1
   box .1 .41 .105 .3 .026 .0008 paper #f4f2ea
   box .06 .27 .105 .26 .009 .0008 paper #d8e0ea *4:0:.052 &.01 @1`},
 'lift.car':{id:625,title:'Two-post car lift',group:'Tools',size:[0,0,0],source:'',high:2.9,parts:`
   box 0 .012 0 1.72 .012 .2 steel-painted $c8281e
   box 0 1.45 -.03 .15 1.45 .12 steel-painted $c8281e *2:3.14
   box 0 1.5 .095 .05 1.36 .006 steel-painted #26282b *2:3.14
   box 0 .34 0 .18 .2 .16 steel-painted #26282b *2:2.98
   strut 1.42 .24 .12 .66 .24 .78 .045 steel-painted #c9a020
   strut 1.42 .24 -.12 .7 .24 -.8 .045 steel-painted #c9a020
   strut -1.42 .24 .12 -.66 .24 .78 .045 steel-painted #c9a020
   strut -1.42 .24 -.12 -.7 .24 -.8 .045 steel-painted #c9a020
   rod .66 .3 .78 .06 .035 .06 rubber
   rod .7 .3 -.8 .06 .035 .06 rubber
   rod -.66 .3 .78 .06 .035 .06 rubber
   rod -.7 .3 -.8 .06 .035 .06 rubber
   box 1.76 1.35 .02 .05 .16 .09 plastic-matte #d8d8d2
   ball 1.815 1.42 .02 .012 .02 .02 plastic-gloss #c8281e @1
   box 1.57 2.35 .1035 .07 .16 .002 paper #f4e24a @1`},
 'menu.lit':{id:472,title:'Lit menu above a counter',group:'Shop',size:[0,0,0],source:'',high:.6,wall:true,joins:true,parts:`
   box 0 .3 .05 .5 .3 .05 plastic-matte #1c1d1f
   tube 0 .545 .102 .46 .03 .002 -
   box 0 .27 .102 .225 .21 .002 paper #f4f0e4|e9d8b0 *2:.48
   box -.02 .2 .105 .14 .007 .0008 plastic-matte #2a2622 *2:.48 *5:0:.045 &.02 @1
   ball 0 .39 .1 .075 .05 .012 bread #c9803a|b8432a|6a9a3a|d9b04a *4:.24 &.01 @1`},
 'coat.stand':{id:473,title:'Coat stand',group:'Home',size:[0,0,0],source:'',high:1.85,parts:`
   rod 0 .95 0 .02 .9 .02 ?beech $5a3622
   strut 0 .3 0 .26 0 0 .014 ?beech $5a3622
   strut 0 .3 0 -.13 0 .23 .014 ?beech $5a3622
   strut 0 .3 0 -.13 0 -.23 .014 ?beech $5a3622
   strut 0 1.62 0 .17 1.8 .05 .01 ?beech $5a3622
   strut 0 1.62 0 -.17 1.8 -.05 .01 ?beech $5a3622
   strut 0 1.62 0 .05 1.8 -.17 .01 ?beech $5a3622 @1
   strut 0 1.62 0 -.05 1.8 .17 .01 ?beech $5a3622 @1
   limb .17 1.31 .05 .15 .46 .1 wool-carpet #3a3f4a|7a4a34|2a2c2e >.35
   limb -.16 1.38 -.05 .13 .4 .09 cotton #8a8168|2f3c33|b8a27a >.35 %.7`},
 coat:{title:'Coat over the back of a chair',group:'Home',high:.9,parts:`
   hull 0 .67 -.27 .21 .2 .045 wool-carpet #2f3642|6a4a36|8a8272|3a4a40|7a2f33 =pillow
   hull 0 .85 -.215 .2 .035 .07 wool-carpet #2f3642|6a4a36|8a8272|3a4a40|7a2f33 =pillow`},
 bag:{title:'Handbag',group:'Home',high:.42,parts:`
   hull 0 .14 0 .16 .14 .06 leather-brown #6a3a22|1c1d1f|a8743a|7a2430 =tub
   strut -.09 .26 0 -.05 .4 0 .006 leather-brown #2a1a12
   strut .09 .26 0 .05 .4 0 .006 leather-brown #2a1a12
   bar 0 .4 0 .006 .05 .006 leather-brown #2a1a12`},
 'umbrella.stand':{id:474,title:'Umbrella stand',group:'Home',size:[0,0,0],source:'',high:.85,parts:`
   rod 0 .25 0 .13 .25 .13 ?steel-painted $2a2c2e o.94
   strut .03 .08 .02 .1 .82 .05 .016 cotton #1c1d1f|2a3a6a
   strut -.04 .08 -.02 -.11 .8 .02 .016 cotton #7a1f24|e4e0d6
   strut 0 .08 -.05 .02 .84 -.11 .016 cotton #17181a|3f5a4a`},
 // Things on tables and counters.
 dinner:{title:'Plates and glasses for two',group:'Table',high:.16,parts:`
   rod 0 .008 0 .125 .008 .125 porcelain #f4f2ea >-.25 *2:0:0:.4
   rod 0 .0175 0 .07 .004 .07 bread #a8522a|7a8f3a|d9b26a|8a2f22 *2:0:0:.4
   box 0 .004 0 .004 .003 .1 stainless-steel *2:.32 *2:0:0:.4 @2
   rod 0 .004 0 .03 .002 .03 glass-clear #dfe8e6 *2:.24 @1
   rod 0 .04 0 .0035 .035 .0035 glass-clear #dfe8e6 *2:.24 @1
   ball 0 .105 0 .033 .042 .033 glass-clear #dfe8e6|7a1c2a *2:.24`},
 'cup.saucer':{title:'Cup of coffee',group:'Table',high:.07,parts:`
   rod 0 .005 0 .07 .005 .07 porcelain #f4f2ea >-.3
   rod 0 .038 0 .034 .028 .034 porcelain #f4f2ea >-.25 o.88
   rod 0 .055 0 .031 .002 .031 leather-brown #2a150c
   box .05 .012 .03 .003 .002 .05 stainless-steel @2`},
 beer:{title:'Glass of beer',group:'Table',high:.15,parts:`
   rod 0 .06 0 .036 .06 .036 glass-tinted $c9821c >-.12
   rod 0 .132 0 .041 .014 .041 foam #f4ecd8`},
 candle:{id:475,title:'Candle in a glass',group:'Lamps',size:[0,0,0],source:'',high:.09,light:[0,.07,0,.02,13,1900],parts:`
   rod 0 .04 0 .035 .04 .035 glass-clear #e8c890 o.9
   rod 0 .025 0 .03 .022 .03 wax #f0e2c0
   glow 0 .058 0 .004 .012 .004 -`},
 napkins:{title:'Napkins and sauce bottles',group:'Table',high:.19,parts:`
   box 0 .06 0 .06 .06 .05 chrome
   box 0 .06 .051 .035 .045 .001 paper #f4f4f0
   rod .1 .07 .02 .026 .07 .026 plastic-gloss #b81c1a
   rod .1 .165 .02 .012 .025 .012 plastic-gloss #f0ece4 >.5
   rod .16 .07 -.01 .026 .07 .026 plastic-gloss #e0b020
   rod .16 .165 -.01 .012 .025 .012 plastic-gloss #f0ece4 >.5
   rod -.1 .035 .01 .018 .035 .018 glass-clear #e8e8e4 @1`},
 'cake.stand':{title:'Cake under a glass dome',group:'Food',high:.25,parts:`
   rod 0 .05 0 .02 .05 .02 porcelain #f4f2ea
   rod 0 .105 0 .15 .008 .15 porcelain #f4f2ea
   rod 0 .16 0 .115 .045 .115 bread $7a4a2a
   rod 0 .207 0 .117 .005 .117 wax #f4ead8|5a2f1c|e8b0b8
   ball 0 .22 0 .013 .012 .013 wax #b8242a *3:.07 @1
   ball 0 .235 0 .012 .012 .012 brass @1`},
 'jar.sweets':{title:'Jars of sweets',group:'Food',high:.24,parts:`
   rod 0 .11 0 .065 .1 .065 glass-clear #d8323a|f0c83a|6ab04a|e98ab0|f4f0e4|e9822a *3:.16 &.004
   rod 0 .225 0 .05 .02 .05 chrome *3:.16`},
 'box.paper':{title:'Paper bags and a card reader',group:'Shop',high:.3,parts:`
   box -.1 .15 0 .1 .15 .05 paper $d9c49a
   box -.1 .13 .052 .05 .04 .001 paper #8a5a2a @1
   box .12 .03 .05 .035 .02 .07 plastic-matte #1c1d1f t-12
   tube .12 .055 .035 .025 .001 .025 - t-12 @1`},
 // Shops of one trade.
 'till.desk':{title:'Till on a counter',group:'Shop',high:.42,stands:[[0,-.6,0,'serve']],parts:`
   box 0 .055 0 .205 .055 .2 plastic-matte #26282b
   box 0 .2 -.02 .02 .09 .02 plastic-matte #26282b
   box 0 .29 0 .17 .115 .012 plastic-gloss #17181a t22
   box 0 .2944 -.0117 .156 .102 .0006 paper #dfe7ee t22
   box -.098 .2949 -.013 .05 .094 .0005 paper #fbfbf8 t22 @1
   box -.098 .3015 -.0112 .036 .003 .0004 paper #6a7078 *5:0:.0278:.0112 t22 @2
   box .052 .2949 -.013 .021 .019 .0005 paper #3a78b4|d88a30|4a9458|c44c3c|8a92a0 *4:.05 *4:0:.0445:.018 t22 @1
   box .15 .17 .13 .045 .012 .075 plastic-matte #3a3c3f t-14 @1
   rod .15 .135 .13 .01 .03 .01 plastic-matte #3a3c3f @1`},
 'easel.sign':{id:476,title:'Folding board',group:'Shop',size:[0,0,0],source:'',high:1.05,parts:`
   box 0 .5175 .14 .3 .53 .012 ?oak $5a4028 t-14
   box 0 .5175 -.14 .3 .53 .012 ?oak $5a4028 t14
   box 0 .5375 .154 .26 .44 .003 chalkboard t-14
   box -.03 .5375 .158 .16 .01 .001 paper #f0ece0 t-14 *4:0:.12 &.02 @1`},
 'rack.plants':{id:477,title:'Buckets of cut flowers',group:'Plants',size:[0,0,0],source:'',high:.99,joins:true,stands:[[0,.95,180,'look']],parts:`
   box 0 .1 .22 .6 .1 .2 ?pine $7a5c3c
   box 0 .22 -.18 .6 .22 .2 ?pine $7a5c3c
   rod 0 .35 .22 .1 .15 .1 zinc >-.2 *4:.29 &.012
   rod 0 .6 -.18 .1 .16 .1 zinc >-.2 *4:.29 &.012
   rod -0.435 0.55 0.22 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball -0.435 0.632 0.22 .0235 .021 .0235 silk #b8203a *5:.043 *4:0:0:.046 &.011 @2
   ball -0.435 0.602 0.22 .034 .004 .015 leaf #4a7a34|3a6428 *4:.055 *2:0:0:.13 &.035 t24 @2
   ball -0.435 0.62 0.22 .108 .035 .1 silk #b8203a @-2
   rod -0.145 0.55 0.22 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball -0.145 0.64 0.22 .0165 .027 .0165 silk #f0b02c *5:.041 *4:0:0:.046 &.013 @2
   ball -0.145 0.6 0.22 .011 .085 .003 leaf #5a8a42|4a7a38 *4:.052 *2:0:0:.12 &.03 t12 @2
   ball -0.145 0.62 0.22 .108 .035 .1 silk #f0b02c @-2
   rod 0.145 0.55 0.22 .066 .07 .066 leaf #3f6a2c >-.5 @1
   rod 0.145 0.64 0.22 .036 .0045 .036 silk #e8683a *3:.07 *3:0:0:.068 &.012 t16 @2
   rod 0.145 0.644 0.22 .013 .008 .013 felt #4a2c18 *3:.07 *3:0:0:.068 &.012 t16 @2
   ball 0.145 0.604 0.22 .03 .004 .016 leaf #4a7a34|3a6428 *4:.055 *2:0:0:.12 &.035 @2
   ball 0.145 0.62 0.22 .108 .035 .1 silk #e8683a @-2
   rod 0.435 0.55 0.22 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball 0.435 0.632 0.22 .0235 .021 .0235 silk #f2eee4 *5:.043 *4:0:0:.046 &.011 @2
   ball 0.435 0.602 0.22 .034 .004 .015 leaf #4a7a34|3a6428 *4:.055 *2:0:0:.13 &.035 t24 @2
   ball 0.435 0.62 0.22 .108 .035 .1 silk #f2eee4 @-2
   rod -0.435 0.81 -0.18 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball -0.435 0.93 -0.18 .0125 .062 .0125 silk #6f52b0 *5:.042 *4:0:0:.045 &.013 ^.4 @2
   ball -0.435 0.88 -0.18 .108 .06 .1 silk #6f52b0 @-2
   rod -0.145 0.81 -0.18 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball -0.145 0.892 -0.18 .0235 .021 .0235 silk #eec0cc *5:.043 *4:0:0:.046 &.011 @2
   ball -0.145 0.862 -0.18 .034 .004 .015 leaf #4a7a34|3a6428 *4:.055 *2:0:0:.13 &.035 t24 @2
   ball -0.145 0.88 -0.18 .108 .035 .1 silk #eec0cc @-2
   rod 0.145 0.81 -0.18 .066 .07 .066 leaf #3f6a2c >-.5 @1
   rod 0.145 0.9 -0.18 .036 .0045 .036 silk #f2ba20 *3:.07 *3:0:0:.068 &.012 t16 @2
   rod 0.145 0.904 -0.18 .013 .008 .013 felt #4a2c18 *3:.07 *3:0:0:.068 &.012 t16 @2
   ball 0.145 0.864 -0.18 .03 .004 .016 leaf #4a7a34|3a6428 *4:.055 *2:0:0:.12 &.035 @2
   ball 0.145 0.88 -0.18 .108 .035 .1 silk #f2ba20 @-2
   rod 0.435 0.81 -0.18 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball 0.435 0.89 -0.18 .026 .004 .02 leaf #7f9a72 *4:.045 *3:0:.045 *3:0:0:.05 &.03 t30 @2
   ball 0.435 0.88 -0.18 .108 .035 .1 leaf #7f9a72 @-2
   box 0 .4 .3245 .042 .03 .002 paper #f8f4e8 *4:.29 @2`},
 'rack.blooms':{id:612,title:'Buckets of flowers and greens',group:'Plants',size:[0,0,0],source:'',high:.99,joins:true,stands:[[0,.95,180,'look']],parts:`
   box 0 .1 .22 .6 .1 .2 ?pine $7a5c3c
   box 0 .22 -.18 .6 .22 .2 ?pine $7a5c3c
   rod 0 .35 .22 .1 .15 .1 zinc >-.2 *4:.29 &.012
   rod 0 .6 -.18 .1 .16 .1 zinc >-.2 *4:.29 &.012
   rod -0.435 0.55 0.22 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball -0.435 0.64 0.22 .0165 .027 .0165 silk #d23a64 *5:.041 *4:0:0:.046 &.013 @2
   ball -0.435 0.6 0.22 .011 .085 .003 leaf #5a8a42|4a7a38 *4:.052 *2:0:0:.12 &.03 t12 @2
   ball -0.435 0.62 0.22 .108 .035 .1 silk #d23a64 @-2
   rod -0.145 0.55 0.22 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball -0.145 0.632 0.22 .0235 .021 .0235 silk #f0a03c *5:.043 *4:0:0:.046 &.011 @2
   ball -0.145 0.602 0.22 .034 .004 .015 leaf #4a7a34|3a6428 *4:.055 *2:0:0:.13 &.035 t24 @2
   ball -0.145 0.62 0.22 .108 .035 .1 silk #f0a03c @-2
   rod 0.145 0.55 0.22 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball 0.145 0.63 0.22 .026 .004 .02 leaf #5f7f4a *4:.045 *3:0:.045 *3:0:0:.05 &.03 t30 @2
   ball 0.145 0.62 0.22 .108 .035 .1 leaf #5f7f4a @-2
   rod 0.435 0.55 0.22 .066 .07 .066 leaf #3f6a2c >-.5 @1
   rod 0.435 0.64 0.22 .036 .0045 .036 silk #f6f2ea *3:.07 *3:0:0:.068 &.012 t16 @2
   rod 0.435 0.644 0.22 .013 .008 .013 felt #4a2c18 *3:.07 *3:0:0:.068 &.012 t16 @2
   ball 0.435 0.604 0.22 .03 .004 .016 leaf #4a7a34|3a6428 *4:.055 *2:0:0:.12 &.035 @2
   ball 0.435 0.62 0.22 .108 .035 .1 silk #f6f2ea @-2
   rod -0.435 0.81 -0.18 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball -0.435 0.892 -0.18 .0235 .021 .0235 silk #d8487a *5:.043 *4:0:0:.046 &.011 @2
   ball -0.435 0.862 -0.18 .034 .004 .015 leaf #4a7a34|3a6428 *4:.055 *2:0:0:.13 &.035 t24 @2
   ball -0.435 0.88 -0.18 .108 .035 .1 silk #d8487a @-2
   rod -0.145 0.81 -0.18 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball -0.145 0.93 -0.18 .0125 .062 .0125 silk #4a6fc0 *5:.042 *4:0:0:.045 &.013 ^.4 @2
   ball -0.145 0.88 -0.18 .108 .06 .1 silk #4a6fc0 @-2
   rod 0.145 0.81 -0.18 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball 0.145 0.9 -0.18 .0165 .027 .0165 silk #f6f0dc *5:.041 *4:0:0:.046 &.013 @2
   ball 0.145 0.86 -0.18 .011 .085 .003 leaf #5a8a42|4a7a38 *4:.052 *2:0:0:.12 &.03 t12 @2
   ball 0.145 0.88 -0.18 .108 .035 .1 silk #f6f0dc @-2
   rod 0.435 0.81 -0.18 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball 0.435 0.892 -0.18 .0235 .021 .0235 silk #c8283a *5:.043 *4:0:0:.046 &.011 @2
   ball 0.435 0.862 -0.18 .034 .004 .015 leaf #4a7a34|3a6428 *4:.055 *2:0:0:.13 &.035 t24 @2
   ball 0.435 0.88 -0.18 .108 .035 .1 silk #c8283a @-2
   box 0 .4 .3245 .042 .03 .002 paper #f8f4e8 *4:.29 @2`},
 'plant.tall':{id:478,title:'Fig tree in a pot',group:'Plants',size:[0,0,0],source:'',high:1.95,parts:`
   rod 0 .2 0 .2 .2 .2 ?terracotta $c9c4b8 >-.2
   rod 0 .385 0 .185 .008 .185 soil
   strut 0 .38 0 .04 1.2 .02 .017 bark #5a4a38
   strut .04 1.1 .02 -.14 1.62 .1 .011 bark #5a4a38
   strut .04 1.1 .02 .2 1.66 -.1 .011 bark #5a4a38
   ball 0 1.5 .08 .12 .012 .075 leaf #2f5a2a|3f6f34|24481f r25 t38 *3:.24 *3:0:.22 &.07 @1
   ball .02 1.62 -.1 .115 .012 .07 leaf #3f6f34|2f5a2a|4a7a3a r150 t42 *3:.22 *3:0:.2 &.07 @1
   ball -.04 1.44 -.02 .07 .012 .12 leaf #24481f|3f6f34 r80 t-35 *2:.34 *4:0:.17 &.07 @1
   ball 0 1.52 0 .33 .38 .3 leaf #2f5a2a @-1`},
 // A box of three feet for a small tree, as roof gardens have them.
 'planter.tree':{id:611,title:'Tree in a planter',group:'Plants',size:[0,0,0],source:'',high:3.3,parts:`
   box 0 .3 0 .52 .3 .52 ?corten $6a4a38|8a8d88|4a4c4a
   box 0 .585 0 .47 .02 .47 soil
   box 0 .605 0 .5 .012 .03 ?corten $6a4a38|8a8d88|4a4c4a *2:0:0:.97 @1
   strut 0 .58 0 .05 2.45 .02 .03 bark #6a5a48
   strut .04 1.6 .02 -.32 2.35 .12 .018 bark #6a5a48 @1
   strut .04 1.6 .02 .36 2.45 -.16 .018 bark #6a5a48 @1
   strut .05 1.9 .02 .06 2.7 .3 .016 bark #6a5a48 @1
   ball 0 .66 0 .42 .09 .42 leaf #3f6a34|56763a|6a7a3a @-2
   ball 0 .68 0 .1 .05 .09 leaf #3f6a34|56763a|6a7a3a|4a6a2c *5:.17 *5:0:0:.17 &.05 @2
   ball -.27 2.36 .14 .4 .28 .4 leaf #3a5e2c|325428|4a6a30 @-2
   ball .3 2.44 -.16 .4 .3 .4 leaf #3a5e2c|325428|4a6a30 @-2
   ball .03 2.74 .04 .42 .3 .42 leaf #42682f|38592a|527236 @-2
   ball -.24 2.42 .1 .3 .26 .3 leaf #35562a|2f4f26|44602c @2
   ball .28 2.5 -.12 .32 .28 .3 leaf #35562a|2f4f26|44602c @2
   ball .04 2.8 .08 .3 .26 .3 leaf #3a5e2c|325428|486632 @2
   ball 0 2.3 0 .19 .014 .12 leaf #4a7434|3f6630|5f7f3a|6b8c42 r40 t30 *5:.33 *3:0:0:.48 &.12 @1
   ball .02 2.66 0 .19 .014 .12 leaf #527c3a|466c34|66863e|759448 r140 t38 *4:.36 *3:0:0:.44 &.13 @1
   ball .03 3.02 0 .18 .014 .12 leaf #5b8640|4a7434|66863e|759448 r80 t30 *3:.3 *2:0:0:.36 &.12 @1
   ball 0 2.18 0 .17 .014 .11 leaf #4a7434|3f6630|5f7f3a|6b8c42 r20 t34 *5:.27 *3:0:0:.36 &.12 @2
   ball 0 2.42 0 .18 .014 .115 leaf #527c3a|466c34|66863e|3f6630 r70 t48 *5:.27 *4:0:0:.33 &.13 @2
   ball .02 2.68 0 .18 .014 .115 leaf #527c3a|466c34|66863e|759448 r125 t40 *5:.27 *3:0:0:.36 &.13 @2
   ball .03 2.94 .03 .17 .014 .11 leaf #5b8640|4a7434|66863e|759448 r160 t52 *4:.24 *3:0:0:.27 &.12 @2
   ball .04 3.13 .05 .14 .014 .1 leaf #66863e|5b8640|759448 r15 t30 *3:.2 *2:0:0:.22 &.09 @2`},
 'plants.shelf':{title:'Pots of small plants',group:'Plants',high:.29,parts:`
   rod -.24 .055 0 .05 .055 .05 terracotta #c0623a >-.25
   rod -.08 .055 0 .05 .055 .05 porcelain #e8e2d4 >-.25
   rod .08 .055 0 .05 .055 .05 terracotta #b8552f >-.25
   rod .24 .055 0 .05 .055 .05 porcelain #7f98a0 >-.25
   rod 0 .107 0 .044 .002 .044 soil *4:.16
   ball -.24 .2 0 .012 .1 .004 leaf #4a6f3a|5f8a48|3f6234 *3:.022 *3:0:0:.024 &.012 t7 ^.4
   ball -.08 .15 0 .032 .005 .022 leaf #3f7a34|2f6228 *3:.035 *3:0:0:.036 &.02 t18 @1
   ball -.08 .175 0 .014 .012 .014 silk #e2446a *3:.032 *3:0:0:.032 &.014 @1
   ball -.08 .16 0 .06 .04 .06 leaf #3f7a34 @-1
   limb .08 .165 0 .034 .062 .034 leaf #4f7a46 b.3
   limb .114 .155 0 .016 .03 .016 leaf #4f7a46 b.3
   ball .08 .232 0 .014 .012 .014 silk #f0c23a @1
   ball .24 .16 0 .085 .004 .014 leaf #5f9a3f|4a8030 r0 t0 &.01
   ball .24 .165 0 .085 .004 .014 leaf #5f9a3f r60 @1
   ball .24 .17 0 .085 .004 .014 leaf #4a8030 r120 @1
   ball .24 .19 0 .05 .004 .012 leaf #6fa84a r30 @1
   ball .24 .19 0 .05 .004 .012 leaf #6fa84a r90 @1`},
 vase:{id:479,title:'Tall vase with branches',group:'Plants',size:[0,0,0],source:'',high:1.5,parts:`
   rod 0 .3 0 .13 .3 .13 porcelain $2f4a5a >.3
   strut 0 .55 0 .15 1.35 .08 .006 bark #4a3a2c
   strut 0 .55 0 -.2 1.25 -.05 .006 bark #4a3a2c
   strut 0 .55 0 .02 1.45 -.14 .006 bark #4a3a2c
   ball 0 1.33 0 .028 .024 .028 silk #f0c4cc|f4e8e4|e8a0b0 *6:.07 *4:0:.12 &.08 @1`},
 'rack.tools':{title:'Tools on a board',group:'Tools',high:1,wall:true,joins:true,parts:`
   box 0 .5 .01 .6 .5 .01 plywood
   box 0 .7 .03 .012 .12 .006 chrome *9:.12 ^.4
   box 0 .32 .032 .016 .1 .012 plastic-gloss #c8281e|1f5fa8|e0a020 *8:.13 ^.3
   box 0 .45 .034 .008 .06 .006 chrome *8:.13 ^.3 @1`},
 'stand.bike':{id:480,title:'Repair stand with a bicycle',group:'Tools',size:[0,0,0],source:'',high:1.5,parts:`
   rod 0 .012 0 .3 .012 .3 steel-painted #1c1d1f
   rod 0 .75 0 .025 .75 .025 steel-painted #1c1d1f
   strut 0 1.42 0 0 1.42 .22 .02 steel-painted #1c1d1f
   strut 0 1.4 .24 0 .95 .3 .014 ?steel-painted $b8242a
   strut 0 1.38 .24 .52 1.36 .24 .015 ?steel-painted $b8242a
   strut 0 .95 .24 .52 1.32 .24 .016 ?steel-painted $b8242a
   strut 0 .95 .24 -.42 .98 .24 .009 ?steel-painted $b8242a
   strut 0 1.38 .24 -.42 .98 .24 .009 ?steel-painted $b8242a
   strut .52 1.38 .24 .62 .98 .24 .012 ?steel-painted $b8242a
   log .62 .98 .24 .345 .012 .345 rubber #17181a o.95
   log -.42 .98 .24 .345 .012 .345 rubber #17181a o.95
   log .62 .98 .24 .325 .008 .325 aluminium o.96
   log -.42 .98 .24 .325 .008 .325 aluminium o.96
   box 0 1.47 .24 .13 .02 .06 leather-black
   log .545 1.445 .24 .011 .2 .011 steel-painted #1c1d1f
   strut .52 1.36 .24 .545 1.44 .24 .012 steel-painted #1c1d1f`},
 ladder:{id:481,title:'Step ladder',group:'Tools',size:[0,0,0],source:'',high:1.7,parts:`
   beam .21 0 .32 .15 1.68 0 .018 aluminium
   beam -.21 0 .32 -.15 1.68 0 .018 aluminium
   beam .2 0 -.36 .15 1.62 -.03 .014 aluminium
   beam -.2 0 -.36 -.15 1.62 -.03 .014 aluminium
   box 0 .25 .272 .195 .012 .04 aluminium
   box 0 .5 .224 .187 .012 .04 aluminium
   box 0 .75 .177 .178 .012 .04 aluminium
   box 0 1 .129 .17 .012 .04 aluminium
   box 0 1.25 .08 .162 .012 .04 aluminium
   box 0 1.5 .03 .155 .014 .1 plastic-gloss #c8281e`},
 toolbox:{id:482,title:'Toolbox',group:'Tools',size:[0,0,0],source:'',high:.3,parts:`
   box 0 .1 0 .25 .1 .11 ?steel-painted $b8242a
   box 0 .21 0 .252 .012 .112 ?steel-painted $8f1c20
   strut -.12 .22 0 -.12 .28 0 .008 chrome
   strut .12 .22 0 .12 .28 0 .008 chrome
   bar 0 .28 0 .011 .13 .011 rubber
   box 0 .19 .113 .03 .02 .004 chrome *2:.3`},
 scales:{id:483,title:'Shop scales',group:'Shop',size:[0,0,0],source:'',high:.42,parts:`
   box 0 .05 0 .17 .05 .15 enamel $e8e4da
   box 0 .118 0 .15 .006 .14 stainless-steel
   rod 0 .11 0 .02 .012 .02 stainless-steel
   box 0 .22 -.13 .02 .12 .015 enamel $e8e4da
   box 0 .36 -.13 .11 .055 .03 enamel $e8e4da
   tube 0 .36 -.0985 .09 .035 .001 -`},
 'pool.table':{id:484,title:'Pool table',group:'Games',size:[[1.473,1.651],0,[2.743,2.921]],source:'WPA, 9 feet: a bed of 127 x 254 cm within rails of 10 to 19 cm',high:.82,parts:`
   box 0 .72 0 .635 .04 1.27 felt $1f6a4a
   box 0 .765 0 .07 .035 1.415 ?walnut $5a3420 *2:1.41
   box 0 .765 0 .775 .035 .07 ?walnut $5a3420 *2:0:0:2.69
   box 0 .775 0 .018 .02 1.2 felt $1a5a3e *2:1.24
   box 0 .775 0 .56 .02 .018 felt $1a5a3e *2:0:0:2.51
   box 0 .62 0 .7 .09 1.35 ?walnut $5a3420
   box 0 .28 0 .08 .28 .08 ?walnut $4a2a1a *2:1.1 *2:0:0:2.2
   rod 0 .79 0 .06 .012 .06 rubber #0c0c0c *2:1.27 *3:0:0:1.27 @1
   ball 0 .789 -.6 .0286 .0286 .0286 porcelain #e0b020|1f3f9a|b8241e|4a1f6a|d8641e|1f6a3a|6a1a1a|17181a *4:.06 *4:0:0:.055 @1 &.004
   ball .1 .789 .62 .0286 .0286 .0286 porcelain #f4f0e4 @1
   beam -.45 .768 .25 .77 .809 1.05 .007 beech @1`},
 // Hotels, halls and offices.
 reception:{id:490,title:'Reception desk',group:'Shop',size:[0,[1.05,1.15],0],source:'',high:1.1,joins:true,tops:[[0,1.1,.1,.55,.14]],stands:[[0,-.65,0,'serve'],[0,.8,180,'queue']],parts:`
   box 0 .52 .18 .6 .52 .12 ?walnut $5a3a26
   box 0 1.07 .15 .6 .03 .19 ?marble-white
   box 0 .74 -.12 .6 .015 .24 ?walnut $5a3a26
   box 0 .52 .303 .56 .44 .004 ?walnut $6a4630 @1
   box 0 .05 .3 .6 .05 .012 brass`},
 'rack.keys':{id:491,title:'Pigeonholes with keys',group:'Shop',size:[0,0,0],source:'',high:1.1,wall:true,joins:true,parts:`
   box 0 .55 .01 .5 .55 .01 ?walnut $4a2f1e
   box 0 .55 .09 .008 .55 .08 ?walnut $5a3a26 *7:.165
   box 0 .55 .09 .5 .008 .08 ?walnut $5a3a26 *7:0:.18
   box 0 .594 .14 .012 .035 .006 brass *6:.165 *6:0:.18 %.7 &.004 @1
   box .02 .51 .07 .05 .035 .003 paper #f0ead8 *6:.165 *6:0:.18 %.35 t-12 @2`},
 'lift.doors':{id:492,title:'Lift doors',group:'Shop',size:[1.26,2.28,0],source:'',high:2.28,wall:true,stands:[[0,.9,180,'wait']],parts:`
   box 0 1.09 .03 .09 1.09 .03 ?stainless-steel *2:1.08
   box 0 2.19 .03 .63 .09 .03 ?stainless-steel
   box 0 1.05 .012 .2215 1.05 .012 ?stainless-steel ~.4 *2:.447
   tube 0 2.19 .0615 .07 .03 .001 -
   box .54 1.05 .0615 .035 .09 .002 brass @1
   tube .54 1.06 .064 .012 .012 .001 - @1`},
 trolley:{id:493,title:'Luggage trolley',group:'Transport',size:[0,0,0],source:'',high:1.85,parts:`
   box 0 .22 0 .5 .02 .3 wool-carpet $7a1f2a
   box 0 .19 0 .53 .02 .33 brass
   bar 0 .07 0 .07 .02 .07 rubber *2:.86 *2:0:0:.46
   box 0 .15 0 .026 .025 .02 brass *2:.86 *2:0:0:.46
   rod 0 1 0 .016 .8 .016 brass *2:.94 *2:0:0:.54
   strut .47 1.78 .27 .1 1.85 0 .016 brass
   strut -.47 1.78 .27 -.1 1.85 0 .016 brass
   strut .47 1.78 -.27 .1 1.85 0 .016 brass
   strut -.47 1.78 -.27 -.1 1.85 0 .016 brass
   bar 0 1.85 0 .016 .12 .016 brass
   hull -.18 .44 0 .22 .2 .14 leather-brown #5a3a24|2a3a4a|7a2430 =pillow
   hull .24 .36 .02 .18 .12 .2 leather-brown #1c1d1f|a8743a =pillow`},
 rug:{id:494,title:'Rug',group:'Home',size:[2,0,3],source:'',high:.012,parts:`
   box 0 .004 0 1 .004 1.5 wool-carpet $7a2a2c
   box 0 .0085 0 .88 .0012 1.38 wool-carpet #c9a86a
   box 0 .0103 0 .82 .0012 1.32 wool-carpet $5a2224
   box 0 .0121 0 .3 .0012 .3 wool-carpet #c9a86a|2f3f5a r45 *3:0:0:.84 @1`},
 runner:{title:'Doormat',group:'Home',high:.012,parts:`
   box 0 .006 0 .75 .006 .45 rubber #2a2c2c`},
 'machine.tickets':{id:495,title:'Ticket machine',group:'Shop',size:[0,0,0],source:'',high:1.65,joins:true,stands:[[0,.65,180,'queue']],parts:`
   box 0 .82 0 .3 .82 .22 ?enamel $dfe3e4
   box 0 1.2 .222 .27 .32 .004 plastic-gloss #26282c
   box 0 1.28 .2265 .22 .16 .0008 paper #e6eef6
   box 0 1.405 .2275 .21 .022 .0006 paper #1f6a4a|1c4f9a|a8242a @1
   box 0 1.27 .2275 .044 .032 .0006 paper #4a8ad0|e8a03a|58a86a|d85a5a *4:.104 *3:0:.085 @1
   tube 0 1.485 .2265 .25 .005 .0015 -
   box 0 .98 .228 .035 .018 .004 plastic-gloss #e9e4da|c8281e|3a9ad0|e0b020 *6:.08 *3:0:.045 @1
   box 0 .62 .222 .2 .07 .004 stainless-steel
   box .2 .85 .226 .02 .04 .004 chrome @1`},
 'gate.fare':{id:496,title:'Ticket gate',group:'Transport',size:[0,[.9,1.1],0],source:'',high:1,parts:`
   box 0 .48 0 .1 .48 .9 stainless-steel
   box 0 .975 0 .105 .02 .92 plastic-gloss #2a2e33
   box 0 .999 .72 .06 .004 .09 plastic-gloss #1f6fb0
   tube 0 1 .5 .03 .003 .03 - @1
   box .16 .75 0 .06 .2 .012 plastic-gloss #c8281e`},
 'board.trains':{id:497,title:'Board of departures',group:'Transport',size:[0,0,0],source:'',high:1.3,parts:`
   box 0 .35 0 1.1 .35 .08 plastic-gloss #101418
   box -.28 .52 .082 .62 .035 .002 paper #e8b84a
   box -.55 .21 .082 .3 .03 .002 paper #e8b84a|f0ece0 *4:0:.1 @1
   box .2 .21 .082 .22 .03 .002 paper #f0ece0|7ad08a *4:0:.1 @1
   tube .85 .21 .082 .1 .02 .001 - *4:0:.1
   strut .8 .7 0 .8 1.3 0 .015 steel-painted #2a2c2e
   strut -.8 .7 0 -.8 1.3 0 .015 steel-painted #2a2c2e`},
 'bench.station':{id:498,title:'Station bench',group:'Seats',size:[1.8,0,0],source:'',high:.82,seats:[[-.6,.46,.02,0],[0,.46,.02,0],[.6,.46,.02,0]],parts:`
   box 0 .44 .02 .9 .018 .21 ?oak $8a6238
   box 0 .68 -.21 .9 .13 .015 ?oak $8a6238 t-8
   box 0 .22 .02 .02 .22 .2 cast-iron #2a2e30 *2:1.5
   strut 0 .44 -.18 0 .82 -.235 .016 cast-iron #2a2e30 *2:1.5
   box 0 .52 .02 .015 .07 .18 cast-iron #2a2e30 *2:.6 @1`},
 'bench.gallery':{id:499,title:'Bench of a museum',group:'Seats',size:[0,[.43,.485],0],source:'ADA 903.5: the seat of a bench lies 43 to 48.5 cm high',high:.45,seats:[[-.55,.45,0,0],[0,.45,0,0],[.55,.45,0,0]],parts:`
   hull 0 .405 0 .85 .045 .26 ?leather-black $26241f =pillow
   box 0 .345 0 .83 .015 .25 oak
   box 0 .17 0 .025 .17 .22 oak *2:1.4`},
 'case.tall':{id:500,title:'Museum showcase',group:'Art',size:[0,0,0],source:'',high:2,stands:[[0,1.1,180,'look']],parts:`
   box 0 .42 0 .45 .42 .3 ?painted-wood $33363a
   box 0 1.96 0 .45 .04 .3 ?painted-wood $33363a
   pane 0 1.38 .294 .44 .54 .003 -
   pane 0 1.38 -.294 .44 .54 .003 -
   pane .444 1.38 0 .003 .54 .28 -
   pane -.444 1.38 0 .003 .54 .28 -
   tube 0 1.915 0 .4 .004 .02 -
   box 0 .86 0 .44 .02 .29 linen #d9d2c0
   rod 0 1.06 0 .085 .17 .085 porcelain $a8542f|2f4a6a|d9c49a >.35
   rod 0 1.28 0 .05 .06 .05 porcelain $a8542f|2f4a6a|d9c49a >-.4
   box .3 .9 .15 .05 .035 .002 paper #f0ece0 t-30 @1
   ball -.27 .93 .05 .06 .045 .06 bronze @1`},
 'painting.large':{id:501,title:'Large painting',group:'Art',size:[1.7,1.3,0],source:'',high:1.3,wall:true,stands:[[0,1.9,180,'look']],parts:`
   box 0 .65 .022 .85 .65 .022 ?oak $1e1a16
   box 0 .65 .045 .82 .62 .003 linen #d8cbb0|2a3440|b8b4a4
   box -.25 .75 .049 .4 .35 .0008 linen #b8542f|c9a24a|5a7a86|33402f
   box .32 .5 .0505 .28 .3 .0008 linen #1f2a3a|e0d4b8|8a2f2a|6a8a7a
   box .1 .95 .052 .5 .06 .0008 linen #e8dcc0|1c1d1f|c94a2a @1
   box -.45 .32 .052 .2 .12 .0008 linen #3f5a4a|d9b86a|2a2c30 @1`},
 'painting.tall':{id:502,title:'Abstract painting',group:'Art',size:[1,1.4,0],source:'',high:1.4,wall:true,stands:[[0,1.9,180,'look']],parts:`
   box 0 .7 .02 .5 .7 .02 linen $ece6d8
   box 0 1.02 .041 .42 .28 .001 linen #a8281e|d98a2a|24406a|3f3a36
   box 0 .4 .041 .42 .24 .001 linen #e0a030|7a1f2a|1c1f2a|8a9a86
   box 0 .7 .0425 .42 .03 .0008 linen #1c1d1f|f0e4c4 @1`},
 'sculpture':{id:503,title:'Stone sculpture',group:'Art',size:[0,0,0],source:'',high:1.9,stands:[[0,1.4,180,'look']],parts:`
   box 0 .35 0 .28 .35 .28 ?plaster-smooth $f0eee8
   limb 0 1.05 0 .2 .4 .15 ?marble-white >.3 r20
   limb .08 1.5 .03 .14 .32 .11 ?marble-white >-.3 t14 r40
   ball -.03 1.78 .05 .12 .13 .11 ?marble-white`},
 // Libraries, churches and other halls.
 'table.reading':{id:504,title:'Reading table with lamps',group:'Tables',size:[2.4,0,1.2],source:'',high:1.16,tops:[[0,.76,0,1.1,.5]],parts:`
   box 0 .74 0 1.2 .02 .6 ?oak $7a4e2c
   box 0 .66 0 1.1 .05 .5 ?oak $6a4226
   box 0 .32 0 .045 .32 .045 ?oak $6a4226 *2:2.1 *2:0:0:.96
   rod 0 .765 0 .06 .006 .06 brass *2:1.1
   rod 0 .92 0 .008 .15 .008 brass *2:1.1
   bar 0 1.1 0 .05 .14 .05 glass-tinted #1f6a3a *2:1.1
   glow 0 1.055 0 .11 .006 .02 - *2:1.1
   box 0 .775 .36 .09 .012 .12 linen #7a2f2a|25384f|39543f|c7b48a *4:.55 &.06 r8 @1
   box 0 .765 -.36 .1 .003 .14 paper #f4f0e4 *4:.55 &.06 @1`},
 'shelf.library':{id:505,title:'Library shelves',group:'Shelves',size:[1,0,0],source:'',high:2.25,joins:true,stands:[[0,.75,180,'look']],parts:`
   box 0 1.12 -.13 .5 1.12 .012 ?oak $6a4630
   box 0 1.12 0 .016 1.12 .15 ?oak $6a4630 *2:.97
   box 0 2.23 .01 .5 .03 .17 ?oak $6a4630
   box 0 .06 .01 .49 .06 .15 ?oak $6a4630
   box 0 1.03 0 .485 .012 .15 ?oak $6a4630 *6:0:.36
   box 0 1.18 0 .46 .12 .1 linen #5a3a2c *6:0:.36 @-2
   box 0 .275 .01 .0165 .132 .1 leather-brown #5a2a20|2a3a2c|6a4a28|24304a|7a5a34 *27:.0355 ^.25 &.002 @2 %.96
   box 0 .635 .01 .0165 .132 .1 linen #7a2f2a|25384f|c7b48a|39543f|8a6a3c *27:.0355 ^.3 &.002 @2 %.95
   box 0 .995 .01 .0165 .132 .1 leather-brown #6a3a24|3a2a20|2f3f5a|7a6a44 *27:.0355 ^.25 &.002 @2 %.95
   box 0 1.355 .01 .0165 .132 .1 linen #33465e|a9947a|6b2a24|d8cfb9 *27:.0355 ^.3 &.002 @2 %.96
   box 0 1.715 .01 .0165 .132 .1 leather-brown #5a2a20|6a4a28|24304a|2a3a2c *27:.0355 ^.25 &.002 @2 %.94
   box 0 2.065 .01 .0165 .115 .1 linen #7a5a34|3a4a3c|8a6a3c *27:.0355 ^.25 &.002 @2 %.85`},
 pew:{id:506,title:'Pew',group:'Seats',size:[0,0,[.85,.95]],source:'',high:.92,joins:true,seats:[[-1.05,.45,-.03,0],[-.52,.45,-.03,0],[0,.45,-.03,0],[.52,.45,-.03,0],[1.05,.45,-.03,0]],parts:`
   box 0 .435 -.05 1.4 .018 .2 ?oak $5a3a22
   box 0 .7 -.27 1.4 .2 .016 ?oak $5a3a22 t-6
   box 0 .45 -.08 .03 .45 .25 ?oak $4a2e1a *2:2.8
   box 0 .2 -.06 .025 .2 .18 ?oak $4a2e1a
   box 0 .91 -.3 1.4 .014 .06 ?oak $4a2e1a
   box 0 .17 .36 1.35 .02 .08 ?oak $5a3a22
   box 0 .085 .36 .02 .085 .06 ?oak $4a2e1a *3:1.2 @1`},
 'pew.short':{title:'Short pew',group:'Seats',high:.92,joins:true,seats:[[-.55,.45,-.03,0],[0,.45,-.03,0],[.55,.45,-.03,0]],parts:`
   box 0 .435 -.05 .85 .018 .2 ?oak $5a3a22
   box 0 .7 -.27 .85 .2 .016 ?oak $5a3a22 t-6
   box 0 .45 -.08 .03 .45 .25 ?oak $4a2e1a *2:1.7
   box 0 .91 -.3 .85 .014 .06 ?oak $4a2e1a
   box 0 .17 .36 .8 .02 .08 ?oak $5a3a22
   box 0 .085 .36 .02 .085 .06 ?oak $4a2e1a *2:1.3 @1`},
 altar:{id:507,title:'Altar',group:'Art',size:[2,[.95,1],0],source:'',high:1.45,parts:`
   box 0 .06 0 1.5 .06 .9 ?limestone
   box 0 .52 0 .8 .4 .35 ?marble-white
   box 0 .955 0 1 .035 .45 ?marble-white
   box 0 .993 0 1.005 .004 .32 linen #f4f1e8
   box 0 .72 0 .004 .27 .32 linen #f4f1e8 *2:2.006
   rod 0 1.12 0 .025 .12 .025 wax #f4ecd8 *2:1.5
   rod 0 1.01 0 .05 .018 .05 brass *2:1.5
   glow 0 1.26 0 .006 .018 .006 - *2:1.5
   box 0 1.2 -.1 .012 .2 .012 brass
   box 0 1.29 -.1 .09 .012 .012 brass`},
 crucifix:{id:508,title:'Crucifix',group:'Art',size:[0,0,0],source:'',high:2.2,wall:true,parts:`
   box 0 1.1 .04 .06 1.1 .035 ?oak $3a2416
   box 0 1.62 .04 .6 .06 .035 ?oak $3a2416
   limb 0 1.24 .11 .085 .3 .06 skin #d8b890 >.2
   limb 0 .72 .11 .06 .34 .055 skin #d8b890 >.4
   ball .02 1.68 .13 .07 .09 .075 skin #d8b890
   strut .06 1.5 .11 .52 1.64 .09 .028 skin #d8b890
   strut -.06 1.5 .11 -.52 1.64 .09 .028 skin #d8b890`},
 'stand.candles':{id:509,title:'Stand of votive candles',group:'Lamps',size:[0,0,0],source:'',high:1,light:[0,1.05,.05,.12,180,1900],parts:`
   box 0 .4 -.1 .02 .4 .2 cast-iron #1c1a18 *2:.9
   box 0 .8 .1 .5 .012 .06 cast-iron #1c1a18
   box 0 .87 -.03 .5 .012 .06 cast-iron #1c1a18
   box 0 .94 -.16 .5 .012 .06 cast-iron #1c1a18
   rod 0 .84 .1 .024 .03 .024 glass-tinted #b8241e|e8c890 *8:.115 %.9 @1
   rod 0 .91 -.03 .024 .03 .024 glass-tinted #b8241e|e8c890 *8:.115 %.9 @1
   rod 0 .98 -.16 .024 .03 .024 glass-tinted #b8241e|e8c890 *8:.115 %.9 @1
   glow 0 .885 .1 .005 .013 .005 - *8:.115 %.55
   glow 0 .955 -.03 .005 .013 .005 - *8:.115 %.55
   glow 0 1.025 -.16 .005 .013 .005 - *8:.115 %.55
   box 0 .835 -.03 .015 .03 .04 cast-iron #1c1a18 *2:.9 @1
   box 0 .865 -.16 .015 .07 .04 cast-iron #1c1a18 *2:.9 @1`},
 font:{id:510,title:'Font',group:'Art',size:[0,0,0],source:'',high:1.05,parts:`
   rod 0 .06 0 .4 .06 .4 ?limestone
   rod 0 .42 0 .13 .32 .13 ?limestone >.12
   rod 0 .88 0 .42 .15 .42 ?limestone >-.55
   rod 0 1.03 0 .43 .02 .43 ?limestone o.82
   rod 0 1.01 0 .36 .004 .36 glass-tinted #4a6a70`},
 confessional:{id:511,title:'Confessional',group:'Art',size:[0,0,0],source:'',high:2.5,parts:`
   box 0 1.2 -.4 1.15 1.2 .03 ?walnut $4a2e1c
   box 0 1.15 0 .025 1.15 .42 ?walnut $4a2e1c *2:2.26
   box 0 1.15 0 .025 1.15 .42 ?walnut $4a2e1c *2:.76
   box 0 2.32 0 1.18 .06 .46 ?walnut $5a3a24
   hull 0 2.44 .1 .5 .1 .3 ?walnut $5a3a24 =wedge
   box 0 .55 .4 .35 .55 .02 ?walnut $5a3a24
   box 0 1.2 .4 .33 .95 .02 velvet $5a1a22 *2:1.52
   bar 0 2.16 .4 .012 1.12 .012 brass @1`},
 organ:{id:512,title:'Organ',group:'Music',size:[0,0,0],source:'',high:4.6,parts:`
   box 0 1.1 0 1.5 1.1 .45 ?oak $5a3a22
   box 0 2.3 0 1.55 .1 .5 ?oak $6a4628
   rod 0 3.3 .3 .055 .95 .055 aluminium #c9ccd0 *9:.13
   rod .95 3 .28 .06 .7 .06 aluminium #c9ccd0 *4:.14
   rod -.95 3 .28 .06 .7 .06 aluminium #c9ccd0 *4:.14
   box 0 3.4 -.05 1.5 1.1 .2 ?oak $4a2e1a
   box 0 4.5 .05 1.55 .07 .4 ?oak $6a4628
   box 0 1 .5 .6 .03 .12 porcelain #f4f0e4
   box 0 1.03 .47 .008 .012 .05 plastic-gloss #17181a *18:.06 @1
   box 0 .5 .95 .6 .03 .16 ?oak $5a3a22
   box 0 .25 .95 .03 .25 .14 ?oak $5a3a22 *2:1`},
 'basin.mirror':{id:520,title:'Mirror place of a hairdresser',group:'Shop',size:[0,0,0],source:'',high:2.05,joins:true,stands:[[-.5,1.3,150,'serve']],parts:`
   box 0 .78 .14 .6 .025 .16 ?marble-white
   box 0 .6 .12 .5 .15 .13 ?painted-wood $33363a
   box 0 1.45 .015 .38 .56 .012 ?painted-wood $1c1d1f
   box 0 1.45 .029 .35 .53 .002 mirror
   tube 0 1.45 .03 .012 .5 .012 - *2:.79
   rod 0 .855 .13 .025 .05 .025 plastic-gloss #f4f0e8|2a5a6a|c94a5a|17181a|c9a24a *6:.11 &.012 ^.4
   box .28 .815 .17 .1 .012 .06 cotton #f4f2ea @1`},
 'pole.barber':{id:521,title:"Barber's pole",group:'Shop',size:[0,0,0],source:'',high:.66,wall:true,parts:`
   rod 0 .35 .12 .06 .24 .06 plastic-gloss #f4f2ec
   rod 0 .35 .12 .062 .018 .062 plastic-gloss #c8241e|1f4fa0|c8241e *5:0:.1 t24
   rod 0 .62 .12 .075 .035 .075 chrome >.4
   rod 0 .08 .12 .075 .035 .075 chrome >-.4
   strut 0 .6 .1 0 .6 0 .02 chrome
   strut 0 .1 .1 0 .1 0 .02 chrome`},
 'washer.stack':{id:522,title:'Launderette machine',group:'Home',size:[0,0,0],source:'',high:1.9,joins:true,stands:[[0,.8,180,'serve']],parts:`
   box 0 .95 0 .345 .95 .38 ?enamel $e6e8ea
   box 0 .06 0 .35 .06 .385 plastic-matte #3a3c40
   log 0 .55 .382 .235 .014 .235 stainless-steel o.72
   log 0 .55 .376 .17 .01 .17 glass-tinted #20282c
   log 0 1.38 .382 .255 .014 .255 stainless-steel o.76
   log 0 1.38 .376 .2 .01 .2 glass-tinted #20282c
   box 0 .93 .382 .3 .05 .006 plastic-gloss #2a5a8a
   tube .17 .93 .389 .05 .02 .001 -
   ball -.03 .5 .36 .09 .07 .03 cotton #c94a4a|4a7ab0|f0ece0 @1
   log -.2 .93 .39 .02 .008 .02 chrome *3:.08 @1`},
 'table.folding':{id:523,title:'Table to fold laundry on',group:'Tables',size:[0,.9,0],source:'',high:.9,tops:[[0,.9,0,.6,.28]],parts:`
   box 0 .88 0 .75 .02 .38 plastic-gloss $e8e6de
   box 0 .43 0 .02 .43 .02 steel-painted #c9ccd0 *2:1.4 *2:0:0:.66
   box 0 .2 0 .7 .012 .34 steel-painted #c9ccd0`},
 basket:{id:524,title:'Laundry basket',group:'Home',size:[0,0,0],source:'',high:.38,parts:`
   hull 0 .15 0 .27 .15 .19 ?plastic-gloss $3a7ab0 =tub
   ball -.06 .31 0 .16 .06 .13 cotton #f0ece0|c94a4a|4a6a9a
   ball .1 .32 .03 .12 .05 .11 cotton #7a8a5a|e8c86a|f0ece0`},
 popcorn:{id:525,title:'Popcorn machine',group:'Food',size:[0,0,0],source:'',high:.85,parts:`
   box 0 .1 0 .28 .1 .22 ?enamel $b8241e
   box 0 .8 0 .28 .05 .22 ?enamel $b8241e
   pane 0 .48 .215 .26 .28 .003 -
   pane .275 .48 0 .003 .28 .2 -
   pane -.275 .48 0 .003 .28 .2 -
   box 0 .48 -.215 .27 .28 .005 stainless-steel
   ball 0 .27 0 .24 .1 .18 foam #f4e2a8
   ball 0 .345 .03 .02 .018 .02 foam #f8ecc0|f0d88a *7:.045 *3:0:0:.05 &.012 @2
   rod .02 .62 0 .08 .06 .08 stainless-steel
   tube 0 .745 0 .2 .004 .1 -
   rod .02 .72 0 .01 .045 .01 stainless-steel @1`},
 'poster.lit':{id:526,title:'Lit film poster',group:'Art',size:[.686,1.016,0],source:'The film poster of 27 x 40 inches: 68.6 x 101.6 cm',high:1.045,wall:true,parts:`
   box 0 .522 .03 .36 .522 .03 aluminium
   box 0 .522 .0605 .343 .508 .001 paper $24406a|7a1c22|d9a03a|1c1d1f|3a7a6a
   ball -.05 .6 .062 .13 .2 .0015 paper #e8c4a0|f0e4c8|c94a2a
   box .05 .18 .0635 .26 .035 .0008 paper #f4f0e4
   box 0 .085 .0635 .2 .008 .0008 paper #f4f0e4 *2:0:.03 @1
   tube 0 1.036 .062 .34 .006 .002 -`},
 treadmill:{id:530,title:'Treadmill',group:'Games',size:[0,0,0],source:'',high:1.45,stands:[[0,-.2,0,'serve']],parts:`
   box 0 .11 -.1 .4 .07 .85 plastic-matte #26282b
   box 0 .185 -.1 .26 .006 .82 rubber #101112
   strut .36 .15 .62 .34 1.25 .72 .03 steel-painted #c9ccd0
   strut -.36 .15 .62 -.34 1.25 .72 .03 steel-painted #c9ccd0
   box 0 1.3 .7 .4 .13 .03 plastic-gloss #17181a t24
   tube 0 1.32 .672 .22 .08 .002 - t24
   strut .34 1.05 .66 .34 1.05 .1 .018 rubber
   strut -.34 1.05 .66 -.34 1.05 .1 .018 rubber
   box 0 .02 -.1 .04 .02 .04 rubber *2:.7 *2:0:0:1.5 @1`},
 'rack.weights':{id:531,title:'Rack of dumbbells',group:'Games',size:[0,0,0],source:'',high:1.05,joins:true,stands:[[0,.8,180,'look']],parts:`
   box 0 .5 0 .03 .5 .28 steel-painted #1c1d1f *2:1.1
   box 0 .45 .1 .55 .015 .12 steel-painted #2a2c2e t20
   box 0 .85 -.08 .55 .015 .12 steel-painted #2a2c2e t20
   log 0 .55 .1 .07 .05 .07 rubber *5:.215 *2:0:0:.2
   log 0 .55 .1 .015 .1 .015 chrome *5:.215 @1
   log 0 .95 -.08 .055 .045 .055 rubber *6:.18 *2:0:0:.18
   log 0 .95 -.08 .014 .09 .014 chrome *6:.18 @1`},
 'panel.rooms':{id:532,title:'Panel to choose a room',group:'Shop',size:[0,0,0],source:'',high:1.6,wall:true,stands:[[0,.8,180,'look']],parts:`
   box 0 .8 .05 1 .8 .05 plastic-gloss #1c1a20
   tube 0 .85 .101 .14 .1 .001 - *5:.38 *4:0:.36 %.6
   box 0 .85 .1025 .14 .1 .0008 paper #d88ab0|7a9ad0|e8c08a|a0c8a8|b04a5a *5:.38 *4:0:.36
   box 0 .7 .1025 .05 .012 .001 plastic-gloss #e8c84a *5:.38 *4:0:.36 @2`},
 'wall.posters':{title:'Posters',group:'Art',high:.9,wall:true,joins:true,parts:`
   box 0 .45 .006 .13 .19 .002 paper #e9c04a|3a6a8a|d95a3a|f0e6cc|2a2c30|8ab09a|b83a5a *3:.31 *2:0:.44 &.006`},
 'rack.guitars':{id:533,title:'Guitars on the wall',group:'Music',size:[0,0,0],source:'',high:1.05,wall:true,joins:true,parts:`
   log 0 .2 .06 .178 .046 .19 ?walnut #a8562a|1c1d1f|7a1c1e *3:.45
   log 0 .39 .06 .135 .046 .135 ?walnut #a8562a|1c1d1f|7a1c1e *3:.45
   log 0 .2 .108 .172 .002 .184 pine #d9a35f|e4d8b8|c9843a *3:.45
   log 0 .39 .108 .129 .002 .129 pine #d9a35f|e4d8b8|c9843a *3:.45
   box 0 .3 .108 .11 .06 .002 pine #d9a35f *3:.45 @1
   log 0 .335 .1105 .046 .0008 .046 plastic-matte #17120e *3:.45 @1
   box 0 .15 .112 .075 .01 .004 walnut #2a1a12 *3:.45 @1
   box 0 .63 .1 .024 .25 .012 ?walnut $3a2418 *3:.45
   box 0 .93 .09 .036 .07 .01 ?walnut $3a2418 *3:.45 t-10
   strut 0 .9 0 0 .9 .08 .01 chrome *3:.45 @1`},
 'bin.records':{id:534,title:'Bins of records',group:'Music',size:[0,0,0],source:'',high:.98,joins:true,stands:[[0,.8,180,'look']],parts:`
   box 0 .28 0 .5 .28 .36 ?plywood
   box 0 .74 .36 .5 .1 .012 ?plywood
   box 0 .8 -.36 .5 .18 .012 ?plywood
   box 0 .74 0 .01 .12 .36 ?plywood *4:.327
   box 0 .8 0 .15 .158 .0025 paper #1c1d1f|e4d8b8|b8372a|2a4a6a|d9a03a|6a8a5a|f0ece0 *3:.327 *22:0:0:.03 &.004 t-12 @2
   box 0 .78 .02 .15 .15 .3 paper #3a3a3c|a84a34|d8c8a0 *3:.327 @-2`},
 'desk.shop':{id:535,title:'Consulting table',group:'Tables',size:[0,[.71,.865],0],source:'ADA 902.3: table tops lie 71 to 86.5 cm high',high:.74,tops:[[-.3,.742,0,.3,.24]],parts:`
   box 0 .725 0 .7 .015 .35 ?oak $d9c4a0
   box 0 .355 0 .02 .355 .32 ?oak $d9c4a0 *2:1.24
   box 0 .5 -.2 .6 .2 .01 ?oak $c9b08a
   box .25 .7425 .05 .1 .002 .14 paper #f4f2ea r12 @1`},
 'photos.wall':{title:'Photographs of flats and places',group:'Art',high:.89,wall:true,joins:true,parts:`
   box 0 .47 .008 .14 .1 .006 paper #8ab0c4|c9a46a|6a8a5a|b8643a|dfe4e0|3a5a7a *3:.33 *3:0:.32
   box 0 .47 .0155 .06 .02 .0008 paper #f4f2ea *3:.33 *3:0:.32 @2`},
 // Lamps of rooms. Their names begin with lamp, and where they hang, the light
 // of a room comes from (dist/chambers.js).
 'lamp.globe':{id:540,title:'Opal glass globe',group:'Lamps',size:[.3,0,.3],source:'',high:.31,cord:.6,bare:true,light:[0,.15,0,.17,1000,2700],parts:`
   glow 0 0.006 0 0.0405 0.006 0.0168 - @2
   glow 0 0.006 0 0.0405 0.006 0.0168 - r90 @2
   glow 0 0.018 0 0.0688 0.006 0.0285 - @2
   glow 0 0.018 0 0.0688 0.006 0.0285 - r90 @2
   glow 0 0.03 0 0.0868 0.006 0.036 - @2
   glow 0 0.03 0 0.0868 0.006 0.036 - r90 @2
   glow 0 0.042 0 0.1005 0.006 0.0416 - @2
   glow 0 0.042 0 0.1005 0.006 0.0416 - r90 @2
   glow 0 0.054 0 0.1112 0.006 0.046 - @2
   glow 0 0.054 0 0.1112 0.006 0.046 - r90 @2
   glow 0 0.066 0 0.1199 0.006 0.0496 - @2
   glow 0 0.066 0 0.1199 0.006 0.0496 - r90 @2
   glow 0 0.078 0 0.127 0.006 0.0526 - @2
   glow 0 0.078 0 0.127 0.006 0.0526 - r90 @2
   glow 0 0.09 0 0.1327 0.006 0.0549 - @2
   glow 0 0.09 0 0.1327 0.006 0.0549 - r90 @2
   glow 0 0.102 0 0.1371 0.006 0.0568 - @2
   glow 0 0.102 0 0.1371 0.006 0.0568 - r90 @2
   glow 0 0.114 0 0.1405 0.006 0.0582 - @2
   glow 0 0.114 0 0.1405 0.006 0.0582 - r90 @2
   glow 0 0.126 0 0.1429 0.006 0.0592 - @2
   glow 0 0.126 0 0.1429 0.006 0.0592 - r90 @2
   glow 0 0.138 0 0.1443 0.006 0.0597 - @2
   glow 0 0.138 0 0.1443 0.006 0.0597 - r90 @2
   glow 0 0.15 0 0.1447 0.006 0.0599 - @2
   glow 0 0.15 0 0.1447 0.006 0.0599 - r90 @2
   glow 0 0.162 0 0.1443 0.006 0.0597 - @2
   glow 0 0.162 0 0.1443 0.006 0.0597 - r90 @2
   glow 0 0.174 0 0.1429 0.006 0.0592 - @2
   glow 0 0.174 0 0.1429 0.006 0.0592 - r90 @2
   glow 0 0.186 0 0.1405 0.006 0.0582 - @2
   glow 0 0.186 0 0.1405 0.006 0.0582 - r90 @2
   glow 0 0.198 0 0.1371 0.006 0.0568 - @2
   glow 0 0.198 0 0.1371 0.006 0.0568 - r90 @2
   glow 0 0.21 0 0.1327 0.006 0.0549 - @2
   glow 0 0.21 0 0.1327 0.006 0.0549 - r90 @2
   glow 0 0.222 0 0.127 0.006 0.0526 - @2
   glow 0 0.222 0 0.127 0.006 0.0526 - r90 @2
   glow 0 0.234 0 0.1199 0.006 0.0496 - @2
   glow 0 0.234 0 0.1199 0.006 0.0496 - r90 @2
   glow 0 0.246 0 0.1112 0.006 0.046 - @2
   glow 0 0.246 0 0.1112 0.006 0.046 - r90 @2
   glow 0 0.258 0 0.1005 0.006 0.0416 - @2
   glow 0 0.258 0 0.1005 0.006 0.0416 - r90 @2
   glow 0 0.27 0 0.0868 0.006 0.036 - @2
   glow 0 0.27 0 0.0868 0.006 0.036 - r90 @2
   glow 0 0.282 0 0.0688 0.006 0.0285 - @2
   glow 0 0.282 0 0.0688 0.006 0.0285 - r90 @2
   glow 0 0.294 0 0.0405 0.006 0.0168 - @2
   glow 0 0.294 0 0.0405 0.006 0.0168 - r90 @2
   glow 0 0.03 0 0.0868 0.03 0.036 - @-2
   glow 0 0.03 0 0.0868 0.03 0.036 - r90 @-2
   glow 0 0.09 0 0.1327 0.03 0.0549 - @-2
   glow 0 0.09 0 0.1327 0.03 0.0549 - r90 @-2
   glow 0 0.15 0 0.1447 0.03 0.0599 - @-2
   glow 0 0.15 0 0.1447 0.03 0.0599 - r90 @-2
   glow 0 0.21 0 0.1327 0.03 0.0549 - @-2
   glow 0 0.21 0 0.1327 0.03 0.0549 - r90 @-2
   glow 0 0.27 0 0.0868 0.03 0.036 - @-2
   glow 0 0.27 0 0.0868 0.03 0.036 - r90 @-2
   rod 0 .302 0 .017 .012 .017 brass >.3`},
 'lamp.cone':{id:541,title:'Metal pendant',group:'Lamps',size:[0,0,0],source:'',high:.26,cord:.9,light:[0,.075,0,.06,900,2700],parts:`
   rod 0 .11 0 .15 .1 .15 ?enamel $20262a >.72 o.95
   rod 0 .109 0 .142 .099 .142 enamel #f4f0e4 >.72 o.96 @1
   rod 0 .225 0 .046 .025 .046 brass >.3
   rod 0 .0125 0 .151 .003 .151 enamel #f4f0e4 o.95
   glow 0 .075 0 .03 .035 .03 -
   glow 0 .075 0 .03 .035 .03 - r45 @2`},
 'lamp.bell':{id:542,title:'Factory pendant',group:'Lamps',size:[0,0,0],source:'',high:.34,cord:.7,light:[0,.1,0,.07,1600,2700],parts:`
   rod 0 .11 0 .2 .09 .2 ?enamel $2f3b36 >.62 o.96
   rod 0 .109 0 .191 .089 .191 enamel #f4f0e4 >.62 o.97 @1
   rod 0 .255 0 .078 .06 .078 cast-iron >.35
   rod 0 .0205 0 .203 .004 .203 enamel #efeade o.95
   glow 0 .1 0 .035 .045 .035 -
   glow 0 .1 0 .035 .045 .035 - r45 @2`},
 'lamp.silk':{id:543,title:'Fabric shade',group:'Lamps',size:[0,0,0],source:'',high:.32,cord:.7,bare:true,light:[0,.12,0,.12,900,2600],parts:`
   rod 0 .16 0 .24 .15 .24 ?linen $d8b88a >.35 o.97
   glow 0 .1 0 .075 .03 .075 -
   rod 0 .32 0 .03 .012 .03 brass`},
 'lamp.murano':{id:544,title:'Glass lantern of Venice',group:'Lamps',size:[0,0,0],source:'',high:.43,cord:.6,bare:true,light:[0,.12,0,.13,700,2500],parts:`
   rod 0 .41 0 .02 .02 .02 brass
   rod 0 .365 0 .1 .025 .1 brass >.65
   glow 0 .19 0 .062 .14 .062 -
   glow 0 .19 0 .062 .14 .062 - r45
   rod 0 .19 0 .1 .0025 .1 brass *3:0:.095
   rod 0 .032 0 .045 .018 .045 brass >-.5
   rod 0 .05 0 .1 .0025 .1 brass o.7
   strut .1 .04 0 .1 .35 0 .006 glass-tinted $b8701c
   strut -.1 .04 0 -.1 .35 0 .006 glass-tinted $b8701c
   strut 0 .04 .1 0 .35 .1 .006 glass-tinted $b8701c
   strut 0 .04 -.1 0 .35 -.1 .006 glass-tinted $b8701c
   strut .071 .04 .071 .071 .35 .071 .006 glass-tinted $b8701c @1
   strut -.071 .04 .071 -.071 .35 .071 .006 glass-tinted $b8701c @1
   strut .071 .04 -.071 .071 .35 -.071 .006 glass-tinted $b8701c @1
   strut -.071 .04 -.071 -.071 .35 -.071 .006 glass-tinted $b8701c @1`},
 'lamp.chandelier':{id:545,title:'Chandelier',group:'Lamps',size:[0,0,0],source:'',high:.8,cord:.4,bare:true,light:[0,.4,0,.42,2600,2700],parts:`
   rod 0 .45 0 .02 .33 .02 brass
   ball 0 .2 0 .06 .06 .06 brass
   ball 0 .58 0 .045 .06 .045 brass
   strut 0 .22 0 .38 .34 0 .01 brass
   strut 0 .22 0 -.38 .34 0 .01 brass
   strut 0 .22 0 .19 .34 .33 .01 brass
   strut 0 .22 0 -.19 .34 .33 .01 brass
   strut 0 .22 0 .19 .34 -.33 .01 brass
   strut 0 .22 0 -.19 .34 -.33 .01 brass
   glow 0 .4 0 .022 .055 .022 - *2:.76
   glow 0 .4 .33 .022 .055 .022 - *2:.38
   glow 0 .4 -.33 .022 .055 .022 - *2:.38
   ball 0 .3 0 .012 .032 .012 glass-clear #e8eef4 *2:.76 @2
   ball 0 .3 .33 .012 .032 .012 glass-clear #e8eef4 *2:.38 @2
   ball 0 .3 -.33 .012 .032 .012 glass-clear #e8eef4 *2:.38 @2
   rod 0 .345 0 .032 .008 .032 brass *2:.76 @1
   rod 0 .345 .33 .032 .008 .032 brass *2:.38 @1
   rod 0 .345 -.33 .032 .008 .032 brass *2:.38 @1`},
 'lamp.panel':{id:546,title:'Light panel in the ceiling',group:'Lamps',size:[.6,0,.6],source:'',high:.02,bare:true,light:[0,0,0,.3,3400,4000],parts:`
   box 0 .012 0 .3 .008 .3 enamel #f4f4f0
   tube 0 .003 0 .28 .002 .28 -`},
 'lamp.strip':{id:547,title:'Strip light at the ceiling',group:'Lamps',size:[1.2,0,0],source:'IEC 60081, T8 of 36 W: 1199.4 mm long',high:.075,bare:true,light:[0,.018,0,.3,3350,4000],parts:`
   box 0 .055 0 .61 .02 .045 enamel #eeeeea
   tube 0 .018 0 .59 .014 .03 -`},
 'lamp.spots':{id:548,title:'Spotlights on a rail',group:'Lamps',size:[0,0,0],source:'',high:.2,bare:true,light:[0,.05,.055,.1,2400,3000],parts:`
   box 0 .19 0 .75 .01 .018 plastic-matte #1c1d1f
   rod 0 .1 .03 .035 .06 .035 plastic-matte #1c1d1f *3:.55 t-24
   glow 0 .05 .055 .022 .006 .022 - *3:.55
   box 0 .17 0 .008 .02 .008 plastic-matte #1c1d1f *3:.55 @1`},
 duct:{title:'Ventilation duct',group:'Shop',high:.42,joins:true,parts:`
   bar 0 .2 1.05 .16 1.25 .16 galvanized-steel ~.55
   bar 0 .2 1.05 .168 .018 .168 galvanized-steel ~.4 *3:1.2
   box .5 .045 1.05 .2 .012 .07 plastic-matte #2a2c2e
   rod 0 .385 1.05 .004 .035 .004 steel-painted #1c1d1f *2:1.2 @1
   bar 0 .39 1.72 .02 1.25 .02 galvanized-steel ~.5 @1
   box 0 .4 -1.1 1.25 .012 .09 galvanized-steel ~.35 @1`},
 // What televisions of a shop show: land, sea and a sun, for want of a film.
 'screen.tv':{title:'Television in a shop',group:'Shop',high:.69,wall:true,joins:true,parts:`
   box 0 .3425 0 .612 .345 .022 plastic-gloss #101214
   box 0 .48 .0225 .6 .192 .0006 paper #4a9ad8|f0a860|7a6ac0|3ac0b0
   box 0 .2 .0225 .6 .09 .0006 paper #1f6a9a|c85a3a|2f8a4a|e0c070
   box 0 .06 .0225 .6 .05 .0006 paper #14406a|5a2a3a|1f5a34|a87a3a
   ball .22 .5 .0235 .06 .06 .0006 paper #fff4d0
   ball -.25 .3 .0236 .22 .05 .0005 paper #e8f0f4|3a2a4a|205a3a|c89a5a @1`},
 'lamp.wall.shade':{id:549,title:'Wall lamp',group:'Lamps',size:[0,0,0],source:'',high:.24,wall:true,light:[0,.16,.14,.06,350,2600],parts:`
   box 0 .1 .012 .035 .06 .012 brass
   strut 0 .1 .02 0 .1 .13 .008 brass
   rod 0 .18 .13 .075 .06 .075 ?linen $e0c090 >.3 o.96
   glow 0 .17 .13 .03 .03 .03 -`},
 'lamp.reading':{title:'Lamp with a green shade',group:'Lamps',high:.4,light:[0,.3,0,.06,450,2700],parts:`
   rod 0 .01 0 .08 .01 .08 brass
   rod 0 .16 0 .008 .15 .008 brass
   bar 0 .33 .03 .055 .13 .055 glass-tinted #1f6a3a
   glow 0 .285 .03 .1 .006 .025 -`},
 // More of what shops need.
 'table.diner':{id:550,title:'Diner table',group:'Tables',size:[0,[.71,.865],0],source:'ADA 902.3: table tops lie 71 to 86.5 cm high',high:.75,tops:[[0,.752,0,.5,.3]],parts:`
   box 0 .735 0 .59 .015 .35 ?plastic-gloss $e8e4d8
   box 0 .735 0 .6 .018 .005 chrome *2:0:0:.71
   box 0 .735 0 .005 .018 .36 chrome *2:1.19
   rod 0 .37 0 .045 .35 .045 chrome
   rod 0 .012 0 .24 .012 .24 cast-iron #1e2022 >.3`},
 checkout:{id:551,title:'Checkout',group:'Shop',size:[0,[.85,.95],0],source:'',high:1.35,stands:[[.7,-.4,-90,'serve'],[-.75,.3,90,'queue']],parts:`
   box 0 .42 0 .35 .42 1 enamel $dfe1de
   box 0 .855 .3 .26 .015 .68 rubber #1c1d1f
   box 0 .855 -.65 .33 .015 .3 stainless-steel
   box 0 .86 .3 .35 .025 1 stainless-steel ~.5 @-1
   box 0 .875 0 .02 .012 1 stainless-steel *2:.66 @1
   box .05 1.12 -.62 .012 .25 .012 steel-painted #1c1d1f
   box .05 1.26 -.62 .012 .11 .16 plastic-gloss #17181a
   tube .064 1.26 -.62 .001 .095 .14 -
   box -.15 .9 -.45 .09 .035 .12 plastic-matte #26282b
   box .02 .93 .45 .06 .07 .05 cardboard #d98a2a|2f5f9a|b8372a *3:0:0:.2 &.04 @1
   box 0 .5 1.025 .3 .3 .03 steel-painted $c8281e`},
 'case.hot':{title:'Warm snacks',group:'Food',high:.5,parts:`
   box 0 .04 0 .28 .04 .22 stainless-steel
   box 0 .47 0 .28 .03 .22 stainless-steel
   pane 0 .26 .215 .27 .18 .003 -
   pane .275 .26 0 .003 .18 .2 -
   pane -.275 .26 0 .003 .18 .2 -
   box 0 .25 0 .272 .005 .19 stainless-steel
   glow 0 .43 .05 .2 .004 .02 -
   ball 0 .115 .05 .045 .03 .06 bread #b8702a|c98a3a|8a4a1c *5:.1 *2:0:0:.13 &.008
   ball 0 .29 .05 .04 .03 .05 bread #c98a3a|e0b060 *5:.1 *2:0:0:.13 &.008`},
 'freezer.chest':{id:552,title:'Freezer for ice cream',group:'Shop',size:[0,0,0],source:'',high:.88,stands:[[0,.8,180,'look']],parts:`
   box 0 .4 0 .65 .4 .34 enamel $eef0f0
   box 0 .83 0 .66 .03 .35 plastic-gloss #c9d4da
   box 0 .862 0 .6 .006 .3 glass-clear #a9c0ca
   box 0 .5 .343 .5 .18 .002 plastic-gloss $2a6ab0
   box 0 .5 .3455 .3 .05 .0008 paper #f4f0e4 @1`},
 'baskets':{id:553,title:'Stack of baskets',group:'Shop',size:[0,0,0],source:'',high:.75,parts:`
   box 0 .04 0 .24 .04 .17 plastic-matte #2a2c2e
   hull 0 .2 0 .235 .11 .165 plastic-gloss $c8281e =tub
   box 0 .5225 0 .237 .012 .167 plastic-gloss $c8281e *8:0:.055
   strut -.2 .56 0 .2 .7 0 .008 plastic-matte #2a2c2e
   box 0 .52 0 .225 .2 .155 plastic-gloss $c8281e ~.6`},
 'machine.capsule':{id:554,title:'Capsule toy machines',group:'Toys',size:[0,0,0],source:'',high:1.5,joins:true,stands:[[0,.7,180,'look']],parts:`
   box 0 .38 0 .14 .36 .19 plastic-gloss $c8281e *2:.3
   box 0 1.12 0 .14 .36 .19 plastic-gloss $c8281e *2:.3
   box 0 .93 .192 .12 .15 .003 glass-clear #cfe0e8 *2:.3 *2:0:.74
   ball 0 .85 .185 .024 .024 .024 plastic-gloss #f4d04a|e84a8a|4ab0e0|6ac04a|f4f0f4 *4:.052 *2:.3 *2:0:.74 &.006 @1
   box 0 .67 .193 .1 .06 .003 paper #f4e04a|4ab0e0|f4a0c0|a0e07a *2:.3 *2:0:.74
   log 0 .54 .2 .025 .012 .025 chrome *2:.3 *2:0:.74 @1`},
 'shelf.toys':{id:555,title:'Shelf of toys',group:'Toys',size:[0,0,0],source:'',high:2,joins:true,stands:[[0,.75,180,'look']],parts:`
   box 0 1 -.17 .5 1 .012 ?painted-wood $f0e0b0
   box 0 1 0 .014 1 .18 ?painted-wood $e8c86a *2:.972
   box 0 .03 0 .486 .03 .18 ?painted-wood $f4ecd0
   box 0 .4 0 .486 .012 .18 ?painted-wood $f4ecd0
   box 0 .8 0 .486 .012 .18 ?painted-wood $f4ecd0
   box 0 1.2 0 .486 .012 .18 ?painted-wood $f4ecd0
   box 0 1.6 0 .486 .012 .18 ?painted-wood $f4ecd0
   box 0 .2 .02 .1 .13 .12 cardboard #e84a3a|3a8ad0|f4c83a|6ab04a|d86ab0 *4:.235 &.008 ^.3
   box 0 .533 .02 .08 .12 .1 cardboard #f4c83a|d86ab0|3a8ad0|f4f0e4|e84a3a *5:.19 &.008 ^.3
   ball 0 .882 .04 .055 .07 .05 felt #b8804a|f0ece4|7a5a3a|e8a0b8|8ab0c8 *6:.158 &.008
   ball 0 .972 .045 .04 .038 .038 felt #b8804a|f0ece4|7a5a3a|e8a0b8|8ab0c8 *6:.158 &.008 @1
   box 0 1.28 .04 .07 .05 .035 plastic-gloss #e84a3a|3a8ad0|f4c83a|3a9a5a *6:.158 &.008
   log 0 1.235 .075 .018 .008 .018 rubber *12:.079 @1
   box 0 1.703 .03 .06 .09 .08 cardboard #3a8ad0|f4c83a|e84a3a|f4f0e4 *7:.136 &.006 ^.4`},
 'shelf.figures':{id:556,title:'Case of collected figures',group:'Toys',size:[0,0,0],source:'',high:2.1,joins:true,stands:[[0,.75,180,'look']],parts:`
   box 0 1.05 -.17 .5 1.05 .01 plastic-gloss #f0f0f4
   box 0 1.05 0 .012 1.05 .18 aluminium *2:.976
   box 0 .1 0 .488 .1 .18 plastic-matte #26282c
   box 0 2.07 0 .5 .03 .18 plastic-matte #26282c
   box 0 .5 0 .485 .005 .16 glass-clear #b8c8cc
   box 0 .55 0 .485 .005 .16 glass-clear #b8c8cc
   box 0 .92 0 .485 .005 .16 glass-clear #b8c8cc
   box 0 1.29 0 .485 .005 .16 glass-clear #b8c8cc
   box 0 1.66 0 .485 .005 .16 glass-clear #b8c8cc
   tube 0 2.032 .1 .46 .005 .01 -
   rod 0 1.3 .03 .036 .005 .036 plastic-gloss #f4f4f4|2a2c34 *8:.118 *2:0:.74 @2
   rod 0 1.335 .03 .016 .032 .011 plastic-gloss #2a2c34|e8e4e0|3a4a7a|7a2a3a *8:.118 *2:0:.74 @2
   rod 0 1.39 .03 .029 .03 .02 plastic-gloss #e84a3a|3a6ad0|f4c83a|f4f0e4|2a2c34|d86ab0 *8:.118 *2:0:.74 >.45 @1
   bar 0 1.398 .036 .007 .036 .007 plastic-gloss #f0c8a0 *8:.118 *2:0:.74 @2
   ball 0 1.448 .034 .03 .031 .029 plastic-gloss #f0c8a0|f4d4b4 *8:.118 *2:0:.74 @1
   ball 0 1.46 .024 .036 .032 .033 plastic-gloss #2a1c14|f4d04a|7a3ab0|4ab0c0|e86aa0|c84a2a *8:.118 *2:0:.74 @2
   box 0 .97 .03 .016 .045 .014 plastic-matte #3a3f48|c8ccd0 *7:.135 @2
   box 0 1.045 .03 .038 .034 .024 plastic-matte #c8ccd0|e84a3a|3a6ad0|f4c83a *7:.135 @1
   bar 0 1.05 .032 .012 .054 .012 plastic-matte #3a3f48|c8ccd0 *7:.135 @2
   box 0 1.1 .032 .015 .016 .015 plastic-matte #c8ccd0|f4f0e4 *7:.135 @2
   box 0 .62 .01 .055 .075 .05 cardboard #e84a3a|3a6ad0|f4c83a|f4f0e4|2a2c34|d86ab0|4ab0c0 *8:.118 &.004 ^.2 @1
   box 0 .625 .0608 .036 .04 .001 paper #a8d8e8|f8e0b0|f4c8d8|e8e8ec *8:.118 @2
   box 0 1.75 .01 .07 .085 .06 cardboard #2a2c34|e84a3a|3a6ad0|f4c83a|7a3ab0 *6:.158 &.006 ^.25 @1
   box 0 1.75 .0712 .045 .042 .001 paper #f4f0e4|a8d8e8|f8c890 *6:.158 @2
   box 0 .37 .01 .11 .165 .07 cardboard #e8e4e0|3a6ad0|e84a3a|2a2c34 *4:.236 &.006 ^.3 @1
   box 0 1.07 .02 .43 .09 .05 plastic-gloss #a86a7a *5:0:.37 @-1`},
 'shelf.perfume':{id:557,title:'Wall of scents and creams',group:'Shelves',size:[0,0,0],source:'',high:2.1,joins:true,stands:[[0,.75,180,'look']],parts:`
   box 0 1.05 -.15 .5 1.05 .012 ?plastic-gloss $f4efe8
   box 0 .4 0 .5 .4 .16 ?plastic-gloss $eee6da
   box 0 .815 .02 .5 .015 .18 marble-white
   box 0 1.56 0 .485 .01 .13 ?plastic-gloss $f4efe8 *3:0:.36
   tube 0 1.18 .11 .46 .004 .008 -
   tube 0 1.54 .11 .46 .004 .008 -
   box 0 .9 .03 .028 .065 .022 glass-clear #e8c890|e0a0b0|a8c8d8|f0e4d0|c8a05a *9:.105 &.005 @1
   rod 0 .985 .03 .012 .018 .012 gold *9:.105 &.005 @2
   rod 0 1.265 .02 .022 .055 .022 plastic-gloss #f4f0ec|e0a0b0|2a2c34|d8b86a *10:.094 &.004 ^.3 @1
   box 0 1.63 .02 .035 .07 .035 paper #e8c8d0|f4f0ec|c8a05a|2a2c34 *9:.105 &.004 ^.3 @1
   box 0 1.98 .02 .045 .06 .04 paper #f4f0ec|a8c8d8|e8c8d0 *8:.118 &.004 @1
   box 0 .9 .02 .45 .05 .03 glass-clear #dcb8a8 @-1
   box 0 1.27 .02 .45 .05 .03 plastic-gloss #d8a8b0 @-1`},
 'shelf.glasses.eye':{id:558,title:'Wall of spectacles',group:'Shelves',size:[0,0,0],source:'',high:2,joins:true,stands:[[0,.7,180,'look']],parts:`
   box 0 1 -.1 .5 1 .012 ?painted-wood $f2efe8
   box 0 .35 0 .5 .35 .12 ?oak $d8c4a0
   box 0 .95 -.02 .46 .006 .07 glass-clear #c8dcd8
   box 0 1.13 -.02 .46 .006 .07 glass-clear #c8dcd8
   box 0 1.31 -.02 .46 .006 .07 glass-clear #c8dcd8
   box 0 1.49 -.02 .46 .006 .07 glass-clear #c8dcd8
   box 0 1.67 -.02 .46 .006 .07 glass-clear #c8dcd8
   box 0 1.4 -.084 .46 .44 .003 mirror @-1
   log .024 1.345 .02 .023 .003 .021 plastic-gloss #17181a|6a3a1c|a8281e|c9a24a|3a4a6a *6:.155 *5:0:.18 o.82 &.004 @2
   log -.024 1.345 .02 .023 .003 .021 plastic-gloss #17181a|6a3a1c|17181a|c9a24a|3a4a6a *6:.155 *5:0:.18 o.82 &.004 @2
   box 0 1.345 .02 .04 .008 .004 plastic-gloss #17181a|6a3a1c|a8281e|3a4a6a *6:.155 *5:0:.18 @2
   box 0 1.345 .02 .43 .008 .004 plastic-gloss #3a3432 *5:0:.18 @-2
   tube 0 1.93 .02 .46 .01 .02 -
   box 0 1.955 -.035 .47 .015 .075 ?painted-wood $f2efe8`},
 'wall.hats':{title:'Hooks with bags and hats',group:'Shelves',high:1.2,wall:true,joins:true,parts:`
   box 0 1.1 .02 .5 .04 .02 ?oak $8a6238
   strut 0 1.1 .03 0 1.12 .1 .008 brass *5:.2
   hull 0 .74 .075 .13 .13 .05 leather-brown #7a3a22|1c1d1f|c9a46a|2f4a3a *3:.4 =tub ^-.3
   strut -.1 .85 .075 0 1.12 .09 .005 leather-brown #2a1a12 *3:.4 @1
   strut .1 .85 .075 0 1.12 .09 .005 leather-brown #2a1a12 *3:.4 @1
   rod 0 1.0 .075 .15 .004 .16 felt #5a4632|2a2c30|b89a6a *2:.4 t78
   limb 0 1.0 .1 .08 .075 .095 felt #5a4632|2a2c30|b89a6a *2:.4 t78
   box 0 .3 .09 .09 .11 .045 leather-brown #a8743a|7a2430|1c1d1f *4:.24 %.8
   bar 0 .415 .09 .006 .05 .006 leather-brown #2a1a12 *4:.24 @2
   box 0 .176 .085 .5 .013 .085 ?oak #8a6238`},
 'column.stone':{id:560,title:'Column',group:'Art',size:[0,0,0],source:'',high:3.2,parts:`
   box 0 .06 0 .3 .06 .3 ?limestone
   rod 0 .18 0 .27 .06 .27 ?limestone >.12
   rod 0 1.6 0 .22 1.36 .22 ?limestone >.12
   rod 0 3.02 0 .28 .07 .28 ?limestone >-.3
   box 0 3.14 0 .3 .06 .3 ?limestone`},
 // Smaller rows that groups of dist/interiors.js need.
 'stool.round':{id:570,title:'Round stool',group:'Seats',size:[0,[.44,.48],0],source:'',high:.46,seats:[[0,.46,0,0]],parts:`
   rod 0 .435 0 .165 .025 .165 ?leather-brown $8a2a20
   rod 0 .4 0 .15 .012 .15 chrome
   rod 0 .2 0 .025 .19 .025 chrome
   rod 0 .012 0 .18 .012 .18 cast-iron #2a2c2e >.2`},
 'stool.diner':{id:571,title:'Diner stool',group:'Seats',size:[0,[.75,.8],0],source:'Neufert: a stool of 75 to 80 cm stands before a counter of 110 to 115',high:.77,seats:[[0,.77,0,0]],parts:`
   rod 0 .735 0 .185 .035 .185 ?leather-brown $b8242a
   rod 0 .695 0 .19 .014 .19 chrome
   rod 0 .35 0 .035 .34 .035 chrome
   rod 0 .012 0 .17 .012 .17 chrome >.2
   rod 0 .24 0 .15 .008 .15 chrome o.9 @1`},
 'board.table':{title:'Board on crates',group:'Tables',high:.03,parts:`
   box 0 .015 0 .36 .015 .3 plywood`},
 siphons:{title:'Coffee siphons',group:'Table',high:.4,parts:`
   box 0 .01 0 .07 .01 .07 walnut #4a2c1a *2:.22
   rod -.05 .2 0 .005 .18 .005 chrome *2:.22
   ball .01 .12 0 .048 .048 .048 glass-clear #6a3a20 *2:.22
   rod .01 .28 0 .042 .065 .042 glass-clear #dfe8e6 *2:.22
   rod .01 .035 0 .018 .02 .018 brass *2:.22
   rod .01 .19 0 .012 .032 .012 glass-clear #dfe8e6 *2:.22`},
 cones:{title:'Ice cream cones',group:'Food',high:.29,parts:`
   rod 0 .1 0 .05 .1 .05 glass-clear #dfe8e6 *2:.13
   rod 0 .19 0 .03 .1 .03 bread #d9a45a >-.6 *2:.13`},
 bowls:{title:'Bowls',group:'Table',high:.12,parts:`
   rod -.14 .035 0 .085 .035 .085 porcelain #2a3a5a|a8281e|f0ece0 >-.35
   rod .1 .03 .06 .1 .03 .1 porcelain #f0ece0|c9a46a >-.35
   rod -.14 .085 0 .075 .025 .075 porcelain #f0ece0 >-.3 @1`},
 'glasses.wine':{title:'Two glasses of wine',group:'Table',high:.155,parts:`
   rod 0 .002 .03 .0325 .002 .0325 glass-clear #dfe8e6 *2:.17
   rod 0 .034 .03 .0035 .032 .0035 glass-clear #dfe8e6 *2:.17
   ball 0 .082 .03 .0345 .018 .0345 wax #6a0f1c|d8b84a *2:.17
   rod 0 .091 .03 .0345 .009 .0345 wax #6a0f1c|d8b84a *2:.17
   pane 0 .1275 .03 .0125 .0275 .0005 - *2:.17 @-2
   pane 0.0 .1275 0.0618 .0138 .0275 .0005 - *2:.17 r0 @2
   pane 0.0225 .1275 0.0525 .0138 .0275 .0005 - *2:.17 r45 @2
   pane 0.0318 .1275 0.03 .0138 .0275 .0005 - *2:.17 r90 @2
   pane 0.0225 .1275 0.0075 .0138 .0275 .0005 - *2:.17 r135 @2
   pane 0.0 .1275 -0.0018 .0138 .0275 .0005 - *2:.17 r180 @2
   pane -0.0225 .1275 0.0075 .0138 .0275 .0005 - *2:.17 r225 @2
   pane -0.0318 .1275 0.03 .0138 .0275 .0005 - *2:.17 r270 @2
   pane -0.0225 .1275 0.0525 .0138 .0275 .0005 - *2:.17 r315 @2`},
 bottles:{title:'Bottles of wine',group:'Table',high:.3,parts:`
   rod 0 .1 0 .0375 .1 .0375 glass-tinted #16240f|2a3d1c|101214 *4:.1 &.012
   rod 0 .25 0 .016 .05 .016 glass-tinted #16240f *4:.1
   rod 0 .1 0 .0382 .04 .0382 paper #ece5d2|8a1f1c|e8d6a0 *4:.1 &.004 @1`},
 pizza:{id:572,title:'Pizza',group:'Food',size:[[.3,.35],0,[.3,.35]],source:'Pizza Napoletana TSG, Regulation (EU) 97/2010: at most 35 cm',high:.035,parts:`
   rod 0 .004 0 .165 .004 .165 porcelain #f4f2ea >-.1
   rod 0 .018 0 .158 .01 .158 bread #d9a05a o.86
   rod 0 .013 0 .145 .006 .145 wax #c8482a
   ball 0 .02 0 .03 .004 .026 wax #f4ecd4 *4:.075 *3:0:0:.08 &.02 @1
   ball 0 .022 0 .018 .003 .011 leaf #3a6a2a *3:.09 *2:0:0:.1 &.03 @1`},
 pizzas:{title:'Pizzas on a counter',group:'Food',high:.05,parts:`
   box 0 .008 0 .48 .008 .19 oak
   rod 0 .024 0 .155 .01 .155 bread #d9a05a *3:.32
   rod 0 .031 0 .14 .004 .14 wax #c8482a|e8c86a|b8542a *3:.32
   ball 0 .034 0 .028 .004 .024 wax #f4ecd4 *9:.105 *3:0:0:.08 &.02 @2`},
 oven:{id:573,title:'Pizza oven',group:'Food',size:[0,0,0],source:'',high:1.95,stands:[[0,1.15,180,'serve']],parts:`
   box 0 .5 0 .75 .5 .7 brick-red
   box 0 1.02 .02 .78 .03 .72 marble-white
   ball 0 1.05 -.02 .72 .72 .68 ceramic-tile #b8442a
   box 0 1.2 .68 .34 .17 .05 brick-red
   box 0 1.2 .725 .26 .12 .01 cast-iron #0c0b0a
   glow 0 1.13 .738 .2 .03 .002 -
   rod 0 1.85 -.2 .11 .1 .11 copper`},
 'bread.board':{title:'Loaves on a board',group:'Food',high:.14,parts:`
   box 0 .01 0 .22 .01 .13 oak
   ball -.05 .075 0 .13 .06 .085 bread #b8762e r20
   ball .12 .065 .03 .06 .04 .06 bread #d9a45a`},
 'shelf.records':{id:574,title:'Shelf of records',group:'Music',size:[0,0,0],source:'',high:1.9,joins:true,parts:`
   box 0 .95 -.17 .5 .95 .01 ?plywood
   box 0 .95 0 .012 .95 .18 ?plywood *2:.976
   box 0 .03 0 .49 .012 .18 ?plywood 
   box 0 .4 0 .49 .012 .18 ?plywood
   box 0 .77 0 .49 .012 .18 ?plywood
   box 0 1.14 0 .49 .012 .18 ?plywood
   box 0 1.51 0 .49 .012 .18 ?plywood
   box 0 1.88 0 .49 .012 .18 ?plywood
   box 0 .94 0 .46 .15 .155 paper #4a4440 *5:0:.37 @-2
   box 0 .94 .0 .0055 .157 .157 paper #1c1d1f|e4d8b8|b8372a|2a4a6a|d9a03a|6a8a5a|f0ece0 *34:.0275 *5:0:.37 &.002 @2 %.93`},
 'scales.person':{id:575,title:'Weighing machine',group:'Shop',size:[0,0,0],source:'',high:1.95,parts:`
   box 0 .04 .05 .2 .04 .25 plastic-matte #2a2c2e
   box 0 .085 .08 .17 .004 .16 stainless-steel
   box 0 1 -.17 .05 .93 .03 aluminium
   box 0 1.7 -.13 .13 .2 .04 plastic-gloss #f0f2f2
   tube 0 1.76 -.0885 .09 .06 .001 -`},
 'shelf.tech':{id:576,title:'Shelf of cameras and boxes',group:'Shelves',size:[0,0,0],source:'',high:1.3,joins:true,stands:[[0,.75,180,'look']],parts:`
   box 0 .35 0 .5 .35 .2 ?plastic-gloss $e8eaea
   box 0 .95 -.17 .5 .35 .012 ?plastic-gloss $dfe2e2
   box 0 .72 .02 .5 .015 .2 ?plastic-gloss $f4f5f5
   box 0 1.02 -.02 .49 .01 .14 glass-clear #b8c8cc
   box 0 .775 .06 .05 .036 .025 plastic-matte #17181a|2a2c2e|c9ccd0 *5:.18 &.008
   log 0 .775 .1 .024 .025 .024 plastic-matte #101112 *5:.18 &.008
   box 0 1.1 -.02 .05 .07 .06 cardboard #f4f4f2|1c1d1f|3a7ac0|c8281e *6:.155 &.006 ^.4
   box 0 .745 .16 .03 .012 .002 paper #f4f0e4 *5:.18 @1`},
 'bench.gym':{id:577,title:'Bench with a barbell',group:'Games',size:[2.2,0,0],source:'IWF: a bar of 220 cm with discs of 45 cm',high:1.25,parts:`
   hull 0 .42 0 .14 .04 .6 leather-black =pillow
   box 0 .2 .4 .03 .2 .03 steel-painted #2a2c2e
   box 0 .2 -.4 .03 .2 .03 steel-painted #2a2c2e
   box 0 .02 -.4 .2 .02 .03 steel-painted #2a2c2e
   box 0 .02 .4 .2 .02 .03 steel-painted #2a2c2e
   box 0 .52 -.55 .03 .52 .03 steel-painted #2a2c2e *2:1
   box 0 .06 -.55 .53 .03 .04 steel-painted #2a2c2e
   bar 0 1.03 -.52 .014 1.1 .014 chrome
   bar 0 1.03 -.52 .225 .03 .225 rubber #17181a *2:1.64
   bar 0 1.03 -.52 .16 .022 .16 plastic-gloss #c8281e|1f5fa8 *2:1.78`},
 'fountain.small':{id:578,title:'Indoor fountain',group:'Art',size:[0,0,0],source:'',high:1.1,parts:`
   rod 0 .2 0 .55 .2 .55 ?marble-white o.9
   rod 0 .3 0 .5 .01 .5 glass-tinted #3a6a7a
   rod 0 .5 0 .09 .3 .09 ?marble-white >.3
   rod 0 .82 0 .3 .04 .3 ?marble-white >-.4
   ball 0 .98 0 .11 .11 .11 ?marble-white
   tube 0 .33 .4 .03 .01 .03 -`},
 'clock.floor':{id:579,title:'Longcase clock',group:'Study',size:[0,0,0],source:'',high:2.1,parts:`
   box 0 .22 0 .24 .22 .15 ?walnut $5a3420
   box 0 .95 0 .17 .52 .11 ?walnut $6a4228
   box 0 .95 .112 .11 .4 .004 glass-tinted #1c1410
   strut 0 1.3 .118 .03 .8 .118 .005 brass
   log .032 .78 .12 .05 .006 .05 brass
   box 0 1.75 0 .24 .27 .14 ?walnut $5a3420
   log 0 1.75 .142 .17 .004 .17 porcelain #f4eed8
   strut 0 1.75 .148 0 1.87 .148 .005 steel-painted #17181a
   strut 0 1.75 .148 .07 1.79 .148 .006 steel-painted #17181a
   hull 0 2.06 0 .24 .06 .14 ?walnut $5a3420 =wedge`},
 'clock.table':{title:'Mantel clock',group:'Study',high:.36,parts:`
   box 0 .02 0 .17 .02 .08 marble-dark
   box 0 .16 0 .11 .13 .06 ?walnut $7a4a28
   ball 0 .3 0 .1 .05 .055 ?walnut $7a4a28
   log 0 .18 .062 .075 .003 .075 porcelain #f4eed8
   strut 0 .18 .067 0 .235 .067 .003 steel-painted #17181a
   strut 0 .18 .067 .035 .165 .067 .0035 steel-painted #17181a`},
 'screen.desk':{title:'Glass screen of a counter',group:'Shop',high:.75,parts:`
   pane 0 .42 0 .58 .33 .004 -
   box 0 .375 0 .01 .375 .02 aluminium *2:1.18
   box 0 .74 0 .6 .01 .02 aluminium`},
 'shelf.wine.low':{title:'Low wine rack',group:'Shelves',high:1.15,joins:true,stands:[[0,.75,180,'look']],parts:`
   box 0 .56 -.17 .5 .56 .008 ?oak ~.3
   box 0 .56 0 .014 .56 .17 ?oak *2:.972
   box 0 .04 0 .486 .04 .17 ?oak ~.3
   box 0 .5 0 .486 .012 .17 ?oak
   box 0 .8 0 .486 .012 .17 ?oak
   box 0 1.13 0 .5 .016 .19 ?oak
   log 0 .2345 .03 .037 .13 .037 glass-tinted #16240f|2a3d1c|101214 *10:.0965 *4:0:.077 &.002 @2
   log 0 .427 .03 .037 .13 .037 glass-tinted #16240f|2a3d1c|101214 *10:.0965 &.002 @2 %.7
   log 0 .2345 .165 .0145 .012 .0145 lead #6a1c22|1c2a44|b88a2a *10:.0965 *4:0:.077 &.002 @2
   log 0 .427 .165 .0145 .012 .0145 lead #6a1c22|1c2a44|b88a2a *10:.0965 &.002 @2 %.7
   box 0 .28 0 .46 .18 .14 glass-tinted #1c2814 @-2
   rod 0 .62 .02 .037 .1 .037 glass-tinted #16240f|2a3d1c|4a1218 *10:.0965 @1 %.92
   rod 0 .75 .02 .016 .04 .016 glass-tinted #16240f *10:.0965 @2 %.92
   log 0 .8495 .02 .037 .13 .037 glass-tinted #16240f|2a3d1c|101214 *10:.0965 &.002 @1
   log 0 .9265 .02 .037 .13 .037 glass-tinted #16240f|2a3d1c|101214 *10:.0965 &.002 @1 %.6
   box 0 .62 .02 .46 .1 .035 glass-tinted #1c2814 @-1`},
 'crate.wine':{id:580,title:'Wine case',group:'Food',size:[.5,.185,.33],source:'A Bordeaux case for twelve: 50 x 33 x 18.5 cm',high:.18,parts:`
   box 0 .01 0 .245 .01 .16 pine
   box 0 .09 .158 .25 .09 .007 pine
   box 0 .09 -.158 .25 .09 .007 pine
   box 0 .09 0 .007 .09 .15 pine *2:.486
   box 0 .1 .1658 .09 .035 .0008 paper #4a2a18
   log 0 .057 0 .037 .13 .037 glass-tinted #16240f|2a3d1c *6:.078 @1
   log 0 .121 0 .037 .13 .037 glass-tinted #16240f|2a3d1c *5:.078 @1`},
 'shelf.books.low':{title:'Low bookshelf',group:'Shelves',high:1.35,joins:true,stands:[[0,.75,180,'look']],parts:`
   box 0 .67 -.15 .5 .67 .01 ?oak ~.3
   box 0 .67 0 .013 .67 .16 ?oak *2:.974
   box 0 .05 .02 .487 .05 .15 ?oak ~.3
   box 0 .71 0 .487 .012 .16 ?oak *4:0:.4
   box 0 1.35 0 .5 .014 .17 ?oak
   box 0 .66 -.01 .46 .12 .1 linen #7a5a48 *3:0:.4 @-2
   box 0 .25 0 .0165 .125 .095 linen #7a2f2a|25384f|c7b48a|39543f|8a6a3c|e2dcc8 *27:.036 ^.3 &.002 @2 %.96
   box 0 .65 0 .0165 .125 .095 paper #b8472f|e8e2d2|2d4a5c|d0a640|5b6b4f *27:.036 ^.35 &.002 @2 %.94
   box 0 1.05 0 .0165 .125 .095 linen #33465e|a9947a|6b2a24|d8cfb9|46603f *27:.036 ^.3 &.002 @2 %.95`},
 'table.books.plain':{title:'Display table',group:'Tables',high:.76,stands:[[0,.85,180,'look'],[0,-.85,0,'look']],tops:[[0,.76,0,.7,.4]],parts:`
   box 0 .74 0 .75 .02 .45 ?oak
   box 0 .66 0 .7 .06 .4 ?oak ~.35
   box 0 .32 0 .035 .32 .035 ?oak *2:1.38 *2:0:0:.78
   box 0 .2 0 .68 .012 .38 ?oak ~.4 @1`},
 shoes:{title:'Pair of shoes',group:'Shop',high:.12,parts:`
   box 0 .01 0 .045 .01 .14 rubber #e4e0d6 *2:.11
   ball 0 .045 .06 .042 .035 .075 leather-brown #1c1d1f|7a4a2a|a8a298|8a2f2a|e4e0d6 *2:.11
   ball 0 .07 -.05 .042 .055 .085 leather-brown #1c1d1f|7a4a2a|a8a298|8a2f2a|e4e0d6 *2:.11`},
 'board.photos':{title:'Panel of photographs for the window',group:'Art',high:1.9,parts:`
   box 0 .95 0 .012 .95 .012 aluminium *2:1.2
   box 0 1.05 0 .16 .115 .004 paper #8ab0c4|c9a46a|6a8a5a|b8643a|dfe4e0|3a5a7a *3:.37 *5:0:.3
   box 0 .95 -.012 .6 .8 .004 glass-clear #dfe8e6 @-1
   bar 0 1.88 0 .01 .6 .01 aluminium
   bar 0 .12 0 .01 .6 .01 aluminium
   rod -.12 1 0 .002 .88 .002 stainless-steel *3:.37 @1
   rod .12 1 0 .002 .88 .002 stainless-steel *3:.37 @1`},
 worktop:{title:'Steel worktop with a sink',group:'Shop',high:1.15,joins:true,tops:[[-.3,.9,0,.25,.2]],stands:[[0,.65,180,'serve']],parts:`
   box 0 .88 0 .6 .02 .35 stainless-steel
   box 0 .43 0 .02 .43 .3 stainless-steel *2:1.12
   box 0 .25 0 .56 .012 .3 stainless-steel
   box .25 .885 .02 .2 .018 .18 plastic-matte #5a6064
   rod .25 1.02 -.25 .012 .13 .012 chrome
   strut .25 1.14 -.25 .25 1.1 -.05 .012 chrome
   box -.2 .35 0 .22 .09 .2 plastic-gloss #2f6a8a|c9ccd0`},
 rope:{title:'Velvet rope',group:'Shop',high:.95,parts:`
   strut -.95 .95 0 -.5 .76 0 .018 velvet #7a1c24
   strut -.5 .76 0 0 .69 0 .018 velvet #7a1c24
   strut 0 .69 0 .5 .76 0 .018 velvet #7a1c24
   strut .5 .76 0 .95 .95 0 .018 velvet #7a1c24`},
 // The frames of portals (dist/gates.js). They stand before a wall whose face is
 // .1 from the line of its house, around an opening of the size named there.
 'gate.gothic':{id:581,title:'Gothic portal',group:'Art',size:[0,0,0],source:'',high:5.2,parts:`
   box 0 1.375 .2 .12 1.375 .14 ?limestone *2:2.14
   box 0 .16 .22 .15 .16 .18 ?limestone ~.4 *2:2.14
   box 0 2.9 .2 1.2 .15 .15 ?limestone ~.6
   rod 0 1.42 .3 .075 1.22 .075 ?limestone ~.6 *2:2.68
   rod 0 .12 .3 .12 .12 .12 ?limestone ~.4 *2:2.68
   rod 0 2.68 .3 .12 .1 .12 ?limestone >-.4 *2:2.68
   box 0 2.82 .28 .14 .045 .16 ?limestone *2:2.68
   beam 1.32 2.86 0.28 1.23 3.542 0.28 0.1 ?limestone
   beam 1.23 3.542 0.28 0.966 4.177 0.28 0.1 ?limestone
   beam 0.966 4.177 0.28 0.547 4.722 0.28 0.1 ?limestone
   beam 0.547 4.722 0.28 -2.22e-16 5.14 0.28 0.1 ?limestone
   beam -1.32 2.86 0.28 -1.23 3.542 0.28 0.1 ?limestone
   beam -1.23 3.542 0.28 -0.966 4.177 0.28 0.1 ?limestone
   beam -0.966 4.177 0.28 -0.547 4.722 0.28 0.1 ?limestone
   beam -0.547 4.722 0.28 2.22e-16 5.14 0.28 0.1 ?limestone
   beam 1.07 3.02 0.2 0.997 3.573 0.2 0.07 ?limestone ~.4 @1
   beam 0.997 3.573 0.2 0.783 4.089 0.2 0.07 ?limestone ~.4 @1
   beam 0.783 4.089 0.2 0.443 4.531 0.2 0.07 ?limestone ~.4 @1
   beam 0.443 4.531 0.2 0 4.87 0.2 0.07 ?limestone ~.4 @1
   beam -1.07 3.02 0.2 -0.997 3.573 0.2 0.07 ?limestone ~.4 @1
   beam -0.997 3.573 0.2 -0.783 4.089 0.2 0.07 ?limestone ~.4 @1
   beam -0.783 4.089 0.2 -0.443 4.531 0.2 0.07 ?limestone ~.4 @1
   beam -0.443 4.531 0.2 -0 4.87 0.2 0.07 ?limestone ~.4 @1
   log 0 3.7 .13 .34 .05 .34 ?limestone ~.65 o.72 @1
   log 0 3.7 .13 .1 .04 .1 ?limestone ~.65 @1
   ball 0 5.16 .28 .11 .16 .11 ?limestone ~.6 @1
   bar 0 3.7 .13 .024 .95 .024 ?limestone ~.65 @1
   rod 0 3.94 .13 .024 .93 .024 ?limestone ~.65 @1`},
 'gate.temple':{id:582,title:'Portal with a pediment',group:'Art',size:[0,0,0],source:'',high:4.9,parts:`
   box 0 1.55 .16 .13 1.55 .08 ?limestone *2:2.26
   box 0 3.2 .16 1.26 .1 .09 ?limestone ~.6
   box 0 .16 .27 .2 .16 .19 ?limestone ~.4 *2:3.1
   rod 0 1.68 .28 .13 1.36 .13 ?limestone ~.65 >.12 *2:3.1
   rod 0 3.1 .28 .17 .07 .17 ?limestone >-.3 *2:3.1
   box 0 3.21 .28 .19 .045 .19 ?limestone *2:3.1
   box 0 3.42 .25 1.72 .16 .16 ?limestone ~.6
   box 0 3.63 .3 1.86 .05 .24 ?limestone
   beam 1.86 3.7 .3 0 4.7 .3 .09 ?limestone
   beam -1.86 3.7 .3 0 4.7 .3 .09 ?limestone
   log 0 4.05 .13 .24 .05 .24 ?limestone o.7 @1
   box 0 4.82 .3 .12 .07 .12 ?limestone @1`},
 'gate.stone':{id:583,title:'Door frame of stone',group:'Art',size:[0,0,0],source:'',high:3.05,parts:`
   box 0 1.25 .14 .12 1.25 .07 ?limestone *2:1.84
   box 0 .16 .15 .14 .16 .09 ?limestone ~.4 *2:1.84 @1
   box 0 2.62 .14 1.05 .12 .08 ?limestone
   box 0 2.84 .16 1.12 .11 .1 ?limestone ~.6
   box 0 2.98 .25 1.26 .045 .2 ?limestone ~.4
   box 0 2.78 .24 .07 .16 .13 ?limestone *2:2.12`},
 'gate.arch':{id:584,title:'Round arched gate',group:'Art',size:[0,0,0],source:'',high:3.9,parts:`
   box 0 1.25 .15 .14 1.25 .07 ?limestone *2:2.16
   box 0 .2 .17 .17 .2 .1 ?limestone ~.4 *2:2.16
   box 0 2.5 .18 .19 .06 .11 ?limestone *2:2.16
   beam 1.1 2.54 0.16 1.02 2.961 0.16 0.13 ?limestone
   beam 1.02 2.961 0.16 0.778 3.318 0.16 0.13 ?limestone
   beam 0.778 3.318 0.16 0.421 3.556 0.16 0.13 ?limestone
   beam 0.421 3.556 0.16 6.74e-17 3.64 0.16 0.13 ?limestone
   beam -1.1 2.54 0.16 -1.02 2.961 0.16 0.13 ?limestone
   beam -1.02 2.961 0.16 -0.778 3.318 0.16 0.13 ?limestone
   beam -0.778 3.318 0.16 -0.421 3.556 0.16 0.13 ?limestone
   beam -0.421 3.556 0.16 -6.74e-17 3.64 0.16 0.13 ?limestone
   box 0 3.66 .2 .12 .2 .14 ?limestone ~.6
   box 0 2.84 .108 .66 .32 .006 glass-tinted #14181c
   box 0 3.24 .108 .42 .1 .006 glass-tinted #14181c
   strut 0 2.54 .14 0 3.42 .14 .014 cast-iron #1a1c1e @1
   strut 0 2.54 .14 .62 3.16 .14 .014 cast-iron #1a1c1e @1
   strut 0 2.54 .14 -.62 3.16 .14 .014 cast-iron #1a1c1e @1`},
 'stairs.down':{id:585,title:'Way down to the platforms',group:'Transport',size:[0,0,0],source:'',high:1.1,stands:[[0,2.2,180,'look']],parts:`
   box 0 .006 -0.025 0.9 .006 1.725 plastic-matte #0a0b0c
   box 0 0.0145 1.5925 0.9 .001 0.1075 granite-grey #b4b0a6
   box 0 0.014 1.3962 0.9 .001 0.0888 granite-grey #a29e95
   box 0 0.0146 1.4566 0.9 .001 0.0284 granite-grey #fdf7ea @1
   box 0 0.0135 1.2327 0.9 .001 0.0747 granite-grey #8f8c84
   box 0 0.0141 1.2835 0.9 .001 0.0239 granite-grey #e1ddd1 @1
   box 0 0.013 1.0944 0.9 .001 0.0636 granite-grey #7c7972
   box 0 0.0136 1.1377 0.9 .001 0.0204 granite-grey #c6c1b7 @1
   box 0 0.0125 0.9759 0.9 .001 0.0549 granite-grey #696761
   box 0 0.0131 1.0132 0.9 .001 0.0176 granite-grey #aaa79f @1
   box 0 0.012 0.8733 0.9 .001 0.0478 granite-grey #575551 @1
   box 0 0.0126 0.9058 0.9 .001 0.0153 granite-grey #908d87 @1
   box 0 0.0115 0.7834 0.9 .001 0.042 granite-grey #474542 @1
   box 0 0.0121 0.812 0.9 .001 0.0134 granite-grey #797672 @1
   box 0 0.011 0.7042 0.9 .001 0.0372 granite-grey #383735 @1
   box 0 0.0116 0.7295 0.9 .001 0.0119 granite-grey #63625f @1
   box 0 0.0105 0.6338 0.9 .001 0.0332 granite-grey #2b2a29 @1
   box 0 0.0111 0.6564 0.9 .001 0.0106 granite-grey #504f4d @1
   box 0 0.01 0.5708 0.9 .001 0.0298 granite-grey #201f1f @1
   box 0 0.0095 0.5141 0.9 .001 0.0269 granite-grey #171717 @1
   box 0 0.009 0.4628 0.9 .001 0.0244 granite-grey #111111 @1
   box 0 .016 1.72 0.9 .012 .03 enamel #e8b820
   strut 0.84 .92 1.7 0.84 .02 0.2722 .02 stainless-steel
   strut -0.84 .92 1.7 -0.84 .02 0.2722 .02 stainless-steel
   strut 0.84 .02 1.7 0.84 .92 1.7 .016 stainless-steel @1
   strut -0.84 .02 1.7 -0.84 .92 1.7 .016 stainless-steel @1
   box 0 .5 0 .07 .5 1.85 ceramic-tile #dfe3e0 *2:1.94
   box 0 .5 -1.78 .9 .5 .07 ceramic-tile #dfe3e0
   box 0 1.02 0 .09 .02 1.87 stainless-steel *2:1.94
   box 0 1.02 -1.78 .9 .02 .09 stainless-steel
   box 0 .55 1.86 .02 .55 .02 stainless-steel *2:1.94 @1`},
 'stairs.narrow':{title:'Narrow way down to the platforms',group:'Transport',high:1.1,stands:[[0,1.7,180,'look']],parts:`
   box 0 .006 -0.025 0.6 .006 1.225 plastic-matte #0a0b0c
   box 0 0.0145 1.0925 0.6 .001 0.1075 granite-grey #b4b0a6
   box 0 0.014 0.8962 0.6 .001 0.0888 granite-grey #a29e95
   box 0 0.0146 0.9566 0.6 .001 0.0284 granite-grey #fdf7ea @1
   box 0 0.0135 0.7327 0.6 .001 0.0747 granite-grey #8f8c84
   box 0 0.0141 0.7835 0.6 .001 0.0239 granite-grey #e1ddd1 @1
   box 0 0.013 0.5944 0.6 .001 0.0636 granite-grey #7c7972
   box 0 0.0136 0.6377 0.6 .001 0.0204 granite-grey #c6c1b7 @1
   box 0 0.0125 0.4759 0.6 .001 0.0549 granite-grey #696761
   box 0 0.0131 0.5132 0.6 .001 0.0176 granite-grey #aaa79f @1
   box 0 0.012 0.3733 0.6 .001 0.0478 granite-grey #575551 @1
   box 0 0.0126 0.4058 0.6 .001 0.0153 granite-grey #908d87 @1
   box 0 0.0115 0.2834 0.6 .001 0.042 granite-grey #474542 @1
   box 0 0.0121 0.312 0.6 .001 0.0134 granite-grey #797672 @1
   box 0 0.011 0.2042 0.6 .001 0.0372 granite-grey #383735 @1
   box 0 0.0116 0.2295 0.6 .001 0.0119 granite-grey #63625f @1
   box 0 0.0105 0.1338 0.6 .001 0.0332 granite-grey #2b2a29 @1
   box 0 0.0111 0.1564 0.6 .001 0.0106 granite-grey #504f4d @1
   box 0 0.01 0.0708 0.6 .001 0.0298 granite-grey #201f1f @1
   box 0 0.0095 0.0141 0.6 .001 0.0269 granite-grey #171717 @1
   box 0 0.009 -0.0372 0.6 .001 0.0244 granite-grey #111111 @1
   box 0 .016 1.22 0.6 .012 .03 enamel #e8b820
   strut 0.54 .92 1.2 0.54 .02 -0.2278 .02 stainless-steel
   strut -0.54 .92 1.2 -0.54 .02 -0.2278 .02 stainless-steel
   strut 0.54 .02 1.2 0.54 .92 1.2 .016 stainless-steel @1
   strut -0.54 .02 1.2 -0.54 .92 1.2 .016 stainless-steel @1
   box 0 .5 0 .06 .5 1.33 ceramic-tile #dfe3e0 *2:1.32
   box 0 .5 -1.27 .6 .5 .06 ceramic-tile #dfe3e0
   box 0 1.02 0 .08 .02 1.35 stainless-steel *2:1.32
   box 0 1.02 -1.27 .6 .02 .08 stainless-steel`},
 'map.transit':{id:586,title:'Map of the lines',group:'Transport',size:[0,0,0],source:'',high:1.2,wall:true,stands:[[0,.9,180,'look']],parts:`
   box 0 .6 .02 .8 .6 .02 aluminium
   box 0 .6 .0415 .77 .57 .0008 paper #f2f4f2
   box 0 .62 .043 .66 .012 .0007 paper #d8281e
   box -.12 .55 .0436 .012 .42 .0007 paper #1f6fb0
   box .2 .7 .0442 .5 .012 .0007 paper #2f8f4a r0 @1
   box .33 .52 .0448 .012 .36 .0007 paper #e8a020 @1
   box 0 .36 .0454 .55 .012 .0007 paper #7a3f9a @1
   log 0 .62 .0455 .022 .001 .022 paper #ffffff *7:.19 @2
   box -.42 1.1 .043 .3 .03 .0007 paper #22262a @1`},
 'seats.linked':{id:587,title:'Linked seats of a waiting room',group:'Seats',size:[0,0,0],source:'',high:.82,seats:[[-.56,.45,.02,0],[0,.45,.02,0],[.56,.45,.02,0]],parts:`
   hull 0 .43 .02 .235 .03 .22 plastic-matte $3a6a8a =pillow *3:.56
   hull 0 .64 -.21 .235 .18 .025 plastic-matte $3a6a8a =pillow *3:.56 t-10
   box 0 .372 0 .84 .028 .03 steel-painted #2a2d30
   box 0 .18 0 .02 .18 .02 steel-painted #2a2d30 *2:1.3
   box 0 .015 0 .02 .015 .25 steel-painted #2a2d30 *2:1.3`},
 'desk.school':{id:588,title:'School desk',group:'Tables',size:[0,[.71,.865],0],source:'ADA 902.3: the top of a table to work at lies 71 to 86.5 cm high',high:.74,tops:[[0,.74,0,.5,.18]],parts:`
   box 0 .725 0 .6 .015 .25 beech #cfa878
   box 0 .69 0 .56 .015 .22 plastic-matte #4a5056
   strut -.55 0 .2 -.55 .7 0 .016 steel-painted #3a4a5a
   strut .55 0 .2 .55 .7 0 .016 steel-painted #3a4a5a
   strut -.55 0 -.2 -.55 .7 0 .016 steel-painted #3a4a5a
   strut .55 0 -.2 .55 .7 0 .016 steel-painted #3a4a5a
   box .3 .745 .02 .1 .005 .14 paper #e8e4da|8a2f2a|2f4a6a r6 @1`},
 'board.school':{id:589,title:'Blackboard',group:'Study',size:[0,0,0],source:'',high:1.25,wall:true,stands:[[0,1.2,0,'serve']],parts:`
   box 0 .65 .02 1.8 .6 .02 pine #a87f50
   box 0 .65 .0415 1.75 .555 .001 chalkboard #22352c
   box 0 .06 .07 1.75 .012 .05 pine #a87f50
   box -.7 .85 .0427 .6 .008 .0005 paper #dfe6e0 *4:0:.13 @1 ^.4
   box .8 .7 .0427 .3 .2 .0004 paper #3a5a4a @2
   box .2 .08 .08 .04 .008 .012 wax #f4f2ea|e8c84a *3:.14 @2`},
 'board.school.short':{title:'Small blackboard',group:'Study',high:1.25,wall:true,stands:[[0,1.1,0,'serve']],parts:`
   box 0 .65 .02 1.2 .6 .02 pine #a87f50
   box 0 .65 .0415 1.15 .555 .001 chalkboard #22352c
   box 0 .06 .07 1.15 .012 .05 pine #a87f50
   box -.4 .85 .0427 .45 .008 .0005 paper #dfe6e0 *4:0:.13 @1 ^.4
   box .2 .08 .08 .04 .008 .012 wax #f4f2ea|e8c84a *3:.14 @2`},
 lectern:{id:590,title:'Lectern',group:'Study',size:[0,0,0],source:'',high:1.2,stands:[[0,-.55,0,'serve']],parts:`
   box 0 .03 0 .28 .03 .25 ?oak $5a3a22
   box 0 .55 0 .05 .52 .12 ?oak $5a3a22
   box 0 1.12 0 .28 .015 .22 ?oak $6a4628 t24
   box 0 1.145 0 .2 .012 .15 paper #f2eee2 t24 @1`},
 // What stands on a market and at the kerb.
 'stall.fruit':{id:601,title:'Market stall with fruit and vegetables',group:'Market',size:[3.05,[2.1,3],0],source:'Loughborough markets: boards of 10 by 4 ft, Cambridge market square: eaves at 2.1 m or more, posts up to 3 m',high:2.62,face:'road',stands:[[-.8,1.2,180,'look'],[.7,1.2,180,'queue'],[0,-.95,0,'serve']],parts:`
   strut 0 0 -.62 0 2.6 -.62 .02 galvanized-steel *2:2.98
   strut 0 0 .6 0 2.26 .6 .02 galvanized-steel *2:2.98
   box 0 2.42 .12 1.525 .008 1.02 cotton #ece6d4 t10
   box -.095 2.432 .12 .095 .008 1.02 cotton $2f6b3a t10 *8:.38
   box 0 2.13 1.13 1.525 .1 .006 cotton #ece6d4 @1
   box 0 .74 .06 1.5 .025 .59 pine #a8835a
   box 0 .37 .62 1.5 .36 .008 cotton #3a3f45
   box 0 .14 -.35 .27 .14 .19 plastic-matte #2a5a8a|3a7a4a *4:.7 %.7 @1
   box 0 .84 .34 .29 .06 .19 pine #b58a5a t16 *5:.6 @1
   box 0 .98 -.12 .29 .06 .19 pine #b58a5a t16 *5:.6 @1
   box -.6 .86 .34 .88 .08 .19 wax #c85a2a t16 @-1
   box .9 .86 .34 .59 .08 .19 wax #a8a83a t16 @-1
   box 0 1 -.12 1.48 .08 .19 leaf #8a7a3a t16 @-1
   ball -1.2 .9 .34 .13 .045 .17 wax #e88a1c t16 *2:.28 @1
   ball -.6 .9 .34 .13 .045 .17 wax #b8241c t16 *2:.28 @1
   ball 0 .9 .34 .13 .045 .17 wax #7ab03a t16 *2:.28 @1
   ball .6 .9 .34 .13 .045 .17 wax #e8d038 t16 *2:.28 @1
   ball 1.2 .9 .34 .13 .045 .17 wax #5a2a4a t16 *2:.28 @1
   ball -1.2 1.04 -.12 .13 .055 .17 leaf #7aa040 t16 *2:.28 @1
   box -.6 1.02 -.12 .26 .035 .16 wax #d8702a t16 @1
   ball 0 1.035 -.12 .13 .045 .17 wax #c84a1e t16 *2:.28 @1
   box .6 1.02 -.12 .26 .035 .16 wax #4a7a34 t16 @1
   ball 1.2 1.035 -.12 .13 .045 .17 paper #c0a070 t16 *2:.28 @1
   ball -1.2 0.934 .34 .042 .04 .042 wax #e88a1c|f0a02a *5:.1 *3:0:-0.0303:0.1057 &.01 @2
   ball -.6 0.9309 .34 .04 .037 .04 wax #c8281e|d9482a|b81e22 *5:.1 *3:0:-0.0303:0.1057 &.01 @2
   ball 0 0.9299 .34 .038 .036 .038 wax #7ab03a|8aba4a|c8281e *5:.1 *3:0:-0.0303:0.1057 &.01 @2
   ball .6 0.9267 .34 .032 .031 .048 wax #f0d83a t16 *6:.088 *2:0:-0.0413:0.1442 &.01 @2
   ball 1.2 0.9299 .34 .036 .036 .036 wax #5a2a4a|6a3454 *5:.1 *3:0:-0.0303:0.1057 &.01 @2
   ball -1.2 1.0848 -.12 .075 .06 .075 leaf #8ab04a|6a9a3a|a8c070 *3:.17 *2:0:-0.0469:0.1634 &.01 @2
   log -.6 1.0613 -.12 .022 .13 .022 wax #e07a2a|d86a1c t16 *8:.062 &.006 @2
   ball 0 1.0784 -.12 .05 .048 .05 wax #c8281e|e8b820|3a8a3a *4:.13 *2:0:-0.0413:0.1442 &.01 @2
   ball .6 1.0677 -.12 .032 .032 .14 wax #3f6a2a|4a7a34 t16 *6:.086 &.006 @2
   ball 1.2 1.0699 -.12 .042 .036 .048 paper #c8a878|b8966a *4:.12 *3:0:-0.0303:0.1057 &.01 @2
   box 0 1.02 .53 .09 .05 .002 paper #f6f2e4 *5:.6 r4 @1
   box 0 .835 -.2 1.48 .07 .12 pine #a8835a @1
   rod 0 .91 .527 .004 .07 .004 stainless-steel *5:.6 @2
   street 0 2.1 .05 .045 .06 .045 -
   rod 0 2.29 .05 .003 .14 .003 rubber #1c1d1f
   box 0 0.8643 0.5384 .29 .02 .006 pine #b58a5a t16 *5:.6 @1
   box 0 1.0043 0.0784 .29 .02 .006 pine #b58a5a t16 *5:.6 @1`},
 'stall.fish':{id:602,title:'Fish stall',group:'Market',size:[3.05,[2.1,3],0],source:'Loughborough markets: boards of 10 by 4 ft, Cambridge market square: eaves at 2.1 m or more, posts up to 3 m',high:2.62,face:'road',stands:[[-.7,1.2,180,'look'],[.7,1.2,180,'queue'],[0,-1.05,0,'serve']],parts:`
   strut 0 0 -.62 0 2.6 -.62 .02 galvanized-steel *2:2.98
   strut 0 0 .6 0 2.26 .6 .02 galvanized-steel *2:2.98
   box 0 2.42 .12 1.525 .008 1.02 cotton #e8ece8 t10
   box -.095 2.432 .12 .095 .008 1.02 cotton $2a5a8a t10 *8:.38
   box 0 2.13 1.13 1.525 .1 .006 cotton #e8ece8 @1
   box 0 .38 .02 1.5 .38 .5 ceramic-tile #dfe8ea
   box 0 .8 .06 1.5 .03 .6 stainless-steel t9
   box 0 .85 .06 1.46 .03 .56 ice t9
   ball 0 .885 .36 .035 .022 .16 aluminium #8a9aa4|a8b4b8|7a8a94 *18:.155 &.008 t9 r14 @1
   ball -.75 .93 .02 .055 .032 .21 aluminium #a8a49a|7a8a94 *7:.2 &.01 t9 r-10 @1
   ball .72 .93 .02 .05 .03 .17 aluminium #d98a7a|c87a6a *8:.18 &.01 t9 r8 @1
   box -.8 .975 -.33 .09 .022 .07 wax #e8825a|d9604a|f0c0a0 *7:.19 &.008 t9 @1
   ball .75 .97 -.33 .03 .02 .03 wax #d9764a|c85a3a *9:.075 *3:0:0:.075 &.008 @2
   ball .75 .96 -.33 .3 .03 .1 wax #d06a42 *2:.62 @-2
   ball 0 .9 .5 .034 .026 .034 wax #f0d83a *5:.6 @1
   box 0 .97 .52 .07 .04 .002 paper #f6f2e4 *6:.5 @1
   rod 0 .88 .517 .003 .08 .003 stainless-steel *6:.5 @2
   box 0 .16 -.72 .3 .16 .2 foam #f2f4f4 *2:2.2 @1
   box 0 .48 -.72 .3 .16 .2 foam #eef0f0 *2:2.2 @1 %.7
   street 0 2.1 .05 .045 .06 .045 -
   rod 0 2.29 .05 .003 .14 .003 rubber #1c1d1f`},
 'stall.flowers':{id:603,title:'Flower stall',group:'Market',size:[3.05,[2.1,3],0],source:'Loughborough markets: boards of 10 by 4 ft, Cambridge market square: eaves at 2.1 m or more, posts up to 3 m',high:2.62,face:'road',stands:[[-.7,1.35,180,'look'],[.7,1.35,180,'look'],[0,-.95,0,'serve']],parts:`
   strut 0 0 -.62 0 2.6 -.62 .02 galvanized-steel *2:2.98
   strut 0 0 .6 0 2.26 .6 .02 galvanized-steel *2:2.98
   box 0 2.42 .12 1.525 .008 1.02 cotton $2f5f45 t10
   box 0 2.13 1.13 1.525 .1 .006 cotton #e8e2d0 @1
   box 0 .32 -.3 1.45 .32 .22 pine #8a6a48
   box 0 .15 .14 1.45 .15 .2 pine #8a6a48
   box 0 .2 .56 1.45 .2 .12 galvanized-steel ~.35 @-1
   box 0 .45 .14 1.45 .16 .1 galvanized-steel ~.35 @-1
   box 0 .8 -.3 1.45 .16 .1 zinc ~.35 @-1
   box -.98 .47 .56 .48 .1 .12 silk #c84a5a @-1
   box 0 .47 .56 .48 .1 .12 silk #e0b040 @-1
   box .98 .47 .56 .48 .1 .12 silk #a870b0 @-1
   box -.74 .78 .14 .72 .1 .11 silk #d87a8a @-1
   box .74 .78 .14 .72 .1 .11 silk #e8e0c8 @-1
   box -.74 1.1 -.3 .72 .1 .11 silk #e8e0c8 @-1
   box .74 1.1 -.3 .72 .1 .11 silk #c83a4a @-1
   rod 0 .16 .56 .13 .16 .13 galvanized-steel >-.15 *8:.36 @1
   rod 0 .46 .14 .12 .16 .12 galvanized-steel >-.15 *9:.33 @1
   rod 0 .8 -.3 .12 .16 .12 zinc >-.15 *9:.33 @1
   rod -1.26 0.37 0.56 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball -1.26 0.452 0.56 .028 .024 .028 silk #c8283a *4:.052 *3:0:0:.056 &.011 @2
   ball -1.26 0.422 0.56 .034 .004 .015 leaf #4a7a34|3a6428 *4:.055 *2:0:0:.13 &.035 t24 @2
   ball -1.26 0.425 0.56 .11 .032 .105 silk #c8283a @1
   rod -0.9 0.37 0.56 .066 .07 .066 leaf #3f6a2c >-.5 @1
   rod -0.9 0.46 0.56 .036 .0045 .036 silk #f0b820 *3:.07 *3:0:0:.068 &.012 t16 @2
   rod -0.9 0.464 0.56 .013 .008 .013 felt #4a2c18 *3:.07 *3:0:0:.068 &.012 t16 @2
   ball -0.9 0.424 0.56 .03 .004 .016 leaf #4a7a34|3a6428 *4:.055 *2:0:0:.12 &.035 @2
   ball -0.9 0.425 0.56 .11 .032 .105 silk #f0b820 @1
   rod -0.54 0.37 0.56 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball -0.54 0.46 0.56 .02 .031 .02 silk #e8789a *4:.052 *3:0:0:.056 &.013 @2
   ball -0.54 0.42 0.56 .011 .085 .003 leaf #5a8a42|4a7a38 *4:.052 *2:0:0:.12 &.03 t12 @2
   ball -0.54 0.425 0.56 .11 .032 .105 silk #e8789a @1
   rod -0.18 0.37 0.56 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball -0.18 0.452 0.56 .028 .024 .028 silk #f2ede0 *4:.052 *3:0:0:.056 &.011 @2
   ball -0.18 0.422 0.56 .034 .004 .015 leaf #4a7a34|3a6428 *4:.055 *2:0:0:.13 &.035 t24 @2
   ball -0.18 0.425 0.56 .11 .032 .105 silk #f2ede0 @1
   rod 0.18 0.37 0.56 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball 0.18 0.452 0.56 .028 .024 .028 silk #c8283a *4:.052 *3:0:0:.056 &.011 @2
   ball 0.18 0.422 0.56 .034 .004 .015 leaf #4a7a34|3a6428 *4:.055 *2:0:0:.13 &.035 t24 @2
   ball 0.18 0.425 0.56 .11 .032 .105 silk #c8283a @1
   rod 0.54 0.37 0.56 .066 .07 .066 leaf #3f6a2c >-.5 @1
   rod 0.54 0.46 0.56 .036 .0045 .036 silk #f0b820 *3:.07 *3:0:0:.068 &.012 t16 @2
   rod 0.54 0.464 0.56 .013 .008 .013 felt #4a2c18 *3:.07 *3:0:0:.068 &.012 t16 @2
   ball 0.54 0.424 0.56 .03 .004 .016 leaf #4a7a34|3a6428 *4:.055 *2:0:0:.12 &.035 @2
   ball 0.54 0.425 0.56 .11 .032 .105 silk #f0b820 @1
   rod 0.9 0.37 0.56 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball 0.9 0.46 0.56 .02 .031 .02 silk #e8789a *4:.052 *3:0:0:.056 &.013 @2
   ball 0.9 0.42 0.56 .011 .085 .003 leaf #5a8a42|4a7a38 *4:.052 *2:0:0:.12 &.03 t12 @2
   ball 0.9 0.425 0.56 .11 .032 .105 silk #e8789a @1
   rod 1.26 0.37 0.56 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball 1.26 0.452 0.56 .028 .024 .028 silk #f2ede0 *4:.052 *3:0:0:.056 &.011 @2
   ball 1.26 0.422 0.56 .034 .004 .015 leaf #4a7a34|3a6428 *4:.055 *2:0:0:.13 &.035 t24 @2
   ball 1.26 0.425 0.56 .11 .032 .105 silk #f2ede0 @1
   rod -1.32 0.67 0.14 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball -1.32 0.76 0.14 .02 .031 .02 silk #f0c030 *4:.052 *3:0:0:.056 &.013 @2
   ball -1.32 0.72 0.14 .011 .085 .003 leaf #5a8a42|4a7a38 *4:.052 *2:0:0:.12 &.03 t12 @2
   ball -1.32 0.725 0.14 .11 .032 .105 silk #f0c030 @1
   rod -0.99 0.67 0.14 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball -0.99 0.752 0.14 .028 .024 .028 silk #e87a9a *4:.052 *3:0:0:.056 &.011 @2
   ball -0.99 0.722 0.14 .034 .004 .015 leaf #4a7a34|3a6428 *4:.055 *2:0:0:.13 &.035 t24 @2
   ball -0.99 0.725 0.14 .11 .032 .105 silk #e87a9a @1
   rod -0.66 0.67 0.14 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball -0.66 0.79 0.14 .0125 .062 .0125 silk #7a5ab8 *4:.052 *3:0:0:.056 &.013 ^.4 @2
   ball -0.66 0.725 0.14 .11 .05 .105 silk #7a5ab8 @1
   rod -0.33 0.67 0.14 .066 .07 .066 leaf #3f6a2c >-.5 @1
   rod -0.33 0.76 0.14 .036 .0045 .036 silk #e8702c *3:.07 *3:0:0:.068 &.012 t16 @2
   rod -0.33 0.764 0.14 .013 .008 .013 felt #4a2c18 *3:.07 *3:0:0:.068 &.012 t16 @2
   ball -0.33 0.724 0.14 .03 .004 .016 leaf #4a7a34|3a6428 *4:.055 *2:0:0:.12 &.035 @2
   ball -0.33 0.725 0.14 .11 .032 .105 silk #e8702c @1
   rod 0 0.67 0.14 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball 0 0.75 0.14 .026 .004 .02 leaf #6f8f5a *4:.045 *3:0:.045 *3:0:0:.05 &.03 t30 @2
   ball 0 0.725 0.14 .11 .032 .105 leaf #6f8f5a @1
   rod 0.33 0.67 0.14 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball 0.33 0.76 0.14 .02 .031 .02 silk #f0c030 *4:.052 *3:0:0:.056 &.013 @2
   ball 0.33 0.72 0.14 .011 .085 .003 leaf #5a8a42|4a7a38 *4:.052 *2:0:0:.12 &.03 t12 @2
   ball 0.33 0.725 0.14 .11 .032 .105 silk #f0c030 @1
   rod 0.66 0.67 0.14 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball 0.66 0.752 0.14 .028 .024 .028 silk #e87a9a *4:.052 *3:0:0:.056 &.011 @2
   ball 0.66 0.722 0.14 .034 .004 .015 leaf #4a7a34|3a6428 *4:.055 *2:0:0:.13 &.035 t24 @2
   ball 0.66 0.725 0.14 .11 .032 .105 silk #e87a9a @1
   rod 0.99 0.67 0.14 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball 0.99 0.79 0.14 .0125 .062 .0125 silk #7a5ab8 *4:.052 *3:0:0:.056 &.013 ^.4 @2
   ball 0.99 0.725 0.14 .11 .05 .105 silk #7a5ab8 @1
   rod 1.32 0.67 0.14 .066 .07 .066 leaf #3f6a2c >-.5 @1
   rod 1.32 0.76 0.14 .036 .0045 .036 silk #e8702c *3:.07 *3:0:0:.068 &.012 t16 @2
   rod 1.32 0.764 0.14 .013 .008 .013 felt #4a2c18 *3:.07 *3:0:0:.068 &.012 t16 @2
   ball 1.32 0.724 0.14 .03 .004 .016 leaf #4a7a34|3a6428 *4:.055 *2:0:0:.12 &.035 @2
   ball 1.32 0.725 0.14 .11 .032 .105 silk #e8702c @1
   rod -1.32 1.01 -0.3 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball -1.32 1.092 -0.3 .028 .024 .028 silk #f4f0e4 *4:.052 *3:0:0:.056 &.011 @2
   ball -1.32 1.062 -0.3 .034 .004 .015 leaf #4a7a34|3a6428 *4:.055 *2:0:0:.13 &.035 t24 @2
   ball -1.32 1.065 -0.3 .11 .032 .105 silk #f4f0e4 @1
   rod -0.99 1.01 -0.3 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball -0.99 1.13 -0.3 .0125 .062 .0125 silk #4a6fc0 *4:.052 *3:0:0:.056 &.013 ^.4 @2
   ball -0.99 1.065 -0.3 .11 .05 .105 silk #4a6fc0 @1
   rod -0.66 1.01 -0.3 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball -0.66 1.1 -0.3 .02 .031 .02 silk #c83a4a *4:.052 *3:0:0:.056 &.013 @2
   ball -0.66 1.06 -0.3 .011 .085 .003 leaf #5a8a42|4a7a38 *4:.052 *2:0:0:.12 &.03 t12 @2
   ball -0.66 1.065 -0.3 .11 .032 .105 silk #c83a4a @1
   rod -0.33 1.01 -0.3 .066 .07 .066 leaf #3f6a2c >-.5 @1
   rod -0.33 1.1 -0.3 .036 .0045 .036 silk #f6e8b0 *3:.07 *3:0:0:.068 &.012 t16 @2
   rod -0.33 1.104 -0.3 .013 .008 .013 felt #4a2c18 *3:.07 *3:0:0:.068 &.012 t16 @2
   ball -0.33 1.064 -0.3 .03 .004 .016 leaf #4a7a34|3a6428 *4:.055 *2:0:0:.12 &.035 @2
   ball -0.33 1.065 -0.3 .11 .032 .105 silk #f6e8b0 @1
   rod 0 1.01 -0.3 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball 0 1.092 -0.3 .028 .024 .028 silk #d8487a *4:.052 *3:0:0:.056 &.011 @2
   ball 0 1.062 -0.3 .034 .004 .015 leaf #4a7a34|3a6428 *4:.055 *2:0:0:.13 &.035 t24 @2
   ball 0 1.065 -0.3 .11 .032 .105 silk #d8487a @1
   rod 0.33 1.01 -0.3 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball 0.33 1.092 -0.3 .028 .024 .028 silk #f4f0e4 *4:.052 *3:0:0:.056 &.011 @2
   ball 0.33 1.062 -0.3 .034 .004 .015 leaf #4a7a34|3a6428 *4:.055 *2:0:0:.13 &.035 t24 @2
   ball 0.33 1.065 -0.3 .11 .032 .105 silk #f4f0e4 @1
   rod 0.66 1.01 -0.3 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball 0.66 1.13 -0.3 .0125 .062 .0125 silk #4a6fc0 *4:.052 *3:0:0:.056 &.013 ^.4 @2
   ball 0.66 1.065 -0.3 .11 .05 .105 silk #4a6fc0 @1
   rod 0.99 1.01 -0.3 .066 .07 .066 leaf #3f6a2c >-.5 @1
   ball 0.99 1.1 -0.3 .02 .031 .02 silk #c83a4a *4:.052 *3:0:0:.056 &.013 @2
   ball 0.99 1.06 -0.3 .011 .085 .003 leaf #5a8a42|4a7a38 *4:.052 *2:0:0:.12 &.03 t12 @2
   ball 0.99 1.065 -0.3 .11 .032 .105 silk #c83a4a @1
   rod 1.32 1.01 -0.3 .066 .07 .066 leaf #3f6a2c >-.5 @1
   rod 1.32 1.1 -0.3 .036 .0045 .036 silk #f6e8b0 *3:.07 *3:0:0:.068 &.012 t16 @2
   rod 1.32 1.104 -0.3 .013 .008 .013 felt #4a2c18 *3:.07 *3:0:0:.068 &.012 t16 @2
   ball 1.32 1.064 -0.3 .03 .004 .016 leaf #4a7a34|3a6428 *4:.055 *2:0:0:.12 &.035 @2
   ball 1.32 1.065 -0.3 .11 .032 .105 silk #f6e8b0 @1
   box 0 .3 .7 .06 .04 .002 paper #f6f2e4 *4:.66 @1
   street 0 2.1 .05 .045 .06 .045 -
   rod 0 2.29 .05 .003 .14 .003 rubber #1c1d1f`},
 'stall.goods':{id:604,title:'Market stall with scarves, bags and hats',group:'Market',size:[3.05,[2.1,3],0],source:'Loughborough markets: boards of 10 by 4 ft, Cambridge market square: eaves at 2.1 m or more, posts up to 3 m',high:2.62,face:'road',stands:[[-.7,1.2,180,'look'],[.7,1.2,180,'look'],[0,-.95,0,'serve']],parts:`
   strut 0 0 -.62 0 2.6 -.62 .02 galvanized-steel *2:2.98
   strut 0 0 .6 0 2.26 .6 .02 galvanized-steel *2:2.98
   box 0 2.42 .12 1.525 .008 1.02 cotton $8a2f2a t10
   box 0 2.13 1.13 1.525 .1 .006 cotton #e8e2d0 @1
   box 0 .74 .06 1.5 .025 .59 pine #a8835a
   box 0 .37 .62 1.5 .36 .008 cotton #3a3436
   bar 0 2.02 .56 .014 1.48 .014 chrome
   box 0 1.76 .56 .1 .26 .03 silk #c8324a|2a5a8a|e0a030|3a7a5a|7a4a8a|e8e0d0|22262c *11:.265 %.85 ^-.2
   box 0 1.35 -.6 1.46 .55 .012 felt #3a3a3a
   box 0 1.4 -.55 .14 .16 .05 leather-brown #7a4a2a|2a2422|a8683a|6a2430 *8:.36 %.9 ^.3 @1
   box 0 .8 .36 .11 .03 .14 wool-carpet #c8324a|2a5a8a|e0a030|3a7a5a|e8e0d0|4a4a52 *11:.265 ~.3/.7 &.01 @1
   box 0 .85 .36 .105 .02 .13 wool-carpet #7a4a8a|c8a878|22303f|a83a2a *11:.265 &.012 %.7 @2
   rod 0 .8 -.05 .12 .035 .13 felt #22262c|8a6a48|5a2a2a|c8b48a >.2 *9:.32 &.012 @1
   rod 0 .855 -.05 .075 .035 .085 felt #22262c|8a6a48|5a2a2a|c8b48a >.15 *9:.32 @1
   box 0 .8 .1 1.4 .03 .5 wool-carpet #8a3a3a @-1
   box 0 .8 .652 .06 .04 .002 paper #f6f2e4 *4:.7 @1
   street 0 2.1 .05 .045 .06 .045 -
   rod 0 2.29 .05 .003 .14 .003 rubber #1c1d1f`},
 'stall.food':{id:605,title:'Food stand',group:'Market',size:[3.05,[2.1,3],0],source:'Cambridge market square: eaves at 2.1 m or more, posts up to 3 m',high:2.55,face:'road',stands:[[-.5,1.55,180,'queue'],[-.5,2.2,180,'queue'],[.7,1.55,180,'wait'],[0,.07,0,'serve']],parts:`
   box 0 .5 .9 1.5 .5 .04 painted-wood $b8322a
   box 0 1.02 .78 1.525 .025 .24 oak #a87a4a
   box 0 1.25 -.02 .03 1.25 .93 painted-wood $b8322a *2:2.94
   box 0 1.25 -.96 1.5 1.25 .02 painted-wood #e8dcc0
   box -.8 1.02 -.984 .4 .98 .004 painted-wood $b8322a
   box -.8 1.02 -.989 .34 .9 .002 painted-wood $b8322a ~.35 @1
   ball -.47 1.02 -1 .022 .022 .022 chrome @1
   box .7 2.02 -.99 .24 .14 .012 galvanized-steel ~.5
   box .7 2.02 -1.004 .21 .008 .003 plastic-matte #2a2c2e *6:0:.042 @1
   box .72 1.35 -.99 .11 .16 .012 plastic-matte #c9cbc6 @1
   box .2 1.25 -.9815 1.28 .004 .002 plastic-matte #a89a7c *8:0:.29 @2
   box 0 1.25 -.02 .0015 .004 .92 plastic-matte #2a2422 *2:3.0025 *8:0:.29 @2
   box 0 1.5 .12 .006 .42 .3 chalkboard *2:3.012
   box 0 1.78 .12 .002 .035 .2 paper #f4ecd8 *2:3.026 @1
   box 0 1.5 .12 .002 .01 .22 paper #f4ecd8|e8b820 *2:3.026 *6:0:.07 @1
   box 0 2.52 .1 1.525 .03 1.2 corrugated-steel #c8c4b8
   box 0 2.3 1.27 1.5 .2 .02 painted-wood #2a2422
   box 0 2.3 1.292 1.2 .1 .003 paper #f0c030|f4ecd8|e8783a
   box 0 1.9 -.93 .42 .28 .01 chalkboard *3:.92
   box 0 1.92 -.915 .3 .012 .002 paper #f4ecd8 *3:.92 *4:0:-.1 @1
   box 0 .88 -.65 1.4 .03 .28 stainless-steel
   box 0 .44 -.65 1.4 .42 .26 stainless-steel ~.35
   rod -.9 1.04 -.65 .17 .13 .17 stainless-steel
   rod -.45 1.02 -.65 .15 .11 .15 stainless-steel @1
   box .35 .925 -.65 .42 .015 .25 cast-iron
   log .35 .955 -.65 .018 .09 .018 bread #a8602a|8a4a22 *7:.1 *2:0:0:.22 @2
   rod 1.05 1 -.65 .09 .09 .09 plastic-gloss #f4ecd8 @1
   rod -1.1 1.125 .78 .03 .08 .03 plastic-gloss #c8281e|e8b820 *3:.09 @1
   box .5 1.08 .78 .11 .035 .08 paper #f4ecd8|e8d8b8 *3:.28 *2:0:.05 @1
   box 1.12 1.135 .78 .12 .09 .1 paper #c8281e|f4ecd8 @1
   tube 0 2.47 .3 .6 .014 .014 -`},
 'cart.food':{id:606,title:'Street food cart',group:'Market',size:[3.05,0,1.52],source:'New York City rules for mobile food vending: no pushcart longer than 10 ft or wider than 5 ft',high:2.55,face:'road',stands:[[-.4,1.35,180,'queue'],[-.4,2.05,180,'queue'],[.7,1.35,180,'wait'],[-.5,-.05,0,'serve']],parts:`
   box 0 .68 .6 1.2 .4 .02 stainless-steel ~.45
   box 0 .68 -.6 1.2 .4 .02 stainless-steel ~.45
   box 0 .68 0 .02 .4 .6 stainless-steel ~.45 *2:2.4
   box 0 .25 0 1.2 .02 .6 galvanized-steel
   box 0 1.09 .56 1.25 .015 .19 stainless-steel
   box 0 1.09 -.56 1.22 .015 .1 stainless-steel
   box .55 1.02 -.2 .55 .06 .3 stainless-steel
   box .55 1.095 -.2 .5 .012 .26 cast-iron
   log .55 1.13 -.2 .02 .09 .02 bread #a8602a|c87a3a *8:.11 *2:0:0:.2 @2
   pane 0 1.45 .52 1.18 .3 .004 - @2
   strut 0 1.1 -.58 0 2.2 -.58 .018 stainless-steel *2:2.36
   strut 0 1.1 .58 0 2.2 .58 .018 stainless-steel *2:2.36
   box 0 2.24 0 1.525 .03 .76 stainless-steel ~.6
   box 0 2.36 .0 1.2 .09 .02 painted-wood $c8281e
   box 0 2.08 .757 1.5 .13 .003 cotton $c8281e
   box 0 2.08 .762 .28 .1 .002 paper #f4ecd8|e8783a|f0c030 *4:.7 @1
   box 0 .72 .625 .15 .12 .003 paper #e8a030|c84a2a|f4d8a0|7a9a3a *7:.32 @1
   log -.85 .22 .62 .22 .03 .22 rubber
   log -.85 .22 -.62 .22 .03 .22 rubber
   log .85 .22 .62 .22 .03 .22 rubber
   log .85 .22 -.62 .22 .03 .22 rubber
   rod -.95 1.2 .56 .032 .1 .032 plastic-gloss #c8281e|e8b820|f4ecd8 *4:.085 @1
   box -.35 1.16 .56 .12 .05 .09 paper #f4ecd8 @1
   rod 1.02 .95 -.62 .1 .35 .1 painted-wood #e8e4da @1
   tube 0 2.19 .3 .7 .012 .012 -`},
 'cart.nuts':{id:607,title:'Cart with roasted nuts',group:'Market',size:[0,0,0],source:'',high:2.09,face:'road',stands:[[0,1,180,'queue'],[0,-.75,0,'serve']],parts:`
   box 0 .62 0 .62 .3 .36 painted-wood $8a2f2a
   box 0 .94 0 .68 .02 .42 stainless-steel
   rod -.12 1 0 .28 .05 .28 copper >-.1
   ball -.12 1.045 0 .25 .03 .25 bread #8a4a22
   ball -.12 1.075 0 .016 .014 .016 bread #7a3a1a|a8622a *9:.045 *8:0:0:.05 &.012 @2
   rod .42 1.02 .1 .035 .09 .035 paper #f4ecd8|c8281e >-.4 *3:.09 @1
   log -.36 .3 0 .3 .42 .3 plastic-matte #22262c o.93
   log -.36 .3 .41 .28 .012 .28 painted-wood #c8281e o.82
   log -.36 .3 -.41 .28 .012 .28 painted-wood #c8281e o.82
   strut .5 0 .3 .5 .35 .3 .02 painted-wood #5a3a24
   strut .5 0 -.3 .5 .35 -.3 .02 painted-wood #5a3a24
   strut 0 .95 -.36 0 2.055 -.36 .014 brass *2:1.2
   strut 0 .95 .36 0 2.055 .36 .014 brass *2:1.2
   box 0 2.06 0 .78 .01 .56 cotton #e8dcc0
   box -.065 2.07 0 .065 .01 .56 cotton $b8322a *6:.26
   box 0 1.98 .554 .78 .075 .006 cotton $b8322a
   box 0 .64 .366 .42 .14 .004 paper #f0c030|f4ecd8
   glow -.12 1.86 0 .05 .06 .05 -
   rod -.12 1.985 0 .003 .07 .003 rubber #1c1d1f`},
 'cart.crepes':{id:608,title:'Crêpe stand',group:'Market',size:[0,0,0],source:'',high:2.45,face:'road',stands:[[-.3,1.1,180,'queue'],[-.3,1.8,180,'queue'],[0,-.4,0,'serve']],parts:`
   box 0 .5 .35 .95 .5 .04 painted-wood $2f4a6a
   box 0 .5 -.15 .03 .5 .5 painted-wood $2f4a6a *2:1.84
   box 0 1.02 .22 1 .025 .3 stainless-steel
   rod -.45 1.08 .2 .2 .035 .2 cast-iron *2:.5
   rod -.45 1.118 .2 .185 .003 .185 bread #e0b070|e8c080 *2:.5 @1
   rod .62 1.13 .2 .045 .09 .045 ceramic-tile #7a4a24|e8e0d0|c8281e *3:.12 @1
   box .8 1.1 .1 .09 .06 .1 paper #f4ecd8 @1
   strut 0 1 -.6 0 2.35 -.6 .018 painted-wood #e8e0d0 *2:1.84
   strut 0 1 .4 0 2.2 .4 .018 painted-wood #e8e0d0 *2:1.84
   box 0 2.33 .05 1.1 .01 .85 cotton #f0ece0 t10
   box -.09 2.342 .05 .09 .01 .85 cotton $2f4a6a t10 *6:.36
   box 0 2.1 .88 1.1 .08 .006 cotton #f0ece0
   word 0 .62 .394 .55 .09 .004 paper #f4ecd8 =CREPES @1
   box 0 .62 .3935 .7 .16 .002 painted-wood #22262c @1
   street 0 2.08 .1 .045 .06 .045 -
   rod 0 2.23 .1 .003 .1 .003 rubber #1c1d1f`},
 'booth.tickets':{id:609,title:'Ticket booth',group:'Market',size:[0,0,0],source:'',high:2.75,face:'road',stands:[[0,1.3,180,'queue'],[0,2,180,'queue'],[.9,1.4,180,'wait'],[0,-.1,0,'serve']],parts:`
   box 0 .5 .72 .95 .5 .03 painted-wood $2f4a6a
   box 0 .5 -.72 .95 .5 .03 painted-wood $2f4a6a
   box 0 .5 0 .03 .5 .75 painted-wood $2f4a6a *2:1.84
   box 0 .9 .5 .88 .02 .2 pine @1
   box 0 1.6 0 .03 .6 .75 painted-wood #e8e2d2 *2:1.84
   box 0 1.6 -.72 .95 .6 .03 painted-wood #e8e2d2
   box 0 1.6 .72 .07 .6 .03 painted-wood #e8e2d2 *2:1.76
   box 0 1.04 .72 .95 .02 .14 oak
   pane 0 1.62 .72 .8 .56 .004 -
   box 0 2.26 0 1.08 .07 .9 painted-wood $2f4a6a
   box 0 2.42 0 .8 .1 .6 zinc
   box 0 2.6 .3 .75 .13 .03 painted-wood #22303f
   word 0 2.6 .333 .62 .09 .006 paper #f4ecd8 =TICKETS
   box 0 .58 .756 .3 .26 .004 paper #f4ecd8|e8c860|a8c4d8 *2:.9 @1
   box 0 .66 .762 .24 .1 .002 paper #2a6aa8|c84a2a|3a7a5a *2:.9 @1
   box .5 1.02 .5 .14 .1 .12 plastic-matte #26282c @1
   tube 0 2.17 0 .4 .012 .012 -`},
 'booth.shop':{id:610,title:'Small shop of a bridge or an arcade',group:'Market',size:[0,0,0],source:'',high:3.3,face:'road',stands:[[-.7,2.6,180,'look'],[.7,2.6,180,'look']],parts:`
   box 0 .2 0 1.62 .22 1.95 limestone ~.5
   box 0 1.7 0 .08 1.4 1.9 lime-render #e0cfae *2:3.1
   box 0 3.18 0 1.62 .12 1.95 limestone ~.6
   box 0 1.6 1.84 .12 1.2 .07 painted-wood $3a2a20 *2:2.88
   box 0 2.81 1.84 1.4 .25 .07 painted-wood $3a2a20
   box 0 .62 1.84 1.4 .2 .06 painted-wood $3a2a20
   pane 0 1.7 1.84 1.34 .88 .004 -
   box 0 .8 1.55 1.36 .02 .25 velvet #2a2f4a|5a1f2a|e8e0d0
   box 0 1.3 1.6 1.32 .008 .172 glass-tinted @1
   ball 0 .85 1.6 .03 .03 .03 gold *12:.21 *2:0:0:.16 &.02 @2
   ball 0 1.33 1.6 .03 .026 .03 chrome *10:.25 &.02 @2
   box 0 .9 1.5 .09 .08 .02 velvet #e8e0d0|22262c *7:.36 @1
   box 0 1.38 1.55 .08 .07 .02 velvet #e8e0d0|22262c *6:.42 @1
   box 0 1.6 -1.1 1.44 1.3 .05 walnut #6a4428
   box 0 1.6 -1.04 1.3 .012 .12 oak *4:0:.42 @1
   ball 0 1.72 -1.02 .07 .09 .06 glass-tinted #c8a03a|3a7aa8|a83a4a|4a8a5a *12:.21 *4:0:.42 %.8 @1
   box 0 2.72 1.915 .9 .1 .004 paper #d8b868 @1
   tube 0 3.03 .9 1 .014 .014 -
   box 0 3.052 .9 .02 .012 .02 aluminium *2:1.6
   street 0 2.95 -.3 .05 .05 .05 -
   rod 0 3.03 -.3 .004 .035 .004 rubber #1c1d1f`},
 'painting.altar':{id:591,title:'Altarpiece',group:'Art',size:[1.6,0,0],source:'',high:3,wall:true,stands:[[0,2.4,180,'look']],parts:`
   box 0 1.25 .03 .8 1.25 .03 ?gold $b08a3c
   log 0 2.5 .03 .8 .03 .5 ?gold $b08a3c
   box 0 1.3 .061 .68 1.18 .002 linen #2a1f1a
   log 0 2.48 .061 .68 .002 .38 linen #2a1f1a
   log .06 2.3 .064 .46 .0008 .34 linen #8a6c3a|a8874e|6c6a52
   log -.02 1.22 .0655 .22 .0008 .62 linen #7a1f1c|8a3a22|6a2430
   log .1 1.05 .067 .24 .0008 .46 linen #23406a|1f3a5a|2a4a3c
   log 0 1.93 .067 .14 .0006 .15 gold #c9a24a
   log 0 1.9 .0685 .072 .0006 .098 linen #c99a74
   log -.44 .8 .0655 .17 .0008 .5 linen #5a4426|6a2a1c|3f4a5a
   log .45 .76 .0655 .17 .0008 .46 linen #6a5a34|4a2c4a|7a3a24
   log -.4 1.36 .067 .06 .0006 .08 linen #b98a66
   log .42 1.3 .067 .06 .0006 .08 linen #c09470
   box 0 .22 .064 .66 .1 .0008 linen #4a3a2c`},
 'painting.old':{id:592,title:'View of a city, two hundred years old',group:'Art',size:[1.9,1.3,0],source:'',high:1.3,wall:true,stands:[[0,1.9,180,'look']],parts:`
   box 0 .65 .03 .95 .65 .03 ?gold $b08a3c
   box 0 .65 .061 .84 .54 .002 linen #9fb0b0|b4b49c|8a9ca4
   log .3 .98 .064 .34 .0006 .09 linen #c8c4b0|d4c8a4 @1
   box 0 .29 .064 .84 .18 .0008 linen #5c7468|4f6a6a|6a745c
   box -.66 .7 .0655 .18 .32 .0006 linen #a88460|9a7050
   box -.39 .63 .067 .1 .23 .0006 linen #c4a47c|b89870
   box -.22 .57 .0655 .08 .14 .0006 linen #a88a6a
   box .64 .73 .0655 .2 .35 .0006 linen #86664c|96765a
   box .35 .62 .067 .1 .2 .0006 linen #b89a74
   box .18 .56 .0655 .08 .12 .0006 linen #9a8064
   box .02 .53 .067 .07 .07 .0006 linen #c8bca4 @1
   log .02 .62 .067 .062 .0006 .075 linen #a8a498 @1
   box -.18 .2 .067 .17 .012 .0006 linen #1c1814 *2:.44:.07 @1`},
 'wall.exhibit':{id:593,title:'Wall between exhibits',group:'Art',size:[2.6,2.4,0],source:'',high:2.4,stands:[[0,1.7,180,'look'],[0,-1.7,0,'look']],parts:`
   box 0 1.2 0 1.3 1.2 .1 ?plaster-smooth $f2eee6
   box 0 1.5 0 .78 .56 .122 ?oak $1e1a16
   box 0 1.5 0 .74 .52 .1245 linen #d8cbb0|2a3440|b8b4a4
   box -.2 1.56 0 .36 .3 .1255 linen #b8542f|c9a24a|5a7a86|33402f
   box .3 1.36 0 .24 .24 .1265 linen #1f2a3a|e0d4b8|8a2f2a|6a8a7a
   box 1.02 1.35 0 .1 .07 .103 paper #f4f0e6 @1`},
 // For the trades that came last: water, wheels, cloth and paint.
 'tank.fish':{id:615,title:'Aquarium on its cabinet',group:'Home',size:[1.21,1.28,.41],source:'Juwel Rio 240: 121 x 41 x 55 cm on a cabinet of 73 cm',high:1.28,stands:[[0,.75,180,'look']],parts:`
   box 0 .365 -.004 .6 .365 .196 ?walnut $3a2c22
   box 0 .375 .195 .296 .34 .005 ?walnut $3a2c22 *2:.6 @1
   box 0 .375 .202 .006 .06 .004 chrome *2:.09 @1
   box 0 .745 0 .605 .015 .205 plastic-matte #17181a
   box 0 1.255 0 .605 .025 .205 plastic-matte #17181a
   pane 0 .995 .2 .6 .235 .003 -
   pane .6 .995 0 .003 .235 .2 -
   pane -.6 .995 0 .003 .235 .2 -
   box 0 .995 -.2 .6 .235 .003 plastic-matte #154a70
   tube 0 1.224 .03 .52 .006 .02 -
   box 0 .775 0 .595 .016 .194 sand #c8b48a
   ball -.3 .81 -.02 .13 .075 .09 granite-grey
   ball .16 .8 .03 .08 .05 .07 slate-cladding
   ball .36 .81 -.07 .1 .1 .08 granite-grey
   ball -.47 .92 -.08 .011 .14 .004 leaf #4a8a3a|5f9a3c *5:.035 *2:0:0:.06 &.012 t6
   ball .06 .88 -.12 .013 .11 .004 leaf #6a8a2c|3f7a3a *6:.032 &.014 t-8
   ball .5 .9 .02 .01 .12 .004 leaf #8a4a3a|5f8a3c *4:.03 &.012 t10
   ball -.1 1.09 .05 .03 .013 .007 silk #e8742a|2a8ad0|f0c030|d8402a *5:.17 &.05
   ball .1 .96 .08 .026 .011 .006 silk #f0c030|e8742a|e8e4da *4:.2 &.05
   ball 0 1.15 -.03 .017 .006 .004 silk #7ad0f0|f05a5a *12:.075 &.05 @1`},
 'tank.wall':{id:616,title:'Window of a large tank',group:'Shop',size:[0,0,0],source:'',high:2.9,joins:true,stands:[[-.6,1,180,'look'],[.6,1,180,'look']],parts:`
   box 0 .3 .34 1.2 .3 .04 ?painted-wood $1a2a34
   box 0 2.7 .34 1.2 .2 .04 ?painted-wood $1a2a34
   box 0 2.6 -.03 1.2 .012 .36 plastic-matte #0a2a44
   box 0 1.5 -.39 1.2 1.1 .01 plastic-matte #126a9e
   box 0 1.55 -.03 .008 .95 .36 plastic-matte #126a9e *2:2.384
   pane 0 1.55 .33 1.2 .95 .006 -
   tube 0 2.578 .12 1.1 .008 .02 -
   box 0 .62 -.03 1.19 .03 .35 sand #9ab8ba
   ball -.75 .72 -.16 .4 .3 .2 limestone #5a7078
   ball .1 .7 -.2 .5 .2 .17 limestone #4a626c
   ball .85 .8 -.18 .3 .42 .18 limestone #5a7078
   ball -.5 .74 .12 .2 .14 .12 limestone #6a7c80
   ball -.8 1.03 -.1 .13 .08 .1 plastic-matte #d8708a
   ball -.55 .95 -.06 .1 .07 .09 plastic-matte #e8b45a @1
   ball .78 1.2 -.12 .12 .08 .09 plastic-matte #c85a6a
   ball .62 .98 -.04 .1 .08 .08 plastic-matte #7a5ac0 @1
   limb -.68 1.1 -.14 .02 .12 .02 plastic-matte #f08a5a *4:.055 &.02 ^.4 @1
   limb .87 1.28 -.17 .018 .13 .018 plastic-matte #f0c86a *3:.05 &.015 ^.4 @1
   ball .3 1.35 -.24 .035 .75 .006 leaf #4a6a34|5f7a3a *4:.09 &.04 ^.35
   ball -1.02 1.2 -.2 .03 .6 .006 leaf #5f7a3a|4a6a34 *3:.08 &.04 ^.3
   ball -.15 1.95 -.02 .06 .026 .012 silk #dfe8ec *7:.15 *3:0:.12:.07 &.06
   ball .35 1.32 .1 .07 .05 .014 silk #f0b020|e8642a|2a6ad8|f0f0e8 *5:.3 &.08
   ball -.45 1.6 .16 .05 .04 .01 silk #2a8ae0|f0d040 *4:.33 &.09
   ball .55 2.25 -.05 .3 .022 .2 silk #4a5e6c r28
   ball .3 2.26 -.17 .16 .006 .008 silk #4a5e6c r28
   ball -.55 2.2 -.05 .42 .075 .06 silk #6a7e8a
   ball -.5 2.29 -.05 .06 .055 .008 silk #6a7e8a
   ball -.98 2.22 -.05 .04 .11 .008 silk #6a7e8a`},
 tyres:{id:617,title:'Stack of tyres',group:'Transport',size:[.632,.82,.632],source:'Tyre 205/55 R16: 205 mm wide, 632 mm across (ETRTO)',high:.82,parts:`
   rod 0 .41 0 .316 .068 .316 rubber #1d1e20 o.66 *4:0:.205
   rod 0 .41 0 .303 .088 .303 rubber #232426 o.69 *4:0:.205
   rod 0 .41 0 .262 .1025 .262 rubber #2a2b2d o.8 *4:0:.205`},
 'couch.massage':{id:618,title:'Treatment couch',group:'Beds',size:[.76,[.61,.9],1.85],source:'AMTA, Table Talk: 73 x 30 in, 24 to 34 in high',high:.82,stands:[[-.72,-.3,90,'serve']],parts:`
   hull 0 .675 0 .38 .045 .925 ?leather-brown $e4ded0 =pillow
   box 0 .625 0 .36 .015 .88 ?beech
   box 0 .305 0 .025 .305 .025 ?beech *2:.62 *2:0:0:1.5
   box 0 .2 0 .32 .012 .74 ?beech
   box 0 .722 .25 .384 .006 .62 cotton #f4f1ea
   box 0 .62 .25 .003 .1 .62 cotton #f4f1ea *2:.766
   limb-u 0 .765 -.74 .055 .24 .075 cotton #f4f1ea
   box 0 .745 .7 .17 .018 .11 cotton #b8a48a|8aa0a0|c8b4a4
   box 0 .78 .7 .165 .018 .105 cotton #d8ccb8
   box 0 .24 .3 .26 .03 .17 cotton #e8e2d4 *2:0:0:.44 @1`},
 'rack.fabric':{id:619,title:'Rolls of cloth',group:'Shelves',size:[0,0,0],source:'',high:2.15,joins:true,stands:[[0,.8,180,'look']],parts:`
   box 0 1.075 -.24 .6 1.075 .012 ?pine $c8b08a
   box 0 .06 0 .6 .06 .24 ?pine $b89c74
   box 0 .32 .23 .6 .03 .012 ?pine $b89c74
   box 0 .22 .23 .012 .12 .01 ?pine $b89c74 *3:.588
   box 0 1.62 -.03 .6 .012 .21 ?pine $c8b08a
   box 0 1.9 -.03 .6 .012 .21 ?pine $c8b08a
   rod -.02 .83 -.13 .056 .71 .056 cotton #a8322a|2f4a7a|e0d4b8|3f6a4a|d9a03a|4a2f5a|c8c4bc|1f2a3a|c8707a *9:.125 &.006 ^.12
   rod .02 .78 .02 .052 .66 .052 silk #d8b45a|7a1f3a|e8e2d4|2a6a7a|c85a3a|5a7a4a|2c2c34|b8a4c8|8a5a3a *9:.125 &.006 ^.15
   rod -.02 .7 .15 .05 .58 .05 linen #c8b89a|4a6a8a|b8483a|e8dcc4|6a7a5a|3a3440|d8c0a0|a87a4a|8aa0b0 *9:.125 &.006 ^.15
   rod 0 .7 .15 .014 .61 .014 cardboard *9:.125 ^.15 @2
   box 0 1.68 -.02 .055 .044 .19 wool-carpet #7a3a2a|3a4a5a|c8b48a|5a6a4a|2c2a2e *5:.118 &.008
   box 0 1.77 -.02 .054 .042 .18 felt #3a5a7a|a8443a|e0d8c8|8a7a4a|4a3a5a *5:.118 &.008 %.85
   box 0 1.96 -.02 .055 .044 .19 velvet #6a1f2a|1f3a5a|2f5a3a|8a6a2a|3a2a4a *9:.12 &.008
   box 0 2.05 -.02 .054 .042 .18 denim #2f4a6a|6a7a8a|1f2a3a *9:.12 &.01 %.7`},
 'shelf.helmets':{id:620,title:'Shelf of helmets',group:'Shelves',size:[0,0,0],source:'',high:2,joins:true,stands:[[0,.75,180,'look']],parts:`
   box 0 1 -.17 .5 1 .012 ?steel-painted $2a2c2e
   box 0 .1 0 .5 .1 .18 ?steel-painted $2a2c2e
   box 0 1.04 0 .49 .01 .17 ?steel-painted $4a4c4e *5:0:.4
   ball 0 .966 0 .115 .125 .145 car-paint #c8281e|f0efe8|1c1d1f|2a56a0|e0a020|8a8d90|2f7a4a *3:.32 *4:0:.4 &.012 r8
   ball 0 .972 .034 .1 .052 .116 plastic-gloss #15171a *3:.32 *4:0:.4 r8
   box 0 1.935 0 .13 .085 .13 cardboard #e8e4da|2a2c2e|c8281e *3:.32 &.01 @1
   box 0 .815 .171 .03 .012 .002 paper #f4f0e4 *3:.32 *4:0:.4 @2`},
 'shelf.paint':{id:621,title:'Shelf of paint and brushes',group:'Shelves',size:[0,0,0],source:'',high:2,joins:true,stands:[[0,.75,180,'look']],parts:`
   box 0 1 -.2 .5 1 .012 steel-painted $dcd8cc
   box 0 .06 0 .5 .06 .2 steel-painted $c8c4b8
   box 0 .87 0 .49 .01 .19 steel-painted $e4e0d6 *5:0:.375
   rod 0 .238 .02 .13 .118 .13 aluminium #e8e6e0|c8c4b8 *3:.3
   rod 0 .24 .02 .1312 .07 .1312 paper #2f5f9a|c8281e|e0a020 *3:.3
   rod 0 .608 .03 .085 .098 .085 aluminium #e0ded8 *5:.19
   rod 0 .608 .03 .0862 .06 .0862 paper #f0efe8|c85a2a|2f6a4a|3a5a8a|e8c040 *5:.19
   rod 0 .983 .05 .085 .098 .085 aluminium #e0ded8 *5:.19
   rod 0 .983 .05 .0862 .06 .0862 paper #3a7ab0|f0efe8|a8322a|e8c040|5a8a4a *5:.19
   rod 0 1.33 .08 .052 .07 .052 aluminium #e0ded8 *8:.118 *2:0:0:-.12 @1
   rod 0 1.33 .08 .0532 .045 .0532 paper #c8281e|2f8a8a|e8a03a|7a4a9a|f0efe8 *8:.118 *2:0:0:-.12 @1
   box 0 1.33 .02 .47 .07 .1 paper #a8483a|3a6a8a @-1
   box 0 1.66 -.15 .47 .16 .03 plastic-matte #d8d4c8
   box 0 1.7 -.1 .03 .05 .008 hair #d8c49a *9:.1 @2
   box 0 1.61 -.1 .012 .05 .007 oak #c8281e|d9a03a *9:.1 @2
   box 0 1.85 0 .49 .008 .18 steel-painted $e4e0d6
   box 0 1.918 .02 .13 .06 .13 cardboard #e8e4da|b88a5a *3:.31 &.012`},
 'machine.pachinko':{id:622,title:'Pachinko machine',group:'Games',size:[0,0,0],source:'',high:2.05,joins:true,parts:`
   box 0 .29 -.03 .3 .29 .17 ?painted-wood $ece4d4
   box 0 .6 .05 .3 .02 .25 plastic-gloss #2a1c1a
   box 0 1.33 -.1 .3 .72 .1 plastic-matte #26282c
   box 0 1.05 .02 .262 .405 .03 plastic-gloss #c8281e|2a4ab8|e0a020|7a2ab0|1c9a6a|e84a8a
   box 0 1.13 .052 .215 .245 .003 plastic-gloss #181c3a|3a1024|0c2c34
   box 0 1.17 .056 .11 .085 .0015 paper #4ac0f0|f0e060|f07ab0|8af0a0
   ball 0 1.17 .058 .045 .06 .001 paper #f8f0e0|e84a5a @1
   ball 0 .96 .056 .004 .004 .004 brass *9:.042 *3:0:.035 &.003 @2
   ball 0 1.31 .056 .004 .004 .004 brass *8:.045 *2:0:.035 &.003 @2
   tube 0 1.395 .054 .2 .006 .004 -
   tube 0 1.13 .054 .004 .22 .004 - *2:.46 @1
   box 0 .76 .09 .24 .045 .05 plastic-gloss #c8281e|2a4ab8|e0a020|7a2ab0|1c9a6a|e84a8a
   box 0 .802 .09 .2 .004 .036 chrome @1
   ball .2 .745 .15 .036 .036 .03 chrome
   box 0 1.6 .02 .29 .1 .025 plastic-gloss #17181a
   tube 0 1.6 .046 .1 .035 .002 - !2 @1
   word 0 1.6 .049 .08 .026 .001 plastic-gloss #17181a =777 @2
   box 0 1.88 .02 .3 .15 .05 ?plastic-gloss $c8281e
   tube 0 1.88 .072 .27 .015 .003 -`},
 'shelf.hardware':{id:623,title:'Tools and screws on a panel',group:'Shelves',size:[0,0,0],source:'',high:2,joins:true,stands:[[0,.75,180,'look']],parts:`
   box 0 1 -.17 .5 1 .015 steel-painted $c8c4b8
   box 0 .1 0 .5 .1 .17 steel-painted $3a4a5a
   box 0 .32 0 .49 .008 .16 steel-painted $d8d4c8
   box 0 .52 0 .49 .008 .16 steel-painted $d8d4c8
   box 0 .72 0 .49 .008 .16 steel-painted $d8d4c8
   box 0 .262 .02 .055 .05 .13 plastic-gloss #c8281e|2f5f9a|e0a020 *8:.118 &.003
   box 0 .378 .02 .055 .05 .13 plastic-gloss #2f5f9a|e0a020|3a7a4a *8:.118 &.003
   box 0 .578 .02 .055 .05 .13 plastic-gloss #e0a020|c8281e|2f5f9a|d8d4c8 *8:.118 &.003
   box 0 .775 .03 .07 .047 .11 cardboard #c89a5a|e8e4da|3a6a8a *6:.158 &.006 ^.3
   box 0 .262 .151 .04 .02 .001 paper #f4f2ea *8:.118 *2:0:.116 @2
   box 0 1.07 -.142 .008 .11 .012 beech *9:.105
   box 0 1.18 -.14 .032 .017 .015 steel-painted #3a3c3e *9:.105
   box 0 1.43 -.146 .011 .075 .009 plastic-gloss #c8281e|e0a020|1f5fa8 *11:.086 ^-.3
   box 0 1.5 -.148 .004 .09 .004 chrome *11:.086 @1
   box 0 1.74 -.146 .19 .045 .006 plastic-gloss #2f5f9a|c8281e *2:.46
   box 0 1.66 -.148 .19 .045 .002 stainless-steel *2:.46
   box 0 1.85 -.04 .49 .008 .13 steel-painted $d8d4c8
   box 0 1.918 -.05 .1 .06 .1 cardboard #e8e4da|2f5f9a|e0a020|c8281e *4:.24 &.01`},
}
