# Pack

Dogs, walkers and what happens when the pack meets an obstacle.

## Dogs

A roster of 9, three in each size, each a fixed, named character with its own art and one fixed owner. You start with 1 dog slot and Archie, and can buy up to 2 more slots and the other 8 dogs. Dog prices mix sizes: each price band ($200 to $400, $600 to $800, $1,100 to $2,200) has dogs of at least two sizes, so a cheap dog can be large and a pricey one small. Walking more dogs is the main progression: more pay and a longer-lasting walk, but more owners who can fire you.

Dogs differ in play by size only:

| Size   | ♥   | Effects                                                                                                                                                                                          |
| ------ | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Small  | 2   | Dodges 1 in 5 of the bumps that would land on it, with a "Dodge!" label; the hit costs nothing and doesn't count as a bump. Each small dog adds 0.1 to the pack’s lane-change agility multiplier |
| Medium | 3   | The baseline                                                                                                                                                                                     |
| Large  | 4   | Each large dog subtracts 0.1 from the agility multiplier                                                                                                                                         |

Dog size adjustments cannot lower agility below 0.9, or below the walker’s adjusted agility if that is lower. Scaling effects such as Muddy apply after this floor.

Size shows at a glance: on the road, medium dogs are drawn 48 px, large dogs 54 px and small dogs about 38 px, in every animation, with small dogs drawn chunky so they still read. Portraits differ less, about 1.15× and 0.9×, and doghouse faces fill the same frame at every size.

## Walkers

Four walkers. You start with Casey; each other walker unlocks the first time you finish a walk with at least so many dogs still walking at the end (see [Neighbourhood celebration](rules.md#neighbourhood-celebration)): Mr. B 1, Ada 2 and Trista 3, so a walk finished with 3 dogs unlocks all three. Every walker walks the same road at the same speed, and a walker's effects stack with the Pocket item and upgrade cards.

**Agility** sets how fast the pack changes lanes, as a multiple of the base lane-change speed. Walkers spread from 1.0 to 1.4, Running shoes add 1.0, and the dogs adjust it by size (see [Dogs](#dogs)). The slowest pack's lane move (the 0.9 floor) sets the row spacing.

Each walker has one **perk**:

- **Keen eye** (Mr. B): 50% more tips and treats appear
- **Long reach** (Trista): the lead dog grabs tips and treats one lane to either side
- **Quick recovery** (Ada): debuffs last half as long
- **Second chance** (Casey): the first ♥ lost in each neighbourhood is forgiven (one heart; never Spotlight's cash); when several owners lose one at once, it forgives the owner left with the fewest hearts, ties to the lead dog

## The pack and hits

- **Formation:** the walker is at the bottom, the dogs close ahead in the same lane on visible leashes, every dog readable. The game sets the formation by size, never the player; ties go by roster order (alphabetical by name). No dog's hit box reaches into the next lane, so a pack fully in a lane never touches an obstacle in the lane beside it
  - **One dog** walks centred in the lead spot
  - **Two dogs** walk side by side out front, a little less far forward than a 3-dog lead, the bigger on the left as the lead dog
  - **Three dogs:** the biggest leads in front (drawn behind the side dogs) and is the lead dog, the next biggest walks on the left and the smallest on the right
- **Hit boxes:** one rectangle per dog and one for the walker, each 2 px inside that dog's or walker's own fixed outline, so larger dogs have larger boxes and animation never changes them; leashes can't be hit. Each obstacle hits as drawn: 2 px inside its opaque outline, at its depth, within its own lanes. Touching any part of an obstacle counts as one hit. Once an obstacle, standing or moving, is below the walker's feet it can no longer hit, however many rows it spans, and a mover cannot move back up into the pack
- **Who a hit lands on:** a bump lands on the dog whose rectangle touched: if only the walker's did, on the lead dog; if several dogs' did, on the one nearest the contact. Card obstacles hit the whole pack. Pickups (tips, treats and lucky finds) collect anywhere in the pack's whole outline, leashes included. Lane changes sweep the pack, so a fast move across several lanes can't skip a hazard or a pickup
- **Bumps:** running into a plain obstacle with no contact effect is a bump, and costs 1♥ from the owner of the dog it lands on. Puddles, potholes and contact obstacles cost no heart and bring their debuff instead (see [Encounters and debuffs](encounters.md#encounters-and-debuffs)); card obstacles open a card. While Spotlight lasts, a bump also costs cash. See [Cash](economy.md#cash) for other changes and settlement.
- **After a hit:** each spawned obstacle can cause at most one bump across all of its components, even if its movement reverses. The whole obstacle is out of play at once but stays on the road as scenery (a trash can rocking, a mover stopped) and scrolls off with it, touching nothing. Obstacles are ignored for a 1-second grace window, during which the walker and all dogs blink together, or remain steadily dimmed with reduced motion; pickups still count
- **Hit stop:** a hit freezes the road and the pack briefly while it plays: about 1 second for a card obstacle, before its card, and about 0.3 seconds for a plain obstacle, a puddle or another contact obstacle. Input is ignored during the stop, and it doesn't count as walk time. Lucky finds and dodged hits don't stop the walk

## Owner happiness

- **Owner happiness (♥):** one meter per dog, shown on its doghouse card; it never relies on colour alone. Every owner starts full, and treats restore hearts up to the max. At 0 the owner fires you with a quip and the dog leaves
- **Max ♥:** the dog's size sets its owner's max (see [Dogs](#dogs)), and no owner's max goes above 6♥, whatever adds to it
- **Small-pack bonus:** a smaller pack adds to its lead dog's owner's max: +2♥ when setting out with 1 dog, +1♥ with 2 and nothing with 3. The pack the walk sets out with fixes the bonus, and a firing never moves it. While the pack chosen earns it, the start screen's Dogs band says so
- **Extra hearts** from a bonus (the small-pack bonus, Lucky collar) are drawn like the rest, and holding the card names each source

## Pulls

Every dog pulls toward squirrels. A squirrel is no hit and opens no card: touching one does nothing, it darts across as an animal mover, and the pull is its only cost. Since nothing has to steer around it, a squirrel blocks no lane: the road keeps no room clear for it, it may dart across where obstacles stand, and no tip, treat, lucky find or gear drop lies on its path.

- **Which squirrel:** a dog strains only toward a squirrel whose cue has started (one waiting at the road's edge draws no pull yet) and that is still ahead of the pack
- **Which dog:** one dog strains at a time, the one nearest the squirrel side to side
- **Strain:** lasts about 1 second, with a bubble over the dog, an arrow and a line to the squirrel, and a taut leash. The message strip announces it as its cue
- **Pull:** the pack then lurches one lane toward the squirrel's side as it is at that moment, so a squirrel that crosses changes the direction. A squirrel in the pack's own lane keeps the dog straining with no pull until it moves out of that lane
- **Cancelling:** steering away during the strain cancels the pull, without a message; in an edge lane, pressing toward the edge counts as steering away
- **Blocked lane:** a pull never moves the pack into an obstacle it can't react to. If a lane-blocking obstacle or mover in the target lane would reach the pack within about two lane moves and a moment to react, the dog keeps straining and pulls once the lane clears
- **No pull:** the strain ends with no pull if the squirrel goes first, off the road past the edge beside the pack or into the pack's rows. It also ends if the straining dog's owner fires you, and that squirrel draws no more pulls
