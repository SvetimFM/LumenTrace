# Materials, probes and limits

The permanent record is a world address, a rest-space contact, an entity and instance, a material number, and any authored edits. The renderer can discard the generated mesh, local cells, image samples and acceleration structures. Loading those again uses the same signed coordinates and seed. A camera move, a larger film or a new worker never selects a new material.

## What is encoded

- `dist/surface-material.js` resolves a hit and coats the geometry for optical transport. Each instance can have more than one finish. The cache uses shape and finish, independent of primitive order. A deck plank stores its wood seed and a second finish seed for the six recessed fasteners. A cable uses its own round profile and strand coordinates. Both are intersected by the district ray query. A dry window and a window with surface water have different interfaces.
- `optics/composition.py` owns the append-only indices, atomic numbers, chosen isotopes and model lengths. The build emits `dist/composition.js` and functions for the two kernels. A saved site retains its original material index. New setups register their geometry and finish mappings in `dist/environments.js`.
- `dist/lattice.js` resolves the signed cell and the displacement to a highlighted site. The absolute address stays in JavaScript. The film receives the local displacement, basis and reduced phase. The sample under the cursor and the nearest illustrated core have separate IDs. Changing the sample is an explicit operation.
- Every view names the probe that formed its picture. **Probe** is the default. **Model** brings the coloured drawings back, and in them orbital brightness, trajectory lines, nucleus sizes, colours and quark positions are visual conventions. A representative constituent does not establish the composition of an object in either view.

## What forms the picture

No light shows a fibre 10 nm wide, and no lens shows the inside of an atom. So the zoom changes its instrument on the way down. At every width W of the long edge the picture comes from a probe that can form it, with that probe's resolution, contrast and dose. The line under the picture names the probe. A click opens the whole table and says which parts are measured, taken from a map or inferred.

| Long edge W | Probe | Radiation | Smallest detail | Contrast | Particles in a pixel |
| --- | --- | --- | --- | --- | --- |
| above 8 cm | Camera | 460–630 nm | lens or film | traced light | photons of the chosen sensor |
| 8 cm – 5.5 mm | Macro lens, NA rising to 0.13 | light | 2.6 µm at 5.5 mm | traced light | the same |
| 5.5 mm – 39 µm | Light microscope, 4×/0.13, 10×/0.30, 20×/0.50, 40×/0.75, 60×/1.40 oil | light | 0.24 µm from 0.37 mm down | traced light | the same |
| 39 µm – 300 nm | Scanning electron microscope | electrons of 5 keV, 17.3 pm | 1.3 nm | tilt and back-scatter | 936, from 50 pA for 3 µs |
| 300 – 0.49 nm | Scanning transmission electron microscope | 300 keV, 1.97 pm, for metals and minerals, 80 keV, 4.18 pm, for chains, plastic, bitumen and ice | 62 or 101 pm | Z<sup>1.7</sup> along each column | 3,120, from 50 pA for 10 µs. 624 of them reach the detector where the picture is white |
| 0.49 nm – 2.8 fm | X-ray scattering, below 0.1 nm electron scattering | λ = W/50 | W/50 | density of charge | 1,000 where it is white |
| 2.8 fm – 0.5 am | Deep inelastic scattering | Q = 50 ħc/W, up to 19.7 TeV | W/50 | density of quarks and gluons | 1,000 events where it is white |

`dist/probe.js` holds these facts once, for the packet, the film and the readout. `optics/pupil.wgsl`, `probe.wgsl` and `charge.wgsl` are written once and compiled for both kernels by `optics/detail.py`. Nothing in them depends on the number of pixels, so one field looks alike on a phone and in a large print.

- **Hand-overs.** Two probes share the picture between 70 and 22 µm, 500 and 180 nm, 0.72 and 0.33 nm, 5.6 and 1.4 fm. The share is a smooth step in the logarithm of W. The first window is where colour leaves the picture, because only light has any.
- **Light.** A film sample stands at a random place of the Airy pattern of its colour band. Light adds in intensity, so the average is the exact blur and needs no pass over the picture. The aperture follows the turret in the logarithm of W. The dark rings are averaged into a smooth tail, as they are in the light of a whole band. Relief outside λn/NA² blurs. A slide counts as a section 1.5 µm thick. **Lens DOF** looks through the iris of the camera's own lens instead, and the readout then says so. Below 0.37 mm nothing new appears. The picture only gets softer.
- **Scanned surfaces.** Secondary electrons leave from a thin skin. Their yield is (1 − e<sup>−tc</sup>)/c, with c the cosine of the tilt and t the electron's track over the escape depth. That is 1/cos with an end, and it draws the bright edges. The escape depth is 1 nm for gold and silver, 1.5 nm for the other metals, 3 nm for silicon, 5 nm for hematite and rutile, 6 nm for the other insulators and 6.5 nm for ice, plastic and bitumen. Published values run from about 1 nm in metals to 10 nm in insulators. Back-scattered electrons add Reuter's η(Z), averaged by mass. The detector stands at the upper left. Liquid water has no place in a vacuum, so the probe sees it frozen.
- **Forms.** Between 70 µm and the lattice nobody has looked at this very spot. The program draws a nominal form for the class of material: a mat of fibres, a packing of grains, a fracture through ice. The address seeds it, so a place always looks the same.
- **Columns of atoms.** The bright dots stand at the positions of `dist/lattice.js`. A column's brightness is Z<sup>1.7</sup> summed through the foil. Its width is the probe and a vibration of 7 pm rms, added in squares. A metal is a foil of 18 layers and silica a thin one. A mineral shows every atom of its published cell, seen down one axis. Chains, polyethylene and ice break under the dose that would show one of them once, so their picture is the average of many identical copies at 30 electrons per Å² each. The readout counts the copies. No two flakes of bitumen are alike, so nobody could average them. That picture is a likely example, and the caption says so. Metals and minerals appear as if the beam left them intact. Real gypsum would lose its water.
- **Charge.** Electron shells follow Slater's rules. The nucleus is a Fermi distribution with c = 1.12 A<sup>1/3</sup> − 0.86 A<sup>−1/3</sup> fm and a = 0.54 fm. Carbon, nitrogen and oxygen are oscillator wells with their measured radii of 2.47, 2.56 and 2.70 fm. Once λ is short enough, one snapshot of protons and neutrons appears. Its density is the measured one, its places are invented. A proton is a cloud of 0.84 fm. A neutron has almost no charge and nearly vanishes.
- **Quarks and gluons.** In each octave of distance a colour charge splits with the probability α<sub>s</sub> times the integral of its leading-order splitting function, for parts above a hundredth of its momentum. α<sub>s</sub> runs at one loop with five flavours from 0.118 at the Z mass. It is 0.43 for the widest splittings and 0.067 at the end of the zoom, so every step inward shows something new, a little less each time. A splitting keeps its place at every zoom. Quarks stay points of the probe's own width. Below about 0.6 GeV the series means nothing and the value is held.
- **Brightness.** Light and both electron microscopes show a linear scale. Charge and partons span many decades and are shown as logarithms, which the readout says. Counts are drawn on the developed film, one Poisson number for each pixel, and a link always gives the same grain.
- **The end.** The zoom stops at 0.5 am, where W/50 is 10<sup>−20</sup> m. Collisions at the LHC exclude parts inside quarks up to [energy scales of 17 or 37 TeV](https://arxiv.org/abs/2603.25458), depending on how they would interfere. As a length that is 1.2 × 10<sup>−20</sup> or 5 × 10<sup>−21</sup> m. Nobody has seen further.

Left out: charging and contamination under the beam, channelling, damage, phase contrast, aberrations of the lenses and the spectrum of a real detector. The parton picture shows how density grows with resolution. It is no event display and no fit to a parton distribution.

### Sources

- Secondary electrons: [escape depths in metals and insulators](https://core.ac.uk/download/424959982.pdf). Electron range: K. Kanaya and S. Okayama, J. Phys. D 5, 43 (1972).
- Back-scatter: W. Reuter, Proc. 6th Int. Conf. X-ray Optics and Microanalysis (1972), 121.
- Shells: J. C. Slater, Phys. Rev. 36, 57 (1930).
- Radii of nuclei: I. Angeli and K. P. Marinova, [At. Data Nucl. Data Tables 99, 69 (2013)](https://doi.org/10.1016/j.adt.2011.12.006), and the [electron scattering tables](https://arxiv.org/abs/2505.04876) of the University of Virginia.
- Airy pattern: M. Abramowitz and I. A. Stegun, Handbook of Mathematical Functions, 9.4.4.

## Model catalogue

| ID | Material | Highlighted site | Scope |
| --- | --- | --- | --- |
| 0 | Cellulose | Carbon-12 | Wood, leaves and plant fibres |
| 1 | Protein | Carbon-12 | Silk and a representative site for skin or other fibres |
| 2 | Silica | Silicon-28 | Glass, rock and a mineral approximation for masonry |
| 3 | Water | Oxygen-16 | Water, droplets and the original thin-film study |
| 4 | Chitin | Carbon-12 | Insect cuticle and the wing membrane |
| 5 | Gold | Gold-197 | Original close-packed gold crystal and lettering |
| 6 | Chromium | Chromium-52 | Polished finish, guard wires, fasteners and chrome props |
| 7 | Iron | Iron-56 | Representative of dark steel |
| 8 | Copper | Copper-63 | Representative of a brass finish |
| 9 | Calcite | Calcium-40 | Limestone, marble and chalk |
| 10 | Gypsum | Sulphur-32 | Plaster and plasterboard |
| 11 | Aluminium | Aluminium-27 | Sheet, foil and frames |
| 12 | Zinc | Zinc-64 | Galvanised steel |
| 13 | Titanium | Titanium-48 | Titanium sheet and parts |
| 14 | Hematite | Iron-56 | Red ochre and the red of brick. Stands for rust, which is mostly hydrated oxide |
| 15 | Rutile | Titanium-48 | White pigment |
| 16 | Silicon | Silicon-28 | Solar cells and chips |
| 17 | Polyethylene | Carbon-12 | Stands for plastics |
| 18 | Bitumen | Carbon-12 | Asphalt and roofing felt |
| 19 | Nickel | Nickel-58 | Plating |
| 20 | Silver | Silver-107 | Mirrors |
| 21 | Lead | Lead-208 | Roof sheet and flashing |

Any of them opens on a slide with `&material=12` in the link. A surface of a scene uses one once `dist/surface-material.js` or a setup in `dist/environments.js` names it.

Unknown district finishes and unknown custom materials fall back to model 2 with an explicit unidentified-material flag. A material registered with an authored setup takes precedence. Mineral and biological proxies simplify heterogeneous surfaces. The chemistry of the exact address is not measured. The single-element crystal models omit oxide thickness, temperature-dependent strain, impurities, alloy fractions and lattice disorder. A seed compresses a reproducible *model* of the material. It cannot infer this missing information.

For the two body-centred cubic models the (100) plane alternates square layers displaced by half a cell. The unit cell edges are 286.65 pm for [iron](https://www.webelements.com/iron/crystal_structure.html) and 291 pm for [chromium](https://www.webelements.com/chromium/crystal_structure.html). For [copper](https://www.webelements.com/copper/crystal_structure.html) the cubic edge is 361.49 pm. Its face-centred (111) projection has in-plane spacing a/√2 and layer separation a/√3. The chosen mass numbers are examples from the isotope tables for [iron](https://physics.nist.gov/cgi-bin/Compositions/stand_alone.pl?ele=Fe), [chromium](https://physics.nist.gov/cgi-bin/Compositions/stand_alone.pl?ele=Cr) and [copper](https://physics.nist.gov/cgi-bin/Compositions/stand_alone.pl?ele=Cu).

### Published crystals

Models 9 to 21 have the cells of published refinements, all but bitumen. `optics/crystal.py` holds the cell, the generators of the space group and the sites. It writes one rectangle of the film over one period of depth for both kernels. `tests/crystals.mjs` reads the atoms back from the kernel and checks bond lengths, neighbours, formula and density against values that the generator never sees.

| Material | Cell in pm | Seen along | Source |
| --- | --- | --- | --- |
| Calcite | R-3c, a 498.8, c 1,706.1 | [001] | [COD 9000965](https://www.crystallography.net/cod/9000965.html), Markgraf and Reeder, Am. Mineral. 70, 590 (1985) |
| Gypsum | I2/c, a 567.9, b 1,520.2, c 652.2, β 118.43° | [001] | [COD 9017313](https://www.crystallography.net/cod/9017313.html), Pedersen and Semmingsen, Acta Cryst. B 38, 1074 (1982) |
| Hematite | R-3c, a 503.46, c 1,374.73 | [001] | [COD 9015964](https://www.crystallography.net/cod/9015964.html), Finger and Hazen, J. Appl. Phys. 51, 5362 (1980) |
| Rutile | P4<sub>2</sub>/mnm, a 459.37, c 295.87 | [001] | [COD 9015662](https://www.crystallography.net/cod/9015662.html), Howard, Sabine and Dickson, Acta Cryst. B 47, 462 (1991) |
| Silicon | Fd-3m, a 543.0941 | [110] | [COD 9011998](https://www.crystallography.net/cod/9011998.html), Hom, Kiszenick and Post, J. Appl. Cryst. 8, 457 (1975) |
| Polyethylene | Pnam, a 712.1, b 485.1, c 254.8 at 4 K | the chains | [Phys. Rev. B 58, 8416 (1998)](https://www.chm.bris.ac.uk/pt/allan/Research/papers/pe-prb-1998.pdf), table I |
| Aluminium | Fm-3m, a 404.958 | [111] | [COD 9008460](https://www.crystallography.net/cod/9008460.html), Wyckoff, Crystal Structures 1 (1963) |
| Nickel | Fm-3m, a 352.387 | [111] | [COD 9008476](https://www.crystallography.net/cod/9008476.html), the same |
| Silver | Fm-3m, a 408.62 | [111] | [COD 9008459](https://www.crystallography.net/cod/9008459.html), the same |
| Lead | Fm-3m, a 495.05 | [111] | [COD 9008477](https://www.crystallography.net/cod/9008477.html), the same |
| Zinc | P6<sub>3</sub>/mmc, a 266.48, c 494.67 | [001] | [COD 9008522](https://www.crystallography.net/cod/9008522.html), the same |
| Titanium | P6<sub>3</sub>/mmc, a 295.0, c 468.6 | [001] | [COD 9008517](https://www.crystallography.net/cod/9008517.html), the same |

Bitumen has no cell. Its flakes of fused rings, their stacks and their sulphur are inferred. The sheets of gypsum lean against the beam. After twelve rows a plate of the model meets its neighbour 17 pm off along the beam, where the picture has no depth. The 291 pm of chromium are part of published links. Later work has 288.5 pm, so its density comes out 2.5 % low.

## Substances, finishes and walls

`optics/substance.py` holds one row for each substance: 117 of them, from brick and slate to bread and skin. A row names measured samples, a pattern with its trade sizes, a gloss and what most of it consists of. The build turns the rows into numbers for both kernels (`optics/substance-table.h`, and `dist/substance.js` for the page and the GPU, which reads them from the atlas buffer). A new substance is a new row at the end. Neither kernel gets a new branch. `tests/finish.mjs` adds one to a running kernel to show it.

- **The colour is an integral.** Reflectance spectra in `optics/measured` are integrated with the CIE 1931 observer under daylight D65 (`optics/colour.py`). A spectral still reads twelve bands of the same measurement. `basis` says how a colour is known: `spectrum` (measured), `like` (measured on a like material), `constants` (computed from measured optical constants) or `none` (estimated). The page says it next to the name. Roughness, relief and grain are estimates in every row.
- **The pattern keeps the colour.** Bricks, boards, tiles, veins, weaves, loose stones and the crystals of granite are averages over the footprint of the pixel. From half a millimetre to ten metres a pixel, an area keeps its measured colour within 3 %, in the sun as well. A still asks at many places in a pixel and a moving view at one. So the formula of a moving view filters over 1.4 pixels: grain may get softer in motion, never crisper.
- **The gloss adds nothing.** What a surface mirrors is taken from what it scatters. Metals follow the exact Fresnel equations with measured constants. No substance returns more light than it gets. Where a moving view traces no ray for a gloss, it shows the sky or the street in the direction that a ray of the still would take, so the underside of a roof does not mirror the sky.

A solid is sixteen numbers. Those that say what it is made of:

| Solid | Substance | Colour |
| --- | --- | --- |
| Box 7, ball 9, triangle 2, facet 21, turned solid 22, limb 24, hull 25 | word 10 is 200 + substance | word 9 |
| Street 3 | word 14 is 200 + substance | as measured |
| Wall 1 with word 11 = 5 | word 15, see below | word 14 |

The colour word is 0 for the measured colour. Below 1 it makes the tone of a piece 15 % darker to 15 % lighter. From 1 on it is a colour from the map, 1 + 65536 r + 256 g + b with square roots in 8 bits. `dist/solids.js` reads and writes all of these words.

**Limbs and hulls.** A limb is the way of a ball that changes its width: a leg, a neck, a cushion. A hull is a box cut by up to twelve planes: the body of a car, a seat, a boat. A row of `optics/hull.py` says what is cut away, with the outlines from beside, from above and from ahead. The generator checks that the body fills its box and that every cut takes something away. The rows lie in the atlas buffer behind the substances, so a new shape is no new line of a kernel. Only the look of an edge is round, its outline stays sharp. `tests/solids.mjs` compares both with a convex body that a ray is cut against, `tests/eclipse.mjs` the soft shadow of a moving frame with rays to every part of the sun.

**Walls.** `optics/facade.py` holds one row for each style: how far apart windows stand, how deep they lie, sills, borders, arches, bars, shutters, railings, balconies, courses, posts and the cornice. `optics/facade.wgsl` is the only drawing code and serves both kernels. Every part is a share of the pixel, so from two millimetres to ten metres a pixel a wall keeps its colour within 5 %, its share of glass within 3.5 points and its sunlight within 12 %. `tests/walls.mjs` compares the shadows and the view into the windows with a solid that is walked through in small steps. Word 15 is substance + 128 style + 4096 (sixteenths of a metre from floor to floor) + 524288 (eighths of a metre from bay to bay). Word 9 is a number of the house from 0 to 1, word 10 the program of the rooms + 64 times the sevenths of them that are lit in the evening. The sizes in a style are typical of its time and place. They are not measured on the building that wears it, and the page says so.

**In the deep zoom** a substance becomes the closest composition that has a model. The page names the constituent when the model stands in for another one.

| Model | Drawn as it is | Stands in for |
| --- | --- | --- |
| 0 Cellulose | `clapboard` `wood-shingle` `thatch` `sedum` `lawn` `decking` `oak` `walnut` `pine` `beech` `teak` `plywood` `cotton` `linen` `denim` `paper` `cardboard` `rattan` `cork` `bread` `leaf` `bark` `painted-wood` | carbon: `carbon-fibre` |
| 1 Protein | `wool-carpet` `felt` `silk` `leather-brown` `leather-black` `skin` `hair` `velvet`, `feather`, `fur`, `hide`, `scale`, `horn` |  |
| 2 Silica | `sandstone` `brownstone` `granite-grey` `granite-red` `slate-cladding` `glass-clear` `glass-tinted` `glass-block` `slate-roof` `granite-sett` `cobble` `trachyte` `gravel` `compacted` `sand` `soil` `chalkboard` `enamel` | kaolinite: `brick-red` `brick-brown` `brick-stock` `terracotta` `ceramic-tile` `pantile` `plain-tile` `kawara` `brick-paving` `porcelain` |
| 3 Water | `ice` `snow` |  |
| 5 Gold | `gold` |  |
| 6 Chromium | `chrome` |  |
| 7 Iron | `steel-painted` `stainless-steel` `corten` `cast-iron` |  |
| 8 Copper | `copper` `copper-patina` `bronze` `brass` |  |
| 9 Calcite | `concrete-cast` `concrete-block` `concrete-panel` `lime-render` `limestone` `marble-white` `marble-dark` `travertine` `timber-frame` `concrete-tile` `roof-gravel` `paving-slab` `tactile-paving` `terrazzo` `concrete-polished` |  |
| 10 Gypsum | `plaster-smooth` |  |
| 11 Aluminium | `aluminium` `composite-panel` `standing-seam` |  |
| 12 Zinc | `corrugated-steel` `zinc` `galvanized-steel` |  |
| 15 Rutile | `paint` `brick-painted` |  |
| 17 Polyethylene |  | polymer: `vinyl-siding` `roof-membrane` `tartan` `linoleum` `plastic-gloss` `plastic-matte` `rubber` `foam` `car-paint` `metallic-paint` `wax` |
| 18 Bitumen | `asphalt-shingle` `bitumen` `asphalt-new` `asphalt-worn` |  |
| 20 Silver | `mirror` |  |
| 21 Lead | `lead` |  |

## Ladders: what a thing is made of

A close-up of a substance leads through named levels, from about a centimetre to a nanometre. The rows are in `dist/ladder.js`, `ladder-stone.js`, `ladder-grown.js` and `ladder-made.js`, one ladder for each substance. They load after the first picture. `dist/micro.js` picks the levels that the film can show and writes them behind the packet, at most twenty records of 28 numbers. `optics/micro.wgsl` draws them, and `optics/detail.py` turns the same source into C for the processor.

Each level says how large its parts are, where that number comes from, and how it is known:

- **Measured:** the size is published for this substance and somebody has opened the source.
- **Worked out:** the size follows from another published number or from a related material.
- **Drawn:** the size is typical, and the pattern is our idea of it.

The pattern is always drawn. A size being measured does not make the picture a micrograph. Light resolves nothing below 200 nm, so smaller levels have shades and no colour.

A level enters while its parts are smaller than a pixel, and it leaves as a slope and a tone that fade over several octaves. So nothing appears at once. Lattice places are computed in doubles from the place that was picked, which keeps a pattern where it is through the whole descent. `tests/ladder.mjs` checks both.

## Verification

Run from the repository root. The film tests use the generated kernels.

| Test | What it holds the probes to |
| --- | --- |
| `probe-table` | Every number of the readout against textbook values, and what may be called measured |
| `probe-optics` | Two points merge below the limit and part above it, under each probe |
| `probe-noise` | Variance equals mean at the stated dose, on the CPU film and in the shader of the screen |
| `probe-physics` | 1/cos tilt, back-scatter, the exponent 1.7, Slater shells, Fermi density and the running coupling, read from the kernel's own formulas, tables and films |
| `crystals` | Bond lengths, neighbours, formulas and densities of the metals, the minerals and polyethylene, read back from both kernels |
| `probe-picture` | One zoom from 10 cm to 0.5 am without a jump, and no colour in an electron picture |
| `probe-size` | The same field on films of 48, 96 and 192 pixels |
| `film-batches` | A view gives the same film in any strips, in any batches of samples and after any other view |
| `section-film` | A film and one of twice the size agree from 180 nm to 0.65 fm. Rows of atoms under two pixels leave no false fringes |
| `probe-view` | The Model switch in links, agents and files, and the iris of **Lens DOF** |
| `probe-model` | A frame without a probe carries no word of one, and 53 studios and drawings are those from before the probes, bit for bit |
| `device-parity` | Both kernels, and the screen against the developed film. Needs a WebGPU device |

```sh
sh optics/build.sh
for name in substance finish reflection solids walls surface-names material-order boardwalk intrinsic-material optical-sites depth lattice; do
  node "tests/$name.mjs" || exit 1
done
for id in 6 7 8 9 15 17; do
  MATERIAL=$id node tests/section-film.mjs || exit 1
  SWEEP=1 MATERIAL=$id node tests/section-film.mjs || exit 1
done
```

Three tests need a GPU (`--device` in `tests/check-build.py`). `device-parity` compares both kernels, also on samples of every substance and on a wall of every style. `eclipse` compares the soft shadows of a moving view with rays to every part of the sun, and `gleam` compares its colours with an exposure.

A material must not ask for light on its own. The driver copies the walk through the city into every place that starts one, so each such place adds about a tenth to the wait of a first visit. Set the colour, the normal and the gloss, and let the common lines at the end of `shade()` ask for the sun and the lamps. `tests/pipeline.mjs` counts the copies.

For an exact timing comparison of two compatible kernels use `node tests/reference/section-cost.mjs BEFORE.wasm dist/lens.wasm`. Set `MATERIALS=6` only when the older kernel predates IDs 6–8.
