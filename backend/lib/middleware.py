import logging
from django.conf import settings
from django.http import HttpResponse
from lib.antispam import calculer_empreinte_client, verifier_et_incrementer_rate_limit

security_logger = logging.getLogger('nexus.security')


class SecurityHeadersMiddleware:
    """Ajoute des en-têtes HTTP de sécurité en défense en profondeur."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        response.setdefault('Permissions-Policy', 'geolocation=(), microphone=(), camera=()')
        response.setdefault('X-Permitted-Cross-Domain-Policies', 'none')
        response.setdefault('Referrer-Policy', 'strict-origin-when-cross-origin')
        return response


class RobotsIndexMiddleware:
    """Empêche l'indexation des environnements non publics (préproduction / dev)."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        if not getattr(settings, 'ROBOTS_INDEXING_ENABLED', False):
            response['X-Robots-Tag'] = 'noindex, nofollow'
        return response


class AdminLoginRateLimitMiddleware:
    """Limite les tentatives de connexion à l'administration sans stocker d'IP en clair."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.path == '/admin/login/' and request.method == 'POST':
            empreinte = calculer_empreinte_client(request, scope='admin_login')
            max_attempts = getattr(settings, 'LOGIN_MAX_ATTEMPTS', 5)
            lockout_min = getattr(settings, 'LOGIN_LOCKOUT_MINUTES', 15)
            if not verifier_et_incrementer_rate_limit(empreinte, max_attempts, lockout_min):
                security_logger.warning(
                    "Rate limit admin_login atteint (empreinte=%s)",
                    empreinte[:12],
                )
                return HttpResponse(
                    "Trop de tentatives de connexion. Veuillez patienter avant de réessayer.",
                    status=429,
                    content_type='text/plain; charset=utf-8',
                )
        return self.get_response(request)
