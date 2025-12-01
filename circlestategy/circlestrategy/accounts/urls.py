from django.urls import path
from .views import RegisterView, LoginView, LogoutView, UserView, ServerInfoView
from rest_framework_simplejwt.views import TokenRefreshView
from accounts.community_views import CommunityView, PostView

urlpatterns = [
    path("auth/register/", RegisterView.as_view(), name="register"),
    path("auth/login/", LoginView.as_view(), name="login"),
    path("auth/logout/", LogoutView.as_view(), name="logout"),
    path("auth/user/", UserView.as_view(), name="user"),
    path("auth/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("", LoginView.as_view(), name = "login as homepage", ), #to do, make homepage view later on but for the time being just redirect to login page
    path("server_info/", ServerInfoView.as_view(), name="server_info"),
    path("communities/", CommunityView.as_view(), name="communities"),
    path("posts/", PostView.as_view(), name="posts"),
]