# Layout

Geometry and alignment for Archie's Dog Walks. [Controls](controls.md) remains canonical for interaction, selection, accessibility and control states; the [style guide](style-guide.md) owns colour, typography and illustration.

Each table's Source names the implementation or committed layout export that defines the value. Capitalized tokens such as `BUTTON_SIZE.gap` are constants in the code; lower-case tokens such as `screen.fit` name a rule and are not exports.

## Coordinates and scale

Use logical game pixels for canvas layout and CSS pixels for native DOM surfaces. Rectangles are `(x,y,width,height)`, with right and bottom edges exclusive. Centre measured visible ink and actual card edges rather than font advance padding or badge overhang. Round final canvas placement to whole logical pixels.

| Token          | Value                                                                          | Unit   | Scope                 | Source                                 |
| -------------- | ------------------------------------------------------------------------------ | ------ | --------------------- | -------------------------------------- |
| screen.logical | 360×560                                                                        | px     | Canvas viewport       | [screen config](../src/data/screen.ts) |
| screen.centre  | 180,280                                                                        | x,y px | Full logical viewport | Derived from `screen.logical`          |
| screen.fit     | Full-screen canvas; game area at the safe top, horizontally centred, pixelated | scale  | Browser canvas        | [Phaser setup](../src/main.ts)         |

The canvas fills the browser viewport, including under a phone's notch and home bar. The 360×560 game area takes Game Kit's play-view scale and sits at the top of the safe area, centred across, with ink (`#181425`) bands filling the canvas above and below it. A CSS or device pixel is not necessarily one logical game pixel.

Controls do not move for side safe-area insets, but each keeps a pressable part outside them. On the reference phone held sideways the side insets are about 19 logical pixels each, and the cash well, Menu and the outer dog cards reach up to 19 pixels into them; nothing more is required. A new control at a side edge keeps most of its press area at least 19 logical pixels from that edge.

## Spacing tokens

Use 4/8/16 for the ordinary row/group/panel spacing roles, and the button gaps for neighbouring button faces. Named exceptions keep their own gaps; do not round every gap to this sequence.

| Token                             | Value                             | Unit       | Scope                                                                  | Source                                                                                  |
| --------------------------------- | --------------------------------- | ---------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| body.pitch                        | 18                                | px         | Every independently placed 2× body line                                | [stats layout](../src/home/statsLayout.ts) and [help layout](../src/help/helpLayout.ts) |
| BUTTON_SIZE.gap                   | 16                                | px         | Side-by-side standard buttons, modal actions included                  | [layout data](../src/data/layout.ts)                                                    |
| BUTTON_SIZE.smallGap              | 24                                | px         | Small buttons, in any direction                                        | [layout data](../src/data/layout.ts)                                                    |
| BUTTON_SIZE.stackGap              | 8                                 | px         | Stacked standard buttons, list rows and tile grids                     | [layout data](../src/data/layout.ts)                                                    |
| CHECK_SIZE                        | 16                                | px         | The Logbook tick, the Pet shop OWNED tick and the picker plus fallback | [layout data](../src/data/layout.ts)                                                    |
| FACE_SIZE                         | 32                                | px         | Dog and owner faces, including the notice portrait                     | [layout data](../src/data/layout.ts)                                                    |
| GEAR_ICON                         | 32                                | px         | The Pocket icon and the gear picture                                   | [layout data](../src/data/layout.ts)                                                    |
| HOME_LAYOUT.sectionContentPadding | 4                                 | px minimum | Measured home card-edge clearance                                      | [home layout](../src/home/homeLayout.ts)                                                |
| HOME_SCREEN.speech.rim            | top 2, bottom 3                   | px         | Speech bubble rim rows the text centres between                        | [layout data](../src/data/layout.ts)                                                    |
| ICON_LABEL_GAP                    | 4                                 | px         | A 16px icon's art cell to its label's first ink column                 | [layout data](../src/data/layout.ts)                                                    |
| label.value.gap                   | 8                                 | px minimum | Clear ink between a label and its value or note on one line            | [shop layout](../src/home/shopLayout.ts) and [stats layout](../src/home/statsLayout.ts) |
| LOCK_BADGE_OFFSET                 | dx -2, dy -3                      | px         | Pet shop row lock badge                                                | [layout data](../src/data/layout.ts)                                                    |
| START_PICKER_MARK                 | x -8, y -6                        | px         | Start picker check, lock and bill anchors                              | [Start picture geometry](../src/home/startPickerArt.ts)                                 |
| MODAL.gap                         | 8                                 | px         | Present groups; the gap above every modal footer                       | [modal tokens](../src/ui/modalGeometry.ts)                                              |
| MODAL.pad / MODAL.margin          | 16                                | px         | Panel content / caller's protected area                                | [modal tokens](../src/ui/modalGeometry.ts)                                              |
| MODAL.rowGap                      | 4                                 | px         | Text rows                                                              | [modal tokens](../src/ui/modalGeometry.ts)                                              |
| MOMENT_PARTS.firing.faceScale     | 2                                 | scale      | The fired owner face                                                   | [layout data](../src/data/layout.ts)                                                    |
| OWNER_CARD_FACE                   | 20                                | px         | Legacy boot placeholder                                                | [boot assets](../src/scenes/boot/assets.ts)                                             |
| PAGE.rowTextGap                   | 8                                 | px         | A page row's art box to its text                                       | [layout data](../src/data/layout.ts)                                                    |
| PAGE.trackGap                     | 6                                 | px         | Page rows and body lines to the scrollbar track                        | [layout data](../src/data/layout.ts)                                                    |
| separator                         | 1px line, 12px clear on each side | px         | Standard content separator, full content width                         | [separator](../src/ui/separator.ts)                                                     |

**Separators.** Use Game Kit's `DIVIDER_CLEARANCE` of 12 logical pixels on each side of a 1px content rule, a 25-row band. Measure the clearance to the visible edges of the groups it separates. This includes the rules in Settings, Cheats, Details, Logbook Dogs and Walks, and Results. In Cheats, include the pressed switch-row face in the group's bounds. A focus ring may enter the clearance band but never touches the rule. Both Settings and Cheats draw their rules across x = 8–338. A section break that must read stronger needs its own named pattern, not a second spacing. Its colour is in the [style guide](style-guide.md#ui).

New Walker's greeting and perk use the same visible clearance around the 1px tan dotted rule. The bubble has 10px vertical and 16px horizontal padding. Fit the greeting, perk and full 48px Welcome target inside the celebration area, with at least 8 clear rows from the subtitle ink to the burst.

The [button gaps](controls.md#sizing-and-spacing) define which buttons are small, give the tile-grid rule and list the named exemptions. Omit absent groups and their gaps. Keep the full font role; wrap text or grow its measured container rather than reducing its scale. Detailed ink gaps remain in [Controls](controls.md#labels-and-icons).

### Portrait, item picture and icon sizes

Use `UI_PICTURE_SIZE` and `UI_FUNCTION_ICON_SIZE` for the logical artwork box. Use portrait and icon assets authored for the target size where available. The 64px detail role also supports the existing pixel-exact 2× item pictures.

| Role                              | Logical size | Use                                                                                    | Existing source                                                                                                            |
| --------------------------------- | ------------ | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Standard portrait or item picture | 32×32        | Character portraits and catalogue item pictures on pickers, list rows and the walk HUD | [`UI_PICTURE_SIZE.standard`](../src/data/layout/controls.ts), used by `FACE_SIZE` and `GEAR_ICON`                          |
| Detail portrait or item picture   | 64×64        | Main subject in a detail view                                                          | [`UI_PICTURE_SIZE.detail`](../src/data/layout/controls.ts) and [purchase art](../src/scenes/itemArt.ts)                    |
| Compact functional icon           | 16×16        | Navigation glyphs, label icons and notice icons                                        | [`UI_FUNCTION_ICON_SIZE.compact`](../src/data/layout/controls.ts), used by the button glyph and label icon                 |
| Standard functional icon          | 24×24        | Walk HUD effects, walker perks, card effect or gear indicators and Settings row icons  | [`UI_FUNCTION_ICON_SIZE.standard`](../src/data/layout/controls.ts), used by [walk HUD effects](../src/data/layout/walk.ts) |

Measure wells, frames and hit targets independently. Road sprites, world effects and scene illustrations keep their authored dimensions. The Walker picker centres the native 32×32 portrait’s visible ink in tile-local `(3,1,34,31)`, using the union of neutral and happy frames; its perk uses `(41,1,34,31)`. Its name strip starts at y = 32. The [control guide](controls.md#sizing-and-spacing) records the matching Dog and Pocket picture regions.

## Page bounds/alignment

Choose one content rectangle for each page. Derive its outer margins, button edges and statistics label/value columns from that rectangle and its inset. Reserve scrollbar and close-control space before deriving those columns. The scrollbar's room is always reserved: rows, notes and values end at x = 338, 6 short of the track at x = 344–351, on every page whether or not a scrollbar shows, so switching tabs or a list starting to scroll never reflows a row. Section headings on the Pet shop and Logbook pages start their ink at x = 8, the rows' left edge, on every tab; their notes stay right-aligned to the rows' right edge. Do not independently offset a button or statistic to make it appear aligned.

| Token             | Value                                        | Unit           | Scope                                                                   | Source                                     |
| ----------------- | -------------------------------------------- | -------------- | ----------------------------------------------------------------------- | ------------------------------------------ |
| SHOP_LAYOUT.panel | 0,40,360,520                                 | x,y,w,h px     | Shop/Logbook page under the top bar, cream, no frame                    | [shop layout](../src/home/shopLayout.ts)   |
| SHOP_LAYOUT.row.x | 8; width 330, ending at x = 338              | px             | Page inset: heading, tab span and row left edge                         | [shop layout](../src/home/shopLayout.ts)   |
| STATS_LAYOUT.rows | Shop heading left; shop row right at x = 338 | derived bounds | Logbook label/value columns                                             | [stats layout](../src/home/statsLayout.ts) |
| SHOP_LAYOUT.list  | Top 144; height 348; bottom 492              | y px           | Shared scrolling viewport, x = 0 to the track less 2                    | [shop layout](../src/home/shopLayout.ts)   |
| page.back         | y = 500, h = 48, centred and content-sized   | y,h px         | Content-sized Back with the current label, 12px above the screen's foot | [pageBack](../src/ui/pageLayout.ts)        |

Shop, Logbook, Help, Settings and Cheats are frameless pages under the live top bar: each fills `(0,40,360,520)` edge to edge with no frame, border, margin or close control, and the content-sized Back (`page.back`) is the only way out. Page content takes one 8px side inset, and a scrollbar's track sits at x = 344–351. Shop and Logbook share their page and list geometry; use `shopListFrame` and `statsListFrame` for the content room. Settings and Cheats share the [settings page geometry](#settings-and-cheats-pages). Other full-screen pages retain their own bounds.

Back to title on the results screen is a separate role: the screen's main next step, a content-sized primary, 48px high, centred in Start walk's slot at y = 508.

### Page rows

Pet shop rows, Logbook rows and the badge wall share one row pattern:

- **Columns:** the icon box starts at the content edge, the 8px page inset on an open page or 4 inside a framed row's edge (x = 12), and the text starts 8 right of the icon box, whatever the icon's size (36 framed, 32 open).
- **Vertical placement:** the icon and the text block are each centred on the row's height by visible ink. An earned band and tick move with their badge.
- **Label and value:** at least 8 clear (`label.value.gap`) between a label and the value or note on the same line; a longer label wraps instead.
- **Pitch:** every 2× body line, in Help, the Logbook, the badge wall and wrapped Pet shop descriptions, is 18 apart (`body.pitch`). A line that gains a wrap grows its row; text never shrinks.
- **Right edge:** rows, notes and values end at x = 338, with the [scrollbar room](#page-boundsalignment) reserved.

### Help page

[`HELP_LAYOUT`](../src/help/helpLayout.ts) is a frameless page `(0,40,360,520)` in dark brown under the live top bar, with an 8px side inset, separate from the ordinary modal families; its control rules are in [Controls](controls.md#sizing-and-spacing).

- **Picture:** the chrome card `(8,48,344,234)` holds the well `(14,54,332,200)` round the full-size `(16,56,328,196)` picture. The caption's capitals sit at y = 260, centred on the well.
- **Title:** the amber 2× topic title is the page's title. Its capitals sit at y = 307, centred across the screen on its visible ink. Every topic title fits the 344px content width on one line, which a test enforces.
- **Body:** the text starts at the title's lowest ink plus the label/help gap and flows left-aligned at x = 8–337 (330px) in the body-only viewport `(0,325,360,108)`: six whole 18px-pitch lines, ending at least `MODAL.gap` above the pager row. Every current body fits whole; a longer one scrolls only that viewport, beside the track at x = 344–351.

The pager is one 48px row at y = 444: Previous, the six page dots and Next, with 8 between the dots and each button, centred in the 328px face room (x = 16–344). The widest painted row is 306px. Each button is its label ink plus 2 × 16. The dots are 8×8, 4 apart (68 wide), centred down the row; their art is in the [style guide](style-guide.md#ui). The press areas extend 4px around their faces, leaving a 4px gap from the dots. On the last page, their outer edges reach x = 23 and x = 337. The row has no stacked fallback: a label that breaks the fit fails the layout test rather than clipping. With the current labels:

| Pages  | Previous          | Dots             | Next or completion action |
| ------ | ----------------- | ---------------- | ------------------------- |
| 1 to 5 | `(32,444,129,48)` | `(169,464,68,8)` | `(245,444,82,48)`         |
| 6      | `(27,444,129,48)` | `(164,464,68,8)` | `(240,444,93,48)`         |

Back is the content-sized primary `page.back`, 48px high and centred below the pager at y = 500.

### Settings and Cheats pages

Settings and Cheats are frameless pages `(0,40,360,520)` on Game Kit's page frame under the live top bar, separate from the ordinary modal families; their control rules are in [Controls](controls.md#sizing-and-spacing). They share the page frame and footer geometry:

- **Content rectangle:** Form rows span x = 8–338 (330 wide). Cheats reserves [scrollbar room](#page-boundsalignment) with its track at x = 344–351.
- **Title:** the page title row `(16,64,328,15)`, a 3× heading with its ink centred at x = 180 and no X.
- **Body viewport:** every titled page starts its first content's visible ink or face at y = 105 (`PAGE_LAYOUT.contentTop`), 26px below the title's ink: Settings' first field, Cheats' first row and the Pet shop's and Logbook's tab faces. The Settings and Cheats viewports start at y = 103, 2px above that, so the first row's target keeps its clearance. The Settings viewport ends at y = 412; all five rows fit without scrolling or a visible scrollbar. The Cheats viewport ends 8px above Back. Its body scrolls independently of the fixed elements.
- **Separators:** the shared 1px [rule](#spacing-tokens). In Settings, centre each rule between the visible bounds of adjacent fields with 12 logical pixels of clearance on each side, narrowed equally where the rows need it to fit (10 at 360px, DPR 1, with the current strings).
- **Footer:** use the `@andornaut/game-kit` footer action group through [Archie's page layout](../src/ui/pageLayout.ts). Archie supplies content-sized actions, 48px high at y = 500. Game Kit centres Back (`page.back`) when it stands alone. When Settings offers Install, the group centres secondary Install on the left and primary Back on the right, 16px apart.

**Settings.** Use a single column across x = 8–338.

- **Icon:** place the leading icon in its own slot and align the top of its opaque ink with the label ink. Use Game Kit's `FORM_ROW_ICON_TEXT_GAP` of 8 logical pixels from the slot to the shared label, help and slider-track column at x = 46.
- **Help:** place Body 2× help 8 logical pixels below the label ink. Reserve room beside the widest state word for the entire wrapped help block within the content column ending at x = 330. Sound fits on one line and Reduced Motion uses two. FPS Counter help wraps as needed at the projected full size and keeps the same wrap in both toggle states.
- **Sliders:** the value and label share the same ink top. Tracks end at x = 330, aligned with their values.
- **Diagnostics:** the fixed area has 8px side insets and uses [Game Kit's Graphics status](../src/hud/dom/settingsGraphics.ts). Set version/build, live Graphics/API and Copy diagnostics on three full-size lines. Centre each line independently and leave 8px between adjacent lines' visible ink. Leave 12px from the Copy underline to the footer action faces and 12px from those faces to the page bottom.

**Cheats.** Use two columns 16 apart (`BUTTON_SIZE.gap`), each 157 wide, at x = 8–165 and x = 181–338, for the neighbourhood grid and the Unlocks and Money columns when the labels fit. The Unlocks and Money headings start their ink on their columns' left edges.

- **Labels:** measure them at the ordinary 2.25× action scale. Wrap at spaces into balanced lines and grow past the 48px minimum when the ink needs more height.
- **Stacking:** stack only a paired row whose longest word exceeds its column's ink room. Centre those equal-width buttons with the standard 8px stacked gap.
- **Other rows:** Invincible owners follows the [Cheats switch-row layout](#switch-rows). Reset save is its row's sole action. The Reset save? confirmation is an ordinary [modal](#modals) over the page.

See [Cheats layout](../src/cheats/cheatsView.ts) and [scroll placement](../src/hud/dom/cheats.ts).

## Groups/columns

Treat the home pickers and Start walk as one vertical group. The three sections are contiguous; their individual cards keep their detailed chrome and hit geometry. Position the grid from the cards themselves, preserving the separate non-touch badge gutter.

| Token           | Value                      | Unit       | Scope                                        | Source                                                                           |
| --------------- | -------------------------- | ---------- | -------------------------------------------- | -------------------------------------------------------------------------------- |
| home.divider    | Strip rows 138–140         | y px       | Divider row 140, above picker group          | [home layout](../src/home/homeLayout.ts) and [style contract](style-guide.md#ui) |
| home.outer.gaps | 0 above; 4 below           | px         | Entire picker/action group                   | [home export](../shared/export/layout.json)                                      |
| home.walker     | 6,141,348,91               | x,y,w,h px | Walker section                               | [home export](../shared/export/layout.json)                                      |
| home.dogs       | 6,232,348,183              | x,y,w,h px | Dogs section                                 | [home export](../shared/export/layout.json)                                      |
| home.pocket     | 6,415,348,91               | x,y,w,h px | Pocket section                               | [home export](../shared/export/layout.json)                                      |
| home.start      | 32,508,296,48              | x,y,w,h px | Start walk, 2px below Pocket                 | [home layout](../src/home/homeLayout.ts)                                         |
| home.columns    | Walker 4; Dogs 3; Pocket 5 | columns    | Face gaps 8 on both axes, outline to outline | [home layout](../src/home/homeLayout.ts)                                         |

Walkers use 77×50 faces and Pocket uses 58×50 faces, each filling its press cell. Every grid's face gap is measured between the tiles' outlines, Dogs included. Dogs use 105×42 faces within 48px-tall press cells, inset 3px vertically; their cell widths follow the build of the 8px face gap.

Keep hero, shop, sign and actor anchors independent of picker padding.

On results pages, [endResultsPlacement](../src/home/endLayout.ts) moves the summary and attached art together, bounds the panel above the button and badge clearance and centres the unchanged badge strip in the remaining band. Full-size Body 2× owner names wrap only at spaces in their measured column, and a word wider than the 42px column ends its ink at the well's right edge (x = 323), 2 rows below the bubble; when complete owner rows exceed the allocated viewport, scroll only those rows, moving each face, bubble, tail, name and quote together. Title, earnings, badges and Back to title remain fixed; no name or quote is omitted or shrunk.

## Controls/targets

Visible faces and touch targets use separate rectangles. Keep the game's 48px action/target and 20px icon-face roles; shared document structure across games does not make their control sizes interchangeable. See [Controls](controls.md#sizing-and-spacing) for sizing and [interaction rules](controls.md#interaction-and-accessibility) for semantics.

| Token               | Value                                 | Unit | Scope                                                   | Source                                         |
| ------------------- | ------------------------------------- | ---- | ------------------------------------------------------- | ---------------------------------------------- |
| BUTTON_SIZE.wide    | 296×48                                | px   | Non-modal main actions                                  | [button geometry](../src/ui/buttonGeometry.ts) |
| BUTTON_SIZE.compact | 128×48                                | px   | Non-modal secondary actions                             | [button geometry](../src/ui/buttonGeometry.ts) |
| BUTTON_SIZE.icon    | Face 20×20; glyph 16×16; target 48×48 | px   | Non-bar icon controls                                   | [button geometry](../src/ui/buttonGeometry.ts) |
| topbar.face.gap     | 24                                    | px   | Faces x = 238/282/326, y = 8; else 282/326              | [home placement](../src/home/homeLayout.ts)    |
| topbar.home.hit     | 48×48 centred on its face, rows 0–47  | px   | Sound/Menu/Exit x = 224/268/312; else 268/312           | [home placement](../src/home/homeLayout.ts)    |
| topbar.home.well    | 97 wide, at x = 5                     | px   | Home bank well                                          | [home placement](../src/home/homeLayout.ts)    |
| topbar.walk.hit     | 48×48 centred on its face, rows 0–47  | px   | Sound and Pause x = 268/312; debuff bars win rows 40–47 | [walk HUD](../src/hud/walkHud.ts)              |
| press.min           | 48×48                                 | px   | Least press area; overlaps go to the nearest centre     | [Controls](controls.md#sizing-and-spacing)     |

Neighbouring top-bar presses overlap by 4px, and each overlap goes to the nearest face centre (`pressedArea`), never to DOM stacking order. The effect-well region stays pinned at `[102,264)`.

Modal actions use their full measured label/icon width plus padding, not the non-modal compact/wide width floors. Preserve prices, goals, reasons and full-size labels in every state.

Native faces, glyphs and wells share one layout projection:

- **Effects:** follow the [walk-bar exception](controls.md#sizing-and-spacing): 24×24 native icons in 26×26 wells, no extra gap or horizontal hold inset, wells at y = 5 and icons at y = 6. The same rule centres the group by visible count, with no empty reservations.
- **Cash well:** fixed at `(5,4,97,29)`, with 84px of ink room at 3× scale. Centre the current dollar-sign/amount visible-ink union horizontally and vertically; the reserved maximum width is not an alignment box.
- **Buttons:** the Sound and Pause/Menu faces are `(282,8,20,20)` and `(326,8,20,20)`, each within a 48px target centred on it, drawn on the plum with no backing.

## Icons and labels

### Icons beside labels

- **Gap:** a 16px icon beside its label leaves `ICON_LABEL_GAP` (4) from its art cell to the label's first ink column. The message strip, new-walker info line, iOS install steps and reach chip use this gap. Settings form rows use the separate Game Kit form-row gap.
- **Vertical:** the icon centres on its label's capitals, with equal rows above and below them; an odd remainder puts the extra row below. Inside a backed chip or plate, such as the reach chip, the icon and label instead form one ink group centred on the backing's flat fill by the [backed-label rule](#backed-labels), keeping at least one clear row against the frame.
- **Icon beside an icon:** the reach icon that flies beside a treat's small heart keeps its own 2px gap; `ICON_LABEL_GAP` applies only to an icon beside a label.
- **Install:** crop the icon to its 12×16 visible ink, then use true layout projection to match the label's actual ink height. Leave 8 logical pixels from the icon's visible right edge to the label's visible left edge and centre the whole ink group on the button face (see [Install projection](../src/hud/dom/settingsInstall.ts)).

### Backed labels

For ordinary action buttons and Start walk, centre the measured visible ink on the whole painted face. Use true layout projection so fractional ink and coordinates survive until drawing. A press carries the label down 2px with the face. [Action label centring](../src/ui/buttonGeometry.ts) derives the capitals' top from `face.y + (face.height - inkRows) / 2 - inkTop`.

For other backed labels, including compact tabs, use the flat fill in whole art pixels, excluding the outline, lit and shade rows and lip. An odd spare row goes below the ink. Horizontally, round an odd half pixel to the right. For a raised compact tab:

`capTop = face.y + BUTTON_FACE_EDGE.top + floor((h - top - BUTTON_LIP_PX - bottom - inkRows) / 2) - inkTop`

The Settings and Cheats state word keeps its own [switch-row](#switch-rows) placement. With the current strings, the rule gives these capital tops, offset from the backing's top, and rows clear above and below the ink:

| Family                                 | Backing                                                        | Capitals                                            | Above / below            |
| -------------------------------------- | -------------------------------------------------------------- | --------------------------------------------------- | ------------------------ |
| Ordinary action buttons                | Whole painted face, 48px minimum                               | Centre the visible ink block at 2.25×               | Equal measured clearance |
| Start walk (3× capitals)               | Whole 48px painted face                                        | y + 16.5 for 15px capitals                          | 16.5 / 16.5              |
| Page tabs                              | 28-row face with a 4-row lip                                   | y + 7                                               | 5 / 6                    |
| Dog card Empty                         | Inside the dashed outline: card rows 1 to 68, columns 2 to 117 | y + 30                                              | 29 / 29                  |
| Dog card FIRED!                        | The red plate's 26×7 face on the empty photo                   | y + 30                                              | 1 / 1                    |
| Small choice-card title band           | 108×36 at (2,2), up to two Body 2 lines                        | Centre the visible ink block                        | Content-dependent        |
| Large choice-card band                 | Drawn margin above the picture: rows 4 to 29, one Body 2 line  | Centre the visible ink                              | Content-dependent        |
| Small choice-card cost plaque          | 71×21 at (20,160), 16 cream rows from y = 162                  | Centre the Body 2 visible ink                       | Content-dependent        |
| Held choice-card cost plaque           | Card-cost face at 2×, rows 4 to 19                             | Centre the Body 2 visible ink                       | Content-dependent        |
| Neighbourhood entry heading            | Upper face, rows 2 to 20                                       | Centre the actual ink at 1.5× Silkscreen            | Content-dependent        |
| Neighbourhood entry name               | Lower face, rows 22 to 44, with 216px of name ink room         | Centre the actual ink, excluding the display shadow | Content-dependent        |
| Section band heading and note          | 22-row band face; heading and note as one block                | Ink-centred                                         | 6 / 6                    |
| Gear initials, Pocket                  | 32×32 picture                                                  | picture + 13                                        | 13 / 14                  |
| Gear initials, 16×16 badge (scale 0.5) | 16×16 picture                                                  | picture + 5                                         | 5 / 6                    |

The choice-card band tokens state the drawn margin they centre in: small `{ y: 2, height: 36 }`, large `{ y: 4, height: 26 }`. The refusal fill covers the same drawn margin and keeps the label centred. Keyboard focus uses the [focus ring](controls.md#focus-and-press) outside the card edge. The small plaque nine-slices the 71×13 `card-cost` source with 2px left and top caps and 3px right and bottom caps. Its cream spans plaque-local x = [2,68). The held card uses the 142×26 backing. Centre cost ink on the cream on both cards, reserving the part covered by a firing marker. The [neighbourhood entry banner](../src/scenes/run/roadBanners.ts) uses the 248×48 plate and its existing slide, hold and exit timing. The name uses display lettering up to 1.35×, reserving room for the shadow. The Silkscreen fallback fits from 2× to 2.5×.

**Card effect plates.** Use the walk HUD's native 24×24 effect icon in the leading 26px cell. Centre the icon and measured text block independently. The small card provides 80px of text room, with 2px between the icon cell and text and 2px after the text. Use Body 2 for the item name and Title 2 for the effect, up to two lines each. Keep 2px between visible ink lines and at least 2px above and below the text block. The held card follows the same rules in its wider column.

## Modals

Every ordinary modal uses one vertical rule. Start its top at `(560 - H) / 2`, where `H` is its measured full-size height, which targets the full viewport's midpoint, y = 280, then clamp it with `rectAboveIn` to its caller's protected area. The protected top is y = 56 in every caller, the top bar's 48 press rows plus 8, so no modal covers the top bar. Horizontal actor avoidance may move it left or right without changing that vertical placement. Do not centre in the remaining safe band instead. Full-scene celebrations, results and the frameless pages are separate roles.

| Caller                                                              | Protected interval   |
| ------------------------------------------------------------------- | -------------------- |
| Home overlays and full-viewport dialogs (for example, item details) | y ≥ 56, bottom ≤ 544 |
| Walk overlays                                                       | y ≥ 56, bottom ≤ 466 |

Clamping can move the final centre: a 400px-high walk modal clamps to y = 66, bottom = 466, without shrinking. Update, Quit, purchase, badge, item and grouped-detail modals follow this rule. Install steps over Settings and Reset save? over Cheats use their home or walk caller's interval. When a modal body exceeds its available height, it scrolls while the title, X and footer stay fixed.

| Token                            | Value                                                | Unit | Scope                                                                   | Source                                                                                          |
| -------------------------------- | ---------------------------------------------------- | ---- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| modal.width                      | Large 328 or Medium 264; clamp available width       | px   | Selected ordinary family; safe-width clamp                              | [local width adapter](../src/ui/modal/layout.ts)                                                |
| modal.height                     | Measured content; no fixed floor                     | px   | Full fonts, wrapped text and present groups                             | [Control contract](controls.md#sizing-and-spacing)                                              |
| modal.close.face                 | 20×20 at right/top inset 6                           | px   | Ordinary modal X                                                        | [close geometry](../src/ui/closeControl.ts)                                                     |
| modal.close.hit                  | 48×48, wholly inside top-right corner                | px   | Ordinary modal X                                                        | [close geometry](../src/ui/closeControl.ts)                                                     |
| modal.title.reserve              | 56 each side with X; 16 without                      | px   | Whole-panel-centred heading; 48px hit plus 8px gap                      | [title sizing](../src/ui/modal/layout.ts) and [title placement](../src/ui/barTitle.ts)          |
| modal.title.top                  | 24 above actual visible ink                          | px   | 15px capitals give header 63; 18px Quit? gives 66                       | [modal tokens](../src/ui/modalGeometry.ts)                                                      |
| pauseMenu.width / homeMenu.width | 264, Medium; full-size labels measured within family | px   | One measured width family across both menus                             | [shared menu measurement](../src/ui/navigationMenu.ts)                                          |
| pauseMenu.note.inner             | 232 = 264 − 2 × 16                                   | px   | Note plate width; text wraps at 224px after 4px plate padding each side | [pause layout](../src/hud/pauseMenu.ts) and [note measurement](../src/hud/questionPanelView.ts) |
| modal.content.bottom             | 16 after final visible content                       | px   | Includes any final note                                                 | [pause layout](../src/hud/pauseMenu.ts)                                                         |

Large contains 296px of body room and Medium 232px after 16px padding on both sides. Rich details, lists and ordinary installation cards use Large; Pause/Menu, brief confirmations, optional Update and Purchase use Medium. Short details choose Medium only after their actual full-font body, heading and footer fit; otherwise use Large. Wrapping, action-row stacking and measured height derive from this room. The [control contract](controls.md#sizing-and-spacing) owns those family rules.

Detail cards place the portrait on the left and the left-aligned description on its right, with compact dog identity in the same right column. Keep equal outer insets and measure the text room from the right column's actual origin to the inside edge of the right inset. Wrap full-size text at the measured limit. Use the existing Medium and Large families to fit the complete card. Keep the owner block, status and footer below both columns in that order.

Use dedicated `MODAL_TITLE_SCALE = 3` for ordinary modal headings and the Shop, Logbook, Settings and Cheats page titles. Measure actual glyph ink with [titleRole](../src/ui/modal/titleRole.ts), keeping 24px above and below it. Capital ink is 15px and its header 63px; punctuation can increase both. Wrap at a 36px pitch and grow header/body/panel height from actual ink. Body stays at 2×. Ordinary action labels use 2.25×. End-results badge-strip headings retain their 2× section role. Modal controls, dismissal guards and safe keyboard choices remain defined in [Controls](controls.md#sizing-and-spacing). Width measurements must include every present group and action, not only the title.

### Switch rows

Settings and Cheats share a 32×16 switch with a 48px minimum row target. Align the visible top of the field label with the top of the switch face. In Settings, leave 8 logical pixels from the switch to the state word's visible ink. Align the switch face and state ink independently to the right edge at x = 330, the same edge as the Settings slider tracks and values. The Cheats switch row starts its label 6px from the left edge. Settings and Cheats row targets keep 2 logical pixels between their edges and their visible ink, so the focus ring outside them never touches ink: a Cheats switch row's target starts 2px above its label's cap top.

## HUD/overlays

Keep gameplay notices below overlay scenes and scrims. A high object depth inside the run scene is not permission to draw above a modal. The message strip stays in the HUD with its paused lifetime and enlarged-card hiding; [messageStripView](../src/scenes/messageStripView.ts) owns its rendering. Ordinary content icons and effect icons use the strip's same 16px cell.

An owner-led notice uses the walk HUD's 32×32 portrait in a 34×34 cell at screen x = 14 and 6px below the panel top. The quip starts at screen x = 52 with 294px of text room. One text row still makes a 48px panel with 8px below the portrait cell. Taller quips keep every measured text row.

Walk notices and low-health messages show owner names as Body 2 text. Treat each full name and its immediately adjacent signed heart amount as one wrapping unit. A speaker-led quip still uses its 32px leading portrait. The owner tab above a dog card remains a separate cue. See [notice text wrapping](../src/hud/noticeText.ts).

| Token            | Value                                            | Unit       | Scope                                                                       | Source                                                                           |
| ---------------- | ------------------------------------------------ | ---------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| hud.topBar       | 0,0,360,40                                       | x,y,w,h px | Walk bar                                                                    | [screen regions](../shared/export/layout.json)                                   |
| hud.walkView     | 0,40,360,442                                     | x,y,w,h px | Content between bar and dog row                                             | [screen regions](../shared/export/layout.json)                                   |
| hud.dogRow       | 0,482,360,74                                     | x,y,w,h px | Fixed three-slot card row                                                   | [screen regions](../shared/export/layout.json)                                   |
| card.dogPhoto    | 3,15,36,36                                       | x,y,w,h px | The dog's photo frame on `ui-dog-card`                                      | [dog card parts](../src/data/layout.ts)                                          |
| card.ownerPhoto  | 45,15,36,36                                      | x,y,w,h px | The owner's photo frame on `ui-dog-card`                                    | [dog card parts](../src/data/layout.ts)                                          |
| card.ownerName   | x = 78, ink top y = 53                           | px         | Centre the one-line Body 1.75× name under the portraits                     | [dog card parts](../src/data/layout.ts)                                          |
| card.hearts      | x = 85/94/103, y = 26/35                         | px         | Two rows of up to three hearts to the right of the photos                   | [dog card parts](../src/data/layout.ts)                                          |
| hud.zonePillGap  | 4                                                | px         | Pill top below the last debuff bar or the walk bar                          | [pill layout](../src/hud/zonePill.ts)                                            |
| progress.route   | Screen bottom, full width, 4px high              | px         | Neighbourhood route progress with 2 inner fill rows                         | [HUD regions](../src/data/layout.ts) and [route progress](../src/hud/walkHud.ts) |
| progress.loading | Physical viewport top, full width, 3 CSS px high | CSS px     | One page-lifetime loading strip, independent of DPR and page-frame rotation | [Startup](../src/startup.ts) mounts Game Kit’s `mountTopProgressBar`.            |

Hide the shared loading strip while idle. Startup, Boot, home, walk-loading, offline installation and required updates use the same physical-top strip; there is no Home-yard or Boot secondary gauge. The neighbourhood route-progress meter is separate. Progress state and appearance follow the [style contract](style-guide.md#ui). Actor-following effects and stationary art notices keep their own anchors; do not apply panel-centering rules to them.

## Exceptions and verification

Keep intentional geometry explicit: compact top bars, steering gestures, hold-to-explain controls, illustrated choice cards, edge-to-edge dog cards, full-scene hero titles, scrolling pages and the measured result/badge group. These exceptions do not authorize shrinking text or targets; only the debuff bars, the effect wells and an end-screen strip of more than 14 badges keep press areas under 48px. Their detailed contracts remain in [Controls](controls.md#scope-and-exceptions).

Loading recovery uses a fixed CSS panel and typography with the ordinary logical action fit, under the [recovery exception](controls.md#scope-and-exceptions). Keep that role separate from the ordinary modal tables.

Before changing a layout, identify its coordinate space, page bounds, present groups, visible-ink extents, target rectangles and protected areas. Check smallest safe width, wrapped content, close-hit clearance, scrollbar reservation, visible state cues and empty groups. Compare neutral and selected card edges without counting badges as grid padding. Verify overlay ordering and unchanged dismissal behaviour.

Read the owning source and committed export together. A changed layout needs matching exports and focused checks; a documentation-only correction needs formatting and Markdown lint. Use a bounded visual check only for a concrete unresolved visual question.
