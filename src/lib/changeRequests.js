export const MAX_REQUEST_LENGTH = 2000;
export function validateRequest(content) {
  if (!content.trim()) return "수정이 필요한 내용을 입력해주세요.";
  if (content.trim().length > MAX_REQUEST_LENGTH) return "수정 요청은 2,000자 이내로 입력해주세요.";
  return "";
}
export async function submitChangeRequest(db, placeId, content) {
  const validation = validateRequest(content);
  if (validation) throw new Error(validation);
  const { error } = await db.from("place_change_requests").insert({ place_id: placeId, content: content.trim() });
  if (error) throw new Error("접수에 실패했습니다. 연결 상태를 확인한 후 다시 시도해주세요.");
}
