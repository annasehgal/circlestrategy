from django.db.models.signals import post_save
from django.dispatch import receiver
from django.contrib.auth.models import User
from .models import Profile
# reference: https://forum.djangoproject.com/t/need-advise-for-user-authentication/23745/2
# i also used: https://stackoverflow.com/questions/52529767/my-django-create-user-and-profile-signal-doesnt-work
# https://docs.djangoproject.com/en/6.0/topics/signals/
# receiver here makes the user when profile is created
# kind of learned this so it automatically creates when a response is sent/signal
@receiver(post_save, sender=User)
def create_user_profile(sender, instance, created, **kwargs):
    if created:
        Profile.objects.create(user=instance)