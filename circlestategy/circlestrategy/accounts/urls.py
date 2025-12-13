from django.urls import path
from .views import RegisterView, LoginView, LogoutView, UserView, ServerInfoView, QuestionnaireView
from rest_framework_simplejwt.views import TokenRefreshView
from .community_views import CommunityListCreateView, PostListCreateView, JoinCommunityView, PostDetailDestroyView
from .views import CheckInListCreateView
from .views import CommentListCreateView
from .comment_views import CommentListCreateView, CommentDetailDestroyView
from .recommendation_views import RecommendedCommunitiesView
from .ai_views import AISummarizeView, AIChatView, AIEventsView, AIPartnersView

urlpatterns = [
    path("auth/register/", RegisterView.as_view(), name="register"),
    path("auth/login/", LoginView.as_view(), name="login"),
    path("auth/logout/", LogoutView.as_view(), name="logout"),
    path("auth/user/", UserView.as_view(), name="user"),
    path("auth/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    # path("profile/questionnaire/", QuestionnaireView.as_view(), name="questionnaire"),
    path("profile/questionnaire/", QuestionnaireView.as_view(), name="questionnaire"),
    path("communities/", CommunityListCreateView.as_view(), name="communities"),
    path("communities/<int:pk>/join/", JoinCommunityView.as_view(),name="community_join",),
    path("posts/", PostListCreateView.as_view(), name="posts"),
    path("posts/<int:pk>/", PostDetailDestroyView.as_view(), name="post-detail"),
    path("server_info/", ServerInfoView.as_view(), name="server_info"),
    path("", LoginView.as_view(), name = "login as homepage", ), #to do, make homepage view later on but for the time being just redirect to login page
    path("server_info/", ServerInfoView.as_view(), name="server_info"),
    # path("posts/<int:pk>/", PostDetailDestroyView.as_view(), name="post-detail"),
    path("checkins/", CheckInListCreateView.as_view(), name="checkins"),
    # path("communities/", CommunityView.as_view(), name="communities"),
    # path("posts/", PostView.as_view(), name="posts"),
    path("comments/", CommentListCreateView.as_view(), name="comments"),
    path("comments/<int:pk>/", CommentDetailDestroyView.as_view(), name="comment-detail"),
    path("communities/recommended/", RecommendedCommunitiesView.as_view(), name="communities_recommended"),
    path("ai/summarize/", AISummarizeView.as_view()),
    path("ai/chat/", AIChatView.as_view()),
    path("ai/events/", AIEventsView.as_view()),
    path("ai/partners/", AIPartnersView.as_view()),
]