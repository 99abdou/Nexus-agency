import hashlib
import hmac
from datetime import timedelta
from zoneinfo import ZoneInfo

from django.conf import settings
from django.db import IntegrityError, transaction
from django.utils import timezone

from apps.evenements.models import RateLimitBucket

DAKAR_TZ = ZoneInfo('Africa/Dakar')


def extraire_ip_client(request) -> str:
    """
    Extrait l'IP client sans jamais la journaliser ni la stocker en clair.
    Ne fait confiance à X-Forwarded-For que si USE_X_FORWARDED_FOR est activé
    (application placée derrière un reverse proxy de confiance).
    """
    if getattr(settings, 'USE_X_FORWARDED_FOR', False):
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR', '')
        if x_forwarded_for:
            return x_forwarded_for.split(',')[0].strip()
    return request.META.get('REMOTE_ADDR', '0.0.0.0').strip()


def calculer_empreinte_client(request, scope: str = 'devis') -> str:
    """
    Calcule une empreinte HMAC-SHA256 quotidienne de l'IP client.
    Aucune adresse IP en clair n'est conservée en base ni dans les journaux.
    """
    ip = extraire_ip_client(request)
    jour = timezone.now().astimezone(DAKAR_TZ).strftime('%Y-%m-%d')
    salt = getattr(settings, 'ANTI_SPAM_SALT', 'nexus-salt-default').encode('utf-8')
    message = f"{scope}:{jour}:{ip}".encode('utf-8')
    return hmac.new(salt, message, hashlib.sha256).hexdigest()


def verifier_et_incrementer_rate_limit(
    empreinte: str,
    max_requetes: int,
    fenetre_minutes: int,
) -> bool:
    """
    Vérifie et incrémente atomiquement le compteur dans PostgreSQL (partagé entre instances).
    Retourne True si la requête est autorisée, False si la limite est dépassée.
    """
    maintenant = timezone.now()
    fenetre = timedelta(minutes=fenetre_minutes)

    with transaction.atomic():
        try:
            bucket, created = RateLimitBucket.objects.select_for_update().get_or_create(
                cle_hachee=empreinte,
                defaults={'compteur': 1, 'fenetre_debut': maintenant},
            )
        except IntegrityError:
            bucket = RateLimitBucket.objects.select_for_update().get(cle_hachee=empreinte)
            created = False

        if created:
            return True

        if maintenant - bucket.fenetre_debut >= fenetre:
            bucket.compteur = 1
            bucket.fenetre_debut = maintenant
            bucket.save(update_fields=['compteur', 'fenetre_debut', 'updated_at'])
            return True

        if bucket.compteur >= max_requetes:
            return False

        bucket.compteur += 1
        bucket.save(update_fields=['compteur', 'updated_at'])
        return True
