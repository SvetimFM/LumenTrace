# Say it, and it is there

Press `/` or tap the field under the picture and write what should be: "Tokyo, rain, at night", "ten chairs along the street",
"make it red", "how tall is that?", "undo". The page understands plain English by itself. Nothing is sent anywhere.
Agents do the same with the tool `lumen_ask`.

## What a sentence becomes

A sentence becomes a **plan**: a short list of small acts, and the words that were not understood. The plan is shown under
the field as chips before anything else happens, and every chip can be corrected by a tap. The same plan is what
`lumen_ask` returns, and what the tests compare. The field belongs to the first minute of the page (`#frontField`): it calls `world.ask(text)` and shows
what comes back, `{ok, done, failed, unknown, said, chips}`: `ok` when at least one act was done, `failed` with a sentence for each act that was not, `unknown` with the words that no table has. While somebody types, `suggest(text)` of `dist/ask.js` says what the sentence would do.

A page that has no `#frontField` gets a small field of the same kind from `dist/ask.js` when `/` is pressed, and loses it again with Escape. There is never a second field.

```js
{acts:[{do:'open',place:'tokyo'},{do:'set',weather:'rain'},{do:'set',hour:22}], unknown:[]}
```

| Act | Fields | Said as |
| --- | --- | --- |
| `open` | `place`: a destination of the atlas (`tokyo`, `paris`, `seattle`, `nyc`, `london`, `venice`, `earth`, `orbit`, `quay` …) | "Tokyo", "go to Paris", "take me to Venice" |
| `go` | `name`: any other place on Earth, as written | "Lisbon", "fly to Mount Fuji" |
| `set` | one or more of: `hour` (0 to 24, local), `sun` (`rise`, `set`, `noon`), `date` (`YYYY-MM-DD`), `month` (1 to 12), `year`, `season`, `weather` (`off`, `mist`, `rain`, `snow`, `showers`), `amount` (0 to 1), `wind` (m/s), `people` (0 to 1.5), `traffic` (0 to 1.5), `wet` (0 to 1), `days` (tomorrow is 1), `later` (hours), `ago` (years); `people`, `traffic`, `amount` and `wind` may be `more` or `less` | "at night", "8 pm", "sunset", "in winter", "make it snow", "light rain", "no cars", "more people" |
| `look` | `yaw`, `pitch` (degrees, absolute; north is 0, up is positive), `pan`, `tilt` (degrees, relative; right and up are positive), `lens` (mm), `zoom` (a factor), `at`: a thing, `from`: a place | "look north", "look up", "turn left", "turn around", "zoom in", "50 mm", "look at the tower", "look at it from the roof" |
| `move` | `dolly` (forward), `truck` (right), `lift` (up) in metres, or `to`: a place | "go forward 10 m", "step back", "up 20 metres", "go to the fountain", "stand on the roof" |
| `add` | `what` (`kind:name`), `count`, `where`: a place, `colour` (`#rrggbb`), `matter` (a substance), `size` (a factor), `high` (metres), `does`, `layout` (`ring`, `grid`, `scatter`; a row otherwise) | "a chair", "a ring of twelve chairs", "ten elephants on the bridge", "a red oak table", "a 3 m tall statue", "a huge teddy" |
| `change` | `of`: a thing, and any of `colour`, `matter`, `size`, `high`, `turn` (degrees), `what`, `where`, `does` | "make it red", "make her umbrella red", "bigger", "turn it 90 degrees", "make the bench oak", "move it onto the roof" |
| `remove` | `of`: a thing | "remove it", "delete the chairs", "take that away" |
| `undo`, `redo` | | "undo", "undo that", "no", "put it back" |
| `tell` | `about`: `what`, `height`, `size`, `matter`, `who`, `where`, `far`, `age`, `time`, `weather`, `count`, `before` and `of`: a thing; `year` with `before` | "what is that?", "how tall is it?", "what is it made of?", "who is she?", "where am I?", "how far is the tower?", "what time is it?", "what was here in 1900?" |
| `follow` | `of`: a thing | "follow the taxi", "follow her" |
| `photo`, `film` | `seconds` for a film | "take a picture", "film ten seconds" |
| `play` | `on`: true or false | "pause", "stop time", "play", "go on" |
| `feature` | `id` of the shelf, `on` | "sound on", "turn the sound off" |
| `say` | `id` of the shelf and the `wish` that this feature answers itself | whatever a feature says it understands |
| `rule` | `when` (`tap`, `near`, `hour 19`, `every 5 s`), `of`: a thing, `then`: a sentence | "when I tap the cat, it runs away", "every 5 seconds add a ball", "at 7 pm turn the lamps on" |
| `help` | | "help", "what can I say?" |

**A thing** (`of`, `at`): `{it:true}` for "it", "that", "this", "her", "him", "them": the one just made or changed, the one just
tapped, or the one under the middle of the finder, in this order. Otherwise `{what:'thing:umbrella'}` for a kind of made
thing, or `{kind:'building'}` for what the map has (`building`, `roof`, `street`, `tree`, `water`, `bridge`, `square`,
`shop`, `person`, `vehicle`, `sky`, `ground`; a corner or a crossing is a `street`, a door or an entrance a `shop`). `all:true` for "all the chairs", `which:'other'` for "the other one", `colour`
when it helps to find it ("the red chair"), `owner:{…}` for "her umbrella", `n:2` for "the second".

**A place** (`where`, `to`, `from`): `{rel,of}` with `rel` one of `here`, `on`, `in`, `at`, `under`, `near`, `around`, `along`,
`between`, `front`, `behind`, `left`, `right`, `above`, `across`; `of` is a thing, or two things for `between`. `dist` in metres
where one is said ("5 m in front of me" is `{rel:'front',of:{me:true},dist:5}`). Without a place a new thing stands on the ground in front of the camera.

**Numbers and units** are turned into the units of the table: metres, seconds, degrees, millimetres of focal length,
hours of the day. "three", "a dozen", "a couple of", "2.5", "6 ft", "20 cm", "half", "twice as big" are understood.

**Corrections** work on what was just done: "no, bigger", "more", "another one", "the other one", "not there, on the roof", "undo that".

**A word that is not known** is named in `unknown`, with the nearest three that are (`near`). The rest of the sentence is done. Nothing
is ever guessed in silence: a plan with unknown words says so before it acts, and an act that can not be done says why.
A slip of the pen that was mended is listed in `fixed` as `[written, read]`. Talk beside the wish ("…, I want to sketch",
"it is rather gloomy, …") is kept in `aside` and does nothing.

**Where things go.** In a street a new thing is one call of `lumen_edit {action:'make'}` and so a record of `scene.made`
(`dist/made.js`): many at once, on a free spot (`spare`), far enough away to be in the picture. "It", a change (`remake`),
taking away (`unmake`) and the questions about size work on those records. A rule for a tap is kept in the thing itself,
as `does.when:[{on:'tap',then:'it turns blue'}]`: the sentence is said again when the thing is tapped, with "it" being
that thing, and it may only change, add, remove, set, look and move. Other rules are understood and do not run yet.

**The roof and the building** are those of the house that the picture looks at: `lumen_pick` is asked in the middle
of the picture and a little around it, and the first building it names is meant. "On the roof" is three metres in from
the wall that the eye meets, as high as the map's `Height` line says (so a pitched roof cuts the thing or lets it float);
"in front of the building" is three metres before that wall; "from the roof" puts the camera an eye's height above the
roof, looking back to where it stood unless a direction was said. Bridges, corners and named streets are not found yet:
the thing then stands in front of you, and the answer says so.

## Where the words come from

No list of words is written by hand where a table has them. The lexicon is derived, when the field is first opened, from the
catalogue of things, the vehicles, the substances, the destinations of the atlas, the weathers, the kinds that register
themselves in `dist/made.js` (animals, trees, landmarks, people …) and the features on the shelf. A new row in a table
is a new word.

## Features

Every feature on the shelf can be reached by its name: "sound", "sound on", "turn off the sound". A feature that wants
more than on and off gives its line of the shelf `words` and its module a function `say`:

```js
// dist/features.js
{id:'ride',name:'Ride',icon:'car',key:'i',words:['drive','ride','get in','get out','sail','fly'],load:()=>import('./ride.js')}
// dist/ride.js
// wish: {text, verb, words:[…], number, unit, of: a thing or null, where: a place or null, hit: what is under the middle}
// Return a short sentence that says what was done, true if nothing needs to be said, or nothing at all when the wish is
// not for this feature: then the field goes on as if the feature had no words.
export function say(world,wish){ if(wish.verb==='drive')return drive(world,wish.of), 'You drive.' }
```

Features may also run a sentence themselves: `world.ask('make it snow')` returns the plan and what was said.

Three wishes go to a feature even without words of its own, because only it can grant them. Each is asked through
`(await world.module(id))?.say?.(world, wish)`, and a sentence that comes back is the answer:

| Wish | Goes to | `wish` |
| --- | --- | --- |
| "Lisbon", "fly to Mount Fuji" (a place that is no destination) | the tool `open` with `{destination:'place', place}`, and `anywhere` where the tool does not know it | `{text, verb:'go', name}` |
| "in 1900", "what was here in 1900?" | `time` | `{text, verb:'set' or 'tell', year}` |
| "follow the taxi", "follow her" | `people` | `{text, verb:'follow', of}` |

`world.shelf()` is the list of the shelf, `world.feature(id, on)` turns one on or off, `world.module(id)` loads its module.

## Questions

An answer names how it is known, with the words of the map card: *mapped*, *measured from the air*, *from published
descriptions*, *from its mapped floors*, *assumed*. "How tall is that?" on a house that nobody has measured answers
"About 18 m, from its 6 mapped floors".

## Speech and a language model of the browser

The microphone button uses the speech recognition of the browser, after a tap, and says where the browser processes the
sound (some browsers send it to their maker). The page itself never has the sound and keeps nothing. A language model
of the browser (`LanguageModel`) is not used yet. Nothing depends on either.
