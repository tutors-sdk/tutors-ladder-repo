import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, render } from "@testing-library/svelte";
import TutorsVersion from "../../src/ui/navigation/src/footers/TutorsVersion.svelte";

/**
 * The footer's version. In a build, Vite writes the rung's version where `APP_VERSION` stands
 * (the reader's vite.config.ts); a component test has no build, so it stands one in.
 */
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("the version in the footer", () => {
  test("shows the version it was built as, inside the one element marked for it", () => {
    vi.stubGlobal("APP_VERSION", "1.2.3");
    const { container } = render(TutorsVersion);
    const marked = container.querySelectorAll('[data-tutors-build="version"]');
    expect(marked).toHaveLength(1);
    expect(marked[0]).toHaveTextContent("Tutors v:1.2.3");
    expect(container.textContent?.trim()).toBe("Tutors v:1.2.3");
  });
});
