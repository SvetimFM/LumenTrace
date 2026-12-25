// How a genus builds its crown: what tells a plane from a lime in January.
// One row, one generator (growTree in dist/canopy.js). A tree is an axis that
// carries limbs, limbs that carry branches, and shoots at their ends.
//   bole   share of the height without limbs, where nobody has measured the crown
//   lead   how far up the crown the trunk stays one axis: 1 to the top, 0 it divides at once
//   limbs  how many the trunk carries, by: how many leave it at one height, side: branches on each
//   low    degrees between the trunk and its lowest limbs, high: and its topmost ones
//   bend   degrees that a low limb turns up (+) or sinks (-) on its way out
//   crook  how far aside a limb steps where its first bud died, as a share of its length
//   fork   degrees between a limb and its branches, flat: 1 they lie in one level, 0 all around
//   long   how long a branch is beside its limb
//   lift   how much the young shoots turn up (+) or down (-), hang: metres of them for each metre of tree
//   wide   where the crown is widest, 0 its foot and 1 its top
//   under, over  its outline below and above that: 1 straight, 2 round, 4 boxed
//   pipe   the power of Leonardo's rule: d^pipe of a limb is the sum over what it divides into
//   stout  how thick the last shoots are
// Whence: models of growth after Halle, Oldeman and Tomlinson 1978 (Rauh for maple, oak, pine and
// spruce, Massart for ginkgo, Troll for beech, lime and zelkova, Scarrone for horse chestnut); limb angles of
// black oak, aspen and weeping willow near those of Weber and Penn 1995; the pipe between
// 1.8 and 2.3 (Eloy 2011). All other numbers are assumed, read off how the trees look.
const names='bole lead limbs by side low high bend crook fork flat long lift hang wide under over pipe stout'.split(' ')
const table=`
platanus       .40 .30  7 1 6  52 24   6 .17 52 .10 .62  .10 0    .60 2.2 2.3  2.1 1.3
tilia          .20 .80 13 1 3  72 22 -26 .05 42 .50 .55  .05 0    .36 2.6 1.6  2.0  .9
aesculus       .20 .55 11 2 4  52 24 -34 .05 48 .20 .50  .85 0    .44 2.4 2.0  2.0 2.0
acer           .24 .35 11 2 4  50 18  10 .06 40 .20 .60  .32 0    .50 2.1 2.0  2.0 1
quercus        .24 .42  9 1 5  76 36   4 .30 64 .10 .62  .12 0    .50 2.6 2.5  2.1 1.3
fagus          .14 .75 14 1 3  54 22  -6 .04 44 .90 .60  .12 0    .42 2.4 1.9  2.0  .8
zelkova        .20 .05 13 1 3  32 10  -9 .05 26 .30 .55  .28 0    .74 1.3 2.2  2.0  .8
betula         .22 1   14 1 3  42 24 -24 .06 34 .20 .60 -.55 .15  .34 2.0 1.3  2.0  .6
populus        .06 1   18 1 2  24 12   6 .03 18 0   .55  .90 0    .40 3.0 1.5  2.0  .8
salix          .18 .12 10 1 4  46 18 -22 .10 42 .10 .55 -.95 .42  .62 3.6 2.0  2.0  .6
robinia        .30 .30  9 1 5  42 22   8 .27 54 .10 .55  .20 0    .70 1.7 3.0  2.1 1.1
prunus         .15 .04 10 1 4  54 26   4 .10 44 .10 .62  .30 0    .60 2.0 2.6  2.0 1.1
ginkgo         .20 1   14 1 3  62 38   8 .03 46 .20 .30  .35 0    .34 1.7 1.2  2.0 1.7
pinus          .64 .10 12 1 4  58 24 -12 .13 46 .70 .55  .30 0    .40 3.4 2.6  2.1 1.5
picea          .05 1   19 5 3  98 48 -10 .01 46 1   .50 -.12 .03  .07 1.4 1.05 2.0  .8
cedrus         .10 .92 17 1 3  88 62  -4 .07 48 1   .55  .02 0    .30 2.2 1.4  2.0 1
cupressus      .03 1   18 1 2  20 10   6 .02 18 0   .50  .90 0    .36 3.2 1.4  2.0  .7
taxus          .04 .40 14 1 3  48 16   6 .08 38 .20 .55  .30 0    .42 2.6 1.8  2.0  .9`
const read=row=>{const [name,...q]=row.trim().split(/\s+/);return [name,Object.freeze({name,...Object.fromEntries(names.map((k,i)=>[k,+q[i]]))})]}
export const habits=new Map(table.trim().split('\n').map(read))
// The others grow much as one of these does.
const like={}
for(const row of `zelkova ulmus celtis parrotia:robinia styphnolobium sophora gleditsia koelreuteria ailanthus toona platycarya tetradium melia paulownia
fagus carpinus ostrya ilex:quercus castanea juglans olea arbutus:acer fraxinus pyrus nyssa sorbus castanopsis machilus
tilia laurus ligustrum camphora cinnamomum corylus:platanus eucalyptus:ginkgo alnus liquidambar liriodendron
prunus cercis malus crataegus magnolia amelanchier cornus lagerstroemia morus citrus:taxus juniperus thuja
picea abies larix pseudotsuga tsuga metasequoia taxodium sequoia sequoiadendron cryptomeria chamaecyparis`.split(/:|\n/)){
 const [first,...rest]=row.trim().split(/\s+/)
 for(const name of rest)like[name]=first
}
const usual=['acer','betula','picea','prunus','acer']
// A tree is told by its genus, else by its kind. The slim poplar is the Lombardy
// one: a poplar that was measured to be broad is another, and grows like an ash.
export function habitOf(genus,kind=0,slender=0){
 const name=genus==='populus'&&slender>.2?'acer':like[genus]??genus
 return habits.get(name)??habits.get(usual[kind]??'acer')
}
// A plane or a lime whose crown is less than half as wide as its trunk would carry is cut back
// every few winters: short limbs that end in a fist, and a broom of straight shoots on each.
// Crowns of 7.1 and 5.7 m on a trunk of 20 cm are published (Moser-Reischl and others 2021), the power is assumed.
export const cutBack=(genus,trunk,radius)=>(genus==='platanus'||genus==='tilia')&&trunk>.12&&
 2*radius<.5*(genus==='tilia'?5.7:7.1)*(trunk/.1)**.6
export const pollard=Object.freeze({name:'pollard',bole:.3,lead:.06,limbs:7,by:1,side:6,low:58,high:28,bend:6,crook:.09,fork:26,flat:0,long:1,
 lift:.8,hang:0,wide:.62,under:2.4,over:2.4,pipe:2,stout:.9})
