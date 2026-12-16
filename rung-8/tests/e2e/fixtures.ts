/**
 * The `test` every browser test uses: offline, and intolerant of console errors.
 *
 * Requests that would leave the machine (YouTube, Spotify, the Iconify API, KaTeX's stylesheet
 * on a CDN) are answered with an empty response, so the suite needs no network and a third
 * party cannot fail it. An icon Iconify cannot fetch is simply not drawn.
 *
 * Every test also fails on a console error or an uncaught exception, after its own assertions.
 */
import { expect, test as base } from "@playwright/test";

export const test = base.extend<{ errors: string[] }>({
  errors: [
    async ({ page, context }, use) => {
      await context.route(/^https?:\/\/(?!localhost[:/])/, (route) => route.fulfill({ status: 200, body: "" }));
      const errors: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      page.on("pageerror", (error) => errors.push(error.message));
      await use(errors);
      expect(errors, "the page logged errors").toEqual([]);
    },
    { auto: true }
  ]
});

export { expect };
