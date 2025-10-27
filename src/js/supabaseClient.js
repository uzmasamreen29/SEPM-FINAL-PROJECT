
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://rvvnmpubirspgcgdwiph.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ2dm5tcHViaXJzcGdjZ2R3aXBoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjEzOTY3ODMsImV4cCI6MjA3Njk3Mjc4M30.rRRRgc-LxCuBuH0cqpQ0UgbdpPPS0Ctf_linPwN9Heo";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
