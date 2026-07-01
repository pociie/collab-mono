# Formatting Configuration

This directory owns workspace-wide Prettier policy.

The repository root keeps `prettier.config.js` as the discovery entrypoint used by
Prettier, editors, and package scripts. The root file delegates to
`@collab/config/formatting`.

`config/formatting/prettierignore` records the canonical ignore policy.

Use `node config/formatting/run-prettier.mjs` from root package scripts, or the
relative path to this runner from workspace package scripts, instead of calling
`prettier` directly. The wrapper pins both `--config` and `--ignore-path`, so
root and workspace package scripts use the same formatting standard.
