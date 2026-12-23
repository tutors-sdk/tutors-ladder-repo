/**
 * Binds tests/bdd/features/developer/upgrade.feature.
 *
 * The last release's preferences are its `reports/released/preferences.json`, written by
 * `pnpm release:record`: each key stored in the browser, with the values that release accepted.
 * Before a first release there is no record, so the test reads tests/upgrade/preferences.json
 * instead, a small file in the same shape. (Not under tests/fixtures/: every folder there is
 * built as a course.) It was written by the real store:
 * the theme service, the code styles and the language set to their defaults and to one other
 * value each, and every key and value they wrote, kept.
 *
 * From rung 8 a signed-in browser also stores whether it shares presence, read back when the
 * student signs in: `reconnect` takes this browser's choice before it asks the server anything,
 * and that first moment is what is read here (no server answers; nothing waits for one).
 *
 * Every value is stored and the reader started on it as the root layout starts it (startAgain). The values are taken a row at a time: row
 * n stores the nth value of every key (a shorter list starts again), so each value is stored at
 * least once in as many starts as the longest list has values.
 */
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { expect, vi } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";
import { RELEASED } from "../../../../tools/release/contract.ts";
import { storedPreferences } from "../../../../tools/release/stored.ts";

const feature = await loadFeature("tests/bdd/features/developer/upgrade.feature");

const FIXTURE = path.join("tests", "upgrade", "preferences.json");

let starts = 0;

/**
 * A start over what is stored, set up as the root layout does it. The theme service reads storage
 * in `initDisplay` and the root load reads the cookie when it is called, so each is called again.
 * The code styles read storage as their module loads, so each start loads a new copy of that
 * module. Throwing every module away instead (`vi.resetModules`, as preferences.steps.ts does)
 * costs a tenth of a second a start, for each of more than sixty starts.
 */
async function startAgain() {
  starts += 1;
  const { themeService } = await import("@tutors/themes");
  const { currentCodeTheme } = await import(/* @vite-ignore */ `../../../../src/services/course/src/markdown/services/code-themes.ts?start=${starts}`);
  const { load } = await import("../../../../src/apps/reader/src/routes/+layout.ts");
  themeService.initDisplay();
  // From rung 7 the root load also asks the server who is signed in; anonymous, as here, it asks nothing.
  const { locale } = await (load as unknown as (event: { fetch: typeof fetch }) => Promise<{ locale: string }>)({ fetch });
  return { themeService, codeTheme: (currentCodeTheme as { value: string }).value, locale, share: await signInAgain() };
}

/** Signs a student in as the layout does, and returns the sharing choice the reader takes before any server answers. */
async function signInAgain(): Promise<string | undefined> {
  // Sign-in is configured for this module only, as it loads; the root load above stays anonymous.
  const { setPublicEnv } = await import("../../../support/app-env-public.ts");
  setPublicEnv({ PUBLIC_ANON_MODE: "FALSE" });
  const { tutorsConnectService } = await import("@tutors/connect");
  setPublicEnv({});
  const { tutorsId } = await import("@tutors/runes");
  // Each start loads the modules afresh, so `browser` is set on the copy this start's service reads.
  const { setBrowser } = await import("../../../support/sveltekit-app.ts");
  const realFetch = globalThis.fetch;
  globalThis.fetch = () => Promise.reject(new Error("no server in this test"));
  setBrowser(true);
  try {
    tutorsId.value = null;
    // Not awaited: the stored status never comes, and the choice is taken before it is asked for.
    tutorsConnectService.reconnect({ login: "student", name: "Student", email: "student@example.com", image: "" } as never).catch(() => {});
    return tutorsId.value?.share;
  } finally {
    setBrowser(false);
    globalThis.fetch = realFetch;
  }
}

type Started = Awaited<ReturnType<typeof startAgain>>;

/** How each stored key is written into the browser, read back after a start, and what it starts on without one. */
const KEYS: Record<string, { store: (value: string) => void; read: (started: Started) => string; fallback: string }> = {
  "localStorage.theme": { store: (value) => (localStorage.theme = value), read: (s) => s.themeService.currentTheme.value, fallback: "tutors" },
  "localStorage.modeCurrent": { store: (value) => (localStorage.modeCurrent = value), read: (s) => s.themeService.lightMode.value, fallback: "light" },
  "localStorage.cardStyle": { store: (value) => (localStorage.cardStyle = value), read: (s) => s.themeService.cardStyle.value, fallback: "portrait" },
  "localStorage.fullWidthReading": { store: (value) => (localStorage.fullWidthReading = value), read: (s) => String(s.themeService.fullWidthReading.value), fallback: "false" },
  "localStorage.codeTheme": { store: (value) => (localStorage.codeTheme = value), read: (s) => s.codeTheme, fallback: "auto" },
  "cookie.locale": { store: (value) => (document.cookie = `locale=${value};path=/`), read: (s) => s.locale, fallback: "en" },
  "localStorage.share": { store: (value) => (localStorage.share = value), read: (s) => s.share ?? "", fallback: "true" }
};

function forgetEverything() {
  localStorage.clear();
  document.cookie = "locale=;path=/;max-age=0";
}

/** What was stored, and what came back, for one key in one start. */
interface Loaded {
  key: string;
  stored: string;
  read: string | undefined;
}

/** Stores row n of `preferences` for every n, starts the reader on each, and reads back every key it knows. */
async function startOnEach(preferences: Record<string, string[]>): Promise<Loaded[]> {
  vi.resetModules();
  const rows = Math.max(...Object.values(preferences).map((values) => values.length));
  const loaded: Loaded[] = [];
  for (let row = 0; row < rows; row++) {
    forgetEverything();
    const stored = Object.entries(preferences).map(([key, values]) => [key, values[row % values.length]!] as const);
    for (const [key, value] of stored) KEYS[key]?.store(value);
    const started = await startAgain();
    for (const [key, value] of stored) loaded.push({ key, stored: value, read: KEYS[key]?.read(started) });
  }
  forgetEverything();
  return loaded;
}

describeFeature(feature, ({ Rule }) => {
  const current = storedPreferences(".");
  let preferences: Record<string, string[]> = {};
  let loaded: Loaded[] = [];

  Rule("When the reader starts, the reader shall read back every preference the last release stored with a key and value it still accepts, and start any other preference on its default.", ({ RuleScenario }) => {
    RuleScenario("preferences as the last release stored them", ({ Given, When, Then, And }) => {
      Given("the preferences the last release recorded", () => {
        const recorded = path.join(RELEASED, "preferences.json");
        preferences = JSON.parse(fs.readFileSync(fs.existsSync(recorded) ? recorded : FIXTURE, "utf8"));
        expect(Object.keys(preferences).length).toBeGreaterThan(0);
      });
      When("the reader starts on each of them", async () => {
        loaded = await startOnEach(preferences);
      });
      Then("every value this release still accepts shall come back as it was stored", () => {
        const accepted = loaded.filter(({ key, stored }) => current[key]?.includes(stored));
        expect(accepted.length).toBeGreaterThan(0);
        expect(accepted.filter(({ read, stored }) => read !== stored)).toEqual([]);
      });
      And("every other shall start on its default", () => {
        const others = loaded.filter(({ key, stored }) => key in KEYS && !current[key]?.includes(stored));
        expect(others.filter(({ key, read }) => read !== KEYS[key]!.fallback)).toEqual([]);
      });
    });

    RuleScenario("every value this release records", ({ Given, When, Then }) => {
      Given("the preferences this release would record", () => {
        preferences = current;
        // Every key the contract records has a way to be stored and read back here.
        expect(Object.keys(preferences).sort()).toEqual(Object.keys(KEYS).sort());
      });
      When("the reader starts on each of them", async () => {
        loaded = await startOnEach(preferences);
      });
      Then("every value shall come back as it was stored", () => {
        expect(loaded.length).toBeGreaterThan(70);
        expect(loaded.filter(({ read, stored }) => read !== stored)).toEqual([]);
      });
    });
  });
});
