import { describe, expect, it } from 'vitest';
import {
  ChatGatewaySecurityConfigurationError,
  createExactCorsOrigin,
  resolveChatGatewaySecurityOptions,
} from './chat-gateway-security.options.js';

const ADMIN_TOKEN = 'a'.repeat(48);
const BOARD_TOKEN = 'b'.repeat(48);

function identities(overrides: unknown[] = []) {
  return JSON.stringify(
    overrides.length > 0
      ? overrides
      : [
          {
            serviceId: 'chat-admin',
            audience: 'admin',
            token: ADMIN_TOKEN,
            capabilities: ['team:read'],
          },
          {
            serviceId: 'chat-board',
            audience: 'board',
            token: BOARD_TOKEN,
            capabilities: ['workspace:read'],
          },
        ],
  );
}

describe('Chat Gateway security options', () => {
  it('parses one exact least-privilege identity for Admin and Board', () => {
    expect(
      resolveChatGatewaySecurityOptions({
        COLLAB_TRUSTED_ORIGINS: 'https://collab.example,http://localhost:5173',
        COLLAB_CHAT_SERVICE_IDENTITIES_JSON: identities(),
        TEAM_SERVICE_URL: 'https://admin.internal',
        WORKSPACE_SERVICE_URL: 'https://board.internal',
      }),
    ).toEqual({
      trustedOrigins: ['https://collab.example', 'http://localhost:5173'],
      adminServiceUrl: 'https://admin.internal',
      boardServiceUrl: 'https://board.internal',
      serviceAuthorities: {
        admin: { serviceId: 'chat-admin', audience: 'admin', token: ADMIN_TOKEN },
        board: { serviceId: 'chat-board', audience: 'board', token: BOARD_TOKEN },
      },
    });
  });

  it.each([
    undefined,
    '',
    '[]',
    identities([
      { serviceId: 'same', audience: 'admin', token: ADMIN_TOKEN, capabilities: ['team:read'] },
      {
        serviceId: 'same',
        audience: 'board',
        token: BOARD_TOKEN,
        capabilities: ['workspace:read'],
      },
    ]),
    identities([
      { serviceId: 'admin', audience: 'admin', token: ADMIN_TOKEN, capabilities: ['team:read'] },
      {
        serviceId: 'board',
        audience: 'board',
        token: ADMIN_TOKEN,
        capabilities: ['workspace:read'],
      },
    ]),
    identities([
      { serviceId: 'admin', audience: 'admin', token: 'short', capabilities: ['team:read'] },
      {
        serviceId: 'board',
        audience: 'board',
        token: BOARD_TOKEN,
        capabilities: ['workspace:read'],
      },
    ]),
    identities([
      {
        serviceId: 'admin',
        audience: 'admin',
        token: ADMIN_TOKEN,
        capabilities: ['team:read', 'team:write'],
      },
      {
        serviceId: 'board',
        audience: 'board',
        token: BOARD_TOKEN,
        capabilities: ['workspace:read'],
      },
    ]),
  ])('rejects missing, duplicate, short, or over-privileged identities %#', value => {
    expect(() =>
      resolveChatGatewaySecurityOptions({
        COLLAB_CHAT_SERVICE_IDENTITIES_JSON: value,
      }),
    ).toThrow(ChatGatewaySecurityConfigurationError);
  });

  it.each([
    '*',
    'https://*',
    'https://*.example.com',
    'https://collab.example/path',
    'https://collab.example/',
    'https://user@collab.example',
  ])('rejects non-origin configuration: %s', origin => {
    expect(() =>
      resolveChatGatewaySecurityOptions({
        COLLAB_TRUSTED_ORIGINS: origin,
        COLLAB_CHAT_SERVICE_IDENTITIES_JSON: identities(),
      }),
    ).toThrow(ChatGatewaySecurityConfigurationError);
  });

  it('allows only exact configured CORS origins and rejects originless requests', () => {
    const callback = createExactCorsOrigin(['https://collab.example']);
    const resolve = (origin: string | undefined) =>
      new Promise<boolean | undefined>(done => {
        callback(origin, (_error, allowed) => done(allowed));
      });
    expect(resolve('https://collab.example')).resolves.toBe(true);
    expect(resolve('https://collab.example.evil')).resolves.toBe(false);
    expect(resolve(undefined)).resolves.toBe(false);
  });
});
