import type { DocumentCompilationInput } from '../../../domain/document/document-compilation.js';
import type { Document } from '../../../domain/document/document.js';

export interface DocumentCompilerPort {
  compile(input: DocumentCompilationInput): Document;
}
