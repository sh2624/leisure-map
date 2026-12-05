# 🗺️ 누누맵: 누구나 누리는 모두의 여가맵

느린학습자를 위한 여가활동 지도입니다. 누구나 여가 장소를 추천하고, 관리자 검토 후 지도에서 확인할 수 있습니다.

## 주요 기능

- **장소 탐색:** 카카오 장소 검색, 카테고리 필터, 위치 이동
- **장소 추천:** 지도 클릭·검색으로 장소 등록 신청
- **관리자 검토:** 장소 정보 수정, 승인·승인 취소·삭제
- **공지사항:** 관리자 공지 편집, 접속 팝업, 오늘 하루 보지 않기
- **정보 수정 요청:** 수정 내용 접수, 관리자 확인·처리 완료
- **카테고리:** 운동, 카페, 문화, 맛집, 기타

## 기술 스택

- **Frontend:** React, JavaScript, Vite, React Router
- **Styling:** Tailwind CSS, Pretendard
- **Backend:** Supabase Database, Edge Functions
- **Map:** Kakao Maps API
- **Testing:** Node.js Test Runner, Happy DOM
- **Deployment:** Vercel, Vercel Analytics

## 실행 방법

~~~bash
npm ci
~~~

루트에 .env 파일을 생성합니다.

~~~dotenv
VITE_SUPABASE_URL=<Supabase 프로젝트 URL>
VITE_SUPABASE_ANON_KEY=<Supabase 공개 키>
VITE_ADMIN_PASSWORD=<관리자 비밀번호>
~~~

~~~bash
npm run dev
~~~

카카오 지도 키는 index.html에 설정되어 있으며, 실행 도메인을 카카오 개발자 콘솔에 등록해야 합니다. DB·서버 함수 설정은 [Supabase 설정 안내](supabase/README.md)를 참고하세요.

## 테스트 및 빌드

~~~bash
npm test
npm run build
~~~

자동 테스트는 외부 DB 대신 모의 응답을 사용합니다. 기존 관리자 인증은 브라우저에 비밀번호가 포함되는 방식이므로 운영 보안 개선이 필요합니다.
