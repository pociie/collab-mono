import { createDocumentAstCompiler } from './composition/create-document-ast-compiler.js';
import { createDocumentSidecarSerializer } from './composition/create-document-sidecar-serializer.js';

const documentAstCompiler = createDocumentAstCompiler();
const documentSidecarSerializer = createDocumentSidecarSerializer();

export const parseDocumentPair = documentAstCompiler.parse;
export const compileDocumentPair = documentAstCompiler.execute;
export const serializeSidecar = documentSidecarSerializer.execute;
