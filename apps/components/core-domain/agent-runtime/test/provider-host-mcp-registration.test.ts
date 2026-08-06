import { describe, expect, it } from 'vitest';
import {
  ProviderHostEnforcementError,
} from '../application/model-execution/provider-host-enforcement.js';
import {
  resolveMcpServers,
} from '../adapters/outbound/framework/openai-agents/mcp-server-registry.js';
import {
  resolveMcpClients,
} from '../adapters/outbound/framework/strands/mcp-client-registry.js';

describe('provider host MCP registration', () => {
  it.each([
    ['OpenAI', resolveMcpServers],
    ['Strands', resolveMcpClients],
  ] as const)('rejects every named %s MCP before registry lookup', async (_name, resolve) => {
    let registryReads = 0;
    const registry = new Proxy([], {
      get() {
        registryReads += 1;
        throw new Error('synthetic registry value');
      },
    });

    await expect(resolve(['blocked-mcp'], registry)).rejects.toMatchObject({
      name: 'ProviderHostEnforcementError',
      message: 'provider host enforcement blocked',
      reason: 'provider_host_allowlist_nonempty',
      wouldBlock: true,
    });
    expect(registryReads).toBe(0);
  });

  it('keeps empty declarations compatible without construction', async () => {
    const openai = await resolveMcpServers([], []);
    const strands = await resolveMcpClients([], []);
    expect(openai.active).toEqual([]);
    expect(openai.failed).toEqual([]);
    expect(strands.active).toEqual([]);
    expect(strands.failed).toEqual([]);
    await expect(openai.close()).resolves.toBeUndefined();
    await expect(strands.disconnect()).resolves.toBeUndefined();
  });

  it('uses only fixed value-free rejection evidence', async () => {
    const marker = 'synthetic-secret-mcp-name';
    try {
      await resolveMcpServers([marker], []);
      throw new Error('expected rejection');
    } catch (error) {
      expect(error).toBeInstanceOf(ProviderHostEnforcementError);
      expect(String(error)).not.toContain(marker);
      expect(JSON.stringify(error)).not.toContain(marker);
    }
  });
});
