export const dependencyCruiserRuleFamilies = [
  {
    rule: 'no-circular-dependencies',
    governanceRuleId: 'GOV-DEPGRAPH-CYCLE-001',
    constraintFamily: 'circular-dependency',
    promotionMode: 'warning-candidate-after-baseline-review',
  },
  {
    rule: 'domain-must-not-depend-on-adapters',
    governanceRuleId: 'GOV-DEPGRAPH-LAYER-001',
    constraintFamily: 'domain-layer-direction',
    promotionMode: 'strict-candidate-after-node-parity-review',
  },
  {
    rule: 'domain-must-not-depend-on-composition',
    governanceRuleId: 'GOV-DEPGRAPH-LAYER-001',
    constraintFamily: 'domain-layer-direction',
    promotionMode: 'strict-candidate-after-node-parity-review',
  },
  {
    rule: 'application-must-not-depend-on-adapter-implementation',
    governanceRuleId: 'GOV-DEPGRAPH-APPLICATION-ADAPTER-001',
    constraintFamily: 'application-adapter-access',
    promotionMode: 'warning-candidate',
  },
  {
    rule: 'supporting-domain-must-not-access-core-domain-internals',
    governanceRuleId: 'GOV-DEPGRAPH-INTERNAL-001',
    constraintFamily: 'internal-boundary-access',
    promotionMode: 'warning-candidate-after-context-map-parity-review',
  },
  {
    rule: 'production-code-must-not-import-tests',
    governanceRuleId: 'GOV-DEPGRAPH-PROD-TEST-001',
    constraintFamily: 'production-test-boundary',
    promotionMode: 'strict-candidate',
  },
];
