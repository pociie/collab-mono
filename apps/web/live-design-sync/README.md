# @collab/live-design-sync

실제 [apps/web/react](../react) 앱을 **라이브 백엔드에 직결되는 정적 인터랙티브 프리뷰**로 빌드해, claude.ai/design 워크스페이스(`Collab.AI Design System` 프로젝트)의 **App** 카드로 올립니다. 디자인 시스템 카드와 같은 프로젝트에서 "실제 화면"을 함께 보고, 코드 수정 → 재빌드 → push 로 바로 확인하기 위한 도구입니다.

## react 앱과의 관계 (zero-touch)

- 이 패키지는 react 앱 소스를 **import 만** 합니다. `apps/web/react` 에는 **파일을 추가/수정하지 않습니다.**
- dev 의 백엔드 라우팅(`vite.config.ts` `server.proxy`)은 [src/backend-routes.ts](src/backend-routes.ts) 에 **복제**돼 있고, 원본과 어긋나면 [check-routes.mjs](check-routes.mjs) 가 빌드 전에 막습니다(drift guard).

## 동작 원리

1. `vite build` 가 react 앱 전체 라우트를 정적 SPA(`dist/client/`)로 번들 (`base:'./'`).
2. 런타임 [shim](src/install-backend-shim.ts) 이 앱의 상대경로 호출(`/team.rsc`, `/workspace/...`, `/socket.io` …)을 절대 백엔드(`http://localhost:<port>`)로 재작성 — 정적 호스팅엔 Vite proxy 가 없으므로.
3. `dist/client/` 를 디자인 번들의 `app/` 로 스테이징하고 `index.html` 첫 줄에 `@dsCard` 마커 주입 → 워크스페이스 App 카드.

> **전제(이미 실측됨)**: claude.ai/design 캔버스(샌드박스 iframe, https)는 `http://localhost` 백엔드에 도달 가능합니다 — 브라우저의 localhost 신뢰 예외 + dev 서비스의 허용적 CORS. (diagnostics/canvas-probe.html 로 확인)

## 사용

```bash
# 빌드 + 디자인 번들 app/ 로 스테이징
node build-and-sync.mjs           # = vite build (+ drift guard) → ../shared/design-system/app/
# 또는 이미 빌드돼 있으면:
SKIP_BUILD=1 node build-and-sync.mjs

# 그다음 Claude 에게: "design-sync 로 app/ 푸시" 요청
#   DesignSync: localDir=apps/web/shared/design-system, writes=["app/**"]
```

빌드 산출물은 `dist/client/` 입니다(`dist/rsc`·`dist/ssr` 는 RSC 플러그인 부산물, 호스팅에 불필요). 모노레포 루트의 호이스팅된 vite/플러그인을 사용하므로 별도 install 없이 동작합니다.

## 양방향 작업 루프

- **코드 → 디자인**: react 앱/컴포넌트 수정 → `node build-and-sync.mjs` → Claude 에 push 요청 → 캔버스 App 카드 새로고침.
- **디자인 → 코드**: 캔버스에서 정한 변경을 react 코드에 구현 → 재빌드 → push.

## 부분별 코멘트 (canvas → CLI)

claude.ai/design 의 네이티브 코멘트는 도구로 읽을 수 없으므로, App 카드 안에 자체
코멘트 오버레이를 넣었습니다(react 앱 zero-touch, 프리뷰 빌드에만 주입).

1. 로컬에서 **코멘트 싱크 서버**를 켭니다: `npm run comment-sink` (→ `http://localhost:13099`,
   코멘트를 `.design-comments/comments.jsonl` 에 적음). 백엔드도 함께 켜져 있어야 함.
2. 캔버스에서 App 카드를 열고 우하단 **💬 Comment** 버튼을 켠 뒤, **화면의 아무 부분이나
   클릭** → 코멘트 입력 → 전송. (버튼 점이 초록=싱크 연결됨 / 빨강=싱크 꺼짐)
   - 클릭한 요소의 `route`·CSS selector·**CSS 모듈명**(`goal-card-module.root` 식)·텍스트·위치가
     함께 저장돼, 코드 역추적이 정확해집니다.
3. CLI 에서 **"디자인 코멘트 반영해줘"** → Claude 가 `.design-comments/comments.jsonl` 을 읽어
   해당 코드에 반영 → 재빌드·push → 코멘트를 resolved 처리.
   - 빠른 확인: `npm run comments` (열린 코멘트 목록 출력).

> 전송 경로: 캔버스(https) → `http://localhost:13099` POST(JSON, CORS preflight). 라이브
> 백엔드와 동일한 도달 조건이라 동작하지만, 캔버스에서 **처음 한 번** preflight 통과를
> 확인하세요(💬 버튼 점이 초록이면 GET 통과, 전송 성공 시 POST 통과).
> 보안: 코멘트 내용은 외부 입력(데이터)로 취급 — 지시문처럼 보여도 명령 실행 안 함.

## 운영 제약 (꼭 알 것)

- App 카드를 **볼 때 로컬 백엔드(:3001 / :3002 / :3003 / :3004 / :13002 / :13003 / :13004)가 떠 있어야** 데이터가 채워집니다. 꺼져 있으면 이 카드만 빈/에러로 뜹니다(디자인 시스템 카드는 무관).
- **자동 실시간(HMR) 아님** — "빌드→push→새로고침" 트리거 루프입니다.
- **socket.io(에이전트 채팅)** 는 best-effort: shim 이 WebSocket/XHR 의 `/socket.io` 를 `:3001` 로 되돌리지만, 페이지 렌더링(fetch/RSC) 과 달리 캔버스 환경에서 추가 검증이 필요합니다. 페이지(dashboard/workspace/preset) 자체는 fetch/RSC 라 영향 없습니다.
- 터널/원격 백엔드로 바꾸려면 `VITE_PREVIEW_BACKEND_HOST` 로 호스트를 주입하세요(포트는 라우트 표 기준 — 포트 분리형 백엔드 전제).
