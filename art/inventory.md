# Art Inventory

Every exported art asset. Keys are the `public/art/manifest.json` keys. Type is the manifest list: `sprite` (PNG plus JSON in Aseprite's json-hash format, tags from frameTags), `image` (PNG), `font` (BMFont) or `sound`.

`<zone>` is a zone's art id, easiest to hardest: high-park, cabbagetown, kensington-market, the-beaches, distillery-district or yonge-street.

Road sprites have depth variants `<key>@94`, `@88`, `@81`, `@75`, `@69`, `@62`, `@56` and `@50` ([depth scaling](style-guide.md#depth-scaling)): every dog, road object, pickup, roadside prop and ambient sprite, except the sky movers and the `ui-warning` cues.

## People and dogs

| Key                      | Type   | Size                | Tags                                                | Note                                                                                                                                                                  |
| ------------------------ | ------ | ------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dog-<name>`             | sprite | 54×54, 48×48, 38×38 | `walk`, `react`, `pull`, `tell`, `idle`, `shake`    | large 54: kilo (Alaskan Malamute), penny, sequoia (Great Pyrenees); medium 48: archie (the starter), lady, pepe (a miniature poodle); small 38: buddy, ginger, reggie |
| `face-dog-<name>`        | sprite | 32×32               | `happy`, `neutral`, `upset`                         | Dog cards and pickers; each drawn from the frame's bottom edge at the largest size that fits every mood whole                                                         |
| `face-owner-<name>`      | sprite | 32×32               | `happy`, `neutral`, `upset`, `fired`, `worried`     | Keyed by dog                                                                                                                                                          |
| `face-owner-<name>-20`   | sprite | 20×20               | `happy`, `neutral`, `upset`, `fired`, `worried`     | Keyed by dog; the game loads it, but no screen draws it                                                                                                               |
| `face-walker-<name>`     | sprite | 32×32               | `happy`, `neutral`                                  | Walker picker                                                                                                                                                         |
| `owner-<name>`           | sprite | 32×48               | `idle`, `wave`                                      | Keyed by dog; gate on first visit, waving on the end screen                                                                                                           |
| `portrait-dog-<name>`    | image  | 64×64               |                                                     | Dog pick and shop; each dog sized so its inked area is about 35, 40 or 46 px square by size class, on the bottom edge                                                 |
| `portrait-walker-<name>` | image  | 64×64               |                                                     | Walker detail card; ada, casey, mr-b, trista                                                                                                                          |
| `walker-<name>`          | sprite | 48×72               | `walk`, `react`, `stumble`, `idle`, `wave`, `cheer` | ada, casey, mr-b, trista; `wave` and `cheer` face the camera; `cheer` is the zone celebration's, drawn at 2×                                                          |

`walker-mr-b` also has `phone`: 4 frames at 400ms, drawn at 2× for his new-walker welcome. He looks down at the phone in his hands while the celebration plays around him.

`face-dog-penny` is adapted from Ada the Navigator's approved Penny portrait (`art/tools/penny-portrait.ts` in the `ada-the-navigator` repository, commit `aa750fa03de5c817639893602cc1542744035769`), which has the same owner and CC BY-NC-SA 4.0 licence. `dogs.ts` draws the face at 37 units, then rounds the crown and outer ears, narrows the forehead and wraps the collar, leaving the expressions unchanged. Her road poses share the rounded silhouette and keep the standing legs, otter tail and contact anchors. Alpha bounds are `[left, top, right, bottom]`, with right and bottom exclusive:

| Frames                                | Alpha bounds  |
| ------------------------------------- | ------------- |
| `happy`                               | `[3,2,30,32]` |
| `neutral`                             | `[2,2,31,32]` |
| `upset`                               | `[1,2,32,32]` |
| `happy` and `neutral` union, on Start | `[2,2,31,32]` |
| All-mood union                        | `[1,2,32,32]` |

Road character tags keep their names and order. Frame ranges below are inclusive; all depth variants of a pack dog carry the same tag ranges and durations. Faces and portraits keep their separate semantic poses and sizes.

| Family              | Tag       | Frames | Per-frame timing | Full cycle |
| ------------------- | --------- | ------ | ---------------- | ---------- |
| Pack dog            | `walk`    | 0–7    | 75ms             | 600ms      |
| Pack dog            | `react`   | 8–11   | 60ms             | 240ms      |
| Pack dog            | `pull`    | 12–15  | 80ms             | 320ms      |
| Pack dog            | `tell`    | 16–19  | 125ms            | 500ms      |
| Pack dog            | `idle`    | 20–23  | 300ms            | 1200ms     |
| Pack dog            | `shake`   | 24–27  | 60ms             | 240ms      |
| Walker              | `walk`    | 0–7    | 80ms             | 640ms      |
| Walker              | `react`   | 8–9    | 120ms            | 240ms      |
| Walker              | `stumble` | 10–13  | 90ms             | 360ms      |
| Walker              | `idle`    | 14–15  | 400ms            | 800ms      |
| Walker              | `wave`    | 16–19  | 150ms            | 600ms      |
| Walker              | `cheer`   | 20–23  | 120ms            | 480ms      |
| Walker (Mr. B only) | `phone`   | 24–27  | 400ms            | 1600ms     |

Walks keep planted contacts, readable returning feet and their frame-0 feet anchors. The walker's leash sockets are 20px above the feet and 16px either side, and each dog keeps its collar socket. Measure visual extents separately from the logical geometry. Pack reactions finish their landing and shake recovery over the rest baseline. Generic human strides use 8 frames at 50ms (400ms total), and `couple`, `stroller` and `tour-group` use 8 at 80ms (640ms total); bespoke occupations, signatures and other full-cycle cadences stay distinct.

## Road objects

| Key                              | Type   | Size   | Tags                                             | Note                                                                                                                                                    |
| -------------------------------- | ------ | ------ | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `art-sculpture`                  | sprite | 48×48  | `idle`                                           | Minor, Distillery District, 1 lane; three closed wooden shipping crates with broad plank faces and bold timber braces                                   |
| `ball-bounce`                    | sprite | 24×36  | `idle`, `bounce`                                 | Minor crosser; white with red stripes                                                                                                                   |
| `barrel-stack`                   | sprite | 48×48  | `idle`                                           | Minor, Distillery District, 1 lane; three whisky barrels with recessed plank-built oak heads and silver hoops, stacked on a pallet                      |
| `beach-umbrella`                 | sprite | 48×72  | `idle`                                           | Minor, The Beaches, 1 lane; someone's spot in the road: a red and white umbrella in a sand mound, a striped towel and a cooler                          |
| `bench`                          | sprite | 112×36 | `idle`                                           | Minor, 2 lanes                                                                                                                                          |
| `big-screen-promo`               | sprite | 48×72  | `walk`, `idle`                                   | Encounter, Yonge Street; a street team promoter with a shoulder camera and a mic                                                                        |
| `brewery-dray`                   | sprite | 176×64 | `push`, `idle`, `cue`                            | Crosser, Distillery District, 3 lanes; an electric tug side on, facing right, mirrored for left, towing a flatbed of wooden kegs, stop and go           |
| `busker`                         | sprite | 48×72  | `idle`                                           | Yonge Street; a fixed busker facing the pack, strumming a guitar behind an open case of sheet music and a sign, no coins                                |
| `cargo-bike`                     | sprite | 48×72  | `ride`                                           | Minor, Kensington Market, 1 lane by 2 rows; rides at the pack, a box of flowers over its front wheel                                                    |
| `chase-cat`, `chase-rabbit`      | sprite | 38×38  | `idle`, `run`; the rabbit also `hop`             | The cat and bunny movers                                                                                                                                |
| `chase-duckling`                 | sprite | 20×24  | `idle`, `run`, `hop`                             | One duckling, at the grouped sprite's bird size, for a leader and two independently positioned followers; component anchors below                       |
| `chase-ducklings`                | sprite | 38×38  | `idle`, `run`, `hop`                             | The ducklings mover; `hop` crosses the lanes in side view                                                                                               |
| `chase-pigeons`                  | sprite | 38×38  | `idle`, `run`, `flee`                            | The pigeons mover; `flee` flies off up the road, seen from behind                                                                                       |
| `cheese-crates`                  | sprite | 48×48  | `idle`                                           | Encounter, Distillery District and Kensington Market; a crate of cheese wheels and a blue wedge at a shop door, stink wisps rising                      |
| `cherry-trees`                   | sprite | 176×72 | `idle`                                           | Minor, High Park, 3 lanes; its sakura grove, three cherry trees in blossom on a low stone curb                                                          |
| `clothing-rack`                  | sprite | 48×48  | `idle`                                           | Minor, Kensington Market, 1 lane; a rolling rack of vintage clothes                                                                                     |
| `couple`                         | sprite | 112×72 | `walk`, `idle`                                   | High Park, Kensington Market and The Beaches, 2 lanes; a couple strolling arm in arm, facing the player                                                 |
| `coyote`                         | sprite | 48×48  | `idle`, `walk`, `step`                           | Mover; steps toward the pack in any direction; three-quarter front, angled right, mirrored for left                                                     |
| `crosstown-bus`                  | sprite | 176×64 | `push`, `idle`, `cue`                            | Crosser, Yonge Street, 3 lanes; a TTC bus side on, facing right, mirrored for left: red and white, stop and go, its doors open at the stop              |
| `cyclist`                        | sprite | 48×72  | `ride`                                           | Minor; rides down a lane                                                                                                                                |
| `delivery-cyclist`               | sprite | 48×72  | `ride`, `merge`                                  | Kensington Market, Distillery District, Yonge Street; lane rider toward the pack, turquoise insulated rear box; `merge` leans right, mirrored left      |
| `delivery-truck`                 | sprite | 56×54  | `idle`, `drive`                                  | 1 lane by 3 rows, a box van from behind; `drive` drives down its lane                                                                                   |
| `drop-<gear>`                    | sprite | 24×24  | `idle`                                           | Gear drop: fanny-pack, hall-pass, lucky-collar, running-shoes, whistle; the shop's gear with a yellow sparkle at a top corner                           |
| `dropped-ice-cream`              | sprite | 48×72  | `idle`                                           | Encounter, The Beaches; a kid looking down at her cone tipped over in a pink puddle                                                                     |
| `escaped-capybara`               | sprite | 48×48  | `idle`, `walk`                                   | Minor mover, High Park; a slow stepper; side view facing right                                                                                          |
| `fallen-log`                     | sprite | 112×36 | `idle`                                           | Minor, High Park, 2 lanes; a fallen oak trunk with a ringed sawn end, moss and mushrooms                                                                |
| `ferrets`                        | sprite | 96×48  | `idle`, `run`                                    | Crosser, High Park, 2 lanes; a sable and a champagne ferret bounding nose to tail, side on, facing right, mirrored for left                             |
| `flower-cart`                    | sprite | 112×66 | `idle`                                           | Minor, Cabbagetown, 2 lanes; a violet flower cart under a lilac umbrella, buckets of flowers on its counter                                             |
| `food-cart-vendor`               | sprite | 48×72  | `push`, `idle`, `cue`                            | Kensington Market, 1 lane; a stop-and-go mover pushing a churro cart under a turquoise and cream awning down its lane, facing the pack                  |
| `friendly-neighbour`             | sprite | 48×72  | `walk`, `wave`, `idle`                           | Lucky; a dog lover with a red heart on her top and one floating at her top right; `walk` steps, the heart lifting with her; `wave` crouches and pats    |
| `fruit-cart`                     | sprite | 112×66 | `idle`                                           | Minor, Kensington Market, 2 lanes; a green fruit and vegetable cart under a moss and cream umbrella                                                     |
| `gardener`                       | sprite | 48×72  | `push`, `idle`, `cue`                            | Cabbagetown; a slow rider down a lane at the pack, walking behind a wheelbarrow of autumn leaves, facing the player                                     |
| `goose`                          | sprite | 48×48  | `run`, `idle`                                    | Mover; side view facing right, mirrored for left                                                                                                        |
| `granny-cart-shopper`            | sprite | 48×72  | `walk`, `idle`, `cue`                            | Kensington Market, 1 lane; an older shopper in a headscarf facing the pack, pulling a red and green tartan shopping cart of greens and a baguette       |
| `green-bin-spill`                | sprite | 48×48  | `idle`                                           | Encounter, Kensington Market and Yonge Street; Toronto green bin knocked over, its lid propped open, a wheel up, scraps and banana peel spilling out    |
| `hedge`                          | sprite | 176×42 | `idle`                                           | Minor, 3 lanes                                                                                                                                          |
| `hen`                            | sprite | 48×48  | `idle`, `run`                                    | Crosser, Cabbagetown; a Riverdale Farm hen got loose, a Rhode Island Red, side view facing right, mirrored for left                                     |
| `hopscotch-kid`                  | sprite | 48×72  | `hop`, `idle`, `cue`                             | Mover, Cabbagetown, Distillery District and Kensington Market, 1 lane; a kid hopping on one foot facing the pack, a ponytail and a pink striped top     |
| `hot-dog-cart`                   | sprite | 112×66 | `idle`                                           | Minor, High Park and Kensington Market, 2 lanes; a street meat cart under a striped umbrella                                                            |
| `ice-cream-cart`                 | sprite | 112×66 | `idle`                                           | Minor, Distillery District and The Beaches, 2 lanes; a turquoise ice cream cart, scoop tubs on its counter                                              |
| `ice-cream-bike`                 | sprite | 48×72  | `push`, `idle`, `cue`                            | The Beaches, 1 lane, stop and go; a vendor pedalling a freezer box at the pack under a red and white umbrella, ringing its bell to restart              |
| `ice-cream-truck`                | sprite | 56×60  | `idle`, `drive`                                  | 1 lane by 3 rows, a mover from behind                                                                                                                   |
| `iron-fence-2`                   | sprite | 112×36 | `idle`                                           | Minor, Cabbagetown, 2 lanes; a black wrought-iron fence of spear-topped pickets between ball-capped posts on a stone curb                               |
| `iron-fence-3`                   | sprite | 176×36 | `idle`                                           | Minor, Cabbagetown, 3 lanes; the same fence, a lane wider                                                                                               |
| `jogger`                         | sprite | 48×72  | `run`                                            | Mover down a lane at the pack, facing it                                                                                                                |
| `keg-dolly-worker`               | sprite | 48×72  | `push`, `idle`, `cue`                            | Distillery District, 1 lane, stop and go; a brewery worker pushing one tall cylindrical steel keg with curved shoulders and two rolling hoops           |
| `kid-on-a-bike`                  | sprite | 48×72  | `ride`                                           | Mover down a lane at the pack, facing it                                                                                                                |
| `leaf-bag`                       | sprite | 48×48  | `idle`                                           | Minor, High Park and Cabbagetown, 1 lane; a kraft paper yard-waste bag tipped on its side, spilling crimson, red and brown leaves                       |
| `lifeguard-chair`                | sprite | 48×72  | `idle`                                           | Minor, The Beaches, 1 lane; a tall wooden chair under a yellow and white umbrella                                                                       |
| `little-free-library`            | sprite | 48×48  | `idle`                                           | Minor, Cabbagetown, 1 lane; a book box shaped like a tiny house on a post in a planter, its glass door showing book spines                              |
| `loose-dog`                      | sprite | 48×48  | `idle`, `run`                                    | Crosser; the `other-dog` corgi with a broken leash                                                                                                      |
| `lost-wallet`                    | sprite | 24×24  | `idle`                                           | Lucky                                                                                                                                                   |
| `mail-carrier`                   | sprite | 48×72  | `walk`, `idle`                                   | Minor Wander mover, Cabbagetown, Distillery District and Yonge Street                                                                                   |
| `market-stall-2`                 | sprite | 112×48 | `idle`                                           | Minor, Kensington Market, 2 lanes; a flea market's folding tables of goods under a deep striped awning                                                  |
| `market-stall-3`                 | sprite | 176×48 | `idle`                                           | Minor, Kensington Market, 3 lanes; the same stall, a table wider                                                                                        |
| `minor-scooter`                  | sprite | 48×72  | `idle`, `pull-out`, `ride`                       | The scooter mover; `ride` carries a rider down its lane, facing the pack                                                                                |
| `newspaper-box`                  | sprite | 48×48  | `idle`                                           | Minor, Yonge Street, 1 lane; three chained newspaper boxes (sky blue, red, yellow) on a concrete pad                                                    |
| `newspaper-cart`                 | sprite | 112×66 | `idle`                                           | Minor, Yonge Street, 2 lanes; an azure newspaper cart under a flat cobalt roof lettered NEWS                                                            |
| `other-dog`                      | sprite | 48×48  | `walk`, `idle`                                   | Encounter; a corgi                                                                                                                                      |
| `other-dog-owner`                | sprite | 48×72  | `walk`, `idle`                                   | Walks behind `other-dog`                                                                                                                                |
| `park-rangers-cart`              | sprite | 48×72  | `push`, `idle`, `cue`                            | High Park, 1 lane; a park ranger's utility cart, stop and go, facing the pack; an amber roof light and a leaf bag in the bed                            |
| `parked-car`                     | sprite | 56×42  | `idle`, `pull-out`, `drive`                      | Minor, 1 lane by 3 rows; `pull-out` pulls right, mirrored for left                                                                                      |
| `patrol-buggy`                   | sprite | 112×64 | `push`, `idle`, `cue`                            | Crosser, The Beaches, 2 lanes; a lifeguard buggy side on, facing right, mirrored for left: red and white with a rescue cross, towing a rescue board     |
| `pedicab`                        | sprite | 48×72  | `ride`                                           | Minor, Distillery District and Yonge Street; a bike taxi carrying a passenger on its padded bench under a cobalt canopy, facing the pack                |
| `porch-cat`                      | sprite | 48×48  | `idle`, `walk`                                   | Encounter, Cabbagetown; a white calico lounging, side view facing right                                                                                 |
| `porch-steps`                    | sprite | 48×48  | `idle`                                           | Minor, Cabbagetown, 1 lane; brick steps with a jack-o'-lantern                                                                                          |
| `pothole`                        | sprite | 112×48 | `idle`                                           | Encounter, Kensington Market, Distillery District, Yonge Street; 2 lanes; broken far rim, deep wall, murky water, lit near lip, tipped slab; decal      |
| `produce-crates`                 | sprite | 48×48  | `idle`                                           | Minor, Kensington Market, 1 lane; three blue plastic crates, two stacked under tomatoes and one of bok choy, no awning or wheels                        |
| `puddle`                         | sprite | 112×48 | `idle`                                           | Encounter, 2 lanes; ground decal drawn under everything                                                                                                 |
| `rollerblader`                   | sprite | 48×72  | `ride`                                           | Minor, The Beaches; skates down a lane at the pack                                                                                                      |
| `rolling-barrel`                 | sprite | 48×48  | `idle`, `run`                                    | Minor crosser, Distillery District; a whisky barrel rolling end-on, its broad pale repair plank and bung turning with the wooden head                   |
| `sandcastle`                     | sprite | 48×72  | `idle`                                           | Minor, The Beaches, 1 lane                                                                                                                              |
| `segway-tour-rider`              | sprite | 48×72  | `ride`                                           | Distillery District, 1 lane; rides a Segway down a lane at the pack, a hi-vis yellow vest and an orange pennant on a whip pole                          |
| `sign-spinner`                   | sprite | 48×72  | `hop`, `idle`, `cue`                             | Mover, Yonge Street, 1 lane; a hopping stepper facing the pack, twirling a red and yellow arrow sign                                                    |
| `skunk`                          | sprite | 48×48  | `idle`, `walk`                                   | Encounter; centred on `skunk-cloud`                                                                                                                     |
| `skunk-cloud`                    | sprite | 112×60 | `loop`                                           | 2×2 lanes and rows; a low haze under the skunk                                                                                                          |
| `snatch-raccoon`                 | sprite | 38×57  | `walk`, `flee`, `idle`, `stalk`, `step`          | The raccoon mover; grey-brown, masked, a ringed tail, a knotted bundle at its chest; `stalk` and `step` creep on all fours, the bundle shouldered       |
| `snatch-seagull`                 | sprite | 32×48  | `walk`, `flee`, `idle`                           | The seagull mover, a knotted grey-brown bundle in its beak; flees flying                                                                                |
| `social-frisbee-dog`             | sprite | 48×48  | `walk`, `idle`, `run`                            | The frisbee dog mover; a border collie, drawn 0.82× across                                                                                              |
| `squirrel`, `squirrel-dash`      | sprite | 48×48  | `idle`, `run`                                    | Encounter and crosser; Toronto's black squirrel                                                                                                         |
| `stilt-walker`                   | sprite | 48×96  | `walk`, `idle`, `cue`                            | Mover, Distillery District and Kensington Market, 1 lane; a stilt walker facing the pack, striped trousers and a top hat                                |
| `stink-garbage-truck`            | sprite | 56×60  | `idle`, `drive`                                  | The garbage truck mover; `drive` reverses down its lane                                                                                                 |
| `streetcar`                      | sprite | 56×66  | `idle`, `drive`                                  | 1 lane by 3 rows, a mover; a red TTC Flexity from behind; `drive` drives up its lane                                                                    |
| `streetcar-platform`             | sprite | 176×48 | `idle`                                           | Minor, Yonge Street, 3 lanes, its own 3-lane static; a TTC streetcar stop island, a tall red-roofed glass shelter and a stop sign on a platform         |
| `stroller`                       | sprite | 48×72  | `walk`                                           | Mover up a lane, from behind                                                                                                                            |
| `strolling-busker`               | sprite | 48×72  | `walk`, `idle`, `cue`                            | Kensington Market, 1 lane; a guitarist walking, facing the pack, playing a red guitar on a strap; `cue` is a strum flourish                             |
| `taxi`                           | sprite | 56×42  | `drive`, `cue`, `merge`                          | Mover, Yonge Street, 1 lane by 2 rows; a gold Toronto cab from behind; `cue` blinks the right indicator, `merge` angles right, mirrored for left        |
| `thief`                          | sprite | 48×72  | `walk`, `flee`, `idle`                           | Encounter; a masked thief in a striped shirt, the walker's green tip pouch dangling from his fist                                                       |
| `tip`, `treat`                   | sprite | 24×24  | `idle`                                           | Pickups                                                                                                                                                 |
| `tour-group`                     | sprite | 112×72 | `walk`, `idle`, `cue`                            | Distillery District, 2 lanes; a guide facing the pack, a flag up on a closed umbrella, two tourists behind                                              |
| `tourist`                        | sprite | 48×72  | `walk`, `idle`                                   | The Beaches, Distillery District and Yonge Street; facing the pack, a sun hat, a camera on a strap and an open map                                      |
| `tourist-train`                  | sprite | 176×64 | `push`, `idle`, `cue`                            | Crosser, High Park, 3 lanes; a trackless train side on, facing right, mirrored for left: a red engine and two open cars, stop and go                    |
| `trash-can`                      | sprite | 48×48  | `idle`                                           | Minor, 1 lane                                                                                                                                           |
| `ttc-bus`                        | sprite | 56×66  | `idle`, `drive`                                  | Minor, Yonge Street, 1 lane by 3 rows; a TTC bus from behind, red and white, slower than the road                                                       |
| `ui-warning-wander`              | sprite | 16×16  | `pulse`                                          | A "?" over a wanderer before each step                                                                                                                  |
| `ui-warning`, `ui-warning-arrow` | sprite | 16×16  | `pulse`; the arrow also `down-pulse`, `up-pulse` | Hazard cue at the lane edge                                                                                                                             |
| `velvet-rope`                    | sprite | 112×36 | `idle`                                           | Minor, Distillery District, 2 lanes; brass stanchions and a red rope                                                                                    |
| `volleyball-net-3`               | sprite | 176×42 | `idle`                                           | Minor, The Beaches, 3 lanes; a white-banded net between white posts, a red and white antenna over each end, a volleyball half sunk in the sand under it |
| `volleyball-player`              | sprite | 48×72  | `run`, `dive`, `idle`                            | The Beaches; a beach volleyball player in a visor darting across side on, diving one lane after a ball                                                  |
| `wedding-photo-shoot`            | sprite | 112×72 | `idle`                                           | Encounter, Distillery District and The Beaches, 2 lanes; a bride, and a kneeling photographer whose flash fires                                         |

`flower-cart`, `fruit-cart`, `hot-dog-cart`, `ice-cream-cart` and `newspaper-cart` are skins of one street cart obstacle: they share a chassis, a 112×66 frame and opaque extents. A neighbourhood with two skins picks one per spawn.

### Duckling components

`chase-duckling` is one bird of `chase-ducklings`, at its native 38/32 drawing scale. The game draws three instances: one leader and two delayed followers, with no adult. Never stretch a component to the grouped 38×38 frame.

Every component depth has `idle` frames 0–1 at 300ms each, `run` frames 2–5 at 80ms each and `hop` frames 6–9 at 100ms each. Front views face the player; `hop` faces right and is mirrored for left. Position and animate each component independently. Gameplay owns the path and collision rules.

Anchors below are `(x,y)` in frame pixels. The baseline is one row below frame 0's last opaque pixel; the runtime manifest's `feetY` names that last opaque row instead. Use the listed frame size and anchor for the selected depth, without enlarging the bird. Opaque union rectangles are `[left,top,right,bottom)`, across all ten frames.

| Key suffix | Frame | Baseline anchor | Manifest `feetY` | Opaque union |
| ---------- | ----- | --------------- | ---------------- | ------------ |
| Base       | 20×24 | 10,23           | 22               | 2,3,19,23    |
| `@94`      | 19×23 | 9.5,23          | 22               | 3,5,19,23    |
| `@88`      | 18×21 | 9,21            | 20               | 2,4,17,21    |
| `@81`      | 16×20 | 8,20            | 19               | 2,4,16,20    |
| `@75`      | 15×18 | 7.5,18          | 17               | 1,3,14,18    |
| `@69`      | 14×17 | 7,17            | 16               | 1,4,14,17    |
| `@62`      | 13×15 | 6.5,15          | 14               | 1,3,12,15    |
| `@56`      | 11×14 | 5.5,14          | 13               | 1,3,11,14    |
| `@50`      | 10×12 | 5,12            | 11               | 1,2,10,12    |

## Effects

| Key                     | Type   | Size             | Tags              | Note                                                                                                                                                        |
| ----------------------- | ------ | ---------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fx-bark`               | sprite | 16×16            | `pop`             | Pull tell                                                                                                                                                   |
| `fx-bump`               | sprite | 48×48            | `play`            | Impact star on a plain hit                                                                                                                                  |
| `fx-bump-big`           | sprite | 64×64            | `play`            | A mover's hit                                                                                                                                               |
| `fx-debris-<material>`  | sprite | 48×48            | `play`            | Leaves (hedge, cherry trees), litter (trash can); over the bump                                                                                             |
| `fx-debuff-<debuff>`    | sprite | 60×36            | `play`            | muddy, spotlight, stinky, zoomies; 12 frames at 100ms, one foot-level copy under the lead dog; plays once; reduced motion holds frame 4                     |
| `fx-dodge`              | sprite | 48×48            | `play`            | A dog dodges a hit (small dogs always; medium and large ones with the Whistle); mirrored for a sidestep left                                                |
| `fx-heart-gain`         | sprite | 32×32            | `pop`, `fly`      | Pink heart. Pop ink bounds `[2,3,31,30)`. See [heart placement](style-guide.md#hits-and-moments).                                                           |
| `fx-heart-loss`         | sprite | 32×32            | `pop`, `fly`      | Broken heart. Pop ink bounds `[2,3,30,29)`. See [heart placement](style-guide.md#hits-and-moments).                                                         |
| `fx-hit-<encounter>`    | sprite | 77×77            | `play`            | big-screen-promo, cheese-crates, dropped-ice-cream, green-bin-spill, other-dog, porch-cat, skunk, thief, wedding-photo-shoot; the comic word is set over it |
| `fx-sparkle`            | sprite | 16×16            | `play`            | Pickup collected                                                                                                                                            |
| `fx-tip-sparkle`        | sprite | 13×13            | `play`            | Tip collected, centred about 4px above the lead dog's head; 6 frames (40, 50, 90, 70, 60, 50ms), plays once                                                 |
| `fx-splash`             | sprite | 64×48            | `play`            | Puddle                                                                                                                                                      |
| `ui-hit-flash-<colour>` | sprite | 16×64            | `play`            | amber, mauve, orange, pink, sky; left edge strip, mirrored for right                                                                                        |
| `ui-hit-label`          | sprite | 24×24 nine-slice | `normal`, `lucky` | Stretched to 176×32                                                                                                                                         |

Contact-debuff effects and their icon notices follow [Hits and moments](style-guide.md#hits-and-moments).

## Pulls and firing

| Key               | Type   | Size  | Tags                     | Note                                                             |
| ----------------- | ------ | ----- | ------------------------ | ---------------------------------------------------------------- |
| `fx-pull-fail`    | sprite | 16×16 | `play`                   | A blocked pull, over the dog's head                              |
| `ui-fires`        | sprite | 16×16 | `static`, `pulse`        | Card option that fires an owner; over the cost plaque's left end |
| `ui-pull-blocked` | sprite | 10×10 | `normal`                 | Over the bubble's top-right corner when a pull is blocked        |
| `ui-pull-bubble`  | sprite | 32×28 | `idle`, `show`, `urgent` | Over a dog pulling; the game draws its target's icon in it       |

## Road, backdrop and scenery

| Key                 | Type  | Size    | Note                                                              |
| ------------------- | ----- | ------- | ----------------------------------------------------------------- |
| `backdrop-<zone>`   | image | 360×158 | Screen rows 40 to 197; nothing static on the approach rows        |
| `road-<zone>`       | image | 320×64  |                                                                   |
| `road-<zone>-start` | image | 320×64  | A neutral cross street on rows 20 to 63, the zone on rows 0 to 19 |

### Ambient

Cosmetic movers drawn by `art/tools/ambient.ts` ([style guide](style-guide.md#ambient)). The cross street draws all but the sky movers from `@50`.

| Key                                                       | Type   | Size                       | Tags                               | Note                                                  |
| --------------------------------------------------------- | ------ | -------------------------- | ---------------------------------- | ----------------------------------------------------- |
| `ambient-airliner`                                        | sprite | 36×7                       | `fly`                              | Sky mover: an airliner far overhead with its contrail |
| `ambient-balloon`                                         | sprite | 18×26                      | `fly`                              | Sky mover over High Park                              |
| `ambient-banner-plane`                                    | sprite | 39×10                      | `fly`                              | Sky mover: a small plane towing a banner              |
| `ambient-bats`                                            | sprite | 29×11                      | `fly`                              | Sky mover: three bats at dusk, no outline             |
| `ambient-bike`                                            | sprite | 66×72                      | `ride`                             | A cyclist side on                                     |
| `ambient-bird`, `ambient-cat`, `ambient-rabbit`           | sprite | 40×40                      | `idle`, then `fly`, `run` or `hop` | A robin, a ginger tabby, a brown cottontail           |
| `ambient-blimp`                                           | sprite | 31×12                      | `fly`                              | Sky mover: a blimp with a lit sign                    |
| `ambient-bus`                                             | sprite | 126×54                     | `drive`                            | A TTC bus side on, red and white                      |
| `ambient-car`, `-car-hatchback`, `-car-van`, `-car-wagon` | sprite | 72×42, 63×42, 69×45, 75×42 | `drive`                            | Side on                                               |
| `ambient-geese`                                           | sprite | 36×18                      | `fly`                              | Sky mover over Cabbagetown, no outline                |
| `ambient-gulls`                                           | sprite | 36×12                      | `fly`                              | Sky mover: three gulls                                |
| `ambient-hawk`                                            | sprite | 24×10                      | `fly`                              | Sky mover: a red-tailed hawk soaring                  |
| `ambient-helicopter`                                      | sprite | 26×12                      | `fly`                              | Sky mover over Kensington Market                      |
| `ambient-kite`                                            | sprite | 17×28                      | `fly`                              | Sky mover: a diamond kite on its string               |
| `ambient-party-balloons`                                  | sprite | 17×27                      | `fly`                              | Sky mover: three party balloons                       |
| `ambient-pedestrian`, `ambient-pedestrian-back`           | sprite | 48×72                      | `walk`                             | A student walking toward the walker, and away         |
| `ambient-pigeons`                                         | sprite | 36×15                      | `fly`                              | Sky mover over Kensington Market                      |
| `ambient-plane`                                           | sprite | 26×10                      | `fly`                              | Sky mover over Yonge Street                           |
| `ambient-turboprop`                                       | sprite | 32×12                      | `fly`                              | Sky mover over The Beaches                            |

### Roadside props

Placed by the [Roadside](style-guide.md#roadside) table (`shared/roadside.json`): the lawn props beyond the sidewalks, the curb props on them. Drawn by `art/tools/roadside.ts`, each with one `idle` tag: a still frame, or for a prop with a light or a flag a slow loop that rests on frame 0 most of the time.

| Key                                   | Size    | Tags   | Note                                                                                                 |
| ------------------------------------- | ------- | ------ | ---------------------------------------------------------------------------------------------------- |
| `curb-barrel`                         | 30×39   | `idle` | A whisky barrel on end, oak staves                                                                   |
| `curb-bike-ring`                      | 24×48   | `idle` | Toronto's post-and-ring bike stand                                                                   |
| `curb-bollard`                        | 18×39   | `idle` | A cast-iron bollard with a gold collar                                                               |
| `curb-hydrant`                        | 27×39   | `idle` | A red hydrant under a silver cap                                                                     |
| `curb-life-ring`                      | 27×51   | `idle` | A lifebuoy on a driftwood post                                                                       |
| `curb-mailbox`                        | 30×54   | `idle` | A red Canada Post letter box under a dome, tagged in lime and white                                  |
| `curb-pay-station`                    | 21×51   | `idle` | A pay-and-display machine under a P sign; the screen's backlight dims and returns                    |
| `curb-rope-posts`                     | 36×30   | `idle` | Two driftwood posts with a rope between                                                              |
| `curb-urn`                            | 33×42   | `idle` | A cast-iron urn heaped with geraniums                                                                |
| `curb-utility-box`                    | 36×48   | `idle` | A traffic signal cabinet painted in mural bands under a pink heart                                   |
| `roadside-beach-chair-<colourway>`    | 42×36   | `idle` | blue, coral, green; a folding beach chair slung with stripes                                         |
| `roadside-beach-umbrella-<colourway>` | 72×72   | `idle` | blue, coral, green; a striped beach umbrella planted in the sand                                     |
| `roadside-cafe-patio`                 | 72×72   | `idle` | A bistro table and two chairs under a red and cream umbrella                                         |
| `roadside-dune-grass`                 | 60×48   | `idle` | A tuft of dune grass                                                                                 |
| `roadside-fruit-stand`                | 108×84  | `idle` | Fruit crates under a striped awning on two posts                                                     |
| `roadside-gas-lamp`                   | 36×150  | `idle` | A heritage lamp lit gold; the flame dips and recovers                                                |
| `roadside-hot-dog-stand`              | 90×126  | `idle` | A red park kiosk, a hot dog on its sign                                                              |
| `roadside-ice-cream-stand`            | 90×126  | `idle` | A foam beach kiosk, a soft-serve cone on its roof                                                    |
| `roadside-leuty`                      | 96×156  | `idle` | The Leuty Lifeguard Station; a fold runs out along its flag                                          |
| `roadside-love-lock`                  | 78×90   | `idle` | The Distillery's heart of padlocks on a plinth                                                       |
| `roadside-mural-wall`                 | 120×96  | `idle` | A Kensington brick wall painted with a dog's face and tags                                           |
| `roadside-shopfront-<colourway>`      | 108×96  | `idle` | ochre, violet; a vintage shop, second-hand clothes in its window; the sign's letters dim and relight |
| `roadside-street-lamp`                | 60×180  | `idle` | A downtown street light, lit cream and white both ways; the lenses fade off and on                   |
| `roadside-transit-stop`               | 42×150  | `idle` | A TTC stop pole                                                                                      |
| `roadside-tree-maple`                 | 114×156 | `idle` | A street maple                                                                                       |
| `roadside-tree-oak`                   | 144×174 | `idle` | A spreading park oak                                                                                 |

## Doghouse row and top bar

| Key                                                  | Type   | Size              | Tags                                       | Note                                                                                               |
| ---------------------------------------------------- | ------ | ----------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `fx-coin-fly`                                        | sprite | 12×12             | `spin`                                     | Fee payout                                                                                         |
| `fx-fired-pop`                                       | sprite | 64×64             | `play`                                     | Drawn at 2× behind the fired face                                                                  |
| `fx-treat-pop`                                       | sprite | 24×24             | `play`                                     | Where a given treat lands                                                                          |
| `icon-badge`                                         | image  | 16×16             |                                            | The "Badge earned!" message strip line                                                             |
| `icon-bump`, `icon-fired`, `icon-hint`, `icon-lucky` | image  | 16×16             |                                            | Message strip lines                                                                                |
| `icon-gear-<gear>`, `icon-upgrade-<upgrade>`         | image  | 16×16             |                                            | One per gear (5) and upgrade (6) id                                                                |
| `icon-gear-<gear>-20`, `icon-upgrade-<upgrade>-20`   | image  | 20×20             |                                            | Separate 20px content role; HUD uses the dedicated 24px family                                     |
| `icon-muddy`                                         | image  | 16×16             |                                            | Brown/dbrown/tan splash with a sky/blue/cyan drop; plum keyline; debuff bar and acquisition notice |
| `icon-spotlight`                                     | image  | 16×16             |                                            | Blue/sky lamp, yellow beam and white pool; plum keyline; debuff bar and acquisition notice         |
| `icon-stinky`                                        | image  | 16×16             |                                            | Mauve/purple cloud with three pink wisps; plum keyline; debuff bar and acquisition notice          |
| `icon-zoomies`                                       | image  | 16×16             |                                            | Green/forest paw with yellow lightning tail; plum keyline; debuff bar and acquisition notice       |
| `icon-treat`                                         | image  | 16×16             |                                            | The treat pickup (a bone with a heart) at icon size                                                |
| `icon-zone-<zone>`                                   | image  | 16×16             |                                            |                                                                                                    |
| `ui-debuff-bar`                                      | sprite | 360×16            | `muddy`, `spotlight`, `stinky`, `zoomies`  | Exported 16px bar art; current 24px debuff bars use native geometry, icons and full-size text      |
| `ui-dog-card`                                        | sprite | 120×70            | one per dog key, `empty`, `heart-loss`     | The walk's navy dog card, its owner's photo frame at (45,15); `heart-loss` is an overlay           |
| `ui-dog-card-band`                                   | image  | 360×76            |                                            | At 0,480 under the walk's cards                                                                    |
| `ui-dog-card-warn`                                   | sprite | 120×70            | `pulse`, `static`                          | Overlay at 1 ♥                                                                                     |
| `ui-effect-well`                                     | image  | 22×22             |                                            | Separate 20px content-role well; icon inset +1,+1                                                  |
| `ui-fired-plate`                                     | sprite | 24×24 nine-slice  | `normal`                                   | Stretched to 116×28                                                                                |
| `ui-hud-effect-well`                                 | image  | 26×26             |                                            | HUD-only ink well with clipped corners and dbrown lip; 24×24 icon inset +1,+1                      |
| `ui-heart`                                           | sprite | 8×7               | `full`, `empty`, `full-dark`, `empty-dark` | `-dark` on the navy `ui-dog-card`                                                                  |
| `ui-home-cash-well-left`                             | image  | 1×29              |                                            | The bank well's left cap, at 5,4                                                                   |
| `ui-home-cash-well-mid`                              | image  | 1×29              |                                            | Repeated between the caps, across the well's width less 2                                          |
| `ui-home-cash-well-right`                            | image  | 1×29              |                                            | The bank well's right cap and lip, on its last column                                              |
| `ui-lead-tag`                                        | image  | 27×11             |                                            | LEAD, pinned across the foot of the front dog's photo                                              |
| `ui-owner-tab`                                       | image  | 36×36             |                                            | The owner's photo, popped in on its card's top edge                                                |
| `ui-quip`                                            | image  | 24×24 nine-slice  |                                            |                                                                                                    |
| `ui-quip-tail`, `ui-quip-tail-down`                  | image  | 6×8, 8×6          |                                            | Point left, and down at the speaker                                                                |
| `ui-strip-well`                                      | image  | 24×24 nine-slice  |                                            | The card row's subtitle band                                                                       |
| `ui-walk-bar`                                        | image  | 360×40            |                                            | Exported top bar art; the walk draws its top bar natively, with the effect wells and buttons on it |
| `ui-zone-pips`                                       | sprite | 18×8              | `todo`, `<zone>`, `<zone>-done`            | One pip per zone of the route on the end screen                                                    |
| `ui-zone-pill`                                       | image  | 13×13 three-slice |                                            | The walk's neighbourhood label just under the walk bar; the game writes the name and n of N        |

### Native HUD effects

These 24×24 images have no tags. They share the subjects and colours of the 16px and 20px icons, which keep their own roles for labels and world charms. Found gear uses the same gear key, and card effect plates use these images too.

| Key                            | IDs                                                               |
| ------------------------------ | ----------------------------------------------------------------- |
| `icon-hud-effect-gear-<id>`    | fanny-pack, hall-pass, lucky-collar, running-shoes, whistle       |
| `icon-hud-effect-perk-<id>`    | keen-eye, long-reach, quick-recovery, second-chance               |
| `icon-hud-effect-upgrade-<id>` | belly-rubs, big-tipper, charmer, good-leash, raincoats, rush-hour |

## Zone celebration

| Key                  | Type   | Size    | Tags                                                | Note                                                   |
| -------------------- | ------ | ------- | --------------------------------------------------- | ------------------------------------------------------ |
| `fx-confetti-bit`    | sprite | 6×6     | `amber`, `cyan`, `green`, `pink`, `white`, `yellow` | One falling bit, 4 tumble frames per colour            |
| `ui-celebrate-burst` | image  | 148×132 |                                                     | The starburst behind the cheering walker               |
| `ui-quip-tail-up`    | image  | 8×6     |                                                     | Points up at the new walker from the top of the bubble |

## Choice cards

| Key                           | Type   | Size    | Tags                 | Note                                                                                           |
| ----------------------------- | ------ | ------- | -------------------- | ---------------------------------------------------------------------------------------------- |
| `card-<encounter>-<option>`   | image  | 75×56   |                      | One per option of the encounters and lucky encounters                                          |
| `card-<upgrade>`, `card-skip` | image  | 75×56   |                      | One per upgrade (6), and the Walk on by option Hall pass adds                                  |
| `card-cost`                   | image  | 71×13   |                      | Cost plaque source, nine-sliced to 71×21 on the small frame and drawn at 2× on the large frame |
| `card-frame`                  | sprite | 112×185 | `encounter`, `route` | The game draws `encounter` for an obstacle and `route` for a fork; alike                       |
| `card-frame-large`            | sprite | 166×280 | as `card-frame`      | Tap-to-enlarge view                                                                            |
| `card-zone-<zone>`            | image  | 75×56   |                      | A fork's path card: the zone's road to a cross street, its scenery beyond                      |

Card keys use the data keys (`card-skunk-rinse`, `card-belly-rubs`). The neighbour opens no card: `card-friendly-neighbour-take`, her patting a pack dog on the head under rising hearts, is its popup art. Both lucky popups (`card-lost-wallet-keep` too) are cut out on transparency, with no background.

`card-other-dog-keep-moving` shows Archie passing the waiting corgi under a broken heart. `card-porch-cat-splash-past` shows Splash past: Archie crossing a muddy puddle beside the lounging cat. Both are 75×56.

## Screens and home

| Key                                           | Type   | Size                               | Tags                             | Note                                                                                                                                                                                                                                    |
| --------------------------------------------- | ------ | ---------------------------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `badge-<achievement>`                         | sprite | 32×32                              | `earned`, `locked`               | One per achievement (40); achievement id in kebab case                                                                                                                                                                                  |
| `fx-confetti`                                 | sprite | 64×64                              | `play`                           | Behind a badge as it is earned                                                                                                                                                                                                          |
| `fx-dust`, `fx-tap`                           | sprite | 16×16                              | `play`                           |                                                                                                                                                                                                                                         |
| `fx-new-best`                                 | sprite | 96×48                              | `play`                           | Burst behind `ui-new-best`                                                                                                                                                                                                              |
| `home-road`, `home-start`                     | image  | 360×560                            |                                  | Canvas grabs of a High Park walk and the start screen at 1×, in `public/art/site/`, outside the game's manifest; no page shows them                                                                                                     |
| `icon-dog-slot`                               | image  | 32×32                              |                                  | A pack slot for sale in the shop                                                                                                                                                                                                        |
| `icon-perk-<perk>`, `icon-perk-<perk>-20`     | image  | 16×16, 20×20                       |                                  | keen-eye, long-reach, quick-recovery, second-chance; the 20×20 remains a separate content role                                                                                                                                          |
| `icon-trait-<trait>`                          | image  | 16×16                              |                                  | chaser: the squirrel in the pull bubble and on the message strip's pull lines                                                                                                                                                           |
| `item-<gear>`                                 | image  | 32×32                              |                                  | One per gear id (5)                                                                                                                                                                                                                     |
| `logo`                                        | image  | 145×41                             |                                  | Archie's head beside the stacked name; drawn on the end screen, at 2× on the home page and baked into `screen-loading`                                                                                                                  |
| `screen-end`, `screen-home`, `screen-loading` | image  | 360×560                            |                                  | Home: native skyless courtyard on rows 40–163, divider on row 166, drawn 26 rows up (y = -26) so the divider lands on screen row 140; end: plain lower sky bands and full-width interior road footer from y505                          |
| `ui-afford`                                   | sprite | 24×24 nine-slice                   | `glint`                          | Affordable frame                                                                                                                                                                                                                        |
| `ui-check`                                    | sprite | 16×16                              | `1`, `2`, `3`, `tick`            | Pick badge                                                                                                                                                                                                                              |
| `ui-detail-card`, `ui-detail-well`            | image  | 24×24 nine-slice, 68×68            |                                  | Hold-to-open detail card                                                                                                                                                                                                                |
| `ui-difficulty`                               | sprite | 55×10                              | `1` to `5`                       | Under a zone's name on a fork's path card                                                                                                                                                                                               |
| `ui-hint`, `ui-hint-tail`                     | image  | 24×24 nine-slice, 8×6              |                                  | First-time hint bubble                                                                                                                                                                                                                  |
| `ui-loading`                                  | sprite | 98×84                              | `walk`                           | Casey and Lady side on, on the loading screen                                                                                                                                                                                           |
| `ui-new-best`                                 | image  | 72×20                              |                                  | End screen ribbon                                                                                                                                                                                                                       |
| `ui-pet-shop`                                 | sprite | 120×108                            | `normal`, `pressed`, `door-wave` | The pet shop on screen-home's right lot at 234,54 on screen, drawn and pressed above the divider strip (rows 54 to 137), which opens the shop, without its board; `ui-afford` outlines it                                               |
| `ui-pet-shop-board`                           | sprite | 114×24                             | `normal`, `pressed`              | PET SHOP board at (237,54), offset (3,0) over `ui-pet-shop`; `normal` fills rows 0–21 and bobs up 1px; `pressed`, a forest face with white letters, sinks 2px onto rows 2–23                                                            |
| `ui-scroll-track`, `ui-scroll-thumb`          | image  | 8×24, 6×24 three-slices (3px caps) |                                  | The Pet shop list's scrollbar: a navy groove the list area's height, and the yellow thumb drawn 1px inside it                                                                                                                           |
| `ui-slot-sign`                                | sprite | 91×34                              | `normal`, `pressed`              | Compact dog-slot sign at 245,78, above the shopkeeper's wave; shows "Walk more dogs!" and the next slot's price; `ui-afford` outlines the board while affordable; `pressed` fills the board forest for white lettering and drops it 1px |
| `ui-zone-banner`                              | image  | 248×48                             |                                  | The game writes both lines                                                                                                                                                                                                              |

**Compact slot sign.** Its effective screen origin is `(245,78)`. The normal frame's local board is `(1,6,89,27)` and its visible cream text area `(2,8,87,23)`. Both `normal` and `pressed` hold one frame for 1000ms; pressed drops the board 1px. The approved compact exception uses Body at 1.12× through the true layout projection, with two lines at 10.08px pitch, not the ordinary 2× Body role. Keep the puppy window, door, shopkeeper and header clear.

**Pet shop door.** The 120×108 `ui-pet-shop` building stands at `(234,54)` on screen; drawing and presses are cropped above the divider strip, to rows 54–137.

| Tag         | Frames | Timing                                                                        |
| ----------- | ------ | ----------------------------------------------------------------------------- |
| `normal`    | 0      | Still, door closed                                                            |
| `pressed`   | 1      | Still                                                                         |
| `door-wave` | 2–17   | 120ms each, 1920ms in total; the first and last match closed `normal` frame 0 |

- **Board:** the separate `ui-pet-shop-board` (114×24, same origin for every tag) is at offset `(3,0)`. Under the board's rows the building shows only the parapet trim (ink row 20, cream from row 21), so the board raised 1px leaves no gap.
- **Door:** the right hinge is at native x = 103, and the aperture `[78,50,104,104)` contains the keeper and door motion. The knob is on the closed door's left side at `[81,78,84,81)`, or `[81,80,84,83)` when pressed, and moves with the door.

## UI kit

| Key                                                                                                            | Type   | Size                  | Tags                                                                      | Note                                                                                                                                              |
| -------------------------------------------------------------------------------------------------------------- | ------ | --------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| App icons (not in manifest)                                                                                    | PNG    | 16, 32, 180, 192, 512 |                                                                           | `art/tools/appicons.ts`                                                                                                                           |
| Link preview image (not in manifest)                                                                           | PNG    | 1200×630              |                                                                           | `public/og-image.png`, from `art/tools/share.ts`                                                                                                  |
| `font-body`, `font-title`                                                                                      | font   | 8px                   |                                                                           | Includes `$` and a drawn `♥`; also `fonts/<key>.woff2` web fonts (ADW Body, ADW Title), 1024 units per em, 128 a pixel                            |
| `font-comic`                                                                                                   | font   | 7px caps              |                                                                           | Colours baked in: draw untinted                                                                                                                   |
| `font-display`, `font-display-cream`                                                                           | font   | 10px caps             |                                                                           | Colours baked in: draw untinted; also `fonts/font-display.woff2`, the letters' fill alone (ADW Display), for both, 1024 units per em, 128 a pixel |
| `icon-<setting>-panel`                                                                                         | sprite | 16×16                 | `idle`                                                                    | sound, music, effects, motion, FPS counter, install; Settings rows. One frame: the row's switch, state word or slider shows the state             |
| `icon-bill`                                                                                                    | image  | 16×16                 |                                                                           | A green bill with a $: affordable                                                                                                                 |
| `icon-exit`, `icon-help`, `icon-home`, `icon-lock`, `icon-logbook`, `icon-pause`, `icon-play`, `icon-settings` | image  | 16×16                 |                                                                           |                                                                                                                                                   |
| `icon-menu`                                                                                                    | image  | 16×16                 |                                                                           | Static Menu glyph: three cream bars with tan lower edges on the navy chrome face                                                                  |
| `icon-share`                                                                                                   | image  | 16×16                 |                                                                           | Safari's Share button, on the iOS install steps card                                                                                              |
| `icon-sound`                                                                                                   | sprite | 16×16                 | `on`, `off`                                                               |                                                                                                                                                   |
| `icon-update`                                                                                                  | image  | 16×16                 |                                                                           | A green down arrow into a tray, for an update notice; no screen draws it                                                                          |
| `ui-cork`, `ui-denim`, `ui-plaid`                                                                              | image  | 32×32, 16×16          |                                                                           | Solid section fills: pickerWalkerBody, pickerPocketBody, pickerDogsBody; each is half its header's linear RGB                                     |
| `ui-icon-button-normal`, `ui-icon-button-pressed`                                                              | image  | 20×20                 |                                                                           | The top bar's button face at rest and pressed; icon at +2,+1 (+2,+3 pressed)                                                                      |
| `ui-panel`                                                                                                     | image  | 24×24 nine-slice      |                                                                           |                                                                                                                                                   |
| `ui-section`                                                                                                   | sprite | 24×32 nine-slice      | `complete`, `neutral`, `neutral-walker`, `neutral-dogs`, `neutral-pocket` | Insets 3, 3, 24, 3; 1px plum rim; the heading is the top slice                                                                                    |
| `ui-slider`                                                                                                    | sprite | 24×10 three-slice     | `filled`, `empty`, `filled-disabled`, `empty-disabled`                    |                                                                                                                                                   |
| `ui-slider-knob`                                                                                               | sprite | 10×16                 | `normal`, `pressed`, `disabled`                                           |                                                                                                                                                   |
| `ui-switch`                                                                                                    | sprite | 32×16                 | `on`, `off`                                                               |                                                                                                                                                   |
| `ui-tile`                                                                                                      | sprite | 24×24 nine-slice      | `normal`, `selected-static`, `disabled`, `selected`                       | 4px caps; normal 0, selected-static 1, disabled 2; selected 3–4 at 180ms                                                                          |
| `ui-touch-drag`                                                                                                | sprite | 104×40                | `right`, `left`, `still`                                                  | The help screen's swipe: a glove, a lane each way                                                                                                 |

Picker and shop selection treatment is in the [control contract](controls.md#selection-controls).

## Sounds

`music-cabbagetown`, `music-distillery-district`, `music-high-park`, `music-kensington-market`, `music-the-beaches`, `music-yonge-street`, `sfx-badge`, `sfx-bark`, `sfx-bump`, `sfx-card`, `sfx-debuff-<debuff>`, `sfx-dodge`, `sfx-fired`, `sfx-friendly-neighbour`, `sfx-gear-found`, `sfx-heart-lost`, `sfx-hit-<encounter>`, `sfx-lost-wallet`, `sfx-new-best`, `sfx-tip`, `sfx-treat`, `sfx-zone-done`.
