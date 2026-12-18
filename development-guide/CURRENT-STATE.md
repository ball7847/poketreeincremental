# 현행 구현·명칭 기준 (2026-12-18)

> 이 문서가 현재 구현의 기준이다. README, AGENTS.md 및 이전 날짜의 개발가이드에 남은 GP·v3/v4·14/15종 등은 **역사적 기록**이며 현재 상태를 의미하지 않는다. 코드/테스트와 충돌하면 최신 게임 엔진 및 이 문서 기준으로 검토하되 미승인 경제 수치는 확정하지 않는다.

## 재화·명칭
- 사용자 표시: **생명력(LP, Life Points)**. 이전 성장력(GP)과 **1:1 동일**하며 생산·비용·포켓몬 효과에 수치 변화 없음.
- **환생**, 환생 재화 **생명의 정수(LE, Life Essence)**, 영구 강화 **씨앗 강화**: 명칭만 확정. 환생 해금/초기화 UX, LE 지급·가격, 씨앗 강화 효과·비용은 **미확정·미구현**.
- 게임 내부의 `state.growth`, `state.lifetime`, `fee.growth`, `growthPerSecond`, `gpIncrease`, `gpAmplify`, `lifetimeGP`는 기존 API/해금 식별자로 유지한다. 화면과 외부 스키마에서는 LP로 표기한다. 단순 검색·치환하지 않는다.

## 현재 실행 코드
- 41개 종·폼 및 18종 타입 에너지; 포켓몬 유입, 고유 효과, 피카츄 보유 시 TL/LL/RL/SL 자동구매.
- TL5에서 LL, TL10에서 RL, TL20에서 SL 해금. TL0 시작 LP 10, TL0 생산 0 LP/초.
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
