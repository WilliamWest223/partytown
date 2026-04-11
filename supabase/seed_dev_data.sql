-- =============================================================================
-- Dev-only fake data for Partytown (web feed + create flow)
-- =============================================================================
-- Run this in the Supabase SQL Editor (Dashboard → SQL → New query).
-- It runs with elevated privileges and bypasses RLS.
--
-- BEFORE YOU RUN:
-- 1. Apply the schema migration: `supabase/migrations/20260410020359_initial_schema.sql`
-- 2. In the web app, sign up once with:
--      Email:    demo@partytown.test
--      Password: (anything that meets your Supabase password rules, e.g. DemoTest123!)
--    This creates `auth.users` + `public.profiles` via the `handle_new_user` trigger.
-- 3. Execute this entire script.
--
-- AFTER: reload http://localhost:3000/dashboard — you should see several published events.
-- The demo org is verified so you can also open /events/create and post another event.
-- =============================================================================

BEGIN;

-- Remove previous seed rows for this demo user (safe to re-run)
DELETE FROM public.events e
USING public.organizations o, auth.users u
WHERE e.org_id = o.id
  AND o.owner_id = u.id
  AND u.email = 'demo@partytown.test'
  AND o.name = 'Campus Pub (Demo Seed)';

DELETE FROM public.organizations o
USING auth.users u
WHERE o.owner_id = u.id
  AND u.email = 'demo@partytown.test'
  AND o.name = 'Campus Pub (Demo Seed)';

-- Verified venue owned by the demo account
INSERT INTO public.organizations (
  owner_id,
  name,
  org_type,
  description,
  location,
  is_verified
)
SELECT
  u.id,
  'Campus Pub (Demo Seed)',
  'bar',
  'Synthetic venue for local UI testing. Not a real establishment.',
  'University Ave & 4th St',
  TRUE
FROM auth.users u
WHERE u.email = 'demo@partytown.test'
LIMIT 1;

-- Published events (feed lists status = published, ordered by starts_at)
INSERT INTO public.events (
  org_id,
  title,
  description,
  location,
  starts_at,
  ends_at,
  status,
  tags
)
SELECT
  o.id,
  v.title,
  v.description,
  v.location,
  v.starts_at,
  v.ends_at,
  'published'::public.event_status,
  v.tags
FROM public.organizations o
JOIN auth.users u ON u.id = o.owner_id
CROSS JOIN (
  VALUES
    (
      'Welcome Week Mixer',
      'Meet the house. Casual dress. Fake event for testing the feed.',
      'Greek Row Lawn',
      NOW() + INTERVAL '1 day',
      NOW() + INTERVAL '1 day' + INTERVAL '4 hours',
      ARRAY['welcome'::TEXT, 'mixer'::TEXT]
    ),
    (
      'Live DJ — Friday',
      'Electronic + hip-hop. Cover charge may apply in production.',
      'Campus Pub (Demo Seed)',
      NOW() + INTERVAL '3 days',
      NOW() + INTERVAL '3 days' + INTERVAL '5 hours',
      ARRAY['music'::TEXT, '21+'::TEXT]
    ),
    (
      'Sunday Brunch Social',
      'Mimosas optional. Good for testing date formatting in cards.',
      'Rooftop Terrace',
      NOW() + INTERVAL '10 days',
      NOW() + INTERVAL '10 days' + INTERVAL '3 hours',
      ARRAY['brunch'::TEXT, 'social'::TEXT]
    )
) AS v(title, description, location, starts_at, ends_at, tags)
WHERE u.email = 'demo@partytown.test'
  AND o.name = 'Campus Pub (Demo Seed)';

COMMIT;
