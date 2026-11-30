"""Plan entitlements, quota enforcement, and documented AI token cost estimation."""

from datetime import timedelta

from django.utils import timezone

from accounts.models import UserProfile

from .tracking import record_activity

PLAN_ENTITLEMENTS = {
    'free': {
        'id': 'free',
        'name': 'Free Starter',
        'monthly_ai_credits': 100,
        'max_portfolios': 5,
        'max_versions_per_portfolio': 10,
        'allow_zip_export': True,
        'allow_custom_domain': False,
        'priority_ai': False,
    },
    'pro': {
        'id': 'pro',
        'name': 'Pro',
        'monthly_ai_credits': 1000,
        'max_portfolios': 25,
        'max_versions_per_portfolio': 50,
        'allow_zip_export': True,
        'allow_custom_domain': True,
        'priority_ai': True,
    },
    'premium': {
        'id': 'premium',
        'name': 'Premium',
        'monthly_ai_credits': 5000,
        'max_portfolios': 100,
        'max_versions_per_portfolio': 100,
        'allow_zip_export': True,
        'allow_custom_domain': True,
        'priority_ai': True,
    },
}

# Published reference pricing (USD per 1,000,000 tokens).
# Used ONLY when token counts were recorded by the provider API; never invented.
MODEL_RATES_USD_PER_1M = {
    'gemini-2.5-flash': {'input': 0.15, 'output': 0.60, 'blended': 0.30},
    'llama-3.3-70b-versatile': {'input': 0.59, 'output': 0.79, 'blended': 0.69},
    'llama-3.1-8b-instant': {'input': 0.05, 'output': 0.08, 'blended': 0.065},
    'openai/gpt-oss-20b': {'input': 0.10, 'output': 0.50, 'blended': 0.30},
}


def get_user_plan_config(user):
    profile = None
    if user and getattr(user, 'is_authenticated', False):
        profile, _ = UserProfile.objects.get_or_create(user=user)
    plan_key = (profile.plan if profile else 'free') or 'free'
    if plan_key not in PLAN_ENTITLEMENTS:
        plan_key = 'free'
    return profile, PLAN_ENTITLEMENTS[plan_key]


def get_monthly_ai_credits_used(user):
    from ..models import AIUsageLog

    if not user or not getattr(user, 'is_authenticated', False):
        return 0
    month_ago = timezone.now() - timedelta(days=30)
    logs = AIUsageLog.objects.filter(user=user, status='success', created_at__gte=month_ago)
    return sum(row.credits_used or 0 for row in logs.only('credits_used'))


def check_ai_quota(user):
    """Return (allowed: bool, error_message: str | None, meta: dict)."""
    profile, cfg = get_user_plan_config(user)
    used_month = get_monthly_ai_credits_used(user)
    limit = cfg['monthly_ai_credits']
    meta = {
        'plan': cfg['id'],
        'used_30d': used_month,
        'limit_30d': limit,
        'remaining_30d': max(0, limit - used_month),
        'total_credits_used': profile.ai_credits_used if profile else 0,
    }
    if used_month >= limit:
        record_activity(
            user,
            'ai_request_failed',
            feature_name='ai_assistant',
            status='failed',
            metadata={'action': 'quota_exceeded', 'error_type': 'plan_quota_exceeded'},
            touch_active=False,
        )
        return (
            False,
            f"Monthly AI credit limit reached ({used_month}/{limit} on the {cfg['name']} plan). "
            "Upgrade your plan or wait for your 30-day window to reset.",
            meta,
        )
    return True, None, meta


def check_portfolio_quota(user, current_count):
    _, cfg = get_user_plan_config(user)
    limit = cfg['max_portfolios']
    if current_count >= limit:
        return (
            False,
            f"Your {cfg['name']} plan allows up to {limit} portfolios. "
            "Delete an unused portfolio or upgrade your plan to create more.",
        )
    return True, None


def estimate_log_cost_usd(model_name, prompt_tokens=None, completion_tokens=None, total_tokens=None):
    """Estimate USD cost strictly from recorded token usage + reference rate table.

    Returns None when token metadata is unavailable so metrics never fabricate costs.
    """
    rates = MODEL_RATES_USD_PER_1M.get((model_name or '').strip())
    if not rates:
        return None
    if isinstance(prompt_tokens, int) and isinstance(completion_tokens, int) and (
        prompt_tokens >= 0 and completion_tokens >= 0
    ):
        usd = (prompt_tokens * rates['input'] + completion_tokens * rates['output']) / 1_000_000.0
        return round(usd, 6)
    if isinstance(total_tokens, int) and total_tokens > 0:
        usd = (total_tokens * rates['blended']) / 1_000_000.0
        return round(usd, 6)
    return None
