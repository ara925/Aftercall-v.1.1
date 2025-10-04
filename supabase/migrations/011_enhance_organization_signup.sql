-- 011_enhance_organization_signup.sql
-- Enhance organization signup with duplicate checking and improved user experience

-- Add index for case-insensitive organization name searches
CREATE INDEX IF NOT EXISTS idx_organizations_name_lower ON organizations (LOWER(name));

-- Function to check if organization name exists (case-insensitive)
CREATE OR REPLACE FUNCTION public.check_organization_exists(p_name text)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM organizations 
    WHERE LOWER(name) = LOWER(p_name) 
    AND is_active = true
  );
END;
$$;

-- Function to get organization by name (case-insensitive) for admin contact info
CREATE OR REPLACE FUNCTION public.get_organization_admin_info(p_name text)
RETURNS TABLE(
  organization_name text,
  admin_email text,
  admin_name text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    o.name,
    p.email,
    COALESCE(p.display_name, p.first_name || ' ' || p.last_name) as admin_name
  FROM organizations o
  JOIN profiles p ON p.organization_id = o.id
  JOIN roles r ON p.role_id = r.id
  WHERE LOWER(o.name) = LOWER(p_name)
    AND o.is_active = true
    AND r.name IN ('Owner', 'Admin')
    AND r.is_system_role = true
  ORDER BY 
    CASE WHEN r.name = 'Owner' THEN 1 ELSE 2 END,
    p.created_at
  LIMIT 1;
END;
$$;

-- Enhanced create_organization function with better error handling
CREATE OR REPLACE FUNCTION public.create_organization_with_user(
  p_name text,
  p_slug text,
  p_description text DEFAULT NULL,
  p_website text DEFAULT NULL,
  p_user_first_name text DEFAULT NULL,
  p_user_last_name text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_org public.organizations;
  v_owner_role_id uuid;
  v_department_id uuid;
  v_result jsonb;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Check if user already has an organization
  IF EXISTS (SELECT 1 FROM profiles WHERE id = v_user_id AND organization_id IS NOT NULL) THEN
    RAISE EXCEPTION 'User already belongs to an organization';
  END IF;

  -- Validate inputs
  IF p_name IS NULL OR length(trim(p_name)) < 2 THEN
    RAISE EXCEPTION 'Organization name must be at least 2 characters long';
  END IF;

  IF p_slug IS NULL OR length(p_slug) < 3 THEN
    RAISE EXCEPTION 'Invalid organization slug';
  END IF;

  -- Check if organization name already exists (case-insensitive)
  IF public.check_organization_exists(p_name) THEN
    RAISE EXCEPTION 'ORGANIZATION_EXISTS:An organization with this name already exists. Please contact the administrator to join.';
  END IF;

  -- Check if slug is available
  IF NOT public.is_slug_available(p_slug) THEN
    RAISE EXCEPTION 'Organization slug is already taken';
  END IF;

  -- Create organization
  INSERT INTO public.organizations(name, slug, description, website, subscription_tier, max_users, is_active)
  VALUES (trim(p_name), p_slug, p_description, p_website, 'free', 10, true)
  RETURNING * INTO v_org;

  -- Create system roles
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

  INSERT INTO public.roles(organization_id, name, description, permissions, is_system_role, is_active)
  VALUES
    (v_org.id, 'Admin', 'Administrative access with user management',
      '{"organization":["read"],"users":["read","write","invite"],"meetings":["read","write","delete"],"departments":["read","write"],"roles":["read"],"settings":["read","write"]}', true, true),
    (v_org.id, 'Member', 'Standard user access',
      '{"organization":["read"],"users":["read"],"meetings":["read","write"],"departments":["read"],"roles":["read"],"settings":["read"]}', true, true),
    (v_org.id, 'Guest', 'Limited access for external participants',
      '{"meetings":["read"],"tasks":["read"]}', true, true);

  -- Create default department
  INSERT INTO public.departments(organization_id, name, description, is_active)
  VALUES(v_org.id, 'General', 'Default department for all users', true)
  RETURNING id INTO v_department_id;

  -- Update user profile with organization, department, and role
  UPDATE public.profiles
  SET 
    organization_id = v_org.id,
    department_id = v_department_id,
    role_id = v_owner_role_id,
    first_name = COALESCE(p_user_first_name, first_name),
    last_name = COALESCE(p_user_last_name, last_name),
    display_name = COALESCE(
      display_name, 
      CASE 
        WHEN p_user_first_name IS NOT NULL AND p_user_last_name IS NOT NULL 
        THEN p_user_first_name || ' ' || p_user_last_name
        ELSE NULL
      END
    ),
    updated_at = NOW()
  WHERE id = v_user_id;

  -- Return success result with organization info
  SELECT jsonb_build_object(
    'success', true,
    'organization', jsonb_build_object(
      'id', v_org.id,
      'name', v_org.name,
      'slug', v_org.slug,
      'description', v_org.description,
      'website', v_org.website
    ),
    'message', 'Organization created successfully'
  ) INTO v_result;

  RETURN v_result;
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION public.check_organization_exists(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_organization_admin_info(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_organization_with_user(text,text,text,text,text,text) TO authenticated;