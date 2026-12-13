-- ============================================================
-- Party Town: lock privileged columns
-- ============================================================
-- Fixes two privilege escalations in the initial schema:
--   1. profiles_update_own let any user set their own role (e.g. 'super_admin').
--   2. orgs_insert_authenticated / orgs_update_own let an owner set
--      is_verified = TRUE on their own organization.
--
-- Only a super_admin (or a trusted backend role such as service_role/postgres)
-- may change profiles.role or organizations.is_verified.

-- Helper: is the calling user a super_admin? SECURITY DEFINER so it can read
-- profiles without recursing through profiles RLS.
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'super_admin'
  );
$$;

-- Helper: is this statement coming from an end-user API role?
-- service_role, postgres and SECURITY DEFINER functions (handle_new_user) are trusted.
CREATE OR REPLACE FUNCTION public.is_end_user_role()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  SELECT current_user IN ('authenticated', 'anon');
$$;

-- ------------------------------------------------------------
-- profiles.role
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_profile_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_end_user_role() OR public.is_super_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' AND NEW.role IS DISTINCT FROM 'student' THEN
    RAISE EXCEPTION 'Only a super admin can assign a role'
      USING ERRCODE = '42501';
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'Only a super admin can change a role'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_profile_role ON public.profiles;
CREATE TRIGGER guard_profile_role
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_role();

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- ------------------------------------------------------------
-- organizations.is_verified
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_org_verification()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_end_user_role() OR public.is_super_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' AND NEW.is_verified THEN
    RAISE EXCEPTION 'Only a super admin can verify an organization'
      USING ERRCODE = '42501';
  END IF;

  IF TG_OP = 'UPDATE' AND NEW.is_verified IS DISTINCT FROM OLD.is_verified THEN
    RAISE EXCEPTION 'Only a super admin can change verification status'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_org_verification ON public.organizations;
CREATE TRIGGER guard_org_verification
  BEFORE INSERT OR UPDATE ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.guard_org_verification();

DROP POLICY IF EXISTS "orgs_insert_authenticated" ON public.organizations;
CREATE POLICY "orgs_insert_authenticated"
  ON public.organizations FOR INSERT
  TO authenticated
  WITH CHECK (owner_id = auth.uid() AND is_verified = FALSE);

-- Admin policy: reuse the definer helper and add an explicit WITH CHECK.
DROP POLICY IF EXISTS "orgs_update_verification_admin" ON public.organizations;
CREATE POLICY "orgs_update_verification_admin"
  ON public.organizations FOR UPDATE
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- Admins must be able to see unverified organizations to approve them
-- (UPDATE only reaches rows visible through a SELECT policy).
DROP POLICY IF EXISTS "orgs_select_admin" ON public.organizations;
CREATE POLICY "orgs_select_admin"
  ON public.organizations FOR SELECT
  TO authenticated
  USING (public.is_super_admin());
