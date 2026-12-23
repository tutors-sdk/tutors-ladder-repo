/**
 * Binds tests/bdd/features/developer/release.feature.
 *
 * The rung's real files are read only where the Rule is about them (the version, the packages,
 * the pack). Whether the rung is ready to release is `pnpm release:check`'s question, not
 * `pnpm check`'s, so the release checks run against small rungs made in a temporary folder.
 *
 * From rung 4 a pack builds the reader with `pnpm build:reader`, which takes seconds rather than
 * milliseconds. The rung is packed twice, once for the whole feature, and the Rules about the
 * reader read those two packs; the timeout is raised for this file alone.
 */
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { expect, vi } from "vitest";
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as http from "node:http";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import * as os from "node:os";
import * as path from "node:path";
import { readRelease, releaseProblems, ROOT } from "../../../../tools/release/check.ts";
import { API_FILE, contractProblems, GOLDEN_FILE, ROUTES_DIR, SCHEMA_FILE } from "../../../../tools/release/contract.ts";
import { entriesUnder, packArtefacts, siteArchiveName, SUMS } from "../../../../tools/release/pack.ts";
import { builtFiles, READER_BUILD, readerArchiveName, readerManifestName, VERSION_READERS, versionLeaks, versionReaders } from "../../../../tools/release/reader.ts";
import { record } from "../../../../tools/release/record.ts";
import { serve, unpack } from "../../../../tools/release/serve.ts";
import { GATES, gateProblems, type TestReport } from "../../../../tools/release/gates.ts";
import { storedSources } from "../../../../tools/release/stored.ts";
import { axeSweepProblems, type PlaywrightSuite } from "../../../../tools/release/verify.ts";

vi.setConfig({ testTimeout: 300_000 });

const feature = await loadFeature("tests/bdd/features/developer/release.feature");

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));

/** The rung packed twice into two temporary folders, once for the whole feature: each pack builds the reader. */
let packs: string[] | undefined;
const packedTwice = () =>
  (packs ??= [1, 2].map(() => {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), "release-pack-"));
    packArtefacts(ROOT, out, manifest.name, manifest.version);
    return out;
  }));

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

/** A rung holding a copy of this rung's contract files, the reader's route folders and the files its stored preferences and messages are read from, at 1.0.0. */
const contractRung = () => {
  const root = folderWith({ "package.json": packageAt("1.0.0") });
  for (const file of [SCHEMA_FILE, GOLDEN_FILE, API_FILE, ...storedSources(ROOT)]) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.copyFileSync(path.join(ROOT, file), path.join(root, file));
  }
  fs.cpSync(path.join(ROOT, ROUTES_DIR), path.join(root, ROUTES_DIR), { recursive: true });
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
      When("the rung is packed twice", () => {
        sums = packedTwice().map((out) => fs.readFileSync(path.join(out, SUMS), "utf8"));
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
        manifests = ["package.json", ...fs.globSync("src/*/*/package.json", { cwd: ROOT })].map((file) => {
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

  Rule("When a release is packed, tutors shall build the reader once and ship that build as one archive, with a manifest of every file in it, its size and its SHA-256.", ({ RuleScenario }) => {
    const archive = readerArchiveName(manifest.name, manifest.version);
    let out = "";
    let listed: { path: string; size: number; sha256: string }[] = [];

    RuleScenario("the reader as packed", ({ When, Then, And }) => {
      When("the rung is packed", () => {
        out = packedTwice()[0]!;
        listed = JSON.parse(fs.readFileSync(path.join(out, readerManifestName(manifest.name, manifest.version)), "utf8")).files;
      });
      Then("SHA256SUMS shall list the reader's archive and its manifest", () => {
        const names = fs.readFileSync(path.join(out, SUMS), "utf8").split("\n").filter(Boolean).map((line) => line.slice(66));
        expect(names).toEqual(expect.arrayContaining([archive, readerManifestName(manifest.name, manifest.version)]));
      });
      And("the manifest shall list every file in the reader's archive, with its size and SHA-256", () => {
        // The pack has just built the reader, so the build folder holds the files the archive was made from.
        expect(listed).toEqual(builtFiles(entriesUnder(path.join(ROOT, READER_BUILD), archive.replace(/\.zip$/, ""))));
        expect(listed.length).toBeGreaterThan(10);
      });
      And("the reader's archive shall hold the single-page app's 200.html", () => {
        expect(listed.map((file) => file.path)).toContain(`${archive.replace(/\.zip$/, "")}/200.html`);
      });
    });
  });

  Rule('tutors shall show the release version in the built reader in exactly one place, an element marked data-tutors-build="version".', ({ RuleScenario }) => {
    let built: { name: string; data: Buffer }[] = [];
    let version = "";

    RuleScenario("the reader as built", ({ Given, Then }) => {
      Given("the reader the rung packs", () => {
        packedTwice();
        built = entriesUnder(path.join(ROOT, READER_BUILD), "build");
        version = manifest.version;
      });
      Then("the release version shall appear in it only inside the marked element", () => {
        expect(versionLeaks(built, version)).toEqual([]);
      });
    });

    RuleScenario("the reader's source", ({ When, Then }) => {
      let readers: string[] = [];
      When("the rung's source is read for the release version", () => {
        readers = versionReaders(ROOT);
      });
      Then("only the CLI, the reader's build configuration and TutorsVersion.svelte shall read it", () => {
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
  });

  Rule("When a release is verified, tutors shall run the browser tests against the reader's archive, served as plain files with the single-page app's fallback, and build nothing of its own.", ({ RuleScenario }) => {
    const archive = () => path.join(packedTwice()[0]!, readerArchiveName(manifest.name, manifest.version));

    RuleScenario("the archive, served", ({ Given, When, Then, And }) => {
      let served = "";
      let server: Server | undefined;
      /** GET `at` from the server, exactly as written: no client tidies the path first. */
      const get = (at: string) =>
        new Promise<{ status: number; body: string }>((resolve, reject) => {
          const { port } = server!.address() as AddressInfo;
          http
            .get({ host: "localhost", port, path: at }, (response) => {
              let body = "";
              response.setEncoding("utf8");
              response.on("data", (chunk: string) => (body += chunk));
              response.on("end", () => resolve({ status: response.statusCode ?? 0, body }));
            })
            .on("error", reject);
        });

      Given("the reader's archive the rung packs, unpacked", () => {
        served = unpack(archive());
      });
      When("it is served as plain files", async () => {
        server = await serve(served, 0);
      });
      Then("its tutors.json shall be answered with that file", async () => {
        expect(await get("/tutors.json")).toEqual({ status: 200, body: fs.readFileSync(path.join(served, "tutors.json"), "utf8") });
      });
      And("a deep link shall be answered with the single-page app's 200.html", async () => {
        expect(await get("/lab/localhost:4173/topic-01/unit-1/book-a")).toEqual({ status: 200, body: fs.readFileSync(path.join(served, "200.html"), "utf8") });
      });
      And("a path that climbs out of it shall be answered from inside it, with 200.html", async () => {
        // The archive's folder sits three levels below the system's temporary folder.
        expect(await get("/..%2F..%2F..%2F..%2Fpackage.json")).toEqual({ status: 200, body: fs.readFileSync(path.join(served, "200.html"), "utf8") });
        server!.close();
      });
    });

    RuleScenario("the browser tests, pointed at the archive", ({ When, Then }) => {
      let webServer: { command: string } | undefined;
      When("the browser tests are configured with TUTORS_E2E_ARTEFACT naming the archive", async () => {
        vi.stubEnv("TUTORS_E2E_ARTEFACT", archive());
        webServer = (await import("../../../../playwright.config.ts")).default.webServer as { command: string };
        vi.unstubAllEnvs();
      });
      Then("their web server shall serve that archive and build nothing", () => {
        expect(webServer!.command).toBe(`node tools/release/serve.ts ${JSON.stringify(archive())} --port 4173`);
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
});
