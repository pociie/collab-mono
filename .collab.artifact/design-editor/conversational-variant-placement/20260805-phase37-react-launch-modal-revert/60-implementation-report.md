# Phase 37 Implementation Report

## Authenticated React launch

The reusable React browser smoke installs and opens Design Editor from the
settings modal. The temporary Admin broker resolves the redacted authenticated
connection for `local.design`, pins the account catalog revision and selected
`gpt-5.6-sol` model, issues a single-use grant, and provisions the dedicated
Design Editor origin. The session binding is removed from the address bar and
kept in tab-scoped session storage. No provider credential or provisioning token
is written to the report.

## Gallery accessibility and visual-system coverage

The gallery dialog now explicitly cycles focus across its visible enabled
controls. Shift+Tab from the first focusable control no longer escapes the
dialog, Escape returns focus to the opener, and the modal remains within a
390x844 viewport without horizontal overflow. Gallery, placement, feedback,
status, and live comparison surfaces are checked across the 33 supported
display-system theme/font combinations.

## Reversible image preview

The preview-host semantic target selector now includes `img` and `picture`,
matching the existing image target classification. A semantic image nested in
an editable component therefore receives an instance selector, its editable
root/node identity, and `targetKind: image`.

The authenticated edit-mode smoke inserts an ephemeral image only into the
Observer runtime DOM, selects it through the host event contract, applies an
asset replacement, and reverts only that history entry. No fixture image is
added to the Observer source. The smoke also separates the prepared MCP artifact
run from the report run so it does not manufacture a missing approval artifact.
