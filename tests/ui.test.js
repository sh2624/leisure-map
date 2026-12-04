import test from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import React, { act } from "react";
import { createRoot } from "react-dom/client";

const window = new Window({ url: "http://localhost" });
Object.assign(globalThis, { window, document: window.document, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true });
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
