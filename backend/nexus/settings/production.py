from django.core.exceptions import ImproperlyConfigured
from .base import *

DEBUG = False

# Vérification stricte des variables d'environnement critiques au démarrage
if not SECRET_KEY or len(SECRET_KEY) < 50 or 'change-me' in SECRET_KEY.lower():
    raise ImproperlyConfigured(
        "DJANGO_SECRET_KEY invalide en production (au moins 50 caractères aléatoires requis)."
    )

if (
    not ANTI_SPAM_SALT
    or ANTI_SPAM_SALT == 'nexus-salt-default'
    or 'change-me' in ANTI_SPAM_SALT.lower()
):
    raise ImproperlyConfigured(
        "ANTI_SPAM_SALT doit être défini avec une valeur secrète aléatoire en production."
    )

if '*' in ALLOWED_HOSTS:
    raise ImproperlyConfigured(
        "DJANGO_ALLOWED_HOSTS ne doit pas contenir '*' en production."
    )

# Durcissement CORS, HTTPS et cookies
CORS_ALLOW_ALL_ORIGINS = False
SECURE_SSL_REDIRECT = env.bool('SECURE_SSL_REDIRECT', default=True)
if env.bool('USE_PROXY_SSL_HEADER', default=False):
    SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
SESSION_COOKIE_SECURE = True
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = 'Lax'
CSRF_COOKIE_SECURE = True
CSRF_COOKIE_SAMESITE = 'Lax'
SECURE_BROWSER_XSS_FILTER = True
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_HSTS_SECONDS = 31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True
SECURE_REFERRER_POLICY = 'strict-origin-when-cross-origin'
X_FRAME_OPTIONS = 'DENY'
