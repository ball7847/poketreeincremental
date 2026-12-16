# PokeTree — 세계수의 영역

인간이 없는 포켓몬 세계에서 나무가 세계수로 성장하는 방치형 증분 게임입니다.

> **기획 규칙과 웹게임 구현은 구분**합니다. 현재 웹게임에는 GP/TL/LL, **RL1~20 구매**, 테스트용 포켓몬 6종 유입과 18타입 에너지 생산·저장이 구현되었습니다. 종별 등장 조건은 실험용이며 지역 추첨·환생·RL21 이상은 미구현입니다.

## 구성
- [web-game/](web-game/) — 게임 소스·UI
- [development-guide/](development-guide/) — 최신 기획 v0.6, 포켓몬 등장 조건 설계, 기술 구조·인수인계
- [tests/](tests/) — 수치·경제·저장 테스트

## 현재 기획 핵심
- **GP(성장력)**로 **TL(나무레벨)**, **LL(잎레벨)**을 강화한다. **RL(Root Level, 뿌리레벨)**은 목표 19까지 GP, **목표 GL20부터 GP + 풀 타입 에너지** 소비(목표 GL20 풀 에너지 **10**).
- 나무·뿌리·다른 요소가 **영향력 반지름(km)** 확장에 기여한다. **포켓몬 개체 수 상한 없음**. 기본 60초마다 1마리 유입되며 반지름에 따라 지수 가속되어 **10km에서 초당 1마리**가 목표다.
- 포켓몬은 모두 **「영향력 안의 포켓몬」**으로 통합 관리하고, **레벨·진화 없이 종별 개체 수만** 보유한다. 타입 에너지/초는 해당 타입 포켓몬 수 × 적용되는 버프들의 곱이고 복합타입은 각 타입에 1인분씩 기여한다.
- **포켓몬 유입 추첨 가중치**는 개체 수 0→1, 1→2, 2→5, 3 이상→5+floor(sqrt(n−2)); 등장 가능 종 0종이면 유입 타이머 정지, 영향력 변경 시 타이머 경과시간 보존.
- **모든 포켓몬 종별 다양한 등장 조건**(나무레벨, 영향력, 지역 해금, 다른 포켓몬 N마리 등)을 설정한다.
- 일정 km마다 **중복 없는 랜덤 지역**을 해금한다. 지역은 특정 포켓몬/타입에 적용되는 **전역 버프**이자 일부 포켓몬의 등장 조건이지, 별도 서식 공간이 아니다.
- 환생은 씨앗이 되어 바람에 날려 새 장소에서 발아하며 현재 회차 진행을 초기화한다. 영구 보상은 미확정.

자세한 확정/미확정 구분은 [게임 기획](development-guide/game-design.md), [포켓몬 유입 명세](development-guide/pokemon-arrival.md), [RL 비용 명세](development-guide/root-level-costs.md), [포켓몬 조건](development-guide/pokemon-conditions.md) 참고.

## 실행
Node.js 22 이상:
```sh
npm install
npm test
npm run simulate
npm run build
python -m http.server 8000 -d dist
```
브라우저 `http://localhost:8000/`. GitHub Actions에서 테스트/빌드 아티팩트를 생성합니다.

## 수치 엔진
`break_eternity.js@2.1.3`를 사용하는 [LargeNumber 어댑터](web-game/src/large-number.js)로 `1e1000`, `ee1000`, `eee1000` 등 계층형 값을 다룹니다. 임의 정밀도 엔진은 아닙니다. [기술적 제약](development-guide/architecture.md).

## 저장소 구분
- 이 게임: `ball7847/poketreeincremental`
- 이전 RPG: `ball7847/poketree` (미변경)
- 마이닝/밸런싱 연구: `ball7847/incrementalheesoo` (참조)

## 개발 초안 착수
기술적 착수는 가능하며 정식 밸런스 수치는 미확정입니다. [개발 착수 판단](development-guide/development-readiness.md) · [타입 에너지 규칙](development-guide/energy-production.md).

## 실험용 초기 수치 및 모바일 UI (v0.2)
[나무레벨 10 게임시간 5분 밸런싱·모바일 UI 변경](development-guide/first-balance-v0.2.md). ROI-affordable 구매 정책에서 **299.75초(목표 300초, 오차 0.25초)**로 테스트 통과. 앱 UI는 모바일 우선 반응형 구조와 하단 탐색을 사용하며, 실제 모바일 기기 실측 검증은 별도 필요.

### 이전 밸런스 기록 (v0.1)
[첫 밸런스 표·계산 공식·정책 비교](development-guide/first-balance-v0.1.md). `web-game/src/balance-config.js`에서 한 번에 조정 가능. 나무/잎 강화는 웹게임에 반영, 뿌리·영향력·타입 에너지·지역은 수치 모델과 일부 미리보기만 구현. 수치는 **테스트용**, 완성된 밸런스가 아닙니다.

## 개발 버전 v0.3 (2026-12-16)
- 테스트용 포켓몬 6종의 유입, 종별 가중치, 60초 기본/10km에서 1초의 간격 공식, 타이머 정지와 경과시간 보존이 동작합니다.
- 타입 에너지 18종이 저장·생산됩니다. RL1~19는 GP, RL20은 GP와 풀 에너지 10을 요구합니다. GP 가격 공식은 실험용입니다.
- 기존 v1/v2 저장을 새 v3 형식으로 로드합니다. 지역 실제 목록·버프, 환생·자동화·오프라인 성장·RL21 이후는 미구현입니다.
- [상세 구현 상태](development-guide/implementation-v0.3.md).

## v0.4 화면·밸런스 (2026-12-16)
잎레벨은 단계당 **+35%p 합연산**(현재 실험값), TL20·RL20에서 영향력 **1km**, 화면은 **4개 전환형 탭**입니다. 포켓몬/에너지 목록은 페이지 넘기기로 확인합니다. TL10 약 300초 목표는 TL/LL 합성 구매 정책 기준으로 다시 보정했습니다. [변경 상세](development-guide/implementation-v0.4.md).
