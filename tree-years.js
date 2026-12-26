// How old a tree is in another year. Nobody has mapped when a street tree was
// planted: that it grew up, was felled and planted anew is assumed, for each tree
// at its own time. A street tree gets 60 to 110 years old, one in a park older.
import {NOW} from './stood.js?v=1f299a82ae99'
// When a town began to plant trees along its streets.
const first={Paris:1840,London:1862,'New York':1868,Seattle:1908,Tokyo:1907,Venice:1810,'*':1885}
const {exp,floor,min}=Math
// Half as high after 17 years, nine tenths after 55.
const grown=age=>1-exp(-(age+2.5)/24)
// How high it is in `year`, as a share of its height today. 0: not there yet.
// u: a number of its own from 0 to 1.
export function treeIn(year,name,u,street=true){
 if(!year||year===NOW)return 1
 const life=street?60+50*((u*7.31)%1):120+90*((u*7.31)%1),now=(.12+.8*u)*life,age=now+year-NOW
 // None is older than the first planting of its town, so an early street has saplings.
 const old=year-(first[name]??first['*'])-floor(12*((u*3.17)%1))
 if(street&&old<0)return 0
 return grown(min(((age%life)+life)%life,street?old:Infinity))/grown(now)
}
