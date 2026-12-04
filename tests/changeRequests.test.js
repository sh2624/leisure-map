import test from "node:test";
import assert from "node:assert/strict";
import { submitChangeRequest, validateRequest } from "../src/lib/changeRequests.js";
import { handleAdminAction } from "../supabase/functions/admin-tools/handler.js";
test("공백/길이 검증과 올바른 장소 ID로 수정 요청 접수", async () => {
  assert.ok(validateRequest("   "));
  assert.ok(validateRequest("가".repeat(2001)));
  let inserted;
  const db = { from: table => { assert.equal(table, "place_change_requests"); return { insert: async value => { inserted = value; return { error: null }; } }; } };
  await submitChangeRequest(db, 42, "  영업시간 변경\n18시까지  ");
  assert.deepEqual(inserted, { place_id: 42, content: "영업시간 변경\n18시까지" });
  await assert.rejects(submitChangeRequest({ from: () => ({ insert: async () => ({ error: Error() }) }) }, 42, "변경"), /접수에 실패/);
});
test("관리자 요청 목록의 페이지와 미처리 건수를 조회한다", async () => {
  let range;
  const db = { from: () => ({ select: () => ({ order() { return this; }, range: async (a,b) => { range=[a,b]; return { data: [{id:"one"}], count: 51, error: null }; }, eq: async () => ({count: 3,error:null}) }) }) };
  const response = await handleAdminAction(db, { action: "list-change-requests", page: 1 });
  assert.deepEqual(range, [50,99]);
  assert.deepEqual(response.body, { requests: [{id:"one"}], total:51, openCount:3 });
  assert.equal((await handleAdminAction(null, { action:"list-change-requests", page:-1 })).status,400);
});
test("처리 완료는 요청 상태만 변경하고 이미 처리된 요청은 실패로 전달한다", async () => {
  let updated;
  const makeDb = error => ({ from: table => { assert.equal(table, "place_change_requests"); return { update: value => { updated=value; return { eq() {return this;}, select:()=>({single:async()=>({error})}) }; } }; } });
  const body={ action:"resolve-change-request",id:"12345678-1234-1234-1234-123456789abc" };
  assert.equal((await handleAdminAction(makeDb(null),body)).status,200);
  assert.equal(updated.status,"resolved");
  assert.ok(updated.resolved_at);
  assert.equal((await handleAdminAction(makeDb(Error()),body)).status,409);
  assert.equal((await handleAdminAction(null,{...body,id:"wrong"})).status,400);
});
