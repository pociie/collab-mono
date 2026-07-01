import type {
  RuntimePreparationRefSnapshot,
  RuntimePreparationRefSource,
} from './preparation-ref.js';
import {
  RuntimePreparationRef,
} from './preparation-ref.js';

export interface RuntimePreparationClearanceInput {
  readonly canProceed: boolean;
  readonly interruptionReason?: string;
}

export interface RuntimePreparationClearanceSource {
  canProceed(): boolean;
  interruptionReason(): string | undefined;
}

export type RuntimePreparationClearanceMaterial =
  | RuntimePreparationClearanceInput
  | RuntimePreparationClearance
  | RuntimePreparationClearanceSource;

export interface RuntimePreparationClearanceSnapshot extends RuntimePreparationClearanceInput {
  readonly interrupted: boolean;
}

export interface RuntimePreparationMaterialPlanSource {
  readonly preparationId: string;
  readonly planRef: string;
  readonly contextPackageRef: string;
  readonly handoffPackageRef?: string;
  readonly configurationRef: string;
  readonly capabilityManifestRef?: string;
  readonly gateRef: string;
  readonly clearanceRef: string;
  readonly clearance: RuntimePreparationClearanceInput;
}

export type RuntimePreparationMaterialRefInput =
  | string
  | RuntimePreparationRefSnapshot
  | RuntimePreparationRefSource
  | RuntimePreparationRefSnapshotSource;

export interface RuntimePreparationRefSnapshotSource {
  snapshot(): RuntimePreparationRefSnapshot;
}

export type RuntimePreparationCapabilityManifestRefInput =
  | RuntimePreparationMaterialRefInput
  | RuntimePreparationCapabilityManifestMaterial;

export interface RuntimePreparationCapabilityManifestMaterialSourceInput {
  readonly preparationId?: RuntimePreparationMaterialRefInput;
  readonly capabilities?: readonly unknown[];
}

export interface RuntimePreparationMaterialPlanInput {
  readonly preparationId: RuntimePreparationMaterialRefInput;
  readonly planRef: RuntimePreparationMaterialRefInput;
  readonly contextPackageRef: RuntimePreparationMaterialRefInput;
  readonly handoffPackageRef?: RuntimePreparationMaterialRefInput;
  readonly configurationRef: RuntimePreparationMaterialRefInput;
  readonly capabilityManifestRef?: RuntimePreparationCapabilityManifestRefInput;
  readonly capabilityManifest?: RuntimePreparationCapabilityManifestMaterialSourceInput;
  readonly gateRef: RuntimePreparationMaterialRefInput;
  readonly clearanceRef?: RuntimePreparationMaterialRefInput;
  readonly clearance: RuntimePreparationClearanceMaterial;
}

export interface RuntimePreparationCapabilityManifestMaterialInput {
  readonly preparationId: RuntimePreparationMaterialRefInput;
  readonly capabilityCount: number;
}

export interface RuntimePreparationClearanceMaterialRefInput {
  readonly preparationId: RuntimePreparationMaterialRefInput;
}

const cloneMaterialPlanSource = (
  source: RuntimePreparationMaterialPlanSource,
): RuntimePreparationMaterialPlanSource => ({
  ...source,
  clearance: { ...source.clearance },
});

const normalizeMaterialPlanInput = (
  input: RuntimePreparationMaterialPlanInput,
): RuntimePreparationMaterialPlanSource => ({
  preparationId: materialRefId(input.preparationId),
  planRef: materialRefId(input.planRef),
  contextPackageRef: materialRefId(input.contextPackageRef),
  handoffPackageRef: input.handoffPackageRef
    ? materialRefId(input.handoffPackageRef)
    : undefined,
  configurationRef: materialRefId(input.configurationRef),
  capabilityManifestRef: capabilityManifestRefId(input),
  gateRef: materialRefId(input.gateRef),
  clearanceRef: clearanceRefId(input.clearanceRef, input.preparationId),
  clearance: normalizeClearanceInput(input.clearance),
});

export class RuntimePreparationClearance {
  private constructor(private readonly value: RuntimePreparationClearanceSnapshot) {}

  static from(input: RuntimePreparationClearanceInput): RuntimePreparationClearance {
    return new RuntimePreparationClearance({
      canProceed: input.canProceed,
      interruptionReason: input.interruptionReason,
      interrupted: !input.canProceed,
    });
  }

  canProceed(): boolean {
    return this.value.canProceed;
  }

  interrupted(): boolean {
    return this.value.interrupted;
  }

  interruptionReason(): string | undefined {
    return this.value.interruptionReason;
  }

  snapshot(): RuntimePreparationClearanceSnapshot {
    return { ...this.value };
  }
}

function normalizeClearanceInput(
  input: RuntimePreparationClearanceMaterial,
): RuntimePreparationClearanceInput {
  if (input instanceof RuntimePreparationClearance) {
    return {
      canProceed: input.canProceed(),
      interruptionReason: input.interruptionReason(),
    };
  }

  if (isRuntimePreparationClearanceSource(input)) {
    return {
      canProceed: input.canProceed(),
      interruptionReason: input.interruptionReason(),
    };
  }

  return { ...input };
}

function isRuntimePreparationClearanceSource(
  input: RuntimePreparationClearanceMaterial,
): input is RuntimePreparationClearanceSource {
  return typeof input.canProceed === 'function' &&
    typeof input.interruptionReason === 'function';
}

export class RuntimePreparationCapabilityManifestMaterial {
  private constructor(
    private readonly preparationRefId: string,
    private readonly capabilityCountValue: number,
  ) {}

  static from(
    input: RuntimePreparationCapabilityManifestMaterialInput,
  ): RuntimePreparationCapabilityManifestMaterial {
    const capabilityCount = Math.trunc(input.capabilityCount);

    if (!Number.isFinite(capabilityCount) || capabilityCount < 0) {
      throw new Error('Capability count must be a finite non-negative number.');
    }

    return new RuntimePreparationCapabilityManifestMaterial(
      materialRefId(input.preparationId),
      capabilityCount,
    );
  }

  static fromCapabilitySources(input: {
    readonly preparationId: RuntimePreparationMaterialRefInput;
    readonly capabilities?: readonly unknown[];
  }): RuntimePreparationCapabilityManifestMaterial {
    return RuntimePreparationCapabilityManifestMaterial.from({
      preparationId: input.preparationId,
      capabilityCount: input.capabilities?.length ?? 0,
    });
  }

  required(): boolean {
    return this.capabilityCountValue > 0;
  }

  manifestRef(): RuntimePreparationRefSource | undefined {
    if (!this.required()) {
      return undefined;
    }

    return refSource(`${this.preparationRefId}-capability-manifest`);
  }

  capabilityCount(): number {
    return this.capabilityCountValue;
  }
}

export class RuntimePreparationClearanceMaterialRef {
  private constructor(private readonly preparationRefId: string) {}

  static from(
    input: RuntimePreparationClearanceMaterialRefInput,
  ): RuntimePreparationClearanceMaterialRef {
    return new RuntimePreparationClearanceMaterialRef(materialRefId(input.preparationId));
  }

  ref(): RuntimePreparationRef {
    return RuntimePreparationRef.of(this.id());
  }

  id(): string {
    return `${this.preparationRefId}-clearance`;
  }
}

export class RuntimePreparationMaterialPlan {
  private constructor(private readonly source: RuntimePreparationMaterialPlanSource) {}

  static from(input: RuntimePreparationMaterialPlanInput): RuntimePreparationMaterialPlan {
    const source = normalizeMaterialPlanInput(input);

    RuntimePreparationRef.of(source.preparationId);
    RuntimePreparationRef.of(source.planRef);
    RuntimePreparationRef.of(source.contextPackageRef);
    RuntimePreparationRef.of(source.configurationRef);
    RuntimePreparationRef.of(source.gateRef);
    RuntimePreparationRef.of(source.clearanceRef);

    if (source.handoffPackageRef) {
      RuntimePreparationRef.of(source.handoffPackageRef);
    }

    if (source.capabilityManifestRef) {
      RuntimePreparationRef.of(source.capabilityManifestRef);
    }

    return new RuntimePreparationMaterialPlan(cloneMaterialPlanSource(source));
  }

  preparationId(): string {
    return this.source.preparationId;
  }

  plan(): RuntimePreparationRefSource {
    return refSource(this.source.planRef);
  }

  contextPackage(): RuntimePreparationRefSource {
    return refSource(this.source.contextPackageRef);
  }

  handoffPackage(): RuntimePreparationRefSource | undefined {
    return this.source.handoffPackageRef
      ? refSource(this.source.handoffPackageRef)
      : undefined;
  }

  configuration(): RuntimePreparationRefSource {
    return refSource(this.source.configurationRef);
  }

  capabilityManifest(): RuntimePreparationRefSource | undefined {
    return this.source.capabilityManifestRef
      ? refSource(this.source.capabilityManifestRef)
      : undefined;
  }

  gate(): RuntimePreparationRefSource {
    return refSource(this.source.gateRef);
  }

  clearance(): RuntimePreparationRefSource {
    return refSource(this.source.clearanceRef);
  }

  clearanceOutcome(): RuntimePreparationClearance {
    return RuntimePreparationClearance.from(this.source.clearance);
  }

  clearanceInput(): RuntimePreparationClearanceInput {
    const outcome = this.clearanceOutcome();
    return {
      canProceed: outcome.canProceed(),
      interruptionReason: outcome.interruptionReason(),
    };
  }

  snapshot(): RuntimePreparationMaterialPlanSource {
    return cloneMaterialPlanSource(this.source);
  }
}

export interface RuntimePreparationMaterialPreparation {
  prepare(source: RuntimePreparationMaterialPlanInput): RuntimePreparationMaterialPlan;
}

export class DefaultRuntimePreparationMaterialPreparation implements RuntimePreparationMaterialPreparation {
  prepare(source: RuntimePreparationMaterialPlanInput): RuntimePreparationMaterialPlan {
    return RuntimePreparationMaterialPlan.from(source);
  }
}

function materialRefId(input: RuntimePreparationMaterialRefInput): string {
  if (typeof input === 'string') {
    return input;
  }

  if ('ref' in input) {
    return input.ref().toString();
  }

  if ('snapshot' in input) {
    return input.snapshot().id;
  }

  return input.id;
}

function capabilityManifestRefId(
  input: RuntimePreparationMaterialPlanInput,
): string | undefined {
  if (input.capabilityManifestRef instanceof RuntimePreparationCapabilityManifestMaterial) {
    return input.capabilityManifestRef.manifestRef()?.ref().toString();
  }

  if (input.capabilityManifestRef) {
    return materialRefId(input.capabilityManifestRef);
  }

  if (input.capabilityManifest) {
    return RuntimePreparationCapabilityManifestMaterial
      .fromCapabilitySources({
        preparationId: input.capabilityManifest.preparationId ?? input.preparationId,
        capabilities: input.capabilityManifest.capabilities,
      })
      .manifestRef()
      ?.ref()
      .toString();
  }

  return undefined;
}

function clearanceRefId(
  input: RuntimePreparationMaterialRefInput | undefined,
  preparationId: RuntimePreparationMaterialRefInput,
): string {
  if (input) {
    return materialRefId(input);
  }

  return RuntimePreparationClearanceMaterialRef.from({ preparationId }).id();
}

function refSource(id: string): RuntimePreparationRefSource {
  return {
    ref: () => RuntimePreparationRef.of(id),
  };
}
