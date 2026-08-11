# Semantic Contribution Reconciliation Report

## Integration Candidate

- Record:
- Repository and base commit:
- Integration branch and candidate commit:
- Pull request:
- Integration owner:
- Readiness state:

## Discovery Scope

- Active lineage:
- Same-issue or same-plan worktrees outside lineage:
- Dirty, interrupted, orphaned, or retained contributions:
- Discovery evidence:

## Contribution Matrix

| Contribution | Source commits | Problem and accepted intent | Disposition | Target implementation | Validation | Residual risk |
| ------------ | -------------- | --------------------------- | ----------- | --------------------- | ---------- | ------------- |

## Invariant Mapping

| Invariant | Source evidence | Target state | Target symbols or decisions | Validation evidence |
| --------- | --------------- | ------------ | --------------------------- | ------------------- |

## Conflict Decisions

Record textual, structural, semantic, contract, and validation conflicts. State
which current architecture boundary was preserved, which orthogonal behavior
was unioned, and which semantic delta was ported.

## Deferred, Rejected, Or Unresolved Work

Name the decision or follow-up owner. A bare `skip` is not a disposition.

## Pull Request Projection

Summarize source-to-target mappings, validations, and remaining risk for the
pull-request body. The PR projection references this record and does not replace
it.
