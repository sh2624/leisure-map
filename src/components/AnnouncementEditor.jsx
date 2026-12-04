import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { adminAction } from "../lib/adminApi";
import { DEFAULT_ANNOUNCEMENT } from "../lib/announcement";
export default function AnnouncementEditor({ password }) {
  const [content, setContent] = useState(DEFAULT_ANNOUNCEMENT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let active = true;
    supabase.from("announcements").select("content").eq("id", 1).maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setMessage("공지를 불러오지 못했습니다. 다시 접속해 주세요.");
        else if (data) setContent(data.content);
      }).catch(() => { if (active) setMessage("공지를 불러오지 못했습니다."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const save = async (e) => {
    e.preventDefault();
    if (saving || !content.trim()) return;
    setSaving(true); setMessage("");
    try {
      await adminAction(password, "save-announcement", { content });
      setMessage("공지사항을 저장했습니다.");
    } catch (error) { setMessage(error.message); } finally { setSaving(false); }
  };
  return (
    <section className="mb-8 rounded-xl border border-gray-200 bg-white p-5" aria-labelledby="notice-editor-title">
      <h2 id="notice-editor-title" className="mb-3 text-xl font-bold">공지사항 관리</h2>
      <form onSubmit={save} className="flex flex-col gap-3">
        <label htmlFor="notice-content">접속 시 표시할 공지 내용</label>
        <textarea id="notice-content" required maxLength={5000} rows={6} value={content}
          disabled={loading || saving} onChange={(e) => setContent(e.target.value)} className="w-full rounded border p-3" />
        <button disabled={loading || saving || !content.trim()} className="self-end rounded-lg bg-[#37006F] px-4 py-2 text-white disabled:opacity-50 cursor-pointer">
          {saving ? "저장 중..." : "공지 저장"}
        </button>
        <p role="status" className="text-sm text-gray-600">{message}</p>
      </form>
    </section>
  );
}
