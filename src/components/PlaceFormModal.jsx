const CATEGORIES = ["운동", "카페", "문화", "맛집", "기타"];

export default function PlaceFormModal({
  isModalOpen,
  closeModal,
  handleSubmitPlace,
  formData,
  setFormData,
  isEditMode,
  showCoordinates = false,
  isSubmitting = false,
  submitLabel,
}) {
  if (!isModalOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="place-form-title"
        className="bg-white rounded-xl shadow-xl w-full max-w-md max-h-[90dvh] overflow-y-auto p-6"
      >
        <h2 id="place-form-title" className="text-2xl font-bold mb-4">
          {isEditMode ? "장소 수정하기" : "새로운 장소 추가"}
        </h2>

        <form onSubmit={handleSubmitPlace} className="flex flex-col gap-4">
          <fieldset disabled={isSubmitting} className="flex flex-col gap-4 disabled:opacity-60">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">장소명</label>
              <input
                required
                type="text"
                placeholder="예) 인천대공원 동물원"
                className="w-full border p-2 rounded-md"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">카테고리</label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {CATEGORIES.map((cat) => {
                  const categoryColors = {
                    운동: "peer-checked:bg-[#FFCE8A] peer-checked:border-[#FFCE8A] peer-checked:text-gray-900",
                    카페: "peer-checked:bg-[#FFFF00] peer-checked:border-[#FFFF00] peer-checked:text-gray-900",
                    문화: "peer-checked:bg-[#94FEFF] peer-checked:border-[#94FEFF] peer-checked:text-gray-900",
                    맛집: "peer-checked:bg-[#A3E635] peer-checked:border-[#A3E635] peer-checked:text-gray-900",
                  기타: "peer-checked:bg-[#D6D6D6] peer-checked:border-[#D6D6D6] peer-checked:text-gray-900",
                  };

                  return (
                    <label key={cat} className="flex-1 cursor-pointer">
                      <input
                        type="radio"
                        name="category"
                        value={cat}
                        className="peer sr-only"
                        checked={formData.category === cat}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      />
                      <div
                        className={`text-center px-2 py-2 rounded-full text-sm font-medium transition-colors shadow-sm text-gray-600 ${categoryColors[cat]}`}
                      >
                        {cat}
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">한 줄 소개</label>
              <input
                required
                type="text"
                placeholder="예) 다람쥐가 특히 귀여워요"
                className="w-full border p-2 rounded-md"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">부가 정보</label>
              <textarea
                required
                rows={3}
                placeholder="예) 매일 09:00~18:00 운영 / 월요일 휴무 / 입장료 무료"
                className="w-full border p-2 rounded-md resize-y"
                value={formData.extra_info}
                onChange={(e) => setFormData({ ...formData, extra_info: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">작성자 이름</label>
              <input
                required
                type="text"
                placeholder="예) 임상현"
                className="w-full border p-2 rounded-md"
                value={formData.author}
                onChange={(e) => setFormData({ ...formData, author: e.target.value })}
              />
            </div>

            {showCoordinates && (
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-sm font-medium text-gray-700">
                  위도
                  <input
                    required
                    type="number"
                    step="any"
                    min="-90"
                    max="90"
                    className="mt-1 w-full border p-2 rounded-md"
                    value={formData.lat}
                    onChange={(e) => setFormData({ ...formData, lat: e.target.value })}
                  />
                </label>
                <label className="block text-sm font-medium text-gray-700">
                  경도
                  <input
                    required
                    type="number"
                    step="any"
                    min="-180"
                    max="180"
                    className="mt-1 w-full border p-2 rounded-md"
                    value={formData.lng}
                    onChange={(e) => setFormData({ ...formData, lng: e.target.value })}
                  />
                </label>
              </div>
            )}

            <div className="flex gap-2 mt-4">
              <button
                type="button"
                onClick={closeModal}
                className="flex-1 py-3 bg-gray-200 rounded-md font-semibold text-gray-700 hover:bg-gray-300 cursor-pointer"
              >
                취소
              </button>
              <button
                type="submit"
                className="flex-1 py-3 bg-[#37006F] rounded-md font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                {isSubmitting ? "저장 중..." : submitLabel || (isEditMode ? "수정하기" : "등록 신청하기")}
              </button>
            </div>
          </fieldset>
        </form>
      </div>
    </div>
  );
}
