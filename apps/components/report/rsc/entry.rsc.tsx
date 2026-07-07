import { renderToReadableStream } from '@vitejs/plugin-rsc/rsc';
import { REPORT_PLUGIN_REGISTRY } from './plugin-registry.js';
import { createReportGrpcClient } from '@collab/service-reporting/client';
import { toReportShareView } from './report-share-view-adapter.js';
import type { ReportShareView } from '@collab/plugin-report-viewer';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const COLLAB_ROOT = process.env['COLLAB_ROOT'] ?? join(dirname(fileURLToPath(import.meta.url)), '../../../../');

const reportGrpcClient = createReportGrpcClient({
  url:       process.env['REPORT_GRPC_URL'] ?? 'localhost:5001',
  protoPath: join(COLLAB_ROOT, 'generic-sub-domain/reporting/adapters/inbound/grpc/report.proto'),
});

function createReportPluginPipeline(activePluginIds: string[]) {
  const plugins = activePluginIds
    .map(id => REPORT_PLUGIN_REGISTRY.get(id))
    .filter((p) => p !== undefined);

  return {
    async transform(view: ReportShareView, ctx: { teamId: string; reportId: string }) {
      let result = view;
      for (const plugin of plugins) {
        if (plugin.transformOverview) result = await plugin.transformOverview(result, ctx);
      }
      return result;
    },
    resolveRenderers() {
      const merged: Record<string, (block: unknown) => unknown> = {};
      for (const plugin of plugins) {
        if (plugin.blockRenderers) Object.assign(merged, plugin.blockRenderers);
      }
      return merged;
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

export default async function handler(request: Request): Promise<Response> {
  const url = new URL(request.url);

  if (url.pathname !== '/report.rsc') {
    return new Response('RSC route not found', { status: 404 });
  }

  const view          = url.searchParams.get('view') ?? 'share';
  const teamId        = url.searchParams.get('teamId') ?? '';
  const reportId      = url.searchParams.get('reportId') ?? '';
  const pluginsParam  = url.searchParams.get('plugins') ?? '';
  const activePluginIds = pluginsParam ? pluginsParam.split(',').filter(Boolean) : ['report-viewer'];

  if (!teamId || !reportId) {
    return new Response('teamId and reportId are required', { status: 400 });
  }

  if (view !== 'share') {
    return new Response(`Unknown view: ${view}`, { status: 404 });
  }

  // 보고서 데이터 로드
  let shareView: ReportShareView;
  try {
    const record = await reportGrpcClient.readReport(reportId);
    if (!record) {
      shareView = {
        teamId,
        reportId,
        title:    '보고서 준비 중',
        blocks:   [],
        sections: [],
        reviewers: [],
        comments:  [],
      };
    } else {
      shareView = toReportShareView(record, teamId);
    }
  } catch {
    shareView = {
      teamId,
      reportId,
      title:    '보고서를 불러올 수 없습니다',
      blocks:   [],
      sections: [],
      reviewers: [],
      comments:  [],
    };
  }

  const pipeline = createReportPluginPipeline(activePluginIds);
  const enriched  = await pipeline.transform(shareView, { teamId, reportId });
  const renderers = pipeline.resolveRenderers();
  void renderers;

  const node = pipeline.applyWrappers(<div data-report-id={reportId} />, enriched);

  const stream = renderToReadableStream(node as never);
  return new Response(stream, {
    headers: { 'content-type': 'text/x-component;charset=utf-8' },
  });
}

if (import.meta.hot) {
  import.meta.hot.accept();
}
