import { createViteConfig } from "@tutors/app-config/vite";

/**
 * Tutors Live's build, from the config every Tutors app shares (`@tutors/app-config`), as in the
 * mono-repo: the Node adapter, the rung's .env and the table of variables `$app/env` may read.
 */
export default createViteConfig(import.meta.url);
