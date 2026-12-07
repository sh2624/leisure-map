import ChangeRequestManager from "./components/ChangeRequestManager";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { adminAction } from "./lib/adminApi";
import { validatePlace } from "../supabase/functions/admin-tools/validation.js";
import PlaceFormModal from "./components/PlaceFormModal";
import AnnouncementEditor from "./components/AnnouncementEditor";

export default function AdminPage() {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [inputPassword, setInputPassword] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [activeTab, setActiveTab] = useState("pending");
  const [pendingPlaces, setPendingPlaces] = useState([]);
  const [approvedPlaces, setApprovedPlaces] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reload, setReload] = useState(0);
  const [editingPlace, setEditingPlace] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const operationLock = useRef(false);
  const loginLock = useRef(false);
  const handleLogin = async (e) => {
    e.preventDefault();
    if (loginLock.current) return;
    loginLock.current = true; setLoggingIn(true); setLoginError("");
    try { await adminAction(inputPassword, "check-admin"); setIsAuthenticated(true); }
    catch (error) { setLoginError(error.message); }
    finally { loginLock.current = false; setLoggingIn(false); }
  };
  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    adminAction(inputPassword, "list-places").then(({ places }) => {
      if (!active) return;
      setPendingPlaces(places.filter(p => !p.is_approved));
      setApprovedPlaces(places.filter(p => p.is_approved));
      setLoadError("");
    }).catch(error => { if (active) setLoadError(error.message); })
      .finally(() => { if (active) setIsLoading(false); });
    return () => { active = false; };
  }, [isAuthenticated, inputPassword, reload]);
  const openEditModal = (place) => {
    setEditingPlace(place);
    setEditForm({ title: place.title ?? "", category: place.category ?? "기타", description: place.description ?? "", extra_info: place.extra_info ?? "", author: place.author ?? "", lat: place.lat ?? "", lng: place.lng ?? "" });
  };
  const handleSavePlace = async (e) => {
    e.preventDefault();
    if (operationLock.current || !editingPlace) return;
    let place;
    try { place = validatePlace(editForm); } catch (error) { alert(error.message); return; }
    if (!window.confirm(editingPlace.is_approved ? "수정한 내용을 저장하시겠습니까?" : "수정한 내용으로 지도에 등록하시겠습니까?")) return;
    operationLock.current = true; setIsSaving(true);
    try {
      const { place: saved } = await adminAction(inputPassword, "save-place", { id: editingPlace.id, place });
      setPendingPlaces(prev => prev.filter(p => p.id !== saved.id));
      setApprovedPlaces(prev => editingPlace.is_approved ? prev.map(p => p.id === saved.id ? saved : p) : [saved, ...prev.filter(p => p.id !== saved.id)]);
      setEditingPlace(null); alert("수정 및 저장이 완료되었습니다.");
    } catch (error) { alert(error.message); }
    finally { operationLock.current = false; setIsSaving(false); }
  };
  const changePlace = async (id, action) => {
    if (operationLock.current || !window.confirm(action === "delete-place" ? "이 장소를 영구 삭제하시겠습니까?" : "승인을 취소하시겠습니까?")) return;
    operationLock.current = true; setBusyId(id);
    try {
      const { place } = await adminAction(inputPassword, action, { id });
      setApprovedPlaces(prev => prev.filter(p => p.id !== id));
      setPendingPlaces(prev => action === "delete-place" ? prev.filter(p => p.id !== id) : [place, ...prev.filter(p => p.id !== id)]);
    } catch (error) { alert(error.message); }
    finally { operationLock.current = false; setBusyId(null); }
  };
  const handleCancelApprove = id => changePlace(id, "cancel-place");
  const handleDelete = id => changePlace(id, "delete-place");
  if (!isAuthenticated) return (
    <div className="flex h-dvh items-center justify-center bg-gray-100">
      <form onSubmit={handleLogin} className="flex w-80 flex-col gap-4 rounded-xl bg-white p-8 shadow-md">
        <h2 className="text-center text-xl font-bold">🔐 관리자 로그인</h2>
        <label htmlFor="admin-password">관리자 비밀번호</label>
        <input id="admin-password" type="password" autoComplete="current-password" required value={inputPassword} disabled={loggingIn} onChange={e => setInputPassword(e.target.value)} className="rounded border p-2" />
        <p role="alert" className="text-sm text-red-600">{loginError}</p>
        <button disabled={loggingIn} className="rounded bg-[#37006F] py-2 text-white disabled:opacity-50">{loggingIn ? "확인 중..." : "접속하기"}</button>
      </form>
    </div>
  );
  // 화면에 렌더링할 현재 리스트
  const currentList = activeTab === "pending" ? pendingPlaces : approvedPlaces;

  // 로그인 이후 페이지
  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* 타이틀 영역 */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">⚙️ 관리자 페이지</h1>
        <button
          onClick={() => navigate("/")}
          className="px-4 py-2 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2 cursor-pointer"
        >
          지도로 돌아가기
        </button>
      </div>

      {/* 탭 메뉴 영역 */}
      <AnnouncementEditor password={inputPassword} />
      <ChangeRequestManager password={inputPassword} />
      <div className="flex gap-6 border-b border-gray-200 mb-6">
        <button
          onClick={() => setActiveTab("pending")}
          className={`pb-3 text-lg font-bold cursor-pointer transition-colors relative ${
            activeTab === "pending" ? "text-[#37006F]" : "text-gray-400 hover:text-gray-600"
          }`}
        >
          승인 대기 ({pendingPlaces.length})
          {activeTab === "pending" && (
            <span className="absolute bottom-[-1px] left-0 w-full h-1 bg-[#37006F] rounded-t-md"></span>
          )}
        </button>
        <button
          onClick={() => setActiveTab("approved")}
          className={`pb-3 text-lg font-bold cursor-pointer transition-colors relative ${
            activeTab === "approved" ? "text-[#37006F]" : "text-gray-400 hover:text-gray-600"
          }`}
        >
          등록 완료 ({approvedPlaces.length})
          {activeTab === "approved" && (
            <span className="absolute bottom-[-1px] left-0 w-full h-1 bg-[#37006F] rounded-t-md"></span>
          )}
        </button>
      </div>

      {/* 설명글 영역 */}
      <div className="mb-6 text-gray-500">
        {activeTab === "pending"
          ? "승인 대기 중인 장소 목록입니다. '검토 및 승인'에서 내용을 수정하고 승인하면 지도에 표시됩니다."
          : "현재 지도에 표시되고 있는 정상 등록 장소들입니다."}
      </div>

      {/* 장소 리스트 박스 영역 */}
      {loadError ? (
        <div role="alert" className="py-6 text-red-600">{loadError} <button onClick={() => { setIsLoading(true); setLoadError(""); setReload(v => v + 1); }}>다시 시도</button></div>
      ) : isLoading ? (
        <div className="text-center py-10 text-gray-500">데이터를 불러오는 중입니다...</div>
      ) : currentList.length === 0 ? (
        <div className="text-center py-20 bg-gray-50 rounded-xl border border-gray-200">
          <p className="text-gray-500 font-medium">
            {activeTab === "pending" ? "새로 올라온 장소가 없습니다." : "아직 등록된 장소가 없습니다."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {currentList.map((place) => (
            <div
              key={place.id}
              className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
            >
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-xl text-gray-900 break-all">{place.title}</h3>
                <p className="text-gray-600 text-m mt-1 break-all">
                  <strong>• 카테고리</strong>: {place.category} <br />
                  <strong>• 한 줄 소개</strong>: {place.description} <br />
                  <strong>• 부가 정보</strong>: {place.extra_info} <br />
                  <strong>• 작성자명</strong>: {place.author} <br />
                  <strong>• 등록 신청일</strong>: {""}
                  {new Date(place.created_at).toLocaleString("ko-KR", {
                    year: "numeric",
                    month: "2-digit",
                    day: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>

              {/* 버튼 영역  */}
              <div className="flex gap-2 w-full md:w-auto shrink-0 mt-4 md:mt-0">
                {activeTab === "pending" ? (
                  /* 승인 대기 탭 */
                  <>
                    <button
                      disabled={Boolean(busyId) || isSaving}
                      onClick={() => handleDelete(place.id)}
                      className="flex-1 md:flex-none px-4 py-2 cursor-pointer bg-red-50 text-red-600 font-semibold rounded-lg hover:bg-red-100 transition-colors"
                    >
                      영구 삭제
                    </button>
                    <button
                      disabled={Boolean(busyId) || isSaving}
                      onClick={() => openEditModal(place)}
                      className="flex-1 md:flex-none px-4 py-2 cursor-pointer bg-[#37006F] text-white font-semibold rounded-lg hover:bg-[#25004d] transition-colors"
                    >
                      검토 및 승인
                    </button>
                  </>
                ) : (
                  /* 등록 완료 탭 */
                  <>
                    <button
                      disabled={Boolean(busyId) || isSaving}
                      onClick={() => openEditModal(place)}
                      className="flex-1 md:flex-none px-4 py-2 cursor-pointer bg-[#37006F] text-white font-semibold rounded-lg hover:bg-[#25004d] transition-colors"
                    >
                      수정하기
                    </button>
                    <button
                      disabled={Boolean(busyId) || isSaving}
                      onClick={() => handleCancelApprove(place.id)}
                      className="flex-1 md:flex-none px-4 py-2 cursor-pointer bg-gray-100 text-gray-700 font-semibold rounded-lg hover:bg-gray-200 transition-colors"
                    >
                      승인 취소
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      <PlaceFormModal
        isModalOpen={Boolean(editingPlace)}
        closeModal={() => {
          if (!isSaving) setEditingPlace(null);
        }}
        handleSubmitPlace={handleSavePlace}
        formData={editForm}
        setFormData={setEditForm}
        isEditMode
        showCoordinates
        isSubmitting={isSaving}
        submitLabel={editingPlace?.is_approved ? "수정 내용 저장" : "저장 후 승인"}
      />
    </div>
  );
}
