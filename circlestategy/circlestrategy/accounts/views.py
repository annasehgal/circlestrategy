# reference: structure from midterm project: https://github.com/BHERRING-CSUC/midterm-project-annasehgal/tree/main/chessboard/chessboard
# refreence : https://www.django-rest-framework.org/
# referenc e: https://www.django-rest-framework.org/
# reference from class notes and: https://www.django-rest-framework.org/api-guide/serializers/
# refernce : https://docs.djangoproject.com/en/5.2/topics/http/shortcuts/
# reference : https://www.django-rest-framework.org/api-guide/requests/
# refcernce : https://docs.djangoproject.com/en/6.0/topics/settings/
from rest_framework import generics, status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate
from .serializers import RegisterSerializer, UserSerializer
from django.shortcuts import redirect
from django.conf import settings
from django.http import HttpResponse
import requests
from .serializers import RegisterSerializer, UserSerializer, ProfileSerializer
from .models import Profile
from .models import CheckIn
from .serializers import CheckInSerializer
from .models import Comment 
from .serializers import CommentSerializer
from .recommendations import recommend_communities
from rest_framework.exceptions import PermissionDenied

# def homepage(APIView):
#     return redirect('login')
def homepage(request):
    return redirect('login')

# refrerence: https://www.django-rest-framework.org/api-guide/permissions/ used instead
# used instead of @login_required which was used in midterm project
class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        username = request.data.get("username")
        password = request.data.get("password")
        user = authenticate(username=username, password=password)
        if user is None:
            return Response({"detail": "Invalid credentials"}, status=status.HTTP_401_UNAUTHORIZED)
        refresh = RefreshToken.for_user(user)
        return Response({
            "refresh": str(refresh),
            "access": str(refresh.access_token),
            "user": UserSerializer(user).data
        })

# https://django-rest-framework-simplejwt.readthedocs.io/en/latest/creating_tokens_manually.html
# https://stackoverflow.com/questions/77712157/django-refresh-token-rotation-and-user-page-refresh
# django blacklist : https://pypi.org/project/django-blacklist/
# https://stackoverflow.com/questions/79506734/django-rest-framework-how-to-securely-log-out
class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    def post(self, request):
        try:
            refresh_token = request.data["refresh"]
            token = RefreshToken(refresh_token)
            token.blacklist()
            return Response(status=status.HTTP_205_RESET_CONTENT)
        except Exception:
            return Response(status=status.HTTP_400_BAD_REQUEST)

class UserView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)
    
class QuestionnaireView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    def get(self, request):
        profile, _ = Profile.objects.get_or_create(user=request.user)
        return Response(ProfileSerializer(profile).data)
    
    def post(self, request):
        profile, _ = Profile.objects.get_or_create(user=request.user)
        profile.questionnaire = request.data
        profile.has_completed_questionnaire = True
        profile.save()
        recs = recommend_communities(profile, k=2)#top 2 are recommended
        for (c, _s) in recs:
            c.members.add(request.user)
        return Response(ProfileSerializer(profile).data)

# from class notes for requirements and try except 
class ServerInfoView(APIView):
    permission_classes = [permissions.AllowAny]
    def get(self, request):
        try:
            server_geodata = requests.get('https://ipwhois.app/json/').json()
        except Exception:
            server_geodata = {"error": "could not fetch geodata"}
        settings_dump = {k: str(v) for k, v in settings.__dict__.items() if k.isupper()}
        return HttpResponse(f"{server_geodata}\n\n{settings_dump}")
    
class CheckInListCreateView(generics.ListCreateAPIView):
    queryset = CheckIn.objects.all().order_by('-timestamp')
    serializer_class = CheckInSerializer
    permission_classes = [permissions.IsAuthenticated]
    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

class CommentListCreateView(generics.ListCreateAPIView):
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        qs = Comment.objects.select_related("post", "author")
        post_id = self.request.query_params.get("postId") or self.request.query_params.get("post")
        if post_id:
            qs = qs.filter(post_id=post_id)
        return qs.order_by("created_at")

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)