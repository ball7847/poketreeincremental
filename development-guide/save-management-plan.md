> **구현 상태 (2026-12-17):** 아래 내용은 초기 설계안이며, 로컬·클립보드·TXT 저장/불러오기가 실제 게임에 구현되었습니다. 최신 사용법과 구현 경계는 [save-management-implementation.md](save-management-implementation.md)를 우선 참조하세요. 코드/파일 공통 포맷은 `POKETREE4:` 접두어와 Base64 인코딩 UTF-8 JSON입니다.

# 세이브 관리 확장 구현 준비 — 2026-12-17

## 현재 상태(실제 코드 확인)
- `web-game/src/game.js`: `SAVE_VERSION=4`, `serialize(state)`는 JSON 문자열을 생성; `deserialize(json)`은 v1~v4 읽기 지원. 현 상태: growth/lifetime, tree/leaves/root, pokemon, 18 타입 energy, arrivalElapsed, regions(현재 []만), autoBuy.
- `web-game/src/main.js`: localStorage 키 `poketree.incremental.demo.v1`; 시작 시 로드; 수동 저장/15초마다 자동 저장; 초기화는 confirm 후 localStorage 덮어쓰기.
- `web-game/index.html`: 상단 ⚙ 설정 모달에 '지금 저장', '테스트 초기화'만 존재.
- `LargeNumber` 문자열(초대형 수 포함)의 직렬화 형태 보존 필수.
- **이번 문서는 설계 준비일 뿐 실제 UI/저장 로직 변경 없음.**

## 요구 기능 6개
1. Base64 세이브 코드 **복사**: `serialize(state)`의 UTF-8 JSON을 Base64로 인코딩; 복사 성공/실패 안내, 클립보드 사용이 불가능하면 선택 가능한 텍스트 영역으로 대체.
2. Base64 세이브 코드 **붙여넣기 불러오기**: 입력창에 붙여넣고 '검증' → 정상일 때만 '현재 진행 교체' 확인. 공백·줄바꿈 허용 여부/접두어 포맷은 구현 단계에서 일관성 있게 정의.
3. 텍스트 파일 **내보내기**: UTF-8 `.txt` 다운로드. 파일 내용으로 동일한 Base64 세이브 코드 사용하면 복사/붙여넣기와 완전 호환; `PokeTree_Save_YYYYMMDD_HHMMSS.txt` 등 로컬 시간 파일명.
4. 텍스트 파일 **불러오기**: `.txt` 선택/드래그 지원 검토; 크기 상한 확인 후 UTF-8 읽기; 코드 붙여넣기와 동일한 검증·교체 경로.
5. **로컬 저장**: 현재 localStorage 저장 키와 자동저장 유지. 가능하면 수동 저장 표시와 마지막 성공 저장 시각을 UI에 표시(시각 저장은 메타데이터로 별도 관리).
6. **로컬 불러오기**: localStorage에서 저장된 원본을 읽되, 메모리의 현재 진행을 바로 덮지 말고 검증·교체 확인 경로를 거침. 브라우저 저장공간이 삭제되면 복원할 수 없으므로 파일/코드 백업을 권장.

## 제안 구현 구조
- `web-game/src/save-code.js`(신규): `encodeSaveCode(serializedJson)`, `decodeSaveCode(code)`, `validateImportedState(serializedJson)`; 단일 왕복 변환 규약. 원본 JSON에 UTF-8 문자열이 포함될 수 있으므로 단순 `btoa(json)` 방식 금지. 버전식별 접두어, 체크섬 여부는 추후 기술적 선택(보안·위변조 방지로 오인 금지).
- `web-game/src/save-management.js`(신규 UI/로컬 상호작용): Blob·URL 다운로드, FileReader/File.text(), clipboard, localStorage 호출과 사용자 피드백. 브라우저/파일 API는 수치 엔진으로 옮기지 않음.
- `web-game/src/game.js`: **저장 포맷 v4 불필요하게 변경하지 않기**. 모든 불러오기는 `deserialize()` 호출 후 정상 게임 상태만 반환.
- `web-game/index.html`의 ⚙ 모달: 코드 복사·붙여넣기, TXT 내보내기·가져오기, 로컬 저장·불러오기, 초기화의 그룹형 UI. 모바일에서 닫기 버튼과 파일 선택이 가려지지 않도록 크기/스크롤 제어.
- 단일 적용 함수 `applyImportedState(validated, source)`를 통해 작업: (1) 입력 검사 (2) 기존 state 임시 스냅샷 (3) 사용자 확인 (4) 로컬 저장 성공을 확인한 후 (5) state 교체·화면 갱신·모달 닫기. 저장 실패 시 state를 교체하지 않고 오류 표시.
- `deserialize` 검증 강화 검토: 타입별 에너지의 누락/음수/과대 길이, 포켓몬 개체 수 제한, boolean autoBuy 키, regions 배열, 숫자 파싱 예외, 비정상 대형 입력, 새 버전 거부. 기존 v1~v4 호환 테스트 필수.

## 보안·호환성
- Base64는 **인코딩이며 암호화·무결성 보증이 아님**. 외부 공유 시 세이브는 임의 수정 가능하다는 경고.
- `localStorage`는 같은 브라우저/동일 origin에서만 유지; 별도 기기 동기화 불가. 브라우저 데이터 초기화·시크릿 모드 데이터 소실 경고.
- 취소·검증 실패·디스크 공간 부족·클립보드 거부·파일 읽기 오류에는 현재 게임/세이브를 절대 변경하지 않음.
- 파일 확장명 검사만 믿지 말고 데이터 크기·형식 검사. 권장 초기 파일/입력 크기 상한과 최대 종별 개체 수는 구현 전 명시.
- 저장 시 자동구매 진행 등 게임 tick과 경합하지 않도록 입력 검사 시점과 적용 시점을 분리하고 동기적으로 최종 확정 상태를 교체.

## 테스트 및 검증 계획
1. Node unit: ASCII/한글 UTF-8/Base64 왕복; v1~v4 마이그레이션; 대형수(1e1000, ee notation), 누락/손상/허위 스키마/초과 크기 거부; 파일·코드 동일 콘텐츠.
2. Node state: GP/levels/pokemon/energy/arrivalElapsed/autoBuy 정확한 roundtrip; 실패 시 원본 상태 불변.
3. Playwright Chromium: 설정 모달 진입; 코드 복사/붙여넣기; TXT 다운로드·업로드; 로컬 저장·불러오기; 확인/취소; 포켓몬 탭 잠금/해금 연동; 자동구매 상태 복원; 모바일 390×844.
4. CI: `npm test`, `npm run simulate`, `npm run build`, `npm run test:browser`; main 배포와 GitHub Pages 실제 확인.
5. 문서: 사용법, 수동 백업 안내, 저장 스키마 버전, 실패 처리, 인수인계 갱신.

## 미확정·선택 제안
- TXT 파일은 **Base64 코드 그대로 저장**하는 안 권장(복사·파일 완전 호환). 사람이 읽는 JSON TXT를 원한다면 별도 내보내기 옵션으로 추가 설계.
- 여러 로컬 저장 슬롯은 현재 요청의 필수 조건으로 보지 않음. 기존 로컬 단일 슬롯 유지 권장; 추가 슬롯은 별도 승인.
- 저장 파일 체크섬은 실수로 훼손된 데이터 확인에는 도움되나 의도적 조작 방어가 아님. 현재 필수 구현 조건 미확정.

## 승인 상태
요구 기능: 사용자 요청 확인. 세부 설계는 **제안/구현 준비 단계**. 이번 커밋은 문서만 변경하고 게임 구현은 변경하지 않는다.
