import { initVerifier } from "./page";

initVerifier(document, {
  fetchFn: (url, init) => fetch(url, init),
  now: () => new Date(),
});

// Convenience for local development only (see .env.example). The guard is a
// build-time constant, so a production build never carries the key.
if (import.meta.env.DEV && import.meta.env.VITE_BLOCKFROST_PROJECT_ID) {
  const provider = document.getElementById("provider");
  if (provider instanceof HTMLInputElement) provider.value = import.meta.env.VITE_BLOCKFROST_PROJECT_ID;
}
