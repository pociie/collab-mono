#!/usr/bin/env node

const assert = require("node:assert/strict");
const { checkRepository, validateLoopDocument } = require("./check_agent_composition.cjs");

const baseline = checkRepository();
assert.deepEqual(baseline.issues, [], `baseline issues: ${baseline.issues.join("\n")}`);

const context = {
  catalogRef: "catalog.json",
  authorityMapRef: "authority.json",
  mergeOrder: ["framework_default", "project_profile", "loop_local", "user_runtime_selection"],
  sourceLayers: new Set(["framework_default", "project_profile", "loop_local", "user_runtime_selection"]),
  authorityModes: new Set(["coordination_only", "subtree_integration"]),
  responsibilities: new Set(["orchestrator", "integration_owner"]),
  humanGates: new Set(["product_direction"]),
  coordinatorModes: new Set(["local_owner", "coordination_and_integration", "coordination_only"]),
  projectProfiles: new Map(),
};
const invalid = { fixedAgents: ["orchestrator"], agentComposition: {
  frameworkCatalogRef: "catalog.json", projectAuthorityMapRef: "authority.json",
  contractMergeOrder: context.mergeOrder, coordinatorMode: "coordination_only", projectSources: [],
  bindings: [{ agentId: "orchestrator", responsibilityClass: "orchestrator", sourceLayer: "framework_default",
    activation: "fixed", authorityMode: "coordination_only", outcomeContract: "coordinated", outputContract: "ledger",
    decisionScopes: ["routing"], nonAuthority: ["integration"],
    delegationPolicy: { allowed: false, maxDepth: 0, maxChildren: 0, selfClaim: "forbidden" },
    commitBoundary: "integration", escalationTriggers: ["product_direction"] }],
  humanGates: ["unknown_gate"], unresolvedPolicy: "continue_anyway",
} };
const issues = validateLoopDocument(invalid, "synthetic/loop.yaml", context);
assert(issues.some((issue) => issue.includes("no commit boundary")));
assert(issues.some((issue) => issue.includes("separate integration_owner")));
assert(issues.some((issue) => issue.includes("unknown human gate")));
assert(issues.some((issue) => issue.includes("unresolvedPolicy")));
console.log("agent composition checker tests passed");
