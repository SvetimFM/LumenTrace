# The city as the map has it

A mapped city is built from what OpenStreetMap says about it, and from what a laser saw of it from the air. What nobody has mapped or measured is estimated, and every estimate is kept apart from the facts.

## From the map to the camera

1. `optics/atlas.py` reads Overpass answers for the square and vector tiles for the city around it. It writes `dist/locations/<city>.json`: mapped facts only, a missing fact stays missing. The same input gives the same bytes. The format is at the top of that file.
2. `dist/facts.js` lays what a laser measured over that, and fills the gaps from mapped buildings nearby of the same use and size, then from `dist/cultures.js`, what is usual in the region. The address of a building is its seed, so it always gets the same answer. `from` keeps the names of the mapped facts.
3. `dist/fabric.js` raises walls and roofs, `dist/pavement.js` lays the ground, `dist/things.js` sets the things of the street, `dist/shops.js` the shop fronts, `dist/neighbourhood.js` the city out to 2.3 km. A district has room for 30,000 solids. What is large in the picture comes first.
4. `dist/premises.js` gives every shop, church, station and office that has a door in the street a room in its own house. `dist/chambers.js` builds the ones that are open and near the camera, the others stay painted behind their glass.
5. Every other place on Earth takes the same way from step 2. `dist/live-map.js` reads the same record from live tiles, which know less: no trees, lamps, benches or roof shapes, and often no heights. How much of the ground is built over then tells a suburb of houses from a town with flats, out to the last house. The sea goes on beyond the tiles as far as the coarse map of the Earth shows no land.

## What a laser measured

Planes with a laser have flown over most cities, and many of these surveys are open. Where one is, houses, roofs and trees stand as it saw them.

| City | Survey | Flown | Points a square metre |
| --- | --- | --- | --- |
| Paris | IGN LiDAR HD | March 2023 | 17 |
| Seattle | USGS 3DEP, King County | April 2021 | 10 |
| New York | NYC Topobathymetric LiDAR | May 2017 | 19 |
| London | Environment Agency, National LIDAR Programme | December 2020, and the winter of 2017 to 2018 | 3 |
| Tokyo | Tokyo Digital Twin, 23 wards | March and April 2023 | 17, a third of what there is |

Venice stays as the map has it. No survey of it is open, and the buildings in the open data of its region have no heights.

1. `optics/lidar.py` reads the points of the square, and a thin layer of the cloud out to 2.3 km. `optics/lidar.mjs` hands them to `dist/laser.js` and writes the key `laser` at the end of the record. The rows of the map stay as they are, so whoever runs `optics/atlas.py` again runs this again. The page never sees a point.
2. `dist/laser.js` is the mathematics, without files and without network. A house is cut where its height steps or its slope changes, and each part gets the roof of `dist/roofs.js` that comes closest. Parts are no smaller than 12 m² and differ by a step of 1.5 m or by their slope. What stands on a roof is a box. A crown is what rises from open ground and lets some of the pulse through, whether the survey has told plants from walls or not. More than 35 m up that is a frame of steel. Its boughs begin where a twentieth of its echoes lies below.
3. `layOver()` in `dist/facts.js` puts the rows of the laser over those of the map. A house in steps becomes a building in parts, as if somebody had mapped them, so nothing after this step knows about lasers.
4. Beyond the square a box is as high as what stands on it. If a city block has a tower on it, the box ends where the tower begins, and the tower is a box of its own (`raised`). A far box that stands in a measured house of the square is left out.
5. A view has room for 30,000 solids, and a house in steps has many. So every house has a ladder of forms: a box, a few boxes, its walls on a rough outline, on a plain one, then its roof and what stands on that. `share()` in `dist/fabric.js` climbs where a solid corrects most of the picture. From afar, parts of about one height that fill a box together are that box (`kin()`), and a corner that moves its wall by less than seven pixels is left out (`plain()`). Next to a house all of it is there. A house that nobody can see from where the camera stands is one box, until somebody comes within 36 m of it. From the air there is room for every measured tree.

**Who is right.** The laser decides how high a thing is, what form a roof has and how wide a crown is. The map decides what a thing is and where its walls and its trunk stand. A roof of the map that is a dome, an onion, a cone or a sawtooth keeps its form. If the two differ by more than 2 m, or in the form of a roof, the record keeps both and the card says both. A height of the map that is right for the deck but not for the lift house on it needs no second line. The floors that the map counts are those of the highest part, and lower parts have their share of them. A map often gives the outline of a podium all floors of the tower on it. If less than 1.5 m would be left for each, the floors come from the height, and the card names those of the map beside them.

**What it leaves alone.** A laser changes only what it saw. Streets are as wide as without one. Use, age and walls belong to the house before it was cut, and each part takes them from its house. A deck that falls by less than ten degrees is covered like a level one, because slate and tiles would let the rain in. A yard that the laser found is open ground for its trees.

**Thin and old surveys.** With less than six points a square metre every other cell of half a metre is empty. Such a cell takes the middle one of the heights beside it, and a crown closes over what fell through it. London has three points, and every sixth crown there is not found. Two flights over London count as one where nothing changed between them, and where they differ the later one is right.

**Where the map stays.** The laser cannot know a house that was built later, or that came down before. It cannot see one under trees, under another part, or thinner than its spots. A spire or a wall that leans is too steep to be measured from above, so it keeps its shape if it ends where the laser saw its top, or if the heights rise the way it was drawn. A house much lower than the map says was built later than the flight, unless the laser saw another part of the same building that high: then the map gave a podium the height of its tower. A part that others cover keeps its height, unless that would come out above the roofs on it. The buildings that `dist/landmarks.js` adorns keep the shape that their ornament was made for. `keeps` in `dist/facts.js` lists the reasons, and the card says which one it was. A tree of the map without a crown in the laser is a young one, and an old one is gone.

**A house in parts.** Every third wall of a measured city stands between two parts of one house, where the higher part hides it. It leaves the map, and what comes out above the lower part begins there. The address, the use and the walls stay those of the whole house, so its parts belong together however many a laser finds.

**A terrace that people walk on.** Where the steps of the map end on a roof, that roof is level and as high as the steps lead. What the laser saw above it is a canopy, unless it is as high as a house, slender like a tower or too low to walk below. The card says that people walk there.

**Walls and masts.** The wall of a tower may stand two metres outside of its line on the map. What the laser sees of it over the house next door looks like the tower. A lattice mast is seen at every height from its foot to its tip and has no roof, so what it stands on goes on below it. A tower with three or more leaning walls stays as it was drawn. A roof that the map calls open, more than 12 m up, is a house with walls, unless streets lead through below it.

**What is no tree.** Balconies and fire escapes split a pulse like leaves. A slim crown beside a wall as high as itself is that wall. A slim one in a lane up to 6 m wide is a pole with its wires, and one on a bridge or on its piers is a lamp. A tree stands a third of the way from the middle of its crown to the summit, which is closest to where another method puts it.

The surveys of New York, Seattle and Tokyo do not tell plants from the rest. There `boughs()` asks how the echoes within a metre of each one lie. Around a leaf they fill a room. On a sign or a net they lie in a plane, on a lamp or a wire along a line. A crown that the map does not know needs leaves on 3.5 square metres with nothing solid in the lower half below them, or on twelve that are two fifths of it. So the smallest trees are missing there. What stands half again as high as most of a crown and lies on its rim is the edge of the house next door.

**Where a height begins.** The ground of the square is level and the city is not. A house counts from the average ground before its walls, as building codes do. Where the map has a height that is right from one of the streets beside the house, it counts from that one. The record keeps the ground of every house in `feet`.

**How good it is.** No fit sees every tenth block of 8 m. `node tests/lidar.mjs` builds the city and compares it with what was held back there. The top of a house is what no more than 3 % of its spots pass. A spot that is the wall of a higher neighbour does not count. Crowns and slopes are checked by other methods on the same points, `optics/crowns.py` and `optics/planes.py`.

| | Paris | Seattle | New York | London | Tokyo |
| --- | --- | --- | --- | --- | --- |
| Tops of houses, typical error | 0.3 m, was 3.4 m | 0.3 m, was 3.9 m | 0.6 m, was 3.3 m | 0.3 m, was 4.1 m | 0.5 m, was 4.6 m |
| Tops within 1.5 m | 94 %, was 24 % | 92 %, was 21 % | 73 %, was 25 % | 85 %, was 25 % | 69 %, was 22 % |
| Roofs within 1 m, spot by spot | 79 %, was 13 % | 88 %, was 16 % | 69 %, was 18 % | 78 %, was 14 % | 67 %, was 22 % |
| Level or pitched like the laser's | 96 %, was 63 % | 99 %, was 93 % | 97 %, was 90 % | 93 %, was 73 % | 99 %, was 81 % |
| Crowns with a tree under them | 96 %, was 57 % | 93 %, was 5 % | 93 %, was 0 % | 83 %, was 24 % | 94 %, was 0 % |
| Height of trees, typical error | 0.3 m, was 1.3 m | 0.4 m, was 3.5 m | 0.3 m, was 10.1 m | 0.5 m, was 4.9 m | 0.3 m, was 6.5 m |
| Boxes beyond the square, typical error | 1.2 m, was 3.2 m | 0.9 m, was 3.9 m | 2.5 m, was 3.9 m | 0.9 m, was 4.3 m | as mapped |

The table was measured before the famous buildings got models of their own. With them London has 80 % of its tops within 1.5 m instead of 85 %, 73 % of its roofs within 1 m instead of 78 %, and a crown there is 0.9 m off instead of 0.6 m.

Professionals have mapped the canopy of New York and of Seattle from the same flights. 87 % of the measured trees of New York stand in it and 94 % of those of Seattle, and they cover 72 % and 56 % of it. These maps only check, nothing of them is in the records.

In New York and Tokyo a house has a setback or a lift house on nearly every 8 m. What stands on a block that no fit sees is a guess there, in the record that the page reads as well as in the test. If the fit of New York sees every point, 85 % of the tops and 77 % of the spots come out right.

## Streets

- A street is as wide as the map measures it: by its `width`, between the kerbs of a crossing, or between its sidewalks and the walls behind them. Only then does it count lanes or take what is usual. The card says which.
- Nothing stands on a carriageway but the kinds that belong there, such as gates, posts and monuments (`road:true` in `dist/things.js`). A lamp or a letter box that the map has in mid-street goes to the kerb, and nothing at all stays in a lane, on a cycle path or on a rail. A row of bicycles or benches lies along its street.
- A trunk is as real to whoever walks as a wall: rounds lead around every tree. Shrubs have none.
- A gate closes its street, a wall, a fence or a hedge is open where a way of the map goes through, and no car enters a street that is closed to cars. [Who walks and drives there](life.md) knows all of them.
- A map knows layers and steps, not metres. A deck over a street lies one storey up for each layer or as high as its stairs climb, flight after flight. A stair whose steps nobody has counted climbs one storey, because a long one has landings. No bridge for people is steeper than a ramp, and one that goes on inside a house ends at an upper floor. A railway keeps that height to the end of its bridge and goes on along a bank.
- Ways that share a node above the ground lie at one height there, and what hangs together without a step is level. A landing and the crest of a bridge lie where all the flights that meet there put them, with steps about as high as each other. Where the map has built the bridge as a house, its flat part is the crest: the Rialto rises to 6 m. A bridge that is one stair climbs to its middle. Stairs between two floors that the map names pass above the way of a third, and those that nothing meets below come up from the floor inside.
- In a live town the height model has no bridges, only the valley below them. So a bridge gets its height from its banks: it hangs between them like a taut string that no land may touch, over all the pieces that the map cuts it into (`spans()` in `dist/decks.js`). Cars, people and the camera use the same heights. Its line is mapped, while its body and its piers are invented.
- Jetties, platforms and steps over water stand on piles.
- Above the street, what is close by is drawn first, all floors before the railings, so no viaduct takes the solids of the footbridge beside it.
- A way that the map leads through a house stays open: a lane, a street under an arch, an arcade, and also a covered way on a bridge, between the shops that stand on it.

## Add to it

Everything below is a row in a table, and a test reads the row.

| To add | Write a row in | Test |
| --- | --- | --- |
| A city | `python3 -I -B optics/atlas.py lisbon 38.7078,-9.1366 raw.json` and its start in `dist/cities.js` | `atlas`, `mapped-facts` |
| What a laser saw of a city | its survey in `SOURCES` of `optics/lidar.py`. The commands are at the top of `optics/lidar.mjs` | `lidar` |
| What is usual in a region | `cultures`, `facades` and `towers` in `dist/cultures.js`, `usual` in `dist/pavement.js` | `cultures`, `pavement` |
| A famous building | a file `dist/landmarks/<id>.js` with its place, heading, source, published measures, best view and `build(k)`, drawn with `dist/landmark-kit.js`. Then `node optics/landmarks.mjs` | `landmark-sizes`, `famous`, `landmark-visit` |
| What the map lacks of another known building | `dist/landmarks.js`, from published measures | `landmarks` |
| A thing of the street | `kinds` in `dist/things.js`, with `road:true` if it may stand on a carriageway, and its tag in `THINGS` of `optics/atlas.py` | `street-things`, `clear-streets`, `free-ways` |
| A thing of a room or for the hand | a row of `dist/wares.js`, part of the same table: its solids, its published size, where one sits and stands | `catalogue` |
| The shape of a body, for a part of a thing | `optics/hull.py`, at a free number | `solids`, `eclipse` |
| A kind of room to walk into | `interiors` in `dist/interiors.js`: for which words of the map, in the manner of which country, how large, when open, floor, walls and ceiling, the light, what stands where | `interiors`, `doors`, `room-light` |
| A table with its chairs, any group of things | `sets` in the same file | `interiors` |
| How light a use must be | `uses` in the same file, with the standard that asks for it | `room-light` |
| The door of a public building | `gates` in `dist/gates.js` | `halls` |
| A stand of a market, a cart at the kerb | `stands`, `markets` and `vendors` in `dist/markets.js` | `markets` |
| A room painted behind a window that has no door | `dist/rooms.js` and `optics/facade.py`, at the end of both | `cultures`, `walls` |
| A genus of trees | `dist/flora.js` | `street-things` |

## Rooms

The map has the name and the trade of a place, its hours almost never, and nobody has mapped its furniture. So the room behind a door is assumed, and its card says so. It is the same for everybody: the address of the house is the seed.

- **Which.** The first row of `interiors` whose words fit the trade, the kitchen or the name, in this country. An izakaya is not a pub and a bacaro is no wine bar.
- **Where.** `dist/premises.js` shares the ground floor among the fronts of a house. A room is never larger than the house and never in the way of a stair, a passage or its neighbour. It keeps clear of a tree, a turret and the steps that the map has there, and its ceiling lies under the roof and under every deck. Tracks end at the wall of a house, and a bicycle or a twig that would reach through the wall is left out while the room is open. Large ones, a nave or a station hall, get columns, arches, a vault or beams from `dist/halls.js`.
- **What.** The plan of a kind is a few lines: `run bar shelf.wine`, `isles gondola aisle1.3`, `fill cafe.two`. `dist/furnish.js` reads them in that order. Counters keep room for those who serve and those who wait, aisles are at least 0.9 m wide, and what stands in the way from the door to the rest goes out again.
- **Going in.** The front that was painted becomes a wall with a hole, panes, posts and a door that slides, turns, revolves or stands open. The floor lies level with the pavement before it. The painted front has its panes and its door in the same places, so nobody sees one take the place of the other. A door is shut outside the hours that are usual in the trade.
- **How much.** Up to 24 rooms and 6,000 solids for one view. The room in which one stands comes first, and every room has the more detail the nearer it is. A city says where its rooms are, so whoever stands in one keeps it when it closes.
- **Light.** `uses` says how light a table has to be: EN 12464-1 for most trades, and more by day where people stay. The lamps that hang there are counted, what their light does between walls, floor and ceiling is added, and up to four of them (eight in a hall) go to the list that the kernels ask for shadows. By day they are dimmed as far as daylight serves, and a restaurant that dims them in the evening turns them up. The six rooms next to the eye also tell the kernels where they are (`openRooms` in `dist/stage.js`). Behind its front a room gets only a share of the sky, the sun only through the glass, and what its own lamps send from wall to wall. `room-light` puts a white plate on the tables and measures, `room-fill` looks at the sill of the door.

Markets, terraces and piers work the same way. `dist/markets.js` sets stalls under a mapped market roof and on a mapped market square, `dist/terraces.js` opens the flat roofs where mapped steps end, `dist/pavement.js` gives jetties and bridges a floor.

## What the place card may say

`dist/gazetteer.js` answers for the card in Camera and for `lumen_pick`. Each line is `mapped`, `measured from the air in 2023`, `from published descriptions`, `from its mapped floors`, lanes or sidewalks, `from the map around it` or `assumed`. A new fact needs an answer in `known()` of `dist/facts.js`. [The words are explained here](webmcp.md#what-the-map-says).

## Limits

- The map can be wrong. `node tests/known-heights.mjs` compares it with published heights and plans of well known buildings and lists where they differ.
- Rooms, lit windows and goods are made up, and so are [people and vehicles](life.md).
- The ground is a plane, so nothing leads below it. The entrance of an underground is a hall in the street with steps that are only painted.
- One can walk 310 m from the middle of the map. St Mark's, Westminster Abbey and the Panthéon lie beyond that.
- A laser sees a city from above and on one day. It says nothing about walls, about what lies under a deck, or about what changed since. The top of a mansard and small folded roofs are built level, a tree in a raised garden grows from the height of the street, and a terrace that lies lower than the average ground around it is missing. Beyond the square of Tokyo the boxes are as high as the map says, because the open cloud has no thin layer there and would be 35 GB.
- A stair or a deck that ends at a wall above the ground stays closed: walls open from the ground up.
- Only the six open rooms next to the eye have a light of their own. Those farther off, seen through their glass, keep the light of the street.
- Beyond the square a building is a box around its outline at its mapped or measured height. A part that hangs in the air there because the map leaves out what carries it reaches down to what is below, and its card says so.
- From high above, small houses stand as one box or a few when the solids run out. A measured city has three times as many parts as houses, so there this begins earlier. From 350 m up a fifth of the built area of Paris is not on its true outline.
- Kerbs have no ramps, and in the six cities nobody drives on elevated roads. No trains run.
- A street has one width from corner to corner, so a wall can graze it where a lane narrows.
- Plants and open ground follow the climate of the latitude, not that of the place. A dry island in the Aegean is too green.

## Check it

```sh
for t in atlas building-facts mapped-facts lidar known-heights roofs landmarks landmark-sizes famous landmark-visit cultures parts catalogue \
 shops interiors halls markets terraces doors thresholds ways room-light room-fill room-views \
 room-clear arrival street-things clear-streets free-ways kerb footing spans live-bridges pavement passages dry-feet skyline live-map live-ground gazetteer; do node tests/$t.mjs || break; done
```
