import {
  RuntimePreparationRef,
  type RuntimePreparationRefSnapshot,
} from './preparation-ref.js';

export interface PreparationMaterialSnapshot {
  readonly plan?: RuntimePreparationRefSnapshot;
  readonly capabilityManifest?: RuntimePreparationRefSnapshot;
  readonly contextPackage?: RuntimePreparationRefSnapshot;
  readonly handoffPackage?: RuntimePreparationRefSnapshot;
  readonly configuration?: RuntimePreparationRefSnapshot;
  readonly gate?: RuntimePreparationRefSnapshot;
  readonly clearance?: RuntimePreparationRefSnapshot;
}

type MaterialSlot =
  | 'plan'
  | 'capabilityManifest'
  | 'contextPackage'
  | 'handoffPackage'
  | 'configuration'
  | 'gate'
  | 'clearance';

export interface PreparationMaterialPresenceSnapshot {
  readonly present: readonly MaterialSlot[];
  readonly missing: readonly MaterialSlot[];
  readonly hasPlan: boolean;
  readonly hasConfiguration: boolean;
  readonly hasGate: boolean;
  readonly hasClearance: boolean;
}

export class PreparationMaterialPresence {
  private constructor(
    private readonly slotInventory: PreparationMaterialSlotInventory,
  ) {}

  static fromSnapshot(snapshot: PreparationMaterialSnapshot, required: readonly MaterialSlot[] = []): PreparationMaterialPresence {
    return new PreparationMaterialPresence(
      PreparationMaterialSlotInventory.fromSnapshot({ snapshot, required }),
    );
  }

  hasPlan(): boolean {
    return this.has('plan');
  }

  hasConfiguration(): boolean {
    return this.has('configuration');
  }

  hasGate(): boolean {
    return this.has('gate');
  }

  hasClearance(): boolean {
    return this.has('clearance');
  }

  missing(): readonly MaterialSlot[] {
    return this.slotInventory.missing();
  }

  snapshot(): PreparationMaterialPresenceSnapshot {
    return {
      present: this.slotInventory.present(),
      missing: this.missing(),
      hasPlan: this.hasPlan(),
      hasConfiguration: this.hasConfiguration(),
      hasGate: this.hasGate(),
      hasClearance: this.hasClearance(),
    };
  }

  private has(slot: MaterialSlot): boolean {
    return this.slotInventory.has(slot);
  }
}

class PreparationMaterialSlotInventory {
  private constructor(
    private readonly presentSlotsValue: readonly MaterialSlot[],
    private readonly requiredSlotsValue: readonly MaterialSlot[],
  ) {}

  static fromSnapshot(input: {
    readonly snapshot: PreparationMaterialSnapshot;
    readonly required: readonly MaterialSlot[];
  }): PreparationMaterialSlotInventory {
    return new PreparationMaterialSlotInventory(
      PreparationMaterialSlotInventory.presentSlots(input.snapshot),
      [...input.required],
    );
  }

  has(slot: MaterialSlot): boolean {
    return this.presentSlotsValue.includes(slot);
  }

  present(): readonly MaterialSlot[] {
    return [...this.presentSlotsValue];
  }

  missing(): readonly MaterialSlot[] {
    return this.requiredSlotsValue.filter(slot => !this.has(slot));
  }

  private static presentSlots(snapshot: PreparationMaterialSnapshot): readonly MaterialSlot[] {
    return allMaterialSlots.filter(slot => Boolean(snapshot[slot]));
  }
}

const allMaterialSlots: readonly MaterialSlot[] = [
  'plan',
  'capabilityManifest',
  'contextPackage',
  'handoffPackage',
  'configuration',
  'gate',
  'clearance',
];

export class PreparationMaterial {
  private constructor(
    private plan?: RuntimePreparationRef,
    private capabilityManifest?: RuntimePreparationRef,
    private contextPackage?: RuntimePreparationRef,
    private handoffPackage?: RuntimePreparationRef,
    private configuration?: RuntimePreparationRef,
    private gate?: RuntimePreparationRef,
    private clearance?: RuntimePreparationRef,
  ) {}

  static empty(): PreparationMaterial {
    return new PreparationMaterial();
  }

  static fromSnapshot(snapshot: PreparationMaterialSnapshot): PreparationMaterial {
    return new PreparationMaterial(
      snapshot.plan ? RuntimePreparationRef.fromSnapshot(snapshot.plan) : undefined,
      snapshot.capabilityManifest ? RuntimePreparationRef.fromSnapshot(snapshot.capabilityManifest) : undefined,
      snapshot.contextPackage ? RuntimePreparationRef.fromSnapshot(snapshot.contextPackage) : undefined,
      snapshot.handoffPackage ? RuntimePreparationRef.fromSnapshot(snapshot.handoffPackage) : undefined,
      snapshot.configuration ? RuntimePreparationRef.fromSnapshot(snapshot.configuration) : undefined,
      snapshot.gate ? RuntimePreparationRef.fromSnapshot(snapshot.gate) : undefined,
      snapshot.clearance ? RuntimePreparationRef.fromSnapshot(snapshot.clearance) : undefined,
    );
  }

  acceptPlan(ref: RuntimePreparationRef): void {
    this.plan = this.accept('plan', ref);
  }

  acceptCapabilityManifest(ref: RuntimePreparationRef): void {
    this.capabilityManifest = this.accept('capabilityManifest', ref);
  }

  acceptContextPackage(ref: RuntimePreparationRef): void {
    this.contextPackage = this.accept('contextPackage', ref);
  }

  acceptHandoffPackage(ref: RuntimePreparationRef): void {
    this.handoffPackage = this.accept('handoffPackage', ref);
  }

  acceptConfiguration(ref: RuntimePreparationRef): void {
    this.configuration = this.accept('configuration', ref);
  }

  acceptGate(ref: RuntimePreparationRef): void {
    this.gate = this.accept('gate', ref);
  }

  acceptClearance(ref: RuntimePreparationRef): void {
    this.clearance = this.accept('clearance', ref);
  }

  hasPlan(): boolean {
    return this.presence().hasPlan();
  }

  matchesPlan(ref: RuntimePreparationRef): boolean {
    return this.plan?.equals(ref) ?? false;
  }

  hasConfiguration(): boolean {
    return this.presence().hasConfiguration();
  }

  hasGate(): boolean {
    return this.presence().hasGate();
  }

  hasClearance(): boolean {
    return this.presence().hasClearance();
  }

  missing(required: readonly MaterialSlot[]): readonly MaterialSlot[] {
    return this.presence(required).missing();
  }

  presence(required: readonly MaterialSlot[] = []): PreparationMaterialPresence {
    return PreparationMaterialPresence.fromSnapshot(this.snapshot(), required);
  }

  snapshot(): PreparationMaterialSnapshot {
    return {
      plan: this.plan?.snapshot(),
      capabilityManifest: this.capabilityManifest?.snapshot(),
      contextPackage: this.contextPackage?.snapshot(),
      handoffPackage: this.handoffPackage?.snapshot(),
      configuration: this.configuration?.snapshot(),
      gate: this.gate?.snapshot(),
      clearance: this.clearance?.snapshot(),
    };
  }

  private accept(slot: MaterialSlot, ref: RuntimePreparationRef): RuntimePreparationRef {
    const current = this.refFor(slot);
    if (current && !current.equals(ref)) {
      throw new Error(`Runtime preparation ${slot} reference cannot be replaced.`);
    }
    return ref;
  }

  private refFor(slot: MaterialSlot): RuntimePreparationRef | undefined {
    switch (slot) {
      case 'plan':
        return this.plan;
      case 'capabilityManifest':
        return this.capabilityManifest;
      case 'contextPackage':
        return this.contextPackage;
      case 'handoffPackage':
        return this.handoffPackage;
      case 'configuration':
        return this.configuration;
      case 'gate':
        return this.gate;
      case 'clearance':
        return this.clearance;
    }
  }
}

export type PreparationMaterialSlot = MaterialSlot;
