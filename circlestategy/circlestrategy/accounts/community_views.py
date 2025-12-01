from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions


class CommunityView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response([
            {"id": 1, "name": "Business Strategy", "joined": False},
            {"id": 2, "name": "Investing", "joined": False},
            {"id": 3, "name": "Coding Circle", "joined": False}
        ])


class PostView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response([
            {
                "id": 1,
                "communityId": 1,
                "author": "Alex Mentor",
                "title": "How to start investing",
                "body": "Compound interest and index funds are the safest path...",
                "createdAt": "2025-10-20"
            },
            {
                "id": 2,
                "communityId": 3,
                "author": "Jamie Dev",
                "title": "Rust Memory Tips",
                "body": "Use smart pointers, don’t fight the borrow checker...",
                "createdAt": "2025-10-21"
            }
        ])
