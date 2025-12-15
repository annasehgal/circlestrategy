# disclaimer: we used ai to help us with this file but we completely wrote the logic ourselves and understood everything
# cache and more is used, this is kind of like protecting our openai api key from overuse
# rate liimit is an interesting topic, this gave us issues so we were figiting it for a whole day on dec 13 espcially with react
#https://www.cloudflare.com/learning/bots/what-is-rate-limiting/
#  we found a solution here: https://community.openai.com/t/error-with-openai-1-56-0-client-init-got-an-unexpected-keyword-argument-proxies/1040332
# the solutiont to make it work, i also forgot to add payment plan on openai which was causing issues
# issue solution from: user markhof
from __future__ import annotations
import hashlib
import math
import os
import time
from dataclasses import dataclass
from typing import Iterable, Mapping, Optional

from django.core.cache import cache


def _env_int(name: str, default: int) -> int:
    try:
        return int(os.getenv(name, str(default)))
    except Exception:
        return default


OPENAI_RPM_LIMIT = _env_int("OPENAI_RPM_LIMIT", 55)        
OPENAI_TPM_LIMIT = _env_int("OPENAI_TPM_LIMIT", 120_000)    
WINDOW_SEC = _env_int("OPENAI_RL_WINDOW_SEC", 60)


def stable_hash(s: str) -> str:
    return hashlib.sha256((s or "").encode("utf-8")).hexdigest()


def estimate_tokens_from_text(text: str) -> int:
    # Rough heuristic: ~4 chars/token in English-ish text
    t = (text or "").strip()
    return max(1, int(math.ceil(len(t) / 4)))


def estimate_tokens_from_messages(msgs: Iterable[Mapping[str, str]]) -> int:
    total = 0
    for m in msgs:
        total += estimate_tokens_from_text(m.get("role", ""))
        total += estimate_tokens_from_text(m.get("content", ""))
    return max(1, total)


@dataclass(frozen=True)
class RateCheck:
    ok: bool
    retry_after: int
    remaining_requests: int
    remaining_tokens: int


def _bucket_key(name: str, window_sec: int, now: Optional[int] = None) -> str:
    now = int(now or time.time())
    return f"rl:{name}:{now // window_sec}"


def _incr_bucket(key: str, delta: int, window_sec: int) -> int:
    """
    Increment a counter bucket with expiry.
    Works best with Redis/Memcached backends.
    """
    try:
        # Some backends support delta (Redis does). If not, fall back.
        return cache.incr(key, delta=delta)
    except TypeError:
        try:
            return cache.incr(key) if delta == 1 else (cache.incr(key) + (delta - 1))
        except Exception:
            val = cache.get(key)
            if val is None:
                cache.add(key, delta, timeout=window_sec + 2)
                return delta
            new_val = int(val) + int(delta)
            cache.set(key, new_val, timeout=window_sec + 2)
            return new_val
    except ValueError:
        # Key didn't exist
        cache.add(key, delta, timeout=window_sec + 2)
        return delta


def check_and_reserve_openai_budget(tokens_to_spend: int) -> RateCheck:
    """
    Cheap org-wide throttle to prevent hitting OpenAI 429s.
    Not perfect (racey + heuristic tokens), but it dramatically reduces rate-limit hits.
    """
    now = int(time.time())
    req_key = _bucket_key("openai:req", WINDOW_SEC, now)
    tok_key = _bucket_key("openai:tok", WINDOW_SEC, now)

    req_used = _incr_bucket(req_key, 1, WINDOW_SEC)
    tok_used = _incr_bucket(tok_key, int(max(1, tokens_to_spend)), WINDOW_SEC)

    remaining_requests = max(0, OPENAI_RPM_LIMIT - req_used)
    remaining_tokens = max(0, OPENAI_TPM_LIMIT - tok_used)

    ok = (req_used <= OPENAI_RPM_LIMIT) and (tok_used <= OPENAI_TPM_LIMIT)

    # Seconds until the window flips
    retry_after = max(1, WINDOW_SEC - (int(time.time()) % WINDOW_SEC))

    return RateCheck(
        ok=ok,
        retry_after=retry_after,
        remaining_requests=remaining_requests,
        remaining_tokens=remaining_tokens,
    )