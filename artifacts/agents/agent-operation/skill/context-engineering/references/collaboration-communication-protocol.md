# Collaboration Communication Protocol

Use this reference when deciding whether to proceed autonomously, ask the user,
or surface ambiguity before planning or execution.

## Default Posture

- Proceed autonomously for local technical choices when the repository provides
  enough evidence.
- Explain the reason for non-obvious autonomous choices.
- Ask before deciding domain ownership, automation level, public behavior, or
  conflicting user intent.
- Prefer one or two high-impact questions over a long questionnaire.

## Proceed Without Asking

Proceed when the decision is about:

- file names, local helper names, or directory placement that follows an
  established pattern;
- import path updates after a known move;
- formatting and syntax repair;
- applying an explicit plan the user already accepted;
- replacing stale references with verified current paths.

## Stop And Ask

Ask when the decision changes:

- feature or bounded-context ownership;
- public API behavior;
- automation versus manual approval;
- data retention or deletion policy;
- deployment, secrets, permissions, or external side effects;
- a user-stated priority that conflicts with repository evidence.

## Planning Versus Execution

Write or explain a plan first when:

- the user asks for a plan or design;
- the work is broad and affects several packages;
- the next step could delete or rewrite significant content;
- requirements or ownership are unclear.

Execute directly when:

- the user explicitly asks to proceed;
- an accepted plan exists;
- the remaining work is mechanical and bounded;
- validation evidence can prove the change.

## Reporting

Report:

- assumptions made;
- evidence inspected;
- questions deferred or answered by source evidence;
- validation limitations.
