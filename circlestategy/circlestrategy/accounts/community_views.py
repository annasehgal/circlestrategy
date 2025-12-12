from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import generics, permissions
from django.shortcuts import get_object_or_404
from .models import Community, Post
from .serializers import CommunitySerializer, PostSerializer
from rest_framework.exceptions import PermissionDenied
class CommunityListCreateView(generics.ListCreateAPIView):
    queryset = Community.objects.all()
    serializer_class = CommunitySerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["request"] = self.request
        return context

    def get_queryset(self):
        return Community.objects.all().order_by("name")

    # def perform_create(self, serializer):
    #     community = serializer.save(created_by=self.request.user)
    #     community.members.add(self.request.user)  # creator auto-joins
    def perform_create(self, serializer):
        community = serializer.save(created_by=self.request.user)
        community.members.add(self.request.user)


class JoinCommunityView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        community = get_object_or_404(Community, pk=pk)
        # community.members.add(request.user)
        user = request.user
        # if community.members.filter(id=user.id).exists():
        #     community.members.remove(user)
        #     return Response({"id": community.id, "joined": False})
        # community.members.add(user)
        if community.members.filter(id=user.id).exists():
            community.members.remove(user)
            return Response({"id": community.id, "joined": False})
        community.members.add(user)
        return Response({"id": community.id, "joined": True})

class PostListCreateView(generics.ListCreateAPIView):
    serializer_class = PostSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        qs = Post.objects.select_related("community", "author")
        # community_id = (self.request.query_params.get("communityId") or self.request.query_params.get("community"))
        # if community_id:
        #     qs = qs.filter(community_id=community_id)
        # return qs.order_by("-created_at")
        user = self.request.user
        if not user.is_authenticated:
            return qs.none()
        if not user.is_staff:
            qs = qs.filter(community__members=user)
        community_id = self.request.query_params.get("communityId") or self.request.query_params.get("community")
        if community_id:
            qs = qs.filter(community_id=community_id)
        return qs.order_by("-created_at")

    def perform_create(self, serializer):
        # community_id = self.request.data.get("communityId")
        # community = get_object_or_404(Community, pk=community_id)
        # serializer.save(author=self.request.user, community=community)
        # community = serializer.validated_data["community"]
        # if not community.members.filter(id=self.request.user.id).exists():
        #     raise PermissionDenied("Join the community before posting.")
        # serializer.save(author=self.request.user)
        user = self.request.user
        if not user.is_authenticated:
            raise PermissionDenied("Login required.")
        community = serializer.validated_data["community"]
        if (not user.is_staff) and (not community.members.filter(id=user.id).exists()):
            raise PermissionDenied("Join the community before posting.")
        serializer.save(author=user)