"""Finds failed attempts and successful fixes inside a raw agent session log."""
import re

FAIL = re.compile(
    r"(didn.?t work|did not work|still (fail|broken|error|timing)|doesn.?t help|no effect|"
    r"reverted|rolled back|error persists|not working|failed|same error)", re.I)
WIN = re.compile(r"(fixed|works now|working now|resolved|tests? pass|passing|solved|success)", re.I)


def detect(log: str) -> dict:
    lines = [l.strip() for l in (log or "").splitlines() if l.strip()]
    return {
        "lines": lines,
        "fails": [l for l in lines if FAIL.search(l)],
        "wins": [l for l in lines if WIN.search(l) and not FAIL.search(l)],
        "cause": [l for l in lines if not FAIL.search(l) and not WIN.search(l)],
    }
