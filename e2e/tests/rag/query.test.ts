import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseLastJsonObject, requireSuccessfulCommand, runCommand } from '../../lib/vitest/command.js';
import { liveDescribeName, liveEnabled } from '../../lib/vitest/live.js';

interface RagQueryDocument {
  readonly queries: readonly RagQuery[];
}

interface RagQuery {
  readonly id: string;
  readonly priority: 'P0' | 'P1' | 'P2';
  readonly query: string;
  readonly expectedTerms: readonly string[];
}

interface LightRagQueryPayload {
  readonly ok: boolean;
  readonly response?: {
    readonly response?: string;
  };
}

const document = readJson<RagQueryDocument>('resources/rag-quality-queries.json');
const describeLive = liveEnabled('rag') ? describe : describe.skip;

describeLive(liveDescribeName('LightRAG routing quality probes', 'rag'), () => {
  it.each(document.queries.map(query => [query.id, query] as const))(
    '[%s] retrieves expected routing evidence',
    async (_id, query) => {
      const result = await runCommand('npm', [
        'run',
        'rag:query',
        '--',
        '--query',
        query.query,
        '--context-only',
      ], {
        cwd: resolve(process.cwd(), '..'),
        timeoutMs: 60_000,
      });
      requireSuccessfulCommand(result);

      const payload = parseLastJsonObject(result.stdout) as LightRagQueryPayload;
      expect(payload.ok).toBe(true);
      const responseText = payload.response?.response ?? '';
      for (const term of query.expectedTerms) {
        expect(responseText).toContain(term);
      }
    },
  );
});

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(resolve(process.cwd(), path), 'utf8')) as T;
}
