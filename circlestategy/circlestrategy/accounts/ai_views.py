# import re
# from django.core.cache import cache
# from django.shortcuts import get_object_or_404
# from rest_framework.permissions import IsAuthenticated
# from rest_framework.response import Response
# from rest_framework.views import APIView
# from rest_framework import status
# from django.contrib.auth.models import User

# from .models import Post
# from .serializers import AIChatRequestSerializer, AITextRequestSerializer
# from .ai_summary import (
#     summarize_post,
#     chat_about_post,
#     generate_events,
#     rank_partners,
#     ConfigError,
#     OpenAIRateLimit,
#     OpenAITransient,
# )


# def _fallback_bullets(text: str, k: int = 3) -> list[str]:
#     t = (text or "").strip()
#     if not t:
#         return []
#     parts = re.split(r"(?<=[.!?])\s+", t)
#     out = []
#     for p in parts:
#         p = p.strip()
#         if p:
#             out.append(p)
#         if len(out) >= k:
#             break
#     if not out:
#         out = [t[:180] + ("…" if len(t) > 180 else "")]
#     return out[:k]


# def fallback_summary(body: str) -> str:
#     bullets = _fallback_bullets(body, 3)
#     if not bullets:
#         return "- (No summary available.)"
#     return "\n".join(f"- {b}" for b in bullets)


# class AISummarizeView(APIView):
#     permission_classes = [IsAuthenticated]

#     def post(self, request):
#         post_id = request.data.get("postId")
#         if not post_id:
#             return Response({"detail": "postId is required."}, status=status.HTTP_400_BAD_REQUEST)

#         post = get_object_or_404(Post, id=post_id)

#         if post.ai_summary:
#             return Response({"id": post.id, "summary": post.ai_summary, "cached": True, "degraded": False})

#         try:
#             summary = summarize_post(post.title, post.body)
#             post.ai_summary = summary
#             post.save(update_fields=["ai_summary"])
#             return Response({"id": post.id, "summary": summary, "cached": False, "degraded": False})
#         except (OpenAIRateLimit, OpenAITransient):
#             return Response(
#                 {"id": post.id, "summary": fallback_summary(post.body), "cached": False, "degraded": True},
#                 status=200,
#             )
#         except ConfigError as e:
#             return Response({"detail": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# class AIChatView(APIView):
#     permission_classes = [IsAuthenticated]

#     def post(self, request):
#         ser = AIChatRequestSerializer(data=request.data)
#         if not ser.is_valid():
#             return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)

#         post_id = ser.validated_data["postId"]
#         messages = ser.validated_data.get("messages", [])

#         post = get_object_or_404(Post, id=post_id)

#         cd_key = f"ai_chat_cd:{request.user.id}"
#         if cache.get(cd_key):
#             return Response({"degraded": True, "retryAfter": 3}, status=200)
#         cache.set(cd_key, True, timeout=1)

#         try:
#             reply = chat_about_post(post.title, post.body, messages)
#             return Response({"reply": reply, "degraded": False}, status=200)
#         except OpenAIRateLimit:
#             return Response({"degraded": True, "retryAfter": 8}, status=200)
#         except OpenAITransient:
#             return Response({"degraded": True, "retryAfter": 4}, status=200)
#         except ConfigError as e:
#             return Response({"detail": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# class AIEventsView(APIView):
#     permission_classes = [IsAuthenticated]

#     def post(self, request):
#         ser = AITextRequestSerializer(data=request.data)
#         if not ser.is_valid():
#             return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)

#         prompt = ser.validated_data.get("prompt") or "Events near me for this weekend."
#         key = f"ai_events:{request.user.id}:{hash(prompt)}"

#         cached = cache.get(key)
#         if cached:
#             return Response({"result": cached, "cached": True, "degraded": False}, status=200)

#         try:
#             out = generate_events(prompt)
#             cache.set(key, out, timeout=60 * 10)
#             return Response({"result": out, "cached": False, "degraded": False}, status=200)
#         except OpenAIRateLimit:
#             return Response({"degraded": True, "retryAfter": 8}, status=200)
#         except OpenAITransient:
#             return Response({"degraded": True, "retryAfter": 4}, status=200)
#         except ConfigError as e:
#             return Response({"detail": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# class AIPartnersView(APIView):
#     permission_classes = [IsAuthenticated]

#     def post(self, request):
#         ser = AITextRequestSerializer(data=request.data)
#         if not ser.is_valid():
#             return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)

#         user_context = ser.validated_data.get("prompt") or ""
#         key = f"ai_partners:{request.user.id}:{hash(user_context)}"

#         cached = cache.get(key)
#         if cached:
#             return Response({"result": cached, "cached": True, "degraded": False}, status=200)

#         me = request.user
#         qs = User.objects.exclude(id=me.id).order_by("username")[:25]

#         candidates = []
#         for u in qs:
#             bio = ""
#             questionnaire = ""
#             prof = getattr(u, "profile", None)
#             if prof is not None:
#                 bio = getattr(prof, "bio", "") or ""
#                 questionnaire = str(getattr(prof, "questionnaire", "") or "")
#             candidates.append({"username": u.username, "bio": bio, "questionnaire": questionnaire})

#         try:
#             out = rank_partners(user_context, candidates)
#             cache.set(key, out, timeout=60 * 10)
#             return Response({"result": out, "cached": False, "degraded": False}, status=200)
#         except OpenAIRateLimit:
#             return Response({"degraded": True, "retryAfter": 8}, status=200)
#         except OpenAITransient:
#             return Response({"degraded": True, "retryAfter": 4}, status=200)
#         except ConfigError as e:
#             return Response({"detail": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
import json
import re
from django.core.cache import cache
from django.shortcuts import get_object_or_404
from django.contrib.auth.models import User
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import status

from .models import Post
from .serializers import AIChatRequestSerializer, AITextRequestSerializer
from .ai_summary import (
    summarize_post,
    chat_about_post,
    generate_events,
    rank_partners,
    ConfigError,
    OpenAIRateLimit,
    OpenAITransient,
)
from .ai_rate_limit import (
    check_and_reserve_openai_budget,
    estimate_tokens_from_messages,
    estimate_tokens_from_text,
    stable_hash,
)


def _fallback_bullets(text: str, k: int = 3) -> list[str]:
    t = (text or "").strip()
    if not t:
        return []
    parts = re.split(r"(?<=[.!?])\s+", t)
    out = []
    for p in parts:
        p = p.strip()
        if p:
            out.append(p)
        if len(out) >= k:
            break
    if not out:
        out = [t[:180] + ("…" if len(t) > 180 else "")]
    return out[:k]


def fallback_summary(body: str) -> str:
    bullets = _fallback_bullets(body, 3)
    if not bullets:
        return "- (No summary available.)"
    return "\n".join(f"- {b}" for b in bullets)


def _try_lock(key: str, ttl: int = 20) -> bool:
    # cache.add is atomic on Redis/Memcached backends
    return bool(cache.add(key, True, timeout=ttl))


class AISummarizeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        post_id = request.data.get("postId")
        if not post_id:
            return Response({"detail": "postId is required."}, status=status.HTTP_400_BAD_REQUEST)

        post = get_object_or_404(Post, id=post_id)

        if post.ai_summary:
            return Response({"id": post.id, "summary": post.ai_summary, "cached": True, "degraded": False})

        # Prevent “thundering herd” for the same post
        lock_key = f"ai_summary_lock:{post.id}"
        if not _try_lock(lock_key, ttl=20):
            return Response(
                {
                    "id": post.id,
                    "summary": fallback_summary(post.body),
                    "cached": False,
                    "degraded": True,
                    "retryAfter": 2,
                },
                status=200,
            )

        # Budget check (rough)
        tokens_est = estimate_tokens_from_text(post.title) + estimate_tokens_from_text(post.body) + 250
        budget = check_and_reserve_openai_budget(tokens_est)
        if not budget.ok:
            return Response(
                {
                    "id": post.id,
                    "summary": fallback_summary(post.body),
                    "cached": False,
                    "degraded": True,
                    "retryAfter": budget.retry_after,
                },
                status=200,
            )

        try:
            summary = summarize_post(post.title, post.body)
            post.ai_summary = summary
            post.save(update_fields=["ai_summary"])
            return Response({"id": post.id, "summary": summary, "cached": False, "degraded": False})
        except (OpenAIRateLimit, OpenAITransient):
            return Response(
                {"id": post.id, "summary": fallback_summary(post.body), "cached": False, "degraded": True},
                status=200,
            )
        except ConfigError as e:
            return Response({"detail": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class AIChatView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        ser = AIChatRequestSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)

        post_id = ser.validated_data["postId"]
        messages = ser.validated_data.get("messages", [])
        post = get_object_or_404(Post, id=post_id)

        # Simple per-user cooldown to stop spam-clicking
        cd_key = f"ai_chat_cd:{request.user.id}"
        if cache.get(cd_key):
            return Response({"degraded": True, "reply": "Give me a sec—try again shortly.", "retryAfter": 2}, status=200)
        cache.set(cd_key, True, timeout=2)

        # Cache identical chat requests briefly (prevents repeat calls on refresh / double-submit)
        digest = stable_hash(json.dumps(messages[-10:], sort_keys=True, ensure_ascii=False))
        cache_key = f"ai_chat_reply:{request.user.id}:{post.id}:{digest}"
        cached = cache.get(cache_key)
        if cached:
            return Response({"reply": cached, "cached": True, "degraded": False}, status=200)

        # Budget check (rough)
        # Estimate input tokens: post + messages + output headroom
        tokens_est = (
            estimate_tokens_from_text(post.title)
            + estimate_tokens_from_text(post.body[:6000])
            + estimate_tokens_from_messages([{"role": m.get("role", ""), "content": m.get("content", "")} for m in messages[-10:]])
            + 260
        )
        budget = check_and_reserve_openai_budget(tokens_est)
        if not budget.ok:
            return Response(
                {
                    "degraded": True,
                    "reply": "AI is busy right now—try again in a moment.",
                    "retryAfter": budget.retry_after,
                },
                status=200,
            )

        try:
            reply = chat_about_post(post.title, post.body, messages)
            cache.set(cache_key, reply, timeout=60)  # 1 minute
            return Response({"reply": reply, "degraded": False}, status=200)
        except OpenAIRateLimit:
            return Response(
                {"degraded": True, "reply": "Rate limit hit—try again in a few seconds.", "retryAfter": 6},
                status=200,
            )
        except OpenAITransient:
            return Response(
                {"degraded": True, "reply": "Temporary issue—try again in a moment.", "retryAfter": 3},
                status=200,
            )
        except ConfigError as e:
            return Response({"detail": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class AIEventsView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        ser = AITextRequestSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)

        prompt = ser.validated_data.get("prompt") or "Events near me for this weekend."
        key = f"ai_events:{request.user.id}:{stable_hash(prompt)}"

        cached = cache.get(key)
        if cached:
            return Response({"result": cached, "cached": True, "degraded": False}, status=200)

        tokens_est = estimate_tokens_from_text(prompt) + 400
        budget = check_and_reserve_openai_budget(tokens_est)
        if not budget.ok:
            return Response(
                {"degraded": True, "result": "AI is busy—try again soon.", "retryAfter": budget.retry_after},
                status=200,
            )

        try:
            out = generate_events(prompt)
            cache.set(key, out, timeout=60 * 15)  # 15 min
            return Response({"result": out, "cached": False, "degraded": False}, status=200)
        except OpenAIRateLimit:
            return Response({"degraded": True, "retryAfter": 6}, status=200)
        except OpenAITransient:
            return Response({"degraded": True, "retryAfter": 3}, status=200)
        except ConfigError as e:
            return Response({"detail": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class AIPartnersView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        ser = AITextRequestSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)

        user_context = ser.validated_data.get("prompt") or ""
        key = f"ai_partners:{request.user.id}:{stable_hash(user_context)}"

        cached = cache.get(key)
        if cached:
            return Response({"result": cached, "cached": True, "degraded": False}, status=200)

        me = request.user
        qs = User.objects.exclude(id=me.id).order_by("username")[:25]

        candidates = []
        for u in qs:
            bio = ""
            questionnaire = ""
            prof = getattr(u, "profile", None)
            if prof is not None:
                bio = getattr(prof, "bio", "") or ""
                questionnaire = str(getattr(prof, "questionnaire", "") or "")
            candidates.append({"username": u.username, "bio": bio, "questionnaire": questionnaire})

        tokens_est = estimate_tokens_from_text(user_context) + estimate_tokens_from_text(str(candidates)) + 450
        budget = check_and_reserve_openai_budget(tokens_est)
        if not budget.ok:
            return Response(
                {"degraded": True, "result": "AI is busy—try again soon.", "retryAfter": budget.retry_after},
                status=200,
            )

        try:
            out = rank_partners(user_context, candidates)
            cache.set(key, out, timeout=60 * 15)  # 15 min
            return Response({"result": out, "cached": False, "degraded": False}, status=200)
        except OpenAIRateLimit:
            return Response({"degraded": True, "retryAfter": 6}, status=200)
        except OpenAITransient:
            return Response({"degraded": True, "retryAfter": 3}, status=200)
        except ConfigError as e:
            return Response({"detail": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)