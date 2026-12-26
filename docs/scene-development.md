# Scene development

Virtual Library has nine scenes: `heritage`, `gothic`, `modern`, `renaissance`, `deco`, `foundry`, `lunar`, `arkship`, and `alexandria`.

Make reusable scene changes in the clean repository first. Keep each change in a focused commit so a private downstream can apply that commit without importing unrelated work.

Use the [room tour](room-tour.md) to compare arrival views and walk past each landmark. Check the reverse view and the ceiling as well as the entrance.

## Find the source of an object

Do not begin by editing a `.glb` or `.blend` file. First locate the layer that owns the object:

| Layer | Source | Typical contents | Rebuild models? |
| --- | --- | --- | --- |
| Runtime furnishings | `src/worlds/RoomDetails.tsx` | Chairs, benches, lecterns, stools, papers, side tables, tool carts | No |
| Generated architecture and set dressing | `scripts/blender/build_worlds.py`, `scripts/blender/rooms/<world>.py` | Walls, floors, built-in tables, columns, fittings, semantic anchors | Yes |
| Dynamic React scene elements | `src/worlds/AssetWorld.tsx`, `src/worlds/RoomDetails.tsx`, `src/worlds/*Exterior.tsx`, and the individual world module | Animated exhibits, practical lights, exterior effects, code-generated geometry | No |
| World behavior and placement | `src/worlds/registry.ts` | Spawn point, walkable bounds, obstacles, shelf bays, lighting, asset cache revisions | Only when referenced assets change |
| Shelf construction and occupancy | `src/worlds/bays.ts`, `shared.tsx`, `caseShading.ts`, `reserve.ts` | Case dimensions, contact shadows and storage in unused rows | No |
| Shelf access | `src/worlds/layout.ts`, `shelfCollision.ts`, `guidedWalk.ts` | Book positions, unobstructed views, walking and camera routes | No |

Search by the visible object name, component name, or world function:

```powershell
rg -n "ChairCluster|ModernBench|GothicLectern|ToolCart" src/worlds
rg -n "modern_arm_chair|Reading table|build_modern" scripts/blender/build_worlds.py
```

The editable `.blend` files under `art-source/worlds/` contain local asset paths and stay out of version control. The command-line generator creates a missing working file and leaves an existing one alone. It always rebuilds the raw models from the Python sources. Record permanent edits in those sources so other contributors can reproduce them. Use a fresh checkout for a fresh set of editable scenes.

The generator works in metres with Y up and +Z toward the entrance. Each room's `furnish(workshop)` function can add grouped fittings to its structural shell. The shared profiles in `scripts/blender/atelier.py` generate real meshes with per-vertex pigment. Reuse a batch for parts with the same finish to avoid one draw per moulding. Keep silhouettes, railings and supports in the base model. Reserve `detail=True` for close-up work such as relief carving. Preview both tiers with the runtime lights and furnishings.

## Example: remove runtime furniture

To remove the two lecterns from Gothic Nocturne:

1. Open `GothicDetails` in `src/worlds/RoomDetails.tsx`.
2. Remove the two `GothicLectern` elements.
3. Remove or reposition dependent chairs and paper only when that is also part of the intended design.
4. Inspect `gothic.obstacles` in `src/worlds/registry.ts`. The current lecterns do not have their own obstacle, so no collision change is required.
5. Run the standard verification commands below.

This is a source-code-only change. Do not rebuild Blender assets, and do not change the world asset cache revision.

## Rebuild the architecture

For example, a change to the Heritage mantel belongs in `scripts/blender/rooms/heritage.py`. Its backing, anchor positions and collision markers live in `build_heritage()` in the main generator. If the hearth depth changes, keep both its `add_collider(...)` bounds and the runtime `obstacles` in `src/worlds/registry.ts` in sync.

Use Blender 5.3 with a fresh background session. This example uses PowerShell.

```powershell
pnpm install --frozen-lockfile
pnpm assets:fetch
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" `
  --background --factory-startup --disable-autoexec --python-exit-code 1 `
  --python scripts/blender/build_worlds.py `
  -- `
  --root (Get-Location).Path
pnpm assets:optimize
pnpm assets:sync-transforms
pnpm assets:optimize --validate-only
```

For a single room, add `--world heritage` after the root argument and run `pnpm assets:optimize --world heritage`. The optimizer checks all nine published bundles and needs raw exports only for the selected rooms. Repeat `--world` to select several. The full transform synchronization command expects all the raw models. Run the final validation command after synchronization to refresh the manifest sizes and hashes. Validation alone works in a fresh checkout with Git LFS assets and leaves the model files unchanged.

The exporter updates Blender's dependency graph before preserving world transforms and parenting objects for glTF orientation. Keep this update: newly created empty anchors otherwise export at the origin. Check composed glTF node transforms, including parents, when testing shelf positions and facing.

Commit the authored source and its required derivatives:

- `scripts/blender/build_worlds.py`
- `public/worlds/assets/models/<world>-cinematic.glb`
- `public/worlds/assets/models/<world>-lite.glb`
- `public/worlds/world-assets.json`
- any intentionally changed material or provenance manifest

Never commit `.asset-cache/` or `*.raw.glb` files.

When a runtime model, environment, backplate, or art asset changes, update that world's `assets` entry in `src/worlds/assetRevisions.json`. Use a new descriptive revision such as `20260811-modern-furniture`. Vite injects this same manifest into the boot document, so the first preload and runtime loader always agree. Runtime-only changes are covered by Vite's hashed JavaScript bundle and do not need an asset revision.

## Navigation and shelf safety

Before accepting a furniture change, check these contracts:

- `SPAWN`, `SHELF_BAY_00` through `SHELF_BAY_08`, and their clearance anchors must remain present in both model tiers.
- The spawn point must not be inside new furniture.
- Every shelf must remain reachable and readable.
- A complete shelf case, including its base and trim, must not intersect an entrance frame, portal, grille, window return, column, or wall reveal.
- Keep a continuous service lane from 0.6 m to 2.8 m in front of every shelf face; movable furniture should include at least 0.35 m of visual clearance from that lane.
- Removed furniture must not leave an invisible obstacle in `src/worlds/registry.ts`.
- New solid furniture that blocks walking needs a matching obstacle rectangle.
- Test both cinematic and lite quality because the Blender `BASE` and `DETAIL` collections produce different tiers.
- Inspect each scene in a full panorama, including the entrance and any exterior visible through windows. A spawn-point screenshot alone is not sufficient visual QA.

Renaissance roof dimensions live in `src/worlds/renaissanceArchitecture.ts`. The square soffit, circular drum and faceted dome must physically overlap in both tiers; keep the ray and triangle-overlap checks in `refinedRooms.test.ts` when adjusting them.

If an asset-contract test describes the old intentional furniture count, update the narrow assertion in `scripts/world-assets.test.mjs` to describe the new intended invariant. Do not weaken unrelated anchor, validation, size, provenance, or remote-URL checks.

## Preview and baseline images

When the scene change is visually meaningful, capture an approved current view and replace:

- `art-source/previews/<world>.jpg` for the World Atlas view, then run `pnpm assets:previews`.
- `art-source/baselines/mobile/<world>.jpg` with a 390 by 844 mobile capture.

If the Atlas preview changes, also update that world's `previews` entry in `src/worlds/assetRevisions.json`. Preview and baseline images are Git LFS assets. Capture the default Auto appearance at normal brightness, without a selected book, debug overlays, or personal content.

## Verify and commit

Run from the clean repository root:

```powershell
pnpm test
pnpm build
pnpm perf:budget
git lfs fsck
git status --short
```

Visually inspect the changed scene at cinematic and lite quality and verify walking, shelf interaction, World Atlas entry, desktop layout, and mobile layout. Then commit only the focused shared change. After it passes CI and is merged into clean `main`, downstream repositories can apply that exact commit.
