import { createDocumentGraphPreparer } from './composition/create-document-graph-preparer.js';
import { createDocumentHierarchyReaderUseCase } from './application/use-cases/create-document-hierarchy-reader.js';
import { createDocumentSequenceReaderUseCase } from './application/use-cases/create-document-sequence-reader.js';
import { createHierarchyRelationInspectorUseCase } from './application/use-cases/create-hierarchy-relation-inspector.js';

const documentGraphPreparer = createDocumentGraphPreparer();

export const prepareDocumentGraph = documentGraphPreparer.execute;
export const createDocumentHierarchyReader = createDocumentHierarchyReaderUseCase;
export const createDocumentSequenceReader = createDocumentSequenceReaderUseCase;
export const createHierarchyRelationInspector = createHierarchyRelationInspectorUseCase;
