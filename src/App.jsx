import { useState, useEffect } from "react";
import { supabase } from "./lib/supabaseClient";
import Header from "./components/Header";
import KakaoMap from "./components/KakaoMap";
import PlaceFormModal from "./components/PlaceFormModal";
import PlaceDetailModal from "./components/PlaceDetailModal";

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
  const [isEditMode, setIsEditMode] = useState(false);
  const [editId, setEditId] = useState(null);

  // 초기 데이터 불러오기
  useEffect(() => {
    const fetchPlaces = async () => {
      const { data, error } = await supabase.from("place").select("*");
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

  // 장소 등록 및 수정
  const handleSubmitPlace = async (e) => {
    e.preventDefault();
    const placeData = {
      ...formData,
      lat: selectedLatLng.lat,
      lng: selectedLatLng.lng,
    };

    if (isEditMode) {
      const { data, error } = await supabase.from("place").update(placeData).eq("id", editId).select();
      if (error) return alert("수정 중 에러가 발생했습니다.");
      setPlaces(places.map((p) => (p.id === editId ? data[0] : p)));
      alert("수정 완료!");
    } else {
      const { data, error } = await supabase.from("place").insert([placeData]).select();
      if (error) return alert("등록 중 에러가 발생했습니다.");
      setPlaces([...places, data[0]]);
      alert("등록 완료!");
    }

    closeModal();
  };

  // 모달 닫기 및 폼 초기화
  const closeModal = () => {
    setIsModalOpen(false);
    setIsEditMode(false);
    setEditId(null);
    setFormData({ title: "", category: "운동", description: "", extra_info: "", author: "" });
  };

  // 삭제
  const handleDelete = async (id) => {
    if (!window.confirm("정말 이 장소를 삭제하시겠습니까?")) return;

    const { error } = await supabase.from("place").delete().eq("id", id);
    if (error) return alert("삭제 중 에러가 발생했습니다.");

    setPlaces(places.filter((p) => p.id !== id));
    setSelectedPlace(null);
    alert("삭제 완료!");
  };

  // 수정 모드 세팅
  const handleEditClick = (place) => {
    setSelectedLatLng({ lat: place.lat, lng: place.lng });
    setFormData({
      title: place.title,
      category: place.category,
      description: place.description,
      extra_info: place.extra_info,
      author: place.author || "",
    });
    setEditId(place.id);
    setIsEditMode(true);
    setSelectedPlace(null);
    setIsModalOpen(true);
  };

  // 화면 렌더링
  return (
    <div className="flex flex-col h-screen bg-gray-100 font-sans">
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
        isEditMode={isEditMode}
      />

      <PlaceDetailModal
        selectedPlace={selectedPlace}
        setSelectedPlace={setSelectedPlace}
        handleEditClick={handleEditClick}
        handleDelete={handleDelete}
      />
    </div>
  );
}
