import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase environment variables not set. Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file.')
}

export const supabase = createClient(
  supabaseUrl || 'https://vokkgsynfqkpmcmwipfq.supabase.co',
  supabaseAnonKey || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZva2tnc3luZnFrcG1jbXdpcGZxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ2ODY0NzAsImV4cCI6MjA5MDI2MjQ3MH0.JJmayQjbpncbZaENJXZax2BF8fpdWDo5Wf3za-tZJEo'
)
