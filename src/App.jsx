import { useState, useEffect, useRef } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { supabase } from "./lib/supabaseClient";
import { Analytics } from "@vercel/analytics/react";
import Header from "./components/Header";
import KakaoMap from "./components/KakaoMap";
import PlaceFormModal from "./components/PlaceFormModal";
import PlaceDetailModal from "./components/PlaceDetailModal";
import AnnouncementPopup from "./components/AnnouncementPopup";
import { submitPlace } from "./lib/places";
import AdminPage from "./Admin";

function MapPage() {
  const [places, setPlaces] = useState([]);
  const [placeError, setPlaceError] = useState("");
  const [loadingPlaces, setLoadingPlaces] = useState(true);
  const [reload, setReload] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLock = useRef(false);
  const searchSequence = useRef(0);
  const [filter, setFilter] = useState("전체");

  // 검색 관련 상태
  const [searchKeyword, setSearchKeyword] = useState("");
  const [searchResults, setSearchResults] = useState([]);

  // 모달 및 폼 관련 상태
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedLatLng, setSelectedLatLng] = useState(null);
  const [formData, setFormData] = useState({
    title: "",
    category: "운동",
    description: "",
    extra_info: "",
    author: "",
  });
  const [panToLocation, setPanToLocation] = useState(null);

  // 상세/수정/삭제 관련 상태
  const [selectedPlace, setSelectedPlace] = useState(null);

  useEffect(() => {
    let active = true;
    supabase.from("place").select("*").eq("is_approved", true).then(({ data, error }) => {
      if (!active) return;
      if (error) setPlaceError("장소를 불러오지 못했습니다.");
      else { setPlaces(data ?? []); setPlaceError(""); }
    }).catch(() => { if (active) setPlaceError("장소를 불러오지 못했습니다."); })
      .finally(() => { if (active) setLoadingPlaces(false); });
    return () => { active = false; searchSequence.current += 1; };
  }, [reload]);

  // 카카오 장소 검색 기능
  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchKeyword.trim()) return;

    if (!window.kakao?.maps?.services) { alert("지도를 불러오지 못했습니다. 새로고침 후 다시 시도해주세요."); return; }
    const sequence = ++searchSequence.current;
    const ps = new window.kakao.maps.services.Places();
    ps.keywordSearch(searchKeyword, (data, status) => {
      if (sequence !== searchSequence.current) return;
      if (status === window.kakao.maps.services.Status.OK) {
        setSearchResults(data);
      } else if (status === window.kakao.maps.services.Status.ZERO_RESULT) {
        alert("검색 결과가 존재하지 않습니다.");
        setSearchResults([]);
      } else {
        alert("검색 중 오류가 발생했습니다.");
      }
    });
  };

  const handleSelectSearchResult = (place) => {
    const lat = parseFloat(place.y);
    const lng = parseFloat(place.x);

    searchSequence.current += 1;
    setSelectedPlace(null);
    setSelectedLatLng({ lat, lng });
    setPanToLocation({ lat, lng });
    setFormData({ ...formData, title: place.place_name });
    setIsModalOpen(true);

    setSearchKeyword("");
    setSearchResults([]);
  };

  const handleSubmitPlace = async (e) => {
    e.preventDefault();
    if (submitLock.current) return;
    submitLock.current = true; setIsSubmitting(true);
    try {
      await submitPlace(supabase, formData, selectedLatLng);
      alert("등록 완료! 관리자 승인 후 지도에 표시됩니다.");
      setIsModalOpen(false);
      setFormData({ title: "", category: "운동", description: "", extra_info: "", author: "" });
    } catch (error) { alert(error.message); }
    finally { submitLock.current = false; setIsSubmitting(false); }
  };

  // 모달 닫기 및 폼 초기화
  const closeModal = () => {
    if (submitLock.current) return;
    setIsModalOpen(false);
    setFormData({ title: "", category: "운동", description: "", extra_info: "", author: "" });
  };

  return (
            <div className="flex flex-col h-dvh bg-gray-100 font-sans">
              <AnnouncementPopup />
              {loadingPlaces && <p role="status" className="bg-white px-4 py-2 text-sm">장소를 불러오는 중...</p>}
              {placeError && <div role="alert" className="bg-red-50 p-3 text-red-700">{placeError} <button onClick={() => { setLoadingPlaces(true); setPlaceError(""); setReload(v => v + 1); }}>다시 시도</button></div>}
              <Header
                filter={filter}
                setFilter={setFilter}
                searchKeyword={searchKeyword}
                setSearchKeyword={setSearchKeyword}
                searchResults={searchResults}
                handleSearch={handleSearch}
                handleSelectSearchResult={handleSelectSearchResult}
              />
              <KakaoMap
                places={places}
                filter={filter}
                setSelectedLatLng={setSelectedLatLng}
                setIsModalOpen={setIsModalOpen}
                setSelectedPlace={setSelectedPlace}
                panToLocation={panToLocation}
              />
              <PlaceFormModal isSubmitting={isSubmitting}
                isModalOpen={isModalOpen}
                closeModal={closeModal}
                handleSubmitPlace={handleSubmitPlace}
                formData={formData}
                setFormData={setFormData}
              />
              <PlaceDetailModal selectedPlace={selectedPlace} setSelectedPlace={setSelectedPlace} />
            </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MapPage />} />
        <Route path="/admin" element={<AdminPage />} />
      </Routes>
      <Analytics />
    </BrowserRouter>
  );
}
