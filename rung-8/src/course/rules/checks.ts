/**
 * The eight rules, as pure functions over the tree.
 *
 * Every check takes a `CourseTree` and returns findings. None of them reads the file system,
 * writes anything, or knows what a report looks like — the tree is built once in `tree.ts`,
 * the findings are rendered once in `report.ts`, and everything between is a function you can
 * call from a test with a tree you made up.
 *
 * That shape is not an accident of this rung. It is why `packages/jsr/course-rules` can run
 * the same twenty-two rules in the CLI, in CI as SARIF, and in a browser with no file system
 * at all.
 */
// Imported from the files themselves, never from ./index.ts. The barrel re-exports this
// module, so reaching back through it would be a cycle — which `pnpm check:layers` refuses,
// and did, the first time this file was written.
import type { Finding } from "./finding.ts";
import { finding } from "./finding.ts";
import type { CourseNode, CourseTree } from "./tree.ts";
import { extensionOf, isImage, slugify, typedNodes } from "./tree.ts";
import { diagnoseQuiz } from "./quiz/diagnose.ts";
import type { QuestionProblem } from "./quiz/parser.ts";

const COMPOSITE_KINDS = ["unit", "side", "topic"];
const STEP = /^\d{2}\..+\.md$/;

const has = (node: CourseNode, test: (name: string) => boolean) => node.files.some((file) => test(file.name));
const hasExtension = (node: CourseNode, ...extensions: string[]) => has(node, (name) => extensions.includes(extensionOf(name)));
const markdown = (node: CourseNode) => node.files.filter((file) => extensionOf(file.name) === "md");

/**
 * The one .md a node's card is built from. A lab's is its first numbered step; the course's is
 * course.md; everything else takes the first .md in the folder, alphabetically, which is
 * exactly how the generator picks.
 */
export function descriptorOf(node: CourseNode): string | undefined {
  const md = markdown(node);
  if (node.kind === "course") return md.find((file) => file.name === "course.md")?.path;
  if (node.kind === "lab") return md.find((file) => STEP.test(file.name))?.path;
  return md[0]?.path;
}

/** The text after any front matter, with the blank lines that follow it dropped — as the generator's parser leaves it. */
export function bodyOf(text: string): string {
  const match = /^﻿?---\r?\n[\s\S]*?\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/.exec(text);
  return match ? text.slice(match[0].length).replace(/^(?:[ \t]*\r?\n)+/, "") : text;
}

/** The title the generator reads: the body's first line, less one leading "#". */
export function titleOf(text: string): string {
  const first = bodyOf(text).split("\n")[0] ?? "";
  return (first.startsWith("#") ? first.slice(1) : first).trim();
}

/** V001 — the course folder has a course.md. Without it, nothing downstream has a course at all. */
export function v001(tree: CourseTree): Finding[] {
  if (has(tree, (name) => name === "course.md")) return [];
  return [finding("V001", "", "This folder has no course.md, so Tutors cannot read it as a course. Add a course.md with the course title on its first line.")];
}

/**
 * V002 — a folder whose name starts with no learning-object kind, and which has no typed
 * folder above it either, is invisible: the generator drops it and everything inside it. This
 * is the single most useful thing a validator can tell an author, and it is precisely the
 * thing the built site cannot show them, because by then the folder is gone.
 */
export function v002(tree: CourseTree): Finding[] {
  const findings: Finding[] = [];
  const visit = (node: CourseNode, insideTyped: boolean) => {
    for (const child of node.children) {
      const typed = insideTyped || child.kind !== null;
      if (!typed && holdsMaterial(child)) {
        findings.push(
          finding("V002", child.path, `Nothing in "${child.name}" will appear in your course: its name does not start with a learning-object kind, so Tutors skips the folder and everything below it.`, {
            suggestedName: `topic-${slugify(child.name)}`
          })
        );
      } else {
        visit(child, typed);
      }
    }
  };
  visit(tree, false);
  return findings;
}

function holdsMaterial(node: CourseNode): boolean {
  if (node.files.some((file) => extensionOf(file.name) === "md" || isImage(file.name))) return true;
  return node.children.some(holdsMaterial);
}

/** V003 — a unit, side or topic takes its title and summary from a descriptor .md. Any name will do; the file must exist. */
export function v003(tree: CourseTree): Finding[] {
  return typedNodes(tree)
    .filter((node) => COMPOSITE_KINDS.includes(node.kind ?? "") && markdown(node).length === 0)
    .map((node) =>
      finding("V003", node.path, `This ${node.kind} has no .md file, so it has no title or summary. Add one — it can be called anything, ${node.kind}.md is the usual choice.`)
    );
}

/** V004 — each kind needs the files that make it that kind. A talk with no slides is a talk in name only. */
export function v004(tree: CourseTree): Finding[] {
  const findings: Finding[] = [];
  for (const node of typedNodes(tree)) {
    const need = (message: string) => findings.push(finding("V004", node.path, message));
    switch (node.kind) {
      case "talk":
      case "paneltalk":
        if (markdown(node).length === 0) need("This talk has no .md file, so it has no title.");
        else if (!hasExtension(node, "pdf", "marp")) need("This talk has no slides. Add the PDF, or a Marp deck beside the .md.");
        break;
      case "tutorial":
        if (markdown(node).length === 0) need("This tutorial has no .md file, so it has no title.");
        else if (!hasExtension(node, "pdf")) need("This tutorial has no PDF for students to print.");
        break;
      case "note":
      case "panelnote":
        if (markdown(node).length === 0) need("This note has no .md file, which is the whole of a note.");
        break;
      case "lab":
        if (!has(node, (name) => STEP.test(name))) need("This lab has no numbered steps. A lab is a folder of .md files named 00.…, 01.…, and so on.");
        break;
      case "archive":
        if (!hasExtension(node, "zip")) need("This archive has no .zip for students to download.");
        break;
    }
  }
  return findings;
}

/** V005 — a link is only a link if something in it says where to. An empty weburl file builds a card that goes nowhere. */
export function v005(tree: CourseTree): Finding[] {
  const findings: Finding[] = [];
  for (const node of typedNodes(tree)) {
    const file = node.kind === "web" ? "weburl" : node.kind === "github" ? "githubid" : null;
    if (file === null) continue;
    const present = node.files.find((entry) => entry.name === file);
    if (present === undefined) findings.push(finding("V005", node.path, `This ${node.kind} link has no ${file} file, so the card it makes goes nowhere. Add one, holding the ${node.kind === "web" ? "address" : "owner/repository"}.`));
    else if (present.size === 0) findings.push(finding("V005", present.path, `${file} is empty, so the card it makes goes nowhere.`));
  }
  return findings;
}

/**
 * V007 — names that survive a round trip through Windows, macOS, git and a web server
 * unchanged. A folder called "Week 1" becomes "Week%201" in a URL, which works until the day
 * it does not.
 */
export function v007(tree: CourseTree): Finding[] {
  const findings: Finding[] = [];
  const CLEAN_FOLDER = /^[a-z0-9][a-z0-9._-]*$/;
  const CLEAN_FILE = /^[\x21-\x7e]+$/;
  const visit = (node: CourseNode) => {
    if (node.path !== "" && !CLEAN_FOLDER.test(node.name)) {
      findings.push(finding("V007", node.path, `"${node.name}" becomes part of a web address. Use lower-case letters, digits and hyphens only.`, { suggestedName: slugify(node.name) }));
    }
    for (const file of node.files) {
      if (!CLEAN_FILE.test(file.name)) findings.push(finding("V007", file.path, `"${file.name}" has a space or a character that does not survive a URL. Use letters, digits, dots and hyphens.`));
    }
    node.children.forEach(visit);
  };
  visit(tree);
  return findings;
}

/**
 * V008 — Tutors reads the first line of a card's .md as its title and the next as its summary.
 * A file that opens with a blank line builds a card with a blank heading, and nothing in the
 * build says so.
 *
 * Only the *descriptor* is checked — the one file the card is made from. The other markdown in
 * a folder is content, and content has no card to put a title on.
 */
export function v008(tree: CourseTree, read: (path: string) => string): Finding[] {
  const findings: Finding[] = [];
  for (const node of typedNodes(tree)) {
    const descriptor = descriptorOf(node);
    if (descriptor === undefined) continue;
    if (titleOf(read(descriptor)) === "") {
      const name = descriptor.slice(descriptor.lastIndexOf("/") + 1);
      findings.push(finding("V008", descriptor, `${name} has no title, so its card shows a blank heading. Put the title on the first line, like # Week 1.`));
    }
  }
  return findings;
}

/** V012 — an empty unit, side or topic builds a page with nothing on it. Usually a folder someone meant to fill. */
export function v012(tree: CourseTree): Finding[] {
  return typedNodes(tree)
    .filter((node) => COMPOSITE_KINDS.includes(node.kind ?? "") && node.children.filter((child) => child.kind !== null).length === 0)
    .map((node) => finding("V012", node.path, `This ${node.kind} holds nothing, so it builds a page with nothing on it.`));
}

/** The end of the sentence "Question N won't appear in the quiz, because ...". Lifted from course-rules' messages.ts. */
const quizReasons: Record<QuestionProblem, (optionCount: number, answer: string) => string> = {
  "no-text": () => "it has no question text. Start it with question: and the question.",
  "too-few-options": (count) => `it has ${count === 1 ? "one answer" : `${count} answers`} to choose from. A question needs at least two.`,
  "no-answer": () => "it doesn't say which answer is right. Add correct: and the number of the right answer, counting the first as 0.",
  "answer-out-of-range": (count, answer) => `its right answer is number ${answer}, but its answers are numbered 0 to ${count - 1}. Answers are counted from 0, so the first is 0.`,
  "answer-not-true-false": (_count, answer) => `it is a true-or-false question whose right answer is "${answer}". Write correct: true or correct: false.`
};

/**
 * Rung 8. V013 and V014 — every quiz learning object's questions, read exactly as the reader reads
 * them (`./quiz`, the parser the reader shows quizzes with). A question the reader would drop is an
 * error: a student would never see it, and nothing on the page would say so. A setting the reader
 * ignores is a warning.
 *
 * Lifted from course-rules' `checkQuizzes` (rich.ts), which reads the first .md in the folder.
 */
export function v013v014(tree: CourseTree, read: (path: string) => string): Finding[] {
  const findings: Finding[] = [];
  for (const node of typedNodes(tree).filter((candidate) => candidate.kind === "quiz")) {
    const [page] = markdown(node);
    if (page === undefined) {
      findings.push(finding("V013", node.path, "This Quiz has no .md file, so it is empty. Add one .md file whose first line is the quiz's title, with the questions in a quiz block."));
      continue;
    }
    for (const diagnosis of diagnoseQuiz(read(page.path))) {
      if (diagnosis.kind === "no-block") findings.push(finding("V013", page.path, "This Quiz has no questions: the reader looks for them in a quiz block (a fence that opens with ```quiz) and finds none. Add the questions in a quiz block."));
      else if (diagnosis.kind === "empty-block") findings.push(finding("V013", page.path, "This Quiz's quiz block holds no questions yet. Add at least one before students see it."));
      else if (diagnosis.kind === "question") {
        const { number, excerpt, problem, optionCount = 0, answer = "" } = diagnosis;
        findings.push(finding("V013", page.path, `Question ${number}${excerpt ? ` ("${excerpt}")` : ""} won't appear in the quiz, because ${quizReasons[problem](optionCount, answer)}`));
      } else if (diagnosis.kind === "second-block") findings.push(finding("V014", page.path, "This Quiz has a second quiz block, which the reader ignores and shows as code. Move its questions into the first quiz block."));
      else findings.push(finding("V014", page.path, `The quiz's time limit is "${diagnosis.value}", which isn't a whole number of seconds, so the quiz runs untimed. Write it as a number, like time_limit: 30.`));
    }
  }
  return findings;
}

/** Every rule, in catalogue order. `read` is passed in so the content rules stay testable without a disk. */
export function checkCourse(tree: CourseTree, read: (path: string) => string): Finding[] {
  return [...v001(tree), ...v002(tree), ...v003(tree), ...v004(tree), ...v005(tree), ...v007(tree), ...v008(tree, read), ...v012(tree), ...v013v014(tree, read)];
}
