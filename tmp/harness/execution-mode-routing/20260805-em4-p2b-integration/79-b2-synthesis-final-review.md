# EM4 P2-B2 synthesis final independent review

## Decision

`PASS-B2-SYNTHESIS`

The remediated synthesis closes all five findings from
`76-b2-synthesis-independent-review.md`. It consistently incorporates the reservation
design in input 70, the successor-transfer design in input 72, and the independent
security/acceptance constraints in input 74. The README and active plan now describe the
same dormant-to-atomic activation sequence and contain the required B2 stop conditions.

This decision authorizes the **dormant B2-A implementation/review slice only**. It does not
activate a production reservation consumer, transition authorizer, or consume path, and it
is not cumulative `PASS-CONTINUATION-TRANSFER`.

No product source was changed by this review.

## Inputs reviewed

- clean implementation base `a335a96`;
- `70-b2-reservation-seam-analysis.md`;
- `72-b2-successor-transfer-analysis.md`;
- `74-b2-independent-preflight-audit.md`;
- first synthesis review `76-b2-synthesis-independent-review.md`;
- remediated `75-b2-preflight-synthesis.md`;
- `docs/plan/harness-execution-mode-routing/README.md`;
- the EM4 binding-and-lifetime addendum and stop conditions in the active plan.

## R76 remediation results

| Finding                                             | Result | Evidence in the remediated synthesis                                                                                                                                                                                                       |
| --------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| R76-01 unsafe reserve-before-suppression activation | PASS   | B2-A may add/test the owner and injected seam but may not wire a production reserve consumer. B2-B wires reservation and exact candidate suppression atomically, with no deployable active-reserve/absent-suppression graph.               |
| R76-02 command-only reconnect gap                   | PASS   | The selected private input is `{ command, connectionId }`. The id is current server-observed evidence and is compared with the principal copied at candidate creation; team/user/task/handle/revision/expiry remain owner-held.            |
| R76-03 fresh derivation ordered too late            | PASS   | The critical sequence is ready carrier -> opening -> fresh derivation -> route collaboration/preparation -> persisted successor. Fresh facts precede successor creation/persistence and authorization.                                     |
| R76-04 wrong attempt-epoch owner                    | PASS   | The registry is explicitly authoritative for state, revision transitions, reservation, atomic consume, and epoch advance. The lifetime owner owns only local mapping/ledger and the wrapped capability and adds no parallel epoch counter. |
| R76-05 slice/final gate collision                   | PASS   | Slice gates are now `PASS-DORMANT-RESERVATION-SEAM`, `PASS-RESERVED-SUCCESSOR-AUTHORITY`, and `PASS-IMMEDIATE-CONSUME`; cumulative independent acceptance alone uses `PASS-CONTINUATION-TRANSFER`.                                         |

## Seam and correlation decision

The selected seam remains the accepted narrow point:

```text
complete conclusion/command
  -> exact old session/orchestrator/sub-agent validation
  -> dormant/private reserve seam
  -> unchanged settlement traces and run patches
  -> old terminal preserves a successful reservation
  -> unchanged reply/publication/continuation
```

It is correctly outside the generic settlement projection and before every old-run
terminal patch. B2-A does not change the settlement result, command, public schema, or
composition graph. Tests may inject the collaborator explicitly to prove the seam without
making it production reachable.

The current `connectionId` is neither a successful policy fact nor authority. It is
server-observed correlation checked against the immutable copied principal. Caller-supplied
task/team/user/handle/revision/lease material remains forbidden. Reconnect, copied command,
field-only reconstruction, mismatch, and replay fail closed for reuse.

## Slice dependency and activation audit

The implementation DAG is now safe and unambiguous:

```text
B2-A dormant owner + dormant seam
  -> independent PASS-DORMANT-RESERVATION-SEAM
  -> B2-B exact carrier + candidate suppression + cancellation owner
  -> atomic composition activation of reserve and suppression
  -> independent PASS-RESERVED-SUCCESSOR-AUTHORITY
  -> B2-C authorizer composition + immediate consume + attempt transfer
  -> independent PASS-IMMEDIATE-CONSUME
  -> cumulative full matrix and independent PASS-CONTINUATION-TRANSFER
```

B2-A cannot produce the former old-reservation/new-ordinary-binding overlap because its
production reserve consumer remains absent. B2-B makes the reserve seam reachable only in
the same composition graph that recognizes the exact ready request and suppresses ordinary
candidate creation. A successfully reserved successor may transfer or continue unbound,
but it cannot create a competing shadow binding.

The transition authorizer and consume remain absent through B2-A and B2-B. They may be
composed only in B2-C after the B2-B independent decision. The authorize result is followed
by consume synchronously with no await, publication, trace, event, or other throwable
collaborator.

## Lifetime, ledger, expiry, and epoch audit

The synthesis preserves one authoritative split:

- registry: binding state, reservation, revision transition, atomic consume, and
  attempt-epoch advance;
- lifetime owner: local handle/revision/expiry mapping, creation-order allocation entry,
  exact command/request carrier association, and wrapped attempt capability custody.

Reserve success updates the same local record with the returned revision and exact
reservation expiry. Consume success moves that same object and existing allocation entry
from old orchestrator id to successor id, replaces expiry with successor expiry, and takes
the returned new-epoch capability. Neither edge deletes/reinserts the allocation or creates
a second record. Capacity eviction must invalidate the exact carrier/mapping while
preserving registry candidate-creation order.

The active stop conditions now reject candidate expiry reuse after reservation/consume,
parallel local epoch state, two live records/epochs, stale carrier survival after eviction,
and failure to move the same local ledger ownership.

## Cancellation, failure, and parity audit

The cancellation authority remains a bounded process-local owner. It binds prepared
generation, complete correlation, exact old orchestrator, required sub-agent, and persisted
successor, and performs exact pre/post run identity and cancellation checks around Runtime
evaluation. Callers cannot author `cancellationChecked` or the successor run fact.

All private failures remain fail-closed for binding reuse and contained for effective
execution. In particular:

- reservation failure does not change settlement or continuation;
- carrier/fresh/cancellation/Runtime/consume failure continues the successor unbound;
- post-consume registration failure cancels only the successor epoch and cannot revive the
  predecessor;
- transient cleanup rejection preserves a bounded terminal-retry owner;
- no private material may enter requests, commands, runs, events, traces, replies, read
  models, inspection, errors, logs, fixtures, or React values.

## Scope and stop-condition audit

The active plan now explicitly stops on all material findings from input 74 and review 76:

- production reserve before candidate suppression;
- ordinary candidate creation for a reserved successor or two live records/epochs;
- incorrect local revision/expiry/mapping/allocation updates;
- carrier survival or allocation-order drift on capacity eviction;
- reconnect/copy/replay/mismatch/stale-proof authority recovery or rightful-proof burn;
- reserve-time/stale/post-consume Runtime evaluation or an authorization-consume gap;
- a parallel local attempt epoch;
- changes to run registry/store, central terminal, cancellation workflow, package/root
  configuration, boundary maps, or governance allowlists;
- private material in errors/logs, public carriers, or neighboring modules.

The broader exclusions remain unchanged: no Agent Runtime or Conversation source, Gateway
domain/public contract, Socket/CLI/RSC/React, publisher/read-model/inspection/fixture,
effective route/provider/model/tool/MCP/workspace-policy behavior, serializable carrier,
second Runtime session, timer, or event bus.

## Final handoff

After this decision the next authorized work is B2-A only:

- implement canonical correlation retention and the bounded one-shot reservation owner;
- add the post-command/pre-settlement private seam;
- prove it with explicit test injection;
- keep every production reserve provider/consumer dormant;
- obtain independent `PASS-DORMANT-RESERVATION-SEAM` before beginning B2-B.

README status may now advance from synthesis-remediation review to B2-A dormant
implementation. No production activation status should advance until the later atomic B2-B
gate.
