import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_ANNOUNCEMENT, hideNoticeToday, isNoticeHidden } from "../src/lib/announcement.js";
import { handleAdminAction, isAdminPasswordValid } from "../supabase/functions/admin-tools/handler.js";
test("요청된 공지 문구와 줄바꿈을 보존한다", () => {
  assert.equal(DEFAULT_ANNOUNCEMENT, "'누누맵: 누구나 누리는 모두의 여가맵'은 느린학습자를 위한 여가활동 지도입니다.\n개인이 추천한 장소이니 정확한 정보는 재차 확인해주시기 바랍니다.\n위 내용의 책임소재가 없음을 알립니다.");
});
test("오늘 숨김은 새로고침에도 유지되고 다음 날 해제된다", () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
  const today = new Date(2026, 11, 4, 23, 59);
  assert.equal(isNoticeHidden(storage, today), false);
  hideNoticeToday(storage, today);
  assert.equal(isNoticeHidden(storage, today), true);
  assert.equal(isNoticeHidden(storage, new Date(2026, 11, 5, 0, 0)), false);
});
test("저장소 접근이 차단돼도 팝업 로직이 중단되지 않는다", () => {
  const storage = { getItem() { throw Error(); }, setItem() { throw Error(); } };
  assert.equal(isNoticeHidden(storage), false);
  assert.doesNotThrow(() => hideNoticeToday(storage));
  assert.equal(isNoticeHidden(null), false);
});
test("관리자 비밀번호가 없거나 틀리면 거부한다", async () => {
  assert.equal(await isAdminPasswordValid("secret", "secret"), true);
  assert.equal(await isAdminPasswordValid("wrong", "secret"), false);
  assert.equal(await isAdminPasswordValid("", "secret"), false);
  assert.equal(await isAdminPasswordValid("secret", undefined), false);
});
test("공지 저장은 줄바꿈을 유지하고 DB 실패를 전달한다", async () => {
  let saved;
  const mock = error => ({ from: () => ({ update: value => { saved = value; return { eq: () => ({ select: () => ({ single: async () => ({ error }) }) }) }; } }) });
  assert.equal((await handleAdminAction(mock(null), { action: "save-announcement", content: "안내\n둘째 줄" })).status, 200);
  assert.equal(saved.content, "안내\n둘째 줄");
  assert.equal((await handleAdminAction(mock(Error()), { action: "save-announcement", content: "안내" })).status, 500);
  assert.equal((await handleAdminAction(null, { action: "save-announcement", content: "   " })).status, 400);
});
