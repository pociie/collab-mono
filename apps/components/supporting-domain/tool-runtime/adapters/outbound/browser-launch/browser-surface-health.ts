import type { ToolSurfaceHealthPort } from '../../../application/ports/outbound/tool-surface-health-port.js';

export function createBrowserSurfaceHealthPort(timeoutMs = 2500): ToolSurfaceHealthPort {
  return {
    async checkUrl(url) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);
      try {
        await fetch(url, {
          method: 'GET',
          mode: 'no-cors',
          cache: 'no-store',
          signal: controller.signal,
        });
        return {
          ok: true,
          status: 'reachable',
          message: '작업 대상 애플리케이션에 연결할 수 있습니다.',
        };
      } catch (error) {
        const aborted = error instanceof DOMException && error.name === 'AbortError';
        return {
          ok: false,
          status: 'not-running',
          message: aborted
            ? '연결 확인 시간이 초과되었습니다. 대상 애플리케이션이 실행 중인지 확인하세요.'
            : '대상 애플리케이션에 연결할 수 없습니다. 로컬 서버와 URL 설정을 확인하세요.',
        };
      } finally {
        clearTimeout(timeout);
      }
    },
  };
}
