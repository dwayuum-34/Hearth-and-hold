# Hearth & Hold: notes for Claude

Hearth & Hold is a browser real-time strategy game inspired by Age of Empires II.
It uses an HTML canvas, isometric pixel art drawn in code (no image files), and
TypeScript built with Vite. The goal is to grow it toward AoE II one phase at a
time and keep it playable after every step.

## The person you're working with is learning to code

The owner of this project is a complete beginner who wants to learn
programming while we build the game. Every session, teach as you go:

- **Explain new concepts in plain language the first time they come up.** That
  covers ideas like a module, a type, an interface, a callback, a pull request
  or a build step. Use one or two sentences and an everyday comparison, then
  point to where it shows up in our code. Don't re-explain things already
  covered unless asked.
- **Go one small step at a time.** Make one change, say what it does and why,
  check that it works, then move on. Don't drop large walls of code without
  walking through the important parts.
- **Leave small, meaningful pieces for them to write.** When a piece is about
  5–15 lines, self-contained, and teaches something real (a loop, a condition,
  a small function), don't write it. Instead:
  - Leave a clearly marked `// EXERCISE:` comment where the code goes.
  - Give hints that get gradually more specific (what it should do, which
    existing functions or fields help, the shape of the answer), but not the
    answer itself.
  - Ship a simple working fallback, so the game stays playable until they
    write it.
  - When they send their attempt, review it kindly, explain any bug, and help
    them fix it rather than rewriting it.
- Ask before assuming they know a tool. They use Claude Code on the web and
  can't run the game on their own computer. They play the live GitHub Pages
  build.

## Project rules

- **Always playable.** Every commit must build and run. Don't change gameplay
  unless that is the task.
- **Commit after each working step**, with a clear message. Run
  `npm run build` (type check + bundle) first. Push to the session's branch.
  `main` deploys to GitHub Pages automatically.
- **Controls:** the owner plays mostly with a mouse and keyboard on a monitor,
  and sometimes on an Android phone with a Bluetooth keyboard and mouse. Keep
  mouse controls solid and touch controls working. Every keyboard action
  should also have a clickable/tappable button where it makes sense.
- Art is drawn in code for now (see `src/render/`).
- Keep the `window.__g` debug hook in `src/main.ts`. Automated tests use it.

## Commands

```bash
npm install      # once: download the tools listed in package.json
npm run dev      # local dev server with live reload
npm run build    # type check, then build the site into dist/
npm run preview  # serve the built dist/ folder
```

## Code map

```
index.html               page layout (top bar, canvas, panel)
src/main.ts              start-up and the game loop
src/newGame.ts           setting up a new game (reset)
src/game.ts              one simulation tick (update)
src/dom.ts               handles to page elements (canvas, minimap)
src/config.ts            numbers and stats: map size, units (UD), buildings (BD)
src/types.ts             shapes of our data (Unit, Building, Order, ...)
src/state.ts             G: the one shared object holding the live game state
src/rng.ts               seeded random numbers (same seed = same map)
src/geometry.ts          tile/world/isometric conversions, distances
src/map/                 map generation, ground painting, fog of war
src/pathfinding/         A* pathfinding and search helpers
src/entities/            creating units/buildings, orders, combat, per-tick updates
src/ai/                  the red computer opponent
src/render/              drawing: sprites, buildings, the world, minimap, camera
src/input/               mouse, touch, keyboard, control groups, attack-move, commands
src/ui/                  top bar, command buttons, selection panel, overlays
legacy/hearth-and-hold.html  the original single-file prototype (reference only)
.github/workflows/deploy.yml builds and publishes to GitHub Pages
```
