import { diagnostic, type Diagnostic } from '../diagnostic.js';
import type { VertexHierarchy } from './vertex-hierarchy.js';

export const validateVertexHierarchy = (
  vertex: VertexHierarchy,
  expected: {
    type: VertexHierarchy['type'];
    parentId: string | null;
    depth: number;
    rootId: string;
  },
  path: string,
): Diagnostic[] => {
  const diagnostics: Diagnostic[] = [];
  if (vertex.type !== expected.type) {
    diagnostics.push(diagnostic('error', 'hierarchy.type_invalid', `${path}의 type은 ${expected.type}이어야 합니다.`, path));
  }
  if (vertex.parentId !== expected.parentId) {
    diagnostics.push(diagnostic('error', 'hierarchy.parent_invalid', `${path}의 parentId가 계층 구조와 일치하지 않습니다.`, path));
  }
  if (vertex.depth !== expected.depth) {
    diagnostics.push(diagnostic('error', 'hierarchy.depth_invalid', `${path}의 depth는 ${expected.depth}이어야 합니다.`, path));
  }
  if (vertex.rootId !== expected.rootId) {
    diagnostics.push(diagnostic('error', 'hierarchy.root_invalid', `${path}의 rootId가 문서 root와 일치하지 않습니다.`, path));
  }
  return diagnostics;
};
