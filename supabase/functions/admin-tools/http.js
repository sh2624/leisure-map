import { handleAdminAction, isAdminPasswordValid } from "./handler.js";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-admin-password",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
export function createAdminRequestHandler({ getPassword, createDatabase }) {
  return async request => {
    const respond = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    if (request.method !== "POST") return respond({ error: "Method not allowed" }, 405);
    if (!await isAdminPasswordValid(request.headers.get("x-admin-password"), getPassword())) return respond({ error: "Unauthorized" }, 401);
    try {
      let body;
      try { body = await request.json(); } catch { return respond({ error: "JSON 형식을 확인해주세요." }, 400); }
      const result = await handleAdminAction(createDatabase(), body);
      return respond(result.body, result.status);
    } catch { return respond({ error: "요청을 처리하지 못했습니다." }, 500); }
  };
}
