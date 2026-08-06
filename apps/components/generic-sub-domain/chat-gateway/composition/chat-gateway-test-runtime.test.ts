import { describe, expect, it } from 'vitest';
import {
  ChatGatewayTestRuntimeProductionError,
  chatGatewayTestRuntimeEnabled,
} from './chat-gateway-test-runtime.js';

describe('chatGatewayTestRuntimeEnabled', () => {
  it('preserves the default runtime when the test flag is omitted', () => {
    expect(chatGatewayTestRuntimeEnabled({})).toBe(false);
    expect(chatGatewayTestRuntimeEnabled({ NODE_ENV: 'production' })).toBe(false);
  });

  it('allows the deterministic runtime only outside production', () => {
    expect(
      chatGatewayTestRuntimeEnabled({
        CHAT_GATEWAY_TEST_RUNTIME: '1',
        NODE_ENV: 'test',
      }),
    ).toBe(true);
    expect(
      chatGatewayTestRuntimeEnabled({
        CHAT_GATEWAY_TEST_RUNTIME: '1',
        NODE_ENV: 'development',
      }),
    ).toBe(true);
  });

  it('rejects the deterministic runtime in production', () => {
    expect(() =>
      chatGatewayTestRuntimeEnabled({
        CHAT_GATEWAY_TEST_RUNTIME: '1',
        NODE_ENV: 'production',
      }),
    ).toThrow(ChatGatewayTestRuntimeProductionError);
  });
});
