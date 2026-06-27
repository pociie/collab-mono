// Composition Root
// adapter -> application -> domain 의존 방향을 외부에서 조립하는 진입점

export { createEngineHierarchyRelationInspector } from './adapters/outbound/engine/create-engine-hierarchy-relation-inspector.js';
export {
  createLocalProvenanceService as createLocalProvenanceComposition,
  createProvenanceUseCases as createProvenanceComposition,
} from './composition/create-provenance-service.js';
export type { ProvenanceUseCases as ProvenanceComposition } from './composition/create-provenance-service.js';
