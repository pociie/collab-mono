# Phase 10 - Non-persistent Git Authentication

## Incident Fingerprint

Pipeline 119 reached the stable deployment checkout after all ordinary `main`
checks succeeded. Its authenticated `git fetch` invoked the host-wide
`osxkeychain` helper with the `store` operation and remained blocked. The
job-scoped token was already available through `GIT_ASKPASS`; credential
persistence was unnecessary and violated the intended ephemeral boundary.

## Scope

- Add an empty command-local `credential.helper` override to all three
  authenticated Git operations in `.woodpecker/main-local-smoke.yml`.
- Extend the workflow validator so the initial fetch, optional clone and stable
  deployment fetch must all retain that override.
- Preserve `GIT_ASKPASS`, `GIT_TERMINAL_PROMPT=0`, token scope, repository URL,
  exact SHA checkout and stable deployment behavior.

## Validation

1. Run `node config/cicd/scripts/woodpecker/validate-woodpecker-workflows.mjs`.
2. Parse the workflow with the repository's existing YAML validation path.
3. Run `npm run fitness`, `npm run typecheck` and `git diff --check`.
4. Require all exact-head push and pull-request Woodpecker workflows to pass.
5. After merge, require the `main` smoke checkout to finish without invoking a
   persistent credential helper.

## Stop Conditions

Stop if authentication begins depending on a persisted credential, the exact
SHA is no longer checked out, a token is printed or stored in repository
state, or the same helper-block fingerprint repeats after this candidate.
