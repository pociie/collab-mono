import { compileDocumentPair, type DocumentPairInput } from '@collab/engine';
import type { DocumentCompilerPort } from '../../../application/ports/outbound/document-compiler.js';
import type { DocumentCompilationInput } from '../../../domain/document/document-compilation.js';
import type { Document } from '../../../domain/document/document.js';

export class EngineDocumentCompiler implements DocumentCompilerPort {
  compile(input: DocumentCompilationInput): Document {
    const compiled = compileDocumentPair(input as DocumentPairInput);
    const anchors = Object.fromEntries(
      Object.values(compiled.anchors).map(anchor => [anchor.id, anchor]),
    );
    return {
      id: compiled.doc.id,
      title: compiled.doc.title,
      icon: compiled.doc.teamIcon,
      workAreaId: compiled.doc.workAreaId,
      dueDate: compiled.doc.dueDate,
      syncedAt: compiled.doc.syncedAt,
      markdown: input.markdown.body,
      blocks: compiled.blocks,
      anchors,
      diagnostics: compiled.diagnostics,
    };
  }
}
