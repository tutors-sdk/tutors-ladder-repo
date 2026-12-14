/**
 * How a card gets its picture.
 *
 * There are three ways, and they are handled in three different places — which is exactly the
 * kind of thing an author cannot discover from the outside:
 *
 *   1. an image file beside the markdown      authoring/gen/lr-utils.ts  getImage
 *   2. a lab's img/main.*                     authoring/gen/lr-utils.ts  getLabImage
 *   3. an icon named in frontmatter           format/model/utils/lo-utils.ts  loadIcon
 *
 * The split between 1/2 and 3 is worth noticing. The *image* is found while reading the
 * folder, so `parseCourse` alone resolves it. The *icon* is interpreted by the format during
 * decoration, so it only appears once `decorateCourseTree` has run. A test of the authoring
 * half on its own sees `frontMatter.icon` but not `icon`.
 */
import { beforeAll, describe, expect, it } from "vitest";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCourse } from "../../src/authoring/index.ts";
import { decorateCourseTree, type Composite, type Course, type Lo } from "../../src/format/model/index.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const minimal = path.join(here, "..", "fixtures", "minimal-course");

const child = (lo: Lo, id: string): Lo => {
  const found = (lo as Composite).los.find((k) => k.id === id);
  if (!found) throw new Error(`no child "${id}" of "${lo.id}"`);
  return found;
};

describe("1. an image file beside the markdown", () => {
  let course: Course;
  beforeAll(() => {
    [course] = parseCourse(minimal, true);
  });

  it("gives the course its card picture", () => {
    expect(course.imgFile).toBe("course.svg");
  });

  it("gives a topic its card picture", () => {
    expect(child(course, "topic-01-images").imgFile).toBe("images.svg");
  });

  it("gives a note its card picture, found by file type rather than by name", () => {
    const note = child(child(course, "topic-01-images"), "note-plain");
    expect(note.imgFile).toBe("note.svg");
  });

  it("leaves a learning object with no image file without one", () => {
    expect(child(course, "topic-02-icons").imgFile).toBeFalsy();
  });
});

describe("2. a lab looks inside img/ for main", () => {
  it("takes the lab's picture from img/main.png, not from the folder itself", () => {
    const [course] = parseCourse(minimal, true);
    const lab = child(child(course, "topic-01-images"), "book-steps");
    expect(lab.type).toBe("lab");
    expect(lab.imgFile).toBe("img/main.png");
  });
});

describe("3. an icon named in frontmatter", () => {
  it("is read from frontmatter while parsing", () => {
    const [course] = parseCourse(minimal, true);
    const topic = child(course, "topic-02-icons");
    expect(topic.frontMatter?.icon).toMatchObject({ type: "noto:compass" });
  });

  it("becomes lo.icon only once the format decorates the tree", () => {
    const [course] = parseCourse(minimal, true);
    const before = child(course, "topic-02-icons");
    expect(before.icon).toBeUndefined();

    decorateCourseTree(course);

    const after = child(course, "topic-02-icons");
    expect(after.icon).toMatchObject({ type: "noto:compass", color: "primary" });
  });
});

describe("an icon beats an image", () => {
  it("leaves both on the learning object and lets the template choose", () => {
    const [course] = parseCourse(minimal, true);
    decorateCourseTree(course);

    // note-icon ships note.svg *and* an icon. Nothing is discarded here — Card.vto checks
    // `lo.icon` first, so the owl is drawn and the image is simply never referenced.
    const note = child(child(course, "topic-02-icons"), "note-icon");
    expect(note.imgFile).toBe("note.svg");
    expect(note.icon).toMatchObject({ type: "emojione:owl" });
  });
});
