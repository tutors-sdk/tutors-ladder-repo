/**
 * How Tutors knows that `topic-01-getting-started` is a topic.
 *
 * This is the single most demystifying thing for an author reading the generator for the first
 * time: there is no registry, no config file and no front-matter declaring a folder's kind. The
 * kind is the first part of the folder's own name, and a folder with no kind of its own
 * inherits the kind of the nearest ancestor that has one.
 */
import { describe, expect, it } from "vitest";
import { findLastMatchingString } from "../../src/course/generator/authoring/file-utils.ts";
import { loTypes } from "../../src/course/model/index.ts";

const signatures = loTypes.map((t) => `/${t}`);
const kindOf = (route: string) => findLastMatchingString(signatures, route, "/courses/demo");

describe("a folder's kind comes from its name", () => {
  it("reads the kind from the folder's own prefix", () => {
    expect(kindOf("/courses/demo/topic-01-getting-started")).toBe("topic");
    expect(kindOf("/courses/demo/topic-01-getting-started/note-why")).toBe("note");
    expect(kindOf("/courses/demo/topic-01-getting-started/talk-welcome")).toBe("talk");
  });

  it("takes the longest matching kind, so panelvideo is not video", () => {
    expect(kindOf("/courses/demo/topic-01/panelvideo-intro")).toBe("panelvideo");
  });

  it("falls back to the nearest typed ancestor for an untyped folder", () => {
    // `img` names no kind, so it is read as part of the talk it sits inside.
    expect(kindOf("/courses/demo/topic-01/talk-welcome/img")).toBe("talk");
  });

  it("reports unknown when nothing on the path names a kind", () => {
    expect(kindOf("/courses/demo/drafts/scratch")).toBe("unknown");
  });
});
