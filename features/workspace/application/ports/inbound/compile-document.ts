import type { DocumentPairInput } from '@collab/engine';
import type { Document } from '../../../domain/document.js';

export interface CompileDocument {
  conduct(input: DocumentPairInput): Document;
}
