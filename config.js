// config.js - Incarcam biblioteca Supabase
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'

// INLOCUIESTE CU DATELE TALE EXACTE!
const supabaseUrl = 'https://vafgarulohytkyllomtr.supabase.co'; // Link-ul tau
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZhZmdhcnVsb2h5dGt5bGxvbXRyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE4ODIwMjIsImV4cCI6MjA4NzQ1ODAyMn0.L5Xtc0cdeEjU22mh4lk4m12JVWAFeiWp3rW7YiBiVtE'; // Cheia anon/public

export const supabase = createClient(supabaseUrl, supabaseKey);