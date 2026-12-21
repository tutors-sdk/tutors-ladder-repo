/**
 * Binds tests/bdd/features/validate.feature.
 */
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { expect } from "vitest";
import { validateCourse } from "@tutors/cli";
import type { Finding } from "@tutors/rules";
import { courseOf, tempCopyOf } from "../../support/courses.ts";

const feature = await loadFeature("tests/bdd/features/validate.feature");

const GOOD = "# A title\n\nOne line of summary.\n";

describeFeature(feature, ({ Rule }) => {
  let folder = "";
  let report = "";
  let exitCode = -1;

  const given = (make: () => string) => () => {
    folder = make();
    report = "";
    exitCode = -1;
  };

  const run = (options: { format?: "text" | "json"; strict?: boolean } = {}) => {
    report = "";
    exitCode = validateCourse(folder, { ...options, write: (text) => (report += text) });
  };

  const talkWithNoSlides = () =>
    courseOf({
      "course.md": GOOD,
      "topic-01/topic.md": GOOD,
      "topic-01/talk-1/talk.md": "# A talk with no slides\n\nOne line of summary.\n"
    });

  const shoutyFolderName = () =>
    courseOf({
      "course.md": GOOD,
      "topic-01/topic.md": GOOD,
      "topic-01/note-Week 1/note.md": GOOD
    });

  const thenExit = (_: unknown, code: string) => expect(exitCode).toBe(Number(code));
  const thenMentions = (_: unknown, rows: { text: string }[]) => {
    for (const { text } of rows) expect(report).toContain(text);
  };

  Rule("When a course breaks a rule whose severity is error, tutors shall name the rule and the folder at fault, and exit non-zero.", ({ RuleScenario }) => {
    RuleScenario("a talk with no slides", ({ Given, When, Then, And }) => {
      Given("a course with a talk that has no slides", given(talkWithNoSlides));
      When("the author runs tutors validate", () => run());
      Then("the program shall exit {number}", thenExit);
      And("the report shall mention each of:", thenMentions);
    });

    RuleScenario("a course with nothing wrong", ({ Given, When, Then, And }) => {
      Given("the demo fixture course", given(() => tempCopyOf("demo-course")));
      When("the author runs tutors validate", () => run());
      Then("the program shall exit {number}", thenExit);
      And("the report shall be {string}", (_: unknown, text: string) => expect(report).toBe(`${text}\n`));
    });
  });

  Rule("When a course breaks only rules whose severity is warning or information, tutors shall report them and exit zero.", ({ RuleScenario }) => {
    RuleScenario("a folder name with a capital and a space", ({ Given, When, Then, And }) => {
      Given("a course with a folder name that has a space", given(shoutyFolderName));
      When("the author runs tutors validate", () => run());
      Then("the program shall exit {number}", thenExit);
      And("the report shall mention each of:", thenMentions);
    });

    RuleScenario("the same course under --strict", ({ Given, When, Then }) => {
      Given("a course with a folder name that has a space", given(shoutyFolderName));
      When("the author runs tutors validate with --strict", () => run({ strict: true }));
      Then("the program shall exit {number}", thenExit);
    });
  });

  Rule("When the author asks for JSON output, tutors shall write the findings as a JSON array and write nothing else.", ({ RuleScenario }) => {
    RuleScenario("one finding", ({ Given, When, Then, And }) => {
      Given("a course with a talk that has no slides", given(talkWithNoSlides));
      When("the author runs tutors validate with --format json", () => run({ format: "json" }));
      Then("the report shall parse as a JSON array of {number} finding", (_: unknown, count: string) => {
        const findings: Finding[] = JSON.parse(report);
        expect(Array.isArray(findings)).toBe(true);
        expect(findings).toHaveLength(Number(count));
      });
      And("the first finding shall be:", (_: unknown, rows: { rule: string; severity: string; path: string }[]) => {
        expect(JSON.parse(report)[0]).toMatchObject(rows[0]!);
      });
    });

    RuleScenario("no findings", ({ Given, When, Then }) => {
      Given("the minimal fixture course", given(() => tempCopyOf("minimal-course")));
      When("the author runs tutors validate with --format json", () => run({ format: "json" }));
      Then("the report shall parse as a JSON array of {number} findings", (_: unknown, count: string) => {
        expect(JSON.parse(report)).toHaveLength(Number(count));
      });
    });
  });

  Rule("When the target folder is not a course at all, tutors shall report that as an error and still apply every other rule.", ({ RuleScenario }) => {
    RuleScenario("no course.md, and a broken talk below it", ({ Given, When, Then, And }) => {
      Given("a folder with no course.md and a talk that has no slides", given(() => courseOf({ "topic-01/talk-1/talk.md": "# A talk\n" })));
      When("the author runs tutors validate", () => run());
      Then("the program shall exit {number}", thenExit);
      And("the report shall mention each of:", thenMentions);
    });
  });
});
