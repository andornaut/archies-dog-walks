# Art Style Guide

The rules for drawing and placing the art. Exact sizes, tags, timings and coordinates are in each tool's header comment in `art/tools/`.

## Direction

- Pixel art: simple, cute, a little retro, refined. Mood: casual, cozy, low-stress.
- Chibi: heads about as big as bodies, so a breed reads from head shape, ears and markings on its road sprite and 32×32 face. A dog's coat and accessory read on both.
- Pack dogs come in three sizes, whose widths step about 30, 25 and 20px:
  - Large dogs (54×54) are drawn narrower than their frame's scale, about 30px wide (Penny 28).
  - Medium dogs (48×48) are drawn at their frame's scale, 24 to 26px wide.
  - Small dogs (38×38) are drawn larger inside their frame, about 20px wide and 31 to 32 tall.
- Faces and portraits keep one frame for every dog, drawn up from its bottom edge:
  - Every face is drawn at the largest size at which each of its moods fits the 32×32 frame whole, ears, ruff, topknot and chest included, so every dog's face fills its frame, its picker box and its walk card alike, with no size classes.
  - Each portrait is drawn at the size that brings its inked area to its class's target (about 35, 40 and 46px square), so the classes step evenly whatever a breed's ears, ruff or topknot fill.
- Characters, portraits, environments and illustrations use pixel art on the 360×560 logical grid and scale without smoothing. Use clean SVG shapes for functional UI controls and glyphs, preserving square corners and deliberate bevels where the control family uses them. See the [control guide](controls.md) for current native and fallback implementations.

## Quality bar

Every piece is very readable, clean and not busy, judged at the size it's shown: the `@50` depth step for road sprites, 1× for cards and UI.

- **Silhouette first:** filled solid black, the piece still says what it is. Fix the shape before the detail.
- **Value contrast:** the subject separates from the ground it appears on (see Contrast), and its main parts (head and body, rider and vehicle, figure and background) separate by lightness, not only by hue. Check in greyscale.
- **Colour budget:** about 6 to 8 fill colours plus the outline and rim, with one accent that draws the eye. Merge near-duplicate shades.
- **Detail budget:** pixel clusters of 2px or more. No mark under 2px at the smallest size, no single-pixel noise, speckle or dithering on small sprites, and no texture that turns to noise at `@50` or shimmers as the road scrolls.
- **One focal point:** each card picture, sprite and screen has one thing the eye goes to first. Scene filler (flecks, bunting, extra props, extra dogs) stays sparse, and backgrounds sit lower in contrast and saturation than the subject.
- **Clean lines:** a closed 1px outline, no doubled or broken edges, no orphan pixels, curves without jaggies, and the top-left light everywhere.
- **Consistency:** within a set, and across sets seen together, the same proportions, outline weight, palette, rim, facing and detail density.
- **Look-alikes:** an obstacle's colours and shapes never read as a pickup (a round gold or orange blob reads as a tip coin), and obstacles in one neighbourhood have distinct silhouettes.

## Layout and sizes

| Band     | Screen rows | Contents                                                              |
| -------- | ----------- | --------------------------------------------------------------------- |
| Backdrop | 40 to 197   | `backdrop-<zone>`, 360×158                                            |
| Road     | 198 to 481  | 5 lanes of 64px; at the pack the road spans x 20 to 340, centre x 180 |

| Sprite                                                                                                              | Frame                                            |
| ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Dog and owner faces                                                                                                 | 32×32                                            |
| Dog and walker portraits                                                                                            | 64×64                                            |
| Large and small dogs on the road                                                                                    | 54×54, 38×38                                     |
| Minor obstacle one lane wide                                                                                        | 48×48, 48×72 standing tall; `ball-bounce` 24×36  |
| Minor obstacle n lanes wide                                                                                         | (64n−16)×36, taller where height helps it read   |
| Owners                                                                                                              | 32×48                                            |
| Pickups                                                                                                             | 24×24                                            |
| Road animals (the other dog, skunk, squirrel, goose, `coyote`, `hen`, `loose-dog`, `squirrel-dash`) and medium dogs | 48×48                                            |
| Road people (walkers, the lucky and forced-stop people, the thief, the other dog's owner and the human movers)      | 48×72 (kids drawn shorter; `stilt-walker` 48×96) |
| Small effects, icons                                                                                                | 16×16                                            |

- Road sprites are 1.2× the game's 40px hit box. A 48px sprite leaves 8px of margin each side of its 64px lane. Sizes are in [`inventory.md`](inventory.md).
  - Dogs, people, animals, pickups, movers and encounters are drawn on a 32-unit design grid and rasterized at 1.5× (depth variants at 1.5× the step): every shape scales, 1px lines and single pixels stay 1px, and feet keep to the frame's bottom rows.
  - Minor obstacles are laid out in their own pixels (40 for one lane, 30 rows for a lane-spanning one) and drawn at 1.2×.
  - Vehicles keep their columns to their lanes and draw their rows at 1.2×.
- A static stands taller only where the height makes its silhouette read at `@50` (`cherry-trees` 72 rows, `market-stall-*` and `streetcar-platform` 48, `hedge` and `volleyball-net-*` 42, `sandcastle` in the 48×72 frame). It takes the shortest height that does, never more than 78 rows above its feet, so at the far end it stays below the cross street's far sidewalk. Its layout height must scale to whole rows at every depth step. The rows above its planner row are cosmetic: the hit stops at the top of the static's own row.
- Obstacles follow the OutRun rule: billboards (a front or rear elevation, never their length along the road), squat, scaled uniformly by 1/Z normalized to 1× at the pack, the base on the scanline of the footprint's near edge, drawn back to front. A footprint longer than one row lives in data, not in the sprite.
- An obstacle skinned per neighbourhood, such as the street cart, keeps one chassis, frame and opaque extents across its skins, so it collides the same everywhere; each skin takes its own colour family and its own goods.
- Ground decals (the puddle, the pothole, the skunk cloud) stay low so they read as lying on the road.
- A gear drop (`drop-<gear>`) shows its gear in the shop art's colours and silhouette with a yellow sparkle at a top corner, always there, a plus that twinkles to a four-point star (below 1.2×, a 3×3 plus that flashes white, never a lone pixel). It reads apart from the tip's coin, the treat's bone and the lost wallet, whose white glint comes and goes.
- A lucky person reads as good before the pack reaches it: the neighbour wears a red heart and has another floating at her frame's top right (`road.HEARTS`, picked per depth step so it stays a clean bitmap). No hazard carries a heart.

## Palette and outlines

- Neutral picker UI uses six UI-only colours (`PICKER_UI` in `pixel.ts`) and the amber selected pair, leaving the house palette order and ramps fixed. Their values and derivation are under Sizing and spacing in [`controls.md`](controls.md#sizing-and-spacing). Header tokens darken to their matching bodies; bodies darken to ink.
- A 64-colour house palette, each pixel opaque or fully transparent: [Endesga 32](https://lospec.com/palette-list/endesga-32) and the 32 Toronto colours (`TORONTO_HEX` in `art/tools/pixel.ts`; `PALETTE64` is both). Colour names are the `K` names in `pixel.ts`. Each Toronto ramp ends on an Endesga colour (`DARKER`):

| Group               | Colours, light to dark down each ramp                                                  |
| ------------------- | -------------------------------------------------------------------------------------- |
| Brick, warm browns  | brick 8e3b2b, dbrick 5e2620; clay 9a6a4a, bark 523a2c, walnut 2e2019; driftwood a99c86 |
| Greens              | moss 9cb04a, olive 6b8a35, dolive 445a26; canopy 357a2f, pine 1e4d2b, fir 11301c       |
| Kensington brights  | lilac a77bd9, violet 6d4bb0; lime b2d94a; turquoise 35c2a6, dturq 1f8a7a               |
| Lake blues          | foam a8e0e6, shallow 58b8c9, lake 2f7fa6, dlake 1d5576                                 |
| Skies               | azure 3d86e0, cobalt 2654b0; gold f9c74f; haze cfe3ea; peach ff9e6b                    |
| Stones, dark slates | stone 8a857c, dstone 625e58; ash 57606a, shale 353b45, coal 26292f                     |
| TTC red             | ttc da291c                                                                             |

- A zone pip's rim (`pipRim` in `art/tools/ui.ts`) steps its well's colour down its ramp (`DARKER`) until it holds 3:1 on the end screen's cream panel. `node art/tools/pixel.ts build` (part of every full build) writes `shared/palette.json`, which the game's dark ramp reads.
- The neutral greys (`NEUTRAL` in `pixel.ts`: nlgrey d8d8d8, ngrey a4a4a4, nslate 727272, ndslate 4a4a4a, ink as their darkest step) are for disabled and locked UI only: Endesga's greys are cool, and disabled UI reads as neutral grey.
- `deepAmber` (fc9124), outside the house palette and drawn only in code, fills a held Start picker face. It is separate from yellow settled selection.
- Each non-modal palette-darkening hop maps a colour one step down its ramp (`DARKER`). Ambient dimming uses two hops. Modal coverage darkens the original pixels uniformly instead: do not palette-remap modal pixels, compound the dim or change nested input and inert ownership. The [control guide](controls.md#sizing-and-spacing) gives its amount and what it covers.
- Outlines are coloured: two ramp steps darker than the fill they border.
- Road sprites use `roadEdge`: the outline continues down the ramp until it holds 3:1 against the roads in `ROADS` (`pixel.ts`: tan, pink and skin2, and Kensington Market's mid-grey stone, after the dslate road), and the fill carries the dslate road (the Distillery District's).
  - On stone that takes most outlines to their ramp's darkest steps, ink at the bottom of every ramp.
  - Cabbagetown's grey and The Beaches' cream are lighter than skin2, so `roadEdge` holds on them unchanged.
  - A dark area takes a light rim on its edges facing the top-left light (grey on navy and black, skin2 on dark skin, cyan on sky; `rim` and `LIT` in `art/tools/road.ts`) so it holds 3:1 on dslate and Yonge Street's shale.
  - A sprite dark all over, such as Pepe's black coat, takes a grey outline instead.
  - A white coat on the road is white, not light grey, its lower-right silhouette one ramp step darker.
- Faces (`face-`) and portraits (`portrait-`) take one ink outer line round every fill, white coats included, closed along the bottom row where the frame cuts a bust or a seated dog. Lines inside them stay two ramp steps darker.
- Character shading is cel: per material a light, a base and a shade, the shade a crescent along the lower-right rim that follows the form (`Grid.cel`), never a diagonal plane or per-pixel texture. Markings are a few flat patches. A face seen from the front stays clean: flat skin with a 1px shadow down its near (right) edge beside the eyes, never across the jaw or mouth (`faceDisc`).
- Effects (`fx-`) take a fixed 1px rim: plum, navy for water (`fx-splash`), except the foot-level contact-debuff effects, whose 1px ink edge matches the progress bars. `fx-heart-gain` and `fx-heart-loss` take `ui-fires`' 1px ink line inside a 1px white rim; `fx-dust` and `fx-tap` have no rim. Hazard warnings are outlined in ink.
- Ground decals have no outline and no shadow.
- Icons come in two kinds:
  - **Chrome glyphs** on the `ui-icon-button-normal` face (`icon-exit`, `icon-help`, `icon-home`, `icon-logbook`, `icon-menu`, `icon-pause`, `icon-play`, `icon-settings`, `icon-sound`) are two flat tones. The top-bar glyphs (`icon-exit`, `icon-menu`, `icon-pause`, `icon-sound`) take a 1px ink (`#181425`) outline round their outside pixels, filling their inner gaps, so they hold 3:1 on forced colours' white ButtonFace (ink is 18.0:1 on white and 1.30:1 on the navy face). The other chrome glyphs have no outline.
  - **Content icons** (`icon-gear-*`, `icon-trait-*`, `icon-zone-*`, `item-*`, the badges' rings and the like) take `iconEdge`: two ramp steps darker, then on down the ramp until the outline holds 3:1 on cream and tan. A picture that fills its frame keeps a 1px clear ring for the outline.
- A gear item drawn at several sizes (`item-<gear>` at 32, `icon-gear-<gear>` at 16, `icon-gear-<gear>-20` at 20) keeps the same colours at each.
- Sprites carry no shadow; the game draws one in the road's darker ramp colour. The bouncing ball carries its own.

## Contrast

- Text holds 4.5:1 against what it sits on (3:1 at 2× and larger); essential icons and marks hold 3:1. Inactive controls are exempt.
- A state never relies on colour alone: it also changes shape (a tick, a hollow heart, a filled pip).
- The leash is a 1px line the game draws from the walker's hand to each collar: pink on the Distillery District and Yonge Street; dred on High Park and The Beaches; plum on Cabbagetown and Kensington Market. It is drawn over the dogs and their shadows and under the walker, here and in every composite (help pages, cards, the og-image).

### UI colour pairs

An effect's name beside its description sits on a pale pill in the effect's family, its name dark on it, so it reads the same on cream and on ink. Reserve an 11px-tall envelope for clearance; fit the painted backing around the name's actual visible ink with equal vertical padding inside that envelope. Keep the name inset 3px each side and the corners cut by 1px. The text baseline, wrapping and occupied width stay unchanged.

Names are `PALETTE` names in `src/ui/palette.ts`, or `K` names for the neutral greys and any colour it leaves out; ratios are WCAG.

| Pair                           | Ratio | Use                                                                                                                         |
| ------------------------------ | ----- | --------------------------------------------------------------------------------------------------------------------------- |
| amber on darkBrown             | 4.57  | Warnings, "You're fired!"                                                                                                   |
| amber on navy                  | 7.49  | `icon-pause`, `icon-play` on `ui-icon-button-normal`                                                                        |
| cream on darkBrown             | 5.85  | Text on the wood                                                                                                            |
| darkBrown on cream             | 5.85  | Secondary text, empty heart outline                                                                                         |
| darkRed on cream               | 5.07  | Money lost, an unaffordable price or unlock line, full heart                                                                |
| darkRed on nlgrey              | 5.15  | Price on the short plate                                                                                                    |
| dlake on foam                  | 5.54  | A buff's name (gear, perk, upgrade) on its pill, beside its effect                                                          |
| forest on cream                | 5.39  | Money gained, an affordable price line, an earned badge's name                                                              |
| forest on lime                 | 4.80  | Zoomies' name on its pill                                                                                                   |
| ink on cyan                    | 11.98 | A pressed enabled Settings or Cheats switch row                                                                             |
| ink on deepAmber               | 7.91  | A held Start picker face’s persistent edge                                                                                  |
| ink on green                   | 8.41  | Start walk and primary standard button labels, `ui-pet-shop` board, price on the buy plate                                  |
| ink on ngrey                   | 7.23  | The emblem's silhouette on a `locked` badge                                                                                 |
| ink on nlgrey                  | 12.64 | The goal plate: a walker's name, a blocked slot's price, a disabled card's cost; an affordable picture's outline on its box |
| ink on nslate                  | 3.75  | A disabled picture's outline on its art box                                                                                 |
| navy on cream                  | 9.59  | `ui-scroll-track` on the shop card (its ink edge 12.44:1)                                                                   |
| navy on yellow                 | 11.13 | Spotlight's name on its pill                                                                                                |
| ndslate on cream               | 6.12  | A locked badge's name in the logbook                                                                                        |
| ndslate on the Logbook press   | 5.73  | A pressed locked Logbook row's name and goal line (cyan at 35% over cream)                                                  |
| ndslate on ngrey               | 3.56  | Labels on `disabled` tiles and buttons (inactive, exempt), a `locked` badge's emblem                                        |
| ngrey on darkBrown             | 3.40  | `disabled` tile face on the wood                                                                                            |
| nslate on cream                | 3.32  | A locked badge's goal and progress in the logbook (inactive, exempt)                                                        |
| plum on amber                  | 7.35  | Text on amber: step number                                                                                                  |
| plum on cream                  | 9.42  | Body text on cream: panels, quips, hints, the zone banner, `normal` tiles and buttons                                       |
| plum on cyan                   | 9.07  | A pressed Pet shop row's text                                                                                               |
| plum on pink                   | 5.03  | Stinky's name on its pill, Stinky's "+$0" tip label                                                                         |
| plum on tan                    | 6.49  | Body text on tan                                                                                                            |
| plum on yellow                 | 10.92 | Text on a selected face (`ui-tile` `selected`)                                                                              |
| tan on darkBrown               | 4.04  | Empty slot dashed border, Help's other page dots                                                                            |
| tan on the dimmed road         | 3.0+  | 1px rim around the pause panel                                                                                              |
| `ui-difficulty` on cream       | 3.2+  | Filled paws plum-outlined (9.42); hollow paws a clay rim (3.2)                                                              |
| `ui-zone-pips` on cream        | 3.0+  | `todo` dashed; `<zone>` and `<zone>-done` rimmed darker than their well; `-done` ticked                                     |
| walnut on tan                  | 7.48  | Muddy's name on its pill                                                                                                    |
| white on darkBrown             | 8.48  | Help's current page dot                                                                                                     |
| white on darkRed, blue, purple | 7.34+ | `ui-hit-label`, `ui-fired-plate`; white on darkRed (7.34) is a refusing control's flashing face                             |
| white on forest                | 7.80  | A pressed standard button (game, homepage, crash screen), Start walk, `ui-pet-shop-board` and `ui-slot-sign` `pressed`      |
| white on pickerWalkerHeader    | 4.73  | Neutral Walker section heading and prompt                                                                                   |
| white on pickerPocketHeader    | 5.14  | Neutral Pocket section heading and prompt                                                                                   |
| white on pickerDogsHeader      | 5.02  | Neutral Dogs section heading and count                                                                                      |
| white over the dimmed road     | 4.5+  | Card subtitle                                                                                                               |
| yellow on navy                 | 11.13 | `ui-scroll-thumb` in `ui-scroll-track`                                                                                      |

## UI

- Modal families, placement, title geometry, close control and footers, start-screen sections and notice priority are in the [control guide](controls.md#sizing-and-spacing) and the [layout guide](layout.md#modals).
- One chrome for every panel, bubble, plate, tile and card frame: a cream face in a 1px ink outer line and a 1px plum inner line, with a tan lip along its bottom and right (`chrome` in `art/tools/ui.ts`); `ui-dog-card` takes a navy face with an ink inner line and lip instead, and a `normal` `ui-tile` a brown lip. Corners are cut 1px (panels, cards), 2px (hints, detail cards) or 3px (quips). A coloured plate (`ui-hit-label`, `ui-fired-plate`) puts its face 4px in, inside a 2px cream band. Tails are cream in an ink line, laid over their bubble's ink row. No plain white boxes.
- Wood is background only: the full-screen backgrounds and `ui-dog-card-band`.
- The start screen's skyless courtyard (`screen-home`) shows complete capped masonry, a low planter and broad paving, with no sky, distant roofs or tall foliage; the centre stays quiet behind dialogue and actors. Courtyard art the start screen shows starts on the backdrop's row 66, the first under the top bar. Its rows and placement are in the [control guide](controls.md#asset-and-code-contract).
- No overlay tips over the play area: no tutorial hands, arrows or hint panels drawn over the road. Teaching lives on the help pages and in the message strip.
- The native DOM crash screen uses the game's palette and button chrome: an ink page, the paper panel with plum text, a title in capitals and a static sad Archie portrait, `face-dog-archie`'s `upset` frame at 3× with pixelated rendering. The sheet is inlined as a data URL, so the portrait needs no Phaser, art request or separate asset. Its sizes, fonts and gaps are in the [control guide](controls.md#asset-and-code-contract).
- **Paper panel.** The crash screen and Loading failed share one paper panel: a cream face in a 1px ink border, a 1px white bevel row under its top edge, a 4px tan lip and a 4px ink shadow, from one shared sheet of generated palette tokens. The homepage highlight cards and the install steps dialog use the second named recipe in that sheet, the highlight-card chrome.
- Help's page dots are Archie's square 8×8 art on the dark brown page: the current page's dot is filled white and each other dot is a 1px tan ring. They are a decorative page count, not controls.
- **Loading strip.** Loading and first-visit offline-install progress share one page-lifetime strip: Startup, Boot, home, walk-loading, offline installation and required updates use it, and no Home-yard or Boot secondary gauge is drawn.
  - **Place:** the physical viewport's top edge, 3 CSS pixels high across its full width, independent of device pixel ratio, logical fit and page-frame rotation.
  - **Look:** no ink border; the darkSlate track and yellow/amber fill occupy the three rows.
  - **When:** only for work the player waits for. Background loads, such as registration and update downloads on return visits, show no bar. Hide it while idle.
  - **Measured progress** (files, tasks or known bytes): fills left to right, shows full for 250ms, then fades over 150ms and hides.
  - **Unmeasured work** (module/profile loading, planning, worker discovery or verification): a travelling segment one quarter of the strip's width crosses left to right every 1500ms, then hides when complete. Never invent a percentage for unknown work.
  - **Timing:** the shared `LOADING_TIMING` (`cycleMs` 1500, `fadeMs` 150, `fullMs` 250, `segment` 0.25), unchanged under reduced motion.
  - The neighbourhood route-progress meter is separate and keeps its own treatment.
- A list longer than its view scrolls beside `ui-scroll-track` (8px wide, the list area's height): a navy groove in an ink edge, with `ui-scroll-thumb` (6px wide, yellow, amber lip) drawn 1px inside it. The rows and the track sit as one group with equal margins: the track's right edge is as far from the paper's edge as the rows' left edge is, and the rows narrow to leave the track 6px clear of them.
- The native modal close is a centred 16×16 SVG X on a 20×20 navy face; the authored fallback uses the same visible face and centred glyph.
- Detail cards, Cheats, Settings, Logbook and End share a 1-art-pixel tan content rule where they render horizontal separators; its geometry is the [separator rule](layout.md#spacing-tokens). Detail price text uses one ink for the price label, currency mark and amount: plum for an available price and dark red when locked. Keep the separate status row independently centred.
- Cards and panels use no contrasting title band: the title sits on the cream at the top, centred across the card, clear of the close control's full hit area. The choice cards' frames (`card-frame`, `card-frame-large`) keep those rows plain cream. Title scales follow the [typography table](#typography); Help, Zone, greeting, illustrated badge captions, choice cards, HUD and full-scene headings keep their separate roles.
- A refused control takes the [refusal cue](controls.md#refusal). Its darkRed `#a22633` face with a white label (7.34:1) is the only look that holds contrast on the disabled grey face. No refusal turns a label red.
- Font roles and sizes follow the [typography table](#typography). Floating numbers use the font, not sprites.
- Text keeps one size per role everywhere: never step a font down to fit a line, a label or a name into its box. Where text doesn't fit, the box grows (taller, or a second line) or the words get shorter.
- A label over its help text (a Help page's title over its body, a dog owner's name over their role, a badge's name over its goal or status) leaves 10 rows of clear space between the lowest ink its font draws and the help text's capitals, so the two read as separate lines. A Settings row leaves Game Kit's 8px pair gap instead ([layout guide](layout.md#settings-and-cheats-pages)), and a detail card's other text rows take the modal's 8px group gap.
- A count ("0/40 earned", "1 of 5 owned") is right-aligned at its list's right text edge, with or without a heading beside it.
- Display lettering, the yard sign's letters (yellow fill, 1px ink outline, solid dred shadow), is for big words only, never body text: zone names on `ui-zone-banner`, "WHICH WAY?", "FIRED!", "NEW BEST!", the end screen title and hit labels, in `font-display` (yellow) or `font-display-cream`, colours baked in, drawn untinted. In-art signs use the same letters at 1× with a 1px shadow. `ui-pet-shop`'s PET SHOP board is a button, not a sign: the letter shapes at 2× filled ink with no outline or shadow, white on its forest `pressed` face.
- `font-comic` holds the comic words' letters, colours baked in, drawn untinted; each glyph's advance is its width plus 1, so the next ring lands on the 1px gap and merges.
- The gate scene's street sign is an 84×12 plate at (270,40) on screen, filling the rows from the top bar to the Pet shop's minimum top at y = 52:
  - **Plate:** an 82×12 navy face at (271,40) between dslate side columns, on a 2×44 pole at (311,50) under its middle. Its right edge is x = 354.
  - **Name:** `homeText.gateSign` in capitals, in white `font-title` (Silkscreen) at 2×, its ink centred on the navy, across on x = 312 with its capitals' top at y = 41. The letter ink is 78×10, 2px clear of the side columns and 1 row clear of the plate's top and bottom.

**Pet shop attention.** The door opens, the shopkeeper waves inside the opening, and the door closes.

- Play `door-wave` once for 1920ms every 7000ms start-to-start, leaving a calm 5080ms closed pause. The knob stays on the door's left side, opposite its right hinge, and follows the door.
- The building and slot sign stay fixed and never strobe or bob. Only the board (`ui-pet-shop-board`) bobs 1px up, as Start walk does.
- This home-idle invitation is independent of affordability and of the gold `ui-afford` outline.
- Reduced motion holds closed `normal` frame 0. Pressing or opening a panel cancels the animation and resets to the appropriate pressed or closed state.

Asset frames and native bounds are in the [inventory](inventory.md#screens-and-home).

### Typography

This is the authoritative canvas typography table: Tiny5, Silkscreen and the bespoke display lettering. The ordinary UI minimum is Body (Tiny5 2×), Label (Silkscreen 2×), Action (Silkscreen 2.25×) and Heading (Silkscreen 3×). Compact metadata and in-art roles remain distinct from those ordinary roles. Badge-detail names use 2× Silkscreen; badge-celebration headings use 3×. Sizes are logical game pixels before viewport scaling, not CSS pixels. The BMFont `info.size` is a nominal font size: it is not the visible capital height. Line height below is the scaled BMFont line advance; independently positioned rows may use the explicit pitch shown. All exported fonts have regular weight (`bold=0`); outlines and shadows are authored pixels, not a heavier font weight. Sources are the [font generator](tools/fonts.ts) and the [BMFont exports](../public/art/fonts/).

| Role/token                                        | Family                                       | Weight                        | Logical font size and visible ink                 | Line height                   | Applications                                                                                        | Source                                                                                                                                                                                      |
| ------------------------------------------------- | -------------------------------------------- | ----------------------------- | ------------------------------------------------- | ----------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Body / `TEXT_STYLE`, `textOnLines`                | `font-body`: modified Tiny5                  | Regular                       | 16 (8×2); 12px capitals, 10px lower-case x-height | 20                            | Body/help text, quips, card descriptions, ordinary floating labels; Logbook row labels and values   | [textFit](../src/ui/textFit.ts), [StatsScene](../src/scenes/StatsScene.ts). Independently placed lines (Help, Logbook rows, the badge wall) use the 18px [body pitch](layout.md#page-rows). |
| Label / `TEXT_SCALE`                              | `font-title`: Silkscreen                     | Regular                       | 16 (8×2); 10px capitals                           | 24                            | Section headings, compact tabs, title-role numbers; signed heart-notice amounts                     | [textFit](../src/ui/textFit.ts), [heart feedback](../src/scenes/hud/heartFeedback.ts). Titles use capitals; numbers in body rows keep the body role.                                        |
| Action / `ACTION_LABEL_SCALE`                     | `font-title`: Silkscreen                     | Regular                       | 18 (8×2.25), 11.25px capitals                     | 27                            | Ordinary in-game action buttons                                                                     | [Action scale](../src/ui/textFit.ts) and [ink centring](../src/ui/buttonGeometry.ts)                                                                                                        |
| Heading / `MODAL_TITLE_SCALE`                     | `font-title`: Silkscreen                     | Regular                       | 24 (8×3); 15px capitals, actual punctuation ink   | 36                            | Ordinary modal headings; Shop, Logbook, Settings and Cheats page titles; dimmed badge-summary modal | [title role](../src/ui/modal/titleRole.ts), [textFit](../src/ui/textFit.ts). End-results badge-strip headings retain their 2× section role.                                                 |
| Larger cash / `WALK_BAR.cash.scale`, home bank    | `font-title`: Silkscreen                     | Regular                       | 24 (8×3); 15px capitals                           | 36                            | Walk cash and home bank                                                                             | [walk HUD](../src/hud/walkHud.ts), [home layout](../src/home/homeLayout.ts). Use the full/short amount wording, never a smaller font.                                                       |
| Start walk / `HOME_LAYOUT.startLabel`             | `font-title`: Silkscreen                     | Regular                       | 24 (8×3); 15px capitals                           | 36                            | Bespoke main Start walk action                                                                      | [home layout](../src/home/homeLayout.ts).                                                                                                                                                   |
| Compact title metadata                            | `font-title`: Silkscreen                     | Regular                       | 8 (8×1); 5px capitals                             | 12                            | Baked `ui-new-best` ribbon                                                                          | Explicit exceptions with their own geometry: [StartScene](../src/scenes/StartScene.ts), [UI generator](tools/ui.ts).                                                                        |
| Display heading                                   | `font-display` / `font-display-cream`: Sign  | Regular, baked outline/shadow | 10 (10×1); 10px letter fill, 14px total ink       | 18                            | End summary title, firing plate, missing new-best ribbon fallback                                   | [display text](../src/ui/phaser/displayText.ts). Draw untinted; never use for body text.                                                                                                    |
| Full-scene hero / `CELEBRATION_LAYOUT.titleScale` | `font-display`: Sign                         | Regular, baked outline/shadow | 30 (10×3); 30px letter fill, 42px total ink       | 54; explicit 50px title pitch | New-walker welcome and neighbourhood completion only                                                | [Celebration layout](../src/hud/celebrationLayout.ts), [headline](../src/hud/celebrationHeadlineView.ts). Fixed 3×, word-wrap within 328px; two-line slot, 8px clear ink gap.               |
| Hero subtitle                                     | `font-display-cream`: Sign                   | Regular, baked outline/shadow | 10 (10×1); 10px letter fill, 14px total ink       | 18                            | Walker or neighbourhood name below the full-scene title                                             | [Headline](../src/hud/celebrationHeadlineView.ts). Fixed 1×; not a smaller ordinary heading.                                                                                                |
| Comic effect word                                 | `font-comic`: authored Comic                 | Regular, baked outline/shadow | 7 at 1×; 7px letter fill, 11px total ink          | 11 at 1×                      | Bark and impact words                                                                               | [Comic word renderer](../src/scenes/comicWord.ts). Bark is 1×; impact lettering inherits its effect sprite's scale. Draw untinted.                                                          |
| Missing-font fallback                             | `font-pixel-fallback`: authored 3×5 capitals | Regular                       | 5×caller scale; 5px capitals at 1×                | 8×caller scale                | Asset-unavailable fallback only                                                                     | [Pixel text](../src/ui/phaser/pixelText.ts), [glyphs](../src/ui/pixelFont.ts). Preserve the caller's role scale; do not choose this face for normal UI.                                     |

The approved compact shop-sign exception uses Tiny5 Body at 1.12× through the true layout projection, with two lines at 10.08px pitch. Its [inventory contract](inventory.md#screens-and-home) preserves the shop display; it does not permit 1× ordinary body text elsewhere.

Keep full text and the full font size for each role. Wrap at word boundaries, grow the measured container, or request shorter wording in the text data instead of shrinking. Measure actual glyph ink, including display outlines/shadows, rather than assuming nominal size, font advance or line height equals visible ink. `addPixelText` defaults to 1×; ordinary callers must explicitly apply the 2× role. DOM surfaces use their own CSS typography.

**Display centring.** A display heading (the fork title, the end title, the full-scene hero headline and its subtitle, the road banner's name) centres its glyph body, the letter fill and its 1-design-pixel ink ring, on its centre x. The dred drop shadow is an effect, not part of the letter: it hangs right of centre and is left out of the centring. An odd pixel goes right. Neighbourhood-entry text uses the scales and ink fit in the [layout guide](layout.md#backed-labels).

**Web fonts.** HTML text uses web fonts built from the bitmap fonts by the [font generator](tools/fonts.ts): `ADW Body` (`fonts/font-body.woff2`), `ADW Title` (`fonts/font-title.woff2`) and `ADW Display` (`fonts/font-display.woff2`). Each has an em of 8 font pixels, so with k CSS px a font pixel set `font-size` 8k px, `line-height` normal (the bitmap font's line: 10k, 12k and 18k px), `letter-spacing` 0 and `font-kerning` normal; text is crisp where k times the device pixel ratio is a whole number. `ADW Display` holds the display letters' fill only, for both `font-display` and `font-display-cream`, and CSS draws the rest:

- `color`: yellow `#fee761` for `font-display`, cream `#ead4aa` for `font-display-cream`, and red `#e43b44` for the heart (♥) in both.
- `text-shadow`, no blur, each offset (dx, dy) times k px, in this order: the ink `#181425` ring at the 8 offsets with dx and dy each -1, 0 or 1, not both 0; then the dred `#a22633` shadow at (2,0), (0,2), (2,1), (1,2), (2,2), (3,1), (1,3), (3,2), (2,3) and (3,3). These are the generator's ring (the fill grown 1px, 8-neighbour) and shadow (the ring moved 1px and 2px down and right), less the offsets the fill and ring already cover. The first shadow listed paints on top, so the ring covers the shadow.
- Each character is an inline element of its own (a span), so each glyph paints its shadow, ring and fill over the glyph before it, as the canvas draws glyphs in order; kerning still applies across them. A single text run paints every ring over every shadow, and differs from the canvas by one font pixel in each kerned pair where the second glyph's shadow falls on the first glyph's ring (such as `-3`, `I-` and `LV`).

The [control guide](controls.md#labels-and-icons) owns title placement, wrapping clearances and label/help gaps, including the dedicated 3× modal-heading role and its actual-ink padding. The [layout guide](layout.md) owns panel geometry. Compact metadata, compact top bars, in-art signs and full-scene hero lettering are explicit exceptions; they do not authorize smaller body text or touch targets.

### Interaction states

The [control guide](controls.md#button-roles-and-states) defines every control's roles, state looks and geometry, and its [focus and press rules](controls.md#focus-and-press) give each family's ring, fills and colours. A ring means keyboard focus only; press and selection use the press dip, fills, text or icons, never an outline.

- Item cards and bars with authored chrome keep their pixel art.
- In forced colours a pressed top-bar face is Highlight at full opacity under its glyph.

### Icon buttons and top bars

- Chrome sizing, icon placement and the compact top-bar exception follow [Controls](controls.md#sizing-and-spacing).
- `icon-settings` (a cog), `icon-exit` (a doorway with an arrow leaving it to the right) and `icon-home` (a house) keep the shapes the sibling duck-platformer game uses for the same buttons; each game colours them in its own palette.
- `icon-sound`: `on` is a speaker with two waves, `off` the same speaker with a pink X. Sound, Music, Sound Effects, Reduced Motion and FPS Counter project their one-frame `-panel` glyphs into the shared 24px box. The switch and its state word or the slider convey the state. Install uses its [matched icon and label ink](layout.md#icons-beside-labels).
- Every top bar (home, the walk and Help) uses the same 360×40 flat plum surface and trim: final brown, dbrown and ink rows, with no detached internal divider. The plum fills rows 0–36, and every well, face and effect well is centred down those 37 rows by its visible ink, any odd row left under it. Wells, faces, presses and their order are placed by [Controls](controls.md#sizing-and-spacing) and the [layout guide](layout.md#controlstargets).
- The home bank and walk cash sit in the same ink well: an amber "$" (9.71:1 on ink), then the amount in cream (12.44:1), in `font-title` at 3×. Keep the dollar sign and full-size five-character capacity; use the existing [short form](../docs/design/gameplay/design.md#home-screen-and-progression) when the full amount does not fit.
- Help, Settings and Logbook stay nested in their menus, not extra top-bar columns. The walk's effect wells keep the effect order.

## Run screen

The walk HUD's layout is in `src/hud/walkHud.ts` and `topBar.ts`, and each piece's drawing in `art/tools/ui.ts`.

- The walk bar has the start screen's ink cash well and up to six `ui-hud-effect-well`s, holding dedicated native 24px `icon-hud-effect-*` images: the perk, the Pocket, the found item (a gear drop), then three upgrades. The neighbourhood's name and "n of N" show on `ui-zone-pill`, centred 4 rows under the walk bar, or under the last active `ui-debuff-bar` (the message strip may cover it), in `font-body` at 2×: the name cream, the count lgrey. The pill's width and height follow both text blocks' measured visible ink, with each centred vertically. The 16×16 icon keys stay for the message strip, the shop and the cards.
- A native 360×24 bar per active debuff sits under the walk bar, drawn in the exact authored palette rather than by stretching the 16px-high raster.
  - Its face is 22px high, followed by a 1px shade and 1px ink edge. The 16px icon precedes the full-size Tiny5 2× name, centred on actual visible ink.
  - Measure every debuff name, active or not; reserve the widest name plus an 8px gap before the 7px duration track with its 5px fill. Current strings put the fill at x = 106 with 249px of room.
  - Face, shade and fill keep the debuff's colours:

    | Debuff    | Face  | Shade  | Fill   | Name           |
    | --------- | ----- | ------ | ------ | -------------- |
    | Muddy     | brown | dbrown | tan    | ink (4.66:1)   |
    | Stinky    | mauve | purple | pink   | white (4.70:1) |
    | Zoomies   | green | forest | yellow | ink (8.41:1)   |
    | Spotlight | blue  | navy   | yellow | white (8.48:1) |

- `ui-dog-card` (120×70) is a navy file card with aligned 36×36 frames for native 32×32 dog and owner portraits. The owner's full name sits on one tan Body 1.75× line centred beneath the portraits. The `ui-heart` `full-dark` and `empty-dark` tags show up to six hearts in two rows on the right. The `empty` card is dslate with the FIRED plate across the dog's photo. `ui-dog-card-warn` pulses at 1 ♥ (`static` with reduced motion). The `heart-loss` overlay fills only `(84,25,28,18)` around the two heart rows. See the [layout guide](layout.md#hudoverlays) for the card's measured placements.
- `ui-owner-tab` pops in centred on a card's top edge when its dog's hearts change or the dog is fired. An owner's quip on the walk uses the same 32×32 portrait as the walk HUD, framed in ink over tan. The portrait identifies the speaker visually and the full owner name precedes the quip as a hidden text prefix for assistive technology. Retain every measured quip row and grow the panel to cover the portrait and text. Icon-only notices keep their two-row cap.

### Choice cards

- The `encounter` and `route` tags have the same chrome. The small frame centres up to two Body 2 title lines on the plain cream band at (2,2), 108×36, above the art window.
- Illustrations are road sprites at 1× on a scrap of the zone's ground, with no walker: a leash runs off the bottom edge. The ground keeps only its paving and joints, with no lane marks or flecks, and a path card's ground has no lone pixels. Each picture has one subject, usually Archie and the one thing he meets, with at most two small accents (hearts, a !, an arrow).
- An encounter in more than one neighbourhood takes a setting that fits each of them: `card-cheese-crates-<option>` sets its crate at a brick shopfront's wooden door over stone paving.
- The thief carries the walker's tip pouch he snatches, a green cloth drawstring pouch with a yellow coin on it, on his road sprite, his cards and `fx-hit-thief`, never the snatchers' grey-brown loot bundle. On the road it dangles by its drawstring from his fist inside his outline, so it never reads as a pickup, and is never smaller than 7×9, so it reads at `@50`.
- A lucky find's popup art (`card-lost-wallet-keep`) shows the one thing found, close up and larger than its road sprite, with no person. `card-friendly-neighbour-take` is the exception: the find is the neighbour. Both pop up over the road with no background, cut out on transparency with no ground or shadow, their sparkles yellow so they read on every road.
- The art window is centred on the card's face: `card-frame` 17,39 77×58 with the 75×56 illustration at 18,40; `card-frame-large` 6,30 154×116 with the illustration at 8,32.
- A path card (`card-zone-<zone>`) samples its road strip to a cross street and repeats its backdrop's sky and scenery in miniature.

### Hits and moments

| Event         | Shows                                                                                                                                                                                                                                                                           |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 ♥           | Owner's `worried` face and `ui-dog-card-warn`                                                                                                                                                                                                                                   |
| Encounter hit | `fx-hit-<encounter>` over the pack; `ui-hit-flash-<colour>` at the edges, in the colours below; the label at 2× on `ui-hit-label`                                                                                                                                               |
| Fee payout    | `fx-coin-fly` from each paid dog's card to the bank; the zone's total in a change chip by the cash                                                                                                                                                                              |
| Firing        | Owner's `fired` face at 2× on `fx-fired-pop` at 2×; the fired line in `ui-quip`; `ui-fired-plate`                                                                                                                                                                               |
| Heart change  | `fx-heart-gain` or `fx-heart-loss` with a signed-number chip, then flight into the affected dog's card; see the heart-notification contract below                                                                                                                               |
| Mover hit     | `fx-bump-big` centred 6px above the struck dog's top opaque row; the dog plays `react` and flashes white twice                                                                                                                                                                  |
| Moving hazard | `ui-warning` and `ui-warning-arrow` at the lane edge about 1s ahead: `pulse` for a crosser, `down-pulse` for a mover coming at the pack, `up-pulse` for one moving off ahead; `ui-warning-wander` over a wanderer                                                               |
| Pickup        | `fx-sparkle` over the pack for a treat or gear drop; for a tip (the most frequent pickup) or a treat that pays cash, `fx-tip-sparkle`, a smaller coin glint played once, its bottom edge 4px above the lead dog's top opaque row, skipped with reduced motion                   |
| Plain hit     | `fx-bump` 6px above the struck dog's top opaque row, the obstacle's debris over it (`fx-debris-leaves` for a hedge or cherry trees, `fx-debris-litter` for a trash can); a dog that dodges (small dogs always; medium and large ones with the Whistle) plays `fx-dodge` instead |
| Puddle        | `fx-splash` on the touching dog's feet; `ui-hit-flash-sky`; walker `stumble`; dogs `react`, then `shake`                                                                                                                                                                        |
| Treat given   | `fx-treat-pop` and the owner's `happy` face                                                                                                                                                                                                                                     |

| Flash  | Encounters                                              |
| ------ | ------------------------------------------------------- |
| amber  | Big screen promo, cheese crates, green bin spill, thief |
| mauve  | Skunk                                                   |
| orange | Porch cat, squirrel                                     |
| pink   | Dropped ice cream, other dog, wedding photo shoot       |
| sky    | Pothole, puddle                                         |

**Heart notifications.** The native 32×32 `fx-heart-gain` and `fx-heart-loss` use a signed Title 2 number (`+1`, `−1`, `+3`) with 4px chip padding. Noncollision changes use the dog that received the change. `heartNoticeLayout` keeps the chip 4px to the right of the pop's visible envelope and clamps it with the sprite.

For collision losses, sample the opaque head of the ordered lead dog before the impact changes the pack. Centre the visible heart and number as one row above that point. The number's chip starts 4px after the heart's visible envelope, its ink inside the 4px chip padding, and the two share an optical centre line. Target a 4px gap from the envelope's bottom to the head, then clamp the frame and chips as a unit within the available bounds. The actual affected dog remains the card-flight destination.

A partial forgiveness keeps the remaining signed loss. Its Body 2 Forgiven chip appears beside the number on the same line. A wholly forgiven collision pairs the heart with the Forgiven caption as its only text and switches loss art to gain art at 120ms.

Retain pause-aware timing, 1200ms staggering for repeated noncollision changes to the same dog, 730ms gain and 820ms loss pops, and the 360ms card flight for actual heart changes. Remove the number before flight. Reduced motion omits flight and shake. Actual losses still play the card's `heart-loss` overlay.

- Collision bursts draw over every road sprite and the pack; contact-debuff effects use the ground layer below the actors. The pack is always drawn at full size, so these effects have no depth variants.
- **Ground debuff effect.** A contact that applies or refreshes a debuff shows one `fx-debuff-<debuff>` under and around the lead dog's feet.
  - **Anchor:** follow the actual first dog in the ordered pack, including when its formation slot is a side; no drawn lead dog means no ground cue. Do not duplicate it under other dogs or the walker.
  - **Placement:** draw each native 60×36 frame at 2× (120×72), following `(feetX, feetY - 1)` with its native anchor at `(30,30)`, displayed anchor at `(60,60)` and origin `(0.5,5/6)`. Its displayed top-left is `(feetX - 60, feetY - 61)`. Draw above ground shadows and below all actors and leashes, clipped to the road viewport.
  - **Timing:** it plays once, 12 frames at 100ms, 1200ms total. With reduced motion, hold frame 4 at the same 2× scale for the full 1200ms.
  - **Shapes:** Muddy has a low wet pool and outward splash fans; Stinky broad low clouds and pink curls; Zoomies thick green rushing crescents and yellow arrow tips; Spotlight a blue pool and yellow rim. They stay at ankle and ground level, leaving heads and bodies clear.
  - **Colours:** the same face, shade, fill and name colours as their progress bar (`DEBUFF_LOOKS` in `art/tools/ui.ts`), with a native 1px ink edge.
  - **Balance:** the visible coloured footprint is even across all four: each peak spans 56 native columns, with substantial bright areas outside the actor silhouette. The first frame already reads as the effect; frames 2 to 7 keep its broad silhouette before it contracts.
  - A prevented debuff shows no cue, and cards use their own feedback.
- **Debuff notice.** Each acquired or refreshed contact debuff shows its native 16×16 HUD icon (`icon-muddy`, `icon-spotlight`, `icon-stinky` or `icon-zoomies`) at 2×, a bare 32×32 image with no plate or inset frame.
  - **Place:** its bottom 4px above the actual lead dog's top opaque row, using the ordered pack's first dog and its drawn head position. Clamp the image to the viewport. Distinct effect kinds keep separate 32×32 boxes with at least 4px gaps, and a new notice of the same kind replaces its earlier one.
  - **Motion:** snapshot that position at spawn: the notice stays in place if the pack moves, never rises and immediately fades over 1000ms in both motion modes. Use the shared `popUpArt` in [`roadBanners.ts`](../src/scenes/run/roadBanners.ts) and `fadeAway` in [`uiKit.ts`](../src/scenes/uiKit.ts), as other art notifications do.
  - **Art:** icons share a plum keyline: Muddy is a brown splash with a sky/blue/cyan drop, Stinky a mauve/purple cloud with three pink wisps, Zoomies a green/forest paw with yellow lightning, and Spotlight a blue/sky lamp with a yellow beam and white pool. Progress-bar and ground-effect colours keep their roles. No duplicate icon raster is exported.
  - **When:** only effects actually received show the notice, ground debuff effect and matching `sfx-debuff-<debuff>`, which plays once for the pack, never per member. Physical feedback for immune contacts remains separate, and cards keep their own feedback.
- **Physical feedback.** Every recorded non-dodged physical bump or contact, including contacts whose effect is prevented, plays its material sound and uses the shared 5px coloured border band with a 1px inner ink keyline and the shared 280ms sequence below.
  - Encounter contacts show a ground splash at the struck dog's feet, under the actors; immune encounter contacts use the exact struck dog and keep the same shared border and shake.
  - Effect-granting contact-minor bumps and debris keep their existing art, anchored at the struck dog's feet at depth 9.5 under the actors; ordinary non-contact bumps remain in the foreground.
  - Coalesce contact physical visuals once per source kind (minor obstacle kind or encounter kind) per rendered frame, and material sounds once per material cue per 100ms.
  - Prevented debuffs add no ground debuff effect, icon badge or matching debuff sound; cards keep their own feedback. Reduced motion uses the static variant below.
- Each `ui-hit-flash-<colour>` pairs a light ink, holding 3:1 or more on the dark roads, with a dark fringe on its inward edge for the light roads. Mauve, under 3:1 on dslate, takes a pink rim (one step up its ramp) on its inward edge.
- With reduced motion a bump or splash holds its peak frame (`fx-bump` and `fx-bump-big` frame 1, `fx-splash` frame 2); debris, shakes and `react` are skipped, and the actor's white flash is one 120ms blink.
- Icon-led message strip lines use one 16×16 cell for a content icon (`icon-bump`, `icon-treat`, `icon-fired`, the debuff's icon, `icon-lucky`, `icon-badge` for a badge earned, `icon-trait-chaser`, `icon-hint`), or an effect icon for gear, a perk or an upgrade. Owner-led quips use the portrait cell.

The shared physical-feedback clock starts at the impact. Border and keyline stay anchored to the screen; only the rendered road and backdrop move. Offsets below are pixels from the undisplaced world, with each axis travelling the 5px border width.

| Time from impact | Border and inner keyline | Rendered world offset                                            |
| ---------------- | ------------------------ | ---------------------------------------------------------------- |
| 0–80ms           | On, fully opaque         | `(5,5)`                                                          |
| 80–120ms         | Off                      | `(0,0)`                                                          |
| 120–200ms        | On, fully opaque         | `(-5,-5)`                                                        |
| 200–280ms        | Off                      | Linear settle from `(-5,-5)` to `(0,0)`, rounded to whole pixels |

The road tint is the same colour at 0.12 alpha during the two on phases and absent during off phases. Promote only the shared border/tint colour: `amber` and `tan` become `yellow`; `cream` and `lightGrey` become `white`; `mauve` becomes `pink`. Keep `cyan`, `green`, `orange`, `pink`, `red`, `white` and `yellow` unchanged. Ground effects, progress bars and `ui-hit-flash-*` strips retain their own colours.

Keep the HUD, border, viewport masks, input targets and logical coordinates fixed. Paint at least 5px of overscan on every side beneath the fixed world viewport, including the settling phase, so no offset exposes an unpainted edge. A new hit cancels prior phase and settling timers, restores `(0,0)` and starts one fresh 280ms sequence; never stack or loop jolts. Cancellation and scene shutdown clear the border/tint and restore `(0,0)`.

With reduced motion, hold one static border, keyline and 0.12-alpha tint for 280ms, then remove them together. Do not displace the world or repeat the flash. Material sounds, contact coalescing, effect acquisition/prevention and card feedback keep their own rules. The source contracts are [`bumpFlash.ts`](../src/layout/bumpFlash.ts), [`bumpBorder.ts`](../src/scenes/hud/bumpBorder.ts) and [`hitFx.ts`](../src/scenes/run/hitFx.ts).

#### Comic words

One word per moment, 2 to 7 letters, readable at 1×, built like the yard sign's letters: flat yellow letters 7 rows tall with 2px stems, a 1px ink ring that also fills the counters and the gaps between letters, and a solid dred shadow 2px down and right. No sprite carries a word: the game sets it in `font-comic`, WOOF! in place of `fx-bark`, DODGE! over `fx-dodge`, and SNIFF!, PHEW! and YOINK! over the `fx-hit-*` bursts. Every `fx-hit-*` opens on an impact frame: an eight-point star in the encounter's colour with a white core. With reduced motion no word shows, and a bark shows `fx-bark`.

### Road movers

- Crossers are side views facing right, mirrored for left. Anything coming down a lane at the pack faces the player (`cargo-bike`, `cyclist`, `jogger`, `kid-on-a-bike`, `minor-scooter`'s `ride`, `pedicab`, `rollerblader`); anything going up a lane ahead of the pack, or slower than the road, is seen from behind (`ice-cream-truck`, `streetcar`, `stroller`, `ttc-bus`). `coyote` steps toward the pack in any direction, so it is three-quarter front, angled right and mirrored for left. `snatch-raccoon`'s `stalk` and `step` are the coyote's creep and lunge on all fours, face on, so a step either way needs no mirroring.
- `brewery-dray`, `cargo-bike`, `crosstown-bus`, `cyclist`, `delivery-cyclist`, `kid-on-a-bike`, `minor-scooter`'s `ride`, `patrol-buggy` and `pedicab` carry a lit headlamp on the front of the bike or vehicle (`headlamp` in `art/tools/road.ts`): a white core 2 design pixels across, 3px from `@75` up and never under 2px, in a 1px cream ring with its corners clear, drawn only over the sprite's own pixels so the silhouette stays as it is. It is white, never gold, so it never reads as a pickup, and the game's light layer starts a headlight cone from it where `shared/lights.json` gives the sprite one (the patrol buggy has none). A tag seen from behind has none.
- Each neighbourhood has its own road objects, drawn in `art/tools/hood_parks.ts` (Cabbagetown, High Park), `hood_markets.ts` (Distillery District, Kensington Market) and `hood_city.ts` (The Beaches, Yonge Street), and its own road people in `hood_people.ts`. Each reads apart from the object it could be taken for:
  - `barrel-stack` is three barrels in a pyramid on a pallet, their ochre heads to the camera in silver hoops, unlike the lone upright `curb-barrel` on the verge and the single dark brown head of `rolling-barrel`.
  - `cargo-bike`'s flower box hides the rider's legs, unlike `cyclist` and `kid-on-a-bike`.
  - `dropped-ice-cream`'s cone lies on its side, unlike `cone`.
  - `fallen-log` is dark ridged bark with a pale ringed sawn end and no legs, unlike the tan slatted `bench` and the green `hedge`.
  - `green-bin-spill` lies knocked over on its front, its lid propped open and a wheel up, scraps and a banana peel spilling out, unlike the upright `trash-can`.
  - `iron-fence-2` and `iron-fence-3` are black iron pickets between ball-capped posts on a pale stone curb, unlike the brick and white newel posts of `porch-steps` and the green `hedge`.
  - `leaf-bag` is a kraft paper yard-waste bag tipped on its side, its mouth flaring past the body in a lit lip round a dark inside and spilling crimson, red and brown leaves, unlike the plastic `green-bin-spill` and the gardener's green wheelbarrow.
  - `little-free-library` is a house-shaped cabinet under a pitched roof with book spines behind its glass door, unlike the flat-topped, painted `curb-utility-box`.
  - `newspaper-box` is three chained boxes in bold colours on a concrete pad, a lane wide, unlike `curb-mailbox`, a single red box under a dome with no window.
  - `porch-cat` is a white calico, unlike the tuxedo `chase-cat` and the ginger `ambient-cat`.
  - `produce-crates` has no awning or posts, unlike `roadside-fruit-stand`.
  - `ttc-bus` has a white upper body, a roof pod and tires and no pantograph, unlike `streetcar`.
  - `volleyball-net-3` is open coal mesh under a white top band between white posts, red and white antennas over the ends and sand underneath.
- `tourist` and `couple` step facing the player like `mail-carrier`.
- `delivery-cyclist` faces the player like `cyclist`, told apart from it and `kid-on-a-bike` by its turquoise box; its `merge` leans the bike and box right about the handlebar, the tire swinging out left and the head upright.
- `segway-tour-rider` faces the player like `cyclist` but stands upright between two tires, told apart from `minor-scooter`'s white helmet by its hi-vis yellow vest and the orange pennant on a whip pole over its shoulder.
- A busker's case holds sheet music and a sign, never coins, which read as pickups.
- `sign-spinner` and `hopscotch-kid` hop a lane at a time facing the player, drawn hopping right and mirrored for left. `hopscotch-kid` is drawn shorter than the adults, as `dropped-ice-cream`'s kid is, and told apart from that kid and `kid-on-a-bike` by its pink striped top, azure skirt and auburn ponytail.
- `stilt-walker` steps facing the player like `couple`, drawn 48×96 so it stands a head and a half over every adult mover; its striped trousers run down over the stilts to the shoes, so no stilt shows.
- `escaped-capybara` and `porch-cat` are side views facing right, never mirrored while they stand.
- `granny-cart-shopper` wanders like `mail-carrier`: drawn facing the player with her cart beside her on the screen right, and mirrored for a step left, as every stepper is. Its red and green tartan cart and long camel coat tell it apart from `strolling-busker`, `food-cart-vendor`'s churro cart and `couple`'s red sweater.
- `squirrel`, `squirrel-dash`, `icon-trait-chaser` and `badge-squirrel` are Toronto's black squirrel (`SQUIRREL_FUR` in `art/tools/road.ts`), lit by `LIT`'s rim. On the road it is small in its 48×48 frame: its body, without the tail, stands about 20px, under the smallest dog's and no bigger than the rabbit's, and its bushy tail, its tip flicked over, carries the silhouette.
- `hen` is a Riverdale Farm hen got loose, a Rhode Island Red (`HEN` in `art/tools/hood_parks.ts`): a crosser drawn and timed like `squirrel-dash`, a little taller, its rust body, plum tail, red comb and wattle and yellow legs reading apart from the black squirrel. It runs flapping, its neck stretched forward, and its raised wing and comb carry the silhouette.
- `ferrets` is a sable and a champagne ferret bounding nose to tail across 2 lanes (`SABLE` and `CHAMPAGNE` in `art/tools/hood_parks.ts`): a crosser timed like `chase-cat`, long and low with masked faces, its arched back carrying the silhouette, unlike the upright ears of `chase-rabbit` and the black squirrel's bushy tail.
- `pull-out` and every `drive` are 4 frames at 100ms and every `ride` 4 frames at 90 to 120ms, tread lines rolling 1px a frame; `pull-out` is drawn pulling right with the right indicator blinking, mirrored for left.
- The warning cues are yellow, ink outlined, 16×16, 2 frames at 250ms.

### Zone celebration

After zones 1 to 3, over the road view dimmed as under a card: the walker cheers at 2× in front of `ui-celebrate-burst` while about 60 `fx-confetti-bit` fall. Text on the bubble and the plate is plum on cream, money forest. With reduced motion there is no confetti and the walker shows `cheer` frame 0 in place.

**Full-scene hero heading.** New-walker welcomes and neighbourhood completion share `font-display` at fixed 3×, untinted: 42px of outlined/shadowed ink and 30px of letter fill. Centre the glyph body at x = 180 ([display centring](#typography)), with a 328px maximum width. Wrap at word boundaries without shrinking. The titles wrap as NEW / WALKER! and WELL / WALKED!. Reserve the 92px ink block y = 44–136: line tops 44 and 94, with 8px clear between their ink. The centred `font-display-cream` subtitle is 1× with 14px ink, starting at y = 146, 10px below the title block. These are visible-ink positions, not font-line origins.

Keep the welcome actor, burst, bubble, greeting, info, rule, tail and action anchors as a coordinated group below the subtitle. Every cheer frame clears the subtitle's ink bottom at 160 by at least 8px: the earliest actor ink is y = 168. The lowest welcome action ends at y = 481, inside the walk view's bottom at 482. Neighbourhood completion keeps its body layout, with actor ink at y = 204 or below. A three-line hero title needs a taller layout; never reduce the role's font size. The layout is in [`celebrationLayout.ts`](../src/hud/celebrationLayout.ts); badge modals, end-summary headings, ribbons, compact banners and firing feedback keep their separate [title roles](controls.md#labels-and-icons).

Mr. B's new-walker welcome uses `walker-mr-b`'s `phone` tag at 2×: his feet stay planted, his head bows and his eyes stay on the phone held at his chest, with a small breath and thumb tap. The starburst and confetti celebrate around him. With reduced motion he holds `phone` frame 0.

## Badges

Result summaries, their owner rows and earned-badge strips follow the [control guide's measured placement](controls.md#sizing-and-spacing).

`badge-<achievement>` medals are 32×32: a ring in the tier colour around a cream face with the goal's emblem (`art/tools/badges.ts`). No two badges share a motif, so all 40 read apart at 1× on the badge wall's cream panel. Each emblem is one object, with no scene or filler round it, and shows only what is in the game.

- Tiers: firsts bronze, mastery silver, collection gold, legend purple with gold studs, silly pink. Legend is the one hardest badge, Legend of the Leash. Silly is the joke tier, earned by mishaps and running gags; pink marks a joke, never a rank.
- Every ring is a base, a shade on its lower right, a light on its upper left and twelve rivets in the shade. The face is flat cream with a 1px tan crescent along its lower right, so the emblem stands on one quiet colour.
- `locked` is in the neutral greys: an ndslate ring (ink shade, nslate light), an ngrey face and the emblem a two-tone ink and ndslate silhouette under a small amber padlock, so a locked badge never reads as silver.

## Animation

- Start picker and Shop selection cues are stationary, and reduced motion keeps them; see the [control contract](controls.md#selection-controls).
- Animation names are the tag names in each sprite JSON's `meta.frameTags`. Keep tag names and order stable; append new tags. A frame-count change shifts later tags and needs matching exports, the same feet anchors and updated render-bound checks in the same change. Leash sockets and the logical collision, formation, pickup and planning geometry stay fixed; measure visual extents separately. Consumers resolve tags instead of hardcoding absolute frame indices. Motion is in whole pixels.
- Walkers are seen from behind: `walk` has 8 frames at 80ms (640ms per stride), `react` 2, `stumble` 4 and `idle` 2 frames, no gear variants. `wave` and `cheer` face the camera at their own cadence, and Mr. B has his `phone` poses.
- Generic human walking uses 8 distinct phases: contact, transfer, passing and return on each side. Keep a supporting foot on its baseline while the other returns; lift and swing the joints instead of translating the whole figure. The generic stride is 400ms (8 frames at 50ms); `couple`, `stroller` and `tour-group` are 640ms (8 at 80ms). Other human walks keep their full-cycle cadence, and bespoke performances, rides, hops and movement signatures keep their own poses and timing. Walking animals have their own gait and timing, not the human pose array.
- Pack dogs are seen from above and behind. `walk` is an 8-frame trot at 75ms (600ms per cycle): diagonal leg pairs transfer weight through distinct planted and returning poses, ears and tails follow the body. All four paws read apart from the coat at native size, including @50; long coats expose toe groups beside the chest and hem, with shaded returning paws instead of extra fur texture. Each breed keeps its proportions, markings, face, portrait and accessories. `pull` leans right and is mirrored for left. `react` and `shake` are 4 frames at 60ms: reactions compress, tuck, land and settle; shakes finish centred over planted feet.
- Every road sprite that stands or waits, depth variants included, loops an `idle` with frame 0 the clear rest pose. Reduced motion shows frame 0. Keep contact, passing, anticipation and recovery visually distinct at full size and at native depth steps; larger frame counts do not substitute for readable poses.

| Idle      | Frames | Timing       | Motion                                                                                                                |
| --------- | ------ | ------------ | --------------------------------------------------------------------------------------------------------------------- |
| Dogs      | 4      | 300ms        | Tail at −1, 0, +1, 0; the body 1px higher on frames 1 and 2, feet planted; the right ear 1px higher on the last frame |
| Obstacles | 2 to 4 | 350 to 500ms | A small event (glint, lid, drip, leaves, hazard lights); rest pose most of the loop                                   |
| People    | 2      | 400ms        | Breathing in the torso and shoulders, feet planted and arms at rest; no rigid whole-body hop                          |

- A performer's idle is its act, at the act's own frames and pace: the buskers strum (4 frames, 150ms), `sign-spinner` twirls its sign (8 frames, 120ms), `stilt-walker` waves (2 frames, 300ms).
- Three other people idle at their own frames and pace: `food-cart-vendor` wipes its counter (4 frames, 250ms), `hopscotch-kid` balances on one foot (2 frames, 300ms) and `volleyball-player` lies where it dove (4 frames, 400ms).
- `cheese-crates` is the one obstacle with no rest in its `idle`: its stink wisps rise a quarter wave every frame, since the smell is what the card is about.

## Depth scaling

Road sprites have redrawn depth variants at the steps in `shared/depth-steps.json`, every 1/16 from 15/16 down to 1/2: `<key>@94`, `@88`, `@81`, `@75`, `@69`, `@62`, `@56` and `@50`, each floor(size × scale + 0.5) with the original's tags, frames and durations, a full 1px outline, and 1px motion kept at 1px. The game draws a sprite smoothly from the smallest of its steps at least its true size, scaled down by at most 1/16 of full size, so it never swaps to a smaller step as it approaches.

`art/tools/pixel.ts` settles every variant as it builds, larger steps first, so no variant is bigger than its ideal (the full size at its scale, rounded half up) or than a larger step, a fill pixel that a row or column it takes out leaves touching transparency takes the outline colour beside it (unless that would take out a 1px feature, such as a sparkle's centre), and its feet line moves less than 1px at a switch (the rules are in `depthSettled`). A set whose variants depend on another set's (`hazards.ts` and `depths.ts`) settles on that set's exports, so after changing either, build both again until neither changes.

One step's cut is pinned (`PINNED_CUTS` in `pixel.ts`): `dog-penny@69` takes out row 27. In her shake frames the collar's and the tag's outlines share one colour, whose count passes the settle's rarity cutoff, so its own choice would cut through her left ear.

## Road strips

- 320×64 (`art/tools/roads.ts`), tiling vertically with no seam: patterns repeat every 64 rows or a divisor of it.
- The base is the zone's road colour (`src/data/world.ts`), so the game's shadow, one ramp step down, matches. Base (shadow): Cabbagetown grey (slate), High Park tan (brown), Distillery District dslate (navy), Kensington Market stone (dstone), The Beaches cream (tan), Yonge Street shale (coal). Every road sprite's light rim holds on shale at least as well as on dslate.
- The only lines along the road are a zone's lane marks, so nothing else reads as an extra lane. Streets (Cabbagetown, Kensington Market, Yonge Street) have four lane dividers at x = 64k−1, 2px wide, one look per zone. Kensington Market paints each divider its own dark colour (`LANE_PAINT` in `roads.ts`: dbrick, navy, fir, plum), each holding 3:1 on its stone, none of them gold, amber or orange, which read as coins.
- High Park is a path: no dividers, and one foot-worn track down the centre of each lane (x about 32 + 64k), ragged and broken, never painted. The Beaches (sand) and the Distillery District (brick in staggered courses) have no lane marks.
- Curbs and verges stay inside the outer 5 to 8px of the strip, clear of the 8px each side of a 48px sprite in its lane.
- Every zone has a start strip: a neutral cross street (near curb, asphalt with a zebra, far curb) on rows 20 to 63 and the zone's strip on rows 0 to 19, so it follows any zone at a fork.
- The rows from the road's far edge down to about y 234 sample the strip shrunk 4×, so lane dashes and texture along the road repeat every 8 rows or more, lines across the road are at least 2 rows tall and low in contrast, fine detail runs along the road, and small texture is spaced irregularly.
- Texture on the road is sparse grit of 2px or more, with no single-pixel specks and no grit lighter than a pale road (Cabbagetown's grey): either shimmers as the road scrolls and competes with the road objects.
- Leaves on the road are never gold, amber or orange, which read as the tip coin: Cabbagetown's are green (moss, olive, dolive).
- Joints and seams across the road repeat every 32 rows (`SEAM_PERIOD` in `roads.ts`) or not at all: the road scrolls up to 11 px a frame at 30 fps, and a shorter period strobes, its motion seeming to stall or reverse. Paving with joints across the road staggers its joints along it, so none runs past one course.

### Verges

The game draws the verge beside each road: the curb, any strips, the sidewalk or paving with a seam across it every `seamEvery` road px, then the lawn. `seamEvery` is 32 on every verge, as the road's joints: a shorter period strobes as the road scrolls, and far rows, which each cover up to 6 road px, draw a seam on nearly every row, a dark band. They are `VERGES` in `art/tools/backdrops.ts`, keyed by art id with colours by `K` name; `backdrops.ts build` and `verges --write` write them to `shared/verges.json`, which the game reads, and each backdrop's approach rows paint the same verge.

| Neighbourhood       | Verge                                                                               |
| ------------------- | ----------------------------------------------------------------------------------- |
| Cabbagetown         | Stone sidewalks and olive lawns                                                     |
| Distillery District | Brown pavers in dbrown courses                                                      |
| High Park           | Pine woods with bark patches                                                        |
| Kensington Market   | Near-black walnut paving in coal joints behind a driftwood curb and a dstone gutter |
| The Beaches         | Driftwood sand                                                                      |
| Yonge Street        | Dslate pavement                                                                     |

Dots on the paving are single pixels that shimmer as the road scrolls, so they cover 6% or less of it.

A verge's base is a mid tone or among the darkest, by how an ambient person or lawn animal holds 3:1 on its edge pixels (opaque pixels beside a clear one):

- **Mid tones** (stone, olive, brown): 87% or more of them hold.
- **Driftwood and grey:** all of them hold.
- **The darkest** (pine, bark, dslate, walnut): the outline does not hold, and the light rim or fill just inside it holds on 59% or more.
- **A tone between them** (brick, dbrown, dolive, dstone, ash, mauve, slate, violet) holds neither, so it is kept to curbs, strips, seams, flecks and Cabbagetown's mown stripes.

**Lights.** Lights are additive glows the game draws over the road, the backdrop's approach and the shadows, under every sprite (`shared/lights.json`, which art writes). Verges carry no lights.

- **Shape:** each def is an `ellipse`, `band` or `cone` `width` by `height` px at full size in a palette `colour`, with 1 to 3 hard `rings`, outermost first, each inside the last and brighter. Each pixel adds its innermost ring's `strength` of the colour, so the ground's seams and dots show through and a light never reads as a mat or a puddle.
- **Placement:** a sprite carries its lights in `attach`, set out as for a prop on the road's right (a prop on the left mirrors them), each limited to its `zones` and pulsing with the sprite's idle where it lists a `pulse`. A cone shines from a lit pixel of its sprite, its bulb.
- **Ground:** light reads best on dark ground (Yonge Street's dslate and shale, Kensington Market's walnut, the Distillery District's dslate road). On mid and pale ground it reads as a stain, so Cabbagetown's lamps take a softer pair and High Park and The Beaches, by day, take none. Kensington Market's mid-grey stone road is the exception for headlamps: its riders take `rider-headlamp-stone`, `rider-headlamp`'s cone a little stronger, so the beam still shows on stone.
- **Colour:** glows are amber, never cream or gold, which read as grey or khaki wedges on dark ground; tail lights are red.

| Source                                              | Neighbourhoods                                          | Light                                                                   |
| --------------------------------------------------- | ------------------------------------------------------- | ----------------------------------------------------------------------- |
| Street and gas lamps                                | Each that has them                                      | A pool under the bulb and a beam from the bulb across the road          |
| Shopfronts                                          | Kensington Market                                       | Window light spilt onto the paving                                      |
| Riders                                              | Distillery District, Kensington Market and Yonge Street | A headlamp cone ahead                                                   |
| Taxis, buses, streetcars, trucks and the parked car | Kensington Market and Yonge Street                      | A red wash behind                                                       |
| `brewery-dray`                                      | Distillery District                                     | An amber beam ahead from the headlamp and a red wash from the rear lamp |
| `crosstown-bus`                                     | Yonge Street                                            | The same as `brewery-dray`                                              |

## Roadside

The verges stay clean: bare lawn or paving beyond the sidewalks with the odd prop. `art/tools/roadside.ts` draws the props and holds the per-zone placement table (`PLACEMENT`), which `roadside.ts table --write` (and `build`) writes to `shared/roadside.json` for the game.

- Sprites are `roadside-<name>`, with `@94` to `@50` variants, laid out on a design grid and drawn at 1.5×. They are front elevations, never flipped, outlined with `roadEdge` and no light rim.
- Each prop has one `idle` tag: a still frame, unless it has a light or a flag (a street lamp's lenses fade off and on, a gas lamp's flame dips, a shop sign or a pay station's screen dims, the Leuty's flag ripples). That loop runs 2 to 5 s with frame 0, the rest pose, holding most of it, and steps away and back in 3 or 4 drawings over 2 s or less: colour steps in 2px clusters, never a hard blink, never brighter than the rest pose, and nothing that reads as a coin or a pickup's sparkle, so the verges never pull the eye from the road. The game starts each placed prop at its own point in the loop, and reduced motion holds frame 0.
- The Beaches' umbrellas and chairs come in three colourways, apart from the yellow and white umbrella on `lifeguard-chair` and the red and white one on `beach-umbrella`: blue (azure and white), coral (turquoise and pink) and green (green and yellow). Each colourway is its own key, `roadside-beach-umbrella-<colourway>` and `roadside-beach-chair-<colourway>`. A roadside umbrella stands alone, or with a chair, and leans left; `beach-umbrella`, the road object, leans right, and is set up as someone's spot with a mound of sand, a striped towel and a cooler, and takes the road objects' lit rim.
- A prop never reads as something on the road: no person, no animal on the ground, no coin or bone, and each differs from the road object it could be taken for:
  - The fruit stand has no wheels, unlike the fruit cart.
  - The ice cream stand has no wheels, unlike the ice cream bike and truck.
  - The transit stop has no shelter.
  - The mural wall's dog is a flat painting framed by brick piers.
  - The street lamp lights both ways, since a prop is never flipped.
  - The café patio is a table between two chairs on no wheels, unlike the hot dog cart under its umbrella.
  - The beach chair is a low folding chair, unlike the lifeguard chair's tower.
  - The shopfronts' clothes hang behind their window glass, unlike the clothing rack out on the road.
  - The mailbox is one domed box with no window, unlike the row of newspaper boxes.
  - The utility box is a flat-topped painted cabinet on a footing, unlike the round green trash can.
- Each side has a slot every 140 road px, slot n at z = 140n. With m = n − offset (left 0, right 1), an even m is a lot and an odd m a gap, and k = floor(m / 2); a side takes gap (gapStart + k) mod 6, left gaps starting at 0 and right at 2, and lot (lotStart + k) mod the zone's lots.
- Gap 3 holds the neighbourhood's own prop and gap 0 its tree or landmark, so each side has a gap prop every 6 slots and over both sides one stands every 420 px. The Distillery District leaves gap 0 empty, so its gap props stand half as often.
- Kensington Market, The Beaches and Yonge Street run 12 gaps (gap (gapStart + k) mod 12):
  - **Kensington Market:** `shopfront-violet` in gaps 0 and 9, `shopfront-ochre` in gap 6, `fruit-stand` in gap 3, `cafe-patio` in gaps 1 and 7 and `mural-wall` in gaps 4 and 10.
  - **The Beaches:** `leuty` in gaps 0 and 6, `dune-grass` in gap 3 and `ice-cream-stand` in gap 9, and its beach props in the rest but one between each pair (gap 1 a blue umbrella with a blue chair, gap 4 a coral umbrella, gap 7 a green umbrella with a green chair, gap 10 a coral chair). A chair beside an umbrella stands 12 px nearer, on its road side, under the canopy.
  - **Yonge Street:** `transit-stop` in gaps 3 and 9, gap 0 empty, so its gap props too stand half as often.
- The lots hold the lamps, at a fixed rhythm: each side has a lamp every `every` lots, evenly, and the right side's stand an odd number of slots after the left's, since its lots stand on odd slots and the left's on even ones: halfway (`every` slots) for an odd `every`, `every` − 1 for an even one. `gas-lamp` (Cabbagetown, the Distillery District, Kensington Market) stands every 2 lots: 560 px apart on each side, the right side's 140 px after the left's, so over both sides they stand 140 and 420 px apart in turn. `street-lamp` (Yonge Street) stands every lot: 280 px a side, one every 140 px, alternating sides. Every other zone has one empty lot.
- Every frame's inner edge is at across 212 or more, past the sidewalk's outer edge at 208. No prop stands within a zone's start strip.
- Curb props are `curb-<name>`, drawn the same way: small street furniture on the sidewalk or paving, each frame wholly inside the zone's curb band (from 2 road px past the curb or its strip to 2 px inside the sidewalk's outer edge; paving out to the screen's edge counts as a 44 px sidewalk). Each stands at the band's middle, half a slot (70 px) further than the lawn props, and on each side every other slot holds one, the zone's own in turn (Kensington Market's three, every other zone's two), the sides alternating, so over both sides one stands every 140 px. High Park's lawn starts at the curb, so it has none. None reads as a road obstacle: no trash can, cone, bench or fence.
- Free-standing props take the road objects' ground shadow in the zone's `shadowColour`, a darker tone of its lawn or paving.

| Neighbourhood       | Gap 0              | Gap 3           | Lamps                    | Curb                                  | Shadow |
| ------------------- | ------------------ | --------------- | ------------------------ | ------------------------------------- | ------ |
| Cabbagetown         | `tree-maple`       | `tree-maple`    | `gas-lamp`, every 2 lots | `hydrant`, `urn`                      | dolive |
| Distillery District |                    | `love-lock`     | `gas-lamp`, every 2 lots | `barrel`, `bollard`                   | dbrown |
| High Park           | `tree-oak`         | `hot-dog-stand` |                          |                                       | fir    |
| Kensington Market   | `shopfront-violet` | `fruit-stand`   | `gas-lamp`, every 2 lots | `bike-ring`, `utility-box`, `mailbox` | ink    |
| The Beaches         | `leuty`            | `dune-grass`    |                          | `rope-posts`, `life-ring`             | stone  |
| Yonge Street        |                    | `transit-stop`  | `street-lamp`, every lot | `pay-station`, `bike-ring`            | navy   |

## Ambient

People, traffic, lawn animals and sky movers that pass by with no collisions and no card (`art/tools/ambient.ts`), outlined with `roadEdge` and lit with the rim on their dark parts. Side views face right; the game flips them to go left. The sky movers fly far back across a neighbourhood's sky, outlined in ink, with no depth variants. A sprite that rests has its `idle` first. Each differs from the road sprite it could be taken for: the cyclist's colours from `cyclist`'s, the bus (side on, on tires, with no pantograph) from `streetcar`, the lawn animals from the chase animals, and the pedestrian carries nothing and walks no dog, so it never reads as an owner, a walker or a hazard.

## Backdrops

Backdrops are 360×158 on screen rows 40 to 197 (`art/tools/backdrops.ts`); band row y is screen row 40 + y. The band, its approach rows and the camera come from `shared/export/layout.json`. The street ends at a T-junction: the approach rows continue the road's projection (in play the road surface scrolls over them), and above them runs a flat cross street, beyond which the far side faces the camera. The tool's docstring lists the rows.

- The debuff bars and the message strip lie over the band's top rows, so the sky above band row 45 is one flat colour and each neighbourhood's main read stays below the strip. Any neighbourhood's skyline may rise above band row 45, under the bars' and the strip's opaque plates, where scenery that rises into the strip still reads half covered:
  - **Cabbagetown:** the old trees, the Necropolis chapel's spire and the far downtown towers, the CN Tower among them, with its first stars above them.
  - **Distillery District:** the chimney stack, rooftop water tower and dim glass condo towers behind the old brick, with every sign below the strip.
  - **High Park:** the oaks, far ridge and clouds.
  - **The Beaches:** the two high clouds and the tall trees at its ends, the trees still reading as trees with the strip over their crowns and the R.C. Harris plant's roof below the strip.
  - **Yonge Street:** the skyline, moon and stars.
- Darkness varies: The Beaches bright and open, the Distillery District at golden hour, High Park under a clear blue sky, Cabbagetown at dusk, Yonge Street an evening downtown and Kensington Market darkest, a Pedestrian Sunday at twilight.
- The CN Tower is huge and close on Yonge Street's skyline, the tallest structure in the city: its antenna runs off the band's top over the SkyPod and its window ring, the main pod, 43 wide with its lit window rings in 2px clusters, sits near the top, and the shaft flares from 9 columns under the pod to 29 at the street, widening faster toward its foot as the real tower's three legs do. The other towers step up toward the top third below the pod, and those either side of its shaft stay low.
- Yonge Street's night is lit in big, clean shapes, never speckle: windows in 2×2 blocks lit in runs along each floor, the 2× LIVE! screen and its ad screens, a WOOF! screen on the glass tower at the left, 2px marquee bulbs (the EATON CENTRE sign, the ELGIN blade, the SHOW marquee), the street's glow a ramp step up the towers' feet, and each lit podium's light on the far sidewalk. It is seen from far off: building masses, lit window runs, screens and signs, with no doors, shopfronts, awnings or people; the Eaton Centre is one huge glass mall under its galleria vault, with no entrance.
- Houses on the far side are slim, about as tall as they are wide, under a gable that rises about a row for each column it narrows, past 2px eaves. Light comes from the top left: the roof's left edge a ramp step lighter, the wall's right 3 columns a step darker. Trees, hedges and side yards fill the gaps, and the end houses run off the band's edges so the street carries on. Houses further back are smaller and show between the near roofs.
- Kensington Market's far side is a worn row of two-storey Victorians turned shops: paint a step darker and greyer than the brights (`WORN_WALL`, `WORN_ROOF`), no green wall or roof, sun-faded awnings, 2px soot streaks and a dirty band along each wall's foot, hydro poles with 2px wires, and throw-ups drawn in 2px strokes. Empty crates and vintage rails stand out front; no plants.
- Kensington Market's laneway murals at the band's edges are painted a ramp step darker than `MURAL`, so they sit behind the shopfronts.
- The approach rows carry no static scenery. The near corners and the stub's verges show only their ground (lawn, paving, sidewalk and curb, as the verge paints them): the game's road begins there and its items spawn over them, so no perch, ornament, tree, lamp, bench, sign or other prop stands there. Everything static stands at or beyond the cross street, and no static vehicle stands on it: the ambient traffic drives there, so a jam (Yonge Street's side street) stays beyond the far sidewalk.
- A backdrop never shows its own neighbourhood's name: the walk's pill names it. Nor does its path card's art, whose label names it.
- The end screen's cottage has four-pane warm sash windows, the neighbouring houses have varied room lights and defined bay ledges, and its moss and olive lawns stay quiet behind the returning pack and waving owners.

## Skies

- Each neighbourhood has its own sky, flat above `CALM` (70 rows over the far side's ground row) but for the scenery that rises into it (Backdrops). Ink edges hold 3:1 or more on every neighbourhood's sky colours but Kensington Market's violet (2.82:1) and purple (2.03:1), and Yonge Street's dslate (1.89:1) and purple, where a sky mover reads by its fills.

| Sky                                   | Bands or colours                                                     | Where                                          |
| ------------------------------------- | -------------------------------------------------------------------- | ---------------------------------------------- |
| Cabbagetown (dusk)                    | lilac, pink, peach, gold bands; a crescent moon and the first stars  | `backdrop-cabbagetown`, `screen-end` (no moon) |
| Distillery District (golden hour)     | peach, orange, amber bands; a sun low over Trinity Square, gulls     | `backdrop-distillery-district`                 |
| High Park (deep clear blue)           | azure over sky, white clouds                                         | `backdrop-high-park`                           |
| Kensington Market (twilight sunburst) | flat purple rays over violet from the end of the street (`sunburst`) | `backdrop-kensington-market`                   |
| The Beaches (late afternoon)          | gold over yellow, two high clouds, small low clouds and gulls        | `backdrop-the-beaches`                         |
| Toronto at night                      | navy, purple, mauve bands; a crescent moon, stars in the navy band   | `screen-loading`                               |
| Yonge Street (evening)                | slate, dslate, purple, mauve bands; a full moon and stars            | `backdrop-yonge-street`                        |

- A zone card repeats its backdrop's sky, bands and sun included.
- Banded skies are hard-edged horizontal bands of flat colour (`bands`), each 0.7 times the height of the band above it. Above each seam the lower band's colour runs a 1-row line 2 rows up, and another 5 rows up on a band 12 rows or taller. No gradients, no dither.
- The sun is a flat yellow disc (`sun`) whose lower half is cut by horizontal gaps that widen toward the horizon; it sits over the orange band, so the gaps hold against the yellow.
- Scenery against a band never shares its colour, and bands belong to skies only: never on sprites, UI or the road.

## Sound

- Soft chiptune: square, triangle and pulse waves and filtered noise through gentle low-pass filters, short envelopes, nothing harsh. A bright voice takes a second low-pass, so little energy reaches above 4 kHz.
- Hits and pickups under about 0.6s; `sfx-fired`, `sfx-badge`, `sfx-new-best` and `sfx-zone-done` up to 2s.
- Clear on phone speakers: nothing shrill above 4 kHz, short tails. Each effect says what happened and differs from the others.
- Effects carry their energy above 300 Hz, where a phone speaker plays, and sit in one phone loudness band (`EFFECT_LUFS` in `sounds.ts`), with `sfx-fired`, `sfx-badge`, `sfx-new-best` and `sfx-zone-done` 2 LU louder, the minor `sfx-bump` and `sfx-dodge`, which repeat, 3 LU quieter, and `sfx-heart-lost` 1 LU quieter.
- Each neighbourhood has its own walk loop (`music-<zone>`), 24 to 36s of whole bars and whole 1024-sample AAC frames, seamless, at one integrated phone loudness (`MUSIC_LUFS` in `sounds.ts`, -19 LUFS after the effects' 300 Hz high-pass), so switching neighbourhoods doesn't jump on a phone. A loop has a clear melody over at most 3 or 4 pitched voices at once, percussion no denser than eighths for long stretches, and no fatiguing hi-hat, so it stays pleasant over an 8-minute walk.
- Contact-debuff sounds are short material cues at the shared phone loudness: wet mud, soft gas, a rising rush and a brief focus ping. Each plays once on the visual onset for the whole pack, with the effects volume and mute settings.
- Files: effects under 50kB, music under 1MB, peaks below −1 dBFS after encoding, silence at both ends.
