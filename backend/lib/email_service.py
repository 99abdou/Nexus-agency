import json
import logging
import re
import threading
import urllib.request
from abc import ABC, abstractmethod

from django.conf import settings
from django.core.mail import EmailMessage, get_connection
from django.db import connections
from django.utils import timezone

logger = logging.getLogger('nexus.notifications')

RE_EMAIL = re.compile(r'[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+')
RE_PHONE = re.compile(r'(\+?\d[\d\s\-().]{6,}\d)')


def sanitiser_erreur(exc: Exception) -> str:
    """Supprime toute donnée personnelle éventuelle d'un message d'erreur technique."""
    texte = f"{type(exc).__name__}: {str(exc)}"
    texte = RE_EMAIL.sub('[EMAIL_MASQUE]', texte)
    texte = RE_PHONE.sub('[TELEPHONE_MASQUE]', texte)
    return texte[:500]


class BaseEmailAdapter(ABC):
    @abstractmethod
    def envoyer(self, destinataire: str, sujet: str, corps: str, timeout: int = 10) -> None:
        raise NotImplementedError


class DjangoEmailAdapter(BaseEmailAdapter):
    """Adaptateur standard Django (console en dev, SMTP en production)."""

    def envoyer(self, destinataire: str, sujet: str, corps: str, timeout: int = 10) -> None:
        connection = get_connection(timeout=timeout)
        message = EmailMessage(
            subject=sujet,
            body=corps,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[destinataire],
            connection=connection,
        )
        message.send(fail_silently=False)


class BrevoEmailAdapter(BaseEmailAdapter):
    """Adaptateur HTTP API Brevo (remplaçable via EMAIL_PROVIDER=brevo)."""

    API_URL = 'https://api.brevo.com/v3/smtp/email'

    def envoyer(self, destinataire: str, sujet: str, corps: str, timeout: int = 10) -> None:
        api_key = getattr(settings, 'EMAIL_API_KEY', '')
        if not api_key:
            raise ValueError("EMAIL_API_KEY manquante pour le fournisseur Brevo.")
        payload = json.dumps({
            'sender': {'email': settings.DEFAULT_FROM_EMAIL, 'name': 'NEXUS Agency'},
            'to': [{'email': destinataire}],
            'subject': sujet,
            'textContent': corps,
        }).encode('utf-8')
        req = urllib.request.Request(
            self.API_URL,
            data=payload,
            headers={
                'accept': 'application/json',
                'content-type': 'application/json',
                'api-key': api_key,
            },
            method='POST',
        )
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            if resp.status >= 400:
                raise RuntimeError(f"Brevo HTTP {resp.status}")


class ResendEmailAdapter(BaseEmailAdapter):
    """Adaptateur HTTP API Resend (remplaçable via EMAIL_PROVIDER=resend)."""

    API_URL = 'https://api.resend.com/emails'

    def envoyer(self, destinataire: str, sujet: str, corps: str, timeout: int = 10) -> None:
        api_key = getattr(settings, 'EMAIL_API_KEY', '')
        if not api_key:
            raise ValueError("EMAIL_API_KEY manquante pour le fournisseur Resend.")
        payload = json.dumps({
            'from': settings.DEFAULT_FROM_EMAIL,
            'to': [destinataire],
            'subject': sujet,
            'text': corps,
        }).encode('utf-8')
        req = urllib.request.Request(
            self.API_URL,
            data=payload,
            headers={
                'Content-Type': 'application/json',
                'Authorization': f'Bearer {api_key}',
            },
            method='POST',
        )
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            if resp.status >= 400:
                raise RuntimeError(f"Resend HTTP {resp.status}")


def obtenir_adaptateur_email() -> BaseEmailAdapter:
    provider = getattr(settings, 'EMAIL_PROVIDER', 'django').lower()
    if provider == 'brevo':
        return BrevoEmailAdapter()
    if provider == 'resend':
        return ResendEmailAdapter()
    return DjangoEmailAdapter()


def envoyer_notification_demande_synchrone(demande_ou_id) -> bool:
    """
    Envoie la notification interne (prestation et référence uniquement, aucune donnée personnelle).
    Met à jour l'état de notification sur la demande.
    """
    from apps.demandes.models import Demande, HistoriqueDemande

    if isinstance(demande_ou_id, Demande):
        demande = demande_ou_id
    else:
        demande = Demande.objects.get(pk=demande_ou_id)

    destinataire = getattr(settings, 'NOTIFICATION_EMAIL', 'nexusagency.sn@gmail.com')
    prestation_libelle = demande.get_prestation_display()
    sujet = f"[NEXUS Devis] Nouvelle demande {demande.reference} — {prestation_libelle}"
    corps = (
        "Une nouvelle demande de devis a été enregistrée.\n\n"
        f"Référence : {demande.reference}\n"
        f"Prestation : {prestation_libelle} ({demande.prestation})\n\n"
        "Connectez-vous à l'administration sécurisée pour consulter les détails."
    )
    timeout = getattr(settings, 'EMAIL_TIMEOUT_SECONDS', 10)

    demande.notification_tentatives += 1
    try:
        adaptateur = obtenir_adaptateur_email()
        adaptateur.envoyer(destinataire, sujet, corps, timeout=timeout)
        demande.etat_notification = Demande.EtatNotification.ENVOYEE
        demande.derniere_erreur = ''
        demande.notification_envoyee_at = timezone.now()
        demande.save(update_fields=[
            'etat_notification',
            'derniere_erreur',
            'notification_tentatives',
            'notification_envoyee_at',
            'notification_maj_at',
        ])
        HistoriqueDemande.objects.create(
            demande=demande,
            action="E-mail de notification envoyé à l'équipe commerciale.",
        )
        logger.info("Notification devis envoyée pour référence %s", demande.reference)
        return True
    except Exception as exc:
        demande.etat_notification = Demande.EtatNotification.ECHEC
        demande.derniere_erreur = sanitiser_erreur(exc)
        demande.save(update_fields=[
            'etat_notification',
            'derniere_erreur',
            'notification_tentatives',
            'notification_maj_at',
        ])
        HistoriqueDemande.objects.create(
            demande=demande,
            action="Échec d'envoi de la notification e-mail (relance requise).",
        )
        logger.error("Échec notification devis pour référence %s", demande.reference)
        return False


def _executer_en_arriere_plan(demande_id: int) -> None:
    try:
        envoyer_notification_demande_synchrone(demande_id)
    finally:
        connections.close_all()


def planifier_notification_demande(demande_id: int) -> None:
    """
    Déclenche l'envoi après commit de la transaction dans un thread non-daemon
    (non interrompu à la fermeture de la réponse HTTP) ou en synchrone selon la config.
    """
    from django.db import transaction

    def _lancer():
        if getattr(settings, 'EMAIL_ASYNC_ENABLED', True):
            thread = threading.Thread(
                target=_executer_en_arriere_plan,
                args=(demande_id,),
                daemon=False,
            )
            thread.start()
        else:
            envoyer_notification_demande_synchrone(demande_id)

    transaction.on_commit(_lancer)
