# PokeTree — 세계수의 영역

인간이 없는 포켓몬 세계에서 나무가 세계수로 성장하는 방치형 증분 게임입니다.

> **기획 규칙과 웹게임 구현은 구분**합니다. 현재 웹게임은 성장력, 나무레벨, 잎 강화와 영향력 수치 미리보기가 동작합니다. 수치는 테스트 목적이며 포켓몬·지역·뿌리 구매는 미구현입니다.

## 구성
- [web-game/](web-game/) — 게임 소스·UI
- [development-guide/](development-guide/) — 최신 기획 v0.4, 포켓몬 등장 조건 설계, 기술 구조·인수인계
- [tests/](tests/) — 수치·경제·저장 테스트

## 현재 기획 핵심
- **성장력**으로 **나무레벨**과 **나무 잎 강화**를 올려 생산력을 높인다. **뿌리레벨**은 특정 타입 에너지를 소비한다.
- 나무·뿌리·다른 요소가 **영향력 반지름(km)** 확장에 기여하며, 원형 영향 면적에 따라 포켓몬 개체 수가 증가한다.
- 포켓몬은 모두 **「영향력 안의 포켓몬」**으로 통합 관리하고, **레벨·진화 없이 종별 개체 수만** 보유한다. 타입 에너지/초는 해당 타입 포켓몬 수 × 적용되는 버프들의 곱이고 복합타입은 각 타입에 1인분씩 기여한다.
- **모든 포켓몬 종별 다양한 등장 조건**(나무레벨, 영향력, 지역 해금, 다른 포켓몬 N마리 등)을 설정한다.
- 일정 km마다 **중복 없는 랜덤 지역**을 해금한다. 지역은 특정 포켓몬/타입에 적용되는 **전역 버프**이자 일부 포켓몬의 등장 조건이지, 별도 서식 공간이 아니다.
- 환생은 씨앗이 되어 바람에 날려 새 장소에서 발아하며 현재 회차 진행을 초기화한다. 영구 보상은 미확정.

자세한 확정/미확정 구분은 [게임 기획](development-guide/game-design.md)과 [포켓몬 조건 명세](development-guide/pokemon-conditions.md) 참고.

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
