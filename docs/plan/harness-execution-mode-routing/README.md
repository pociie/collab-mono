# Harness Execution Mode Routing

## Purpose

이 디렉터리는 harness engineering 실행을 네 가지 목적별 모드로 분리하고,
`conversation`, `chat-gateway`, `agent-runtime`의 책임을 다시 정렬하기 위한 활성
계획을 보관한다.

이 계획은 기존 gate-policy rebootstrap을 대체하지 않는다. Workspace와 무관한
대화·작업·루프 실행은 먼저 열 수 있지만, 실제 workspace mutation은 기존
Decision B positive-authority 계약과 G3 activation gate를 통과한 뒤에만 연결한다.

## Active Plan

- [Harness Execution Mode Routing Implementation Plan](./harness-execution-mode-routing-implementation-plan.md)

## Related Plans And Architecture

- [Harness Gate Policy Rebootstrap](../harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md)
- [Harness Loop Phase Module Feature Addition Plan](../harness/harness-loop-phase-module-feature-addition-plan.md)
- [Loop Architecture](../../../artifacts/loop-architecture/README.md)
- [Pre-Route Workflow Resolution](../../../artifacts/loop-architecture/core/pre-route-workflow-resolution.md)
- [Module Operating Model](../../architecture/module-operating-model.md)

## Current Position

- Plan status: `active`
- Source implementation status: `EM5-G2B dormant direct execution implemented and accepted`
- EM5 preflight result: `RETURN-REMEDIATE`; effective `communication` is not active yet
- Auto-route prerequisite: independent `PASS-AUTO-ROUTE-EVIDENCE`; legacy declaration
  selection is private mismatch evidence only and has no mode, route, capability, or authority
  effect
- D1 decision: independent `PASS-D1-INTERNAL-ACTIVATION` over exact decision commit `3405b4e`
- Communication source preflight: `RETURN-MODEL-AUTHORITY`; Gateway has no authority to invent
  concrete `small` model selection or unenforced budget semantics
- D1M amendment: independent `PASS-D1M-MODE-MODEL-AUTHORITY` and `PASS-D1M-SECURITY` over
  exact decision commit `64d4880`; Agent Runtime owns exact model selection and budget admission
- D1M owner implementation: independent `PASS-D1M-OWNER-IMPLEMENTATION` and
  `PASS-D1M-OWNER-SECURITY`; exact model selection, bounded one-attempt admission, and finite
  value-free provider routing slots are available through Agent Runtime composition
- Gateway communication activation preflight: three independent `PASS-READY` results over provider
  mapping, pre-opening lifecycle placement, and the final acceptance matrix
- Activation decomposition: EM5-G1 dormant model preparation, EM5-G2 dormant direct execution,
  then EM5-G3 atomic private-flag activation
- EM5-G1 result: independent `PASS-EM5-G1-DORMANT-MODEL-PREPARATION` and
  `PASS-EM5-G1-SECURITY`; the Gateway-local owner alias, bounded private provider-slot mapping,
  strict transcript/auth preparation, one-shot private receipt, and non-global endpoint rejection
  are implemented without submission or model-invocation wiring
- EM5-G2 preflight: lifecycle and security are `PASS-READY`; the model seam returned because the
  OpenAI adapter dropped resolved reasoning and lacked an explicit one-turn SDK bound
- EM5-G2A result: independent `PASS-EM5-G2A-OPENAI-ADAPTER-GUARANTEE` and
  `PASS-EM5-G2A-SECURITY`; resolved reasoning now reaches Agent model settings and every OpenAI
  structured, text, and streaming SDK run is bounded by `maxTurns: 1`
- EM5-G2B result: independent `PASS-EM5-G2-DORMANT-DIRECT-EXECUTION` and
  `PASS-EM5-G2-SECURITY`; the exact admitted transcript is bound to the one-shot private receipt,
  and the dormant executor now owns one bounded streaming invocation, cancellation/session
  settlement, and a cancellation-safe terminal commit without production wiring
- G2 decomposition: EM5-G2A adapter guarantee, EM5-G2B dormant direct execution, then EM5-G3
  atomic private-flag activation
- Next executable slice: EM5-G3 only; effective `communication` remains inactive until EM5-G3,
  the live no-workspace matrix, and `PASS-COMMUNICATION-ACTIVATION`
- Workspace-independent modes: implementation may proceed after EM1 contract fan-in
- Legacy design/develop/front/back auto routing: global route authority is removed; these
  labels become bounded workstream capabilities inside the selected execution mode
- `development_open`: retained as an orthogonal gate posture, not an execution mode or
  frontend/backend selector
- Agent workflow UI: EM7 adds a D5-approved live observation contract and EM8 renders
  mode, pattern, loop/phase/task scope, active agents, parallelism, and follow-up loops
- Static Spec/Design/Code workflow graph: compatibility-only; it must not remain the source
  of live architecture truth
- Actual workspace mutation: blocked by the existing Decision B and G3 gates
- Public Socket/CLI mode field: not selected; requires a separate public-contract decision
- Workspace-omitted compatibility: CLI and Socket model replies pass under `enforced`
  posture without a request workspace; this does not pass D2 or enable
  workspace-less `development_open`
- P2-B2 activation: B2-A reservation, B2-B exact reserved-successor suppression, and B2-C
  cancellation-proof authorize/consume and attempt transfer are production-wired through one
  coordinator singleton and accepted cumulatively
- P2-B2-A result: canonical correlation, one-shot reservation ownership, immutable
  command-correlation snapshot, and the pre-settlement optional seam are implemented and
  independently accepted; that checkpoint kept reservation composition dormant until the
  later B2-B3 atomic activation
- P2-B2-B preflight result: `PASS-B2B-PREFLIGHT-SYNTHESIS`; implement B2-B1 dormant
  exact-carrier foundation, then B2-B2 dormant cancellation authority, then B2-B3 atomic
  reserve plus opening-seed/candidate suppression.
- P2-B2-B1 result: `PASS-DORMANT-RESERVED-CARRIER-FOUNDATION`; exact command/request
  claims, bounded carrier/tombstone ownership, actual-ready prepared proof, and private
  receipt/generation continuity were accepted as dormant foundations and are now consumed
  only by the B2-B3 reservation/suppression path. Cancellation issuance, authorizer,
  consume, and attempt transfer remain stopped.
- P2-B2-B2 result: `PASS-DORMANT-EXACT-CANCELLATION-AUTHORITY`; a bounded one-shot
  authority now proves the exact old orchestrator, required sub-agent, and persisted
  successor identities/relationships/cancellation state before and after synchronous
  evaluation. Its issuer/claimant facets remained dormant through B2-B3 and are now consumed only
  by the accepted B2-C synchronous critical section.
- P2-B2-B3 result: `PASS-RESERVED-SUCCESSOR-AUTHORITY`; one coordinator singleton now
  reserves the exact continuation command, binds the exact ready request, and selects a
  reserved submission lane before its first async boundary. Every reserved or
  suppression-only outcome skips opening-seed staging and candidate create/attach/discard,
  while ordinary behavior and effective execution remain unchanged. This checkpoint authorized
  the later B2-C critical section without activating it early.
- P2-B2-C result: `PASS-IMMEDIATE-CONSUME`; after the exact persisted successor exists, the
  coordinator synchronously issues cancellation proof, authorizes the Runtime transition,
  immediately consumes the reservation, moves the same binding/allocation to the successor, and
  registers the successor attempt. The first independent review required a real-path integration
  test; the remediated success/pre-consume/post-consume scenarios then passed.
- P2-B cumulative result: `PASS-CONTINUATION-TRANSFER`; P2-A 4/93, B0 5/107, B1 12/80,
  B2 14/298, B2-C 7/216, parity 5/57, and the full Gateway 284/1,140 validation matrix passed.
  Agent Runtime, Conversation, React, public contracts, package exports, root configuration, and
  boundary maps remain unchanged.

## Reading Order

1. Read the active implementation plan.
2. Confirm the current gate-rebootstrap Decision B state.
3. Produce the EM0 shared evidence packet.
4. Run bounded owner reviews and synthesize EM1 before editing product behavior.
5. Implement one bounded slice and validate it before selecting the next slice.

## Validation

```sh
npx prettier --check \
  docs/plan/harness-execution-mode-routing/README.md \
  docs/plan/harness-execution-mode-routing/harness-execution-mode-routing-implementation-plan.md \
  docs/plan/harness/README.md
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
python3 artifacts/loop-architecture/scripts/check_loop_links.py \
  docs/plan/harness-execution-mode-routing/harness-execution-mode-routing-implementation-plan.md
```
