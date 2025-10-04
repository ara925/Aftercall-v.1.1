-- 010_fix_create_org_rpc_and_admin_check.sql
-- Fix create_organization RPC (RETURNING into scalar) and treat Owner as admin in policies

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
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_slug IS NULL OR length(p_slug) < 3 THEN
    RAISE EXCEPTION 'Invalid organization slug';
  END IF;
  IF NOT public.is_slug_available(p_slug) THEN
    RAISE EXCEPTION 'Organization slug is already taken';
  END IF;

  INSERT INTO public.organizations(name, slug, description, website, subscription_tier, max_users, is_active)
  VALUES (p_name, p_slug, p_description, p_website, 'free', 10, true)
  RETURNING * INTO v_org;

  -- Insert Owner first and capture id
  INSERT INTO public.roles(organization_id, name, description, permissions, is_system_role, is_active)
  VALUES (
    v_org.id,
    'Owner',
    'Full access to all organization features',
    '{"organization":["read","write","delete"],"users":["read","write","delete","invite"],"meetings":["read","write","delete"],"departments":["read","write","delete"],"roles":["read","write","delete"],"settings":["read","write"]}',
    true,
    true
  )
  RETURNING id INTO v_owner_role_id;

  -- Insert remaining system roles
  INSERT INTO public.roles(organization_id, name, description, permissions, is_system_role, is_active)
  VALUES
    (v_org.id, 'Admin', 'Administrative access with user management',
      '{"organization":["read"],"users":["read","write","invite"],"meetings":["read","write","delete"],"departments":["read","write"],"roles":["read"],"settings":["read","write"]}', true, true),
    (v_org.id, 'Member', 'Standard user access',
      '{"organization":["read"],"users":["read"],"meetings":["read","write"],"departments":["read"],"roles":["read"],"settings":["read"]}', true, true),
    (v_org.id, 'Guest', 'Limited access for external participants',
      '{"meetings":["read"],"tasks":["read"]}', true, true);

  INSERT INTO public.departments(organization_id, name, description, is_active)
  VALUES(v_org.id, 'General', 'Default department for all users', true)
  RETURNING id INTO v_department_id;

  UPDATE public.profiles
  SET organization_id = v_org.id,
      department_id = v_department_id,
      role_id = v_owner_role_id,
      updated_at = NOW()
  WHERE id = v_user_id;

  RETURN v_org;
END;
$$;

-- Broaden admin check to include Owner
CREATE OR REPLACE FUNCTION public.is_organization_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM profiles p
    JOIN roles r ON p.role_id = r.id
    WHERE p.id = auth.uid()
      AND r.is_system_role = true
      AND r.name IN ('Admin', 'Owner')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

