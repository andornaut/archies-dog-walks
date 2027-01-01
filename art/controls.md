# Controls

The normal-form specification for controls across the application: the Phaser game, homepage and crash screen. [Gameplay design](../docs/design/gameplay/design.md) is canonical for gameplay semantics and player wording. The [style guide](style-guide.md) owns the wider art direction, and the [inventory](inventory.md) owns exported asset sizes and tags.

## Scope and exceptions

All surfaces share button roles, palette, borders, raised and pressed feedback, readable disabled states and visible keyboard focus. The Phaser game uses canvas and native DOM controls. Settings mounts in the native DOM, and the homepage uses a responsive DOM layout. Selection controls, switches and sliders preserve their content and semantics instead of becoming ordinary action buttons.

| Control                       | Reason for exception                                            | Rules                                                                                                                                                                                                                          |
| ----------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Choice cards                  | Tall illustrated choices carry art, prices and consequences     | Preserve card geometry, readable text and selection feedback; tap release chooses, a hold enlarges, and outside taps never choose                                                                                              |
| Debuff bars                   | A hold explains the debuff; a bar has no tap action             | Exempt from the 48px size rule: each native debuff bar keeps its 360×24 hold target under the walk bar                                                                                                                         |
| Hold to explain               | A still hold requests details rather than activation            | Keep hold and tap-release distinct; pause the walk for its detail card and consume the dismissing tap                                                                                                                          |
| Effect wells                  | Six effects must fit beside the cash well and two buttons       | Exempt from the 48px size rule: tap to explain keeps each 26×26 HUD well's press, its column of the bar, rows 0–39                                                                                                             |
| Home and walk top bars        | Buttons and cash/effect wells share a 360px-wide, 40px-tall bar | 20×20 navy faces 24px apart, each with a 48×48 press centred on it on rows 0–47, hanging 8 rows under the bar; overlaps go to the nearest centre; a visible debuff bar wins rows 40–47; 16×16 glyphs, 2px press; no second row |
| Joystick                      | Not applicable: this game uses lane gestures and keys           | No joystick asset, state or input contract is defined                                                                                                                                                                          |
| Lane steering                 | Road input is a movement gesture, not a button                  | Immediate road taps, release-classified doghouse-row taps, lane drags and the lane keys steer; top-bar taps never steer                                                                                                        |
| Loading recovery              | Game resources may be unavailable                               | Use the [resource-independent recovery role](#asset-and-code-contract): fixed CSS panel/text with a caller-fitted, content-width Retry action                                                                                  |
| Pet shop                      | The building and its board form one bespoke control             | The building's visible part, above the divider strip (rows 54–137), is the press area, with its green board and press feedback; never a compact button                                                                         |
| Scrolling pages               | Shop, Logbook and Cheats lists use a bounded viewport           | Keep their page/list geometry and scrolling; ordinary panels opened inside them use the modal contract                                                                                                                         |
| Settings switches and sliders | A small indicator is activated through its whole labelled row   | Keep the row hit area, labels, keyboard behaviour and non-colour state cues                                                                                                                                                    |

## Design tokens

Canvas dimensions are base game pixels; the game renders at 360×560 with pixel scaling. DOM dimensions are CSS pixels, with responsive widths. Names below identify specification tokens, not code constants.

| Name                  | Value             | Unit | Purpose                   |
| --------------------- | ----------------- | ---- | ------------------------- |
| action.primary.fill   | green `#63c74d`   | RGB  | Primary face              |
| action.primary.text   | ink `#181425`     | RGB  | Primary label             |
| action.secondary.fill | cream `#ead4aa`   | RGB  | Secondary face            |
| action.secondary.text | plum `#3e2731`    | RGB  | Secondary label           |
| disabled.fill         | ngrey `#a4a4a4`   | RGB  | Disabled text-button face |
| disabled.text         | ndslate `#4a4a4a` | RGB  | Disabled label            |
| icon.surface          | navy `#262b44`    | RGB  | Icon face                 |
| selected.border       | ink `#181425`     | RGB  | Picked-item frame         |
| selected.fill         | yellow `#fee761`  | RGB  | Start picked-item face    |

Palette names and ramps come from [`shared/palette.json`](../shared/palette.json) and [`src/ui/palette.ts`](../src/ui/palette.ts). Screen button geometry is centralized by [`buttonGeometry.ts`](../src/ui/buttonGeometry.ts); modal spacing uses `MODAL` in [`modalGeometry.ts`](../src/ui/modalGeometry.ts). Caller layouts remain in [`screenLayout.ts`](../src/layout/screenLayout.ts), [`homeLayout.ts`](../src/home/homeLayout.ts), [`endLayout.ts`](../src/home/endLayout.ts) and [`closeControl.ts`](../src/ui/closeControl.ts). Verify the affected caller when changing a shared token.

## Sizing and spacing

| Name                  | Value                   | Unit    | Purpose                                              |
| --------------------- | ----------------------- | ------- | ---------------------------------------------------- |
| button.gap            | 16                      | px      | Side-by-side standard buttons                        |
| button.gap.small      | 24                      | px      | Small buttons, in any direction                      |
| button.gap.stack      | 8                       | px      | Stacked standard buttons and list rows               |
| compact.height        | 48                      | px      | Text-button target height                            |
| compact.width         | 128                     | px      | Non-modal compact text button                        |
| dom.hit               | 48×48                   | CSS px  | Minimum native button/link target                    |
| end.button.y          | 508                     | px      | Back to title top; preserves the badge panel         |
| icon.face             | 20×20                   | px      | Navy chrome face                                     |
| icon.glyph            | 16×16                   | px      | Chrome glyph                                         |
| icon.hit              | 48×48                   | px      | Non-bar icon target                                  |
| label.help.gap        | 10                      | px      | Label/help ink gap; Settings rows use 8              |
| menu.text.scale       | 2                       | scale   | Shared TEXT_SCALE menu-label role                    |
| modal.button.height   | 48                      | px      | Modal text-button height                             |
| modal.button.width    | max(48, ceil(ink + 32)) | px      | Intrinsic width, including rendered key/icon content |
| modal.close.clearance | 8                       | px      | Gap after the full close hit                         |
| modal.close.face      | 20×20                   | px      | Existing navy close face                             |
| modal.close.hit       | 48×48                   | px      | Close target, inside panel top/right                 |
| modal.close.inset     | 6                       | px      | Visible face inset from panel top/right              |
| modal.gap.groups      | 8                       | px      | Gap between present header/body/action groups        |
| modal.gap.rows        | 4                       | px      | Gap between text rows                                |
| modal.margin          | 16                      | px      | Panel clearance inside the usable overlay region     |
| modal.padding         | 16                      | px      | Content padding; close control uses its own inset    |
| modal.width.large     | 328                     | px      | Large family, clamped to the safe available width    |
| modal.width.medium    | 264                     | px      | Medium family, clamped to the safe available width   |
| press.min             | 48                      | px      | Least side of a press area                           |
| press.offset          | 2                       | px      | Face, glyph and label depression                     |
| start.button          | 32,508,296,48           | x,y,w,h | Inset Start walk                                     |
| tab.face.height       | 28                      | px      | Shop and Logbook tab face; a small button            |
| topbar.face.gap       | 24                      | px      | Small-button gap; faces at x = 282/326, y = 8        |
| topbar.home.hit       | 48×48                   | px      | Centred on its face, rows 0–47                       |
| topbar.home.well      | 97                      | px      | Start-screen bank well width                         |
| topbar.walk.hit       | 48×48                   | px      | Centred on its face, rows 0–47                       |
| wide.height           | 48                      | px      | Wide text-button height                              |
| wide.width            | 296                     | px      | Non-modal wide text button                           |

Use the wide token for a screen's main text action and the compact token for secondary or paired text actions outside content-sized modals. Content-sized modal buttons, the Help pager's buttons and the pages' Back (`page.back` in the [layout guide](layout.md#page-boundsalignment)) instead use the intrinsic-width contract below. Every button group follows the button gaps below. DOM controls keep responsive widths and a minimum 48px target while sharing the role colours, border/lip and 2px depression. Preserve the same text size; grow the available room, wrap where the role allows, or change wording in the text data when necessary.

**Button gaps.** Gaps are measured between neighbouring faces, in game pixels. They come from game-kit's `ui/spacing` through `BUTTON_SIZE` in [`layout.ts`](../src/data/layout.ts), so every game spaces its buttons alike. Wide, compact (128×48) and content-sized modal buttons are standard; a smaller face is a small button.

| Arrangement            | Gap | Token                  | Applies to                                                                            |
| ---------------------- | --- | ---------------------- | ------------------------------------------------------------------------------------- |
| Side by side, standard | 16  | `BUTTON_SIZE.gap`      | Pairs, modal action rows and the Cheats columns                                       |
| Small, any direction   | 24  | `BUTTON_SIZE.smallGap` | Top-bar faces, Shop and Logbook tabs                                                  |
| Stacked, standard      | 8   | `BUTTON_SIZE.stackGap` | Full-width list rows (badge wall, Pet shop, settings), stacked buttons and tile grids |

- **Logbook rows:** the earned band stays inside its row's bounds.
- **Settings rows:** list rows on the [Settings page](layout.md#settings-and-cheats-pages), with its separator band between visible field groups. Fit all five rows on the page without scrolling. Keep the 48-logical-pixel row target minimum and Game Kit's 24 CSS px target floor on each axis. Keep the title, 2× body-font version label, Game Kit's Graphics diagnostics and footer fixed.
- **Copy diagnostics:** an underlined action with a 48px-high target and no button face. It keeps the browser's underline. Keyboard focus shows the focus ring around its text and underline, 1 logical pixel clear of their ink, and a press leaves it unchanged. If clipboard access fails, focus and select the manual copy text.
- **Shop and Logbook tabs:** 28px-tall faces, so small buttons: 24px apart, each face narrowed so the row keeps its span.
- **Start-screen top bar:** Sound, Menu and supported Exit have 20×20 faces at x = 238/282/326, y = 8, 24px apart (the small-button gap), centred down the plum (rows 0–36) with no backing. Each 48×48 press is centred on its face on rows 0–47, at x = 224/268/312; neighbouring presses overlap by 4px, and the overlap goes to the nearest centre. Exit follows the existing capability guard and leaving action. With Exit hidden, Sound and Menu keep faces at x = 282/326 and presses at x = 268/312.
- **Start-screen bank well:** fixed at `(5,4,97,29)`, centred down the plum with an 84px ink budget at 3× scale. Centre the current dollar-sign/amount visible-ink union horizontally and vertically in the well at full size; its maximum-width reservation is a fit limit, not the alignment box. Use the [short form](../docs/design/gameplay/design.md#home-screen-and-progression) when the full amount does not fit. Project native faces, glyphs and wells through the same layout coordinates.
- **Tile grids:** the Walker, Dogs and Pocket picker grids use the stacked gap, 8, on both axes, measured outline to outline between resting faces. At the side-by-side 16 none of the three fits the 346px inside its section's rim. See [Start-screen placement](layout.md#groupscolumns) for the grids and press cells.
- **Start picker pictures and labels:** centre native picture ink in the tile-local regions below, from [`startPickerArt.ts`](../src/home/startPickerArt.ts) and [`home.ts`](../src/data/layout/home.ts), using the union of neutral and happy portrait frames so expressions do not move the face. Preserve native portrait, perk and item sizes; no separate dark picture backing is drawn.

  | Tile   | Face   | Picture regions                                      | Name and price                                                                                                                                                        |
  | ------ | ------ | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | Dog    | 105×42 | Portrait `(3,3,34,36)`                               | Name region `(39,1,63,40)`. Centre an owned name by ink; left-align a locked name and its price at x = 39, with 4px from the name's visible bottom to the price plate |
  | Gear   | 58×50  | Owned icon `(3,1,52,48)`; unowned icon `(3,1,52,30)` | No name; an unowned item has the price strip `(1,31,56,18)`                                                                                                           |
  | Walker | 77×50  | Portrait `(3,1,34,31)`; perk `(41,1,34,31)`          | Name strip `(1,32,75,17)`, its Body 2× label centred inside `(3,33,71,16)` below the 1px rule. A settled picked Walker keeps an amber strip                           |

Exemptions, each a group that cannot take its token at 360px without shrinking or dropping content:

- **Choice cards:** 6px apart; three 112px cards at 16px apart need 368px on the 360px screen.
- **Dog cards:** 120×70, edge to edge in the card row; three cards already fill the 360px row. See [walk HUD geometry](layout.md#hudoverlays) for the owner name and portrait.
- **End-screen badge strip:** badges 16px apart in 48px-wide press columns; seven 32px badges at 24px apart need 368px.
- **End-screen badge strip to Back to title:** 3px from the strip panel; 24px would cost the measured badge band 21 rows above Start walk's place.
- **Pocket tiles to Start walk:** 11px across the section frame; 8px would put Start walk over the Pocket section's bottom edge, or cut the tiles' motion reserve and content padding.
- **Walk effect wells:** six adjacent 26px wells take 156px of the 162px region between the cash well and Sound.
  - **Wells and icons:** native 24×24 HUD effect icons sit at +1,+1 in dedicated 26×26 wells with no horizontal hold inset. Wells start at y = 5 and icons at y = 6. The 16px and 20px card, charm and world icons keep separate roles.
  - **Placement:** for `n` visible wells use width `26n` with no empty reserved wells. Centre one to five wells on screen x = 180; two wells start at x = 154 and x = 180. Centre six wells on x = 183 in the pinned region `[102,264)`; they start at x = 105, 131, 157, 183, 209 and 235. The region stays pinned during a Sound press.
  - **Buttons:** Sound and Pause/Menu have 20×20 faces at x = 282/326, y = 8, 24px apart with no backing, and 48×48 presses centred on them at x = 268/312.
  - **Cash well:** fixed at `(5,4,97,29)` with an 84px ink budget, 6px padding each side and its lip. Preserve 3× full-size cash text and the dollar sign; five-character labels such as `$9.9K` and `$999M` fit without changing the well or control positions.

**Press areas.** Every button face is at least 48px on its shorter side, except the small faces (icon faces and tabs). Every press area is at least 48×48 (`press.min`), the face grown about its centre, apart from the debuff bars and effect wells in the scope table and an end-screen strip of more than 14 badges, whose press columns are narrower than 48px. In a stack the effective press area is the face plus half of each gap.

Where neighbouring press areas overlap, the press goes to the control whose drawn centre is nearest (game-kit's `pressedArea`); check non-overlap only against unrelated controls. These overlaps have a fixed winner:

- **Start-screen top bar:** its presses hang 8 rows under the 40px bar, over the yard. The bar wins rows 40–47 over the walker's bubble, and the Pet shop and its slot sign start below them.
- **Slot sign:** its press wins over the Pet shop's.
- **Walk bar:** its presses take rows 0–47. While a debuff bar shows, the debuff bar wins rows 40–47; with none showing, the full 48 rows press the button.

**Canvas modal sizing.** Measure present header, body, actions, icons and illustrations at their full font roles. Select the client family through [`modalFamilyWidth`](../src/ui/modal/layout.ts) and `MODAL_WIDTHS` in [`layout.ts`](../src/data/layout.ts), clamped to the safe available width. Keep 16px outer margins and body padding.

| Family | Width | Body room | Serves                                                                                                                                                                |
| ------ | ----- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Large  | 328px | 296px     | Rich portrait/owner details, ordinary installation cards and the new-badges celebration panel                                                                         |
| Medium | 264px | 232px     | Pause/Menu, brief confirmations, optional Update and Purchase, and the new-walker bubble and neighbourhood earnings plate, both centred with height following content |

Short gear/icon details use Medium only when the actual full-size wrapped body, heading and complete footer fit; otherwise [`detailCardView`](../src/home/details/detailCardView.ts) selects Large. Derive label wrapping and supported action layouts from the selected body room. Heights remain content-driven; keep complete labels and never shrink fonts. The frameless pages (Shop, Logbook, Help, Settings and Cheats) and illustrated choice cards retain their named geometry.

**Modal placement.** Every ordinary modal follows the one [placement rule](layout.md#modals): target the full viewport's midpoint, clamp to the caller's protected area, and avoid actors horizontally only. Full-scene celebrations and results, the frameless pages and illustrated choice cards keep their own placement; celebration panels take their width family.

**Notice priority.** Gameplay notices stay beneath all overlay scenes and scrims. The message strip is in `HudScene` at `HUD_DEPTH.message`, below the walk bar and dog cards, not in the active pause, settings or card scene, and keeps its paused age and enlarged-card hiding.

Use `modal.gap.rows` between text rows and `modal.gap.groups` between present header/body/action groups. Omit missing groups and their gaps. Use `button.gap` between neighbouring actions and `button.gap.stack` between rows. For ordinary modal actions, measure each full-size label at `max(48, ceil(ink + 32))` and use a 48px target height. Side-by-side actions keep their own intrinsic widths. An explicit vertical stack uses the widest intrinsic width throughout. Support wrapped rows where the caller defines them, with Cheats using its [own grid and text-fit contract](layout.md#settings-and-cheats-pages).

**Action footers.** Two actions sit in one row when both full-size labels fit the body room at `button.gap` (16px); otherwise they stack at `button.gap.stack` (8px) with the primary last. In a row the two actions centre as one group, 16px apart, with the secondary on the left and the primary on the right. Question panels, the update notice, the detail card and every other decision dialog follow this rule. A sole visible action is centred; hidden actions do not count. Preserve action roles, callbacks and keyboard choices.

**Modal footer actions.** Follow the shared [product consistency policy](https://github.com/andornaut/games-workspace/blob/main/docs/design/game-policies.md#product-consistency).

- **Dismissal row:** dismissible panels without semantic choice actions expose their existing close or resume callback in a bottom dismissal row. [`dismissFooter`](../src/ui/modal/dismissFooter.ts) reserves an 8px gap (`MODAL.gap`) and 48px target, the detail card's footer included, centres the full-size label and leaves 16px below it.
- **Decision actions:** when each decision action dismisses the modal, keep the existing Cancel, Close or Back as the sole dismissal button in the action area, labelled for its purpose and destination.
- **X:** place X separately at the top right of each modal with a valid cancellation. It is a cancellation control and may never accept a decision or advance a story choice.
- **Cancellation:** route X and permitted Escape and backdrop input through the same one-layer cancellation exactly once. Restore focus to the invoking control when available or to a logical control in the restored view. Preserve existing confirmation guards, callbacks and keyboard defaults.
- **No valid cancellation:** record the current actions and dismissal behaviour for an explicit user decision. Keep mandatory choices nondismissible until a cancellation path is approved.
- **Gestures:** corner X, footer dismissal and body-reading scroll do not trigger page-action swipes; page-action gestures are opt-in in [`questionPanel.ts`](../src/hud/dom/questionPanel.ts).

**Pause and Menu.** Follow the shared [Pause and Menu navigation policy](https://github.com/andornaut/games-workspace/blob/main/docs/design/game-policies.md#pause-and-menu-navigation). [`navigationMenuWidth`](../src/ui/navigationMenu.ts) selects Medium at 264px and checks the complete full-size action labels within it. Pause's note plate is 232px wide, with 224px text room after its 4px padding on each side; [`questionPanelView`](../src/hud/questionPanelView.ts) wraps the note and includes its measured height. Keep 8px between stacked actions and 16px between final content and the panel border. [`MODAL.titleTop`](../src/ui/modalGeometry.ts) and [`cardTitleRow`](../src/ui/modal/titleRow.ts) keep the existing actual-ink title spacing.

**Shop and Logbook pages.** Both are frameless pages under the live top bar, through `SHOP_LAYOUT` in [`shopLayout.ts`](../src/home/shopLayout.ts).

- **Page:** `(0,40,360,520)` is one flat cream fill (`PALETTE.cream`) to the screen's edges, with no panel, nine-slice frame, border, margin or close control, so neither reads as a modal. The top bar keeps its cash well, Sound and Menu, painted and live. Content takes an 8px side inset, as Help's does.
- **Heading:** the 3× heading is centred across the screen with its capitals' ink at y = 64–79, 24 rows under the bar.
- **Tabs:** they span x = 8–352. Their 48px-high hits begin at y = 95, below the top bar's presses, and their 28px faces at y = 105 in every state. Derive faces and hits with `shopTabRects`/`shopTabFace`, retaining 24px face gaps.
- **List:** the viewport starts at y = 144, is 348px high and ends at y = 492, 8px above Back. It masks from x = 0 to x = 342, 2px short of the scrollbar's track at x = 344–351, whether or not the list scrolls. One row rectangle drives painting, hit, focus and scrolling.
- **Rows:** rows, notes and values end at x = 338 whether or not the list scrolls ([scrollbar room](layout.md#page-boundsalignment)), and section headings start their ink at x = 8. Rows follow the [page-row rules](layout.md#page-rows). Shop names/descriptions retain 2× text, wrap within the actual row room and grow row height.
- **Back:** the sole action, primary and content-sized, centred, 12px above the screen's foot, at Help's footer place. Keep list masks and scroll content clear of it.
- **Messages:** backed multiline messages centre their complete visible-ink block within the painted backing through [`placeBackedText`](../src/ui/dom/pixelLine.ts), under the [backed-label rule](layout.md#backed-labels).

**Settings and Cheats pages.** Both are frameless pages on Game Kit's page frame under the live top bar; their geometry is in the [layout guide](layout.md#settings-and-cheats-pages). Neither has a card, border, X or Close footer: the page Back, the sole green primary, is the only visible way out. The page Back, Escape and system Back return one layer, to the invoking Menu or Pause, never directly to home or the walk, and restore focus to that menu's Settings or Cheats entry. Settings opened standalone uses the same page. The Cheats body scrolls independently of its footer. Settings fits its complete form on the page. The Reset save? confirmation is an ordinary modal over the Cheats page. Reset save is its row's sole action, sized to its label and centred in its row. In forced colours, separators draw in CanvasText.

**Leaving a page.** Pages leave only by the page Back, Escape or system Back. No frameless page (Pet shop, Logbook, Help, Settings or Cheats) closes on an outside tap, whether on the top bar's empty area, the walk bar or beside the game: a page sits on the same level as the top bar, which stays undimmed and live over it. Outside-tap dismissal belongs only to modals that sit above the screen, such as Menu, Pause, Reset save? and the install steps.

**Help page.** [`HELP_LAYOUT`](../src/help/helpLayout.ts) is a frameless page under the live top bar; its geometry is in the [layout guide](layout.md#help-page). The opaque Help page hides the [native roots it covers](../src/hud/dom/helpUnderlay.ts) and keeps its own top bar live. Help turns its pages with the Game Kit pager: Previous, the page dots and Next in one row, with Back below. Previous and Next are standard secondary buttons and Back is the sole green primary. The dots are decorative: they take no focus or presses and are hidden from assistive technology, while the kit's visually hidden page count is announced. On page 1 Previous is unavailable and refuses with the [refusal cue](#refusal). Keep the existing final-page completion label and its advance/close callback. Previous, Next, swipes and the paging keys turn pages; Back presses and text-reading scroll do not.

**Top-right modal close.** Ordinary modals, including update notices, place the 20×20 close face at `(x + w - 26, y + 6)` inside panel `(x,y,w,h)`. The 48×48 hit sits wholly inside the panel at `(x + w - 48, y)`. Keep the entire hit rectangle clear of title ink and interactive content. Bespoke full-screen pages and top bars keep their own close geometry.

**Modal titles.** Centre the title across the whole panel at the dedicated `MODAL_TITLE_SCALE = 3`.

- **Height:** measure actual glyph ink with [`titleRole.ts`](../src/ui/modal/titleRole.ts), including punctuation. Leave 24px above the first visible ink and 24px below the last visible ink before body or action content. A 15px capital title yields a 63px header; Quit?'s 18px ink yields 66px.
- **Width:** with a close control, reserve 56px on both sides (48px hit plus 8px gap), so intrinsic title width is the full-size title ink plus 112px; without one, reserve 16px on both sides. In the selected Medium/Large family width, clamped to the safe available width, the title rooms beside a close control are 152px/216px respectively.
- **Wrapping:** word-wrap titles exceeding that room; measure every resulting line at the 36px line pitch and grow the header, body start and panel height.
- **Absent parts:** omit absent title or close content and its associated gap.

**Modal coverage.** The full-size scrim and tap guard are separate from the content-sized visible panel. Modal coverage uniformly darkens original pixels with `brightness(0.28)` on each covered native root, equivalent to one neutral-black canvas layer at alpha 0.72. Apply it once per covered root or world region, including nested modals. Do not palette-remap modal content or compound the dim.

Keep all background game content painted and laid out, including Sound/Pause/Menu, cash, effect wells, doghouse cards and chrome, but uniformly dimmed and inactive; do not hide it. Only the top modal is interactive and undimmed. Preserve existing background cancellation and Back where the modal is closeable, plus mandatory-choice guards. The Shop, Logbook, Settings and Cheats pages leave the top bar painted, undimmed and live; a card or confirmation opened over any of them dims the whole screen once, top bar included.

**Other modal surfaces.** Native DOM modals follow the same sizing principles in CSS pixels, keeping native semantics and responsive wrapping. Illustrated choice controls keep their bespoke geometry: three 112px cards with two 6px gaps occupy 348px, so adding 16px outer padding would require 380px on a 360px canvas. Never shrink or rearrange them. Bounded scrolling pages keep their viewport/list geometry; ordinary confirmations and detail panels opened inside them follow this modal contract.

Start walk has 32px side margins, 2px above and 4px below. The contiguous picker sections and Start walk form one group, directly under the divider strip above and with 4px below. Back to title keeps `end.button.y` and its bob. Icon artwork stays centred in its target. The visible icon face and the hit target are separate rectangles.

The start-screen section outline is one plum pixel. `ui-section`'s nine-slice caps are left/right 3px, top 24px and bottom 3px. Section backing fills to a 1px inset, with solid backing and distinct neutral headings:

| Section | Backing                    | Neutral heading              | Neutral title | Neutral note |
| ------- | -------------------------- | ---------------------------- | ------------- | ------------ |
| Dogs    | pickerDogsBody `#51497c`   | pickerDogsHeader `#7166aa`   | white         | white        |
| Pocket  | pickerPocketBody `#743d58` | pickerPocketHeader `#9f567a` | white         | white        |
| Walker  | pickerWalkerBody `#0a5977` | pickerWalkerHeader `#127ca3` | white         | white        |

A section with an actual selection uses an amber header (`#feae34`) with ink title/note and `pickerSelectedBody` (`#bb7f23`) for its backing. Derive that body as `encode_sRGB(0.5 × decode_sRGB(amber))`, with nearest-byte rounding. Unselected sections keep their matching neutral header/body pairs. An empty optional Pocket stays neutral pink; selecting gear gives it the amber pair. Neutral headings share OKLCH lightness 0.55 and chroma 0.105 before nearest-byte sRGB rounding, at hues 230° (Walker), 290° (Dogs) and 350° (Pocket). Each body halves its encoded header's linear RGB before re-encoding and byte rounding. Titles and notes keep their full 2× role: white contrast is 4.73:1 on Walker, 5.02:1 on Dogs and 5.14:1 on Pocket. Dogs show their count even while empty. The empty Pocket shows its empty note, and is optional; Start walk requires a walker and at least one dog. Individual item cards keep their detailed borders and checkmarks. Ground outside them stays clean, without fabric, stitching or extra selected-dog lines.

**Section header bands.** Each section's 22-row band holds its title at the left and its note at the right, both `font-title` at 2×. The title's ink starts 8 columns in from the band's fill and the note's ink, the Dogs pack bonus and heart included, ends 8 columns in from its right, the same in all three bands. The title and note form one backed block, centred down the band under the [backed-label rule](layout.md#backed-labels): 6 rows above and 6 below their 10-row capitals with the current strings. The bonus heart is placed from that block.

**Section-content padding.** `HOME_LAYOUT.sectionContentPadding = 4` in [`homeLayout.ts`](../src/home/homeLayout.ts) is a minimum measured from actual card edges in neutral and complete states. Centre the card grids at x = 180 with whole-pixel rounding, a half pixel rounding right. The section fill is x = 7–353:

| Section | Card span  | Left/right card-edge gaps |
| ------- | ---------- | ------------------------- |
| Dogs    | x = 15–346 | 8/7px                     |
| Pocket  | x = 19–341 | 12/12px                   |
| Walker  | x = 14–346 | 7/7px                     |

Checkmark and lock-badge overhang keep the separate `HOME_LAYOUT.sectionBadgeGutter = 1` non-touch gutter; do not add badge overhang to the grid origin or reserve asymmetric left padding. Preserve card, font and hit sizes. The tiles' presses are the cells in the tile grids above, at least 48px tall.

**Section placement.** `HOME_LAYOUT.heroSectionGap = 0` puts the Walker section on row 141, directly under the divider strip on rows 138–140. Sections are 348px wide at x = 6, with no gap: Walker y = 141, height 91; Dogs y = 232, height 183; Pocket y = 415, height 91. Start walk is `(32,508,296,48)`. The one page-lifetime [loading strip](layout.md#hudoverlays) is independent of game fit, and the yard draws no gauge of its own.

**Results and earned badges.** Finished-walk, out-of-dogs and early-return summaries share a preferred panel top of `y = 126`. This result-page placement is separate from ordinary modal and full-scene celebration geometry.

- **Summary:** bound the measured panel height to the space above the badge strip and `y = 505`; place the summary and new-best ribbon together. The breakdown's lines are 17px apart.
- **Owner rows:** full Body 2× owner names wrap only at spaces within a 42px column centred on x = 307; a word wider than 42px ends its ink at the well's right edge (x = 323) and drops 2 rows below the bubble. Derive each row's height from its complete name ink and bubble. When owner content exceeds its allocated viewport, only those rows scroll, with each face, bubble, tail, name and quote moving together. The title, earnings, badges and Back to title stay fixed.
- **Badge strip:** centre the whole strip vertically between the actual summary bottom and `y = 505`, keeping the 3px clearance before Back to title at `y = 508`.

Use measured content, retain complete names and quotes and never shrink targets.

## Button roles and states

Role and state are independent. Primary is a role, pressed is a transient state, and selected belongs to selection controls. The code's `normal` button look renders as the secondary cream role.

The table records every standard button's look: the game's DOM skin, the homepage and the crash screen. Standard DOM buttons use the [Game Kit adapter](../src/ui/dom/gameButton.ts) and [Archie skin](../src/ui/dom/gameButton.css). Keep square corners and a persistent 1px ink border. A raised face has a 1px top bevel in its face ramp's highlight (white on cream, tan on navy, yellow `#fee761` on green) and a 4px lower lip. Pressed and disabled faces both sit 2px down inside their 48px box, with no bevel or lip: rows 0 and 1 stay clear, the ink border starts on row 2, the face fills to the bottom ink row and the label moves down 2px. A disabled face does not dip further when pressed. In forced colours, the skin uses system face, text and highlight colours. The [focus and press](#focus-and-press) rules apply to every control.

| Role/state           | Fill   | Label/icon                            | Border, bevel and lip                        | Geometry                                      |
| -------------------- | ------ | ------------------------------------- | -------------------------------------------- | --------------------------------------------- |
| Primary/Normal       | green  | ink                                   | ink outline, yellow bevel, forest lip        | Screen token or intrinsic modal               |
| Secondary/Normal     | cream  | plum                                  | ink outline, white bevel, tan lip            | Screen token or intrinsic modal               |
| Navigation/Normal    | navy   | cream                                 | ink outline, tan bevel, plum lip             | Modal close and other navigation-role buttons |
| Any role/Pressed     | forest | white                                 | ink outline; no bevel or lip; sunk 2px       | Same box; `press.offset`                      |
| Any role/Disabled    | ngrey  | ndslate                               | ink outline; flat, no bevel or lip; sunk 2px | Same box; no further dip                      |
| Top-bar face/Normal  | navy   | cream/tan or the asset's action glyph | tan rim, dslate highlight row, brown lip     | Icon face/glyph/hit tokens                    |
| Top-bar face/Pressed | ink    | Same glyph, +2,+3                     | Same rim; face sinks into lip                | Same target; `press.offset`                   |

The top bar draws its raster face from `ui-icon-button-normal` and `ui-icon-button-pressed`. Canvas button role and state colours, disabled included, are `BUTTON_COLOURS` and `GREYED` in [`selection.ts`](../src/ui/selection.ts), and follow this table. One primary action identifies the main next step. The update notice is modal, so it adds no second green action beside Start walk.

On the homepage, Play and Install stack, each 296×48 with their labels at the same size, 8px apart: the primary Play first and Install below. Play stands alone when Install is hidden. Both use the game's button styles, and their labels centre on their capitals.

## Focus and press

An outline or ring on a control means keyboard focus and nothing else. These rules cover the game, the homepage and the crash screen.

**Focus ring.** A control focused from the keyboard (`:focus-visible`) shows the focus ring: a cyan outline 2 logical pixels thick, drawn directly outside the control's visible edge with no gap, in DOM, canvas and mocks alike. An unavailable control shows the same ring.

- **Contrast exceptions:** a Settings switch row's ring is ink, and the Pet shop board's cyan ring has a 1-pixel ink edge outside it.
- **Movement:** the ring follows the visible edge through a press dip or bob.
- **List rows:** Settings, Cheats, Logbook and Pet shop rows keep the ring outside the row: the row gaps, clearance bands and 8px page inset leave it room, and focusing a row scrolls it until its whole ring is inside the viewport. A scrolling list whose rows take focus, such as Cheats or Settings, has no tab stop or ring of its own.
- **Clipped edges:** where the screen edge would clip the ring, as on an edge-to-edge row, or the control is its own clipping box, as a scrolling region or a dialog focused as its own fallback, draw the ring on the control's outermost 2 pixels instead.
- **Paint order:** the ring draws over the control's content, except on a scrolling region, where it draws under the content. Only a badge that overhangs the control's edge, such as the picked tick or a padlock, draws over the ring.
- **Pointer and touch:** pointer and touch input and a freshly loaded screen show no focus treatment: nothing is focused by default on touch devices, and a tap never leaves a focus ring.

**Press and selection.** Pressed, held, active and selected states never use an outline, border ring or ring-shaped shadow, including through a pseudo-element. Ordinary borders present in every state stay.

- **Cues:** a press shows the press dip or a change of face fill, text or icon colour; a selection shows a change of face fill, text or icon colour. A press's dip only adds to its fill.
- **Unavailable controls:** a disabled control keeps its disabled face and does not dip; a refused press shows the [refusal cue](#refusal).
- **Translucent fill:** cyan at 35%, drawn under the control's art and text, which stay at full opacity.
- **Contrast:** pressed and selected text holds 4.5:1 on its fill, or 3:1 at 2× and larger.

Forced colours draw the focus ring in Highlight and press in Highlight and HighlightText unless the table says otherwise.

| Control                                                                                                               | Focus ring                                                                                                         | Press and selection                                                                                                                                 | Forced colours                                                                        |
| --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Choice card option                                                                                                    | Outside the card edge                                                                                              | Sinks 2px straight down (`BUTTON_SIZE.press`) with no fill or outline; the held enlarged card has no press treatment                                | Highlight ring; the press dip is unchanged                                            |
| Dialog focused as its own fallback                                                                                    | On its outermost 2 pixels                                                                                          | No press state                                                                                                                                      | Highlight ring                                                                        |
| End-screen badge                                                                                                      | Outside the control                                                                                                | Press: cyan at 35% over the cream page across its whole control, under the medal and name                                                           | Highlight ring; Highlight fill, HighlightText text for press                          |
| Logbook row                                                                                                           | Outside the whole row target                                                                                       | Press: cyan at 35% over the cream page, under the row's content; a locked row draws its name and goal line in neutralDarkSlate (5.73:1 on the fill) | Highlight ring; Highlight fill, HighlightText text for press                          |
| Pet shop board (`ui-pet-shop-board`)                                                                                  | Outside the board, while the board is up; the board keeps its `normal` face, and the ring has a 1px ink outer edge | `pressed`: forest face, white letters (7.80:1), sunk 2px; the building stays up                                                                     | CanvasText ring, 2px thick, with a 1px Canvas outer edge; the canvas art is unchanged |
| Pet shop row                                                                                                          | Outside the whole row target                                                                                       | A selectable row's interior fills cyan and its text turns plum (9.07:1)                                                                             | Highlight ring; ButtonText fill, ButtonFace text for press                            |
| Scrolling region with no focusable control of its own, while its content overflows (end-screen owner rows, Help body) | On its outermost 2 pixels, under its content; a region whose content fits takes no tab stop and no ring            | No press state                                                                                                                                      | Highlight ring                                                                        |
| Settings and Cheats rows                                                                                              | Outside the whole row target, its switch or slider included; ink on a Settings switch row                          | An enabled switch row fills cyan with ink text (11.98:1) and stays in place                                                                         | Highlight ring; Highlight fill, HighlightText text for press                          |
| Slot sign (`ui-slot-sign`)                                                                                            | Outside the sign; trim, price colouring and the affordability glint stay                                           | `pressed`: the board fills forest and its words and price turn white (7.80:1), dropping 1px                                                         | Highlight ring; the pressed board and its drop are unchanged                          |
| Speech bubble                                                                                                         | Around the bubble's box; the tail stays outside the ring                                                           | No press state                                                                                                                                      | Highlight ring                                                                        |
| Standard button (Game Kit), Start walk; homepage and crash buttons                                                    | Outside the face, available or unavailable                                                                         | Forest face, white label (7.80:1), sunk 2px                                                                                                         | Highlight ring; Highlight face, HighlightText label for press and select              |
| Start picker tile                                                                                                     | Outside the tile face                                                                                              | A selectable face fills deepAmber with plum text while held; a picked face is yellow                                                                | Highlight ring; Highlight fill, HighlightText text for press                          |
| Top-bar face (Sound, Menu, Pause, Exit) and the crash screen's standalone Sound                                       | Outside the face                                                                                                   | The navy face turns ink (`#181425`) under its dslate highlight row; the glyph moves +2,+1 or +2,+3                                                  | Highlight ring; Highlight face with HighlightText for the game SVG on press           |
| Walk effect well                                                                                                      | No focus state; a hold explains its effect                                                                         | Its interior fills forest (`#265c42`) and dips 2px; the frame edge stays as drawn                                                                   | Unchanged                                                                             |

A newly opened choice card shows no selection cue, and its cues stay static with reduced motion. Its [refusal cue](#refusal) fills the label band dark red under white and outranks every state.

On the crash screen, the details summary row has no button face and shows the focus ring outside the control.

## Labels and icons

Use `font-title` at `ACTION_LABEL_SCALE = 2.25` for ordinary in-game action labels, with live layout projection. Start walk uses 3× and compact tabs keep 2×. Use `font-title` at each role's scale for modal and section headings and numbers, and `font-body` for body/help text. Display headings use the distinct roles in the typography table. Ink heights include outline and shadow where present; capital ink measures the letters themselves. [`textFit.ts`](../src/ui/textFit.ts) fixes role scales: never shrink a label to fit. DOM controls keep their own readable fonts and native labels. Keep the label/help ink gap, place an action label on its face by the [backed-label rule](layout.md#backed-labels), and move the label with the pressed face. A 16px icon beside a label follows the [icon rules](layout.md#icons-beside-labels).

The authoritative [typography table](style-guide.md#typography) defines every canvas font role, weight, logical size, visible ink and line height, including the distinct full-scene, compact metadata and baked-ribbon exceptions. Keep those sizes when applying the geometry below.

The hero title's glyph body stays centred at x = 180 ([display centring](style-guide.md#typography)), within 328px of measured ink width, and wraps at word boundaries at its fixed 3× scale. Reserve the two-line block from ink y = 44 to 136, with line tops at 44 and 94 and 8px of clear ink gap. The 1× subtitle starts at ink y = 146, 10px below the title block. Centre measured ink rather than font advance padding. Other title roles keep their listed sizes and layouts; a three-line hero title requires more vertical room rather than smaller text.

All player-facing strings, including names, labels, prices, goals, unavailable reasons and explanations, come from the text data in [`src/data/`](../src/data/). Follow the rulebook's [Voice](../docs/design/gameplay/design.md#voice): Canadian spelling and one consistent name and label per thing. Reword the data consistently or grow the box; never shrink text or use a local shortened alias.

The native game [top bar](../src/ui/dom/topSectionControl.ts) (Sound, Menu, Pause and Exit) and [modal close button](../src/hud/dom/questionPanel.ts) use Game Kit's 16×16 SVG glyphs. Top-bar controls use authored faces, with the glyph at +2,+1 at rest and +2,+3 while pressed. Modal X centres its glyph in the persistent 20×20 face, including while pressed. The SVG uses `currentColor`:

| State    | Glyph            | Forced colours, top bar: glyph on face |
| -------- | ---------------- | -------------------------------------- |
| Rest     | cream            | ButtonText on ButtonFace               |
| Pressed  | cream            | HighlightText on Highlight             |
| Disabled | neutralDarkSlate | GrayText on ButtonFace                 |
| Refusal  | white            | ButtonFace on ButtonText               |

The crash screen's standalone Sound uses the authored normal and pressed faces, the same glyph offsets and both raster `icon-sound` states. On both surfaces, Sound shows its state with its icon and exposes the toggle state to assistive technology. The raster Sound glyphs' 1px ink (`#181425`) keyline provides at least 3:1 contrast on forced colours' white ButtonFace.

Content icons keep their outlined pixel art. A gear item keeps its colours at every exported size.

Outside Start, disabled pictures use the neutral-grey copy and nslate art box. An affordable, unowned item keeps its full-colour picture on nlgrey, with a bill and buy plate. A short item uses a padlock and short-price plate; a goal-locked walker uses the goal plate. Labels, badges and plate shapes supplement colour. A selected picture uses a cyan box; unselected owned pictures use tan. Start uses a flat continuous face instead: unavailable portraits remain grey, while affordable unowned items keep full-colour art, a bill and their green price.

Unavailable controls keep their readable price, goal or reason and their feedback. A full pack reports that it is full; a goal-locked walker shakes and explains its goal; an unowned item keeps its shop action; an incomplete Start walk keeps its missing-choice feedback. A grey face does not erase these distinctions or make every unavailable tile inert.

## Refusal

These attempts are refused: disabled Help Previous, Start walk or a home pick that is not available, an unavailable card choice, Cheats Reset save while nothing is saved, and a muted volume slider. The control keeps its disabled chrome and its price, goal or reason. Refusal does not activate the unavailable action or change its value, its explanation, the keyboard/default choices or the tap guards. Grey actionable shop rows keep their shop/detail actions. Native developer DOM controls keep their native disabled semantics and are outside this cue.

Every refusal uses one cue, `REFUSE` in [`refuse.ts`](../src/ui/refuse.ts), on every surface (panel buttons, Cheats, Settings rows, choice cards, Start picker tiles, Start walk, Shop rows and the Help pager), played by [`refusal.ts`](../src/ui/dom/refusal.ts) on DOM controls and on each scene's clock by [`refuse.ts`](../src/ui/refuse.ts) elsewhere:

- **Motion:** the step shake, 320ms in all. The control moves right only, in whole art pixels, through offsets 0, 1, 2, 3, 2, 1, 0 in each 80ms, four times. It never moves left of its place.
- **Colour:** during the red phases, 0–80ms and 160–240ms (red from the tap), the face fills darkRed with a white label (7.34:1). A faced control shows this on its face, over any press or selection fill and inside any focus ring (on a Start picker tile, its whole face; on a Settings row, the whole row, with its row icon drawn as a white silhouette); the label never turns red on its own.
- **Reduced motion:** no shake; the darkRed face with its white label holds for 0–320ms, then the control's prior look returns.
- **Forced colours:** the red phases fill the face (a choice card's band included) with ButtonText and draw its label and icon in ButtonFace, the inverse of the resting face, so a refusal stays distinct from the Highlight cue. Start picker tiles and Pet shop rows fill their refusal with Highlight and draw the label, name and price in HighlightText.

The [style guide](style-guide.md#ui) gives the colours.

## Selection controls

Checkbox-like and radio-like describe picker selection semantics. Native DOM controls expose their role and state, including the Settings switch and slider rows.

| Control                                    | Value semantics                                                                             | States                                                                              | Drawn size                         | Label and placement                                        | Press area                              | Keyboard                                                             |
| ------------------------------------------ | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ---------------------------------- | ---------------------------------------------------------- | --------------------------------------- | -------------------------------------------------------------------- |
| Dog tile, checkbox-like                    | Multiple owned dogs up to pack capacity; tap a picked dog to remove it; one-slot packs swap | Normal, selected, disabled; bill/lock/goal availability is separate; no mixed state | Persistent-edge face and portrait  | Dog name; price where unowned                              | Picker press cell                       | Arrows move focus; Enter/Space activates                             |
| Pocket tile, optional exclusive selection  | Zero or one owned item; selecting another replaces it; selecting it again clears it         | Normal, selected, disabled; no mixed state                                          | Persistent-edge face and gear icon | Section note names the chosen item or shows the empty note | Picker press cell                       | Arrows move focus; Enter/Space activates                             |
| Walker tile, clearable exclusive selection | Zero or one owned walker; a second activation clears it; empty prevents starting            | Normal, selected, disabled/goal-locked                                              | Portrait/perk tile                 | Walker name and locked goal                                | Picker press cell                       | Arrows move focus; Enter/Space activates; arrows alone do not select |
| Settings switch                            | Sound, Reduced Motion and FPS Counter change and save immediately                           | On/off with knob side plus tick/cross; no mixed or generic disabled switch tag      | 32×16 `ui-switch`                  | Title and any note at left, switch and state at right      | Whole measured settings row, 330px wide | Up/Down focuses row; Enter/Space toggles                             |

Walkers, dogs and Pocket items share the same pick toggle: activating a picked item again clears it. The Pocket is optional; a walker and at least one dog are required to start. Keep picked, available, for-sale, goal-locked and pack-full states plainly distinct through the picture, readable label/plate, badge and feedback.

**Settings rows.** Place FPS Counter after Reduced Motion and align its label with the other row titles on the left. The [switch-row layouts](layout.md#switch-rows) keep the state word (On or Off, Shown or Hidden) beneath the switch. Both pages align the switch face and the state word's visible ink independently to the same right edge. The whole row remains the target. The switch's `on` tag means the setting is enabled, including sound when unmuted. A row's leading icon is one frame with no state: the switch and its state word show a switch row's state, and a muted slider's disabled track and knob show the volume's. Volume controls are sliders, not switches: drag the row, or use Left/Right, Home and End while focused; muted sliders are disabled.

**Settings footer and FPS readout.** When offered, Install is the secondary footer action. Its icon and label form [one ink group](layout.md#icons-beside-labels). Tab order reaches Copy, Install when offered, then Back. Game Kit places the FPS readout at the window's bottom right, 8 px from the bottom and right safe-area edges; it follows the window, not a turned game frame, and may sit outside the game area over the letterbox.

Native Start picker tiles and Pet shop rows keep a persistent one-art-pixel edge. An accepted pick or clear applies its steady state on pointer release or keyboard activation. Start’s continuous face is cream at rest, deepAmber while held and yellow when settled and picked; keyboard focus adds the focus ring outside the face. Its green check persists through focus and press; a plus marker stands in when check art is unavailable. Locked resting faces stay neutral grey with their grey portraits, padlock and readable price or goal. Start-only checks, locks and bills use tile-local anchor `(-8,-6)`, clear of the picture ink. Faces, portraits, markers and targets stay fixed without picker lift, press dip, portrait hop or check drop; the gate sprite’s purchase hop and gate dust remain separate. There is no one-sided focus stripe. The settled selected Walker’s amber name strip becomes transparent during press so the whole face reads as one state.

Shop and Logbook tabs and the Cheats neighbourhood choices keep fixed faces with cyan while held or selected. Shop highlights the row interior and its text, retaining cyan with plum ink on press. Keep the refusal cue, lock, price and ownership marks readable. Press and selection use interior cues without adding a state perimeter; keyboard focus adds the focus ring around the whole row target. A Pet shop row the bank cannot cover takes the same focus ring as an affordable row: its name and line keep neutralDarkSlate, and its lock badge, grey picture and darkRed price on the short plate (5.15:1 on neutralLightGrey) keep it reading as unaffordable. Forced colours use system fill and ink colours, with separate selected and disabled roles.

A pack-full tile and an unowned tile can share a grey face while retaining different actions: an unowned item can open the shop, while a full pack requires a dog to be removed first. Selected tabs use the shared stationary button face. [`selectionTile.ts`](../src/home/dom/selectionTile.ts) draws Start picker tiles and Pet shop rows. Shop faces use `selectLook` in [`selection.ts`](../src/ui/selection.ts); Start overrides the picked fill with yellow and applies its warm states through [`startSelection.css`](../src/home/dom/startSelection.css).

Source contracts: [`interaction.ts`](../src/ui/interaction.ts), [`home.ts`](../src/home/home.ts), [`walkers.ts`](../src/home/walkers.ts), [`sections.ts`](../src/home/sections.ts) and [`SettingsScene.ts`](../src/scenes/SettingsScene.ts).

## Interaction and accessibility

- Show press feedback at once: `fx-tap` bursts under the finger. A modal opened by the press opens immediately, and the burst finishes on top of it. Text and chrome move together, and a cancelled press does not activate its former target.
- Keep keyboard focus distinct from selection; the [focus and press](#focus-and-press) table gives each control's cues. Start-screen arrow keys move focus and Enter or Space activates. Start walk shows the focus ring for both Tab and scene arrow navigation. The code-drawn fallback Pet shop board takes the same ring as its art. Settings reveal focused rows. DOM controls retain native Tab behaviour.
- Escape or P closes the current overlay/pause level; M toggles sound. Context-specific shortcuts and browser-back behaviour are in [`keyBindings.ts`](../src/input/keyBindings.ts).
- UI taps activate on release over the matching target; holding invokes that same action once unless an explicit different hold action is defined. A hold that opens details or enlarges a card retains that override, and its release must not act again. Preserve steering, dragging, native text editing and hold-only debuff bars. Do not require hover for information. Native discrete actions share [`actionBinding.ts`](../src/ui/dom/actionBinding.ts), which delegates hold timing and release suppression to Game Kit's `createActionRoot`.
- Modals guard taps. A tap that dismisses a panel is consumed: it must not select, buy, steer or activate content underneath. All background controls, including Sound/Pause/Menu and the HUD, stay painted and laid out but uniformly dimmed and inactive; only the top modal is interactive. Retain existing background cancellation and Back where closeable; frameless pages have no background cancellation. Mandatory choice cards wait for an explicit choice; outside taps do nothing.
- In confirmations, key 1 keeps the walk going or keeps playing, as the rulebook defines; it must not become the destructive alternative. This does not turn choice-card key 1 into an automatic or default choice.
- Essential labels hold 4.5:1 contrast, or 3:1 at 2× and larger; essential icons hold 3:1. Inactive controls are exempt. State also uses text, glyphs, shape or position.
- Reduced motion preserves visible selection and readable static feedback while skipping movement. Sound is supplementary; it cannot be the sole action/state cue.
- Physical-impact jolts follow the [run-screen feedback contract](style-guide.md#run-screen). Move only the rendered road/backdrop; keep HUD, borders, viewport masks, input targets and logical coordinates fixed. Reduced motion uses one static border/tint cue without displacement or repeated flashing.

The game shell supplies an accessible game label and control instructions. Where controls render on canvas, the shell supplies that context for keyboard interaction. Native Settings rows expose labels, roles and control state through the DOM.

DOM buttons keep native Tab and Enter/Space behaviour, visible focus, meaningful labels (no two controls in one dialog share a spoken name: a modal with both a corner X and a footer Close names its X "Close" plus the modal's title, such as "Close install steps", while the footer keeps its visible label), `disabled` where unavailable and `aria-pressed` where they toggle selection. Disabled labels remain readable instead of fading the whole control.

## Asset and code contract

| Asset                                             | Role/state tags                                                                     | Contract                                                                                                                                                                              |
| ------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ui-afford`                                       | `glint`                                                                             | Draw 2px outside the Pet shop building, and outside the slot sign's board while its slot is affordable; no item tile or shop row uses it                                              |
| `ui-check`                                        | `1`, `2`, `3`, `tick`                                                               | Native picks use the `tick` tag                                                                                                                                                       |
| `ui-icon-button-normal`, `ui-icon-button-pressed` | none: one image per state                                                           | Icon face token. Raster controls use a separate glyph image. See [Labels and icons](#labels-and-icons) for the native SVG controls.                                                   |
| `ui-pet-shop`                                     | `normal` 0, `pressed` 1, `door-wave` 2–17                                           | The Start screen plays `door-wave` once every 7000ms; reduced motion holds `normal` frame 0                                                                                           |
| `ui-pet-shop-board`                               | `normal` 0, `pressed` 1                                                             | Drawn over `ui-pet-shop` at offset 3,0; bobs 1px up on alternate 600ms beats on the normal face, except under reduced motion; `pressed` is a forest face with white letters, sunk 2px |
| `ui-section`                                      | `complete` 0, `neutral` 1, `neutral-walker` 2, `neutral-dogs` 3, `neutral-pocket` 4 | 24×32; one still frame per tag, 1000ms; fallback `neutral` uses dog violet                                                                                                            |
| `ui-switch`                                       | `on`, `off`                                                                         | 32×16, with the knob's side and a tick or cross: a white tick on forest when on, a plum cross on tan when off (tracks 3.71:1 apart)                                                   |

The `ui-section` exports and `HOME_LAYOUT.sectionLooks` use the same section tags and colours. `ui-cork`, `ui-plaid` and `ui-denim` are the solid section fills (`HOME_LAYOUT.sectionFillKeys`), with no fabric or stitch texture.

The start-screen backdrop is a native skyless courtyard on the art's rows 40–163, drawn at `(0,-26)` (`HOME_LAYOUT.backdropY`) without scaling it, so its divider lands on the divider strip and the top bar covers its top 26 courtyard rows; its window and street-name plate start under them, from the art's row 66. Continuous capped masonry, a low planter and quiet paving keep the centre clear behind dialogue and the pack. These screen positions stay aligned with the art:

- **Ground:** the courtyard shows on rows 40–137, quiet ground occupies rows 138–139, the continuous plum divider is on row 140 and flat dbrown continues below it.
- **Pet shop:** `(234,54,120,108)`, `petShopDrop = 26` rows under its yard rows, so it keeps its screen rows. It is drawn and pressed only above the divider strip (rows 54–137): the building, its board and `ui-afford` are cropped at row 138, so the backdrop's ground and divider rows and the Walker section cover its lower door, step and sill.
- **Street-name plate:** `(270,40,84,12)`, with its name's ink centred on x = 312 and its capitals' top at y = 41.
- **Speech bubble and actors:** the bubble's top is y = 40 and actor feet are on row 137 (anchor 138).

Edit generators in [`art/tools/ui.ts`](tools/ui.ts) and [`art/tools/screens.ts`](tools/screens.ts), then regenerate their owned exports. The [Game Kit adapter](../src/ui/dom/gameButton.ts) and its [Archie skin](../src/ui/dom/gameButton.css) draw each button role and state; `BUTTON_SIZE` in [`layout.ts`](../src/data/layout.ts) owns common sizing, gaps and press offsets, re-exported by [`buttonGeometry.ts`](../src/ui/buttonGeometry.ts). [`pauseMenu.ts`](../src/hud/pauseMenu.ts) and [`actionGroup.ts`](../src/ui/modal/actionGroup.ts) are button-layout callers. Layout, hit areas and input belong to their source owners; player wording lives in the text data. Do not bake control text into art, or add a special button shape for a single caller without an exception in the scope table.

Canvas modal spacing uses `MODAL` (`pad` and `margin` 16px, `rowGap` 4px, `gap` 8px) in [`modalGeometry.ts`](../src/ui/modalGeometry.ts), from `MODAL_SPACING` in [`layout.ts`](../src/data/layout.ts); modal action buttons take the button gaps. [`modal/layout.ts`](../src/ui/modal/layout.ts) supplies pure placement and `modalActionWidth`; [`modalMeasure.ts`](../src/scenes/modalMeasure.ts) measures actual glyph ink at its font role. [`closeControl.ts`](../src/ui/closeControl.ts) and [`barTitle.ts`](../src/ui/barTitle.ts) apply close/title placement. Canvas callers include [`homeLayout.ts`](../src/home/homeLayout.ts), [`homePanels.ts`](../src/scenes/homePanels.ts), [`pauseMenu.ts`](../src/hud/pauseMenu.ts), [`settings.ts`](../src/home/settings.ts), [`statsLayout.ts`](../src/home/statsLayout.ts) and [`CelebrationScene.ts`](../src/scenes/CelebrationScene.ts). The homepage's native install dialog has separate responsive sizing in [`index.html`](../pages/index.html); verify each other DOM caller on its own. Modals use the `ui-detail-card` and `ui-panel` art; their close control is a navigation-role button with Game Kit’s `close` glyph, wired in [`questionPanel.ts`](../src/hud/dom/questionPanel.ts).

**Crash screen.** The native DOM crash screen follows the shared game palette and button chrome, with the [style guide's crash-screen treatment](style-guide.md#ui). It keeps diagnostic and reload behaviour, content-security-policy restrictions and offline handling.

- **Panel:** the [paper panel](style-guide.md#ui) with 16px padding and a 360px maximum width clamped to the safe available width.
- **Controls:** the primary reload button is 296×48, clamped when needed. Controls take the [focus and press](#focus-and-press) rules: Reload's focus is the focus ring outside its face, Highlight in forced colours. Its standalone Sound is the [top-bar control](#labels-and-icons).
- **Text:** local Tiny5 body text is 24 CSS px. The capitalized heading uses local Silkscreen at 16 CSS px and Reload uses it at 18 CSS px. The title/body gap is 16px.
- **Portrait:** centred above the heading with a 16px gap. The static sad Archie portrait reuses frame 2 (`upset`) of `sprites/face-dog-archie.png`: a 32×32 crop displayed at 96×96 using a 288×96 CSS background at `-192px 0` with `image-rendering: pixelated`. [`crashArtPlugin`](../src/tools/crashArtPlugin.ts) inlines the sheet as a data URL, so it shows without Phaser or an art request.

**Loading recovery.** [`mountLoadingError`](../src/ui/dom/loadingError.ts) supplies the published game-kit `LoadingFailurePresentation` without requiring game fonts or artwork. Use `system-ui, sans-serif`: title 24 CSS px/700/1.2 line height, body 18 CSS px/400/1.45 and action label 20.25 CSS px/700/1.2, independent of orientation. Keep the cream panel at the Large width (`MODAL_WIDTHS.large`, 328 logical px) maximum with 16 logical px safe insets (`MODAL_SPACING.margin`), both converted to CSS through the fitted caller's `scale().unit`, transparent title/body backgrounds and plum text. Panel padding is 24 CSS px above and 16 at sides/bottom, with 16 between title/body and 24 before Retry. The panel is the crash screen's [paper panel](style-guide.md#ui). Centre the measured panel, wrap complete copy and retain bounded overflow scrolling. Ordinary modal and fatal-crash roles retain their own contracts.

Retry is the primary action: a green face with the ink `action.primary.text` label, the same visible label colour as Start walk. Its width follows the visible label and 16 logical px of padding per side, with a 48 logical px height. The [loading treatment](../src/ui/dom/loadingFailureStyle.ts) fits those dimensions through the caller's scale unit and keeps the label at 20.25 CSS px. Do not add a DPR multiplier or a 48 CSS px height floor. Panel height can vary with the action height. Update the same presenter with `setPresentation` on fit changes, preserving its button and received-state/input guards. Verify very short fits without shrinking text or claiming universal coverage. The existing received-state controller owns the single physical-viewport-top 3 CSS px loading strip; failure preserves its received-state visibility, and recovered idle state hides it. Do not add a second gauge. Boot, loading and Retry views expose no mute control; normal game, Menu and crash views retain their existing mute behaviour.

DOM styles preserve native button/link semantics and responsive layout; they do not substitute canvas event handlers.

## Review checklist

- Check the control's role, semantic state and availability separately, including its readable price, goal or unavailable reason.
- Use a geometry token from this guide or document a concrete exception; verify each press area is at least 48×48 or a named exemption, and clear of unrelated controls, with neighbours resolved by nearest centre. For modals, check the measured content union, consistent padding, absent groups, close-hit clearance and viewport fit with the minimum of half the full logical viewport width clamped to the safe available width.
- Check text at its full role size, including the longest label and the disabled state; verify canonical player wording and Canadian spelling in the text data.
- Check normal, pressed, disabled, selected and keyboard-focus feedback where each is implemented; do not invent absent states. Keyboard focus shows the focus ring; a tap or a freshly loaded screen shows none, and no press or selected state uses an outline. Verify the authored picker checkmark and the shared pick-again-to-clear behaviour.
- Check tap release, hold/detail separation, consumed modal dismissals and safe continuation defaults.
- Check the same control by touch/pointer, keyboard and reduced motion; test only the changed behaviour locally, with the combined gate owned by the release process.
- Use judgement for routine art within the requested scope, with contextual review where useful; obtain explicit user approval only for controversial art changes.
- Keep generator output, code fallback, source layout and this guide in step.

## Out of scope

Native per-control accessibility semantics for canvas controls and further canvas selection states are outside this contract; adding one needs a decision first.
