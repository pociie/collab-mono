import { randomUUID } from 'node:crypto';
import { status } from '@grpc/grpc-js';
import type { ReportRecord } from '../../../index.js';
import type { ReportGrpcClient } from '../../../client.js';
import { readRscNormalSession } from './report-rsc-security.js';

export interface AuthorizedReportRscRequest {
  readonly record: ReportRecord;
  readonly teamId: string;
  readonly reportId: string;
  readonly activePluginIds: readonly string[];
}

export async function authorizeReportRscRequest(
  request: Request,
  client: Pick<ReportGrpcClient, 'readReport'>,
): Promise<AuthorizedReportRscRequest | Response> {
  const url = new URL(request.url);
  if (url.pathname !== '/report.rsc') return safeResponse(404, 'resource.not-found');
  const opaqueSession = readRscNormalSession(request);
  if (!opaqueSession) return safeResponse(401, 'auth.unauthenticated');
  const view = url.searchParams.get('view') ?? 'share';
  const teamId = url.searchParams.get('teamId') ?? '';
  const reportId = url.searchParams.get('reportId') ?? '';
  if (view !== 'share' || !teamId || !reportId) {
    return safeResponse(404, 'resource.not-found');
  }
  try {
    const record = await client.readReport(reportId, { onBehalfOfSession: opaqueSession });
    if (!record || record.report.teamId !== teamId) {
      return safeResponse(404, 'resource.not-found');
    }
    const plugins = url.searchParams.get('plugins') ?? '';
    return {
      record,
      teamId,
      reportId,
      activePluginIds: plugins ? plugins.split(',').filter(Boolean) : ['report-viewer'],
    };
  } catch (error) {
    return safeUpstreamResponse(error);
  }
}

function safeUpstreamResponse(error: unknown): Response {
  const code = isGrpcError(error) ? error.code : status.UNAVAILABLE;
  if (code === status.UNAUTHENTICATED) return safeResponse(401, 'auth.unauthenticated');
  if (code === status.PERMISSION_DENIED) return safeResponse(403, 'auth.forbidden');
  if (code === status.NOT_FOUND) return safeResponse(404, 'resource.not-found');
  return safeResponse(503, 'service.unavailable', true);
}

function safeResponse(
  responseStatus: 401 | 403 | 404 | 503,
  code: 'auth.unauthenticated' | 'auth.forbidden' | 'resource.not-found' | 'service.unavailable',
  retryable = false,
): Response {
  return Response.json(
    { code, retryable, correlationId: `reporting_${randomUUID()}` },
    { status: responseStatus, headers: { 'cache-control': 'private, no-store' } },
  );
}

function isGrpcError(error: unknown): error is { readonly code: number } {
  return typeof error === 'object' && error !== null && typeof (error as { code?: unknown }).code === 'number';
}
