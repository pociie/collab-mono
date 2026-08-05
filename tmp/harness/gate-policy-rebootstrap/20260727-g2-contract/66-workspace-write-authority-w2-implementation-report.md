# Workspace Write Authority W2 Implementation Report

## verdict

**PASS**

Packet `62` W2 is complete within its serialized sole-writer boundary. The
fixed unavailable authority source and resolver are bound in composition, the
resolver is injected into prompt opening, authority is resolved exactly once
after `requestRefId` creation and before deterministic Conversation routing,
and the exact immutable evidence instance is retained in the opening snapshot.

## execution provenance

- Date: `2026-07-27`
- Repository:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`
- W2 task: `task_c73454a421d6`
- W2 dispatch: `ctx_08ff894f1487`
- W2 completion: `2026-07-27T14:01:23.317Z`
- Report task: `task_efd194f5d9cd`
- Report dispatch: `ctx_6f723a6d0bdb`

## exact W2 files

W2 modified exactly these seven packet-`62` paths:

1. `apps/components/generic-sub-domain/chat-gateway/composition/workspace.providers.ts`
2. `apps/components/generic-sub-domain/chat-gateway/composition/prompt-run-submission.providers.ts`
3. `apps/components/generic-sub-domain/chat-gateway/composition/prompt-run.providers.test.ts`
4. `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness-collaborators.ts`
5. `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/submission/prompt-run-opening-collaboration.ts`
6. `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.ts`
7. `apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.test.ts`

No positive authority source, approval owner, root resolver, write edge, public
surface, Conversation, Agent Runtime, A4, Gateway activation, dependency,
manifest, lockfile, root configuration, packet, plan, or prior report was
edited by W2.

## implemented behavior

- `WORKSPACE_WRITE_AUTHORITY_SOURCE` is bound only to
  `UnavailableWorkspaceWriteAuthoritySourceService`.
- `WORKSPACE_WRITE_ACCESS_RESOLVER` is built from that fixed source through
  `WorkspaceWriteAccessReadiness`.
- Prompt-run submission composition injects the resolver and passes it only to
  opening collaboration.
- Opening creates `requestRefId`, obtains one timestamp, and then awaits exactly
  one resolver call using the request principal and candidate workspace root.
- Deterministic Conversation routing receives the resolved
  `workspacePath` and explicit `hasWriteAccess: false`.
- `PromptRunOpeningSnapshot.workspaceWriteAccess` retains the exact same deeply
  frozen evidence instance returned by the owner resolver.
- The paired composition and opening-readiness tests prove binding, injection,
  one-call ordering, explicit false routing, and immutable object identity.

## focused validation

The combined W1 and W2 focused command was:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway exec vitest run -- \
  domain/prompt-run/workspace-edit/workspace-write-authority.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/workspace-write-access-readiness.test.ts \
  adapters/outbound/workspace-write-authority/unavailable-workspace-write-authority-source.service.test.ts \
  composition/prompt-run.providers.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.test.ts
```

Result: **PASS**, 5 test files and 34 tests passed.

The W2-only paired tests also passed independently:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway exec vitest run -- \
  composition/prompt-run.providers.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.test.ts
```

Result: **PASS**, 2 test files and 5 tests passed.

Additional successful checks:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run lint
npx prettier --check <the seven exact W2 files>
git diff --check -- <the seven exact W2 files>
node governance/hexagonal-architecture/component-layer-dependency-fitness.mjs --strict
node governance/hexagonal-architecture/component-hexagonal-shape-fitness.mjs --strict
```

Results:

- package lint: **PASS**;
- Prettier: **PASS**, all seven W2 files matched;
- W2-file-scoped whitespace check: **PASS**;
- component layer dependency: **PASS**;
- component hexagonal shape: **PASS**.

## expected serialized W3 type boundary

The W2 opening resolver is asynchronous because the W1
`WorkspaceWriteAccessResolver.resolve` contract returns a `Promise`. W2 did not
edit the W3-owned submission workflow, so the W2 checkpoint produced exactly
one expected TypeScript boundary:

```text
application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-collaborators.ts(108,7): error TS2322: Type 'PromptRunOpeningCollaboration' is not assignable to type '{ prepare(request: SubmitPromptRequest): PromptRunOpeningSnapshot; }'.
  The types returned by 'prepare(...)' are incompatible between these types.
    Type 'Promise<PromptRunOpeningSnapshot>' is missing the following properties from type 'PromptRunOpeningSnapshot': workspaceWriteAccess, routedPrompt, requestRef, workflowContext, routeWorkflowExpectation
```

This is the single serialized W3 await/carrier boundary. W3 owns updating the
named downstream workflow contract to await opening and carry the immutable
evidence; W2 did not cross that ownership boundary.

## upstream W1 port-fitness findings

The focused command:

```sh
node governance/hexagonal-architecture/chat-gateway-port-boundary-fitness.mjs
```

reported exactly these three upstream W1 findings:

```text
apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/workspace-edit/workspace-write-authority.ts: reusable production contracts must use named domain/application concepts instead of Pick/Omit/Partial/ReturnType/Parameters or typeof implementation aliases
apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/workspace/workspace-write-authority-source.ts: application ports must import prompt-run domain values from domain/prompt-run/index.js, not internal prompt-run subpaths: ../../../../domain/prompt-run/workspace-edit/workspace-write-authority.js
apps/components/generic-sub-domain/chat-gateway/adapters/outbound/workspace-write-authority/unavailable-workspace-write-authority-source.service.ts: adapters must import gateway domain values from public domain index surfaces, not internal domain subpaths: ../../../domain/prompt-run/workspace-edit/workspace-write-authority.js
```

All three findings are in W1-owned files. Packet `62` expressly forbids W2 from
editing domain indexes or public surfaces, so W2 recorded them without making
an unauthorized correction; independent validation and the coordinator own
their disposition.

## remaining work

W3 must complete the named deterministic-to-structured carrier, including the
submission-workflow await, same-object identity through downstream routing, and
removal of path-presence authority widening. Independent validation must then
evaluate the full contract, routing behavior, scope, and the three upstream W1
port-fitness findings before fan-in.

## report validation

```sh
npx prettier --write \
  tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/66-workspace-write-authority-w2-implementation-report.md
git diff --check -- \
  tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/66-workspace-write-authority-w2-implementation-report.md
```

Result: **PASS**; Prettier made no changes and the report-scoped whitespace
check produced no diagnostics.
