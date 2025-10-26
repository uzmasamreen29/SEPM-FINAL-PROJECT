
const SUPABASE_URL = 'https://rvvnmpubirspgcgdwiph.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ2dm5tcHViaXJzcGdjZ2R3aXBoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjEzOTY3ODMsImV4cCI6MjA3Njk3Mjc4M30.rRRRgc-LxCuBuH0cqpQ0UgbdpPPS0Ctf_linPwN9Heo';

// Wait for the supabase library to load
function setupSupabase(url = SUPABASE_URL, key = SUPABASE_ANON_KEY){
  if(typeof supabase === 'undefined'){
    console.warn('Supabase library not found. Add the supabase-js CDN before this file.');
    return null;
  }
  try{
    window.supabaseClient = supabase.createClient(url, key);
    console.log('Supabase client initialized');
    return window.supabaseClient;
  } catch(e){
    console.error('Failed to initialize Supabase client', e);
    return null;
  }
}


window.setupSupabase = setupSupabase;

