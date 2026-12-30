import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { nodePolyfills } from "vite-plugin-node-polyfills";

const resolveHere = (path: string) => fileURLToPath(new URL(path, import.meta.url));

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
  // Multi-page static site.
  // Vite's default build only processes the root index.html; without this,
  // `vite build` would silently drop app.html and verify.html from dist/.
  build: {
    // @harmoniclabs/cbor (pulled in by MeshJS's core-cst) has circular
    // CommonJS requires; Rollup's commonjs plugin lazily evaluates each
    // require() on first call by default, which can hand a class a
    // not-yet-initialized base class ("Class extends value undefined") if
    // the circular pair is entered in the wrong order. strictRequires
    // hoists and runs requires eagerly, in declaration order, instead --
    // the documented fix for this exact failure mode.
    commonjsOptions: { strictRequires: true },
    rollupOptions: {
      input: {
        index: resolveHere("index.html"),
        app: resolveHere("app.html"),
        verify: resolveHere("verify.html"),
        faq: resolveHere("faq.html"),
        gallery: resolveHere("gallery.html"),
        // Spanish mirror under /es/. Separate static pages rather than a
        // runtime language switch: index.html carries no script tag, and
        // the evidence it presents has to stand without one.
        esIndex: resolveHere("es/index.html"),
        esApp: resolveHere("es/app.html"),
        esVerify: resolveHere("es/verify.html"),
        esFaq: resolveHere("es/faq.html"),
        // Kept as a redirect to faq.html: README.md and earlier submissions
        // link to this route.
        questions: resolveHere("questions.html"),
      },
    },
  },
});
