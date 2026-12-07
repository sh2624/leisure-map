import { createClient } from "npm:@supabase/supabase-js@2";
import { createAdminRequestHandler } from "./http.js";
Deno.serve(createAdminRequestHandler({
  getPassword: () => Deno.env.get("ADMIN_PASSWORD"),
  createDatabase: () => {
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default;
    if (!key) throw new Error("Missing server key");
    return createClient(Deno.env.get("SUPABASE_URL")!, key);
  },
}));
