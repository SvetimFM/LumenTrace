// Detailed boats of Venice. Dimensions and seat coordinates in
// metres. The drawing language and names of roles are in vehicles.js.
import {hulls} from './hull.js?v=a24778a34563'
const {min}=Math
const each=(list,line)=>list.map(line).join('\n')
const dark='plastic-matte #17181b'

// A low canal ferry, from stern (negative v) to bow. The open
// boarding deck separates the saloon and wheelhouse. Leave a real
// central aisle and keep the spar between adjacent window bays.
const saloonRows=[-8.15,-7.25,-6.35,-5.45,-4.55,-3.65,-2.75,-1.85,-.95]
const busSide=each([-8.96,-7.57,-6.18,-4.79,-3.4,-2.01,-.62],(z,i)=>{
 const tilt=i===0||i===6?-19:0,w=i===0||i===6?.102:.054
 return `box 1.872 2.385 ${z} .066 .705 ${w} paint2 | t${tilt} @1
   box 1.875 2.356 ${z} .021 .503 ${w+.024} rubber #282e2f | t${tilt} @2
   box 1.939 2.385 ${z} .002 .634 ${w*.39} aluminium #bcbdb4 | t${tilt} @3`
})
const busBench=(z,level=2)=>`hull 1.093 1.437 ${z} .564 .063 .241 plastic-matte #a17141 =seat | @${level}
   hull 1.093 1.757 ${z-.245} .564 .305 .039 plastic-matte #774933 =backrest r180 | @${level}
   box 1.07 1.214 ${z} .342 .156 .074 steel-painted #475053 | @2
   strut .55 2.051 ${z-.245} 1.633 2.051 ${z-.245} .02 stainless-steel | @3`
const busRing=each(Array.from({length:16},(_,i)=>i),i=>{
 const p=j=>[.353*Math.sin(j*Math.PI/8),1.635+.353*Math.cos(j*Math.PI/8),-11.702].map(v=>v.toFixed(4)).join(' ')
 return `strut ${p(i)} ${p(i+1)} .082 plastic-matte ${i%4===0?'#efe9db':'#e44a15'} @1`
})
// Fit the bulwarks to the actual cuts of the deck. Move the ends
// inboard by half a plank so the capping rail spans each joint.
const ferryEdges=hulls.find(h=>h.name==='ferry').cuts.filter(([a,b])=>a>0&&!b)
function ferryRail(stations){
 const points=stations.map(z=>[2.068*min(1,...ferryEdges.map(([a,,c,d])=>(d-c*z/11.91)/a))-.039,z])
 return each(points.slice(1),([x,v],i)=>{
   const [a,b]=points[i]
   return `beam ${a} 1.395 ${b} ${x} 1.395 ${v} .046 paint2 d.344 |
   strut ${a} 1.751 ${b} ${x} 1.751 ${v} .039 walnut #553d2a | @2
   beam ${a} 1.074 ${b} ${x} 1.074 ${v} .055 aluminium #657064 d.033 | @2`
 })
}
const canalFerry=`hull 0 .304 0 2.077 .695 11.925 paint =ferry
   hull 0 -.208 0 2.103 .544 11.965 steel-painted #162b29 =ferry
   hull 0 -.372 0 2.02 .256 11.4 steel-painted #702f1b =ferry @2
   hull 0 1.02 0 2.068 .04 11.91 decking #77817d =ferry
   hull 0 .284 0 2.116 .114 11.977 steel-painted #527261 =ferry
   hull 0 .144 0 2.139 .183 11.993 rubber #23291f =ferry
   box 2.052 1.034 -.36 .029 .03 6.31 aluminium #6a706a | @2
   ${each([-8.41,-5.38,-2.11,.29,3.51,5.75,8.53],z=>`arm .014 .373 ${z-.061} .018 .92 ${z+.061} .057 rubber #272923 +s | @1`)}
   box 0 3.225 -1.35 1.917 .068 8.897 paint2
   box 0 3.145 -1.31 1.94 .021 8.9 steel-painted #535856 @2
   box 0 3.112 -1.19 1.884 .015 8.664 steel-painted #d1cec1 @2
   box 1.909 3.153 -1.38 .028 .046 8.86 aluminium #858a8a | @2
   box 0 3.3 -4.75 .94 .026 4.12 steel-painted #838986 @2
   ${each([-7.02,-4.56,-2.10],z=>`hull 0 3.391 ${z} .596 .094 .433 steel-painted #edece3 =block @2
   box 0 3.379 ${z+.433} .462 .048 .006 ${dark} @3`)}
   box 1.824 1.44 -4.57 .104 .38 4.534 paint2 |
   box 1.93 1.251 -4.769 .009 .018 4.342 steel-painted #557367 | @2
   ${each([-8.13,-6.82,-2.39,-1.08],z=>`box 1.934 1.506 ${z} .01 .135 .339 aluminium #9c9c91 | @2
   ${each([-.086,0,.086],y=>`box 1.946 ${1.506+y} ${z} .006 .019 .298 steel-painted #414543 | @3`)}`)}
   box 1.864 3.015 -4.85 .072 .134 4.466 paint2 |
   hull 1.856 2.358 -4.79 .015 .589 4.158 pane =block |
   box 1.883 2.871 -4.79 .026 .032 4.22 rubber #1c2626 | @2
   box 1.916 1.833 -4.661 .025 .026 4.383 rubber #2b302d | @2
   box 1.878 2.143 -4.754 .018 .018 4.147 aluminium #343737 | @2
   box 1.814 2.07 -4.787 .023 .02 4.221 stainless-steel | @3
   ${busSide}
   box 1.846 2.26 -.235 .085 .876 .234 paint2 t-19 |
   box 1.846 2.26 -9.29 .085 .876 .292 paint2 t-19 |
   box 1.748 1.431 -9.102 .09 .376 .356 paint2 | @1
   box 0 1.44 -9.424 1.774 .379 .087 paint2
   hull 0 2.35 -9.424 1.775 .55 .028 pane =block
   box 0 3.009 -9.424 1.794 .122 .099 paint2
   box .542 2.36 -9.451 .05 .572 .052 paint2 | @1
   box 1.702 2.341 -9.439 .081 .655 .077 paint2 | @1
   box 0 2.136 -9.458 1.712 .019 .017 aluminium #4b504f @2
   box 1.183 1.428 -.324 .565 .367 .046 paint2 | @1
   hull 1.183 2.404 -.324 .565 .614 .02 pane =block | @1
   box .594 2.059 -.324 .037 1.004 .051 paint2 | @1
   box 0 3.067 -.324 1.747 .062 .053 paint2 @1
   ${each(saloonRows,z=>busBench(z,[-7.25,-6.35,-5.45].includes(z)?1:2))}
   ${each([-8.12,-4.62,-1.19],z=>`rod .594 2.046 ${z} .021 .994 .021 steel-painted #b59241 | @2`)}
   log .594 2.968 -4.66 .02 4.221 .02 steel-painted #b59241 | @2
   led .8 3.081 -4.75 .064 .013 3.86 inside | @1
   ${each([-8.9,-6.5,-4.2,-1.84,.21,2.58,4.93],z=>`box 0 3.053 ${z} 1.733 .037 .052 aluminium #ccd1ce @2`)}
   box 1.876 1.434 1.701 .061 .332 1.272 steel-painted #38403a |
   box 1.876 1.523 1.701 .065 .237 1.25 paint2 |
   box 1.876 1.438 3.946 .075 .378 .942 paint2 |
   box 1.875 1.82 3.926 .081 .029 .969 walnut #5b4030 | @2
   box 1.876 1.766 1.71 .068 .014 1.293 aluminium #85847c | @2
   ${each([.363,3.107,4.808],z=>`rod 1.859 2.05 ${z} .053 1.004 .053 paint2 | @1
   rod 1.858 1.153 ${z} .065 .087 .065 steel-painted #737974 | @2`)}
   beam 1.877 1.431 4.85 2.024 1.431 4.858 .074 paint2 d.377 |
   box 1.85 1.238 3.09 .083 .119 .033 aluminium #3a3e40 | @2
   strut 1.846 1.825 .259 1.846 1.825 3.065 .021 stainless-steel | @2
   strut 1.824 1.676 .163 1.824 1.039 .734 .027 cotton #937b54 | @2
   strut 1.824 1.046 .734 1.824 1.385 .825 .021 cotton #8d7754 | @2
   log .825 2.935 2.47 .019 1.828 .019 stainless-steel | @2
   ${each([.99,1.89,2.89,3.89],z=>`rod .825 2.011 ${z} .019 .949 .019 steel-painted #bd9446 | @1`)}
   led .67 3.075 2.655 .056 .014 2.35 inside | @1
   box 0 3.078 6.226 1.647 .026 1.202 steel-painted #505453 @2
   box 0 3.167 -10.238 1.495 .025 .19 steel-painted #959792 @2
   box 1.641 1.416 6.07 .081 .356 1.099 paint2 |
   box 1.018 1.416 5.037 .58 .356 .05 paint2 |
   box 0 2.456 7.293 1.655 .676 .034 pane t12
   box 0 1.784 7.151 1.722 .04 .073 steel-painted #292e30 @1
   box 0 3.07 7.417 1.735 .072 .109 paint2 @1
   hull 1.674 2.386 6.21 .018 .694 1.183 pane =block |
   box 1.68 2.418 7.291 .059 .719 .063 paint2 t12 | @1
   box 1.684 2.436 6.049 .035 .669 .036 paint2 | @1
   box 1.674 2.425 5.027 .074 .717 .078 paint2 | @1
   hull 0 2.427 5.014 1.669 .682 .031 pane =block @1
   box .384 2.35 5.01 .031 .697 .061 steel-painted #656867 | @2
   box 0 1.411 6.933 1.754 .356 .274 paint2 @1
   box 0 1.827 6.897 1.289 .08 .268 ${dark} @2
   box 0 1.917 6.672 .34 .072 .104 ${dark} @2
   log 0 1.98 6.44 .2 .013 .2 helm o.88 t40 @3
   box .624 2.431 7.293 .027 .648 .041 steel-painted #1f2628 | t12 @1
   box 0 2.136 7.259 1.652 .018 .019 aluminium #3a4546 t12 @2
   box 0 3.251 7.341 1.955 .056 .422 paint2 @1
   box 0 3.203 7.779 1.938 .033 .036 rubber #313739 @2
   strut .385 2.936 7.455 .159 2.234 7.313 .012 steel-painted #202627 | @2
   strut .181 2.568 7.384 .083 1.976 7.252 .019 rubber #181e1f | @2
   led .62 3.26 7.781 .062 .043 .043 head |
   ${busBench(8.15,1)}
   ${busBench(8.95,1)}
   ${ferryRail([4.84,5.974,8.926,11.171,11.8])}
   ${ferryRail([-8,-10,-11.59])}
   box 0 1.395 11.794 .525 .352 .051 paint2
   strut -.505 1.751 11.797 .505 1.751 11.797 .039 walnut #553d2a @2
   box 0 1.399 -11.591 .98 .356 .061 paint2
   strut -.964 1.751 -11.594 .964 1.751 -11.594 .036 walnut #593d2c @2
   rod 1.586 2.1 -9.834 .041 1.068 .041 stainless-steel | @1
   rod .731 2.096 -11.168 .026 1.068 .026 stainless-steel | @2
   box 0 3.189 -10.74 1.45 .054 .538 paint2 @1
   box 0 1.47 -11.658 .583 .128 .014 steel-painted #243439 @1
   led .686 1.492 -11.679 .064 .061 .039 tail | @1
   ${each([-10.168,10.227],z=>`box .952 1.146 ${z} .143 .076 .259 steel-painted #3d3a39 | @2
   rod .952 1.287 ${z} .092 .149 .092 steel-painted #363635 | @2
   rod .952 1.438 ${z} .114 .022 .114 steel-painted #cecfc8 | @2`)}
   ${each([8.36,9.15],z=>`strut 1.723 1.235 ${z} 1.723 1.745 ${z} .026 stainless-steel | @2`)}
   box 0 3.327 5.376 .323 .064 .229 aluminium #616864 @2
   rod 0 3.498 5.376 .041 .122 .041 aluminium #b6b4a4 @2
   rod 0 3.679 5.376 .099 .068 .099 plastic-matte #e8e4d1 @2
   led 0 3.679 5.473 .07 .042 .038 inside @2
   box 1.814 3.319 4.605 .135 .034 .157 steel-painted #8e8c82 | @2
   box 1.814 3.457 4.528 .126 .116 .067 steel-painted #545749 | @2
   rod -1.814 3.409 4.668 .073 .074 .073 plastic-gloss #852d29 @2
   rod 1.814 3.409 4.668 .073 .074 .073 plastic-gloss #16633e @2
   box 1.702 1.281 6.072 .021 .164 .716 steel-painted #637667 | @2
   box .347 2.703 7.405 .142 .185 .021 steel-painted #232b2e t12 @2
   box .347 2.701 7.428 .024 .123 .019 plastic-matte #eee5ca t12 @2
   box .382 2.794 7.451 .039 .019 .02 plastic-matte #eee5ca t12 @2
   ${busRing}`

export const waterBus={id:33,name:'vaporetto',wears:['boatman'],label:'Water bus',halts:true,top:3.1,long:23.93,wide:4.22,high:3.3,plan:'boat',floor:1.06,wake:1,
  source:'Vaporetto of series 90: 23.93 x 4.22 m (Wikipedia). The height above the water is assumed',
  crew:[
    ['steer',0,1.06,6.06],['sit*',1.25,1.5,8.95],['sit*',-1.25,1.5,8.15],
    ['sit*',.75,1.5,-5.45],['sit*',-1.25,1.5,-6.35],['sit*',.75,1.5,-7.25],
    ['ride*',1.18,1.06,2.6],['ride*',-1.18,1.06,1.6],['ride*',-.49,1.06,.7],
    ['ride*',-1.18,1.06,3.6],['ride*',1.18,1.06,.7],['ride*',.49,1.06,3.6]],
  body:canalFerry
}

// The forward deck is cut on the same stations as the launch below it.
// The cabin and the open stern share a lower sole. The pilot stands
// one step up, ahead of the roof.
const varnish='walnut #813e21',cream='leather-brown #eee1cb'
const taxiSides=each([[-4.635,.959],[-2.325,1.069],[.698,1.069],[1.629,.963]],([v,u],i,list)=>{
 if(!i)return ''
 const [b,a]=list[i-1]
 return `beam ${a} .521 ${b} ${u} .521 ${v} .054 ${varnish} d.277 |
   beam ${a} .79 ${b} ${u} .79 ${v} .063 teak #96532e d.024 | @1
   strut ${a+.052} .765 ${b} ${u+.052} .765 ${v} .017 chrome | @2
   strut ${a+.052} .321 ${b} ${u+.052} .321 ${v} .018 steel-painted #e3d8c3 | @2`
})
const taxiFenders=each([[1.105,-3.15],[1.18,-1.2],[1.131,1.12]],([x,z])=>
 `limb ${x} .436 ${z} .07 .2 .07 plastic-gloss #f1efe2 | @2
   limb ${x} .602 ${z} .052 .059 .052 plastic-gloss #284351 | @2
   strut ${x} .63 ${z} ${x-.09} .831 ${z+.047} .011 cotton #d2be94 | @2
   bar ${x-.125} .821 ${z+.047} .014 .059 .014 chrome | @3`)
const taxiSaloon=each([-1,1],side=>
 `hull ${side*.636} .644 -1.062 1.215 .062 .241 ${cream} =seat r${-90*side}
   hull ${side*.881} .865 -1.062 1.261 .22 .058 ${cream} =backrest r${90*side}
   box ${side*.672} .435 -1.062 .216 .152 1.216 ${varnish} @2`)
// Deck seams end at the chine. The metal strip and the painted
// boot stripe meet at each change of slope, including the very tip.
const stem=[[1.627,.963],[2.79,.822],[4.0455,.417],[4.649,.016]]
const prow=each(stem,([v,u],i)=>{
 if(!i)return ''
 const [b,a]=stem[i-1]
 return `strut ${a+.052} .765 ${b} ${u+.052} .765 ${v} .017 chrome | @2
   strut ${a+.052} .321 ${b} ${u+.052} .321 ${v} .018 steel-painted #e3d8c3 | @2`
})
const seams=each([.114,.23,.346,.462,.578,.694,.81],x=>{
 const i=stem.findIndex(([z,u])=>u<x)
 const [b,a]=stem[i-1],[z,u]=stem[i],v=b+(z-b)*(a-x)/(a-u)-.07
 return `box ${x} .817 ${(v+1.76)/2} .002 .0015 ${(v-1.76)/2} walnut #724023 | @3`
})
const fittings=each([[.469,3.59],[.816,-4.349]],([x,z])=>
 `box ${x} .839 ${z} .049 .021 .113 chrome | @2
   ${each([-.05,.05],d=>`rod ${x} .877 ${z+d} .022 .044 .022 chrome | @2`)}
   log ${x} .92 ${z} .019 .146 .019 chrome | @2`)
// Kept in the order in which guest seats are remembered.
export const waterTaxi={id:35,name:'water-taxi',wears:['boatman'],label:'Water taxi',top:2.8,long:9.3,wide:2.25,high:1.75,plan:'boat',floor:.286,wake:1,
 source:'Electric water taxi of Venice: 9.30 x 2.25 m (boatingnz.co.nz). The height above the water is assumed',
 crew:[['steer',-.318,.366,1.014],['sit*',.55,.71,-3.837],['sit*',-.5,.71,-3.837],['sit*',.625,.706,-1.041,-90]],
 body:`hull 0 .024 0 1.113 .245 4.648 ${varnish} =launch
   hull 0 -.036 0 1.119 .138 4.649 steel-painted #202c29 =launch @1
   hull 0 .26 0 1.093 .026 4.643 teak #9f6c43 =launch
   ${taxiSides}
   box 0 .518 -4.586 .99 .28 .06 ${varnish}
   box 0 .788 -4.587 .986 .024 .064 teak #955330 @1
   bar 0 .77 -4.644 .017 .998 .017 chrome @2
   box 0 .804 -4.331 .945 .028 .301 ${varnish}
   box 0 .537 -4.223 .93 .248 .115 walnut #633116 @1
   hull 0 .652 -3.829 .884 .058 .245 ${cream} =seat
   hull 0 .896 -4.075 .928 .242 .067 ${cream} =backrest r180
   box 0 .43 -3.842 .832 .146 .209 ${varnish} @2
   ${taxiFenders}
   ${fittings}
   ${seams}
   ${prow}
   box 0 .718 -4.641 .437 .13 .018 ${varnish} @2
   box 0 .603 -4.659 .21 .048 .018 steel-painted #e7debf @2
   strut 0 .797 -4.356 0 1.386 -4.583 .017 stainless-steel @2
   ball 0 1.395 -4.584 .025 .023 .025 brass @3
   box .916 .712 -3.232 .086 .119 .617 ${varnish} | @2
   box .916 .533 -3.232 .086 .062 .617 ${cream} | @2
   box .914 .407 -3.234 .081 .13 .62 ${varnish} | @2
   log .689 .893 -4.304 .017 .104 .017 chrome | @3
   rod .698 .862 -4.234 .016 .03 .016 chrome | @3
   rod .698 .862 -4.374 .016 .03 .016 chrome | @3
   hull 0 .519 3.138 1.015 .273 1.511 ${varnish} =launch-bow
   hull 0 .776 3.138 1.021 .028 1.512 teak #b4773d =launch-bow
   box 0 .579 4.648 .054 .231 .017 stainless-steel @2
   hull 0 .803 3.112 .956 .013 1.466 teak #bc824e =launch-bow @2
   box 0 .815 3.082 .032 .006 1.484 walnut #7d3819 @2
   box .896 .905 -1.067 .082 .142 1.512 ${varnish} |
   box .944 .744 -1.067 .087 .068 1.515 teak #91532d | @1
   box .917 1.056 -1.063 .048 .033 1.507 ${varnish} |
   hull .902 1.356 -1.062 .014 .278 1.476 pane =block |
   box .906 1.629 -1.067 .052 .046 1.515 ${varnish} |
   box .924 1.094 -1.067 .025 .013 1.516 rubber #271f19 | @2
   box .924 1.584 -1.067 .023 .012 1.516 rubber #261f19 | @2
   ${each([-.327,-1.038,-1.778],z=>`box .911 1.345 ${z} .022 .269 .024 stainless-steel | @1`)}
   ${each([.397,-2.514],z=>`box .873 1.341 ${z} .072 .32 .065 ${varnish} |
   box .602 .673 ${z} .264 .39 .064 ${varnish} |
   hull .581 1.343 ${z} .238 .288 .011 pane =block |
   box .307 .97 ${z} .042 .694 .056 ${varnish} |
   box 0 1.602 ${z} .881 .051 .085 ${varnish} @1`)}
   ${taxiSaloon}
   log .476 .701 -1.056 .006 1.179 .006 leather-brown #b59168 | @2
   log .805 .701 -1.056 .006 1.179 .006 leather-brown #b59168 | @2
   log .824 .846 -1.056 .007 1.179 .007 leather-brown #b59168 | @2
   ${each([-.497,-1.066,-1.635],z=>`box .447 .424 ${z} .01 .114 .238 walnut #6e3218 | @2
   bar .43 .514 ${z} .017 .014 .017 brass | @3`)}
   box .28 .767 -2.581 .009 .269 .01 chrome | @2
   strut .642 .998 -2.586 .428 .998 -2.586 .012 brass | @3
   strut .903 1.292 -2.548 .903 1.292 .419 .011 stainless-steel | @3
   box .87 1.087 -1.073 .035 .017 1.327 ${cream} | @2
   hull 0 1.694 -1.065 .993 .065 1.611 plastic-gloss #ede9de =coachroof
   box 0 1.632 -1.064 .89 .024 1.517 teak #98704d @1
   led .41 1.599 -1.061 .048 .012 .875 inside | @2
   ${each([-.324,-1.064,-1.804],z=>`box 0 1.593 ${z} .892 .017 .038 ${varnish} @2`)}
   log .727 1.828 -1.064 .017 1.402 .017 walnut #7a4623 | @2
   ${each([-2.406,-1.069,.27],z=>`rod .727 1.776 ${z} .016 .067 .016 chrome | @2`)}
   box 0 .324 1.01 .882 .042 .586 teak #a1714b
   box 0 .577 1.582 .916 .232 .055 walnut #733a21
   box 0 .915 1.562 .913 .135 .169 teak #93512d
   box 0 1.076 1.554 .926 .04 .195 ${varnish} @1
   box -.322 1.168 1.571 .34 .093 .1 ${dark} t-15 @2
   log -.318 1.287 1.36 .17 .014 .17 helm o.86 t30 @3
   ${each([-1,0,1],sgn=>{
     const a=sgn*2.094395
     return `strut -.318 1.287 1.36 ${-.318+.156*Math.sin(a)} ${1.287+.135*Math.cos(a)} ${1.36+.078*Math.cos(a)} .009 chrome @3`
   })}
   log -.318 1.235 1.442 .028 .115 .028 stainless-steel t30 @2
   log -.318 1.287 1.36 .045 .029 .045 chrome t30 @3
   ${each([-.546,-.398,-.249,-.101],x=>`log ${x} 1.175 1.473 .058 .016 .058 chrome t-15 @3
   log ${x} 1.17 1.456 .047 .01 .047 ${dark} t-15 @3`)}
   hull 0 1.387 1.662 .928 .321 .019 pane =block t-22
   box 0 1.689 1.54 .939 .02 .027 chrome @2
   box .928 1.392 1.662 .027 .339 .034 chrome t-22 | @1
   box 0 1.39 1.662 .021 .329 .032 chrome t-22 @1
   strut .924 1.686 1.524 .934 1.119 1.026 .029 chrome | @2
   box .936 .95 1.251 .037 .176 .469 ${varnish} | @1
   box .906 1.397 1.66 .021 .304 .032 ${dark} t-22 | @2
   strut .225 1.089 1.81 .368 1.551 1.622 .01 ${dark} | @2
   strut .296 1.337 1.713 .493 1.596 1.605 .013 ${dark} | @3
   hull -.864 .859 2.146 .063 .05 .117 plastic-gloss #8b301d =pillow @2
   hull .864 .859 2.146 .063 .05 .117 plastic-gloss #135b41 =pillow @2
   rod 0 .872 4.006 .036 .087 .036 chrome @2
   led 0 .957 4.006 .035 .033 .035 inside @1
   hull .617 .855 2.56 .087 .064 .081 chrome =pillow | @1
   led .617 .855 2.633 .053 .032 .017 head |
   led .753 .678 -4.646 .074 .04 .02 tail |`
}
