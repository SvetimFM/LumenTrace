# Surface composition and limits

The permanent record is a world address, a rest-space contact, an entity and instance, a material number, and any authored edits. The renderer can discard the generated mesh, local cells, image samples and acceleration structures. Loading those again uses the same signed coordinates and seed. A camera move, a larger film or a new worker never selects a new material.

## What is encoded

- `dist/surface-material.js` resolves a hit and coats the geometry for optical transport. Each instance can have more than one finish. The cache uses shape and finish, independent of primitive order. A deck plank stores its wood seed and a second finish seed for the six recessed fasteners. A cable uses its own round profile and strand coordinates. Both are intersected by the district ray query. A dry window and a window with surface water have different interfaces.
- `optics/composition.py` owns the append-only indices, atomic numbers, chosen isotopes and model lengths. The build emits `dist/composition.js` and functions for the two kernels. A saved site retains its original material index. New setups register their geometry and finish mappings in `dist/environments.js`.
- `dist/lattice.js` resolves the signed cell and the displacement to a highlighted site. The absolute address stays in JavaScript. The film receives the local displacement, basis and reduced phase. The sample under the cursor and the nearest illustrated core have separate IDs. Changing the sample is an explicit operation.
- The light microscope and a free inspection have different entrance optics. Below the entrance to the model, read the label, nominal long-edge field and limitations in the viewfinder or capture data. A representative constituent does not establish the composition of an object. All atomic and subatomic images are illustrations. Orbital brightness, trajectory lines, nucleus sizes, colours and quark positions are visual conventions.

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

Unknown district finishes and unknown custom materials fall back to model 2 with an explicit unidentified-material flag. A material registered with an authored setup takes precedence. Mineral and biological proxies simplify heterogeneous surfaces. The chemistry of the exact address is not measured. The single-element crystal models omit oxide thickness, temperature-dependent strain, impurities, alloy fractions and lattice disorder. A seed compresses a reproducible *model* of the material. It cannot infer this missing information.

For the two body-centred cubic models the (100) plane alternates square layers displaced by half a cell. The unit cell edges are 286.65 pm for [iron](https://www.webelements.com/iron/crystal_structure.html) and 291 pm for [chromium](https://www.webelements.com/chromium/crystal_structure.html). For [copper](https://www.webelements.com/copper/crystal_structure.html) the cubic edge is 361.49 pm. Its face-centred (111) projection has in-plane spacing a/√2 and layer separation a/√3. The chosen mass numbers are examples from the isotope tables for [iron](https://physics.nist.gov/cgi-bin/Compositions/stand_alone.pl?ele=Fe), [chromium](https://physics.nist.gov/cgi-bin/Compositions/stand_alone.pl?ele=Cr) and [copper](https://physics.nist.gov/cgi-bin/Compositions/stand_alone.pl?ele=Cu).

## Verification

Run from the repository root. The film tests use the generated kernels.

```sh
sh optics/build.sh
for name in material-order boardwalk intrinsic-material optical-sites depth lattice; do
  node "tests/$name.mjs" || exit 1
done
for id in 6 7 8; do
  MATERIAL=$id node tests/section-film.mjs || exit 1
  SWEEP=1 MATERIAL=$id node tests/section-film.mjs || exit 1
done
```

For an exact timing comparison of two compatible kernels use `node tests/reference/section-cost.mjs BEFORE.wasm dist/lens.wasm`. Set `MATERIALS=6` only when the older kernel predates IDs 6–8.
