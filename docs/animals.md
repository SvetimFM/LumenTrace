# Animals

Every city has its own: pigeons on the squares, gulls and swifts over the roofs, ducks on the water, a cat beside a wall, bats and moths when it gets dark. Others come when somebody asks for them.

## From the table to a bird on a ledge

1. `dist/species.js` is the table. A species is a row: size, weight, wings, beat, speeds, how near you may come, voice, where and in which months it lives, and where each number comes from.
2. `dist/roosts.js` finds homes on the map of a place: squares and wide pavements, lawns, water near a bank, the foot of a wall, the sky over the roofs, and the ledges, lamps and statues to perch on. The worker that builds the district does it once.
3. `dist/animals.js` chooses who lives in which home (`whoAt`) by city, month, hour and rain, and draws the largest first until the packet is full.
4. Where everybody is at any second: `dist/flock.js` for flocks on a square and in the air, `dist/afloat.js` on the water, `dist/strollers.js` for those on four legs, `dist/flutters.js` for moths and bats.
5. The skin: `dist/birds.js`, `dist/beasts.js`, `dist/swimmers.js` and `dist/flutters.js` describe bones and flesh as round cones. `dist/skin.js` casts them into one smooth skin and bends it over the bones. `dist/gaits.js` puts the feet down.
6. A skin is made of triangles with a colour at each corner (solid 26, `dist/skin-words.js`), which both kernels know.

Nothing is remembered from picture to picture. The same scene and the same second have the same birds, forwards, backwards or after a link.

## They notice

`scene.startles` is a short list of frights: when, where, how loud. `dist/fauna.js` writes one when you walk into a flock, when something lands (event `hit`) and when it thunders (event `thunder`). A flock nearby goes up, circles and comes down again. A link carries the last six.

A tap on an animal says who it is, with one thing worth knowing about it.

## Ask for one

`dist/made-animal.js` is the maker of the kind `animal` in `scene.made`: `{what:'animal:asian-elephant',at,turn,scale,does}`. `does.path` sends it along a way, `does.speed` says how fast, `does.loop` closes the way, `does.roam` lets it wander within so many metres.

## Add a species

1. A row in `dist/species.js`. Name the source of every number that has one. What has none is marked as assumed by itself.
2. A drawing in `looks` of `birds.js`, `beasts.js`, `swimmers.js` or `flutters.js`. `like` takes everything from a relative.
3. `node tests/species.mjs` and `node tests/animals.mjs venice`.

## Limits

- What the six cities have at which month, and how common it is, is common knowledge of bird watchers and not a count. Everywhere else has the animals of the nearest of the six.
- Plumages and coats are drawn after descriptions, without males, females and young.
- Nobody nests, eats up what lies there, or hunts anybody.
