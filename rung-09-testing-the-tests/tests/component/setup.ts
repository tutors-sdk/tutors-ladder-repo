/**
 * What every component test needs before it renders anything.
 *
 * `jest-dom` adds the assertions that read like the thing being asserted — `toBeVisible`,
 * `toHaveAttribute` — rather than poking at properties.
 *
 * What is deliberately *not* here is `afterEach(cleanup)`, which is how almost every project
 * sets this up. Unmounting the last render has to happen, but the unit it happens between is
 * different in the two kinds of test in this folder:
 *
 * - a component test renders and asserts inside one `test`, so it cleans up after each test;
 * - a Gherkin step is a `test` of its own, so a scenario that renders in `When` and asserts
 *   in `Then` would have its DOM thrown away in between.
 *
 * So `reader.test.ts` registers `afterEach(cleanup)` and the step files register
 * `AfterEachScenario(cleanup)`. Putting it here would silently break every scenario, and the
 * failure — "unable to find an element" one step after rendering it — points nowhere near
 * the cause.
 *
 * `compatMode` is a smaller thing with the same shape. happy-dom does not implement it, and
 * KaTeX — which `@tutors/model` runs over a course's maths — reads it to decide whether the
 * page is in quirks mode and warns on every render that it might be. happy-dom is not in
 * quirks mode; it simply has no opinion. Saying so costs one line and takes a permanent
 * warning out of the test output, which matters because output nobody reads is output that
 * can carry a real failure.
 *
 * The release version is written into the reader by @tutors/app-config's Vite config at build time, as
 * `APP_VERSION` (docs/the-release.md). Nothing builds the components here, so every render gets
 * a stand-in; tests/component/tutors-version.test.ts replaces it with its own.
 *
 * The last is the network. A card whose learning object names an icon draws it with Iconify,
 * which fetches the icon from api.iconify.design, and happy-dom's fetch is a real one. A check
 * must not need the network, so any request for another machine is answered here with an empty
 * 404, and the icon is simply not drawn. Tests that publish a course pass their own fetch.
 */
import "@testing-library/jest-dom/vitest";

if (!("compatMode" in document)) {
  Object.defineProperty(document, "compatMode", { value: "CSS1Compat", configurable: true });
}

const offline = (fetch: typeof globalThis.fetch): typeof globalThis.fetch =>
  ((input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : String(input), "http://localhost/");
    if (url.hostname !== "localhost") return Promise.resolve(new Response("", { status: 404 }));
    return fetch(input, init);
  }) as typeof globalThis.fetch;

Object.assign(globalThis, { APP_VERSION: "0.0.0-test" });

window.fetch = offline(window.fetch.bind(window));
globalThis.fetch = offline(globalThis.fetch);
