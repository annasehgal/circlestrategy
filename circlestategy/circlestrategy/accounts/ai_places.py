# disclaimer: we used ai to help us with this file but we completely wrote the logic ourselves and understood everything
# this gives us the file get the places from openai to recommend user places nearby
# figting issue was a bit complex for openaiwith react which is why we took some help
from __future__ import annotations
import os
import random
import time
from typing import Any, Dict, List, Optional

from openai import OpenAI
from openai import APIConnectionError, APIError, APITimeoutError, RateLimitError

from .ai_summary import ConfigError, OpenAIRateLimit, OpenAITransient

DEFAULT_MODEL = os.getenv("OPENAI_MODEL", "gpt-4.1-mini")

MAX_PROMPT_CHARS = 2000
PLACES_MAX_OUTPUT_TOKENS = 420


_client: Optional[OpenAI] = None


def _get_client() -> OpenAI:
    global _client
    if _client is not None:
        return _client

    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        raise ConfigError("Missing OPENAI_API_KEY environment variable.")

    _client = OpenAI(api_key=api_key)
    return _client


def _clip(text: str, max_chars: int) -> str:
    t = (text or "").strip()
    if len(t) <= max_chars:
        return t
    return t[: max_chars - 1].rstrip() + "…"


def _sleep_backoff(attempt: int, min_s: float = 0.8, max_s: float = 10.0) -> None:
    base = min_s * (2**attempt)
    jitter = random.uniform(0.0, 0.35)
    time.sleep(min(max_s, base + jitter))


def _is_retryable(e: Exception) -> bool:
    return isinstance(e, (RateLimitError, APITimeoutError, APIConnectionError, APIError))


def _call_with_retries(fn, tries: int = 2):
    last: Exception | None = None
    for attempt in range(tries + 1):
        try:
            return fn()
        except Exception as e:
            last = e
            if _is_retryable(e) and attempt < tries:
                _sleep_backoff(attempt)
                continue
            raise
    raise last  # pragma: no cover


def _get(obj: Any, key: str, default=None):
    if isinstance(obj, dict):
        return obj.get(key, default)
    return getattr(obj, key, default)


def _extract_url_citations(resp: Any, limit: int = 12) -> List[Dict[str, str]]:
    cites: List[Dict[str, str]] = []

    output = _get(resp, "output", []) or []
    for item in output:
        if _get(item, "type") != "message":
            continue
        content = _get(item, "content", []) or []
        for part in content:
            if _get(part, "type") != "output_text":
                continue
            anns = _get(part, "annotations", []) or []
            for ann in anns:
                if _get(ann, "type") != "url_citation":
                    continue
                url = _get(ann, "url", "") or ""
                title = _get(ann, "title", "") or "source"
                if not url:
                    continue
                # user explicitly said "no yelp"
                if "yelp.com" in url:
                    continue
                cites.append({"title": title, "url": url})

    # de-dupe by url
    seen = set()
    uniq: List[Dict[str, str]] = []
    for c in cites:
        u = c.get("url", "")
        if u and u not in seen:
            seen.add(u)
            uniq.append(c)
        if len(uniq) >= limit:
            break
    return uniq


def find_places(prompt: str, model: str = DEFAULT_MODEL) -> Dict[str, Any]:
    prompt = _clip(prompt, MAX_PROMPT_CHARS)
    if not prompt:
        prompt = "Coffee shops near CSU Chico, Chico CA."

    system = (
        "You are a local business finder.\n"
        "Use web search results to answer (do NOT invent places).\n"
        "Do NOT use or cite yelp.com.\n"
        "Return 6 real places near the user’s location in the prompt.\n"
        "For each: Name — full street address — 1 short note (why it matches).\n"
        "If you cannot confirm an address from sources, skip that place.\n"
    )

    client = _get_client()

    def _call():
        # Web Search tool in Responses API :contentReference[oaicite:1]{index=1}
        return client.responses.create(
            model=model,
            tools=[{"type": "web_search"}],
            input=[
                {"role": "system", "content": system},
                {"role": "user", "content": prompt},
            ],
            max_output_tokens=PLACES_MAX_OUTPUT_TOKENS,
        )

    try:
        resp = _call_with_retries(_call, tries=2)
        text = (getattr(resp, "output_text", "") or "").strip() or "No places found."
        citations = _extract_url_citations(resp)
        return {"result": text, "citations": citations}
    except RateLimitError as e:
        raise OpenAIRateLimit(str(e)) from e
    except (APITimeoutError, APIConnectionError, APIError) as e:
        raise OpenAITransient(str(e)) from e