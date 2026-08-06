# Implementation report

## Provider failure boundary

The OpenAI Images and Responses vision adapters now wrap fetch rejection as a
typed, retryable provider attempt. Retry is capped at three attempts. Terminal
projection uses only `provider-network-unavailable`,
`provider-network-timeout`, and bounded `attemptCount`. Raw socket messages and
endpoint detail are not projected.

## Authenticated browser evidence

The preview-host smoke can request a short-lived launch grant from the Admin
broker, consume it immediately at the tool provision endpoint, and open the
tool with the returned tab binding. The one-time provisioning token remains in
process memory only and is not printed or written.

The smoke also waits for the gallery's immutable terminal set and dispatches
semantic iframe pointer/click events without accidentally running the embedded
product action in selection mode.

## Preview semantics

`PreviewFrame` receives the selected target's editability explicitly. A target
declared `editable: false` remains visibly preview-only even when an older or
ancestor `selectedNodeId` is available.

## Operator copy

React now distinguishes development memory storage from the production
encrypted durable credential store and states that credentials are excluded
from browser storage, URLs, and tool arguments.

## Production browser session

The Admin browser session now uses a versioned HMAC-SHA256 value when a
deployment secret is configured. Production rejects unsigned, forged,
wrong-secret, and malformed cookies, adds the `Secure` attribute, and refuses
startup when the secret is absent or shorter than 32 UTF-8 bytes. Legacy plain
local-user cookies remain development-only.

Personal settings now require the exact signed browser owner or a Chat Gateway
service HMAC bound to timestamp, method, path, and user ID. Production has no
loopback-only bypass.

Credential rotation now verifies into a non-persisted prepared value, revokes
the previous Design Editor sessions and unused grants, and only then commits
the replacement to the vault. A revocation error leaves the old vault record
and never activates the prepared key.

Legacy raw API keys are captured into the vault and then removed from the
durable personal-settings record and generated runtime profile. The persisted
model-auth normalizer no longer carries an existing raw key forward.

## Preview switch and comparison session

Style, image, and recipe switches now reset the previous host preview and clear
or stale its history/candidates before applying the next candidate. A style
preview whose durable MCP record fails is rolled back; if that rollback also
fails, a dirty reversible history entry remains visible.

The gallery preserves its frozen target metadata and terminal concept set while
the live comparison tray owns the same session. Closing and reopening the modal
therefore cannot silently recapture later props. Exact renderer/runtime
baseline receipt capture remains a later slice.
