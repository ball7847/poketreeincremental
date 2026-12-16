# PokeTree — 세계수의 영역

의식을 가진 작은 나무가 세계수로 성장하는 포켓몬 세계관의 방치형 증분 게임입니다.

> 초기 개발 뼈대: 가격·배율은 시연용이며 밸런싱 미검증.

## 구성
- [web-game/](web-game/) — 게임 소스와 UI
- [development-guide/](development-guide/) — 기획 상태, 기술 구조, 인수인계
- [tests/](tests/) — 수치·경제·저장 테스트

## 실행
Node.js 22 이상 환경:
```sh
npm install
npm test
npm run build
python -m http.server 8000 -d dist
```
브라우저에서 `http://localhost:8000/` 접속. GitHub Actions에서 테스트와 빌드 아티팩트를 생성한다.

## 초대형 숫자
`break_eternity.js@2.1.3`를 내부 수치 엔진으로 사용하며, `web-game/src/large-number.js`의 어댑터를 통해 `1e1000`뿐 아니라 `ee1000`, `eee1000` 같은 계층형 숫자를 지원한다. 무한 정밀도는 아니므로 [제약과 저장 정책](development-guide/architecture.md)을 참고한다.

## 저장소 구분
- 게임: `ball7847/poketreeincremental`
- 이전 RPG: `ball7847/poketree` (수정하지 않음)
- 마이닝·밸런싱 연구: `ball7847/incrementalheesoo` (참조)
