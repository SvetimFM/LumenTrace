# The measured Earth

What the globe, the ground around a place and the air between them are made of, where each number comes from, and which test holds it. [Sources and licences](../dist/credits.txt)

## One ground at every height

| Seen from | Cells | What it is |
| --- | --- | --- |
| Orbit | 10 or 20 km | `earth-surface-*` and `earth-fields-*`: colour of land, colour of water, clouds, light, slopes, lakes |
| Below 2,500 m per pixel, anywhere | 1.2 km | `dist/land/`: 409 tiles of all land and all shallow water, about 34 MB in the app. A view loads the few it needs: .3 to 2.9 MB, usually 2. Not with the browser's data saver. |
| Around the nine built-in places | 10 m to 2.6 km | `dist/ground-*.webp` and `dist/cover-*.webp`: nine squares inside each other, each twice as wide as the one before, out to 650 km |
| Around a pin that you choose | 10 m to 2.6 km | the same nine squares, fetched from the archive of Sentinel-2 while the page runs |
| On the ground | exact | the map of streets, houses and water |

Each cell keeps land and water apart. A coast is therefore a line as sharp as the pixel, and no mixture of both colours. `optics/ground.h` and `groundLook()` in `dist/viewfinder.wgsl` read the squares, whatever their size.

What is finer than a cell is invented, but its strength is measured:

- **Land** varies by .08 to .12 of its brightness at every width from 5 m to a kilometre (nine places in Sentinel-2). `landGrain()` adds the widths that a picture lacks and leaves its mean alone.
- **Towns at night** break into streets below 2 km per pixel: section roads a mile apart in North America, a bent net elsewhere, single villages in the country. A cell keeps the light that was measured.
- **The sun on the sea** follows from the slopes of the waves (Cox and Munk). Lines of slicks appear where the wind is light, and the swell leans the water once a pixel is narrower than a wave.

`tests/narrow-pixels.mjs` films the same towns and the same sea with pixels of 250 m and of 2.6 km. Both must send the same light.

## Colours

Satellites measure bands, and a screen shows three colours. `dist/ground-colour.js` turns one into the other with fits to 154 building materials and rocks, 281 plants and 377 natural waters whose whole spectra were measured. The land is surface reflectance of MODIS from five Junes, matched to Sentinel-2 at 49 landscapes. The open sea has the colour of its plankton (Morel and Maritorena). Water near a built-in place has the median colour of that very water in GLORIA, or of its kind.

From high up, land looks paler and bluer than on a satellite map. That is the air in front of it. Maps have it removed.

## Air

A place has a visibility of 59 km at **Haze** 0 and of 800 m at 100 %. One integral (`alongAir()` in `optics/street.h`) gives the light and the loss of clear air from the street to space: molecules that thin out in 8 km, dust in 1.4 km, and ozone around 22 km. Sky, horizon, edge of the globe, the haze over the land and the air in front of clouds all come from it.

The reference is a Monte Carlo simulation of every order of scattering in 12 wavelengths, `tests/reference/air.c`. By day the integral is 6 to 7 % off on average, at the edge of the globe 11 %, in dusk 15 %. The step at the horizon stays below 4.2 %. The formulas before it were 14 to 35 % off, and 113 % at the edge.

## Water

- **Its level** comes from the height model: what a fifth of its points inside the outline of a lake or a river stay below. The sea lies at 0 by definition, because a height model is of no use there. `dist/water-levels.js` decides, and both kernels lower the sphere of the planet to that level.
- **A town** stands 1.2 m above the water at its feet, or as high above it as the model says if that is more than 12 m. What is paved, planted or built ends in a wall at the water, open ground in a bank, and a bank shows through shallow water.
- **The mirror of the sea** has no single waves, because a pixel sees thousands of them. `seaRay()` looks at eight wave faces that can be seen from the eye, and follows one of them, more often the more light it is likely to return. Light that a wave throws down comes up again from the next one.
- **The sun in the water** gets a ray of its own near a place. A mountain or a house in its way puts the glitter out.
- **Around a place** the water has real waves out to 320 m. From there to 3 km it changes over to that of the planet.

The reference for the mirror follows light over 48 waves, `tests/reference/sea.c`, for four winds and eight angles from the horizon to 60° down. The rule is 4 % off on average and 11 % at most. The level mirror before it was up to six times too bright towards the horizon.

## The ground of a town

Within 320 m of a chosen pin `dist/slopes.js` makes one surface with a point every 2 m out of the height model and the map.

- **The hill** is the height model without its houses: a bump narrower than 80 m goes where houses stand, but never more of it than they are high.
- **A street** climbs along its length and lies level from kerb to kerb. Where two meet, they agree.
- **A house** stands level, at the height of the street before its door. Below it a plinth reaches down to the soil, and no soil climbs its walls.
- **Courts, pitches and ponds** are level in themselves. A brook that falls by more than 4 m is not drawn.
- **Everything else** is built as if the town were level, and `drape()` lays it on the surface: kerbs, paving, lines, rails, fences. A bridge keeps its span.

`tests/slopes.mjs` measures it on a hill that is made up.

## While the view moves

A still sends rays from land and sea to the sky, and many of them add up to a smooth picture. A moving view has one look at each point, so it asks no ray: what the rays would find is a formula there.

- **Land** takes the light of the whole sky, behind the clouds over it.
- **The sea** takes the mean of eight fixed wave faces with weights. `tests/reference/faces.c` finds them by least squares; they are .7 % off on average.
- **Near a place** something can stand between the sea and what it mirrors. One ray looks there. If it meets nothing, it brings back exactly what was taken off for it, so open water has no grain at all.

`tests/moving-globe.mjs` holds two moving pictures of 20 views against each other and against the still: no difference between the two, and usually less than half a percent to the still. The largest is 2.5 % in the red of a sea under thick clouds, and 1.7 % in the blue of the whole Earth, where a pixel is as wide as a cloud.

So the Earth without a place is painted and needs no ray. Over a place, rays look for the light on its houses, trees and streets. The picture is kept from frame to frame as on a street: [The moving picture](moving.md).

## Finding a place

`dist/places.bin` holds the towns of 15,000 people and more without the least known of them, smaller ones that are known under many names, and islands, mountains and sights by the same measure: the number of names that GeoNames has for a thing says how famous it is. `dist/find.js` loads it with the first question and then needs nobody.

- `find('Paris, Texas')` lists what a text can mean, best first: by the name, then by size and fame, a little by what is near. It bridges slips, missing spaces, unfinished words, short forms and other alphabets, and reads degrees and links to maps.
- `spot('make it snow in Paris')` takes the place out of a sentence and returns what is left.
- `lookup('Rue Cler, Paris')` asks the public search of OpenStreetMap for streets and small places. Only a person who presses the button asks, once, and only the words are sent.

A country is answered with its capital, a state with its largest town.

- **Namesakes.** With the place of the visitor, Newcastle is the one next door: upon Tyne, in New South Wales or in KwaZulu-Natal. Nearness decides between towns of about the same size. Beside Paris in Texas, Paris is still the one in France. That place is never sent to anybody.
- **Buildings.** The name of a famous building that is modelled here leads before it and not into the town around it.
- **Where one stands.** A town opens at its best street, chosen by what stands beside it (`viewpoint()` in `dist/arrive.js`). A pin opens where it is, and turns to what there is to see: a pin in a field looks at the village.

`tests/find.mjs` holds 200 names as people type them.

## A pin that nobody has mapped

- Hills are as high as the map of the globe says, their shapes are invented. Rock, woods and snow follow the colour that satellites saw. The snow line moves with the season.
- The coast runs where the land tiles have it, and the mesh of the terrain ends exactly there, at the height of the water.
- A pin on the water shows the coast near it.
- `tests/free-spots.mjs` compares pins with the map and with the globe from 7 to 120 km.

Real heights replace the invented hills when a pin is selected below 2 km and its elevation tiles arrive.

## A pin that you choose

Land at a pin or fly below 2 km, and its streets and heights arrive first. Then `dist/satellite-worker.js` asks for what Sentinel-2 saw there: 7 MB for a first complete picture with pixels of 160 m, and usually some 30 MB in all down to 10 m. Under many clouds it can be 80. The catalogue of Element 84 and the archive on AWS then know the area.

It asks nobody with the browser's data saver, on a mobile plan, on a slow line, or for a replay from the gallery. Another pin ends all requests of the last one, and within 1.5 km the same pictures serve. When something fails, the 1.2 km map stays.

- The picture is that of the clearest summer day in three years, judged by the ground near the pin. What a cloud hides comes from up to three other days, whose light is matched to the first. A built-in place has the median of nine days instead.
- The archive marks clouds. It misses small ones, and takes white roofs and dark harbours for clouds and their shadows. Two days tell them apart: what changes was in the air, what stays is on the ground.
- Two files of one day differ in the haze that was removed from them, by up to .02 in blue. The difference is measured where they overlap.
- Deep shade comes out of the archive as blue woods. It keeps its brightness and gets the hue of the lit woods around it.
- Banks come from the map. What no day shows, and all land beyond 41 km, is the 1.2 km map in the colours of the picture.

`tests/satellite.mjs` makes up an archive in which every pixel is known, and compares the squares with it. `tests/satellite-pin.mjs` holds when it may be asked.

## Where the map has only the streets

For many villages the map knows the streets and few of the houses. There `dist/villages.js` sets houses that are made up.

- **Where.** On residential land, or where there is more street than one road through the country has. Nothing is set where more than two mapped houses stand in a block, or where at least half the streets around have houses. A house keeps clear of ways, rails, water, woods, fields, parks, mapped houses and other made-up ones.
- **How.** The width of a plot, the distance from the street, the size of a house and what stands around its garden are what is usual in the region: the table `homes` in `dist/cultures.js`, general knowledge and no measurement. Walls, roofs and storeys come from the same rows as for any house of which the map says nothing.
- **The same for everybody.** Each house follows from the place of its street in the world, not from the pin, so the next piece of a walk has the same ones.
- **Told apart.** The card of such a house or fence says that it is made up, and so does the list that agents read.

The trees between the houses are of the country: `dist/native-trees.js` says for each region what stands in its gardens and what in its woods, and how much of it. Olives and tamarisks on Santorini, eucalyptus in Cusco, spruces above Hallstatt. The mixtures are assumed from what forest inventories name first. A tree that the map or a register knows keeps its own kind. `tests/native-trees.mjs` checks it.

A mapped orchard gets trees in rows, a mapped vineyard gets its vines. Both stand in the map, only their rows are assumed.

`tests/villages.mjs` checks all of it in a village that is made up.

## Going on from a pin

A pin has no edge. The world around it is made in squares of 192 m, whose places are counted from the pin (`region()` in `dist/stream.js`), and each square has a map that reaches far beyond it. Which square one is in depends only on where one stands. The same place therefore has the same houses, whichever way one came to it.

- **Ahead of time.** The speed of the last seconds says where somebody will be. On foot the squares within 64 m are made ready, at 15 m/s the next two on the way, also the one across the corner. They are made one after the other in the worker, first the map and then its detail for the place where one arrives.
- **At a change** the origin moves, and with it the camera, everything that somebody has put there, and the crowd. `onMove(fn)` tells by how much.
- **Who is in the street goes on.** Every map has its own rounds and lanes, cut where it ends. `dist/handover.js` gives everybody within 170 m on foot and 300 m on wheels the round or lane of the new map that lies where their old one lay, with their pace, company and both feet where they are. Of the people of the new map only those come who are farther away. The steps then go on from there, not from the beginning of the day.
- **Back again.** The last 18 maps stay in memory, and a square that is still there is not made again.
- **Without a network** one goes on to where the map ends, reads one line about it, and goes on as soon as the next square has come.

A reload or a shared link does not say which way somebody came. It has the houses of that place and the crowd of its own map.

`tests/goon.mjs` walks over such a line in a made-up town and compares everything within 120 m before and after. It also rides 2 km at 1.4, 5 and 15 m/s with slow answers.

## Limits

- A cell of 1.2 km knows no river narrower than itself. It only tints the land.
- The country is that of mid June. Only the snow follows the date.
- Lawns and broad leaves can come out up to 25 % too red. The blue of forests follows from their green, give or take a quarter.
- Around a chosen pin the picture shows one day: its ships, its harvest and the length of its shadows.
- A made-up house says nothing about who lives there or how many do. What the map has not drawn, such as a quarter without streets, stays empty.
- The height model behind a chosen pin has a point every 30 m and sees roofs. A step, a wall or a cutting narrower than that is missing, and a town in which nine tenths of the land lie within 3.5 m of height is drawn level.
- A height model from space contains the houses. Old towns can stand too high above their water, such as Stockholm by some 18 m.
- Without the picture of a satellite, a lake narrower than the facets of the outer terrain (150 to 500 m) is missing.
- Clouds are those of 14 June 2026. On other days the same field drifts with the wind. The satellites begin their day at the date line and come back to it 24 hours later, so the last 16° before it change over to the picture of 15 June.
- The streets of a town at night are not its real ones, except in the built-in cities.

## Rebuild

```sh
python optics/earth-survey.py CACHE          # the globe
node optics/country.mjs CACHE                # the land tiles, reads about 6 GB
node optics/surroundings.mjs CACHE seattle   # the squares around one place
node optics/places.mjs FOLDER                 # the names, from files of GeoNames (its head says which)
python optics/earth-masks.py                 # the coast that is packed into the app
sh optics/build.sh                           # both kernels and all shaders
```

| Test | Holds |
| --- | --- |
| `planet-air` | the air against the simulation |
| `surroundings` | the fits of the colours, the squares, the step from the streets to the country |
| `satellite` | the squares of a chosen pin against an archive that is made up: clouds, roofs, banks, seams, bytes |
| `goon` | a change of square that nobody notices, squares in time at every speed, each asked for once |
| `satellite-pin` | when the archive is asked, and when not |
| `country` | addresses and seams of the tiles, water and land against the map, colours against Sentinel-2 |
| `free-spots` | hills, coasts, colours, snow and clouds of open pins |
| `native-trees` | which trees grow where, the same from two squares |
| `villages` | made-up houses: where, clear of what, the same from two pins, told apart |
| `slopes` | a town on a hill: streets, doors, walls, faces and what is built on them |
| `water-levels` | a harbour, a cliff, a lake among mountains and an island: levels, walls, banks, mirrors and the hidden sun |
| `sea-mirror.c` | the mirror of the sea against the simulation |
| `moving-globe` | the formulas of a moving view against the still |
| `aerial-memory` `aerial-frames` | what a flight keeps of the last frame, and how it is drawn |
| `narrow-pixels` | towns at night and the glitter of the sun |
| `land-grain` | how land varies at every width |
| `measured-earth` | clouds, mountains, lakes, islands and the date line on the globe |
| `device-parity earth-… pin-… town-… mapped` | the graphics card against the processor |
