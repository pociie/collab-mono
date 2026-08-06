# Phase 8 Notion Parity Shared Evidence

## Gate And Execution Shape

Phase 7 is accepted by
`../20260805-phase7-authorization/75-final-security-acceptance.md`. Phase 8 uses
the active plan's `pipeline` plus `generator_validator` shape:

1. one writer audits and, only where needed, changes Notion parity code/tests;
2. a different read-only validator re-reads the final writer state;
3. the coordinator alone owns active-plan updates, shared environment examples,
   final root gates, and any decision to execute live external mutation.

No concurrent workers may mutate the same Notion parent or databases. No live
Notion command may run in this wave because no disposable confirmed parent was
provided by the user.

## Accepted Existing Implementation

Phase 4C evidence and current source already provide:

- explicit operator-selected parent IDs and `provision-new`/`use-existing`
  modes;
- five Team directory databases with exact database/data-source bindings;
- Team, user, membership, project, and work-area create-or-exact-match rows;
- exact invitation user/membership reconciliation and uncertain-create replay;
- reuse of Workspace-owned `Collab Documents` provisioning;
- additive schema reconciliation with property-type conflict stops before
  mutation;
- persisted provider bindings outside secret content;
- paginated exact-ID/title/marker discovery and rejection of ambiguous matches;
- mocked Team/Workspace contract tests for replay, schema conflict, redaction,
  and partial/unknown provider outcomes.

The writer must audit these claims against current source and must not rewrite
an already proven adapter merely to create Phase 8 churn.

## Bounded Gap To Close

The known missing proof is an opt-in live profile plus an explicit mapping of
the same bootstrap, invitation, restart, and authorization scenarios proven by
the Obsidian path. The live profile must be safe when credentials are absent:

- skipped by default;
- enabled only by a Notion-specific opt-in flag, not a generic production or
  development mode;
- require an integration token, a disposable parent page ID, a separate
  confirmation value that exactly matches that parent, and a caller-selected
  bounded run ID;
- stop before constructing a mutating provisioner when any gate is missing,
  malformed, or mismatched;
- never print, snapshot, persist, or return the token or provider IDs in a
  released receipt/error;
- create/reconcile only below the exact confirmed parent;
- run serially and never share the same parent with another worker or process.

The repository may materialize this profile without executing it. A skipped
profile proves gating and test availability, not live adapter parity.

## Required Scenario Evidence

The final Phase 8 packet must map each scenario to executable evidence:

| Scenario      | Required proof                                                                                                                                                              |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bootstrap     | Team storage resources and Workspace documents provision or exact-match below one confirmed parent; first Team directory rows are written only in the later directory step. |
| Invitation    | A claimed invitation creates or exact-matches the prospective user and relation-backed membership without duplicates.                                                       |
| Restart       | Fresh provisioner/composition instances reuse persisted exact bindings and return stable replay evidence without duplicate databases or rows.                               |
| Authorization | Existing Phase 7 session/role/storage/service decisions remain provider-neutral; Notion IDs or credentials cannot select an actor or grant a capability.                    |
| Conflict      | Ambiguous identity or incompatible property type stops before destructive mutation.                                                                                         |
| Redaction     | Released receipts and failures omit token, parent/database/data-source IDs, provider bodies, URLs, and request IDs.                                                         |

Mocked contract evidence may prove deterministic failure and reconciliation
branches. Only an explicitly executed live profile may support a live-mutation
claim.

## Writer Scope

The sole writer may edit only:

- bounded Notion source/tests under
  `apps/components/core-domain/team-collaboration/**` and
  `apps/components/core-domain/workspace/**` when a demonstrated contract gap
  requires it;
- the Notion live-profile files under `e2e/**`;
- `20-implementation.md` in this evidence directory.

It must not edit Admin, Board, Web, Chat, Reporting, root workspace/TypeScript
manifests, `.env.example`, the active plan, prior evidence, or the validator
report. Public-contract changes require a stop and coordinator decision.

## Validation Gate

At minimum:

```sh
npm --prefix apps/components/core-domain/team-collaboration run test
npm --prefix apps/components/core-domain/team-collaboration run typecheck
npm --prefix apps/components/core-domain/workspace run test
npm --prefix apps/components/core-domain/workspace run typecheck
npm --prefix e2e run typecheck
npm --prefix e2e run test:p0p1
```

The coordinator runs root typecheck and fitness after independent validation.
If the live profile is not executed, every report must say so explicitly and
must not claim live Notion parity.
