import { LangiumOperationDocumentGraphAdapter } from '../adapters/outbound/langium/langium-operation-document-graph-adapter.js';
import { InspectOperationDocumentGraph } from '../application/inspect-operation-document-graph.js';

export const createOperationDocumentGraphInspector = (): InspectOperationDocumentGraph =>
  new InspectOperationDocumentGraph(new LangiumOperationDocumentGraphAdapter());

export { InspectOperationDocumentGraph } from '../application/inspect-operation-document-graph.js';
export type {
  OperationDocumentGraphPort,
  OperationDocumentGraphRequest,
} from '../application/operation-document-graph-port.js';
export { OperationDocumentGraph } from '../domain/document-graph.js';
export type { OperationDocumentGraphSnapshot } from '../domain/document-graph.js';
