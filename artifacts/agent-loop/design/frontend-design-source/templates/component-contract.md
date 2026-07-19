# Component Contract: <component-id>

## Identity

| Field | Value |
|---|---|
| Label | `<label>` |
| Group | `<group>` |
| Selector | `[data-component='<component-id>']` |
| Source Files | `<paths>` |

## Anatomy

| Subpart | Selector | Required | Role |
|---|---|---:|---|
| `<subpart>` | `[data-slot='<subpart>']` | yes | `<role>` |

## Information Slots

| Slot | Value Policy | Reading Order | Notes |
|---|---|---:|---|
| `<slot>` | `dynamic` | 0 | `<notes>` |

## Layout Contract

- Region:
- Density:
- Scroll policy:
- Responsive notes:

## Visual Token Roles

| Role | Token Category | Notes |
|---|---|---|
| `<role>` | `<color/typography/spacing/radius/elevation>` | `<notes>` |

## Interaction States

| State | Required | Notes |
|---|---:|---|
| default | yes | `<notes>` |

## Editable Properties

| Property | Kind | Preview Support | Source Apply Support | Validation |
|---|---|---|---|---|
| `<property>` | `<token/layout/slot/state>` | planned | planned | planned |

## Dynamic Data Policy

- Exact values required: `false`
- Mask or variable slots:
  - `<slot>`
