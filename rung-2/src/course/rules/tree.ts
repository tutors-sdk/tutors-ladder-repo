/**
 * The course folder as a tree — *every* folder, including the ones the generator throws away.
 *
 * This is the question most people ask at this point: why does `rules/` read the folder itself
 * instead of calling `parseCourse` and inspecting the `Course` it returns?
 *
 * Because the most useful thing a validator can tell an author is **"this folder is not in
 * your course"**. By the time `parseCourse` has finished, that folder is gone. The generator's
 * job is to produce a course; the validator's job is to explain the difference between the
 * folder on disk and the course that came out of it. They need different trees, so they build
 * different trees — and `.dependency-cruiser.cjs` forbids `course/rules` from importing
 * `authoring/` at all, so the two cannot quietly merge.
 *
 * The kind rules are read straight from `course/model`, so the validator types a folder
 * exactly as the generator does. That part must not drift, and sharing the list is how.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { imageTypes, loTypes } from "../model/index.ts";

export interface CourseFile {
  name: string;
  /** Relative to the course root, "/"-separated. */
  path: string;
  size: number;
}

/** A folder of the course as Tutors reads it, before anything is pruned. */
export interface CourseNode {
  name: string;
  /** Relative to the course root, "/"-separated; "" for the root. */
  path: string;
  /**
   * The kind the folder's own name starts with ("book" reads as "lab"), "course" for the root,
   * or `null` when the name starts with no kind — in which case the generator leaves the
   * folder, and everything under it, out of the course entirely.
   */
  kind: string | null;
  files: CourseFile[];
  children: CourseNode[];
}

export type CourseTree = CourseNode;

/** Longest first, so "paneltalk" beats "talk" and "panelnote" beats "note" — as the generator matches. */
const kindsByLength = [...loTypes].filter((type) => type !== "course").sort((a, b) => b.length - a.length);

/** The kind a folder's own name declares, read exactly as the generator reads it (case-sensitive prefix). */
export function kindOf(folderName: string): string | null {
  const kind = kindsByLength.find((type) => folderName.startsWith(type));
  if (kind === undefined) return null;
  return kind === "book" ? "lab" : kind;
}

/** Folders the generator never looks at: hidden folders, and its own output. */
export function isSkippedFolder(name: string): boolean {
  return name.startsWith(".") || name === "json" || name === "html" || name === "node_modules";
}

/** The extension as written. The generator matches extensions case-sensitively, so `topic.MD` is not a `topic.md`. */
export function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot <= 0 ? "" : name.slice(dot + 1);
}

export function isImage(name: string): boolean {
  return imageTypes.includes(extensionOf(name));
}

const byName = (a: { name: string }, b: { name: string }) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);

/** Reads a course folder into a tree, sorted by name as the generator sorts it. */
export function buildCourseTree(root: string): CourseTree {
  return buildNode(root, "", "course");
}

function buildNode(root: string, relative: string, kind: string | null): CourseNode {
  const entries = fs.readdirSync(path.join(root, relative), { withFileTypes: true }).sort(byName);
  const node: CourseNode = {
    name: relative.slice(relative.lastIndexOf("/") + 1),
    path: relative,
    kind,
    files: [],
    children: []
  };
  for (const entry of entries) {
    const childPath = relative === "" ? entry.name : `${relative}/${entry.name}`;
    if (entry.isDirectory()) {
      if (!isSkippedFolder(entry.name)) node.children.push(buildNode(root, childPath, kindOf(entry.name)));
    } else {
      node.files.push({ name: entry.name, path: childPath, size: fs.statSync(path.join(root, childPath)).size });
    }
  }
  return node;
}

/** Every folder the generator reads: the root and each typed folder below it, depth first. */
export function typedNodes(tree: CourseTree): CourseNode[] {
  const nodes: CourseNode[] = [];
  const visit = (node: CourseNode) => {
    nodes.push(node);
    for (const child of node.children) if (child.kind !== null) visit(child);
  };
  visit(tree);
  return nodes;
}

/** Lower-case, ASCII, hyphen-separated: "Week 3" becomes "week-3". */
export function slugify(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
