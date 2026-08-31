# Component-Local Pattern Validation Report

- Status: completed
- Authority effect: none
- Runtime effect: none

## Result

- moved 1 routing policy unit beneath `components/execution-routing/patterns`;
- moved 6 Workflow-pattern units beneath
  `components/agentic-architecture/patterns`;
- moved 6 coordination policy units beneath
  `components/agent-architecture-coordination/patterns`;
- moved the common Pattern envelope, schema, checker, and tests beneath
  `components/spec/patterns`;
- removed the former `artifacts/loop-architecture/patterns` root;
- migrated Component ports, Composition injections, research, governance,
  current generated refs, and direct policy consumers;
- resealed the two routing-policy digest-bound offline evaluation records after
  the intentional policy-ref relocation.

## Passed Validation

- Pattern checker: 13 policies and 5 positive/negative tests;
- Component checker: 6 components and 6 positive/negative tests;
- Composition checker: 1 composition and 9 positive/negative tests;
- component algorithm checker: 6 algorithms and 5 structural tests;
- deterministic algorithm evaluation: 24 cases;
- Python algorithm units: 6 modules and 25 tests;
- Agent Review routing consumer: 40 tests;
- six-mode offline evaluation consumer: 51 tests;
- common Loop Architecture checker;
- `npm run typecheck`;
- `npm run fitness`.

## Compatibility Note

The package-era `scripts/check_ai_execution_contract.cjs` still reads the
already retired `artifacts/loop-architecture/package/**` tree and is therefore
not a runnable native Pattern checker. Current documentation now routes Pattern
validation through `components/spec/patterns`; retiring or rewriting that
broader compatibility checker is separate from this Pattern placement slice.
