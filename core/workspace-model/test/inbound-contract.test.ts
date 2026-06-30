import { describe, expect, it, vi } from 'vitest';
import {
  CreateMissionDraftContract,
} from '../application/ports/inbound/create-mission-draft.js';
import {
  bindInbound,
} from '../application/ports/inbound/inbound-contract.js';

describe('Workspace inbound contract', () => {
  it('validates input before invoking the use case', () => {
    const executeUseCase = vi.fn(input => input.documentId);
    const execute = bindInbound(
      CreateMissionDraftContract,
      executeUseCase,
    );

    expect(() => execute({ documentId: '', headingPath: [] })).toThrow();
    expect(executeUseCase).not.toHaveBeenCalled();

    expect(execute({
      documentId: 'doc-1',
      headingPath: ['Requirements'],
    })).toBe('doc-1');
    expect(executeUseCase).toHaveBeenCalledOnce();
  });
});
