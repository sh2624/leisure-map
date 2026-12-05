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

## 정보 수정 요청

migrations/202612040002_place_change_requests.sql을 추가 실행하고 admin-tools를 다시 배포합니다. 장소 ID 타입은 기존 place.id에서 가져옵니다. 일반 방문자는 승인된 장소에 수정 요청을 접수할 수 있으며, 다른 요청 내용 조회나 처리 상태 변경은 허용하지 않습니다. 관리자 목록은 50개씩 조회하고 미처리 건수를 표시합니다. 새 요청은 새로고침 버튼이나 페이지 재접속으로 확인합니다. 장소가 삭제되어도 접수 당시 이름과 내용은 남습니다.

처리 완료는 지도 정보를 자동 변경하지 않습니다. 요청 내용 확인 후 기존 장소 수정 기능으로 반영하고 완료 버튼을 누릅니다. 이 PR은 기존 미커밋 관리자 장소 수정 기능을 포함하거나 덮어쓰지 않습니다.

## 맛집 카테고리

맛집은 기존 장소 테이블의 category 문자열로 저장하며 마커·필터·배지·공용 입력 폼에 연두색(#A3E635)을 사용합니다. 저장소에 기존 place 스키마가 없어 DB가 category에 별도 CHECK 또는 ENUM 제한을 두는지는 확인하지 못했습니다. 배포 전 DB 제한이 있다면 맛집을 허용하도록 함께 갱신해야 합니다.
