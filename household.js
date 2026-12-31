// What people live and work with upstairs: kitchens, baths, beds, wardrobes,
// and what lies about because somebody is at home. The rows join the table of
// dist/things.js like those of dist/fittings.js and are read the same way.
// Nothing here is new: a flat that looks lived in has crumbs on the worktop, one
// shoe on its side and a cable that nobody has hidden.
export const household={
 // The kitchen. Units of 60 cm, 90 cm high with their worktop, 60 deep.
 'kitchen.unit':{id:1000,title:'Kitchen unit',group:'Home',size:[.6,.9,.62],source:'EN 1116: units on a module of 60 cm, worktop at 85 or 90 cm, 60 cm deep',high:.9,joins:true,tops:[[0,.9,0,.27,.2]],parts:`
   box 0 .49 -.02 .298 .37 .28 painted-wood #d8d4ca
   box 0 .06 -.05 .3 .06 .25 plastic-matte #2a2a2a
   box 0 .5 .268 .292 .355 .01 painted-wood $e6e2d8
   box 0 .88 0 .3 .02 .31 ?oak #b08a5a
   bar 0 .8 .29 .006 .09 .006 stainless-steel @1
   box 0 .69 .2785 .292 .002 .0006 plastic-matte #3a3a38 @2`},
 'kitchen.drawers':{title:'Kitchen drawers',group:'Home',high:.9,joins:true,tops:[[0,.9,0,.27,.2]],parts:`
   box 0 .49 -.02 .298 .37 .28 painted-wood #d8d4ca
   box 0 .06 -.05 .3 .06 .25 plastic-matte #2a2a2a
   box 0 .5 .268 .292 .115 .01 painted-wood $e6e2d8 *3:0:.236
   box 0 .88 0 .3 .02 .31 ?oak #b08a5a
   bar 0 .57 .29 .006 .09 .006 stainless-steel *3:0:.236 @1`},
 'kitchen.shelf.open':{title:'Open kitchen shelf',group:'Home',high:.9,joins:true,tops:[[0,.9,0,.27,.2]],parts:`
   box 0 .44 0 .012 .44 .28 painted-wood $e6e2d8 *2:.576
   box 0 .33 0 .29 .01 .27 ?oak #b08a5a *2:0:.36
   box 0 .88 0 .3 .02 .31 ?oak #b08a5a
   rod -.14 .23 .02 .11 .07 .11 aluminium o.9
   rod .12 .22 .02 .09 .06 .09 enamel #a8321e|2f4a5a|e8e2d2
   rod -.14 .57 .02 .12 .05 .12 porcelain #f0ece2 >-.2
   rod .13 .61 0 .05 .045 .05 porcelain #e8dcc8|7a9aa8|f4f2ea *2:0:.09 @1`},
 'kitchen.sink':{id:1001,title:'Kitchen sink',group:'Home',size:[.8,0,.62],source:'EN 1116: a sink unit of 80 cm on a depth of 60',high:1.2,joins:true,stands:[[0,.65,180,'serve']],tops:[[.24,.9,0,.12,.2]],parts:`
   box 0 .4 -.02 .398 .28 .28 painted-wood #d8d4ca
   box 0 .06 -.05 .4 .06 .25 plastic-matte #2a2a2a
   box 0 .5 .268 .195 .355 .01 painted-wood $e6e2d8 *2:.396
   box .28 .88 0 .12 .02 .31 ?oak #b08a5a
   box -.36 .88 0 .04 .02 .31 ?oak #b08a5a
   box -.08 .88 .255 .24 .02 .055 ?oak #b08a5a
   box -.08 .88 -.255 .24 .02 .055 ?oak #b08a5a
   box -.08 .72 0 .23 .006 .195 stainless-steel
   box -.08 .81 0 .235 .092 .005 stainless-steel *2:0:0:.39
   box -.08 .81 0 .005 .092 .195 stainless-steel *2:.46
   rod -.08 .727 0 .035 .003 .035 stainless-steel #6a6a6a @2
   rod -.08 1.02 -.25 .013 .12 .013 chrome
   strut -.08 1.13 -.25 -.08 1.16 -.12 .011 chrome
   strut -.08 1.16 -.12 -.08 1.1 -.06 .011 chrome
   bar 0 .77 .29 .006 .06 .006 stainless-steel *2:.28 @1
   rod .02 .737 .04 .11 .009 .11 porcelain #f0ece2|dfe6ea t12 @1
   rod -.17 .765 -.06 .036 .045 .036 porcelain #a8402c|e8dcc8|3a5a6a @1
   rod .2 .975 -.24 .03 .075 .03 plastic-gloss #d8b02a|7ac07a|e8e4da @1
   box .32 .915 -.2 .045 .015 .03 foam #e0c02a @1`},
 'kitchen.hob':{id:1002,title:'Cooker with an oven',group:'Home',size:[.6,0,.62],source:'EN 1116: a niche of 60 cm for a cooker, worktop at 90',high:1.05,joins:true,stands:[[0,.65,180,'serve']],parts:`
   box 0 .49 -.02 .298 .37 .28 ?enamel $eceae4
   box 0 .06 -.05 .3 .06 .25 plastic-matte #2a2a2a
   box 0 .885 0 .3 .015 .31 ?enamel $eceae4
   box 0 .903 0 .27 .004 .25 glass-tinted #17181a
   box 0 .45 .27 .27 .2 .012 glass-tinted #1c1e20
   bar 0 .68 .274 .009 .24 .009 stainless-steel
   log 0 .78 .28 .02 .014 .02 plastic-matte #26282a *5:.1
   rod 0 .909 0 .075 .002 .075 plastic-matte #3a3c3e *2:.27 *2:0:0:.23 @1
   rod .135 .975 -.115 .1 .062 .1 stainless-steel o.94 @1
   rod .135 .99 -.115 .094 .002 .094 wax #b8642a|d8b878 @1
   bar .135 1.02 -.115 .008 .13 .008 plastic-matte #1c1d1f @2`},
 'kitchen.hob.gas':{title:'Gas range',group:'Home',high:1.1,joins:true,stands:[[0,.65,180,'serve']],parts:`
   box 0 .5 -.01 .38 .4 .3 ?enamel $f0eee8
   box 0 .05 -.04 .37 .05 .27 plastic-matte #26282a
   box 0 1.02 -.29 .38 .1 .02 ?enamel $f0eee8
   box 0 .42 .3 .33 .2 .01 ?enamel $f0eee8
   box 0 .46 .311 .22 .1 .002 glass-tinted #1c1e20
   bar 0 .66 .306 .01 .3 .01 chrome
   log 0 .8 .3 .022 .016 .022 plastic-matte #1c1d1f *5:.13
   rod 0 .905 0 .05 .008 .05 cast-iron #1a1a1a *2:.38 *2:0:0:.27
   box 0 .922 0 .16 .005 .006 cast-iron #1a1a1a *2:.38 *2:0:0:.27 @1
   box 0 .922 0 .006 .005 .25 cast-iron #1a1a1a *2:.38 @1
   rod -.19 .97 .13 .12 .025 .12 cast-iron #1c1c1c >-.15 o.93
   strut -.19 .98 .25 -.19 1.01 .42 .01 cast-iron #1c1c1c @1
   ball .19 1.01 -.13 .1 .085 .1 enamel #c8321e|2f5a7a|e8e2d2
   strut .11 1.08 -.13 .27 1.08 -.13 .008 plastic-matte #1c1d1f @1`},
 'kitchen.hob.jp':{title:'Two burners with a fish grill',group:'Home',high:1.08,joins:true,stands:[[0,.65,180,'serve']],tops:[[0,.9,-.2,.2,.06]],parts:`
   box 0 .36 -.02 .298 .3 .28 painted-wood #d8d4ca
   box 0 .06 -.05 .3 .06 .25 plastic-matte #2a2a2a
   box 0 .36 .268 .292 .28 .01 painted-wood $e6e2d8
   box 0 .67 0 .3 .01 .31 stainless-steel
   box 0 .79 .02 .295 .1 .27 steel-painted #3a3c40
   box 0 .895 .02 .297 .006 .28 glass-tinted #26282c
   box 0 .79 .293 .14 .045 .004 stainless-steel
   log 0 .79 .3 .022 .014 .022 plastic-gloss #e4e2dc *2:.42
   rod 0 .91 .03 .085 .01 .085 cast-iron #1a1a1a o.6 *2:.3
   ball .15 .985 .03 .095 .07 .095 stainless-steel
   strut .06 .99 .03 .06 1.07 .03 .006 plastic-matte #1c1d1f @1
   bar .15 1.075 .03 .009 .06 .009 plastic-matte #1c1d1f @1`},
 'kitchen.hood':{id:1003,title:'Cooker hood',group:'Home',size:[.6,0,0],source:'EN 1116: a niche of 60 cm',high:.6,joins:true,parts:`
   hull 0 .07 0 .3 .07 .23 ?stainless-steel $c4c6c8 =plinth
   box 0 .37 -.09 .11 .24 .1 ?stainless-steel $c4c6c8
   box 0 -.004 0 .27 .004 .2 plastic-matte #5a5c5e @1
   box 0 .03 .225 .06 .008 .006 plastic-matte #1c1d1f @2`},
 'kitchen.wall':{id:1004,title:'Kitchen wall cupboard',group:'Home',size:[.6,.7,.36],source:'EN 1116: on a module of 60 cm, 35 cm deep at least',high:.7,wall:true,joins:true,parts:`
   box 0 .35 0 .299 .35 .165 painted-wood #d8d4ca
   box 0 .35 .172 .293 .345 .009 painted-wood $e6e2d8
   rod .25 .12 .19 .006 .06 .006 stainless-steel @1`},
 'kitchen.wall.open':{title:'Shelf with crockery',group:'Home',high:.5,wall:true,joins:true,parts:`
   box 0 .02 0 .3 .012 .12 ?oak #b08a5a
   box 0 .34 0 .3 .012 .12 ?oak #b08a5a
   rod -.16 .06 0 .09 .028 .09 porcelain #f4f2ea|dfe6ea
   rod .13 .078 .01 .036 .045 .036 porcelain #a8402c|e8dcc8|3a5a6a|e0b03a *3:.1 &.006
   rod -.2 .42 0 .045 .068 .045 glass-clear #dce4e0 @1
   rod -.2 .395 0 .041 .04 .041 bread #c98a4a|e8d8b0|6a3a1c @1
   rod -.08 .42 0 .045 .068 .045 glass-clear #dce4e0 @1
   rod -.08 .4 0 .041 .045 .041 bread #b8a070|7a4a2a|e8dcc0 @1
   box .13 .43 0 .05 .078 .03 cardboard #c8321e|2a5a8a|e0b03a|5a8a4a *2:.11 &.006`},
 'kitchen.fridge':{id:1005,title:'Fridge freezer',group:'Home',size:[.6,[1.75,2.05],.65],source:'EN 1116: a niche of 60 cm. 185 cm is a usual height',high:1.95,stands:[[0,.75,180,'look']],parts:`
   box 0 .94 -.02 .298 .91 .3 ?enamel $eceae6
   box 0 .35 .295 .296 .31 .015 ?enamel $eceae6
   box 0 1.26 .295 .296 .585 .015 ?enamel $eceae6
   rod -.26 .95 .325 .009 .17 .009 stainless-steel
   rod -.26 .52 .325 .009 .1 .009 stainless-steel
   box .04 1.45 .3115 .055 .075 .0008 paper #f8f4e0|f0d84a|e8a0a0 r0 @1
   box .16 1.3 .3115 .04 .05 .0008 paper #f4f2ea|9ac0d8 @1
   box -.06 1.27 .3115 .07 .05 .0008 paper #e8dcc0|7a9a6a|d8825a @1
   ball .04 1.52 .313 .011 .011 .004 plastic-gloss #c8281e|2a6ab0 @2
   rod .1 1.9 -.05 .12 .05 .12 rattan #b08a5a >-.2 @1 %.6
   box -.12 1.9 -.06 .07 .05 .1 cardboard #d8a03a|3a6a9a|c84a3a @1 %.6
   box 0 .02 0 .27 .02 .25 plastic-matte #26282a`},
 'kitchen.fridge.us':{title:'Large refrigerator',group:'Home',high:1.75,stands:[[0,.85,180,'look']],parts:`
   box 0 .88 -.04 .45 .86 .34 ?stainless-steel $c8cacc
   box 0 1.22 .315 .224 .52 .018 ?stainless-steel $c8cacc *2:.452
   box 0 .37 .315 .45 .3 .018 ?stainless-steel $c8cacc
   rod 0 1.2 .35 .011 .32 .011 stainless-steel *2:.08
   bar 0 .6 .35 .011 .3 .011 stainless-steel
   box -.24 1.36 .3345 .07 .09 .0008 paper #f8f4e0|e8c8c0|c0d8e0 @1
   box -.1 1.24 .3345 .045 .06 .0008 paper #f4e27a|f0f0ea @1
   box -.3 1.14 .3345 .05 .04 .0008 paper #7a9a6a|d8825a|3a6a9a @1
   box .3 1.44 .3345 .06 .08 .0008 paper #e8dcc0|f4f2ea @1
   box 0 .01 0 .42 .01 .3 plastic-matte #26282a`},
 'kitchen.fridge.small':{title:'Small fridge with a microwave on it',group:'Home',high:1.2,stands:[[0,.7,180,'look']],parts:`
   box 0 .45 -.01 .24 .435 .25 ?enamel $e8e6e0
   box 0 .45 .25 .238 .43 .015 ?enamel $e8e6e0
   rod -.2 .6 .275 .007 .09 .007 stainless-steel
   box 0 1.03 -.01 .23 .135 .18 plastic-gloss #26282a|e6e4de
   box -.05 1.03 .172 .155 .105 .003 glass-tinted #17181a
   box .17 1.08 .1725 .04 .02 .002 glass-tinted #3a7a5a @1
   box 0 .01 0 .22 .01 .22 plastic-matte #26282a
   box .06 1.2 -.02 .1 .035 .08 cardboard #d8a03a|3a6a9a|c84a3a @1 %.7`},
 'dishes.rack':{id:1006,title:'Dish rack with the washing up',group:'Home',size:[0,0,0],source:'',high:.25,parts:`
   box 0 .012 0 .2 .006 .15 plastic-matte #e4e2dc
   bar 0 .06 0 .004 .19 .004 stainless-steel *2:0:0:.26
   log 0 .06 0 .004 .13 .004 stainless-steel *2:.38
   bar -.09 .13 -.01 .11 .005 .11 porcelain #f4f2ea|dfe6ea|e8d8c0 *5:.034 %.85
   rod .08 .06 -.02 .036 .045 .036 porcelain #a8402c|e8dcc8|3a5a6a|e0b03a *2:0:0:.1 >.1
   rod .17 .08 .03 .03 .055 .03 glass-clear #dfe8e6
   rod .15 .055 .1 .035 .04 .035 plastic-matte #c8ccd0
   strut .16 .05 .1 .18 .22 .12 .004 stainless-steel
   strut .13 .05 .1 .11 .2 .11 .004 stainless-steel @1
   strut .15 .05 .1 .14 .24 .09 .005 pine #b98a5a @1`},
 'dishes.pile':{id:1007,title:'Dirty dishes',group:'Home',size:[0,0,0],source:'',high:.17,parts:`
   rod 0 .008 0 .13 .008 .13 porcelain #f0ece2|dfe6ea >-.2
   rod .005 .025 .004 .125 .008 .125 porcelain #f0ece2|c8d4da >-.2 t2
   rod -.006 .042 0 .12 .008 .12 porcelain #e8dcc8|f0ece2 >-.2 t-2
   rod 0 .078 0 .075 .028 .075 porcelain #7a9aa8|e8dcc8 >-.35 o.9
   rod .015 .105 .01 .07 .026 .07 porcelain #f0ece2|a8402c >-.35 t6 o.9
   strut -.03 .1 0 .09 .165 .03 .004 stainless-steel
   strut .02 .1 -.02 -.07 .15 -.06 .004 stainless-steel @1
   box .05 .052 -.03 .03 .003 .02 bread #a8522a|7a8f3a @2`},
 'kitchen.things':{title:'Kettle, board and jars',group:'Home',high:.27,parts:`
   rod -.14 .09 0 .075 .085 .075 ?stainless-steel $c8cacc >.2
   strut -.08 .12 0 -.04 .15 0 .01 plastic-matte #1c1d1f
   strut -.2 .06 0 -.24 .16 0 .01 plastic-matte #1c1d1f
   box .08 .13 -.09 .12 .13 .01 pine #c9a06a t-8
   rod .04 .06 .02 .035 .06 .035 glass-clear #dce4e0
   rod .04 .05 .02 .031 .045 .031 bread #b8a070|7a4a2a|e8dcc0 @1
   rod .14 .055 .03 .032 .055 .032 porcelain #3a5a6a|a8402c|e8dcc8
   strut .14 .08 .03 .17 .25 .04 .005 pine #b98a5a @1
   strut .14 .08 .03 .12 .24 .02 .005 pine #8a5a34 @1`},
 'toaster':{title:'Toaster and bread',group:'Home',high:.2,parts:`
   hull -.09 .09 0 .13 .09 .08 ?stainless-steel $c8cacc =pillow
   box -.09 .182 0 .1 .003 .012 plastic-matte #1c1d1f *2:0:0:.05
   hull .14 .055 .01 .07 .055 .1 bread #b8743a|e0b070 =pillow
   ball .1 .008 .12 .012 .005 .01 bread #a8642a *4:.03:0:.01 &.02 @2`},
 'coffee.maker':{title:'Coffee maker',group:'Home',high:.33,parts:`
   box 0 .015 0 .09 .015 .12 ?plastic-matte $1c1d1f
   box 0 .17 -.08 .09 .15 .04 ?plastic-matte $1c1d1f
   box 0 .29 0 .09 .035 .12 ?plastic-matte $1c1d1f
   rod 0 .1 .03 .06 .065 .06 glass-clear #dce4e0 >.2
   rod 0 .075 .03 .056 .035 .056 leather-brown #1c0f08`},
 'rice.cooker':{title:'Rice cooker',group:'Home',high:.23,parts:`
   ball 0 .11 0 .13 .11 .15 plastic-gloss #f0eee8|2a2c2e
   box 0 .05 0 .11 .05 .12 plastic-gloss #f0eee8|2a2c2e
   box 0 .14 .13 .04 .018 .012 glass-tinted #5a8a6a t-30
   bar 0 .21 -.02 .012 .07 .012 plastic-matte #3a3c3e`},
 microwave:{title:'Microwave',group:'Home',high:.28,parts:`
   box 0 .14 0 .24 .135 .17 ?plastic-gloss $e6e4de
   box -.05 .14 .171 .165 .105 .003 glass-tinted #17181a
   box .18 .19 .1715 .04 .018 .002 glass-tinted #3a7a5a
   box .18 .1 .1715 .008 .008 .002 plastic-matte #5a5c5e *3:.026 *3:0:.028 @2`},
 'fruit.bowl':{title:'Fruit bowl',group:'Food',high:.14,parts:`
   rod 0 .035 0 .13 .035 .13 porcelain $e8e2d2 >-.4 o.94
   ball -.04 .075 .01 .038 .037 .038 wax #c8341e|d8a02a|7a9a2a
   ball .045 .075 .03 .038 .037 .038 wax #e08a1e|c8341e
   ball .01 .078 -.05 .038 .036 .038 wax #e08a1e|7a9a2a
   ball .02 .115 .005 .036 .035 .036 wax #c8341e|e08a1e
   limb-u -.05 .115 -.03 .016 .07 .016 wax #e4c02a r30 @1`},
 breakfast:{title:'Breakfast that nobody has cleared',group:'Table',high:.21,parts:`
   rod -.16 .006 .06 .09 .006 .09 porcelain #f4f2ea|c8d8e0 >-.2
   ball -.18 .018 .07 .035 .01 .025 bread #c98a4a
   ball -.13 .013 .03 .008 .004 .008 bread #c98a4a *4:.02 &.03 @2
   rod .04 .035 .04 .038 .035 .038 porcelain #3a5a6a|a8402c|e8dcc8|e0b03a o.88
   rod .04 .055 .04 .033 .002 .033 leather-brown #2a150c @1
   rod .16 .04 -.08 .04 .04 .04 glass-clear #dce4e0
   rod .16 .035 -.08 .035 .032 .035 wax #7a1f24|c8621e
   box -.02 .1 -.12 .038 .1 .038 cardboard #f0f2f4|3a7ab0|e4d8b0
   box .2 .003 .1 .1 .002 .07 paper #e4e0d4 r20
   box .02 .003 .14 .07 .002 .009 stainless-steel r-15 @1`},
 // The bath.
 bathtub:{id:1010,title:'Bathtub',group:'Home',size:[1.7,0,[.7,.8]],source:'DIN 18022: a tub of 170 x 75 cm',high:.72,joins:false,stands:[[0,.7,180,'look']],parts:`
   box 0 .28 .335 .85 .28 .02 ?enamel $f4f3ee
   box 0 .28 -.335 .85 .28 .02 ?enamel $f4f3ee
   box .83 .28 0 .02 .28 .32 ?enamel $f4f3ee
   box -.83 .28 0 .02 .28 .32 ?enamel $f4f3ee
   box 0 .13 0 .82 .02 .34 enamel #f6f5f0
   box 0 .565 .335 .85 .012 .04 enamel #f6f5f0
   box 0 .565 -.335 .85 .012 .04 enamel #f6f5f0
   box .79 .565 0 .06 .012 .34 enamel #f6f5f0
   box -.79 .565 0 .06 .012 .34 enamel #f6f5f0
   log -.79 .7 0 .02 .06 .02 chrome
   strut -.79 .7 .05 -.66 .68 .05 .012 chrome
   rod .66 .62 -.33 .025 .045 .025 plastic-gloss #3a8a6a|e8e4da|d86a8a|e0b03a *4:.075 ^.4
   box .1 .57 .36 .2 .012 .06 cotton #f0ece2|8ab0c0|d8a0a0 @1
   box .1 .42 .379 .2 .15 .005 cotton #f0ece2|8ab0c0|d8a0a0`},
 'bathtub.jp':{title:'Deep tub and a place to wash',group:'Home',high:1.7,stands:[[-.35,.75,180,'look']],parts:`
   box .35 .3 .36 .42 .3 .03 ?plastic-gloss $e8e4da
   box .35 .3 -.36 .42 .3 .03 ?plastic-gloss $e8e4da
   box .75 .3 0 .03 .3 .34 ?plastic-gloss $e8e4da
   box -.05 .3 0 .03 .3 .34 ?plastic-gloss $e8e4da
   box .35 .4 0 .39 .008 .34 ice #a8d0d0
   box .52 .605 0 .2 .008 .37 plastic-matte #dfe4e6
   box -.42 .02 0 .36 .02 .38 plastic-matte #cfd2d2
   rod -.45 .16 .05 .15 .14 .15 plastic-gloss #7ab0d0|e8a0b0|f0eee8 >.1
   rod -.7 1.2 -.36 .011 .5 .011 chrome
   log -.7 1.65 -.29 .045 .03 .045 chrome
   box -.42 1.3 -.385 .2 .32 .006 mirror
   box -.4 .8 -.33 .3 .012 .05 plastic-gloss #e8e4da
   rod -.4 .89 -.33 .03 .08 .03 plastic-gloss #3a8a6a|e8e4da|d86a8a|e0b03a *3:.1`},
 shower:{id:1011,title:'Shower',group:'Home',size:[.9,[1.9,2.2],.9],source:'EN 14527: a shower tray of 90 x 90 cm',high:2.05,stands:[[0,.8,180,'look']],parts:`
   box 0 .03 0 .45 .03 .45 enamel #f4f3ee
   box 0 .062 0 .4 .002 .4 enamel #e6e6e0 @1
   pane -.22 1.02 .44 .22 .95 .004 -
   pane .44 1.02 0 .004 .95 .44 -
   rod .445 1.02 .445 .01 .98 .01 chrome
   rod 0 1.02 .445 .008 .98 .008 chrome
   bar 0 2 .445 .01 .45 .01 chrome
   rod -.2 1.5 -.43 .01 .42 .01 chrome
   rod -.2 1.9 -.33 .075 .01 .075 chrome
   strut -.2 1.92 -.43 -.2 1.92 -.33 .009 chrome
   box -.2 1.06 -.42 .11 .025 .02 chrome
   rod .22 1.1 -.41 .028 .08 .028 plastic-gloss #3a8a6a|e8e4da|d86a8a|e0b03a *3:.075 ^.3
   box .2 1.02 -.41 .16 .008 .05 chrome @1`},
 'basin.bath':{id:1012,title:'Basin with a mirror',group:'Home',size:[.6,0,[.5,.6]],source:'DIN 18022: a basin of 60 x 55 cm, its rim at 85 cm',high:1.85,stands:[[0,.62,180,'look']],tops:[[.2,.852,-.17,.08,.06]],parts:`
   box 0 .84 .235 .3 .035 .04 porcelain #f6f5f0
   box 0 .84 -.2 .3 .035 .075 porcelain #f6f5f0
   box 0 .84 .02 .03 .035 .18 porcelain #f6f5f0 *2:.54
   box 0 .765 .02 .25 .01 .18 porcelain #f2f1ea
   box 0 .52 -.02 .27 .24 .22 ?painted-wood $e8e4da
   box 0 .52 .206 .13 .22 .008 ?painted-wood $e8e4da *2:.27
   box 0 .15 -.05 .24 .15 .17 painted-wood #d8d4ca @1
   rod 0 .9 -.18 .014 .05 .014 chrome
   strut 0 .94 -.18 0 .93 -.06 .011 chrome
   box 0 1.45 -.265 .28 .38 .01 mirror
   box 0 1.86 -.23 .2 .015 .03 chrome
   tube 0 1.842 -.22 .18 .004 .015 -
   rod -.21 .92 -.18 .032 .045 .032 glass-clear #cfe0dc @1
   strut -.21 .9 -.18 -.19 1.03 -.17 .005 plastic-gloss #3a7ab0|c84a3a @1
   strut -.21 .9 -.18 -.23 1.03 -.19 .005 plastic-gloss #e0b03a|3a8a5a|e07a9a @1
   rod .2 .91 -.18 .026 .055 .026 plastic-gloss #e8dcc8|7ac0a0|d8a0b0 @1
   box .12 .883 .235 .035 .01 .022 wax #e8d8c0|c0d8c8 @2`},
 'basin.small':{title:'Hand basin',group:'Home',high:1.6,stands:[[0,.55,180,'look']],parts:`
   box 0 .82 .125 .2 .04 .025 porcelain #f6f5f0
   box 0 .82 -.1 .2 .04 .05 porcelain #f6f5f0
   box 0 .82 .02 .02 .04 .09 porcelain #f6f5f0 *2:.36
   box 0 .765 .02 .17 .01 .09 porcelain #f2f1ea
   rod 0 .55 -.08 .02 .21 .02 chrome
   rod 0 .89 -.09 .012 .04 .012 chrome
   strut 0 .92 -.09 0 .91 -.02 .009 chrome
   box 0 1.35 -.143 .17 .24 .006 mirror
   rod .14 .9 -.1 .025 .05 .025 plastic-gloss #e8dcc8|7ac0a0|d8a0b0 @1`},
 toilet:{id:1013,title:'Toilet',group:'Home',size:[[.36,.4],0,[.65,.7]],source:'DIN 18022: 40 cm wide, 60 to 75 deep, seat at 40',high:.82,seats:[[0,.42,.08,0]],parts:`
   hull 0 .19 .05 .13 .19 .24 porcelain #f6f5f0 =plinth t0
   ball 0 .3 .12 .185 .12 .22 porcelain #f6f5f0
   box 0 .33 -.12 .17 .07 .1 porcelain #f6f5f0
   ball 0 .41 .11 .185 .022 .225 ?plastic-gloss $f2f0ea
   box 0 .41 -.09 .16 .02 .06 ?plastic-gloss $f2f0ea
   hull 0 .6 -.25 .19 .2 .085 porcelain #f6f5f0 =pillow
   box 0 .79 -.25 .19 .018 .09 porcelain #f6f5f0
   rod 0 .815 -.25 .02 .006 .02 chrome @1`},
 'toilet.high':{title:'Toilet with a high cistern',group:'Home',high:2.15,seats:[[0,.42,.08,0]],parts:`
   hull 0 .19 .05 .13 .19 .22 porcelain #f6f5f0 =plinth
   ball 0 .3 .1 .185 .12 .22 porcelain #f6f5f0
   box 0 .33 -.12 .16 .07 .1 porcelain #f6f5f0
   ball 0 .41 .1 .185 .024 .22 walnut #5a3018
   box 0 1.98 -.23 .23 .15 .1 ?cast-iron $e8e4da
   rod 0 1.1 -.27 .018 .73 .018 chrome
   strut .2 1.95 -.18 .2 1.25 -.16 .003 brass
   ball .2 1.22 -.16 .016 .03 .016 porcelain #f6f5f0`},
 'paper.holder':{title:'Toilet paper',group:'Home',high:.12,wall:true,parts:`
   box 0 .1 .005 .06 .012 .005 chrome
   bar 0 .05 .06 .052 .05 .052 paper #f8f7f2 o.3
   strut .062 .1 .01 .062 .05 .06 .004 chrome
   box 0 -.02 .11 .049 .05 .0006 paper #f8f7f2`},
 'paper.stack':{title:'Spare paper and a brush',group:'Home',high:.4,parts:`
   rod -.05 .05 0 .053 .05 .053 paper #f8f7f2 o.35
   rod -.05 .152 .004 .053 .05 .053 paper #f8f7f2 o.35 %.7
   rod .08 .07 0 .045 .07 .045 plastic-gloss $f0eee8
   rod .08 .25 0 .008 .14 .008 plastic-gloss $f0eee8`},
 'towel.rail':{id:1014,title:'Heated towel rail',group:'Home',size:[0,0,0],source:'',high:1.2,wall:true,parts:`
   rod 0 .6 .05 .013 .6 .013 ?chrome $d8dadc *2:.48
   bar 0 .6 .05 .009 .24 .009 ?chrome $d8dadc *10:0:.12
   box -.04 .87 .075 .17 .2 .008 cotton $c86a4a|5a8aa0|e8e2d2|d8b04a
   box .06 .3 .075 .15 .17 .008 cotton #f0ece2|5a7a6a|c8a0a0 %.8`},
 'towel.hook':{title:'Towels on hooks',group:'Home',high:.9,wall:true,parts:`
   box 0 .84 .01 .25 .03 .01 ?pine #c9a06a
   hull -.13 .45 .045 .1 .4 .035 cotton #c86a4a|5a8aa0|e8e2d2|d8b04a =pillow
   hull .13 .5 .045 .09 .35 .035 cotton #3a5a6a|e0c0b0|f0ece2 =pillow`},
 'laundry.heap':{id:1015,title:'Heap of clothes',group:'Home',size:[0,0,0],source:'',high:.17,parts:`
   ball -.08 .055 .02 .24 .07 .17 cotton #3a4a6a|8a8272|e8e2d6
   ball .12 .07 -.05 .17 .07 .15 cotton #a8402c|e8e2d6|3a5a4a
   ball 0 .12 .02 .14 .055 .12 cotton #e8e2d6|c8a04a|5a7a9a
   box .18 .012 .16 .1 .008 .06 denim #3a4f74 r30
   box -.24 .012 .12 .035 .012 .09 cotton #f0eee8|1c1d1f r-40 @1
   ball -.18 .09 -.08 .1 .04 .09 denim #3a4f74|2a3040`},
 // To sleep.
 'bed.single':{id:1020,title:'Single bed',group:'Beds',size:[.94,0,2.06],source:'EN 1334: a mattress of 90 x 200 cm',high:.85,seats:[[.45,.5,.3,90]],parts:`
   box 0 .42 -1.015 .47 .42 .015 ?pine #c9a06a
   box 0 .24 1.015 .47 .14 .015 ?pine #c9a06a
   box 0 .24 0 .012 .08 1 ?pine #c9a06a *2:.916
   box 0 .08 0 .03 .08 .03 ?pine #c9a06a *2:.85 *2:0:0:1.9
   box 0 .36 0 .45 .09 .998 cotton #efece4
   box .01 .47 .3 .47 .035 .69 cotton $6a8aa8
   box 0 .465 -.44 .455 .03 .1 cotton #f6f4ee
   hull 0 .52 -.75 .31 .07 .2 cotton #f6f4ee =pillow t-8`},
 'bed.single.unmade':{title:'Bed that nobody has made',group:'Beds',high:.85,seats:[[.45,.57,.5,90]],parts:`
   box 0 .42 -1.015 .47 .42 .015 ?pine #c9a06a
   box 0 .24 1.015 .47 .14 .015 ?pine #c9a06a
   box 0 .24 0 .012 .08 1 ?pine #c9a06a *2:.916
   box 0 .08 0 .03 .08 .03 ?pine #c9a06a *2:.85 *2:0:0:1.9
   box 0 .36 0 .45 .09 .998 cotton #efece4
   hull .08 .5 .5 .4 .07 .46 cotton $6a8aa8 =pillow r8
   hull -.12 .54 .28 .3 .085 .3 cotton $6a8aa8 =pillow r-25
   hull .2 .54 -.05 .22 .07 .26 cotton $6a8aa8 =pillow r35
   ball -.2 .5 .75 .22 .06 .2 cotton $6a8aa8
   hull -.06 .52 -.72 .31 .075 .2 cotton #f6f4ee =pillow r14 t-10
   ball .3 .46 .92 .12 .04 .1 cotton #3a3c44|a8402c @1`},
 'bed.queen':{id:1021,title:'Bed of 140 cm',group:'Beds',size:[1.44,0,2.08],source:'EN 1334: a mattress of 140 x 200 cm',high:1,seats:[[.7,.5,.3,90]],parts:`
   box 0 .5 -1.02 .72 .5 .02 ?velvet #4a5a6a
   box 0 .2 0 .71 .1 1.01 ?velvet #4a5a6a
   box 0 .05 0 .02 .05 .02 walnut #2a1a12 *2:1.3 *2:0:0:1.8
   box 0 .38 0 .7 .09 1 cotton #efece4
   box .01 .49 .28 .735 .035 .72 linen $dfe3e2
   box 0 .4 .28 .01 .09 .7 linen $dfe3e2 *2:1.45
   box 0 .505 -.43 .73 .02 .1 cotton #f6f4ee
   hull -.34 .56 -.76 .31 .075 .2 cotton #f6f4ee =pillow t-10
   hull .34 .56 -.76 .31 .075 .2 cotton #f6f4ee =pillow t-10
   hull .05 .63 -.6 .21 .06 .15 ?wool-carpet $c98a4a =pillow t-25 @1`},
 'bed.double.unmade':{title:'Double bed, slept in',group:'Beds',high:.95,seats:[[.8,.61,.4,90]],parts:`
   box 0 .48 -1.02 .82 .48 .02 ?oak
   box 0 .2 0 .8 .09 1.01 ?oak
   box 0 .055 0 .03 .055 .03 ?oak *2:1.5 *2:0:0:1.8
   box 0 .37 0 .8 .09 1 cotton #efece4
   hull -.32 .51 .35 .46 .08 .55 linen $dfe3e2 =pillow r6
   hull .4 .52 .55 .4 .09 .4 linen $dfe3e2 =pillow r-18
   hull .3 .54 .05 .36 .08 .24 linen $dfe3e2 =pillow r24
   ball -.1 .52 .8 .42 .07 .18 linen $dfe3e2
   box .82 .36 .5 .012 .14 .34 linen $dfe3e2
   hull -.4 .54 -.72 .33 .08 .2 cotton #f6f4ee =pillow r-10 t-14
   hull .36 .53 -.76 .33 .075 .2 cotton #f6f4ee =pillow r16
   box .5 .505 -.35 .09 .012 .13 paper #f0ece0|3a6a8a|c84a3a r25 @1`},
 bunk:{id:1022,title:'Bunk bed',group:'Beds',size:[0,[1.5,1.75],2.06],source:'EN 747: a rail 16 cm above the mattress at least. EN 1334: 90 x 200 cm',high:1.65,seats:[[.4,.45,.2,90]],parts:`
   box 0 .82 0 .03 .82 .03 ?pine $d8b078 *2:.93 *2:0:0:2
   box 0 .26 0 .012 .06 1 ?pine $d8b078 *2:.93
   box 0 1.16 0 .012 .06 1 ?pine $d8b078 *2:.93
   box 0 .34 0 .45 .06 .98 cotton #efece4
   box 0 1.24 0 .45 .06 .98 cotton #efece4
   box 0 1.2 0 .45 .012 .98 ?pine $d8b078
   box .465 1.52 .2 .012 .04 .8 ?pine $d8b078
   box -.465 1.52 0 .012 .04 1 ?pine $d8b078
   box 0 1.52 0 .46 .04 .012 ?pine $d8b078 *2:0:0:2
   box .01 .42 .3 .46 .03 .68 cotton #c84a3a|3a7ab0|e0b03a|6aa06a
   box .01 1.32 .3 .44 .03 .68 cotton #3a7ab0|e0b03a|6aa06a|c86a9a
   hull 0 .45 -.75 .28 .06 .18 cotton #f6f4ee =pillow
   hull 0 1.35 -.75 .28 .06 .18 cotton #f6f4ee =pillow
   strut .5 0 .62 .5 1.56 .62 .016 ?pine $d8b078
   strut .5 0 .96 .5 1.56 .96 .016 ?pine $d8b078
   log .5 .75 .79 .015 .16 .015 ?pine $d8b078 *5:0:.26
   ball -.25 .53 -.4 .08 .09 .07 wool-carpet #a8743a|8a8a8a @1`},
 cot:{id:1023,title:'Cot',group:'Beds',size:[.66,0,1.26],source:'EN 716: bars 45 to 65 mm apart. A mattress of 60 x 120 cm',high:.95,parts:`
   box 0 .46 0 .02 .46 .02 ?painted-wood $f0eee8 *2:.62 *2:0:0:1.22
   log 0 .9 0 .014 .61 .014 ?painted-wood $f0eee8 *2:.62
   log 0 .3 0 .014 .61 .014 ?painted-wood $f0eee8 *2:.62
   bar 0 .9 0 .014 .31 .014 ?painted-wood $f0eee8 *2:0:0:1.22
   bar 0 .3 0 .014 .31 .014 ?painted-wood $f0eee8 *2:0:0:1.22
   rod 0 .6 0 .007 .3 .007 ?painted-wood $f0eee8 *2:.62 *8:0:0:.14
   box 0 .37 0 .3 .05 .6 cotton #f4f2ea
   box 0 .435 .22 .29 .018 .36 cotton #a8c8d8|e8c0c8|e8d8a0
   ball .1 .48 -.38 .07 .08 .07 wool-carpet #b8844a|8a8a92 @1`},
 nightstand:{id:1024,title:'Bedside table',group:'Tables',size:[0,0,0],source:'',high:.52,tops:[[0,.52,0,.19,.16]],parts:`
   box 0 .505 0 .22 .015 .19 ?oak $a8784a
   box 0 .35 0 .21 .14 .18 ?oak $a8784a
   box 0 .4 .182 .195 .06 .006 ?oak $a8784a ~.6
   ball 0 .4 .195 .012 .012 .012 brass @1
   box 0 .1 0 .015 .1 .015 ?oak $a8784a *2:.38 *2:0:0:.32`},
 'lamp.bedside':{id:1025,title:'Bedside lamp',group:'Lamps',size:[0,0,0],source:'',high:.36,light:[0,.27,0,.05,350,2600],parts:`
   rod 0 .012 0 .06 .012 .06 ?porcelain $e8e2d2
   ball 0 .09 0 .05 .07 .05 ?porcelain $e8e2d2
   rod 0 .28 0 .1 .075 .1 linen $f0e4c8 >.3 o.96
   glow 0 .26 0 .032 .04 .032 -`},
 'night.things':{title:'Book, glass and telephone',group:'Home',high:.1,parts:`
   box -.05 .014 0 .055 .014 .09 paper #c84a3a|3a5a7a|e0c04a|e8e2d2 r12
   box -.045 .04 .005 .053 .011 .088 paper #5a7a5a|e8dcc0|2a2c34 r-6
   rod .08 .05 -.05 .032 .05 .032 glass-clear #dce8e8 o.9
   box .08 .005 .07 .036 .004 .075 glass-tinted #15171a r-20
   strut .08 .005 .15 .14 .005 .17 .002 plastic-matte #f0f0ee @2`},
 wardrobe:{id:1026,title:'Wardrobe',group:'Home',size:[1,[1.9,2.36],.6],source:'Neufert: 60 cm deep for clothes on a hanger',high:2.28,joins:true,stands:[[0,.75,180,'look']],parts:`
   box 0 1.05 -.01 .5 1.05 .285 ?oak $b8905a
   box 0 1.09 .282 .247 .98 .01 ?oak $b8905a *2:.498
   rod 0 1.05 .3 .007 .1 .007 stainless-steel *2:.07 @1
   box 0 .05 .283 .5 .05 .008 ?oak $b8905a ~.3 @1
   box -.2 2.19 -.02 .2 .09 .2 cardboard #b8906a|8a9aa8 %.5
   box .24 2.17 0 .18 .07 .22 leather-brown #6a3a22|2a3a4a %.4`},
 'wardrobe.old':{title:'Old wardrobe with a mirror',group:'Home',high:2.36,stands:[[0,.75,180,'look']],parts:`
   box 0 1.07 -.01 .6 .95 .27 ?walnut $6a4226
   box 0 2.06 0 .65 .045 .31 ?walnut $6a4226
   hull 0 2.17 .02 .4 .075 .24 ?walnut $6a4226 =plinth
   box 0 .14 0 .63 .09 .3 ?walnut $6a4226
   box 0 1.12 .265 .19 .82 .012 ?walnut $6a4226 *2:.8
   box 0 1.12 .268 .19 .82 .008 mirror
   ball 0 .03 0 .045 .035 .045 ?walnut $6a4226 *2:1.1 *2:0:0:.46
   ball 0 1.05 .285 .014 .014 .014 brass *2:.32 @1
   box -.3 2.29 -.05 .24 .07 .15 leather-brown #5a3320|3a3a34 %.6`},
 'clothes.open':{title:'Clothes rail with shelves',group:'Home',high:1.75,parts:`
   rod 0 .87 0 .013 .87 .013 ?steel-painted $1c1d1f *2:1 *2:0:0:.36
   bar 0 1.7 0 .013 .5 .013 ?steel-painted $1c1d1f
   box 0 .16 0 .49 .009 .17 pine #d8b888 *2:0:.18
   hull 0 1.27 0 .016 .38 .2 cotton #e8e2d6|3a4a6a|8a2f2a|1c1d1f|c8a878|5a7a6a|b8b0a0 *14:.062 ^-.4 &.006 =pillow
   rod 0 .13 .03 .05 .05 .1 leather-brown #1c1d1f|7a4a2a|e4e0d6 *3:.28
   box 0 .32 0 .13 .06 .13 cotton #3a4f74|e8e2d6|7a7a72 *3:.31 ^.4`},
 // The living room.
 'tv.bench':{id:1030,title:'Television on its bench',group:'Home',size:[0,0,0],source:'',high:1.2,tops:[[-.62,.45,.02,.14,.12]],stands:[[0,1.8,180,'look']],parts:`
   box 0 .26 0 .8 .19 .2 ?oak $c8a878
   box 0 .26 .202 .262 .17 .004 painted-wood $f0eee8 *3:.53
   box 0 .035 0 .7 .035 .15 plastic-matte #26282a
   box 0 .465 -.02 .2 .01 .1 plastic-matte #17181a
   box 0 .84 -.03 .555 .325 .02 plastic-gloss #101214
   box 0 .84 -.0095 .54 .31 .0006 glass-tinted #14181c
   box .1 .5 -.17 .02 .03 .01 rubber #17181a @2
   strut .2 .5 -.17 .5 .03 -.17 .004 rubber #17181a @2
   box .62 .48 .03 .1 .025 .08 plastic-gloss #1c1d1f
   box .33 .458 .1 .024 .009 .08 plastic-matte #1c1d1f r20 @1`},
 'tv.old':{title:'Old television on a trolley',group:'Home',high:1.05,stands:[[0,1.6,180,'look']],parts:`
   box 0 .34 0 .32 .012 .22 ?walnut $5a3a24 *2:0:.32
   rod 0 .25 0 .011 .25 .011 brass *2:.56 *2:0:0:.36
   box 0 .76 -.02 .3 .24 .19 plastic-matte #2a2826
   hull 0 .76 -.24 .2 .17 .08 plastic-matte #2a2826 =pillow
   hull -.04 .77 .172 .225 .185 .012 glass-tinted #3a4642 =pillow
   log .25 .87 .175 .018 .01 .018 chrome *2:0:-.08 @1
   box 0 1.012 0 .13 .012 .1 linen #e8e2d2 @1
   box 0 .23 0 .18 .03 .13 plastic-gloss #26282a`},
 sideboard:{id:1031,title:'Sideboard',group:'Home',size:[0,0,0],source:'',high:.75,tops:[[0,.75,0,.72,.16]],parts:`
   box 0 .45 0 .8 .29 .21 ?walnut $7a4e2c
   box 0 .45 .212 .262 .26 .004 ?walnut $7a4e2c ~.7 *3:.53
   box 0 .745 0 .81 .01 .22 ?walnut $7a4e2c
   strut -.68 .17 .14 -.72 0 .17 .016 ?walnut $7a4e2c |
   strut -.68 .17 -.14 -.72 0 -.17 .016 ?walnut $7a4e2c |
   ball .2 .47 .216 .012 .012 .01 brass *3:.53 @1`},
 'sideboard.old':{title:'Buffet with crockery',group:'Home',high:2,tops:[[0,.92,.12,.5,.08]],parts:`
   box 0 .44 0 .62 .44 .24 ?walnut $6a4226
   box 0 .905 0 .65 .015 .26 ?walnut $6a4226
   box 0 .42 .243 .28 .33 .006 ?walnut $6a4226 ~.7 *2:.6
   box 0 1.48 -.22 .6 .5 .01 ?walnut $6a4226
   box 0 1.45 -.1 .015 .53 .12 ?walnut $6a4226 *2:1.19
   box 0 1.53 -.1 .59 .01 .11 ?walnut $6a4226 *2:0:.32
   box 0 1.99 -.09 .64 .03 .16 ?walnut $6a4226
   log 0 1.48 -.16 .1 .006 .1 porcelain #f0ece2|3a5a8a|dfe6ea *5:.22 t-8
   log 0 1.8 -.16 .1 .006 .1 porcelain #f0ece2|3a5a8a|dfe6ea *5:.22 t-8
   rod 0 .965 -.12 .04 .045 .04 porcelain #f0ece2|c8a04a *5:.2 @1`},
 'sofa.soft':{id:1032,title:'Sofa with cushions',group:'Seats',size:[0,0,0],source:'',high:.82,seats:[[-.55,.465,.08,0],[.0,.465,.08,0],[.55,.465,.08,0]],parts:`
   box 0 .2 0 1 .12 .42 ?linen $8a9298
   box 0 .04 0 .025 .04 .025 oak #8a6238 *2:1.8 *2:0:0:.7
   hull -.41 .38 .07 .41 .085 .37 ?linen $8a9298 =pillow
   hull .41 .38 .07 .41 .085 .37 ?linen $8a9298 =pillow
   hull -.41 .62 -.29 .41 .22 .12 ?linen $8a9298 =pillow t-10
   hull .41 .62 -.29 .41 .22 .12 ?linen $8a9298 =pillow t-10
   hull -.92 .4 0 .1 .22 .43 ?linen $8a9298 =pillow
   hull .92 .4 0 .1 .22 .43 ?linen $8a9298 =pillow
   hull -.66 .56 -.1 .2 .19 .06 cotton #c98a3a|a8402c|e8dcc0|3a5a6a =pillow t-22 r14
   hull .62 .56 -.1 .19 .18 .06 wool-carpet #5a7a6a|d8a0a0|e8e2d2|2a3a5a =pillow t-22 r-18
   box .3 .475 .2 .2 .012 .24 wool-carpet #c8b89a|8a3a2a|5a6a7a r8 %.6
   box .3 .33 .44 .19 .13 .01 wool-carpet #c8b89a|8a3a2a|5a6a7a r8 %.6 @1`},
 'sofa.two':{title:'Small sofa',group:'Seats',high:.8,seats:[[-.33,.43,.06,0],[.33,.43,.06,0]],parts:`
   box 0 .22 0 .7 .1 .37 ?velvet $3f5a4a
   rod 0 .06 0 .016 .06 .016 brass *2:1.2 *2:0:0:.6
   hull -.31 .38 .06 .31 .075 .33 ?velvet $3f5a4a =pillow
   hull .31 .38 .06 .31 .075 .33 ?velvet $3f5a4a =pillow
   hull 0 .6 -.27 .64 .2 .1 ?velvet $3f5a4a =pillow t-9
   hull -.66 .4 0 .08 .18 .38 ?velvet $3f5a4a =pillow
   hull .66 .4 0 .08 .18 .38 ?velvet $3f5a4a =pillow
   hull .36 .54 -.1 .18 .17 .06 cotton #e8dcc0|c98a3a|a8402c|2a3a5a =pillow t-24 r-14`},
 'armchair.old':{id:1033,title:'Wing chair',group:'Seats',size:[0,0,0],source:'',high:1.08,seats:[[0,.48,.08,0]],parts:`
   box 0 .24 0 .33 .11 .34 ?velvet $7a3a2a
   strut -.27 .14 .28 -.28 0 .3 .02 walnut #3a2418 |
   strut -.27 .14 -.28 -.28 0 -.32 .02 walnut #3a2418 |
   hull 0 .4 .05 .27 .08 .32 ?velvet $7a3a2a =pillow
   hull 0 .74 -.29 .33 .34 .09 ?velvet $7a3a2a =pillow t-9
   hull -.33 .84 -.17 .05 .22 .15 ?velvet $7a3a2a =pillow |
   hull -.33 .45 .02 .07 .18 .34 ?velvet $7a3a2a =pillow |
   box 0 .93 -.2 .18 .12 .004 linen #f0e8d4 t-9 @1`},
 'floor.cushion':{title:'Floor cushion',group:'Seats',high:.2,parts:`
   hull 0 .09 0 .33 .1 .33 ?cotton $c98a3a|5a7a6a|a8402c =pillow`},
 kotatsu:{id:1034,title:'Kotatsu',group:'Tables',size:[0,[.36,.42],0],source:'A kotatsu table for four: 90 x 90 cm without its blanket, 38 cm high',high:.4,tops:[[0,.4,0,.32,.32]],parts:`
   box 0 .38 0 .45 .017 .45 ?beech $b98a5a
   hull 0 .18 0 .62 .185 .62 cotton $8a3a2a|3a4a6a|6a7a4a =plinth
   box 0 .356 0 .46 .006 .46 cotton #e8dcc0`},
 'table.round':{id:1035,title:'Round dining table',group:'Tables',size:[1.1,[.71,.76],1.1],source:'Neufert: 110 cm across for four',high:.75,tops:[[0,.75,0,.32,.32]],parts:`
   rod 0 .735 0 .55 .015 .55 ?oak $a8784a
   rod 0 .4 0 .05 .32 .05 ?oak $a8784a >-.3
   box 0 .04 0 .36 .03 .035 ?oak $a8784a r45
   box 0 .04 0 .36 .03 .035 ?oak $a8784a r-45`},
 'table.family':{id:1036,title:'Kitchen table',group:'Tables',size:[1.4,[.71,.76],.8],source:'Neufert: 60 x 40 cm for each person',high:.75,tops:[[-.35,.75,0,.28,.28],[.35,.75,0,.28,.28]],parts:`
   box 0 .735 0 .7 .015 .4 ?pine #c9a06a
   box 0 .68 0 .62 .04 .32 ?pine #c9a06a ~.35
   box 0 .36 0 .03 .36 .03 ?pine #c9a06a *2:1.28 *2:0:0:.68`},
 'table.small':{title:'Table for two at the wall',group:'Tables',high:.75,tops:[[0,.75,0,.3,.22]],parts:`
   box 0 .735 0 .4 .015 .3 ?pine #c9a06a
   box 0 .36 0 .02 .36 .02 ?steel-painted $f0eee8 *2:.72 *2:0:0:.52`},
 // At the window and on the walls.
 'curtains.long':{id:1040,title:'Curtains to the floor',group:'Home',size:[0,0,0],source:'',high:2.36,wall:true,joins:true,parts:`
   bar 0 2.33 .07 .012 .74 .012 ?brass $b8924a
   ball 0 2.33 .07 .022 .022 .022 ?brass $b8924a *2:1.48
   rod 0 1.17 .07 .024 1.15 .035 linen $d8cdb4 *8:.04 *2:1.16 &.003 ^-.004`},
 'curtains.high':{title:'Curtains to the floor of a high room',group:'Home',high:2.86,wall:true,joins:true,parts:`
   bar 0 2.83 .07 .012 .74 .012 ?brass $b8924a
   ball 0 2.83 .07 .022 .022 .022 ?brass $b8924a *2:1.48
   rod 0 1.42 .07 .024 1.4 .035 linen $d8cdb4 *8:.04 *2:1.16 &.003 ^-.004`},
 'curtains.tall':{title:'Curtains of an old house',group:'Home',high:3.42,wall:true,joins:true,parts:`
   bar 0 3.39 .07 .014 .74 .014 ?brass $b8924a
   ball 0 3.39 .07 .026 .026 .026 ?brass $b8924a *2:1.48
   rod 0 1.7 .07 .024 1.68 .035 velvet $d8cdb4 *8:.04 *2:1.16 &.003 ^-.004`},
 'desk.home':{id:1050,title:'Desk under a window',group:'Tables',size:[1.2,.74,.6],source:'EN 527-1: 74 cm high. 120 x 60 is the usual one at home',high:.74,tops:[[-.38,.74,0,.18,.22]],parts:`
   box 0 .727 0 .6 .013 .3 ?pine $d8b888
   box 0 .357 0 .02 .357 .02 ?steel-painted $1c1d1f *2:1.12 *2:0:0:.5
   box .4 .56 0 .17 .13 .27 ?painted-wood $f0eee8
   ball .4 .56 .28 .01 .01 .01 chrome @1`},
 'laptop.papers':{title:'Laptop, papers and a cup',group:'Study',high:.24,parts:`
   box 0 .008 .02 .16 .008 .11 aluminium #b8babc
   box 0 .0165 .035 .13 .0006 .05 plastic-matte #1c1d1f @1
   box 0 .12 -.12 .16 .105 .004 aluminium #b8babc t-14
   box 0 .12 -.1155 .15 .095 .0006 glass-tinted #2a3a4a t-14
   box .27 .003 .04 .105 .002 .148 paper #f4f2ea r12
   box .29 .006 .02 .105 .002 .148 paper #eceae0 r-8 @1
   rod -.25 .045 -.05 .04 .045 .04 porcelain #3a5a6a|a8402c|e8dcc8 o.88
   strut -.26 .004 .1 -.18 .004 .16 .004 plastic-gloss #2a4a9a|1c1d1f @1`},
 'curtains.short':{title:'Curtains to the sill',group:'Home',high:1.6,wall:true,joins:true,parts:`
   bar 0 1.57 .07 .012 .74 .012 ?steel-painted $e8e4da
   rod 0 .8 .07 .024 .77 .035 cotton $d8cdb4 *7:.042 *2:1.2 &.003 ^-.006`},
 'blind.paper':{title:'Paper blind',group:'Home',high:1.5,wall:true,joins:true,parts:`
   bar 0 1.46 .05 .03 .5 .03 plastic-matte #f0eee8
   box 0 1.22 .05 .49 .24 .002 paper $f0ead8
   bar 0 .975 .05 .008 .49 .008 plastic-matte #e0dcd0`},
 radiator:{id:1041,title:'Radiator',group:'Home',size:[0,.72,0],source:'EN 442: the usual one is 60 cm high, a hand above the floor',high:.72,joins:true,parts:`
   box 0 .42 .035 .48 .295 .008 ?painted-wood $f2f0ea
   box 0 .42 -.02 .48 .295 .008 ?painted-wood $f2f0ea
   box 0 .42 .047 .008 .27 .006 ?painted-wood $f2f0ea *13:.074 @1
   box 0 .72 .008 .48 .006 .045 ?painted-wood $f2f0ea
   rod .5 .3 .01 .011 .3 .011 painted-wood #f2f0ea
   rod .5 .64 .01 .022 .035 .022 plastic-matte #f4f4f2`},
 'radiator.iron':{title:'Cast iron radiator',group:'Home',high:.75,joins:true,parts:`
   hull 0 .41 0 .03 .33 .09 ?cast-iron $e4e0d4 *13:.068 =pillow
   bar 0 .66 0 .025 .42 .025 ?cast-iron $e4e0d4 *2:0:0:.07
   bar 0 .16 0 .025 .42 .025 ?cast-iron $e4e0d4
   box 0 .05 0 .02 .05 .07 ?cast-iron $e4e0d4 *2:.75
   rod .47 .13 0 .014 .13 .014 ?cast-iron $e4e0d4 @1
   rod .47 .27 0 .024 .025 .024 brass @1`},
 'air.conditioner':{id:1042,title:'Air conditioner',group:'Home',size:[.8,.29,0],source:'Room units of 2.2 to 2.8 kW are 80 x 29 cm, for they have to fit above a window',high:.29,wall:true,parts:`
   box 0 .15 .11 .4 .14 .105 plastic-gloss #f2f1ec
   box 0 .03 .13 .36 .018 .08 plastic-matte #c8c8c2 t18
   box .3 .07 .2155 .02 .006 .001 glass-tinted #4a9a6a @1
   strut .39 .26 .02 .39 .02 .02 .016 plastic-matte #e8e6de`},
 // At the door.
 'coat.hooks':{id:1060,title:'Coats on hooks',group:'Home',size:[0,0,0],source:'',high:1,wall:true,parts:`
   box 0 .93 .012 .4 .045 .012 ?oak $a8784a
   strut -.3 .92 .02 -.3 .95 .07 .006 brass
   hull -.28 .46 .09 .15 .44 .07 wool-carpet #2f3642|6a4a36|8a8272|3a4a40 =pillow
   hull -.02 .52 .08 .14 .38 .06 cotton #b8862a|3a5a7a|7a2f33|1c1d1f =pillow
   hull .23 .5 .1 .16 .4 .08 cotton #4a5a3a|c8b89a|2a2c34|8a3a2a =pillow
   strut .05 .92 .07 .1 .55 .12 .012 wool-carpet #c84a3a|e0c04a|5a7aa0 @1
   strut -.02 .92 .02 -.02 .95 .07 .006 brass @1
   hull .35 .3 .14 .12 .14 .05 leather-brown #6a3a22|1c1d1f|8a8a7a =tub
   strut .27 .4 .14 .32 .92 .06 .005 leather-brown #2a1a12 @1`},
 'coat.hooks.child':{title:'Small coats on low hooks',group:'Home',high:.65,wall:true,parts:`
   box 0 .6 .012 .3 .035 .012 painted-wood #e8c84a|6aa0c0|f0eee8
   hull -.17 .32 .08 .11 .26 .06 cotton #e0b020|c8321e|3a7ab0 =pillow
   hull .12 .34 .08 .11 .24 .06 cotton #d86a9a|3a8a5a|3a4a8a =pillow
   hull .28 .28 .11 .1 .13 .06 plastic-gloss #c8321e|3a7ab0|6aa06a =pillow`},
 'shoe.rack':{id:1061,title:'Shoe rack',group:'Home',size:[0,0,0],source:'',high:.55,parts:`
   box 0 .24 0 .012 .24 .14 ?pine #c9a06a *2:.78
   box 0 .27 0 .39 .008 .14 ?pine #c9a06a *3:0:.2
   ball 0 .115 .03 .04 .035 .12 leather-brown #1c1d1f|7a4a2a|a8a298|8a2f2a *2:.1 *3:.25 &.01 %.95
   ball 0 .315 .03 .04 .035 .12 cotton #e4e0d6|3a5a8a|1c1d1f|c84a3a *2:.1 *3:.25 &.01 %.9
   ball 0 .515 .03 .04 .035 .12 leather-brown #1c1d1f|7a4a2a|e4e0d6 *2:.1 *2:.36 &.01 %.6 @1`},
 'shoe.cupboard':{title:'Shoe cupboard',group:'Home',high:1,joins:true,tops:[[0,1,0,.32,.12]],parts:`
   box 0 .5 0 .395 .46 .17 ?beech $d8c098
   box 0 .5 .172 .195 .44 .006 ?beech $d8c098 *2:.394
   box 0 .985 0 .4 .015 .18 ?beech $d8c098
   box .16 .6 .18 .006 .06 .004 stainless-steel @1
   box -.16 .6 .18 .006 .06 .004 stainless-steel @1`},
 'shoes.heap':{id:1062,title:'Shoes at the door',group:'Home',size:[0,0,0],source:'',high:.1,parts:`
   ball -.24 .05 0 .045 .045 .13 leather-brown #1c1d1f|7a4a2a|3a2a20 r8
   ball -.12 .05 .02 .045 .045 .13 leather-brown #1c1d1f|7a4a2a|3a2a20 r-4
   ball .06 .045 -.03 .045 .04 .125 cotton #e4e0d6|3a5a8a|c84a3a r24
   ball .2 .05 .05 .045 .042 .125 cotton #e4e0d6|3a5a8a|c84a3a r-38
   ball .3 .035 -.08 .035 .03 .085 rubber #e0b020|c8321e|3a7ab0 r70 %.6
   ball -.02 .035 .2 .035 .03 .085 rubber #e0b020|c8321e|3a7ab0 r-20 %.6`},
 'console.hall':{title:'Narrow table with keys and post',group:'Home',high:.86,tops:[[.2,.83,0,.1,.08]],parts:`
   box 0 .81 0 .4 .018 .14 ?oak $a8784a
   box 0 .4 0 .014 .4 .014 ?oak $a8784a *2:.74 *2:0:0:.22
   box -.2 .833 .02 .11 .004 .06 paper #f4f2ea r12
   box -.17 .842 0 .11 .004 .06 paper #e8dcc0|c8d8e0 r-10
   box -.22 .849 -.01 .06 .003 .09 paper #c84a3a|e0b03a|3a6a9a r40 @1
   rod .02 .838 .04 .06 .01 .06 porcelain #3a5a6a|e8dcc8 >-.3
   box .02 .853 .04 .012 .004 .03 brass r30 @2
   box 0 .16 0 .37 .01 .12 ?oak $a8784a`},
 pram:{id:1063,title:'Pram',group:'Transport',size:[0,0,0],source:'',high:1.08,parts:`
   bar 0 .14 -.32 .14 .02 .14 rubber #1c1d1f o.7 *2:.5
   bar 0 .1 .36 .1 .02 .1 rubber #1c1d1f o.7 *2:.42
   strut -.24 .14 -.32 -.24 .56 .16 .012 aluminium |
   strut -.22 .1 .36 -.24 .6 -.2 .012 aluminium |
   strut -.24 .56 -.18 -.24 1.02 -.56 .012 aluminium |
   bar 0 1.03 -.57 .016 .24 .016 foam #1c1d1f
   hull 0 .6 .06 .23 .14 .4 cotton $2f3a4a =tub
   ball 0 .76 -.14 .225 .22 .22 cotton $2f3a4a
   hull 0 .73 .18 .2 .04 .24 cotton #a8c8d8|e8d8c0|e0b0b8 =pillow
   box 0 .24 0 .18 .05 .2 cotton #1c1d1f`},
 // EN 13724 has a slot 23 to 28 cm wide. How many boxes hang together is up to the house.
 letterboxes:{id:1064,title:'Letterboxes',group:'Home',size:[0,0,0],source:'',high:1.75,wall:false,joins:true,stands:[[0,.7,180,'look']],parts:`
   box 0 1.15 0 .52 .6 .14 ?steel-painted $8a8d8a
   box 0 1.15 .144 .165 .14 .004 ?aluminium $c4c6c4 *3:.34 *4:0:.29
   box 0 1.24 .1495 .12 .014 .002 plastic-matte #1c1d1f *3:.34 *4:0:.29 @1
   box -.05 1.08 .1495 .05 .014 .001 paper #f8f6ee|f0ece0|e8e0c8 *3:.34 *2:0:.58 @2
   box .06 1.245 .16 .05 .004 .03 paper #e4e0d4|c84a3a|e0c04a *2:.34 *2:0:.29 %.4 t10 @1
   box 0 .27 0 .03 .27 .1 ?steel-painted $8a8d8a *2:.9`},
 'meter.cupboard':{id:1065,title:'Electricity meters',group:'Home',size:[0,0,0],source:'',high:1.1,wall:true,parts:`
   box 0 .55 .06 .3 .55 .06 ?steel-painted $b8bab4
   box 0 .8 .122 .1 .12 .012 plastic-gloss #2a2c2e *2:.26
   box 0 .84 .136 .06 .025 .002 glass-tinted #7a8a7a *2:.26 @1
   box 0 .4 .124 .24 .06 .006 plastic-gloss #f0eee8
   box 0 .4 .135 .008 .025 .006 plastic-matte #1c1d1f *10:.044 @1
   box 0 .16 .122 .07 .06 .001 paper #f0d040 @1`},
 extinguisher:{id:1066,title:'Fire extinguisher',group:'Home',size:[0,0,0],source:'',high:.6,wall:true,parts:`
   rod 0 .24 .1 .075 .22 .075 enamel #c01e18
   ball 0 .46 .1 .075 .04 .075 enamel #c01e18
   rod 0 .52 .1 .02 .03 .02 brass
   box 0 .57 .12 .012 .02 .06 plastic-matte #1c1d1f
   strut .02 .52 .1 .1 .3 .12 .01 rubber #1c1d1f
   box 0 .26 .176 .045 .08 .001 paper #f4f2ea @1`},
 'sign.exit':{title:'Way out',group:'Home',high:.18,wall:true,parts:`
   box 0 .09 .02 .18 .085 .02 plastic-gloss #1f8a4a
   box -.06 .09 .041 .05 .05 .001 paper #f4f8f0
   box .08 .09 .041 .05 .012 .001 paper #f4f8f0`},
 // What lies about.
 'boxes.moving':{id:1070,title:'Moving boxes',group:'Home',size:[0,0,0],source:'',high:1.15,parts:`
   box 0 .18 0 .3 .175 .2 cardboard #b8905a|a8804a
   box .02 .53 .01 .3 .17 .2 cardboard #b8905a|c09a64 r5
   box .06 .87 -.02 .25 .16 .19 cardboard #b8905a|a8804a r-8 %.7
   box 0 .357 0 .03 .001 .2 plastic-gloss #a87a3a @1
   box -.02 .56 .212 .1 .03 .001 paper #1c1d1f|c8321e r5 @1
   box .06 1.045 -.02 .1 .012 .18 cardboard #b8905a r-8 t20 %.6 @1`},
 'box.open':{title:'Open box with books',group:'Home',high:.34,parts:`
   box 0 .16 .19 .29 .16 .006 cardboard #b8905a
   box 0 .16 -.19 .29 .16 .006 cardboard #b8905a
   box -.285 .16 0 .006 .16 .19 cardboard #b8905a
   box .285 .16 0 .006 .16 .19 cardboard #b8905a
   box 0 .02 0 .28 .01 .18 cardboard #a8804a
   box 0 .31 .25 .28 .005 .08 cardboard #c09a64 t18
   box 0 .31 -.25 .28 .005 .08 cardboard #c09a64 t-22
   box 0 .2 .02 .018 .1 .12 linen #7a2f2a|25384f|c7b48a|39543f|e2dcc8 *10:.05 ^.3 &.006`},
 'drying.rack':{id:1071,title:'Clothes horse',group:'Home',size:[0,0,0],source:'',high:.96,parts:`
   strut -.5 .02 -.3 -.5 .95 .22 .009 stainless-steel |
   strut -.5 .02 .3 -.5 .95 -.22 .009 stainless-steel |
   bar 0 .95 0 .005 .5 .005 stainless-steel *7:0:0:.075
   log -.5 .95 0 .006 .23 .006 stainless-steel |
   box -.3 .68 .22 .14 .27 .008 cotton #e8e2d6|3a5a7a|c86a4a
   box .05 .64 .15 .17 .31 .008 cotton #f0ece2|8a2f2a|5a7a6a
   box .34 .72 .22 .1 .22 .008 cotton #1c1d1f|e0b03a|8ab0c0
   box -.2 .66 -.07 .2 .29 .008 cotton #e8e2d6|4a5a7a
   box .25 .7 -.15 .16 .25 .008 denim #3a4f74|e8e2d6
   box 0 .83 -.22 .04 .1 .006 cotton #f0eee8|1c1d1f|c84a3a|e0b03a *7:.12 &.01 %.8 @1`},
 'ironing.board':{id:1072,title:'Ironing board',group:'Home',size:[0,0,0],source:'',high:1.05,parts:`
   box .08 .88 0 .5 .014 .17 cotton #8ab0c0|c8a0a0|e0d8b0
   ball -.42 .88 0 .22 .014 .165 cotton #8ab0c0|c8a0a0|e0d8b0
   strut -.42 .01 .16 .3 .87 .1 .012 aluminium
   strut -.42 .01 -.16 .3 .87 -.1 .012 aluminium
   strut .42 .01 .16 -.3 .87 .1 .012 aluminium
   strut .42 .01 -.16 -.3 .87 -.1 .012 aluminium
   hull .4 .945 0 .11 .035 .055 plastic-gloss #3a6ab0|e8e4da =wedge r90
   strut .32 .99 0 .47 1 0 .012 plastic-matte #26282a
   box -.1 .905 .02 .2 .01 .14 cotton #f0f0ec|a8c0d8 r6`},
 'toy.heap':{id:1073,title:'Toys on the floor',group:'Toys',size:[0,0,0],source:'',high:.14,parts:`
   box 0 .025 0 .03 .025 .03 plastic-gloss #c8321e|3a7ab0|e0b020|3a9a4a *5:.13 *4:0:0:.14 &.06 %.55 r20
   box -.18 .075 .06 .03 .025 .03 plastic-gloss #c8321e|3a7ab0|e0b020 r30
   ball .24 .07 -.18 .07 .07 .07 rubber #e0b020|c8321e|6ac0a0
   hull -.28 .04 -.2 .045 .03 .09 plastic-gloss #c8321e|3a7ab0 =block r40
   log -.28 .02 -.2 .02 .055 .02 rubber #1c1d1f *2:0:0:.1 r130 @1
   box .1 .008 .3 .11 .008 .15 paper #f0e8d0|7ac0d8 r-25
   strut -.1 .008 .28 .02 .008 .33 .005 wax #c8321e|3a7ab0|e0b020 @1
   strut .3 .008 .16 .36 .008 .24 .005 wax #3a9a4a|e0b020|c86ab0 @1`},
 'toy.train':{title:'Toy train on its track',group:'Toys',high:.12,parts:`
   rod 0 .008 0 .42 .008 .42 beech #d8b078 o.86
   box -.1 .05 .39 .05 .03 .025 painted-wood #c8321e|3a7ab0
   box .03 .045 .39 .05 .025 .025 painted-wood #e0b020|3a9a4a r4
   rod -.13 .09 .39 .012 .02 .012 painted-wood #1c1d1f
   box .15 .045 .365 .05 .025 .025 painted-wood #3a7ab0|c8321e r14
   box .1 .06 -.1 .08 .06 .05 painted-wood #e8c84a|c86a4a r30 @1`},
 'toy.kitchen':{title:'Play kitchen',group:'Toys',high:.95,parts:`
   box 0 .26 0 .32 .26 .14 painted-wood #f0eee8|a8d0c8
   box 0 .53 0 .34 .012 .16 pine #d8b078
   box 0 .76 -.13 .32 .19 .012 painted-wood #f0eee8|a8d0c8
   box -.14 .26 .145 .13 .16 .004 glass-tinted #2a2c30
   rod -.14 .548 0 .05 .004 .05 plastic-matte #1c1d1f
   rod .15 .548 0 .09 .004 .09 stainless-steel
   rod -.12 .585 .01 .05 .035 .05 enamel #c8321e|e0b020`},
 'books.pile':{title:'Books in stacks on the floor',group:'Study',high:.35,parts:`
   box -.14 .175 0 .085 .014 .115 linen #7a2f2a|25384f|c7b48a|39543f|e2dcc8|1c1d1f *12:0:.029 &.012
   box .1 .123 .03 .1 .017 .13 paper #c84a3a|e8e2d2|2d4a5c|d0a640|5b6b4f *7:0:.035 &.014 r20
   box .06 .063 -.26 .075 .012 .105 paper #e8e2d2|8f2d38|40586c *5:0:.025 &.01 r-30`},
 'papers.heap':{title:'Newspapers and post',group:'Study',high:.08,parts:`
   box 0 .036 0 .15 .0038 .2 paper #e4e0d4|d8d4c8|ece8dc *8:0:.008 &.02
   box .04 .072 .02 .1 .002 .14 paper #f8f6ee r24
   box -.06 .076 -.05 .08 .002 .11 paper #c84a3a|3a6a9a|e0b03a r-15 @1`},
 cables:{title:'Power strip and cables',group:'Home',high:.07,parts:`
   box 0 .022 0 .15 .02 .025 plastic-gloss #f0eee8
   box -.07 .05 0 .02 .015 .018 plastic-matte #1c1d1f *2:.09
   strut -.15 .008 0 -.38 .008 .12 .004 rubber #f0eee8
   strut -.38 .008 .12 -.5 .008 -.02 .004 rubber #f0eee8
   strut -.07 .05 .01 .1 .008 .16 .003 rubber #1c1d1f
   strut .1 .008 .16 .32 .008 .1 .003 rubber #1c1d1f
   strut .02 .05 .01 .24 .008 .22 .003 rubber #1c1d1f @1`},
 // To work, to learn and to get well.
 'desk.office':{id:1080,title:'Desk of an office',group:'Tables',size:[1.6,0,.8],source:'EN 527-1: 74 cm high, 160 x 80 cm',high:1.17,tops:[[-.52,.74,.05,.2,.25]],parts:`
   box 0 .727 0 .8 .013 .4 ?plywood $e8e4dc
   box 0 .36 0 .025 .35 .03 ?steel-painted $d8dad8 *2:1.44
   box 0 .012 0 .025 .012 .36 ?steel-painted $d8dad8 *2:1.44
   box 0 .5 -.36 .68 .17 .008 ?steel-painted $d8dad8 @1
   box .02 .995 -.2 .29 .17 .012 plastic-gloss #15171a
   box .02 .995 -.187 .28 .16 .0006 paper #dfe8f0|2a3a4a|e8ece4
   box -.06 1.03 -.1862 .15 .09 .0004 paper #f8faf8|3a5a7a|c8d8e0 @1
   box .02 .8 -.21 .02 .06 .012 plastic-matte #26282a
   box .02 .744 -.2 .11 .005 .09 plastic-matte #26282a
   box 0 .749 .14 .2 .008 .06 plastic-matte #26282a|e4e4e0
   ball .3 .755 .15 .03 .015 .05 plastic-matte #26282a @1
   box .52 .75 .05 .105 .008 .148 paper #f4f2ea r-9
   box .54 .77 .02 .105 .006 .148 paper #eceae0|c8d8e0 r12 @1
   rod .62 .79 -.22 .035 .05 .035 plastic-matte #26282a|3a5a6a o.9 @1
   strut .62 .78 -.22 .64 .9 -.21 .004 plastic-gloss #c8321e|2a4a9a @1`},
 'pedestal':{title:'Drawers on castors',group:'Home',high:.56,parts:`
   box 0 .31 0 .21 .25 .28 ?steel-painted $d8dad8
   box 0 .31 .283 .2 .07 .006 ?steel-painted $d8dad8 *3:0:.16
   rod 0 .03 0 .025 .03 .025 plastic-matte #1c1d1f *2:.34 *2:0:0:.44`},
 'shelf.binders':{id:1081,title:'Shelf with binders',group:'Shelves',size:[1,0,.4],source:'DIN 4545: shelves for A4 binders are 40 cm deep',high:1.95,joins:true,stands:[[0,.7,180,'look']],parts:`
   box 0 .97 0 .012 .97 .2 ?steel-painted $d8dad8 *2:.976
   box 0 .97 -.19 .49 .97 .006 ?steel-painted $d8dad8
   box 0 .99 0 .488 .01 .195 ?steel-painted $d8dad8 *6:0:.376
   box 0 .22 .02 .036 .158 .14 cardboard #2a2c30|3a5a8a|c8321e|e8e4da|4a7a5a *9:.1 %.9
   box 0 .596 .02 .036 .158 .14 cardboard #2a2c30|3a5a8a|e8e4da *9:.1 %.8
   box 0 .972 .02 .036 .158 .14 cardboard #2a2c30|c8321e|e8e4da|4a7a5a *9:.1 %.85
   box 0 1.3 .02 .15 .11 .14 cardboard #b8906a|d8d4c8 *2:.44
   box .1 1.65 .02 .16 .08 .13 cardboard #d8d4c8|b8906a`},
 'cabinet.files':{id:1082,title:'Filing cabinet',group:'Home',size:[0,0,0],source:'',high:1.32,joins:true,tops:[[0,1.32,0,.18,.22]],parts:`
   box 0 .66 -.01 .21 .66 .29 ?steel-painted $a8aca8
   box 0 .66 .285 .2 .152 .008 ?steel-painted $a8aca8 *4:0:.32
   box 0 .7 .3 .06 .012 .01 chrome *4:0:.32 @1
   box 0 .77 .294 .04 .018 .002 paper #f4f2ea *4:0:.32 @2`},
 photocopier:{id:1083,title:'Photocopier',group:'Home',size:[0,0,0],source:'',high:1.14,stands:[[0,.75,180,'serve']],parts:`
   box 0 .5 0 .3 .46 .32 plastic-gloss #dfe0de
   box 0 .32 .323 .28 .085 .006 plastic-gloss #c8cac8 *3:0:.19
   box 0 1 0 .31 .04 .33 plastic-gloss #3a3c40
   box 0 1.09 -.03 .29 .05 .27 plastic-gloss #dfe0de
   box .2 1.07 .3 .11 .012 .07 plastic-gloss #26282a t18
   box .2 1.085 .305 .07 .003 .045 glass-tinted #4a8ac0 t18
   box -.42 .72 0 .11 .01 .2 plastic-gloss #c8cac8
   box -.42 .738 0 .1 .008 .15 paper #f8f8f4
   rod 0 .02 0 .03 .02 .03 rubber *2:.5 *2:0:0:.5 @1`},
 // Its bottle holds 5 gallons and is 27 cm wide and 49 high.
 'water.cooler':{id:1084,title:'Water cooler',group:'Home',size:[0,0,0],source:'',high:1.42,stands:[[0,.6,180,'look']],parts:`
   box 0 .48 0 .155 .48 .16 plastic-gloss #ecece8
   box 0 .82 .155 .11 .1 .01 plastic-matte #3a3c40
   rod -.04 .85 .175 .014 .025 .014 plastic-gloss #2a6ab0
   rod .04 .85 .175 .014 .025 .014 plastic-gloss #c8321e
   rod 0 .99 0 .06 .04 .06 plastic-gloss #ecece8
   rod 0 1.22 0 .135 .19 .135 glass-clear #9ac0dc
   ball 0 1.05 0 .134 .07 .134 glass-clear #9ac0dc
   rod .19 .8 .02 .036 .2 .036 plastic-gloss #f4f4f2`},
 whiteboard:{id:1085,title:'Whiteboard',group:'Study',size:[1.8,1.2,0],source:'The usual one: 180 x 120 cm',high:1.2,wall:true,parts:`
   box 0 .6 .01 .9 .6 .01 aluminium #c8cac8
   box 0 .6 .0205 .885 .585 .001 enamel #f6f7f5
   box -.42 .9 .022 .3 .006 .0006 paper #2a4a9a
   box -.5 .76 .022 .2 .004 .0006 paper #1c1d1f *5:0:-.07 &.02 @1
   log .35 .62 .022 .16 .0006 .16 paper #c8321e o.96
   log .55 .5 .022 .16 .0006 .16 paper #2a4a9a o.96
   strut .1 .3 .022 .7 .34 .022 .003 paper #1c1d1f @1
   box -.62 .3 .023 .04 .04 .0008 paper #f0d84a|e88a9a|8ac0d8 *4:.1 &.02 @1
   box 0 .01 .05 .3 .008 .04 aluminium #c8cac8
   bar 0 .026 .05 .009 .06 .009 plastic-gloss #c8321e|2a4a9a|1c1d1f *3:.15 @1`},
 'table.meeting':{id:1086,title:'Meeting table',group:'Tables',size:[2.4,[.71,.76],1.1],source:'Neufert: 60 cm for each person, 240 x 110 for eight',high:.74,tops:[[-.7,.74,0,.4,.4],[.7,.74,0,.4,.4]],parts:`
   box 0 .725 0 1.2 .015 .55 ?plywood $e8e4dc
   box 0 .36 0 .03 .35 .3 ?steel-painted $26282a *2:1.5
   box 0 .012 0 .04 .012 .42 ?steel-painted $26282a *2:1.5
   rod 0 .742 0 .06 .003 .06 plastic-matte #1c1d1f @1`},
 'bed.hospital':{id:1090,title:'Hospital bed',group:'Beds',size:[[.95,1.02],0,[2.1,2.3]],source:'EN 60601-2-52: a bed for adults, about 100 x 220 cm outside',high:1.1,seats:[[.44,.655,.62,90]],parts:`
   box 0 .8 -1.08 .48 .28 .02 beech #d8b888
   box 0 .7 1.035 .48 .2 .02 beech #d8b888
   box 0 .42 0 .42 .03 .98 steel-painted #dfe2e2
   box 0 .55 .3 .45 .06 .72 vinyl-siding #e8ecec
   box 0 .68 -.7 .45 .05 .36 vinyl-siding #e8ecec t24
   box .01 .63 .34 .47 .025 .66 cotton $a8c8d0
   hull 0 .79 -.76 .32 .06 .2 cotton #f6f6f2 =pillow t24
   box 0 .25 0 .02 .16 .02 steel-painted #dfe2e2 *2:.7 *2:0:0:1.5
   bar 0 .07 0 .07 .02 .07 rubber #3a3c40 *2:.84 *2:0:0:1.8
   bar 0 .82 -.1 .012 .01 .012 stainless-steel *2:.96 @2
   log 0 .82 -.1 .012 .42 .012 stainless-steel *2:.96
   log 0 .7 -.1 .01 .42 .01 stainless-steel *2:.96
   box .2 .86 1.059 .1 .14 .004 paper #f4f4f0 @1`},
 'stand.drip':{id:1091,title:'Drip stand',group:'Home',size:[0,0,0],source:'',high:1.95,parts:`
   box 0 .06 0 .26 .012 .015 stainless-steel r30
   box 0 .06 0 .26 .012 .015 stainless-steel r-50
   ball 0 .025 0 .025 .025 .025 rubber *2:.4
   rod 0 1 0 .011 .94 .011 stainless-steel
   bar 0 1.93 0 .006 .13 .006 stainless-steel
   hull .11 1.72 0 .06 .13 .02 glass-clear #d8e8e8 =pillow
   strut .11 1.6 0 .05 .8 .08 .003 plastic-gloss #dfe8e8
   box 0 1.2 .06 .07 .1 .06 plastic-gloss #e4e6e4
   box 0 1.23 .122 .05 .03 .001 glass-tinted #4ac08a`},
 'curtain.ward':{id:1092,title:'Curtain round a bed',group:'Home',size:[0,0,0],source:'',high:2.2,parts:`
   log 0 2.17 0 .011 1.05 .011 aluminium
   rod 0 1.22 -.72 .035 .92 .03 cotton $8ab8b0 *9:0:0:.07 &.004
   strut 0 2.17 1.04 0 2.25 1.04 .006 aluminium`},
 'table.bed':{title:'Table over a bed',group:'Tables',high:.95,tops:[[0,.86,0,.3,.14]],parts:`
   box 0 .845 0 .4 .012 .2 beech #d8b888
   rod -.36 .45 0 .018 .39 .018 stainless-steel
   box -.02 .05 0 .36 .015 .02 stainless-steel *2:0:0:.3
   box -.36 .05 0 .02 .015 .17 stainless-steel
   rod .1 .9 .02 .032 .045 .032 glass-clear #dce8e8
   box -.12 .866 -.02 .1 .006 .07 paper #e8e4da|a8c8d8 r14 @1`},
 'locker.ward':{title:'Bedside locker',group:'Home',high:.85,tops:[[0,.85,0,.18,.16]],parts:`
   box 0 .46 0 .22 .38 .22 ?plywood $e8e4dc
   box 0 .84 0 .235 .012 .235 beech #d8b888
   box 0 .7 .225 .21 .08 .006 beech #d8b888
   box 0 .37 .225 .21 .22 .006 ?plywood $e8e4dc
   ball 0 .04 0 .035 .035 .035 rubber #3a3c40 *2:.36 *2:0:0:.36`},
 'panel.ward':{title:'Panel over a bed with oxygen and light',group:'Home',high:.3,wall:true,parts:`
   box 0 .15 .04 .6 .12 .04 aluminium #e4e6e4
   tube 0 .284 .05 .5 .01 .03 -
   rod -.3 .15 .09 .025 .025 .025 plastic-gloss #2a8a4a|f4f4f2
   rod -.16 .15 .09 .025 .025 .025 plastic-gloss #e0c020
   box .2 .15 .082 .035 .035 .004 plastic-gloss #f4f4f2 *3:.09 @1`},
 // On the board below a window. They stand on its upper side.
 'sill.board':{title:'Window board',group:'Home',high:.024,joins:true,parts:`
   box 0 .012 .06 .5 .012 .095 ?painted-wood $f2f0ea`},
 'sill.plants':{title:'Window board with plants',group:'Plants',high:.37,joins:true,parts:`
   box 0 .012 .06 .5 .012 .095 ?painted-wood $f2f0ea
   rod -.32 .08 .06 .055 .055 .055 terracotta #b8653f|e8e4da|4a6a72 >-.2
   rod -.05 .07 .05 .045 .045 .045 terracotta #c07a50|d8d4c8 >-.2
   rod .3 .085 .06 .06 .06 .06 porcelain #e8e4da|3a5a5a|c8a03a >-.15
   ball -.32 .2 .06 .07 .08 .06 leaf #4f6a34|5f7a3c
   ball -.32 .27 .06 .02 .1 .006 leaf #5f7a3c *3:.05 &.02 ^.3 t9 @1
   ball -.05 .15 .05 .035 .05 .035 leaf #6a8a5a
   ball .3 .24 .06 .012 .12 .004 leaf #3f6234|587a44 *4:.028 *2:0:0:.04 &.015 ^.35 t10
   ball .3 .3 .06 .02 .016 .02 silk #d84a5a|f0d060|e8e0f0 *3:.05 &.02 @1`},
 'sill.things':{title:'Window board with what ended there',group:'Home',high:.29,joins:true,parts:`
   box 0 .012 .06 .5 .012 .095 ?painted-wood $f2f0ea
   rod -.36 .1 .05 .035 .075 .035 glass-tinted #4a7a5a|8a5a2a|3a5a7a
   rod -.36 .23 .05 .012 .06 .012 glass-tinted #4a7a5a|8a5a2a|3a5a7a
   box -.14 .09 .05 .07 .065 .035 plastic-matte #c84a3a|e8e2d2|2a2c30
   rod -.1 .1 .087 .02 .003 .02 aluminium #c4c6c4 @1
   rod .12 .06 .06 .035 .035 .035 porcelain #f0ece0|5a7a8a
   box .34 .045 .05 .1 .02 .07 paper #e8dcc0|a83a2a|2f5a72 r12
   box .33 .08 .05 .09 .014 .065 paper #3a4a6a|d8a83a r-9`},
 'sill.cat':{title:'Window board with a cat on it',group:'Home',high:.26,joins:true,parts:`
   box 0 .012 .06 .5 .012 .095 ?painted-wood $f2f0ea
   ball .06 .11 .06 .19 .09 .085 ?wool-carpet #6a5a48|2a2826|b8763a|d8d0c0
   ball -.14 .16 .075 .06 .055 .055 ?wool-carpet #6a5a48|2a2826|b8763a|d8d0c0
   ball -.16 .215 .075 .014 .024 .01 ?wool-carpet #6a5a48 *2:0:0:.06 @1
   strut .22 .06 .1 -.02 .045 .15 .016 ?wool-carpet #6a5a48
   rod .36 .08 .06 .05 .055 .05 terracotta #b8653f|e8e4da >-.2
   ball .36 .19 .06 .06 .07 .05 leaf #4f6a34`},
 // Light and floor.
 'lamp.floor':{id:1100,title:'Standard lamp',group:'Lamps',size:[0,0,0],source:'',high:1.6,light:[0,1.42,0,.07,800,2700],parts:`
   rod 0 .012 0 .14 .012 .14 ?cast-iron $26282a
   rod 0 .7 0 .011 .69 .011 ?cast-iron $26282a
   rod 0 1.45 0 .2 .13 .2 linen #f0e4c8|e8d8b8 >.3 o.97
   glow 0 1.4 0 .045 .06 .045 -`},
 'lamp.ceiling':{id:1101,title:'Round ceiling lamp',group:'Lamps',size:[0,0,0],source:'',high:.12,cord:.05,bare:true,light:[0,-.02,0,.2,3200,4000],parts:`
   rod 0 .08 0 .25 .035 .25 plastic-gloss #f4f4f0
   tube 0 .035 0 .17 .008 .17 -`},
 'lamp.bulb':{id:1102,title:'Bare bulb',group:'Lamps',size:[0,0,0],source:'',high:.14,cord:.6,bare:true,light:[0,.04,0,.03,800,2700],parts:`
   rod 0 .11 0 .02 .03 .02 plastic-matte #1c1d1f|f0eee8
   glow 0 .04 0 .03 .04 .03 -`},
 'rug.small':{id:1103,title:'Small rug',group:'Home',size:[0,0,0],source:'',high:.012,parts:`
   box 0 .004 0 .7 .004 1 wool-carpet $c8b89a
   box 0 .0088 0 .62 .0008 .92 wool-carpet #e8e0cc|3a4a5a|8a3a2a|2f4a42
   box 0 .0104 0 .56 .0008 .86 wool-carpet $c8b89a
   box 0 .0118 0 .5 .0006 .03 wool-carpet #3a4a5a|8a3a2a|e8e0cc *6:0:0:.28 @1`},
 'rug.round':{title:'Round rug',group:'Home',high:.012,parts:`
   rod 0 .005 0 .8 .005 .8 wool-carpet $b8a888
   rod 0 .0105 0 .6 .0006 .6 wool-carpet #e8e0cc|8a5a3a|5a6a5a
   rod 0 .0118 0 .5 .0006 .5 wool-carpet $b8a888`},
 'mat.bath':{title:'Bath mat',group:'Home',high:.015,parts:`
   box 0 .007 0 .35 .007 .25 cotton $8ab0c0|e8e2d2|c8a0a0`},
}
