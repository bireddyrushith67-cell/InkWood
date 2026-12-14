# Inkwood

**Where stories take root.** A cozy desktop writing atelier that runs in your browser — a private library of books, a manuscript editor, a world codex, a relationship graph, a family tree, and illustrated maps, all wrapped in a themeable, calm workspace.

## Download & run

The app is a single self-contained executable:

```
dist/Inkwood-x86_64.AppImage
```

Make it executable and launch it:

```sh
chmod +x Inkwood-x86_64.AppImage
./Inkwood-x86_64.AppImage
```

Inkwood starts a local server on `127.0.0.1:7878` (falling back to the next free port) and opens the app in your default browser. Everything stays on your machine. If your system doesn't have FUSE, run it with:

```sh
./Inkwood-x86_64.AppImage --appimage-extract-and-run
```

On first launch Inkwood copies its bundled sample book, *The Emberwing Chronicles* (27 entries, 44 connections, 3 chapters, and an illustrated map), into your library. Deleting `library.json` from your data folder restores the sample on the next launch.

## Where your library lives

- `~/.local/share/inkwood/library.json` — books, manuscripts, codex, maps
- `~/.local/share/inkwood/assets/` — uploaded portraits and map artwork

Changes save automatically after every edit. Launching Inkwood again while it is already running simply reopens the existing session in your browser. Use **Atmosphere → Quit Inkwood** to stop the local server.

### Options

```
inkwood-server [OPTIONS]

  -p, --port <PORT>        Port to listen on (default: 7878)
      --no-browser         Do not open a browser window
      --resources <DIR>    App resources directory
      --data-dir <DIR>     Library data directory
  -h, --help               Show this help
```

You can pass these after the AppImage, e.g. `./Inkwood-x86_64.AppImage --data-dir ~/my-story`.

## What's inside

- **Library** — a shelf of book covers, reading and writing stats, new/edit/duplicate/delete books, manuscript and full-library backup export/import.
- **Write** — chapter list with drag-to-reorder, markdown editor with formatting bar, split and reading views, focus mode, autosave, word goals, per-chapter stats, and HTML/manuscript export.
- **Codex** — people, places, factions, items, lore, creatures, and events with grouped cards, search, filters, tags, portraits, and rich detail fields.
- **World graph** — a draggable, zoomable force graph of every connection with typed edges, label de-cluttering, search, type filters, and a slide-in inspector for editing entries and relationships.
- **Family tree** — generations laid out automatically from parent and spouse links, with an "outside the tree" tray and a link-people dialog.
- **Atlas** — zoomable maps with pins that stay anchored to places, custom markers, drag-to-move, replaceable artwork, and pan/fit controls.
- **Atmosphere** — palettes including *Smooth Honey*, *Calm Gold*, and *Nice Green*, eight accent inks, four bundled fonts, text size, line height, page width, corner shapes, soft motion, paper grain, and dark/sage modes.

## Build from source

Requirements: `rustc` (edition 2021), `mksquashfs`, and a network connection the first time to fetch the AppImage type-2 runtime (cached in `/tmp/opencode/appimage/runtime-x86_64`).

```sh
rustc -O --edition 2021 src/server/inkwood-server.rs -o build/inkwood-server
./build/make_appimage.sh
```

The script assembles `build/AppDir`, compresses it with squashfs, and concatenates it with the runtime to produce `dist/Inkwood-x86_64.AppImage`.

## Project layout

- `src/server/inkwood-server.rs` — std-only HTTP server: static assets, JSON library API, asset uploads, graceful shutdown.
- `resources/web/` — vanilla JS/CSS front end, icons, bundled fonts.
- `resources/seed/` — the first-run sample library and map artwork.
- `build/` — compiled server, seed/map generators, AppImage build script.
- `dist/` — the finished AppImage.
