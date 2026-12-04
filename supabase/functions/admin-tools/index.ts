import { createClient } from "npm:@supabase/supabase-js@2";
import { handleAdminAction, isAdminPasswordValid } from "./handler.js";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-admin-password",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
Deno.serve(async (request) => {
  const respond = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
  if (request.method === "OPTIONS") return new Response(null, { headers: cors });
  if (request.method !== "POST") return respond({ error: "Method not allowed" }, 405);
  if (!await isAdminPasswordValid(request.headers.get("x-admin-password"), Deno.env.get("ADMIN_PASSWORD"))) return respond({ error: "Unauthorized" }, 401);
  try {
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const result = await handleAdminAction(db, await request.json());
    return respond(result.body, result.status);
  } catch { return respond({ error: "요청을 처리하지 못했습니다." }, 500); }
});
