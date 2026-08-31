# Phase 10 — Framework Qualification And Evidence Freeze

## Goal

Qualify the smallest executable framework composition before creating a large
Workset. Through the separate Engineering Workset Simulation Loop, reproduce
the required Harbor, Reward Kit and Luna adapter capabilities locally; keep
Inspect and OpenEvals optional until a demonstrated need exists.
Qualification targets an isolated Artifact-aware evaluation agent and does not
touch Agent Runtime, Chat Gateway or another product runtime component.

Harbor qualification, task operation, and cleanup belong to the Simulation
Loop's Harbor adapter. They are not reusable Artifact or Loop Architecture
responsibilities.

## Inputs

- `knowledge:source:agent-engineering-workset-evaluation-frameworks`;
- official framework and OpenAI documentation observed at execution time;
- local Harbor execution, sandbox, credential, privacy and budget owners;
- one inert no-effect engineering task and verifier.

## Allowed Change

- pin framework and adapter versions in a bounded evaluation environment;
- create local capability profiles and qualification fixtures;
- implement an inert custom-agent handshake only when required to reproduce a
  documented Artifact-workspace capability;
- record account/provider limits without credentials or identifiers.

Do not create the full Workset, enable large parallel runs, change Loop
Architecture, or claim framework adoption.

## Required Checks

1. reproduce Harbor task materialization and one isolated trial;
2. prove whether protected verifier files are invisible to the candidate;
3. reproduce independent Reward Kit criteria and raw result export;
4. invoke `gpt-5.6-luna` with at least `low` and `medium` in an inert case;
5. record model id, available snapshot or alias, response metadata, usage,
   latency and error form;
6. qualify custom-agent output collection and run-private deletion;
7. determine whether Inspect and OpenEvals solve a remaining requirement that
   Harbor/Reward Kit cannot meet in the pilot.

## Deliverables

- version/digest-bound capability qualification record;
- inert task and verifier parity evidence;
- privacy and separate-verifier result;
- accepted/rejected/deferred framework capability matrix;
- budget, quota, rollback and deletion boundaries;
- Phase 20 handoff or typed `require_context`.

## Acceptance

The phase is eligible to hand off only when local evidence reproduces the
minimum Harbor task, isolated verifier, custom agent, structured evidence and
Luna usage path. A documentation claim without local reproduction is
`unavailable`.

## Validation

- execute the inert task twice and compare normalized outputs;
- scan tracked and generated evidence for prompt, secret and hidden-oracle
  leakage;
- destroy the run-private task directory and reconcile remaining resources;
- independently review capability and limitation claims.

## Stop And Rollback

Stop on missing credential authority, verifier leakage, unsupported model
access, unbounded cost, incompatible licenses, non-reproducible task packaging,
or inability to delete private material. Remove only the bounded evaluation
environment and preserve sanitized failure evidence.
