import path from 'node:path';
import { createRscViteConfig } from '../../../infra/dapr/rsc/create-rsc-vite-config.js';

const RSC_DIR = path.resolve(__dirname, 'adapters/inbound/rsc');

export default createRscViteConfig({
  configDir: RSC_DIR,
  serviceName: 'chat-gateway-rsc',
  portEnv: 'CHAT_GATEWAY_RSC_PORT',
  defaultPort: 13001,
  routes: ['/chat.rsc'],
});
