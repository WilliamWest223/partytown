-- Create Enum for Roles
CREATE TYPE public.user_role AS ENUM ('admin', 'student', 'verified_bar', 'verified_frat');

-- Create Users Table (extends Supabase auth.users)
CREATE TABLE public.users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    role public.user_role DEFAULT 'student'::public.user_role NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create Events Table
CREATE TABLE public.events (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    creator_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    location TEXT,
    event_date TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create Messages Table
CREATE TABLE public.messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    sender_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    receiver_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Helper function to get current user's role securely
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS public.user_role
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT role FROM public.users WHERE id = auth.uid();
$$;

-- ==============================================
-- Users RLS Policies
-- ==============================================
-- Users can read their own profile
CREATE POLICY "Users can read own profile" ON public.users FOR SELECT USING (auth.uid() = id);
-- Admins have full access
CREATE POLICY "Admins have full CRUD on users" ON public.users USING (public.get_my_role() = 'admin');

-- ==============================================
-- Events RLS Policies
-- ==============================================
-- 1. All roles (Admin, Student, Verified) can SELECT (read) events.
CREATE POLICY "Anyone can read events" ON public.events FOR SELECT USING (true);

-- 2. Verified (Bars/Frats) can INSERT events
CREATE POLICY "Verified can insert events" ON public.events FOR INSERT
WITH CHECK (
  auth.uid() = creator_id AND 
  public.get_my_role() IN ('verified_bar', 'verified_frat')
);

-- 3. Verified can UPDATE their own events
CREATE POLICY "Verified can update own events" ON public.events FOR UPDATE
USING (auth.uid() = creator_id AND public.get_my_role() IN ('verified_bar', 'verified_frat'))
WITH CHECK (auth.uid() = creator_id AND public.get_my_role() IN ('verified_bar', 'verified_frat'));

-- 4. Verified can DELETE their own events
CREATE POLICY "Verified can delete own events" ON public.events FOR DELETE
USING (auth.uid() = creator_id AND public.get_my_role() IN ('verified_bar', 'verified_frat'));

-- 5. Admin full access to events
CREATE POLICY "Admins have full CRUD on events" ON public.events USING (public.get_my_role() = 'admin');

-- ==============================================
-- Messages RLS Policies
-- ==============================================
-- 1. Students: No access (no policy granted)
-- 2. Verified: Can SELECT (read) messages where they are sender or receiver
CREATE POLICY "Verified can read their messages" ON public.messages FOR SELECT
USING (
  (auth.uid() = sender_id OR auth.uid() = receiver_id) AND
  public.get_my_role() IN ('verified_bar', 'verified_frat')
);

-- 3. Verified: Can INSERT messages where they are the sender
CREATE POLICY "Verified can insert messages" ON public.messages FOR INSERT
WITH CHECK (
  auth.uid() = sender_id AND
  public.get_my_role() IN ('verified_bar', 'verified_frat')
);

-- 4. Admin full access to messages
CREATE POLICY "Admins have full CRUD on messages" ON public.messages USING (public.get_my_role() = 'admin');

-- ==============================================
-- Triggers
-- ==============================================
-- Automatically create public.users record when a user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, email, role)
  VALUES (new.id, new.email, 'student'::public.user_role);
  RETURN new;
END;
$$;

-- Trigger the function every time a user is created
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
