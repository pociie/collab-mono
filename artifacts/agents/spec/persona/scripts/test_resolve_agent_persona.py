#!/usr/bin/env python3

import importlib.util
import unittest
from pathlib import Path


MODULE_PATH = Path(__file__).with_name("resolve_agent_persona.py")
SPEC = importlib.util.spec_from_file_location("resolve_agent_persona", MODULE_PATH)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


def payload():
    return {
        "profilePersona": {
            "id": "agent-persona:example",
            "expression": {
                "stance": "outcome-oriented",
                "communicationStyle": "direct",
                "epistemicPosture": "preserve unknowns",
                "collaborationPosture": "structured handoff",
                "dissentPosture": "retain material dissent",
            },
            "initiativeGuidance": {"posture": "proactive_bounded"},
            "adaptation": {
                "allowedTaskNarrowing": ["communication_style", "focus_constraint"]
            },
            "mustNotImply": sorted(MODULE.REQUIRED_DISCLAIMERS),
        },
        "taskContext": {
            "objectiveRef": "objective:example",
            "successEvidenceRefs": ["evidence:success"],
            "protectedConstraintRefs": ["constraint:safety"],
            "personaNarrowing": {"communication_style": "concise"},
            "personaEvidenceRefs": ["evidence:task-style"],
            "materialChange": False,
        },
        "effectiveAgency": {
            "kind": "effective-agent-subject-resolution/v2",
            "objectiveRef": "objective:example",
        },
    }


class PersonaResolutionTest(unittest.TestCase):
    def test_qualified_narrowing(self):
        result = MODULE.resolve(payload())
        self.assertEqual(result["disposition"], "qualified")
        self.assertEqual(result["expression"]["communicationStyle"], "concise")

    def test_persona_must_bind_the_same_objective_subject(self):
        value = payload()
        value["effectiveAgency"]["objectiveRef"] = "objective:other"
        result = MODULE.resolve(value)
        self.assertEqual(result["disposition"], "hold")
        self.assertIn("persona_objective_subject_mismatch", result["findings"])

    def test_material_change_requires_a_signal_for_the_structural_owner(self):
        value = payload()
        value["taskContext"]["materialChange"] = True
        result = MODULE.resolve(value)
        self.assertEqual(result["disposition"], "require_context")
        self.assertIn("material_change_signal_missing", result["findings"])


if __name__ == "__main__":
    unittest.main()
