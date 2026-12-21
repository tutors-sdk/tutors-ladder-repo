/**
 * Stand-ins for the whiteboard's two iframe pages, for the browser tests.
 *
 * The real pages (src/apps/reader/static/excalidraw-viewer.html and excalidraw-editor.html) load
 * Excalidraw, React and supabase-js from esm.sh, and the browser tests need no network. These speak the
 * same messages to the reader's page, which is what the tests are about: the viewer says it is ready
 * and shows the scene it is given; the editor says it is ready, keeps the scene it is given, and posts
 * `scene-changed` with the elements, as Excalidraw's does, when a test calls `draw(elements)` in it.
 * Drawing itself is Excalidraw's business, not the reader's.
 */
import type { BrowserContext, Frame, Page } from "@playwright/test";

const VIEWER = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Whiteboard</title></head><body>
<p id="scene">waiting</p>
<script>
  addEventListener("message", (event) => {
    if (event.origin !== location.origin) return;
    if (event.data?.type === "load-scene") document.getElementById("scene").textContent = event.data.scene.elements.map((e) => e.type).join(",");
  });
  parent.postMessage({ type: "viewer-ready" }, location.origin);
</script></body></html>`;

const EDITOR = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Whiteboard editor</title></head><body>
<p id="scene">waiting</p>
<script>
  window.draw = (elements) => parent.postMessage({ type: "scene-changed", elements }, location.origin);
  addEventListener("message", (event) => {
    if (event.origin !== location.origin) return;
    if (event.data?.type === "init-editor") {
      window.config = event.data;
      document.getElementById("scene").textContent = event.data.initialScene.elements.map((e) => e.type + ":" + e.id).join(",");
    }
  });
  parent.postMessage({ type: "editor-ready" }, location.origin);
</script></body></html>`;

export async function standInExcalidraw(context: BrowserContext): Promise<void> {
  await context.route(/\/excalidraw-viewer\.html$/, (route) => route.fulfill({ status: 200, contentType: "text/html", body: VIEWER }));
  await context.route(/\/excalidraw-editor\.html$/, (route) => route.fulfill({ status: 200, contentType: "text/html", body: EDITOR }));
}

/** The whiteboard's iframe, once the page has drawn it. */
export function whiteboardFrame(page: Page): Frame | undefined {
  return page.frames().find((candidate) => /excalidraw-(viewer|editor)\.html$/.test(candidate.url()));
}

/** What the iframe shows: the scene it was given, or null until there is a frame. */
export async function frameScene(page: Page): Promise<string | null> {
  const frame = whiteboardFrame(page);
  return frame ? frame.locator("#scene").textContent().catch(() => null) : null;
}
