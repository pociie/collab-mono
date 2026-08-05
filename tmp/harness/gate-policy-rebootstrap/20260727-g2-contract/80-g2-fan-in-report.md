# Phase 2 Runtime Posture Contract Fan-In

## Decision

- Gate: `G2`
- Result: `defer`
- Track: `Track A — Gate Rebootstrap Core`
- Product P1-P4 state: `not_selected`
- Phase 2 implementation authorization from this report: none
- Public socket or payload impact: none accepted
- Existing owner type-surface impact: two additive changes require an explicit
  public-contract decision before implementation

The owner reviews agree that a bounded local/test development posture is
architecturally viable, but the current source is not ready to activate it.
Gateway-only wrappers cannot produce owner-authoritative original/effective
decisions without recomputing policy or deep-importing owner internals.

## Execution Provenance

| Lane          | Task                | Dispatch           | Executor                                    | Finding                              | Result    |
| ------------- | ------------------- | ------------------ | ------------------------------------------- | ------------------------------------ | --------- |
| Conversation  | `task_540a6ef5d131` | `ctx_a855083176f1` | `term_e8d5ab74-2740-41b5-aa85-f70d9ed485a9` | `10-conversation-contract-finding.md` | completed |
| Agent Runtime | `task_4cbfaf84a1aa` | `ctx_c2cc03b2fe13` | `term_47d959cf-6885-4dbb-98d3-9ba9405cab01` | `20-agent-runtime-contract-finding.md` | completed |
| Chat Gateway  | `task_382f79207c68` | `ctx_4244982361ec` | `term_47d959cf-6885-4dbb-98d3-9ba9405cab01` | `30-gateway-contract-finding.md`      | completed |

All lanes were review-only. They changed no product source, package export,
socket contract, root configuration, or selected plan.

## Accepted Architecture

```text
validated Chat Gateway process/campaign configuration
  -> Conversation owner posture and complete route evaluation
  -> owner-built effective route contract
  -> Agent Runtime atomic preparation posture and evaluation
  -> owner-built effective tool policy, sandbox, and blocking result
  -> Chat Gateway private original/effective record
```

- Conversation owns which route approval can be relaxed and must continue to
  hard-block explicit denial, missing access/context, high risk, agent
  configuration, review, recovery, and workflow-management outcomes.
- Agent Runtime owns tool, hook, sandbox, grant, handoff, and A2A decisions.
  The first owner contract slice must have an empty relaxation allowlist.
- Chat Gateway owns process/campaign parsing, request-scope narrowing, owner
  input mapping, immutable private recording, and rollback configuration. It
  must not patch either owner's result.
- Harness support tools remain `runtime_not_evaluated` and cannot supply
  runtime authority.

## Required Additive Owner Decisions

The smallest ownership-correct contract requires:

1. Conversation to extend the existing `instructionRoutingUseCases(...)`
   composition bundle with an optional posture input and a
   `governedRouteInstructionRequest` result containing complete
   original/effective owner decisions.
2. Agent Runtime to extend the existing `PrepareRuntimeExecution` inbound
   input/result with `runtimeAccess` posture, evaluations, effective policy,
   effective sandbox, and effective blocking result.

Neither change adds a package subpath or named composition export. Both are
still public TypeScript surface changes on existing owner entrypoints. The
active Track A campaign denies public-contract changes by default, so they are
not authorized by this fan-in.

## Current Safety Vetoes

G2 cannot pass and no runtime capability may be relaxed while any of these
conditions remains:

| Veto                              | Current gap                                                                 | Required evidence before relaxation                                                      |
| --------------------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Write-access authority            | Workspace-path presence is treated as write access in current routing       | One authority-grade resolver shared by deterministic and structured routing; absent is false |
| Path and shell input              | Non-web/browser tool input lacks command, argument, path, redirect validation | Actual-host enforcement and negative tests                                                |
| Secret-bearing result             | Result hook covers injection and size, not secret detection/redaction       | Pre-context/pre-trace classifier and redaction tests without secret values in evidence    |
| Provider-native host enforcement  | Policy/sandbox values are partly advisory                                   | Provider registration/filtering plus host path/network/result enforcement                 |
| Execution-time grant approval     | Compatibility policy is not consumed at every production driver/tool edge   | Enumeration and denial tests at each grant-backed invocation                              |
| Runtime policy/sandbox duplication | Gateway still constructs policy-like tool and sandbox meaning              | Execution must consume the complete owner result; missing/malformed owner result blocks   |

## Corrected Execution Order

1. Complete G1 support-tool validation and correct any scope-language defect.
2. Close the source-managed Chat Gateway developer-ready contract without gate
   semantics or public contract changes.
3. Obtain an explicit decision for both additive owner surfaces and the
   compatibility-sensitive write-access correction.
4. Implement owner strict-parity contracts first:
   - Conversation owner evaluation and full effective route result.
   - Agent Runtime posture/evaluation with an empty relaxation allowlist.
5. Implement the authority-grade write-access resolver and the four runtime
   hard-safety host-enforcement slices, each with a separate owner packet and
   independent validation.
6. Implement the gateway configuration mapper, private recorder, owner
   handoffs, scope/expiry checks, and rollback only after the owner contracts
   and safety vetoes are closed.
7. Re-run G2. Only then may Phase 3 activate a bounded local/test campaign.

This order permits safe infrastructure and strict-parity work to continue while
preventing a nominal `development_open` flag from claiming capabilities that
the hosts cannot yet enforce.

## Rejected Alternatives

- Gateway-only policy wrappers or patched route contracts.
- Deep imports from Conversation or Agent Runtime.
- A neutral `shared/gate-contracts` package.
- Environment reads inside owner domain/application code.
- `shadow` or `warn` aliases without owner semantics.
- Workspace-path presence as write authority.
- Synthetic campaign evidence presented as a real grant approval.
- Public socket trace fields for campaign or original/effective decisions.
- Any P1-P4 product selection inferred from an open support lane.

## G2 Re-entry Criteria

G2 may be reviewed again only when:

- the two additive owner surface decisions are recorded;
- omitted posture remains strict-compatible;
- an authority-grade write-access source exists;
- Agent Runtime returns a complete effective policy, sandbox, evaluations, and
  blocking result;
- all four runtime host-enforcement vetoes are closed or the corresponding
  capability remains explicitly denied;
- gateway configuration rejects unknown, stale, production, unscoped, and
  malformed open campaigns;
- original/effective evidence remains private and the socket schema is
  unchanged;
- configuration removal plus restart proves rollback.

## Next Allowed Work

- Allowed without expanding the campaign: G1 correction/validation and the
  bounded G0B developer-ready slice.
- Review-only allowed: exact owner/public-contract decision packet and
  hard-safety implementation packets.
- Not allowed: Phase 2 product implementation, runtime capability opening,
  Phase 3 activation, P1-P4 dispatch, external provider/MCP/credential access,
  or public socket changes.

