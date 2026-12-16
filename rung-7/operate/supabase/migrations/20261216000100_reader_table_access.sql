-- Who may do what to the reader's tables. Every write goes through the reader's server, which holds
-- the service key and checks the signed-in reader first; the browser's public key may only read the
-- two tables that are public by nature: content locks and the course catalogue.
--
--   table                      anon (browser)   authenticated   service_role (the reader's server)
--   tutors-connect-users       nothing          nothing         everything
--   tutors-connect-profiles    nothing          nothing         everything
--   tutors-connect-courses     SELECT           nothing         everything
--   tutors_content_locks       SELECT           nothing         everything
--
-- Ladder change: upstream reaches this in two steps. 20260924_enable_rls_public_tables.sql turns
-- row-level security on but, because browsers of earlier releases still wrote these tables with the
-- public key, gives anon write policies; supabase/contracts/revoke_anon_student_data.sql removes
-- them once no such browser is left (guides/SERVER-WRITES.md calls this expand and contract). The
-- ladder has no earlier browser to keep working, so it starts from the end state.
--
-- Nothing here grants `authenticated`: the reader signs in with Better Auth, not Supabase Auth, so no
-- request ever arrives with that role. It is closed anyway, so a Supabase session minted by mistake
-- reaches nothing.

DO $$
DECLARE
  item record;
BEGIN
  FOR item IN SELECT * FROM (VALUES
    ('tutors-connect-users', false),
    ('tutors-connect-profiles', false),
    ('tutors-connect-courses', true),
    ('tutors_content_locks', true)
  ) AS access(table_name, public_read) LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', item.table_name);
    EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE public.%I FROM anon, authenticated, PUBLIC', item.table_name);
    EXECUTE format('GRANT ALL PRIVILEGES ON TABLE public.%I TO service_role', item.table_name);
    IF item.public_read THEN
      EXECUTE format('GRANT SELECT ON TABLE public.%I TO anon', item.table_name);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', 'anon_select', item.table_name);
      EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO anon USING (true)', 'anon_select', item.table_name);
    END IF;
    -- The same check as upstream's contract step: refuse to finish with more open than the table above says.
    IF has_table_privilege('anon', format('public.%I', item.table_name), 'INSERT')
      OR has_table_privilege('anon', format('public.%I', item.table_name), 'UPDATE')
      OR has_table_privilege('anon', format('public.%I', item.table_name), 'DELETE')
      OR has_table_privilege('authenticated', format('public.%I', item.table_name), 'SELECT')
      OR has_table_privilege('anon', format('public.%I', item.table_name), 'SELECT') <> item.public_read THEN
      RAISE EXCEPTION 'more access than intended remains on %', item.table_name;
    END IF;
  END LOOP;
END $$;
