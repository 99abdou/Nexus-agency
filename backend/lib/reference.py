import secrets
from zoneinfo import ZoneInfo
from django.utils import timezone

ALPHABET_REFERENCE = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
DAKAR_TZ = ZoneInfo('Africa/Dakar')


def generer_code_reference(annee: int | None = None) -> str:
    """Génère une référence de la forme NX-2026-7K4M9Q."""
    if annee is None:
        annee = timezone.now().astimezone(DAKAR_TZ).year
    suffix = ''.join(secrets.choice(ALPHABET_REFERENCE) for _ in range(6))
    return f"NX-{annee}-{suffix}"
