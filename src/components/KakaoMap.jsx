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

    // 마커 svg 이미지 생성 및 인코딩
    const createSvgMarker = (color) => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="${color}" stroke="#111827" stroke-width="1.5" stroke-linejoin="round"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>`;
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    };

    const markerImages = {
      운동: createSvgMarker("#FFCE8A"),
      카페: createSvgMarker("#FFFF00"),
      문화: createSvgMarker("#94FEFF"),
      기타: createSvgMarker("#D6D6D6"),
    };

    filteredPlaces.forEach((place) => {
      const markerPosition = new window.kakao.maps.LatLng(place.lat, place.lng);

      // 마커 이미지 객체 생성
      const imageSize = new window.kakao.maps.Size(36, 36);
      const markerImage = new window.kakao.maps.MarkerImage(
        markerImages[place.category] || markerImages["기타"],
        imageSize,
      );

      const marker = new window.kakao.maps.Marker({
        position: markerPosition,
        title: place.title,
        image: markerImage, // SVG 마커 적용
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

  // 숭덕여고로 이동하는 함수 (모바일이면 현재 위치로 이동)
  const moveToSchool = () => {
    if (mapInstance.current) {
      const schoolPos = new window.kakao.maps.LatLng(SCHOOL_LAT, SCHOOL_LNG);
      mapInstance.current.panTo(schoolPos);
    }
  };

  // 버튼 클릭 시 기기 판별
  const handleLocationButtonClick = () => {
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

    if (isMobile && navigator.geolocation) {
      // 모바일이면 GPS로 현재 위치 가져오기
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          const currentPos = new window.kakao.maps.LatLng(lat, lng);

          if (mapInstance.current) {
            mapInstance.current.panTo(currentPos);
          }
        },
        (error) => {
          alert("위치 권한이 거부되었거나 찾을 수 없어 학교로 이동합니다.");
          moveToSchool();
        },
        { enableHighAccuracy: true },
      );
    } else {
      // PC면 학교로 이동
      moveToSchool();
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
        onClick={handleLocationButtonClick}
        className="cursor-pointer absolute bottom-6 right-6 z-10 bg-white p-3 rounded-full shadow-lg border border-gray-200 hover:bg-gray-100 transition-colors flex items-center justify-center w-14 h-14"
        title="위치 이동"
      >
        <span className="text-2xl">🎯</span>
      </button>
    </div>
  );
}
