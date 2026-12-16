-- Rung 8: presence, whiteboards and Tutors Live's daily Realtime budget.
--
--   table                      anon (browser)   authenticated   service_role (the reader's server)
--   tutors-connect-latest      SELECT           nothing         everything
--   whiteboard_scenes          nothing          nothing         everything
--   realtime_settings          nothing          nothing         everything
--   realtime_budget            nothing          nothing         everything
--   realtime_watchers          nothing          nothing         everything
--
--   function                       anon (browser)   service_role
--   realtime_watch                 EXECUTE          EXECUTE
--   realtime_claim_live_publish    nothing          EXECUTE
--   live_budget_tier               nothing          nothing (called only by the two above)
--
-- tutors-connect-latest holds the learning object each student who shares presence opened last, one
-- row per student per course. The reader's online list and Tutors Live read it with the public key, so
-- anon may SELECT it; only the reader's server writes it (POST /api/presence), with the student's
-- identity taken from the session.
--
-- whiteboard_scenes holds saved drawings. The reader's server reads and writes them
-- (/api/whiteboard), which decides who may open a personal board; the public key reaches none.
--
-- The three realtime_ tables and three functions are Tutors Live's daily budget, lifted from the
-- mono-repo (supabase/migrations/20261016_realtime_live_budget.sql): Live reports the feeds it
-- watches through realtime_watch(), and the reader's server asks realtime_claim_live_publish() which
-- topics a learning event may be published to before it publishes, charging the cost to the day.
-- Budget: 120k Live messages a day; from 70% only the course feed is published, from 90% nothing.
--
-- Ladder changes: upstream these arrive in several files, by expand and contract; the ladder starts
-- from the end state, as rung 7's migrations do. Upstream's tutors-connect-latest predates its
-- migrations; here it is created, in the shape upstream's test schema gives it. And
-- realtime_claim_live_publish, which charges the budget, may be called by the reader's server only:
-- the server is the one caller, and it holds the service key.

CREATE TABLE IF NOT EXISTS public."tutors-connect-latest" (
  course_id text NOT NULL,
  student_id text NOT NULL,
  payload jsonb,
  received_at timestamptz,
  UNIQUE (course_id, student_id)
);
ALTER TABLE public."tutors-connect-latest" ENABLE ROW LEVEL SECURITY;
-- The reader's online list reads a course's recent activity once a minute per open tab:
-- course_id = $1 AND received_at >= $2, newest first.
CREATE INDEX IF NOT EXISTS idx_tutors_connect_latest_course_recent
  ON public."tutors-connect-latest" (course_id, received_at DESC);

CREATE TABLE IF NOT EXISTS public.whiteboard_scenes (
  room_id text PRIMARY KEY,
  elements jsonb NOT NULL DEFAULT '[]',
  app_state jsonb NOT NULL DEFAULT '{}',
  files jsonb NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.whiteboard_scenes ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.realtime_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  live_daily_budget bigint NOT NULL DEFAULT 120000,
  slow_at numeric NOT NULL DEFAULT 0.7,
  pause_at numeric NOT NULL DEFAULT 0.9,
  watcher_ttl_seconds int NOT NULL DEFAULT 90
);
ALTER TABLE public.realtime_settings ENABLE ROW LEVEL SECURITY;
INSERT INTO public.realtime_settings (id) VALUES (true) ON CONFLICT DO NOTHING;

-- Realtime messages Live's publishing has spent per UTC day: 1 per publish plus 1 per watcher of the topic.
CREATE TABLE IF NOT EXISTS public.realtime_budget (
  day date PRIMARY KEY,
  sent bigint NOT NULL DEFAULT 0
);
ALTER TABLE public.realtime_budget ENABLE ROW LEVEL SECURITY;

-- One row per Tutors Live tab per topic, refreshed every 60 seconds and ignored after watcher_ttl_seconds.
CREATE TABLE IF NOT EXISTS public.realtime_watchers (
  topic text NOT NULL,
  watcher text NOT NULL,
  seen_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (topic, watcher)
);
ALTER TABLE public.realtime_watchers ENABLE ROW LEVEL SECURITY;

-- 'normal' below slow_at of the day's budget, 'slow' from slow_at, 'paused' from pause_at.
-- A budget of 0 pauses Live's publishing outright.
CREATE OR REPLACE FUNCTION public.live_budget_tier(p_day date)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  s realtime_settings%ROWTYPE;
  v_sent bigint;
BEGIN
  SELECT * INTO s FROM realtime_settings WHERE id;
  v_sent := COALESCE((SELECT sent FROM realtime_budget WHERE day = p_day), 0);
  IF v_sent >= s.live_daily_budget * s.pause_at THEN
    RETURN 'paused';
  ELSIF v_sent >= s.live_daily_budget * s.slow_at THEN
    RETURN 'slow';
  END IF;
  RETURN 'normal';
END;
$$;

-- Called by Tutors Live (as anon) while it shows a feed: records the tab as a watcher of the topic and
-- answers with today's tier, so a paused dashboard knows to read stored activity instead.
CREATE OR REPLACE FUNCTION public.realtime_watch(p_topic text, p_watcher text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_topic IS NULL OR length(p_topic) = 0 OR length(p_topic) > 200 THEN
    RAISE EXCEPTION 'realtime_watch: topic must be 1 to 200 characters' USING ERRCODE = '22023';
  END IF;
  IF p_watcher IS NULL OR length(p_watcher) = 0 OR length(p_watcher) > 100 THEN
    RAISE EXCEPTION 'realtime_watch: watcher must be 1 to 100 characters' USING ERRCODE = '22023';
  END IF;

  INSERT INTO realtime_watchers (topic, watcher, seen_at) VALUES (p_topic, p_watcher, now())
  ON CONFLICT (topic, watcher) DO UPDATE SET seen_at = EXCLUDED.seen_at;

  RETURN jsonb_build_object('tier', live_budget_tier((now() AT TIME ZONE 'utc')::date));
END;
$$;

-- Called by the reader's server once per learning event, before it publishes. Answers with today's tier
-- and the topics to publish to, and charges their cost (1 + watchers per topic) to today's budget in the
-- same statement. The topic names mirror `topics` in @tutors/realtime: a course's topic is its bare
-- course id (topics.courseActivity) and 'tutors-all-course-access' is topics.platformActivity().
CREATE OR REPLACE FUNCTION public.realtime_claim_live_publish(p_course_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  platform_topic constant text := 'tutors-all-course-access';
  s realtime_settings%ROWTYPE;
  v_day date := (now() AT TIME ZONE 'utc')::date;
  v_tier text;
  v_course_watchers bigint;
  v_platform_watchers bigint;
  v_topics text[] := ARRAY[]::text[];
  v_cost bigint := 0;
BEGIN
  IF p_course_id IS NULL OR length(p_course_id) = 0 OR length(p_course_id) > 200 OR p_course_id = platform_topic THEN
    RAISE EXCEPTION 'realtime_claim_live_publish: course id must be 1 to 200 characters' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO s FROM realtime_settings WHERE id;
  DELETE FROM realtime_watchers WHERE seen_at < now() - make_interval(secs => s.watcher_ttl_seconds);

  v_tier := live_budget_tier(v_day);
  IF v_tier = 'paused' THEN
    RETURN jsonb_build_object('tier', v_tier, 'topics', '[]'::jsonb);
  END IF;

  SELECT count(*) INTO v_course_watchers FROM realtime_watchers WHERE topic = p_course_id;
  SELECT count(*) INTO v_platform_watchers FROM realtime_watchers WHERE topic = platform_topic;

  IF v_course_watchers > 0 THEN
    v_topics := v_topics || p_course_id;
    v_cost := v_cost + 1 + v_course_watchers;
  END IF;
  -- From slow_at the platform feed stops first: it carries every course's events.
  IF v_tier = 'normal' AND v_platform_watchers > 0 THEN
    v_topics := v_topics || platform_topic;
    v_cost := v_cost + 1 + v_platform_watchers;
  END IF;

  IF v_cost > 0 THEN
    INSERT INTO realtime_budget (day, sent) VALUES (v_day, v_cost)
    ON CONFLICT (day) DO UPDATE SET sent = realtime_budget.sent + EXCLUDED.sent;
  END IF;

  RETURN jsonb_build_object('tier', v_tier, 'topics', to_jsonb(v_topics));
END;
$$;

-- Who may call which function. Postgres grants EXECUTE on a new function to PUBLIC, and Supabase to
-- anon and authenticated by name as well, so each is revoked by name before the one grant it keeps.
DO $$
DECLARE
  fn text;
BEGIN
  FOREACH fn IN ARRAY ARRAY['public.live_budget_tier(date)', 'public.realtime_watch(text, text)', 'public.realtime_claim_live_publish(text)'] LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', fn);
  END LOOP;
  GRANT EXECUTE ON FUNCTION public.realtime_watch(text, text) TO anon, service_role;
  GRANT EXECUTE ON FUNCTION public.realtime_claim_live_publish(text) TO service_role;
  IF has_function_privilege('anon', 'public.realtime_claim_live_publish(text)', 'EXECUTE')
    OR has_function_privilege('anon', 'public.live_budget_tier(date)', 'EXECUTE')
    OR has_function_privilege('authenticated', 'public.realtime_watch(text, text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'more access than intended remains on the Live budget functions';
  END IF;
END $$;

-- Who may touch which table: the same statements and the same check as rung 7's table access.
DO $$
DECLARE
  item record;
BEGIN
  FOR item IN SELECT * FROM (VALUES
    ('tutors-connect-latest', true),
    ('whiteboard_scenes', false),
    ('realtime_settings', false),
    ('realtime_budget', false),
    ('realtime_watchers', false)
  ) AS access(table_name, public_read) LOOP
    EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE public.%I FROM anon, authenticated, PUBLIC', item.table_name);
    EXECUTE format('GRANT ALL PRIVILEGES ON TABLE public.%I TO service_role', item.table_name);
    IF item.public_read THEN
      EXECUTE format('GRANT SELECT ON TABLE public.%I TO anon', item.table_name);
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', 'anon_select', item.table_name);
      EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO anon USING (true)', 'anon_select', item.table_name);
    END IF;
    IF has_table_privilege('anon', format('public.%I', item.table_name), 'INSERT')
      OR has_table_privilege('anon', format('public.%I', item.table_name), 'UPDATE')
      OR has_table_privilege('anon', format('public.%I', item.table_name), 'DELETE')
      OR has_table_privilege('authenticated', format('public.%I', item.table_name), 'SELECT')
      OR has_table_privilege('anon', format('public.%I', item.table_name), 'SELECT') <> item.public_read THEN
      RAISE EXCEPTION 'more access than intended remains on %', item.table_name;
    END IF;
  END LOOP;
END $$;
