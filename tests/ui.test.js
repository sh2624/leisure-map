import test from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import React, { act } from "react";


const window = new Window({ url: "http://localhost" });
Object.assign(globalThis, { window, document: window.document, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
const { createRoot } = await import("react-dom/client");
process.env.VITE_SUPABASE_URL = "https://test.supabase.co";
process.env.VITE_SUPABASE_ANON_KEY = "test-public-key";
const server = await createServer({ configFile: false, plugins: [react()], optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, watch: null, ws: false }, appType: "custom" });
const { supabase } = await server.ssrLoadModule("/src/lib/supabaseClient.js");
Object.defineProperty(supabase, "functions", { value: { invoke: null } });
const host = document.createElement("div");
document.body.append(host);
let root;
const render = async (Component, props = {}) => {
  root = createRoot(host);
  await act(async () => { root.render(React.createElement(Component, props)); });
};
const unmount = async () => { if (root) { await act(async () => root.unmount()); root = null; } };
test.after(async () => { await unmount(); await supabase.auth.dispose(); await window.happyDOM.abort(); await server.close(); });

test("공지 팝업 표시, 오늘 숨김, 재접속 숨김 및 일반 닫기를 검증한다", async () => {
  const { default: Popup } = await server.ssrLoadModule("/src/components/AnnouncementPopup.jsx");
  supabase.from = () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { content: "관리자가 저장한 공지\n둘째 줄" }, error: null }) }) }) });
  window.localStorage.clear();
  await render(Popup);
  assert.equal(host.querySelector("dialog").open, true);
  assert.match(host.textContent, /관리자가 저장한 공지/);
  await act(async () => host.querySelectorAll("button")[0].click());
  assert.equal(host.querySelector("dialog").open, false);
  await unmount(); await render(Popup);
  assert.equal(host.querySelector("dialog").open, false);
  await unmount(); window.localStorage.clear(); await render(Popup);
  await act(async () => host.querySelectorAll("button")[1].click());
  assert.equal(host.querySelector("dialog").open, false);
  await unmount(); await render(Popup);
  assert.equal(host.querySelector("dialog").open, true);
  await unmount();
});

test("관리자 공지 저장 요청과 실패 안내를 검증한다", async () => {
  const { default: Editor } = await server.ssrLoadModule("/src/components/AnnouncementEditor.jsx");
  let request;
  supabase.functions.invoke = async (name, options) => { request = { name, options }; return { data: { ok: true }, error: null }; };
  await render(Editor, { password: "admin-test" });
  await act(async () => host.querySelector("form").dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })));
  assert.equal(request.options.body.action, "save-announcement");
  assert.equal(request.options.headers["x-admin-password"], "admin-test");
  assert.match(host.textContent, /공지사항을 저장했습니다/);
  supabase.functions.invoke = async () => ({ data: null, error: Error("offline") });
  await act(async () => host.querySelector("form").dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })));
  assert.match(host.textContent, /관리자 요청에 실패/);
  assert.equal(host.querySelector("button").disabled, false);
  await unmount();
});

const enterText = async (element, text) => {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set;
  await act(async () => { setter.call(element, text); element.dispatchEvent(new window.Event("input", { bubbles: true })); });
};
test("수정 요청 접수 실패 시 내용 유지와 재시도를 검증한다", async () => {
  const { default: Form } = await server.ssrLoadModule("/src/components/ChangeRequestForm.jsx");
  let inserted;
  supabase.from = () => ({ insert: async value => { inserted=value; return {error: Error("offline")}; } });
  await render(Form, {placeId: 42});
  await act(async()=>host.querySelector("button").click());
  await enterText(host.querySelector("textarea"), "영업시간을 확인해주세요");
  assert.equal(host.querySelectorAll("button")[1].disabled, false);
  const submit=async()=>{ await act(async()=>host.querySelector("form").dispatchEvent(new window.Event("submit",{bubbles:true,cancelable:true}))); };
  await submit();
  assert.match(host.textContent,/접수에 실패/);
  assert.equal(host.querySelector("textarea").value,"영업시간을 확인해주세요");
  supabase.from = () => ({insert:async value=>{inserted=value;return {error:null};}});
  await submit();
  assert.deepEqual(inserted,{place_id:42,content:"영업시간을 확인해주세요"});
  assert.match(host.textContent,/수정 요청이 접수/);
  assert.equal(host.querySelector("textarea"),null);
  await unmount();
});
test("관리자 미처리 건수와 요청 내용을 표시하고 완료 처리를 한다",async()=>{
  const {default:Manager}=await server.ssrLoadModule("/src/components/ChangeRequestManager.jsx");
  let resolved=false;
  const request={id:"12345678-1234-1234-1234-123456789abc",place_id:42,place_title:"테스트 장소",content:"운영시간 변경",status:"open",created_at:"2026-12-04T00:00:00Z"};
  supabase.functions.invoke=async(name,options)=>{
    if(options.body.action==="resolve-change-request"){resolved=true;return {data:{ok:true},error:null};}
    return {data:{requests:[{...request,status:resolved?"resolved":"open"}],total:1,openCount:resolved?0:1},error:null};
  };
  window.confirm=()=>true;
  await render(Manager,{password:"admin-test"});
  assert.match(host.textContent,/미처리 1건/);
  assert.match(host.textContent,/테스트 장소/);
  assert.match(host.textContent,/운영시간 변경/);
  await act(async()=>host.querySelector("li button").click());
  assert.equal(resolved,true);
  assert.match(host.textContent,/미처리 0건/);
  assert.equal(host.querySelector("li button"),null);
  await unmount();
});

test("마커 상세 팝업에서 해당 장소의 정보 수정 요청을 연다",async()=>{
  const {default:Detail}=await server.ssrLoadModule("/src/components/PlaceDetailModal.jsx");
  await render(Detail,{selectedPlace:{id:99,title:"대상 장소",category:"문화",description:"소개",author:"작성자"},setSelectedPlace:()=>{}});
  const button=[...host.querySelectorAll("button")].find(b=>b.textContent==="정보 수정 요청");
  assert.ok(button);
  await act(async()=>button.click());
  assert.ok(host.querySelector("textarea"));
  await unmount();
});
