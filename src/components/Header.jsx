import { useNavigate } from "react-router-dom";

const CATEGORIES = ["운동", "카페", "문화", "맛집", "기타"];

export default function Header({
  filter,
  setFilter,
  searchKeyword,
  setSearchKeyword,
  searchResults,
  handleSearch,
  handleSelectSearchResult,
}) {
  const navigate = useNavigate();

  return (
    <header className="p-4 bg-white shadow-sm z-20 relative flex flex-col md:flex-row justify-between items-center gap-4">
      {/* 타이틀 및 로고 */}
      <h1 className="text-base md:text-xl font-bold text-gray-800 flex items-center gap-2 min-w-0 max-w-full">
        <img src="/logo.png" alt="누누맵: 누구나 누리는 모두의 여가맵 로고" className="w-8 h-8 object-contain shrink-0" />
        누누맵: 누구나 누리는 모두의 여가맵
      </h1>

      {/* 장소 검색창 */}
      <div className="relative w-full max-w-sm">
        <form onSubmit={handleSearch} className="flex gap-2 w-full">
          <input
            type="text"
            placeholder="장소 검색 (예: 숭덕여고)"
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            className="flex-1 min-w-0 border px-2 py-1.5 rounded-md text-sm"
          />
          <button
            type="submit"
            className="cursor-pointer bg-[#37006F] text-white px-3 py-1.5 rounded-md text-sm font-semibold hover:bg-blue-700 shrink-0 whitespace-nowrap"
          >
            검색
          </button>
        </form>

        {/* 검색 결과 드롭다운 */}
        {searchResults.length > 0 && (
          <ul className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-y-auto z-50">
            {searchResults.map((place) => (
              <li
                key={place.id}
                onClick={() => handleSelectSearchResult(place)}
                className="p-3 border-b last:border-b-0 hover:bg-gray-50 cursor-pointer text-sm"
              >
                <strong className="block text-gray-800">{place.place_name}</strong>
                <span className="block text-gray-500 text-xs mt-1">{place.address_name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 카테고리 필터 */}
      <div className="flex items-center justify-between w-full md:w-auto overflow-hidden">
        <div className="flex gap-2 overflow-x-auto whitespace-nowrap py-1 pr-2">
          {["전체", ...CATEGORIES].map((cat) => {
            const activeColors = {
              전체: "bg-[#37006F] text-white",
              운동: "bg-[#FFCE8A] text-gray-900",
              카페: "bg-[#FFFF00] text-gray-900",
              문화: "bg-[#94FEFF] text-gray-900",
              맛집: "bg-[#A3E635] text-gray-900",
              기타: "bg-[#D6D6D6] text-gray-900",
            };
            const isActive = filter === cat;

            return (
              <button
                key={cat}
                onClick={() => setFilter(cat)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors shrink-0 shadow-sm ${
                  isActive
                    ? activeColors[cat]
                    : "bg-white border border-gray-200 text-gray-600 cursor-pointer hover:bg-gray-50"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
        {/* 관리자 페이지 이동 버튼 */}
        <button
          onClick={() => navigate("/admin")}
          className="text-lg shrink-0 cursor-pointer ml-4"
          title="관리자 페이지"
        >
          ⚙️
        </button>
      </div>
    </header>
  );
}
