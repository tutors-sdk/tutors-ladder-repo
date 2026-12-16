/**
 * Supabase-style keys for a database on this machine: HS256 JWTs whose `role` claim names the Postgres
 * role a request runs as (`anon` for the browser's public key, `service_role` for the server's). The
 * local stack (`pnpm db:up`) and the security tests verify them with a secret that is written in this
 * repository and labelled as a test secret, because it protects nothing: a hosted Supabase project
 * issues its own keys, which never belong in the repository.
 */
import { createHmac } from "node:crypto";

/** Test-only. The local stack's JWT secret (operate/supabase/compose.yaml) and the tests'. Not a credential. */
export const LOCAL_JWT_SECRET = "local-only-jwt-secret-for-the-tutors-ladder-not-a-real-key";

const base64url = (value: string) => Buffer.from(value).toString("base64url");

export function mintKey(role: string, secret = LOCAL_JWT_SECRET, claims: Record<string, unknown> = {}): string {
  const header = base64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64url(JSON.stringify({ iss: "tutors-ladder-local", role, ...claims }));
  const signature = createHmac("sha256", secret).update(`${header}.${payload}`).digest("base64url");
  return `${header}.${payload}.${signature}`;
}
