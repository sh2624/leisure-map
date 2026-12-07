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

test("맛집 필터 선택 시 카테고리 상태와 연두색 선택 표시를 적용한다",async()=>{
  const {default:Header}=await server.ssrLoadModule("/src/components/Header.jsx");
  const { MemoryRouter } = await import("react-router-dom");
  const Harness=()=>{
    const [filter,setFilter]=React.useState("전체");
    return React.createElement(MemoryRouter,null,React.createElement(Header,{filter,setFilter,searchKeyword:"",setSearchKeyword:()=>{},searchResults:[],handleSearch:()=>{},handleSelectSearchResult:()=>{}}));
  };
  await render(Harness);
  const button=[...host.querySelectorAll("button")].find(b=>b.textContent==="맛집");
  assert.ok(button);
  await act(async()=>button.click());
  assert.match(button.className,/bg-\[#A3E635\]/);
  await unmount();
});
test("등록·수정 공용 폼에서 맛집을 선택하고 제출할 수 있다",async()=>{
  const {default:Form}=await server.ssrLoadModule("/src/components/PlaceFormModal.jsx");
  let saved;
  const Harness=()=>{
    const [formData,setFormData]=React.useState({title:"맛집",category:"운동",description:"소개",extra_info:"운영정보",author:"작성자"});
    return React.createElement(Form,{isModalOpen:true,isEditMode:true,closeModal:()=>{},formData,setFormData,handleSubmitPlace:e=>{e.preventDefault();saved=formData;}});
  };
  await render(Harness);
  const radio=host.querySelector('input[type="radio"][value="맛집"]');
  assert.ok(radio);
  await act(async()=>radio.click());
  assert.equal(radio.checked,true);
  await act(async()=>host.querySelector("form").dispatchEvent(new window.Event("submit",{bubbles:true,cancelable:true})));
  assert.equal(saved.category,"맛집");
  await unmount();
});
test("맛집 마커는 연두색으로 표시되고 클릭 시 올바른 장소가 선택된다",async()=>{
  const {default:Map}=await server.ssrLoadModule("/src/components/KakaoMap.jsx");
  const markers=[];
  class Marker{ constructor(options){this.options=options;markers.push(this);} setMap(){} }
  class MarkerImage{constructor(url){this.url=url;}}
  class FakeMap{panTo(){}}
  window.kakao={maps:{Map:FakeMap,LatLng:class{},Size:class{},Marker,MarkerImage,event:{addListener(target,event,callback){target[event]=callback;}}}};
  const place={id:1,title:"맛집 장소",category:"맛집",lat:37,lng:126};
  let selected;
  const { MemoryRouter } = await import("react-router-dom");
  const RoutedMap=props=>React.createElement(MemoryRouter,null,React.createElement(Map,props));
  await render(RoutedMap,{places:[place,{...place,id:2,category:"카페"}],filter:"맛집",setSelectedLatLng:()=>{},setIsModalOpen:()=>{},setSelectedPlace:p=>{selected=p;},panToLocation:null});
  assert.equal(markers.length,1);
  assert.match(decodeURIComponent(markers[0].options.image.url),/fill="#A3E635"/);
  await act(async()=>markers[0].click());
  assert.equal(selected.id,1);
  await unmount(); delete window.kakao;
});
test("맛집 상세 배지에도 동일한 연두색을 적용한다",async()=>{
  const {default:Detail}=await server.ssrLoadModule("/src/components/PlaceDetailModal.jsx");
  await render(Detail,{selectedPlace:{id:1,title:"맛집 장소",category:"맛집"},setSelectedPlace:()=>{}});
  const badge=[...host.querySelectorAll("span")].find(e=>e.textContent==="맛집");
  assert.match(badge.className,/bg-\[#A3E635\]/);
  await unmount();
});

test("상단 안내 배너를 누르면 관리자 경로로 이동한다",async()=>{
  const {default:Map}=await server.ssrLoadModule("/src/components/KakaoMap.jsx");
  const {MemoryRouter,useLocation}=await import("react-router-dom");
  const Location=()=>React.createElement("output",null,useLocation().pathname);
  const Harness=()=>React.createElement(MemoryRouter,null,React.createElement(Map,{places:[],filter:"전체",setSelectedLatLng:()=>{},setIsModalOpen:()=>{},setSelectedPlace:()=>{},panToLocation:null}),React.createElement(Location));
  await render(Harness);
  const banner=host.querySelector('a[aria-label="관리자 페이지로 이동"]');
  assert.equal(banner.getAttribute("href"),"/admin");
  await act(async()=>banner.click());
  assert.equal(host.querySelector("output").textContent,"/admin");
  await unmount();
});
test("헤더와 메타데이터에 새 서비스 이름을 표시한다",async()=>{
  const {default:Header}=await server.ssrLoadModule("/src/components/Header.jsx");
  const {MemoryRouter}=await import("react-router-dom");
  const Harness=()=>React.createElement(MemoryRouter,null,React.createElement(Header,{filter:"전체",setFilter:()=>{},searchKeyword:"",setSearchKeyword:()=>{},searchResults:[],handleSearch:()=>{},handleSelectSearchResult:()=>{}}));
  await render(Harness);
  assert.equal(host.querySelector("h1").textContent.trim(),"누누맵: 누구나 누리는 모두의 여가맵");
  const {readFile}=await import("node:fs/promises");
  const html=await readFile(new URL("../index.html",import.meta.url),"utf8");
  const doc=new window.DOMParser().parseFromString(html,"text/html");
  assert.equal(doc.title,"누누맵: 누구나 누리는 모두의 여가맵");
  assert.equal(doc.querySelector('meta[property="og:title"]').content,doc.title);
  assert.equal(doc.querySelector('meta[property="og:site_name"]').content,doc.title);
  assert.match(doc.querySelector('meta[name="description"]').content,/누누맵/);
  assert.equal(doc.querySelector('meta[property="og:image"]').content,"/og-nunumap.png");
  await unmount();
});

const enterInput = async(element, value) => {
  await act(async()=>{Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,"value").set.call(element,value);element.dispatchEvent(new window.Event("input",{bubbles:true}));});
};
const sendForm = async(form) => { await act(async()=>form.dispatchEvent(new window.Event("submit",{bubbles:true,cancelable:true}))); };
test("관리자 로그인 전 조회하지 않고 서버 비밀번호 확인 후에만 조회한다",async()=>{
  const {default:Admin}=await server.ssrLoadModule("/src/Admin.jsx");
  const {MemoryRouter}=await import("react-router-dom");
  const calls=[];
  let accept=false;
  supabase.functions.invoke=async(name,options)=>{
    calls.push(options.body.action);
    if(!accept)return {data:null,error:{context:new Response(JSON.stringify({error:"Unauthorized"}),{status:401})}};
    if(options.body.action==="list-places")return {data:{places:[]},error:null};
    if(options.body.action==="list-change-requests")return {data:{requests:[],total:0,openCount:0},error:null};
    return {data:{ok:true},error:null};
  };
  supabase.from=()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:{content:"공지"},error:null})})})});
  await render(()=>React.createElement(MemoryRouter,null,React.createElement(Admin)));
  assert.deepEqual(calls,[]);
  await enterInput(host.querySelector('input[type="password"]'),"test-password");
  await sendForm(host.querySelector("form"));
  assert.deepEqual(calls,["check-admin"]);
  assert.match(host.textContent,/비밀번호가 올바르지/);
  accept=true;
  await sendForm(host.querySelector("form"));
  assert.ok(calls.includes("list-places"));
  assert.match(host.textContent,/승인 대기/);
  await unmount();
});
test("관리자 수정 후 지도로 돌아오면 최신 장소를 다시 조회한다",async()=>{
  const {default:App}=await server.ssrLoadModule("/src/App.jsx");
  window.history.replaceState(null,"","/");
  let title="수정 전 장소";
  let reads=0;
  const markers=[];
  class Marker{constructor(options){markers.push(options);}setMap(){}}
  window.kakao={maps:{Map:class{},LatLng:class{},Size:class{},MarkerImage:class{},Marker,event:{addListener(){}}}};
  supabase.from=table=>({select:()=>({eq:()=>{
    if(table==="announcements")return {maybeSingle:async()=>({data:{content:"공지"},error:null})};
    reads++;return Promise.resolve({data:[{id:1,title,category:"맛집",lat:37,lng:126}],error:null});
  }})});
  supabase.functions.invoke=async(name,options)=>{
    if(options.body.action==="list-places")return {data:{places:[]},error:null};
    if(options.body.action==="list-change-requests")return {data:{requests:[],total:0,openCount:0},error:null};
    return {data:{ok:true},error:null};
  };
  await render(App);
  assert.equal(reads,1);assert.equal(markers.at(-1).title,"수정 전 장소");
  await act(async()=>host.querySelector('button[title="관리자 페이지"]').click());
  await enterInput(host.querySelector('input[type="password"]'),"test-password");
  await sendForm(host.querySelector("form"));
  title="수정 후 장소";
  await act(async()=>[...host.querySelectorAll("button")].find(b=>b.textContent.includes("지도로 돌아가기")).click());
  assert.equal(reads,2);assert.equal(markers.at(-1).title,"수정 후 장소");
  await unmount();delete window.kakao;
});

test("장소 등록 중 중복 제출을 막고 실패 시 내용을 유지한다",async()=>{
  const {default:App}=await server.ssrLoadModule("/src/App.jsx");
  window.history.replaceState(null,"","/");
  let map;
  let inserts=0;
  let finish;
  window.kakao={maps:{Map:class{constructor(){map=this;}},LatLng:class{},Size:class{},MarkerImage:class{},Marker:class{setMap(){}},event:{addListener(target,event,callback){target[event]=callback;}}}};
  supabase.from=table=>({
    select:()=>({eq:()=>table==="announcements"?{maybeSingle:async()=>({data:{content:"공지"},error:null})}:Promise.resolve({data:[],error:null})}),
    insert:()=>{inserts++;return new Promise(resolve=>{finish=resolve;});}
  });
  const notices=[];globalThis.alert=message=>notices.push(message);
  await render(App);
  await act(async()=>map.click({latLng:{getLat:()=>37,getLng:()=>126}}));
  const form=host.querySelector("form.flex-col");
  assert.ok(form);
  const inputs=form.querySelectorAll('input[type="text"]');
  await enterInput(inputs[0],"테스트 장소");await enterInput(inputs[1],"소개");await enterInput(inputs[2],"작성자");
  await enterText(form.querySelector("textarea"),"부가 정보");
  await sendForm(form);await sendForm(form);
  assert.equal(inserts,1);assert.equal(form.querySelector("fieldset").disabled,true);
  await act(async()=>finish({error:Error("offline")}));
  assert.match(notices.at(-1),/등록에 실패/);assert.equal(inputs[0].value,"테스트 장소");
  assert.equal(form.querySelector("fieldset").disabled,false);
  await unmount();delete window.kakao;delete globalThis.alert;
});
