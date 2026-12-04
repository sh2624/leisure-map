import { useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { MAX_REQUEST_LENGTH, submitChangeRequest } from "../lib/changeRequests";
export default function ChangeRequestForm({ placeId }) {
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    if (sending) return;
    setSending(true); setMessage("");
    try {
      await submitChangeRequest(supabase, placeId, content);
      setMessage("수정 요청이 접수되었습니다. 관리자가 확인 후 처리합니다.");
      setContent(""); setOpen(false);
    } catch (error) { setMessage(error.message); } finally { setSending(false); }
  };
  return (
    <section className="border-t border-gray-200 pt-4">
      {!open ? <button type="button" onClick={() => { setOpen(true); setMessage(""); }} className="w-full cursor-pointer rounded-lg border border-[#37006F] px-4 py-2 font-semibold text-[#37006F]">정보 수정 요청</button> : (
        <form onSubmit={submit} className="flex flex-col gap-3">
          <label htmlFor="change-request-content" className="font-semibold">수정이 필요한 내용</label>
          <p className="text-sm text-gray-500">현재 정보와 어떻게 달라졌는지 알려주세요. 개인정보는 입력하지 마세요.</p>
          <textarea id="change-request-content" required rows={4} maxLength={MAX_REQUEST_LENGTH} value={content} disabled={sending}
            onChange={(e) => setContent(e.target.value)} className="w-full rounded border p-3" placeholder="예) 운영 시간이 오후 6시까지로 변경되었습니다." />
          <div className="flex gap-2">
            <button type="button" disabled={sending} onClick={() => { setOpen(false); setMessage(""); }} className="flex-1 rounded-lg bg-gray-100 py-2 cursor-pointer">취소</button>
            <button disabled={sending || !content.trim()} className="flex-1 rounded-lg bg-[#37006F] py-2 text-white disabled:opacity-50 cursor-pointer">{sending ? "접수 중..." : "요청 접수"}</button>
          </div>
        </form>
      )}
      <p role="status" className="mt-2 text-sm text-gray-600">{message}</p>
    </section>
  );
}
