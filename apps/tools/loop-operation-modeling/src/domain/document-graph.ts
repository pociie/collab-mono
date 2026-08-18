export const operationSymbolKinds = [
  'plan',
  'phase',
  'work_order',
  'policy',
  'profile',
  'candidate',
  'evidence',
  'review',
  'decision',
  'transition_record',
] as const;

export type OperationSymbolKind = (typeof operationSymbolKinds)[number];

export type GraphDiagnosticCode =
  | 'syntax_error'
  | 'missing_reference'
  | 'wrong_reference_type'
  | 'duplicate_id'
  | 'missing_import'
  | 'import_scope_violation'
  | 'dependency_cycle';

export type GraphDiagnosticSeverity = 'error' | 'warning';

const identifierPattern = /^[_A-Za-z][_A-Za-z0-9.-]*$/u;

export class DocumentIdentifier {
  readonly value: string;

  constructor(value: string) {
    if (!identifierPattern.test(value)) {
      throw new Error(`invalid document identifier: ${value}`);
    }
    this.value = value;
    Object.freeze(this);
  }

  equals(other: DocumentIdentifier): boolean {
    return this.value === other.value;
  }
}

export class SymbolIdentifier {
  readonly value: string;
  readonly kind: OperationSymbolKind;

  constructor(value: string, kind: OperationSymbolKind) {
    if (!identifierPattern.test(value)) {
      throw new Error(`invalid symbol identifier: ${value}`);
    }
    this.value = value;
    this.kind = kind;
    Object.freeze(this);
  }

  equals(other: SymbolIdentifier): boolean {
    return this.value === other.value && this.kind === other.kind;
  }
}

export interface OperationSymbolSnapshot {
  readonly id: string;
  readonly kind: OperationSymbolKind;
  readonly documentId: string;
}

export interface OperationReferenceSnapshot {
  readonly sourceDocumentId: string;
  readonly sourceSymbolId: string;
  readonly targetId: string;
  readonly expectedKind: OperationSymbolKind;
  readonly targetDocumentId?: string;
  readonly resolved: boolean;
}

export interface OperationDocumentSnapshot {
  readonly id: string;
  readonly sourceUri: string;
  readonly imports: readonly string[];
  readonly symbols: readonly OperationSymbolSnapshot[];
}

export interface GraphDiagnosticSnapshot {
  readonly code: GraphDiagnosticCode;
  readonly severity: GraphDiagnosticSeverity;
  readonly documentId: string;
  readonly message: string;
  readonly symbolId?: string;
}

export interface OperationDocumentGraphSnapshot {
  readonly projectionCompleteness: 'complete' | 'partial';
  readonly documents: readonly OperationDocumentSnapshot[];
  readonly references: readonly OperationReferenceSnapshot[];
  readonly diagnostics: readonly GraphDiagnosticSnapshot[];
  readonly affectedDocumentIds: readonly string[];
}

const freezeArray = <T>(values: readonly T[]): readonly T[] =>
  Object.freeze(values.map(value => Object.freeze({ ...value })));

export class OperationDocumentGraph {
  readonly #snapshot: OperationDocumentGraphSnapshot;

  constructor(snapshot: OperationDocumentGraphSnapshot) {
    const documentIds = new Set<string>();
    for (const document of snapshot.documents) {
      const identifier = new DocumentIdentifier(document.id);
      if (documentIds.has(identifier.value)) {
        throw new Error(`duplicate document snapshot: ${identifier.value}`);
      }
      documentIds.add(identifier.value);
      for (const symbol of document.symbols) {
        new SymbolIdentifier(symbol.id, symbol.kind);
        if (symbol.documentId !== document.id) {
          throw new Error(
            `symbol document identifier mismatch: ${symbol.id} belongs to ${symbol.documentId}`,
          );
        }
      }
    }

    this.#snapshot = Object.freeze({
      projectionCompleteness: snapshot.projectionCompleteness,
      documents: Object.freeze(
        snapshot.documents.map(document =>
          Object.freeze({
            ...document,
            imports: Object.freeze([...document.imports]),
            symbols: freezeArray(document.symbols),
          }),
        ),
      ),
      references: freezeArray(snapshot.references),
      diagnostics: freezeArray(snapshot.diagnostics),
      affectedDocumentIds: Object.freeze([...snapshot.affectedDocumentIds]),
    });
    Object.freeze(this);
  }

  get hasErrors(): boolean {
    return this.#snapshot.diagnostics.some(diagnostic => diagnostic.severity === 'error');
  }

  snapshot(): OperationDocumentGraphSnapshot {
    return structuredClone(this.#snapshot);
  }
}
