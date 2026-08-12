---
name: github-issue-planning-loop-operation
description: Use when project instructions require creating follow-up GitHub issues, reclassifying an existing backlog, assigning the category label, Issue Type, typed Project Fields, or native relationships, curating docs/reference material, or preparing an executable handoff for a later session.
---

# GitHub Issue Planning Loop Operation

## Use This Skill When

- a project request should become one or more follow-up issues;
- existing issues need category label, Type, Project Field, or relationship
  reconciliation;
- an issue contains research but no clear executable outcome;
- a later session needs a durable, sanitized execution brief;
- related issues and parallel lanes must be selected before orchestration.

## Procedure

1. Read the issue operations runbook, issue-planning protocol, harness hook
   contract, and current GitHub work-item hook set.
2. Snapshot provider issues, Types, labels, relationships, PRs, and unavailable
   fields without mutating them.
3. Reconcile duplicates, supersession, merged predecessors, candidate/PR state,
   and stale blockers.
4. Record the `pre-context-discovery` report-only receipt, apply Knowledge
   Discovery, and curate only the authoritative current sources
   needed for the outcome. Compose `knowledge-context/v1`; when reusable
   material must outlive the issue body, propose and validate a knowledge
   change set for the selected store (`docs/reference/**` in this project).
5. Select one category label and matching GitHub Type, typed Project Fields,
   native relationships, one outcome, and one next bounded action.
6. Complete the managed handoff block with a sanitized execution brief,
   environment, entry gate, stop conditions, validation, completion evidence,
   and promotion boundary.
7. Validate the issue independently. Keep blocked items blocked and roadmaps
   non-executable until a child phase contract is selected.
8. Resolve `pre-provider-reconciliation` before separately authorized provider
   mutation. Create or update idempotently through the provider adapter, then
   re-read and resolve `post-provider-reconciliation` against the resulting
   graph.
9. Report the hook receipt refs, next ready work, and every remaining blocker
   or unavailable field.
10. When a work-item standardization shadow pilot is requested, read the
    shadow-pilot protocol and validate a fresh `github-shadow-pilot-record/v1`.
    Accept a truthful `pre_entry` record without treating it as executable;
    select a payload or create a writer Task only after the predecessor,
    mainline, review, settlement, hook-set, and intake gates pass.

## Required References

- `../../../../../loop-architecture/core/github-work-item-governance.md`
- `../../../../../loop-architecture/package/github-work-item-contract/README.md`
- `../../../../../loop-architecture/core/knowledge-governance.md`
- `../../../../../loop-architecture/package/knowledge-context-contract/README.md`
- `../../../../../loop-architecture/package/harness-engineering/references/harness-pre-post-hook-contract.md`
- `../../hooks/github-work-item-hook-set.json`
- `../../references/github-shadow-pilot-protocol.md`
- `../../schemas/github-shadow-pilot-record.schema.json`
- `../../../../../../docs/operations/github-issue-operations.md`
- `../../../../../../docs/reference/README.md`
- `references/issue-planning-protocol.md`

## Guardrails

- GitHub state is durable intent, not live execution or source authority.
- Hook state is lifecycle evidence, not provider mutation, acceptance, merge,
  or runtime activation authority.
- A PostHook may reconcile or fence a successor but cannot claim to prevent,
  rewrite, or roll back an already produced effect.
- Do not duplicate an existing outcome to obtain a cleaner prompt.
- Do not hide research, requirements, or prompts in provider-only session state.
- Do not treat a wiki page, search rank, or context packet as execution or
  publication authority.
- Do not store raw prompts, private reasoning, secrets, unredacted output,
  personal data, or replayable authority.
- Do not mark a blocker resolved from issue age, worker completion, or checkbox
  state.
- Do not dispatch source work from an epic or multi-phase roadmap.
- Do not turn a valid pre-entry pilot record into Phase 40 activation or
  completion.
- Do not select a new-form pilot payload before the form is verified on the
  default branch.
- Stop on contradictory ownership, unknown external effects, circular
  dependency, or material priority disagreement.
