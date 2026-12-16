# 기술 설계 — break_eternity.js 도입

## 구성
- `web-game/src/large-number.js`: `break_eternity.js@2.1.3`의 비음수 게임 재화 어댑터.
- `web-game/src/game.js`: 생산·구매·저장 로직; 큰 수 API 인터페이스 불변.
- `web-game/src/main.js`: UI, 게임 루프, localStorage.
- `tools/build.mjs`: esbuild로 npm 패키지를 브라우저 번들에 포함.
- `tests/game.test.js`: 일반 지수/계층 지수/기존 저장 호환 검증.

## 수치 구조와 제한
- `1e1000`, `ee1000`, `eee1000` 등 계층형 값을 읽고 비교·표시한다.
- Decimal은 유한 정밀도의 계층형 숫자 라이브러리이며 정확한 임의 정밀도 정수 계산기가 아니다. 극단적인 차이가 나는 덧셈/차감은 반올림될 수 있다.
- 음수·NaN·Infinity·악성 저장 문자열·지원 범위 초과는 오류 처리한다.
- 포켓몬의 일반 개체 수나 UI 카운트는 별도 안전 정수로 관리한다.
- 비용 경계와 가수 오차는 향후 밸런싱 시스템과 결합해 오차 정책을 정의해야 한다.

## 저장 호환성
- 기존 save version 1의 `growth`, `lifetime`은 숫자 문자열이므로 그대로 Decimal로 읽는다.
- 저장 버전은 1을 유지한다. 기존 브라우저 스토리지 키 역시 유지한다.
- 새 계층형 표기는 Decimal의 toString으로 기록한다.
- 지원되지 않는 입력은 버리지 않고 불러오기를 실패시키며 화면 상태 메시지로 안내한다.

## 빌드·검증
```sh
npm install
npm test
npm run build
python -m http.server 8000 -d dist
```
`http://localhost:8000/`에서 실행한다. 소스 `web-game/index.html`은 bare module `break_eternity.js`를 직접 브라우저에서 해석할 수 없으므로 **반드시 빌드된 dist를 실행**한다.

## 외부 출처
- https://github.com/Patashu/break_eternity.js
- https://www.npmjs.com/package/break_eternity.js
- MIT 라이선스 및 종속성 관련 배포 요건을 준수한다.
