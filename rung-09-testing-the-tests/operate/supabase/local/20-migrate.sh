#!/bin/sh
# Apply operate/supabase/migrations in name order, as the Supabase CLI would, stopping at the first
# failure. Postgres's entrypoint may source this file rather than run it, so it sets no shell options
# of its own and stops by exiting.
for migration in $(ls /migrations/*.sql | sort); do
  echo "applying ${migration}"
  psql -v ON_ERROR_STOP=1 --username postgres --dbname postgres -f "${migration}" || exit 1
done
