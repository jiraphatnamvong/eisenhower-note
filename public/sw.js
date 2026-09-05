// Minimal service worker: presence of a fetch handler makes the app
// installable (FR-B5). No caching — the app is online-only (D5) and shows a
// designed offline state via the OfflineOverlay component instead.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(clients.claim()));
self.addEventListener("fetch", () => {});
