# Legacy Reference Projection Migration And Independent Review

## Knowledge Identity

- Knowledge ID: `knowledge:operation:legacy-reference-projection-migration-review`
- Knowledge type: `procedure`
- Status: `draft`
- Scope: `legacy docs/reference publication surfaces that predate the current Projection, Verification, and Execution Context contract`
- Owners: `unassigned; required capability roles are documentation governance owner plus knowledge, privacy, and architecture reviewers`
- Tags: `reference, projection, verification, migration, provenance, privacy, independent-review`
- Last reviewed: `2026-08-20`
- Review cadence: `on publication-contract change or before each migration batch`
- Content revision: `candidate-v2 manifest; independent re-review pending`
- Reuse role: `migration classification, evidence-preserving rewrite procedure, and independent-review protocol`

## Summary

This procedure migrates a legacy reference page without pretending that a
missing modern section makes the page false or that adding a heading verifies
its claims. It separates compatibility publication, candidate transformation,
author pre-review, independent review, and phase acceptance.

## Scope And Applicability

Use this procedure when a `docs/reference/**` page lacks one or more current
publication surfaces such as `Verification Record`, `Projection Binding`, or
`Execution-context Boundary`. It applies only to non-runtime documentation
changes. It does not authorize source-code, provider, corpus, manifest,
workspace-memory, deployment, or live retrieval changes.

A page is eligible for direct migration only when its content owner, project
purpose, source revisions, applicability boundary, and non-authority boundary
can be recovered without inference. Otherwise retain the warning and assign a
typed blocker.

## Knowledge Claims

| Claim ID                         | Epistemic kind                 | Reusable roles        | Statement                                                                                                                                                      | Confidence | Source refs                                                                 |
| -------------------------------- | ------------------------------ | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------------------------------------------------------------------- |
| `claim:legacy-gap-is-debt`       | `project-observation`          | risk, constraint      | A missing modern publication section is migration debt; it is not by itself evidence that the legacy claims are false or verified.                             | high       | `source:reference-fitness`, `source:gate-policy`                            |
| `claim:revision-is-identity`     | `external-standard`            | rule, rationale       | Material versions, derivations, and invalidations need distinct identities and explicit provenance relations instead of silent in-place equivalence.           | high       | `source:w3c-prov-o`, `source:w3c-prov-constraints`                          |
| `claim:no-placeholder-assurance` | `derived`                      | constraint, procedure | A migration must not manufacture reviewer identity, acceptance, freshness, applicability, or source authority merely to satisfy a structural heading.          | high       | `source:phase-gate`, `source:nist-ai-rmf-genai`, `source:reference-policy`  |
| `claim:retrieval-is-untrusted`   | `external-guidance`            | risk, constraint      | Retrieved content remains untrusted evidence; source allowlisting, integrity, access metadata, and deletion or tombstone propagation remain separate controls. | high       | `source:owasp-rag-security`                                                 |
| `claim:agent-channels-differ`    | `external-product-observation` | interface, constraint | Codex instruction discovery and managed-worktree file inclusion are separate channels; file availability does not prove discovery, use, or acceptance.         | high       | `source:openai-agents-md`, `source:openai-worktrees`                        |
| `claim:risk-batched-migration`   | `derived`                      | procedure, decision   | Migration should be batched by owner/source recoverability and impact, with exact-candidate independent review before acceptance.                              | high       | `source:reference-fitness`, `source:phase-gate`, `source:nist-ai-rmf-genai` |

## Sources And Provenance

Candidate-local rows bind the exact entry digests in the candidate-v2 manifest.
Base-only rows bind commit `3654f42ee903f703cd3b08aa76855ce5a88cd6c9`.

| Source ID                     | Authority        | Locator                                                                                                                  | Revision or observation                                                                 | Supports                                                         | Limitations                                                        |
| ----------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------ |
| `source:reference-fitness`    | owner-document   | `governance/documentation/reference-knowledge-fitness.mjs`                                                               | candidate-v2 SHA-256 `aca604fb3d2b200564eb0726531f265dd6fbef45ad5cb29d0320105e5f6e0505` | `claim:legacy-gap-is-debt`, `claim:risk-batched-migration`       | Structural headings do not establish semantic truth.               |
| `source:gate-policy`          | owner-document   | `artifacts/agent-loop/execution-preparation/context-resolution/policy/knowledge-repository-gate.policy.json`                                              | candidate-v2 SHA-256 `71151b848e6fe60ca633bca4978605b3076720a09202a3e820a53b6139b424f5` | `claim:legacy-gap-is-debt`, `claim:no-placeholder-assurance`     | Candidate policy has no acceptance effect.                         |
| `source:phase-gate`           | owner-document   | `artifacts/gates/phase-acceptance/phase-acceptance-gate-governance.md`                                                   | base commit `3654f42ee903f703cd3b08aa76855ce5a88cd6c9`                                  | `claim:no-placeholder-assurance`, `claim:risk-batched-migration` | Governs phase acceptance, not claim correctness by itself.         |
| `source:reference-policy`     | owner-document   | `docs/reference/README.md`                                                                                               | candidate-v2 SHA-256 `a6bf1325b3f463b9b208e94cc9d86a06f50e8ed9adaba380a94e94c3d6598266` | `claim:no-placeholder-assurance`                                 | Project-local publication contract.                                |
| `source:w3c-prov-o`           | primary-external | `https://www.w3.org/TR/prov-o/`                                                                                          | W3C Recommendation, observed 2026-08-20                                                 | `claim:revision-is-identity`                                     | Vocabulary guidance; project records remain project-owned.         |
| `source:w3c-prov-constraints` | primary-external | `https://www.w3.org/TR/prov-constraints/`                                                                                | W3C Recommendation, observed 2026-08-20                                                 | `claim:revision-is-identity`                                     | Constraint model is not adopted wholesale.                         |
| `source:nist-ai-rmf-genai`    | primary-external | `https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence` | NIST AI 600-1, observed 2026-08-20                                                      | `claim:no-placeholder-assurance`, `claim:risk-batched-migration` | Voluntary risk guidance; it grants no project authority.           |
| `source:owasp-rag-security`   | primary-external | `https://cheatsheetseries.owasp.org/cheatsheets/RAG_Security_Cheat_Sheet.html`                                           | observed 2026-08-20                                                                     | `claim:retrieval-is-untrusted`                                   | Security guidance does not determine project applicability.        |
| `source:openai-agents-md`     | primary-external | `https://learn.chatgpt.com/docs/agent-configuration/agents-md`                                                           | observed 2026-08-20                                                                     | `claim:agent-channels-differ`                                    | Product behavior may change; refresh before material use.          |
| `source:openai-worktrees`     | primary-external | `https://learn.chatgpt.com/docs/environments/git-worktrees`                                                              | observed 2026-08-20                                                                     | `claim:agent-channels-differ`                                    | Applies to Codex managed local worktrees, not every agent runtime. |

## Migration Classification

Classify each page before editing:

1. `direct-candidate`: owner and authoritative source rows exist, and the
   missing sections can be derived without changing claim meaning.
2. `source-review-required`: owner exists but source applicability, freshness,
   or project-purpose binding needs review before rewriting.
3. `owner-source-recovery-required`: owner or authoritative source identity is
   absent; retain the warning until recovered.
4. `quarantine-candidate`: privacy, contradiction, copied ownership, or
   authority ambiguity makes continued publication unsafe.

The classification is a migration disposition, not a verification decision.

## Migration Procedure

1. Freeze or name the candidate subject and record the legacy gaps exactly.
2. Recover owner, purpose, source revisions, applicability, conflicts,
   freshness, privacy class, and invalidation triggers.
3. Add `Projection Binding` only when the project consumer/use and source
   snapshot can be stated. Keep provider, endpoint, query mode, corpus
   workspace, runtime handle, prompt, transcript, secret, and absolute local
   path out of the Projection.
4. Add `Verification Record` with the evidence that actually exists. Use
   `revise` and name independent review as pending when no eligible distinct
   reviewer has accepted the exact candidate.
5. Add `Execution-context Boundary` to distinguish available, discovered,
   retrieved, selected, delivered, applied, and accepted states. State
   `authorityEffect: none`.
6. Preserve unknowns and conflicting claims. Do not convert a derived
   inference into a source fact.
7. Run structural checks, author pre-review, then freeze the exact candidate
   for independent knowledge, privacy, and architecture review.
8. Publish or transition only through the repository's separate owner and
   phase decisions.

## Independent Review Protocol

The author may perform a pre-review for completeness, source correlation,
privacy leakage, boundary leakage, and checker results. That review is not
independent acceptance.

An independent review record must bind the exact subject digest, policy and
checker revisions, reviewer eligibility, lens, decision, findings, residual
uncertainty, and limitations. The knowledge lens checks claim/source and
applicability; privacy checks sensitive and runtime-private material;
architecture checks artifact/reference/plan ownership and domain versus
adapter language. A rejected, narrowed, or unavailable review remains visible
and cannot be replaced by author attestation or a passing checker.

## Verification Record

- Decision: `revise`
- Verified by: `author pre-review only; distinct knowledge, privacy, and architecture reviewer assignments are unassigned`
- Method: `repository inspection, external primary-source correlation, migration risk classification, and structural contract comparison`
- Residual uncertainty: `the procedure and first migration batch are unaccepted until an exact candidate is frozen and independently reviewed`

## Transformation And Evaluation

This page normalizes project rules and external guidance into a project-local
procedure. The transformation is lossy: it does not import external vocabulary
or controls wholesale. Evaluation requires zero fabricated owners, sources,
reviewers, or acceptance decisions; preserved legacy warnings for ineligible
pages; and explicit independent-review status.

## Relationships

- `knowledge:operation:knowledge-catalog-corpus-lifecycle`
- `knowledge:operation:knowledge-projection-contextualization`
- `knowledge:ai:rag-knowledge-system-lifecycle`
- `docs/reference/systems/project-knowledge-repository-gates.md`
- `docs/plan/agent-operation/project-knowledge-operation-hardening/`

## Retrieval Cues

Legacy reference warnings, Projection migration, Verification Record,
Execution-context Boundary, migration debt, independent knowledge review,
privacy review, architecture review, exact candidate.

## Unknowns And Conflicts

- A current legacy page may remain operationally useful while its modern
  migration candidate has a `revise` verification decision.
- Reviewer eligibility and availability are not established by this page.
- External guidance does not settle project ownership or acceptance.

## Invalidation And Refresh

Refresh when the reference template, fitness checker, gate policy, phase
transition rules, Codex instruction/worktree behavior, or security guidance
changes. Reclassify a page when its owner or source evidence is recovered.

## Non-Authority Boundary

This procedure and any author pre-review grant no publication, phase,
acceptance, execution, merge, runtime, provider, corpus, or external-effect
authority.

## Change History

- 2026-08-20: created the evidence-preserving migration and independent-review
  procedure from the 64-field legacy baseline and current external guidance.
