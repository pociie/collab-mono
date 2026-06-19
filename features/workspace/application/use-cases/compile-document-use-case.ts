import type { CompileDocument } from '../ports/inbound/compile-document.js';
import type { DocumentCompilerPort } from '../ports/outbound/document-compiler.js';

export const createCompileDocumentUseCase = (
  compiler: DocumentCompilerPort,
): CompileDocument => ({
  conduct: (input) => compiler.compile(input),
});
