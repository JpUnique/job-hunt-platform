"""Parity with the TypeScript truth check, on the golden cases."""

import ast
import json
from pathlib import Path

import pytest

from app.profile.schema import parse_profile
from app.tailor.plan import TailorPlan
from app.truth.check import check_plan
from app.truth.matching import mentions

ROOT = Path(__file__).resolve().parents[2]
PROFILE = parse_profile(json.loads((ROOT / "fixtures" / "profile.json").read_text()))
CASES = [
    c
    for c in json.loads((ROOT / "fixtures" / "cases" / "truth.json").read_text())
    if c["fn"].startswith("truth.")
]


def run(case):
    given = case["input"]
    if case["fn"] == "truth.mentions":
        return mentions(given["text"], given["term"])
    checked = check_plan(PROFILE, TailorPlan.model_validate(given["plan"]))
    return checked.model_dump(by_alias=True)


@pytest.mark.parametrize("case", CASES, ids=lambda c: c["name"])
def test_matches_typescript(case):
    assert run(case) == case["expected"]


def test_the_live_profile_still_parses():
    assert parse_profile(json.loads((ROOT / "data" / "profile.json").read_text())).roles


def test_truth_package_never_imports_model_code():
    allowed = ("app.profile", "app.schema_base", "app.tailor.plan", "app.truth", "pydantic", "typing", "re")
    for path in (ROOT / "backend" / "app" / "truth").glob("*.py"):
        for node in ast.walk(ast.parse(path.read_text())):
            names = [a.name for a in node.names] if isinstance(node, ast.Import) else []
            names += [node.module] if isinstance(node, ast.ImportFrom) else []
            for name in names:
                assert name.startswith(allowed), f"{path.name} imports {name}"
