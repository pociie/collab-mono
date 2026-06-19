import {
  diagnostic,
  type Diagnostic,
  type Doc,
  type VertexHierarchy,
  type VertexType,
} from '../../../ast/index.js';
import type { MaterializedHierarchy } from './materialized-hierarchy.js';
import { inspectHierarchyRelation } from './hierarchy-relation.js';

type DeclaredVertex = {
  expectedId: string;
  path: string;
  vertex: VertexHierarchy;
};

const allowedChildren: Record<VertexType, VertexType[]> = {
  ActiveDoc: ['Mission'],
  Mission: ['Goal'],
  Goal: [],
  External: [],
};

const declaredVertices = (doc: Doc): DeclaredVertex[] => [
  { expectedId: doc.id, path: 'doc.vertexHierarchy', vertex: doc.vertexHierarchy },
  ...doc.missions.flatMap((mission, missionIndex) => [
    {
      expectedId: mission.id,
      path: `missions[${missionIndex}].vertexHierarchy`,
      vertex: mission.vertexHierarchy,
    },
    ...mission.goals.map((goal, goalIndex) => ({
      expectedId: goal.id,
      path: `missions[${missionIndex}].goals[${goalIndex}].vertexHierarchy`,
      vertex: goal.vertexHierarchy,
    })),
  ]),
];

const samePath = (left: string[], right: string[]): boolean => (
  left.length === right.length && left.every((value, index) => value === right[index])
);

const hasParentCycle = (hierarchy: MaterializedHierarchy): boolean => (
  Object.keys(hierarchy.verticesById).some((startId) => {
    const visited = new Set<string>();
    let currentId: string | null | undefined = startId;
    while (currentId) {
      if (visited.has(currentId)) return true;
      visited.add(currentId);
      currentId = hierarchy.parentByVertexId[currentId];
    }
    return false;
  })
);

export const validateHierarchy = (
  doc: Doc,
  hierarchy: MaterializedHierarchy,
): Diagnostic[] => {
  const diagnostics: Diagnostic[] = [];
  const declared = declaredVertices(doc);
  const seen = new Set<string>();
  const root = hierarchy.verticesById[hierarchy.rootId];

  if (!root) {
    diagnostics.push(diagnostic('error', 'graph.hierarchy.root_missing', `Root 정점 "${hierarchy.rootId}"을 찾을 수 없습니다.`, 'graph.hierarchy.rootId'));
  }

  declared.forEach(({ expectedId, path, vertex }) => {
    if (seen.has(vertex.vertexId)) {
      diagnostics.push(diagnostic('error', 'graph.hierarchy.vertex_duplicate', `정점 "${vertex.vertexId}"이 중복 선언되었습니다.`, path));
    }
    seen.add(vertex.vertexId);

    if (vertex.vertexId !== expectedId) {
      diagnostics.push(diagnostic('error', 'graph.hierarchy.vertex_id_invalid', `${path}.vertexId는 aggregate ID "${expectedId}"과 일치해야 합니다.`, `${path}.vertexId`));
    }
    if (vertex.rootId !== hierarchy.rootId) {
      diagnostics.push(diagnostic('error', 'graph.hierarchy.root_invalid', `${path}.rootId가 materialized root와 일치하지 않습니다.`, `${path}.rootId`));
    }

    const parent = vertex.parentId ? hierarchy.verticesById[vertex.parentId] : undefined;
    if (vertex.parentId && !parent) {
      diagnostics.push(diagnostic('error', 'graph.hierarchy.parent_missing', `부모 정점 "${vertex.parentId}"을 찾을 수 없습니다.`, `${path}.parentId`));
      return;
    }
    if (!parent) {
      if (vertex.vertexId !== hierarchy.rootId) {
        diagnostics.push(diagnostic('error', 'graph.hierarchy.parent_missing', `정점 "${vertex.vertexId}"에는 부모 정점이 필요합니다.`, `${path}.parentId`));
      }
      if (vertex.depth !== 0) {
        diagnostics.push(diagnostic('error', 'graph.hierarchy.depth_invalid', `${path}.depth는 root 정점에서 0이어야 합니다.`, `${path}.depth`));
      }
      if (!samePath(vertex.path, [vertex.vertexId])) {
        diagnostics.push(diagnostic('error', 'graph.hierarchy.path_invalid', `${path}.path가 root 경로와 일치하지 않습니다.`, `${path}.path`));
      }
      return;
    }

    if (!allowedChildren[parent.type].includes(vertex.type)) {
      diagnostics.push(diagnostic('error', 'graph.hierarchy.parent_type_invalid', `${parent.type} 정점 아래에 ${vertex.type} 정점을 둘 수 없습니다.`, `${path}.parentId`));
    }
    inspectHierarchyRelation({
      parent: { id: parent.vertexId, hierarchy: parent },
      child: { id: vertex.vertexId, hierarchy: vertex },
    }).forEach((issue) => {
      const field = issue.code.replace('hierarchy.relation.', '');
      diagnostics.push(diagnostic('error', `graph.hierarchy.${field}`, issue.message, `${path}.${field.replace('_invalid', '')}`));
    });
  });

  Object.entries(hierarchy.childrenByParentId).forEach(([parentId, childIds]) => {
    const orders = new Map<number, string>();
    childIds.forEach((childId) => {
      const order = hierarchy.verticesById[childId]?.order;
      if (order === undefined) return;
      const current = orders.get(order);
      if (current) {
        diagnostics.push(diagnostic('warning', 'graph.hierarchy.order_duplicate', `부모 "${parentId}" 아래 정점 "${current}"과 "${childId}"의 order가 ${order}로 중복됩니다.`, `graph.hierarchy.childrenByParentId.${parentId}`));
      }
      orders.set(order, childId);
    });
  });

  if (hasParentCycle(hierarchy)) {
    diagnostics.push(diagnostic('error', 'graph.hierarchy.cycle', '계층 parent 관계에 순환이 있습니다.', 'graph.hierarchy.parentByVertexId'));
  }

  return diagnostics;
};
