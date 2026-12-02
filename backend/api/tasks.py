import json
import logging

from django.conf import settings
from django.contrib.auth.models import User

try:
    from celery import shared_task
    from celery.exceptions import MaxRetriesExceededError, SoftTimeLimitExceeded
    CELERY_PACKAGE_INSTALLED = True
except ImportError:
    CELERY_PACKAGE_INSTALLED = False

    class MaxRetriesExceededError(Exception):
        pass

    class SoftTimeLimitExceeded(Exception):
        pass

    def shared_task(*dargs, **dkwargs):
        bind = bool(dkwargs.get('bind', False))

        def decorator(fn):
            if not bind:
                return fn

            class _TaskStub:
                max_retries = dkwargs.get('max_retries', 3)
                request = type('Req', (), {'retries': 0})()

                def retry(self, exc=None, countdown=0):
                    raise exc or RuntimeError('Task retry triggered without Celery worker.')

            def wrapper(*args, **kwargs):
                return fn(_TaskStub(), *args, **kwargs)

            wrapper.delay = wrapper
            return wrapper

        return decorator

from .models import AISessionLog, ActivityEvent, PortfolioSection
from .views.ai import extract_clean_json_payload, generate_text_with_fallback, get_gemini_clients

logger = logging.getLogger(__name__)


def ensure_durable_broker_for_async():
    """Raise a clear configuration error before queuing production background jobs without Redis/AMQP."""
    if not getattr(settings, 'CELERY_DURABLE_BROKER_CONFIGURED', False) and not settings.DEBUG:
        raise RuntimeError(
            "Background task broker is not configured. Set REDIS_URL or CELERY_BROKER_URL to a durable Redis broker."
        )


def get_celery_health_status(inspect_timeout=1.0):
    """Inspect durable broker readiness and live Celery worker responsiveness safely."""
    broker_url = getattr(settings, 'CELERY_BROKER_URL', None) or ''
    durable = bool(getattr(settings, 'CELERY_DURABLE_BROKER_CONFIGURED', False))

    if not broker_url:
        return {
            'configured': False,
            'durable_broker': False,
            'broker_reachable': False,
            'workers_online': False,
            'worker_count': 0,
            'celery_installed': CELERY_PACKAGE_INSTALLED,
            'mode': 'synchronous_fallback',
            'status': 'degraded' if getattr(settings, 'CELERY_REQUIRED', False) else 'not_configured',
            'detail': 'REDIS_URL / CELERY_BROKER_URL not configured; tasks run synchronously in eager mode when invoked.',
        }

    if broker_url.lower().startswith(('memory://', 'cache+memory://')):
        return {
            'configured': False,
            'durable_broker': False,
            'broker_reachable': False,
            'workers_online': False,
            'worker_count': 0,
            'celery_installed': CELERY_PACKAGE_INSTALLED,
            'mode': 'in_memory_disallowed',
            'status': 'misconfigured',
            'detail': 'In-memory broker is unsafe for production. Configure a durable Redis broker.',
        }

    if not CELERY_PACKAGE_INSTALLED:
        return {
            'configured': True,
            'durable_broker': durable,
            'broker_reachable': False,
            'workers_online': False,
            'worker_count': 0,
            'celery_installed': False,
            'mode': 'celery_package_missing',
            'status': 'misconfigured',
            'detail': 'celery package is not installed in the active Python environment.',
        }

    broker_reachable = False
    workers_online = False
    worker_count = 0
    detail = 'Broker configured.'

    if broker_url.lower().startswith(('redis://', 'rediss://')):
        try:
            import redis

            client = redis.from_url(broker_url, socket_timeout=inspect_timeout, socket_connect_timeout=inspect_timeout)
            broker_reachable = bool(client.ping())
        except Exception as exc:
            detail = f'Redis broker unreachable: {str(exc)[:180]}'
            return {
                'configured': True,
                'durable_broker': durable,
                'broker_reachable': False,
                'workers_online': False,
                'worker_count': 0,
                'celery_installed': CELERY_PACKAGE_INSTALLED,
                'mode': 'redis',
                'status': 'error',
                'detail': detail,
            }

    try:
        from main_config.celery import app as celery_app

        pings = celery_app.control.inspect(timeout=inspect_timeout).ping() or {}
        if isinstance(pings, dict) and pings:
            workers_online = True
            worker_count = len(pings)
            detail = f'{worker_count} Celery worker(s) responded to ping.'
        else:
            detail = 'Durable broker reachable, no active Celery workers responded.'
    except Exception as exc:
        detail = f'Worker inspection unavailable: {str(exc)[:180]}'

    return {
        'configured': True,
        'durable_broker': durable,
        'broker_reachable': broker_reachable or durable,
        'workers_online': workers_online,
        'worker_count': worker_count,
        'celery_installed': CELERY_PACKAGE_INSTALLED,
        'mode': 'redis' if broker_url.lower().startswith(('redis://', 'rediss://')) else 'broker',
        'status': 'healthy' if (workers_online and broker_reachable) else 'degraded',
        'detail': detail,
    }


@shared_task(name='api.health_check', soft_time_limit=10, time_limit=15, max_retries=0)
def celery_worker_health_check():
    """Lightweight ping task verifying Celery worker execution end-to-end."""
    return {'status': 'ok', 'worker': 'responsive'}


def _record_task_failure(user, section_type, prompt, error_msg):
    try:
        AISessionLog.objects.create(
            user=user,
            change_type='Refinement',
            description=f"Failed refining '{section_type}' ({str(error_msg)[:120]}): {str(prompt or '')[:80]}",
            status='failed',
        )
    except Exception as exc:
        logger.warning("Failed to record AISessionLog failure entry: %s", exc)
    try:
        ActivityEvent.objects.create(
            user=user,
            event_name='ai_refinement_task_failed',
            feature_name='ai',
            status='failed',
            metadata={
                'section_type': section_type,
                'error': str(error_msg)[:300],
            },
        )
    except Exception as exc:
        logger.warning("Failed to record ActivityEvent failure entry: %s", exc)


@shared_task(bind=True, max_retries=3, soft_time_limit=45, time_limit=60, acks_late=True)
def process_ai_refinement_task(self, section_id, prompt, section_type, current_content, user_id):
    """
    Background task to process Google Gemini AI generation asynchronously.
    Enforces soft/hard time limits, exponential retry backoff, and failure log visibility.
    """
    user = User.objects.filter(id=user_id).first() if user_id else None

    if section_id and not PortfolioSection.objects.filter(id=section_id).exists():
        logger.warning("AI Task aborted: section_id=%s does not exist.", section_id)
        _record_task_failure(user, section_type, prompt, f"Section {section_id} not found")
        return {"success": False, "error": "Target section no longer exists."}

    try:
        clients = get_gemini_clients()
        sys_prompt = (
            "You are an expert portfolio copywriter. Return ONLY valid JSON matching the "
            "content_data schema for the given section type. Keys per section_type:\n"
            "- hero: heading, subheading, liveUrl, designUrl, backgroundImage, "
            "linkedin, github (linkedin/github as full https:// URLs)\n"
            "- about: bio\n"
            "- education: schools (array of {institution, degree, years, score})\n"
            "- skills: items (array of {name, level (integer percent)})\n"
            "- projects_grid: title, projects (array of {title, desc, tags, projectUrl, githubUrl}) — note: put GitHub repository URLs in githubUrl and deployed live URLs in projectUrl\n"
            "- contact: text, email, phone, linkedin, github (full https:// URLs)\n"
        )
        full = f"{sys_prompt}\nSection type: {section_type}\nCurrent content: {json.dumps(current_content)}\nInstruction: {prompt}"

        res = generate_text_with_fallback(clients, full)
        new_data = extract_clean_json_payload(res.text)

        if not isinstance(new_data, dict):
            new_data = {}

        if section_type == 'projects_grid' and isinstance(new_data, dict) and 'projects' in new_data:
            for p in new_data.get('projects', []):
                if isinstance(p, dict):
                    p_url = p.get('projectUrl') or ''
                    gh_url = p.get('githubUrl') or ''
                    if ('github.com' in p_url.lower() or 'gitlab.com' in p_url.lower() or p_url.lower().endswith('.git')) and not gh_url:
                        gh_url = p_url
                        p_url = ''
                    p['projectUrl'] = p_url
                    p['githubUrl'] = gh_url

        if section_id:
            section = PortfolioSection.objects.get(id=section_id)
            section.content_data = new_data
            section.save()

        AISessionLog.objects.create(
            user=user,
            change_type='Refinement',
            description=f"Refined '{section_type}' section: {prompt[:120]}",
            status='applied',
        )

        return {"success": True, "section_id": section_id, "content_data": new_data}

    except PortfolioSection.DoesNotExist:
        logger.warning("AI Task aborted: section_id=%s does not exist.", section_id)
        _record_task_failure(user, section_type, prompt, f"Section {section_id} not found")
        return {"success": False, "error": "Target section no longer exists."}
    except SoftTimeLimitExceeded as exc:
        logger.error("AI Task timed out on section_id=%s: %s", section_id, exc)
        backoff_seconds = min(60, 5 * (2 ** self.request.retries))
        if self.request.retries >= self.max_retries:
            _record_task_failure(user, section_type, prompt, "Task timed out after retries")
            raise
        try:
            raise self.retry(exc=exc, countdown=backoff_seconds)
        except MaxRetriesExceededError:
            _record_task_failure(user, section_type, prompt, "Max retries exceeded after timeout")
            raise
    except Exception as exc:
        logger.error("AI Task failed on section_id=%s: %s", section_id, exc)
        backoff_seconds = min(60, 5 * (2 ** self.request.retries))
        if not CELERY_PACKAGE_INSTALLED or self.request.retries >= self.max_retries:
            _record_task_failure(user, section_type, prompt, str(exc))
            raise
        try:
            raise self.retry(exc=exc, countdown=backoff_seconds)
        except MaxRetriesExceededError:
            _record_task_failure(user, section_type, prompt, str(exc))
            raise
