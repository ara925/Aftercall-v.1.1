-- Task Comments Table
CREATE TABLE task_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  mentions JSONB DEFAULT '[]'::jsonb,
  reply_to UUID REFERENCES task_comments(id) ON DELETE SET NULL,
  is_edited BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Task Mentions Table
CREATE TABLE task_mentions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  comment_id UUID REFERENCES task_comments(id) ON DELETE CASCADE,
  mentioned_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  mentioning_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Task Activity Log Table
CREATE TABLE task_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  action_type VARCHAR(50) NOT NULL, -- 'created', 'updated', 'commented', 'assigned', 'completed', etc.
  action_data JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_task_comments_task_id ON task_comments(task_id);
CREATE INDEX idx_task_comments_user_id ON task_comments(user_id);
CREATE INDEX idx_task_comments_created_at ON task_comments(created_at DESC);
CREATE INDEX idx_task_mentions_task_id ON task_mentions(task_id);
CREATE INDEX idx_task_mentions_mentioned_user ON task_mentions(mentioned_user_id);
CREATE INDEX idx_task_mentions_is_read ON task_mentions(is_read);
CREATE INDEX idx_task_activity_task_id ON task_activity(task_id);
CREATE INDEX idx_task_activity_user_id ON task_activity(user_id);
CREATE INDEX idx_task_activity_created_at ON task_activity(created_at DESC);

-- RLS Policies
ALTER TABLE task_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_mentions ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_activity ENABLE ROW LEVEL SECURITY;

-- Task Comments Policies
CREATE POLICY "Users can view comments for tasks in their organization" ON task_comments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tasks t 
      JOIN profiles p ON p.id = auth.uid()
      WHERE t.id = task_comments.task_id 
      AND t.organization_id = p.organization_id
    )
  );

CREATE POLICY "Users can create comments for tasks in their organization" ON task_comments
  FOR INSERT WITH CHECK (
    user_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM tasks t 
      JOIN profiles p ON p.id = auth.uid()
      WHERE t.id = task_comments.task_id 
      AND t.organization_id = p.organization_id
    )
  );

CREATE POLICY "Users can update their own comments" ON task_comments
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own comments" ON task_comments
  FOR DELETE USING (user_id = auth.uid());

-- Task Mentions Policies
CREATE POLICY "Users can view mentions for tasks in their organization" ON task_mentions
  FOR SELECT USING (
    mentioned_user_id = auth.uid() OR
    mentioning_user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM tasks t 
      JOIN profiles p ON p.id = auth.uid()
      WHERE t.id = task_mentions.task_id 
      AND t.organization_id = p.organization_id
    )
  );

CREATE POLICY "Users can create mentions for tasks in their organization" ON task_mentions
  FOR INSERT WITH CHECK (
    mentioning_user_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM tasks t 
      JOIN profiles p ON p.id = auth.uid()
      WHERE t.id = task_mentions.task_id 
      AND t.organization_id = p.organization_id
    )
  );

CREATE POLICY "Users can update their own mention read status" ON task_mentions
  FOR UPDATE USING (mentioned_user_id = auth.uid());

-- Task Activity Policies
CREATE POLICY "Users can view activity for tasks in their organization" ON task_activity
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tasks t 
      JOIN profiles p ON p.id = auth.uid()
      WHERE t.id = task_activity.task_id 
      AND t.organization_id = p.organization_id
    )
  );

CREATE POLICY "Users can create activity for tasks in their organization" ON task_activity
  FOR INSERT WITH CHECK (
    user_id = auth.uid() AND
    EXISTS (
      SELECT 1 FROM tasks t 
      JOIN profiles p ON p.id = auth.uid()
      WHERE t.id = task_activity.task_id 
      AND t.organization_id = p.organization_id
    )
  );

-- Functions for automatic activity logging
CREATE OR REPLACE FUNCTION log_task_activity()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO task_activity (task_id, user_id, action_type, action_data)
    VALUES (NEW.id, NEW.created_by, 'created', jsonb_build_object('title', NEW.title));
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    -- Log status changes
    IF OLD.status != NEW.status THEN
      INSERT INTO task_activity (task_id, user_id, action_type, action_data)
      VALUES (NEW.id, auth.uid(), 'status_changed', 
        jsonb_build_object('from', OLD.status, 'to', NEW.status));
    END IF;
    
    -- Log assignment changes
    IF OLD.assigned_to != NEW.assigned_to THEN
      INSERT INTO task_activity (task_id, user_id, action_type, action_data)
      VALUES (NEW.id, auth.uid(), 'assignment_changed', 
        jsonb_build_object('from', OLD.assigned_to, 'to', NEW.assigned_to));
    END IF;
    
    -- Log priority changes
    IF OLD.priority != NEW.priority THEN
      INSERT INTO task_activity (task_id, user_id, action_type, action_data)
      VALUES (NEW.id, auth.uid(), 'priority_changed', 
        jsonb_build_object('from', OLD.priority, 'to', NEW.priority));
    END IF;
    
    RETURN NEW;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for automatic activity logging
CREATE TRIGGER task_activity_trigger
  AFTER INSERT OR UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION log_task_activity();

-- Function to update comment timestamps
CREATE OR REPLACE FUNCTION update_comment_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  NEW.is_edited = TRUE;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for comment updates
CREATE TRIGGER update_task_comment_timestamp
  BEFORE UPDATE ON task_comments
  FOR EACH ROW EXECUTE FUNCTION update_comment_timestamp();