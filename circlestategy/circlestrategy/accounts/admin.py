from django.contrib import admin
from .models import Profile, Community, Post
from .models import Comment

# reference: https://docs.djangoproject.com/en/6.0/ref/contrib/admin/
@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "created_at")
    search_fields = ("user__username", "user__email")

@admin.register(Community)
class CommunityAdmin(admin.ModelAdmin):
    list_display = ("name", "created_by", "created_at")
    search_fields = ("name", "description", "created_by__username")

@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = ("title", "community", "author", "created_at")
    search_fields = ("title", "body", "author__username", "community__name")

@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ("post", "author", "parent", "created_at")
    search_fields = ("body", "author__username")