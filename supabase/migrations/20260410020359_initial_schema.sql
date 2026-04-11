-- ============================================================
-- Party Town — Initial Schema
-- ============================================================

-- ENUMS
CREATE TYPE public.user_role AS ENUM ('super_admin', 'verified', 'student');
CREATE TYPE public.org_type AS ENUM ('bar', 'fraternity', 'sorority', 'other');
CREATE TYPE public.event_status AS ENUM ('draft', 'published', 'cancelled');

-- TABLE: profiles (extends auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.user_role NOT NULL DEFAULT 'student',
  display_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- TABLE: organizations
CREATE TABLE public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  org_type public.org_type NOT NULL,
  description TEXT,
  logo_url TEXT,
  location TEXT,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- TABLE: events
CREATE TABLE public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  location TEXT,
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ,
  cover_image_url TEXT,
  status public.event_status NOT NULL DEFAULT 'draft',
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- TABLE: conversations
CREATE TABLE public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_a UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  participant_b UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT no_self_conversation CHECK (participant_a != participant_b)
);

CREATE UNIQUE INDEX unique_conversation
  ON public.conversations (
    LEAST(participant_a::TEXT, participant_b::TEXT),
    GREATEST(participant_a::TEXT, participant_b::TEXT)
  );

-- TABLE: messages
CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- INDEXES
CREATE INDEX idx_events_org_id ON public.events(org_id);
CREATE INDEX idx_events_starts_at ON public.events(starts_at DESC);
CREATE INDEX idx_events_status ON public.events(status);
CREATE INDEX idx_events_tags ON public.events USING GIN(tags);
CREATE INDEX idx_messages_conversation_id ON public.messages(conversation_id);
CREATE INDEX idx_organizations_owner_id ON public.organizations(owner_id);
CREATE INDEX idx_organizations_is_verified ON public.organizations(is_verified);

-- TRIGGER: auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, role, display_name)
  VALUES (
    NEW.id,
    'student',
    COALESCE(NEW.raw_user_meta_data->>'display_name', NULLIF(split_part(NEW.email, '@', 1), ''), 'user')
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ENABLE RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- RLS POLICIES: profiles
-- ============================================================
CREATE POLICY "profiles_select_authenticated"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

-- ============================================================
-- RLS POLICIES: organizations
-- ============================================================
CREATE POLICY "orgs_select_verified"
  ON public.organizations FOR SELECT
  USING (is_verified = TRUE);

CREATE POLICY "orgs_select_own"
  ON public.organizations FOR SELECT
  TO authenticated
  USING (owner_id = auth.uid());

CREATE POLICY "orgs_insert_authenticated"
  ON public.organizations FOR INSERT
  TO authenticated
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "orgs_update_own"
  ON public.organizations FOR UPDATE
  TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "orgs_update_verification_admin"
  ON public.organizations FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'super_admin'
    )
  );

-- ============================================================
-- RLS POLICIES: events
-- ============================================================
CREATE POLICY "events_select_published"
  ON public.events FOR SELECT
  USING (status = 'published');

CREATE POLICY "events_select_own_drafts"
  ON public.events FOR SELECT
  TO authenticated
  USING (
    org_id IN (
      SELECT id FROM public.organizations WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "events_insert_verified_owner"
  ON public.events FOR INSERT
  TO authenticated
  WITH CHECK (
    org_id IN (
      SELECT id FROM public.organizations
      WHERE owner_id = auth.uid() AND is_verified = TRUE
    )
  );

CREATE POLICY "events_update_own"
  ON public.events FOR UPDATE
  TO authenticated
  USING (
    org_id IN (
      SELECT id FROM public.organizations WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "events_delete_own"
  ON public.events FOR DELETE
  TO authenticated
  USING (
    org_id IN (
      SELECT id FROM public.organizations WHERE owner_id = auth.uid()
    )
  );

-- ============================================================
-- RLS POLICIES: conversations
-- ============================================================
CREATE POLICY "conversations_select_participant"
  ON public.conversations FOR SELECT
  TO authenticated
  USING (
    participant_a IN (
      SELECT id FROM public.organizations
      WHERE owner_id = auth.uid() AND is_verified = TRUE
    )
    OR
    participant_b IN (
      SELECT id FROM public.organizations
      WHERE owner_id = auth.uid() AND is_verified = TRUE
    )
  );

CREATE POLICY "conversations_insert_verified"
  ON public.conversations FOR INSERT
  TO authenticated
  WITH CHECK (
    participant_a IN (
      SELECT id FROM public.organizations
      WHERE owner_id = auth.uid() AND is_verified = TRUE
    )
    AND
    participant_b IN (
      SELECT id FROM public.organizations WHERE is_verified = TRUE
    )
  );

-- ============================================================
-- RLS POLICIES: messages
-- ============================================================
CREATE POLICY "messages_select_participant"
  ON public.messages FOR SELECT
  TO authenticated
  USING (
    conversation_id IN (
      SELECT id FROM public.conversations
      WHERE
        participant_a IN (SELECT id FROM public.organizations WHERE owner_id = auth.uid() AND is_verified = TRUE)
        OR
        participant_b IN (SELECT id FROM public.organizations WHERE owner_id = auth.uid() AND is_verified = TRUE)
    )
  );

CREATE POLICY "messages_insert_participant"
  ON public.messages FOR INSERT
  TO authenticated
  WITH CHECK (
    sender_org_id IN (
      SELECT id FROM public.organizations WHERE owner_id = auth.uid() AND is_verified = TRUE
    )
    AND
    conversation_id IN (
      SELECT id FROM public.conversations
      WHERE
        participant_a IN (SELECT id FROM public.organizations WHERE owner_id = auth.uid() AND is_verified = TRUE)
        OR
        participant_b IN (SELECT id FROM public.organizations WHERE owner_id = auth.uid() AND is_verified = TRUE)
    )
  );

-- ============================================================
-- REALTIME
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
