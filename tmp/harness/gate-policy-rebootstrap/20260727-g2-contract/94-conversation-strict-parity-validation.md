# Conversation Strict-Parity Independent Validation

## verdict

`PASS`

The completed Conversation owner-contract implementation matches the bounded
authorization in decision packet `90`, final review `92`, and approval record
`93`. The additive existing `./composition` surface exposes the optional
Conversation posture and governed result without changing package exports or
the legacy route operation. Omitted posture is enforced, `development_open`
is observable without relaxation, evaluated and effective decisions remain
strictly equal but independently materialized, and no capability is activated.

## execution_provenance

- Validation date: `2026-07-27`
- Completed at: `2026-07-27T11:51:24Z`
- Task / dispatch: `task_74f843857896` / `ctx_898c06fb4804`
- Validator terminal: `term_f2ba7806-6785-4597-855b-8210c90e3881`
- Coordinator terminal: `term_6fc0f0da-fd44-479b-9d2c-050360d04b6f`
- Workspace:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`
- Runtime used for independent validation: Node `v24.16.0`, npm `11.13.0`
- Validation mode: read-only for source and tests; this report is the only
  validator-owned file

## authority_evidence

Read before validation:

- `AGENTS.md`
- `docs/operations/agent-workflow.md`
- `docs/architecture/module-operating-model.md`
- `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/90-public-contract-decision-request.md`
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/92-public-contract-decision-final-review.md`
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/93-public-contract-decision-record.md`
- `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/40-conversation-strict-parity-implementation-report.md`

The approved hashes were independently recomputed and match record `93`
exactly:

| Artifact             | Recorded and recomputed SHA-256                                    | Result |
| -------------------- | ------------------------------------------------------------------ | ------ |
| Decision packet `90` | `35fa9e718c3470cb2de795842d63d6bf974989eace495910597ca75f33a91986` | PASS   |
| Final review `92`    | `07abec6a08269968acf742e13211788f155b00f525b74848968fe97961730578` | PASS   |

## exact_diff_review

The Conversation subtree contains exactly the six source/test paths authorized
by packet `90`:

| Path                                                                                                               | State               | Authorization/result                                                        |
| ------------------------------------------------------------------------------------------------------------------ | ------------------- | --------------------------------------------------------------------------- |
| `apps/components/core-domain/conversation/domain/execution/conversation-route-governance-posture.domain-policy.ts` | new, 253 lines      | authorized new owner policy; PASS                                           |
| `apps/components/core-domain/conversation/domain/execution/agent-workflow-route-contract.ts`                       | modified, `+20/-1`  | authorized compiler result exposure; PASS                                   |
| `apps/components/core-domain/conversation/application/use-cases/route-instruction-request-use-case.ts`             | modified, `+96/-54` | authorized governed use case and legacy-compatible shared computation; PASS |
| `apps/components/core-domain/conversation/composition/instruction-routing.ts`                                      | modified, `+13/-4`  | authorized additive posture input and governed operation; PASS              |
| `apps/components/core-domain/conversation/test/agent-workflow-route-contract.test.ts`                              | modified, `+114/-0` | authorized focused contract tests; PASS                                     |
| `apps/components/core-domain/conversation/test/route-instruction-request-use-case.test.ts`                         | modified, `+198/-0` | authorized focused route/parity tests; PASS                                 |

The broader worktree contains pre-existing parallel Agent Runtime, Gateway,
Harness, plan, and generated-evidence changes. They were not edited or treated
as Conversation validation evidence by this validator. Within the Conversation
owner boundary, no unauthorized changed path exists.

## public_api_and_contract_shape

Independent build declaration inspection confirms:

- `instructionRoutingUseCases(input?)` remains the existing exported
  composition factory.
- Its optional input is exactly
  `routeGovernancePosture?: ConversationRouteGovernancePosture`.
- `ConversationRouteGovernancePosture` has only
  `{ mode: 'enforced' } | { mode: 'development_open' }`.
- `InstructionRoutingUseCases` preserves
  `routeInstructionRequest` and additively includes
  `governedRouteInstructionRequest`.
- The governed operation returns the unchanged
  `RouteInstructionRequestOutput` as `route` plus the owner-produced
  `ConversationRouteGovernanceEvaluation`.
- The evaluation exposes posture, complete evaluated/effective decision
  snapshots, top-level `wouldBlock`, and rule evaluations with evaluated and
  effective dispositions.
- No new package subpath or named composition export was added.

The emitted declarations inspected after build were:

- `apps/components/core-domain/conversation/dist/composition/instruction-routing.d.ts`
- `apps/components/core-domain/conversation/dist/domain/execution/conversation-route-governance-posture.domain-policy.d.ts`
- `apps/components/core-domain/conversation/dist/application/use-cases/route-instruction-request-use-case.d.ts`

## strict_parity_matrix

| Required property               | Exact evidence                                                                                                                                                                       | Result |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| Omitted enforced default        | Composition normalizes omission to the frozen `{ mode: 'enforced' }`; focused test asserts the governed result posture                                                               | PASS   |
| Explicit enforced compatibility | The same strict evaluation function and disposition mapping are used for explicit enforced and omitted posture                                                                       | PASS   |
| Observable `development_open`   | The returned posture records `development_open`, and the ordinary workspace-edit candidate emits the stable non-hard rule evidence                                                   | PASS   |
| No relaxation                   | The policy has no posture-dependent decision branch; both modes construct the same disposition, authority, and complete route contract                                               | PASS   |
| Evaluated/effective parity      | Both snapshots are independently constructed from the same strict result, are deep-equal, and have `wouldBlock=false`                                                                | PASS   |
| Snapshot non-aliasing           | Focused tests prove evaluated/effective snapshots, route contracts, and nested control-plane objects are distinct; the policy deep-clones and freezes nested arrays/objects          | PASS   |
| Legacy route compatibility      | `routeInstructionRequest` still returns exactly the six legacy keys; governed `route` is deep-equal to the legacy operation for the same input                                       | PASS   |
| Disposition parity              | `ready`, context, approval, review, and blocked outcomes map to `allow`, `require_context`, `require_approval`, `require_review`, and `block` without posture-based change           | PASS   |
| Hard floors preserved           | Explicit denial, missing path/access, high risk, agent configuration, missing context, review/recovery, and blocked outcomes remain strict                                           | PASS   |
| No capability activation        | No non-allow result becomes allow; no provider, MCP, tool, hook, grant, credential, socket, filesystem, environment, Agent Runtime, or Gateway behavior is added by the owner policy | PASS   |

The ordinary non-high-risk workspace-edit rule is evidence only:

- evaluated disposition: `require_approval`
- effective disposition: `require_approval`
- evaluated/effective authority: `write_after_approval`
- effective workspace edit policy: `approval_required`
- approval remains required
- rule-level and top-level `wouldBlock`: `false`

## forbidden_path_audit

`git diff --exit-code` returned clean for all directly checked forbidden
surfaces:

- `apps/components/core-domain/conversation/package.json`
- `apps/components/core-domain/conversation/index.ts`
- `apps/components/core-domain/conversation/inbound.ts`
- `apps/components/core-domain/conversation/read-model.ts`
- `apps/components/core-domain/conversation/composition/index.ts`
- `config/project-structure/module-boundary-map.mjs`
- root `package.json`
- root `package-lock.json`
- root `tsconfig.json`

Therefore this slice adds no package export-map, composition-index named
export, inbound/read-model/root-facade, dependency, lockfile, boundary-map, or
root-configuration change. A source scan of the new policy, governed use case,
and composition binding also found no `process.env`, filesystem adapter,
Socket.IO, MCP, credential, grant, SDK, or Agent Runtime integration.

## independent_validation

| Command                                                                                                                                                          | Independent result         |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| `npm --prefix apps/components/core-domain/conversation test -- --run test/agent-workflow-route-contract.test.ts test/route-instruction-request-use-case.test.ts` | PASS, 2 files / 40 tests   |
| `npm --prefix apps/components/core-domain/conversation test`                                                                                                     | PASS, 32 files / 187 tests |
| `npm --prefix apps/components/core-domain/conversation run typecheck`                                                                                            | PASS                       |
| `npm --prefix apps/components/core-domain/conversation run build`                                                                                                | PASS                       |
| `npm --prefix apps/components/core-domain/conversation run lint`                                                                                                 | PASS                       |
| `node governance/public-surfaces/package-export-surface-fitness.mjs --strict`                                                                                    | PASS                       |
| `node governance/public-surfaces/feature-composition-surface-fitness.mjs --strict`                                                                               | PASS                       |
| `node governance/public-surfaces/package-public-import-fitness.mjs --strict`                                                                                     | PASS                       |
| `node governance/public-surfaces/root-facade-fitness.mjs --strict`                                                                                               | PASS                       |
| `node governance/hexagonal-architecture/composition-boundary-fitness.mjs --strict`                                                                               | PASS                       |
| `node governance/hexagonal-architecture/component-layer-dependency-fitness.mjs --strict`                                                                         | PASS                       |
| `git diff --check`                                                                                                                                               | PASS                       |
| `git diff --check -- apps/components/core-domain/conversation`                                                                                                   | PASS                       |
| Authorized/forbidden path status and diff scans                                                                                                                  | PASS                       |

## findings

### critical

None.

### high

None.

### medium

None.

### low

None.

### informational

- The legacy path-presence/write-access inference remains intentionally
  unchanged in this Conversation slice. Packet `90` assigns the
  authority-grade correction to the later Gateway owner collaboration.
- This PASS validates only the Conversation strict-parity owner contract. It
  does not validate the parallel Agent Runtime contract, A4, Gateway
  composition, write-authority resolver, rollback, or final G2 fan-in.
- `development_open` activation still requires the later approved Gateway and
  G3 work. This report does not pass G2/G3, select Track B/P1-P4, or authorize
  any capability.

## changed_path_audit

Validator-owned change:

- `tmp/harness/gate-policy-rebootstrap/20260727-g2-contract/94-conversation-strict-parity-validation.md`

The validator did not edit source, tests, plans, decision packets, prior
reports, manifests, exports, configuration, dependencies, lockfiles, boundary
maps, Agent Runtime, Gateway, Harness, or E2E files.

## final_assessment

`PASS` the Conversation strict-parity implementation for its authorized owner
contract. The next dependency may consume this report as independent
Conversation validation evidence, while G2 remains deferred until the other
approved owner/A4/Gateway/write-authority slices and final safety/contract
fan-in pass independently.
