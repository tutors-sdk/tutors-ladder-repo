/**
 * Binds tests/bdd/features/developer/release.feature.
 *
 * The rung's real files are read only where the Rule is about them (the version, the packages,
 * the pack). Whether the rung is ready to release is `pnpm release:check`'s question, not
 * `pnpm check`'s, so the release checks run against small rungs made in a temporary folder.
 *
 * From rung 4 a pack builds the reader with `pnpm build:reader`, which takes seconds rather than
 * milliseconds. The rung is packed twice, once for the whole feature, and the Rules about the
 * reader read those two packs; the timeout is raised for this file alone. From rung 7 both packs
 * are given a made-up commit and build date, so Rule 0081 can look for them in what was built.
 */
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { expect, vi } from "vitest";
import { execFile, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { readRelease, releaseProblems, ROOT } from "../../../../tools/release/check.ts";
import { API_FILE, contractProblems, GOLDEN_FILE, LIVE_ROUTES_DIR, ROUTES_DIR, SCHEMA_FILE } from "../../../../tools/release/contract.ts";
import { ENV_CONTRACT_FILE, ENV_EXAMPLE, environmentProblems } from "../../../../tools/release/environment.ts";
import { MIGRATIONS_DIR } from "../../../../tools/release/migrations.ts";
import { REALTIME_MESSAGES_FILE, realtimeProblems } from "../../../../tools/release/realtime.ts";
import { entriesUnder, siteArchiveName, SUMS } from "../../../../tools/release/pack.ts";
import {
  builtFiles,
  IDENTITY_READERS,
  identityLeaks,
  identityReaderProblems,
  identityReaders,
  type App,
  appArchiveName,
  appBuild,
  APPS,
  READER_BUILD,
  releaseManifestName,
  serverPackage,
  VERSION_READERS,
  versionLeaks,
  versionReaders
} from "../../../../tools/release/reader.ts";
import { record } from "../../../../tools/release/record.ts";
import { GATES, gateProblems, type TestReport } from "../../../../tools/release/gates.ts";
import { storedSources } from "../../../../tools/release/stored.ts";
import { axeSweepProblems, type PlaywrightSuite } from "../../../../tools/release/verify.ts";

vi.setConfig({ testTimeout: 300_000 });

const feature = await loadFeature("tests/bdd/features/developer/release.feature");

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));

/** The made-up commit and build date both packs are given, as the release workflow gives the real ones. */
const IDENTITY = { GIT_SHA: "f00dcafe5eed1e55ab1e0ddba11c0ffeedeadd0c", SOURCE_DATE_EPOCH: "1924923906" };
const BUILT = "2030-12-31T05:05:06Z";

/**
 * The rung packed twice into two temporary folders, once for the whole feature: each pack builds the
 * reader. Each runs in a child process, one after the other, so this worker stays free to answer
 * vitest while the server is built: a minute of synchronous building times its messages out.
 */
const execFileAsync = promisify(execFile);
let packs: Promise<string[]> | undefined;
const packedTwice = () =>
  (packs ??= (async () => {
    const outs: string[] = [];
    for (let i = 0; i < 2; i++) {
      const out = fs.mkdtempSync(path.join(os.tmpdir(), "release-pack-"));
      const script = `import { packArtefacts } from ${JSON.stringify(pathToFileURL(path.join(ROOT, "tools", "release", "pack.ts")).href)};
packArtefacts(${JSON.stringify(ROOT)}, ${JSON.stringify(out)}, ${JSON.stringify(manifest.name)}, ${JSON.stringify(manifest.version)});`;
      await execFileAsync(process.execPath, ["--input-type=module", "--eval", script], { cwd: ROOT, env: { ...process.env, ...IDENTITY }, maxBuffer: 64 * 1024 * 1024 });
      outs.push(out);
    }
    return outs;
  })());

/** A temporary folder holding `files`, path → text. */
function folderWith(files: Record<string, string>): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "release-rung-"));
  for (const [name, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), text);
  }
  return root;
}

const packageAt = (version: string, extra: object = {}) => JSON.stringify({ name: "tutors-rung-3", version, private: true, license: "MIT", ...extra });
const CHANGELOG = "# Changelog\n\n## [Unreleased]\n\n## [1.0.0] - 2026-12-22\n\n- The first release.\n";

/** A rung holding a copy of this rung's contract files, the reader's route folders, the files its stored preferences and messages are read from, the environment contract and the migrations, at 1.0.0. */
const contractRung = () => {
  const root = folderWith({ "package.json": packageAt("1.0.0") });
  for (const file of [SCHEMA_FILE, GOLDEN_FILE, API_FILE, ENV_CONTRACT_FILE, ENV_EXAMPLE, REALTIME_MESSAGES_FILE, ...storedSources(ROOT)]) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.copyFileSync(path.join(ROOT, file), path.join(root, file));
  }
  for (const dir of [ROUTES_DIR, LIVE_ROUTES_DIR, MIGRATIONS_DIR]) fs.cpSync(path.join(ROOT, dir), path.join(root, dir), { recursive: true });
  return root;
};

/** Rewrites a text file in `root` through `change`, and fails if the change changed nothing. */
const editText = (root: string, file: string, change: (text: string) => string) => {
  const before = fs.readFileSync(path.join(root, file), "utf8");
  const after = change(before);
  expect(after).not.toBe(before);
  fs.writeFileSync(path.join(root, file), after);
};
const THEMES = path.join("src", "ui", "themes", "src", "services", "themes.svelte.ts");
/** Writes `text` to `file` in `root`, making its folders. */
const writeText = (root: string, file: string, text: string) => {
  fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  fs.writeFileSync(path.join(root, file), text);
};
const MESSAGES = path.join("src", "platform", "i18n", "src", "messages", "en.ts");

/** Rewrites a JSON file in `root` through `change`. */
const editJson = (root: string, file: string, change: (value: any) => void) => {
  const value = JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
  change(value);
  fs.writeFileSync(path.join(root, file), JSON.stringify(value));
};

describeFeature(feature, ({ Rule }) => {
  let root = "";
  let problems: string[] = [];
  let answers: string[] = [];
  let sums: string[] = [];

  Rule("When asked for its version, tutors shall print the version in the rung's package.json and exit zero.", ({ RuleScenario }) => {
    RuleScenario("each way of asking", ({ When, Then }) => {
      When("the author runs tutors with each of:", (_: unknown, rows: { flag: string }[]) => {
        answers = rows.map(({ flag }) => {
          const run = spawnSync(process.execPath, [path.join(ROOT, "src", "apps", "cli", "main.ts"), flag], { encoding: "utf8" });
          return `${run.status} ${run.stdout}`;
        });
      });
      Then("each answer shall be tutors and the root package.json version", () => {
        expect(answers).toEqual(answers.map(() => `0 tutors ${manifest.version}\n`));
      });
    });
  });

  Rule("When a release is checked, tutors shall name every reason the rung cannot be released as the version in its package.json.", ({ RuleScenario }) => {
    RuleScenario("a rung in order", ({ Given, When, Then }) => {
      Given("a rung at 1.0.0 with a changelog section for 1.0.0, a licence and a private package", () => {
        root = folderWith({ "package.json": packageAt("1.0.0"), "CHANGELOG.md": CHANGELOG, LICENSE: "MIT License\n" });
      });
      When("the release is checked", () => {
        problems = releaseProblems(readRelease(root));
      });
      Then("there shall be no problems", () => expect(problems).toEqual([]));
    });

    RuleScenario("a rung with four things wrong", ({ Given, When, Then }) => {
      Given("a rung at 1.1.0 with a changelog section for 1.0.0 only, no licence and a package that is not private", () => {
        root = folderWith({ "package.json": packageAt("1.1.0", { private: false }), "CHANGELOG.md": CHANGELOG });
      });
      When("the release is checked", () => {
        problems = releaseProblems(readRelease(root));
      });
      Then("the problems shall be:", (_: unknown, rows: { problem: string }[]) => {
        expect(problems).toEqual(rows.map(({ problem }) => problem));
      });
    });
  });

  Rule("When a release is packed, tutors shall write the same artefacts and the same SHA256SUMS from the same commit.", ({ RuleScenario }) => {
    RuleScenario("packed twice", ({ When, Then, And }) => {
      When("the rung is packed twice", async () => {
        sums = (await packedTwice()).map((out) => fs.readFileSync(path.join(out, SUMS), "utf8"));
      });
      Then("both SHA256SUMS shall be the same", () => expect(sums[0]).toBe(sums[1]));
      And("SHA256SUMS shall list the schema and the site's archive", () => {
        expect(sums[0]!.split("\n").filter(Boolean).map((line) => line.slice(66))).toEqual(expect.arrayContaining(["tutors-json.schema.json", siteArchiveName(manifest.name, manifest.version)]));
      });
    });
  });

  Rule("When a release is checked, tutors shall refuse a version whose bump is smaller than the change to the contract since the last release.", ({ RuleScenario }) => {
    const recorded = () => {
      root = contractRung();
      record(root);
    };
    const checkedAs = (_: unknown, version: string) => {
      problems = contractProblems(root, version);
    };

    RuleScenario("a field the last release wrote is gone", ({ Given, And, When, Then }) => {
      Given("a rung whose release 1.0.0 is recorded", recorded);
      And("the generator no longer writes the course's credits", () => editJson(root, GOLDEN_FILE, (golden) => delete golden.properties.credits));
      When("the release is checked as {string}", checkedAs);
      Then("the problem shall be {string}", (_: unknown, problem: string) => expect(problems).toEqual([problem]));
    });

    RuleScenario("an export is gone", ({ Given, And, When, Then }) => {
      Given("a rung whose release 1.0.0 is recorded", recorded);
      And("@tutors/model no longer exports decorateCourseTree", () => {
        const file = path.join(root, API_FILE);
        fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(/^export function decorateCourseTree.*\n/m, ""));
      });
      When("the release is checked as {string}", checkedAs);
      Then("the problem shall be {string}", (_: unknown, problem: string) => expect(problems).toEqual([problem]));
    });

    RuleScenario("an optional field is added", ({ Given, And, When, Then }) => {
      Given("a rung whose release 1.0.0 is recorded", recorded);
      And("the schema gains an optional licence on the course", () => editJson(root, SCHEMA_FILE, (schema) => (schema.$defs.course.properties.licence = { type: "string" })));
      When("the release is checked as {string}", checkedAs);
      Then("there shall be no problems", () => expect(problems).toEqual([]));
    });

    RuleScenario("the first release", ({ Given, When, Then }) => {
      Given("a rung with no record of a release", () => {
        root = contractRung();
      });
      When("the release is checked as {string}", checkedAs);
      Then("there shall be no problems", () => expect(problems).toEqual([]));
    });
  });

  Rule("tutors shall carry one version, in the root package.json, and keep every package private.", ({ RuleScenario }) => {
    let manifests: { file: string; version: string; private: boolean }[] = [];

    RuleScenario("the workspace as it stands", ({ When, Then, And }) => {
      When("the workspace's package.json files are read", () => {
        // From rung 7 some packages sit a level deeper, as src/services/identity/connect does.
        manifests = ["package.json", ...fs.globSync("src/**/package.json", { cwd: ROOT, exclude: (file) => file.includes("node_modules") }).sort()].map((file) => {
          const { version, private: isPrivate } = JSON.parse(fs.readFileSync(path.join(ROOT, file), "utf8"));
          return { file: file.split(path.sep).join("/"), version, private: isPrivate === true };
        });
      });
      Then("only the root shall have a version other than 0.0.0", () => {
        expect(manifests.filter((m) => m.version !== "0.0.0").map((m) => m.file)).toEqual(["package.json"]);
      });
      And("every package shall be private", () => {
        expect(manifests.filter((m) => !m.private).map((m) => m.file)).toEqual([]);
      });
    });
  });

  Rule("When a release is packed, tutors shall build the reader and Tutors Live once each, ship each build as one archive, and name both in one manifest, with every file in each, its size and its SHA-256.", ({ RuleScenario }) => {
    let out = "";
    let parts: { name: App; asset: string; size: number; sha256: string; files: { path: string; size: number; sha256: string }[] }[] = [];
    const releaseManifestFile = releaseManifestName(manifest.name, manifest.version);

    RuleScenario("the apps as packed", ({ When, Then, And }) => {
      When("the rung is packed", async () => {
        out = (await packedTwice())[0]!;
        parts = JSON.parse(fs.readFileSync(path.join(out, releaseManifestFile), "utf8")).parts;
      });
      Then("SHA256SUMS shall list the reader's archive, Live's archive and the release's manifest", () => {
        const names = fs.readFileSync(path.join(out, SUMS), "utf8").split("\n").filter(Boolean).map((line) => line.slice(66));
        expect(names).toEqual(expect.arrayContaining([appArchiveName(manifest.name, "reader", manifest.version), appArchiveName(manifest.name, "live", manifest.version), releaseManifestFile]));
      });
      And("the manifest shall name each archive with its SHA-256 and every file in it, with its size and SHA-256", () => {
        expect(parts.map((part) => part.name)).toEqual(["live", "reader"]);
        for (const part of parts) {
          expect(part.asset).toBe(appArchiveName(manifest.name, part.name, manifest.version));
          expect(part.sha256).toBe(createHash("sha256").update(fs.readFileSync(path.join(out, part.asset))).digest("hex"));
          // The pack has just built each app, so its build folder holds the files the archive was made from.
          const top = part.asset.replace(/\.zip$/, "");
          const build = path.join(ROOT, appBuild(part.name));
          expect(part.files).toEqual(builtFiles([...entriesUnder(build, `${top}/build`), { name: `${top}/package.json`, data: Buffer.from(serverPackage(ROOT, build, part.name)) }]));
          expect(part.files.length).toBeGreaterThan(10);
        }
      });
      And("each archive shall hold its server's build/index.js and the package.json a host installs its packages from", () => {
        for (const part of parts) {
          const top = part.asset.replace(/\.zip$/, "");
          expect(part.files.map((file) => file.path)).toEqual(expect.arrayContaining([`${top}/build/index.js`, `${top}/build/handler.js`, `${top}/package.json`]));
          const { name, dependencies } = JSON.parse(serverPackage(ROOT, path.join(ROOT, appBuild(part.name)), part.name));
          expect(name).toBe(`tutors-${part.name}-server`);
          // What each server imports at run time and leaves out of its build: the reader, for one, supabase-js.
          expect(Object.keys(dependencies).length).toBeGreaterThan(0);
          if (part.name === "reader") expect(dependencies).toHaveProperty("@supabase/supabase-js");
        }
      });
    });
  });

  Rule('tutors shall show the release version in each built app in exactly one place, an element marked data-tutors-build="version".', ({ RuleScenario }) => {
    let built: { name: string; data: Buffer }[] = [];
    let version = "";

    RuleScenario("the apps as built", ({ Given, Then }) => {
      Given("the reader and Tutors Live the rung packs", async () => {
        await packedTwice();
        version = manifest.version;
      });
      Then("the release version shall appear in each only inside the marked element", () => {
        for (const app of APPS) expect(versionLeaks(entriesUnder(path.join(ROOT, appBuild(app)), "build"), version), app).toEqual([]);
      });
    });

    RuleScenario("the reader's source", ({ When, Then }) => {
      let readers: string[] = [];
      When("the rung's source is read for the release version", () => {
        readers = versionReaders(ROOT);
      });
      Then("only the CLI, the shared build configuration, each app's server and GET /version, and TutorsVersion.svelte shall read it", () => {
        expect(readers).toEqual(VERSION_READERS);
      });
    });

    RuleScenario("a page that names the version a second time", ({ Given, Then }) => {
      Given("a built reader whose page title also carries the version {string}", (_: unknown, given: string) => {
        version = given;
        built = [
          { name: "200.html", data: Buffer.from(`<html><head><title>Tutors ${given}</title></head><body></body></html>`) },
          { name: "_app/nodes/2.js", data: Buffer.from(`const t=\`<p data-tutors-build="version"> </p>\`;set(t, "Tutors v:${given}");`) }
        ];
      });
      Then("the problems shall be:", (_: unknown, rows: { problem: string }[]) => {
        expect(versionLeaks(built, version)).toEqual(rows.map(({ problem }) => problem));
      });
    });
  });

  Rule("When a release is checked, tutors shall refuse a version whose bump is smaller than the change to the reader's routes since the last release.", ({ RuleScenario }) => {
    const recorded = () => {
      root = contractRung();
      record(root);
    };
    const checkedAs = (_: unknown, version: string) => {
      problems = contractProblems(root, version);
    };

    RuleScenario("a route is removed", ({ Given, And, When, Then }) => {
      Given("a rung whose release 1.0.0 is recorded", recorded);
      And("the reader no longer has its wall route", () => fs.rmSync(path.join(root, ROUTES_DIR, "(course-reader)", "wall"), { recursive: true }));
      When("the release is checked as {string}", checkedAs);
      Then("the problem shall be {string}", (_: unknown, problem: string) => expect(problems).toEqual([problem]));
    });

    RuleScenario("a route is added", ({ Given, And, When, Then }) => {
      Given("a rung whose release 1.0.0 is recorded", recorded);
      And("the reader gains a search route", () => {
        const page = path.join(root, ROUTES_DIR, "(course-reader)", "search", "[courseid]", "+page.svelte");
        fs.mkdirSync(path.dirname(page), { recursive: true });
        fs.writeFileSync(page, "<h1>Search</h1>\n");
      });
      When("the release is checked as {string}", checkedAs);
      Then("there shall be no problems", () => expect(problems).toEqual([]));
    });

    RuleScenario("a server route is removed", ({ Given, And, When, Then }) => {
      Given("a rung whose release 1.0.0 is recorded", recorded);
      And("the reader's server no longer answers /api/me", () => fs.rmSync(path.join(root, ROUTES_DIR, "api", "me"), { recursive: true }));
      When("the release is checked as {string}", checkedAs);
      Then("the problem shall be {string}", (_: unknown, problem: string) => expect(problems).toEqual([problem]));
    });
  });

  Rule("When a release is verified, tutors shall run the browser tests against the reader's and Tutors Live's archives, each started as a host would start it, and build nothing of its own.", ({ RuleScenario }) => {
    RuleScenario("the browser tests, pointed at the archives", ({ When, Then, And }) => {
      const unpacked = path.join(os.tmpdir(), "tutors-rung-08-reader-1.0.0");
      const unpackedLive = path.join(os.tmpdir(), "tutors-rung-08-live-1.0.0");
      let webServers: { command: string; env?: Record<string, string> }[] = [];
      When("the browser tests are configured with TUTORS_E2E_ARTEFACT and TUTORS_E2E_LIVE_ARTEFACT naming the archives, unpacked", async () => {
        vi.stubEnv("TUTORS_E2E_ARTEFACT", unpacked);
        vi.stubEnv("TUTORS_E2E_LIVE_ARTEFACT", unpackedLive);
        vi.resetModules();
        webServers = (await import("../../../../playwright.config.ts")).default.webServer as { command: string; env?: Record<string, string> }[];
        vi.unstubAllEnvs();
      });
      Then("their anonymous web server shall start the reader archive's build/index.js and build nothing", () => {
        expect(webServers[0]!.command).toBe(`node ${JSON.stringify(path.join(unpacked, "build", "index.js"))}`);
        expect(webServers[0]!.env).toMatchObject({ PORT: "4173" });
      });
      And("their signed-in web server shall start the reader archive's handler behind the stand-in GitHub", () => {
        expect(webServers[1]!.command).toBe(`node tools/dev-signed-in.ts --built --build-dir ${JSON.stringify(path.join(unpacked, "build"))} --port 4174`);
      });
      And("their Live web server shall start the Live archive's build/index.js", () => {
        expect(webServers[2]!.command).toBe(`node ${JSON.stringify(path.join(unpackedLive, "build", "index.js"))}`);
        expect(webServers[2]!.env).toMatchObject({ PORT: "4175", PUBLIC_ANON_MODE: "FALSE" });
        expect(webServers.map((server) => server.command).join(" ")).not.toMatch(/build:reader|build:live|preview/);
      });
    });
  });

  Rule("When a release is checked, tutors shall refuse a version whose bump is smaller than the change to the preferences the reader stores since the last release.", ({ RuleScenario }) => {
    const recorded = () => {
      root = contractRung();
      record(root);
    };
    const checkedAs = (_: unknown, version: string) => {
      problems = contractProblems(root, version);
    };

    RuleScenario("a theme is renamed", ({ Given, And, When, Then }) => {
      Given("a rung whose release 1.0.0 is recorded", recorded);
      And('the reader\'s "rose" theme is renamed "rosewood"', () => editText(root, THEMES, (text) => text.replace('{ name: "rose",', '{ name: "rosewood",')));
      When("the release is checked as {string}", checkedAs);
      Then("the problem shall be {string}", (_: unknown, problem: string) => expect(problems).toEqual([problem]));
    });

    RuleScenario("a theme is added", ({ Given, And, When, Then }) => {
      Given("a rung whose release 1.0.0 is recorded", recorded);
      And('the reader gains a "sepia" theme', () => editText(root, THEMES, (text) => text.replace('{ name: "rose",', '{ name: "sepia", icons: FluentIconLib },\n    { name: "rose",')));
      When("the release is checked as {string}", checkedAs);
      Then("there shall be no problems", () => expect(problems).toEqual([]));
    });

    RuleScenario("a key stored that the contract does not know", ({ Given, And, When, Then }) => {
      Given("a rung whose release 1.0.0 is recorded", recorded);
      And("a source file that stores localStorage.fontSize", () => {
        fs.writeFileSync(path.join(root, "src", "ui", "font-size.ts"), 'export const setFontSize = (size: string) => {\n  localStorage.fontSize = size;\n};\n');
      });
      When("the release is checked as {string}", checkedAs);
      Then("the problem shall be {string}", (_: unknown, problem: string) => expect(problems).toEqual([problem]));
    });
  });

  Rule("When a release is checked, tutors shall refuse a version whose bump is smaller than the change to the reader's message keys since the last release.", ({ RuleScenario }) => {
    const recorded = () => {
      root = contractRung();
      record(root);
    };
    const checkedAs = (_: unknown, version: string) => {
      problems = contractProblems(root, version);
    };

    RuleScenario("a message key is removed", ({ Given, And, When, Then }) => {
      Given("a rung whose release 1.0.0 is recorded", recorded);
      And("English no longer has the message {string}", (_: unknown, key: string) => editText(root, MESSAGES, (text) => text.replace(new RegExp(`^\\s*"${key.replace(/\./g, "\\.")}":.*\\r?\\n`, "m"), "")));
      When("the release is checked as {string}", checkedAs);
      Then("the problem shall be {string}", (_: unknown, problem: string) => expect(problems).toEqual([problem]));
    });

    RuleScenario("a message key is added", ({ Given, And, When, Then }) => {
      Given("a rung whose release 1.0.0 is recorded", recorded);
      And("English gains the message {string}", (_: unknown, key: string) => editText(root, MESSAGES, (text) => text.replace("const en = {", `const en = {\n  "${key}": "Sponsor",`)));
      When("the release is checked as {string}", checkedAs);
      Then("there shall be no problems", () => expect(problems).toEqual([]));
    });
  });

  Rule("If the test that every language has every message, or the offline accessibility checks, did not run and pass, then tutors shall refuse the release.", ({ RuleScenario }) => {
    RuleScenario("the gates", ({ Given, Then }) => {
      /** A report in which each gate's assertion has the status given, or is absent. */
      const reportWith = (statuses: (string | undefined)[]): TestReport => ({
        testResults: GATES.map((gate, i) => ({ assertionResults: statuses[i] === undefined ? [] : [{ fullName: `${gate.block} ${gate.test}`, status: statuses[i]! }] }))
      });
      const reports: Record<string, TestReport> = {
        "both ran and passed": reportWith(["passed", "passed"]),
        "the languages test did not run": reportWith([undefined, "passed"]),
        "the accessibility checks failed": reportWith(["passed", "failed"])
      };
      Given("the tests a release may not ship without", () => {
        expect(GATES.map((gate) => gate.file)).toEqual(["tests/bdd/steps/preferences.steps.ts", "tests/unit/accessibility.test.ts"]);
        for (const gate of GATES) expect(fs.readFileSync(path.join(ROOT, gate.file), "utf8")).toContain(gate.test);
      });
      Then("the release shall be refused for each of:", (_: unknown, rows: { report: string; problem: string }[]) => {
        for (const { report, problem } of rows) expect(gateProblems(reports[report]!), report).toEqual(problem === "" ? [] : [problem]);
      });
    });
  });

  Rule("If the axe sweep did not run against the reader's archive and pass, then tutors shall refuse to call the release verified.", ({ RuleScenario }) => {
    RuleScenario("the sweep", ({ Given, Then }) => {
      const spec = (title: string, status: string) => ({ title, tests: [{ status }] });
      const reportOf = (specs: { title: string; tests: { status: string }[] }[]): { suites: PlaywrightSuite[] } => ({
        suites: [{ title: "preferences.spec.ts", suites: [{ title: "accessibility", specs }] }]
      });
      const reports: Record<string, { suites: PlaywrightSuite[] }> = {
        "the axe tests passed": reportOf([spec("axe finds no violation on a note page in dark", "expected"), spec("every preference survives a reload", "expected")]),
        "an axe test failed": reportOf([spec("axe finds no violation on a note page in dark", "unexpected")]),
        "no axe test ran": reportOf([spec("every preference survives a reload", "expected")])
      };
      Given("the browser tests' report", () => {
        expect(fs.readFileSync(path.join(ROOT, "tests", "e2e", "preferences.spec.ts"), "utf8")).toMatch(/test\(`axe /);
      });
      Then("release:verify shall answer each of:", (_: unknown, rows: { report: string; problem: string }[]) => {
        for (const { report, problem } of rows) expect(axeSweepProblems(reports[report]!), report).toEqual(problem === "" ? [] : [problem]);
      });
    });
  });
  Rule("When a release is checked, tutors shall refuse a version whose bump is smaller than the change to the environment contract since the last release.", ({ RuleScenario }) => {
    const recorded = () => {
      root = contractRung();
      record(root);
    };
    const checkedAs = (_: unknown, version: string) => {
      problems = contractProblems(root, version);
    };
    const gains = (_: unknown, name: string, level: string) =>
      editText(root, ENV_CONTRACT_FILE, (text) => text.replace("export const ENV_CONTRACT = {", `export const ENV_CONTRACT = {\n  ${name}: { secret: true, apps: { reader: '${level}' } },`));

    RuleScenario("a variable a deployment needs is added", ({ Given, And, When, Then }) => {
      Given("a rung whose release 1.0.0 is recorded", recorded);
      And("the environment contract gains {string}, {string}", gains);
      When("the release is checked as {string}", checkedAs);
      Then("the problem shall be {string}", (_: unknown, problem: string) => expect(problems).toEqual([problem]));
    });

    RuleScenario("an optional variable is added", ({ Given, And, When, Then }) => {
      Given("a rung whose release 1.0.0 is recorded", recorded);
      And("the environment contract gains {string}, {string}", gains);
      When("the release is checked as {string}", checkedAs);
      Then("there shall be no problems", () => expect(problems).toEqual([]));
    });

    RuleScenario("a variable is removed", ({ Given, And, When, Then }) => {
      Given("a rung whose release 1.0.0 is recorded", recorded);
      And("the environment contract no longer has {word}", (_: unknown, name: string) => editText(root, ENV_CONTRACT_FILE, (text) => text.replace(new RegExp(`^\\s*${name}:.*\\r?\\n`, "m"), "")));
      When("the release is checked as {string}", checkedAs);
      Then("the problem shall be {string}", (_: unknown, problem: string) => expect(problems).toEqual([problem]));
    });
  });

  Rule("If a migration the last release recorded has been edited, renamed or removed, then tutors shall refuse the release, whatever its version.", ({ RuleScenario }) => {
    RuleScenario("a released migration is edited", ({ Given, And, When, Then }) => {
      Given("a rung whose release 1.0.0 is recorded", () => {
        root = contractRung();
        record(root);
      });
      And("the released migration {string} is edited", (_: unknown, file: string) => editText(root, path.join(MIGRATIONS_DIR, file), (text) => `${text}\n-- one more line\n`));
      When("the release is checked as {string}", (_: unknown, version: string) => {
        problems = contractProblems(root, version);
      });
      Then("the problem shall be {string}", (_: unknown, problem: string) => expect(problems).toEqual([problem]));
    });
  });

  Rule("When a release is checked, tutors shall refuse a version below a major one whose new migration removes or narrows what the previous release may still use.", ({ RuleScenario }) => {
    const recorded = () => {
      root = contractRung();
      record(root);
    };
    const checkedAs = (_: unknown, version: string) => {
      problems = contractProblems(root, version);
    };
    const drops = (_: unknown, column: string, table: string) => writeText(root, path.join(MIGRATIONS_DIR, "20270101000000_drop_sentiment.sql"), `ALTER TABLE public."${table}" DROP COLUMN ${column};\n`);

    RuleScenario("a new migration drops a column", ({ Given, And, When, Then }) => {
      Given("a rung whose release 1.0.0 is recorded", recorded);
      And("a new migration that drops the column {string} of {string}", drops);
      When("the release is checked as {string}", checkedAs);
      Then("the problem shall be {string}", (_: unknown, problem: string) => expect(problems).toEqual([problem]));
    });

    RuleScenario("the same migration in a major release", ({ Given, And, When, Then }) => {
      Given("a rung whose release 1.0.0 is recorded", recorded);
      And("a new migration that drops the column {string} of {string}", drops);
      When("the release is checked as {string}", checkedAs);
      Then("there shall be no problems", () => expect(problems).toEqual([]));
    });

    RuleScenario("a new migration only adds", ({ Given, And, When, Then }) => {
      Given("a rung whose release 1.0.0 is recorded", recorded);
      And("a new migration that adds a column with a default", () =>
        writeText(root, path.join(MIGRATIONS_DIR, "20270101000000_add_theme.sql"), `ALTER TABLE public."tutors-connect-users" ADD COLUMN theme text NOT NULL DEFAULT 'tutors';\n`)
      );
      When("the release is checked as {string}", checkedAs);
      Then("there shall be no problems", () => expect(problems).toEqual([]));
    });
  });

  Rule("tutors shall answer the release version, the commit and the build date at GET /version, and keep the commit and the build date out of every other answer.", ({ RuleScenario, RuleScenarioOutline }) => {
    RuleScenarioOutline("the route", ({ Given, When, Then }, variables) => {
      let answer: Record<string, unknown> = {};
      Given("a build of the <app>'s server with the commit and the date it was made from", () => {
        // What @tutors/app-config's Vite config writes into the build.
        vi.stubGlobal("APP_VERSION", manifest.version);
        vi.stubGlobal("BUILD_REVISION", IDENTITY.GIT_SHA);
        vi.stubGlobal("BUILD_DATE", BUILT);
      });
      When("GET /version is asked", async () => {
        const route = variables.app === "live" ? await import("../../../../src/apps/live/src/routes/version/+server.ts") : await import("../../../../src/apps/reader/src/routes/version/+server.ts");
        const response = await (route.GET as unknown as () => Response)();
        answer = { status: response.status, cache: response.headers.get("cache-control"), ...(await response.json()) };
        vi.unstubAllGlobals();
      });
      Then("the answer shall be <name>, the release version, that commit and that date", () => {
        expect(answer).toEqual({ status: 200, cache: "no-store", app: variables.name, version: manifest.version, revision: IDENTITY.GIT_SHA, built: BUILT, clock: "system" });
      });
    });

    RuleScenario("the apps as built", ({ Given, Then }) => {
      Given("the reader and Tutors Live the rung packs, built with a commit and a date", async () => {
        await packedTwice();
      });
      Then("the commit and the date shall be in each server's code and in no file a browser is sent", () => {
        for (const app of APPS) {
          const built = entriesUnder(path.join(ROOT, appBuild(app)), "build");
          expect(identityLeaks(built, { revision: IDENTITY.GIT_SHA, built: BUILT }), app).toEqual([]);
          expect(built.filter(({ name, data }) => name.startsWith("build/client/") && data.includes(IDENTITY.GIT_SHA)).map(({ name }) => name), app).toEqual([]);
        }
      });
    });

    RuleScenario("the rung's source", ({ When, Then }) => {
      let readers: string[] = [];
      When("the rung's source is read for the commit and the build date", () => {
        readers = identityReaders(ROOT);
      });
      Then("only the shared build configuration, each app's declaration and each GET /version shall name them", () => {
        expect(readers).toEqual(IDENTITY_READERS);
      });
    });

    RuleScenario("a second route that answers the commit", ({ Given, Then }) => {
      Given("a rung whose source also answers the commit at GET /health", () => {
        root = folderWith({ "package.json": packageAt("1.0.0") });
        for (const file of IDENTITY_READERS) writeText(root, file, fs.readFileSync(path.join(ROOT, file), "utf8"));
        writeText(root, "src/apps/reader/src/routes/health/+server.ts", 'export const GET = () => new Response(JSON.stringify({ ok: true, revision: BUILD_REVISION }));\n');
      });
      Then("the problems shall be:", (_: unknown, rows: { problem: string }[]) => {
        expect(identityReaderProblems(root)).toEqual(rows.map(({ problem }) => problem));
      });
    });
  });

  Rule("If .env.example does not name every variable the environment contract declares, or the code reads a variable the contract does not declare, then tutors shall refuse the release.", ({ RuleScenario }) => {
    const checked = () => {
      problems = environmentProblems(root);
    };

    RuleScenario("the rung as it stands", ({ When, Then }) => {
      When("the environment contract is checked against the code and .env.example", () => {
        root = ROOT;
        checked();
      });
      Then("there shall be no problems", () => expect(problems).toEqual([]));
    });

    RuleScenario("a variable missing from .env.example, and one the contract does not know", ({ Given, And, When, Then }) => {
      Given("a rung whose .env.example has no {word} line", (_: unknown, name: string) => {
        root = folderWith({ "package.json": packageAt("1.0.0") });
        for (const file of [ENV_CONTRACT_FILE, ENV_EXAMPLE]) writeText(root, file, fs.readFileSync(path.join(ROOT, file), "utf8"));
        // The whole source, for the reads every package makes; not what is installed or built.
        fs.cpSync(path.join(ROOT, "src"), path.join(root, "src"), { recursive: true, filter: (from) => !/[\\/](node_modules|\.svelte-kit|build)$/.test(from) });
        editText(root, ENV_EXAMPLE, (text) => text.replace(new RegExp(`^${name}=.*\\r?\\n`, "m"), ""));
      });
      And("a server module that reads {word}", (_: unknown, name: string) =>
        writeText(root, "src/apps/reader/src/lib/server/mail.ts", `import * as env from "$app/env/private";\n\nexport const mailer = () => env.${name};\n`)
      );
      When("the environment contract is checked against the code and .env.example", checked);
      Then("the problems shall be:", (_: unknown, rows: { problem: string }[]) => expect(problems).toEqual(rows.map(({ problem }) => problem)));
    });
  });

  Rule("When a release is checked, tutors shall refuse a version whose bump is smaller than the change to the Realtime messages since the last release.", ({ RuleScenario }) => {
    const recorded = () => {
      root = contractRung();
      record(root);
    };
    const checkedAs = (_: unknown, version: string) => {
      problems = contractProblems(root, version);
    };

    RuleScenario("a field is removed", ({ Given, And, When, Then }) => {
      Given("a rung whose release 1.0.0 is recorded", recorded);
      And("the learning event's user no longer carries {string}", (_: unknown, field: string) =>
        editText(root, REALTIME_MESSAGES_FILE, (text) => text.replace(new RegExp(`^  ${field}: string;\\r?\\n`, "m"), ""))
      );
      When("the release is checked as {string}", checkedAs);
      Then("the problem shall be {string}", (_: unknown, problem: string) => expect(problems).toEqual([problem]));
    });

    RuleScenario("a field is retyped", ({ Given, And, When, Then }) => {
      Given("a rung whose release 1.0.0 is recorded", recorded);
      And("the learning event's {string} becomes a string", (_: unknown, field: string) =>
        editText(root, REALTIME_MESSAGES_FILE, (text) => text.replace(`  ${field}: boolean = $state(false);`, `  ${field}: string = $state("");`))
      );
      When("the release is checked as {string}", checkedAs);
      Then("the problem shall be {string}", (_: unknown, problem: string) => expect(problems).toEqual([problem]));
    });

    RuleScenario("a field is added", ({ Given, And, When, Then }) => {
      Given("a rung whose release 1.0.0 is recorded", recorded);
      And("the learning event gains an optional {string}", (_: unknown, field: string) =>
        editText(root, REALTIME_MESSAGES_FILE, (text) => text.replace(`  type: string = $state("");`, `  type: string = $state("");\n  ${field}?: number = $state();`))
      );
      When("the release is checked as {string}", checkedAs);
      Then("there shall be no problems", () => expect(problems).toEqual([]));
    });
  });

  Rule("If the code sends or listens for a Realtime event that RealtimeMessages does not name, then tutors shall refuse the release.", ({ RuleScenario }) => {
    const checked = () => {
      problems = realtimeProblems(root);
    };

    RuleScenario("the rung as it stands", ({ When, Then }) => {
      When("the Realtime events in the code are checked against RealtimeMessages", () => {
        root = ROOT;
        checked();
      });
      Then("there shall be no problems", () => expect(problems).toEqual([]));
    });

    RuleScenario("an event the contract does not name", ({ Given, When, Then }) => {
      Given("a rung whose Live feed also listens for {string}", (_: unknown, event: string) => {
        root = folderWith({ "package.json": packageAt("1.0.0") });
        writeText(root, REALTIME_MESSAGES_FILE, fs.readFileSync(path.join(ROOT, REALTIME_MESSAGES_FILE), "utf8"));
        writeText(root, "src/services/community/src/services/wave.ts", `import { topics } from "@tutors/realtime";\n\nrealtime.subscribe(topics.platformActivity(), { events: ["${event}"], onMessage: () => {} });\n`);
      });
      When("the Realtime events in the code are checked against RealtimeMessages", checked);
      Then("the problems shall be:", (_: unknown, rows: { problem: string }[]) => expect(problems).toEqual(rows.map(({ problem }) => problem)));
    });
  });
});
