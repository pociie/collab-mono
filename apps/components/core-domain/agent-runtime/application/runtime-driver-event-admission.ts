import type {
  AgentRuntimeDriver,
  AgentRuntimeDriverCapabilities,
  AgentRuntimeDriverEvent,
  AgentRuntimeDriverExecutionInput,
  AgentRuntimeDriverResult,
  ExecutionSurface,
} from './ports/outbound/agent-runtime-driver.js';
import {
  classifySecretBearingMaterial,
  DefaultSecretBearingMaterialPolicy,
  SecretBearingMaterialClassificationError,
  type SecretBearingMaterialFieldCategory,
  type SecretBearingMaterialFinding,
  type SecretBearingMaterialPolicy,
  type SecretBearingMaterialRuleId,
} from '../domain/tooling/secret-bearing-material-policy.js';

const MAX_DRIVER_MATERIAL_NODES = 10_000;
const MAX_DRIVER_MATERIAL_DEPTH = 100;
const NATIVE_ERROR_STACK_DESCRIPTOR = Object.getOwnPropertyDescriptor(new Error(), 'stack');
const RUNTIME_DRIVER_EVENT_TYPES = new Set([
  'driver_selected',
  'runtime_manifest_snapshot',
  'context_assembly',
  'runtime_tools_projected',
  'context_inspection',
  'continuation_loaded',
  'handoff_package_created',
  'handoff_reload_loaded',
  'handoff_reload_deferred',
  'guardrail',
  'tool_call',
  'model_trace',
  'model_started',
  'reasoning_delta',
  'text_delta',
  'output_created',
  'workflow_observation_recorded',
]);

export class RuntimeDriverCancellationError extends Error {
  constructor() {
    super('Runtime driver execution was cancelled.');
    this.name = 'AbortError';
  }
}

export function throwIfRuntimeDriverCancelled(signal?: AbortSignal): void {
  if (signal?.aborted) throw new RuntimeDriverCancellationError();
}

function observeLateRejection(operation: PromiseLike<unknown>): void {
  void Promise.resolve(operation).catch(() => undefined);
}

export function requestRuntimeIteratorReturn(iterator: AsyncIterator<unknown>): void {
  try {
    const returned = iterator.return?.();
    if (returned) observeLateRejection(returned);
  } catch {
    // Cancellation cleanup is best-effort and must not hold the caller open.
  }
}

export async function nextRuntimeDriverEventOrCancelled<T>(
  iterator: AsyncIterator<T>,
  signal?: AbortSignal,
): Promise<IteratorResult<T> | undefined> {
  if (signal?.aborted) {
    requestRuntimeIteratorReturn(iterator);
    return undefined;
  }

  const next = Promise.resolve().then(() => iterator.next());
  if (!signal) return next;

  let resolveAbort: (() => void) | undefined;
  const aborted = new Promise<void>(resolve => {
    resolveAbort = resolve;
  });
  const onAbort = () => resolveAbort?.();
  signal.addEventListener('abort', onAbort, { once: true });
  if (signal.aborted) onAbort();

  const outcome = await Promise.race([
    next.then(value => ({ kind: 'next' as const, value })),
    aborted.then(() => ({ kind: 'aborted' as const })),
  ]);
  signal.removeEventListener('abort', onAbort);

  if (outcome.kind === 'aborted') {
    observeLateRejection(next);
    requestRuntimeIteratorReturn(iterator);
    return undefined;
  }
  if (signal.aborted) {
    requestRuntimeIteratorReturn(iterator);
    return undefined;
  }
  return outcome.value;
}

export type RuntimeDriverMaterialAdmissionReasonCode =
  | 'secret_bearing_material_detected'
  | 'secret_material_classification_failed'
  | 'secret_material_unclassifiable';

export class RuntimeDriverMaterialAdmissionError extends Error {
  constructor(
    readonly reasonCode: RuntimeDriverMaterialAdmissionReasonCode,
    readonly fieldCategories: readonly SecretBearingMaterialFieldCategory[],
    readonly ruleIds: readonly SecretBearingMaterialRuleId[],
    readonly findingCount: number,
  ) {
    super(`Runtime driver material admission blocked: ${reasonCode}.`);
    this.name = 'RuntimeDriverMaterialAdmissionError';
  }
}

class RuntimeDriverMaterialUninspectableError extends Error {}

export class RuntimeDriverMaterialAdmission {
  constructor(
    private readonly secretPolicy: SecretBearingMaterialPolicy = new DefaultSecretBearingMaterialPolicy(),
  ) {}

  admitEvent(event: AgentRuntimeDriverEvent): AgentRuntimeDriverEvent {
    try {
      const eventType = this.requiredOwnDataProperty(event, 'type');
      if (typeof eventType !== 'string' || !RUNTIME_DRIVER_EVENT_TYPES.has(eventType)) {
        throw new RuntimeDriverMaterialUninspectableError();
      }
      switch (eventType) {
        case 'tool_call':
        case 'model_trace':
          this.assertMaterialAllowed(
            'driver_tool_detail',
            this.optionalOwnDataProperty(event, 'detail'),
          );
          break;
        case 'reasoning_delta':
          this.assertMaterialAllowed(
            'driver_reasoning',
            this.requiredOwnString(event, 'text', 'driver_reasoning'),
          );
          break;
        case 'text_delta':
          this.assertMaterialAllowed(
            'driver_text_delta',
            this.requiredOwnString(event, 'text', 'driver_text_delta'),
          );
          break;
        case 'output_created':
          this.assertMaterialAllowed(
            'driver_output',
            this.requiredOwnDataProperty(event, 'output'),
          );
          break;
        default:
          break;
      }
    } catch (error) {
      if (error instanceof RuntimeDriverMaterialAdmissionError) throw error;
      throw this.uninspectableAdmissionError('driver_event');
    }
    return event;
  }

  admitResult(result: AgentRuntimeDriverResult): AgentRuntimeDriverResult {
    let events: readonly unknown[];
    let output: unknown;
    try {
      events = this.arrayDataValues(this.requiredOwnDataProperty(result, 'events'));
      output = this.requiredOwnDataProperty(result, 'output');
      if (output === null || typeof output !== 'object') {
        throw new RuntimeDriverMaterialUninspectableError();
      }
    } catch {
      throw this.uninspectableAdmissionError('driver_output');
    }
    for (const event of events) {
      this.admitEvent(event as AgentRuntimeDriverEvent);
    }
    this.assertMaterialAllowed('driver_output', output);
    return result;
  }

  rethrowAdmittedDriverError(error: unknown): never {
    if (typeof error === 'string') {
      this.assertMaterialAllowed('driver_error', error);
      throw error;
    }
    if (error !== null && typeof error === 'object') {
      this.assertMaterialAllowed('driver_error', error);
      throw error;
    }
    throw this.uninspectableAdmissionError('driver_error');
  }

  private assertMaterialAllowed(
    fieldCategory: SecretBearingMaterialFieldCategory,
    material: unknown,
  ): void {
    if (material === undefined || material === null) return;

    let findings: readonly SecretBearingMaterialFinding[];
    try {
      findings = this.classifyStrings(fieldCategory, material);
    } catch (error) {
      throw new RuntimeDriverMaterialAdmissionError(
        error instanceof RuntimeDriverMaterialUninspectableError
          ? 'secret_material_unclassifiable'
          : 'secret_material_classification_failed',
        [fieldCategory],
        [],
        0,
      );
    }

    if (findings.length === 0) return;
    throw new RuntimeDriverMaterialAdmissionError(
      'secret_bearing_material_detected',
      [...new Set(findings.map(finding => finding.fieldCategory))],
      [...new Set(findings.map(finding => finding.ruleId))],
      findings.length,
    );
  }

  private classifyStrings(
    fieldCategory: SecretBearingMaterialFieldCategory,
    material: unknown,
  ): readonly SecretBearingMaterialFinding[] {
    const findings: SecretBearingMaterialFinding[] = [];
    const seen = new Set<object>();
    let nodeCount = 0;

    const visit = (value: unknown, depth: number): void => {
      nodeCount += 1;
      if (nodeCount > MAX_DRIVER_MATERIAL_NODES || depth > MAX_DRIVER_MATERIAL_DEPTH) {
        throw new RuntimeDriverMaterialUninspectableError();
      }
      if (typeof value === 'string') {
        findings.push(
          ...classifySecretBearingMaterial(this.secretPolicy, {
            fieldCategory,
            text: value,
          }).findings,
        );
        return;
      }
      if (
        value === undefined ||
        value === null ||
        typeof value === 'boolean' ||
        typeof value === 'number'
      )
        return;
      if (
        typeof value === 'symbol' ||
        typeof value === 'function' ||
        typeof value === 'bigint' ||
        typeof value !== 'object'
      ) {
        throw new RuntimeDriverMaterialUninspectableError();
      }
      if (seen.has(value)) return;
      seen.add(value);

      const prototype = Object.getPrototypeOf(value);
      const ownKeys = Reflect.ownKeys(value);
      const isArray = Array.isArray(value);
      const isError = value instanceof Error;
      const isPlainObject = prototype === null || prototype === Object.prototype;
      const findingCountBeforeObject = findings.length;
      this.rejectPrototypeAccessors(prototype);

      for (const key of ownKeys) {
        if (typeof key === 'symbol') {
          throw new RuntimeDriverMaterialUninspectableError();
        }
        if (isArray && key === 'length') continue;
        const descriptor = Object.getOwnPropertyDescriptor(value, key);
        if (!descriptor) {
          throw new RuntimeDriverMaterialUninspectableError();
        }
        if (!('value' in descriptor)) {
          if (this.isNativeErrorStackAccessor(value, key, descriptor)) continue;
          throw new RuntimeDriverMaterialUninspectableError();
        }
        visit(descriptor.value, depth + 1);
      }
      if (!isArray && !isError && !isPlainObject && findings.length === findingCountBeforeObject) {
        throw new RuntimeDriverMaterialUninspectableError();
      }
    };

    try {
      visit(material, 0);
    } catch (error) {
      if (error instanceof RuntimeDriverMaterialUninspectableError) throw error;
      if (error instanceof SecretBearingMaterialClassificationError) throw error;
      throw new RuntimeDriverMaterialUninspectableError();
    }
    return findings;
  }

  private isNativeErrorStackAccessor(
    value: object,
    key: string,
    descriptor: PropertyDescriptor,
  ): boolean {
    return (
      value instanceof Error &&
      key === 'stack' &&
      descriptor.get === NATIVE_ERROR_STACK_DESCRIPTOR?.get &&
      descriptor.set === NATIVE_ERROR_STACK_DESCRIPTOR?.set
    );
  }

  private rejectPrototypeAccessors(prototype: object | null): void {
    let current = prototype;
    while (current && current !== Object.prototype) {
      for (const key of Reflect.ownKeys(current)) {
        const descriptor = Object.getOwnPropertyDescriptor(current, key);
        if (!descriptor || !('value' in descriptor)) {
          throw new RuntimeDriverMaterialUninspectableError();
        }
      }
      current = Object.getPrototypeOf(current);
    }
  }

  private requiredOwnDataProperty(target: unknown, key: PropertyKey): unknown {
    if (target === null || typeof target !== 'object') {
      throw new RuntimeDriverMaterialUninspectableError();
    }
    const descriptor = Object.getOwnPropertyDescriptor(target, key);
    if (!descriptor || !('value' in descriptor)) {
      throw new RuntimeDriverMaterialUninspectableError();
    }
    return descriptor.value;
  }

  private optionalOwnDataProperty(target: unknown, key: PropertyKey): unknown {
    if (target === null || typeof target !== 'object') {
      throw new RuntimeDriverMaterialUninspectableError();
    }
    const descriptor = Object.getOwnPropertyDescriptor(target, key);
    if (!descriptor) return undefined;
    if (!('value' in descriptor)) {
      throw new RuntimeDriverMaterialUninspectableError();
    }
    return descriptor.value;
  }

  private requiredOwnString(
    target: unknown,
    key: PropertyKey,
    fieldCategory: SecretBearingMaterialFieldCategory,
  ): string {
    const value = this.requiredOwnDataProperty(target, key);
    if (typeof value !== 'string') {
      throw this.uninspectableAdmissionError(fieldCategory);
    }
    return value;
  }

  private arrayDataValues(value: unknown): readonly unknown[] {
    if (!Array.isArray(value)) {
      throw new RuntimeDriverMaterialUninspectableError();
    }
    const length = this.requiredOwnDataProperty(value, 'length');
    if (!Number.isSafeInteger(length) || (length as number) < 0) {
      throw new RuntimeDriverMaterialUninspectableError();
    }
    const entries: unknown[] = [];
    for (let index = 0; index < (length as number); index += 1) {
      entries.push(this.requiredOwnDataProperty(value, String(index)));
    }
    return entries;
  }

  private uninspectableAdmissionError(
    fieldCategory: SecretBearingMaterialFieldCategory,
  ): RuntimeDriverMaterialAdmissionError {
    return new RuntimeDriverMaterialAdmissionError(
      'secret_material_unclassifiable',
      [fieldCategory],
      [],
      0,
    );
  }
}

class MaterialAdmittingAgentRuntimeDriver implements AgentRuntimeDriver {
  constructor(
    private readonly delegate: AgentRuntimeDriver,
    private readonly admission: RuntimeDriverMaterialAdmission,
  ) {}

  get surface(): ExecutionSurface {
    return this.delegate.surface;
  }

  get capabilities(): AgentRuntimeDriverCapabilities {
    return this.delegate.capabilities;
  }

  async *stream(input: AgentRuntimeDriverExecutionInput): AsyncIterable<AgentRuntimeDriverEvent> {
    let iterator: AsyncIterator<AgentRuntimeDriverEvent>;
    try {
      iterator = this.delegate.stream(input)[Symbol.asyncIterator]();
    } catch (error) {
      this.admission.rethrowAdmittedDriverError(error);
    }
    while (true) {
      let next: IteratorResult<AgentRuntimeDriverEvent> | undefined;
      try {
        next = await nextRuntimeDriverEventOrCancelled(iterator, input.cancellationSignal);
      } catch (error) {
        this.admission.rethrowAdmittedDriverError(error);
      }
      if (!next) return;
      if (next.done) return;
      if (input.cancellationSignal?.aborted) return;
      yield this.admission.admitEvent(next.value);
    }
  }

  async run(input: AgentRuntimeDriverExecutionInput): Promise<AgentRuntimeDriverResult> {
    throwIfRuntimeDriverCancelled(input.cancellationSignal);
    let result: AgentRuntimeDriverResult;
    try {
      result = await this.delegate.run(input);
    } catch (error) {
      return this.admission.rethrowAdmittedDriverError(error);
    }
    throwIfRuntimeDriverCancelled(input.cancellationSignal);
    return this.admission.admitResult(result);
  }
}

export function admitRuntimeDriverMaterial(
  driver: AgentRuntimeDriver,
  admission: RuntimeDriverMaterialAdmission = new RuntimeDriverMaterialAdmission(),
): AgentRuntimeDriver {
  return new MaterialAdmittingAgentRuntimeDriver(driver, admission);
}
