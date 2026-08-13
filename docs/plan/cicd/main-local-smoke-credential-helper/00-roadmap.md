# Main Local Smoke Credential Helper Roadmap

## Objective

Prevent the macOS local Woodpecker smoke runner from persisting or blocking on
the host Git credential helper while it uses the job-scoped GitHub token.

## Selected Phase

- [10 - Non-persistent Git authentication](phases/10-non-persistent-git-authentication.md)

This is a one-phase repair for the post-merge `main` smoke incident observed in
pipeline 119. It does not change repository permissions, token scope, service
runtime configuration, or the merge authorization policy.

## Completion

The phase completes only when the workflow validator proves that every
authenticated fetch or clone disables configured credential helpers, focused
validation passes, and the exact PR candidate passes Woodpecker before merge.
