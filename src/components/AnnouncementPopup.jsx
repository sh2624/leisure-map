import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { DEFAULT_ANNOUNCEMENT, browserStorage, hideNoticeToday, isNoticeHidden } from "../lib/announcement";
export default function AnnouncementPopup() {
  const [content, setContent] = useState(DEFAULT_ANNOUNCEMENT);
  const [isOpen, setIsOpen] = useState(() => !isNoticeHidden(browserStorage()));
  const dialogRef = useRef(null);
  useEffect(() => {
    let active = true;
    supabase.from("announcements").select("content").eq("id", 1).maybeSingle()
      .then(({ data, error }) => { if (active && !error && data) setContent(data.content); })
      .catch(() => { /* Keep the initial notice on network failure. */ });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (isOpen) dialogRef.current?.showModal(); else dialogRef.current?.close();
  }, [isOpen]);
  return (
    <dialog ref={dialogRef} onCancel={() => setIsOpen(false)} aria-labelledby="notice-title"
      className="m-auto w-[calc(100%-2rem)] max-w-lg max-h-[90dvh] overflow-y-auto rounded-xl bg-white p-6 shadow-xl backdrop:bg-black/50">
      <h2 id="notice-title" className="mb-4 text-2xl font-bold">공지사항</h2>
      <p className="whitespace-pre-wrap break-words leading-relaxed text-gray-700">{content}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={() => { hideNoticeToday(browserStorage()); setIsOpen(false); }}
          className="flex-1 rounded-lg bg-gray-100 px-4 py-3 font-semibold cursor-pointer">오늘 하루 보지 않기</button>
        <button type="button" onClick={() => setIsOpen(false)}
          className="flex-1 rounded-lg bg-[#37006F] px-4 py-3 font-semibold text-white cursor-pointer">닫기</button>
      </div>
    </dialog>
  );
}
