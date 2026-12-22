// Bundled map origins and their original procedural seeds. A starting
// street view, an atlas pin and a flight all use these same extracts.
export const spots=[
 ['Shibuya','tokyo',35.65952,139.70033,20.5],
 ['Pike Place','seattle',47.60970,-122.34060,20.5],
 ['Times Square','nyc',40.75755,-73.98571,21.5],
 ['Étoile','paris',48.87384,2.295,18.5],
 ['Westminster','london',51.50085,-.12120,8.5],
 ['Rialto','venice',45.43795,12.33547,19.3]
];
export const citySeed=(lat,lon)=>1+Math.abs(Math.trunc(lat*4242+lon*2124))%14000000
export const citySeeds=new Map(spots.map(([,key,lat,lon])=>[key,citySeed(lat,lon)]))
