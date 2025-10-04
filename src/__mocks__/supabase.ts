import { createClient } from '@supabase/supabase-js'

// Mock environment variables for tests
const supabaseUrl = 'https://test.supabase.co'
const supabaseAnonKey = 'test-anon-key'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export const handleSupabaseError = jest.fn().mockReturnValue({
  success: false,
  error: 'Test error'
})