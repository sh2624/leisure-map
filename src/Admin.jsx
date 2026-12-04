import ChangeRequestManager from "./components/ChangeRequestManager";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "./lib/supabaseClient";
import PlaceFormModal from "./components/PlaceFormModal";

import AnnouncementEditor from "./components/AnnouncementEditor";

export default function AdminPage() {
  const navigate = useNavigate();

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [inputPassword, setInputPassword] = useState("");

  const [activeTab, setActiveTab] = useState("pending"); // 승인 상태

  // 데이터 상태
  const [pendingPlaces, setPendingPlaces] = useState([]);
  const [approvedPlaces, setApprovedPlaces] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingPlace, setEditingPlace] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  // 비밀번호 확인 함수
  const handleLogin = (e) => {
    e.preventDefault();
    if (inputPassword === import.meta.env.VITE_ADMIN_PASSWORD) {
      setIsAuthenticated(true);
    } else {
      alert("비밀번호가 틀렸습니다.");
      setInputPassword("");
    }
  };

  // 대기 중인 데이터 & 승인된 데이터 모두 불러오기
  const fetchData = async () => {
    setIsLoading(true);

    // 대기 중 목록 불러오기
    const { data: pendingData } = await supabase
      .from("place")
      .select("*")
      .eq("is_approved", false)
      .order("created_at", { ascending: false });

    // 등록 완료 목록 불러오기
    const { data: approvedData } = await supabase
      .from("place")
      .select("*")
      .eq("is_approved", true)
      .order("created_at", { ascending: false });

    if (pendingData) setPendingPlaces(pendingData);
    if (approvedData) setApprovedPlaces(approvedData);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openEditModal = (place) => {
    setEditingPlace(place);
    setEditForm({
      title: place.title ?? "",
      category: place.category ?? "기타",
      description: place.description ?? "",
      extra_info: place.extra_info ?? "",
      author: place.author ?? "",
      lat: place.lat ?? "",
      lng: place.lng ?? "",
    });
  };

  const handleSavePlace = async (e) => {
    e.preventDefault();
    if (isSaving || !editingPlace) return;
    const updates = {
      ...editForm,
      title: editForm.title.trim(),
      description: editForm.description.trim(),
      extra_info: editForm.extra_info.trim(),
      author: editForm.author.trim(),
      lat: Number(editForm.lat),
      lng: Number(editForm.lng),
      is_approved: true,
    };
    if (!updates.title || !updates.description || !updates.extra_info || !updates.author) {
      alert("공백만 입력할 수 없습니다. 내용을 확인해주세요.");
      return;
    }
    if (
      !window.confirm(
        editingPlace.is_approved ? "수정한 내용을 저장하시겠습니까?" : "수정한 내용으로 지도에 등록하시겠습니까?",
      )
    )
      return;

    setIsSaving(true);
    try {
      const { data, error } = await supabase.from("place").update(updates).eq("id", editingPlace.id).select().single();
      if (error) throw error;
      setPendingPlaces((prev) => prev.filter((place) => place.id !== data.id));
      setApprovedPlaces((prev) =>
        editingPlace.is_approved
          ? prev.map((place) => (place.id === data.id ? data : place))
          : [data, ...prev.filter((place) => place.id !== data.id)],
      );
      setEditingPlace(null);
      alert(editingPlace.is_approved ? "수정 내용을 저장했습니다." : "수정 및 승인이 완료되었습니다!");
    } catch {
      alert("저장에 실패했습니다. 입력 내용과 연결 상태를 확인한 후 다시 시도해주세요.");
    } finally {
      setIsSaving(false);
    }
  };

  // 승인 취소
  const handleCancelApprove = async (id) => {
    const isConfirm = window.confirm("승인을 취소하고 대기 목록으로 되돌리시겠습니까?");
    if (!isConfirm) return;

    const { error } = await supabase.from("place").update({ is_approved: false }).eq("id", id);
    if (!error) {
      alert("승인이 취소되어 대기 목록으로 이동되었습니다.");
      // UI 업데이트
      const targetPlace = approvedPlaces.find((p) => p.id === id);
      setApprovedPlaces(approvedPlaces.filter((p) => p.id !== id));
      setPendingPlaces([{ ...targetPlace, is_approved: false }, ...pendingPlaces]);
    }
  };

  // 영구 삭제
  const handleDelete = async (id) => {
    const isConfirm = window.confirm("이 장소를 완전히 삭제하시겠습니까?\n이 작업은 되돌릴 수 없습니다.");
    if (!isConfirm) return;

    const { error } = await supabase.from("place").delete().eq("id", id);
    if (!error) {
      alert("삭제가 완료되었습니다.");
      setPendingPlaces(pendingPlaces.filter((place) => place.id !== id));
      setApprovedPlaces(approvedPlaces.filter((place) => place.id !== id));
    }
  };

  // 로그인 페이지
  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center h-dvh bg-gray-100">
        <div className="bg-white p-8 rounded-xl shadow-md w-80">
          <h2 className="text-xl font-bold mb-4 text-center">🔐 관리자 로그인</h2>
          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <input
              type="password"
              placeholder="비밀번호를 입력하세요"
              value={inputPassword}
              onChange={(e) => setInputPassword(e.target.value)}
              className="p-2 border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-[#37006f]"
            />
            <button
              type="submit"
              className="bg-[#37006F] cursor-pointer text-white font-bold py-2 rounded hover:bg-[#25004d]"
            >
              접속하기
            </button>
          </form>
        </div>
      </div>
    );
  }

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
      {isLoading ? (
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
                      onClick={() => handleDelete(place.id)}
                      className="flex-1 md:flex-none px-4 py-2 cursor-pointer bg-red-50 text-red-600 font-semibold rounded-lg hover:bg-red-100 transition-colors"
                    >
                      영구 삭제
                    </button>
                    <button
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
                      onClick={() => openEditModal(place)}
                      className="flex-1 md:flex-none px-4 py-2 cursor-pointer bg-[#37006F] text-white font-semibold rounded-lg hover:bg-[#25004d] transition-colors"
                    >
                      수정하기
                    </button>
                    <button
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
