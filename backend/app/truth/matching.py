"""Text matching for the truth check. Behaves exactly like legacy/core/src/truth/check.ts."""

import re

# [0-9], not \d: Python's \d also matches non-ASCII digits, which JavaScript's does not.
NUMBER = re.compile(r"[0-9][0-9,.]*\s*(?:%|x|\+)?", re.IGNORECASE)


def norm(text: str) -> str:
    kept = re.sub(r"[^a-z0-9+#./ ]", " ", text.lower())
    return re.sub(r"\s+", " ", kept).strip()


def numbers_in(text: str) -> dict[str, None]:
    """The numbers in a text, as an ordered set: the order shows up in finding messages."""
    return dict.fromkeys(re.sub(r"[.,]\Z", "", re.sub(r"\s+", "", n)).lower() for n in NUMBER.findall(text))


def mentions(text: str, term: str) -> bool:
    """Does `term` appear in `text` as a whole word or phrase?"""
    t = norm(term)
    if not t:
        return False
    return re.search(rf"(^|[^a-z0-9]){re.escape(t)}($|[^a-z0-9])", norm(text)) is not None
