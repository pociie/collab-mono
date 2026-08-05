# EM4 P2-B2-C immediate consume final review

## Decision

`PASS-IMMEDIATE-CONSUME`

The first independent review returned because the implementation had comprehensive isolated tests
but no bounded test that composed the complete production transfer graph. A test-only remediation
added that real-path evidence to the existing terminal-lifetime integration suite. The same
reviewer then performed a fresh read-only re-review and accepted the slice.

## Accepted real-path evidence

The integration test composes:

- `InMemoryPromptRunShadowModeBindingRegistry`;
- exact run cancellation authority;
- transition authorizer;
- binding lifetime owner;
- continuation transfer coordinator;
- submission workflow; and
- the existing in-memory cancellation-session registry.

It proves:

- exact predecessor orchestrator, required sub-agent, and persisted successor identities;
- `issue -> reservation challenge -> authorize -> consume -> register -> start` order;
- the same handle moves to the successor and the predecessor attempt becomes stale;
- the successor attempt remains live under exactly one cancellation session;
- reserved execution uses zero ordinary seed/candidate/attach/discard edges;
- pre-consume rejection preserves the effective unbound successor path and abandons the
  predecessor; and
- post-consume registration failure cancels the successor without reviving the predecessor.

## Independent validation

- real-path integration: PASS, 1 file / 8 tests;
- focused re-review matrix: PASS, 129 tests;
- full Chat Gateway suite: PASS, 284 files / 1,140 tests;
- Chat Gateway typecheck, lint, and build: PASS;
- central governance fitness: PASS;
- touched-file Prettier and `git diff --check`: PASS;
- public/private surface scan: PASS.

## Boundary result

No Runtime, Conversation, React, transport, public DTO, package export, root configuration, or
governance allowlist changed. B2-C is complete. P2-B2 and cumulative P2-B still require the separate
`PASS-CONTINUATION-TRANSFER` review selected by the B2 synthesis.
