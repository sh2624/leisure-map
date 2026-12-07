import { validatePlace } from "./validation.js";

export async function handleAdminAction(db, body) {
  if (!body || typeof body !== "object") return { status: 400, body: { error: "잘못된 요청입니다." } };
  if (body.action === "check-admin") return { status: 200, body: { ok: true } };
  if (body.action === "list-places") {
    const { data, error } = await db.from("place").select("*").order("created_at", { ascending: false });
    if (error) return { status: 500, body: { error: "장소 목록을 불러오지 못했습니다." } };
    return { status: 200, body: { places: data } };
  }
  if (["save-place", "cancel-place", "delete-place"].includes(body.action)) {
    if (!["string", "number"].includes(typeof body.id) || !String(body.id).trim()) return { status: 400, body: { error: "장소 ID를 확인해주세요." } };
    let updates;
    if (body.action === "save-place") {
      try { updates = { ...validatePlace(body.place), is_approved: true }; }
      catch (error) { return { status: 400, body: { error: error.message } }; }
    } else updates = { is_approved: false };
    const query = body.action === "delete-place" ? db.from("place").delete() : db.from("place").update(updates);
    const { data, error } = await query.eq("id", body.id).select("*").single();
    if (error) return { status: 409, body: { error: "장소를 변경하지 못했습니다. 새로고침 후 다시 시도해주세요." } };
    return { status: 200, body: { place: data } };
  }
  if (body.action === "save-announcement") {
    if (typeof body.content !== "string" || !body.content.trim() || body.content.length > 5000) return { status: 400, body: { error: "공지 내용을 확인해주세요." } };
    const { error } = await db.from("announcements").update({ content: body.content, updated_at: new Date().toISOString() }).eq("id", 1).select("id").single();
    if (error) return { status: 500, body: { error: "공지 저장 실패" } };
    return { status: 200, body: { ok: true } };
  }
  if (body.action === "list-change-requests") {
    const page = body.page ?? 0;
    if (!Number.isInteger(page) || page < 0 || page > 100000) return { status: 400, body: { error: "잘못된 페이지입니다." } };
    const [{ data, error, count }, openResult] = await Promise.all([
      db.from("place_change_requests").select("*", { count: "exact" }).order("created_at", { ascending: false }).order("id").range(page * 50, page * 50 + 49),
      db.from("place_change_requests").select("id", { count: "exact", head: true }).eq("status", "open"),
    ]);
    if (error || openResult.error) return { status: 500, body: { error: "요청 조회 실패" } };
    return { status: 200, body: { requests: data, total: count, openCount: openResult.count } };
  }
  if (body.action === "resolve-change-request") {
    if (typeof body.id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.id)) return { status: 400, body: { error: "잘못된 요청입니다." } };
    const { error } = await db.from("place_change_requests").update({ status: "resolved", resolved_at: new Date().toISOString() }).eq("id", body.id).eq("status", "open").select("id").single();
    if (error) return { status: 409, body: { error: "처리할 수 없는 요청입니다. 새로고침해주세요." } };
    return { status: 200, body: { ok: true } };
  }
  return { status: 400, body: { error: "지원하지 않는 요청입니다." } };
}
export async function isAdminPasswordValid(received, expected) {
  if (!expected || !received) return false;
  const encoder = new TextEncoder();
  const [a, b] = await Promise.all([received, expected].map((value) => crypto.subtle.digest("SHA-256", encoder.encode(value))));
  const left = new Uint8Array(a), right = new Uint8Array(b);
  let difference = 0;
  for (let i = 0; i < left.length; i++) difference |= left[i] ^ right[i];
  return difference === 0;
}
