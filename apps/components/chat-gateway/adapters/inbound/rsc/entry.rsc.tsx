import { getChatRscRouteOptions } from '../../../application/ports/inbound/chat-rsc-route-ports.js';
import { handleChatRscRoute } from './server/chat-rsc.route.js';

export default async function handler(request: Request): Promise<Response> {
  return handleChatRscRoute(new URL(request.url), await getChatRscRouteOptions());
}

if (import.meta.hot) {
  import.meta.hot.accept();
}
