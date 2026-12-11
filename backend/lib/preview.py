from django.core import signing
from django.core.signing import BadSignature, SignatureExpired

PREVIEW_SALT = 'nexus-preview-draft-v1'
PREVIEW_MAX_AGE_SECONDS = 3600 * 24  # 24 heures


def generer_token_previsualisation(type_objet: str, slug: str) -> str:
    """Génère un token signé HMAC permettant de prévisualiser un brouillon."""
    payload = {'type': type_objet, 'slug': slug}
    return signing.dumps(payload, salt=PREVIEW_SALT)


def verifier_token_previsualisation(token: str, type_objet: str, slug: str) -> bool:
    """Vérifie le token HMAC pour un type d'objet et un slug donnés."""
    if not token:
        return False
    try:
        data = signing.loads(token, salt=PREVIEW_SALT, max_age=PREVIEW_MAX_AGE_SECONDS)
    except (BadSignature, SignatureExpired):
        return False
    return data.get('type') == type_objet and data.get('slug') == slug
