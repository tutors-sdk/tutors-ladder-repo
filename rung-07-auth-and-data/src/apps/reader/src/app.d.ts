/// <reference types="$app/types" />

import type { Actor } from "@tutors/identity";

declare global {
  /** The rung's release version, written in by @tutors/app-config's Vite config at build time. */
  const APP_VERSION: string;
  /** The commit the build was made from (`GIT_SHA`), or `unknown`. Only GET /version answers it. */
  const BUILD_REVISION: string;
  /** When the build was made (`SOURCE_DATE_EPOCH`, as an ISO instant), or `unknown`. Only GET /version answers it. */
  const BUILD_DATE: string;
  namespace App {
    // interface Error {}
    interface Locals {
      locale: string;
      /** Verified identity for this request, resolved by the server adapter. */
      actor: Actor | null;
      /** Correlation id set by the request logger hook; echoed as x-request-id. */
      requestId?: string;
    }
    // interface PageData {}
    // interface PageState {}
    // interface Platform {}
  }
}

export {};
