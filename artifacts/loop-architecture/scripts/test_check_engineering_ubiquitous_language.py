#!/usr/bin/env python3

import copy
import importlib.util
import json
import unittest
from pathlib import Path

SCRIPT = Path(__file__).with_name("check_engineering_ubiquitous_language.py")
SPEC = importlib.util.spec_from_file_location("language_check", SCRIPT)
assert SPEC and SPEC.loader
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class LanguageCheckTest(unittest.TestCase):
    def catalog(self):
        return json.loads(MODULE.CATALOG.read_text(encoding="utf-8"))

    def test_catalog_is_consistent(self):
        self.assertEqual([], MODULE.check(self.catalog()))

    def test_duplicate_term_is_rejected(self):
        value = self.catalog()
        value["terms"].append(copy.deepcopy(value["terms"][0]))
        self.assertTrue(any("duplicate" in issue for issue in MODULE.check(value)))

    def test_unknown_mapping_is_rejected(self):
        value = self.catalog()
        value["providerMappings"][0]["canonical"] = "unknown"
        self.assertTrue(any("mapping" in issue for issue in MODULE.check(value)))


if __name__ == "__main__":
    unittest.main()
