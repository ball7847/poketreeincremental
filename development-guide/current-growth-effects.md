# 2026-12-17 LL 12% 및 TL·LL·RL 현재 효과 표시

## LL 규칙 (사용자 승인)
- 잎레벨 1당 기본 LP 생산에 **+12%p** 합산. LL n의 기본 LP 증가 배율은 `1 + 0.12 × n`.
- 예: LL0 +0%(×1), LL1 +12%(×1.12), LL5 +60%(×1.6), LL10 +120%(×2.2), LL20 +240%(×3.4).
- TL0에서는 기본 LP 생산이 0이므로 LL을 올려도 실제 LP/s는 0이다. TL>=1의 기존 수치 공식은 유지한다.
- 포켓몬 LP 증가 효과(+10%, +15%, +20%)는 기존 별도 연산과 순서 유지. LL UI의 +%는 **LL만의 누적 증가분**, LP/초 절대 증가 표시는 포켓몬 버프를 제외한 기본 TL 생산량 기준이다.
- 기존 LL +35%p는 폐기(과거 기록에서만 유지).

## 성장 카드의 실시간 정보
- **TL**: `기본 LP 생산: X LP/초` → `growthPerSecond(TL,0)` (LL·포켓몬 추가 효과 제외).
- **LL**: `현재 LP 증가: +Y% (+X LP/초)` → `Y=100×0.12×LL`, `X=growthPerSecond(TL,0)×0.12×LL`. 부가 버프와 분리된 순수 LL 효과.
- **RL**: `현재 영향력 증가: +X km` → 같은 TL에서 `RL=현재 값`일 때의 반지름 − `RL=0`일 때 반지름. 망키를 보유한 경우 동일한 +5% 반지름 증가 보너스를 두 값에 모두 적용하므로 실효 기여도 표시.
- 각 값은 구매·로드·초기화·자동구매 후 실시간 UI 갱신. 숫자 표시는 TL/LL은 LargeNumber 포맷, RL은 소수점 이하 5자리.

## 기존 RL 공식 (변경하지 않음)
```
baseRadiusKm(TL,RL) = sqrt(0.12 + 0.014×TL + 0.025×RL + 0.00025×TL×RL)
effectiveRadiusKm = baseRadiusKm × (1+influenceIncreaseFromPokemon)
```
- RL **한 레벨당 고정 km/% 증가가 아님**. 같은 TL에서 RL +1은 반지름 제곱에 `0.025+0.00025×TL`을 추가하며, km 증가량은 현재 반지름에 따라 변한다.
- TL0 RL0→1: sqrt(.145)-sqrt(.12)=0.0343784936 km.
- TL20 RL0→1: sqrt(.43)-sqrt(.4)=0.0232883220 km.
- TL20 RL19→20: 1-sqrt(.97)=0.0151142198 km.
- TL20 RL0→20: 1-sqrt(.4)=0.36754446797 km.
- TL20 RL20에서 망키가 없으면 최종 반지름 정확히 1 km. 수치 밸런스 RL 공식은 사용자 요청 없이 변경하지 않는다.

## 구현/테스트
- `web-game/src/balance-config.js`: LL 단위 추가 배율 `0.12`.
- `web-game/src/game.js`: LL 안내 문구.
- `web-game/src/main.js` + `style.css`: 3개 성장 카드 현재 효과 텍스트.
- `tests/balance-target.test.js`, `tests/growth-contribution.test.js`, `browser-tests/ui.spec.js`: 공식·표시 회귀검증.
- 세이브 버전 v4, 포켓몬 등장 규칙, 영향력 공식, 연구용 Python 시뮬레이터는 불변. 이 코드의 JS 초반 시뮬레이터는 같은 `balance-model.js`를 참조한다.
