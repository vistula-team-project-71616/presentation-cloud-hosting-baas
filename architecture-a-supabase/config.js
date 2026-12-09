// Configuration of architecture A.
//
// Both values are PUBLIC. Everything a static site sends to the browser can be
// read by anyone, so this file may be committed. The publishable key only says
// "this request comes from our application"; what a user may read or change is
// decided by Row Level Security in the database (see supabase/schema.sql).
//
// The SECRET key (service role) of the project must never appear here or
// anywhere else in frontend code: it bypasses Row Level Security.
//
// Where to find the values: Supabase dashboard → Project Settings → API Keys / Data API.
export const SUPABASE_URL = "https://zunvmcqkrjjbuwpwpqzn.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_LUF2Lw5gNxSjsae5lRT-ow_jS8D-kxX";
