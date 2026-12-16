/**
 * What `tutors website` is required to do, and the proof.
 *
 * Six requirements, each the title of a describe(). A title is one sentence holding exactly
 * one "shall", naming the system doing the shall-ing, and beginning with the condition under
 * which the obligation applies — the house style of the real Tutors repository, which has 466
 * of them. The leading number is the requirement's permanent id: it survives a rewording, and
 * a deleted id is never reused.
 *
 * In the real repository these sentences live in `.feature` files and are bound to their
 * tests by vitest-cucumber, so a requirement nothing proves — or a test proving nothing —
 * fails the build, and `pnpm test:ears:audit` lints every sentence's shape. Neither is here.
 * A second document that nothing checks against this one would drift the week it was written,
 * and a rung should not ship a convention it cannot keep. So the requirement lives in the one
 * place that must stay true: the test that proves it. The .feature file arrives on the rung
 * that earns the runner.
 */
import { beforeAll, describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { buildWebsite, type Generator } from "../../src/apps/cli/tutors.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const fixtures = path.join(here, "..", "fixtures");

function tempCopyOf(course: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `rung-1-${course}-`));
  fs.cpSync(path.join(fixtures, course), dir, { recursive: true });
  return dir;
}

/** Every file under `dir` matching `ext`, as paths relative to `dir`. */
function filesUnder(dir: string, match: (name: string) => boolean): string[] {
  const found: string[] = [];
  const walk = (d: string) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (match(entry.name)) found.push(path.relative(dir, full));
    }
  };
  walk(dir);
  return found;
}

/** Why: a half-written html/ folder that looks complete is worse than no folder at all — an
 *  author would publish it. */
describe("0001: When static generation fails, tutors shall write a diagnostic to stderr, exit non-zero and leave the course assets uncopied.", () => {
  it("exits 1 and copies no assets when static generation fails", async () => {
    const dir = tempCopyOf("minimal-course");
    let assetsCopied = false;

    const failing: Generator = {
      parseCourse: (folder) => [{ title: "x", los: [] } as never, { courseRoot: folder, files: [], lrs: [] } as never],
      generateStaticSite: async () => false,
      copyAssets: () => {
        assetsCopied = true;
      }
    };

    const code = await buildWebsite(dir, failing);

    expect(code).toBe(1);
    expect(assetsCopied).toBe(false);
  });
});

/** Why: a folder that is not a course is refused, not guessed at. */
describe("0002: When course.md is absent from the target folder, tutors shall write a diagnostic to stderr and exit non-zero without writing any output.", () => {
  it("exits 1 without parsing when course.md is absent", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rung-1-empty-"));
    let parsed = false;

    const watching: Generator = {
      parseCourse: (() => {
        parsed = true;
        return [{} as never, {} as never];
      }) as never,
      generateStaticSite: async () => true,
      copyAssets: () => {}
    };

    const code = await buildWebsite(dir, watching);

    expect(code).toBe(1);
    expect(parsed).toBe(false);
  });
});

describe("0003: When the target folder holds a valid course, tutors shall write a site to html/ and exit zero.", () => {
  it("writes html/index.html and exits 0", async () => {
    const dir = tempCopyOf("minimal-course");

    const code = await buildWebsite(dir);

    expect(code).toBe(0);
    expect(fs.existsSync(path.join(dir, "html", "index.html"))).toBe(true);
  });
});

describe("the demo course", () => {
  let site: string;
  let everyPage: string;

  beforeAll(async () => {
    const dir = tempCopyOf("demo-course");
    const code = await buildWebsite(dir);
    expect(code).toBe(0);
    site = path.join(dir, "html");
    everyPage = filesUnder(site, (n) => n.endsWith(".html"))
      .map((p) => fs.readFileSync(path.join(site, p), "utf8"))
      .join("\n");
  }, 60_000);

  /** Why: a card with an empty src renders as a broken image in every browser, and the build
   *  still exits zero. Nothing else in the pipeline notices.
   *
   *  Note: a composite with no image file of its own does produce such an element — the
   *  published layout-reference-course has three. Both fixture courses therefore give every
   *  composite a picture, so this requirement stays provable. */
  describe("0004: When a learning object provides an image file or an icon, tutors shall name that picture in every image element it writes for the learning object.", () => {
    it("emits no image element whose source names no file", () => {
      // The defect this guards against: `src="./topic-01-content/"` — a directory, no file
      // name. It renders as a broken image and the build still exits zero.
      const sources = [...everyPage.matchAll(/<img[^>]*\ssrc="([^"]*)"/g)].map((m) => m[1]);
      expect(sources.length).toBeGreaterThan(0);
      expect(sources.filter((s) => s === "" || s.endsWith("/"))).toEqual([]);
    });

    it("draws the icon named in frontmatter", () => {
      const icons = new Set([...everyPage.matchAll(/data-icon="([^"]*)"/g)].map((m) => m[1]));
      expect(icons).toContain("heroicons-outline:book-open");
      expect(icons).toContain("mdi:web");
    });

    it("takes a lab's card picture from its img folder", () => {
      expect(everyPage).toContain("book-a/img/main.png");
    });
  });

  /** Why: most authors use topic/unit/object and assume that is the only shape. A unit can sit
   *  at the course root, a side unit can hold topics, and a topic can sit inside a unit inside
   *  a topic. Nothing in the generator cares. */
  describe("0005: When a course nests units, side units and topics in any arrangement, tutors shall build a page for each at the path its folders describe.", () => {
    const page = (...segments: string[]) => fs.existsSync(path.join(site, ...segments, "index.html"));

    it("builds a page for a unit at the course root", () => {
      expect(page("unit-1")).toBe(true);
    });

    it("builds a page for a side unit at the course root", () => {
      expect(page("side-unit")).toBe(true);
    });

    it("builds a page for a topic inside a side unit", () => {
      expect(page("side-unit", "topic-02")).toBe(true);
    });

    it("builds a page for a topic nested three composites deep", () => {
      // unit-2 → topic-05 → unit-1 → topic-05-1, and nothing in the generator objects.
      expect(page("unit-2", "topic-05", "unit-1", "topic-05-1")).toBe(true);
    });

    it("builds a page for a learning object in a topic that has no units", () => {
      expect(page("side-unit", "topic-03", "talk-1")).toBe(true);
    });
  });

  describe("0006: When a course references a PDF, an archive or an image, tutors shall copy that file into the built site at the path the page refers to.", () => {
    it("copies the PDFs, the archive and the images", () => {
      const copied = filesUnder(site, (n) => /\.(pdf|zip|png|svg)$/.test(n));
      expect(copied).toContain(path.join("unit-1", "talk-1", "talk.pdf"));
      expect(copied).toContain(path.join("side-unit", "topic-02", "unit-2", "tutorial-1", "problem-sheet-1.pdf"));
      expect(copied).toContain(path.join("side-unit", "topic-02", "unit-2", "archive", "archive.zip"));
      expect(copied).toContain(path.join("side-unit", "topic-03", "book-a", "img", "main.png"));
    });

    it("renders the Marp talk to a page of its own", () => {
      expect(fs.existsSync(path.join(site, "unit-1", "talk-2", "index.html"))).toBe(true);
    });
  });
});
