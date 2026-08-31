# functional-requirement-observation Governance

This Loop owns one bounded `functional-requirement-settlement-observation/v1` result and its local validation,
recovery, and settlement. Record terminal and unresolved resource states separately without inferring settlement from completion or acceptance.

It does not own inter-Loop ordering, runtime assignment, acceptance,
integration, lifecycle mutation, or provider effects. Those remain with the
composing Workflow and separately named owners.
