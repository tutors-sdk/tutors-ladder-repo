import * as fs from "node:fs";
import * as path from "node:path";
import * as yaml from "js-yaml";

export function removeFirstLine(str: string): string {
  return str.split("\n").slice(1).join("\n");
}

export function writeFile(
  folder: string,
  filename: string,
  contents: string,
): void {
  if (!fs.existsSync(folder)) {
    //sh.mkdir(folder);
    fs.mkdirSync(folder, { recursive: true });
  }
  return fs.writeFileSync(folder + "/" + filename, contents);
}

export function findFirstMatchingString(
  strings: string[],
  search: string,
  courseRoot: string,
): string {
  search = search.replace(courseRoot, "");
  for (const str of strings) {
    if (search.includes(str)) {
      if (str === "/topic" && search.slice(1).includes("/")) {
        return "unknown";
      } else {
        return str.slice(1);
      }
    }
  }
  return "unknown";
}

export function findLastMatchingString(
  loTypes: string[],
  path: string,
  courseRoot: string,
): string {
  path = path.replace(courseRoot, "");
  const segments = path.split("/");
  const sortedTypes = [...loTypes].sort((a, b) => b.length - a.length);
  for (let i = segments.length - 1; i >= 0; i--) {
    for (let j = 0; j < sortedTypes.length; j++) {
      const loType = sortedTypes[j].slice(1);
      if (segments[i].startsWith(loType)) {
        return loType;
      }
    }
  }
  return "unknown";
}

export function getFileName(filePath: string) {
  const fileName = filePath.replace(/^.*[\\\/]/, "");
  return fileName;
}

export function getFileType(fileName: string): string {
  if (fileName.includes(".")) {
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    return fileName.split(".").pop()!;
  } else {
    return "";
  }
}

export function readWholeFile(path: string): string {
  if (fs.existsSync(path)) {
    const array = fs.readFileSync(path).toString();
    return array;
  } else {
    process.stderr.write(`unable to locate ${path}\n`);
  }
  return "";
}

export function readFirstLineFromFile(path: string): string {
  if (fs.existsSync(path)) {
    const array = fs.readFileSync(path).toString().split("\n");
    return array[0].replace("\r", "");
  } else {
    process.stderr.write(`unable to locate ${path}\n`);
  }
  return "";
}

export function getHeaderFromBody(body: string): string {
  let header = "";
  const array = body.split("\n");
  if (array[0][0] === "#") {
    header = array[0].substring(1);
  } else {
    header = array[0];
  }
  // "# Title\r\n" is the title "Title", not " Title\r"
  return header.trim();
}

export function withoutHeaderFromBody(body: string): string {
  let content = body;
  const line1 = content.indexOf("\n");
  content = content.substring(line1 + 1, content.length);
  content = content.trim();
  const line2 = content.indexOf("\n");
  if (line2 > -1) {
    content = content.substring(0, line2);
  }
  return content;
}

export function copyFolder(src: string, dest: string): void {
  try {
    // Delete destination if it exists to ensure clean overwrite
    if (fs.existsSync(dest)) {
      fs.rmSync(dest, { recursive: true, force: true });
    }

    const stats = fs.statSync(src);
    if (stats.isDirectory()) {
      // Create destination directory and copy contents
      fs.mkdirSync(dest, { recursive: true });
      fs.cpSync(src, dest, { recursive: true });
    } else {
      // For single file, ensure parent directory exists
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(src, dest);
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Error copying folder from ${src} to ${dest}: ${message}\n`);
    throw error;
  }
}

export function copyFile(src: string, dest: string): void {
  try {
    fs.cpSync(src, dest, { force: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Error copying file from ${src} to ${dest}: ${message}\n`);
    throw error;
  }
}

/**
 * True when `dest` already holds a copy of `src` from an earlier build: the same size and the same modified
 * time, which copyFileToFolder keeps on every copy (Rule 0766). Reads only the two files' metadata.
 */
export function isSameCopy(src: string, dest: string): boolean {
  try {
    const [from, to] = [fs.statSync(src), fs.statSync(dest)];
    return from.isFile() && to.isFile() && from.size === to.size && Math.trunc(from.mtimeMs) === Math.trunc(to.mtimeMs);
  } catch {
    return false;
  }
}

export function copyFileToFolder(src: string, dest: string): void {
  try {
    if (fs.existsSync(src)) {
      const target = path.join(dest, path.basename(src));
      // Rule 0766: a file copied by an earlier build and unchanged since is left as it is, so a rebuild
      // copies only what changed. The copy keeps the source's modified time, which is how the next build knows.
      if (isSameCopy(src, target)) return;
      fs.mkdirSync(dest, { recursive: true });
      fs.cpSync(src, target, {
        recursive: true,
        force: true,
        preserveTimestamps: true,
      });
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Error copying file from ${src} to folder ${dest}: ${message}\n`);
    throw error;
  }
}

export function readYamlFile(yamlFilePath: string): any {
  let yamlData = null;
  try {
    yamlData = yaml.load(fs.readFileSync(yamlFilePath, "utf8"));
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Tutors encountered an error reading ${yamlFilePath}: ${message}. Review this file and try again.`,
      { cause: error },
    );
  }
  return yamlData;
}

/**
 * The entries in a zip file, by name with their uncompressed sizes, read from its central directory; null when
 * it isn't there or isn't a zip Tutors can read. Reads only the end of the file and the directory, never the
 * compressed files.
 */
