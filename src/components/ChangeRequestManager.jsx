import { useCallback, useEffect, useState } from "react";
import { adminAction } from "../lib/adminApi";
export default function ChangeRequestManager({ password }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState("");
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [openCount, setOpenCount] = useState(0);
  const load = useCallback(async () => {
    setLoading(true); setMessage("");
    try {
      const data = await adminAction(password, "list-change-requests", { page });
      setRequests(data.requests); setTotal(data.total); setOpenCount(data.openCount);
    } catch (error) { setMessage(error.message); } finally { setLoading(false); }
  }, [password, page]);
  useEffect(() => {
    let active = true;
    adminAction(password, "list-change-requests", { page })
      .then(data => { if (active) { setRequests(data.requests); setTotal(data.total); setOpenCount(data.openCount); } })
      .catch(error => { if (active) setMessage(error.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [password, page]);
  const resolve = async (id) => {
    if (busyId || !window.confirm("해당 수정 요청을 처리 완료로 표시하시겠습니까? 장소 정보는 별도로 수정해야 합니다.")) return;
    setBusyId(id); setMessage("");
    try {
      await adminAction(password, "resolve-change-request", { id });
      await load();
    } catch (error) { setMessage(error.message); } finally { setBusyId(null); }
  };
  return (
    <section className="mb-8 rounded-xl border border-gray-200 bg-white p-5" aria-labelledby="requests-title">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="requests-title" className="text-xl font-bold">정보 수정 요청 (미처리 {openCount}건)</h2>
        <button type="button" disabled={loading || Boolean(busyId)} onClick={load} className="rounded-lg bg-gray-100 px-3 py-2 disabled:opacity-50 cursor-pointer">새로고침</button>
      </div>
      <p className="mb-4 text-sm text-gray-500">요청을 확인하고 장소 정보를 수정한 뒤 처리 완료로 표시해주세요. 요청 접수만으로 지도 정보가 바뀌지는 않습니다.</p>
      <p role="status" className="text-sm text-red-600">{message}</p>
      {loading ? <p>요청을 불러오는 중입니다...</p> : requests.length === 0 && !message ? <p>접수된 수정 요청이 없습니다.</p> : (
        <ul className="grid gap-3">
          {requests.map(request => <li key={request.id} className="rounded-lg border p-4">
            <div className="flex flex-wrap justify-between gap-2">
              <h3 className="font-bold break-all">{request.place_title}{!request.place_id && " (삭제된 장소)"}</h3>
              <span className="text-sm">{request.status === "resolved" ? "처리 완료" : "미처리"}</span>
            </div>
            <p className="my-3 whitespace-pre-wrap break-words">{request.content}</p>
            <p className="text-xs text-gray-500">접수: {new Date(request.created_at).toLocaleString("ko-KR")}</p>
            {request.resolved_at && <p className="text-xs text-gray-500">처리: {new Date(request.resolved_at).toLocaleString("ko-KR")}</p>}
            {request.status === "open" && <button type="button" disabled={Boolean(busyId) || loading} onClick={() => resolve(request.id)} className="mt-3 rounded-lg bg-[#37006F] px-3 py-2 text-white disabled:opacity-50 cursor-pointer">{busyId === request.id ? "처리 중..." : "처리 완료"}</button>}
          </li>)}
        </ul>
      )}
      {total > 50 && <div className="mt-4 flex items-center justify-center gap-4">
        <button disabled={page === 0 || loading || Boolean(busyId)} onClick={() => { setLoading(true); setPage(page - 1); }}>이전</button>
        <span>{page + 1} / {Math.ceil(total / 50)}</span>
        <button disabled={(page + 1) * 50 >= total || loading || Boolean(busyId)} onClick={() => { setLoading(true); setPage(page + 1); }}>다음</button>
      </div>}
    </section>
  );
}
