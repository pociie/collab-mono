# Workspace Write Authority Strict-Unavailable Disposition Decision Request

## decision status

- `decision_status`: `standing_conditional_yes_applicable`
- `selected_option`: `A — strict unavailable`
- `requested_disposition`: reject all positive source projection until
  owner-issued provenance is separately designed
- `fresh_user_choice_required`: `no`
- `standing_conditional_yes_scope`: exact two-file, non-activating
  strict-unavailable correction below
- `capability_activation`: `none`
- `development_open_activation`: `false`
- `positive_authority_source`: `not_authorized`
- `verified_read_only_projection`: `deferred`
- `g2_status`: `deferred`

Audit `75` finds option A uniquely goal-consistent and bounded. The user's
standing conditional yes can therefore honestly apply to this exact
disposition. It cannot apply to option B, option C, a positive source, a
provenance mechanism, or any scope outside the two named files.

This request records the decision boundary for coordinator disposition. It
does not itself implement the correction or authorize an implementation
worker to widen the scope.

## decision question and recorded applicability

**Approve only the exact two-file application correction that makes the
current packet-`62` slice strictly unavailable—mapping every `authorized` and
`verified_read_only` source result to frozen false/unavailable evidence with
no projected references—while preserving the fixed unavailable adapter,
one-call carrier, public compatibility, and every hard floor, and deferring
all positive provenance architecture to a separate explicit decision?**

`answer under the standing conditional yes: yes`

Why the standing condition is satisfied:

1. audit `75` proves that an untrusted reference string cannot establish its
   issuer or derivation history;
2. option A is the only alternative that satisfies packet-`62` opacity without
   adding new authority infrastructure;
3. the correction is confined to an already packet-`62`-named W1
   application source/test pair;
4. production composition is already unavailable-only;
5. no public, runtime, package, dependency, configuration, approval,
   filesystem, or final-edge expansion is required; and
6. the disposition narrows authority and preserves the active plan's strict,
   non-activating objective.

If the standing conditional yes is withdrawn or its condition is not accepted
by the coordinator, implementation must remain stopped until a fresh explicit
user `yes`. No silence or earlier unrelated approval may authorize option B or
C.

## exact authorized paths and semantics

A sole correction writer may edit exactly:

1. `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/workspace-write-access-readiness.ts`
2. `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/workspace-write-access-readiness.test.ts`

### Source semantics

The production source must:

- retain the existing descriptor-safe resolution-input snapshot;
- retain the exact frozen unavailable result:

  ```ts
  {
    hasWriteAccess: false,
    workspacePath: candidateRoot,
    source: 'unavailable',
    evidenceRefs: [],
  }
  ```

- call `WorkspaceWriteAuthoritySource.prepare` at most once for a structurally
  valid input;
- call neither `bindRun` nor `consume`;
- accept no source status as a positive or reference-bearing projection;
- map `authorized` to the fixed unavailable result;
- map `verified_read_only` to the fixed unavailable result;
- map `unavailable`, unknown, malformed, mutable, accessor-backed,
  inherited, proxy-trapped, thrown, mismatched, stale, expired, revoked,
  cancelled, consumed, or otherwise unsupported material to the fixed
  unavailable result;
- project no source-provided `rootVerificationRef`, `authorizationRef`,
  `requestRunBindingRef`, or `evidenceRefs`;
- retain the candidate workspace path only as non-authoritative routing
  context; and
- remove obsolete string-opacity classification code rather than adding
  another pattern, vocabulary list, encoding detector, digest detector, or
  heuristic.

The writer may refactor private helpers in the source file only as needed to
remove now-unreachable positive admission logic and keep typecheck/lint clean.
No exported application port or domain type changes.

### Test semantics

The paired test must:

- replace the synthetic positive-authorized expectation with exact
  false/unavailable output;
- replace the verified-read-only projection expectation with exact
  false/unavailable output;
- prove that otherwise structurally valid `authorized` and
  `verified_read_only` fixtures cannot project any reference;
- include the report-`74` canonical-shape hash, reversible encoding, and
  concatenation reproductions as negative rows or prove the stronger
  status-level rejection that makes their string contents irrelevant;
- preserve freeze, candidate-path context, exactly-one-`prepare`, and zero
  `bindRun`/`consume` assertions;
- preserve omitted/throw/hostile/negative-state fail-closed coverage; and
- add no fake registry, key, MAC, issuer, verifier, filesystem, approval,
  write, process, provider, network, MCP, tool, hook, socket, or credential
  collaborator.

## protected scope

The correction may not edit:

- the domain authority contract or `domain/prompt-run/index.ts`;
- the authority source port or access-resolver port;
- the unavailable adapter or its test;
- `composition/workspace.providers.ts`,
  `composition/prompt-run-submission.providers.ts`, or composition tests;
- opening, submission, runtime-material, routing-material,
  structured-routing, or routing-context carrier sources/tests;
- approval registry/lifecycle/workflow, root resolver, canonical filesystem,
  write applier, run binding, consumption, or final write-edge code;
- Conversation, Agent Runtime, A4, provider, MCP, tool, hook, grant,
  credential, external action, or distributed A2A code;
- socket, CLI, request, event, reply, trace, status, prompt, or public DTO
  shapes;
- package indexes/exports/subpaths, dependencies, manifests, lockfiles, root
  configuration, TypeScript/Turbo/CI configuration, governance, or the module
  boundary map;
- the active plan, packets `62`/`64`, or prior reports; or
- any capability, `development_open`, relaxation allowlist, Track B, or
  P1-P4 selection.

The existing positive discriminants may remain in domain vocabulary and the
application result type, but they must be unreachable from the current
projection. Removing or redesigning those public/internal contract shapes is
not authorized by this disposition.

## architecture boundary

- Domain continues to own the inactive lifecycle vocabulary.
- Application owns the strict projection from an outbound source result to
  routing evidence.
- The outbound adapter remains a fixed unavailable mechanism with zero
  collaborators.
- Composition remains the only binding owner and continues to bind that
  unavailable adapter.
- Routing carriers continue to pass one frozen false result without
  recomputation.

No Gateway string parser may become a substitute issuer or verifier. Any
future registry, MAC, authenticated capability, issuer, verifier, key, or
positive source is option B and requires a new explicit user decision over its
actual architecture.

## validation

The sole correction writer must run focused checks first:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway exec vitest run -- \
  domain/prompt-run/workspace-edit/workspace-write-authority.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/workspace-write-access-readiness.test.ts \
  adapters/outbound/workspace-write-authority/unavailable-workspace-write-authority-source.service.test.ts \
  composition/prompt-run.providers.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.test.ts

npm --prefix apps/components/generic-sub-domain/chat-gateway exec vitest run -- \
  composition/prompt-run.providers.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.test.ts \
  application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflow.test.ts \
  application/use-cases/chat-prompt/prompt-run/route/prompt-run-route-collaboration-readiness.test.ts \
  application/use-cases/chat-prompt/prompt-run/runtime/prompt-run-runtime-material-readiness.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-routing-material-readiness.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-structured-route-readiness.test.ts \
  application/use-cases/chat-prompt/routing/structured/structured-prompt-routing.test.ts \
  domain/prompt-run/context/prompt-run-routing-context.test.ts
```

Required focused results:

- every source result, including structurally valid `authorized` and
  `verified_read_only`, projects false/unavailable with an empty frozen
  reference array;
- the report-`71` and report-`74` inputs cannot affect the result;
- the default unavailable adapter and production composition remain exact;
- deterministic and structured routing retain explicit false and one-object
  carrier behavior; and
- no private reference reaches model, Conversation, trace, socket, CLI,
  reply, or status material.

Then run:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
npm --prefix apps/components/generic-sub-domain/chat-gateway run lint
npm --prefix apps/components/core-domain/conversation run test
npm --prefix apps/components/core-domain/conversation run typecheck
npm --prefix apps/components/core-domain/agent-runtime run test
npm --prefix apps/components/core-domain/agent-runtime run typecheck
npm run typecheck
npm run fitness
node governance/hexagonal-architecture/chat-gateway-port-boundary-fitness.mjs
node governance/hexagonal-architecture/component-layer-dependency-fitness.mjs --strict
node governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs --strict
node governance/hexagonal-architecture/composition-boundary-fitness.mjs --strict
npx prettier --check \
  apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/workspace-write-access-readiness.ts \
  apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/workspace-write-access-readiness.test.ts
git diff --check
```

A fresh independent validator, different from the correction writer and prior
opaque-reference validators, must repeat:

1. structurally valid positive and read-only source fixtures;
2. report `71`'s three inputs;
3. report `74`'s seven canonical-shape inputs;
4. arbitrary `wra_`-shaped and non-shaped controls;
5. exact fixed output, freezing, source-call count, and zero later-phase calls;
6. focused carrier and public non-leak tests;
7. full package/cross-owner/typecheck/build/lint/fitness commands; and
8. exact two-file scope, export, dependency, configuration, and diff checks.

Passing an ever-larger string blacklist is not acceptance. Acceptance requires
the status-level invariant that the current resolver projects no positive or
reference-bearing source result at all.

## stop conditions

Stop and request a fresh user choice if:

- a third product/test file is required;
- any source result can produce `hasWriteAccess: true`;
- any source-provided reference can be projected;
- `verified_read_only` remains reference-bearing;
- a reference pattern, allowlist, checksum, digest, encoding rule, entropy
  estimate, registry, cache, key, MAC, signature, issuer, or verifier is added
  or trusted;
- the correction changes a port/domain contract, unavailable adapter,
  composition, carrier, public/package surface, dependency, configuration,
  governance rule, approval/root/write/final-edge behavior, or hard floor;
- one source call becomes more than one, or `bindRun`/`consume` is called;
- a capability, positive source, A4 path, or activation is proposed; or
- any required focused/full/independent validation remains nonzero for a
  correction-caused reason.

Option B always triggers this stop. Option C is not an allowed fallback.

## rollback

Rollback is a bounded revert of only the two authorized source/test edits.
Rollback restores the current report-`74` checkpoint, including its known
positive string-only opacity defect, so packet-`62` V1 must immediately return
to **STOP** and must not fan in after rollback.

Rollback may not:

- restore path-presence authority;
- change the unavailable adapter or its composition binding;
- remove deterministic/structured false carriers;
- weaken approval, execution-target, or write-time containment; or
- substitute option C.

Operational safe state before, during, and after rollback remains the fixed
unavailable production composition.

## consequences

Applying the standing conditional yes:

- authorizes only the exact two-file strict-unavailable correction and its
  independent validation;
- resolves the repeated string-classifier category error without claiming
  positive provenance;
- preserves public and package compatibility;
- keeps all production-positive variants unreachable;
- keeps G2 deferred; and
- leaves option B for a later explicit, architecture-complete decision.

Rejecting or withdrawing the standing conditional yes:

- authorizes no edit;
- retains report `74`'s **RETURN**;
- keeps packet-`62` V1 and fan-in stopped; and
- still does not permit option B or C.

## requested coordinator record

Record:

`standing conditional yes applies to option A's exact two-file
strict-unavailable disposition; no fresh user choice is required`

Bind any implementation dispatch to the final SHA-256 of audit `75` and this
decision request. Do not infer authority for option B or C from that record.
