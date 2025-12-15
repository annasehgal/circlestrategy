# class notes referred for this
# reference  for validation of passworkd: https://docs.djangoproject.com/en/3.2/_modules/django/contrib/auth/password_validation/
# and just my models imported, i found using like .name of file is easy to import but it is just basically account.models or etc
from rest_framework import serializers
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from .models import Profile, Community, Post
from .models import CheckIn
from .models import Comment

class RegisterSerializer(serializers.ModelSerializer):
    password2 = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ["username", "email", "password", "password2"]
        extra_kwargs = {
            "email": {"required": True},
            "password": {"write_only": True},
        }

    def validate(self, data):
        if data["password"] != data["password2"]:
            raise serializers.ValidationError("Passwords must match.")
        validate_password(data["password"])
        return data

    def create(self, validated_data):
        validated_data.pop("password2")
        user = User(username=validated_data["username"], email=validated_data["email"])
        user.set_password(validated_data["password"])
        user.save()
        return user

# class UserSerializer(serializers.ModelSerializer):
#     class Meta:
#         model = User
#         # fields = ["id", "username", "email", "is_staff", "has_completed_questionnaire"]
#         fields = ["id", "username", "email"]

#     def get_has_completed_questionnaire(self, obj):
#         try:
#             return obj.profile.has_completed_questionnaire
#         except Profile.DoesNotExist:
#             return False

class UserSerializer(serializers.ModelSerializer):
    has_completed_questionnaire = serializers.SerializerMethodField()
    is_staff = serializers.BooleanField(read_only=True)

    class Meta:
        model = User
        fields = ["id", "username", "email", "is_staff", "has_completed_questionnaire"]

    def get_has_completed_questionnaire(self, obj):
        try:
            return obj.profile.has_completed_questionnaire
        except Profile.DoesNotExist:
            return False
        
class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = Profile
        fields = ["id", "bio", "questionnaire", "has_completed_questionnaire"]


class CommunitySerializer(serializers.ModelSerializer):
    joined = serializers.SerializerMethodField()
    class Meta:
        model = Community
        fields = ["id", "name", "description", "joined"]

    def get_joined(self, obj):
        request = self.context.get("request")
        if not request or request.user.is_anonymous:
            return False
        return obj.members.filter(pk=request.user.pk).exists()


class PostSerializer(serializers.ModelSerializer):
    communityId = serializers.IntegerField(source="community.id", read_only=True)
    author = serializers.CharField(source="author.username", read_only=True)
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)
    commentsCount = serializers.SerializerMethodField()
    community = serializers.PrimaryKeyRelatedField(queryset=Community.objects.all(), write_only=True)
    aiSummary = serializers.CharField(source="ai_summary", read_only=True, allow_blank=True, allow_null=True)
    category = serializers.ChoiceField(choices=["feed", "events", "partners"], required=False, default="feed")
    link = serializers.URLField(required=False, allow_blank=True, allow_null=True)
    class Meta:
        model = Post
        fields = ["id", "community", "communityId", "author", "title", "body", "createdAt", "commentsCount", "aiSummary", "category", "link",]
    def get_commentsCount(self, obj):
        return obj.comments.count()

class CheckInSerializer(serializers.ModelSerializer):
    user = serializers.StringRelatedField(read_only=True)

    class Meta:
        model = CheckIn
        fields = ['id', 'user', 'latitude', 'longitude', 'timestamp']

class CommentSerializer(serializers.ModelSerializer):
    author = serializers.CharField(source="author.username", read_only=True)
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)

    class Meta:
        model = Comment
        fields = ["id", "post", "parent", "author", "body", "createdAt"]
    
    def validate(self, data):
        post = data.get("post")
        parent = data.get("parent")
        if parent and post and parent.post_id != post.id:
            raise serializers.ValidationError("Reply failure")
        return data
    
class ChatMessageSerializer(serializers.Serializer):
    role = serializers.ChoiceField(choices=["user", "assistant"])
    content = serializers.CharField(max_length=2000)
# a little help taken outside since ai integration task is a bit complicated with openai in django
# i used htis: https://www.django-rest-framework.org/api-guide/fields/
# 
class AIChatRequestSerializer(serializers.Serializer):
    postId = serializers.IntegerField()
    messages = ChatMessageSerializer(many=True, required=False, default=list)

class AITextRequestSerializer(serializers.Serializer):
    prompt = serializers.CharField(required=False, allow_blank=True, max_length=2000)