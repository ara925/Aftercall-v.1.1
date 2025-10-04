-- Drop legacy profile creation trigger/function on public.profiles
-- We now rely on 007_auto_profile_creation.sql (trigger on auth.users)

-- Safely drop trigger if it exists on public.profiles
DROP TRIGGER IF EXISTS on_auth_user_created ON public.profiles;

-- Safely drop the legacy function if present
DROP FUNCTION IF EXISTS public.handle_new_user();