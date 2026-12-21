/**
 * Lessons the ladder learnt the hard way, each written down as a check so it is learnt once.
 *
 * Suite health (suite-health.ts, lifted from the mono-repo) asks whether tests are skipped, focused,
 * empty or never collected. These ask about mistakes this repository has made, each of which passed
 * every gate at the time:
 *
 *   networkidle     Chromium never reports an idle network once a page has sent a keepalive
 *                   request, and a signed-in reader page sends one (`/api/live/activity`). A test that
 *                   waits for `networkidle` there waits until it times out. Rung 8 found it in
 *                   locks.spec.ts.
 *   project-order   Tutors Live's browser journeys must run after the signed-in ones: both reset the
 *                   one persistence stub, and a student browsing in locks.spec.ts moves the "latest
 *                   learning object" Live's journeys check.
 *   slow-test       The api-surface test builds a TypeScript program per entry point, which takes
 *                   several times vitest's five-second default while the rest of the suite runs
 *                   beside it. It needs a timeout of at least 120 seconds.
 *   crlf            A golden input with Windows line endings fails a byte-for-byte comparison on every
 *                   other checkout. It has bitten twice: rungs 2 to 4 before the root .gitattributes,
 *                   and rung 8's golden tutors.json after it, written by a tool on Windows.
 *   known-failure   A test declared with `.fails` states what should happen and passes while it does
 *                   not: a bug a check found in src/, which this rung records and does not fix. Each is
 *                   listed in the known findings, so the list of known bugs is the baseline's, and it
 *                   only shrinks.
 *
 * Findings have the suite-health shape, `<kind>: <file> :: <detail>`, and share its baseline,
 * reports/suite-health-known-findings.txt, which may only shrink.
 */
import ts from "typescript";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT, readText, toPosix, walk } from "./lib/repo.ts";

export type LessonKind = "networkidle" | "project-order" | "slow-test" | "crlf" | "known-failure";

export interface Lesson {
  kind: LessonKind;
  file: string;
  detail: string;
}

export function formatLesson(lesson: Lesson): string {
  return `${lesson.kind}: ${lesson.file} :: ${lesson.detail}`;
}

/** The title of the innermost `test(...)` or `it(...)` call around a node. */
function enclosingTest(node: ts.Node, source: ts.SourceFile): string | undefined {
  for (let at: ts.Node | undefined = node.parent; at; at = at.parent) {
    if (ts.isCallExpression(at)) {
      const callee = at.expression.getText(source);
      const first = at.arguments[0];
      if (/^(test|it)(\.\w+)*$/.test(callee) && first && (ts.isStringLiteral(first) || ts.isNoSubstitutionTemplateLiteral(first) || ts.isTemplateExpression(first))) {
        return ts.isTemplateExpression(first) ? first.getText(source).slice(1, -1) : first.text;
      }
    }
  }
  return undefined;
}

/** Browser specs that drive a signed-in reader: every page there sends keepalive requests. */
export const SIGNED_IN_SPECS = ["tests/e2e/signed-in", "tests/a11y"];

/** A wait for `networkidle` in a spec that drives signed-in reader pages. */
export function lintNetworkIdle(root: string = REPO_ROOT): Lesson[] {
  const specs = SIGNED_IN_SPECS.flatMap((dir) => walk(join(root, dir), (name) => name.endsWith(".spec.ts")));
  return specs.flatMap((path) => {
    const file = toPosix(path, root);
    const source = ts.createSourceFile(file, readText(path), ts.ScriptTarget.Latest, true);
    const found: Lesson[] = [];
    const visit = (node: ts.Node) => {
      if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && node.text === "networkidle") {
        found.push({ kind: "networkidle", file, detail: enclosingTest(node, source) ?? "(outside a test)" });
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
    return found;
  });
}

/** Each Playwright project's name and the projects it depends on, from the config's literal values. */
export function playwrightProjects(text: string): { name: string; dependencies: string[] }[] {
  const source = ts.createSourceFile("playwright.config.ts", text, ts.ScriptTarget.Latest, true);
  const projects: { name: string; dependencies: string[] }[] = [];
  const strings = (node: ts.Expression | undefined) =>
    node && ts.isArrayLiteralExpression(node) ? node.elements.filter(ts.isStringLiteral).map((e) => e.text) : [];
  const visit = (node: ts.Node) => {
    if (ts.isPropertyAssignment(node) && ts.isIdentifier(node.name) && node.name.text === "projects" && ts.isArrayLiteralExpression(node.initializer)) {
      for (const element of node.initializer.elements) {
        if (!ts.isObjectLiteralExpression(element)) continue;
        const value = (key: string) =>
          element.properties.find((p): p is ts.PropertyAssignment => ts.isPropertyAssignment(p) && ts.isIdentifier(p.name) && p.name.text === key)?.initializer;
        const name = value("name");
        if (name && ts.isStringLiteral(name)) projects.push({ name: name.text, dependencies: strings(value("dependencies")) });
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return projects;
}

/** Projects that must run after another, because they share the one persistence stub. */
export const RUNS_AFTER: Record<string, string> = { live: "signed-in" };

export function lintProjectOrder(config = "playwright.config.ts", root: string = REPO_ROOT): Lesson[] {
  const projects = playwrightProjects(readText(join(root, config)));
  return Object.entries(RUNS_AFTER).flatMap(([project, after]): Lesson[] => {
    const found = projects.find((p) => p.name === project);
    if (!found) return [{ kind: "project-order", file: config, detail: `no "${project}" project` }];
    return found.dependencies.includes(after) ? [] : [{ kind: "project-order", file: config, detail: `"${project}" does not depend on "${after}"` }];
  });
}

/** Calls that make a test slow, and the least timeout such a test is given. */
export const SLOW_CALLS: Record<string, number> = { reportText: 120_000 };

/** Whether code under a node calls a function by this name (a call, not a mention in a string). */
function calls(node: ts.Node, name: string): boolean {
  if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === name) return true;
  return ts.forEachChild(node, (child) => calls(child, name) || undefined) ?? false;
}

/** A test that calls a slow function and is not given the timeout it needs. */
export function lintSlowTests(root: string = REPO_ROOT): Lesson[] {
  const files = walk(join(root, "tests"), (name) => /\.(test|steps)\.ts$/.test(name)).filter((path) => !toPosix(path, root).includes("/fixtures/"));
  return files.flatMap((path) => {
    const file = toPosix(path, root);
    const text = readText(path);
    if (!Object.keys(SLOW_CALLS).some((call) => text.includes(`${call}(`))) return [];
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
    const found: Lesson[] = [];
    const visit = (node: ts.Node) => {
      if (ts.isCallExpression(node) && /^(it|test)$/.test(node.expression.getText(source)) && node.arguments.length >= 2) {
        const timeout = node.arguments[2];
        const given = timeout && ts.isNumericLiteral(timeout) ? Number(timeout.text.replaceAll("_", "")) : 0;
        for (const [call, least] of Object.entries(SLOW_CALLS)) {
          if (calls(node.arguments[1], call) && given < least) {
            found.push({ kind: "slow-test", file, detail: `${enclosingTitle(node)} calls ${call}() with a timeout of ${given || "the default"}; it needs ${least}` });
          }
        }
      }
      ts.forEachChild(node, visit);
    };
    const enclosingTitle = (call: ts.CallExpression) => {
      const first = call.arguments[0];
      return first && (ts.isStringLiteral(first) || ts.isNoSubstitutionTemplateLiteral(first)) ? first.text : "(untitled)";
    };
    visit(source);
    return found;
  });
}

/**
 * Inputs compared byte for byte, or read as a course is read: the fixture courses, the golden
 * files, the generator corpus and its snapshot, and the reports a check compares against.
 */
export const GOLDEN_INPUTS = ["tests/fixtures", "tests/contract/golden", "tests/generator", "reports"];

/** Never text, whatever the bytes: the binary types in the root .gitattributes. */
const BINARY = /\.(png|jpe?g|gif|webp|ico|pdf|zip|woff2?|ttf|otf|sqlite(-shm|-wal)?)$/i;

/** A golden input that holds a carriage return. */
export function lintLineEndings(root: string = REPO_ROOT): Lesson[] {
  return GOLDEN_INPUTS.flatMap((dir) => walk(join(root, dir), (name) => !BINARY.test(name), new Set(["node_modules", "mutation", "coverage"])))
    .filter((path) => readFileSync(path).includes(0x0d))
    .map((path) => ({ kind: "crlf" as const, file: toPosix(path, root), detail: "carriage return in a golden input; write it with LF line endings" }))
    .sort((a, b) => a.file.localeCompare(b.file));
}

/** A test declared with `.fails`: a known bug, stated as it should behave. */
export function lintKnownFailures(root: string = REPO_ROOT): Lesson[] {
  const files = walk(join(root, "tests"), (name) => /\.(test|steps|spec)\.ts$/.test(name)).filter((path) => !toPosix(path, root).includes("/fixtures/"));
  return files.flatMap((path) => {
    const file = toPosix(path, root);
    const source = ts.createSourceFile(file, readText(path), ts.ScriptTarget.Latest, true);
    const found: Lesson[] = [];
    const visit = (node: ts.Node) => {
      if (ts.isCallExpression(node) && /^(it|test)\.fails$/.test(node.expression.getText(source))) {
        const first = node.arguments[0];
        found.push({ kind: "known-failure", file, detail: first && (ts.isStringLiteral(first) || ts.isNoSubstitutionTemplateLiteral(first)) ? first.text : "(untitled)" });
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
    return found;
  });
}

export function lintLessons(root: string = REPO_ROOT): Lesson[] {
  return [...lintNetworkIdle(root), ...lintProjectOrder(undefined, root), ...lintSlowTests(root), ...lintLineEndings(root), ...lintKnownFailures(root)];
}
