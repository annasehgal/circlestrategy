from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions
from .models import Profile 
from .serializers import CommunitySerializer
from .recommendations import recommend_communities

class RecommendedCommunitiesView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        k = int(request.query_params.get("k", 6)) # reference :https://www.django-rest-framework.org/api-guide/requests/#query-parameters
        profile, _ = Profile.objects.get_or_create(user=request.user)
        recs = recommend_communities(profile, k=k)
        communities = [c for (c, _score) in recs]
        scores = {c.id: float(_score) for (c, _score) in recs} # it is kind of like pagerank idea but we do it for score which is not very effective but it works
        data = CommunitySerializer(communities, many=True, context={"request": request}).data
        for item in data:
            item["score"] = scores.get(item["id"], 0.0) # this is score added
        return Response(data)