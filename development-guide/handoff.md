# 인수인계 — 계층형 수치 엔진 도입

- `break_eternity.js@2.1.3`를 수치 엔진으로 채택했다.
- `LargeNumber`의 인터페이스를 유지해 기존 `game.js` 소비 코드를 변경하지 않았다.
- `1e1000`, `ee1000`, `eee1000` 입력 및 저장·복원 회귀 테스트가 있다.
- 기존 save version 1 / localStorage 키를 유지한다.
- esbuild를 통한 브라우저 번들 `dist/` 생성. 정적 호스팅에는 dist를 배포할 것.
- 게임 구매비용·생산 배율은 여전히 시연용. 신규 레이어나 포켓몬 시스템은 구현하지 않았다.
- 웹게임을 시작하려면 `npm install && npm run build` 이후 dist를 HTTP로 제공한다.
- CI가 npm test 및 npm run build를 실행한다. 개발 중 수치 연산 실패/새 저장 형식 문제가 생기면 어댑터와 테스트를 함께 수정한다.
