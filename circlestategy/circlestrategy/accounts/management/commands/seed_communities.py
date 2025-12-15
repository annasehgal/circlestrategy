# custom management: https://docs.djangoproject.com/en/6.0/howto/custom-management-commands/
# this works well on local but may have issues on our deployment or not too efectuve but it works so i think it is fine?
from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from accounts.models import Community

# what we planned on having for our communites in proposal
DEFAULT_COMMUNITIES = [
    ("Investing", ["investing", "finance", "stocks", "trading"]),
    ("Business Strategy", ["business strategy", "entrepreneurship", "leadership"]),
    ("Marketing", ["marketing", "branding", "sales", "growth"]),
    ("Technology", ["technology", "coding", "software", "ai"]),
    ("Personal Development", ["personal development", "career", "productivity"]),
    ("Education", ["education", "learning", "study"]),
    ("Wellness", ["wellness", "health"]),
    ("Local Entrepreneurship", ["local entrepreneurship", "community", "network"]),
    ("Creative Industries", ["creative industries", "design", "art"]),
]
# it chooses default communites when user logs in first time which is top k kind of
#  management command used to seed default communities inbacked db
# avoids duplicates 
class Command(BaseCommand):
    help = "Seed default topic communities"
    def handle(self, *args, **options):
        admin = User.objects.filter(is_staff=True).first()
        if not admin:
            admin, _ = User.objects.get_or_create(username="system", defaults={"email": "system@example.com", "is_staff": True, "is_superuser": True},
)
            admin.set_password("system")
            admin.save()
        for name, tags in DEFAULT_COMMUNITIES:
            Community.objects.get_or_create(name=name, defaults={"description": f"Posts and discussion about {name}.", "created_by": admin, "tags": tags},
            )

        self.stdout.write(self.style.SUCCESS("Seeded communities."))