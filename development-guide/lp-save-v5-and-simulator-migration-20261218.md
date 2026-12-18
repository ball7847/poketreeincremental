# LP 저장 v5 및 시뮬레이터 완전 변경 — 2026-12-18

## 공식 재화 및 기능
- **생명력(LP, Life Points)**: 예전 성장력(GP)과 1:1 동일. 시작 10 LP, TL0 생산 0 LP/초. 게임 가격·생산·포켓몬·타입 에너지 규칙 변경 없음.
- 환생 시스템 이름 **환생**, 환생 재화 **생명의 정수(LE)**, 영구 강화 메뉴 **씨앗 강화**. 이름은 확정됐지만 환생 조건, LE 획득/소모 규칙, 씨앗 강화 효과 및 비용은 미확정이므로 실제 기능/세이브 잔액은 **추가하지 않음**.

## 세이브 포맷 v5 (정식 현재형)
- 기존 세이브 **버전4 → 버전5**로 올림.
- 외부 JSON 필드 **`growth` → `life`**, **`lifetime` → `lifetimeLife`** 변경. 수치 비율 1:1이며 소수/거대수 표현, 기존 생산량/강화 비용 모두 불변.
- `levels`, `pokemon`, `energy`, `arrivalElapsed`, `regions`, `autoBuy`, `balanceId` 변경 없음. 기존 세이브의 숫자를 임의로 새로 지급하거나 리셋하지 않음.
- v1·v2·v3·v4 세이브 불러오기를 계속 지원: 이전 `growth`, `lifetime` 데이터를 런타임 리소스로 복원하고, 이후 저장하면 자동으로 v5 `life`, `lifetimeLife`로 출력.
- 로컬 저장 키 `poketree.incremental.demo.v1` **유지**(기존 브라우저 저장 데이터 자동 읽기). 구버전 저장 코드 `POKETREE4:` **가져오기 지원**, 새로운 클립보드/파일 내보내기는 **`POKETREE5:`** 사용. 구버전 코드로 불러온 뒤 다시 내보내면 v5 코드로 발급됨.
- 게임 루프의 `state.growth`, `state.lifetime`, 구매비용 내부 `fee.growth`, 포켓몬 내부 `gpIncrease` 등은 **기존 엔진 내부 API**를 보존한다. 저장 JSON과 시뮬레이터 공개 결과에는 LP 이름 사용. 이는 저장 파일 / 엔진 간 경계를 명시한 선택이며, 실제 계산 단위는 모두 LP.
- v5 저장에 `essence`나 씨앗 강화 값은 **만들지 않음**. 승인되지 않은 보상/가격/효과를 임의 생성하지 않기 위함.

## 현재 v5 예시
```json
{
  "version": 5,
  "balanceId": "poketree-experimental-0.4",
  "life": "10",
  "lifetimeLife": "0",
  "levels": {"tree": 0, "leaves": 0, "root": 0, "stem": 0},
  "pokemon": {},
  "energy": {"normal": "0"},
  "arrivalElapsed": 0,
  "regions": [],
  "autoBuy": {"tree": false, "leaves": false, "root": false, "stem": false}
}
```
위 예시의 `energy`는 간략화해 노말 타입만 기재한 **구조 설명용**이다. 실제 세이브는 기존 18개 타입을 모두 저장한다.

## 시뮬레이터와 분석기 변경
- `tools/simulate-initial-balance.mjs`, `simulate-tl10-optimal.mjs`, `simulate-tl20-integrated.mjs`, `simulate-tl20-batch.mjs`, `analyze-tl20-timewalls.mjs`, `analyze-tl23-timewalls.mjs`, `analyze-tl32-timewalls.mjs` 전체 확인.
- 스냅샷 필드 `GP` / `GPperSecond` → `LP` / `LPperSecond`.
- 강화 구매비용 `GPcost` → `LPcost`, 강화 전 생산량 `GPperSecondBefore` → `LPperSecondBefore`.
- 타임월 `gpShort` / `gpBlockedSeconds` / `GPBlockedSeconds` → `lpShort` / `lpBlockedSeconds` / `LPBlockedSeconds`.
- 나머지 시뮬레이터 경로의 자원 표시는 LP로 변경. TL10 최적화 탐색의 상태 리소스 이름 `gp`도 `lp`로 변경.
- 이전 GitHub Actions 실험 결과에는 **과거 GP JSON 키가 남아 있다**. 현재 계산과 단위가 같지만 과거 실험 산출물을 수정하지 않는다. 신규 실행 시 LP JSON 키를 사용하므로 과거 자동 분석/외부 스크립트가 그 필드를 읽는다면 신규 이름으로 수정해야 한다.
- 실제 경제 엔진 수치나 포켓몬 무작위 유입 난수 알고리즘은 수정하지 않았으므로 동일 시드·전략의 계산 수치는 변경되지 않아야 한다(회귀검증 대상).

## 1차/2차 검증
1. `npm test`: v1-v4 저장 파일 마이그레이션, v5 저장 포맷, LP/구버전 저장 코드, 41종 포켓몬 상태 및 게임 가격 보존, TL20 시뮬레이터 LP 출력 단위 테스트.
2. `npm run simulate` / `npm run build`: 재화 증가·빌드 무결성.
3. `npm run audit:terminology`: 별도 정적·빌드 검사.
4. `npm run test:browser`: 구세이브 자동 로드 및 v5로 저장, 화면·포켓몬·자동화 유지.
5. TL20·TL23·TL32 분석기를 실 구동하여 새 LP 키가 일관되게 출력되는지 확인. 위 스크립트들 실행은 과거 기존 세이브와 별도이며 게임 사용자 데이터에 손대지 않는다.

**참고:** 이 문서가 기존 `terminology-life-reincarnation-20261218.md`의 '세이브 v4 내부 필드 유지' 서술보다 최신이며 최종 기준이다. 기존 옛 보고서의 GP는 이 당시의 **LP와 같은 양**을 뜻한다.
