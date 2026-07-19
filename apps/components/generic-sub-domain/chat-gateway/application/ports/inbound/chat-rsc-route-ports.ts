export interface ChatRscRouteOptions {
  readonly routePath: string;
}

export async function getChatRscRouteOptions(): Promise<ChatRscRouteOptions> {
  return {
    routePath: '/chat.rsc',
  };
}

