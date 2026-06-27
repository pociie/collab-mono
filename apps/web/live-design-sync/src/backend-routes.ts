// =============================================================
// Backend route table — DUPLICATED from apps/web/react/vite.config.ts
// (server.proxy). Kept here so the static, proxy-less preview build can
// rewrite the app's relative calls to absolute backend URLs.
//
// ⚠️ ZERO-TOUCH 정책: react 앱은 수정하지 않습니다. 그래서 이 표는 proxy의
//    "복제본"입니다. 원본(vite.config.ts server.proxy)이 바뀌면 여기도 바꿔야
//    합니다 — drift 는 `node check-routes.mjs` 가 잡아줍니다.
//
// ORDER MATTERS: vite proxy 와 동일하게 "구체적 프리픽스 먼저". 매칭은
// startsWith 의미이며, 첫 매칭이 이깁니다 (예: /team.rsc 가 /team 보다 앞).
// =============================================================

export interface BackendRoute {
  /** 앱이 호출하는 상대경로 프리픽스 */
  prefix: string;
  /** 대상 백엔드 포트 */
  port: number;
  /** 웹소켓(socket.io) 경로 여부 */
  ws?: boolean;
  /** 경로 재작성 (vite proxy 의 rewrite 와 1:1) */
  rewrite?: (path: string) => string;
}

export const BACKEND_ROUTES: readonly BackendRoute[] = [
  // 구체 경로 먼저 — 프리픽스 충돌 방지 (/team-admin vs /team)
  { prefix: '/workspace/project-snapshot', port: 13002 },
  { prefix: '/workspace/documents',        port: 3002 },
  { prefix: '/workspace/revision',         port: 3002 },
  { prefix: '/workspace.rsc',              port: 13002 },
  { prefix: '/report.rsc',                 port: 13004 },
  { prefix: '/team.rsc',                   port: 13003 },
  { prefix: '/socket.io',                  port: 3001, ws: true },
  // rewrite 규칙은 짧은-프리픽스 형제보다 먼저
  { prefix: '/team-admin',      port: 3003, rewrite: p => p.replace(/^\/team-admin/, '/admin') },
  { prefix: '/workspace-admin', port: 3002, rewrite: p => p.replace(/^\/workspace-admin/, '/admin') },
  { prefix: '/report-api',      port: 3004, rewrite: p => p.replace(/^\/report-api/, '') },
  // 일반 프리픽스 마지막
  { prefix: '/local-tools', port: 3003 },
  { prefix: '/team',        port: 3003 },
  { prefix: '/admin',       port: 3003 },
];

/** 기본 백엔드 호스트(스킴+호스트). 포트는 표에서. 터널 사용 시 env 로 교체. */
export const BACKEND_HOST: string =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_PREVIEW_BACKEND_HOST ??
  'http://localhost';

/**
 * 상대경로를 절대 백엔드 URL 로 해석. 매칭 없으면 null (그대로 둠).
 * vite proxy 와 동일하게 "프리픽스 startsWith + 정의 순서 우선".
 */
export function resolveBackendUrl(path: string): string | null {
  for (const route of BACKEND_ROUTES) {
    if (path === route.prefix || path.startsWith(route.prefix)) {
      const rewritten = route.rewrite ? route.rewrite(path) : path;
      return `${BACKEND_HOST}:${route.port}${rewritten}`;
    }
  }
  return null;
}
