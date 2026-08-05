# EM4 P2-B2-B run-cancellation authority preflight

## Decision

`PASS-B2B-CANCELLATION-DESIGN`

At baseline `60982ef`, Gateway already has enough private run-store and dormant proof contracts to
implement a bounded, process-local, one-shot run-cancellation authority without changing public
requests, domain records, Agent Runtime, Conversation, React, or effective routing behavior.

The selected B2-B slice may implement and independently test the authority and its capability-
reduced provider facets. It must keep `PromptRunShadowModeTransitionAuthorizer`, Runtime transition
evaluation, transition-receipt minting, binding `consume()`, and attempt transfer production-
dormant. Production issuance and claim are activated only with the B2-C authorizer/consume critical
section; B2-B must not mint an unused cancellation challenge on the live continuation path.

## Baseline facts at `60982ef`

### Authoritative run state

`RunStore` and `RunStoreService` currently own:

- exact orchestrator and sub-agent objects by run id;
- replacement through `saveOrchestratorRun()` and `saveSubAgentRun()`;
- the independent `cancelledRunIds` set;
- lifecycle-derived cancellation through `PromptRunLifecycle`.

`RunStore.isCancelled(run)` returns true when either the current run lifecycle prevents further
work or the run id has been marked cancelled. This is the correct cancellation source, but it is
not sufficient by itself: `isCancelled(undefined)` is false. The authority must first prove that
all three exact runs exist and still occupy their store entries.

The store has no revision or compare-and-swap token. Updates normally replace the object stored
under an id. Therefore an id-only or copied-value check cannot detect a same-id replacement. The
authority must bind the exact store object identities at issuance and compare those identities
again immediately before and after evaluation.

### Existing run relationships

The available records are sufficient for the required structural checks:

- old orchestrator: `id`, `requestRefId`, `subAgentRunIds`;
- required sub-agent: `id`, `orchestratorRunId`;
- persisted successor orchestrator: `id`, `requestRefId`, optional `taskRef.id`.

The accepted continuation correlation already contains original/successor request ids, optional
successor task id, claimed connection/team/user, coordination id, old orchestrator id, and required
sub-agent id. No new run id or successful boolean needs to enter a public carrier.

### Existing cancellation paths

`RunCancellationWorkflowService` marks the target run id cancelled before it applies and publishes
the run transition. A re-entrant user cancellation during Runtime evaluation is therefore visible
to the authority's post-check even if a later update or publisher call throws.

`PromptRunCancellationSessionRegistry` is not the authority for this proof. It owns active Runtime
route-session abort/close and attempt-capability disposal. The successor session is registered only
after eventual consume, so using that registry for the pre-consume three-run proof would invert the
required order.

### Dormant transition contracts

The current private port already defines:

- opaque `PromptRunShadowModeRunCancellationChallenge`;
- `PromptRunShadowModeRunCancellationClaimant.evaluate(challenge, expected, accept)`;
- fresh prepared-successor generation and complete continuation correlation;
- a hardened authorizer whose only inputs are derivation, reservation, and cancellation proofs.

No run-cancellation claimant/issuer implementation or provider exists. No production provider
constructs `PromptRunShadowModeTransitionAuthorizer`, and there is no non-test `authorize()` or
binding `consume()` call. Baseline source-negative scans for those production calls return no
matches.

## Selected owner and placement

Add one application-private singleton:

```text
application/use-cases/chat-prompt/prompt-run/lifetime/
  prompt-run-shadow-mode-run-cancellation-authority.ts
  prompt-run-shadow-mode-run-cancellation-authority.test.ts
```

`PromptRunShadowModeRunCancellationAuthority` owns only ephemeral cancellation-challenge state. It
implements the existing claimant contract and a new capability-reduced issuer contract. It does
not own run persistence, cancellation mutation, binding state, reservation revision, Runtime
session state, or attempt epoch.

The constructor receives a narrow read port rather than `RunRegistryService`:

```ts
interface PromptRunShadowModeCancellationRuns {
  getOrchestratorRun(id: string): OrchestratorRun | undefined;
  getSubAgentRun(id: string): SubAgentRun | undefined;
  isCancelled(run: OrchestratorRun | SubAgentRun | undefined): boolean;
}
```

Production composition adapts the existing singleton `RUN_STORE` to this port. Do not add a
challenge, proof, or cancellation-authority method to `RunRegistryService`; that would expose the
private owner through a broadly consumed service and would make missing-run-as-not-cancelled easy
to misuse.

## Issuance and claim API

Add an issuer interface beside the existing private proof contracts, without exporting it from a
package barrel or inbound/public surface:

```ts
interface IssuePromptRunShadowModeRunCancellationChallengeInput {
  readonly generation: PromptRunShadowModePreparedSuccessorGeneration;
  readonly correlation: PromptRunShadowModeContinuationCorrelation;
  readonly persistedSuccessor: OrchestratorRun;
}

interface PromptRunShadowModeRunCancellationChallengeIssuer {
  issue(
    input: IssuePromptRunShadowModeRunCancellationChallengeInput,
  ): PromptRunShadowModeRunCancellationChallenge;
}
```

The persisted successor object is private input from the existing run-opening/preparation owner.
It is not accepted as proof by itself: issuance requires
`runs.getOrchestratorRun(persistedSuccessor.id) === persistedSuccessor`. A fabricated object or a
stale object returned before a later same-id replacement fails.

Keep the claimant signature already required by the dormant authorizer:

```ts
evaluate<T>(
  challenge: PromptRunShadowModeRunCancellationChallenge,
  expected: {
    readonly generation: PromptRunShadowModePreparedSuccessorGeneration;
    readonly correlation: PromptRunShadowModeContinuationCorrelation;
  },
  accept: (facts: {
    readonly cancellationChecked: true;
    readonly successorOrchestratorRunId: string;
  }) => T,
): T;
```

The authorizer receives neither run ids nor booleans from its caller. It supplies the generation
and correlation claimed from the fresh derivation. Only the cancellation authority callback may
emit `cancellationChecked: true` and the successor id proven from the current store entry.

## Stored challenge material

Each issued challenge is a frozen empty object. Its private record contains only:

- the exact opaque prepared-successor generation;
- one frozen, exact copy of the complete continuation correlation;
- the persisted successor id;
- weak identity witnesses for the old orchestrator, required sub-agent, and successor
  orchestrator objects;
- owner-selected issuance/expiry times and an internal evaluation token when active.

Use `WeakRef` for the three run identity witnesses so the authority does not become a second owner
of user instruction, context, output, provider, model, or reasoning content. The run store remains
the strong owner. If a weak witness cannot be dereferenced, proof fails closed.

The authority must not retain prompt/command content, workspace paths, route sessions,
`AbortSignal`, provider/model ids, run output, trace data, binding handle/revision/reservation id,
transition receipt, Runtime decision, or attempt capability.

## Exact correlation rules

The authority exact-validates and copies the correlation before challenge creation. Equality at
claim must include:

- original and successor request ids;
- presence and value of optional successor task id;
- claimed connection, team, and user ids;
- coordination id;
- old orchestrator id;
- required sub-agent id.

Optional-field presence is significant: an absent task and an own enumerable
`successorTaskRefId: undefined` are not interchangeable. Reject surplus keys, symbols, accessors,
non-plain objects, blank/padded refs, and mutable nested principal aliases. The stored principal
and correlation are copied and frozen once.

Generation comparison is exact object identity. It is never serialized, reconstructed from ids,
or inferred from request equality. A generation may issue at most one cancellation challenge.

## Three-run verification

Define one internal `verifyExactRunSet(record)` operation and use the same operation at issuance,
claim pre-check, and claim post-check. It must perform all checks below in one synchronous call:

1. Re-read old orchestrator by `correlation.originalOrchestratorRunId`.
2. Re-read required sub-agent by `correlation.subAgentRunId`.
3. Re-read successor orchestrator by the captured persisted successor id.
4. Require all three to exist before calling `isCancelled()`.
5. Require each current store object to be the exact object witnessed at issuance.
6. Require old and successor orchestrator ids to be distinct.
7. Require old orchestrator request to equal `originalRequestRefId`.
8. Require old orchestrator `subAgentRunIds` to include the required sub-agent id.
9. Require sub-agent parent to equal the old orchestrator id.
10. Require successor request to equal `successorRequestRefId`.
11. Require successor `taskRef?.id` presence/value to equal optional `successorTaskRefId`.
12. Require none of old orchestrator, required sub-agent, or successor orchestrator to be
    cancelled according to the store.

Do not require the old run to remain `running`: after reservation and old settlement it may be
completed while still being valid and not cancelled. Do not treat a generic `completed` status as
a cancellation fact. Conversely, do not accept missing runs merely because the current readiness
helper maps `undefined` to false.

## One-shot, bounded, and race semantics

### Bounded storage

- Use an owned capacity with the same safe range as existing private owners, defaulting to 256 and
  capped at 4,096.
- Use a short fixed owner TTL, no greater than the continuation reservation TTL, selected from an
  owned safe-integer clock. A recommended default is 30,000 ms because issue and claim are intended
  to be consecutive synchronous operations.
- Sweep lazily on issue/evaluate; add no timer, event bus, filesystem, or network cleanup.
- Capacity eviction and expiry invalidate the challenge and permanently consume that generation's
  opportunity. They never reconstruct authority from correlation values.
- Keep a weak one-issue marker per generation so two challenges cannot be minted for one fresh
  derivation.

### Claim order

```text
exact-validate challenge / expected / callback
  -> find live challenge record
  -> exact-match generation and frozen correlation
  -> reject mismatch without burning the rightful challenge
  -> burn/delete the matched challenge before any callback
  -> reject an active evaluation for the same run set
  -> pre-check the exact three-run set
  -> install an unforgeable active-evaluation token
  -> invoke accept(frozen owner facts) synchronously
  -> reject Promise/thenable result
  -> post-check the same exact run objects, relationships, and cancellation state
  -> verify the active token is unchanged
  -> clear the token in finally
  -> return the callback result
```

Once generation/correlation match and the challenge is burned, every later failure is terminal for
that challenge. Callback throw, async result, cancellation, replacement, relationship drift, clock
expiry, or re-entry cannot be retried. This is fail-closed for private binding reuse while the
existing successor remains available for the ordinary unbound path.

### Re-entry and competing challenges

Deleting the challenge before the callback prevents same-challenge replay and re-entry. Also keep
an active run-set guard keyed by the exact old/sub-agent/successor tuple. It prevents a callback
from issuing/evaluating another challenge for the same persisted successor with a different opaque
generation while the first evaluation is active. Clear this guard in `finally` only when the exact
active token still matches.

No `await`, Promise callback, microtask handoff, publication, trace, event, persistence write, or
other external collaborator is allowed inside the pre-check/evaluate/post-check scope. Promise-
like callback output is rejected explicitly.

### Cancellation and replacement races

- Cancellation before issue: issue fails and mints nothing.
- Cancellation after issue but before claim: claim burns and fails before callback.
- Re-entrant cancellation during Runtime evaluation: post-check observes the cancellation marker
  or lifecycle replacement and no transition receipt is minted.
- Same-id run replacement before or during evaluation: exact object identity fails even when all
  copied ids still match.
- In-place relationship mutation: repeated structural checks fail.
- Missing/evicted weak witness: fail closed.
- Replay/foreign/cross-generation/cross-correlation challenge: no successful owner facts.

The authority does not mutate or cancel any run. It only proves current state. Existing user
cancellation continues through `RunCancellationWorkflowService`; successor registration rollback
remains B2-C lifetime-owner/cancellation-session work.

## Relationship to the dormant authorizer

The existing authorizer order is compatible with this owner:

```text
claim fresh derivation
  -> registry prechecks current reservation challenge
  -> cancellationAuthority.evaluate(challenge, fresh generation/correlation)
       -> exact run pre-check
       -> Runtime transition evaluation
       -> exact run post-check
  -> registry postchecks the same reservation/revision
  -> mint transition receipt
```

The cancellation owner therefore cannot mint a transition receipt. It supplies facts only inside
the nested callback. Runtime deny/inactive/stop/throw, cancellation post-check failure, or registry
reservation post-check failure yields no receipt.

At B2-C, the returned transition receipt must be consumed immediately with no `await`, publisher,
event, trace, persistence operation, or other throwable collaborator between authorization and
`consume()`. JavaScript cannot event-loop interleave a cancellation in that synchronous gap;
re-entrant cancellation during evaluation is already caught by the authority post-check. Proving
the complete authorization-to-consume order remains a B2-C gate, not a B2-B claim.

## B2-B composition boundary

B2-B may add private tokens and provider facets:

```text
RUN_STORE
  -> PromptRunShadowModeRunCancellationAuthority singleton
       -> RUN_CANCELLATION_CHALLENGE_ISSUER facet
       -> RUN_CANCELLATION_CLAIMANT facet
```

Both facets must be frozen method-bound views over the same singleton. Do not construct separate
issuer and claimant instances, because their one-shot maps and active guards must be shared.

For B2-B production dormancy:

- no production provider constructs `PromptRunShadowModeTransitionAuthorizer`;
- no production provider injects the cancellation claimant into an authorizer;
- no production coordinator invokes cancellation `issue()` or `evaluate()`;
- no production call invokes transition-receipt issue, `authorize()`, or binding `consume()`;
- no run registry, run store, cancellation workflow, cancellation-session registry, transport, or
  public port consumes the new facets;
- focused tests may construct the authority or provider graph explicitly.

B2-C must activate the issuer, claimant, authorizer, and immediate consume edge in one reviewed
composition change. Do not deploy an intermediate graph that invokes cancellation issuance but has
no consuming authorizer, or an authorizer graph that can run without exact successor candidate
suppression.

## Allowed implementation boundary for analysis C

Expected source changes are limited to:

- the new application-private cancellation authority and adjacent tests;
- the existing private shadow binding proof port only to add the issuer/input type;
- `composition/chat-gateway.tokens.ts` for private authority facets;
- `composition/prompt-run-shadow.providers.ts` for one singleton plus frozen issuer/claimant
  aliases;
- focused composition dormancy tests.

The following must remain unchanged for this slice:

- `RunStore`, `RunStoreService`, `RunRegistryService`, and run record domain types;
- `RunCancellationWorkflowService` and cancellation-session registry;
- `PromptRunShadowModeTransitionAuthorizer` production implementation and provider absence;
- binding registry `consume()` and transition-receipt kernel;
- inbound/public DTOs, publishers, read models, status/inspection, transports, fixtures, package
  exports, Agent Runtime, Conversation, React, root config, boundary maps, and governance
  allowlists.

If the implementation needs a store mutation, run revision field, public successor id, raw
`cancellationChecked` input, or new Runtime API, return to design rather than expanding scope.

## Mandatory focused tests

### Issuance

- exact valid old/sub-agent/persisted-successor set mints a frozen empty challenge;
- missing old, sub-agent, or successor rejects before mint;
- old request, old membership, sub-agent parent, successor request, or optional task mismatch;
- stale/fabricated successor object and same-id old/successor rejection;
- cancellation by lifecycle status and by `cancelledRunIds` for each of the three runs;
- caller mutation after copied correlation and principal capture;
- surplus/accessor/symbol/non-plain inputs;
- unsafe clock, fixed TTL, lazy expiry, and capacity creation-order eviction;
- duplicate issue from one generation has one winner.

### Claim and evaluation

- exact generation/full correlation reaches callback and emits only frozen
  `{ cancellationChecked: true, successorOrchestratorRunId }` facts;
- wrong generation, every correlation field, optional-task presence, principal field, foreign
  challenge, and cross-challenge mismatch;
- mismatch does not burn the rightful challenge; a matched claim burns before callback;
- same-challenge replay and callback re-entry;
- competing challenge for the same run set during active evaluation;
- callback throw and Promise/thenable result;
- cancellation of old, sub-agent, or successor before claim and re-entrantly during callback;
- same-id object replacement and in-place request/parent/membership/task drift before and during
  callback;
- expiry and capacity eviction before claim;
- active guard clears after every failure without reviving a burned challenge;
- no run mutation, publication, log, event, trace, or public result.

### Composition dormancy

- authority kernel is singleton and issuer/claimant facets resolve to the same owner;
- neither facet has a production consumer in B2-B;
- no authorizer provider exists;
- no transition-receipt consumer, `authorize()`, or `consume()` production path exists;
- binding registry and lifetime-owner consumers remain unchanged.

## Validation and source-negative gate

At implementation review, run at minimum:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  application/use-cases/chat-prompt/prompt-run/lifetime/prompt-run-shadow-mode-run-cancellation-authority.test.ts \
  application/use-cases/chat-prompt/run/prompt-run-cancellation-readiness.test.ts \
  application/use-cases/chat-prompt/run/run-registry.service.test.ts \
  adapters/outbound/memory/run-store.service.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-shadow-mode-transition-authorizer.test.ts \
  composition/prompt-run-shadow.providers.test.ts
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run lint
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
node governance/governance-fitness.mjs
npx prettier --check <all-touched-files>
git diff --check
```

Required scans against `60982ef` and cumulatively against `a335a96`:

```sh
git diff --name-status 60982ef -- \
  apps/components/generic-sub-domain/chat-gateway \
  apps/components/core-domain/agent-runtime \
  apps/components/core-domain/conversation apps/web/react

git diff --exit-code 60982ef -- \
  apps/components/core-domain/agent-runtime \
  apps/components/core-domain/conversation \
  apps/components/generic-sub-domain/chat-gateway/domain \
  apps/components/generic-sub-domain/chat-gateway/adapters/inbound \
  apps/components/generic-sub-domain/chat-gateway/application/ports/inbound \
  apps/components/generic-sub-domain/chat-gateway/composition/rsc apps/web/react \
  config/project-structure/module-boundary-map.mjs

rg -n "PromptRunShadowModeTransitionAuthorizer|RunCancellationChallenge" \
  apps/components/generic-sub-domain/chat-gateway/composition

rg -n "\\.authorize\\(|\\.consume\\(" \
  apps/components/generic-sub-domain/chat-gateway --glob '!**/*.test.ts'

rg -n "cancellationChecked|successorOrchestratorRunId|generation" \
  apps/components/generic-sub-domain/chat-gateway/adapters/inbound \
  apps/components/generic-sub-domain/chat-gateway/application/ports/inbound \
  apps/components/generic-sub-domain/chat-gateway/domain \
  apps/components/generic-sub-domain/chat-gateway/composition/rsc apps/web/react
```

Expected interpretation: new cancellation vocabulary may occur only in the selected private port,
authority, composition tokens/providers, and tests. Provider definitions are dormant; a production
method call or authorizer/consume consumer is not.

## Immediate RETURN conditions

Return B2-B cancellation design/implementation if any of the following appears:

- missing run is treated as not cancelled and accepted;
- only run ids or copied fields are checked, without exact store object identity pre/post checks;
- the successor challenge is issued before exact persistence or after successor execution starts;
- caller-authored `cancellationChecked`, successful successor id, run-state boolean, or
  cancellation snapshot enters authorizer input;
- generation or correlation is reconstructed, serialized, partially compared, or reusable;
- callback re-entry, Promise-like evaluation, same-id replacement, cancellation, or relationship
  drift can still mint a receipt;
- challenge mismatch burns the rightful challenge, or a matched failure permits replay;
- authority becomes a second run/cancellation store or mutates run state;
- run objects/content are strongly retained without a bound or exposed in errors/logs/events;
- B2-B composes or invokes transition authorizer, transition-receipt issue, binding `consume()`, or
  attempt transfer;
- a private token/receipt/challenge crosses an inbound, public, transport, status, inspection,
  fixture, React, Agent Runtime, or Conversation boundary;
- the implementation requires changing RunStore/domain records, cancellation workflow, public
  DTOs, root configuration, or effective routing/policy behavior.

Under the selected design, the exact three-run cancellation proof can be implemented and reviewed
as a dormant B2-B owner, then activated only inside the later synchronous B2-C
authorization-to-consume critical section.
