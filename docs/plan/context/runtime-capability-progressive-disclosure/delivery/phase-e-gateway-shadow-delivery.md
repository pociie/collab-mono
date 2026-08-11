# Phase E Gateway Shadow Delivery

## Identity

- Plan: `docs/plan/context/runtime-capability-progressive-disclosure-work-order.md`
- Slice: `phase-e-gateway-shadow-observation`
- Status: completed
- Effective runtime change: none by default; opt-in report-only observation only

## Delivered Outcome

- Agent Runtime exposes one intentional composition bundle for repository
  capability discovery, model candidate selection, and deterministic admission.
- Chat Gateway owns a dedicated outbound observer port and wires the concrete
  Agent Runtime planner only at the Gateway composition edge.
- `COLLAB_RUNTIME_CONTEXT_DISCLOSURE_SHADOW` is disabled by default and accepts
  only exact normalized values `1` or `true`; any other value is rollback.
- Disabled operation performs no repository scan, model call, or trace emission.
- Enabled operation starts one non-blocking round with limits of 8 candidates,
  4 admitted items, 2 planned bodies, and 2,000 estimated context tokens.
- Success emits only aggregate `context_assembly` evidence. Failure emits a
  stable reason without exception text. Both paths keep authority effect
  `none` and cannot mutate prompt, manifest, route, runtime claim, tool/MCP
  policy, or public transport payloads.
- Module documentation records the feature flag, rollback, safety envelope, and
  the fact that admitted bodies are not yet materialized.

## Architecture Corrections From Fitness

The first root fitness run rejected a Gateway adapter import of Agent Runtime
composition and a cross-direction port import. The final structure moves the
feature composition factory to `chat-gateway/composition`, gives the outbound
observer a neutral minimal structured-output contract, and registers the new
Agent Runtime composition names in the selected module boundary map. The
targeted public-surface and Gateway port-boundary fitness checks then passed.

## Validation

- Agent Runtime full tests: 116 files, 1,245 tests passed
- Agent Runtime typecheck and build: passed
- Gateway focused shadow/composition/preparation tests: 4 files, 10 tests passed
- Gateway full tests: 295 files, 1,165 tests passed
- Gateway typecheck: passed
- Loop package fitness: 0 issues, 0 warnings
- Strict loop architecture: 0 issues, 0 warnings
- Agent composition: passed, 7 loops and 18 project profiles
- Feature composition surface fitness: passed
- Chat Gateway port-boundary fitness: passed
- Hexagonal structure: 0 issues; 34 pre-existing/generated-layout warnings
- Forbidden import searches: no matches
- Root typecheck: passed
- Root fitness: passed

Gateway full tests emit three pre-existing Vitest warnings for un-awaited
`resolves` assertions in `chat-gateway-security.options.test.ts`; all tests pass
and the warned file is outside this slice.

## Residual Scope

- selected body materialization and secret-safe excerpt policies
- bounded context sufficiency re-evaluation/reload
- live provider token, latency, and currency-cost evidence
- eager-versus-progressive answer-quality and capability parity
- opt-in canary and a separate effective-rollout decision

Phase F remains inactive. No result in this delivery grants tool, MCP, agent,
workspace, approval, delegation, commit, or external-effect authority.
