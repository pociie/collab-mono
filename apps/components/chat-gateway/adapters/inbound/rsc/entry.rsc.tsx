import { handleChatRscRoute } from './server/chat-rsc.route.js';

const CHAT_RSC_ROUTE_OPTIONS = {
  routePath: '/chat.rsc',
} as const;

export default async function handler(request: Request): Promise<Response> {
  return handleChatRscRoute(new URL(request.url), CHAT_RSC_ROUTE_OPTIONS);
}

if (import.meta.hot) {
  import.meta.hot.accept();
}
