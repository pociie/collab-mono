import type { DocumentCompilationInput } from '../../../domain/document/document-compilation.js';
import type { Document } from '../../../domain/document/document.js';

export interface CompileDocument {
  conduct(input: DocumentCompilationInput): Document;
}
