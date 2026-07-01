import {
  Decision,
} from './decision.js';
import type {
  GateCreateInput,
} from './gate.js';
import {
  GateRef,
} from './gate-ref.js';
import {
  Signal,
} from './signal.js';

export interface GateConfidenceSource {
  readonly decision: string;
  readonly score: number;
  readonly threshold: number;
  readonly missingContext?: readonly string[];
  readonly risks?: readonly string[];
}

export interface GateConfidenceSnapshotSource {
  snapshot(): GateConfidenceSource;
}

export interface GateGuardrailSource {
  readonly hookName: string;
  readonly reason?: string;
}

export interface GateGuardrailDecisionSource extends GateGuardrailSource {
  readonly decision: string;
}

export interface GateGuardrailMaterialSnapshot {
  readonly hookName: string;
  readonly reason?: string;
}

export interface GateGuardrailDecisionPostureSnapshot {
  readonly decision: string;
  readonly blocksPreparation: boolean;
  readonly warnsPreparation: boolean;
}

export interface GateMaterialSource {
  readonly id?: string;
  readonly runtimePreparationId?: string;
  readonly confidence: GateConfidenceSource | GateConfidenceSnapshotSource;
  readonly blockingGuardrail?: GateGuardrailSource | GateGuardrailMaterial;
}

interface NormalizedGateMaterialSource {
  readonly id: string;
  readonly runtimePreparationId?: string;
  readonly confidence: GateConfidenceSource;
  readonly blockingGuardrail?: GateGuardrailSource;
}

export interface GateMaterialPreparation {
  prepare(source: GateMaterialSource): GateCreateInput;
}

export interface GateMaterialRefInput {
  readonly runtimePreparationId: string;
}

const cloneGateMaterialSource = (source: GateMaterialSource): NormalizedGateMaterialSource => ({
  id: gateMaterialId(source),
  runtimePreparationId: source.runtimePreparationId,
  confidence: normalizeConfidenceSource(source.confidence),
  blockingGuardrail: normalizeGuardrailSource(source.blockingGuardrail),
});

function normalizeConfidenceSource(
  source: GateConfidenceSource | GateConfidenceSnapshotSource,
): GateConfidenceSource {
  const snapshot = isGateConfidenceSnapshotSource(source)
    ? source.snapshot()
    : source;
  return {
    decision: snapshot.decision,
    score: snapshot.score,
    threshold: snapshot.threshold,
    missingContext: snapshot.missingContext
      ? [...snapshot.missingContext]
      : undefined,
    risks: snapshot.risks
      ? [...snapshot.risks]
      : undefined,
  };
}

function isGateConfidenceSnapshotSource(
  source: GateConfidenceSource | GateConfidenceSnapshotSource,
): source is GateConfidenceSnapshotSource {
  return 'snapshot' in source && typeof source.snapshot === 'function';
}

function normalizeGuardrailSource(
  source: GateMaterialSource['blockingGuardrail'],
): GateGuardrailSource | undefined {
  if (!source) {
    return undefined;
  }

  const snapshot = source instanceof GateGuardrailMaterial
    ? source.snapshot()
    : source;

  return snapshot
    ? {
        hookName: snapshot.hookName,
        reason: snapshot.reason,
      }
    : undefined;
}

function gateMaterialId(source: GateMaterialSource): string {
  if (source.id) {
    return source.id;
  }

  if (source.runtimePreparationId) {
    return GateMaterialRef.fromRuntimePreparation({
      runtimePreparationId: source.runtimePreparationId,
    }).id();
  }

  throw new Error('Gate material requires an id or runtime preparation id.');
}

export class GateGuardrailMaterial {
  private constructor(private readonly value?: GateGuardrailMaterialSnapshot) {}

  static firstBlockingSource<TSource extends GateGuardrailDecisionSource>(
    sources: readonly TSource[],
  ): TSource | undefined {
    return sources.find(source => this.fromDecisionSource(source).blocksPreparation());
  }

  static from(source?: GateGuardrailSource): GateGuardrailMaterial {
    return new GateGuardrailMaterial(source
      ? {
          hookName: source.hookName,
          reason: source.reason,
        }
      : undefined);
  }

  static fromDecisionSource(source: GateGuardrailDecisionSource): GateGuardrailMaterial {
    if (!GateGuardrailDecisionPosture.from(source).blocksPreparation()) {
      return new GateGuardrailMaterial();
    }

    return GateGuardrailMaterial.from(source);
  }

  present(): boolean {
    return this.value !== undefined;
  }

  blocksPreparation(): boolean {
    return this.present();
  }

  snapshot(): GateGuardrailMaterialSnapshot | undefined {
    if (!this.value) {
      return undefined;
    }

    return {
      hookName: this.value.hookName,
      reason: this.value.reason,
    };
  }
}

export class GateMaterialRef {
  private constructor(private readonly runtimePreparationIdValue: string) {}

  static fromRuntimePreparation(input: GateMaterialRefInput): GateMaterialRef {
    return new GateMaterialRef(input.runtimePreparationId);
  }

  ref(): GateRef {
    return GateRef.of(this.id());
  }

  id(): string {
    return `${this.runtimePreparationIdValue}-gate`;
  }
}

export class GateGuardrailDecisionPosture {
  private constructor(private readonly value: GateGuardrailDecisionPostureSnapshot) {}

  static from(source: GateGuardrailDecisionSource): GateGuardrailDecisionPosture {
    return new GateGuardrailDecisionPosture({
      decision: source.decision,
      blocksPreparation: source.decision === 'block',
      warnsPreparation: source.decision === 'warn',
    });
  }

  blocksPreparation(): boolean {
    return this.value.blocksPreparation;
  }

  warnsPreparation(): boolean {
    return this.value.warnsPreparation;
  }

  snapshot(): GateGuardrailDecisionPostureSnapshot {
    return { ...this.value };
  }
}

export class DefaultGateMaterialPreparation implements GateMaterialPreparation {
  prepare(source: GateMaterialSource): GateCreateInput {
    const material = cloneGateMaterialSource(source);
    const signals = this.signalsFrom(material);
    return {
      id: material.id!,
      signals,
      decision: this.decisionFrom(material),
    };
  }

  private signalsFrom(source: NormalizedGateMaterialSource): readonly Signal[] {
    const signals: Signal[] = [
      this.confidenceSignal(source),
    ];

    this.includeBlockingGuardrailSignal(signals, source);
    this.includeMissingContextSignal(signals, source);

    return signals;
  }

  private decisionFrom(source: NormalizedGateMaterialSource): Decision {
    const interruptionReason = this.interruptionReason(source);
    if (interruptionReason) {
      return Decision.blocked(interruptionReason);
    }

    return Decision.proceed('Runtime preparation gate passed.');
  }

  private interruptionReason(source: NormalizedGateMaterialSource): string | undefined {
    return this.guardrailInterruptionReason(source) ??
      this.contextInterruptionReason(source) ??
      this.stopInterruptionReason(source);
  }

  private confidenceSignal(source: NormalizedGateMaterialSource): Signal {
    return Signal.confidence({
      decision: source.confidence.decision,
      score: source.confidence.score,
      threshold: source.confidence.threshold,
    });
  }

  private includeBlockingGuardrailSignal(
    signals: Signal[],
    source: NormalizedGateMaterialSource,
  ): void {
    if (source.blockingGuardrail) {
      signals.push(Signal.guardrailBlocked(source.blockingGuardrail));
    }
  }

  private includeMissingContextSignal(
    signals: Signal[],
    source: NormalizedGateMaterialSource,
  ): void {
    if (source.confidence.decision === 'request_context') {
      signals.push(Signal.contextMissing(source.confidence.missingContext ?? []));
    }
  }

  private guardrailInterruptionReason(source: NormalizedGateMaterialSource): string | undefined {
    if (source.blockingGuardrail) {
      return source.blockingGuardrail.reason ??
        `${source.blockingGuardrail.hookName} blocked runtime preparation.`;
    }

    return undefined;
  }

  private contextInterruptionReason(source: NormalizedGateMaterialSource): string | undefined {
    if (source.confidence.decision !== 'request_context') {
      return undefined;
    }

    const missingContext = source.confidence.missingContext ?? [];
    return missingContext.length
      ? `Missing context: ${missingContext.join(', ')}`
      : 'Runtime confidence requires additional context.';
  }

  private stopInterruptionReason(source: NormalizedGateMaterialSource): string | undefined {
    if (source.confidence.decision === 'stop') {
      const risks = source.confidence.risks ?? [];
      return risks.length
        ? `Runtime confidence stopped execution: ${risks.join(', ')}`
        : 'Runtime confidence stopped execution.';
    }

    return undefined;
  }
}
