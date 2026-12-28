# Performance optimization cycle

## From the preview to the first frame

1. The browser reads the saved room and display preferences. It chooses a portrait or landscape view and requests the catalogue, compact model and only the material maps that room uses. The loading panel stays in place while the application starts. Catalogue-only mode requests the preview without starting WebGL.
2. The catalogue, the 3D renderer and the selected room module load concurrently. The compact model starts decoding as WebGL creates its context.
3. The application assembles the architecture, furnishings, exterior, lights, shelves, labels and collection behind the preview. The final progress step is reserved for the first rendered view.
4. The renderer [prepares materials](https://threejs.org/docs/pages/WebGLRenderer.html#compile) for the correct camera, lights and render target. The museum pool has its own reflection camera. Where available, [parallel shader compilation](https://developer.mozilla.org/en-US/docs/Web/API/KHR_parallel_shader_compile) keeps the loading interface responsive. Leaving the room cancels readiness checks.
5. The first complete frame opens navigation. A slow-loading room still permits catalogue browsing. If a required asset fails, Retry clears the failed request and keeps the reader and the local collection intact.

Auto, Lite, Balanced and data-saving sessions use the compact model throughout. Lite uses smaller versions of the original artwork and panoramas at the same framing. The full versions remain available in Balanced and Cinematic.

Cinematic starts the higher-detail download after the compact room is visible and a short idle window has opened. The second model prepares its own materials out of sight. Texture uploads share time with navigation. The renderer switches both models in one commit, preserving their original translucency, pose and lighting. A failed optional download leaves the room usable.

All tiers use the same physical fixtures, directional daylight, contact shading and window light. Thin glazing uses view-dependent reflectance without another full-scene refraction pass. Cinematic adds shadow maps and, where appropriate, HDR reflections and screen-space effects. The HDR environment is ready before entry.

In Auto the renderer measures frame times separately for each room. Smooth high-density displays can step up to 1.75 device pixels per CSS pixel, with separate pixel budgets for Lite and Balanced. A data-saving connection or a constrained device skips that increase. Two slow sampling windows reduce resolution without downloading another room. Changing the quality level manually uses the same preparation gate as a room transition and restores the camera.

A diffuse light probe combines skylight with colour reflected by the room's main materials. Its nine spherical harmonic coefficients are calculated once per room and quality level. The light responds to surface orientation without an extra scene pass or texture download.

The static build writes gzip copies of immutable JavaScript, styles, WebAssembly, room models and HDR environments beside their originals. The bundled server negotiates the encoding at the original URL. The byte budgets check that decompressing every model restores its exact original contents.

Compact startup models keep 512px source resolution but use native WebP texture decoding to minimize both transfer and time-to-first-room. Complete models retain 1024px GPU-compressed KTX2 textures for steady-state visual quality and memory efficiency.

Alexandria and the two space rooms render their Cinematic lighting and detailed models directly, without the screen-space effect chain. The full-model walkthrough produced saturated frames with that chain in the two space rooms; direct rendering follows Alexandria's existing policy. Procedural contact shading remains available in these rooms.

On the initial visit, timing starts at navigation so that even early preloads count. Later room, quality and retry transitions start their own clock. The loading screen reports real aggregate progress for code, architecture, collection, and lighting stages. The document's `data-room-profile` records stage timings, resource totals, and observed main-thread long tasks for the current transition. It contains no book text or request URLs. These figures overlap and must not be added together as independent costs. Long-task entries arrive asynchronously, so this snapshot can omit work still executing in the presentation frame; use a browser performance trace for a complete CPU breakdown.

The canvas exposes measured draw submissions across all passes, triangles, geometry/texture/program counts, frame-time p95, FPS, quality, model tier, renderer identity, and atlas telemetry. Steady-state sampling begins after presentation and excludes the first resumed frame. Profile only a visible, unoccluded test session and record the browser, GPU, viewport, cache state, and quality; background scheduling is not a production performance benchmark.

Large books are fetched concurrently with metadata, tokenized in a worker, sanitized section by section, and rendered through section virtualization. Reader requests are abortable and successful content uses a two-book/20 MiB LRU.

The shelves share instanced frame parts by finish. Populated collections reuse indexed cover geometry, including the curved spine and its texture seams. A hover or selection uploads only the changed range of instance transforms, including scroll ends and label pages. Idle collections skip this work. At 140 books, covers and papyrus parts split into batches by case. The renderer skips cases outside the field of view and draws only the bindings and loose wraps present on the scrolls. The spine atlas and the order of the catalogue stay intact.

Book spine labels are packed into one canvas atlas and rendered with one instanced mesh. A single renderer survives room transitions. Model clones share tuned materials within each room, while source models use a bounded two-room cache with delayed eviction. Shelf and furnishing materials load only the families required by the active room. Procedural ambience starts only when requested, follows the camera, and stops while reading or when the tab is hidden.

## Enforced budgets

After a production build, run `pnpm perf:budget`. It rejects:

- a catalogue above 1 MB raw or 200 KB gzip;
- the complete catalogue-usable shell graph above 190 KB gzip;
- the scene bootstrap graph above 450 KB gzip;
- the reader bootstrap graph above 220 KB gzip;
- initial styles above 45 KB gzip;
- a compact world model above 2 MiB on disk or 1 MiB in its gzip form;
- a complete world model above 12 MiB;
- a complete room bundle above 16 MiB;
- any Blender `.raw.glb` source model copied into `dist`.

### Why the renderer stays together

Vite flags the combined Three.js and React Three Fiber chunk at about 875 kB minified (237 kB gzip). It starts only for the 3D view. A three-room trial split Three.js core and WebGL into separate requests. The canvas initialized earlier, but the median first playable view on the phone profile took 2.63 seconds compared with 2.60 seconds for the combined chunk. The split also added two requests and about 3 KiB compressed. Revisit this choice if the renderer or its loading path changes. Keep the size warning visible.

## Repeatable review

For each material change:

1. run type-checks and tests;
2. build the static library and enforce the budgets;
3. deploy to a development environment when appropriate;
4. record cold and warm shell/catalogue/complete-room timings, catalogue transfer size, scene telemetry, large-reader open time, and a representative in-book find;
5. compare medians from at least three runs and investigate regressions over 10%.

Record project-specific measurements in release notes rather than committing private infrastructure details here. Reader virtualization, progressive search, worker-generated labels, and bounded room caching are active.

### Compare two builds

For a repeatable Chromium pass, start the production build on a test host. Use the same server, hardware and collection for both builds. `pnpm preview` is useful for local testing. To measure compressed transfers as served by the container, run the [container](self-hosting.md) instead.

The optional script needs Python 3.10+ and Playwright in a separate environment. Neither is required to run the library. Substitute your test URL and use a different output file for each build.

```sh
python -m pip install playwright
python -m playwright install chromium
python scripts/measure-rooms.py http://127.0.0.1:4173 > desktop.json
python scripts/measure-rooms.py http://127.0.0.1:4173 --phone > phone.json
```

Each of three rounds opens a new browser. Run each build in its own browser process to avoid sharing a shader cache across versions. Each room gets an empty browser context followed by a return visit in the same context. The timer starts at navigation and ends when the room accepts input. Transfer size counts same-origin resources requested before that point, excluding the HTML. Draw calls and triangles come from the live renderer after entry. With `--quality cinematic` the timer still stops at entry and rendering statistics wait for the full model. Use `--rooms alexandria renaissance` to narrow a review.

The phone preset uses touch, a 390 × 844 viewport, device pixel ratio 3, a 12 Mbps download cap and 42 ms latency. Check the renderer in the JSON before comparing results. Desktop emulation still uses the host CPU, GPU and drivers. Test touch, rotation and sustained performance on a physical phone as well.
