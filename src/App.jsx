import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { supabase } from "./lib/supabaseClient";
import { Analytics } from "@vercel/analytics/react";
import Header from "./components/Header";
import KakaoMap from "./components/KakaoMap";
import PlaceFormModal from "./components/PlaceFormModal";
import PlaceDetailModal from "./components/PlaceDetailModal";
import AnnouncementPopup from "./components/AnnouncementPopup";
import AdminPage from "./Admin";

export default function App() {
  const [places, setPlaces] = useState([]);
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

  // 초기 데이터 불러오기
  useEffect(() => {
    const fetchPlaces = async () => {
      const { data, error } = await supabase.from("place").select("*").eq("is_approved", true);
      if (error) console.error("데이터를 불러오는 중 에러 발생:", error);
      else setPlaces(data);
    };
    fetchPlaces();
  }, []);

  // 카카오 장소 검색 기능
  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchKeyword.trim()) return;

    const ps = new window.kakao.maps.services.Places();
    ps.keywordSearch(searchKeyword, (data, status) => {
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

    setSelectedLatLng({ lat, lng });
    setPanToLocation({ lat, lng });
    setFormData({ ...formData, title: place.place_name });
    setIsModalOpen(true);

    setSearchKeyword("");
    setSearchResults([]);
  };

  // 장소 등록
  const handleSubmitPlace = async (e) => {
    e.preventDefault();
    const placeData = {
      ...formData,
      lat: selectedLatLng.lat,
      lng: selectedLatLng.lng,
    };

    const { data, error } = await supabase.from("place").insert([placeData]).select();
    if (error) return alert("등록 중 에러가 발생했습니다.");

    alert("등록 완료! 관리자 승인 후 지도에 표시됩니다.");
    closeModal();
  };

  // 모달 닫기 및 폼 초기화
  const closeModal = () => {
    setIsModalOpen(false);
    setFormData({ title: "", category: "운동", description: "", extra_info: "", author: "" });
  };

  // 화면 렌더링
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <div className="flex flex-col h-dvh bg-gray-100 font-sans">
              <AnnouncementPopup />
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
              <PlaceFormModal
                isModalOpen={isModalOpen}
                closeModal={closeModal}
                handleSubmitPlace={handleSubmitPlace}
                formData={formData}
                setFormData={setFormData}
              />
              <PlaceDetailModal selectedPlace={selectedPlace} setSelectedPlace={setSelectedPlace} />
            </div>
          }
        />

        {/* 관리자 페이지 */}
        <Route path="/admin" element={<AdminPage />} />
      </Routes>

      <Analytics />
    </BrowserRouter>
  );
}
