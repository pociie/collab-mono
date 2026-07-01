import path from 'node:path';
import { createRscViteConfig } from '../../infra/dapr/rsc/create-rsc-vite-config.js';

const ROOT = path.resolve(__dirname, '../../..');
const RSC_DIR = path.resolve(__dirname, 'adapters/inbound/rsc');
const CORE = path.resolve(ROOT, 'core');
const WEB_SRC = path.resolve(ROOT, 'apps/web/react/src');

export default createRscViteConfig({
  configDir: RSC_DIR,
  serviceName: 'team-rsc',
  portEnv: 'TEAM_RSC_PORT',
  defaultPort: 13003,
  routes: ['/team.rsc'],
  aliases: {
    '@': WEB_SRC,
    '@collab/feature-team-collaboration': path.resolve(CORE, 'team-collaboration/index.ts'),
    '@collab/app-team-api': path.resolve(__dirname, 'adapters/outbound/http-client/index.ts'),
    '@collab/app-infra/dapr/invocation': path.resolve(
      ROOT,
      'apps/infra/dapr/invocation/index.ts',
    ),
  },
});
