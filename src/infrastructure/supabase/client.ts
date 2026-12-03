import { createClient } from '@supabase/supabase-js';
import { Database } from '@/types/database.types';

const configuredUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const configuredAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseUrl = configuredUrl || 'https://placeholder-project.supabase.co';
const supabaseAnonKey = configuredAnonKey || 'placeholder-key';

export const isSupabaseConfigured = Boolean(configuredUrl && configuredAnonKey);
export const supabaseClient = createClient<Database>(supabaseUrl, supabaseAnonKey);
