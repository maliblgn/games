import { createClient } from '@supabase/supabase-js'

// The anon key is public by design; row level security guards the data.
export const supabase = createClient(
  'https://wisjoyribpyzzbbvjjxg.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Indpc2pveXJpYnB5enpiYnZqanhnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc0OTQwNTUsImV4cCI6MjExMzA3MDA1NX0.L4-CyBx_zn2291uLo6O2YzRJ2ujWeAu9wjMLMzMAlqo',
)
