export const workspacePaths = {
  projectStructure: {
    moduleBoundaryMap: 'config/workspace/project-structure/module-boundary-map.mjs',
    currentModuleBoundaryMap: 'config/project-structure/module-boundary-map.mjs',
    checkUiBoundaries: 'config/project-structure/scripts/check-ui-boundaries.mjs',
    writeFeatureContracts: 'config/project-structure/scripts/write-feature-contracts.mjs',
  },
};

export function collectWorkspaceContractPaths() {
  return collectStringLeaves(workspacePaths);
}

function collectStringLeaves(value) {
  if (typeof value === 'string') return [value];
  if (!value || typeof value !== 'object') return [];
  return Object.values(value).flatMap(collectStringLeaves);
}
