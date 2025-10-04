-- Enable Row Level Security on all tables
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE meeting_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

-- Helper function to get current user's organization_id
CREATE OR REPLACE FUNCTION get_user_organization_id()
RETURNS UUID AS $$
BEGIN
    RETURN (
        SELECT organization_id 
        FROM profiles 
        WHERE id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to check if user is organization admin
CREATE OR REPLACE FUNCTION is_organization_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 
        FROM profiles p
        JOIN roles r ON p.role_id = r.id
        WHERE p.id = auth.uid()
        AND r.name = 'Admin'
        AND r.is_system_role = true
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Organizations policies
CREATE POLICY "Users can view their organization" ON organizations
    FOR SELECT USING (
        id = get_user_organization_id()
    );

CREATE POLICY "Organization admins can update their organization" ON organizations
    FOR UPDATE USING (
        id = get_user_organization_id() AND is_organization_admin()
    );

CREATE POLICY "Anyone can create organizations" ON organizations
    FOR INSERT WITH CHECK (true);

-- Departments policies
CREATE POLICY "Users can view departments in their organization" ON departments
    FOR SELECT USING (
        organization_id = get_user_organization_id()
    );

CREATE POLICY "Organization admins can manage departments" ON departments
    FOR ALL USING (
        organization_id = get_user_organization_id() AND is_organization_admin()
    );

-- Roles policies
CREATE POLICY "Users can view roles in their organization" ON roles
    FOR SELECT USING (
        organization_id = get_user_organization_id()
    );

CREATE POLICY "Organization admins can manage roles" ON roles
    FOR ALL USING (
        organization_id = get_user_organization_id() AND is_organization_admin()
    );

-- Profiles policies
CREATE POLICY "Users can view their own profile" ON profiles
    FOR SELECT USING (
        id = auth.uid()
    );

CREATE POLICY "Users can view profiles in their organization" ON profiles
    FOR SELECT USING (
        organization_id = get_user_organization_id()
    );

CREATE POLICY "Users can update their own profile" ON profiles
    FOR UPDATE USING (
        id = auth.uid()
    );

CREATE POLICY "Organization admins can update profiles in their organization" ON profiles
    FOR UPDATE USING (
        organization_id = get_user_organization_id() AND is_organization_admin()
    );

CREATE POLICY "Anyone can create their profile" ON profiles
    FOR INSERT WITH CHECK (
        id = auth.uid()
    );

-- Meetings policies
CREATE POLICY "Users can view meetings in their organization" ON meetings
    FOR SELECT USING (
        organization_id = get_user_organization_id()
        OR (is_public = true AND public_access_token IS NOT NULL)
    );

CREATE POLICY "Users can create meetings in their organization" ON meetings
    FOR INSERT WITH CHECK (
        organization_id = get_user_organization_id()
        AND created_by = auth.uid()
    );

CREATE POLICY "Meeting creators and admins can update meetings" ON meetings
    FOR UPDATE USING (
        (organization_id = get_user_organization_id() AND created_by = auth.uid())
        OR (organization_id = get_user_organization_id() AND is_organization_admin())
    );

CREATE POLICY "Meeting creators and admins can delete meetings" ON meetings
    FOR DELETE USING (
        (organization_id = get_user_organization_id() AND created_by = auth.uid())
        OR (organization_id = get_user_organization_id() AND is_organization_admin())
    );

-- Meeting participants policies
CREATE POLICY "Users can view participants of meetings in their organization" ON meeting_participants
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM meetings m 
            WHERE m.id = meeting_id 
            AND (m.organization_id = get_user_organization_id() OR (m.is_public = true AND m.public_access_token IS NOT NULL))
        )
    );

CREATE POLICY "Users can add participants to meetings they can access" ON meeting_participants
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM meetings m 
            WHERE m.id = meeting_id 
            AND m.organization_id = get_user_organization_id()
        )
    );

CREATE POLICY "Meeting creators and admins can manage participants" ON meeting_participants
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM meetings m 
            WHERE m.id = meeting_id 
            AND m.organization_id = get_user_organization_id()
            AND (m.created_by = auth.uid() OR is_organization_admin())
        )
    );

-- Invitations policies
CREATE POLICY "Organization admins can view invitations" ON invitations
    FOR SELECT USING (
        organization_id = get_user_organization_id() AND is_organization_admin()
    );

CREATE POLICY "Organization admins can manage invitations" ON invitations
    FOR ALL USING (
        organization_id = get_user_organization_id() AND is_organization_admin()
    );

CREATE POLICY "Anyone can view invitations by token" ON invitations
    FOR SELECT USING (true);

-- Tasks policies
CREATE POLICY "Users can view tasks in their organization" ON tasks
    FOR SELECT USING (
        organization_id = get_user_organization_id()
    );

CREATE POLICY "Users can create tasks in their organization" ON tasks
    FOR INSERT WITH CHECK (
        organization_id = get_user_organization_id()
        AND created_by = auth.uid()
    );

CREATE POLICY "Task creators, assignees and admins can update tasks" ON tasks
    FOR UPDATE USING (
        organization_id = get_user_organization_id()
        AND (
            created_by = auth.uid() 
            OR assigned_to = auth.uid() 
            OR is_organization_admin()
        )
    );

CREATE POLICY "Task creators and admins can delete tasks" ON tasks
    FOR DELETE USING (
        organization_id = get_user_organization_id()
        AND (
            created_by = auth.uid() 
            OR is_organization_admin()
        )
    );