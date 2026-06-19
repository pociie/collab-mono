# apps/web — 멀티 프레임워크 웹 앱 구조

## 개요

`apps/web` 은 Collab.AI 웹 프론트엔드를 여러 프레임워크로 구현할 수 있도록 **계약 레이어(shared)** 와 **프레임워크 구현체** 를 분리한 구조입니다.

페이지 구성, 라우팅, 레이아웃 슬롯, 디자인 토큰은 `shared/` 에 한 번만 정의하고, 각 프레임워크 디렉터리는 그 계약을 자신의 렌더링 방식으로 구현합니다.

---

## 디렉터리 구조

```
apps/web/
├── shared/                        # 프레임워크 독립 계약 레이어 (순수 TS + CSS)
│   ├── styles/
│   │   ├── tokens.css             # 디자인 토큰 (색상, 타이포, 간격, 모션)
│   │   ├── kit.css                # 유틸리티 클래스 + 공통 컴포넌트 스타일
│   │   └── app.css                # 앱 셸 구조 스타일 (sidebar, topbar, workspace grid)
│   │
│   ├── routing/
│   │   └── routes.ts              # Route ID, label, icon, group, isFullBleed, badge
│   │
│   ├── layout/
│   │   ├── app-shell.ts           # AppShell 슬롯 이름 + CSS 클래스 맵
│   │   ├── workspace.ts           # Workspace variant 정의 (default / focus / three-up)
│   │   └── dashboard.ts           # Dashboard variant 정의 (notion / summary / timeline / kanban)
│   │
│   ├── config/
│   │   ├── nav.ts                 # 사이드바 NAV 그룹 + 아이템
│   │   ├── teams.ts               # 팀 계정 목록 (TEAM_ACCOUNTS)
│   │   └── tweaks.ts              # Tweaks 기본값 + 옵션 목록
│   │
│   └── types/
│       └── index.ts               # 공유 TypeScript 타입 (RouteId, NavItem, Team 등)
│
├── react/                         # React 구현체 (Vite + TypeScript)
│   └── src/
│       ├── main.tsx
│       ├── App.tsx                # shared/routing + shared/layout 을 React로 조립
│       ├── layouts/
│       │   ├── AppShell.tsx       # shared/layout/app-shell.ts 기반 구현
│       │   └── WorkspaceLayout.tsx
│       ├── components/
│       │   ├── shell/             # Sidebar, Topbar (shared/config/nav.ts 참조)
│       │   └── ui/                # Icon, Button, Badge, Avatar... (ds-primitives)
│       └── pages/                 # 각 Route에 대응하는 페이지 컴포넌트
│
├── workspace/Collab/              # 원본 HTML 프로토타입 (레퍼런스 전용)
└── preview/                       # 정적 프리뷰 빌드
```

---

## 레이어 책임

### `shared/` — 계약 레이어

프레임워크 코드가 **전혀 없는** 순수 TypeScript 데이터와 CSS입니다.

| 파일 | 역할 | 원본 위치 |
|---|---|---|
| `styles/tokens.css` | 디자인 토큰 (CSS 변수) | `workspace/Collab/tokens.css` |
| `styles/kit.css` | 유틸리티 + 컴포넌트 스타일 | `workspace/Collab/kit.css` |
| `styles/app.css` | 앱 셸 레이아웃 스타일 | `workspace/Collab/app.css` |
| `routing/routes.ts` | 전체 라우트 맵 | `app.jsx` view switch + `shell.jsx` NAV |
| `layout/app-shell.ts` | AppShell CSS 클래스 + 슬롯 정의 | `app.jsx` 그리드 구조 |
| `layout/workspace.ts` | Workspace 레이아웃 variant | `app.jsx` TWEAKS + `workspace.jsx` |
| `layout/dashboard.ts` | Dashboard 레이아웃 variant | `app.jsx` TWEAKS + `dashboard.jsx` |
| `config/nav.ts` | 사이드바 네비게이션 설정 | `shell.jsx` NAV |
| `config/teams.ts` | 팀 계정 데이터 | `shell.jsx` TEAM_ACCOUNTS |
| `config/tweaks.ts` | 전역 Tweaks 설정 | `app.jsx` TWEAKS_DEFAULTS |

### 프레임워크 구현체 (예: `react/`)

`shared/` 의 계약을 읽고, 해당 프레임워크의 렌더링 방식으로 구현합니다.

- **라우팅**: `shared/routing/routes.ts` → React Router / Vue Router / 상태 라우터
- **레이아웃**: `shared/layout/app-shell.ts` → JSX / Template / Svelte 컴포넌트
- **스타일**: `shared/styles/` → 그대로 import (CSS는 프레임워크 무관)
- **네비게이션**: `shared/config/nav.ts` → Sidebar 컴포넌트가 소비

---

## 원칙

1. **라우트 추가** → `shared/routing/routes.ts` 만 수정하면 모든 구현체에 반영
2. **레이아웃 슬롯 변경** → `shared/layout/` 수정 후 각 구현체 레이아웃 컴포넌트 업데이트
3. **새 프레임워크 추가** → `apps/web/<framework>/` 생성 후 `shared/` 계약 구현
4. **디자인 토큰 변경** → `shared/styles/tokens.css` 한 곳만 수정

---

## 현재 페이지 구성 (Routes)

| Route ID | 화면 이름 | Full Bleed | 그룹 |
|---|---|---|---|
| `dashboard` | 대시 보드 | ✗ | WORKSPACE |
| `workspace` | 내 작업 | ✅ | WORKSPACE |
| `subagent` | 에이전트 모니터 | ✅ | WORKSPACE |
| `history` | 작업 이력 | ✗ | WORKSPACE |
| `share` | 작업 공유 & 피드백 | ✗ | WORKSPACE |
| `output` | 보고서 | ✅ | WORKSPACE |
| `preset` | 엔지니어링 설정 | ✗ | SETTING |
| `collaborate` | Collaborate | ✗ | TEAM |

---

## AppShell 레이아웃 슬롯

```
┌─────────────────────────────────────────────────┐
│  sidebar (.sidebar)  │  topbar (.topbar)         │
│                      ├───────────────────────────│
│  [slot: sidebar]     │  content (.workspace-body │
│                      │  또는 full-bleed div)      │
│                      │                           │
│                      │  [slot: content]          │
│                      │                           │
└─────────────────────────────────────────────────┘
                           ↑ TweaksPanel (overlay)
                           [slot: panel]
```

---

## 개발 시작

```bash
# React 구현체
cd apps/web/react
npm install
npm run dev

# 원본 프로토타입 확인
open apps/web/workspace/Collab/Collab.AI\ Prototype.html
```
