/**
 * How a card gets its picture.
 *
 * There are three ways, and they are handled in three different places — which is exactly the
 * kind of thing an author cannot discover from the outside:
 *
 *   1. an image file beside the markdown      course/generator/authoring/lr-utils.ts  getImage
 *   2. a lab's img/main.*                     course/generator/authoring/lr-utils.ts  getLabImage
 *   3. an icon named in frontmatter           course/model/utils/lo-utils.ts  loadIcon
 *
 * The split between 1/2 and 3 is worth noticing. The *image* is found while reading the
 * folder, so `parseCourse` alone resolves it. The *icon* is interpreted by the format during
 * decoration, so it only appears once `decorateCourseTree` has run. A test of the authoring
 * half on its own sees `frontMatter.icon` but not `icon`.
 */
import { beforeAll, describe, expect, it } from "vitest";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCourse } from "../../src/course/generator/authoring.ts";
import { decorateCourseTree, type Composite, type Course, type Lo } from "../../src/course/model/index.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const minimal = path.join(here, "..", "fixtures", "minimal-course");

const kid = (lo: Lo, id: string): Lo => {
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
    expect(course.imgFile).toBe("course.png");
  });

  it("gives a topic its card picture", () => {
    expect(kid(course, "topic-01").imgFile).toBe("topic.png");
  });

  it("is found by file type, not by file name", () => {
    // introduction.md, introduction.pdf and introduction.png share a stem here, but nothing
    // relies on that: getImage takes the first file in the folder with an image extension.
    const talk = kid(kid(kid(course, "topic-01"), "unit-1"), "talk-1-intro");
    expect(talk.imgFile).toBe("introduction.png");

    const web = kid(kid(kid(course, "topic-01"), "unit-2"), "web-1");
    expect(web.imgFile).toBe("tutors-web-site.png");
  });

  it("leaves a learning object with no image file without one", () => {
    expect(kid(course, "topic-02").imgFile).toBeFalsy();
  });
});

describe("2. a lab looks inside img/ for main", () => {
  it("takes the lab's picture from img/main.png, not from the folder itself", () => {
    const [course] = parseCourse(minimal, true);
    const lab = kid(kid(kid(course, "topic-01"), "unit-1"), "book-a");
    expect(lab.type).toBe("lab");
    expect(lab.imgFile).toBe("img/main.png");
  });
});

describe("3. an icon named in frontmatter", () => {
  it("is read from frontmatter while parsing", () => {
    const [course] = parseCourse(minimal, true);
    expect(kid(course, "topic-02").frontMatter?.icon).toMatchObject({
      type: "heroicons-outline:book-open"
    });
  });

  it("becomes lo.icon only once the format decorates the tree", () => {
    const [course] = parseCourse(minimal, true);
    expect(kid(course, "topic-02").icon).toBeUndefined();

    decorateCourseTree(course);

    expect(kid(course, "topic-02").icon).toMatchObject({
      type: "heroicons-outline:book-open",
      color: "00979b"
    });
  });
});

describe("an icon beats an image", () => {
  it("leaves both on the learning object and lets the template choose", () => {
    const [course] = parseCourse(minimal, true);
    decorateCourseTree(course);

    // note-2 ships my-note.png *and* an icon. Nothing is discarded here — Card.vto checks
    // `lo.icon` first, so the owl is drawn and the image is simply never referenced.
    const note = kid(kid(course, "topic-02"), "note-2");
    expect(note.imgFile).toBe("my-note.png");
    expect(note.icon).toMatchObject({ type: "emojione:owl" });
  });
});
