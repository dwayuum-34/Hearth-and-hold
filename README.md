# Hearth & Hold

A small real-time strategy game for the browser, inspired by Age of Empires II.
Grow your blue village, gather food, wood and gold, raise an army of swordsmen
and archers, and burn down the red town center before the red army burns yours.

Everything is drawn in code on an HTML canvas: no image files and no game
libraries.

**Play it:** https://dwayuum-34.github.io/Hearth-and-hold/

## Running it on a computer

You need [Node.js](https://nodejs.org/) (version 20 or newer). Then, in this folder:

```bash
npm install
```

```bash
npm run dev
```

`npm install` downloads the tools the project uses (Vite and TypeScript) into
`node_modules/`. `npm run dev` starts a local server and prints an address
like `http://localhost:5173/`. Open it in your browser. The page reloads
automatically when you change the code.

Other commands:

```bash
npm run build     # check the types, then build the finished site into dist/
npm run preview   # serve the built dist/ folder to test it
```

## How it gets online

Every change merged into the `main` branch runs the workflow in
`.github/workflows/deploy.yml` on GitHub's servers. It installs the tools,
runs `npm run build`, and publishes the `dist/` folder to GitHub Pages. You can
watch it run in the repository's **Actions** tab.

One-time setup: in the repository on GitHub, open **Settings → Pages**, and
under **Build and deployment → Source** choose **GitHub Actions**.

## Controls

| Input | Action |
| --- | --- |
| Left click / drag | Select, box-select (Shift adds to the selection) |
| Double click | Select all units of that type on screen |
| Right click | Move, gather, attack, build or repair; set a rally point |
| Q W E | Build or train (see the buttons) |
| S / Esc | Stop / cancel placing and deselect |
| A, then click | Attack-move: march there, fighting every enemy on the way (right-click or Esc cancels) |
| Ctrl+1–9 or Shift+1–9 | Save the selection as a control group |
| 1–9 | Select a control group; press twice quickly to jump the camera to it |
| Hold Space, or middle-drag | Drag the map |
| Arrow keys, mouse at the screen edge | Scroll |
| Mouse wheel | Zoom |
| C | Center on the selection |
| H | Jump to the town center |
| . | Next idle villager |
| P | Pause |

**Touch:** tap to select or give orders, drag one finger to move the map,
tap the minimap to jump. Control groups appear as small numbered buttons under
the command buttons: tap to select, tap twice to jump there. The **A** button
starts an attack-move; then tap where to go.

**Why both Ctrl and Shift for groups?** Desktop browsers keep Ctrl+1–9 for
switching tabs, so Ctrl+number may switch tabs instead of saving a group.
Shift+number always works. In **Fullscreen** (button in the top bar), Chrome
and Edge let the game use Ctrl+number too.

## Project layout

```
index.html          the page: top bar, game canvas, bottom panel
src/main.ts         start-up and the game loop
src/newGame.ts      setting up a new game
src/game.ts         one simulation tick
src/config.ts       unit and building stats, map size
src/types.ts        the shapes of our data
src/state.ts        G, the shared live game state
src/map/            map generation, ground painting, fog of war
src/pathfinding/    A* pathfinding
src/entities/       units, buildings, orders, combat
src/ai/             the red computer opponent
src/render/         drawing the world, sprites, minimap, camera
src/input/          mouse, touch and keyboard
src/ui/             buttons, panels and overlays
legacy/             the original single-file prototype
```
