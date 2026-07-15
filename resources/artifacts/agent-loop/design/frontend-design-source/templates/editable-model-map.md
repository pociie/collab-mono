# Editable Model Map: <surface-id>

## Surface

| Field | Value |
|---|---|
| Surface | `<surface-id>` |
| Route / URL | `<route-or-url>` |
| Adapter | `<adapter-id>` |

## Editable Nodes

| Node | Selector | Contract | Readiness | Notes |
|---|---|---|---|---|
| `<node-id>` | `[data-component='<id>']` | `<contract-id>` | documented | `<notes>` |

## Property Exposure

| Node | Property | User Label | Control | Source Apply |
|---|---|---|---|---|
| `<node-id>` | `<property>` | `<label>` | `<control>` | blocked |

## Hidden Internal Fields

These fields may be used by tools but should not appear as ordinary design UI:

- contract ids
- taxonomy ids
- adapter ids
- data-slot names
- validation command ids

## Validation

| Check | Owner | Status |
|---|---|---|
| selector coverage | frontend-design-source | planned |
| live preview | design editor tool | planned |
| visual measurement | visual-parity-remediation | planned |
