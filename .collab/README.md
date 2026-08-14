# Collab Runtime Projection

This root separates repository-visible execution evidence from local runtime
state.

## Tracked

- `artifacts/<work>/<run>/**`: sanitized, immutable, content-addressed
  instruction, composition, assignment, validation, delivery, notification,
  settlement, and improvement evidence.
- `memory/shared/**`: sanitized, portable workspace-memory projections that
  have passed publication review. They remain non-authoritative evidence and
  must preserve their source namespace.

Tracked artifacts may contain only opaque session/turn/agent refs. They must
not contain raw prompts, transcripts, private reasoning, credentials,
replayable approvals, terminal handles, absolute local paths, or mutable
provider locators. A tracked receipt is evidence, not execution or approval
authority.

## Runtime-private and ignored by default

- `memory/**` except `memory/shared/**`: active assignments, claims, callback
  resolution, retries, databases, settings, and provider/runtime locator
  mappings. The nested `memory/.gitignore` owns this allowlist.
- `session/**`: current local session checkpoints.
- `runtime/**` and `cache/**`: runtime implementation data.
- `archive/**`: local preservation that has not passed sanitized publication
  review.

Promote material from an ignored root only by creating a new sanitized artifact
bundle or a reviewed `memory/shared/**` projection. Never move or merge peer
memory into the active runtime root. A shared projection cannot grant runtime,
assignment, approval, or recovery authority.

## Trace

Each tracked run should resolve this chain without relying on a directory name:

```text
instruction/session/turn
  -> work-execution binding
  -> loop and agent assignment
  -> worktree and branch
  -> commit and pull-request delivery
  -> HITL, review-ready, completion, or stop receipt
```

Use
`artifacts/loop-architecture/package/runtime-artifact-bundle-contract/` and
`artifacts/loop-architecture/package/work-execution-binding-contract/` to
materialize and validate the records.
