/**
 * Binds tests/bdd/features/build.feature.
 */
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { expect } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";
import { Ajv2020 } from "ajv/dist/2020.js";
import { buildJson } from "@tutors/cli";
import { TUTORS_JSON_SCHEMA } from "@tutors/types";
import { courseOf, filesUnder, tempCopyOf } from "../../support/courses.ts";

const feature = await loadFeature("tests/bdd/features/build.feature");

const conforms = new Ajv2020({ allErrors: true, strict: false }).compile(TUTORS_JSON_SCHEMA);

describeFeature(feature, ({ Rule }) => {
  let folders: string[] = [];
  let exitCode = -1;
  let documents: Record<string, unknown>[] = [];
  let candidate: unknown;

  const jsonFolder = (folder: string) => path.join(folder, "json");
  const only = () => documents[0]!;

  const givenFixtures = (...courses: string[]) => () => {
    folders = courses.map(tempCopyOf);
    documents = [];
    exitCode = -1;
  };

  const runBuild = async () => {
    for (const folder of folders) {
      exitCode = await buildJson(folder);
      const file = path.join(jsonFolder(folder), "tutors.json");
      if (fs.existsSync(file)) documents.push(JSON.parse(fs.readFileSync(file, "utf8")));
    }
  };

  const thenExit = (_: unknown, code: string) => expect(exitCode).toBe(Number(code));

  Rule("When the target folder holds a valid course, tutors shall write tutors.json to json/ and exit zero.", ({ RuleScenario }) => {
    RuleScenario("the minimal course", ({ Given, When, Then, And }) => {
      Given("the minimal fixture course", givenFixtures("minimal-course"));
      When("the author runs tutors build", runBuild);
      Then("the program shall exit {number}", thenExit);
      And("json/tutors.json shall exist", () => expect(fs.existsSync(path.join(jsonFolder(folders[0]!), "tutors.json"))).toBe(true));
    });

    RuleScenario("the assets travel with the document", ({ Given, When, Then }) => {
      Given("the minimal fixture course", givenFixtures("minimal-course"));
      When("the author runs tutors build", runBuild);
      Then("json/ shall hold each of these files:", (_: unknown, rows: { file: string }[]) => {
        const copied = filesUnder(jsonFolder(folders[0]!), () => true);
        for (const { file } of rows) expect(copied).toContain(path.join(...file.split("/")));
      });
    });

    RuleScenario("a folder that is not a course", ({ Given, When, Then, And }) => {
      Given("a folder with no course.md", () => {
        folders = [courseOf({ "topic-01/topic.md": "# A topic\n" })];
        documents = [];
      });
      When("the author runs tutors build", runBuild);
      Then("the program shall exit {number}", thenExit);
      And("no json/ folder shall have been written", () => expect(fs.existsSync(jsonFolder(folders[0]!))).toBe(false));
    });
  });

  Rule("When the target folder holds a valid course, tutors shall write a tutors.json that conforms to the published schema.", ({ RuleScenario }) => {
    RuleScenario("both fixture courses conform", ({ Given, When, Then }) => {
      Given("each fixture course", givenFixtures("minimal-course", "demo-course"));
      When("the author runs tutors build", runBuild);
      Then("every document shall conform to the published schema", () => {
        expect(documents).toHaveLength(2);
        for (const document of documents) expect(conforms(document), JSON.stringify(conforms.errors?.slice(0, 5), null, 2)).toBe(true);
      });
    });

    RuleScenario("the schema refuses a field the contract does not declare", ({ Given, Then }) => {
      Given("a course document carrying an undeclared field", () => {
        // What a generator change that silently adds a field looks like from the contract's
        // side. Without unevaluatedProperties: false this passes and the gate is decorative.
        candidate = {
          type: "course",
          route: "/",
          id: "x",
          title: "x",
          summary: "",
          contentMd: "",
          frontMatter: {},
          img: "",
          imgFile: "",
          video: "",
          videoids: { videoid: "", videoIds: [] },
          hide: false,
          authLevel: 0,
          los: [],
          somethingNew: true
        };
      });
      Then("the document shall not conform to the published schema", () => expect(conforms(candidate)).toBe(false));
    });
  });

  Rule("When tutors writes tutors.json, tutors shall write the course as it stands before any reader decorates it.", ({ RuleScenario }) => {
    RuleScenario("no decorated field reaches the file", ({ Given, When, Then }) => {
      Given("the minimal fixture course", givenFixtures("minimal-course"));
      When("the author runs tutors build", runBuild);
      Then("the document shall carry none of these fields:", (_: unknown, rows: { field: string }[]) => {
        for (const { field } of rows) expect(only(), `${field} is added by decorateCourseTree and does not belong in the file`).not.toHaveProperty(field);
      });
    });

    RuleScenario("what the folder said does reach the file", ({ Given, When, Then, And }) => {
      Given("the minimal fixture course", givenFixtures("minimal-course"));
      When("the author runs tutors build", runBuild);
      Then("the document's title shall be {string}", (_: unknown, title: string) => expect(only().title).toBe(title));
      And("the document's image shall still name the course url placeholder", () => expect(only().img).toContain("{{COURSEURL}}"));
    });
  });
});
