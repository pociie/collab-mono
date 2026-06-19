import type { Doc, VertexHierarchy } from '../../../ast/index.js';
import type { MaterializedHierarchy } from './materialized-hierarchy.js';

export const materializeHierarchy = (doc: Doc): MaterializedHierarchy => {
  const hierarchy: MaterializedHierarchy = {
    rootId: doc.vertexHierarchy.vertexId,
    verticesById: {},
    childrenByParentId: {},
    parentByVertexId: {},
    pathByVertexId: {},
  };

  const add = (vertex: VertexHierarchy): void => {
    hierarchy.verticesById[vertex.vertexId] = vertex;
    hierarchy.parentByVertexId[vertex.vertexId] = vertex.parentId;
    hierarchy.pathByVertexId[vertex.vertexId] = vertex.path;
    if (!vertex.parentId) return;
    hierarchy.childrenByParentId[vertex.parentId] = [
      ...(hierarchy.childrenByParentId[vertex.parentId] ?? []),
      vertex.vertexId,
    ];
  };

  add(doc.vertexHierarchy);
  doc.missions.forEach((mission) => {
    add(mission.vertexHierarchy);
    mission.goals.forEach((goal) => add(goal.vertexHierarchy));
  });

  Object.values(hierarchy.childrenByParentId).forEach((children) => {
    children.sort((left, right) => (
      (hierarchy.verticesById[left]?.order ?? Number.MAX_SAFE_INTEGER)
      - (hierarchy.verticesById[right]?.order ?? Number.MAX_SAFE_INTEGER)
    ));
  });

  return hierarchy;
};
