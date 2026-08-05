# EM5 Communication Activation Preflight Return

## Verdict

`RETURN-MODEL-AUTHORITY`

D1 is valid but not sufficient to start the effective source slice. Chat Gateway can own the
private direct lane, while it cannot invent the meaning of Agent Runtime's `small` model tier or
claim that an unenforced budget is effective.

## Parallel Review Fan-In

Three read-only tasks reviewed exact clean base `49fb66f`:

- `task_07a28e58db4c` — `PASS-READY: D1 communication seam`;
- `task_5ad5f9a90936` — `RETURN — model policy authority unresolved`;
- `task_e97d49cb6336` — `PASS-READY communication acceptance matrix`.

The seam and matrix agree that activation must decide before the first legacy opening await, use
an atomic direct model-only lane, and preserve the existing public/cancellation/terminal
lifecycle. The model-policy review found a blocking ownership gap:

- `TeamModelSettings` exposes arbitrary model IDs, not authoritative tiers;
- the current `mini` name check is routing compatibility logic, not a model policy catalog;
- request provider/model/reasoning values can reach current model and driver preparation;
- the communication profile's context and cost budgets are stored but not enforced at generation;
- choosing by regex, provider order, team default, or request preference would make Gateway the
  hidden model-policy owner.

## Accepted Direct-Lane Direction

After the ownership gap closes, the Gateway-private lane must:

1. select exact enabled/high-confidence communication before workspace resolution;
2. preserve flag-off, invalid, and non-communication byte-compatible legacy selection;
3. perform only team model credential readiness before its atomic commit point;
4. ignore request provider/model/reasoning overrides;
5. use the exact Agent Runtime-owned model execution preparation;
6. create no specialist, worker, workflow, declaration flow, tool, artifact, workspace, or
   filesystem edge;
7. invoke text generation once with low reasoning and deny-all runtime material;
8. preserve request refs, public started/stream/completed/error events, cancellation session,
   terminal settlement, and private binding cleanup;
9. fail closed after communication/profile commitment rather than replaying legacy execution.

The initial seam proposal retained a generic `SubAgentRun` for lifecycle reuse. The D1
direct/no-agent contract and acceptance matrix do not authorize that compromise. The effective
lane must use the orchestrator lifecycle directly or receive a separate explicit decision.

## Required Remediation

Add a narrow D1M amendment that lets Agent Runtime own a versioned exact model catalog and
enforceable communication budget semantics. D1M must pass exact-byte review before either owner
source or the Gateway lane changes.

## Boundary While Returned

No source behavior changed. `communication` remains inactive, workspace-less
`development_open` remains closed, and D2-D5 remain unaffected.
