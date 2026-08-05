# EM4 P2-B2-A dormant reservation seam review checklist

## Intended decision

Use this checklist for the independent B2-A implementation review that may issue
`PASS-DORMANT-RESERVATION-SEAM` or `RETURN`.

B2-A is a dormant owner/seam slice. Passing it does not authorize production reservation,
reserved-successor activation, cancellation challenge issuance, transition authorizer
composition, consume, or attempt transfer. B2-B must later activate reservation and exact
reserved-successor candidate suppression atomically.

## Controlling inputs

- base product revision: `a335a96`;
- `15-independent-acceptance.md`;
- `70-b2-reservation-seam-analysis.md`;
- `72-b2-successor-transfer-analysis.md`;
- `74-b2-independent-preflight-audit.md`;
- `75-b2-preflight-synthesis.md` as remediated;
- `76-b2-synthesis-independent-review.md`;
- `79-b2-synthesis-final-review.md` (`PASS-B2-SYNTHESIS`).

Notes 77 and 78 are advisory only. Where they conflict with the accepted synthesis, the
synthesis wins:

- reservation input includes the complete command and current server-observed
  `connectionId`; a command-only owner API is insufficient;
- the selected hook is after `concludeForExecution()` and before
  `settleCoordinationResolution()`, not inside settlement after traces;
- no B2-A production reserve provider/consumer is composed.

## Exact allowed change boundary

Expected B2-A production changes are limited to:

- `application/use-cases/chat-prompt/prompt-run/lifetime/prompt-run-shadow-mode-binding-lifetime-owner.ts`;
- `application/use-cases/negotiation/resolution/negotiation-resolution-workflow.service.ts`.

Allowed tests are:

- the adjacent lifetime-owner test;
- the adjacent negotiation-resolution workflow test;
- the existing composition dormancy test;
- a private B2-A integration test only if it does not require production wiring.

The following should remain unchanged for B2-A:

- `composition/coordination.providers.ts` and all other production provider arrays;
- `coordination-resolution-settlement.ts`;
- binding registry port and in-memory adapter, whose reserve/terminal kernel already exists;
- `CoordinationWorkflowService`, `RunRegistryService`, run store, central terminal, and
  cancellation workflow;
- Gateway domain, public inbound/outbound DTOs, Socket/CLI/RSC, publishers/read models,
  status/inspection, fixtures, package exports, React, Agent Runtime, Conversation, root
  configuration, boundary maps, and governance allowlists.

Any required edit outside this boundary is `RETURN-SCOPE`.

## Lifetime-owner review

### Canonical correlation

- [ ] Candidate creation validates and copies request ref, optional task ref, and claimed
      principal exactly once.
- [ ] The copied principal includes the original server-observed connection id and claimed
      team/user; caller mutation after candidate creation cannot alter it.
- [ ] The same immutable correlation object moves from local candidate to attached binding.
- [ ] No request-ref lookup, task reconstruction, stable-authentication claim, public
      carrier, or second correlation map is introduced.

### Reservation input and validation

- [ ] `reserveForContinuation` receives only an exact complete
      `ContextEvidenceContinuationCommand` and current `connectionId` wrapper.
- [ ] Task/team/user/handle/revision/reservation id/expiry are not caller inputs.
- [ ] Command kind/status/evidence kind and exact required/optional keys are validated.
- [ ] Request and old orchestrator match the attached binding; current connection matches
      the copied principal.
- [ ] Coordination and required sub-agent refs are stable, nonblank values from the complete
      command. The negotiation seam independently proves their session/run association.
- [ ] Invalid, foreign, copied, mismatched, or malformed material is rejected before it can
      burn the rightful reservation attempt.

### Revision, expiry, and allocation

- [ ] The owner reads only the attached/retained record's current revision.
- [ ] Reservation expiry is computed from an owned clock and bounded TTL; the caller cannot
      choose it and overflow/non-future time is contained.
- [ ] Successful reserve exact-validates `reserved_for_continuation`, next revision,
      nonblank reservation id, and returned expiry.
- [ ] The same attached object is updated with the returned revision and exact reservation
      expiry before old terminal delivery.
- [ ] Candidate expiry is no longer used after successful reserve.
- [ ] Handle, old orchestrator mapping, and existing `allocationsByHandle` record remain in
      place; reserve does not delete/reinsert or reorder allocation creation order.
- [ ] Terminal on the updated revision preserves the exact reservation and local mapping.
- [ ] Expiry remains bounded/lazy; no timer, event bus, broad map, filesystem, or network
      cleanup is added.

### One-shot and failure behavior

- [ ] A validated exact owner marks reservation attempted immediately before registry
      invocation and cannot invoke reserve twice.
- [ ] Reentrant, duplicate, and replay attempts have one registry winner.
- [ ] Registry reject/throw clears the busy guard but does not permit reserve replay.
- [ ] Failed reserve preserves ordinary terminal ownership; successful reserve preserves
      reservation ownership.
- [ ] Malformed/mutate-then-throw adapter output never creates a claimable local reservation
      and remains bounded by authoritative expiry.
- [ ] Every private failure is contained and is absent from public error/log/trace/event
      values.

## Negotiation seam review

- [ ] The optional private collaborator is invoked only after
      `CoordinationResolution.concludeForExecution()` returns a complete
      `request_context` command and before `settleCoordinationResolution()` begins.
- [ ] The selected seam does not modify `coordination-resolution-settlement.ts`.
- [ ] The same command object returned for existing continuation is passed to the private
      seam without cloning or adding fields.
- [ ] Current `client.id` is passed as server-observed `connectionId`.
- [ ] The resolved session, loaded old orchestrator, selected primary sub-agent, parent
      relation, request relation, and complete-command identifiers are exact-matched before
      the lifetime owner is invoked.
- [ ] Missing command, non-context action, missing/mismatched old run, missing/mismatched
      primary run, reconnect, or bad correlation invokes no authoritative registry reserve.
- [ ] Only the private call is caught. Existing conclusion, settlement, persistence,
      publisher, trace, and reply throws preserve their original behavior.
- [ ] Reserve failure does not change patches, reply, result, command, state publication,
      or later continuation invocation.
- [ ] No reservation handle/id/revision/expiry/principal/seed/receipt appears in the command,
      conclusion, run output, trace, reply, event, error, log, or result.

## Mandatory production-dormancy gate

- [ ] `NegotiationResolutionWorkflowService` may accept an optional test collaborator, but
      `COORDINATION_PROVIDERS` still constructs it with only
      `CHAT_PROMPT_CLIENT_PUBLISHER`.
- [ ] The factory inject list and arity remain one; no lifetime owner, registry, reservation
      challenge, continuation readiness, transition receipt, or authorizer is injected.
- [ ] No production provider supplies `PromptRunShadowModeTransitionAuthorizer`.
- [ ] No production provider consumes the reservation-challenge issuer or transition-receipt
      issuer.
- [ ] No production provider consumes `PromptRunShadowModeContinuationReadiness`.
- [ ] The binding registry's only shadow-provider consumer remains the existing singleton
      `PromptRunShadowModeBindingLifetimeOwner`.
- [ ] No production call reaches the new lifetime-owner `reserveForContinuation` method.
- [ ] No added production call invokes binding `consume()` or transition `authorize()`.
- [ ] No run-cancellation challenge issuer/claimant/provider is added in B2-A.

The focused composition test in
`composition/prompt-run-shadow.providers.test.ts` proves the static provider graph. The
review must additionally run source-negative scans because a provider-array assertion
cannot detect a direct construction or opportunistic method call elsewhere.

## Mandatory focused tests

### Lifetime owner

- [ ] attached and retained exact revisions;
- [ ] optional task present and absent;
- [ ] copied principal remains stable after caller mutation;
- [ ] current connection mismatch and rightful retry;
- [ ] request/orchestrator/command-shape mismatch and rightful retry;
- [ ] owner clock/TTL/overflow/non-future validation;
- [ ] successful reserve replaces candidate expiry;
- [ ] reserve -> old terminal and retain -> reserve -> old terminal;
- [ ] expiry before reserve, candidate expiry before extended reservation expiry, and
      reservation expiry before terminal;
- [ ] missing/evicted binding;
- [ ] duplicate/reentrant reserve and registry reject/throw/malformed result;
- [ ] actual capacity-two creation-order eviction remains unchanged.

### Negotiation resolution

- [ ] complete command -> optional reserve -> settlement/old terminal order;
- [ ] all non-context and no-command paths skip reserve;
- [ ] exact session/orchestrator/sub-agent/request/parent/connection validation;
- [ ] private unavailable/contained/throw parity;
- [ ] existing settlement return/throw and public payload deep equality;
- [ ] exact command object identity and absence of private fields.

### Composition

- [ ] `composition/prompt-run-shadow.providers.test.ts` passes its production-dormancy
      assertion;
- [ ] factory-created negotiation resolution service has no production reserve
      collaborator;
- [ ] reservation challenge, transition receipt, continuation readiness, authorizer, and
      consume path have no production consumer.

## Required source-negative scans

Review the checkpoint diff against `6650c98` (the documentation authorization commit) and
the cumulative product diff against `a335a96`.

```sh
git diff --name-status 6650c98 -- \
  apps/components/generic-sub-domain/chat-gateway \
  apps/components/core-domain/agent-runtime \
  apps/components/core-domain/conversation apps/web/react

git diff --exit-code 6650c98 -- \
  apps/components/core-domain/agent-runtime \
  apps/components/core-domain/conversation \
  apps/components/generic-sub-domain/chat-gateway/domain \
  apps/components/generic-sub-domain/chat-gateway/adapters/inbound \
  apps/components/generic-sub-domain/chat-gateway/application/ports/inbound \
  apps/components/generic-sub-domain/chat-gateway/client \
  apps/components/generic-sub-domain/chat-gateway/rsc apps/web/react \
  config/project-structure/module-boundary-map.mjs

rg -n "reserveForContinuation|\.(reserve|consume|authorize)\(" \
  apps/components/generic-sub-domain/chat-gateway --glob '!**/*.test.ts'

rg -n "PromptRunShadowModeTransitionAuthorizer|RunCancellationChallenge" \
  apps/components/generic-sub-domain/chat-gateway/composition

rg -n "reservationId|expectedRevision|transitionReceipt|attemptEpoch" \
  apps/components/generic-sub-domain/chat-gateway/adapters/inbound \
  apps/components/generic-sub-domain/chat-gateway/application/ports/inbound \
  apps/components/generic-sub-domain/chat-gateway/domain \
  apps/components/generic-sub-domain/chat-gateway/client \
  apps/components/generic-sub-domain/chat-gateway/rsc apps/web/react
```

Expected manual interpretation:

- `reserveForContinuation` may be defined and invoked only in focused tests; the optional
  negotiation seam must have no production provider supplying it;
- the lifetime owner may call the already existing registry `reserve()` internally, but no
  production caller can reach that method in B2-A;
- existing dormant registry definitions of `consume` and receipt issuers are not activation;
- there is no production `authorize()` or `consume()` call and no authorizer/cancellation
  proof composition;
- no private vocabulary crosses the public/neighboring-module boundary.

## Validation gate

Run at minimum:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  application/use-cases/chat-prompt/prompt-run/lifetime/prompt-run-shadow-mode-binding-lifetime-owner.test.ts \
  application/use-cases/negotiation/resolution/negotiation-resolution-workflow.service.test.ts \
  composition/prompt-run-shadow.providers.test.ts
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run lint
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
node governance/governance-fitness.mjs
npx prettier --check <all-touched-files>
git diff --check
```

Record exact focused/full file and test counts, source-scan matches, skipped commands, and
the exact changed-file list.

## Immediate RETURN conditions

Return B2-A if any of the following is observed:

- production composition injects or constructs the reserve collaborator;
- a production request can call reserve before B2-B candidate suppression exists;
- connection id is omitted, reconstructed, or treated as authority;
- the seam is moved inside/after settlement or changes existing settlement order;
- canonical task/principal facts are reconstructed or supplied by the caller;
- reserve success does not replace local revision and candidate expiry before old terminal;
- allocation order changes or a second handle/revision/epoch owner appears;
- reserve failure replays, leaks, or changes an effective/public outcome;
- authorizer, cancellation proof, consume, successor carrier, candidate suppression, or
  attempt-transfer behavior enters B2-A;
- any excluded file or public/neighboring-module surface must change.

Only a fully dormant implementation that passes this checklist may receive
`PASS-DORMANT-RESERVATION-SEAM` and hand off to B2-B.
