/**
 * Findings, rendered.
 *
 * Two formats on this rung: text for a person, JSON for a program. The real `course-rules`
 * adds SARIF, so GitHub code scanning puts each finding on the pull request's Files tab — same
 * findings, a third renderer, no change to any rule. That is the payoff for keeping the rules
 * pure: output formats are cheap, and adding one cannot break a check.
 *
 * The JSON format is a contract in its own right. `Finding` is the shape, and anything reading
 * it is entitled to be upset if we change it quietly.
 */
import type { Finding } from "./finding.ts";

export type ReportFormat = "text" | "json";

const where = (path: string) => (path === "" ? "(course folder)" : path);

/** One line per finding, then a verdict. What `tutors validate` prints by default. */
export function textReport(findings: readonly Finding[]): string {
  const lines = findings.map((f) => `${f.severity.padEnd(5)} ${f.rule} ${where(f.path)}: ${f.message}`);
  const errors = findings.filter((f) => f.severity === "error").length;
  const warnings = findings.filter((f) => f.severity === "warn").length;
  const verdict =
    errors + warnings === 0
      ? "Everything checks out."
      : `${errors} error${errors === 1 ? "" : "s"}, ${warnings} warning${warnings === 1 ? "" : "s"}.${errors > 0 ? " Fix the errors before publishing." : ""}`;
  return [...lines, verdict].join("\n") + "\n";
}

/** A JSON array, one object per finding, in the `Finding` shape and nothing else. */
export function jsonReport(findings: readonly Finding[]): string {
  return JSON.stringify(findings, null, 2) + "\n";
}

/** 1 if anything is an error, 0 otherwise: a course full of warnings still ships. */
export function exitCodeFor(findings: readonly Finding[]): number {
  return findings.some((f) => f.severity === "error") ? 1 : 0;
}
