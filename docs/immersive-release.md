# Immersive rooms and faster arrivals

Each room opens with its architecture, furnishings, shelf labels and collection in place. Auto is the default quality. Cinematic is available in display settings. The [2.0 film](media/virtual-library-v2.mp4) compares the rooms against their original appearances. See the [release notes](releases/2.0.0.md) for scene times and measurements, and the [room tour](room-tour.md) for a route through the nine rooms.

## Loading and rendering

- Keep one renderer across room changes and prepare the assembled room's shaders before the first complete frame.
- Remove the extra timed reveal after readiness. Measure stages and actual renderer submissions so later work can distinguish loading from frame cost.
- Share tuned model materials, retain a bounded source-model cache, and stop continuous rendering while reading or when the page is hidden.
- Reserve shadow maps, HDR environments and post-processing for Cinematic. Thin glazing retains its reflections in every mode without a second full-scene transmission pass.
- Choose a portrait or landscape preview before the app starts. Generate early requests and runtime URLs from one asset-revision manifest.
- In Auto, use measured frame times to adjust resolution. Every room has diffuse light from its sky, floor and walls.
- Prepare the detailed Cinematic model while the compact room remains walkable. Swap the models after texture upload and shader preparation.

## Room changes

| Room | Changes |
| --- | --- |
| Modern Archive | A cobalt wind sculpture turns over a planted court. Ripples break up the pavilion reflection. Only the courtyard layer is drawn into the small reflection target. |
| Heritage Oak | A tufted chair pair, fountain pen and spectacles flank the banker lamp. Rain streaks across the high windows. Split elm, coals and a small volume of flame sit behind the guard. |
| Gothic Nocturne | Candlelight catches the carved standards. The stained glass casts a patch of color across worn, lightly cracked marble. A chained celestial atlas sits below the rose, opposite two views of the moonlit valley. |
| Renaissance Scriptorium | The fountain streams disturb the water below. Beyond the terrace, vines and cypresses sway as butterflies move among the flowers. |
| Art Deco Athenaeum | Four clock faces read local time around the revolving register. The floor catches the chandelier light. Coffee and pull-chain lamps sit beside the chairs. |
| Neon Foundry | Hot steel travels on paired tracks beyond the windows. Mill lights reflect on the rails while the copper separators vent steam. |
| Lunar South Pole Archive | A survey rover follows the ridge with work lights, moving wheels and a ground shadow. A reflector tracks above the solar array. Clouds turn on Earth. |
| Arkship Memory Gallery | The passenger almanac charts a voyage from Sol to Epsilon Eridani. A courier overtakes the gallery and a ringed planet gives way to deep space. |
| The Alexandrian Mouseion | Loaded quays, palms and mooring lines frame the colonnade. Sailboats disturb the water, a moored craft rocks and gulls wheel over the harbor. A lotus ceiling and individually set mosaic tiles frame the weathered paving. |

The room models and animated details are original project work. The windows reuse the existing backplates. Exterior and lighting effects use procedural shaders and local geometry. The new Gothic lectern has a collision marker. Each case still has 70 book slots and clears its archive boxes or drawers at 35 books.

## Reading and exploration

- A one-book collection offers direct **Read**, **Find on shelf**, and import actions.
- Mobile contents opens above the article without shrinking it. Closing the drawer restores the full reading view, and heading jumps close it on narrow screens.
- Reader, room notes, and display settings contain keyboard focus and restore it on exit. Search shortcuts stay inside the reader while a book is open.
- Search snippets are cropped around their actual match.
- Settings expose quality, volume, room-motion pause, return to entrance, and short room notes. Procedural spatial ambience is optional and pauses while reading or when the page is hidden.
- Quiet exploration has a visible way back. Atlas room names remain visible without hovering.

## Verification and limits

Use the commands and visual protocol in [scene development](scene-development.md) and [performance](performance.md). Current Atlas previews use the default Auto view at normal brightness. Mobile baselines are 390 by 844 pixels with the neutral starter guide.

Local browser timings are diagnostic evidence, not a guarantee for another device or host. Cinematic still requires substantially more rendering work and data. A release should also receive a real-phone touch/landscape pass and cold/warm measurements on its intended host.

Check moving and paused views side by side from a fixed camera. Walk toward the outdoor openings and look back into the room. A second approach at an angle helps reveal objects that separate from moving assemblies or sit above their supports.

## Publication rehearsal

Rehearse publication from a fresh Git LFS clone with no generated collection files. Confirm that the neutral starter guide is the only bundled book, build and enforce the byte budgets, inspect the resulting images, and review the exact refs and LFS objects intended for publication. An ignored file can still exist in older history; a clean current checkout alone does not establish a clean release history.

The software dependency lock includes the patched `fflate` resolution used by `three-stdlib`. The reusable application includes the static catalogue and browser import providers. Collection-specific service adapters belong in downstream editions.
