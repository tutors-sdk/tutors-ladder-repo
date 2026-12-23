/**
 * Build once, ship that: the reader's manifest, and the rule that the version is in one place.
 *
 * The builds here are a few made-up files, so each test changes one thing. The real build is
 * packed and checked by Rules 0069 and 0070 in tests/bdd/features/developer/release.feature.
 */
import { describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { ROOT } from "../../tools/release/check.ts";
import { builtFiles, readerArchiveName, readerManifest, readerManifestName, VERSION_READERS, versionLeaks, versionReaderProblems, versionReaders } from "../../tools/release/reader.ts";

const file = (name: string, text: string) => ({ name, data: Buffer.from(text) });
const MARKED = '<p class="footer-version" data-tutors-build="version">';

/** A built reader as the rung's is: an empty shell of a page, and the footer compiled into one script. */
const build = [
  file("200.html", "<!doctype html><html><head><title>Tutors reader</title></head><body></body></html>"),
  file("_app/immutable/nodes/2.js", `var E=c(\`${MARKED} </p>\`);function D(t){h(r,\`Tutors v:1.2.3\`)}`),
  file("_app/immutable/chunks/a.js", "export const x = 1;"),
  file("_app/version.json", '{"version":"8461cd337e392459"}')
];

describe("the reader's manifest", () => {
  it("lists every file in path order, with its size and SHA-256", () => {
    expect(builtFiles([file("b.txt", "b"), file("a.txt", "abc")])).toEqual([
      { path: "a.txt", size: 3, sha256: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad" },
      { path: "b.txt", size: 1, sha256: "3e23e8160039594a33894f6564e1b1348bbd7a0088d42c4acb73eeaed59c009d" }
    ]);
  });

  it("names the archive and the version it describes, and is the same text whatever order the files come in", () => {
    const text = readerManifest("tutors-rung-04-reader-1.2.3.zip", "1.2.3", build);
    expect(JSON.parse(text)).toMatchObject({ archive: "tutors-rung-04-reader-1.2.3.zip", version: "1.2.3" });
    expect(readerManifest("tutors-rung-04-reader-1.2.3.zip", "1.2.3", [...build].reverse())).toBe(text);
  });

  it("is named for the rung and the version", () => {
    expect(readerArchiveName("tutors-rung-4", "1.2.3")).toBe("tutors-rung-04-reader-1.2.3.zip");
    expect(readerManifestName("tutors-rung-4", "1.2.3")).toBe("tutors-rung-04-reader-1.2.3.manifest.json");
  });
});

describe("the version in the built reader", () => {
  it("is allowed in the script that renders the marked element", () => {
    expect(versionLeaks(build, "1.2.3")).toEqual([]);
  });

  it("is allowed in a page inside the marked element", () => {
    const rendered = [file("index.html", `<footer>${MARKED}Tutors v:1.2.3</p></footer>`), ...build];
    expect(versionLeaks(rendered, "1.2.3")).toEqual([]);
  });

  it("is refused in a page outside the marked element", () => {
    const leaked = [file("index.html", "<title>Tutors 1.2.3</title>"), ...build.slice(1)];
    expect(versionLeaks(leaked, "1.2.3")).toEqual(['index.html carries the release version 1.2.3 outside data-tutors-build="version"']);
  });

  it("is not looked for in other scripts, where a bundled library may carry the same digits", () => {
    const library = [...build, file("_app/immutable/chunks/b.js", '{"devDependencies":{"babel-plugin-version-inline":"^1.2.3"}}')];
    expect(versionLeaks(library, "1.2.3")).toEqual([]);
  });

  it("is refused in a JSON file, such as a version file written beside the build", () => {
    expect(versionLeaks([...build, file("version.json", '{"version":"1.2.3"}')], "1.2.3")).toEqual([
      'version.json carries the release version 1.2.3 outside data-tutors-build="version"'
    ]);
  });

  it("must be there: a build that does not show it is refused too", () => {
    expect(versionLeaks(build, "2.0.0")).toEqual(['the release version 2.0.0 is not in the script that renders data-tutors-build="version"']);
  });

  it("is only itself: a longer version, or one inside an image, is not it", () => {
    const other = [...build, file("a.js", '"11.2.3","1.2.3.4"'), file("course.png", "1.2.3")];
    expect(versionLeaks(other, "1.2.3")).toEqual([]);
  });
});

describe("who may read the version", () => {
  it("is the CLI, the reader's build configuration and the footer's one component, in this rung", () => {
    expect(versionReaders(ROOT)).toEqual(VERSION_READERS);
  });

  it("refuses any other source file that uses APP_VERSION or imports the root package.json", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "release-readers-"));
    const write = (file: string, text: string) => {
      fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      fs.writeFileSync(path.join(root, file), text);
    };
    write("package.json", "{}");
    write("src/ui/navigation/src/footers/TutorsVersion.svelte", "<p>{APP_VERSION}</p>");
    write("src/ui/navigation/src/MainNavigator.svelte", "<title>{APP_VERSION}</title>");
    write("src/apps/reader/src/hooks.client.ts", 'import rung from "../../../../package.json";');
    write("src/apps/reader/src/lib/own.ts", 'import own from "../../package.json";');
    write("src/apps/reader/build/_app/x.js", "APP_VERSION");
    expect(versionReaderProblems(root)).toEqual([
      `src/apps/reader/src/hooks.client.ts reads the release version; only ${VERSION_READERS.join(", ")} may`,
      `src/ui/navigation/src/MainNavigator.svelte reads the release version; only ${VERSION_READERS.join(", ")} may`
    ]);
  });
});
