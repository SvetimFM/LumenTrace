# The weather and what it leaves behind

Press `3` in a street, or say it: "a storm", "after the rain", "20 cm of snow", "the weather right now". The sky changes, and
the street remembers. After a rain the film dries before the puddles do. After a snowfall it settles, darkens and thaws.

## One state, at any moment

`conditions(scene)` in `dist/weather.js` says everything about the air and the ground at one moment: what falls and how much,
temperature, wind, how closed the sky is, how far one sees, the film of water, the puddles, the snow and its albedo. It reads
only the scene: what the weather is (`forecast`, `weatherStrength`), when it is (`date`, `hour`, `time`), what an earlier
weather left (`past`) and a measured day (`record`). It has no clock of its own. The same moment gives the same picture,
whether one waits for it, jumps to it, undoes something, or opens a link.

`dist/weather-budget.js` keeps the water: what falls runs off, stands, lies as snow or dries, and nothing gets lost.

## What it is held against

| | Source |
| --- | --- |
| Drying of asphalt | Harwood and others 1988, FHWA RD-87-105, table 8: three rows fitted, the others tested |
| Run-off of a street | the kinematic wave of the same report, table 6 |
| Sight in rain | Atlas 1953, 11.6 R^-0.63 km |
| Sight in snow | the classes of the WMO: moderate from 1000 m to 500 m, heavy below |
| Fresh snow | Hedstrom and Pomeroy 1998 |
| Settling of snow | Anderson 1976 |

Three rows of the table on drying fit badly. At 30 °C a street of ours takes 28.6 minutes and theirs 19.5, at a humidity of 45 % it is
27.1 and 17.6, in a strong sun 37.2 and 18.9. On hot, dry and sunny days ours dries too slowly.

## What one can see of it

- **Snow** lies on what looks up and has nothing above it. Wheels and feet wear it down by how many of them there are. On the
  pavement they leave single steps.
- **Spray** rises behind a car on a wet street: hardly any at 15 km/h, most from 50 km/h on, and none on a dry one.
- **Lightning** has a place and a moment. Its light falls from there, and `thunder` tells the sound where it was.
- **Leaves** let go in the autumn of the hemisphere, and in a strong wind.
- **Breath** shows below 8 °C, **steam** rises from the lids of New York all year and elsewhere in the frost.
- **Fires, fountains, smoke and steam** are things that one puts down: `fire:campfire`, `fountain:basin`, `smoke:plume`, `steam:vent`.

## The real weather

**Now** and **the day you were born** ask [Open-Meteo](https://open-meteo.com) (CC BY 4.0), and nothing is asked before somebody
presses the button or says the sentence. Only the day and the coordinates go there, rounded to a tenth of a degree. Offline the sky stays as it
is, and the panel says so. A link carries the measured hours with it, so that whoever opens it asks nobody.

## What it does not do

- The moving picture lets snow lie under roofs and awnings. Only the finished one looks up from every place.
- The wind turns no umbrella over and moves no flag. Hot air does not shimmer.
- Snow leaves a roof no sooner than it leaves the street.
