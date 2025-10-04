-- Create notifications table
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'error')),
    category TEXT NOT NULL DEFAULT 'general' CHECK (category IN ('general', 'meeting', 'task', 'chat', 'system', 'announcement')),
    read BOOLEAN NOT NULL DEFAULT false,
    action_url TEXT,
    action_text TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create notification_settings table
CREATE TABLE notification_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
    email_notifications BOOLEAN NOT NULL DEFAULT true,
    push_notifications BOOLEAN NOT NULL DEFAULT true,
    meeting_reminders BOOLEAN NOT NULL DEFAULT true,
    task_updates BOOLEAN NOT NULL DEFAULT true,
    chat_messages BOOLEAN NOT NULL DEFAULT true,
    weekly_digest BOOLEAN NOT NULL DEFAULT true,
    marketing_emails BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create notification_templates table for system notifications
CREATE TABLE notification_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    title_template TEXT NOT NULL,
    message_template TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'error')),
    category TEXT NOT NULL DEFAULT 'general' CHECK (category IN ('general', 'meeting', 'task', 'chat', 'system', 'announcement')),
    action_url_template TEXT,
    action_text TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_organization_id ON notifications(organization_id);
CREATE INDEX idx_notifications_read ON notifications(read);
CREATE INDEX idx_notifications_category ON notifications(category);
CREATE INDEX idx_notifications_created_at ON notifications(created_at);
CREATE INDEX idx_notification_settings_user_id ON notification_settings(user_id);
CREATE INDEX idx_notification_templates_name ON notification_templates(name);

-- Create triggers for updated_at
CREATE TRIGGER update_notifications_updated_at BEFORE UPDATE ON notifications FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_notification_settings_updated_at BEFORE UPDATE ON notification_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_notification_templates_updated_at BEFORE UPDATE ON notification_templates FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default notification templates
INSERT INTO notification_templates (name, title_template, message_template, type, category, action_url_template, action_text) VALUES
('task_assigned', 'Task Assigned', 'You have been assigned a new task: {{task_title}}', 'info', 'task', '/tasks/{{task_id}}', 'View Task'),
('task_completed', 'Task Completed', 'Task "{{task_title}}" has been completed', 'success', 'task', '/tasks/{{task_id}}', 'View Task'),
('task_due_soon', 'Task Due Soon', 'Task "{{task_title}}" is due in {{time_remaining}}', 'warning', 'task', '/tasks/{{task_id}}', 'View Task'),
('task_overdue', 'Task Overdue', 'Task "{{task_title}}" is overdue', 'error', 'task', '/tasks/{{task_id}}', 'View Task'),
('meeting_reminder', 'Meeting Reminder', 'You have a meeting "{{meeting_title}}" starting in {{time_remaining}}', 'info', 'meeting', '/meetings/{{meeting_id}}', 'Join Meeting'),
('meeting_started', 'Meeting Started', 'Meeting "{{meeting_title}}" has started', 'info', 'meeting', '/meetings/{{meeting_id}}', 'Join Meeting'),
('meeting_ended', 'Meeting Ended', 'Meeting "{{meeting_title}}" has ended', 'info', 'meeting', '/meetings/{{meeting_id}}', 'View Recording'),
('chat_mention', 'You were mentioned', 'You were mentioned in {{chat_name}} by {{sender_name}}', 'info', 'chat', '/chat/{{chat_id}}', 'View Message'),
('chat_direct_message', 'New Direct Message', 'You have a new message from {{sender_name}}', 'info', 'chat', '/chat/{{chat_id}}', 'View Message'),
('organization_announcement', 'Organization Announcement', '{{announcement_title}}', 'info', 'announcement', null, null),
('user_invited', 'Welcome to the Organization', 'You have been invited to join {{organization_name}}', 'success', 'system', '/dashboard', 'Get Started'),
('role_changed', 'Role Updated', 'Your role has been updated to {{new_role}}', 'info', 'system', '/settings', 'View Settings');

-- Create function to automatically create notification settings for new users
CREATE OR REPLACE FUNCTION create_default_notification_settings()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO notification_settings (user_id)
    VALUES (NEW.id);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically create notification settings for new users
CREATE TRIGGER create_notification_settings_for_new_user
    AFTER INSERT ON profiles
    FOR EACH ROW
    EXECUTE FUNCTION create_default_notification_settings();

-- Create function to send notification using template
CREATE OR REPLACE FUNCTION send_notification_from_template(
    p_template_name TEXT,
    p_user_id UUID,
    p_organization_id UUID,
    p_variables JSONB DEFAULT '{}'
)
RETURNS UUID AS $$
DECLARE
    template_record notification_templates%ROWTYPE;
    notification_id UUID;
    final_title TEXT;
    final_message TEXT;
    final_action_url TEXT;
BEGIN
    -- Get the template
    SELECT * INTO template_record
    FROM notification_templates
    WHERE name = p_template_name AND is_active = true;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Notification template % not found', p_template_name;
    END IF;
    
    -- Use the templates as-is for now (variable replacement can be added later)
    final_title := template_record.title_template;
    final_message := template_record.message_template;
    final_action_url := template_record.action_url_template;
    
    -- Insert the notification
    INSERT INTO notifications (
        organization_id,
        user_id,
        title,
        message,
        type,
        category,
        action_url,
        action_text,
        metadata
    ) VALUES (
        p_organization_id,
        p_user_id,
        final_title,
        final_message,
        template_record.type,
        template_record.category,
        final_action_url,
        template_record.action_text,
        p_variables
    ) RETURNING id INTO notification_id;
    
    RETURN notification_id;
END;
$$ LANGUAGE plpgsql;