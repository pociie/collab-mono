import type { DocumentPairInput } from '@collab/engine';
import type { Document } from '../../../domain/document.js';

export interface DocumentCompilerPort {
  compile(input: DocumentPairInput): Document;
}
