import logging
import os

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'main_config.settings')

logger = logging.getLogger(__name__)

try:
    from celery import Celery
    from celery.signals import task_failure
except ImportError:
    Celery = None
    task_failure = None

if Celery is not None:
    app = Celery('main_config')
    app.config_from_object('django.conf:settings', namespace='CELERY')
    app.autodiscover_tasks()

    app.conf.update(
        task_acks_late=True,
        task_reject_on_worker_lost=True,
        task_soft_time_limit=60,
        task_time_limit=90,
        worker_prefetch_multiplier=1,
        broker_connection_retry_on_startup=True,
        result_expires=3600,
    )

    @task_failure.connect
    def log_celery_task_failure(sender=None, task_id=None, exception=None, args=None, kwargs=None, **extra):
        task_name = getattr(sender, 'name', str(sender or 'unknown'))
        logger.error(
            "Celery task failure: task=%s task_id=%s error=%s",
            task_name,
            task_id,
            exception,
        )
        try:
            from api.models import ActivityEvent

            ActivityEvent.objects.create(
                user=None,
                event_name='celery_task_failed',
                feature_name='system',
                status='failed',
                metadata={
                    'task_name': task_name,
                    'task_id': str(task_id or ''),
                    'error': str(exception or 'Unknown Celery failure')[:400],
                },
            )
        except Exception as exc:
            logger.warning("Failed to record Celery failure ActivityEvent: %s", exc)
else:
    app = None
    if os.getenv('CELERY_REQUIRED', 'False').lower() in ('1', 'true', 'yes', 'on'):
        raise RuntimeError("The 'celery' package must be installed when CELERY_REQUIRED is True.")
