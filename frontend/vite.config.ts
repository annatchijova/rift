import { defineConfig } from "vite";
import { nodePolyfills } from "vite-plugin-node-polyfills";

// MeshJS's transaction-building code assumes a handful of Node globals
// (Buffer, process) that a browser bundle does not otherwise provide.
export default defineConfig({
  plugins: [nodePolyfills({ globals: { Buffer: true, global: true, process: true } })],
  server: { port: 5173 },
  // rift-off-chain is a `file:` dependency (a symlink into ../off-chain).
  // Without this, Vite resolves its imports from that real path's own
  // node_modules, which lacks this project's devDependencies (including the
  // polyfills plugin's virtual shims) -- resolving through the symlink keeps
  // everything in this project's one dependency graph.
  resolve: { preserveSymlinks: true },
});
