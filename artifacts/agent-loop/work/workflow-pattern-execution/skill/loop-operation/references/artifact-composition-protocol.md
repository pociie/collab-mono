# Reusable Artifact Composition Protocol

Use this protocol when operating, creating, moving, composing, improving, or retiring reusable material under `artifacts/**`.

## 1. Freeze The Requested Responsibility

Record the objective, requested output, exact source scope, known consumers, effect class, unknowns, and stop condition. Keep current assignments, phase state, runtime handles, prompts, transcripts, credentials, and private reasoning outside tracked reusable source.

## 2. Inventory Native Owners

Search authored descriptors, native family specifications, exact references, consumers, checkers, tests, and generators. Use generated registries only for navigation and drift discovery. They are not semantic owners and do not prove a consumer, adoption, correctness, or authority.

## 3. Select One Primary Owner

| Meaning                                                                     | Primary owner                                                     |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| functional requirement, finite local lifecycle, ports, recovery, settlement | native `artifacts/agent-loop/**` Loop                             |
| inter-Loop ordering, branch, fan-in, typed handoff, convergence             | `artifacts/workflows/**` Workflow                                 |
| stable role purpose/output/evidence/stop                                    | Agent Profile                                                     |
| role independence, handoff, aggregation, dissent                            | Agent Architecture                                                |
| bounded dynamic role eligibility/dispatch/settlement                        | Agent Swarm                                                       |
| reusable condition meaning                                                  | Gate definition; exact placement stays in consuming Loop/Workflow |
| lifecycle timing, timeout, failure policy, receipt                          | actual Hook protocol                                              |
| bounded repeatable procedure                                                | Skill supporting the owning Loop/Agent context                    |
| deterministic transformation/validation                                     | Tool/checker under its native owner                               |
| remote multi-consumer capability                                            | qualified MCP binding and adapter                                 |
| sanitized volatile provider/domain facts                                    | `artifacts/external/**`                                           |
| reusable claims/provenance/limitations                                      | `artifacts/knowledge/**`                                          |
| framework policy/decision mechanism                                         | owning Pattern/Algorithm/Component                                |
| inter-component binding/order/reassessment                                  | `artifacts/loop-architecture/compositions/**`                     |

One functional requirement has one primary owning Loop. Supporting Skill, Tool, MCP, external, knowledge, Agent, Gate, and Hook refs do not replace it.

## 4. Resolve Reuse Before Construction

Use this disposition order:

1. `reuse_as_is`;
2. `compose_existing` by reference;
3. `improve_existing` at one stable owner;
4. qualify and adopt an external standard, Skill, Tool, or MCP capability;
5. wrap an admitted external capability behind a local adapter;
6. create a report-only internal candidate for a stable residual gap;
7. `retain_task_specific` when reuse is not evidenced;
8. `retire_or_supersede_candidate` when accepted maintenance evidence supports it;
9. `require_context` for a missing/conflicting owner, consumer, authority, privacy, compatibility, or source fact.

`no_candidate` is not build permission. Do not create a central catalog or duplicate contract to fill an unresolved gap.

## 5. Compose By Reference

- Keep requirements, policy bodies, Agent instructions, Gate definitions, provider facts, and checker meaning with their native owners.
- Bind exact revisions through typed ports, application capability requirements, qualification refs, effect class, fallback, failure policy, and invalidation triggers.
- Keep Agent Architecture distinct from Agent Swarm and live assignment.
- Keep Gate definition distinct from exact Gate binding, evaluation, authority, activation, acceptance, and postcondition receipts.
- Keep Checker output and Hook receipts report-only unless a separate lifecycle decision promotes control strength.

## 6. Change One Responsibility Slice

Name the canonical owner, changed artifacts, compatibility impact, validation, rollback, and stop condition. Avoid opportunistic updates to generated indexes or adjacent families. If a responsibility moves, preserve stable identity and history until consumer closure is proven.

## 7. Validate At The Native Owner

Run the selected family's checker and tests first. Also verify:

- direct requirement/port/reference integrity;
- negative cases for missing, stale, conflicting, unavailable, or authority-widening inputs;
- privacy/runtime-material exclusions;
- exact consumer and generator impact;
- independent semantic review where the change is material;
- no package-era or generated-view semantic ownership is reintroduced.

Passing a shape or schema checker proves only its declared boundary.

## 8. Migrate Or Remove Only With Closure

Require replacement owner, requirement parity, source/generated/test/runtime/documentation consumer closure, stable identity migration, negative and runtime parity, projection regeneration, rollback, independent validation, and separate owner acceptance. Zero search references alone is not removal or retirement authority.

## 9. Regenerate Projections Last

After authored owners and consumers validate, use the owning generator to refresh derived registries/views. Review the generated diff for ownership drift. Never hand-author a projection to make validation pass.

## Canonical Sources

- `docs/architecture/loop-architecture-artifact-composition.md`
- `artifacts/loop-architecture/README.md`
- `artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/reusable-artifact-improvement-governance.md`
- `artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/lifecycle/loop-package-lifecycle.md`
- the selected native artifact family's specification README and checker
