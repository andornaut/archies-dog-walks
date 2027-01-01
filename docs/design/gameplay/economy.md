# Economy

Walk earnings, purchases and permanent progression.

## Cash

- **Money ($):** the only currency, in whole dollars. A multiplied amount rounds to the nearest dollar
  - **Cash:** what you carry during the walk. It starts at $0 and grows with tips, lucky finds, pay and any treat that pays cash (see [Pickups](encounters.md#pickups)). Card choices and [Spotlight bumps](encounters.md#encounters-and-debuffs) are the only ways to spend it during the walk, and it never goes below $0.
    - A finished walk banks all its cash. Heading home, or every owner firing you, banks the cash held at the end of the last finished neighbourhood and loses what the current one has earned since
    - Card options and Spotlight spend the current neighbourhood's earnings first, then the earlier cash. A walk that has spent into the earlier cash keeps what's left
    - The end screen shows what a walk lost as a Cash lost line
    - Settling a walk never reduces the saved bank balance, whether the walk finishes, ends early, loses every dog, or is interrupted and cannot resume
  - **Tips:** each tip pays $1 by default, $2 with Big tipper and $0 while Stinky, regardless of pack size. The request count falls by three each neighbourhood, from 31 to 22 before local density scaling. Kensington Market requests a fifth more
  - **Pay:** the steady part. Each dog still walking at the end of a neighbourhood earns $20, the same in every neighbourhood. Pay joins the cash at that neighbourhood's celebration, or on the end screen after neighbourhood 4, so an early end keeps the pay of every finished neighbourhood. A firing loses that dog's pay for the current neighbourhood and the Walk bonus; its earlier pay stays in the cash
- **Walk bonus:** when every dog you set out with gets home at the end of neighbourhood 4, the walk pays a Walk bonus of $50 into the cash, whatever the pack size, shown on the end screen. Heading home early or a firing loses it

## Start and picker

Bought dogs, dog slots and gear are permanent. Upgrade cards are walk-only boosts. Progress (bank, owned items, stats, achievements) is saved between sessions; storage is in [`src/README.md`](../../../src/README.md).

- **Home layout** puts the bank and controls above the gate scene. See [Groups and columns](../../../art/layout.md#groupscolumns).
  - **Bank:** the dollar sign and amount are centred together at full size, with room for five characters including the sign. An amount that does not fit rounds down in short form to at most three digits, with one decimal under ten of its unit ("$10k", "$123k", "$1.2M", "$12M", "$1.2B").
  - **Pickers:** three contiguous sections follow the gate divider in order, headed Pick a walker, Pick your dogs and Pick your gear (Pocket, optional), then Start walk. Centre card grids using their edges and keep badge overhang clear of the frame.
  - **Section colours:** empty sections keep distinct neutral headers and matching backings, with white text. A pick changes the section to amber with ink text and lights its frame. An empty Pocket stays neutral.
  - **Dogs section:** the band shows the pack count with no label ("1/2"). Dogs appear in one row per size from small to large, cheapest first, with Archie in the middle of his row at the centre of the grid.
- **Gate scene** shows the chosen walker and pack on the front path above the divider, under the "Toronto" street sign and beside the "Archie's Dog Walks" yard sign and Pet shop. The Pocket badge sits beside the walker. On a new save, the starter's owner waits at the gate until the first walk, and Casey and Archie are already picked. Keep the ground under the pack clear.
- **Tile states** are the same for walkers, dogs and Pocket gear, and each is plainly distinct from the others at a glance. Every tile shows its real picture, never a silhouette. See [Selection controls](../../../art/controls.md#selection-controls).
  - **For sale** (not owned, on Start and in the Pet shop alike): a grey tile or row. When the bank covers it, its picture shows in full colour with a green dollar bill and a green buy plate with the price. When it doesn't, the picture is greyed with a closed padlock and a grey plate with the price in red
  - **Locked walker:** the picture greyed, with a closed padlock and the walker's name on a grey strip
  - **Available** (owned, not picked): full colour on a cream tile in a plain frame
  - **Picked:** full colour on a gold face with a check
  - **Pack full** (an owned dog, not picked, while a pack of two or three slots is full): greyed in colour, and a tap says the pack is full
- **Details** open on hold for walkers, dogs and gear on Start, and for dogs, gear and slots in the Pet shop. Walker details show lane-change speed, perk and any unlock goal. Dog details show breed, size, hearts and the owner's portrait, name and profession. Walk stats stay in the Logbook's Dogs tab. Gear details show the item's name and effect. Slot details show its capacity.
- **Start walk** is the only button below the pickers and retains its label in every state. It requires a walker and at least one dog. Pocket is optional.
- **Picking:** walkers, dogs and the Pocket item share one pick toggle: tap to pick, tap the picked one again to unpick it. Where only one can be picked (the walker, the Pocket item, or the dog in a one-slot pack), tapping another swaps to it. Picks are saved and come back picked; one unpicked stays unpicked
- **Walker picker:** choose from the walkers you've unlocked. Every walker tile, owned or locked, carries the walker's name on a strip, amber when picked and grey when locked. Tapping a locked walker shakes the tile, and the bubble gives the goal
- **Walker's bubble:** home screen messages show in the walker's speech bubble (see [Voice](player-copy.md#voice) for lengths)
  - **The walker's own line** reacts to state, the first that applies: the first visit (how to pick and hold), a newly unlocked walker, after a firing, something new in the shop is affordable, the one-time install suggestion (see [Sound and settings](rules.md#sound-and-settings)), after each of the first 3 walks (how to pick and hold), then after later walks. With no walker picked, the bubble says so
  - **Messages** take its place: a picked walker's agility and perk, a locked walker's goal, a full pack, sound on or off, and the item under keyboard focus, including how much more you need for an unaffordable one. Purchases and refusals show on the Pet shop's message plate instead; a bought dog's owner still says their parting line in the bubble
  - **Notices:** an update that a newer save requires and that cannot download yet, then unsaved progress. A notice shows alone, in place of any other line, so the bubble keeps clear of the walker
  - **Newly unlocked walkers:** the bubble names the first. With a walker picked, each tap on the bubble or the walker at the gate names the next, in unlock order, then shows the walker's usual line, then starts again. A tap while a message or an owner's line shows brings the walker's line back
- **Owner parting line:** picking or buying a dog shows a line from its owner in the walker's bubble, with the owner's face on the right and their name under it

## Pet shop and purchases

- **Pet shop:** a building in the gate scene, its sign the same green as Start walk (tappable entry points share one colour); tap it to browse gear, dogs and dog slots. It has two tabs, Dogs on the left and open by default, then Gear; the selected tab stays static
  - **Dogs tab:** lists the 3 dog slots in order, the starting one included, then all 9 dogs, cheapest first, each dog's row showing its size and hearts. Each slot holds 1 dog, and the pack holds one dog per slot owned. The first slot is free, the second costs $1,000 and the third $3,000, in any order
  - **Gear tab:** lists the 5 items, each with a short effect line
  - **Headings and rows:** headings show ownership counts for Gear, Dogs and Slots ("1 of 9 owned"). Owned rows show a check and "Owned"; rows for sale follow the For sale tile state. Tap an affordable row to open its item panel. Tapping an owned row focuses it. An unaffordable row gives refusal feedback and shows how much more you need on the message plate. Unaffordable or disabled rows receive no cyan selection cue from taps, keyboard input or entry from Start. Existing keyboard actions and hold for details still apply.
  - **Shop entrance** gets a gold outline while any item is affordable. While the home screen is idle, the door opens, the shopkeeper waves and the door closes for a pause, regardless of affordability. Reduced motion keeps the door closed. Pressing the shop or opening a panel cancels and resets the animation.
  - **Row focus** uses an interior cue. Availability stays visible, including grey art, a padlock and a red price when unaffordable. See [Selection controls](../../../art/controls.md#selection-controls).
- **Dog slot sign:** a small sign hanging from the Pet shop's awning, across its front, reading "Walk more dogs!" over the price of the cheapest slot for sale (ties to the lower number). It shows while a slot is for sale and gets the Pet shop's gold outline when the bank covers that slot. Tap it to open the affordable slot's item panel. An unaffordable slot opens the Dogs tab without selecting the slot.
- **Item purchases** use the same detail panel on Start and in the Pet shop.
  - Tap an affordable dog, gear item or slot entry to open its panel, which shows the price, with Cancel and primary Buy. Buy rechecks eligibility and affordability before completing the purchase. Your current picks stay as they were.
  - On Start, tapping an unaffordable item opens its shop tab without selecting the item. If you hold an unaffordable item to inspect it, its panel centres the price and "Save up for it!" on separate lines.
  - Owned or unavailable item details use Back in the Pet shop and Close on Start. Back restores the invoking shop tab, scroll position and focus.

## Gear and Pocket

- **Gear and Pocket** (5 items, bought once, priced by how much each helps: Fanny pack, then Hall pass, then Running shoes, then Lucky collar, then Whistle):
  - **Fanny pack:** keeps one spare treat. A treat picked up while every walking owner is at their max fills the empty spare slot, or pays $5 if the slot is full. After heart loss, the spare goes to the eligible walking owner left with the fewest hearts, with ties resolved in pack order. Second chance applies before the spare treat. Its walk bar well shows whether a treat is kept, and a spent treat flies from the well to the dog's doghouse card
  - **Hall pass:** once per neighbourhood, skip one encounter card for free. See [Choice cards](encounters.md#choice-cards).
  - **Lucky collar:** every owner has +1 max ♥
  - **Running shoes:** lane changes +100%
  - **Whistle:** medium and large dogs also dodge 1 in 5 of the bumps that would land on them, as small dogs do
  - **Pocket:** put 1 owned item in your Pocket before each walk, or none. The Pocket section is a strip of all 5 items, picked and unpicked like walkers and dogs; an unowned item shows its price and follows the [item purchase rules](#pet-shop-and-purchases). The section's band names the pocketed item, or says one per walk when the Pocket is empty; hold an item for its effect. The item is kept, never used up, and switches freely between walks; its effects refresh each walk

## Logbook and achievements

- **Logbook:** the home Menu's Logbook action opens it directly on the Badges tab, with no card in between. The screens say "walk", never "run". Every tab is one column on the same cream panel in the same text size, and scrolls when it runs long. No heading repeats the open tab's name. Count phrases use singular only for one and wrap naturally in the text column.
  - **Badges tab:** the achievements, described below.
  - **Dogs tab:** one row per dog owned or walked, with its portrait on the left and its top-aligned name and inline walks, neighbourhoods and firings on the right.
  - **Walks tab:** compact summaries of walks started; walks finished, headed home or out of dogs, under How walks ended; dogs walked, across all walks; the most earned in one walk, with that walk's neighbourhoods and the name of every dog on it; lifetime earnings; total firings and the owner who fired you most; and most neighbourhoods finished in one walk (heading home mid-neighbourhood doesn't count it).
- **Achievements:** the badges are in [`src/data/achievements.ts`](../../../src/data/achievements.ts). The Logbook, results and badge notifications order them Easy, Medium, then Hard, in catalogue order within each tier whether earned or not.
  - **Rows:** one badge per row with its name and goal, earned badges in colour on a gold band with a tick, and locked ones greyed. A locked badge that counts across walks also shows its progress ("7/50").
  - **Badge card:** shows the badge's name as the title, difficulty, goal and one line without repeating the title. Back returns to the Logbook or end screen, restoring the invoking focus and the Logbook's tab and scroll position.
  - **Difficulty:** badges come in about equal thirds for a typical player: easy ones within a few walks, medium ones within 10 to 30, and hard ones taking 40 or more, so the full set is the last thing a player completes, after buying out the Pet shop.
  - **Earning one** plays a short celebration (owners cheer) on the end screen, on Start or in the Pet shop; there is no other reward. During a walk, the message strip names the badge and the celebration waits for the end screen.
  - **Bump badges** count every bump that lands, forgiven ones included, never a dodged one, the same as the bump-free badges.
  - **Money goals** count the walk's total on the end screen, checked when it's banked.
  - **Streak badges** count walks in a row; a firing ends the streak, and heading home early neither ends it nor adds to it.
  - **Card option badges** count each time that option is picked, across walks.
