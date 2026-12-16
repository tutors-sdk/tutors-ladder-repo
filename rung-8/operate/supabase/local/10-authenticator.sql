-- The role PostgREST logs in as, which then becomes the role a request's key names (anon or
-- service_role), as on Supabase. The password is a test value for the local stack only.
CREATE ROLE authenticator LOGIN NOINHERIT PASSWORD 'local-only-authenticator-password-not-a-secret';
GRANT anon, authenticated, service_role TO authenticator;
