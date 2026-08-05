export class ChatGatewayTestRuntimeProductionError extends Error {
  constructor() {
    super('CHAT_GATEWAY_TEST_RUNTIME=1 is not allowed when NODE_ENV=production.');
    this.name = 'ChatGatewayTestRuntimeProductionError';
  }
}

export function chatGatewayTestRuntimeEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  const enabled = env['CHAT_GATEWAY_TEST_RUNTIME'] === '1';
  if (enabled && env['NODE_ENV'] === 'production') {
    throw new ChatGatewayTestRuntimeProductionError();
  }
  return enabled;
}
