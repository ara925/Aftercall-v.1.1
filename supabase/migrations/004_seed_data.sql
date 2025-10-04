-- Insert default system roles for organizations
-- These will be created for each new organization

-- Function to create default roles for an organization
CREATE OR REPLACE FUNCTION create_default_roles(org_id UUID)
RETURNS VOID AS $$
BEGIN
    -- Admin role
    INSERT INTO roles (organization_id, name, description, permissions, is_system_role)
    VALUES (
        org_id,
        'Admin',
        'Full administrative access to the organization',
        '{
            "users": ["create", "read", "update", "delete"],
            "meetings": ["create", "read", "update", "delete"],
            "tasks": ["create", "read", "update", "delete"],
            "departments": ["create", "read", "update", "delete"],
            "roles": ["create", "read", "update", "delete"],
            "invitations": ["create", "read", "update", "delete"],
            "organization": ["read", "update"],
            "analytics": ["read"]
        }',
        true
    );

    -- Manager role
    INSERT INTO roles (organization_id, name, description, permissions, is_system_role)
    VALUES (
        org_id,
        'Manager',
        'Management access with team oversight capabilities',
        '{
            "users": ["read"],
            "meetings": ["create", "read", "update", "delete"],
            "tasks": ["create", "read", "update", "delete"],
            "departments": ["read"],
            "roles": ["read"],
            "invitations": ["create", "read"],
            "organization": ["read"],
            "analytics": ["read"]
        }',
        true
    );

    -- Member role
    INSERT INTO roles (organization_id, name, description, permissions, is_system_role)
    VALUES (
        org_id,
        'Member',
        'Standard member access for regular users',
        '{
            "users": ["read"],
            "meetings": ["create", "read", "update"],
            "tasks": ["create", "read", "update"],
            "departments": ["read"],
            "roles": ["read"],
            "organization": ["read"]
        }',
        true
    );

    -- Guest role
    INSERT INTO roles (organization_id, name, description, permissions, is_system_role)
    VALUES (
        org_id,
        'Guest',
        'Limited access for external participants',
        '{
            "meetings": ["read"],
            "tasks": ["read"]
        }',
        true
    );
END;
$$ LANGUAGE plpgsql;

-- Function to handle new organization creation
CREATE OR REPLACE FUNCTION handle_new_organization()
RETURNS TRIGGER AS $$
BEGIN
    -- Create default roles for the new organization
    PERFORM create_default_roles(NEW.id);
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically create default roles when a new organization is created
CREATE TRIGGER on_organization_created
    AFTER INSERT ON organizations
    FOR EACH ROW
    EXECUTE FUNCTION handle_new_organization();

-- Function to handle new user profile creation
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    user_email TEXT;
BEGIN
    -- Get user email from auth.users
    SELECT email INTO user_email FROM auth.users WHERE id = NEW.id;
    
    -- Set the email in the profile
    NEW.email = user_email;
    
    -- If display_name is not set, create one from first_name and last_name
    IF NEW.display_name IS NULL THEN
        NEW.display_name = TRIM(CONCAT(NEW.first_name, ' ', NEW.last_name));
        IF NEW.display_name = '' THEN
            NEW.display_name = SPLIT_PART(user_email, '@', 1);
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically handle new user profile creation
CREATE TRIGGER on_auth_user_created
    BEFORE INSERT ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION handle_new_user();

-- Function to generate public access token for meetings
CREATE OR REPLACE FUNCTION generate_meeting_access_token()
RETURNS TRIGGER AS $$
BEGIN
    -- Generate public access token if meeting is public and token is not set
    IF NEW.is_public = true AND NEW.public_access_token IS NULL THEN
        NEW.public_access_token = encode(gen_random_bytes(32), 'base64url');
    END IF;
    
    -- Clear token if meeting is no longer public
    IF NEW.is_public = false THEN
        NEW.public_access_token = NULL;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically generate access tokens for public meetings
CREATE TRIGGER on_meeting_public_status_change
    BEFORE INSERT OR UPDATE ON meetings
    FOR EACH ROW
    EXECUTE FUNCTION generate_meeting_access_token();

-- Function to automatically complete tasks when marked as completed
CREATE OR REPLACE FUNCTION handle_task_completion()
RETURNS TRIGGER AS $$
BEGIN
    -- Set completed_at timestamp when status changes to completed
    IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
        NEW.completed_at = NOW();
    END IF;
    
    -- Clear completed_at when status changes from completed
    IF NEW.status != 'completed' AND OLD.status = 'completed' THEN
        NEW.completed_at = NULL;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to handle task completion timestamps
CREATE TRIGGER on_task_status_change
    BEFORE UPDATE ON tasks
    FOR EACH ROW
    EXECUTE FUNCTION handle_task_completion();

-- Function to clean up expired invitations
CREATE OR REPLACE FUNCTION cleanup_expired_invitations()
RETURNS VOID AS $$
BEGIN
    UPDATE invitations 
    SET status = 'expired'
    WHERE status = 'pending' 
    AND expires_at < NOW();
END;
$$ LANGUAGE plpgsql;

-- Create a sample organization for development/testing (optional)
-- This can be removed in production
DO $$
DECLARE
    sample_org_id UUID;
BEGIN
    -- Only create if no organizations exist
    IF NOT EXISTS (SELECT 1 FROM organizations LIMIT 1) THEN
        INSERT INTO organizations (name, slug, description, subscription_tier)
        VALUES (
            'Sample Organization',
            'sample-org',
            'A sample organization for development and testing',
            'pro'
        )
        RETURNING id INTO sample_org_id;
        
        -- The trigger will automatically create default roles
    END IF;
END $$;