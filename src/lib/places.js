import { validatePlace } from "../../supabase/functions/admin-tools/validation.js";
export async function submitPlace(db, formData, latLng) {
  const place = validatePlace({ ...formData, lat: latLng?.lat, lng: latLng?.lng });
  const { error } = await db.from("place").insert({ ...place, is_approved: false });
  if (error) throw new Error("등록에 실패했습니다. 입력 내용을 유지했으니 다시 시도해주세요.");
}
