import { defineConfig } from 'vite';

// base: './' makes every file link relative, so the built game works both at
// the root of a dev server and at https://<user>.github.io/Hearth-and-hold/.
export default defineConfig({
  base: './',
});
