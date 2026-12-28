# Virtual Library 2.0

Walk through nine 3D rooms built around your Markdown collection. Search for a passage, find its book on the shelf and open it in the built-in reader. The whole library runs in a browser and can be hosted as a static site.

**[Watch the one-minute comparison](https://virtual-library.codefactory.synology.me/tour/)** · [Walk through the live library](https://virtual-library.codefactory.synology.me/) · [Download v2.0.0](https://github.com/mabijaoude/virtual-library/releases/tag/v2.0.0)

[![The same view from Alexandria in the first release and version 2.0. A bare hull on flat water becomes a rigged sailboat beside a working quay. Watch the tour.](docs/media/virtual-library-v2.jpg)](https://virtual-library.codefactory.synology.me/tour/)

*The original release is on the left and v2.0.0 is on the right. Both cameras follow the same path in Cinematic quality. Watch the harbor at 0:04, the garden at 0:11 and the Heritage fireplace at 0:24.*

[Film in this repository](docs/media/virtual-library-v2.mp4) · [Release notes and scene times](docs/releases/2.0.0.md) · [How to upgrade](docs/releases/2.0.0.md#upgrading-a-self-hosted-library)

[Explore the rooms](#nine-rooms-one-collection) · [Controls](#walking-and-reading) · [Add books](#bring-your-own-books) · [Run locally](#run-locally) · [Self-host](#host-your-own-library)

## From the first release to 2.0

The [first release](https://github.com/mabijaoude/virtual-library/tree/v0.1.0) gave one collection nine homes. You could leave a book in an oak case and find it again as a papyrus scroll in Alexandria. Version 2.0 keeps that continuity and rebuilds the rooms around it.

- **Look outside.** Follow a sailboat between the Alexandrian columns, look for butterflies in the terrace lavender or watch a courier overtake the Arkship on its voyage from Sol to Epsilon Eridani.
- **Follow the firelight.** The Heritage hearth burns above glowing coals, water spills between the Renaissance basins and light passes through the Gothic rose window. Pause room motion to study a detail.
- **Walk the aisles.** Each room has a scenic stop in **Controls**. Archive boxes and drawers clear a case at 35 of its 70 books. Touch and keyboard navigation both work with scrolls.
- **Arrive sooner.** The preview stays in place through the first rendered view, including the shelves and labels. Auto adapts resolution as you move. Cinematic can add finer model detail in the background.

## A library you can walk through

- **Explore nine rooms.** A vaulted archive, a lunar habitat and a ship in transit each have their own light, furnishings and optional ambience.
- **Bring your own Markdown.** Import files privately into your browser or build a shared collection into your own site.
- **Find a book or a passage.** Browse by author, category, and tag, or search titles, headings, and full text.
- **Read without leaving the room.** Jump between chapters, search within the text and return to your saved section.
- **Make the shelves yours.** Rename shelves, move books, and return to automatic organization whenever you like.
- **Run it yourself.** The static site needs no account, API key or database.

### Start with a two-minute visit

1. Open the [live demo](https://virtual-library.codefactory.synology.me/) and choose **Read** to open the bundled **Start Here** guide.
2. Close the reader and select **Rooms** to visit another world. Your collection follows you.
3. Open **Controls → Add & manage books → Add Markdown files**, or drop a `.md` file onto the application. It appears on your shelves and in search.

Imported books stay in this browser on your device. Keep a copy of your original Markdown files.

## Nine rooms, one collection

[![Modern Archive in the running application, with a daylight sculpture, garden windows, shelves, and the starter-book controls.](docs/images/modern.jpg)](docs/images/modern.jpg)

*Modern Archive with the bundled Start Here guide. The application screenshots below use Auto quality and normal brightness.*

| Heritage Oak | Gothic Nocturne |
| --- | --- |
| [![Heritage Oak's wood-paneled reading hall and fireplace.](docs/images/heritage.jpg)](docs/images/heritage.jpg) | [![Gothic Nocturne's vaulted stone archive and rose window.](docs/images/gothic.jpg)](docs/images/gothic.jpg) |
| Warm wood, fireside seating, and a Georgian reading hall. | A cathedral archive with stone vaults and cool night lighting. |

| Lunar South Pole Archive | The Alexandrian Mouseion |
| --- | --- |
| [![Lunar research habitat with archive shelves and a view of Earth.](docs/images/lunar.jpg)](docs/images/lunar.jpg) | [![The Alexandrian Mouseion's classical archive and central astronomical mechanism.](docs/images/alexandria.jpg)](docs/images/alexandria.jpg) |
| A research habitat overlooking the Moon's south pole. | A Ptolemaic research sanctuary where books become scrolls. |

[Tour all nine rooms](docs/room-tour.md) for full-size views, suggested walks and the references behind the architecture.

| Room | Setting |
| --- | --- |
| **Modern Archive** | A daylight sculpture and garden terrace beneath curved timber fins |
| **Heritage Oak** | A fireside reading room with oak cases and a bronze gallery |
| **Gothic Nocturne** | A candlelit nave with ribbed vaults and a rose window |
| **Renaissance Scriptorium** | A two-tier fountain in a cloister overlooking the garden |
| **Art Deco Athenaeum** | A four-faced clock and revolving index beneath a sunburst ceiling |
| **Neon Foundry** | A geared catalogue and overhead crane in a working mill |
| **Lunar South Pole Archive** | A polar observatory with terrain displays and a view of Earth |
| **Arkship Memory Gallery** | An interstellar observation deck with a passing courier and a ringed planet |
| **The Alexandrian Mouseion** | A harbor archive with scroll cases and an astronomical exhibit |

Select any screenshot to open it at full size. [Screenshot notes](docs/images/README.md) describe the capture conditions. Your browser remembers the last room. You can link directly to a room by adding `?world=alexandria` to the site URL.

## Walking and reading

### Desktop controls

Start by dragging to look and using the keyboard to walk. For mouse-look navigation, choose **Controls → Explore with mouse & keyboard**. This captures the pointer until you press `Escape`.

| Input | Action |
| --- | --- |
| Drag, or move the mouse in immersive mode | Look around |
| `WASD` or arrow keys | Walk |
| `Shift` while moving | Sprint |
| `Ctrl` | Crouch |
| `Space` | Jump |
| Click a book or scroll | Inspect it, then choose **Read** |
| `E` in immersive mode | Inspect the volume under the reticle |
| `Ctrl+K` / `Cmd+K` | Search the collection or, while reading, search within the current book |
| `Escape` | Close the active panel or leave immersive mode |

**Find on shelf** takes you to a selected book. The question-mark button opens the movement guide.

Each room has a scenic stop under **Controls**. In Alexandria, choose **Go to the harbor** to stand between the columns and watch the sails. You can look around and walk from there. Choose **Return to the entrance** to get back, or **About this room** for details to look for.

### Touch, comfort, and display

On a phone or tablet, drag to look, use the on-screen pad to walk, tap **Jump**, and tap a book to inspect it. Use **Browse books** to find titles without walking to each shelf.

Under **Controls → Brightness, quality & motion**, adjust brightness, choose Auto/Lite/Balanced/Cinematic quality, pause room motion, or explore with fewer controls. Ambience is optional and pauses while reading or when the tab is hidden. Auto uses compact models and adapts the rendering resolution to sustained frame times. Cinematic adds lighting effects and can download more detail after entry. It uses more power and data.

### Search and the reader

Search finds titles, authors, headings, and passages across your shared and browser-imported books. Open a result to read, navigate by chapter in the table of contents, or search inside the book. Large documents are processed in a worker and displayed section by section.

[![The Markdown reader showing the neutral Start Here guide and its chapter navigation.](docs/images/reader.jpg)](docs/images/reader.jpg)

## Bring your own books

### Import into your browser

1. Open **Controls → Add & manage books**.
2. Choose **Add Markdown files** and select one or more `.md` files, or drag them onto the application.
3. Browse or search the imported books immediately. Use **Manage books** to remove them or **Organize shelves** to rename shelves and move books.

Each import accepts up to **500 files**, **24 MiB per file**, and **128 MiB total**. Only Markdown is ingested directly. For PDF or EPUB material, convert it to Markdown first and review the result before importing. The interface also links to a separate PDF conversion tool.

Files are stored in IndexedDB for that browser profile and site origin. Reloading preserves them, but clearing site data removes them. They do not synchronize across devices, browsers, hostnames, or ports. Keep your original files because the browser library has no export or cloud backup.

### Build a shared collection

Place Markdown files under `books/`, then run `pnpm dev` or `pnpm build`. Subfolders are scanned automatically.

```text
books/
├── essays/
│   └── a-short-essay.md
└── field-notes.md
```

The build creates the catalogue, search index, shelves, and downloadable Markdown sources. Everyone who can access your deployed site can retrieve this shared collection. Rebuild after changing its files.

The repository starts with an empty `books/` folder and one neutral guide from `examples/`. Adding a shared book replaces that fallback. Browser visitors can also choose **Remove starter book** and later **Restore starter book** without changing the shared site.

### Give books useful metadata

A first-level heading is enough for a title. This example also uses optional YAML frontmatter to set the author, categories, tags and shelf grouping.

```markdown
---
title: Field Notes
author: Example Author
year: 2026
categories: [Nature, Essays]
tags: [Observation]
collection: Fieldwork
summary: Notes on observing the natural world through the seasons.
---

# Field Notes

## First observations

Your text begins here.
```

Books are grouped by collection, falling back to author. Headings become reader sections and search locations. See [Adding and organizing books](docs/books.md) for metadata aliases, automatic shelving, import limits, and using `LIBRARY_CONTENT_ROOT` to keep shared books outside the repository.

## Run locally

You need **Node.js 22.12 or later**, **pnpm 11.16.0** (pinned in `package.json`), **Git LFS**, and a modern WebGL-capable browser. The runtime artwork is included. You only need Blender to edit the source models.

```bash
git lfs install
git clone https://github.com/mabijaoude/virtual-library.git
cd virtual-library
git lfs pull
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost on port 5173](http://127.0.0.1:5173). Use a Git clone with LFS instead of assuming a source ZIP includes the large artwork files. No credentials or `.env` file are needed.

### Verify a change

```bash
pnpm verify
pnpm audit --audit-level high
```

`pnpm verify` checks the release notes, media, dependency notices, source privacy and Git LFS objects. It also runs the tests, builds the application and enforces performance budgets. GitHub Actions runs these checks and builds the Docker image.

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Prepare books and start the local development server |
| `pnpm test` | Run application, ingestion, and asset-contract tests |
| `pnpm build` | Prepare books, type-check, and create `dist/` |
| `pnpm perf:budget` | Check the built bundle, catalogue, and room sizes |
| `pnpm check:privacy` | Scan source files and materialized assets for private paths and common secrets |
| `pnpm check:history` | Audit all local Git refs and their available LFS payloads before publication |
| `pnpm preview` | Preview the production build locally |

### How it stays responsive

The catalogue, renderer and selected room start in parallel. You can browse books during a slow load. The app prepares the first complete view behind the preview, reuses the renderer between rooms and pauses continuous drawing while you read. Workers handle search, parsing and spine labels.

Automated budgets limit the catalogue shell to **190 KB gzip**, the scene bootstrap to **450 KB gzip**, and each compact room model to **2 MiB** on disk and **1 MiB** in transit with gzip. See [Performance](docs/performance.md) for the budgets and profiling procedure, [2.0 measurements](docs/releases/2.0.0.md#arrival-times) for all nine rooms and the [first release review](docs/release-readiness.md) for the original baseline.

## Host your own library

`pnpm build` produces a complete static site in `dist/`. Serve it at the root of an HTTP(S) site with a stable hostname. No running Node.js backend is needed.

To build and run the container, use Docker Compose from the project root.

```bash
docker compose up -d --build
```

Open [localhost on port 5587](http://localhost:5587). The image serves the compiled library through Nginx. Rebuild the image when shared books change. Browser imports stay on each visitor's device.

See [Self-hosting](docs/self-hosting.md) for custom ports, external collections, static hosting, HTTPS, and caching. Review your shared books before publishing because the site includes their source text.

## Inside the project

The application uses **React, TypeScript, Vite, Three.js, React Three Fiber, and Drei**. Markdown is parsed with **marked** and sanitized with **DOMPurify**. **MiniSearch** provides local full-text search. Assets use GLB, WebP, KTX2, and HDR, with scripted Blender generation and glTF Transform processing.

| Directory | Contents |
| --- | --- |
| `src/components/` | Navigation, catalogue, reader, and scene interface |
| `src/worlds/` | Nine rooms, furnishings, collision, and lighting |
| `src/editions/` | Branding and content/search provider configuration |
| `scripts/` | Markdown preparation, asset tools, and release checks |
| `public/worlds/` | Runtime models, textures, environments, and previews |
| `art-source/` | Source artwork and provenance. Generated Blender files stay local. |
| `examples/` | The neutral Start Here guide |
| `books/` | Your shared Markdown collection, ignored by Git |

For scene changes, follow [Scene development](docs/scene-development.md). For a custom edition, see [Forking](FORKING.md) and the [upstream workflow](docs/upstream-workflow.md).

## Privacy, accessibility, and limits

The static release and default Docker setup have tracking off. There are no accounts or server-side book uploads. The [hosted demo](https://virtual-library.codefactory.synology.me/privacy.html) counts visits with Google Analytics according to regional preferences. Use **Controls → Analytics choices** to decline or change your choice. Book contents, searches and reading progress are excluded from the page view.

Your host can retain request logs. External links and images in Markdown may contact other sites. See [privacy and local storage](public/privacy.html).

Keyboard controls, modal focus handling, touch navigation, and reduced-motion support are included. The 3D rooms are a visual WebGL experience and do not provide equivalent screen-reader navigation. Real-device and assistive-technology coverage remains limited.

This project focuses on Markdown and static hosting. It has no built-in PDF/EPUB ingestion, OCR, cross-device sync, or live shared-library updates without rebuilding. Browser storage can be cleared or evicted, so retain your source documents.

## Forking and licenses

Virtual Library is offered for independent forks and modification. Use [GitHub Issues](https://github.com/mabijaoude/virtual-library/issues) to report bugs or suggest features. Individual support and implementation timelines are not guaranteed, and the upstream does not accept pull requests. [FORKING.md](FORKING.md) explains the maintenance workflow. [SECURITY.md](SECURITY.md) explains how to report sensitive findings privately.

Software is licensed under **[MIT](LICENSE)**. Project-created visual assets use **[CC BY 4.0](LICENSE-ASSETS.md)** unless identified otherwise. Third-party assets retain the terms in [Asset provenance](ASSET_LICENSES.md), and software dependencies retain their [third-party notices](THIRD_PARTY_NOTICES.md). These notices are also included in the built site.

The `private: true` package flag prevents accidental npm publication. It does not restrict the software's MIT license or require a private service.
