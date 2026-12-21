/**
 * Binds tests/bdd/features/apps.feature.
 *
 * The layer rules come from .dependency-cruiser.cjs and are asked through dependency-cruiser's API, as
 * data.steps.ts asks them; the Realtime boundary is a search of the source, because "calls .channel()"
 * is a fact about a call, which an import graph cannot see.
 */
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { cruise, type IReporterOutput } from "dependency-cruiser";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
import { expect } from "vitest";
import { REPO_ROOT } from "../../../tools/scripts/checks/data-schema.ts";

const feature = await loadFeature("tests/bdd/features/apps.feature");
const config = createRequire(import.meta.url)(join(REPO_ROOT, ".dependency-cruiser.cjs")) as { forbidden: unknown[]; options: Record<string, unknown> };

async function violations(paths: string[], baseDir: string): Promise<{ rule: string; from: string; to: string }[]> {
  const result: IReporterOutput = await cruise(paths, { ...config.options, baseDir, validate: true, ruleSet: { forbidden: config.forbidden } } as never);
  const output = result.output as { summary: { violations: { rule: { name: string; severity: string }; from: string; to: string }[] } };
  return output.summary.violations.filter((v) => v.rule.severity === "error").map((v) => ({ rule: v.rule.name, from: v.from, to: v.to }));
}

const SKIP = new Set(["node_modules", ".svelte-kit", "build", "dist", "static"]);
function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (SKIP.has(entry.name) || entry.name.startsWith(".")) return [];
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return sources(full);
    return /\.(ts|svelte|js)$/.test(entry.name) ? [relative(REPO_ROOT, full).split(sep).join("/")] : [];
  });
}

describeFeature(feature, ({ Rule }) => {
  Rule(
    "Tutors Live shall be built from the shared packages, import nothing of the reader, and keep everything a browser loads in it from reaching a module only a server runs.",
    ({ RuleScenario }) => {
      RuleScenario("the layer rules, and a Live page that breaks each", ({ Given, Then, And }) => {
        let scratch = "";
        const write = (file: string, source: string) => {
          const path = join(scratch, file);
          mkdirSync(dirname(path), { recursive: true });
          writeFileSync(path, source);
        };
        const probe = (file: string, source: string) => {
          write(file, source);
          return violations([file], scratch);
        };
        Given("the layer rules", () => {
          expect(config.forbidden.length).toBeGreaterThan(0);
          scratch = mkdtempSync(join(tmpdir(), "tutors-apps-"));
          write("src/apps/reader/src/lib/lock-store.ts", "export const lockStore = {};\n");
          write("src/apps/live/src/lib/live-tab.ts", "export const liveTab = {};\n");
          write("src/services/community/src/services/live-activity.server.ts", "export const serviceRole = 'held by the server';\n");
        });
        Then("Tutors Live's source shall break none of them", async () => {
          expect(await violations(["src/apps/live/src"], REPO_ROOT)).toEqual([]);
        });
        And("a Live page that imports one of the reader's modules shall break {string}", async (_ctx, rule: string) => {
          const found = await probe("src/apps/live/src/routes/probe/+page.ts", 'import { lockStore } from "../../../../reader/src/lib/lock-store.ts";\nexport const load = () => ({ lockStore });\n');
          expect(found.map((v) => v.rule)).toContain(rule);
        });
        And("a Live page that imports the reader's server code for Live activity shall break {string}", async (_ctx, rule: string) => {
          const found = await probe("src/apps/live/src/routes/probe-server/+page.ts", 'import { serviceRole } from "../../../../../services/community/src/services/live-activity.server.ts";\nexport const load = () => ({ serviceRole });\n');
          expect(found.map((v) => v.rule)).toContain(rule);
        });
        And("a reader page that imports one of Tutors Live's modules shall break {string}", async (_ctx, rule: string) => {
          try {
            const found = await probe("src/apps/reader/src/routes/probe/+page.ts", 'import { liveTab } from "../../../../live/src/lib/live-tab.ts";\nexport const load = () => ({ liveTab });\n');
            expect(found.map((v) => v.rule)).toContain(rule);
          } finally {
            rmSync(scratch, { recursive: true, force: true });
          }
        });
      });
    }
  );

  Rule("Tutors shall drive Realtime channels only in its Supabase adapter and in the whiteboard editor's shared board, and reach Realtime from every page only through the gateway.", ({ RuleScenario }) => {
    RuleScenario("the source", ({ Given, Then, And }) => {
      let files: { file: string; text: string }[] = [];
      Given("every source file under src", () => {
        files = sources(join(REPO_ROOT, "src")).map((file) => ({ file, text: readFileSync(join(REPO_ROOT, file), "utf8") }));
        expect(files.length).toBeGreaterThan(100);
      });
      Then("only the Supabase adapter shall open, subscribe to or remove a Realtime channel", () => {
        const channels = files.filter(({ text }) => /\.(channel|removeChannel|removeAllChannels)\(/.test(text)).map(({ file }) => file);
        expect(channels).toEqual(["src/services/community/realtime-supabase/src/index.ts"]);
      });
      And("the whiteboard editor shall open one only for a shared board", () => {
        const editor = readFileSync(join(REPO_ROOT, "src/apps/reader/static/excalidraw-editor.html"), "utf8");
        expect(editor).toMatch(/\.channel\(/);
        // The page hands the editor a Supabase URL and key only for a shared board (WhiteboardViewer.svelte).
        const viewer = files.find(({ file }) => file.endsWith("content/whiteboard/WhiteboardViewer.svelte"))!.text;
        expect(viewer).toMatch(/supabaseUrl: isShared \? env\.PUBLIC_SUPABASE_URL : undefined/);
        expect(viewer).toMatch(/supabaseAnonKey: isShared \? env\.PUBLIC_SUPABASE_ANON_KEY : undefined/);
      });
      And("only the community package's own gateway module shall make a Realtime gateway", () => {
        const makers = files.filter(({ text, file }) => /createRealtimeGateway\(/.test(text) && !file.startsWith("src/services/community/realtime/")).map(({ file }) => file);
        expect(makers).toEqual(["src/services/community/src/services/realtime.ts"]);
      });
      And("the gateway shall fall back to the offline adapter when no Supabase project is configured", () => {
        const gateway = files.find(({ file }) => file === "src/services/community/src/services/realtime.ts")!.text;
        expect(gateway).toMatch(/supabaseRealtimeAdapter\(supabase\)\s*:\s*offlineAdapter/);
      });
    });
  });
});
