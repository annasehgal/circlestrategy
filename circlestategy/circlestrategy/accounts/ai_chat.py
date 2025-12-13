# import os
# from typing import Any, Dict, List, Optional
# from openai import OpenAI
# from openai import RateLimitError, APIError, APITimeoutError, APIConnectionError

# from .ai_summary import OpenAIRateLimit, OpenAITransient, ConfigError


# DEFAULT_MODEL = os.getenv("OPENAI_MODEL", "gpt-4.1-mini")
# MAX_HISTORY_MESSAGES = 8
# MAX_MSG_CHARS = 2000
# MAX_OUTPUT_TOKENS = 260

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


# def _clip(s: str, n: int) -> str:
#     s = (s or "").strip()
#     if len(s) <= n:
#         return s
#     return s[: n - 1].rstrip() + "…"


# def chat_reply(
#     *,
#     post_title: str,
#     post_body: str,
#     messages: List[Dict[str, Any]],
#     model: str = DEFAULT_MODEL,
# ) -> str:
#     client = _get_client()

#     system = (
#         "You are a helpful assistant inside a community app.\n"
#         "You chat with the user about the post below.\n"
#         "Answer the user's question directly.\n"
#         "Plain language. Keep it short unless asked.\n"
#         "No forced templates.\n"
#         "Ask 1 clarifying question only when needed.\n"
#     )

#     post_title = _clip(post_title, 200)
#     post_body = _clip(post_body, 6000)

#     cleaned: List[Dict[str, str]] = []
#     for m in (messages or [])[-MAX_HISTORY_MESSAGES:]:
#         role = (m.get("role") or "").strip()
#         content = _clip(m.get("content") or "", MAX_MSG_CHARS)
#         if role in ("user", "assistant") and content:
#             cleaned.append({"role": role, "content": content})

#     input_msgs: List[Dict[str, str]] = [
#         {"role": "system", "content": system},
#         {"role": "user", "content": f"POST TITLE:\n{post_title}\n\nPOST BODY:\n{post_body}"},
#         *cleaned,
#     ]

#     try:
#         resp = client.responses.create(
#             model=model,
#             input=input_msgs,
#             max_output_tokens=MAX_OUTPUT_TOKENS,
#         )
#         return (resp.output_text or "").strip() or "Can you rephrase that?"
#     except RateLimitError as e:
#         raise OpenAIRateLimit(str(e)) from e
#     except (APITimeoutError, APIConnectionError, APIError) as e:
#         raise OpenAITransient(str(e)) from e
import os
from typing import Any, Dict, List, Optional

from openai import OpenAI
from openai import APIConnectionError, APIError, APITimeoutError, RateLimitError

from .ai_summary import ConfigError, OpenAIRateLimit, OpenAITransient


DEFAULT_MODEL = os.getenv("OPENAI_MODEL", "gpt-4.1-mini")
MAX_HISTORY_MESSAGES = 8
MAX_MSG_CHARS = 2000
MAX_OUTPUT_TOKENS = 220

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


def _clip(s: str, n: int) -> str:
    s = (s or "").strip()
    if len(s) <= n:
        return s
    return s[: n - 1].rstrip() + "…"


def chat_reply(
    *,
    post_title: str,
    post_body: str,
    messages: List[Dict[str, Any]],
    model: str = DEFAULT_MODEL,
) -> str:
    client = _get_client()

    system = (
        "You are a helpful assistant inside a community app.\n"
        "You chat with the user about the post below.\n"
        "Answer the user's question directly.\n"
        "Plain language. Keep it short unless asked.\n"
        "No forced templates.\n"
        "Ask 1 clarifying question only when needed.\n"
    )

    post_title = _clip(post_title, 200)
    post_body = _clip(post_body, 6000)

    cleaned: List[Dict[str, str]] = []
    for m in (messages or [])[-MAX_HISTORY_MESSAGES:]:
        role = (m.get("role") or "").strip()
        content = _clip(m.get("content") or "", MAX_MSG_CHARS)
        if role in ("user", "assistant") and content:
            cleaned.append({"role": role, "content": content})

    input_msgs: List[Dict[str, str]] = [
        {"role": "system", "content": system},
        {"role": "user", "content": f"POST TITLE:\n{post_title}\n\nPOST BODY:\n{post_body}"},
        *cleaned,
    ]

    try:
        resp = client.responses.create(
            model=model,
            input=input_msgs,
            max_output_tokens=MAX_OUTPUT_TOKENS,
        )
        return (resp.output_text or "").strip() or "Can you rephrase that?"
    except RateLimitError as e:
        raise OpenAIRateLimit(str(e)) from e
    except (APITimeoutError, APIConnectionError, APIError) as e:
        raise OpenAITransient(str(e)) from e