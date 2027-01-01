# Neighbourhoods

Routes, obstacles and how they occupy the road. [Neighbourhood data](../../../src/data/zones/) defines the obstacle pools and weights.

## Forks

The road meets a cross street after neighbourhoods 1 to 3, and a fork card offers the paths.

- **Paths:** after neighbourhoods 1 and 2 the card offers three paths (left, straight, right). Each leads to a neighbourhood you haven't walked this walk, never Yonge Street, sorted easiest on the left to hardest on the right, ties in table order. The fork after neighbourhood 3 has one path, to Yonge Street.
- **Path cards:** each shows the neighbourhood's name and difficulty, and the upgrade it carries: the upgrade's name over a few words on what it does, said in full on the enlarged card. The subtitle reads "Most paths bring an upgrade".
- **Upgrades:** at a fork with more than one path, [one path carries no upgrade](encounters.md#upgrade-cards). Its card says "No upgrade" with no plaque. Yonge Street's path after neighbourhood 3 always carries one.
- **Choosing:** picking a path picks the next neighbourhood and its upgrade, if any, at once. The walk then holds with the new neighbourhood's banner showing until its road is ready.
- **End walk:** a button under the paths ends the walk there (see [End walk](rules.md#end-walk)).

## Roster

Normal walks visit 4 of the 6 neighbourhoods with no repeats. [Cheats](cheats.md#cheats) can revisit a neighbourhood or restart the current one.

Every neighbourhood has obstacles and movers found nowhere else. In Cabbagetown, The Beaches and Yonge Street these include a card obstacle (see [Encounters and debuffs](encounters.md#encounters-and-debuffs)). No mover or plain obstacle but the squirrel appears in more than 3 neighbourhoods, each street cart look counting as its own.

The [neighbourhood variety targets](tuning.md#targets) guide roster composition. A moving and a parked car share one visual family, and distinct street cart looks count separately. The Distillery District has 24 visual families, 7 fixed kinds and 17 moving kinds. The planned mover share rises from about 50% in High Park through 52% in Cabbagetown, 55% in Kensington Market, 56% in The Beaches and 58% in the Distillery District to 59% on Yonge Street. Fork position can shift those shares slightly. At the same walk position, total obstacle requests increase across that same difficulty order.

The street cart, a 2-lane obstacle that never moves, stands in every neighbourhood with that neighbourhood's look: flowers in Cabbagetown, fruit and veg in Kensington Market, hot dogs in High Park and Kensington Market, ice cream in the Distillery District and The Beaches, and newspapers and magazines on Yonge Street. Where a neighbourhood has two looks, each cart picks one.

The mix column names the main kinds a neighbourhood shares with others, not all of them.

| Neighbourhood       | Difficulty | Encounter mix                                                                                                                                                                                          | Its own                                                                                                                                                         | Absent                            |
| ------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| High Park           | Easiest    | Always the first. Other dogs, puddles, skunks, black squirrels, bunnies, Canada geese, hedges, joggers, leaf bags, strollers, hot dog carts, more lucky finds                                          | Benches, cherry trees, ducklings, escaped capybaras, fallen logs, ferrets, park ranger's carts, tourist trains, trash cans                                      | Cars                              |
| Cabbagetown         | Easy       | Quiet Victorian streets: skunks, cats, raccoons, leaf bags, the mail carrier, a few cars                                                                                                               | Coyotes, flower carts, frisbee dogs, gardeners, hens, iron fences, Little Free Libraries, porch cats, porch steps                                               | Other dogs                        |
| Kensington Market   | Normal     | Crowds on foot and bikes: cheese crates, green bin spills, other dogs, delivery cyclists, couples, stilt walkers, delivery trucks, hot dog carts, more tips                                            | Cargo bikes, clothing racks, food cart vendors, fruit carts, granny cart shoppers, ice cream trucks, market stalls, produce crates, strolling buskers           | Cars, skunks, streetcars, thieves |
| The Beaches         | Normal     | The sandy lakeshore road: the most puddles, thieves, wedding photo shoots, bunnies, cats, joggers, cyclists, strollers, tourists, geese, seagulls, ice cream carts, more lucky finds                   | Beach umbrellas, dropped ice cream, ice cream bikes, lifeguard chairs, patrol buggies, rollerbladers, sandcastles, volleyball nets, volleyball players          | Other dogs, skunks                |
| Distillery District | Hard       | Cobbled pedestrian lanes: tourists, cyclists, children on bikes, the mail carrier, pedicabs, scooters, pigeons, stilt walkers, wedding photo shoots, cheese crates, thieves, ice cream carts, potholes | Barrel stacks, brewery drays, crate stacks, keg dolly workers, rolling whisky barrels, Segway tours, tour groups, velvet ropes                                  | Cars, other dogs, puddles, skunks |
| Yonge Street        | Hardest    | Always the last. The busiest city street and the fastest: heavy car and truck traffic, green bin spills, thieves, seagulls                                                                             | Big screen promos, buskers, crosstown buses, garbage trucks, newspaper boxes, newspaper carts, sign spinners, streetcar platforms, streetcars, taxis, TTC buses | Other dogs, skunks                |

## Spawning

- Spawning always leaves a reachable path, accounting for every mover's moves, so every hit is avoidable (see [Spawning details](#spawning-details))
- Scroll speed and obstacle density rise gently each neighbourhood
- Obstacles span lanes and rows (shapes in the data). None is wider than 3 lanes, every row leaves at least 2 lanes open, and obstacle rows leave room for the pack's full length.
- The Distillery District has fixed obstacles 1 and 2 lanes wide. Every other neighbourhood has fixed obstacles of all three widths: at least one 1 lane wide, one 2 lanes wide and one 3 lanes wide
- Obstacles, fixed and moving, go first to the lanes left clear longest. The planner aims to keep every lane, the sides included, from staying clear for 15 seconds or more (see [Spawning details](#spawning-details))
- The first neighbourhood's first obstacle reaches the pack about two seconds in at the soonest, so a walk never opens with a hit

## Moving hazards

Each obstacle uses its neighbourhood look, with any of its local skins equally likely. Some kinds can move (each kind's movement is in the data), and every one that can always moves. Art stays upright and readable while its position follows its path; a turn does not rotate its billboard into the road.

- **Cues:**
  - A mover's first move is cued about 0.6 seconds ahead. Its later moves have no cue of their own unless its movement below says otherwise; a stepper's and a hopper's each come after a short random pause once the move before ends.
  - A darting animal shows as soon as its stretch of road comes into view (at the road's top edge, if it sets off farther up), waiting at its edge until its cue.
  - An in-lane mover's cue shows as soon as its stretch of road comes into view, so it can last longer than 0.6 seconds.
- **Hits and pickups:** a mover may pass over a tip or a treat, which stays where it is, and may end a move on a tip, but never on a treat or a lucky find, so those can always be grabbed without a hit. A mover's hit is its standing obstacle's hit.
- **Only ahead of the pack:** once a mover reaches the pack's rows it makes no more moves, and nothing ever moves back up the road toward a pack that has passed it.
- **Placement:** every kind can start in any lane its movement allows, trying the lanes left clear longest first, so the sides are no safer than the middle (see [Spawning details](#spawning-details)).
- **Randomness:** two movers of a kind can move differently.
  - **Speed:** each mover's speed varies by up to about 25% either way, a dart's by up to 40%. Where a dart sets off is drawn apart from its speed, so a slow or a fast one can come from high up or close.
  - **Timing:** each step or hop takes a little more or less time than the last, and the pause before each varies widely.
  - **Exclusive paths:** these vary their initial delay, mirror direction and, where configured, repeat count; their profile sets their movement speed and timing.

Most movers use one of twelve movement archetypes, shared across neighbourhoods. Dash and Swoop are both darts: a swoop crosses at a tilt or may turn back, and a dash crosses straight, as the ball does.

- **Bounce:** a strict left-right hop, a lane to one side and then back, two to four hops, each after its own cue (the hopscotch kid, the sign spinner)
- **Cruise** (in-lane): keep their lane and move down the road at their own speed, faster than it scrolls (bikes, cars, the jogger, the Segway tour rider, the charging goose) or slower (the stroller, the garbage and ice cream trucks, the streetcar)
- **Dash and Swoop** (darts): cross the whole road (animals, such as the cat, the hen, the other dog and the squirrel). High Park's ferrets cross as a pair, 2 lanes wide. Each dart draws where it starts its crossing, from partway up the road to close to the pack, never so close that the pack has no time to react, so most crossings have to be dodged
  - **Angles:** the cat and the seagull always cross diagonally, coming down the road toward the pack, each at an angle it draws when it comes on, from a slight tilt to about 60 degrees, a steeper one starting farther up the road so it still leaves the pack time to react. In the third and fourth neighbourhoods of a walk the road goes by too fast for that, and the steepest is about 50 degrees in the third and about 45 on Yonge Street. The pigeons cross on a slight tilt up the road
  - **Turning back:** about a third of cats, ferrets, other dogs and seagulls turn back: somewhere from halfway to all the way across, drawn per dart, it turns with no cue of its own and crosses the whole road again the other way, keeping its tilt
  - **Stopping short:** about half of cats (they freeze) and a third of other dogs stop instead, with no cue. Of those, about three in four stop after 2, 3 or 4 lanes, drawn per dart, and stand in that lane for the rest of their time on the road. The rest stop on the far verge past the road's edge, out of play, where nothing can hit them. A dart that stops never turns back. Ferrets, hens, pigeons, seagulls, squirrels (so pulls stay simple) and the ball never stop short.
- **Dive:** a dart that lands one to three lanes in from its edge, slides one lane further at a slower speed and stays down there; it never turns back. The frisbee dog dives at any angle the cat may take; the volleyball player dives faster and nearer straight across
- **Follow the leader:** a group that steps a lane to either side as one block, each step after its leader's cue (the tour group behind the guide's flag, one or two steps)
- **Hop:** quick hops at random to a lane on either side, a row up the road, or diagonally up, never down toward the pack, 1 or 2 spots at a time. The bunny hops two to five times. Shy hoppers (the bunny) sometimes shy away instead: about half of them, when the pack draws near, hop away from its side of the road (a lane farther from the pack, or up), so they clear the pack's lane rather than block it
- **Merge:** an in-lane vehicle faster than the road that, partway down, signals and moves one lane over toward a side with room, then keeps going, always finishing before it reaches the pack (the delivery cyclist in Kensington Market, the Distillery District and on Yonge Street)
- **Stalk:** steps toward the pack while still ahead of it: a lane to either side, a row down, or diagonally down, whichever brings it closest. The thief and the raccoon step two or three times, the skunk three to six and the coyote three or four, the first a little after coming on screen
- **Stop-and-go:** starts standing, then pushes down its lane slower than the road, stops for a beat and goes on, three or four pushes, each after its own cue (the park ranger's cart, the brewery worker's keg dolly, the food cart and the ice cream bike)
  - **Crossers:** High Park's tourist train, the Distillery's brewery dray, The Beaches' patrol buggy and Yonge Street's crosstown bus cross the road side-on and slowly, 3 lanes wide except the 2-lane buggy. Each stops once, always leaving the path's lane open, and cues again before it goes on.
    - **Stop length:** about a second and a half for the train, whose whistle puffs before it goes on, about 1.3 seconds for the dray and the buggy, and about a second for the bus, which opens its doors.
    - **Stop place:** the train, the dray and the bus stop covering the road's first, middle or last three lanes, the buggy on the second and third or the third and fourth.
  - **Herring train:** about one in three tourist trains is a red herring instead. With no cue, it crosses the whole road far up the screen without stopping and is gone before its row nears the pack.
- **Sway:** steps one lane over, pauses, and steps back, two or three times, rocking between two lanes; only its first step is cued (the couple, the stilt walker, the strolling busker)
- **Wander:** a few quick steps, each in any direction (a lane to either side, or a row up or down), with a short random pause and no cue between them (the mail carrier three or four, the tourist two to four, the escaped capybara one or two)

In each neighbourhood one of the movers found only there is its signature mover, and every one placed takes an exclusive path.

| Neighbourhood       | Mover               | Exclusive path                                                                                                                                                                                                  |
| ------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| High Park           | Ducklings           | Three ducklings travel in single file. The leader changes lanes two or three times; both followers retrace its exact path after separate delays, so each bend passes along the chain. Each leader bend is cued. |
| Cabbagetown         | Gardener            | A closed rectangle, one lane across and one row along the road, returns to its starting position. Each of its four legs is cued.                                                                                |
| Kensington Market   | Granny cart shopper | Travels one row down, turns 90 degrees, then continues sideways to the verge and leaves the road. Both legs are cued.                                                                                           |
| The Beaches         | Rollerblader        | Advances down the road through two or three smooth alternating arcs between adjacent lanes, with no pause at the turns.                                                                                         |
| Distillery District | Rolling barrel      | Travels diagonally down the road and reflects sideways at the road edge once or twice, keeping its down-road direction, then leaves over the next edge.                                                         |
| Yonge Street        | Taxi                | Merges one lane, travels straight for a visible interval, then merges a second lane in the same direction. Each merge has its own signal.                                                                       |

Rules for every exclusive path:

- **Drawn ahead:** the whole path is drawn before spawning, including its initial entry hold, mirror direction, starting position and any repeat count.
- **Entry:** the mover holds at the road entrance through its initial delay and full first cue; the ducklings wait at their staged positions before their shared path clock starts.
- **Cues:** the first move is cued for at least 0.6 seconds. Later moves are cued only where the table says so.
- **Motion:** the defining turns always remain. During their defining paths, the ducklings, rollerblader, rolling barrel and taxi advance continuously down the road more slowly than the road scrolls, and their turns add no standstill pauses.
- **Finish:** every defining turn, including the last duckling's, completes at least 0.6 actual seconds before contact with the pack, accounting for each component's continuing velocity and footprint. Normal scrolling, straight travel or an edge exit can continue afterwards.
- **Placement:** the planner reserves the actual swept hit boxes and keeps the reachable path, two open lanes and Muddy-pack reaction gaps. It selects an exclusive path only for a slot that safely accommodates the full route, and never substitutes ordinary movement.
- **Ducklings:** the three are one logical obstacle. Any duckling can cause its ordinary bump, and one hit removes the whole chain from play. After the last follower completes the route, all three idle, keep their lateral offsets and scroll normally with the road.
- **Effects:** these paths change no bump, card or contact effect.

Each mover draws its move count within its kind's range. Every person and animal on the road moves except the busker, the porch cat and the wedding photo shoot, which stand still. In-lane vehicles stay in their lanes except the taxi and delivery cyclist, which merge. Benches, hedges, parked cars, puddles and trash cans stay fixed.

## Distractions

A distraction is a red herring that looks like one of the neighbourhood's own one-lane people or animals. Each neighbourhood has 17 opportunities for one, one in each equal stretch of road; a placement without clearance may be skipped.

- **Movement:** most often it steps onto an edge lane near the top of the road, stands there for a quarter of its on-screen time and steps back off. Otherwise it is already standing in an edge lane and lingers before stepping off, or now and then waits at the road's edge and leaves. It is gone well before its row nears the pack.
- **No cue:** it never shows a mover's cue, so a hazard that cues is always real.
- **No effect:** it never touches anything, never stands on a pickup, an obstacle or a roadside prop, and leaves the road's plan as it is.

## Spawning details

How the planner places the road so it keeps the [Spawning](#spawning) and [Moving hazards](#moving-hazards) rules. The planner's release floor, search, certification and capacity limits, and the terms they use, are in [Planner work](../planner-work.md#contract).

- **Admission:** every enabled positive-weight kind in the encounter and minor-obstacle pools appears at least once per neighbourhood visit; the other obstacles are drawn by their neighbourhood weights from the kinds that fit. Planning fails when a guarantee, an authored kind or role minimum, or a kind's full movement cannot be placed: the walk never gets a plan without it, with another kind in its place or with simpler movement. Counts are logical kinds and groups, not skins or components: a three-bird duckling trail counts once
- **Counts:** each neighbourhood configures, at each walk position, requested totals for four roles: fixed encounter-pool obstacles, moving encounter-pool obstacles, fixed minor obstacles and moving minor obstacles. High Park requests 80 obstacles and Yonge Street 137 before modifiers. The four intermediate neighbourhoods request slightly more in position three than in position two
  - **Roles:** the encounter roles cover the whole neighbourhood encounter pool, including puddles, potholes and squirrels, not only choice cards. Fixed roles have no assigned movement; moving roles keep the kind's full movement
  - **Modifier:** the obstacle-spawn modifier scales the combined total once, rounded to the nearest integer; largest remainders allocate it across the four roles, with ties in the order above
  - **Delivery:** the totals are requests with per-kind minimums, delivered down to the release floor. Guarantees, including the signature mover, consume the existing role budgets and never raise them. Pickups, lucky finds and gear have separate budgets
- **Gaps:** wherever the path changes lanes between two obstacles, the road between their hit boxes, as drawn, is at least the tallest pack's height plus the one or two lane changes it makes there at a Muddy pack's speed, about a third of the slowest pack's, plus about half a second to react. Off the path, obstacles may stand closer. Two obstacles 3 lanes wide never sit in neighbouring rows: at least one empty row separates them. Narrower ones may, wherever the gap rule and the 2 open lanes per row still hold
- **Mover limits:** at most ten movers are on screen at once (at most six darts and crossers, and four Cruise movers slower than the road); squirrels and the friendly neighbour block no lane and count only among themselves, against the same limits
- **Mover placement:**
  - **Crossers:** each crosser's stop and movement are chosen from those that keep the path open
  - **Darts:** a dart may set off from a spot something else already holds, crossing over or past it, so a fixed obstacle may stand, and an in-lane mover may pass, where only a dart will cross. A dart that blocks a lane (any dart but a squirrel) never blocks the path while it meets the pack, and obstacles may stand on the row before its crossing like any other
  - **Full movement:** placement preserves the path, open lanes, screen caps and reaction gaps, counting every lane a stalker or shy hopper may step or hop into. A mover never loses its sideways movement so that more obstacles fit, and a signature path is never replaced with ordinary movement
  - **Lanes:** two in-lane movers may share a lane when they never meet, always at least a cell's length apart
- **Lane balance:** in each row, an obstacle first tries the lane where it breaks up the longest clear stretch, and the last fixed obstacles go to lanes still clear for 15 seconds or more. This only orders the choices: a stretch stays clear when the other rules refuse every place in it. No lane should stay clear for 30 seconds in any neighbourhood
- **Path:** each neighbourhood draws its path first: it holds each lane for at least 2 rows, its lane stays open in every row, and every lane it crosses to change lanes stays clear in the row before the change. It carries on from the last neighbourhood's lane, and a walk starts it in the pack's lane. Wherever lane-blocking spawns wall off a stretch of road in a row, that stretch keeps a lane no dart sweeps, so a pack that dodged into it is never trapped
- **Quiet stretches:** at most 3 rows in a row come on screen with no lane-blocking obstacle in view. A quiet stretch from a neighbourhood's first row or to its last runs at most half that limit, rounded down (1 row), so two neighbourhoods' quiet ends never add up past it; a neighbourhood whose rows start in view (the walk's first) has none at its start
- **Visible kind limits:** each hazardous obstacle kind has at most two visible logical instances, fixed and moving together; skins and directions share the same kind limit
  - **Visibility:** it includes entry cues and conservatively allows for post-hit stopped scenery until the last visible part leaves
  - **Separation:** while another instance of the same kind is visible, an incoming instance uses a different leftmost logical spawn lane and entry row, and enters at least one game step (the road's scroll in a 60th of a second) apart. The entry row is the entry scroll distance divided by row spacing, rounded down. These rules apply at spawn only; later movement paths may cross naturally
