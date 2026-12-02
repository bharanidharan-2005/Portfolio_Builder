"""
Django settings for the AuraBuild backend (main_config project).

See https://docs.djangoproject.com/en/stable/ref/settings/ for details.
"""

import os
import sys
from datetime import timedelta
from pathlib import Path

import dj_database_url
from dotenv import load_dotenv

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent

# Load .env variables from BASE_DIR if present without overriding host environment variables
load_dotenv(BASE_DIR / '.env', override=False)

# -----------------------------------------------------------------
# 🔒 SECURITY CONFIGURATION
# -----------------------------------------------------------------
DEBUG = os.getenv('DEBUG', 'False').lower() in ('1', 'true', 'yes', 'on')

SECRET_KEY = os.getenv('SECRET_KEY')
if not SECRET_KEY:
    if DEBUG:
        import secrets
        SECRET_KEY = secrets.token_urlsafe(50)
        print(
            "WARNING: SECRET_KEY not set in environment; using an ephemeral dev key. "
            "Set SECRET_KEY in your .env for anything beyond local development."
        )
    else:
        raise RuntimeError("SECRET_KEY environment variable must be set when DEBUG is False.")

# Properly parsed ALLOWED_HOSTS with wildcard support for Render and Vercel domains
default_hosts = 'portfolio-builder-ufev.onrender.com,localhost,127.0.0.1,.onrender.com,.vercel.app'
ALLOWED_HOSTS = [
    host.strip()
    for host in os.getenv('ALLOWED_HOSTS', default_hosts).split(',')
    if host.strip()
]

# Tell Django it's behind a reverse proxy (Render / HTTPS)
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')

# -----------------------------------------------------------------
# 📦 APPLICATION DEFINITION
# -----------------------------------------------------------------
INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    # Third-party apps
    'rest_framework',
    'rest_framework_simplejwt.token_blacklist',
    'corsheaders',
    # Local apps
    'api',
    'accounts',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',  # Must remain at top
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',  # Serves static files cleanly on Render
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'main_config.urls'

# -----------------------------------------------------------------
# 🌐 CORS & CSRF CONFIGURATION
# -----------------------------------------------------------------
default_cors = (
    "http://localhost,"
    "capacitor://localhost,"
    "http://localhost:1234,"
    "http://127.0.0.1:1234,"
    "http://localhost:5173,"
    "http://localhost:3000,"
    "http://127.0.0.1:5173,"
    "https://portfolio-builder-one-brown.vercel.app"
)
cors_env = os.getenv('CORS_ALLOWED_ORIGINS', default_cors)

CORS_ALLOWED_ORIGINS = [origin.strip() for origin in cors_env.split(',') if origin.strip()]
CSRF_TRUSTED_ORIGINS = [
    origin.strip() if origin.startswith(('http://', 'https://')) else f"https://{origin.strip()}"
    for origin in os.getenv('CSRF_TRUSTED_ORIGINS', default_cors).split(',')
    if origin.strip()
]

CORS_ALLOW_CREDENTIALS = True

CORS_ALLOW_HEADERS = [
    'accept',
    'accept-encoding',
    'authorization',
    'content-type',
    'dnt',
    'origin',
    'user-agent',
    'x-csrftoken',
    'x-requested-with',
]

CORS_ALLOW_METHODS = [
    'DELETE',
    'GET',
    'OPTIONS',
    'PATCH',
    'POST',
    'PUT',
]

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'main_config.wsgi.application'

# -----------------------------------------------------------------
# 🗄️ DATABASE CONFIGURATION (Supports Neon, Supabase & Render Postgres)
# -----------------------------------------------------------------
DATABASES = {
    'default': dj_database_url.config(
        default=os.getenv('DATABASE_URL', f"sqlite:///{BASE_DIR / 'db.sqlite3'}"),
        conn_max_age=600,
        conn_health_checks=True,
    )
}

# Require PostgreSQL in Production
if not DEBUG and 'sqlite' in DATABASES['default']['ENGINE']:
    raise RuntimeError("SQLite is not allowed in production (Google Scale). Set DATABASE_URL to a valid PostgreSQL instance.")

# -----------------------------------------------------------------
# 🚀 CACHING CONFIGURATION (Redis or Local Memory)
# -----------------------------------------------------------------
redis_url = os.getenv("REDIS_URL")
if redis_url:
    CACHES = {
        "default": {
            "BACKEND": "django.core.cache.backends.redis.RedisCache",
            "LOCATION": redis_url,
        }
    }
else:
    CACHES = {
        "default": {
            "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
            "LOCATION": "aurabuild-cache",
        }
    }

# -----------------------------------------------------------------
# ⚙️ CELERY (Task Queue)
# -----------------------------------------------------------------
CELERY_REQUIRED = os.getenv('CELERY_REQUIRED', 'False').lower() in ('1', 'true', 'yes', 'on')
_raw_celery_broker = (os.getenv('CELERY_BROKER_URL') or os.getenv('REDIS_URL') or '').strip()
_raw_celery_backend = (os.getenv('CELERY_RESULT_BACKEND') or os.getenv('REDIS_URL') or '').strip()

_is_test_run = 'test' in sys.argv
_is_in_memory_broker = _raw_celery_broker.lower().startswith(('memory://', 'cache+memory://'))

if not DEBUG and not _is_test_run:
    if _is_in_memory_broker:
        raise RuntimeError(
            "In-memory Celery broker ('memory://') is forbidden in production. "
            "Configure REDIS_URL or CELERY_BROKER_URL with a durable Redis or AMQP broker."
        )
    if CELERY_REQUIRED and not _raw_celery_broker:
        raise RuntimeError(
            "CELERY_BROKER_URL or REDIS_URL must be configured when CELERY_REQUIRED is True in production."
        )

CELERY_DURABLE_BROKER_CONFIGURED = bool(_raw_celery_broker) and not _is_in_memory_broker
CELERY_BROKER_URL = _raw_celery_broker if CELERY_DURABLE_BROKER_CONFIGURED else None
CELERY_RESULT_BACKEND = _raw_celery_backend if (CELERY_DURABLE_BROKER_CONFIGURED and _raw_celery_backend) else None
CELERY_TASK_ALWAYS_EAGER = not CELERY_DURABLE_BROKER_CONFIGURED
CELERY_TASK_EAGER_PROPAGATES = DEBUG or _is_test_run
CELERY_ACCEPT_CONTENT = ['json']
CELERY_TASK_SERIALIZER = 'json'
CELERY_RESULT_SERIALIZER = 'json'
CELERY_TASK_ACKS_LATE = True
CELERY_TASK_REJECT_ON_WORKER_LOST = True
CELERY_TASK_SOFT_TIME_LIMIT = 60
CELERY_TASK_TIME_LIMIT = 90
CELERY_WORKER_PREFETCH_MULTIPLIER = 1
CELERY_BROKER_CONNECTION_RETRY_ON_STARTUP = True
CELERY_BROKER_TRANSPORT_OPTIONS = {
    'visibility_timeout': 3600,
    'socket_timeout': 5,
    'socket_connect_timeout': 5,
}

# -----------------------------------------------------------------
# 📧 EMAIL CONFIGURATION
# -----------------------------------------------------------------
EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'
EMAIL_HOST = os.getenv('EMAIL_HOST', 'smtp.gmail.com')
EMAIL_PORT = int(os.getenv('EMAIL_PORT', 587))
EMAIL_USE_TLS = os.getenv('EMAIL_USE_TLS', 'True').lower() in ('1', 'true', 'yes', 'on')
EMAIL_TIMEOUT = 15

EMAIL_HOST_USER = os.getenv('EMAIL_HOST_USER', '')
EMAIL_HOST_PASSWORD = os.getenv('EMAIL_HOST_PASSWORD', '')
DEFAULT_FROM_EMAIL = os.getenv('DEFAULT_FROM_EMAIL', 'AuraBuild <onboarding@resend.dev>')

# -----------------------------------------------------------------
# 🔑 AUTHENTICATION & JWT CONFIGURATION
# -----------------------------------------------------------------
AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

AUTHENTICATION_BACKENDS = [
    'django.contrib.auth.backends.ModelBackend',
    'accounts.backends.EmailBackend',
]

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'api.authentication.CookieJWTAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.IsAuthenticated',
    ),
    'DEFAULT_THROTTLE_CLASSES': (
        'rest_framework.throttling.AnonRateThrottle',
        'rest_framework.throttling.UserRateThrottle',
        'rest_framework.throttling.ScopedRateThrottle',
    ),
    'DEFAULT_THROTTLE_RATES': {
        'anon': '60/minute',
        'user': '1000/minute',
        'auth': '15/minute',
        'ai': '30/minute',
        'image-gen': '5/minute',
        'contact': '10/minute',
    },
}

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=120),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=14),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,

    # Custom Cookie Auth Settings (Used by our CookieJWTAuthentication)
    'AUTH_COOKIE': 'aurabuild_access',
    'AUTH_COOKIE_REFRESH': 'aurabuild_refresh',
    'AUTH_COOKIE_SECURE': not DEBUG,
    'AUTH_COOKIE_HTTP_ONLY': True,
    'AUTH_COOKIE_PATH': '/',
    'AUTH_COOKIE_SAMESITE': 'Lax' if DEBUG else 'None',
}

SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SECURE = not DEBUG
SESSION_COOKIE_SAMESITE = 'Lax' if DEBUG else 'None'
CSRF_COOKIE_HTTPONLY = False
CSRF_COOKIE_SECURE = not DEBUG
CSRF_COOKIE_SAMESITE = 'Lax' if DEBUG else 'None'
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = 'DENY'
if not DEBUG:
    SECURE_HSTS_SECONDS = int(os.getenv('SECURE_HSTS_SECONDS', '31536000'))
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    SECURE_SSL_REDIRECT = (
        'test' not in sys.argv
        and os.getenv('SECURE_SSL_REDIRECT', 'True').lower() in ('1', 'true', 'yes', 'on')
    )

# -----------------------------------------------------------------
# 🌐 INTERNATIONALIZATION & STATIC ASSETS
# -----------------------------------------------------------------
LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# Static files (CSS, JavaScript, Images)
STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'

# Django 4.2+ STORAGES syntax for WhiteNoise
STORAGES = {
    "default": {
        "BACKEND": "django.core.files.storage.FileSystemStorage",
    },
    "staticfiles": {
        "BACKEND": "whitenoise.storage.CompressedStaticFilesStorage",
    },
}

# Media files
MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'