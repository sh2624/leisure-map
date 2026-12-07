import { supabase } from "./supabaseClient";
export async function adminAction(password, action, payload = {}) {
  const { data, error } = await supabase.functions.invoke("admin-tools", {
    body: { action, ...payload }, headers: { "x-admin-password": password },
  });
  if (error) {
    let detail;
    try { detail = await error.context?.json(); } catch { /* Use a safe fallback. */ }
    if (error.context?.status === 401) throw new Error("비밀번호가 올바르지 않거나 서버에 관리자 비밀번호가 설정되지 않았습니다.");
    throw new Error(detail?.error || "관리자 요청에 실패했습니다. 서버 연결 상태를 확인해주세요.");
  }
  if (data?.error) throw new Error(data.error);
  if (!data) throw new Error("서버 응답이 올바르지 않습니다.");
  return data;
}
