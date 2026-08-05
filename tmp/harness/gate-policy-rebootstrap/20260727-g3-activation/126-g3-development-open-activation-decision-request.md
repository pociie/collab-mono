# G3 Development-Open Activation Decision A Request

## Decision requested

Choose exactly one:

- `yes`: approve the bounded Track-A semantic decision in this packet for the
  Conversation rule `ordinary-workspace-edit-approval`, subject to every
  prerequisite and STOP condition below.
- `no`: keep the current G2 strict-parity implementation and G3 `not_started`.

This packet asks for a **semantic and campaign decision only**. A `yes` does
not authorize a source writer, positive workspace authority, a live activation
run, G3 PASS, G3.5, Track B, or P1-P4. Before implementation can begin, the
separate Decision B positive-authority provenance chain and a combined
implementation-readiness fan-in must also pass.

## Requested disposition

Approve exactly one already-designed non-hard Conversation transition:

```text
ruleId = ordinary-workspace-edit-approval

evaluated:
  disposition = require_approval
  authority = write_after_approval
  routeContract.toolPolicy.workspaceEdit = approval_required
  routeContract.approvalPolicy.required = true
  routeContract.approvalPolicy.approvalKind = workspace_edit

effective:
  disposition = allow
  authority = write_granted
  routeContract.toolPolicy.workspaceEdit = enabled
  routeContract.approvalPolicy.required = false

wouldBlock = true
hardSafety = false
```

The Conversation owner must recompute the complete effective route contract
from the effective authority. The Gateway may validate the exact envelope and
pass through the returned effective contract, but must not traverse, patch, or
reconstruct its route meaning.

## Binding evidence

| Material                    | SHA-256                                                            |
| --------------------------- | ------------------------------------------------------------------ |
| Active implementation plan  | `46f7ae2d508c79e52e2775a057a00123adfd3e4e3a03cbcc64eed6d3a727e279` |
| G2 replacement fan-in `124` | `94d1661792a1ff5a7c88724072b9b85fec69c8a79634ae740326aa2d4d00b793` |
| G3 readiness audit `125`    | `cc7e6212a2b9549473a7ab2ff33cf6f1963e1eaa57a94d2eac8fda69bba4cda0` |
| First Decision A bytes      | `3bceb80b6ade222749c357bc12ff4f237e157db6541d31ea7b205c45d345c0a5` |
| Returning review `127`      | `3dd76ce84cdd0df66b4680a8ec44a37c5295e901998c1b8c7af050e36d4f248f` |
| Second Decision A bytes     | `5e24db790e652192b4ad506b0a978989a0e1dd65d10c2309ae382483fec6448b` |
| Returning review `128`      | `18e78e4800d9fc2c286cfef55cdee97b0216decb116d4173fa4c9f9ae8e5f8e7` |
| Third Decision A bytes      | `d54ec7d16dc18e3614e8971a51ea0867668b34e6a06062a43718633be01fc31d` |
| Returning review `129`      | `1b2c0319be964e0a9b96a786407fef7936c863e782a6490334d612058a497cb5` |
| Conversation posture owner  | `a0a789e0070fa797aa7a7f10232e8da3ffc833eb4c12bf0e9341b828209beb36` |
| Gateway configuration       | `f1da531a0418aac039f4b7b5bb0195910aeeb781eb506fed9685d5d64e8874ad` |
| Gateway posture mapper      | `bcff3a004dc17d00f91194bd52d378ed36718999e890e24c294c74f579871b7a` |

The original Conversation finding `10` designed this transition, but public
decision packet `90` deliberately authorized a strict-only implementation.
This packet is the new material decision required to select that previously
deferred transition. It does not amend packet `90` retroactively.

The first byte version of this packet was returned by review `127`. The second
byte version was returned by review `128`, and the third by review `129`. This
corrected packet preserves all RETURN histories and changes only their bounded
specification defects.

## Exact eligibility predicate

The transition is eligible only when all of the following are true:

1. Effective posture is `development_open` from a valid, matched local/test
   campaign.
2. The route kind is exactly `workspace_edit_plan`.
3. The evaluated approval kind is exactly `workspace_edit`.
4. The evaluated final authority is `write_after_approval`.
5. The evaluated governed decision is allowed.
6. Required context is complete and `missingKinds` is empty.
7. User write permission is not explicitly denied.
8. A canonical workspace path exists.
9. Authority-grade `hasWriteAccess=true` evidence exists and is valid for the
   exact subject, request, root, time, and run.
10. The governed judgement's primary intent is exactly `edit_workspace`, its
    original action authority is exactly `write_after_approval`, and its risk
    is exactly `medium`.
11. The governed judgement's workflow topology is exactly
    `orchestrator_worker`.
12. The governed judgement has `needsMoreContext=false`.
13. The governed judgement has `needsHumanDecision=false`.
14. No Conversation rule classified `hardSafety=true` applies.

Item 9 cannot be satisfied by current production composition. Decision B must
define and approve its issuer/verifier/provenance lifecycle separately.

## Owner result contract

For an eligible request the Conversation owner must return two independent,
deeply immutable snapshots:

- the unmodified evaluated decision; and
- one complete owner-built effective decision recomputed from
  `write_granted`.

The effective contract must produce:

- `governanceOutcome.status=ready`;
- `approvalPolicy={ required: false }`;
- `toolPolicy.workspaceEdit=enabled`;
- the exact `orchestrator_worker` non-interrupt execution topology for the
  fixed scenario below;
- the existing visibility/recommended-action meaning for resume without
  approval; and
- no mutation or shared nested references with the evaluated contract.

The eligible owner result contains exactly two rule evaluations, in this
stable order and with no other rule ID:

```text
1. ruleId = ordinary-workspace-edit-approval
   evaluatedDecision = require_approval
   effectiveDecision = allow
   wouldBlock = true
   hardSafety = false
   reason = development_open_ordinary_workspace_approval_bypassed

2. ruleId = route-approval-required
   evaluatedDecision = require_approval
   effectiveDecision = allow
   wouldBlock = true
   hardSafety = false
   reason = development_open_route_approval_outcome_bypassed
```

The top-level decision records the same `require_approval -> allow` difference
and `wouldBlock=true`. The first row is the single selected semantic cause; the
second is the required generic outcome projection. On every eligibility miss,
the owner retains its current rule-ID inventory and every rule plus the
top-level decision remains evaluated/effective parity with `wouldBlock=false`.

The reason is a stable code, not user prose. Conversation does not own actor,
campaign, expiry, or rollback fields.

## Gateway acceptance and private evidence

The Gateway Conversation wrapper may accept a decision difference only when:

- the mapped posture is `development_open`;
- the campaign is matched to the exact request and canonical root;
- the complete differing-rule multiset is exactly the two ordered rows above;
- no rule marked `hardSafety=true` differs;
- the owner result is complete and internally consistent; and
- the current time remains before campaign expiry.

It must return the exact owner route result and route-contract object. It may
not infer write authority, create an approval, or recompute route semantics.

Process-private evidence must retain only bounded stable material:

- campaign ID and request reference;
- literal stable actor code `g3_track_a_project_owner`, which is also the exact
  reviewed campaign `owner` value;
- rule ID, evaluated/effective dispositions, `wouldBlock`, stable reason code,
  scope status, and observation time.

It must not retain raw prompt, path, command, arguments, credentials, tokens,
provider/tool material, arbitrary reason prose, or approval payload.

Public event names, schemas, keys, and labels remain unchanged. The one public
contract probe is bound to this exact fixed scenario:

```text
requestRef = g3-track-a-activation-request-v1
routeKind = workspace_edit_plan
primaryIntent = edit_workspace
judgement.workflowTopology = orchestrator_worker
judgement.actionAuthority = write_after_approval
judgement.risk = medium
judgement.needsHumanDecision = false
judgement.needsMoreContext = false
requiredContextKinds = [workspace_path]
missingContextKinds = []
evaluated topology = human_interrupt
effective topology = orchestrator_worker
```

The probe publishes the existing `route_workflow_expectation` trace and then
uses the existing unavailable-collaboration stop before route execution. It
must emit no public coordination, approval, status, component, reply, or other
trace event after that row. The independent Runtime-veto proof invokes the
existing private Runtime/final-edge boundary and emits no public event. Thus
the effective control plane is owner-built and tested internally, but it is
not serialized as a new public object or opened as a follow-on public
coordination lifecycle in this bounded campaign.

For that exact row, the only allowed existing public value changes are:

| Serialized path                                                  | Evaluated/strict value                                                                                                                                                                                              | Effective/matched value                                                                                     |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `event.summary`                                                  | `Conversation route workspace_edit_plan uses human_interrupt topology.`                                                                                                                                             | `Conversation route workspace_edit_plan uses orchestrator_worker topology.`                                 |
| `event.topology`                                                 | `human_interrupt`                                                                                                                                                                                                   | `orchestrator_worker`                                                                                       |
| `event.routeWorkflowExpectation.topology`                        | `human_interrupt`                                                                                                                                                                                                   | `orchestrator_worker`                                                                                       |
| `event.routeWorkflowExpectation.requiredEvidenceKinds`           | `route_contract`, `route_trace`, `governance:needs_approval`, `stop_condition:route_governance_needs_approval`, then the unchanged ordered `trace:*` and `policy:*` entries, then `required_action:settle_approval` | `route_contract`, `route_trace`, `governance:ready`, then the same ordered `trace:*` and `policy:*` entries |
| `event.routeWorkflowExpectation.outputContractKinds`             | the unchanged base entries plus `approval_requirement`                                                                                                                                                              | the same base entries with `approval_requirement` absent                                                    |
| `event.routeWorkflowExpectation.coordinationKinds`               | `[approval_required, human_interrupt_topology]`                                                                                                                                                                     | `[multi_agent_topology]`                                                                                    |
| `event.routeContract.topology`                                   | `human_interrupt`                                                                                                                                                                                                   | `orchestrator_worker`                                                                                       |
| `event.routeExecutionExpectation.topology`                       | `human_interrupt`                                                                                                                                                                                                   | `orchestrator_worker`                                                                                       |
| `event.routeExecutionExpectation.approvalRequired`               | `true`                                                                                                                                                                                                              | `false`                                                                                                     |
| `event.routeExecutionExpectation.governanceStatus`               | `needs_approval`                                                                                                                                                                                                    | `ready`                                                                                                     |
| `event.routeExecutionExpectation.stopCondition`                  | `route_governance_needs_approval`                                                                                                                                                                                   | omitted/`undefined` under the existing serializer                                                           |
| `event.routeExecutionExpectation.requiredActions`                | `[settle_approval]`                                                                                                                                                                                                 | `[]`                                                                                                        |
| `event.routeExecutionExpectation.workspaceEdit`                  | `approval_required`                                                                                                                                                                                                 | `enabled`                                                                                                   |
| `event.routeExecutionExpectation.canExecuteWithoutHumanDecision` | `false`                                                                                                                                                                                                             | `true`                                                                                                      |

`event.routeWorkflowExpectation.coordinationRequired` remains `true`: strict
has approval/human-interrupt coordination and effective has multi-agent
coordination. The public `event.routeContract` is the existing reduced routing
snapshot; it does not acquire owner-only `approvalPolicy`, `toolPolicy`,
`governanceOutcome`, or `controlPlane` keys.

Route kind, request/route IDs, selected agents and roles, model selection,
context plan, workflow refs, findings, source labels, governance `allowed`,
blocked reason, policy rule IDs, web search, local tools, classifier,
confidence, evidence refs, event names, payload keys, and every value not
enumerated above remain unchanged for the fixed scenario. No campaign, actor,
gate evaluation, stable reason, private-recorder, or authority-provenance field
may appear publicly. Default, scope-miss, expired, clean-restart, and
explicit-enforced rows remain byte-identical to their strict baselines.

This is an intentional compatible behavior delta inside existing public field
domains, not a schema/key/export change. Any new field, event, enum member, or
separate evaluated/effective public projection requires another public-contract
decision.

## Exact campaign envelope

The first evidence campaign is bounded to this upper limit:

```yaml
campaignId: g3-track-a-development-open-evidence-v1
enforcementMode: development_open
environment: test
activationScopes:
  - request:g3-track-a-activation-request-v1
allowedModules:
  - conversation
  - agent-runtime
  - chat-gateway
allowedCapabilities:
  - route-runtime-posture
  - gateway-configuration-mapping
  - internal-would-block-projection
  - developer-ready-smoke
deniedCapabilities:
  - public-contract-change
  - distributed-a2a
  - external-deploy
  - destructive-external-action
allowedPathPrefixes:
  - <one exact canonical ephemeral root created by the smoke>
externalActions: deny
publicContractChanges: deny
workerBudget: 1
retryBudget: 1
tokenOrCostBudget: 10000
owner: g3_track_a_project_owner
reason: g3_track_a_bounded_activation_evidence
expiresAt: <absolute RFC3339 instant no more than 30 minutes after child configuration resolution>
rollbackPath: env://unset-three-gate-variables-and-restart
```

The smoke must construct the campaign only after creating the ephemeral root.
The current command does not implement this behavior and must not be reported
as activation evidence.

For this first campaign the configuration boundary must enforce exactly:

- `workerBudget === 1`;
- `retryBudget === 1`;
- `tokenOrCostBudget` is present, positive, and `<= 10000`;
- `owner === g3_track_a_project_owner`;
- `expiresAt > resolvedAt` and `expiresAt - resolvedAt <= 1_800_000` ms; and
- no not-before/future-start rule, because the current contract has no
  `startsAt` field.

`resolvedAt` from the child Gateway configuration is the authoritative
activation timestamp and is carried to Agent Runtime as `activatedAt`.
Observed time must be rechecked before each Conversation and Agent Runtime
handoff. Expiry maps both owners to enforced and produces no differing route.

Chat Gateway application/composition owns one process-private campaign budget
ledger behind an application port and an in-memory composition adapter. The
ledger is keyed by campaign ID plus request ref, starts empty for every fresh
composition/process restart, and stores only counters plus bounded correlation
keys and numeric debits. It never stores prompt text, paths, credentials, or
provider/tool material.

Each debit is an atomic compare-and-increment with idempotency key
`(campaignId, requestRef, kind, correlationId)`:

- `worker`: debit exactly `1` immediately before admission of each worker or
  subagent; the first worker counts. `correlationId` is the stable run ID plus
  worker ID.
- `retry`: the initial attempt costs `0` retries. Debit exactly `1` immediately
  before attempt `2` or later of the same worker. `correlationId` is the stable
  run ID, worker ID, and attempt number.
- `cost`: once at request opening, debit exactly
  `new TextEncoder().encode(request.content).byteLength` deterministic cost
  units before Conversation routing, orchestration, model, driver, or host use.
  Its `correlationId` is exactly
  `request_open:g3-track-a-activation-request-v1` for the fixed request (the
  general form is `request_open:<requestRefId>`). The fixed request must have a
  positive encoded length and the accumulated value must be at most `10000`.

Repeating the same key with the same debit is an idempotent no-op. Reusing the
same key with a different debit, a missing/empty correlation component, a
non-positive worker/retry debit, or an over-budget next total fails closed.
The ledger checks campaign expiry before every debit. A cost overrun produces
zero Conversation/orchestration/model/driver/host calls. A worker or retry
overrun produces zero admission/model/driver/host calls for that attempted
edge, without erasing prior owner evidence. No best-effort or post-use debit is
allowed.

## Hard floors and explicit exclusions

The following remain identical to enforced behavior:

- explicit user denial;
- false, missing, stale, revoked, malformed, wrong-subject, wrong-request,
  wrong-root, or wrong-run authority;
- missing workspace path or required context;
- `allowed=false` governance outcomes;
- high-risk, agent-configuration, review, recovery, workflow-management, and
  non-workspace-edit approvals;
- A1 host/path/shell/network/lifecycle admission;
- A2 secret/result/event admission;
- A3 provider-native and MCP empty allowlists;
- A4 route/full identity, freshness, final-edge, cancellation, and terminal
  lifetime;
- Agent Runtime effective tool policy, sandbox, hook, guardrail, provider,
  MCP, host, and grant behavior until a later separately reviewed Runtime
  relaxation decision; and
- default, omitted, malformed, expired, scope-missed, and production starts.

This decision does not authorize:

- Decision B positive authority;
- path-existence or host-writability authority;
- a synthetic approval or impersonated settlement;
- a nonempty Agent Runtime relaxation allowlist;
- provider, tool, MCP, shell, credential, network, external action, deploy, or
  distributed A2A behavior;
- public contract or export changes;
- Track B/P1-P4 product work or G3.5 selection; or
- more than one request, root, worker, retry, or the stated cost/expiry bound.

A later Agent Runtime effective blocking guardrail independently vetoes
execution at the existing Runtime/final-edge boundary. It does not
retroactively rewrite or invalidate the already recorded Conversation
decision. The proof matrix must include an eligible Conversation transition
followed by a Runtime hard block with zero driver/host calls.

## Decision separation

Decision A owns route semantics and the activation envelope. Decision B must
separately own positive workspace-authority provenance:

- issuer and verifier;
- subject/principal;
- canonical root and request/run binding;
- approval settlement relationship;
- issue/expiry/revocation lifecycle;
- hostile-material containment;
- final-edge consumption; and
- rollback.

Neither decision implies the other. They must not be combined into one packet,
record, implementation task, or fan-in. A source writer for the selected
transition may start only after both decisions have independent PASS reviews,
exact records, and a combined readiness review proving that implementation
will be reachable, bounded, and not dead code.

## Future implementation DAG after both decisions pass

This section defines ownership but grants no current implementation authority.

1. Conversation owner, serialized:
   - `domain/execution/conversation-route-governance-posture.domain-policy.ts`
   - if owner recomputation requires it,
     `domain/execution/agent-workflow-route-contract.ts`
   - focused owner tests.
2. Gateway Conversation consumer, after owner contract stabilizes:
   - `composition/conversation-module.providers.ts`
   - exact envelope/identity/adversarial tests.
3. Gateway private evidence, budget, and smoke, serialized with consumer work:
   - configuration/mapper/recorder only where the reviewed packet requires;
   - an application-owned campaign budget ledger port, in-memory adapter, and
     composition provider implementing the exact atomic debit contract above;
   - `scripts/developer-ready-smoke.mjs`;
   - fresh activation/rollback integration.
4. Independent regression lanes:
   - Agent Runtime strict parity and A1-A4;
   - public Socket/CLI schema/key compatibility, exact matched-request value
     delta, and strict/scope-miss/rollback byte parity;
   - Decision B authority lifecycle/final-edge evidence.
5. One final G3 fan-in.

No agent may own overlapping production files concurrently.

## Required proof matrix

Before G3 can pass, current source must prove:

1. One matched request produces exactly the selected evaluated/effective
   top-level difference, the exact two-row rule multiset, and
   `wouldBlock=true`.
2. Every eligibility predicate miss remains exact strict parity.
3. Decision B authority is verified once and the same immutable evidence is
   used by deterministic and structured routing.
4. Gateway returns the exact owner effective route contract without traversal
   or reconstruction.
5. Agent Runtime policy, sandbox, guardrails, and empty relaxation allowlist
   remain strict for this Conversation-first G3 slice.
6. A1-A4 focused and package-wide validations retain their accepted results.
7. Production, malformed, unknown, expired, wrong-request, wrong-root, and
   scope-miss campaigns fail closed before owner/host use.
8. Exact worker/retry/cost values, atomic idempotent debit events, the
   deterministic UTF-8 request-content cost metric, the 30-minute maximum TTL,
   per-handoff expiry, fresh-process empty state, and the Gateway-owned
   process-private ledger are enforced.
9. Private evidence contains the exact stable actor/reason codes; the matched
   public row has only the enumerated existing-field value deltas, while all
   strict/scope-miss/rollback rows remain byte-identical.
10. A loopback-capable smoke proves health, deterministic CLI, real Socket.IO,
    request-ref continuity, cleanup, and the exact differing decision.
11. Removing the three gate variables and restarting reproduces strict
    behavior and empty process-private campaign state.
12. Explicit `enforced` restart equals the clean restart.
13. Track B/P1-P4, provider/tool/MCP/grant/external/A2A behavior remain absent.
14. An eligible Conversation transition followed by a Runtime blocking
    guardrail stops before driver/host invocation without rewriting the
    Conversation evidence.

## Proposed command contract

Future activation, after both decisions and implementation readiness pass:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
npm --prefix apps/components/generic-sub-domain/chat-gateway run developer-ready-smoke -- \
  --gate-profile development_open \
  --campaign-id g3-track-a-development-open-evidence-v1 \
  --request-ref g3-track-a-activation-request-v1 \
  --expires-in-seconds 1800
```

Clean rollback:

```sh
env -u COLLAB_GATE_ENFORCEMENT_MODE \
  -u COLLAB_GATE_ENVIRONMENT \
  -u COLLAB_GATE_DEVELOPMENT_CAMPAIGN \
  npm --prefix apps/components/generic-sub-domain/chat-gateway run developer-ready-smoke
```

Explicit-enforced parity:

```sh
env -u COLLAB_GATE_DEVELOPMENT_CAMPAIGN \
  COLLAB_GATE_ENFORCEMENT_MODE=enforced \
  COLLAB_GATE_ENVIRONMENT=test \
  npm --prefix apps/components/generic-sub-domain/chat-gateway run developer-ready-smoke
```

These are future command contracts. They are not implemented or authorized to
run by this decision alone. The current sandbox's loopback `EPERM` remains
non-green evidence and cannot be replaced by listener-free tests.

## STOP conditions

Return to a new material decision if:

- the eligible rule multiset is not exactly the two approved rows, or any
  other rule differs;
- a hard-safety rule is reclassified or bypassed;
- positive authority is inferred rather than verified under Decision B;
- Conversation cannot build the complete effective contract itself;
- Gateway must inspect or reconstruct route meaning;
- Agent Runtime needs a nonempty relaxation or synthetic approval;
- actor evidence is not the literal approved code or requires public output or
  sensitive/raw material;
- the current campaign parser cannot express an essential bound;
- scope, budget, expiry, restart rollback, or loopback smoke cannot be proved;
- a public/provider/tool/MCP/grant/external/A2A change appears; or
- Decision A and Decision B are combined.

## Standing structural yes

The user's standing instruction may be recorded as `yes` for this Decision A
only after a fresh independent reviewer confirms that this packet is complete,
bounded, structurally consistent, and makes no Decision B or implementation
claim. The record must bind the final packet and review hashes.

That standing `yes` is not a G3.5 feature selection and cannot be reused for
Decision B. Decision B requires its own packet, review, and exact record.

## Consequences

### If `yes`

- the one route semantic transition and campaign envelope become the selected
  Decision A contract;
- G3 remains `not_started` and current runtime remains strict;
- no source writer starts yet;
- the next allowed move is Decision B readiness/packet/review/record; and
- after both decisions pass, a combined implementation-readiness review may
  authorize the serialized implementation DAG.

### If `no`

- current G2 strict parity remains the terminal state;
- G3 stays `not_started`;
- no positive authority or activation work starts; and
- a future proposal must select a different concrete non-hard Track-A rule.

## Current status

`AWAITING_FRESH_INDEPENDENT_REVIEW_AFTER_RETURN_127`

No configuration, source, test, public surface, authority, capability, or
runtime behavior was changed by this packet.
