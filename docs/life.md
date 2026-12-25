# People and traffic

Everybody in a street has a body that was measured, a way that comes from the map, and a reason to stand where they stand. Who they are is made up.

## From the map to somebody who walks

1. `dist/ways.js` lays the ways of whatever drives, sails or runs on rails, once for each map: lanes (`dist/lanes.js`), cycle strips, tram rails, canals (`dist/waterways.js`), and every place where two of them cross. `dist/footways.js` lays rounds for people beside the kerbs, `dist/walks.js` on paths, squares, steps and bridges. `dist/parking.js` fills the kerbs and car parks.
2. `dist/circulation.js` puts people on the crossings and rounds, `dist/company.js` says who walks with whom and what they take along, `dist/spots.js` who sits, stands and waits, `dist/rhythm.js` how many are out at that hour.
3. `dist/traffic.js` moves everybody eight times a second and keeps them apart, `dist/driving.js` does it for vehicles. `dist/traffic-time.js` keeps some of the moments, so that any second can be reached without playing the film up to it.
4. `dist/people.js` builds a body (`dist/bodies.js`) with clothes (`dist/wardrobe.js`) and bends it: walking (`dist/gait.js`, `dist/strides.js`), or sitting, holding and steering (`dist/postures.js`). `dist/vehicles.js` draws a vehicle, `dist/dogs.js` a dog. `dist/actors.js` puts all of it into the world that the light travels through.

## What is measured and what is assumed

| | Measured or published | Assumed |
| --- | --- | --- |
| Bodies | 6,068 adults of ANSUR II, children by the CDC growth charts | who of them is met |
| Walking | joint angles of 24 people at .68 to 1.96 m/s | arms, head |
| Groups | how many walk together, how far apart and how fast | who they are to one another |
| How many are out | counted hours of Melbourne and New York | that other cities have the same day |
| Vehicles | the size of each kind. `source` in its row says whose, and which of the numbers are assumed | their drawings. No maker is named or shown |
| Dipped beams | the limits of UN Regulation 112 on a screen, 10 lux at 50 m on the near side | their shape between the points of the table |
| What drives where | colours of private cars, by country | the share of each kind |
| Ways | streets, lanes, directions, crossings, signals, rails, canals | which way somebody takes |

## The rules of the road

- A vehicle is a function of how far it has come on its way. It cannot slide sideways, its front wheels point where it goes, and each wheel turns by the way that it has covered itself.
- Nobody enters a place that others cross without a permit, and nobody gets one before there is room for the whole vehicle behind it. A permit of a bus ends at its stop.
- Whoever has waited for more than 8 seconds may ask, and those who came later stay out of the place that was asked for. Whoever lacks only the room behind that place asks after 40 seconds: until then the others may as well use it.
- On a roundabout with several lanes, whoever goes further round drives further inside.
- Nobody lets somebody go first who waits for them. That would be a ring in which everybody waits for good.
- In a bend something long comes over into the lane beside its own. Whoever is beside it there stays behind it.
- Whoever is parked at a kerb leaves three metres of the street free for others.
- No lane, cycle path, rail or canal leads through anything that the map has: what stands in one is moved beside it (`besideLanes` in `dist/things.js`).
- A round leads around things, walls, fences, hedges and people who stand or sit. Where a path of the map goes through a wall, the wall is open.
- A boat turns about a point a third of its length behind the bow, and no faster than 20 degrees in a second. Both are assumed.
- On a bridge that slopes a vehicle tilts with the road, each axle on it, and so does every part of a long bus. Whoever walks on steps or on a bridge stays on them. Nobody stops there to talk, and nobody pushes a pram, a wheelchair or a rollator over steps.
- At night a car lights the road with dipped beams (`optics/beams.wgsl`, one text for both kernels). The edge of the light rises to the near side, so where people drive on the left it is the other way round. A picture has the twelve nearest pairs at most, and four pairs of stop lamps.
- People go first on a zebra. Whoever has waited at a kerb goes in front of a vehicle that is stuck itself.
- Two people who meet pass on the side of the road that their city drives on, one of them gives way at a narrow place, and those who belong together go one behind the other there. Prams and suitcases are only taken where they can be turned round and where two can pass.

## Who works all this out, and when

Moving 700 people and vehicles for one step takes longer than the page has for a picture. So the page does as little of it as it can:

- The thread that builds a city (`dist/district-worker.js`) also works out the steps of its traffic, up to four seconds ahead. The page only draws the time between two steps. If a step is late, or there is no such thread, the page works it out itself. It is the same step to the last bit.
- Whoever drops something into the street changes what comes after, not what was before. The new course branches off there, and only the steps since then are worked out again.
- Another hour has other people, and a past of its own. While that is worked out, those of before stay in the picture. A photo always waits for the right ones.
- In a moving picture, clothes and faces are made for a few people at a time, the nearest first. For a fraction of a second the others are plain figures.
- Whoever is outside a moving picture is drawn coarser and moves an arm or a leg only every eighth picture, and whoever is tiny in it every third. If somebody is outside it and so far away that a metre is less than 8 of the 3,840 points of a film's long side, they are left out until the picture rests. A shadow that falls into the picture belongs to somebody who counts as inside.

## Add to it

| To add | Write a row in | Test |
| --- | --- | --- |
| A vehicle | `vehicles` in `dist/vehicles.js`, at the end, with its published size | `vehicles` |
| Something that is only made, never met (`scene.made`, kind `vehicle`) | the same row, its other names in `dist/made-vehicles.js` | `vehicles-more` |
| What drives in a city | `fleets` in `dist/fleets.js` | `fleets` |
| A breed of dog | `breeds` in `dist/dogs.js` | `company` |
| Something to push, pull or lead | `outings` in `dist/company.js` | `company` |
| Clothes, hair, uniforms | `dist/wardrobe.js` | `bodies` |
| A way to sit, stand or hold | `dist/postures.js` | `spots`, `vehicles` |

## Limits

- Nobody goes in or out of a house, a shop or a bus. Whoever is inside was there before.
- Nobody overtakes on the road, and lanes are only changed where one street joins another.
- For those who drive, a road that passes under a bridge crosses the one on it, and nobody walks over a bridge where a carriageway lies below it.
- At the busiest hour a queue can stand for several phases of a light, as in life. In ten minutes of a full Paris at half past five, an articulated bus stood for 163 seconds, the longest of all vehicles, and somebody on foot for 61. At the worst moment a third of the vehicles had not moved for 45 seconds, and in the slowest minute they still got 115 metres further on the average. Nobody touched anybody.
- In an alley full of posts it takes patience to get past one another. In 256 invented alleys, as full as Crowd allows, somebody stood for 66 seconds at most.
- A driver's back may be up to 12 cm off the backrest.

## Check it

```sh
for t in bodies gait company vehicles fleets journeys drivers rounds flow spots canals paths \
 kerbside free-ways live-bridges traffic traffic-ahead traffic-seek traffic-worker address-traffic \
 crowd-coverage crowd-pictures; do node tests/$t.mjs || break; done
```

`SECONDS=600 node tests/flow.mjs` runs ten minutes in all six cities and says who stood the longest, where and since when. `CITY=paris` picks one, `HOUR=17.5` the hour, `FULL=1` fills the streets and `FULL=1.5` is as many as Crowd and Traffic allow.
