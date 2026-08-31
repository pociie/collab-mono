# Reusable Gates

`artifacts/gates/<domain>/<unit>/gate.json` defines one reusable Gate condition.
The Gate owns its subject class, evaluator and policy refs, normalized states,
lifetime, failure and exception behavior, required authority class, and
invalidation triggers. It does not own placement on a Loop or Workflow edge and
does not grant approval or effect authority.

An optional Gate-set unit may contain a ref-only `gate-set.json` plus validation
scripts. Exact bindings stay with the consuming Loop or Workflow. This keeps a
Gate independently reviewable and avoids a central catalog becoming the owner
of unrelated policies.

The current requirement-realization Gate set is
[`requirement-realization/functional-requirement-realization/gate-set.json`](requirement-realization/functional-requirement-realization/gate-set.json).
