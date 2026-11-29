import sys

from django.apps import AppConfig
from django.db.models.signals import post_migrate


def _sync_env_admin(sender, **kwargs):
    if sender.name != 'accounts':
        return
    if 'test' in sys.argv:
        return
    try:
        from accounts.management.commands.ensure_admin import ensure_admin_user

        ensure_admin_user()
    except Exception:
        # Never block migrations if auth tables are not yet ready in partial migration states
        pass


class AccountsConfig(AppConfig):
    name = 'accounts'

    def ready(self):
        post_migrate.connect(_sync_env_admin, sender=self)
