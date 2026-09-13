import { useEffect, useRef } from "react";

// 숭덕여고 좌표
const SCHOOL_LAT = 37.464421507888126;
const SCHOOL_LNG = 126.73444474845891;

export default function KakaoMap({
  places,
  filter,
  setSelectedLatLng,
  setIsModalOpen,
  setSelectedPlace,
  panToLocation,
}) {
  const mapContainer = useRef(null);
  const mapInstance = useRef(null);
  const markersRef = useRef([]);

  // 카카오맵 초기화 및 빈 지도 클릭 이벤트
  useEffect(() => {
    if (!window.kakao || !window.kakao.maps) return;

    if (!mapInstance.current) {
      const options = {
        center: new window.kakao.maps.LatLng(SCHOOL_LAT, SCHOOL_LNG),
        level: 4,
      };
      const map = new window.kakao.maps.Map(mapContainer.current, options);
      mapInstance.current = map;

      // 지도 빈 공간 클릭 시 장소 추가 폼 모달 열기
      window.kakao.maps.event.addListener(map, "click", function (mouseEvent) {
        const latlng = mouseEvent.latLng;
        setSelectedLatLng({ lat: latlng.getLat(), lng: latlng.getLng() });
        setIsModalOpen(true);
        setSelectedPlace(null);
      });
    }
  }, [setIsModalOpen, setSelectedLatLng, setSelectedPlace]);

  // 장소 데이터나 필터가 바뀔 때마다 마커 다시 그리기
  useEffect(() => {
    if (!mapInstance.current) return;

    markersRef.current.forEach((marker) => marker.setMap(null));
    markersRef.current = [];

    // 필터링 적용
    const filteredPlaces = filter === "전체" ? places : places.filter((p) => p.category === filter);

    filteredPlaces.forEach((place) => {
      const markerPosition = new window.kakao.maps.LatLng(place.lat, place.lng);
      const marker = new window.kakao.maps.Marker({
        position: markerPosition,
        title: place.title,
      });

      // 마커 클릭 시 상세 팝업 열기
      window.kakao.maps.event.addListener(marker, "click", () => {
        setSelectedPlace(place);
      });

      marker.setMap(mapInstance.current);
      markersRef.current.push(marker);
    });
  }, [places, filter, setSelectedPlace]);

  // 검색 시 해당 위치로 이동
  useEffect(() => {
    if (panToLocation && mapInstance.current) {
      const movePos = new window.kakao.maps.LatLng(panToLocation.lat, panToLocation.lng);
      mapInstance.current.panTo(movePos);
    }
  }, [panToLocation]);

  // 숭덕여고로 이동하는 함수
  const handleMoveToSchool = () => {
    if (mapInstance.current) {
      const schoolPos = new window.kakao.maps.LatLng(SCHOOL_LAT, SCHOOL_LNG);
      mapInstance.current.panTo(schoolPos);
    }
  };

  return (
    <div className="relative flex-1 w-full">
      <div ref={mapContainer} className="w-full h-full" />

      {/* 우측 상단 안내 문구 */}
      <div className="absolute top-4 right-4 z-10 bg-white/90 px-6 py-3 rounded-full shadow-md font-medium text-black-200 pointer-events-none">
        😎 지도 위 원하는 곳을 클릭해서 장소를 추가해보세요!
      </div>

      {/* 우측 하단 숭덕여고 이동 버튼 */}
      <button
        onClick={handleMoveToSchool}
        className="cursor-pointer absolute bottom-6 right-6 z-10 bg-white p-3 rounded-full shadow-lg border border-gray-200 hover:bg-gray-100 transition-colors flex items-center justify-center w-14 h-14"
        title="숭덕여고로 이동"
      >
        <span className="text-2xl">🏫</span>
      </button>
    </div>
  );
}
