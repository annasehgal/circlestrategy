from django.db import models
from django.contrib.auth.models import User # similar to what we did in midterm prokect
# user profile which has questionnaire data (our unique way of when user joins) and so
class Profile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    bio = models.TextField(blank=True)
    questionnaire = models.JSONField(default=dict, blank=True)
    has_completed_questionnaire = models.BooleanField(default=False) # this is to see if user completed it, so if they did once, they wont have to do it aigin after they login
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Profile"
        verbose_name_plural = "Profiles"

    def __str__(self):
        return self.user.username
    
#community logic using forignkey and members are many to many
class Community(models.Model):
    name = models.CharField(max_length=255, unique=True)
    description = models.TextField(blank=True)
    tags = models.JSONField(default=list, blank=True)
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name="communities_created")
    members = models.ManyToManyField(User, related_name="joined_communities", blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name # this is just for checks in admin stuff

# the post model which we defined
class Post(models.Model):
    CATEGORY_CHOICES = (
        ("feed", "Feed"),
        ("events", "Events"),
        ("partners", "Partners"),
    )
    community = models.ForeignKey(Community, on_delete=models.CASCADE, related_name="posts")
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name="posts")
    title = models.CharField(max_length=255)
    body = models.TextField()
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default="feed")
    link = models.URLField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    ai_summary = models.TextField(blank=True, default="") # this is kind of interestesting since it gets ai summaries from openai, we used online recommendation for what we can do here
    summary_updated_at = models.DateTimeField(null=True, blank=True) 

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.title} ({self.community.name})"

# our checkin logic to get coordinates and timestamp through the html5 geolocation api we used 
class CheckIn(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    latitude = models.FloatField()
    longitude = models.FloatField()
    timestamp = models.DateTimeField(auto_now_add=True) # this is when checkin happens and all users can see it on checkin page

    def __str__(self):
        return f"{self.user.username} @ {self.latitude}, {self.longitude}"
    
# user comment logic using foreignkey 
class Comment(models.Model):
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="comments")
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name="comments")
    parent = models.ForeignKey("self", null=True, blank=True, on_delete=models.CASCADE, related_name="replies") # the post is hte parent
    body = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return f"Comment by {self.author.username} on post {self.post.id}"