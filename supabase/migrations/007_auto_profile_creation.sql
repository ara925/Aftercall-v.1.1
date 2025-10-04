-- Auto-create application profile when a new auth user is created
-- This migration adds a trigger on auth.users to insert into public.profiles

-- Function to create profile rows for new users
CREATE OR REPLACE FUNCTION public.create_profile_for_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_email text;
BEGIN
    -- Prefer auth.users.email; if null, try to read from auth.identities for provider 'email'
    SELECT COALESCE(NEW.email,
                    (SELECT identity_data->>'email'
                     FROM auth.identities
                     WHERE user_id = NEW.id AND provider = 'email'
                     LIMIT 1))
      INTO v_email;

    IF v_email IS NULL THEN
        RAISE EXCEPTION 'Email required to create profile for user %', NEW.id;
    END IF;

    INSERT INTO public.profiles (id, email)
    VALUES (NEW.id, v_email)
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;
END;
$$;

-- Drop any existing trigger to avoid duplicates
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create trigger to call the function after a new auth user is inserted
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.create_profile_for_new_user();