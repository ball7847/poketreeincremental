# PokeTree AI 개발 규칙

1. 개발 대상은 **이 저장소**이다. 옛 RPG `ball7847/poketree` 및 연구 저장소 `ball7847/incrementalheesoo`를 임의 변경하지 않는다.
2. `web-game/`은 실행 코드, `development-guide/`는 설계 근거·확정 여부·인수인계를 관리한다.
3. 최신 기획은 [development-guide/game-design.md](development-guide/game-design.md)이며 포켓몬 등장 조건의 구현 제안은 [development-guide/pokemon-conditions.md](development-guide/pokemon-conditions.md)에 있다.
4. **GP=Growth Points, TL=Tree Level, LL=Leaf Level, RL=Root Level**(Ground 아님). TL/LL은 GP로 구매. RL은 목표 1~19까지 GP, **GL20 목표 구매(GL19→20)부터 GP에 풀 에너지 추가**; 목표 GL20의 추가 풀 에너지 가격은 **10**. GL21 이후 정확한 추가 가격은 미확정. 자세한 내용은 [root-level-costs.md](development-guide/root-level-costs.md).
5. 핵심 고정 규칙: 영향력 **반지름 km**, 포켓몬은 **전역 「영향력 안의 포켓몬」 종별 개체 수**, **개체 수 상한 없음**, **개별 레벨/진화 없음**. 지역은 전역 버프/등장 조건이며 지역별 포켓몬 배치를 구현하지 않는다. 기존 임시 면적 기반 수용량은 정식 게임 규칙이 아니다.
6. 모든 포켓몬 종에 등장 조건 데이터가 필요하다. 나무/뿌리레벨, 영향력, 지역 해금, 다른 종의 개체 수 등 다양한 조건 조합을 지원하도록 설계한다.
7. 포켓몬은 기본 **60초마다 1마리** 유입하며 영향력이 증가하면 간격이 **지수 감소**, **10km에서 1초 간격**. 후보 0종이면 유입 타이머가 진행하지 않고, 영향력 변경시 **경과 초 보존**. 가중치 n=0→1, n=1→2, n=2→5, n>2→5+floor(sqrt(n−2)); 가중치/전체 후보 가중치로 추첨. [pokemon-arrival.md](development-guide/pokemon-arrival.md) 참조.
8. 타입별 에너지/초는 그 타입의 전체 포켓몬 개체 수 × 모든 적용 버프의 곱. 복합타입은 두 타입 각각에 1인분(기본 1/초씩). [energy-production.md](development-guide/energy-production.md)를 참조.
9. 환생 시 회차 진행(재화/강화/영향력/지역/포켓몬 수)은 초기화. 영구 보상/메타 상태는 아직 미확정.
10. 사용자가 승인하지 않은 비용·버프·공식·환생 보상·포켓몬 등장 조건의 개별 수치를 **확정하지 않는다**. 문서의 가상 예시는 구현 데이터로 자동 전환하지 않는다.
11. 시연용 수치, 원본 마이닝 증거, 신규 설계 가설, 시뮬레이션 검증을 반드시 구별한다.
12. 게임 재화·생산량·가격은 `LargeNumber`를 사용한다. `Number` 변환으로 재화를 누적하거나 비교하지 않는다. 지원 범위 초과, 무한대/NaN/저장 손상을 감지한다.
13. UI, 수치 엔진, 게임 상태, 저장 기능을 분리한다. 구매/생산/저장/복원은 상태 기준으로 처리하고 변경 시 테스트를 추가한다.
14. 브라우저 저장 데이터는 불신 입력으로 검증한다. 변경 후 README·개발가이드·인수인계를 갱신한다.

15. v0.4: LL 보너스는 단계당 **+35%p를 합산**해 (1+0.35×LL)로 처리한다. TL20·RL20 기준 IR=1km를 보장한다. 스크롤 기반 단일 페이지 대신 탭별 뷰 전환 및 포켓몬/에너지 페이지네이션을 사용한다. 조정된 TL/LL 가격 수치는 실험용이다.
