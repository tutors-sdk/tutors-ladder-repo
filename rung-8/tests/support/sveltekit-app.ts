/**
 * What the UI packages import from `$app/*`, for the component project only.
 *
 * `$app/env`, `$app/navigation` and `$app/state` are not packages: SvelteKit's Vite plugin
 * makes them up for an app it is building. The component project renders components without
 * that plugin (it never runs the router), so `vitest.config.ts` points the three names here.
 *
 * Kept as small as what the components use. `browser` is false, so a talk shows its loading
 * state rather than starting pdf.js or Marp in happy-dom; whether a talk really draws is the
 * browser tests' question. `goto` records where it was asked to go, which is how a component
 * test sees a lab's step picker navigate.
 */
export let browser = false;

/** Rung 8: the whiteboard loads its drawing only in a browser, so its scenarios say they are in one, and put it back. */
export function setBrowser(value: boolean): void {
  browser = value;
}

export const visited: string[] = [];

export async function goto(href: string): Promise<void> {
  visited.push(href);
}

export function afterNavigate(): void {}

/** The course layout holds presence reports while a navigation is in flight; no router, so none is. */
export function beforeNavigate(): void {}

/** A step sets `url` (and `data`, for a lab) before it renders, as the router would. */
export const page: { url: URL; data: Record<string, unknown>; params: Record<string, string>; status: number; error: null } = { url: new URL("https://reader.example/"), data: {}, params: {}, status: 200, error: null };
