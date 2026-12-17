# 2026-12-17 TL GP 생산·가격 공식 개정 / 모든 강화 비용 내림

## 승인 및 게임 구현 규칙
- TL=0 기본 GP/초는 **0**. 새 게임 최초 GP 10 지급, TL0→TL1 GP 비용 10.
- **TL 기본 생산량** (TL = L >=1): `L × (2^L − L^1.1)` GP/초.
- LL 보너스는 기존대로 레벨당 **+12%p 합연산**: `base × (1+0.12×LL)`.
- 포켓몬의 GP 증가 효과는 기존대로 별도 합산 배율: `base × (1+0.12×LL) × (1+sumPokemonGpIncrease)`.
- **TL L→L+1 GP 비용**: `floor(10 × 3.5^L)`.
- **LL·RL GP 비용**: 기존 임시 곡선 유지하되 **구매 가격을 내림**: LL `floor(80×1.85^L×1.01^(L²))`, RL `floor(12×1.42^L×1.01^(L²))`.
- **포켓몬 GP 비용 감소**: 모든 해당 곱연산 할인을 적용한 **최종 GP 구매 가격에서 내림**. 할인 이전 내림 및 이후 내림은 본 게임의 실험 공식에서 약간의 차이를 낼 수 있음.
- **TL/LL/RL 타입 에너지 비용**: 목표 20부터 기존 실험식 `10×1.5^(목표레벨−20)`; 전체 강화 비용 내림 정책에 따라 **최종 타입 에너지 비용도 내림**. 에너지 종류는 TL 노말, LL 풀, RL 땅이며 수치 자체는 미확정 임시 계수.
- GP 생산량·보유 GP는 소수점 유지하며, **비용만** 내림한다. 세이브 포맷 v4와 저장 키는 변하지 않는다.
- RL 영향력 계산 방식은 아직 기존 `sqrt(0.12+0.014 TL+0.025 RL+0.00025 TL RL)` 사용. 이전에 논의한 **시간에 따라 누적되는 영향력**은 이번 경제 변경에 포함하지 않았다.
- 비용/생산 수치는 `LargeNumber` (break_eternity.js)을 통해 계산. 매우 높은 자릿수에서는 해당 라이브러리의 유효 정밀도 한계가 적용된다.

## 공식 변경 범위
- `web-game/src/balance-config.js`: TL 비용 배율 3.5; 생산 base 2; 보정 지수 1.1.
- `web-game/src/balance-model.js`: TL 새 GP/s, TL 비용, LL/RL 가격 내림.
- `web-game/src/large-number.js`: `floor()` 추가.
- `web-game/src/game.js`: 포켓몬 할인 반영한 최종 GP/에너지 비용 내림.
- `tools/simulate-initial-balance.mjs`: 동일한 실제 JS 모델 함수 사용, 공식 자동 반영.
- 회귀 테스트: `tests/tl-new-economy.test.js` 및 기존 `tests/game.test.js`, `tests/pokemon-effects.test.js`.
- 과거 1.76/1.012 및 생산 `(TL+1)^1.35`은 **폐기된 역사적 실험값**이다.

## 다른 연구 저장소
- `ball7847/incrementalheesoo/integrations/poketree`은 별도 스냅샷 기반. 이 게임의 공식 변경이 해당 저장소 Python 모델에 자동 적용되었거나 동등성 검증이 끝났다고 주장하지 말 것. 스냅샷/모델 교차 확인은 별도 작업.
