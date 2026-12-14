/**
 * The requirements in website.feature, as tests.
 *
 * Rung 1 keeps the Gherkin and the test side by side rather than wiring a step-definition
 * runner. The rule each test proves is named in its title, so the feature file and this file
 * can be read against each other. The real repository runs the .feature files directly; that
 * machinery arrives with the rung that earns it.
 */
import { beforeAll, describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { buildWebsite, type Generator } from "../../src/tutors.ts";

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

describe("Rule: a failed build never leaves a site behind", () => {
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

describe("Rule: a folder that is not a course is refused", () => {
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

describe("Rule: a course of files alone builds into a site", () => {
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

  describe("Rule: every card shows the picture its learning object provides", () => {
    it("emits no image element whose source names no file", () => {
      // The defect this guards against: `src="./topic-01-content/"` — a directory, no file
      // name. It renders as a broken image and the build still exits zero.
      const sources = [...everyPage.matchAll(/<img[^>]*\ssrc="([^"]*)"/g)].map((m) => m[1]);
      expect(sources.length).toBeGreaterThan(0);
      expect(sources.filter((s) => s === "" || s.endsWith("/"))).toEqual([]);
    });

    it("draws the icon named in frontmatter", () => {
      const icons = new Set([...everyPage.matchAll(/data-icon="([^"]*)"/g)].map((m) => m[1]));
      expect(icons).toContain("noto:compass");
      expect(icons).toContain("mdi:github");
    });

    it("takes a lab's card picture from its img folder", () => {
      expect(everyPage).toContain("book-lab-one/img/main.png");
    });
  });

  describe("Rule: every asset a course references is copied beside the page that references it", () => {
    it("copies the PDFs, the archive and the images", () => {
      const copied = filesUnder(site, (n) => /\.(pdf|zip|png|svg)$/.test(n));
      expect(copied).toContain(path.join("topic-01-content", "unit-1-reading", "talk-slides", "slides.pdf"));
      expect(copied).toContain(path.join("topic-01-content", "unit-2-practice", "tutorial-exercises", "problem-sheet.pdf"));
      expect(copied).toContain(path.join("topic-01-content", "unit-2-practice", "archive-starter", "archive.zip"));
      expect(copied).toContain(path.join("topic-01-content", "unit-2-practice", "book-lab-one", "img", "main.png"));
    });

    it("renders the Marp talk to a page of its own", () => {
      expect(fs.existsSync(path.join(site, "topic-01-content", "unit-1-reading", "talk-marp", "index.html"))).toBe(true);
    });
  });
});
