export function validatePlace(input) {
  if (!input || typeof input !== "object") throw new Error("장소 정보를 확인해주세요.");
  const result = {};
  for (const [key, label, max] of [["title", "장소명", 200], ["description", "소개", 500], ["extra_info", "부가 정보", 5000], ["author", "작성자", 100]]) {
    if (typeof input[key] !== "string" || !input[key].trim() || input[key].trim().length > max) throw new Error(label + " 항목은 공백 없이 " + max + "자 이내로 입력해주세요.");
    result[key] = input[key].trim();
  }
  if (!["운동", "카페", "문화", "맛집", "기타"].includes(input.category)) throw new Error("카테고리를 확인해주세요.");
  result.category = input.category;
  for (const [key, max] of [["lat", 90], ["lng", 180]]) {
    if (input[key] === null || input[key] === undefined || String(input[key]).trim() === "" || !Number.isFinite(Number(input[key])) || Math.abs(Number(input[key])) > max) throw new Error("지도에서 유효한 위치를 선택해주세요.");
    result[key] = Number(input[key]);
  }
  return result;
}
