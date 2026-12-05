import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// null when keys aren't set -> app keeps working in local-only mode
export const supabase = url && key ? createClient(url, key) : null;
