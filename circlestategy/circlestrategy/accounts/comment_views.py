from rest_framework import generics, permissions
# reference: https://www.django-rest-framework.org/api-guide/exceptions/
from rest_framework.exceptions import PermissionDenied
from .models import Comment, Post
from .serializers import CommentSerializer

class CommentListCreateView(generics.ListCreateAPIView):
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        # qs = Comment.objects.select_related("author", "post", "parent")
        qs = Comment.objects.select_related("post", "author", "post__community")
        # post_id = self.request.query_params.get("postId") or self.request.query_params.get("post")
        # if post_id:
        #     qs = qs.filter(post_id=post_id)
        # return qs.order_by("created_at")
        user = self.request.user
        if not user.is_authenticated:
            return qs.none()
        if not user.is_staff:
            qs = qs.filter(post__community__members=user)
        post_id = self.request.query_params.get("postId") or self.request.query_params.get("post")
        if post_id:
            qs = qs.filter(post_id=post_id)
        return qs.order_by("created_at")
    def perform_create(self, serializer):
        # post: Post = serializer.validated_data["post"]
        # if not post.community.members.filter(id=self.request.user.id).exists(): #community membership   
        #     raise PermissionDenied("Join the community before commenting.")
        # serializer.save(author=self.request.user)
        user = self.request.user
        if not user.is_authenticated:
            raise PermissionDenied("Login required.")
        post = serializer.validated_data["post"]
        if (not user.is_staff) and (not post.community.members.filter(id=user.id).exists()):
            raise PermissionDenied("Join the community before commenting.")
        serializer.save(author=user)

# delete logic
class CommentDetailDestroyView(generics.DestroyAPIView):
    queryset = Comment.objects.all()
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticated]
    def perform_destroy(self, instance):
        if instance.author != self.request.user and not self.request.user.is_staff:
            raise PermissionDenied("You can only delete your own comments.") # i dont thinkt this works really well but we didnt have enough time to fix
        super().perform_destroy(instance)