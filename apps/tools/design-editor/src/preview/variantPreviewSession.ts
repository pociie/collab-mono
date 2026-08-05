import type { PreviewOperation } from './previewMessages';

export interface PreviewMutationResult {
  ok: boolean;
  error?: string;
}

export interface VariantPreviewSessionResult {
  ok: boolean;
  operationIds: string[];
  error?: string;
  rollbackStatus?: 'not-required' | 'performed' | 'failed';
  dirtyBaseline?: boolean;
}

export function previewOperationAddress(operation: PreviewOperation) {
  return [operation.nodeId, operation.selector, operation.kind, operation.property ?? ''].join(
    '::',
  );
}

export function validatePreviewOperationGroup(
  operations: PreviewOperation[],
): { ok: true } | { ok: false; error: string } {
  if (operations.length === 0) {
    return { ok: false, error: '미리보기 작업이 비어 있습니다.' };
  }
  const ids = new Set<string>();
  const addresses = new Set<string>();
  for (const operation of operations) {
    if (ids.has(operation.id)) {
      return { ok: false, error: `중복 미리보기 작업 ID: ${operation.id}` };
    }
    ids.add(operation.id);
    const address = previewOperationAddress(operation);
    if (addresses.has(address)) {
      return { ok: false, error: `중복 미리보기 대상: ${address}` };
    }
    addresses.add(address);
  }
  return { ok: true };
}

export async function applyAtomicPreviewGroup(input: {
  operations: PreviewOperation[];
  apply(operation: PreviewOperation): Promise<PreviewMutationResult>;
  reset(operationIds: string[]): Promise<PreviewMutationResult>;
}): Promise<VariantPreviewSessionResult> {
  const validation = validatePreviewOperationGroup(input.operations);
  if (!validation.ok) {
    return { ok: false, operationIds: [], error: validation.error };
  }

  const appliedIds: string[] = [];
  try {
    for (const operation of input.operations) {
      const result = await input.apply(operation);
      if (!result.ok) {
        const rollback = await compensate(input.reset, appliedIds);
        return {
          ok: false,
          operationIds: [],
          error: failureMessage(
            result.error ?? `미리보기 작업 적용 실패: ${operation.id}`,
            rollback,
          ),
          rollbackStatus: rollback.status,
          dirtyBaseline: !rollback.ok,
        };
      }
      appliedIds.push(operation.id);
    }
    return { ok: true, operationIds: appliedIds };
  } catch (error) {
    const rollback = await compensate(input.reset, appliedIds);
    return {
      ok: false,
      operationIds: [],
      error: failureMessage(error instanceof Error ? error.message : String(error), rollback),
      rollbackStatus: rollback.status,
      dirtyBaseline: !rollback.ok,
    };
  }
}

async function compensate(
  reset: (operationIds: string[]) => Promise<PreviewMutationResult>,
  appliedIds: string[],
): Promise<{
  ok: boolean;
  status: 'not-required' | 'performed' | 'failed';
  error?: string;
}> {
  if (appliedIds.length === 0) return { ok: true, status: 'not-required' };
  try {
    const result = await reset([...appliedIds].reverse());
    if (!result.ok) {
      return {
        ok: false,
        status: 'failed',
        error: result.error ?? '미리보기 보상 초기화에 실패했습니다.',
      };
    }
    return { ok: true, status: 'performed' };
  } catch (error) {
    return {
      ok: false,
      status: 'failed',
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

function failureMessage(applyError: string, rollback: { ok: boolean; error?: string }): string {
  return rollback.ok
    ? applyError
    : `${applyError} 보상 초기화도 실패했습니다: ${rollback.error ?? 'unknown rollback error'}`;
}
