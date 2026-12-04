export const DEFAULT_ANNOUNCEMENT = "'누누맵: 누구나 누리는 모두의 여가맵'은 느린학습자를 위한 여가활동 지도입니다.\n개인이 추천한 장소이니 정확한 정보는 재차 확인해주시기 바랍니다.\n위 내용의 책임소재가 없음을 알립니다.";
export const NOTICE_STORAGE_KEY = "nunumap-notice-hidden-date";
export function localDateKey(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}
export function browserStorage() {
  try { return window.localStorage; } catch { return null; }
}
export function isNoticeHidden(storage, date = new Date()) {
  try { return storage.getItem(NOTICE_STORAGE_KEY) === localDateKey(date); } catch { return false; }
}
export function hideNoticeToday(storage, date = new Date()) {
  try { storage.setItem(NOTICE_STORAGE_KEY, localDateKey(date)); } catch { /* Closing still works without storage. */ }
}
