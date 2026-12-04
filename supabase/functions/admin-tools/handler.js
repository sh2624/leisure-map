export async function handleAdminAction(db, body) {
  if (body.action === "save-announcement") {
    if (typeof body.content !== "string" || !body.content.trim() || body.content.length > 5000) return { status: 400, body: { error: "공지 내용을 확인해주세요." } };
    const { error } = await db.from("announcements").update({ content: body.content, updated_at: new Date().toISOString() }).eq("id", 1).select("id").single();
    if (error) return { status: 500, body: { error: "공지 저장 실패" } };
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
