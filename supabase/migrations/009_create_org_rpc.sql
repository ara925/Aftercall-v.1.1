-- 009_create_org_rpc.sql
-- Create a secure RPC to create an organization atomically and attach the current user

-- Drop trigger-based default role creation to avoid duplication (handled inside RPC)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_trigger 
    WHERE tgname = 'on_organization_created'
  ) THEN
    DROP TRIGGER on_organization_created ON public.organizations;
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_proc 
    WHERE proname = 'handle_new_organization'
  ) THEN
    DROP FUNCTION public.handle_new_organization();
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_proc 
    WHERE proname = 'create_default_roles'
  ) THEN
    DROP FUNCTION public.create_default_roles(uuid);
  END IF;
END $$;

-- Helper to check slug availability inside SQL
CREATE OR REPLACE FUNCTION public.is_slug_available(p_slug text)
RETURNS boolean
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN NOT EXISTS (SELECT 1 FROM public.organizations WHERE slug = p_slug);
END;
$$;

-- RPC: create organization and assign current user as Owner
-- Uses SECURITY DEFINER so inserts bypass RLS where appropriate
-- Still uses auth.uid() to attach the current authenticated user
CREATE OR REPLACE FUNCTION public.create_organization(
  p_name text,
  p_slug text,
  p_description text DEFAULT NULL,
  p_website text DEFAULT NULL
)
RETURNS public.organizations
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_org public.organizations;
  v_owner_role_id uuid;
  v_department_id uuid;
BEGIN
  -- Require authenticated user
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Validate slug
  IF p_slug IS NULL OR length(p_slug) < 3 THEN
    RAISE EXCEPTION 'Invalid organization slug';
  END IF;
  IF NOT public.is_slug_available(p_slug) THEN
    RAISE EXCEPTION 'Organization slug is already taken';
  END IF;

  -- Create organization
  INSERT INTO public.organizations(name, slug, description, website, subscription_tier, max_users, is_active)
  VALUES (p_name, p_slug, p_description, p_website, 'free', 10, true)
  RETURNING * INTO v_org;

  -- Default roles (Owner/Admin/Member/Guest)
  INSERT INTO public.roles(organization_id, name, description, permissions, is_system_role, is_active)
  VALUES
    (v_org.id, 'Owner', 'Full access to all organization features',
      '{"organization":["read","write","delete"],"users":["read","write","delete","invite"],"meetings":["read","write","delete"],"departments":["read","write","delete"],"roles":["read","write","delete"],"settings":["read","write"]}', true, true),
    (v_org.id, 'Admin', 'Administrative access with user management',
      '{"organization":["read"],"users":["read","write","invite"],"meetings":["read","write","delete"],"departments":["read","write"],"roles":["read"],"settings":["read","write"]}', true, true),
    (v_org.id, 'Member', 'Standard user access',
      '{"organization":["read"],"users":["read"],"meetings":["read","write"],"departments":["read"],"roles":["read"],"settings":["read"]}', true, true),
    (v_org.id, 'Guest', 'Limited access for external participants',
      '{"meetings":["read"],"tasks":["read"]}', true, true)
  RETURNING id INTO v_owner_role_id; -- first row returned is Owner id due to VALUES order

  -- Default department
  INSERT INTO public.departments(organization_id, name, description, is_active)
  VALUES(v_org.id, 'General', 'Default department for all users', true)
  RETURNING id INTO v_department_id;

  -- Attach current user as Owner in General department
  UPDATE public.profiles
  SET organization_id = v_org.id,
      department_id = v_department_id,
      role_id = v_owner_role_id,
      updated_at = NOW()
  WHERE id = v_user_id;

  RETURN v_org;
END;
$$;

-- Allow authenticated users to call the RPC
REVOKE ALL ON FUNCTION public.create_organization(text,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_organization(text,text,text,text) TO anon, authenticated;

