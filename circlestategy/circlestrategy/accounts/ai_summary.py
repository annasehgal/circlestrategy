# # from __future__ import annotations
# # import os
# # import random
# # import time
# # from typing import Any, Dict, List, Optional
# # from openai import OpenAI
# # import openai


# # DEFAULT_MODEL = os.getenv("OPENAI_MODEL", "gpt-4.1-mini")
# # MAX_TITLE_CHARS = 200
# # MAX_BODY_CHARS = 12_000
# # MAX_PROMPT_CHARS = 2_000
# # MAX_MSG_CHARS = 2_000
# # SUMMARY_MAX_OUTPUT_TOKENS = 200
# # CHAT_MAX_OUTPUT_TOKENS = 260
# # EVENTS_MAX_OUTPUT_TOKENS = 420
# # PARTNERS_MAX_OUTPUT_TOKENS = 420

# # MAX_HISTORY_MESSAGES = 10


# # class AIError(Exception):
# #     pass


# # class ConfigError(AIError):
# #     pass


# # class OpenAIRateLimit(AIError):
# #     pass


# # class OpenAITransient(AIError):
# #     pass


# # _client: Optional[OpenAI] = None


# # def _get_client() -> OpenAI:
# #     global _client
# #     if _client is not None:
# #         return _client

# #     api_key = os.getenv("OPENAI_API_KEY")
# #     if not api_key:
# #         raise ConfigError("Missing OPENAI_API_KEY environment variable.")

# #     _client = OpenAI(api_key=api_key)
# #     return _client


# # def _clip(text: str, max_chars: int) -> str:
# #     t = (text or "").strip()
# #     if len(t) <= max_chars:
# #         return t
# #     return t[: max_chars - 1].rstrip() + "…"


# # def _sleep_backoff(attempt: int) -> None:
# #     base = 0.8 * (2**attempt)
# #     jitter = random.uniform(0.0, 0.35)
# #     time.sleep(min(6.0, base + jitter))


# # def _is_retryable(e: Exception) -> bool:
# #     return isinstance(
# #         e,
# #         (
# #             openai.RateLimitError,
# #             openai.APITimeoutError,
# #             openai.APIConnectionError,
# #             openai.APIError,
# #             openai.InternalServerError,
# #         ),
# #     )


# # def _call_with_retries(fn, tries: int = 3):
# #     last: Exception | None = None
# #     for attempt in range(tries + 1):
# #         try:
# #             return fn()
# #         except Exception as e:
# #             last = e
# #             if _is_retryable(e) and attempt < tries:
# #                 _sleep_backoff(attempt)
# #                 continue
# #             raise
# #     raise last  # pragma: no cover


# # def summarize_post(title: str, body: str, model: str = DEFAULT_MODEL) -> str:
# #     title = _clip(title, MAX_TITLE_CHARS)
# #     body = _clip(body, MAX_BODY_CHARS)

# #     system = (
# #         "Summarize the post.\n"
# #         "Output exactly 2-3 bullet points.\n"
# #         "Plain language.\n"
# #         "No financial/legal/medical advice.\n"
# #     )
# #     user = f"TITLE:\n{title}\n\nPOST:\n{body}"

# #     client = _get_client()

# #     def _call():
# #         return client.responses.create(
# #             model=model,
# #             input=[
# #                 {"role": "system", "content": system},
# #                 {"role": "user", "content": user},
# #             ],
# #             max_output_tokens=SUMMARY_MAX_OUTPUT_TOKENS,
# #         )

# #     try:
# #         resp = _call_with_retries(_call, tries=2)
# #         return (resp.output_text or "").strip() or "- (No summary available.)"
# #     except openai.RateLimitError as e:
# #         raise OpenAIRateLimit(str(e)) from e
# #     except Exception as e:
# #         raise OpenAITransient(str(e)) from e


# # def chat_about_post(
# #     post_title: str,
# #     post_body: str,
# #     messages: List[Dict[str, Any]],
# #     model: str = DEFAULT_MODEL,
# # ) -> str:
# #     post_title = _clip(post_title, MAX_TITLE_CHARS)
# #     post_body = _clip(post_body, MAX_BODY_CHARS)

# #     cleaned: List[Dict[str, str]] = []
# #     for m in (messages or [])[-MAX_HISTORY_MESSAGES:]:
# #         role = (m.get("role") or "").strip()
# #         content = _clip(m.get("content") or "", MAX_MSG_CHARS)
# #         if role in ("user", "assistant") and content:
# #             cleaned.append({"role": role, "content": content})

# #     system = (
# #         "You are an assistant inside a community app.\n"
# #         "Chat naturally (no templates).\n"
# #         "Use the post as context.\n"
# #         "Answer directly.\n"
# #         "No financial/legal/medical advice. No illegal instructions.\n"
# #         f"\nPOST TITLE:\n{post_title}\n\nPOST BODY:\n{post_body}\n"
# #     )

# #     client = _get_client()

# #     def _call():
# #         return client.responses.create(
# #             model=model,
# #             input=[{"role": "system", "content": system}] + cleaned,
# #             max_output_tokens=CHAT_MAX_OUTPUT_TOKENS,
# #         )

# #     try:
# #         resp = _call_with_retries(_call, tries=3)
# #         return (resp.output_text or "").strip() or "Can you rephrase that?"
# #     except openai.RateLimitError as e:
# #         raise OpenAIRateLimit(str(e)) from e
# #     except Exception as e:
# #         raise OpenAITransient(str(e)) from e


# # def generate_events(prompt: str, model: str = DEFAULT_MODEL) -> str:
# #     prompt = _clip(prompt, MAX_PROMPT_CHARS)

# #     system = (
# #         "Generate a short list of local event ideas.\n"
# #         "Return 6 items.\n"
# #         "Each item must be: Name — 1 line description.\n"
# #         "Keep it realistic-sounding.\n"
# #     )

# #     user = f"User prompt:\n{prompt}"

# #     client = _get_client()

# #     def _call():
# #         return client.responses.create(
# #             model=model,
# #             input=[
# #                 {"role": "system", "content": system},
# #                 {"role": "user", "content": user},
# #             ],
# #             max_output_tokens=EVENTS_MAX_OUTPUT_TOKENS,
# #         )

# #     try:
# #         resp = _call_with_retries(_call, tries=3)
# #         return (resp.output_text or "").strip() or "No events generated."
# #     except openai.RateLimitError as e:
# #         raise OpenAIRateLimit(str(e)) from e
# #     except Exception as e:
# #         raise OpenAITransient(str(e)) from e


# # def rank_partners(user_context: str, candidates: List[Dict[str, str]], model: str = DEFAULT_MODEL) -> str:
# #     user_context = _clip(user_context, MAX_PROMPT_CHARS)

# #     packed = []
# #     for c in candidates[:25]:
# #         u = (c.get("username") or "").strip()
# #         b = _clip(c.get("bio") or "", 240)
# #         q = _clip(c.get("questionnaire") or "", 360)
# #         if u:
# #             packed.append(f"- {u}\n  bio: {b}\n  questionnaire: {q}")

# #     system = (
# #         "Pick the best 5 conversation partners for the user from the candidate list.\n"
# #         "Return exactly 5 bullet points.\n"
# #         "Each bullet must be: username — 1 short reason.\n"
# #         "No extra sections.\n"
# #     )

# #     user = (
# #         f"USER CONTEXT:\n{user_context}\n\n"
# #         f"CANDIDATES:\n" + ("\n".join(packed) if packed else "(none)")
# #     )

# #     client = _get_client()

# #     def _call():
# #         return client.responses.create(
# #             model=model,
# #             input=[
# #                 {"role": "system", "content": system},
# #                 {"role": "user", "content": user},
# #             ],
# #             max_output_tokens=PARTNERS_MAX_OUTPUT_TOKENS,
# #         )

# #     try:
# #         resp = _call_with_retries(_call, tries=3)
# #         return (resp.output_text or "").strip() or "No matches generated."
# #     except openai.RateLimitError as e:
# #         raise OpenAIRateLimit(str(e)) from e
# #     except Exception as e:
# #         raise OpenAITransient(str(e)) from e
# from __future__ import annotations

# import os
# import random
# import time
# from typing import Any, Dict, List, Optional

# from openai import OpenAI
# from openai import RateLimitError, APIError, APITimeoutError, APIConnectionError


# DEFAULT_MODEL = os.getenv("OPENAI_MODEL", "gpt-4.1-mini")
# MAX_TITLE_CHARS = 200
# MAX_BODY_CHARS = 12_000
# MAX_PROMPT_CHARS = 2_000
# MAX_MSG_CHARS = 2_000

# SUMMARY_MAX_OUTPUT_TOKENS = 200
# CHAT_MAX_OUTPUT_TOKENS = 260
# EVENTS_MAX_OUTPUT_TOKENS = 420
# PARTNERS_MAX_OUTPUT_TOKENS = 420

# MAX_HISTORY_MESSAGES = 10


# class AIError(Exception):
#     pass


# class ConfigError(AIError):
#     pass


# class OpenAIRateLimit(AIError):
#     pass


# class OpenAITransient(AIError):
#     pass


# _client: Optional[OpenAI] = None


# def _get_client() -> OpenAI:
#     global _client
#     if _client is not None:
#         return _client

#     api_key = os.getenv("OPENAI_API_KEY")
#     if not api_key:
#         raise ConfigError("Missing OPENAI_API_KEY environment variable.")

#     _client = OpenAI(api_key=api_key)
#     return _client


# def _clip(text: str, max_chars: int) -> str:
#     t = (text or "").strip()
#     if len(t) <= max_chars:
#         return t
#     return t[: max_chars - 1].rstrip() + "…"


# def _sleep_backoff(attempt: int) -> None:
#     base = 0.8 * (2**attempt)
#     jitter = random.uniform(0.0, 0.35)
#     time.sleep(min(6.0, base + jitter))


# def _is_retryable(e: Exception) -> bool:
#     return isinstance(e, (RateLimitError, APITimeoutError, APIConnectionError, APIError))


# def _call_with_retries(fn, tries: int = 3):
#     last: Exception | None = None
#     for attempt in range(tries + 1):
#         try:
#             return fn()
#         except Exception as e:
#             last = e
#             if _is_retryable(e) and attempt < tries:
#                 _sleep_backoff(attempt)
#                 continue
#             raise
#     raise last  # pragma: no cover


# def summarize_post(title: str, body: str, model: str = DEFAULT_MODEL) -> str:
#     title = _clip(title, MAX_TITLE_CHARS)
#     body = _clip(body, MAX_BODY_CHARS)

#     system = (
#         "Summarize the post.\n"
#         "Output exactly 2-3 bullet points.\n"
#         "Plain language.\n"
#         "No financial/legal/medical advice.\n"
#     )
#     user = f"TITLE:\n{title}\n\nPOST:\n{body}"

#     client = _get_client()

#     def _call():
#         return client.responses.create(
#             model=model,
#             input=[
#                 {"role": "system", "content": system},
#                 {"role": "user", "content": user},
#             ],
#             max_output_tokens=SUMMARY_MAX_OUTPUT_TOKENS,
#         )

#     try:
#         resp = _call_with_retries(_call, tries=2)
#         return (resp.output_text or "").strip() or "- (No summary available.)"
#     except RateLimitError as e:
#         raise OpenAIRateLimit(str(e)) from e
#     except (APITimeoutError, APIConnectionError, APIError) as e:
#         raise OpenAITransient(str(e)) from e


# def chat_about_post(
#     post_title: str,
#     post_body: str,
#     messages: List[Dict[str, Any]],
#     model: str = DEFAULT_MODEL,
# ) -> str:
#     post_title = _clip(post_title, MAX_TITLE_CHARS)
#     post_body = _clip(post_body, MAX_BODY_CHARS)

#     cleaned: List[Dict[str, str]] = []
#     for m in (messages or [])[-MAX_HISTORY_MESSAGES:]:
#         role = (m.get("role") or "").strip()
#         content = _clip(m.get("content") or "", MAX_MSG_CHARS)
#         if role in ("user", "assistant") and content:
#             cleaned.append({"role": role, "content": content})

#     system = (
#         "You are an assistant inside a community app.\n"
#         "Chat naturally (no templates).\n"
#         "Use the post as context.\n"
#         "Answer directly.\n"
#         "No financial/legal/medical advice. No illegal instructions.\n"
#         f"\nPOST TITLE:\n{post_title}\n\nPOST BODY:\n{post_body}\n"
#     )

#     client = _get_client()

#     def _call():
#         return client.responses.create(
#             model=model,
#             input=[{"role": "system", "content": system}] + cleaned,
#             max_output_tokens=CHAT_MAX_OUTPUT_TOKENS,
#         )

#     try:
#         resp = _call_with_retries(_call, tries=3)
#         return (resp.output_text or "").strip() or "Can you rephrase that?"
#     except RateLimitError as e:
#         raise OpenAIRateLimit(str(e)) from e
#     except (APITimeoutError, APIConnectionError, APIError) as e:
#         raise OpenAITransient(str(e)) from e


# def generate_events(prompt: str, model: str = DEFAULT_MODEL) -> str:
#     prompt = _clip(prompt, MAX_PROMPT_CHARS)

#     system = (
#         "Generate a short list of local event ideas.\n"
#         "Return 6 items.\n"
#         "Each item must be: Name — 1 line description.\n"
#         "Keep it realistic-sounding.\n"
#     )

#     user = f"User prompt:\n{prompt}"

#     client = _get_client()

#     def _call():
#         return client.responses.create(
#             model=model,
#             input=[
#                 {"role": "system", "content": system},
#                 {"role": "user", "content": user},
#             ],
#             max_output_tokens=EVENTS_MAX_OUTPUT_TOKENS,
#         )

#     try:
#         resp = _call_with_retries(_call, tries=3)
#         return (resp.output_text or "").strip() or "No events generated."
#     except RateLimitError as e:
#         raise OpenAIRateLimit(str(e)) from e
#     except (APITimeoutError, APIConnectionError, APIError) as e:
#         raise OpenAITransient(str(e)) from e


# def rank_partners(user_context: str, candidates: List[Dict[str, str]], model: str = DEFAULT_MODEL) -> str:
#     user_context = _clip(user_context, MAX_PROMPT_CHARS)

#     packed = []
#     for c in candidates[:25]:
#         u = (c.get("username") or "").strip()
#         b = _clip(c.get("bio") or "", 240)
#         q = _clip(c.get("questionnaire") or "", 360)
#         if u:
#             packed.append(f"- {u}\n  bio: {b}\n  questionnaire: {q}")

#     system = (
#         "Pick the best 5 conversation partners for the user from the candidate list.\n"
#         "Return exactly 5 bullet points.\n"
#         "Each bullet must be: username — 1 short reason.\n"
#         "No extra sections.\n"
#     )

#     user = (
#         f"USER CONTEXT:\n{user_context}\n\n"
#         f"CANDIDATES:\n" + ("\n".join(packed) if packed else "(none)")
#     )

#     client = _get_client()

#     def _call():
#         return client.responses.create(
#             model=model,
#             input=[
#                 {"role": "system", "content": system},
#                 {"role": "user", "content": user},
#             ],
#             max_output_tokens=PARTNERS_MAX_OUTPUT_TOKENS,
#         )

#     try:
#         resp = _call_with_retries(_call, tries=3)
#         return (resp.output_text or "").strip() or "No matches generated."
#     except RateLimitError as e:
#         raise OpenAIRateLimit(str(e)) from e
#     except (APITimeoutError, APIConnectionError, APIError) as e:
#         raise OpenAITransient(str(e)) from e
from __future__ import annotations

import os
import random
import time
from typing import Any, Dict, List, Optional

from openai import OpenAI
from openai import APIConnectionError, APIError, APITimeoutError, RateLimitError


DEFAULT_MODEL = os.getenv("OPENAI_MODEL", "gpt-4.1-mini")

MAX_TITLE_CHARS = 200
MAX_BODY_CHARS = 12_000
MAX_PROMPT_CHARS = 2_000
MAX_MSG_CHARS = 2_000

SUMMARY_MAX_OUTPUT_TOKENS = 180
CHAT_MAX_OUTPUT_TOKENS = 220
EVENTS_MAX_OUTPUT_TOKENS = 320
PARTNERS_MAX_OUTPUT_TOKENS = 320

MAX_HISTORY_MESSAGES = 10


class AIError(Exception):
    pass


class ConfigError(AIError):
    pass


class OpenAIRateLimit(AIError):
    pass


class OpenAITransient(AIError):
    pass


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


def _sleep_backoff(attempt: int, min_s: float = 0.8, max_s: float = 12.0) -> None:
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


def summarize_post(title: str, body: str, model: str = DEFAULT_MODEL) -> str:
    title = _clip(title, MAX_TITLE_CHARS)
    body = _clip(body, MAX_BODY_CHARS)

    system = (
        "Summarize the post.\n"
        "Output exactly 2-3 bullet points.\n"
        "Plain language.\n"
        "No financial/legal/medical advice.\n"
    )
    user = f"TITLE:\n{title}\n\nPOST:\n{body}"

    client = _get_client()

    def _call():
        return client.responses.create(
            model=model,
            input=[
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            max_output_tokens=SUMMARY_MAX_OUTPUT_TOKENS,
        )

    try:
        resp = _call_with_retries(_call, tries=2)
        return (resp.output_text or "").strip() or "- (No summary available.)"
    except RateLimitError as e:
        raise OpenAIRateLimit(str(e)) from e
    except (APITimeoutError, APIConnectionError, APIError) as e:
        raise OpenAITransient(str(e)) from e


def chat_about_post(
    post_title: str,
    post_body: str,
    messages: List[Dict[str, Any]],
    model: str = DEFAULT_MODEL,
) -> str:
    post_title = _clip(post_title, MAX_TITLE_CHARS)
    post_body = _clip(post_body, MAX_BODY_CHARS)

    cleaned: List[Dict[str, str]] = []
    for m in (messages or [])[-MAX_HISTORY_MESSAGES:]:
        role = (m.get("role") or "").strip()
        content = _clip(m.get("content") or "", MAX_MSG_CHARS)
        if role in ("user", "assistant") and content:
            cleaned.append({"role": role, "content": content})

    system = (
        "You are an assistant inside a community app.\n"
        "Chat naturally (no templates).\n"
        "Use the post as context.\n"
        "Answer directly.\n"
        "No financial/legal/medical advice. No illegal instructions.\n"
        f"\nPOST TITLE:\n{post_title}\n\nPOST BODY:\n{post_body}\n"
    )

    client = _get_client()

    def _call():
        return client.responses.create(
            model=model,
            input=[{"role": "system", "content": system}] + cleaned,
            max_output_tokens=CHAT_MAX_OUTPUT_TOKENS,
        )

    try:
        resp = _call_with_retries(_call, tries=2)
        return (resp.output_text or "").strip() or "Can you rephrase that?"
    except RateLimitError as e:
        raise OpenAIRateLimit(str(e)) from e
    except (APITimeoutError, APIConnectionError, APIError) as e:
        raise OpenAITransient(str(e)) from e


def generate_events(prompt: str, model: str = DEFAULT_MODEL) -> str:
    prompt = _clip(prompt, MAX_PROMPT_CHARS)

    system = (
        "Generate a short list of local event ideas.\n"
        "Return 6 items.\n"
        "Each item must be: Name — 1 line description.\n"
        "Keep it realistic-sounding.\n"
    )
    user = f"User prompt:\n{prompt}"

    client = _get_client()

    def _call():
        return client.responses.create(
            model=model,
            input=[
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            max_output_tokens=EVENTS_MAX_OUTPUT_TOKENS,
        )

    try:
        resp = _call_with_retries(_call, tries=2)
        return (resp.output_text or "").strip() or "No events generated."
    except RateLimitError as e:
        raise OpenAIRateLimit(str(e)) from e
    except (APITimeoutError, APIConnectionError, APIError) as e:
        raise OpenAITransient(str(e)) from e


def rank_partners(
    user_context: str,
    candidates: List[Dict[str, str]],
    model: str = DEFAULT_MODEL,
) -> str:
    user_context = _clip(user_context, MAX_PROMPT_CHARS)

    packed = []
    for c in candidates[:25]:
        u = (c.get("username") or "").strip()
        b = _clip(c.get("bio") or "", 240)
        q = _clip(c.get("questionnaire") or "", 360)
        if u:
            packed.append(f"- {u}\n  bio: {b}\n  questionnaire: {q}")

    system = (
        "Pick the best 5 conversation partners for the user from the candidate list.\n"
        "Return exactly 5 bullet points.\n"
        "Each bullet must be: username — 1 short reason.\n"
        "No extra sections.\n"
    )

    user = (
        f"USER CONTEXT:\n{user_context}\n\n"
        f"CANDIDATES:\n" + ("\n".join(packed) if packed else "(none)")
    )

    client = _get_client()

    def _call():
        return client.responses.create(
            model=model,
            input=[
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            max_output_tokens=PARTNERS_MAX_OUTPUT_TOKENS,
        )

    try:
        resp = _call_with_retries(_call, tries=2)
        return (resp.output_text or "").strip() or "No matches generated."
    except RateLimitError as e:
        raise OpenAIRateLimit(str(e)) from e
    except (APITimeoutError, APIConnectionError, APIError) as e:
        raise OpenAITransient(str(e)) from e