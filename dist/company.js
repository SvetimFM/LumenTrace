// Who walks with whom, and what they take along. Most people in a street are not
// alone: of those who were filmed in Toulouse 55 % walked in groups on the afternoon
// of a working day and 70 % on a Saturday, side by side and .78 m apart, and the more
// of them the slower: 1.26 m/s less .04 for each (Moussaid et al. 2010, PLoS ONE
// 5:e10047). How many are together follows a Poisson distribution without its zero.
// So the share of those who are alone is exp(-mean). Metres and seconds.
const {exp,min,max,sin,cos,sqrt}=Math
// day: of the week, 0 a Sunday.
const mean=day=>day%6?.8:1.2
export const usual=day=>mean(day)/(1-exp(-mean(day)))
// lot: between 0 and 1.
export function groupOf(day,lot){
 const m=mean(day)
 let n=1,p=m/(exp(m)-1)
 while(n<4&&(lot-=p)>0){n++;p*=m/n}
 return n
}
// Against the pace of everybody, which has the groups in it.
export const paceIn=n=>1.025*(1.26-.04*n)/1.22
// Who goes out for what, and what they have with them. All shares are assumed: counts of
// people name their number and not what they push. On a round through a park and by
// the time of the day (morning, day, evening, night) they are as many times that.
//   ahead, behind: so many metres before or behind them it goes, a body of its own that
//   needs so much room (radius) and is that row of vehicles.js (cart). pace: how fast they
//   are against others, runs: at the speed of somebody who runs, level: never on steps,
//   role: a row of the uniforms in wardrobe.js, alone: with nobody else, dry: not in rain,
//   pet: with a dog (dogs.js), from: nobody did that in an earlier year (g.year): running for
//   one's health spread in 1968, cases with wheels in the seventies, rollators from 1981
export const outings=[
 {name:'jogger',share:.03,park:3,when:[1.8,.7,1.4,.3],runs:true,role:'jogger',alone:true,from:1968},
 {name:'dog',share:.07,park:3,when:[1.6,.7,1.3,.6],pet:true},
 {name:'pram',share:.045,park:1.5,when:[.9,1.3,.8,.05],ahead:.86,radius:.32,cart:'pram',pace:.95,level:true,role:' free'},
 {name:'wheelchair',share:.012,park:1,when:[.8,1.2,.9,.3],ahead:.3,radius:.33,cart:'wheelchair',pace:.86,level:true,role:' free legs'},
 {name:'suitcase',share:.06,park:.3,when:[1.4,1,1,.8],behind:.74,radius:.27,cart:'suitcase',role:' free',from:1976},
 {name:'rollator',share:.02,park:1,when:[.9,1.4,.6,0],ahead:.4,radius:.32,cart:'rollator',pace:.55,role:'old free',level:true,from:1981},
 {name:'old',share:.09,park:1,when:[1,1.2,.8,.2],pace:.8,role:'old'},
]
export const parts=['morning','day','evening','night'],partOf=hour=>hour<5||hour>=22?3:hour<10?0:hour<17?1:2
// Nobody takes along what cannot be turned round there (ease), or where two of them
// could not get past each other (wide).
export function outingOf(lot,{part,park,steps,wet,ease=Infinity,wide=Infinity,year}){
 for(const row of outings)if(!(row.from>year)&&!(row.level&&steps)&&!(farOf(row)&&(Math.abs(farOf(row))+.1>ease||2*row.radius+.06>wide))&&(lot-=row.share*row.when[part]*(park?row.park:1)*(wet?.4:1))<0)return row
}
// What goes with somebody is a body of its own on a line of fixed length: so far ahead of
// them, or behind them if that is below 0. So is the front half of a dog.
export const farOf=w=>w?.ahead??-(w?.behind??0)
export function secondOf({x,z,aim,route}){
 const w=route?.with,far=farOf(w)
 return far&&aim!==undefined?{x:x+far*sin(aim),z:z+far*cos(aim),radius:w.radius}:null
}
// Somebody who runs is as much faster than others who run as they walk faster.
export const running=v=>max(2.05,min(2.65,2.35+.8*(v-1.34)))
// Of those who follow somebody by day so many are children.
export const childish=(part,lot)=>lot<[.12,.24,.16,0][part]
// Two and two walk side by side where there is so much room beside their way (outer) and
// on its other side (inner). The first one makes a little room for that. In a passage,
// where somebody has to get past them, they go one behind the other.
// Returns how far the first one is off the way and how far apart they are.
const APART=.78,NEAR=.62,ROW=1,PASSAGE=1.3
export function abreast(outer,inner){
 if(outer+inner<PASSAGE)return [0,0]
 const shift=max(0,min(.4,inner,APART-outer))
 return [shift,min(APART,max(0,outer)+shift)]
}
// Where the others go who follow the first one, how far behind.
export function behind(member,apart){
 const back=apart<NEAR?1.35*sqrt(NEAR*NEAR-apart*apart):0
 return (member>>1)*(ROW+back)+(member&1?back:0)
}
