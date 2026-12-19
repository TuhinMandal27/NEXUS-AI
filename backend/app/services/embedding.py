"""Dependency-free semantic-ish embeddings (signed feature hashing of unigrams + bigrams).
Swap `embed` for a real model (OpenAI, sentence-transformers) without touching callers."""
import hashlib
import math
import re

DIM = 256
_TOKEN = re.compile(r"[a-z0-9]+")


def tokens(text: str) -> list[str]:
    return [t for t in _TOKEN.findall((text or "").lower()) if len(t) > 2]


def embed(text: str) -> list[float]:
    toks = tokens(text)
    grams = toks + [a + "_" + b for a, b in zip(toks, toks[1:])]
    vec = [0.0] * DIM
    for g in grams:
        h = int(hashlib.md5(g.encode()).hexdigest(), 16)
        vec[h % DIM] += 1.0 if (h >> 20) & 1 else -1.0
    norm = math.sqrt(sum(x * x for x in vec)) or 1.0
    return [x / norm for x in vec]


def cosine(a: list[float], b: list[float]) -> float:
    return sum(x * y for x, y in zip(a or [], b or []))
