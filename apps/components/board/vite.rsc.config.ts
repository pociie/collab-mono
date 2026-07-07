import path from 'node:path';
import { createRscViteConfig } from '../../infra/dapr/rsc/create-rsc-vite-config.js';

const ROOT = path.resolve(__dirname, '../../..');
const RSC_DIR = path.resolve(__dirname, 'adapters/inbound/rsc');
const CORE = path.resolve(ROOT, 'core-domain');
const WEB_SRC = path.resolve(ROOT, 'apps/web/react/src');

export default createRscViteConfig({
  configDir: RSC_DIR,
  serviceName: 'workspace-rsc',
  portEnv: 'WORKSPACE_RSC_PORT',
  defaultPort: 13002,
  routes: ['/workspace.rsc', '/workspace/project-snapshot'],
  aliases: {
    '@': WEB_SRC,
    '@collab/feature-workspace-model': path.resolve(CORE, 'workspace/index.ts'),
    '@collab/app-workspace-api': path.resolve(__dirname, 'read-model.ts'),
    '@collab/app-team-api': path.resolve(ROOT, 'apps/components/admin/adapters/outbound/http-client/index.ts'),
    '@collab/service-plugin-catalog/engine': path.resolve(ROOT, 'generic-sub-domain/plugin-catalog/engine.ts'),
    '@collab/service-plugin-catalog': path.resolve(ROOT, 'generic-sub-domain/plugin-catalog/index.ts'),
    '@collab/plugin-document-viewer': path.resolve(ROOT, 'plugins/document-viewer/index.ts'),
    '@collab/plugin-report-viewer': path.resolve(ROOT, 'plugins/report-viewer/index.ts'),
    '@collab/plugin-design-editor': path.resolve(ROOT, 'plugins/design-editor/index.ts'),
  },
});
