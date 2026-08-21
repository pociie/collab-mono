# Non-runtime Candidate V1 Independent Review Results

## Review Identity

- Candidate: `project-knowledge-operation/non-runtime-candidate-v1`
- Base commit: `3654f42ee903f703cd3b08aa76855ce5a88cd6c9`
- Subject files: `74`
- Manifest SHA-256: `fbd15b57bcde356a6e7c13f0ad28a0379926c38204b1d87568f678714ce462b2`
- Orca Run: `run_b3910c24007e`
- Final decision: `revise`
- Authority effect: `none`
- Runtime effect: `none`

All three accepted review reports verified the manifest digest and every listed
file checksum. Reviewers made no file changes and issued no phase, publication,
acceptance, runtime, or external-effect decision.

## Reviewer Records

| Lens         | Task / Dispatch                          | Runtime correlation                                    | Decision | Settlement             |
| ------------ | ---------------------------------------- | ------------------------------------------------------ | -------- | ---------------------- |
| knowledge    | `task_0e606b24bab8` / `ctx_ebf4744c9def` | fresh Codex session                                    | `revise` | completed and released |
| privacy      | `task_ecb310626395` / `ctx_caa8e7a0d8bf` | fresh Codex retry after unavailable Claude/Grok launch | `revise` | completed and released |
| architecture | `task_4940a2473506` / `ctx_6ff559343d14` | separate fresh Codex session                           | `revise` | completed and released |

The privacy review first attempted Claude, but its OAuth token was expired. A
Grok retry was unavailable because the executable was not installed. Those
attempts produced no review result. All accepted reviews therefore share a
provider/model family and are runtime-independent but model-correlated; this is
a residual assurance limitation.

## Findings

| Finding        | Severity | Lens         | Subject                                    | Required correction                                                                                                                    |
| -------------- | -------- | ------------ | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `PKO-KNOW-001` | high     | knowledge    | migrated external-tool Verification Record | replace unsupported inherited acceptance with `revise` unless an exact prior eligible review receipt is bound                          |
| `PKO-KNOW-002` | high     | knowledge    | context-assessment conflict policy         | enforce `block_material` for every unresolved material conflict, not only status `blocked`                                             |
| `PKO-KNOW-003` | high     | knowledge    | accepted consumption receipt               | bind exact accepted subject, decision digest, owner/assurance identity, and authority policy instead of an `acceptance:` string prefix |
| `PKO-KNOW-004` | high     | knowledge    | store Projection checker                   | validate all portable record kinds and nested values; schema and semantic checks must not leave provider-private fields open           |
| `PKO-KNOW-005` | medium   | knowledge    | source revisions and freshness observation | bind candidate source digests and replace or explicitly limit the non-reproducible mtime count                                         |
| `PKO-KNOW-006` | medium   | knowledge    | owner/reviewer metadata                    | map durable stewardship to an owner source or mark it unassigned; capability labels must not look like live assignments                |
| `PRIV-NRC-001` | high     | privacy      | source sensitivity versus corpus access    | reject restricted/confidential source projection under a public access policy                                                          |
| `PRIV-NRC-002` | high     | privacy      | tombstone propagation                      | reject retained corpus items for tombstoned sources and inconsistent sync observations                                                 |
| `PRIV-NRC-003` | high     | privacy      | portable-value scanning                    | scan sensitive/provider values and POSIX local paths recursively, not only forbidden key names or `/Users` paths                       |
| `PRIV-NRC-004` | medium   | privacy      | runtime-memory consumption                 | require source-namespaced workspace-memory binding and Projection provenance                                                           |
| `ARCH-PKO-001` | high     | architecture | portable identifiers and locators          | reject provider/query-mode/endpoint/workspace semantics embedded in `sourceRef`, `locator`, or adapter receipt values                  |
| `ARCH-PKO-002` | low      | architecture | plan evidence                              | keep coexisting Phase 35/37/40 outputs explicitly classified as prework, never transition or ordered-execution evidence                |

## Confirmed Positive Evidence

- The 22-page/64-field baseline and 8-page/15-field Batch A reduction were
  independently reproduced; 49 warnings remain visible.
- Reusable knowledge, project Projection, historical plan, derived corpus, and
  runtime memory are represented as distinct stores and lifecycles.
- The roadmap has seven planned phases, no selected phase, and correct
  `35 -> 37 -> 40` predecessor/successor links.
- No actual secret, credential, prompt/transcript, private reasoning, personal
  absolute path, mutable runtime handle, replayable approval, runtime source
  edit, or authority grant was found in candidate v1.

## Disposition And Wake Condition

Candidate v1 is retained as rejected review evidence. It may not be promoted or
accepted. A successor wakes independent review only after all high findings and
the applicable medium findings have deterministic regression evidence, a new
content-addressed manifest, and zero unreviewed subject drift.

This record does not select Phase 37 or authorize a transition. Phase documents
remain `planned`.
