/**
 * Binds tests/bdd/features/developer/release.feature.
 *
 * The rung's real files are read only where the Rule is about them (the version, the packages,
 * the pack). Whether the rung is ready to release is `pnpm release:check`'s question, not
 * `pnpm check`'s, so the release checks run against small rungs made in a temporary folder.
 */
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { expect } from "vitest";
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { readRelease, releaseProblems, ROOT } from "../../../../tools/release/check.ts";
import { API_FILE, contractProblems, GOLDEN_FILE, SCHEMA_FILE } from "../../../../tools/release/contract.ts";
import { packArtefacts, siteArchiveName, SUMS } from "../../../../tools/release/pack.ts";
import { record } from "../../../../tools/release/record.ts";

const feature = await loadFeature("tests/bdd/features/developer/release.feature");

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));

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

/** A rung holding a copy of this rung's contract files, at 1.0.0. */
const contractRung = () => {
  const root = folderWith({ "package.json": packageAt("1.0.0") });
  for (const file of [SCHEMA_FILE, GOLDEN_FILE, API_FILE]) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.copyFileSync(path.join(ROOT, file), path.join(root, file));
  }
  return root;
};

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
        sums = [1, 2].map(() => {
          const out = fs.mkdtempSync(path.join(os.tmpdir(), "release-pack-"));
          packArtefacts(ROOT, out, manifest.name, manifest.version);
          return fs.readFileSync(path.join(out, SUMS), "utf8");
        });
      });
      Then("both SHA256SUMS shall be the same", () => expect(sums[0]).toBe(sums[1]));
      And("SHA256SUMS shall list the schema and the site's archive", () => {
        expect(sums[0]!.split("\n").filter(Boolean).map((line) => line.slice(66))).toEqual(["tutors-json.schema.json", siteArchiveName(manifest.name, manifest.version)]);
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
});
