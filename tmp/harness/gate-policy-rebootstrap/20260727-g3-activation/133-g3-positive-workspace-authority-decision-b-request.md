# G3 Positive Workspace Authority Decision B Request

## Decision requested

Choose exactly one:

- `yes`: approve the bounded test-only positive workspace-authority provenance
  contract in this packet, subject to every prerequisite and STOP condition.
- `no`: keep production and test composition strict-unavailable and keep G3
  `not_started`.

This is a security-authority decision. The standing structural `yes` used for
Decision A does **not** apply. A user must explicitly approve this packet after
an independent review passes.

A `yes` approves only this Decision B contract. It does not authorize a source
writer, live activation, production-positive authority, Agent Runtime
relaxation, a public ingress, G3/G3.5 PASS, Track B, or P1-P4. Decision A and
Decision B records plus a combined implementation-readiness fan-in are required
before any implementation task may start.

## Binding evidence

| Material                         | Result                 | SHA-256                                                            |
| -------------------------------- | ---------------------- | ------------------------------------------------------------------ |
| Active implementation plan       | G2 passed; G3 separate | `46f7ae2d508c79e52e2775a057a00123adfd3e4e3a03cbcc64eed6d3a727e279` |
| G3 readiness audit `125`         | PASS-STOP              | `cc7e6212a2b9549473a7ab2ff33cf6f1963e1eaa57a94d2eac8fda69bba4cda0` |
| Decision A final packet `126`    | selected               | `0ef80c4e79b4d6c5f4c31294acada0d46af2daad5762afb393011a2d6fcaebfc` |
| Decision A final review `131`    | PASS                   | `9e5988afff74081ca7d0d0c6c9c6f5f1075eb7afd396b51874bb2aa262a2f287` |
| Decision A record `132`          | yes, semantics only    | `8bf0dfc05ca1bae98872c63f51b6d0c9f09e2229ea116c7063fd1092912c40f7` |
| Decision B readiness audit `130` | PASS-STOP              | `622178b496c272ec10f3f0d916553834fb4aad20d21e5d40699f27970415e2ad` |
| First Decision B packet bytes    | RETURN history         | `07261a1e9257f3d923ec933ac143c814b3a42c755d0d47b4bfbd2fea9aeb4953` |
| Security review `134`            | RETURN                 | `61330c9c699f2f19e6c94d849db43035c86d43f0cafafeb8811d6f94552ed41c` |
| Boundary review `135`            | RETURN                 | `35264c77c2b237624257e260269d48c47b63ab912b7f924f55a5b211d3748795` |

The current production composition is authoritative: it binds only
`UnavailableWorkspaceWriteAuthoritySourceService`, the resolver discards every
source result, and all reachable evidence is deeply frozen
`hasWriteAccess=false/source=unavailable`. This packet does not retroactively
change the G2 strict-only records.

## Selected scope

Decision B selects one evidence-only authority mechanism:

```text
decisionId = g3-track-a-workspace-authority-decision-b-v1
policyVersion = workspace-write-authority-v1
environment = test
campaignId = g3-track-a-development-open-evidence-v1
requestRefId = g3-track-a-activation-request-v1
principal.teamId = g3-track-a-team-v1
principal.userId = g3-track-a-user-v1
operation = workspace_edit_plan
allowedRelativeTarget = g3-authority-proof.txt
allowedContent = "g3 bounded authority proof\n"
maximumAuthorityTtlMs = 1_800_000
maximumUses = 1
productionPositiveAuthority = false
```

The exact canonical root is the real path of one fresh `mkdtemp` directory
created by the evidence runner. It is not known in advance, is admitted once by
the explicit in-process issuance boundary below, and must also equal the Decision A
campaign's sole canonical allowed root.

The future Decision B record is the explicit user settlement for only this
test mutation pattern. Its final SHA-256 becomes the exact
`settledApprovalRef`; Decision A record `132`, a prompt phrase, a campaign, or a
synthetic approval cannot substitute for it. Any other plan target or content
requires a new decision.

## Owners and validity

| Responsibility                  | Exact owner                                                                                               |
| ------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Project/decision owner          | `g3_track_a_project_owner`                                                                                |
| Module and implementation owner | Chat Gateway                                                                                              |
| Issuer/verifier/lifecycle store | one test-only in-memory Chat Gateway adapter instance                                                     |
| Canonical-root/target verifier  | the same adapter using selected-platform descriptor inspection and clock ports                            |
| Private carrier registry        | Chat Gateway application port plus one process-private `WeakMap` adapter                                  |
| Settlement verifier             | the same issuer/verifier, bound to the final Decision B record hash                                       |
| Run-binding coordinator         | Chat Gateway prompt-run application workflow after the real orchestrator run exists                       |
| Final-edge consumer             | Chat Gateway workspace-write authority final-edge application service immediately before the proof writer |
| Filesystem mutation owner       | one test-only fd-bound proof writer; the existing production local applier remains unchanged              |
| Independent reviewer            | a reviewer that authored neither this packet nor future source                                            |

The decision expires at the earlier of:

1. completion or abandonment of the one G3 evidence campaign;
2. any byte change to the selected packet/review/record;
3. any relevant authority contract or owner-boundary change; or
4. `2026-08-12T23:59:59+09:00`.

No team membership, path existence, host writability, campaign posture,
`NODE_ENV`, `CHAT_GATEWAY_TEST_RUNTIME`, Runtime sandbox/tool policy, A4 route
session, test flag, prompt text, or source-returned string is authority.

## Explicit in-process issuance boundary

There is no caller-authored bootstrap file, environment grant, nonce, public
ingress, or child-process authority input. The Decision B evidence row runs one
real loopback Socket.IO Gateway application in the evidence runner's own Node
process through an internal composition factory. The ordinary CLI/default
child row remains strict-unavailable.

The selected trust root is the exact reviewed evidence-runner source plus the
exact reviewed internal evidence-application factory and issuer bytes. Their
final source/build hashes and the final Decision B record hash must be embedded
as immutable module constants and bound by the later combined readiness and
implementation reviews. They are not learned from request, environment,
campaign, file, Socket, CLI, model, or other caller material.

The internal factory is not a package export. It creates one nominal
process-private issuance capability and records that object in a module-private
`WeakSet`. Only the exact capability object can invoke issuance. A copy,
reconstruction, proxy, serialization, caller-supplied hash, or object from
another application instance fails. This is the explicit owner action selected
by the future user-approved Decision B record; the record hash is an integrity
binding, while capability identity and the reviewed in-process factory are the
issuer provenance.

The evidence runner must perform this exact ordered setup:

1. assert `process.platform === 'darwin'`, resolve the effective UID, and fail
   before listener creation if `O_NOFOLLOW`, `O_DIRECTORY`, descriptor `stat`,
   or required file-handle operations are unavailable;
2. create exactly one `mkdtemp` root under the OS temporary directory, change
   it to mode `0700`, resolve its real path, open it with
   `O_RDONLY | O_DIRECTORY | O_NOFOLLOW`, and record descriptor
   `{dev, ino, uid, mode}`;
3. create exactly one empty regular target `g3-authority-proof.txt` with
   `O_CREAT | O_EXCL | O_WRONLY | O_NOFOLLOW`, mode `0600`, close it, reopen it
   read-only/no-follow, and record descriptor
   `{dev, ino, uid, mode, size=0, nlink=1}`;
4. require the root to contain exactly that one empty target and no symlink,
   socket, device, FIFO, bootstrap, descriptor pin, or other entry;
5. let the internal factory generate 32 bytes with
   `node:crypto.randomBytes`, create the private issuer/verifier and capability,
   and issue exactly one record using the module-embedded Decision B record
   hash plus the observed root/target identities and fixed
   request/principal/target/content policy;
6. create the real evidence Gateway application with the positive resolver
   override supplied directly by that factory, then bind its real Socket.IO
   listener to loopback; and
7. retain the opened root handle until the proof row reaches terminal cleanup.

Harness-owned filesystem effects are explicitly separate from the one
application write:

- setup: create/chmod/open the ephemeral root and create the one empty target;
- application proof: write the exact approved UTF-8 content once through the
  verified target handle after authority consumption; and
- cleanup: close descriptors, unlink the target, and remove the root.

No bootstrap file or private authority environment variable exists. The
existing production `AppModule`, `main.ts`, and `WORKSPACE_PROVIDERS`
production/default binding remain unchanged. The evidence application factory
builds a separate internal Nest module from the existing provider inventory and
one explicit resolver override; it is reachable only by direct internal import
from the reviewed evidence runner. `NODE_ENV`, `CHAT_GATEWAY_TEST_RUNTIME`, the
Decision A campaign, and path existence are necessary test context but cannot
create the capability or issuer.

## Private provenance and carrier contract

The issuer creates random opaque references and stores the full authority only
inside one process-private registry. Reference syntax is never proof. Every
phase validates registry membership and exact object identity.

The positive **application-private routing projection** remains exactly:

```ts
Object.freeze({
  hasWriteAccess: true,
  workspacePath: canonicalRoot,
  source: 'authorized_workspace_edit_boundary',
  evidenceRefs: Object.freeze([]),
});
```

No private reference is placed in `evidenceRefs`. The resolver registers that
exact frozen evidence object as a `WeakMap` key for the private authority
session. Deterministic and structured routing receive the same evidence object.
A clone, spread, serialization, reconstruction, foreign instance, or restart
has no registry identity and fails closed.

`workspacePath` is the existing nonsecret routing context and may continue to
reach Conversation and the structured-routing/model context exactly as it does
today. It is not authority by itself. “Private authority material” means issuer
identity, root/target descriptor identity, record/ref/revision/lifecycle data,
settlement and consumption state, or nominal capability. None of that material
may reach a prompt, model, route contract, Socket, CLI, reply, status, trace, or
public error. The canonical path string may appear only on already existing
path fields; no new path or authority field is added.

The private session contains, but never publicly projects:

- issuer/capability instance identity and the module-embedded decision record
  ref;
- principal, operation, canonical root, root revision, and allowed plan target
  plus content digest;
- request, campaign, authorization, request/run binding, settlement, and
  consumption refs;
- authoritative timestamps and monotonic authority, root, revocation,
  cancellation, settlement, and consumption revisions; and
- current lifecycle state.

## Exact state machine

```text
issued
  -> prepared
  -> run_bound
  -> settlement_verified
  -> consumed
  -> closed

from issued|prepared|run_bound|settlement_verified:
  -> revoked | cancelled | expired | closed
```

Rules:

- `issuedAt <= observedAt < expiresAt` at prepare, bind, settlement, consume,
  and final-edge entry. Equality at `expiresAt` is expired.
- Prepare succeeds once for the exact request/principal/operation/canonical
  root and returns the exact frozen positive evidence object. An identical
  duplicate lookup may return that same object; it may not create a second
  record.
- Run binding occurs once after the real orchestrator run exists and binds that
  run ID. A different or second binding fails.
- Settlement verification accepts only the final Decision B record hash and
  the exact request/principal/root/run plus allowed target/content policy. It
  creates one owner-private settlement revision. Structural or copied strings
  are not proof without registry state.
- Cancellation of the request, orchestrator run, subagent run, or evidence
  process atomically moves all nonterminal records to `cancelled` or `closed`.
- Revocation and cancellation revisions increase monotonically. Terminal state
  never reopens.
- Consume is one atomic compare-and-transition after descriptor verification
  and immediately before the first content byte is written through the retained
  target handle. Concurrent/replayed calls yield at most one `consumed`.
- A write failure after consumption does not reopen authority. A retry needs a
  new user decision, record, in-process issuance, and authority.
- Closing the test composition or restarting removes the WeakMap and source
  registry, invalidating every carrier.

## Exact final-edge checks

The proof target is created empty during harness setup and its identity is bound
at issuance. The application proof does not call the existing
`LocalWorkspaceEditApplierService`, does not create a directory, and does not
perform a pathname-based `writeFile`. Immediately before the proof writer's
first content byte, the Chat Gateway final-edge service must perform this exact
ordered sequence:

1. exact evidence object identity and issuer instance;
2. lifecycle `settlement_verified` and unused state;
3. current time, authority/root/revocation/cancellation/settlement revisions;
4. principal, request, orchestrator run, subagent run, operation, campaign, and
   Decision B settlement binding;
5. `fstat` on the retained root handle equals the issued
   `{dev, ino, uid, mode=0700}` and the root still contains exactly the one
   allowed target;
6. open the existing target relative to the verified root with
   `O_WRONLY | O_NOFOLLOW` and without `O_CREAT` or `O_TRUNC`, then `fstat` the
   opened target and require the issued `{dev, ino, uid, mode=0600, size=0,
nlink=1}`;
7. the one allowed relative target and exact UTF-8 content digest, with no
   absolute, empty, dot, traversal, protected, alternate, or extra plan entry;
8. `mcpDescriptorApprovalPins` is absent or empty, and no descriptor-cache,
   provider, tool, MCP, grant, network, or external mutation is scheduled by
   this proof; and
9. the existing lexical containment/protected-path floor remains independently
   true, although it is not used as descriptor identity proof.

Only after all pre-consume checks pass may one atomic consume winner be selected.
That winner writes the exact approved bytes through the **same opened target
handle**, calls `sync`, and verifies by the same handle that the final size and
content digest are exact. It then closes the handle and terminally closes the
authority. Root-handle identity and directory contents are checked again before
harness cleanup. A post-consume write or verification failure leaves the record
consumed/closed and cannot be retried.

A rejection before consume produces zero proof-writer invocation, zero content
bytes, zero local-applier call, zero descriptor-cache write, and zero new
downstream host/tool/provider/external call caused after the denial. A rejection
after consume produces no second write and no new downstream call, but cannot
erase work that happened earlier in routing or approval. Bootstrap/setup
rejection occurs before listener creation and therefore has zero Gateway owner,
provider, model, or external calls. The separate Decision A Runtime-veto row
retains its stronger zero-host-call guarantee; it is not generalized to this
late Decision B edge.

Harness setup creates the empty target and harness cleanup removes it and its
root. The exact one-file content write through the retained descriptor is the
only **application** filesystem mutation authorized by Decision B.

## Stable private reason codes

The following value-free codes are the complete new Decision B vocabulary:

```text
workspace_write_authority_issuer_mismatch
workspace_write_authority_subject_mismatch
workspace_write_authority_settlement_mismatch
workspace_write_authority_target_mismatch
workspace_write_authority_content_mismatch
workspace_write_authority_carrier_mismatch
workspace_write_authority_platform_unsupported
workspace_write_authority_descriptor_mismatch
workspace_write_authority_final_edge_mismatch
```

Existing workspace-authority reason codes retain their meanings. Exceptions,
logs, private recorder rows, test reports, and public output may contain only a
stable code, never rejected material.

## Exact implementation allowlist after combined readiness

This is the exhaustive future writer boundary. `existing` means the named file
may be modified; `new` means that exact path may be created. One Chat Gateway
implementation owner edits all source rows serially. Test/evidence owners may
work in parallel only on non-overlapping files. Combined readiness may remove a
row or confirm ownership, but it may not add, rename, or substitute a path. A
newly discovered required path is a STOP and requires a replacement Decision B
packet and fresh reviews.

### Authority language, ports, readiness, and adapters

| Status     | Exact path                                                                                                                                                           | Single owner and purpose                                                         |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/workspace-edit/workspace-write-authority.ts`                                                      | domain owner; exact state, binding, revision, and reason vocabulary              |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/workspace-edit/workspace-write-authority.test.ts`                                                 | domain test owner; hostile/state/TTL/single-use rows                             |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/workspace/workspace-write-authority-source.ts`                                           | application port owner; prepare/bind/settle/consume boundary                     |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/workspace/workspace-write-access-resolver.ts`                                            | application port owner; frozen boolean/path projection only                      |
| `new`      | `apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/workspace/workspace-write-authority-session-registry.ts`                                 | application port owner; identity-keyed private carrier and lifecycle             |
| `new`      | `apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/workspace/workspace-write-authority-final-edge.ts`                                       | application port owner; accepted-approval final-edge command/result              |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/workspace-write-access-readiness.ts`                         | application owner; admit only exact authorized source result                     |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/workspace-write-access-readiness.test.ts`                    | readiness test owner; positive and strict fail-closed rows                       |
| `new`      | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/workspace-edit/workspace-write-authority-final-edge.ts`                           | application owner; ordered recheck, settlement, atomic consume, writer call      |
| `new`      | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/workspace-edit/workspace-write-authority-final-edge.test.ts`                      | final-edge test owner; mismatch/concurrency/no-downstream rows                   |
| `new`      | `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/workspace-write-authority/in-memory-g3-workspace-write-authority.service.ts`                      | adapter owner; test-only issuer/verifier, WeakMap/WeakSet registry, clock/crypto |
| `new`      | `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/workspace-write-authority/in-memory-g3-workspace-write-authority.service.test.ts`                 | adapter test owner; provenance, replay, restart, lifecycle rows                  |
| `new`      | `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/workspace-write-authority/unavailable-workspace-write-authority-session-registry.service.ts`      | adapter owner; production/default fail-closed lifecycle port                     |
| `new`      | `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/workspace-write-authority/unavailable-workspace-write-authority-session-registry.service.test.ts` | adapter test owner; frozen unavailable/no-call rows                              |
| `new`      | `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/workspace-edit/g3-fd-bound-workspace-authority-proof-writer.service.ts`                           | adapter owner; test-only retained-handle write and verification                  |
| `new`      | `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/workspace-edit/g3-fd-bound-workspace-authority-proof-writer.service.test.ts`                      | adapter test owner; descriptor/inode/symlink/race/write-failure rows             |

### Private carrier, real run/subagent binding, and approval settlement

| Status     | Exact path                                                                                                                                                   | Single owner and purpose                                      |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-collaboration-readiness.ts`             | carrier owner; retain the exact evidence object after routing |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-collaboration-readiness.test.ts`        | carrier identity and non-leak tests                           |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-execution-preparation.ts`               | run-binding owner after real orchestrator creation            |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-execution-preparation-collaborators.ts` | run-binding port wiring owner                                 |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-execution-preparation.test.ts`          | exact once/mismatch run-binding tests                         |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-execution-readiness-context.ts`         | private handoff owner                                         |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-execution-readiness-context.test.ts`    | handoff identity test owner                                   |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-execution-readiness.ts`                 | internal handoff construction owner                           |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-execution-readiness.test.ts`            | internal handoff construction tests                           |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-execution-handoff-types.ts`             | private carrier type owner                                    |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-execution-base-handoff.ts`              | shared internal branch carrier owner                          |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-execution-base-handoff.test.ts`         | branch non-leak/identity tests                                |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-execution-handoff.ts`                   | workspace-edit-only handoff owner                             |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-execution-handoff.test.ts`              | route-branch carrier tests                                    |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-answering-collaborators.ts`             | private registry dependency handoff owner                     |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/prepared/prompt-run-prepared-route-execution-collaborators.ts` | private registry composition handoff owner                    |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/submission/prompt-run-execution-collaboration.ts`              | private registry composition handoff owner                    |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/workspace-edit/workspace-edit-approval-readiness.ts`                      | workspace-edit carrier entry owner                            |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/workspace-edit/workspace-edit-approval-readiness.test.ts`                 | workspace-edit carrier tests                                  |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/workspace-edit/workspace-edit-approval-readiness-collaborators.ts`        | private registry collaborator owner                           |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/workspace-edit/workspace-edit-approval-context.ts`                        | evidence-to-review identity owner                             |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/workspace-edit/workspace-edit-approval-context.test.ts`                   | context identity/non-projection tests                         |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/workspace-edit/workspace-edit-approval-review.ts`                         | subagent/plan binding owner                                   |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/workspace-edit/workspace-edit-approval-review.test.ts`                    | subagent/plan mismatch tests                                  |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/workspace-edit/workspace-edit-approval-review-collaboration-types.ts`     | owner-private waiting collaborator types                      |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/workspace-edit/workspace-edit-approval-review-context.ts`                 | owner-private collaborator context                            |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/workspace-edit/workspace-edit-approval-review-collaborator-set.ts`        | private registry injection into waiting response              |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/workspace-edit/workspace-edit-approval-waiting-response-collaborators.ts` | pending-object/session binding collaborator                   |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/workspace-edit/workspace-edit-approval-waiting-response.ts`               | exact pending-object/approval binding owner                   |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/workspace-edit/workspace-edit-approval-waiting-response.test.ts`          | public request non-leak and binding tests                     |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/approvals/resolution/workspace-approval-resolution-workflow.service.ts`               | accepted resolution identity handoff owner                    |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/approvals/resolution/workspace-approval-resolution-workflow.service.test.ts`          | accepted/rejected settlement handoff tests                    |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/approvals/workflow/workspace-approval-workflow.service.ts`                            | settlement/final-edge owner before pins or write              |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/approvals/workflow/workspace-approval-workflow.service.test.ts`                       | accepted/pin-free/final-edge/no-write tests                   |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/run/run-cancellation-workflow.service.ts`                                 | run/subagent cancellation-to-authority owner                  |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/run/run-cancellation-workflow.service.test.ts`                            | cancellation revision/no-write tests                          |

### Composition and evidence

| Status     | Exact path                                                                                                              | Single owner and purpose                                             |
| ---------- | ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/composition/chat-gateway.tokens.ts`                                    | private composition tokens only                                      |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/composition/prompt-run-submission.providers.ts`                        | inject one private session registry into run flow                    |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/composition/prompt-run-workflow.providers.ts`                          | inject the same registry into cancellation                           |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/composition/workspace-approval-workflow.providers.ts`                  | inject the same registry/final edge before approval mutation         |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/composition/prompt-run.providers.test.ts`                              | default/production provider identity and zero-positive tests         |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/composition/workspace-approval.providers.test.ts`                      | approval/final-edge production binding tests                         |
| `new`      | `apps/components/generic-sub-domain/chat-gateway/composition/g3-workspace-authority-evidence-application.ts`            | non-exported in-process Nest factory and nominal issuance capability |
| `new`      | `apps/components/generic-sub-domain/chat-gateway/composition/g3-workspace-authority-evidence-application.test.ts`       | capability/factory/source-hash and shutdown tests                    |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/composition/gate-enforcement-rollback.integration.test.ts`             | rollback and strict-unavailable integration rows                     |
| `new`      | `apps/components/generic-sub-domain/chat-gateway/composition/g3-workspace-authority-evidence.integration.test.ts`       | real loopback issue→route→run→subagent→approval→one-write proof      |
| `new`      | `apps/components/generic-sub-domain/chat-gateway/scripts/g3-workspace-authority-evidence.mjs`                           | reviewed in-process evidence runner, setup, listener, proof, cleanup |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/scripts/developer-ready-smoke.mjs`                                     | invoke the bounded evidence row and ordinary strict child row        |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/socket/chat-prompt-client-publisher.service.test.ts` | Socket non-leak regression only                                      |
| `existing` | `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/cli/prompt-run-event-envelope-parity.test.ts`         | CLI/public-envelope non-leak regression only                         |

The following integration anchors are explicitly **read-only and hash-frozen**
for this decision: `apps/components/generic-sub-domain/chat-gateway/main.ts`,
`apps/components/generic-sub-domain/chat-gateway/app.module.ts`,
`apps/components/generic-sub-domain/chat-gateway/composition/workspace.providers.ts`,
`apps/components/generic-sub-domain/chat-gateway/adapters/outbound/workspace-edit/local-workspace-edit-applier.service.ts`,
`apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/workspace-edit/workspace-edit-approval-request-types.ts`,
all public Socket/CLI DTO and event source, every Agent Runtime or Conversation
source, root workspace/dependency/configuration files, and package exports. The
combined readiness fan-in must record their pre-implementation hashes, and any
byte change is a STOP. No Track B/P1-P4 or unrelated refactor is in scope.

## Required proof matrix

Before Decision B implementation can fan in, current source must prove:

1. The non-exported in-process factory issues only through the exact nominal
   capability created by the reviewed factory/issuer bytes and bound to the
   final Decision B record, campaign, principal, request, root/target descriptor
   identity, content digest, and authoritative clock.
2. Default, production, flag-only, campaign-only, path-only, host-writable,
   synthetic-approval, and missing-source rows remain frozen unavailable.
3. Deterministic and structured routing share the same positive evidence object
   and private WeakMap session; no second source/issuer call occurs.
4. Principal, operation, request, root, campaign, run, subagent, settlement,
   target, content, revision, and issuer mismatch each fail before mutation.
5. Not-yet-valid, boundary-expired, stale, revoked, cancelled, consumed,
   foreign-instance, clone, spread, serialization, reconstruction, replay, and
   restart each fail before mutation.
6. Hostile getters, proxies, inherited/extra/mutable records, throwing source,
   unsupported platform/primitives, root replacement, target replacement,
   symlink, hard-link, descriptor/inode mismatch, oversize content, and
   value-bearing errors fail with no material leakage and zero application
   mutation.
7. The exact Decision B record produces one settlement, one run binding, one
   consumption, and at most one mutation attempt.
8. Concurrent consume allows one winner; write failure stays consumed.
9. Root and target are pre-created only by harness setup; final-edge open uses
   `O_NOFOLLOW` without create/truncate; root and target `fstat` values match the
   issued identities before consume; the exact bytes are written, synced, and
   digest-verified through the same target handle.
10. `mcpDescriptorApprovalPins` is absent/empty, descriptor-cache write count is
    zero, and final-edge pre-consume denial causes zero proof-writer/local-applier
    call, zero content bytes, and zero new downstream call after denial.
11. The existing nonsecret `workspacePath`/boolean projection reaches only its
    current Conversation and structured-routing/model consumers. Issuer,
    capability, descriptor identities, refs, revisions, lifecycle, principal,
    target/content digest, settlement, and consumption material never enter
    Socket, CLI, reply, status, trace, prompt, model, package, route contract,
    public error, recorder, or gate evidence material.
12. Closing/restarting invalidates the capability, WeakSet, WeakMap, handles,
    and registry; clean rollback and production remain exact unavailable with
    zero bind/consume/write.
13. Decision A absent or strict means positive authority alone does not relax
    Conversation; Decision B never changes route semantics.
14. Agent Runtime A1-A4 and the empty relaxation allowlist remain unchanged.
15. Setup creates only one empty target, application proof performs only one
    exact content write, cleanup closes/unlinks/removes only that target/root,
    and no residue remains.
16. Bootstrap/setup rejection before listener creation has zero Gateway owner,
    provider, model, or external calls; the separate Runtime veto still
    performs zero host calls.

An independent security reviewer and an independent public/non-leak reviewer
must both pass before the combined fan-in.

## Rollback

Rollback is exact and process-bounded:

1. stop the non-exported factory from creating any further issuance capability;
2. revoke and close every issued/prepared/bound/settled record;
3. close the in-process Gateway listener and Nest application;
4. close every retained target/root handle, zero process-private random bytes,
   and discard the WeakSet, WeakMap, and registry instance;
5. unlink the one target and remove the exact ephemeral root; and
6. start an ordinary default/CLI composition and prove the unchanged
   production/default provider returns frozen
   false/unavailable with zero bind, consume, or write.

No authority survives restart. A rollback does not restore any previous
positive adapter or string-opacity heuristic.

## STOP conditions

Return to a new decision if:

- the final Decision B record cannot serve as the exact explicit settlement
  for the one bounded test target;
- the selected `darwin` descriptor primitives or retained-handle identity checks
  are unavailable, or the proof would require pathname-based create/truncate;
- a production provider, public ingress, public field/event/export, package
  dependency, root configuration, or secret store is required;
- a test flag, campaign, path, host permission, team membership, prompt, A4
  session, Runtime policy, or string shape becomes authority;
- a copied/serialized carrier can bind or consume;
- the same issuer/verifier instance cannot own every phase;
- run binding, settlement, cancellation, atomic consumption, final-edge root
  and target descriptor checks, same-handle write, cleanup, or restart
  invalidation cannot be proven;
- private material reaches a model, trace, socket, CLI, status, reply, package,
  public error, or recorder;
- current filesystem, A1-A4, hard-safety, or production floors weaken;
- Decision A and Decision B are combined; or
- any isolated proof writes outside the exact ephemeral target.

## Decision boundary

An independent reviewer must first confirm that the final Decision B record is
a truthful explicit settlement for the exact test mutation and that the design
does not create a production or public authority ingress. After that PASS, ask
the user for an explicit `yes` or `no`.

Do not infer `yes` from structural extensibility. Do not create a Decision B
record, combined readiness report, writer task, issuance capability, source change, or
activation run before that explicit answer.
