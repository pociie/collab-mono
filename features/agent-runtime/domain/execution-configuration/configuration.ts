import {
  Approval,
  type ApprovalSnapshot,
} from './approval.js';
import {
  Boundary,
  type GrantBoundaryFit,
  type GrantBoundaryFitSnapshot,
  type BoundarySnapshot,
} from './boundary.js';
import {
  CapabilityLink,
  type CapabilityLinkSnapshot,
} from './capability-link.js';
import {
  ConfigurationApprovalRequirement,
  type ConfigurationApprovalRequirementSnapshot,
} from './configuration-approval-requirement.js';
import {
  ConfigurationRef,
  type ConfigurationRefSnapshot,
} from './configuration-ref.js';
import {
  Contract,
  type ContractSnapshot,
} from './contract.js';
import {
  Grant,
  type GrantRef,
  type GrantSnapshot,
} from './grant.js';
import {
  type ExecutionSurface,
  Projection,
  type ProjectionSnapshot,
} from './projection.js';

export interface ConfigurationCreateInput {
  readonly id: string;
  readonly boundary?: Boundary;
  readonly contract?: Contract;
  readonly grants?: readonly Grant[];
  readonly approvals?: readonly Approval[];
  readonly capabilityLink?: CapabilityLink;
}

export interface ConfigurationSnapshot {
  readonly id: ConfigurationRefSnapshot;
  readonly grants: readonly GrantSnapshot[];
  readonly approvals: readonly ApprovalSnapshot[];
  readonly boundary: BoundarySnapshot;
  readonly contract: ContractSnapshot;
  readonly capabilityLink?: CapabilityLinkSnapshot;
}

export interface CapabilityManifestRefSource {
  ref(): { toString(): string };
  coverageSummary?(): string | undefined;
}

export interface ConfigurationGrantsSnapshot {
  readonly grants: readonly GrantSnapshot[];
  readonly grantCount: number;
  readonly approvalRequiredCount: number;
  readonly approvalRequiredGrantRefs: readonly string[];
  readonly grantRefs: readonly string[];
}

export class ConfigurationGrants {
  private constructor(private readonly grantsValue: readonly Grant[]) {}

  static from(grants: readonly Grant[]): ConfigurationGrants {
    return new ConfigurationGrants(grants.map(cloneGrant));
  }

  grantCount(): number {
    return this.grantsValue.length;
  }

  approvalRequiredCount(): number {
    return this.approvalRequiredGrantRefs().length;
  }

  hasApprovalRequiredGrant(): boolean {
    return this.approvalRequiredCount() > 0;
  }

  approvalRequiredGrantRefs(): readonly string[] {
    return this.approvalRequiredGrants().map(grant => grant.ref().toString());
  }

  grantRefs(): readonly string[] {
    return this.grantsValue.map(grant => grant.ref().toString());
  }

  grants(): readonly GrantSnapshot[] {
    return this.grantsValue.map(grant => grant.snapshot());
  }

  snapshot(): ConfigurationGrantsSnapshot {
    return {
      grants: this.grants(),
      grantCount: this.grantCount(),
      approvalRequiredCount: this.approvalRequiredCount(),
      approvalRequiredGrantRefs: this.approvalRequiredGrantRefs(),
      grantRefs: this.grantRefs(),
    };
  }

  private approvalRequiredGrants(): readonly Grant[] {
    return this.grantsValue.filter(grant => grant.approvalExposure().required());
  }
}

export interface ConfigurationApprovalsSnapshot {
  readonly approvals: readonly ApprovalSnapshot[];
  readonly approvalCount: number;
  readonly openApprovalCount: number;
  readonly openApprovalGrantRefs: readonly string[];
  readonly grantRefs: readonly string[];
}

export interface ConfigurationGrantBoundaryFitSnapshot {
  readonly grantRef: string;
  readonly fit: GrantBoundaryFitSnapshot;
}

export interface ConfigurationBoundaryFitSnapshot {
  readonly accepted: boolean;
  readonly reasons: readonly string[];
  readonly rejectedGrantRefs: readonly string[];
  readonly grantFits: readonly ConfigurationGrantBoundaryFitSnapshot[];
}

export interface ConfigurationRuntimeSurfaceSnapshot {
  readonly boundary: BoundarySnapshot;
  readonly contract: ContractSnapshot;
  readonly approvalRequirement: ConfigurationApprovalRequirementSnapshot;
  readonly capabilityLink?: CapabilityLinkSnapshot;
}

export interface ConfigurationProjectionMaterialSnapshot {
  readonly grants: ConfigurationGrantsSnapshot;
  readonly approvals: ConfigurationApprovalsSnapshot;
  readonly runtimeSurface: ConfigurationRuntimeSurfaceSnapshot;
}

export class ConfigurationApprovals {
  private constructor(private readonly approvalsValue: readonly Approval[]) {}

  static from(approvals: readonly Approval[]): ConfigurationApprovals {
    return new ConfigurationApprovals(approvals.map(cloneApproval));
  }

  approvalCount(): number {
    return this.approvalsValue.length;
  }

  openApprovalCount(): number {
    return this.openApprovalGrantRefs().length;
  }

  hasOpenApprovals(): boolean {
    return this.openApprovalCount() > 0;
  }

  openApprovalGrantRefs(): readonly string[] {
    return this.openApprovals().map(approval => approval.grantRef().toString());
  }

  grantRefs(): readonly string[] {
    return this.approvalsValue.map(approval => approval.grantRef().toString());
  }

  approvals(): readonly ApprovalSnapshot[] {
    return this.approvalsValue.map(approval => approval.snapshot());
  }

  snapshot(): ConfigurationApprovalsSnapshot {
    return {
      approvals: this.approvals(),
      approvalCount: this.approvalCount(),
      openApprovalCount: this.openApprovalCount(),
      openApprovalGrantRefs: this.openApprovalGrantRefs(),
      grantRefs: this.grantRefs(),
    };
  }

  private openApprovals(): readonly Approval[] {
    return this.approvalsValue.filter(approval => approval.openExposure().required());
  }
}

export class ConfigurationBoundaryFit {
  private constructor(private readonly grantFitsValue: readonly ConfigurationGrantBoundaryFit[]) {}

  static assess(input: {
    readonly grants: readonly Grant[];
    readonly boundary: Boundary;
  }): ConfigurationBoundaryFit {
    return new ConfigurationBoundaryFit(
      input.grants.map(grant => ConfigurationGrantBoundaryFit.assess({
        grant,
        boundary: input.boundary,
      })),
    );
  }

  accepted(): boolean {
    return this.rejectedGrantFits().length === 0;
  }

  rejectedGrantRefs(): readonly string[] {
    return this.rejectedGrantFits().map(grantFit => grantFit.grantRef());
  }

  reasons(): readonly string[] {
    return this.grantFitsValue.flatMap(grantFit => grantFit.reasons());
  }

  grantFits(): readonly ConfigurationGrantBoundaryFitSnapshot[] {
    return this.grantFitsValue.map(grantFit => grantFit.snapshot());
  }

  snapshot(): ConfigurationBoundaryFitSnapshot {
    return {
      accepted: this.accepted(),
      reasons: this.reasons(),
      rejectedGrantRefs: this.rejectedGrantRefs(),
      grantFits: this.grantFits(),
    };
  }

  private rejectedGrantFits(): readonly ConfigurationGrantBoundaryFit[] {
    return this.grantFitsValue.filter(grantFit => grantFit.rejected());
  }
}

export class ConfigurationRuntimeSurface {
  private constructor(
    private readonly boundaryValue: Boundary,
    private readonly contractValue: Contract,
    private readonly approvalRequirementValue: ConfigurationApprovalRequirementSnapshot,
    private readonly capabilityLinkValue?: CapabilityLink,
  ) {}

  static from(input: {
    readonly boundary: Boundary;
    readonly contract: Contract;
    readonly approvalRequirement: ConfigurationApprovalRequirement;
    readonly capabilityLink?: CapabilityLink;
  }): ConfigurationRuntimeSurface {
    return new ConfigurationRuntimeSurface(
      cloneBoundary(input.boundary),
      cloneContract(input.contract),
      cloneApprovalRequirementSnapshot(input.approvalRequirement.snapshot()),
      input.capabilityLink ? cloneCapabilityLink(input.capabilityLink) : undefined,
    );
  }

  requiresApproval(): boolean {
    return this.approvalRequirementValue.required;
  }

  approvalReasons(): readonly string[] {
    return [...this.approvalRequirementValue.reasons];
  }

  boundary(): BoundarySnapshot {
    return this.boundaryValue.snapshot();
  }

  contract(): ContractSnapshot {
    return this.contractValue.snapshot();
  }

  capabilityLink(): CapabilityLinkSnapshot | undefined {
    return this.capabilityLinkValue?.snapshot();
  }

  snapshot(): ConfigurationRuntimeSurfaceSnapshot {
    return {
      boundary: this.boundary(),
      contract: this.contract(),
      approvalRequirement: cloneApprovalRequirementSnapshot(this.approvalRequirementValue),
      capabilityLink: this.capabilityLink(),
    };
  }
}

export class ConfigurationProjectionMaterial {
  private constructor(
    private readonly grantsValue: ConfigurationGrants,
    private readonly approvalsValue: ConfigurationApprovals,
    private readonly runtimeSurfaceValue: ConfigurationRuntimeSurface,
  ) {}

  static from(input: {
    readonly grants: ConfigurationGrants;
    readonly approvals: ConfigurationApprovals;
    readonly runtimeSurface: ConfigurationRuntimeSurface;
  }): ConfigurationProjectionMaterial {
    return new ConfigurationProjectionMaterial(input.grants, input.approvals, input.runtimeSurface);
  }

  grants(): readonly GrantSnapshot[] {
    return this.grantsValue.grants();
  }

  approvals(): readonly ApprovalSnapshot[] {
    return this.approvalsValue.approvals();
  }

  boundary(): BoundarySnapshot {
    return this.runtimeSurfaceValue.boundary();
  }

  contract(): ContractSnapshot {
    return this.runtimeSurfaceValue.contract();
  }

  snapshot(): ConfigurationProjectionMaterialSnapshot {
    return {
      grants: this.grantsValue.snapshot(),
      approvals: this.approvalsValue.snapshot(),
      runtimeSurface: this.runtimeSurfaceValue.snapshot(),
    };
  }
}

export class Configuration {
  private readonly grants: Grant[];
  private readonly approvals: Approval[];
  private capabilityLink?: CapabilityLink;

  private constructor(
    private readonly id: ConfigurationRef,
    grants: readonly Grant[],
    approvals: readonly Approval[],
    private boundary: Boundary,
    private contract: Contract,
    capabilityLink?: CapabilityLink,
  ) {
    this.grants = grants.map(cloneGrant);
    this.approvals = approvals.map(cloneApproval);
    this.boundary = cloneBoundary(boundary);
    this.contract = cloneContract(contract);
    this.capabilityLink = capabilityLink ? cloneCapabilityLink(capabilityLink) : undefined;
  }

  static create(input: ConfigurationCreateInput): Configuration {
    const configuration = new Configuration(
      ConfigurationRef.of(input.id),
      [],
      [],
      input.boundary ?? Boundary.unrestricted(),
      input.contract ?? Contract.text(),
      input.capabilityLink,
    );

    for (const grant of input.grants ?? []) {
      configuration.allow(grant);
    }

    for (const approval of input.approvals ?? []) {
      configuration.requireApproval(approval);
    }

    return configuration;
  }

  static rehydrate(snapshot: ConfigurationSnapshot): Configuration {
    return new Configuration(
      ConfigurationRef.fromSnapshot(snapshot.id),
      snapshot.grants.map(Grant.fromSnapshot),
      snapshot.approvals.map(Approval.fromSnapshot),
      Boundary.fromSnapshot(snapshot.boundary),
      Contract.fromSnapshot(snapshot.contract),
      snapshot.capabilityLink ? CapabilityLink.fromSnapshot(snapshot.capabilityLink) : undefined,
    );
  }

  ref(): ConfigurationRef {
    return this.id;
  }

  acceptCapabilityManifest(manifest: CapabilityManifestRefSource): void {
    this.capabilityLink = CapabilityLink.to({
      manifestRef: manifest.ref().toString(),
      coverageSummary: manifest.coverageSummary?.(),
    });
  }

  allow(grant: Grant): void {
    this.ensureGrantIsNew(grant.ref());
    this.ensureGrantFitsBoundary(grant);
    this.grants.push(cloneGrant(grant));
  }

  requireApproval(approval: Approval): void {
    this.ensureApprovalTargetsKnownGrant(approval);
    this.approvals.push(cloneApproval(approval));
  }

  constrainTo(boundary: Boundary): void {
    this.ensureBoundaryKeepsExistingGrants(boundary);
    this.boundary = cloneBoundary(boundary);
  }

  expect(contract: Contract): void {
    this.contract = cloneContract(contract);
  }

  projectFor(surface: ExecutionSurface): Projection {
    const material = this.projectionMaterial();
    return Projection.from({
      surface,
      grants: material.grants(),
      approvals: material.approvals(),
      boundary: material.boundary(),
      contract: material.contract(),
    });
  }

  requiresApproval(): boolean {
    return this.approvalRequirement().required();
  }

  approvalRequirement(): ConfigurationApprovalRequirement {
    return ConfigurationApprovalRequirement.assess({
      contract: this.contract,
      grants: this.grants,
      approvals: this.approvals,
    });
  }

  runtimeSurface(): ConfigurationRuntimeSurface {
    return ConfigurationRuntimeSurface.from({
      boundary: this.boundary,
      contract: this.contract,
      approvalRequirement: this.approvalRequirement(),
      capabilityLink: this.capabilityLink,
    });
  }

  projectionMaterial(): ConfigurationProjectionMaterial {
    return ConfigurationProjectionMaterial.from({
      grants: this.grantReview(),
      approvals: this.approvalReview(),
      runtimeSurface: this.runtimeSurface(),
    });
  }

  grantReview(): ConfigurationGrants {
    return ConfigurationGrants.from(this.grants);
  }

  grantsSnapshot(): readonly GrantSnapshot[] {
    return this.grantReview().grants();
  }

  approvalReview(): ConfigurationApprovals {
    return ConfigurationApprovals.from(this.approvals);
  }

  approvalsSnapshot(): readonly ApprovalSnapshot[] {
    return this.approvalReview().approvals();
  }

  boundaryFit(boundary: Boundary): ConfigurationBoundaryFit {
    return ConfigurationBoundaryFit.assess({
      grants: this.grants,
      boundary,
    });
  }

  snapshot(): ConfigurationSnapshot {
    const runtimeSurface = this.runtimeSurface();
    return {
      id: this.id.snapshot(),
      grants: this.grantsSnapshot(),
      approvals: this.approvalsSnapshot(),
      boundary: runtimeSurface.boundary(),
      contract: runtimeSurface.contract(),
      capabilityLink: runtimeSurface.capabilityLink(),
    };
  }

  private ensureGrantIsNew(grantRef: GrantRef): void {
    if (this.hasGrant(grantRef)) {
      throw new Error('Configuration already contains this grant.');
    }
  }

  private ensureGrantFitsBoundary(grant: Grant): void {
    const fit = this.boundary.grantFit(grant);
    if (!fit.accepted()) {
      throw new Error('Grant exceeds configured runtime boundary.');
    }
  }

  private ensureApprovalTargetsKnownGrant(approval: Approval): void {
    if (!this.hasGrant(approval.grantRef())) {
      throw new Error('Approval must target a known runtime grant.');
    }
  }

  private ensureBoundaryKeepsExistingGrants(boundary: Boundary): void {
    if (this.hasGrantsOutside(boundary)) {
      throw new Error('Boundary cannot invalidate existing grants silently.');
    }
  }

  private hasGrant(grantRef: GrantRef): boolean {
    return this.grants.some(grant => grant.ref().equals(grantRef));
  }

  private hasGrantsOutside(boundary: Boundary): boolean {
    return !this.boundaryFit(boundary).accepted();
  }
}

class ConfigurationGrantBoundaryFit {
  private constructor(
    private readonly grantRefValue: string,
    private readonly fitValue: GrantBoundaryFit,
  ) {}

  static assess(input: {
    readonly grant: Grant;
    readonly boundary: Boundary;
  }): ConfigurationGrantBoundaryFit {
    return new ConfigurationGrantBoundaryFit(
      input.grant.ref().toString(),
      input.boundary.grantFit(input.grant),
    );
  }

  grantRef(): string {
    return this.grantRefValue;
  }

  accepted(): boolean {
    return this.fitValue.accepted();
  }

  rejected(): boolean {
    return !this.accepted();
  }

  reasons(): readonly string[] {
    return this.fitValue.reasons();
  }

  snapshot(): ConfigurationGrantBoundaryFitSnapshot {
    return {
      grantRef: this.grantRef(),
      fit: this.fitValue.snapshot(),
    };
  }
}

const cloneGrant = (grant: Grant): Grant =>
  Grant.fromSnapshot(grant.snapshot());

const cloneApproval = (approval: Approval): Approval =>
  Approval.fromSnapshot(approval.snapshot());

const cloneBoundary = (boundary: Boundary): Boundary =>
  Boundary.fromSnapshot(boundary.snapshot());

const cloneContract = (contract: Contract): Contract =>
  Contract.fromSnapshot(contract.snapshot());

const cloneCapabilityLink = (capabilityLink: CapabilityLink): CapabilityLink =>
  CapabilityLink.fromSnapshot(capabilityLink.snapshot());

const cloneApprovalRequirementSnapshot = (
  snapshot: ConfigurationApprovalRequirementSnapshot,
): ConfigurationApprovalRequirementSnapshot => ({
  required: snapshot.required,
  reasons: [...snapshot.reasons],
});
