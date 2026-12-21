import * as env from "$app/env/public";

/**
 * Where the other Tutors apps live, read from the public environment at runtime so one build can serve
 * any deployment. Lifted from the mono-repo and trimmed to the two apps rung 8 has: the reader and
 * Tutors Live. The catalogue, Time and the validator arrive at rung 10.
 */
export const siteUrls = {
  get reader() { return (env.PUBLIC_READER_ORIGIN || "https://tutors.dev").replace(/\/$/, ""); },
  get live() { return (env.PUBLIC_LIVE_ORIGIN || "https://live.tutors.dev").replace(/\/$/, ""); }
};
