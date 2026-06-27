// =============================================================
// Backend shim — proxy-less 환경(claude.ai/design 캔버스)에서 앱의 상대경로
// 호출을 절대 localhost(또는 터널) URL 로 재작성합니다.
//
// dev 에서는 Vite proxy 가 /team.rsc → :13002 식으로 라우팅하지만, 정적 호스팅엔
// proxy 가 없어 상대경로가 캔버스 오리진(https://claude.ai/...)으로 깨집니다.
// 이 shim 이 그 proxy 표(backend-routes.ts)를 런타임에서 재현합니다.
//
// 다루는 전송:
//  1. fetch()         — RSC 슬롯 + react-query 쿼리/뮤테이션 (페이지 데이터). 확실히 동작.
//  2. WebSocket/XHR   — socket.io(/socket.io). best-effort 재작성 (Phase 2 에서 실측).
//
// 앱 코드는 건드리지 않습니다(zero-touch). 전역 fetch/WebSocket/XHR 만 감쌉니다.
// =============================================================
import { resolveBackendUrl, BACKEND_HOST } from './backend-routes';

let installed = false;

function rewriteString(url: string): string {
  // 상대경로(앱 내부 호출)만 대상. 절대 URL/데이터 URL 등은 그대로.
  if (url.startsWith('/') && !url.startsWith('//')) {
    return resolveBackendUrl(url) ?? url;
  }
  return url;
}

export function installBackendShim(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  // ---- 1. fetch ----------------------------------------------------------
  const originalFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    try {
      if (typeof input === 'string') {
        return originalFetch(rewriteString(input), init);
      }
      if (input instanceof URL) {
        return originalFetch(rewriteString(input.toString()), init);
      }
      // Request 객체: url 만 바뀌면 새 Request 로 재구성
      const req = input as Request;
      const next = rewriteString(req.url);
      if (next === req.url) return originalFetch(input, init);
      return originalFetch(new Request(next, req), init);
    } catch {
      return originalFetch(input as RequestInfo, init);
    }
  };

  // ---- 2. socket.io 전송 (best-effort) -----------------------------------
  // socket.io 는 io(namespace) 의 namespace 가 상대('/...')면 캔버스 오리진으로
  // 붙습니다. io() 인자는 앱 코드(zero-touch)라 못 바꾸므로, 실제 전송 계층인
  // WebSocket 과 XMLHttpRequest 에서 '/socket.io' 호출을 백엔드로 되돌립니다.
  const socketOrigin = `${BACKEND_HOST}:3001`;
  const wsOrigin = socketOrigin.replace(/^http/, 'ws');

  // 2a. WebSocket
  const NativeWebSocket = window.WebSocket;
  function PatchedWebSocket(this: unknown, url: string | URL, protocols?: string | string[]) {
    let u = typeof url === 'string' ? url : url.toString();
    if (u.includes('/socket.io')) {
      // 캔버스 오리진으로 잘못 붙은 ws(s)://claude.ai/socket.io... → 백엔드로
      u = u.replace(/^wss?:\/\/[^/]+/, wsOrigin);
    }
    return new NativeWebSocket(u, protocols);
  }
  PatchedWebSocket.prototype = NativeWebSocket.prototype;
  (['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'] as const).forEach(k => {
    (PatchedWebSocket as unknown as Record<string, unknown>)[k] = (NativeWebSocket as unknown as Record<string, unknown>)[k];
  });
  window.WebSocket = PatchedWebSocket as unknown as typeof WebSocket;

  // 2b. XHR (socket.io polling 전송)
  const xhrOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (
    this: XMLHttpRequest,
    method: string,
    url: string | URL,
    ...rest: unknown[]
  ) {
    let u = typeof url === 'string' ? url : url.toString();
    if (u.includes('/socket.io')) {
      u = u.replace(/^https?:\/\/[^/]+/, socketOrigin);
      if (u.startsWith('/socket.io')) u = `${socketOrigin}${u}`;
    }
    // @ts-expect-error — 원본 시그니처로 위임
    return xhrOpen.call(this, method, u, ...rest);
  };

  // 콘솔에 한 줄 남겨 캔버스에서 shim 적용 여부 확인 가능
  // eslint-disable-next-line no-console
  console.info(`[live-design-sync] backend shim installed → ${BACKEND_HOST}:<port> (socket ${socketOrigin})`);
}
