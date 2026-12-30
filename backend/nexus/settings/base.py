import environ
from datetime import timedelta
from pathlib import Path

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent.parent

env = environ.Env(
    DJANGO_DEBUG=(bool, False),
    DJANGO_TIME_ZONE=(str, 'Africa/Dakar'),
    DJANGO_LANGUAGE_CODE=(str, 'fr-fr'),
)

# Lire .env si présent
env_file = BASE_DIR / '.env'
if env_file.exists():
    environ.Env.read_env(env_file)

SECRET_KEY = env('DJANGO_SECRET_KEY')
DEBUG = env('DJANGO_DEBUG')
ALLOWED_HOSTS = env.list('DJANGO_ALLOWED_HOSTS', default=['localhost', '127.0.0.1'])

# Application definition
DJANGO_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
]

THIRD_PARTY_APPS = [
    'rest_framework',
    'corsheaders',
    'django_filters',
]

LOCAL_APPS = [
    'apps.users.apps.UsersConfig',
    'apps.media_library.apps.MediaLibraryConfig',
    'apps.expertises.apps.ExpertisesConfig',
    'apps.realisations.apps.RealisationsConfig',
    'apps.demandes.apps.DemandesConfig',
    'apps.evenements.apps.EvenementsConfig',
    'apps.site_settings.apps.SiteSettingsConfig',
]

INSTALLED_APPS = DJANGO_APPS + THIRD_PARTY_APPS + LOCAL_APPS

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.locale.LocaleMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
    'lib.middleware.SecurityHeadersMiddleware',
    'lib.middleware.RobotsIndexMiddleware',
    'lib.middleware.AdminLoginRateLimitMiddleware',
]

ROOT_URLCONF = 'nexus.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [BASE_DIR / 'templates'],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'nexus.wsgi.application'
ASGI_APPLICATION = 'nexus.asgi.application'

# Database configuration
DATABASES = {
    'default': env.db('DATABASE_URL', default='postgres://localhost:5432/nexus_dev')
}

# Modèle Utilisateur personnalisé
AUTH_USER_MODEL = 'users.User'

# Password validation
AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator', 'OPTIONS': {'min_length': 8}},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

# Internationalization
LANGUAGE_CODE = env('DJANGO_LANGUAGE_CODE', default='fr-fr')
TIME_ZONE = env('DJANGO_TIME_ZONE', default='Africa/Dakar')
USE_I18N = True
USE_TZ = True

# Static files (CSS, JavaScript, Images)
STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'

MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'
TEST_RUNNER = 'nexus.test_runner.TempMediaTestRunner'

# Django REST Framework configuration
REST_FRAMEWORK = {
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticatedOrReadOnly',
    ],
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'rest_framework_simplejwt.authentication.JWTAuthentication',
        'rest_framework.authentication.SessionAuthentication',
    ],
    'DEFAULT_FILTER_BACKENDS': [
        'django_filters.rest_framework.DjangoFilterBackend',
        'rest_framework.filters.SearchFilter',
        'rest_framework.filters.OrderingFilter',
    ],
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 20,
}

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=60),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
    'AUTH_HEADER_TYPES': ('Bearer',),
}

# CORS
CORS_ALLOWED_ORIGINS = env.list(
    'CORS_ALLOWED_ORIGINS',
    default=[
        'http://localhost:3000',
        'http://127.0.0.1:3000',
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://localhost:4173',
        'http://127.0.0.1:4173',
    ],
)
if DEBUG:
    # En local, le process runserver ne relit pas .env après un changement :
    # autoriser le front Vite évite « Failed to fetch » (CORS).
    CORS_ALLOW_ALL_ORIGINS = True

# E-mail
EMAIL_BACKEND = env('EMAIL_BACKEND', default='django.core.mail.backends.console.EmailBackend')
DEFAULT_FROM_EMAIL = env('DEFAULT_FROM_EMAIL', default='no-reply@nexusagency.sn')
NOTIFICATION_EMAIL = env('NOTIFICATION_EMAIL', default='nexusagency.sn@gmail.com')

# Paramètres NEXUS custom
USE_X_FORWARDED_FOR = env.bool('USE_X_FORWARDED_FOR', default=False)
ANTI_SPAM_SALT = env('ANTI_SPAM_SALT', default='nexus-salt-default')
RATE_LIMIT_DEVIS_REQUESTS = env.int('RATE_LIMIT_DEVIS_REQUESTS', default=5)
RATE_LIMIT_DEVIS_DURATION_MINUTES = env.int('RATE_LIMIT_DEVIS_DURATION_MINUTES', default=15)
ROBOTS_INDEXING_ENABLED = env.bool('ROBOTS_INDEXING_ENABLED', default=False)

# En-têtes et cookies de sécurité (durcis davantage en production)
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = 'Lax'
CSRF_COOKIE_SAMESITE = 'Lax'
SECURE_REFERRER_POLICY = 'strict-origin-when-cross-origin'

# Journalisation de sécurité (sans donnée personnelle, mot de passe ni IP en clair)
LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'formatters': {
        'security': {
            'format': '[{asctime}] {levelname} {name}: {message}',
            'style': '{',
        },
    },
    'handlers': {
        'console': {
            'class': 'logging.StreamHandler',
            'formatter': 'security',
        },
    },
    'loggers': {
        'nexus.security': {
            'handlers': ['console'],
            'level': 'WARNING',
            'propagate': False,
        },
    },
}

# Limitation des tentatives de connexion admin (côté middleware / DRF)
LOGIN_MAX_ATTEMPTS = env.int('LOGIN_MAX_ATTEMPTS', default=5)
LOGIN_LOCKOUT_MINUTES = env.int('LOGIN_LOCKOUT_MINUTES', default=15)

# E-mail adaptateur : 'django' (console/SMTP), 'brevo', 'resend'
EMAIL_PROVIDER = env('EMAIL_PROVIDER', default='django')
EMAIL_API_KEY = env('EMAIL_API_KEY', default='')
EMAIL_TIMEOUT_SECONDS = env.int('EMAIL_TIMEOUT_SECONDS', default=10)
EMAIL_ASYNC_ENABLED = env.bool('EMAIL_ASYNC_ENABLED', default=True)
