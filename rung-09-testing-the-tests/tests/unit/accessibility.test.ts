/**
 * The accessibility checks that need no browser: the Svelte compiler's own.
 *
 * The compiler knows a good part of what axe would find in the markup it compiles: an image with
 * no alt text, a click handler on a <div> with no keyboard handler, a label tied to nothing, an
 * ARIA role or attribute that does not exist. svelte-check prints these as warnings and passes,
 * so nothing stopped one reaching a release. Here each is a failure. A component that has a
 * reason to differ says so where it differs, with `<!-- svelte-ignore a11y_… -->`, and the
 * compiler honours that.
 *
 * axe in a real browser (tests/e2e/preferences.spec.ts) checks what only a drawn page shows:
 * contrast, the accessibility tree, focus. `pnpm release:verify` runs it against the archive.
 * This test runs inside `pnpm check`, and `pnpm release:check` refuses a release without it
 * (tools/release/check.ts, the gates).
 */
import { describe, expect, it } from "vitest";
import * as fs from "node:fs";
import * as path from "node:path";
import { compile } from "svelte/compiler";

/** Every component the reader is built from. */
function components(dir = "src"): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return ["node_modules", ".svelte-kit", "build", "static"].includes(entry.name) ? [] : components(full);
    return entry.name.endsWith(".svelte") ? [full] : [];
  });
}

/** The compiler's accessibility warnings for one component, as `file:line code`. */
function accessibilityWarnings(file: string, source = fs.readFileSync(file, "utf8")): string[] {
  const { warnings } = compile(source, { filename: file, generate: false });
  return warnings.filter((warning) => warning.code.startsWith("a11y")).map((warning) => `${file.split(path.sep).join("/")}:${warning.start?.line ?? "?"} ${warning.code}`);
}

describe("the compiler's accessibility checks", () => {
  it("still find a fault, so a quiet result means something", () => {
    expect(accessibilityWarnings("Fault.svelte", `<img src="a.png" /><div onclick={() => {}}>x</div>`)).toEqual([
      "Fault.svelte:1 a11y_missing_attribute",
      "Fault.svelte:1 a11y_click_events_have_key_events",
      "Fault.svelte:1 a11y_no_static_element_interactions"
    ]);
  });

  it("find nothing in any component of the reader", () => {
    const files = components();
    expect(files.length).toBeGreaterThan(50);
    expect(files.flatMap((file) => accessibilityWarnings(file))).toEqual([]);
  });
});
