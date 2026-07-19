# CI/CD Configuration

This directory owns repository CI/CD configuration and operator scripts.

Root `package.json` exposes only durable CI/CD entrypoints such as Woodpecker
validation, coverage readiness, representative local smoke commands, Woodpecker
operator commands, and Vercel env validation. Profile-specific report paths,
cleanup variants, deploy report validation, and one-off migration commands are
owned here as direct `node config/cicd/scripts/**` or
`node config/deploy/scripts/**` calls.

Canonical script entrypoints live under `config/cicd/scripts/**`:

- `core`: shared CI command runners and readiness primitives;
- `local-smoke`: local service lifecycle, local smoke execution, and readiness
  audits;
- `remote-cache`: Turborepo remote cache validation;
- `report-validation`: CI/CD report contract validation;
- `reports`: durable CI/CD evidence reports;
- `security-evidence`: security preflight checks used by CI/CD;
- `vercel`: Vercel env and Woodpecker gateway validation helpers;
- `woodpecker`: Woodpecker workflow, server, agent, repository, and GitHub
  status operation;
- `woodpecker-secrets`: Woodpecker repository secret manifest validation and
  Vercel-backed sync triggering.

Committed non-secret defaults live in `config/cicd/env/**`. Secret values must
stay in provider secrets, ignored local env files, or another operator-controlled
secret source.

Woodpecker operation files live in `config/cicd/woodpecker/**`. The optional
local operator file is `config/cicd/woodpecker/woodpecker.env`, which is ignored
by git.

Deployment target descriptors stay under `config/deploy/targets/**`, and deploy
execution scripts stay under `config/deploy/scripts/**`.
