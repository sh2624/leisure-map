import ChangeRequestForm from "./ChangeRequestForm";

export default function PlaceDetailModal({ selectedPlace, setSelectedPlace }) {
  if (!selectedPlace) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md max-h-[90dvh] overflow-y-auto p-6 relative">
        {/* 카테고리 뱃지 & 닫기 버튼 */}
        <div className="flex justify-between items-start mb-4">
          <span
            className={`px-3 py-1 text-sm font-bold rounded-full ${
              {
                운동: "bg-[#FFCE8A] text-gray-700",
                카페: "bg-[#FFFF00] text-gray-700",
                문화: "bg-[#94FEFF] text-gray-700",
                맛집: "bg-[#A3E635] text-gray-700",
                기타: "bg-[#D6D6D6] text-gray-700",
              }[selectedPlace.category] || "bg-gray-100 text-gray-700"
            }`}
          >
            {selectedPlace.category}
          </span>
          <button
            onClick={() => setSelectedPlace(null)}
            className="text-gray-400 hover:text-gray-700 text-2xl font-bold leading-none cursor-pointer"
          >
            &times;
          </button>
        </div>

        {/* 장소 정보 */}
        <h2 className="text-2xl font-bold text-gray-900 mb-2">{selectedPlace.title}</h2>
        <p className="text-gray-600 mb-4">{selectedPlace.description}</p>

        <div className="bg-gray-50 p-4 rounded-lg mb-4 whitespace-pre-wrap text-sm text-gray-700">
          {selectedPlace.extra_info}
        </div>

        {/* 작성자 이름 표시 */}
        <div className="text-sm text-gray-500 mb-6 text-right font-medium">
          작성자: {selectedPlace.author || "익명"}
        </div>


        <ChangeRequestForm key={selectedPlace.id} placeId={selectedPlace.id} />
      </div>
    </div>
  );
}
