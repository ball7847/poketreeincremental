# PokeTree 개발가이드

## 문서 구조
- [pokemon-unlocks-14.md](pokemon-unlocks-14.md) — **확정 14종 등장 조건**, 누적 GP/복합 조건/체인 해금 및 테스트
- [implementation-v0.4.md](implementation-v0.4.md) — LL 합연산·IR 1km·전체 전환형 탭·실험 가격 재보정
- [implementation-v0.3.md](implementation-v0.3.md) — 현재 실제 구현/실험 수치/미구현 명세
- [game-design.md](game-design.md) — 사용자 확정 게임 규칙, 미확정 항목, 폐기된 구 기획 (v0.6)
- [pokemon-arrival.md](pokemon-arrival.md) — **확정** 포켓몬 유입 60초→10km에서 1초, 무제한 개체 수, 가중치·유입 타이머 계약
- [root-level-costs.md](root-level-costs.md) — **확정** Root Level(RL) GP/풀 에너지 결합 구매 경계
- [pokemon-conditions.md](pokemon-conditions.md) — 포켓몬별 다양한 등장 조건의 선언형 데이터 설계 **제안**
- [energy-production.md](energy-production.md) — 타입 에너지 개체당 생산, 복합타입, 곱연산 확정 명세
- [development-readiness.md](development-readiness.md) — 플레이 가능한 개발 초안 착수 가능 여부
- [first-balance-v0.2.md](first-balance-v0.2.md) — **역사적 기록 (현재는 폐기된 TL10 시간 목표)**
- [first-balance-v0.1.md](first-balance-v0.1.md) — 이전 실험 수치, 비교 기준 보존
- [architecture.md](architecture.md) — 실제 웹게임 기술 구조·수치 처리·저장 설계
- [handoff.md](handoff.md) — 현재 구현/미구현 현황 및 다음 작업

## 우선 적용할 확정 규칙
- 메인 재화 **성장력** → **나무레벨** (성장력 생산 증가) 및 **나무 잎 강화** (성장력을 소비해 생산량 증가).
- **RL = Root Level**. 목표 GL1~19 GP만 소비, **GL20부터 GP + 풀 에너지**, GL20 추가 비용 **풀 에너지 10**. 이후 가격 공식 미정.
- **영향력은 km 반지름**; 포켓몬 개체 수는 **상한 없음**, 영향력이 커지면 **유입 간격이 지수적으로 단축**. 기본 60초, 10km에서 1초.
- 포켓몬은 모두 **「영향력 안의 포켓몬」**으로 통합 관리. **레벨·진화 없음.**
- 타입 에너지는 **해당 타입 개체 수 × 적용 버프 전체 곱연산**이며 복합타입은 각 타입에 1인분씩 기여.
- **포켓몬 추첨 가중치:** 0마리=1, 1마리=2, 2마리=5, 이후 5+floor(sqrt(n−2)). 후보 0종이면 유입 타이머 정지, IR 변경시 경과시간 보존.
- **모든 포켓몬 종마다 다양한 개별 등장 조건** 존재. 나무/뿌리레벨, 반지름, 지역 해금, 타 포켓몬 개체 수 등을 조합 가능하도록 설계.
- 지역은 포켓몬 배치/서식용이 아니라 **전역 버프 + 포켓몬 등장 조건의 참조 대상**. 일정 km에서 무작위로 해금하며 한 회차 내 중복 없음.
- 환생: 나무가 씨앗으로 돌아가 바람에 실려 새로운 곳에서 발아. 현재 회차 성장·개체·지역은 초기화.

## 상태 구분
- **확정:** 사용자가 직접 지정한 규칙.
- **제안/미확정:** 영향력 공식, km 기준, 비용/생산량, 버프 개별 수치(곱연산 자체는 확정), 포켓몬 정착 속도, 환생 영구 보상.
- **시연용 구현:** 기존 v0.2 GP/TL/LL·영향력 미리보기, 실험 비용·배율. RL 구매·포켓몬 유입은 아직 미구현.
- **마이닝 결과:** `ball7847/incrementalheesoo`의 제한된 원본 구간 증거만 참조. 새 게임의 전체 밸런스가 검증된 것은 아님.

기획 문서의 확정 요구사항은 웹게임에 구현되었다는 뜻이 아니다.
