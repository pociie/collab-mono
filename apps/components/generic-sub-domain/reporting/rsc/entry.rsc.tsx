import { randomUUID } from 'node:crypto';
import { renderToReadableStream } from '@vitejs/plugin-rsc/rsc';
import { createReportGrpcClient, type ReportGrpcClient } from '../client.js';
import type { ReportShareView } from '../../../../plugins/report-viewer/index.js';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { REPORT_PLUGIN_REGISTRY } from './plugin-registry.js';
import { toReportShareView } from './report-share-view-adapter.js';
import { resolveReportRscClientOptions } from '../adapters/inbound/rsc/report-rsc-security.js';
import { authorizeReportRscRequest } from '../adapters/inbound/rsc/report-rsc-route.js';

const COLLAB_ROOT =
  process.env['COLLAB_ROOT'] ?? join(dirname(fileURLToPath(import.meta.url)), '../../../../../');
const clientOptions = resolveReportRscClientOptions();
const defaultClient = createReportGrpcClient({
  ...clientOptions,
  protoPath: join(
    COLLAB_ROOT,
    'apps/components/generic-sub-domain/reporting/adapters/inbound/grpc/report.proto',
  ),
});

function createReportPluginPipeline(activePluginIds: string[]) {
  const plugins = activePluginIds
    .map(id => REPORT_PLUGIN_REGISTRY.get(id))
    .filter(plugin => plugin !== undefined);
  return {
    async transform(view: ReportShareView, ctx: { teamId: string; reportId: string }) {
      let result = view;
      for (const plugin of plugins) {
        if (plugin.transformOverview) result = await plugin.transformOverview(result, ctx);
      }
      return result;
    },
    applyWrappers(node: unknown, view: ReportShareView) {
      let result = node;
      for (const plugin of [...plugins].reverse()) {
        if (plugin.wrapViewer) result = plugin.wrapViewer(result as never, view);
      }
      return result;
    },
  };
}

export function createReportRscHandler(client: ReportGrpcClient) {
  return async function reportRscHandler(request: Request): Promise<Response> {
    const authorized = await authorizeReportRscRequest(request, client);
    if (authorized instanceof Response) return authorized;
    const { record, teamId, reportId, activePluginIds } = authorized;
    try {
      const pipeline = createReportPluginPipeline([...activePluginIds]);
      const shareView = await pipeline.transform(toReportShareView(record), { teamId, reportId });
      const node = pipeline.applyWrappers(<div data-report-id={reportId} />, shareView);
      const stream = renderToReadableStream(node as never);
      return new Response(stream, {
        headers: {
          'cache-control': 'private, no-store',
          'content-type': 'text/x-component;charset=utf-8',
        },
      });
    } catch (error) {
      void error;
      return Response.json(
        { code: 'service.unavailable', retryable: true, correlationId: `reporting_${randomUUID()}` },
        { status: 503, headers: { 'cache-control': 'private, no-store' } },
      );
    }
  };
}

export default createReportRscHandler(defaultClient);

if (import.meta.hot) import.meta.hot.accept();
