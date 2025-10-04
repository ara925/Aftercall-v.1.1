-- Chat system migration
-- Create chat rooms table
CREATE TABLE chat_rooms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name TEXT,
    description TEXT,
    type TEXT NOT NULL DEFAULT 'group' CHECK (type IN ('direct', 'group', 'meeting', 'department')),
    meeting_id UUID REFERENCES meetings(id) ON DELETE CASCADE,
    department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    is_private BOOLEAN NOT NULL DEFAULT false,
    metadata JSONB DEFAULT '{}',
    created_by UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create chat room participants table
CREATE TABLE chat_room_participants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_id UUID NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'moderator', 'member')),
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_read_at TIMESTAMPTZ,
    is_muted BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(room_id, user_id)
);

-- Create chat messages table
CREATE TABLE chat_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_id UUID NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    message_type TEXT NOT NULL DEFAULT 'text' CHECK (message_type IN ('text', 'file', 'image', 'system', 'meeting_link')),
    reply_to_id UUID REFERENCES chat_messages(id) ON DELETE SET NULL,
    file_url TEXT,
    file_name TEXT,
    file_size BIGINT,
    metadata JSONB DEFAULT '{}',
    is_edited BOOLEAN NOT NULL DEFAULT false,
    edited_at TIMESTAMPTZ,
    is_deleted BOOLEAN NOT NULL DEFAULT false,
    deleted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create message reactions table
CREATE TABLE message_reactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    message_id UUID NOT NULL REFERENCES chat_messages(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    emoji TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(message_id, user_id, emoji)
);

-- Create message mentions table
CREATE TABLE message_mentions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    message_id UUID NOT NULL REFERENCES chat_messages(id) ON DELETE CASCADE,
    mentioned_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(message_id, mentioned_user_id)
);

-- Create indexes for better performance
CREATE INDEX idx_chat_rooms_organization_id ON chat_rooms(organization_id);
CREATE INDEX idx_chat_rooms_type ON chat_rooms(type);
CREATE INDEX idx_chat_rooms_meeting_id ON chat_rooms(meeting_id);
CREATE INDEX idx_chat_rooms_department_id ON chat_rooms(department_id);
CREATE INDEX idx_chat_rooms_created_by ON chat_rooms(created_by);

CREATE INDEX idx_chat_room_participants_room_id ON chat_room_participants(room_id);
CREATE INDEX idx_chat_room_participants_user_id ON chat_room_participants(user_id);
CREATE INDEX idx_chat_room_participants_joined_at ON chat_room_participants(joined_at);

CREATE INDEX idx_chat_messages_room_id ON chat_messages(room_id);
CREATE INDEX idx_chat_messages_sender_id ON chat_messages(sender_id);
CREATE INDEX idx_chat_messages_created_at ON chat_messages(created_at);
CREATE INDEX idx_chat_messages_reply_to_id ON chat_messages(reply_to_id);
CREATE INDEX idx_chat_messages_is_deleted ON chat_messages(is_deleted);

CREATE INDEX idx_message_reactions_message_id ON message_reactions(message_id);
CREATE INDEX idx_message_reactions_user_id ON message_reactions(user_id);

CREATE INDEX idx_message_mentions_message_id ON message_mentions(message_id);
CREATE INDEX idx_message_mentions_mentioned_user_id ON message_mentions(mentioned_user_id);

-- Create triggers for updated_at
CREATE TRIGGER update_chat_rooms_updated_at BEFORE UPDATE ON chat_rooms FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_chat_messages_updated_at BEFORE UPDATE ON chat_messages FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create RLS policies
ALTER TABLE chat_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_room_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_mentions ENABLE ROW LEVEL SECURITY;

-- Chat rooms policies
CREATE POLICY "Users can view chat rooms they participate in" ON chat_rooms
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM chat_room_participants 
            WHERE room_id = chat_rooms.id 
            AND user_id = auth.uid()
        )
        OR NOT is_private
    );

CREATE POLICY "Users can create chat rooms in their organization" ON chat_rooms
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE id = auth.uid() 
            AND organization_id = chat_rooms.organization_id
        )
    );

CREATE POLICY "Room admins can update chat rooms" ON chat_rooms
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM chat_room_participants 
            WHERE room_id = chat_rooms.id 
            AND user_id = auth.uid() 
            AND role IN ('admin', 'moderator')
        )
        OR created_by = auth.uid()
    );

-- Chat room participants policies
CREATE POLICY "Users can view participants of rooms they're in" ON chat_room_participants
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM chat_room_participants crp 
            WHERE crp.room_id = chat_room_participants.room_id 
            AND crp.user_id = auth.uid()
        )
    );

CREATE POLICY "Room admins can manage participants" ON chat_room_participants
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM chat_room_participants 
            WHERE room_id = chat_room_participants.room_id 
            AND user_id = auth.uid() 
            AND role IN ('admin', 'moderator')
        )
        OR user_id = auth.uid()
    );

-- Chat messages policies
CREATE POLICY "Users can view messages in rooms they participate in" ON chat_messages
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM chat_room_participants 
            WHERE room_id = chat_messages.room_id 
            AND user_id = auth.uid()
        )
    );

CREATE POLICY "Users can send messages to rooms they participate in" ON chat_messages
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM chat_room_participants 
            WHERE room_id = chat_messages.room_id 
            AND user_id = auth.uid()
        )
        AND sender_id = auth.uid()
    );

CREATE POLICY "Users can update their own messages" ON chat_messages
    FOR UPDATE USING (sender_id = auth.uid());

CREATE POLICY "Users can delete their own messages" ON chat_messages
    FOR DELETE USING (sender_id = auth.uid());

-- Message reactions policies
CREATE POLICY "Users can view reactions in accessible rooms" ON message_reactions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM chat_messages cm
            JOIN chat_room_participants crp ON cm.room_id = crp.room_id
            WHERE cm.id = message_reactions.message_id
            AND crp.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can manage their own reactions" ON message_reactions
    FOR ALL USING (user_id = auth.uid());

-- Message mentions policies
CREATE POLICY "Users can view mentions in accessible rooms" ON message_mentions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM chat_messages cm
            JOIN chat_room_participants crp ON cm.room_id = crp.room_id
            WHERE cm.id = message_mentions.message_id
            AND crp.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can create mentions in accessible rooms" ON message_mentions
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM chat_messages cm
            JOIN chat_room_participants crp ON cm.room_id = crp.room_id
            WHERE cm.id = message_mentions.message_id
            AND crp.user_id = auth.uid()
        )
    );

-- Create function to automatically create direct message rooms
CREATE OR REPLACE FUNCTION create_direct_message_room(
    p_organization_id UUID,
    p_user1_id UUID,
    p_user2_id UUID
)
RETURNS UUID AS $$
DECLARE
    v_room_id UUID;
BEGIN
    -- Check if direct message room already exists
    SELECT cr.id INTO v_room_id
    FROM chat_rooms cr
    WHERE cr.type = 'direct'
    AND cr.organization_id = p_organization_id
    AND EXISTS (
        SELECT 1 FROM chat_room_participants crp1
        WHERE crp1.room_id = cr.id AND crp1.user_id = p_user1_id
    )
    AND EXISTS (
        SELECT 1 FROM chat_room_participants crp2
        WHERE crp2.room_id = cr.id AND crp2.user_id = p_user2_id
    )
    AND (
        SELECT COUNT(*) FROM chat_room_participants crp
        WHERE crp.room_id = cr.id
    ) = 2;

    -- If room doesn't exist, create it
    IF v_room_id IS NULL THEN
        INSERT INTO chat_rooms (organization_id, type, is_private, created_by)
        VALUES (p_organization_id, 'direct', true, p_user1_id)
        RETURNING id INTO v_room_id;

        -- Add both users as participants
        INSERT INTO chat_room_participants (room_id, user_id, role)
        VALUES 
            (v_room_id, p_user1_id, 'member'),
            (v_room_id, p_user2_id, 'member');
    END IF;

    RETURN v_room_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to automatically create meeting chat rooms
CREATE OR REPLACE FUNCTION create_meeting_chat_room(p_meeting_id UUID)
RETURNS UUID AS $$
DECLARE
    v_room_id UUID;
    v_organization_id UUID;
    v_created_by UUID;
    v_meeting_title TEXT;
BEGIN
    -- Get meeting details
    SELECT organization_id, created_by, title
    INTO v_organization_id, v_created_by, v_meeting_title
    FROM meetings
    WHERE id = p_meeting_id;

    -- Create meeting chat room
    INSERT INTO chat_rooms (organization_id, name, type, meeting_id, is_private, created_by)
    VALUES (v_organization_id, v_meeting_title || ' Chat', 'meeting', p_meeting_id, false, v_created_by)
    RETURNING id INTO v_room_id;

    -- Add all meeting participants to the chat room
    INSERT INTO chat_room_participants (room_id, user_id, role)
    SELECT v_room_id, mp.user_id, 'member'
    FROM meeting_participants mp
    WHERE mp.meeting_id = p_meeting_id
    AND mp.user_id IS NOT NULL;

    RETURN v_room_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to automatically create meeting chat rooms
CREATE OR REPLACE FUNCTION trigger_create_meeting_chat_room()
RETURNS TRIGGER AS $$
BEGIN
    -- Only create chat room for internal and external meetings
    IF NEW.meeting_type IN ('internal', 'external') THEN
        PERFORM create_meeting_chat_room(NEW.id);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER create_meeting_chat_room_trigger
    AFTER INSERT ON meetings
    FOR EACH ROW
    EXECUTE FUNCTION trigger_create_meeting_chat_room();