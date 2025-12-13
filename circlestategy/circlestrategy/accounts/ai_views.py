import re
from django.core.cache import cache
from django.shortcuts import get_object_or_404
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import status
from django.contrib.auth.models import User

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


class AISummarizeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        post_id = request.data.get("postId")
        if not post_id:
            return Response({"detail": "postId is required."}, status=status.HTTP_400_BAD_REQUEST)

        post = get_object_or_404(Post, id=post_id)

        if post.ai_summary:
            return Response({"id": post.id, "summary": post.ai_summary, "cached": True, "degraded": False})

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

        cd_key = f"ai_chat_cd:{request.user.id}"
        if cache.get(cd_key):
            return Response({"degraded": True, "retryAfter": 3}, status=200)
        cache.set(cd_key, True, timeout=1)

        try:
            reply = chat_about_post(post.title, post.body, messages)
            return Response({"reply": reply, "degraded": False}, status=200)
        except OpenAIRateLimit:
            return Response({"degraded": True, "retryAfter": 8}, status=200)
        except OpenAITransient:
            return Response({"degraded": True, "retryAfter": 4}, status=200)
        except ConfigError as e:
            return Response({"detail": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class AIEventsView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        ser = AITextRequestSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)

        prompt = ser.validated_data.get("prompt") or "Events near me for this weekend."
        key = f"ai_events:{request.user.id}:{hash(prompt)}"

        cached = cache.get(key)
        if cached:
            return Response({"result": cached, "cached": True, "degraded": False}, status=200)

        try:
            out = generate_events(prompt)
            cache.set(key, out, timeout=60 * 10)
            return Response({"result": out, "cached": False, "degraded": False}, status=200)
        except OpenAIRateLimit:
            return Response({"degraded": True, "retryAfter": 8}, status=200)
        except OpenAITransient:
            return Response({"degraded": True, "retryAfter": 4}, status=200)
        except ConfigError as e:
            return Response({"detail": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class AIPartnersView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        ser = AITextRequestSerializer(data=request.data)
        if not ser.is_valid():
            return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)

        user_context = ser.validated_data.get("prompt") or ""
        key = f"ai_partners:{request.user.id}:{hash(user_context)}"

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

        try:
            out = rank_partners(user_context, candidates)
            cache.set(key, out, timeout=60 * 10)
            return Response({"result": out, "cached": False, "degraded": False}, status=200)
        except OpenAIRateLimit:
            return Response({"degraded": True, "retryAfter": 8}, status=200)
        except OpenAITransient:
            return Response({"degraded": True, "retryAfter": 4}, status=200)
        except ConfigError as e:
            return Response({"detail": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)