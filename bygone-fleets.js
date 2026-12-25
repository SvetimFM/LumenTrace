// What drove in a city in another year, and what may drive there one day. fleets.js reads
// this when a map has a year. Rows are periods: from, until, how much traffic there is where
// today's is 1, how much of the kerb is taken by parked ones, how much of that by
// motorcycles side by side, and what is met there: 'kind share [colours]', as in fleets.js.
//
// Every share, every colour and every amount of traffic here is an assumption. What it leans
// on says `source`: counted registrations and licences where I had them, and otherwise
// general knowledge of the place. `like` takes the list of today and changes the share of
// some kinds by a factor. Between two periods the one fades into the other over eight years,
// and no kind is drawn before its own first year or after its last one.
import {bygone,FIRST} from './bygone-vehicles.js?v=21db25e10399'
import {vehicles,vehicleId} from './vehicles.js?v=21db25e10399'
const {max,min}=Math

// From these years the kinds of today are met. Shapes of a class, so give or take some
// years. All assumed, but for tokyo-cab (on sale from October 2017), e-scooter (rented out
// in cities from 2018) and mail-truck (delivered from 1987).
export const since={cab:1996,'small-car':1994,saloon:1996,estate:1995,crossover:1998,coupe:1996,van:1996,'city-car':1998,hatchback:1995,'kei-car':1998,'large-suv':1995,
 pickup:1992,'small-van':1997,minibus:1996,'london-cab':1998,'tokyo-cab':2017,'mail-truck':1987,'step-van':1980,'box-truck':1982,'refuse-truck':1986,'fire-engine':1990,ambulance:1994,
 'police-car':1995,'city-bus':1996,'articulated-bus':1994,'double-decker':2001,streetcar:1994,motorcycle:1972,scooter:1986,bicycle:1984,'cargo-bicycle':2008,'e-scooter':2018,
 vaporetto:1881,gondola:1700,'water-taxi':1930,'cargo-boat':1948,sandolo:1700,'kei-truck':1991,'ambulance-box':1988,'police-suv':2012,'transit-bus':1998,
 // The year of the model that the row follows. Where it follows no single one, the year is assumed.
 helicopter:1977,airliner:1988,'light-aircraft':1956,'metro-train':2006,'high-speed-train':2007,ferry:2014,'harbour-ferry':1964,convertible:2015,'vintage-car':1927,'fifties-car':1959,
 'sixties-small-car':1957,'sports-car':2017,campervan:1950,limousine:2015,'racing-car':2022,'steam-engine':1934,tractor:1946,'ladder-truck':1995,'tow-truck':1999,'concrete-mixer':1990,
 tipper:1996,'articulated-lorry':1996,tanker:1996,excavator:1992,'mobile-crane':2005,'tower-crane':1960,forklift:2007,'auto-rickshaw':1990,'penny-farthing':1871,'sailing-boat':1970,
 tugboat:2008,'cable-car':1906,'school-bus':1985}
// Whether there is such a vehicle in a year.
export const drives=(row,year)=>(row.from??since[row.name]??0)<=year&&year<=(row.to??Infinity)

const mv200='FHWA table MV-200: of all motor vehicles registered in the United States '
const jama='JAMA, Motor Vehicle Statistics of Japan 2020: '
const hansard='London licensed 5,329 hansoms, 3,768 four-wheelers and 1,508 motor cabs in 1908 (Hansard, 19 July 1909). '
const guess='Shares are assumed. '
// Lists that several places share.
const carts='cart 14, dray 8, horse-van 12, handcart 8'
export const periods={
 Paris:[
  {from:1850,to:1899,traffic:.7,kerb:.05,kinds:`growler 24, brougham 12, hansom 1, ${carts}, roadster 5`,bus:'horse-bus',
   source:guess+'More than ten thousand cabs in 1900 (Papayanis, as cited by Wikipedia), hansoms were rare in Paris.'},
  {from:1900,to:1914,traffic:.75,kerb:.05,kinds:`growler 24, brougham 9, ${carts}, roadster 9, motor-1905 6, taxi-1925 5`,bus:'horse-bus',tram:'tram-1900 e4dcc6+7a1f1c 2f4a2c+e9dfc4',
   source:guess+'The last horse omnibus ran on 12 January 1913 (Ville de Paris). More than 90,000 people of Paris had a bicycle in 1900 (BnF).'},
  {from:1915,to:1929,traffic:.8,kerb:.12,kinds:'taxi-1925 24, touring-car 16, sedan-1925 14, motor-1905 2, lorry-1935 8, horse-van 7, cart 8, dray 4, handcart 5, roadster 11',bus:'bus-1930 2c5a44+e4d9b8, bus-platform',tram:'tram-1925 2f4a2c+e9dfc4',
   source:guess+'Carts with horses still brought coal, ice and milk.'},
  {from:1930,to:1949,traffic:.75,kerb:.25,kinds:'taxi-1925 13, sedan-1925 10, sedan-1935 27, lorry-1935 9, panel-van-1950 5, cart 3, dray 2, handcart 3, roadster 26, rear-engine-car 3',bus:'bus-platform',tram:'tram-1925 2f4a2c+e9dfc4',
   source:guess+'The last trams of the city ran in 1937 (Ville de Paris).'},
  {from:1950,to:1969,traffic:.95,kerb:.75,bays:.08,kinds:`rear-engine-car 24, saloon-1955 30 101114 101114 101114 8f9296 c9bf9a 6f7f86 2f3a4a 3a2a24, sedan-1935 7 101114 101114 1c2436, sedan-1955 .6, panel-van-1950 11 8a8f92 8a8f92 23406b 2f4a2c e4dcc6, lorry-1935 4,
    scooter-1955 7, moped 8 8a8f92 23406b 101114, roadster 8, cart .4`,bus:'bus-platform',
   source:guess+'About 4.5 million cars drove in all of France in 1959 (INSEE, as cited by Credoc).'},
  {from:1970,to:1989,traffic:1.35,kerb:.95,bays:.1,kinds:'city-car-1983 22, hatchback-1983 24, saloon-1983 21, saloon-1955 4, rear-engine-car 3, van-1983 11 f1f1ee f1f1ee dfe3e6 c9bf9a, box-truck 3 f1f1ee 27508c e0a72c, moped 5 101114 23406b 8a8f92, scooter-1955 1, motorcycle 4, roadster 2',bus:'bus-1980',
   source:guess+'Two cars in three were small ones.'},
  {from:1990,to:2004,traffic:1.4,kerb:.9,bays:.12,like:{crossover:.15,'e-scooter':0,'cargo-bicycle':.2,bicycle:.35,saloon:1.4,estate:1.2},kinds:'hatchback-1983 8, city-car-1983 6, saloon-1983 7',bus:'bus-1980 1, city-bus 2 e6eef0 7fc3b4',shades:true,source:guess+'The list of today with fewer high cars and bicycles.'},
 ],
 London:[
  {from:1850,to:1899,traffic:.8,kerb:.05,kinds:`hansom 25, growler 14, brougham 10, ${carts}, roadster 4`,bus:'horse-bus',source:guess+hansard+'3,623 horse omnibuses in 1903.'},
  {from:1900,to:1914,traffic:.85,kerb:.05,kinds:`hansom 17, growler 12, brougham 7, ${carts}, roadster 7, motor-1905 5, taxi-1925 7`,bus:'horse-bus 3, open-top-bus 2',tram:'tram-1900 7a1f1c+e9dfc4',
   source:guess+hansard+'88 of 100 vehicles of the trades had horses in 1913 (Commercial Motor, 15 January 1914).'},
  {from:1915,to:1929,traffic:.85,kerb:.1,kinds:'taxi-1925 19 101114+101114 101114+c9a227 23406b+101114, touring-car 14, sedan-1925 14, lorry-1935 12, horse-van 9, cart 8, dray 6, handcart 3, roadster 14, hansom .4',bus:'open-top-bus',tram:'tram-1900 7a1f1c+e9dfc4',
   source:guess+'Open upper decks were the rule until the middle of the twenties.'},
  {from:1930,to:1949,traffic:.75,kerb:.12,kinds:'taxi-1925 13 101114+101114, sedan-1925 9, sedan-1935 28 101114 101114 1c2436 2a3a2c 4a1a1c, lorry-1935 12, panel-van-1950 5, horse-van 3, dray 3, cart 3, roadster 24',bus:'double-decker-1950, bus-1930 a81c1a+e9dfc4',tram:'tram-1925 7a1f1c+e9dfc4',
   source:guess+'Petrol was rationed from 1939 to 1950.'},
  {from:1950,to:1969,traffic:.85,kerb:.35,bays:.03,kinds:'cab-1958 17, saloon-1955 32, rear-engine-car 5, sedan-1935 9 101114 101114 1c2436 2a3a2c, panel-van-1950 11, lorry-1935 7, scooter-1955 4, roadster 14, dray .4',bus:'double-decker-1950',tram:'tram-1925 7a1f1c+e9dfc4',
   source:guess+'The last trams ran in July 1952.'},
  {from:1970,to:1989,traffic:1.2,kerb:.5,bays:.05,kinds:'cab-1958 17, saloon-1983 27, hatchback-1983 23, city-car-1983 9, saloon-1955 3, van-1983 10, box-truck 4 f1f1ee 27508c b3261e, motorcycle 4, roadster 2, bicycle 1',bus:'double-decker-1950',source:guess+'General knowledge of the city.'},
  {from:1990,to:2004,traffic:1.2,kerb:.45,bays:.06,like:{crossover:.2,'large-suv':.5,'e-scooter':0,'cargo-bicycle':0,bicycle:.4,'london-cab':.6},kinds:'cab-1958 7, hatchback-1983 7, saloon-1983 6',bus:'double-decker-1950 2, double-decker 3 c8201c',shades:true,source:guess+'The list of today with fewer high cars and bicycles.'},
 ],
 'New York':[
  {from:1850,to:1899,traffic:.8,kerb:.08,kinds:`hansom 9, growler 7, brougham 11, ${carts}, roadster 5`,bus:'horse-bus',tram:'tram-1900 c9a227+f0e6cc 7a1f1c+e9dfc4',source:guess+'General knowledge of the city: goods outnumbered people on wheels.'},
  {from:1900,to:1914,traffic:.85,kerb:.08,kinds:`hansom 8, growler 5, brougham 8, ${carts}, roadster 4, motor-1905 9, touring-car 7, taxi-1925 5`,bus:'horse-bus 1, open-top-bus 1 2f4a2c+e9dfc4',tram:'tram-1900 c9a227+f0e6cc 7a1f1c+e9dfc4',
   source:guess+mv200+'8,000 in 1900. 38,000 automobiles in the city in 1912.'},
  {from:1915,to:1929,traffic:1,kerb:.35,kinds:'touring-car 27, sedan-1925 26, taxi-1925 17 c9a227+101114 7a1f1c+101114 23406b+c9a227 1f3a2a+c9a227, lorry-1935 13, horse-van 4, dray 3, cart 3, roadster 1.5',bus:'open-top-bus 2f4a2c+e9dfc4, bus-1930',tram:'tram-1925 7a1f1c+e9dfc4 c9a227+e9dfc4',
   source:guess+mv200+'17,481,001 were cars and 2,569,734 trucks in 1925.'},
  {from:1930,to:1949,traffic:.95,kerb:.55,kinds:'sedan-1935 43, sedan-1925 11, taxi-1925 11 e0a81c+101114 c9a227+101114 7a1f1c+101114 e4dcc6+7a1f1c, lorry-1935 13, panel-van-1950 7, cab-1955 6, sedan-1955 5, dray .6, horse-van .8, roadster 1',bus:'bus-1930',tram:'tram-1925 7a1f1c+e9dfc4 c9a227+e9dfc4',
   source:guess+'13,566 licensed taxis from 1937.'},
  {from:1950,to:1969,traffic:1,kerb:.8,kinds:'sedan-1955 47, cab-1955 21, sedan-1935 7, rear-engine-car 1.5, saloon-1955 1, lorry-1935 9, panel-van-1950 9, step-van 1, scooter-1955 .4, roadster .6',bus:'bus-1950 2c5a44+e9dfc4 2c5a44+e9dfc4 8f1f1c+e9dfc4',tram:'tram-1925 7a1f1c+e9dfc4',
   source:guess+mv200+'52,144,739 were cars and 10,288,804 trucks in 1955. 11,787 licensed taxis.'},
  {from:1970,to:1989,traffic:1.05,kerb:.85,bays:.01,kinds:'full-size-1983 33, cab-1983 19, cab-1955 4 e8b01c, saloon-1983 14, hatchback-1983 8, sedan-1955 3, step-van 5 5a3a22 f4f4f1 e9e4d6, box-truck 8 f1f1ee 27508c b3261e e0a72c, van-1983 4, motorcycle 1, bicycle 1.6',bus:'bus-1980 e4e4de+27508c',
   source:guess+mv200+'127,885,193 were cars and 43,210,200 trucks, vans among them, in 1985.'},
  {from:1990,to:2004,traffic:1.05,kerb:.65,bays:.02,like:{crossover:.3,saloon:1.4,'e-scooter':0,'cargo-bicycle':0,bicycle:.5,cab:.5},kinds:'cab-1983 13, full-size-1983 9, saloon-1983 7',bus:'bus-1980 1 e9eef2, transit-bus 2 e9eef2 e9eef2 2a5fa8',shades:true,source:guess+'The list of today with fewer high cars and bicycles.'},
 ],
 Seattle:[
  {from:1850,to:1899,traffic:.3,kerb:.08,kinds:`brougham 7, growler 5, ${carts}, roadster 6`,bus:'horse-bus',tram:'tram-1900',source:guess+'General knowledge of towns of the west.'},
  {from:1900,to:1914,traffic:.4,kerb:.1,kinds:`brougham 6, growler 4, ${carts}, roadster 5, motor-1905 9, touring-car 14`,tram:'tram-1900',bus:'horse-bus 1, open-top-bus .2',source:guess+mv200+'8,000 in 1900.'},
  {from:1915,to:1929,traffic:.6,kerb:.35,kinds:'touring-car 41, sedan-1925 27, taxi-1925 5 c9a227+101114, lorry-1935 13, horse-van 3, cart 3, roadster 2',bus:'bus-1930',tram:'tram-1925 c9702a+e9dfc4 2f4a2c+e9dfc4',source:guess+mv200+'17,481,001 were cars and 2,569,734 trucks in 1925.'},
  {from:1930,to:1949,traffic:.65,kerb:.5,kinds:'sedan-1935 52, sedan-1925 14, sedan-1955 7, taxi-1925 3 c9a227+101114, lorry-1935 13, panel-van-1950 7, roadster 1.5',bus:'bus-1930',tram:'tram-1925 c9702a+e9dfc4',source:guess+'The streetcars of Seattle ran until 1941.'},
  {from:1950,to:1969,traffic:.8,kerb:.7,kinds:'sedan-1955 62, cab-1955 4, sedan-1935 9, rear-engine-car 4, lorry-1935 9, panel-van-1950 8, step-van 1, roadster 1',bus:'bus-1950',source:guess+mv200+'52,144,739 were cars and 10,288,804 trucks in 1955.'},
  {from:1970,to:1989,traffic:1,kerb:.75,bays:.01,kinds:'full-size-1983 29, saloon-1983 25, hatchback-1983 15, city-car-1983 3, rear-engine-car 1.5, sedan-1955 3, cab-1983 3, step-van 3 5a3a22 f4f4f1, box-truck 5 f1f1ee 27508c b3261e, van-1983 7, motorcycle 2, bicycle 1.5',bus:'bus-1980 e4e4de+27508c',
   source:guess+mv200+'127,885,193 were cars and 43,210,200 trucks, vans among them, in 1985.'},
  {from:1990,to:2004,traffic:1,kerb:.75,bays:.02,like:{crossover:.35,saloon:1.3,'e-scooter':0,'cargo-bicycle':0,bicycle:.5},kinds:'full-size-1983 5, saloon-1983 9, hatchback-1983 4',bus:'bus-1980 1 e9eef2, transit-bus 2 2c7f86 e0b12f',shades:true,source:guess+'The list of today with fewer high cars and bicycles.'},
 ],
 Tokyo:[
  {from:1850,to:1899,traffic:.3,kerb:.05,kinds:'rickshaw 46, handcart 30, cart 14, dray 1, brougham 1, roadster 1',bus:'horse-bus',source:guess+'Rickshaws from 1870 on, some ten thousands of them in Tokyo within a few years.'},
  {from:1900,to:1914,traffic:.4,kerb:.06,kinds:'rickshaw 38, handcart 27, cart 15, brougham 1, roadster 15, motor-1905 1.5',bus:'horse-bus',tram:'tram-1900 c9a227+f0e6cc 7a1f1c+e9dfc4',source:guess+'All of Japan had 57,000 bicycles in 1901 and more than 400,000 in 1912.'},
  {from:1915,to:1929,traffic:.5,kerb:.08,kinds:'roadster 38, handcart 16, rickshaw 11, cart 11, taxi-1925 11 101114+101114, touring-car 5, sedan-1925 4, lorry-1935 5',bus:'bus-1930 2c5a44+e9dfc4 23406b+e9dfc4',tram:'tram-1925 c9a227+e9dfc4 2f4a2c+e9dfc4',source:guess+'Rickshaws lost three quarters of their number from 1925 to 1935 while bicycles doubled.'},
  {from:1930,to:1949,traffic:.45,kerb:.08,kinds:'roadster 42, handcart 12, rickshaw 2, cart 8, taxi-1925 13 101114+101114, sedan-1935 7 101114, lorry-1935 9',bus:'bus-1930 23406b+e9dfc4 2c5a44+e9dfc4',tram:'tram-1925 c9a227+e9dfc4 2f4a2c+e9dfc4',source:guess+jama+'25,533 cars, 72,908 trucks and 28,500 three-wheelers in all of Japan at the end of 1945.'},
  {from:1950,to:1969,traffic:.55,kerb:.12,bays:.08,kinds:'three-wheeler 21, saloon-1955 23 101114 101114 c9bf9a 6f7f86 8a8f92, rear-engine-car 7, lorry-1935 9, sedan-1955 2, sedan-1935 4 101114, panel-van-1950 3, scooter-1955 6, moped 8, roadster 19, handcart 1.5',bus:'bus-1930 23406b+e9dfc4 2c5a44+e9dfc4, bus-1950 23406b+e4e4de 2c5a44+e9dfc4',tram:'tram-1925 c9a227+e9dfc4',
   source:guess+jama+'153,325 cars, 250,988 trucks and 429,491 three-wheelers at the end of 1955, and 1,028,083 motorcycles and scooters.'},
  {from:1970,to:1989,traffic:1.1,kerb:.2,bays:.15,kinds:'tokyo-cab-1983 19, saloon-1983 25 f1f1ee f1f1ee f1f1ee f1f1ee b9bdc0 8a8f92 23304a c9bf9a 5a1a1e, city-car-1983 10 f1f1ee f1f1ee c23a24 b9bdc0 c9b23a, hatchback-1983 8 f1f1ee f1f1ee c23a24 b9bdc0 23406b, van-1983 13, box-truck 6 27508c f1f1ee 2f6f4a, moped 11, motorcycle 3, bicycle 5, roadster 1',
   bus:'bus-1980 e4e4de+c9702a e4e4de+2c6a4a',tram:'tram-1925 e4dcc6+c9702a',source:guess+jama+'27,844,580 cars and 17,139,806 trucks at the end of 1985, and 18,180,409 motorcycles, 14.6 million of them up to 50 cc.'},
  {from:1990,to:2004,traffic:1.1,kerb:.15,bays:.15,like:{crossover:.2,minibus:1.2,'kei-car':.7,saloon:1.8},kinds:'tokyo-cab-1983 17, saloon-1983 10, moped 5',bus:'bus-1980 1 e4e4de+2c6a4a, city-bus 2 f2efe4 2f7a4f dfe9ef',shades:true,source:guess+'The list of today with other taxis and fewer high cars.'},
  {from:2005,to:2017,traffic:1.05,kerb:.13,bays:.15,like:{'tokyo-cab':0},kinds:'tokyo-cab-1983 16',source:guess+'The list of today with the taxis of before.'},
 ],
 Venice:[
  {from:1850,to:1929,traffic:.9,moor:.6,water:'gondola 52, sandolo 48 2a2320+7a5a34 3f6b4a+f4efe2 7a5a34+4a3a24',bus:'vaporetto e4dcc6+7a5a34',moored:'sandolo 5 2a2320+7a5a34 7a5a34+4a3a24 3f6b4a+f4efe2, gondola 1',source:guess+'Steamers have run as water buses since 1881.'},
  {from:1930,to:1959,traffic:.9,moor:.6,water:'gondola 40, sandolo 38 3f6b4a+f4efe2 7a5a34+4a3a24 27508c+f4efe2, water-taxi 10 7a3a1a, cargo-boat 12 2f5f8d 3f6b4a 7a5a34',bus:'vaporetto e4dcc6+7a5a34',moored:'sandolo 6 3f6b4a+f4efe2 7a5a34+4a3a24, cargo-boat 2 3f6b4a 7a5a34',source:guess+'General knowledge of the city.'},
  {from:1960,to:2004,traffic:1,like:{},source:guess+'The boats of today.'},
 ],
 Italy:[
  {from:1850,to:1914,traffic:.6,kerb:.05,kinds:`growler 21, brougham 9, ${carts}, handcart 8, roadster 6, motor-1905 3`,bus:'horse-bus',tram:'tram-1900',source:guess+'General knowledge of towns of the south.'},
  {from:1915,to:1949,traffic:.45,kerb:.1,kinds:'sedan-1935 22, sedan-1925 12, touring-car 12, taxi-1925 9, lorry-1935 8, cart 9, dray 3, handcart 5, roadster 28',bus:'bus-1930 2f4a2c+e9dfc4',tram:'tram-1925 2f4a2c+e9dfc4',source:guess+'General knowledge of towns of the south.'},
  {from:1950,to:1969,traffic:.7,kerb:.5,bays:.25,kinds:'rear-engine-car 38, saloon-1955 15, panel-van-1950 5, three-wheeler 6 8aa0a8 7a8f6a, lorry-1935 4, scooter-1955 27, moped 3, roadster 9',bus:'bus-1950 2f4a2c+7f9f5a',tram:'tram-1925 2f4a2c+7f9f5a',source:guess+'Motor scooters were the car of many after 1946.'},
  {from:1970,to:1989,traffic:1.1,kerb:.9,bays:.2,kinds:'city-car-1983 36, hatchback-1983 19, saloon-1983 11, rear-engine-car 8, van-1983 6, box-truck 2 f1f1ee 27508c, scooter-1955 12, moped 6, motorcycle 3',bus:'bus-1980 e2601f',tram:'tram-1925 e2601f',source:guess+'General knowledge of towns of the south.'},
  {from:1990,to:2004,traffic:1.1,kerb:.9,bays:.25,like:{crossover:.15,bicycle:.7},kinds:'city-car-1983 9, hatchback-1983 6',bus:'bus-1980 1 e2601f, city-bus 2 e2601f dfe3e6',shades:true,source:guess+'The list of today with fewer high cars.'},
 ],
 Elsewhere:[
  {from:1850,to:1914,traffic:.5,kerb:.05,kinds:`growler 17, brougham 9, ${carts}, handcart 6, roadster 8, motor-1905 3`,bus:'horse-bus',tram:'tram-1900',source:guess+'General knowledge of European towns.'},
  {from:1915,to:1949,traffic:.5,kerb:.12,kinds:'sedan-1935 24, sedan-1925 13, touring-car 11, taxi-1925 8, lorry-1935 9, horse-van 3, cart 6, dray 3, handcart 3, roadster 24',bus:'bus-1930',tram:'tram-1925',source:guess+'General knowledge of European towns.'},
  {from:1950,to:1969,traffic:.7,kerb:.45,bays:.05,kinds:'saloon-1955 32, rear-engine-car 27, sedan-1935 5, panel-van-1950 7, lorry-1935 7, scooter-1955 6, moped 5, roadster 15',bus:'bus-1950',tram:'tram-1925',source:guess+'General knowledge of European towns.'},
  {from:1970,to:1989,traffic:1,kerb:.65,bays:.05,kinds:'saloon-1983 31, hatchback-1983 25, city-car-1983 15, saloon-1955 3, rear-engine-car 4, van-1983 9, box-truck 4 f1f1ee 27508c b3261e, moped 3, motorcycle 3, bicycle 4',bus:'bus-1980',tram:'tram-1925',source:guess+'General knowledge of European towns.'},
  {from:1990,to:2004,traffic:1.05,kerb:.65,bays:.05,like:{crossover:.2,estate:1.3},kinds:'saloon-1983 9, hatchback-1983 8, city-car-1983 4',bus:'bus-1980 1 e9eef2, city-bus 2 e9eef2 b3261e 27508c',shades:true,source:guess+'The list of today with fewer high cars.'},
 ],
}
// The years that are drawn with the list of today as it is.
const now=[2018,2034]
const lately={from:2005,to:2017,traffic:1.05,like:{crossover:.75,'e-scooter':0},source:guess+'The list of today with somewhat fewer high cars.'}
// Small, electric, more of it on two wheels and on rails. New cars in the European Union have
// to be free of exhaust from 2035 on (regulation 2023/851). The rest is a guess.
const ahead={from:2035,to:Infinity,traffic:.75,like:{'large-suv':.25,crossover:.55,pickup:.4,coupe:.6,saloon:.8,'city-car':2.4,'small-car':1.3,'kei-car':1.5,bicycle:2.6,'cargo-bicycle':3.5,'e-scooter':1.8,motorcycle:.5,van:.7},
 source:'A guess: smaller cars, more bicycles and buses. New cars in the European Union have no exhaust from 2035 on (regulation 2023/851).'}
export const rowsOf=name=>{
 const own=periods[name]??periods.Elsewhere
 return [...own,...(own.at(-1).to<lately.from?[lately]:[]),{from:now[0],to:now[1],traffic:1,like:{},source:'fleets.js?v=21db25e10399'},ahead]
}
export const asToday=year=>!(year<now[0]||year>now[1])

const lists=['kinds','bus','tram','water','moored']
// 'kind share [colours]' as a map of kind to [share, coats], shares counting up to one.
const listed=text=>{
 const out=new Map()
 for(const t of (text??'').split(',').map(t=>t.trim().split(/\s+/)))if(t[0]){
   const [kind,...rest]=t,share=rest[0]?.length<5&&Number.isFinite(+rest[0])?+rest.shift():1
   out.set(kind,[share+(out.get(kind)?.[0]??0),rest])
 }
 return out
}
// The list of one period, less what there was not yet in that year or no more.
function met(row,list,today,year){
 const all=new Map()
 if(row.like)for(const [kind,[share,coats]] of listed(today[list]))all.set(kind,[share*(row.like[kind]??1),coats])
 // Lists of buses and trams that a period has itself replace those of today.
 if(row[list]&&list!=='kinds')all.clear()
 for(const [kind,q] of listed(row[list]))all.set(kind,q)
 for(const [kind,[share]] of all)if(!(share>0)||!drives(vehicles[vehicleId(kind)],year))all.delete(kind)
 const sum=[...all.values()].reduce((n,[w])=>n+w,0)
 for(const [kind,[w,coats]] of all)all.set(kind,[w/sum,coats])
 return all
}
// The fleet of a place in a year: numbers, and lists of [{id,row,coats},share] in shares of
// one. today: the row of fleets.js that the place has.
export function fleetIn(today,year){
 bygone()
 const rows=rowsOf(today.name),n=max(0,rows.findIndex(r=>year<=r.to)),one=rows[n]
 // Four years before and after a border both are met.
 const next=n+1<rows.length&&year>one.to-4?[rows[n+1],(year-one.to+4)/8]:n&&year<one.from+4?[rows[n-1],(one.from+4-year)/8]:[one,0],[other,k]=next
 const mix=key=>(one[key]??today[key]??0)*(1-k)+(other[key]??today[key]??0)*k
 const out={name:today.name,year,paint:today.paint,at:today.at,shades:!!one.shades,from:one.source,traffic:mix('traffic'),kerb:mix('kerb'),bays:mix('bays'),moor:mix('moor')}
 for(const list of lists){
   const a=met(one,list,today,year),b=k?met(other,list,today,year):new Map(),share=a.size&&b.size?k:a.size?0:1
   const rowsHere=[...new Set([...a.keys(),...b.keys()])].map(kind=>{
     const [w,coats]=a.get(kind)??[0],[v,others]=b.get(kind)??[0],id=vehicleId(kind),row=vehicles[id]
     // What is older than the list of today has colours of its own.
     const paint=coats??others
     return [{id,row,coats:(paint.length?paint:row.colours?.split(' ')??[]).map(c=>c.split('+')).map(c=>id>=FIRST&&c.length<2?[c[0],c[0]]:c)},w*(1-share)+v*share]
   }).filter(([,w])=>w>0)
   out[list]=rowsHere.length?rowsHere:null
 }
 return out
}
// How much drives there where today's traffic is 1.
export const trafficIn=(today,year)=>asToday(year)?1:fleetIn(today,year).traffic
// How loud a vehicle is where a car of today is 1, and what it sounds like. Whatever burns
// petrol today is assumed to be electric later on: half of it in 2035, nearly all in 2050.
export const electricIn=year=>year<=2026?0:year<2035?.5*(year-2026)/9:min(.97,.5+.47*(year-2035)/15)
export function soundOf(row,year,seed=0){
 const plain=row.plan==='cycle'&&row.top||row.plan==='cart'||row.name==='gondola'||row.name==='sandolo'
 const voice=row.voice??(plain?'none':row.plan==='tram'?'rail':'engine'),loud=row.loud??(plain?.1:{truck:1.6,bus:1.6,tram:1.5,boat:1.2}[row.plan]??1)
 return voice==='engine'&&seed<electricIn(year)?{voice:'electric',loud:.45*loud}:{voice,loud}
}
