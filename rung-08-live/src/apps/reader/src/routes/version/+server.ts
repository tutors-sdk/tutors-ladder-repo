/* global APP_VERSION, BUILD_REVISION, BUILD_DATE */
import type { RequestHandler } from "@sveltejs/kit";
import { versionEndpoint } from "@tutors/runtime";

// The only route that answers build identity (version, commit, build date).
export const GET: RequestHandler = () => versionEndpoint({ app: "tutors-reader", version: APP_VERSION, revision: BUILD_REVISION, built: BUILD_DATE });
