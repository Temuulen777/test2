import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "./env";

// Server-only Supabase client with the service role (passes RLS). One per request: Workers share no state.
export const db = () =>
  createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
