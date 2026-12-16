/**
 * Binds tests/bdd/features/preferences.feature.
 *
 * "The reader starts again" is what a reload does to the code that keeps preferences: every
 * module is evaluated afresh, with only the browser's storage and cookies left over. So the step
 * throws the module cache away (`vi.resetModules`), imports the theme service, the code styles and
 * the root load anew, and runs them the way the root layout does on start. Nothing is carried
 * over in memory, which is what makes a value that survives this a value that was stored.
 *
 * The real reload, with the root layout's effects and the page's `lang`, is checked in a browser
 * by tests/e2e/preferences.spec.ts.
 */
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { expect, vi } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";
import { cleanup, render, screen } from "@testing-library/svelte";
import { setLocale, type SupportedLocale } from "@tutors/i18n";
import WidthToggle from "../../../src/ui/components/src/content/WidthToggle.svelte";

const feature = await loadFeature("tests/bdd/features/preferences.feature");

const MESSAGES = "src/platform/i18n/src/messages";

/** A fresh start: new modules over the same storage, set up as the root layout does it. */
async function startAgain() {
  vi.resetModules();
  const { themeService } = await import("@tutors/themes");
  const { currentCodeTheme } = await import("@tutors/course/markdown");
  const { load } = await import("../../../src/apps/reader/src/routes/+layout.ts");
  themeService.initDisplay();
  // Rung 7: the root load also asks the server who is signed in, so it takes SvelteKit's fetch. An
  // anonymous reader, as this one is, asks nothing; a fetch that fails the test says so.
  const fetch = (() => Promise.reject(new Error("an anonymous reader asked a server"))) as typeof globalThis.fetch;
  const { locale } = await (load as unknown as (event: { fetch: typeof fetch }) => Promise<{ locale: string }>)({ fetch });
  return { themeService, codeTheme: currentCodeTheme.value, locale };
}

type Started = Awaited<ReturnType<typeof startAgain>>;

/** Every source file of the reader, its packages included. */
function sourceFiles(dir = "src"): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "node_modules" || entry.name === ".svelte-kit" ? [] : sourceFiles(full);
    return /\.(ts|svelte)$/.test(entry.name) ? [full] : [];
  });
}

function forgetEverything() {
  localStorage.clear();
  document.cookie = "locale=;path=/;max-age=0";
  document.documentElement.removeAttribute("lang");
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.classList.remove("dark");
}

describeFeature(feature, ({ AfterEachScenario, Rule }) => {
  let catalogues: Record<string, Record<string, string>>;
  let started: Started;

  AfterEachScenario(() => {
    cleanup();
    setLocale("en");
    forgetEverything();
  });

  Rule("The reader shall offer every message in English, French, German, Italian, Spanish and Irish.", ({ RuleScenario }) => {
    RuleScenario("the six catalogues", ({ Given, Then, And }) => {
      Given("the reader's message catalogues", async () => {
        catalogues = {};
        for (const file of fs.readdirSync(MESSAGES)) {
          const module = await import(/* @vite-ignore */ path.resolve(MESSAGES, file));
          catalogues[path.basename(file, ".ts")] = module.default;
        }
      });
      Then('there shall be a catalogue for each of "en, fr, de, it, es, ga"', async () => {
        const { SUPPORTED_LOCALES } = await import("@tutors/i18n");
        expect(Object.keys(catalogues).sort()).toEqual(["de", "en", "es", "fr", "ga", "it"]);
        expect([...SUPPORTED_LOCALES].sort()).toEqual(Object.keys(catalogues).sort());
      });
      And("every catalogue shall hold exactly English's keys, none of them empty", () => {
        const english = Object.keys(catalogues.en!).sort();
        expect(english.length).toBeGreaterThan(400);
        for (const [language, catalogue] of Object.entries(catalogues)) {
          expect(Object.keys(catalogue).sort(), `${language} has different keys from English`).toEqual(english);
          const empty = Object.entries(catalogue).filter(([, text]) => typeof text !== "string" || text.trim() === "").map(([key]) => key);
          expect(empty, `${language} has empty messages`).toEqual([]);
        }
      });
      And("every key the reader's source asks `t()` for shall be in English's catalogue", () => {
        const asked = new Set<string>();
        for (const file of sourceFiles()) {
          const source = fs.readFileSync(file, "utf8");
          for (const match of source.matchAll(/\bt\(\s*"([^"]+)"/g)) asked.add(match[1]!);
          // A key chosen from a table, as WidthToggle does: `label: "shell.fullWidth"`.
          for (const match of source.matchAll(/\blabel:\s*"([a-z]+\.[A-Za-z.]+)"/g)) asked.add(match[1]!);
        }
        expect(asked.size).toBeGreaterThan(50);
        expect([...asked].filter((key) => !(key in catalogues.en!))).toEqual([]);
      });
    });
  });

  Rule("When a reader chooses a language, the reader shall draw its labels in that language, set the page's language to it, and remember it.", ({ RuleScenarioOutline }) => {
    RuleScenarioOutline("choosing <language>", ({ Given, When, Then, And }, variables) => {
      Given("a reader on the default language", () => {
        forgetEverything();
        setLocale("en");
        render(WidthToggle);
        expect(screen.getByRole("button", { name: "Full width" })).toBeInTheDocument();
      });
      When('the reader chooses "<language>"', () => {
        setLocale(variables.language as SupportedLocale);
      });
      Then('the reading-width switch shall read "<full>"', async () => {
        expect(await screen.findByRole("button", { name: variables.full })).toBeInTheDocument();
      });
      And('the page\'s language shall be "<language>"', () => {
        expect(document.documentElement.lang).toBe(variables.language);
      });
      And('the reader started again shall choose "<language>"', async () => {
        started = await startAgain();
        expect(started.locale).toBe(variables.language);
      });
    });
  });

  Rule("When a reader changes a preference, the reader shall keep it when the reader starts again.", ({ RuleScenario }) => {
    RuleScenario("every preference, then a fresh start", ({ Given, When, Then, And }) => {
      Given("a reader on the default preferences", async () => {
        forgetEverything();
        started = await startAgain();
        expect(started.themeService.currentTheme.value).toBe("tutors");
        expect(started.themeService.lightMode.value).toBe("light");
      });
      When('the reader chooses the "high-contrast" theme, "dark" mode, "landscape" cards, full-width reading and the "nord" code style', async () => {
        const { themeService } = started;
        themeService.setTheme("high-contrast");
        themeService.setDisplayMode("dark");
        themeService.setCardStyle("landscape");
        themeService.setFullWidthReading(true);
        const { markdownService } = await import("@tutors/course/markdown");
        await markdownService.setCodeTheme("nord");
        // A reload starts on a page with none of the last one's attributes.
        document.documentElement.removeAttribute("data-theme");
        document.documentElement.classList.remove("dark");
        document.documentElement.removeAttribute("data-full-width-reading");
      });
      And("the reader starts again", async () => {
        started = await startAgain();
      });
      Then('the theme shall be "high-contrast" and the page shall say so', () => {
        expect(started.themeService.currentTheme.value).toBe("high-contrast");
        expect(document.documentElement.dataset.theme).toBe("high-contrast");
      });
      And('the mode shall be "dark" and the page shall be dark', () => {
        expect(started.themeService.lightMode.value).toBe("dark");
        expect(document.documentElement.classList.contains("dark")).toBe(true);
      });
      And('the card style shall be "landscape"', () => {
        expect(started.themeService.cardStyle.value).toBe("landscape");
      });
      And("reading shall be full width", () => {
        expect(started.themeService.fullWidthReading.value).toBe(true);
        expect(document.documentElement.hasAttribute("data-full-width-reading")).toBe(true);
      });
      And('the code style shall be "nord"', () => {
        expect(started.codeTheme).toBe("nord");
      });
    });
  });

  Rule("If a stored preference is not one the reader offers, then the reader shall start with that preference's default.", ({ RuleScenarioOutline }) => {
    RuleScenarioOutline("a stored <preference> of <stored>", ({ Given, When, Then }, variables) => {
      const read: Record<string, (s: Started) => unknown> = {
        theme: (s) => s.themeService.currentTheme.value,
        mode: (s) => s.themeService.lightMode.value,
        "card style": (s) => s.themeService.cardStyle.value,
        reading: (s) => (s.themeService.fullWidthReading.value ? "full" : "standard"),
        "code style": (s) => s.codeTheme,
        language: (s) => s.locale
      };
      Given('a reader whose stored <preference> is "<stored>"', () => {
        forgetEverything();
        const stored = variables.stored as string;
        switch (variables.preference) {
          case "theme": localStorage.theme = stored; break;
          case "mode": localStorage.modeCurrent = stored; break;
          case "card style": localStorage.cardStyle = stored; break;
          case "reading": localStorage.fullWidthReading = stored; break;
          case "code style": localStorage.codeTheme = stored; break;
          case "language": document.cookie = `locale=${stored};path=/`; break;
          default: throw new Error(`no stored preference called ${variables.preference}`);
        }
      });
      When("the reader starts again", async () => {
        started = await startAgain();
      });
      Then('the <preference> shall be "<default>"', () => {
        expect(read[variables.preference as string]!(started)).toBe(variables.default);
        // And it is stored that way, so the bad value does not come back on the next start.
        if (variables.preference === "mode") expect(localStorage.modeCurrent).toBe(variables.default);
        if (variables.preference === "card style") expect(localStorage.cardStyle).toBe(variables.default);
        if (variables.preference === "theme") expect(localStorage.theme).toBe(variables.default);
      });
    });
  });
});
