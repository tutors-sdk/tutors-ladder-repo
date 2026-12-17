/**
 * Binds tests/bdd/features/website.feature.
 *
 * The binding is strict both ways, and that is the point of this rung. A `Rule(...)` whose
 * title does not match a Rule in the feature fails. A Rule in the feature that no `Rule(...)`
 * claims fails. A `RuleScenario` naming no scenario fails. Nothing is kept in step with
 * anything by eye any more.
 *
 * Notice how little duplication the steps have compared with rung 2's `it()`s: five
 * assertions about nesting are five lines of `And a page shall exist at "..."` against one
 * step definition. That reuse is the practical reason to write Gherkin, as distinct from the
 * reviewability reason.
 */
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { expect } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";
import { buildWebsite, type Generator } from "@tutors/cli";
import { courseOf, filesUnder, tempCopyOf } from "../../support/courses.ts";

const feature = await loadFeature("tests/bdd/features/website.feature");

describeFeature(feature, ({ Rule }) => {
  let courseFolder = "";
  let generator: Generator | undefined;
  let exitCode = -1;
  let assetsCopied = false;
  let parsed = false;
  let everyPage = "";

  const reset = () => {
    generator = undefined;
    exitCode = -1;
    assetsCopied = false;
    parsed = false;
    everyPage = "";
  };

  const givenFixture = (course: string) => () => {
    reset();
    courseFolder = tempCopyOf(course);
  };

  const site = () => path.join(courseFolder, "html");

  /** Runs the command and reads the built site, so every Then can be a plain assertion. */
  const runWebsite = async () => {
    exitCode = await buildWebsite(courseFolder, generator);
    if (fs.existsSync(site())) {
      everyPage = filesUnder(site(), (name) => name.endsWith(".html"))
        .map((relative) => fs.readFileSync(path.join(site(), relative), "utf8"))
        .join("\n");
    }
  };

  const thenExit = (_: unknown, code: string) => expect(exitCode).toBe(Number(code));
  const thenSiteHolds = (_: unknown, file: string) => expect(filesUnder(site(), () => true)).toContain(path.join(...file.split("/")));

  // A step expression is declared once per scenario, so five assertions of the same shape are
  // a data table rather than five Ands. It reads better too: the table is the evidence.
  const thenPagesAt = (_: unknown, rows: { route: string }[]) => {
    for (const { route } of rows) expect(fs.existsSync(path.join(site(), route, "index.html")), `no page at ${route}`).toBe(true);
  };
  const thenFiles = (_: unknown, rows: { file: string }[]) => {
    const copied = filesUnder(site(), () => true);
    for (const { file } of rows) expect(copied).toContain(path.join(...file.split("/")));
  };
  const thenIcons = (_: unknown, rows: { icon: string }[]) => {
    for (const { icon } of rows) expect(everyPage).toContain(`data-icon="${icon}"`);
  };

  Rule("When static generation fails, tutors shall write a diagnostic to stderr, exit non-zero and leave the course assets uncopied.", ({ RuleScenario }) => {
    RuleScenario("generation fails part-way", ({ Given, And, When, Then }) => {
      Given("the minimal fixture course", givenFixture("minimal-course"));
      And("static generation that fails", () => {
        generator = {
          parseCourse: (folder) => [{ title: "x", los: [] } as never, { courseRoot: folder, files: [], lrs: [] } as never],
          generateStaticSite: async () => false,
          copyAssets: () => {
            assetsCopied = true;
          }
        };
      });
      When("the author runs tutors website", runWebsite);
      Then("the program shall exit {number}", thenExit);
      And("no assets shall have been copied", () => expect(assetsCopied).toBe(false));
    });
  });

  Rule("When course.md is absent from the target folder, tutors shall write a diagnostic to stderr and exit non-zero without writing any output.", ({ RuleScenario }) => {
    RuleScenario("run outside a course", ({ Given, When, Then, And }) => {
      Given("a folder with no course.md", () => {
        reset();
        courseFolder = courseOf({ "notes.txt": "not a course\n" });
        generator = {
          parseCourse: (() => {
            parsed = true;
            return [{} as never, {} as never];
          }) as never,
          generateStaticSite: async () => true,
          copyAssets: () => {}
        };
      });
      When("the author runs tutors website", runWebsite);
      Then("the program shall exit {number}", thenExit);
      And("nothing shall have been parsed", () => expect(parsed).toBe(false));
    });
  });

  Rule("When the target folder holds a valid course, tutors shall write a site to html/ and exit zero.", ({ RuleScenario }) => {
    RuleScenario("the minimal course", ({ Given, When, Then, And }) => {
      Given("the minimal fixture course", givenFixture("minimal-course"));
      When("the author runs tutors website", runWebsite);
      Then("the program shall exit {number}", thenExit);
      And("the site shall hold {string}", thenSiteHolds);
    });
  });

  Rule("When a learning object provides an image file or an icon, tutors shall name that picture in every image element it writes for the learning object.", ({ RuleScenario }) => {
    RuleScenario("no image element names a folder instead of a file", ({ Given, When, Then }) => {
      Given("the demo fixture course", givenFixture("demo-course"));
      When("the author runs tutors website", runWebsite);
      Then("every image element in the site shall name a file", () => {
        // The defect this guards against: src="./topic-01-content/" — a directory, no file
        // name. It renders as a broken image and the build still exits zero.
        const sources = [...everyPage.matchAll(/<img[^>]*\ssrc="([^"]*)"/g)].map((match) => match[1]!);
        expect(sources.length).toBeGreaterThan(0);
        expect(sources.filter((source) => source === "" || source.endsWith("/"))).toEqual([]);
      });
    });

    RuleScenario("an icon named in front matter is drawn", ({ Given, When, Then }) => {
      Given("the demo fixture course", givenFixture("demo-course"));
      When("the author runs tutors website", runWebsite);
      Then("the site shall draw these icons:", thenIcons);
    });

    RuleScenario("a lab takes its card picture from its img folder", ({ Given, When, Then }) => {
      Given("the demo fixture course", givenFixture("demo-course"));
      When("the author runs tutors website", runWebsite);
      Then("the site shall refer to {string}", (_: unknown, reference: string) => expect(everyPage).toContain(reference));
    });
  });

  Rule("When a course nests units, side units and topics in any arrangement, tutors shall build a page for each at the path its folders describe.", ({ RuleScenario }) => {
    RuleScenario("composites nest freely and the site follows the folders", ({ Given, When, Then }) => {
      Given("the demo fixture course", givenFixture("demo-course"));
      When("the author runs tutors website", runWebsite);
      Then("a page shall exist at each of these routes:", thenPagesAt);
    });
  });

  Rule("When a course references a PDF, an archive or an image, tutors shall copy that file into the built site at the path the page refers to.", ({ RuleScenario }) => {
    RuleScenario("the demo course's talk, tutorial, archive and lab image", ({ Given, When, Then }) => {
      Given("the demo fixture course", givenFixture("demo-course"));
      When("the author runs tutors website", runWebsite);
      Then("the site shall hold each of these files:", thenFiles);
    });

    RuleScenario("a Marp talk becomes a page of its own", ({ Given, When, Then }) => {
      Given("the demo fixture course", givenFixture("demo-course"));
      When("the author runs tutors website", runWebsite);
      Then("a page shall exist at each of these routes:", thenPagesAt);
    });
  });
});
