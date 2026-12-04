import { supabase } from "./supabaseClient";
export async function adminAction(password, action, payload = {}) {
  const { data, error } = await supabase.functions.invoke("admin-tools", {
    body: { action, ...payload }, headers: { "x-admin-password": password },
  });
  if (error || data?.error) throw new Error("관리자 요청에 실패했습니다. 비밀번호와 서버 연결 상태를 확인해주세요.");
  return data;
}
