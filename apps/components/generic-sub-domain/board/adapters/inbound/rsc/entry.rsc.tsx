import { getWorkspaceRscRouteOptions } from '../../../composition/rsc/workspace-rsc.composition.js';
import { handleProjectSnapshotRoute } from './server/project-snapshot.route.js';
import { handleWorkspaceRscRoute } from './server/workspace-rsc.route.js';
import { safeBoardErrorResponse } from '../http/security/safe-http-error.js';

export default async function handler(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const options = await getWorkspaceRscRouteOptions(request);

  try {
    if (url.pathname === '/workspace/project-snapshot') {
      return handleProjectSnapshotRoute(request, url, options.projectSnapshot);
    }

    return handleWorkspaceRscRoute(request, url, options.workspace);
  } catch (error) {
    const status =
      typeof error === 'object' &&
      error !== null &&
      typeof (error as { status?: unknown }).status === 'number'
        ? (error as { status: number }).status
        : 503;
    const mappedStatus = status === 401 || status === 403 || status === 404 ? status : 503;
    const existing =
      typeof error === 'object' &&
      error !== null &&
      typeof (error as { getResponse?: unknown }).getResponse === 'function'
        ? (error as { getResponse(): unknown }).getResponse()
        : undefined;
    if (isSafeError(existing)) {
      return Response.json(existing, {
        status: mappedStatus,
        headers: { 'cache-control': 'private, no-store' },
      });
    }
    const code =
      mappedStatus === 401
        ? 'auth.unauthenticated'
        : mappedStatus === 403
          ? 'auth.forbidden'
          : mappedStatus === 404
            ? 'resource.not-found'
            : 'internal.unavailable';
    return safeBoardErrorResponse(mappedStatus, code, mappedStatus === 503);
  }
}

function isSafeError(
  value: unknown,
): value is { code: string; retryable: boolean; correlationId: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { code?: unknown }).code === 'string' &&
    typeof (value as { retryable?: unknown }).retryable === 'boolean' &&
    typeof (value as { correlationId?: unknown }).correlationId === 'string'
  );
}

if (import.meta.hot) {
  import.meta.hot.accept();
}
