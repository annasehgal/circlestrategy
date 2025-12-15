# community recommendation logic
# this is basically remocmmenting communities
# took a bit help outside to get the logic but 
# reference: https://docs.python.org/3/library/typing.html
# https://forum.djangoproject.com/t/revisiting-types-in-django-dep-14/37832
from typing import List, Tuple
from .models import Community, Profile

def _norm_list(x):
    return {str(i).strip().lower() for i in (x or []) if str(i).strip()}

# follows weighted tag-matching approach 
# this kind of follows: https://www.shaped.ai/blog/content-based-filtering-explained-recommending-based-on-what-you-like
# referencE: https://arxiv.org/html/2510.09224v1
# 
def recommend_communities(profile: Profile, k: int = 6) -> List[Tuple[Community, float]]:
    q = profile.questionnaire or {}
    interests = _norm_list(q.get("interests"))
    goals = _norm_list(q.get("goals"))
    spaces = _norm_list(q.get("spaces"))
    role = str(q.get("role") or "").strip().lower()
    experience = str(q.get("experience") or "").strip().lower()

    scored: List[Tuple[Community, float]] = []
    for c in Community.objects.all():
        tags = _norm_list(c.tags)
        score = 0.0
        score += 3.0 * len(interests & tags) 
        score += 1.0 * len(goals & tags)
        score += 0.5 * len(spaces & tags)
        if role and role in tags:
            score += 0.5
        if experience and experience in tags:
            score += 0.25

        scored.append((c, score))

    scored.sort(key=lambda pair: pair[1], reverse=True)
    return scored[:k]