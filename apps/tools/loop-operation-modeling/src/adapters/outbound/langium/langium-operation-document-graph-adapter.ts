import { URI, type LangiumDocument, type Reference } from 'langium';

import type {
  OperationDocumentGraphPort,
  OperationDocumentGraphRequest,
} from '../../../application/operation-document-graph-port.js';
import {
  OperationDocumentGraph,
  type GraphDiagnosticSnapshot,
  type OperationDocumentSnapshot,
  type OperationReferenceSnapshot,
  type OperationSymbolKind,
  type OperationSymbolSnapshot,
} from '../../../domain/document-graph.js';
import type {
  OperationDocument,
  OperationElement,
} from './generated/ast.js';
import { createLoopOperationModelingServices } from './services.js';

interface ReferenceProjection {
  readonly reference: Reference;
  readonly expectedKind: OperationSymbolKind;
}

const kindByAstType: Readonly<Record<OperationElement['$type'], OperationSymbolKind>> = {
  Plan: 'plan',
  Phase: 'phase',
  WorkOrder: 'work_order',
  Policy: 'policy',
  Profile: 'profile',
  Candidate: 'candidate',
  Evidence: 'evidence',
  Review: 'review',
  Decision: 'decision',
  TransitionRecord: 'transition_record',
};

const referencesOf = (element: OperationElement): readonly ReferenceProjection[] => {
  switch (element.$type) {
    case 'Plan':
    case 'Profile':
    case 'Evidence':
      return [];
    case 'Phase':
      return [{ reference: element.plan, expectedKind: 'plan' }];
    case 'WorkOrder':
      return [
        ...element.policies.map(reference => ({ reference, expectedKind: 'policy' as const })),
        ...element.profiles.map(reference => ({ reference, expectedKind: 'profile' as const })),
        ...element.candidates.map(reference => ({ reference, expectedKind: 'candidate' as const })),
        ...element.evidence.map(reference => ({ reference, expectedKind: 'evidence' as const })),
        ...element.reviews.map(reference => ({ reference, expectedKind: 'review' as const })),
        ...element.decisions.map(reference => ({ reference, expectedKind: 'decision' as const })),
      ];
    case 'Policy':
      return element.requiredReviews.map(reference => ({ reference, expectedKind: 'review' }));
    case 'Candidate':
      return element.evidence.map(reference => ({ reference, expectedKind: 'evidence' }));
    case 'Review':
      return element.candidate ? [{ reference: element.candidate, expectedKind: 'candidate' }] : [];
    case 'Decision':
      return [
        ...(element.workOrder
          ? [{ reference: element.workOrder, expectedKind: 'work_order' as const }]
          : []),
        ...(element.review ? [{ reference: element.review, expectedKind: 'review' as const }] : []),
      ];
    case 'TransitionRecord':
      return [
        { reference: element.from, expectedKind: 'phase' },
        { reference: element.to, expectedKind: 'phase' },
        ...(element.decision
          ? [{ reference: element.decision, expectedKind: 'decision' as const }]
          : []),
      ];
  }
};

const cycleDiagnostics = (
  documents: readonly OperationDocumentSnapshot[],
): GraphDiagnosticSnapshot[] => {
  const graph = new Map(documents.map(document => [document.id, document.imports]));
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const diagnosed = new Set<string>();
  const diagnostics: GraphDiagnosticSnapshot[] = [];

  const visit = (id: string, path: readonly string[]): void => {
    if (visiting.has(id)) {
      const start = path.indexOf(id);
      const cycle = [...path.slice(start), id];
      const key = [...new Set(cycle)].sort().join('|');
      if (!diagnosed.has(key)) {
        diagnosed.add(key);
        diagnostics.push({
          code: 'dependency_cycle',
          severity: 'error',
          documentId: id,
          message: `document import cycle: ${cycle.join(' -> ')}`,
        });
      }
      return;
    }
    if (visited.has(id)) return;
    visiting.add(id);
    for (const dependency of graph.get(id) ?? []) {
      if (graph.has(dependency)) visit(dependency, [...path, id]);
    }
    visiting.delete(id);
    visited.add(id);
  };

  for (const id of graph.keys()) visit(id, []);
  return diagnostics;
};

export class LangiumOperationDocumentGraphAdapter implements OperationDocumentGraphPort {
  async inspect(request: OperationDocumentGraphRequest): Promise<OperationDocumentGraph> {
    const services = createLoopOperationModelingServices();
    const langiumDocuments = request.sources.map(source =>
      services.shared.workspace.LangiumDocuments.createDocument(URI.parse(source.uri), source.content),
    );
    await services.shared.workspace.DocumentBuilder.build(langiumDocuments, {
      eagerLinking: true,
      validation: true,
    });

    const documents: OperationDocumentSnapshot[] = [];
    const projectedDocumentUris = new Set<string>();
    const symbols: OperationSymbolSnapshot[] = [];
    const diagnostics: GraphDiagnosticSnapshot[] = [];
    const astByUri = new Map<string, OperationDocument>();

    for (const document of langiumDocuments) {
      const ast = document.parseResult.value as OperationDocument;
      astByUri.set(document.uri.toString(), ast);
      const documentSymbols = ast.elements.map(element => ({
        id: element.name,
        kind: kindByAstType[element.$type],
        documentId: ast.name,
      }));
      symbols.push(...documentSymbols);
      documents.push({
        id: ast.name,
        sourceUri: document.uri.toString(),
        imports: [...ast.imports],
        symbols: documentSymbols,
      });
      for (const error of document.parseResult.lexerErrors) {
        diagnostics.push({
          code: 'syntax_error',
          severity: 'error',
          documentId: ast.name,
          message: error.message,
        });
      }
      for (const error of document.parseResult.parserErrors) {
        diagnostics.push({
          code: 'syntax_error',
          severity: 'error',
          documentId: ast.name,
          message: error.message,
        });
      }
    }

    const documentById = new Map<string, OperationDocumentSnapshot>();
    const uniqueDocuments: OperationDocumentSnapshot[] = [];
    let projectionCompleteness: 'complete' | 'partial' = 'complete';
    for (const document of documents) {
      if (documentById.has(document.id)) {
        projectionCompleteness = 'partial';
        diagnostics.push({
          code: 'duplicate_id',
          severity: 'error',
          documentId: document.id,
          message: `duplicate document identifier: ${document.id}`,
        });
      } else {
        documentById.set(document.id, document);
        uniqueDocuments.push(document);
        projectedDocumentUris.add(document.sourceUri);
      }
      for (const imported of document.imports) {
        if (!documents.some(candidate => candidate.id === imported)) {
          diagnostics.push({
            code: 'missing_import',
            severity: 'error',
            documentId: document.id,
            message: `imported document does not exist: ${imported}`,
          });
        }
      }
    }

    const symbolsById = new Map<string, OperationSymbolSnapshot[]>();
    for (const symbol of symbols) {
      const existing = symbolsById.get(symbol.id) ?? [];
      existing.push(symbol);
      symbolsById.set(symbol.id, existing);
      if (existing.length > 1) {
        diagnostics.push({
          code: 'duplicate_id',
          severity: 'error',
          documentId: symbol.documentId,
          symbolId: symbol.id,
          message: `duplicate operation symbol identifier: ${symbol.id}`,
        });
      }
    }

    const references: OperationReferenceSnapshot[] = [];
    for (const document of langiumDocuments) {
      if (!projectedDocumentUris.has(document.uri.toString())) continue;
      const ast = astByUri.get(document.uri.toString());
      if (!ast) continue;
      for (const element of ast.elements) {
        for (const projection of referencesOf(element)) {
          // Parser recovery can leave a mandatory reference absent in an
          // incomplete AST. The parser diagnostic already represents it.
          if (!projection.reference) continue;
          const target = projection.reference.ref as OperationElement | undefined;
          const candidates = symbolsById.get(projection.reference.$refText) ?? [];
          const targetDocumentId = target?.$container.name;
          references.push({
            sourceDocumentId: ast.name,
            sourceSymbolId: element.name,
            targetId: projection.reference.$refText,
            expectedKind: projection.expectedKind,
            targetDocumentId,
            resolved: target !== undefined,
          });
          if (!target) {
            const code = candidates.some(candidate => candidate.kind !== projection.expectedKind)
              ? 'wrong_reference_type'
              : 'missing_reference';
            diagnostics.push({
              code,
              severity: 'error',
              documentId: ast.name,
              symbolId: element.name,
              message: `${code === 'wrong_reference_type' ? 'wrong type for' : 'unresolved'} ${projection.expectedKind} reference: ${projection.reference.$refText}`,
            });
          } else if (
            targetDocumentId !== undefined &&
            targetDocumentId !== ast.name &&
            !ast.imports.includes(targetDocumentId)
          ) {
            diagnostics.push({
              code: 'import_scope_violation',
              severity: 'error',
              documentId: ast.name,
              symbolId: element.name,
              message: `reference target document is not explicitly imported: ${targetDocumentId}`,
            });
          }
        }
      }
    }

    diagnostics.push(...cycleDiagnostics(documents));
    const changedUris = new Set<string>();
    for (const changedId of request.changedDocumentIds ?? []) {
      const changed = documentById.get(changedId);
      if (!changed) throw new Error(`changed document does not exist: ${changedId}`);
      changedUris.add(changed.sourceUri);
    }
    const affected = new Set(request.changedDocumentIds ?? []);
    let expanded = true;
    while (expanded) {
      expanded = false;
      for (const document of langiumDocuments) {
        const ast = astByUri.get(document.uri.toString());
        if (!ast || affected.has(ast.name)) continue;
        const dependsOnAffected = ast.imports.some(imported => affected.has(imported));
        if (dependsOnAffected || services.shared.workspace.IndexManager.isAffected(document, changedUris)) {
          affected.add(ast.name);
          changedUris.add(document.uri.toString());
          expanded = true;
        }
      }
    }

    return new OperationDocumentGraph({
      projectionCompleteness,
      documents: uniqueDocuments,
      references,
      diagnostics,
      affectedDocumentIds: [...affected].sort(),
    });
  }
}
