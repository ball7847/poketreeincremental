# PokeTree — 세계수의 영역

인간이 없는 포켓몬 세계에서 작은 나무가 세계수로 성장하는 **방치형 증분 게임** 프로젝트입니다.

> 초기 개발 뼈대입니다. 게임 내 구매비용과 생산 배율은 **검증되지 않은 시연용 수치**이며 정식 밸런스가 아닙니다.

## 폴더
- [web-game/](web-game/) — GitHub Pages에서 실행 가능한 웹게임 본체 (외부 라이브러리 없이 실행)
- [development-guide/](development-guide/) — 기획 상태, 수치 정책, 아키텍처, 인수인계

## 로컬 실행
```sh
npm test
python -m http.server 8000
```
브라우저에서 `http://localhost:8000/web-game/`으로 접속합니다. ES 모듈을 사용하므로 파일을 더블클릭해 여는 방식보다 HTTP 서버 사용을 권장합니다.

## 수치 안전성
모든 **게임 재화 및 생산량**은 `web-game/src/large-number.js`의 10진 과학적 표기(가수 + 지수)로 처리합니다. JS `Number`로 재화를 직접 누적하지 않습니다. `1e1000` 이상을 저장·연산·표시할 수 있으며, 지수 자체가 `Number.MAX_SAFE_INTEGER`를 넘어가는 초고층 지수 표기 등은 **지원하지 않습니다**.

## 저장소 구분
- 현재 게임: `ball7847/poketreeincremental`
- 과거 RPG: `ball7847/poketree` (별개, 수정 금지)
- 연구 도구: `ball7847/incrementalheesoo` (읽기 전용 참고)
