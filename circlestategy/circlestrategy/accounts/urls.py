from django.urls import path
from .views import RegisterView, LoginView, LogoutView, UserView
from rest_framework_simplejwt.views import TokenRefreshView
from accounts.community_views import CommunityView, PostView

urlpatterns = [
    path("api/auth/register/", RegisterView.as_view(), name="register"),
    path("api/auth/login/", LoginView.as_view(), name="login"),
    path("api/auth/logout/", LogoutView.as_view(), name="logout"),
    path("api/auth/user/", UserView.as_view(), name="user"),
    path("api/auth/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("", LoginView.as_view(), name = "login as homepage", ), #to do, make homepage view later on but for the time being just redirect to login page
    
]