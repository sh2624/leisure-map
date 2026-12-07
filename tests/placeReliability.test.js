import test from "node:test";
import assert from "node:assert/strict";
import { validatePlace } from "../supabase/functions/admin-tools/validation.js";
import { submitPlace } from "../src/lib/places.js";
import { handleAdminAction } from "../supabase/functions/admin-tools/handler.js";
import { createAdminRequestHandler } from "../supabase/functions/admin-tools/http.js";
const place = {title:" 장소 ",category:"맛집",description:" 소개 ",extra_info:" 정보 ",author:" 이름 ",lat:37,lng:126};
test("장소 등록은 대기 상태로 저장하고 SELECT를 요청하지 않는다", async()=>{
  let payload;
  await submitPlace({from:()=>({insert:async value=>{payload=value;return {error:null};}})},place,{lat:37,lng:126});
  assert.equal(payload.is_approved,false); assert.equal(payload.title,"장소");
  await assert.rejects(submitPlace({from:()=>({insert:async()=>({error:Error()})})},place,{lat:37,lng:126}),/등록에 실패/);
});
test("공백·길이 초과·잘못된 카테고리와 위치를 거부한다",()=>{
  for(const value of [{...place,title:" "},{...place,title:"가".repeat(201)},{...place,category:"unknown"},{...place,lat:null},{...place,lat:""},{...place,lng:181}]) assert.throws(()=>validatePlace(value));
});
test("서버 비밀번호가 없거나 틀리면 DB 작업 전에 401을 반환한다",async()=>{
  let calls=0;
  const handler=createAdminRequestHandler({getPassword:()=>"secret",createDatabase:()=>{calls++;return {};}});
  for(const action of ["check-admin","list-places","save-place","delete-place","save-announcement","list-change-requests"]){
    const response=await handler(new Request("https://test/functions/v1/admin-tools",{method:"POST",headers:{"x-admin-password":"wrong"},body:JSON.stringify({action})}));
    assert.equal(response.status,401);
  }
  assert.equal(calls,0);
  const response=await handler(new Request("https://test/functions/v1/admin-tools",{method:"POST",headers:{"x-admin-password":"secret"},body:JSON.stringify({action:"check-admin"})}));
  assert.equal(response.status,200);assert.deepEqual(await response.json(),{ok:true});
});
test("서버 JSON·메서드 오류와 CORS를 처리한다",async()=>{
  const handler=createAdminRequestHandler({getPassword:()=>"secret",createDatabase:()=>({})});
  assert.equal((await handler(new Request("https://test",{method:"OPTIONS"}))).status,200);
  assert.equal((await handler(new Request("https://test"))).status,405);
  assert.equal((await handler(new Request("https://test",{method:"POST",headers:{"x-admin-password":"secret"},body:"bad-json"}))).status,400);
});
test("관리자 장소 수정은 허용된 필드만 저장하고 오류를 전달한다",async()=>{
  let updates;
  const db={from:()=>({update:value=>{updates=value;return {eq:()=>({select:()=>({single:async()=>({data:{id:1,...value},error:null})})})};}})};
  const result=await handleAdminAction(db,{action:"save-place",id:1,place:{...place,created_at:"overwrite",id:999}});
  assert.equal(result.status,200);assert.equal(updates.is_approved,true);assert.equal(updates.created_at,undefined);assert.equal(updates.id,undefined);
  assert.equal((await handleAdminAction(null,{action:"save-place",id:1,place:{...place,lat:99}})).status,400);
});

test("승인 취소·삭제는 서버에서 처리하고 대상이 없으면 실패한다",async()=>{
  for(const action of ["cancel-place","delete-place"]){
    let payload;
    const query={eq:(key,id)=>{assert.equal(key,"id");assert.equal(id,42);return {select:()=>({single:async()=>({data:{id:42,is_approved:false},error:null})})};}};
    const db={from:()=>({update:value=>{payload=value;return query;},delete:()=>query})};
    assert.equal((await handleAdminAction(db,{action,id:42})).status,200);
    if(action==="cancel-place")assert.deepEqual(payload,{is_approved:false});
  }
  const db={from:()=>({delete:()=>({eq:()=>({select:()=>({single:async()=>({error:Error()})})})})})};
  assert.equal((await handleAdminAction(db,{action:"delete-place",id:42})).status,409);
});
