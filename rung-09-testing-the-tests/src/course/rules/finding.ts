/**
 * What a rule is, and what breaking one produces.
 *
 * Two ideas here are worth more than the code:
 *
 * **Ids are permanent.** `V002` means the same thing for ever. Documentation cites it, CI
 * output quotes it, an author googles it. The wording of a rule may improve; its id may not
 * change, and the id of a deleted rule is never reused. (The same discipline the requirement
 * ids in `tests/bdd/` are under.)
 *
 * **Severity is part of the rule, not of the caller.** An error means the course will not
 * build or will mislead students; a warning means it builds but something will surprise
 * someone; info is an observation. `tutors validate` exits non-zero on errors alone, so a
 * course full of warnings still ships — which is the only reason authors tolerate a linter.
 *
 * The real catalogue in `packages/jsr/course-rules` has twenty-two rules. This rung carries
 * ten: the eight a course folder alone can break, and, from rung 8, the two about quizzes (V013,
 * V014), which the reader now shows. Marp decks and Mermaid diagrams are not checked here. The ids
 * and the severities are the real ones, so what you learn here transfers.
 */

export type Severity = "error" | "warn" | "info";

export type RuleId = "V001" | "V002" | "V003" | "V004" | "V005" | "V007" | "V008" | "V012" | "V013" | "V014";

/** One problem with a course, in the shape every output format renders. */
export interface Finding {
  rule: RuleId;
  severity: Severity;
  /** The file or folder at fault, relative to the course root; "" is the root itself. */
  path: string;
  /** What is wrong and what to do, written for a lecturer rather than for a developer. */
  message: string;
  /** A rename the lecturer could make, when one is obvious. */
  suggestedName?: string;
}

export interface RuleInfo {
  id: RuleId;
  severity: Severity;
  summary: string;
}

/**
 * The catalogue. Summaries are written the way the messages are — for the person who wrote the
 * course, not for the person who wrote the checker.
 */
export const ruleCatalogue: readonly RuleInfo[] = [
  { id: "V001", severity: "error", summary: "The course folder has a course.md" },
  { id: "V002", severity: "error", summary: "Every folder that holds course material has a name that starts with a learning-object kind" },
  { id: "V003", severity: "error", summary: "Every unit, side and topic has a descriptor .md" },
  { id: "V004", severity: "error", summary: "Talks, notes and labs hold the files their kind needs" },
  { id: "V005", severity: "error", summary: "Web and GitHub links hold a URL or repository in their link file" },
  { id: "V007", severity: "warn", summary: "Folder names are lower-case ASCII with no spaces, and file names are ASCII with no spaces" },
  { id: "V008", severity: "warn", summary: "Every card's .md has a title on its first line" },
  { id: "V012", severity: "info", summary: "A unit, side or topic holds something" },
  { id: "V013", severity: "error", summary: "Every question in a quiz reaches students: each has text, two or more answers and a right answer that exists" },
  { id: "V014", severity: "warn", summary: "A quiz's settings are read as written: one quiz block, and a time limit in whole seconds" }
];

export function severityOf(rule: RuleId): Severity {
  return ruleCatalogue.find((info) => info.id === rule)!.severity;
}

/** Builds a finding, taking the severity from the catalogue so no caller can disagree with it. */
export function finding(rule: RuleId, path: string, message: string, extra: { suggestedName?: string } = {}): Finding {
  return { rule, severity: severityOf(rule), path, message, ...extra };
}
