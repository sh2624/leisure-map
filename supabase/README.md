# Supabase 설정

관리자 로그인은 선생님께 받은 비밀번호 하나를 그대로 사용합니다. 이메일 계정은 만들지 않습니다. 비밀번호 확인과 장소·공지·수정 요청의 관리자 작업은 admin-tools 서버 함수에서 처리합니다.

## 1. SQL 실행

SQL Editor에서 아직 적용하지 않은 파일을 순서대로 실행합니다. 이미 적용한 파일은 재실행하지 않습니다.

- migrations/202612040001_announcements.sql: 공지 테이블
- migrations/202612040002_place_change_requests.sql: 수정 요청 테이블
- migrations/202612070001_protect_place_writes.sql: 장소 권한 보완. 아래 서버 함수와 새 프런트엔드 배포 후 마지막에 실행합니다.

마지막 SQL은 익명·일반 사용자에게 승인된 장소 조회와 대기 장소 접수만 허용합니다. 기존 장소 테이블의 RLS를 활성화하고 직접 수정·삭제 권한을 제거하므로, 다른 앱도 같은 테이블을 사용한다면 정책을 확인한 후 적용합니다. 기존 정책은 삭제하지 않습니다.

## 2. 서버 비밀번호 설정

Supabase 대시보드 → Edge Functions → Secrets에서 다음 항목을 저장합니다.

- Name: ADMIN_PASSWORD
- Value: 선생님께 받은 비밀번호

로컬 .env/.env.local에 넣는 것만으로 Supabase에 반영되지 않습니다. 새 프런트엔드를 배포한 뒤 로컬 및 Vercel의 VITE_ADMIN_PASSWORD는 삭제합니다. 서버 역할 키를 VITE_ 변수에 넣지 않습니다.

## 3. 화면에서 함수 배포

1. Edge Functions → Deploy a new function → Via Editor를 선택합니다.
2. 함수 이름을 admin-tools로 정합니다. 이미 있으면 해당 함수의 Code 탭에서 수정합니다.
3. supabase/functions/admin-tools 폴더의 파일 4개를 동일한 이름으로 등록합니다. index.ts 하나만 붙여넣으면 import 오류가 납니다.
   - index.ts
   - http.js
   - handler.js
   - validation.js
4. Deploy function 또는 Deploy updates를 누릅니다.
5. 함수 Settings에서 Verify JWT(레거시 JWT 검사)를 끕니다. 이 함수는 각 요청의 x-admin-password를 서버 Secret과 직접 비교합니다. 이 검증 코드를 제거하면 안 됩니다.

현재 main의 구버전 함수를 먼저 배포한다면 해당 폴더의 index.ts와 handler.js 두 파일을 사용합니다. 이 PR 병합 후에는 새 파일 4개로 다시 배포합니다.

## 4. 동작 확인

함수 화면의 Test에서 POST를 선택합니다.

- Header: x-admin-password = 설정한 비밀번호
- Body: {"action":"check-admin"}
- 기대 결과: HTTP 200, {"ok":true}

비밀번호를 틀리게 넣거나 헤더를 빼면 HTTP 401이어야 합니다. check-admin은 새 버전에만 있으므로 구버전 함수 테스트는 {"action":"list-change-requests","page":0}를 사용합니다.

새 프런트엔드 배포 후 관리자 로그인, 장소 수정·승인·삭제, 공지 저장, 수정 요청 처리를 확인합니다. 장소 권한 SQL 적용 후 일반 방문자는 승인된 장소만 보고, 새 장소는 대기 상태로 접수돼야 합니다.

## CLI로 배포하는 경우

~~~sh
npx supabase login
npx supabase functions deploy admin-tools --project-ref <프로젝트 ID>
~~~

프로젝트 ID는 프로젝트 URL의 https://<프로젝트 ID>.supabase.co 부분입니다. 비밀번호는 명령어에 쓰지 않고 대시보드 Secrets에서 설정해도 됩니다. supabase/config.toml의 함수 설정이 배포에 적용됩니다.

## 참고

- 공지 조회 실패 시 초기 공지를 표시합니다. 오늘 하루 보지 않기는 기기 현지 날짜 기준입니다.
- 수정 요청은 공개 접수만 허용하고, 관리자 목록은 50건씩 조회합니다. 처리 완료는 장소 정보를 자동 변경하지 않습니다.
- 기존 place.category에 CHECK/ENUM 제한이 있다면 맛집 허용 여부를 확인합니다.
- 공유 비밀번호 방식은 개인별 감사 기록이나 로그인 시도 횟수 제한을 제공하지 않습니다. 운영 규모가 커지면 별도 인증을 검토합니다.
- 자동 테스트는 외부 DB 대신 모의 응답을 사용합니다. 실제 배포 검증은 위 순서대로 별도 진행합니다.

공식 안내: [Dashboard 배포](https://supabase.com/docs/guides/functions/quickstart-dashboard), [Secrets](https://supabase.com/docs/guides/functions/secrets)
