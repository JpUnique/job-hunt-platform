"""The golden cases the port must reproduce. Parity tests arrive with each ported module (B2 onwards)."""

import json
from pathlib import Path

import pytest

FIXTURES = Path(__file__).resolve().parents[2] / "fixtures"
CASE_FILES = sorted((FIXTURES / "cases").glob("*.json"))


def test_case_files_exist():
    assert [f.stem for f in CASE_FILES] == ["jobs", "tracker", "truth"]


@pytest.mark.parametrize("path", CASE_FILES, ids=lambda p: p.stem)
def test_cases_are_complete(path: Path):
    cases = json.loads(path.read_text())
    assert cases
    for case in cases:
        assert set(case) == {"name", "fn", "input", "expected"}, case["name"]
