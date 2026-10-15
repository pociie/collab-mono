# Loop Architecture Assurance Plugin

This package exposes the native Loop-assurance Skills and deterministic Tools
needed to inspect reusable Loops, maintain an applicability-aware governance
baseline, model explicit operation documents, and validate high-level
Components, Compositions, or algorithms.

## Boundary

- Native Loops, Skills, Checkers, schemas, and architecture contracts keep
  their original semantic owners.
- This Plugin owns discovery, membership, host projection, package-local use
  rubric, and lifecycle policy only.
- Routing and reusable-capability selection remain in
  `architecture/loop-architecture-control`.
- Tools are reference-only. Plugin selection and a passing report grant no
  invocation, repair, approval, acceptance, promotion, or settlement effect.
- Mutable operation state belongs in `.collab/memory/**`; sanitized immutable
  evidence may be published under `.collab/artifacts/**` by its Workflow
  owner. `generated/` is prohibited here.

Use `plugin.md` for cheap discovery, then load the descriptor and only the
selected Skill or Tool contract. Package lifecycle is managed by
`artifacts/agent-loop/management/artifact-plugin-lifecycle/loop.yaml`.

## Validation

```sh
node artifacts/plugins/architecture/loop-architecture-assurance/scripts/check-artifact-plugin.cjs
node artifacts/plugins/architecture/loop-architecture-assurance/scripts/test-check-artifact-plugin.cjs
node governance/artifacts/artifact-plugin-fitness.mjs
```
