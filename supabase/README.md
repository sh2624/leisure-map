# 공지사항 서버 설정

1. Supabase SQL Editor에서 migrations/202612040001_announcements.sql을 실행합니다.
2. Supabase Edge Functions의 admin-tools 함수를 배포합니다. CLI 사용 시 저장소 루트에서 다음을 실행합니다.

~~~sh
supabase link --project-ref <프로젝트 ID>
supabase secrets set ADMIN_PASSWORD=<관리자 비밀번호>
supabase functions deploy admin-tools
~~~

ADMIN_PASSWORD는 기존 VITE_ADMIN_PASSWORD와 같은 값으로 서버에 별도로 설정합니다. 서비스 역할 키는 Supabase가 함수에 제공하는 서버 환경 변수만 사용하며 VITE_ 변수에 넣지 않습니다. 새 테이블은 공개 읽기만 허용하고 공지 수정은 서버 비밀번호 검증을 거칩니다.

현재 로그인은 VITE_ADMIN_PASSWORD를 브라우저에서 비교하므로 비밀번호 자체의 기밀성을 보장하지 못합니다. 서버 함수가 권한 없는 DB 직접 쓰기를 막지만, 이 기존 한계를 해소하려면 Supabase Auth 등 별도 인증 전환이 필요합니다. 기존 인증과 장소 테이블 권한 변경은 이번 작업에 포함하지 않습니다.

초기 공지는 DB 연결 실패 시에도 표시됩니다. 오늘 하루 보지 않기는 이용 기기의 현지 날짜 기준이며, 브라우저 저장소가 차단되면 이번 접속에서만 닫힙니다. 같은 날 공지를 수정해도 오늘 숨김 선택은 유지됩니다.

검증: node --test tests/*.test.js 및 npm run build. 실제 서비스에서 공지 수정과 다른 브라우저에서 표시되는지 확인하려면 SQL 실행과 함수 배포가 먼저 필요합니다.
