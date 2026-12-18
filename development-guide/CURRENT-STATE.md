# PokeTree 현행 구현 기준 (2026-12-18, 영향력 v6)

> 이 페이지의 v6 항목이 최신이다. 저장 v5 및 과거 즉시 반지름/GP 연구 문서는 이력을 위한 보관본이며 현재 엔진 계산에 사용하지 않는다.

## 2026-12-18 최종 해금·영향력 보정
- TL0에서는 영향력 **0m**, 확장 속도 **0m/s**이며 시간 경과에도 영향력을 획득하지 않는다. TL1부터 확장을 시작한다. 저장 v1~v6에서 TL0과 저장된 영향력 값이 충돌하면 0m로 정규화한다.
- 잎레벨(LL)은 **TL2**에서 해금한다. 이전 TL5 해금 규칙은 폐기한다. RL TL10, SL TL20 해금은 유지한다.
- 이전 TL5 시뮬레이션 결과는 새 LL 해금 변경을 반영하지 않으므로 과거 기록으로만 사용한다.

## 영향력 시스템 v6
- 영향력은 m 단위 누적 거리이며 새 게임에서 0m로 시작한다. TL·RL 구매는 누적값을 변경하지 않고 이후 확장 속도만 높인다.
- 확장 속도 (m/s) = ratePower × (TL+1) × (RL+1) / (영향력m + 100). 기본 ratePower=8이고, 증가 속도는 TL/RL에 비례하고 영향력에 반비례하여 감소한다.
- 매 틱 해석적 적분으로 누적한다: sqrt((기존m+100)^2 + 2 × ratePower × (TL+1) × (RL+1) × 초) - 100. 틱 분할에 따른 오차를 최소화한다.
- TL10과 RL10을 **최초로 모두 만족한 시점**의 기존 거리로 ratePower를 1회 보정한다. TL·RL 및 영향력 보너스를 그대로 유지하면 **600초 뒤 영향력 1000m**에 도달하도록 기준 시나리오를 검증한다. 이후 강화/포켓몬 변화나 기존 영향력이 1000m 이상인 경우 실제 도달 시점은 달라질 수 있다.
- UI: 현재 영향력 m와 영향력 확장 +m/s만 표시한다. 영향 면적 계산·표시 및 반지름/km/km² 표기를 플레이어 UI에 넣지 않는다.
- 망키 해금 조건 1000m. 포켓몬 기본 유입은 0m에서 60초, 10000m에서 1초이며 그 이상 1초로 제한한다. 기존 유입 경과는 보존한다.
- 기존 41종 포켓몬·18종 에너지·LP 비용/생산 공식은 보존하며, 지역·환생 시스템은 아직 미구현이다.

## 정식 저장 규약 v6
- version=6, 접두어 POKETREE6:. life/lifetimeLife와 기존 성장 상태에 influenceMeters, influenceRatePower, influenceMilestone, playSeconds를 저장한다.
- POKETREE4: 및 POKETREE5: 코드를 포함한 v1~v5 저장 데이터는 수용한다. 기존 LP/포켓몬/에너지/자동화는 보존한다.
- 구형 저장에는 영향력 누적 이력이 없으므로 이전 즉시 반지름 공식의 해당 시점 결과를 미터로 변환하여 초기값으로 사용한다. **과거 실제 영향력 확장 이력을 복원했다고 주장하지 않는다.**
- 기존 로컬스토리지 키를 유지하며 신규 쓰기는 v6로 한다. 생명의 정수/씨앗 강화 재화는 아직 추가하지 않는다.

## 시뮬레이션·검증
- [최종 영향력 v6 4시드/정책 검증 보고서](influence-v6-implementation-validation-20261218.md): 기본 속도 계수8, 기준 600초 후 1000m, 실제 진행 시 추가 강화로 더 빠른 도달 가능.
- tools/simulate-tl20-integrated.mjs는 실제 tick()/buy() 호출과 영향력 거리/100, 500, 1000, 2000, 5000, 10000m 최초 도달시각을 공유한다.
- tools/analyze-influence-v6.mjs와 GitHub Actions influence-v6-simulation.yml에서 RL10/RL20 전략과 600초 고정 레벨 목표, 포켓몬·LP 타임월을 기록한다.
- tests/influence-accumulation.test.js와 전체 테스트/빌드/용어 감사/브라우저 검증을 실행한다.
- 과거 시뮬레이션의 TL 달성시간은 구형 영향력 모델에서 측정됐으므로 **v6 실제 시간으로 재사용 금지**.

---

## v5 이전 구현 기록 (아래 내용은 역사적 배경이며 최신 아님)
# 현행 구현·명칭 기준 (2026-12-18)

> 이 문서가 현재 구현의 기준이다. README, AGENTS.md 및 이전 날짜의 개발가이드에 남은 GP·v3/v4·14/15종 등은 **역사적 기록**이며 현재 상태를 의미하지 않는다. 코드/테스트와 충돌하면 최신 게임 엔진 및 이 문서 기준으로 검토하되 미승인 경제 수치는 확정하지 않는다.

## 재화·명칭
- 사용자 표시: **생명력(LP, Life Points)**. 이전 성장력(GP)과 **1:1 동일**하며 생산·비용·포켓몬 효과에 수치 변화 없음.
- **환생**, 환생 재화 **생명의 정수(LE, Life Essence)**, 영구 강화 **씨앗 강화**: 명칭만 확정. 환생 해금/초기화 UX, LE 지급·가격, 씨앗 강화 효과·비용은 **미확정·미구현**.
- 게임 내부의 `state.growth`, `state.lifetime`, `fee.growth`, `growthPerSecond`, `gpIncrease`, `gpAmplify`, `lifetimeGP`는 기존 API/해금 식별자로 유지한다. 화면과 외부 스키마에서는 LP로 표기한다. 단순 검색·치환하지 않는다.

## 현재 실행 코드
- 41개 종·폼 및 18종 타입 에너지; 포켓몬 유입, 고유 효과, 피카츄 보유 시 TL/LL/RL/SL 자동구매.
- TL2에서 LL, TL10에서 RL, TL20에서 SL 해금. TL0 시작 LP 10, TL0 생산 0 LP/초.
- TL20부터 노말, LL11부터 풀, RL20부터 땅 에너지 병행. SL 비용 및 에너지 조건은 기존 승인·실험값을 보존.
- 랜덤 지역 버프, 실제 환생·LE·씨앗 강화, 오프라인 정산 등은 아직 미구현. UI/엔진을 확인하지 않고 구현됐다고 표시하지 않는다.

## 정식 세이브 계약
- `version: 5` 및 `life`, `lifetimeLife` 필드; 신규 코드 `POKETREE5:`.
- 기존 v1~v4 `growth`, `lifetime` 데이터는 **1:1** 변환 후 v5로 내보낸다. 구형 `POKETREE4:` 입력을 지원한다.
- 로컬 키 `poketree.incremental.demo.v1`를 유지하며 포켓몬, 타입 에너지, 레벨, 자동화, 유입 시간은 손실 없이 유지해야 한다.
- LE 및 씨앗 강화 잔액을 세이브에 가공해서 추가하지 않는다.

## 시뮬레이터 계약
- `tools/simulate-*.mjs`, `tools/analyze-*.mjs`의 **공개 출력**은 `LP`, `LPperSecond`, `LPcost`, `lpShort`, `LPBlockedSeconds` 등 LP 단위를 사용한다.
- 엔진 내부는 기존 GP 식별자를 유지하며, 2026-12-17 이전 실험 산출물의 GP 필드는 원본 역사 자료로 보존한다. 과거 산출물과 새 JSON을 혼용할 때 필드명 변환 필요.
- 현재 알려진 TL32 결과는 41종 3개 정책×2개 RNG 시드 파일럿. 전역 최적해로 해석하지 않는다.

## 수정·검증 기준
1. `npm test`: 전체 회귀 및 `tests/lp-save-migration-regression.test.js`의 v1~v5·구형 코드·41종·18에너지 보존 검증.
2. `npm run build`, `npm run audit:terminology`: 플레이어 표시와 빌드 파일, 전체 게임 소스/시뮬레이터 공개 키 점검.
3. `npm run simulate`, `npm run simulate:tl20` 및 TL23/TL32 분석기/Actions, `npm run test:browser`: 실제 출력과 브라우저 흐름 재확인.
4. 변경 전후 LP 생산량·비용·실행 시드 결과를 비교한다. 문서나 명칭 수정만으로 밸런스를 바꾸지 않는다.

## 출처
- `development-guide/lp-save-v5-and-simulator-migration-20261218.md`
- `development-guide/normal-pokemon-expansion-20261217.md`
- `development-guide/tl32-full-41pokemon-timewall-results-20261217.md`
- `web-game/src/game.js`, `web-game/src/save-code.js`, `web-game/src/terminology.js`
