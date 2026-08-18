import { LangiumOperationDocumentGraphAdapter } from '../adapters/outbound/langium/langium-operation-document-graph-adapter.js';
import { InspectOperationDocumentGraph } from '../application/inspect-operation-document-graph.js';
import { XStatePhaseTopologyAdapter } from '../adapters/outbound/xstate/xstate-phase-topology-adapter.js';
import { EvaluatePhaseTransition } from '../application/evaluate-phase-transition.js';
import { createExplicitPhaseTransitionAdmissionPolicy } from '../domain/phase-transition-policy.js';

export const createOperationDocumentGraphInspector = (): InspectOperationDocumentGraph =>
  new InspectOperationDocumentGraph(new LangiumOperationDocumentGraphAdapter());

export const createPhaseTransitionEvaluator = (): EvaluatePhaseTransition =>
  new EvaluatePhaseTransition(
    new XStatePhaseTopologyAdapter(),
    createExplicitPhaseTransitionAdmissionPolicy(),
  );

export { InspectOperationDocumentGraph } from '../application/inspect-operation-document-graph.js';
export type {
  OperationDocumentGraphPort,
  OperationDocumentGraphRequest,
} from '../application/operation-document-graph-port.js';
export { OperationDocumentGraph } from '../domain/document-graph.js';
export type { OperationDocumentGraphSnapshot } from '../domain/document-graph.js';
export { EvaluatePhaseTransition } from '../application/evaluate-phase-transition.js';
export type {
  EvaluatePhaseTransitionRequest,
  EvaluatePhaseTransitionResult,
} from '../application/evaluate-phase-transition.js';
