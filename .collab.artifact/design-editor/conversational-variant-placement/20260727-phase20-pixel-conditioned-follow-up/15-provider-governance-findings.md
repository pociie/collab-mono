# Phase 20 Provider Governance Findings

- Unconditioned candidates use `/v1/images/generations` JSON.
- Conditioned candidates use `/v1/images/edits` multipart `image[]`.
- Reference-image capability is declared only when a run-artifact resolver is
  configured.
- Maximum references are four PNG files and 25 MiB total per candidate.
- Actual bytes are re-read and matched against pinned byte length, SHA-256, PNG
  dimensions, and MIME immediately before constructing FormData.
- Stale hash and symlink escape tests produce zero provider calls.
- Transactional cost/quota authorization remains before provider `start`.
- The operator-supplied per-candidate estimate must include reference-image
  input cost. No repository pricing guess or paid request was made.
