/**
 * The commit and the date a build is made from, for `GET /version` and nothing else. Both come from the
 * environment of the build, and both fall back to `unknown`, so a build made without them is still the
 * same bytes every time. The release workflow sets `GIT_SHA` to the tagged commit and
 * `SOURCE_DATE_EPOCH` to that commit's time (the reproducible-builds convention: seconds since 1970), so
 * anyone who builds the same commit the same way gets the same bytes (docs/the-release.md).
 *
 * @param {Record<string, string | undefined>} env
 * @returns {{ revision: string, built: string }}
 */
export function buildIdentity(env) {
  const seconds = env.SOURCE_DATE_EPOCH?.trim() ?? '';
  return {
    revision: env.GIT_SHA?.trim() || 'unknown',
    built: /^\d+$/.test(seconds) ? new Date(Number(seconds) * 1000).toISOString().replace('.000Z', 'Z') : 'unknown'
  };
}
