# Phase 14 Exact Structural Approval Context

## objective

Close the remaining integrity gaps between a mapped component-recipe
candidate, persisted candidate plan, work packet, merge proposal, merge
approval, source-apply packet, and the registered structural writer.

## selected_write_scope

- component-recipe candidate and plan schemas
- shared component-recipe artifact validation
- candidate work-packet export validation
- exact merge-approval metadata and partition validation
- registered operation merge provenance
- final source-writer provenance revalidation
- negative contract tests, dry-run, browser smoke, and repository validation

## safety

- no source apply command used `--apply`
- no browser source-mutation or approval action was added
- merge approval remains non-writing and requires a separate explicit apply
- the final writer recomputes registered operation identity before planning
- no paid image-provider or vision-critic request was executed
