import os

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

from accounts.models import UserProfile


def ensure_admin_user(email=None, password=None, name=None):
    """Idempotently create or promote a staff superuser when email and password are provided."""
    resolved_email = (email if email is not None else os.getenv('ADMIN_EMAIL') or '').strip().lower()
    resolved_password = password if password is not None else (os.getenv('ADMIN_PASSWORD') or '')
    resolved_name = (name if name is not None else os.getenv('ADMIN_NAME') or 'AuraBuild Admin').strip()

    if not resolved_email or not resolved_password:
        return None, False

    User = get_user_model()
    user = User.objects.filter(email__iexact=resolved_email).first()
    created = False
    if user is None:
        user = User.objects.create_user(
            username=resolved_email,
            email=resolved_email,
            password=resolved_password,
            first_name=resolved_name,
        )
        created = True
    else:
        user.username = resolved_email
        user.email = resolved_email
        if not user.first_name:
            user.first_name = resolved_name
        user.set_password(resolved_password)

    user.is_staff = True
    user.is_superuser = True
    user.is_active = True
    user.save()

    UserProfile.objects.get_or_create(user=user)
    return user, created


class Command(BaseCommand):
    help = "Idempotently ensure an admin/staff superuser exists from ADMIN_EMAIL and ADMIN_PASSWORD env vars."

    def add_arguments(self, parser):
        parser.add_argument('--email', dest='email', default=None, help='Admin email (defaults to ADMIN_EMAIL env var)')
        parser.add_argument('--password', dest='password', default=None, help='Admin password (defaults to ADMIN_PASSWORD env var)')
        parser.add_argument('--name', dest='name', default=None, help='Admin display name (defaults to ADMIN_NAME env var)')

    def handle(self, *args, **options):
        user, created = ensure_admin_user(
            email=options.get('email'),
            password=options.get('password'),
            name=options.get('name'),
        )
        if user is None:
            self.stdout.write("ensure_admin: ADMIN_EMAIL or ADMIN_PASSWORD not set; skipping.")
            return

        verb = "created" if created else "updated"
        self.stdout.write(self.style.SUCCESS(f"ensure_admin: {verb} staff superuser {user.email} (id={user.id})"))
