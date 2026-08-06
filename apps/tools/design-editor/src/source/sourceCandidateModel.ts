import type { EditableElementTarget } from '../anatomy/anatomyTypes';
import type { ComponentRecipeSourceMapping } from '../mcp/toolTypes';
import type { ControlPreviewRequest, PreviewOperation } from '../preview/previewMessages';
import { EDITABLE_STYLE_CONTROLS } from '../style-model/styleManifest';
import type { EditOperationSourceIntent } from './editOperationSourceCandidate';
import { editOperationSourceIntentFromCandidate } from './editOperationSourceCandidate';
import type { SourceGuardrailLevel, SourceRisk } from './sourceGuardrailModel';
import { guardrailForPreviewOperation } from './sourceGuardrailModel';
import type { ComponentRecipeSourceCandidate } from './componentRecipeSourceCandidate';
import { approvalPinForComponentRecipeCandidate } from './componentRecipeSourceCandidate';
import type { PlacementProvenance } from '../placement/placementProvenance';

export type SourceCandidateStatus = 'candidate' | 'blocked' | 'approval-required';

export type SourcePatchCandidate = {
  id: string;
  nodeId: string;
  targetSelector: string;
  operationKind: PreviewOperation['kind'] | 'component-recipe' | 'placement-proposal';
  property?: string;
  value?: string;
  targetFile?: string;
  sourceAdapter?: string;
  tokenPath?: string;
  editStrategy?: NonNullable<PreviewOperation['editMetadata']>['strategy'];
  layoutContextSummary?: string;
  editPatchIntent?: EditOperationSourceIntent;
  componentRecipeApprovalPin?: ReturnType<typeof approvalPinForComponentRecipeCandidate>;
  placementProvenance?: PlacementProvenance;
  componentRecipeSourceMapping?: {
    schemaVersion: 'design-editor/component-recipe-source-mapping/v1';
    mapperId: string;
    sourceMappingRevision: string;
    operationHash: `sha256:${string}`;
    sourceAdapter: string;
    targetFile: string;
    writeScopes: string[];
    operation: ComponentRecipeSourceMapping['operation'];
  };
  guardrailLevel: SourceGuardrailLevel;
  guardrailChecks: string[];
  sourceRisk: SourceRisk;
  status: SourceCandidateStatus;
  sourceApplyAllowed: false;
  reason: string;
};

export function attachPlacementProvenance(
  candidates: readonly SourcePatchCandidate[],
  provenance: PlacementProvenance,
): SourcePatchCandidate[] {
  const acceptedIds = new Set(
    provenance.acceptedPreviewEvidence.operationIds.map(id => `candidate-${id}`),
  );
  return candidates.map(candidate =>
    acceptedIds.has(candidate.id)
      ? {
          ...candidate,
          nodeId: provenance.dropTarget.targetId,
          targetSelector: provenance.dropTarget.selector,
          placementProvenance: provenance,
          layoutContextSummary: [
            candidate.layoutContextSummary,
            `placement=${provenance.previewSemantics}`,
            `zone=${provenance.dropTarget.zoneId}`,
            `layoutRevision=${provenance.placementIntent.layoutContextRevision}`,
          ]
            .filter(Boolean)
            .join(' · '),
        }
      : candidate,
  );
}

export function sourcePatchCandidateFromPlacementProposal(
  provenance: PlacementProvenance,
): SourcePatchCandidate {
  if (
    provenance.disposition !== 'proposal-only' ||
    provenance.previewSemantics !== 'proposal-only' ||
    provenance.acceptedPreviewEvidence.state !== 'not-applied-proposal' ||
    provenance.acceptedPreviewEvidence.operationIds.length > 0
  ) {
    throw new Error('placement proposal candidate requires non-applied proposal provenance');
  }
  return {
    id: `candidate-placement-proposal-${provenance.integrityHash.slice('sha256:'.length, 31)}`,
    nodeId: provenance.dropTarget.targetId,
    targetSelector: provenance.dropTarget.selector,
    operationKind: 'placement-proposal',
    property: provenance.recipeIdentity?.recipeId,
    value: provenance.integrityHash,
    layoutContextSummary: `placement=proposal-only · zone=${provenance.dropTarget.zoneId} · layoutRevision=${provenance.placementIntent.layoutContextRevision}`,
    placementProvenance: provenance,
    guardrailLevel: 'structural-review',
    guardrailChecks: [
      'proposal-only-no-dom-mutation',
      'source-approval-required',
      'structural-change-reviewed',
      'coordinator-approval-required',
      `placement identity pinned: ${provenance.integrityHash}`,
    ],
    sourceRisk: 'high',
    status: 'blocked',
    sourceApplyAllowed: false,
    reason:
      'Structural placement was preserved as a proposal-only candidate. No DOM preview operation or source write was executed.',
  };
}

export function sourcePatchCandidateFromComponentRecipe(
  candidate: ComponentRecipeSourceCandidate,
): SourcePatchCandidate {
  return {
    id: candidate.id,
    nodeId: candidate.dropTarget.targetId,
    targetSelector: candidate.dropTarget.selector,
    operationKind: 'component-recipe',
    property: candidate.recipeIdentity.recipeId,
    value: candidate.candidateIdentityHash,
    targetFile: candidate.targetFile,
    sourceAdapter: candidate.sourceAdapter,
    layoutContextSummary: `zone=${candidate.dropTarget.zoneId} · layoutRevision=${candidate.placementIntent.layoutContextRevision} · mapping=${candidate.sourceMappingRevision}`,
    componentRecipeApprovalPin: approvalPinForComponentRecipeCandidate(candidate),
    placementProvenance: candidate.placementProvenance,
    componentRecipeSourceMapping: {
      schemaVersion: 'design-editor/component-recipe-source-mapping/v1',
      mapperId: candidate.sourceMapperId,
      sourceMappingRevision: candidate.sourceMappingRevision,
      operationHash: candidate.sourceMappingOperationHash,
      sourceAdapter: candidate.sourceAdapter,
      targetFile: candidate.targetFile,
      writeScopes: [...candidate.writeScopes],
      operation: candidate.sourceMappingOperation,
    },
    guardrailLevel: 'structural-review',
    guardrailChecks: [
      'source-approval-required',
      'structural-change-reviewed',
      'coordinator-approval-required',
      `candidate identity pinned: ${candidate.candidateIdentityHash}`,
      `manifest pinned: ${candidate.recipeIdentity.manifestHash}`,
      `recipe pinned: ${candidate.recipeIdentity.recipeHash}`,
      `write scope pinned: ${candidate.writeScopeHash}`,
      `source operation pinned: ${candidate.sourceMappingOperationHash}`,
      `preview receipt atomic: ${String(candidate.previewReceipt.atomic)}`,
      `preview rollback supported: ${String(candidate.previewReceipt.rollbackSupported)}`,
    ],
    sourceRisk: 'high',
    status: candidate.status === 'stale' ? 'blocked' : 'approval-required',
    sourceApplyAllowed: false,
    reason:
      candidate.status === 'stale'
        ? `Recipe placement candidate is stale: ${candidate.staleReason}. A new preview receipt and approval are required.`
        : 'Recipe placement and its app-owned source mapping are provenance-bound but remain blocked until an exact identity-matched approval packet authorizes a dedicated source adapter.',
  };
}

const MODULE_STYLE_FILE = 'apps/tools/agent-runtime-observer/src/styles.css';
const MODULE_COMPONENT_FILE =
  'apps/tools/agent-runtime-observer/src/components/module-priority/ModulePriorityTable.tsx';
const COMPONENT_SOURCE_FILES: Record<string, string> = {
  'module-priority-table': MODULE_COMPONENT_FILE,
  'runtime-risk-overview':
    'apps/tools/agent-runtime-observer/src/components/runtime/RuntimeRiskOverview.tsx',
  'selected-module-detail':
    'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx',
  'evidence-timeline':
    'apps/tools/agent-runtime-observer/src/components/investigation/EvidenceTimeline.tsx',
  'runtime-static-correlation':
    'apps/tools/agent-runtime-observer/src/components/analysis/RuntimeStaticCorrelation.tsx',
  'system-status-strip':
    'apps/tools/agent-runtime-observer/src/components/status/SystemStatusStrip.tsx',
};

export function sourceCandidatesFromPreviewRequest(
  request: ControlPreviewRequest,
  target?: EditableElementTarget | null,
): SourcePatchCandidate[] {
  return request.operations.map(operation => sourceCandidateFromOperation(operation, target));
}

export function sourceCandidateFromOperation(
  operation: PreviewOperation,
  target?: EditableElementTarget | null,
): SourcePatchCandidate {
  const guardrail = guardrailForPreviewOperation(operation);
  const styleControl = operation.property
    ? EDITABLE_STYLE_CONTROLS.find(control => control.cssVariable === operation.property)
    : undefined;

  if (operation.sourceBinding?.kind === 'token-reference') {
    return withEditPatchIntent({
      id: `candidate-${operation.id}`,
      nodeId: operation.nodeId,
      targetSelector: operation.selector ?? target?.selector ?? '',
      operationKind: operation.kind,
      property: operation.property,
      value: operation.value,
      targetFile: operation.sourceBinding.targetFile ?? MODULE_STYLE_FILE,
      sourceAdapter: operation.sourceBinding.kind,
      tokenPath: operation.sourceBinding.tokenPath,
      editStrategy: operation.editMetadata?.strategy,
      layoutContextSummary: layoutContextSummary(operation),
      ...guardrail,
      status: 'approval-required',
      sourceApplyAllowed: false,
      reason:
        'Token preview can become a source token reference patch only after preview review and source approval.',
    });
  }

  if (
    operation.kind === 'css-variable' &&
    (styleControl ||
      operation.property?.startsWith('--module-table-') ||
      operation.property?.startsWith('--module-panel-') ||
      operation.property?.startsWith('--runtime-') ||
      operation.property?.startsWith('--selected-detail-') ||
      operation.property?.startsWith('--evidence-') ||
      operation.property?.startsWith('--correlation-') ||
      operation.property?.startsWith('--status-') ||
      operation.property === '--type-timeline-summary')
  ) {
    return withEditPatchIntent({
      id: `candidate-${operation.id}`,
      nodeId: operation.nodeId,
      targetSelector: operation.selector ?? styleControl?.targetSelector ?? target?.selector ?? '',
      operationKind: operation.kind,
      property: operation.property,
      value: operation.value,
      targetFile: operation.sourceBinding?.targetFile ?? MODULE_STYLE_FILE,
      sourceAdapter: operation.sourceBinding?.kind ?? styleControl?.sourceAdapter ?? 'css-variable',
      tokenPath: operation.sourceBinding?.tokenPath,
      editStrategy: operation.editMetadata?.strategy,
      layoutContextSummary: layoutContextSummary(operation),
      ...guardrail,
      status: 'approval-required',
      sourceApplyAllowed: false,
      reason:
        'CSS variable preview can become a source patch candidate after preview review and source approval.',
    });
  }

  if (operation.kind === 'inline-style' && isLayoutEditOperation(operation)) {
    return withEditPatchIntent({
      id: `candidate-${operation.id}`,
      nodeId: operation.nodeId,
      targetSelector: operation.selector ?? target?.selector ?? '',
      operationKind: operation.kind,
      property: operation.property,
      value: operation.value,
      targetFile: MODULE_STYLE_FILE,
      sourceAdapter: operation.editMetadata?.strategy ? 'layout-edit' : undefined,
      editStrategy: operation.editMetadata?.strategy,
      layoutContextSummary: layoutContextSummary(operation),
      ...guardrail,
      status: 'approval-required',
      sourceApplyAllowed: false,
      reason: layoutEditReason(operation),
    });
  }

  if (operation.kind === 'inline-style' && operation.property === 'display') {
    return withEditPatchIntent({
      id: `candidate-${operation.id}`,
      nodeId: operation.nodeId,
      targetSelector: operation.selector ?? target?.selector ?? '',
      operationKind: operation.kind,
      property: operation.property,
      value: operation.value,
      targetFile: target?.sourceScope?.[0] ?? componentFileForNode(operation.nodeId),
      sourceAdapter: operation.editMetadata?.strategy ? 'structural-preview' : undefined,
      editStrategy: operation.editMetadata?.strategy,
      layoutContextSummary: layoutContextSummary(operation),
      ...guardrail,
      status: 'blocked',
      sourceApplyAllowed: false,
      reason:
        'Visibility/delete style changes are preview-only until structural source approval exists.',
    });
  }

  if (operation.kind === 'text-content' || operation.editMetadata?.strategy === 'text-replace') {
    return withEditPatchIntent({
      id: `candidate-${operation.id}`,
      nodeId: operation.nodeId,
      targetSelector: operation.selector ?? target?.selector ?? '',
      operationKind: operation.kind,
      property: operation.property ?? 'textContent',
      value: operation.value,
      targetFile: target?.sourceScope?.[0] ?? componentFileForNode(operation.nodeId),
      sourceAdapter: 'text-replace',
      editStrategy: operation.editMetadata?.strategy,
      layoutContextSummary: layoutContextSummary(operation),
      ...guardrail,
      status: 'blocked',
      sourceApplyAllowed: false,
      reason:
        'Text replacement preview is captured as a source candidate, but remains blocked until coordinator approval maps it to static copy or runtime data safely.',
    });
  }

  if (
    operation.kind === 'attribute-toggle' &&
    operation.editMetadata?.strategy === 'asset-replace'
  ) {
    return withEditPatchIntent({
      id: `candidate-${operation.id}`,
      nodeId: operation.nodeId,
      targetSelector: operation.selector ?? target?.selector ?? '',
      operationKind: operation.kind,
      property: operation.property,
      value: operation.value,
      targetFile: target?.sourceScope?.[0] ?? componentFileForNode(operation.nodeId),
      sourceAdapter: 'asset-replace',
      editStrategy: operation.editMetadata?.strategy,
      layoutContextSummary: layoutContextSummary(operation),
      ...guardrail,
      status: 'blocked',
      sourceApplyAllowed: false,
      reason:
        'Asset replacement preview is captured as a source candidate, but remains blocked until source mapping confirms image ownership, import path, and runtime data safety.',
    });
  }

  if (
    operation.kind === 'attribute-toggle' &&
    operation.editMetadata?.strategy === 'icon-replace'
  ) {
    return withEditPatchIntent({
      id: `candidate-${operation.id}`,
      nodeId: operation.nodeId,
      targetSelector: operation.selector ?? target?.selector ?? '',
      operationKind: operation.kind,
      property: operation.property,
      value: operation.value,
      targetFile: target?.sourceScope?.[0] ?? componentFileForNode(operation.nodeId),
      sourceAdapter: 'icon-replace',
      editStrategy: operation.editMetadata?.strategy,
      layoutContextSummary: layoutContextSummary(operation),
      ...guardrail,
      status: 'blocked',
      sourceApplyAllowed: false,
      reason:
        'Icon replacement preview is captured as a source candidate, but remains blocked until icon ownership, import source, and component contract mapping are approved.',
    });
  }

  if (
    operation.kind === 'attribute-toggle' &&
    operation.editMetadata?.strategy === 'component-replace'
  ) {
    return withEditPatchIntent({
      id: `candidate-${operation.id}`,
      nodeId: operation.nodeId,
      targetSelector: operation.selector ?? target?.selector ?? '',
      operationKind: operation.kind,
      property: operation.property,
      value: operation.value,
      targetFile: target?.sourceScope?.[0] ?? componentFileForNode(operation.nodeId),
      sourceAdapter: 'component-replace',
      editStrategy: operation.editMetadata?.strategy,
      layoutContextSummary: layoutContextSummary(operation),
      ...guardrail,
      status: 'blocked',
      sourceApplyAllowed: false,
      reason:
        'Component replacement preview is captured as a source candidate, but remains blocked until a component registry and source contract approve the replacement.',
    });
  }

  if (
    operation.kind === 'attribute-toggle' &&
    operation.property === 'data-design-structural-proposal'
  ) {
    return withEditPatchIntent({
      id: `candidate-${operation.id}`,
      nodeId: operation.nodeId,
      targetSelector: operation.selector ?? target?.selector ?? '',
      operationKind: operation.kind,
      property: operation.property,
      value: operation.value,
      targetFile: target?.sourceScope?.[0] ?? componentFileForNode(operation.nodeId),
      editStrategy: operation.editMetadata?.strategy,
      layoutContextSummary: layoutContextSummary(operation),
      ...guardrail,
      status: 'blocked',
      sourceApplyAllowed: false,
      reason:
        'Structural proposals are captured as preview evidence only until coordinator approval maps them to source work.',
    });
  }

  if (operation.kind === 'attribute-toggle' && operation.property === 'data-layer-order') {
    return withEditPatchIntent({
      id: `candidate-${operation.id}`,
      nodeId: operation.nodeId,
      targetSelector: operation.selector ?? target?.selector ?? '',
      operationKind: operation.kind,
      property: operation.property,
      value: operation.value,
      targetFile: target?.sourceScope?.[0] ?? componentFileForNode(operation.nodeId),
      editStrategy: operation.editMetadata?.strategy,
      layoutContextSummary: layoutContextSummary(operation),
      ...guardrail,
      status: 'blocked',
      sourceApplyAllowed: false,
      reason:
        'Layer order preview is blocked from source apply until coordinator approval maps stacking order to responsive layout-safe source work.',
    });
  }

  if (operation.kind === 'attribute-toggle' && isComponentPropertyAttribute(operation.property)) {
    return withEditPatchIntent({
      id: `candidate-${operation.id}`,
      nodeId: operation.nodeId,
      targetSelector: operation.selector ?? target?.selector ?? '',
      operationKind: operation.kind,
      property: operation.property,
      value: operation.value,
      targetFile: target?.sourceScope?.[0] ?? componentFileForNode(operation.nodeId),
      sourceAdapter: 'component-prop',
      editStrategy: operation.editMetadata?.strategy,
      layoutContextSummary: layoutContextSummary(operation),
      ...guardrail,
      status: 'blocked',
      sourceApplyAllowed: false,
      reason:
        'Component property preview is captured as a component-prop source candidate, but remains blocked until coordinator approval maps the property to a concrete component contract.',
    });
  }

  if (operation.kind === 'attribute-toggle' && operation.property === 'data-preview-state') {
    return withEditPatchIntent({
      id: `candidate-${operation.id}`,
      nodeId: operation.nodeId,
      targetSelector: operation.selector ?? target?.selector ?? '',
      operationKind: operation.kind,
      property: operation.property,
      value: operation.value,
      targetFile: target?.sourceScope?.[0] ?? componentFileForNode(operation.nodeId),
      sourceAdapter: 'interaction-state',
      editStrategy: operation.editMetadata?.strategy,
      layoutContextSummary: layoutContextSummary(operation),
      ...guardrail,
      status: 'blocked',
      sourceApplyAllowed: false,
      reason:
        'Interaction state preview is a temporary design review state and remains blocked until a coordinator maps state styling to a concrete component or CSS contract.',
    });
  }

  return withEditPatchIntent({
    id: `candidate-${operation.id}`,
    nodeId: operation.nodeId,
    targetSelector: operation.selector ?? target?.selector ?? '',
    operationKind: operation.kind,
    property: operation.property,
    value: operation.value,
    targetFile: target?.sourceScope?.[0] ?? componentFileForNode(operation.nodeId),
    editStrategy: operation.editMetadata?.strategy,
    layoutContextSummary: layoutContextSummary(operation),
    ...guardrail,
    status: 'blocked',
    sourceApplyAllowed: false,
    reason: 'This preview operation is not mapped to a safe source adapter yet.',
  });
}

function withEditPatchIntent(candidate: SourcePatchCandidate): SourcePatchCandidate {
  return {
    ...candidate,
    editPatchIntent: editOperationSourceIntentFromCandidate(candidate),
  };
}

function isLayoutEditOperation(operation: PreviewOperation) {
  return (
    operation.property === 'width' ||
    operation.property === 'height' ||
    operation.property === 'transform' ||
    operation.property === 'min-width' ||
    operation.property === 'maxHeight' ||
    operation.editMetadata?.strategy === 'preview-only' ||
    operation.editMetadata?.strategy === 'visual-offset-preview' ||
    operation.editMetadata?.strategy === 'flex-order' ||
    operation.editMetadata?.strategy === 'grid-placement' ||
    operation.editMetadata?.strategy === 'position' ||
    operation.editMetadata?.strategy === 'width-height'
  );
}

function layoutEditReason(operation: PreviewOperation) {
  if (operation.editMetadata?.strategy === 'visual-offset-preview') {
    return 'This is a visual-offset-preview only. The transform does not claim flex, grid, positioned, or source-safe placement semantics.';
  }
  if (operation.editMetadata?.strategy === 'preview-only') {
    return 'This layout edit is preview-only because the detected target or parent layout requires manual source mapping review.';
  }
  if (operation.editMetadata?.strategy === 'flex-order') {
    return 'Flex layout movement is captured as a source candidate, but requires responsive order and spacing review before source mapping.';
  }
  if (operation.editMetadata?.strategy === 'grid-placement') {
    return 'Grid layout movement is captured as a source candidate, but requires grid placement review before source mapping.';
  }
  if (operation.editMetadata?.strategy === 'position') {
    return 'Positioned element movement is captured as a source candidate, but requires left/top source mapping review.';
  }
  if (operation.property === 'transform') {
    return 'Transform movement preview requires responsive review before mapping to CSS variables or component styles.';
  }
  return 'Layout resize preview requires responsive review before mapping to CSS variables or component styles.';
}

function layoutContextSummary(operation: PreviewOperation) {
  const context = operation.editMetadata?.layoutContext;
  if (!context) return undefined;
  return [
    context.parentDisplay ? `parent:${context.parentDisplay}` : undefined,
    context.parentPosition ? `parent-position:${context.parentPosition}` : undefined,
    context.targetDisplay ? `target:${context.targetDisplay}` : undefined,
    context.targetPosition ? `target-position:${context.targetPosition}` : undefined,
  ]
    .filter(Boolean)
    .join(' · ');
}

function isComponentPropertyAttribute(property?: string) {
  return (
    property === 'data-density' ||
    property === 'data-component-tone' ||
    property === 'data-hide-rank' ||
    property === 'data-emphasize-selection'
  );
}

function componentFileForNode(nodeId: string) {
  return COMPONENT_SOURCE_FILES[nodeId] ?? MODULE_COMPONENT_FILE;
}

export function summarizeSourceCandidates(candidates: SourcePatchCandidate[]) {
  return {
    total: candidates.length,
    approvalRequired: candidates.filter(candidate => candidate.status === 'approval-required')
      .length,
    blocked: candidates.filter(candidate => candidate.status === 'blocked').length,
    sourceApplyAllowed: false,
  };
}
