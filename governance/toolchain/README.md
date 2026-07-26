# Governance Toolchain

This directory owns project-local governance policy tools.

The governance policy tooling scripts are split by responsibility:

- `governance/toolchain/governance-policy-tool-paths.mjs`: fixed binary path helpers.
- `governance/toolchain/install-governance-policy-tools.mjs`: installer and tool verification.
- `governance/ci/run-governance-policy-tooling.mjs`: local/Woodpecker governance policy runner.
- `governance/ci/validate-governance-policy-tooling.mjs`: policy tooling evidence validator.

The fixed binary locations are:

```text
governance/toolchain/openssf-scorecard/bin/scorecard
governance/toolchain/opa/bin/opa
```

Downloaded binaries are intentionally ignored by git. The installer records
installation provenance in `.tmp/governance/tool-installation-report.json`.

Reports remain under `.tmp/governance/**`; this directory only fixes where the
tool binaries live so local and Woodpecker governance runs use the same
toolchain contract.
