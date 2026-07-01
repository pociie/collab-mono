export type GraphAdjacency = {
  previousByVertexId: Record<string, string[]>;
  nextByVertexId: Record<string, string[]>;
};
