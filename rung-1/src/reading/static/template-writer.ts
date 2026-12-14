import * as fs from "node:fs";
import * as path from "node:path";
import { ventoTemplates } from "./vento-templates.ts";

/**
 * Puts the Vento templates the static build renders with into `<folder>/vento`.
 *
 * The templates are the ones bundled into this release (`vento-templates.ts`, generated from
 * `./templates`), so a build never depends on the network and always renders with the templates
 * of the version that is running.
 */
export function writeVentoTemplates(folder: string): void {
  const destVentoDir = path.join(folder, "vento");
  for (const [name, text] of Object.entries(ventoTemplates)) {
    const target = path.join(destVentoDir, name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text);
  }
}
